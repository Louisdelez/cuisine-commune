//! Lecture et écriture des emplacements de l’application actuelle (AGENTS.md, invariant 3),
//! avec les mêmes règles que `src/lib/accountApi.ts` : les marqueurs de sortie (déconnexion,
//! suppression) priment sur tout cache, le journal hors ligne est la seule source des
//! changements en attente.
use super::donnees::{self, Contexte, SuppressionEnAttente};
use cuisine_coeur::synchro::{self, Entree};
use serde_json::{json, Value};
use std::cell::{Cell, RefCell};

pub const CLE_CONTEXTE: &str = "cuisine.account.context.v1";
pub const CLE_CACHE: &str = "cuisine.account.cache.v1";
pub const CLE_DECONNEXION: &str = "cuisine.account.pending-logout.v1";
pub const CLE_SUPPRESSION: &str = "cuisine.account.pending-delete.v1";
pub const CLE_ADRESSES_SUPPRIMEES: &str = "cuisine.account.deleted-legacy-emails.v1";
pub const CLE_ANCIENS: &str = "meshi.users.v1";
pub const CLE_ANCIENNE_SESSION: &str = "meshi.session.v1";
pub const CLE_INVITE: &str = "meshi.guest.v1";
pub const CLE_INVITE_ACTIF: &str = "meshi.guest.active";

/// Message de `persistRemoteSnapshot` quand le navigateur refuse d’écrire.
pub const STOCKAGE_PLEIN: &str = "Stockage local saturé : cette modification n’a pas été enregistrée.";

thread_local! {
    /// `accountGeneration` : change à chaque entrée ou sortie de compte ; une réponse arrivée
    /// après un changement de génération est ignorée.
    static GENERATION: Cell<u64> = const { Cell::new(0) };
    /// `volatilePendingLogout` : dernier recours si aucun stockage n’accepte le marqueur.
    static DECONNEXION_VOLATILE: RefCell<Option<Value>> = const { RefCell::new(None) };
}

pub fn generation() -> u64 {
    GENERATION.with(Cell::get)
}

pub fn nouvelle_generation() {
    GENERATION.with(|g| g.set(g.get() + 1));
}

fn local() -> Option<web_sys::Storage> {
    web_sys::window()?.local_storage().ok()?
}

fn session() -> Option<web_sys::Storage> {
    web_sys::window()?.session_storage().ok()?
}

fn lire_dans(cible: Option<web_sys::Storage>, cle: &str) -> Option<Value> {
    let texte = cible?.get_item(cle).ok()??;
    if texte.is_empty() {
        return None;
    }
    // `JSON.parse` puis `?? …` : `null` compte comme absent.
    serde_json::from_str::<Value>(&texte).ok().filter(|v| !v.is_null())
}

pub fn lire(cle: &str) -> Option<Value> {
    lire_dans(local(), cle)
}

pub fn lire_texte(cle: &str) -> Option<String> {
    local()?.get_item(cle).ok()?
}

/// `setItem` ; `Err` si le navigateur refuse (stockage plein ou indisponible).
pub fn ecrire_texte(cle: &str, texte: &str) -> Result<(), ()> {
    local().ok_or(())?.set_item(cle, texte).map_err(|_| ())
}

pub fn ecrire(cle: &str, valeur: &Value) -> Result<(), ()> {
    ecrire_texte(cle, &valeur.to_string())
}

pub fn retirer(cle: &str) {
    if let Some(s) = local() {
        let _ = s.remove_item(cle);
    }
}

pub fn cle_journal(id: &str) -> String {
    format!("cuisine.sync.outbox.v1:{}", crate::api::encoder(id))
}

/// `getContext`.
pub fn contexte() -> Option<Contexte> {
    Contexte::lire(&lire(CLE_CONTEXTE)?)
}

/// `storeResponse` : enregistre le contexte renvoyé par le serveur et rend l’utilisateur.
pub fn enregistrer_reponse(reponse: &Value, jeton_repli: Option<&str>) -> Result<Value, String> {
    let c = Contexte::depuis_reponse(reponse, jeton_repli).map_err(str::to_owned)?;
    ecrire(CLE_CONTEXTE, &c.json()).map_err(|_| STOCKAGE_PLEIN.to_owned())?;
    retirer(CLE_CACHE);
    Ok(c.instantane)
}

/// `readPendingLogout` : stockage local, puis stockage de l’onglet, puis mémoire.
pub fn deconnexion_en_attente() -> Option<Value> {
    let v = lire(CLE_DECONNEXION).or_else(|| lire_dans(session(), CLE_DECONNEXION)).or_else(|| DECONNEXION_VOLATILE.with(|d| d.borrow().clone()))?;
    donnees::deconnexion_valide(&v).then_some(v)
}

/// `persistPendingLogout`.
pub fn marquer_deconnexion(c: &Contexte) {
    let marqueur = json!({ "userId": c.user_id, "csrfToken": c.csrf, "requestedAt": maintenant() });
    DECONNEXION_VOLATILE.with(|d| *d.borrow_mut() = Some(marqueur.clone()));
    if let Some(s) = local() {
        if s.set_item(CLE_DECONNEXION, &marqueur.to_string()).is_ok() {
            return;
        }
    }
    // Stockage local plein ou indisponible : l’onglet garde la sortie au rechargement.
    if let Some(s) = session() {
        let _ = s.set_item(CLE_DECONNEXION, &marqueur.to_string());
    }
}

/// `clearPendingLogout`.
pub fn effacer_deconnexion() {
    retirer(CLE_DECONNEXION);
    if let Some(s) = session() {
        let _ = s.remove_item(CLE_DECONNEXION);
    }
    DECONNEXION_VOLATILE.with(|d| *d.borrow_mut() = None);
}

/// `readPendingDelete`.
pub fn suppression_en_attente() -> Option<SuppressionEnAttente> {
    donnees::suppression_valide(&lire(CLE_SUPPRESSION)?)
}

/// `hasPendingAccountExit`.
pub fn sortie_en_attente() -> bool {
    deconnexion_en_attente().is_some() || suppression_en_attente().is_some()
}

/// `deletedLegacyEmails`.
pub fn adresses_supprimees() -> Vec<String> {
    donnees::adresses_supprimees(lire(CLE_ADRESSES_SUPPRIMEES).as_ref())
}

/// `isLegacyMigrationBlocked`.
pub fn migration_bloquee(email: &str) -> bool {
    let e = donnees::email_normal(email);
    adresses_supprimees().contains(&e) || suppression_en_attente().is_some_and(|s| s.email == e)
}

/// `allowNewAccountForEmail`.
pub fn autoriser_adresse(email: &str) {
    let e = donnees::email_normal(email);
    let liste: Vec<String> = adresses_supprimees().into_iter().filter(|x| *x != e).collect();
    let _ = ecrire(CLE_ADRESSES_SUPPRIMEES, &Value::from(liste));
}

/// `purgeLegacyEmail`.
fn purger_ancienne_adresse(email: &str) {
    let Some(brut) = lire(CLE_ANCIENS) else { return };
    let Some((gardes, retires)) = donnees::purger_anciens(&brut, email) else { return };
    let _ = ecrire(CLE_ANCIENS, &gardes);
    if lire_texte(CLE_ANCIENNE_SESSION).is_some_and(|s| retires.contains(&s)) {
        retirer(CLE_ANCIENNE_SESSION);
    }
}

/// `finalizeLocalDeletion`.
pub fn finir_suppression(s: &SuppressionEnAttente) {
    let bloquees = donnees::bloquer_adresse(&adresses_supprimees(), &s.email);
    let _ = ecrire(CLE_ADRESSES_SUPPRIMEES, &Value::from(bloquees));
    purger_ancienne_adresse(&s.email);
    retirer(&cle_journal(&s.user_id));
    retirer(CLE_CONTEXTE);
    retirer(CLE_CACHE);
    retirer(CLE_ANCIENNE_SESSION);
    retirer(CLE_SUPPRESSION);
    effacer_deconnexion();
    nouvelle_generation();
}

/// `clearRemoteAccountCache` : le journal reste (rattaché à son compte) sauf demande contraire.
pub fn effacer_cache(garder_journal: bool) {
    let c = contexte();
    retirer(CLE_CONTEXTE);
    retirer(CLE_CACHE);
    if let (false, Some(c)) = (garder_journal, c) {
        retirer(&cle_journal(&c.user_id));
    }
}

/// `readOutbox`.
pub fn journal(id: &str) -> Vec<Entree> {
    synchro::lire_journal(&lire(&cle_journal(id)).unwrap_or(Value::Null))
}

/// `writeOutbox`.
pub fn ecrire_journal(id: &str, entrees: &[Entree]) -> Result<(), ()> {
    ecrire_texte(&cle_journal(id), &serde_json::to_string(entrees).map_err(|_| ())?)
}

/// `getCachedRemoteUser` : instantané du serveur + changements en attente, sauf sortie en cours.
pub fn vue_distante() -> Option<(Value, usize)> {
    if sortie_en_attente() {
        return None;
    }
    let c = contexte()?;
    let entrees = journal(&c.user_id);
    let vue = entrees.iter().fold(c.instantane, |v, e| synchro::appliquer_delta(&v, &e.delta));
    Some((donnees::utilisateur_valide(Some(&vue))?, entrees.len()))
}

/// `hasRemoteSession`.
pub fn session_distante() -> bool {
    !sortie_en_attente() && contexte().is_some()
}

/// `readUsers`.
pub fn anciens_comptes() -> Vec<Value> {
    donnees::anciens_comptes(lire(CLE_ANCIENS).as_ref())
}

/// Profil de l’ancien compte local ouvert (`meshi.session.v1`), comme `getCurrentUser`.
pub fn ancien_ouvert() -> Option<Value> {
    let id = lire_texte(CLE_ANCIENNE_SESSION).filter(|s| !s.is_empty())?;
    anciens_comptes().into_iter().find(|u| u["id"] == id.as_str()).map(|u| donnees::ancien_public(&u))
}

/// `getGuest`.
pub fn invite() -> Value {
    donnees::invite(lire_texte(CLE_INVITE).as_deref(), &maintenant())
}

pub fn invite_actif() -> bool {
    lire_texte(CLE_INVITE_ACTIF).as_deref() == Some("1")
}

/// Ce que l’appareil montre au démarrage, sans réseau (`getCurrentUser`, puis le mode
/// découverte s’il est actif) : (vue, session serveur, changements en attente).
pub fn vue_appareil() -> (Option<Value>, bool, usize) {
    if !sortie_en_attente() {
        if let Some((vue, n)) = vue_distante() {
            return (Some(vue), true, n);
        }
        if let Some(ancien) = ancien_ouvert() {
            return (Some(ancien), false, 0);
        }
    }
    if invite_actif() {
        return (Some(invite()), false, 0);
    }
    (None, false, 0)
}

pub fn maintenant() -> String {
    String::from(js_sys::Date::new_0().to_iso_string())
}

pub fn en_ligne() -> bool {
    web_sys::window().map(|w| w.navigator().on_line()).unwrap_or(true)
}
