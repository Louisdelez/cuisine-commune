import type { MealType, UserPreferences } from '../types'
import { mealLabels } from '../types'

export type FlexibleMealType = 'snack' | 'dessert'

export interface MealSlotDescriptor {
  key: string
  meal: MealType
  occurrence: number
  label: string
  time: string
  period: string
}

export const mealOrder: readonly MealType[] = ['breakfast', 'lunch', 'snack', 'dinner', 'dessert']

export function clampExtraMealCount(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(3, Math.round(value)))
}

export function getConfiguredMealCount(preferences: UserPreferences, meal: MealType): number {
  if (meal === 'snack') return clampExtraMealCount(preferences.snacksPerDay)
  if (meal === 'dessert') return clampExtraMealCount(preferences.dessertsPerDay)
  return 1
}

function getSlotTime(meal: MealType, occurrence: number): string {
  if (meal === 'breakfast') return '7:30'
  if (meal === 'lunch') return '12:30'
  if (meal === 'snack') return `${16 + occurrence}:00`
  if (meal === 'dinner') return '19:30'
  return `${21 + occurrence}:00`
}

function getSlotPeriod(meal: MealType): string {
  if (meal === 'breakfast') return 'Matin'
  if (meal === 'lunch') return 'Milieu de journée'
  if (meal === 'snack') return 'Après-midi'
  if (meal === 'dinner') return 'Fin de journée'
  return 'Après le repas'
}

export function getDailyMealSlots(preferences: UserPreferences): MealSlotDescriptor[] {
  return mealOrder.flatMap((meal) => {
    const count = getConfiguredMealCount(preferences, meal)
    return Array.from({ length: count }, (_, occurrence) => ({
      key: `${meal}-${occurrence}`,
      meal,
      occurrence,
      label: count > 1 && (meal === 'snack' || meal === 'dessert')
        ? `${mealLabels[meal]} ${occurrence + 1}`
        : mealLabels[meal],
      time: getSlotTime(meal, occurrence),
      period: getSlotPeriod(meal),
    }))
  })
}

export function isRecipeRoleEligibleForMeal(role: string, meal: MealType): boolean {
  if (meal === 'snack') return role === 'Goûter'
  if (meal === 'dessert') return role === 'Dessert'
  return role === 'Repas complet' || role === 'Plat principal' || role === 'Soupe'
}

export function parseFlexibleSlotKey(slotKey: string): { meal: FlexibleMealType; occurrence: number } | null {
  const match = slotKey.match(/^\d{4}-\d{2}-\d{2}:(snack|dessert):(\d+)$/)
  if (!match) return null
  return { meal: match[1] as FlexibleMealType, occurrence: Number(match[2]) - 1 }
}
