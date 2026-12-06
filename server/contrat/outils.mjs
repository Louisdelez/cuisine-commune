// Outils partagés de la suite « contrat » HTTP de Cuisine Commune.
// Aucune dépendance au code du serveur en mode CONTRAT_URL : la suite ne parle qu'en HTTP.
import baseAssert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

export const REMOTE_URL = (process.env.CONTRAT_URL ?? '').replace(/\/+$/, '')
export const REMOTE = Boolean(REMOTE_URL)
export const ORIGIN = process.env.CONTRAT_ORIGIN ?? 'https://cuisine.example.test'
export const PASSWORD = 'Mot-de-passe-solide-2026'
export const ADMIN_EMAIL = (process.env.CONTRAT_ADMIN_EMAIL ?? 'contrat-admin@example.test').trim().toLowerCase()
export const ADMIN_PASSWORD = process.env.CONTRAT_ADMIN_PASSWORD ?? PASSWORD
/** Dossier statique d'essai : servi par le serveur Node local, et à servir par un serveur distant avec CONTRAT_STATIQUES=1. */
export const DIST_ESSAI = join(import.meta.dirname, 'dist-essai')
export const STATIC_FIXTURE = !REMOTE || process.env.CONTRAT_STATIQUES === '1'
/** Identifiant de cette exécution : rend uniques les adresses e-mail et les cibles partagées. */
export const RUN = randomBytes(4).toString('hex')

/* ---------- Assertions comptées ---------- */
export const stats = { assertions: 0 }
export const assert = new Proxy(baseAssert, {
  get(target, property) {
    const value = Reflect.get(target, property)
    if (typeof value !== 'function' || property === 'AssertionError') return value
    return (...args) => {
      stats.assertions += 1
      return value.apply(target, args)
    }
  },
})

export const pause = (ms = 15) => delay(ms)

/* ---------- Données d'essai (recopiées des tests existants) ---------- */
// PNG 400×500 (4:5) : photo de publication valide.
export const POST_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAZAAAAH0CAIAAACcuOzXAAAGfElEQVR42u3UMQ0AIQDAwOdN4IMd/7awwEaa3Cno1DH3+gAK/tcBALcMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwg4wDFSgRu1NS2kwAAAABJRU5ErkJggg=='
// PNG 360×640 (9:16) : photo de story valide.
export const STORY_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAWgAAAKAAQMAAACL1HDkAAAAA1BMVEUXPTIcLJERAAAAM0lEQVR42u3BgQAAAADDoPlTn+AGVQEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAN3MAAAFOwNHMAAAAAElFTkSuQmCC'
// PNG 1×1 : format refusé pour une story comme pour une publication.
export const SQUARE_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='

/** JPEG minimal 360×640 : SOI, SOF0, SOS, EOI (le serveur lit seulement l'en-tête). */
export function storyJpeg() {
  const bytes = Buffer.from([
    0xff, 0xd8,
    0xff, 0xc0, 0x00, 0x0b, 0x08, 0x02, 0x80, 0x01, 0x68, 0x01, 0x01, 0x11, 0x00,
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00,
    0x00, 0x00,
    0xff, 0xd9,
  ])
  return { bytes, dataUrl: `data:image/jpeg;base64,${bytes.toString('base64')}` }
}

/** WebP VP8L minimal 360×640. */
export function storyWebp() {
  const width = 360 - 1
  const height = 640 - 1
  const payload = Buffer.alloc(9)
  payload[0] = 0x2f
  payload[1] = width & 0xff
  payload[2] = ((width >> 8) & 0x3f) | ((height & 0x03) << 6)
  payload[3] = (height >> 2) & 0xff
  payload[4] = (height >> 10) & 0x0f
  const chunk = Buffer.concat([Buffer.from('VP8L'), Buffer.from([9, 0, 0, 0]), payload, Buffer.from([0])])
  const body = Buffer.concat([Buffer.from('WEBP'), chunk])
  const size = Buffer.alloc(4)
  size.writeUInt32LE(body.length)
  const bytes = Buffer.concat([Buffer.from('RIFF'), size, body])
  return { bytes, dataUrl: `data:image/webp;base64,${bytes.toString('base64')}` }
}

export const dataUrlBytes = (dataUrl) => Buffer.from(dataUrl.split(',')[1], 'base64')

/* ---------- Formes attendues ---------- */
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
export const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
export const TOKEN = /^[A-Za-z0-9_-]{43}$/
export const COOKIE = /^__Host-cuisine_session=([A-Za-z0-9_-]{43}); Path=\/; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000$/
export const CLEAR_COOKIE = '__Host-cuisine_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'
export const CSP = "default-src 'self'; base-uri 'self'; connect-src 'self'; font-src 'self'; form-action 'self'; frame-ancestors 'none'; img-src 'self' data: blob:; manifest-src 'self'; object-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:"
export const PASSWORD_ERROR = 'Le mot de passe doit contenir entre 8 et 1 024 caractères.'
export const COUNTRIES = ['JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP']

export function keys(value, expected, label = 'clés') {
  assert.deepEqual(Object.keys(value).sort(), [...expected].sort(), label)
}

export function defaultSnapshot({ id, name, email, createdAt }) {
  return {
    id, name, email, createdAt,
    activeCountry: 'JP',
    preferences: {
      householdSize: 2, snacksPerDay: 1, dessertsPerDay: 1, maxMinutes: 45, budget: 'Tous', diet: 'Tous',
      excludedAllergens: [], excludedIngredients: [], variety: 'Équilibrée',
    },
    mealCountsByCountry: Object.fromEntries(COUNTRIES.map((country) => [country, { snacksPerDay: 1, dessertsPerDay: 1 }])),
    favorites: [], plans: {}, recentlyViewed: [], shoppingChecks: {}, recipeNotes: {},
  }
}

/* ---------- Serveur ---------- */
/**
 * Mode CONTRAT_URL : renvoie simplement l'adresse fournie.
 * Sinon : démarre le serveur Node en mémoire (comme `fixture` dans app-server.test.mjs).
 */
export async function startServer(options = {}) {
  if (REMOTE) return { baseUrl: REMOTE_URL, async close() {} }
  const [{ createApplicationServer }, { MemoryRepository }] = await Promise.all([
    import('../app-server.mjs'),
    import('../repository.mjs'),
  ])
  const root = await mkdtemp(join(tmpdir(), 'cuisine-contrat-'))
  const repository = new MemoryRepository()
  const app = await createApplicationServer({
    repository,
    dataDir: join(root, 'data'),
    distDir: DIST_ESSAI,
    allowedOrigins: [ORIGIN],
    adminEmails: [ADMIN_EMAIL],
    cleanupIntervalMs: 60_000,
    ...options,
  })
  const address = await app.listen(0)
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    async close() {
      await app.close()
      await rm(root, { recursive: true, force: true })
    },
  }
}

/* ---------- Client HTTP ---------- */
/**
 * Origin : envoyée par défaut pour toute méthode autre que GET/HEAD ; `origin: null` la retire,
 * une chaîne la remplace.
 */
export function client(baseUrl) {
  return async function call(path, { method = 'GET', json, raw, contentType, cookie, csrf, origin, headers = {} } = {}) {
    const unsafe = !['GET', 'HEAD'].includes(method)
    const sentOrigin = origin === undefined ? (unsafe ? ORIGIN : undefined) : origin
    const requestHeaders = {}
    if (sentOrigin) requestHeaders.Origin = sentOrigin
    if (json !== undefined) requestHeaders['Content-Type'] = contentType ?? 'application/json'
    else if (contentType) requestHeaders['Content-Type'] = contentType
    if (cookie) requestHeaders.Cookie = cookie
    if (csrf) requestHeaders['X-CSRF-Token'] = csrf
    Object.assign(requestHeaders, headers)
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: requestHeaders,
      body: json !== undefined ? JSON.stringify(json) : raw,
      redirect: 'manual',
    })
    const bytes = Buffer.from(await response.arrayBuffer())
    const text = bytes.toString('utf8')
    let body = null
    if ((response.headers.get('content-type') ?? '').startsWith('application/json') && bytes.length) {
      try { body = JSON.parse(text) } catch { body = undefined }
    }
    return { status: response.status, headers: response.headers, bytes, text, body }
  }
}

/* ---------- Vérifications communes ---------- */
export function expectSecurityHeaders(res, { corp = 'same-site' } = {}) {
  assert.equal(res.headers.get('content-security-policy'), CSP, 'Content-Security-Policy')
  assert.equal(res.headers.get('cross-origin-resource-policy'), corp, 'Cross-Origin-Resource-Policy')
  assert.equal(res.headers.get('permissions-policy'), 'camera=(self), microphone=(), geolocation=()', 'Permissions-Policy')
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer', 'Referrer-Policy')
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff', 'X-Content-Type-Options')
  assert.equal(res.headers.get('x-frame-options'), 'DENY', 'X-Frame-Options')
  assert.equal(res.headers.get('strict-transport-security'), null, 'pas de HSTS en HTTP direct sans proxy de confiance')
}

export function expectCors(res, origin = ORIGIN) {
  assert.equal(res.headers.get('access-control-allow-origin'), origin)
  assert.equal(res.headers.get('access-control-allow-credentials'), 'true')
  assert.equal(res.headers.get('access-control-allow-headers'), 'Content-Type, X-CSRF-Token')
  assert.equal(res.headers.get('access-control-allow-methods'), 'GET, POST, PUT, DELETE, OPTIONS')
  assert.equal(res.headers.get('access-control-max-age'), '600')
  assert.equal(res.headers.get('vary'), 'Origin')
}

export function expectNoCors(res) {
  for (const name of ['access-control-allow-origin', 'access-control-allow-credentials', 'access-control-allow-headers', 'access-control-allow-methods', 'access-control-max-age']) {
    assert.equal(res.headers.get(name), null, `${name} absent`)
  }
}

/** Réponse JSON : code, type, no-store, longueur exacte, en-têtes de sécurité, CORS selon la présence d'Origin. */
export function expectJson(res, status, { cors = undefined } = {}) {
  assert.equal(res.status, status, `code HTTP attendu ${status}, reçu ${res.status} : ${res.text}`)
  assert.equal(res.headers.get('content-type'), 'application/json; charset=utf-8')
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.equal(res.headers.get('content-length'), String(res.bytes.length))
  assert.notEqual(res.body, undefined, 'corps JSON valide')
  expectSecurityHeaders(res)
  if (cors === true) expectCors(res)
  if (cors === false) expectNoCors(res)
  return res.body
}

/** Erreur : `{ error }` ou `{ error, code }`, rien d'autre. */
export function expectError(res, status, error, code = undefined, options = {}) {
  expectJson(res, status, options)
  assert.deepEqual(res.body, code === undefined ? { error } : { error, code })
}

export function expectEmpty(res, status = 204) {
  assert.equal(res.status, status, `code HTTP attendu ${status}, reçu ${res.status} : ${res.text}`)
  assert.equal(res.bytes.length, 0)
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.equal(res.headers.get('content-type'), null)
  expectSecurityHeaders(res)
}

export function expect405(res, allow) {
  expectError(res, 405, 'Méthode non autorisée.')
  assert.equal(res.headers.get('allow'), allow)
}

export function expectRetryAfter(res, { min = 1, max = 3600 } = {}) {
  const value = res.headers.get('retry-after')
  assert.match(value ?? '', /^\d+$/)
  assert.ok(Number(value) >= min && Number(value) <= max, `Retry-After ${value} hors de [${min}, ${max}]`)
}

export function cookieOf(res) {
  const all = res.headers.getSetCookie()
  assert.equal(all.length, 1, 'un seul Set-Cookie')
  const match = COOKIE.exec(all[0])
  assert.ok(match, `cookie de session conforme : ${all[0]}`)
  return `__Host-cuisine_session=${match[1]}`
}

export function expectClearedCookie(res) {
  assert.deepEqual(res.headers.getSetCookie(), [CLEAR_COOKIE])
}

/* ---------- Comptes ---------- */
export const emailFor = (label) => `contrat-${RUN}-${label}@example.test`

export async function register(call, label, { name = `${label}-${RUN}`, email = emailFor(label), intent = 'create', password = PASSWORD } = {}) {
  const res = await call('/api/auth/register', { method: 'POST', json: { name, email, password, intent } })
  expectJson(res, 201, { cors: true })
  const cookie = cookieOf(res)
  return { res, cookie, csrf: res.body.csrfToken, id: res.body.user.id, name, email, user: res.body.user, password }
}

export async function login(call, email, password = PASSWORD) {
  const res = await call('/api/auth/login', { method: 'POST', json: { email, password } })
  expectJson(res, 200, { cors: true })
  return { res, cookie: cookieOf(res), csrf: res.body.csrfToken, id: res.body.user.id, user: res.body.user, email, name: res.body.user.name, password }
}

export const randomId = () => randomUUID()
