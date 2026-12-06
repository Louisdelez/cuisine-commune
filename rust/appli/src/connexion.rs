//! Connexion et inscription (étape 5, lot 1 ; maquette 35).
use crate::Haut;
use dioxus::prelude::*;

#[component]
pub fn Connexion() -> Element {
    rsx! { Haut { titre: "Connexion", retour: true } p { class: "attente", "Bientôt." } }
}
