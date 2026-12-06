//! Import unique de l'ancien `social-state.json` au démarrage (`importLegacySocialFile`).

use crate::app::PHOTO_FILE_PATTERN;
use crate::domain::{self, STORY_TTL_MS};
use crate::js;
use crate::photos::{STORY_PHOTO_RATIO, inspect_photo_buffer};
use crate::repository::{LegacyAuthor, LegacyStory, Repository};
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::path::Path;
use std::sync::LazyLock;

static UUID_PATTERN: LazyLock<regex::Regex> =
    LazyLock::new(|| regex::Regex::new("^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$").unwrap());
static SHA256_PATTERN: LazyLock<regex::Regex> = LazyLock::new(|| regex::Regex::new("^[a-f0-9]{64}$").unwrap());

fn string_matching(value: Option<&Value>, pattern: &regex::Regex) -> Option<String> {
    value.and_then(Value::as_str).filter(|v| pattern.is_match(v)).map(str::to_string)
}

fn date(value: Option<&Value>) -> Result<i64, String> {
    js::date_from_value(value).ok_or_else(|| "RangeError: Invalid time value".to_string())
}

pub async fn import_legacy_social_file(repo: &Repository, state_path: &Path, uploads_dir: &Path, photo_limit: usize) -> Result<bool, String> {
    let bytes = match tokio::fs::read(state_path).await {
        Ok(bytes) => bytes,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(false),
        Err(error) => return Err(error.to_string()),
    };
    if bytes.len() > 64 * 1024 * 1024 {
        return Err("L’ancien état social dépasse 64 Mio.".into());
    }
    let state: Value = serde_json::from_str(&String::from_utf8_lossy(&bytes)).map_err(|_| "L’ancien état social est corrompu.".to_string())?;
    let (Some(Value::Array(authors)), Some(Value::Array(stories))) = (state.get("authors"), state.get("stories")) else {
        return Err("L’ancien état social est invalide.".into());
    };
    if js::as_number(state.get("version")) != Some(1.0) {
        return Err("L’ancien état social est invalide.".into());
    }
    let mut legacy_authors = Vec::new();
    for author in authors {
        let (Some(id), Some(profile_key), Some(secret_hash)) = (
            string_matching(author.get("id"), &UUID_PATTERN),
            string_matching(author.get("profileKey"), &SHA256_PATTERN),
            string_matching(author.get("secretHash"), &SHA256_PATTERN),
        ) else {
            return Err("Un ancien auteur social est invalide.".into());
        };
        legacy_authors.push(LegacyAuthor {
            id,
            profile_key,
            secret_hash,
            display_name: domain::clean_text(author.get("displayName"), 60, "Ancien auteur", true, false).map_err(|e| e.message)?,
            created_at: date(author.get("createdAt"))?,
            updated_at: date(author.get("updatedAt"))?,
        });
    }
    let author_ids: Vec<&str> = legacy_authors.iter().map(|a| a.id.as_str()).collect();
    let mut legacy_stories = Vec::new();
    for story in stories {
        let id = string_matching(story.get("id"), &UUID_PATTERN);
        let author_id = story.get("authorId").and_then(Value::as_str).filter(|a| author_ids.contains(a));
        let photo_file = string_matching(story.get("photoFile"), &PHOTO_FILE_PATTERN);
        let (Some(id), Some(author_id), Some(photo_file)) = (id, author_id, photo_file) else {
            return Err("Une ancienne story est invalide.".into());
        };
        if !photo_file.starts_with(&format!("{id}.")) {
            return Err("Une ancienne story est invalide.".into());
        }
        let created_at = date(story.get("createdAt"))?;
        let expires = js::date_parse(&js::to_js_string(story.get("expiresAt"))).ok_or("RangeError: Invalid time value")?;
        let expires_at = expires.min(created_at + STORY_TTL_MS);
        if expires_at <= js::now_ms() {
            continue;
        }
        let Ok(photo) = tokio::fs::read(uploads_dir.join(&photo_file)).await else { continue };
        if photo.is_empty() || photo.len() > photo_limit {
            continue;
        }
        let Some(content_type) = inspect_photo_buffer(&photo_file, &photo, &[STORY_PHOTO_RATIO]) else { continue };
        let recipe_id = domain::clean_text(story.get("recipeId"), 180, "Ancienne recette", false, false).map_err(|e| e.message)?;
        let recipe_country = if recipe_id.is_empty() {
            String::new()
        } else {
            domain::clean_text(story.get("recipeCountry"), 2, "Ancien pays", false, false).map_err(|e| e.message)?.to_uppercase()
        };
        if !recipe_id.is_empty() && (!domain::is_recipe_id(&recipe_id) || !domain::is_country(&recipe_country)) {
            return Err("Une ancienne référence de recette est invalide.".into());
        }
        legacy_stories.push(LegacyStory {
            id,
            author_id: author_id.to_string(),
            author_name: domain::clean_text(story.get("authorName"), 60, "Ancien auteur", true, false).map_err(|e| e.message)?,
            photo_bytes: photo.len() as i32,
            content_type: content_type.to_string(),
            caption: domain::clean_text(story.get("caption"), 280, "Ancienne légende", false, true).map_err(|e| e.message)?,
            recipe_title: if recipe_id.is_empty() {
                String::new()
            } else {
                domain::clean_text(story.get("recipeTitle"), 240, "Ancien titre", true, false).map_err(|e| e.message)?
            },
            shared_note: if recipe_id.is_empty() {
                String::new()
            } else {
                domain::clean_text(story.get("sharedNote"), 5_000, "Ancienne note", false, true).map_err(|e| e.message)?
            },
            recipe_id,
            recipe_country,
            photo_file,
            created_at,
            expires_at,
        });
    }
    let digest = Sha256::digest(&bytes);
    let source: String = digest.iter().map(|b| format!("{b:02x}")).collect();
    repo.import_legacy_social(&source, &legacy_authors, &legacy_stories).await.map_err(|e| format!("{e:?}"))
}
