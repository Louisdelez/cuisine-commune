//! Morceaux des paramètres liés au profil (maquette 30) : lien « Signalements » réservé à
//! l’administrateur, comptes bloqués ; et l’action « Bloquer / Débloquer » commune au profil.
use super::{ico, message, retoucher, route_de, Avatar, Ligne};
use crate::api::{appeler, encoder, Methode};
use crate::compte::Compte;
use crate::social::{exiger_compte, toast, BLOQUES, SUIVIS};
use crate::Route;
use dioxus::core::spawn_forever;
use dioxus::prelude::*;
use serde_json::{json, Value};

/// L’administrateur (`GET /api/admin/status`), vérifié une fois par session.
pub static ADMIN: GlobalSignal<Option<(String, bool)>> = Signal::global(|| None);

/// Bloque (ou débloque) un compte : abonnements retirés dans les deux sens, ses publications et
/// commentaires masqués pour moi.
pub fn bloquer(compte: Compte, id: String, nom: String, oui: bool) {
    if id.is_empty() || !exiger_compte(&compte, "Connectez-vous pour bloquer un compte.") {
        return;
    }
    if oui {
        let texte = format!("Bloquer {nom} ? Ce compte ne pourra plus vous suivre, et vous ne verrez plus ses publications ni ses commentaires. Il n’en est pas prévenu.");
        if !web_sys::window().and_then(|w| w.confirm_with_message(&texte).ok()).unwrap_or(false) {
            return;
        }
    }
    spawn_forever(async move {
        let cible = format!("user:{id}");
        let csrf = compte.csrf();
        let r = if oui {
            appeler(Methode::Post, "/api/v2/blocages", Some(&json!({ "target": cible })), csrf.as_deref()).await
        } else {
            appeler(Methode::Delete, &format!("/api/v2/blocages?target={}", encoder(&cible)), None, csrf.as_deref()).await
        };
        match r {
            Ok(_) => {
                if oui {
                    BLOQUES.write().insert(id.clone());
                    SUIVIS.write().remove(&cible);
                } else {
                    BLOQUES.write().remove(&id);
                }
                retoucher(&cible, |i| {
                    i.blocked = oui;
                    if oui && i.viewer_follows {
                        i.viewer_follows = false;
                        i.followers = i.followers.saturating_sub(1);
                    }
                });
                toast(if oui { "Compte bloqué." } else { "Compte débloqué." });
            }
            Err(e) => toast(message(&e, "Action impossible pour le moment.")),
        }
    });
}

/// Ligne « Signalements » des paramètres, seulement pour l’administrateur.
#[component]
pub fn LienSignalements() -> Element {
    let compte = crate::compte::use_compte();
    let id = if *compte.connecte.read() { compte.id() } else { None };
    let i2 = id.clone();
    use_effect(use_reactive!(|i2| {
        let Some(id) = i2.clone() else { return };
        if ADMIN.peek().as_ref().is_some_and(|(qui, _)| *qui == id) {
            return;
        }
        spawn(async move {
            if let Ok(v) = appeler(Methode::Get, "/api/admin/status", None, None).await {
                *ADMIN.write() = Some((id, v.get("admin").and_then(Value::as_bool).unwrap_or(false)));
            }
        });
    }));
    let admin = id.is_some() && ADMIN.read().as_ref().is_some_and(|(qui, a)| *a && Some(qui) == id.as_ref());
    if !admin {
        return rsx! {};
    }
    rsx! {
        li { Link { to: Route::Moderation {}, class: "reglage", "data-signalements": "", {ico("bouclier")} span { class: "libelle", "Signalements" } {ico("suivant")} } }
    }
}

/// Ligne « Comptes bloqués » : la liste s’ouvre sur place, avec « Débloquer ».
#[component]
pub fn ComptesBloques() -> Element {
    // Charge aussi abonnements et comptes bloqués de la session (page ouverte directement).
    let compte = crate::social::use_social();
    let etat = use_context::<crate::Etat>();
    let mut ouvert = use_signal(|| false);
    let mut liste = use_signal(|| None::<Result<Vec<Ligne>, String>>);
    if !*compte.connecte.read() {
        return rsx! {};
    }
    let n = BLOQUES.read().len();
    let ids = BLOQUES.read().clone();
    let meta = etat.meta.read().clone();
    rsx! {
        li {
            button { class: "reglage", "aria-expanded": "{ouvert()}", "data-comptes-bloques": "",
                onclick: move |_| {
                    let ouvrir = !ouvert();
                    ouvert.set(ouvrir);
                    if ouvrir {
                        spawn(async move {
                            match appeler(Methode::Get, "/api/v2/blocages", None, None).await {
                                Ok(v) => {
                                    let l: Vec<Ligne> = v.get("comptes").and_then(Value::as_array).into_iter().flatten().filter_map(|c| serde_json::from_value(c.clone()).ok()).collect();
                                    *BLOQUES.write() = l.iter().filter_map(|c| c.id.clone()).collect();
                                    liste.set(Some(Ok(l)));
                                }
                                Err(e) => liste.set(Some(Err(message(&e, "Liste indisponible.")))),
                            }
                        });
                    }
                },
                {ico("interdit")} span { class: "libelle", "Comptes bloqués" } span { class: "valeur", "{n}" } {ico(if ouvert() { "chevron_bas" } else { "suivant" })}
            }
            if ouvert() {
                div { class: "bloques",
                    match liste() {
                        None => rsx! { p { class: "muted", "Chargement…" } },
                        Some(Err(e)) => rsx! { p { class: "muted", "{e}" } },
                        Some(Ok(l)) => {
                            let visibles: Vec<Ligne> = l.into_iter().filter(|c| c.id.as_ref().is_some_and(|i| ids.contains(i))).collect();
                            if visibles.is_empty() {
                                rsx! { p { class: "muted", "Aucun compte bloqué." } }
                            } else {
                                rsx! {
                                    for c in visibles {
                                        {
                                            let nom = c.username.clone().or(c.name.clone()).unwrap_or_default();
                                            let id = c.id.clone().unwrap_or_default();
                                            rsx! {
                                                div { key: "{id}", class: "ligne-sociale", "data-bloque": "{id}",
                                                    Link { to: route_de(&c.target, meta.as_deref()), Avatar { photo: c.photo_url.clone(), nom: nom.clone(), classe: "moyen" } }
                                                    p { class: "tx", b { "{nom}" } if c.username.is_some() { br {} small { "{c.name.clone().unwrap_or_default()}" } } }
                                                    button { class: "btn g", onclick: { let (i, n) = (id.clone(), nom.clone()); move |_| bloquer(compte, i.clone(), n.clone(), false) }, "Débloquer" }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
