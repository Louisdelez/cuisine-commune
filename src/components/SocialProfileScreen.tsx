import { useEffect, useMemo, useRef, useState } from 'react'
import { BadgeCheck, Bookmark, Camera, ChevronLeft, Flag, Grid3x3, Heart, Menu, Plus, SquarePlus } from 'lucide-react'
import { countries } from '../data/countries'
import { fetchSocialAuthorPosts, fetchSocialProfile, type SocialPost, type SocialProfileStats } from '../lib/socialApi'
import { countryAccounts, recipeImageUrl } from '../lib/socialCountryFeed'
import type { Recipe } from '../types'
import { CountryFlag } from './CountryFlag'
import { RecipeVisual } from './RecipeVisual'
import { compactCount, useSocial, type FeedItem, type SocialProfileRef } from './SocialHost'

export interface SocialProfileScreenProps {
  profile: SocialProfileRef
  isOwn?: boolean
  onBack?: () => void
  /** Menu ☰ du profil personnel : paramètres et activité. */
  onOpenSettings?: () => void
}

const GRID_PAGE = 30

/** Profil façon réseau photo : en-tête, compteurs, boutons, onglets et grille de publications. */
export function SocialProfileScreen({ profile, isOwn = false, onBack, onOpenSettings }: SocialProfileScreenProps) {
  const social = useSocial()
  const { interactions, recipes, user, storyGroupFor, groupSeen, openStories, onCreate, openPost, favorites, recipeMap, onOpenRecipe } = social
  const country = profile.target.startsWith('country:') ? profile.target.slice(8) as keyof typeof countryAccounts : null
  const userId = profile.target.startsWith('user:') ? profile.target.slice(5) : null
  const account = country ? countryAccounts[country] : null
  const [stats, setStats] = useState<SocialProfileStats | null>(null)
  const [deltaBase, setDeltaBase] = useState(0)
  const [posts, setPosts] = useState<SocialPost[]>([])
  const [postsHasMore, setPostsHasMore] = useState(false)
  const [postsLoading, setPostsLoading] = useState(Boolean(userId))
  const [tab, setTab] = useState<'posts' | 'saved'>('posts')
  const [visible, setVisible] = useState(GRID_PAGE)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const name = account ? account.handle : (stats?.name ?? profile.name)
  const following = interactions.following.has(profile.target)
  const storyGroup = storyGroupFor(profile.target)

  useEffect(() => {
    let cancelled = false
    setDeltaBase(interactions.followerDelta[profile.target] ?? 0)
    if (profile.target === 'user:guest') return undefined
    fetchSocialProfile(profile.target)
      .then((result) => {
        if (cancelled) return
        setStats(result)
        setDeltaBase(interactions.followerDelta[profile.target] ?? 0)
      })
      .catch(() => undefined)
    return () => { cancelled = true }
    // Les compteurs se rechargent à l’ouverture du profil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.target])

  useEffect(() => {
    if (!userId || userId === 'guest') { setPostsLoading(false); return undefined }
    let cancelled = false
    setPostsLoading(true)
    fetchSocialAuthorPosts(userId)
      .then((result) => { if (!cancelled) { setPosts(result.posts); setPostsHasMore(result.hasMore) } })
      .catch(() => { if (!cancelled) setPosts([]) })
      .finally(() => { if (!cancelled) setPostsLoading(false) })
    return () => { cancelled = true }
  }, [userId])

  /* Publications : celles du compte, ou toutes les recettes du pays pour un compte pays. */
  const items = useMemo<FeedItem[]>(() => {
    if (account) {
      const base = Date.now()
      // Une variante par famille de plats d’abord, pour une grille variée comme un vrai compte.
      const own = recipes.filter((recipe) => recipe.country === account.country)
      const varied = own.map((recipe, index) => ({ recipe, index }))
        .sort((left, right) => (left.index % 10) - (right.index % 10) || left.index - right.index)
        .map((entry) => entry.recipe)
      return varied.map((recipe, index) => ({
        kind: 'auto' as const,
        id: `profile-${recipe.id}`,
        account,
        recipe,
        imageUrl: recipeImageUrl(recipe, 960),
        createdAt: new Date(base - index * 20 * 60 * 1_000).toISOString(),
      }))
    }
    return posts.map((post) => ({ kind: 'user' as const, id: post.id, post, recipe: post.recipeId ? recipeMap.get(post.recipeId) : undefined }))
  }, [account, posts, recipeMap, recipes])

  const savedRecipes = useMemo(() => user.favorites.map((id) => recipeMap.get(id)).filter((recipe): recipe is Recipe => Boolean(recipe)), [recipeMap, user.favorites])

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      setVisible((count) => count + GRID_PAGE)
      if (userId && postsHasMore && !postsLoading) {
        const last = posts[posts.length - 1]
        if (last) {
          setPostsLoading(true)
          fetchSocialAuthorPosts(userId, last.createdAt)
            .then((result) => { setPosts((current) => [...current, ...result.posts]); setPostsHasMore(result.hasMore) })
            .catch(() => undefined)
            .finally(() => setPostsLoading(false))
        }
      }
    }, { rootMargin: '600px 0px' })
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [posts, postsHasMore, postsLoading, userId])

  const postCount = account ? items.length : (stats?.posts ?? posts.length)
  const followers = Math.max(0, (stats?.followers ?? 0) + (interactions.followerDelta[profile.target] ?? 0) - deltaBase)
  const followingCount = isOwn && interactions.enabled ? interactions.following.size : (stats?.following ?? 0)
  const displayName = account ? account.displayName : (isOwn ? user.name : name)
  const bio = account
    ? `Compte officiel Cuisine Commune. Les ${compactCount(items.length)} recettes du quotidien en ${countries[account.country].name}, et chaque matin à 6 h 30 le petit-déjeuner du jour en story.`
    : isOwn ? 'Mes plats, mes recettes et mes stories sur Cuisine Commune.' : 'Membre de Cuisine Commune.'

  const avatarClick = () => {
    if (storyGroup) openStories(storyGroup.id)
    else if (isOwn) onCreate('story')
  }

  const shareProfile = async () => {
    const url = `${window.location.origin}/#social`
    try {
      if (navigator.share) await navigator.share({ title: `${name} sur Cuisine Commune`, url })
      else { await navigator.clipboard?.writeText(url); social.onToast('Lien du profil copié') }
    } catch { /* partage annulé */ }
  }

  const gridItems = items.slice(0, visible)

  return (
    <div className="ig-profile" data-social-profile={profile.target} data-own-profile={isOwn ? 'true' : undefined}>
      <header className="ig-profile__bar">
        {onBack ? <button type="button" className="ig-profile__bar-button" aria-label="Retour" onClick={onBack}><ChevronLeft size={28} aria-hidden="true" /></button> : <span className="ig-profile__bar-spacer" aria-hidden="true" />}
        <h1 className="ig-profile__handle">{name}{account && <BadgeCheck size={16} aria-label="Compte officiel" />}</h1>
        <span className="ig-profile__bar-actions">
          {isOwn && <button type="button" className="ig-profile__bar-button" aria-label="Créer" onClick={() => onCreate('post')}><SquarePlus size={26} aria-hidden="true" /></button>}
          {isOwn && <button type="button" className="ig-profile__bar-button" aria-label="Notifications" onClick={social.openActivity}><Heart size={26} aria-hidden="true" /></button>}
          {isOwn && onOpenSettings && <button type="button" className="ig-profile__bar-button" aria-label="Paramètres et activité" onClick={onOpenSettings} data-profile-settings><Menu size={28} aria-hidden="true" /></button>}
          {!isOwn && profile.target.startsWith('user:') && social.interactions.enabled && (
            <button type="button" className="ig-profile__bar-button" aria-label="Signaler ce compte" onClick={() => social.openReport(profile.target as `user:${string}`, 'ce compte')} data-profile-report><Flag size={22} aria-hidden="true" /></button>
          )}
        </span>
      </header>

      <section className="ig-profile__head">
        <div className="ig-profile__avatar-wrap">
          <button
            type="button"
            className={`social-ring social-ring--large${storyGroup ? (groupSeen(storyGroup) ? ' is-seen' : ' is-unseen') : ''}`}
            aria-label={storyGroup ? `Voir la story de ${name}` : isOwn ? 'Créer votre story' : `Photo de profil de ${name}`}
            onClick={avatarClick}
          >
            <span className={`social-ring__avatar${account ? '' : ' social-ring__avatar--initial'}`}>
              {account ? <CountryFlag country={account.country} decorative width={96} /> : (displayName.trim().slice(0, 1).toUpperCase() || '?')}
            </span>
          </button>
          {isOwn && !storyGroup && (
            <button type="button" className="ig-profile__add-story" aria-label="Ajouter à votre story" onClick={() => onCreate('story')}><Plus size={16} strokeWidth={3} aria-hidden="true" /></button>
          )}
        </div>
        <div className="ig-profile__identity">
          <strong className="ig-profile__name">{displayName}</strong>
          <dl className="ig-profile__stats">
            <div><dd>{compactCount(postCount)}</dd><dt>publications</dt></div>
            <div><dd>{compactCount(followers)}</dd><dt>{followers > 1 ? 'abonnés' : 'abonné'}</dt></div>
            <div><dd>{compactCount(followingCount)}</dd><dt>{followingCount > 1 ? 'abonnements' : 'abonnement'}</dt></div>
          </dl>
        </div>
      </section>

      <p className="ig-profile__bio">{bio}</p>

      <div className="ig-profile__actions">
        {isOwn ? (
          <>
            <button type="button" className="ig-profile__button" onClick={onOpenSettings} data-profile-edit>Modifier le profil</button>
            <button type="button" className="ig-profile__button" onClick={() => void shareProfile()}>Partager le profil</button>
          </>
        ) : (
          <>
            <button type="button" className={`ig-profile__button${following ? '' : ' ig-profile__button--primary'}`} onClick={() => interactions.toggleFollow(profile.target)} aria-pressed={following} data-profile-follow>
              {following ? 'Abonné(e)' : 'Suivre'}
            </button>
            <button type="button" className="ig-profile__button" onClick={() => void shareProfile()}>Partager le profil</button>
          </>
        )}
      </div>

      {isOwn && (
        <div className="ig-profile__highlights" aria-label="Stories">
          {storyGroup && (
            <button type="button" className="ig-profile__highlight" onClick={() => openStories(storyGroup.id)}>
              <span className="ig-profile__highlight-ring"><span>{user.name.slice(0, 1).toUpperCase()}</span></span>
              <small>Story active</small>
            </button>
          )}
          <button type="button" className="ig-profile__highlight" onClick={() => onCreate('story')}>
            <span className="ig-profile__highlight-ring ig-profile__highlight-ring--new"><Plus size={26} aria-hidden="true" /></span>
            <small>Nouveau</small>
          </button>
        </div>
      )}

      <nav className="ig-profile__tabs" role="tablist" aria-label="Contenus du profil">
        <button type="button" role="tab" aria-selected={tab === 'posts'} aria-label="Publications" className={tab === 'posts' ? 'is-active' : undefined} onClick={() => setTab('posts')}><Grid3x3 size={24} aria-hidden="true" /></button>
        {isOwn && <button type="button" role="tab" aria-selected={tab === 'saved'} aria-label="Enregistrements" className={tab === 'saved' ? 'is-active' : undefined} onClick={() => setTab('saved')}><Bookmark size={24} aria-hidden="true" /></button>}
      </nav>

      {tab === 'posts' && (
        <>
          {gridItems.length > 0 ? (
            <div className="ig-grid" data-profile-grid>
              {gridItems.map((item, index) => (
                <button key={item.id} type="button" className="ig-grid__tile" aria-label={item.recipe ? item.recipe.title : `Publication ${index + 1}`} onClick={() => openPost(items, index, account ? account.handle : 'Publications')}>
                  <img src={item.kind === 'auto' ? recipeImageUrl(item.recipe, 480) : item.post.photoUrl} alt="" loading="lazy" decoding="async" />
                </button>
              ))}
            </div>
          ) : !postsLoading ? (
            <div className="ig-profile__empty">
              <span><Camera size={40} aria-hidden="true" /></span>
              <strong>{isOwn ? 'Partager des photos' : 'Aucune publication pour le moment'}</strong>
              {isOwn && <p>Quand vous partagez des photos, elles apparaissent sur votre profil.</p>}
              {isOwn && <button type="button" className="ig-profile__link" onClick={() => onCreate('post')}>Partager votre première photo</button>}
            </div>
          ) : <p className="ig-profile__loading">Chargement…</p>}
          <div ref={sentinelRef} className="ig-grid__sentinel" aria-hidden="true" />
        </>
      )}

      {tab === 'saved' && (
        savedRecipes.length ? (
          <div className="ig-grid" data-profile-saved>
            {savedRecipes.map((recipe) => (
              <button key={recipe.id} type="button" className="ig-grid__tile" aria-label={recipe.title} onClick={() => onOpenRecipe(recipe)}>
                <RecipeVisual recipe={recipe} size="mini" />
              </button>
            ))}
          </div>
        ) : (
          <div className="ig-profile__empty">
            <span><Bookmark size={40} aria-hidden="true" /></span>
            <strong>Enregistrer</strong>
            <p>Enregistrez les recettes que vous voulez revoir : elles apparaissent ici et dans vos favoris ({favorites.size}).</p>
          </div>
        )
      )}
    </div>
  )
}
