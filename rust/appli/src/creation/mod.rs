//! Création (étape 5, lot 6 ; maquettes 13 à 16) : panneau « Créer », appareil photo en direct,
//! story et publication, partage en story depuis une fiche.
//!
//! Parcours validé par Louis le 6 décembre 2026 et repris de `SocialStoryComposer` : appareil
//! photo (caméra arrière par défaut, retournement, flash s’il existe, photothèque en bas à gauche,
//! onglets PUBLICATION / STORY), repli sur l’appareil photo du système (`input capture`) si la
//! caméra est refusée ou absente. Story : aperçu 9:16, sticker recette, légende, copie de la note
//! personnelle seulement avec un consentement explicite (désactivé par défaut), « Votre story ».
//! Publication : « Nouvelle publication » → « Suivant » → légende, recette liée → « Partager ».
//! La photo est recadrée dans le navigateur au format exigé par le serveur (`photo.rs`).
mod photo;

use crate::api::{appeler, Methode};
use crate::catalogue::Ligne;
use crate::compte::{use_compte, Compte};
use crate::ecrans::fiche::dormir;
use crate::{element, Etat, Route};
use dioxus::core::spawn_forever;
use dioxus::router::Navigator;
use dioxus::prelude::*;
use photo::{Format, Photo, Source};
use serde_json::{json, Value};
use std::cell::{Cell, RefCell};
use std::rc::Rc;
use wasm_bindgen::JsCast;

const VIDEO: &str = "creer-video";
const FICHIER_CAMERA: &str = "creer-fichier-camera";
const FICHIER_GALERIE: &str = "creer-fichier-galerie";
const PUBLIC: &str = "Visible par tout le monde, même sans compte.";

thread_local! {
    /// Numéro de la dernière ouverture de caméra : une réponse tardive d’une ouverture
    /// abandonnée (écran quitté, caméra retournée) est aussitôt arrêtée.
    static GENERATION: Cell<u32> = const { Cell::new(0) };
    /// Flux de la caméra en cours (lampe, arrêt).
    static FLUX: RefCell<Option<web_sys::MediaStream>> = const { RefCell::new(None) };
}

/// Panneau « Créer » (maquette 13) ouvert.
static PANNEAU: GlobalSignal<bool> = Signal::global(|| false);

/// Ouvre le panneau « Créer » (le « + » en haut à gauche de l’accueil).
pub fn ouvrir_panneau() {
    *PANNEAU.write() = true;
}

/// Ouvre l’appareil photo de la story, avec une recette déjà liée (fiche) ou sans. La recette
/// est dans l’adresse (`/creer/story?recette=<id>`) : elle reste liée après un rechargement.
pub fn creer_story(navigateur: Navigator, recette: Option<String>) {
    navigateur.push(adresse("story", recette.as_deref()));
}

/// Adresse de création : `/creer/<genre>`, ou `/creer/<genre>?recette=<id>` avec une recette liée
/// (écrite à la main : la route mettrait un « ? » seul au bout de l’adresse sans recette).
pub fn adresse(genre: &str, recette: Option<&str>) -> String {
    match recette {
        Some(r) => {
            let code: String = r.bytes().map(|b| if b.is_ascii_alphanumeric() || b == b'-' || b == b'_' { char::from(b).to_string() } else { format!("%{b:02X}") }).collect();
            format!("/creer/{genre}?recette={code}")
        }
        None => format!("/creer/{genre}"),
    }
}

/// Recette de l’adresse : un identifiant de recette (`jp-001-…`), sinon rien.
fn recette_de_l_adresse(recette: Option<&String>) -> Option<String> {
    recette
        .map(|r| r.trim())
        .filter(|r| (5..=200).contains(&r.len()) && r.as_bytes()[2] == b'-' && r.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-'))
        .map(str::to_owned)
}

fn nouvelle_generation() -> u32 {
    GENERATION.with(|g| {
        g.set(g.get().wrapping_add(1));
        g.get()
    })
}

fn generation() -> u32 {
    GENERATION.with(Cell::get)
}

fn arreter_camera() {
    if let Some(flux) = FLUX.with(|f| f.borrow_mut().take()) {
        crate::appareil::arreter(&flux);
    }
    crate::appareil::fermer_camera(VIDEO);
}

fn cliquer(id: &str) {
    if let Some(e) = element(id).and_then(|e| e.dyn_into::<web_sys::HtmlElement>().ok()) {
        e.click();
    }
}

fn fermer(navigateur: Navigator) {
    let profondeur = web_sys::window().and_then(|w| w.history().ok()).and_then(|h| h.length().ok()).unwrap_or(1);
    if profondeur > 1 {
        navigateur.go_back();
    } else {
        navigateur.replace(Route::Accueil {});
    }
}

/// Touche Échap écoutée sur toute la fenêtre tant que le composant est affiché.
fn use_echap(mut action: impl FnMut() + 'static) {
    let rappel = use_hook(move || {
        let c = wasm_bindgen::closure::Closure::<dyn FnMut(wasm_bindgen::JsValue)>::new(move |e: wasm_bindgen::JsValue| {
            if js_sys::Reflect::get(&e, &"key".into()).ok().and_then(|k| k.as_string()).as_deref() == Some("Escape") {
                action();
            }
        });
        if let Some(w) = web_sys::window() {
            let _ = w.add_event_listener_with_callback("keydown", c.as_ref().unchecked_ref());
        }
        Rc::new(c)
    });
    use_drop(move || {
        if let Some(w) = web_sys::window() {
            let _ = w.remove_event_listener_with_callback("keydown", rappel.as_ref().as_ref().unchecked_ref());
        }
    });
}

fn drapeau(pays: &str) -> String {
    format!("/flags/{}.svg", pays.to_lowercase())
}

fn initiale(nom: &str) -> String {
    nom.trim().chars().next().map(|c| c.to_uppercase().collect()).unwrap_or_else(|| "?".into())
}

/// Note personnelle du compte pour cette recette (vide s’il n’y en a pas).
fn note_personnelle(compte: &Compte, recette: &str) -> String {
    compte.lire("recipeNotes").and_then(|n| n.get(recette).and_then(Value::as_str).map(|s| s.trim().to_owned())).unwrap_or_default()
}

/// Icônes Lucide (licence ISC) propres à la création, en plus de celles de `crate::icones`.
fn trace(nom: &str) -> &'static str {
    match nom {
        "appareil" => r#"<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/>"#,
        "photos" => r#"<path d="m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16"/><path d="M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2"/><circle cx="13" cy="7" r="1" fill="currentColor"/><rect x="8" y="2" width="14" height="14" rx="2"/>"#,
        "retourner" => r#"<path d="M11 19H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/><path d="M13 5h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5"/><circle cx="12" cy="12" r="3"/><path d="m18 22-3-3 3-3"/><path d="m6 2 3 3-3 3"/>"#,
        "flash" => r#"<path d="M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z"/>"#,
        "sans_flash" => r#"<path d="M10.768 5.111 13.44 2.44a1.5 1.5 0 012.474 1.561l-1.633 4.625"/><path d="m18.889 13.232.672-.672A1.5 1.5 0 0018.5 10h-2.844"/><path d="m2 2 20 20"/><path d="m7.94 7.94-3.5 3.499A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l5.5-5.5"/>"#,
        "roue" => r#"<path d="M21 12a9 9 0 1 1-6.219-8.56"/>"#,
        "cle" => r#"<circle cx="12" cy="16" r="1"/><rect x="3" y="10" width="18" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/>"#,
        "grille3" => r#"<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/>"#,
        autre => crate::icones::trace(autre),
    }
}

fn ico(nom: &str) -> Element {
    let classe = if nom == "roue" { "ic tourne" } else { "ic" };
    rsx! {
        svg {
            class: "{classe}", view_box: "0 0 24 24", fill: "none", stroke: "currentColor", stroke_width: "2",
            stroke_linecap: "round", stroke_linejoin: "round", "aria-hidden": "true",
            dangerous_inner_html: trace(nom),
        }
    }
}

#[derive(Clone, Copy, PartialEq, Debug)]
enum Genre {
    Story,
    Publication,
}

impl Genre {
    fn de(texte: &str) -> Self {
        if texte == "publication" { Genre::Publication } else { Genre::Story }
    }
    fn format(self) -> Format {
        match self {
            Genre::Story => photo::STORY,
            Genre::Publication => photo::PUBLICATION,
        }
    }
    fn nom(self) -> &'static str {
        match self {
            Genre::Story => "story",
            Genre::Publication => "publication",
        }
    }
}

#[derive(Clone, Copy, PartialEq, Debug)]
enum Etape {
    Camera,
    /// Story : retouche (sticker, légende) ; publication : aperçu 4:5 avant « Suivant ».
    Retouche,
    /// Publication : légende et recette liée avant « Partager ».
    Details,
}

#[derive(Clone, Copy, PartialEq, Debug)]
enum EtatCamera {
    Ouverture,
    Prete,
    Refusee,
    Indisponible,
}

/// `/creer/story` ou `/creer/publication`, plein écran ; `?recette=<id>` : recette liée.
#[component]
pub fn Creer(genre: String, recette: Option<String>) -> Element {
    let compte = use_compte();
    if *compte.connecte.read() {
        rsx! { Createur { genre, recette } }
    } else {
        rsx! { Invitation {} }
    }
}

/// Sans compte (personne ou mode découverte) : invitation à se connecter.
#[component]
fn Invitation() -> Element {
    let navigateur = use_navigator();
    rsx! {
        div { class: "creer creer-invite", "data-creer-invite": "",
            header { class: "creer-tete",
                button { class: "rond", "aria-label": "Fermer", onclick: move |_| fermer(navigateur), {ico("fermer")} }
                h2 { "Créer" }
                span { class: "rond" }
            }
            div { class: "message-plein",
                {ico("appareil")}
                h2 { "Connectez-vous pour publier" }
                p { "Stories et publications sont liées à votre compte. Sans compte, vous pouvez tout regarder." }
                Link { to: Route::Connexion {}, class: "btn p big", "Se connecter" }
            }
        }
    }
}

#[component]
fn Createur(genre: String, recette: Option<String>) -> Element {
    let etat = use_context::<Etat>();
    let compte = use_compte();
    let navigateur = use_navigator();
    let mut mode = use_signal(|| Genre::de(&genre));
    use_effect(use_reactive!(|genre| mode.set(Genre::de(&genre))));
    let mut etape = use_signal(|| Etape::Camera);
    let mut face = use_signal(|| "environment");
    let mut camera = use_signal(|| EtatCamera::Ouverture);
    let mut tentative = use_signal(|| 0u32);
    let mut torche_dispo = use_signal(|| false);
    let mut torche = use_signal(|| false);
    let mut declic = use_signal(|| 0u32);
    let mut photo = use_signal(|| None::<Photo>);
    let mut erreur = use_signal(|| None::<String>);
    let mut traitement = use_signal(|| false);
    let mut sequence = use_signal(|| 0u32);
    let mut legende = use_signal(String::new);
    let recette_adresse = recette_de_l_adresse(recette.as_ref());
    let mut recette = use_signal(|| recette_adresse.clone());
    // Adresse changée de l’extérieur (retour, lien) : la recette suit.
    use_effect(use_reactive!(|recette_adresse| if *recette.peek() != recette_adresse { recette.set(recette_adresse) }));
    // Et l’inverse : le genre et la recette choisis sont gardés dans l’adresse (rechargement).
    use_effect(move || {
        let (genre, recette) = (mode().nom(), recette());
        if dioxus::router::router().current::<Route>() != (Route::Creer { genre: genre.into(), recette: recette.clone() }) {
            navigateur.replace(adresse(genre, recette.as_deref()));
        }
    });
    // Recette inconnue (lien abîmé, recette retirée) : oubliée dès que son pays est chargé.
    use_effect(move || {
        let Some(id) = recette() else { return };
        let pays = crate::catalogue::pays_de(&id);
        let index = etat.index.read();
        let inconnu = match etat.meta.read().as_ref() {
            Some(m) => !m.ordre.contains(&pays) || (index.a(&pays) && index.trouver(&id).is_none()),
            None => false,
        };
        if inconnu {
            recette.set(None);
        }
    });
    let mut choisir = use_signal(|| false);
    let mut partager_note = use_signal(|| false);
    let mut envoi = use_signal(|| false);

    // Appareil photo en direct, seulement à l’étape de prise de vue.
    use_effect(move || {
        let e = etape();
        let f = face();
        let _ = tentative();
        arreter_camera();
        let numero = nouvelle_generation();
        if e != Etape::Camera {
            return;
        }
        camera.set(EtatCamera::Ouverture);
        torche_dispo.set(false);
        torche.set(false);
        // Hors de la portée du composant : une réponse tardive doit encore pouvoir être arrêtée.
        spawn_forever(async move {
            let resultat = crate::appareil::demander_camera(f).await;
            if generation() != numero {
                if let Ok(flux) = resultat {
                    crate::appareil::arreter(&flux);
                }
                return;
            }
            match resultat {
                Ok(flux) => {
                    if !crate::appareil::brancher(VIDEO, &flux) {
                        crate::appareil::arreter(&flux);
                        return;
                    }
                    torche_dispo.set(crate::appareil::torche_disponible(&flux));
                    FLUX.with(|x| *x.borrow_mut() = Some(flux));
                    camera.set(EtatCamera::Prete);
                }
                Err(crate::appareil::ErreurCamera::Refusee) => camera.set(EtatCamera::Refusee),
                Err(crate::appareil::ErreurCamera::Indisponible) => camera.set(EtatCamera::Indisponible),
            }
        });
    });
    use_drop(|| {
        nouvelle_generation();
        arreter_camera();
    });
    // Échap : ferme le choix de recette, sinon l’écran de création (où que soit le focus).
    use_echap(move || {
        if *choisir.peek() {
            choisir.set(false);
        } else if !*envoi.peek() {
            fermer(navigateur);
        }
    });

    let ligne: Option<Rc<Ligne>> = recette.read().as_deref().and_then(|id| etat.index.read().trouver(id));
    let note = ligne.as_ref().map(|l| note_personnelle(&compte, &l.id)).unwrap_or_default();
    let m = mode();
    let format = m.format();

    // Une photo (caméra ou fichier) devient l’aperçu au format du mode courant. Le numéro écarte
    // le résultat d’une préparation abandonnée (photo reprise entre-temps).
    let mut debut = move || {
        let numero = sequence() + 1;
        sequence.set(numero);
        traitement.set(true);
        erreur.set(None);
        numero
    };
    let accepter = move |numero: u32, source: Result<Source, String>| {
        spawn(async move {
            // Laisse l’écran afficher la préparation avant le recadrage (synchrone).
            dormir(16).await;
            let resultat = source.and_then(|s| photo::preparer(&s, mode.peek().format()));
            if *sequence.peek() != numero {
                return;
            }
            traitement.set(false);
            match resultat {
                Ok(p) => {
                    photo.set(Some(p));
                    etape.set(Etape::Retouche);
                }
                Err(e) => erreur.set(Some(e)),
            }
        });
    };

    let mut fichier_choisi = move |id: &'static str| {
        let Some(entree) = element(id).and_then(|e| e.dyn_into::<web_sys::HtmlInputElement>().ok()) else { return };
        let Some(fichier) = entree.files().and_then(|l| l.get(0)) else { return };
        entree.set_value("");
        let numero = debut();
        spawn(async move {
            let source = photo::decoder(&fichier).await;
            if *sequence.peek() == numero {
                accepter(numero, source);
            }
        });
    };

    let capturer = move |_| {
        let video = element(VIDEO).and_then(|e| e.dyn_into::<web_sys::HtmlVideoElement>().ok());
        match video {
            Some(video) if camera() == EtatCamera::Prete && video.video_width() > 0 => {
                declic += 1;
                // La caméra reste allumée jusqu’à l’aperçu : l’image est lue pendant la préparation.
                let numero = debut();
                accepter(numero, Ok(Source::Video { video, miroir: face() == "user" }));
            }
            // Caméra intégrée indisponible : l’appareil photo du système prend le relais.
            _ => cliquer(FICHIER_CAMERA),
        }
    };

    let basculer_torche = move |_| {
        let voulu = !torche();
        let Some(flux) = FLUX.with(|f| f.borrow().clone()) else { return };
        spawn(async move {
            if crate::appareil::regler_torche(&flux, voulu).await {
                torche.set(voulu);
            } else {
                torche_dispo.set(false);
            }
        });
    };

    let mut reprendre = move || {
        if envoi() {
            return;
        }
        sequence += 1;
        traitement.set(false);
        photo.set(None);
        erreur.set(None);
        etape.set(Etape::Camera);
    };

    let publier = move |_| {
        if envoi() || traitement() {
            return;
        }
        let Some(p) = photo() else { return };
        let Some(csrf) = compte.csrf() else {
            erreur.set(Some("Votre session a expiré. Reconnectez-vous pour publier.".into()));
            return;
        };
        let m = mode();
        let id = recette();
        let ligne = id.as_deref().and_then(|id| etat.index.peek().trouver(id));
        if id.is_some() && ligne.is_none() {
            erreur.set(Some("La recette liée est encore en chargement. Réessayez dans un instant.".into()));
            return;
        }
        let mut corps = json!({ "photoDataUrl": p.data_url, "caption": legende().trim() });
        if let Some(l) = ligne.as_ref() {
            corps["recipeId"] = l.id.clone().into();
            corps["recipeCountry"] = l.pays.clone().into();
            corps["recipeTitle"] = l.titre.clone().into();
            let note = note_personnelle(&compte, &l.id);
            // Copie de la note : seulement avec le consentement explicite (désactivé par défaut).
            if m == Genre::Story && partager_note() && !note.is_empty() {
                corps["sharedNote"] = note.into();
                corps["shareNoteConsent"] = true.into();
            }
        }
        envoi.set(true);
        erreur.set(None);
        spawn(async move {
            let (chemin, cle) = match m {
                Genre::Story => ("/api/social/stories", "story"),
                Genre::Publication => ("/api/social/posts", "post"),
            };
            match appeler(Methode::Post, chemin, Some(&corps), Some(&csrf)).await {
                Ok(v) => {
                    crate::social::ajouter_creation(m == Genre::Story, v.get(cle));
                    navigateur.replace(Route::Accueil {});
                }
                Err(e) => {
                    envoi.set(false);
                    erreur.set(Some(if e.hors_ligne() { "Pas de connexion : la publication n’a pas été envoyée. Réessayez une fois en ligne.".into() } else { e.message }));
                }
            }
        });
    };

    let e = etape();
    let classe_etape = match e {
        Etape::Camera => "camera",
        Etape::Retouche => "retouche",
        Etape::Details => "details",
    };
    let style = format!("--rl:{};--rh:{}", format.largeur, format.hauteur);
    let titre = match m {
        Genre::Story => "Créer une story",
        Genre::Publication => "Nouvelle publication",
    };
    let p = photo();
    let nom = compte.nom().unwrap_or_default();
    let ma_photo = crate::profil::use_ma_photo();
    let occupe = traitement() || envoi();

    rsx! {
        div {
            class: "creer creer-{m.nom()} etape-{classe_etape}",
            role: "dialog", "aria-modal": "true", "aria-label": titre, "aria-busy": "{occupe}",
            "data-creer-genre": m.nom(), "data-creer-etape": classe_etape,
            style: "{style}", tabindex: "-1",
            onmounted: move |e| async move { let _ = e.set_focus(true).await; },
            input { id: FICHIER_CAMERA, class: "creer-fichier", r#type: "file", accept: "image/*", "capture": "environment", tabindex: "-1",
                "aria-label": "Prendre une photo avec l’appareil photo", onchange: move |_| fichier_choisi(FICHIER_CAMERA) }
            input { id: FICHIER_GALERIE, class: "creer-fichier", r#type: "file", accept: "image/*", tabindex: "-1",
                "aria-label": "Choisir une photo dans la photothèque", onchange: move |_| fichier_choisi(FICHIER_GALERIE) }

            if let Some(texte) = erreur() {
                p { class: "creer-erreur", role: "alert", "{texte}" }
            }

            match (e, p.as_ref()) {
                (Etape::Camera, _) | (_, None) => rsx! {
                    div { class: "scene",
                        div { class: "viseur",
                            video { id: VIDEO, class: if face() == "user" { "miroir" } else { "" }, autoplay: true, muted: true, "playsinline": "true", "aria-hidden": "true" }
                            if camera() != EtatCamera::Prete {
                                div { class: "camera-message", "data-camera": "{camera():?}",
                                    if camera() == EtatCamera::Ouverture {
                                        p { {ico("roue")} "Ouverture de l’appareil photo…" }
                                    } else {
                                        {ico("appareil")}
                                        p {
                                            if camera() == EtatCamera::Refusee {
                                                "Autorisez l’accès à l’appareil photo dans les réglages du navigateur, ou utilisez l’appareil photo du téléphone."
                                            } else {
                                                "L’appareil photo intégré n’est pas disponible ici."
                                            }
                                        }
                                        div { class: "actions-camera",
                                            button { class: "btn", "data-camera-systeme": "", onclick: move |_| cliquer(FICHIER_CAMERA), "Ouvrir l’appareil photo" }
                                            if camera() == EtatCamera::Refusee {
                                                button { class: "btn", onclick: move |_| tentative += 1, "Réessayer" }
                                            }
                                        }
                                    }
                                }
                            }
                            if declic() > 0 {
                                span { key: "{declic}", class: "declic", "aria-hidden": "true" }
                            }
                            div { class: "creer-haut",
                                button { class: "rond", "aria-label": "Fermer", "data-fermer": "", onclick: move |_| fermer(navigateur), {ico("fermer")} }
                                if torche_dispo() {
                                    button { class: "rond", "aria-pressed": "{torche}", "aria-label": if torche() { "Éteindre le flash" } else { "Allumer le flash" }, onclick: basculer_torche,
                                        if torche() { {ico("flash")} } else { {ico("sans_flash")} }
                                    }
                                }
                            }
                            if let Some(l) = ligne.as_ref() {
                                div { class: "pastille-recette", "data-recette-liee": "{l.id}",
                                    img { src: drapeau(&l.pays), alt: "" }
                                    b { "{l.titre}" }
                                }
                            }
                        }
                    }
                    div { class: "commandes",
                        button { class: "galerie", "aria-label": "Ouvrir la photothèque", "data-phototheque": "", disabled: traitement(), onclick: move |_| cliquer(FICHIER_GALERIE), {ico("photos")} }
                        button { class: "declencheur", "aria-label": if m == Genre::Story { "Prendre la photo de la story" } else { "Prendre la photo de la publication" },
                            "data-declencheur": "", disabled: traitement(), onclick: capturer,
                            if traitement() { {ico("roue")} } else { span {} }
                        }
                        button { class: "retourner", "aria-label": "Changer de caméra", "data-retourner": "", disabled: camera() != EtatCamera::Prete || traitement(),
                            onclick: move |_| face.set(if face() == "environment" { "user" } else { "environment" }), {ico("retourner")} }
                    }
                    div { class: "modes", role: "tablist", "aria-label": "Type de contenu",
                        button { role: "tab", "aria-selected": "{m == Genre::Publication}", class: if m == Genre::Publication { "actif" } else { "" }, "data-mode": "publication",
                            onclick: move |_| mode.set(Genre::Publication), "Publication" }
                        button { role: "tab", "aria-selected": "{m == Genre::Story}", class: if m == Genre::Story { "actif" } else { "" }, "data-mode": "story",
                            onclick: move |_| mode.set(Genre::Story), "Story" }
                    }
                },
                (Etape::Retouche, Some(p)) if m == Genre::Story => rsx! {
                    div { class: "scene",
                        div { class: "viseur photo",
                            img { src: "{p.data_url}", alt: "Aperçu de votre story", "data-apercu": "{p.largeur}x{p.hauteur}" }
                            div { class: "creer-haut",
                                button { class: "rond", "aria-label": "Reprendre la photo", disabled: envoi(), onclick: move |_| reprendre(), {ico("retour")} }
                                button { class: "outil", disabled: envoi(), "data-choisir-recette": "", onclick: move |_| choisir.set(true),
                                    {ico("livre")} span { if ligne.is_some() { "Changer la recette" } else { "Recette" } }
                                }
                            }
                            if let Some(l) = ligne.as_ref() {
                                button { class: "sticker", disabled: envoi(), "data-recette-liee": "{l.id}", "aria-label": "Recette liée : {l.titre}. Changer la recette", onclick: move |_| choisir.set(true),
                                    img { src: drapeau(&l.pays), alt: "" }
                                    b { "{l.titre}" }
                                }
                            }
                            label { class: "legende-sur",
                                span { class: "sr", "Légende" }
                                textarea { rows: "1", maxlength: "{format.legende_max}", disabled: envoi(), placeholder: "Ajouter une légende…", "data-legende": "",
                                    value: "{legende}", oninput: move |e| legende.set(e.value()) }
                            }
                        }
                    }
                    if ligne.is_some() && !note.is_empty() {
                        div { class: "consentement", "data-consentement-note": "",
                            label {
                                input { r#type: "checkbox", checked: partager_note(), disabled: envoi(), "data-partager-note": "", onchange: move |e| partager_note.set(e.checked()) }
                                span {
                                    b { "Partager une copie de ma note" }
                                    small { {ico("cle")} "Désactivé par défaut. Votre note originale reste privée." }
                                }
                            }
                            if partager_note() {
                                blockquote { "{note}" }
                            }
                        }
                    }
                    div { class: "partage",
                        p { class: "public", "{PUBLIC}" }
                        button { class: "votre-story", disabled: occupe, "data-publier": "", onclick: publier,
                            if ma_photo.is_some() {
                                span { class: "av", "aria-hidden": "true", style: crate::profil::fond_photo(ma_photo.as_ref()), "data-photo-profil": "" }
                            } else {
                                span { class: "av", "aria-hidden": "true", "{initiale(&nom)}" }
                            }
                            if envoi() { "Partage…" } else { "Votre story" }
                            if envoi() { {ico("roue")} } else { {ico("suivant")} }
                        }
                    }
                },
                (Etape::Retouche, Some(p)) => rsx! {
                    header { class: "creer-tete",
                        button { class: "rond", "aria-label": "Reprendre la photo", onclick: move |_| reprendre(), {ico("fermer")} }
                        h2 { "Nouvelle publication" }
                        button { class: "suivant", "data-suivant": "", onclick: move |_| etape.set(Etape::Details), "Suivant" }
                    }
                    div { class: "scene",
                        div { class: "viseur photo",
                            img { src: "{p.data_url}", alt: "Aperçu de votre publication au format 4:5", "data-apercu": "{p.largeur}x{p.hauteur}" }
                        }
                    }
                    div { class: "sources",
                        button { class: "tuile", onclick: move |_| cliquer(FICHIER_GALERIE), {ico("photos")} span { "Photothèque" } }
                        button { class: "tuile", onclick: move |_| reprendre(), {ico("appareil")} span { "Appareil photo" } }
                    }
                },
                (Etape::Details, Some(p)) => rsx! {
                    header { class: "creer-tete",
                        button { class: "rond", "aria-label": "Retour", disabled: envoi(), onclick: move |_| etape.set(Etape::Retouche), {ico("retour")} }
                        h2 { "Nouvelle publication" }
                        span { class: "rond" }
                    }
                    div { class: "details",
                        div { class: "details-legende",
                            img { src: "{p.data_url}", alt: "", "data-vignette": "" }
                            label { class: "sr", r#for: "creer-legende", "Légende" }
                            textarea { id: "creer-legende", rows: "5", maxlength: "{format.legende_max}", disabled: envoi(), placeholder: "Ajoutez une légende…", "data-legende": "",
                                value: "{legende}", oninput: move |e| legende.set(e.value()) }
                        }
                        button { class: "ligne-recette", disabled: envoi(), "data-choisir-recette": "", onclick: move |_| choisir.set(true),
                            {ico("livre")}
                            if let Some(l) = ligne.as_ref() {
                                span { class: "tx", "data-recette-liee": "{l.id}", small { "Recette liée" } b { "{l.titre}" } }
                            } else {
                                span { class: "tx", b { "Lier une recette" } }
                            }
                            {ico("suivant")}
                        }
                    }
                    div { class: "partage",
                        p { class: "public", "{PUBLIC}" }
                        button { class: "btn p big partager", disabled: occupe, "data-publier": "", onclick: publier,
                            if envoi() { {ico("roue")} "Partage…" } else { "Partager" }
                        }
                    }
                },
            }

            if traitement() && e != Etape::Camera {
                p { class: "creer-occupe", role: "status", {ico("roue")} "Préparation de la photo…" }
            }
            if choisir() {
                ChoixRecette { recette, ouvert: choisir, partager_note }
            }
        }
    }
}

/// « Lier une recette » : recherche dans le catalogue chargé, favoris d’abord.
#[component]
fn ChoixRecette(recette: Signal<Option<String>>, ouvert: Signal<bool>, partager_note: Signal<bool>) -> Element {
    let etat = use_context::<Etat>();
    let compte = use_compte();
    let (mut recette, mut ouvert, mut partager_note) = (recette, ouvert, partager_note);
    let mut requete = use_signal(String::new);
    let resultats = use_memo(move || {
        let index = etat.index.read();
        let q = requete.read().clone();
        let mut l: Vec<Rc<Ligne>> = crate::catalogue::chercher(index.lignes(), &q, |_| true);
        if q.trim().is_empty() {
            crate::catalogue::melange_du_jour(&mut l, &crate::ecrans::explorer::aujourdhui());
            let favoris: Vec<String> = compte.lire("favorites").and_then(|f| serde_json::from_value(f).ok()).unwrap_or_default();
            l.sort_by_key(|x| !favoris.contains(&x.id));
        }
        l.truncate(40);
        l
    });
    let meta = etat.meta.read().clone();
    let mut choisir = move |id: Option<String>| {
        recette.set(id);
        partager_note.set(false);
        ouvert.set(false);
    };
    rsx! {
        div { class: "voile", onclick: move |_| ouvert.set(false) }
        div { class: "panneau haut-panneau choix-recette", role: "dialog", "aria-modal": "true", "aria-label": "Lier une recette",
            div { class: "poignee" }
            header { class: "panneau-haut", span {} h2 { "Lier une recette" } button { class: "bouton-icone", "aria-label": "Fermer", onclick: move |_| ouvert.set(false), {ico("fermer")} } }
            div { class: "search",
                {ico("loupe")}
                input { r#type: "search", value: "{requete}", placeholder: "Rechercher une recette ou un pays", "aria-label": "Rechercher une recette ou un pays", autocomplete: "off",
                    "data-recherche-recette": "", autofocus: true, oninput: move |e| requete.set(e.value()) }
            }
            if recette.read().is_some() {
                button { class: "retirer-recette", onclick: move |_| choisir(None), {ico("corbeille")} "Retirer la recette liée" }
            }
            div { class: "panneau-corps liste-choix",
                for l in resultats.read().iter() {
                    {
                        let id = l.id.clone();
                        let pays = meta.as_ref().map_or(l.pays.clone(), |m| m.nom(&l.pays).to_owned());
                        rsx! {
                            button { key: "{l.id}", class: "meal", "data-recette": "{l.id}", onclick: move |_| choisir(Some(id.clone())),
                                if let Some(src) = l.image(160) { img { class: "th", src: "{src}", alt: "" } } else { span { class: "th" } }
                                div { class: "tx",
                                    span { class: "pays-choix", img { src: drapeau(&l.pays), alt: "" } "{pays} · {l.categorie}" }
                                    b { "{l.titre}" }
                                }
                            }
                        }
                    }
                }
                if resultats.read().is_empty() {
                    p { class: "attente", "Aucune recette trouvée. Essayez un titre, un ingrédient ou un pays." }
                }
            }
        }
    }
}

/// Panneau « Créer » qui monte du bas (maquette 13) : Publication ou Story.
#[component]
pub fn PanneauCreer() -> Element {
    let navigateur = use_navigator();
    use_echap(|| {
        if *PANNEAU.peek() {
            *PANNEAU.write() = false;
        }
    });
    use_drop(|| {
        if *PANNEAU.peek() {
            *PANNEAU.write() = false;
        }
    });
    if !PANNEAU() {
        return rsx! {};
    }
    let aller = move |genre: &'static str| {
        *PANNEAU.write() = false;
        if genre == "story" {
            creer_story(navigateur, None);
        } else {
            navigateur.push(adresse(genre, None));
        }
    };
    rsx! {
        div { class: "voile", onclick: move |_| *PANNEAU.write() = false }
        div { class: "feuille creer-feuille", role: "dialog", "aria-modal": "true", "aria-labelledby": "creer-titre", tabindex: "-1", "data-panneau-creer": "",
            onmounted: move |e| async move { let _ = e.set_focus(true).await; },
            div { class: "feuille-tete", span { class: "poignee" } h2 { id: "creer-titre", "Créer" } }
            div { class: "creer-options",
                button { "data-creer": "publication", onclick: move |_| aller("publication"),
                    {ico("grille3")}
                    span { b { "Publication" } small { "Une photo pour votre profil et le fil" } }
                }
                button { "data-creer": "story", onclick: move |_| aller("story"),
                    {ico("appareil")}
                    span { b { "Story" } small { "Visible 24 heures" } }
                }
            }
        }
    }
}

/// Bas de la fiche recette : « Partager en story », la recette déjà liée.
#[component]
pub fn PartageStory(id: String) -> Element {
    let navigateur = use_navigator();
    rsx! {
        section { class: "partage-story", "aria-label": "Partager votre réalisation",
            span { class: "pastille-ic", {ico("appareil")} }
            div { class: "tx",
                p { class: "surtitre", "Votre plat, votre story" }
                h3 { "Montrez votre réalisation pendant 24\u{a0}h" }
                p { "La recette sera déjà liée. Vous choisirez vous-même si votre note personnelle est partagée." }
            }
            button { class: "btn g", "data-partage-story": "{id}", onclick: move |_| creer_story(navigateur, Some(id.clone())), {ico("appareil")} "Partager en story" }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn recette_dans_l_adresse() {
        assert_eq!(adresse("story", None), "/creer/story");
        assert_eq!(adresse("publication", Some("jp-001-ramen-shoyu")), "/creer/publication?recette=jp-001-ramen-shoyu");
        assert_eq!(adresse("story", Some("a b&c")), "/creer/story?recette=a%20b%26c");
        let lire = |t: &str| recette_de_l_adresse(Some(&t.to_owned()));
        assert_eq!(lire("jp-001-ramen-shoyu"), Some("jp-001-ramen-shoyu".into()));
        assert_eq!(lire(" kr-120-bibimbap "), Some("kr-120-bibimbap".into()));
        for invalide in ["", "jp", "jp001", "JP-001-x", "jp-001-x&y", "../x", "jp-0%2F"] {
            assert_eq!(lire(invalide), None, "{invalide}");
        }
        assert_eq!(recette_de_l_adresse(None), None);
    }
}
