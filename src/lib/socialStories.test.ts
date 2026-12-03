import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createSocialStory,
  deleteSocialStory,
  getActiveSocialStories,
  pruneExpiredSocialStories,
  SOCIAL_STORIES_STORAGE_KEY,
  SOCIAL_STORY_DURATION_MS,
  subscribeToSocialStories,
  type CreateSocialStoryInput,
  type SocialStory,
} from './socialStories'

function memoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() {
      return values.size
    },
    clear() {
      values.clear()
    },
    getItem(key) {
      return values.get(key) ?? null
    },
    key(index) {
      return [...values.keys()][index] ?? null
    },
    removeItem(key) {
      values.delete(key)
    },
    setItem(key, value) {
      values.set(key, String(value))
    },
  }
}

const NOW = new Date('2026-09-02T10:00:00.000Z')

function storyInput(overrides: Partial<CreateSocialStoryInput> = {}): CreateSocialStoryInput {
  return {
    authorId: 'user-a',
    authorName: 'Amina',
    photoUrl: 'data:image/webp;base64,UklGRg==',
    caption: 'Déjeuner du jour',
    ...overrides,
  }
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: memoryStorage(),
  })
})

describe('stories sociales locales', () => {
  it('crée une story de 24 heures et retourne les plus récentes en premier', () => {
    const first = createSocialStory(storyInput({
      authorId: '  user-a  ',
      authorName: '  Amina  ',
      caption: '  Déjeuner du jour  ',
      recipeId: '  th-pad-kaprao  ',
      recipeCountry: 'TH',
      recipeTitle: '  Pad kaprao  ',
    }), NOW)
    const second = createSocialStory(storyInput({
      authorId: 'user-b',
      authorName: 'Louis',
      photoUrl: 'https://media.example.test/stories/diner.webp',
      caption: '',
    }), new Date(NOW.getTime() + 60_000))

    expect(SOCIAL_STORY_DURATION_MS).toBe(86_400_000)
    expect(first).toMatchObject({
      authorId: 'user-a',
      authorName: 'Amina',
      caption: 'Déjeuner du jour',
      recipeId: 'th-pad-kaprao',
      recipeCountry: 'TH',
      recipeTitle: 'Pad kaprao',
      createdAt: NOW.toISOString(),
      expiresAt: new Date(NOW.getTime() + SOCIAL_STORY_DURATION_MS).toISOString(),
    })
    expect(first.id).toMatch(/^story-/)
    expect(getActiveSocialStories(NOW).map((story) => story.id)).toEqual([second.id, first.id])
    expect(JSON.parse(localStorage.getItem(SOCIAL_STORIES_STORAGE_KEY) ?? '[]')).toHaveLength(2)
  })

  it('expire strictement à 24 heures et purge les données expirées', () => {
    const story = createSocialStory(storyInput(), NOW)
    const expiresAt = new Date(NOW.getTime() + SOCIAL_STORY_DURATION_MS)

    expect(getActiveSocialStories(new Date(expiresAt.getTime() - 1))).toEqual([story])
    expect(getActiveSocialStories(expiresAt)).toEqual([])
    expect(pruneExpiredSocialStories(expiresAt)).toBe(1)
    expect(localStorage.getItem(SOCIAL_STORIES_STORAGE_KEY)).toBe('[]')
    expect(pruneExpiredSocialStories(expiresAt)).toBe(0)
  })

  it('ignore les JSON et entrées corrompus puis assainit le cache au prune', () => {
    localStorage.setItem(SOCIAL_STORIES_STORAGE_KEY, '{invalide')
    expect(getActiveSocialStories(NOW)).toEqual([])
    expect(pruneExpiredSocialStories(NOW)).toBe(0)
    expect(localStorage.getItem(SOCIAL_STORIES_STORAGE_KEY)).toBe('[]')

    const valid = createSocialStory(storyInput(), NOW)
    const overlongLifetime: SocialStory = {
      ...valid,
      id: 'story-overlong',
      createdAt: '2026-08-30T10:00:00.000Z',
      expiresAt: '2026-09-05T10:00:00.000Z',
    }
    localStorage.setItem(SOCIAL_STORIES_STORAGE_KEY, JSON.stringify([
      null,
      { ...valid, id: 'story-script', photoUrl: 'javascript:alert(1)' },
      { ...valid, id: 'story-no-author', authorName: '   ' },
      { ...valid, id: 'story-bad-date', createdAt: 'demain' },
      overlongLifetime,
      valid,
    ]))

    expect(getActiveSocialStories(NOW)).toEqual([valid])
    expect(pruneExpiredSocialStories(NOW)).toBe(1)
    expect(JSON.parse(localStorage.getItem(SOCIAL_STORIES_STORAGE_KEY) ?? '[]')).toEqual([valid])
  })

  it('réserve la suppression à l’auteur de la story', () => {
    const owned = createSocialStory(storyInput({ authorId: 'user-a' }), NOW)
    const other = createSocialStory(storyInput({ authorId: 'user-b' }), new Date(NOW.getTime() + 1))

    expect(deleteSocialStory(owned.id, 'user-b')).toBe(false)
    expect(getActiveSocialStories(NOW).map((story) => story.id)).toEqual([other.id, owned.id])
    expect(deleteSocialStory(owned.id, '  user-a  ')).toBe(true)
    expect(deleteSocialStory(owned.id, 'user-a')).toBe(false)
    expect(getActiveSocialStories(NOW)).toEqual([other])
  })

  it('conserve la note partagée comme un instantané indépendant', () => {
    const input = storyInput({
      recipeId: 'dz-chorba',
      recipeCountry: 'DZ',
      recipeTitle: 'Chorba',
      sharedNote: '  Prévoir moins de piment.  ',
    })
    const created = createSocialStory(input, NOW)
    input.sharedNote = 'Cette note personnelle a changé ensuite.'

    expect(created.sharedNote).toBe('Prévoir moins de piment.')
    expect(getActiveSocialStories(NOW)[0].sharedNote).toBe('Prévoir moins de piment.')
    expect(JSON.parse(localStorage.getItem(SOCIAL_STORIES_STORAGE_KEY) ?? '[]')[0].sharedNote)
      .toBe('Prévoir moins de piment.')
  })

  it('notifie les changements locaux et ceux des autres onglets', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToSocialStories(listener)

    createSocialStory(storyInput(), NOW)
    expect(listener).toHaveBeenCalledTimes(1)

    window.dispatchEvent(new StorageEvent('storage', { key: 'autre.cle' }))
    expect(listener).toHaveBeenCalledTimes(1)
    window.dispatchEvent(new StorageEvent('storage', { key: SOCIAL_STORIES_STORAGE_KEY }))
    expect(listener).toHaveBeenCalledTimes(2)

    unsubscribe()
    createSocialStory(storyInput({ authorId: 'user-b' }), new Date(NOW.getTime() + 1))
    window.dispatchEvent(new StorageEvent('storage', { key: SOCIAL_STORIES_STORAGE_KEY }))
    expect(listener).toHaveBeenCalledTimes(2)
  })
})
