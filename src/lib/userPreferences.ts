import { defaultPreferences, type UserPreferences } from '../types'
import { clampExtraMealCount } from './mealSlots'

const MAX_EXCLUSIONS = 100
const MAX_EXCLUSION_LENGTH = 120
const MAX_PROFILE_LIST_ITEMS = 8_000
const MAX_PROFILE_ITEM_LENGTH = 300
const maximumTimes = new Set([20, 30, 45, 60, 90])
const budgets = new Set<UserPreferences['budget']>(['Tous', 'Petit', 'Moyen', 'Généreux'])
const diets = new Set<UserPreferences['diet']>(['Tous', 'Végétarien', 'Végétalien', 'Pescétarien'])
const varieties = new Set<UserPreferences['variety']>(['Douce', 'Équilibrée', 'Maximale'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export function normalizeProfileStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => Boolean(item) && item.length <= MAX_PROFILE_ITEM_LENGTH))]
    .slice(0, MAX_PROFILE_LIST_ITEMS)
}

function normalizeExclusions(value: unknown): string[] {
  return normalizeProfileStringArray(value)
    .filter((item) => item.length <= MAX_EXCLUSION_LENGTH)
    .slice(0, MAX_EXCLUSIONS)
}

export function normalizeUserPreferences(value: unknown): UserPreferences {
  const candidate = isRecord(value) ? value : {}
  const householdSize = candidate.householdSize
  const maxMinutes = candidate.maxMinutes
  const budget = candidate.budget
  const diet = candidate.diet
  const variety = candidate.variety

  return {
    householdSize: typeof householdSize === 'number'
      && Number.isInteger(householdSize)
      && householdSize >= 1
      && householdSize <= 8
      ? householdSize
      : defaultPreferences.householdSize,
    snacksPerDay: typeof candidate.snacksPerDay === 'number'
      ? clampExtraMealCount(candidate.snacksPerDay)
      : defaultPreferences.snacksPerDay,
    dessertsPerDay: typeof candidate.dessertsPerDay === 'number'
      ? clampExtraMealCount(candidate.dessertsPerDay)
      : defaultPreferences.dessertsPerDay,
    maxMinutes: typeof maxMinutes === 'number' && maximumTimes.has(maxMinutes)
      ? maxMinutes
      : defaultPreferences.maxMinutes,
    budget: typeof budget === 'string' && budgets.has(budget as UserPreferences['budget'])
      ? budget as UserPreferences['budget']
      : defaultPreferences.budget,
    diet: typeof diet === 'string' && diets.has(diet as UserPreferences['diet'])
      ? diet as UserPreferences['diet']
      : defaultPreferences.diet,
    excludedAllergens: normalizeExclusions(candidate.excludedAllergens),
    excludedIngredients: normalizeExclusions(candidate.excludedIngredients),
    variety: typeof variety === 'string' && varieties.has(variety as UserPreferences['variety'])
      ? variety as UserPreferences['variety']
      : defaultPreferences.variety,
  }
}
