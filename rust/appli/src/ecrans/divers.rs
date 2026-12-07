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

/// Onglet « Profil » (maquettes 17 et 56) : écran construit dans `crate::profil`.
#[component]
pub fn Profil() -> Element {
    rsx! { crate::profil::MonProfil {} }
}

/// « Paramètres et activité » sur une seule page (maquettes 30 et 57).
#[component]
pub fn Parametres() -> Element {
    let etat = use_context::<Etat>();
    let compte = crate::compte::use_compte();
    let mut choisi = etat.theme;
    let releve = use_hook(appareil::relire);
    let connecte = *compte.connecte.read();
    let (icone_chevron, icone_profil) = ("suivant", "profil");
    rsx! {
        div { class: "parametres activite",
            Haut { titre: "Paramètres et activité", retour: true }
            div { class: "defile",
                div { class: "reglages-colonne",
                    ul { class: "carte",
                        if connecte {
                            li { Link { to: Route::ModifierProfil {}, class: "reglage", {icone(icone_profil)} span { class: "libelle", "Modifier le profil" } {icone(icone_chevron)} } }
                        }
                        li { Link { to: Route::Notifications {}, class: "reglage", {icone("coeur")} span { class: "libelle", "Notifications" } {icone(icone_chevron)} } }
                        crate::profil::LienSignalements {}
                    }
                    section { class: "carte apparence",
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
                    ul { class: "carte",
                        li { Link { to: Route::ReglagesPlanning {}, class: "reglage", {icone("agenda")} span { class: "libelle", "Réglages du planning" } {icone(icone_chevron)} } }
                        crate::profil::ComptesBloques {}
                    }
                    div { class: "carte compte-carte", crate::connexion::SectionCompte {} }
                    section { class: "carte",
                        h3 { "Données de cet appareil" }
                        p { class: "muted", "Reprises telles quelles de l’application actuelle : rien n’est effacé." }
                        p { if let Some(nom) = &releve.compte { "Compte : {nom}" } else { "Aucun compte connecté sur cet appareil." } }
                        p { "{releve.favoris} favoris · {releve.semaines} semaines de planning · {releve.notes} notes · {releve.changements_en_attente} changements en attente" }
                    }
                    ul { class: "carte",
                        for (page, nom) in crate::legal::PAGES {
                            li { key: "{page}", Link { to: Route::Legal { page: page.into() }, class: "reglage", {icone("livre")} span { class: "libelle", "{nom}" } {icone(icone_chevron)} } }
                        }
                        li { Link { to: Route::Contact {}, class: "reglage", {icone("envoyer")} span { class: "libelle", "Nous écrire" } {icone(icone_chevron)} } }
                    }
                    section { class: "carte",
                        h3 { "À propos" }
                        p { class: "muted",
                            if let Some(m) = etat.meta.read().as_ref() { "{m.total} recettes de {m.ordre.len()} pays." }
                        }
                    }
                }
            }
        }
    }
}
