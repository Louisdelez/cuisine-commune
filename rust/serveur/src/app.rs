//! Port de `createApplicationServer` (ancien `server/app-server.mjs`, retiré) : mêmes routes, même ordre de
//! vérification, mêmes codes, textes, formes JSON et en-têtes.

use crate::domain::{self, SESSION_COOKIE, User};
use crate::error::{AppError, AppResult, HttpError};
use crate::js;
use crate::limits::{ConcurrencyGate, RateLimiter, address_bucket, is_ip};
use crate::photos::{self, POST_PHOTO_RATIO, STORY_PHOTO_RATIO};
use crate::repository::{ActivityRow, CommentRow, Engagement, NewPost, NewStory, PostRow, PutSync, Repository, Session, StoryRow, sha256_hex};
use crate::supabase::SupabaseAuth;
use axum::body::Body;
use axum::http::{HeaderMap, HeaderName, HeaderValue, Method, Response, StatusCode};
use http_body_util::BodyExt;
use serde_json::{Map, Value, json};
use sha2::{Digest, Sha256};
use std::collections::HashSet;
use std::path::PathBuf;
use std::sync::LazyLock;
use std::time::{Duration, Instant};
use uuid::Uuid;

mod auteurs;
mod contact;
mod fil;
mod profil;

pub use profil::PROFILE_PHOTO_RATIO;

pub const DEFAULT_JSON_LIMIT: usize = 4 * 1024 * 1024;
pub const DEFAULT_PHOTO_LIMIT: usize = 2 * 1024 * 1024;

static UUID_PATTERN: LazyLock<regex::Regex> =
    LazyLock::new(|| regex::Regex::new("^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$").unwrap());
pub static PHOTO_FILE_PATTERN: LazyLock<regex::Regex> = LazyLock::new(|| {
    regex::Regex::new(r"^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.(?:jpg|png|webp)$").unwrap()
});
static TOKEN_PATTERN: LazyLock<regex::Regex> = LazyLock::new(|| regex::Regex::new("^[A-Za-z0-9_-]{43}$").unwrap());
static POST_TARGET: LazyLock<regex::Regex> =
    LazyLock::new(|| regex::Regex::new("^post:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$").unwrap());
static USER_TARGET: LazyLock<regex::Regex> =
    LazyLock::new(|| regex::Regex::new("^user:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$").unwrap());
static COUNTRY_TARGET: LazyLock<regex::Regex> = LazyLock::new(|| regex::Regex::new("^country:[A-Z]{2}$").unwrap());
static REPORT_TARGET: LazyLock<regex::Regex> = LazyLock::new(|| {
    regex::Regex::new("^(post|comment|story|user):[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$").unwrap()
});
static STORY_PATH: LazyLock<regex::Regex> = LazyLock::new(|| regex::Regex::new("^/api/social/stories/([a-f0-9-]{36})$").unwrap());
static POST_PATH: LazyLock<regex::Regex> = LazyLock::new(|| regex::Regex::new("^/api/social/posts/([a-f0-9-]{36})$").unwrap());
static COMMENT_PATH: LazyLock<regex::Regex> = LazyLock::new(|| regex::Regex::new("^/api/social/comments/([a-f0-9-]{36})$").unwrap());
const REPORT_REASONS: [&str; 4] = ["inapproprie", "harcelement", "spam", "autre"];

/// Options de `createApplicationServer` (mêmes valeurs par défaut).
pub struct Config {
    pub allowed_origins: Vec<String>,
    pub trust_proxy: bool,
    pub data_dir: PathBuf,
    pub uploads_dir: PathBuf,
    pub dist_dir: String,
    pub images_dir: Option<String>,
    pub session_ttl_ms: i64,
    pub story_ttl_ms: i64,
    pub json_limit_bytes: usize,
    pub photo_limit_bytes: usize,
    pub disk_limit_bytes: i64,
    pub max_stories: i32,
    pub max_stories_per_author: i32,
    pub max_stories_returned: i64,
    pub post_disk_limit_bytes: i64,
    pub max_posts_per_author: i32,
    pub max_comments_per_target: i32,
    pub max_following: i32,
    pub interaction_rate_limit: u64,
    pub auth_rate_limit: u64,
    pub auth_address_rate_limit: u64,
    pub auth_global_rate_limit: u64,
    pub auth_concurrency: usize,
    pub max_sessions_per_user: i64,
    pub publish_rate_limit: u64,
    pub story_read_rate_limit: u64,
    pub cleanup_interval_ms: u64,
    pub request_timeout_ms: u64,
    pub admin_emails: Vec<String>,
}

pub struct App {
    pub cfg: Config,
    pub repo: Repository,
    supabase: Option<SupabaseAuth>,
    auth_limiter: RateLimiter,
    auth_address_limiter: RateLimiter,
    auth_global_limiter: RateLimiter,
    auth_gate: ConcurrencyGate,
    publish_limiter: RateLimiter,
    story_limiter: RateLimiter,
    interaction_limiter: RateLimiter,
    administrators: HashSet<String>,
    dummy_password_hash: String,
}

/// Requête en cours de traitement.
pub struct Ctx {
    pub method: Method,
    pub path: String,
    pub query: Vec<(String, String)>,
    pub headers: HeaderMap,
    pub remote: String,
    pub body: std::sync::Mutex<Option<Body>>,
    pub started: Instant,
}

/// Valeur d'en-tête telle que Node la présente (latin1, doublons joints ou ignorés).
pub fn header(headers: &HeaderMap, name: &str) -> Option<String> {
    let mut values = headers.get_all(name).iter().map(|v| v.as_bytes().iter().map(|&b| b as char).collect::<String>());
    let first = values.next()?;
    match name {
        "content-type" | "content-length" | "host" | "authorization" | "user-agent" | "referer" => Some(first),
        "cookie" => Some(std::iter::once(first).chain(values).collect::<Vec<_>>().join("; ")),
        _ => Some(std::iter::once(first).chain(values).collect::<Vec<_>>().join(", ")),
    }
}

fn first_header(value: Option<String>) -> String {
    value.unwrap_or_default().split(',').next().map(|v| js::trim(v).to_string()).unwrap_or_default()
}

impl Ctx {
    fn param(&self, name: &str) -> Option<&str> {
        self.query.iter().find(|(k, _)| k == name).map(|(_, v)| v.as_str())
    }
}

pub fn json_response(status: u16, value: &Value, extra: &[(&'static str, String)]) -> Response<Body> {
    let body = js::stringify(value);
    let mut response = Response::new(Body::from(body.clone()));
    *response.status_mut() = StatusCode::from_u16(status).unwrap_or(StatusCode::INTERNAL_SERVER_ERROR);
    let headers = response.headers_mut();
    headers.insert("cache-control", HeaderValue::from_static("no-store"));
    headers.insert("content-type", HeaderValue::from_static("application/json; charset=utf-8"));
    headers.insert("content-length", HeaderValue::from(body.len()));
    for (name, value) in extra {
        if let Ok(value) = HeaderValue::from_str(value) {
            headers.insert(HeaderName::from_static(lower(name)), value);
        }
    }
    response
}

fn lower(name: &'static str) -> &'static str {
    match name {
        "Allow" => "allow",
        "Retry-After" => "retry-after",
        "Set-Cookie" => "set-cookie",
        other => other,
    }
}

pub fn empty_response(status: u16, extra: &[(&'static str, String)]) -> Response<Body> {
    let mut response = Response::new(Body::empty());
    *response.status_mut() = StatusCode::from_u16(status).unwrap_or(StatusCode::NO_CONTENT);
    response.headers_mut().insert("cache-control", HeaderValue::from_static("no-store"));
    for (name, value) in extra {
        if let Ok(value) = HeaderValue::from_str(value) {
            response.headers_mut().insert(HeaderName::from_static(lower(name)), value);
        }
    }
    response
}

pub fn error_response(error: AppError) -> Response<Body> {
    match error {
        AppError::Http(error) => {
            let mut payload = Map::new();
            payload.insert("error".into(), error.message.clone().into());
            if let Some(code) = error.code {
                payload.insert("code".into(), code.into());
            }
            json_response(error.status, &Value::Object(payload), &error.headers)
        }
        AppError::Internal(message) => {
            eprintln!("{message}");
            json_response(500, &json!({ "error": "Erreur interne du serveur." }), &[])
        }
        AppError::RequestTimeout => {
            let mut response = Response::new(Body::empty());
            *response.status_mut() = StatusCode::REQUEST_TIMEOUT;
            response.headers_mut().insert("connection", HeaderValue::from_static("close"));
            response
        }
    }
}

fn csrf_for_token(token: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(b"cuisine-commune-csrf\0");
    hasher.update(token.as_bytes());
    domain::base64url(&hasher.finalize())
}

fn opt_string(value: Option<&String>) -> Value {
    value.map_or(Value::Null, |v| Value::String(v.clone()))
}

fn post_json(row: &PostRow) -> Value {
    let mut out = Map::new();
    out.insert("id".into(), row.id.clone().into());
    out.insert("authorId".into(), row.user_id.clone().into());
    out.insert("authorName".into(), row.author_name.clone().into());
    out.insert("photoUrl".into(), format!("/uploads/{}", row.photo_file).into());
    out.insert("caption".into(), row.caption.clone().into());
    if row.recipe_id.as_deref().is_some_and(|r| !r.is_empty()) {
        out.insert("recipeId".into(), opt_string(row.recipe_id.as_ref()));
        out.insert("recipeCountry".into(), opt_string(row.recipe_country.as_ref()));
        out.insert("recipeTitle".into(), opt_string(row.recipe_title.as_ref()));
    }
    out.insert("createdAt".into(), js::iso(row.created_at).into());
    Value::Object(out)
}

fn story_json(row: &StoryRow) -> Value {
    let mut out = Map::new();
    out.insert("id".into(), row.id.clone().into());
    out.insert("authorId".into(), opt_string(row.user_id.as_ref().or(row.legacy_author_id.as_ref())));
    out.insert("authorName".into(), row.author_name.clone().into());
    out.insert("photoUrl".into(), format!("/uploads/{}", row.photo_file).into());
    out.insert("caption".into(), row.caption.clone().into());
    if row.recipe_id.as_deref().is_some_and(|r| !r.is_empty()) {
        out.insert("recipeId".into(), opt_string(row.recipe_id.as_ref()));
        out.insert("recipeCountry".into(), opt_string(row.recipe_country.as_ref()));
        out.insert("recipeTitle".into(), opt_string(row.recipe_title.as_ref()));
    }
    if let Some(note) = row.shared_note.as_ref().filter(|n| !n.is_empty()) {
        out.insert("sharedNote".into(), note.clone().into());
    }
    out.insert("createdAt".into(), js::iso(row.created_at).into());
    out.insert("expiresAt".into(), js::iso(row.expires_at).into());
    Value::Object(out)
}

fn comment_json(row: &CommentRow) -> Value {
    json!({
        "id": row.id, "target": row.target, "authorId": row.user_id, "authorName": row.author_name,
        "body": row.body, "createdAt": js::iso(row.created_at),
    })
}

fn activity_json(row: &ActivityRow) -> Value {
    let mut out = Map::new();
    out.insert("type".into(), row.kind.clone().into());
    out.insert("actorId".into(), row.actor_id.clone().into());
    out.insert("actorName".into(), row.actor_name.clone().into());
    if let Some(post_id) = &row.post_id {
        out.insert("postId".into(), post_id.clone().into());
        out.insert("photoUrl".into(), format!("/uploads/{}", row.photo_file.clone().unwrap_or_else(|| "null".into())).into());
    }
    if let Some(body) = row.body.as_ref().filter(|b| !b.is_empty()) {
        out.insert("body".into(), body.clone().into());
    }
    out.insert("createdAt".into(), js::iso(row.created_at).into());
    Value::Object(out)
}

fn engagement_json(engagement: &Engagement) -> Map<String, Value> {
    let mut out = Map::new();
    out.insert("likes".into(), engagement.likes.into());
    out.insert("comments".into(), engagement.comments.into());
    out.insert("liked".into(), engagement.liked.into());
    out.insert("likedBy".into(), opt_string(engagement.liked_by.as_ref()));
    out
}

/// Cible d'un J'aime ou d'un commentaire : `(cible, identifiant de publication)`.
fn parse_content_target(value: Option<&str>) -> Result<(String, Option<String>), HttpError> {
    let invalid = || HttpError::bad_request("Publication invalide.");
    let Some(value) = value else { return Err(invalid()) };
    if js::len16(value) > 190 {
        return Err(invalid());
    }
    if let Some(captures) = POST_TARGET.captures(value) {
        return Ok((value.to_string(), Some(captures[1].to_string())));
    }
    if let Some(recipe_id) = value.strip_prefix("recipe:") {
        if js::len16(recipe_id) <= 176 && domain::is_recipe_id(recipe_id) && domain::is_country(&recipe_id[..2].to_uppercase()) {
            return Ok((value.to_string(), None));
        }
    }
    Err(invalid())
}

fn parse_follow_target(value: Option<&str>) -> Result<String, HttpError> {
    if let Some(value) = value {
        if USER_TARGET.is_match(value) || (COUNTRY_TARGET.is_match(value) && domain::is_country(&value[8..])) {
            return Ok(value.to_string());
        }
    }
    Err(HttpError::bad_request("Compte invalide."))
}

fn parse_report_target(value: Option<&Value>) -> Result<String, HttpError> {
    match value {
        Some(Value::String(value)) if REPORT_TARGET.is_match(value) => Ok(value.clone()),
        _ => Err(HttpError::bad_request("Contenu à signaler invalide.")),
    }
}

/// `UUID_PATTERN.test(value)` (conversion en chaîne comme JavaScript).
/// `Ok(Err(()))` : motif reconnu mais valeur non textuelle, refusée plus tard par PostgreSQL (500).
fn uuid_value(value: Option<&Value>) -> Option<Result<String, ()>> {
    if !UUID_PATTERN.is_match(&js::to_js_string(value)) {
        return None;
    }
    Some(match value {
        Some(Value::String(s)) => Ok(s.clone()),
        _ => Err(()),
    })
}

fn postgres_rejects() -> AppError {
    AppError::Internal("[postgres] 22P02: identifiant non textuel".into())
}

fn parse_before(value: Option<&str>) -> i64 {
    value.filter(|v| !v.is_empty()).and_then(js::date_parse).unwrap_or_else(|| js::now_ms() + 60_000)
}

struct AuthSession {
    session: Session,
    raw_token: String,
    csrf_token: String,
}

impl App {
    pub async fn new(cfg: Config, repo: Repository, supabase: Option<SupabaseAuth>) -> Self {
        let dummy_password_hash = tokio::task::spawn_blocking(|| domain::hash_password(&domain::base64url(&domain::random_bytes::<24>())))
            .await
            .expect("empreinte factice");
        Self {
            auth_limiter: RateLimiter::new(cfg.auth_rate_limit),
            auth_address_limiter: RateLimiter::new(cfg.auth_address_rate_limit),
            auth_global_limiter: RateLimiter::with_keys(cfg.auth_global_rate_limit, 1),
            auth_gate: ConcurrencyGate::new(cfg.auth_concurrency),
            publish_limiter: RateLimiter::new(cfg.publish_rate_limit),
            story_limiter: RateLimiter::new(cfg.story_read_rate_limit),
            interaction_limiter: RateLimiter::new(cfg.interaction_rate_limit),
            administrators: cfg.admin_emails.iter().map(|e| js::trim(e).to_lowercase()).filter(|e| !e.is_empty()).collect(),
            dummy_password_hash,
            cfg,
            repo,
            supabase,
        }
    }

    fn request_address(&self, ctx: &Ctx) -> String {
        if self.cfg.trust_proxy {
            let address = first_header(header(&ctx.headers, "x-real-ip"));
            if is_ip(&address) != 0 {
                return address;
            }
        }
        ctx.remote.clone()
    }

    fn check_auth_address(&self, ctx: &Ctx) -> Result<(), HttpError> {
        self.auth_address_limiter
            .check(&address_bucket(&self.request_address(ctx)), "Trop de tentatives depuis cette adresse. Réessayez plus tard.")
    }

    fn check_auth_global(&self) -> Result<(), HttpError> {
        self.auth_global_limiter.check("all", "Le service de connexion reçoit trop de demandes. Réessayez plus tard.")
    }

    pub fn allowed(&self, origin: &str) -> bool {
        self.cfg.allowed_origins.iter().any(|o| o == origin)
    }

    /// En-têtes de sécurité et CORS posés avant tout traitement.
    pub fn base_headers(&self, headers: &HeaderMap) -> Result<Vec<(&'static str, String)>, Vec<(&'static str, String)>> {
        let mut out: Vec<(&'static str, String)> = vec![
            (
                "content-security-policy",
                [
                    "default-src 'self'", "base-uri 'self'", "connect-src 'self'", "font-src 'self'",
                    "form-action 'self'", "frame-ancestors 'none'", "img-src 'self' data: blob:",
                    "manifest-src 'self'", "object-src 'none'", "script-src 'self' 'wasm-unsafe-eval'",
                    "style-src 'self' 'unsafe-inline'", "worker-src 'self' blob:",
                ]
                .join("; "),
            ),
            ("cross-origin-resource-policy", "same-site".into()),
            ("permissions-policy", "camera=(self), microphone=(), geolocation=()".into()),
            ("referrer-policy", "no-referrer".into()),
            ("x-content-type-options", "nosniff".into()),
            ("x-frame-options", "DENY".into()),
        ];
        if self.cfg.trust_proxy && first_header(header(headers, "x-forwarded-proto")).to_lowercase() == "https" {
            out.push(("strict-transport-security", "max-age=31536000".into()));
        }
        let origin = header(headers, "origin").unwrap_or_default();
        if origin.is_empty() {
            return Ok(out);
        }
        if !self.allowed(&origin) {
            return Err(out);
        }
        out.push(("access-control-allow-origin", origin));
        out.push(("access-control-allow-credentials", "true".into()));
        out.push(("access-control-allow-headers", "Content-Type, X-CSRF-Token".into()));
        out.push(("access-control-allow-methods", "GET, POST, PUT, DELETE, OPTIONS".into()));
        out.push(("access-control-max-age", "600".into()));
        out.push(("vary", "Origin".into()));
        Ok(out)
    }

    async fn read_json(&self, ctx: &mut Ctx, maximum: usize) -> AppResult<Map<String, Value>> {
        let media_type = header(&ctx.headers, "content-type").unwrap_or_default();
        let media_type = js::trim(media_type.split(';').next().unwrap_or("")).to_lowercase();
        if media_type != "application/json" {
            return Err(HttpError::new(415, "Le corps doit être envoyé en JSON.").into());
        }
        let declared = js::number_from_string(&header(&ctx.headers, "content-length").unwrap_or_else(|| "x".into()));
        if declared.is_finite() && declared > maximum as f64 {
            return Err(HttpError::new(413, "Requête trop volumineuse.").into());
        }
        let mut body = ctx.body.lock().unwrap_or_else(|e| e.into_inner()).take().unwrap_or_else(Body::empty);
        let deadline = ctx.started + Duration::from_millis(self.cfg.request_timeout_ms);
        let mut bytes: Vec<u8> = Vec::new();
        loop {
            let frame = match tokio::time::timeout_at(deadline.into(), body.frame()).await {
                Err(_) => return Err(AppError::RequestTimeout),
                Ok(None) => break,
                Ok(Some(Err(error))) => return Err(AppError::Internal(format!("Lecture du corps : {error}"))),
                Ok(Some(Ok(frame))) => frame,
            };
            if let Ok(data) = frame.into_data() {
                if bytes.len() + data.len() > maximum {
                    return Err(HttpError::new(413, "Requête trop volumineuse.").into());
                }
                bytes.extend_from_slice(&data);
            }
        }
        match serde_json::from_str::<Value>(&String::from_utf8_lossy(&bytes)) {
            Ok(Value::Object(map)) => Ok(map),
            Ok(_) => Err(HttpError::bad_request("Le corps JSON doit être un objet.").into()),
            Err(_) => Err(HttpError::bad_request("Corps JSON invalide.").into()),
        }
    }

    async fn authenticate(&self, ctx: &Ctx) -> AppResult<AuthSession> {
        let cookies = domain::parse_cookies(&header(&ctx.headers, "cookie").unwrap_or_default());
        let token = cookies.into_iter().find(|(k, _)| k == SESSION_COOKIE).map(|(_, v)| v);
        let Some(token) = token.filter(|t| TOKEN_PATTERN.is_match(t)) else {
            return Err(HttpError::new(401, "Authentification requise.").into());
        };
        let Some(session) = self.repo.get_session(&sha256_hex(&token)).await? else {
            return Err(HttpError::new(401, "Session expirée.").into());
        };
        let csrf_token = csrf_for_token(&token);
        Ok(AuthSession { session, raw_token: token, csrf_token })
    }

    async fn optional_session(&self, ctx: &Ctx) -> Option<AuthSession> {
        self.authenticate(ctx).await.ok()
    }

    fn require_csrf(&self, ctx: &Ctx, auth: &AuthSession) -> Result<(), HttpError> {
        let value = header(&ctx.headers, "x-csrf-token");
        let valid = value.is_some_and(|value| {
            js::len16(&value) <= 128
                && domain::constant_time_eq(sha256_hex(&value).as_bytes(), auth.session.csrf_hash.as_bytes())
                && domain::constant_time_eq(value.as_bytes(), auth.csrf_token.as_bytes())
        });
        if valid { Ok(()) } else { Err(HttpError::new(403, "Jeton CSRF invalide.")) }
    }

    fn is_admin(&self, auth: &AuthSession) -> bool {
        self.administrators.contains(&auth.session.user.email.to_lowercase())
    }

    fn require_admin(&self, auth: &AuthSession) -> Result<(), HttpError> {
        if self.is_admin(auth) { Ok(()) } else { Err(HttpError::new(403, "Réservé à l’administrateur.")) }
    }

    async fn gated<T: Send + 'static>(&self, work: impl FnOnce() -> T + Send + 'static) -> AppResult<T> {
        let _permit = self.auth_gate.enter()?;
        tokio::task::spawn_blocking(work).await.map_err(|e| AppError::Internal(format!("PBKDF2 : {e}")))
    }

    async fn verify(&self, password: &str, encoded: Option<&str>) -> AppResult<bool> {
        let password = password.to_string();
        let encoded = encoded.unwrap_or(&self.dummy_password_hash).to_string();
        self.gated(move || domain::verify_password(&password, &encoded)).await
    }

    async fn local_login(&self, email: &str, password: &str) -> AppResult<Option<User>> {
        let user = self.repo.find_user_by_email(email).await?;
        let valid = self.verify(password, user.as_ref().and_then(|u| u.password_hash.as_deref())).await?;
        Ok(user.filter(|_| valid))
    }

    async fn supabase_create(&self, email: &str, password: &str, name: &str) -> AppResult<crate::supabase::Account> {
        let supabase = self.supabase.as_ref().expect("Supabase configuré");
        let _permit = self.auth_gate.enter()?;
        Ok(supabase.create_user(email, password, name).await?)
    }

    async fn supabase_password(&self, email: &str, password: &str) -> AppResult<Option<crate::supabase::Account>> {
        let supabase = self.supabase.as_ref().expect("Supabase configuré");
        let _permit = self.auth_gate.enter()?;
        Ok(supabase.password_login(email, password).await?)
    }

    async fn supabase_login(&self, email: &str, password: &str) -> AppResult<Option<User>> {
        let local = self.repo.find_user_by_email(email).await?;
        if let Some(local) = local.as_ref().filter(|l| l.supabase_user_id.is_none()) {
            if !self.verify(password, local.password_hash.as_deref()).await? {
                return Ok(None);
            }
            let account = match self.supabase_create(email, password, &local.name).await {
                Ok(account) => Some(account),
                Err(AppError::Http(error)) if error.code == Some("email_exists") => self.supabase_password(email, password).await?,
                Err(error) => return Err(error),
            };
            let Some(account) = account else { return Ok(Some(local.clone())) };
            return Ok(Some(self.repo.link_supabase(&local.id, &account.id).await?.unwrap_or_else(|| local.clone())));
        }
        let Some(account) = self.supabase_password(email, password).await? else { return Ok(None) };
        if let Some(local) = local {
            return Ok((local.supabase_user_id.as_deref() == Some(account.id.as_str())).then_some(local));
        }
        if let Some(existing) = self.repo.find_user_by_supabase_id(&account.id).await? {
            return Ok(Some(existing));
        }
        let base = if account.name.is_empty() { email.split('@').next().unwrap_or("").to_string() } else { account.name.clone() };
        let name = String::from_utf16_lossy(&base.encode_utf16().take(60).collect::<Vec<_>>());
        let name = if name.is_empty() { "Cuisinier".to_string() } else { name };
        let (user, _, _) = self.repo.create_user(email, &name, None, Some(&account.id), "create", &sha256_hex(email)).await?;
        Ok(Some(user))
    }

    async fn check_password(&self, user: &User, password: &str) -> AppResult<bool> {
        if self.supabase.is_some() {
            if let Some(supabase_id) = user.supabase_user_id.as_deref() {
                let account = self.supabase_password(&user.email, password).await?;
                return Ok(account.is_some_and(|a| a.id == supabase_id));
            }
        }
        self.verify(password, user.password_hash.as_deref()).await
    }

    /// `sessionResponse` : utilisateur, révision et jeton CSRF.
    fn session_payload(user: &User, revision: i64, snapshot: &Value, raw_token: &str) -> Value {
        let mut out = Map::new();
        let mut merged = match snapshot {
            Value::Object(map) => map.clone(),
            _ => Map::new(),
        };
        merged.insert("id".into(), user.id.clone().into());
        merged.insert("name".into(), user.name.clone().into());
        merged.insert("email".into(), user.email.clone().into());
        merged.insert("createdAt".into(), js::iso(user.created_at).into());
        out.insert("user".into(), Value::Object(merged));
        out.insert("revision".into(), revision.into());
        out.insert("csrfToken".into(), csrf_for_token(raw_token).into());
        Value::Object(out)
    }

    async fn issue_session(&self, user: &User, revision: i64, snapshot: &Value) -> AppResult<(String, Value)> {
        let raw_token = domain::base64url(&domain::random_bytes::<32>());
        let csrf_token = csrf_for_token(&raw_token);
        let created_at = js::now_ms();
        let expires_at = created_at + self.cfg.session_ttl_ms;
        self.repo
            .create_session(&sha256_hex(&raw_token), &sha256_hex(&csrf_token), &user.id, created_at, expires_at, self.cfg.max_sessions_per_user)
            .await?;
        let payload = Self::session_payload(user, revision, snapshot, &raw_token);
        Ok((raw_token, payload))
    }

    fn cookie_header(&self, raw_token: &str) -> (&'static str, String) {
        ("Set-Cookie", domain::session_cookie(raw_token, self.cfg.session_ttl_ms.div_euclid(1_000)))
    }

    pub async fn remove_photo(&self, file_name: &str) -> std::io::Result<()> {
        match tokio::fs::remove_file(self.cfg.uploads_dir.join(file_name)).await {
            Err(error) if error.kind() != std::io::ErrorKind::NotFound => Err(error),
            _ => Ok(()),
        }
    }

    pub async fn prune(&self) -> AppResult<()> {
        let files = self.repo.prune_expired_stories(js::now_ms()).await?;
        for file in files {
            let _ = self.remove_photo(&file).await;
        }
        self.repo.delete_expired_sessions().await?;
        self.auth_limiter.prune();
        self.auth_address_limiter.prune();
        self.auth_global_limiter.prune();
        self.publish_limiter.prune();
        self.story_limiter.prune();
        Ok(())
    }

    async fn require_content_target(&self, value: Option<&str>) -> AppResult<String> {
        let (target, post_id) = parse_content_target(value)?;
        if let Some(post_id) = post_id {
            if !self.repo.post_exists(&post_id).await? {
                return Err(HttpError::new(404, "Publication introuvable.").into());
            }
        }
        Ok(target)
    }

    async fn require_follow_target(&self, value: Option<&str>, follower_id: &str) -> AppResult<String> {
        let target = parse_follow_target(value)?;
        if let Some(user_id) = target.strip_prefix("user:") {
            if user_id == follower_id {
                return Err(HttpError::bad_request("Vous ne pouvez pas vous suivre vous-même.").into());
            }
            if self.repo.user_summary(user_id).await?.is_none() {
                return Err(HttpError::new(404, "Profil introuvable.").into());
            }
        }
        Ok(target)
    }

    async fn write_photo(&self, file_name: &str, bytes: &[u8]) -> std::io::Result<()> {
        use tokio::io::AsyncWriteExt;
        let mut options = tokio::fs::OpenOptions::new();
        options.write(true).create_new(true).mode(0o600);
        let mut file = options.open(self.cfg.uploads_dir.join(file_name)).await?;
        file.write_all(bytes).await?;
        file.flush().await
    }

    /// Champs « recette » communs aux stories et publications.
    fn recipe_fields(body: &Map<String, Value>) -> Result<(String, String, String), HttpError> {
        let recipe_id = domain::clean_text(body.get("recipeId"), 180, "Recette", false, false)?;
        let recipe_country = if recipe_id.is_empty() {
            String::new()
        } else {
            domain::clean_text(body.get("recipeCountry"), 2, "Pays de recette", true, false)?.to_uppercase()
        };
        let recipe_title = if recipe_id.is_empty() {
            String::new()
        } else {
            domain::clean_text(body.get("recipeTitle"), 240, "Titre de recette", true, false)?
        };
        if !recipe_id.is_empty()
            && (!domain::is_recipe_id(&recipe_id) || !domain::is_country(&recipe_country)
                || !recipe_id.starts_with(&format!("{}-", recipe_country.to_lowercase())))
        {
            return Err(HttpError::bad_request("Référence de recette invalide."));
        }
        Ok((recipe_id, recipe_country, recipe_title))
    }

    fn non_blank_string(value: Option<&Value>) -> bool {
        matches!(value, Some(Value::String(s)) if !js::trim(s).is_empty())
    }

    /// Traitement d'une requête (après en-têtes de sécurité, CORS et OPTIONS).
    pub async fn route(&self, ctx: &mut Ctx) -> AppResult<Response<Body>> {
        let method = ctx.method.clone();
        let path = ctx.path.clone();
        let unsafe_method = method != Method::GET && method != Method::HEAD;
        if unsafe_method {
            let origin = header(&ctx.headers, "origin").unwrap_or_default();
            if origin.is_empty() || !self.allowed(&origin) {
                return Err(HttpError::new(403, "Origine requise ou non autorisée.").into());
            }
        }
        let p = path.as_str();

        if p == "/api/health" {
            if method != Method::GET {
                return Err(HttpError::method_not_allowed("GET, OPTIONS").into());
            }
            let healthy = self.repo.ping().await.is_ok() && tokio::fs::metadata(&self.cfg.uploads_dir).await.is_ok();
            return Ok(if healthy {
                json_response(200, &json!({ "status": "ok", "service": "miatlas-social", "name": "Cuisine Commune", "database": "ok", "storyTtlHours": 24 }), &[])
            } else {
                json_response(503, &json!({ "status": "error", "service": "miatlas-social", "database": "unavailable" }), &[])
            });
        }

        if p == "/api/auth/register" {
            if method != Method::POST {
                return Err(HttpError::method_not_allowed("POST, OPTIONS").into());
            }
            let body = self.read_json(ctx, 16 * 1024).await?;
            self.check_auth_address(ctx)?;
            let email = domain::normalize_email(body.get("email"))?;
            let intent = match body.get("intent").and_then(Value::as_str) {
                Some(intent @ ("create" | "legacy-migration")) => intent.to_string(),
                _ => {
                    return Err(HttpError::bad_request("Le motif de création du compte est invalide.").with_code("invalid_registration_intent").into());
                }
            };
            let name = domain::clean_text(body.get("name"), 60, "Nom du profil", true, false)?;
            let password = domain::validate_password(body.get("password"))?;
            self.check_auth_global()?;
            self.auth_limiter
                .check(&format!("{}\0{email}", self.request_address(ctx)), "Trop de tentatives pour ce compte. Réessayez plus tard.")?;
            let (user, snapshot, _) = if self.supabase.is_some() {
                if self.repo.find_user_by_email(&email).await?.is_some() {
                    return Err(HttpError::new(409, "Un compte existe déjà avec cette adresse.").with_code("email_exists").into());
                }
                let account = match self.supabase_create(&email, &password, &name).await {
                    Ok(account) => account,
                    Err(AppError::Http(error)) if error.code == Some("email_exists") => {
                        match self.supabase_password(&email, &password).await? {
                            Some(account) => account,
                            None => {
                                return Err(HttpError::new(409, "Un compte existe déjà avec cette adresse : connectez-vous avec son mot de passe.")
                                    .with_code("email_exists")
                                    .into());
                            }
                        }
                    }
                    Err(error) => return Err(error),
                };
                self.repo.create_user(&email, &name, None, Some(&account.id), &intent, &sha256_hex(&email)).await?
            } else {
                let secret = password.clone();
                let password_hash = self.gated(move || domain::hash_password(&secret)).await?;
                self.repo.create_user(&email, &name, Some(&password_hash), None, &intent, &sha256_hex(&email)).await?
            };
            let (raw_token, payload) = self.issue_session(&user, 0, &Value::Object(snapshot)).await?;
            return Ok(json_response(201, &payload, &[self.cookie_header(&raw_token)]));
        }

        if p == "/api/auth/login" {
            if method != Method::POST {
                return Err(HttpError::method_not_allowed("POST, OPTIONS").into());
            }
            let body = self.read_json(ctx, 16 * 1024).await?;
            self.check_auth_address(ctx)?;
            let email = domain::normalize_email(body.get("email"))?;
            let password = domain::validate_password(body.get("password"))?;
            self.check_auth_global()?;
            self.auth_limiter
                .check(&format!("{}\0{email}", self.request_address(ctx)), "Trop de tentatives pour ce compte. Réessayez plus tard.")?;
            let user = if self.supabase.is_some() { self.supabase_login(&email, &password).await? } else { self.local_login(&email, &password).await? };
            let Some(user) = user else { return Err(HttpError::new(401, "E-mail ou mot de passe incorrect.").into()) };
            let sync = self.repo.get_sync(&user.id).await?;
            let (raw_token, payload) = self.issue_session(&user, sync.revision, &Value::Object(sync.user_json())).await?;
            return Ok(json_response(200, &payload, &[self.cookie_header(&raw_token)]));
        }

        if p == "/api/auth/session" {
            if method != Method::GET {
                return Err(HttpError::method_not_allowed("GET, OPTIONS").into());
            }
            let auth = self.authenticate(ctx).await?;
            let payload = Self::session_payload(&auth.session.user, auth.session.revision, &auth.session.snapshot, &auth.raw_token);
            return Ok(json_response(200, &payload, &[]));
        }

        if p == "/api/auth/logout" {
            if method != Method::POST {
                return Err(HttpError::method_not_allowed("POST, OPTIONS").into());
            }
            let auth = self.authenticate(ctx).await?;
            self.require_csrf(ctx, &auth)?;
            self.repo.delete_session(&auth.session.token_hash).await?;
            return Ok(empty_response(204, &[("Set-Cookie", domain::clear_session_cookie())]));
        }

        if p == "/api/account/deletion-status" {
            if method != Method::POST {
                return Err(HttpError::method_not_allowed("POST, OPTIONS").into());
            }
            let body = self.read_json(ctx, 2 * 1024).await?;
            let Some(deletion_id) = uuid_value(body.get("deletionId")) else {
                return Err(HttpError::bad_request("Identifiant de suppression invalide.").into());
            };
            let deletion_id = deletion_id.map_err(|_| postgres_rejects())?;
            return Ok(json_response(200, &json!({ "completed": self.repo.deletion_completed(&deletion_id).await? }), &[]));
        }

        if p == "/api/account" {
            if method != Method::DELETE {
                return Err(HttpError::method_not_allowed("DELETE, OPTIONS").into());
            }
            let auth = self.authenticate(ctx).await?;
            self.require_csrf(ctx, &auth)?;
            let body = self.read_json(ctx, 16 * 1024).await?;
            let Some(deletion_id) = uuid_value(body.get("deletionId")) else {
                return Err(HttpError::bad_request("Identifiant de suppression invalide.").into());
            };
            self.check_auth_address(ctx)?;
            self.check_auth_global()?;
            let user = &auth.session.user;
            self.auth_limiter.check(
                &format!("{}\0{}\0delete", self.request_address(ctx), user.email),
                "Trop de tentatives de suppression. Réessayez plus tard.",
            )?;
            let password = domain::validate_password(body.get("password"))?;
            if !self.check_password(user, &password).await? {
                return Err(HttpError::new(403, "Mot de passe incorrect.").with_code("invalid_password").into());
            }
            let deletion_id = deletion_id.map_err(|_| postgres_rejects())?;
            let files = self.repo.delete_user(&user.id, &deletion_id, &sha256_hex(&user.email)).await?;
            for file in files {
                let _ = self.remove_photo(&file).await;
            }
            return Ok(empty_response(204, &[("Set-Cookie", domain::clear_session_cookie())]));
        }

        if p == "/api/sync" && method == Method::GET {
            let auth = self.authenticate(ctx).await?;
            let sync = self.repo.get_sync(&auth.session.user.id).await?;
            let mut out = sync.json();
            out.insert("serverTime".into(), js::now_iso().into());
            return Ok(json_response(200, &Value::Object(out), &[]));
        }

        if p == "/api/sync" && method == Method::PUT {
            let auth = self.authenticate(ctx).await?;
            self.require_csrf(ctx, &auth)?;
            let body = self.read_json(ctx, self.cfg.json_limit_bytes).await?;
            let base_revision = js::is_safe_integer(body.get("baseRevision")).filter(|r| *r >= 0.0);
            let mutation_id = uuid_value(body.get("mutationId"));
            let (Some(base_revision), Some(mutation_id)) = (base_revision, mutation_id) else {
                return Err(HttpError::bad_request("Mutation de synchronisation invalide.").into());
            };
            let snapshot = domain::normalize_snapshot(body.get("snapshot"), &auth.session.user)?;
            let mutation_id = mutation_id.map_err(|_| postgres_rejects())?;
            let result = self.repo.put_sync(&auth.session.user.id, base_revision as i64, &mutation_id, &snapshot).await?;
            return Ok(match result {
                PutSync::Conflict(state) => {
                    let mut out = Map::new();
                    out.insert("conflict".into(), true.into());
                    out.extend(state.json());
                    out.insert("error".into(), "Conflit de synchronisation.".into());
                    json_response(409, &Value::Object(out), &[])
                }
                PutSync::Duplicate(state) => {
                    let mut out = state.json();
                    out.insert("duplicate".into(), true.into());
                    json_response(200, &Value::Object(out), &[])
                }
                PutSync::Applied(state) => json_response(200, &Value::Object(state.json()), &[]),
            });
        }

        if p == "/api/sync/legacy-import" {
            if method != Method::POST {
                return Err(HttpError::method_not_allowed("POST, OPTIONS").into());
            }
            let auth = self.authenticate(ctx).await?;
            self.require_csrf(ctx, &auth)?;
            let body = self.read_json(ctx, self.cfg.json_limit_bytes).await?;
            let source_id = domain::clean_text(body.get("sourceId"), 240, "Identifiant de migration", true, false)?;
            let snapshot = domain::normalize_snapshot(body.get("snapshot"), &auth.session.user)?;
            let (state, imported) = self.repo.import_legacy(&auth.session.user.id, &source_id, &snapshot).await?;
            let mut out = state.json();
            out.insert("imported".into(), imported.into());
            return Ok(json_response(200, &Value::Object(out), &[]));
        }

        if p == "/api/social/stories" && method == Method::GET {
            self.story_limiter.check(&self.request_address(ctx), "Trop de consultations des stories.")?;
            self.prune().await?;
            let (rows, has_more) = self.repo.list_stories(js::now_ms(), self.cfg.max_stories_returned).await?;
            let stories: Vec<Value> = rows.iter().map(story_json).collect();
            return Ok(json_response(200, &json!({ "stories": stories, "hasMore": has_more, "serverTime": js::now_iso() }), &[]));
        }

        if p == "/api/social/stories" && method == Method::POST {
            let auth = self.authenticate(ctx).await?;
            self.require_csrf(ctx, &auth)?;
            self.publish_limiter.check(&auth.session.user.id, "Limite de publication atteinte.")?;
            let body = self.read_json(ctx, self.cfg.json_limit_bytes).await?;
            let photo = photos::decode_photo_data_url(body.get("photoDataUrl"), self.cfg.photo_limit_bytes, STORY_PHOTO_RATIO)?;
            let caption = domain::clean_text(body.get("caption"), 280, "Légende", false, true)?;
            let (recipe_id, recipe_country, recipe_title) = Self::recipe_fields(&body)?;
            if recipe_id.is_empty() && ["recipeCountry", "recipeTitle", "sharedNote"].iter().any(|k| Self::non_blank_string(body.get(*k))) {
                return Err(HttpError::bad_request("Une recette doit être associée avant de partager sa note.").into());
            }
            let shared_note =
                if recipe_id.is_empty() { String::new() } else { domain::clean_text(body.get("sharedNote"), 5_000, "Note partagée", false, true)? };
            if !shared_note.is_empty() && body.get("shareNoteConsent") != Some(&Value::Bool(true)) {
                return Err(HttpError::bad_request("Le partage de la note exige un consentement explicite.").into());
            }
            let id = Uuid::new_v4().to_string();
            let photo_file = format!("{id}.{}", photo.extension);
            let created_at = js::now_ms();
            let story = NewStory {
                id,
                user_id: auth.session.user.id.clone(),
                author_name: auth.session.user.name.clone(),
                photo_file: photo_file.clone(),
                photo_bytes: photo.buffer.len() as i32,
                content_type: format!("image/{}", if photo.extension == "jpg" { "jpeg" } else { photo.extension }),
                caption,
                recipe_id,
                recipe_country,
                recipe_title,
                shared_note_consent_at: (!shared_note.is_empty()).then_some(created_at),
                shared_note,
                created_at,
                expires_at: created_at + self.cfg.story_ttl_ms,
            };
            self.write_photo(&photo_file, &photo.buffer).await?;
            let stored = self
                .repo
                .create_story(&story, self.cfg.max_stories_per_author, self.cfg.max_stories, self.cfg.disk_limit_bytes)
                .await;
            return match stored {
                Ok(stored) => Ok(json_response(201, &json!({ "story": story_json(&stored) }), &[])),
                Err(error) => {
                    let _ = self.remove_photo(&photo_file).await;
                    Err(error)
                }
            };
        }

        if let Some(captures) = STORY_PATH.captures(p) {
            if method == Method::DELETE {
                let auth = self.authenticate(ctx).await?;
                self.require_csrf(ctx, &auth)?;
                let Some(story) = self.repo.delete_story(&captures[1], &auth.session.user.id).await? else {
                    return Err(HttpError::new(404, "Story introuvable ou non autorisée.").into());
                };
                let _ = self.remove_photo(&story.photo_file).await;
                return Ok(empty_response(204, &[]));
            }
        }

        if p == "/api/social/stories" {
            return Err(HttpError::method_not_allowed("GET, POST, OPTIONS").into());
        }

        if p == "/api/social/posts" && method == Method::GET {
            self.story_limiter.check(&self.request_address(ctx), "Trop de consultations des publications.")?;
            let before = parse_before(ctx.param("before"));
            let requested = js::parse_int10(ctx.param("limit").unwrap_or("20"));
            let limit = if requested.is_finite() { requested.max(1.0).min(50.0) as i64 } else { 20 };
            let author = ctx.param("author").filter(|a| !a.is_empty()).map(str::to_string);
            if author.as_deref().is_some_and(|a| !UUID_PATTERN.is_match(a)) {
                return Err(HttpError::bad_request("Auteur invalide.").into());
            }
            let (rows, has_more) = self.repo.list_posts(before, limit, author.as_deref()).await?;
            let posts: Vec<Value> = rows.iter().map(post_json).collect();
            return Ok(json_response(200, &json!({ "posts": posts, "hasMore": has_more, "serverTime": js::now_iso() }), &[]));
        }

        if p == "/api/social/posts" && method == Method::POST {
            let auth = self.authenticate(ctx).await?;
            self.require_csrf(ctx, &auth)?;
            self.publish_limiter.check(&auth.session.user.id, "Limite de publication atteinte.")?;
            let body = self.read_json(ctx, self.cfg.json_limit_bytes).await?;
            let photo = photos::decode_photo_data_url(body.get("photoDataUrl"), self.cfg.photo_limit_bytes, POST_PHOTO_RATIO)?;
            let caption = domain::clean_text(body.get("caption"), 2_200, "Légende", false, true)?;
            let (recipe_id, recipe_country, recipe_title) = Self::recipe_fields(&body)?;
            if recipe_id.is_empty() && ["recipeCountry", "recipeTitle"].iter().any(|k| Self::non_blank_string(body.get(*k))) {
                return Err(HttpError::bad_request("Référence de recette invalide.").into());
            }
            let id = Uuid::new_v4().to_string();
            let photo_file = format!("{id}.{}", photo.extension);
            let post = NewPost {
                id,
                user_id: auth.session.user.id.clone(),
                author_name: auth.session.user.name.clone(),
                photo_file: photo_file.clone(),
                photo_bytes: photo.buffer.len() as i32,
                content_type: format!("image/{}", if photo.extension == "jpg" { "jpeg" } else { photo.extension }),
                caption,
                recipe_id,
                recipe_country,
                recipe_title,
                created_at: js::now_ms(),
            };
            self.write_photo(&photo_file, &photo.buffer).await?;
            return match self.repo.create_post(&post, self.cfg.max_posts_per_author, self.cfg.post_disk_limit_bytes).await {
                Ok(stored) => Ok(json_response(201, &json!({ "post": post_json(&stored) }), &[])),
                Err(error) => {
                    let _ = self.remove_photo(&photo_file).await;
                    Err(error)
                }
            };
        }

        if let Some(captures) = POST_PATH.captures(p) {
            if method == Method::DELETE {
                let auth = self.authenticate(ctx).await?;
                self.require_csrf(ctx, &auth)?;
                let Some(post) = self.repo.delete_post(&captures[1], &auth.session.user.id).await? else {
                    return Err(HttpError::new(404, "Publication introuvable ou non autorisée.").into());
                };
                let _ = self.remove_photo(&post.photo_file).await;
                return Ok(empty_response(204, &[]));
            }
        }

        if p == "/api/social/posts" {
            return Err(HttpError::method_not_allowed("GET, POST, OPTIONS").into());
        }

        /* ---------- Interactions façon réseau photo : J'aime, commentaires, abonnements ---------- */
        if p == "/api/social/engagement" && method == Method::GET {
            self.story_limiter.check(&self.request_address(ctx), "Trop de consultations des publications.")?;
            let raw: Vec<String> = ctx.param("targets").unwrap_or("").split(',').filter(|t| !t.is_empty()).map(str::to_string).collect();
            if raw.len() > 60 {
                return Err(HttpError::bad_request("Trop de publications demandées.").into());
            }
            let mut targets: Vec<String> = Vec::new();
            for value in &raw {
                let (target, _) = parse_content_target(Some(value))?;
                if !targets.contains(&target) {
                    targets.push(target);
                }
            }
            let session = self.optional_session(ctx).await;
            let summary = self.repo.engagement(&targets, session.as_ref().map(|s| s.session.user.id.as_str())).await?;
            let mut engagement = Map::new();
            for (target, entry) in &summary {
                engagement.insert(target.clone(), Value::Object(engagement_json(entry)));
            }
            return Ok(json_response(200, &json!({ "engagement": engagement }), &[]));
        }

        if p == "/api/social/likes" && (method == Method::POST || method == Method::DELETE) {
            let auth = self.authenticate(ctx).await?;
            self.require_csrf(ctx, &auth)?;
            self.interaction_limiter.check(&auth.session.user.id, "Trop d’actions en peu de temps. Réessayez plus tard.")?;
            let target_value = if method == Method::POST {
                self.read_json(ctx, 4_096).await?.get("target").and_then(Value::as_str).map(str::to_string)
            } else {
                ctx.param("target").map(str::to_string)
            };
            let target = self.require_content_target(target_value.as_deref()).await?;
            let engagement = self.repo.set_like(&target, &auth.session.user.id, method == Method::POST).await?;
            let mut out = Map::new();
            out.insert("target".into(), target.into());
            out.extend(engagement_json(&engagement));
            return Ok(json_response(200, &Value::Object(out), &[]));
        }

        if p == "/api/social/comments" && method == Method::GET {
            self.story_limiter.check(&self.request_address(ctx), "Trop de consultations des publications.")?;
            let (target, _) = parse_content_target(ctx.param("target"))?;
            let before = parse_before(ctx.param("before"));
            let (rows, has_more) = self.repo.list_comments(&target, before, 50).await?;
            let comments: Vec<Value> = rows.iter().map(comment_json).collect();
            return Ok(json_response(200, &json!({ "comments": comments, "hasMore": has_more }), &[]));
        }

        if p == "/api/social/comments" && method == Method::POST {
            let auth = self.authenticate(ctx).await?;
            self.require_csrf(ctx, &auth)?;
            self.interaction_limiter.check(&auth.session.user.id, "Trop d’actions en peu de temps. Réessayez plus tard.")?;
            let body = self.read_json(ctx, 8_192).await?;
            let target = self.require_content_target(body.get("target").and_then(Value::as_str)).await?;
            let text = domain::clean_text(body.get("body"), 1_000, "Commentaire", true, true)?;
            let comment = CommentRow {
                id: Uuid::new_v4().to_string(),
                target,
                user_id: auth.session.user.id.clone(),
                author_name: auth.session.user.name.clone(),
                body: text,
                created_at: js::now_ms(),
            };
            let stored = self.repo.add_comment(&comment, self.cfg.max_comments_per_target).await?;
            return Ok(json_response(201, &json!({ "comment": comment_json(&stored) }), &[]));
        }

        if let Some(captures) = COMMENT_PATH.captures(p) {
            if method == Method::DELETE {
                let auth = self.authenticate(ctx).await?;
                self.require_csrf(ctx, &auth)?;
                if !self.repo.delete_comment(&captures[1], &auth.session.user.id).await? {
                    return Err(HttpError::new(404, "Commentaire introuvable ou non autorisé.").into());
                }
                return Ok(empty_response(204, &[]));
            }
        }

        if p == "/api/social/follows" && method == Method::GET {
            let auth = self.authenticate(ctx).await?;
            let following = self.repo.list_following(&auth.session.user.id).await?;
            return Ok(json_response(200, &json!({ "following": following }), &[]));
        }

        if p == "/api/social/follows" && (method == Method::POST || method == Method::DELETE) {
            let auth = self.authenticate(ctx).await?;
            self.require_csrf(ctx, &auth)?;
            self.interaction_limiter.check(&auth.session.user.id, "Trop d’actions en peu de temps. Réessayez plus tard.")?;
            let target_value = if method == Method::POST {
                self.read_json(ctx, 4_096).await?.get("target").and_then(Value::as_str).map(str::to_string)
            } else {
                ctx.param("target").map(str::to_string)
            };
            let target = self.require_follow_target(target_value.as_deref(), &auth.session.user.id).await?;
            // Refonte, lot 5 (serveur Rust seulement) : pas d'abonnement entre deux comptes dont l'un a bloqué l'autre.
            if method == Method::POST {
                if let Some(user_id) = target.strip_prefix("user:") {
                    if self.repo.blocage_entre(&auth.session.user.id, user_id).await? {
                        return Err(HttpError::new(403, "Vous ne pouvez pas suivre ce compte.").into());
                    }
                }
            }
            self.repo.set_follow(&auth.session.user.id, &target, method == Method::POST, self.cfg.max_following).await?;
            let (followers, following) = self.repo.follow_stats(&target, None).await?;
            // `{ target, following: …, ...followStats }` : la statistique écrase le booléen (0), à la même place.
            let mut out = Map::new();
            out.insert("target".into(), target.into());
            out.insert("following".into(), (method == Method::POST).into());
            out.insert("followers".into(), followers.into());
            out.insert("following".into(), following.into());
            return Ok(json_response(200, &Value::Object(out), &[]));
        }

        if p == "/api/social/profile" && method == Method::GET {
            self.story_limiter.check(&self.request_address(ctx), "Trop de consultations des publications.")?;
            let target = parse_follow_target(ctx.param("target"))?;
            let user_id = target.strip_prefix("user:").map(str::to_string);
            let mut name = Value::Null;
            if let Some(user_id) = user_id.as_deref() {
                let Some(summary) = self.repo.user_summary(user_id).await? else {
                    return Err(HttpError::new(404, "Profil introuvable.").into());
                };
                name = summary.into();
            }
            let session = self.optional_session(ctx).await;
            let (followers, following) = self.repo.follow_stats(&target, user_id.as_deref()).await?;
            let viewer_follows = match &session {
                Some(session) => self.repo.list_following(&session.session.user.id).await?.contains(&target),
                None => false,
            };
            let posts = match user_id.as_deref() {
                Some(user_id) => Value::from(self.repo.count_posts(user_id).await?),
                None => Value::Null,
            };
            return Ok(json_response(
                200,
                &json!({ "target": target, "name": name, "followers": followers, "following": following, "posts": posts, "viewerFollows": viewer_follows }),
                &[],
            ));
        }

        if p == "/api/social/activity" && method == Method::GET {
            let auth = self.authenticate(ctx).await?;
            let rows = self.repo.activity(&auth.session.user.id, 60).await?;
            let activity: Vec<Value> = rows.iter().map(activity_json).collect();
            return Ok(json_response(200, &json!({ "activity": activity }), &[]));
        }

        /* ---------- Signalements et modération ---------- */
        if p == "/api/social/reports" && method == Method::GET {
            let auth = self.authenticate(ctx).await?;
            return Ok(json_response(200, &json!({ "targets": self.repo.reported_targets(&auth.session.user.id).await? }), &[]));
        }

        if p == "/api/social/reports" && method == Method::POST {
            let auth = self.authenticate(ctx).await?;
            self.require_csrf(ctx, &auth)?;
            self.interaction_limiter.check(&auth.session.user.id, "Trop d’actions en peu de temps. Réessayez plus tard.")?;
            let body = self.read_json(ctx, 4_096).await?;
            let target = parse_report_target(body.get("target"))?;
            if target == format!("user:{}", auth.session.user.id) {
                return Err(HttpError::bad_request("Vous ne pouvez pas signaler votre propre compte.").into());
            }
            let Some(reason) = body.get("reason").and_then(Value::as_str).filter(|r| REPORT_REASONS.contains(r)) else {
                return Err(HttpError::bad_request("Motif de signalement invalide.").into());
            };
            let details = match body.get("details") {
                None | Some(Value::Null) => None,
                Some(Value::String(s)) if s.is_empty() => None,
                other => Some(domain::clean_text(other, 500, "Précisions", false, true)?),
            };
            if !self.repo.content_exists(&target).await? {
                return Err(HttpError::new(404, "Ce contenu n’existe plus.").into());
            }
            self.repo.add_report(&Uuid::new_v4().to_string(), &auth.session.user.id, &target, reason, details.as_deref()).await?;
            return Ok(json_response(201, &json!({ "target": target }), &[]));
        }

        if p == "/api/admin/status" && method == Method::GET {
            let auth = self.authenticate(ctx).await?;
            return Ok(json_response(200, &json!({ "admin": self.is_admin(&auth) }), &[]));
        }

        if p == "/api/admin/reports" && method == Method::GET {
            let auth = self.authenticate(ctx).await?;
            self.require_admin(&auth)?;
            let reports: Vec<Value> = self
                .repo
                .open_reports(100)
                .await?
                .into_iter()
                .map(|row| {
                    let mut out = Map::new();
                    out.insert("kind".into(), row.target.split(':').next().unwrap_or("").into());
                    let mut ordered = Map::new();
                    ordered.insert("target".into(), row.target.clone().into());
                    ordered.extend(out);
                    ordered.insert("reports".into(), row.reports.into());
                    ordered.insert("reasons".into(), row.reasons.clone().into());
                    ordered.insert("firstAt".into(), js::iso(row.first_at).into());
                    ordered.insert("lastAt".into(), js::iso(row.last_at).into());
                    if let Some(details) = row.details.as_ref().filter(|d| !d.is_empty()) {
                        ordered.insert("details".into(), details.clone().into());
                    }
                    let preview = row.preview.as_ref().map_or(Value::Null, |preview| {
                        let mut out = Map::new();
                        out.insert("authorId".into(), opt_string(preview.user_id.as_ref()));
                        out.insert("authorName".into(), opt_string(preview.author_name.as_ref()));
                        if let Some(text) = preview.text.as_ref().filter(|t| !t.is_empty()) {
                            out.insert("text".into(), text.clone().into());
                        }
                        if let Some(photo) = preview.photo_file.as_ref().filter(|t| !t.is_empty()) {
                            out.insert("photoUrl".into(), format!("/uploads/{photo}").into());
                        }
                        Value::Object(out)
                    });
                    ordered.insert("preview".into(), preview);
                    Value::Object(ordered)
                })
                .collect();
            return Ok(json_response(200, &json!({ "reports": reports }), &[]));
        }

        if p == "/api/admin/reports" && method == Method::POST {
            let auth = self.authenticate(ctx).await?;
            self.require_csrf(ctx, &auth)?;
            self.require_admin(&auth)?;
            let body = self.read_json(ctx, 4_096).await?;
            let target = parse_report_target(body.get("target"))?;
            let action = body.get("action").and_then(Value::as_str).filter(|a| *a == "retirer" || *a == "garder");
            let Some(action) = action else { return Err(HttpError::bad_request("Décision invalide.").into()) };
            if action == "retirer" {
                if target.starts_with("user:") {
                    return Err(HttpError::bad_request("Un compte ne se retire pas depuis les signalements.").into());
                }
                if let Some(Some(photo_file)) = self.repo.remove_content(&target).await? {
                    let _ = self.remove_photo(&photo_file).await;
                }
            }
            let resolution = if action == "retirer" { "retire" } else { "conserve" };
            let reports = self.repo.resolve_reports(&target, resolution, &auth.session.user.id).await?;
            return Ok(json_response(200, &json!({ "target": target, "resolution": resolution, "reports": reports }), &[]));
        }

        if ["/api/social/reports", "/api/admin/status", "/api/admin/reports"].contains(&p) {
            return Err(HttpError::method_not_allowed("GET, POST, OPTIONS").into());
        }

        if ["/api/social/engagement", "/api/social/likes", "/api/social/comments", "/api/social/follows", "/api/social/profile", "/api/social/activity"]
            .contains(&p)
        {
            return Err(HttpError::method_not_allowed("GET, POST, DELETE, OPTIONS").into());
        }

        // Étape 4 de la refonte : routes nouvelles de la nouvelle application (le fil).
        if let Some(response) = self.route_v2(ctx, p, &method).await? {
            return Ok(response);
        }
        // Photos de profil partout : stories, commentaires et activité avec le profil des auteurs.
        if let Some(response) = self.route_auteurs(ctx, p, &method).await? {
            return Ok(response);
        }
        // Étape 5, lot 5 : profil, listes d'abonnés, recherche de comptes, blocage.
        if let Some(response) = self.route_profil(ctx, p, &method).await? {
            return Ok(response);
        }
        // Formulaire « Nous écrire » des pages légales.
        if let Some(response) = self.route_contact(ctx, p, &method).await? {
            return Ok(response);
        }
        if p.starts_with("/api/") {
            return Err(HttpError::new(404, "Route API introuvable.").into());
        }
        if p.starts_with("/uploads/") {
            if method != Method::GET && method != Method::HEAD {
                return Err(HttpError::method_not_allowed("GET, HEAD, OPTIONS").into());
            }
            return self.serve_upload(p, method == Method::HEAD).await;
        }
        if method != Method::GET && method != Method::HEAD {
            return Err(HttpError::method_not_allowed("GET, HEAD, OPTIONS").into());
        }
        self.serve_static(ctx, p, method == Method::HEAD).await
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const ID: &str = "0f8e2c4a-1b2c-4d3e-8f9a-0123456789ab";

    #[test]
    fn cibles_de_contenu() {
        let post = format!("post:{ID}");
        assert_eq!(parse_content_target(Some(&post)).unwrap(), (post.clone(), Some(ID.to_string())));
        assert_eq!(parse_content_target(Some("recipe:jp-001-tamagoyaki-nature")).unwrap(), ("recipe:jp-001-tamagoyaki-nature".into(), None));
        assert_eq!(parse_content_target(Some("recipe:fr-701-crème-brûlée")).unwrap().1, None);
        for invalid in ["post:../x", "post:0F8E2C4A-1B2C-4D3E-8F9A-0123456789AB", "recipe:xx-001", "recipe:jp-", "user:abc", "", "story:x"] {
            assert_eq!(parse_content_target(Some(invalid)).unwrap_err().message, "Publication invalide.", "{invalid}");
        }
        assert!(parse_content_target(None).is_err());
        let long = format!("recipe:jp-{}", "a".repeat(180));
        assert!(parse_content_target(Some(&long)).is_err());
    }

    #[test]
    fn cibles_d_abonnement() {
        assert_eq!(parse_follow_target(Some(&format!("user:{ID}"))).unwrap(), format!("user:{ID}"));
        assert_eq!(parse_follow_target(Some("country:JP")).unwrap(), "country:JP");
        assert_eq!(parse_follow_target(Some("country:NP")).unwrap(), "country:NP");
        for invalid in ["country:XX", "country:jp", "user:../x", "post:x", ""] {
            assert_eq!(parse_follow_target(Some(invalid)).unwrap_err().message, "Compte invalide.", "{invalid}");
        }
    }

    #[test]
    fn cibles_de_signalement() {
        for kind in ["post", "comment", "story", "user"] {
            let target = format!("{kind}:{ID}");
            assert_eq!(parse_report_target(Some(&json!(target))).unwrap(), target);
        }
        for invalid in [json!("recipe:jp-001-x"), json!("post:../x"), json!(5), json!(null)] {
            assert_eq!(parse_report_target(Some(&invalid)).unwrap_err().message, "Contenu à signaler invalide.");
        }
    }

    #[test]
    fn identifiants_convertis_comme_javascript() {
        let id = "40000000-0000-4000-8000-000000000004";
        assert_eq!(uuid_value(Some(&json!(id))), Some(Ok(id.to_string())));
        assert_eq!(uuid_value(Some(&json!([id]))), Some(Err(())));
        assert_eq!(uuid_value(None), None);
        assert_eq!(uuid_value(Some(&json!("x"))), None);
    }
}
