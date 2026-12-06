// Suite « contrat » HTTP de Cuisine Commune : fige le comportement exact du serveur Node
// pour le rejouer tel quel contre un autre serveur (futur serveur Rust).
//
// Lancement contre le serveur Node en mémoire (démarré par la suite elle-même) :
//   node --test server/contrat/
// Lancement contre un serveur déjà démarré :
//   CONTRAT_URL=http://127.0.0.1:8787 CONTRAT_ORIGIN=https://cuisine.example.test \
//   CONTRAT_ADMIN_EMAIL=contrat-admin@example.test node --test server/contrat/
//
// Variables :
//   CONTRAT_URL            adresse de base d'un serveur déjà lancé (sinon : serveur Node en mémoire)
//   CONTRAT_ORIGIN         origine autorisée par ce serveur (défaut https://cuisine.example.test)
//   CONTRAT_ADMIN_EMAIL    adresse désignée administrateur par ce serveur (défaut contrat-admin@example.test)
//   CONTRAT_ADMIN_PASSWORD mot de passe de ce compte s'il existe déjà (défaut : celui de la suite)
//   CONTRAT_STATIQUES=1    le serveur distant sert server/contrat/dist-essai comme dossier statique
//   CONTRAT_LIMITES=1      voir limites.test.mjs
//
// Le serveur distant doit être joint en HTTP direct, sans proxy de confiance
// (CUISINE_COMMUNE_TRUST_PROXY=false), avec les limites par défaut ou plus larges.
// Chaque scénario crée ses propres comptes (adresses uniques par exécution) : la suite peut
// tourner sur une base partagée. Elle fait 41 requêtes d'authentification par exécution (42 si le compte administrateur existe déjà) :
// la limite par adresse par défaut (120 par heure) n'admet donc que deux exécutions par heure
// contre un même serveur ; au-delà, relancer le serveur ou augmenter
// CUISINE_COMMUNE_AUTH_ADDRESS_RATE_LIMIT.
import { after, before, describe, test } from 'node:test'
import {
  ADMIN_EMAIL, ADMIN_PASSWORD, COUNTRIES, CSP, ISO, ORIGIN, PASSWORD, PASSWORD_ERROR, POST_PNG, REMOTE, RUN, SQUARE_PNG,
  STATIC_FIXTURE, STORY_PNG, TOKEN, UUID, assert, client, cookieOf, dataUrlBytes, defaultSnapshot, emailFor,
  expect405, expectClearedCookie, expectCors, expectEmpty, expectError, expectJson, expectNoCors,
  expectSecurityHeaders, keys, login, pause, randomId, register, startServer, stats, storyJpeg, storyWebp,
} from './outils.mjs'

let server
let call

const STORY_KEYS = ['id', 'authorId', 'authorName', 'photoUrl', 'caption', 'createdAt', 'expiresAt']
const POST_KEYS = ['id', 'authorId', 'authorName', 'photoUrl', 'caption', 'createdAt']
const RECIPE_KEYS = ['recipeId', 'recipeCountry', 'recipeTitle']
const COMMENT_KEYS = ['id', 'target', 'authorId', 'authorName', 'body', 'createdAt']

const authed = (account) => ({ cookie: account.cookie, csrf: account.csrf })
const post = (path, account, json, extra = {}) => call(path, { method: 'POST', json, ...(account ? authed(account) : {}), ...extra })

async function createPost(account, body = { photoDataUrl: POST_PNG, caption: 'Publication' }) {
  const res = await post('/api/social/posts', account, body)
  expectJson(res, 201, { cors: true })
  return res.body.post
}

async function createStory(account, body = { photoDataUrl: STORY_PNG, caption: 'Story' }) {
  const res = await post('/api/social/stories', account, body)
  expectJson(res, 201, { cors: true })
  return res.body.story
}

async function expectPhoto(photoUrl, contentType, bytes) {
  const res = await call(photoUrl)
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('content-type'), contentType)
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.equal(res.headers.get('content-length'), String(bytes.length))
  expectSecurityHeaders(res, { corp: 'cross-origin' })
  assert.ok(res.bytes.equals(bytes), 'octets de la photo identiques à ceux envoyés')
  const head = await call(photoUrl, { method: 'HEAD' })
  assert.equal(head.status, 200)
  assert.equal(head.bytes.length, 0)
  assert.equal(head.headers.get('content-type'), contentType)
  assert.equal(head.headers.get('content-length'), String(bytes.length))
}

async function expectPhotoGone(photoUrl) {
  expectError(await call(photoUrl), 404, 'Photo introuvable.')
}

describe('Contrat HTTP Cuisine Commune', () => {
  before(async () => {
    server = await startServer()
    call = client(server.baseUrl)
  })

  after(async () => {
    await server?.close()
    console.log(`[contrat] ${REMOTE ? `serveur distant ${server?.baseUrl}` : 'serveur Node en mémoire'} — ${stats.assertions} assertions`)
  })

  /* ------------------------------------------------------------------ */
  test('santé : GET /api/health et méthodes refusées', async () => {
    const res = await call('/api/health')
    expectJson(res, 200, { cors: false })
    assert.deepEqual(res.body, { status: 'ok', service: 'miatlas-social', name: 'Cuisine Commune', database: 'ok', storyTtlHours: 24 })
    expectJson(await call('/api/health?x=1'), 200)

    const head = await call('/api/health', { method: 'HEAD' })
    assert.equal(head.status, 405)
    assert.equal(head.headers.get('allow'), 'GET, OPTIONS')
    assert.equal(head.headers.get('content-type'), 'application/json; charset=utf-8')
    assert.equal(head.bytes.length, 0)
    expect405(await call('/api/health', { method: 'POST' }), 'GET, OPTIONS')
  })

  /* ------------------------------------------------------------------ */
  test('origine, CORS, OPTIONS et en-têtes de sécurité', async () => {
    const allowed = await call('/api/health', { origin: ORIGIN })
    expectJson(allowed, 200, { cors: true })

    for (const origin of ['https://evil.example', 'null', `${ORIGIN}/`, ORIGIN.replace(/^https?:/, (scheme) => (scheme === 'https:' ? 'http:' : 'https:')), 'pas une origine']) {
      const refused = await call('/api/health', { origin })
      expectError(refused, 403, 'Origine non autorisée.', undefined, { cors: false })
    }
    // L'origine refusée prime sur la méthode, la route et le corps.
    expectError(await call('/api/auth/login', { method: 'POST', origin: 'https://evil.example', json: {} }), 403, 'Origine non autorisée.', undefined, { cors: false })
    expectError(await call('/n-importe-ou', { method: 'OPTIONS', origin: 'https://evil.example' }), 403, 'Origine non autorisée.')
    // X-Forwarded-* ignorés sans proxy de confiance.
    const spoofed = await call('/api/auth/register', {
      method: 'POST', origin: 'https://evil.example', headers: { 'X-Forwarded-Host': 'evil.example', 'X-Forwarded-Proto': 'https' },
      json: { name: 'X', email: emailFor('spoof'), password: PASSWORD, intent: 'create' },
    })
    expectError(spoofed, 403, 'Origine non autorisée.')
    const forwardedProto = await call('/api/health', { headers: { 'X-Forwarded-Proto': 'https' } })
    expectJson(forwardedProto, 200)

    // Méthodes non sûres : Origin obligatoire.
    for (const [method, path] of [['POST', '/api/auth/login'], ['PUT', '/api/sync'], ['DELETE', '/api/account'], ['POST', '/api/account/deletion-status'], ['PATCH', '/api/health'], ['POST', '/index.html']]) {
      expectError(await call(path, { method, origin: null, json: {} }), 403, 'Origine requise ou non autorisée.', undefined, { cors: false })
    }

    // OPTIONS : 204 vide sur n'importe quel chemin, sans authentification.
    const preflight = await call('/api/auth/login', { method: 'OPTIONS', origin: ORIGIN })
    expectEmpty(preflight, 204)
    expectCors(preflight)
    const anywhere = await call('/n-importe-ou/vraiment', { method: 'OPTIONS', origin: null })
    expectEmpty(anywhere, 204)
    expectNoCors(anywhere)
    const optionsApi = await call('/api/inconnue', { method: 'OPTIONS' })
    expectEmpty(optionsApi, 204)
    expectCors(optionsApi)
  })

  /* ------------------------------------------------------------------ */
  test('routes inconnues (404) et méthodes refusées (405 avec Allow)', async () => {
    const someId = randomId()
    const notFound = [
      ['GET', '/api/inconnue'], ['GET', '/api/'], ['POST', '/api/inconnue'], ['GET', '/api/health/'],
      // /api/sync n'accepte que GET et PUT et ne renvoie pas 405 pour les autres méthodes.
      ['POST', '/api/sync'], ['DELETE', '/api/sync'],
      ['GET', `/api/social/stories/${someId}`], ['GET', `/api/social/posts/${someId}`], ['GET', `/api/social/comments/${someId}`],
      ['DELETE', '/api/social/stories/pas-un-identifiant'], ['DELETE', `/api/social/posts/${someId}/x`],
    ]
    for (const [method, path] of notFound) expectError(await call(path, { method }), 404, 'Route API introuvable.')

    const notAllowed = [
      ['POST', '/api/health', 'GET, OPTIONS'],
      ['GET', '/api/auth/register', 'POST, OPTIONS'], ['PUT', '/api/auth/register', 'POST, OPTIONS'],
      ['GET', '/api/auth/login', 'POST, OPTIONS'],
      ['POST', '/api/auth/session', 'GET, OPTIONS'], ['DELETE', '/api/auth/session', 'GET, OPTIONS'],
      ['GET', '/api/auth/logout', 'POST, OPTIONS'],
      ['GET', '/api/account/deletion-status', 'POST, OPTIONS'],
      ['GET', '/api/account', 'DELETE, OPTIONS'], ['POST', '/api/account', 'DELETE, OPTIONS'],
      ['GET', '/api/sync/legacy-import', 'POST, OPTIONS'],
      ['PUT', '/api/social/stories', 'GET, POST, OPTIONS'], ['DELETE', '/api/social/stories', 'GET, POST, OPTIONS'],
      ['PUT', '/api/social/posts', 'GET, POST, OPTIONS'], ['DELETE', '/api/social/posts', 'GET, POST, OPTIONS'],
      ['POST', '/api/social/engagement', 'GET, POST, DELETE, OPTIONS'],
      ['GET', '/api/social/likes', 'GET, POST, DELETE, OPTIONS'], ['PUT', '/api/social/likes', 'GET, POST, DELETE, OPTIONS'],
      ['PUT', '/api/social/comments', 'GET, POST, DELETE, OPTIONS'], ['DELETE', '/api/social/comments', 'GET, POST, DELETE, OPTIONS'],
      ['PUT', '/api/social/follows', 'GET, POST, DELETE, OPTIONS'],
      ['POST', '/api/social/profile', 'GET, POST, DELETE, OPTIONS'],
      ['POST', '/api/social/activity', 'GET, POST, DELETE, OPTIONS'],
      ['PUT', '/api/social/reports', 'GET, POST, OPTIONS'], ['DELETE', '/api/social/reports', 'GET, POST, OPTIONS'],
      ['POST', '/api/admin/status', 'GET, POST, OPTIONS'],
      ['PUT', '/api/admin/reports', 'GET, POST, OPTIONS'],
      ['POST', '/uploads/fichier', 'GET, HEAD, OPTIONS'], ['DELETE', `/uploads/${someId}.png`, 'GET, HEAD, OPTIONS'],
      ['POST', '/', 'GET, HEAD, OPTIONS'], ['PUT', '/index.html', 'GET, HEAD, OPTIONS'], ['DELETE', '/recettes/jp-001', 'GET, HEAD, OPTIONS'],
    ]
    for (const [method, path, allow] of notAllowed) expect405(await call(path, { method }), allow)
  })

  /* ------------------------------------------------------------------ */
  test('corps de requête : type, JSON invalide, objet exigé, taille', async () => {
    const login = (raw, contentType) => call('/api/auth/login', { method: 'POST', raw, contentType })
    expectError(await login('{"email":"a@b.c"}', 'text/plain'), 415, 'Le corps doit être envoyé en JSON.')
    expectError(await login(Buffer.from('{}')), 415, 'Le corps doit être envoyé en JSON.')
    expectError(await login('{', 'Application/JSON; charset=utf-8'), 400, 'Corps JSON invalide.')
    expectError(await login('', 'application/json'), 400, 'Corps JSON invalide.')
    for (const value of ['[]', 'null', '"texte"', '42', 'true']) {
      expectError(await login(value, 'application/json'), 400, 'Le corps JSON doit être un objet.')
    }
    // Limite de 16 Kio pour l'authentification, 2 Kio pour deletion-status.
    expectError(await login(JSON.stringify({ email: 'x'.repeat(17 * 1024) }), 'application/json'), 413, 'Requête trop volumineuse.')
    expectError(await call('/api/account/deletion-status', { method: 'POST', json: { deletionId: 'x'.repeat(3 * 1024) } }), 413, 'Requête trop volumineuse.')
  })

  /* ------------------------------------------------------------------ */
  test('inscription : validations, intents, normalisation, doublon', async () => {
    const attempt = (json) => call('/api/auth/register', { method: 'POST', json })
    const base = { name: 'Valide', email: emailFor('reg-invalide'), password: PASSWORD, intent: 'create' }
    expectError(await attempt({ ...base, email: undefined }), 400, 'Adresse e-mail est requis.')
    expectError(await attempt({ ...base, email: 42 }), 400, 'Adresse e-mail est invalide.')
    expectError(await attempt({ ...base, email: 'pas-une-adresse' }), 400, 'Cette adresse e-mail semble incomplète.')
    // L'e-mail est validé avant le motif.
    expectError(await attempt({ ...base, email: 'pas-une-adresse', intent: 'autre' }), 400, 'Cette adresse e-mail semble incomplète.')
    expectError(await attempt({ ...base, intent: undefined }), 400, 'Le motif de création du compte est invalide.', 'invalid_registration_intent')
    expectError(await attempt({ ...base, intent: 'autre' }), 400, 'Le motif de création du compte est invalide.', 'invalid_registration_intent')
    expectError(await attempt({ ...base, name: undefined }), 400, 'Nom du profil est requis.')
    expectError(await attempt({ ...base, name: '   ' }), 400, 'Nom du profil est requis.')
    expectError(await attempt({ ...base, name: 'n'.repeat(61) }), 400, 'Nom du profil est invalide.')
    expectError(await attempt({ ...base, password: 'court' }), 400, PASSWORD_ERROR)
    expectError(await attempt({ ...base, password: 12345678 }), 400, PASSWORD_ERROR)

    // Succès : e-mail normalisé (espaces, casse), nom sur une ligne, snapshot par défaut complet.
    const email = emailFor('inscription')
    const created = await call('/api/auth/register', {
      method: 'POST', json: { name: ' Alice\nDupont ', email: `  ${email.toUpperCase()} `, password: PASSWORD, intent: 'create' },
    })
    expectJson(created, 201, { cors: true })
    cookieOf(created)
    keys(created.body, ['user', 'revision', 'csrfToken'])
    assert.equal(created.body.revision, 0)
    assert.match(created.body.csrfToken, TOKEN)
    assert.match(created.body.user.id, UUID)
    assert.match(created.body.user.createdAt, ISO)
    assert.deepEqual(created.body.user, defaultSnapshot({ id: created.body.user.id, name: 'Alice Dupont', email, createdAt: created.body.user.createdAt }))
    assert.equal(created.text.includes('password'), false)

    const duplicate = await attempt({ ...base, email: email.toUpperCase(), name: 'Autre' })
    expectError(duplicate, 409, 'Un compte existe déjà avec cette adresse.', 'email_exists')
    assert.deepEqual(duplicate.headers.getSetCookie(), [])

    const legacy = await register(call, 'inscription-legacy', { intent: 'legacy-migration' })
    assert.equal(legacy.res.body.revision, 0)
  })

  /* ------------------------------------------------------------------ */
  test('connexion, session et déconnexion', async () => {
    const account = await register(call, 'connexion')
    const attempt = (json) => call('/api/auth/login', { method: 'POST', json })
    expectError(await attempt({ email: account.email }), 400, PASSWORD_ERROR)
    expectError(await attempt({ email: 'incomplete@', password: PASSWORD }), 400, 'Cette adresse e-mail semble incomplète.')
    expectError(await attempt({ password: PASSWORD }), 400, 'Adresse e-mail est requis.')
    expectError(await attempt({ email: account.email, password: 'mauvais-mot-de-passe' }), 401, 'E-mail ou mot de passe incorrect.')
    expectError(await attempt({ email: emailFor('inconnu'), password: PASSWORD }), 401, 'E-mail ou mot de passe incorrect.')

    const logged = await login(call, ` ${account.email.toUpperCase()} `)
    keys(logged.res.body, ['user', 'revision', 'csrfToken'])
    assert.equal(logged.id, account.id)
    assert.equal(logged.res.body.revision, 0)
    assert.notEqual(logged.csrf, account.csrf)
    assert.notEqual(logged.cookie, account.cookie)
    assert.deepEqual(logged.user, account.user)

    // Session.
    expectError(await call('/api/auth/session'), 401, 'Authentification requise.')
    expectError(await call('/api/auth/session', { cookie: '__Host-cuisine_session=abc' }), 401, 'Authentification requise.')
    expectError(await call('/api/auth/session', { cookie: 'autre=1' }), 401, 'Authentification requise.')
    expectError(await call('/api/auth/session', { cookie: `__Host-cuisine_session=${'A'.repeat(43)}` }), 401, 'Session expirée.')
    const session = await call('/api/auth/session', { cookie: logged.cookie })
    expectJson(session, 200, { cors: false })
    assert.deepEqual(session.body, { user: account.user, revision: 0, csrfToken: logged.csrf })
    assert.deepEqual(session.headers.getSetCookie(), [])
    // Le premier cookie trouvé est retenu.
    expectJson(await call('/api/auth/session', { cookie: `${logged.cookie}; __Host-cuisine_session=${'B'.repeat(43)}` }), 200)

    // Déconnexion.
    expectError(await call('/api/auth/logout', { method: 'POST' }), 401, 'Authentification requise.')
    expectError(await call('/api/auth/logout', { method: 'POST', cookie: logged.cookie }), 403, 'Jeton CSRF invalide.')
    expectError(await call('/api/auth/logout', { method: 'POST', cookie: logged.cookie, csrf: account.csrf }), 403, 'Jeton CSRF invalide.')
    expectError(await call('/api/auth/logout', { method: 'POST', cookie: logged.cookie, csrf: 'x'.repeat(200) }), 403, 'Jeton CSRF invalide.')
    expectError(await call('/api/auth/logout', { method: 'POST', origin: null, ...authed(logged) }), 403, 'Origine requise ou non autorisée.')
    const out = await call('/api/auth/logout', { method: 'POST', ...authed(logged) })
    expectEmpty(out, 204)
    expectCors(out)
    expectClearedCookie(out)
    expectError(await call('/api/auth/session', { cookie: logged.cookie }), 401, 'Session expirée.')
    expectError(await call('/api/auth/logout', { method: 'POST', ...authed(logged) }), 401, 'Session expirée.')
    // L'autre session du même compte reste ouverte.
    expectJson(await call('/api/auth/session', { cookie: account.cookie }), 200)
  })

  /* ------------------------------------------------------------------ */
  test('synchronisation : GET et PUT, révision, conflit 409, mutation rejouée, normalisation', async () => {
    const account = await register(call, 'sync')
    expectError(await call('/api/sync'), 401, 'Authentification requise.')
    const initial = await call('/api/sync', { cookie: account.cookie })
    expectJson(initial, 200)
    keys(initial.body, ['user', 'revision', 'updatedAt', 'serverTime'])
    assert.equal(initial.body.revision, 0)
    assert.match(initial.body.updatedAt, ISO)
    assert.match(initial.body.serverTime, ISO)
    assert.deepEqual(initial.body.user, account.user)

    const put = (json, extra = {}) => call('/api/sync', { method: 'PUT', json, ...authed(account), ...extra })
    const snapshot = structuredClone(account.user)
    const mutationId = randomId()
    expectError(await call('/api/sync', { method: 'PUT', cookie: account.cookie, json: { baseRevision: 0, mutationId, snapshot } }), 403, 'Jeton CSRF invalide.')
    expectError(await put({ baseRevision: 0, mutationId, snapshot }, { origin: null }), 403, 'Origine requise ou non autorisée.')
    expectError(await call('/api/sync', { method: 'PUT', ...authed(account), raw: '{', contentType: 'application/json' }), 400, 'Corps JSON invalide.')
    for (const invalid of [
      { baseRevision: -1, mutationId }, { baseRevision: '0', mutationId }, { baseRevision: 0.5, mutationId }, { mutationId },
      { baseRevision: 0, mutationId: 'abc' }, { baseRevision: 0, mutationId: mutationId.toUpperCase() },
      { baseRevision: 0, mutationId: '10000000-0000-1000-8000-000000000001' },
    ]) expectError(await put({ ...invalid, snapshot }), 400, 'Mutation de synchronisation invalide.')
    expectError(await put({ baseRevision: 0, mutationId }), 400, 'Données synchronisées est invalide.')
    expectError(await put({ baseRevision: 0, mutationId, snapshot: [] }), 400, 'Données synchronisées est invalide.')
    expectError(await put({ baseRevision: 0, mutationId, snapshot: { ...snapshot, activeCountry: 'XX' } }), 400, 'Le pays actif est invalide.')
    expectError(await put({ baseRevision: 0, mutationId, snapshot: { ...snapshot, preferences: { ...snapshot.preferences, householdSize: 9 } } }), 400, 'Préférences invalides.')
    expectError(await put({ baseRevision: 0, mutationId, snapshot: { ...snapshot, favorites: ['../../secret'] } }), 400, 'Favoris contient une recette invalide.')
    expectError(await put({ baseRevision: 0, mutationId, snapshot: { ...snapshot, mealCountsByCountry: { JP: { snacksPerDay: 1, dessertsPerDay: 1 }, TH: 'x' } } }), 400, 'Quantités TH est invalide.')
    expectError(await put({ baseRevision: 0, mutationId, snapshot: { ...snapshot, plans: { 'semaine-1': { slots: {} } } } }), 400, 'Une semaine du planning est invalide.')
    expectError(await put({
      baseRevision: 0, mutationId,
      snapshot: { ...snapshot, plans: { '2026-W36': { weekKey: '2026-W36', generatedAt: 'pas-une-date', slots: { '2026-09-03:dinner': { recipeId: 'jp-001-a', country: 'JP', servings: 2, locked: false } } } } },
    }), 400, 'La date de génération du planning est invalide.')
    expectError(await put({ baseRevision: 0, mutationId, snapshot: { ...snapshot, recipeNotes: { 'jp-001-a': 'n'.repeat(5_001) } } }), 400, 'Note de recette est invalide.')

    // Succès : identité imposée par le serveur, doublons retirés, champs inconnus ignorés, planning normalisé.
    const sent = {
      ...snapshot,
      id: 'pirate', name: 'Pirate', email: 'pirate@example.test', createdAt: '2000-01-01T00:00:00.000Z', champInconnu: true,
      activeCountry: 'FR',
      favorites: ['fr-001-gratin', 'fr-001-gratin', ' jp-002-ramen '],
      recentlyViewed: ['it-003-pasta'],
      shoppingChecks: { ' 2026-W36 ': ['oeufs', 'oeufs', 'lait'] },
      recipeNotes: { 'fr-001-gratin': '  Moins salé\r\nplus de crème  ' },
      plans: {
        '2026-W36': {
          weekKey: 'ignoré', country: 'XX', generatedAt: '2026-09-03T08:01:02+02:00',
          slots: {
            '2026-09-03:dinner': { recipeId: 'fr-001-gratin', country: 'FR', servings: 2, locked: false, extra: 1 },
            '2026-09-04:lunch': { recipeId: 'jp-002-ramen', country: 'JP', servings: 1.5, locked: true },
          },
        },
        '2026-W37': { weekKey: '2026-W37', country: 'IT', slots: {} },
        '2026-W38': { slots: {} },
      },
    }
    const first = await put({ baseRevision: 0, mutationId, snapshot: sent })
    expectJson(first, 200, { cors: true })
    keys(first.body, ['user', 'revision', 'updatedAt'])
    assert.equal(first.body.revision, 1)
    assert.match(first.body.updatedAt, ISO)
    const expectedUser = {
      ...account.user,
      activeCountry: 'FR',
      favorites: ['fr-001-gratin', 'jp-002-ramen'],
      recentlyViewed: ['it-003-pasta'],
      shoppingChecks: { '2026-W36': ['oeufs', 'lait'] },
      recipeNotes: { 'fr-001-gratin': 'Moins salé\nplus de crème' },
      plans: {
        '2026-W36': {
          weekKey: '2026-W36', country: 'MIXED', generatedAt: '2026-09-03T06:01:02.000Z',
          slots: {
            '2026-09-03:dinner': { recipeId: 'fr-001-gratin', servings: 2, locked: false, country: 'FR' },
            '2026-09-04:lunch': { recipeId: 'jp-002-ramen', servings: 1.5, locked: true, country: 'JP' },
          },
        },
        '2026-W37': { weekKey: '2026-W37', country: 'IT', slots: {} },
        '2026-W38': { weekKey: '2026-W38', country: 'JP', slots: {} },
      },
    }
    assert.deepEqual(first.body.user, expectedUser)

    // Mutation rejouée : 200, duplicate, état courant.
    const replay = await put({ baseRevision: 0, mutationId, snapshot: account.user })
    expectJson(replay, 200)
    keys(replay.body, ['user', 'revision', 'updatedAt', 'duplicate'])
    assert.equal(replay.body.duplicate, true)
    assert.equal(replay.body.revision, 1)
    assert.deepEqual(replay.body.user, expectedUser)

    // Conflit : révision de base périmée ou future.
    for (const baseRevision of [0, 5]) {
      const conflict = await put({ baseRevision, mutationId: randomId(), snapshot: account.user })
      expectJson(conflict, 409)
      keys(conflict.body, ['conflict', 'user', 'revision', 'updatedAt', 'error'])
      assert.equal(conflict.body.conflict, true)
      assert.equal(conflict.body.error, 'Conflit de synchronisation.')
      assert.equal(conflict.body.revision, 1)
      assert.deepEqual(conflict.body.user, expectedUser)
    }

    const second = await put({ baseRevision: 1, mutationId: randomId(), snapshot: { ...expectedUser, favorites: [] } })
    expectJson(second, 200)
    assert.equal(second.body.revision, 2)
    assert.deepEqual(second.body.user.favorites, [])

    const reread = await call('/api/sync', { cookie: account.cookie })
    expectJson(reread, 200)
    assert.equal(reread.body.revision, 2)
    assert.deepEqual(reread.body.user, { ...expectedUser, favorites: [] })
    const session = await call('/api/auth/session', { cookie: account.cookie })
    assert.equal(session.body.revision, 2)
    assert.deepEqual(session.body.user, { ...expectedUser, favorites: [] })
  })

  test('synchronisation : un appareil pas encore à jour (pays inconnus) n’est pas bloqué', async () => {
    // Un ancien appareil ne connaît que les dix premiers pays : le serveur complète les autres
    // avec les goûters et desserts des préférences au lieu de refuser tout l’envoi.
    const account = await register(call, 'ancien-appareil')
    const ancien = structuredClone(account.user)
    ancien.preferences = { ...ancien.preferences, snacksPerDay: 2, dessertsPerDay: 0 }
    ancien.mealCountsByCountry = Object.fromEntries(COUNTRIES.slice(0, 10).map((c) => [c, { snacksPerDay: 3, dessertsPerDay: 1 }]))
    ancien.favorites = ['jp-001-a']
    const reponse = await call('/api/sync', { method: 'PUT', json: { baseRevision: 0, mutationId: randomId(), snapshot: ancien }, ...authed(account) })
    expectJson(reponse, 200)
    assert.equal(reponse.body.revision, 1)
    // Ordre des clés : celui d’insertion en mémoire, celui de jsonb avec PostgreSQL (Node comme Rust).
    assert.deepEqual(Object.keys(reponse.body.user.mealCountsByCountry).sort(), [...COUNTRIES].sort())
    for (const c of COUNTRIES.slice(0, 10)) assert.deepEqual(reponse.body.user.mealCountsByCountry[c], { snacksPerDay: 3, dessertsPerDay: 1 })
    for (const c of COUNTRIES.slice(10)) assert.deepEqual(reponse.body.user.mealCountsByCountry[c], { snacksPerDay: 2, dessertsPerDay: 0 })
    assert.deepEqual(reponse.body.user.favorites, ['jp-001-a'])
    // L’appareil à jour relit l’ensemble complet.
    const relu = await call('/api/sync', { cookie: account.cookie })
    assert.deepEqual(relu.body.user.mealCountsByCountry, reponse.body.user.mealCountsByCountry)
  })

  /* ------------------------------------------------------------------ */
  test('migration historique : POST /api/sync/legacy-import', async () => {
    const account = await register(call, 'legacy-import')
    const importLegacy = (json, extra = {}) => call('/api/sync/legacy-import', { method: 'POST', json, ...authed(account), ...extra })
    const legacy = {
      ...account.user,
      activeCountry: 'IT',
      preferences: { ...account.user.preferences, householdSize: 4 },
      favorites: ['it-001-pasta'],
      recipeNotes: { 'it-001-pasta': 'Note historique', 'jp-001-a': 'Ancienne' },
      plans: { '2026-W36': { weekKey: '2026-W36', country: 'IT', slots: {} } },
      shoppingChecks: { '2026-W36': ['tomates'] },
    }
    expectError(await call('/api/sync/legacy-import', { method: 'POST', json: { sourceId: 'x', snapshot: legacy } }), 401, 'Authentification requise.')
    expectError(await importLegacy({ sourceId: 'x', snapshot: legacy }, { csrf: null }), 403, 'Jeton CSRF invalide.')
    expectError(await importLegacy({ snapshot: legacy }), 400, 'Identifiant de migration est requis.')
    expectError(await importLegacy({ sourceId: 'x'.repeat(241), snapshot: legacy }), 400, 'Identifiant de migration est invalide.')
    expectError(await importLegacy({ sourceId: 'x', snapshot: { ...legacy, activeCountry: 'XX' } }), 400, 'Le pays actif est invalide.')

    const sourceId = `appareil-${RUN}`
    const first = await importLegacy({ sourceId, snapshot: legacy })
    expectJson(first, 200, { cors: true })
    keys(first.body, ['user', 'revision', 'updatedAt', 'imported'])
    assert.equal(first.body.imported, true)
    assert.equal(first.body.revision, 1)
    // Compte encore vierge (révision 0) : les préférences historiques l'emportent.
    const afterFirst = {
      ...account.user,
      activeCountry: 'IT',
      preferences: legacy.preferences,
      favorites: ['it-001-pasta'],
      recipeNotes: legacy.recipeNotes,
      plans: legacy.plans,
      shoppingChecks: { '2026-W36': ['tomates'] },
    }
    assert.deepEqual(first.body.user, afterFirst)

    const again = await importLegacy({ sourceId, snapshot: { ...legacy, favorites: ['jp-009-x'] } })
    expectJson(again, 200)
    assert.equal(again.body.imported, false)
    assert.equal(again.body.revision, 1)
    assert.deepEqual(again.body.user, afterFirst)

    // Compte déjà modifié : les préférences actuelles restent, les listes fusionnent (actuelles d'abord).
    const other = await importLegacy({
      sourceId: `${sourceId}-2`,
      snapshot: {
        ...legacy, activeCountry: 'FR', preferences: { ...legacy.preferences, householdSize: 6 },
        favorites: ['fr-001-b', 'it-001-pasta'], recipeNotes: { 'it-001-pasta': 'Écrasée ?' },
        plans: { '2026-W36': { weekKey: '2026-W36', country: 'FR', slots: {} }, '2026-W40': { weekKey: '2026-W40', country: 'FR', slots: {} } },
        shoppingChecks: { '2026-W36': ['lait', 'tomates'], '2026-W40': ['pain'] },
      },
    })
    expectJson(other, 200)
    assert.equal(other.body.imported, true)
    assert.equal(other.body.revision, 2)
    assert.deepEqual(other.body.user, {
      ...afterFirst,
      favorites: ['it-001-pasta', 'fr-001-b'],
      plans: { '2026-W36': legacy.plans['2026-W36'], '2026-W40': { weekKey: '2026-W40', country: 'FR', slots: {} } },
      shoppingChecks: { '2026-W36': ['tomates', 'lait'], '2026-W40': ['pain'] },
    })
    const sync = await call('/api/sync', { cookie: account.cookie })
    assert.equal(sync.body.revision, 2)
    assert.deepEqual(sync.body.user, other.body.user)
  })

  /* ------------------------------------------------------------------ */
  test('suppression de compte : mot de passe, deletionId, deletion-status, tombstone', async () => {
    const status = (deletionId, extra = {}) => call('/api/account/deletion-status', { method: 'POST', json: { deletionId }, ...extra })
    expectError(await status(randomId(), { origin: null }), 403, 'Origine requise ou non autorisée.')
    for (const invalid of [undefined, 'abc', randomId().toUpperCase(), '10000000-0000-1000-8000-000000000001', 42]) {
      expectError(await status(invalid), 400, 'Identifiant de suppression invalide.')
    }
    const unknown = await status(randomId())
    expectJson(unknown, 200, { cors: true })
    assert.deepEqual(unknown.body, { completed: false })

    const account = await register(call, 'suppression')
    const story = await createStory(account)
    const photoPost = await createPost(account)
    const remove = (json, extra = {}) => call('/api/account', { method: 'DELETE', json, ...authed(account), ...extra })
    const deletionId = randomId()
    expectError(await call('/api/account', { method: 'DELETE', json: { password: PASSWORD, deletionId } }), 401, 'Authentification requise.')
    expectError(await remove({ password: PASSWORD, deletionId }, { csrf: null }), 403, 'Jeton CSRF invalide.')
    expectError(await remove({ password: PASSWORD, deletionId }, { origin: null }), 403, 'Origine requise ou non autorisée.')
    expectError(await remove({ password: PASSWORD, deletionId: 'abc' }), 400, 'Identifiant de suppression invalide.')
    expectError(await remove({ password: PASSWORD }), 400, 'Identifiant de suppression invalide.')
    expectError(await remove({ password: 'court', deletionId }), 400, PASSWORD_ERROR)
    expectError(await remove({ password: 'mauvais-mot-de-passe', deletionId }), 403, 'Mot de passe incorrect.', 'invalid_password')
    expectJson(await call('/api/auth/session', { cookie: account.cookie }), 200)
    assert.deepEqual((await status(deletionId)).body, { completed: false })

    const deleted = await remove({ password: PASSWORD, deletionId })
    expectEmpty(deleted, 204)
    expectCors(deleted)
    expectClearedCookie(deleted)
    assert.deepEqual((await status(deletionId)).body, { completed: true })
    expectError(await call('/api/auth/session', { cookie: account.cookie }), 401, 'Session expirée.')
    expectError(await remove({ password: PASSWORD, deletionId }), 401, 'Session expirée.')
    expectError(await call('/api/auth/login', { method: 'POST', json: { email: account.email, password: PASSWORD } }), 401, 'E-mail ou mot de passe incorrect.')
    await expectPhotoGone(story.photoUrl)
    await expectPhotoGone(photoPost.photoUrl)
    assert.deepEqual((await call(`/api/social/posts?author=${account.id}`)).body.posts, [])
    assert.equal((await call('/api/social/stories')).body.stories.some((entry) => entry.id === story.id), false)
    expectError(await call(`/api/social/profile?target=user:${account.id}`), 404, 'Profil introuvable.')

    // Tombstone : une migration automatique ne recrée pas le compte, une création explicite le peut.
    const blocked = await call('/api/auth/register', { method: 'POST', json: { name: 'Copie', email: account.email, password: PASSWORD, intent: 'legacy-migration' } })
    expectError(blocked, 410, 'Ce compte historique a été supprimé et ne peut pas être recréé automatiquement.', 'legacy_account_deleted')
    assert.deepEqual((await status(deletionId)).body, { completed: true })
    const recreated = await register(call, 'suppression', { name: 'Nouveau compte' })
    assert.notEqual(recreated.id, account.id)
    assert.deepEqual((await status(deletionId)).body, { completed: false })
  })

  /* ------------------------------------------------------------------ */
  test('stories : validation des photos, création, liste, photo servie, suppression', async () => {
    const alice = await register(call, 'story-alice')
    const bob = await register(call, 'story-bob')
    const listed = await call('/api/social/stories')
    expectJson(listed, 200, { cors: false })
    keys(listed.body, ['stories', 'hasMore', 'serverTime'])
    assert.equal(typeof listed.body.hasMore, 'boolean')
    assert.match(listed.body.serverTime, ISO)

    const publish = (json, extra = {}) => call('/api/social/stories', { method: 'POST', json, ...authed(alice), ...extra })
    expectError(await call('/api/social/stories', { method: 'POST', json: { photoDataUrl: STORY_PNG } }), 401, 'Authentification requise.')
    expectError(await publish({ photoDataUrl: STORY_PNG }, { csrf: null }), 403, 'Jeton CSRF invalide.')
    expectError(await publish({}), 400, 'La photo est requise.')
    expectError(await publish({ photoDataUrl: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' }), 400, 'Format de photo non pris en charge.')
    expectError(await publish({ photoDataUrl: 'https://exemple.test/photo.png' }), 400, 'Format de photo non pris en charge.')
    expectError(await publish({ photoDataUrl: 'data:image/png;base64,abc' }), 400, 'Encodage de photo invalide.')
    expectError(await publish({ photoDataUrl: 'data:image/png;base64,SGVsbG8=' }), 400, 'Le contenu envoyé n’est pas une image valide.')
    expectError(await publish({ photoDataUrl: SQUARE_PNG }), 400, 'La photo de story doit être au format vertical 9:16.')
    expectError(await publish({ photoDataUrl: POST_PNG }), 400, 'La photo de story doit être au format vertical 9:16.')
    expectError(await publish({ photoDataUrl: `data:image/png;base64,${'A'.repeat(2_900_000)}` }), 413, 'La photo est trop volumineuse.')
    expectError(await publish({ photoDataUrl: STORY_PNG, caption: 'c'.repeat(281) }), 400, 'Légende est invalide.')
    expectError(await publish({ photoDataUrl: STORY_PNG, recipeId: 'it-001-pasta', recipeCountry: 'FR', recipeTitle: 'Pasta' }), 400, 'Référence de recette invalide.')
    expectError(await publish({ photoDataUrl: STORY_PNG, recipeId: 'IT-001', recipeCountry: 'IT', recipeTitle: 'Pasta' }), 400, 'Référence de recette invalide.')
    expectError(await publish({ photoDataUrl: STORY_PNG, recipeId: 'it-001-pasta', recipeCountry: 'IT' }), 400, 'Titre de recette est requis.')
    expectError(await publish({ photoDataUrl: STORY_PNG, recipeId: 'it-001-pasta', recipeTitle: 'Pasta' }), 400, 'Pays de recette est requis.')
    expectError(await publish({ photoDataUrl: STORY_PNG, sharedNote: 'Sans recette' }), 400, 'Une recette doit être associée avant de partager sa note.')
    const withRecipe = { photoDataUrl: STORY_PNG, caption: ' Dîner\r\nen famille ', recipeId: 'it-001-pasta', recipeCountry: 'it', recipeTitle: ' Pasta ', sharedNote: ' Ajouter du citron ' }
    expectError(await publish(withRecipe), 400, 'Le partage de la note exige un consentement explicite.')
    expectError(await publish({ ...withRecipe, shareNoteConsent: 'true' }), 400, 'Le partage de la note exige un consentement explicite.')

    const full = await publish({ ...withRecipe, shareNoteConsent: true })
    expectJson(full, 201, { cors: true })
    keys(full.body, ['story'])
    const story = full.body.story
    keys(story, [...STORY_KEYS, ...RECIPE_KEYS, 'sharedNote'])
    assert.match(story.id, UUID)
    assert.equal(story.authorId, alice.id)
    assert.equal(story.authorName, alice.name)
    assert.equal(story.photoUrl, `/uploads/${story.id}.png`)
    assert.equal(story.caption, 'Dîner\nen famille')
    assert.deepEqual([story.recipeId, story.recipeCountry, story.recipeTitle, story.sharedNote], ['it-001-pasta', 'IT', 'Pasta', 'Ajouter du citron'])
    assert.match(story.createdAt, ISO)
    assert.equal(Date.parse(story.expiresAt) - Date.parse(story.createdAt), 24 * 60 * 60 * 1_000)

    await pause()
    const minimal = await createStory(alice, { photoDataUrl: STORY_PNG })
    keys(minimal, STORY_KEYS)
    assert.equal(minimal.caption, '')
    // Recette sans note : pas de sharedNote.
    await pause()
    const noNote = await createStory(alice, { photoDataUrl: STORY_PNG, recipeId: 'jp-001-a', recipeCountry: 'JP', recipeTitle: 'A', sharedNote: '  ', shareNoteConsent: false })
    keys(noNote, [...STORY_KEYS, ...RECIPE_KEYS])

    const jpeg = storyJpeg()
    const webp = storyWebp()
    await pause()
    const bobJpeg = await createStory(bob, { photoDataUrl: jpeg.dataUrl, caption: 'JPEG' })
    await pause()
    const bobWebp = await createStory(bob, { photoDataUrl: webp.dataUrl, caption: 'WebP' })
    assert.equal(bobJpeg.photoUrl, `/uploads/${bobJpeg.id}.jpg`)
    assert.equal(bobWebp.photoUrl, `/uploads/${bobWebp.id}.webp`)

    await expectPhoto(story.photoUrl, 'image/png', dataUrlBytes(STORY_PNG))
    await expectPhoto(bobJpeg.photoUrl, 'image/jpeg', jpeg.bytes)
    await expectPhoto(bobWebp.photoUrl, 'image/webp', webp.bytes)

    const after = await call('/api/social/stories')
    expectJson(after, 200)
    const mine = after.body.stories.filter((entry) => [story.id, minimal.id, noNote.id, bobJpeg.id, bobWebp.id].includes(entry.id))
    // Plus récentes d'abord.
    assert.deepEqual(mine, [bobWebp, bobJpeg, noNote, minimal, story])

    const removeStory = (account, id, extra = {}) => call(`/api/social/stories/${id}`, { method: 'DELETE', ...authed(account), ...extra })
    expectError(await call(`/api/social/stories/${story.id}`, { method: 'DELETE' }), 401, 'Authentification requise.')
    expectError(await removeStory(alice, story.id, { csrf: null }), 403, 'Jeton CSRF invalide.')
    expectError(await removeStory(bob, story.id), 404, 'Story introuvable ou non autorisée.')
    expectError(await removeStory(alice, randomId()), 404, 'Story introuvable ou non autorisée.')
    const removed = await removeStory(alice, story.id)
    expectEmpty(removed, 204)
    expectCors(removed)
    await expectPhotoGone(story.photoUrl)
    expectError(await removeStory(alice, story.id), 404, 'Story introuvable ou non autorisée.')
    assert.equal((await call('/api/social/stories')).body.stories.some((entry) => entry.id === story.id), false)
  })

  /* ------------------------------------------------------------------ */
  test('publications : validation, création, liste paginée before/limit/author, suppression', async () => {
    const carol = await register(call, 'post-carol')
    const dave = await register(call, 'post-dave')
    const publish = (json, extra = {}) => call('/api/social/posts', { method: 'POST', json, ...authed(carol), ...extra })
    expectError(await call('/api/social/posts', { method: 'POST', json: { photoDataUrl: POST_PNG } }), 401, 'Authentification requise.')
    expectError(await publish({ photoDataUrl: POST_PNG }, { csrf: null }), 403, 'Jeton CSRF invalide.')
    expectError(await publish({ caption: 'x' }), 400, 'La photo est requise.')
    expectError(await publish({ photoDataUrl: STORY_PNG }), 400, 'La photo de publication doit être au format 4:5.')
    expectError(await publish({ photoDataUrl: SQUARE_PNG }), 400, 'La photo de publication doit être au format 4:5.')
    expectError(await publish({ photoDataUrl: POST_PNG, caption: 'c'.repeat(2_201) }), 400, 'Légende est invalide.')
    expectError(await publish({ photoDataUrl: POST_PNG, caption: 42 }), 400, 'Légende est invalide.')
    expectError(await publish({ photoDataUrl: POST_PNG, recipeId: 'fr-401-veloutes', recipeCountry: 'IT', recipeTitle: 'X' }), 400, 'Référence de recette invalide.')
    expectError(await publish({ photoDataUrl: POST_PNG, recipeTitle: 'Sans recette' }), 400, 'Référence de recette invalide.')
    expectError(await publish({ photoDataUrl: POST_PNG, recipeCountry: 'FR' }), 400, 'Référence de recette invalide.')

    const first = await createPost(carol, { photoDataUrl: POST_PNG, caption: ' Premier\r\nplat ' })
    keys(first, POST_KEYS)
    assert.match(first.id, UUID)
    assert.equal(first.authorId, carol.id)
    assert.equal(first.authorName, carol.name)
    assert.equal(first.caption, 'Premier\nplat')
    assert.equal(first.photoUrl, `/uploads/${first.id}.png`)
    assert.match(first.createdAt, ISO)
    await pause()
    const second = await createPost(carol, { photoDataUrl: POST_PNG, caption: 'Gratin', recipeId: 'fr-401-veloutes-potiron', recipeCountry: 'fr', recipeTitle: 'Velouté de potiron' })
    keys(second, [...POST_KEYS, ...RECIPE_KEYS])
    assert.deepEqual([second.recipeId, second.recipeCountry, second.recipeTitle], ['fr-401-veloutes-potiron', 'FR', 'Velouté de potiron'])
    await expectPhoto(first.photoUrl, 'image/png', dataUrlBytes(POST_PNG))

    const list = async (query) => {
      const res = await call(`/api/social/posts${query}`)
      expectJson(res, 200, { cors: false })
      keys(res.body, ['posts', 'hasMore', 'serverTime'])
      assert.match(res.body.serverTime, ISO)
      return res.body
    }
    const byAuthor = `?author=${carol.id}`
    assert.deepEqual(await list(byAuthor).then(({ posts, hasMore }) => ({ posts, hasMore })), { posts: [second, first], hasMore: false })
    const page1 = await list(`${byAuthor}&limit=1`)
    assert.deepEqual([page1.posts, page1.hasMore], [[second], true])
    const page2 = await list(`${byAuthor}&limit=1&before=${encodeURIComponent(second.createdAt)}`)
    assert.deepEqual([page2.posts, page2.hasMore], [[first], false])
    assert.deepEqual((await list(`${byAuthor}&before=${encodeURIComponent(first.createdAt)}`)).posts, [])
    // limit borné à [1, 50], valeur illisible = 20 ; before illisible = ignoré.
    const clamped = await list(`${byAuthor}&limit=0`)
    assert.deepEqual([clamped.posts, clamped.hasMore], [[second], true])
    assert.deepEqual((await list(`${byAuthor}&limit=-5`)).posts, [second])
    assert.deepEqual((await list(`${byAuthor}&limit=abc`)).posts, [second, first])
    assert.deepEqual((await list(`${byAuthor}&limit=1000`)).posts, [second, first])
    assert.deepEqual((await list(`${byAuthor}&before=pas-une-date`)).posts, [second, first])
    assert.deepEqual((await list(`?author=${randomId()}`)).posts, [])
    // author vide = pas de filtre.
    assert.ok((await list('?author=')).posts.some((entry) => entry.id === second.id))
    expectError(await call('/api/social/posts?author=abc'), 400, 'Auteur invalide.')
    expectError(await call(`/api/social/posts?author=${carol.id.toUpperCase()}`), 400, 'Auteur invalide.')
    const global = await list('?limit=50')
    assert.ok(global.posts.length <= 50)
    assert.ok(global.posts.some((entry) => entry.id === second.id), 'la publication apparaît dans le fil global')

    const removePost = (account, id, extra = {}) => call(`/api/social/posts/${id}`, { method: 'DELETE', ...authed(account), ...extra })
    expectError(await call(`/api/social/posts/${first.id}`, { method: 'DELETE' }), 401, 'Authentification requise.')
    expectError(await removePost(carol, first.id, { csrf: null }), 403, 'Jeton CSRF invalide.')
    expectError(await removePost(dave, first.id), 404, 'Publication introuvable ou non autorisée.')
    expectError(await removePost(carol, randomId()), 404, 'Publication introuvable ou non autorisée.')
    const removed = await removePost(carol, first.id)
    expectEmpty(removed, 204)
    expectCors(removed)
    await expectPhotoGone(first.photoUrl)
    expectError(await removePost(carol, first.id), 404, 'Publication introuvable ou non autorisée.')
    assert.deepEqual((await list(byAuthor)).posts, [second])
  })

  /* ------------------------------------------------------------------ */
  test('interactions : engagement, J’aime, commentaires, abonnements, profil, activité', async () => {
    const erin = await register(call, 'social-erin')
    const frank = await register(call, 'social-frank')
    const gina = await register(call, 'social-gina')
    const photoPost = await createPost(erin, { photoDataUrl: POST_PNG, caption: 'Mon gratin' })
    const P = `post:${photoPost.id}`
    const R = `recipe:jp-001-${RUN}`
    const engagement = async (targets, account) => {
      const res = await call(`/api/social/engagement?targets=${encodeURIComponent(targets)}`, account ? { cookie: account.cookie } : {})
      expectJson(res, 200)
      keys(res.body, ['engagement'])
      return res.body.engagement
    }

    // Engagement.
    assert.deepEqual(await engagement(''), {})
    assert.deepEqual((await call('/api/social/engagement')).body, { engagement: {} })
    expectError(await call('/api/social/engagement?targets=post:abc'), 400, 'Publication invalide.')
    expectError(await call(`/api/social/engagement?targets=${encodeURIComponent('recipe:xx-001-a')}`), 400, 'Publication invalide.')
    expectError(await call(`/api/social/engagement?targets=${encodeURIComponent('recipe:JP-001')}`), 400, 'Publication invalide.')
    expectError(await call(`/api/social/engagement?targets=${Array.from({ length: 61 }, (_, i) => `recipe:jp-${i}`).join(',')}`), 400, 'Trop de publications demandées.')
    // Une publication inconnue n'est pas une erreur pour l'engagement.
    const unknownTarget = `post:${randomId()}`
    assert.deepEqual(await engagement(`${unknownTarget},${unknownTarget},`), { [unknownTarget]: { likes: 0, comments: 0, liked: false, likedBy: null } })

    // J'aime.
    const like = (account, json, extra = {}) => call('/api/social/likes', { method: 'POST', json, ...authed(account), ...extra })
    const unlike = (account, target, extra = {}) => call(`/api/social/likes${target === undefined ? '' : `?target=${encodeURIComponent(target)}`}`, { method: 'DELETE', ...authed(account), ...extra })
    expectError(await call('/api/social/likes', { method: 'POST', json: { target: P } }), 401, 'Authentification requise.')
    expectError(await like(frank, { target: P }, { csrf: null }), 403, 'Jeton CSRF invalide.')
    expectError(await like(frank, { target: 'post:../x' }), 400, 'Publication invalide.')
    expectError(await like(frank, {}), 400, 'Publication invalide.')
    expectError(await like(frank, { target: `post:${randomId()}` }), 404, 'Publication introuvable.')
    const liked = await like(frank, { target: P })
    expectJson(liked, 200, { cors: true })
    assert.deepEqual(liked.body, { target: P, likes: 1, comments: 0, liked: true, likedBy: null })
    assert.deepEqual((await like(frank, { target: P })).body, { target: P, likes: 1, comments: 0, liked: true, likedBy: null })
    await pause()
    assert.deepEqual((await like(gina, { target: P })).body, { target: P, likes: 2, comments: 0, liked: true, likedBy: frank.name })
    assert.deepEqual((await like(erin, { target: R })).body, { target: R, likes: 1, comments: 0, liked: true, likedBy: null })
    assert.deepEqual(await engagement(`${P},${R}`, erin), {
      [P]: { likes: 2, comments: 0, liked: false, likedBy: gina.name },
      [R]: { likes: 1, comments: 0, liked: true, likedBy: null },
    })
    assert.deepEqual(await engagement(P), { [P]: { likes: 2, comments: 0, liked: false, likedBy: gina.name } })
    assert.deepEqual(await engagement(P, gina), { [P]: { likes: 2, comments: 0, liked: true, likedBy: frank.name } })
    expectError(await unlike(frank), 400, 'Publication invalide.')
    expectError(await unlike(frank, `post:${randomId()}`), 404, 'Publication introuvable.')
    const unliked = await unlike(frank, P)
    expectJson(unliked, 200, { cors: true })
    assert.deepEqual(unliked.body, { target: P, likes: 1, comments: 0, liked: false, likedBy: gina.name })
    assert.deepEqual((await unlike(frank, P)).body, { target: P, likes: 1, comments: 0, liked: false, likedBy: gina.name })

    // Commentaires.
    const comment = (account, json, extra = {}) => call('/api/social/comments', { method: 'POST', json, ...authed(account), ...extra })
    const comments = async (query) => {
      const res = await call(`/api/social/comments${query}`)
      expectJson(res, 200, { cors: false })
      keys(res.body, ['comments', 'hasMore'])
      return res.body
    }
    expectError(await call('/api/social/comments'), 400, 'Publication invalide.')
    expectError(await call('/api/social/comments?target=post:abc'), 400, 'Publication invalide.')
    expectError(await call('/api/social/comments', { method: 'POST', json: { target: P, body: 'x' } }), 401, 'Authentification requise.')
    expectError(await comment(frank, { target: P, body: 'x' }, { csrf: null }), 403, 'Jeton CSRF invalide.')
    expectError(await comment(frank, { target: P }), 400, 'Commentaire est requis.')
    expectError(await comment(frank, { target: P, body: '   ' }), 400, 'Commentaire est requis.')
    expectError(await comment(frank, { target: P, body: 'c'.repeat(1_001) }), 400, 'Commentaire est invalide.')
    expectError(await comment(frank, { target: P, body: 42 }), 400, 'Commentaire est invalide.')
    expectError(await comment(frank, { target: `post:${randomId()}`, body: 'x' }), 404, 'Publication introuvable.')
    expectError(await comment(frank, { target: 'recipe:zz-001', body: 'x' }), 400, 'Publication invalide.')
    await pause()
    const created = await comment(frank, { target: P, body: ' Ça a l’air délicieux\r\n ' })
    expectJson(created, 201, { cors: true })
    keys(created.body, ['comment'])
    const c1 = created.body.comment
    keys(c1, COMMENT_KEYS)
    assert.match(c1.id, UUID)
    assert.deepEqual([c1.target, c1.authorId, c1.authorName, c1.body], [P, frank.id, frank.name, 'Ça a l’air délicieux'])
    assert.match(c1.createdAt, ISO)
    await pause()
    const c2 = (await comment(gina, { target: P, body: 'Ligne 1\r\nLigne 2' })).body.comment
    assert.equal(c2.body, 'Ligne 1\nLigne 2')
    const c3 = (await comment(frank, { target: R, body: 'Sur une recette' })).body.comment
    assert.deepEqual(await comments(`?target=${encodeURIComponent(P)}`), { comments: [c2, c1], hasMore: false })
    assert.deepEqual(await comments(`?target=${encodeURIComponent(P)}&before=${encodeURIComponent(c2.createdAt)}`), { comments: [c1], hasMore: false })
    assert.deepEqual(await comments(`?target=${encodeURIComponent(R)}`), { comments: [c3], hasMore: false })
    assert.deepEqual(await comments(`?target=${encodeURIComponent(`post:${randomId()}`)}`), { comments: [], hasMore: false })
    assert.deepEqual(await engagement(P, erin), { [P]: { likes: 1, comments: 2, liked: false, likedBy: gina.name } })

    // Abonnements.
    const follow = (account, json, extra = {}) => call('/api/social/follows', { method: 'POST', json, ...authed(account), ...extra })
    const unfollow = (account, target) => call(`/api/social/follows${target === undefined ? '' : `?target=${encodeURIComponent(target)}`}`, { method: 'DELETE', ...authed(account) })
    const following = async (account) => {
      const res = await call('/api/social/follows', { cookie: account.cookie })
      expectJson(res, 200)
      keys(res.body, ['following'])
      return res.body.following
    }
    expectError(await call('/api/social/follows'), 401, 'Authentification requise.')
    assert.deepEqual(await following(frank), [])
    expectError(await call('/api/social/follows', { method: 'POST', json: { target: `user:${erin.id}` } }), 401, 'Authentification requise.')
    expectError(await follow(frank, { target: `user:${erin.id}` }, { csrf: null }), 403, 'Jeton CSRF invalide.')
    expectError(await follow(frank, { target: `user:${frank.id}` }), 400, 'Vous ne pouvez pas vous suivre vous-même.')
    for (const target of ['user:abc', 'country:XX', 'country:jp', 'pays:JP', undefined]) {
      expectError(await follow(frank, { target }), 400, 'Compte invalide.')
    }
    expectError(await follow(frank, { target: `user:${randomId()}` }), 404, 'Profil introuvable.')
    await pause()
    const countryFollow = await follow(frank, { target: 'country:JP' })
    expectJson(countryFollow, 200, { cors: true })
    keys(countryFollow.body, ['target', 'following', 'followers'])
    assert.equal(countryFollow.body.target, 'country:JP')
    // Particularité figée : `following` vaut toujours 0 (écrasé par les statistiques), pas un booléen.
    assert.equal(countryFollow.body.following, 0)
    assert.ok(Number.isInteger(countryFollow.body.followers) && countryFollow.body.followers >= 1)
    await pause()
    const userFollow = await follow(frank, { target: `user:${erin.id}` })
    expectJson(userFollow, 200)
    assert.deepEqual(userFollow.body, { target: `user:${erin.id}`, following: 0, followers: 1 })
    assert.deepEqual((await follow(frank, { target: `user:${erin.id}` })).body, { target: `user:${erin.id}`, following: 0, followers: 1 })
    assert.deepEqual(await following(frank), [`user:${erin.id}`, 'country:JP'])
    expectError(await unfollow(frank), 400, 'Compte invalide.')
    expectError(await unfollow(frank, `user:${frank.id}`), 400, 'Vous ne pouvez pas vous suivre vous-même.')
    const countryUnfollow = await unfollow(frank, 'country:JP')
    expectJson(countryUnfollow, 200)
    assert.deepEqual(countryUnfollow.body, { target: 'country:JP', following: 0, followers: countryFollow.body.followers - 1 })
    assert.deepEqual(await following(frank), [`user:${erin.id}`])

    // Profils.
    const profile = async (target, account) => {
      const res = await call(`/api/social/profile${target === undefined ? '' : `?target=${encodeURIComponent(target)}`}`, account ? { cookie: account.cookie } : {})
      return res
    }
    expectError(await profile(undefined), 400, 'Compte invalide.')
    expectError(await profile('user:abc'), 400, 'Compte invalide.')
    expectError(await profile(`user:${randomId()}`), 404, 'Profil introuvable.')
    const erinSeenByFrank = await profile(`user:${erin.id}`, frank)
    expectJson(erinSeenByFrank, 200, { cors: false })
    assert.deepEqual(erinSeenByFrank.body, { target: `user:${erin.id}`, name: erin.name, followers: 1, following: 0, posts: 1, viewerFollows: true })
    assert.deepEqual((await profile(`user:${erin.id}`)).body, { target: `user:${erin.id}`, name: erin.name, followers: 1, following: 0, posts: 1, viewerFollows: false })
    assert.deepEqual((await profile(`user:${frank.id}`, { cookie: 'x=y' })).body, { target: `user:${frank.id}`, name: frank.name, followers: 0, following: 1, posts: 0, viewerFollows: false })
    const country = await profile('country:JP', frank)
    expectJson(country, 200)
    keys(country.body, ['target', 'name', 'followers', 'following', 'posts', 'viewerFollows'])
    assert.deepEqual({ ...country.body, followers: 0 }, { target: 'country:JP', name: null, followers: 0, following: 0, posts: null, viewerFollows: false })
    assert.ok(Number.isInteger(country.body.followers))

    // Activité (plus récente d'abord) : abonnement, commentaires, J'aime restants.
    expectError(await call('/api/social/activity'), 401, 'Authentification requise.')
    const activity = await call('/api/social/activity', { cookie: erin.cookie })
    expectJson(activity, 200)
    keys(activity.body, ['activity'])
    const items = activity.body.activity
    assert.deepEqual(items.map((item) => [item.type, item.actorId]), [['follow', frank.id], ['comment', gina.id], ['comment', frank.id], ['like', gina.id]])
    for (const item of items) assert.match(item.createdAt, ISO)
    const strip = ({ createdAt, ...rest }) => rest
    assert.deepEqual(items.map(strip), [
      { type: 'follow', actorId: frank.id, actorName: frank.name },
      { type: 'comment', actorId: gina.id, actorName: gina.name, postId: photoPost.id, photoUrl: photoPost.photoUrl, body: c2.body },
      { type: 'comment', actorId: frank.id, actorName: frank.name, postId: photoPost.id, photoUrl: photoPost.photoUrl, body: c1.body },
      { type: 'like', actorId: gina.id, actorName: gina.name, postId: photoPost.id, photoUrl: photoPost.photoUrl },
    ])
    assert.deepEqual((await call('/api/social/activity', { cookie: frank.cookie })).body, { activity: [] })

    // Suppression des commentaires : auteur du commentaire ou auteur de la publication.
    const removeComment = (account, id, extra = {}) => call(`/api/social/comments/${id}`, { method: 'DELETE', ...authed(account), ...extra })
    expectError(await call(`/api/social/comments/${c1.id}`, { method: 'DELETE' }), 401, 'Authentification requise.')
    expectError(await removeComment(frank, c2.id, { csrf: null }), 403, 'Jeton CSRF invalide.')
    expectError(await removeComment(frank, c2.id), 404, 'Commentaire introuvable ou non autorisé.')
    expectError(await removeComment(erin, c3.id), 404, 'Commentaire introuvable ou non autorisé.')
    expectError(await removeComment(erin, randomId()), 404, 'Commentaire introuvable ou non autorisé.')
    const byPostAuthor = await removeComment(erin, c1.id)
    expectEmpty(byPostAuthor, 204)
    expectCors(byPostAuthor)
    expectEmpty(await removeComment(gina, c2.id), 204)
    expectEmpty(await removeComment(frank, c3.id), 204)
    expectError(await removeComment(frank, c3.id), 404, 'Commentaire introuvable ou non autorisé.')
    assert.deepEqual(await comments(`?target=${encodeURIComponent(P)}`), { comments: [], hasMore: false })

    // Suppression de la publication : ses J'aime et commentaires disparaissent.
    await comment(frank, { target: P, body: 'Encore' })
    expectEmpty(await call(`/api/social/posts/${photoPost.id}`, { method: 'DELETE', ...authed(erin) }), 204)
    assert.deepEqual(await engagement(P), { [P]: { likes: 0, comments: 0, liked: false, likedBy: null } })
    assert.deepEqual(await comments(`?target=${encodeURIComponent(P)}`), { comments: [], hasMore: false })
    expectError(await like(frank, { target: P }), 404, 'Publication introuvable.')
    assert.deepEqual((await profile(`user:${erin.id}`)).body.posts, 0)
  })

  /* ------------------------------------------------------------------ */
  test('signalements et administration', async () => {
    let admin
    const adminRegistration = await call('/api/auth/register', { method: 'POST', json: { name: `admin-${RUN}`, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, intent: 'create' } })
    if (adminRegistration.status === 409) admin = await login(call, ADMIN_EMAIL, ADMIN_PASSWORD)
    else {
      expectJson(adminRegistration, 201)
      admin = { cookie: cookieOf(adminRegistration), csrf: adminRegistration.body.csrfToken, id: adminRegistration.body.user.id }
    }
    const hana = await register(call, 'report-hana')
    const ivan = await register(call, 'report-ivan')
    const hanaPost = await createPost(hana, { photoDataUrl: POST_PNG, caption: 'À signaler' })
    const hanaStory = await createStory(hana, { photoDataUrl: STORY_PNG, caption: 'Story signalée' })
    const hanaComment = (await call('/api/social/comments', { method: 'POST', json: { target: `post:${hanaPost.id}`, body: 'Commentaire déplacé' }, ...authed(hana) })).body.comment
    const T = {
      post: `post:${hanaPost.id}`, story: `story:${hanaStory.id}`, comment: `comment:${hanaComment.id}`, user: `user:${hana.id}`,
    }

    // Signaler.
    const report = (account, json, extra = {}) => call('/api/social/reports', { method: 'POST', json, ...authed(account), ...extra })
    expectError(await call('/api/social/reports'), 401, 'Authentification requise.')
    const none = await call('/api/social/reports', { cookie: ivan.cookie })
    expectJson(none, 200)
    assert.deepEqual(none.body, { targets: [] })
    expectError(await call('/api/social/reports', { method: 'POST', json: { target: T.post, reason: 'spam' } }), 401, 'Authentification requise.')
    expectError(await report(ivan, { target: T.post, reason: 'spam' }, { csrf: null }), 403, 'Jeton CSRF invalide.')
    for (const target of ['post:../x', `video:${hanaPost.id}`, hanaPost.id, undefined]) {
      expectError(await report(ivan, { target, reason: 'spam' }), 400, 'Contenu à signaler invalide.')
    }
    expectError(await report(hana, { target: T.user, reason: 'nimporte' }), 400, 'Vous ne pouvez pas signaler votre propre compte.')
    expectError(await report(ivan, { target: T.post, reason: 'nimporte' }), 400, 'Motif de signalement invalide.')
    expectError(await report(ivan, { target: T.post }), 400, 'Motif de signalement invalide.')
    expectError(await report(ivan, { target: T.post, reason: 'spam', details: 'd'.repeat(501) }), 400, 'Précisions est invalide.')
    expectError(await report(ivan, { target: T.post, reason: 'spam', details: 42 }), 400, 'Précisions est invalide.')
    expectError(await report(ivan, { target: `post:${randomId()}`, reason: 'spam' }), 404, 'Ce contenu n’existe plus.')
    const reported = await report(ivan, { target: T.post, reason: 'inapproprie', details: ' Photo choquante ' })
    expectJson(reported, 201, { cors: true })
    assert.deepEqual(reported.body, { target: T.post })
    await pause()
    // Second signalement du même compte : ignoré sans erreur.
    assert.deepEqual((await report(ivan, { target: T.post, reason: 'spam' })).body, { target: T.post })
    await pause()
    expectJson(await report(admin, { target: T.post, reason: 'spam', details: '' }), 201)
    expectJson(await report(ivan, { target: T.comment, reason: 'harcelement', details: null }), 201)
    expectJson(await report(ivan, { target: T.story, reason: 'spam' }), 201)
    expectJson(await report(ivan, { target: T.user, reason: 'autre' }), 201)
    const mine = await call('/api/social/reports', { cookie: ivan.cookie })
    expectJson(mine, 200)
    assert.deepEqual([...mine.body.targets].sort(), Object.values(T).sort())

    // Statut d'administrateur.
    expectError(await call('/api/admin/status'), 401, 'Authentification requise.')
    const notAdmin = await call('/api/admin/status', { cookie: ivan.cookie })
    expectJson(notAdmin, 200)
    assert.deepEqual(notAdmin.body, { admin: false })
    assert.deepEqual((await call('/api/admin/status', { cookie: admin.cookie })).body, { admin: true })

    // Liste des signalements ouverts.
    expectError(await call('/api/admin/reports'), 401, 'Authentification requise.')
    expectError(await call('/api/admin/reports', { cookie: ivan.cookie }), 403, 'Réservé à l’administrateur.')
    const open = await call('/api/admin/reports', { cookie: admin.cookie })
    expectJson(open, 200)
    keys(open.body, ['reports'])
    const entry = (target) => open.body.reports.find((item) => item.target === target)
    for (const target of Object.values(T)) {
      const item = entry(target)
      assert.ok(item, `signalement ouvert pour ${target}`)
      assert.match(item.firstAt, ISO)
      assert.match(item.lastAt, ISO)
      assert.ok(item.lastAt >= item.firstAt)
    }
    const withoutDates = ({ firstAt, lastAt, ...rest }) => rest
    assert.deepEqual(withoutDates(entry(T.post)), {
      target: T.post, kind: 'post', reports: 2, reasons: ['inapproprie', 'spam'], details: 'Photo choquante',
      preview: { authorId: hana.id, authorName: hana.name, text: 'À signaler', photoUrl: hanaPost.photoUrl },
    })
    assert.deepEqual(withoutDates(entry(T.comment)), {
      target: T.comment, kind: 'comment', reports: 1, reasons: ['harcelement'],
      preview: { authorId: hana.id, authorName: hana.name, text: 'Commentaire déplacé' },
    })
    assert.deepEqual(withoutDates(entry(T.story)), {
      target: T.story, kind: 'story', reports: 1, reasons: ['spam'],
      preview: { authorId: hana.id, authorName: hana.name, text: 'Story signalée', photoUrl: hanaStory.photoUrl },
    })
    assert.deepEqual(withoutDates(entry(T.user)), {
      target: T.user, kind: 'user', reports: 1, reasons: ['autre'],
      preview: { authorId: hana.id, authorName: hana.name },
    })
    const postIndex = open.body.reports.findIndex((item) => item.target === T.post)
    const commentIndex = open.body.reports.findIndex((item) => item.target === T.comment)
    assert.ok(postIndex < commentIndex, 'les cibles les plus signalées d’abord')

    // Décisions.
    const decide = (account, json, extra = {}) => call('/api/admin/reports', { method: 'POST', json, ...authed(account), ...extra })
    expectError(await call('/api/admin/reports', { method: 'POST', json: { target: T.post, action: 'garder' } }), 401, 'Authentification requise.')
    // Le jeton CSRF est vérifié avant le rôle.
    expectError(await decide(ivan, { target: T.post, action: 'retirer' }, { csrf: null }), 403, 'Jeton CSRF invalide.')
    expectError(await decide(ivan, { target: T.post, action: 'retirer' }), 403, 'Réservé à l’administrateur.')
    expectError(await decide(admin, { target: T.post, action: 'retirer' }, { csrf: null }), 403, 'Jeton CSRF invalide.')
    expectError(await decide(admin, { target: 'post:../x', action: 'retirer' }), 400, 'Contenu à signaler invalide.')
    expectError(await decide(admin, { target: T.post, action: 'supprimer' }), 400, 'Décision invalide.')
    expectError(await decide(admin, { target: T.user, action: 'retirer' }), 400, 'Un compte ne se retire pas depuis les signalements.')
    const kept = await decide(admin, { target: T.comment, action: 'garder' })
    expectJson(kept, 200, { cors: true })
    assert.deepEqual(kept.body, { target: T.comment, resolution: 'conserve', reports: 1 })
    assert.deepEqual((await decide(admin, { target: T.comment, action: 'garder' })).body, { target: T.comment, resolution: 'conserve', reports: 0 })
    const unknownTarget = `post:${randomId()}`
    assert.deepEqual((await decide(admin, { target: unknownTarget, action: 'retirer' })).body, { target: unknownTarget, resolution: 'retire', reports: 0 })
    assert.deepEqual((await decide(admin, { target: T.post, action: 'retirer' })).body, { target: T.post, resolution: 'retire', reports: 2 })
    assert.deepEqual((await decide(admin, { target: T.story, action: 'retirer' })).body, { target: T.story, resolution: 'retire', reports: 1 })
    assert.deepEqual((await decide(admin, { target: T.user, action: 'garder' })).body, { target: T.user, resolution: 'conserve', reports: 1 })
    await expectPhotoGone(hanaPost.photoUrl)
    await expectPhotoGone(hanaStory.photoUrl)
    assert.deepEqual((await call(`/api/social/posts?author=${hana.id}`)).body.posts, [])
    assert.deepEqual((await call(`/api/social/comments?target=${encodeURIComponent(T.post)}`)).body.comments, [])
    assert.equal((await call('/api/social/stories')).body.stories.some((item) => item.id === hanaStory.id), false)
    const remaining = (await call('/api/admin/reports', { cookie: admin.cookie })).body.reports
    assert.equal(remaining.some((item) => Object.values(T).includes(item.target)), false)
    // Les signalements résolus restent dans la liste personnelle du signaleur.
    assert.deepEqual([...(await call('/api/social/reports', { cookie: ivan.cookie })).body.targets].sort(), Object.values(T).sort())
    // Un nouveau signalement d'un contenu retiré : 404.
    expectError(await report(ivan, { target: T.post, reason: 'spam' }), 404, 'Ce contenu n’existe plus.')

    // Nettoyage : le compte administrateur est supprimé pour pouvoir être recréé à la prochaine exécution.
    expectEmpty(await call('/api/account', { method: 'DELETE', json: { password: ADMIN_PASSWORD, deletionId: randomId() }, ...authed(admin) }), 204)
  })

  /* ------------------------------------------------------------------ */
  test('/uploads : noms refusés et photos inconnues', async () => {
    for (const path of ['/uploads/fichier-invalide', `/uploads/${randomId()}.png`, `/uploads/${randomId()}.gif`, `/uploads/${randomId().toUpperCase()}.png`, '/uploads/', '/uploads/..%2Fsecret.png']) {
      expectError(await call(path), 404, 'Photo introuvable.')
    }
    const head = await call(`/uploads/${randomId()}.jpg`, { method: 'HEAD' })
    assert.equal(head.status, 404)
    assert.equal(head.bytes.length, 0)
    expect405(await call('/uploads/fichier', { method: 'POST' }), 'GET, HEAD, OPTIONS')
  })

  /* ------------------------------------------------------------------ */
  test('fichiers statiques : refus indépendants du contenu du dossier', async () => {
    expectError(await call('/fichier-absent-contrat.js', { headers: { Accept: 'text/html' } }), 404, 'Fichier introuvable.')
    expectError(await call('/ecran/absent', { headers: { Accept: 'application/json' } }), 404, 'Fichier introuvable.')
    expectError(await call('/..%2F..%2Fpackage.json'), 404, 'Fichier introuvable.')
    expectError(await call('/assets/..%2F..%2F..%2Fpackage.json'), 404, 'Fichier introuvable.')
    expectError(await call('/%E0%A4%A'), 400, 'Chemin invalide.')
    expectError(await call('/fichier%00.txt'), 400, 'Chemin invalide.')
  })

  test('fichiers statiques : dossier d’essai server/contrat/dist-essai', { skip: !STATIC_FIXTURE && 'CONTRAT_STATIQUES=1 non défini' }, async () => {
    const html = '<!doctype html><title>Cuisine Commune (contrat)</title>\n'
    const expectStatic = (res, contentType, cacheControl, body) => {
      assert.equal(res.status, 200, `${res.status} ${res.text}`)
      assert.equal(res.headers.get('content-type'), contentType)
      assert.equal(res.headers.get('cache-control'), cacheControl)
      assert.equal(res.headers.get('content-length'), String(Buffer.byteLength(body)))
      expectSecurityHeaders(res)
      assert.equal(res.text, body)
    }
    for (const [path, accept] of [['/', undefined], ['/index.html', undefined], ['/recettes/jp-001', 'text/html'], ['/planning', 'text/html;q=0.9, */*'], ['/api', 'text/html'], ['/assets', 'text/html']]) {
      expectStatic(await call(path, accept ? { headers: { Accept: accept } } : {}), 'text/html; charset=utf-8', 'no-cache', html)
    }
    expectError(await call('/assets'), 404, 'Fichier introuvable.')
    expectError(await call('/recettes/jp-001'), 404, 'Fichier introuvable.')
    expectStatic(await call('/assets/app-AbCdEf12.js'), 'text/javascript; charset=utf-8', 'public, max-age=31536000, immutable', 'console.log("contrat")\n')
    expectStatic(await call('/assets/style.css'), 'text/css; charset=utf-8', 'no-cache', 'body{margin:0}\n')
    expectStatic(await call('/manifest.webmanifest'), 'application/manifest+json', 'no-cache', '{"name":"Cuisine Commune"}\n')
    expectStatic(await call('/icon.svg'), 'image/svg+xml', 'no-cache', '<svg xmlns="http://www.w3.org/2000/svg"/>\n')
    expectStatic(await call('/donnees.json'), 'application/json; charset=utf-8', 'no-cache', '{"ok":true}\n')
    expectStatic(await call('/fichier.bin'), 'application/octet-stream', 'no-cache', 'binaire\n')
    expectStatic(await call('/polices/essai.woff2'), 'font/woff2', 'no-cache', 'wOF2-contrat\n')
    expectStatic(await call(`/recipe-images/480/${'a'.repeat(40)}-c4x3-v1.webp`), 'image/webp', 'public, max-age=31536000, immutable', 'RIFF-contrat\n')
    expectStatic(await call('/assets/%61pp-AbCdEf12.js'), 'text/javascript; charset=utf-8', 'public, max-age=31536000, immutable', 'console.log("contrat")\n')

    const head = await call('/', { method: 'HEAD' })
    assert.equal(head.status, 200)
    assert.equal(head.bytes.length, 0)
    assert.equal(head.headers.get('content-length'), String(Buffer.byteLength(html)))
    assert.equal(head.headers.get('content-type'), 'text/html; charset=utf-8')
    assert.equal(head.headers.get('content-security-policy'), CSP)
    expect405(await call('/index.html', { method: 'POST' }), 'GET, HEAD, OPTIONS')
  })
})
