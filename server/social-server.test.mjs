import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, readdir, stat, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createSocialServer } from './social-server.mjs'

const STORY_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAWgAAAKAAQMAAACL1HDkAAAAA1BMVEUXPTIcLJERAAAAM0lEQVR42u3BgQAAAADDoPlTn+AGVQEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAN3MAAAFOwNHMAAAAAElFTkSuQmCC'
const SQUARE_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='

async function requestJson(baseUrl, pathname, { method = 'GET', token, body, headers = {} } = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const payload = response.status === 204 ? null : await response.json()
  return { response, payload }
}

async function createSession(baseUrl, profileId, displayName) {
  const result = await requestJson(baseUrl, '/api/social/session', {
    method: 'POST',
    body: { profileId, displayName, clientSecret: `${profileId}-0123456789-abcdefghijklmnopqrstuvwxyz` },
  })
  assert.equal(result.response.status, 200)
  return result.payload
}

test('publie, liste et supprime uniquement la story de son auteur', async (context) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-test-'))
  const app = await createSocialServer({ dataDir, distDir: join(dataDir, 'dist'), cleanupIntervalMs: 10_000 })
  context.after(() => app.close())
  const address = await app.listen(0)
  const baseUrl = `http://127.0.0.1:${address.port}`

  const alice = await createSession(baseUrl, 'alice-profile', 'Alice')
  const bob = await createSession(baseUrl, 'bob-profile', 'Bob')
  const created = await requestJson(baseUrl, '/api/social/stories', {
    method: 'POST',
    token: alice.token,
    body: {
      photoDataUrl: STORY_PNG,
      caption: 'Mon dîner',
      recipeId: 'it-pasta-test',
      recipeCountry: 'IT',
      recipeTitle: 'Pasta test',
      sharedNote: 'Ajouter un peu de citron',
    },
  })
  assert.equal(created.response.status, 201)
  assert.equal(created.payload.story.authorName, 'Alice')
  assert.equal(created.payload.story.sharedNote, 'Ajouter un peu de citron')
  assert.equal(Date.parse(created.payload.story.expiresAt) - Date.parse(created.payload.story.createdAt), 86_400_000)
  assert.match(created.payload.story.photoUrl, /^\/uploads\//)
  assert.equal('photoBytes' in created.payload.story, false)
  assert.equal('secretHash' in created.payload.story, false)

  const listed = await requestJson(baseUrl, '/api/social/stories')
  assert.equal(listed.response.status, 200)
  assert.equal(listed.payload.stories.length, 1)
  const photoResponse = await fetch(`${baseUrl}${listed.payload.stories[0].photoUrl}`)
  assert.equal(photoResponse.status, 200)
  assert.equal(photoResponse.headers.get('cache-control'), 'no-store')
  const headResponse = await fetch(`${baseUrl}${listed.payload.stories[0].photoUrl}`, { method: 'HEAD' })
  assert.equal(headResponse.status, 200)
  assert.equal((await headResponse.arrayBuffer()).byteLength, 0)

  const forbidden = await requestJson(baseUrl, `/api/social/stories/${created.payload.story.id}`, { method: 'DELETE', token: bob.token })
  assert.equal(forbidden.response.status, 403)
  const removed = await requestJson(baseUrl, `/api/social/stories/${created.payload.story.id}`, { method: 'DELETE', token: alice.token })
  assert.equal(removed.response.status, 204)
  const empty = await requestJson(baseUrl, '/api/social/stories')
  assert.deepEqual(empty.payload.stories, [])
  assert.equal((await fetch(`${baseUrl}${created.payload.story.photoUrl}`)).status, 404)
})

test('expire la story et son fichier côté serveur', async (context) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-expiry-'))
  const app = await createSocialServer({ dataDir, distDir: join(dataDir, 'dist'), storyTtlMs: 20, cleanupIntervalMs: 10_000 })
  context.after(() => app.close())
  const address = await app.listen(0)
  const baseUrl = `http://127.0.0.1:${address.port}`
  const session = await createSession(baseUrl, 'expiry-profile', 'Mina')
  const created = await requestJson(baseUrl, '/api/social/stories', {
    method: 'POST',
    token: session.token,
    body: { photoDataUrl: STORY_PNG, caption: '' },
  })
  assert.equal(created.response.status, 201)
  await new Promise((resolveWait) => setTimeout(resolveWait, 35))
  const listed = await requestJson(baseUrl, '/api/social/stories')
  assert.deepEqual(listed.payload.stories, [])
  assert.equal((await fetch(`${baseUrl}${created.payload.story.photoUrl}`)).status, 404)
  const storedState = JSON.parse(await readFile(join(dataDir, 'social-state.json'), 'utf8'))
  assert.deepEqual(storedState.stories, [])
})

test('rejette les photos invalides et les appels non authentifiés', async (context) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-invalid-'))
  const app = await createSocialServer({ dataDir, distDir: join(dataDir, 'dist'), cleanupIntervalMs: 10_000 })
  context.after(() => app.close())
  const address = await app.listen(0)
  const baseUrl = `http://127.0.0.1:${address.port}`
  const unauthorized = await requestJson(baseUrl, '/api/social/stories', {
    method: 'POST',
    body: { photoDataUrl: STORY_PNG },
  })
  assert.equal(unauthorized.response.status, 401)
  const session = await createSession(baseUrl, 'invalid-profile', 'Noa')
  const invalid = await requestJson(baseUrl, '/api/social/stories', {
    method: 'POST',
    token: session.token,
    body: { photoDataUrl: 'data:text/plain;base64,SGVsbG8=' },
  })
  assert.equal(invalid.response.status, 400)
  const fakePng = await requestJson(baseUrl, '/api/social/stories', {
    method: 'POST',
    token: session.token,
    body: { photoDataUrl: 'data:image/png;base64,SGVsbG8=' },
  })
  assert.equal(fakePng.response.status, 400)
  const square = await requestJson(baseUrl, '/api/social/stories', {
    method: 'POST',
    token: session.token,
    body: { photoDataUrl: SQUARE_PNG },
  })
  assert.equal(square.response.status, 400)
  assert.match(square.payload.error, /9:16/)
})

test('accepte l’application servie directement par le même serveur et refuse une origine inconnue', async (context) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-origin-'))
  const app = await createSocialServer({ dataDir, distDir: join(dataDir, 'dist'), cleanupIntervalMs: 10_000 })
  context.after(() => app.close())
  const address = await app.listen(0)
  const baseUrl = `http://127.0.0.1:${address.port}`
  const sessionBody = {
    profileId: 'same-origin-profile',
    displayName: 'Milo',
    clientSecret: 'same-origin-0123456789-abcdefghijklmnopqrstuvwxyz',
  }

  const sameOrigin = await fetch(`${baseUrl}/api/social/session`, {
    method: 'POST',
    headers: { Origin: baseUrl, 'Content-Type': 'application/json' },
    body: JSON.stringify(sessionBody),
  })
  assert.equal(sameOrigin.status, 200)
  assert.equal(sameOrigin.headers.get('access-control-allow-origin'), baseUrl)

  const forbidden = await fetch(`${baseUrl}/api/social/session`, {
    method: 'POST',
    headers: { Origin: 'https://example.invalid', 'Content-Type': 'application/json' },
    body: JSON.stringify(sessionBody),
  })
  assert.equal(forbidden.status, 403)

  const spoofedForwardedHost = await fetch(`${baseUrl}/api/social/session`, {
    method: 'POST',
    headers: {
      Origin: 'https://example.invalid',
      'X-Forwarded-Host': 'example.invalid',
      'X-Forwarded-Proto': 'https',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(sessionBody),
  })
  assert.equal(spoofedForwardedHost.status, 403)
})

test('expire les jetons courts et nettoie un upload orphelin', async (context) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-hardening-'))
  const app = await createSocialServer({ dataDir, distDir: join(dataDir, 'dist'), sessionTtlMs: 20, cleanupIntervalMs: 10_000 })
  context.after(() => app.close())
  const address = await app.listen(0)
  const baseUrl = `http://127.0.0.1:${address.port}`
  const session = await createSession(baseUrl, 'short-session-profile', 'Nina')
  const orphanName = '00000000-0000-4000-8000-000000000000.png'
  await writeFile(join(dataDir, 'uploads', orphanName), Buffer.from('orphelin'))
  assert.equal((await fetch(`${baseUrl}/uploads/${orphanName}`)).status, 404)
  assert.equal(await app.pruneOrphanUploads(), 1)
  assert.deepEqual(await readdir(join(dataDir, 'uploads')), [])

  const waitMs = Math.max(0, Date.parse(session.expiresAt) - Date.now() + 20)
  await new Promise((resolveWait) => setTimeout(resolveWait, waitMs))
  const expired = await requestJson(baseUrl, '/api/social/stories', {
    method: 'POST',
    token: session.token,
    body: { photoDataUrl: STORY_PNG },
  })
  assert.equal(expired.response.status, 401)
})

test('refuse de démarrer avec un état social corrompu', async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-corrupt-'))
  await writeFile(join(dataDir, 'social-state.json'), '{pas du json')
  await assert.rejects(
    () => createSocialServer({ dataDir, distDir: join(dataDir, 'dist') }),
    /illisible ou corrompu/,
  )

  const nullDataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-null-'))
  await writeFile(join(nullDataDir, 'social-state.json'), 'null')
  await assert.rejects(
    () => createSocialServer({ dataDir: nullDataDir, distDir: join(nullDataDir, 'dist') }),
    /illisible ou corrompu/,
  )
})

test('rejette les corps non objets, le mauvais type de média et les références de recette incohérentes', async (context) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-validation-'))
  const app = await createSocialServer({ dataDir, distDir: join(dataDir, 'dist'), cleanupIntervalMs: 10_000 })
  context.after(() => app.close())
  const address = await app.listen(0)
  const baseUrl = `http://127.0.0.1:${address.port}`

  const nullBody = await fetch(`${baseUrl}/api/social/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: 'null',
  })
  assert.equal(nullBody.status, 400)
  assert.match((await nullBody.json()).error, /objet/)

  const wrongMediaType = await fetch(`${baseUrl}/api/social/session`, {
    method: 'POST',
    body: JSON.stringify({ profileId: 'media', displayName: 'Media', clientSecret: 'media-0123456789-abcdefghijklmnopqrstuvwxyz' }),
  })
  assert.equal(wrongMediaType.status, 415)

  const controlCharacter = await requestJson(baseUrl, '/api/social/session', {
    method: 'POST',
    body: {
      profileId: 'control-profile',
      displayName: 'Nom\0caché',
      clientSecret: 'control-profile-0123456789-abcdefghijklmnopqrstuvwxyz',
    },
  })
  assert.equal(controlCharacter.response.status, 400)

  const session = await createSession(baseUrl, 'recipe-validation', 'Recette')
  const mismatchedCountry = await requestJson(baseUrl, '/api/social/stories', {
    method: 'POST',
    token: session.token,
    body: {
      photoDataUrl: STORY_PNG,
      recipeId: 'jp-recette-test',
      recipeCountry: 'TH',
      recipeTitle: 'Recette incohérente',
    },
  })
  assert.equal(mismatchedCountry.response.status, 400)

  const danglingNote = await requestJson(baseUrl, '/api/social/stories', {
    method: 'POST',
    token: session.token,
    body: { photoDataUrl: STORY_PNG, sharedNote: 'Cette note ne doit pas fuiter sans recette.' },
  })
  assert.equal(danglingNote.response.status, 400)
})

test('borne les rate limits et renvoie Retry-After sans faire grossir un historique non borné', async (context) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-rate-'))
  const app = await createSocialServer({
    dataDir,
    distDir: join(dataDir, 'dist'),
    sessionRateLimit: 1,
    rateLimitWindowMs: 60_000,
    maxRateLimitKeys: 2,
    cleanupIntervalMs: 10_000,
  })
  context.after(() => app.close())
  const address = await app.listen(0)
  const baseUrl = `http://127.0.0.1:${address.port}`
  const body = {
    profileId: 'rate-profile',
    displayName: 'Rate',
    clientSecret: 'rate-profile-0123456789-abcdefghijklmnopqrstuvwxyz',
  }
  const first = await requestJson(baseUrl, '/api/social/session', { method: 'POST', body })
  assert.equal(first.response.status, 200)
  const limited = await requestJson(baseUrl, '/api/social/session', { method: 'POST', body })
  assert.equal(limited.response.status, 429)
  assert.match(limited.response.headers.get('retry-after') ?? '', /^\d+$/)
  assert.equal((await stat(join(dataDir, 'social-state.json'))).mode & 0o777, 0o600)
  assert.equal((await readdir(dataDir)).some((name) => name.endsWith('.tmp')), false)
})

test('utilise X-Real-IP du proxy avant un X-Forwarded-For fourni par le client', async (context) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-real-ip-'))
  const app = await createSocialServer({
    dataDir,
    distDir: join(dataDir, 'dist'),
    trustProxy: true,
    sessionRateLimit: 1,
    rateLimitWindowMs: 60_000,
    cleanupIntervalMs: 10_000,
  })
  context.after(() => app.close())
  const address = await app.listen(0)
  const baseUrl = `http://127.0.0.1:${address.port}`
  const sessionBody = (profileId) => ({
    profileId,
    displayName: profileId,
    clientSecret: `${profileId}-0123456789-abcdefghijklmnopqrstuvwxyz`,
  })

  const first = await requestJson(baseUrl, '/api/social/session', {
    method: 'POST',
    headers: { 'X-Real-IP': '203.0.113.10', 'X-Forwarded-For': '198.51.100.200' },
    body: sessionBody('real-ip-first'),
  })
  assert.equal(first.response.status, 200)

  const otherProxyPeer = await requestJson(baseUrl, '/api/social/session', {
    method: 'POST',
    headers: { 'X-Real-IP': '203.0.113.11', 'X-Forwarded-For': '198.51.100.200' },
    body: sessionBody('real-ip-second'),
  })
  assert.equal(otherProxyPeer.response.status, 200)

  const spoofedForwardedAddress = await requestJson(baseUrl, '/api/social/session', {
    method: 'POST',
    headers: { 'X-Real-IP': '203.0.113.10', 'X-Forwarded-For': '192.0.2.99' },
    body: sessionBody('real-ip-limited'),
  })
  assert.equal(spoofedForwardedAddress.response.status, 429)
})

test('n’accorde sa confiance aux en-têtes proxy que sur configuration explicite', async (context) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-proxy-'))
  const app = await createSocialServer({ dataDir, distDir: join(dataDir, 'dist'), allowedOrigins: [], trustProxy: true, cleanupIntervalMs: 10_000 })
  context.after(() => app.close())
  const address = await app.listen(0)
  const response = await fetch(`http://127.0.0.1:${address.port}/api/health`, {
    headers: {
      Origin: 'https://communaute.example',
      'X-Forwarded-Host': 'communaute.example',
      'X-Forwarded-Proto': 'https',
    },
  })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('access-control-allow-origin'), 'https://communaute.example')
  assert.equal(response.headers.get('strict-transport-security'), 'max-age=31536000')
  assert.match(response.headers.get('permissions-policy') ?? '', /camera=\(self\)/)
  const health = await response.json()
  assert.equal(health.name, 'Cuisine Commune Social')
  assert.equal(health.service, 'miatlas-social')
})

test('sert HEAD correctement, protège le document et met les photos adressées par contenu en cache immutable', async (context) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-static-'))
  const distDir = join(dataDir, 'dist')
  const photoName = `${'a'.repeat(40)}-c4x3-v1.webp`
  const photoDirectory = join(distDir, 'recipe-images', '480')
  await mkdir(photoDirectory, { recursive: true })
  await writeFile(join(distDir, 'index.html'), '<!doctype html><title>Cuisine Commune</title>')
  await writeFile(join(photoDirectory, photoName), Buffer.from('photo-test'))
  const outsideFile = join(dataDir, 'secret.txt')
  await writeFile(outsideFile, 'secret serveur')
  await symlink(outsideFile, join(distDir, 'leak.txt'))
  const outsideDirectory = join(dataDir, 'private-static')
  await mkdir(outsideDirectory)
  await writeFile(join(outsideDirectory, 'secret.js'), 'secret serveur via dossier')
  await symlink(outsideDirectory, join(distDir, 'leak-directory'))
  const app = await createSocialServer({
    dataDir,
    distDir,
    connectOrigins: ['https://social.example.test/api'],
    cleanupIntervalMs: 10_000,
  })
  context.after(() => app.close())
  const address = await app.listen(0)
  const baseUrl = `http://127.0.0.1:${address.port}`

  const head = await fetch(`${baseUrl}/`, { method: 'HEAD' })
  assert.equal(head.status, 200)
  assert.equal((await head.arrayBuffer()).byteLength, 0)
  assert.equal(head.headers.get('content-length'), String(Buffer.byteLength('<!doctype html><title>Cuisine Commune</title>')))
  const contentSecurityPolicy = head.headers.get('content-security-policy') ?? ''
  assert.match(contentSecurityPolicy, /img-src 'self' data: blob:/)
  assert.match(contentSecurityPolicy, /connect-src 'self' https:\/\/social\.example\.test/)
  assert.equal(head.headers.get('strict-transport-security'), null)

  const photo = await fetch(`${baseUrl}/recipe-images/480/${photoName}`)
  assert.equal(photo.status, 200)
  assert.equal(photo.headers.get('cache-control'), 'public, max-age=31536000, immutable')
  assert.equal(Buffer.from(await photo.arrayBuffer()).toString(), 'photo-test')
  const photoHead = await fetch(`${baseUrl}/recipe-images/480/${photoName}`, { method: 'HEAD' })
  assert.equal(photoHead.status, 200)
  assert.equal((await photoHead.arrayBuffer()).byteLength, 0)

  const wrongMethod = await fetch(`${baseUrl}/api/social/session`, { method: 'PUT' })
  assert.equal(wrongMethod.status, 405)
  assert.equal(wrongMethod.headers.get('allow'), 'POST, OPTIONS')
  const malformedPath = await fetch(`${baseUrl}/%E0%A4%A`)
  assert.equal(malformedPath.status, 400)
  assert.equal((await fetch(`${baseUrl}/assets/missing.js`)).status, 404)
  assert.equal((await fetch(`${baseUrl}/missing-route`, { headers: { Accept: 'application/json' } })).status, 404)
  const spaFallback = await fetch(`${baseUrl}/missing-route`, { headers: { Accept: 'text/html' } })
  assert.equal(spaFallback.status, 200)
  assert.match(await spaFallback.text(), /Cuisine Commune/)
  assert.equal((await fetch(`${baseUrl}/leak.txt`)).status, 404)
  assert.equal((await fetch(`${baseUrl}/leak-directory/secret.js`)).status, 404)
})

test('refuse une configuration qui pourrait exposer l’état privé ou élargir la CSP à une URL dangereuse', async () => {
  const rootDir = await mkdtemp(join(tmpdir(), 'miatlas-social-config-'))
  await assert.rejects(
    () => createSocialServer({ dataDir: join(rootDir, 'private'), distDir: rootDir }),
    /hors du répertoire statique/,
  )
  await assert.rejects(
    () => createSocialServer({
      dataDir: join(rootDir, 'data'),
      distDir: join(rootDir, 'dist'),
      connectOrigins: ['javascript:alert(1)'],
    }),
    /Origine de connexion invalide/,
  )
  await assert.rejects(
    () => createSocialServer({
      dataDir: join(rootDir, 'data'),
      distDir: join(rootDir, 'dist'),
      storyTtlMs: 86_400_001,
    }),
    /24 heures/,
  )
})

test('ne laisse aucun fichier lorsque la limite disque refuse une publication', async (context) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-disk-'))
  const app = await createSocialServer({ dataDir, distDir: join(dataDir, 'dist'), diskLimitBytes: 32, cleanupIntervalMs: 10_000 })
  context.after(() => app.close())
  const address = await app.listen(0)
  const baseUrl = `http://127.0.0.1:${address.port}`
  const session = await createSession(baseUrl, 'disk-profile', 'Disque')
  const rejected = await requestJson(baseUrl, '/api/social/stories', {
    method: 'POST',
    token: session.token,
    body: { photoDataUrl: STORY_PNG },
  })
  assert.equal(rejected.response.status, 507)
  assert.deepEqual(await readdir(join(dataDir, 'uploads')), [])
  assert.deepEqual(JSON.parse(await readFile(join(dataDir, 'social-state.json'), 'utf8')).stories, [])
})

test('sérialise publication et nettoyage pour ne jamais supprimer un upload en cours', async (context) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-concurrency-'))
  const app = await createSocialServer({ dataDir, distDir: join(dataDir, 'dist'), cleanupIntervalMs: 10_000 })
  context.after(() => app.close())
  const address = await app.listen(0)
  const baseUrl = `http://127.0.0.1:${address.port}`
  const session = await createSession(baseUrl, 'concurrency-profile', 'Concurrence')
  const publication = requestJson(baseUrl, '/api/social/stories', {
    method: 'POST',
    token: session.token,
    body: { photoDataUrl: STORY_PNG },
  })
  const [created] = await Promise.all([publication, app.pruneOrphanUploads()])
  assert.equal(created.response.status, 201)
  assert.equal((await fetch(`${baseUrl}${created.payload.story.photoUrl}`)).status, 200)
  assert.equal((await readdir(join(dataDir, 'uploads'))).length, 1)
})

test('retire au redémarrage une story dont le fichier a disparu ou a été altéré', async () => {
  const dataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-reconcile-'))
  const firstApp = await createSocialServer({ dataDir, distDir: join(dataDir, 'dist'), cleanupIntervalMs: 10_000 })
  const firstAddress = await firstApp.listen(0)
  const firstBaseUrl = `http://127.0.0.1:${firstAddress.port}`
  const session = await createSession(firstBaseUrl, 'reconcile-profile', 'Réconciliation')
  const created = await requestJson(firstBaseUrl, '/api/social/stories', {
    method: 'POST',
    token: session.token,
    body: { photoDataUrl: STORY_PNG },
  })
  assert.equal(created.response.status, 201)
  await firstApp.close()
  const photoPath = join(dataDir, 'uploads', created.payload.story.photoUrl.split('/').at(-1))
  await writeFile(photoPath, Buffer.from('photo altérée'))

  const secondApp = await createSocialServer({ dataDir, distDir: join(dataDir, 'dist'), cleanupIntervalMs: 10_000 })
  const secondAddress = await secondApp.listen(0)
  const secondBaseUrl = `http://127.0.0.1:${secondAddress.port}`
  try {
    const listed = await requestJson(secondBaseUrl, '/api/social/stories')
    assert.deepEqual(listed.payload.stories, [])
    assert.deepEqual(JSON.parse(await readFile(join(dataDir, 'social-state.json'), 'utf8')).stories, [])
    assert.equal((await readdir(join(dataDir, 'uploads'))).includes(photoPath.split('/').at(-1)), false)
  } finally {
    await secondApp.close()
  }
})

test('borne la réponse publique sans perdre les stories persistées', async (context) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'miatlas-social-list-limit-'))
  const app = await createSocialServer({ dataDir, distDir: join(dataDir, 'dist'), maxStoriesReturned: 1, cleanupIntervalMs: 10_000 })
  context.after(() => app.close())
  const address = await app.listen(0)
  const baseUrl = `http://127.0.0.1:${address.port}`
  const session = await createSession(baseUrl, 'list-profile', 'Liste')
  for (let index = 0; index < 2; index += 1) {
    const created = await requestJson(baseUrl, '/api/social/stories', {
      method: 'POST',
      token: session.token,
      body: { photoDataUrl: STORY_PNG, caption: `Story ${index + 1}` },
    })
    assert.equal(created.response.status, 201)
  }
  const listed = await requestJson(baseUrl, '/api/social/stories')
  assert.equal(listed.payload.stories.length, 1)
  assert.equal(listed.payload.hasMore, true)
  assert.equal(JSON.parse(await readFile(join(dataDir, 'social-state.json'), 'utf8')).stories.length, 2)
})
