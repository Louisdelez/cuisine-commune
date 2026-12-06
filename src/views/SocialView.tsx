import { useEffect, useMemo, useRef, useState } from 'react'
import { CirclePlus, Grid3x3, Heart, Plus, WifiOff } from 'lucide-react'
import { CountryFlag } from '../components/CountryFlag'
import { SocialHost, SocialPostCard, contentTarget, useSocial, type FeedItem, type SocialCreateKind, type SocialProfileRef } from '../components/SocialHost'
import { SocialProfileScreen } from '../components/SocialProfileScreen'
import { SocialSheet } from '../components/SocialSheet'
import { countries } from '../data/countries'
import type { SocialPost } from '../lib/socialApi'
import { getAutoPostCount, getAutoPosts } from '../lib/socialCountryFeed'
import type { SocialStory } from '../lib/socialStories'
import { useSocialInteractions, type SocialInteractions } from '../lib/useSocialInteractions'
import type { PublicUser, Recipe } from '../types'

export type { SocialCreateKind } from '../components/SocialHost'

export interface SocialViewProps {
  user: PublicUser
  recipes: Recipe[]
  stories: SocialStory[]
  posts?: SocialPost[]
  postsHasMore?: boolean
  currentAuthorId?: string | null
  loading?: boolean
  offline?: boolean
  /** J’aime, commentaires et abonnements réels ; un état vide est utilisé sinon (tests). */
  interactions?: SocialInteractions
  onCreate: (kind: SocialCreateKind) => void
  onDeleteStory: (story: SocialStory) => void
  onDeletePost?: (post: SocialPost) => void
  onLoadMorePosts?: () => void
  onOpenRecipe: (recipe: Recipe, story?: SocialStory) => void
  onFavorite: (recipeId: string) => void
  onRepost?: (recipe: Recipe) => void
  onToast?: (message: string) => void
}

const PAGE_SIZE = 12
const noop = () => undefined

export function SocialView(props: SocialViewProps) {
  const fallback = useSocialInteractions(null, false, props.onToast ?? noop)
  const interactions = props.interactions ?? fallback
  const own = props.currentAuthorId ?? props.user.id
  const renderProfile = (ref: SocialProfileRef, onBack: () => void) => (
    <SocialProfileScreen profile={ref} isOwn={ref.target === `user:${own}`} onBack={onBack} />
  )
  return (
    <SocialHost
      user={props.user}
      recipes={props.recipes}
      stories={props.stories}
      ownAuthorId={props.currentAuthorId}
      interactions={interactions}
      onCreate={props.onCreate}
      onDeleteStory={props.onDeleteStory}
      onDeletePost={props.onDeletePost}
      onOpenRecipe={props.onOpenRecipe}
      onFavorite={props.onFavorite}
      onRepost={props.onRepost}
      onToast={props.onToast ?? noop}
      renderProfile={renderProfile}
    >
      <SocialHome {...props} />
    </SocialHost>
  )
}

function SocialHome({ posts = [], postsHasMore = false, loading = false, offline = false, onLoadMorePosts }: SocialViewProps) {
  const { user, recipes, recipeMap, ownAuthorId, interactions, now, storyGroups, groupSeen, openStories, onCreate, openActivity, openProfile } = useSocial()
  const [createOpen, setCreateOpen] = useState(false)
  const [autoCount, setAutoCount] = useState(PAGE_SIZE)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const ownGroup = storyGroups.find((group) => group.id === `user-${ownAuthorId}`)
  const otherGroups = storyGroups.filter((group) => group.id !== `user-${ownAuthorId}`)

  const totalAuto = useMemo(() => getAutoPostCount(recipes), [recipes])
  const feed = useMemo<FeedItem[]>(() => [
    ...posts.map((post) => ({ kind: 'user' as const, id: post.id, post, recipe: post.recipeId ? recipeMap.get(post.recipeId) : undefined })),
    ...getAutoPosts(recipes, 0, autoCount, now).map((auto) => ({ kind: 'auto' as const, ...auto })),
  ], [autoCount, now, posts, recipeMap, recipes])

  const { ensureEngagement } = interactions
  useEffect(() => {
    ensureEngagement(feed.map(contentTarget))
  }, [feed, ensureEngagement])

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

  const choose = (kind: SocialCreateKind) => {
    setCreateOpen(false)
    onCreate(kind)
  }

  const ownRef: SocialProfileRef = { target: `user:${ownAuthorId}`, name: user.name }

  return (
    <div className="view social-view social-view--feed">
      <header className="social-topbar">
        <button className="social-topbar__create" type="button" aria-label="Créer une story ou une publication" onClick={() => setCreateOpen(true)} data-social-create>
          <Plus size={28} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <h1 className="social-topbar__title">Social</h1>
        <button className="social-topbar__create" type="button" aria-label="Notifications" onClick={openActivity} data-social-activity-open>
          <Heart size={26} aria-hidden="true" />
        </button>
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
            className={`social-avatar-ring${ownGroup && !groupSeen(ownGroup) ? ' is-unseen' : ownGroup ? ' is-seen' : ' is-own'}`}
            type="button"
            aria-label={ownGroup ? 'Voir votre story' : 'Créer votre story'}
            onClick={() => (ownGroup ? openStories(ownGroup.id) : onCreate('story'))}
          >
            <span className="social-avatar social-avatar--initial">{user.name.trim().slice(0, 1).toUpperCase() || '?'}</span>
          </button>
          {!ownGroup && (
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
        {feed.map((item, index) => <SocialPostCard key={item.id} item={item} index={index} />)}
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
          <li><button type="button" onClick={() => { setCreateOpen(false); openProfile(ownRef) }}><span className="social-create-list__avatar" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span> Mon profil</button></li>
        </ul>
      </SocialSheet>
    </div>
  )
}
