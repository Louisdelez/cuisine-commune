//! Liste de courses, portage exact de `src/lib/shopping.ts` : unités ramenées à une forme
//! (g, ml, pluriels), ingrédients identiques regroupés, tri alphabétique français insensible aux
//! accents et à la casse, quantités écrites comme `Intl.NumberFormat('fr-FR')`.
use crate::date::Jour;
use crate::planning::Semaine;
use crate::recette::Recette;
use crate::texte::normaliser;
use indexmap::{IndexMap, IndexSet};
use serde::Serialize;
use std::collections::HashMap;

#[derive(Clone, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Article {
    pub id: String,
    pub item: String,
    pub quantity: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub unit: Option<String>,
    pub notes: Vec<String>,
    pub recipe_ids: Vec<String>,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Periode {
    pub cle: String,
    pub debut: Jour,
    pub fin: Jour,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Liste {
    pub periode: Periode,
    pub repas: usize,
    pub pays: Vec<String>,
    pub articles: Vec<Article>,
}

/// `normalizeKeyPart`.
pub(crate) fn partie_de_cle(valeur: &str) -> String {
    let n = normaliser(valeur).replace('œ', "oe");
    let mut sortie = String::with_capacity(n.len());
    let mut blanc = false;
    for c in n.chars() {
        if c.is_whitespace() {
            if !blanc {
                sortie.push(' ');
            }
            blanc = true;
        } else {
            sortie.push(c);
            blanc = false;
        }
    }
    sortie
}

const ALIAS: [(&str, &str); 6] = [("carotte", "carotte"), ("carottes", "carotte"), ("cebette", "cébette"), ("cebettes", "cébette"), ("oignon", "oignon"), ("oignons", "oignon")];

const CONVERSIONS: [(&str, &str, f64); 19] = [
    ("g", "g", 1.0), ("gramme", "g", 1.0), ("grammes", "g", 1.0),
    ("kg", "g", 1000.0), ("kilo", "g", 1000.0), ("kilos", "g", 1000.0), ("kilogramme", "g", 1000.0), ("kilogrammes", "g", 1000.0),
    ("ml", "ml", 1.0), ("millilitre", "ml", 1.0), ("millilitres", "ml", 1.0),
    ("cl", "ml", 10.0), ("centilitre", "ml", 10.0), ("centilitres", "ml", 10.0),
    ("dl", "ml", 100.0), ("decilitre", "ml", 100.0), ("decilitres", "ml", 100.0),
    ("l", "ml", 1000.0), ("litre", "ml", 1000.0),
];
const LITRES: (&str, &str, f64) = ("litres", "ml", 1000.0);

/// Unités de compte : (pluriel, singulier).
pub const UNITES_DE_COMPTE: [(&str, &str); 20] = [
    ("pièces", "pièce"), ("feuilles", "feuille"), ("gousses", "gousse"), ("pincées", "pincée"), ("tranches", "tranche"),
    ("branches", "branche"), ("brins", "brin"), ("sachets", "sachet"), ("tiges", "tige"), ("bâtons", "bâton"), ("pots", "pot"),
    ("gouttes", "goutte"), ("bottes", "botte"), ("portions", "portion"), ("rouleaux", "rouleau"), ("paquets", "paquet"),
    ("tours", "tour"), ("barquettes", "barquette"), ("doses", "dose"), ("bouquets", "bouquet"),
];

/// `resolveUnit` : (unité canonique, facteur).
pub fn resoudre_unite(unite: Option<&str>) -> (Option<String>, f64) {
    let brute = unite.unwrap_or("");
    let n = partie_de_cle(brute);
    if n.is_empty() {
        return (None, 1.0);
    }
    if let Some((_, u, f)) = CONVERSIONS.iter().chain(std::iter::once(&LITRES)).find(|(k, _, _)| *k == n) {
        return (Some((*u).to_owned()), *f);
    }
    if let Some((pluriel, _)) = UNITES_DE_COMPTE.iter().find(|(p, s)| partie_de_cle(p) == n || partie_de_cle(s) == n) {
        return (Some((*pluriel).to_owned()), 1.0);
    }
    let tel_quel = brute.trim().to_lowercase();
    (Some(if tel_quel.is_empty() { n } else { tel_quel }), 1.0)
}

/// `canonicalizeItem` : (clé, libellé).
fn ingredient_canonique(item: &str) -> (String, String) {
    let n = partie_de_cle(item);
    let alias = ALIAS.iter().find(|(k, _)| *k == n).map(|(_, v)| (*v).to_owned());
    let cle = partie_de_cle(alias.as_deref().unwrap_or(&n));
    (cle, alias.unwrap_or_else(|| item.trim().to_owned()))
}

/// `getShoppingItemId`.
pub fn identifiant(item: &str, unite: Option<&str>) -> String {
    let unite = resoudre_unite(unite).0.unwrap_or_else(|| "sans-unite".into());
    format!("{}::{}", ingredient_canonique(item).0, partie_de_cle(&unite))
}

/// `getShoppingScope` (clé et bornes ; le libellé lisible est fait par l’interface).
pub fn periode(nature: &str, ancre: Jour) -> Periode {
    match nature {
        "day" => Periode { cle: format!("day:{ancre}"), debut: ancre, fin: ancre },
        "week" => Periode { cle: format!("week:{}", ancre.cle_semaine()), debut: ancre.debut_semaine_iso(), fin: ancre.debut_semaine_iso().plus(6) },
        _ => {
            let (a, m, _) = ancre.civil();
            Periode { cle: format!("month:{a:04}-{m:02}"), debut: ancre.debut_du_mois(), fin: ancre.fin_du_mois() }
        }
    }
}

/// Écrit un nombre comme `String(n)` en JavaScript (2 → « 2 », 2.5 → « 2.5 »).
fn nombre_js(n: f64) -> String {
    if n == n.trunc() && n.abs() < 1e21 {
        format!("{}", n as i64)
    } else {
        format!("{n}")
    }
}

/// Clé de tri équivalente à `localeCompare(…, 'fr', { sensitivity: 'base' })` pour ces libellés :
/// casse et accents ignorés, ligatures développées, espaces < ponctuation < chiffres < lettres.
fn cle_de_tri(texte: &str) -> Vec<(u8, String)> {
    let base = normaliser(texte).replace('œ', "oe").replace('æ', "ae").replace('ß', "ss");
    base.chars()
        .map(|c| {
            if c.is_whitespace() {
                (0, String::new())
            } else if c.is_alphabetic() {
                (3, c.to_string())
            } else if c.is_numeric() {
                (2, c.to_string())
            } else {
                const ORDRE: &str = "_-,;:!?.'‘’\"“”«»()[]{}@*/\\&#%`^+<=>|~$";
                let rang = ORDRE.chars().position(|p| p == c).unwrap_or(ORDRE.len());
                (1, format!("{rang:03}"))
            }
        })
        .collect()
}

/// `aggregateShoppingList`.
pub fn agreger(plans: &IndexMap<String, Semaine>, recettes: &[Recette], periode: Periode) -> Liste {
    let par_id: HashMap<&str, &Recette> = recettes.iter().map(|r| (r.id.as_str(), r)).collect();
    let mut agregats: IndexMap<String, (Article, IndexSet<String>, IndexSet<String>)> = IndexMap::new();
    let mut vus: IndexSet<String> = IndexSet::new();
    let mut pays: IndexSet<String> = IndexSet::new();
    let mut repas = 0;
    for plan in plans.values() {
        for (cle, prevu) in &plan.slots {
            let Some(separateur) = cle.find(':') else { continue };
            let Some(jour) = Jour::lire(&cle[..separateur]) else { continue };
            if jour < periode.debut || jour > periode.fin {
                continue;
            }
            let Some(recette) = par_id.get(prevu.recipe_id.as_str()) else { continue };
            if recette.country != prevu.country || recette.servings <= 0.0 || !prevu.servings.is_finite() || prevu.servings <= 0.0 {
                continue;
            }
            let empreinte = format!("{cle}::{}::{}::{}", prevu.country, prevu.recipe_id, nombre_js(prevu.servings));
            if !vus.insert(empreinte) {
                continue;
            }
            pays.insert(prevu.country.clone());
            repas += 1;
            let ratio = prevu.servings / recette.servings;
            for ingredient in &recette.ingredients {
                let item = ingredient.item.trim();
                if item.is_empty() {
                    continue;
                }
                let (cle_item, libelle) = ingredient_canonique(item);
                let (unite, facteur) = resoudre_unite(ingredient.unit.as_deref());
                let id = identifiant(&cle_item, unite.as_deref());
                let entree = agregats.entry(id.clone()).or_insert_with(|| {
                    (Article { id, item: libelle, quantity: None, unit: unite.clone(), notes: Vec::new(), recipe_ids: Vec::new() }, IndexSet::new(), IndexSet::new())
                });
                if let Some(q) = ingredient.quantity.filter(|q| q.is_finite()) {
                    entree.0.quantity = Some(entree.0.quantity.unwrap_or(0.0) + q * facteur * ratio);
                }
                if let Some(note) = ingredient.note.as_deref().map(str::trim).filter(|n| !n.is_empty()) {
                    let cle_note = partie_de_cle(note);
                    if !cle_note.is_empty() && entree.1.insert(cle_note) {
                        entree.0.notes.push(note.to_owned());
                    }
                }
                if entree.2.insert(recette.id.clone()) {
                    entree.0.recipe_ids.push(recette.id.clone());
                }
            }
        }
    }
    let mut articles: Vec<Article> = agregats.into_values().map(|(a, _, _)| a).collect();
    articles.sort_by_cached_key(|a| cle_de_tri(&a.item));
    Liste { periode, repas, pays: pays.into_iter().collect(), articles }
}

/// `Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })` : arrondi au plus proche (moitiés
/// loin de zéro) sur l’écriture décimale la plus courte, virgule, milliers séparés par U+202F.
pub fn nombre_francais(n: f64) -> String {
    let negatif = n < 0.0;
    let texte = format!("{}", n.abs());
    let (entiere, fraction) = texte.split_once('.').unwrap_or((&texte, ""));
    let mut chiffres: Vec<u8> = entiere.bytes().chain(fraction.bytes().chain(std::iter::repeat(b'0')).take(2)).map(|b| b - b'0').collect();
    if fraction.as_bytes().get(2).is_some_and(|c| *c >= b'5') {
        let mut i = chiffres.len();
        loop {
            if i == 0 {
                chiffres.insert(0, 1);
                break;
            }
            i -= 1;
            if chiffres[i] == 9 {
                chiffres[i] = 0;
            } else {
                chiffres[i] += 1;
                break;
            }
        }
    }
    let (ent, frac) = chiffres.split_at(chiffres.len() - 2);
    let mut entiere: String = ent.iter().map(|d| char::from(b'0' + d)).collect();
    let entiere_sans_zeros = entiere.trim_start_matches('0');
    entiere = if entiere_sans_zeros.is_empty() { "0".into() } else { entiere_sans_zeros.to_owned() };
    let mut groupee = String::new();
    for (i, c) in entiere.chars().enumerate() {
        if i > 0 && (entiere.len() - i) % 3 == 0 {
            groupee.push('\u{202f}');
        }
        groupee.push(c);
    }
    let decimales: String = frac.iter().map(|d| char::from(b'0' + d)).collect::<String>().trim_end_matches('0').to_owned();
    let mut sortie = if negatif { "-".to_owned() } else { String::new() };
    sortie.push_str(&groupee);
    if !decimales.is_empty() {
        sortie.push(',');
        sortie.push_str(&decimales);
    }
    sortie
}

/// `formatShoppingQuantity`.
pub fn quantite_lisible(quantite: Option<f64>, unite: Option<&str>) -> String {
    let Some(q) = quantite.filter(|q| q.is_finite()) else { return String::new() };
    let canonique = resoudre_unite(unite).0;
    let (mut valeur, mut affichee) = (q, canonique.clone());
    match canonique.as_deref() {
        Some("g") if q.abs() >= 1000.0 => { valeur = q / 1000.0; affichee = Some("kg".into()); }
        Some("ml") if q.abs() >= 1000.0 => { valeur = q / 1000.0; affichee = Some("l".into()); }
        Some(u) => {
            if let Some((_, singulier)) = UNITES_DE_COMPTE.iter().find(|(p, _)| *p == u) {
                if q.abs() <= 1.0 {
                    affichee = Some((*singulier).to_owned());
                }
            }
        }
        None => {}
    }
    match affichee {
        Some(u) => format!("{} {u}", nombre_francais(valeur)),
        None => nombre_francais(valeur),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn nombres_comme_le_navigateur() {
        assert_eq!(nombre_francais(1234.5), "1\u{202f}234,5");
        assert_eq!(nombre_francais(0.125), "0,13");
        assert_eq!(nombre_francais(2.675), "2,68");
        assert_eq!(nombre_francais(1e6), "1\u{202f}000\u{202f}000");
        assert_eq!(nombre_francais(0.005), "0,01");
        assert_eq!(nombre_francais(999.995), "1\u{202f}000");
        assert_eq!(nombre_francais(12.3456), "12,35");
        assert_eq!(quantite_lisible(Some(1250.0), Some("g")), "1,25 kg");
        assert_eq!(quantite_lisible(Some(1.0), Some("gousses")), "1 gousse");
        assert_eq!(identifiant("ail", Some("gousse")), identifiant("ail", Some("gousses")));
    }
}
