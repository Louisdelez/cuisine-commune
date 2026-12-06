import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { addressBucket, createApplicationServer } from './app-server.mjs'
import {
  HttpError,
  PASSWORD_ITERATIONS,
  defaultSnapshot,
  hashPassword,
  normalizeSnapshot,
  verifyPassword,
} from './domain.mjs'
import { MemoryRepository, createPostgresRepository } from './repository.mjs'

const ORIGIN = 'https://cuisine.delez.ovh'
const POST_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAZAAAAH0CAIAAACcuOzXAAAGfElEQVR42u3UMQ0AIQDAwOdN4IMd/7awwEaa3Cno1DH3+gAK/tcBALcMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwgw7CADMMCMgwLyDAsIMOwgAzDAjIMC8gwLCDDsIAMwwIyDAvIMCwg4wDFSgRu1NS2kwAAAABJRU5ErkJggg=='
const STORY_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAWgAAAKAAQMAAACL1HDkAAAAA1BMVEUXPTIcLJERAAAAM0lEQVR42u3BgQAAAADDoPlTn+AGVQEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAN3MAAAFOwNHMAAAAAElFTkSuQmCC'

function cookieFrom(response) {
  return String(response.headers.get('set-cookie') ?? '').split(';', 1)[0]
}

async function api(baseUrl, pathname, { method = 'GET', body, cookie, csrf, origin = method === 'GET' || method === 'HEAD' ? undefined : ORIGIN, headers = {} } = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: {
      ...(origin ? { Origin: origin } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  })
  const payload = response.status === 204 ? null : await response.json()
  return { response, payload }
}

async function fixture(context, options = {}) {
  const root = await mkdtemp(join(tmpdir(), 'cuisine-api-test-'))
  const distDir = join(root, 'dist')
  await mkdir(distDir)
  await writeFile(join(distDir, 'index.html'), '<!doctype html><title>Cuisine Commune</title>')
  // TEST_API_DATABASE_URL : rejoue les tests de l’API contre un vrai PostgreSQL jetable.
  const repository = process.env.TEST_API_DATABASE_URL
    ? await createPostgresRepository({ connectionString: process.env.TEST_API_DATABASE_URL, migrationsDir: join(import.meta.dirname, 'migrations'), logger: { warn() {}, error() {}, info() {} } })
    : new MemoryRepository()
  const app = await createApplicationServer({
    repository, dataDir: join(root, 'data'), distDir, allowedOrigins: [ORIGIN], cleanupIntervalMs: 60_000,
    ...options,
  })
  const address = await app.listen(0)
  context.after(async () => {
    await app.close()
    await repository.pool?.end().catch(() => undefined)
    await rm(root, { recursive: true, force: true })
  })
  return { app, repository, baseUrl: `http://127.0.0.1:${address.port}` }
}

async function register(baseUrl, suffix = 'alice') {
  const result = await api(baseUrl, '/api/auth/register', {
    method: 'POST', body: {
      name: suffix, email: `${suffix}@example.test`, password: 'Mot-de-passe-solide-2026', intent: 'create',
    },
  })
  assert.equal(result.response.status, 201)
  return { ...result, cookie: cookieFrom(result.response), csrf: result.payload.csrfToken }
}

test('signaler masque pour soi et laisse l’administrateur retirer ou garder', async (context) => {
  const { baseUrl } = await fixture(context, { adminEmails: ['Moderation@Example.test'] })
  const alice = await register(baseUrl, 'report-alice')
  const bob = await register(baseUrl, 'report-bob')
  const admin = await register(baseUrl, 'moderation')
  const aliceId = (await api(baseUrl, '/api/auth/session', { cookie: alice.cookie })).payload.user.id
  const post = await api(baseUrl, '/api/social/posts', { method: 'POST', cookie: alice.cookie, csrf: alice.csrf, body: { photoDataUrl: POST_PNG, caption: 'À signaler' } })
  const postTarget = `post:${post.payload.post.id}`
  const comment = await api(baseUrl, '/api/social/comments', { method: 'POST', cookie: alice.cookie, csrf: alice.csrf, body: { target: postTarget, body: 'Commentaire déplacé' } })
  const commentTarget = `comment:${comment.payload.comment.id}`
  const photo = await fetch(`${baseUrl}${post.payload.post.photoUrl}`)
  assert.equal(photo.status, 200)

  const report = (who, body) => api(baseUrl, '/api/social/reports', { method: 'POST', cookie: who.cookie, csrf: who.csrf, body })
  assert.equal((await api(baseUrl, '/api/social/reports', { method: 'POST', body: { target: postTarget, reason: 'spam' } })).response.status, 401)
  assert.equal((await report(bob, { target: postTarget, reason: 'nimporte' })).response.status, 400)
  assert.equal((await report(bob, { target: 'post:../x', reason: 'spam' })).response.status, 400)
  assert.equal((await report(alice, { target: `user:${aliceId}`, reason: 'spam' })).response.status, 400)
  assert.equal((await report(bob, { target: 'post:00000000-0000-4000-8000-000000000000', reason: 'spam' })).response.status, 404)
  assert.equal((await report(bob, { target: postTarget, reason: 'inapproprie', details: 'Photo choquante' })).response.status, 201)
  assert.equal((await report(bob, { target: postTarget, reason: 'spam' })).response.status, 201, 'un second signalement du même compte est ignoré sans erreur')
  assert.equal((await report(admin, { target: postTarget, reason: 'spam' })).response.status, 201)
  assert.equal((await report(bob, { target: commentTarget, reason: 'harcelement' })).response.status, 201)
  assert.equal((await report(bob, { target: `user:${aliceId}`, reason: 'autre' })).response.status, 201)
  assert.deepEqual((await api(baseUrl, '/api/social/reports', { cookie: bob.cookie })).payload.targets.sort(), [commentTarget, postTarget, `user:${aliceId}`].sort())

  // Seul l’administrateur voit et traite les signalements.
  assert.equal((await api(baseUrl, '/api/admin/status', { cookie: bob.cookie })).payload.admin, false)
  assert.equal((await api(baseUrl, '/api/admin/status', { cookie: admin.cookie })).payload.admin, true)
  assert.equal((await api(baseUrl, '/api/admin/reports', { cookie: bob.cookie })).response.status, 403)
  const open = await api(baseUrl, '/api/admin/reports', { cookie: admin.cookie })
  assert.equal(open.response.status, 200)
  assert.equal(open.payload.reports[0].target, postTarget)
  assert.equal(open.payload.reports[0].reports, 2)
  assert.deepEqual(open.payload.reports[0].reasons, ['inapproprie', 'spam'])
  assert.equal(open.payload.reports[0].preview.text, 'À signaler')
  assert.match(open.payload.reports[0].preview.photoUrl, /^\/uploads\//)

  const decide = (body) => api(baseUrl, '/api/admin/reports', { method: 'POST', cookie: admin.cookie, csrf: admin.csrf, body })
  assert.equal((await api(baseUrl, '/api/admin/reports', { method: 'POST', cookie: bob.cookie, csrf: bob.csrf, body: { target: postTarget, action: 'retirer' } })).response.status, 403)
  assert.equal((await decide({ target: `user:${aliceId}`, action: 'retirer' })).response.status, 400)
  const kept = await decide({ target: commentTarget, action: 'garder' })
  assert.deepEqual([kept.payload.resolution, kept.payload.reports], ['conserve', 1])
  const removed = await decide({ target: postTarget, action: 'retirer' })
  assert.deepEqual([removed.payload.resolution, removed.payload.reports], ['retire', 2])
  assert.equal((await fetch(`${baseUrl}${post.payload.post.photoUrl}`)).status, 404, 'la photo retirée n’est plus servie')
  assert.equal((await api(baseUrl, `/api/social/posts?author=${aliceId}`)).payload.posts.length, 0)
  assert.equal((await api(baseUrl, `/api/social/comments?target=${encodeURIComponent(postTarget)}`)).payload.comments.length, 0)
  const remaining = (await api(baseUrl, '/api/admin/reports', { cookie: admin.cookie })).payload.reports
  assert.deepEqual(remaining.map((entry) => entry.target), [`user:${aliceId}`])
})

test('sert les images de recettes depuis leur propre dossier, sans en sortir', async (context) => {
  const images = await mkdtemp(join(tmpdir(), 'cuisine-images-test-'))
  context.after(() => rm(images, { recursive: true, force: true }))
  await mkdir(join(images, 'recipe-illustrations', 'jp', '480'), { recursive: true })
  await writeFile(join(images, 'recipe-illustrations', 'jp', '480', 'essai.webp'), Buffer.from('RIFF0000WEBPVP8 '))
  await writeFile(join(images, 'secret.txt'), 'ne doit pas sortir')
  const { baseUrl } = await fixture(context, { imagesDir: images })
  const image = await fetch(`${baseUrl}/recipe-illustrations/jp/480/essai.webp`)
  assert.equal(image.status, 200)
  assert.equal(image.headers.get('content-type'), 'image/webp')
  assert.equal((await fetch(`${baseUrl}/recipe-illustrations/jp/480/absente.webp`)).status, 404)
  assert.equal((await fetch(`${baseUrl}/recipe-images/..%2Fsecret.txt`)).status, 404)
  assert.equal((await fetch(`${baseUrl}/recipe-images/..%2F..%2Fsecret.txt`)).status, 404)
  assert.equal((await fetch(`${baseUrl}/secret.txt`)).status, 404, 'le reste du dossier d’images n’est pas servi')
  const page = await fetch(`${baseUrl}/`, { headers: { Accept: 'text/html' } })
  assert.equal(page.status, 200, 'l’application reste servie depuis dist')
})

test('primitives mot de passe et validation stricte du snapshot', async () => {
  const encoded = await hashPassword('Mot-de-passe-solide-2026')
  assert.match(encoded, new RegExp(`^pbkdf2-sha256\\$${PASSWORD_ITERATIONS}\\$`))
  assert.equal(await verifyPassword('Mot-de-passe-solide-2026', encoded), true)
  assert.equal(await verifyPassword('incorrect-mais-long', encoded), false)
  assert.equal(await verifyPassword('Mot-de-passe-solide-2026', encoded.replace('$600000$', '$1$')), false)

  const user = { id: '00000000-0000-4000-8000-000000000001', name: 'Alice', email: 'alice@example.test', createdAt: '2026-09-03T08:00:00.000Z' }
  const snapshot = defaultSnapshot(user)
  snapshot.favorites = ['jp-001-recette-test']
  snapshot.plans = {
    '2026-W36': {
      weekKey: '2026-W36', country: 'JP', generatedAt: '2026-09-03T08:01:02.000Z',
      slots: { '2026-09-03:dinner': { recipeId: 'jp-001-recette-test', country: 'JP', servings: 2, locked: false } },
    },
  }
  assert.equal(normalizeSnapshot(snapshot, user).plans['2026-W36'].generatedAt, '2026-09-03T08:01:02.000Z')

  assert.throws(
    () => normalizeSnapshot({ ...snapshot, plans: { '2026-W36': { ...snapshot.plans['2026-W36'], generatedAt: 'date-impossible' } } }, user),
    (error) => error instanceof HttpError && error.status === 400 && /date de génération/.test(error.message),
  )
  assert.throws(() => normalizeSnapshot({ ...snapshot, favorites: ['../../secret'] }, user), HttpError)

  const source = await readFile(new URL('./domain.mjs', import.meta.url))
  assert.equal([...source].some((byte) => (byte < 32 && ![9, 10, 13].includes(byte)) || byte === 127), false)
})

test('authentifie par cookie sécurisé, impose Origin/CSRF et plafonne les sessions', async (context) => {
  const { baseUrl, repository } = await fixture(context, { maxSessionsPerUser: 2 })

  const missingOrigin = await api(baseUrl, '/api/auth/register', {
    method: 'POST', origin: null,
    body: { name: 'Alice', email: 'alice@example.test', password: 'Mot-de-passe-solide-2026', intent: 'create' },
  })
  assert.equal(missingOrigin.response.status, 403)
  const spoofedHost = await api(baseUrl, '/api/auth/register', {
    method: 'POST', origin: 'https://evil.example',
    headers: { 'X-Forwarded-Host': 'evil.example', 'X-Forwarded-Proto': 'https' },
    body: { name: 'Alice', email: 'alice@example.test', password: 'Mot-de-passe-solide-2026', intent: 'create' },
  })
  assert.equal(spoofedHost.response.status, 403)

  const created = await register(baseUrl)
  const setCookie = created.response.headers.get('set-cookie') ?? ''
  assert.match(setCookie, /^__Host-cuisine_session=[A-Za-z0-9_-]{43};/)
  assert.match(setCookie, /Path=\//)
  assert.match(setCookie, /HttpOnly/)
  assert.match(setCookie, /Secure/)
  assert.match(setCookie, /SameSite=Strict/)
  assert.equal(JSON.stringify(created.payload).includes('password'), false)

  const session = await api(baseUrl, '/api/auth/session', { cookie: created.cookie })
  assert.equal(session.response.status, 200)
  assert.equal(session.payload.user.email, 'alice@example.test')
  assert.equal(session.payload.csrfToken, created.csrf)

  const rejectedCsrf = await api(baseUrl, '/api/auth/logout', { method: 'POST', cookie: created.cookie, csrf: 'x'.repeat(43) })
  assert.equal(rejectedCsrf.response.status, 403)

  const firstLogin = await api(baseUrl, '/api/auth/login', {
    method: 'POST', body: { email: 'alice@example.test', password: 'Mot-de-passe-solide-2026' },
  })
  assert.equal(firstLogin.response.status, 200)
  const secondLogin = await api(baseUrl, '/api/auth/login', {
    method: 'POST', body: { email: 'alice@example.test', password: 'Mot-de-passe-solide-2026' },
  })
  assert.equal(secondLogin.response.status, 200)
  assert.equal(repository.sessions.size, 2)
  assert.equal((await api(baseUrl, '/api/auth/session', { cookie: created.cookie })).response.status, 401)

  const latestCookie = cookieFrom(secondLogin.response)
  const logout = await api(baseUrl, '/api/auth/logout', { method: 'POST', cookie: latestCookie, csrf: secondLogin.payload.csrfToken })
  assert.equal(logout.response.status, 204)
  assert.match(logout.response.headers.get('set-cookie') ?? '', /Max-Age=0/)
  assert.equal((await api(baseUrl, '/api/auth/session', { cookie: latestCookie })).response.status, 401)
})

test('une requête upload invalide ne déclenche pas de nettoyage PostgreSQL', async (context) => {
  const { baseUrl, repository } = await fixture(context)
  let pruneCalls = 0
  const originalPrune = repository.pruneExpiredStories.bind(repository)
  repository.pruneExpiredStories = async (...args) => {
    pruneCalls += 1
    return originalPrune(...args)
  }

  const response = await fetch(`${baseUrl}/uploads/fichier-invalide`)

  assert.equal(response.status, 404)
  assert.equal(pruneCalls, 0)
})

test('rate-limit auth isole les e-mails derrière une même IP proxy', async (context) => {
  const { baseUrl } = await fixture(context, { authRateLimit: 1, authGlobalRateLimit: 20, trustProxy: true })
  const first = await api(baseUrl, '/api/auth/register', {
    method: 'POST', headers: { 'X-Real-IP': '10.0.0.1', 'X-Forwarded-For': '198.51.100.10' },
    body: { name: 'A', email: 'a@example.test', password: 'Mot-de-passe-solide-2026', intent: 'create' },
  })
  const otherEmail = await api(baseUrl, '/api/auth/register', {
    method: 'POST', headers: { 'X-Real-IP': '10.0.0.1', 'X-Forwarded-For': '198.51.100.11' },
    body: { name: 'B', email: 'b@example.test', password: 'Mot-de-passe-solide-2026', intent: 'create' },
  })
  const repeatedIdentity = await api(baseUrl, '/api/auth/login', {
    method: 'POST', headers: { 'X-Real-IP': '10.0.0.1', 'X-Forwarded-For': '203.0.113.99' },
    body: { email: 'a@example.test', password: 'Mot-de-passe-solide-2026' },
  })
  assert.equal(first.response.status, 201)
  assert.equal(otherEmail.response.status, 201)
  assert.equal(repeatedIdentity.response.status, 429)
  assert.match(repeatedIdentity.response.headers.get('retry-after') ?? '', /^\d+$/)
})

test('une seule machine ne peut pas épuiser la limite commune de connexion', async (context) => {
  const { baseUrl } = await fixture(context, { authAddressRateLimit: 3, authRateLimit: 100, authGlobalRateLimit: 5, trustProxy: true })
  const login = (address, body = { email: 'personne@example.test', password: 'Mot-de-passe-solide-2026' }) => api(baseUrl, '/api/auth/login', {
    method: 'POST', headers: { 'X-Real-IP': address }, body,
  })
  // Des demandes vides depuis une machine : refusées sans toucher à la limite commune.
  const empty = []
  for (let index = 0; index < 3; index += 1) empty.push(await login('203.0.113.7', {}))
  assert.deepEqual(empty.map(({ response }) => response.status), [400, 400, 400])
  const blocked = await login('203.0.113.7')
  assert.equal(blocked.response.status, 429)
  assert.match(blocked.payload.error, /cette adresse/)
  // Une machine IPv6 qui change d'adresse dans son /64 reste la même machine.
  for (let index = 1; index <= 3; index += 1) await login(`2001:db8:1:2::${index}`)
  const rotated = await login('2001:db8:1:2:ffff::9')
  assert.equal(rotated.response.status, 429)
  // Les autres machines se connectent toujours : la limite commune n'a presque pas servi.
  const other = await login('198.51.100.20')
  assert.equal(other.response.status, 401)
})

test('regroupe les adresses IPv6 par /64 et garde les IPv4 telles quelles', () => {
  assert.equal(addressBucket('203.0.113.7'), '203.0.113.7')
  assert.equal(addressBucket('::ffff:203.0.113.7'), '203.0.113.7')
  assert.equal(addressBucket('2001:db8:1:2::1'), '2001:db8:1:2::/64')
  assert.equal(addressBucket('2001:0db8:0001:0002:aaaa:bbbb:cccc:dddd'), '2001:db8:1:2::/64')
  assert.equal(addressBucket('2001:db8::1'), '2001:db8:0:0::/64')
  assert.equal(addressBucket('unknown'), 'unknown')
})

test('refuse un ancien client sans intent explicite et plafonne les PBKDF2 en vol', async (context) => {
  const { baseUrl } = await fixture(context, { authConcurrency: 1, authRateLimit: 100, authGlobalRateLimit: 100 })
  const missingIntent = await api(baseUrl, '/api/auth/register', {
    method: 'POST', body: { name: 'Ancien', email: 'ancien@example.test', password: 'Mot-de-passe-solide-2026' },
  })
  assert.equal(missingIntent.response.status, 400)
  assert.equal(missingIntent.payload.code, 'invalid_registration_intent')

  const attempts = await Promise.all(Array.from({ length: 6 }, (_, index) => api(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      name: `Parallèle ${index}`,
      email: `parallel-${index}@example.test`,
      password: 'Mot-de-passe-solide-2026',
      intent: 'create',
    },
  })))
  const accepted = attempts.filter(({ response }) => response.status === 201)
  const busy = attempts.filter(({ response, payload }) => response.status === 429 && payload.code === 'auth_busy')
  assert.equal(accepted.length, 1)
  assert.equal(busy.length, attempts.length - 1)
  for (const result of busy) assert.equal(result.response.headers.get('retry-after'), '1')
})

test('exige le mot de passe courant avant de supprimer le compte', async (context) => {
  const { baseUrl, repository } = await fixture(context)
  const account = await register(baseUrl, 'delete-me')
  const deletionId = '40000000-0000-4000-8000-000000000004'
  const wrong = await api(baseUrl, '/api/account', {
    method: 'DELETE', cookie: account.cookie, csrf: account.csrf,
    body: { password: 'mauvais-mot-de-passe', deletionId },
  })
  assert.equal(wrong.response.status, 403)
  assert.equal(wrong.payload.code, 'invalid_password')
  assert.equal((await api(baseUrl, '/api/auth/session', { cookie: account.cookie })).response.status, 200)

  const deleted = await api(baseUrl, '/api/account', {
    method: 'DELETE', cookie: account.cookie, csrf: account.csrf,
    body: { password: 'Mot-de-passe-solide-2026', deletionId },
  })
  assert.equal(deleted.response.status, 204)
  assert.match(deleted.response.headers.get('set-cookie') ?? '', /Max-Age=0/)
  assert.equal(repository.users.size, 0)
  assert.equal(repository.sessions.size, 0)
  const status = await api(baseUrl, '/api/account/deletion-status', {
    method: 'POST', body: { deletionId },
  })
  assert.equal(status.payload.completed, true)
  assert.equal((await api(baseUrl, '/api/auth/session', { cookie: account.cookie })).response.status, 401)

  const blockedLegacyDevice = await api(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Copie historique', email: 'delete-me@example.test', password: 'Mot-de-passe-solide-2026',
      intent: 'legacy-migration',
    },
  })
  assert.equal(blockedLegacyDevice.response.status, 410)
  assert.equal(blockedLegacyDevice.payload.code, 'legacy_account_deleted')
  assert.equal(repository.users.size, 0)
  assert.equal((await api(baseUrl, '/api/account/deletion-status', {
    method: 'POST', body: { deletionId },
  })).payload.completed, true)

  const deliberateRecreation = await api(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Nouveau compte', email: 'delete-me@example.test', password: 'Autre-mot-de-passe-2026', intent: 'create',
    },
  })
  assert.equal(deliberateRecreation.response.status, 201)
  assert.equal(repository.users.size, 1)
  assert.equal((await api(baseUrl, '/api/account/deletion-status', {
    method: 'POST', body: { deletionId },
  })).payload.completed, false)
})

test('synchronise avec révision optimiste, déduplique et renvoie 400 sur date invalide', async (context) => {
  const { baseUrl } = await fixture(context)
  const account = await register(baseUrl, 'sync')
  const firstSnapshot = structuredClone(account.payload.user)
  firstSnapshot.favorites = ['jp-001-recette-test']
  firstSnapshot.recipeNotes = { 'jp-001-recette-test': 'Moins salé' }
  const mutationId = '10000000-0000-4000-8000-000000000001'
  const first = await api(baseUrl, '/api/sync', {
    method: 'PUT', cookie: account.cookie, csrf: account.csrf,
    body: { baseRevision: 0, mutationId, snapshot: firstSnapshot },
  })
  assert.equal(first.response.status, 200)
  assert.equal(first.payload.revision, 1)

  const duplicate = await api(baseUrl, '/api/sync', {
    method: 'PUT', cookie: account.cookie, csrf: account.csrf,
    body: { baseRevision: 0, mutationId, snapshot: firstSnapshot },
  })
  assert.equal(duplicate.response.status, 200)
  assert.equal(duplicate.payload.duplicate, true)
  assert.equal(duplicate.payload.revision, 1)

  const conflict = await api(baseUrl, '/api/sync', {
    method: 'PUT', cookie: account.cookie, csrf: account.csrf,
    body: { baseRevision: 0, mutationId: '20000000-0000-4000-8000-000000000002', snapshot: account.payload.user },
  })
  assert.equal(conflict.response.status, 409)
  assert.deepEqual(conflict.payload.user.favorites, firstSnapshot.favorites)

  const invalid = structuredClone(first.payload.user)
  invalid.plans = {
    '2026-W36': {
      weekKey: '2026-W36', country: 'JP', generatedAt: 'not-a-date',
      slots: { '2026-09-03:dinner': { recipeId: 'jp-001-recette-test', country: 'JP', servings: 2, locked: false } },
    },
  }
  const rejected = await api(baseUrl, '/api/sync', {
    method: 'PUT', cookie: account.cookie, csrf: account.csrf,
    body: { baseRevision: 1, mutationId: '30000000-0000-4000-8000-000000000003', snapshot: invalid },
  })
  assert.equal(rejected.response.status, 400)
  assert.match(rejected.payload.error, /date de génération/)
})

test('isole les comptes et conserve TTL, photo et consentement des stories', async (context) => {
  const { baseUrl } = await fixture(context, { storyTtlMs: 100 })
  const alice = await register(baseUrl, 'story-alice')
  const bob = await register(baseUrl, 'story-bob')

  const missingConsent = await api(baseUrl, '/api/social/stories', {
    method: 'POST', cookie: alice.cookie, csrf: alice.csrf,
    body: {
      photoDataUrl: STORY_PNG, caption: 'Dîner', recipeId: 'it-001-pasta-test', recipeCountry: 'IT',
      recipeTitle: 'Pasta', sharedNote: 'Ajouter du citron',
    },
  })
  assert.equal(missingConsent.response.status, 400)
  assert.match(missingConsent.payload.error, /consentement explicite/)

  const created = await api(baseUrl, '/api/social/stories', {
    method: 'POST', cookie: alice.cookie, csrf: alice.csrf,
    body: {
      photoDataUrl: STORY_PNG, caption: 'Dîner', recipeId: 'it-001-pasta-test', recipeCountry: 'IT',
      recipeTitle: 'Pasta', sharedNote: 'Ajouter du citron', shareNoteConsent: true,
    },
  })
  assert.equal(created.response.status, 201)
  assert.equal(created.payload.story.sharedNote, 'Ajouter du citron')
  assert.equal(Date.parse(created.payload.story.expiresAt) - Date.parse(created.payload.story.createdAt), 100)

  const listed = await api(baseUrl, '/api/social/stories')
  assert.equal(listed.payload.stories.length, 1)
  const photo = await fetch(`${baseUrl}${created.payload.story.photoUrl}`)
  assert.equal(photo.status, 200)
  assert.equal(photo.headers.get('cache-control'), 'no-store')

  const otherDelete = await api(baseUrl, `/api/social/stories/${created.payload.story.id}`, {
    method: 'DELETE', cookie: bob.cookie, csrf: bob.csrf,
  })
  assert.equal(otherDelete.response.status, 404)
  const ownDelete = await api(baseUrl, `/api/social/stories/${created.payload.story.id}`, {
    method: 'DELETE', cookie: alice.cookie, csrf: alice.csrf,
  })
  assert.equal(ownDelete.response.status, 204)
  assert.equal((await fetch(`${baseUrl}${created.payload.story.photoUrl}`)).status, 404)
})

test('publie, liste, sert et supprime les publications 4:5 de chaque compte', async (context) => {
  const { baseUrl } = await fixture(context)
  const alice = await register(baseUrl, 'post-alice')
  const bob = await register(baseUrl, 'post-bob')

  const wrongRatio = await api(baseUrl, '/api/social/posts', {
    method: 'POST', cookie: alice.cookie, csrf: alice.csrf, body: { photoDataUrl: STORY_PNG, caption: 'Mon plat' },
  })
  assert.equal(wrongRatio.response.status, 400)
  assert.match(wrongRatio.payload.error, /4:5/)

  const anonymous = await api(baseUrl, '/api/social/posts', { method: 'POST', body: { photoDataUrl: POST_PNG, caption: 'x' } })
  assert.equal(anonymous.response.status, 401)

  const created = await api(baseUrl, '/api/social/posts', {
    method: 'POST', cookie: alice.cookie, csrf: alice.csrf,
    body: { photoDataUrl: POST_PNG, caption: 'Mon gratin du dimanche', recipeId: 'fr-401-veloutes-potiron', recipeCountry: 'FR', recipeTitle: 'Velouté de potiron' },
  })
  assert.equal(created.response.status, 201)
  assert.equal(created.payload.post.caption, 'Mon gratin du dimanche')
  assert.equal(created.payload.post.recipeCountry, 'FR')

  const badRecipe = await api(baseUrl, '/api/social/posts', {
    method: 'POST', cookie: alice.cookie, csrf: alice.csrf,
    body: { photoDataUrl: POST_PNG, caption: 'x', recipeId: 'fr-401-veloutes-potiron', recipeCountry: 'IT', recipeTitle: 'X' },
  })
  assert.equal(badRecipe.response.status, 400)

  const listed = await api(baseUrl, '/api/social/posts?limit=10')
  assert.equal(listed.payload.posts.length, 1)
  assert.equal(listed.payload.hasMore, false)
  const photo = await fetch(`${baseUrl}${created.payload.post.photoUrl}`)
  assert.equal(photo.status, 200)
  assert.equal(photo.headers.get('content-type'), 'image/png')

  const older = await api(baseUrl, `/api/social/posts?before=${encodeURIComponent(created.payload.post.createdAt)}`)
  assert.equal(older.payload.posts.length, 0)

  const otherDelete = await api(baseUrl, `/api/social/posts/${created.payload.post.id}`, { method: 'DELETE', cookie: bob.cookie, csrf: bob.csrf })
  assert.equal(otherDelete.response.status, 404)
  const ownDelete = await api(baseUrl, `/api/social/posts/${created.payload.post.id}`, { method: 'DELETE', cookie: alice.cookie, csrf: alice.csrf })
  assert.equal(ownDelete.response.status, 204)
  assert.equal((await fetch(`${baseUrl}${created.payload.post.photoUrl}`)).status, 404)
  assert.equal((await api(baseUrl, '/api/social/posts')).payload.posts.length, 0)
})

test('gère les J’aime, commentaires, abonnements, profils et l’activité comme un réseau photo', async (context) => {
  const { baseUrl, repository } = await fixture(context)
  const alice = await register(baseUrl, 'social-alice')
  const bob = await register(baseUrl, 'social-bob')
  const aliceId = alice.payload?.user?.id ?? (await api(baseUrl, '/api/auth/session', { cookie: alice.cookie })).payload.user.id
  const bobId = bob.payload?.user?.id ?? (await api(baseUrl, '/api/auth/session', { cookie: bob.cookie })).payload.user.id

  const created = await api(baseUrl, '/api/social/posts', {
    method: 'POST', cookie: alice.cookie, csrf: alice.csrf, body: { photoDataUrl: POST_PNG, caption: 'Mon gratin' },
  })
  const postTarget = `post:${created.payload.post.id}`
  const recipeTarget = 'recipe:jp-001-tamagoyaki-nature'

  assert.equal((await api(baseUrl, '/api/social/likes', { method: 'POST', body: { target: postTarget } })).response.status, 401)
  assert.equal((await api(baseUrl, '/api/social/likes', { method: 'POST', cookie: bob.cookie, csrf: bob.csrf, body: { target: 'post:../x' } })).response.status, 400)
  const liked = await api(baseUrl, '/api/social/likes', { method: 'POST', cookie: bob.cookie, csrf: bob.csrf, body: { target: postTarget } })
  assert.equal(liked.response.status, 200)
  assert.equal(liked.payload.likes, 1)
  assert.equal(liked.payload.liked, true)
  await api(baseUrl, '/api/social/likes', { method: 'POST', cookie: bob.cookie, csrf: bob.csrf, body: { target: postTarget } })
  await api(baseUrl, '/api/social/likes', { method: 'POST', cookie: alice.cookie, csrf: alice.csrf, body: { target: recipeTarget } })

  const engagement = await api(baseUrl, `/api/social/engagement?targets=${encodeURIComponent(`${postTarget},${recipeTarget}`)}`, { cookie: alice.cookie })
  assert.equal(engagement.payload.engagement[postTarget].likes, 1)
  assert.equal(engagement.payload.engagement[postTarget].liked, false)
  assert.equal(engagement.payload.engagement[postTarget].likedBy, 'social-bob')
  assert.equal(engagement.payload.engagement[recipeTarget].liked, true)

  const comment = await api(baseUrl, '/api/social/comments', { method: 'POST', cookie: bob.cookie, csrf: bob.csrf, body: { target: postTarget, body: 'Ça a l’air délicieux' } })
  assert.equal(comment.response.status, 201)
  assert.equal(comment.payload.comment.body, 'Ça a l’air délicieux')
  const empty = await api(baseUrl, '/api/social/comments', { method: 'POST', cookie: bob.cookie, csrf: bob.csrf, body: { target: postTarget, body: '   ' } })
  assert.equal(empty.response.status, 400)
  const comments = await api(baseUrl, `/api/social/comments?target=${encodeURIComponent(postTarget)}`)
  assert.equal(comments.payload.comments.length, 1)

  assert.equal((await api(baseUrl, '/api/social/follows', { method: 'POST', cookie: alice.cookie, csrf: alice.csrf, body: { target: `user:${aliceId}` } })).response.status, 400)
  const followed = await api(baseUrl, '/api/social/follows', { method: 'POST', cookie: bob.cookie, csrf: bob.csrf, body: { target: `user:${aliceId}` } })
  assert.equal(followed.response.status, 200)
  assert.equal(followed.payload.followers, 1)
  await api(baseUrl, '/api/social/follows', { method: 'POST', cookie: bob.cookie, csrf: bob.csrf, body: { target: 'country:JP' } })
  assert.deepEqual((await api(baseUrl, '/api/social/follows', { cookie: bob.cookie })).payload.following.sort(), ['country:JP', `user:${aliceId}`].sort())

  const profile = await api(baseUrl, `/api/social/profile?target=${encodeURIComponent(`user:${aliceId}`)}`, { cookie: bob.cookie })
  assert.equal(profile.payload.followers, 1)
  assert.equal(profile.payload.posts, 1)
  assert.equal(profile.payload.viewerFollows, true)
  const bobProfile = await api(baseUrl, `/api/social/profile?target=${encodeURIComponent(`user:${bobId}`)}`)
  assert.equal(bobProfile.payload.following, 2)
  const byAuthor = await api(baseUrl, `/api/social/posts?author=${aliceId}`)
  assert.equal(byAuthor.payload.posts.length, 1)

  const activity = await api(baseUrl, '/api/social/activity', { cookie: alice.cookie })
  assert.deepEqual(activity.payload.activity.map((item) => item.type).sort(), ['comment', 'follow', 'like'])

  const strangerDelete = await api(baseUrl, `/api/social/comments/${comment.payload.comment.id}`, { method: 'DELETE', cookie: alice.cookie, csrf: alice.csrf })
  assert.equal(strangerDelete.response.status, 204, 'l’auteur de la publication peut retirer un commentaire')

  const unliked = await api(baseUrl, `/api/social/likes?target=${encodeURIComponent(postTarget)}`, { method: 'DELETE', cookie: bob.cookie, csrf: bob.csrf })
  assert.equal(unliked.payload.likes, 0)

  await api(baseUrl, '/api/social/likes', { method: 'POST', cookie: bob.cookie, csrf: bob.csrf, body: { target: postTarget } })
  await api(baseUrl, `/api/social/posts/${created.payload.post.id}`, { method: 'DELETE', cookie: alice.cookie, csrf: alice.csrf })
  const afterDelete = await api(baseUrl, `/api/social/engagement?targets=${encodeURIComponent(postTarget)}`)
  assert.equal(afterDelete.payload.engagement[postTarget].likes, 0)
  assert.ok(repository)
})
