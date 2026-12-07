//! Port de `PostgresRepository` et `runMigrations` (`server/repository.mjs`) : mêmes requêtes,
//! mêmes verrous consultatifs, même schéma `cuisine`.

use crate::domain::{User, default_snapshot};
use crate::error::{AppError, AppResult, HttpError};
use crate::js;
use chrono::{DateTime, Utc};
use serde_json::{Map, Value};
use sha2::{Digest, Sha256};
use sqlx::postgres::{PgPool, PgPoolOptions, PgRow};
use sqlx::{Row, raw_sql};
use std::collections::HashSet;
use std::str::FromStr;
use std::sync::LazyLock;
use std::time::Duration;
use uuid::Uuid;

include!(concat!(env!("OUT_DIR"), "/migrations.rs"));

static DATABASE_URL: LazyLock<regex::Regex> =
    LazyLock::new(|| regex::RegexBuilder::new(r#"postgres(?:ql)?://[^\s"'<>]+"#).case_insensitive(true).build().unwrap());
static PASSWORD_OPTION: LazyLock<regex::Regex> = LazyLock::new(|| {
    regex::RegexBuilder::new(r#"\b(password|passfile)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s,;]+)"#).case_insensitive(true).build().unwrap()
});

fn clean_log_value(value: &str, fallback: &str, maximum: usize) -> String {
    let cleaned = DATABASE_URL.replace_all(value, "[database-url-redacted]");
    let cleaned = PASSWORD_OPTION.replace_all(&cleaned, "$1=[redacted]");
    let cleaned: String = cleaned.chars().map(|c| if (c as u32) < 0x20 || c as u32 == 0x7f { ' ' } else { c }).collect();
    let cleaned = cleaned.split_whitespace().collect::<Vec<_>>().join(" ");
    if cleaned.is_empty() { fallback.to_string() } else { cleaned.chars().take(maximum).collect() }
}

/// Résumé journalisable d'une erreur PostgreSQL (`summarizePostgresPoolError`) : code et message nettoyés.
pub fn summarize_error(error: &sqlx::Error) -> String {
    let code = error.as_database_error().and_then(|e| e.code().map(|c| c.to_string())).unwrap_or_else(|| "unknown".into());
    let code = clean_log_value(&code, "unknown", 32);
    let code = if !code.is_empty() && code.len() <= 32 && code.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-') {
        code
    } else {
        "unknown".into()
    };
    format!("[postgres] {code}: {}", clean_log_value(&error.to_string(), "Connexion PostgreSQL interrompue.", 240))
}

fn is_unique_violation(error: &sqlx::Error) -> bool {
    error.as_database_error().and_then(|e| e.code()).is_some_and(|code| code == "23505")
}

pub fn sha256_hex(value: &str) -> String {
    let digest = Sha256::digest(value.as_bytes());
    digest.iter().map(|b| format!("{b:02x}")).collect()
}

fn ts(ms: i64) -> DateTime<Utc> {
    DateTime::from_timestamp_millis(ms).unwrap_or_default()
}

fn get_ms(row: &PgRow, column: &str) -> Result<i64, sqlx::Error> {
    Ok(row.try_get::<DateTime<Utc>, _>(column)?.timestamp_millis())
}

fn get_uuid(row: &PgRow, column: &str) -> Result<String, sqlx::Error> {
    Ok(row.try_get::<Uuid, _>(column)?.to_string())
}

fn get_opt_uuid(row: &PgRow, column: &str) -> Result<Option<String>, sqlx::Error> {
    Ok(row.try_get::<Option<Uuid>, _>(column)?.map(|u| u.to_string()))
}

fn row_user(row: &PgRow) -> Result<User, sqlx::Error> {
    Ok(User {
        id: get_uuid(row, "id")?,
        email: row.try_get("email")?,
        name: row.try_get("name")?,
        password_hash: row.try_get("password_hash")?,
        supabase_user_id: get_opt_uuid(row, "supabase_user_id")?,
        created_at: get_ms(row, "created_at")?,
    })
}

/// État synchronisé d'un compte (`statePayload`).
#[derive(Clone, Debug)]
pub struct StatePayload {
    pub user: User,
    pub revision: i64,
    pub snapshot: Value,
    pub updated_at: i64,
}

impl StatePayload {
    /// `{ ...snapshot, id, email, name, createdAt }`.
    pub fn user_json(&self) -> Map<String, Value> {
        let mut user = match &self.snapshot {
            Value::Object(map) => map.clone(),
            _ => Map::new(),
        };
        user.insert("id".into(), self.user.id.clone().into());
        user.insert("email".into(), self.user.email.clone().into());
        user.insert("name".into(), self.user.name.clone().into());
        user.insert("createdAt".into(), js::iso(self.user.created_at).into());
        user
    }

    pub fn json(&self) -> Map<String, Value> {
        let mut out = Map::new();
        out.insert("user".into(), Value::Object(self.user_json()));
        out.insert("revision".into(), self.revision.into());
        out.insert("updatedAt".into(), js::iso(self.updated_at).into());
        out
    }
}

pub struct Session {
    pub token_hash: String,
    pub csrf_hash: String,
    pub user: User,
    pub revision: i64,
    pub snapshot: Value,
}

pub enum PutSync {
    Applied(StatePayload),
    Duplicate(StatePayload),
    Conflict(StatePayload),
}

#[derive(Clone, Debug)]
pub struct StoryRow {
    pub id: String,
    pub user_id: Option<String>,
    pub legacy_author_id: Option<String>,
    pub author_name: String,
    pub photo_file: String,
    pub caption: String,
    pub recipe_id: Option<String>,
    pub recipe_country: Option<String>,
    pub recipe_title: Option<String>,
    pub shared_note: Option<String>,
    pub created_at: i64,
    pub expires_at: i64,
}

fn row_story(row: &PgRow) -> Result<StoryRow, sqlx::Error> {
    Ok(StoryRow {
        id: get_uuid(row, "id")?,
        user_id: get_opt_uuid(row, "user_id")?,
        legacy_author_id: get_opt_uuid(row, "legacy_author_id")?,
        author_name: row.try_get("author_name")?,
        photo_file: row.try_get("photo_file")?,
        caption: row.try_get("caption")?,
        recipe_id: row.try_get("recipe_id")?,
        recipe_country: row.try_get("recipe_country")?,
        recipe_title: row.try_get("recipe_title")?,
        shared_note: row.try_get("shared_note")?,
        created_at: get_ms(row, "created_at")?,
        expires_at: get_ms(row, "expires_at")?,
    })
}

#[derive(Clone, Debug)]
pub struct PostRow {
    pub id: String,
    pub user_id: String,
    pub author_name: String,
    pub photo_file: String,
    pub caption: String,
    pub recipe_id: Option<String>,
    pub recipe_country: Option<String>,
    pub recipe_title: Option<String>,
    pub created_at: i64,
}

pub(crate) fn row_post(row: &PgRow) -> Result<PostRow, sqlx::Error> {
    Ok(PostRow {
        id: get_uuid(row, "id")?,
        user_id: get_uuid(row, "user_id")?,
        author_name: row.try_get("author_name")?,
        photo_file: row.try_get("photo_file")?,
        caption: row.try_get("caption")?,
        recipe_id: row.try_get("recipe_id")?,
        recipe_country: row.try_get("recipe_country")?,
        recipe_title: row.try_get("recipe_title")?,
        created_at: get_ms(row, "created_at")?,
    })
}

#[derive(Clone, Debug)]
pub struct CommentRow {
    pub id: String,
    pub target: String,
    pub user_id: String,
    pub author_name: String,
    pub body: String,
    pub created_at: i64,
}

fn row_comment(row: &PgRow) -> Result<CommentRow, sqlx::Error> {
    Ok(CommentRow {
        id: get_uuid(row, "id")?,
        target: row.try_get("target")?,
        user_id: get_uuid(row, "user_id")?,
        author_name: row.try_get("author_name")?,
        body: row.try_get("body")?,
        created_at: get_ms(row, "created_at")?,
    })
}

pub struct NewStory {
    pub id: String,
    pub user_id: String,
    pub author_name: String,
    pub photo_file: String,
    pub photo_bytes: i32,
    pub content_type: String,
    pub caption: String,
    pub recipe_id: String,
    pub recipe_country: String,
    pub recipe_title: String,
    pub shared_note: String,
    pub shared_note_consent_at: Option<i64>,
    pub created_at: i64,
    pub expires_at: i64,
}

pub struct NewPost {
    pub id: String,
    pub user_id: String,
    pub author_name: String,
    pub photo_file: String,
    pub photo_bytes: i32,
    pub content_type: String,
    pub caption: String,
    pub recipe_id: String,
    pub recipe_country: String,
    pub recipe_title: String,
    pub created_at: i64,
}

#[derive(Clone, Debug, Default)]
pub struct Engagement {
    pub likes: i32,
    pub comments: i32,
    pub liked: bool,
    pub liked_by: Option<String>,
}

pub struct Preview {
    pub user_id: Option<String>,
    pub author_name: Option<String>,
    pub text: Option<String>,
    pub photo_file: Option<String>,
}

pub struct ReportGroup {
    pub target: String,
    pub reports: i32,
    pub reasons: Vec<String>,
    pub first_at: i64,
    pub last_at: i64,
    pub details: Option<String>,
    pub preview: Option<Preview>,
}

pub struct ActivityRow {
    pub kind: String,
    pub actor_id: String,
    pub actor_name: String,
    pub post_id: Option<String>,
    pub photo_file: Option<String>,
    pub body: Option<String>,
    pub created_at: i64,
}

pub struct LegacyAuthor {
    pub id: String,
    pub profile_key: String,
    pub secret_hash: String,
    pub display_name: String,
    pub created_at: i64,
    pub updated_at: i64,
}

pub struct LegacyStory {
    pub id: String,
    pub author_id: String,
    pub author_name: String,
    pub photo_file: String,
    pub photo_bytes: i32,
    pub content_type: String,
    pub caption: String,
    pub recipe_id: String,
    pub recipe_country: String,
    pub recipe_title: String,
    pub shared_note: String,
    pub created_at: i64,
    pub expires_at: i64,
}

fn non_empty(value: &str) -> Option<&str> {
    (!value.is_empty()).then_some(value)
}

/// `runMigrations(pool, migrationsDir)` : même transaction, même verrou, même table de versions.
pub async fn run_migrations(pool: &PgPool) -> Result<(), sqlx::Error> {
    let mut tx = pool.begin().await?;
    sqlx::query("SELECT pg_advisory_xact_lock(hashtext('cuisine-commune-schema-v1'))").execute(&mut *tx).await?;
    sqlx::query("CREATE SCHEMA IF NOT EXISTS cuisine").execute(&mut *tx).await?;
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS cuisine.schema_migrations (
      version text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )",
    )
    .execute(&mut *tx)
    .await?;
    for (version, sql) in MIGRATIONS {
        let applied = sqlx::query("SELECT 1 FROM cuisine.schema_migrations WHERE version = $1")
            .bind(*version)
            .fetch_optional(&mut *tx)
            .await?;
        if applied.is_some() {
            continue;
        }
        raw_sql(*sql).execute(&mut *tx).await?;
        sqlx::query("INSERT INTO cuisine.schema_migrations(version) VALUES ($1)").bind(*version).execute(&mut *tx).await?;
    }
    tx.commit().await
}

#[derive(Clone)]
pub struct Repository {
    pub pool: PgPool,
}

fn merge_unique(left: Option<&Value>, right: Option<&Value>, limit: usize) -> Value {
    let mut seen = HashSet::new();
    let mut out = Vec::new();
    for side in [left, right] {
        if let Some(Value::Array(items)) = side {
            for item in items {
                let key = js::stringify(item);
                if seen.insert(key) {
                    out.push(item.clone());
                }
            }
        }
    }
    out.truncate(limit);
    Value::Array(out)
}

fn object<'a>(value: Option<&'a Value>) -> Option<&'a Map<String, Value>> {
    value.and_then(Value::as_object)
}

/// `mergeLegacySnapshot(current, legacy, user, preferLegacy)`.
fn merge_legacy_snapshot(current: &Value, legacy: &Map<String, Value>, user: &User, prefer_legacy: bool) -> AppResult<Map<String, Value>> {
    let mut merged = default_snapshot(user);
    let legacy_checks = object(legacy.get("shoppingChecks")).cloned().unwrap_or_default();
    let mut shopping = Map::new();
    for (key, value) in js::entries(&legacy_checks) {
        shopping.insert(key.clone(), value.clone());
    }
    if let Some(current_checks) = object(current.get("shoppingChecks")) {
        for (scope, ids) in js::entries(current_checks) {
            if scope == "__proto__" && !shopping.contains_key("__proto__") {
                // En JavaScript, `mergedShopping.__proto__` est alors Object.prototype : TypeError.
                return Err(AppError::Internal("Fusion historique impossible (__proto__).".into()));
            }
            let existing = shopping.get(scope).cloned();
            shopping.insert(scope.clone(), merge_unique(Some(ids), existing.as_ref(), 2_000));
        }
    }
    let side = |key: &str| if prefer_legacy { legacy.get(key).cloned() } else { current.get(key).cloned() };
    for key in ["activeCountry", "preferences", "mealCountsByCountry"] {
        match side(key) {
            Some(value) => {
                merged.insert(key.into(), value);
            }
            None => {
                merged.shift_remove(key);
            }
        }
    }
    merged.insert("favorites".into(), merge_unique(current.get("favorites"), legacy.get("favorites"), 8_000));
    let spread = |first: Option<&Value>, second: Option<&Value>| {
        let mut out = Map::new();
        for source in [first, second] {
            if let Some(map) = object(source) {
                for (key, value) in js::entries(map) {
                    out.insert(key.clone(), value.clone());
                }
            }
        }
        Value::Object(out)
    };
    merged.insert("plans".into(), spread(legacy.get("plans"), current.get("plans")));
    merged.insert("recentlyViewed".into(), merge_unique(current.get("recentlyViewed"), legacy.get("recentlyViewed"), 8_000));
    merged.insert("shoppingChecks".into(), Value::Object(shopping));
    merged.insert("recipeNotes".into(), spread(legacy.get("recipeNotes"), current.get("recipeNotes")));
    Ok(merged)
}

impl Repository {
    pub async fn connect(connection_string: &str) -> Result<Self, sqlx::Error> {
        let options = sqlx::postgres::PgConnectOptions::from_str(connection_string)?;
        let pool = PgPoolOptions::new()
            .max_connections(10)
            .idle_timeout(Duration::from_millis(30_000))
            .acquire_timeout(Duration::from_millis(10_000))
            .connect_with(options)
            .await?;
        if let Err(error) = run_migrations(&pool).await {
            pool.close().await;
            return Err(error);
        }
        let repository = Self { pool };
        repository.ping().await?;
        Ok(repository)
    }

    pub async fn ping(&self) -> Result<(), sqlx::Error> {
        sqlx::query("SELECT 1").execute(&self.pool).await.map(|_| ())
    }

    pub async fn close(&self) {
        self.pool.close().await;
    }

    #[allow(clippy::too_many_arguments)]
    pub async fn create_user(
        &self,
        email: &str,
        name: &str,
        password_hash: Option<&str>,
        supabase_user_id: Option<&str>,
        intent: &str,
        email_hash: &str,
    ) -> AppResult<(User, Map<String, Value>, i64)> {
        let id = Uuid::new_v4().to_string();
        let created_at = js::now_ms();
        let mut tx = self.pool.begin().await?;
        let result: AppResult<(User, Map<String, Value>)> = async {
            sqlx::query("SELECT pg_advisory_xact_lock(hashtext('cuisine-account:' || $1))").bind(email_hash).execute(&mut *tx).await?;
            let deleted = sqlx::query("SELECT 1 FROM cuisine.account_deletions WHERE email_hash = $1::bpchar LIMIT 1")
                .bind(email_hash)
                .fetch_optional(&mut *tx)
                .await?;
            if intent == "legacy-migration" && deleted.is_some() {
                return Err(HttpError::new(410, "Ce compte historique a été supprimé et ne peut pas être recréé automatiquement.")
                    .with_code("legacy_account_deleted")
                    .into());
            }
            if intent == "create" {
                sqlx::query("DELETE FROM cuisine.account_deletions WHERE email_hash = $1::bpchar").bind(email_hash).execute(&mut *tx).await?;
            }
            let inserted = sqlx::query(
                "
        INSERT INTO cuisine.users(id, email, password_hash, supabase_user_id, name, created_at, updated_at)
        VALUES ($1::uuid, $2, $3, $6::uuid, $4, $5, $5)
        RETURNING *
      ",
            )
            .bind(&id)
            .bind(email)
            .bind(password_hash)
            .bind(name)
            .bind(ts(created_at))
            .bind(supabase_user_id)
            .fetch_one(&mut *tx)
            .await
            .map_err(|error| -> AppError {
                if is_unique_violation(&error) {
                    HttpError::new(409, "Un compte existe déjà avec cette adresse.").with_code("email_exists").into()
                } else {
                    error.into()
                }
            })?;
            let user = row_user(&inserted)?;
            let snapshot = default_snapshot(&user);
            sqlx::query(
                "
        INSERT INTO cuisine.sync_states(user_id, revision, snapshot, updated_at)
        VALUES ($1::uuid, 0, $2::jsonb, $3)
      ",
            )
            .bind(&user.id)
            .bind(js::stringify(&Value::Object(snapshot.clone())))
            .bind(ts(created_at))
            .execute(&mut *tx)
            .await?;
            Ok((user, snapshot))
        }
        .await;
        match result {
            Ok((user, snapshot)) => {
                tx.commit().await.map_err(|error| -> AppError {
                    if is_unique_violation(&error) {
                        HttpError::new(409, "Un compte existe déjà avec cette adresse.").with_code("email_exists").into()
                    } else {
                        error.into()
                    }
                })?;
                Ok((user, snapshot, created_at))
            }
            Err(error) => {
                let _ = tx.rollback().await;
                Err(error)
            }
        }
    }

    pub async fn find_user_by_email(&self, email: &str) -> AppResult<Option<User>> {
        let row = sqlx::query("SELECT * FROM cuisine.users WHERE email = $1").bind(email).fetch_optional(&self.pool).await?;
        Ok(row.as_ref().map(row_user).transpose()?)
    }

    pub async fn find_user_by_supabase_id(&self, supabase_user_id: &str) -> AppResult<Option<User>> {
        let row = sqlx::query("SELECT * FROM cuisine.users WHERE supabase_user_id = $1::uuid")
            .bind(supabase_user_id)
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.as_ref().map(row_user).transpose()?)
    }

    pub async fn link_supabase(&self, user_id: &str, supabase_user_id: &str) -> AppResult<Option<User>> {
        let row = sqlx::query(
            "
      UPDATE cuisine.users SET supabase_user_id = $2::uuid, password_hash = NULL, updated_at = now()
      WHERE id = $1::uuid AND supabase_user_id IS NULL RETURNING *
    ",
        )
        .bind(user_id)
        .bind(supabase_user_id)
        .fetch_optional(&self.pool)
        .await?;
        Ok(row.as_ref().map(row_user).transpose()?)
    }

    pub async fn create_session(
        &self,
        token_hash: &str,
        csrf_hash: &str,
        user_id: &str,
        created_at: i64,
        expires_at: i64,
        maximum_sessions: i64,
    ) -> AppResult<()> {
        let mut tx = self.pool.begin().await?;
        sqlx::query("SELECT pg_advisory_xact_lock(hashtext('cuisine-session:' || $1::text))").bind(user_id).execute(&mut *tx).await?;
        sqlx::query("DELETE FROM cuisine.sessions WHERE user_id = $1::uuid AND expires_at <= $2")
            .bind(user_id)
            .bind(ts(created_at))
            .execute(&mut *tx)
            .await?;
        sqlx::query(
            "
        DELETE FROM cuisine.sessions WHERE token_hash IN (
          SELECT token_hash FROM cuisine.sessions WHERE user_id = $1::uuid
          ORDER BY last_seen_at DESC, created_at DESC, token_hash DESC OFFSET $2
        )
      ",
        )
        .bind(user_id)
        .bind((maximum_sessions - 1).max(0))
        .execute(&mut *tx)
        .await?;
        sqlx::query(
            "
        INSERT INTO cuisine.sessions(token_hash, csrf_hash, user_id, created_at, expires_at, last_seen_at)
        VALUES ($1, $2, $3::uuid, $4, $5, $4)
      ",
        )
        .bind(token_hash)
        .bind(csrf_hash)
        .bind(user_id)
        .bind(ts(created_at))
        .bind(ts(expires_at))
        .execute(&mut *tx)
        .await?;
        tx.commit().await?;
        Ok(())
    }

    pub async fn get_session(&self, token_hash: &str) -> AppResult<Option<Session>> {
        let row = sqlx::query(
            "
      WITH touched AS (
        UPDATE cuisine.sessions SET last_seen_at = $2
        WHERE token_hash = $1::bpchar AND expires_at > $2
        RETURNING *
      )
      SELECT s.token_hash, s.csrf_hash, s.expires_at, u.*, y.revision, y.snapshot, y.updated_at AS state_updated_at
      FROM touched s
      JOIN cuisine.users u ON u.id = s.user_id
      JOIN cuisine.sync_states y ON y.user_id = u.id
    ",
        )
        .bind(token_hash)
        .bind(ts(js::now_ms()))
        .fetch_optional(&self.pool)
        .await?;
        let Some(row) = row else { return Ok(None) };
        Ok(Some(Session {
            token_hash: row.try_get("token_hash")?,
            csrf_hash: row.try_get("csrf_hash")?,
            user: row_user(&row)?,
            revision: row.try_get("revision")?,
            snapshot: row.try_get("snapshot")?,
        }))
    }

    pub async fn delete_session(&self, token_hash: &str) -> AppResult<()> {
        sqlx::query("DELETE FROM cuisine.sessions WHERE token_hash = $1::bpchar").bind(token_hash).execute(&self.pool).await?;
        Ok(())
    }

    pub async fn delete_expired_sessions(&self) -> AppResult<u64> {
        let result = sqlx::query("DELETE FROM cuisine.sessions WHERE expires_at <= $1").bind(ts(js::now_ms())).execute(&self.pool).await?;
        sqlx::query("DELETE FROM cuisine.sync_mutations WHERE applied_at < now() - interval '90 days'").execute(&self.pool).await?;
        Ok(result.rows_affected())
    }

    pub async fn get_sync(&self, user_id: &str) -> AppResult<StatePayload> {
        let row = sqlx::query(
            "
      SELECT u.*, s.revision, s.snapshot, s.updated_at AS state_updated_at
      FROM cuisine.users u JOIN cuisine.sync_states s ON s.user_id = u.id
      WHERE u.id = $1::uuid
    ",
        )
        .bind(user_id)
        .fetch_optional(&self.pool)
        .await?;
        let Some(row) = row else { return Err(HttpError::new(404, "Compte introuvable.").into()) };
        Ok(StatePayload {
            user: row_user(&row)?,
            revision: row.try_get("revision")?,
            snapshot: row.try_get("snapshot")?,
            updated_at: get_ms(&row, "state_updated_at")?,
        })
    }

    pub async fn put_sync(&self, user_id: &str, base_revision: i64, mutation_id: &str, snapshot: &Map<String, Value>) -> AppResult<PutSync> {
        let mut tx = self.pool.begin().await?;
        let user_row = sqlx::query("SELECT * FROM cuisine.users WHERE id = $1::uuid").bind(user_id).fetch_optional(&mut *tx).await?;
        let Some(user_row) = user_row else { return Err(HttpError::new(404, "Compte introuvable.").into()) };
        let state = sqlx::query("SELECT * FROM cuisine.sync_states WHERE user_id = $1::uuid FOR UPDATE").bind(user_id).fetch_one(&mut *tx).await?;
        let user = row_user(&user_row)?;
        let current = StatePayload {
            user: user.clone(),
            revision: state.try_get("revision")?,
            snapshot: state.try_get("snapshot")?,
            updated_at: get_ms(&state, "updated_at")?,
        };
        let applied = sqlx::query("SELECT revision FROM cuisine.sync_mutations WHERE user_id = $1::uuid AND mutation_id = $2::uuid")
            .bind(user_id)
            .bind(mutation_id)
            .fetch_optional(&mut *tx)
            .await?;
        if applied.is_some() {
            tx.commit().await?;
            return Ok(PutSync::Duplicate(current));
        }
        if current.revision != base_revision {
            tx.rollback().await?;
            return Ok(PutSync::Conflict(current));
        }
        let revision = base_revision + 1;
        let updated = sqlx::query(
            "
        UPDATE cuisine.sync_states SET revision = $2, snapshot = $3::jsonb, updated_at = now()
        WHERE user_id = $1::uuid RETURNING *
      ",
        )
        .bind(user_id)
        .bind(revision)
        .bind(js::stringify(&Value::Object(snapshot.clone())))
        .fetch_one(&mut *tx)
        .await?;
        sqlx::query("INSERT INTO cuisine.sync_mutations(user_id, mutation_id, revision) VALUES ($1::uuid, $2::uuid, $3)")
            .bind(user_id)
            .bind(mutation_id)
            .bind(revision)
            .execute(&mut *tx)
            .await?;
        tx.commit().await?;
        Ok(PutSync::Applied(StatePayload {
            user,
            revision,
            snapshot: updated.try_get("snapshot")?,
            updated_at: get_ms(&updated, "updated_at")?,
        }))
    }

    /// `importLegacy` : renvoie l'état et `imported`.
    pub async fn import_legacy(&self, user_id: &str, source_id: &str, legacy: &Map<String, Value>) -> AppResult<(StatePayload, bool)> {
        let hash = sha256_hex(source_id);
        let mut tx = self.pool.begin().await?;
        let user_row = sqlx::query("SELECT * FROM cuisine.users WHERE id = $1::uuid").bind(user_id).fetch_optional(&mut *tx).await?;
        let state = sqlx::query("SELECT * FROM cuisine.sync_states WHERE user_id = $1::uuid FOR UPDATE").bind(user_id).fetch_optional(&mut *tx).await?;
        let (Some(user_row), Some(state)) = (user_row, state) else {
            return Err(HttpError::new(404, "Compte introuvable.").into());
        };
        let user = row_user(&user_row)?;
        let revision: i64 = state.try_get("revision")?;
        let snapshot: Value = state.try_get("snapshot")?;
        let inserted = sqlx::query(
            "
        INSERT INTO cuisine.legacy_imports(user_id, source_hash) VALUES ($1::uuid, $2)
        ON CONFLICT DO NOTHING RETURNING source_hash
      ",
        )
        .bind(user_id)
        .bind(&hash)
        .fetch_optional(&mut *tx)
        .await?;
        if inserted.is_none() {
            tx.commit().await?;
            let updated_at = get_ms(&state, "updated_at")?;
            return Ok((StatePayload { user, revision, snapshot, updated_at }, false));
        }
        let merged = merge_legacy_snapshot(&snapshot, legacy, &user, revision == 0)?;
        let revision = revision + 1;
        let updated = sqlx::query(
            "
        UPDATE cuisine.sync_states SET revision = $2, snapshot = $3::jsonb, updated_at = now()
        WHERE user_id = $1::uuid RETURNING updated_at
      ",
        )
        .bind(user_id)
        .bind(revision)
        .bind(js::stringify(&Value::Object(merged.clone())))
        .fetch_one(&mut *tx)
        .await?;
        tx.commit().await?;
        let updated_at = get_ms(&updated, "updated_at")?;
        Ok((StatePayload { user, revision, snapshot: Value::Object(merged), updated_at }, true))
    }

    pub async fn delete_user(&self, user_id: &str, deletion_id: &str, email_hash: &str) -> AppResult<Vec<String>> {
        let mut tx = self.pool.begin().await?;
        sqlx::query("SELECT pg_advisory_xact_lock(hashtext('cuisine-delete:' || $1::text))").bind(deletion_id).execute(&mut *tx).await?;
        sqlx::query("SELECT pg_advisory_xact_lock(hashtext('cuisine-account:' || $1))").bind(email_hash).execute(&mut *tx).await?;
        let files = sqlx::query(
            "
        SELECT photo_file FROM cuisine.stories WHERE user_id = $1::uuid
        UNION ALL SELECT photo_file FROM cuisine.posts WHERE user_id = $1::uuid
        UNION ALL SELECT photo_file FROM cuisine.profiles WHERE user_id = $1::uuid AND photo_file IS NOT NULL
      ",
        )
        .bind(user_id)
        .fetch_all(&mut *tx)
        .await?;
        sqlx::query(
            "
          INSERT INTO cuisine.account_deletions(id, deleted_user_id, email_hash)
          VALUES ($1::uuid, $2::uuid, $3)
        ",
        )
        .bind(deletion_id)
        .bind(user_id)
        .bind(email_hash)
        .execute(&mut *tx)
        .await?;
        sqlx::query("DELETE FROM cuisine.social_likes WHERE target IN (SELECT 'post:' || id::text FROM cuisine.posts WHERE user_id = $1::uuid)")
            .bind(user_id)
            .execute(&mut *tx)
            .await?;
        sqlx::query("DELETE FROM cuisine.social_comments WHERE target IN (SELECT 'post:' || id::text FROM cuisine.posts WHERE user_id = $1::uuid)")
            .bind(user_id)
            .execute(&mut *tx)
            .await?;
        sqlx::query("DELETE FROM cuisine.social_follows WHERE target = 'user:' || $1::text").bind(user_id).execute(&mut *tx).await?;
        sqlx::query("DELETE FROM cuisine.users WHERE id = $1::uuid").bind(user_id).execute(&mut *tx).await?;
        tx.commit().await?;
        Ok(files.iter().map(|row| row.try_get::<String, _>("photo_file")).collect::<Result<_, _>>()?)
    }

    pub async fn deletion_completed(&self, deletion_id: &str) -> AppResult<bool> {
        let mut tx = self.pool.begin().await?;
        sqlx::query("SELECT pg_advisory_xact_lock(hashtext('cuisine-delete:' || $1::text))").bind(deletion_id).execute(&mut *tx).await?;
        let result = sqlx::query("SELECT 1 FROM cuisine.account_deletions WHERE id = $1::uuid").bind(deletion_id).fetch_optional(&mut *tx).await?;
        tx.commit().await?;
        Ok(result.is_some())
    }

    pub async fn list_stories(&self, now: i64, limit: i64) -> AppResult<(Vec<StoryRow>, bool)> {
        let rows = sqlx::query(
            "
      SELECT * FROM cuisine.stories WHERE expires_at > $1
      ORDER BY created_at DESC, id DESC LIMIT $2
    ",
        )
        .bind(ts(now))
        .bind(limit + 1)
        .fetch_all(&self.pool)
        .await?;
        let has_more = rows.len() as i64 > limit;
        let rows = rows.iter().take(limit as usize).map(row_story).collect::<Result<_, _>>()?;
        Ok((rows, has_more))
    }

    pub async fn create_story(&self, story: &NewStory, per_author: i32, total: i32, disk_bytes: i64) -> AppResult<StoryRow> {
        let mut tx = self.pool.begin().await?;
        sqlx::query("SELECT pg_advisory_xact_lock(hashtext('cuisine-commune-stories-v1'))").execute(&mut *tx).await?;
        let counts = sqlx::query(
            "
        SELECT count(*)::integer AS total,
          count(*) FILTER (WHERE user_id = $1::uuid)::integer AS author_total,
          coalesce(sum(photo_bytes), 0)::bigint AS bytes
        FROM cuisine.stories WHERE expires_at > $2
      ",
        )
        .bind(&story.user_id)
        .bind(ts(story.created_at))
        .fetch_one(&mut *tx)
        .await?;
        let count_total: i32 = counts.try_get("total")?;
        let author_total: i32 = counts.try_get("author_total")?;
        let bytes: i64 = counts.try_get("bytes")?;
        if author_total >= per_author {
            return Err(HttpError::new(429, format!("Vous pouvez avoir au maximum {per_author} stories actives.")).with_header("Retry-After", "60").into());
        }
        if count_total >= total {
            return Err(HttpError::new(507, "Le nombre maximal de stories actives est atteint.").into());
        }
        if bytes + i64::from(story.photo_bytes) > disk_bytes {
            return Err(HttpError::new(507, "Le stockage des stories est temporairement plein.").into());
        }
        let row = sqlx::query(
            "
        INSERT INTO cuisine.stories(
          id, user_id, author_name, photo_file, photo_bytes, content_type, caption,
          recipe_id, recipe_country, recipe_title, shared_note, shared_note_consent_at, created_at, expires_at
        ) VALUES ($1::uuid,$2::uuid,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *
      ",
        )
        .bind(&story.id)
        .bind(&story.user_id)
        .bind(&story.author_name)
        .bind(&story.photo_file)
        .bind(story.photo_bytes)
        .bind(&story.content_type)
        .bind(&story.caption)
        .bind(non_empty(&story.recipe_id))
        .bind(non_empty(&story.recipe_country))
        .bind(non_empty(&story.recipe_title))
        .bind(non_empty(&story.shared_note))
        .bind(story.shared_note_consent_at.map(ts))
        .bind(ts(story.created_at))
        .bind(ts(story.expires_at))
        .fetch_one(&mut *tx)
        .await?;
        tx.commit().await?;
        Ok(row_story(&row)?)
    }

    pub async fn delete_story(&self, story_id: &str, user_id: &str) -> AppResult<Option<StoryRow>> {
        let row = sqlx::query(
            "
      DELETE FROM cuisine.stories WHERE id = $1::uuid AND user_id = $2::uuid AND expires_at > now()
      RETURNING *
    ",
        )
        .bind(story_id)
        .bind(user_id)
        .fetch_optional(&self.pool)
        .await?;
        Ok(row.as_ref().map(row_story).transpose()?)
    }

    pub async fn active_story_for_photo(&self, photo_file: &str, now: i64) -> AppResult<bool> {
        let row = sqlx::query("SELECT * FROM cuisine.stories WHERE photo_file = $1 AND expires_at > $2")
            .bind(photo_file)
            .bind(ts(now))
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.is_some())
    }

    pub async fn list_posts(&self, before: i64, limit: i64, author_id: Option<&str>) -> AppResult<(Vec<PostRow>, bool)> {
        let rows = sqlx::query(
            "
      SELECT * FROM cuisine.posts WHERE created_at < $1 AND ($3::uuid IS NULL OR user_id = $3::uuid)
      ORDER BY created_at DESC, id DESC LIMIT $2
    ",
        )
        .bind(ts(before))
        .bind(limit + 1)
        .bind(author_id)
        .fetch_all(&self.pool)
        .await?;
        let has_more = rows.len() as i64 > limit;
        let rows = rows.iter().take(limit as usize).map(row_post).collect::<Result<_, _>>()?;
        Ok((rows, has_more))
    }

    pub async fn create_post(&self, post: &NewPost, per_author: i32, disk_bytes: i64) -> AppResult<PostRow> {
        let mut tx = self.pool.begin().await?;
        sqlx::query("SELECT pg_advisory_xact_lock(hashtext('cuisine-commune-posts-v1'))").execute(&mut *tx).await?;
        let counts = sqlx::query(
            "
        SELECT count(*) FILTER (WHERE user_id = $1::uuid)::integer AS author_total,
          coalesce(sum(photo_bytes), 0)::bigint AS bytes
        FROM cuisine.posts
      ",
        )
        .bind(&post.user_id)
        .fetch_one(&mut *tx)
        .await?;
        let author_total: i32 = counts.try_get("author_total")?;
        let bytes: i64 = counts.try_get("bytes")?;
        if author_total >= per_author {
            return Err(HttpError::new(429, format!("Vous pouvez avoir au maximum {per_author} publications.")).into());
        }
        if bytes + i64::from(post.photo_bytes) > disk_bytes {
            return Err(HttpError::new(507, "Le stockage des publications est temporairement plein.").into());
        }
        let row = sqlx::query(
            "
        INSERT INTO cuisine.posts(
          id, user_id, author_name, photo_file, photo_bytes, content_type, caption,
          recipe_id, recipe_country, recipe_title, created_at
        ) VALUES ($1::uuid,$2::uuid,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *
      ",
        )
        .bind(&post.id)
        .bind(&post.user_id)
        .bind(&post.author_name)
        .bind(&post.photo_file)
        .bind(post.photo_bytes)
        .bind(&post.content_type)
        .bind(&post.caption)
        .bind(non_empty(&post.recipe_id))
        .bind(non_empty(&post.recipe_country))
        .bind(non_empty(&post.recipe_title))
        .bind(ts(post.created_at))
        .fetch_one(&mut *tx)
        .await?;
        tx.commit().await?;
        Ok(row_post(&row)?)
    }

    pub async fn delete_post(&self, post_id: &str, user_id: &str) -> AppResult<Option<PostRow>> {
        let row = sqlx::query("DELETE FROM cuisine.posts WHERE id = $1::uuid AND user_id = $2::uuid RETURNING *")
            .bind(post_id)
            .bind(user_id)
            .fetch_optional(&self.pool)
            .await?;
        let Some(row) = row else { return Ok(None) };
        let post = row_post(&row)?;
        let target = format!("post:{post_id}");
        sqlx::query("DELETE FROM cuisine.social_likes WHERE target = $1").bind(&target).execute(&self.pool).await?;
        sqlx::query("DELETE FROM cuisine.social_comments WHERE target = $1").bind(&target).execute(&self.pool).await?;
        Ok(Some(post))
    }

    pub async fn post_for_photo(&self, photo_file: &str) -> AppResult<bool> {
        let row = sqlx::query("SELECT * FROM cuisine.posts WHERE photo_file = $1").bind(photo_file).fetch_optional(&self.pool).await?;
        Ok(row.is_some())
    }

    /// `userSummary` : nom du compte s'il existe.
    pub async fn user_summary(&self, user_id: &str) -> AppResult<Option<String>> {
        let row = sqlx::query("SELECT id, name FROM cuisine.users WHERE id = $1::uuid").bind(user_id).fetch_optional(&self.pool).await?;
        Ok(row.map(|row| row.try_get("name")).transpose()?)
    }

    pub async fn post_exists(&self, post_id: &str) -> AppResult<bool> {
        let row = sqlx::query("SELECT * FROM cuisine.posts WHERE id = $1::uuid").bind(post_id).fetch_optional(&self.pool).await?;
        Ok(row.is_some())
    }

    pub async fn count_posts(&self, user_id: &str) -> AppResult<i32> {
        let row = sqlx::query("SELECT count(*)::integer AS total FROM cuisine.posts WHERE user_id = $1::uuid").bind(user_id).fetch_one(&self.pool).await?;
        Ok(row.try_get("total")?)
    }

    pub async fn set_like(&self, target: &str, user_id: &str, liked: bool) -> AppResult<Engagement> {
        if liked {
            sqlx::query("INSERT INTO cuisine.social_likes(target, user_id) VALUES ($1, $2::uuid) ON CONFLICT DO NOTHING")
                .bind(target)
                .bind(user_id)
                .execute(&self.pool)
                .await?;
        } else {
            sqlx::query("DELETE FROM cuisine.social_likes WHERE target = $1 AND user_id = $2::uuid").bind(target).bind(user_id).execute(&self.pool).await?;
        }
        let mut summary = self.engagement(&[target.to_string()], Some(user_id)).await?;
        Ok(summary.pop().map(|(_, e)| e).unwrap_or_default())
    }

    pub async fn engagement(&self, targets: &[String], viewer_id: Option<&str>) -> AppResult<Vec<(String, Engagement)>> {
        let mut summary: Vec<(String, Engagement)> = targets.iter().map(|t| (t.clone(), Engagement::default())).collect();
        if targets.is_empty() {
            return Ok(summary);
        }
        let find = |summary: &mut Vec<(String, Engagement)>, target: &str| summary.iter().position(|(t, _)| t == target);
        let likes = sqlx::query(
            "
      SELECT target, count(*)::integer AS total, bool_or(user_id = $2::uuid) AS liked
      FROM cuisine.social_likes WHERE target = ANY($1) GROUP BY target
    ",
        )
        .bind(targets)
        .bind(viewer_id)
        .fetch_all(&self.pool)
        .await?;
        for row in likes {
            let target: String = row.try_get("target")?;
            if let Some(index) = find(&mut summary, &target) {
                summary[index].1.likes = row.try_get("total")?;
                summary[index].1.liked = row.try_get::<Option<bool>, _>("liked")?.unwrap_or(false);
            }
        }
        let comments = sqlx::query(
            "
      SELECT target, count(*)::integer AS total FROM cuisine.social_comments WHERE target = ANY($1) GROUP BY target
    ",
        )
        .bind(targets)
        .fetch_all(&self.pool)
        .await?;
        for row in comments {
            let target: String = row.try_get("target")?;
            if let Some(index) = find(&mut summary, &target) {
                summary[index].1.comments = row.try_get("total")?;
            }
        }
        let liked_by = sqlx::query(
            "
      SELECT DISTINCT ON (l.target) l.target, u.name
      FROM cuisine.social_likes l JOIN cuisine.users u ON u.id = l.user_id
      WHERE l.target = ANY($1) AND ($2::uuid IS NULL OR l.user_id <> $2::uuid)
      ORDER BY l.target, l.created_at DESC
    ",
        )
        .bind(targets)
        .bind(viewer_id)
        .fetch_all(&self.pool)
        .await?;
        for row in liked_by {
            let target: String = row.try_get("target")?;
            if let Some(index) = find(&mut summary, &target) {
                summary[index].1.liked_by = Some(row.try_get("name")?);
            }
        }
        Ok(summary)
    }

    pub async fn list_comments(&self, target: &str, before: i64, limit: i64) -> AppResult<(Vec<CommentRow>, bool)> {
        let rows = sqlx::query(
            "
      SELECT * FROM cuisine.social_comments WHERE target = $1 AND created_at < $2
      ORDER BY created_at DESC, id DESC LIMIT $3
    ",
        )
        .bind(target)
        .bind(ts(before))
        .bind(limit + 1)
        .fetch_all(&self.pool)
        .await?;
        let has_more = rows.len() as i64 > limit;
        let rows = rows.iter().take(limit as usize).map(row_comment).collect::<Result<_, _>>()?;
        Ok((rows, has_more))
    }

    pub async fn add_comment(&self, comment: &CommentRow, max_per_target: i32) -> AppResult<CommentRow> {
        let mut tx = self.pool.begin().await?;
        sqlx::query("SELECT pg_advisory_xact_lock(hashtext('cuisine-comments:' || $1))").bind(&comment.target).execute(&mut *tx).await?;
        let count = sqlx::query("SELECT count(*)::integer AS total FROM cuisine.social_comments WHERE target = $1")
            .bind(&comment.target)
            .fetch_one(&mut *tx)
            .await?;
        if count.try_get::<i32, _>("total")? >= max_per_target {
            return Err(HttpError::new(429, "Cette publication a atteint le nombre maximal de commentaires.").into());
        }
        let row = sqlx::query(
            "
        INSERT INTO cuisine.social_comments(id, target, user_id, author_name, body, created_at)
        VALUES ($1::uuid, $2, $3::uuid, $4, $5, $6) RETURNING *
      ",
        )
        .bind(&comment.id)
        .bind(&comment.target)
        .bind(&comment.user_id)
        .bind(&comment.author_name)
        .bind(&comment.body)
        .bind(ts(comment.created_at))
        .fetch_one(&mut *tx)
        .await?;
        tx.commit().await?;
        Ok(row_comment(&row)?)
    }

    pub async fn delete_comment(&self, comment_id: &str, user_id: &str) -> AppResult<bool> {
        let row = sqlx::query(
            "
      DELETE FROM cuisine.social_comments c
      WHERE c.id = $1::uuid AND (c.user_id = $2::uuid OR EXISTS (
        SELECT 1 FROM cuisine.posts p WHERE c.target = 'post:' || p.id::text AND p.user_id = $2::uuid
      )) RETURNING *
    ",
        )
        .bind(comment_id)
        .bind(user_id)
        .fetch_optional(&self.pool)
        .await?;
        Ok(row.is_some())
    }

    pub async fn set_follow(&self, follower_id: &str, target: &str, following: bool, max_following: i32) -> AppResult<()> {
        if !following {
            sqlx::query("DELETE FROM cuisine.social_follows WHERE follower_id = $1::uuid AND target = $2").bind(follower_id).bind(target).execute(&self.pool).await?;
            return Ok(());
        }
        let count = sqlx::query("SELECT count(*)::integer AS total FROM cuisine.social_follows WHERE follower_id = $1::uuid")
            .bind(follower_id)
            .fetch_one(&self.pool)
            .await?;
        if count.try_get::<i32, _>("total")? >= max_following {
            return Err(HttpError::new(429, format!("Vous pouvez suivre au maximum {max_following} comptes.")).into());
        }
        sqlx::query("INSERT INTO cuisine.social_follows(follower_id, target) VALUES ($1::uuid, $2) ON CONFLICT DO NOTHING")
            .bind(follower_id)
            .bind(target)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    pub async fn list_following(&self, follower_id: &str) -> AppResult<Vec<String>> {
        let rows = sqlx::query("SELECT target FROM cuisine.social_follows WHERE follower_id = $1::uuid ORDER BY created_at DESC")
            .bind(follower_id)
            .fetch_all(&self.pool)
            .await?;
        Ok(rows.iter().map(|row| row.try_get("target")).collect::<Result<_, _>>()?)
    }

    pub async fn follow_stats(&self, target: &str, user_id: Option<&str>) -> AppResult<(i32, i32)> {
        let followers = sqlx::query("SELECT count(*)::integer AS total FROM cuisine.social_follows WHERE target = $1").bind(target).fetch_one(&self.pool).await?;
        let following = match user_id {
            Some(user_id) => sqlx::query("SELECT count(*)::integer AS total FROM cuisine.social_follows WHERE follower_id = $1::uuid")
                .bind(user_id)
                .fetch_one(&self.pool)
                .await?
                .try_get("total")?,
            None => 0,
        };
        Ok((followers.try_get("total")?, following))
    }

    /* ---------- Signalements et modération ---------- */

    pub async fn content_exists(&self, target: &str) -> AppResult<bool> {
        let (kind, id) = target.split_once(':').unwrap_or((target, ""));
        let sql = match kind {
            "post" => "SELECT 1 FROM cuisine.posts WHERE id = $1::uuid",
            "comment" => "SELECT 1 FROM cuisine.social_comments WHERE id = $1::uuid",
            "story" => "SELECT 1 FROM cuisine.stories WHERE id = $1::uuid",
            "user" => "SELECT 1 FROM cuisine.users WHERE id = $1::uuid",
            _ => return Ok(false),
        };
        Ok(sqlx::query(sql).bind(id).fetch_optional(&self.pool).await?.is_some())
    }

    pub async fn add_report(&self, id: &str, reporter_id: &str, target: &str, reason: &str, details: Option<&str>) -> AppResult<()> {
        sqlx::query(
            "
      INSERT INTO cuisine.social_reports(id, reporter_id, target, reason, details)
      VALUES ($1::uuid, $2::uuid, $3, $4, $5) ON CONFLICT (reporter_id, target) DO NOTHING
    ",
        )
        .bind(id)
        .bind(reporter_id)
        .bind(target)
        .bind(reason)
        .bind(details.and_then(non_empty))
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    pub async fn reported_targets(&self, reporter_id: &str) -> AppResult<Vec<String>> {
        let rows = sqlx::query("SELECT target FROM cuisine.social_reports WHERE reporter_id = $1::uuid ORDER BY created_at DESC LIMIT 2000")
            .bind(reporter_id)
            .fetch_all(&self.pool)
            .await?;
        Ok(rows.iter().map(|row| row.try_get("target")).collect::<Result<_, _>>()?)
    }

    pub async fn open_reports(&self, limit: i64) -> AppResult<Vec<ReportGroup>> {
        let rows = sqlx::query(
            "
      SELECT target, count(*)::integer AS reports, array_agg(DISTINCT reason ORDER BY reason) AS reasons,
        min(created_at) AS first_at, max(created_at) AS last_at,
        (array_agg(details ORDER BY created_at DESC) FILTER (WHERE details IS NOT NULL))[1] AS details
      FROM cuisine.social_reports WHERE resolved_at IS NULL
      GROUP BY target ORDER BY count(*) DESC, max(created_at) DESC LIMIT $1
    ",
        )
        .bind(limit)
        .fetch_all(&self.pool)
        .await?;
        let mut groups = Vec::new();
        for row in rows {
            let target: String = row.try_get("target")?;
            let preview = self.content_preview(&target).await?;
            groups.push(ReportGroup {
                target,
                reports: row.try_get("reports")?,
                reasons: row.try_get("reasons")?,
                first_at: get_ms(&row, "first_at")?,
                last_at: get_ms(&row, "last_at")?,
                details: row.try_get("details")?,
                preview,
            });
        }
        Ok(groups)
    }

    pub async fn content_preview(&self, target: &str) -> AppResult<Option<Preview>> {
        let (kind, id) = target.split_once(':').unwrap_or((target, ""));
        let sql = match kind {
            "post" => "SELECT user_id, author_name, caption AS text, photo_file FROM cuisine.posts WHERE id = $1::uuid",
            "story" => "SELECT user_id, author_name, caption AS text, photo_file FROM cuisine.stories WHERE id = $1::uuid",
            "comment" => "SELECT user_id, author_name, body AS text, NULL::text AS photo_file FROM cuisine.social_comments WHERE id = $1::uuid",
            "user" => "SELECT id AS user_id, name AS author_name, NULL::text AS text, NULL::text AS photo_file FROM cuisine.users WHERE id = $1::uuid",
            _ => return Err(AppError::Internal("Cible de signalement inconnue.".into())),
        };
        let row = sqlx::query(sql).bind(id).fetch_optional(&self.pool).await?;
        Ok(match row {
            None => None,
            Some(row) => Some(Preview {
                user_id: get_opt_uuid(&row, "user_id")?,
                author_name: row.try_get("author_name")?,
                text: row.try_get("text")?,
                photo_file: row.try_get("photo_file")?,
            }),
        })
    }

    pub async fn resolve_reports(&self, target: &str, resolution: &str, moderator_id: &str) -> AppResult<u64> {
        let mut tx = self.pool.begin().await?;
        let resolved = sqlx::query(
            "
        UPDATE cuisine.social_reports SET resolved_at = now(), resolution = $2
        WHERE target = $1 AND resolved_at IS NULL RETURNING id
      ",
        )
        .bind(target)
        .bind(resolution)
        .fetch_all(&mut *tx)
        .await?;
        let count = resolved.len() as u64;
        sqlx::query(
            "
        INSERT INTO cuisine.moderation_log(id, moderator_id, target, action, reports) VALUES ($1::uuid, $2::uuid, $3, $4, $5)
      ",
        )
        .bind(Uuid::new_v4().to_string())
        .bind(moderator_id)
        .bind(target)
        .bind(resolution)
        .bind(count as i32)
        .execute(&mut *tx)
        .await?;
        tx.commit().await?;
        Ok(count)
    }

    /// Retrait par l'administrateur ; `Some(Some(fichier))` pour une photo à effacer.
    pub async fn remove_content(&self, target: &str) -> AppResult<Option<Option<String>>> {
        let (kind, id) = target.split_once(':').unwrap_or((target, ""));
        match kind {
            "post" => {
                let row = sqlx::query("DELETE FROM cuisine.posts WHERE id = $1::uuid RETURNING photo_file").bind(id).fetch_optional(&self.pool).await?;
                let Some(row) = row else { return Ok(None) };
                sqlx::query("DELETE FROM cuisine.social_likes WHERE target = $1").bind(target).execute(&self.pool).await?;
                sqlx::query("DELETE FROM cuisine.social_comments WHERE target = $1").bind(target).execute(&self.pool).await?;
                Ok(Some(Some(row.try_get("photo_file")?)))
            }
            "story" => {
                let row = sqlx::query("DELETE FROM cuisine.stories WHERE id = $1::uuid RETURNING photo_file").bind(id).fetch_optional(&self.pool).await?;
                Ok(row.map(|row| row.try_get("photo_file").map(Some)).transpose()?)
            }
            "comment" => {
                let row = sqlx::query("DELETE FROM cuisine.social_comments WHERE id = $1::uuid RETURNING id").bind(id).fetch_optional(&self.pool).await?;
                Ok(row.map(|_| None))
            }
            _ => Ok(None),
        }
    }

    pub async fn activity(&self, user_id: &str, limit: i64) -> AppResult<Vec<ActivityRow>> {
        let rows = sqlx::query(
            "
      SELECT * FROM (
        SELECT 'like' AS type, l.user_id AS actor_id, u.name AS actor_name, p.id AS post_id, p.photo_file, NULL::text AS body, l.created_at
        FROM cuisine.social_likes l
        JOIN cuisine.posts p ON l.target = 'post:' || p.id::text
        JOIN cuisine.users u ON u.id = l.user_id
        WHERE p.user_id = $1::uuid AND l.user_id <> $1::uuid
        UNION ALL
        SELECT 'comment', c.user_id, c.author_name, p.id, p.photo_file, c.body, c.created_at
        FROM cuisine.social_comments c
        JOIN cuisine.posts p ON c.target = 'post:' || p.id::text
        WHERE p.user_id = $1::uuid AND c.user_id <> $1::uuid
        UNION ALL
        SELECT 'follow', f.follower_id, u.name, NULL::uuid, NULL::text, NULL::text, f.created_at
        FROM cuisine.social_follows f JOIN cuisine.users u ON u.id = f.follower_id
        WHERE f.target = 'user:' || $1::text
      ) items ORDER BY created_at DESC LIMIT $2
    ",
        )
        .bind(user_id)
        .bind(limit)
        .fetch_all(&self.pool)
        .await?;
        rows.iter()
            .map(|row| {
                Ok(ActivityRow {
                    kind: row.try_get("type")?,
                    actor_id: get_uuid(row, "actor_id")?,
                    actor_name: row.try_get("actor_name")?,
                    post_id: get_opt_uuid(row, "post_id")?,
                    photo_file: row.try_get("photo_file")?,
                    body: row.try_get("body")?,
                    created_at: get_ms(row, "created_at")?,
                })
            })
            .collect::<Result<_, sqlx::Error>>()
            .map_err(Into::into)
    }

    pub async fn prune_expired_stories(&self, now: i64) -> AppResult<Vec<String>> {
        let rows = sqlx::query("DELETE FROM cuisine.stories WHERE expires_at <= $1 RETURNING photo_file").bind(ts(now)).fetch_all(&self.pool).await?;
        Ok(rows.iter().map(|row| row.try_get("photo_file")).collect::<Result<_, _>>()?)
    }

    pub async fn import_legacy_social(&self, source: &str, authors: &[LegacyAuthor], stories: &[LegacyStory]) -> AppResult<bool> {
        let hash = sha256_hex(source);
        let mut tx = self.pool.begin().await?;
        let marker = sqlx::query(
            "
        INSERT INTO cuisine.legacy_server_imports(source_hash) VALUES ($1)
        ON CONFLICT DO NOTHING RETURNING source_hash
      ",
        )
        .bind(&hash)
        .fetch_optional(&mut *tx)
        .await?;
        if marker.is_none() {
            tx.commit().await?;
            return Ok(false);
        }
        for author in authors {
            sqlx::query(
                "
          INSERT INTO cuisine.legacy_social_authors(id, profile_key, secret_hash, display_name, created_at, updated_at)
          VALUES ($1::uuid,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING
        ",
            )
            .bind(&author.id)
            .bind(&author.profile_key)
            .bind(&author.secret_hash)
            .bind(&author.display_name)
            .bind(ts(author.created_at))
            .bind(ts(author.updated_at))
            .execute(&mut *tx)
            .await?;
        }
        for story in stories {
            sqlx::query(
                "
          INSERT INTO cuisine.stories(
            id, legacy_author_id, author_name, photo_file, photo_bytes, content_type, caption,
            recipe_id, recipe_country, recipe_title, shared_note, shared_note_consent_at, created_at, expires_at
          ) VALUES ($1::uuid,$2::uuid,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
          ON CONFLICT (id) DO NOTHING
        ",
            )
            .bind(&story.id)
            .bind(&story.author_id)
            .bind(&story.author_name)
            .bind(&story.photo_file)
            .bind(story.photo_bytes)
            .bind(&story.content_type)
            .bind(&story.caption)
            .bind(non_empty(&story.recipe_id))
            .bind(non_empty(&story.recipe_country))
            .bind(non_empty(&story.recipe_title))
            .bind(non_empty(&story.shared_note))
            .bind((!story.shared_note.is_empty()).then(|| ts(story.created_at)))
            .bind(ts(story.created_at))
            .bind(ts(story.expires_at))
            .execute(&mut *tx)
            .await?;
        }
        tx.commit().await?;
        Ok(true)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn journal_sans_secret() {
        let cleaned = clean_log_value(
            "terminating connection postgresql://cuisine:secret-dsn@postgres/cuisine password=secret-option\nmaintenance",
            "x",
            240,
        );
        assert!(cleaned.contains("[database-url-redacted]") && cleaned.contains("password=[redacted]"));
        assert!(!cleaned.contains("secret"));
        assert_eq!(clean_log_value(&format!("\u{0}{}\u{7}", "x".repeat(400)), "x", 240).chars().count(), 240);
    }

    #[test]
    fn migrations_dans_l_ordre() {
        let versions: Vec<&str> = MIGRATIONS.iter().map(|(v, _)| *v).collect();
        let mut sorted = versions.clone();
        sorted.sort();
        assert_eq!(versions, sorted);
        assert_eq!(versions.first(), Some(&"001_initial"));
        assert!(versions.contains(&"008_social_reports"));
        assert!(versions.contains(&"009_profils_et_blocages"));
    }
}
