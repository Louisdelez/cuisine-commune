//! Profil (étape 5, lot 5 ; maquettes 17, 18, 19, 31, 32, 56) : mon profil, profils des membres et
//! des 29 comptes pays, listes d’abonnés et d’abonnements, modifier le profil, comptes bloqués,
//! écran de modération.
//!
//! Comportement repris de `SocialProfileScreen`, `ProfileView` et `ModerationPanel` de
//! l’application actuelle, avec ce que la refonte ajoute (plan §2.4) : photo de profil, nom
//! d’utilisateur, bio, listes d’abonnés, bloquer un compte. Données du serveur Rust :
//! `/api/v2/profil`, `/api/v2/abonnes`, `/api/v2/blocages` (lot 5) et `/api/social/posts?author=`.
mod ecran;
mod listes;
mod moderation;
mod modifier;
mod reglages;

pub use ecran::MonProfil;
pub use listes::Abonnes;
pub use moderation::Moderation;
pub use modifier::ModifierProfil;
pub use reglages::{ComptesBloques, LienSignalements};

use crate::api::{appeler, encoder, ErreurApi, Methode};
use crate::catalogue::Meta;
use crate::social::pseudo_pays;
use crate::Route;
use dioxus::prelude::*;
use dioxus::router::Navigator;
use serde::Deserialize;
use serde_json::Value;
use std::collections::HashMap;
use std::rc::Rc;

/// Profil tel que `GET /api/v2/profil` le renvoie (membre ou compte pays).
#[derive(Clone, Debug, Default, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Infos {
    pub target: String,
    #[serde(default)]
    pub id: Option<String>,
    #[serde(default)]
    pub country: Option<String>,
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default)]
    pub username: Option<String>,
    #[serde(default)]
    pub bio: String,
    #[serde(default)]
    pub photo_url: Option<String>,
    #[serde(default)]
    pub posts: Option<u64>,
    #[serde(default)]
    pub followers: u64,
    #[serde(default)]
    pub following: u64,
    #[serde(default)]
    pub viewer_follows: bool,
    #[serde(default, rename = "self")]
    pub moi: bool,
    #[serde(default)]
    pub blocked: bool,
}

impl Infos {
    /// Nom affiché dans la barre du haut : le nom d’utilisateur, sinon le nom.
    pub fn pseudo(&self) -> String {
        self.username.clone().or_else(|| self.name.clone()).unwrap_or_default()
    }
    /// Paramètre d’adresse `/u/<…>` : le nom d’utilisateur s’il existe, sinon l’identifiant.
    pub fn adresse(&self, meta: Option<&Meta>) -> String {
        match (&self.country, meta) {
            (Some(code), Some(m)) => pseudo_pays(m, code),
            (Some(code), None) => format!("country:{code}"),
            _ => self.username.clone().or_else(|| self.id.clone()).unwrap_or_default(),
        }
    }
}

/// Une ligne des listes (abonnés, abonnements, comptes bloqués).
#[derive(Clone, Debug, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Ligne {
    pub target: String,
    #[serde(default)]
    pub id: Option<String>,
    #[serde(default)]
    pub country: Option<String>,
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default)]
    pub username: Option<String>,
    #[serde(default)]
    pub photo_url: Option<String>,
}

/// Profils déjà reçus, par demande (`user:<id>`, `country:CC` ou nom d’utilisateur) : affichés tout
/// de suite au retour sur un profil, puis rafraîchis.
pub static PROFILS: GlobalSignal<HashMap<String, Rc<Infos>>> = Signal::global(HashMap::new);

fn invalide() -> ErreurApi {
    ErreurApi { message: "Réponse invalide du serveur.".into(), statut: 200, corps: Value::Null }
}

/// `GET /api/v2/profil` ; le résultat est rangé sous toutes ses clés.
pub async fn charger(demande: &str) -> Result<Rc<Infos>, ErreurApi> {
    let v = appeler(Methode::Get, &format!("/api/v2/profil?compte={}", encoder(demande)), None, None).await?;
    let infos: Infos = serde_json::from_value(v).map_err(|_| invalide())?;
    Ok(ranger(Some(demande), infos))
}

/// Range un profil reçu (ou modifié ici) sous ses clés.
pub fn ranger(demande: Option<&str>, infos: Infos) -> Rc<Infos> {
    let infos = Rc::new(infos);
    let mut p = PROFILS.write();
    // Un ancien nom d’utilisateur ne doit plus mener à ce profil.
    p.retain(|_, v| v.target != infos.target);
    if let Some(d) = demande {
        p.insert(d.to_owned(), infos.clone());
    }
    p.insert(infos.target.clone(), infos.clone());
    if let Some(u) = &infos.username {
        p.insert(u.clone(), infos.clone());
    }
    infos
}

/// Modifie un profil rangé (après un blocage, une photo…), sous toutes ses clés.
pub fn retoucher(cible: &str, changement: impl Fn(&mut Infos)) {
    let mut p = PROFILS.write();
    for v in p.values_mut() {
        if v.target == cible {
            let mut nouveau = (**v).clone();
            changement(&mut nouveau);
            *v = Rc::new(nouveau);
        }
    }
}

thread_local! {
    /// Profils déjà demandés pour leur photo (une seule demande par compte et par chargement).
    static PHOTOS_DEMANDEES: std::cell::RefCell<std::collections::HashSet<String>> = std::cell::RefCell::new(std::collections::HashSet::new());
}

/// Photo de profil à montrer pour un membre : celle du profil déjà chargé ici (la plus récente,
/// par exemple juste après l’avoir changée), sinon celle que le serveur a jointe au contenu.
pub fn photo_membre(id: &str, fournie: Option<&String>) -> Option<String> {
    match PROFILS.read().get(&format!("user:{id}")) {
        Some(p) => p.photo_url.clone(),
        None => fournie.cloned(),
    }
}

/// Photo de profil de la personne connectée (`None` : pas de photo, ou pas de session). Le profil
/// est demandé une fois s’il n’est pas encore là.
pub fn use_ma_photo() -> Option<String> {
    let compte = crate::compte::use_compte();
    let id = if *compte.connecte.read() { compte.id().filter(|i| i != "guest") } else { None };
    let cle = id.as_ref().map(|i| format!("user:{i}"));
    let demande = cle.clone();
    use_effect(use_reactive!(|demande| {
        let Some(c) = demande else { return };
        if PROFILS.peek().contains_key(&c) || !PHOTOS_DEMANDEES.with(|d| d.borrow_mut().insert(c.clone())) {
            return;
        }
        dioxus::core::spawn_forever(async move {
            if charger(&c).await.is_err() {
                PHOTOS_DEMANDEES.with(|d| d.borrow_mut().remove(&c));
            }
        });
    }));
    cle.and_then(|c| PROFILS.read().get(&c).and_then(|p| p.photo_url.clone()))
}

/// Style d’un rond d’avatar fait main (`span.av`, anneau de story) : la photo en fond, couvrante.
pub fn fond_photo(photo: Option<&String>) -> String {
    photo.map(|p| format!("background:url({p}) center/cover no-repeat")).unwrap_or_default()
}

/// Ce que désigne l’adresse `/u/<compte>`.
#[derive(Clone, Debug, PartialEq)]
pub enum Qui {
    /// Paramètre pour le serveur : `user:<id>` ou nom d’utilisateur.
    Membre(String),
    Pays(String),
    Inconnu,
}

fn est_uuid(texte: &str) -> bool {
    texte.len() == 36 && texte.chars().all(|c| c.is_ascii_hexdigit() || c == '-') && texte.matches('-').count() == 4
}

/// `None` tant que le catalogue (noms des pays) n’est pas là.
pub fn resoudre(compte: &str, meta: Option<&Meta>) -> Option<Qui> {
    let compte = compte.trim().trim_start_matches('@');
    if est_uuid(compte) {
        return Some(Qui::Membre(format!("user:{}", compte.to_lowercase())));
    }
    if let Some(code) = compte.strip_prefix("country:") {
        return Some(Qui::Pays(code.to_uppercase()));
    }
    if compte.starts_with("cuisine.") || (compte.len() == 2 && compte.chars().all(|c| c.is_ascii_alphabetic())) {
        let m = meta?;
        return Some(
            m.ordre
                .iter()
                .find(|code| pseudo_pays(m, code) == compte || code.eq_ignore_ascii_case(compte))
                .map_or(Qui::Inconnu, |code| Qui::Pays(code.clone())),
        );
    }
    if compte.is_empty() {
        Some(Qui::Inconnu)
    } else {
        Some(Qui::Membre(compte.to_lowercase()))
    }
}

/// Adresse du profil d’une cible d’abonnement (`user:<id>` ou `country:CC`).
pub fn route_de(cible: &str, meta: Option<&Meta>) -> Route {
    let compte = match (cible.strip_prefix("country:"), meta) {
        (Some(code), Some(m)) => pseudo_pays(m, code),
        (Some(_), None) => cible.to_owned(),
        _ => cible.strip_prefix("user:").unwrap_or(cible).to_owned(),
    };
    Route::ProfilCompte { compte }
}

/// Profil d’un autre compte (`/u/<compte>`) : membre (identifiant ou nom d’utilisateur) ou pays.
#[component]
pub fn ProfilCompte(compte: String) -> Element {
    let etat = use_context::<crate::Etat>();
    let meta = etat.meta.read().clone();
    match resoudre(&compte, meta.as_deref()) {
        None => rsx! { crate::Haut { titre: "", retour: true } p { class: "attente", "Chargement…" } },
        Some(Qui::Inconnu) => rsx! { Introuvable {} },
        Some(Qui::Pays(code)) => rsx! { ecran::Ecran { key: "country:{code}", demande: format!("country:{code}"), propre: false } },
        Some(Qui::Membre(demande)) => rsx! { ecran::Ecran { key: "{demande}", demande, propre: false } },
    }
}

#[component]
pub(crate) fn Introuvable() -> Element {
    rsx! {
        crate::Haut { titre: "", retour: true }
        div { class: "message-plein",
            h2 { "Profil introuvable" }
            p { "Ce compte n’existe pas ou n’est plus disponible." }
        }
    }
}

/// Icônes Lucide (licence ISC) du profil, en plus de celles du volet social.
pub(crate) fn ico(nom: &str) -> Element {
    let trace = match nom {
        "grille3" => r#"<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/>"#,
        "carre_plus" => r#"<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 12h8"/><path d="M12 8v8"/>"#,
        "interdit" => r#"<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>"#,
        "appareil" => r#"<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/>"#,
        "cloche" => r#"<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>"#,
        "telephone" => r#"<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>"#,
        "info" => r#"<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>"#,
        autre => return crate::social::ico(autre, ""),
    };
    rsx! {
        svg {
            class: "ic", view_box: "0 0 24 24", fill: "none", stroke: "currentColor", stroke_width: "2",
            stroke_linecap: "round", stroke_linejoin: "round", "aria-hidden": "true",
            dangerous_inner_html: trace,
        }
    }
}

/// Avatar rond : photo de profil, drapeau d’un pays, ou initiale.
#[component]
pub fn Avatar(photo: Option<String>, pays: Option<String>, nom: String, #[props(default)] classe: String) -> Element {
    let classes = if classe.is_empty() { "avatar".to_owned() } else { format!("avatar {classe}") };
    match (photo, pays) {
        (Some(p), _) => rsx! { span { class: "{classes} photo", style: "background-image:url({p})", role: "img", "aria-label": "Photo de profil de {nom}" } },
        (None, Some(c)) => rsx! { span { class: "{classes} photo pays", style: "background-image:url({crate::social::drapeau(&c)})", role: "img", "aria-label": "Drapeau" } },
        (None, None) => rsx! { span { class: "{classes} lettre", "aria-hidden": "true", "{crate::social::initiale(&nom)}" } },
    }
}

/// Retour : à l’écran précédent, ou à l’accueil si la page a été ouverte directement.
pub(crate) fn revenir(navigateur: Navigator) {
    let profondeur = web_sys::window().and_then(|w| w.history().ok()).and_then(|h| h.length().ok()).unwrap_or(1);
    if profondeur > 1 {
        navigateur.go_back()
    } else {
        navigateur.replace(Route::Accueil {});
    }
}

/// Message d’erreur lisible d’un appel au serveur.
pub(crate) fn message(e: &ErreurApi, defaut: &str) -> String {
    if e.hors_ligne() {
        "Serveur indisponible. Réessayez quand la connexion revient.".into()
    } else if e.message.is_empty() {
        defaut.into()
    } else {
        e.message.clone()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adresses() {
        assert_eq!(resoudre("0F8E2C4A-1B2C-4D3E-8F9A-0123456789AB", None), Some(Qui::Membre("user:0f8e2c4a-1b2c-4d3e-8f9a-0123456789ab".into())));
        assert_eq!(resoudre("@Marie.Cuisine", None), Some(Qui::Membre("marie.cuisine".into())));
        assert_eq!(resoudre("country:jp", None), Some(Qui::Pays("JP".into())));
        // Les comptes pays attendent le catalogue (noms des pays).
        assert_eq!(resoudre("cuisine.japon", None), None);
        assert_eq!(resoudre("", None), Some(Qui::Inconnu));
    }
}
