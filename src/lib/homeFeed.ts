import { addDays, format, isSameDay } from 'date-fns'
import { getSlotKey, getWeekDays, getWeekKey } from './date'
import { getDailyMealSlots, type MealSlotDescriptor } from './mealSlots'
import { recipeMatchesPreferences } from './planner'
import type { CountryCode, PlannedMeal, PublicUser, Recipe, WeeklyPlan } from '../types'

export interface HomePlannedRecipe extends MealSlotDescriptor {
  date: Date
  slotKey: string
  planned: PlannedMeal
  recipe: Recipe
}

export interface HomeWeekDay {
  date: Date
  filled: number
  total: number
  countries: CountryCode[]
}

export interface HomeFeed {
  nextMeal: HomePlannedRecipe | null
  upcomingMeals: HomePlannedRecipe[]
  weekDays: HomeWeekDay[]
  weekFilled: number
  weekTotal: number
  recommendations: Recipe[]
  recent: Recipe[]
  favorites: Recipe[]
}

function stableNoise(value: string): number {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0) / 4294967295
}

function mapRecipes(ids: string[], recipeMap: Map<string, Recipe>, limit: number): Recipe[] {
  const seen = new Set<string>()
  const mapped: Recipe[] = []
  for (const id of ids) {
    const recipe = recipeMap.get(id)
    if (!recipe || seen.has(recipe.id)) continue
    seen.add(recipe.id)
    mapped.push(recipe)
    if (mapped.length === limit) break
  }
  return mapped
}

function normalPlanForDate(plans: PublicUser['plans'], date: Date): WeeklyPlan | undefined {
  return plans[getWeekKey(date)]
}

function mealMinuteValue(slot: MealSlotDescriptor): number {
  const [hours, minutes] = slot.time.split(':').map(Number)
  return hours * 60 + minutes
}

export function getPlannedRecipesForDay(
  user: PublicUser,
  recipeMap: Map<string, Recipe>,
  date: Date,
): HomePlannedRecipe[] {
  const plan = normalPlanForDate(user.plans, date)
  if (!plan) return []

  return getDailyMealSlots(user.preferences).flatMap((slot) => {
    const slotKey = getSlotKey(date, slot.meal, slot.occurrence)
    const planned = plan.slots[slotKey]
    const recipe = planned && recipeMap.get(planned.recipeId)
    if (!planned || !recipe || recipe.country !== planned.country) return []
    return [{ ...slot, date, slotKey, planned, recipe }]
  })
}

export function getUpcomingPlannedRecipes(
  user: PublicUser,
  recipes: Recipe[],
  now: Date,
  days = 7,
): HomePlannedRecipe[] {
  const recipeMap = new Map(recipes.map((recipe) => [recipe.id, recipe]))
  const currentMinutes = now.getHours() * 60 + now.getMinutes()
  return Array.from({ length: days }, (_, index) => addDays(now, index))
    .flatMap((date) => getPlannedRecipesForDay(user, recipeMap, date))
    .filter((entry) => !isSameDay(entry.date, now) || mealMinuteValue(entry) >= currentMinutes)
    .sort((left, right) => left.date.getTime() - right.date.getTime() || mealMinuteValue(left) - mealMinuteValue(right))
}

function increment(map: Map<string, number>, key: string, amount: number): void {
  map.set(key, (map.get(key) ?? 0) + amount)
}

export function getHomeRecommendations(
  user: PublicUser,
  recipes: Recipe[],
  now: Date,
  limit = 8,
): Recipe[] {
  const recipeMap = new Map(recipes.map((recipe) => [recipe.id, recipe]))
  const favoriteIds = new Set(user.favorites)
  const recentIds = new Set(user.recentlyViewed)
  const countryAffinity = new Map<string, number>()
  const categoryAffinity = new Map<string, number>()
  const ingredientAffinity = new Map<string, number>()

  user.favorites.forEach((id) => {
    const recipe = recipeMap.get(id)
    if (!recipe) return
    increment(countryAffinity, recipe.country, 5)
    increment(categoryAffinity, recipe.category, 3.5)
    increment(ingredientAffinity, recipe.mainIngredient, 2.5)
  })
  user.recentlyViewed.slice(0, 30).forEach((id, index) => {
    const recipe = recipeMap.get(id)
    if (!recipe) return
    const weight = Math.max(0.5, 2.5 - index * 0.06)
    increment(countryAffinity, recipe.country, weight)
    increment(categoryAffinity, recipe.category, weight * 0.65)
    increment(ingredientAffinity, recipe.mainIngredient, weight * 0.45)
  })
  Object.values(user.plans).forEach((plan) => Object.values(plan.slots).forEach((slot) => {
    const recipe = recipeMap.get(slot.recipeId)
    if (!recipe || recipe.country !== slot.country) return
    increment(countryAffinity, recipe.country, 0.45)
    increment(categoryAffinity, recipe.category, 0.3)
  }))

  const daySeed = `${user.id}:${format(now, 'yyyy-MM-dd')}`
  const ranked = recipes
    .filter((recipe) => recipeMatchesPreferences(recipe, user.preferences))
    .map((recipe) => {
      let score = recipe.familyScore * 4
      score += countryAffinity.get(recipe.country) ?? 0
      score += categoryAffinity.get(recipe.category) ?? 0
      score += ingredientAffinity.get(recipe.mainIngredient) ?? 0
      if (favoriteIds.has(recipe.id)) score -= 2
      if (recentIds.has(recipe.id)) score -= 1
      if (recipe.leftoverFriendly) score += 0.6
      if (recipe.season === 'Toute l’année') score += 0.5
      score += stableNoise(`${daySeed}:${recipe.id}`) * 2.2
      return { recipe, score }
    })
    .sort((left, right) => right.score - left.score || left.recipe.id.localeCompare(right.recipe.id))

  const selected: Recipe[] = []
  const selectedIds = new Set<string>()
  const families = new Set<string>()
  const countryCounts = new Map<CountryCode, number>()

  const take = (maxPerCountry: number, uniqueFamily: boolean) => {
    for (const { recipe } of ranked) {
      if (selected.length >= limit) break
      if (selectedIds.has(recipe.id)) continue
      if (uniqueFamily && families.has(recipe.familyKey)) continue
      if ((countryCounts.get(recipe.country) ?? 0) >= maxPerCountry) continue
      selected.push(recipe)
      selectedIds.add(recipe.id)
      families.add(recipe.familyKey)
      countryCounts.set(recipe.country, (countryCounts.get(recipe.country) ?? 0) + 1)
    }
  }

  take(2, true)
  take(3, true)
  take(Number.POSITIVE_INFINITY, false)
  return selected
}

export function buildHomeFeed(user: PublicUser, recipes: Recipe[], now = new Date()): HomeFeed {
  const recipeMap = new Map(recipes.map((recipe) => [recipe.id, recipe]))
  const upcomingMeals = getUpcomingPlannedRecipes(user, recipes, now)
  const slots = getDailyMealSlots(user.preferences)
  const weekDays = getWeekDays(now).map((date) => {
    const planned = getPlannedRecipesForDay(user, recipeMap, date)
    return {
      date,
      filled: planned.length,
      total: slots.length,
      countries: [...new Set(planned.map((entry) => entry.recipe.country))],
    }
  })

  return {
    nextMeal: upcomingMeals[0] ?? null,
    upcomingMeals,
    weekDays,
    weekFilled: weekDays.reduce((sum, day) => sum + day.filled, 0),
    weekTotal: weekDays.reduce((sum, day) => sum + day.total, 0),
    recommendations: getHomeRecommendations(user, recipes, now),
    recent: mapRecipes(user.recentlyViewed, recipeMap, 8),
    favorites: mapRecipes([...user.favorites].reverse(), recipeMap, 8),
  }
}
