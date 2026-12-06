//! Écrans de l’application, numérotés comme les maquettes (`docs/refonte/inventaire-ecrans.md`).
pub mod divers;
pub mod explorer;
pub mod fiche;

pub use divers::{Accueil, Courses, Parametres, Planning, Profil};
pub use explorer::Explorer;
pub use fiche::{AncienLien, FicheRecette, ModeCuisine};
