//! Stories : groupes par compte (votre story, la communauté, puis un compte officiel par pays) et
//! visionneuse plein écran (maquette 9) avec les gestes de l’application actuelle : glisser vers
//! le bas ferme, à gauche ou à droite change de compte, appui long met en pause, toucher à gauche
//! ou à droite passe à la story précédente ou suivante.
use super::couches::{ouvrir, Couche, Couches};
use super::etat::{self, charger_stories, date_ms, exiger_compte, marquer_vue, use_social, Story, STORIES, VUS};
use super::icones::ico;
use super::pays::{court, drapeau, initiale, maintenant, pseudo_pays, stories_du_jour};
use crate::catalogue::{Ligne, Meta};
use crate::{Etat, Index, Route};
use dioxus::core::spawn_forever;
use dioxus::prelude::*;
use dioxus::router::Navigator;
use std::collections::HashSet;
use std::rc::Rc;

/// Durée d’une story à l’écran.
const DUREE_MS: u32 = 6000;

#[derive(Clone, PartialEq)]
pub struct ItemStory {
    pub id: String,
    pub image: String,
    pub cree: f64,
    pub legende: String,
    pub note: Option<String>,
    pub ligne: Option<Rc<Ligne>>,
    pub titre_recette: Option<String>,
    pub story: Option<Rc<Story>>,
}

#[derive(Clone, PartialEq)]
pub struct Groupe {
    /// `user-<id>` ou `country-<cc>` (adresse `/stories/<id>`).
    pub id: String,
    pub nom: String,
    /// Sous l’anneau : nom du pays ou du compte.
    pub etiquette: String,
    pub pays: Option<String>,
    /// Photo de profil jointe par le serveur (`GET /api/v2/stories`).
    pub photo: Option<String>,
    pub propre: bool,
    pub items: Vec<ItemStory>,
}

impl Groupe {
    /// Photo de profil à montrer (membre seulement ; `None` : l’initiale ou le drapeau).
    pub fn photo_affichee(&self) -> Option<String> {
        self.id.strip_prefix("user-").and_then(|id| crate::profil::photo_membre(id, self.photo.as_ref()))
    }

    pub fn vu(&self, vus: &HashSet<String>) -> bool {
        self.items.iter().all(|i| vus.contains(&i.id))
    }
}

pub fn calculer(meta: &Meta, index: &Index, stories: &[Rc<Story>], propre: Option<&str>, maintenant: f64) -> Vec<Groupe> {
    let mut actives: Vec<&Rc<Story>> = stories
        .iter()
        .filter(|s| date_ms(&s.expires_at) > maintenant && !etat::masque(&format!("story:{}", s.id), Some(&s.author_id)))
        .collect();
    actives.sort_by(|a, b| date_ms(&a.created_at).total_cmp(&date_ms(&b.created_at)));
    let mut groupes: Vec<Groupe> = Vec::new();
    for s in actives {
        let id = format!("user-{}", s.author_id);
        let item = ItemStory {
            id: s.id.clone(),
            image: s.photo_url.clone(),
            cree: date_ms(&s.created_at),
            legende: s.caption.clone(),
            note: s.shared_note.clone().filter(|n| !n.trim().is_empty()),
            ligne: s.recipe_id.as_deref().and_then(|r| index.trouver(r)),
            titre_recette: s.recipe_title.clone(),
            story: Some(s.clone()),
        };
        match groupes.iter_mut().find(|g| g.id == id) {
            Some(g) => g.items.push(item),
            None => {
                let est_moi = propre == Some(s.author_id.as_str());
                groupes.push(Groupe {
                    id,
                    nom: s.author_name.clone(),
                    etiquette: if est_moi { "Votre story".into() } else { s.author_name.clone() },
                    pays: None,
                    photo: s.author_photo_url.clone(),
                    propre: est_moi,
                    items: vec![item],
                });
            }
        }
    }
    groupes.sort_by_key(|g| !g.propre);
    for a in stories_du_jour(meta, index, maintenant) {
        groupes.push(Groupe {
            id: format!("country-{}", a.pays.to_lowercase()),
            nom: pseudo_pays(meta, &a.pays),
            etiquette: meta.nom(&a.pays).to_owned(),
            pays: Some(a.pays.clone()),
            photo: None,
            propre: false,
            items: vec![ItemStory { id: a.id, image: a.ligne.image(960).unwrap_or_default(), cree: a.cree, legende: String::new(), note: None, ligne: Some(a.ligne), titre_recette: None, story: None }],
        });
    }
    groupes
}

#[derive(Clone)]
pub struct Groupes(pub Rc<Vec<Groupe>>);
impl PartialEq for Groupes {
    fn eq(&self, other: &Self) -> bool {
        Rc::ptr_eq(&self.0, &other.0)
    }
}

/// Groupes de stories de l’écran (recalculés quand les stories, l’index ou le compte changent).
pub fn use_groupes() -> Memo<Groupes> {
    let etat = use_context::<Etat>();
    let compte = crate::compte::use_compte();
    use_hook(|| {
        spawn_forever(charger_stories());
    });
    use_memo(move || {
        let meta = etat.meta.read().clone();
        let index = etat.index.read().clone();
        let stories = STORIES.read().clone().unwrap_or_default();
        let _ = etat::SIGNALES.read();
        let propre = if *compte.connecte.read() { compte.id() } else { None };
        Groupes(Rc::new(meta.map(|m| calculer(&m, &index, &stories, propre.as_deref(), maintenant())).unwrap_or_default()))
    })
}

/// Ouvert depuis l’application (fermer = revenir en arrière) ou par un lien direct.
pub static DEPUIS_L_APPLI: GlobalSignal<bool> = Signal::global(|| false);
/// Arrivée sur le compte précédent : commencer par sa dernière story.
static DEPART_FIN: GlobalSignal<bool> = Signal::global(|| false);

pub fn ouvrir_story(navigateur: Navigator, groupe: &str) {
    *DEPUIS_L_APPLI.write() = true;
    *DEPART_FIN.write() = false;
    navigateur.push(Route::Stories { compte: groupe.to_owned() });
}

#[component]
pub fn Stories(compte: String) -> Element {
    let _ = use_social();
    let etat = use_context::<Etat>();
    let groupes = use_groupes();
    let liste = groupes.read().0.clone();
    let charge = etat.meta.read().is_some() && STORIES.read().is_some() && !etat.index.read().0.is_empty();
    let position = liste.iter().position(|g| g.id == compte);
    rsx! {
        div { class: "visionneuse", role: "dialog", "aria-modal": "true", "aria-label": "Stories",
            match position {
                Some(i) => rsx! { Visionneuse { key: "{compte}", groupes: groupes(), position: i } },
                None if !charge => rsx! { p { class: "attente", "Chargement…" } },
                None => rsx! {
                    div { class: "message-plein",
                        h2 { "Story indisponible" }
                        p { "Cette story n’existe plus ou a expiré." }
                        Link { to: Route::Accueil {}, class: "btn p", "Revenir à l’accueil" }
                    }
                },
            }
            Couches {}
        }
    }
}

struct Geste {
    x: f64,
    y: f64,
    t: f64,
    axe: u8, // 0 indécis, 1 horizontal, 2 vertical
}

#[component]
fn Visionneuse(groupes: Groupes, position: usize) -> Element {
    let navigateur = use_navigator();
    let compte = crate::compte::use_compte();
    let groupe = groupes.0[position].clone();
    let n = groupe.items.len();
    let mut rang = use_signal(move || if *DEPART_FIN.peek() { n.saturating_sub(1) } else { 0 });
    let mut pause = use_signal(|| false);
    let mut glisse = use_signal(|| (0.0f64, 0.0f64));
    let mut geste = use_signal(|| None::<Geste>);
    let mut ignorer_toucher = use_signal(|| false);
    let rang_v = rang().min(n.saturating_sub(1));
    let item = groupe.items[rang_v].clone();

    let fermer = use_callback(move |_: ()| {
        if *DEPUIS_L_APPLI.peek() {
            *DEPUIS_L_APPLI.write() = false;
            navigateur.go_back();
        } else {
            navigateur.replace(Route::Accueil {});
        }
    });
    let liste = groupes.0.clone();
    let aller = use_callback(move |(cible, fin): (Option<usize>, bool)| match cible.and_then(|i| liste.get(i)) {
        Some(g) => {
            *DEPART_FIN.write() = fin;
            navigateur.replace(Route::Stories { compte: g.id.clone() });
        }
        None => fermer.call(()),
    });
    let suivante = use_callback(move |_: ()| {
        if rang_v + 1 < n {
            rang.set(rang_v + 1);
        } else {
            aller.call((Some(position + 1), false));
        }
    });
    let precedente = use_callback(move |_: ()| {
        if rang_v > 0 {
            rang.set(rang_v - 1);
        } else if position > 0 {
            aller.call((Some(position - 1), true));
        } else {
            rang.set(0);
        }
    });
    let item_id = item.id.clone();
    use_effect(use_reactive!(|item_id| marquer_vue(&item_id)));

    let (dx, dy) = glisse();
    let echelle = if dy > 0.0 { (1.0 - dy / 1200.0).max(0.75) } else { 1.0 };
    let style_cadre = if dx != 0.0 || dy != 0.0 { format!("transform: translate3d({dx}px, {dy}px, 0) scale({echelle}); border-radius: 18px") } else { String::new() };
    let fond = if dy > 0.0 { (1.0 - dy / 500.0).max(0.0) } else { 1.0 };
    let maintenant = maintenant();
    let ligne = item.ligne.clone();
    let propre_story = item.story.as_ref().filter(|_| groupe.propre).cloned();
    let autre_story = item.story.as_ref().filter(|_| !groupe.propre).cloned();
    rsx! {
        div { class: "visionneuse-fond", style: "background: rgba(0,0,0,{fond})" }
        div {
            class: if pause() { "story-cadre en-pause" } else { "story-cadre" },
            style: "{style_cadre}",
            tabindex: "0",
            "data-story": "{item.id}",
            onmounted: move |e| { spawn(async move { let _ = e.set_focus(true).await; }); },
            onkeydown: move |e: KeyboardEvent| match e.key() {
                Key::Escape => fermer.call(()),
                Key::ArrowRight => suivante.call(()),
                Key::ArrowLeft => precedente.call(()),
                _ => {}
            },
            onpointerdown: move |e: PointerEvent| {
                let p = e.client_coordinates();
                geste.set(Some(Geste { x: p.x, y: p.y, t: maintenant_precis(), axe: 0 }));
                ignorer_toucher.set(false);
                pause.set(true);
            },
            onpointermove: move |e: PointerEvent| {
                let p = e.client_coordinates();
                let mut g = geste.write();
                let Some(g) = g.as_mut() else { return };
                let (ddx, ddy) = (p.x - g.x, p.y - g.y);
                if g.axe == 0 && ddx.hypot(ddy) > 10.0 {
                    g.axe = if ddy.abs() > ddx.abs() { 2 } else { 1 };
                }
                match g.axe {
                    2 => glisse.set((0.0, ddy.max(0.0))),
                    1 => glisse.set((ddx, 0.0)),
                    _ => {}
                }
            },
            onpointerup: move |e: PointerEvent| {
                let p = e.client_coordinates();
                pause.set(false);
                let Some(g) = geste.take() else { return };
                let (ddx, ddy) = (p.x - g.x, p.y - g.y);
                let duree = maintenant_precis() - g.t;
                if g.axe != 0 || duree > 350.0 {
                    ignorer_toucher.set(true);
                }
                if g.axe == 2 && (ddy > 110.0 || (ddy > 40.0 && ddy / duree > 0.5)) {
                    fermer.call(());
                    return;
                }
                if g.axe == 1 && ddx.abs() > 70.0 {
                    glisse.set((0.0, 0.0));
                    if ddx < 0.0 { aller.call((Some(position + 1), false)) } else if position > 0 { aller.call((Some(position - 1), false)) }
                    return;
                }
                glisse.set((0.0, 0.0));
            },
            onpointercancel: move |_| { pause.set(false); geste.set(None); glisse.set((0.0, 0.0)); },

            if item.story.is_some() {
                img { class: "story-image", src: "{item.image}", alt: "Story de {groupe.nom}", draggable: "false" }
            } else {
                img { class: "story-image", src: "{item.image}", alt: ligne.as_ref().map(|l| l.titre.clone()).unwrap_or_default(), draggable: "false" }
            }
            div { class: "story-barres", "aria-hidden": "true",
                for (i, it) in groupe.items.iter().enumerate() {
                    i { key: "{it.id}",
                        if i < rang_v {
                            span { class: "plein" }
                        } else if i == rang_v {
                            span { key: "{it.id}-en-cours", class: "en-cours", style: "animation-duration: {DUREE_MS}ms",
                                onanimationend: move |_| suivante.call(()),
                            }
                        }
                    }
                }
            }
            header { class: "story-tete",
                span { class: "mini",
                    if let Some(p) = &groupe.pays {
                        img { src: "{drapeau(p)}", alt: "" }
                    } else if let Some(photo) = groupe.photo_affichee() {
                        img { src: "{photo}", alt: "", "data-photo-profil": "" }
                    } else {
                        "{initiale(&groupe.nom)}"
                    }
                }
                b { "{groupe.nom}" if groupe.pays.is_some() { {ico("certifie", "certifie")} } }
                small { "{court(item.cree, maintenant)}" }
                span { class: "sp" }
                if let Some(s) = propre_story.clone() {
                    button { class: "bouton-icone", "aria-label": "Supprimer votre story", onclick: move |_| {
                        let ok = web_sys::window().and_then(|w| w.confirm_with_message("Supprimer cette story ?").ok()).unwrap_or(false);
                        if !ok { return }
                        let id = s.id.clone();
                                                spawn(async move { if etat::supprimer_story(compte, id).await { fermer.call(()) } });
                    }, {ico("corbeille", "")} }
                }
                if let Some(s) = autre_story.clone() {
                    button { class: "bouton-icone", "aria-label": "Signaler cette story", "data-signaler": "story", onclick: move |_| {
                        if exiger_compte(&compte, "Connectez-vous pour signaler un contenu.") { pause.set(true); ouvrir(Couche::Signaler { cible: format!("story:{}", s.id), quoi: "cette story" }) }
                    }, {ico("options", "")} }
                }
                button { class: "bouton-icone", "aria-label": "Fermer les stories", onclick: move |_| fermer.call(()), {ico("fermer", "")} }
            }
            button { class: "zone precedente", "aria-label": "Story précédente", onclick: move |_| {
                if ignorer_toucher() { ignorer_toucher.set(false) } else { precedente.call(()) }
            } }
            button { class: "zone suivante", "aria-label": "Story suivante", onclick: move |_| {
                if ignorer_toucher() { ignorer_toucher.set(false) } else { suivante.call(()) }
            } }
            if let Some(l) = ligne.clone() {
                button { class: "sticker", "data-sticker": "{l.id}", onclick: { let id = l.id.clone(); move |_| { navigateur.replace(Route::FicheRecette { id: id.clone() }); } },
                    img { src: "{drapeau(&l.pays)}", alt: "" }
                    span { "{l.titre}" }
                    {ico("suivant", "")}
                }
            } else if let Some(t) = item.titre_recette.clone() {
                span { class: "sticker", span { "{t}" } }
            }
            footer { class: "story-pied",
                if let Some(note) = item.note.clone() {
                    p { class: "story-note", {ico("note", "")} q { "{note}" } }
                }
                if !item.legende.is_empty() {
                    p { class: "story-legende", "{item.legende}" }
                }
                div { class: "story-actions",
                    span { class: "sp" }
                    if let Some(l) = ligne.clone() {
                        button { class: "bouton-icone", "aria-label": "Partager la recette", onclick: { let (t, c) = (l.titre.clone(), format!("/recette/{}", l.id)); move |_| etat::partager(&t, &c) }, {ico("envoyer", "")} }
                    }
                }
            }
        }
    }
}

fn maintenant_precis() -> f64 {
    web_sys::window().and_then(|w| w.performance()).map_or_else(js_sys::Date::now, |p| p.now())
}

/// Anneau autour d’un avatar : `Some(vu)` si le compte a une story active.
pub fn anneau(groupes: &Groupes, id: &str) -> Option<bool> {
    let vus = VUS.read();
    groupes.0.iter().find(|g| g.id == id).map(|g| g.vu(&vus))
}
