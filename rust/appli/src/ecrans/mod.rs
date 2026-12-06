//! Écrans de l’application, numérotés comme les maquettes (`docs/refonte/inventaire-ecrans.md`).
pub mod divers;
pub mod explorer;
pub mod fiche;
pub mod planning;

pub use divers::{Courses, Parametres, Profil};
pub use planning::{Planning, ReglagesPlanning};
pub use explorer::Explorer;
pub use fiche::{AncienLien, FicheRecette, ModeCuisine};
