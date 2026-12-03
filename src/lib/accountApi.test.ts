import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultPreferences, type PublicUser, type WeeklyPlan } from '../types'
import { normalizeMealCountsByCountry } from './countryStorage'
import {
  deleteRemoteAccount,
  flushRemoteSync,
  getCachedRemoteUser,
  isLegacyMigrationBlocked,
  logoutRemote,
  pendingSyncCount,
  persistRemoteSnapshot,
  restoreRemoteSession,
  resumePendingDeletion,
} from './accountApi'
import { restoreAccountSession } from './auth'

const CONTEXT_KEY = 'cuisine.account.context.v1'
const OUTBOX_KEY = 'cuisine.sync.outbox.v1:00000000-0000-4000-8000-000000000001'
const PENDING_LOGOUT_KEY = 'cuisine.account.pending-logout.v1'
const PENDING_DELETE_KEY = 'cuisine.account.pending-delete.v1'

function fixtureUser(): PublicUser {
  return {
    id: '00000000-0000-4000-8000-000000000001', name: 'Alice', email: 'alice@example.test',
    createdAt: '2026-09-03T08:00:00.000Z', activeCountry: 'JP', preferences: { ...defaultPreferences },
    mealCountsByCountry: normalizeMealCountsByCountry(undefined, defaultPreferences),
    favorites: [], plans: {}, recentlyViewed: [], shoppingChecks: {}, recipeNotes: {},
  }
}

function memoryStorage(throwOnSet?: (key: string) => boolean): Storage {
  const values = new Map<string, string>()
  return {
    get length() { return values.size }, clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null, key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => { values.delete(key) },
    setItem: (key, value) => {
      if (throwOnSet?.(key)) throw new DOMException('Quota dépassé', 'QuotaExceededError')
      values.set(key, String(value))
    },
  }
}

function seed(target: Storage, user: PublicUser, revision = 0): void {
  target.setItem(CONTEXT_KEY, JSON.stringify({
    userId: user.id, revision, csrfToken: 'c'.repeat(43), serverSnapshot: user,
  }))
}

function jsonResponse(status: number, payload: unknown): Response {
  return { ok: status >= 200 && status < 300, status, json: vi.fn().mockResolvedValue(payload) } as unknown as Response
}

function plan(weekKey: string, date: string, recipeId: string): WeeklyPlan {
  return {
    weekKey, country: 'JP', generatedAt: `${date}T08:00:00.000Z`,
    slots: { [`${date}:dinner`]: { recipeId, servings: 2, locked: false, country: 'JP' } },
  }
}

let uuidCounter = 0

beforeEach(() => {
  uuidCounter = 0
  vi.stubGlobal('localStorage', memoryStorage())
  vi.stubGlobal('sessionStorage', memoryStorage())
  vi.stubGlobal('crypto', {
    randomUUID: () => `00000000-0000-4000-8000-${String(++uuidCounter).padStart(12, '0')}`,
  })
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('journal de synchronisation multi-appareil', () => {
  it('rebase sans perdre ajouts distincts, semaines, notes et scopes de courses', async () => {
    const base = fixtureUser()
    const deviceA = memoryStorage()
    const deviceB = memoryStorage()
    seed(deviceA, base)
    seed(deviceB, base)

    vi.stubGlobal('localStorage', deviceA)
    const alice = {
      ...base,
      favorites: ['jp-001-device-a'],
      plans: { '2026-W36': plan('2026-W36', '2026-09-03', 'jp-001-device-a') },
      shoppingChecks: { 'day:2026-09-03': ['riz::g'] },
      recipeNotes: { 'jp-001-device-a': 'Note A' },
    }
    persistRemoteSnapshot(base, alice)

    vi.stubGlobal('localStorage', deviceB)
    const bob = {
      ...base,
      favorites: ['jp-002-device-b'],
      plans: { '2026-W37': plan('2026-W37', '2026-09-10', 'jp-002-device-b') },
      shoppingChecks: { 'week:2026-W37': ['tofu::g'] },
      recipeNotes: { 'jp-002-device-b': 'Note B' },
    }
    persistRemoteSnapshot(base, bob)

    let serverUser = structuredClone(base)
    let revision = 0
    const fetchMock = vi.fn(async (_pathname: string, init?: RequestInit) => {
      const request = JSON.parse(String(init?.body)) as { baseRevision: number; snapshot: PublicUser }
      if (request.baseRevision !== revision) {
        return jsonResponse(409, { user: serverUser, revision, error: 'Conflit de synchronisation.' })
      }
      serverUser = structuredClone(request.snapshot)
      revision += 1
      return jsonResponse(200, { user: serverUser, revision })
    })
    vi.stubGlobal('fetch', fetchMock)

    vi.stubGlobal('localStorage', deviceA)
    await flushRemoteSync(base.id)
    vi.stubGlobal('localStorage', deviceB)
    await flushRemoteSync(base.id)

    expect(new Set(serverUser.favorites)).toEqual(new Set(['jp-001-device-a', 'jp-002-device-b']))
    expect(Object.keys(serverUser.plans).sort()).toEqual(['2026-W36', '2026-W37'])
    expect(serverUser.recipeNotes).toEqual({ 'jp-001-device-a': 'Note A', 'jp-002-device-b': 'Note B' })
    expect(serverUser.shoppingChecks).toEqual({ 'day:2026-09-03': ['riz::g'], 'week:2026-W37': ['tofu::g'] })
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('conserve une suppression distante lors du rebase d’un ajout concurrent', async () => {
    const base = { ...fixtureUser(), favorites: ['jp-001-base'] }
    const deletingDevice = memoryStorage()
    const addingDevice = memoryStorage()
    seed(deletingDevice, base)
    seed(addingDevice, base)
    vi.stubGlobal('localStorage', deletingDevice)
    persistRemoteSnapshot(base, { ...base, favorites: [] })
    vi.stubGlobal('localStorage', addingDevice)
    persistRemoteSnapshot(base, { ...base, favorites: ['jp-001-base', 'jp-002-added'] })

    let serverUser = structuredClone(base)
    let revision = 0
    vi.stubGlobal('fetch', vi.fn(async (_pathname: string, init?: RequestInit) => {
      const request = JSON.parse(String(init?.body)) as { baseRevision: number; snapshot: PublicUser }
      if (request.baseRevision !== revision) return jsonResponse(409, { user: serverUser, revision, error: 'Conflit' })
      serverUser = request.snapshot
      revision += 1
      return jsonResponse(200, { user: serverUser, revision })
    }))
    vi.stubGlobal('localStorage', deletingDevice)
    await flushRemoteSync(base.id)
    vi.stubGlobal('localStorage', addingDevice)
    await flushRemoteSync(base.id)
    expect(serverUser.favorites).toEqual(['jp-002-added'])
  })

  it('compacte par ressource sans perdre une ancienne préférence', () => {
    const base = fixtureUser()
    seed(localStorage, base)
    let current = { ...base, preferences: { ...base.preferences, maxMinutes: 30 } }
    persistRemoteSnapshot(base, current)
    for (let index = 1; index <= 120; index += 1) {
      const next = { ...current, favorites: [...current.favorites, `jp-${String(index).padStart(3, '0')}-compact`] }
      persistRemoteSnapshot(current, next)
      current = next
    }
    const outbox = JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? '[]') as Array<{ delta: { changes: Array<{ path: string[]; add?: string[] }> } }>
    expect(outbox).toHaveLength(1)
    expect(outbox[0].delta.changes.some((change) => change.path.join('.') === 'preferences.maxMinutes')).toBe(true)
    expect(outbox[0].delta.changes.find((change) => change.path.join('.') === 'favorites')?.add).toHaveLength(120)
    expect(pendingSyncCount(base.id)).toBe(1)
  })

  it('n’expose pas un faux cache optimiste si le journal atteint le quota', () => {
    const base = fixtureUser()
    let fail = false
    const quotaStorage = memoryStorage((key) => fail && key.startsWith('cuisine.sync.outbox'))
    seed(quotaStorage, base)
    vi.stubGlobal('localStorage', quotaStorage)
    fail = true
    expect(() => persistRemoteSnapshot(base, { ...base, favorites: ['jp-001-quota'] })).toThrow('Stockage local saturé')
    expect(quotaStorage.getItem(OUTBOX_KEY)).toBeNull()
    expect(getCachedRemoteUser()?.favorites).toEqual([])
  })
})

describe('sorties de compte durables', () => {
  it('empêche une réponse PUT tardive de recréer le compte après logout hors ligne', async () => {
    const base = fixtureUser()
    seed(localStorage, base)
    persistRemoteSnapshot(base, { ...base, favorites: ['jp-001-late'] })
    let resolveSync!: (response: Response) => void
    const delayed = new Promise<Response>((resolve) => { resolveSync = resolve })
    vi.stubGlobal('fetch', vi.fn((pathname: string) => pathname === '/api/sync'
      ? delayed
      : Promise.reject(new TypeError('offline'))))

    const flushing = flushRemoteSync(base.id)
    await Promise.resolve()
    await logoutRemote()
    resolveSync(jsonResponse(200, { user: { ...base, favorites: ['jp-001-late'] }, revision: 1 }))
    await expect(flushing).rejects.toThrow('session a été fermée')
    expect(localStorage.getItem(CONTEXT_KEY)).toBeNull()
    expect(localStorage.getItem('cuisine.account.pending-logout.v1')).not.toBeNull()
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false })
    await expect(restoreAccountSession()).resolves.toBeNull()
  })

  it('appelle toujours l’API et reprend le logout après reload si localStorage refuse le tombstone', async () => {
    const base = fixtureUser()
    const quotaStorage = memoryStorage((key) => key === PENDING_LOGOUT_KEY)
    const tabStorage = memoryStorage()
    seed(quotaStorage, base)
    vi.stubGlobal('localStorage', quotaStorage)
    vi.stubGlobal('sessionStorage', tabStorage)
    const firstAttempt = vi.fn().mockRejectedValue(new TypeError('hors ligne'))
    vi.stubGlobal('fetch', firstAttempt)

    await expect(logoutRemote()).resolves.toBeUndefined()
    expect(firstAttempt).toHaveBeenCalledWith('/api/auth/logout', expect.objectContaining({
      method: 'POST', keepalive: true,
    }))
    expect(quotaStorage.getItem(CONTEXT_KEY)).toBeNull()
    expect(quotaStorage.getItem(PENDING_LOGOUT_KEY)).toBeNull()
    expect(tabStorage.getItem(PENDING_LOGOUT_KEY)).not.toBeNull()
    expect(getCachedRemoteUser()).toBeNull()

    vi.resetModules()
    const reloaded = await import('./accountApi')
    const retry = vi.fn().mockResolvedValue(jsonResponse(204, null))
    vi.stubGlobal('fetch', retry)
    await expect(reloaded.restoreRemoteSession()).resolves.toBeNull()
    expect(retry).toHaveBeenCalledWith('/api/auth/logout', expect.objectContaining({
      method: 'POST', headers: { 'X-CSRF-Token': 'c'.repeat(43) },
    }))
    expect(tabStorage.getItem(PENDING_LOGOUT_KEY)).toBeNull()
    expect(reloaded.getCachedRemoteUser()).toBeNull()
  })

  it('finalise une suppression dont la réponse 204 a été perdue, puis purge le hash legacy', async () => {
    const base = fixtureUser()
    seed(localStorage, base)
    localStorage.setItem('meshi.users.v1', JSON.stringify([{
      ...base, passwordHash: 'hash-local', passwordSalt: 'sel-local',
    }]))
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('réponse perdue')))
    await expect(deleteRemoteAccount('Mot-de-passe-solide-2026')).rejects.toMatchObject({ status: 0 })
    expect(localStorage.getItem('cuisine.account.pending-delete.v1')).not.toBeNull()

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(200, { completed: true })))
    await expect(restoreRemoteSession()).resolves.toBeNull()
    expect(JSON.parse(localStorage.getItem('meshi.users.v1') ?? '[]')).toEqual([])
    expect(localStorage.getItem(CONTEXT_KEY)).toBeNull()
    expect(isLegacyMigrationBlocked(base.email)).toBe(true)
  })

  it('garde le tombstone bloquant si le quota empêche la purge finale', async () => {
    const base = fixtureUser()
    let failDeletedMarker = false
    const target = memoryStorage((key) => failDeletedMarker && key === 'cuisine.account.deleted-legacy-emails.v1')
    seed(target, base)
    vi.stubGlobal('localStorage', target)
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('réponse perdue')))
    await expect(deleteRemoteAccount('Mot-de-passe-solide-2026')).rejects.toMatchObject({ status: 0 })
    failDeletedMarker = true
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(200, { completed: true })))
    await expect(restoreRemoteSession()).rejects.toThrow()
    expect(target.getItem('cuisine.account.pending-delete.v1')).not.toBeNull()
    expect(isLegacyMigrationBlocked(base.email)).toBe(true)
  })

  it('conserve une intention de suppression non exécutée jusqu’à réauthentification et retry', async () => {
    const base = fixtureUser()
    seed(localStorage, base)
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('requête perdue')))
    await expect(deleteRemoteAccount('Mot-de-passe-solide-2026')).rejects.toMatchObject({ status: 0 })

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(200, { completed: false })))
    await expect(restoreRemoteSession()).resolves.toBeNull()
    expect(localStorage.getItem('cuisine.account.pending-delete.v1')).not.toBeNull()
    expect(getCachedRemoteUser()).toBeNull()

    const retryFetch = vi.fn()
      .mockResolvedValueOnce(jsonResponse(200, { completed: false }))
      .mockResolvedValueOnce(jsonResponse(200, { user: base, revision: 0, csrfToken: 'r'.repeat(43) }))
      .mockResolvedValueOnce(jsonResponse(204, null))
    vi.stubGlobal('fetch', retryFetch)
    await expect(resumePendingDeletion(base.email, 'Mot-de-passe-solide-2026')).resolves.toBe(true)
    expect(retryFetch).toHaveBeenCalledTimes(3)
    expect(localStorage.getItem('cuisine.account.pending-delete.v1')).toBeNull()
    expect(localStorage.getItem(CONTEXT_KEY)).toBeNull()
    expect(isLegacyMigrationBlocked(base.email)).toBe(true)
  })

  it('retire le tombstone local après un refus déterministe du mot de passe', async () => {
    const base = fixtureUser()
    seed(localStorage, base)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(403, {
      error: 'Mot de passe incorrect.', code: 'invalid_password',
    })))
    await expect(deleteRemoteAccount('mauvais-mot-de-passe')).rejects.toMatchObject({ status: 403 })
    expect(localStorage.getItem('cuisine.account.pending-delete.v1')).toBeNull()
    expect(getCachedRemoteUser()?.id).toBe(base.id)
  })

  it('reste fail-closed et n’envoie aucun DELETE si le tombstone de suppression échoue', async () => {
    const base = fixtureUser()
    const quotaStorage = memoryStorage((key) => key === PENDING_DELETE_KEY)
    seed(quotaStorage, base)
    vi.stubGlobal('localStorage', quotaStorage)
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(deleteRemoteAccount('Mot-de-passe-solide-2026')).rejects.toMatchObject({ name: 'QuotaExceededError' })
    expect(fetchMock).not.toHaveBeenCalled()
    expect(quotaStorage.getItem(PENDING_DELETE_KEY)).toBeNull()
    expect(getCachedRemoteUser()?.id).toBe(base.id)
  })
})
