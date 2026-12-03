import { defaultPreferences, type PublicUser } from '../types'
import { isCountryCode, normalizeMealCountsByCountry, normalizePlans, normalizeShoppingChecks } from './countryStorage'
import { normalizeRecipeNotes } from './recipeNotes'
import { normalizeProfileStringArray, normalizeUserPreferences } from './userPreferences'

const GUEST_KEY = 'meshi.guest.v1'

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function createGuest(): PublicUser {
  return {
    id: 'guest',
    name: 'Invité',
    email: '',
    createdAt: new Date().toISOString(),
    activeCountry: 'JP',
    preferences: { ...defaultPreferences },
    mealCountsByCountry: normalizeMealCountsByCountry(undefined, defaultPreferences),
    favorites: [],
    plans: {},
    recentlyViewed: [],
    shoppingChecks: {},
    recipeNotes: {},
  }
}

export function getGuest(): PublicUser {
  try {
    const stored = localStorage.getItem(GUEST_KEY)
    if (!stored) return createGuest()
    const value: unknown = JSON.parse(stored)
    if (!isRecord(value)) return createGuest()
    const parsed = value as Partial<PublicUser>
    const preferences = normalizeUserPreferences(parsed.preferences)
    const guest = createGuest()
    return {
      ...guest,
      ...parsed,
      id: 'guest',
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : guest.name,
      email: typeof parsed.email === 'string' ? parsed.email : guest.email,
      createdAt: typeof parsed.createdAt === 'string' && parsed.createdAt ? parsed.createdAt : guest.createdAt,
      activeCountry: isCountryCode(parsed.activeCountry) ? parsed.activeCountry : 'JP',
      preferences,
      favorites: normalizeProfileStringArray(parsed.favorites),
      recentlyViewed: normalizeProfileStringArray(parsed.recentlyViewed),
      mealCountsByCountry: normalizeMealCountsByCountry(parsed.mealCountsByCountry, preferences),
      plans: normalizePlans(parsed.plans),
      shoppingChecks: normalizeShoppingChecks(parsed.shoppingChecks),
      recipeNotes: normalizeRecipeNotes(parsed.recipeNotes),
    }
  } catch {
    return createGuest()
  }
}

export function saveGuest(user: PublicUser): PublicUser {
  localStorage.setItem(GUEST_KEY, JSON.stringify(user))
  return user
}
