//! Port de `server/supabase-auth.mjs` : comptes Supabase (GoTrue) partagés du serveur.
//! Désactivé quand `SUPABASE_AUTH_URL` est absent, comme en Node.

use crate::error::HttpError;
use crate::js;
use serde_json::{Value, json};
use std::sync::LazyLock;
use std::time::Duration;

fn unavailable() -> HttpError {
    HttpError::new(503, "Le service de comptes est momentanément indisponible. Réessayez plus tard.").with_code("accounts_unavailable")
}

pub struct Account {
    pub id: String,
    pub name: String,
}

fn to_user(value: Option<&Value>) -> Result<Account, HttpError> {
    let Some(Value::Object(value)) = value else { return Err(unavailable()) };
    let Some(Value::String(id)) = value.get("id") else { return Err(unavailable()) };
    let meta = value.get("user_metadata");
    let name = ["display_name", "full_name", "name"]
        .iter()
        .filter_map(|key| meta.and_then(|m| m.get(*key)).and_then(Value::as_str))
        .find(|v| !js::trim(v).is_empty())
        .unwrap_or("");
    Ok(Account { id: id.clone(), name: js::trim(name).to_string() })
}

static ALREADY_REGISTERED: LazyLock<regex::Regex> =
    LazyLock::new(|| regex::RegexBuilder::new("already (been )?registered").case_insensitive(true).build().unwrap());

pub struct SupabaseAuth {
    base: String,
    service_key: String,
    app_name: String,
    client: reqwest::Client,
}

fn field<'a>(data: &'a Value, key: &str) -> Option<&'a Value> {
    data.as_object().and_then(|m| m.get(key)).filter(|v| !v.is_null())
}

fn encode_uri_component(value: &str) -> String {
    let mut out = String::new();
    for byte in value.bytes() {
        if byte.is_ascii_alphanumeric() || b"-_.!~*'()".contains(&byte) {
            out.push(byte as char);
        } else {
            out.push_str(&format!("%{byte:02X}"));
        }
    }
    out
}

impl SupabaseAuth {
    pub fn new(url: &str, service_key: &str) -> Self {
        let client = reqwest::Client::builder().timeout(Duration::from_millis(10_000)).build().expect("client HTTP");
        Self { base: url.trim_end_matches('/').to_string(), service_key: service_key.to_string(), app_name: "cuisine-commune".into(), client }
    }

    async fn call(&self, method: reqwest::Method, path: &str, body: Value, admin: bool) -> Result<(u16, Value), HttpError> {
        let mut request = self
            .client
            .request(method, format!("{}{path}", self.base))
            .header("content-type", "application/json")
            .header("apikey", &self.service_key)
            .body(js::stringify(&body));
        if admin {
            request = request.header("authorization", format!("Bearer {}", self.service_key));
        }
        let response = request.send().await.map_err(|_| unavailable())?;
        let status = response.status().as_u16();
        let data = match response.bytes().await {
            Ok(bytes) => serde_json::from_str(&String::from_utf8_lossy(&bytes)).unwrap_or_else(|_| json!({})),
            Err(_) => json!({}),
        };
        Ok((status, data))
    }

    /// Crée le compte ; `email_exists` si l'adresse a déjà un compte Supabase.
    pub async fn create_user(&self, email: &str, password: &str, name: &str) -> Result<Account, HttpError> {
        let body = json!({
            "email": email, "password": password, "email_confirm": true,
            "user_metadata": { "display_name": name, "signup_app": self.app_name },
        });
        let (status, data) = self.call(reqwest::Method::POST, "/admin/users", body, true).await?;
        if (200..300).contains(&status) {
            return to_user(Some(&data));
        }
        let code = field(&data, "error_code").or_else(|| field(&data, "code"));
        let message = js::to_js_string(Some(field(&data, "msg").or_else(|| field(&data, "message")).unwrap_or(&json!(""))));
        if code.and_then(Value::as_str) == Some("email_exists") || ALREADY_REGISTERED.is_match(&message) {
            return Err(HttpError::new(409, "Un compte existe déjà avec cette adresse.").with_code("email_exists"));
        }
        if status == 422 || code.and_then(Value::as_str) == Some("weak_password") {
            let text = if message.is_empty() { "Mot de passe refusé.".to_string() } else { message };
            return Err(HttpError::new(400, text).with_code("weak_password"));
        }
        Err(unavailable())
    }

    /// Vérifie e-mail + mot de passe ; `None` si refusé.
    pub async fn password_login(&self, email: &str, password: &str) -> Result<Option<Account>, HttpError> {
        let (status, data) =
            self.call(reqwest::Method::POST, "/token?grant_type=password", json!({ "email": email, "password": password }), false).await?;
        if (200..300).contains(&status) {
            return to_user(field(&data, "user")).map(Some);
        }
        if status == 429 {
            return Err(HttpError::new(429, "Trop de tentatives. Réessayez dans quelques minutes.").with_code("rate_limited"));
        }
        if (400..500).contains(&status) {
            return Ok(None);
        }
        Err(unavailable())
    }

    #[allow(dead_code)]
    pub async fn set_password(&self, id: &str, password: &str) -> Result<(), HttpError> {
        let path = format!("/admin/users/{}", encode_uri_component(id));
        let (status, _) = self.call(reqwest::Method::PUT, &path, json!({ "password": password }), true).await?;
        if (200..300).contains(&status) { Ok(()) } else { Err(unavailable()) }
    }
}
