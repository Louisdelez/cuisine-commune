//! Modifier le profil (maquette 31) : photo de profil, nom, nom d’utilisateur et bio.
//! « Annuler » à gauche, « OK » à droite ; la photo choisie est recadrée au carré (1 080 px au plus)
//! dans le navigateur avant l’envoi, puis contrôlée par le serveur comme les publications.
use super::{charger, message, ranger, retoucher, revenir, Avatar, PROFILS};
use crate::api::{appeler, Methode};
use crate::social::{toast, use_social};
use crate::Route;
use dioxus::prelude::*;
use serde_json::{json, Map, Value};
use wasm_bindgen::{JsCast, JsValue};
use wasm_bindgen_futures::JsFuture;

const BIO_MAX: usize = 150;

/// Nom d’utilisateur proposé à partir du nom (« Anne-Sophie Müller » → « anne.sophie.muller »).
pub fn suggestion(nom: &str) -> String {
    let decompose = String::from(js_sys::JsString::from(nom).normalize("NFD"));
    let mut sortie = String::new();
    for c in decompose.chars().filter(|c| !('\u{300}'..='\u{36f}').contains(c)).flat_map(char::to_lowercase) {
        if c.is_ascii_alphanumeric() || c == '_' {
            sortie.push(c);
        } else if !sortie.is_empty() && !sortie.ends_with('.') {
            sortie.push('.');
        }
    }
    let s: String = sortie.trim_matches('.').chars().take(30).collect();
    s.trim_end_matches('.').to_owned()
}

#[component]
pub fn ModifierProfil() -> Element {
    let compte = use_social();
    let navigateur = use_navigator();
    let id = compte.id().filter(|i| i != "guest");
    let connecte = *compte.connecte.read();
    let demande = id.clone().map(|i| format!("user:{i}")).unwrap_or_default();
    let mut nom = use_signal(String::new);
    let mut pseudo = use_signal(String::new);
    let mut bio = use_signal(String::new);
    let mut rempli = use_signal(|| false);
    let mut erreur = use_signal(|| None::<String>);
    let mut occupe = use_signal(|| false);
    let mut photo_en_cours = use_signal(|| false);

    let d = demande.clone();
    use_effect(use_reactive!(|d| {
        if d.is_empty() {
            return;
        }
        let d = d.clone();
        spawn(async move {
            let _ = charger(&d).await;
        });
    }));
    let infos = PROFILS.read().get(&demande).cloned();
    if let Some(i) = infos.as_ref() {
        if !*rempli.peek() {
            rempli.set(true);
            let n = i.name.clone().or_else(|| compte.nom()).unwrap_or_default();
            pseudo.set(i.username.clone().unwrap_or_else(|| suggestion(&n)));
            nom.set(n);
            bio.set(i.bio.clone());
        }
    }

    if !connecte || id.is_none() {
        return rsx! {
            crate::Haut { titre: "Modifier le profil", retour: true }
            div { class: "message-plein",
                p { "Connectez-vous pour choisir votre photo, votre nom d’utilisateur et votre bio." }
                Link { to: Route::Connexion {}, class: "btn p big", "Se connecter" }
            }
        };
    }

    let enregistrer = move |_| {
        if *occupe.peek() {
            return;
        }
        let Some(i) = PROFILS.peek().get(&demande).cloned() else { return };
        let mut corps = Map::new();
        let n = nom.peek().trim().to_owned();
        let p = pseudo.peek().trim().trim_start_matches('@').to_lowercase();
        let b = bio.peek().trim().to_owned();
        if n.is_empty() {
            erreur.set(Some("Le nom est requis.".into()));
            return;
        }
        if Some(&n) != i.name.as_ref() {
            corps.insert("name".into(), n.into());
        }
        if !p.is_empty() && Some(&p) != i.username.as_ref() {
            corps.insert("username".into(), p.into());
        } else if p.is_empty() && i.username.is_some() {
            erreur.set(Some("Le nom d’utilisateur est requis.".into()));
            return;
        }
        if b != i.bio {
            corps.insert("bio".into(), b.into());
        }
        if corps.is_empty() {
            revenir(navigateur);
            return;
        }
        occupe.set(true);
        erreur.set(None);
        spawn(async move {
            let r = appeler(Methode::Put, "/api/v2/profil", Some(&Value::Object(corps)), compte.csrf().as_deref()).await;
            occupe.set(false);
            match r {
                Ok(v) => {
                    if let Ok(nouveau) = serde_json::from_value(v) {
                        ranger(None, nouveau);
                    }
                    // Le nom du compte (fil, commentaires) se met à jour à la prochaine vérification.
                    compte.reessayer();
                    toast("Profil enregistré.");
                    revenir(navigateur);
                }
                Err(e) => erreur.set(Some(message(&e, "Enregistrement impossible pour le moment."))),
            }
        });
    };

    let choisir = move |e: FormEvent| {
        let Some(fichier) = e.files().into_iter().next() else { return };
        if *photo_en_cours.peek() {
            return;
        }
        photo_en_cours.set(true);
        let cible = format!("user:{}", compte.id().unwrap_or_default());
        spawn(async move {
            let resultat = async {
                let octets = fichier.read_bytes().await.map_err(|_| "Cette image n’a pas pu être lue.".to_owned())?;
                let donnees = recadrer(&octets).await?;
                appeler(Methode::Put, "/api/v2/profil/photo", Some(&json!({ "photoDataUrl": donnees })), compte.csrf().as_deref())
                    .await
                    .map_err(|e| message(&e, "Photo refusée."))
            }
            .await;
            photo_en_cours.set(false);
            match resultat {
                Ok(v) => {
                    let url = v.get("photoUrl").and_then(Value::as_str).map(str::to_owned);
                    retoucher(&cible, |i| i.photo_url = url.clone());
                    toast("Photo de profil mise à jour.");
                }
                Err(m) => toast(m),
            }
        });
    };

    let retirer = move |_| {
        let cible = format!("user:{}", compte.id().unwrap_or_default());
        spawn(async move {
            match appeler(Methode::Delete, "/api/v2/profil/photo", None, compte.csrf().as_deref()).await {
                Ok(_) => {
                    retoucher(&cible, |i| i.photo_url = None);
                    toast("Photo de profil retirée.");
                }
                Err(e) => toast(message(&e, "Action impossible pour le moment.")),
            }
        });
    };

    let photo = infos.as_ref().and_then(|i| i.photo_url.clone());
    let n_bio = bio.read().chars().count();
    rsx! {
        div { class: "profil modifier",
            header { class: "profil-barre texte",
                button { class: "lien-texte discret", r#type: "button", onclick: move |_| revenir(navigateur), "Annuler" }
                h1 { "Modifier le profil" }
                button { class: "lien-texte", r#type: "button", "data-ok": "", disabled: occupe() || infos.is_none(), onclick: enregistrer, if occupe() { "…" } else { "OK" } }
            }
            div { class: "defile",
                div { class: "modifier-photo",
                    Avatar { photo: photo.clone(), nom: nom(), classe: "moyen-grand" }
                    label { class: "lien-texte", "data-modifier-photo": "",
                        if photo_en_cours() { "Envoi de la photo…" } else { "Modifier la photo" }
                        input { r#type: "file", accept: "image/jpeg,image/png,image/webp,image/*", class: "cache", disabled: photo_en_cours(), onchange: choisir }
                    }
                    if photo.is_some() {
                        button { class: "lien-texte discret", r#type: "button", onclick: retirer, "Retirer la photo" }
                    }
                }
                form { class: "compte-formulaire modifier-champs", onsubmit: move |e: FormEvent| e.prevent_default(),
                    label { class: "champ",
                        span { "Nom" }
                        input { r#type: "text", name: "name", autocomplete: "name", maxlength: "60", required: true, value: "{nom}", oninput: move |e| nom.set(e.value()) }
                    }
                    label { class: "champ",
                        span { "Nom d’utilisateur" }
                        input { r#type: "text", name: "username", autocomplete: "username", autocapitalize: "none", spellcheck: "false", maxlength: "30", value: "{pseudo}",
                            oninput: move |e| pseudo.set(e.value().to_lowercase()) }
                    }
                    label { class: "champ",
                        span { "Bio" }
                        textarea { name: "bio", rows: "3", maxlength: "{BIO_MAX}", value: "{bio}", oninput: move |e| bio.set(e.value()) }
                        small { class: "compteur-bio", "{n_bio}/{BIO_MAX}" }
                    }
                    if let Some(e) = erreur() { p { class: "compte-erreur", role: "alert", "{e}" } }
                    p { class: "muted note-profil", "Votre nom, votre nom d’utilisateur, votre bio et votre photo sont visibles par tous sur votre profil." }
                }
            }
        }
    }
}

/// Recadre l’image au carré (centre), 1 080 px de côté au plus, en JPEG.
async fn recadrer(octets: &[u8]) -> Result<String, String> {
    let illisible = || "Cette image n’a pas pu être lue.".to_owned();
    let fenetre = web_sys::window().ok_or_else(illisible)?;
    let tableau = js_sys::Uint8Array::from(octets);
    let morceaux = js_sys::Array::of1(&tableau);
    let constructeur: js_sys::Function = js_sys::Reflect::get(&fenetre, &"Blob".into()).map_err(|_| illisible())?.dyn_into().map_err(|_| illisible())?;
    let blob = js_sys::Reflect::construct(&constructeur, &js_sys::Array::of1(&morceaux)).map_err(|_| illisible())?;
    let creer: js_sys::Function = js_sys::Reflect::get(&fenetre, &"createImageBitmap".into()).map_err(|_| illisible())?.dyn_into().map_err(|_| illisible())?;
    let promesse: js_sys::Promise = creer.call1(&fenetre, &blob).map_err(|_| illisible())?.dyn_into().map_err(|_| illisible())?;
    let image = JsFuture::from(promesse).await.map_err(|_| illisible())?;
    let dimension = |nom: &str| js_sys::Reflect::get(&image, &nom.into()).ok().and_then(|v| v.as_f64()).unwrap_or(0.0);
    let (largeur, hauteur) = (dimension("width"), dimension("height"));
    if largeur < 1.0 || hauteur < 1.0 {
        return Err(illisible());
    }
    let cote = largeur.min(hauteur);
    let sortie = cote.min(1080.0).round();
    let document = fenetre.document().ok_or_else(illisible)?;
    let canevas: web_sys::HtmlCanvasElement = document.create_element("canvas").map_err(|_| illisible())?.dyn_into().map_err(|_| illisible())?;
    canevas.set_width(sortie as u32);
    canevas.set_height(sortie as u32);
    let contexte = canevas.get_context("2d").ok().flatten().ok_or_else(illisible)?;
    let dessiner: js_sys::Function = js_sys::Reflect::get(&contexte, &"drawImage".into()).map_err(|_| illisible())?.dyn_into().map_err(|_| illisible())?;
    let arguments = js_sys::Array::new();
    arguments.push(&image);
    for v in [(largeur - cote) / 2.0, (hauteur - cote) / 2.0, cote, cote, 0.0, 0.0, sortie, sortie] {
        arguments.push(&JsValue::from_f64(v));
    }
    dessiner.apply(&contexte, &arguments).map_err(|_| illisible())?;
    if let Ok(fermer) = js_sys::Reflect::get(&image, &"close".into()).and_then(|f| f.dyn_into::<js_sys::Function>().map_err(JsValue::from)) {
        let _ = fermer.call0(&image);
    }
    for qualite in [0.88, 0.7, 0.5] {
        let donnees = canevas.to_data_url_with_type_and_encoder_options("image/jpeg", &JsValue::from_f64(qualite)).map_err(|_| illisible())?;
        // 2 Mo au plus après décodage (base64 : 4 caractères pour 3 octets).
        if donnees.len() * 3 / 4 < 2 * 1024 * 1024 - 1024 {
            return Ok(donnees);
        }
    }
    Err("La photo est trop volumineuse.".into())
}
