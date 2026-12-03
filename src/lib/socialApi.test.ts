import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultPreferences, type PublicUser } from '../types'
import { normalizeMealCountsByCountry } from './countryStorage'
import type { SocialStory } from './socialStories'
import { ensureSocialSession, fetchSocialStories, publishSocialStory, removeSocialStory } from './socialApi'

const user: PublicUser = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Louis',
  email: 'louis@example.test',
  createdAt: '2026-09-02T12:00:00.000Z',
  activeCountry: 'JP',
  preferences: { ...defaultPreferences },
  mealCountsByCountry: normalizeMealCountsByCountry(undefined, defaultPreferences),
  favorites: [], plans: {}, recentlyViewed: [], shoppingChecks: {}, recipeNotes: {},
}
const account = { user, revision: 0, csrfToken: 'c'.repeat(43) }
const story: SocialStory = {
  id: '10000000-0000-4000-8000-000000000001',
  authorId: user.id,
  authorName: user.name,
  photoUrl: '/uploads/story.webp',
  caption: 'Premier essai',
  createdAt: '2026-09-02T12:00:00.000Z',
  expiresAt: '2026-09-03T12:00:00.000Z',
}

function memoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() { return values.size }, clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null, key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => { values.delete(key) }, setItem: (key, value) => { values.set(key, String(value)) },
  }
}

function jsonResponse(status: number, payload: unknown): Response {
  return { ok: status >= 200 && status < 300, status, json: vi.fn().mockResolvedValue(payload) } as unknown as Response
}

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage())
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('API sociale authentifiée par cookie', () => {
  it('valide la session HttpOnly auprès du serveur avant une mutation', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, account))

    await expect(ensureSocialSession(user)).resolves.toEqual({ author: { id: user.id, name: user.name } })
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/session', expect.objectContaining({ credentials: 'same-origin' }))
    expect(localStorage.getItem('cuisine.account.context.v1')).toContain(user.id)
  })

  it('refuse un invité sans appeler le serveur', async () => {
    await expect(ensureSocialSession({ id: 'guest', name: 'Invité' })).rejects.toThrow('Connectez-vous')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('publie avec cookie, CSRF et consentement explicite de note', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, account))
      .mockResolvedValueOnce(jsonResponse(201, { story }))

    await expect(publishSocialStory(user, {
      photoDataUrl: 'data:image/webp;base64,AAAA', caption: 'Premier essai',
      recipeId: 'jp-001-test', recipeCountry: 'JP', recipeTitle: 'Test',
      sharedNote: 'Moins salé', shareNoteConsent: true,
    })).resolves.toEqual(story)

    const [, init] = fetchMock.mock.calls[1] as [string, RequestInit]
    expect(init.credentials).toBe('same-origin')
    expect(init.headers).toMatchObject({ 'X-CSRF-Token': account.csrfToken, 'Content-Type': 'application/json' })
    expect(JSON.parse(String(init.body))).toMatchObject({ sharedNote: 'Moins salé', shareNoteConsent: true })
    expect(init.headers).not.toHaveProperty('Authorization')
  })

  it('liste publiquement puis supprime avec CSRF', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, { stories: [story] }))
      .mockResolvedValueOnce(jsonResponse(200, account))
      .mockResolvedValueOnce({ ok: true, status: 204 } as Response)

    await expect(fetchSocialStories()).resolves.toEqual([story])
    await expect(removeSocialStory(user, story.id)).resolves.toBeUndefined()
    const [pathname, init] = fetchMock.mock.calls[2] as [string, RequestInit]
    expect(pathname).toContain(story.id)
    expect(init).toMatchObject({ method: 'DELETE', credentials: 'same-origin' })
    expect(init.headers).toMatchObject({ 'X-CSRF-Token': account.csrfToken })
  })
})
