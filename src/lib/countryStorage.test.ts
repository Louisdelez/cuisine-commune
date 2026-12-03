import { describe, expect, it } from 'vitest'
import {
  getCountryPreferences,
  getCountryPlanKey,
  getCountryPlans,
  normalizeMealCountsByCountry,
  normalizePlans,
  normalizeShoppingChecks,
  removeFlexibleMealOccurrence,
  setCountryMealCounts,
} from './countryStorage'

describe('stockage global multi-pays', () => {
  it('migre un ancien planning japonais vers la clé de semaine sans perdre ses repas', () => {
    const plans = normalizePlans({
      '2026-W36': {
        weekKey: '2026-W36',
        slots: {
          '2026-08-31:dinner': { recipeId: 'jp-001-test', servings: 4, locked: true },
        },
      },
    })

    expect(Object.keys(plans)).toEqual(['2026-W36'])
    expect(plans['2026-W36'].country).toBe('JP')
    expect(plans['2026-W36'].slots['2026-08-31:dinner'].country).toBe('JP')
  })

  it('fusionne les vingt-neuf anciens plannings et conserve même les créneaux en conflit', () => {
    const codes = ['JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP'] as const
    const plans = normalizePlans(Object.fromEntries(codes.map((country) => [
      `${country}:2026-W36`,
      {
        weekKey: '2026-W36',
        country,
        slots: {
          '2026-08-31:dinner': {
            recipeId: `${country.toLowerCase()}-dinner`,
            servings: 2,
            country,
          },
        },
      },
    ])))

    expect(getCountryPlanKey('JP', '2026-W36')).toBe('JP:2026-W36')
    expect(getCountryPlanKey('CN', '2026-W36')).toBe('CN:2026-W36')
    expect(getCountryPlanKey('KR', '2026-W36')).toBe('KR:2026-W36')
    expect(getCountryPlanKey('DZ', '2026-W36')).toBe('DZ:2026-W36')
    expect(getCountryPlanKey('IT', '2026-W36')).toBe('IT:2026-W36')
    expect(getCountryPlanKey('IN', '2026-W36')).toBe('IN:2026-W36')
    expect(getCountryPlanKey('BR', '2026-W36')).toBe('BR:2026-W36')
    expect(getCountryPlanKey('RU', '2026-W36')).toBe('RU:2026-W36')
    expect(getCountryPlanKey('IL', '2026-W36')).toBe('IL:2026-W36')
    expect(getCountryPlanKey('FR', '2026-W36')).toBe('FR:2026-W36')
    expect(getCountryPlanKey('CH', '2026-W36')).toBe('CH:2026-W36')
    expect(Object.keys(plans)).toEqual(['2026-W36'])
    expect(plans['2026-W36'].country).toBe('MIXED')
    expect(Object.keys(plans['2026-W36'].slots)).toHaveLength(29)
    expect(Object.keys(plans['2026-W36'].slots).filter((key) => key.includes(':imported:'))).toHaveLength(28)
    for (const country of codes) {
      expect(Object.values(getCountryPlans(plans, country)['2026-W36'].slots)).toHaveLength(1)
    }
  })

  it('recadre le pays de chaque ancien créneau sur celui de son planning', () => {
    const plans = normalizePlans({
      'TH:2026-W36': {
        weekKey: '2026-W36',
        country: 'TH',
        slots: {
          '2026-08-31:dinner': {
            recipeId: 'th-401-test',
            servings: 4,
            locked: true,
            country: 'JP',
          },
        },
      },
    })

    expect(plans['2026-W36'].slots['2026-08-31:dinner']).toMatchObject({
      recipeId: 'th-401-test',
      country: 'TH',
    })
    expect(getCountryPlans(plans, 'JP')).toEqual({})
  })

  it('nettoie la ligne flexible globalement tout en conservant les autres occurrences importées', () => {
    const plans = normalizePlans({
      'JP:2026-W36': {
        weekKey: '2026-W36',
        country: 'JP',
        slots: {
          '2026-08-31:snack:1': { recipeId: 'jp-snack-1', servings: 2, country: 'JP' },
          '2026-08-31:snack:2': { recipeId: 'jp-snack-2', servings: 2, country: 'JP' },
        },
      },
      'TH:2026-W36': {
        weekKey: '2026-W36',
        country: 'TH',
        slots: {
          '2026-08-31:snack:1': { recipeId: 'th-snack-1', servings: 2, country: 'TH' },
          '2026-08-31:snack:2': { recipeId: 'th-snack-2', servings: 2, country: 'TH' },
        },
      },
      'CN:2026-W36': {
        weekKey: '2026-W36',
        country: 'CN',
        slots: {
          '2026-08-31:snack:1': { recipeId: 'cn-snack-1', servings: 2, country: 'CN' },
          '2026-08-31:snack:2': { recipeId: 'cn-snack-2', servings: 2, country: 'CN' },
        },
      },
      'KR:2026-W36': {
        weekKey: '2026-W36',
        country: 'KR',
        slots: {
          '2026-08-31:snack:1': { recipeId: 'kr-snack-1', servings: 2, country: 'KR' },
          '2026-08-31:snack:2': { recipeId: 'kr-snack-2', servings: 2, country: 'KR' },
        },
      },
      'DZ:2026-W36': {
        weekKey: '2026-W36',
        country: 'DZ',
        slots: {
          '2026-08-31:snack:1': { recipeId: 'dz-snack-1', servings: 2, country: 'DZ' },
          '2026-08-31:snack:2': { recipeId: 'dz-snack-2', servings: 2, country: 'DZ' },
        },
      },
      'IT:2026-W36': {
        weekKey: '2026-W36',
        country: 'IT',
        slots: {
          '2026-08-31:snack:1': { recipeId: 'it-snack-1', servings: 2, country: 'IT' },
          '2026-08-31:snack:2': { recipeId: 'it-snack-2', servings: 2, country: 'IT' },
        },
      },
      'IN:2026-W36': {
        weekKey: '2026-W36',
        country: 'IN',
        slots: {
          '2026-08-31:snack:1': { recipeId: 'in-snack-1', servings: 2, country: 'IN' },
          '2026-08-31:snack:2': { recipeId: 'in-snack-2', servings: 2, country: 'IN' },
        },
      },
      'BR:2026-W36': {
        weekKey: '2026-W36',
        country: 'BR',
        slots: {
          '2026-08-31:snack:1': { recipeId: 'br-snack-1', servings: 2, country: 'BR' },
          '2026-08-31:snack:2': { recipeId: 'br-snack-2', servings: 2, country: 'BR' },
        },
      },
      'RU:2026-W36': {
        weekKey: '2026-W36',
        country: 'RU',
        slots: {
          '2026-08-31:snack:1': { recipeId: 'ru-snack-1', servings: 2, country: 'RU' },
          '2026-08-31:snack:2': { recipeId: 'ru-snack-2', servings: 2, country: 'RU' },
        },
      },
      'IL:2026-W36': {
        weekKey: '2026-W36',
        country: 'IL',
        slots: {
          '2026-08-31:snack:1': { recipeId: 'il-snack-1', servings: 2, country: 'IL' },
          '2026-08-31:snack:2': { recipeId: 'il-snack-2', servings: 2, country: 'IL' },
        },
      },
    })

    const beforeCount = Object.keys(plans['2026-W36'].slots).length
    const updated = removeFlexibleMealOccurrence(plans, 'snack', 0)
    const slots = updated['2026-W36'].slots
    expect(beforeCount).toBe(20)
    expect(Object.keys(slots)).toHaveLength(10)
    expect(Object.keys(slots).every((key) => key.startsWith('2026-08-31:snack:1'))).toBe(true)
    expect(new Set(Object.values(slots).map((slot) => slot.country)).size).toBe(10)
  })

  it('migre les anciens nombres globaux puis conserve des valeurs indépendantes par pays', () => {
    const legacyPreferences = { snacksPerDay: 2, dessertsPerDay: 3 }
    const migrated = normalizeMealCountsByCountry(undefined, legacyPreferences)

    expect(Object.values(migrated).every((counts) =>
      counts.snacksPerDay === 2 && counts.dessertsPerDay === 3,
    )).toBe(true)

    const updated = setCountryMealCounts(migrated, 'IL', {
      snacksPerDay: 0,
      dessertsPerDay: 1,
    })
    expect(getCountryPreferences({
      householdSize: 2,
      snacksPerDay: 2,
      dessertsPerDay: 3,
      maxMinutes: 45,
      budget: 'Tous',
      diet: 'Tous',
      excludedAllergens: [],
      excludedIngredients: [],
      variety: 'Équilibrée',
    }, updated, 'IL')).toMatchObject({ snacksPerDay: 0, dessertsPerDay: 1 })
    expect(updated.JP).toEqual({ snacksPerDay: 2, dessertsPerDay: 3 })
    expect(updated.IL).toEqual({ snacksPerDay: 0, dessertsPerDay: 1 })
  })

  it('fusionne aussi les anciennes cases cochées par pays sans doublon', () => {
    const checks = normalizeShoppingChecks({
      'week:2026-W35': ['riz'],
      'TH:week:2026-W36': ['citronnelle'],
      'IT:week:2026-W36': ['semoule de blé dur'],
      'IN:week:2026-W36': ['toor dal'],
      'BR:week:2026-W36': ['feijão preto'],
      'RU:week:2026-W36': ['гречка'],
      'IL:week:2026-W36': ['טחינה'],
    })

    expect(checks).toEqual({
      'week:2026-W35': ['riz'],
      'week:2026-W36': ['citronnelle', 'semoule de blé dur', 'toor dal', 'feijão preto', 'гречка', 'טחינה'],
    })
  })
})
