//! Liste de référence des ingrédients pour les courses (étape 4 de la refonte) : pour chaque
//! libellé courant, le nom à acheter, le rayon du magasin et l’unité d’achat. Les libellés
//! absents vont dans « Autres » ; `donnees/ingredients.json` est produit par
//! `donnees/outils/ingredients-generer.py` et vérifié par `ingredients-verifier.py`.
use crate::courses::partie_de_cle;
use serde::Deserialize;
use std::collections::HashMap;
use std::sync::OnceLock;

#[derive(Clone, Debug, Deserialize)]
pub struct Rayon {
    pub id: String,
    pub nom: String,
}

#[derive(Clone, Debug, Deserialize)]
pub struct Fiche {
    /// Nom affiché dans la liste ; plusieurs libellés d’un même produit partagent ce nom.
    pub nom: String,
    pub rayon: String,
    /// « pièce », « botte », « g », « paquet »… ou « rien » pour ce qu’on n’achète pas (l’eau).
    pub achat: String,
}

#[derive(Debug, Deserialize)]
pub struct Reference {
    /// Dans l’ordre du parcours d’un supermarché.
    pub rayons: Vec<Rayon>,
    ingredients: HashMap<String, Fiche>,
}

pub const AUTRES: &str = "autres";

impl Reference {
    /// La liste livrée avec l’application.
    pub fn integree() -> &'static Reference {
        static R: OnceLock<Reference> = OnceLock::new();
        R.get_or_init(|| serde_json::from_str(include_str!("../donnees/ingredients.json")).expect("donnees/ingredients.json valide"))
    }

    /// Fiche d’un libellé de recette (« Oignons », « oignon jaune »…), sans tenir compte des accents ni de la casse.
    pub fn trouver(&self, libelle: &str) -> Option<&Fiche> {
        self.ingredients.get(&partie_de_cle(libelle))
    }

    pub fn rayon_de(&self, libelle: &str) -> &str {
        self.trouver(libelle).map_or(AUTRES, |f| f.rayon.as_str())
    }

    /// Position du rayon dans le parcours (les rayons inconnus vont avec « Autres »).
    pub fn ordre(&self, rayon: &str) -> usize {
        let position = |id: &str| self.rayons.iter().position(|r| r.id == id);
        position(rayon).or_else(|| position(AUTRES)).unwrap_or(self.rayons.len())
    }

    pub fn libelles(&self) -> impl Iterator<Item = (&String, &Fiche)> {
        self.ingredients.iter()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reference_coherente() {
        let r = Reference::integree();
        assert_eq!(r.rayons.first().map(|x| x.id.as_str()), Some("fruits-legumes"));
        assert!(r.rayons.iter().any(|x| x.id == AUTRES));
        for (libelle, fiche) in r.libelles() {
            assert!(r.rayons.iter().any(|x| x.id == fiche.rayon), "{libelle} : rayon {} inconnu", fiche.rayon);
            assert_eq!((fiche.rayon == "placard"), (fiche.achat == "rien"), "{libelle}");
        }
        assert_eq!(r.trouver("Oignons").map(|f| f.nom.as_str()), r.trouver("oignon").map(|f| f.nom.as_str()));
        assert_eq!(r.rayon_de("Œufs"), "cremerie");
        assert_eq!(r.rayon_de("ingrédient imaginaire"), AUTRES);
    }
}
