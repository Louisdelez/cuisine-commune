//! Paramètres (thème, données de l’appareil) et onglets construits aux lots suivants.
use crate::theme::{self, Theme};
use crate::{appareil, icone, Etat, Haut, Route};
use dioxus::prelude::*;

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
            crate::connexion::BlocProfil {}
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
                crate::connexion::SectionCompte {}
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
