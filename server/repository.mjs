import { createHash, randomUUID } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { basename, join } from 'node:path'
import pg from 'pg'
import { HttpError, defaultSnapshot } from './domain.mjs'

const { Pool } = pg

function cleanPoolLogValue(value, fallback, maximumLength) {
  if (typeof value !== 'string') return fallback
  const cleaned = value
    .replace(/postgres(?:ql)?:\/\/[^\s"'<>]+/giu, '[database-url-redacted]')
    .replace(/\b(password|passfile)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s,;]+)/giu, '$1=[redacted]')
    .replace(/[\u0000-\u001f\u007f]+/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
  return cleaned ? cleaned.slice(0, maximumLength) : fallback
}

export function summarizePostgresPoolError(error) {
  const code = cleanPoolLogValue(error?.code, 'unknown', 32)
  const message = cleanPoolLogValue(error?.message, 'Connexion PostgreSQL interrompue.', 240)
  return { code: /^[a-z0-9_-]{1,32}$/iu.test(code) ? code : 'unknown', message }
}

export function attachPostgresPoolErrorHandler(pool, logger = console) {
  if (!pool || typeof pool.on !== 'function') throw new TypeError('Pool PostgreSQL invalide.')
  pool.on('error', (error) => {
    const { code, message } = summarizePostgresPoolError(error)
    try {
      logger.error(`[postgres-pool] ${code}: ${message}`)
    } catch {
      // A logger failure must not turn an idle PostgreSQL client error into an
      // uncaught EventEmitter error that terminates the application process.
    }
  })
  return pool
}

function iso(value) {
  return new Date(value).toISOString()
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: iso(user.createdAt),
  }
}

function rowUser(row) {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    passwordHash: row.password_hash,
    supabaseUserId: row.supabase_user_id ?? null,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  }
}

function statePayload(user, state) {
  return {
    user: { ...state.snapshot, ...publicUser(user) },
    revision: Number(state.revision),
    updatedAt: iso(state.updatedAt),
  }
}

function sourceHash(value) {
  return createHash('sha256').update(value).digest('hex')
}

function mergeUnique(left, right, limit = 8_000) {
  return [...new Set([...(left ?? []), ...(right ?? [])])].slice(0, limit)
}

function mergeLegacySnapshot(current, legacy, user, preferLegacy) {
  const base = defaultSnapshot(user)
  const mergedShopping = { ...(legacy.shoppingChecks ?? {}) }
  for (const [scope, ids] of Object.entries(current.shoppingChecks ?? {})) {
    mergedShopping[scope] = mergeUnique(ids, mergedShopping[scope], 2_000)
  }
  return {
    ...base,
    activeCountry: preferLegacy ? legacy.activeCountry : current.activeCountry,
    preferences: preferLegacy ? legacy.preferences : current.preferences,
    mealCountsByCountry: preferLegacy ? legacy.mealCountsByCountry : current.mealCountsByCountry,
    favorites: mergeUnique(current.favorites, legacy.favorites),
    plans: { ...(legacy.plans ?? {}), ...(current.plans ?? {}) },
    recentlyViewed: mergeUnique(current.recentlyViewed, legacy.recentlyViewed),
    shoppingChecks: mergedShopping,
    recipeNotes: { ...(legacy.recipeNotes ?? {}), ...(current.recipeNotes ?? {}) },
  }
}

export async function runMigrations(pool, migrationsDir) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query("SELECT pg_advisory_xact_lock(hashtext('cuisine-commune-schema-v1'))")
    await client.query('CREATE SCHEMA IF NOT EXISTS cuisine')
    await client.query(`CREATE TABLE IF NOT EXISTS cuisine.schema_migrations (
      version text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`)
    const files = (await readdir(migrationsDir)).filter((file) => /^\d+.*\.sql$/.test(file)).sort()
    for (const file of files) {
      const version = basename(file, '.sql')
      const applied = await client.query('SELECT 1 FROM cuisine.schema_migrations WHERE version = $1', [version])
      if (applied.rowCount) continue
      await client.query(await readFile(join(migrationsDir, file), 'utf8'))
      await client.query('INSERT INTO cuisine.schema_migrations(version) VALUES ($1)', [version])
    }
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    throw error
  } finally {
    client.release()
  }
}

export class PostgresRepository {
  constructor(pool) {
    this.pool = pool
  }

  async ping() {
    await this.pool.query('SELECT 1')
  }

  async close() {
    await this.pool.end()
  }

  async createUser({
    id = randomUUID(), email, name, passwordHash = null, supabaseUserId = null, createdAt = new Date().toISOString(),
    intent = 'create', emailHash = sourceHash(email),
  }) {
    if (!['create', 'legacy-migration'].includes(intent)) throw new TypeError('Intent de création invalide.')
    if (!/^[a-f0-9]{64}$/.test(emailHash)) throw new TypeError('Empreinte e-mail invalide.')
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      await client.query("SELECT pg_advisory_xact_lock(hashtext('cuisine-account:' || $1))", [emailHash])
      const deleted = await client.query('SELECT 1 FROM cuisine.account_deletions WHERE email_hash = $1 LIMIT 1', [emailHash])
      if (intent === 'legacy-migration' && deleted.rowCount) {
        throw new HttpError(410, 'Ce compte historique a été supprimé et ne peut pas être recréé automatiquement.', {}, 'legacy_account_deleted')
      }
      if (intent === 'create') await client.query('DELETE FROM cuisine.account_deletions WHERE email_hash = $1', [emailHash])
      const inserted = await client.query(`
        INSERT INTO cuisine.users(id, email, password_hash, supabase_user_id, name, created_at, updated_at)
        VALUES ($1, $2, $3, $6, $4, $5, $5)
        RETURNING *
      `, [id, email, passwordHash, name, createdAt, supabaseUserId])
      const user = rowUser(inserted.rows[0])
      const snapshot = defaultSnapshot(user)
      await client.query(`
        INSERT INTO cuisine.sync_states(user_id, revision, snapshot, updated_at)
        VALUES ($1, 0, $2::jsonb, $3)
      `, [user.id, JSON.stringify(snapshot), createdAt])
      await client.query('COMMIT')
      return { user, state: { revision: 0, snapshot, updatedAt: createdAt } }
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      if (error?.code === '23505') throw new HttpError(409, 'Un compte existe déjà avec cette adresse.', {}, 'email_exists')
      throw error
    } finally {
      client.release()
    }
  }

  async findUserByEmail(email) {
    const result = await this.pool.query('SELECT * FROM cuisine.users WHERE email = $1', [email])
    return result.rowCount ? rowUser(result.rows[0]) : null
  }

  async findUserBySupabaseId(supabaseUserId) {
    const result = await this.pool.query('SELECT * FROM cuisine.users WHERE supabase_user_id = $1', [supabaseUserId])
    return result.rowCount ? rowUser(result.rows[0]) : null
  }

  /** Relie un ancien compte à Supabase et efface son empreinte locale. */
  async linkSupabase(userId, supabaseUserId) {
    const result = await this.pool.query(`
      UPDATE cuisine.users SET supabase_user_id = $2, password_hash = NULL, updated_at = now()
      WHERE id = $1 AND supabase_user_id IS NULL RETURNING *
    `, [userId, supabaseUserId])
    return result.rowCount ? rowUser(result.rows[0]) : null
  }

  async createSession({ tokenHash, csrfHash, userId, createdAt, expiresAt }, maximumSessions = 10) {
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      await client.query("SELECT pg_advisory_xact_lock(hashtext('cuisine-session:' || $1::text))", [userId])
      await client.query('DELETE FROM cuisine.sessions WHERE user_id = $1 AND expires_at <= $2', [userId, createdAt])
      await client.query(`
        DELETE FROM cuisine.sessions WHERE token_hash IN (
          SELECT token_hash FROM cuisine.sessions WHERE user_id = $1
          ORDER BY last_seen_at DESC, created_at DESC, token_hash DESC OFFSET $2
        )
      `, [userId, Math.max(0, maximumSessions - 1)])
      await client.query(`
        INSERT INTO cuisine.sessions(token_hash, csrf_hash, user_id, created_at, expires_at, last_seen_at)
        VALUES ($1, $2, $3, $4, $5, $4)
      `, [tokenHash, csrfHash, userId, createdAt, expiresAt])
      await client.query('COMMIT')
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      client.release()
    }
  }

  async getSession(tokenHash, now = new Date().toISOString()) {
    const result = await this.pool.query(`
      WITH touched AS (
        UPDATE cuisine.sessions SET last_seen_at = $2
        WHERE token_hash = $1 AND expires_at > $2
        RETURNING *
      )
      SELECT s.token_hash, s.csrf_hash, s.expires_at, u.*, y.revision, y.snapshot, y.updated_at AS state_updated_at
      FROM touched s
      JOIN cuisine.users u ON u.id = s.user_id
      JOIN cuisine.sync_states y ON y.user_id = u.id
    `, [tokenHash, now])
    if (!result.rowCount) return null
    const row = result.rows[0]
    const user = rowUser(row)
    return {
      tokenHash: row.token_hash,
      csrfHash: row.csrf_hash,
      expiresAt: iso(row.expires_at),
      user,
      state: { revision: Number(row.revision), snapshot: row.snapshot, updatedAt: iso(row.state_updated_at) },
    }
  }

  async deleteSession(tokenHash) {
    await this.pool.query('DELETE FROM cuisine.sessions WHERE token_hash = $1', [tokenHash])
  }

  async deleteExpiredSessions(now = new Date().toISOString()) {
    const result = await this.pool.query('DELETE FROM cuisine.sessions WHERE expires_at <= $1', [now])
    await this.pool.query("DELETE FROM cuisine.sync_mutations WHERE applied_at < now() - interval '90 days'")
    return result.rowCount
  }

  async getSync(userId) {
    const result = await this.pool.query(`
      SELECT u.*, s.revision, s.snapshot, s.updated_at AS state_updated_at
      FROM cuisine.users u JOIN cuisine.sync_states s ON s.user_id = u.id
      WHERE u.id = $1
    `, [userId])
    if (!result.rowCount) throw new HttpError(404, 'Compte introuvable.')
    const row = result.rows[0]
    return statePayload(rowUser(row), { revision: row.revision, snapshot: row.snapshot, updatedAt: row.state_updated_at })
  }

  async putSync(userId, { baseRevision, mutationId, snapshot }) {
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      const userResult = await client.query('SELECT * FROM cuisine.users WHERE id = $1', [userId])
      if (!userResult.rowCount) throw new HttpError(404, 'Compte introuvable.')
      const stateResult = await client.query('SELECT * FROM cuisine.sync_states WHERE user_id = $1 FOR UPDATE', [userId])
      const user = rowUser(userResult.rows[0])
      let state = stateResult.rows[0]
      const applied = await client.query('SELECT revision FROM cuisine.sync_mutations WHERE user_id = $1 AND mutation_id = $2', [userId, mutationId])
      if (applied.rowCount) {
        await client.query('COMMIT')
        return { ...statePayload(user, { revision: state.revision, snapshot: state.snapshot, updatedAt: state.updated_at }), duplicate: true }
      }
      if (Number(state.revision) !== baseRevision) {
        await client.query('ROLLBACK')
        return { conflict: true, ...statePayload(user, { revision: state.revision, snapshot: state.snapshot, updatedAt: state.updated_at }) }
      }
      const revision = baseRevision + 1
      const updated = await client.query(`
        UPDATE cuisine.sync_states SET revision = $2, snapshot = $3::jsonb, updated_at = now()
        WHERE user_id = $1 RETURNING *
      `, [userId, revision, JSON.stringify(snapshot)])
      state = updated.rows[0]
      await client.query('INSERT INTO cuisine.sync_mutations(user_id, mutation_id, revision) VALUES ($1, $2, $3)', [userId, mutationId, revision])
      await client.query('COMMIT')
      return statePayload(user, { revision, snapshot: state.snapshot, updatedAt: state.updated_at })
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      client.release()
    }
  }

  async importLegacy(userId, sourceId, legacySnapshot) {
    const hash = sourceHash(sourceId)
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      const userResult = await client.query('SELECT * FROM cuisine.users WHERE id = $1', [userId])
      const stateResult = await client.query('SELECT * FROM cuisine.sync_states WHERE user_id = $1 FOR UPDATE', [userId])
      if (!userResult.rowCount || !stateResult.rowCount) throw new HttpError(404, 'Compte introuvable.')
      const user = rowUser(userResult.rows[0])
      const state = stateResult.rows[0]
      const inserted = await client.query(`
        INSERT INTO cuisine.legacy_imports(user_id, source_hash) VALUES ($1, $2)
        ON CONFLICT DO NOTHING RETURNING source_hash
      `, [userId, hash])
      if (!inserted.rowCount) {
        await client.query('COMMIT')
        return { ...statePayload(user, { revision: state.revision, snapshot: state.snapshot, updatedAt: state.updated_at }), imported: false }
      }
      const merged = mergeLegacySnapshot(state.snapshot, legacySnapshot, user, Number(state.revision) === 0)
      const revision = Number(state.revision) + 1
      const updated = await client.query(`
        UPDATE cuisine.sync_states SET revision = $2, snapshot = $3::jsonb, updated_at = now()
        WHERE user_id = $1 RETURNING updated_at
      `, [userId, revision, JSON.stringify(merged)])
      await client.query('COMMIT')
      return { ...statePayload(user, { revision, snapshot: merged, updatedAt: updated.rows[0].updated_at }), imported: true }
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      client.release()
    }
  }

  async deleteUser(userId, { deletionId, emailHash } = {}) {
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      if (deletionId) await client.query("SELECT pg_advisory_xact_lock(hashtext('cuisine-delete:' || $1::text))", [deletionId])
      if (emailHash) await client.query("SELECT pg_advisory_xact_lock(hashtext('cuisine-account:' || $1))", [emailHash])
      const files = await client.query(`
        SELECT photo_file FROM cuisine.stories WHERE user_id = $1
        UNION ALL SELECT photo_file FROM cuisine.posts WHERE user_id = $1
      `, [userId])
      if (deletionId && emailHash) {
        await client.query(`
          INSERT INTO cuisine.account_deletions(id, deleted_user_id, email_hash)
          VALUES ($1, $2, $3)
        `, [deletionId, userId, emailHash])
      }
      await client.query("DELETE FROM cuisine.social_likes WHERE target IN (SELECT 'post:' || id::text FROM cuisine.posts WHERE user_id = $1)", [userId])
      await client.query("DELETE FROM cuisine.social_comments WHERE target IN (SELECT 'post:' || id::text FROM cuisine.posts WHERE user_id = $1)", [userId])
      await client.query("DELETE FROM cuisine.social_follows WHERE target = 'user:' || $1::text", [userId])
      const deleted = await client.query('DELETE FROM cuisine.users WHERE id = $1', [userId])
      await client.query('COMMIT')
      return { deleted: Boolean(deleted.rowCount), photoFiles: files.rows.map((row) => row.photo_file) }
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      client.release()
    }
  }

  async deletionCompleted(deletionId) {
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      await client.query("SELECT pg_advisory_xact_lock(hashtext('cuisine-delete:' || $1::text))", [deletionId])
      const result = await client.query('SELECT 1 FROM cuisine.account_deletions WHERE id = $1', [deletionId])
      await client.query('COMMIT')
      return Boolean(result.rowCount)
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      client.release()
    }
  }

  async listStories(now, limit) {
    const result = await this.pool.query(`
      SELECT * FROM cuisine.stories WHERE expires_at > $1
      ORDER BY created_at DESC, id DESC LIMIT $2
    `, [now, limit + 1])
    return { rows: result.rows.slice(0, limit), hasMore: result.rows.length > limit }
  }

  async createStory(story, limits) {
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      await client.query("SELECT pg_advisory_xact_lock(hashtext('cuisine-commune-stories-v1'))")
      const counts = await client.query(`
        SELECT count(*)::integer AS total,
          count(*) FILTER (WHERE user_id = $1)::integer AS author_total,
          coalesce(sum(photo_bytes), 0)::bigint AS bytes
        FROM cuisine.stories WHERE expires_at > $2
      `, [story.userId, story.createdAt])
      const count = counts.rows[0]
      if (count.author_total >= limits.perAuthor) throw new HttpError(429, `Vous pouvez avoir au maximum ${limits.perAuthor} stories actives.`, { 'Retry-After': '60' })
      if (count.total >= limits.total) throw new HttpError(507, 'Le nombre maximal de stories actives est atteint.')
      if (Number(count.bytes) + story.photoBytes > limits.diskBytes) throw new HttpError(507, 'Le stockage des stories est temporairement plein.')
      const result = await client.query(`
        INSERT INTO cuisine.stories(
          id, user_id, author_name, photo_file, photo_bytes, content_type, caption,
          recipe_id, recipe_country, recipe_title, shared_note, shared_note_consent_at, created_at, expires_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *
      `, [story.id, story.userId, story.authorName, story.photoFile, story.photoBytes, story.contentType,
        story.caption, story.recipeId || null, story.recipeCountry || null, story.recipeTitle || null,
        story.sharedNote || null, story.sharedNoteConsentAt, story.createdAt, story.expiresAt])
      await client.query('COMMIT')
      return result.rows[0]
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      client.release()
    }
  }

  async deleteStory(storyId, userId) {
    const result = await this.pool.query(`
      DELETE FROM cuisine.stories WHERE id = $1 AND user_id = $2 AND expires_at > now()
      RETURNING *
    `, [storyId, userId])
    return result.rows[0] ?? null
  }

  async activeStoryForPhoto(photoFile, now) {
    const result = await this.pool.query('SELECT * FROM cuisine.stories WHERE photo_file = $1 AND expires_at > $2', [photoFile, now])
    return result.rows[0] ?? null
  }

  async listPosts(before, limit, authorId = null) {
    const result = await this.pool.query(`
      SELECT * FROM cuisine.posts WHERE created_at < $1 AND ($3::uuid IS NULL OR user_id = $3::uuid)
      ORDER BY created_at DESC, id DESC LIMIT $2
    `, [before, limit + 1, authorId])
    return { rows: result.rows.slice(0, limit), hasMore: result.rows.length > limit }
  }

  async createPost(post, limits) {
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      await client.query("SELECT pg_advisory_xact_lock(hashtext('cuisine-commune-posts-v1'))")
      const counts = await client.query(`
        SELECT count(*) FILTER (WHERE user_id = $1)::integer AS author_total,
          coalesce(sum(photo_bytes), 0)::bigint AS bytes
        FROM cuisine.posts
      `, [post.userId])
      const count = counts.rows[0]
      if (count.author_total >= limits.perAuthor) throw new HttpError(429, `Vous pouvez avoir au maximum ${limits.perAuthor} publications.`)
      if (Number(count.bytes) + post.photoBytes > limits.diskBytes) throw new HttpError(507, 'Le stockage des publications est temporairement plein.')
      const result = await client.query(`
        INSERT INTO cuisine.posts(
          id, user_id, author_name, photo_file, photo_bytes, content_type, caption,
          recipe_id, recipe_country, recipe_title, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *
      `, [post.id, post.userId, post.authorName, post.photoFile, post.photoBytes, post.contentType,
        post.caption, post.recipeId || null, post.recipeCountry || null, post.recipeTitle || null, post.createdAt])
      await client.query('COMMIT')
      return result.rows[0]
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      client.release()
    }
  }

  async deletePost(postId, userId) {
    const result = await this.pool.query('DELETE FROM cuisine.posts WHERE id = $1 AND user_id = $2 RETURNING *', [postId, userId])
    if (result.rows[0]) {
      await this.pool.query('DELETE FROM cuisine.social_likes WHERE target = $1', [`post:${postId}`])
      await this.pool.query('DELETE FROM cuisine.social_comments WHERE target = $1', [`post:${postId}`])
    }
    return result.rows[0] ?? null
  }

  async postForPhoto(photoFile) {
    const result = await this.pool.query('SELECT * FROM cuisine.posts WHERE photo_file = $1', [photoFile])
    return result.rows[0] ?? null
  }

  async userSummary(userId) {
    const result = await this.pool.query('SELECT id, name FROM cuisine.users WHERE id = $1', [userId])
    return result.rows[0] ?? null
  }

  async postById(postId) {
    const result = await this.pool.query('SELECT * FROM cuisine.posts WHERE id = $1', [postId])
    return result.rows[0] ?? null
  }

  async countPosts(userId) {
    const result = await this.pool.query('SELECT count(*)::integer AS total FROM cuisine.posts WHERE user_id = $1', [userId])
    return result.rows[0].total
  }

  async setLike(target, userId, liked) {
    if (liked) await this.pool.query('INSERT INTO cuisine.social_likes(target, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [target, userId])
    else await this.pool.query('DELETE FROM cuisine.social_likes WHERE target = $1 AND user_id = $2', [target, userId])
    return (await this.engagement([target], userId))[target]
  }

  async engagement(targets, viewerId) {
    const summary = Object.fromEntries(targets.map((target) => [target, { likes: 0, comments: 0, liked: false, likedBy: null }]))
    if (!targets.length) return summary
    const likes = await this.pool.query(`
      SELECT target, count(*)::integer AS total, bool_or(user_id = $2::uuid) AS liked
      FROM cuisine.social_likes WHERE target = ANY($1) GROUP BY target
    `, [targets, viewerId ?? null])
    for (const row of likes.rows) Object.assign(summary[row.target], { likes: row.total, liked: Boolean(row.liked) })
    const comments = await this.pool.query(`
      SELECT target, count(*)::integer AS total FROM cuisine.social_comments WHERE target = ANY($1) GROUP BY target
    `, [targets])
    for (const row of comments.rows) summary[row.target].comments = row.total
    const likedBy = await this.pool.query(`
      SELECT DISTINCT ON (l.target) l.target, u.name
      FROM cuisine.social_likes l JOIN cuisine.users u ON u.id = l.user_id
      WHERE l.target = ANY($1) AND ($2::uuid IS NULL OR l.user_id <> $2::uuid)
      ORDER BY l.target, l.created_at DESC
    `, [targets, viewerId ?? null])
    for (const row of likedBy.rows) summary[row.target].likedBy = row.name
    return summary
  }

  async listComments(target, before, limit) {
    const result = await this.pool.query(`
      SELECT * FROM cuisine.social_comments WHERE target = $1 AND created_at < $2
      ORDER BY created_at DESC, id DESC LIMIT $3
    `, [target, before, limit + 1])
    return { rows: result.rows.slice(0, limit), hasMore: result.rows.length > limit }
  }

  async addComment(comment, maxPerTarget) {
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      await client.query("SELECT pg_advisory_xact_lock(hashtext('cuisine-comments:' || $1))", [comment.target])
      const count = await client.query('SELECT count(*)::integer AS total FROM cuisine.social_comments WHERE target = $1', [comment.target])
      if (count.rows[0].total >= maxPerTarget) throw new HttpError(429, 'Cette publication a atteint le nombre maximal de commentaires.')
      const result = await client.query(`
        INSERT INTO cuisine.social_comments(id, target, user_id, author_name, body, created_at)
        VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
      `, [comment.id, comment.target, comment.userId, comment.authorName, comment.body, comment.createdAt])
      await client.query('COMMIT')
      return result.rows[0]
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      client.release()
    }
  }

  async deleteComment(commentId, userId) {
    const result = await this.pool.query(`
      DELETE FROM cuisine.social_comments c
      WHERE c.id = $1 AND (c.user_id = $2 OR EXISTS (
        SELECT 1 FROM cuisine.posts p WHERE c.target = 'post:' || p.id::text AND p.user_id = $2
      )) RETURNING *
    `, [commentId, userId])
    return result.rows[0] ?? null
  }

  async setFollow(followerId, target, following, maxFollowing) {
    if (!following) {
      await this.pool.query('DELETE FROM cuisine.social_follows WHERE follower_id = $1 AND target = $2', [followerId, target])
      return
    }
    const count = await this.pool.query('SELECT count(*)::integer AS total FROM cuisine.social_follows WHERE follower_id = $1', [followerId])
    if (count.rows[0].total >= maxFollowing) throw new HttpError(429, `Vous pouvez suivre au maximum ${maxFollowing} comptes.`)
    await this.pool.query('INSERT INTO cuisine.social_follows(follower_id, target) VALUES ($1, $2) ON CONFLICT DO NOTHING', [followerId, target])
  }

  async listFollowing(followerId) {
    const result = await this.pool.query('SELECT target FROM cuisine.social_follows WHERE follower_id = $1 ORDER BY created_at DESC', [followerId])
    return result.rows.map((row) => row.target)
  }

  async followStats(target, userId) {
    const followers = await this.pool.query('SELECT count(*)::integer AS total FROM cuisine.social_follows WHERE target = $1', [target])
    const following = userId
      ? await this.pool.query('SELECT count(*)::integer AS total FROM cuisine.social_follows WHERE follower_id = $1', [userId])
      : { rows: [{ total: 0 }] }
    return { followers: followers.rows[0].total, following: following.rows[0].total }
  }

  /* ---------- Signalements et modération ---------- */
  async contentExists(target) {
    const [kind, id] = target.split(':')
    const table = { post: 'posts', comment: 'social_comments', story: 'stories', user: 'users' }[kind]
    if (!table) return false
    const result = await this.pool.query(`SELECT 1 FROM cuisine.${table} WHERE id = $1`, [id])
    return result.rowCount > 0
  }

  async addReport(report) {
    await this.pool.query(`
      INSERT INTO cuisine.social_reports(id, reporter_id, target, reason, details)
      VALUES ($1, $2, $3, $4, $5) ON CONFLICT (reporter_id, target) DO NOTHING
    `, [report.id, report.reporterId, report.target, report.reason, report.details || null])
  }

  async reportedTargets(reporterId) {
    const result = await this.pool.query(
      'SELECT target FROM cuisine.social_reports WHERE reporter_id = $1 ORDER BY created_at DESC LIMIT 2000',
      [reporterId],
    )
    return result.rows.map((row) => row.target)
  }

  async openReports(limit) {
    const result = await this.pool.query(`
      SELECT target, count(*)::integer AS reports, array_agg(DISTINCT reason ORDER BY reason) AS reasons,
        min(created_at) AS first_at, max(created_at) AS last_at,
        (array_agg(details ORDER BY created_at DESC) FILTER (WHERE details IS NOT NULL))[1] AS details
      FROM cuisine.social_reports WHERE resolved_at IS NULL
      GROUP BY target ORDER BY count(*) DESC, max(created_at) DESC LIMIT $1
    `, [limit])
    const rows = []
    for (const row of result.rows) rows.push({ ...row, preview: await this.contentPreview(row.target) })
    return rows
  }

  async contentPreview(target) {
    const [kind, id] = target.split(':')
    const queries = {
      post: 'SELECT user_id, author_name, caption AS text, photo_file FROM cuisine.posts WHERE id = $1',
      story: 'SELECT user_id, author_name, caption AS text, photo_file FROM cuisine.stories WHERE id = $1',
      comment: 'SELECT user_id, author_name, body AS text, NULL::text AS photo_file FROM cuisine.social_comments WHERE id = $1',
      user: 'SELECT id AS user_id, name AS author_name, NULL::text AS text, NULL::text AS photo_file FROM cuisine.users WHERE id = $1',
    }
    const result = await this.pool.query(queries[kind], [id])
    return result.rows[0] ?? null
  }

  async resolveReports(target, resolution, moderatorId) {
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      const resolved = await client.query(`
        UPDATE cuisine.social_reports SET resolved_at = now(), resolution = $2
        WHERE target = $1 AND resolved_at IS NULL RETURNING id
      `, [target, resolution])
      await client.query(`
        INSERT INTO cuisine.moderation_log(id, moderator_id, target, action, reports) VALUES ($1, $2, $3, $4, $5)
      `, [randomUUID(), moderatorId, target, resolution, resolved.rowCount])
      await client.query('COMMIT')
      return resolved.rowCount
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      client.release()
    }
  }

  /** Retrait par l'administrateur : publication (avec ses J'aime et commentaires), commentaire ou story. */
  async removeContent(target) {
    const [kind, id] = target.split(':')
    if (kind === 'post') {
      const result = await this.pool.query('DELETE FROM cuisine.posts WHERE id = $1 RETURNING photo_file', [id])
      if (result.rows[0]) {
        await this.pool.query('DELETE FROM cuisine.social_likes WHERE target = $1', [target])
        await this.pool.query('DELETE FROM cuisine.social_comments WHERE target = $1', [target])
      }
      return result.rows[0] ? { photoFile: result.rows[0].photo_file } : null
    }
    if (kind === 'story') {
      const result = await this.pool.query('DELETE FROM cuisine.stories WHERE id = $1 RETURNING photo_file', [id])
      return result.rows[0] ? { photoFile: result.rows[0].photo_file } : null
    }
    if (kind === 'comment') {
      const result = await this.pool.query('DELETE FROM cuisine.social_comments WHERE id = $1 RETURNING id', [id])
      return result.rows[0] ? { photoFile: null } : null
    }
    return null
  }

  async activity(userId, limit) {
    const result = await this.pool.query(`
      SELECT * FROM (
        SELECT 'like' AS type, l.user_id AS actor_id, u.name AS actor_name, p.id AS post_id, p.photo_file, NULL::text AS body, l.created_at
        FROM cuisine.social_likes l
        JOIN cuisine.posts p ON l.target = 'post:' || p.id::text
        JOIN cuisine.users u ON u.id = l.user_id
        WHERE p.user_id = $1 AND l.user_id <> $1
        UNION ALL
        SELECT 'comment', c.user_id, c.author_name, p.id, p.photo_file, c.body, c.created_at
        FROM cuisine.social_comments c
        JOIN cuisine.posts p ON c.target = 'post:' || p.id::text
        WHERE p.user_id = $1 AND c.user_id <> $1
        UNION ALL
        SELECT 'follow', f.follower_id, u.name, NULL::uuid, NULL::text, NULL::text, f.created_at
        FROM cuisine.social_follows f JOIN cuisine.users u ON u.id = f.follower_id
        WHERE f.target = 'user:' || $1::text
      ) items ORDER BY created_at DESC LIMIT $2
    `, [userId, limit])
    return result.rows
  }

  async pruneExpiredStories(now) {
    const result = await this.pool.query('DELETE FROM cuisine.stories WHERE expires_at <= $1 RETURNING photo_file', [now])
    return result.rows.map((row) => row.photo_file)
  }

  async importLegacySocial(source, authors, stories) {
    const hash = sourceHash(source)
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      const marker = await client.query(`
        INSERT INTO cuisine.legacy_server_imports(source_hash) VALUES ($1)
        ON CONFLICT DO NOTHING RETURNING source_hash
      `, [hash])
      if (!marker.rowCount) {
        await client.query('COMMIT')
        return false
      }
      for (const author of authors) {
        await client.query(`
          INSERT INTO cuisine.legacy_social_authors(id, profile_key, secret_hash, display_name, created_at, updated_at)
          VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING
        `, [author.id, author.profileKey, author.secretHash, author.displayName, author.createdAt, author.updatedAt])
      }
      for (const story of stories) {
        await client.query(`
          INSERT INTO cuisine.stories(
            id, legacy_author_id, author_name, photo_file, photo_bytes, content_type, caption,
            recipe_id, recipe_country, recipe_title, shared_note, shared_note_consent_at, created_at, expires_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
          ON CONFLICT (id) DO NOTHING
        `, [story.id, story.authorId, story.authorName, story.photoFile, story.photoBytes, story.contentType,
          story.caption, story.recipeId || null, story.recipeCountry || null, story.recipeTitle || null,
          story.sharedNote || null, story.sharedNote ? story.createdAt : null, story.createdAt, story.expiresAt])
      }
      await client.query('COMMIT')
      return true
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      client.release()
    }
  }
}

export async function createPostgresRepository({ connectionString, migrationsDir, logger = console }) {
  const pool = new Pool({ connectionString, max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 10_000 })
  attachPostgresPoolErrorHandler(pool, logger)
  try {
    await runMigrations(pool, migrationsDir)
    const repository = new PostgresRepository(pool)
    await repository.ping()
    return repository
  } catch (error) {
    await pool.end().catch(() => undefined)
    throw error
  }
}

export class MemoryRepository {
  constructor() {
    this.users = new Map()
    this.emailIds = new Map()
    this.states = new Map()
    this.sessions = new Map()
    this.mutations = new Map()
    this.imports = new Set()
    this.stories = new Map()
    this.posts = new Map()
    this.likes = new Map()
    this.comments = new Map()
    this.follows = new Map()
    this.legacyImportSources = new Set()
    this.accountDeletions = new Map()
    this.queue = Promise.resolve()
  }

  serialize(operation) {
    const result = this.queue.then(operation)
    this.queue = result.catch(() => undefined)
    return result
  }

  async ping() {}
  async close() {}

  async createUser({
    id = randomUUID(), email, name, passwordHash = null, supabaseUserId = null, createdAt = new Date().toISOString(),
    intent = 'create', emailHash = sourceHash(email),
  }) {
    if (!['create', 'legacy-migration'].includes(intent)) throw new TypeError('Intent de création invalide.')
    if (!/^[a-f0-9]{64}$/.test(emailHash)) throw new TypeError('Empreinte e-mail invalide.')
    return this.serialize(() => {
      if (this.emailIds.has(email)) throw new HttpError(409, 'Un compte existe déjà avec cette adresse.', {}, 'email_exists')
      const deleted = [...this.accountDeletions.values()].some((entry) => entry.emailHash === emailHash)
      if (intent === 'legacy-migration' && deleted) {
        throw new HttpError(410, 'Ce compte historique a été supprimé et ne peut pas être recréé automatiquement.', {}, 'legacy_account_deleted')
      }
      if (intent === 'create') {
        for (const [deletionId, entry] of this.accountDeletions) {
          if (entry.emailHash === emailHash) this.accountDeletions.delete(deletionId)
        }
      }
      if (supabaseUserId && [...this.users.values()].some((u) => u.supabaseUserId === supabaseUserId)) {
        throw new HttpError(409, 'Un compte existe déjà avec cette adresse.', {}, 'email_exists')
      }
      const user = { id, email, name, passwordHash, supabaseUserId, createdAt, updatedAt: createdAt }
      const state = { revision: 0, snapshot: defaultSnapshot(user), updatedAt: createdAt }
      this.users.set(id, user)
      this.emailIds.set(email, id)
      this.states.set(id, state)
      return structuredClone({ user, state })
    })
  }

  async findUserByEmail(email) {
    const id = this.emailIds.get(email)
    return id ? structuredClone(this.users.get(id)) : null
  }

  async findUserBySupabaseId(supabaseUserId) {
    const user = [...this.users.values()].find((u) => u.supabaseUserId === supabaseUserId)
    return user ? structuredClone(user) : null
  }

  async linkSupabase(userId, supabaseUserId) {
    return this.serialize(() => {
      const user = this.users.get(userId)
      if (!user || user.supabaseUserId) return null
      Object.assign(user, { supabaseUserId, passwordHash: null, updatedAt: new Date().toISOString() })
      return structuredClone(user)
    })
  }

  async createSession(session, maximumSessions = 10) {
    return this.serialize(() => {
      const now = Date.parse(session.createdAt)
      for (const [hash, existing] of this.sessions) {
        if (existing.userId === session.userId && Date.parse(existing.expiresAt) <= now) this.sessions.delete(hash)
      }
      const existing = [...this.sessions.entries()]
        .filter(([, value]) => value.userId === session.userId)
        .sort(([, left], [, right]) => Date.parse(right.lastSeenAt ?? right.createdAt) - Date.parse(left.lastSeenAt ?? left.createdAt))
      for (const [hash] of existing.slice(Math.max(0, maximumSessions - 1))) this.sessions.delete(hash)
      this.sessions.set(session.tokenHash, structuredClone({ ...session, lastSeenAt: session.createdAt }))
    })
  }

  async getSession(tokenHash, now = new Date().toISOString()) {
    const session = this.sessions.get(tokenHash)
    if (!session || Date.parse(session.expiresAt) <= Date.parse(now)) return null
    session.lastSeenAt = now
    const user = this.users.get(session.userId)
    const state = this.states.get(session.userId)
    return user && state ? structuredClone({ ...session, user, state }) : null
  }

  async deleteSession(tokenHash) { this.sessions.delete(tokenHash) }

  async deleteExpiredSessions(now = new Date().toISOString()) {
    let count = 0
    for (const [hash, session] of this.sessions) {
      if (Date.parse(session.expiresAt) <= Date.parse(now)) {
        this.sessions.delete(hash)
        count += 1
      }
    }
    return count
  }

  async getSync(userId) {
    const user = this.users.get(userId)
    const state = this.states.get(userId)
    if (!user || !state) throw new HttpError(404, 'Compte introuvable.')
    return structuredClone(statePayload(user, state))
  }

  async putSync(userId, { baseRevision, mutationId, snapshot }) {
    return this.serialize(() => {
      const state = this.states.get(userId)
      const user = this.users.get(userId)
      if (!state || !user) throw new HttpError(404, 'Compte introuvable.')
      const key = `${userId}:${mutationId}`
      if (this.mutations.has(key)) return structuredClone({ ...statePayload(user, state), duplicate: true })
      if (state.revision !== baseRevision) return structuredClone({ conflict: true, ...statePayload(user, state) })
      state.revision += 1
      state.snapshot = structuredClone(snapshot)
      state.updatedAt = new Date().toISOString()
      this.mutations.set(key, state.revision)
      return structuredClone(statePayload(user, state))
    })
  }

  async importLegacy(userId, sourceId, legacySnapshot) {
    return this.serialize(() => {
      const user = this.users.get(userId)
      const state = this.states.get(userId)
      if (!user || !state) throw new HttpError(404, 'Compte introuvable.')
      const key = `${userId}:${sourceHash(sourceId)}`
      if (this.imports.has(key)) return structuredClone({ ...statePayload(user, state), imported: false })
      this.imports.add(key)
      state.snapshot = mergeLegacySnapshot(state.snapshot, legacySnapshot, user, state.revision === 0)
      state.revision += 1
      state.updatedAt = new Date().toISOString()
      return structuredClone({ ...statePayload(user, state), imported: true })
    })
  }

  async deleteUser(userId, { deletionId, emailHash } = {}) {
    const files = [...this.stories.values(), ...this.posts.values()].filter((entry) => entry.user_id === userId).map((entry) => entry.photo_file)
    for (const [id, story] of this.stories) if (story.user_id === userId) this.stories.delete(id)
    for (const [id, post] of this.posts) {
      if (post.user_id !== userId) continue
      this.posts.delete(id)
      this.dropTargetInteractions(`post:${id}`)
    }
    for (const [key, like] of this.likes) if (like.user_id === userId) this.likes.delete(key)
    for (const [id, comment] of this.comments) if (comment.user_id === userId) this.comments.delete(id)
    for (const [key, follow] of this.follows) if (follow.follower_id === userId || follow.target === `user:${userId}`) this.follows.delete(key)
    for (const [key, report] of this.reports ?? new Map()) if (report.reporter_id === userId) this.reports.delete(key)
    for (const [hash, session] of this.sessions) if (session.userId === userId) this.sessions.delete(hash)
    const user = this.users.get(userId)
    if (!user) return { deleted: false, photoFiles: [] }
    this.users.delete(userId)
    this.emailIds.delete(user.email)
    this.states.delete(userId)
    if (deletionId && emailHash) this.accountDeletions.set(deletionId, { userId, emailHash, completedAt: new Date().toISOString() })
    return { deleted: true, photoFiles: files }
  }

  async deletionCompleted(deletionId) { return this.serialize(() => this.accountDeletions.has(deletionId)) }

  async listStories(now, limit) {
    const rows = [...this.stories.values()].filter((story) => Date.parse(story.expires_at) > Date.parse(now))
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id.localeCompare(a.id))
    return { rows: structuredClone(rows.slice(0, limit)), hasMore: rows.length > limit }
  }

  async createStory(story, limits) {
    return this.serialize(() => {
      const active = [...this.stories.values()].filter((entry) => Date.parse(entry.expires_at) > Date.parse(story.createdAt))
      if (active.filter((entry) => entry.user_id === story.userId).length >= limits.perAuthor) throw new HttpError(429, `Vous pouvez avoir au maximum ${limits.perAuthor} stories actives.`)
      if (active.length >= limits.total) throw new HttpError(507, 'Le nombre maximal de stories actives est atteint.')
      if (active.reduce((sum, entry) => sum + entry.photo_bytes, 0) + story.photoBytes > limits.diskBytes) throw new HttpError(507, 'Le stockage des stories est temporairement plein.')
      const row = {
        id: story.id, user_id: story.userId, legacy_author_id: null, author_name: story.authorName,
        photo_file: story.photoFile, photo_bytes: story.photoBytes, content_type: story.contentType,
        caption: story.caption, recipe_id: story.recipeId || null, recipe_country: story.recipeCountry || null,
        recipe_title: story.recipeTitle || null, shared_note: story.sharedNote || null,
        shared_note_consent_at: story.sharedNoteConsentAt,
        created_at: story.createdAt, expires_at: story.expiresAt,
      }
      this.stories.set(row.id, row)
      return structuredClone(row)
    })
  }

  async deleteStory(storyId, userId) {
    const story = this.stories.get(storyId)
    if (!story || story.user_id !== userId || Date.parse(story.expires_at) <= Date.now()) return null
    this.stories.delete(storyId)
    return structuredClone(story)
  }

  async activeStoryForPhoto(photoFile, now) {
    const story = [...this.stories.values()].find((entry) => entry.photo_file === photoFile && Date.parse(entry.expires_at) > Date.parse(now))
    return story ? structuredClone(story) : null
  }

  async listPosts(before, limit, authorId = null) {
    const rows = [...this.posts.values()].filter((post) => Date.parse(post.created_at) < Date.parse(before) && (!authorId || post.user_id === authorId))
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id.localeCompare(a.id))
    return { rows: structuredClone(rows.slice(0, limit)), hasMore: rows.length > limit }
  }

  async createPost(post, limits) {
    return this.serialize(() => {
      const all = [...this.posts.values()]
      if (all.filter((entry) => entry.user_id === post.userId).length >= limits.perAuthor) throw new HttpError(429, `Vous pouvez avoir au maximum ${limits.perAuthor} publications.`)
      if (all.reduce((sum, entry) => sum + entry.photo_bytes, 0) + post.photoBytes > limits.diskBytes) throw new HttpError(507, 'Le stockage des publications est temporairement plein.')
      const row = {
        id: post.id, user_id: post.userId, author_name: post.authorName,
        photo_file: post.photoFile, photo_bytes: post.photoBytes, content_type: post.contentType,
        caption: post.caption, recipe_id: post.recipeId || null, recipe_country: post.recipeCountry || null,
        recipe_title: post.recipeTitle || null, created_at: post.createdAt,
      }
      this.posts.set(row.id, row)
      return structuredClone(row)
    })
  }

  async deletePost(postId, userId) {
    const post = this.posts.get(postId)
    if (!post || post.user_id !== userId) return null
    this.posts.delete(postId)
    this.dropTargetInteractions(`post:${postId}`)
    return structuredClone(post)
  }

  async postForPhoto(photoFile) {
    const post = [...this.posts.values()].find((entry) => entry.photo_file === photoFile)
    return post ? structuredClone(post) : null
  }

  async userSummary(userId) {
    const user = this.users.get(userId)
    return user ? { id: user.id, name: user.name } : null
  }

  async postById(postId) {
    const post = this.posts.get(postId)
    return post ? structuredClone(post) : null
  }

  async countPosts(userId) {
    return [...this.posts.values()].filter((post) => post.user_id === userId).length
  }

  async setLike(target, userId, liked) {
    const key = `${target}|${userId}`
    if (liked) { if (!this.likes.has(key)) this.likes.set(key, { target, user_id: userId, created_at: new Date().toISOString() }) }
    else this.likes.delete(key)
    return (await this.engagement([target], userId))[target]
  }

  async engagement(targets, viewerId) {
    const summary = Object.fromEntries(targets.map((target) => [target, { likes: 0, comments: 0, liked: false, likedBy: null }]))
    const likes = [...this.likes.values()].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    for (const like of likes) {
      const entry = summary[like.target]
      if (!entry) continue
      entry.likes += 1
      if (like.user_id === viewerId) entry.liked = true
      else if (!entry.likedBy) entry.likedBy = this.users.get(like.user_id)?.name ?? null
    }
    for (const comment of this.comments.values()) if (summary[comment.target]) summary[comment.target].comments += 1
    return summary
  }

  async listComments(target, before, limit) {
    const rows = [...this.comments.values()].filter((comment) => comment.target === target && Date.parse(comment.created_at) < Date.parse(before))
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id.localeCompare(a.id))
    return { rows: structuredClone(rows.slice(0, limit)), hasMore: rows.length > limit }
  }

  async addComment(comment, maxPerTarget) {
    return this.serialize(() => {
      if ([...this.comments.values()].filter((entry) => entry.target === comment.target).length >= maxPerTarget) throw new HttpError(429, 'Cette publication a atteint le nombre maximal de commentaires.')
      const row = { id: comment.id, target: comment.target, user_id: comment.userId, author_name: comment.authorName, body: comment.body, created_at: comment.createdAt }
      this.comments.set(row.id, row)
      return structuredClone(row)
    })
  }

  async deleteComment(commentId, userId) {
    const comment = this.comments.get(commentId)
    if (!comment) return null
    const post = comment.target.startsWith('post:') ? this.posts.get(comment.target.slice(5)) : null
    if (comment.user_id !== userId && post?.user_id !== userId) return null
    this.comments.delete(commentId)
    return structuredClone(comment)
  }

  async setFollow(followerId, target, following, maxFollowing) {
    const key = `${followerId}|${target}`
    if (!following) { this.follows.delete(key); return }
    if (this.follows.has(key)) return
    if ([...this.follows.values()].filter((entry) => entry.follower_id === followerId).length >= maxFollowing) throw new HttpError(429, `Vous pouvez suivre au maximum ${maxFollowing} comptes.`)
    this.follows.set(key, { follower_id: followerId, target, created_at: new Date().toISOString() })
  }

  async listFollowing(followerId) {
    return [...this.follows.values()].filter((entry) => entry.follower_id === followerId)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).map((entry) => entry.target)
  }

  async followStats(target, userId) {
    const all = [...this.follows.values()]
    return { followers: all.filter((entry) => entry.target === target).length, following: userId ? all.filter((entry) => entry.follower_id === userId).length : 0 }
  }

  async activity(userId, limit) {
    const own = new Map([...this.posts.values()].filter((post) => post.user_id === userId).map((post) => [`post:${post.id}`, post]))
    const items = []
    for (const like of this.likes.values()) {
      const post = own.get(like.target)
      if (post && like.user_id !== userId) items.push({ type: 'like', actor_id: like.user_id, actor_name: this.users.get(like.user_id)?.name ?? '', post_id: post.id, photo_file: post.photo_file, body: null, created_at: like.created_at })
    }
    for (const comment of this.comments.values()) {
      const post = own.get(comment.target)
      if (post && comment.user_id !== userId) items.push({ type: 'comment', actor_id: comment.user_id, actor_name: comment.author_name, post_id: post.id, photo_file: post.photo_file, body: comment.body, created_at: comment.created_at })
    }
    for (const follow of this.follows.values()) {
      if (follow.target === `user:${userId}`) items.push({ type: 'follow', actor_id: follow.follower_id, actor_name: this.users.get(follow.follower_id)?.name ?? '', post_id: null, photo_file: null, body: null, created_at: follow.created_at })
    }
    return items.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, limit)
  }

  /* ---------- Signalements et modération ---------- */
  async contentExists(target) {
    const [kind, id] = target.split(':')
    const store = { post: this.posts, comment: this.comments, story: this.stories, user: this.users }[kind]
    return Boolean(store?.has(id))
  }

  async addReport(report) {
    this.reports ??= new Map()
    const key = `${report.reporterId}|${report.target}`
    if (this.reports.has(key)) return
    this.reports.set(key, {
      id: report.id, reporter_id: report.reporterId, target: report.target, reason: report.reason,
      details: report.details || null, created_at: new Date().toISOString(), resolved_at: null, resolution: null,
    })
  }

  async reportedTargets(reporterId) {
    return [...(this.reports ?? new Map()).values()].filter((report) => report.reporter_id === reporterId).map((report) => report.target)
  }

  async openReports(limit) {
    const groups = new Map()
    for (const report of (this.reports ?? new Map()).values()) {
      if (report.resolved_at) continue
      const group = groups.get(report.target) ?? { target: report.target, reports: 0, reasons: new Set(), first_at: report.created_at, last_at: report.created_at, details: null }
      group.reports += 1
      group.reasons.add(report.reason)
      if (report.created_at < group.first_at) group.first_at = report.created_at
      if (report.created_at >= group.last_at) { group.last_at = report.created_at; group.details = report.details ?? group.details }
      groups.set(report.target, group)
    }
    const rows = [...groups.values()]
      .sort((a, b) => b.reports - a.reports || b.last_at.localeCompare(a.last_at))
      .slice(0, limit)
    return Promise.all(rows.map(async (row) => ({ ...row, reasons: [...row.reasons].sort(), preview: await this.contentPreview(row.target) })))
  }

  async contentPreview(target) {
    const [kind, id] = target.split(':')
    if (kind === 'user') {
      const user = this.users.get(id)
      return user ? { user_id: user.id, author_name: user.name, text: null, photo_file: null } : null
    }
    const row = { post: this.posts, comment: this.comments, story: this.stories }[kind]?.get(id)
    if (!row) return null
    return { user_id: row.user_id, author_name: row.author_name, text: kind === 'comment' ? row.body : row.caption, photo_file: row.photo_file ?? null }
  }

  async resolveReports(target, resolution, moderatorId) {
    let count = 0
    for (const report of (this.reports ?? new Map()).values()) {
      if (report.target !== target || report.resolved_at) continue
      report.resolved_at = new Date().toISOString()
      report.resolution = resolution
      count += 1
    }
    this.moderationLog ??= []
    this.moderationLog.push({ id: randomUUID(), moderator_id: moderatorId, target, action: resolution, reports: count, created_at: new Date().toISOString() })
    return count
  }

  async removeContent(target) {
    const [kind, id] = target.split(':')
    if (kind === 'post') {
      const post = this.posts.get(id)
      if (!post) return null
      this.posts.delete(id)
      this.dropTargetInteractions(target)
      return { photoFile: post.photo_file }
    }
    if (kind === 'story') {
      const story = this.stories.get(id)
      if (!story) return null
      this.stories.delete(id)
      return { photoFile: story.photo_file }
    }
    if (kind === 'comment') return this.comments.delete(id) ? { photoFile: null } : null
    return null
  }

  dropTargetInteractions(target) {
    for (const [key, like] of this.likes) if (like.target === target) this.likes.delete(key)
    for (const [id, comment] of this.comments) if (comment.target === target) this.comments.delete(id)
  }

  async pruneExpiredStories(now) {
    const files = []
    for (const [id, story] of this.stories) {
      if (Date.parse(story.expires_at) <= Date.parse(now)) {
        files.push(story.photo_file)
        this.stories.delete(id)
      }
    }
    return files
  }

  async importLegacySocial(source, _authors, stories) {
    const hash = sourceHash(source)
    if (this.legacyImportSources.has(hash)) return false
    this.legacyImportSources.add(hash)
    for (const story of stories) {
      this.stories.set(story.id, {
        id: story.id, user_id: null, legacy_author_id: story.authorId, author_name: story.authorName,
        photo_file: story.photoFile, photo_bytes: story.photoBytes, content_type: story.contentType,
        caption: story.caption, recipe_id: story.recipeId || null, recipe_country: story.recipeCountry || null,
        recipe_title: story.recipeTitle || null, shared_note: story.sharedNote || null,
        shared_note_consent_at: story.sharedNote ? story.createdAt : null,
        created_at: story.createdAt, expires_at: story.expiresAt,
      })
    }
    return true
  }
}
