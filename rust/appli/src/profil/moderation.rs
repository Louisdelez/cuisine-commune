//! Signalements à traiter (maquette 32), réservés à l’administrateur désigné par la configuration
//! du serveur, comme `ModerationPanel` : « Retirer » efface le contenu pour tout le monde,
//! « Garder » le laisse en ligne. Chaque décision est inscrite dans le journal de modération.
use super::{message, Avatar};
use crate::api::{appeler, Methode};
use crate::social::{toast, use_social, Couches};
use crate::{Haut, Route};
use dioxus::prelude::*;
use serde::Deserialize;
use serde_json::{json, Value};

#[derive(Clone, Debug, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
struct Apercu {
    #[serde(default)]
    author_name: Option<String>,
    #[serde(default)]
    text: Option<String>,
    #[serde(default)]
    photo_url: Option<String>,
}

#[derive(Clone, Debug, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
struct Signalement {
    target: String,
    kind: String,
    reports: u64,
    #[serde(default)]
    reasons: Vec<String>,
    #[serde(default)]
    details: Option<String>,
    #[serde(default)]
    preview: Option<Apercu>,
}

fn genre(kind: &str) -> &'static str {
    match kind {
        "post" => "Publication",
        "comment" => "Commentaire",
        "story" => "Story",
        _ => "Compte",
    }
}

fn motif(code: &str) -> &str {
    match code {
        "inapproprie" => "Contenu choquant ou inapproprié",
        "harcelement" => "Harcèlement ou propos haineux",
        "spam" => "Spam ou arnaque",
        "autre" => "Autre chose",
        autre => autre,
    }
}

#[component]
pub fn Moderation() -> Element {
    let compte = use_social();
    let mut liste = use_signal(|| None::<Result<Vec<Signalement>, String>>);
    let mut admin = use_signal(|| None::<bool>);
    let mut occupe = use_signal(|| None::<String>);
    let connecte = *compte.connecte.read();
    use_effect(move || {
        if !*compte.connecte.read() {
            return;
        }
        spawn(async move {
            let est = appeler(Methode::Get, "/api/admin/status", None, None).await.ok().and_then(|v| v.get("admin").and_then(Value::as_bool)).unwrap_or(false);
            admin.set(Some(est));
            if !est {
                return;
            }
            match appeler(Methode::Get, "/api/admin/reports", None, None).await {
                Ok(v) => liste.set(Some(Ok(v.get("reports").and_then(Value::as_array).into_iter().flatten().filter_map(|r| serde_json::from_value(r.clone()).ok()).collect()))),
                Err(e) => liste.set(Some(Err(message(&e, "Signalements indisponibles.")))),
            }
        });
    });
    let mut decider = move |cible: String, action: &'static str| {
        if action == "retirer" && !web_sys::window().and_then(|w| w.confirm_with_message("Retirer ce contenu pour tout le monde ? Cette action est définitive.").ok()).unwrap_or(false) {
            return;
        }
        occupe.set(Some(cible.clone()));
        spawn(async move {
            let r = appeler(Methode::Post, "/api/admin/reports", Some(&json!({ "target": cible, "action": action })), compte.csrf().as_deref()).await;
            occupe.set(None);
            match r {
                Ok(_) => {
                    if let Some(Ok(l)) = liste.write().as_mut() {
                        l.retain(|s| s.target != cible);
                    }
                    toast(if action == "retirer" { "Contenu retiré." } else { "Contenu gardé." });
                }
                Err(e) => toast(message(&e, "Décision impossible pour le moment.")),
            }
        });
    };
    let contenu = if !connecte {
        rsx! { div { class: "message-plein", p { "Connectez-vous avec le compte administrateur." } Link { to: Route::Connexion {}, class: "btn p", "Se connecter" } } }
    } else {
        match (admin(), liste()) {
            (Some(false), _) => rsx! { div { class: "message-plein", h2 { "Réservé à l’administrateur" } p { "Seul le compte administrateur traite les signalements." } } },
            (_, Some(Err(e))) => rsx! { div { class: "message-plein", h2 { "Signalements indisponibles" } p { "{e}" } } },
            (_, None) => rsx! { p { class: "attente", "Chargement…" } },
            (_, Some(Ok(l))) if l.is_empty() => rsx! { div { class: "message-plein", h2 { "Aucun signalement à traiter" } p { "Les contenus signalés apparaîtront ici." } } },
            (_, Some(Ok(l))) => rsx! {
                ul { class: "moderation",
                    for s in l {
                        {
                            let auteur = s.preview.as_ref().and_then(|p| p.author_name.clone());
                            let photo = s.preview.as_ref().and_then(|p| p.photo_url.clone());
                            let texte = s.preview.as_ref().and_then(|p| p.text.clone());
                            let motifs = s.reasons.iter().map(|r| motif(r)).collect::<Vec<_>>().join(" · ");
                            let en_cours = occupe().as_deref() == Some(s.target.as_str());
                            let (c1, c2) = (s.target.clone(), s.target.clone());
                            rsx! {
                                li { key: "{s.target}", class: "signalement", "data-signalement": "{s.target}",
                                    if let Some(p) = photo {
                                        img { class: "signalement-photo", src: "{p}", alt: "", loading: "lazy" }
                                    } else {
                                        Avatar { nom: auteur.clone().unwrap_or_else(|| "?".into()), classe: "moyen" }
                                    }
                                    div { class: "signalement-corps",
                                        p {
                                            b { "{genre(&s.kind)}" }
                                            match &auteur { Some(a) => rsx! { " de {a}" }, None => rsx! { " (contenu disparu)" } }
                                            " · {s.reports} signalement" if s.reports > 1 { "s" }
                                        }
                                        if let Some(t) = texte { p { class: "signalement-texte", "« {t} »" } }
                                        p { class: "muted petit", "{motifs}" }
                                        if let Some(d) = s.details.clone() { p { class: "muted petit", "Précisions : « {d} »" } }
                                        div { class: "signalement-actions",
                                            if s.kind != "user" {
                                                button { class: "btn rouge", disabled: en_cours, "data-retirer": "", onclick: move |_| decider(c1.clone(), "retirer"), "Retirer" }
                                            }
                                            button { class: "btn g", disabled: en_cours, "data-garder": "", onclick: move |_| decider(c2.clone(), "garder"), "Garder" }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            },
        }
    };
    rsx! {
        div { class: "profil",
            Haut { titre: "Signalements", retour: true }
            div { class: "defile", {contenu} if admin() == Some(true) { MessagesContact {} } }
            Couches {}
        }
    }
}

#[derive(Clone, Debug, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
struct MessageContact {
    id: String,
    subject: String,
    message: String,
    #[serde(default)]
    author_name: Option<String>,
    #[serde(default)]
    reply_to: Option<String>,
    created_at: String,
    #[serde(default)]
    handled_at: Option<String>,
}

fn sujet(code: &str) -> &'static str {
    match code {
        "donnees" => "Données personnelles",
        "signalement" => "Signalement",
        "question" => "Question",
        _ => "Autre",
    }
}

/// Messages reçus par le formulaire « Nous écrire » (administrateur).
#[component]
fn MessagesContact() -> Element {
    let compte = use_social();
    let mut liste = use_signal(|| None::<Result<Vec<MessageContact>, String>>);
    let mut recharger = move || {
        spawn(async move {
            match appeler(Methode::Get, "/api/v2/admin/messages", None, None).await {
                Ok(v) => liste.set(Some(Ok(v.get("messages").and_then(Value::as_array).into_iter().flatten().filter_map(|m| serde_json::from_value(m.clone()).ok()).collect()))),
                Err(e) => liste.set(Some(Err(message(&e, "Messages indisponibles.")))),
            }
        });
    };
    use_hook(move || recharger());
    let corps = match liste() {
        None => rsx! { p { class: "attente", "Chargement…" } },
        Some(Err(e)) => rsx! { p { class: "attente", "{e}" } },
        Some(Ok(l)) if l.is_empty() => rsx! { p { class: "muted pad", "Aucun message reçu." } },
        Some(Ok(l)) => rsx! {
            ul { class: "moderation",
                for m in l {
                    li { key: "{m.id}", class: if m.handled_at.is_some() { "signalement traite" } else { "signalement" },
                        div { class: "signalement-corps",
                            p { b { "{sujet(&m.subject)}" } " · {m.created_at.get(..10).unwrap_or_default()}" if let Some(a) = &m.author_name { " · {a}" } }
                            p { class: "signalement-texte", "{m.message}" }
                            if let Some(r) = &m.reply_to { p { class: "muted petit", "Répondre à : " a { href: "mailto:{r}", "{r}" } } }
                            if m.handled_at.is_none() {
                                div { class: "signalement-actions",
                                    button { class: "btn g", onclick: { let id = m.id.clone(); move |_| {
                                        let id = id.clone();
                                        spawn(async move {
                                            let _ = appeler(Methode::Post, "/api/v2/admin/messages", Some(&json!({ "id": id })), compte.csrf().as_deref()).await;
                                            recharger();
                                        });
                                    } }, "Marquer comme traité" }
                                }
                            }
                        }
                    }
                }
            }
        },
    };
    rsx! { section { class: "messages-contact", h2 { class: "aisle", span { "Messages reçus" } } {corps} } }
}
