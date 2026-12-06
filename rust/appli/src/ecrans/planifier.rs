//! Depuis une fiche : « Planifier » (choisir le jour puis le repas : deux touches) et
//! « Courses » (ajoute vraiment les ingrédients à la liste de la semaine).
use crate::catalogue::{Fiche, MOMENTS};
use crate::compte::{use_compte, Compte};
use crate::ecrans::planning::{aujourdhui, ecrire_repas, preferences, JOURS_COURTS, JOURS_LONGS, MOIS_LONGS};
use crate::{icone, Route};
use cuisine_coeur::date::{cle_creneau, Jour};
use dioxus::prelude::*;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

const CLE_RECETTES: &str = "cuisine.v2.courses.recettes";

/// Recette ajoutée aux courses d'une période sans être au planning (données nouvelles).
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct RecetteEnCourses {
    pub periode: String,
    pub id: String,
    pub pays: String,
    pub portions: f64,
}

pub fn recettes_en_courses() -> Vec<RecetteEnCourses> {
    crate::compte::lire_json(CLE_RECETTES).and_then(|v| serde_json::from_value(v).ok()).unwrap_or_default()
}

pub fn ecrire_recettes_en_courses(l: &[RecetteEnCourses]) {
    if let (Some(s), Ok(t)) = (crate::compte::stockage(), serde_json::to_string(l)) {
        let _ = s.set_item(CLE_RECETTES, &t);
    }
}

fn premiere_occurrence_libre(compte: &Compte, jour: Jour, moment: &str) -> u32 {
    if moment != "snack" && moment != "dessert" {
        return 0;
    }
    let slots = compte.lire("plans").and_then(|p| p.get(jour.cle_semaine()).and_then(|s| s.get("slots")).cloned()).unwrap_or(Value::Null);
    (0..12).find(|o| slots.get(cle_creneau(jour, moment, *o)).is_none()).unwrap_or(0)
}

/// Boutons Planifier · Courses de la fiche, avec leurs panneaux.
#[component]
pub fn ActionsFiche(fiche: Fiche) -> Element {
    let compte = use_compte();
    let navigateur = use_navigator();
    let mut planifier = use_signal(|| false);
    let mut jour = use_signal(aujourdhui);
    let mut info = use_signal(|| None::<String>);
    let semaine_cle = format!("week:{}", aujourdhui().cle_semaine());
    let deja = recettes_en_courses().iter().any(|r| r.periode == semaine_cle && r.id == fiche.id);
    let connecte = compte.utilisateur.read().is_some();
    let moments: Vec<(&str, &str)> = MOMENTS.iter().filter(|(m, _)| fiche.meal_types.iter().any(|x| x == m)).copied().collect();
    let id = fiche.id.clone();
    let pays = fiche.country.clone();
    let titre = fiche.title.clone();
    rsx! {
        button { class: "btn p", onclick: move |_| if connecte { planifier.set(true) } else { navigateur.push(Route::Connexion {}); }, {icone("planifier")} "Planifier" }
        button { class: if deja { "btn g actif" } else { "btn g" }, "aria-pressed": "{deja}",
            onclick: {
                let (id, pays, semaine_cle) = (id.clone(), pays.clone(), semaine_cle.clone());
                move |_| {
                    if !connecte { navigateur.push(Route::Connexion {}); return; }
                    let mut l = recettes_en_courses();
                    if let Some(i) = l.iter().position(|r| r.periode == semaine_cle && r.id == id) {
                        l.remove(i);
                        info.set(Some("Ingrédients retirés des courses de la semaine.".into()));
                    } else {
                        l.push(RecetteEnCourses { periode: semaine_cle.clone(), id: id.clone(), pays: pays.clone(), portions: preferences(&compte).household_size });
                        info.set(Some("Ingrédients ajoutés aux courses de la semaine.".into()));
                    }
                    ecrire_recettes_en_courses(&l);
                }
            },
            {icone(if deja { "coche" } else { "panier" })} "Courses"
        }
        if let Some(m) = info.read().as_ref() {
            div { class: "toast", role: "status", span { "{m}" } Link { to: Route::Courses {}, class: "lien-texte", "Voir la liste" } }
        }
        if planifier() {
            div { class: "voile", onclick: move |_| planifier.set(false) }
            div { class: "panneau", role: "dialog", "aria-modal": "true", "aria-label": "Planifier {titre}", tabindex: "-1", autofocus: true,
                onkeydown: move |e| if e.key() == Key::Escape { planifier.set(false) },
                div { class: "poignee" }
                header { class: "panneau-haut centre", h2 { "Planifier · {titre}" } }
                div { class: "panneau-corps",
                    h3 { "Quel jour ?" }
                    div { class: "strip planifier-jours",
                        for i in 0..7 {
                            {
                                let j = aujourdhui().plus(i);
                                rsx! {
                                    button { key: "{i}", class: if jour() == j { "on" } else { "" }, "aria-pressed": "{jour() == j}", onclick: move |_| jour.set(j),
                                        span { "{JOURS_COURTS[(j.jour_iso() - 1) as usize]}" } b { "{j.civil().2}" }
                                    }
                                }
                            }
                        }
                    }
                    h3 { "Quel repas ?" }
                    div { class: "actions-liste",
                        for (moment, nom) in moments.iter().copied() {
                            {
                                let j = jour();
                                let o = premiere_occurrence_libre(&compte, j, moment);
                                let cle = cle_creneau(j, moment, o);
                                let occupant = compte.lire("plans").and_then(|p| p.get(j.cle_semaine())?.get("slots")?.get(&cle)?.get("recipeId")?.as_str().map(str::to_owned));
                                let (id, pays) = (id.clone(), pays.clone());
                                rsx! {
                                    button { key: "{moment}", class: "action",
                                        onclick: move |_| {
                                            ecrire_repas(&compte, &cle, Some(json!({ "recipeId": id, "servings": preferences(&compte).household_size, "locked": false, "country": pays })));
                                            planifier.set(false);
                                            info.set(Some(format!("Ajouté au planning : {} {}, {}.", JOURS_LONGS[(j.jour_iso() - 1) as usize], j.civil().2, MOIS_LONGS[(j.civil().1 - 1) as usize])));
                                        },
                                        {icone("planifier")}
                                        span { "{nom}" }
                                        if occupant.is_some() { small { "remplace le repas prévu" } }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
