//! Planning (étape 5, lot 3 ; maquettes 4, 5, 24, 25, 26 et 27) : la semaine sur un écran, le
//! jour, le mois, « Remplir » en une touche (proposition en pointillé, rien n'est enregistré
//! avant « Garder »), le menu d'un repas et les réglages mémorisés.
use crate::catalogue::{chercher, Ligne, MOMENTS};
use crate::compte::{use_compte, Compte};
use crate::{icone, Etat, Haut, Route};
use cuisine_coeur::date::{cle_creneau, Jour};
use cuisine_coeur::planning::{borner_extras, creneaux_du_jour, generer_periode, Options, Preferences, Semaine};
use dioxus::prelude::*;
use indexmap::IndexMap;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::{BTreeMap, HashSet};
use std::rc::Rc;

pub const MOIS_COURTS: [&str; 12] = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
pub const MOIS_LONGS: [&str; 12] = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
pub const JOURS_COURTS: [&str; 7] = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];
pub const JOURS_LONGS: [&str; 7] = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

pub fn aujourdhui() -> Jour {
    let d = js_sys::Date::new_0();
    Jour::new(i64::from(d.get_full_year()), i64::from(d.get_month()) + 1, i64::from(d.get_date()))
}

fn maintenant_iso() -> String {
    String::from(js_sys::Date::new_0().to_iso_string())
}

fn hasard_u32() -> u32 {
    (js_sys::Math::random() * f64::from(u32::MAX)) as u32
}

/// « 7 – 13 déc. » ou « 29 déc. – 4 janv. ».
pub fn libelle_semaine(lundi: Jour) -> String {
    let dimanche = lundi.plus(6);
    let ((_, m1, j1), (_, m2, j2)) = (lundi.civil(), dimanche.civil());
    if m1 == m2 {
        format!("{j1} – {j2} {}", MOIS_COURTS[(m2 - 1) as usize])
    } else {
        format!("{j1} {} – {j2} {}", MOIS_COURTS[(m1 - 1) as usize], MOIS_COURTS[(m2 - 1) as usize])
    }
}

fn nom_moment(moment: &str) -> &'static str {
    MOMENTS.iter().find(|(m, _)| *m == moment).map_or("Repas", |(_, n)| n)
}

fn bit_moment(moment: &str) -> u8 {
    MOMENTS.iter().position(|(m, _)| *m == moment).map_or(0, |i| 1 << i)
}

/// Clé de créneau → (date, moment, occurrence 0…).
fn lire_cle(cle: &str) -> Option<(Jour, String, u32)> {
    let mut parties = cle.split(':');
    let jour = Jour::lire(parties.next()?)?;
    let moment = parties.next()?.to_owned();
    let occurrence = parties.next().and_then(|n| n.parse::<u32>().ok()).map_or(0, |n| n.saturating_sub(1));
    Some((jour, moment, occurrence))
}

/// Réglages mémorisés sur cet appareil (données nouvelles, clé `cuisine.v2.planning.reglages`).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct ReglagesLocaux {
    /// Cuisine de la période : `None` = toutes les cuisines.
    pub cuisine: Option<String>,
    /// Un pays différent selon les jours (1 = lundi … 7 = dimanche).
    pub par_jour: Option<BTreeMap<u8, String>>,
}

const CLE_REGLAGES: &str = "cuisine.v2.planning.reglages";

pub fn lire_reglages() -> ReglagesLocaux {
    crate::compte::lire_json(CLE_REGLAGES).and_then(|v| serde_json::from_value(v).ok()).unwrap_or_default()
}

pub fn enregistrer_reglages(r: &ReglagesLocaux) {
    if let (Some(s), Ok(t)) = (crate::compte::stockage(), serde_json::to_string(r)) {
        let _ = s.set_item(CLE_REGLAGES, &t);
    }
}

pub fn preferences(compte: &Compte) -> Preferences {
    compte.lire("preferences").and_then(|p| serde_json::from_value(p).ok()).unwrap_or_default()
}

pub(crate) fn plans_types(plans: &Value) -> IndexMap<String, Semaine> {
    plans.as_object().map(|o| o.iter().filter_map(|(k, v)| serde_json::from_value(v.clone()).ok().map(|s| (k.clone(), s))).collect()).unwrap_or_default()
}

/// Pays d'une semaine : celui de tous ses repas, sinon « MIXED » (comme le serveur).
fn pays_semaine(slots: &serde_json::Map<String, Value>) -> String {
    let pays: HashSet<&str> = slots.values().filter_map(|s| s.get("country").and_then(Value::as_str)).collect();
    if pays.len() == 1 { pays.into_iter().next().unwrap_or("MIXED").to_owned() } else { "MIXED".into() }
}

/// Écrit (ou retire avec `None`) un repas dans le compte.
pub fn ecrire_repas(compte: &Compte, cle: &str, repas: Option<Value>) {
    let Some((jour, _, _)) = lire_cle(cle) else { return };
    let semaine = jour.cle_semaine();
    let cle = cle.to_owned();
    compte.modifier(move |u| {
        if !u.get("plans").is_some_and(Value::is_object) {
            u["plans"] = json!({});
        }
        let plans = u["plans"].as_object_mut().unwrap();
        if !plans.contains_key(&semaine) {
            if repas.is_none() {
                return;
            }
            plans.insert(semaine.clone(), json!({ "weekKey": semaine, "country": "MIXED", "slots": {} }));
        }
        let plan = plans.get_mut(&semaine).unwrap();
        if !plan.get("slots").is_some_and(Value::is_object) {
            plan["slots"] = json!({});
        }
        let slots = plan["slots"].as_object_mut().unwrap();
        match repas {
            Some(r) => {
                slots.insert(cle, r);
            }
            None => {
                slots.shift_remove(&cle);
            }
        }
        let pays = pays_semaine(slots);
        plan["country"] = Value::String(pays);
    });
}

fn modifier_repas(compte: &Compte, cle: &str, champ: &'static str, valeur: Value) {
    let Some(actuel) = repas_de(compte, cle) else { return };
    let mut nouveau = actuel;
    nouveau[champ] = valeur;
    ecrire_repas(compte, cle, Some(nouveau));
}

fn repas_de(compte: &Compte, cle: &str) -> Option<Value> {
    let (jour, _, _) = lire_cle(cle)?;
    compte.lire("plans")?.get(jour.cle_semaine())?.get("slots")?.get(cle).cloned()
}

/// Proposition de « Remplir » : rien n'est enregistré avant « Garder ».
#[derive(Clone, Debug, PartialEq)]
struct Proposition {
    semaines: Vec<Semaine>,
    /// Créneaux proposés (en pointillé).
    nouveaux: HashSet<String>,
    /// Créneaux restés vides faute de recette qui respecte les réglages.
    vides: HashSet<String>,
    jours: Vec<Jour>,
}

#[derive(Clone, Copy, Debug, PartialEq)]
enum Vue {
    Semaine,
    Jour,
    Mois,
}

/// Jours d'une période à partir d'aujourd'hui (les jours passés ne sont jamais remplis).
fn a_remplir(jours: &[Jour]) -> Vec<Jour> {
    let auj = aujourdhui();
    jours.iter().copied().filter(|j| *j >= auj).collect()
}

#[component]
pub fn Planning() -> Element {
    let etat = use_context::<Etat>();
    let compte = use_compte();
    let petit = web_sys::window().and_then(|w| w.inner_width().ok()).and_then(|v| v.as_f64()).is_some_and(|l| l < 360.0);
    let mut vue = use_signal(|| if petit { Vue::Jour } else { Vue::Semaine });
    let mut ancre = use_signal(aujourdhui);
    let mut proposition = use_signal(|| None::<Proposition>);
    let mut message = use_signal(|| None::<String>);
    let mut occupe = use_signal(|| false);
    let mut periode_ouverte = use_signal(|| false);
    let menu = use_signal(|| None::<String>);
    let choisir = use_signal(|| None::<String>);

    if compte.utilisateur.read().is_none() {
        return rsx! {
            Haut { titre: "Planning" }
            div { class: "message-plein",
                {icone("agenda")}
                h2 { "Votre semaine de repas" }
                p { "Connectez-vous pour organiser vos repas et les retrouver sur tous vos appareils." }
                Link { to: Route::Connexion {}, class: "btn p big", "Se connecter" }
            }
        };
    }

    let prefs = preferences(&compte);
    let plans_compte = compte.lire("plans").unwrap_or(json!({}));
    // Vue affichée : le compte, et par-dessus la proposition en cours.
    let mut plans_vus = plans_compte.clone();
    if let Some(p) = proposition.read().as_ref() {
        for s in &p.semaines {
            plans_vus[&s.week_key] = serde_json::to_value(s).unwrap_or(Value::Null);
        }
    }
    let lundi = ancre().debut_semaine_iso();
    let semaine: Vec<Jour> = (0..7).map(|i| lundi.plus(i)).collect();
    let titre_periode = match vue() {
        Vue::Mois => {
            let (a, m, _) = ancre().civil();
            format!("{} {a}", MOIS_LONGS[(m - 1) as usize])
        }
        _ => libelle_semaine(lundi),
    };

    let remplir = move |jours: Vec<Jour>| async move {
        let jours = a_remplir(&jours);
        if jours.is_empty() {
            message.set(Some("Ces jours sont passés : rien à remplir.".into()));
            return;
        }
        occupe.set(true);
        message.set(Some("Préparation des propositions…".into()));
        let reglages = lire_reglages();
        let meta = etat.meta.peek().clone();
        let mut pays: Vec<String> = match &reglages.cuisine {
            Some(c) => vec![c.clone()],
            None => meta.as_ref().map(|m| m.ordre.clone()).unwrap_or_default(),
        };
        let mut par_date = BTreeMap::new();
        if let Some(par_jour) = &reglages.par_jour {
            for j in &jours {
                if let Some(c) = par_jour.get(&(j.jour_iso() as u8)) {
                    par_date.insert(j.to_string(), c.clone());
                    if !pays.contains(c) {
                        pays.push(c.clone());
                    }
                }
            }
        }
        match etat.recettes_des(&pays).await {
            Ok(recettes) => {
                let prefs = preferences(&compte);
                let existantes = plans_types(&compte.lire("plans").unwrap_or(json!({})));
                let options = Options {
                    keep_existing: true,
                    meals: MOMENTS.iter().map(|(m, _)| (*m).to_owned()).collect(),
                    seed: Some(hasard_u32()),
                    cuisine: reglages.cuisine.clone(),
                    country_by_date: par_date,
                };
                let semaines = generer_periode(&recettes, &jours, &prefs, &existantes, &options);
                let mut nouveaux = HashSet::new();
                let mut vides = HashSet::new();
                let du_jour = creneaux_du_jour(&prefs);
                for j in &jours {
                    for (m, o) in &du_jour {
                        let cle = cle_creneau(*j, m, *o);
                        let s = semaines.iter().find(|s| s.week_key == j.cle_semaine());
                        let avant = existantes.get(&j.cle_semaine()).and_then(|s| s.slots.get(&cle));
                        match s.and_then(|s| s.slots.get(&cle)) {
                            Some(r) if avant.is_none_or(|a| a.recipe_id != r.recipe_id) => {
                                nouveaux.insert(cle);
                            }
                            None => {
                                vides.insert(cle);
                            }
                            _ => {}
                        }
                    }
                }
                message.set(if nouveaux.is_empty() { Some("Tout est déjà rempli pour cette période.".into()) } else { None });
                proposition.set(if nouveaux.is_empty() { None } else { Some(Proposition { semaines, nouveaux, vides, jours }) });
            }
            Err(e) => message.set(Some(format!("Recettes indisponibles : {e}"))),
        }
        occupe.set(false);
    };

    let garder = move |_| {
        let Some(p) = proposition.peek().clone() else { return };
        let date = maintenant_iso();
        compte.modifier(move |u| {
            if !u.get("plans").is_some_and(Value::is_object) {
                u["plans"] = json!({});
            }
            for s in &p.semaines {
                let mut v = serde_json::to_value(s).unwrap_or(Value::Null);
                v["generatedAt"] = Value::String(date.clone());
                u["plans"][&s.week_key] = v;
            }
        });
        proposition.set(None);
    };

    let nombre_proposes = proposition.read().as_ref().map_or(0, |p| p.nouveaux.len());
    let jours_proposition = proposition.read().as_ref().map(|p| p.jours.clone());

    rsx! {
        div { class: "planning",
            header { class: "haut planning-haut",
                h1 { class: "titre", "Planning" }
                button { class: "periode", "aria-haspopup": "dialog", onclick: move |_| periode_ouverte.set(true),
                    "{titre_periode}" {icone("chevron_bas")}
                }
                span { class: "vide" }
                Link { to: Route::ReglagesPlanning {}, class: "bouton-icone", "aria-label": "Réglages du planning", {icone("filtres")} }
            }
            if let Some(m) = message.read().as_ref() { p { class: "bandeau", role: "status", "{m}" } }
            match vue() {
                Vue::Semaine => rsx! { GrilleSemaine { jours: semaine.clone(), plans: Rc::new(plans_vus.clone()), prefs: prefs.clone(), proposition: proposition.read().clone(), menu, choisir } },
                Vue::Jour => rsx! { VueJour { ancre, plans: Rc::new(plans_vus.clone()), prefs: prefs.clone(), proposition: proposition.read().clone(), menu, choisir } },
                Vue::Mois => rsx! { VueMois { ancre, vue_jour: move |j: Jour| { ancre.set(j); vue.set(Vue::Jour); }, plans: Rc::new(plans_vus.clone()) } },
            }
            footer { class: "bar planning-bar",
                if nombre_proposes > 0 {
                    div { class: "lbl", {icone("etincelles")} span { "{nombre_proposes} repas proposés" }
                        button { class: "bouton-icone petit", "aria-label": "Annuler la proposition", onclick: move |_| proposition.set(None), {icone("fermer")} }
                    }
                    button { class: "btn g big", disabled: occupe(), onclick: move |_| { let j = jours_proposition.clone().unwrap_or_default(); spawn(remplir(j)); }, "Relancer" }
                    button { class: "btn p big", onclick: garder, "Garder" }
                } else {
                    button { class: "btn p big", disabled: occupe(),
                        onclick: move |_| {
                            let jours = match vue() {
                                Vue::Semaine => (0..7).map(|i| ancre().debut_semaine_iso().plus(i)).collect(),
                                Vue::Jour => vec![ancre()],
                                Vue::Mois => { let d = ancre().debut_du_mois(); let f = ancre().fin_du_mois(); (0..=30).map(|i| d.plus(i)).filter(|j| *j <= f).collect() }
                            };
                            spawn(remplir(jours));
                        },
                        {icone("etincelles")}
                        match vue() { Vue::Semaine => "Remplir ma semaine", Vue::Jour => "Remplir ce jour", Vue::Mois => "Remplir le mois" }
                    }
                    Link { to: Route::Courses {}, class: "btn g big", {icone("panier")} "Courses" }
                }
            }
            if periode_ouverte() {
                div { class: "voile", onclick: move |_| periode_ouverte.set(false) }
                div { class: "panneau", role: "dialog", "aria-modal": "true", "aria-label": "Période", tabindex: "-1", autofocus: true,
                    onkeydown: move |e| if e.key() == Key::Escape { periode_ouverte.set(false) },
                    div { class: "poignee" }
                    header { class: "panneau-haut", span {} h2 { "Période" } button { class: "bouton-icone", "aria-label": "Fermer", onclick: move |_| periode_ouverte.set(false), {icone("fermer")} } }
                    div { class: "panneau-corps",
                        div { class: "segments",
                            for (v, nom, ic) in [(Vue::Semaine, "Semaine", "grille"), (Vue::Jour, "Jour", "liste"), (Vue::Mois, "Mois", "calendrier_mois")] {
                                button { key: "{nom}", class: if vue() == v { "seg on" } else { "seg" }, "aria-pressed": "{vue() == v}", onclick: move |_| vue.set(v), {icone(ic)} "{nom}" }
                            }
                        }
                        div { class: "navigation-periode",
                            button { class: "btn g", onclick: move |_| { let a = ancre(); ancre.set(match vue() { Vue::Mois => a.debut_du_mois().plus(-1), Vue::Jour => a.plus(-1), Vue::Semaine => a.plus(-7) }); }, {icone("retour")} "Précédent" }
                            button { class: "btn g", onclick: move |_| ancre.set(aujourdhui()), "Aujourd’hui" }
                            button { class: "btn g", onclick: move |_| { let a = ancre(); ancre.set(match vue() { Vue::Mois => a.fin_du_mois().plus(1), Vue::Jour => a.plus(1), Vue::Semaine => a.plus(7) }); }, "Suivant" {icone("suivant")} }
                        }
                    }
                }
            }
            MenuRepas { menu, choisir, proposition }
            ChoisirRecette { choisir }
        }
    }
}

/// Repas d'un créneau dans les plans affichés.
fn repas_affiche(plans: &Value, cle: &str) -> Option<Value> {
    let (jour, _, _) = lire_cle(cle)?;
    plans.get(jour.cle_semaine())?.get("slots")?.get(cle).cloned()
}

#[component]
fn Case(cle: String, plans: Rc<Value>, proposition: Option<Proposition>, menu: Signal<Option<String>>, choisir: Signal<Option<String>>, #[props(default)] petite: bool) -> Element {
    let etat = use_context::<Etat>();
    let mut menu = menu;
    let mut choisir = choisir;
    let repas = repas_affiche(&plans, &cle);
    let propose = proposition.as_ref().is_some_and(|p| p.nouveaux.contains(&cle));
    let vide_explique = proposition.as_ref().is_some_and(|p| p.vides.contains(&cle));
    let moment = lire_cle(&cle).map(|(_, m, _)| m).unwrap_or_default();
    match repas.and_then(|r| r.get("recipeId").and_then(Value::as_str).map(str::to_owned)) {
        Some(id) => {
            let ligne = etat.index.read().trouver(&id);
            let titre = ligne.as_ref().map_or(id.clone(), |l| l.titre.clone());
            let image = ligne.as_ref().and_then(|l| l.image(160));
            let verrou = repas_affiche(&plans, &cle).and_then(|r| r.get("locked").and_then(Value::as_bool)).unwrap_or(false);
            let mut classe = String::from("cell");
            if image.is_none() { classe.push_str(" noimg"); }
            if propose { classe.push_str(" draft"); }
            if petite {
                let ic = if moment == "dessert" { "dessert" } else { "gouter" };
                return rsx! { button { class: "extra-case ok", "aria-label": "{nom_moment(&moment)} : {titre}", onclick: move |_| menu.set(Some(cle.clone())), {icone(ic)} } };
            }
            rsx! {
                button { class: "{classe}", "aria-label": "{nom_moment(&moment)} : {titre}", onclick: move |_| menu.set(Some(cle.clone())),
                    if let Some(src) = image { img { src: "{src}", alt: "", loading: "lazy", decoding: "async" } }
                    if verrou { span { class: "verrou", {icone("cadenas")} } }
                    span { class: "ti", "{titre}" }
                }
            }
        }
        None => {
            let aide = if vide_explique { "Aucune recette ne respecte vos réglages pour ce repas" } else { "Ajouter un repas" };
            if petite {
                return rsx! { button { class: "extra-case", "aria-label": "Ajouter : {nom_moment(&moment)}", onclick: move |_| choisir.set(Some(cle.clone())), {icone("plus")} } };
            }
            rsx! {
                button { class: if vide_explique { "cell empty explique" } else { "cell empty" }, "aria-label": "{nom_moment(&moment)} : {aide}", title: "{aide}", onclick: move |_| choisir.set(Some(cle.clone())),
                    if vide_explique { span { class: "pourquoi", "Aucune recette avec vos réglages" } } else { {icone("plus")} }
                }
            }
        }
    }
}

/// Créneaux de goûter et de dessert d'un jour : ceux des réglages, plus ceux déjà remplis.
fn extras_du_jour(jour: Jour, prefs: &Preferences, plans: &Value) -> Vec<String> {
    let mut cles: Vec<String> = Vec::new();
    for (moment, n) in [("snack", borner_extras(prefs.snacks_per_day)), ("dessert", borner_extras(prefs.desserts_per_day))] {
        for o in 0..n.max(1) {
            if o < n {
                cles.push(cle_creneau(jour, moment, o));
            }
        }
    }
    let date = jour.to_string();
    if let Some(slots) = plans.get(jour.cle_semaine()).and_then(|s| s.get("slots")).and_then(Value::as_object) {
        for k in slots.keys() {
            if k.starts_with(&date) && (k.contains(":snack:") || k.contains(":dessert:")) && !cles.contains(k) {
                cles.push(k.clone());
            }
        }
    }
    cles
}

#[component]
fn GrilleSemaine(jours: Vec<Jour>, plans: Rc<Value>, prefs: Preferences, proposition: Option<Proposition>, menu: Signal<Option<String>>, choisir: Signal<Option<String>>) -> Element {
    let auj = aujourdhui();
    rsx! {
        div { class: "semaine defile",
            div { class: "cols", "aria-hidden": "true", span {} span { "Matin" } span { "Midi" } span { "Soir" } span { "+" } }
            div { class: "week",
                for (i, j) in jours.iter().enumerate() {
                    div { key: "{j}", class: if *j == auj { "day today" } else { "day" },
                        div { class: "d", span { "{JOURS_COURTS[i]}" } b { "{j.civil().2}" } }
                        for m in ["breakfast", "lunch", "dinner"] {
                            Case { key: "{m}", cle: cle_creneau(*j, m, 0), plans: plans.clone(), proposition: proposition.clone(), menu, choisir }
                        }
                        div { class: "extra",
                            for k in extras_du_jour(*j, &prefs, &plans) {
                                Case { key: "{k}", cle: k.clone(), plans: plans.clone(), proposition: proposition.clone(), menu, choisir, petite: true }
                            }
                        }
                    }
                }
            }
        }
    }
}

#[component]
fn VueJour(ancre: Signal<Jour>, plans: Rc<Value>, prefs: Preferences, proposition: Option<Proposition>, menu: Signal<Option<String>>, choisir: Signal<Option<String>>) -> Element {
    let etat = use_context::<Etat>();
    let meta = etat.meta.read().clone();
    let mut ancre = ancre;
    let mut menu = menu;
    let mut choisir = choisir;
    let jour = ancre();
    let lundi = jour.debut_semaine_iso();
    let date = jour.to_string();
    let mut cles: Vec<String> = creneaux_du_jour(&prefs).iter().map(|(m, o)| cle_creneau(jour, m, *o)).collect();
    if let Some(slots) = plans.get(jour.cle_semaine()).and_then(|s| s.get("slots")).and_then(Value::as_object) {
        for k in slots.keys() {
            if k.starts_with(&date) && !cles.contains(k) {
                cles.push(k.clone());
            }
        }
    }
    let ordre = |k: &String| lire_cle(k).map(|(_, m, o)| (["breakfast", "lunch", "snack", "dinner", "dessert"].iter().position(|x| *x == m).unwrap_or(9), o));
    cles.sort_by_key(ordre);
    let rempli = |j: Jour| {
        let d = j.to_string();
        plans.get(j.cle_semaine()).and_then(|s| s.get("slots")).and_then(Value::as_object).is_some_and(|o| o.keys().any(|k| k.starts_with(&d)))
    };
    rsx! {
        div { class: "strip", role: "tablist",
            for i in 0..7 {
                button { key: "{i}", role: "tab", "aria-selected": "{lundi.plus(i) == jour}", class: if lundi.plus(i) == jour { "on" } else { "" },
                    onclick: move |_| ancre.set(lundi.plus(i)),
                    span { "{JOURS_COURTS[i as usize]}" } b { "{lundi.plus(i).civil().2}" }
                    if rempli(lundi.plus(i)) { i { class: "jour-point" } } else { i { class: "jour-point vide" } }
                }
            }
        }
        div { class: "defile jour-liste",
            h2 { class: "jour-titre", "{JOURS_LONGS[(jour.jour_iso() - 1) as usize]} {jour.civil().2} {MOIS_LONGS[(jour.civil().1 - 1) as usize]}" }
            for k in cles {
                {
                    let repas = repas_affiche(&plans, &k);
                    let moment = lire_cle(&k).map(|(_, m, _)| m).unwrap_or_default();
                    let propose = proposition.as_ref().is_some_and(|p| p.nouveaux.contains(&k));
                    match repas.as_ref().and_then(|r| r.get("recipeId").and_then(Value::as_str)) {
                        Some(id) => {
                            let ligne = etat.index.read().trouver(id);
                            let titre = ligne.as_ref().map_or(id.to_owned(), |l| l.titre.clone());
                            let image = ligne.as_ref().and_then(|l| l.image(160));
                            let pays = ligne.as_ref().map(|l| meta.as_ref().map_or(l.pays.clone(), |m| m.nom(&l.pays).to_owned())).unwrap_or_default();
                            let minutes = ligne.as_ref().map_or(0, |l| l.minutes);
                            let portions = repas.as_ref().and_then(|r| r.get("servings").and_then(Value::as_f64)).unwrap_or(2.0);
                            let k2 = k.clone();
                            rsx! {
                                div { key: "{k}", class: if propose { "meal draft" } else { "meal" },
                                    if let Some(src) = image { img { class: "th", src: "{src}", alt: "" } } else { span { class: "th" } }
                                    div { class: "tx", small { "{nom_moment(&moment)}" } b { "{titre}" } span { "{pays} · {minutes} min · {portions} pers." } }
                                    button { class: "bouton-icone", "aria-label": "Actions pour {titre}", onclick: move |_| menu.set(Some(k2.clone())), {icone("options")} }
                                }
                            }
                        }
                        None => {
                            let k2 = k.clone();
                            let quoi = match moment.as_str() { "snack" => "Ajouter un goûter", "dessert" => "Ajouter un dessert", _ => "Ajouter un repas" };
                            rsx! {
                                button { key: "{k}", class: "meal add", onclick: move |_| choisir.set(Some(k2.clone())),
                                    span { class: "th", {icone("plus")} }
                                    div { class: "tx", small { "{nom_moment(&moment)}" } b { "{quoi}" } }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

#[component]
fn VueMois(ancre: Signal<Jour>, vue_jour: EventHandler<Jour>, plans: Rc<Value>) -> Element {
    let debut = ancre().debut_du_mois();
    let fin = ancre().fin_du_mois();
    let premier = debut.debut_semaine_iso();
    let auj = aujourdhui();
    let semaines = (fin.debut_semaine_iso().plus(7).ecart(premier) / 7) as usize;
    let repas_du = |j: Jour| {
        let d = j.to_string();
        plans.get(j.cle_semaine()).and_then(|s| s.get("slots")).and_then(Value::as_object).map_or(0, |o| o.keys().filter(|k| k.starts_with(&d)).count())
    };
    rsx! {
        div { class: "mois defile",
            div { class: "mois-entete", for n in JOURS_COURTS { span { key: "{n}", "{n}" } } }
            div { class: "mois-grille",
                for s in 0..semaines {
                    for i in 0..7 {
                        {
                            let j = premier.plus((s * 7 + i) as i64);
                            let dans = j >= debut && j <= fin;
                            let n = repas_du(j);
                            rsx! {
                                button { key: "{j}", class: if !dans { "jour-mois hors" } else if j == auj { "jour-mois today" } else { "jour-mois" },
                                    disabled: !dans, "aria-label": "{j.civil().2} : {n} repas", onclick: move |_| vue_jour.call(j),
                                    b { "{j.civil().2}" }
                                    if dans && n > 0 { span { class: "nb", "{n}" } }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

/// Menu d'un repas (maquette 24) : actions écrites en toutes lettres.
#[component]
fn MenuRepas(menu: Signal<Option<String>>, choisir: Signal<Option<String>>, proposition: Signal<Option<Proposition>>) -> Element {
    let etat = use_context::<Etat>();
    let compte = use_compte();
    let navigateur = use_navigator();
    let mut menu = menu;
    let mut choisir = choisir;
    let mut deplacer = use_signal(|| false);
    let mut attente = use_signal(|| None::<String>);
    let Some(cle) = menu() else { return rsx! {} };
    let Some((jour, moment, _)) = lire_cle(&cle) else { return rsx! {} };
    let en_proposition = proposition.read().as_ref().is_some_and(|p| p.nouveaux.contains(&cle));
    let repas = if en_proposition {
        proposition.read().as_ref().and_then(|p| p.semaines.iter().find(|s| s.week_key == jour.cle_semaine()).and_then(|s| s.slots.get(&cle)).and_then(|r| serde_json::to_value(r).ok()))
    } else {
        repas_de(&compte, &cle)
    };
    let Some(repas) = repas else { return rsx! {} };
    let id = repas.get("recipeId").and_then(Value::as_str).unwrap_or_default().to_owned();
    let titre = etat.index.read().trouver(&id).map_or(id.clone(), |l| l.titre.clone());
    let portions = repas.get("servings").and_then(Value::as_f64).unwrap_or(2.0);
    let verrou = repas.get("locked").and_then(Value::as_bool).unwrap_or(false);
    let pays = repas.get("country").and_then(Value::as_str).unwrap_or_default().to_owned();
    let quand = format!("{} {}", JOURS_LONGS[(jour.jour_iso() - 1) as usize], nom_moment(&moment).to_lowercase());
    let fermer = move |_| { menu.set(None); deplacer.set(false); attente.set(None); };
    let autre_idee = {
        let (cle, pays, moment) = (cle.clone(), pays.clone(), moment.clone());
        move |_| {
            let (cle, pays, moment) = (cle.clone(), pays.clone(), moment.clone());
            spawn(async move {
                attente.set(Some("Recherche d’une autre idée…".into()));
                match etat.recettes_de(&pays).await {
                    Ok(recettes) => {
                        let prefs = preferences(&compte);
                        let mut existantes = plans_types(&compte.lire("plans").unwrap_or(json!({})));
                        let ancien = existantes.get(&jour.cle_semaine()).and_then(|s| s.slots.get(&cle)).map(|r| r.recipe_id.clone());
                        if let Some(s) = existantes.get_mut(&jour.cle_semaine()) { s.slots.shift_remove(&cle); }
                        let options = Options { keep_existing: true, meals: vec![moment.clone()], seed: Some(hasard_u32()), cuisine: Some(pays.clone()), country_by_date: BTreeMap::new() };
                        let semaines = generer_periode(&recettes, &[jour], &prefs, &existantes, &options);
                        let nouveau = semaines.first().and_then(|s| s.slots.get(&cle)).cloned();
                        match nouveau {
                            Some(r) if Some(&r.recipe_id) != ancien.as_ref() => {
                                ecrire_repas(&compte, &cle, Some(json!({ "recipeId": r.recipe_id, "servings": portions, "locked": false, "country": r.country })));
                                menu.set(None);
                                attente.set(None);
                            }
                            _ => attente.set(Some("Pas d’autre idée avec vos réglages pour ce repas.".into())),
                        }
                    }
                    Err(e) => attente.set(Some(format!("Recettes indisponibles : {e}"))),
                }
            });
        }
    };
    rsx! {
        div { class: "voile", onclick: fermer }
        div { class: "panneau", role: "dialog", "aria-modal": "true", "aria-label": "{titre}", tabindex: "-1", autofocus: true,
            onkeydown: move |e| if e.key() == Key::Escape { menu.set(None); deplacer.set(false); attente.set(None); },
            div { class: "poignee" }
            header { class: "panneau-haut centre", h2 { "{titre} · {quand}" } }
            if en_proposition {
                p { class: "aide", "Proposition : touchez « Garder » en bas pour l’enregistrer." }
            } else if deplacer() {
                div { class: "panneau-corps",
                    h3 { "Déplacer vers…" }
                    div { class: "actions-liste",
                        for i in 0..7 {
                            {
                                let cible_jour = jour.debut_semaine_iso().plus(i);
                                let cible = cle_creneau(cible_jour, &moment, lire_cle(&cle).map_or(0, |c| c.2));
                                let (cle, repas) = (cle.clone(), repas.clone());
                                rsx! {
                                    button { key: "{i}", class: "action", disabled: cible == cle,
                                        onclick: move |_| {
                                            let occupant = repas_de(&compte, &cible);
                                            ecrire_repas(&compte, &cible, Some(repas.clone()));
                                            ecrire_repas(&compte, &cle, occupant);
                                            menu.set(None); deplacer.set(false);
                                        },
                                        "{JOURS_LONGS[i as usize]} {cible_jour.civil().2}"
                                        if repas_de(&compte, &cible).is_some() && cible != cle { small { " · échanger" } }
                                    }
                                }
                            }
                        }
                    }
                }
            } else {
                div { class: "actions-liste",
                    button { class: "action", onclick: autre_idee, {icone("relancer")} "Autre idée" }
                    button { class: "action", onclick: move |_| deplacer.set(true), {icone("deplacer")} "Déplacer à un autre jour" }
                    div { class: "action",
                        {icone("personnes")} span { "Portions" }
                        div { class: "step",
                            button { "aria-label": "Une portion de moins", disabled: portions <= 1.0, onclick: { let cle = cle.clone(); move |_| modifier_repas(&compte, &cle, "servings", json!(portions - 1.0)) }, {icone("moins")} }
                            span { "{portions} pers." }
                            button { "aria-label": "Une portion de plus", disabled: portions >= 24.0, onclick: { let cle = cle.clone(); move |_| modifier_repas(&compte, &cle, "servings", json!(portions + 1.0)) }, {icone("plus")} }
                        }
                    }
                    button { class: "action", "aria-pressed": "{verrou}", onclick: { let cle = cle.clone(); move |_| modifier_repas(&compte, &cle, "locked", json!(!verrou)) },
                        {icone(if verrou { "cadenas_ouvert" } else { "cadenas" })}
                        if verrou { "Déverrouiller" } else { "Verrouiller (gardé quand on remplit la semaine)" }
                    }
                    button { class: "action", onclick: { let id = id.clone(); move |_| { menu.set(None); navigateur.push(Route::FicheRecette { id: id.clone() }); } }, {icone("livre")} "Ouvrir la fiche" }
                    button { class: "action", onclick: { let cle = cle.clone(); move |_| { menu.set(None); choisir.set(Some(cle.clone())); } }, {icone("loupe")} "Choisir une autre recette" }
                    button { class: "action danger", onclick: { let cle = cle.clone(); move |_| { ecrire_repas(&compte, &cle, None); menu.set(None); } }, {icone("corbeille")} "Retirer du planning" }
                }
            }
            if let Some(a) = attente.read().as_ref() { p { class: "aide", role: "status", "{a}" } }
        }
    }
}

/// Choisir une recette pour un repas (maquette 25).
#[component]
fn ChoisirRecette(choisir: Signal<Option<String>>) -> Element {
    let etat = use_context::<Etat>();
    let compte = use_compte();
    let mut choisir = choisir;
    let mut requete = use_signal(String::new);
    let cle_actuelle = choisir();
    let moment = cle_actuelle.as_deref().and_then(lire_cle).map(|(_, m, _)| m).unwrap_or_default();
    let bit = bit_moment(&moment);
    let resultats = use_memo(move || {
        let index = etat.index.read();
        let mut l: Vec<Rc<Ligne>> = chercher(index.lignes(), &requete.read(), |l| bit == 0 || l.moments & bit != 0);
        if requete.read().trim().is_empty() {
            crate::catalogue::melange_du_jour(&mut l, &crate::ecrans::explorer::aujourdhui());
        }
        l.truncate(60);
        l
    });
    let Some(cle) = cle_actuelle else { return rsx! {} };
    let foyer = preferences(&compte).household_size;
    rsx! {
        div { class: "voile", onclick: move |_| choisir.set(None) }
        div { class: "panneau haut-panneau", role: "dialog", "aria-modal": "true", "aria-label": "Choisir une recette",
            onkeydown: move |e| if e.key() == Key::Escape { choisir.set(None) },
            div { class: "poignee" }
            header { class: "panneau-haut", span {} h2 { "{nom_moment(&moment)} : choisir une recette" } button { class: "bouton-icone", "aria-label": "Fermer", onclick: move |_| choisir.set(None), {icone("fermer")} } }
            div { class: "search",
                {icone("loupe")}
                input { r#type: "search", value: "{requete}", placeholder: "Rechercher une recette", "aria-label": "Rechercher une recette", oninput: move |e| requete.set(e.value()) }
            }
            div { class: "panneau-corps liste-choix",
                for l in resultats.read().iter() {
                    {
                        let (id, pays, cle) = (l.id.clone(), l.pays.clone(), cle.clone());
                        rsx! {
                            button { key: "{l.id}", class: "meal",
                                onclick: move |_| {
                                    ecrire_repas(&compte, &cle, Some(json!({ "recipeId": id, "servings": foyer, "locked": false, "country": pays })));
                                    choisir.set(None);
                                },
                                if let Some(src) = l.image(160) { img { class: "th", src: "{src}", alt: "" } } else { span { class: "th" } }
                                div { class: "tx", b { "{l.titre}" } span { "{l.minutes} min" } }
                            }
                        }
                    }
                }
            }
        }
    }
}

/// Réglages du planning (maquette 27), mémorisés : préférences du compte et cuisine de l'appareil.
#[component]
pub fn ReglagesPlanning() -> Element {
    let etat = use_context::<Etat>();
    let compte = use_compte();
    let mut reglages = use_signal(lire_reglages);
    let mut ouvert = use_signal(|| None::<&'static str>);
    let mut ingredient = use_signal(String::new);
    let prefs = preferences(&compte);
    let meta = etat.meta.read().clone();
    let nom_pays = |c: &str| meta.as_ref().map_or(c.to_owned(), |m| m.nom(c).to_owned());
    let r = reglages();
    let mettre = move |champ: &'static str, valeur: Value| compte.modifier(move |u| {
        if !u.get("preferences").is_some_and(Value::is_object) { return; }
        u["preferences"][champ] = valeur;
    });
    let temps = |m: f64| if m >= 90.0 { "Sans limite".to_owned() } else { format!("{m} min") };
    let mut sauver = move |n: ReglagesLocaux| { enregistrer_reglages(&n); reglages.set(n); };
    let choix_sheet = ouvert();
    rsx! {
        div { class: "parametres",
            Haut { titre: "Réglages du planning", retour: true }
            if compte.utilisateur.read().is_none() {
                p { class: "attente", "Connectez-vous pour régler votre planning." }
            } else {
                div { class: "defile reglages",
                    section { class: "carte-reglages",
                        h3 { "Cuisines" }
                        button { class: "ligne", onclick: move |_| ouvert.set(Some("cuisine")), span { "Cuisine" } small { {r.cuisine.as_deref().map_or("Toutes les cuisines".to_owned(), nom_pays)} } }
                        button { class: "ligne", onclick: move |_| { let mut n = reglages(); n.par_jour = if n.par_jour.is_some() { None } else { Some(BTreeMap::new()) }; sauver(n); },
                            span { "Un pays différent selon les jours" } small { if r.par_jour.is_some() { "Oui" } else { "Non" } }
                        }
                        if let Some(par_jour) = r.par_jour.clone() {
                            for (i, jour) in JOURS_LONGS.iter().enumerate() {
                                button { key: "{jour}", class: "ligne sous", onclick: move |_| ouvert.set(Some(["j1", "j2", "j3", "j4", "j5", "j6", "j7"][i])),
                                    span { "{jour}" } small { {par_jour.get(&((i + 1) as u8)).map_or("Comme la période".to_owned(), |c| nom_pays(c))} }
                                }
                            }
                        }
                    }
                    section { class: "carte-reglages",
                        h3 { "Foyer" }
                        button { class: "ligne", onclick: move |_| ouvert.set(Some("foyer")), {icone("personnes")} span { "Personnes" } small { "{prefs.household_size}" } }
                        button { class: "ligne", onclick: move |_| ouvert.set(Some("temps")), {icone("horloge")} span { "Temps maximum" } small { "{temps(prefs.max_minutes)}" } }
                        button { class: "ligne", onclick: move |_| ouvert.set(Some("regime")), span { "Régime" } small { "{prefs.diet}" } }
                        button { class: "ligne", onclick: move |_| ouvert.set(Some("budget")), span { "Budget" } small { "{prefs.budget}" } }
                        button { class: "ligne", onclick: move |_| ouvert.set(Some("variete")), span { "Variété" } small { "{prefs.variety}" } }
                    }
                    section { class: "carte-reglages",
                        h3 { "Chaque jour" }
                        button { class: "ligne", onclick: move |_| ouvert.set(Some("gouters")), {icone("gouter")} span { "Goûters" } small { "{borner_extras(prefs.snacks_per_day)}" } }
                        button { class: "ligne", onclick: move |_| ouvert.set(Some("desserts")), {icone("dessert")} span { "Desserts" } small { "{borner_extras(prefs.desserts_per_day)}" } }
                    }
                    section { class: "carte-reglages",
                        h3 { "Sécurité alimentaire" }
                        button { class: "ligne", onclick: move |_| ouvert.set(Some("allergenes")), {icone("bouclier")} span { "Allergènes à éviter" }
                            small { if prefs.excluded_allergens.is_empty() { "Aucun" } else { "{prefs.excluded_allergens.join(\", \")}" } }
                        }
                        div { class: "ligne colonne",
                            span { "Ingrédients à éviter" }
                            div { class: "choix",
                                for ing in prefs.excluded_ingredients.iter().cloned() {
                                    button { key: "{ing}", class: "chip on", "aria-label": "Retirer {ing}",
                                        onclick: { let ing = ing.clone(); let liste = prefs.excluded_ingredients.clone(); move |_| { let l: Vec<String> = liste.iter().filter(|x| **x != ing).cloned().collect(); mettre("excludedIngredients", json!(l)); } },
                                        "{ing}" {icone("fermer")}
                                    }
                                }
                            }
                            form { class: "ajout-ingredient",
                                onsubmit: { let liste = prefs.excluded_ingredients.clone(); move |e: FormEvent| { e.prevent_default(); let t = ingredient().trim().to_owned(); if !t.is_empty() && liste.len() < 100 && !liste.contains(&t) { let mut l = liste.clone(); l.push(t.chars().take(120).collect()); mettre("excludedIngredients", json!(l)); } ingredient.set(String::new()); } },
                                input { value: "{ingredient}", placeholder: "Par exemple : coriandre", "aria-label": "Ingrédient à éviter", maxlength: "120", oninput: move |e| ingredient.set(e.value()) }
                                button { class: "btn g", r#type: "submit", "Ajouter" }
                            }
                        }
                    }
                }
            }
            if let Some(quoi) = choix_sheet {
                {
                    let (titre, options, actuel): (&str, Vec<(String, String)>, Vec<String>) = match quoi {
                        "foyer" => ("Personnes", (1..=8).map(|n| (n.to_string(), n.to_string())).collect(), vec![prefs.household_size.to_string()]),
                        "temps" => ("Temps maximum", [20, 30, 45, 60, 90].iter().map(|m| (m.to_string(), temps(f64::from(*m)))).collect(), vec![prefs.max_minutes.to_string()]),
                        "regime" => ("Régime", ["Tous", "Végétarien", "Végétalien", "Pescétarien"].iter().map(|d| ((*d).to_owned(), (*d).to_owned())).collect(), vec![prefs.diet.clone()]),
                        "budget" => ("Budget", ["Tous", "Petit", "Moyen", "Généreux"].iter().map(|d| ((*d).to_owned(), (*d).to_owned())).collect(), vec![prefs.budget.clone()]),
                        "variete" => ("Variété", ["Douce", "Équilibrée", "Maximale"].iter().map(|d| ((*d).to_owned(), (*d).to_owned())).collect(), vec![prefs.variety.clone()]),
                        "gouters" => ("Goûters par jour", (0..=3).map(|n| (n.to_string(), n.to_string())).collect(), vec![borner_extras(prefs.snacks_per_day).to_string()]),
                        "desserts" => ("Desserts par jour", (0..=3).map(|n| (n.to_string(), n.to_string())).collect(), vec![borner_extras(prefs.desserts_per_day).to_string()]),
                        "allergenes" => ("Allergènes à éviter", ALLERGENES.iter().map(|a| ((*a).to_owned(), (*a).to_owned())).collect(), prefs.excluded_allergens.clone()),
                        _ => {
                            let mut o = vec![(String::new(), if quoi == "cuisine" { "Toutes les cuisines".to_owned() } else { "Comme la période".to_owned() })];
                            if let Some(m) = meta.as_ref() { o.extend(m.ordre.iter().map(|c| (c.clone(), m.nom(c).to_owned()))); }
                            let actuel = if quoi == "cuisine" { r.cuisine.clone().unwrap_or_default() } else { r.par_jour.as_ref().and_then(|p| p.get(&quoi[1..].parse::<u8>().unwrap_or(0)).cloned()).unwrap_or_default() };
                            ("Cuisine", o, vec![actuel])
                        }
                    };
                    let multiple = quoi == "allergenes";
                    let liste_allergenes = prefs.excluded_allergens.clone();
                    rsx! {
                        div { class: "voile", onclick: move |_| ouvert.set(None) }
                        div { class: "panneau", role: "dialog", "aria-modal": "true", "aria-label": "{titre}", tabindex: "-1", autofocus: true,
                            onkeydown: move |e| if e.key() == Key::Escape { ouvert.set(None) },
                            div { class: "poignee" }
                            header { class: "panneau-haut", span {} h2 { "{titre}" } button { class: "bouton-icone", "aria-label": "Fermer", onclick: move |_| ouvert.set(None), {icone("fermer")} } }
                            div { class: "panneau-corps actions-liste",
                                for (valeur, nom) in options {
                                    {
                                        let choisi = actuel.contains(&valeur);
                                        let liste_allergenes = liste_allergenes.clone();
                                        rsx! {
                                            button { key: "{valeur}", class: if choisi { "action choisi" } else { "action" }, role: if multiple { "checkbox" } else { "radio" }, "aria-checked": "{choisi}",
                                                onclick: move |_| {
                                                    match quoi {
                                                        "foyer" => mettre("householdSize", json!(valeur.parse::<u32>().unwrap_or(2))),
                                                        "temps" => mettre("maxMinutes", json!(valeur.parse::<u32>().unwrap_or(45))),
                                                        "regime" => mettre("diet", json!(valeur)),
                                                        "budget" => mettre("budget", json!(valeur)),
                                                        "variete" => mettre("variety", json!(valeur)),
                                                        "gouters" => mettre("snacksPerDay", json!(valeur.parse::<u32>().unwrap_or(1))),
                                                        "desserts" => mettre("dessertsPerDay", json!(valeur.parse::<u32>().unwrap_or(1))),
                                                        "allergenes" => {
                                                            let mut l = liste_allergenes.clone();
                                                            if let Some(i) = l.iter().position(|x| *x == valeur) { l.remove(i); } else { l.push(valeur.clone()); }
                                                            mettre("excludedAllergens", json!(l));
                                                            return;
                                                        }
                                                        "cuisine" => { let mut n = reglages(); n.cuisine = (!valeur.is_empty()).then(|| valeur.clone()); sauver(n); }
                                                        j => {
                                                            let mut n = reglages();
                                                            let jour = j[1..].parse::<u8>().unwrap_or(1);
                                                            let carte = n.par_jour.get_or_insert_with(BTreeMap::new);
                                                            if valeur.is_empty() { carte.remove(&jour); } else { carte.insert(jour, valeur.clone()); }
                                                            sauver(n);
                                                        }
                                                    }
                                                    ouvert.set(None);
                                                },
                                                span { "{nom}" }
                                                if choisi { {icone("coche")} }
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
    }
}

pub const ALLERGENES: [&str; 12] = ["Gluten", "Lait", "Œuf", "Poisson", "Soja", "Moutarde", "Sésame", "Fruits à coque", "Céleri", "Crustacés", "Arachides", "Mollusques"];
