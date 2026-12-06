import { format } from 'date-fns'
import type { CountryCode, CuisineSelection, MealType, PlanCountry, PlannedMeal, Recipe, UserPreferences, WeeklyPlan } from '../types'
import { getSlotKey, getWeekKey } from './date'
import { mentionsIngredient } from './recipeSearch'
import { getDailyMealSlots, isRecipeRoleEligibleForMeal, parseFlexibleSlotKey } from './mealSlots'

export interface GenerationOptions {
  keepExisting: boolean
  meals: MealType[]
  seed?: number
  cuisine?: CuisineSelection
  countryByDate?: Record<string, CuisineSelection>
}

function hashSeed(value: string): number {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function mulberry32(seed: number): () => number {
  return () => {
    let value = (seed += 0x6d2b79f5)
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function recipeMatchesPreferences(recipe: Recipe, preferences: UserPreferences): boolean {
  if (preferences.maxMinutes < 90 && recipe.totalTime > preferences.maxMinutes) return false
  if (preferences.budget !== 'Tous' && recipe.budget !== preferences.budget) return false
  if (preferences.diet !== 'Tous' && !recipe.dietary.includes(preferences.diet)) return false
  if (preferences.excludedAllergens.some((allergen) => recipe.allergens.includes(allergen))) return false
  const haystack = `${recipe.title} ${recipe.mainIngredient} ${recipe.ingredients.map((ingredient) => ingredient.item).join(' ')}`
  // Sans accent ni ligature, par début de mot : « oeuf » écarte « œufs », pas « bœuf ».
  if (preferences.excludedIngredients.some((ingredient) => mentionsIngredient(haystack, ingredient))) return false
  return true
}

function weightedPick(
  candidates: Recipe[],
  recent: Recipe[],
  usedIds: Set<string>,
  preferences: UserPreferences,
  random: () => number,
): Recipe {
  const scored = candidates.map((recipe) => {
    let score = recipe.familyScore * 2
    if (recipe.season === 'Toute l’année') score += 3
    if (recipe.leftoverFriendly) score += 1
    if (usedIds.has(recipe.id)) score -= preferences.variety === 'Maximale' ? 30 : 14
    recent.forEach((previous, distance) => {
      if (previous.familyKey === recipe.familyKey) score -= Math.max(0, 24 - distance * 5)
      if (previous.category === recipe.category) score -= Math.max(0, 6 - distance * 2)
      if (previous.mainIngredient === recipe.mainIngredient) score -= Math.max(0, 8 - distance * 2)
    })
    score += random() * 8
    return { recipe, score: Math.max(0.1, score) }
  })
  const floor = Math.min(...scored.map(({ score }) => score))
  const weights = scored.map(({ recipe, score }) => ({ recipe, weight: score - floor + 1 }))
  const total = weights.reduce((sum, item) => sum + item.weight, 0)
  let cursor = random() * total
  for (const item of weights) {
    cursor -= item.weight
    if (cursor <= 0) return item.recipe
  }
  return weights[weights.length - 1].recipe
}

export function generateWeek(
  recipes: Recipe[],
  weekDays: Date[],
  preferences: UserPreferences,
  existing: WeeklyPlan | undefined,
  options: GenerationOptions,
): WeeklyPlan {
  const weekKey = getWeekKey(weekDays[0])
  const seed = options.seed ?? hashSeed(`${weekKey}:${Date.now()}`)
  const random = mulberry32(seed)
  const slots: WeeklyPlan['slots'] = { ...(existing?.slots ?? {}) }
  const dailySlots = getDailyMealSlots(preferences)
  const validFlexibleKeys = new Set(weekDays.flatMap((day) => dailySlots
    .filter(({ meal }) => meal === 'snack' || meal === 'dessert')
    .map(({ meal, occurrence }) => getSlotKey(day, meal, occurrence))))
  for (const key of Object.keys(slots)) {
    if (weekDays.some((day) => key.startsWith(format(day, 'yyyy-MM-dd'))) && parseFlexibleSlotKey(key) && !validFlexibleKeys.has(key)) delete slots[key]
  }
  const recipeMap = new Map(recipes.map((recipe) => [recipe.id, recipe]))
  const recent: Recipe[] = Object.entries(slots)
    .sort(([left], [right]) => right.localeCompare(left))
    .flatMap(([, slot]) => recipeMap.get(slot.recipeId) ?? [])
    .slice(0, 5)
  const usedIds = new Set(Object.values(slots).map((slot) => slot.recipeId))
  const availableCountries = [...new Set(recipes.map((recipe) => recipe.country))]
  const defaultCuisine: CuisineSelection = options.cuisine
    ?? (availableCountries.length === 1 ? availableCountries[0] : 'ALL')
  const mixedOffset = availableCountries.length ? Math.floor(random() * availableCountries.length) : 0

  for (const [dayIndex, day] of weekDays.entries()) {
    const dateKey = format(day, 'yyyy-MM-dd')
    const requestedCuisine = options.countryByDate?.[dateKey] ?? defaultCuisine
    // “Toutes les cuisines” deliberately rotates countries by day: a mixed plan is
    // genuinely varied while each individual day keeps a coherent culinary thread.
    const dayCountry: CountryCode | undefined = requestedCuisine === 'ALL'
      ? availableCountries[(mixedOffset + dayIndex) % availableCountries.length]
      : requestedCuisine
    const dayRecipes = dayCountry ? recipes.filter((recipe) => recipe.country === dayCountry) : recipes

    for (const { meal, occurrence } of dailySlots) {
      if (!options.meals.includes(meal)) continue
      const key = getSlotKey(day, meal, occurrence)
      const current = slots[key]
      if (current?.locked || (options.keepExisting && current)) {
        const kept = recipeMap.get(current.recipeId)
        if (kept) recent.unshift(kept)
        continue
      }
      if (current) delete slots[key]
      const candidates = dayRecipes.filter(
        (recipe) => recipe.mealTypes.includes(meal)
          && isRecipeRoleEligibleForMeal(recipe.role, meal)
          && recipeMatchesPreferences(recipe, preferences),
      )
      if (!candidates.length) continue
      const recipe = weightedPick(candidates, recent.slice(0, 3), usedIds, preferences, random)
      const planned: PlannedMeal = {
        recipeId: recipe.id,
        servings: preferences.householdSize,
        locked: false,
        country: recipe.country,
      }
      slots[key] = planned
      recent.unshift(recipe)
      usedIds.add(recipe.id)
    }
  }

  const countries = new Set(Object.values(slots).map((slot) => slot.country))
  const country: PlanCountry = countries.size > 1 ? 'MIXED' : countries.values().next().value ?? existing?.country ?? 'MIXED'
  return { weekKey, country, slots, generatedAt: new Date().toISOString() }
}

export function generatePlanRange(
  recipes: Recipe[],
  days: Date[],
  preferences: UserPreferences,
  existingPlans: Record<string, WeeklyPlan>,
  options: GenerationOptions,
): WeeklyPlan[] {
  const daysByWeek = new Map<string, Date[]>()
  for (const day of days) {
    const key = getWeekKey(day)
    daysByWeek.set(key, [...(daysByWeek.get(key) ?? []), day])
  }

  return [...daysByWeek.entries()].map(([weekKey, weekDays], index) => generateWeek(
    recipes,
    weekDays,
    preferences,
    existingPlans[weekKey],
    { ...options, ...(options.seed === undefined ? {} : { seed: options.seed + index }) },
  ))
}

export function summarizePlan(plan: WeeklyPlan, recipes: Recipe[]): string {
  const recipeMap = new Map(recipes.map((recipe) => [recipe.id, recipe]))
  return Object.entries(plan.slots)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([slot, meal]) => `${format(new Date(slot.slice(0, 10)), 'dd/MM')} · ${recipeMap.get(meal.recipeId)?.title ?? 'Recette inconnue'}`)
    .join('\n')
}
