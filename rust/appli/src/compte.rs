//! Compte, mode découverte et synchronisation hors ligne (étape 5, lot 1).
//!
//! Interface utilisée par tous les écrans : `use_compte()` donne la vue courante du compte
//! (instantané du serveur + changements en attente), et `Compte::modifier` enregistre un
//! changement dans le journal hors ligne puis l’envoie. Les clés de stockage sont celles de
//! l’application actuelle (AGENTS.md, invariants 3 et 4) : elles sont relues telles quelles.
//!
//! Portage de `src/lib/accountApi.ts`, `src/lib/guest.ts`, `src/lib/auth.ts` et du parcours de
//! compte de `src/App.tsx` : `donnees` (logique pure, testée), `stockage` (emplacements du
//! navigateur), `session` (parcours réseau).
pub mod donnees;
pub mod session;
pub mod stockage;

use dioxus::prelude::*;
use serde_json::Value;
use std::cell::{Cell, RefCell};
use std::rc::Rc;
use wasm_bindgen::prelude::*;

#[allow(dead_code)] // Clés exposées aux autres écrans (relecture, relevé de l’appareil).
pub const CLE_CONTEXTE: &str = "cuisine.account.context.v1";
#[allow(dead_code)]
pub const PREFIXE_JOURNAL: &str = "cuisine.sync.outbox.v1:";
pub const CLE_INVITE: &str = "meshi.guest.v1";
pub const CLE_INVITE_ACTIF: &str = "meshi.guest.active";

/// Message montré tant que l’appareil est hors ligne (maquette 38).
pub const HORS_LIGNE: &str = "Hors ligne · vos changements seront envoyés au retour du réseau.";
/// Session refusée par le serveur alors qu’un compte était ouvert (maquette 39).
pub const SESSION_EXPIREE: &str = "Votre session a expiré. Vos changements faits sur cet appareil sont gardés.";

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

thread_local! {
    /// Adresse du compte dont la session vient d’expirer (pour préremplir « Reconnectez-vous »).
    static EXPIREE: RefCell<Option<String>> = const { RefCell::new(None) };
    /// Une vérification de session est déjà en cours.
    static RAFRAICHIT: Cell<bool> = const { Cell::new(false) };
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

#[allow(dead_code)]
pub(crate) fn cle_journal(id: &str) -> String {
    stockage::cle_journal(id)
}

/// Vue de départ, sans réseau : compte (contexte + journal, sauf sortie en attente), ancien
/// compte local ouvert, sinon mode découverte actif.
pub(crate) fn relire_appareil() -> (Option<Rc<Value>>, bool, usize) {
    // `cuisine.account.cache.v1` est obsolète : seulement supprimé (comme `storeResponse`).
    stockage::retirer(stockage::CLE_CACHE);
    let (vue, connecte, n) = stockage::vue_appareil();
    (vue.map(Rc::new), connecte, n)
}

/// Adresse à préremplir après une session expirée.
pub fn adresse_expiree() -> Option<String> {
    EXPIREE.with(|e| e.borrow().clone())
}

/// À appeler une fois dans `App` : fournit le contexte et lance la vérification de session.
pub fn fournir() -> Compte {
    let (vue, connecte, en_attente) = use_hook(relire_appareil);
    let utilisateur = use_signal(|| vue);
    let connecte = use_signal(|| connecte);
    let pret = use_signal(|| false);
    let en_attente = use_signal(|| en_attente);
    let message = use_signal(|| (!stockage::en_ligne()).then(|| HORS_LIGNE.to_owned()));
    let compte = use_context_provider(|| Compte { utilisateur, connecte, pret, en_attente, message });
    use_hook(move || {
        ecouter(compte);
        wasm_bindgen_futures::spawn_local(rafraichir(compte));
    });
    compte
}

/// Relances : retour du réseau, onglet de nouveau visible, et toutes les 30 secondes (comme
/// l’application actuelle).
fn ecouter(compte: Compte) {
    let Some(fenetre) = web_sys::window() else { return };
    let en_ligne = Closure::<dyn FnMut()>::new(move || {
        let mut message = compte.message;
        if message.peek().as_deref() == Some(HORS_LIGNE) {
            message.set(None);
        }
        wasm_bindgen_futures::spawn_local(rafraichir(compte));
    });
    let hors_ligne = Closure::<dyn FnMut()>::new(move || {
        let mut message = compte.message;
        message.set(Some(HORS_LIGNE.to_owned()));
    });
    let visible = Closure::<dyn FnMut()>::new(move || {
        let cache = web_sys::window().and_then(|w| w.document()).is_some_and(|d| d.hidden());
        if !cache && stockage::en_ligne() {
            wasm_bindgen_futures::spawn_local(rafraichir(compte));
        }
    });
    let minuterie = Closure::<dyn FnMut()>::new(move || {
        if stockage::en_ligne() {
            wasm_bindgen_futures::spawn_local(rafraichir(compte));
        }
    });
    let _ = fenetre.add_event_listener_with_callback("online", en_ligne.as_ref().unchecked_ref());
    let _ = fenetre.add_event_listener_with_callback("offline", hors_ligne.as_ref().unchecked_ref());
    if let Some(document) = fenetre.document() {
        let _ = document.add_event_listener_with_callback("visibilitychange", visible.as_ref().unchecked_ref());
    }
    let _ = fenetre.set_interval_with_callback_and_timeout_and_arguments_0(minuterie.as_ref().unchecked_ref(), 30_000);
    en_ligne.forget();
    hors_ligne.forget();
    visible.forget();
    minuterie.forget();
}

/// `refreshAccount` de `App.tsx` : vérifie la session (reprise d’une suppression ou d’une
/// déconnexion en attente comprise), puis envoie le journal ou relit le serveur.
async fn rafraichir(compte: Compte) {
    if RAFRAICHIT.with(|r| r.replace(true)) {
        return;
    }
    rafraichir_session(compte).await;
    RAFRAICHIT.with(|r| r.set(false));
    let mut pret = compte.pret;
    if !*pret.peek() {
        pret.set(true);
    }
}

async fn rafraichir_session(compte: Compte) {
    if !stockage::en_ligne() {
        return;
    }
    let mut message = compte.message;
    let avait_session = stockage::session_distante();
    let email = compte.lire("email").and_then(|e| e.as_str().map(str::to_owned));
    match session::restaurer().await {
        Ok(None) => {
            // Un ancien profil local sans session serveur doit repasser par la connexion ; le
            // mode découverte, lui, reste ouvert.
            let invite = compte.id().as_deref() == Some("guest");
            if !invite {
                ecrire(compte.utilisateur, None);
            }
            ecrire(compte.connecte, false);
            ecrire(compte.en_attente, 0);
            if avait_session && !stockage::sortie_en_attente() && stockage::contexte().is_none() {
                EXPIREE.with(|e| *e.borrow_mut() = email);
                message.set(Some(SESSION_EXPIREE.to_owned()));
            }
        }
        Ok(Some(vue)) => {
            afficher(compte, vue);
            match session::tirer(&move || actualiser(compte)).await {
                Ok(Some(_)) => {
                    actualiser(compte);
                    effacer_message(compte);
                }
                Ok(None) => {}
                Err(e) if e.message() == session::SESSION_FERMEE => {}
                Err(e) => message.set(Some(e.message())),
            }
        }
        // Une panne passagère n’est pas une décision d’authentification : l’écran reste.
        Err(e) => message.set(Some(e.message())),
    }
}

fn ecrire<T: 'static + PartialEq>(mut signal: Signal<T>, valeur: T) {
    if *signal.peek() != valeur {
        signal.set(valeur);
    }
}

fn effacer_message(compte: Compte) {
    let mut message = compte.message;
    if message.peek().as_deref().is_some_and(|m| m != HORS_LIGNE) {
        message.set(None);
    }
}

/// Montre un compte connecté (vue donnée) et le nombre de changements en attente.
fn afficher(compte: Compte, vue: Value) {
    let n = stockage::contexte().map_or(0, |c| stockage::journal(&c.user_id).len());
    let mut utilisateur = compte.utilisateur;
    if utilisateur.peek().as_deref() != Some(&vue) {
        utilisateur.set(Some(Rc::new(vue)));
    }
    ecrire(compte.connecte, true);
    ecrire(compte.en_attente, n);
}

/// Après chaque réponse du serveur : vue = instantané + journal, si le même compte est ouvert.
fn actualiser(compte: Compte) {
    let Some((vue, n)) = stockage::vue_distante() else { return };
    if compte.utilisateur.peek().as_ref().and_then(|u| u.get("id")) != vue.get("id") {
        return;
    }
    let mut utilisateur = compte.utilisateur;
    if utilisateur.peek().as_deref() != Some(&vue) {
        utilisateur.set(Some(Rc::new(vue)));
    }
    ecrire(compte.en_attente, n);
}

/// Un changement refusé par le serveur est gardé de côté et signalé, jamais supprimé en silence.
fn signaler_ecartes(compte: Compte) {
    let n = session::prendre_ecartes();
    if n > 0 {
        let mut message = compte.message;
        message.set(Some(if n == 1 {
            "Un changement a été refusé par le serveur : il est gardé de côté sur cet appareil (Paramètres).".to_owned()
        } else {
            format!("{n} changements ont été refusés par le serveur : ils sont gardés de côté sur cet appareil (Paramètres).")
        }));
    }
}

/// Envoi du journal en arrière-plan (un seul à la fois).
fn lancer_envoi(compte: Compte, id: String) {
    wasm_bindgen_futures::spawn_local(async move {
        match session::envoyer(&id, &move || actualiser(compte)).await {
            Ok(Some(_)) => {
                actualiser(compte);
                effacer_message(compte);
                signaler_ecartes(compte);
            }
            Ok(None) => {}
            Err(e) if e.message() == session::SESSION_FERMEE => {}
            Err(e) => {
                let mut message = compte.message;
                message.set(Some(e.message()));
            }
        }
    });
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

    /// Jeton CSRF de la session (à joindre à toute écriture authentifiée) ; aucun pendant une
    /// sortie en attente (`csrfHeader`).
    pub fn csrf(&self) -> Option<String> {
        if stockage::sortie_en_attente() {
            return None;
        }
        stockage::contexte().map(|c| c.csrf)
    }

    pub fn est_favori(&self, recette: &str) -> bool {
        self.lire("favorites").and_then(|f| f.as_array().map(|a| a.iter().any(|x| x == recette))).unwrap_or(false)
    }

    /// Mode découverte en cours (`id` = `guest`).
    pub fn invite(&self) -> bool {
        self.id().as_deref() == Some("guest")
    }

    /// Applique un changement à l’état enregistré du compte (et non à l’état affiché, qui peut
    /// être en retard d’une synchronisation), l’enregistre dans le journal hors ligne puis
    /// l’envoie (compte connecté), ou l’écrit dans le mode découverte (invité).
    pub fn modifier(&self, changement: impl FnOnce(&mut Value)) {
        let Some(courant) = self.utilisateur.peek().clone() else { return };
        let id = courant.get("id").and_then(Value::as_str).unwrap_or_default().to_owned();
        let (mut utilisateur, mut message) = (self.utilisateur, self.message);
        if id == "guest" {
            let mut suivant = stockage::invite();
            changement(&mut suivant);
            match stockage::ecrire(CLE_INVITE, &suivant) {
                Ok(()) => utilisateur.set(Some(Rc::new(suivant))),
                Err(()) => message.set(Some(stockage::STOCKAGE_PLEIN.to_owned())),
            }
            return;
        }
        if let Some((distant, _)) = stockage::vue_distante().filter(|(v, _)| v["id"] == id.as_str()) {
            let mut apres = distant.clone();
            changement(&mut apres);
            let sur = donnees::securiser(&distant, &apres);
            match session::persister(&distant, &sur) {
                Ok(n) => {
                    utilisateur.set(Some(Rc::new(sur)));
                    ecrire(self.en_attente, n);
                    if stockage::en_ligne() {
                        lancer_envoi(*self, id);
                    }
                }
                Err(e) => message.set(Some(e)),
            }
            return;
        }
        match session::modifier_ancien(&id, changement) {
            Ok(vue) => utilisateur.set(Some(Rc::new(vue))),
            Err(e) => message.set(Some(e)),
        }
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

    /// Ouvre le compte qui vient de se connecter (`onAuthenticated`).
    fn ouvrir(&self, vue: Value) {
        stockage::retirer(CLE_INVITE_ACTIF);
        EXPIREE.with(|e| *e.borrow_mut() = None);
        effacer_message(*self);
        afficher(*self, vue);
    }

    /// Connexion (avec reprise d’un ancien compte local ou d’une suppression en attente).
    pub async fn connecter(self, email: String, mot_de_passe: String) -> Result<(), String> {
        let vue = session::connecter(&email, &mot_de_passe).await.map_err(|e| e.message())?;
        self.ouvrir(vue);
        Ok(())
    }

    /// Création d’un compte (`intent: create`).
    pub async fn inscrire(self, nom: String, email: String, mot_de_passe: String) -> Result<(), String> {
        let vue = session::inscrire(&nom, &email, &mot_de_passe).await.map_err(|e| e.message())?;
        self.ouvrir(vue);
        Ok(())
    }

    /// « Découvrir sans compte » : mode découverte (`meshi.guest.active` = `1`).
    pub fn decouvrir(&self) {
        let _ = stockage::ecrire_texte(CLE_INVITE_ACTIF, "1");
        let mut utilisateur = self.utilisateur;
        utilisateur.set(Some(Rc::new(stockage::invite())));
        ecrire(self.connecte, false);
        ecrire(self.en_attente, 0);
    }

    /// Sortie (`handleExit`) : l’écran est vidé tout de suite ; pour un compte, le marqueur de
    /// déconnexion est écrit avant la révocation du cookie (fail-closed).
    pub fn deconnecter(&self) {
        let invite = self.invite();
        let mut utilisateur = self.utilisateur;
        utilisateur.set(None);
        ecrire(self.connecte, false);
        ecrire(self.en_attente, 0);
        effacer_message(*self);
        if invite {
            stockage::retirer(CLE_INVITE_ACTIF);
            return;
        }
        if stockage::session_distante() {
            if let Some(c) = session::preparer_deconnexion() {
                wasm_bindgen_futures::spawn_local(session::revoquer(c));
            }
        } else {
            stockage::effacer_cache(true);
        }
        stockage::retirer(stockage::CLE_ANCIENNE_SESSION);
    }

    /// Suppression définitive du compte (mot de passe redemandé, identifiant idempotent).
    pub async fn supprimer(self, mot_de_passe: String) -> Result<(), String> {
        let Some(id) = self.id().filter(|i| i != "guest") else { return Ok(()) };
        session::supprimer(&id, &mot_de_passe).await.map_err(|e| {
            let texte = e.message();
            if texte.is_empty() { "Suppression impossible. Réessayez.".to_owned() } else { texte }
        })?;
        let mut utilisateur = self.utilisateur;
        utilisateur.set(None);
        ecrire(self.connecte, false);
        ecrire(self.en_attente, 0);
        Ok(())
    }

    /// « Réessayer maintenant » : vérifie la session et envoie le journal.
    pub fn reessayer(&self) {
        wasm_bindgen_futures::spawn_local(rafraichir(*self));
    }
}
