// Comptes Supabase : inscription, migration douce des anciens comptes, comptes d'autres apps du serveur.
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { randomUUID } from 'node:crypto'
import { createApplicationServer } from './app-server.mjs'
import { HttpError, hashPassword } from './domain.mjs'
import { MemoryRepository } from './repository.mjs'
import { createSupabaseAuth } from './supabase-auth.mjs'

const ORIGIN = 'https://cuisine.dowze.ch'
const PW = 'Mot-de-passe-solide-2026'

/** Faux Supabase Auth en mémoire (même contrat que createSupabaseAuth). */
function fakeSupabase() {
  const users = new Map()
  return {
    users,
    async createUser({ email, password, name }) {
      if ([...users.values()].some((u) => u.email === email)) throw new HttpError(409, 'existe', {}, 'email_exists')
      const u = { id: randomUUID(), email, password, name }
      users.set(u.id, u)
      return { id: u.id, email, name }
    },
    async passwordLogin({ email, password }) {
      const u = [...users.values()].find((x) => x.email === email && x.password === password)
      return u ? { id: u.id, email: u.email, name: u.name } : null
    },
    async setPassword(id, password) { users.get(id).password = password },
  }
}

async function fixture(t, supabaseAuth) {
  const root = await mkdtemp(join(tmpdir(), 'cuisine-supabase-test-'))
  await mkdir(join(root, 'dist'))
  await writeFile(join(root, 'dist', 'index.html'), '<!doctype html>')
  const repository = new MemoryRepository()
  const app = await createApplicationServer({ repository, dataDir: join(root, 'data'), distDir: join(root, 'dist'), allowedOrigins: [ORIGIN], supabaseAuth })
  const address = await app.listen(0)
  t.after(async () => { await app.close(); await rm(root, { recursive: true, force: true }) })
  const call = async (path, body) => {
    const r = await fetch(`http://127.0.0.1:${address.port}${path}`, { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    return { status: r.status, payload: r.status === 204 ? null : await r.json() }
  }
  return { repository, call }
}

test('inscription : compte Supabase créé, profil local relié, sans empreinte locale', async (t) => {
  const sb = fakeSupabase()
  const { repository, call } = await fixture(t, sb)
  const r = await call('/api/auth/register', { name: 'Alice', email: 'alice@example.test', password: PW, intent: 'create' })
  assert.equal(r.status, 201)
  const local = await repository.findUserByEmail('alice@example.test')
  assert.equal(local.passwordHash, null)
  assert.equal(sb.users.get(local.supabaseUserId).email, 'alice@example.test')
  assert.equal(JSON.stringify(r.payload).includes('supabase'), false, 'aucun identifiant Supabase exposé')
  assert.equal((await call('/api/auth/login', { email: 'alice@example.test', password: PW })).status, 200)
  assert.equal((await call('/api/auth/login', { email: 'alice@example.test', password: 'Mauvais-mot-de-passe' })).status, 401)
  assert.equal((await call('/api/auth/register', { name: 'Bis', email: 'alice@example.test', password: PW, intent: 'create' })).status, 409)
})

test('ancien compte local : migré vers Supabase à la connexion avec le même mot de passe', async (t) => {
  const sb = fakeSupabase()
  const { repository, call } = await fixture(t, sb)
  await repository.createUser({ email: 'bob@example.test', name: 'Bob', passwordHash: await hashPassword(PW) })
  assert.equal((await call('/api/auth/login', { email: 'bob@example.test', password: 'Mauvais-mot-de-passe' })).status, 401)
  assert.equal(sb.users.size, 0, 'mauvais mot de passe : rien créé chez Supabase')
  assert.equal((await call('/api/auth/login', { email: 'bob@example.test', password: PW })).status, 200)
  const local = await repository.findUserByEmail('bob@example.test')
  assert.ok(local.supabaseUserId)
  assert.equal(local.passwordHash, null)
  assert.equal(sb.users.get(local.supabaseUserId).password, PW)
  assert.equal((await call('/api/auth/login', { email: 'bob@example.test', password: PW })).status, 200)
})

test("compte Supabase d'une autre app : profil créé à la première connexion ; pas de détournement d'un compte local", async (t) => {
  const sb = fakeSupabase()
  const { repository, call } = await fixture(t, sb)
  await sb.createUser({ email: 'carla@example.test', password: PW, name: 'Carla' })
  const r = await call('/api/auth/login', { email: 'carla@example.test', password: PW })
  assert.equal(r.status, 200)
  assert.equal((await repository.findUserByEmail('carla@example.test')).name, 'Carla')

  // Quelqu'un crée un compte Supabase (autre app) au nom d'un compte Cuisine local existant :
  await repository.createUser({ email: 'dan@example.test', name: 'Dan', passwordHash: await hashPassword(PW) })
  await sb.createUser({ email: 'dan@example.test', password: 'Mot-de-passe-de-l-intrus', name: 'Intrus' })
  assert.equal((await call('/api/auth/login', { email: 'dan@example.test', password: 'Mot-de-passe-de-l-intrus' })).status, 401)
  // Le vrai Dan se connecte toujours avec son mot de passe (compte non relié, connexion locale conservée).
  assert.equal((await call('/api/auth/login', { email: 'dan@example.test', password: PW })).status, 200)
  assert.equal((await repository.findUserByEmail('dan@example.test')).supabaseUserId, null)
  // Inscription avec l'adresse d'un compte Supabase existant : seulement avec son mot de passe.
  await sb.createUser({ email: 'eve@example.test', password: PW, name: 'Eve' })
  assert.equal((await call('/api/auth/register', { name: 'X', email: 'eve@example.test', password: 'Autre-mot-de-passe-2026', intent: 'create' })).status, 409)
  assert.equal((await call('/api/auth/register', { name: 'Eve', email: 'eve@example.test', password: PW, intent: 'create' })).status, 201)
})

test('client Supabase : requêtes GoTrue et erreurs', async () => {
  const calls = []
  const fetchImpl = async (url, init) => {
    calls.push([url, init.method, init.headers.authorization ? 'admin' : 'public'])
    if (url.endsWith('/admin/users')) return new Response(JSON.stringify({ error_code: 'email_exists', msg: 'A user with this email address has already been registered' }), { status: 422 })
    if (url.includes('grant_type=password')) return new Response(JSON.stringify({ error_code: 'invalid_credentials' }), { status: 400 })
    return new Response('{}', { status: 500 })
  }
  const sb = createSupabaseAuth({ url: 'http://auth:9999/', serviceKey: 'cle-de-test', fetchImpl })
  await assert.rejects(sb.createUser({ email: 'a@b.test', password: PW, name: 'A' }), (e) => e.code === 'email_exists')
  assert.equal(await sb.passwordLogin({ email: 'a@b.test', password: PW }), null)
  await assert.rejects(sb.setPassword('id', PW), (e) => e.status === 503)
  assert.deepEqual(calls.map((c) => c[2]), ['admin', 'public', 'admin'])
  assert.equal(calls[0][0], 'http://auth:9999/admin/users')
})
