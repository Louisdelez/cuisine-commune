//! Social (étape 5, lot 1) : accueil (fil, stories), publication seule, commentaires,
//! notifications, signaler. Maquettes 1, 8, 9, 10, 11, 12, 42 et 49.
//!
//! Comportement repris de l’application actuelle (`SocialView`, `SocialHost`, `SocialStoryViewer`,
//! `socialCountryFeed`, `useSocialInteractions`). Le fil des comptes vient du serveur
//! (`GET /api/v2/fil` : comptes suivis d’abord) ; les comptes pays sont calculés ici, à partir du
//! catalogue.
mod couches;
mod etat;
mod fil;
mod icones;
mod notifications;
mod pays;
mod publication;
mod stories;

pub use fil::Accueil;
pub use notifications::Notifications;
pub use publication::{ActionsRecette, Publication};
pub use stories::Stories;

// Profil (lot 5, `crate::profil`) : mêmes abonnements, signalements, blocages, stories et icônes.
pub(crate) use couches::{ouvrir, Couche, Couches};
pub(crate) use etat::{exiger_compte, partager, suivre, toast, use_social, BLOQUES, SUIVIS, SUIVIS_CHARGES};
pub(crate) use icones::ico;
pub(crate) use pays::{compteur, drapeau, initiale, pays_publiant, pseudo_pays};
pub(crate) use stories::{anneau, ouvrir_story, use_groupes};

use crate::catalogue::{Ligne, Meta};
use etat::Post;
use std::rc::Rc;

/// Création (lot 6) : la story ou la publication que le serveur vient d’accepter apparaît tout de
/// suite (story en tête de la rangée, publication en haut du fil).
pub fn ajouter_creation(story: bool, valeur: Option<&serde_json::Value>) {
    use dioxus::prelude::*;
    if story {
        if let Some(s) = valeur.and_then(|v| serde_json::from_value::<etat::Story>(v.clone()).ok()) {
            let mut liste = etat::STORIES.peek().clone().unwrap_or_default();
            liste.retain(|x| x.id != s.id);
            // Même ordre que `GET /api/social/stories` : la plus récente d’abord.
            liste.insert(0, Rc::new(s));
            *etat::STORIES.write() = Some(liste);
        }
        dioxus::core::spawn_forever(etat::charger_stories());
        etat::toast("Story partagée");
    } else {
        if let Some(p) = valeur.and_then(|v| serde_json::from_value::<Post>(v.clone()).ok()) {
            let mut fil = etat::FIL.write();
            fil.posts.retain(|x| x.id != p.id);
            fil.posts.insert(0, Rc::new(p));
        }
        fil::revenir_en_haut();
        etat::toast("Publication partagée");
    }
}

/// Une publication du fil : celle d’un compte, ou une recette d’un compte pays.
#[derive(Clone, PartialEq)]
pub enum Item {
    Pays(pays::PublicationPays),
    Membre { post: Rc<Post>, ligne: Option<Rc<Ligne>> },
}

impl Item {
    /// Cible des J’aime et commentaires.
    pub fn cible(&self) -> String {
        match self {
            Item::Pays(p) => format!("recipe:{}", p.ligne.id),
            Item::Membre { post, .. } => format!("post:{}", post.id),
        }
    }
    /// Cible d’abonnement de l’auteur.
    pub fn auteur(&self) -> String {
        match self {
            Item::Pays(p) => format!("country:{}", p.pays),
            Item::Membre { post, .. } => format!("user:{}", post.author_id),
        }
    }
    /// Groupe de stories de l’auteur (anneau autour de l’avatar).
    pub fn groupe(&self) -> String {
        match self {
            Item::Pays(p) => format!("country-{}", p.pays.to_lowercase()),
            Item::Membre { post, .. } => format!("user-{}", post.author_id),
        }
    }
    pub fn nom(&self, meta: Option<&Meta>) -> String {
        match self {
            Item::Pays(p) => meta.map_or_else(|| format!("cuisine.{}", p.pays.to_lowercase()), |m| pays::pseudo_pays(m, &p.pays)),
            Item::Membre { post, .. } => post.author_name.clone(),
        }
    }
    pub fn ligne(&self) -> Option<Rc<Ligne>> {
        match self {
            Item::Pays(p) => Some(p.ligne.clone()),
            Item::Membre { ligne, .. } => ligne.clone(),
        }
    }
    /// Identifiant de l’adresse `/p/<id>` (publication d’un compte, ou recette d’un compte pays).
    pub fn lien(&self) -> String {
        match self {
            Item::Pays(p) => p.ligne.id.clone(),
            Item::Membre { post, .. } => post.id.clone(),
        }
    }
    pub fn cree(&self) -> f64 {
        match self {
            Item::Pays(p) => p.cree,
            Item::Membre { post, .. } => etat::date_ms(&post.created_at),
        }
    }
    pub fn cle(&self) -> String {
        match self {
            Item::Pays(p) => p.id.clone(),
            Item::Membre { post, .. } => post.id.clone(),
        }
    }
    pub fn auteur_id(&self) -> Option<&str> {
        match self {
            Item::Pays(_) => None,
            Item::Membre { post, .. } => Some(post.author_id.as_str()),
        }
    }
}
