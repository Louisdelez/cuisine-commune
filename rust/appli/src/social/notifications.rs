//! Notifications (maquette 12) : J’aime, commentaires et nouveaux abonnés, groupés par période,
//! « Suivre » directement sur la ligne, vignette de la publication à droite. Le point rouge du
//! cœur disparaît une fois lues.
use super::couches::{ouvrir, Couche, Couches};
use super::etat::{activite_lue, date_ms, suivre, use_social, SUIVIS};
use super::icones::ico;
use super::pays::{court, initiale, maintenant};
use crate::{Haut, Route};
use dioxus::prelude::*;
use serde::Deserialize;
use serde_json::Value;

#[derive(Clone, Debug, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
struct Activite {
    #[serde(rename = "type")]
    genre: String,
    actor_id: String,
    actor_name: String,
    /// Photo de profil de la personne (`GET /api/v2/activite`).
    #[serde(default)]
    actor_photo_url: Option<String>,
    #[serde(default)]
    post_id: Option<String>,
    #[serde(default)]
    photo_url: Option<String>,
    #[serde(default)]
    body: Option<String>,
    created_at: String,
}

fn periode(date: f64, maintenant: f64) -> &'static str {
    let minuit = js_sys::Date::new(&maintenant.into());
    minuit.set_hours(0);
    minuit.set_minutes(0);
    minuit.set_seconds(0);
    minuit.set_milliseconds(0);
    let debut = minuit.get_time();
    if date >= debut {
        "Aujourd’hui"
    } else if date >= debut - 86_400_000.0 {
        "Hier"
    } else if date >= debut - 6.0 * 86_400_000.0 {
        "Cette semaine"
    } else if date >= debut - 29.0 * 86_400_000.0 {
        "Ce mois-ci"
    } else {
        "Plus tôt"
    }
}

#[component]
pub fn Notifications() -> Element {
    let compte = use_social();
    let mut liste = use_signal(|| None::<Result<Vec<Activite>, String>>);
    let connecte = *compte.connecte.read();
    use_effect(move || {
        if !*compte.connecte.read() {
            return;
        }
        spawn(async move {
            match super::etat::lire_v2("/api/v2/activite", "/api/social/activity").await {
                Ok(v) => {
                    let l: Vec<Activite> = v.get("activity").and_then(Value::as_array).into_iter().flatten().filter_map(|a| serde_json::from_value(a.clone()).ok()).collect();
                    activite_lue(l.iter().map(|a| date_ms(&a.created_at)).fold(0.0, f64::max).max(maintenant()));
                    liste.set(Some(Ok(l)));
                }
                Err(e) => liste.set(Some(Err(e.message))),
            }
        });
    });
    let maintenant = maintenant();
    let suivis = SUIVIS.read().clone();
    let contenu = if !connecte {
        rsx! {
            div { class: "message-plein",
                span { class: "rond-icone", {ico("coeur", "")} }
                h2 { "Activité sur vos publications" }
                p { "Connectez-vous pour voir qui aime ou commente vos publications, et qui commence à vous suivre." }
                button { class: "btn p", onclick: move |_| ouvrir(Couche::Invite("Connectez-vous pour voir votre activité.")), "Se connecter" }
            }
        }
    } else {
        match liste.read().clone() {
            None => rsx! { p { class: "attente", "Chargement…" } },
            Some(Err(e)) => rsx! { div { class: "message-plein", {ico("avertissement", "")} h2 { "Notifications indisponibles" } p { "{e}" } } },
            Some(Ok(l)) if l.is_empty() => rsx! {
                div { class: "message-plein",
                    span { class: "rond-icone", {ico("coeur", "")} }
                    h2 { "Activité sur vos publications" }
                    p { "Quand quelqu’un aime ou commente vos publications, ou commence à vous suivre, vous le verrez ici." }
                }
            },
            Some(Ok(l)) => {
                let mut sections: Vec<(&'static str, Vec<Activite>)> = Vec::new();
                for a in l {
                    let p = periode(date_ms(&a.created_at), maintenant);
                    match sections.last_mut() {
                        Some((q, v)) if *q == p => v.push(a),
                        _ => sections.push((p, vec![a])),
                    }
                }
                rsx! {
                    for (titre, v) in sections {
                        h2 { key: "{titre}", class: "notif-periode", "{titre}" }
                        for (i, a) in v.into_iter().enumerate() {
                            {
                                let cible = format!("user:{}", a.actor_id);
                                let suivi = suivis.contains(&cible);
                                let texte = match a.genre.as_str() {
                                    "like" => " a aimé votre publication. ".to_owned(),
                                    "follow" => " a commencé à vous suivre. ".to_owned(),
                                    _ => format!(" a commenté : {} ", a.body.clone().unwrap_or_default()),
                                };
                                rsx! {
                                    div { key: "{titre}-{i}", class: "ligne-sociale notification", "data-activite": "{a.genre}",
                                        {
                                            let photo = crate::profil::photo_membre(&a.actor_id, a.actor_photo_url.as_ref());
                                            rsx! {
                                                Link { to: Route::ProfilCompte { compte: a.actor_id.clone() }, class: "av", "aria-label": "Profil de {a.actor_name}",
                                                    style: crate::profil::fond_photo(photo.as_ref()), "data-photo-profil": photo.is_some().then_some(""),
                                                    if photo.is_none() { "{initiale(&a.actor_name)}" }
                                                }
                                            }
                                        }
                                        p { class: "tx", b { Link { to: Route::ProfilCompte { compte: a.actor_id.clone() }, class: "nom-profil", "{a.actor_name}" } } "{texte}" small { "{court(date_ms(&a.created_at), maintenant)}" } }
                                        if a.genre == "follow" {
                                            button { class: if suivi { "btn g" } else { "btn p" }, onclick: move |_| suivre(compte, cible.clone()), if suivi { "Abonné(e)" } else { "Suivre" } }
                                        } else if let (Some(post), Some(photo)) = (a.post_id.clone(), a.photo_url.clone()) {
                                            Link { to: Route::Publication { id: post }, class: "vignette", img { src: "{photo}", alt: "Publication", loading: "lazy" } }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    };
    rsx! {
        div { class: "notifications",
            Haut { titre: "Notifications", retour: true }
            div { class: "defile", {contenu} }
            Couches {}
        }
    }
}
