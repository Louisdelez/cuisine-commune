import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { createServer } from 'node:http'
import { lstat, mkdir, readFile, realpath, stat, unlink, writeFile } from 'node:fs/promises'
import { isIP } from 'node:net'
import { extname, join, posix, resolve, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import {
  HttpError,
  RECIPE_ID,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  STORY_TTL_MS,
  cleanText,
  clearSessionCookie,
  hashPassword,
  normalizeEmail,
  normalizeSnapshot,
  parseCookies,
  sessionCookie,
  validatePassword,
  verifyPassword,
} from './domain.mjs'
import { decodePhotoDataUrl, inspectPhotoBuffer, POST_PHOTO_RATIO, STORY_PHOTO_RATIO } from './social-server.mjs'

const DEFAULT_JSON_LIMIT = 4 * 1024 * 1024
const DEFAULT_PHOTO_LIMIT = 2 * 1024 * 1024
const DEFAULT_DISK_LIMIT_BYTES = 512 * 1024 * 1024
const DEFAULT_POST_DISK_LIMIT_BYTES = 4 * 1024 * 1024 * 1024
const DEFAULT_REQUEST_TIMEOUT_MS = 20_000
const UUID_PATTERN = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const SHA256_PATTERN = /^[a-f0-9]{64}$/
const PHOTO_FILE_PATTERN = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.(?:jpg|png|webp)$/
const KNOWN_COUNTRIES = new Set(['JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP'])
const STATIC_CONTENT_TYPES = new Map([
  ['.css', 'text/css; charset=utf-8'], ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'], ['.mjs', 'text/javascript; charset=utf-8'], ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'], ['.svg', 'image/svg+xml'], ['.webp', 'image/webp'],
  ['.woff2', 'font/woff2'], ['.webmanifest', 'application/manifest+json'], ['.wasm', 'application/wasm'],
])

function sha256(value) {
  return createHash('sha256').update(value).digest('hex')
}

function csrfForToken(token) {
  return createHash('sha256').update('cuisine-commune-csrf\0').update(token).digest('base64url')
}

function safeEqual(left, right) {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  return a.length === b.length && timingSafeEqual(a, b)
}

async function readJson(request, maximumBytes = DEFAULT_JSON_LIMIT) {
  const mediaType = String(request.headers['content-type'] ?? '').split(';', 1)[0].trim().toLowerCase()
  if (mediaType !== 'application/json') throw new HttpError(415, 'Le corps doit être envoyé en JSON.')
  const declaredLength = Number(request.headers['content-length'])
  if (Number.isFinite(declaredLength) && declaredLength > maximumBytes) throw new HttpError(413, 'Requête trop volumineuse.')
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > maximumBytes) throw new HttpError(413, 'Requête trop volumineuse.')
    chunks.push(chunk)
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Le corps JSON doit être un objet.')
    return body
  } catch (error) {
    if (error instanceof HttpError) throw error
    throw new HttpError(400, 'Corps JSON invalide.')
  }
}

function sendJson(response, statusCode, value, extraHeaders = {}) {
  const body = JSON.stringify(value)
  response.writeHead(statusCode, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  })
  response.end(body)
}

function sendEmpty(response, statusCode, extraHeaders = {}) {
  response.writeHead(statusCode, { 'Cache-Control': 'no-store', ...extraHeaders })
  response.end()
}

function normalizedOrigins(origins) {
  if (!Array.isArray(origins) || !origins.length) throw new TypeError('allowedOrigins doit contenir au moins une origine.')
  return new Set(origins.map((candidate) => {
    const parsed = new URL(candidate)
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password
      || parsed.pathname !== '/' || parsed.search || parsed.hash || parsed.origin !== candidate) {
      throw new TypeError(`Origine invalide : ${candidate}`)
    }
    return candidate
  }))
}

function firstHeader(value) {
  return String(value ?? '').split(',')[0].trim()
}

function effectiveOrigin(request, trustProxy) {
  const host = trustProxy ? firstHeader(request.headers['x-forwarded-host']) || request.headers.host : request.headers.host
  const protocol = trustProxy
    ? firstHeader(request.headers['x-forwarded-proto']).toLowerCase() || (request.socket.encrypted ? 'https' : 'http')
    : request.socket.encrypted ? 'https' : 'http'
  if (!host || !['http', 'https'].includes(protocol) || /[\s/\\]/.test(host)) return null
  try { return new URL(`${protocol}://${host}`).origin } catch { return null }
}

function checkOrigin(request, allowedOrigins, _trustProxy, required) {
  const origin = request.headers.origin
  if (!origin) return !required
  try {
    const parsed = new URL(origin)
    return parsed.origin === origin && ['http:', 'https:'].includes(parsed.protocol)
      && allowedOrigins.has(origin)
  } catch {
    return false
  }
}

function applyCors(request, response, allowedOrigins, trustProxy) {
  const origin = request.headers.origin
  if (!origin) return true
  if (!checkOrigin(request, allowedOrigins, trustProxy, true)) return false
  response.setHeader('Access-Control-Allow-Origin', origin)
  response.setHeader('Access-Control-Allow-Credentials', 'true')
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token')
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  response.setHeader('Access-Control-Max-Age', '600')
  response.setHeader('Vary', 'Origin')
  return true
}

function securityHeaders(request, response, trustProxy) {
  response.setHeader('Content-Security-Policy', [
    "default-src 'self'", "base-uri 'self'", "connect-src 'self'", "font-src 'self'",
    "form-action 'self'", "frame-ancestors 'none'", "img-src 'self' data: blob:",
    "manifest-src 'self'", "object-src 'none'", "script-src 'self' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'", "worker-src 'self' blob:",
  ].join('; '))
  response.setHeader('Cross-Origin-Resource-Policy', 'same-site')
  response.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()')
  response.setHeader('Referrer-Policy', 'no-referrer')
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('X-Frame-Options', 'DENY')
  if (request.socket.encrypted || (trustProxy && firstHeader(request.headers['x-forwarded-proto']).toLowerCase() === 'https')) {
    response.setHeader('Strict-Transport-Security', 'max-age=31536000')
  }
}

function createRateLimiter({ maximum, windowMs = 60 * 60 * 1_000, maxKeys = 10_000 }) {
  const entries = new Map()
  const prune = (now = Date.now()) => {
    for (const [key, entry] of entries) if (entry.startedAt + windowMs <= now) entries.delete(key)
  }
  return {
    check(key, message, now = Date.now()) {
      let entry = entries.get(key)
      if (!entry || entry.startedAt + windowMs <= now) {
        if (entries.size >= maxKeys) prune(now)
        if (entries.size >= maxKeys) throw new HttpError(429, 'Trop de clients actifs.', { 'Retry-After': '60' })
        entry = { count: 0, startedAt: now }
        entries.set(key, entry)
      }
      if (entry.count >= maximum) {
        throw new HttpError(429, message, { 'Retry-After': String(Math.max(1, Math.ceil((entry.startedAt + windowMs - now) / 1_000))) })
      }
      entry.count += 1
    },
    prune,
  }
}

function createConcurrencyGate(maximum) {
  if (!Number.isSafeInteger(maximum) || maximum <= 0) {
    throw new TypeError('authConcurrency doit être un entier strictement positif.')
  }
  let active = 0
  return {
    async run(operation) {
      if (active >= maximum) {
        throw new HttpError(
          429,
          'Le service de connexion est momentanément occupé. Réessayez dans un instant.',
          { 'Retry-After': '1' },
          'auth_busy',
        )
      }
      active += 1
      try {
        return await operation()
      } finally {
        active -= 1
      }
    },
  }
}

function requestAddress(request, trustProxy) {
  if (trustProxy) {
    const address = firstHeader(request.headers['x-real-ip'])
    if (isIP(address)) return address
  }
  return request.socket.remoteAddress ?? 'unknown'
}

/**
 * Clé de limitation par machine : l'adresse IPv4, ou le préfixe /64 en IPv6
 * (une machine dispose souvent d'un /64 entier et change d'adresse à volonté).
 */
export function addressBucket(address) {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address)
  if (mapped) return mapped[1]
  if (isIP(address) !== 6) return address
  const [head, tail = ''] = address.toLowerCase().split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const groups = address.includes('::')
    ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right]
    : left
  return `${groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, '')).join(':')}::/64`
}

function postJson(row) {
  return {
    id: row.id,
    authorId: row.user_id,
    authorName: row.author_name,
    photoUrl: `/uploads/${row.photo_file}`,
    caption: row.caption,
    ...(row.recipe_id ? { recipeId: row.recipe_id, recipeCountry: row.recipe_country, recipeTitle: row.recipe_title } : {}),
    createdAt: new Date(row.created_at).toISOString(),
  }
}

const POST_TARGET = /^post:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/
const USER_TARGET = /^user:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** Cible d’un J’aime ou d’un commentaire : une publication (« post:<uuid> ») ou une recette publiée par un compte pays. */
function parseContentTarget(value) {
  if (typeof value !== 'string' || value.length > 190) throw new HttpError(400, 'Publication invalide.')
  const post = POST_TARGET.exec(value)
  if (post) return { target: value, postId: post[1] }
  if (value.startsWith('recipe:')) {
    const recipeId = value.slice(7)
    if (recipeId.length <= 176 && RECIPE_ID.test(recipeId) && KNOWN_COUNTRIES.has(recipeId.slice(0, 2).toUpperCase())) return { target: value, postId: null }
  }
  throw new HttpError(400, 'Publication invalide.')
}

/** Cible d’un abonnement : un compte (« user:<uuid> ») ou un compte pays (« country:JP »). */
function parseFollowTarget(value) {
  if (typeof value === 'string' && USER_TARGET.test(value)) return value
  if (typeof value === 'string' && /^country:[A-Z]{2}$/.test(value) && KNOWN_COUNTRIES.has(value.slice(8))) return value
  throw new HttpError(400, 'Compte invalide.')
}

const REPORT_TARGET = /^(post|comment|story|user):[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const REPORT_REASONS = new Set(['inapproprie', 'harcelement', 'spam', 'autre'])

/** Cible d’un signalement : une publication, un commentaire, une story ou un compte. */
function parseReportTarget(value) {
  if (typeof value === 'string' && REPORT_TARGET.test(value)) return value
  throw new HttpError(400, 'Contenu à signaler invalide.')
}

function reportJson(row) {
  const preview = row.preview
  return {
    target: row.target,
    kind: row.target.split(':')[0],
    reports: row.reports,
    reasons: row.reasons,
    firstAt: new Date(row.first_at).toISOString(),
    lastAt: new Date(row.last_at).toISOString(),
    ...(row.details ? { details: row.details } : {}),
    preview: preview ? {
      authorId: preview.user_id,
      authorName: preview.author_name,
      ...(preview.text ? { text: preview.text } : {}),
      ...(preview.photo_file ? { photoUrl: `/uploads/${preview.photo_file}` } : {}),
    } : null,
  }
}

function commentJson(row) {
  return {
    id: row.id,
    target: row.target,
    authorId: row.user_id,
    authorName: row.author_name,
    body: row.body,
    createdAt: new Date(row.created_at).toISOString(),
  }
}

function storyJson(row) {
  return {
    id: row.id,
    authorId: row.user_id ?? row.legacy_author_id,
    authorName: row.author_name,
    photoUrl: `/uploads/${row.photo_file}`,
    caption: row.caption,
    ...(row.recipe_id ? { recipeId: row.recipe_id, recipeCountry: row.recipe_country, recipeTitle: row.recipe_title } : {}),
    ...(row.shared_note ? { sharedNote: row.shared_note } : {}),
    createdAt: new Date(row.created_at).toISOString(),
    expiresAt: new Date(row.expires_at).toISOString(),
  }
}

async function importLegacySocialFile(repository, statePath, uploadsDir, photoLimitBytes) {
  let bytes
  try { bytes = await readFile(statePath) } catch (error) {
    if (error?.code === 'ENOENT') return false
    throw error
  }
  if (bytes.length > 64 * 1024 * 1024) throw new Error('L’ancien état social dépasse 64 Mio.')
  let state
  try { state = JSON.parse(bytes.toString('utf8')) } catch { throw new Error('L’ancien état social est corrompu.') }
  if (!state || state.version !== 1 || !Array.isArray(state.authors) || !Array.isArray(state.stories)) {
    throw new Error('L’ancien état social est invalide.')
  }
  const authors = state.authors.map((author) => {
    if (!author || !UUID_PATTERN.test(author.id) || !SHA256_PATTERN.test(author.profileKey)
      || !SHA256_PATTERN.test(author.secretHash)) throw new Error('Un ancien auteur social est invalide.')
    return {
      id: author.id,
      profileKey: author.profileKey,
      secretHash: author.secretHash,
      displayName: cleanText(author.displayName, 60, 'Ancien auteur', { required: true }),
      createdAt: new Date(author.createdAt).toISOString(),
      updatedAt: new Date(author.updatedAt).toISOString(),
    }
  })
  const authorIds = new Set(authors.map((author) => author.id))
  const stories = []
  for (const story of state.stories) {
    if (!story || !UUID_PATTERN.test(story.id) || !authorIds.has(story.authorId)
      || !PHOTO_FILE_PATTERN.test(story.photoFile) || !story.photoFile.startsWith(`${story.id}.`)) {
      throw new Error('Une ancienne story est invalide.')
    }
    const createdAt = new Date(story.createdAt).toISOString()
    const expiresAt = new Date(Math.min(Date.parse(story.expiresAt), Date.parse(createdAt) + STORY_TTL_MS)).toISOString()
    if (Date.parse(expiresAt) <= Date.now()) continue
    const photoPath = join(uploadsDir, story.photoFile)
    let photo
    try { photo = await readFile(photoPath) } catch { continue }
    if (!photo.length || photo.length > photoLimitBytes) continue
    const metadata = inspectPhotoBuffer(story.photoFile, photo)
    if (!metadata) continue
    const recipeId = cleanText(story.recipeId, 180, 'Ancienne recette')
    const recipeCountry = recipeId ? cleanText(story.recipeCountry, 2, 'Ancien pays').toUpperCase() : ''
    if (recipeId && (!RECIPE_ID.test(recipeId) || !KNOWN_COUNTRIES.has(recipeCountry))) throw new Error('Une ancienne référence de recette est invalide.')
    stories.push({
      id: story.id,
      authorId: story.authorId,
      authorName: cleanText(story.authorName, 60, 'Ancien auteur', { required: true }),
      photoFile: story.photoFile,
      photoBytes: photo.length,
      contentType: metadata.contentType,
      caption: cleanText(story.caption, 280, 'Ancienne légende', { multiline: true }),
      recipeId,
      recipeCountry,
      recipeTitle: recipeId ? cleanText(story.recipeTitle, 240, 'Ancien titre', { required: true }) : '',
      sharedNote: recipeId ? cleanText(story.sharedNote, 5_000, 'Ancienne note', { multiline: true }) : '',
      createdAt,
      expiresAt,
    })
  }
  return repository.importLegacySocial(sha256(bytes), authors, stories)
}

export async function createApplicationServer({
  repository,
  dataDir = resolve('server/data'),
  distDir = resolve('dist'),
  // Dossier des images de recettes (recipe-images/, recipe-illustrations/), séparé du paquet
  // d’installation ; null = elles sont servies depuis distDir comme avant.
  imagesDir = null,
  allowedOrigins = ['http://127.0.0.1:4173', 'http://localhost:4173', 'http://127.0.0.1:5173', 'http://localhost:5173'],
  trustProxy = false,
  sessionTtlMs = SESSION_TTL_MS,
  storyTtlMs = STORY_TTL_MS,
  jsonLimitBytes = DEFAULT_JSON_LIMIT,
  photoLimitBytes = DEFAULT_PHOTO_LIMIT,
  diskLimitBytes = DEFAULT_DISK_LIMIT_BYTES,
  maxStories = 5_000,
  maxStoriesPerAuthor = 30,
  maxStoriesReturned = 1_000,
  postDiskLimitBytes = DEFAULT_POST_DISK_LIMIT_BYTES,
  maxPostsPerAuthor = 10_000,
  maxCommentsPerTarget = 5_000,
  maxFollowing = 5_000,
  interactionRateLimit = 1_200,
  authRateLimit = 60,
  authAddressRateLimit = 120,
  authGlobalRateLimit = 3_000,
  authConcurrency = 4,
  maxSessionsPerUser = 10,
  publishRateLimit = 30,
  storyReadRateLimit = 10_000,
  cleanupIntervalMs = 60_000,
  requestTimeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
  // Adresses e-mail des comptes administrateurs (modération), fournies par la configuration du serveur.
  adminEmails = [],
  // Comptes Supabase du serveur (createSupabaseAuth) ; null = comptes locaux seulement (tests, dev).
  supabaseAuth = null,
} = {}) {
  if (!repository) throw new TypeError('repository est requis.')
  const origins = normalizedOrigins(allowedOrigins)
  const resolvedDataDir = resolve(dataDir)
  const resolvedDistDir = resolve(distDir)
  const resolvedImagesDir = imagesDir ? resolve(imagesDir) : null
  if (resolvedDataDir === resolvedDistDir || resolvedDataDir.startsWith(`${resolvedDistDir}${sep}`)) throw new TypeError('dataDir doit être hors de distDir.')
  const uploadsDir = join(resolvedDataDir, 'uploads')
  await mkdir(uploadsDir, { recursive: true, mode: 0o700 })
  const uploadStats = await lstat(uploadsDir)
  if (!uploadStats.isDirectory() || uploadStats.isSymbolicLink()) throw new TypeError('Le dossier uploads est invalide.')
  await importLegacySocialFile(repository, join(resolvedDataDir, 'social-state.json'), uploadsDir, photoLimitBytes)

  const authLimiter = createRateLimiter({ maximum: authRateLimit })
  const administrators = new Set(adminEmails.map((email) => String(email).trim().toLowerCase()).filter(Boolean))
  const isAdmin = (session) => administrators.has(String(session.user.email ?? '').toLowerCase())
  const requireAdmin = (session) => {
    if (!isAdmin(session)) throw new HttpError(403, 'Réservé à l’administrateur.')
  }
  // Vérifiée avant la limite commune : une seule machine ne peut plus épuiser
  // à elle seule le quota de connexion de tout le monde.
  const authAddressLimiter = createRateLimiter({ maximum: authAddressRateLimit })
  const checkAuthAddress = (request) => authAddressLimiter.check(
    addressBucket(requestAddress(request, trustProxy)),
    'Trop de tentatives depuis cette adresse. Réessayez plus tard.',
  )
  const authGlobalLimiter = createRateLimiter({ maximum: authGlobalRateLimit, maxKeys: 1 })
  const authGate = createConcurrencyGate(authConcurrency)

  async function localLogin(email, password) {
    const user = await repository.findUserByEmail(email)
    const valid = await authGate.run(() => verifyPassword(password, user?.passwordHash ?? dummyPasswordHash))
    return user && valid ? user : null
  }

  // Connexion avec les comptes Supabase. Ancien compte local (empreinte PBKDF2, pas encore relié) :
  // vérifié localement puis migré vers Supabase avec le même mot de passe, sans rien demander à l'utilisateur.
  async function supabaseLogin(email, password) {
    const local = await repository.findUserByEmail(email)
    if (local && !local.supabaseUserId) {
      const valid = await authGate.run(() => verifyPassword(password, local.passwordHash ?? dummyPasswordHash))
      if (!valid) return null
      let account = null
      try {
        account = await authGate.run(() => supabaseAuth.createUser({ email, password, name: local.name }))
      } catch (error) {
        if (error?.code !== 'email_exists') throw error
        account = await authGate.run(() => supabaseAuth.passwordLogin({ email, password }))
      }
      // Compte Supabase existant avec un autre mot de passe : pas de liaison, connexion locale conservée.
      if (!account) return local
      return (await repository.linkSupabase(local.id, account.id)) ?? local
    }
    const account = await authGate.run(() => supabaseAuth.passwordLogin({ email, password }))
    if (!account) return null
    if (local) return local.supabaseUserId === account.id ? local : null
    // Compte Supabase d'une autre app du serveur : profil Cuisine Commune créé à la première connexion.
    const existing = await repository.findUserBySupabaseId(account.id)
    if (existing) return existing
    const name = (account.name || email.split('@')[0]).slice(0, 60) || 'Cuisinier'
    const created = await repository.createUser({ email, name, supabaseUserId: account.id, intent: 'create', emailHash: sha256(email) })
    return created.user
  }

  async function checkPassword(user, password) {
    if (supabaseAuth && user.supabaseUserId) {
      const account = await authGate.run(() => supabaseAuth.passwordLogin({ email: user.email, password }))
      return account?.id === user.supabaseUserId
    }
    return authGate.run(() => verifyPassword(password, user.passwordHash ?? dummyPasswordHash))
  }
  const publishLimiter = createRateLimiter({ maximum: publishRateLimit })
  const storyLimiter = createRateLimiter({ maximum: storyReadRateLimit })
  const interactionLimiter = createRateLimiter({ maximum: interactionRateLimit })
  const dummyPasswordHash = await hashPassword(randomBytes(24).toString('base64url'))

  const authenticate = async (request) => {
    const token = parseCookies(request.headers.cookie).get(SESSION_COOKIE)
    if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) throw new HttpError(401, 'Authentification requise.')
    const session = await repository.getSession(sha256(token))
    if (!session) throw new HttpError(401, 'Session expirée.')
    return { ...session, rawToken: token, csrfToken: csrfForToken(token) }
  }

  const requireCsrf = (request, session) => {
    const value = request.headers['x-csrf-token']
    if (typeof value !== 'string' || value.length > 128 || !safeEqual(sha256(value), session.csrfHash)
      || !safeEqual(value, session.csrfToken)) throw new HttpError(403, 'Jeton CSRF invalide.')
  }

  const optionalSession = async (request) => {
    try { return await authenticate(request) } catch { return null }
  }

  const requireContentTarget = async (value) => {
    const parsed = parseContentTarget(value)
    if (parsed.postId && !(await repository.postById(parsed.postId))) throw new HttpError(404, 'Publication introuvable.')
    return parsed
  }

  const requireFollowTarget = async (value, followerId) => {
    const target = parseFollowTarget(value)
    if (target.startsWith('user:')) {
      const userId = target.slice(5)
      if (userId === followerId) throw new HttpError(400, 'Vous ne pouvez pas vous suivre vous-même.')
      if (!(await repository.userSummary(userId))) throw new HttpError(404, 'Profil introuvable.')
    }
    return target
  }

  const sessionResponse = (session, rawToken) => ({
    user: { ...session.state.snapshot, id: session.user.id, name: session.user.name, email: session.user.email, createdAt: session.user.createdAt },
    revision: Number(session.state.revision),
    csrfToken: csrfForToken(rawToken),
  })

  const issueSession = async (user, state) => {
    const rawToken = randomBytes(32).toString('base64url')
    const csrfToken = csrfForToken(rawToken)
    const createdAt = new Date().toISOString()
    const expiresAt = new Date(Date.parse(createdAt) + sessionTtlMs).toISOString()
    await repository.createSession(
      { tokenHash: sha256(rawToken), csrfHash: sha256(csrfToken), userId: user.id, createdAt, expiresAt },
      maxSessionsPerUser,
    )
    return {
      rawToken,
      payload: sessionResponse({ user, state }, rawToken),
    }
  }

  const removePhoto = async (fileName) => {
    try { await unlink(join(uploadsDir, fileName)) } catch (error) { if (error?.code !== 'ENOENT') throw error }
  }

  const prune = async () => {
    const files = await repository.pruneExpiredStories(new Date().toISOString())
    await Promise.allSettled(files.map(removePhoto))
    await repository.deleteExpiredSessions()
    authLimiter.prune()
    authAddressLimiter.prune()
    authGlobalLimiter.prune()
    publishLimiter.prune()
    storyLimiter.prune()
  }

  const serveUpload = async (response, pathname, headOnly) => {
    const fileName = pathname.slice('/uploads/'.length)
    if (!PHOTO_FILE_PATTERN.test(fileName)) throw new HttpError(404, 'Photo introuvable.')
    const owner = await repository.activeStoryForPhoto(fileName, new Date().toISOString())
      ?? await repository.postForPhoto(fileName)
    if (!owner) throw new HttpError(404, 'Photo introuvable.')
    let bytes
    try {
      const details = await stat(join(uploadsDir, fileName))
      if (!details.isFile() || details.size <= 0 || details.size > photoLimitBytes) throw new Error('invalid')
      bytes = await readFile(join(uploadsDir, fileName))
    } catch { throw new HttpError(404, 'Photo introuvable.') }
    const metadata = inspectPhotoBuffer(fileName, bytes, [STORY_PHOTO_RATIO, POST_PHOTO_RATIO])
    if (!metadata) throw new HttpError(404, 'Photo introuvable.')
    response.writeHead(200, {
      'Cache-Control': 'no-store', 'Cross-Origin-Resource-Policy': 'cross-origin',
      'Content-Type': metadata.contentType, 'Content-Length': bytes.length,
    })
    response.end(headOnly ? undefined : bytes)
  }

  const serveStatic = async (request, response, pathname, headOnly) => {
    let requested
    try { requested = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '') } catch { throw new HttpError(400, 'Chemin invalide.') }
    if (!requested || requested.includes('\0')) throw new HttpError(400, 'Chemin invalide.')
    // Images de recettes : dans leur propre dossier quand il est configuré.
    // Le chemin est normalisé avant de choisir le dossier : « recipe-images/../x » n’y entre pas.
    if (resolvedImagesDir) requested = posix.normalize(requested)
    if (requested.startsWith('../') || requested === '..') throw new HttpError(404, 'Fichier introuvable.')
    const baseDir = resolvedImagesDir && /^recipe-(?:images|illustrations)\//.test(requested) ? resolvedImagesDir : resolvedDistDir
    const inspectFile = async (candidate) => {
      const [details, root, canonical] = await Promise.all([lstat(candidate), realpath(baseDir), realpath(candidate)])
      if (!details.isFile() || details.isSymbolicLink() || (canonical !== root && !canonical.startsWith(`${root}${sep}`))) throw new Error('unsafe')
      return { details, canonical }
    }
    let filePath = resolve(baseDir, requested)
    if (filePath !== baseDir && !filePath.startsWith(`${baseDir}${sep}`)) throw new HttpError(404, 'Fichier introuvable.')
    let inspected
    try { inspected = await inspectFile(filePath) } catch {
      const acceptsHtml = String(request.headers.accept ?? '').split(',').some((part) => part.trim().split(';')[0].toLowerCase() === 'text/html')
      if (extname(requested) || !acceptsHtml) throw new HttpError(404, 'Fichier introuvable.')
      try { inspected = await inspectFile(join(resolvedDistDir, 'index.html')) } catch { throw new HttpError(404, 'Application non construite.') }
    }
    filePath = inspected.canonical
    const immutable = /-[A-Za-z0-9_-]{8,}\.(?:js|css)$/.test(filePath)
      || /^recipe-images\/(?:160|480|960)\/[a-f0-9]{40}-c4x3-v\d+\.webp$/.test(requested)
    response.writeHead(200, {
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
      'Content-Type': STATIC_CONTENT_TYPES.get(extname(filePath)) ?? 'application/octet-stream',
      'Content-Length': inspected.details.size,
    })
    if (headOnly) response.end()
    else await pipeline(createReadStream(filePath), response)
  }

  const server = createServer(async (request, response) => {
    securityHeaders(request, response, trustProxy)
    if (!applyCors(request, response, origins, trustProxy)) return sendJson(response, 403, { error: 'Origine non autorisée.' })
    if (request.method === 'OPTIONS') return sendEmpty(response, 204)
    try {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1')
      const unsafe = !['GET', 'HEAD'].includes(request.method ?? '')
      if (unsafe && !checkOrigin(request, origins, trustProxy, true)) throw new HttpError(403, 'Origine requise ou non autorisée.')

      if (url.pathname === '/api/health') {
        if (request.method !== 'GET') throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'GET, OPTIONS' })
        try {
          await repository.ping()
          await stat(uploadsDir)
          return sendJson(response, 200, { status: 'ok', service: 'miatlas-social', name: 'Cuisine Commune', database: 'ok', storyTtlHours: 24 })
        } catch {
          return sendJson(response, 503, { status: 'error', service: 'miatlas-social', database: 'unavailable' })
        }
      }

      if (url.pathname === '/api/auth/register') {
        if (request.method !== 'POST') throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'POST, OPTIONS' })
        const body = await readJson(request, 16 * 1024)
        checkAuthAddress(request)
        const email = normalizeEmail(body.email)
        if (!['create', 'legacy-migration'].includes(body.intent)) {
          throw new HttpError(400, 'Le motif de création du compte est invalide.', {}, 'invalid_registration_intent')
        }
        const name = cleanText(body.name, 60, 'Nom du profil', { required: true })
        const password = validatePassword(body.password)
        // Une demande mal formée est refusée avant de compter dans la limite commune.
        authGlobalLimiter.check('all', 'Le service de connexion reçoit trop de demandes. Réessayez plus tard.')
        authLimiter.check(`${requestAddress(request, trustProxy)}\0${email}`, 'Trop de tentatives pour ce compte. Réessayez plus tard.')
        let created
        if (supabaseAuth) {
          // Profil local déjà présent : jamais de second compte (ni de liaison sans son mot de passe).
          if (await repository.findUserByEmail(email)) throw new HttpError(409, 'Un compte existe déjà avec cette adresse.', {}, 'email_exists')
          let account
          try {
            account = await authGate.run(() => supabaseAuth.createUser({ email, password, name }))
          } catch (error) {
            if (error?.code !== 'email_exists') throw error
            // Compte Supabase créé par une autre app du serveur : on le reprend avec son mot de passe.
            account = await authGate.run(() => supabaseAuth.passwordLogin({ email, password }))
            if (!account) throw new HttpError(409, 'Un compte existe déjà avec cette adresse : connectez-vous avec son mot de passe.', {}, 'email_exists')
          }
          created = await repository.createUser({ email, name, supabaseUserId: account.id, intent: body.intent, emailHash: sha256(email) })
        } else {
          const passwordHash = await authGate.run(() => hashPassword(password))
          created = await repository.createUser({ email, name, passwordHash, intent: body.intent, emailHash: sha256(email) })
        }
        const issued = await issueSession(created.user, created.state)
        return sendJson(response, 201, issued.payload, { 'Set-Cookie': sessionCookie(issued.rawToken, Math.floor(sessionTtlMs / 1_000)) })
      }

      if (url.pathname === '/api/auth/login') {
        if (request.method !== 'POST') throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'POST, OPTIONS' })
        const body = await readJson(request, 16 * 1024)
        checkAuthAddress(request)
        const email = normalizeEmail(body.email)
        const password = validatePassword(body.password)
        authGlobalLimiter.check('all', 'Le service de connexion reçoit trop de demandes. Réessayez plus tard.')
        authLimiter.check(`${requestAddress(request, trustProxy)}\0${email}`, 'Trop de tentatives pour ce compte. Réessayez plus tard.')
        const user = supabaseAuth
          ? await supabaseLogin(email, password)
          : await localLogin(email, password)
        if (!user) throw new HttpError(401, 'E-mail ou mot de passe incorrect.')
        const sync = await repository.getSync(user.id)
        const issued = await issueSession(user, { revision: sync.revision, snapshot: sync.user, updatedAt: sync.updatedAt })
        return sendJson(response, 200, issued.payload, { 'Set-Cookie': sessionCookie(issued.rawToken, Math.floor(sessionTtlMs / 1_000)) })
      }

      if (url.pathname === '/api/auth/session') {
        if (request.method !== 'GET') throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'GET, OPTIONS' })
        const session = await authenticate(request)
        return sendJson(response, 200, sessionResponse(session, session.rawToken))
      }

      if (url.pathname === '/api/auth/logout') {
        if (request.method !== 'POST') throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'POST, OPTIONS' })
        const session = await authenticate(request)
        requireCsrf(request, session)
        await repository.deleteSession(session.tokenHash)
        return sendEmpty(response, 204, { 'Set-Cookie': clearSessionCookie() })
      }

      if (url.pathname === '/api/account/deletion-status') {
        if (request.method !== 'POST') throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'POST, OPTIONS' })
        const body = await readJson(request, 2 * 1024)
        if (!UUID_PATTERN.test(body.deletionId)) throw new HttpError(400, 'Identifiant de suppression invalide.')
        return sendJson(response, 200, { completed: await repository.deletionCompleted(body.deletionId) })
      }

      if (url.pathname === '/api/account') {
        if (request.method !== 'DELETE') throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'DELETE, OPTIONS' })
        const session = await authenticate(request)
        requireCsrf(request, session)
        const body = await readJson(request, 16 * 1024)
        if (!UUID_PATTERN.test(body.deletionId)) throw new HttpError(400, 'Identifiant de suppression invalide.')
        checkAuthAddress(request)
        authGlobalLimiter.check('all', 'Le service de connexion reçoit trop de demandes. Réessayez plus tard.')
        authLimiter.check(`${requestAddress(request, trustProxy)}\0${session.user.email}\0delete`, 'Trop de tentatives de suppression. Réessayez plus tard.')
        const password = validatePassword(body.password)
        const valid = await checkPassword(session.user, password)
        if (!valid) throw new HttpError(403, 'Mot de passe incorrect.', {}, 'invalid_password')
        const deleted = await repository.deleteUser(session.user.id, {
          deletionId: body.deletionId,
          emailHash: sha256(session.user.email),
        })
        await Promise.allSettled(deleted.photoFiles.map(removePhoto))
        return sendEmpty(response, 204, { 'Set-Cookie': clearSessionCookie() })
      }

      if (url.pathname === '/api/sync' && request.method === 'GET') {
        const session = await authenticate(request)
        const sync = await repository.getSync(session.user.id)
        return sendJson(response, 200, { ...sync, serverTime: new Date().toISOString() })
      }

      if (url.pathname === '/api/sync' && request.method === 'PUT') {
        const session = await authenticate(request)
        requireCsrf(request, session)
        const body = await readJson(request, jsonLimitBytes)
        if (!Number.isSafeInteger(body.baseRevision) || body.baseRevision < 0 || !UUID_PATTERN.test(body.mutationId)) throw new HttpError(400, 'Mutation de synchronisation invalide.')
        const snapshot = normalizeSnapshot(body.snapshot, session.user)
        const result = await repository.putSync(session.user.id, { baseRevision: body.baseRevision, mutationId: body.mutationId, snapshot })
        if (result.conflict) return sendJson(response, 409, { ...result, error: 'Conflit de synchronisation.' })
        return sendJson(response, 200, result)
      }

      if (url.pathname === '/api/sync/legacy-import') {
        if (request.method !== 'POST') throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'POST, OPTIONS' })
        const session = await authenticate(request)
        requireCsrf(request, session)
        const body = await readJson(request, jsonLimitBytes)
        const sourceId = cleanText(body.sourceId, 240, 'Identifiant de migration', { required: true })
        const snapshot = normalizeSnapshot(body.snapshot, session.user)
        const result = await repository.importLegacy(session.user.id, sourceId, snapshot)
        return sendJson(response, 200, result)
      }

      if (url.pathname === '/api/social/stories' && request.method === 'GET') {
        storyLimiter.check(requestAddress(request, trustProxy), 'Trop de consultations des stories.')
        await prune()
        const listed = await repository.listStories(new Date().toISOString(), maxStoriesReturned)
        return sendJson(response, 200, { stories: listed.rows.map(storyJson), hasMore: listed.hasMore, serverTime: new Date().toISOString() })
      }

      if (url.pathname === '/api/social/stories' && request.method === 'POST') {
        const session = await authenticate(request)
        requireCsrf(request, session)
        publishLimiter.check(session.user.id, 'Limite de publication atteinte.')
        const body = await readJson(request, jsonLimitBytes)
        const photo = decodePhotoDataUrl(body.photoDataUrl, photoLimitBytes)
        const caption = cleanText(body.caption, 280, 'Légende', { multiline: true })
        const recipeId = cleanText(body.recipeId, 180, 'Recette')
        const recipeCountry = recipeId ? cleanText(body.recipeCountry, 2, 'Pays de recette', { required: true }).toUpperCase() : ''
        const recipeTitle = recipeId ? cleanText(body.recipeTitle, 240, 'Titre de recette', { required: true }) : ''
        if (recipeId && (!RECIPE_ID.test(recipeId) || !KNOWN_COUNTRIES.has(recipeCountry) || !recipeId.startsWith(`${recipeCountry.toLowerCase()}-`))) throw new HttpError(400, 'Référence de recette invalide.')
        if (!recipeId && [body.recipeCountry, body.recipeTitle, body.sharedNote].some((value) => typeof value === 'string' && value.trim())) throw new HttpError(400, 'Une recette doit être associée avant de partager sa note.')
        const sharedNote = recipeId ? cleanText(body.sharedNote, 5_000, 'Note partagée', { multiline: true }) : ''
        if (sharedNote && body.shareNoteConsent !== true) throw new HttpError(400, 'Le partage de la note exige un consentement explicite.')
        const id = randomUUID()
        const photoFile = `${id}.${photo.extension}`
        const createdAt = new Date().toISOString()
        const story = {
          id, userId: session.user.id, authorName: session.user.name, photoFile,
          photoBytes: photo.buffer.length, contentType: `image/${photo.extension === 'jpg' ? 'jpeg' : photo.extension}`,
          caption, recipeId, recipeCountry, recipeTitle, sharedNote,
          sharedNoteConsentAt: sharedNote ? createdAt : null, createdAt,
          expiresAt: new Date(Date.parse(createdAt) + storyTtlMs).toISOString(),
        }
        let written = false
        try {
          await writeFile(join(uploadsDir, photoFile), photo.buffer, { flag: 'wx', mode: 0o600 })
          written = true
          const stored = await repository.createStory(story, { perAuthor: maxStoriesPerAuthor, total: maxStories, diskBytes: diskLimitBytes })
          return sendJson(response, 201, { story: storyJson(stored) })
        } catch (error) {
          if (written) await removePhoto(photoFile).catch(() => undefined)
          throw error
        }
      }

      const deleteMatch = /^\/api\/social\/stories\/([a-f0-9-]{36})$/.exec(url.pathname)
      if (deleteMatch && request.method === 'DELETE') {
        const session = await authenticate(request)
        requireCsrf(request, session)
        const story = await repository.deleteStory(deleteMatch[1], session.user.id)
        if (!story) throw new HttpError(404, 'Story introuvable ou non autorisée.')
        await removePhoto(story.photo_file).catch(() => undefined)
        return sendEmpty(response, 204)
      }

      if (url.pathname === '/api/social/stories') throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'GET, POST, OPTIONS' })

      if (url.pathname === '/api/social/posts' && request.method === 'GET') {
        storyLimiter.check(requestAddress(request, trustProxy), 'Trop de consultations des publications.')
        const beforeParam = url.searchParams.get('before')
        const before = beforeParam && Number.isFinite(Date.parse(beforeParam)) ? new Date(beforeParam).toISOString() : new Date(Date.now() + 60_000).toISOString()
        const requested = Number.parseInt(url.searchParams.get('limit') ?? '20', 10)
        const limit = Number.isFinite(requested) ? Math.min(50, Math.max(1, requested)) : 20
        const authorParam = url.searchParams.get('author')
        if (authorParam && !UUID_PATTERN.test(authorParam)) throw new HttpError(400, 'Auteur invalide.')
        const listed = await repository.listPosts(before, limit, authorParam || null)
        return sendJson(response, 200, { posts: listed.rows.map(postJson), hasMore: listed.hasMore, serverTime: new Date().toISOString() })
      }

      if (url.pathname === '/api/social/posts' && request.method === 'POST') {
        const session = await authenticate(request)
        requireCsrf(request, session)
        publishLimiter.check(session.user.id, 'Limite de publication atteinte.')
        const body = await readJson(request, jsonLimitBytes)
        const photo = decodePhotoDataUrl(body.photoDataUrl, photoLimitBytes, POST_PHOTO_RATIO)
        const caption = cleanText(body.caption, 2_200, 'Légende', { multiline: true })
        const recipeId = cleanText(body.recipeId, 180, 'Recette')
        const recipeCountry = recipeId ? cleanText(body.recipeCountry, 2, 'Pays de recette', { required: true }).toUpperCase() : ''
        const recipeTitle = recipeId ? cleanText(body.recipeTitle, 240, 'Titre de recette', { required: true }) : ''
        if (recipeId && (!RECIPE_ID.test(recipeId) || !KNOWN_COUNTRIES.has(recipeCountry) || !recipeId.startsWith(`${recipeCountry.toLowerCase()}-`))) throw new HttpError(400, 'Référence de recette invalide.')
        if (!recipeId && [body.recipeCountry, body.recipeTitle].some((value) => typeof value === 'string' && value.trim())) throw new HttpError(400, 'Référence de recette invalide.')
        const id = randomUUID()
        const photoFile = `${id}.${photo.extension}`
        const post = {
          id, userId: session.user.id, authorName: session.user.name, photoFile,
          photoBytes: photo.buffer.length, contentType: `image/${photo.extension === 'jpg' ? 'jpeg' : photo.extension}`,
          caption, recipeId, recipeCountry, recipeTitle, createdAt: new Date().toISOString(),
        }
        let written = false
        try {
          await writeFile(join(uploadsDir, photoFile), photo.buffer, { flag: 'wx', mode: 0o600 })
          written = true
          const stored = await repository.createPost(post, { perAuthor: maxPostsPerAuthor, diskBytes: postDiskLimitBytes })
          return sendJson(response, 201, { post: postJson(stored) })
        } catch (error) {
          if (written) await removePhoto(photoFile).catch(() => undefined)
          throw error
        }
      }

      const deletePostMatch = /^\/api\/social\/posts\/([a-f0-9-]{36})$/.exec(url.pathname)
      if (deletePostMatch && request.method === 'DELETE') {
        const session = await authenticate(request)
        requireCsrf(request, session)
        const post = await repository.deletePost(deletePostMatch[1], session.user.id)
        if (!post) throw new HttpError(404, 'Publication introuvable ou non autorisée.')
        await removePhoto(post.photo_file).catch(() => undefined)
        return sendEmpty(response, 204)
      }

      if (url.pathname === '/api/social/posts') throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'GET, POST, OPTIONS' })

      /* ---------- Interactions façon réseau photo : J'aime, commentaires, abonnements ---------- */
      if (url.pathname === '/api/social/engagement' && request.method === 'GET') {
        storyLimiter.check(requestAddress(request, trustProxy), 'Trop de consultations des publications.')
        const raw = (url.searchParams.get('targets') ?? '').split(',').filter(Boolean)
        if (raw.length > 60) throw new HttpError(400, 'Trop de publications demandées.')
        const targets = [...new Set(raw.map((value) => parseContentTarget(value).target))]
        const session = await optionalSession(request)
        return sendJson(response, 200, { engagement: await repository.engagement(targets, session?.user.id ?? null) })
      }

      if (url.pathname === '/api/social/likes' && (request.method === 'POST' || request.method === 'DELETE')) {
        const session = await authenticate(request)
        requireCsrf(request, session)
        interactionLimiter.check(session.user.id, 'Trop d’actions en peu de temps. Réessayez plus tard.')
        const body = request.method === 'POST' ? await readJson(request, 4_096) : { target: url.searchParams.get('target') }
        const { target } = await requireContentTarget(body.target)
        return sendJson(response, 200, { target, ...(await repository.setLike(target, session.user.id, request.method === 'POST')) })
      }

      if (url.pathname === '/api/social/comments' && request.method === 'GET') {
        storyLimiter.check(requestAddress(request, trustProxy), 'Trop de consultations des publications.')
        const { target } = parseContentTarget(url.searchParams.get('target'))
        const beforeParam = url.searchParams.get('before')
        const before = beforeParam && Number.isFinite(Date.parse(beforeParam)) ? new Date(beforeParam).toISOString() : new Date(Date.now() + 60_000).toISOString()
        const listed = await repository.listComments(target, before, 50)
        return sendJson(response, 200, { comments: listed.rows.map(commentJson), hasMore: listed.hasMore })
      }

      if (url.pathname === '/api/social/comments' && request.method === 'POST') {
        const session = await authenticate(request)
        requireCsrf(request, session)
        interactionLimiter.check(session.user.id, 'Trop d’actions en peu de temps. Réessayez plus tard.')
        const body = await readJson(request, 8_192)
        const { target } = await requireContentTarget(body.target)
        const text = cleanText(body.body, 1_000, 'Commentaire', { required: true, multiline: true })
        const stored = await repository.addComment({
          id: randomUUID(), target, userId: session.user.id, authorName: session.user.name, body: text, createdAt: new Date().toISOString(),
        }, maxCommentsPerTarget)
        return sendJson(response, 201, { comment: commentJson(stored) })
      }

      const deleteCommentMatch = /^\/api\/social\/comments\/([a-f0-9-]{36})$/.exec(url.pathname)
      if (deleteCommentMatch && request.method === 'DELETE') {
        const session = await authenticate(request)
        requireCsrf(request, session)
        const comment = await repository.deleteComment(deleteCommentMatch[1], session.user.id)
        if (!comment) throw new HttpError(404, 'Commentaire introuvable ou non autorisé.')
        return sendEmpty(response, 204)
      }

      if (url.pathname === '/api/social/follows' && request.method === 'GET') {
        const session = await authenticate(request)
        return sendJson(response, 200, { following: await repository.listFollowing(session.user.id) })
      }

      if (url.pathname === '/api/social/follows' && (request.method === 'POST' || request.method === 'DELETE')) {
        const session = await authenticate(request)
        requireCsrf(request, session)
        interactionLimiter.check(session.user.id, 'Trop d’actions en peu de temps. Réessayez plus tard.')
        const body = request.method === 'POST' ? await readJson(request, 4_096) : { target: url.searchParams.get('target') }
        const target = await requireFollowTarget(body.target, session.user.id)
        await repository.setFollow(session.user.id, target, request.method === 'POST', maxFollowing)
        return sendJson(response, 200, { target, following: request.method === 'POST', ...(await repository.followStats(target, null)) })
      }

      if (url.pathname === '/api/social/profile' && request.method === 'GET') {
        storyLimiter.check(requestAddress(request, trustProxy), 'Trop de consultations des publications.')
        const target = parseFollowTarget(url.searchParams.get('target'))
        const userId = target.startsWith('user:') ? target.slice(5) : null
        let name = null
        if (userId) {
          const summary = await repository.userSummary(userId)
          if (!summary) throw new HttpError(404, 'Profil introuvable.')
          name = summary.name
        }
        const session = await optionalSession(request)
        const stats = await repository.followStats(target, userId)
        const viewerFollows = session ? (await repository.listFollowing(session.user.id)).includes(target) : false
        return sendJson(response, 200, {
          target, name, followers: stats.followers, following: stats.following,
          posts: userId ? await repository.countPosts(userId) : null, viewerFollows,
        })
      }

      if (url.pathname === '/api/social/activity' && request.method === 'GET') {
        const session = await authenticate(request)
        const rows = await repository.activity(session.user.id, 60)
        return sendJson(response, 200, {
          activity: rows.map((row) => ({
            type: row.type, actorId: row.actor_id, actorName: row.actor_name,
            ...(row.post_id ? { postId: row.post_id, photoUrl: `/uploads/${row.photo_file}` } : {}),
            ...(row.body ? { body: row.body } : {}),
            createdAt: new Date(row.created_at).toISOString(),
          })),
        })
      }

      /* ---------- Signalements et modération ---------- */
      if (url.pathname === '/api/social/reports' && request.method === 'GET') {
        const session = await authenticate(request)
        return sendJson(response, 200, { targets: await repository.reportedTargets(session.user.id) })
      }

      if (url.pathname === '/api/social/reports' && request.method === 'POST') {
        const session = await authenticate(request)
        requireCsrf(request, session)
        interactionLimiter.check(session.user.id, 'Trop d’actions en peu de temps. Réessayez plus tard.')
        const body = await readJson(request, 4_096)
        const target = parseReportTarget(body.target)
        if (target === `user:${session.user.id}`) throw new HttpError(400, 'Vous ne pouvez pas signaler votre propre compte.')
        if (!REPORT_REASONS.has(body.reason)) throw new HttpError(400, 'Motif de signalement invalide.')
        const details = body.details === undefined || body.details === null || body.details === ''
          ? null
          : cleanText(body.details, 500, 'Précisions', { multiline: true })
        if (!(await repository.contentExists(target))) throw new HttpError(404, 'Ce contenu n’existe plus.')
        await repository.addReport({ id: randomUUID(), reporterId: session.user.id, target, reason: body.reason, details })
        return sendJson(response, 201, { target })
      }

      if (url.pathname === '/api/admin/status' && request.method === 'GET') {
        const session = await authenticate(request)
        return sendJson(response, 200, { admin: isAdmin(session) })
      }

      if (url.pathname === '/api/admin/reports' && request.method === 'GET') {
        const session = await authenticate(request)
        requireAdmin(session)
        return sendJson(response, 200, { reports: (await repository.openReports(100)).map(reportJson) })
      }

      if (url.pathname === '/api/admin/reports' && request.method === 'POST') {
        const session = await authenticate(request)
        requireCsrf(request, session)
        requireAdmin(session)
        const body = await readJson(request, 4_096)
        const target = parseReportTarget(body.target)
        if (!['retirer', 'garder'].includes(body.action)) throw new HttpError(400, 'Décision invalide.')
        if (body.action === 'retirer') {
          if (target.startsWith('user:')) throw new HttpError(400, 'Un compte ne se retire pas depuis les signalements.')
          const removed = await repository.removeContent(target)
          if (removed?.photoFile) await removePhoto(removed.photoFile).catch(() => undefined)
        }
        const resolution = body.action === 'retirer' ? 'retire' : 'conserve'
        const reports = await repository.resolveReports(target, resolution, session.user.id)
        return sendJson(response, 200, { target, resolution, reports })
      }

      if (['/api/social/reports', '/api/admin/status', '/api/admin/reports'].includes(url.pathname)) {
        throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'GET, POST, OPTIONS' })
      }

      if (['/api/social/engagement', '/api/social/likes', '/api/social/comments', '/api/social/follows', '/api/social/profile', '/api/social/activity'].includes(url.pathname)) {
        throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'GET, POST, DELETE, OPTIONS' })
      }

      if (url.pathname.startsWith('/api/')) throw new HttpError(404, 'Route API introuvable.')
      if (url.pathname.startsWith('/uploads/')) {
        if (!['GET', 'HEAD'].includes(request.method)) throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'GET, HEAD, OPTIONS' })
        return await serveUpload(response, url.pathname, request.method === 'HEAD')
      }
      if (!['GET', 'HEAD'].includes(request.method)) throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'GET, HEAD, OPTIONS' })
      return await serveStatic(request, response, url.pathname, request.method === 'HEAD')
    } catch (error) {
      if (response.headersSent || response.destroyed) return response.end()
      if (!(error instanceof HttpError)) console.error(error)
      return sendJson(response, error instanceof HttpError ? error.status : 500,
        { error: error instanceof HttpError ? error.message : 'Erreur interne du serveur.', ...(error instanceof HttpError && error.code ? { code: error.code } : {}) },
        error instanceof HttpError ? error.headers : {})
    }
  })

  server.requestTimeout = requestTimeoutMs
  server.headersTimeout = Math.min(10_000, requestTimeoutMs)
  server.keepAliveTimeout = 5_000
  server.maxHeadersCount = 100
  server.maxRequestsPerSocket = 1_000
  let cleanupPromise = Promise.resolve()
  const timer = setInterval(() => {
    cleanupPromise = cleanupPromise.then(prune).catch((error) => console.error('Nettoyage impossible', error))
  }, cleanupIntervalMs)
  timer.unref()

  return {
    server,
    repository,
    dataDir: resolvedDataDir,
    async listen(port = 8787, host = '127.0.0.1') {
      await new Promise((resolveListen, reject) => {
        server.once('error', reject)
        server.listen(port, host, () => { server.off('error', reject); resolveListen() })
      })
      return server.address()
    },
    async close() {
      clearInterval(timer)
      await cleanupPromise
      if (server.listening) await new Promise((resolveClose, reject) => server.close((error) => error ? reject(error) : resolveClose()))
      await repository.close()
    },
    prune,
  }
}
