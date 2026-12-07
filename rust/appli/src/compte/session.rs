//! Parcours réseau du compte, portés de `src/lib/accountApi.ts` et `src/lib/auth.ts` :
//! connexion, inscription (dont la migration d’un ancien compte local), reprise de session,
//! déconnexion « fail-closed », suppression idempotente et envoi du journal hors ligne.
use super::donnees::{self, longueur_js};
use super::stockage::{self as s, CLE_ANCIENNE_SESSION, CLE_ANCIENS, CLE_CACHE, CLE_SUPPRESSION, STOCKAGE_PLEIN};
use crate::api::{self, appeler, appeler_avec, ErreurApi, Methode};
use cuisine_coeur::synchro::{self, Entree};
use serde_json::{json, Value};
use std::cell::RefCell;
use wasm_bindgen::{JsCast, JsValue};
use wasm_bindgen_futures::JsFuture;

/// Erreur d’un parcours : réponse du serveur (avec son code) ou refus local.
#[derive(Clone, Debug, PartialEq)]
pub enum Erreur {
    Api(ErreurApi),
    Texte(String),
}

impl Erreur {
    pub fn statut(&self) -> Option<u16> {
        match self {
            Erreur::Api(e) => Some(e.statut),
            Erreur::Texte(_) => None,
        }
    }

    pub fn message(&self) -> String {
        match self {
            Erreur::Api(e) => e.message.clone(),
            Erreur::Texte(t) => t.clone(),
        }
    }
}

impl From<ErreurApi> for Erreur {
    fn from(e: ErreurApi) -> Self {
        Erreur::Api(e)
    }
}

impl From<String> for Erreur {
    fn from(t: String) -> Self {
        Erreur::Texte(t)
    }
}

impl From<&str> for Erreur {
    fn from(t: &str) -> Self {
        Erreur::Texte(t.to_owned())
    }
}

pub const SESSION_FERMEE: &str = "La session a été fermée pendant la synchronisation.";

thread_local! {
    /// `inFlightMutations` : (compte, mutation en cours d’envoi), protégée du compactage.
    static EN_VOL: RefCell<Option<(String, String)>> = const { RefCell::new(None) };
    /// `flushes` : un seul envoi à la fois (le compte concerné).
    static ENVOI: RefCell<Option<String>> = const { RefCell::new(None) };
    /// Changements refusés pendant le dernier envoi (mis de côté), à signaler.
    static ECARTES: RefCell<usize> = const { RefCell::new(0) };
}

/// Clé des changements refusés par le serveur, gardés de côté (jamais supprimés en silence).
pub fn cle_ecartes(id: &str) -> String {
    format!("cuisine.v2.sync.ecartes:{}", crate::api::encoder(id))
}

/// Nombre de changements mis de côté depuis le dernier appel (et remise à zéro).
pub fn prendre_ecartes() -> usize {
    ECARTES.with(|e| std::mem::take(&mut *e.borrow_mut()))
}

/// Codes qui disent que le changement lui-même est refusé (et non la session ou le réseau).
fn changement_refuse(statut: u16) -> bool {
    matches!(statut, 400 | 413 | 422)
}

fn en_vol(id: &str) -> Option<String> {
    EN_VOL.with(|e| e.borrow().as_ref().filter(|(u, _)| u == id).map(|(_, m)| m.clone()))
}

/// `registerRemote`.
pub async fn inscrire_distant(nom: &str, email: &str, mot_de_passe: &str, intention: &str) -> Result<Value, Erreur> {
    let corps = json!({ "name": nom, "email": email, "password": mot_de_passe, "intent": intention });
    let reponse = appeler(Methode::Post, "/api/auth/register", Some(&corps), None).await?;
    s::effacer_deconnexion();
    s::retirer(CLE_SUPPRESSION);
    s::nouvelle_generation();
    Ok(s::enregistrer_reponse(&reponse, None)?)
}

/// `loginRemote`.
pub async fn connecter_distant(email: &str, mot_de_passe: &str) -> Result<Value, Erreur> {
    let reponse = appeler(Methode::Post, "/api/auth/login", Some(&json!({ "email": email, "password": mot_de_passe })), None).await?;
    s::effacer_deconnexion();
    s::nouvelle_generation();
    Ok(s::enregistrer_reponse(&reponse, None)?)
}

/// `restoreRemoteSession` : `Ok(None)` = personne n’est connecté (ou une sortie est en cours).
pub async fn restaurer() -> Result<Option<Value>, Erreur> {
    if let Some(suppression) = s::suppression_en_attente() {
        let statut = appeler(Methode::Post, "/api/account/deletion-status", Some(&json!({ "deletionId": suppression.deletion_id })), None).await;
        return match statut {
            Ok(r) => {
                if r.get("completed") == Some(&Value::Bool(true)) {
                    s::finir_suppression(&suppression);
                }
                // La demande n’est peut-être jamais arrivée : la suppression reste voulue et
                // exige de nouveau le mot de passe (`reprendre_suppression`).
                Ok(None)
            }
            Err(e) if e.hors_ligne() => Ok(None),
            Err(e) => Err(e.into()),
        };
    }
    if let Some(marqueur) = s::deconnexion_en_attente() {
        let jeton = marqueur["csrfToken"].as_str().unwrap_or_default().to_owned();
        match appeler(Methode::Post, "/api/auth/logout", None, Some(&jeton)).await {
            Ok(_) => s::effacer_deconnexion(),
            Err(e) if e.statut == 401 => s::effacer_deconnexion(),
            Err(e) if e.hors_ligne() => {}
            Err(e) => return Err(e.into()),
        }
        // Une déconnexion est un choix durable : aucun compte n’est rouvert dans la foulée.
        return Ok(None);
    }
    let contexte = s::contexte();
    let generation = s::generation();
    match appeler(Methode::Get, "/api/auth/session", None, None).await {
        Ok(reponse) => {
            if generation != s::generation() || s::sortie_en_attente() {
                return Ok(None);
            }
            let attente = contexte.is_some_and(|c| !s::journal(&c.user_id).is_empty());
            let jeton = reponse.get("csrfToken").and_then(Value::as_str).map(str::to_owned);
            let user = s::enregistrer_reponse(&reponse, jeton.as_deref())?;
            Ok(Some(if attente { s::vue_distante().map_or(user, |(v, _)| v) } else { user }))
        }
        Err(e) if e.statut == 401 => {
            s::effacer_cache(true);
            Ok(None)
        }
        Err(e) if e.hors_ligne() => Ok(s::vue_distante().map(|(v, _)| v)),
        Err(e) => Err(e.into()),
    }
}

/// `logoutRemote`, partie immédiate : le marqueur est écrit et le contexte vidé avant toute
/// attente. Rend le contexte dont il faut révoquer le cookie.
pub fn preparer_deconnexion() -> Option<donnees::Contexte> {
    let Some(c) = s::contexte() else {
        s::nouvelle_generation();
        s::effacer_cache(true);
        return None;
    };
    s::marquer_deconnexion(&c);
    s::nouvelle_generation();
    s::effacer_cache(true);
    Some(c)
}

/// `logoutRemote`, révocation du cookie (`keepalive`).
pub async fn revoquer(c: donnees::Contexte) {
    match appeler_avec(Methode::Post, "/api/auth/logout", None, Some(&c.csrf), true).await {
        Ok(_) => s::effacer_deconnexion(),
        Err(e) if e.statut == 401 => s::effacer_deconnexion(),
        // Réseau ou serveur en panne : le marqueur reste, la prochaine reprise révoque le cookie.
        Err(_) => {}
    }
}

/// `deleteRemoteAccount`.
pub async fn supprimer_distant(mot_de_passe: &str) -> Result<(), Erreur> {
    let c = s::contexte().ok_or("Session distante introuvable.")?;
    let identifiant = api::uuid();
    let suppression = donnees::SuppressionEnAttente {
        deletion_id: identifiant.clone(),
        user_id: c.user_id.clone(),
        email: c.instantane["email"].as_str().unwrap_or_default().to_owned(),
        csrf: c.csrf.clone(),
    };
    s::effacer_deconnexion();
    let marqueur = json!({ "deletionId": identifiant, "userId": c.user_id, "email": suppression.email, "csrfToken": c.csrf, "requestedAt": s::maintenant() });
    s::ecrire(CLE_SUPPRESSION, &marqueur).map_err(|_| STOCKAGE_PLEIN)?;
    s::nouvelle_generation();
    let corps = json!({ "password": mot_de_passe, "deletionId": identifiant });
    match appeler(Methode::Delete, "/api/account", Some(&corps), Some(&c.csrf)).await {
        Ok(_) => {
            s::finir_suppression(&suppression);
            Ok(())
        }
        Err(e) => {
            if [400, 403, 404, 405, 413, 415, 422].contains(&e.statut) {
                s::retirer(CLE_SUPPRESSION);
                s::nouvelle_generation();
            }
            Err(e.into())
        }
    }
}

/// `resumePendingDeletion` : `Ok(true)` si une suppression en attente vient d’être terminée.
pub async fn reprendre_suppression(email: &str, mot_de_passe: &str) -> Result<bool, Erreur> {
    let Some(suppression) = s::suppression_en_attente() else { return Ok(false) };
    let email = donnees::email_normal(email);
    if email != suppression.email {
        return Err("Finalisez d’abord la suppression avec l’adresse du compte concerné.".into());
    }
    let statut = appeler(Methode::Post, "/api/account/deletion-status", Some(&json!({ "deletionId": suppression.deletion_id })), None).await?;
    if statut.get("completed") == Some(&Value::Bool(true)) {
        s::finir_suppression(&suppression);
        return Ok(true);
    }
    let connexion = appeler(Methode::Post, "/api/auth/login", Some(&json!({ "email": email, "password": mot_de_passe })), None).await?;
    let user = donnees::utilisateur_valide(connexion.get("user"));
    let jeton = connexion.get("csrfToken").and_then(Value::as_str).map(str::to_owned);
    let (Some(user), Some(jeton)) = (user, jeton.filter(|j| !j.is_empty())) else { return Err("Réponse de compte invalide.".into()) };
    if user["email"] != suppression.email.as_str() {
        return Err("Réponse de compte invalide.".into());
    }
    let corps = json!({ "password": mot_de_passe, "deletionId": suppression.deletion_id });
    appeler(Methode::Delete, "/api/account", Some(&corps), Some(&jeton)).await?;
    s::finir_suppression(&suppression);
    Ok(true)
}

/// `importLegacySnapshot`.
async fn importer_ancien(source: &str, instantane: Value) -> Result<Value, Erreur> {
    let Some(c) = s::contexte() else { return Ok(instantane) };
    let generation = s::generation();
    let corps = json!({ "sourceId": source, "snapshot": instantane });
    let reponse = appeler(Methode::Post, "/api/sync/legacy-import", Some(&corps), Some(&c.csrf)).await?;
    if generation != s::generation() || s::sortie_en_attente() {
        return Err("La session a été fermée pendant la migration.".into());
    }
    Ok(s::enregistrer_reponse(&reponse, Some(&c.csrf))?)
}

/// PBKDF2-SHA-256 (180 000 itérations) des anciens comptes locaux, par WebCrypto comme
/// `deriveLegacyPassword`, rendu en base64.
async fn deriver_ancien(mot_de_passe: &str, sel: &[u8]) -> Option<String> {
    let crypto = web_sys::window()?.crypto().ok()?;
    let subtil = js_sys::Reflect::get(&crypto, &"subtle".into()).ok()?;
    let methode = |nom: &str| js_sys::Reflect::get(&subtil, &nom.into()).ok()?.dyn_into::<js_sys::Function>().ok();
    let attendre = |v: JsValue| async move { JsFuture::from(v.dyn_into::<js_sys::Promise>().ok()?).await.ok() };
    let usages = js_sys::Array::of1(&"deriveBits".into());
    let arguments = js_sys::Array::of5(&"raw".into(), &js_sys::Uint8Array::from(mot_de_passe.as_bytes()), &"PBKDF2".into(), &false.into(), &usages);
    let cle = attendre(js_sys::Reflect::apply(&methode("importKey")?, &subtil, &arguments).ok()?).await?;
    let parametres = js_sys::Object::new();
    for (k, v) in [("name", JsValue::from("PBKDF2")), ("hash", "SHA-256".into()), ("salt", js_sys::Uint8Array::from(sel).into()), ("iterations", 180_000.into())] {
        js_sys::Reflect::set(&parametres, &k.into(), &v).ok()?;
    }
    let bits = attendre(js_sys::Reflect::apply(&methode("deriveBits")?, &subtil, &js_sys::Array::of3(&parametres, &cle, &256.into())).ok()?).await?;
    Some(donnees::base64(&js_sys::Uint8Array::new(&bits).to_vec()))
}

/// `verifiedLegacyUser` : l’ancien compte local de cette adresse, si le mot de passe est le bon.
async fn ancien_verifie(email: &str, mot_de_passe: &str) -> Option<Value> {
    let email = donnees::email_normal(email);
    let candidat = s::anciens_comptes().into_iter().find(|u| u["email"].as_str().is_some_and(|e| donnees::email_normal(e) == email))?;
    let sel = donnees::depuis_base64(candidat["passwordSalt"].as_str()?)?;
    (deriver_ancien(mot_de_passe, &sel).await? == candidat["passwordHash"].as_str()?).then_some(candidat)
}

/// `importVerifiedLegacy` : reprend les données d’un ancien compte local vérifié, puis efface
/// son empreinte (seulement après la confirmation du serveur).
async fn importer_verifie(distant: Value, email: &str, mot_de_passe: &str) -> Result<Value, Erreur> {
    if s::migration_bloquee(email) {
        return Ok(distant);
    }
    let Some(ancien) = ancien_verifie(email, mot_de_passe).await else { return Ok(distant) };
    let mut instantane = donnees::ancien_public(&ancien);
    for k in ["id", "name", "email", "createdAt"] {
        instantane[k] = distant[k].clone();
    }
    let id_ancien = ancien["id"].as_str().unwrap_or_default().to_owned();
    let importe = importer_ancien(&format!("meshi.users.v1:{id_ancien}"), instantane).await?;
    let restants: Vec<Value> = s::anciens_comptes().into_iter().filter(|u| u["id"] != id_ancien.as_str()).collect();
    let _ = s::ecrire(CLE_ANCIENS, &Value::from(restants));
    s::retirer(CLE_ANCIENNE_SESSION);
    Ok(importe)
}

/// `registerUser`.
pub async fn inscrire(nom: &str, email: &str, mot_de_passe: &str) -> Result<Value, Erreur> {
    donnees::verifier_inscription(nom, email, mot_de_passe)?;
    let normal = donnees::email_normal(email);
    if s::anciens_comptes().iter().any(|u| u["email"].as_str().is_some_and(|e| donnees::email_normal(e) == normal)) {
        return Err("Un compte existe déjà avec cette adresse. Connectez-vous pour le migrer en toute sécurité.".into());
    }
    let distant = inscrire_distant(donnees::rogner(nom), &normal, mot_de_passe, "create").await?;
    s::autoriser_adresse(&normal);
    importer_verifie(distant, email, mot_de_passe).await
}

/// `loginUser` : un ancien compte local n’est repris qu’après vérification de son mot de passe
/// sur l’appareil ; aucune empreinte locale n’est envoyée au serveur.
pub async fn connecter(email: &str, mot_de_passe: &str) -> Result<Value, Erreur> {
    let normal = donnees::email_normal(email);
    if reprendre_suppression(&normal, mot_de_passe).await? {
        return Err("La suppression de votre compte est maintenant terminée.".into());
    }
    match connecter_distant(&normal, mot_de_passe).await {
        Ok(distant) => importer_verifie(distant, &normal, mot_de_passe).await,
        Err(e) if e.statut() == Some(401) => {
            if s::migration_bloquee(&normal) {
                return Err(e);
            }
            let Some(ancien) = ancien_verifie(&normal, mot_de_passe).await else { return Err(e) };
            let nom = ancien["name"].as_str().unwrap_or_default().to_owned();
            let distant = inscrire_distant(&nom, &normal, mot_de_passe, "legacy-migration").await?;
            importer_verifie(distant, &normal, mot_de_passe).await
        }
        Err(e) => Err(e),
    }
}

/// `deleteCurrentUser` : compte du serveur (en ligne seulement) ou ancien compte local.
pub async fn supprimer(id: &str, mot_de_passe: &str) -> Result<(), Erreur> {
    if s::vue_distante().is_some_and(|(v, _)| v["id"] == id) {
        if !s::en_ligne() {
            return Err("Reconnectez-vous à Internet pour supprimer définitivement ce compte.".into());
        }
        supprimer_distant(mot_de_passe).await?;
    } else {
        let restants: Vec<Value> = s::anciens_comptes().into_iter().filter(|u| u["id"] != id).collect();
        let _ = s::ecrire(CLE_ANCIENS, &Value::from(restants));
        s::effacer_cache(false);
    }
    s::retirer(CLE_ANCIENNE_SESSION);
    Ok(())
}

/// `persistRemoteSnapshot` : ajoute le changement au journal et l’écrit, avec retour arrière
/// si le navigateur refuse. Rend le nombre de changements en attente.
pub fn persister(avant: &Value, apres: &Value) -> Result<usize, String> {
    let id = apres["id"].as_str().unwrap_or_default().to_owned();
    let Some(c) = s::contexte().filter(|c| c.user_id == id && id != "guest") else { return Ok(0) };
    let delta = synchro::calculer_delta(avant, apres);
    let mut entrees = s::journal(&c.user_id);
    if !delta.changes.is_empty() {
        entrees.push(Entree { mutation_id: api::uuid(), created_at: s::maintenant(), delta });
        entrees = synchro::compacter(&entrees, en_vol(&id).as_deref(), api::uuid);
    }
    let cle = s::cle_journal(&id);
    let precedent = s::lire_texte(&cle);
    let texte = serde_json::to_string(&entrees).map_err(|_| STOCKAGE_PLEIN.to_owned())?;
    // Un seul journal fait foi : la vue est reconstruite à partir de l’instantané + journal.
    if longueur_js(&texte) > 2 * 1024 * 1024 || s::ecrire_texte(&cle, &texte).is_err() {
        match precedent {
            None => s::retirer(&cle),
            Some(p) => {
                let _ = s::ecrire_texte(&cle, &p);
            }
        }
        return Err(STOCKAGE_PLEIN.to_owned());
    }
    s::retirer(CLE_CACHE);
    Ok(entrees.len())
}

/// `updateUser` d’un ancien compte local (`meshi.users.v1`).
pub fn modifier_ancien(id: &str, changement: impl FnOnce(&mut Value)) -> Result<Value, String> {
    let mut anciens = s::anciens_comptes();
    let i = anciens.iter().position(|u| u["id"] == id).ok_or("Profil introuvable sur cet appareil.")?;
    let mut modifie = donnees::ancien_public(&anciens[i]);
    changement(&mut modifie);
    anciens[i] = donnees::ancien_modifie(&anciens[i], &modifie);
    s::ecrire(CLE_ANCIENS, &Value::from(anciens.clone())).map_err(|_| STOCKAGE_PLEIN.to_owned())?;
    Ok(donnees::ancien_public(&anciens[i]))
}

/// `flushRemoteSync` : envoie le journal une entrée à la fois. `Ok(None)` si un envoi est déjà
/// en cours (il prendra les nouveaux changements). `pas` est appelé après chaque réponse.
pub async fn envoyer(id: &str, pas: &dyn Fn()) -> Result<Option<Value>, Erreur> {
    let deja = ENVOI.with(|e| {
        let mut e = e.borrow_mut();
        if e.is_some() {
            return true;
        }
        *e = Some(id.to_owned());
        false
    });
    if deja {
        return Ok(None);
    }
    let resultat = envoyer_journal(id, pas).await;
    ENVOI.with(|e| *e.borrow_mut() = None);
    resultat.map(Some)
}

async fn envoyer_journal(id: &str, pas: &dyn Fn()) -> Result<Value, Erreur> {
    let generation = s::generation();
    let actif = || -> Result<(), Erreur> {
        if generation != s::generation() || s::sortie_en_attente() || s::contexte().is_none_or(|c| c.user_id != id) {
            return Err(SESSION_FERMEE.into());
        }
        Ok(())
    };
    let mut c = s::contexte().filter(|c| c.user_id == id).ok_or("Session distante introuvable.")?;
    let mut entrees = s::journal(id);
    // Date de dernière modification du serveur inconnue (contexte écrit par l’application
    // actuelle ou par la vérification de session) : on la demande avant d’envoyer, pour qu’un
    // vieux changement n’écrase pas une valeur modifiée depuis.
    if c.maj.is_none() && !entrees.is_empty() {
        if let Ok(r) = appeler(Methode::Get, "/api/sync", None, None).await {
            actif()?;
            s::enregistrer_reponse(&r, Some(&c.csrf))?;
            c = s::contexte().ok_or(SESSION_FERMEE)?;
            entrees = s::journal(id);
        }
    }
    while let Some(entree) = entrees.first().cloned() {
        actif()?;
        // Un changement plus ancien que la dernière modification du serveur n’écrase pas une
        // valeur modifiée depuis (règle de la bascule, étape 6).
        let anterieur = c.maj.as_deref().is_some_and(|m| entree.created_at.as_str() < m);
        let instantane = synchro::appliquer_delta_prudent(&c.instantane, &entree.delta, anterieur);
        EN_VOL.with(|e| *e.borrow_mut() = Some((id.to_owned(), entree.mutation_id.clone())));
        let corps = json!({ "baseRevision": c.revision, "mutationId": entree.mutation_id, "snapshot": instantane });
        let reponse = appeler(Methode::Put, "/api/sync", Some(&corps), Some(&c.csrf)).await;
        let etape = (|| -> Result<(), Erreur> {
            match reponse {
                Ok(r) => {
                    actif()?;
                    s::enregistrer_reponse(&r, Some(&c.csrf))?;
                    c = s::contexte().ok_or(SESSION_FERMEE)?;
                    entrees = s::journal(id);
                    if entrees.first().is_some_and(|e| e.mutation_id == entree.mutation_id) {
                        entrees.remove(0);
                    }
                    s::ecrire_journal(id, &entrees).map_err(|_| STOCKAGE_PLEIN)?;
                    Ok(())
                }
                // Conflit : le serveur a avancé ; on garde son état et on rejoue la même entrée.
                Err(e) if e.statut == 409 && e.corps.get("user").is_some_and(|u| !u.is_null()) => {
                    actif()?;
                    s::enregistrer_reponse(&e.corps, Some(&c.csrf))?;
                    c = s::contexte().ok_or(SESSION_FERMEE)?;
                    Ok(())
                }
                // Changement refusé : mis de côté avec la raison, retiré de la file, signalé ;
                // les suivants continuent de partir.
                Err(e) if changement_refuse(e.statut) => {
                    actif()?;
                    let cle = cle_ecartes(id);
                    let mut ecartes = s::lire(&cle).and_then(|v| v.as_array().cloned()).unwrap_or_default();
                    ecartes.push(json!({ "entree": serde_json::to_value(&entree).unwrap_or(Value::Null), "raison": e.message, "statut": e.statut, "date": s::maintenant() }));
                    s::ecrire(&cle, &Value::Array(ecartes)).map_err(|_| STOCKAGE_PLEIN)?;
                    entrees = s::journal(id);
                    if entrees.first().is_some_and(|x| x.mutation_id == entree.mutation_id) {
                        entrees.remove(0);
                    }
                    s::ecrire_journal(id, &entrees).map_err(|_| STOCKAGE_PLEIN)?;
                    ECARTES.with(|x| *x.borrow_mut() += 1);
                    Ok(())
                }
                Err(e) => Err(e.into()),
            }
        })();
        EN_VOL.with(|e| {
            let mut e = e.borrow_mut();
            if e.as_ref().is_some_and(|(_, m)| *m == entree.mutation_id) {
                *e = None;
            }
        });
        etape?;
        pas();
    }
    actif()?;
    Ok(c.instantane)
}

/// `pullRemoteSync` : avec des changements en attente, on les envoie ; sinon on relit le serveur.
pub async fn tirer(pas: &dyn Fn()) -> Result<Option<Value>, Erreur> {
    let c = s::contexte().ok_or("Session distante introuvable.")?;
    if !s::journal(&c.user_id).is_empty() {
        return envoyer(&c.user_id, pas).await;
    }
    let generation = s::generation();
    let reponse = appeler(Methode::Get, "/api/sync", None, None).await?;
    if generation != s::generation() || s::sortie_en_attente() || s::contexte().is_none_or(|x| x.user_id != c.user_id) {
        return Err(SESSION_FERMEE.into());
    }
    // Un changement fait pendant la requête n’est pas dans cette réponse : l’envoi conclut.
    if !s::journal(&c.user_id).is_empty() {
        return envoyer(&c.user_id, pas).await;
    }
    Ok(Some(s::enregistrer_reponse(&reponse, Some(&c.csrf))?))
}
