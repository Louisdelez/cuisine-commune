import { addDays, format, getISOWeek, getISOWeekYear, startOfISOWeek } from 'date-fns'
import { fr } from 'date-fns/locale'
import type { MealType } from '../types'

export function getWeekKey(date: Date): string {
  return `${getISOWeekYear(date)}-W${String(getISOWeek(date)).padStart(2, '0')}`
}

export function getWeekDays(date: Date): Date[] {
  const start = startOfISOWeek(date)
  return Array.from({ length: 7 }, (_, index) => addDays(start, index))
}

export function getSlotKey(date: Date, meal: MealType | string, occurrence = 0): string {
  const suffix = meal === 'snack' || meal === 'dessert' ? `:${occurrence + 1}` : ''
  return `${format(date, 'yyyy-MM-dd')}:${meal}${suffix}`
}

export function formatWeekRange(date: Date): string {
  const days = getWeekDays(date)
  const first = days[0]
  const last = days[6]
  if (first.getMonth() === last.getMonth()) {
    return `${format(first, 'd')}–${format(last, 'd MMMM yyyy', { locale: fr })}`
  }
  return `${format(first, 'd MMM', { locale: fr })} – ${format(last, 'd MMM yyyy', { locale: fr })}`
}
