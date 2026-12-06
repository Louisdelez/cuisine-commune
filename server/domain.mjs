import { pbkdf2 as pbkdf2Callback, randomBytes, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const pbkdf2 = promisify(pbkdf2Callback)

export const PASSWORD_ITERATIONS = 600_000
export const SESSION_COOKIE = '__Host-cuisine_session'
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1_000
export const STORY_TTL_MS = 24 * 60 * 60 * 1_000
export const MAX_SNAPSHOT_BYTES = 3 * 1024 * 1024

const COUNTRIES = new Set(['JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP'])
const BUDGETS = new Set(['Tous', 'Petit', 'Moyen', 'Généreux'])
const DIETS = new Set(['Tous', 'Végétarien', 'Végétalien', 'Pescétarien'])
const VARIETIES = new Set(['Douce', 'Équilibrée', 'Maximale'])
const MAX_TIMES = new Set([20, 30, 45, 60, 90])
export const RECIPE_ID = /^(?:jp|th|cn|kr|dz|it|in|br|ru|il|fr|ch|de|gr|pt|se|no|be|es|ua|gb|ma|us|ca|au|vn|mx|bo|np)-[\p{Ll}\d]+(?:-[\p{Ll}\d]+)*$/u
const WEEK_KEY = /^\d{4}-W(?:0[1-9]|[1-4]\d|5[0-3])$/
const SLOT_KEY = /^\d{4}-\d{2}-\d{2}:(?:breakfast|lunch|snack(?::[1-3])?|dinner|dessert(?::[1-3])?)(?::imported:(?:JP|TH|CN|KR|DZ|IT|IN|BR|RU|IL|FR|CH|DE|GR|PT|SE|NO|BE|ES|UA|GB|MA|US|CA|AU|VN|MX|BO|NP)(?::\d+)?)?$/

export class HttpError extends Error {
  constructor(status, message, headers = {}, code = undefined) {
    super(message)
    this.status = status
    this.headers = headers
    this.code = code
  }
}

export function cleanText(value, max, field, { required = false, multiline = false } = {}) {
  if (value === undefined || value === null) {
    if (required) throw new HttpError(400, `${field} est requis.`)
    return ''
  }
  if (typeof value !== 'string') throw new HttpError(400, `${field} est invalide.`)
  const normalized = value.replace(multiline ? /\r\n?/g : /[\r\n\u2028\u2029]+/g, multiline ? '\n' : ' ').trim()
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(normalized) || normalized.length > max) {
    throw new HttpError(400, `${field} est invalide.`)
  }
  if (required && !normalized) throw new HttpError(400, `${field} est requis.`)
  return normalized
}

export function normalizeEmail(value) {
  const email = cleanText(value, 254, 'Adresse e-mail', { required: true }).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Cette adresse e-mail semble incomplète.')
  return email
}

export function validatePassword(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 1_024 || /\0/.test(value)) {
    throw new HttpError(400, 'Le mot de passe doit contenir entre 8 et 1 024 caractères.')
  }
  return value
}

export async function hashPassword(password) {
  const salt = randomBytes(16)
  const digest = await pbkdf2(validatePassword(password), salt, PASSWORD_ITERATIONS, 32, 'sha256')
  return `pbkdf2-sha256$${PASSWORD_ITERATIONS}$${salt.toString('base64url')}$${digest.toString('base64url')}`
}

export async function verifyPassword(password, encoded) {
  if (typeof password !== 'string' || typeof encoded !== 'string') return false
  const [algorithm, iterationsValue, saltValue, digestValue, ...rest] = encoded.split('$')
  const iterations = Number(iterationsValue)
  if (rest.length || algorithm !== 'pbkdf2-sha256' || iterations !== PASSWORD_ITERATIONS
    || !/^[A-Za-z0-9_-]{22}$/.test(saltValue ?? '') || !/^[A-Za-z0-9_-]{43}$/.test(digestValue ?? '')) return false
  try {
    const salt = Buffer.from(saltValue, 'base64url')
    const expected = Buffer.from(digestValue, 'base64url')
    const actual = await pbkdf2(password, salt, iterations, expected.length, 'sha256')
    return actual.length === expected.length && timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}

export function defaultSnapshot(user) {
  const preferences = {
    householdSize: 2,
    snacksPerDay: 1,
    dessertsPerDay: 1,
    maxMinutes: 45,
    budget: 'Tous',
    diet: 'Tous',
    excludedAllergens: [],
    excludedIngredients: [],
    variety: 'Équilibrée',
  }
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: new Date(user.createdAt).toISOString(),
    activeCountry: 'JP',
    preferences,
    mealCountsByCountry: Object.fromEntries([...COUNTRIES].map((country) => [country, { snacksPerDay: 1, dessertsPerDay: 1 }])),
    favorites: [],
    plans: {},
    recentlyViewed: [],
    shoppingChecks: {},
    recipeNotes: {},
  }
}

function record(value, field) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, `${field} est invalide.`)
  return value
}

function boundedStringList(value, field, maximum = 8_000, maxLength = 300) {
  if (!Array.isArray(value) || value.length > maximum) throw new HttpError(400, `${field} est invalide.`)
  const result = []
  const seen = new Set()
  for (const item of value) {
    const normalized = cleanText(item, maxLength, field, { required: true })
    if (!seen.has(normalized)) {
      seen.add(normalized)
      result.push(normalized)
    }
  }
  return result
}

function recipeIdList(value, field, maximum = 8_000) {
  const ids = boundedStringList(value, field, maximum, 300)
  if (ids.some((id) => !RECIPE_ID.test(id))) throw new HttpError(400, `${field} contient une recette invalide.`)
  return ids
}

function normalizePreferences(value) {
  const candidate = record(value, 'Préférences')
  const householdSize = candidate.householdSize
  const snacksPerDay = candidate.snacksPerDay
  const dessertsPerDay = candidate.dessertsPerDay
  if (!Number.isInteger(householdSize) || householdSize < 1 || householdSize > 8
    || !Number.isInteger(snacksPerDay) || snacksPerDay < 0 || snacksPerDay > 3
    || !Number.isInteger(dessertsPerDay) || dessertsPerDay < 0 || dessertsPerDay > 3
    || !MAX_TIMES.has(candidate.maxMinutes) || !BUDGETS.has(candidate.budget)
    || !DIETS.has(candidate.diet) || !VARIETIES.has(candidate.variety)) {
    throw new HttpError(400, 'Préférences invalides.')
  }
  return {
    householdSize,
    snacksPerDay,
    dessertsPerDay,
    maxMinutes: candidate.maxMinutes,
    budget: candidate.budget,
    diet: candidate.diet,
    excludedAllergens: boundedStringList(candidate.excludedAllergens, 'Allergènes exclus', 100, 120),
    excludedIngredients: boundedStringList(candidate.excludedIngredients, 'Ingrédients exclus', 100, 120),
    variety: candidate.variety,
  }
}

// Un pays absent (appareil pas encore à jour quand un pays est ajouté) est complété avec les
// goûters et desserts des préférences, comme le fait l’application : l’envoi n’est plus refusé.
function normalizeMealCounts(value, preferences) {
  const candidate = record(value, 'Quantités par pays')
  const output = {}
  for (const country of COUNTRIES) {
    if (candidate[country] === undefined) {
      output[country] = { snacksPerDay: preferences.snacksPerDay, dessertsPerDay: preferences.dessertsPerDay }
      continue
    }
    const count = record(candidate[country], `Quantités ${country}`)
    if (!Number.isInteger(count.snacksPerDay) || count.snacksPerDay < 0 || count.snacksPerDay > 3
      || !Number.isInteger(count.dessertsPerDay) || count.dessertsPerDay < 0 || count.dessertsPerDay > 3) {
      throw new HttpError(400, `Quantités ${country} invalides.`)
    }
    output[country] = { snacksPerDay: count.snacksPerDay, dessertsPerDay: count.dessertsPerDay }
  }
  return output
}

function normalizePlans(value) {
  const candidate = record(value, 'Planning')
  const entries = Object.entries(candidate)
  if (entries.length > 520) throw new HttpError(400, 'Le planning est trop volumineux.')
  const output = {}
  for (const [key, raw] of entries) {
    if (!WEEK_KEY.test(key)) throw new HttpError(400, 'Une semaine du planning est invalide.')
    const plan = record(raw, 'Semaine du planning')
    const slots = record(plan.slots, 'Créneaux du planning')
    if (Object.keys(slots).length > 155) throw new HttpError(400, 'Une semaine contient trop de créneaux.')
    const normalizedSlots = {}
    for (const [slotKey, rawMeal] of Object.entries(slots)) {
      if (!SLOT_KEY.test(slotKey)) throw new HttpError(400, 'Un créneau du planning est invalide.')
      const meal = record(rawMeal, 'Repas planifié')
      const recipeId = cleanText(meal.recipeId, 300, 'Recette planifiée', { required: true })
      if (!RECIPE_ID.test(recipeId) || !COUNTRIES.has(meal.country)
        || typeof meal.locked !== 'boolean' || !Number.isFinite(meal.servings)
        || meal.servings <= 0 || meal.servings > 100) throw new HttpError(400, 'Un repas planifié est invalide.')
      normalizedSlots[slotKey] = { recipeId, servings: meal.servings, locked: meal.locked, country: meal.country }
    }
    const countries = new Set(Object.values(normalizedSlots).map((meal) => meal.country))
    const derivedCountry = countries.size > 1 ? 'MIXED' : [...countries][0] ?? (COUNTRIES.has(plan.country) ? plan.country : 'JP')
    let generatedAt
    if (plan.generatedAt !== undefined) {
      if (typeof plan.generatedAt !== 'string' || !Number.isFinite(Date.parse(plan.generatedAt))) {
        throw new HttpError(400, 'La date de génération du planning est invalide.')
      }
      generatedAt = new Date(plan.generatedAt).toISOString()
    }
    output[key] = {
      weekKey: key,
      country: derivedCountry,
      slots: normalizedSlots,
      ...(generatedAt ? { generatedAt } : {}),
    }
  }
  return output
}

function normalizeChecks(value) {
  const candidate = record(value, 'Cases de courses')
  const entries = Object.entries(candidate)
  if (entries.length > 2_000) throw new HttpError(400, 'Les cases de courses sont trop volumineuses.')
  return Object.fromEntries(entries.map(([key, ids]) => [
    cleanText(key, 160, 'Période de courses', { required: true }),
    boundedStringList(ids, 'Cases de courses', 2_000, 300),
  ]))
}

function normalizeNotes(value) {
  const candidate = record(value, 'Notes de recettes')
  const entries = Object.entries(candidate)
  if (entries.length > 8_000) throw new HttpError(400, 'Il y a trop de notes de recettes.')
  const output = {}
  for (const [recipeId, note] of entries) {
    const id = cleanText(recipeId, 300, 'Recette de la note', { required: true })
    const text = cleanText(note, 5_000, 'Note de recette', { required: true, multiline: true })
    if (!RECIPE_ID.test(id)) throw new HttpError(400, 'Une note référence une recette invalide.')
    output[id] = text
  }
  return output
}

export function normalizeSnapshot(value, user) {
  const candidate = record(value, 'Données synchronisées')
  const serializedBytes = Buffer.byteLength(JSON.stringify(candidate))
  if (serializedBytes > MAX_SNAPSHOT_BYTES) throw new HttpError(413, 'Les données synchronisées sont trop volumineuses.')
  if (!COUNTRIES.has(candidate.activeCountry)) throw new HttpError(400, 'Le pays actif est invalide.')
  const preferences = normalizePreferences(candidate.preferences)
  const snapshot = {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: new Date(user.createdAt).toISOString(),
    activeCountry: candidate.activeCountry,
    preferences,
    mealCountsByCountry: normalizeMealCounts(candidate.mealCountsByCountry, preferences),
    favorites: recipeIdList(candidate.favorites, 'Favoris'),
    plans: normalizePlans(candidate.plans),
    recentlyViewed: recipeIdList(candidate.recentlyViewed, 'Historique récent'),
    shoppingChecks: normalizeChecks(candidate.shoppingChecks),
    recipeNotes: normalizeNotes(candidate.recipeNotes),
  }
  if (Buffer.byteLength(JSON.stringify(snapshot)) > MAX_SNAPSHOT_BYTES) throw new HttpError(413, 'Les données synchronisées sont trop volumineuses.')
  return snapshot
}

export function parseCookies(header) {
  const result = new Map()
  for (const part of String(header ?? '').split(';')) {
    const separator = part.indexOf('=')
    if (separator <= 0) continue
    const key = part.slice(0, separator).trim()
    const value = part.slice(separator + 1).trim()
    if (key && !result.has(key)) result.set(key, value)
  }
  return result
}

export function sessionCookie(token, maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1_000)) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAgeSeconds}`
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`
}
