import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BadgeCheck, BookOpen, Bookmark, CirclePlus, Ellipsis, Grid3x3, Heart, Plus, Repeat2, Send, Trash2, WifiOff } from 'lucide-react'
import { CountryFlag } from '../components/CountryFlag'
import { SocialSheet } from '../components/SocialSheet'
import { SocialStoryViewer, type StoryViewerGroup } from '../components/SocialStoryViewer'
import { countries } from '../data/countries'
import type { SocialPost } from '../lib/socialApi'
import {
  formatRelativeTime,
  getAutoPostCount,
  getAutoPosts,
  getAutoStories,
  type CountryAccount,
} from '../lib/socialCountryFeed'
import type { SocialStory } from '../lib/socialStories'
import type { PublicUser, Recipe } from '../types'

export type SocialCreateKind = 'story' | 'post'

export interface SocialViewProps {
  user: PublicUser
  recipes: Recipe[]
  stories: SocialStory[]
  posts?: SocialPost[]
  postsHasMore?: boolean
  currentAuthorId?: string | null
  loading?: boolean
  offline?: boolean
  onCreate: (kind: SocialCreateKind) => void
  onDeleteStory: (story: SocialStory) => void
  onDeletePost?: (post: SocialPost) => void
  onLoadMorePosts?: () => void
  onOpenRecipe: (recipe: Recipe, story?: SocialStory) => void
  onFavorite: (recipeId: string) => void
  /** Republier une recette du fil dans sa story. */
  onRepost?: (recipe: Recipe) => void
}

const SEEN_KEY = 'cuisine.social.seen.v1'
const LIKES_KEY = 'cuisine.social.likes.v1'
const FOLLOW_KEY = 'cuisine.social.following.v1'
const PAGE_SIZE = 12

function readSet(key: string): Set<string> {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '[]') as unknown
    return new Set(Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [])
  } catch {
    return new Set()
  }
}

function writeSet(key: string, values: Set<string>, keep = 2_000) {
  try { localStorage.setItem(key, JSON.stringify([...values].slice(-keep))) } catch { /* stockage plein : sans conséquence */ }
}

type FeedItem =
  | { kind: 'auto'; id: string; account: CountryAccount; recipe: Recipe; imageUrl: string; createdAt: string }
  | { kind: 'user'; id: string; post: SocialPost; recipe?: Recipe }

export function SocialView({
  user,
  recipes,
  stories,
  posts = [],
  postsHasMore = false,
  currentAuthorId,
  loading = false,
  offline = false,
  onCreate,
  onDeleteStory,
  onDeletePost,
  onLoadMorePosts,
  onOpenRecipe,
  onFavorite,
  onRepost,
}: SocialViewProps) {
  const [now, setNow] = useState(() => Date.now())
  const [createOpen, setCreateOpen] = useState(false)
  const [viewer, setViewer] = useState<{ groups: StoryViewerGroup[]; start: number } | null>(null)
  const [menuFor, setMenuFor] = useState<FeedItem | null>(null)
  const [following, setFollowing] = useState(() => readSet(FOLLOW_KEY))
  const [burst, setBurst] = useState<string | null>(null)
  const [autoCount, setAutoCount] = useState(PAGE_SIZE)
  const [seen, setSeen] = useState(() => readSet(SEEN_KEY))
  const [likes, setLikes] = useState(() => readSet(LIKES_KEY))
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const sentinelRef = useRef<HTMLDivElement>(null)
  const recipeMap = useMemo(() => new Map(recipes.map((recipe) => [recipe.id, recipe])), [recipes])
  const favorites = useMemo(() => new Set(user.favorites), [user.favorites])
  const ownAuthorId = currentAuthorId ?? user.id

  // Le Social s’affiche en thème sombre, comme les réseaux photo.
  useEffect(() => {
    document.body.classList.add('social-dark')
    return () => document.body.classList.remove('social-dark')
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  /* ---------- Stories : la vôtre, la communauté, puis les comptes pays ---------- */
  const storyGroups = useMemo<StoryViewerGroup[]>(() => {
    const active = stories.filter((story) => Date.parse(story.expiresAt) > now)
      .sort((left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt))
    const byAuthor = new Map<string, SocialStory[]>()
    for (const story of active) {
      if (!byAuthor.has(story.authorId)) byAuthor.set(story.authorId, [])
      byAuthor.get(story.authorId)!.push(story)
    }
    const userGroups: StoryViewerGroup[] = [...byAuthor.entries()].map(([authorId, list]) => ({
      id: `user-${authorId}`,
      name: authorId === ownAuthorId ? 'Votre story' : list[0].authorName,
      initial: list[0].authorName.trim().slice(0, 1).toUpperCase() || '?',
      items: list.map((story) => ({
        id: story.id,
        kind: 'user' as const,
        imageUrl: story.photoUrl,
        createdAt: story.createdAt,
        caption: story.caption || undefined,
        sharedNote: story.sharedNote,
        recipe: story.recipeId ? recipeMap.get(story.recipeId) : undefined,
        recipeTitle: story.recipeTitle,
        story,
        own: authorId === ownAuthorId,
      })),
    }))
    userGroups.sort((left, right) => Number(right.id === `user-${ownAuthorId}`) - Number(left.id === `user-${ownAuthorId}`))
    const autoGroups: StoryViewerGroup[] = getAutoStories(recipes, now).map((auto) => ({
      id: auto.account.id,
      name: auto.account.handle,
      country: auto.account.country,
      verified: true,
      items: [{ id: auto.id, kind: 'auto' as const, imageUrl: auto.imageUrl, createdAt: auto.createdAt, recipe: auto.recipe }],
    }))
    return [...userGroups, ...autoGroups]
  }, [now, ownAuthorId, recipeMap, recipes, stories])

  const ownGroupIndex = storyGroups.findIndex((group) => group.id === `user-${ownAuthorId}`)
  const otherGroups = storyGroups.filter((group) => group.id !== `user-${ownAuthorId}`)
  const groupSeen = (group: StoryViewerGroup) => group.items.every((item) => seen.has(item.id))

  const markSeen = useCallback((itemId: string) => {
    setSeen((current) => {
      if (current.has(itemId)) return current
      const nextSeen = new Set(current).add(itemId)
      writeSet(SEEN_KEY, nextSeen)
      return nextSeen
    })
  }, [])

  const openStories = (groupId: string) => {
    const ordered = [...storyGroups]
    const start = ordered.findIndex((group) => group.id === groupId)
    if (start >= 0) setViewer({ groups: ordered, start })
  }

  /* ---------- Fil : vos publications et celles de la communauté, puis les comptes pays ---------- */
  const totalAuto = useMemo(() => getAutoPostCount(recipes), [recipes])
  const feed = useMemo<FeedItem[]>(() => [
    ...posts.map((post) => ({ kind: 'user' as const, id: post.id, post, recipe: post.recipeId ? recipeMap.get(post.recipeId) : undefined })),
    ...getAutoPosts(recipes, 0, autoCount, now).map((auto) => ({ kind: 'auto' as const, ...auto })),
  ], [autoCount, now, posts, recipeMap, recipes])

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      if (postsHasMore && onLoadMorePosts) onLoadMorePosts()
      else setAutoCount((count) => Math.min(totalAuto, count + PAGE_SIZE))
    }, { rootMargin: '900px 0px' })
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [onLoadMorePosts, postsHasMore, totalAuto])

  const toggleLike = (id: string) => {
    setLikes((current) => {
      const nextLikes = new Set(current)
      if (nextLikes.has(id)) nextLikes.delete(id)
      else nextLikes.add(id)
      writeSet(LIKES_KEY, nextLikes)
      return nextLikes
    })
  }

  const share = async (item: FeedItem) => {
    const recipe = item.recipe
    const title = recipe?.title ?? 'Cuisine Commune'
    const url = recipe ? `${window.location.origin}/#recette/${recipe.country}/${encodeURIComponent(recipe.slug)}` : window.location.href
    try {
      if (navigator.share) await navigator.share({ title, url })
      else await navigator.clipboard?.writeText(url)
    } catch { /* partage annulé */ }
  }

  const choose = (kind: SocialCreateKind) => {
    setCreateOpen(false)
    onCreate(kind)
  }

  const toggleFollow = (id: string) => {
    setFollowing((current) => {
      const nextFollowing = new Set(current)
      if (nextFollowing.has(id)) nextFollowing.delete(id)
      else nextFollowing.add(id)
      writeSet(FOLLOW_KEY, nextFollowing)
      return nextFollowing
    })
  }

  const likeWithBurst = (id: string) => {
    if (!likes.has(id)) toggleLike(id)
    setBurst(id)
    window.setTimeout(() => setBurst((current) => (current === id ? null : current)), 900)
  }

  const menuItem = menuFor
  const menuRecipe = menuItem?.recipe
  const menuOwn = Boolean(menuItem && menuItem.kind === 'user' && menuItem.post.authorId === ownAuthorId)

  return (
    <div className="view social-view social-view--feed">
      <header className="social-topbar">
        <button className="social-topbar__create" type="button" aria-label="Créer une story ou une publication" onClick={() => setCreateOpen(true)} data-social-create>
          <Plus size={28} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <h1 className="social-topbar__title">Social</h1>
        <span className="social-topbar__spacer" aria-hidden="true" />
      </header>

      {offline && (
        <p className="social-status social-status--offline" id="social-offline-status" role="status">
          <WifiOff size={16} aria-hidden="true" />
          Hors ligne : les comptes pays restent visibles, publier nécessite une connexion.
        </p>
      )}

      <nav className="social-stories-rail" aria-label="Stories" data-social-stories-rail>
        <div className="social-stories-rail__item">
          <button
            className={`social-avatar-ring${ownGroupIndex >= 0 && !groupSeen(storyGroups[ownGroupIndex]) ? ' is-unseen' : ' is-own'}`}
            type="button"
            aria-label={ownGroupIndex >= 0 ? 'Voir votre story' : 'Créer votre story'}
            onClick={() => (ownGroupIndex >= 0 ? openStories(storyGroups[ownGroupIndex].id) : onCreate('story'))}
          >
            <span className="social-avatar social-avatar--initial">{user.name.trim().slice(0, 1).toUpperCase() || '?'}</span>
          </button>
          {ownGroupIndex < 0 && (
            <button className="social-stories-rail__add" type="button" aria-label="Ajouter à votre story" onClick={() => onCreate('story')}>
              <Plus size={14} strokeWidth={3} aria-hidden="true" />
            </button>
          )}
          <span className="social-stories-rail__label">Votre story</span>
        </div>
        {otherGroups.map((group) => (
          <div className="social-stories-rail__item" key={group.id}>
            <button
              className={`social-avatar-ring${groupSeen(group) ? ' is-seen' : ' is-unseen'}`}
              type="button"
              aria-label={`Story de ${group.name}`}
              onClick={() => openStories(group.id)}
              data-story-group={group.id}
            >
              <span className="social-avatar">
                {group.country ? <CountryFlag country={group.country} decorative width={64} /> : group.initial}
              </span>
            </button>
            <span className="social-stories-rail__label">{group.country ? countries[group.country].name : group.name}</span>
          </div>
        ))}
      </nav>

      {loading && posts.length === 0 && <p className="social-status" role="status">Chargement des publications…</p>}

      <div className="social-feed" role="feed" aria-label="Publications" aria-busy={loading}>
        {feed.map((item, index) => {
          const isAuto = item.kind === 'auto'
          const recipe = item.recipe
          const name = isAuto ? item.account.handle : item.post.authorName
          const liked = likes.has(item.id)
          const saved = Boolean(recipe && favorites.has(recipe.id))
          const createdAt = isAuto ? item.createdAt : item.post.createdAt
          const open = expanded.has(item.id)
          const storyGroup = isAuto ? storyGroups.find((group) => group.id === item.account.id) : storyGroups.find((group) => group.id === `user-${item.post.authorId}`)
          const followId = isAuto ? item.account.id : `user-${item.post.authorId}`
          const own = !isAuto && item.post.authorId === ownAuthorId
          return (
            <article className="social-post" key={item.id} aria-posinset={index + 1} aria-setsize={-1} aria-label={`Publication de ${name}${recipe ? ` : ${recipe.title}` : ''}`} data-social-post={isAuto ? 'auto' : 'user'}>
              <header className="social-post__header">
                <button
                  className={`social-post__avatar${storyGroup ? (groupSeen(storyGroup) ? ' is-seen' : ' is-unseen') : ''}`}
                  type="button"
                  aria-label={storyGroup ? `Voir la story de ${name}` : name}
                  onClick={() => storyGroup && openStories(storyGroup.id)}
                  tabIndex={storyGroup ? 0 : -1}
                >
                  <span className="social-avatar social-avatar--small">
                    {isAuto ? <CountryFlag country={item.account.country} decorative width={40} /> : name.trim().slice(0, 1).toUpperCase()}
                  </span>
                </button>
                <span className="social-post__author">
                  <strong>{name}{isAuto && <BadgeCheck size={15} aria-label="Compte officiel" />}</strong>
                  <small>{recipe ? `${countries[recipe.country].name} · ${recipe.region}` : 'Communauté'}</small>
                </span>
                {!own && (
                  <button className={`social-post__follow${following.has(followId) ? ' is-following' : ''}`} type="button" aria-pressed={following.has(followId)} onClick={() => toggleFollow(followId)}>
                    {following.has(followId) ? 'Abonné' : 'Suivre'}
                  </button>
                )}
                <button className="social-post__icon social-post__menu" type="button" aria-label="Plus d’options" onClick={() => setMenuFor(item)}>
                  <Ellipsis size={22} aria-hidden="true" />
                </button>
              </header>

              <div className="social-post__media" onDoubleClick={() => likeWithBurst(item.id)}>
                <img
                  src={isAuto ? item.imageUrl : item.post.photoUrl}
                  alt={recipe ? `Photo de ${recipe.title}` : `Publication de ${name}`}
                  loading={index < 2 ? 'eager' : 'lazy'}
                  decoding="async"
                  draggable={false}
                />
                {burst === item.id && <Heart className="social-post__burst" size={96} fill="currentColor" aria-hidden="true" />}
              </div>

              <div className="social-post__actions">
                <button type="button" className={`social-post__action${liked ? ' is-liked' : ''}`} aria-pressed={liked} aria-label={liked ? 'Je n’aime plus' : 'J’aime'} onClick={() => toggleLike(item.id)}>
                  <Heart size={26} aria-hidden="true" fill={liked ? 'currentColor' : 'none'} />
                  {liked && <span className="social-post__count">1</span>}
                </button>
                {recipe && (
                  <button type="button" className="social-post__action" aria-label="Republier en story" onClick={() => onRepost?.(recipe)}>
                    <Repeat2 size={26} aria-hidden="true" />
                  </button>
                )}
                <button type="button" className="social-post__action" aria-label="Partager" onClick={() => void share(item)}>
                  <Send size={25} aria-hidden="true" />
                </button>
                {recipe && (
                  <button type="button" className={`social-post__action social-post__save${saved ? ' is-saved' : ''}`} aria-pressed={saved} aria-label={saved ? 'Retirer des favoris' : 'Ajouter aux favoris'} onClick={() => onFavorite(recipe.id)}>
                    <Bookmark size={26} aria-hidden="true" fill={saved ? 'currentColor' : 'none'} />
                  </button>
                )}
              </div>

              <PostCaption item={item} name={name} open={open} onExpand={() => setExpanded((current) => new Set(current).add(item.id))} onOpenRecipe={onOpenRecipe} />
              <time className="social-post__time" dateTime={createdAt}>{capitalize(formatRelativeTime(createdAt, now))}</time>
            </article>
          )
        })}
        <div ref={sentinelRef} className="social-feed__sentinel" aria-hidden="true" />
        {!postsHasMore && autoCount < totalAuto && (
          <button className="button button--secondary social-feed__more" type="button" onClick={() => setAutoCount((count) => Math.min(totalAuto, count + PAGE_SIZE))}>
            Afficher plus de publications
          </button>
        )}
      </div>

      <SocialSheet open={createOpen} title="Créer" onClose={() => setCreateOpen(false)}>
        <ul className="social-create-list">
          <li><button type="button" onClick={() => choose('post')} data-social-create-post><Grid3x3 size={24} aria-hidden="true" /> Publication</button></li>
          <li><button type="button" onClick={() => choose('story')} data-social-create-story><CirclePlus size={24} aria-hidden="true" /> Story</button></li>
        </ul>
      </SocialSheet>

      <SocialSheet open={Boolean(menuItem)} title="Options" onClose={() => setMenuFor(null)}>
        {menuItem && (
          <ul className="social-create-list social-options">
            {menuRecipe && <li><button type="button" onClick={() => { setMenuFor(null); onOpenRecipe(menuRecipe) }}><BookOpen size={22} aria-hidden="true" /> Ouvrir la fiche recette</button></li>}
            {menuRecipe && <li><button type="button" onClick={() => { setMenuFor(null); onFavorite(menuRecipe.id) }}><Bookmark size={22} aria-hidden="true" /> {favorites.has(menuRecipe.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}</button></li>}
            <li><button type="button" onClick={() => { setMenuFor(null); void share(menuItem) }}><Send size={22} aria-hidden="true" /> Partager</button></li>
            {menuOwn && menuItem.kind === 'user' && onDeletePost && (
              <li><button type="button" className="is-danger" onClick={() => {
                if (window.confirm('Supprimer cette publication ?')) { onDeletePost(menuItem.post); setMenuFor(null) }
              }}><Trash2 size={22} aria-hidden="true" /> Supprimer votre publication</button></li>
            )}
          </ul>
        )}
      </SocialSheet>

      {viewer && (
        <SocialStoryViewer
          groups={viewer.groups}
          startGroup={viewer.start}
          onClose={() => setViewer(null)}
          onSeen={markSeen}
          onOpenRecipe={onOpenRecipe}
          onDeleteStory={onDeleteStory}
        />
      )}
    </div>
  )
}

function capitalize(value: string) {
  return value.slice(0, 1).toUpperCase() + value.slice(1)
}

function formatIngredient(ingredient: Recipe['ingredients'][number]) {
  const amount = ingredient.quantity !== null ? `${ingredient.quantity}${ingredient.unit ? ` ${ingredient.unit}` : ''} ` : ''
  return `${amount}${ingredient.item}${ingredient.note ? ` (${ingredient.note})` : ''}`
}

/**
 * Légende façon réseau photo : « pseudo + texte » coupé à deux lignes avec « … plus »,
 * qui déroule sur place toute la description (pour un compte pays : la recette complète).
 */
function PostCaption({ item, name, open, onExpand, onOpenRecipe }: {
  item: FeedItem
  name: string
  open: boolean
  onExpand: () => void
  onOpenRecipe: (recipe: Recipe) => void
}) {
  const recipe = item.recipe
  const flag = item.kind === 'auto' ? <CountryFlag country={item.account.country} decorative width={18} /> : null
  const lead = item.kind === 'auto' ? `${item.recipe.title} — ${item.recipe.description}` : item.post.caption
  if (!lead && !recipe) return null
  if (!open) {
    return (
      <div className="social-post__caption" data-social-caption="collapsed">
        <p className="social-post__caption-text"><strong>{name}</strong>{flag && <span className="social-post__caption-flag">{flag}</span>} {lead || recipe?.title}</p>
        {(recipe || (lead?.length ?? 0) > 90 || lead?.includes('\n')) && <button type="button" className="social-post__more" onClick={onExpand}>… plus</button>}
      </div>
    )
  }
  return (
    <div className="social-post__caption is-open" data-social-caption="open">
      <p className="social-post__caption-text"><strong>{name}</strong>{flag && <span className="social-post__caption-flag">{flag}</span>} {lead}</p>
      {recipe && (
        <div className="social-post__recipe">
          {item.kind === 'user' && <p><strong>{recipe.title}</strong></p>}
          <p>{recipe.totalTime} min · {recipe.difficulty} · {recipe.servings} portions</p>
          <p className="social-post__recipe-title">Ingrédients</p>
          <ul>{recipe.ingredients.map((ingredient, index) => <li key={index}>{formatIngredient(ingredient)}</li>)}</ul>
          <p className="social-post__recipe-title">Préparation</p>
          <ol>{recipe.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
          {recipe.tip && <p>{recipe.tip}</p>}
          <button type="button" className="social-post__recipe-link" onClick={() => onOpenRecipe(recipe)}>
            <BookOpen size={15} aria-hidden="true" /> Ouvrir la fiche recette
          </button>
        </div>
      )}
    </div>
  )
}
