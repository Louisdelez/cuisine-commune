//! Compte, mode découverte et synchronisation hors ligne (étape 5, lot 1).
//!
//! Interface utilisée par tous les écrans : `use_compte()` donne la vue courante du compte
//! (instantané du serveur + changements en attente), et `Compte::modifier` enregistre un
//! changement dans le journal hors ligne puis l’envoie. Les clés de stockage sont celles de
//! l’application actuelle (AGENTS.md, invariants 3 et 4) : elles sont relues telles quelles.
use dioxus::prelude::*;
use serde_json::Value;
use std::rc::Rc;

pub const CLE_CONTEXTE: &str = "cuisine.account.context.v1";
pub const PREFIXE_JOURNAL: &str = "cuisine.sync.outbox.v1:";
pub const CLE_INVITE: &str = "meshi.guest.v1";
pub const CLE_INVITE_ACTIF: &str = "meshi.guest.active";

/// État du compte partagé par tous les écrans.
#[derive(Clone, Copy)]
pub struct Compte {
    /// Vue courante (forme `PublicUser`) : compte connecté ou mode découverte ; `None` sans l’un ni l’autre.
    pub utilisateur: Signal<Option<Rc<Value>>>,
    /// Une session serveur existe (sinon : mode découverte ou personne).
    pub connecte: Signal<bool>,
    /// La relecture de l’appareil et la vérification de session sont terminées.
    pub pret: Signal<bool>,
    /// Changements enregistrés sur l’appareil, pas encore reçus par le serveur.
    pub en_attente: Signal<usize>,
    /// Dernier problème à signaler (hors ligne, stockage plein…), en français.
    pub message: Signal<Option<String>>,
}

pub fn use_compte() -> Compte {
    use_context::<Compte>()
}

pub(crate) fn stockage() -> Option<web_sys::Storage> {
    web_sys::window()?.local_storage().ok()?
}

pub(crate) fn lire_json(cle: &str) -> Option<Value> {
    serde_json::from_str(&stockage()?.get_item(cle).ok()??).ok()
}

pub(crate) fn cle_journal(id: &str) -> String {
    format!("{PREFIXE_JOURNAL}{}", crate::api::encoder(id))
}

/// Vue de départ, sans réseau : contexte du compte + journal, sinon mode découverte actif.
pub(crate) fn relire_appareil() -> (Option<Rc<Value>>, bool, usize) {
    if let Some(contexte) = lire_json(CLE_CONTEXTE) {
        if let (Some(instantane), Some(id)) = (contexte.get("serverSnapshot"), contexte.get("userId").and_then(Value::as_str)) {
            let journal = cuisine_coeur::synchro::lire_journal(&lire_json(&cle_journal(id)).unwrap_or(Value::Null));
            let vue = journal.iter().fold(instantane.clone(), |v, e| cuisine_coeur::synchro::appliquer_delta(&v, &e.delta));
            return (Some(Rc::new(vue)), true, journal.len());
        }
    }
    let invite_actif = stockage().and_then(|s| s.get_item(CLE_INVITE_ACTIF).ok().flatten()).is_some();
    if invite_actif {
        if let Some(invite) = lire_json(CLE_INVITE) {
            return (Some(Rc::new(invite)), false, 0);
        }
    }
    (None, false, 0)
}

/// À appeler une fois dans `App` : fournit le contexte et lance la vérification de session.
pub fn fournir() -> Compte {
    let (vue, connecte, en_attente) = use_hook(relire_appareil);
    let utilisateur = use_signal(|| vue);
    let connecte = use_signal(|| connecte);
    let pret = use_signal(|| false);
    let en_attente = use_signal(|| en_attente);
    let message = use_signal(|| None);
    let compte = use_context_provider(|| Compte { utilisateur, connecte, pret, en_attente, message });
    use_future(move || async move {
        let mut pret = compte.pret;
        // Lot 1 : vérification de la session, reprise d’une déconnexion ou suppression en attente,
        // envoi du journal.
        pret.set(true);
    });
    compte
}

impl Compte {
    pub fn lire(&self, champ: &str) -> Option<Value> {
        self.utilisateur.read().as_ref().and_then(|u| u.get(champ).cloned())
    }

    pub fn id(&self) -> Option<String> {
        self.lire("id").and_then(|v| v.as_str().map(str::to_owned))
    }

    pub fn nom(&self) -> Option<String> {
        self.lire("name").and_then(|v| v.as_str().map(str::to_owned))
    }

    /// Jeton CSRF de la session (à joindre à toute écriture authentifiée).
    pub fn csrf(&self) -> Option<String> {
        lire_json(CLE_CONTEXTE).and_then(|c| c.get("csrfToken").and_then(Value::as_str).map(str::to_owned))
    }

    pub fn est_favori(&self, recette: &str) -> bool {
        self.lire("favorites").and_then(|f| f.as_array().map(|a| a.iter().any(|x| x == recette))).unwrap_or(false)
    }

    /// Applique un changement à la vue courante, l’enregistre dans le journal hors ligne et
    /// l’envoie au serveur (connecté) ou dans le mode découverte (invité).
    pub fn modifier(&self, changement: impl FnOnce(&mut Value)) {
        let Some(avant) = self.utilisateur.peek().clone() else { return };
        let mut apres = (*avant).clone();
        changement(&mut apres);
        let mut utilisateur = self.utilisateur;
        utilisateur.set(Some(Rc::new(apres)));
        // Lot 1 : journal (`cuisine.sync.outbox.v1:<id>`) et envoi ; mode découverte (`meshi.guest.v1`).
    }

    pub fn basculer_favori(&self, recette: &str) {
        let recette = recette.to_owned();
        self.modifier(move |u| {
            let liste = u.get_mut("favorites").and_then(Value::as_array_mut);
            if let Some(liste) = liste {
                if let Some(i) = liste.iter().position(|x| *x == recette) {
                    liste.remove(i);
                } else {
                    liste.push(Value::String(recette));
                }
            }
        });
    }
}
