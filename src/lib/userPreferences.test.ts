import { describe, expect, it } from 'vitest'

import { defaultPreferences } from '../types'
import { normalizeProfileStringArray, normalizeUserPreferences } from './userPreferences'

describe('normalisation stricte des préférences locales', () => {
  it('préserve toutes les valeurs proposées par l’interface', () => {
    const valid = {
      householdSize: 8,
      snacksPerDay: 0,
      dessertsPerDay: 3,
      maxMinutes: 90,
      budget: 'Généreux' as const,
      diet: 'Pescétarien' as const,
      excludedAllergens: ['Gluten'],
      excludedIngredients: ['Fenouil'],
      variety: 'Maximale' as const,
    }

    expect(normalizeUserPreferences(valid)).toEqual(valid)
  })

  it('borne les compteurs et remplace les scalaires inconnus par leurs défauts', () => {
    expect(normalizeUserPreferences({
      householdSize: 'beaucoup',
      snacksPerDay: 99,
      dessertsPerDay: -12,
      maxMinutes: -45,
      budget: 'Illimité',
      diet: 'Inconnu',
      excludedAllergens: 'Gluten',
      excludedIngredients: null,
      variety: 'Chaotique',
    })).toEqual({
      ...defaultPreferences,
      snacksPerDay: 3,
      dessertsPerDay: 0,
      excludedAllergens: [],
      excludedIngredients: [],
    })
  })

  it('assainit, déduplique et borne les listes personnalisées', () => {
    const tooLong = 'x'.repeat(301)
    expect(normalizeProfileStringArray([' recette-1 ', 12, '', 'recette-1', tooLong]))
      .toEqual(['recette-1'])

    const exclusions = Array.from({ length: 110 }, (_, index) => `  exclusion-${index}  `)
    const preferences = normalizeUserPreferences({ ...defaultPreferences, excludedAllergens: exclusions })
    expect(preferences.excludedAllergens).toHaveLength(100)
    expect(preferences.excludedAllergens[0]).toBe('exclusion-0')
    expect(preferences.excludedAllergens[99]).toBe('exclusion-99')
  })

  it.each([null, [], 'préférences', 42])('retombe sur des défauts sûrs pour une racine %j', (value) => {
    expect(normalizeUserPreferences(value)).toEqual(defaultPreferences)
  })
})
