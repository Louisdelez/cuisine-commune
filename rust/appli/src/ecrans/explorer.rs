//! Explorer (maquettes 2, 20 et 21) : recherche instantanée dans les recettes déjà chargées,
//! puces de filtres rapides, panneau « Filtres » qui monte du bas, grille de trois colonnes.
use crate::catalogue::{chercher, melange_du_jour, Ligne, MOMENTS};
use crate::{element, icone, Etat, Index, Route};
use dioxus::prelude::*;
use std::rc::Rc;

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

fn resultats(index: &Index, requete: &str, filtres: &Filtres) -> Vec<Rc<Ligne>> {
    let mut liste = chercher(index.lignes(), requete, |l| filtres.garde(l));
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
    let meta = etat.meta.read().clone();
    let charges = etat.index.read().0.len();
    let total_pays = meta.as_ref().map_or(0, |m| m.ordre.len());
    let f = filtres.read().clone();
    let nombre = liste.read().0.len();
    let puce = |actif: bool| if actif { "chip on" } else { "chip" };
    rsx! {
        div { class: "explorer",
            div { class: "search",
                {icone("loupe")}
                input {
                    r#type: "search", value: "{requete}", placeholder: "Rechercher une recette, un pays, un ingrédient",
                    "aria-label": "Rechercher une recette", autocomplete: "off", enterkeyhint: "search",
                    oninput: move |e| requete.set(e.value()),
                }
                if !requete.read().is_empty() {
                    button { class: "effacer", "aria-label": "Effacer la recherche", onclick: move |_| requete.set(String::new()), {icone("fermer")} }
                }
            }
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
            Grille { liste: liste.read().clone() }
            if panneau() { PanneauFiltres {} }
        }
    }
}

/// Colonnes selon la largeur : 3 sur téléphone, jusqu’à 6 sur grand écran (tuiles ≈ 200 px).
fn colonnes(largeur: f64) -> usize {
    ((largeur / 200.0).floor() as usize).clamp(3, 6)
}

/// Grille fenêtrée : seuls les rangs visibles (et deux de marge) existent dans la page.
#[component]
fn Grille(liste: Liste) -> Element {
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
            let haut = f64::from(e.scroll_top());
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
            div { class: "grille-espace", style: "height:{rangs as f64 * tuile}px",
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
