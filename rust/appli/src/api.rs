//! Appels au serveur (même origine, cookie de session `__Host-cuisine_session`), comme
//! `apiRequest` de `src/lib/accountApi.ts` : erreurs lisibles, jeton CSRF sur les écritures.
use serde_json::Value;
use wasm_bindgen::JsCast;
use wasm_bindgen_futures::JsFuture;

#[derive(Clone, Debug, PartialEq)]
pub struct ErreurApi {
    /// Message à montrer (celui du serveur quand il en donne un).
    pub message: String,
    /// Code HTTP ; 0 sans réseau.
    pub statut: u16,
    /// Corps de la réponse d’erreur (par exemple `user` et `revision` d’un conflit 409).
    pub corps: Value,
}

impl ErreurApi {
    pub fn hors_ligne(&self) -> bool {
        self.statut == 0
    }
}

impl std::fmt::Display for ErreurApi {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(&self.message)
    }
}

pub enum Methode {
    Get,
    Post,
    Put,
    Delete,
}

impl Methode {
    fn texte(&self) -> &'static str {
        match self {
            Methode::Get => "GET",
            Methode::Post => "POST",
            Methode::Put => "PUT",
            Methode::Delete => "DELETE",
        }
    }
}

/// Requête JSON vers `/api/…`. `csrf` est exigé par le serveur sur toute écriture authentifiée.
pub async fn appeler(methode: Methode, chemin: &str, corps: Option<&Value>, csrf: Option<&str>) -> Result<Value, ErreurApi> {
    appeler_avec(methode, chemin, corps, csrf, false).await
}

/// Comme `appeler` ; `garder` (`keepalive`) laisse la requête finir même si la page se ferme
/// (déconnexion).
pub async fn appeler_avec(methode: Methode, chemin: &str, corps: Option<&Value>, csrf: Option<&str>, garder: bool) -> Result<Value, ErreurApi> {
    let hors_ligne = || ErreurApi { message: "Serveur indisponible. Vos changements restent enregistrés sur cet appareil.".into(), statut: 0, corps: Value::Null };
    let fenetre = web_sys::window().ok_or_else(hors_ligne)?;
    let init = web_sys::RequestInit::new();
    init.set_method(methode.texte());
    init.set_credentials(web_sys::RequestCredentials::SameOrigin);
    if garder {
        // `keepalive` n’a pas d’accesseur stable dans web-sys.
        let _ = js_sys::Reflect::set(&init, &"keepalive".into(), &true.into());
    }
    let entetes = web_sys::Headers::new().map_err(|_| hors_ligne())?;
    if let Some(c) = corps {
        let _ = entetes.set("Content-Type", "application/json");
        init.set_body(&wasm_bindgen::JsValue::from_str(&c.to_string()));
    }
    if let Some(jeton) = csrf {
        let _ = entetes.set("X-CSRF-Token", jeton);
    }
    init.set_headers(&entetes);
    let reponse = JsFuture::from(fenetre.fetch_with_str_and_init(chemin, &init)).await.map_err(|_| hors_ligne())?;
    let reponse: web_sys::Response = reponse.dyn_into().map_err(|_| hors_ligne())?;
    let statut = reponse.status();
    let mut valeur = Value::Null;
    if statut != 204 {
        let texte = JsFuture::from(reponse.text().map_err(|_| hors_ligne())?).await.map_err(|_| hors_ligne())?;
        let texte = texte.as_string().unwrap_or_default();
        valeur = serde_json::from_str(&texte).map_err(|_| ErreurApi { message: "Réponse invalide du serveur.".into(), statut, corps: Value::Null })?;
    }
    if !reponse.ok() {
        let message = valeur.get("error").and_then(Value::as_str).map_or_else(|| format!("Erreur du serveur ({statut})."), str::to_owned);
        return Err(ErreurApi { message, statut, corps: valeur });
    }
    Ok(valeur)
}

/// Identifiant aléatoire (UUID v4) pour les mutations et suppressions idempotentes.
pub fn uuid() -> String {
    web_sys::window()
        .and_then(|w| w.crypto().ok())
        .map(|c| c.random_uuid())
        .unwrap_or_default()
}

/// `encodeURIComponent`.
pub fn encoder(texte: &str) -> String {
    String::from(js_sys::encode_uri_component(texte))
}
