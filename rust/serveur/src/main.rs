//! Cuisine Commune — serveur Rust (étape 3 de la refonte), port à l'identique de
//! l’ancien `server/index.mjs` + `server/app-server.mjs` (première version, retirée ; voir l’historique Git).

mod app;
mod domain;
mod error;
mod js;
mod legacy;
mod limits;
mod photos;
mod repository;
mod statics;
mod supabase;

use app::{App, Config, Ctx, error_response, json_response};
use axum::Router;
use axum::body::Body;
use axum::extract::{ConnectInfo, Request, State};
use axum::http::{HeaderName, HeaderValue, Method, Response};
use error::AppError;
use hyper_util::rt::{TokioExecutor, TokioIo, TokioTimer};
use hyper_util::service::TowerToHyperService;
use repository::Repository;
use serde_json::json;
use std::net::SocketAddr;
use std::os::unix::fs::DirBuilderExt;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tower::ServiceExt;

/// Racine du dépôt (le binaire n'a pas d'emplacement de script : celle de la compilation).
const PROJECT_DIRECTORY: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../..");

fn fail(message: impl std::fmt::Display) -> ! {
    eprintln!("Error: {message}");
    std::process::exit(1);
}

fn env(name: &str) -> Option<String> {
    std::env::var(name).ok()
}

fn positive_integer(name: &str, fallback: u64) -> u64 {
    let Some(raw) = env(name).filter(|raw| !raw.is_empty()) else { return fallback };
    let value = js::number_from_string(&raw);
    if !value.is_finite() || value.fract() != 0.0 || value.abs() > 9_007_199_254_740_991.0 || value <= 0.0 {
        fail(format!("{name} doit être un entier strictement positif."));
    }
    value as u64
}

/// `path.resolve(value)` : chemin absolu normalisé.
fn absolute(value: &str) -> String {
    let base = std::env::current_dir().map(|p| p.to_string_lossy().to_string()).unwrap_or_else(|_| "/".into());
    js::resolve(&base, value)
}

fn validate_origins(origins: &[String]) -> Result<(), String> {
    if origins.is_empty() {
        return Err("allowedOrigins doit contenir au moins une origine.".into());
    }
    for candidate in origins {
        let valid = url::Url::parse(candidate).is_ok_and(|parsed| {
            ["http", "https"].contains(&parsed.scheme())
                && parsed.username().is_empty()
                && parsed.password().is_none()
                && parsed.path() == "/"
                && parsed.query().is_none_or(str::is_empty)
                && parsed.fragment().is_none_or(str::is_empty)
                && parsed.origin().ascii_serialization() == *candidate
        });
        if !valid {
            return Err(format!("Origine invalide : {candidate}"));
        }
    }
    Ok(())
}

fn finish(mut response: Response<Body>, base: Vec<(&'static str, String)>) -> Response<Body> {
    for (name, value) in base {
        let name = HeaderName::from_static(name);
        if !response.headers().contains_key(&name) {
            if let Ok(value) = HeaderValue::from_str(&value) {
                response.headers_mut().insert(name, value);
            }
        }
    }
    response
}

async fn handle(State(app): State<Arc<App>>, ConnectInfo(remote): ConnectInfo<SocketAddr>, request: Request) -> Response<Body> {
    let started = Instant::now();
    let (parts, body) = request.into_parts();
    let base = match app.base_headers(&parts.headers) {
        Ok(base) => base,
        Err(base) => return finish(json_response(403, &json!({ "error": "Origine non autorisée." }), &[]), base),
    };
    if parts.method == Method::OPTIONS {
        return finish(app::empty_response(204, &[]), base);
    }
    let url = url::Url::parse("http://127.0.0.1/").and_then(|root| root.join(&parts.uri.to_string()));
    let Ok(url) = url else {
        return finish(error_response(AppError::Internal(format!("URL invalide : {}", parts.uri))), base);
    };
    let mut ctx = Ctx {
        method: parts.method.clone(),
        path: url.path().to_string(),
        query: url.query_pairs().map(|(k, v)| (k.to_string(), v.to_string())).collect(),
        headers: parts.headers,
        remote: remote.ip().to_string(),
        body: std::sync::Mutex::new(Some(body)),
        started,
    };
    match app.route(&mut ctx).await {
        Ok(response) => finish(response, base),
        Err(AppError::RequestTimeout) => error_response(AppError::RequestTimeout),
        Err(error) => finish(error_response(error), base),
    }
}

async fn shutdown_signal() {
    let mut terminate = tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate()).expect("SIGTERM");
    tokio::select! {
        _ = tokio::signal::ctrl_c() => {}
        _ = terminate.recv() => {}
    }
}

/// `cuisine-serveur --sante` : contrôle de santé du conteneur (pas de Node ni de curl dans
/// l'image). Interroge `/api/health` sur le port local et sort en 0 si la réponse est 200.
fn controle_de_sante() -> i32 {
    use std::io::{Read, Write};
    let port = std::env::var("CUISINE_COMMUNE_PORT").ok().and_then(|p| p.parse::<u16>().ok()).unwrap_or(8787);
    let Ok(mut flux) = std::net::TcpStream::connect_timeout(&std::net::SocketAddr::from(([127, 0, 0, 1], port)), std::time::Duration::from_secs(3)) else { return 1 };
    let _ = flux.set_read_timeout(Some(std::time::Duration::from_secs(4)));
    if flux.write_all(b"GET /api/health HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n").is_err() {
        return 1;
    }
    let mut debut = [0u8; 12];
    match flux.read_exact(&mut debut) {
        Ok(()) if debut.starts_with(b"HTTP/1.1 200") || debut.starts_with(b"HTTP/1.0 200") => 0,
        _ => 1,
    }
}

fn main() {
    if std::env::args().nth(1).as_deref() == Some("--sante") {
        std::process::exit(controle_de_sante());
    }
    lancer();
}

#[tokio::main]
async fn lancer() {
    #[allow(deprecated)]
    let _ = rustls::crypto::ring::default_provider().install_default();

    let port = positive_integer("CUISINE_COMMUNE_PORT", 8787);
    if port > 65_535 {
        fail("CUISINE_COMMUNE_PORT doit être inférieur ou égal à 65535.");
    }
    let host = env("CUISINE_COMMUNE_HOST").unwrap_or_else(|| "127.0.0.1".into());
    if js::trim(&host).is_empty() || host.contains(['\r', '\n', '\0']) {
        fail("CUISINE_COMMUNE_HOST est invalide.");
    }
    let trust_proxy_value = env("CUISINE_COMMUNE_TRUST_PROXY").unwrap_or_else(|| "false".into()).to_lowercase();
    if !["true", "false", "1", "0"].contains(&trust_proxy_value.as_str()) {
        fail("CUISINE_COMMUNE_TRUST_PROXY est invalide.");
    }
    let Some(database_url_file) = env("DATABASE_URL_FILE").filter(|v| !v.is_empty()) else {
        fail("DATABASE_URL_FILE est obligatoire.");
    };
    let connection_string = std::fs::read_to_string(&database_url_file).unwrap_or_else(|error| fail(error));
    let connection_string = js::trim(&connection_string).to_string();
    if connection_string.is_empty() || connection_string.contains(['\r', '\n', '\0']) {
        fail("DATABASE_URL_FILE est vide ou invalide.");
    }

    // Comptes Supabase du serveur : URL interne de GoTrue + clé service_role (fichier secret).
    let mut supabase_auth = None;
    if let Some(url) = env("SUPABASE_AUTH_URL").filter(|v| !v.is_empty()) {
        let Some(key_file) = env("SUPABASE_SERVICE_KEY_FILE").filter(|v| !v.is_empty()) else {
            fail("SUPABASE_SERVICE_KEY_FILE est obligatoire avec SUPABASE_AUTH_URL.");
        };
        let key = std::fs::read_to_string(&key_file).unwrap_or_else(|error| fail(error));
        let key = js::trim(&key).to_string();
        if key.is_empty() || key.contains(['\r', '\n', '\0']) {
            fail("SUPABASE_SERVICE_KEY_FILE est vide ou invalide.");
        }
        supabase_auth = Some(supabase::SupabaseAuth::new(&url, &key));
    }

    let repo = Repository::connect(&connection_string).await.unwrap_or_else(|error| fail(repository::summarize_error(&error)));

    let allowed_origins: Vec<String> = env("CUISINE_COMMUNE_ALLOWED_ORIGINS")
        .unwrap_or_else(|| "http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:4173,http://localhost:4173".into())
        .split(',')
        .map(|v| js::trim(v).to_string())
        .filter(|v| !v.is_empty())
        .collect();

    let data_dir = absolute(&env("CUISINE_COMMUNE_DATA_DIR").unwrap_or_else(|| format!("{PROJECT_DIRECTORY}/server/data")));
    // Seul ajout : le dossier statique est réglable (Node le déduit de l'emplacement du script).
    let dist_dir = absolute(&env("CUISINE_COMMUNE_DIST_DIR").filter(|v| !v.is_empty()).unwrap_or_else(|| format!("{PROJECT_DIRECTORY}/dist")));
    let images_dir = env("CUISINE_COMMUNE_IMAGES_DIR").filter(|v| !v.is_empty()).map(|v| absolute(&v));
    let auth_rate_limit = positive_integer("CUISINE_COMMUNE_AUTH_RATE_LIMIT", 60);
    let auth_address_rate_limit = positive_integer("CUISINE_COMMUNE_AUTH_ADDRESS_RATE_LIMIT", 120);
    let admin_emails: Vec<String> = env("CUISINE_COMMUNE_ADMIN_EMAILS")
        .unwrap_or_default()
        .split(',')
        .map(|e| js::trim(e).to_string())
        .filter(|e| !e.is_empty())
        .collect();
    let auth_global_rate_limit = positive_integer("CUISINE_COMMUNE_AUTH_GLOBAL_RATE_LIMIT", 3_000);
    let auth_concurrency = positive_integer("CUISINE_COMMUNE_AUTH_CONCURRENCY", 4);
    let max_sessions_per_user = positive_integer("CUISINE_COMMUNE_MAX_SESSIONS_PER_USER", 10);
    let publish_rate_limit = positive_integer("CUISINE_COMMUNE_PUBLISH_RATE_LIMIT", 30);
    let story_read_rate_limit = positive_integer("CUISINE_COMMUNE_STORY_READ_RATE_LIMIT", 10_000);
    // Publications : permanentes, comme Instagram (décision de Louis du 7 décembre 2026). Seule
    // la place totale des photos sur le serveur est bornée, réglable selon le disque (en Mo).
    let post_disk_limit_mb = positive_integer("CUISINE_COMMUNE_POST_DISK_LIMIT_MB", 4 * 1024);

    if let Err(message) = validate_origins(&allowed_origins) {
        fail(format!("TypeError: {message}"));
    }
    if data_dir == dist_dir || data_dir.starts_with(&format!("{dist_dir}/")) {
        fail("TypeError: dataDir doit être hors de distDir.");
    }
    let uploads_dir = PathBuf::from(&data_dir).join("uploads");
    std::fs::DirBuilder::new().recursive(true).mode(0o700).create(&uploads_dir).unwrap_or_else(|error| fail(error));
    let upload_stats = std::fs::symlink_metadata(&uploads_dir).unwrap_or_else(|error| fail(error));
    if !upload_stats.is_dir() || upload_stats.file_type().is_symlink() {
        fail("TypeError: Le dossier uploads est invalide.");
    }
    if let Err(message) =
        legacy::import_legacy_social_file(&repo, &PathBuf::from(&data_dir).join("social-state.json"), &uploads_dir, app::DEFAULT_PHOTO_LIMIT).await
    {
        fail(message);
    }

    let cfg = Config {
        allowed_origins,
        trust_proxy: ["true", "1"].contains(&trust_proxy_value.as_str()),
        data_dir: PathBuf::from(&data_dir),
        uploads_dir,
        dist_dir,
        images_dir,
        session_ttl_ms: domain::SESSION_TTL_MS,
        story_ttl_ms: domain::STORY_TTL_MS,
        json_limit_bytes: app::DEFAULT_JSON_LIMIT,
        photo_limit_bytes: app::DEFAULT_PHOTO_LIMIT,
        disk_limit_bytes: 512 * 1024 * 1024,
        max_stories: 5_000,
        max_stories_per_author: 30,
        max_stories_returned: 1_000,
        post_disk_limit_bytes: i64::try_from(post_disk_limit_mb.saturating_mul(1024 * 1024)).unwrap_or(i64::MAX),
        max_posts_per_author: 10_000,
        max_comments_per_target: 5_000,
        max_following: 5_000,
        interaction_rate_limit: 1_200,
        auth_rate_limit,
        auth_address_rate_limit,
        auth_global_rate_limit,
        auth_concurrency: auth_concurrency as usize,
        max_sessions_per_user: max_sessions_per_user as i64,
        publish_rate_limit,
        story_read_rate_limit,
        cleanup_interval_ms: 60_000,
        request_timeout_ms: 20_000,
        admin_emails,
    };
    let _ = &cfg.data_dir;
    let cleanup_interval = Duration::from_millis(cfg.cleanup_interval_ms);
    let app = Arc::new(App::new(cfg, repo, supabase_auth).await);

    let listener = tokio::net::TcpListener::bind((host.as_str(), port as u16)).await.unwrap_or_else(|error| fail(error));
    let address = listener.local_addr().unwrap_or_else(|error| fail(error));
    let displayed_host = match address.ip() {
        std::net::IpAddr::V6(ip) => ip.to_string(),
        ip => ip.to_string(),
    };
    println!("Cuisine Commune écoute sur http://{displayed_host}:{}", address.port());

    // Nettoyage périodique (stories expirées, sessions, limites), sans chevauchement.
    let cleaner = {
        let app = app.clone();
        tokio::spawn(async move {
            let mut interval = tokio::time::interval_at(tokio::time::Instant::now() + cleanup_interval, cleanup_interval);
            loop {
                interval.tick().await;
                if let Err(error) = app.prune().await {
                    eprintln!("Nettoyage impossible {error:?}");
                }
            }
        })
    };

    let router = Router::new()
        .fallback(handle)
        .layer(tower_http::catch_panic::CatchPanicLayer::custom(|_| {
            json_response(500, &json!({ "error": "Erreur interne du serveur." }), &[])
        }))
        .with_state(app.clone());
    let graceful = hyper_util::server::graceful::GracefulShutdown::new();
    let shutdown = shutdown_signal();
    tokio::pin!(shutdown);
    loop {
        tokio::select! {
            accepted = listener.accept() => {
                let Ok((stream, remote)) = accepted else { continue };
                let _ = stream.set_nodelay(true);
                let router = router.clone();
                let service = TowerToHyperService::new(tower::service_fn(move |mut request: hyper::Request<hyper::body::Incoming>| {
                    request.extensions_mut().insert(ConnectInfo(remote));
                    router.clone().oneshot(request.map(Body::new))
                }));
                let connection = hyper::server::conn::http1::Builder::new()
                    .timer(TokioTimer::new())
                    .header_read_timeout(Duration::from_millis(10_000))
                    .keep_alive(true)
                    .serve_connection(TokioIo::new(stream), service);
                let watched = graceful.watch(connection);
                tokio::spawn(async move { let _ = watched.await; });
            }
            _ = &mut shutdown => break,
        }
    }
    drop(listener);
    cleaner.abort();
    let _ = TokioExecutor::new();
    let _ = tokio::time::timeout(Duration::from_secs(30), graceful.shutdown()).await;
    app.repo.close().await;
    std::process::exit(0);
}
