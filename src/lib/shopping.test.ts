import { beforeEach, describe, expect, it } from 'vitest'
import { format } from 'date-fns'
import { defaultPreferences, type CountryCode, type Ingredient, type PlannedMeal, type Recipe, type WeeklyPlan } from '../types'
import { getCurrentUser } from './auth'
import { getGuest } from './guest'
import {
  aggregateShoppingList,
  formatShoppingQuantity,
  getShoppingItemId,
  getShoppingScope,
} from './shopping'

function recipe(id: string, servings: number, ingredients: Ingredient[], country: CountryCode = 'JP'): Recipe {
  return {
    id,
    slug: id,
    country,
    region: 'Tout le Japon',
    style: 'Washoku',
    role: 'Repas complet',
    familyKey: id,
    title: id,
    nativeTitle: id,
    romanizedTitle: id,
    description: id,
    culturalNote: id,
    category: 'Test',
    mealTypes: ['dinner'],
    prepTime: 5,
    cookTime: 5,
    totalTime: 10,
    difficulty: 'Facile',
    budget: 'Petit',
    servings,
    ingredients,
    steps: [],
    tags: [],
    dietary: ['Omnivore'],
    allergens: [],
    season: 'Toute l’année',
    mainIngredient: ingredients[0]?.item ?? '',
    calories: 300,
    protein: 10,
    familyScore: 4.5,
    batchable: false,
    bentoSafe: false,
    leftoverFriendly: false,
    tip: '',
    storage: '',
    emoji: '🍚',
    palette: ['#fff', '#eee'],
  }
}

function planned(recipeId: string, servings: number, country: CountryCode = 'JP'): PlannedMeal {
  return { recipeId, servings, locked: false, country }
}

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

const recipes = [
  recipe('recipe-a', 4, [
    { item: 'Riz japonais', quantity: 400, unit: 'g' },
    { item: 'Sauce soja', quantity: 20, unit: 'ml' },
    { item: 'Œufs', quantity: 2, unit: 'pièces' },
    { item: 'Sel', quantity: null, note: 'Selon le goût' },
  ]),
  recipe('recipe-b', 2, [
    { item: ' riz japonais ', quantity: 300, unit: 'g' },
    { item: 'Sauce soja', quantity: 1, unit: 'g' },
    { item: 'ŒUFS', quantity: 2, unit: 'pièce' },
    { item: 'Sel', quantity: null, note: 'selon le goût' },
  ]),
]

const plans: Record<string, WeeklyPlan> = {
  '2026-W35': {
    weekKey: '2026-W35',
    country: 'JP',
    slots: {
      '2026-08-30:dinner': planned('recipe-a', 4),
    },
  },
  '2026-W36': {
    weekKey: '2026-W36',
    country: 'JP',
    slots: {
      '2026-08-31:lunch': planned('recipe-a', 2),
      '2026-09-01:dinner': planned('recipe-b', 4),
    },
  },
}

describe('getShoppingScope', () => {
  const anchor = new Date(2026, 7, 31, 15, 30)

  it('construit une journée locale stable', () => {
    const scope = getShoppingScope('day', anchor)

    expect(scope.key).toBe('day:2026-08-31')
    expect(format(scope.start, 'yyyy-MM-dd HH:mm:ss')).toBe('2026-08-31 00:00:00')
    expect(format(scope.end, 'yyyy-MM-dd HH:mm:ss')).toBe('2026-08-31 23:59:59')
    expect(scope.label).toContain('31 août 2026')
  })

  it('construit une semaine ISO du lundi au dimanche', () => {
    const scope = getShoppingScope('week', new Date(2026, 8, 2, 12))

    expect(scope.key).toBe('week:2026-W36')
    expect(format(scope.start, 'yyyy-MM-dd')).toBe('2026-08-31')
    expect(format(scope.end, 'yyyy-MM-dd')).toBe('2026-09-06')
    expect(scope.label).toContain('2026')
  })

  it('construit un mois civil', () => {
    const scope = getShoppingScope('month', anchor)

    expect(scope.key).toBe('month:2026-08')
    expect(format(scope.start, 'yyyy-MM-dd')).toBe('2026-08-01')
    expect(format(scope.end, 'yyyy-MM-dd')).toBe('2026-08-31')
    expect(scope.label).toBe('août 2026')
  })
})

describe('aggregateShoppingList', () => {
  it('agrège une semaine en ajustant les quantités aux portions', () => {
    const scope = getShoppingScope('week', new Date(2026, 8, 2))
    const result = aggregateShoppingList(plans, recipes, scope)

    expect(result.scope).toBe(scope)
    expect(result.mealCount).toBe(2)
    expect(result.countries).toEqual(['JP'])
    expect(result.items.map((item) => item.item)).toEqual([
      'Œufs',
      'Riz japonais',
      'Sauce soja',
      'Sauce soja',
      'Sel',
    ])

    const rice = result.items.find((item) => item.id === getShoppingItemId('riz japonais', 'g'))
    expect(rice).toMatchObject({ quantity: 800, unit: 'g', recipeIds: ['recipe-a', 'recipe-b'] })

    const eggs = result.items.find((item) => item.id === getShoppingItemId('œufs', 'pièces'))
    expect(eggs).toMatchObject({ quantity: 5, unit: 'pièces', recipeIds: ['recipe-a', 'recipe-b'] })

    const soyMl = result.items.find((item) => item.id === getShoppingItemId('sauce soja', 'ml'))
    const soyG = result.items.find((item) => item.id === getShoppingItemId('sauce soja', 'g'))
    expect(soyMl?.quantity).toBe(10)
    expect(soyG?.quantity).toBe(2)

    const salt = result.items.find((item) => item.id === getShoppingItemId('sel'))
    expect(salt).toMatchObject({ quantity: null, notes: ['Selon le goût'], recipeIds: ['recipe-a', 'recipe-b'] })
  })

  it('filtre par jour sans inclure les autres jours de la semaine', () => {
    const result = aggregateShoppingList(plans, recipes, getShoppingScope('day', new Date(2026, 7, 31)))

    expect(result.mealCount).toBe(1)
    expect(result.items.find((item) => item.id === getShoppingItemId('riz japonais', 'g'))?.quantity).toBe(200)
    expect(result.items.find((item) => item.id === getShoppingItemId('œufs', 'pièce'))?.quantity).toBe(1)
  })

  it('rassemble un mois depuis plusieurs plans et exclut le mois voisin', () => {
    const august = aggregateShoppingList(plans, recipes, getShoppingScope('month', new Date(2026, 7, 15)))
    const september = aggregateShoppingList(plans, recipes, getShoppingScope('month', new Date(2026, 8, 15)))

    expect(august.mealCount).toBe(2)
    expect(august.items.find((item) => item.id === getShoppingItemId('riz japonais', 'g'))?.quantity).toBe(600)
    expect(september.mealCount).toBe(1)
    expect(september.items.find((item) => item.id === getShoppingItemId('riz japonais', 'g'))?.quantity).toBe(600)
  })

  it('ignore les slots mal formés et les recettes absentes sans planter', () => {
    const unusualPlans: Record<string, WeeklyPlan> = {
      unusual: {
        weekKey: 'unusual',
        country: 'JP',
        slots: {
          'sans-date': planned('recipe-a', 4),
          '2026-08-31:breakfast': planned('missing-recipe', 2),
          '2026-08-31:dinner': planned('recipe-a', 0),
        },
      },
    }

    const result = aggregateShoppingList(unusualPlans, recipes, getShoppingScope('day', new Date(2026, 7, 31)))
    expect(result.mealCount).toBe(0)
    expect(result.items).toEqual([])
  })

  it('ignore un créneau dont le pays ne correspond pas à la recette', () => {
    const japaneseRecipe = recipe('jp-only', 2, [
      { item: 'riz japonais', quantity: 300, unit: 'g' },
    ])
    const mixedPlans: Record<string, WeeklyPlan> = {
      foreign: {
        weekKey: '2026-W36',
        country: 'TH',
        slots: {
          '2026-08-31:lunch': planned('jp-only', 2, 'TH'),
        },
      },
      valid: {
        weekKey: '2026-W36',
        country: 'JP',
        slots: {
          '2026-08-31:dinner': planned('jp-only', 2, 'JP'),
        },
      },
    }

    const result = aggregateShoppingList(
      mixedPlans,
      [japaneseRecipe],
      getShoppingScope('day', new Date(2026, 7, 31)),
    )
    expect(result.mealCount).toBe(1)
    expect(result.items[0]).toMatchObject({ item: 'riz japonais', quantity: 300 })
  })

  it('utilise le pays du créneau même quand le planning est mixte ou possède un ancien pays différent', () => {
    const japaneseRecipe = recipe('jp-mixed', 2, [
      { item: 'riz japonais', quantity: 300, unit: 'g' },
    ], 'JP')
    const mixedPlans: Record<string, WeeklyPlan> = {
      mixed: {
        weekKey: '2026-W36',
        country: 'MIXED',
        slots: {
          '2026-08-31:lunch': planned('jp-mixed', 2, 'JP'),
        },
      },
      legacy: {
        weekKey: '2026-W36',
        country: 'TH',
        slots: {
          '2026-08-31:dinner': planned('jp-mixed', 2, 'JP'),
        },
      },
    }

    const result = aggregateShoppingList(
      mixedPlans,
      [japaneseRecipe],
      getShoppingScope('day', new Date(2026, 7, 31)),
    )

    expect(result.mealCount).toBe(2)
    expect(result.countries).toEqual(['JP'])
    expect(result.items[0]).toMatchObject({ item: 'riz japonais', quantity: 600 })
  })

  it('ne confond pas un même créneau enregistré séparément dans les deux pays', () => {
    const japaneseRecipe = recipe('jp-dinner', 2, [
      { item: 'riz japonais', quantity: 300, unit: 'g' },
    ], 'JP')
    const thaiRecipe = recipe('th-dinner', 2, [
      { item: 'riz jasmin', quantity: 320, unit: 'g' },
    ], 'TH')
    const countryPlans: Record<string, WeeklyPlan> = {
      japanese: {
        weekKey: '2026-W36',
        country: 'JP',
        slots: {
          '2026-08-31:dinner': planned('jp-dinner', 2, 'JP'),
        },
      },
      thai: {
        weekKey: '2026-W36',
        country: 'TH',
        slots: {
          '2026-08-31:dinner': planned('th-dinner', 2, 'TH'),
        },
      },
    }

    const result = aggregateShoppingList(
      countryPlans,
      [japaneseRecipe, thaiRecipe],
      getShoppingScope('day', new Date(2026, 7, 31)),
    )
    expect(result.mealCount).toBe(2)
    expect(result.countries).toEqual(['JP', 'TH'])
    expect(result.items.map((item) => item.item)).toEqual(['riz japonais', 'riz jasmin'])
  })

  it('ne compte pas deux fois un même slot présent dans des plans corrompus', () => {
    const duplicatePlans: Record<string, WeeklyPlan> = {
      first: { weekKey: 'first', country: 'JP', slots: { '2026-08-31:dinner': planned('recipe-a', 4) } },
      second: { weekKey: 'second', country: 'JP', slots: { '2026-08-31:dinner': planned('recipe-a', 4) } },
    }

    const result = aggregateShoppingList(duplicatePlans, recipes, getShoppingScope('day', new Date(2026, 7, 31)))
    expect(result.mealCount).toBe(1)
    expect(result.items.find((item) => item.id === getShoppingItemId('riz japonais', 'g'))?.quantity).toBe(400)
  })

  it('conserve deux repas réellement différents qui partagent un ancien slotKey', () => {
    const distinctPlans: Record<string, WeeklyPlan> = {
      first: { weekKey: 'first', country: 'JP', slots: { '2026-08-31:dinner': planned('recipe-a', 4) } },
      second: { weekKey: 'second', country: 'JP', slots: { '2026-08-31:dinner': planned('recipe-b', 2) } },
    }

    const result = aggregateShoppingList(distinctPlans, recipes, getShoppingScope('day', new Date(2026, 7, 31)))

    expect(result.mealCount).toBe(2)
    expect(result.items.find((item) => item.id === getShoppingItemId('riz japonais', 'g'))?.quantity).toBe(700)
  })

  it('agrège plusieurs créneaux de goûter et de dessert le même jour', () => {
    const flexiblePlans: Record<string, WeeklyPlan> = {
      flexible: {
        weekKey: 'flexible',
        country: 'JP',
        slots: {
          '2026-08-31:snack:1': planned('recipe-a', 4),
          '2026-08-31:snack:2': planned('recipe-a', 4),
          '2026-08-31:dessert:1': planned('recipe-b', 2),
        },
      },
    }

    const result = aggregateShoppingList(flexiblePlans, recipes, getShoppingScope('day', new Date(2026, 7, 31)))
    expect(result.mealCount).toBe(3)
    expect(result.items.find((item) => item.id === getShoppingItemId('riz japonais', 'g'))?.quantity).toBe(1100)
  })

  it('regroupe les variantes singulier/pluriel connues du catalogue', () => {
    const aliasRecipes = [
      recipe('singular', 1, [{ item: 'carotte', quantity: 1, unit: 'pièce' }]),
      recipe('plural', 1, [{ item: 'carottes', quantity: 2, unit: 'pièces' }]),
    ]
    const aliasPlans: Record<string, WeeklyPlan> = {
      aliases: {
        weekKey: 'aliases',
        country: 'JP',
        slots: {
          '2026-08-31:lunch': planned('singular', 1),
          '2026-08-31:dinner': planned('plural', 1),
        },
      },
    }

    const result = aggregateShoppingList(aliasPlans, aliasRecipes, getShoppingScope('day', new Date(2026, 7, 31)))
    expect(result.items).toHaveLength(1)
    expect(result.items[0]).toMatchObject({ item: 'carotte', quantity: 3, unit: 'pièces' })
  })

  it('additionne les unités convertibles sur une seule ligne (gousse et gousses, g et kg, dl et l)', () => {
    const unitRecipes = [
      recipe('a', 1, [
        { item: 'ail', quantity: 1, unit: 'gousse' },
        { item: 'farine', quantity: 500, unit: 'g' },
        { item: 'lait', quantity: 5, unit: 'dl' },
        { item: 'sel', quantity: 1, unit: 'pincée' },
      ]),
      recipe('b', 1, [
        { item: 'ail', quantity: 2, unit: 'gousses' },
        { item: 'farine', quantity: 1, unit: 'kg' },
        { item: 'lait', quantity: 1, unit: 'l' },
        { item: 'sel', quantity: 2, unit: 'pincées' },
      ]),
    ]
    const unitPlans: Record<string, WeeklyPlan> = {
      units: { weekKey: 'units', country: 'JP', slots: { '2026-08-31:lunch': planned('a', 1), '2026-08-31:dinner': planned('b', 1) } },
    }
    const { items } = aggregateShoppingList(unitPlans, unitRecipes, getShoppingScope('day', new Date(2026, 7, 31)))
    expect(items).toHaveLength(4)
    const byItem = Object.fromEntries(items.map((item) => [item.item, formatShoppingQuantity(item.quantity, item.unit)]))
    expect(byItem).toEqual({ ail: '3 gousses', farine: '1,5 kg', lait: '1,5 l', sel: '3 pincées' })
  })
})

describe('identifiants et formatage', () => {
  it('produit le même identifiant malgré casse, accents et unités au pluriel', () => {
    expect(getShoppingItemId(' ŒUFS ', 'pièce')).toBe(getShoppingItemId('œufs', 'PIÈCES'))
    expect(getShoppingItemId('Cébette', 'grammes')).toBe(getShoppingItemId('cebette', 'g'))
    expect(getShoppingItemId('Oignons', 'pièces')).toBe(getShoppingItemId('oignon', 'pièce'))
  })

  it('formate les mesures pour une lecture immédiate en magasin', () => {
    expect(formatShoppingQuantity(1250, 'g')).toBe('1,25 kg')
    expect(formatShoppingQuantity(1500, 'ml')).toBe('1,5 l')
    expect(formatShoppingQuantity(1, 'pièces')).toBe('1 pièce')
    expect(formatShoppingQuantity(2, 'pièce')).toBe('2 pièces')
    expect(formatShoppingQuantity(1, 'feuilles')).toBe('1 feuille')
    expect(formatShoppingQuantity(1, 'gousses')).toBe('1 gousse')
    expect(getShoppingItemId('ail', 'gousse')).toBe(getShoppingItemId('ail', 'gousses'))
    expect(getShoppingItemId('farine', 'kg')).toBe(getShoppingItemId('farine', 'g'))
    expect(formatShoppingQuantity(2.5)).toBe('2,5')
    expect(formatShoppingQuantity(null, 'g')).toBe('')
    expect(formatShoppingQuantity(Number.NaN, 'g')).toBe('')
  })
})

describe('migration des anciennes données locales', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: memoryStorage(),
    })
  })

  it('ajoute une checklist vide à un ancien compte enregistré', () => {
    localStorage.setItem('meshi.users.v1', JSON.stringify([{
      id: 'legacy-user',
      name: 'Aiko',
      email: 'aiko@example.test',
      passwordHash: 'hash',
      passwordSalt: 'salt',
      createdAt: '2026-01-01T00:00:00.000Z',
      preferences: defaultPreferences,
      favorites: [],
      plans: {},
      recentlyViewed: [],
    }]))
    localStorage.setItem('meshi.session.v1', 'legacy-user')

    expect(getCurrentUser()?.shoppingChecks).toEqual({})
    expect(getCurrentUser()?.activeCountry).toBe('JP')
  })

  it('ajoute une checklist vide à un ancien profil invité', () => {
    localStorage.setItem('meshi.guest.v1', JSON.stringify({
      id: 'guest',
      name: 'Invité historique',
      plans: {},
      favorites: [],
      recentlyViewed: [],
    }))

    const guest = getGuest()
    expect(guest.name).toBe('Invité historique')
    expect(guest.shoppingChecks).toEqual({})
    expect(guest.activeCountry).toBe('JP')
  })
})
