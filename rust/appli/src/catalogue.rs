//! Catalogue chargé à la demande (fabriqué par `fabriquer-catalogue`) : `pays.json`, puis un
//! index léger par pays (le pays préféré d’abord, les autres en arrière-plan), et les fiches
//! complètes d’un pays quand on ouvre une de ses recettes. Les adresses portent l’empreinte du
//! fichier (`?v=`) : le service worker les garde hors ligne sans jamais servir une version périmée.
use cuisine_coeur::recette::Ingredient;
use cuisine_coeur::recherche::{score, Champs};
use cuisine_coeur::texte::{cle, mots};
use serde::Deserialize;
use std::collections::HashMap;
use std::rc::Rc;
use wasm_bindgen::JsCast;
use wasm_bindgen_futures::JsFuture;

#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct Pays {
    pub nom: String,
    pub adjectif: String,
    pub langue: String,
}

#[derive(Debug, Deserialize)]
pub struct Meta {
    pub total: usize,
    pub ordre: Vec<String>,
    pub pays: HashMap<String, Pays>,
    /// Pays dont toutes les recettes ont leur image : seuls eux publient dans le fil.
    pub publient: Vec<String>,
    pub fichiers: HashMap<String, String>,
}

impl Meta {
    pub fn nom<'a>(&'a self, code: &'a str) -> &'a str {
        self.pays.get(code).map_or(code, |p| p.nom.as_str())
    }
}

pub const MOMENTS: [(&str, &str); 5] = [("breakfast", "Matin"), ("lunch", "Midi"), ("dinner", "Soir"), ("snack", "Goûter"), ("dessert", "Dessert")];

/// Une ligne de l’index : ce qu’il faut pour une tuile, les filtres et la recherche.
pub struct Ligne {
    pub id: String,
    pub pays: String,
    pub titre: String,
    pub local: String,
    /// Moments du repas, un bit par entrée de `MOMENTS`.
    pub moments: u8,
    pub minutes: u32,
    /// Chemin avec `{taille}` (160, 480 ou 960), vide sans image.
    pub image: String,
    pub categorie: String,
    pub regimes: Vec<String>,
    pub allergenes: Vec<String>,
    pub difficulte: String,
    pub slug: String,
    champs: Champs,
}

impl PartialEq for Ligne {
    fn eq(&self, other: &Self) -> bool {
        self.id == other.id
    }
}

impl Ligne {
    pub fn image(&self, taille: u32) -> Option<String> {
        (!self.image.is_empty()).then(|| self.image.replace("{taille}", &taille.to_string()))
    }
    pub fn vegetarien(&self) -> bool {
        self.regimes.iter().any(|r| r == "Végétarien" || r == "Végétalien")
    }
    pub fn score(&self, mots: &[String]) -> u32 {
        score(&self.champs, mots)
    }
}

#[derive(Deserialize)]
struct FichierIndex {
    pays: String,
    recettes: Vec<(String, String, String, u8, f64, String, String, Vec<String>, Vec<String>, String, String, String)>,
}

pub fn lire_index(texte: &str, meta: &Meta) -> Result<Vec<Rc<Ligne>>, String> {
    let f: FichierIndex = serde_json::from_str(texte).map_err(|e| e.to_string())?;
    let pays = meta.pays.get(&f.pays).cloned().unwrap_or(Pays { nom: f.pays.clone(), adjectif: String::new(), langue: String::new() });
    Ok(f.recettes.into_iter().map(|(id, titre, local, moments, minutes, image, categorie, regimes, allergenes, difficulte, slug, mots_hors_titre)| {
        // Mêmes champs que la recherche actuelle ; les mots hors titre sont déjà des clés.
        let tout = format!("{} {} {} {} {mots_hors_titre}", cle(&titre), cle(&categorie), cle(&pays.nom), cle(&pays.adjectif));
        Rc::new(Ligne {
            champs: Champs { titre: cle(&titre), tout },
            id, pays: f.pays.clone(), titre, local, moments, minutes: minutes as u32, image, categorie, regimes, allergenes, difficulte, slug,
        })
    }).collect())
}

/// Fiche complète (même forme JSON que l’application actuelle, champs utiles à l’écran).
#[derive(Clone, Debug, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Fiche {
    pub id: String,
    pub slug: String,
    pub country: String,
    pub title: String,
    pub native_title: String,
    pub romanized_title: String,
    #[serde(default)]
    pub native_language: Option<String>,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub cultural_note: String,
    pub category: String,
    pub meal_types: Vec<String>,
    #[serde(default)]
    pub prep_time: f64,
    #[serde(default)]
    pub cook_time: f64,
    pub total_time: f64,
    pub difficulty: String,
    pub servings: f64,
    pub ingredients: Vec<Ingredient>,
    pub steps: Vec<String>,
    #[serde(default)]
    pub tip: String,
    #[serde(default)]
    pub storage: String,
    pub dietary: Vec<String>,
    pub allergens: Vec<String>,
    #[serde(default)]
    pub tags: Vec<String>,
}

pub fn lire_fiches(texte: &str) -> Result<HashMap<String, Rc<Fiche>>, String> {
    let liste: Vec<Fiche> = serde_json::from_str(texte).map_err(|e| e.to_string())?;
    Ok(liste.into_iter().map(|f| (f.id.clone(), Rc::new(f))).collect())
}

/// Pays d’une recette d’après son identifiant (« jp-001-… » → « JP »).
pub fn pays_de(id: &str) -> String {
    id.split('-').next().unwrap_or_default().to_uppercase()
}

pub async fn telecharger(adresse: &str) -> Result<String, String> {
    let fenetre = web_sys::window().ok_or("pas de fenêtre")?;
    let reponse = JsFuture::from(fenetre.fetch_with_str(adresse)).await.map_err(|_| "réseau indisponible".to_owned())?;
    let reponse: web_sys::Response = reponse.dyn_into().map_err(|_| "réponse invalide")?;
    if !reponse.ok() {
        return Err(format!("HTTP {}", reponse.status()));
    }
    let texte = JsFuture::from(reponse.text().map_err(|e| format!("{e:?}"))?).await.map_err(|e| format!("{e:?}"))?;
    texte.as_string().ok_or_else(|| "fichier illisible".into())
}

pub async fn charger_meta() -> Result<Rc<Meta>, String> {
    let texte = telecharger("/catalogue/pays.json").await?;
    serde_json::from_str::<Meta>(&texte).map(Rc::new).map_err(|e| e.to_string())
}

pub fn adresse(meta: &Meta, fichier: &str) -> String {
    format!("/catalogue/{fichier}?v={}", meta.fichiers.get(fichier).map_or("", String::as_str))
}

/// Recherche dans les index déjà chargés : (ligne, score), les plus pertinentes d’abord ; sans
/// requête, l’ordre donné est gardé.
pub fn chercher<'a>(lignes: impl Iterator<Item = &'a Rc<Ligne>>, requete: &str, garder: impl Fn(&Ligne) -> bool) -> Vec<Rc<Ligne>> {
    let m = mots(requete);
    let mut trouves: Vec<(u32, usize, &Rc<Ligne>)> = lignes
        .filter(|l| garder(l))
        .enumerate()
        .filter_map(|(i, l)| {
            let s = l.score(&m);
            (s > 0).then_some((s, i, l))
        })
        .collect();
    if !m.is_empty() {
        trouves.sort_by(|a, b| b.0.cmp(&a.0).then(a.1.cmp(&b.1)));
    }
    trouves.into_iter().map(|(_, _, l)| l.clone()).collect()
}

/// Ordre du jour : chaque jour un mélange différent mais stable des pays et des plats.
pub fn melange_du_jour(lignes: &mut [Rc<Ligne>], jour: &str) {
    let graine = |id: &str| {
        let mut h: u32 = 0x811c_9dc5;
        for o in jour.bytes().chain(id.bytes()) {
            h = (h ^ u32::from(o)).wrapping_mul(0x0100_0193);
        }
        h
    };
    lignes.sort_by_cached_key(|l| graine(&l.id));
}
