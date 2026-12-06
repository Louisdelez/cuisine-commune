//! Création (étape 5, lot 6 ; maquettes 13 à 16) : appareil photo, story, publication.
use crate::Haut;
use dioxus::prelude::*;

#[component]
pub fn Creer(genre: String) -> Element {
    rsx! { div { class: "app seule", Haut { titre: "Créer", retour: true } p { class: "attente", "Bientôt." } } }
}
