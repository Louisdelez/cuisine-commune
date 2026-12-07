// Contrat des limites de débit et de concurrence de Cuisine Commune.
//
// Ces limites ne sont pas atteignables rapidement avec les réglages par défaut : la suite a besoin
// d'un serveur NEUF (compteurs en mémoire à zéro) lancé avec des limites basses.
//
// - Sans CONTRAT_URL : la suite démarre elle-même un serveur Node en mémoire avec ces limites
//   (aucune attente, aucun réglage à faire) ; elle tourne donc toujours.
// - Avec CONTRAT_URL : elle ne tourne qu'avec CONTRAT_LIMITES=1, contre un serveur fraîchement
//   démarré avec exactement ces variables d'environnement (noms historiques du serveur) :
//
//     CUISINE_COMMUNE_AUTH_RATE_LIMIT=3
//     CUISINE_COMMUNE_AUTH_ADDRESS_RATE_LIMIT=12
//     CUISINE_COMMUNE_AUTH_GLOBAL_RATE_LIMIT=1000
//     CUISINE_COMMUNE_AUTH_CONCURRENCY=1
//     CUISINE_COMMUNE_MAX_SESSIONS_PER_USER=2
//     CUISINE_COMMUNE_PUBLISH_RATE_LIMIT=2
//     CUISINE_COMMUNE_STORY_READ_RATE_LIMIT=5
//
//   Les tests sont ordonnés et comptent les requêtes : ne pas lancer la suite principale
//   (contrat.test.mjs) contre ce même serveur.
//
// Non couverts (non réglables par variable d'environnement, ou trop longs à atteindre) :
// limite d'interactions (1 200 par heure), limite commune de connexion (3 000 par heure,
// toujours masquée ici par la limite par adresse), « Trop de clients actifs » (10 000 clés),
// plafonds de stories (30 par auteur, 5 000 au total, 512 Mio), de publications (500 par auteur,
// 4 Gio), de commentaires (5 000 par cible) et d'abonnements (5 000).
import { after, before, describe, test } from 'node:test'
import {
  PASSWORD, REMOTE, assert, client, cookieOf, emailFor, expectError, expectJson, expectRetryAfter,
  login, randomId, register, startServer, stats,
} from './outils.mjs'

const LIMITS = {
  authRateLimit: 3,
  authAddressRateLimit: 12,
  authGlobalRateLimit: 1_000,
  authConcurrency: 1,
  maxSessionsPerUser: 2,
  publishRateLimit: 2,
  storyReadRateLimit: 5,
}

const enabled = !REMOTE || process.env.CONTRAT_LIMITES === '1'
const ADDRESS_MESSAGE = 'Trop de tentatives depuis cette adresse. Réessayez plus tard.'

describe('Contrat des limites (serveur neuf, limites basses)', { skip: !enabled && 'CONTRAT_LIMITES=1 non défini (mode CONTRAT_URL)' }, () => {
  let server
  let call
  // Requêtes comptées par la limite par adresse (toute requête d'authentification dont le corps JSON est lisible).
  let addressCount = 0
  let alice
  let lastSession

  before(async () => {
    server = await startServer(LIMITS)
    call = client(server.baseUrl)
  })

  after(async () => {
    await server?.close()
    console.log(`[limites] ${stats.assertions} assertions`)
  })

  test('sessions plafonnées par compte puis limite par compte (e-mail + adresse)', async () => {
    alice = await register(call, 'limite-alice')
    addressCount += 1
    const first = await login(call, alice.email)
    addressCount += 1
    // Troisième session : la plus ancienne (celle de l'inscription) est révoquée.
    lastSession = await login(call, alice.email)
    addressCount += 1
    expectError(await call('/api/auth/session', { cookie: alice.cookie }), 401, 'Session expirée.')
    expectJson(await call('/api/auth/session', { cookie: first.cookie }), 200)
    expectJson(await call('/api/auth/session', { cookie: lastSession.cookie }), 200)

    const blocked = await call('/api/auth/login', { method: 'POST', json: { email: alice.email, password: PASSWORD } })
    addressCount += 1
    expectError(blocked, 429, 'Trop de tentatives pour ce compte. Réessayez plus tard.')
    expectRetryAfter(blocked, { min: 3_500, max: 3_600 })
    assert.deepEqual(blocked.headers.getSetCookie(), [])
    // Une autre adresse e-mail depuis la même machine n'est pas concernée.
    expectError(await call('/api/auth/login', { method: 'POST', json: { email: emailFor('limite-inconnu'), password: PASSWORD } }), 401, 'E-mail ou mot de passe incorrect.')
    addressCount += 1
  })

  test('limite de publication commune aux stories et aux publications, comptée avant la validation', async () => {
    const publish = (path, json) => call(path, { method: 'POST', json, cookie: lastSession.cookie, csrf: lastSession.csrf })
    expectError(await publish('/api/social/posts', {}), 400, 'La photo est requise.')
    expectError(await publish('/api/social/stories', {}), 400, 'La photo est requise.')
    for (const path of ['/api/social/posts', '/api/social/stories']) {
      const limited = await publish(path, {})
      expectError(limited, 429, 'Limite de publication atteinte.')
      expectRetryAfter(limited, { min: 3_500, max: 3_600 })
    }
    // Sans jeton CSRF : refus CSRF, avant la limite.
    expectError(await call('/api/social/posts', { method: 'POST', json: {}, cookie: lastSession.cookie }), 403, 'Jeton CSRF invalide.')
  })

  test('limite de consultation commune (stories, publications, engagement, commentaires, profils)', async () => {
    const author = randomId()
    expectJson(await call(`/api/social/posts?author=${author}`), 200)
    expectJson(await call('/api/social/stories'), 200)
    expectJson(await call('/api/social/engagement'), 200)
    expectJson(await call('/api/social/comments?target=recipe:jp-001-a'), 200)
    // Une requête invalide compte aussi : la limite est vérifiée en premier.
    expectError(await call('/api/social/profile?target=invalide'), 400, 'Compte invalide.')
    const expected = [
      ['/api/social/stories', 'Trop de consultations des stories.'],
      [`/api/social/posts?author=${author}`, 'Trop de consultations des publications.'],
      ['/api/social/engagement', 'Trop de consultations des publications.'],
      ['/api/social/comments?target=recipe:jp-001-a', 'Trop de consultations des publications.'],
      ['/api/social/profile?target=country:JP', 'Trop de consultations des publications.'],
    ]
    for (const [path, message] of expected) {
      const limited = await call(path)
      expectError(limited, 429, message)
      expectRetryAfter(limited, { min: 3_500, max: 3_600 })
    }
    // Les routes authentifiées ne sont pas concernées.
    expectJson(await call('/api/social/follows', { cookie: lastSession.cookie }), 200)
  })

  test('connexions simultanées : une seule dérivation de mot de passe à la fois (auth_busy)', async () => {
    const attempts = await Promise.all(Array.from({ length: 4 }, (_, index) => call('/api/auth/register', {
      method: 'POST',
      json: { name: `Parallèle ${index}`, email: emailFor(`limite-parallele-${index}`), password: PASSWORD, intent: 'create' },
    })))
    addressCount += attempts.length
    const accepted = attempts.filter((res) => res.status === 201)
    const busy = attempts.filter((res) => res.status === 429)
    assert.equal(accepted.length, 1)
    assert.equal(busy.length, 3)
    for (const res of accepted) cookieOf(res)
    for (const res of busy) {
      expectError(res, 429, 'Le service de connexion est momentanément occupé. Réessayez dans un instant.', 'auth_busy')
      assert.equal(res.headers.get('retry-after'), '1')
    }
  })

  test('limite par adresse : comptée même pour une demande invalide, après la lecture du corps', async () => {
    // Un corps illisible n'est pas compté.
    expectError(await call('/api/auth/login', { method: 'POST', raw: '{', contentType: 'application/json' }), 400, 'Corps JSON invalide.')
    // Identifiant de suppression invalide : refusé avant la limite par adresse, donc non compté.
    expectError(await call('/api/account', { method: 'DELETE', json: { deletionId: 'x', password: PASSWORD }, cookie: lastSession.cookie, csrf: lastSession.csrf }), 400, 'Identifiant de suppression invalide.')
    const remaining = LIMITS.authAddressRateLimit - addressCount
    assert.equal(remaining, 3)
    for (let index = 0; index < remaining; index += 1) {
      expectError(await call('/api/auth/login', { method: 'POST', json: {} }), 400, 'Adresse e-mail est requis.')
    }
    const blocked = await call('/api/auth/login', { method: 'POST', json: {} })
    expectError(blocked, 429, ADDRESS_MESSAGE)
    expectRetryAfter(blocked, { min: 3_500, max: 3_600 })
    expectError(await call('/api/auth/register', { method: 'POST', json: { name: 'X', email: emailFor('limite-tard'), password: PASSWORD, intent: 'create' } }), 429, ADDRESS_MESSAGE)
    expectError(await call('/api/account', { method: 'DELETE', json: { deletionId: randomId(), password: PASSWORD }, cookie: lastSession.cookie, csrf: lastSession.csrf }), 429, ADDRESS_MESSAGE)
    // Les routes sans limite d'authentification restent ouvertes.
    expectJson(await call('/api/account/deletion-status', { method: 'POST', json: { deletionId: randomId() } }), 200)
    expectJson(await call('/api/auth/session', { cookie: lastSession.cookie }), 200)
  })
})
