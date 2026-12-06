import { normalizeMealCountsByCountry, normalizePlans, normalizeShoppingChecks, isCountryCode } from './countryStorage'
import { normalizeRecipeNotes } from './recipeNotes'
import { normalizeProfileStringArray, normalizeUserPreferences } from './userPreferences'
import type { PublicUser } from '../types'

const ACCOUNT_CONTEXT_KEY = 'cuisine.account.context.v1'
const ACCOUNT_CACHE_KEY = 'cuisine.account.cache.v1'
const PENDING_LOGOUT_KEY = 'cuisine.account.pending-logout.v1'
const PENDING_DELETE_KEY = 'cuisine.account.pending-delete.v1'
const DELETED_LEGACY_EMAILS_KEY = 'cuisine.account.deleted-legacy-emails.v1'
const LEGACY_USERS_KEY = 'meshi.users.v1'
const LEGACY_SESSION_KEY = 'meshi.session.v1'
const OUTBOX_PREFIX = 'cuisine.sync.outbox.v1:'
export const ACCOUNT_SYNC_EVENT = 'cuisine:account-sync'
const UUID_PATTERN = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/

const syncedFields = [
  'activeCountry', 'preferences', 'mealCountsByCountry', 'favorites',
  'plans', 'recentlyViewed', 'shoppingChecks', 'recipeNotes',
] as const

interface AccountContext {
  userId: string
  revision: number
  csrfToken: string
  serverSnapshot: PublicUser
}

interface AccountResponse {
  user: PublicUser
  revision: number
  csrfToken?: string
  updatedAt?: string
  serverTime?: string
  imported?: boolean
  duplicate?: boolean
  conflict?: boolean
  completed?: boolean
  error?: string
}

type SyncedField = typeof syncedFields[number]

interface ValueChange {
  kind: 'value'
  path: string[]
  beforePresent: boolean
  before: unknown
  afterPresent: boolean
  after: unknown
}

interface SetChange {
  kind: 'set'
  path: string[]
  add: string[]
  remove: string[]
}

type ResourceChange = ValueChange | SetChange

interface SyncDelta { changes: ResourceChange[] }

interface OutboxEntry {
  mutationId: string
  createdAt: string
  delta: SyncDelta
}

interface PendingLogout {
  userId: string
  csrfToken: string
  requestedAt: string
}

interface PendingDelete {
  deletionId: string
  userId: string
  email: string
  csrfToken: string
  requestedAt: string
}

let accountGeneration = 0
let volatilePendingLogout: PendingLogout | null = null

export class AccountApiError extends Error {
  status: number
  payload?: AccountResponse

  constructor(message: string, status: number, payload?: AccountResponse) {
    super(message)
    this.status = status
    this.payload = payload
  }
}

function storage(): Storage | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null }
}

function sessionStorageTarget(): Storage | null {
  try { return typeof sessionStorage === 'undefined' ? null : sessionStorage } catch { return null }
}

function readJsonFrom<T>(target: Storage | null, key: string): T | null {
  try {
    const value = target?.getItem(key)
    return value ? JSON.parse(value) as T : null
  } catch { return null }
}

function readJson<T>(key: string): T | null {
  return readJsonFrom<T>(storage(), key)
}

function writeJson(key: string, value: unknown): void {
  storage()?.setItem(key, JSON.stringify(value))
}

function validRemoteUser(value: unknown): PublicUser | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const candidate = value as Partial<PublicUser>
  if (typeof candidate.id !== 'string' || !candidate.id || typeof candidate.name !== 'string' || !candidate.name.trim()
    || typeof candidate.email !== 'string' || !candidate.email || typeof candidate.createdAt !== 'string') return null
  const preferences = normalizeUserPreferences(candidate.preferences)
  return {
    id: candidate.id,
    name: candidate.name.trim(),
    email: candidate.email.trim().toLowerCase(),
    createdAt: candidate.createdAt,
    activeCountry: isCountryCode(candidate.activeCountry) ? candidate.activeCountry : 'JP',
    preferences,
    mealCountsByCountry: normalizeMealCountsByCountry(candidate.mealCountsByCountry, preferences),
    favorites: normalizeProfileStringArray(candidate.favorites),
    plans: normalizePlans(candidate.plans),
    recentlyViewed: normalizeProfileStringArray(candidate.recentlyViewed),
    shoppingChecks: normalizeShoppingChecks(candidate.shoppingChecks),
    recipeNotes: normalizeRecipeNotes(candidate.recipeNotes),
  }
}

function getContext(): AccountContext | null {
  const value = readJson<AccountContext>(ACCOUNT_CONTEXT_KEY)
  const user = validRemoteUser(value?.serverSnapshot)
  return value && user && value.userId === user.id && Number.isSafeInteger(value.revision) && value.revision >= 0
    && typeof value.csrfToken === 'string' && value.csrfToken.length >= 32
    ? { ...value, serverSnapshot: user }
    : null
}

function storeResponse(payload: AccountResponse, fallbackCsrf?: string, _updateLocal = true): PublicUser {
  const user = validRemoteUser(payload.user)
  if (!user || !Number.isSafeInteger(payload.revision) || payload.revision < 0) throw new Error('Réponse de compte invalide.')
  const csrfToken = payload.csrfToken ?? fallbackCsrf
  if (!csrfToken || csrfToken.length < 32) throw new Error('Session de compte invalide.')
  writeJson(ACCOUNT_CONTEXT_KEY, { userId: user.id, revision: payload.revision, csrfToken, serverSnapshot: user } satisfies AccountContext)
  storage()?.removeItem(ACCOUNT_CACHE_KEY)
  return user
}

function readPendingLogout(): PendingLogout | null {
  const value = readJson<Partial<PendingLogout>>(PENDING_LOGOUT_KEY)
    ?? readJsonFrom<Partial<PendingLogout>>(sessionStorageTarget(), PENDING_LOGOUT_KEY)
    ?? volatilePendingLogout
  return value && typeof value.userId === 'string' && value.userId
    && typeof value.csrfToken === 'string' && value.csrfToken.length >= 32
    && typeof value.requestedAt === 'string'
    ? value as PendingLogout
    : null
}

function persistPendingLogout(pending: PendingLogout): void {
  volatilePendingLogout = pending
  try {
    const target = storage()
    if (target) {
      target.setItem(PENDING_LOGOUT_KEY, JSON.stringify(pending))
      return
    }
  } catch {
    // sessionStorage keeps the logout durable across a reload in the current
    // tab when localStorage is full or temporarily unavailable.
  }
  try { sessionStorageTarget()?.setItem(PENDING_LOGOUT_KEY, JSON.stringify(pending)) } catch { /* in-memory fallback remains */ }
}

function clearPendingLogout(): void {
  try { storage()?.removeItem(PENDING_LOGOUT_KEY) } catch { /* fail closed if the persisted marker remains */ }
  try { sessionStorageTarget()?.removeItem(PENDING_LOGOUT_KEY) } catch { /* fail closed if the persisted marker remains */ }
  volatilePendingLogout = null
}

function readPendingDelete(): PendingDelete | null {
  const value = readJson<Partial<PendingDelete>>(PENDING_DELETE_KEY)
  return value && typeof value.deletionId === 'string' && UUID_PATTERN.test(value.deletionId)
    && typeof value.userId === 'string' && value.userId
    && typeof value.email === 'string' && value.email.includes('@')
    && typeof value.csrfToken === 'string' && value.csrfToken.length >= 32
    && typeof value.requestedAt === 'string'
    ? { ...value, email: value.email.trim().toLowerCase() } as PendingDelete
    : null
}

function clearPendingDelete(): void {
  storage()?.removeItem(PENDING_DELETE_KEY)
}

function deletedLegacyEmails(): string[] {
  const value = readJson<unknown>(DELETED_LEGACY_EMAILS_KEY)
  return Array.isArray(value)
    ? [...new Set(value.filter((email): email is string => typeof email === 'string' && email.includes('@'))
      .map((email) => email.trim().toLowerCase()))].slice(-100)
    : []
}

function purgeLegacyEmail(email: string): void {
  const targetStorage = storage()
  if (!targetStorage) return
  const normalized = email.trim().toLowerCase()
  const raw = readJson<unknown>(LEGACY_USERS_KEY)
  if (Array.isArray(raw)) {
    const removedIds = new Set(raw.flatMap((entry) => entry && typeof entry === 'object'
      && typeof (entry as { email?: unknown }).email === 'string'
      && (entry as { email: string }).email.trim().toLowerCase() === normalized
      && typeof (entry as { id?: unknown }).id === 'string'
      ? [(entry as { id: string }).id] : []))
    targetStorage.setItem(LEGACY_USERS_KEY, JSON.stringify(raw.filter((entry) => !(entry && typeof entry === 'object'
      && typeof (entry as { email?: unknown }).email === 'string'
      && (entry as { email: string }).email.trim().toLowerCase() === normalized))))
    if (removedIds.has(targetStorage.getItem(LEGACY_SESSION_KEY) ?? '')) targetStorage.removeItem(LEGACY_SESSION_KEY)
  }
}

function finalizeLocalDeletion(pending: PendingDelete): void {
  const targetStorage = storage()
  const blocked = [...deletedLegacyEmails().filter((email) => email !== pending.email), pending.email].slice(-100)
  targetStorage?.setItem(DELETED_LEGACY_EMAILS_KEY, JSON.stringify(blocked))
  purgeLegacyEmail(pending.email)
  targetStorage?.removeItem(outboxKey(pending.userId))
  targetStorage?.removeItem(ACCOUNT_CONTEXT_KEY)
  targetStorage?.removeItem(ACCOUNT_CACHE_KEY)
  targetStorage?.removeItem(LEGACY_SESSION_KEY)
  clearPendingDelete()
  clearPendingLogout()
  accountGeneration += 1
}

export function hasPendingAccountExit(): boolean {
  return Boolean(readPendingLogout() || readPendingDelete())
}

export function isLegacyMigrationBlocked(email: string): boolean {
  const normalized = email.trim().toLowerCase()
  return deletedLegacyEmails().includes(normalized) || readPendingDelete()?.email === normalized
}

export function allowNewAccountForEmail(email: string): void {
  const normalized = email.trim().toLowerCase()
  writeJson(DELETED_LEGACY_EMAILS_KEY, deletedLegacyEmails().filter((candidate) => candidate !== normalized))
}

async function apiRequest(pathname: string, init: RequestInit = {}): Promise<AccountResponse> {
  let response: Response
  try {
    response = await fetch(pathname, { credentials: 'same-origin', ...init })
  } catch {
    throw new AccountApiError('Serveur indisponible. Vos changements restent enregistrés hors ligne.', 0)
  }
  let payload: AccountResponse = {} as AccountResponse
  if (response.status !== 204) {
    try { payload = await response.json() as AccountResponse } catch {
      throw new AccountApiError('Réponse invalide du serveur.', response.status)
    }
  }
  if (!response.ok) throw new AccountApiError(payload.error || `Erreur du serveur (${response.status}).`, response.status, payload)
  return payload
}

export function getCachedRemoteUser(): PublicUser | null {
  if (hasPendingAccountExit()) return null
  const context = getContext()
  if (!context) return null
  let user = context.serverSnapshot
  for (const entry of readOutbox(context.userId)) user = applyDelta(user, entry.delta)
  return validRemoteUser(user)
}

export function clearRemoteAccountCache({ preserveOutbox = true } = {}): void {
  const context = getContext()
  try { storage()?.removeItem(ACCOUNT_CONTEXT_KEY) } catch { /* pending exit markers keep this cache hidden */ }
  try { storage()?.removeItem(ACCOUNT_CACHE_KEY) } catch { /* pending exit markers keep this cache hidden */ }
  if (!preserveOutbox && context) {
    try { storage()?.removeItem(outboxKey(context.userId)) } catch { /* stale outbox remains scoped to the old user */ }
  }
}

export async function registerRemote(
  name: string,
  email: string,
  password: string,
  intent: 'create' | 'legacy-migration',
): Promise<PublicUser> {
  const payload = await apiRequest('/api/auth/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, password, intent }),
  })
  clearPendingLogout()
  clearPendingDelete()
  accountGeneration += 1
  const user = storeResponse(payload)
  return user
}

export async function loginRemote(email: string, password: string): Promise<PublicUser> {
  const payload = await apiRequest('/api/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
  })
  clearPendingLogout()
  accountGeneration += 1
  const user = storeResponse(payload)
  return user
}

export async function restoreRemoteSession(): Promise<PublicUser | null> {
  const pendingDelete = readPendingDelete()
  if (pendingDelete) {
    try {
      const status = await apiRequest('/api/account/deletion-status', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deletionId: pendingDelete.deletionId }),
      })
      if (status.completed) {
        finalizeLocalDeletion(pendingDelete)
        return null
      }
      // The request may never have reached the server. Keep the user's deletion
      // intent and require the password again through resumePendingDeletion;
      // neither a live nor an expired cookie is proof that the intent changed.
      return null
    } catch (error) {
      if (error instanceof AccountApiError && error.status === 0) return null
      throw error
    }
  }
  const pendingLogout = readPendingLogout()
  if (pendingLogout) {
    try {
      await apiRequest('/api/auth/logout', {
        method: 'POST', headers: { 'X-CSRF-Token': pendingLogout.csrfToken },
      })
      clearPendingLogout()
    } catch (error) {
      if (error instanceof AccountApiError && error.status === 401) clearPendingLogout()
      else if (!(error instanceof AccountApiError) || error.status !== 0) throw error
    }
    // A logout is a durable user choice. Even after the cookie has just been
    // revoked, do not immediately restore another account in the same pass.
    return null
  }
  const context = getContext()
  const generation = accountGeneration
  try {
    const payload = await apiRequest('/api/auth/session')
    if (generation !== accountGeneration || hasPendingAccountExit()) return null
    const pending = context ? readOutbox(context.userId).length > 0 : false
    const user = storeResponse(payload, payload.csrfToken, !pending)
    return pending ? getCachedRemoteUser() ?? user : user
  } catch (error) {
    if (error instanceof AccountApiError && error.status === 401) {
      clearRemoteAccountCache()
      return null
    }
    if (error instanceof AccountApiError && error.status === 0) return getCachedRemoteUser()
    throw error
  }
}

export async function logoutRemote(): Promise<void> {
  const context = getContext()
  if (context) {
    persistPendingLogout({
      userId: context.userId,
      csrfToken: context.csrfToken,
      requestedAt: new Date().toISOString(),
    } satisfies PendingLogout)
    accountGeneration += 1
    clearRemoteAccountCache()
    try {
      await apiRequest('/api/auth/logout', {
        method: 'POST', headers: { 'X-CSRF-Token': context.csrfToken }, keepalive: true,
      })
      clearPendingLogout()
    } catch (error) {
      if (error instanceof AccountApiError && error.status === 401) clearPendingLogout()
      // Network/server failures intentionally leave the tombstone behind so
      // restoreRemoteSession revokes the still-present HttpOnly cookie first.
    }
  } else {
    accountGeneration += 1
    clearRemoteAccountCache()
  }
}

export async function deleteRemoteAccount(password: string): Promise<void> {
  const context = getContext()
  if (!context) throw new Error('Session distante introuvable.')
  const pending: PendingDelete = {
    deletionId: crypto.randomUUID(),
    userId: context.userId,
    email: context.serverSnapshot.email,
    csrfToken: context.csrfToken,
    requestedAt: new Date().toISOString(),
  }
  clearPendingLogout()
  writeJson(PENDING_DELETE_KEY, pending)
  accountGeneration += 1
  try {
    await apiRequest('/api/account', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': context.csrfToken },
      body: JSON.stringify({ password, deletionId: pending.deletionId }),
    })
    finalizeLocalDeletion(pending)
  } catch (error) {
    if (error instanceof AccountApiError && [400, 403, 404, 405, 413, 415, 422].includes(error.status)) {
      clearPendingDelete()
      accountGeneration += 1
    }
    throw error
  }
}

export async function resumePendingDeletion(email: string, password: string): Promise<boolean> {
  const pending = readPendingDelete()
  if (!pending) return false
  const normalizedEmail = email.trim().toLowerCase()
  if (normalizedEmail !== pending.email) {
    throw new Error('Finalisez d’abord la suppression avec l’adresse du compte concerné.')
  }
  const status = await apiRequest('/api/account/deletion-status', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deletionId: pending.deletionId }),
  })
  if (status.completed) {
    finalizeLocalDeletion(pending)
    return true
  }
  const login = await apiRequest('/api/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: normalizedEmail, password }),
  })
  const user = validRemoteUser(login.user)
  if (!user || user.email !== pending.email || !login.csrfToken) throw new Error('Réponse de compte invalide.')
  await apiRequest('/api/account', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': login.csrfToken },
    body: JSON.stringify({ password, deletionId: pending.deletionId }),
  })
  finalizeLocalDeletion(pending)
  return true
}

export async function importLegacySnapshot(sourceId: string, snapshot: PublicUser): Promise<PublicUser> {
  const context = getContext()
  if (!context) return snapshot
  const generation = accountGeneration
  const payload = await apiRequest('/api/sync/legacy-import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': context.csrfToken },
    body: JSON.stringify({ sourceId, snapshot }),
  })
  if (generation !== accountGeneration || hasPendingAccountExit()) throw new Error('La session a été fermée pendant la migration.')
  return storeResponse(payload, context.csrfToken)
}

function outboxKey(userId: string): string { return `${OUTBOX_PREFIX}${encodeURIComponent(userId)}` }

function validChangePath(path: unknown): path is string[] {
  return Array.isArray(path) && path.length >= 1 && path.length <= 4
    && path.every((part) => typeof part === 'string' && part.length > 0 && part.length <= 300
      && !['__proto__', 'prototype', 'constructor'].includes(part))
    && syncedFields.includes(path[0] as SyncedField)
}

function readOutbox(userId: string): OutboxEntry[] {
  const value = readJson<unknown>(outboxKey(userId))
  if (!Array.isArray(value)) return []
  const result: OutboxEntry[] = []
  for (const raw of value) {
    const entry = raw as Partial<OutboxEntry> | null
    if (!entry || typeof entry !== 'object' || typeof entry.mutationId !== 'string'
      || !UUID_PATTERN.test(entry.mutationId) || typeof entry.createdAt !== 'string'
      || !Array.isArray(entry.delta?.changes)) continue
    const changes: ResourceChange[] = []
    for (const rawChange of entry.delta.changes) {
      const change = rawChange as Partial<ResourceChange> | null
      if (!change || typeof change !== 'object' || !validChangePath(change.path)) continue
      if (change.kind === 'value' && typeof change.beforePresent === 'boolean'
        && typeof change.afterPresent === 'boolean'
        && Object.prototype.hasOwnProperty.call(change, 'before')
        && Object.prototype.hasOwnProperty.call(change, 'after')) {
        changes.push(structuredClone(change) as ValueChange)
      } else if (change.kind === 'set' && Array.isArray(change.add) && Array.isArray(change.remove)
        && [...change.add, ...change.remove].every((item) => typeof item === 'string' && item.length <= 300)) {
        changes.push({ kind: 'set', path: [...change.path], add: [...new Set(change.add)], remove: [...new Set(change.remove)] })
      }
    }
    if (changes.length) result.push({ mutationId: entry.mutationId, createdAt: entry.createdAt, delta: { changes } })
  }
  return result
}

function writeOutbox(userId: string, entries: OutboxEntry[]): void {
  writeJson(outboxKey(userId), entries)
}

function sameValue(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}

function appendValueChange(
  changes: ResourceChange[], path: string[], beforePresent: boolean, before: unknown,
  afterPresent: boolean, after: unknown,
): void {
  if (beforePresent === afterPresent && sameValue(before, after)) return
  changes.push({
    kind: 'value', path, beforePresent, before: structuredClone(before ?? null),
    afterPresent, after: structuredClone(after ?? null),
  })
}

function appendSetChange(changes: ResourceChange[], path: string[], before: unknown, after: unknown): void {
  const previous = Array.isArray(before) ? before.filter((value): value is string => typeof value === 'string') : []
  const next = Array.isArray(after) ? after.filter((value): value is string => typeof value === 'string') : []
  const previousSet = new Set(previous)
  const nextSet = new Set(next)
  const add = next.filter((value) => !previousSet.has(value))
  const remove = previous.filter((value) => !nextSet.has(value))
  if (add.length || remove.length) changes.push({ kind: 'set', path, add, remove })
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function makeDelta(before: PublicUser, after: PublicUser): SyncDelta {
  const changes: ResourceChange[] = []
  appendValueChange(changes, ['activeCountry'], true, before.activeCountry, true, after.activeCountry)

  for (const key of Object.keys(after.preferences) as Array<keyof PublicUser['preferences']>) {
    if (key === 'excludedAllergens' || key === 'excludedIngredients') {
      appendSetChange(changes, ['preferences', key], before.preferences[key], after.preferences[key])
    } else appendValueChange(changes, ['preferences', key], true, before.preferences[key], true, after.preferences[key])
  }
  for (const country of Object.keys(after.mealCountsByCountry) as Array<keyof PublicUser['mealCountsByCountry']>) {
    for (const key of ['snacksPerDay', 'dessertsPerDay'] as const) {
      appendValueChange(changes, ['mealCountsByCountry', country, key], true,
        before.mealCountsByCountry[country][key], true, after.mealCountsByCountry[country][key])
    }
  }
  appendSetChange(changes, ['favorites'], before.favorites, after.favorites)
  appendSetChange(changes, ['recentlyViewed'], before.recentlyViewed, after.recentlyViewed)

  const planKeys = new Set([...Object.keys(before.plans), ...Object.keys(after.plans)])
  for (const week of planKeys) {
    const previous = before.plans[week]
    const next = after.plans[week]
    if (!previous || !next) {
      appendValueChange(changes, ['plans', week], Boolean(previous), previous, Boolean(next), next)
      continue
    }
    appendValueChange(changes, ['plans', week, 'generatedAt'], previous.generatedAt !== undefined,
      previous.generatedAt, next.generatedAt !== undefined, next.generatedAt)
    const slots = new Set([...Object.keys(previous.slots), ...Object.keys(next.slots)])
    for (const slot of slots) {
      appendValueChange(changes, ['plans', week, 'slots', slot], Boolean(previous.slots[slot]), previous.slots[slot],
        Boolean(next.slots[slot]), next.slots[slot])
    }
  }

  const shoppingScopes = new Set([...Object.keys(before.shoppingChecks), ...Object.keys(after.shoppingChecks)])
  for (const scope of shoppingScopes) appendSetChange(changes, ['shoppingChecks', scope], before.shoppingChecks[scope], after.shoppingChecks[scope])

  const noteIds = new Set([...Object.keys(before.recipeNotes), ...Object.keys(after.recipeNotes)])
  for (const recipeId of noteIds) appendValueChange(changes, ['recipeNotes', recipeId],
    Object.prototype.hasOwnProperty.call(before.recipeNotes, recipeId), before.recipeNotes[recipeId],
    Object.prototype.hasOwnProperty.call(after.recipeNotes, recipeId), after.recipeNotes[recipeId])
  return { changes }
}

function readPath(root: unknown, path: string[]): { present: boolean; value: unknown } {
  let current = root
  for (const part of path) {
    if (!isPlainRecord(current) || !Object.prototype.hasOwnProperty.call(current, part)) return { present: false, value: null }
    current = current[part]
  }
  return { present: true, value: current }
}

function writePath(root: Record<string, unknown>, path: string[], present: boolean, value: unknown): void {
  let current = root
  for (const part of path.slice(0, -1)) {
    if (!isPlainRecord(current[part])) current[part] = {}
    current = current[part] as Record<string, unknown>
  }
  const key = path[path.length - 1]
  if (present) current[key] = structuredClone(value)
  else delete current[key]
}

function applyDelta(base: PublicUser, delta: SyncDelta): PublicUser {
  const merged = structuredClone(base) as unknown as Record<string, unknown>
  for (const change of delta.changes) {
    const remote = readPath(merged, change.path)
    if (change.kind === 'value') {
      // Different paths merge. On the exact same key, the queued local action
      // is the later explicit action and wins deterministically.
      writePath(merged, change.path, change.afterPresent, change.after)
      continue
    }
    const remoteValues = Array.isArray(remote.value)
      ? remote.value.filter((value): value is string => typeof value === 'string') : []
    const removed = new Set(change.remove)
    const retained = remoteValues.filter((value) => !removed.has(value))
    const candidates = change.path[0] === 'recentlyViewed'
      ? [...change.add, ...retained]
      : [...retained, ...change.add]
    writePath(merged, change.path, true, [...new Set(candidates)])
  }
  const result = merged as unknown as PublicUser
  return { ...result, id: base.id, name: base.name, email: base.email, createdAt: base.createdAt }
}

function nextOutbox(before: PublicUser, after: PublicUser): OutboxEntry[] | null {
  const context = getContext()
  if (!context || context.userId !== after.id || after.id === 'guest') return null
  const delta = makeDelta(before, after)
  if (!delta.changes.length) return readOutbox(after.id)
  const entries = readOutbox(after.id)
  entries.push({ mutationId: crypto.randomUUID(), createdAt: new Date().toISOString(), delta })
  return compactOutbox(entries, inFlightMutations.get(after.id))
}

export function persistRemoteSnapshot(before: PublicUser, after: PublicUser): void {
  const entries = nextOutbox(before, after)
  const targetStorage = storage()
  if (!entries || !targetStorage) return
  const key = outboxKey(after.id)
  const previousOutbox = targetStorage.getItem(key)
  try {
    const serialized = JSON.stringify(entries)
    if (serialized.length > 2 * 1024 * 1024) throw new Error('outbox_too_large')
    // A single durable journal is authoritative. The current optimistic view
    // is reconstructed from serverSnapshot + outbox, so no duplicate 3 MiB
    // cache or cross-key pseudo-transaction is needed.
    targetStorage.setItem(key, serialized)
    targetStorage.removeItem(ACCOUNT_CACHE_KEY)
  } catch {
    try {
      if (previousOutbox === null) targetStorage.removeItem(key)
      else targetStorage.setItem(key, previousOutbox)
    } catch { /* Best effort rollback for a browser storage failure. */ }
    throw new Error('Stockage local saturé : cette modification n’a pas été enregistrée.')
  }
}

const flushes = new Map<string, Promise<PublicUser>>()
const inFlightMutations = new Map<string, string>()

function compactOutbox(entries: OutboxEntry[], protectedMutationId?: string): OutboxEntry[] {
  const protectedEntry = protectedMutationId
    ? entries.find((entry) => entry.mutationId === protectedMutationId)
    : undefined
  const compactable = entries.filter((entry) => entry !== protectedEntry)
  if (compactable.length <= 1) return protectedEntry ? [protectedEntry, ...compactable] : compactable
  const mergedChanges = new Map<string, ResourceChange>()
  for (const entry of compactable) {
    for (const change of entry.delta.changes) {
      const key = `${change.kind}\0${change.path.join('\0')}`
      const accumulated = mergedChanges.get(key)
      if (!accumulated) {
        mergedChanges.set(key, structuredClone(change))
      } else if (change.kind === 'value' && accumulated.kind === 'value') {
        accumulated.afterPresent = change.afterPresent
        accumulated.after = structuredClone(change.after)
      } else if (change.kind === 'set' && accumulated.kind === 'set') {
        for (const value of change.add) {
          accumulated.remove = accumulated.remove.filter((item) => item !== value)
          if (!accumulated.add.includes(value)) accumulated.add.push(value)
        }
        for (const value of change.remove) {
          accumulated.add = accumulated.add.filter((item) => item !== value)
          if (!accumulated.remove.includes(value)) accumulated.remove.push(value)
        }
      }
    }
  }
  const changes = [...mergedChanges.values()].filter((change) => change.kind === 'set'
    ? change.add.length || change.remove.length
    : change.beforePresent !== change.afterPresent || !sameValue(change.before, change.after))
  if (!changes.length) return protectedEntry ? [protectedEntry] : []
  const newest = compactable[compactable.length - 1]
  const merged: OutboxEntry = {
    // A fresh ID is required: after a crash, one source mutation may already
    // have been committed and deduplicated by the server.
    mutationId: crypto.randomUUID(),
    createdAt: newest.createdAt,
    delta: { changes },
  }
  return protectedEntry ? [protectedEntry, merged] : [merged]
}

function emitSynced(user: PublicUser): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(ACCOUNT_SYNC_EVENT, { detail: user }))
}

export function pendingSyncCount(userId: string): number {
  return readOutbox(userId).length
}

export async function flushRemoteSync(userId: string): Promise<PublicUser> {
  const active = flushes.get(userId)
  if (active) return active
  const generation = accountGeneration
  const assertActive = () => {
    const current = getContext()
    if (generation !== accountGeneration || hasPendingAccountExit() || current?.userId !== userId) {
      throw new Error('La session a été fermée pendant la synchronisation.')
    }
  }
  const operation = (async () => {
    let context = getContext()
    if (!context || context.userId !== userId) throw new Error('Session distante introuvable.')
    let entries = readOutbox(userId)
    while (entries.length) {
      assertActive()
      const entry = entries[0]
      const snapshot = applyDelta(context.serverSnapshot, entry.delta)
      inFlightMutations.set(userId, entry.mutationId)
      try {
        const payload = await apiRequest('/api/sync', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': context.csrfToken },
          body: JSON.stringify({ baseRevision: context.revision, mutationId: entry.mutationId, snapshot }),
        })
        assertActive()
        const user = storeResponse(payload, context.csrfToken, false)
        context = getContext() ?? { ...context, revision: payload.revision, serverSnapshot: user }
        entries = readOutbox(userId)
        if (entries[0]?.mutationId === entry.mutationId) entries.shift()
        writeOutbox(userId, entries)
      } catch (error) {
        if (error instanceof AccountApiError && error.status === 409 && error.payload?.user) {
          assertActive()
          const user = storeResponse(error.payload, context.csrfToken, false)
          context = getContext() ?? { ...context, revision: error.payload.revision, serverSnapshot: user }
          continue
        }
        throw error
      } finally {
        if (inFlightMutations.get(userId) === entry.mutationId) inFlightMutations.delete(userId)
      }
    }
    assertActive()
    const user = context.serverSnapshot
    emitSynced(user)
    return user
  })().finally(() => flushes.delete(userId))
  flushes.set(userId, operation)
  return operation
}

export async function pullRemoteSync(): Promise<PublicUser> {
  const context = getContext()
  if (!context) throw new Error('Session distante introuvable.')
  if (readOutbox(context.userId).length) return flushRemoteSync(context.userId)
  const generation = accountGeneration
  const payload = await apiRequest('/api/sync')
  if (generation !== accountGeneration || hasPendingAccountExit() || getContext()?.userId !== context.userId) {
    throw new Error('La session a été fermée pendant la synchronisation.')
  }
  // Un changement fait pendant la requête n'est pas dans cette réponse : ne pas
  // l'afficher sans lui (il disparaîtrait de l'écran), laisser l'envoi en cours conclure.
  if (readOutbox(context.userId).length) return flushRemoteSync(context.userId)
  const user = storeResponse(payload, context.csrfToken)
  emitSynced(user)
  return user
}

export function csrfHeader(): Record<string, string> {
  if (hasPendingAccountExit()) return {}
  const token = getContext()?.csrfToken
  return token ? { 'X-CSRF-Token': token } : {}
}

export function hasRemoteSession(userId?: string): boolean {
  if (hasPendingAccountExit()) return false
  const context = getContext()
  return Boolean(context && (!userId || context.userId === userId))
}
