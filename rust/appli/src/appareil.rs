//! Relecture des données de l’application actuelle sur l’appareil (lecture seule : rien n’est
//! modifié ni supprimé), essais de l’appareil photo et de l’écran allumé.
use serde_json::Value;
use wasm_bindgen::{JsCast, JsValue};
use wasm_bindgen_futures::JsFuture;

/// Les douze emplacements `localStorage` de l’application actuelle (AGENTS.md, invariant 3).
pub const CLES: [&str; 12] = [
    "cuisine.account.context.v1",
    "cuisine.sync.outbox.v1:",
    "cuisine.account.pending-logout.v1",
    "cuisine.account.pending-delete.v1",
    "cuisine.account.deleted-legacy-emails.v1",
    "cuisine.account.cache.v1",
    "meshi.users.v1",
    "meshi.session.v1",
    "meshi.guest.v1",
    "meshi.guest.active",
    "miatlas.social.stories.v1",
    "cuisine.social.seen.v1",
];

#[derive(Clone, PartialEq, Default)]
pub struct Releve {
    /// (clé, présente, taille en caractères)
    pub cles: Vec<(String, bool, usize)>,
    pub compte: Option<String>,
    pub favoris: usize,
    pub semaines: usize,
    pub notes: usize,
    pub changements_en_attente: usize,
    pub invite_favoris: usize,
    pub stories_vues: usize,
}

fn stockage() -> Option<web_sys::Storage> {
    web_sys::window()?.local_storage().ok()?
}

fn lire(cle: &str) -> Option<String> {
    stockage()?.get_item(cle).ok()?
}

fn taille_objet(valeur: &Value, champ: &str) -> usize {
    match valeur.get(champ) {
        Some(Value::Array(a)) => a.len(),
        Some(Value::Object(o)) => o.len(),
        _ => 0,
    }
}

/// Relit les douze emplacements tels quels, sans rien écrire.
pub fn relire() -> Releve {
    let mut releve = Releve::default();
    let Some(s) = stockage() else { return releve };
    let longueur = s.length().unwrap_or(0);
    let toutes: Vec<String> = (0..longueur).filter_map(|i| s.key(i).ok().flatten()).collect();
    for cle in CLES {
        let (presente, taille) = if cle.ends_with(':') {
            let trouvees: Vec<&String> = toutes.iter().filter(|k| k.starts_with(cle)).collect();
            let taille = trouvees.iter().filter_map(|k| lire(k)).map(|v| v.len()).sum();
            if let Some(k) = trouvees.first() {
                if let Some(Value::Array(entrees)) = lire(k).and_then(|v| serde_json::from_str(&v).ok()) {
                    releve.changements_en_attente = entrees.len();
                }
            }
            (!trouvees.is_empty(), taille)
        } else {
            let valeur = lire(cle);
            (valeur.is_some(), valeur.map_or(0, |v| v.len()))
        };
        releve.cles.push((cle.to_owned(), presente, taille));
    }
    if let Some(contexte) = lire("cuisine.account.context.v1").and_then(|v| serde_json::from_str::<Value>(&v).ok()) {
        if let Some(profil) = contexte.get("serverSnapshot") {
            releve.compte = profil.get("name").and_then(Value::as_str).map(str::to_owned);
            releve.favoris = taille_objet(profil, "favorites");
            releve.semaines = taille_objet(profil, "plans");
            releve.notes = taille_objet(profil, "recipeNotes");
        }
    }
    if let Some(invite) = lire("meshi.guest.v1").and_then(|v| serde_json::from_str::<Value>(&v).ok()) {
        releve.invite_favoris = taille_objet(&invite, "favorites");
    }
    if let Some(Value::Array(vues)) = lire("cuisine.social.seen.v1").and_then(|v| serde_json::from_str(&v).ok()) {
        releve.stories_vues = vues.len();
    }
    releve
}

/// Ouvre la caméra arrière dans l’élément `<video id=…>`. Renvoie un message lisible en cas d’échec.
pub async fn ouvrir_camera(video_id: &str) -> Result<(), String> {
    let fenetre = web_sys::window().ok_or("pas de fenêtre")?;
    let medias = fenetre.navigator().media_devices().map_err(|_| "appareil photo indisponible dans ce navigateur")?;
    let contraintes = web_sys::MediaStreamConstraints::new();
    let video = js_sys::Object::new();
    let _ = js_sys::Reflect::set(&video, &"facingMode".into(), &"environment".into());
    contraintes.set_video(&video);
    contraintes.set_audio(&JsValue::FALSE);
    let promesse = medias.get_user_media_with_constraints(&contraintes).map_err(|e| format!("{e:?}"))?;
    let flux: web_sys::MediaStream = JsFuture::from(promesse)
        .await
        .map_err(|_| "accès à l’appareil photo refusé ou impossible : l’appareil photo du téléphone prendra le relais")?
        .dyn_into()
        .map_err(|_| "flux vidéo invalide")?;
    let element: web_sys::HtmlVideoElement = fenetre
        .document()
        .and_then(|d| d.get_element_by_id(video_id))
        .ok_or("élément vidéo absent")?
        .dyn_into()
        .map_err(|_| "élément vidéo invalide")?;
    element.set_src_object(Some(&flux));
    let _ = element.play();
    Ok(())
}

/// Prend une photo depuis la vidéo et renvoie une image JPEG en data URL.
pub fn photographier(video_id: &str) -> Result<String, String> {
    let document = web_sys::window().and_then(|w| w.document()).ok_or("pas de document")?;
    let video: web_sys::HtmlVideoElement = document.get_element_by_id(video_id).ok_or("vidéo absente")?.dyn_into().map_err(|_| "vidéo invalide")?;
    let (largeur, hauteur) = (video.video_width(), video.video_height());
    if largeur == 0 {
        return Err("la caméra n’a pas encore d’image".into());
    }
    let canevas: web_sys::HtmlCanvasElement = document.create_element("canvas").map_err(|_| "canevas")?.dyn_into().map_err(|_| "canevas")?;
    canevas.set_width(largeur);
    canevas.set_height(hauteur);
    let contexte: web_sys::CanvasRenderingContext2d = canevas
        .get_context("2d")
        .ok()
        .flatten()
        .ok_or("contexte 2D")?
        .dyn_into()
        .map_err(|_| "contexte 2D")?;
    contexte.draw_image_with_html_video_element(&video, 0.0, 0.0).map_err(|e| format!("{e:?}"))?;
    canevas.to_data_url_with_type("image/jpeg").map_err(|e| format!("{e:?}"))
}

/// Arrête la caméra (libère le voyant de l’appareil).
pub fn fermer_camera(video_id: &str) {
    let Some(video) = web_sys::window()
        .and_then(|w| w.document())
        .and_then(|d| d.get_element_by_id(video_id))
        .and_then(|e| e.dyn_into::<web_sys::HtmlVideoElement>().ok())
    else {
        return;
    };
    if let Some(flux) = video.src_object() {
        if let Ok(flux) = flux.dyn_into::<web_sys::MediaStream>() {
            for piste in flux.get_tracks().iter() {
                if let Ok(piste) = piste.dyn_into::<web_sys::MediaStreamTrack>() {
                    piste.stop();
                }
            }
        }
    }
    video.set_src_object(None);
}

/// Garde l’écran allumé (API Screen Wake Lock), pour le mode cuisine.
pub async fn garder_ecran_allume() -> Result<(), String> {
    let navigateur = web_sys::window().ok_or("pas de fenêtre")?.navigator();
    let verrou = js_sys::Reflect::get(&navigateur, &"wakeLock".into()).map_err(|_| "indisponible")?;
    if verrou.is_undefined() {
        return Err("écran allumé : non pris en charge par ce navigateur".into());
    }
    let demander: js_sys::Function = js_sys::Reflect::get(&verrou, &"request".into()).map_err(|_| "indisponible")?.dyn_into().map_err(|_| "indisponible")?;
    let promesse: js_sys::Promise = demander.call1(&verrou, &"screen".into()).map_err(|e| format!("{e:?}"))?.dyn_into().map_err(|_| "réponse invalide")?;
    JsFuture::from(promesse).await.map(|_| ()).map_err(|_| "écran allumé refusé (page en arrière-plan ?)".into())
}

/// Repas prévus cette semaine (du lundi au dimanche) dans le compte connecté ou le mode
/// découverte : (jour, moment, identifiant de recette), dans l’ordre.
pub fn creneaux_de_la_semaine() -> Vec<(String, String, String)> {
    let profil = lire("cuisine.account.context.v1")
        .and_then(|v| serde_json::from_str::<Value>(&v).ok())
        .and_then(|c| c.get("serverSnapshot").cloned())
        .or_else(|| lire("meshi.guest.v1").and_then(|v| serde_json::from_str::<Value>(&v).ok()));
    let Some(Value::Object(plans)) = profil.and_then(|p| p.get("plans").cloned()) else { return Vec::new() };
    let aujourdhui = js_sys::Date::new_0();
    let decalage = (aujourdhui.get_day() + 6) % 7; // lundi = 0
    let jour = |n: u32| {
        let d = js_sys::Date::new_with_year_month_day(aujourdhui.get_full_year(), aujourdhui.get_month() as i32, (aujourdhui.get_date() as i32) - decalage as i32 + n as i32);
        format!("{:04}-{:02}-{:02}", d.get_full_year(), d.get_month() + 1, d.get_date())
    };
    let semaine: Vec<String> = (0..7).map(jour).collect();
    let ordre = ["breakfast", "lunch", "snack", "dinner", "dessert"];
    let noms = ["Matin", "Midi", "Goûter", "Soir", "Dessert"];
    let mut sortie = Vec::new();
    for plan in plans.values() {
        let Some(Value::Object(creneaux)) = plan.get("slots") else { continue };
        for (cle, repas) in creneaux {
            let mut parties = cle.split(':');
            let (Some(date), Some(moment)) = (parties.next(), parties.next()) else { continue };
            if !semaine.iter().any(|d| d == date) {
                continue;
            }
            let Some(recette) = repas.get("recipeId").and_then(Value::as_str) else { continue };
            let rang = ordre.iter().position(|m| *m == moment).unwrap_or(9);
            sortie.push((date.to_owned(), rang, noms.get(rang).copied().unwrap_or(moment).to_owned(), recette.to_owned()));
        }
    }
    sortie.sort();
    sortie.into_iter().map(|(d, _, m, r)| (d, m, r)).collect()
}
