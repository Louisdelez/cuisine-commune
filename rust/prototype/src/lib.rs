//! Cuisine Commune — prototype de l’interface en Rust (Dioxus web), étape 2 de la refonte.
//!
//! Ce qu’il doit prouver avant d’engager la suite : cinq onglets avec une adresse par écran et
//! le bouton retour, une grille de 23 200 plats qui défile sans à-coups, la recherche, la
//! relecture des données de l’application actuelle, l’appareil photo, l’écran allumé, le respect
//! de la politique de sécurité, et un fichier hors ligne qui remplace l’actuel sans rien perdre.
mod appareil;
mod catalogue;
mod recherche;

use catalogue::{Catalogue, Recette, MOMENTS};
use dioxus::prelude::*;
use std::rc::Rc;
use wasm_bindgen::prelude::*;

#[wasm_bindgen(start)]
pub fn start() {
    console_error_panic_hook::set_once();
    marquer("cuisine-wasm-demarre");
    // Historique du navigateur : une adresse par écran, et le bouton retour du téléphone ferme
    // ce qui est ouvert au lieu de quitter l’application.
    let historique: Rc<dyn dioxus::history::History> = Rc::new(dioxus::web::WebHistory::default());
    dioxus::web::launch::launch_cfg(App, dioxus::web::Config::new().rootname("main").history(historique));
}

fn marquer(nom: &str) {
    if let Some(p) = web_sys::window().and_then(|w| w.performance()) {
        let _ = p.mark(nom);
    }
}

fn element(id: &str) -> Option<web_sys::Element> {
    web_sys::window()?.document()?.get_element_by_id(id)
}

#[derive(Routable, Clone, PartialEq, Debug)]
enum Route {
    #[layout(Cadre)]
    #[route("/")]
    Accueil {},
    #[route("/explorer")]
    Explorer {},
    #[route("/planning")]
    Planning {},
    #[route("/courses")]
    Courses {},
    #[route("/profil")]
    Profil {},
    #[route("/recette/:id")]
    Fiche { id: String },
}

/// État partagé : le catalogue (chargé après le premier affichage) et la recherche d’Explorer.
#[derive(Clone, Copy)]
struct Etat {
    catalogue: Signal<Option<Rc<Catalogue>>>,
    erreur: Signal<Option<String>>,
    requete: Signal<String>,
}

#[component]
fn App() -> Element {
    let catalogue = use_signal(|| None::<Rc<Catalogue>>);
    let erreur = use_signal(|| None::<String>);
    let requete = use_signal(String::new);
    use_context_provider(|| Etat { catalogue, erreur, requete });
    // Le cadre s’affiche tout de suite ; le catalogue arrive ensuite, sans bloquer l’écran.
    use_future(move || async move {
        let mut catalogue = catalogue;
        let mut erreur = erreur;
        match catalogue::charger().await {
            Ok(c) => {
                catalogue.set(Some(c));
                marquer("cuisine-catalogue-pret");
            }
            Err(e) => erreur.set(Some(e)),
        }
    });
    rsx! { Router::<Route> {} }
}

const ONGLETS: [(&str, &str); 5] = [("Accueil", "maison"), ("Explorer", "loupe"), ("Planning", "agenda"), ("Courses", "panier"), ("Profil", "profil")];

fn icone(nom: &str) -> Element {
    // Icônes Lucide (tracés repris de lucide-react, licence ISC).
    let chemin = match nom {
        "maison" => "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8 M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
        "loupe" => "m21 21-4.34-4.34 M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z",
        "agenda" => "M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
        "panier" => "m15 11-1 9 M19 11l-4-7 M2 11h20 M3.5 11l1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4 M4.5 15.5h15 M5 11l4-7 M9 11l1 9",
        "profil" => "M18 20a6 6 0 0 0-12 0 M12 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z",
        "retour" => "m15 18-6-6 6-6",
        "plus" => "M5 12h14 M12 5v14",
        "coeur" => "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5",
        _ => "",
    };
    rsx! {
        svg { class: "ic", view_box: "0 0 24 24", fill: "none", stroke: "currentColor", stroke_width: "2", stroke_linecap: "round", stroke_linejoin: "round", "aria-hidden": "true",
            for d in chemin.split(" M").enumerate().map(|(i, p)| if i == 0 { p.to_owned() } else { format!("M{p}") }) {
                path { d: "{d}" }
            }
        }
    }
}

#[component]
fn Cadre() -> Element {
    let route = use_route::<Route>();
    use_effect(|| marquer("cuisine-interface-utilisable"));
    let actif = match route {
        Route::Accueil {} => 0,
        Route::Explorer {} | Route::Fiche { .. } => 1,
        Route::Planning {} => 2,
        Route::Courses {} => 3,
        Route::Profil {} => 4,
    };
    rsx! {
        div { class: "app",
            main { class: "contenu", Outlet::<Route> {} }
            nav { class: "barre", "aria-label": "Navigation principale",
                for (i, (nom, ic)) in ONGLETS.iter().enumerate() {
                    Link {
                        to: match i { 0 => Route::Accueil {}, 1 => Route::Explorer {}, 2 => Route::Planning {}, 3 => Route::Courses {}, _ => Route::Profil {} },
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

fn image_480(chemin: &str) -> String {
    chemin.replacen("/160/", "/480/", 1)
}

#[component]
fn Accueil() -> Element {
    let etat = use_context::<Etat>();
    let catalogue = etat.catalogue.read();
    let Some(catalogue) = catalogue.as_ref() else {
        return rsx! { Haut { titre: "cuisine commune" } p { class: "attente", "Chargement du fil…" } };
    };
    // Fil d’essai : une recette illustrée par pays, à tour de rôle (les pays sans images ne publient pas).
    let mut par_pays: Vec<&Recette> = Vec::new();
    for code in catalogue.pays.keys() {
        if let Some(r) = catalogue.recettes.iter().find(|r| &r.pays == code && !r.image.is_empty() && r.moments & 4 != 0) {
            par_pays.push(r);
        }
    }
    rsx! {
        Haut { titre: "cuisine commune" }
        div { class: "stories",
            for r in par_pays.iter() {
                div { key: "{r.pays}", class: "story",
                    span { class: "anneau", img { src: "/flags/{r.pays.to_lowercase()}.svg", alt: "" } }
                    span { class: "nom", "{catalogue.pays.get(&r.pays).cloned().unwrap_or_default()}" }
                }
            }
        }
        for r in par_pays.iter() {
            article { key: "{r.id}", class: "publication",
                header { img { class: "mini", src: "/flags/{r.pays.to_lowercase()}.svg", alt: "" } b { "cuisine.{r.pays.to_lowercase()}" } }
                Link { to: Route::Fiche { id: r.id.clone() },
                    img { class: "photo", src: "{image_480(&r.image)}", alt: "Photo de {r.titre}", loading: "lazy", decoding: "async" }
                }
                p { class: "legende", b { "cuisine.{r.pays.to_lowercase()} " } "{r.titre}" }
            }
        }
    }
}

#[component]
fn Haut(titre: String, retour: Option<bool>) -> Element {
    let navigateur = use_navigator();
    rsx! {
        header { class: "haut",
            if retour.unwrap_or(false) {
                button { class: "icone", "aria-label": "Retour", onclick: move |_| navigateur.go_back(), {icone("retour")} }
            } else {
                span { class: "icone", {icone("plus")} }
            }
            h1 { class: if titre == "cuisine commune" { "marque" } else { "titre" }, "{titre}" }
            span { class: "icone", {icone("coeur")} }
        }
    }
}

const TUILES_PAR_RANG: usize = 3;

#[component]
fn Explorer() -> Element {
    let etat = use_context::<Etat>();
    let mut requete = etat.requete;
    let mut pays = use_signal(|| None::<String>);
    let resultats = use_memo(move || {
        let debut = web_sys::window().and_then(|w| w.performance()).map_or(0.0, |p| p.now());
        let liste = etat.catalogue.read().as_ref().map(|c| c.chercher(&requete.read(), pays.read().as_deref())).unwrap_or_default();
        let duree = web_sys::window().and_then(|w| w.performance()).map_or(0.0, |p| p.now()) - debut;
        (Liste(Rc::new(liste)), duree)
    });
    let catalogue = etat.catalogue.read();
    let Some(catalogue) = catalogue.as_ref() else {
        return rsx! { p { class: "attente", if let Some(e) = etat.erreur.read().as_ref() { "Catalogue indisponible : {e}" } else { "Chargement des 23 200 recettes…" } } };
    };
    let (liste, duree) = resultats.read().clone();
    rsx! {
        div { class: "explorer",
            input {
                class: "recherche", r#type: "search", value: "{requete}", placeholder: "Rechercher une recette, un pays",
                "aria-label": "Rechercher une recette",
                oninput: move |e| requete.set(e.value()),
            }
            div { class: "puces",
                button { class: if pays.read().is_none() { "puce actif" } else { "puce" }, onclick: move |_| pays.set(None), "Tous les pays" }
                for (code, nom) in catalogue.pays.iter() {
                    button {
                        key: "{code}",
                        class: if pays.read().as_deref() == Some(code.as_str()) { "puce actif" } else { "puce" },
                        onclick: { let code = code.clone(); move |_| pays.set(Some(code.clone())) },
                        "{nom}"
                    }
                }
            }
            p { class: "compte", "{liste.0.len()} recettes · recherche en {duree:.1} ms" }
            Grille { liste, catalogue: CatalogueRef(catalogue.clone()) }
        }
    }
}

/// Résultats d’une recherche (comparés par adresse : pas de comparaison de 23 200 éléments).
#[derive(Clone)]
struct Liste(Rc<Vec<usize>>);
impl PartialEq for Liste {
    fn eq(&self, other: &Self) -> bool { Rc::ptr_eq(&self.0, &other.0) }
}
#[derive(Clone)]
struct CatalogueRef(Rc<Catalogue>);
impl PartialEq for CatalogueRef {
    fn eq(&self, other: &Self) -> bool { Rc::ptr_eq(&self.0, &other.0) }
}

/// Grille fenêtrée : seuls les rangs visibles (plus deux de marge) existent dans la page, et elle
/// ne se redessine que quand le premier rang visible change, pas à chaque pixel de défilement.
#[component]
fn Grille(liste: Liste, catalogue: CatalogueRef) -> Element {
    let mut fenetre = use_signal(|| (0usize, 0usize, 125.0f64));
    let liste_effet = liste.clone();
    let mut mesurer = move |rangs: usize| {
        if let Some(e) = element("grille") {
            let tuile = (e.client_width() as f64 / TUILES_PAR_RANG as f64).max(1.0);
            let haut = e.scroll_top() as f64;
            let premier = ((haut / tuile).floor() as usize).saturating_sub(2);
            let dernier = (((haut + e.client_height() as f64) / tuile).ceil() as usize + 2).min(rangs);
            let nouvelle = (premier, dernier, tuile);
            if *fenetre.peek() != nouvelle {
                fenetre.set(nouvelle);
            }
        }
    };
    use_effect(use_reactive!(|liste_effet| {
        if let Some(e) = element("grille") { e.set_scroll_top(0); }
        mesurer(liste_effet.0.len().div_ceil(TUILES_PAR_RANG));
    }));
    let rangs = liste.0.len().div_ceil(TUILES_PAR_RANG);
    let (premier, dernier, tuile) = fenetre();
    let visibles: Vec<(usize, &Recette)> = (premier * TUILES_PAR_RANG..(dernier * TUILES_PAR_RANG).min(liste.0.len()))
        .map(|i| (i, &catalogue.0.recettes[liste.0[i]]))
        .collect();
    rsx! {
        div { id: "grille", class: "grille", onscroll: move |_| mesurer(rangs),
            div { class: "grille-espace", style: "height:{rangs as f64 * tuile}px",
                for (i, r) in visibles {
                    Link {
                        key: "{r.id}",
                        to: Route::Fiche { id: r.id.clone() },
                        class: if r.image.is_empty() { "tuile sans-image" } else { "tuile" },
                        style: "transform:translate({(i % TUILES_PAR_RANG) as f64 * tuile}px,{(i / TUILES_PAR_RANG) as f64 * tuile}px);width:{tuile}px;height:{tuile}px",
                        if !r.image.is_empty() { img { src: "{r.image}", alt: "", loading: "lazy", decoding: "async" } }
                        img { class: "drapeau", src: "/flags/{r.pays.to_lowercase()}.svg", alt: "" }
                        span { "{r.titre}" }
                    }
                }
            }
        }
    }
}

#[component]
fn Fiche(id: String) -> Element {
    let etat = use_context::<Etat>();
    let mut message = use_signal(String::new);
    let catalogue = etat.catalogue.read();
    let Some(r) = catalogue.as_ref().and_then(|c| c.recettes.iter().find(|r| r.id == id)) else {
        return rsx! { Haut { titre: "Recette", retour: true } p { class: "attente", "Chargement…" } };
    };
    let nom_pays = catalogue.as_ref().and_then(|c| c.pays.get(&r.pays).cloned()).unwrap_or_default();
    let moments: Vec<&str> = MOMENTS.iter().enumerate().filter(|(i, _)| r.moments & (1 << i) != 0).map(|(_, m)| *m).collect();
    rsx! {
        Haut { titre: "Recette", retour: true }
        if r.image.is_empty() { div { class: "visuel sans-image" } } else { img { class: "visuel", src: "{image_480(&r.image)}", alt: "Photo de {r.titre}" } }
        div { class: "fiche",
            h2 { "{r.titre}" }
            p { class: "faits", img { src: "/flags/{r.pays.to_lowercase()}.svg", alt: "" } "{nom_pays} · {r.minutes} min · {r.categorie}" }
            p { class: "faits", "{moments.join(\" · \")}" }
            div { class: "boutons",
                button { class: "bouton principal", "Planifier" }
                button { class: "bouton", "Courses" }
                button {
                    class: "bouton",
                    onclick: move |_| async move {
                        match appareil::garder_ecran_allume().await {
                            Ok(()) => message.set("Mode cuisine : l’écran reste allumé.".into()),
                            Err(e) => message.set(e),
                        }
                    },
                    "Cuisiner"
                }
            }
            if !message.read().is_empty() { p { class: "note", "{message}" } }
        }
    }
}

#[component]
fn Planning() -> Element {
    let etat = use_context::<Etat>();
    let releve = use_signal(appareil::relire);
    let catalogue = etat.catalogue.read();
    let creneaux = appareil::creneaux_de_la_semaine();
    let titre = |id: &str| catalogue.as_ref().and_then(|c| c.recettes.iter().find(|r| r.id == id).map(|r| r.titre.clone())).unwrap_or_else(|| id.to_owned());
    rsx! {
        Haut { titre: "Planning" }
        if creneaux.is_empty() {
            p { class: "attente", "Aucun repas prévu cette semaine sur cet appareil ({releve.read().semaines} semaines enregistrées au total)." }
        }
        for (jour, repas, id) in creneaux.iter() {
            div { key: "{jour}{repas}", class: "repas",
                span { class: "jour", "{jour}" }
                span { class: "moment", "{repas}" }
                b { "{titre(id)}" }
            }
        }
    }
}

#[component]
fn Courses() -> Element {
    rsx! {
        Haut { titre: "Courses" }
        p { class: "attente", "Écran construit au lot 4 de l’étape 5. Le prototype vérifie le cadre, la grille, la recherche et les données." }
    }
}

#[component]
fn Profil() -> Element {
    let etat = use_context::<Etat>();
    let releve = use_signal(appareil::relire);
    let mut camera = use_signal(|| String::new());
    let mut photo = use_signal(String::new);
    let releve = releve.read();
    let memoire = wasm_bindgen::memory().dyn_into::<js_sys::WebAssembly::Memory>().map(|m| m.buffer().dyn_into::<js_sys::ArrayBuffer>().map(|b| b.byte_length()).unwrap_or(0)).unwrap_or(0);
    let preparation = etat.catalogue.read().as_ref().map_or(0.0, |c| c.preparation_ms);
    rsx! {
        Haut { titre: "Profil" }
        section { class: "bloc",
            h3 { "Données de l’appareil relues" }
            p { if let Some(nom) = &releve.compte { "Compte : {nom}" } else { "Aucun compte connecté sur cet appareil." } }
            p { "{releve.favoris} favoris · {releve.semaines} semaines de planning · {releve.notes} notes · {releve.changements_en_attente} changements en attente · {releve.stories_vues} stories vues" }
            ul { class: "cles",
                for (cle, presente, taille) in releve.cles.iter() {
                    li { key: "{cle}", class: if *presente { "presente" } else { "" }, code { "{cle}" } if *presente { " · {taille} car." } else { " · absente" } }
                }
            }
        }
        section { class: "bloc",
            h3 { "Appareil photo" }
            video { id: "camera", autoplay: true, playsinline: true, muted: true }
            div { class: "boutons",
                button { class: "bouton principal", onclick: move |_| async move {
                    match appareil::ouvrir_camera("camera").await { Ok(()) => camera.set("Caméra ouverte.".into()), Err(e) => camera.set(e) }
                }, "Ouvrir" }
                button { class: "bouton", onclick: move |_| match appareil::photographier("camera") { Ok(url) => { photo.set(url); appareil::fermer_camera("camera"); camera.set("Photo prise, caméra fermée.".into()) } Err(e) => camera.set(e) }, "Prendre la photo" }
            }
            if !camera.read().is_empty() { p { class: "note", "{camera}" } }
            if !photo.read().is_empty() { img { class: "apercu", src: "{photo}", alt: "Photo prise" } }
            label { class: "bouton", "Photothèque ou appareil du téléphone"
                input { r#type: "file", accept: "image/*", capture: "environment", class: "cache" }
            }
        }
        section { class: "bloc",
            h3 { "Mesures" }
            p { "Préparation du catalogue : {preparation:.0} ms · mémoire WebAssembly : {memoire / 1_048_576} Mo" }
        }
    }
}

use wasm_bindgen::JsCast;
