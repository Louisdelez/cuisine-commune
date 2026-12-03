import { describe, expect, it } from 'vitest'
import { eachDayOfInterval, endOfMonth, format, startOfMonth } from 'date-fns'
import { defaultPreferences, type MealType, type Recipe } from '../types'
import { getSlotKey, getWeekDays, getWeekKey } from './date'
import { generatePlanRange, generateWeek, recipeMatchesPreferences } from './planner'

const stub = (meal: MealType, index: number): Recipe => ({
  id: `${meal}-${index}`, slug: `${meal}-${index}`, country: 'JP', region: 'National', style: 'Washoku',
  role: meal === 'snack' ? 'Goûter' : meal === 'dessert' ? 'Dessert' : 'Repas complet', familyKey: `${meal}-${index}`, title: `${meal} ${index}`, nativeTitle: '', romanizedTitle: '',
  description: '', culturalNote: '', category: meal, mealTypes: [meal], prepTime: 5, cookTime: 5,
  totalTime: 10, difficulty: 'Facile', budget: 'Petit', servings: 2, ingredients: [], steps: [], tags: [],
  dietary: ['Végétarien'], allergens: [], season: 'Toute l’année', mainIngredient: String(index), calories: 300,
  protein: 10, familyScore: 8, batchable: false, bentoSafe: false, leftoverFriendly: false, tip: '', storage: '', emoji: '🍚', palette: ['#fff', '#eee'],
})

describe('generateWeek', () => {
  it('traite 90 comme une absence de limite de temps', () => {
    const longRecipe = { ...stub('dessert', 1), prepTime: 20, cookTime: 520, totalTime: 540 }

    expect(recipeMatchesPreferences(longRecipe, { ...defaultPreferences, maxMinutes: 90 })).toBe(true)
    expect(recipeMatchesPreferences(longRecipe, { ...defaultPreferences, maxMinutes: 60 })).toBe(false)
  })

  it('remplit les 21 créneaux avec le bon moment', () => {
    const recipes = (['breakfast', 'lunch', 'dinner'] as const).flatMap((meal) =>
      Array.from({ length: 8 }, (_, index) => stub(meal, index)),
    )
    const plan = generateWeek(recipes, getWeekDays(new Date('2026-08-24')), defaultPreferences, undefined, {
      keepExisting: false,
      meals: ['breakfast', 'lunch', 'dinner'],
      seed: 42,
    })
    expect(Object.keys(plan.slots)).toHaveLength(21)
    for (const [key, slot] of Object.entries(plan.slots)) {
      expect(slot.recipeId.startsWith(key.split(':')[1])).toBe(true)
    }
  })

  it('ne contourne jamais une exclusion allergène', () => {
    const recipes = (['breakfast', 'lunch', 'dinner'] as const).flatMap((meal) =>
      Array.from({ length: 3 }, (_, index) => ({ ...stub(meal, index), allergens: ['Gluten'] })),
    )
    const plan = generateWeek(
      recipes,
      getWeekDays(new Date('2026-08-24')),
      { ...defaultPreferences, excludedAllergens: ['Gluten'] },
      undefined,
      { keepExisting: false, meals: ['breakfast', 'lunch', 'dinner'], seed: 42 },
    )
    expect(Object.keys(plan.slots)).toHaveLength(0)
  })

  it('préserve toujours un repas verrouillé lors d’une régénération', () => {
    const days = getWeekDays(new Date('2026-08-24'))
    const recipes = (['breakfast', 'lunch', 'dinner'] as const).flatMap((meal) =>
      Array.from({ length: 3 }, (_, index) => stub(meal, index)),
    )
    const key = getSlotKey(days[0], 'breakfast')
    const existing = {
      weekKey: getWeekKey(days[0]),
      country: 'JP',
      slots: { [key]: { recipeId: 'breakfast-0', servings: 2, locked: true, country: 'JP' } },
    } as const
    const plan = generateWeek(recipes, days, defaultPreferences, existing, {
      keepExisting: false,
      meals: ['breakfast', 'lunch', 'dinner'],
      seed: 42,
    })
    expect(plan.slots[key]).toEqual(existing.slots[key])
  })

  it('génère plusieurs goûters et desserts par jour selon les préférences', () => {
    const recipes = (['snack', 'dessert'] as const).flatMap((meal) =>
      Array.from({ length: 10 }, (_, index) => stub(meal, index)),
    )
    const preferences = { ...defaultPreferences, snacksPerDay: 2, dessertsPerDay: 3 }
    const plan = generateWeek(recipes, getWeekDays(new Date('2026-08-24')), preferences, undefined, {
      keepExisting: false,
      meals: ['snack', 'dessert'],
      seed: 42,
    })

    expect(Object.keys(plan.slots)).toHaveLength(35)
    expect(plan.country).toBe('JP')
    expect(Object.keys(plan.slots).filter((key) => key.includes(':snack:')).length).toBe(14)
    expect(Object.keys(plan.slots).filter((key) => key.includes(':dessert:')).length).toBe(21)
  })

  it.each([
    ['TH', 'th'],
    ['CN', 'cn'],
    ['KR', 'kr'],
    ['DZ', 'dz'],
    ['IT', 'it'],
    ['IN', 'in'],
    ['BR', 'br'],
    ['RU', 'ru'],
    ['IL', 'il'],
  ] as const)('conserve le pays %s jusque dans chaque créneau', (country, prefix) => {
    const countryRecipes = Array.from({ length: 8 }, (_, index) => ({
      ...stub('dinner', index),
      id: `${prefix}-${index}`,
      country,
    }))
    const plan = generateWeek(countryRecipes, getWeekDays(new Date('2026-08-24')), defaultPreferences, undefined, {
      keepExisting: false,
      meals: ['dinner'],
      seed: 7,
    })
    expect(plan.country).toBe(country)
    expect(Object.values(plan.slots).every((slot) => slot.country === country)).toBe(true)
  })

  it('alterne les pays par jour quand toutes les cuisines sont demandées', () => {
    const thaiRecipes = Array.from({ length: 4 }, (_, index) => ({
      ...stub('dinner', index),
      id: 'th-dinner-' + index,
      familyKey: 'th-family-' + index,
      country: 'TH' as const,
    }))
    const japaneseRecipes = Array.from({ length: 4 }, (_, index) => ({
      ...stub('dinner', index + 10),
      id: 'jp-dinner-' + index,
    }))
    const plan = generateWeek(
      [...thaiRecipes, ...japaneseRecipes],
      getWeekDays(new Date('2026-08-24')),
      defaultPreferences,
      undefined,
      { keepExisting: false, meals: ['dinner'], seed: 9 },
    )

    expect(plan.country).toBe('MIXED')
    expect(Object.values(plan.slots)).toHaveLength(7)
    expect(new Set(Object.values(plan.slots).map((slot) => slot.country))).toEqual(new Set(['JP', 'TH']))
    for (const day of getWeekDays(new Date('2026-08-24'))) {
      const country = plan.slots[getSlotKey(day, 'dinner')].country
      expect(plan.slots[getSlotKey(day, 'dinner')].recipeId.toLowerCase().startsWith(country.toLowerCase())).toBe(true)
    }
  })

  it('préserve un créneau verrouillé même si la cuisine demandée change', () => {
    const days = getWeekDays(new Date('2026-08-24'))
    const key = getSlotKey(days[0], 'dinner')
    const thaiRecipes = Array.from({ length: 4 }, (_, index) => ({
      ...stub('dinner', index),
      id: 'th-dinner-' + index,
      familyKey: 'th-family-' + index,
      country: 'TH' as const,
    }))
    const existing = {
      weekKey: getWeekKey(days[0]),
      country: 'TH' as const,
      slots: {
        [key]: { recipeId: 'jp-dinner-foreign', servings: 2, locked: true, country: 'JP' as const },
      },
    }
    const plan = generateWeek(thaiRecipes, days, defaultPreferences, existing, {
      keepExisting: true,
      meals: ['dinner'],
      seed: 12,
    })

    expect(plan.slots[key].recipeId).toBe('jp-dinner-foreign')
    expect(plan.slots[key].country).toBe('JP')
    expect(plan.slots[key].locked).toBe(true)
  })

  it('respecte un choix de cuisine différent pour chaque jour', () => {
    const days = getWeekDays(new Date('2026-08-24'))
    const mixedRecipes = (['JP', 'TH'] as const).flatMap((country) =>
      Array.from({ length: 8 }, (_, index) => ({
        ...stub('dinner', index),
        id: `${country.toLowerCase()}-dinner-${index}`,
        familyKey: `${country.toLowerCase()}-family-${index}`,
        country,
      })),
    )
    const countryByDate = Object.fromEntries(days.map((day, index) => [
      format(day, 'yyyy-MM-dd'),
      index < 2 ? 'JP' : 'TH',
    ])) as Record<string, 'JP' | 'TH'>
    const plan = generateWeek(mixedRecipes, days, defaultPreferences, undefined, {
      keepExisting: false,
      meals: ['dinner'],
      cuisine: 'ALL',
      countryByDate,
      seed: 14,
    })

    expect(days.map((day) => plan.slots[getSlotKey(day, 'dinner')].country)).toEqual([
      'JP', 'JP', 'TH', 'TH', 'TH', 'TH', 'TH',
    ])
  })

  it('génère un mois complet dans plusieurs semaines sans toucher aux jours hors période', () => {
    const anchor = new Date('2026-08-15T12:00:00')
    const days = eachDayOfInterval({ start: startOfMonth(anchor), end: endOfMonth(anchor) })
    const recipes = Array.from({ length: 8 }, (_, index) => stub('dinner', index))
    const plans = generatePlanRange(recipes, days, defaultPreferences, {}, {
      keepExisting: false,
      meals: ['dinner'],
      cuisine: 'JP',
      seed: 21,
    })

    expect(plans).toHaveLength(new Set(days.map(getWeekKey)).size)
    expect(plans.reduce((count, plan) => count + Object.keys(plan.slots).length, 0)).toBe(31)
    expect(plans.every((plan) => plan.country === 'JP')).toBe(true)
  })
})
