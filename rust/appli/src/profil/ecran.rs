//! Écran de profil (maquettes 17, 18, 19 et 56) : barre avec le pseudo, avatar avec anneau de
//! story, compteurs réels, nom, bio, boutons, onglets « publications » et « enregistrements »,
//! grille de trois colonnes. Même écran pour mon profil, un membre et un compte pays.
use super::reglages::bloquer;
use super::{charger, ico, message, revenir, Avatar, Infos, Introuvable, PROFILS};
use crate::api::{appeler, encoder, ErreurApi, Methode};
use crate::catalogue::Ligne;
use crate::social::{
    anneau, compteur, exiger_compte, ouvrir, ouvrir_story, partager, pays_publiant, pseudo_pays, suivre, use_groupes, use_social, Couche, Couches,
    BLOQUES, SUIVIS, SUIVIS_CHARGES,
};
use crate::{Etat, Route};
use dioxus::prelude::*;
use serde::Deserialize;
use serde_json::Value;
use std::rc::Rc;

/// Tuiles montrées d’un coup, puis à chaque arrivée en bas de l’écran.
const PAGE: usize = 30;

#[derive(Clone, Debug, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
struct Vignette {
    id: String,
    photo_url: String,
    created_at: String,
}

/// Recettes publiées par un compte pays, comparées par adresse.
#[derive(Clone, Default)]
struct Tuiles(Rc<Vec<Rc<Ligne>>>);
impl PartialEq for Tuiles {
    fn eq(&self, other: &Self) -> bool {
        Rc::ptr_eq(&self.0, &other.0)
    }
}

/// Onglet « Profil » : mon profil, ou l’invitation à se connecter (mode découverte, visiteur).
#[component]
pub fn MonProfil() -> Element {
    let compte = use_social();
    let connecte = *compte.connecte.read();
    let id = compte.id().filter(|i| i != "guest");
    match (connecte, id) {
        (true, Some(id)) => rsx! { Ecran { key: "{id}", demande: format!("user:{id}"), propre: true, onglet: true } },
        _ => rsx! { SansCompte {} },
    }
}

/// Sans session : connexion (bloc commun de `connexion.rs`) et, en mode découverte, les recettes
/// enregistrées sur l’appareil.
#[component]
fn SansCompte() -> Element {
    let compte = crate::compte::use_compte();
    let etat = use_context::<Etat>();
    let index = etat.index.read().clone();
    let favoris: Vec<Rc<Ligne>> = compte
        .lire("favorites")
        .and_then(|f| f.as_array().cloned())
        .unwrap_or_default()
        .iter()
        .filter_map(|v| v.as_str().and_then(|id| index.trouver(id)))
        .collect();
    rsx! {
        div { class: "profil",
            header { class: "profil-barre",
                span { class: "bouton-icone" }
                h1 { "Profil" }
                span { class: "droite",
                    Link { to: Route::Parametres {}, class: "bouton-icone", "aria-label": "Paramètres et activité", {ico("menu")} }
                }
            }
            div { class: "defile",
                div { class: "message-plein profil-invite", crate::connexion::BlocProfil {} }
                if compte.invite() && !favoris.is_empty() {
                    h2 { class: "profil-intertitre", "Enregistrés sur cet appareil" }
                    Grille { lignes: favoris, vers_fiche: true }
                }
            }
        }
    }
}

#[component]
pub(super) fn Ecran(demande: String, propre: bool, #[props(default)] onglet: bool) -> Element {
    let etat = use_context::<Etat>();
    let compte = use_social();
    let navigateur = use_navigator();
    let groupes = use_groupes();
    let mut erreur = use_signal(|| None::<ErreurApi>);
    let mut enregistrements = use_signal(|| false);
    let mut visibles = use_signal(|| PAGE);
    let mut menu = use_signal(|| false);
    let vignettes = use_signal(|| None::<Vec<Vignette>>);
    let encore = use_signal(|| false);
    let en_cours = use_signal(|| false);

    let d = demande.clone();
    use_effect(use_reactive!(|d| {
        let _ = *compte.connecte.read();
        let d = d.clone();
        spawn(async move {
            match charger(&d).await {
                Ok(_) => erreur.set(None),
                Err(e) => erreur.set(Some(e)),
            }
        });
    }));

    let pays = demande.strip_prefix("country:").map(str::to_owned);
    let p_memo = pays.clone();
    let tuiles_pays = use_memo(move || {
        let Some(code) = p_memo.clone() else { return Tuiles::default() };
        let meta = etat.meta.read().clone();
        let index = etat.index.read().clone();
        let Some(m) = meta else { return Tuiles::default() };
        let Some((_, lignes)) = pays_publiant(&m, &index).into_iter().find(|(c, _)| *c == code) else { return Tuiles::default() };
        // Une variante par famille de plats d’abord : une grille variée, comme l’application actuelle.
        let mut ordre: Vec<(usize, Rc<Ligne>)> = lignes.iter().cloned().enumerate().collect();
        ordre.sort_by_key(|(i, _)| (i % 10, *i));
        Tuiles(Rc::new(ordre.into_iter().map(|(_, l)| l).collect()))
    });

    let meta = etat.meta.read().clone();
    let mon_id = compte.id();
    let infos: Option<Rc<Infos>> = PROFILS.read().get(&demande).cloned().or_else(|| {
        // Hors ligne : un compte pays et mon propre profil restent lisibles.
        if let Some(code) = &pays {
            Some(Rc::new(Infos { target: demande.clone(), country: Some(code.clone()), ..Infos::default() }))
        } else if propre {
            Some(Rc::new(Infos { target: demande.clone(), id: mon_id.clone(), name: compte.nom(), moi: true, ..Infos::default() }))
        } else {
            None
        }
    });
    let id_membre = infos.as_ref().filter(|i| i.country.is_none()).and_then(|i| i.id.clone());
    use_effect(use_reactive!(|id_membre| {
        if let Some(id) = id_membre.clone() {
            spawn(page_vignettes(id, true, vignettes, encore, en_cours));
        }
    }));

    let Some(infos) = infos else {
        return match erreur() {
            Some(e) if e.statut == 404 || e.statut == 400 => rsx! { Introuvable {} },
            Some(e) => rsx! {
                crate::Haut { titre: "", retour: true }
                div { class: "message-plein", {ico("avertissement")} h2 { "Profil indisponible" } p { {message(&e, "Profil indisponible.")} } }
            },
            None => rsx! { crate::Haut { titre: "", retour: true } p { class: "attente", "Chargement…" } },
        };
    };

    let connecte = *compte.connecte.read();
    let propre = propre || infos.moi || (connecte && infos.id.is_some() && infos.id == mon_id);
    let cible = infos.target.clone();
    let charges = connecte && *SUIVIS_CHARGES.read();
    let suivi = if charges { SUIVIS.read().contains(&cible) } else { infos.viewer_follows };
    let abonnes = (infos.followers as i64 + i64::from(suivi) - i64::from(infos.viewer_follows)).max(0) as u64;
    let abonnements = if propre && charges { SUIVIS.read().len() as u64 } else { infos.following };
    let bloque = infos.id.as_ref().is_some_and(|id| BLOQUES.read().contains(id)) || infos.blocked;
    let tuiles = tuiles_pays.read().clone();
    let publications = if pays.is_some() { tuiles.0.len() as u64 } else { infos.posts.unwrap_or_else(|| vignettes.read().as_ref().map_or(0, |v| v.len() as u64)) };

    let (pseudo, nom, bio) = match (&pays, meta.as_deref()) {
        (Some(code), Some(m)) => {
            let adjectif = m.pays.get(code).map(|p| p.adjectif.clone()).unwrap_or_default();
            let bio = if tuiles.0.is_empty() {
                format!("Compte officiel de la cuisine {adjectif}. Ses recettes arrivent dans le fil dès que leurs images sont prêtes.")
            } else {
                format!("Une recette {adjectif} du quotidien chaque matin à 6 h 30.")
            };
            (pseudo_pays(m, code), format!("Cuisine {adjectif}"), bio)
        }
        (Some(code), None) => (format!("cuisine.{}", code.to_lowercase()), String::new(), String::new()),
        _ => (infos.pseudo(), infos.name.clone().unwrap_or_default(), infos.bio.clone()),
    };
    let groupe = match (&pays, &infos.id) {
        (Some(code), _) => Some(format!("country-{}", code.to_lowercase())),
        (None, Some(id)) => Some(format!("user-{id}")),
        _ => None,
    };
    let story = groupe.as_ref().and_then(|g| anneau(&groupes(), g));
    let adresse = infos.adresse(meta.as_deref());
    let chemin_partage = format!("/u/{adresse}");
    let titre_partage = format!("{pseudo} sur Cuisine Commune");
    let membre_autre = pays.is_none() && !propre;
    let id_autre = infos.id.clone().unwrap_or_default();
    let favoris: Vec<Rc<Ligne>> = if propre {
        let index = etat.index.read().clone();
        compte.lire("favorites").and_then(|f| f.as_array().cloned()).unwrap_or_default().iter().filter_map(|v| v.as_str().and_then(|id| index.trouver(id))).collect()
    } else {
        Vec::new()
    };
    let onglet_enregistrements = propre && enregistrements();
    let total_pays = tuiles.0.len();
    let id_pour_page = infos.id.clone();

    rsx! {
        div { class: "profil", "data-profil": "{cible}", "data-propre": "{propre}",
            header { class: "profil-barre",
                if onglet {
                    span { class: "bouton-icone" }
                } else {
                    button { class: "bouton-icone", "aria-label": "Retour", onclick: move |_| revenir(navigateur), {ico("retour")} }
                }
                h1 {
                    span { class: "pseudo", "{pseudo}" }
                    if pays.is_some() { span { class: "certifie", "aria-label": "Compte officiel", {ico("certifie")} } }
                }
                span { class: "droite",
                    if propre {
                        Link { to: crate::creation::adresse("publication", None), class: "bouton-icone", "aria-label": "Créer une publication", {ico("carre_plus")} }
                        Link { to: Route::Parametres {}, class: "bouton-icone", "aria-label": "Paramètres et activité", "data-parametres": "", {ico("menu")} }
                    } else if membre_autre {
                        button { class: "bouton-icone", "aria-label": "Options du profil", "data-options-profil": "", onclick: move |_| menu.set(true), {ico("options")} }
                    }
                }
            }
            div {
                class: "defile", id: "profil-defile",
                onscroll: move |_| {
                    let Some(e) = crate::element("profil-defile") else { return };
                    if e.scroll_top() + e.client_height() * 2 < e.scroll_height() {
                        return;
                    }
                    if *visibles.peek() < total_pays {
                        visibles += PAGE;
                    }
                    if let Some(id) = id_pour_page.clone() {
                        if *encore.peek() && !*en_cours.peek() {
                            spawn(page_vignettes(id, false, vignettes, encore, en_cours));
                        }
                    }
                },
                section { class: "profil-tete",
                    div { class: "profil-avatar",
                        button {
                            class: match story { Some(true) => "anneau-profil vu", Some(false) => "anneau-profil", None => "anneau-profil sans" },
                            "aria-label": if story.is_some() { format!("Voir la story de {pseudo}") } else if propre { "Créer votre story".to_owned() } else { format!("Photo de profil de {pseudo}") },
                            onclick: {
                                let g = groupe.clone();
                                move |_| match (&g, story) {
                                    (Some(g), Some(_)) => ouvrir_story(navigateur, g),
                                    _ if propre => { navigateur.push(crate::creation::adresse("story", None)); }
                                    _ => {}
                                }
                            },
                            Avatar { photo: infos.photo_url.clone(), pays: pays.clone(), nom: if nom.is_empty() { pseudo.clone() } else { nom.clone() }, classe: "grand" }
                        }
                        if propre && story.is_none() {
                            Link { to: crate::creation::adresse("story", None), class: "plus-bleu", "aria-label": "Ajouter à votre story", {ico("plus")} }
                        }
                    }
                    dl { class: "profil-chiffres",
                        div { dd { "{compteur(publications)}" } dt { if publications > 1 { "publications" } else { "publication" } } }
                        Link { to: Route::Abonnes { compte: adresse.clone(), liste: "abonnes".into() }, class: "chiffre", "data-abonnes": "{abonnes}",
                            dd { "{compteur(abonnes)}" } dt { if abonnes > 1 { "abonnés" } else { "abonné" } }
                        }
                        if pays.is_some() {
                            div { dd { "0" } dt { "abonnement" } }
                        } else {
                            Link { to: Route::Abonnes { compte: adresse.clone(), liste: "abonnements".into() }, class: "chiffre", "data-abonnements": "{abonnements}",
                                dd { "{compteur(abonnements)}" } dt { if abonnements > 1 { "abonnements" } else { "abonnement" } }
                            }
                        }
                    }
                }
                div { class: "profil-texte",
                    if !nom.is_empty() { p { class: "profil-nom", "{nom}" } }
                    if !bio.is_empty() { p { class: "profil-bio", "{bio}" } }
                }
                div { class: "profil-boutons",
                    if propre {
                        Link { to: Route::ModifierProfil {}, class: "btn g", "data-modifier-profil": "", "Modifier le profil" }
                    } else if bloque {
                        button { class: "btn p", "data-debloquer": "", onclick: { let (i, n) = (id_autre.clone(), pseudo.clone()); move |_| bloquer(compte, i.clone(), n.clone(), false) }, "Débloquer" }
                    } else {
                        button {
                            class: if suivi { "btn g" } else { "btn p" }, "aria-pressed": "{suivi}", "data-suivre-profil": "",
                            onclick: { let c = cible.clone(); move |_| suivre(compte, c.clone()) },
                            if suivi { "Abonné(e)" } else { "Suivre" }
                        }
                    }
                    button { class: "btn g", onclick: { let (t, c) = (titre_partage.clone(), chemin_partage.clone()); move |_| partager(&t, &c) }, "Partager le profil" }
                }
                nav { class: "profil-onglets", role: "tablist", "aria-label": "Contenus du profil",
                    button { role: "tab", "aria-selected": "{!onglet_enregistrements}", "aria-label": "Publications", class: if onglet_enregistrements { "" } else { "actif" },
                        onclick: move |_| enregistrements.set(false), {ico("grille3")} }
                    if propre {
                        button { role: "tab", "aria-selected": "{onglet_enregistrements}", "aria-label": "Enregistrements", "data-enregistrements": "", class: if onglet_enregistrements { "actif" } else { "" },
                            onclick: move |_| enregistrements.set(true), {ico("signet")} }
                    }
                }
                if bloque && !propre {
                    div { class: "profil-vide",
                        span { class: "rond", {ico("interdit")} }
                        b { "Vous avez bloqué ce compte" }
                        p { "Vous ne voyez plus ses publications ni ses commentaires, et il ne peut plus vous suivre." }
                    }
                } else if onglet_enregistrements {
                    if favoris.is_empty() {
                        div { class: "profil-vide",
                            span { class: "rond", {ico("signet")} }
                            b { "Enregistrer" }
                            p { "Enregistrez les recettes que vous voulez revoir : elles apparaissent ici et dans vos favoris." }
                        }
                    } else {
                        Grille { lignes: favoris, vers_fiche: true }
                    }
                } else if pays.is_some() {
                    if tuiles.0.is_empty() {
                        div { class: "profil-vide", span { class: "rond", {ico("appareil")} } b { "Aucune publication pour le moment" } }
                    } else {
                        Grille { lignes: tuiles.0.iter().take(visibles()).cloned().collect::<Vec<_>>(), vers_fiche: false }
                    }
                } else {
                    match vignettes.read().clone() {
                        None => rsx! { p { class: "attente", "Chargement…" } },
                        Some(v) if v.is_empty() => rsx! {
                            div { class: "profil-vide",
                                span { class: "rond", {ico("appareil")} }
                                if propre {
                                    b { "Partager des photos" }
                                    p { "Quand vous partagez des photos, elles apparaissent sur votre profil." }
                                    Link { to: crate::creation::adresse("publication", None), class: "lien-texte", "Partager votre première photo" }
                                } else {
                                    b { "Aucune publication pour le moment" }
                                }
                            }
                        },
                        Some(v) => rsx! {
                            div { class: "profil-grille", "data-grille": "publications",
                                for t in v.iter() {
                                    Link { key: "{t.id}", to: Route::Publication { id: t.id.clone() }, class: "profil-tuile", "aria-label": "Publication",
                                        img { src: "{t.photo_url}", alt: "", loading: "lazy", decoding: "async" }
                                    }
                                }
                                for i in 0..(3 - v.len() % 3) % 3 { span { key: "vide-{i}", class: "profil-tuile vide" } }
                            }
                        },
                    }
                }
            }
            if menu() {
                div { class: "voile", onclick: move |_| menu.set(false) }
                div { class: "feuille", role: "dialog", "aria-modal": "true", "aria-label": "Options du profil",
                    onkeydown: move |e: KeyboardEvent| if e.key() == Key::Escape { menu.set(false) },
                    div { class: "feuille-tete", span { class: "poignee" } h2 { "{pseudo}" } }
                    ul { class: "options",
                        li { button { class: "danger", "data-signaler-compte": "",
                            onclick: { let c = cible.clone(); move |_| {
                                menu.set(false);
                                if exiger_compte(&compte, "Connectez-vous pour signaler un compte.") { ouvrir(Couche::Signaler { cible: c.clone(), quoi: "ce compte" }) }
                            } },
                            {ico("drapeau")} "Signaler" } }
                        li { button { class: "danger", "data-bloquer": "",
                            onclick: { let (i, n) = (id_autre.clone(), pseudo.clone()); move |_| { menu.set(false); bloquer(compte, i.clone(), n.clone(), !bloque) } },
                            {ico("interdit")} if bloque { "Débloquer" } else { "Bloquer" } } }
                        li { button { onclick: { let (t, c) = (titre_partage.clone(), chemin_partage.clone()); move |_| { menu.set(false); partager(&t, &c) } },
                            {ico("envoyer")} "Partager le profil" } }
                        li { button { onclick: { let c = chemin_partage.clone(); move |_| {
                                menu.set(false);
                                if let Some(w) = web_sys::window() {
                                    let _ = w.navigator().clipboard().write_text(&format!("{}{c}", w.location().origin().unwrap_or_default()));
                                    crate::social::toast("Lien du profil copié");
                                }
                            } },
                            {ico("lien")} "Copier le lien du profil" } }
                    }
                }
            }
            Couches {}
        }
    }
}

/// Grille de recettes : publications d’un compte pays (vers la publication) ou recettes
/// enregistrées (vers la fiche).
#[component]
fn Grille(lignes: Vec<Rc<Ligne>>, vers_fiche: bool) -> Element {
    let vides = (3 - lignes.len() % 3) % 3;
    rsx! {
        div { class: "profil-grille", "data-grille": if vers_fiche { "enregistrements" } else { "pays" },
            for l in lignes.iter() {
                Link {
                    key: "{l.id}",
                    to: if vers_fiche { Route::FicheRecette { id: l.id.clone() } } else { Route::Publication { id: l.id.clone() } },
                    class: if l.image(480).is_some() { "profil-tuile" } else { "profil-tuile sans-image" },
                    "aria-label": "{l.titre}",
                    if let Some(src) = l.image(480) {
                        img { src: "{src}", alt: "", loading: "lazy", decoding: "async" }
                    } else {
                        span { "{l.titre}" }
                    }
                }
            }
            for i in 0..vides { span { key: "vide-{i}", class: "profil-tuile vide" } }
        }
    }
}

/// Publications d’un membre (`GET /api/social/posts?author=`), 30 par page.
async fn page_vignettes(id: String, debut: bool, mut vignettes: Signal<Option<Vec<Vignette>>>, mut encore: Signal<bool>, mut en_cours: Signal<bool>) {
    if *en_cours.peek() {
        return;
    }
    en_cours.set(true);
    let mut chemin = format!("/api/social/posts?author={}&limit=30", encoder(&id));
    if !debut {
        if let Some(d) = vignettes.peek().as_ref().and_then(|v| v.last().cloned()) {
            chemin.push_str(&format!("&before={}", encoder(&d.created_at)));
        }
    }
    match appeler(Methode::Get, &chemin, None, None).await {
        Ok(v) => {
            let liste: Vec<Vignette> = v.get("posts").and_then(Value::as_array).into_iter().flatten().filter_map(|p| serde_json::from_value(p.clone()).ok()).collect();
            if debut {
                vignettes.set(Some(liste));
            } else if let Some(l) = vignettes.write().as_mut() {
                for p in liste {
                    if !l.iter().any(|x| x.id == p.id) {
                        l.push(p);
                    }
                }
            }
            encore.set(v.get("hasMore").and_then(Value::as_bool).unwrap_or(false));
        }
        Err(_) => {
            if vignettes.peek().is_none() {
                vignettes.set(Some(Vec::new()));
            }
        }
    }
    en_cours.set(false);
}
