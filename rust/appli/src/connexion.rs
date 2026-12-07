//! Connexion et inscription (étape 5, lot 1 ; maquettes 34 arrivée, 35 inscription,
//! 39 session expirée). Parcours de `src/components/AuthWelcome.tsx` : créer un compte, se
//! connecter (avec reprise d’un ancien compte local), ou découvrir sans compte.
use crate::compte::{self, use_compte};
use crate::{icone, Etat, Haut, Route};
use dioxus::prelude::*;

#[derive(Clone, Copy, PartialEq)]
enum Mode {
    Arrivee,
    Inscription,
    Connexion,
    Reconnexion,
}

#[component]
pub fn Connexion() -> Element {
    let compte = use_compte();
    let navigateur = use_navigator();
    let expiree = use_hook(compte::adresse_expiree);
    let mut mode = use_signal(|| if expiree.is_some() { Mode::Reconnexion } else { Mode::Arrivee });
    let mut nom = use_signal(String::new);
    let mut email = use_signal(|| expiree.clone().unwrap_or_default());
    let mut mot_de_passe = use_signal(String::new);
    let mut visible = use_signal(|| false);
    let mut erreur = use_signal(|| None::<String>);
    let mut occupe = use_signal(|| false);

    if *compte.connecte.read() && !*occupe.read() {
        let nom_compte = compte.nom().unwrap_or_default();
        return rsx! {
            div { class: "app seule",
                div { class: "message-plein",
                    h2 { "Vous êtes connecté" }
                    p { "Compte : {nom_compte}" }
                    Link { to: Route::Accueil {}, class: "btn p big", "Revenir à l’accueil" }
                }
            }
        };
    }

    let mut changer = move |m: Mode| {
        mode.set(m);
        erreur.set(None);
    };
    let envoyer = move |e: FormEvent| {
        e.prevent_default();
        if *occupe.peek() {
            return;
        }
        erreur.set(None);
        occupe.set(true);
        let m = *mode.peek();
        let (n, a, p) = (nom.peek().clone(), email.peek().clone(), mot_de_passe.peek().clone());
        spawn(async move {
            let resultat = if m == Mode::Inscription { compte.inscrire(n, a, p).await } else { compte.connecter(a, p).await };
            occupe.set(false);
            match resultat {
                Ok(()) => {
                    navigateur.replace(Route::Accueil {});
                }
                Err(message) => erreur.set(Some(if message.is_empty() { "Une erreur est survenue.".into() } else { message })),
            }
        });
    };

    let m = mode();
    if m == Mode::Arrivee {
        return rsx! { Arrivee { on_mode: move |m| changer(m) } };
    }
    let (titre, bouton) = match m {
        Mode::Inscription => ("Créer un compte", "Créer mon compte"),
        Mode::Reconnexion => ("Reconnectez-vous", "Se reconnecter"),
        _ => ("Se connecter", "Se connecter"),
    };
    let inscription = m == Mode::Inscription;
    rsx! {
        div { class: "app seule compte-ecran",
            div { class: "compte-colonne",
                if m != Mode::Reconnexion {
                    div { class: "compte-haut",
                        button { class: "bouton-icone", r#type: "button", "aria-label": "Retour", onclick: move |_| changer(Mode::Arrivee), {icone("retour")} }
                        h1 { class: "titre", "{titre}" }
                        span { class: "bouton-icone" }
                    }
                } else {
                    div { class: "compte-cadenas", {icone("cadenas")} }
                    h1 { class: "compte-titre", "{titre}" }
                    p { class: "compte-texte", {compte::SESSION_EXPIREE} }
                }
                form { class: "compte-formulaire", onsubmit: envoyer,
                    if inscription {
                        label { class: "champ",
                            span { "Nom" }
                            input { r#type: "text", name: "name", autocomplete: "name", placeholder: "Votre prénom", required: true, maxlength: "60",
                                value: "{nom}", oninput: move |e| nom.set(e.value()) }
                        }
                    }
                    label { class: "champ",
                        span { "Adresse e-mail" }
                        input { r#type: "email", name: "email", autocomplete: "email", placeholder: "vous@exemple.fr", required: true, inputmode: "email",
                            value: "{email}", oninput: move |e| email.set(e.value()) }
                    }
                    label { class: "champ",
                        span { "Mot de passe" }
                        span { class: "champ-ligne",
                            input { r#type: if visible() { "text" } else { "password" }, name: "password", required: true, minlength: "8",
                                autocomplete: if inscription { "new-password" } else { "current-password" },
                                placeholder: if inscription { "8 caractères minimum" } else { "Votre mot de passe" },
                                value: "{mot_de_passe}", oninput: move |e| mot_de_passe.set(e.value()) }
                            button { class: "lien-texte", r#type: "button", "aria-pressed": "{visible()}",
                                onclick: move |_| visible.toggle(),
                                if visible() { "Masquer" } else { "Afficher" }
                            }
                        }
                    }
                    if let Some(e) = erreur() {
                        p { class: "compte-erreur", role: "alert", "{e}" }
                    }
                    button { class: "btn p big", r#type: "submit", disabled: occupe(),
                        if occupe() { "Patientez…" } else { "{bouton}" }
                    }
                }
                p { class: "compte-bascule",
                    if inscription {
                        "Déjà un compte ? "
                        button { class: "lien-texte", r#type: "button", onclick: move |_| changer(Mode::Connexion), "Se connecter" }
                    } else {
                        "Pas encore de compte ? "
                        button { class: "lien-texte", r#type: "button", onclick: move |_| changer(Mode::Inscription), "Créer un compte" }
                    }
                }
            }
        }
    }
}

/// Maquette 34 : marque, promesse, trois choix (sans liens légaux : autre lot).
#[component]
fn Arrivee(on_mode: EventHandler<Mode>) -> Element {
    let compte = use_compte();
    let navigateur = use_navigator();
    let etat = use_context::<Etat>();
    let resume = etat
        .meta
        .read()
        .as_ref()
        .map(|m| format!("{} recettes de {} pays", espaces_milliers(m.total as u64), m.ordre.len()))
        .unwrap_or_else(|| "23 200 recettes de 29 pays".into());
    rsx! {
        div { class: "app seule compte-ecran",
            div { class: "compte-colonne arrivee",
                Haut { titre: "", retour: true }
                div { class: "arrivee-corps",
                    p { class: "marque arrivee-marque", "cuisine commune" }
                    p { class: "muted", "cuisines du monde" }
                    p { class: "arrivee-promesse", "{resume}, un planning qui remplit la semaine, des courses rangées par rayons." }
                }
                div { class: "arrivee-choix",
                    button { class: "btn p big", r#type: "button", onclick: move |_| on_mode.call(Mode::Inscription), "Créer un compte" }
                    button { class: "btn g big", r#type: "button", onclick: move |_| on_mode.call(Mode::Connexion), "Se connecter" }
                    button { class: "lien-texte discret", r#type: "button",
                        onclick: move |_| {
                            compte.decouvrir();
                            navigateur.replace(Route::Accueil {});
                        },
                        "Découvrir sans compte"
                    }
                }
                crate::legal::LiensLegaux {}
            }
        }
    }
}

/// 23200 → « 23 200 » (espace fine insécable, comme `toLocaleString('fr-FR')`).
pub fn espaces_milliers(n: u64) -> String {
    let chiffres = n.to_string();
    let mut sortie = String::new();
    for (i, c) in chiffres.chars().enumerate() {
        if i > 0 && (chiffres.len() - i) % 3 == 0 {
            sortie.push('\u{202f}');
        }
        sortie.push(c);
    }
    sortie
}

#[cfg(test)]
mod tests {
    #[test]
    fn milliers() {
        assert_eq!(super::espaces_milliers(23200), "23\u{202f}200");
        assert_eq!(super::espaces_milliers(800), "800");
        assert_eq!(super::espaces_milliers(1234567), "1\u{202f}234\u{202f}567");
    }
}

/// Ligne d’état de la synchronisation (maquettes 38 et 41).
fn etat_synchro(compte: &crate::compte::Compte) -> (String, bool) {
    let n = *compte.en_attente.read();
    if let Some(m) = compte.message.read().clone() {
        return (m, true);
    }
    match n {
        0 => ("Tout est enregistré sur votre compte.".into(), false),
        1 => ("1 changement en attente d’envoi.".into(), false),
        n => (format!("{n} changements en attente d’envoi."), false),
    }
}

/// Compte dans l’écran Profil : connexion, mode découverte ou compte ouvert.
#[component]
pub fn BlocProfil() -> Element {
    let compte = use_compte();
    let navigateur = use_navigator();
    let utilisateur = compte.utilisateur.read().clone();
    let Some(u) = utilisateur else {
        return rsx! {
            div { class: "bloc-compte",
                p { "Connectez-vous pour retrouver vos favoris et votre planning sur tous vos appareils." }
                if let Some(m) = compte.message.read().clone() { p { class: "compte-alerte", role: "status", "{m}" } }
                Link { to: Route::Connexion {}, class: "btn p big", "Se connecter" }
            }
        };
    };
    let nom = u.get("name").and_then(|v| v.as_str()).unwrap_or_default().to_owned();
    if compte.invite() {
        return rsx! {
            div { class: "bloc-compte",
                p { class: "bloc-nom", "Mode découverte" }
                p { class: "muted", "Vos favoris et vos plannings restent sur cet appareil." }
                Link { to: Route::Connexion {}, class: "btn p big", "Créer un compte ou se connecter" }
                button { class: "btn g big", r#type: "button", onclick: move |_| compte.deconnecter(), "Quitter le mode découverte" }
            }
        };
    }
    let email = u.get("email").and_then(|v| v.as_str()).unwrap_or_default().to_owned();
    let (etat, alerte) = etat_synchro(&compte);
    rsx! {
        div { class: "bloc-compte",
            p { class: "bloc-nom", "{nom}" }
            if !email.is_empty() { p { class: "muted", "{email}" } }
            p { class: if alerte { "compte-alerte" } else { "muted" }, role: "status", "data-en-attente": "{compte.en_attente}", "{etat}" }
            button { class: "btn g big", r#type: "button",
                onclick: move |_| {
                    compte.deconnecter();
                    navigateur.replace(Route::Accueil {});
                },
                "Se déconnecter"
            }
        }
    }
}

/// Section « Compte » des paramètres : synchronisation, déconnexion, suppression.
#[component]
pub fn SectionCompte() -> Element {
    let compte = use_compte();
    let navigateur = use_navigator();
    let mut mot_de_passe = use_signal(String::new);
    let mut ouvert = use_signal(|| false);
    let mut erreur = use_signal(|| None::<String>);
    let mut occupe = use_signal(|| false);
    let present = compte.utilisateur.read().is_some();
    if !present || compte.invite() {
        return rsx! {
            section { class: "groupe",
                h3 { "Compte" }
                if compte.invite() { p { class: "muted", "Mode découverte : vos données restent sur cet appareil." } }
                Link { to: Route::Connexion {}, class: "btn p", "Se connecter ou créer un compte" }
            }
        };
    }
    let (etat, alerte) = etat_synchro(&compte);
    let n = *compte.en_attente.read();
    let supprimer = move |e: FormEvent| {
        e.prevent_default();
        if *occupe.peek() {
            return;
        }
        let mdp = mot_de_passe.peek().clone();
        occupe.set(true);
        erreur.set(None);
        spawn(async move {
            let r = compte.supprimer(mdp).await;
            occupe.set(false);
            match r {
                Ok(()) => {
                    navigateur.replace(Route::Accueil {});
                }
                Err(m) => erreur.set(Some(m)),
            }
        });
    };
    rsx! {
        section { class: "groupe",
            h3 { "Compte" }
            div { class: if alerte { "compte-bandeau alerte" } else { "compte-bandeau" }, role: "status",
                {icone(if alerte { "avertissement" } else { "coche" })}
                span { "{etat}" }
            }
            if n > 0 || alerte {
                button { class: "btn g", r#type: "button", onclick: move |_| compte.reessayer(), {icone("relancer")} "Réessayer maintenant" }
            }
            button { class: "btn g", r#type: "button",
                onclick: move |_| {
                    compte.deconnecter();
                    navigateur.replace(Route::Accueil {});
                },
                "Se déconnecter"
            }
            if !ouvert() {
                button { class: "lien-texte danger", r#type: "button", onclick: move |_| ouvert.set(true), "Supprimer ce compte" }
            } else {
                form { class: "compte-formulaire", onsubmit: supprimer,
                    p { class: "muted", "Action irréversible. Votre compte et vos données synchronisées seront supprimés. Le catalogue public et l’application ne sont pas concernés." }
                    label { class: "champ",
                        span { "Mot de passe actuel" }
                        input { r#type: "password", autocomplete: "current-password", required: true,
                            value: "{mot_de_passe}", oninput: move |e| mot_de_passe.set(e.value()) }
                    }
                    if let Some(e) = erreur() { p { class: "compte-erreur", role: "alert", "{e}" } }
                    div { class: "compte-actions",
                        button { class: "btn g", r#type: "button", onclick: move |_| { ouvert.set(false); erreur.set(None); }, "Annuler" }
                        button { class: "btn danger", r#type: "submit", disabled: occupe(), if occupe() { "Suppression…" } else { "Supprimer définitivement le compte" } }
                    }
                }
            }
        }
    }
}
