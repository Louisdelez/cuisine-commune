import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApplicationServer } from './app-server.mjs'
import { createPostgresRepository } from './repository.mjs'
import { createSupabaseAuth } from './supabase-auth.mjs'

const serverDirectory = dirname(fileURLToPath(import.meta.url))
const projectDirectory = resolve(serverDirectory, '..')

function positiveInteger(name, fallback) {
  const raw = process.env[name]
  if (raw === undefined || raw === '') return fallback
  const value = Number(raw)
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error(`${name} doit être un entier strictement positif.`)
  return value
}

const port = positiveInteger('CUISINE_COMMUNE_PORT', 8787)
if (port > 65_535) throw new Error('CUISINE_COMMUNE_PORT doit être inférieur ou égal à 65535.')
const host = process.env.CUISINE_COMMUNE_HOST ?? '127.0.0.1'
if (!host.trim() || /[\r\n\0]/.test(host)) throw new Error('CUISINE_COMMUNE_HOST est invalide.')
const trustProxyValue = (process.env.CUISINE_COMMUNE_TRUST_PROXY ?? 'false').toLowerCase()
if (!['true', 'false', '1', '0'].includes(trustProxyValue)) throw new Error('CUISINE_COMMUNE_TRUST_PROXY est invalide.')
const databaseUrlFile = process.env.DATABASE_URL_FILE
if (!databaseUrlFile) throw new Error('DATABASE_URL_FILE est obligatoire.')
const connectionString = (await readFile(databaseUrlFile, 'utf8')).trim()
if (!connectionString || /[\r\n\0]/.test(connectionString)) throw new Error('DATABASE_URL_FILE est vide ou invalide.')

// Comptes Supabase du serveur : URL interne de GoTrue + clé service_role (fichier secret).
let supabaseAuth = null
if (process.env.SUPABASE_AUTH_URL) {
  const keyFile = process.env.SUPABASE_SERVICE_KEY_FILE
  if (!keyFile) throw new Error('SUPABASE_SERVICE_KEY_FILE est obligatoire avec SUPABASE_AUTH_URL.')
  const serviceKey = (await readFile(keyFile, 'utf8')).trim()
  if (!serviceKey || /[\r\n\0]/.test(serviceKey)) throw new Error('SUPABASE_SERVICE_KEY_FILE est vide ou invalide.')
  supabaseAuth = createSupabaseAuth({ url: process.env.SUPABASE_AUTH_URL, serviceKey })
}

const repository = await createPostgresRepository({
  connectionString,
  migrationsDir: resolve(serverDirectory, 'migrations'),
})

const allowedOrigins = (process.env.CUISINE_COMMUNE_ALLOWED_ORIGINS
  ?? 'http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:4173,http://localhost:4173')
  .split(',').map((value) => value.trim()).filter(Boolean)

const application = await createApplicationServer({
  repository,
  dataDir: process.env.CUISINE_COMMUNE_DATA_DIR ?? resolve(serverDirectory, 'data'),
  distDir: resolve(projectDirectory, 'dist'),
  imagesDir: process.env.CUISINE_COMMUNE_IMAGES_DIR ? resolve(process.env.CUISINE_COMMUNE_IMAGES_DIR) : null,
  allowedOrigins,
  trustProxy: ['true', '1'].includes(trustProxyValue),
  authRateLimit: positiveInteger('CUISINE_COMMUNE_AUTH_RATE_LIMIT', 60),
  authAddressRateLimit: positiveInteger('CUISINE_COMMUNE_AUTH_ADDRESS_RATE_LIMIT', 120),
  adminEmails: (process.env.CUISINE_COMMUNE_ADMIN_EMAILS ?? '').split(',').map((email) => email.trim()).filter(Boolean),
  authGlobalRateLimit: positiveInteger('CUISINE_COMMUNE_AUTH_GLOBAL_RATE_LIMIT', 3_000),
  authConcurrency: positiveInteger('CUISINE_COMMUNE_AUTH_CONCURRENCY', 4),
  maxSessionsPerUser: positiveInteger('CUISINE_COMMUNE_MAX_SESSIONS_PER_USER', 10),
  publishRateLimit: positiveInteger('CUISINE_COMMUNE_PUBLISH_RATE_LIMIT', 30),
  storyReadRateLimit: positiveInteger('CUISINE_COMMUNE_STORY_READ_RATE_LIMIT', 10_000),
  supabaseAuth,
})

const address = await application.listen(port, host)
const displayedHost = typeof address === 'object' && address ? address.address : host
const displayedPort = typeof address === 'object' && address ? address.port : port
console.log(`Cuisine Commune écoute sur http://${displayedHost}:${displayedPort}`)

let closing = false
async function shutdown() {
  if (closing) return
  closing = true
  try {
    await application.close()
    process.exit(0)
  } catch (error) {
    console.error('Arrêt propre impossible', error)
    process.exit(1)
  }
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
