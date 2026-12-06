//! Thème : sombre par défaut (décision du 6 décembre 2026), clair ou automatique (suit le
//! téléphone). Clé nouvelle `cuisine.v2.theme` : aucune clé existante n’est touchée.
const CLE: &str = "cuisine.v2.theme";

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Theme {
    Sombre,
    Clair,
    Auto,
}

impl Theme {
    pub const TOUS: [(Theme, &'static str); 3] = [(Theme::Sombre, "Sombre"), (Theme::Clair, "Clair"), (Theme::Auto, "Automatique")];

    fn code(self) -> &'static str {
        match self {
            Theme::Sombre => "sombre",
            Theme::Clair => "clair",
            Theme::Auto => "auto",
        }
    }
}

fn stockage() -> Option<web_sys::Storage> {
    web_sys::window()?.local_storage().ok()?
}

pub fn lire() -> Theme {
    match stockage().and_then(|s| s.get_item(CLE).ok().flatten()).as_deref() {
        Some("clair") => Theme::Clair,
        Some("auto") => Theme::Auto,
        _ => Theme::Sombre,
    }
}

pub fn appliquer(theme: Theme) {
    let Some(document) = web_sys::window().and_then(|w| w.document()) else { return };
    if let Some(racine) = document.document_element() {
        let _ = racine.set_attribute("data-theme", theme.code());
    }
    let clair = match theme {
        Theme::Clair => true,
        Theme::Sombre => false,
        Theme::Auto => web_sys::window().and_then(|w| w.match_media("(prefers-color-scheme: light)").ok().flatten()).is_some_and(|m| m.matches()),
    };
    if let Ok(Some(meta)) = document.query_selector("meta[name=theme-color]") {
        let _ = meta.set_attribute("content", if clair { "#ffffff" } else { "#000000" });
    }
}

pub fn enregistrer(theme: Theme) {
    if let Some(s) = stockage() {
        let _ = s.set_item(CLE, theme.code());
    }
    appliquer(theme);
}
