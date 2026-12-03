import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { attachPostgresPoolErrorHandler, summarizePostgresPoolError } from './repository.mjs'

test('le pool PostgreSQL absorbe les erreurs idle sans exposer client, secret ou DSN', () => {
  const pool = new EventEmitter()
  const calls = []
  const logger = { error: (...values) => calls.push(values) }
  attachPostgresPoolErrorHandler(pool, logger)

  const error = new Error(
    'terminating connection postgresql://cuisine:secret-dsn@postgres/cuisine password=secret-option\nmaintenance',
  )
  error.code = '57P01'
  const client = { connectionParameters: { connectionString: 'postgresql://cuisine:secret-client@postgres/cuisine' } }

  assert.doesNotThrow(() => pool.emit('error', error, client))
  assert.equal(calls.length, 1)
  assert.equal(calls[0].length, 1)
  assert.match(calls[0][0], /^\[postgres-pool\] 57P01: /)
  assert.match(calls[0][0], /\[database-url-redacted\]/)
  assert.match(calls[0][0], /password=\[redacted\]/)
  assert.doesNotMatch(calls[0][0], /secret-dsn|secret-option|secret-client|connectionParameters/)
  assert.doesNotMatch(calls[0][0], /[\u0000-\u001f\u007f]/u)
})

test('le résumé du pool borne et nettoie les valeurs non fiables', () => {
  const summary = summarizePostgresPoolError({
    code: 'code invalide avec espaces',
    message: `\u0000${'x'.repeat(400)}\u0007`,
  })
  assert.equal(summary.code, 'unknown')
  assert.equal(summary.message.length, 240)
  assert.doesNotMatch(summary.message, /[\u0000-\u001f\u007f]/u)
})

test('une panne du logger ne ressort pas du handler du pool', () => {
  const pool = new EventEmitter()
  attachPostgresPoolErrorHandler(pool, { error: () => { throw new Error('logger indisponible') } })
  assert.doesNotThrow(() => pool.emit('error', Object.assign(new Error('maintenance'), { code: '57P01' })))
})
