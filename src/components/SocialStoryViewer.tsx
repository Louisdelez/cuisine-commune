import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { BadgeCheck, BookOpen, NotebookPen, Trash2, X } from 'lucide-react'
import { countries } from '../data/countries'
import { formatRelativeTime } from '../lib/socialCountryFeed'
import type { SocialStory } from '../lib/socialStories'
import type { CountryCode, Recipe } from '../types'
import { CountryFlag } from './CountryFlag'

export const STORY_DURATION_MS = 6_000

export interface StoryViewerItem {
  id: string
  kind: 'auto' | 'user'
  imageUrl: string
  createdAt: string
  caption?: string
  sharedNote?: string
  recipe?: Recipe
  recipeTitle?: string
  story?: SocialStory
  own?: boolean
}

export interface StoryViewerGroup {
  id: string
  name: string
  country?: CountryCode
  initial?: string
  verified?: boolean
  items: StoryViewerItem[]
}

export interface SocialStoryViewerProps {
  groups: StoryViewerGroup[]
  startGroup: number
  onClose: () => void
  onSeen: (itemId: string) => void
  onOpenRecipe: (recipe: Recipe, story?: SocialStory) => void
  onDeleteStory: (story: SocialStory) => void
}

/** Visionneuse plein écran des stories (format 9:16), une barre de progression par story. */
export function SocialStoryViewer({ groups, startGroup, onClose, onSeen, onOpenRecipe, onDeleteStory }: SocialStoryViewerProps) {
  const [groupIndex, setGroupIndex] = useState(startGroup)
  const [itemIndex, setItemIndex] = useState(0)
  const [progress, setProgress] = useState(0)
  const [paused, setPaused] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const group = groups[groupIndex]
  const item = group?.items[itemIndex]

  const next = useCallback(() => {
    setProgress(0)
    if (!group) return onClose()
    if (itemIndex + 1 < group.items.length) return setItemIndex(itemIndex + 1)
    if (groupIndex + 1 < groups.length) {
      setGroupIndex(groupIndex + 1)
      setItemIndex(0)
      return undefined
    }
    return onClose()
  }, [group, groupIndex, groups.length, itemIndex, onClose])

  const previous = useCallback(() => {
    setProgress(0)
    if (itemIndex > 0) return setItemIndex(itemIndex - 1)
    if (groupIndex > 0) {
      const previousGroup = groups[groupIndex - 1]
      setGroupIndex(groupIndex - 1)
      setItemIndex(Math.max(0, previousGroup.items.length - 1))
    }
    return undefined
  }, [groupIndex, groups, itemIndex])

  useEffect(() => {
    if (item) onSeen(item.id)
  }, [item, onSeen])

  useEffect(() => {
    if (paused || !item) return undefined
    const started = performance.now() - progress * STORY_DURATION_MS
    let frame = 0
    const tick = (now: number) => {
      const value = Math.min(1, (now - started) / STORY_DURATION_MS)
      setProgress(value)
      if (value >= 1) next()
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
    // La progression repart de zéro à chaque story ; elle n’est pas une dépendance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, item?.id, next])

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      else if (event.key === 'ArrowRight') next()
      else if (event.key === 'ArrowLeft') previous()
    }
    const onVisibility = () => setPaused(document.visibilityState !== 'visible')
    document.addEventListener('keydown', onKey)
    document.addEventListener('visibilitychange', onVisibility)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('visibilitychange', onVisibility)
      document.body.style.overflow = overflow
    }
  }, [next, onClose, previous])

  if (!group || !item) return null
  const recipe = item.recipe
  const countryName = group.country ? countries[group.country].name : ''

  return createPortal(
    <div className="story-viewer" role="dialog" aria-modal="true" aria-label={`Stories de ${group.name}`} data-story-viewer>
      <div className={`story-viewer__frame story-viewer__frame--${item.kind}`} style={recipe ? { '--story-accent': recipe.palette[0] } as CSSProperties : undefined}>
        <div className="story-viewer__progress" aria-hidden="true">
          {group.items.map((entry, index) => (
            <span key={entry.id}><span style={{ transform: `scaleX(${index < itemIndex ? 1 : index === itemIndex ? progress : 0})` }} /></span>
          ))}
        </div>

        <header className="story-viewer__header">
          <span className="story-viewer__avatar" aria-hidden="true">
            {group.country ? <CountryFlag country={group.country} decorative width={34} /> : group.initial}
          </span>
          <span className="story-viewer__author">
            <strong>{group.name}{group.verified && <BadgeCheck size={14} aria-label="Compte officiel" />}</strong>
            <small>{formatRelativeTime(item.createdAt)}</small>
          </span>
          {item.own && item.story && (
            <button className="story-viewer__icon" type="button" aria-label="Supprimer votre story" onClick={() => {
              if (window.confirm('Supprimer cette story ?')) { onDeleteStory(item.story!); onClose() }
            }}><Trash2 size={18} aria-hidden="true" /></button>
          )}
          <button ref={closeRef} className="story-viewer__icon" type="button" aria-label="Fermer les stories" onClick={onClose}><X size={22} aria-hidden="true" /></button>
        </header>

        <button className="story-viewer__zone story-viewer__zone--previous" type="button" aria-label="Story précédente" onClick={previous} onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)} />
        <button className="story-viewer__zone story-viewer__zone--next" type="button" aria-label="Story suivante" onClick={next} onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)} />

        {item.kind === 'auto' && recipe ? (
          <>
            <img className="story-viewer__dish" src={item.imageUrl} alt={`Photo de ${recipe.title}`} />
            <div className="story-viewer__card">
              <small>Ce matin · {countryName}</small>
              <strong>{recipe.title}</strong>
              <span lang={recipe.nativeLanguage ?? countries[recipe.country].language}>{recipe.nativeTitle !== recipe.title ? recipe.nativeTitle : recipe.category}</span>
            </div>
          </>
        ) : (
          <img className="story-viewer__photo" src={item.imageUrl} alt={`Story de ${group.name}`} />
        )}

        <footer className="story-viewer__footer">
          {item.sharedNote && <p className="story-viewer__note"><NotebookPen size={14} aria-hidden="true" /> <q>{item.sharedNote}</q></p>}
          {item.caption && <p className="story-viewer__caption">{item.caption}</p>}
          {recipe ? (
            <button className="story-viewer__recipe" type="button" onClick={() => { onClose(); onOpenRecipe(recipe, item.story) }}>
              <BookOpen size={17} aria-hidden="true" /> Voir la recette
            </button>
          ) : item.recipeTitle ? <p className="story-viewer__caption"><BookOpen size={14} aria-hidden="true" /> {item.recipeTitle}</p> : null}
        </footer>
      </div>
    </div>,
    document.body,
  )
}
