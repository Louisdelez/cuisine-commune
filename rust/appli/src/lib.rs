//! Cuisine Commune — nouvelle application web en Rust (Dioxus), étapes 4 et 5 de la refonte.
//!
//! Le cadre s’affiche tout de suite ; le catalogue arrive pays par pays sans bloquer l’écran.
//! Chaque écran a une adresse, le bouton retour ferme ce qui est ouvert, et les anciens liens
//! `#recette/<PAYS>/<slug>` mènent toujours à la bonne fiche.
#[allow(dead_code)] // Appareil photo : lot 6.
mod appareil;
mod api;
mod catalogue;
mod compte;
mod connexion;
mod creation;
mod ecrans;
mod icones;
mod legal;
mod profil;
mod social;
mod theme;

use catalogue::{Fiche, Ligne, Meta};
use dioxus::prelude::*;
use std::collections::HashMap;
use std::rc::Rc;
use wasm_bindgen::prelude::*;

pub use connexion::Connexion;
pub use legal::{Contact, Legal};
pub use creation::Creer;
pub use profil::{Abonnes, Moderation, ModifierProfil, ProfilCompte};
pub use ecrans::*;
pub use social::{Accueil, Notifications, Publication, Stories};

#[wasm_bindgen(start)]
pub fn start() {
    console_error_panic_hook::set_once();
    marquer("cuisine-wasm-demarre");
    theme::appliquer(theme::lire());
    rediriger_ancien_lien();
    let historique: Rc<dyn dioxus::history::History> = Rc::new(dioxus::web::WebHistory::default());
    dioxus::web::launch::launch_cfg(App, dioxus::web::Config::new().rootname("main").history(historique));
}

pub(crate) fn marquer(nom: &str) {
    if let Some(p) = web_sys::window().and_then(|w| w.performance()) {
        let _ = p.mark(nom);
    }
}

pub(crate) fn element(id: &str) -> Option<web_sys::Element> {
    web_sys::window()?.document()?.get_element_by_id(id)
}

/// `#recette/JP/<slug>` (ou l’ancien `#recette/<slug>`) devient `/recette/lien/<pays>/<slug>`,
/// résolu dès que l’index du pays est là.
fn rediriger_ancien_lien() {
    let Some(fenetre) = web_sys::window() else { return };
    let Ok(ancre) = fenetre.location().hash() else { return };
    let Some(reste) = ancre.strip_prefix("#recette/") else { return };
    let decode = |s: &str| js_sys::decode_uri_component(s).ok().and_then(|v| v.as_string()).unwrap_or_else(|| s.to_owned());
    let (pays, slug) = match reste.split_once('/') {
        Some((p, s)) if p.len() == 2 => (p.to_uppercase(), decode(s)),
        _ => (catalogue::pays_de(&decode(reste)), decode(reste)),
    };
    let cible = format!("/recette/lien/{}/{}", pays, js_sys::encode_uri_component(&slug));
    if let Ok(h) = fenetre.history() {
        let _ = h.replace_state_with_url(&JsValue::NULL, "", Some(&cible));
    }
}

#[derive(Routable, Clone, PartialEq, Debug)]
#[rustfmt::skip]
pub enum Route {
    #[layout(Cadre)]
        #[route("/")]
        Accueil {},
        #[route("/explorer")]
        Explorer {},
        #[route("/planning")]
        Planning {},
        #[route("/planning/reglages")]
        ReglagesPlanning {},
        #[route("/courses")]
        Courses {},
        #[route("/profil")]
        Profil {},
        #[route("/parametres")]
        Parametres {},
        #[route("/recette/:id")]
        FicheRecette { id: String },
        #[route("/recette/lien/:pays/:slug")]
        AncienLien { pays: String, slug: String },
        #[route("/notifications")]
        Notifications {},
        #[route("/p/:id")]
        Publication { id: String },
        #[route("/u/:compte")]
        ProfilCompte { compte: String },
        #[route("/u/:compte/:liste")]
        Abonnes { compte: String, liste: String },
        #[route("/profil/modifier")]
        ModifierProfil {},
        #[route("/moderation")]
        Moderation {},
        #[route("/legal/:page")]
        Legal { page: String },
        #[route("/contact")]
        Contact {},
    #[end_layout]
    // `?recette=<id>` : recette liée gardée dans l’adresse (rechargement, lien partagé).
    #[route("/creer/:genre?:recette")]
    Creer { genre: String, recette: Option<String> },
    #[route("/connexion")]
    Connexion {},
    #[route("/stories/:compte")]
    Stories { compte: String },
    #[route("/recette/:id/cuisiner")]
    ModeCuisine { id: String },
    #[route("/:..reste")]
    Introuvable { reste: Vec<String> },
}

/// Index chargés, par pays, dans l’ordre du catalogue (comparés par adresse).
#[derive(Clone, Default)]
pub struct Index(pub Rc<Vec<(String, Rc<Vec<Rc<Ligne>>>)>>);
impl PartialEq for Index {
    fn eq(&self, other: &Self) -> bool {
        Rc::ptr_eq(&self.0, &other.0)
    }
}
impl Index {
    pub fn lignes(&self) -> impl Iterator<Item = &Rc<Ligne>> {
        self.0.iter().flat_map(|(_, l)| l.iter())
    }
    pub fn trouver(&self, id: &str) -> Option<Rc<Ligne>> {
        let pays = catalogue::pays_de(id);
        self.0.iter().find(|(p, _)| *p == pays).and_then(|(_, l)| l.iter().find(|x| x.id == id).cloned())
    }
    pub fn a(&self, pays: &str) -> bool {
        self.0.iter().any(|(p, _)| p == pays)
    }
}

/// État partagé de l’application.
#[derive(Clone, Copy)]
pub struct Etat {
    pub meta: Signal<Option<Rc<Meta>>>,
    pub index: Signal<Index>,
    pub fiches: Signal<HashMap<String, Rc<HashMap<String, Rc<Fiche>>>>>,
    /// Champs du planning et des courses, par pays (`<CC>.planning.json`).
    pub planning: Signal<HashMap<String, Rc<Vec<cuisine_coeur::recette::Recette>>>>,
    pub erreur: Signal<Option<String>>,
    pub requete: Signal<String>,
    pub theme: Signal<theme::Theme>,
}

impl Etat {
    /// Recettes d’un pays pour le planning et les courses, téléchargées une fois.
    pub async fn recettes_de(self, pays: &str) -> Result<Rc<Vec<cuisine_coeur::recette::Recette>>, String> {
        if let Some(r) = self.planning.peek().get(pays) {
            return Ok(r.clone());
        }
        while self.meta.peek().is_none() && self.erreur.peek().is_none() {
            crate::ecrans::fiche::dormir(50).await;
        }
        let meta = self.meta.peek().clone().ok_or("catalogue indisponible")?;
        let texte = catalogue::telecharger(&catalogue::adresse(&meta, &format!("{pays}.planning.json"))).await?;
        let recettes: Vec<cuisine_coeur::recette::Recette> = serde_json::from_str(&texte).map_err(|e| e.to_string())?;
        let recettes = Rc::new(recettes);
        let mut signal = self.planning;
        signal.write().insert(pays.to_owned(), recettes.clone());
        Ok(recettes)
    }

    /// Recettes de plusieurs pays, dans l’ordre du catalogue.
    pub async fn recettes_des(self, pays: &[String]) -> Result<Vec<cuisine_coeur::recette::Recette>, String> {
        let mut toutes = Vec::new();
        for p in pays {
            toutes.extend(self.recettes_de(p).await?.iter().cloned());
        }
        Ok(toutes)
    }

    /// Fiches complètes d’un pays, téléchargées une fois.
    pub async fn fiches_de(self, pays: &str) -> Result<Rc<HashMap<String, Rc<Fiche>>>, String> {
        if let Some(f) = self.fiches.peek().get(pays) {
            return Ok(f.clone());
        }
        let meta = self.meta.peek().clone().ok_or("catalogue pas encore chargé")?;
        let texte = catalogue::telecharger(&catalogue::adresse(&meta, &format!("{pays}.fiches.json"))).await?;
        let fiches = Rc::new(catalogue::lire_fiches(&texte)?);
        let mut signal = self.fiches;
        signal.write().insert(pays.to_owned(), fiches.clone());
        Ok(fiches)
    }
}

/// Pays chargé en premier : celui du compte ou du mode découverte de cet appareil.
fn pays_prefere() -> String {
    let lire = |cle: &str| web_sys::window()?.local_storage().ok()??.get_item(cle).ok()?;
    let depuis = |texte: Option<String>, chemin: &[&str]| -> Option<String> {
        let mut v: serde_json::Value = serde_json::from_str(&texte?).ok()?;
        for c in chemin {
            v = v.get(*c)?.clone();
        }
        v.as_str().map(str::to_owned)
    };
    depuis(lire("cuisine.account.context.v1"), &["serverSnapshot", "activeCountry"])
        .or_else(|| depuis(lire("meshi.guest.v1"), &["activeCountry"]))
        .unwrap_or_else(|| "JP".into())
}

#[component]
fn App() -> Element {
    let meta = use_signal(|| None::<Rc<Meta>>);
    let index = use_signal(Index::default);
    let fiches = use_signal(HashMap::new);
    let planning = use_signal(HashMap::new);
    let erreur = use_signal(|| None::<String>);
    let requete = use_signal(String::new);
    let theme = use_signal(theme::lire);
    use_context_provider(|| Etat { meta, index, fiches, planning, erreur, requete, theme });
    compte::fournir();
    let filtres = use_signal(ecrans::explorer::Filtres::default);
    let defilement = use_signal(|| 0);
    let panneau = use_signal(|| false);
    use_context_provider(|| ecrans::explorer::EtatExplorer { filtres, defilement, panneau });
    use_future(move || async move {
        let (mut meta, mut index, mut erreur) = (meta, index, erreur);
        let m = match catalogue::charger_meta().await {
            Ok(m) => m,
            Err(e) => return erreur.set(Some(e)),
        };
        meta.set(Some(m.clone()));
        let prefere = pays_prefere();
        let mut ordre: Vec<String> = m.ordre.clone();
        if let Some(i) = ordre.iter().position(|p| *p == prefere) {
            let p = ordre.remove(i);
            ordre.insert(0, p);
        }
        let mut charges: Vec<(String, Rc<Vec<Rc<Ligne>>>)> = Vec::new();
        for pays in ordre {
            match catalogue::telecharger(&catalogue::adresse(&m, &format!("{pays}.index.json"))).await.and_then(|t| catalogue::lire_index(&t, &m)) {
                Ok(lignes) => {
                    charges.push((pays, Rc::new(lignes)));
                    // Gardés dans l’ordre du catalogue, quel que soit l’ordre d’arrivée.
                    charges.sort_by_key(|(p, _)| m.ordre.iter().position(|x| x == p));
                    index.set(Index(Rc::new(charges.clone())));
                }
                Err(e) => erreur.set(Some(format!("{} : {e}", m.nom(&pays)))),
            }
        }
        marquer("cuisine-catalogue-pret");
        // Hors ligne : toutes les fiches sont téléchargées en arrière-plan (le service worker les
        // garde) pour que chaque recette, le planning et les courses restent lisibles sans réseau.
        crate::ecrans::fiche::dormir(3000).await;
        for pays in m.ordre.iter() {
            let _ = catalogue::telecharger(&catalogue::adresse(&m, &format!("{pays}.fiches.json"))).await;
        }
    });
    rsx! { Router::<Route> {} }
}

pub(crate) fn icone(nom: &str) -> Element {
    rsx! {
        svg {
            class: "ic", view_box: "0 0 24 24", fill: "none", stroke: "currentColor", stroke_width: "2",
            stroke_linecap: "round", stroke_linejoin: "round", "aria-hidden": "true",
            dangerous_inner_html: icones::trace(nom),
        }
    }
}

const ONGLETS: [(&str, &str); 5] = [("Accueil", "maison"), ("Explorer", "loupe"), ("Planning", "agenda"), ("Courses", "panier"), ("Profil", "profil")];

fn route_onglet(i: usize) -> Route {
    match i {
        0 => Route::Accueil {},
        1 => Route::Explorer {},
        2 => Route::Planning {},
        3 => Route::Courses {},
        _ => Route::Profil {},
    }
}

#[component]
fn Cadre() -> Element {
    let route = use_route::<Route>();
    let compte = compte::use_compte();
    let navigateur = use_navigator();
    use_effect(|| marquer("cuisine-interface-utilisable"));
    // Un visiteur (ni compte ni mode découverte) arrive sur l’écran d’accueil du compte (maquette 34) ;
    // Explorer et les recettes ouvertes par un lien restent lisibles sans compte.
    let sur_accueil = matches!(route, Route::Accueil {});
    use_effect(move || {
        if sur_accueil && (compte.pret)() && compte.utilisateur.read().is_none() {
            navigateur.replace(Route::Connexion {});
        }
    });
    let actif = match route {
        Route::Accueil {} => 0,
        Route::Explorer {} | Route::FicheRecette { .. } | Route::AncienLien { .. } => 1,
        Route::Planning {} => 2,
        Route::Courses {} => 3,
        _ => 4,
    };
    rsx! {
        div { class: "app",
            nav { class: "cote", "aria-label": "Navigation principale",
                span { class: "marque", "cuisine commune" }
                for (i, (nom, ic)) in ONGLETS.iter().enumerate() {
                    Link {
                        to: route_onglet(i),
                        class: if i == actif { "lien actif" } else { "lien" },
                        "aria-current": if i == actif { "page" } else { "false" },
                        {icone(ic)}
                        span { "{nom}" }
                    }
                }
                Link { to: Route::Notifications {}, class: if matches!(route, Route::Notifications {}) { "lien actif" } else { "lien" }, {icone("coeur")} span { "Notifications" } }
                Link { to: crate::creation::adresse("publication", None), class: "lien", {icone("ajouter")} span { "Créer" } }
                span { class: "vide" }
                Link { to: Route::Parametres {}, class: "lien", {icone("menu")} span { "Plus" } }
            }
            main { class: "contenu", Outlet::<Route> {} }
            nav { class: "barre", "aria-label": "Navigation principale",
                for (i, (nom, ic)) in ONGLETS.iter().enumerate() {
                    Link {
                        to: route_onglet(i),
                        class: if i == actif { "onglet actif" } else { "onglet" },
                        "aria-label": *nom,
                        "aria-current": if i == actif { "page" } else { "false" },
                        {icone(ic)}
                    }
                }
            }
        }
    }
}

/// Barre du haut d’un écran secondaire : retour, titre, action facultative.
#[component]
pub fn Haut(titre: String, #[props(default)] retour: bool, #[props(default)] marque: bool, children: Element) -> Element {
    let navigateur = use_navigator();
    rsx! {
        header { class: "haut",
            if retour {
                button { class: "bouton-icone", "aria-label": "Retour", onclick: move |_| {
                    // Arrivé directement sur la page (lien partagé) : retour vers Explorer.
                    let profondeur = web_sys::window().and_then(|w| w.history().ok()).and_then(|h| h.length().ok()).unwrap_or(1);
                    if profondeur > 1 { navigateur.go_back() } else { navigateur.replace(Route::Explorer {}); }
                }, {icone("retour")} }
            } else {
                span { class: "bouton-icone" }
            }
            h1 { class: if marque { "marque" } else { "titre" }, "{titre}" }
            span { class: "actions", {children} }
        }
    }
}

#[component]
fn Introuvable(reste: Vec<String>) -> Element {
    rsx! {
        div { class: "app seule",
            div { class: "message-plein",
                h2 { "Page introuvable" }
                p { "Cette adresse ne correspond à aucun écran." }
                Link { to: Route::Accueil {}, class: "btn p", "Revenir à l’accueil" }
            }
        }
    }
}
