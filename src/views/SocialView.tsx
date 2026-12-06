import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BadgeCheck, BookOpen, Bookmark, CirclePlus, Heart, LayoutGrid, MessageCircle, Plus, Send, Trash2, WifiOff } from 'lucide-react'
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
}

const SEEN_KEY = 'cuisine.social.seen.v1'
const LIKES_KEY = 'cuisine.social.likes.v1'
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
}: SocialViewProps) {
  const [now, setNow] = useState(() => Date.now())
  const [createOpen, setCreateOpen] = useState(false)
  const [viewer, setViewer] = useState<{ groups: StoryViewerGroup[]; start: number } | null>(null)
  const [commentsFor, setCommentsFor] = useState<FeedItem | null>(null)
  const [autoCount, setAutoCount] = useState(PAGE_SIZE)
  const [seen, setSeen] = useState(() => readSet(SEEN_KEY))
  const [likes, setLikes] = useState(() => readSet(LIKES_KEY))
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const sentinelRef = useRef<HTMLDivElement>(null)
  const recipeMap = useMemo(() => new Map(recipes.map((recipe) => [recipe.id, recipe])), [recipes])
  const favorites = useMemo(() => new Set(user.favorites), [user.favorites])
  const ownAuthorId = currentAuthorId ?? user.id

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

  return (
    <div className="view social-view social-view--feed">
      <header className="social-topbar">
        <button className="social-topbar__create" type="button" aria-label="Créer une story ou une publication" onClick={() => setCreateOpen(true)} disabled={offline} data-social-create>
          <Plus size={26} aria-hidden="true" />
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
          <button className="social-stories-rail__add" type="button" aria-label="Ajouter à votre story" onClick={() => onCreate('story')} disabled={offline}>
            <Plus size={14} aria-hidden="true" />
          </button>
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
          const own = !isAuto && item.post.authorId === ownAuthorId
          const liked = likes.has(item.id)
          const saved = Boolean(recipe && favorites.has(recipe.id))
          const createdAt = isAuto ? item.createdAt : item.post.createdAt
          const caption = isAuto ? `${item.recipe.title} — ${item.recipe.description}` : item.post.caption
          const open = expanded.has(item.id)
          return (
            <article className="social-post" key={item.id} aria-posinset={index + 1} aria-setsize={-1} aria-label={`Publication de ${name}${recipe ? ` : ${recipe.title}` : ''}`} data-social-post={isAuto ? 'auto' : 'user'}>
              <header className="social-post__header">
                <span className="social-avatar social-avatar--small" aria-hidden="true">
                  {isAuto ? <CountryFlag country={item.account.country} decorative width={34} /> : name.trim().slice(0, 1).toUpperCase()}
                </span>
                <span className="social-post__author">
                  <strong>{name}{isAuto && <BadgeCheck size={14} aria-label="Compte officiel" />}</strong>
                  <small>{recipe ? `${countries[recipe.country].name} · ${recipe.region}` : formatRelativeTime(createdAt, now)}</small>
                </span>
                {own && onDeletePost && (
                  <button className="social-post__icon" type="button" aria-label="Supprimer votre publication" onClick={() => {
                    if (window.confirm('Supprimer cette publication ?')) onDeletePost(item.post)
                  }}><Trash2 size={18} aria-hidden="true" /></button>
                )}
              </header>

              <div className={`social-post__media${isAuto ? ' social-post__media--recipe' : ''}`}>
                <img
                  src={isAuto ? item.imageUrl : item.post.photoUrl}
                  alt={recipe ? `Photo de ${recipe.title}` : `Publication de ${name}`}
                  loading={index < 2 ? 'eager' : 'lazy'}
                  decoding="async"
                  onDoubleClick={() => { if (!liked) toggleLike(item.id) }}
                />
              </div>

              <div className="social-post__actions">
                <button type="button" className={`social-post__icon${liked ? ' is-active' : ''}`} aria-pressed={liked} aria-label={liked ? 'Je n’aime plus' : 'J’aime'} onClick={() => toggleLike(item.id)}>
                  <Heart size={24} aria-hidden="true" fill={liked ? 'currentColor' : 'none'} />
                </button>
                <button type="button" className="social-post__icon" aria-label="Ouvrir les commentaires" onClick={() => setCommentsFor(item)}>
                  <MessageCircle size={24} aria-hidden="true" />
                </button>
                <button type="button" className="social-post__icon" aria-label="Partager" onClick={() => void share(item)}>
                  <Send size={23} aria-hidden="true" />
                </button>
                {recipe && (
                  <button type="button" className={`social-post__icon social-post__save${saved ? ' is-active' : ''}`} aria-pressed={saved} aria-label={saved ? 'Retirer des favoris' : 'Ajouter aux favoris'} onClick={() => onFavorite(recipe.id)}>
                    <Bookmark size={23} aria-hidden="true" fill={saved ? 'currentColor' : 'none'} />
                  </button>
                )}
              </div>

              {caption && (
                <p className={`social-post__caption${open ? ' is-open' : ''}`}>
                  <strong>{name}</strong> {caption}
                  {!open && caption.length > 90 && (
                    <button type="button" className="social-post__more" onClick={() => setExpanded((current) => new Set(current).add(item.id))}>plus</button>
                  )}
                </p>
              )}
              {recipe && (
                <button type="button" className="social-post__comments-link" onClick={() => setCommentsFor(item)}>
                  {isAuto ? 'Voir la recette en commentaire' : `Recette liée : ${recipe.title}`}
                </button>
              )}
              <time className="social-post__time" dateTime={createdAt}>{formatRelativeTime(createdAt, now)}</time>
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
          <li><button type="button" onClick={() => choose('post')} data-social-create-post><LayoutGrid size={22} aria-hidden="true" /> Publication</button></li>
          <li><button type="button" onClick={() => choose('story')} data-social-create-story><CirclePlus size={22} aria-hidden="true" /> Story</button></li>
        </ul>
      </SocialSheet>

      <SocialSheet open={Boolean(commentsFor)} title="Commentaires" tall onClose={() => setCommentsFor(null)}>
        {commentsFor && <PostComments item={commentsFor} onOpenRecipe={(recipe) => { setCommentsFor(null); onOpenRecipe(recipe) }} />}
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

/** Commentaire du compte pays : la recette complète (ingrédients et étapes). */
function PostComments({ item, onOpenRecipe }: { item: FeedItem; onOpenRecipe: (recipe: Recipe) => void }) {
  const recipe = item.recipe
  const author = item.kind === 'auto' ? item.account.handle : item.post.authorName
  return (
    <div className="social-comments">
      <article className="social-comment">
        <span className="social-avatar social-avatar--small" aria-hidden="true">
          {item.kind === 'auto' ? <CountryFlag country={item.account.country} decorative width={34} /> : author.slice(0, 1).toUpperCase()}
        </span>
        <div className="social-comment__body">
          <strong>{author}{item.kind === 'auto' && <BadgeCheck size={13} aria-label="Compte officiel" />}</strong>
          {item.kind === 'user' && item.post.caption && <p>{item.post.caption}</p>}
          {recipe ? (
            <>
              <p className="social-comment__title">{recipe.title}</p>
              <p>{recipe.description}</p>
              <p className="social-comment__meta">{recipe.totalTime} min · {recipe.difficulty} · {recipe.servings} portions</p>
              <h3>Ingrédients</h3>
              <ul>
                {recipe.ingredients.map((ingredient) => (
                  <li key={`${ingredient.item}-${ingredient.unit ?? ''}`}>
                    {ingredient.quantity !== null ? `${ingredient.quantity}${ingredient.unit ? ` ${ingredient.unit}` : ''} ` : ''}{ingredient.item}{ingredient.note ? ` (${ingredient.note})` : ''}
                  </li>
                ))}
              </ul>
              <h3>Préparation</h3>
              <ol>{recipe.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
              <p className="social-comment__tip">{recipe.tip}</p>
              <button className="button button--primary" type="button" onClick={() => onOpenRecipe(recipe)}>
                <BookOpen size={18} aria-hidden="true" /> Ouvrir la fiche
              </button>
            </>
          ) : item.kind === 'user' && !item.post.caption ? <p>Aucun commentaire pour le moment.</p> : null}
        </div>
      </article>
    </div>
  )
}
