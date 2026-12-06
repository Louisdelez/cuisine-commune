import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { createServer } from 'node:http'
import { lstat, mkdir, open, readFile, readdir, realpath, rename, unlink, writeFile } from 'node:fs/promises'
import { isIP } from 'node:net'
import { extname, join, resolve, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { HttpError } from './domain.mjs'

export const SOCIAL_STORY_TTL_MS = 24 * 60 * 60 * 1_000

const DEFAULT_JSON_LIMIT = 4 * 1024 * 1024
const DEFAULT_PHOTO_LIMIT = 2 * 1024 * 1024
const DEFAULT_SESSION_TTL_MS = 12 * 60 * 60 * 1_000
const DEFAULT_DISK_LIMIT_BYTES = 512 * 1024 * 1024
const DEFAULT_ACTIVE_STORIES_PER_AUTHOR = 30
const DEFAULT_MAX_ACTIVE_STORIES = 5_000
const DEFAULT_MAX_AUTHORS = 50_000
const DEFAULT_MAX_STORIES_RETURNED = 1_000
const DEFAULT_STATE_LIMIT_BYTES = 64 * 1024 * 1024
const DEFAULT_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1_000
const DEFAULT_RATE_LIMIT_KEYS = 10_000
const DEFAULT_REQUEST_TIMEOUT_MS = 20_000
const DEFAULT_HEADERS_TIMEOUT_MS = 10_000
const DEFAULT_MAX_CONCURRENT_UPLOADS = 16
const MAX_IMAGE_DIMENSION = 12_000
const MAX_IMAGE_PIXELS = 24_000_000
const KNOWN_COUNTRIES = new Set(['JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP'])
const UUID_PATTERN = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const SHA256_PATTERN = /^[a-f0-9]{64}$/
const PHOTO_FILE_PATTERN = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.(?:jpg|png|webp)$/
const RECIPE_ID_PATTERN = /^[a-z]{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/
const COUNTRY_RECIPE_PREFIX = new Map([...KNOWN_COUNTRIES].map((country) => [country, `${country.toLowerCase()}-`]))
const PHOTO_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
])
const STATIC_CONTENT_TYPES = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.webp', 'image/webp'],
  ['.woff2', 'font/woff2'],
  ['.webmanifest', 'application/manifest+json'],
])

// Même classe que le serveur principal : ses erreurs de validation (photo, format…)
// doivent y devenir des réponses 4xx et non des erreurs internes 500.

function cleanText(value, maximumLength, field, { required = false, singleLine = false } = {}) {
  if (value === undefined || value === null) {
    if (required) throw new HttpError(400, `${field} est requis.`)
    return ''
  }
  if (typeof value !== 'string') throw new HttpError(400, `${field} est invalide.`)
  const normalized = value
    .replace(singleLine ? /[\r\n\u2028\u2029]+/g : /\r\n?/g, singleLine ? ' ' : '\n')
    .trim()
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(normalized)) {
    throw new HttpError(400, `${field} contient des caractères non autorisés.`)
  }
  if (required && !normalized) throw new HttpError(400, `${field} est requis.`)
  if (normalized.length > maximumLength) throw new HttpError(400, `${field} dépasse ${maximumLength} caractères.`)
  return normalized
}

function positiveSafeInteger(value, field) {
  if (!Number.isSafeInteger(value) || value <= 0) throw new TypeError(`${field} doit être un entier strictement positif.`)
  return value
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex')
}

function createToken(secret, authorId, expiresAt) {
  const expiration = Math.floor(expiresAt / 1_000)
  const unsigned = `${authorId}.${expiration}`
  const signature = createHmac('sha256', secret).update(unsigned).digest('base64url')
  return `${unsigned}.${signature}`
}

function safeTokenEquals(left, right) {
  const leftBuffer = Buffer.from(left)
  const rightBuffer = Buffer.from(right)
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer)
}

function readJpegDimensions(buffer) {
  if (buffer.length < 8 || buffer[0] !== 0xff || buffer[1] !== 0xd8
    || buffer[buffer.length - 2] !== 0xff || buffer[buffer.length - 1] !== 0xd9) return null
  const frameMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf])
  let offset = 2
  let dimensions = null
  while (offset + 4 <= buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1
      continue
    }
    while (offset < buffer.length && buffer[offset] === 0xff) offset += 1
    const marker = buffer[offset]
    offset += 1
    if (marker === 0xd9) break
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue
    if (offset + 2 > buffer.length) return null
    const segmentLength = buffer.readUInt16BE(offset)
    if (segmentLength < 2 || offset + segmentLength > buffer.length) return null
    if (frameMarkers.has(marker)) {
      if (segmentLength < 7) return null
      dimensions = { width: buffer.readUInt16BE(offset + 5), height: buffer.readUInt16BE(offset + 3) }
    }
    if (marker === 0xda) return dimensions
    offset += segmentLength
  }
  return null
}

function readPngDimensions(buffer) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  if (buffer.length < 45 || !buffer.subarray(0, 8).equals(signature)) return null
  let offset = 8
  let dimensions = null
  let sawImageData = false
  let sawEnd = false
  while (offset + 12 <= buffer.length) {
    const chunkLength = buffer.readUInt32BE(offset)
    const chunkEnd = offset + 12 + chunkLength
    if (chunkEnd > buffer.length) return null
    const chunkType = buffer.toString('ascii', offset + 4, offset + 8)
    if (offset === 8 && (chunkType !== 'IHDR' || chunkLength !== 13)) return null
    if (chunkType === 'IHDR') {
      if (dimensions || chunkLength !== 13) return null
      dimensions = { width: buffer.readUInt32BE(offset + 8), height: buffer.readUInt32BE(offset + 12) }
    } else if (chunkType === 'IDAT') {
      sawImageData ||= chunkLength > 0
    } else if (chunkType === 'acTL') {
      return null
    } else if (chunkType === 'IEND') {
      if (chunkLength !== 0) return null
      sawEnd = true
      offset = chunkEnd
      break
    }
    offset = chunkEnd
  }
  return dimensions && sawImageData && sawEnd && offset === buffer.length ? dimensions : null
}

function readUint24LE(buffer, offset) {
  return buffer[offset] | (buffer[offset + 1] << 8) | (buffer[offset + 2] << 16)
}

function readWebpDimensions(buffer) {
  if (buffer.length < 30 || buffer.toString('ascii', 0, 4) !== 'RIFF'
    || buffer.toString('ascii', 8, 12) !== 'WEBP' || buffer.readUInt32LE(4) + 8 !== buffer.length) return null
  let offset = 12
  let dimensions = null
  let sawImagePayload = false
  while (offset + 8 <= buffer.length) {
    const chunk = buffer.toString('ascii', offset, offset + 4)
    const chunkLength = buffer.readUInt32LE(offset + 4)
    const dataOffset = offset + 8
    const chunkEnd = dataOffset + chunkLength
    const paddedEnd = chunkEnd + (chunkLength % 2)
    if (chunkEnd > buffer.length || paddedEnd > buffer.length) return null
    if (chunk === 'ANIM' || chunk === 'ANMF') return null
    if (chunk === 'VP8X') {
      if (offset !== 12 || dimensions || sawImagePayload || chunkLength !== 10 || (buffer[dataOffset] & 0x02) !== 0) return null
      dimensions = {
        width: readUint24LE(buffer, dataOffset + 4) + 1,
        height: readUint24LE(buffer, dataOffset + 7) + 1,
      }
    } else if (chunk === 'VP8L' && chunkLength >= 5 && buffer[dataOffset] === 0x2f) {
      if (sawImagePayload) return null
      const payloadDimensions = {
        width: 1 + buffer[dataOffset + 1] + ((buffer[dataOffset + 2] & 0x3f) << 8),
        height: 1 + (buffer[dataOffset + 2] >> 6) + (buffer[dataOffset + 3] << 2) + ((buffer[dataOffset + 4] & 0x0f) << 10),
      }
      if (dimensions && (dimensions.width !== payloadDimensions.width || dimensions.height !== payloadDimensions.height)) return null
      dimensions = payloadDimensions
      sawImagePayload = true
    } else if (chunk === 'VP8 ' && chunkLength >= 10
      && buffer[dataOffset + 3] === 0x9d && buffer[dataOffset + 4] === 0x01 && buffer[dataOffset + 5] === 0x2a) {
      if (sawImagePayload) return null
      const payloadDimensions = {
        width: buffer.readUInt16LE(dataOffset + 6) & 0x3fff,
        height: buffer.readUInt16LE(dataOffset + 8) & 0x3fff,
      }
      if (dimensions && (dimensions.width !== payloadDimensions.width || dimensions.height !== payloadDimensions.height)) return null
      dimensions = payloadDimensions
      sawImagePayload = true
    }
    offset = paddedEnd
  }
  return offset === buffer.length && sawImagePayload ? dimensions : null
}

/** Formats acceptés : stories verticales 9:16, publications 4:5. */
export const STORY_PHOTO_RATIO = 9 / 16
export const POST_PHOTO_RATIO = 4 / 5

export function inspectPhotoBuffer(fileName, buffer, ratios = [STORY_PHOTO_RATIO]) {
  const dimensions = fileName.endsWith('.png')
    ? readPngDimensions(buffer)
    : fileName.endsWith('.webp')
      ? readWebpDimensions(buffer)
      : fileName.endsWith('.jpg')
        ? readJpegDimensions(buffer)
        : null
  if (!dimensions || !dimensions.width || !dimensions.height
    || dimensions.width > MAX_IMAGE_DIMENSION || dimensions.height > MAX_IMAGE_DIMENSION
    || dimensions.width * dimensions.height > MAX_IMAGE_PIXELS
    || !ratios.some((ratio) => Math.abs(dimensions.width / dimensions.height - ratio) <= 0.01)) return null
  return {
    ...dimensions,
    contentType: fileName.endsWith('.png') ? 'image/png' : fileName.endsWith('.webp') ? 'image/webp' : 'image/jpeg',
  }
}

export function decodePhotoDataUrl(value, maximumBytes, ratio = STORY_PHOTO_RATIO) {
  if (typeof value !== 'string') throw new HttpError(400, 'La photo est requise.')
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([a-zA-Z0-9+/=\r\n]+)$/.exec(value)
  if (!match || !PHOTO_TYPES.has(match[1])) throw new HttpError(400, 'Format de photo non pris en charge.')
  const encoded = match[2].replace(/[\r\n]/g, '')
  if (encoded.length > Math.ceil(maximumBytes * 4 / 3) + 8) throw new HttpError(413, 'La photo est trop volumineuse.')
  if (encoded.length % 4 !== 0
    || !/^(?:[a-zA-Z0-9+/]{4})*(?:[a-zA-Z0-9+/]{2}==|[a-zA-Z0-9+/]{3}=)?$/.test(encoded)) {
    throw new HttpError(400, 'Encodage de photo invalide.')
  }
  const buffer = Buffer.from(encoded, 'base64')
  if (buffer.toString('base64') !== encoded) throw new HttpError(400, 'Encodage de photo invalide.')
  if (!buffer.length || buffer.length > maximumBytes) throw new HttpError(413, 'La photo est trop volumineuse.')
  const dimensions = match[1] === 'image/png'
    ? readPngDimensions(buffer)
    : match[1] === 'image/jpeg'
      ? readJpegDimensions(buffer)
      : readWebpDimensions(buffer)
  if (!dimensions) throw new HttpError(400, 'Le contenu envoyé n’est pas une image valide.')
  if (!dimensions.width || !dimensions.height
    || dimensions.width > MAX_IMAGE_DIMENSION || dimensions.height > MAX_IMAGE_DIMENSION
    || dimensions.width * dimensions.height > MAX_IMAGE_PIXELS) {
    throw new HttpError(400, 'Les dimensions de cette image ne sont pas prises en charge.')
  }
  if (Math.abs(dimensions.width / dimensions.height - ratio) > 0.01) {
    throw new HttpError(400, ratio === STORY_PHOTO_RATIO
      ? 'La photo de story doit être au format vertical 9:16.'
      : 'La photo de publication doit être au format 4:5.')
  }
  return { buffer, extension: PHOTO_TYPES.get(match[1]), ...dimensions }
}

async function readJson(request, maximumBytes) {
  const mediaType = String(request.headers['content-type'] ?? '').split(';', 1)[0].trim().toLowerCase()
  if (mediaType !== 'application/json') throw new HttpError(415, 'Le corps doit être envoyé en JSON.')
  const declaredLength = Number(request.headers['content-length'])
  if (Number.isFinite(declaredLength) && declaredLength > maximumBytes) throw new HttpError(413, 'Requête trop volumineuse.')
  let size = 0
  let exceeded = false
  const chunks = []
  for await (const chunk of request) {
    size += chunk.length
    if (size > maximumBytes) {
      exceeded = true
      continue
    }
    chunks.push(chunk)
  }
  if (exceeded) throw new HttpError(413, 'Requête trop volumineuse.')
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new HttpError(400, 'Le corps JSON doit être un objet.')
    return parsed
  } catch (error) {
    if (error instanceof HttpError) throw error
    throw new HttpError(400, 'Corps JSON invalide.')
  }
}

function sendJson(response, status, value, extraHeaders = {}) {
  const body = JSON.stringify(value)
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  })
  response.end(body)
}

function sendEmpty(response, status, extraHeaders = {}) {
  response.writeHead(status, { 'Cache-Control': 'no-store', ...extraHeaders })
  response.end()
}

function defaultAllowedOrigins() {
  const configured = process.env.CUISINE_COMMUNE_ALLOWED_ORIGINS ?? process.env.MIATLAS_ALLOWED_ORIGINS
  if (configured !== undefined) return configured.split(',').map((origin) => origin.trim()).filter(Boolean)
  return [
    'http://127.0.0.1:4173',
    'http://localhost:4173',
    'http://127.0.0.1:5173',
    'http://localhost:5173',
  ]
}

function defaultConnectOrigins() {
  const configured = process.env.CUISINE_COMMUNE_SOCIAL_API_ORIGINS
    ?? process.env.CUISINE_COMMUNE_SOCIAL_API_ORIGIN
    ?? process.env.MIATLAS_SOCIAL_API_ORIGINS
    ?? process.env.MIATLAS_SOCIAL_API_ORIGIN
  if (configured !== undefined) return configured.split(',').map((origin) => origin.trim()).filter(Boolean)
  const viteApiUrl = process.env.VITE_SOCIAL_API_URL?.trim()
  return viteApiUrl && !viteApiUrl.startsWith('/') ? [viteApiUrl] : []
}

function isSecureRequest(request, trustProxy) {
  if (request.socket.encrypted) return true
  return trustProxy && firstForwardedValue(request.headers['x-forwarded-proto']).toLowerCase() === 'https'
}

function applyCommonHeaders(request, response, trustProxy, contentSecurityPolicy) {
  response.setHeader('Cross-Origin-Resource-Policy', 'same-site')
  response.setHeader('Content-Security-Policy', contentSecurityPolicy)
  response.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()')
  response.setHeader('Referrer-Policy', 'no-referrer')
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('X-Frame-Options', 'DENY')
  if (isSecureRequest(request, trustProxy)) response.setHeader('Strict-Transport-Security', 'max-age=31536000')
}

function normalizeAllowedOrigins(origins) {
  if (!Array.isArray(origins)) throw new TypeError('allowedOrigins doit être une liste.')
  return new Set(origins.map((candidate) => {
    if (typeof candidate !== 'string' || !candidate.trim()) throw new TypeError('Une origine CORS est invalide.')
    const parsed = new URL(candidate.trim())
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password
      || parsed.pathname !== '/' || parsed.search || parsed.hash) {
      throw new TypeError(`Origine CORS invalide : ${candidate}`)
    }
    return parsed.origin
  }))
}

function normalizeConnectOrigins(origins) {
  if (!Array.isArray(origins)) throw new TypeError('connectOrigins doit être une liste.')
  return new Set(origins.map((candidate) => {
    if (typeof candidate !== 'string' || !candidate.trim()) throw new TypeError('Une origine de connexion est invalide.')
    const parsed = new URL(candidate.trim())
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
      throw new TypeError(`Origine de connexion invalide : ${candidate}`)
    }
    return parsed.origin
  }))
}

function firstForwardedValue(value) {
  return String(value ?? '').split(',')[0].trim()
}

function effectiveRequestOrigin(request, trustProxy) {
  const host = trustProxy
    ? firstForwardedValue(request.headers['x-forwarded-host']) || request.headers.host
    : request.headers.host
  const forwardedProtocol = trustProxy ? firstForwardedValue(request.headers['x-forwarded-proto']).toLowerCase() : ''
  const protocol = forwardedProtocol || (request.socket.encrypted ? 'https' : 'http')
  if (!host || !['http', 'https'].includes(protocol) || /[\s/\\]/.test(host)) return null
  try {
    return new URL(`${protocol}://${host}`).origin
  } catch {
    return null
  }
}

function applyCors(request, response, allowedOrigins, trustProxy) {
  const origin = request.headers.origin
  if (!origin) return true
  let normalizedOrigin
  try {
    const parsed = new URL(origin)
    normalizedOrigin = parsed.origin === origin && ['http:', 'https:'].includes(parsed.protocol) ? parsed.origin : null
  } catch {
    normalizedOrigin = null
  }
  if (!normalizedOrigin
    || (normalizedOrigin !== effectiveRequestOrigin(request, trustProxy) && !allowedOrigins.has(normalizedOrigin))) return false
  response.setHeader('Access-Control-Allow-Origin', normalizedOrigin)
  response.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type')
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
  response.setHeader('Access-Control-Expose-Headers', 'Retry-After')
  response.setHeader('Access-Control-Max-Age', '600')
  response.setHeader('Vary', 'Origin')
  return true
}

function storedText(value, maximumLength, field, { allowEmpty = false, multiline = false } = {}) {
  if (typeof value !== 'string' || value.length > maximumLength || (!allowEmpty && !value.trim())
    || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) {
    throw new TypeError(`${field} invalide dans l’état social.`)
  }
  if (!multiline && /[\r\n\u2028\u2029]/.test(value)) throw new TypeError(`${field} invalide dans l’état social.`)
  return value
}

function storedDate(value, field) {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) throw new TypeError(`${field} invalide dans l’état social.`)
  return new Date(value).toISOString()
}

function createInitialState() {
  return {
    version: 1,
    serverSecret: randomBytes(48).toString('base64url'),
    authors: [],
    stories: [],
  }
}

function normalizeState(candidate, storyTtlMs) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)
    || candidate.version !== 1 || !Array.isArray(candidate.authors) || !Array.isArray(candidate.stories)
    || typeof candidate.serverSecret !== 'string' || !/^[a-zA-Z0-9_-]{43,128}$/.test(candidate.serverSecret)) {
    throw new TypeError('Structure de l’état social invalide.')
  }
  const authorIds = new Set()
  const authorCredentials = new Set()
  const authors = candidate.authors.map((author) => {
    if (!author || typeof author !== 'object' || Array.isArray(author) || !UUID_PATTERN.test(author.id)
      || !SHA256_PATTERN.test(author.profileKey) || !SHA256_PATTERN.test(author.secretHash)) {
      throw new TypeError('Auteur invalide dans l’état social.')
    }
    const credentialKey = `${author.profileKey}:${author.secretHash}`
    if (authorIds.has(author.id) || authorCredentials.has(credentialKey)) throw new TypeError('Auteur dupliqué dans l’état social.')
    authorIds.add(author.id)
    authorCredentials.add(credentialKey)
    return {
      id: author.id,
      profileKey: author.profileKey,
      secretHash: author.secretHash,
      displayName: storedText(author.displayName, 60, 'Nom de profil'),
      createdAt: storedDate(author.createdAt, 'Date de création du profil'),
      updatedAt: storedDate(author.updatedAt, 'Date de modification du profil'),
    }
  })
  const storyIds = new Set()
  const photoFiles = new Set()
  const stories = candidate.stories.map((story) => {
    if (!story || typeof story !== 'object' || Array.isArray(story) || !UUID_PATTERN.test(story.id)
      || !authorIds.has(story.authorId) || !PHOTO_FILE_PATTERN.test(story.photoFile)
      || !story.photoFile.startsWith(`${story.id}.`)) {
      throw new TypeError('Story invalide dans l’état social.')
    }
    if (storyIds.has(story.id) || photoFiles.has(story.photoFile)) throw new TypeError('Story dupliquée dans l’état social.')
    storyIds.add(story.id)
    photoFiles.add(story.photoFile)
    const createdAt = storedDate(story.createdAt, 'Date de création de la story')
    const storedExpiresAt = storedDate(story.expiresAt, 'Date d’expiration de la story')
    if (Date.parse(createdAt) > Date.now() + 5 * 60 * 1_000 || Date.parse(storedExpiresAt) <= Date.parse(createdAt)) {
      throw new TypeError('Expiration de story invalide.')
    }
    const expiresAt = new Date(Math.min(Date.parse(storedExpiresAt), Date.parse(createdAt) + storyTtlMs)).toISOString()
    const caption = storedText(story.caption ?? '', 280, 'Légende', { allowEmpty: true, multiline: true })
    const recipeId = story.recipeId === undefined ? '' : storedText(story.recipeId, 180, 'Recette')
    const recipeCountry = story.recipeCountry === undefined ? '' : storedText(story.recipeCountry, 2, 'Pays de recette')
    const recipeTitle = story.recipeTitle === undefined ? '' : storedText(story.recipeTitle, 240, 'Titre de recette')
    if (recipeId && (!KNOWN_COUNTRIES.has(recipeCountry) || !RECIPE_ID_PATTERN.test(recipeId)
      || !recipeId.startsWith(COUNTRY_RECIPE_PREFIX.get(recipeCountry)) || !recipeTitle)) {
      throw new TypeError('Référence de recette invalide dans l’état social.')
    }
    if (!recipeId && (recipeCountry || recipeTitle || story.sharedNote)) throw new TypeError('Référence de recette incomplète dans l’état social.')
    const sharedNote = story.sharedNote === undefined ? '' : storedText(story.sharedNote, 5_000, 'Note partagée', { allowEmpty: true, multiline: true })
    const photoBytes = Number.isSafeInteger(story.photoBytes) && story.photoBytes > 0 ? story.photoBytes : 0
    return {
      id: story.id,
      authorId: story.authorId,
      authorName: storedText(story.authorName, 60, 'Auteur de story'),
      photoFile: story.photoFile,
      photoBytes,
      caption,
      ...(recipeId ? { recipeId, recipeCountry, recipeTitle } : {}),
      ...(sharedNote ? { sharedNote } : {}),
      createdAt,
      expiresAt,
    }
  })
  return {
    version: 1,
    serverSecret: candidate.serverSecret,
    authors,
    stories,
  }
}

function createRateLimiter({ maximum, windowMs, maxKeys }) {
  const entries = new Map()
  const prune = (now = Date.now()) => {
    for (const [key, entry] of entries) {
      if (entry.startedAt + windowMs <= now) entries.delete(key)
    }
  }
  const check = (key, message, now = Date.now()) => {
    let entry = entries.get(key)
    if (!entry || entry.startedAt + windowMs <= now) {
      if (!entry && entries.size >= maxKeys) prune(now)
      if (!entry && entries.size >= maxKeys) {
        const nextReset = Math.min(...[...entries.values()].map((candidate) => candidate.startedAt + windowMs))
        const retryAfter = Math.max(1, Math.ceil((nextReset - now) / 1_000))
        throw new HttpError(429, 'Trop de clients actifs. Réessayez plus tard.', { 'Retry-After': String(retryAfter) })
      }
      entry = { count: 0, startedAt: now }
      entries.set(key, entry)
    }
    if (entry.count >= maximum) {
      const retryAfter = Math.max(1, Math.ceil((entry.startedAt + windowMs - now) / 1_000))
      throw new HttpError(429, message, { 'Retry-After': String(retryAfter) })
    }
    entry.count += 1
  }
  return { check, prune }
}

function publicStory(story) {
  return {
    id: story.id,
    authorId: story.authorId,
    authorName: story.authorName,
    photoUrl: `/uploads/${story.photoFile}`,
    caption: story.caption,
    ...(story.recipeId ? {
      recipeId: story.recipeId,
      recipeCountry: story.recipeCountry,
      recipeTitle: story.recipeTitle,
    } : {}),
    ...(story.sharedNote ? { sharedNote: story.sharedNote } : {}),
    createdAt: story.createdAt,
    expiresAt: story.expiresAt,
  }
}

export async function createSocialServer({
  dataDir = resolve('server/data'),
  distDir = resolve('dist'),
  allowedOrigins = defaultAllowedOrigins(),
  connectOrigins = defaultConnectOrigins(),
  trustProxy = false,
  storyTtlMs = SOCIAL_STORY_TTL_MS,
  jsonLimitBytes = DEFAULT_JSON_LIMIT,
  photoLimitBytes = DEFAULT_PHOTO_LIMIT,
  sessionTtlMs = DEFAULT_SESSION_TTL_MS,
  diskLimitBytes = DEFAULT_DISK_LIMIT_BYTES,
  maxActiveStoriesPerAuthor = DEFAULT_ACTIVE_STORIES_PER_AUTHOR,
  maxActiveStories = DEFAULT_MAX_ACTIVE_STORIES,
  maxAuthors = DEFAULT_MAX_AUTHORS,
  maxStoriesReturned = DEFAULT_MAX_STORIES_RETURNED,
  stateLimitBytes = DEFAULT_STATE_LIMIT_BYTES,
  sessionRateLimit = 60,
  publishRateLimit = 30,
  storyReadRateLimit = 600,
  rateLimitWindowMs = DEFAULT_RATE_LIMIT_WINDOW_MS,
  maxRateLimitKeys = DEFAULT_RATE_LIMIT_KEYS,
  requestTimeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
  headersTimeoutMs = DEFAULT_HEADERS_TIMEOUT_MS,
  maxConcurrentUploads = DEFAULT_MAX_CONCURRENT_UPLOADS,
  cleanupIntervalMs = 60_000,
} = {}) {
  const normalizedAllowedOrigins = normalizeAllowedOrigins(allowedOrigins)
  const normalizedConnectOrigins = normalizeConnectOrigins(connectOrigins)
  const connectSources = [...normalizedConnectOrigins].join(' ')
  const contentSecurityPolicy = [
    "default-src 'self'",
    "base-uri 'self'",
    `connect-src 'self'${connectSources ? ` ${connectSources}` : ''}`,
    "font-src 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "img-src 'self' data: blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "worker-src 'self' blob:",
  ].join('; ')
  if (typeof trustProxy !== 'boolean') throw new TypeError('trustProxy doit être un booléen.')
  positiveSafeInteger(storyTtlMs, 'storyTtlMs')
  positiveSafeInteger(jsonLimitBytes, 'jsonLimitBytes')
  positiveSafeInteger(photoLimitBytes, 'photoLimitBytes')
  positiveSafeInteger(sessionTtlMs, 'sessionTtlMs')
  positiveSafeInteger(diskLimitBytes, 'diskLimitBytes')
  positiveSafeInteger(maxActiveStoriesPerAuthor, 'maxActiveStoriesPerAuthor')
  positiveSafeInteger(maxActiveStories, 'maxActiveStories')
  positiveSafeInteger(maxAuthors, 'maxAuthors')
  positiveSafeInteger(maxStoriesReturned, 'maxStoriesReturned')
  positiveSafeInteger(stateLimitBytes, 'stateLimitBytes')
  positiveSafeInteger(sessionRateLimit, 'sessionRateLimit')
  positiveSafeInteger(publishRateLimit, 'publishRateLimit')
  positiveSafeInteger(storyReadRateLimit, 'storyReadRateLimit')
  positiveSafeInteger(rateLimitWindowMs, 'rateLimitWindowMs')
  positiveSafeInteger(maxRateLimitKeys, 'maxRateLimitKeys')
  positiveSafeInteger(requestTimeoutMs, 'requestTimeoutMs')
  positiveSafeInteger(headersTimeoutMs, 'headersTimeoutMs')
  positiveSafeInteger(maxConcurrentUploads, 'maxConcurrentUploads')
  positiveSafeInteger(cleanupIntervalMs, 'cleanupIntervalMs')
  if (headersTimeoutMs > requestTimeoutMs) throw new TypeError('headersTimeoutMs ne peut pas dépasser requestTimeoutMs.')
  if (storyTtlMs > SOCIAL_STORY_TTL_MS) throw new TypeError('storyTtlMs ne peut pas dépasser 24 heures.')
  const resolvedDataDir = resolve(dataDir)
  const resolvedDistDir = resolve(distDir)
  if (resolvedDataDir === resolvedDistDir || resolvedDataDir.startsWith(`${resolvedDistDir}${sep}`)) {
    throw new TypeError('dataDir doit être placé hors du répertoire statique distDir.')
  }
  const uploadsDir = join(resolvedDataDir, 'uploads')
  const statePath = join(resolvedDataDir, 'social-state.json')
  await mkdir(uploadsDir, { recursive: true })
  const uploadsStats = await lstat(uploadsDir)
  if (!uploadsStats.isDirectory() || uploadsStats.isSymbolicLink()) {
    throw new TypeError('Le répertoire des uploads sociaux est invalide.')
  }

  let state
  try {
    const stateStats = await lstat(statePath)
    if (!stateStats.isFile() || stateStats.size > stateLimitBytes) throw new TypeError('Le fichier d’état social est trop volumineux ou invalide.')
    const storedState = await readFile(statePath)
    if (storedState.length > stateLimitBytes) throw new TypeError('Le fichier d’état social est trop volumineux.')
    state = normalizeState(JSON.parse(storedState.toString('utf8')), storyTtlMs)
    if (state.authors.length > maxAuthors || state.stories.length > maxActiveStories) {
      throw new TypeError('L’état social dépasse les limites configurées.')
    }
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      throw new Error(`L’état social ${statePath} est illisible ou corrompu. Une intervention est requise avant de redémarrer.`, { cause: error })
    }
    state = createInitialState()
  }

  let mutationQueue = Promise.resolve()
  const persistState = async () => {
    const serialized = `${JSON.stringify(state, null, 2)}\n`
    if (Buffer.byteLength(serialized) > stateLimitBytes) throw new HttpError(507, 'Le stockage des métadonnées sociales est plein.')
    const temporaryPath = `${statePath}.${process.pid}.${randomUUID()}.tmp`
    let temporaryFile
    try {
      temporaryFile = await open(temporaryPath, 'wx', 0o600)
      await temporaryFile.writeFile(serialized)
      await temporaryFile.sync()
      await temporaryFile.close()
      temporaryFile = null
      await rename(temporaryPath, statePath)
      let directory
      try {
        directory = await open(resolvedDataDir, 'r')
        await directory.sync()
      } catch (syncError) {
        console.error('Synchronisation du répertoire d’état impossible', syncError)
      } finally {
        if (directory) {
          await directory.close().catch((closeError) => {
            console.error('Fermeture du répertoire d’état impossible', closeError)
          })
        }
      }
    } catch (error) {
      if (temporaryFile) await temporaryFile.close().catch(() => undefined)
      await unlink(temporaryPath).catch((cleanupError) => {
        if (cleanupError?.code !== 'ENOENT') console.error('Suppression d’un état temporaire impossible', cleanupError)
      })
      throw error
    }
  }
  const serialize = (operation) => {
    const result = mutationQueue.then(operation)
    mutationQueue = result.catch(() => undefined)
    return result
  }
  const mutateState = async (operation) => {
    const snapshot = structuredClone(state)
    try {
      return await operation()
    } catch (error) {
      state = snapshot
      throw error
    }
  }
  const mutate = (operation) => serialize(() => mutateState(operation))

  const removePhoto = async (fileName) => {
    try {
      await unlink(join(uploadsDir, fileName))
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }
  }

  const logRemovalFailures = (results, message) => {
    results.forEach((result) => {
      if (result.status === 'rejected') console.error(message, result.reason)
    })
  }

  const pruneExpired = (now = Date.now()) => serialize(async () => {
    const expired = state.stories.filter((story) => Date.parse(story.expiresAt) <= now)
    if (!expired.length) return 0
    await mutateState(async () => {
      const matches = state.stories.filter((story) => Date.parse(story.expiresAt) <= now)
      state.stories = state.stories.filter((story) => Date.parse(story.expiresAt) > now)
      await persistState()
      return matches.length
    })
    const removals = await Promise.allSettled(expired.map((story) => removePhoto(story.photoFile)))
    logRemovalFailures(removals, 'Suppression d’une photo expirée impossible')
    return expired.length
  })

  const reconcileUploads = () => serialize(async () => {
    const invalid = await mutateState(async () => {
      const entries = await readdir(uploadsDir, { withFileTypes: true })
      const regularFiles = new Set(entries.filter((entry) => entry.isFile()).map((entry) => entry.name))
      const matches = []
      let metadataChanged = false
      for (const story of state.stories) {
        if (!regularFiles.has(story.photoFile)) {
          matches.push(story)
          continue
        }
        try {
          const filePath = join(uploadsDir, story.photoFile)
          const file = await lstat(filePath)
          const buffer = file.isFile() && file.size > 0 && file.size <= photoLimitBytes ? await readFile(filePath) : null
          if (!buffer || buffer.length !== file.size || !inspectPhotoBuffer(story.photoFile, buffer)) matches.push(story)
          else if (story.photoBytes !== file.size) {
            story.photoBytes = file.size
            metadataChanged = true
          }
        } catch {
          matches.push(story)
        }
      }
      if (matches.length) {
        const invalidIds = new Set(matches.map((story) => story.id))
        state.stories = state.stories.filter((story) => !invalidIds.has(story.id))
      }
      if (matches.length || metadataChanged) await persistState()
      return matches
    })
    const removals = await Promise.allSettled(invalid.map((story) => removePhoto(story.photoFile)))
    logRemovalFailures(removals, 'Suppression d’une photo invalide impossible')
    return invalid.length
  })

  const pruneOrphanUploads = () => serialize(async () => {
    const activeFiles = new Set(state.stories.map((story) => story.photoFile))
    const files = await readdir(uploadsDir)
    const orphanFiles = files.filter((fileName) => PHOTO_FILE_PATTERN.test(fileName) && !activeFiles.has(fileName))
    const removals = await Promise.allSettled(orphanFiles.map(removePhoto))
    logRemovalFailures(removals, 'Suppression d’une photo orpheline impossible')
    return orphanFiles.length
  })

  await persistState()
  await pruneExpired()
  await reconcileUploads()
  await pruneOrphanUploads()

  const authenticate = async (request) => {
    const authorization = request.headers.authorization
    if (typeof authorization !== 'string' || authorization.length > 512 || !/^Bearer /i.test(authorization)) {
      throw new HttpError(401, 'Authentification communautaire requise.', { 'WWW-Authenticate': 'Bearer' })
    }
    const token = authorization.slice(7).trim()
    const parts = token.split('.')
    if (parts.length !== 3 || !UUID_PATTERN.test(parts[0]) || !/^\d{1,12}$/.test(parts[1]) || !/^[a-zA-Z0-9_-]{43}$/.test(parts[2])) {
      throw new HttpError(401, 'Session communautaire invalide.', { 'WWW-Authenticate': 'Bearer' })
    }
    const [authorId, expirationValue] = parts
    const expiresAt = Number(expirationValue) * 1_000
    if (!Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) {
      throw new HttpError(401, 'Session communautaire expirée.', { 'WWW-Authenticate': 'Bearer' })
    }
    return serialize(() => {
      const expected = createToken(state.serverSecret, authorId, expiresAt)
      if (!safeTokenEquals(token, expected)) throw new HttpError(401, 'Session communautaire invalide.', { 'WWW-Authenticate': 'Bearer' })
      const author = state.authors.find((candidate) => candidate.id === authorId)
      if (!author) throw new HttpError(401, 'Profil communautaire introuvable.', { 'WWW-Authenticate': 'Bearer' })
      return { ...author }
    })
  }

  const sessionLimiter = createRateLimiter({ maximum: sessionRateLimit, windowMs: rateLimitWindowMs, maxKeys: maxRateLimitKeys })
  const publishLimiter = createRateLimiter({ maximum: publishRateLimit, windowMs: rateLimitWindowMs, maxKeys: maxRateLimitKeys })
  const storyReadLimiter = createRateLimiter({ maximum: storyReadRateLimit, windowMs: rateLimitWindowMs, maxKeys: maxRateLimitKeys })
  let activeUploadRequests = 0
  const requestAddress = (request) => {
    if (trustProxy) {
      // Nginx Proxy Manager ecrase X-Real-IP avec l'adresse de son pair. Cela
      // evite qu'un client choisisse sa cle de quota avec un X-Forwarded-For
      // arbitraire. Le fallback conserve la compatibilite avec les proxys qui
      // ne fournissent que X-Forwarded-For.
      const realAddress = firstForwardedValue(request.headers['x-real-ip'])
      if (isIP(realAddress)) return realAddress
      const forwardedAddress = firstForwardedValue(request.headers['x-forwarded-for'])
      if (isIP(forwardedAddress)) return forwardedAddress
    }
    return request.socket.remoteAddress ?? 'unknown'
  }

  const serveUpload = async (response, pathname, headOnly = false) => {
    const fileName = pathname.slice('/uploads/'.length)
    if (!PHOTO_FILE_PATTERN.test(fileName)) throw new HttpError(404, 'Photo introuvable.')
    const activeStory = await serialize(() => state.stories.some(
      (story) => story.photoFile === fileName && Date.parse(story.expiresAt) > Date.now(),
    ))
    if (!activeStory) throw new HttpError(404, 'Photo introuvable.')
    const filePath = join(uploadsDir, fileName)
    let buffer
    try {
      const file = await lstat(filePath)
      if (!file.isFile() || file.size <= 0 || file.size > photoLimitBytes) throw new Error('invalid upload file')
      buffer = await readFile(filePath)
    } catch {
      throw new HttpError(404, 'Photo introuvable.')
    }
    const metadata = inspectPhotoBuffer(fileName, buffer)
    if (!metadata) throw new HttpError(404, 'Photo introuvable.')
    response.writeHead(200, {
      'Cache-Control': 'no-store',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'Content-Type': metadata.contentType,
      'Content-Length': buffer.length,
    })
    response.end(headOnly ? undefined : buffer)
  }

  const serveStatic = async (request, response, pathname, headOnly = false) => {
    const inspectStaticFile = async (candidatePath) => {
      const [file, canonicalRoot, canonicalPath] = await Promise.all([
        lstat(candidatePath),
        realpath(resolvedDistDir),
        realpath(candidatePath),
      ])
      if (!file.isFile() || file.isSymbolicLink()
        || (canonicalPath !== canonicalRoot && !canonicalPath.startsWith(`${canonicalRoot}${sep}`))) {
        throw new Error('not a safe static file')
      }
      return { file, canonicalPath }
    }
    let requested
    try {
      requested = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '')
    } catch {
      throw new HttpError(400, 'Chemin invalide.')
    }
    if (!requested || requested.includes('\0')) throw new HttpError(400, 'Chemin invalide.')
    let filePath = resolve(resolvedDistDir, requested)
    if (filePath !== resolvedDistDir && !filePath.startsWith(`${resolvedDistDir}${sep}`)) throw new HttpError(404, 'Fichier introuvable.')
    let file
    try {
      const inspected = await inspectStaticFile(filePath)
      file = inspected.file
      filePath = inspected.canonicalPath
    } catch {
      const acceptsHtml = String(request.headers.accept ?? '')
        .split(',')
        .some((value) => value.trim().split(';', 1)[0].toLowerCase() === 'text/html')
      if (extname(requested) || !acceptsHtml) throw new HttpError(404, 'Fichier introuvable.')
      filePath = join(resolvedDistDir, 'index.html')
      try {
        const inspected = await inspectStaticFile(filePath)
        file = inspected.file
        filePath = inspected.canonicalPath
      } catch {
        throw new HttpError(404, 'Application non construite. Lancez npm run build.')
      }
    }
    const extension = extname(filePath)
    const immutable = /-[a-zA-Z0-9_-]{8,}\.(?:js|css)$/.test(filePath)
      || /^recipe-images\/(?:160|480|960)\/[a-f0-9]{40}-c4x3-v\d+\.webp$/.test(requested)
    response.writeHead(200, {
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
      'Content-Type': STATIC_CONTENT_TYPES.get(extension) ?? 'application/octet-stream',
      'Content-Length': file.size,
    })
    if (headOnly) response.end()
    else await pipeline(createReadStream(filePath), response)
  }

  const server = createServer(async (request, response) => {
    applyCommonHeaders(request, response, trustProxy, contentSecurityPolicy)
    if (!applyCors(request, response, normalizedAllowedOrigins, trustProxy)) {
      sendJson(response, 403, { error: 'Origine non autorisée.' })
      return
    }
    if (request.method === 'OPTIONS') {
      sendEmpty(response, 204)
      return
    }

    try {
      let url
      try {
        url = new URL(request.url ?? '/', 'http://127.0.0.1')
      } catch {
        throw new HttpError(400, 'URL invalide.')
      }

      if (url.pathname === '/api/health') {
        if (request.method !== 'GET') throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'GET, OPTIONS' })
        sendJson(response, 200, {
          status: 'ok',
          service: 'miatlas-social',
          name: 'Cuisine Commune Social',
          storyTtlHours: storyTtlMs / 3_600_000,
        })
        return
      }

      if (url.pathname === '/api/social/session') {
        if (request.method !== 'POST') throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'POST, OPTIONS' })
        sessionLimiter.check(requestAddress(request), 'Trop de créations de session. Réessayez plus tard.')
        const body = await readJson(request, 32 * 1024)
        const profileId = cleanText(body.profileId, 160, 'profileId', { required: true, singleLine: true })
        const displayName = cleanText(body.displayName, 60, 'displayName', { required: true, singleLine: true })
        const clientSecret = cleanText(body.clientSecret, 256, 'clientSecret', { required: true, singleLine: true })
        if (clientSecret.length < 32) throw new HttpError(400, 'Secret client trop court.')
        const profileKey = sha256(profileId)
        const secretHash = sha256(clientSecret)
        const author = await mutate(async () => {
          let current = state.authors.find((candidate) => candidate.profileKey === profileKey && candidate.secretHash === secretHash)
          const now = new Date().toISOString()
          if (!current) {
            if (state.authors.length >= maxAuthors) throw new HttpError(507, 'Le nombre maximal de profils communautaires est atteint.')
            current = { id: randomUUID(), profileKey, secretHash, displayName, createdAt: now, updatedAt: now }
            state.authors.push(current)
          } else {
            current.displayName = displayName
            current.updatedAt = now
          }
          await persistState()
          return { ...current }
        })
        const expiresAt = Math.ceil((Date.now() + sessionTtlMs) / 1_000) * 1_000
        sendJson(response, 200, {
          author: { id: author.id, name: author.displayName },
          token: createToken(state.serverSecret, author.id, expiresAt),
          expiresAt: new Date(expiresAt).toISOString(),
        })
        return
      }

      if (url.pathname === '/api/social/stories' && request.method === 'GET') {
        storyReadLimiter.check(requestAddress(request), 'Trop de consultations des stories. Réessayez plus tard.')
        await pruneExpired()
        const { stories, hasMore } = await serialize(() => {
          const orderedStories = [...state.stories]
            .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))
          const visibleStories = orderedStories.slice(0, maxStoriesReturned).map(publicStory)
          return { stories: visibleStories, hasMore: orderedStories.length > visibleStories.length }
        })
        sendJson(response, 200, {
          stories,
          hasMore,
          serverTime: new Date().toISOString(),
        })
        return
      }

      if (request.method === 'POST' && url.pathname === '/api/social/stories') {
        const author = await authenticate(request)
        publishLimiter.check(author.id, 'Limite de publication atteinte. Réessayez plus tard.')
        if (activeUploadRequests >= maxConcurrentUploads) {
          throw new HttpError(503, 'Le serveur traite déjà trop de photos. Réessayez dans un instant.', { 'Retry-After': '1' })
        }
        activeUploadRequests += 1
        try {
          const body = await readJson(request, jsonLimitBytes)
          const photo = decodePhotoDataUrl(body.photoDataUrl, photoLimitBytes)
          const caption = cleanText(body.caption, 280, 'La légende')
          const recipeId = cleanText(body.recipeId, 180, 'La recette', { singleLine: true })
          const recipeTitle = recipeId ? cleanText(body.recipeTitle, 240, 'Le titre de la recette', { required: true, singleLine: true }) : ''
          const recipeCountry = recipeId ? cleanText(body.recipeCountry, 2, 'Le pays de la recette', { required: true, singleLine: true }).toUpperCase() : ''
          if (recipeId && (!KNOWN_COUNTRIES.has(recipeCountry) || !RECIPE_ID_PATTERN.test(recipeId)
            || !recipeId.startsWith(COUNTRY_RECIPE_PREFIX.get(recipeCountry)))) {
            throw new HttpError(400, 'Référence de recette invalide.')
          }
          if (!recipeId && [body.recipeTitle, body.recipeCountry, body.sharedNote].some((value) => typeof value === 'string' && value.trim())) {
            throw new HttpError(400, 'Une recette doit être associée avant de partager sa note.')
          }
          const sharedNote = recipeId ? cleanText(body.sharedNote, 5_000, 'La note partagée') : ''
          await pruneExpired()
          const id = randomUUID()
          const photoFile = `${id}.${photo.extension}`
          const story = await mutate(async () => {
            let photoWritten = false
            try {
              const activeForAuthor = state.stories.filter((candidate) => candidate.authorId === author.id && Date.parse(candidate.expiresAt) > Date.now()).length
              if (activeForAuthor >= maxActiveStoriesPerAuthor) {
                throw new HttpError(429, `Vous pouvez avoir au maximum ${maxActiveStoriesPerAuthor} stories actives.`, { 'Retry-After': '60' })
              }
              if (state.stories.length >= maxActiveStories) throw new HttpError(507, 'Le nombre maximal de stories actives est atteint.')
              const storedPhotoBytes = state.stories.reduce((total, candidate) => total + (candidate.photoBytes || photoLimitBytes), 0)
              if (storedPhotoBytes + photo.buffer.length > diskLimitBytes) {
                throw new HttpError(507, 'Le stockage des stories est temporairement plein. Réessayez plus tard.')
              }
              await writeFile(join(uploadsDir, photoFile), photo.buffer, { flag: 'wx', mode: 0o600 })
              photoWritten = true
              const createdAt = new Date().toISOString()
              const stored = {
                id,
                authorId: author.id,
                authorName: author.displayName,
                photoFile,
                photoBytes: photo.buffer.length,
                caption,
                ...(recipeId ? { recipeId, recipeCountry, recipeTitle } : {}),
                ...(sharedNote ? { sharedNote } : {}),
                createdAt,
                expiresAt: new Date(Date.parse(createdAt) + storyTtlMs).toISOString(),
              }
              state.stories.push(stored)
              await persistState()
              return stored
            } catch (error) {
              if (photoWritten) {
                await removePhoto(photoFile).catch((cleanupError) => {
                  console.error('Suppression d’une photo après échec de publication impossible', cleanupError)
                })
              }
              throw error
            }
          })
          sendJson(response, 201, { story: publicStory(story) })
          return
        } finally {
          activeUploadRequests -= 1
        }
      }

      const storyDeleteMatch = /^\/api\/social\/stories\/([a-f0-9-]{36})$/.exec(url.pathname)
      if (request.method === 'DELETE' && storyDeleteMatch) {
        const author = await authenticate(request)
        await pruneExpired()
        await mutate(async () => {
          const index = state.stories.findIndex((story) => story.id === storyDeleteMatch[1])
          if (index === -1) throw new HttpError(404, 'Story introuvable ou déjà expirée.')
          if (state.stories[index].authorId !== author.id) throw new HttpError(403, 'Vous ne pouvez supprimer que votre propre story.')
          const [story] = state.stories.splice(index, 1)
          await persistState()
          await removePhoto(story.photoFile).catch((cleanupError) => {
            console.error('Suppression physique d’une story impossible', cleanupError)
          })
        })
        sendEmpty(response, 204)
        return
      }

      if (url.pathname === '/api/social/stories') {
        throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'GET, POST, OPTIONS' })
      }

      if (url.pathname.startsWith('/uploads/')) {
        if (request.method !== 'GET' && request.method !== 'HEAD') {
          throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'GET, HEAD, OPTIONS' })
        }
        await pruneExpired()
        await serveUpload(response, url.pathname, request.method === 'HEAD')
        return
      }

      if (url.pathname.startsWith('/api/')) throw new HttpError(404, 'Route API introuvable.')
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        throw new HttpError(405, 'Méthode non autorisée.', { Allow: 'GET, HEAD, OPTIONS' })
      }
      await serveStatic(request, response, url.pathname, request.method === 'HEAD')
    } catch (error) {
      if (response.headersSent) {
        response.end()
        return
      }
      if (response.destroyed) return
      const status = error instanceof HttpError ? error.status : 500
      const message = error instanceof HttpError ? error.message : 'Erreur interne du serveur social.'
      if (!(error instanceof HttpError)) console.error(error)
      sendJson(response, status, { error: message }, error instanceof HttpError ? error.headers : {})
    }
  })

  server.requestTimeout = requestTimeoutMs
  server.headersTimeout = headersTimeoutMs
  server.keepAliveTimeout = 5_000
  server.maxHeadersCount = 100
  server.maxRequestsPerSocket = 1_000

  let cleanupPromise = Promise.resolve()
  const scheduleCleanup = () => {
    cleanupPromise = cleanupPromise.then(async () => {
      await pruneExpired()
      await pruneOrphanUploads()
      sessionLimiter.prune()
      publishLimiter.prune()
      storyReadLimiter.prune()
    }).catch((error) => console.error('Nettoyage des stories impossible', error))
  }
  const cleanupTimer = setInterval(scheduleCleanup, cleanupIntervalMs)
  cleanupTimer.unref()

  return {
    server,
    dataDir: resolvedDataDir,
    async listen(port = 8787, host = '127.0.0.1') {
      await new Promise((resolveListen, reject) => {
        server.once('error', reject)
        server.listen(port, host, () => {
          server.off('error', reject)
          resolveListen()
        })
      })
      return server.address()
    },
    async close() {
      clearInterval(cleanupTimer)
      await cleanupPromise
      await mutationQueue
      if (server.listening) {
        await new Promise((resolveClose, reject) => server.close((error) => error ? reject(error) : resolveClose()))
      }
    },
    pruneExpired,
    reconcileUploads,
    pruneOrphanUploads,
  }
}
