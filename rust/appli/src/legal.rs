//! Pages légales (maquette 33) : mentions légales, confidentialité, conditions d'utilisation,
//! et formulaire de contact (l'adresse e-mail de l'éditeur n'est pas publiée).
//! Décision de Louis du 7 décembre 2026 : « fais comme une application du même type », sans
//! âge minimum. Les deux constantes ci-dessous sont les seules informations d'identité.
use crate::{icone, Haut, Route};
use dioxus::prelude::*;

/// Nom affiché de l'éditeur (particulier, projet non commercial).
pub const EDITEUR: &str = "Louis Delez";
/// Pays de l'éditeur, qui fixe le droit applicable et l'autorité de protection des données.
pub const PAYS_EDITEUR: &str = "Suisse";
pub const VERSION: &str = "7 décembre 2026";

pub const PAGES: [(&str, &str); 3] = [("mentions", "Mentions légales"), ("confidentialite", "Confidentialité"), ("conditions", "Conditions d’utilisation")];

#[component]
fn Section(titre: String, children: Element) -> Element {
    rsx! { section { class: "legal-section", h2 { "{titre}" } {children} } }
}

fn mentions() -> Element {
    rsx! {
        Section { titre: "Éditeur",
            p { "Cuisine Commune est un projet personnel, gratuit et non commercial, édité par {EDITEUR}, particulier domicilié en {PAYS_EDITEUR}." }
            p { "Pour toute question, utilisez le formulaire " Link { to: Route::Contact {}, "Nous écrire" } "." }
        }
        Section { titre: "Hébergement",
            p { "L’application et ses données sont hébergées sur des serveurs exploités par l’éditeur. L’accès depuis Internet passe par un serveur loué chez OVH SAS, 2 rue Kellermann, 59100 Roubaix, France." }
        }
        Section { titre: "Contenus",
            p { "Les recettes sont rédigées pour Cuisine Commune. Les illustrations des recettes sont des créations originales générées par intelligence artificielle pour Cuisine Commune. Les photographies proviennent de banques d’images sous licence libre : l’auteur et la licence de chaque photo sont indiqués sous l’image." }
            p { "Drapeaux : flag-icons (licence MIT). Icônes : Lucide (licence ISC)." }
            p { "Les photos, stories, légendes et commentaires publiés par les membres restent la propriété de leurs auteurs, qui en sont responsables. Tout contenu peut être signalé depuis son menu « ••• »." }
        }
    }
}

fn confidentialite() -> Element {
    rsx! {
        Section { titre: "En bref",
            p { "Cuisine Commune n’affiche aucune publicité, n’utilise aucun traceur ni outil de mesure d’audience, et ne vend ni ne transmet vos données à qui que ce soit. Elles servent uniquement à faire fonctionner l’application." }
        }
        Section { titre: "Responsable",
            p { "{EDITEUR} (voir les " Link { to: Route::Legal { page: "mentions".into() }, "mentions légales" } "). Contact : formulaire " Link { to: Route::Contact {}, "Nous écrire" } "." }
        }
        Section { titre: "Données traitées",
            ul {
                li { b { "Sans compte : " } "rien n’est envoyé au serveur ; vos favoris, plannings et notes du mode découverte restent sur votre appareil." }
                li { b { "Compte : " } "nom affiché, adresse e-mail et mot de passe. Le mot de passe n’est jamais conservé en clair, seulement sous forme d’empreinte chiffrée." }
                li { b { "Cuisine : " } "favoris, planning, liste de courses, préférences (alimentation, allergènes et ingrédients à éviter) et notes personnelles. Les notes restent privées ; une copie n’est partagée dans une story que si vous cochez la case prévue." }
                li { b { "Partie sociale : " } "photos, stories (visibles 24 heures), légendes, commentaires, J’aime, abonnements et signalements." }
                li { b { "Technique : " } "un cookie de session indispensable à la connexion, et l’adresse IP utilisée sur le moment pour limiter les tentatives de connexion abusives." }
            }
        }
        Section { titre: "Sur votre appareil",
            p { "L’application garde une copie de vos données et du catalogue dans le stockage de votre navigateur pour fonctionner sans réseau. Le seul cookie est le cookie de session : aucun bandeau de cookies n’est donc nécessaire." }
        }
        Section { titre: "Pourquoi et combien de temps",
            p { "Ces données servent à fournir le service que vous demandez (compte, synchronisation entre vos appareils, partage) et à le protéger (sécurité, modération)." }
            p { "Elles sont conservées tant que votre compte existe. Les stories disparaissent au bout de 24 heures. Quand vous supprimez votre compte (Paramètres), vos données synchronisées, publications, stories, commentaires, J’aime et abonnements sont effacés. Les décisions de modération sont gardées dans un journal pour assurer le suivi des signalements." }
        }
        Section { titre: "Liens externes",
            p { "Les liens TikTok, YouTube et Google Images d’une recette ouvrent ces services, qui appliquent leurs propres règles de confidentialité. Cuisine Commune ne leur transmet aucune donnée." }
        }
        Section { titre: "Vos droits",
            p { "Vous pouvez consulter, corriger ou supprimer vos données à tout moment : la plupart depuis l’application, la suppression complète depuis Paramètres → Supprimer mon compte. Pour toute autre demande, utilisez le formulaire " Link { to: Route::Contact {}, "Nous écrire" } "." }
            p { "Vous pouvez aussi vous adresser au Préposé fédéral à la protection des données et à la transparence (PFPDT) en Suisse, ou à l’autorité de protection des données de votre pays." }
        }
    }
}

fn conditions() -> Element {
    rsx! {
        Section { titre: "Le service",
            p { "Cuisine Commune est gratuit. Explorer et consulter les recettes ne demande pas de compte ; un compte permet de synchroniser vos données et de participer à la partie sociale." }
            p { "Aucun âge minimum n’est exigé. Pour les enfants, l’accompagnement d’un adulte est recommandé pour publier, commenter ou suivre d’autres comptes." }
        }
        Section { titre: "Recettes et allergènes",
            p { "Les recettes, durées, quantités et informations nutritionnelles sont données à titre indicatif. Les allergènes sont signalés avec soin mais peuvent être incomplets : en cas d’allergie ou de régime particulier, vérifiez toujours les ingrédients et leurs étiquettes." }
        }
        Section { titre: "Ce que vous publiez",
            p { "Publiez seulement des photos et des textes dont vous avez les droits. Sont interdits : les contenus illégaux, haineux, violents ou à caractère sexuel, le harcèlement, le spam, et les photos ou informations personnelles d’autres personnes sans leur accord." }
        }
        Section { titre: "Signalements et modération",
            p { "Chaque publication, story, commentaire ou compte peut être signalé depuis son menu « ••• » (contenu inapproprié, harcèlement, spam ou autre). Le contenu signalé disparaît aussitôt pour la personne qui le signale." }
            p { "L’éditeur examine chaque signalement, puis retire le contenu s’il enfreint ces règles ou le garde dans le cas contraire. Chaque décision est notée dans un journal de modération. Vous pouvez aussi bloquer un compte depuis son profil." }
        }
        Section { titre: "Disponibilité",
            p { "Le service est fourni tel quel, sans garantie de disponibilité permanente. L’éditeur peut le faire évoluer et modifier ces conditions ; la date de la version en vigueur figure en bas de cette page." }
        }
        Section { titre: "Droit applicable",
            p { "Ces conditions sont soumises au droit suisse." }
        }
    }
}

/// `/legal/:page` : mentions, confidentialite ou conditions.
#[component]
pub fn Legal(page: String) -> Element {
    let titre = PAGES.iter().find(|(p, _)| *p == page).map_or("Informations légales", |(_, t)| t);
    let contenu = match page.as_str() {
        "mentions" => mentions(),
        "confidentialite" => confidentialite(),
        "conditions" => conditions(),
        _ => rsx! { p { "Cette page n’existe pas." } },
    };
    rsx! {
        div { class: "legal",
            Haut { titre: titre.to_owned(), retour: true }
            div { class: "defile",
                article { class: "legal-texte", {contenu}
                    nav { class: "legal-liens", "aria-label": "Autres pages légales",
                        for (p, t) in PAGES.iter().filter(|(p, _)| *p != page) {
                            Link { key: "{p}", to: Route::Legal { page: (*p).into() }, "{t}" }
                        }
                        Link { to: Route::Contact {}, "Nous écrire" }
                    }
                    p { class: "legal-version", "Version du {VERSION}" }
                }
            }
        }
    }
}

/// Liens discrets vers les pages légales (arrivée, paramètres).
#[component]
pub fn LiensLegaux() -> Element {
    rsx! {
        nav { class: "liens-legaux", "aria-label": "Informations légales",
            for (p, t) in PAGES {
                Link { key: "{p}", to: Route::Legal { page: p.into() }, "{t}" }
            }
            Link { to: Route::Contact {}, "Nous écrire" }
        }
    }
}

const SUJETS: [(&str, &str); 4] = [("question", "Une question"), ("donnees", "Mes données personnelles"), ("signalement", "Un contenu à signaler"), ("autre", "Autre chose")];

/// `/contact` : message à l'éditeur, envoyé au serveur (POST /api/v2/contact).
#[component]
pub fn Contact() -> Element {
    let compte = crate::compte::use_compte();
    let mut sujet = use_signal(|| "question");
    let mut message = use_signal(String::new);
    let mut adresse = use_signal(String::new);
    let mut etat = use_signal(|| None::<Result<(), String>>);
    let mut envoi = use_signal(|| false);
    let connecte = (compte.connecte)();
    let envoyer = move |e: FormEvent| {
        e.prevent_default();
        let texte = message().trim().to_owned();
        if texte.is_empty() || envoi() {
            return;
        }
        envoi.set(true);
        let corps = serde_json::json!({ "subject": sujet(), "message": texte, "replyTo": if connecte { String::new() } else { adresse().trim().to_owned() } });
        let csrf = compte.csrf();
        spawn(async move {
            let r = crate::api::appeler(crate::api::Methode::Post, "/api/v2/contact", Some(&corps), csrf.as_deref()).await;
            etat.set(Some(r.map(|_| ()).map_err(|e| e.message)));
            if etat.peek().as_ref().is_some_and(Result::is_ok) {
                message.set(String::new());
            }
            envoi.set(false);
        });
    };
    rsx! {
        div { class: "legal",
            Haut { titre: "Nous écrire", retour: true }
            div { class: "defile",
                form { class: "legal-texte contact", onsubmit: envoyer,
                    p { "Une question, une demande sur vos données ou un problème ? L’éditeur lit chaque message." }
                    fieldset { class: "choix", legend { "Sujet" }
                        for (code, nom) in SUJETS {
                            button { key: "{code}", r#type: "button", class: if sujet() == code { "chip on" } else { "chip" }, "aria-pressed": "{sujet() == code}", onclick: move |_| sujet.set(code), "{nom}" }
                        }
                    }
                    label { class: "champ-bloc", span { "Message" }
                        textarea { rows: "7", maxlength: "2000", required: true, value: "{message}", oninput: move |e| message.set(e.value()) }
                        small { "{message().chars().count()} / 2 000" }
                    }
                    if !connecte {
                        label { class: "champ-bloc", span { "Adresse e-mail pour vous répondre (facultatif)" }
                            input { r#type: "email", maxlength: "254", autocomplete: "email", value: "{adresse}", oninput: move |e| adresse.set(e.value()) }
                        }
                    }
                    button { class: "btn p big", r#type: "submit", disabled: envoi() || message().trim().is_empty(), {icone("envoyer")} if envoi() { "Envoi…" } else { "Envoyer" } }
                    match etat() {
                        Some(Ok(())) => rsx! { p { class: "bandeau ok", role: "status", "Message envoyé. Merci !" } },
                        Some(Err(e)) => rsx! { p { class: "bandeau erreur", role: "alert", "{e}" } },
                        None => rsx! {},
                    }
                    p { class: "muted", "Votre message et, si vous la donnez, votre adresse e-mail servent uniquement à vous répondre (voir " Link { to: Route::Legal { page: "confidentialite".into() }, "Confidentialité" } ")." }
                }
            }
        }
    }
}
