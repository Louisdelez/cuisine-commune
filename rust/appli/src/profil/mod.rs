//! Profil (étape 5, lot 5 ; maquettes 17, 18, 19, 31 et 32) : profils des membres et des pays,
//! listes d’abonnés et d’abonnements, modifier le profil, écran de modération.
use crate::Haut;
use dioxus::prelude::*;

#[component]
pub fn ProfilCompte(compte: String) -> Element {
    rsx! { Haut { titre: "Profil", retour: true } p { class: "attente", "Bientôt." } }
}

#[component]
pub fn Abonnes(compte: String, liste: String) -> Element {
    rsx! { Haut { titre: "Abonnés", retour: true } p { class: "attente", "Bientôt." } }
}

#[component]
pub fn ModifierProfil() -> Element {
    rsx! { Haut { titre: "Modifier le profil", retour: true } p { class: "attente", "Bientôt." } }
}

#[component]
pub fn Moderation() -> Element {
    rsx! { Haut { titre: "Signalements", retour: true } p { class: "attente", "Bientôt." } }
}
