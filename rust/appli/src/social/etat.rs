//! État social partagé par l’accueil, les stories, les notifications, la publication seule et la
//! fiche recette : J’aime et compteurs réels, abonnements, signalements, stories vues, fil.
//!
//! Comme `useSocialInteractions` de l’application actuelle : mises à jour optimistes et retour
//! arrière en cas d’échec. Sans compte (mode découverte ou personne), on peut tout regarder ; aimer,
//! commenter, suivre et signaler invitent à se connecter.
use super::couches::{ouvrir, Couche};
use crate::api::{appeler, encoder, ErreurApi, Methode};
use crate::compte::Compte;
use crate::ecrans::fiche::dormir;
use dioxus::core::spawn_forever;
use dioxus::prelude::*;
use serde::Deserialize;
use serde_json::{json, Value};
use std::cell::RefCell;
use std::collections::{HashMap, HashSet};
use std::rc::Rc;

/// Publication d’un compte (forme de `GET /api/social/posts`, plus le profil de l’auteur que
/// donnent les routes `/api/v2/…`).
#[derive(Clone, Debug, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Post {
    pub id: String,
    pub author_id: String,
    pub author_name: String,
    #[serde(default)]
    pub author_username: Option<String>,
    #[serde(default)]
    pub author_photo_url: Option<String>,
    pub photo_url: String,
    #[serde(default)]
    pub caption: String,
    #[serde(default)]
    pub recipe_id: Option<String>,
    #[serde(default)]
    pub recipe_country: Option<String>,
    #[serde(default)]
    pub recipe_title: Option<String>,
    pub created_at: String,
}

/// Story d’un compte (forme de `GET /api/social/stories`, plus le profil de l’auteur que donne
/// `GET /api/v2/stories`).
#[derive(Clone, Debug, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Story {
    pub id: String,
    pub author_id: String,
    pub author_name: String,
    #[serde(default)]
    pub author_username: Option<String>,
    #[serde(default)]
    pub author_photo_url: Option<String>,
    pub photo_url: String,
    #[serde(default)]
    pub caption: String,
    #[serde(default)]
    pub recipe_id: Option<String>,
    #[serde(default)]
    pub recipe_title: Option<String>,
    #[serde(default)]
    pub shared_note: Option<String>,
    pub created_at: String,
    pub expires_at: String,
}

#[derive(Clone, Debug, Default, PartialEq)]
pub struct Engagement {
    pub likes: u64,
    pub comments: u64,
    pub liked: bool,
    pub liked_by: Option<String>,
}

impl Engagement {
    fn lire(v: &Value) -> Self {
        Self {
            likes: v.get("likes").and_then(Value::as_u64).unwrap_or(0),
            comments: v.get("comments").and_then(Value::as_u64).unwrap_or(0),
            liked: v.get("liked").and_then(Value::as_bool).unwrap_or(false),
            liked_by: v.get("likedBy").and_then(Value::as_str).map(str::to_owned),
        }
    }
}

/// Fil des publications des comptes (`GET /api/v2/fil`), gardé quand on ouvre une fiche puis revient.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Fil {
    pub posts: Vec<Rc<Post>>,
    pub curseur: Option<String>,
    /// Plus aucune publication de compte à charger : les comptes pays prennent le relais.
    pub fini: bool,
    pub en_cours: bool,
    /// Le serveur n’a pas répondu (hors ligne) : seuls les comptes pays restent visibles.
    pub hors_ligne: bool,
    /// Publications des comptes pays affichées après celles des comptes.
    pub auto: usize,
    /// Session pour laquelle ce fil a été chargé (l’ordre dépend des comptes suivis).
    pub pour: Option<Option<String>>,
    /// Change à chaque remise à zéro : une réponse arrivée trop tard est ignorée.
    pub generation: u32,
}

pub const PAR_PAGE: usize = 12;

pub static ENGAGEMENT: GlobalSignal<HashMap<String, Engagement>> = Signal::global(HashMap::new);
pub static SUIVIS: GlobalSignal<HashSet<String>> = Signal::global(HashSet::new);
/// Les abonnements de la session sont chargés (pour distinguer « aucun » de « pas encore »).
pub static SUIVIS_CHARGES: GlobalSignal<bool> = Signal::global(|| false);
pub static SIGNALES: GlobalSignal<HashSet<String>> = Signal::global(HashSet::new);
/// Comptes bloqués par la personne connectée (identifiants), masqués partout pour elle (lot 5).
pub static BLOQUES: GlobalSignal<HashSet<String>> = Signal::global(HashSet::new);
pub static VUS: GlobalSignal<HashSet<String>> = Signal::global(lire_vus);
pub static STORIES: GlobalSignal<Option<Vec<Rc<Story>>>> = Signal::global(lire_stories_appareil);
pub static FIL: GlobalSignal<Fil> = Signal::global(Fil::default);
pub static TOAST: GlobalSignal<Option<(u32, String)>> = Signal::global(|| None);
/// Une activité plus récente que la dernière consultée existe (point rouge du cœur).
pub static ACTIVITE_NOUVELLE: GlobalSignal<bool> = Signal::global(|| false);
/// Session sociale courante (`Some(id)` connectée) ; `None` dans le cas extérieur = pas encore vue.
static SESSION: GlobalSignal<Option<Option<String>>> = Signal::global(|| None);

thread_local! {
    static DEMANDEES: RefCell<HashSet<String>> = RefCell::new(HashSet::new());
    static EN_ATTENTE: RefCell<Vec<String>> = const { RefCell::new(Vec::new()) };
    static ENVOI_PREVU: RefCell<bool> = const { RefCell::new(false) };
}

pub const CLE_VUS: &str = "cuisine.social.seen.v1";
pub const CLE_STORIES: &str = "miatlas.social.stories.v1";
pub const CLE_ACTIVITE_LUE: &str = "cuisine.v2.activite.lue";

fn stockage() -> Option<web_sys::Storage> {
    web_sys::window()?.local_storage().ok()?
}

fn lire_vus() -> HashSet<String> {
    stockage()
        .and_then(|s| s.get_item(CLE_VUS).ok().flatten())
        .and_then(|t| serde_json::from_str::<Vec<Value>>(&t).ok())
        .map(|v| v.into_iter().filter_map(|x| x.as_str().map(str::to_owned)).collect())
        .unwrap_or_default()
}

/// Stories gardées par l’application actuelle (`miatlas.social.stories.v1`), lues telles quelles.
fn lire_stories_appareil() -> Option<Vec<Rc<Story>>> {
    let texte = stockage()?.get_item(CLE_STORIES).ok()??;
    let liste: Vec<Value> = serde_json::from_str(&texte).ok()?;
    let maintenant = js_sys::Date::now();
    let stories: Vec<Rc<Story>> = liste
        .into_iter()
        .filter_map(|v| serde_json::from_value::<Story>(v).ok())
        .filter(|s| date_ms(&s.expires_at) > maintenant && s.photo_url.starts_with('/'))
        .map(Rc::new)
        .collect();
    (!stories.is_empty()).then_some(stories)
}

pub fn date_ms(iso: &str) -> f64 {
    js_sys::Date::parse(iso)
}

/// Session sociale connue (après la première vérification du compte) : `Some(id)` si connectée.
pub fn session() -> Option<Option<String>> {
    SESSION.read().clone()
}

pub fn marquer_vue(id: &str) {
    if VUS.peek().contains(id) {
        return;
    }
    VUS.write().insert(id.to_owned());
    // Même clé et même forme que l’application actuelle ; les 2 000 dernières seulement.
    let mut liste: Vec<String> = lire_vus().into_iter().collect();
    liste.retain(|x| x != id);
    liste.push(id.to_owned());
    let debut = liste.len().saturating_sub(2000);
    if let Some(s) = stockage() {
        let _ = s.set_item(CLE_VUS, &serde_json::to_string(&liste[debut..]).unwrap_or_default());
    }
}

pub fn toast(message: impl Into<String>) {
    let numero = TOAST.peek().as_ref().map_or(1, |(n, _)| n + 1);
    *TOAST.write() = Some((numero, message.into()));
    spawn_forever(async move {
        dormir(2600).await;
        if TOAST.peek().as_ref().is_some_and(|(n, _)| *n == numero) {
            *TOAST.write() = None;
        }
    });
}

/// Le compte peut agir (session serveur) ; sinon, invitation à se connecter.
pub fn exiger_compte(compte: &Compte, message: &'static str) -> bool {
    if *compte.connecte.peek() {
        return true;
    }
    ouvrir(Couche::Invite(message));
    false
}

/// À appeler par chaque écran social : suit la session et charge abonnements et signalements.
pub fn use_social() -> Compte {
    let compte = crate::compte::use_compte();
    use_effect(move || {
        let connecte = *compte.connecte.read();
        let id = compte.id();
        let cle = if connecte { id } else { None };
        if SESSION.peek().as_ref() == Some(&cle) {
            return;
        }
        *SESSION.write() = Some(cle.clone());
        DEMANDEES.with(|d| d.borrow_mut().clear());
        ENGAGEMENT.write().clear();
        SUIVIS.write().clear();
        SIGNALES.write().clear();
        BLOQUES.write().clear();
        *SUIVIS_CHARGES.write() = false;
        *ACTIVITE_NOUVELLE.write() = false;
        if FIL.peek().pour.as_ref() != Some(&cle) {
            let generation = FIL.peek().generation + 1;
            *FIL.write() = Fil { generation, ..Fil::default() };
        }
        if cle.is_some() {
            spawn_forever(async move {
                if let Ok(v) = appeler(Methode::Get, "/api/social/follows", None, None).await {
                    let liste: HashSet<String> = v.get("following").and_then(Value::as_array).map(|a| a.iter().filter_map(|x| x.as_str().map(str::to_owned)).collect()).unwrap_or_default();
                    *SUIVIS.write() = liste;
                }
                *SUIVIS_CHARGES.write() = true;
                if let Ok(v) = appeler(Methode::Get, "/api/social/reports", None, None).await {
                    let mut s = SIGNALES.write();
                    for x in v.get("targets").and_then(Value::as_array).into_iter().flatten() {
                        if let Some(t) = x.as_str() {
                            s.insert(t.to_owned());
                        }
                    }
                }
                charger_bloques().await;
                verifier_activite().await;
            });
        }
    });
    compte
}

/// Point rouge : une activité plus récente que la dernière consultation des notifications.
pub async fn verifier_activite() {
    let Ok(v) = appeler(Methode::Get, "/api/social/activity", None, None).await else { return };
    let plus_recente = v.get("activity").and_then(Value::as_array).into_iter().flatten().filter_map(|a| a.get("createdAt").and_then(Value::as_str)).map(date_ms).fold(0.0, f64::max);
    let lue = stockage().and_then(|s| s.get_item(CLE_ACTIVITE_LUE).ok().flatten()).and_then(|t| t.parse::<f64>().ok()).unwrap_or(0.0);
    *ACTIVITE_NOUVELLE.write() = plus_recente > lue;
}

pub fn activite_lue(jusqu_a: f64) {
    if let Some(s) = stockage() {
        let _ = s.set_item(CLE_ACTIVITE_LUE, &format!("{jusqu_a}"));
    }
    *ACTIVITE_NOUVELLE.write() = false;
}

/// Demande les compteurs réels des cibles pas encore connues (regroupées par 60).
pub fn demander_engagement(cibles: impl IntoIterator<Item = String>) {
    let nouvelles: Vec<String> = DEMANDEES.with(|d| {
        let mut d = d.borrow_mut();
        cibles.into_iter().filter(|c| d.insert(c.clone())).collect()
    });
    if nouvelles.is_empty() {
        return;
    }
    EN_ATTENTE.with(|e| e.borrow_mut().extend(nouvelles));
    if ENVOI_PREVU.with(|p| p.replace(true)) {
        return;
    }
    spawn_forever(async move {
        dormir(60).await;
        ENVOI_PREVU.with(|p| *p.borrow_mut() = false);
        let lot: Vec<String> = EN_ATTENTE.with(|e| std::mem::take(&mut *e.borrow_mut()));
        for morceau in lot.chunks(60) {
            let chemin = format!("/api/social/engagement?targets={}", encoder(&morceau.join(",")));
            match appeler(Methode::Get, &chemin, None, None).await {
                Ok(v) => {
                    if let Some(m) = v.get("engagement").and_then(Value::as_object) {
                        let mut e = ENGAGEMENT.write();
                        for (cible, valeur) in m {
                            e.insert(cible.clone(), Engagement::lire(valeur));
                        }
                    }
                }
                Err(_) => DEMANDEES.with(|d| {
                    let mut d = d.borrow_mut();
                    for c in morceau {
                        d.remove(c);
                    }
                }),
            }
        }
    });
}

/// Redemande les compteurs (tirer pour rafraîchir).
pub fn rafraichir_engagement(cibles: Vec<String>) {
    DEMANDEES.with(|d| {
        let mut d = d.borrow_mut();
        for c in &cibles {
            d.remove(c);
        }
    });
    demander_engagement(cibles);
}

pub fn engagement(cible: &str) -> Engagement {
    ENGAGEMENT.read().get(cible).cloned().unwrap_or_default()
}

fn erreur(e: &ErreurApi, defaut: &str) -> String {
    if e.hors_ligne() { "Serveur indisponible. Réessayez quand la connexion revient.".into() } else if e.message.is_empty() { defaut.into() } else { e.message.clone() }
}

/// J’aime (ou plus) ; `force` impose l’état (double toucher : toujours aimer).
pub fn aimer(compte: Compte, cible: String, force: Option<bool>) {
    if !exiger_compte(&compte, "Connectez-vous pour aimer une publication.") {
        return;
    }
    let avant = ENGAGEMENT.peek().get(&cible).cloned().unwrap_or_default();
    let voulu = force.unwrap_or(!avant.liked);
    if avant.liked == voulu {
        return;
    }
    {
        let mut e = ENGAGEMENT.write();
        let x = e.entry(cible.clone()).or_default();
        x.liked = voulu;
        x.likes = if voulu { x.likes + 1 } else { x.likes.saturating_sub(1) };
    }
    spawn_forever(async move {
        let csrf = compte.csrf();
        let r = if voulu {
            appeler(Methode::Post, "/api/social/likes", Some(&json!({ "target": cible })), csrf.as_deref()).await
        } else {
            appeler(Methode::Delete, &format!("/api/social/likes?target={}", encoder(&cible)), None, csrf.as_deref()).await
        };
        match r {
            Ok(v) => {
                ENGAGEMENT.write().insert(cible, Engagement::lire(&v));
            }
            Err(e) => {
                let mut m = ENGAGEMENT.write();
                let x = m.entry(cible).or_default();
                x.liked = !voulu;
                x.likes = if voulu { x.likes.saturating_sub(1) } else { x.likes + 1 };
                drop(m);
                toast(erreur(&e, "J’aime impossible pour le moment."));
            }
        }
    });
}

pub fn ajuster_commentaires(cible: &str, delta: i64) {
    let mut e = ENGAGEMENT.write();
    let x = e.entry(cible.to_owned()).or_default();
    x.comments = (x.comments as i64 + delta).max(0) as u64;
}

/// Suivre ou ne plus suivre `user:<id>` ou `country:<CC>`.
pub fn suivre(compte: Compte, cible: String) {
    if !exiger_compte(&compte, "Connectez-vous pour suivre un compte.") {
        return;
    }
    let voulu = !SUIVIS.peek().contains(&cible);
    if voulu { SUIVIS.write().insert(cible.clone()) } else { SUIVIS.write().remove(&cible) };
    spawn_forever(async move {
        let csrf = compte.csrf();
        let r = if voulu {
            appeler(Methode::Post, "/api/social/follows", Some(&json!({ "target": cible })), csrf.as_deref()).await
        } else {
            appeler(Methode::Delete, &format!("/api/social/follows?target={}", encoder(&cible)), None, csrf.as_deref()).await
        };
        if let Err(e) = r {
            if voulu { SUIVIS.write().remove(&cible) } else { SUIVIS.write().insert(cible) };
            toast(erreur(&e, "Abonnement impossible pour le moment."));
        }
    });
}

/// Signale un contenu ; il est masqué aussitôt pour la personne qui signale.
pub fn signaler(compte: Compte, cible: String, motif: &'static str) {
    if !exiger_compte(&compte, "Connectez-vous pour signaler un contenu.") {
        return;
    }
    SIGNALES.write().insert(cible.clone());
    spawn_forever(async move {
        let r = appeler(Methode::Post, "/api/social/reports", Some(&json!({ "target": cible, "reason": motif })), compte.csrf().as_deref()).await;
        match r {
            Ok(_) => toast(if cible.starts_with("user:") { "Merci. Ce compte est masqué pour vous et sera examiné." } else { "Merci. Ce contenu est masqué pour vous et sera examiné." }),
            Err(e) => {
                // « Ce contenu n’existe plus » : il reste masqué ; sinon on le réaffiche.
                if !e.message.contains("n’existe plus") {
                    SIGNALES.write().remove(&cible);
                }
                toast(erreur(&e, "Signalement impossible pour le moment."));
            }
        }
    });
}

pub fn masque(cible: &str, auteur: Option<&str>) -> bool {
    let s = SIGNALES.read();
    let b = BLOQUES.read();
    s.contains(cible) || auteur.is_some_and(|a| s.contains(&format!("user:{a}")) || b.contains(a))
}

/// Comptes bloqués de la session (`GET /api/v2/blocages`) ; sans réponse, la liste reste telle quelle.
pub async fn charger_bloques() {
    if let Ok(v) = appeler(Methode::Get, "/api/v2/blocages", None, None).await {
        let ids: HashSet<String> = v.get("comptes").and_then(Value::as_array).into_iter().flatten().filter_map(|c| c.get("id").and_then(Value::as_str).map(str::to_owned)).collect();
        *BLOQUES.write() = ids;
    }
}

/// `GET` d’une route nouvelle (`/api/v2/…`, avec le profil des auteurs) ; un serveur qui ne la
/// connaît pas encore (404) est relu par la route existante, de même forme.
pub async fn lire_v2(nouvelle: &str, existante: &str) -> Result<Value, ErreurApi> {
    match appeler(Methode::Get, nouvelle, None, None).await {
        Err(e) if e.statut == 404 => appeler(Methode::Get, existante, None, None).await,
        r => r,
    }
}

/// Stories actives de la communauté ; gardées sur l’appareil pour l’affichage hors ligne.
pub async fn charger_stories() {
    let Ok(v) = lire_v2("/api/v2/stories", "/api/social/stories").await else {
        if STORIES.peek().is_none() {
            *STORIES.write() = Some(Vec::new());
        }
        return;
    };
    let brutes: Vec<Value> = v.get("stories").and_then(Value::as_array).cloned().unwrap_or_default();
    if let Some(s) = stockage() {
        // Clé de l’application actuelle : la forme exacte de `GET /api/social/stories`.
        let telles_quelles: Vec<Value> = brutes
            .iter()
            .cloned()
            .map(|mut x| {
                if let Some(m) = x.as_object_mut() {
                    m.remove("authorUsername");
                    m.remove("authorPhotoUrl");
                }
                x
            })
            .collect();
        let _ = s.set_item(CLE_STORIES, &Value::Array(telles_quelles).to_string());
    }
    let liste = brutes.into_iter().filter_map(|x| serde_json::from_value::<Story>(x).ok()).map(Rc::new).collect();
    *STORIES.write() = Some(liste);
}

/// Page suivante du fil des comptes ; la première quand `depuis_le_debut`.
pub async fn charger_fil(depuis_le_debut: bool) {
    let (curseur, pour, generation) = {
        let f = FIL.peek();
        if f.en_cours || (f.fini && !depuis_le_debut) {
            return;
        }
        (if depuis_le_debut { None } else { f.curseur.clone() }, SESSION.peek().clone(), f.generation)
    };
    FIL.write().en_cours = true;
    let mut chemin = "/api/v2/fil?limit=10".to_owned();
    if let Some(c) = &curseur {
        chemin.push_str(&format!("&before={}", encoder(c)));
    }
    let resultat = appeler(Methode::Get, &chemin, None, None).await;
    if FIL.peek().generation != generation {
        return;
    }
    let mut f = FIL.write();
    f.en_cours = false;
    f.pour = pour;
    match resultat {
        Ok(v) => {
            let posts: Vec<Rc<Post>> = v.get("posts").and_then(Value::as_array).into_iter().flatten().filter_map(|p| serde_json::from_value::<Post>(p.clone()).ok()).map(Rc::new).collect();
            if depuis_le_debut {
                f.posts = posts;
                f.auto = f.auto.max(PAR_PAGE);
            } else {
                for p in posts {
                    if !f.posts.iter().any(|x| x.id == p.id) {
                        f.posts.push(p);
                    }
                }
            }
            f.curseur = v.get("next").and_then(Value::as_str).map(str::to_owned);
            f.fini = !v.get("hasMore").and_then(Value::as_bool).unwrap_or(false) || f.curseur.is_none();
            f.hors_ligne = false;
        }
        Err(e) => {
            // Hors ligne ou serveur sans ce fil : les comptes pays restent visibles.
            f.fini = true;
            f.hors_ligne = e.hors_ligne();
        }
    }
    if f.fini && f.auto == 0 {
        f.auto = PAR_PAGE;
    }
}

/// Une publication seule : d’abord dans le fil déjà chargé, sinon au serveur.
pub async fn publication(id: &str) -> Result<Rc<Post>, String> {
    if let Some(p) = FIL.peek().posts.iter().find(|p| p.id == id) {
        return Ok(p.clone());
    }
    match appeler(Methode::Get, &format!("/api/v2/publications/{}", encoder(id)), None, None).await {
        Ok(v) => v.get("post").and_then(|p| serde_json::from_value::<Post>(p.clone()).ok()).map(Rc::new).ok_or_else(|| "Réponse invalide du serveur.".into()),
        Err(e) if e.statut == 404 => Err("Cette publication n’existe pas ou plus.".into()),
        Err(e) => Err(erreur(&e, "Publication indisponible.")),
    }
}

/// Supprime sa propre publication.
pub fn supprimer_publication(compte: Compte, id: String) {
    spawn_forever(async move {
        match appeler(Methode::Delete, &format!("/api/social/posts/{}", encoder(&id)), None, compte.csrf().as_deref()).await {
            Ok(_) => {
                FIL.write().posts.retain(|p| p.id != id);
                toast("Publication supprimée.");
            }
            Err(e) => toast(erreur(&e, "Suppression impossible.")),
        }
    });
}

/// Supprime sa propre story.
pub async fn supprimer_story(compte: Compte, id: String) -> bool {
    match appeler(Methode::Delete, &format!("/api/social/stories/{}", encoder(&id)), None, compte.csrf().as_deref()).await {
        Ok(_) => {
            if let Some(l) = STORIES.write().as_mut() {
                l.retain(|s| s.id != id);
            }
            true
        }
        Err(e) => {
            toast(erreur(&e, "Suppression impossible."));
            false
        }
    }
}

/// Partage (feuille du système, sinon copie du lien).
pub fn partager(titre: &str, chemin: &str) {
    let Some(fenetre) = web_sys::window() else { return };
    let adresse = format!("{}{}", fenetre.location().origin().unwrap_or_default(), chemin);
    let navigateur = fenetre.navigator();
    let donnees = js_sys::Object::new();
    let _ = js_sys::Reflect::set(&donnees, &"title".into(), &titre.into());
    let _ = js_sys::Reflect::set(&donnees, &"url".into(), &adresse.as_str().into());
    let partage = js_sys::Reflect::get(&navigateur, &"share".into()).ok().and_then(|p| wasm_bindgen::JsCast::dyn_into::<js_sys::Function>(p).ok());
    match partage {
        Some(p) => {
            let _ = p.call1(&navigateur, &donnees);
        }
        None => {
            let _ = navigateur.clipboard().write_text(&adresse);
            toast("Lien copié");
        }
    }
}
