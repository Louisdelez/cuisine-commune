//! Comptes officiels par pays (`cuisine.japon`…), calculés dans l’application comme
//! `src/lib/socialCountryFeed.ts` : chaque matin à 6 h 30 (heure locale), une story avec le
//! petit-déjeuner du jour ; toutes les recettes du pays sont ses publications, dans un ordre
//! tournant chaque jour. Seuls les pays dont toutes les recettes ont leur image publient.
use crate::catalogue::{adresse, telecharger, Meta};
use crate::{Etat, Index};
use cuisine_coeur::recette::Ingredient;
use dioxus::core::spawn_forever;
use dioxus::prelude::*;
use serde::Deserialize;
use std::cell::RefCell;
use std::collections::{HashMap, HashSet};
use std::rc::Rc;

use crate::catalogue::Ligne;

pub const JOUR_MS: f64 = 86_400_000.0;
const PAS_PETIT_DEJEUNER: usize = 37;
const PAS_PUBLICATION: usize = 7;

/// Identifiant affiché : `cuisine.` + nom du pays sans accents (« cuisine.coree_du_sud »).
pub fn pseudo(nom: &str) -> String {
    let decompose = String::from(js_sys::JsString::from(nom).normalize("NFD"));
    let mut sortie = String::new();
    for c in decompose.chars().filter(|c| !('\u{300}'..='\u{36f}').contains(c)).flat_map(char::to_lowercase) {
        if c.is_ascii_alphanumeric() {
            sortie.push(c);
        } else if !sortie.ends_with('_') {
            sortie.push('_');
        }
    }
    format!("cuisine.{}", sortie.trim_matches('_'))
}

pub fn pseudo_pays(meta: &Meta, code: &str) -> String {
    pseudo(meta.nom(code))
}

pub fn drapeau(code: &str) -> String {
    format!("/flags/{}.svg", code.to_lowercase())
}

/// Début (6 h 30 locale) de la « journée » de stories qui contient `maintenant`.
pub fn debut_journee(maintenant: f64) -> js_sys::Date {
    let d = js_sys::Date::new(&maintenant.into());
    d.set_hours(6);
    d.set_minutes(30);
    d.set_seconds(0);
    d.set_milliseconds(0);
    if d.get_time() > maintenant {
        d.set_date(d.get_date() - 1);
    }
    d
}

fn numero_jour(d: &js_sys::Date) -> usize {
    (js_sys::Date::utc(f64::from(d.get_full_year()), f64::from(d.get_month())) + f64::from(d.get_date() - 1) * JOUR_MS).div_euclid(JOUR_MS) as usize
}

fn cle_jour(d: &js_sys::Date) -> String {
    format!("{:04}-{:02}-{:02}", d.get_full_year(), d.get_month() + 1, d.get_date())
}

/// Pays qui publient (liste `publient` du catalogue) dont l’index est déjà chargé.
pub fn pays_publiant<'a>(meta: &'a Meta, index: &'a Index) -> Vec<(&'a str, Rc<Vec<Rc<Ligne>>>)> {
    meta.ordre
        .iter()
        .filter(|c| meta.publient.contains(c))
        .filter_map(|c| index.0.iter().find(|(p, _)| p == c).map(|(_, l)| (c.as_str(), l.clone())))
        .filter(|(_, l)| !l.is_empty())
        .collect()
}

#[derive(Clone, PartialEq)]
pub struct StoryPays {
    pub id: String,
    pub pays: String,
    pub ligne: Rc<Ligne>,
    pub cree: f64,
}

/// Story automatique du jour de chaque pays (petit-déjeuner), visible 24 h à partir de 6 h 30.
pub fn stories_du_jour(meta: &Meta, index: &Index, maintenant: f64) -> Vec<StoryPays> {
    let debut = debut_journee(maintenant);
    let jour = numero_jour(&debut);
    let publiant: HashSet<&str> = pays_publiant(meta, index).into_iter().map(|(c, _)| c).collect();
    meta.ordre
        .iter()
        .enumerate()
        .filter(|(_, c)| publiant.contains(c.as_str()))
        .filter_map(|(rang, code)| {
            let lignes = index.0.iter().find(|(p, _)| p == code)?.1.clone();
            let matin: Vec<&Rc<Ligne>> = lignes.iter().filter(|l| l.moments & 1 != 0).collect();
            if matin.is_empty() {
                return None;
            }
            let ligne = matin[(jour * PAS_PETIT_DEJEUNER + rang * 11) % matin.len()].clone();
            Some(StoryPays { id: format!("auto-story-{}-{}", code.to_lowercase(), cle_jour(&debut)), pays: code.clone(), ligne, cree: debut.get_time() })
        })
        .collect()
}

#[derive(Clone, PartialEq)]
pub struct PublicationPays {
    pub id: String,
    pub pays: String,
    pub ligne: Rc<Ligne>,
    pub cree: f64,
}

pub fn nombre_publications(meta: &Meta, index: &Index) -> usize {
    pays_publiant(meta, index).iter().map(|(_, l)| l.len()).sum()
}

/// Publications automatiques `debut` à `debut + nombre` : les pays alternent, chacun parcourt
/// toutes ses recettes ; l’ordre change chaque jour à 6 h 30.
pub fn publications(meta: &Meta, index: &Index, debut: usize, nombre: usize, maintenant: f64) -> Vec<PublicationPays> {
    let pays = pays_publiant(meta, index);
    if pays.is_empty() {
        return Vec::new();
    }
    let journee = debut_journee(maintenant);
    let jour = numero_jour(&journee);
    let total: usize = pays.iter().map(|(_, l)| l.len()).sum();
    (debut..total.min(debut + nombre))
        .map(|i| {
            let tourne = (i + jour) % pays.len();
            let (code, liste) = &pays[tourne];
            let tour = i / pays.len();
            let ligne = liste[(tour * PAS_PUBLICATION + jour * 13 + tourne * 101) % liste.len()].clone();
            PublicationPays {
                id: format!("auto-post-{}-{i}", cle_jour(&journee)),
                pays: (*code).to_owned(),
                ligne,
                // Publications espacées de 20 minutes, la plus récente à l’heure des stories.
                cree: journee.get_time() - i as f64 * 20.0 * 60_000.0,
            }
        })
        .collect()
}

/// Ce que la description d’une publication montre de la recette (« … plus »).
#[derive(Clone, Debug, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Detail {
    pub id: String,
    #[serde(default)]
    pub region: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub total_time: f64,
    #[serde(default)]
    pub difficulty: String,
    #[serde(default)]
    pub servings: f64,
    #[serde(default)]
    pub ingredients: Vec<Ingredient>,
    #[serde(default)]
    pub steps: Vec<String>,
    #[serde(default)]
    pub tip: String,
}

pub static DETAILS: GlobalSignal<HashMap<String, Rc<HashMap<String, Rc<Detail>>>>> = Signal::global(HashMap::new);

thread_local! {
    static DETAILS_DEMANDES: RefCell<HashSet<String>> = RefCell::new(HashSet::new());
}

/// Détail d’une recette ; le pays est téléchargé une fois (le service worker le garde).
pub fn detail(etat: Etat, id: &str) -> Option<Rc<Detail>> {
    let pays = crate::catalogue::pays_de(id);
    if let Some(d) = DETAILS.read().get(&pays) {
        return d.get(id).cloned();
    }
    if DETAILS_DEMANDES.with(|d| d.borrow_mut().insert(pays.clone())) {
        spawn_forever(async move {
            let Some(meta) = etat.meta.peek().clone() else {
                DETAILS_DEMANDES.with(|d| d.borrow_mut().remove(&pays));
                return;
            };
            let texte = telecharger(&adresse(&meta, &format!("{pays}.fiches.json"))).await;
            match texte.ok().and_then(|t| serde_json::from_str::<Vec<Detail>>(&t).ok()) {
                Some(liste) => {
                    let carte = liste.into_iter().map(|d| (d.id.clone(), Rc::new(d))).collect();
                    DETAILS.write().insert(pays, Rc::new(carte));
                }
                None => {
                    DETAILS_DEMANDES.with(|d| d.borrow_mut().remove(&pays));
                }
            }
        });
    }
    None
}


/// « il y a 3 heures », « hier »… (en-têtes du fil).
pub fn il_y_a(iso_ou_ms: f64, maintenant: f64) -> String {
    let ecart = iso_ou_ms - maintenant;
    let minutes = (ecart / 60_000.0).round();
    if minutes.abs() < 1.0 {
        return "À l’instant".into();
    }
    let (valeur, unite) = if minutes.abs() < 60.0 {
        (minutes, "minute")
    } else if (minutes / 60.0).round().abs() < 24.0 {
        ((minutes / 60.0).round(), "hour")
    } else {
        let jours = (minutes / 1440.0).round();
        if jours.abs() < 7.0 {
            (jours, "day")
        } else if (jours / 7.0).round().abs() < 5.0 {
            ((jours / 7.0).round(), "week")
        } else {
            ((jours / 30.0).round(), "month")
        }
    };
    let langues = js_sys::Array::of1(&"fr".into());
    let options = js_sys::Object::new();
    let _ = js_sys::Reflect::set(&options, &"numeric".into(), &"auto".into());
    let format = js_sys::Intl::RelativeTimeFormat::new(&langues, &options);
    let texte = String::from(format.format(valeur, unite));
    let mut c = texte.chars();
    c.next().map(|p| p.to_uppercase().chain(c).collect()).unwrap_or_default()
}

/// Forme courte des commentaires et notifications : « 1 min », « 2 h », « 3 j », « 2 sem. ».
pub fn court(date: f64, maintenant: f64) -> String {
    let minutes = ((maintenant - date) / 60_000.0).max(0.0).floor();
    if minutes < 1.0 {
        "maintenant".into()
    } else if minutes < 60.0 {
        format!("{minutes} min")
    } else if minutes < 1440.0 {
        format!("{} h", (minutes / 60.0).floor())
    } else if minutes < 10_080.0 {
        format!("{} j", (minutes / 1440.0).floor())
    } else {
        format!("{} sem.", (minutes / 10_080.0).floor())
    }
}

/// Compteur lisible : 128, 1 234, 12,5 k, 1,2 M.
pub fn compteur(n: u64) -> String {
    if n < 10_000 {
        crate::ecrans::explorer::nombre_lisible(n as usize)
    } else if n < 1_000_000 {
        let v = n as f64 / 1000.0;
        let t = if n < 100_000 { format!("{v:.1}") } else { format!("{v:.0}") };
        format!("{} k", t.replace('.', ",").trim_end_matches(",0"))
    } else {
        format!("{} M", format!("{:.1}", n as f64 / 1e6).replace('.', ",").trim_end_matches(",0"))
    }
}

pub fn initiale(nom: &str) -> String {
    nom.trim().chars().next().map(|c| c.to_uppercase().collect()).unwrap_or_else(|| "?".into())
}

pub fn maintenant() -> f64 {
    js_sys::Date::now()
}
