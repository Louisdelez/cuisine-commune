import type { CountryCode } from '../types'
import { isCountryCode } from './countryStorage'
import { normalizeRecipeNoteText } from './recipeNotes'

export const SOCIAL_STORIES_STORAGE_KEY = 'miatlas.social.stories.v1'
export const SOCIAL_STORIES_CHANGE_EVENT = 'miatlas:social-stories-change'
export const SOCIAL_STORY_DURATION_MS = 24 * 60 * 60 * 1_000

const MAX_ID_LENGTH = 240
const MAX_AUTHOR_NAME_LENGTH = 60
const MAX_CAPTION_LENGTH = 280
const MAX_RECIPE_TITLE_LENGTH = 240

export interface SocialStory {
  id: string
  authorId: string
  authorName: string
  photoUrl: string
  caption: string
  recipeId?: string
  recipeCountry?: CountryCode
  recipeTitle?: string
  sharedNote?: string
  createdAt: string
  expiresAt: string
}

export interface CreateSocialStoryInput {
  authorId: string
  authorName: string
  photoUrl: string
  caption: string
  recipeId?: string
  recipeCountry?: CountryCode
  recipeTitle?: string
  sharedNote?: string
}

export type SocialStoryNow = Date | number | string
export type SocialStoriesChangeReason = 'create' | 'delete' | 'prune' | 'refresh'

export interface SocialStoriesChangeDetail {
  reason: SocialStoriesChangeReason
  storyId?: string
}

type UnknownRecord = Record<string, unknown>

function getStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

function readStoredValue(): string | null {
  try {
    return getStorage()?.getItem(SOCIAL_STORIES_STORAGE_KEY) ?? null
  } catch {
    return null
  }
}

function asRecord(value: unknown): UnknownRecord | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as UnknownRecord
    : null
}

function cleanText(value: unknown, maxLength: number, allowEmpty = false): string | null {
  if (typeof value !== 'string') return null
  const cleaned = value.replaceAll('\u0000', '').trim().slice(0, maxLength)
  return cleaned || allowEmpty ? cleaned : null
}

function cleanOptionalText(value: unknown, maxLength: number): string | undefined {
  return cleanText(value, maxLength) ?? undefined
}

function cleanPhotoUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const candidate = value.trim()
  if (!candidate || /[\u0000-\u001f\u007f]/.test(candidate)) return null

  const dataUrl = candidate.match(/^data:image\/(avif|gif|jpeg|png|webp);base64,([a-z\d+/]+={0,2})$/i)
  if (dataUrl) {
    const payload = dataUrl[2]
    return payload.length % 4 === 0 ? candidate : null
  }

  if (candidate.startsWith('/') && !candidate.startsWith('//')) return candidate

  try {
    const parsed = new URL(candidate)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null
  } catch {
    return null
  }
}

function parseIso(value: unknown): { iso: string; timestamp: number } | null {
  if (typeof value !== 'string' || !value.trim()) return null
  const timestamp = Date.parse(value)
  if (!Number.isFinite(timestamp)) return null
  return { iso: new Date(timestamp).toISOString(), timestamp }
}

function resolveNow(now: SocialStoryNow = Date.now()): number {
  const timestamp = now instanceof Date ? now.getTime() : typeof now === 'number' ? now : Date.parse(now)
  if (!Number.isFinite(timestamp)) throw new RangeError('La date des stories est invalide.')
  return timestamp
}

function normalizeStory(value: unknown): SocialStory | null {
  const candidate = asRecord(value)
  if (!candidate) return null

  const id = cleanText(candidate.id, MAX_ID_LENGTH)
  const authorId = cleanText(candidate.authorId, MAX_ID_LENGTH)
  const authorName = cleanText(candidate.authorName, MAX_AUTHOR_NAME_LENGTH)
  const photoUrl = cleanPhotoUrl(candidate.photoUrl)
  const caption = cleanText(candidate.caption, MAX_CAPTION_LENGTH, true)
  const createdAt = parseIso(candidate.createdAt)
  const storedExpiresAt = parseIso(candidate.expiresAt)
  if (!id || !authorId || !authorName || !photoUrl || caption === null || !createdAt || !storedExpiresAt) return null
  if (storedExpiresAt.timestamp <= createdAt.timestamp) return null

  const expiresAtTimestamp = Math.min(
    storedExpiresAt.timestamp,
    createdAt.timestamp + SOCIAL_STORY_DURATION_MS,
  )
  const recipeId = cleanOptionalText(candidate.recipeId, MAX_ID_LENGTH)
  const recipeTitle = cleanOptionalText(candidate.recipeTitle, MAX_RECIPE_TITLE_LENGTH)
  const sharedNote = normalizeRecipeNoteText(candidate.sharedNote) || undefined

  return {
    id,
    authorId,
    authorName,
    photoUrl,
    caption,
    ...(recipeId ? { recipeId } : {}),
    ...(isCountryCode(candidate.recipeCountry) ? { recipeCountry: candidate.recipeCountry } : {}),
    ...(recipeTitle ? { recipeTitle } : {}),
    ...(sharedNote ? { sharedNote } : {}),
    createdAt: createdAt.iso,
    expiresAt: new Date(expiresAtTimestamp).toISOString(),
  }
}

function compareNewestFirst(left: SocialStory, right: SocialStory): number {
  return Date.parse(right.createdAt) - Date.parse(left.createdAt) || right.id.localeCompare(left.id)
}

function normalizeStoredStories(value: unknown): SocialStory[] {
  if (!Array.isArray(value)) return []
  const normalized = value.flatMap((entry) => {
    const story = normalizeStory(entry)
    return story ? [story] : []
  }).sort(compareNewestFirst)

  const seen = new Set<string>()
  return normalized.filter((story) => {
    if (seen.has(story.id)) return false
    seen.add(story.id)
    return true
  })
}

function readStoredStories(): SocialStory[] {
  const stored = readStoredValue()
  if (!stored) return []
  try {
    return normalizeStoredStories(JSON.parse(stored) as unknown)
  } catch {
    return []
  }
}

function emitChange(detail: SocialStoriesChangeDetail): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent<SocialStoriesChangeDetail>(SOCIAL_STORIES_CHANGE_EVENT, { detail }))
}

function writeStories(stories: readonly SocialStory[], detail: SocialStoriesChangeDetail): void {
  const storage = getStorage()
  if (!storage) return
  storage.setItem(SOCIAL_STORIES_STORAGE_KEY, JSON.stringify([...stories].sort(compareNewestFirst)))
  emitChange(detail)
}

function createStoryId(timestamp: number): string {
  try {
    if (typeof globalThis.crypto?.randomUUID === 'function') return `story-${globalThis.crypto.randomUUID()}`
  } catch {
    // A timestamp and random suffix keep the local fallback usable in restricted contexts.
  }
  return `story-${timestamp.toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

export function getActiveSocialStories(now: SocialStoryNow = Date.now()): SocialStory[] {
  const timestamp = resolveNow(now)
  return readStoredStories()
    .filter((story) => Date.parse(story.expiresAt) > timestamp)
    .sort(compareNewestFirst)
}

export function createSocialStory(input: CreateSocialStoryInput, now: SocialStoryNow = Date.now()): SocialStory {
  const timestamp = resolveNow(now)
  const existing = readStoredStories().filter((story) => Date.parse(story.expiresAt) > timestamp)
  let id = createStoryId(timestamp)
  while (existing.some((story) => story.id === id)) id = createStoryId(timestamp)

  const story = normalizeStory({
    ...input,
    id,
    createdAt: new Date(timestamp).toISOString(),
    expiresAt: new Date(timestamp + SOCIAL_STORY_DURATION_MS).toISOString(),
  })
  if (!story) throw new TypeError('La story sociale est invalide.')

  writeStories([story, ...existing], { reason: 'create', storyId: story.id })
  return story
}

export function replaceCachedSocialStories(stories: readonly SocialStory[], now: SocialStoryNow = Date.now()): SocialStory[] {
  const timestamp = resolveNow(now)
  const activeStories = normalizeStoredStories(stories)
    .filter((story) => Date.parse(story.expiresAt) > timestamp)
    .sort(compareNewestFirst)
  writeStories(activeStories, { reason: 'refresh' })
  return activeStories
}

export function deleteSocialStory(id: string, authorId: string): boolean {
  const normalizedId = cleanText(id, MAX_ID_LENGTH)
  const normalizedAuthorId = cleanText(authorId, MAX_ID_LENGTH)
  if (!normalizedId || !normalizedAuthorId) return false

  const stories = readStoredStories()
  const target = stories.find((story) => story.id === normalizedId)
  if (!target || target.authorId !== normalizedAuthorId) return false

  writeStories(stories.filter((story) => story.id !== normalizedId), {
    reason: 'delete',
    storyId: normalizedId,
  })
  return true
}

export function pruneExpiredSocialStories(now: SocialStoryNow = Date.now()): number {
  const timestamp = resolveNow(now)
  const stories = readStoredStories()
  const activeStories = stories.filter((story) => Date.parse(story.expiresAt) > timestamp)
  const serialized = JSON.stringify(activeStories.sort(compareNewestFirst))
  if (readStoredValue() !== serialized) {
    writeStories(activeStories, { reason: 'prune' })
  }
  return stories.length - activeStories.length
}

export function subscribeToSocialStories(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined

  const onLocalChange = () => listener()
  const onStorage = (event: StorageEvent) => {
    if (event.key === SOCIAL_STORIES_STORAGE_KEY || event.key === null) listener()
  }
  window.addEventListener(SOCIAL_STORIES_CHANGE_EVENT, onLocalChange)
  window.addEventListener('storage', onStorage)

  return () => {
    window.removeEventListener(SOCIAL_STORIES_CHANGE_EVENT, onLocalChange)
    window.removeEventListener('storage', onStorage)
  }
}
