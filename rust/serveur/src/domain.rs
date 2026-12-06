//! Port de `server/domain.mjs` : validation, mots de passe, snapshot synchronisé, cookies.

use crate::error::HttpError;
use crate::js;
use base64::Engine;
use base64::engine::{GeneralPurpose, GeneralPurposeConfig, general_purpose};
use serde_json::{Map, Value, json};
use sha2::Sha256;
use std::collections::HashSet;
use std::sync::LazyLock;

pub const PASSWORD_ITERATIONS: u32 = 600_000;
pub const SESSION_COOKIE: &str = "__Host-cuisine_session";
pub const SESSION_TTL_MS: i64 = 30 * 24 * 60 * 60 * 1_000;
pub const STORY_TTL_MS: i64 = 24 * 60 * 60 * 1_000;
pub const MAX_SNAPSHOT_BYTES: usize = 3 * 1024 * 1024;

pub const COUNTRIES: [&str; 29] = [
    "JP", "TH", "CN", "KR", "DZ", "IT", "IN", "BR", "RU", "IL", "FR", "CH", "DE", "GR", "PT", "SE", "NO", "BE", "ES",
    "UA", "GB", "MA", "US", "CA", "AU", "VN", "MX", "BO", "NP",
];
const BUDGETS: [&str; 4] = ["Tous", "Petit", "Moyen", "Généreux"];
const DIETS: [&str; 4] = ["Tous", "Végétarien", "Végétalien", "Pescétarien"];
const VARIETIES: [&str; 3] = ["Douce", "Équilibrée", "Maximale"];
const MAX_TIMES: [f64; 5] = [20.0, 30.0, 45.0, 60.0, 90.0];

pub fn is_country(value: &str) -> bool {
    COUNTRIES.contains(&value)
}

fn country_of(value: Option<&Value>) -> Option<&str> {
    value.and_then(Value::as_str).filter(|c| is_country(c))
}

const CODES: &str = "jp|th|cn|kr|dz|it|in|br|ru|il|fr|ch|de|gr|pt|se|no|be|es|ua|gb|ma|us|ca|au|vn|mx|bo|np";

pub static RECIPE_ID: LazyLock<regex::Regex> = LazyLock::new(|| {
    regex::Regex::new(&format!(r"^(?:{CODES})-[\p{{Ll}}0-9]+(?:-[\p{{Ll}}0-9]+)*$")).unwrap()
});
static WEEK_KEY: LazyLock<regex::Regex> =
    LazyLock::new(|| regex::Regex::new(r"^[0-9]{4}-W(?:0[1-9]|[1-4][0-9]|5[0-3])$").unwrap());
static SLOT_KEY: LazyLock<regex::Regex> = LazyLock::new(|| {
    regex::Regex::new(&format!(
        r"^[0-9]{{4}}-[0-9]{{2}}-[0-9]{{2}}:(?:breakfast|lunch|snack(?::[1-3])?|dinner|dessert(?::[1-3])?)(?::imported:(?:{})(?::[0-9]+)?)?$",
        COUNTRIES.join("|")
    ))
    .unwrap()
});
static EMAIL: LazyLock<regex::Regex> = LazyLock::new(|| {
    let not_space_or_at = r"[^@\t\n\x0B\f\r \u{a0}\u{1680}\u{2000}-\u{200a}\u{2028}\u{2029}\u{202f}\u{205f}\u{3000}\u{feff}]";
    regex::Regex::new(&format!(r"^{0}+@{0}+\.{0}+$", not_space_or_at)).unwrap()
});

pub fn is_recipe_id(value: &str) -> bool {
    RECIPE_ID.is_match(value)
}

fn has_forbidden_control(s: &str) -> bool {
    s.chars().any(|c| matches!(c as u32, 0x00..=0x08 | 0x0b | 0x0c | 0x0e..=0x1f | 0x7f))
}

/// `cleanText(value, max, field, { required, multiline })`.
pub fn clean_text(value: Option<&Value>, max: usize, field: &str, required: bool, multiline: bool) -> Result<String, HttpError> {
    let value = match value {
        None | Some(Value::Null) => {
            if required {
                return Err(HttpError::bad_request(format!("{field} est requis.")));
            }
            return Ok(String::new());
        }
        Some(Value::String(s)) => s,
        Some(_) => return Err(HttpError::bad_request(format!("{field} est invalide."))),
    };
    let replaced = if multiline {
        value.replace("\r\n", "\n").replace('\r', "\n")
    } else {
        let mut out = String::with_capacity(value.len());
        let mut in_run = false;
        for c in value.chars() {
            if matches!(c, '\r' | '\n' | '\u{2028}' | '\u{2029}') {
                if !in_run {
                    out.push(' ');
                }
                in_run = true;
            } else {
                in_run = false;
                out.push(c);
            }
        }
        out
    };
    let normalized = js::trim(&replaced).to_string();
    if has_forbidden_control(&normalized) || js::len16(&normalized) > max {
        return Err(HttpError::bad_request(format!("{field} est invalide.")));
    }
    if required && normalized.is_empty() {
        return Err(HttpError::bad_request(format!("{field} est requis.")));
    }
    Ok(normalized)
}

pub fn normalize_email(value: Option<&Value>) -> Result<String, HttpError> {
    let email = clean_text(value, 254, "Adresse e-mail", true, false)?.to_lowercase();
    if !EMAIL.is_match(&email) {
        return Err(HttpError::bad_request("Cette adresse e-mail semble incomplète."));
    }
    Ok(email)
}

pub fn validate_password(value: Option<&Value>) -> Result<String, HttpError> {
    match value {
        Some(Value::String(s)) if (8..=1_024).contains(&js::len16(s)) && !s.contains('\0') => Ok(s.clone()),
        _ => Err(HttpError::bad_request("Le mot de passe doit contenir entre 8 et 1 024 caractères.")),
    }
}

/// Décodeur base64url tolérant comme `Buffer.from(…, 'base64url')` (bits de fin ignorés).
const LENIENT_BASE64URL: GeneralPurpose = GeneralPurpose::new(
    &base64::alphabet::URL_SAFE,
    GeneralPurposeConfig::new()
        .with_encode_padding(false)
        .with_decode_allow_trailing_bits(true)
        .with_decode_padding_mode(base64::engine::DecodePaddingMode::Indifferent),
);

pub fn base64url(bytes: &[u8]) -> String {
    general_purpose::URL_SAFE_NO_PAD.encode(bytes)
}

pub fn random_bytes<const N: usize>() -> [u8; N] {
    let mut bytes = [0u8; N];
    getrandom::fill(&mut bytes).expect("générateur aléatoire indisponible");
    bytes
}

fn pbkdf2_sha256(password: &[u8], salt: &[u8], iterations: u32, length: usize) -> Vec<u8> {
    let mut out = vec![0u8; length];
    pbkdf2::pbkdf2_hmac::<Sha256>(password, salt, iterations, &mut out);
    out
}

/// `hashPassword` (synchrone : à exécuter hors du fil asynchrone).
pub fn hash_password(password: &str) -> String {
    let salt = random_bytes::<16>();
    let digest = pbkdf2_sha256(password.as_bytes(), &salt, PASSWORD_ITERATIONS, 32);
    format!("pbkdf2-sha256${PASSWORD_ITERATIONS}${}${}", base64url(&salt), base64url(&digest))
}

static SALT_PATTERN: LazyLock<regex::Regex> = LazyLock::new(|| regex::Regex::new("^[A-Za-z0-9_-]{22}$").unwrap());
static DIGEST_PATTERN: LazyLock<regex::Regex> = LazyLock::new(|| regex::Regex::new("^[A-Za-z0-9_-]{43}$").unwrap());

/// `verifyPassword` (synchrone).
pub fn verify_password(password: &str, encoded: &str) -> bool {
    let parts: Vec<&str> = encoded.split('$').collect();
    if parts.len() != 4 || parts[0] != "pbkdf2-sha256" || js::number_from_string(parts[1]) != f64::from(PASSWORD_ITERATIONS)
        || !SALT_PATTERN.is_match(parts[2]) || !DIGEST_PATTERN.is_match(parts[3])
    {
        return false;
    }
    let (Ok(salt), Ok(expected)) = (LENIENT_BASE64URL.decode(parts[2]), LENIENT_BASE64URL.decode(parts[3])) else {
        return false;
    };
    let actual = pbkdf2_sha256(password.as_bytes(), &salt, PASSWORD_ITERATIONS, expected.len());
    actual.len() == expected.len() && constant_time_eq(&actual, &expected)
}

pub fn constant_time_eq(left: &[u8], right: &[u8]) -> bool {
    if left.len() != right.len() {
        return false;
    }
    left.iter().zip(right).fold(0u8, |acc, (a, b)| acc | (a ^ b)) == 0
}

/// Utilisateur tel que vu par le domaine (`rowUser`).
#[derive(Clone, Debug)]
pub struct User {
    pub id: String,
    pub email: String,
    pub name: String,
    pub password_hash: Option<String>,
    pub supabase_user_id: Option<String>,
    pub created_at: i64,
}

fn default_preferences() -> Value {
    json!({
        "householdSize": 2,
        "snacksPerDay": 1,
        "dessertsPerDay": 1,
        "maxMinutes": 45,
        "budget": "Tous",
        "diet": "Tous",
        "excludedAllergens": [],
        "excludedIngredients": [],
        "variety": "Équilibrée",
    })
}

pub fn default_snapshot(user: &User) -> Map<String, Value> {
    let mut counts = Map::new();
    for country in COUNTRIES {
        counts.insert(country.into(), json!({ "snacksPerDay": 1, "dessertsPerDay": 1 }));
    }
    let mut snapshot = Map::new();
    snapshot.insert("id".into(), user.id.clone().into());
    snapshot.insert("name".into(), user.name.clone().into());
    snapshot.insert("email".into(), user.email.clone().into());
    snapshot.insert("createdAt".into(), js::iso(user.created_at).into());
    snapshot.insert("activeCountry".into(), "JP".into());
    snapshot.insert("preferences".into(), default_preferences());
    snapshot.insert("mealCountsByCountry".into(), Value::Object(counts));
    snapshot.insert("favorites".into(), json!([]));
    snapshot.insert("plans".into(), json!({}));
    snapshot.insert("recentlyViewed".into(), json!([]));
    snapshot.insert("shoppingChecks".into(), json!({}));
    snapshot.insert("recipeNotes".into(), json!({}));
    snapshot
}

fn record<'a>(value: Option<&'a Value>, field: &str) -> Result<&'a Map<String, Value>, HttpError> {
    match value {
        Some(Value::Object(map)) => Ok(map),
        _ => Err(HttpError::bad_request(format!("{field} est invalide."))),
    }
}

fn bounded_string_list(value: Option<&Value>, field: &str, maximum: usize, max_length: usize) -> Result<Vec<String>, HttpError> {
    let Some(Value::Array(items)) = value else {
        return Err(HttpError::bad_request(format!("{field} est invalide.")));
    };
    if items.len() > maximum {
        return Err(HttpError::bad_request(format!("{field} est invalide.")));
    }
    let mut result = Vec::new();
    let mut seen = HashSet::new();
    for item in items {
        let normalized = clean_text(Some(item), max_length, field, true, false)?;
        if seen.insert(normalized.clone()) {
            result.push(normalized);
        }
    }
    Ok(result)
}

fn recipe_id_list(value: Option<&Value>, field: &str) -> Result<Vec<String>, HttpError> {
    let ids = bounded_string_list(value, field, 8_000, 300)?;
    if ids.iter().any(|id| !is_recipe_id(id)) {
        return Err(HttpError::bad_request(format!("{field} contient une recette invalide.")));
    }
    Ok(ids)
}

fn int_in(value: Option<&Value>, min: f64, max: f64) -> Option<f64> {
    js::is_integer(value).filter(|v| *v >= min && *v <= max)
}

/// Nombre JSON tel que JavaScript l'écrirait (2.0 devient 2).
fn number_value(f: f64) -> Value {
    if f.fract() == 0.0 && f.abs() < 9e15 {
        Value::from(f as i64)
    } else {
        serde_json::Number::from_f64(f).map(Value::Number).unwrap_or(Value::Null)
    }
}

fn normalize_preferences(value: Option<&Value>) -> Result<Value, HttpError> {
    let candidate = record(value, "Préférences")?;
    let invalid = || HttpError::bad_request("Préférences invalides.");
    let household = int_in(candidate.get("householdSize"), 1.0, 8.0).ok_or_else(invalid)?;
    let snacks = int_in(candidate.get("snacksPerDay"), 0.0, 3.0).ok_or_else(invalid)?;
    let desserts = int_in(candidate.get("dessertsPerDay"), 0.0, 3.0).ok_or_else(invalid)?;
    let max_minutes = js::as_number(candidate.get("maxMinutes")).filter(|v| MAX_TIMES.contains(v)).ok_or_else(invalid)?;
    let text_in = |key: &str, allowed: &[&str]| {
        candidate.get(key).and_then(Value::as_str).filter(|v| allowed.contains(v)).map(str::to_string)
    };
    let budget = text_in("budget", &BUDGETS).ok_or_else(invalid)?;
    let diet = text_in("diet", &DIETS).ok_or_else(invalid)?;
    let variety = text_in("variety", &VARIETIES).ok_or_else(invalid)?;
    let mut out = Map::new();
    out.insert("householdSize".into(), number_value(household));
    out.insert("snacksPerDay".into(), number_value(snacks));
    out.insert("dessertsPerDay".into(), number_value(desserts));
    out.insert("maxMinutes".into(), number_value(max_minutes));
    out.insert("budget".into(), budget.into());
    out.insert("diet".into(), diet.into());
    out.insert(
        "excludedAllergens".into(),
        bounded_string_list(candidate.get("excludedAllergens"), "Allergènes exclus", 100, 120)?.into(),
    );
    out.insert(
        "excludedIngredients".into(),
        bounded_string_list(candidate.get("excludedIngredients"), "Ingrédients exclus", 100, 120)?.into(),
    );
    out.insert("variety".into(), variety.into());
    Ok(Value::Object(out))
}

/// Un pays absent (appareil pas encore à jour quand un pays est ajouté) est complété avec les
/// goûters et desserts des préférences, comme le fait l’application : l’envoi n’est plus refusé.
fn normalize_meal_counts(value: Option<&Value>, preferences: &Value) -> Result<Value, HttpError> {
    let candidate = record(value, "Quantités par pays")?;
    let mut out = Map::new();
    for country in COUNTRIES {
        if candidate.get(country).is_none() {
            let mut entry = Map::new();
            entry.insert("snacksPerDay".into(), preferences["snacksPerDay"].clone());
            entry.insert("dessertsPerDay".into(), preferences["dessertsPerDay"].clone());
            out.insert(country.into(), Value::Object(entry));
            continue;
        }
        let count = record(candidate.get(country), &format!("Quantités {country}"))?;
        let snacks = int_in(count.get("snacksPerDay"), 0.0, 3.0);
        let desserts = int_in(count.get("dessertsPerDay"), 0.0, 3.0);
        let (Some(snacks), Some(desserts)) = (snacks, desserts) else {
            return Err(HttpError::bad_request(format!("Quantités {country} invalides.")));
        };
        let mut entry = Map::new();
        entry.insert("snacksPerDay".into(), number_value(snacks));
        entry.insert("dessertsPerDay".into(), number_value(desserts));
        out.insert(country.into(), Value::Object(entry));
    }
    Ok(Value::Object(out))
}

fn normalize_plans(value: Option<&Value>) -> Result<Value, HttpError> {
    let candidate = record(value, "Planning")?;
    let entries = js::entries(candidate);
    if entries.len() > 520 {
        return Err(HttpError::bad_request("Le planning est trop volumineux."));
    }
    let mut output = Map::new();
    for (key, raw) in entries {
        if !WEEK_KEY.is_match(key) {
            return Err(HttpError::bad_request("Une semaine du planning est invalide."));
        }
        let plan = record(Some(raw), "Semaine du planning")?;
        let slots = record(plan.get("slots"), "Créneaux du planning")?;
        if slots.len() > 155 {
            return Err(HttpError::bad_request("Une semaine contient trop de créneaux."));
        }
        let mut normalized_slots = Map::new();
        let mut countries: Vec<String> = Vec::new();
        for (slot_key, raw_meal) in js::entries(slots) {
            if !SLOT_KEY.is_match(slot_key) {
                return Err(HttpError::bad_request("Un créneau du planning est invalide."));
            }
            let meal = record(Some(raw_meal), "Repas planifié")?;
            let recipe_id = clean_text(meal.get("recipeId"), 300, "Recette planifiée", true, false)?;
            let country = country_of(meal.get("country"));
            let locked = meal.get("locked").and_then(Value::as_bool);
            let servings = js::as_number(meal.get("servings")).filter(|s| s.is_finite() && *s > 0.0 && *s <= 100.0);
            let (true, Some(country), Some(locked), Some(servings)) = (is_recipe_id(&recipe_id), country, locked, servings) else {
                return Err(HttpError::bad_request("Un repas planifié est invalide."));
            };
            let mut slot = Map::new();
            slot.insert("recipeId".into(), recipe_id.into());
            slot.insert("servings".into(), number_value(servings));
            slot.insert("locked".into(), locked.into());
            slot.insert("country".into(), country.into());
            normalized_slots.insert(slot_key.clone(), Value::Object(slot));
        }
        for (_, slot) in js::entries(&normalized_slots) {
            let country = slot["country"].as_str().unwrap_or_default().to_string();
            if !countries.contains(&country) {
                countries.push(country);
            }
        }
        let derived = if countries.len() > 1 {
            "MIXED".to_string()
        } else if let Some(first) = countries.first() {
            first.clone()
        } else {
            country_of(plan.get("country")).unwrap_or("JP").to_string()
        };
        let mut generated_at = None;
        if let Some(raw_date) = plan.get("generatedAt") {
            let parsed = raw_date.as_str().and_then(js::date_parse);
            let Some(ms) = parsed else {
                return Err(HttpError::bad_request("La date de génération du planning est invalide."));
            };
            generated_at = Some(js::iso(ms));
        }
        let mut week = Map::new();
        week.insert("weekKey".into(), key.clone().into());
        week.insert("country".into(), derived.into());
        week.insert("slots".into(), Value::Object(normalized_slots));
        if let Some(generated_at) = generated_at {
            week.insert("generatedAt".into(), generated_at.into());
        }
        output.insert(key.clone(), Value::Object(week));
    }
    Ok(Value::Object(output))
}

fn normalize_checks(value: Option<&Value>) -> Result<Value, HttpError> {
    let candidate = record(value, "Cases de courses")?;
    let entries = js::entries(candidate);
    if entries.len() > 2_000 {
        return Err(HttpError::bad_request("Les cases de courses sont trop volumineuses."));
    }
    let mut output = Map::new();
    for (key, ids) in entries {
        let key = clean_text(Some(&Value::String(key.clone())), 160, "Période de courses", true, false)?;
        let ids = bounded_string_list(Some(ids), "Cases de courses", 2_000, 300)?;
        output.insert(key, ids.into());
    }
    Ok(Value::Object(output))
}

fn normalize_notes(value: Option<&Value>) -> Result<Value, HttpError> {
    let candidate = record(value, "Notes de recettes")?;
    let entries = js::entries(candidate);
    if entries.len() > 8_000 {
        return Err(HttpError::bad_request("Il y a trop de notes de recettes."));
    }
    let mut output = Map::new();
    for (recipe_id, note) in entries {
        let id = clean_text(Some(&Value::String(recipe_id.clone())), 300, "Recette de la note", true, false)?;
        let text = clean_text(Some(note), 5_000, "Note de recette", true, true)?;
        if !is_recipe_id(&id) {
            return Err(HttpError::bad_request("Une note référence une recette invalide."));
        }
        output.insert(id, text.into());
    }
    Ok(Value::Object(output))
}

fn too_large() -> HttpError {
    HttpError::new(413, "Les données synchronisées sont trop volumineuses.")
}

/// `normalizeSnapshot(value, user)`.
pub fn normalize_snapshot(value: Option<&Value>, user: &User) -> Result<Map<String, Value>, HttpError> {
    let candidate = record(value, "Données synchronisées")?;
    if js::stringify(&Value::Object(candidate.clone())).len() > MAX_SNAPSHOT_BYTES {
        return Err(too_large());
    }
    let Some(active) = country_of(candidate.get("activeCountry")) else {
        return Err(HttpError::bad_request("Le pays actif est invalide."));
    };
    let preferences = normalize_preferences(candidate.get("preferences"))?;
    let mut snapshot = Map::new();
    snapshot.insert("id".into(), user.id.clone().into());
    snapshot.insert("name".into(), user.name.clone().into());
    snapshot.insert("email".into(), user.email.clone().into());
    snapshot.insert("createdAt".into(), js::iso(user.created_at).into());
    snapshot.insert("activeCountry".into(), active.into());
    let meal_counts = normalize_meal_counts(candidate.get("mealCountsByCountry"), &preferences)?;
    snapshot.insert("preferences".into(), preferences);
    snapshot.insert("mealCountsByCountry".into(), meal_counts);
    snapshot.insert("favorites".into(), recipe_id_list(candidate.get("favorites"), "Favoris")?.into());
    snapshot.insert("plans".into(), normalize_plans(candidate.get("plans"))?);
    snapshot.insert("recentlyViewed".into(), recipe_id_list(candidate.get("recentlyViewed"), "Historique récent")?.into());
    snapshot.insert("shoppingChecks".into(), normalize_checks(candidate.get("shoppingChecks"))?);
    snapshot.insert("recipeNotes".into(), normalize_notes(candidate.get("recipeNotes"))?);
    if js::stringify(&Value::Object(snapshot.clone())).len() > MAX_SNAPSHOT_BYTES {
        return Err(too_large());
    }
    Ok(snapshot)
}

/// `parseCookies(header)` : première occurrence de chaque nom.
pub fn parse_cookies(header: &str) -> Vec<(String, String)> {
    let mut result: Vec<(String, String)> = Vec::new();
    for part in header.split(';') {
        let Some(separator) = part.find('=') else { continue };
        if separator == 0 {
            continue;
        }
        let key = js::trim(&part[..separator]).to_string();
        let value = js::trim(&part[separator + 1..]).to_string();
        if !key.is_empty() && !result.iter().any(|(k, _)| *k == key) {
            result.push((key, value));
        }
    }
    result
}

pub fn session_cookie(token: &str, max_age_seconds: i64) -> String {
    format!("{SESSION_COOKIE}={token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age={max_age_seconds}")
}

pub fn clear_session_cookie() -> String {
    format!("{SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0")
}

#[cfg(test)]
mod tests {
    use super::*;

    fn user() -> User {
        User {
            id: "00000000-0000-4000-8000-000000000001".into(),
            email: "alice@example.test".into(),
            name: "Alice".into(),
            password_hash: None,
            supabase_user_id: None,
            created_at: js::date_parse("2026-09-03T08:00:00.000Z").unwrap(),
        }
    }

    #[test]
    fn hachage_compatible_avec_node() {
        // Produit par server/domain.mjs : hashPassword('Mot-de-passe-solide-2026').
        let node = "pbkdf2-sha256$600000$_Mej8Jk_EG3vH1EhfN3jDA$4visu4fOGZ_pdKXx2ncJWADT7I0ciwkuClP4d8cOG-M";
        assert!(verify_password("Mot-de-passe-solide-2026", node));
        assert!(!verify_password("incorrect-mais-long", node));
        assert!(!verify_password("Mot-de-passe-solide-2026", &node.replace("$600000$", "$1$")));
        let rust = hash_password("Mot-de-passe-solide-2026");
        assert!(rust.starts_with("pbkdf2-sha256$600000$"));
        assert_eq!(rust.len(), node.len());
        assert!(verify_password("Mot-de-passe-solide-2026", &rust));
    }

    #[test]
    fn validation_des_textes() {
        assert_eq!(clean_text(Some(&json!("  a\r\n\u{2028}b  ")), 10, "Champ", false, false).unwrap(), "a b");
        assert_eq!(clean_text(Some(&json!("a\r\nb\rc")), 10, "Champ", false, true).unwrap(), "a\nb\nc");
        assert!(clean_text(Some(&json!("a\u{7}")), 10, "Champ", false, false).is_err());
        assert_eq!(clean_text(Some(&json!("   ")), 10, "Champ", true, false).unwrap_err().message, "Champ est requis.");
        assert_eq!(clean_text(Some(&json!(5)), 10, "Champ", true, false).unwrap_err().message, "Champ est invalide.");
        assert_eq!(clean_text(Some(&json!("\u{feff}x\u{feff}")), 10, "Champ", true, false).unwrap(), "x");
        // Longueur en unités UTF-16 comme JavaScript : un emoji compte double.
        assert!(clean_text(Some(&json!("😀😀")), 3, "Champ", true, false).is_err());
        assert_eq!(normalize_email(Some(&json!(" Alice@Example.TEST "))).unwrap(), "alice@example.test");
        assert!(normalize_email(Some(&json!("alice@example"))).is_err());
        assert!(validate_password(Some(&json!("court"))).is_err());
        assert!(validate_password(Some(&json!("assez-long\0"))).is_err());
        assert!(is_recipe_id("jp-001-recette-test"));
        assert!(is_recipe_id("fr-001-crème-brûlée"));
        assert!(!is_recipe_id("../../secret"));
        assert!(!is_recipe_id("xx-001"));
    }

    #[test]
    fn snapshot_strict() {
        let u = user();
        let mut snapshot = default_snapshot(&u);
        snapshot.insert("favorites".into(), json!(["jp-001-recette-test", "jp-001-recette-test"]));
        snapshot.insert(
            "plans".into(),
            json!({ "2026-W36": { "weekKey": "2026-W36", "country": "JP", "generatedAt": "2026-09-03T08:01:02.000Z",
                "slots": { "2026-09-03:dinner": { "recipeId": "jp-001-recette-test", "country": "JP", "servings": 2.0, "locked": false } } } }),
        );
        let value = Value::Object(snapshot.clone());
        let normalized = normalize_snapshot(Some(&value), &u).unwrap();
        assert_eq!(normalized["favorites"], json!(["jp-001-recette-test"]));
        assert_eq!(js::stringify(&normalized["plans"]["2026-W36"]["slots"]["2026-09-03:dinner"]["servings"]), "2");
        assert_eq!(normalized["plans"]["2026-W36"]["generatedAt"], "2026-09-03T08:01:02.000Z");
        let mut bad = snapshot.clone();
        bad["plans"]["2026-W36"]["generatedAt"] = json!("date-impossible");
        let error = normalize_snapshot(Some(&Value::Object(bad)), &u).unwrap_err();
        assert_eq!((error.status, error.message.as_str()), (400, "La date de génération du planning est invalide."));
        let mut bad = snapshot.clone();
        bad.insert("favorites".into(), json!(["../../secret"]));
        assert_eq!(normalize_snapshot(Some(&Value::Object(bad)), &u).unwrap_err().message, "Favoris contient une recette invalide.");
        let mut bad = snapshot.clone();
        bad["mealCountsByCountry"]["NP"] = json!({ "snacksPerDay": 4, "dessertsPerDay": 1 });
        assert_eq!(normalize_snapshot(Some(&Value::Object(bad)), &u).unwrap_err().message, "Quantités NP invalides.");
        let mut bad = snapshot;
        bad.insert("activeCountry".into(), json!("XX"));
        assert_eq!(normalize_snapshot(Some(&Value::Object(bad)), &u).unwrap_err().message, "Le pays actif est invalide.");
    }

    #[test]
    fn cookies() {
        let cookies = parse_cookies("a=1; __Host-cuisine_session=abc ; a=2; =x; b");
        assert_eq!(cookies, vec![("a".into(), "1".into()), (SESSION_COOKIE.into(), "abc".into())]);
        assert_eq!(session_cookie("t", 2_592_000), "__Host-cuisine_session=t; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000");
    }
}
