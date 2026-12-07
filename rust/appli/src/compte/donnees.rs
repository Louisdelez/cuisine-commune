//! Logique pure du compte, sans navigateur (testée par `cargo test -p cuisine-appli`).
//!
//! Portage à l’identique des validations et normalisations de l’application actuelle :
//! `validRemoteUser`, `getContext`, `readPendingLogout`, `readPendingDelete`,
//! `deletedLegacyEmails`, `purgeLegacyEmail` (`src/lib/accountApi.ts`), `getGuest`
//! (`src/lib/guest.ts`), `toPublicUser` et `isStoredUser` (`src/lib/auth.ts`), ainsi que les
//! normalisations qu’elles appellent (`userPreferences.ts`, `countryStorage.ts`, `recipeNotes.ts`).
use serde_json::{json, Map, Number, Value};

/// `countryCodes` de l’ancien `src/data/countries.ts` (retiré), dans le même ordre.
pub const PAYS: [&str; 29] = [
    "JP", "TH", "CN", "KR", "DZ", "IT", "IN", "BR", "RU", "IL", "FR", "CH", "DE", "GR", "PT", "SE", "NO", "BE", "ES",
    "UA", "GB", "MA", "US", "CA", "AU", "VN", "MX", "BO", "NP",
];

/// Espaces retirés par `String.prototype.trim` et reconnus par `\s`.
pub fn espace_js(c: char) -> bool {
    matches!(
        c,
        '\u{9}' | '\u{a}' | '\u{b}' | '\u{c}' | '\u{d}' | ' ' | '\u{a0}' | '\u{1680}'
            | '\u{2000}'..='\u{200a}' | '\u{2028}' | '\u{2029}' | '\u{202f}' | '\u{205f}'
            | '\u{3000}' | '\u{feff}'
    )
}

/// `String.prototype.trim`.
pub fn rogner(s: &str) -> &str {
    s.trim_matches(espace_js)
}

/// `string.length` (unités UTF-16).
pub fn longueur_js(s: &str) -> usize {
    s.encode_utf16().count()
}

/// `string.slice(0, n)` en unités UTF-16 (sans couper un caractère en deux).
fn tronquer_js(s: &str, n: usize) -> String {
    let mut total = 0;
    let mut fin = 0;
    for (i, c) in s.char_indices() {
        total += c.len_utf16();
        if total > n {
            break;
        }
        fin = i + c.len_utf8();
    }
    s[..fin].to_owned()
}

pub fn est_pays(v: Option<&Value>) -> bool {
    v.and_then(Value::as_str).is_some_and(|p| PAYS.contains(&p))
}

/// Préfixe `^(JP|TH|…):` des anciennes clés par pays.
fn prefixe_pays(cle: &str) -> Option<&'static str> {
    PAYS.iter().find(|p| cle.len() > 2 && cle.starts_with(**p) && cle.as_bytes()[2] == b':').copied()
}

fn sans_prefixe(cle: &str) -> &str {
    if prefixe_pays(cle).is_some() { &cle[3..] } else { cle }
}

/// `Boolean(valeur)`.
fn vrai(v: Option<&Value>) -> bool {
    match v {
        None | Some(Value::Null) => false,
        Some(Value::Bool(b)) => *b,
        Some(Value::Number(n)) => n.as_f64().is_some_and(|f| f != 0.0 && !f.is_nan()),
        Some(Value::String(s)) => !s.is_empty(),
        Some(_) => true,
    }
}

/// Un nombre JSON comme l’écrit `JSON.stringify` (2 et non 2.0).
pub fn nombre(f: f64) -> Value {
    if f.fract() == 0.0 && f.abs() < 9_007_199_254_740_992.0 {
        json!(f as i64)
    } else {
        Number::from_f64(f).map_or(Value::Null, Value::Number)
    }
}

/// `typeof v === 'object' && v !== null` : les clés d’un objet ou les indices d’un tableau.
fn entrees(v: Option<&Value>) -> Option<Vec<(String, &Value)>> {
    match v? {
        Value::Object(o) => Some(o.iter().map(|(k, v)| (k.clone(), v)).collect()),
        Value::Array(a) => Some(a.iter().enumerate().map(|(i, v)| (i.to_string(), v)).collect()),
        _ => None,
    }
}

fn enregistrement(v: Option<&Value>) -> Option<&Map<String, Value>> {
    v.and_then(Value::as_object)
}

fn chaine_non_vide(v: Option<&Value>) -> Option<&str> {
    v.and_then(Value::as_str).filter(|s| !s.is_empty())
}

/// `clampExtraMealCount`.
fn borner_extras(f: f64) -> Value {
    nombre(cuisine_coeur::planning::borner_extras(f) as f64)
}

/// `normalizeProfileStringArray`.
pub fn liste_profil(v: Option<&Value>) -> Vec<String> {
    let Some(Value::Array(a)) = v else { return Vec::new() };
    let mut vus = std::collections::HashSet::new();
    a.iter()
        .filter_map(Value::as_str)
        .map(rogner)
        .filter(|s| !s.is_empty() && longueur_js(s) <= 300)
        .filter(|s| vus.insert(s.to_string()))
        .map(str::to_owned)
        .take(8_000)
        .collect()
}

fn exclusions(v: Option<&Value>) -> Value {
    Value::from(liste_profil(v).into_iter().filter(|s| longueur_js(s) <= 120).take(100).collect::<Vec<_>>())
}

/// `normalizeUserPreferences`.
pub fn preferences(v: Option<&Value>) -> Value {
    let vide = Map::new();
    let c = enregistrement(v).unwrap_or(&vide);
    let nb = |cle: &str| c.get(cle).and_then(Value::as_f64);
    let texte = |cle: &str, permis: &[&str], defaut: &str| {
        Value::from(c.get(cle).and_then(Value::as_str).filter(|s| permis.contains(s)).unwrap_or(defaut))
    };
    let foyer = nb("householdSize").filter(|f| f.fract() == 0.0 && (1.0..=8.0).contains(f)).unwrap_or(2.0);
    let duree = nb("maxMinutes").filter(|f| [20.0, 30.0, 45.0, 60.0, 90.0].contains(f)).unwrap_or(45.0);
    json!({
        "householdSize": nombre(foyer),
        "snacksPerDay": nb("snacksPerDay").map_or(json!(1), borner_extras),
        "dessertsPerDay": nb("dessertsPerDay").map_or(json!(1), borner_extras),
        "maxMinutes": nombre(duree),
        "budget": texte("budget", &["Tous", "Petit", "Moyen", "Généreux"], "Tous"),
        "diet": texte("diet", &["Tous", "Végétarien", "Végétalien", "Pescétarien"], "Tous"),
        "excludedAllergens": exclusions(c.get("excludedAllergens")),
        "excludedIngredients": exclusions(c.get("excludedIngredients")),
        "variety": texte("variety", &["Douce", "Équilibrée", "Maximale"], "Équilibrée"),
    })
}

/// `normalizeFlexibleMealCounts` : (goûters, desserts).
fn quantites(v: Option<&Value>, repli: (Value, Value)) -> (Value, Value) {
    let lire = |cle: &str| match v {
        Some(Value::Object(o)) => o.get(cle).and_then(Value::as_f64),
        _ => None,
    };
    let borne = |x: Option<f64>, r: Value| match x {
        Some(f) => borner_extras(f),
        None => borner_extras(r.as_f64().unwrap_or(0.0)),
    };
    (borne(lire("snacksPerDay"), repli.0), borne(lire("dessertsPerDay"), repli.1))
}

/// `normalizeMealCountsByCountry(counts, legacyPreferences)`.
pub fn quantites_par_pays(v: Option<&Value>, anciennes_preferences: Option<&Value>) -> Value {
    let repli = quantites(anciennes_preferences, (json!(1), json!(1)));
    let stockees = match v {
        Some(Value::Object(o)) => Some(o),
        _ => None,
    };
    let mut sortie = Map::new();
    for pays in PAYS {
        let (g, d) = quantites(stockees.and_then(|o| o.get(pays)), repli.clone());
        sortie.insert(pays.to_owned(), json!({ "snacksPerDay": g, "dessertsPerDay": d }));
    }
    Value::Object(sortie)
}

/// `normalizePlans`.
pub fn plans(v: Option<&Value>) -> Value {
    let mut normalises: Map<String, Value> = Map::new();
    let Some(liste) = entrees(v) else { return Value::Object(normalises) };
    for (cle_stockee, brut) in liste {
        let Some(creneaux_bruts) = brut.as_object().and_then(|o| entrees(o.get("slots"))) else {
            // `rawPlan.slots` absent, nul ou non objet (un tableau de plans n’a pas de `slots`).
            continue;
        };
        let pays_cle = prefixe_pays(&cle_stockee);
        let pays_ancien: String = pays_cle
            .map(str::to_owned)
            .or_else(|| brut.get("country").filter(|c| est_pays(Some(c))).and_then(Value::as_str).map(str::to_owned))
            .unwrap_or_else(|| "JP".into());
        let semaine = match chaine_non_vide(brut.get("weekKey")) {
            Some(s) => sans_prefixe(s).to_owned(),
            None => sans_prefixe(&cle_stockee).to_owned(),
        };
        if semaine.is_empty() {
            continue;
        }
        let actuel = normalises.get(&semaine).cloned();
        let mut creneaux: Map<String, Value> =
            actuel.as_ref().and_then(|a| a.get("slots")).and_then(Value::as_object).cloned().unwrap_or_default();
        let plan_ancien = pays_cle.is_some() || est_pays(brut.get("country"));
        for (cle_creneau, repas) in creneaux_bruts {
            if !repas.is_object() && !repas.is_array() {
                continue;
            }
            let Some(recette) = chaine_non_vide(repas.get("recipeId")) else { continue };
            let pays = if plan_ancien {
                pays_ancien.clone()
            } else if est_pays(repas.get("country")) {
                repas["country"].as_str().unwrap().to_owned()
            } else {
                pays_ancien.clone()
            };
            let portions = repas.get("servings").and_then(Value::as_f64).filter(|f| f.is_finite() && *f > 0.0).map_or(json!(2), |_| repas["servings"].clone());
            let prevu = json!({ "recipeId": recette, "servings": portions, "locked": vrai(repas.get("locked")), "country": pays });
            match creneaux.get(&cle_creneau) {
                None => {
                    creneaux.insert(cle_creneau, prevu);
                }
                Some(existant) if existant.get("recipeId") == prevu.get("recipeId") && existant.get("country") == prevu.get("country") => {}
                Some(_) => {
                    let base = format!("{cle_creneau}:imported:{pays}");
                    let mut cle = base.clone();
                    let mut suffixe = 2;
                    while creneaux.contains_key(&cle) {
                        cle = format!("{base}:{suffixe}");
                        suffixe += 1;
                    }
                    creneaux.insert(cle, prevu);
                }
            }
        }
        let premier = creneaux.values().next().and_then(|c| c.get("country")).and_then(Value::as_str).map(str::to_owned);
        let differents = creneaux.values().filter_map(|c| c.get("country").and_then(Value::as_str)).collect::<std::collections::HashSet<_>>().len();
        let pays_plan = if differents > 1 { "MIXED".to_owned() } else { premier.unwrap_or(pays_ancien) };
        let genere = match brut.get("generatedAt") {
            Some(Value::String(s)) => Some(s.clone()),
            _ => actuel.as_ref().and_then(|a| a.get("generatedAt")).and_then(Value::as_str).map(str::to_owned),
        }
        .filter(|s| !s.is_empty());
        let mut plan = Map::new();
        plan.insert("weekKey".into(), Value::from(semaine.clone()));
        plan.insert("country".into(), Value::from(pays_plan));
        plan.insert("slots".into(), Value::Object(creneaux));
        if let Some(g) = genere {
            plan.insert("generatedAt".into(), Value::from(g));
        }
        normalises.insert(semaine, Value::Object(plan));
    }
    Value::Object(normalises)
}

/// `normalizeShoppingChecks`.
pub fn courses_cochees(v: Option<&Value>) -> Value {
    let mut sortie: Map<String, Value> = Map::new();
    for (cle, ids) in entrees(v).unwrap_or_default() {
        let Some(ids) = ids.as_array() else { continue };
        let portee = sans_prefixe(&cle).to_owned();
        if portee.is_empty() {
            continue;
        }
        let mut liste: Vec<String> = sortie.get(&portee).map(|v| liste_chaines(v)).unwrap_or_default();
        for id in ids.iter().filter_map(Value::as_str) {
            if !liste.iter().any(|x| x == id) {
                liste.push(id.to_owned());
            }
        }
        sortie.insert(portee, Value::from(liste));
    }
    Value::Object(sortie)
}

fn liste_chaines(v: &Value) -> Vec<String> {
    v.as_array().map(|a| a.iter().filter_map(|x| x.as_str().map(str::to_owned)).collect()).unwrap_or_default()
}

/// `normalizeRecipeNotes`.
pub fn notes(v: Option<&Value>) -> Value {
    let mut sortie = Map::new();
    if let Some(Value::Object(o)) = v {
        for (id, note) in o {
            let id = rogner(id);
            let note = note.as_str().map(|n| tronquer_js(rogner(n), 5_000)).unwrap_or_default();
            if !id.is_empty() && !note.is_empty() {
                sortie.insert(id.to_owned(), Value::from(note));
            }
        }
    }
    Value::Object(sortie)
}

/// `validRemoteUser` : l’utilisateur du serveur, normalisé, ou `None` s’il est mal formé.
pub fn utilisateur_valide(v: Option<&Value>) -> Option<Value> {
    let c = enregistrement(v)?;
    let id = chaine_non_vide(c.get("id"))?;
    let nom = c.get("name").and_then(Value::as_str).map(rogner).filter(|s| !s.is_empty())?;
    let email = chaine_non_vide(c.get("email"))?;
    let cree = c.get("createdAt").and_then(Value::as_str)?;
    let prefs = preferences(c.get("preferences"));
    let mut u = Map::new();
    u.insert("id".into(), id.into());
    u.insert("name".into(), nom.into());
    u.insert("email".into(), rogner(email).to_lowercase().into());
    u.insert("createdAt".into(), cree.into());
    remplir_profil(&mut u, c, prefs);
    Some(Value::Object(u))
}

/// Les huit champs synchronisés normalisés, dans l’ordre de `PublicUser`.
fn remplir_profil(u: &mut Map<String, Value>, c: &Map<String, Value>, prefs: Value) {
    let pays = if est_pays(c.get("activeCountry")) { c["activeCountry"].clone() } else { json!("JP") };
    u.insert("activeCountry".into(), pays);
    let quantites = quantites_par_pays(c.get("mealCountsByCountry"), Some(&prefs));
    u.insert("preferences".into(), prefs);
    u.insert("mealCountsByCountry".into(), quantites);
    u.insert("favorites".into(), Value::from(liste_profil(c.get("favorites"))));
    u.insert("plans".into(), plans(c.get("plans")));
    u.insert("recentlyViewed".into(), Value::from(liste_profil(c.get("recentlyViewed"))));
    u.insert("shoppingChecks".into(), courses_cochees(c.get("shoppingChecks")));
    u.insert("recipeNotes".into(), notes(c.get("recipeNotes")));
}

/// Contexte du compte (`cuisine.account.context.v1`) validé comme `getContext`.
#[derive(Clone, Debug, PartialEq)]
pub struct Contexte {
    pub user_id: String,
    pub revision: u64,
    pub csrf: String,
    /// Dernier état confirmé par le serveur (forme `PublicUser`, normalisée).
    pub instantane: Value,
    /// Date de la dernière modification sur le serveur (`updatedAt`), quand on la connaît :
    /// champ ajouté au contexte, ignoré par l’application actuelle.
    pub maj: Option<String>,
}

/// `Number.isSafeInteger(v) && v >= 0`.
fn revision(v: Option<&Value>) -> Option<u64> {
    let f = v?.as_f64()?;
    (f.fract() == 0.0 && (0.0..=9_007_199_254_740_991.0).contains(&f)).then_some(f as u64)
}

fn jeton(v: Option<&Value>) -> Option<&str> {
    v.and_then(Value::as_str).filter(|s| longueur_js(s) >= 32)
}

impl Contexte {
    /// `getContext`.
    pub fn lire(v: &Value) -> Option<Contexte> {
        let instantane = utilisateur_valide(v.get("serverSnapshot"))?;
        let user_id = v.get("userId").and_then(Value::as_str)?;
        if user_id != instantane["id"].as_str()? {
            return None;
        }
        let maj = v.get("updatedAt").and_then(Value::as_str).map(str::to_owned);
        Some(Contexte { user_id: user_id.to_owned(), revision: revision(v.get("revision"))?, csrf: jeton(v.get("csrfToken"))?.to_owned(), instantane, maj })
    }

    pub fn json(&self) -> Value {
        let mut v = json!({ "userId": self.user_id, "revision": self.revision, "csrfToken": self.csrf, "serverSnapshot": self.instantane });
        if let Some(m) = &self.maj {
            v["updatedAt"] = Value::String(m.clone());
        }
        v
    }

    /// `storeResponse` (sans l’écriture) : `None` → « Réponse de compte invalide. », jeton absent
    /// ou trop court → « Session de compte invalide. ».
    pub fn depuis_reponse(reponse: &Value, jeton_repli: Option<&str>) -> Result<Contexte, &'static str> {
        let user = utilisateur_valide(reponse.get("user")).ok_or("Réponse de compte invalide.")?;
        let revision = revision(reponse.get("revision")).ok_or("Réponse de compte invalide.")?;
        let csrf = match reponse.get("csrfToken") {
            None | Some(Value::Null) => jeton_repli,
            Some(v) => v.as_str(),
        };
        let csrf = csrf.filter(|s| longueur_js(s) >= 32).ok_or("Session de compte invalide.")?;
        let maj = reponse.get("updatedAt").and_then(Value::as_str).map(str::to_owned);
        Ok(Contexte { user_id: user["id"].as_str().unwrap_or_default().to_owned(), revision, csrf: csrf.to_owned(), instantane: user, maj })
    }
}

/// `readPendingLogout` : marqueur de déconnexion en attente valide.
pub fn deconnexion_valide(v: &Value) -> bool {
    chaine_non_vide(v.get("userId")).is_some() && jeton(v.get("csrfToken")).is_some() && v.get("requestedAt").is_some_and(Value::is_string)
}

/// `UUID_PATTERN` (v4, minuscules).
pub fn est_uuid_v4(texte: &str) -> bool {
    let o = texte.as_bytes();
    o.len() == 36
        && o.iter().enumerate().all(|(i, c)| match i {
            8 | 13 | 18 | 23 => *c == b'-',
            14 => *c == b'4',
            19 => matches!(c, b'8' | b'9' | b'a' | b'b'),
            _ => c.is_ascii_digit() || (b'a'..=b'f').contains(c),
        })
}

/// Suppression du compte en attente (`PendingDelete`).
#[derive(Clone, Debug, PartialEq)]
pub struct SuppressionEnAttente {
    pub deletion_id: String,
    pub user_id: String,
    pub email: String,
    pub csrf: String,
}

/// `readPendingDelete`.
pub fn suppression_valide(v: &Value) -> Option<SuppressionEnAttente> {
    let id = v.get("deletionId").and_then(Value::as_str).filter(|s| est_uuid_v4(s))?;
    let user = chaine_non_vide(v.get("userId"))?;
    let email = v.get("email").and_then(Value::as_str).filter(|s| s.contains('@'))?;
    let csrf = jeton(v.get("csrfToken"))?;
    v.get("requestedAt").filter(|r| r.is_string())?;
    Some(SuppressionEnAttente { deletion_id: id.to_owned(), user_id: user.to_owned(), email: rogner(email).to_lowercase(), csrf: csrf.to_owned() })
}

/// `normalizedEmail` : `email.trim().toLowerCase()`.
pub fn email_normal(email: &str) -> String {
    rogner(email).to_lowercase()
}

/// `deletedLegacyEmails`.
pub fn adresses_supprimees(v: Option<&Value>) -> Vec<String> {
    let Some(Value::Array(a)) = v else { return Vec::new() };
    let mut sortie: Vec<String> = Vec::new();
    for e in a.iter().filter_map(Value::as_str).filter(|s| s.contains('@')).map(email_normal) {
        if !sortie.contains(&e) {
            sortie.push(e);
        }
    }
    let debut = sortie.len().saturating_sub(100);
    sortie.split_off(debut)
}

/// Liste bloquée après une suppression (`finalizeLocalDeletion`) : l’adresse passe en dernier.
pub fn bloquer_adresse(liste: &[String], email: &str) -> Vec<String> {
    let mut sortie: Vec<String> = liste.iter().filter(|e| *e != email).cloned().collect();
    sortie.push(email.to_owned());
    let debut = sortie.len().saturating_sub(100);
    sortie.split_off(debut)
}

/// `purgeLegacyEmail` sur la valeur de `meshi.users.v1` : (liste filtrée, identifiants retirés),
/// ou `None` si la valeur n’est pas un tableau (rien n’est alors écrit).
pub fn purger_anciens(v: &Value, email: &str) -> Option<(Value, Vec<String>)> {
    let a = v.as_array()?;
    let correspond = |e: &Value| e.get("email").and_then(Value::as_str).is_some_and(|m| email_normal(m) == email);
    let retires = a.iter().filter(|e| correspond(e)).filter_map(|e| e.get("id").and_then(Value::as_str).map(str::to_owned)).collect();
    let gardes: Vec<Value> = a.iter().filter(|e| !correspond(e)).cloned().collect();
    Some((Value::from(gardes), retires))
}

/// `isStoredUser` : ancien compte local de `meshi.users.v1`.
pub fn ancien_valide(v: &Value) -> bool {
    v.is_object() && ["id", "name", "email", "passwordHash", "passwordSalt", "createdAt"].iter().all(|c| chaine_non_vide(v.get(*c)).is_some())
}

/// `readUsers`.
pub fn anciens_comptes(v: Option<&Value>) -> Vec<Value> {
    v.and_then(Value::as_array).map(|a| a.iter().filter(|u| ancien_valide(u)).cloned().collect()).unwrap_or_default()
}

/// `toPublicUser` : le profil d’un ancien compte local, sans son empreinte de mot de passe.
pub fn ancien_public(v: &Value) -> Value {
    let mut u: Map<String, Value> = v.as_object().cloned().unwrap_or_default();
    u.shift_remove("passwordHash");
    u.shift_remove("passwordSalt");
    let prefs = preferences(u.get("preferences"));
    let source = u.clone();
    let pays = if est_pays(source.get("activeCountry")) { source["activeCountry"].clone() } else { json!("JP") };
    u.insert("activeCountry".into(), pays);
    u.insert("preferences".into(), prefs.clone());
    u.insert("favorites".into(), Value::from(liste_profil(source.get("favorites"))));
    u.insert("recentlyViewed".into(), Value::from(liste_profil(source.get("recentlyViewed"))));
    u.insert("mealCountsByCountry".into(), quantites_par_pays(source.get("mealCountsByCountry"), Some(&prefs)));
    u.insert("plans".into(), plans(source.get("plans")));
    u.insert("shoppingChecks".into(), courses_cochees(source.get("shoppingChecks")));
    u.insert("recipeNotes".into(), notes(source.get("recipeNotes")));
    Value::Object(u)
}

/// `updateUser` d’un ancien compte local : nouvelle entrée de `meshi.users.v1` (empreinte conservée).
pub fn ancien_modifie(stocke: &Value, modifie: &Value) -> Value {
    let fusion = |base: &Value, dessus: &Value| {
        let mut m = base.as_object().cloned().unwrap_or_default();
        for (k, v) in dessus.as_object().into_iter().flatten() {
            m.insert(k.clone(), v.clone());
        }
        for k in ["passwordHash", "passwordSalt"] {
            if let Some(v) = stocke.get(k) {
                m.insert(k.into(), v.clone());
            }
        }
        Value::Object(m)
    };
    let public = ancien_public(&fusion(stocke, modifie));
    fusion(stocke, &public)
}

/// Mode découverte neuf (`createGuest`).
pub fn invite_neuf(maintenant: &str) -> Value {
    let prefs = preferences(None);
    json!({
        "id": "guest", "name": "Invité", "email": "", "createdAt": maintenant, "activeCountry": "JP",
        "preferences": prefs.clone(), "mealCountsByCountry": quantites_par_pays(None, Some(&prefs)),
        "favorites": [], "plans": {}, "recentlyViewed": [], "shoppingChecks": {}, "recipeNotes": {},
    })
}

/// `getGuest` à partir du texte de `meshi.guest.v1` (absent ou illisible : mode découverte neuf).
pub fn invite(texte: Option<&str>, maintenant: &str) -> Value {
    let neuf = invite_neuf(maintenant);
    let Some(Value::Object(lu)) = texte.filter(|t| !t.is_empty()).and_then(|t| serde_json::from_str::<Value>(t).ok()) else { return neuf };
    let mut u = neuf.as_object().cloned().unwrap();
    for (k, v) in &lu {
        u.insert(k.clone(), v.clone());
    }
    let prefs = preferences(lu.get("preferences"));
    u.insert("id".into(), "guest".into());
    u.insert("name".into(), lu.get("name").and_then(Value::as_str).map(rogner).filter(|s| !s.is_empty()).map_or(neuf["name"].clone(), Value::from));
    u.insert("email".into(), lu.get("email").filter(|e| e.is_string()).cloned().unwrap_or(json!("")));
    u.insert("createdAt".into(), chaine_non_vide(lu.get("createdAt")).map_or(neuf["createdAt"].clone(), Value::from));
    u.insert("activeCountry".into(), if est_pays(lu.get("activeCountry")) { lu["activeCountry"].clone() } else { json!("JP") });
    u.insert("preferences".into(), prefs.clone());
    u.insert("favorites".into(), Value::from(liste_profil(lu.get("favorites"))));
    u.insert("recentlyViewed".into(), Value::from(liste_profil(lu.get("recentlyViewed"))));
    u.insert("mealCountsByCountry".into(), quantites_par_pays(lu.get("mealCountsByCountry"), Some(&prefs)));
    u.insert("plans".into(), plans(lu.get("plans")));
    u.insert("shoppingChecks".into(), courses_cochees(lu.get("shoppingChecks")));
    u.insert("recipeNotes".into(), notes(lu.get("recipeNotes")));
    Value::Object(u)
}

/// `updateUser` d’un compte connecté : le changement ne touche ni l’identité ni la forme.
pub fn securiser(distant: &Value, modifie: &Value) -> Value {
    let mut u: Map<String, Value> = modifie.as_object().cloned().unwrap_or_default();
    for k in ["id", "name", "email", "createdAt"] {
        u.insert(k.into(), distant.get(k).cloned().unwrap_or(Value::Null));
    }
    let brut = u.clone();
    u.insert("preferences".into(), preferences(brut.get("preferences")));
    u.insert("favorites".into(), Value::from(liste_profil(brut.get("favorites"))));
    u.insert("recentlyViewed".into(), Value::from(liste_profil(brut.get("recentlyViewed"))));
    u.insert("mealCountsByCountry".into(), quantites_par_pays(brut.get("mealCountsByCountry"), brut.get("preferences")));
    u.insert("plans".into(), plans(brut.get("plans")));
    u.insert("shoppingChecks".into(), courses_cochees(brut.get("shoppingChecks")));
    u.insert("recipeNotes".into(), notes(brut.get("recipeNotes")));
    Value::Object(u)
}

/// Contrôles de `registerUser` avant tout appel au serveur.
pub fn verifier_inscription(nom: &str, email: &str, mot_de_passe: &str) -> Result<(), &'static str> {
    if rogner(nom).is_empty() {
        return Err("Indiquez votre prénom ou un nom de profil.");
    }
    if !email_plausible(rogner(email)) {
        return Err("Cette adresse e-mail semble incomplète.");
    }
    if longueur_js(mot_de_passe) < 8 {
        return Err("Le mot de passe doit contenir au moins 8 caractères.");
    }
    Ok(())
}

/// `/^\S+@\S+\.\S+$/`.
pub fn email_plausible(email: &str) -> bool {
    if email.chars().any(espace_js) {
        return false;
    }
    let c: Vec<char> = email.chars().collect();
    let Some(arobase) = c.iter().position(|x| *x == '@').filter(|i| *i >= 1) else { return false };
    (arobase + 2..c.len().saturating_sub(1)).any(|j| c[j] == '.')
}

const ALPHABET: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/// `btoa` sur des octets.
pub fn base64(octets: &[u8]) -> String {
    let mut s = String::new();
    for bloc in octets.chunks(3) {
        let n = (bloc[0] as u32) << 16 | (*bloc.get(1).unwrap_or(&0) as u32) << 8 | *bloc.get(2).unwrap_or(&0) as u32;
        for i in 0..4 {
            if i <= bloc.len() {
                s.push(ALPHABET[(n >> (18 - 6 * i) & 63) as usize] as char);
            } else {
                s.push('=');
            }
        }
    }
    s
}

/// `atob` (espaces ignorés, remplissage facultatif) ; `None` si le texte n’est pas du base64.
pub fn depuis_base64(texte: &str) -> Option<Vec<u8>> {
    let mut propre: Vec<u8> = texte.bytes().filter(|b| !matches!(b, b' ' | b'\t' | b'\n' | b'\x0c' | b'\r')).collect();
    if propre.len() % 4 == 0 {
        while propre.last() == Some(&b'=') {
            propre.pop();
        }
    }
    if propre.len() % 4 == 1 {
        return None;
    }
    let mut bits = 0u32;
    let mut n = 0;
    let mut sortie = Vec::new();
    for b in propre {
        let v = ALPHABET.iter().position(|x| *x == b)? as u32;
        bits = bits << 6 | v;
        n += 6;
        if n >= 8 {
            n -= 8;
            sortie.push((bits >> n) as u8);
            bits &= (1 << n) - 1;
        }
    }
    Some(sortie)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn serveur() -> Value {
        json!({
            "id": "6f1c3c55-1111-4222-8333-444455556666", "name": "  Louis ", "email": " Louis@Exemple.FR ",
            "createdAt": "2026-12-01T10:00:00.000Z", "activeCountry": "ZZ",
            "preferences": { "householdSize": 3, "snacksPerDay": 2.6, "maxMinutes": 50, "excludedAllergens": [" gluten ", "gluten", ""] },
            "mealCountsByCountry": { "JP": { "snacksPerDay": 0 } },
            "favorites": ["jp-001", " jp-001", 4, "th-002"],
            "plans": { "JP:2026-W49": { "slots": { "2026-12-01:lunch": { "recipeId": "jp-001", "servings": -1 } } } },
            "recentlyViewed": "rien",
            "shoppingChecks": { "JP:2026-W49": ["a", "a", 3], "2026-W49": ["b"] },
            "recipeNotes": { " jp-001 ": "  bonne  ", "jp-002": "   " },
            "extra": true,
        })
    }

    #[test]
    fn utilisateur_du_serveur_normalise_comme_valid_remote_user() {
        let u = utilisateur_valide(Some(&serveur())).unwrap();
        assert_eq!(u["name"], "Louis");
        assert_eq!(u["email"], "louis@exemple.fr");
        assert_eq!(u["activeCountry"], "JP");
        assert_eq!(u["preferences"]["householdSize"], 3);
        assert_eq!(u["preferences"]["snacksPerDay"], 3);
        assert_eq!(u["preferences"]["dessertsPerDay"], 1);
        assert_eq!(u["preferences"]["maxMinutes"], 45);
        assert_eq!(u["preferences"]["excludedAllergens"], json!(["gluten"]));
        assert_eq!(u["mealCountsByCountry"]["JP"], json!({ "snacksPerDay": 0, "dessertsPerDay": 1 }));
        assert_eq!(u["mealCountsByCountry"]["TH"], json!({ "snacksPerDay": 3, "dessertsPerDay": 1 }));
        assert_eq!(u["mealCountsByCountry"].as_object().unwrap().len(), 29);
        assert_eq!(u["favorites"], json!(["jp-001", "th-002"]));
        assert_eq!(u["recentlyViewed"], json!([]));
        assert_eq!(
            u["plans"],
            json!({ "2026-W49": { "weekKey": "2026-W49", "country": "JP", "slots": { "2026-12-01:lunch": { "recipeId": "jp-001", "servings": 2, "locked": false, "country": "JP" } } } })
        );
        assert_eq!(u["shoppingChecks"], json!({ "2026-W49": ["a", "b"] }));
        assert_eq!(u["recipeNotes"], json!({ "jp-001": "bonne" }));
        assert!(u.get("extra").is_none());
        let cles: Vec<&String> = u.as_object().unwrap().keys().collect();
        assert_eq!(
            cles,
            ["id", "name", "email", "createdAt", "activeCountry", "preferences", "mealCountsByCountry", "favorites", "plans", "recentlyViewed", "shoppingChecks", "recipeNotes"]
        );
        // Champs obligatoires.
        for champ in ["id", "name", "email", "createdAt"] {
            let mut v = serveur();
            v[champ] = json!(if champ == "createdAt" { json!(3) } else { json!("  ") });
            if champ == "id" || champ == "email" {
                v[champ] = json!("");
            }
            assert!(utilisateur_valide(Some(&v)).is_none(), "{champ}");
        }
    }

    #[test]
    fn plans_anciens_par_pays_fusionnes_sans_perte() {
        let p = plans(Some(&json!({
            "JP:2026-W49": { "slots": { "s": { "recipeId": "jp-001", "servings": 3, "locked": 1 } }, "generatedAt": "x" },
            "TH:2026-W49": { "slots": { "s": { "recipeId": "th-001" } } },
            "2026-W50": { "slots": { "a": { "recipeId": "it-001", "country": "IT" }, "b": { "recipeId": "fr-001", "country": "FR" }, "c": null } },
            "vide": { "slots": {} },
            "rien": { "slots": null },
        })));
        assert_eq!(p["2026-W49"]["slots"]["s"], json!({ "recipeId": "jp-001", "servings": 3, "locked": true, "country": "JP" }));
        assert_eq!(p["2026-W49"]["slots"]["s:imported:TH"]["recipeId"], "th-001");
        assert_eq!(p["2026-W49"]["country"], "MIXED");
        assert_eq!(p["2026-W49"]["generatedAt"], "x");
        assert_eq!(p["2026-W50"]["country"], "MIXED");
        assert_eq!(p["vide"], json!({ "weekKey": "vide", "country": "JP", "slots": {} }));
        assert!(p.get("rien").is_none());
    }

    #[test]
    fn contexte_valide_comme_get_context() {
        let user = serveur();
        let id = user["id"].clone();
        let ok = json!({ "userId": id, "revision": 4, "csrfToken": "x".repeat(32), "serverSnapshot": user });
        let c = Contexte::lire(&ok).unwrap();
        assert_eq!(c.revision, 4);
        assert_eq!(c.instantane["name"], "Louis");
        for (champ, valeur) in [("revision", json!(-1)), ("revision", json!(1.5)), ("csrfToken", json!("court")), ("userId", json!("autre"))] {
            let mut v = ok.clone();
            v[champ] = valeur;
            assert!(Contexte::lire(&v).is_none(), "{champ}");
        }
        // Réponse du serveur sans jeton : celui de la session reste valable.
        let reponse = json!({ "user": ok["serverSnapshot"], "revision": 5 });
        assert_eq!(Contexte::depuis_reponse(&reponse, Some(&"y".repeat(32))).unwrap().csrf, "y".repeat(32));
        assert_eq!(Contexte::depuis_reponse(&reponse, None), Err("Session de compte invalide."));
        assert_eq!(Contexte::depuis_reponse(&json!({ "user": {}, "revision": 1 }), None), Err("Réponse de compte invalide."));
    }

    #[test]
    fn marqueurs_de_sortie() {
        let j = "c".repeat(32);
        assert!(deconnexion_valide(&json!({ "userId": "u", "csrfToken": j, "requestedAt": "t" })));
        assert!(!deconnexion_valide(&json!({ "userId": "", "csrfToken": j, "requestedAt": "t" })));
        let s = suppression_valide(&json!({ "deletionId": "0b8f2a6c-1d2e-4f3a-9b4c-5d6e7f8a9b0c", "userId": "u", "email": " A@B.fr", "csrfToken": j, "requestedAt": "t" })).unwrap();
        assert_eq!(s.email, "a@b.fr");
        assert!(suppression_valide(&json!({ "deletionId": "0B8F2A6C-1D2E-4F3A-9B4C-5D6E7F8A9B0C", "userId": "u", "email": "a@b", "csrfToken": j, "requestedAt": "t" })).is_none());
    }

    #[test]
    fn adresses_bloquees_et_anciens_comptes() {
        let liste = adresses_supprimees(Some(&json!([" A@b.fr", "a@b.fr", "sans", 3, "c@d.fr"])));
        assert_eq!(liste, ["a@b.fr", "c@d.fr"]);
        assert_eq!(bloquer_adresse(&liste, "a@b.fr"), ["c@d.fr", "a@b.fr"]);
        let beaucoup: Vec<String> = (0..120).map(|i| format!("{i}@x.fr")).collect();
        assert_eq!(adresses_supprimees(Some(&Value::from(beaucoup.clone()))).first().unwrap(), "20@x.fr");
        let (gardes, retires) = purger_anciens(&json!([{ "id": "1", "email": "A@b.fr " }, { "id": "2", "email": "z@b.fr" }, { "email": "a@b.fr" }]), "a@b.fr").unwrap();
        assert_eq!(gardes, json!([{ "id": "2", "email": "z@b.fr" }]));
        assert_eq!(retires, ["1"]);
        assert!(purger_anciens(&json!({}), "a@b.fr").is_none());
    }

    #[test]
    fn ancien_compte_local() {
        let stocke = json!({ "id": "l1", "name": "Léa", "email": "lea@x.fr", "passwordHash": "h", "passwordSalt": "s", "createdAt": "t", "favorites": ["jp-1"] });
        assert!(ancien_valide(&stocke));
        let public = ancien_public(&stocke);
        assert!(public.get("passwordHash").is_none());
        assert_eq!(public["activeCountry"], "JP");
        let mut modifie = public.clone();
        modifie["favorites"] = json!(["jp-1", "jp-2"]);
        let nouveau = ancien_modifie(&stocke, &modifie);
        assert_eq!(nouveau["passwordHash"], "h");
        assert_eq!(nouveau["favorites"], json!(["jp-1", "jp-2"]));
    }

    #[test]
    fn mode_decouverte_comme_get_guest() {
        let neuf = invite(None, "2026-12-06T00:00:00.000Z");
        assert_eq!(neuf["id"], "guest");
        assert_eq!(neuf["name"], "Invité");
        assert_eq!(invite(Some("pas du json"), "t")["createdAt"], "t");
        let lu = invite(Some(r#"{"id":"x","name":" Zoé ","favorites":["jp-1","jp-1"],"bonus":1,"activeCountry":"FR"}"#), "t");
        assert_eq!(lu["id"], "guest");
        assert_eq!(lu["name"], "Zoé");
        assert_eq!(lu["favorites"], json!(["jp-1"]));
        assert_eq!(lu["bonus"], 1);
        assert_eq!(lu["activeCountry"], "FR");
    }

    #[test]
    fn securiser_garde_l_identite() {
        let distant = utilisateur_valide(Some(&serveur())).unwrap();
        let mut m = distant.clone();
        m["name"] = json!("Pirate");
        m["favorites"] = json!(["jp-9", "jp-9"]);
        let s = securiser(&distant, &m);
        assert_eq!(s["name"], "Louis");
        assert_eq!(s["favorites"], json!(["jp-9"]));
    }

    #[test]
    fn inscription_et_adresses() {
        assert_eq!(verifier_inscription(" ", "a@b.fr", "12345678"), Err("Indiquez votre prénom ou un nom de profil."));
        assert_eq!(verifier_inscription("L", "a@b", "12345678"), Err("Cette adresse e-mail semble incomplète."));
        assert_eq!(verifier_inscription("L", "a@b.fr", "1234567"), Err("Le mot de passe doit contenir au moins 8 caractères."));
        assert!(verifier_inscription("L", " a@b.fr ", "12345678").is_ok());
        for (e, ok) in [("a@b.c", true), ("@b.c", false), ("a@.c", false), ("a@b.", false), ("a b@c.d", false), ("a@b@c.d", true), ("a@bc", false)] {
            assert_eq!(email_plausible(e), ok, "{e}");
        }
        assert!(est_uuid_v4("0b8f2a6c-1d2e-4f3a-9b4c-5d6e7f8a9b0c"));
        assert!(!est_uuid_v4("0b8f2a6c-1d2e-5f3a-9b4c-5d6e7f8a9b0c"));
    }

    #[test]
    fn base64_comme_btoa_atob() {
        for (octets, texte) in [(&b""[..], ""), (b"f", "Zg=="), (b"fo", "Zm8="), (b"foo", "Zm9v"), (b"foobar", "Zm9vYmFy")] {
            assert_eq!(base64(octets), texte);
            assert_eq!(depuis_base64(texte).unwrap(), octets);
        }
        assert_eq!(depuis_base64("Zm8").unwrap(), b"fo");
        assert!(depuis_base64("Z").is_none());
        assert!(depuis_base64("Zm9*").is_none());
    }
}
