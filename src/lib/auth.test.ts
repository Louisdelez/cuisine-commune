import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultPreferences, type PublicUser, type StoredUser } from '../types'
import { normalizeMealCountsByCountry } from './countryStorage'
import { exportUserData, getCurrentUser, loginUser, registerUser, updateUser } from './auth'
import { getGuest, saveGuest } from './guest'
import { setRecipeNote } from './recipeNotes'

function memoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() { return values.size },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => { values.delete(key) },
    setItem: (key, value) => { values.set(key, String(value)) },
  }
}

function storedUser(id: string, email: string, recipeNotes: StoredUser['recipeNotes']): StoredUser {
  return {
    id,
    name: id,
    email,
    passwordHash: 'hash',
    passwordSalt: 'salt',
    createdAt: '2026-09-02T00:00:00.000Z',
    activeCountry: 'JP',
    preferences: { ...defaultPreferences },
    mealCountsByCountry: normalizeMealCountsByCountry(undefined, defaultPreferences),
    favorites: [],
    plans: {},
    recentlyViewed: [],
    shoppingChecks: {},
    recipeNotes,
  }
}

function toPublicFixture(id: string, email: string): PublicUser {
  const { passwordHash: _hash, passwordSalt: _salt, ...user } = storedUser(id, email, {})
  return user
}

function jsonResponse(status: number, payload: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(payload),
  } as unknown as Response
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: memoryStorage(),
  })
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: {
      getRandomValues: (values: Uint8Array) => {
        values.fill(7)
        return values
      },
      randomUUID: () => '00000000-0000-4000-8000-000000000001',
      subtle: {
        importKey: async () => ({}),
        deriveBits: async () => new Uint8Array(32).buffer,
      },
    },
  })
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(401, { error: 'E-mail ou mot de passe incorrect.' })))
})

describe('persistance des notes par compte', () => {
  it('crée chaque nouveau compte avec une collection vide', async () => {
    const remote = toPublicFixture('remote-aiko', 'aiko@example.test')
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(201, {
      user: remote, revision: 0, csrfToken: 'c'.repeat(43),
    }))
    const user = await registerUser('Aiko', 'aiko@example.test', 'meshi-test-2026')
    const [pathname, init] = vi.mocked(fetch).mock.calls[0]
    const request = JSON.parse(String((init as RequestInit).body)) as Record<string, unknown>

    expect(user.recipeNotes).toEqual({})
    expect(pathname).toBe('/api/auth/register')
    expect(request).toMatchObject({ email: 'aiko@example.test', intent: 'create' })
    expect(getCurrentUser()?.recipeNotes).toEqual({})
    expect(localStorage.getItem('meshi.users.v1')).toBeNull()
  })

  it('annonce explicitement une migration legacy et ne transmet jamais son hash local', async () => {
    const legacy = {
      ...storedUser('legacy-device', 'LEGACY@example.test', { 'jp-recette': 'Note historique' }),
      passwordHash: btoa(String.fromCharCode(...new Uint8Array(32))),
      passwordSalt: btoa('sel-historique'),
    }
    localStorage.setItem('meshi.users.v1', JSON.stringify([legacy]))
    const remote = toPublicFixture('remote-legacy', 'legacy@example.test')
    const imported = { ...remote, recipeNotes: { 'jp-recette': 'Note historique' } }
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(401, { error: 'E-mail ou mot de passe incorrect.' }))
      .mockResolvedValueOnce(jsonResponse(201, { user: remote, revision: 0, csrfToken: 'c'.repeat(43) }))
      .mockResolvedValueOnce(jsonResponse(200, { user: imported, revision: 1 }))

    await expect(loginUser('legacy@example.test', 'mot-de-passe-historique')).resolves.toMatchObject({
      id: remote.id, recipeNotes: { 'jp-recette': 'Note historique' },
    })
    const [, registerInit] = vi.mocked(fetch).mock.calls[1]
    const registerBody = JSON.parse(String((registerInit as RequestInit).body)) as Record<string, unknown>
    expect(registerBody).toMatchObject({
      email: 'legacy@example.test', password: 'mot-de-passe-historique', intent: 'legacy-migration',
    })
    expect(registerBody).not.toHaveProperty('passwordHash')
    expect(registerBody).not.toHaveProperty('passwordSalt')
    expect(localStorage.getItem('meshi.users.v1')).toBe('[]')
  })

  it('isole les notes de deux comptes et les inclut dans un export sans secret', () => {
    const first = storedUser('premier', 'premier@example.test', { 'jp-recette': 'Moins salé' })
    const second = storedUser('second', 'second@example.test', { 'th-recette': 'Très bon' })
    localStorage.setItem('meshi.users.v1', JSON.stringify([first, second]))

    const updated = updateUser(first.id, (user) => ({
      ...user,
      recipeNotes: setRecipeNote(user.recipeNotes, 'jp-recette', 'Ajouter du citron'),
    }))
    const stored = JSON.parse(localStorage.getItem('meshi.users.v1') ?? '[]') as StoredUser[]

    expect(stored.find((user) => user.id === first.id)?.recipeNotes).toEqual({ 'jp-recette': 'Ajouter du citron' })
    expect(stored.find((user) => user.id === second.id)?.recipeNotes).toEqual({ 'th-recette': 'Très bon' })

    localStorage.setItem('meshi.session.v1', second.id)
    expect(getCurrentUser()?.recipeNotes).toEqual({ 'th-recette': 'Très bon' })

    const exported = JSON.parse(exportUserData(updated)) as Record<string, unknown> & { user: Record<string, unknown> }
    expect(exported.app).toBe('Cuisine Commune')
    expect(exported.appId).toBe('world-cuisine-planner')
    expect(exported.version).toBe(4)
    expect(exported.user.recipeNotes).toEqual({ 'jp-recette': 'Ajouter du citron' })
    expect(exported.user).not.toHaveProperty('passwordHash')
    expect(exported.user).not.toHaveProperty('passwordSalt')
  })

  it('migre un ancien compte sans notes et assainit une collection existante', () => {
    const { recipeNotes: _notes, ...legacy } = storedUser('legacy', 'legacy@example.test', {})
    localStorage.setItem('meshi.users.v1', JSON.stringify([legacy]))
    localStorage.setItem('meshi.session.v1', legacy.id)
    expect(getCurrentUser()?.recipeNotes).toEqual({})

    localStorage.setItem('meshi.users.v1', JSON.stringify([{
      ...legacy,
      recipeNotes: { ' jp-recette ': '  À refaire  ', vide: ' ', invalide: 12 },
    }]))
    expect(getCurrentUser()?.recipeNotes).toEqual({ 'jp-recette': 'À refaire' })
  })
})

describe('persistance des notes invitées', () => {
  it('ajoute le défaut aux anciens invités et conserve une note sauvegardée', () => {
    localStorage.setItem('meshi.guest.v1', JSON.stringify({ id: 'guest', name: 'Ancien invité' }))
    const legacyGuest = getGuest()
    expect(legacyGuest.recipeNotes).toEqual({})

    saveGuest({
      ...legacyGuest,
      recipeNotes: setRecipeNote(legacyGuest.recipeNotes, 'it-recette', 'Cuire deux minutes de moins'),
    })
    expect(getGuest().recipeNotes).toEqual({ 'it-recette': 'Cuire deux minutes de moins' })

    localStorage.setItem('meshi.guest.v1', JSON.stringify({
      ...legacyGuest,
      recipeNotes: { ' br-recette ': '  Doubler la sauce  ', vide: '', invalide: false },
    }))
    expect(getGuest().recipeNotes).toEqual({ 'br-recette': 'Doubler la sauce' })
  })
})

describe('résilience du stockage local des profils', () => {
  it.each(['null', '{}', '"profil"'])('ignore une racine JSON valide mais mal formée : %s', async (stored) => {
    localStorage.setItem('meshi.users.v1', stored)
    localStorage.setItem('meshi.session.v1', 'absent')

    expect(getCurrentUser()).toBeNull()
    expect(() => updateUser('absent', (user) => user)).toThrow('Profil introuvable')
    await expect(loginUser('absent@example.test', 'mot-de-passe')).rejects.toThrow('E-mail ou mot de passe incorrect')
  })

  it('conserve un compte valide au milieu des entrées corrompues et assainit ses listes', () => {
    const valid = storedUser('valide', 'VALIDE@example.test', {})
    localStorage.setItem('meshi.users.v1', JSON.stringify([
      null,
      { id: 'incomplet' },
      {
        ...valid,
        favorites: [' recette-1 ', 42, 'recette-1', ''],
        recentlyViewed: 'recette-2',
        preferences: {
          ...defaultPreferences,
          householdSize: 'beaucoup',
          snacksPerDay: 99,
          dessertsPerDay: -12,
          maxMinutes: -45,
          budget: 'Illimité',
          diet: 'Inconnu',
          excludedAllergens: [' arachides ', false, 'arachides'],
          excludedIngredients: null,
          variety: 'Chaotique',
        },
      },
    ]))
    localStorage.setItem('meshi.session.v1', valid.id)

    expect(getCurrentUser()).toMatchObject({
      id: valid.id,
      email: valid.email,
      favorites: ['recette-1'],
      recentlyViewed: [],
      preferences: {
        householdSize: defaultPreferences.householdSize,
        snacksPerDay: 3,
        dessertsPerDay: 0,
        maxMinutes: defaultPreferences.maxMinutes,
        budget: defaultPreferences.budget,
        diet: defaultPreferences.diet,
        excludedAllergens: ['arachides'],
        excludedIngredients: [],
        variety: defaultPreferences.variety,
      },
    })

    const updated = updateUser(valid.id, (user) => ({ ...user, name: 'Compte conservé' }))
    const persisted = JSON.parse(localStorage.getItem('meshi.users.v1') ?? '[]') as StoredUser[]
    expect(updated.name).toBe('Compte conservé')
    expect(persisted).toHaveLength(1)
    expect(persisted[0].id).toBe(valid.id)
  })

  it('normalise la casse des anciens e-mails pour prévenir les doublons', async () => {
    localStorage.setItem('meshi.users.v1', JSON.stringify([
      storedUser('ancien', 'ANCIEN@example.test', {}),
    ]))

    await expect(registerUser('Nouveau', 'ancien@example.test', 'mot-de-passe-solide'))
      .rejects.toThrow('Un compte existe déjà')
  })

  it('masque une entrée non-objet et un sel Base64 corrompu derrière le message de connexion générique', async () => {
    localStorage.setItem('meshi.users.v1', JSON.stringify([
      42,
      { ...storedUser('corrompu', 'corrompu@example.test', {}), passwordSalt: '%%%base64-invalide%%%' },
    ]))

    await expect(loginUser('corrompu@example.test', 'mot-de-passe'))
      .rejects.toThrow('E-mail ou mot de passe incorrect')
    expect(localStorage.getItem('meshi.session.v1')).toBeNull()
  })

  it('masque également un échec PBKDF2 derrière le message de connexion générique', async () => {
    const user = { ...storedUser('crypto', 'crypto@example.test', {}), passwordSalt: btoa('sel-valide') }
    localStorage.setItem('meshi.users.v1', JSON.stringify([user]))
    Object.defineProperty(globalThis, 'crypto', {
      configurable: true,
      value: {
        getRandomValues: (values: Uint8Array) => values,
        randomUUID: () => '00000000-0000-4000-8000-000000000001',
        subtle: {
          importKey: async () => ({}),
          deriveBits: async () => { throw new Error('PBKDF2 indisponible') },
        },
      },
    })

    await expect(loginUser(user.email, 'mot-de-passe'))
      .rejects.toThrow('E-mail ou mot de passe incorrect')
    expect(localStorage.getItem('meshi.session.v1')).toBeNull()
  })

  it.each(['null', '[]', '"invité"'])('recrée un invité sûr depuis une racine mal formée : %s', (stored) => {
    localStorage.setItem('meshi.guest.v1', stored)
    expect(getGuest()).toMatchObject({
      id: 'guest',
      name: 'Invité',
      favorites: [],
      recentlyViewed: [],
    })
  })

  it('assainit les listes et protège l’identité réservée de l’invité', () => {
    localStorage.setItem('meshi.guest.v1', JSON.stringify({
      id: 'compte-usurpé',
      name: 12,
      favorites: [' recette-1 ', null, 'recette-1'],
      recentlyViewed: {},
      preferences: {
        householdSize: -4,
        snacksPerDay: 12,
        dessertsPerDay: 'deux',
        maxMinutes: 999,
        budget: 'Aucun',
        diet: false,
        excludedAllergens: [' gluten ', 'gluten'],
        excludedIngredients: 42,
        variety: 'Aléatoire',
      },
    }))

    expect(getGuest()).toMatchObject({
      id: 'guest',
      name: 'Invité',
      favorites: ['recette-1'],
      recentlyViewed: [],
      preferences: {
        ...defaultPreferences,
        snacksPerDay: 3,
        excludedAllergens: ['gluten'],
      },
    })
  })
})
