import { useEffect, useMemo, useState } from 'react'
import { BookOpen, Camera, Clock3, Image as ImageIcon, NotebookPen, Plus, Trash2, WifiOff } from 'lucide-react'
import type { SocialStory } from '../lib/socialStories'
import type { PublicUser, Recipe } from '../types'

export interface SocialViewProps {
  user: PublicUser
  recipes: Recipe[]
  stories: SocialStory[]
  currentAuthorId?: string | null
  loading?: boolean
  offline?: boolean
  onCreateStory: () => void
  onDeleteStory: (story: SocialStory) => void
  onOpenRecipe: (recipe: Recipe, story: SocialStory) => void
}

const absoluteDateFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

function parseTimestamp(value: string): number | null {
  const timestamp = Date.parse(value)
  return Number.isFinite(timestamp) ? timestamp : null
}

function formatRemainingTime(expiresAt: string, now: number): string {
  const expiration = parseTimestamp(expiresAt)
  if (expiration === null) return 'Expiration inconnue'
  const remainingMinutes = Math.max(0, Math.ceil((expiration - now) / 60_000))
  if (remainingMinutes === 0) return 'Expire maintenant'
  if (remainingMinutes < 60) return `${remainingMinutes} min restantes`
  const hours = Math.floor(remainingMinutes / 60)
  const minutes = remainingMinutes % 60
  return minutes ? `${hours} h ${minutes} min restantes` : `${hours} h restantes`
}

function formatExpiration(expiresAt: string): string | undefined {
  const timestamp = parseTimestamp(expiresAt)
  return timestamp === null ? undefined : absoluteDateFormatter.format(timestamp)
}

export function SocialView({
  user,
  recipes,
  stories,
  currentAuthorId,
  loading = false,
  offline = false,
  onCreateStory,
  onDeleteStory,
  onOpenRecipe,
}: SocialViewProps) {
  const [now, setNow] = useState(() => Date.now())
  const recipeMap = useMemo(() => new Map(recipes.map((recipe) => [recipe.id, recipe])), [recipes])
  const activeStories = useMemo(() => stories
    .filter((story) => {
      const expiration = parseTimestamp(story.expiresAt)
      return expiration === null || expiration > now
    })
    .sort((left, right) => (parseTimestamp(right.createdAt) ?? 0) - (parseTimestamp(left.createdAt) ?? 0)), [now, stories])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const requestDelete = (story: SocialStory) => {
    const recipeLabel = story.recipeTitle ? ` sur ${story.recipeTitle}` : ''
    if (window.confirm(`Supprimer votre story${recipeLabel} ?`)) onDeleteStory(story)
  }

  return (
    <div className="view social-view">
      <header className="page-intro social-intro">
        <div>
          <p className="eyebrow">Stories 24 h</p>
          <h1>Social<span className="title-dot">.</span></h1>
          <p>Partagez un plat, une découverte ou une note avec la communauté pendant vingt-quatre heures.</p>
        </div>
        <button
          className="button button--primary social-create-button"
          type="button"
          onClick={onCreateStory}
          disabled={offline}
          aria-describedby={offline ? 'social-offline-status' : undefined}
        >
          <Camera size={18} aria-hidden="true" />
          Partager
          <Plus size={15} aria-hidden="true" />
        </button>
      </header>

      {offline && (
        <p className="social-status social-status--offline" id="social-offline-status" role="status">
          <WifiOff size={16} aria-hidden="true" />
          Hors ligne : le flux ne se met plus à jour et un nouveau partage nécessite une connexion.
        </p>
      )}

      {loading ? (
        <section className="social-loading" aria-live="polite" aria-busy="true">
          <ImageIcon size={28} aria-hidden="true" />
          <div><h2>Chargement des stories</h2><p>Les derniers partages arrivent.</p></div>
        </section>
      ) : activeStories.length === 0 ? (
        <section className="empty-state social-empty" aria-live="polite">
          <span aria-hidden="true"><ImageIcon size={30} /></span>
          <h2>Aucune story pour le moment</h2>
          <p>Soyez la première personne à partager un plat ou une note avec la communauté.</p>
          <button className="button button--primary" type="button" onClick={onCreateStory} disabled={offline}>
            <Camera size={18} aria-hidden="true" /> Partager une story
          </button>
        </section>
      ) : (
        <section className="social-stories" aria-labelledby="social-stories-title">
          <div className="social-stories__heading">
            <div><p className="eyebrow">En ce moment</p><h2 id="social-stories-title">Stories de la communauté</h2></div>
            <span aria-label={`${activeStories.length} ${activeStories.length > 1 ? 'stories actives' : 'story active'}`}>{activeStories.length}</span>
          </div>

          <div
            className="social-stories__feed"
            role="feed"
            aria-busy="false"
            aria-label="Stories actives, de la plus récente à la plus ancienne"
            style={{ scrollSnapType: 'y mandatory' }}
          >
            {activeStories.map((story, index) => {
              const linkedRecipe = story.recipeId ? recipeMap.get(story.recipeId) : undefined
              const expirationTitle = formatExpiration(story.expiresAt)
              const isOwnStory = story.authorId === (currentAuthorId ?? user.id)
              return (
                <article
                  className="social-story"
                  key={story.id}
                  aria-label={`Story de ${story.authorName}${story.recipeTitle ? ` sur ${story.recipeTitle}` : ''}`}
                  aria-posinset={index + 1}
                  aria-setsize={activeStories.length}
                  style={{ aspectRatio: '9 / 16', scrollSnapAlign: 'start' }}
                >
                  <img
                    className="social-story__photo"
                    src={story.photoUrl}
                    alt={`Photo partagée par ${story.authorName}`}
                    width={1080}
                    height={1920}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={index === 0 ? 'high' : 'auto'}
                  />

                  <div className="social-story__overlay">
                    <header className="social-story__header">
                      <div className="social-story__author">
                        <span className="social-story__avatar" aria-hidden="true">{story.authorName.trim().slice(0, 1).toUpperCase() || '?'}</span>
                        <span><strong>{story.authorName}</strong>{isOwnStory && <small>Votre story</small>}</span>
                      </div>
                      <div className="social-story__header-actions">
                        <time dateTime={story.expiresAt} title={expirationTitle}>
                          <Clock3 size={14} aria-hidden="true" /> {formatRemainingTime(story.expiresAt, now)}
                        </time>
                        {isOwnStory && (
                          <button
                            className="social-story__delete"
                            type="button"
                            onClick={() => requestDelete(story)}
                            aria-label={`Supprimer votre story${story.recipeTitle ? ` sur ${story.recipeTitle}` : ''}`}
                          >
                            <Trash2 size={16} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </header>

                    <div className="social-story__content">
                      {story.sharedNote && (
                        <aside className="social-story__shared-note" aria-label={`Note partagée par ${story.authorName}`}>
                          <NotebookPen size={15} aria-hidden="true" />
                          <span><small>Note partagée</small><q>{story.sharedNote}</q></span>
                        </aside>
                      )}
                      {story.caption && <p className="social-story__caption">{story.caption}</p>}
                      {linkedRecipe ? (
                        <button className="social-story__recipe" type="button" onClick={() => onOpenRecipe(linkedRecipe, story)}>
                          <BookOpen size={17} aria-hidden="true" />
                          <span><small>Recette liée</small><strong>{linkedRecipe.title}</strong></span>
                        </button>
                      ) : story.recipeTitle ? (
                        <p className="social-story__recipe-label"><BookOpen size={14} aria-hidden="true" /> {story.recipeTitle}</p>
                      ) : null}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
