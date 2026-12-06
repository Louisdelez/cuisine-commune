//! Écrans de l’application, numérotés comme les maquettes (`docs/refonte/inventaire-ecrans.md`).
pub mod courses;
pub mod divers;
pub mod explorer;
pub mod fiche;
pub mod planifier;
pub mod planning;

pub use courses::Courses;
pub use divers::{Parametres, Profil};
pub use planning::{Planning, ReglagesPlanning};
pub use explorer::Explorer;
pub use fiche::{AncienLien, FicheRecette, ModeCuisine};
