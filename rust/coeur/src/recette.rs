//! Recettes du catalogue (même forme JSON que `src/types.ts`, exportée par
//! `scripts/export-catalogue.mjs`).
use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Ingredient {
    pub item: String,
    pub quantity: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub unit: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub note: Option<String>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Recette {
    pub id: String,
    pub slug: String,
    pub country: String,
    pub role: String,
    pub family_key: String,
    pub title: String,
    pub native_title: String,
    pub romanized_title: String,
    pub category: String,
    pub meal_types: Vec<String>,
    pub total_time: f64,
    pub budget: String,
    pub servings: f64,
    pub ingredients: Vec<Ingredient>,
    pub tags: Vec<String>,
    pub dietary: Vec<String>,
    pub allergens: Vec<String>,
    pub season: String,
    pub main_ingredient: String,
    pub family_score: f64,
    pub leftover_friendly: bool,
}

impl Recette {
    pub fn pour_moment(&self, moment: &str) -> bool {
        self.meal_types.iter().any(|m| m == moment)
    }
}
