//! Index léger du catalogue (23 200 recettes), chargé à part de l’interface.
use crate::recherche;
use serde::Deserialize;
use std::collections::BTreeMap;
use std::rc::Rc;
use wasm_bindgen::JsCast;
use wasm_bindgen_futures::JsFuture;

#[derive(Deserialize)]
struct Fichier {
    pays: BTreeMap<String, String>,
    recettes: Vec<(String, String, String, u8, u32, String, String, String)>,
}

#[derive(Clone, PartialEq)]
pub struct Recette {
    pub id: String,
    pub titre: String,
    pub pays: String,
    pub moments: u8,
    pub minutes: u32,
    pub image: String,
    pub categorie: String,
    cle_titre: String,
    cle_tout: String,
}

pub struct Catalogue {
    pub recettes: Vec<Recette>,
    pub pays: BTreeMap<String, String>,
    /// Durée de préparation de l’index (analyse + clés de recherche), en millisecondes.
    pub preparation_ms: f64,
}

impl PartialEq for Catalogue {
    fn eq(&self, other: &Self) -> bool {
        self.recettes.len() == other.recettes.len()
    }
}

pub const MOMENTS: [&str; 5] = ["Matin", "Midi", "Soir", "Goûter", "Dessert"];

fn maintenant() -> f64 {
    web_sys::window().and_then(|w| w.performance()).map_or(0.0, |p| p.now())
}

impl Catalogue {
    pub fn depuis_json(texte: &str) -> Result<Self, String> {
        let debut = maintenant();
        let fichier: Fichier = serde_json::from_str(texte).map_err(|e| e.to_string())?;
        let recettes = fichier
            .recettes
            .into_iter()
            .map(|(id, titre, pays, moments, minutes, image, categorie, ingredient)| {
                let nom_pays = fichier.pays.get(&pays).cloned().unwrap_or_default();
                let cle_titre = recherche::cle(&titre);
                let cle_tout = recherche::cle(&format!("{titre} {categorie} {ingredient} {nom_pays}"));
                Recette { id, titre, pays, moments, minutes, image, categorie, cle_titre, cle_tout }
            })
            .collect();
        Ok(Catalogue { recettes, pays: fichier.pays, preparation_ms: maintenant() - debut })
    }

    /// Indices des recettes correspondant à la recherche et au pays, les plus pertinentes d’abord.
    pub fn chercher(&self, requete: &str, pays: Option<&str>) -> Vec<usize> {
        let mots = recherche::mots(requete);
        let mut trouves: Vec<(u32, usize)> = self
            .recettes
            .iter()
            .enumerate()
            .filter(|(_, r)| pays.is_none_or(|p| r.pays == p))
            .filter_map(|(i, r)| {
                let s = recherche::score(&r.cle_titre, &r.cle_tout, &mots);
                (s > 0).then_some((s, i))
            })
            .collect();
        if !mots.is_empty() {
            trouves.sort_by(|a, b| b.0.cmp(&a.0).then(a.1.cmp(&b.1)));
        }
        trouves.into_iter().map(|(_, i)| i).collect()
    }
}

/// Télécharge et prépare l’index.
pub async fn charger() -> Result<Rc<Catalogue>, String> {
    let fenetre = web_sys::window().ok_or("pas de fenêtre")?;
    let reponse = JsFuture::from(fenetre.fetch_with_str("/catalogue.json")).await.map_err(|e| format!("{e:?}"))?;
    let reponse: web_sys::Response = reponse.dyn_into().map_err(|_| "réponse invalide")?;
    if !reponse.ok() {
        return Err(format!("catalogue : HTTP {}", reponse.status()));
    }
    let texte = JsFuture::from(reponse.text().map_err(|e| format!("{e:?}"))?).await.map_err(|e| format!("{e:?}"))?;
    let texte = texte.as_string().ok_or("catalogue illisible")?;
    Catalogue::depuis_json(&texte).map(Rc::new)
}
