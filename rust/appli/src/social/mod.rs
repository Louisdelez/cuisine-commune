//! Social (étape 5, lot 1) : accueil (fil, stories), publication, commentaires, notifications,
//! signaler. Maquettes 1, 9, 10, 11 et 12.
use crate::catalogue::Ligne;
use crate::ecrans::explorer::aujourdhui;
use crate::{Etat, Haut, Route};
use dioxus::prelude::*;
use std::rc::Rc;

const PAR_PAGE: usize = 12;

#[component]
pub fn Accueil() -> Element {
    let etat = use_context::<Etat>();
    let mut affiches = use_signal(|| PAR_PAGE);
    // Comptes pays : seuls les pays qui ont toutes leurs images publient (décision 6).
    let fil = use_memo(move || {
        let index = etat.index.read();
        let meta = etat.meta.read();
        let publient: Vec<String> = meta.as_ref().map(|m| m.publient.clone()).unwrap_or_default();
        let mut liste: Vec<Rc<Ligne>> = index.lignes().filter(|l| publient.contains(&l.pays) && !l.image.is_empty()).cloned().collect();
        crate::catalogue::melange_du_jour(&mut liste, &aujourdhui());
        Rc::new(liste)
    });
    let meta = etat.meta.read().clone();
    let liste = fil.read().clone();
    let n = affiches().min(liste.len());
    rsx! {
        div { class: "accueil",
            Haut { titre: "cuisine commune", marque: true }
            div { class: "defile", id: "fil",
                onscroll: move |_| {
                    if let Some(e) = crate::element("fil") {
                        if e.scroll_top() + e.client_height() * 2 > e.scroll_height() { affiches.set(affiches() + PAR_PAGE); }
                    }
                },
                div { class: "stories", role: "list", "aria-label": "Comptes pays",
                    if let Some(m) = meta.as_ref() {
                        for code in m.publient.iter() {
                            div { key: "{code}", class: "st", role: "listitem",
                                span { class: "ringx", i { style: "background-image:url(/flags/{code.to_lowercase()}.svg)" } }
                                span { class: "n", "cuisine.{m.nom(code).to_lowercase()}" }
                            }
                        }
                    }
                }
                if liste.is_empty() { p { class: "attente", "Chargement du fil…" } }
                for l in liste.iter().take(n) {
                    article { key: "{l.id}", class: "post",
                        header { class: "ph",
                            span { class: "mini", i { style: "background-image:url(/flags/{l.pays.to_lowercase()}.svg)" } }
                            span { class: "who", b { "cuisine.{meta.as_ref().map(|m| m.nom(&l.pays).to_lowercase()).unwrap_or_default()}" } }
                        }
                        Link { to: Route::FicheRecette { id: l.id.clone() },
                            img { class: "photo", src: "{l.image(480).unwrap_or_default()}", alt: "{l.titre}", loading: "lazy", decoding: "async" }
                        }
                        p { class: "cap", b { "{l.titre}" } " · {l.minutes} min" }
                    }
                }
            }
        }
    }
}


#[component]
pub fn Notifications() -> Element {
    rsx! { Haut { titre: "Notifications", retour: true } p { class: "attente", "Bientôt." } }
}

#[component]
pub fn Publication(id: String) -> Element {
    rsx! { Haut { titre: "Publication", retour: true } p { class: "attente", "Bientôt." } }
}

#[component]
pub fn Stories(compte: String) -> Element {
    rsx! { Haut { titre: "Story", retour: true } p { class: "attente", "Bientôt." } }
}
