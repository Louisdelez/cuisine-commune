import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { readdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { defaultSnapshot } from './domain.mjs'
import { createPostgresRepository } from './repository.mjs'

const connectionString = process.env.TEST_DATABASE_URL
const migrationsDir = resolve(dirname(fileURLToPath(import.meta.url)), 'migrations')

test('migrations et invariants PostgreSQL réels', { skip: !connectionString }, async () => {
  const repository = await createPostgresRepository({ connectionString, migrationsDir })
  const id = randomUUID()
  const recreatedId = randomUUID()
  const marker = randomUUID().slice(0, 8)
  const email = `integration-${marker}@example.test`
  const emailHash = createHash('sha256').update(email).digest('hex')
  const passwordHash = 'pbkdf2-sha256$600000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
  try {
    const migrations = await repository.pool.query('SELECT version FROM cuisine.schema_migrations ORDER BY version')
    // Toutes les migrations du dossier, dans l’ordre (la liste grandit avec le projet).
    const expected = (await readdir(migrationsDir)).filter((file) => /^\d+.*\.sql$/.test(file)).sort().map((file) => file.replace(/\.sql$/, ''))
    assert.deepEqual(migrations.rows.map((row) => row.version), expected)
    assert.ok(expected.includes('008_social_reports'))
    const created = await repository.createUser({
      id,
      email,
      name: 'Intégration',
      passwordHash,
      createdAt: '2026-09-03T10:00:00.000Z',
    })
    assert.equal(created.state.revision, 0)

    for (let index = 0; index < 3; index += 1) {
      const createdAt = new Date(Date.parse('2026-09-03T10:01:00.000Z') + index * 1_000).toISOString()
      await repository.createSession({
        tokenHash: String(index + 1).repeat(64), csrfHash: String(index + 4).repeat(64), userId: id,
        createdAt, expiresAt: new Date(Date.parse(createdAt) + 60_000).toISOString(),
      }, 2)
    }
    const sessions = await repository.pool.query('SELECT token_hash FROM cuisine.sessions WHERE user_id = $1 ORDER BY created_at', [id])
    assert.deepEqual(sessions.rows.map((row) => row.token_hash), ['2'.repeat(64), '3'.repeat(64)])

    const snapshot = defaultSnapshot(created.user)
    snapshot.favorites = ['jp-001-integration']
    const synchronized = await repository.putSync(id, { baseRevision: 0, mutationId: randomUUID(), snapshot })
    assert.equal(synchronized.revision, 1)
    const conflict = await repository.putSync(id, { baseRevision: 0, mutationId: randomUUID(), snapshot: defaultSnapshot(created.user) })
    assert.equal(conflict.conflict, true)
    assert.deepEqual(conflict.user.favorites, ['jp-001-integration'])

    const storyId = randomUUID()
    const createdAt = '2026-09-03T10:05:00.000Z'
    await repository.createStory({
      id: storyId, userId: id, authorName: created.user.name,
      photoFile: `${storyId}.png`, photoBytes: 128, contentType: 'image/png', caption: '',
      recipeId: 'jp-001-integration', recipeCountry: 'JP', recipeTitle: 'Recette intégration',
      sharedNote: 'Note consentie', sharedNoteConsentAt: createdAt,
      createdAt, expiresAt: '2026-09-04T10:05:00.000Z',
    }, { perAuthor: 30, total: 5_000, diskBytes: 1024 * 1024 })
    const consent = await repository.pool.query('SELECT shared_note_consent_at FROM cuisine.stories WHERE id = $1', [storyId])
    assert.equal(consent.rowCount, 1)
    assert.equal(new Date(consent.rows[0].shared_note_consent_at).toISOString(), createdAt)

    const deletionId = randomUUID()
    const deleted = await repository.deleteUser(id, { deletionId, emailHash })
    assert.equal(deleted.deleted, true)
    assert.equal(await repository.deletionCompleted(deletionId), true)
    const cascaded = await repository.pool.query('SELECT count(*)::integer AS count FROM cuisine.sessions WHERE user_id = $1', [id])
    assert.equal(cascaded.rows[0].count, 0)

    await assert.rejects(repository.createUser({
      id: randomUUID(), email, name: 'Ancien appareil', passwordHash, intent: 'legacy-migration',
    }), (error) => error?.status === 410 && error?.code === 'legacy_account_deleted')
    assert.equal(await repository.deletionCompleted(deletionId), true)

    await repository.createUser({
      id: recreatedId, email, name: 'Nouveau compte explicite', passwordHash, intent: 'create',
    })
    assert.equal(await repository.deletionCompleted(deletionId), false)
  } finally {
    await repository.pool.query('DELETE FROM cuisine.users WHERE id = $1', [id]).catch(() => undefined)
    await repository.pool.query('DELETE FROM cuisine.users WHERE id = $1', [recreatedId]).catch(() => undefined)
    await repository.pool.query('DELETE FROM cuisine.account_deletions WHERE email_hash = $1', [emailHash]).catch(() => undefined)
    await repository.close()
  }
})
