//! Accueil (fil des comptes pays en attendant le fil servi par le serveur, lot 1), paramètres
//! (thème, données de l’appareil) et onglets construits aux lots suivants.
use crate::catalogue::Ligne;
use crate::ecrans::explorer::aujourdhui;
use crate::theme::{self, Theme};
use crate::{appareil, icone, Etat, Haut, Route};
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
fn EnConstruction(titre: String, lot: u8, contenu: String) -> Element {
    rsx! {
        Haut { titre: titre.clone() }
        div { class: "message-plein",
            h2 { "{titre}" }
            p { "{contenu}" }
            p { class: "muted", "Écran construit au lot {lot} de la refonte." }
        }
    }
}

#[component]
pub fn Planning() -> Element {
    rsx! { EnConstruction { titre: "Planning", lot: 3, contenu: "La semaine entière sur un écran, « Remplir ma semaine » en une touche, et un menu par repas." } }
}

#[component]
pub fn Courses() -> Element {
    rsx! { EnConstruction { titre: "Courses", lot: 4, contenu: "La liste rangée par rayons, dans l’ordre du magasin, avec les quantités qu’on achète vraiment." } }
}

#[component]
pub fn Profil() -> Element {
    rsx! {
        Haut { titre: "Profil",
            Link { to: Route::Parametres {}, class: "bouton-icone", "aria-label": "Paramètres", {icone("menu")} }
        }
        div { class: "message-plein",
            p { "Le profil (photo, publications, enregistrements, abonnés) arrive au lot 5." }
            Link { to: Route::Parametres {}, class: "btn g", "Paramètres" }
        }
    }
}

#[component]
pub fn Parametres() -> Element {
    let etat = use_context::<Etat>();
    let mut choisi = etat.theme;
    let releve = use_hook(appareil::relire);
    rsx! {
        div { class: "parametres",
            Haut { titre: "Paramètres", retour: true }
            div { class: "defile",
                section { class: "groupe",
                    h3 { "Apparence" }
                    div { class: "segments", role: "radiogroup", "aria-label": "Thème",
                        for (t, nom) in Theme::TOUS {
                            button { key: "{nom}", role: "radio", "aria-checked": "{choisi() == t}", class: if choisi() == t { "seg on" } else { "seg" },
                                onclick: move |_| { choisi.set(t); theme::enregistrer(t); },
                                {icone(match t { Theme::Sombre => "lune", Theme::Clair => "soleil", Theme::Auto => "ecran" })}
                                "{nom}"
                            }
                        }
                    }
                }
                section { class: "groupe",
                    h3 { "Données de cet appareil" }
                    p { class: "muted", "Reprises telles quelles de l’application actuelle : rien n’est effacé." }
                    p { if let Some(nom) = &releve.compte { "Compte : {nom}" } else { "Aucun compte connecté sur cet appareil." } }
                    p { "{releve.favoris} favoris · {releve.semaines} semaines de planning · {releve.notes} notes · {releve.changements_en_attente} changements en attente" }
                }
                section { class: "groupe",
                    h3 { "À propos" }
                    p { class: "muted",
                        if let Some(m) = etat.meta.read().as_ref() { "{m.total} recettes de {m.ordre.len()} pays." }
                    }
                }
            }
        }
    }
}
