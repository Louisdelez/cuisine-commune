import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BadgeCheck, BookOpen, Bookmark, ChevronLeft, Ellipsis, Flag, Heart, MessageCircle, Repeat2, Send, Trash2, UserRound } from 'lucide-react'
import { countries } from '../data/countries'
import {
  addSocialComment,
  fetchSocialActivity,
  fetchSocialComments,
  removeSocialComment,
  socialReportReasons,
  type SocialActivityItem,
  type SocialComment,
  type SocialContentTarget,
  type SocialFollowTarget,
  type SocialPost,
  type SocialReportTarget,
} from '../lib/socialApi'
import { getRecipePhotoCredit } from '../lib/recipePhotos'
import { formatRelativeTime, getAutoStories, type CountryAccount } from '../lib/socialCountryFeed'
import type { SocialStory } from '../lib/socialStories'
import { emptyEngagement, type SocialInteractions } from '../lib/useSocialInteractions'
import type { CountryCode, PublicUser, Recipe } from '../types'
import { CountryFlag } from './CountryFlag'
import { SocialSheet } from './SocialSheet'
import { SocialStoryViewer, type StoryViewerGroup } from './SocialStoryViewer'

/* ------------------------------------------------------------------ */
/* Modèle commun du Social : publications, cibles, comptes             */
/* ------------------------------------------------------------------ */

export type FeedItem =
  | { kind: 'auto'; id: string; account: CountryAccount; recipe: Recipe; imageUrl: string; createdAt: string }
  | { kind: 'user'; id: string; post: SocialPost; recipe?: Recipe }

export interface SocialProfileRef {
  target: SocialFollowTarget
  name: string
  country?: CountryCode
}

export type SocialCreateKind = 'story' | 'post'

export function contentTarget(item: FeedItem): SocialContentTarget {
  return item.kind === 'auto' ? `recipe:${item.recipe.id}` : `post:${item.post.id}`
}

export function authorTarget(item: FeedItem): SocialFollowTarget {
  return item.kind === 'auto' ? `country:${item.account.country}` : `user:${item.post.authorId}`
}

export function authorRef(item: FeedItem): SocialProfileRef {
  return item.kind === 'auto'
    ? { target: `country:${item.account.country}`, name: item.account.handle, country: item.account.country }
    : { target: `user:${item.post.authorId}`, name: item.post.authorName }
}

export function compactCount(value: number): string {
  if (value < 10_000) return value.toLocaleString('fr-CH')
  if (value < 1_000_000) return `${(value / 1_000).toFixed(value < 100_000 ? 1 : 0).replace('.', ',').replace(',0', '')} k`
  return `${(value / 1_000_000).toFixed(1).replace('.', ',').replace(',0', '')} M`
}

const SEEN_KEY = 'cuisine.social.seen.v1'

function readSeen(): Set<string> {
  try {
    const value = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as unknown
    return new Set(Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [])
  } catch {
    return new Set()
  }
}

/* ------------------------------------------------------------------ */
/* Contexte                                                            */
/* ------------------------------------------------------------------ */

interface SocialContextValue {
  user: PublicUser
  recipes: Recipe[]
  recipeMap: Map<string, Recipe>
  ownAuthorId: string
  interactions: SocialInteractions
  favorites: Set<string>
  now: number
  storyGroups: StoryViewerGroup[]
  groupSeen: (group: StoryViewerGroup) => boolean
  storyGroupFor: (target: SocialFollowTarget) => StoryViewerGroup | undefined
  openStories: (groupId: string) => void
  openProfile: (ref: SocialProfileRef) => void
  openPost: (items: FeedItem[], index: number, title: string) => void
  openComments: (item: FeedItem) => void
  openMenu: (item: FeedItem) => void
  openActivity: () => void
  /** Ouvre le panneau « Signaler » pour un contenu ou un compte. */
  openReport: (target: SocialReportTarget, what: string) => void
  /** Vrai si ce contenu, ou son auteur, a été signalé par ce compte (il lui est alors masqué). */
  isHidden: (target: string | null, authorId?: string | null) => boolean
  share: (item: FeedItem) => Promise<void>
  onCreate: (kind: SocialCreateKind) => void
  onFavorite: (recipeId: string) => void
  onOpenRecipe: (recipe: Recipe, story?: SocialStory) => void
  onRepost?: (recipe: Recipe) => void
  onToast: (message: string) => void
  renderProfile: (ref: SocialProfileRef, onBack: () => void) => ReactNode
}

const SocialContext = createContext<SocialContextValue | null>(null)

export function useSocial(): SocialContextValue {
  const value = useContext(SocialContext)
  if (!value) throw new Error('useSocial doit être utilisé dans SocialHost.')
  return value
}

export interface SocialHostProps {
  user: PublicUser
  recipes: Recipe[]
  stories: SocialStory[]
  ownAuthorId?: string | null
  interactions: SocialInteractions
  onCreate: (kind: SocialCreateKind) => void
  onDeleteStory: (story: SocialStory) => void
  onDeletePost?: (post: SocialPost) => void
  onOpenRecipe: (recipe: Recipe, story?: SocialStory) => void
  onFavorite: (recipeId: string) => void
  onRepost?: (recipe: Recipe) => void
  onToast: (message: string) => void
  /** Écran de profil (fourni par l’hôte pour éviter une dépendance circulaire). */
  renderProfile: (ref: SocialProfileRef, onBack: () => void) => ReactNode
  children: ReactNode
}

/**
 * Hôte du Social façon réseau photo : contexte partagé (fil, profils) et couches
 * plein écran (profils empilés, publication ouverte, commentaires, options, stories).
 */
export function SocialHost({
  user, recipes, stories, ownAuthorId, interactions, onCreate, onDeleteStory, onDeletePost,
  onOpenRecipe, onFavorite, onRepost, onToast, renderProfile, children,
}: SocialHostProps) {
  const [now, setNow] = useState(() => Date.now())
  const [seen, setSeen] = useState(readSeen)
  const [viewer, setViewer] = useState<{ groups: StoryViewerGroup[]; start: number } | null>(null)
  const [profiles, setProfiles] = useState<SocialProfileRef[]>([])
  const [postView, setPostView] = useState<{ items: FeedItem[]; index: number; title: string } | null>(null)
  const [commentsFor, setCommentsFor] = useState<FeedItem | null>(null)
  const [menuFor, setMenuFor] = useState<FeedItem | null>(null)
  const [activityOpen, setActivityOpen] = useState(false)
  const [reportFor, setReportFor] = useState<{ target: SocialReportTarget; what: string } | null>(null)
  const reported = interactions.reported
  const isHidden = useCallback((target: string | null, authorId?: string | null) => (
    Boolean(target && reported.has(target)) || Boolean(authorId && reported.has(`user:${authorId}`))
  ), [reported])
  const recipeMap = useMemo(() => new Map(recipes.map((recipe) => [recipe.id, recipe])), [recipes])
  const favorites = useMemo(() => new Set(user.favorites), [user.favorites])
  const own = ownAuthorId ?? user.id

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    document.body.classList.add('social-dark')
    return () => document.body.classList.remove('social-dark')
  }, [])

  const storyGroups = useMemo<StoryViewerGroup[]>(() => {
    const active = stories.filter((story) => Date.parse(story.expiresAt) > now && !isHidden(`story:${story.id}`, story.authorId))
      .sort((left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt))
    const byAuthor = new Map<string, SocialStory[]>()
    for (const story of active) {
      if (!byAuthor.has(story.authorId)) byAuthor.set(story.authorId, [])
      byAuthor.get(story.authorId)!.push(story)
    }
    const userGroups: StoryViewerGroup[] = [...byAuthor.entries()].map(([authorId, list]) => ({
      id: `user-${authorId}`,
      name: authorId === own ? 'Votre story' : list[0].authorName,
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
        own: authorId === own,
      })),
    }))
    userGroups.sort((left, right) => Number(right.id === `user-${own}`) - Number(left.id === `user-${own}`))
    const autoGroups: StoryViewerGroup[] = getAutoStories(recipes, now).map((auto) => ({
      id: auto.account.id,
      name: auto.account.handle,
      country: auto.account.country,
      verified: true,
      items: [{ id: auto.id, kind: 'auto' as const, imageUrl: auto.imageUrl, createdAt: auto.createdAt, recipe: auto.recipe }],
    }))
    return [...userGroups, ...autoGroups]
  }, [isHidden, now, own, recipeMap, recipes, stories])

  const groupSeen = useCallback((group: StoryViewerGroup) => group.items.every((item) => seen.has(item.id)), [seen])

  const markSeen = useCallback((itemId: string) => {
    setSeen((current) => {
      if (current.has(itemId)) return current
      const next = new Set(current).add(itemId)
      try { localStorage.setItem(SEEN_KEY, JSON.stringify([...next].slice(-2_000))) } catch { /* stockage plein */ }
      return next
    })
  }, [])

  const storyGroupFor = useCallback((target: SocialFollowTarget) => {
    if (target.startsWith('country:')) return storyGroups.find((group) => group.id === `country-${target.slice(8).toLowerCase()}`)
    return storyGroups.find((group) => group.id === `user-${target.slice(5)}`)
  }, [storyGroups])

  const openStories = useCallback((groupId: string) => {
    const start = storyGroups.findIndex((group) => group.id === groupId)
    if (start >= 0) setViewer({ groups: storyGroups, start })
  }, [storyGroups])

  const share = useCallback(async (item: FeedItem) => {
    const recipe = item.recipe
    const title = recipe?.title ?? 'Cuisine Commune'
    const url = recipe ? `${window.location.origin}/#recette/${recipe.country}/${encodeURIComponent(recipe.slug)}` : window.location.href
    try {
      if (navigator.share) await navigator.share({ title, url })
      else {
        await navigator.clipboard?.writeText(url)
        onToast('Lien copié')
      }
    } catch { /* partage annulé */ }
  }, [onToast])

  const value = useMemo<SocialContextValue>(() => ({
    user, recipes, recipeMap, ownAuthorId: own, interactions, favorites, now, storyGroups, groupSeen, storyGroupFor, openStories,
    openProfile: (ref) => setProfiles((stack) => [...stack, ref]),
    openPost: (items, index, title) => setPostView({ items, index, title }),
    openComments: setCommentsFor,
    openMenu: setMenuFor,
    openActivity: () => setActivityOpen(true),
    openReport: (target, what) => setReportFor({ target, what }),
    isHidden,
    share, onCreate, onFavorite, onOpenRecipe, onRepost, onToast, renderProfile,
  }), [favorites, groupSeen, interactions, isHidden, now, onCreate, onFavorite, onOpenRecipe, onRepost, onToast, openStories, own, recipeMap, recipes, renderProfile, share, storyGroupFor, storyGroups, user])

  const menuRecipe = menuFor?.recipe
  const menuOwn = Boolean(menuFor && menuFor.kind === 'user' && menuFor.post.authorId === own)
  const topProfile = profiles[profiles.length - 1]

  return (
    <SocialContext.Provider value={value}>
      {children}

      {topProfile && (
        <div className="social-layer" key={`${profiles.length}-${topProfile.target}`} data-social-profile-layer>
          {renderProfile(topProfile, () => setProfiles((stack) => stack.slice(0, -1)))}
        </div>
      )}

      {postView && <PostListLayer {...postView} onBack={() => setPostView(null)} />}

      {activityOpen && <ActivityLayer onBack={() => setActivityOpen(false)} />}

      <SocialSheet open={Boolean(commentsFor)} title="Commentaires" tall onClose={() => setCommentsFor(null)}>
        {commentsFor && <CommentsPanel item={commentsFor} onOpenProfile={(ref) => { setCommentsFor(null); setProfiles((stack) => [...stack, ref]) }} />}
      </SocialSheet>

      <SocialSheet open={Boolean(menuFor)} title="Options" onClose={() => setMenuFor(null)}>
        {menuFor && (
          <ul className="social-create-list social-options">
            {menuRecipe && <li><button type="button" onClick={() => { setMenuFor(null); onOpenRecipe(menuRecipe) }}><BookOpen size={22} aria-hidden="true" /> Ouvrir la fiche recette</button></li>}
            {menuRecipe && <li><button type="button" onClick={() => { setMenuFor(null); onFavorite(menuRecipe.id) }}><Bookmark size={22} aria-hidden="true" /> {favorites.has(menuRecipe.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}</button></li>}
            <li><button type="button" onClick={() => { setMenuFor(null); setProfiles((stack) => [...stack, authorRef(menuFor)]) }}><UserRound size={22} aria-hidden="true" /> À propos de ce compte</button></li>
            <li><button type="button" onClick={() => { setMenuFor(null); void share(menuFor) }}><Send size={22} aria-hidden="true" /> Partager</button></li>
            {!menuOwn && menuFor.kind === 'user' && (
              <li><button type="button" className="is-danger" onClick={() => { setMenuFor(null); setReportFor({ target: `post:${menuFor.post.id}`, what: 'cette publication' }) }} data-social-report-open><Flag size={22} aria-hidden="true" /> Signaler</button></li>
            )}
            {menuOwn && menuFor.kind === 'user' && onDeletePost && (
              <li><button type="button" className="is-danger" onClick={() => {
                if (window.confirm('Supprimer cette publication ?')) { onDeletePost(menuFor.post); setMenuFor(null); setPostView(null) }
              }}><Trash2 size={22} aria-hidden="true" /> Supprimer votre publication</button></li>
            )}
          </ul>
        )}
      </SocialSheet>

      <SocialSheet open={Boolean(reportFor)} title="Signaler" onClose={() => setReportFor(null)}>
        {reportFor && (
          <div className="social-report" data-social-report>
            <p className="social-report__intro">Pourquoi signalez-vous {reportFor.what} ? Il sera masqué pour vous tout de suite, puis examiné.</p>
            <ul className="social-create-list social-options">
              {socialReportReasons.map((reason) => (
                <li key={reason.value}>
                  <button type="button" data-social-report-reason={reason.value} onClick={() => {
                    const current = reportFor
                    setReportFor(null)
                    setMenuFor(null)
                    void interactions.report(current.target, reason.value).then((done) => {
                      if (done) onToast(current.target.startsWith('user:') ? 'Merci. Ce compte est masqué pour vous et sera examiné.' : 'Merci. Ce contenu est masqué pour vous et sera examiné.')
                    })
                  }}>{reason.label}</button>
                </li>
              ))}
            </ul>
          </div>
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
    </SocialContext.Provider>
  )
}

/* ------------------------------------------------------------------ */
/* Avatar avec anneau de story                                          */
/* ------------------------------------------------------------------ */

export function SocialAvatar({ target, name, country, size = 'small', onClick }: {
  target: SocialFollowTarget
  name: string
  country?: CountryCode
  size?: 'small' | 'large'
  onClick?: () => void
}) {
  const { storyGroupFor, groupSeen, openStories } = useSocial()
  const group = storyGroupFor(target)
  const ring = group ? (groupSeen(group) ? ' is-seen' : ' is-unseen') : ''
  const content = country
    ? <CountryFlag country={country} decorative width={size === 'large' ? 96 : 40} />
    : name.trim().slice(0, 1).toUpperCase() || '?'
  return (
    <button
      type="button"
      className={`social-ring social-ring--${size}${ring}`}
      aria-label={group ? `Voir la story de ${name}` : `Profil de ${name}`}
      onClick={() => (group ? openStories(group.id) : onClick?.())}
    >
      <span className={`social-ring__avatar${country ? '' : ' social-ring__avatar--initial'}`}>{content}</span>
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Publication du fil                                                   */
/* ------------------------------------------------------------------ */

export function SocialPostCard({ item, index }: { item: FeedItem; index: number }) {
  const social = useSocial()
  const { interactions, favorites, ownAuthorId, now } = social
  const [expanded, setExpanded] = useState(false)
  const [burst, setBurst] = useState(false)
  const target = contentTarget(item)
  const follow = authorTarget(item)
  const ref = authorRef(item)
  const engagement = interactions.engagement[target] ?? emptyEngagement()
  const recipe = item.recipe
  const isAuto = item.kind === 'auto'
  const own = !isAuto && item.post.authorId === ownAuthorId
  const saved = Boolean(recipe && favorites.has(recipe.id))
  const createdAt = isAuto ? item.createdAt : item.post.createdAt
  const following = interactions.following.has(follow)
  const openAuthor = () => social.openProfile(ref)

  if (!isAuto && social.isHidden(target, item.post.authorId)) return null
  // Photos sous licence (Wikimedia Commons…) : le crédit reste accessible en un geste dans le fil.
  const rawCredit = isAuto && recipe ? getRecipePhotoCredit(recipe.id) : undefined
  const photoCredit = rawCredit && rawCredit.kind !== 'illustration' ? rawCredit : undefined

  const likeWithBurst = () => {
    if (!engagement.liked) interactions.toggleLike(target, true)
    setBurst(true)
    window.setTimeout(() => setBurst(false), 900)
  }

  return (
    <article className="social-post" aria-posinset={index + 1} aria-setsize={-1} aria-label={`Publication de ${ref.name}${recipe ? ` : ${recipe.title}` : ''}`} data-social-post={isAuto ? 'auto' : 'user'}>
      <header className="social-post__header">
        <SocialAvatar target={follow} name={ref.name} country={ref.country} onClick={openAuthor} />
        <button type="button" className="social-post__author" onClick={openAuthor}>
          <strong>{ref.name}{isAuto && <BadgeCheck size={15} aria-label="Compte officiel" />}</strong>
          <small>{recipe ? `${countries[recipe.country].name} · ${recipe.region}` : 'Communauté'}</small>
        </button>
        {!own && !following && (
          <button className="social-post__follow" type="button" onClick={() => interactions.toggleFollow(follow)}>Suivre</button>
        )}
        <button className="social-post__icon social-post__menu" type="button" aria-label="Plus d’options" onClick={() => social.openMenu(item)}>
          <Ellipsis size={22} aria-hidden="true" />
        </button>
      </header>

      <div className="social-post__media" onDoubleClick={likeWithBurst}>
        <img
          src={isAuto ? item.imageUrl : item.post.photoUrl}
          alt={recipe ? `Photo de ${recipe.title}` : `Publication de ${ref.name}`}
          loading={index < 2 ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
        />
        {burst && <Heart className="social-post__burst" size={96} fill="currentColor" aria-hidden="true" />}
        {photoCredit && (
          <details className="social-post__credit" onDoubleClick={(event) => event.stopPropagation()}>
            <summary aria-label="Crédit de la photo">Photo · {photoCredit.license}</summary>
            <span>
              « <a href={photoCredit.sourceUrl} target="_blank" rel="noreferrer">{photoCredit.title}</a> » — {photoCredit.author},{' '}
              <a href={photoCredit.licenseUrl || photoCredit.sourceUrl} target="_blank" rel="noreferrer">{photoCredit.license}</a>
            </span>
          </details>
        )}
      </div>

      <div className="social-post__actions">
        <button type="button" className={`social-post__action${engagement.liked ? ' is-liked' : ''}`} aria-pressed={engagement.liked} aria-label={engagement.liked ? 'Je n’aime plus' : 'J’aime'} onClick={() => interactions.toggleLike(target)}>
          <Heart size={26} aria-hidden="true" fill={engagement.liked ? 'currentColor' : 'none'} />
          {engagement.likes > 0 && <span className="social-post__count">{compactCount(engagement.likes)}</span>}
        </button>
        <button type="button" className="social-post__action" aria-label="Commentaires" onClick={() => social.openComments(item)}>
          <MessageCircle size={26} aria-hidden="true" />
          {engagement.comments > 0 && <span className="social-post__count">{compactCount(engagement.comments)}</span>}
        </button>
        {recipe && social.onRepost && (
          <button type="button" className="social-post__action" aria-label="Republier en story" onClick={() => social.onRepost?.(recipe)}>
            <Repeat2 size={26} aria-hidden="true" />
          </button>
        )}
        <button type="button" className="social-post__action" aria-label="Partager" onClick={() => void social.share(item)}>
          <Send size={25} aria-hidden="true" />
        </button>
        {recipe && (
          <button type="button" className={`social-post__action social-post__save${saved ? ' is-saved' : ''}`} aria-pressed={saved} aria-label={saved ? 'Retirer des favoris' : 'Ajouter aux favoris'} onClick={() => social.onFavorite(recipe.id)}>
            <Bookmark size={26} aria-hidden="true" fill={saved ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      {engagement.likedBy && engagement.likes > 0 && (
        <p className="social-post__liked-by">
          Aimé par <strong>{engagement.liked ? 'vous' : engagement.likedBy}</strong>
          {engagement.likes > 1 && <> et <strong>{engagement.likes - 1 === 1 ? '1 autre personne' : `${compactCount(engagement.likes - 1)} autres personnes`}</strong></>}
        </p>
      )}

      <PostCaption item={item} name={ref.name} open={expanded} onExpand={() => setExpanded(true)} onOpenAuthor={openAuthor} />
      {engagement.comments > 0 && (
        <button type="button" className="social-post__view-comments" onClick={() => social.openComments(item)}>
          {engagement.comments === 1 ? 'Voir le commentaire' : `Voir les ${compactCount(engagement.comments)} commentaires`}
        </button>
      )}
      <time className="social-post__time" dateTime={createdAt}>{capitalize(formatRelativeTime(createdAt, now))}</time>
    </article>
  )
}

function capitalize(value: string) {
  return value.slice(0, 1).toUpperCase() + value.slice(1)
}

function formatIngredient(ingredient: Recipe['ingredients'][number]) {
  const amount = ingredient.quantity !== null ? `${ingredient.quantity}${ingredient.unit ? ` ${ingredient.unit}` : ''} ` : ''
  return `${amount}${ingredient.item}${ingredient.note ? ` (${ingredient.note})` : ''}`
}

/** Légende coupée à deux lignes avec « … plus » qui déroule sur place toute la description. */
function PostCaption({ item, name, open, onExpand, onOpenAuthor }: {
  item: FeedItem
  name: string
  open: boolean
  onExpand: () => void
  onOpenAuthor: () => void
}) {
  const { onOpenRecipe } = useSocial()
  const recipe = item.recipe
  const flag = item.kind === 'auto' ? <CountryFlag country={item.account.country} decorative width={18} /> : null
  const lead = item.kind === 'auto' ? `${item.recipe.title} — ${item.recipe.description}` : item.post.caption
  if (!lead && !recipe) return null
  const author = <button type="button" className="social-post__caption-author" onClick={onOpenAuthor}>{name}</button>
  if (!open) {
    return (
      <div className="social-post__caption" data-social-caption="collapsed">
        <p className="social-post__caption-text">{author}{flag && <span className="social-post__caption-flag">{flag}</span>} {lead || recipe?.title}</p>
        {(recipe || (lead?.length ?? 0) > 90 || lead?.includes('\n')) && <button type="button" className="social-post__more" onClick={onExpand}>… plus</button>}
      </div>
    )
  }
  return (
    <div className="social-post__caption is-open" data-social-caption="open">
      <p className="social-post__caption-text">{author}{flag && <span className="social-post__caption-flag">{flag}</span>} {lead}</p>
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

/* ------------------------------------------------------------------ */
/* Commentaires                                                         */
/* ------------------------------------------------------------------ */

function CommentsPanel({ item, onOpenProfile }: { item: FeedItem; onOpenProfile: (ref: SocialProfileRef) => void }) {
  const { user, ownAuthorId, interactions, now, onToast, isHidden, openReport } = useSocial()
  const target = contentTarget(item)
  const [comments, setComments] = useState<SocialComment[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const postOwner = item.kind === 'user' && item.post.authorId === ownAuthorId
  const ref = authorRef(item)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchSocialComments(target)
      .then((result) => { if (!cancelled) { setComments(result.comments); setHasMore(result.hasMore) } })
      .catch(() => { if (!cancelled) setComments([]) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [target])

  const loadMore = async () => {
    const last = comments[comments.length - 1]
    if (!last) return
    const result = await fetchSocialComments(target, last.createdAt).catch(() => null)
    if (!result) return
    setComments((current) => [...current, ...result.comments])
    setHasMore(result.hasMore)
  }

  const send = async () => {
    const body = draft.trim()
    if (!body || sending) return
    if (!interactions.enabled) return onToast(user.id === 'guest' ? 'Connectez-vous pour commenter' : 'Le serveur communautaire est indisponible pour le moment')
    setSending(true)
    try {
      const comment = await addSocialComment({ id: user.id, name: user.name }, target, body)
      setComments((current) => [comment, ...current])
      interactions.adjustComments(target, 1)
      setDraft('')
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Commentaire impossible pour le moment')
    } finally {
      setSending(false)
    }
    return undefined
  }

  const remove = async (comment: SocialComment) => {
    if (!window.confirm('Supprimer ce commentaire ?')) return
    try {
      await removeSocialComment({ id: user.id, name: user.name }, comment.id)
      setComments((current) => current.filter((entry) => entry.id !== comment.id))
      interactions.adjustComments(target, -1)
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Suppression impossible')
    }
  }

  const caption = item.kind === 'auto' ? item.recipe.title : item.post.caption

  return (
    <div className="social-comments-panel" data-social-comments>
      <div className="social-comments-panel__list">
        {caption && (
          <div className="social-comment social-comment--caption">
            <span className="social-comment__avatar">{ref.country ? <CountryFlag country={ref.country} decorative width={32} /> : ref.name.slice(0, 1).toUpperCase()}</span>
            <p><strong>{ref.name}</strong> {caption}</p>
          </div>
        )}
        {loading && <p className="social-comments-panel__empty">Chargement…</p>}
        {!loading && !comments.length && (
          <div className="social-comments-panel__empty">
            <strong>Aucun commentaire pour le moment</strong>
            <span>Lancez la conversation.</span>
          </div>
        )}
        {comments.filter((comment) => !isHidden(`comment:${comment.id}`, comment.authorId)).map((comment) => (
          <div className="social-comment" key={comment.id} data-social-comment>
            <button type="button" className="social-comment__avatar" aria-label={`Profil de ${comment.authorName}`} onClick={() => onOpenProfile({ target: `user:${comment.authorId}`, name: comment.authorName })}>
              {comment.authorName.slice(0, 1).toUpperCase()}
            </button>
            <div className="social-comment__content">
              <p><strong>{comment.authorName}</strong> <small>{formatRelativeTime(comment.createdAt, now)}</small></p>
              <p className="social-comment__body">{comment.body}</p>
            </div>
            {(comment.authorId === ownAuthorId || postOwner) && (
              <button type="button" className="social-comment__delete" aria-label="Supprimer ce commentaire" onClick={() => void remove(comment)}><Trash2 size={16} aria-hidden="true" /></button>
            )}
            {comment.authorId !== ownAuthorId && interactions.enabled && (
              <button type="button" className="social-comment__delete" aria-label="Signaler ce commentaire" onClick={() => openReport(`comment:${comment.id}`, 'ce commentaire')} data-social-comment-report><Flag size={15} aria-hidden="true" /></button>
            )}
          </div>
        ))}
        {hasMore && <button type="button" className="social-comments-panel__more" onClick={() => void loadMore()}>Voir plus de commentaires</button>}
      </div>
      <form className="social-comments-panel__composer" onSubmit={(event) => { event.preventDefault(); void send() }}>
        <span className="social-comment__avatar" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span>
        <textarea
          ref={inputRef}
          value={draft}
          rows={1}
          maxLength={1_000}
          placeholder="Ajouter un commentaire…"
          aria-label="Ajouter un commentaire"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send() } }}
          data-social-comment-input
        />
        <button type="submit" disabled={!draft.trim() || sending}>Publier</button>
      </form>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Publications ouvertes depuis une grille de profil                    */
/* ------------------------------------------------------------------ */

/** Nombre de publications ajoutées à chaque fois qu’on approche d’un bord de la liste. */
const POST_LAYER_PAGE = 10

function PostListLayer({ items, index, title, onBack }: { items: FeedItem[]; index: number; title: string; onBack: () => void }) {
  const { interactions: { ensureEngagement } } = useSocial()
  const listRef = useRef<HTMLDivElement>(null)
  const topRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  // Seule une fenêtre autour de la photo touchée est affichée (un pays en a 800) ;
  // elle s’agrandit quand on approche du haut ou du bas.
  const observable = typeof IntersectionObserver !== 'undefined'
  const initialRange = useCallback(() => observable
    ? { start: Math.max(0, index - 2), end: Math.min(items.length, index + POST_LAYER_PAGE) }
    : { start: 0, end: items.length }, [index, items.length, observable])
  const [range, setRange] = useState(initialRange)
  const heightBeforePrepend = useRef<number | null>(null)

  useEffect(() => { setRange(initialRange()) }, [initialRange])

  useEffect(() => {
    const element = listRef.current?.querySelector<HTMLElement>(`[data-post-index="${index}"]`)
    element?.scrollIntoView({ block: 'start' })
  }, [index])

  useEffect(() => {
    if (!observable) return undefined
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        if (entry.target === bottomRef.current) {
          setRange((current) => current.end >= items.length ? current : { ...current, end: Math.min(items.length, current.end + POST_LAYER_PAGE) })
        } else if (entry.target === topRef.current) {
          setRange((current) => {
            if (current.start <= 0) return current
            heightBeforePrepend.current = listRef.current?.scrollHeight ?? null
            return { ...current, start: Math.max(0, current.start - POST_LAYER_PAGE) }
          })
        }
      }
    }, { root: listRef.current, rootMargin: '600px 0px' })
    if (topRef.current) observer.observe(topRef.current)
    if (bottomRef.current) observer.observe(bottomRef.current)
    return () => observer.disconnect()
  }, [items.length, observable])

  // Publications ajoutées au-dessus : garder à l’écran celle qu’on regardait.
  useLayoutEffect(() => {
    const before = heightBeforePrepend.current
    const list = listRef.current
    if (before === null || !list) return
    heightBeforePrepend.current = null
    list.scrollTop += list.scrollHeight - before
  }, [range.start])

  const visible = items.slice(range.start, range.end)
  return (
    <div className="social-layer" data-social-post-layer>
      <header className="social-layer__bar">
        <button type="button" className="social-layer__back" aria-label="Retour" onClick={onBack}><ChevronLeft size={28} aria-hidden="true" /></button>
        <h2>{title}</h2>
        <span aria-hidden="true" />
      </header>
      <div className="social-layer__scroll" ref={listRef}>
        <div ref={topRef} aria-hidden="true" />
        <div className="social-feed">
          {visible.map((entry, offset) => {
            const position = range.start + offset
            return (
              <div key={entry.id} data-post-index={position}>
                <EngagementOnView item={entry} />
                <SocialPostCard item={entry} index={position} />
              </div>
            )
          })}
        </div>
        <div ref={bottomRef} aria-hidden="true" />
      </div>
    </div>
  )
}

function EngagementOnView({ item }: { item: FeedItem }) {
  const { interactions: { ensureEngagement } } = useSocial()
  const target = contentTarget(item)
  useEffect(() => { ensureEngagement([target]) }, [ensureEngagement, target])
  return null
}

/* ------------------------------------------------------------------ */
/* Activité (J’aime, commentaires, nouveaux abonnés)                    */
/* ------------------------------------------------------------------ */

function ActivityLayer({ onBack }: { onBack: () => void }) {
  const { user, interactions, now, openProfile } = useSocial()
  const [items, setItems] = useState<SocialActivityItem[] | null>(null)

  useEffect(() => {
    if (!interactions.enabled) {
      setItems([])
      return undefined
    }
    let cancelled = false
    fetchSocialActivity({ id: user.id, name: user.name })
      .then((result) => { if (!cancelled) setItems(result) })
      .catch(() => { if (!cancelled) setItems([]) })
    return () => { cancelled = true }
  }, [interactions.enabled, user.id, user.name])

  const describe = (item: SocialActivityItem) => {
    if (item.type === 'like') return 'a aimé votre publication.'
    if (item.type === 'follow') return 'a commencé à vous suivre.'
    return <>a commenté : {item.body}</>
  }

  return (
    <div className="social-layer" data-social-activity>
      <header className="social-layer__bar">
        <button type="button" className="social-layer__back" aria-label="Retour" onClick={onBack}><ChevronLeft size={28} aria-hidden="true" /></button>
        <h2>Notifications</h2>
        <span aria-hidden="true" />
      </header>
      <div className="social-layer__scroll">
        {items === null && <p className="social-activity__empty">Chargement…</p>}
        {items && !items.length && (
          <div className="social-activity__empty">
            <Heart size={44} aria-hidden="true" />
            <strong>Activité sur vos publications</strong>
            <span>{interactions.enabled ? 'Quand quelqu’un aime ou commente vos publications, ou commence à vous suivre, vous le verrez ici.' : 'Connectez-vous pour voir votre activité.'}</span>
          </div>
        )}
        {items && items.length > 0 && (
          <ul className="social-activity">
            {items.map((item, index) => (
              <li key={`${item.type}-${item.actorId}-${item.createdAt}-${index}`}>
                <button type="button" className="social-comment__avatar" aria-label={`Profil de ${item.actorName}`} onClick={() => openProfile({ target: `user:${item.actorId}`, name: item.actorName })}>
                  {item.actorName.slice(0, 1).toUpperCase()}
                </button>
                <p><strong>{item.actorName}</strong> {describe(item)} <small>{formatRelativeTime(item.createdAt, now)}</small></p>
                {item.type === 'follow' ? (
                  !interactions.following.has(`user:${item.actorId}`) && (
                    <button type="button" className="social-activity__follow" onClick={() => interactions.toggleFollow(`user:${item.actorId}`)}>Suivre en retour</button>
                  )
                ) : item.photoUrl ? <img src={item.photoUrl} alt="" /> : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
