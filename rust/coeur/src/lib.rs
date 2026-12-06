//! Cuisine Commune — cœur partagé entre le serveur et l’application web (étape 4 de la refonte).
//!
//! Chaque module est un portage exact du code TypeScript actuel ; `tests/references.rs` vérifie
//! qu’il donne les mêmes résultats sur les mêmes exemples.
pub mod courses;
pub mod date;
pub mod planning;
pub mod rayons;
pub mod recette;
pub mod recherche;
pub mod synchro;
pub mod texte;
