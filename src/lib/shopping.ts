import {
  endOfDay,
  endOfISOWeek,
  endOfMonth,
  format,
  isValid,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfISOWeek,
  startOfMonth,
} from 'date-fns'
import { fr } from 'date-fns/locale'
import type { CountryCode, PublicUser, Recipe, ShoppingPeriod } from '../types'
import { formatWeekRange, getWeekKey } from './date'
import { normalizeText } from './text'

export interface ShoppingScope {
  period: ShoppingPeriod
  key: string
  start: Date
  end: Date
  label: string
}

export interface ShoppingListItem {
  id: string
  item: string
  quantity: number | null
  unit?: string
  notes: string[]
  recipeIds: string[]
}

export interface ShoppingListResult {
  scope: ShoppingScope
  mealCount: number
  countries: CountryCode[]
  items: ShoppingListItem[]
}

interface MutableShoppingListItem extends ShoppingListItem {
  noteKeys: Set<string>
  recipeIdSet: Set<string>
}

const numberFormatter = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 2,
})

const itemAliases: Record<string, string> = {
  carotte: 'carotte',
  carottes: 'carotte',
  cebette: 'cébette',
  cebettes: 'cébette',
  oignon: 'oignon',
  oignons: 'oignon',
}

function normalizeKeyPart(value: string): string {
  return normalizeText(value).replace(/œ/g, 'oe').replace(/\s+/g, ' ')
}

/**
 * Unités ramenées à une seule forme avant d’additionner : masse en grammes,
 * volume en millilitres, unités de compte au pluriel. « 2 gousses » et
 * « 1 gousse », ou « 500 g » et « 1 kg », donnent ainsi une seule ligne.
 */
const unitConversions: Record<string, { unit: string; factor: number }> = {
  g: { unit: 'g', factor: 1 }, gramme: { unit: 'g', factor: 1 }, grammes: { unit: 'g', factor: 1 },
  kg: { unit: 'g', factor: 1000 }, kilo: { unit: 'g', factor: 1000 }, kilos: { unit: 'g', factor: 1000 },
  kilogramme: { unit: 'g', factor: 1000 }, kilogrammes: { unit: 'g', factor: 1000 },
  ml: { unit: 'ml', factor: 1 }, millilitre: { unit: 'ml', factor: 1 }, millilitres: { unit: 'ml', factor: 1 },
  cl: { unit: 'ml', factor: 10 }, centilitre: { unit: 'ml', factor: 10 }, centilitres: { unit: 'ml', factor: 10 },
  dl: { unit: 'ml', factor: 100 }, decilitre: { unit: 'ml', factor: 100 }, decilitres: { unit: 'ml', factor: 100 },
  l: { unit: 'ml', factor: 1000 }, litre: { unit: 'ml', factor: 1000 }, litres: { unit: 'ml', factor: 1000 },
}

/** Unités de compte : forme du pluriel (clé) et du singulier (affichage d’une seule unité). */
const countUnits: Record<string, string> = {
  pièces: 'pièce', feuilles: 'feuille', gousses: 'gousse', pincées: 'pincée', tranches: 'tranche',
  branches: 'branche', brins: 'brin', sachets: 'sachet', tiges: 'tige', bâtons: 'bâton', pots: 'pot',
  gouttes: 'goutte', bottes: 'botte', portions: 'portion', rouleaux: 'rouleau', paquets: 'paquet',
  tours: 'tour', barquettes: 'barquette', doses: 'dose', bouquets: 'bouquet',
}
const countUnitByKey = new Map<string, string>(Object.entries(countUnits).flatMap(([plural, singular]) => [
  [normalizeKeyPart(plural), plural],
  [normalizeKeyPart(singular), plural],
]))

function resolveUnit(unit?: string): { unit?: string; factor: number } {
  const normalized = normalizeKeyPart(unit ?? '')
  if (!normalized) return { factor: 1 }
  const conversion = unitConversions[normalized]
  if (conversion) return conversion
  const counted = countUnitByKey.get(normalized)
  if (counted) return { unit: counted, factor: 1 }
  return { unit: unit?.trim().toLowerCase() || normalized, factor: 1 }
}

function canonicalizeUnit(unit?: string): string | undefined {
  return resolveUnit(unit).unit
}

function canonicalizeItem(item: string): { key: string; label: string } {
  const normalized = normalizeKeyPart(item)
  const alias = itemAliases[normalized]
  return { key: normalizeKeyPart(alias ?? normalized), label: alias ?? item.trim() }
}

export function getShoppingItemId(item: string, unit?: string): string {
  return `${canonicalizeItem(item).key}::${normalizeKeyPart(canonicalizeUnit(unit) ?? 'sans-unite')}`
}

export function getShoppingScope(period: ShoppingPeriod, anchor: Date): ShoppingScope {
  if (period === 'day') {
    const start = startOfDay(anchor)
    return {
      period,
      key: `day:${format(start, 'yyyy-MM-dd')}`,
      start,
      end: endOfDay(anchor),
      label: format(anchor, 'EEEE d MMMM yyyy', { locale: fr }),
    }
  }

  if (period === 'week') {
    return {
      period,
      key: `week:${getWeekKey(anchor)}`,
      start: startOfISOWeek(anchor),
      end: endOfISOWeek(anchor),
      label: formatWeekRange(anchor),
    }
  }

  const start = startOfMonth(anchor)
  return {
    period,
    key: `month:${format(start, 'yyyy-MM')}`,
    start,
    end: endOfMonth(anchor),
    label: format(anchor, 'MMMM yyyy', { locale: fr }),
  }
}

function getSlotDate(slotKey: string): Date | null {
  const separator = slotKey.indexOf(':')
  if (separator < 0) return null
  const date = parseISO(slotKey.slice(0, separator))
  return isValid(date) ? date : null
}

export function aggregateShoppingList(
  plans: PublicUser['plans'],
  recipes: Recipe[],
  scope: ShoppingScope,
): ShoppingListResult {
  const recipeMap = new Map(recipes.map((recipe) => [recipe.id, recipe]))
  const aggregated = new Map<string, MutableShoppingListItem>()
  const seenSlots = new Set<string>()
  const countries = new Set<CountryCode>()
  let mealCount = 0

  for (const plan of Object.values(plans)) {
    for (const [slotKey, plannedMeal] of Object.entries(plan.slots)) {
      const slotDate = getSlotDate(slotKey)
      if (!slotDate || !isWithinInterval(slotDate, { start: scope.start, end: scope.end })) continue

      const recipe = recipeMap.get(plannedMeal.recipeId)
      if (!recipe
        || recipe.country !== plannedMeal.country
        || recipe.servings <= 0
        || !Number.isFinite(plannedMeal.servings)
        || plannedMeal.servings <= 0) continue

      // A legacy migration can temporarily leave the same logical slot in two
      // plan records. The plan-level country is intentionally absent from this
      // fingerprint: mixed weeks are authoritative at PlannedMeal.country.
      // A genuinely different meal in the same legacy slot is kept instead of
      // being silently discarded.
      const slotFingerprint = [
        slotKey,
        plannedMeal.country,
        plannedMeal.recipeId,
        plannedMeal.servings,
      ].join('::')
      if (seenSlots.has(slotFingerprint)) continue

      seenSlots.add(slotFingerprint)
      countries.add(plannedMeal.country)
      mealCount += 1
      const ratio = plannedMeal.servings / recipe.servings

      for (const ingredient of recipe.ingredients) {
        const item = ingredient.item.trim()
        if (!item) continue

        const canonicalItem = canonicalizeItem(item)
        const { unit, factor } = resolveUnit(ingredient.unit)
        const id = getShoppingItemId(canonicalItem.key, unit)
        let target = aggregated.get(id)
        if (!target) {
          target = {
            id,
            item: canonicalItem.label,
            quantity: null,
            ...(unit ? { unit } : {}),
            notes: [],
            recipeIds: [],
            noteKeys: new Set<string>(),
            recipeIdSet: new Set<string>(),
          }
          aggregated.set(id, target)
        }

        if (ingredient.quantity !== null && Number.isFinite(ingredient.quantity)) {
          target.quantity = (target.quantity ?? 0) + ingredient.quantity * factor * ratio
        }

        const note = ingredient.note?.trim()
        const noteKey = normalizeKeyPart(note ?? '')
        if (note && noteKey && !target.noteKeys.has(noteKey)) {
          target.noteKeys.add(noteKey)
          target.notes.push(note)
        }

        if (!target.recipeIdSet.has(recipe.id)) {
          target.recipeIdSet.add(recipe.id)
          target.recipeIds.push(recipe.id)
        }
      }
    }
  }

  const items = [...aggregated.values()]
    .map(({ noteKeys: _noteKeys, recipeIdSet: _recipeIdSet, ...item }) => item)
    .sort((left, right) => left.item.localeCompare(right.item, 'fr', { sensitivity: 'base' }))

  return { scope, mealCount, countries: [...countries], items }
}

export function formatShoppingQuantity(quantity: number | null, unit?: string): string {
  if (quantity === null || !Number.isFinite(quantity)) return ''

  const canonicalUnit = canonicalizeUnit(unit)
  let displayQuantity = quantity
  let displayUnit = canonicalUnit

  if (canonicalUnit === 'g' && Math.abs(quantity) >= 1000) {
    displayQuantity = quantity / 1000
    displayUnit = 'kg'
  } else if (canonicalUnit === 'ml' && Math.abs(quantity) >= 1000) {
    displayQuantity = quantity / 1000
    displayUnit = 'l'
  } else if (canonicalUnit && countUnits[canonicalUnit] && Math.abs(quantity) <= 1) {
    displayUnit = countUnits[canonicalUnit]
  }

  return `${numberFormatter.format(displayQuantity)}${displayUnit ? ` ${displayUnit}` : ''}`
}
