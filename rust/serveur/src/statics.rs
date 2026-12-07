//! Service des photos (`/uploads/…`) et des fichiers statiques (`dist/`, dossier d'images
//! séparé facultatif, repli sur `index.html`) : port de `serveUpload` et `serveStatic`.

use crate::app::{App, Ctx, PHOTO_FILE_PATTERN, PROFILE_PHOTO_RATIO, header};
use crate::error::{AppResult, HttpError};
use crate::js;
use crate::photos::{POST_PHOTO_RATIO, STORY_PHOTO_RATIO, inspect_photo_buffer};
use axum::body::Body;
use axum::http::{HeaderValue, Response, StatusCode};
use std::sync::LazyLock;

static RECIPE_ASSET: LazyLock<regex::Regex> = LazyLock::new(|| regex::Regex::new("^recipe-(?:images|illustrations)/").unwrap());
static HASHED_ASSET: LazyLock<regex::Regex> = LazyLock::new(|| regex::Regex::new(r"-[A-Za-z0-9_-]{8,}\.(?:js|css)$").unwrap());
static RECIPE_IMAGE: LazyLock<regex::Regex> =
    LazyLock::new(|| regex::Regex::new(r"^recipe-images/(?:160|480|960)/[a-f0-9]{40}-c4x3-v[0-9]+\.webp$").unwrap());

fn content_type(extension: &str) -> &'static str {
    match extension {
        ".css" => "text/css; charset=utf-8",
        ".html" => "text/html; charset=utf-8",
        ".js" | ".mjs" => "text/javascript; charset=utf-8",
        ".json" => "application/json; charset=utf-8",
        ".png" => "image/png",
        ".svg" => "image/svg+xml",
        ".webp" => "image/webp",
        ".woff2" => "font/woff2",
        ".webmanifest" => "application/manifest+json",
        ".wasm" => "application/wasm",
        _ => "application/octet-stream",
    }
}

/// `inspectFile` : fichier ordinaire, pas un lien symbolique, réellement sous la racine.
async fn inspect_file(candidate: &str, base_dir: &str) -> Option<(u64, String)> {
    let details = tokio::fs::symlink_metadata(candidate).await.ok()?;
    let root = tokio::fs::canonicalize(base_dir).await.ok()?;
    let canonical = tokio::fs::canonicalize(candidate).await.ok()?;
    let root = root.to_str()?.to_string();
    let canonical = canonical.to_str()?.to_string();
    if !details.is_file() || details.file_type().is_symlink() || (canonical != root && !canonical.starts_with(&format!("{root}/"))) {
        return None;
    }
    Some((details.len(), canonical))
}

impl App {
    pub async fn serve_upload(&self, pathname: &str, head_only: bool) -> AppResult<Response<Body>> {
        let not_found = || HttpError::new(404, "Photo introuvable.");
        let file_name = &pathname["/uploads/".len()..];
        if !PHOTO_FILE_PATTERN.is_match(file_name) {
            return Err(not_found().into());
        }
        let owned = self.repo.active_story_for_photo(file_name, js::now_ms()).await?
            || self.repo.post_for_photo(file_name).await?
            || self.repo.photo_de_profil(file_name).await?;
        if !owned {
            return Err(not_found().into());
        }
        let path = self.cfg.uploads_dir.join(file_name);
        let bytes = match tokio::fs::metadata(&path).await {
            Ok(details) if details.is_file() && details.len() > 0 && details.len() <= self.cfg.photo_limit_bytes as u64 => {
                tokio::fs::read(&path).await.map_err(|_| not_found())?
            }
            _ => return Err(not_found().into()),
        };
        let Some(content_type) = inspect_photo_buffer(file_name, &bytes, &[STORY_PHOTO_RATIO, POST_PHOTO_RATIO, PROFILE_PHOTO_RATIO]) else {
            return Err(not_found().into());
        };
        let length = bytes.len();
        let mut response = Response::new(if head_only { Body::empty() } else { Body::from(bytes) });
        let headers = response.headers_mut();
        headers.insert("cache-control", HeaderValue::from_static("no-store"));
        headers.insert("cross-origin-resource-policy", HeaderValue::from_static("cross-origin"));
        headers.insert("content-type", HeaderValue::from_static(content_type));
        headers.insert("content-length", HeaderValue::from(length));
        Ok(response)
    }

    pub async fn serve_static(&self, ctx: &Ctx, pathname: &str, head_only: bool) -> AppResult<Response<Body>> {
        let mut requested = if pathname == "/" {
            "index.html".to_string()
        } else {
            let decoded = js::decode_uri_component(pathname).ok_or_else(|| HttpError::bad_request("Chemin invalide."))?;
            decoded.trim_start_matches('/').to_string()
        };
        if requested.is_empty() || requested.contains('\0') {
            return Err(HttpError::bad_request("Chemin invalide.").into());
        }
        if self.cfg.images_dir.is_some() {
            requested = js::posix_normalize(&requested);
        }
        if requested.starts_with("../") || requested == ".." {
            return Err(HttpError::new(404, "Fichier introuvable.").into());
        }
        let base_dir = match &self.cfg.images_dir {
            Some(images) if RECIPE_ASSET.is_match(&requested) => images.clone(),
            _ => self.cfg.dist_dir.clone(),
        };
        let file_path = js::resolve(&base_dir, &requested);
        if file_path != base_dir && !file_path.starts_with(&format!("{base_dir}/")) {
            return Err(HttpError::new(404, "Fichier introuvable.").into());
        }
        let inspected = match inspect_file(&file_path, &base_dir).await {
            Some(found) => found,
            None => {
                let accept = header(&ctx.headers, "accept").unwrap_or_default();
                let accepts_html = accept.split(',').any(|part| js::trim(part).split(';').next().unwrap_or("").to_lowercase() == "text/html");
                // Refonte, lot 5 : `/u/<nom d'utilisateur>` (« marie.cuisine », « cuisine.japon ») est une
                // page de l'application malgré le point, pas un fichier.
                let profil = requested.starts_with("u/") && requested.matches('/').count() <= 2;
                if (!js::extname(&requested).is_empty() && !profil) || !accepts_html {
                    return Err(HttpError::new(404, "Fichier introuvable.").into());
                }
                let index = format!("{}/index.html", self.cfg.dist_dir.trim_end_matches('/'));
                inspect_file(&index, &base_dir).await.ok_or_else(|| HttpError::new(404, "Application non construite."))?
            }
        };
        let (size, canonical) = inspected;
        let immutable = HASHED_ASSET.is_match(&canonical) || RECIPE_IMAGE.is_match(&requested);
        let body = if head_only {
            Body::empty()
        } else {
            let file = tokio::fs::File::open(&canonical).await?;
            Body::from_stream(tokio_util::io::ReaderStream::new(file))
        };
        let mut response = Response::new(body);
        *response.status_mut() = StatusCode::OK;
        let headers = response.headers_mut();
        headers.insert(
            "cache-control",
            HeaderValue::from_static(if immutable { "public, max-age=31536000, immutable" } else { "no-cache" }),
        );
        headers.insert("content-type", HeaderValue::from_static(content_type(&js::extname(&canonical))));
        headers.insert("content-length", HeaderValue::from(size));
        Ok(response)
    }
}
