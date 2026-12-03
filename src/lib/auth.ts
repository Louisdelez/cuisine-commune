import { defaultPreferences, type PublicUser, type StoredUser } from '../types'
import { isCountryCode, normalizeMealCountsByCountry, normalizePlans, normalizeShoppingChecks } from './countryStorage'
import { normalizeRecipeNotes } from './recipeNotes'
import { normalizeProfileStringArray, normalizeUserPreferences } from './userPreferences'
import {
  ACCOUNT_SYNC_EVENT,
  AccountApiError,
  allowNewAccountForEmail,
  clearRemoteAccountCache,
  deleteRemoteAccount,
  flushRemoteSync,
  getCachedRemoteUser,
  hasPendingAccountExit,
  hasRemoteSession,
  importLegacySnapshot,
  isLegacyMigrationBlocked,
  loginRemote,
  logoutRemote,
  pullRemoteSync,
  persistRemoteSnapshot,
  registerRemote,
  resumePendingDeletion,
  restoreRemoteSession,
} from './accountApi'

const USERS_KEY = 'meshi.users.v1'
const SESSION_KEY = 'meshi.session.v1'
const ITERATIONS = 180_000

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isStoredUser(value: unknown): value is StoredUser {
  if (!isRecord(value)) return false
  return ['id', 'name', 'email', 'passwordHash', 'passwordSalt', 'createdAt']
    .every((field) => typeof value[field] === 'string' && Boolean(value[field]))
}

function readUsers(): StoredUser[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isStoredUser) : []
  } catch { return [] }
}

function writeUsers(users: StoredUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function toPublicUser(user: StoredUser): PublicUser {
  const { passwordHash: _hash, passwordSalt: _salt, ...publicUser } = user
  const preferences = normalizeUserPreferences(publicUser.preferences)
  return {
    ...publicUser,
    activeCountry: isCountryCode(publicUser.activeCountry) ? publicUser.activeCountry : 'JP',
    preferences,
    favorites: normalizeProfileStringArray(publicUser.favorites),
    recentlyViewed: normalizeProfileStringArray(publicUser.recentlyViewed),
    mealCountsByCountry: normalizeMealCountsByCountry(publicUser.mealCountsByCountry, preferences),
    plans: normalizePlans(publicUser.plans),
    shoppingChecks: normalizeShoppingChecks(publicUser.shoppingChecks),
    recipeNotes: normalizeRecipeNotes(publicUser.recipeNotes),
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  bytes.forEach((byte) => { binary += String.fromCharCode(byte) })
  return btoa(binary)
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value)
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

async function deriveLegacyPassword(password: string, salt: Uint8Array): Promise<string> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: ITERATIONS }, material, 256,
  )
  return bytesToBase64(new Uint8Array(bits))
}

async function verifiedLegacyUser(email: string, password: string): Promise<StoredUser | null> {
  const candidate = readUsers().find((user) => user.email.trim().toLowerCase() === email.trim().toLowerCase())
  if (!candidate) return null
  try {
    return await deriveLegacyPassword(password, base64ToBytes(candidate.passwordSalt)) === candidate.passwordHash ? candidate : null
  } catch { return null }
}

async function importVerifiedLegacy(remote: PublicUser, email: string, password: string): Promise<PublicUser> {
  if (isLegacyMigrationBlocked(email)) return remote
  const legacy = await verifiedLegacyUser(email, password)
  if (!legacy) return remote
  const snapshot = { ...toPublicUser(legacy), id: remote.id, name: remote.name, email: remote.email, createdAt: remote.createdAt }
  const imported = await importLegacySnapshot(`meshi.users.v1:${legacy.id}`, snapshot)
  // Remove the legacy password material only after the server confirms the
  // idempotent import. A failed/offline import leaves the local account intact.
  writeUsers(readUsers().filter((candidate) => candidate.id !== legacy.id))
  localStorage.removeItem(SESSION_KEY)
  return imported
}

export function getCurrentUser(): PublicUser | null {
  if (hasPendingAccountExit()) return null
  const remote = getCachedRemoteUser()
  if (remote) return remote
  const userId = localStorage.getItem(SESSION_KEY)
  if (!userId) return null
  const user = readUsers().find((candidate) => candidate.id === userId)
  return user ? toPublicUser(user) : null
}

export async function registerUser(name: string, email: string, password: string): Promise<PublicUser> {
  if (!name.trim()) throw new Error('Indiquez votre prénom ou un nom de profil.')
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new Error('Cette adresse e-mail semble incomplète.')
  if (password.length < 8) throw new Error('Le mot de passe doit contenir au moins 8 caractères.')
  const normalizedEmail = email.trim().toLowerCase()
  if (readUsers().some((user) => user.email.trim().toLowerCase() === normalizedEmail)) {
    throw new Error('Un compte existe déjà avec cette adresse. Connectez-vous pour le migrer en toute sécurité.')
  }
  const remote = await registerRemote(name.trim(), normalizedEmail, password, 'create')
  allowNewAccountForEmail(normalizedEmail)
  return importVerifiedLegacy(remote, email, password)
}

export async function loginUser(email: string, password: string): Promise<PublicUser> {
  const normalizedEmail = email.trim().toLowerCase()
  if (await resumePendingDeletion(normalizedEmail, password)) {
    throw new Error('La suppression de votre compte est maintenant terminée.')
  }
  try {
    const remote = await loginRemote(normalizedEmail, password)
    return importVerifiedLegacy(remote, normalizedEmail, password)
  } catch (error) {
    // A legacy account is claimed only after its local PBKDF2 hash has been
    // verified with the plaintext password the user just entered. No local
    // hash or salt is ever accepted by or sent to the server.
    if (!(error instanceof AccountApiError) || error.status !== 401) throw error
    if (isLegacyMigrationBlocked(normalizedEmail)) throw error
    const legacy = await verifiedLegacyUser(normalizedEmail, password)
    if (!legacy) throw error
    const remote = await registerRemote(legacy.name, normalizedEmail, password, 'legacy-migration')
    return importVerifiedLegacy(remote, normalizedEmail, password)
  }
}

export async function restoreAccountSession(): Promise<PublicUser | null> {
  if (hasPendingAccountExit()) {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return null
    return restoreRemoteSession()
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) return getCurrentUser()
  return restoreRemoteSession()
}

export function logoutUser(): void {
  if (hasRemoteSession()) void logoutRemote().catch(() => undefined)
  else clearRemoteAccountCache()
  try { localStorage.removeItem(SESSION_KEY) } catch { /* the remote tombstone remains authoritative */ }
}

export function updateUser(userId: string, update: (user: PublicUser) => PublicUser): PublicUser {
  const remote = getCachedRemoteUser()
  if (remote?.id === userId) {
    const updated = update(remote)
    const safe = {
      ...updated,
      id: remote.id,
      name: remote.name,
      email: remote.email,
      createdAt: remote.createdAt,
      preferences: normalizeUserPreferences(updated.preferences),
      favorites: normalizeProfileStringArray(updated.favorites),
      recentlyViewed: normalizeProfileStringArray(updated.recentlyViewed),
      mealCountsByCountry: normalizeMealCountsByCountry(updated.mealCountsByCountry, updated.preferences),
      plans: normalizePlans(updated.plans),
      shoppingChecks: normalizeShoppingChecks(updated.shoppingChecks),
      recipeNotes: normalizeRecipeNotes(updated.recipeNotes),
    }
    persistRemoteSnapshot(remote, safe)
    if (typeof navigator === 'undefined' || navigator.onLine) void flushRemoteSync(safe.id).catch(() => undefined)
    return safe
  }

  const users = readUsers()
  const index = users.findIndex((candidate) => candidate.id === userId)
  if (index === -1) throw new Error('Profil introuvable sur cet appareil.')
  const stored = users[index]
  const updated = toPublicUser({ ...stored, ...update(toPublicUser(stored)), passwordHash: stored.passwordHash, passwordSalt: stored.passwordSalt })
  users[index] = { ...stored, ...updated, passwordHash: stored.passwordHash, passwordSalt: stored.passwordSalt }
  writeUsers(users)
  return toPublicUser(users[index])
}

export async function deleteCurrentUser(userId: string, password: string): Promise<void> {
  if (getCachedRemoteUser()?.id === userId) {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      throw new Error('Reconnectez-vous à Internet pour supprimer définitivement ce compte.')
    }
    await deleteRemoteAccount(password)
  } else {
    writeUsers(readUsers().filter((user) => user.id !== userId))
    clearRemoteAccountCache({ preserveOutbox: false })
  }
  localStorage.removeItem(SESSION_KEY)
}

export async function synchronizeCurrentAccount(): Promise<PublicUser | null> {
  const current = getCachedRemoteUser()
  if (!current || (typeof navigator !== 'undefined' && !navigator.onLine)) return current
  return pullRemoteSync()
}

export function subscribeToAccountSync(listener: (user: PublicUser) => void): () => void {
  const handler = (event: Event) => {
    const user = validSyncEvent(event)
    if (user) listener(user)
  }
  window.addEventListener(ACCOUNT_SYNC_EVENT, handler)
  return () => window.removeEventListener(ACCOUNT_SYNC_EVENT, handler)
}

function validSyncEvent(event: Event): PublicUser | null {
  return event instanceof CustomEvent && event.detail && typeof event.detail === 'object'
    ? event.detail as PublicUser : null
}

export function exportUserData(user: PublicUser): string {
  return JSON.stringify({ app: 'Cuisine Commune', appId: 'world-cuisine-planner', version: 4, exportedAt: new Date().toISOString(), user }, null, 2)
}
