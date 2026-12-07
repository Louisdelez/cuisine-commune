//! Explorer (maquettes 2, 20 et 21) : recherche instantanée dans les recettes déjà chargées,
//! puces de filtres rapides, panneau « Filtres » qui monte du bas, grille de trois colonnes.
//!
//! La recherche en haut trouve aussi les comptes (plan §2.4, maquette 20) : dès qu’on tape, les
//! onglets « Recettes », « Comptes » et « Pays » apparaissent. Les recettes restent la grille
//! principale, précédée des meilleurs comptes et pays trouvés ; « Comptes » liste les membres
//! (`GET /api/v2/comptes?q=`), « Pays » les comptes officiels `cuisine.<pays>`. Chaque ligne ouvre
//! le profil (`/u/<compte>`) et permet de suivre le compte.
use crate::api::{appeler, encoder, Methode};
use crate::catalogue::{melange_du_jour, Ligne, Meta, MOMENTS};
use crate::ecrans::fiche::dormir;
use crate::profil::{route_de, Avatar, Ligne as Compte};
use crate::social::{pseudo_pays, suivre, use_social, Couches, SUIVIS};
use crate::{element, icone, Etat, Index, Route};
use cuisine_coeur::texte::{cle, commence_un_mot};
use dioxus::prelude::*;
use serde_json::Value;
use std::cell::Cell;
use std::rc::Rc;

/// Onglet des résultats d’une recherche (maquette 20).
#[derive(Clone, Copy, Debug, PartialEq)]
enum Onglet {
    Recettes,
    Comptes,
    Pays,
}

/// Onglet choisi, gardé quand on ouvre un profil ou une fiche puis revient.
static ONGLET: GlobalSignal<Onglet> = Signal::global(|| Onglet::Recettes);

/// Comptes trouvés par le serveur pour une recherche (`pour`) ; `Err` : serveur indisponible.
#[derive(Clone, Debug, PartialEq)]
struct Trouves {
    pour: String,
    comptes: Result<Vec<Compte>, String>,
}

static TROUVES: GlobalSignal<Option<Trouves>> = Signal::global(|| None);

thread_local! {
    /// Numéro de la dernière recherche de comptes : une réponse plus ancienne est ignorée.
    static RECHERCHE: Cell<u32> = const { Cell::new(0) };
}

/// Texte envoyé à la recherche de comptes (sans `@`, 60 caractères au plus comme le serveur).
fn texte_comptes(requete: &str) -> String {
    requete.trim().trim_start_matches('@').trim().chars().take(60).collect()
}

/// Comptes pays dont le nom (« Corée du Sud »), le nom d’utilisateur (« cuisine.coree_du_sud »)
/// ou le code (« KR ») correspond à la recherche, dans l’ordre du catalogue.
fn pays_trouves(meta: &Meta, requete: &str) -> Vec<String> {
    let q = cle(requete.trim().trim_start_matches('@'));
    if q.is_empty() {
        return Vec::new();
    }
    meta.ordre
        .iter()
        .filter(|code| commence_un_mot(&cle(meta.nom(code)), &q) || commence_un_mot(&cle(&pseudo_pays(meta, code)), &q) || code.eq_ignore_ascii_case(&q))
        .cloned()
        .collect()
}

/// Lance (après une courte pause de frappe) la recherche de comptes de `requete`.
fn chercher_comptes(requete: &str) {
    let q = texte_comptes(requete);
    let numero = RECHERCHE.with(|r| {
        r.set(r.get().wrapping_add(1));
        r.get()
    });
    if q.is_empty() || TROUVES.peek().as_ref().is_some_and(|t| t.pour == q && t.comptes.is_ok()) {
        return;
    }
    spawn(async move {
        dormir(250).await;
        if RECHERCHE.with(Cell::get) != numero {
            return;
        }
        let resultat = appeler(Methode::Get, &format!("/api/v2/comptes?q={}", encoder(&q)), None, None).await;
        if RECHERCHE.with(Cell::get) != numero {
            return;
        }
        let comptes = match resultat {
            Ok(v) => Ok(v.get("comptes").and_then(Value::as_array).into_iter().flatten().filter_map(|c| serde_json::from_value::<Compte>(c.clone()).ok()).collect()),
            Err(e) if e.hors_ligne() => Err("Recherche de comptes indisponible hors ligne.".to_owned()),
            Err(e) => Err(if e.message.is_empty() { "Recherche de comptes indisponible.".to_owned() } else { e.message }),
        };
        *TROUVES.write() = Some(Trouves { pour: q, comptes });
    });
}

#[derive(Clone, Debug, Default, PartialEq)]
pub struct Filtres {
    pub moment: Option<usize>,
    pub minutes: Option<u32>,
    pub vegetarien: bool,
    pub pays: Option<String>,
}

impl Filtres {
    fn garde(&self, l: &Ligne) -> bool {
        self.moment.is_none_or(|m| l.moments & (1 << m) != 0)
            && self.minutes.is_none_or(|m| l.minutes <= m)
            && (!self.vegetarien || l.vegetarien())
            && self.pays.as_deref().is_none_or(|p| l.pays == p)
    }
    fn nombre(&self) -> usize {
        usize::from(self.moment.is_some()) + usize::from(self.minutes.is_some()) + usize::from(self.vegetarien) + usize::from(self.pays.is_some())
    }
}

/// Filtres et position de la grille, gardés quand on ouvre une fiche puis revient.
#[derive(Clone, Copy)]
pub struct EtatExplorer {
    pub filtres: Signal<Filtres>,
    pub defilement: Signal<i32>,
    pub panneau: Signal<bool>,
}

#[derive(Clone)]
pub struct Liste(pub Rc<Vec<Rc<Ligne>>>);
impl PartialEq for Liste {
    fn eq(&self, other: &Self) -> bool {
        Rc::ptr_eq(&self.0, &other.0)
    }
}

/// 23 200 avec l’espace fine des nombres français.
pub fn nombre_lisible(n: usize) -> String {
    cuisine_coeur::courses::nombre_francais(n as f64)
}

pub fn aujourdhui() -> String {
    let d = js_sys::Date::new_0();
    format!("{:04}-{:02}-{:02}", d.get_full_year(), d.get_month() + 1, d.get_date())
}

thread_local! {
    /// Dernière recherche : (requête en clé, filtres, index, positions trouvées dans l’ordre).
    /// Quand on ajoute des lettres, les résultats ne peuvent que se restreindre : on ne cherche
    /// alors que parmi les précédents (même ordre final qu’une recherche complète).
    static DERNIERE: std::cell::RefCell<Option<(String, Filtres, usize, Vec<u32>)>> = const { std::cell::RefCell::new(None) };
}

fn resultats(index: &Index, requete: &str, filtres: &Filtres) -> Vec<Rc<Ligne>> {
    let toutes: Vec<&Rc<Ligne>> = index.lignes().collect();
    let cle_requete = cuisine_coeur::texte::cle(requete);
    let adresse_index = Rc::as_ptr(&index.0) as usize;
    let candidats: Option<Vec<u32>> = DERNIERE.with(|d| {
        d.borrow().as_ref().filter(|(c, f, a, _)| *a == adresse_index && f == filtres && !c.is_empty() && cle_requete.starts_with(c.as_str())).map(|x| x.3.clone())
    });
    let m = cuisine_coeur::texte::mots(requete);
    let positions: Box<dyn Iterator<Item = u32>> = match candidats {
        Some(c) => Box::new(c.into_iter()),
        None => Box::new(0..toutes.len() as u32),
    };
    let mut trouves: Vec<(u32, u32)> = positions
        .filter(|&i| filtres.garde(toutes[i as usize]))
        .filter_map(|i| {
            let s = toutes[i as usize].score(&m);
            (s > 0).then_some((s, i))
        })
        .collect();
    let garder = trouves.iter().map(|x| x.1).collect();
    DERNIERE.with(|d| *d.borrow_mut() = Some((cle_requete, filtres.clone(), adresse_index, garder)));
    if !m.is_empty() {
        trouves.sort_by(|a, b| b.0.cmp(&a.0).then(a.1.cmp(&b.1)));
    }
    let mut liste: Vec<Rc<Ligne>> = trouves.into_iter().map(|(_, i)| toutes[i as usize].clone()).collect();
    if requete.trim().is_empty() {
        melange_du_jour(&mut liste, &aujourdhui());
    }
    liste
}

#[component]
pub fn Explorer() -> Element {
    let etat = use_context::<Etat>();
    let explorer = use_context::<EtatExplorer>();
    let mut requete = etat.requete;
    let mut filtres = explorer.filtres;
    let mut panneau = explorer.panneau;
    let liste = use_memo(move || Liste(Rc::new(resultats(&etat.index.read(), &requete.read(), &filtres.read()))));
    let compte = use_social();
    use_effect(move || chercher_comptes(&requete.read()));
    let meta = etat.meta.read().clone();
    let charges = etat.index.read().0.len();
    let total_pays = meta.as_ref().map_or(0, |m| m.ordre.len());
    let f = filtres.read().clone();
    let nombre = liste.read().0.len();
    let puce = |actif: bool| if actif { "chip on" } else { "chip" };
    let q = texte_comptes(&requete.read());
    let recherche = !q.is_empty();
    let onglet = if recherche { ONGLET() } else { Onglet::Recettes };
    let pays: Vec<String> = meta.as_ref().map(|m| pays_trouves(m, &q)).unwrap_or_default();
    let trouves = TROUVES.read().clone().filter(|t| t.pour == q);
    let membres: Option<Result<Vec<Compte>, String>> = trouves.map(|t| t.comptes);
    let moi = if *compte.connecte.read() { compte.id() } else { None };
    // Aperçu au-dessus de la grille des recettes : les pays d’abord, puis les membres (3 au plus).
    let mut apercu: Vec<Element> = Vec::new();
    if recherche {
        if let Some(m) = meta.as_ref() {
            for code in pays.iter().take(3) {
                apercu.push(ligne_pays(m, code));
            }
        }
        if let Some(Ok(l)) = &membres {
            for c in l.iter().take(3usize.saturating_sub(apercu.len())) {
                apercu.push(ligne_membre(c, moi.as_deref()));
            }
        }
    }
    let nombre_comptes = pays.len() + membres.as_ref().and_then(|r| r.as_ref().ok()).map_or(0, Vec::len);
    let entete = if apercu.is_empty() {
        None
    } else {
        let tout = if !pays.is_empty() && membres.as_ref().is_none_or(|r| r.as_ref().map_or(true, Vec::is_empty)) { Onglet::Pays } else { Onglet::Comptes };
        Some(rsx! {
            section { class: "apercu-comptes", "aria-label": "Comptes", "data-apercu-comptes": "",
                header { class: "apercu-tete",
                    h2 { "Comptes" }
                    if nombre_comptes > apercu.len() {
                        button { class: "lien-texte", "data-voir-comptes": "", onclick: move |_| *ONGLET.write() = tout, "Voir tout" }
                    }
                }
                div { class: "liste-comptes", {apercu.into_iter()} }
                h2 { class: "apercu-recettes", "Recettes" }
            }
        })
    };
    rsx! {
        div { class: "explorer",
            div { class: "search",
                {icone("loupe")}
                input {
                    r#type: "search", value: "{requete}", placeholder: "Rechercher une recette, un pays, un compte",
                    "aria-label": "Rechercher une recette, un pays ou un compte", autocomplete: "off", enterkeyhint: "search",
                    oninput: move |e| requete.set(e.value()),
                }
                if !requete.read().is_empty() {
                    button { class: "effacer", "aria-label": "Effacer la recherche", onclick: move |_| requete.set(String::new()), {icone("fermer")} }
                }
            }
            if recherche {
                div { class: "chips onglets-recherche", role: "tablist", "aria-label": "Résultats",
                    for (o, nom) in [(Onglet::Recettes, "Recettes"), (Onglet::Comptes, "Comptes"), (Onglet::Pays, "Pays")] {
                        button { key: "{nom}", role: "tab", class: puce(onglet == o), "aria-selected": "{onglet == o}", "data-onglet-recherche": "{nom}",
                            onclick: move |_| *ONGLET.write() = o, "{nom}" }
                    }
                }
            }
            if onglet == Onglet::Comptes {
                div { class: "defile resultats-comptes", "data-resultats": "comptes",
                    match membres.clone() {
                        None => rsx! { p { class: "attente", "Recherche des comptes…" } },
                        Some(Err(e)) => rsx! { p { class: "attente", "{e}" } },
                        Some(Ok(l)) if l.is_empty() => rsx! { p { class: "attente", "Aucun compte trouvé pour « {q} »." } },
                        Some(Ok(l)) => rsx! { div { class: "liste-comptes", for c in l.iter() { {ligne_membre(c, moi.as_deref())} } } },
                    }
                }
            } else if onglet == Onglet::Pays {
                div { class: "defile resultats-comptes", "data-resultats": "pays",
                    if pays.is_empty() {
                        p { class: "attente", "Aucun pays ne correspond à « {q} »." }
                    } else if let Some(m) = meta.as_ref() {
                        div { class: "liste-comptes", for code in pays.iter() { {ligne_pays(m, code)} } }
                    }
                }
            } else {
            div { class: "chips", role: "toolbar", "aria-label": "Filtres rapides",
                button { class: puce(f.nombre() > 0), onclick: move |_| panneau.set(true),
                    {icone("filtres")} "Filtres"
                    if f.nombre() > 0 { span { class: "compte", "{f.nombre()}" } }
                }
                if let (Some(p), Some(m)) = (f.pays.clone(), meta.as_ref()) {
                    button { class: "chip on", "aria-label": "Retirer le filtre {m.nom(&p)}", onclick: move |_| filtres.write().pays = None,
                        img { class: "f", src: "/flags/{p.to_lowercase()}.svg", alt: "" } "{m.nom(&p)}" {icone("fermer")}
                    }
                }
                for (i, (_, nom)) in MOMENTS.iter().enumerate() {
                    button { key: "{nom}", class: puce(f.moment == Some(i)), "aria-pressed": "{f.moment == Some(i)}",
                        onclick: move |_| { let mut w = filtres.write(); w.moment = if w.moment == Some(i) { None } else { Some(i) }; },
                        "{nom}"
                    }
                }
                button { class: puce(f.minutes == Some(30)), "aria-pressed": "{f.minutes == Some(30)}",
                    onclick: move |_| { let mut w = filtres.write(); w.minutes = if w.minutes == Some(30) { None } else { Some(30) }; },
                    "≤ 30 min"
                }
                button { class: puce(f.vegetarien), "aria-pressed": "{f.vegetarien}",
                    onclick: move |_| { let mut w = filtres.write(); w.vegetarien = !w.vegetarien; },
                    "Végétarien"
                }
            }
            p { class: "compte-resultats", role: "status",
                if charges < total_pays || meta.is_none() {
                    if let Some(e) = etat.erreur.read().as_ref() { "Catalogue incomplet ({e}). " }
                    "{nombre_lisible(nombre)} recettes · chargement des pays {charges}/{total_pays}…"
                } else if nombre == 0 {
                    "Aucune recette ne correspond. Essayez un autre mot ou retirez un filtre."
                } else {
                    "{nombre_lisible(nombre)} recettes"
                }
            }
            Grille { liste: liste.read().clone(), entete }
            }
            if panneau() { PanneauFiltres {} }
            Couches {}
        }
    }
}

/// Colonnes selon la largeur : 3 sur téléphone, jusqu’à 6 sur grand écran (tuiles ≈ 200 px).
fn colonnes(largeur: f64) -> usize {
    ((largeur / 200.0).floor() as usize).clamp(3, 6)
}

/// Grille fenêtrée : seuls les rangs visibles (et deux de marge) existent dans la page.
#[component]
fn Grille(liste: Liste, entete: Option<Element>) -> Element {
    let explorer = use_context::<EtatExplorer>();
    let mut defilement = explorer.defilement;
    // (premier rang, dernier rang, côté d’une tuile, colonnes)
    let mut fenetre = use_signal(|| (0usize, 12usize, 125.0f64, 3usize));
    let total = liste.0.len();
    let mut mesurer = move || {
        if let Some(e) = element("grille") {
            let largeur = f64::from(e.client_width());
            let par_rang = colonnes(largeur);
            let tuile = (largeur / par_rang as f64).max(1.0);
            let rangs = total.div_ceil(par_rang);
            // Les comptes trouvés passent au-dessus des tuiles : on compte depuis le début des tuiles.
            // (`.grille` est positionnée : c’est elle qui sert de référence à `offsetTop`.)
            let decalage = element("grille-espace").and_then(|x| wasm_bindgen::JsCast::dyn_into::<web_sys::HtmlElement>(x).ok()).map_or(0.0, |x| f64::from(x.offset_top()));
            let haut = (f64::from(e.scroll_top()) - decalage).max(0.0);
            let premier = ((haut / tuile).floor() as usize).saturating_sub(2);
            let dernier = (((haut + f64::from(e.client_height())) / tuile).ceil() as usize + 2).min(rangs);
            let nouvelle = (premier, dernier, tuile, par_rang);
            if *fenetre.peek() != nouvelle {
                fenetre.set(nouvelle);
            }
        }
    };
    // Nouvelle liste : en haut ; retour depuis une fiche : à la même place.
    let premiere = use_hook(|| std::cell::Cell::new(true));
    let liste_effet = liste.clone();
    use_effect(use_reactive!(|liste_effet| {
        let _ = &liste_effet;
        if let Some(e) = element("grille") {
            if premiere.replace(false) {
                e.set_scroll_top(*defilement.peek());
            } else {
                e.set_scroll_top(0);
            }
        }
        mesurer();
    }));
    // Changement de taille de fenêtre ou de sens du téléphone.
    use_hook(move || {
        let rappel = wasm_bindgen::closure::Closure::<dyn FnMut()>::new(move || mesurer());
        if let Some(w) = web_sys::window() {
            let _ = w.add_event_listener_with_callback("resize", wasm_bindgen::JsCast::unchecked_ref(rappel.as_ref()));
        }
        rappel.forget();
    });
    let (premier, dernier, tuile, par_rang) = fenetre();
    let rangs = total.div_ceil(par_rang);
    let fin = (dernier * par_rang).min(total);
    let debut = (premier * par_rang).min(fin);
    rsx! {
        div { id: "grille", class: "grille",
            onscroll: move |_| {
                if let Some(e) = element("grille") { defilement.set(e.scroll_top()); }
                mesurer()
            },
            {entete}
            div { id: "grille-espace", class: "grille-espace", style: "height:{rangs as f64 * tuile}px",
                for i in debut..fin {
                    Tuile { key: "{liste.0[i].id}", ligne: liste.0[i].clone(), x: (i % par_rang) as f64 * tuile, y: (i / par_rang) as f64 * tuile, cote: tuile }
                }
            }
        }
    }
}

#[component]
fn Tuile(ligne: Rc<Ligne>, x: f64, y: f64, cote: f64) -> Element {
    let image = ligne.image(if cote > 200.0 { 480 } else { 160 });
    rsx! {
        Link {
            to: Route::FicheRecette { id: ligne.id.clone() },
            class: if image.is_some() { "tile" } else { "tile noimg" },
            style: "transform:translate({x}px,{y}px);width:{cote}px;height:{cote}px",
            if let Some(src) = image { img { class: "visuel", src: "{src}", alt: "", loading: "lazy", decoding: "async" } }
            img { class: "fl", src: "/flags/{ligne.pays.to_lowercase()}.svg", alt: "" }
            span { class: "ti", "{ligne.titre}" }
        }
    }
}

/// Panneau « Filtres » (maquette 21) : pays, moment, temps, régime.
#[component]
fn PanneauFiltres() -> Element {
    let etat = use_context::<Etat>();
    let explorer = use_context::<EtatExplorer>();
    let mut filtres = explorer.filtres;
    let mut panneau = explorer.panneau;
    let mut brouillon = use_signal(|| filtres.peek().clone());
    let nombre = use_memo(move || resultats(&etat.index.read(), &etat.requete.read(), &brouillon.read()).len());
    let meta = etat.meta.read().clone();
    let b = brouillon.read().clone();
    let puce = |actif: bool| if actif { "chip on" } else { "chip" };
    rsx! {
        div { class: "voile", onclick: move |_| panneau.set(false) }
        div { class: "panneau", role: "dialog", "aria-modal": "true", "aria-label": "Filtres",
            onkeydown: move |e| if e.key() == Key::Escape { panneau.set(false) },
            div { class: "poignee" }
            header { class: "panneau-haut",
                button { class: "lien-texte", onclick: move |_| brouillon.set(Filtres::default()), "Effacer" }
                h2 { "Filtres" }
                button { class: "bouton-icone", "aria-label": "Fermer", onclick: move |_| panneau.set(false), {icone("fermer")} }
            }
            div { class: "panneau-corps",
                h3 { "Moment" }
                div { class: "choix",
                    for (i, (_, nom)) in MOMENTS.iter().enumerate() {
                        button { key: "{nom}", class: puce(b.moment == Some(i)), onclick: move |_| { let mut w = brouillon.write(); w.moment = if w.moment == Some(i) { None } else { Some(i) }; }, "{nom}" }
                    }
                }
                h3 { "Temps total" }
                div { class: "choix",
                    for m in [15u32, 30, 45, 60] {
                        button { key: "{m}", class: puce(b.minutes == Some(m)), onclick: move |_| { let mut w = brouillon.write(); w.minutes = if w.minutes == Some(m) { None } else { Some(m) }; }, "≤ {m} min" }
                    }
                }
                h3 { "Régime" }
                div { class: "choix",
                    button { class: puce(b.vegetarien), onclick: move |_| { let mut w = brouillon.write(); w.vegetarien = !w.vegetarien; }, "Végétarien" }
                }
                h3 { "Pays" }
                div { class: "choix pays",
                    if let Some(m) = meta.as_ref() {
                        for code in m.ordre.iter().cloned() {
                            button { key: "{code}", class: puce(b.pays.as_deref() == Some(code.as_str())),
                                onclick: { let code = code.clone(); move |_| { let mut w = brouillon.write(); w.pays = if w.pays.as_deref() == Some(code.as_str()) { None } else { Some(code.clone()) }; } },
                                img { class: "f", src: "/flags/{code.to_lowercase()}.svg", alt: "" } "{m.nom(&code)}"
                            }
                        }
                    }
                }
            }
            footer { class: "panneau-pied",
                button { class: "btn p big", onclick: move |_| { filtres.set(brouillon.peek().clone()); panneau.set(false); },
                    "Afficher {nombre_lisible(nombre())} recettes"
                }
            }
        }
    }
}

/// Une ligne de résultat : un membre (photo de profil, sinon initiale).
fn ligne_membre(c: &Compte, moi: Option<&str>) -> Element {
    let titre = c.username.clone().or(c.name.clone()).unwrap_or_default();
    let sous_titre = if c.username.is_some() { c.name.clone().unwrap_or_default() } else { String::new() };
    // L’adresse lisible du profil : le nom d’utilisateur s’il existe.
    let route = match &c.username {
        Some(u) => Route::ProfilCompte { compte: u.clone() },
        None => route_de(&c.target, None),
    };
    let propre = c.id.is_some() && c.id.as_deref() == moi;
    rsx! {
        LigneCompte { key: "{c.target}", cible: c.target.clone(), route, titre: titre.clone(), sous_titre, photo: c.photo_url.clone(), pays: None::<String>, certifie: false, propre }
    }
}

/// Une ligne de résultat : le compte officiel d’un pays.
fn ligne_pays(meta: &Meta, code: &str) -> Element {
    let cible = format!("country:{code}");
    rsx! {
        LigneCompte {
            key: "{cible}", route: route_de(&cible, Some(meta)), cible: cible.clone(), titre: pseudo_pays(meta, code),
            sous_titre: format!("{} · Compte officiel", meta.nom(code)), photo: None::<String>, pays: Some(code.to_owned()), certifie: true, propre: false,
        }
    }
}

#[component]
fn LigneCompte(cible: String, route: Route, titre: String, sous_titre: String, photo: Option<String>, pays: Option<String>, certifie: bool, propre: bool) -> Element {
    let compte = crate::compte::use_compte();
    let suivi = SUIVIS.read().contains(&cible);
    let a_suivre = cible.clone();
    rsx! {
        div { class: "ligne-sociale", "data-compte": "{cible}",
            Link { to: route.clone(), class: "lien-avatar", "aria-label": "Profil de {titre}", Avatar { photo, pays, nom: titre.clone(), classe: "moyen" } }
            Link { to: route, class: "tx",
                b { "{titre}" if certifie { span { class: "certifie", "aria-label": "Compte officiel", {crate::social::ico("certifie", "")} } } }
                if !sous_titre.is_empty() { br {} small { "{sous_titre}" } }
            }
            if !propre {
                button { class: if suivi { "btn g" } else { "btn p" }, "data-suivre": "{cible}", onclick: move |_| suivre(compte, a_suivre.clone()),
                    if suivi { "Abonné(e)" } else { "Suivre" }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn texte_de_la_recherche_de_comptes() {
        assert_eq!(texte_comptes("  @marie.cuisine "), "marie.cuisine");
        assert_eq!(texte_comptes("@"), "");
        assert_eq!(texte_comptes(&"x".repeat(80)).chars().count(), 60);
        // Les clés de recherche des pays : accents, majuscules et points ignorés.
        assert!(commence_un_mot(&cle("Corée du Sud"), &cle("coree")));
        assert!(commence_un_mot(&cle("cuisine.coree_du_sud"), &cle("cuisine.cor")));
        assert!(commence_un_mot(&cle("Corée du Sud"), &cle("sud")));
        assert!(!commence_un_mot(&cle("Corée du Sud"), &cle("ree")));
    }
}
