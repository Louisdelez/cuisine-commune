import { countryCodes } from '../data/countries'
import { defaultPreferences, type CountryCode, type FlexibleMealCounts, type MealCountsByCountry, type PlannedMeal, type PlanCountry, type PublicUser, type ShoppingChecklist, type UserPreferences, type WeeklyPlan } from '../types'
import { clampExtraMealCount, parseFlexibleSlotKey, type FlexibleMealType } from './mealSlots'

const COUNTRY_PREFIX = /^(JP|TH|CN|KR|DZ|IT|IN|BR|RU|IL|FR|CH):/

export function isCountryCode(value: unknown): value is CountryCode {
  return value === 'JP' || value === 'TH' || value === 'CN' || value === 'KR' || value === 'DZ' || value === 'IT' || value === 'IN' || value === 'BR' || value === 'RU' || value === 'IL' || value === 'FR' || value === 'CH'
}

export function getCountryPlanKey(country: CountryCode, weekKey: string): string {
  return `${country}:${weekKey}`
}

export function getCountryShoppingKey(country: CountryCode, scopeKey: string): string {
  return `${country}:${scopeKey}`
}

function normalizeFlexibleMealCounts(value: unknown, fallback: FlexibleMealCounts): FlexibleMealCounts {
  const candidate = value && typeof value === 'object' ? value as Partial<FlexibleMealCounts> : {}
  return {
    snacksPerDay: clampExtraMealCount(
      typeof candidate.snacksPerDay === 'number' ? candidate.snacksPerDay : fallback.snacksPerDay,
    ),
    dessertsPerDay: clampExtraMealCount(
      typeof candidate.dessertsPerDay === 'number' ? candidate.dessertsPerDay : fallback.dessertsPerDay,
    ),
  }
}

export function normalizeMealCountsByCountry(
  counts: unknown,
  legacyPreferences: Pick<UserPreferences, 'snacksPerDay' | 'dessertsPerDay'> = defaultPreferences,
): MealCountsByCountry {
  const fallback = normalizeFlexibleMealCounts(legacyPreferences, defaultPreferences)
  const stored = counts && typeof counts === 'object'
    ? counts as Partial<Record<CountryCode, Partial<FlexibleMealCounts>>>
    : {}

  return Object.fromEntries(countryCodes.map((country) => [
    country,
    normalizeFlexibleMealCounts(stored[country], fallback),
  ])) as MealCountsByCountry
}

export function getCountryPreferences(
  preferences: UserPreferences,
  mealCountsByCountry: unknown,
  country: CountryCode,
): UserPreferences {
  return {
    ...preferences,
    ...normalizeMealCountsByCountry(mealCountsByCountry, preferences)[country],
  }
}

export function setCountryMealCounts(
  mealCountsByCountry: unknown,
  country: CountryCode,
  preferences: Pick<UserPreferences, 'snacksPerDay' | 'dessertsPerDay'>,
): MealCountsByCountry {
  return {
    ...normalizeMealCountsByCountry(mealCountsByCountry, preferences),
    [country]: normalizeFlexibleMealCounts(preferences, defaultPreferences),
  }
}

export function normalizePlans(plans: unknown): PublicUser['plans'] {
  if (!plans || typeof plans !== 'object') return {}

  const normalized: PublicUser['plans'] = {}

  for (const [storedKey, rawPlan] of Object.entries(plans as Record<string, Partial<WeeklyPlan>>)) {
    if (!rawPlan || typeof rawPlan !== 'object' || !rawPlan.slots || typeof rawPlan.slots !== 'object') continue
    const keyCountry = storedKey.match(COUNTRY_PREFIX)?.[1]
    const legacyCountry: CountryCode = isCountryCode(keyCountry)
      ? keyCountry
      : isCountryCode(rawPlan.country)
        ? rawPlan.country
        : 'JP'
    const weekKey = typeof rawPlan.weekKey === 'string' && rawPlan.weekKey
      ? rawPlan.weekKey.replace(COUNTRY_PREFIX, '')
      : storedKey.replace(COUNTRY_PREFIX, '')
    if (!weekKey) continue

    const current = normalized[weekKey] ?? {
      weekKey,
      country: legacyCountry,
      slots: {},
    }
    const slots = { ...current.slots }
    const isLegacyCountryPlan = COUNTRY_PREFIX.test(storedKey) || isCountryCode(rawPlan.country)

    for (const [slotKey, rawMeal] of Object.entries(rawPlan.slots)) {
      if (!rawMeal || typeof rawMeal !== 'object') continue
      const meal = rawMeal as Partial<PlannedMeal>
      if (typeof meal.recipeId !== 'string' || !meal.recipeId) continue
      const country = isLegacyCountryPlan
        ? legacyCountry
        : isCountryCode(meal.country)
          ? meal.country
          : legacyCountry
      const plannedMeal: PlannedMeal = {
        recipeId: meal.recipeId,
        servings: Number.isFinite(meal.servings) && Number(meal.servings) > 0 ? Number(meal.servings) : 2,
        locked: Boolean(meal.locked),
        country,
      }

      if (!slots[slotKey]) {
        slots[slotKey] = plannedMeal
        continue
      }
      if (slots[slotKey].recipeId === plannedMeal.recipeId && slots[slotKey].country === plannedMeal.country) continue

      // Several legacy country plans could contain the same calendar slot. Keep every
      // colliding meal under an explicit import key so migration never discards data.
      const importBase = `${slotKey}:imported:${country}`
      let importKey = importBase
      let suffix = 2
      while (slots[importKey]) {
        importKey = `${importBase}:${suffix}`
        suffix += 1
      }
      slots[importKey] = plannedMeal
    }

    const countries = new Set(Object.values(slots).map((slot) => slot.country))
    const country: PlanCountry = countries.size > 1 ? 'MIXED' : countries.values().next().value ?? legacyCountry
    normalized[weekKey] = {
      weekKey,
      country,
      slots,
      ...((typeof rawPlan.generatedAt === 'string' ? rawPlan.generatedAt : current.generatedAt)
        ? { generatedAt: typeof rawPlan.generatedAt === 'string' ? rawPlan.generatedAt : current.generatedAt }
        : {}),
    }
  }

  return normalized
}

export function getCountryPlans(plans: PublicUser['plans'], country: CountryCode): PublicUser['plans'] {
  return Object.fromEntries(Object.values(plans).flatMap((plan) => {
    const slots = Object.fromEntries(Object.entries(plan.slots).filter(([, meal]) => meal.country === country))
    if (!Object.keys(slots).length && plan.country !== country) return []
    return [[plan.weekKey, { ...plan, country, slots } satisfies WeeklyPlan]]
  }))
}

export function normalizeShoppingChecks(checks: unknown): ShoppingChecklist {
  if (!checks || typeof checks !== 'object') return {}
  const normalized: ShoppingChecklist = {}
  for (const [key, itemIds] of Object.entries(checks as ShoppingChecklist)) {
    if (!Array.isArray(itemIds)) continue
    const scopeKey = key.replace(COUNTRY_PREFIX, '')
    if (!scopeKey) continue
    normalized[scopeKey] = [...new Set([
      ...(normalized[scopeKey] ?? []),
      ...itemIds.filter((id): id is string => typeof id === 'string'),
    ])]
  }
  return normalized
}

export function getCountryShoppingChecks(checks: ShoppingChecklist, country: CountryCode): ShoppingChecklist {
  const prefix = `${country}:`
  return Object.fromEntries(Object.entries(checks)
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, itemIds]) => [key.slice(prefix.length), itemIds]))
}

export function removeFlexibleMealOccurrence(
  plans: PublicUser['plans'],
  meal: FlexibleMealType,
  occurrence: number,
  country?: CountryCode,
): PublicUser['plans'] {
  return Object.fromEntries(Object.entries(plans).map(([storedKey, plan]) => {
    const slots = Object.fromEntries(Object.entries(plan.slots).flatMap(([slotKey, slot]) => {
      const [baseSlotKey, importSuffix] = slotKey.split(':imported:')
      const parsed = parseFlexibleSlotKey(baseSlotKey)
      if (!parsed || parsed.meal !== meal) return [[slotKey, slot]]
      if (country && slot.country !== country) return [[slotKey, slot]]
      if (parsed.occurrence === occurrence) return []
      if (parsed.occurrence < occurrence) return [[slotKey, slot]]

      const datePrefix = baseSlotKey.slice(0, 10)
      const shiftedKey = datePrefix + ':' + meal + ':' + parsed.occurrence
      return [[importSuffix ? `${shiftedKey}:imported:${importSuffix}` : shiftedKey, slot]]
    }))
    const countries = new Set(Object.values(slots).map((slot) => slot.country))
    const nextCountry: PlanCountry = countries.size > 1 ? 'MIXED' : countries.values().next().value ?? plan.country
    return [storedKey, { ...plan, country: nextCountry, slots }]
  }))
}
