import { describe, expect, it } from 'vitest'
import { recipes } from '../data/recipes'
import { defaultPreferences, type PublicUser } from '../types'
import { getSlotKey, getWeekKey } from './date'
import { buildHomeFeed, getHomeRecommendations } from './homeFeed'

function makeUser(overrides: Partial<PublicUser> = {}): PublicUser {
  return {
    id: 'home-test',
    name: 'Louis',
    email: 'louis@example.test',
    createdAt: '2026-09-02T00:00:00.000Z',
    activeCountry: 'JP',
    preferences: { ...defaultPreferences },
    mealCountsByCountry: Object.fromEntries(['JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP'].map((country) => [country, { snacksPerDay: 1, dessertsPerDay: 1 }])) as PublicUser['mealCountsByCountry'],
    favorites: [],
    plans: {},
    recentlyViewed: [],
    shoppingChecks: {},
    recipeNotes: {},
    ...overrides,
  }
}

describe('global home feed', () => {
  it('recommande des recettes sûres et diversifiées entre plusieurs pays', () => {
    const user = makeUser({ preferences: { ...defaultPreferences, maxMinutes: 45, excludedAllergens: ['Gluten'] } })
    const recommended = getHomeRecommendations(user, recipes, new Date('2026-09-02T10:00:00'), 8)
    expect(recommended).toHaveLength(8)
    expect(recommended.every((recipe) => recipe.totalTime <= 45)).toBe(true)
    expect(recommended.every((recipe) => !recipe.allergens.includes('Gluten'))).toBe(true)
    expect(new Set(recommended.map((recipe) => recipe.country)).size).toBeGreaterThanOrEqual(4)
  })

  it('conserve l’ordre de l’historique global et ignore les identifiants absents', () => {
    const first = recipes.find((recipe) => recipe.country === 'IL')!
    const second = recipes.find((recipe) => recipe.country === 'BR')!
    const feed = buildHomeFeed(makeUser({ recentlyViewed: [first.id, 'absent', second.id] }), recipes, new Date('2026-09-02T10:00:00'))
    expect(feed.recent.map((recipe) => recipe.id)).toEqual([first.id, second.id])
  })

  it('lit le pays sur chaque repas du planning mixte', () => {
    const now = new Date('2026-09-02T10:00:00')
    const recipe = recipes.find((item) => item.country === 'TH' && item.mealTypes.includes('lunch'))!
    const weekKey = getWeekKey(now)
    const slotKey = getSlotKey(now, 'lunch')
    const user = makeUser({
      plans: {
        [weekKey]: {
          weekKey,
          country: 'MIXED',
          slots: { [slotKey]: { recipeId: recipe.id, servings: 2, locked: false, country: 'TH' } },
        },
      },
    })
    const feed = buildHomeFeed(user, recipes, now)
    expect(feed.nextMeal?.recipe.id).toBe(recipe.id)
    expect(feed.nextMeal?.planned.country).toBe('TH')
    expect(feed.weekFilled).toBe(1)
  })
})
