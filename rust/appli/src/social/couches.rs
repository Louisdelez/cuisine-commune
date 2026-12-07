//! Panneaux qui montent du bas (commentaires, signaler, options, invitation à se connecter) et
//! message bref. Le bouton retour du téléphone ferme le panneau ouvert au lieu de quitter la page :
//! une entrée d’historique est ajoutée à l’ouverture, à la même adresse.
use super::etat::{self, ajuster_commentaires, exiger_compte, signaler, TOAST};
use super::icones::ico;
use super::pays::{court, initiale, maintenant};
use super::Item;
use crate::api::{appeler, encoder, Methode};
use crate::compte::use_compte;
use crate::{Etat, Route};
use dioxus::prelude::*;
use dioxus::router::Navigator;
use serde::Deserialize;
use serde_json::{json, Value};
use std::cell::Cell;
use std::rc::Rc;
use wasm_bindgen::prelude::*;

#[derive(Clone, PartialEq)]
pub enum Couche {
    /// Commentaires d’une cible (`post:<id>` ou `recipe:<id>`) ; l’auteur de la publication peut
    /// supprimer tous les commentaires.
    Commentaires { cible: String, auteur_publication: Option<String> },
    Signaler { cible: String, quoi: &'static str },
    Options(Rc<Item>),
    Invite(&'static str),
}

pub static COUCHE: GlobalSignal<Option<Couche>> = Signal::global(|| None);

thread_local! {
    static ENTREE_AJOUTEE: Cell<bool> = const { Cell::new(false) };
    static ECOUTE: Cell<bool> = const { Cell::new(false) };
}

fn ecouter_retour() {
    if ECOUTE.with(|e| e.replace(true)) {
        return;
    }
    let rappel = Closure::<dyn FnMut(web_sys::Event)>::new(|_| {
        if ENTREE_AJOUTEE.with(|e| e.replace(false)) && COUCHE.peek().is_some() {
            *COUCHE.write() = None;
        }
    });
    if let Some(w) = web_sys::window() {
        let _ = w.add_event_listener_with_callback("popstate", rappel.as_ref().unchecked_ref());
    }
    rappel.forget();
}

pub fn ouvrir(c: Couche) {
    ecouter_retour();
    let deja = COUCHE.peek().is_some();
    *COUCHE.write() = Some(c);
    if !deja && !ENTREE_AJOUTEE.with(Cell::get) {
        if let Some(h) = web_sys::window().and_then(|w| w.history().ok()) {
            if h.push_state(&JsValue::NULL, "").is_ok() {
                ENTREE_AJOUTEE.with(|e| e.set(true));
            }
        }
    }
}

pub fn fermer() {
    if COUCHE.peek().is_none() {
        return;
    }
    *COUCHE.write() = None;
    if ENTREE_AJOUTEE.with(|e| e.replace(false)) {
        if let Some(h) = web_sys::window().and_then(|w| w.history().ok()) {
            let _ = h.back();
        }
    }
}

/// Quitte le panneau vers un autre écran : l’entrée ajoutée est remplacée (retour = cet écran-ci).
pub fn quitter_vers(navigateur: Navigator, route: Route) {
    *COUCHE.write() = None;
    if ENTREE_AJOUTEE.with(|e| e.replace(false)) {
        let _ = navigateur.replace(route);
    } else {
        let _ = navigateur.push(route);
    }
}

/// Panneaux et message bref de l’écran courant (un seul écran social à la fois).
#[component]
pub fn Couches() -> Element {
    use_drop(|| {
        if COUCHE.peek().is_some() {
            *COUCHE.write() = None;
            ENTREE_AJOUTEE.with(|e| e.set(false));
        }
    });
    let couche = COUCHE.read().clone();
    let toast = TOAST.read().clone();
    rsx! {
        if let Some(c) = couche {
            Feuille { couche: c }
        }
        if let Some((n, texte)) = toast {
            div { key: "{n}", class: "toast", role: "status", "{texte}" }
        }
    }
}

#[component]
fn Feuille(couche: Couche) -> Element {
    let mut tire = use_signal(|| 0.0f64);
    let mut depart = use_signal(|| None::<f64>);
    let (titre, haute) = match &couche {
        Couche::Commentaires { .. } => ("Commentaires", true),
        Couche::Signaler { .. } => ("Signaler", false),
        Couche::Options(_) => ("Options", false),
        Couche::Invite(_) => ("Connexion", false),
    };
    let decalage = tire();
    rsx! {
        div { class: "voile", onclick: move |_| fermer() }
        div {
            class: if haute { "feuille haute" } else { "feuille" },
            role: "dialog", "aria-modal": "true", "aria-label": "{titre}",
            style: if decalage > 0.0 { "transform: translateY({decalage}px); transition: none" } else { "" },
            onkeydown: move |e: KeyboardEvent| if e.key() == Key::Escape { fermer() },
            // Glisser la poignée vers le bas ferme le panneau.
            div { class: "feuille-tete",
                onpointerdown: move |e: PointerEvent| depart.set(Some(e.client_coordinates().y)),
                onpointermove: move |e: PointerEvent| if let Some(y) = depart() { tire.set((e.client_coordinates().y - y).max(0.0)) },
                onpointerup: move |_| { if tire() > 80.0 { fermer() } depart.set(None); tire.set(0.0); },
                onpointercancel: move |_| { depart.set(None); tire.set(0.0); },
                span { class: "poignee" }
                h2 { "{titre}" }
            }
            match couche {
                Couche::Commentaires { cible, auteur_publication } => rsx! { Commentaires { key: "{cible}", cible, auteur_publication } },
                Couche::Signaler { cible, quoi } => rsx! { Signaler { cible, quoi } },
                Couche::Options(item) => rsx! { Options { item } },
                Couche::Invite(message) => rsx! { Invite { message } },
            }
        }
    }
}

#[component]
fn Invite(message: &'static str) -> Element {
    let navigateur = use_navigator();
    rsx! {
        div { class: "invite",
            p { "{message}" }
            p { class: "muted", "Sans compte, vous pouvez tout regarder. Pour aimer, commenter, suivre ou signaler, connectez-vous." }
            button { class: "btn p big", onclick: move |_| quitter_vers(navigateur, Route::Connexion {}), "Se connecter" }
            button { class: "btn big", onclick: move |_| fermer(), "Plus tard" }
        }
    }
}

const MOTIFS: [(&str, &str); 4] = [
    ("inapproprie", "Contenu choquant ou inapproprié"),
    ("harcelement", "Harcèlement ou propos haineux"),
    ("spam", "Spam ou arnaque"),
    ("autre", "Autre chose"),
];

#[component]
fn Signaler(cible: String, quoi: &'static str) -> Element {
    let compte = use_compte();
    let feminin = quoi.starts_with("cette");
    let (pronom, masque, examine) = if feminin { ("Elle", "masquée", "examinée") } else { ("Il", "masqué", "examiné") };
    rsx! {
        p { class: "feuille-intro", "Pourquoi signalez-vous {quoi} ? {pronom} sera {masque} pour vous tout de suite, puis {examine}." }
        ul { class: "options",
            for (motif, libelle) in MOTIFS {
                li { key: "{motif}",
                    button { "data-motif": motif, onclick: { let cible = cible.clone(); move |_| { fermer(); signaler(compte, cible.clone(), motif); } }, "{libelle}" }
                }
            }
        }
    }
}

#[component]
fn Options(item: Rc<Item>) -> Element {
    let compte = use_compte();
    let etat = use_context::<Etat>();
    let navigateur = use_navigator();
    let ligne = item.ligne();
    let propre = item.auteur_id().is_some_and(|a| compte.id().as_deref() == Some(a));
    let meta = etat.meta.read().clone();
    let nom = item.nom(meta.as_deref());
    let chemin = match ligne.as_ref() {
        Some(l) if matches!(*item, Item::Pays(_)) => format!("/recette/{}", l.id),
        _ => format!("/p/{}", item.lien()),
    };
    let titre = ligne.as_ref().map_or_else(|| format!("Publication de {nom}"), |l| l.titre.clone());
    rsx! {
        ul { class: "options",
            if let Some(l) = ligne.clone() {
                li { button { onclick: { let id = l.id.clone(); move |_| quitter_vers(navigateur, Route::FicheRecette { id: id.clone() }) }, {ico("livre", "")} "Ouvrir la fiche recette" } }
                li { button { onclick: { let id = l.id.clone(); move |_| {
                    fermer();
                    if compte.utilisateur.peek().is_some() { compte.basculer_favori(&id) } else { ouvrir(Couche::Invite("Connectez-vous pour enregistrer une recette.")) }
                } }, {ico("signet", "")} if compte.est_favori(&l.id) { "Retirer des enregistrements" } else { "Enregistrer" } } }
            }
            li { button { onclick: { let (t, c) = (titre.clone(), chemin.clone()); move |_| { fermer(); etat::partager(&t, &c) } }, {ico("envoyer", "")} "Partager" } }
            li { button { onclick: { let c = chemin.clone(); move |_| {
                fermer();
                if let Some(w) = web_sys::window() {
                    let _ = w.navigator().clipboard().write_text(&format!("{}{c}", w.location().origin().unwrap_or_default()));
                    etat::toast("Lien copié");
                }
            } }, {ico("lien", "")} "Copier le lien" } }
            if let Item::Membre { post, .. } = &*item {
                if propre {
                    li { button { class: "danger", onclick: { let id = post.id.clone(); move |_| {
                        let ok = web_sys::window().and_then(|w| w.confirm_with_message("Supprimer cette publication ?").ok()).unwrap_or(false);
                        fermer();
                        if ok { etat::supprimer_publication(compte, id.clone()) }
                    } }, {ico("corbeille", "")} "Supprimer" } }
                } else {
                    li { button { class: "danger", "data-signaler": "publication", onclick: { let id = post.id.clone(); move |_| {
                        if exiger_compte(&compte, "Connectez-vous pour signaler un contenu.") { ouvrir(Couche::Signaler { cible: format!("post:{id}"), quoi: "cette publication" }) }
                    } }, {ico("drapeau", "")} "Signaler" } }
                    li { button { class: "danger", onclick: { let id = post.author_id.clone(); move |_| {
                        if exiger_compte(&compte, "Connectez-vous pour signaler un compte.") { ouvrir(Couche::Signaler { cible: format!("user:{id}"), quoi: "ce compte" }) }
                    } }, {ico("compte", "")} "Signaler ce compte" } }
                }
            }
        }
    }
}

#[derive(Clone, Debug, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
struct Commentaire {
    id: String,
    author_id: String,
    author_name: String,
    /// Photo de profil de l’auteur (`GET /api/v2/commentaires`).
    #[serde(default)]
    author_photo_url: Option<String>,
    body: String,
    created_at: String,
}

#[component]
fn Commentaires(cible: String, auteur_publication: Option<String>) -> Element {
    let compte = use_compte();
    let navigateur = use_navigator();
    let mut liste = use_signal(Vec::<Rc<Commentaire>>::new);
    let mut encore = use_signal(|| false);
    let mut charge = use_signal(|| true);
    let mut brouillon = use_signal(String::new);
    let mut envoi = use_signal(|| false);
    let moi = compte.id();
    let connecte = *compte.connecte.read();
    let nom = compte.nom().unwrap_or_default();
    let ma_photo = crate::profil::use_ma_photo();
    let c1 = cible.clone();
    use_hook(move || {
        spawn(async move {
            let requete = format!("target={}", encoder(&c1));
            if let Ok(v) = etat::lire_v2(&format!("/api/v2/commentaires?{requete}"), &format!("/api/social/comments?{requete}")).await {
                liste.set(lire_commentaires(&v));
                encore.set(v.get("hasMore").and_then(Value::as_bool).unwrap_or(false));
            }
            charge.set(false);
        })
    });
    let c2 = cible.clone();
    let mut envoyer = move || {
        let texte = brouillon.peek().trim().to_owned();
        if texte.is_empty() || *envoi.peek() {
            return;
        }
        if !exiger_compte(&compte, "Connectez-vous pour commenter.") {
            return;
        }
        envoi.set(true);
        let cible = c2.clone();
        spawn(async move {
            match appeler(Methode::Post, "/api/social/comments", Some(&json!({ "target": cible, "body": texte })), compte.csrf().as_deref()).await {
                Ok(v) => {
                    if let Some(c) = v.get("comment").and_then(|c| serde_json::from_value::<Commentaire>(c.clone()).ok()) {
                        liste.write().insert(0, Rc::new(c));
                        ajuster_commentaires(&cible, 1);
                    }
                    brouillon.set(String::new());
                }
                Err(e) => etat::toast(if e.message.is_empty() { "Commentaire impossible pour le moment.".to_owned() } else { e.message }),
            }
            envoi.set(false);
        });
    };
    let mut envoyer2 = envoyer.clone();
    let plus_anciens = {
        let cible = cible.clone();
        move |_| {
            let Some(dernier) = liste.peek().last().cloned() else { return };
            let cible = cible.clone();
            spawn(async move {
                let requete = format!("target={}&before={}", encoder(&cible), encoder(&dernier.created_at));
                if let Ok(v) = etat::lire_v2(&format!("/api/v2/commentaires?{requete}"), &format!("/api/social/comments?{requete}")).await {
                    liste.write().extend(lire_commentaires(&v));
                    encore.set(v.get("hasMore").and_then(Value::as_bool).unwrap_or(false));
                }
            });
        }
    };
    let maintenant = maintenant();
    let visibles: Vec<Rc<Commentaire>> = liste.read().iter().filter(|c| !etat::masque(&format!("comment:{}", c.id), Some(&c.author_id))).cloned().collect();
    let proprietaire = auteur_publication.is_some() && auteur_publication == moi;
    rsx! {
        div { class: "commentaires", "data-commentaires": "{cible}",
            if charge() {
                p { class: "attente", "Chargement…" }
            } else if visibles.is_empty() {
                div { class: "vide-commentaires",
                    b { "Aucun commentaire pour le moment" }
                    span { "Lancez la conversation." }
                }
            }
            for c in visibles {
                div { key: "{c.id}", class: "ligne-sociale", "data-commentaire": "{c.id}",
                    {
                        let photo = crate::profil::photo_membre(&c.author_id, c.author_photo_url.as_ref());
                        let classe = if moi.as_deref() == Some(c.author_id.as_str()) { "av moi" } else { "av" };
                        let a = c.author_id.clone();
                        rsx! {
                            button { onclick: move |_| quitter_vers(navigateur, Route::ProfilCompte { compte: a.clone() }), class: classe, "aria-label": "Profil de {c.author_name}",
                                style: crate::profil::fond_photo(photo.as_ref()), "data-photo-profil": photo.is_some().then_some(""),
                                if photo.is_none() { "{initiale(&c.author_name)}" }
                            }
                        }
                    }
                    p { class: "tx",
                        b { button { onclick: { let a = c.author_id.clone(); move |_| quitter_vers(navigateur, Route::ProfilCompte { compte: a.clone() }) }, class: "nom-profil", "{c.author_name}" } } " " small { "{court(etat::date_ms(&c.created_at), maintenant)}" }
                        br {}
                        span { class: "corps", "{c.body}" }
                    }
                    if moi.as_deref() == Some(c.author_id.as_str()) || proprietaire {
                        button { class: "bouton-icone petit", "aria-label": "Supprimer ce commentaire",
                            onclick: { let c = c.clone(); let cible = cible.clone(); move |_| {
                                let ok = web_sys::window().and_then(|w| w.confirm_with_message("Supprimer ce commentaire ?").ok()).unwrap_or(false);
                                if !ok { return }
                                let (c, cible) = (c.clone(), cible.clone());
                                spawn(async move {
                                    match appeler(Methode::Delete, &format!("/api/social/comments/{}", encoder(&c.id)), None, compte.csrf().as_deref()).await {
                                        Ok(_) => { liste.write().retain(|x| x.id != c.id); ajuster_commentaires(&cible, -1); }
                                        Err(e) => etat::toast(e.message),
                                    }
                                });
                            } },
                            {ico("corbeille", "")}
                        }
                    } else {
                        button { class: "bouton-icone petit", "aria-label": "Signaler ce commentaire", "data-signaler": "commentaire",
                            onclick: { let id = c.id.clone(); move |_| {
                                if exiger_compte(&compte, "Connectez-vous pour signaler un contenu.") { ouvrir(Couche::Signaler { cible: format!("comment:{id}"), quoi: "ce commentaire" }) }
                            } },
                            {ico("drapeau", "")}
                        }
                    }
                }
            }
            if encore() {
                button { class: "lien-texte plus-commentaires", onclick: plus_anciens, "Voir plus de commentaires" }
            }
        }
        if connecte {
            form { class: "composer",
                onsubmit: move |e: FormEvent| { e.prevent_default(); envoyer(); },
                if ma_photo.is_some() {
                    span { class: "av moi", style: crate::profil::fond_photo(ma_photo.as_ref()), role: "img", "aria-label": "Votre photo de profil", "data-photo-profil": "" }
                } else {
                    span { class: "av moi", "{initiale(&nom)}" }
                }
                input {
                    r#type: "text", value: "{brouillon}", maxlength: 1000, placeholder: "Ajouter un commentaire…",
                    "aria-label": "Ajouter un commentaire", autocomplete: "off", enterkeyhint: "send",
                    oninput: move |e: FormEvent| brouillon.set(e.value()),
                    onkeydown: move |e: KeyboardEvent| if e.key() == Key::Enter { e.prevent_default(); envoyer2(); },
                }
                button { r#type: "submit", class: "publier", disabled: brouillon.read().trim().is_empty() || envoi(), "Publier" }
            }
        } else {
            div { class: "composer",
                button { class: "btn p", style: "width:100%", onclick: move |_| ouvrir(Couche::Invite("Connectez-vous pour commenter.")), "Se connecter pour commenter" }
            }
        }
    }
}

fn lire_commentaires(v: &Value) -> Vec<Rc<Commentaire>> {
    v.get("comments").and_then(Value::as_array).into_iter().flatten().filter_map(|c| serde_json::from_value::<Commentaire>(c.clone()).ok()).map(Rc::new).collect()
}

/// Ouvre les commentaires d’une publication.
pub fn commentaires_de(item: &Item) {
    let auteur_publication = match item {
        Item::Membre { post, .. } => Some(post.author_id.clone()),
        Item::Pays(_) => None,
    };
    ouvrir(Couche::Commentaires { cible: item.cible(), auteur_publication });
}
