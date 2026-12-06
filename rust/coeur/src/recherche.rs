//! Pertinence de la recherche, portage de `recipeSearchScore` (`src/lib/recipeSearch.ts`).
use crate::recette::Recette;
use crate::texte::{cle, commence_un_mot};

/// Champs de recherche d’une recette, déjà passés en clé.
pub struct Champs {
    pub titre: String,
    pub tout: String,
}

impl Champs {
    /// `nom` et `adjectif` du pays de la recette (ex. « Japon », « japonaise »).
    pub fn de(recette: &Recette, nom: &str, adjectif: &str) -> Self {
        let mut tout = vec![recette.title.as_str(), recette.native_title.as_str(), recette.romanized_title.as_str(), recette.category.as_str(), recette.main_ingredient.as_str(), nom, adjectif];
        tout.extend(recette.tags.iter().map(String::as_str));
        tout.extend(recette.ingredients.iter().map(|i| i.item.as_str()));
        Champs { titre: cle(&recette.title), tout: cle(&tout.join(" ")) }
    }
}

/// `recipeSearchScore` : 0 si un mot manque ; titre 10, reste 3, +5 si le titre commence par la requête.
pub fn score(champs: &Champs, mots: &[String]) -> u32 {
    if mots.is_empty() {
        return 1;
    }
    let mut total = 0;
    for mot in mots {
        if commence_un_mot(&champs.titre, mot) {
            total += 10;
        } else if commence_un_mot(&champs.tout, mot) {
            total += 3;
        } else {
            return 0;
        }
    }
    if champs.titre.starts_with(&mots.join(" ")) {
        total += 5;
    }
    total
}
