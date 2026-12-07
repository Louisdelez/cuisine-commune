//! Accueil : le fil (maquettes 1, 8 et 42). En haut le nom et le cœur des notifications, puis la
//! rangée de stories, puis les publications : celles des comptes suivis, les autres, puis celles
//! des comptes pays. Chargement au fil du défilement, tirer vers le bas pour rafraîchir.
use super::couches::{commentaires_de, ouvrir, Couche, Couches};
use super::etat::{self, aimer, charger_fil, charger_stories, engagement, session, suivre, use_social, verifier_activite, ACTIVITE_NOUVELLE, FIL, PAR_PAGE, SIGNALES, SUIVIS, SUIVIS_CHARGES, VUS};
use super::icones::ico;
use super::pays::{self, compteur, detail, drapeau, il_y_a, initiale, maintenant, pseudo_pays, publications};
use super::stories::{anneau, ouvrir_story, use_groupes, Groupes};
use super::Item;
use crate::ecrans::fiche::dormir;
use crate::{Etat, Route};
use cuisine_coeur::courses::quantite_lisible;
use dioxus::core::spawn_forever;
use dioxus::prelude::*;
use std::rc::Rc;

/// Position du fil, gardée quand on ouvre une fiche puis revient.
static DEFILEMENT: GlobalSignal<i32> = Signal::global(|| 0);

/// Après une publication (lot 6) : le fil reprend en haut, où elle vient d’apparaître.
pub(super) fn revenir_en_haut() {
    *DEFILEMENT.write() = 0;
}
/// Bienvenue (fil vide, maquette 42) montrée pendant cette session : elle reste jusqu’au départ.
static BIENVENUE: GlobalSignal<bool> = Signal::global(|| false);

#[derive(Clone)]
struct Items(Rc<Vec<Item>>);
impl PartialEq for Items {
    fn eq(&self, other: &Self) -> bool {
        Rc::ptr_eq(&self.0, &other.0)
    }
}

#[component]
pub fn Accueil() -> Element {
    let etat = use_context::<Etat>();
    let compte = use_social();
    let groupes = use_groupes();
    let mut tirer = use_signal(|| 0.0f64);
    let mut depart = use_signal(|| None::<f64>);
    let mut rafraichit = use_signal(|| false);

    // Le fil des comptes dépend de la session (comptes suivis d’abord) : chargé une fois connue.
    use_effect(move || {
        let pret = *compte.pret.read();
        let s = session();
        let f = FIL.read();
        if pret && s.is_some() && f.pour != s && !f.en_cours {
            spawn_forever(charger_fil(true));
        }
    });
    use_hook(|| {
        if !SUIVIS.peek().is_empty() {
            *BIENVENUE.write() = false;
        }
    });
    use_effect(move || {
        if *compte.connecte.read() && *SUIVIS_CHARGES.read() && SUIVIS.read().is_empty() && !*BIENVENUE.peek() {
            *BIENVENUE.write() = true;
        }
    });

    let items = use_memo(move || {
        let f = FIL.read();
        let meta = etat.meta.read().clone();
        let index = etat.index.read().clone();
        let _ = SIGNALES.read();
        let mut v: Vec<Item> = f
            .posts
            .iter()
            .filter(|p| !etat::masque(&format!("post:{}", p.id), Some(&p.author_id)))
            .map(|p| Item::Membre { post: p.clone(), ligne: p.recipe_id.as_deref().and_then(|r| index.trouver(r)) })
            .collect();
        // Les comptes pays une fois toutes les publications des comptes affichées, et tous les
        // pays qui publient chargés (sinon l’ordre changerait pendant le chargement).
        if let Some(m) = meta.as_ref() {
            if f.fini && m.publient.iter().all(|c| index.a(c)) {
                v.extend(publications(m, &index, 0, f.auto, maintenant()).into_iter().map(Item::Pays));
            }
        }
        Items(Rc::new(v))
    });
    use_effect(move || etat::demander_engagement(items.read().0.iter().map(Item::cible)));
    use_effect(|| {
        if let Some(e) = crate::element("fil") {
            e.set_scroll_top(*DEFILEMENT.peek());
        }
    });

    let mut rafraichir = move || {
        rafraichit.set(true);
        spawn(async move {
            let cibles: Vec<String> = items.peek().0.iter().map(Item::cible).collect();
            etat::rafraichir_engagement(cibles);
            charger_stories().await;
            charger_fil(true).await;
            if *compte.connecte.peek() {
                verifier_activite().await;
            }
            dormir(250).await;
            rafraichit.set(false);
        });
    };

    let meta = etat.meta.read().clone();
    let liste = items.read().0.clone();
    let f = FIL.read().clone();
    let total_auto = meta.as_ref().map_or(0, |m| pays::nombre_publications(m, &etat.index.read()));
    let bienvenue = BIENVENUE() && compte.connecte.read().to_owned();
    let personne_suivie = SUIVIS.read().is_empty();
    let tire = tirer();
    let hauteur_tirer = if rafraichit() { 48.0 } else { tire };
    let nom_cote = compte.nom().unwrap_or_else(|| "Mode découverte".into());
    let ma_photo = crate::profil::use_ma_photo();
    rsx! {
        div { class: "accueil-social",
            header { class: "fil-haut",
                // « + » de création : panneau « Créer » (Publication, Story ; maquette 13).
                button { class: "bouton-icone", "aria-label": "Créer", "data-creer": "", onclick: move |_| crate::creation::ouvrir_panneau(), {ico("plus", "")} }
                h1 { class: "marque", "cuisine commune" }
                Link { to: Route::Notifications {}, class: if ACTIVITE_NOUVELLE() { "bouton-icone point" } else { "bouton-icone" }, "aria-label": "Notifications", "data-notifications": "", {ico("coeur", "")} }
            }
            div { class: "fil-corps",
                div {
                    class: "defile fil", id: "fil",
                    onscroll: move |_| {
                        let Some(e) = crate::element("fil") else { return };
                        *DEFILEMENT.write() = e.scroll_top();
                        if e.scroll_top() + e.client_height() * 2 > e.scroll_height() {
                            let fini = FIL.peek().fini;
                            if !fini {
                                spawn_forever(charger_fil(false));
                            } else if FIL.peek().auto < total_auto {
                                FIL.write().auto += PAR_PAGE;
                            }
                        }
                    },
                    ontouchstart: move |e: TouchEvent| {
                        let haut = crate::element("fil").map_or(1, |x| x.scroll_top());
                        depart.set(if haut <= 0 { e.touches().first().map(|t| t.client_coordinates().y) } else { None });
                    },
                    ontouchmove: move |e: TouchEvent| {
                        if let (Some(y0), Some(t)) = (depart(), e.touches().first()) {
                            tirer.set(((t.client_coordinates().y - y0) * 0.5).clamp(0.0, 90.0));
                        }
                    },
                    ontouchend: move |_| {
                        if tirer() > 60.0 && !rafraichit() { rafraichir() }
                        tirer.set(0.0);
                        depart.set(None);
                    },
                    div { class: "tirer", style: "height: {hauteur_tirer}px",
                        span { class: if rafraichit() { "roue tourne" } else { "roue" }, style: "transform: rotate({tire * 4.0}deg); opacity: {(tire / 60.0).min(1.0)}", {ico("rotation", "")} }
                    }
                    // Comme Instagram : la rangée de stories (avec « Votre story ») reste en haut,
                    // même pour un compte neuf qui ne suit encore personne.
                    Rail { groupes: groupes() }
                    if bienvenue {
                        Bienvenue {}
                    }
                    if !(bienvenue && personne_suivie) {
                        if f.hors_ligne {
                            p { class: "statut-fil", {ico("hors_ligne", "")} "Hors ligne : les comptes pays restent visibles." }
                        }
                        div { class: "publications", role: "feed", "aria-label": "Publications", "aria-busy": "{f.en_cours}",
                            for (i, item) in liste.iter().enumerate() {
                                Carte { key: "{item.cle()}", item: item.clone(), position: i, anneau: anneau(&groupes(), &item.groupe()) }
                            }
                        }
                        if liste.is_empty() {
                            p { class: "attente", "Chargement du fil…" }
                        } else if f.fini && f.auto >= total_auto {
                            p { class: "attente", "Vous êtes à jour." }
                        }
                    }
                }
                aside { class: "fil-cote",
                    // Ordinateur : la barre de gauche n’a pas encore « Notifications » (lib.rs).
                    div { class: "ligne-sociale moi-cote",
                        if ma_photo.is_some() {
                            span { class: "av moi", style: crate::profil::fond_photo(ma_photo.as_ref()), role: "img", "aria-label": "Votre photo de profil", "data-photo-profil": "" }
                        } else {
                            span { class: "av moi", "{initiale(&nom_cote)}" }
                        }
                        p { class: "tx", b { "{nom_cote}" } }
                        Link { to: Route::Notifications {}, class: if ACTIVITE_NOUVELLE() { "lien-texte point" } else { "lien-texte" }, "Notifications" }
                    }
                    Suggestions {}
                }
            }
            Couches {}
            crate::creation::PanneauCreer {}
        }
    }
}

/// Rangée de stories : votre story, la communauté, puis les comptes pays.
#[component]
fn Rail(groupes: Groupes) -> Element {
    let compte = crate::compte::use_compte();
    let navigateur = use_navigator();
    let vus = VUS.read().clone();
    let connecte = *compte.connecte.read();
    let a_le_sien = groupes.0.iter().any(|g| g.propre);
    let nom = compte.nom().unwrap_or_default();
    let ma_photo = crate::profil::use_ma_photo();
    rsx! {
        nav { class: "rail", "aria-label": "Stories",
            // Votre story : sans story active, le cercle (et son petit « + » bleu) ouvre l’appareil photo.
            if connecte && !a_le_sien {
                div { class: "st",
                    button { class: "anneau moi", "aria-label": "Créer votre story", "data-votre-story": "", onclick: move |_| crate::creation::creer_story(navigateur, None),
                        if ma_photo.is_some() {
                            i { style: crate::profil::fond_photo(ma_photo.as_ref()), "data-photo-profil": "" }
                        } else {
                            i { "{initiale(&nom)}" }
                        }
                        span { class: "plus-story", "aria-hidden": "true", {ico("plus", "")} }
                    }
                    span { class: "n muted", "Votre story" }
                }
            }
            for g in groupes.0.iter() {
                div { key: "{g.id}", class: "st",
                    button {
                        class: if g.vu(&vus) { "anneau vu" } else { "anneau" },
                        "aria-label": "Story de {g.nom}",
                        "data-groupe": "{g.id}",
                        onclick: { let id = g.id.clone(); move |_| ouvrir_story(navigateur, &id) },
                        if let Some(p) = &g.pays {
                            i { style: "background-image:url({drapeau(p)})" }
                        } else if let Some(photo) = g.photo_affichee() {
                            i { style: crate::profil::fond_photo(Some(&photo)), "data-photo-profil": "" }
                        } else {
                            i { "{initiale(&g.nom)}" }
                        }
                    }
                    span { class: if g.vu(&vus) || g.propre { "n muted" } else { "n" }, "{g.etiquette}" }
                }
            }
        }
    }
}

/// Fil vide : comptes officiels à suivre (maquette 42).
#[component]
fn Bienvenue() -> Element {
    let etat = use_context::<Etat>();
    let compte = crate::compte::use_compte();
    let meta = etat.meta.read().clone();
    let index = etat.index.read().clone();
    let suivis = SUIVIS.read().clone();
    let Some(m) = meta else { return rsx! {} };
    rsx! {
        section { class: "bienvenue",
            h2 { "Bienvenue ! Suivez des comptes pour remplir votre fil" }
            for code in m.publient.iter() {
                {
                    let cible = format!("country:{code}");
                    let nombre = index.0.iter().find(|(p, _)| p == code).map_or(0, |(_, l)| l.len());
                    let suivi = suivis.contains(&cible);
                    rsx! {
                        div { key: "{code}", class: "ligne-sociale",
                            span { class: "av", style: "background-image:url({drapeau(code)})" }
                            p { class: "tx", b { "{pseudo_pays(&m, code)}" } br {} small { "Compte officiel · {compteur(nombre as u64)} recettes" } }
                            button { class: if suivi { "btn g" } else { "btn p" }, "data-suivre": "{cible}", onclick: move |_| suivre(compte, cible.clone()), if suivi { "Abonné(e)" } else { "Suivre" } }
                        }
                    }
                }
            }
        }
    }
}

/// Colonne de droite sur ordinateur : comptes pays pas encore suivis.
#[component]
fn Suggestions() -> Element {
    let etat = use_context::<Etat>();
    let compte = crate::compte::use_compte();
    let meta = etat.meta.read().clone();
    let suivis = SUIVIS.read().clone();
    let Some(m) = meta else { return rsx! {} };
    let a_suivre: Vec<String> = m.publient.iter().filter(|c| !suivis.contains(&format!("country:{c}"))).take(5).cloned().collect();
    if a_suivre.is_empty() {
        return rsx! {};
    }
    rsx! {
        section { class: "suggestions",
            h3 { "Suggestions pour vous" }
            for code in a_suivre {
                div { key: "{code}", class: "ligne-sociale",
                    span { class: "av petit", style: "background-image:url({drapeau(&code)})" }
                    p { class: "tx", b { "{pseudo_pays(&m, &code)}" } br {} small { "Compte officiel" } }
                    button { class: "lien-texte", onclick: { let c = format!("country:{code}"); move |_| suivre(compte, c.clone()) }, "Suivre" }
                }
            }
        }
    }
}

/// Une publication du fil (même présentation pour un compte et pour un compte pays).
#[component]
pub fn Carte(item: Item, position: usize, anneau: Option<bool>) -> Element {
    let etat = use_context::<Etat>();
    let compte = crate::compte::use_compte();
    let navigateur = use_navigator();
    let mut ouverte = use_signal(|| false);
    let mut eclat = use_signal(|| false);
    let meta = etat.meta.read().clone();
    let nom = item.nom(meta.as_deref());
    let cible = item.cible();
    let auteur = item.auteur();
    let eng = engagement(&cible);
    let ligne = item.ligne();
    let det = ligne.as_ref().and_then(|l| detail(etat, &l.id));
    let propre = item.auteur_id().is_some_and(|a| compte.id().as_deref() == Some(a));
    let suivi = SUIVIS.read().contains(&auteur);
    let enregistre = ligne.as_ref().is_some_and(|l| compte.est_favori(&l.id));
    let pays_nom = ligne.as_ref().and_then(|l| meta.as_ref().map(|m| m.nom(&l.pays).to_owned()));
    let sous_titre = match (pays_nom, det.as_ref().map(|d| d.region.clone()).filter(|r| !r.is_empty())) {
        (Some(p), Some(r)) => format!("{p} · {r}"),
        (Some(p), None) => p,
        _ => String::new(),
    };
    let (image, srcset, alt) = match &item {
        Item::Pays(p) => (p.ligne.image(960).unwrap_or_default(), format!("{} 480w, {} 960w", p.ligne.image(480).unwrap_or_default(), p.ligne.image(960).unwrap_or_default()), format!("Photo de {}", p.ligne.titre)),
        Item::Membre { post, .. } => (post.photo_url.clone(), String::new(), format!("Publication de {}", post.author_name)),
    };
    let groupe = item.groupe();
    let item_rc = Rc::new(item.clone());
    let pays_drapeau = match &item {
        Item::Pays(p) => Some(p.pays.clone()),
        _ => None,
    };
    let photo_auteur = match &item {
        Item::Membre { post, .. } => crate::profil::photo_membre(&post.author_id, post.author_photo_url.as_ref()),
        Item::Pays(_) => None,
    };
    let c_aime = cible.clone();
    let c_double = cible.clone();
    let it_comm = item.clone();
    let it_comm2 = item.clone();
    rsx! {
        article { class: "post", "data-publication": if matches!(item, Item::Pays(_)) { "pays" } else { "membre" }, "data-cible": "{cible}",
            header { class: "ph",
                match anneau {
                    Some(vu) => rsx! {
                        button { class: if vu { "mini vu" } else { "mini" }, "aria-label": "Voir la story de {nom}", onclick: { let g = groupe.clone(); move |_| ouvrir_story(navigateur, &g) },
                            Avatar { pays: pays_drapeau.clone(), photo: photo_auteur.clone(), nom: nom.clone() }
                        }
                    },
                    None => rsx! { Link { to: crate::profil::route_de(&auteur, meta.as_deref()), class: "mini sans", "aria-label": "Profil de {nom}", Avatar { pays: pays_drapeau.clone(), photo: photo_auteur.clone(), nom: nom.clone() } } },
                }
                span { class: "who",
                    b { Link { to: crate::profil::route_de(&auteur, meta.as_deref()), class: "nom-profil", "data-profil-lien": "{auteur}", "{nom}" } if matches!(item, Item::Pays(_)) { span { class: "certifie", "aria-label": "Compte officiel", {ico("certifie", "")} } } }
                    if !sous_titre.is_empty() { small { "{sous_titre}" } }
                }
                if !propre && !suivi {
                    button { class: "suivre", "data-suivre": "{auteur}", onclick: { let a = auteur.clone(); move |_| suivre(compte, a.clone()) }, "Suivre" }
                }
                button { class: "bouton-icone", "aria-label": "Plus d’options", "data-options": "", onclick: move |_| ouvrir(Couche::Options(item_rc.clone())), {ico("options", "")} }
            }
            div { class: if matches!(item, Item::Pays(_)) { "media pays" } else { "media" },
                ondoubleclick: move |_| {
                    aimer(compte, c_double.clone(), Some(true));
                    eclat.set(true);
                    spawn(async move { dormir(900).await; eclat.set(false); });
                },
                if srcset.is_empty() {
                    img { class: "photo", src: "{image}", alt: "{alt}", loading: if position < 2 { "eager" } else { "lazy" }, decoding: "async", draggable: "false" }
                } else {
                    img { class: "photo", src: "{image}", srcset: "{srcset}", sizes: "(min-width: 768px) 470px, 100vw", alt: "{alt}", loading: if position < 2 { "eager" } else { "lazy" }, decoding: "async", draggable: "false" }
                }
                if eclat() { span { class: "eclat", {ico("coeur", "")} } }
            }
            div { class: "acts",
                button { class: if eng.liked { "act aime" } else { "act" }, "aria-pressed": "{eng.liked}", "aria-label": if eng.liked { "Je n’aime plus" } else { "J’aime" }, "data-aimer": "",
                    onclick: move |_| aimer(compte, c_aime.clone(), None),
                    {ico("coeur", "")}
                    if eng.likes > 0 { span { class: "c", "{compteur(eng.likes)}" } }
                }
                button { class: "act", "aria-label": "Commentaires", "data-commenter": "", onclick: move |_| commentaires_de(&it_comm),
                    {ico("bulle", "")}
                    if eng.comments > 0 { span { class: "c", "{compteur(eng.comments)}" } }
                }
                button { class: "act", "aria-label": "Partager", onclick: { let (l, i) = (ligne.clone(), item.clone()); move |_| match &l {
                    Some(l) if matches!(i, Item::Pays(_)) => etat::partager(&l.titre, &format!("/recette/{}", l.id)),
                    _ => etat::partager("Cuisine Commune", &format!("/p/{}", i.lien())),
                } }, {ico("envoyer", "")} }
                span { class: "sp" }
                if let Some(l) = ligne.clone() {
                    button { class: if enregistre { "act enregistre" } else { "act" }, "aria-pressed": "{enregistre}", "aria-label": if enregistre { "Retirer des enregistrements" } else { "Enregistrer" },
                        onclick: move |_| if compte.utilisateur.peek().is_some() { compte.basculer_favori(&l.id) } else { ouvrir(Couche::Invite("Connectez-vous pour enregistrer une recette.")) },
                        {ico("signet", "")}
                    }
                }
            }
            if eng.likes > 0 {
                p { class: "cap aime-par",
                    if let Some(qui) = eng.liked_by.clone() {
                        "Aimé par " b { if eng.liked { "vous" } else { "{qui}" } }
                        if eng.likes > 1 { " et " b { if eng.likes == 2 { "1 autre personne" } else { "{compteur(eng.likes - 1)} autres personnes" } } }
                    } else {
                        b { if eng.likes == 1 { "1 J’aime" } else { "{compteur(eng.likes)} J’aime" } }
                    }
                }
            }
            Legende { item: item.clone(), nom: nom.clone(), ouverte: ouverte(), ouvrir: move |_| ouverte.set(true) }
            if eng.comments > 0 {
                button { class: "cap voir-commentaires", onclick: move |_| commentaires_de(&it_comm2),
                    if eng.comments == 1 { "Voir le commentaire" } else { "Voir les {compteur(eng.comments)} commentaires" }
                }
            }
            Link { to: Route::Publication { id: item.lien() }, class: "time", "{il_y_a(item.cree(), maintenant())}" }
        }
    }
}

/// Rond de l’en-tête d’une publication : drapeau d’un compte pays, photo de profil, ou initiale.
#[component]
fn Avatar(pays: Option<String>, photo: Option<String>, nom: String) -> Element {
    match (pays, photo) {
        (Some(p), _) => rsx! { i { style: "background-image:url({drapeau(&p)})" } },
        (None, Some(photo)) => rsx! { i { style: crate::profil::fond_photo(Some(&photo)), "data-photo-profil": "" } },
        (None, None) => rsx! { i { "{initiale(&nom)}" } },
    }
}

/// Description coupée à deux lignes avec « … plus », qui déroule sur place toute la recette.
#[component]
fn Legende(item: Item, nom: String, ouverte: bool, ouvrir: EventHandler<()>) -> Element {
    let etat = use_context::<Etat>();
    let navigateur = use_navigator();
    let ligne = item.ligne();
    let det = ligne.as_ref().and_then(|l| detail(etat, &l.id));
    let tete = match &item {
        Item::Pays(p) => match det.as_ref().filter(|d| !d.description.is_empty()) {
            Some(d) => format!("{} — {}", p.ligne.titre, d.description),
            None => p.ligne.titre.clone(),
        },
        Item::Membre { post, .. } => post.caption.clone(),
    };
    if tete.is_empty() && ligne.is_none() {
        return rsx! {};
    }
    let drapeau_pays = match &item {
        Item::Pays(p) => Some(p.pays.clone()),
        _ => None,
    };
    let a_plus = ligne.is_some() || tete.chars().count() > 90 || tete.contains('\n');
    if !ouverte {
        let texte_court = if tete.is_empty() { ligne.as_ref().map(|l| l.titre.clone()).unwrap_or_default() } else { tete.clone() };
        return rsx! {
            div { class: "cap legende fermee", "data-legende": "fermee",
                p {
                    b { Link { to: crate::profil::route_de(&item.auteur(), etat.meta.read().as_deref()), class: "nom-profil", "{nom}" } }
                    if let Some(p) = &drapeau_pays { img { class: "f", src: "{drapeau(p)}", alt: "" } }
                    " {texte_court}"
                }
                if a_plus { button { class: "plus", onclick: move |_| ouvrir.call(()), "… plus" } }
            }
        };
    }
    rsx! {
        div { class: "cap legende", "data-legende": "ouverte",
            p {
                b { Link { to: crate::profil::route_de(&item.auteur(), etat.meta.read().as_deref()), class: "nom-profil", "{nom}" } }
                if let Some(p) = &drapeau_pays { img { class: "f", src: "{drapeau(p)}", alt: "" } }
                " {tete}"
            }
            if let Some(l) = ligne.clone() {
                div { class: "recette",
                    if matches!(item, Item::Membre { .. }) { p { b { "{l.titre}" } } }
                    match det.clone() {
                        Some(d) => rsx! {
                            p { class: "muted", "{d.total_time} min · {d.difficulty} · {d.servings} portions" }
                            p { class: "titre-recette", "Ingrédients" }
                            ul {
                                for (i, ing) in d.ingredients.iter().enumerate() {
                                    li { key: "{i}",
                                        {
                                            let q = quantite_lisible(ing.quantity, ing.unit.as_deref());
                                            let note = ing.note.clone().map(|n| format!(" ({n})")).unwrap_or_default();
                                            if q.is_empty() { format!("{}{note}", ing.item) } else { format!("{q} {}{note}", ing.item) }
                                        }
                                    }
                                }
                            }
                            p { class: "titre-recette", "Préparation" }
                            ol {
                                for (i, e) in d.steps.iter().enumerate() { li { key: "{i}", "{e}" } }
                            }
                            if !d.tip.is_empty() { p { "{d.tip}" } }
                        },
                        None => rsx! { p { class: "muted", "Chargement de la recette…" } },
                    }
                    button { class: "lien-recette", onclick: move |_| { navigateur.push(Route::FicheRecette { id: l.id.clone() }); }, {ico("livre", "")} "Ouvrir la fiche recette" }
                }
            }
        }
    }
}
