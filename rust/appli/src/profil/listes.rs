//! Listes d’abonnés et d’abonnements d’un compte (`/u/<compte>/abonnes`, `/u/<compte>/abonnements`),
//! avec deux onglets comme sur un réseau photo, « Suivre » sur chaque ligne et le profil au toucher.
use super::{charger, message, resoudre, revenir, route_de, Avatar, Introuvable, Ligne, Qui, PROFILS};
use crate::api::{appeler, encoder, Methode};
use crate::social::{compteur, pseudo_pays, suivre, use_social, Couches, SUIVIS, SUIVIS_CHARGES};
use crate::{Etat, Route};
use dioxus::prelude::*;
use serde_json::Value;

#[component]
pub fn Abonnes(compte: String, liste: String) -> Element {
    let etat = use_context::<Etat>();
    let meta = etat.meta.read().clone();
    if liste != "abonnes" && liste != "abonnements" {
        return rsx! { Introuvable {} };
    }
    let demande = match resoudre(&compte, meta.as_deref()) {
        None => return rsx! { crate::Haut { titre: "", retour: true } p { class: "attente", "Chargement…" } },
        Some(Qui::Inconnu) => return rsx! { Introuvable {} },
        Some(Qui::Pays(code)) => format!("country:{code}"),
        Some(Qui::Membre(d)) => d,
    };
    rsx! { Listes { key: "{demande}", compte, demande, liste } }
}

#[component]
fn Listes(compte: String, demande: String, liste: String) -> Element {
    let etat = use_context::<Etat>();
    let session = use_social();
    let navigateur = use_navigator();
    let mut lignes = use_signal(|| None::<Result<Vec<Ligne>, String>>);
    let mut suivante = use_signal(|| None::<u64>);
    let mut en_cours = use_signal(|| false);
    let d = demande.clone();
    use_effect(move || {
        let d = d.clone();
        spawn(async move {
            let _ = charger(&d).await;
        });
    });
    let infos = PROFILS.read().get(&demande).cloned();
    let cible = infos.as_ref().map(|i| i.target.clone()).or_else(|| demande.starts_with("country:").then(|| demande.clone()).or_else(|| demande.starts_with("user:").then(|| demande.clone())));
    let (c2, l2) = (cible.clone(), liste.clone());
    use_effect(use_reactive!(|c2, l2| {
        let Some(c) = c2.clone() else { return };
        let l = l2.clone();
        lignes.set(None);
        spawn(async move {
            en_cours.set(true);
            match appeler(Methode::Get, &format!("/api/v2/abonnes?compte={}&liste={l}", encoder(&c)), None, None).await {
                Ok(v) => {
                    lignes.set(Some(Ok(lire(&v))));
                    suivante.set(v.get("next").and_then(Value::as_u64));
                }
                Err(e) => lignes.set(Some(Err(message(&e, "Liste indisponible.")))),
            }
            en_cours.set(false);
        });
    }));

    let meta = etat.meta.read().clone();
    let pseudo = match (&infos, demande.strip_prefix("country:"), meta.as_deref()) {
        (_, Some(code), Some(m)) => pseudo_pays(m, code),
        (Some(i), _, _) => i.pseudo(),
        _ => String::new(),
    };
    let moi = session.id();
    let connecte = *session.connecte.read();
    let charges = connecte && *SUIVIS_CHARGES.read();
    let suivis = SUIVIS.read().clone();
    let (nb_abonnes, nb_abonnements) = infos.as_ref().map_or((0, 0), |i| {
        let suivi = if charges { suivis.contains(&i.target) } else { i.viewer_follows };
        let abonnes = (i.followers as i64 + i64::from(suivi) - i64::from(i.viewer_follows)).max(0) as u64;
        let propre = connecte && i.id.is_some() && i.id == moi;
        (abonnes, if propre && charges { suivis.len() as u64 } else { i.following })
    });
    let sur_abonnes = liste == "abonnes";
    let est_pays = demande.starts_with("country:");
    let cible_page = cible.clone();
    rsx! {
        div { class: "profil listes",
            header { class: "profil-barre",
                button { class: "bouton-icone", "aria-label": "Retour", onclick: move |_| revenir(navigateur), {crate::profil::ico("retour")} }
                h1 { span { class: "pseudo", "{pseudo}" } }
                span { class: "droite" }
            }
            nav { class: "listes-onglets", role: "tablist",
                button { role: "tab", "aria-selected": "{sur_abonnes}", class: if sur_abonnes { "actif" } else { "" },
                    onclick: { let c = compte.clone(); move |_| { navigateur.replace(Route::Abonnes { compte: c.clone(), liste: "abonnes".into() }); } },
                    b { "{compteur(nb_abonnes)}" } " " if nb_abonnes > 1 { "abonnés" } else { "abonné" }
                }
                if !est_pays {
                    button { role: "tab", "aria-selected": "{!sur_abonnes}", class: if sur_abonnes { "" } else { "actif" },
                        onclick: { let c = compte.clone(); move |_| { navigateur.replace(Route::Abonnes { compte: c.clone(), liste: "abonnements".into() }); } },
                        b { "{compteur(nb_abonnements)}" } " " if nb_abonnements > 1 { "abonnements" } else { "abonnement" }
                    }
                }
            }
            div { class: "defile", id: "listes-defile",
                onscroll: move |_| {
                    let Some(e) = crate::element("listes-defile") else { return };
                    if e.scroll_top() + e.client_height() * 2 < e.scroll_height() || *en_cours.peek() { return }
                    let (Some(n), Some(c)) = (*suivante.peek(), cible_page.clone()) else { return };
                    let l = if sur_abonnes { "abonnes" } else { "abonnements" };
                    en_cours.set(true);
                    spawn(async move {
                        if let Ok(v) = appeler(Methode::Get, &format!("/api/v2/abonnes?compte={}&liste={l}&offset={n}", encoder(&c)), None, None).await {
                            if let Some(Ok(x)) = lignes.write().as_mut() { x.extend(lire(&v)) }
                            suivante.set(v.get("next").and_then(Value::as_u64));
                        }
                        en_cours.set(false);
                    });
                },
                match lignes() {
                    None => rsx! { p { class: "attente", "Chargement…" } },
                    Some(Err(e)) => rsx! { div { class: "message-plein", h2 { "Liste indisponible" } p { "{e}" } } },
                    Some(Ok(l)) if l.is_empty() => rsx! {
                        div { class: "profil-vide",
                            b { if sur_abonnes { "Aucun abonné pour le moment" } else { "Aucun abonnement pour le moment" } }
                        }
                    },
                    Some(Ok(l)) => rsx! {
                        div { class: "liste-comptes", "data-liste": "{liste}",
                            for c in l {
                                {
                                    let (nom, sous_titre) = match (&c.country, meta.as_deref()) {
                                        (Some(code), Some(m)) => (pseudo_pays(m, code), "Compte officiel".to_owned()),
                                        (Some(code), None) => (code.clone(), "Compte officiel".to_owned()),
                                        _ => (c.username.clone().or(c.name.clone()).unwrap_or_default(), if c.username.is_some() { c.name.clone().unwrap_or_default() } else { String::new() }),
                                    };
                                    let route = route_de(&c.target, meta.as_deref());
                                    let moi_meme = c.id.is_some() && c.id == moi;
                                    let suivi = suivis.contains(&c.target);
                                    let cible = c.target.clone();
                                    rsx! {
                                        div { key: "{c.target}", class: "ligne-sociale", "data-compte": "{c.target}",
                                            Link { to: route.clone(), class: "lien-avatar", Avatar { photo: c.photo_url.clone(), pays: c.country.clone(), nom: nom.clone(), classe: "moyen" } }
                                            Link { to: route, class: "tx", b { "{nom}" } if !sous_titre.is_empty() { br {} small { "{sous_titre}" } } }
                                            if !moi_meme {
                                                button { class: if suivi { "btn g" } else { "btn p" }, "data-suivre": "{cible}", onclick: move |_| suivre(session, cible.clone()),
                                                    if suivi { "Abonné(e)" } else { "Suivre" }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    },
                }
            }
            Couches {}
        }
    }
}

fn lire(v: &Value) -> Vec<Ligne> {
    v.get("comptes").and_then(Value::as_array).into_iter().flatten().filter_map(|c| serde_json::from_value(c.clone()).ok()).collect()
}
