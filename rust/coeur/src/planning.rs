//! Génération du planning, portage exact de `src/lib/planner.ts` et `src/lib/mealSlots.ts` :
//! même générateur pseudo-aléatoire (mulberry32), même ordre des tirages, même ordre des clés.
use crate::date::{cle_creneau, Jour};
use crate::recette::Recette;
use crate::texte;
use indexmap::{IndexMap, IndexSet};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap, HashSet};

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Preferences {
    pub household_size: f64,
    pub snacks_per_day: f64,
    pub desserts_per_day: f64,
    pub max_minutes: f64,
    pub budget: String,
    pub diet: String,
    pub excluded_allergens: Vec<String>,
    pub excluded_ingredients: Vec<String>,
    pub variety: String,
}

impl Default for Preferences {
    fn default() -> Self {
        Preferences {
            household_size: 2.0,
            snacks_per_day: 1.0,
            desserts_per_day: 1.0,
            max_minutes: 45.0,
            budget: "Tous".into(),
            diet: "Tous".into(),
            excluded_allergens: Vec::new(),
            excluded_ingredients: Vec::new(),
            variety: "Équilibrée".into(),
        }
    }
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RepasPrevu {
    pub recipe_id: String,
    pub servings: f64,
    pub locked: bool,
    pub country: String,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Semaine {
    pub week_key: String,
    pub country: String,
    pub slots: IndexMap<String, RepasPrevu>,
}

#[derive(Clone, Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Options {
    pub keep_existing: bool,
    pub meals: Vec<String>,
    pub seed: Option<u32>,
    pub cuisine: Option<String>,
    #[serde(default)]
    pub country_by_date: BTreeMap<String, String>,
}

pub const ORDRE_DES_REPAS: [&str; 5] = ["breakfast", "lunch", "snack", "dinner", "dessert"];

/// `clampExtraMealCount`.
pub fn borner_extras(valeur: f64) -> u32 {
    if !valeur.is_finite() {
        return 0;
    }
    // Math.round : arrondi au plus proche, les moitiés vers +∞.
    (valeur + 0.5).floor().clamp(0.0, 3.0) as u32
}

/// `getDailyMealSlots` : (moment, occurrence) dans l’ordre de la journée.
pub fn creneaux_du_jour(preferences: &Preferences) -> Vec<(&'static str, u32)> {
    ORDRE_DES_REPAS
        .iter()
        .flat_map(|moment| {
            let nombre = match *moment {
                "snack" => borner_extras(preferences.snacks_per_day),
                "dessert" => borner_extras(preferences.desserts_per_day),
                _ => 1,
            };
            (0..nombre).map(move |occurrence| (*moment, occurrence))
        })
        .collect()
}

/// `isRecipeRoleEligibleForMeal`.
pub fn role_convient(role: &str, moment: &str) -> bool {
    match moment {
        "snack" => role == "Goûter",
        "dessert" => role == "Dessert",
        _ => role == "Repas complet" || role == "Plat principal" || role == "Soupe",
    }
}

/// `parseFlexibleSlotKey` : vrai pour « aaaa-mm-jj:snack:n » et « aaaa-mm-jj:dessert:n ».
fn creneau_flexible(cle: &str) -> bool {
    let b = cle.as_bytes();
    if b.len() < 12 || b[4] != b'-' || b[7] != b'-' || b[10] != b':' || !b[..10].iter().enumerate().all(|(i, c)| i == 4 || i == 7 || c.is_ascii_digit()) {
        return false;
    }
    let reste = &cle[11..];
    let Some((moment, n)) = reste.split_once(':') else { return false };
    (moment == "snack" || moment == "dessert") && !n.is_empty() && n.bytes().all(|c| c.is_ascii_digit())
}

/// `recipeMatchesPreferences`.
pub fn convient(recette: &Recette, preferences: &Preferences) -> bool {
    if preferences.max_minutes < 90.0 && recette.total_time > preferences.max_minutes {
        return false;
    }
    if preferences.budget != "Tous" && recette.budget != preferences.budget {
        return false;
    }
    if preferences.diet != "Tous" && !recette.dietary.contains(&preferences.diet) {
        return false;
    }
    if preferences.excluded_allergens.iter().any(|a| recette.allergens.contains(a)) {
        return false;
    }
    if !preferences.excluded_ingredients.is_empty() {
        let ingredients: Vec<&str> = recette.ingredients.iter().map(|i| i.item.as_str()).collect();
        let botte = format!("{} {} {}", recette.title, recette.main_ingredient, ingredients.join(" "));
        if preferences.excluded_ingredients.iter().any(|i| texte::mentionne(&botte, i)) {
            return false;
        }
    }
    true
}

/// `hashSeed` (FNV-1a sur les unités UTF-16).
pub fn graine_depuis(texte: &str) -> u32 {
    let mut h: u32 = 2_166_136_261;
    for unite in texte.encode_utf16() {
        h ^= u32::from(unite);
        h = h.wrapping_mul(16_777_619);
    }
    h
}

/// `mulberry32`.
struct Hasard(u32);
impl Hasard {
    fn suivant(&mut self) -> f64 {
        self.0 = self.0.wrapping_add(0x6d2b_79f5);
        let mut v = self.0;
        v = (v ^ (v >> 15)).wrapping_mul(v | 1);
        v ^= v.wrapping_add((v ^ (v >> 7)).wrapping_mul(v | 61));
        f64::from(v ^ (v >> 14)) / 4_294_967_296.0
    }
}

/// `weightedPick`.
fn tirage<'a>(candidats: &[&'a Recette], recents: &[&Recette], deja: &HashSet<&str>, preferences: &Preferences, hasard: &mut Hasard) -> &'a Recette {
    let notes: Vec<(&Recette, f64)> = candidats
        .iter()
        .map(|recette| {
            let mut note = recette.family_score * 2.0;
            if recette.season == "Toute l’année" {
                note += 3.0;
            }
            if recette.leftover_friendly {
                note += 1.0;
            }
            if deja.contains(recette.id.as_str()) {
                note -= if preferences.variety == "Maximale" { 30.0 } else { 14.0 };
            }
            for (distance, precedente) in recents.iter().enumerate() {
                let d = distance as f64;
                if precedente.family_key == recette.family_key {
                    note -= (24.0 - d * 5.0).max(0.0);
                }
                if precedente.category == recette.category {
                    note -= (6.0 - d * 2.0).max(0.0);
                }
                if precedente.main_ingredient == recette.main_ingredient {
                    note -= (8.0 - d * 2.0).max(0.0);
                }
            }
            note += hasard.suivant() * 8.0;
            (*recette, note.max(0.1))
        })
        .collect();
    let plancher = notes.iter().map(|(_, n)| *n).fold(f64::INFINITY, f64::min);
    let poids: Vec<(&Recette, f64)> = notes.iter().map(|(r, n)| (*r, n - plancher + 1.0)).collect();
    let total: f64 = poids.iter().fold(0.0, |s, (_, p)| s + p);
    let mut curseur = hasard.suivant() * total;
    for (recette, p) in &poids {
        curseur -= p;
        if curseur <= 0.0 {
            return candidats.iter().find(|c| std::ptr::eq(**c, *recette)).copied().unwrap_or(candidats[0]);
        }
    }
    candidats[candidats.len() - 1]
}

/// `generateWeek`.
pub fn generer_semaine(recettes: &[Recette], jours: &[Jour], preferences: &Preferences, existante: Option<&Semaine>, options: &Options, graine: u32) -> Semaine {
    let cle_semaine = jours[0].cle_semaine();
    let mut hasard = Hasard(graine);
    let mut creneaux: IndexMap<String, RepasPrevu> = existante.map(|s| s.slots.clone()).unwrap_or_default();
    let du_jour = creneaux_du_jour(preferences);
    let flexibles_valides: HashSet<String> = jours
        .iter()
        .flat_map(|jour| du_jour.iter().filter(|(m, _)| *m == "snack" || *m == "dessert").map(move |(m, o)| cle_creneau(*jour, m, *o)))
        .collect();
    let dates: Vec<String> = jours.iter().map(ToString::to_string).collect();
    let a_retirer: Vec<String> = creneaux
        .keys()
        .filter(|cle| dates.iter().any(|d| cle.starts_with(d.as_str())) && creneau_flexible(cle) && !flexibles_valides.contains(*cle))
        .cloned()
        .collect();
    for cle in a_retirer {
        creneaux.shift_remove(&cle);
    }
    let par_id: HashMap<&str, &Recette> = recettes.iter().map(|r| (r.id.as_str(), r)).collect();
    let mut tries: Vec<(&String, &RepasPrevu)> = creneaux.iter().collect();
    tries.sort_by(|a, b| b.0.cmp(a.0));
    let mut recents: Vec<&Recette> = tries.iter().filter_map(|(_, r)| par_id.get(r.recipe_id.as_str()).copied()).take(5).collect();
    let mut deja: HashSet<&str> = creneaux.values().filter_map(|r| par_id.get(r.recipe_id.as_str()).map(|x| x.id.as_str())).collect();
    for r in creneaux.values() {
        if !par_id.contains_key(r.recipe_id.as_str()) {
            // Identifiant inconnu du catalogue : gardé tel quel dans l’ensemble (comme en JS).
        }
    }
    let ids_inconnus: Vec<String> = creneaux.values().filter(|r| !par_id.contains_key(r.recipe_id.as_str())).map(|r| r.recipe_id.clone()).collect();
    let pays: Vec<&str> = recettes.iter().map(|r| r.country.as_str()).collect::<IndexSet<&str>>().into_iter().collect();
    let cuisine_par_defaut = options.cuisine.clone().unwrap_or_else(|| if pays.len() == 1 { pays[0].to_owned() } else { "ALL".into() });
    let decalage = if pays.is_empty() { 0 } else { (hasard.suivant() * pays.len() as f64).floor() as usize };

    for (index_jour, jour) in jours.iter().enumerate() {
        let date = jour.to_string();
        let demandee = options.country_by_date.get(&date).cloned().unwrap_or_else(|| cuisine_par_defaut.clone());
        let pays_du_jour: Option<String> = if demandee == "ALL" {
            (!pays.is_empty()).then(|| pays[(decalage + index_jour) % pays.len()].to_owned())
        } else {
            Some(demandee)
        };
        let recettes_du_jour: Vec<&Recette> = match &pays_du_jour {
            Some(p) => recettes.iter().filter(|r| &r.country == p).collect(),
            None => recettes.iter().collect(),
        };
        for (moment, occurrence) in &du_jour {
            if !options.meals.iter().any(|m| m == moment) {
                continue;
            }
            let cle = cle_creneau(*jour, moment, *occurrence);
            if let Some(actuel) = creneaux.get(&cle) {
                if actuel.locked || options.keep_existing {
                    if let Some(gardee) = par_id.get(actuel.recipe_id.as_str()) {
                        recents.insert(0, gardee);
                    }
                    continue;
                }
                creneaux.shift_remove(&cle);
            }
            let candidats: Vec<&Recette> = recettes_du_jour
                .iter()
                .copied()
                .filter(|r| r.pour_moment(moment) && role_convient(&r.role, moment) && convient(r, preferences))
                .collect();
            if candidats.is_empty() {
                continue;
            }
            let trois: Vec<&Recette> = recents.iter().take(3).copied().collect();
            let mut deja_ids: HashSet<&str> = deja.clone();
            for id in &ids_inconnus {
                deja_ids.insert(id.as_str());
            }
            let recette = tirage(&candidats, &trois, &deja_ids, preferences, &mut hasard);
            creneaux.insert(cle, RepasPrevu { recipe_id: recette.id.clone(), servings: preferences.household_size, locked: false, country: recette.country.clone() });
            recents.insert(0, recette);
            deja.insert(recette.id.as_str());
        }
    }
    let pays_des_repas: IndexSet<&str> = creneaux.values().map(|r| r.country.as_str()).collect();
    let pays_semaine = if pays_des_repas.len() > 1 {
        "MIXED".to_owned()
    } else {
        pays_des_repas.first().map(|p| (*p).to_owned()).or_else(|| existante.map(|e| e.country.clone())).unwrap_or_else(|| "MIXED".into())
    };
    Semaine { week_key: cle_semaine, country: pays_semaine, slots: creneaux }
}

/// `generatePlanRange` : une semaine générée par semaine ISO touchée, graine + rang.
pub fn generer_periode(recettes: &[Recette], jours: &[Jour], preferences: &Preferences, existantes: &IndexMap<String, Semaine>, options: &Options) -> Vec<Semaine> {
    let mut par_semaine: IndexMap<String, Vec<Jour>> = IndexMap::new();
    for jour in jours {
        par_semaine.entry(jour.cle_semaine()).or_default().push(*jour);
    }
    par_semaine
        .iter()
        .enumerate()
        .map(|(rang, (cle, jours_semaine))| {
            let graine = match options.seed {
                Some(g) => g.wrapping_add(rang as u32),
                None => graine_depuis(cle),
            };
            generer_semaine(recettes, jours_semaine, preferences, existantes.get(cle), options, graine)
        })
        .collect()
}
