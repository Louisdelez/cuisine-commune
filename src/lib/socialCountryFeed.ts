import { countries, countryCodes } from '../data/countries'
import type { CountryCode, Recipe } from '../types'
import { getRecipePhotoPath, isRecipeImagePending, RECIPE_IMAGE_PLACEHOLDER } from './recipePhotos'

/**
 * Comptes officiels par pays et contenus automatiques du Social.
 *
 * Tout est calculé de façon déterministe à partir du catalogue et de la date
 * locale : aucune tâche planifiée ni ligne en base. Chaque compte publie
 * chaque matin à 6 h 30 une story (le petit-déjeuner du jour) et l’ensemble
 * des recettes du pays forme ses publications, tournantes d’un jour à l’autre.
 *
 * Seuls les pays dont toutes les recettes ont leur image (photo ou illustration)
 * publient dans le fil et les stories : un pays encore gris n’y entre qu’une fois
 * complet (décision du 6 décembre 2026). Ses recettes restent partout ailleurs.
 */

/** Heure locale de publication des stories automatiques, un peu avant le petit-déjeuner. */
export const AUTO_STORY_HOUR = 6
export const AUTO_STORY_MINUTE = 30
const DAY_MS = 24 * 60 * 60 * 1_000

export interface CountryAccount {
  id: string
  country: CountryCode
  handle: string
  displayName: string
  avatarUrl: string
}

export interface AutoStory {
  id: string
  account: CountryAccount
  recipe: Recipe
  imageUrl: string
  createdAt: string
  expiresAt: string
}

export interface AutoPost {
  id: string
  account: CountryAccount
  recipe: Recipe
  imageUrl: string
  createdAt: string
}

const handleSlug = (value: string) => value
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')

export const countryAccounts: Record<CountryCode, CountryAccount> = Object.fromEntries(countryCodes.map((code) => [code, {
  id: `country-${code.toLowerCase()}`,
  country: code,
  handle: `cuisine.${handleSlug(countries[code].name)}`,
  displayName: `Cuisine ${countries[code].adjective}`,
  avatarUrl: `/flags/${code.toLowerCase()}.svg`,
}])) as Record<CountryCode, CountryAccount>

export function recipeImageUrl(recipe: Recipe, size: 160 | 480 | 960 = 480): string {
  return getRecipePhotoPath(recipe.id, size) ?? RECIPE_IMAGE_PLACEHOLDER
}

/** Début (6 h 30 locale) de la « journée » de stories qui contient `now`. */
export function storyDayStart(now: number): Date {
  const start = new Date(now)
  start.setHours(AUTO_STORY_HOUR, AUTO_STORY_MINUTE, 0, 0)
  if (start.getTime() > now) start.setDate(start.getDate() - 1)
  return start
}

/** Numéro de jour stable (jours écoulés depuis 1970 selon la date locale). */
export function localDayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS)
}

function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

interface CountryIndex {
  all: Map<CountryCode, Recipe[]>
  breakfast: Map<CountryCode, Recipe[]>
}

const indexCache = new WeakMap<readonly Recipe[], CountryIndex>()

function indexRecipes(recipes: readonly Recipe[]): CountryIndex {
  const cached = indexCache.get(recipes)
  if (cached) return cached
  const all = new Map<CountryCode, Recipe[]>()
  const breakfast = new Map<CountryCode, Recipe[]>()
  const incomplete = new Set<CountryCode>()
  for (const recipe of recipes) {
    if (isRecipeImagePending(recipe.id)) incomplete.add(recipe.country)
  }
  for (const recipe of recipes) {
    if (incomplete.has(recipe.country)) continue
    if (!all.has(recipe.country)) all.set(recipe.country, [])
    all.get(recipe.country)!.push(recipe)
    if (recipe.mealTypes.includes('breakfast')) {
      if (!breakfast.has(recipe.country)) breakfast.set(recipe.country, [])
      breakfast.get(recipe.country)!.push(recipe)
    }
  }
  const index = { all, breakfast }
  indexCache.set(recipes, index)
  return index
}

/** Pas premier avec 200 et 800 : chaque jour change de plat sans répétition avant un cycle complet. */
const BREAKFAST_STEP = 37
const POST_STEP = 7

/** Story automatique du jour de chaque pays (petit-déjeuner), visible 24 h à partir de 6 h 30. */
export function getAutoStories(recipes: readonly Recipe[], now = Date.now()): AutoStory[] {
  const { breakfast } = indexRecipes(recipes)
  const start = storyDayStart(now)
  const day = localDayNumber(start)
  return countryCodes.flatMap((code, countryIndex) => {
    const candidates = breakfast.get(code)
    if (!candidates?.length) return []
    const recipe = candidates[(day * BREAKFAST_STEP + countryIndex * 11) % candidates.length]
    return [{
      id: `auto-story-${code.toLowerCase()}-${dayKey(start)}`,
      account: countryAccounts[code],
      recipe,
      imageUrl: recipeImageUrl(recipe, 960),
      createdAt: start.toISOString(),
      expiresAt: new Date(start.getTime() + DAY_MS).toISOString(),
    }]
  })
}

/** Pays qui publient dans le fil et les stories : ceux dont toutes les recettes ont leur image. */
export function getPublishingCountries(recipes: readonly Recipe[]): CountryCode[] {
  const { all } = indexRecipes(recipes)
  return countryCodes.filter((code) => all.get(code)?.length)
}

/** Nombre total de publications automatiques (toutes les recettes des pays qui publient). */
export function getAutoPostCount(recipes: readonly Recipe[]): number {
  return [...indexRecipes(recipes).all.values()].reduce((total, list) => total + list.length, 0)
}

/**
 * Publications automatiques `offset` à `offset + limit` du fil. Les pays alternent
 * et chaque pays parcourt toutes ses recettes ; l’ordre change chaque jour à 6 h 30.
 */
export function getAutoPosts(recipes: readonly Recipe[], offset: number, limit: number, now = Date.now()): AutoPost[] {
  const { all } = indexRecipes(recipes)
  const codes = countryCodes.filter((code) => all.get(code)?.length)
  if (!codes.length) return []
  const start = storyDayStart(now)
  const day = localDayNumber(start)
  const total = getAutoPostCount(recipes)
  const posts: AutoPost[] = []
  for (let index = Math.max(0, offset); index < Math.min(total, offset + limit); index += 1) {
    const rotated = (index + day) % codes.length
    const code = codes[rotated]
    const list = all.get(code)!
    const round = Math.floor(index / codes.length)
    const recipe = list[(round * POST_STEP + day * 13 + rotated * 101) % list.length]
    posts.push({
      id: `auto-post-${dayKey(start)}-${index}`,
      account: countryAccounts[code],
      recipe,
      imageUrl: recipeImageUrl(recipe, 960),
      // Publications espacées de 20 minutes, la plus récente à l’heure des stories.
      createdAt: new Date(start.getTime() - index * 20 * 60 * 1_000).toISOString(),
    })
  }
  return posts
}

const relativeFormatter = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' })

/** « il y a 3 heures », « hier »… pour les en-têtes du fil et des stories. */
export function formatRelativeTime(iso: string, now = Date.now()): string {
  const elapsed = Date.parse(iso) - now
  const minutes = Math.round(elapsed / 60_000)
  if (Math.abs(minutes) < 1) return 'à l’instant'
  if (Math.abs(minutes) < 60) return relativeFormatter.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return relativeFormatter.format(hours, 'hour')
  const days = Math.round(hours / 24)
  if (Math.abs(days) < 7) return relativeFormatter.format(days, 'day')
  const weeks = Math.round(days / 7)
  if (Math.abs(weeks) < 5) return relativeFormatter.format(weeks, 'week')
  return relativeFormatter.format(Math.round(days / 30), 'month')
}
