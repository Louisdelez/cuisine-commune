//! Synchronisation hors ligne, comme `src/lib/accountApi.ts` : le journal (clé
//! `cuisine.sync.outbox.v1:<id>`) garde des changements par ressource, rejoués sur
//! l’instantané du serveur. Mêmes formes JSON, pour relire les journaux existants.
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::collections::HashSet;

/// Champs du compte qui se synchronisent (`syncedFields`).
pub const CHAMPS_SYNCHRONISES: [&str; 8] = [
    "activeCountry", "preferences", "mealCountsByCountry", "favorites",
    "plans", "recentlyViewed", "shoppingChecks", "recipeNotes",
];

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum Changement {
    /// Une valeur remplacée, ajoutée (`afterPresent`) ou supprimée.
    #[serde(rename_all = "camelCase")]
    Value { path: Vec<String>, before_present: bool, before: Value, after_present: bool, after: Value },
    /// Une liste traitée comme un ensemble : éléments ajoutés et retirés.
    Set { path: Vec<String>, add: Vec<String>, remove: Vec<String> },
}

impl Changement {
    pub fn chemin(&self) -> &[String] {
        match self {
            Changement::Value { path, .. } | Changement::Set { path, .. } => path,
        }
    }
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Delta {
    pub changes: Vec<Changement>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Entree {
    pub mutation_id: String,
    pub created_at: String,
    pub delta: Delta,
}

/// Écriture JSON identique à `JSON.stringify` pour comparer deux valeurs dans l’ordre.
fn meme_valeur(a: &Value, b: &Value) -> bool {
    a.to_string() == b.to_string()
}

fn est_uuid_v4(texte: &str) -> bool {
    let o = texte.as_bytes();
    o.len() == 36
        && o.iter().enumerate().all(|(i, c)| match i {
            8 | 13 | 18 | 23 => *c == b'-',
            14 => *c == b'4',
            19 => matches!(c, b'8' | b'9' | b'a' | b'b'),
            _ => c.is_ascii_digit() || (b'a'..=b'f').contains(c),
        })
}

fn chemin_valide(chemin: &Value) -> Option<Vec<String>> {
    let parties = chemin.as_array()?;
    if parties.is_empty() || parties.len() > 4 {
        return None;
    }
    let parties: Vec<String> = parties.iter().map(|p| p.as_str().map(str::to_owned)).collect::<Option<_>>()?;
    let correctes = parties.iter().all(|p| !p.is_empty() && p.encode_utf16().count() <= 300 && !matches!(p.as_str(), "__proto__" | "prototype" | "constructor"));
    (correctes && CHAMPS_SYNCHRONISES.contains(&parties[0].as_str())).then_some(parties)
}

fn chaines(v: Option<&Value>) -> Vec<String> {
    v.and_then(Value::as_array).map(|a| a.iter().filter_map(|x| x.as_str().map(str::to_owned)).collect()).unwrap_or_default()
}

fn sans_doublons(liste: Vec<String>) -> Vec<String> {
    let mut vus = HashSet::new();
    liste.into_iter().filter(|x| vus.insert(x.clone())).collect()
}

/// `readOutbox` : relit un journal enregistré, en écartant tout ce qui est mal formé.
pub fn lire_journal(brut: &Value) -> Vec<Entree> {
    let Some(entrees) = brut.as_array() else { return Vec::new() };
    let mut resultat = Vec::new();
    for e in entrees {
        let (Some(id), Some(date), Some(liste)) = (
            e.get("mutationId").and_then(Value::as_str),
            e.get("createdAt").and_then(Value::as_str),
            e.get("delta").and_then(|d| d.get("changes")).and_then(Value::as_array),
        ) else { continue };
        if !est_uuid_v4(id) {
            continue;
        }
        let mut changes = Vec::new();
        for c in liste {
            let Some(path) = c.get("path").and_then(chemin_valide) else { continue };
            match c.get("kind").and_then(Value::as_str) {
                Some("value") => {
                    if let (Some(bp), Some(ap), Some(b), Some(a)) = (
                        c.get("beforePresent").and_then(Value::as_bool),
                        c.get("afterPresent").and_then(Value::as_bool),
                        c.get("before"),
                        c.get("after"),
                    ) {
                        changes.push(Changement::Value { path, before_present: bp, before: b.clone(), after_present: ap, after: a.clone() });
                    }
                }
                Some("set") => {
                    let (Some(add), Some(remove)) = (c.get("add").and_then(Value::as_array), c.get("remove").and_then(Value::as_array)) else { continue };
                    let correct = |x: &Value| x.as_str().is_some_and(|s| s.encode_utf16().count() <= 300);
                    if add.iter().chain(remove).all(correct) {
                        let texte = |l: &Vec<Value>| sans_doublons(l.iter().map(|x| x.as_str().unwrap().to_owned()).collect());
                        changes.push(Changement::Set { path, add: texte(add), remove: texte(remove) });
                    }
                }
                _ => {}
            }
        }
        if !changes.is_empty() {
            resultat.push(Entree { mutation_id: id.to_owned(), created_at: date.to_owned(), delta: Delta { changes } });
        }
    }
    resultat
}

fn valeur(changes: &mut Vec<Changement>, chemin: &[&str], avant: Option<&Value>, apres: Option<&Value>) {
    let (bp, ap) = (avant.is_some(), apres.is_some());
    let (b, a) = (avant.cloned().unwrap_or(Value::Null), apres.cloned().unwrap_or(Value::Null));
    if bp == ap && meme_valeur(&b, &a) {
        return;
    }
    changes.push(Changement::Value { path: chemin.iter().map(|s| (*s).to_owned()).collect(), before_present: bp, before: b, after_present: ap, after: a });
}

/// `appendValueChange` avec « présent » toujours vrai et une valeur absente lue comme `null`.
fn valeur_presente(changes: &mut Vec<Changement>, chemin: &[&str], avant: Option<&Value>, apres: Option<&Value>) {
    valeur(changes, chemin, Some(avant.unwrap_or(&Value::Null)), Some(apres.unwrap_or(&Value::Null)));
}

fn ensemble(changes: &mut Vec<Changement>, chemin: &[&str], avant: Option<&Value>, apres: Option<&Value>) {
    let (precedent, suivant) = (chaines(avant), chaines(apres));
    let (a_set, s_set): (HashSet<&String>, HashSet<&String>) = (precedent.iter().collect(), suivant.iter().collect());
    let add: Vec<String> = suivant.iter().filter(|x| !a_set.contains(x)).cloned().collect();
    let remove: Vec<String> = precedent.iter().filter(|x| !s_set.contains(x)).cloned().collect();
    if !add.is_empty() || !remove.is_empty() {
        changes.push(Changement::Set { path: chemin.iter().map(|s| (*s).to_owned()).collect(), add, remove });
    }
}

fn objet<'a>(v: &'a Value, cle: &str) -> Option<&'a Map<String, Value>> {
    v.get(cle).and_then(Value::as_object)
}

/// Clés de deux objets : d’abord celles d’avant, puis les nouvelles (`new Set([...a, ...b])`).
fn union<'a>(a: Option<&'a Map<String, Value>>, b: Option<&'a Map<String, Value>>) -> Vec<&'a String> {
    let mut vus = HashSet::new();
    a.into_iter().flat_map(|m| m.keys()).chain(b.into_iter().flat_map(|m| m.keys())).filter(|k| vus.insert(*k)).collect()
}

/// `makeDelta` : ce qui a changé entre deux états du compte, ressource par ressource.
pub fn calculer_delta(avant: &Value, apres: &Value) -> Delta {
    let mut c = Vec::new();
    valeur_presente(&mut c, &["activeCountry"], avant.get("activeCountry"), apres.get("activeCountry"));
    let (pa, pb) = (avant.get("preferences"), apres.get("preferences"));
    for cle in objet(apres, "preferences").into_iter().flat_map(|m| m.keys()) {
        let (x, y) = (pa.and_then(|p| p.get(cle)), pb.and_then(|p| p.get(cle)));
        if cle == "excludedAllergens" || cle == "excludedIngredients" {
            ensemble(&mut c, &["preferences", cle], x, y);
        } else {
            valeur_presente(&mut c, &["preferences", cle], x, y);
        }
    }
    for pays in objet(apres, "mealCountsByCountry").into_iter().flat_map(|m| m.keys()) {
        for cle in ["snacksPerDay", "dessertsPerDay"] {
            let lire = |u: &Value| u.get("mealCountsByCountry").and_then(|m| m.get(pays)).and_then(|p| p.get(cle)).cloned();
            valeur_presente(&mut c, &["mealCountsByCountry", pays, cle], lire(avant).as_ref(), lire(apres).as_ref());
        }
    }
    ensemble(&mut c, &["favorites"], avant.get("favorites"), apres.get("favorites"));
    ensemble(&mut c, &["recentlyViewed"], avant.get("recentlyViewed"), apres.get("recentlyViewed"));

    let (plans_a, plans_b) = (objet(avant, "plans"), objet(apres, "plans"));
    for semaine in union(plans_a, plans_b) {
        let (prec, suiv) = (plans_a.and_then(|m| m.get(semaine)), plans_b.and_then(|m| m.get(semaine)));
        let (Some(prec), Some(suiv)) = (prec, suiv) else {
            valeur(&mut c, &["plans", semaine], prec, suiv);
            continue;
        };
        valeur(&mut c, &["plans", semaine, "generatedAt"], prec.get("generatedAt"), suiv.get("generatedAt"));
        let (ca, cb) = (objet(prec, "slots"), objet(suiv, "slots"));
        for creneau in union(ca, cb) {
            valeur(&mut c, &["plans", semaine, "slots", creneau], ca.and_then(|m| m.get(creneau)), cb.and_then(|m| m.get(creneau)));
        }
    }
    let (ca, cb) = (objet(avant, "shoppingChecks"), objet(apres, "shoppingChecks"));
    for periode in union(ca, cb) {
        ensemble(&mut c, &["shoppingChecks", periode], ca.and_then(|m| m.get(periode)), cb.and_then(|m| m.get(periode)));
    }
    let (na, nb) = (objet(avant, "recipeNotes"), objet(apres, "recipeNotes"));
    for recette in union(na, nb) {
        valeur(&mut c, &["recipeNotes", recette], na.and_then(|m| m.get(recette)), nb.and_then(|m| m.get(recette)));
    }
    Delta { changes: c }
}

fn lire_chemin<'a>(racine: &'a Value, chemin: &[String]) -> Option<&'a Value> {
    chemin.iter().try_fold(racine, |v, p| v.as_object()?.get(p))
}

fn ecrire_chemin(racine: &mut Value, chemin: &[String], present: bool, v: &Value) {
    let mut courant = racine;
    for p in &chemin[..chemin.len() - 1] {
        let objet = courant.as_object_mut().expect("racine objet");
        if !objet.get(p).is_some_and(Value::is_object) {
            objet.insert(p.clone(), Value::Object(Map::new()));
        }
        courant = objet.get_mut(p).unwrap();
    }
    let objet = courant.as_object_mut().expect("parent objet");
    let cle = &chemin[chemin.len() - 1];
    if present {
        objet.insert(cle.clone(), v.clone());
    } else {
        objet.shift_remove(cle);
    }
}

/// `applyDelta` : rejoue un changement local sur l’instantané du serveur. Deux ressources
/// différentes se fusionnent ; sur la même valeur, l’action locale (plus récente) l’emporte.
pub fn appliquer_delta(base: &Value, delta: &Delta) -> Value {
    let mut fusion = base.clone();
    for change in &delta.changes {
        match change {
            Changement::Value { path, after_present, after, .. } => ecrire_chemin(&mut fusion, path, *after_present, after),
            Changement::Set { path, add, remove } => {
                let distant = chaines(lire_chemin(&fusion, path));
                let retires: HashSet<&String> = remove.iter().collect();
                let gardes = distant.into_iter().filter(|x| !retires.contains(x));
                let candidats: Vec<String> = if path[0] == "recentlyViewed" {
                    add.iter().cloned().chain(gardes).collect()
                } else {
                    gardes.chain(add.iter().cloned()).collect()
                };
                ecrire_chemin(&mut fusion, path, true, &Value::from(sans_doublons(candidats)));
            }
        }
    }
    for cle in ["id", "name", "email", "createdAt"] {
        if let Some(v) = base.get(cle) {
            fusion.as_object_mut().unwrap().insert(cle.to_owned(), v.clone());
        }
    }
    fusion
}

/// Comme `appliquer_delta`, avec la règle de la bascule (étape 6) : quand le changement est plus
/// ancien que la dernière modification connue du serveur (`anterieur`), une valeur que le serveur
/// a changée depuis (elle ne vaut plus `before`) n’est pas écrasée. Les ensembles se fusionnent
/// toujours (un ajout ou un retrait ne perd rien).
pub fn appliquer_delta_prudent(base: &Value, delta: &Delta, anterieur: bool) -> Value {
    if !anterieur {
        return appliquer_delta(base, delta);
    }
    let gardes: Vec<Changement> = delta
        .changes
        .iter()
        .filter(|c| match c {
            Changement::Value { path, before_present, before, .. } => {
                let distant = lire_chemin(base, path);
                distant.is_some() == *before_present && distant.is_none_or(|v| meme_valeur(v, before))
            }
            Changement::Set { .. } => true,
        })
        .cloned()
        .collect();
    appliquer_delta(base, &Delta { changes: gardes })
}

/// `compactOutbox` : fusionne les entrées en attente en une seule (nouvel identifiant fourni
/// par `nouvel_id`), sauf l’entrée en cours d’envoi qui reste telle quelle en tête.
pub fn compacter(entrees: &[Entree], protegee: Option<&str>, nouvel_id: impl FnOnce() -> String) -> Vec<Entree> {
    let protegee = protegee.and_then(|id| entrees.iter().find(|e| e.mutation_id == id));
    let compactables: Vec<&Entree> = entrees.iter().filter(|e| !protegee.is_some_and(|p| std::ptr::eq(*e, p))).collect();
    let avec_protegee = |reste: Vec<Entree>| protegee.cloned().into_iter().chain(reste).collect::<Vec<_>>();
    if compactables.len() <= 1 {
        return avec_protegee(compactables.into_iter().cloned().collect());
    }
    let mut fusion: indexmap::IndexMap<(bool, Vec<String>), Changement> = indexmap::IndexMap::new();
    for entree in &compactables {
        for change in &entree.delta.changes {
            let cle = (matches!(change, Changement::Set { .. }), change.chemin().to_vec());
            match (fusion.get_mut(&cle), change) {
                (None, _) => {
                    fusion.insert(cle, change.clone());
                }
                (Some(Changement::Value { after_present, after, .. }), Changement::Value { after_present: ap, after: a, .. }) => {
                    *after_present = *ap;
                    *after = a.clone();
                }
                (Some(Changement::Set { add, remove, .. }), Changement::Set { add: plus, remove: moins, .. }) => {
                    for v in plus {
                        remove.retain(|x| x != v);
                        if !add.contains(v) {
                            add.push(v.clone());
                        }
                    }
                    for v in moins {
                        add.retain(|x| x != v);
                        if !remove.contains(v) {
                            remove.push(v.clone());
                        }
                    }
                }
                _ => {}
            }
        }
    }
    let changes: Vec<Changement> = fusion.into_values().filter(|c| match c {
        Changement::Set { add, remove, .. } => !add.is_empty() || !remove.is_empty(),
        Changement::Value { before_present, before, after_present, after, .. } => before_present != after_present || !meme_valeur(before, after),
    }).collect();
    if changes.is_empty() {
        return avec_protegee(Vec::new());
    }
    let recente = compactables.last().unwrap();
    avec_protegee(vec![Entree { mutation_id: nouvel_id(), created_at: recente.created_at.clone(), delta: Delta { changes } }])
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn un_vieux_changement_n_ecrase_pas_une_valeur_modifiee_depuis() {
        let avant = json!({"id": "u", "activeCountry": "JP", "favorites": ["a"], "recipeNotes": {"r": "ancienne"}});
        let apres = json!({"id": "u", "activeCountry": "IT", "favorites": ["a", "b"], "recipeNotes": {"r": "locale"}});
        let delta = calculer_delta(&avant, &apres);
        // Le serveur a changé la note et le pays entre-temps.
        let serveur = json!({"id": "u", "activeCountry": "KR", "favorites": ["a", "c"], "recipeNotes": {"r": "plus récente"}});
        let prudent = appliquer_delta_prudent(&serveur, &delta, true);
        assert_eq!(prudent["activeCountry"], "KR");
        assert_eq!(prudent["recipeNotes"]["r"], "plus récente");
        assert_eq!(prudent["favorites"], json!(["a", "c", "b"]));
        // Changement plus récent que le serveur : il l’emporte, comme aujourd’hui.
        let recent = appliquer_delta_prudent(&serveur, &delta, false);
        assert_eq!(recent["activeCountry"], "IT");
        assert_eq!(recent["recipeNotes"]["r"], "locale");
        // Valeur inchangée côté serveur : le vieux changement s’applique.
        let inchange = json!({"id": "u", "activeCountry": "JP", "favorites": ["a"], "recipeNotes": {"r": "ancienne"}});
        assert_eq!(appliquer_delta_prudent(&inchange, &delta, true)["activeCountry"], "IT");
    }
}
