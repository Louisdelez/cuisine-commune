//! Fiche recette (maquette 3), lien ancien (`#recette/<PAYS>/<slug>`) et mode cuisine
//! (maquette 22 : une étape à la fois, en grand, écran allumé).
use crate::catalogue::{Fiche, Ligne, MOMENTS};
use crate::{appareil, icone, Etat, Haut, Route};
use cuisine_coeur::courses::quantite_lisible;
use dioxus::prelude::*;
use std::rc::Rc;

/// Fiche complète d’une recette, chargée avec les fiches de son pays.
fn use_fiche(id: String) -> (Option<Rc<Ligne>>, Resource<Result<Rc<Fiche>, String>>) {
    let etat = use_context::<Etat>();
    let ligne = etat.index.read().trouver(&id);
    let fiche = use_resource(use_reactive!(|id| {
        async move {
            let pays = crate::catalogue::pays_de(&id);
            // Attendre la liste des fichiers du catalogue avant de demander les fiches.
            while etat.meta.peek().is_none() && etat.erreur.peek().is_none() {
                dormir(50).await;
            }
            let fiches = etat.fiches_de(&pays).await?;
            fiches.get(&id).cloned().ok_or_else(|| "Cette recette n’existe pas ou plus.".to_owned())
        }
    }));
    (ligne, fiche)
}

pub async fn dormir(ms: i32) {
    let promesse = js_sys::Promise::new(&mut |resoudre, _| {
        if let Some(w) = web_sys::window() {
            let _ = w.set_timeout_with_callback_and_timeout_and_arguments_0(&resoudre, ms);
        }
    });
    let _ = wasm_bindgen_futures::JsFuture::from(promesse).await;
}

fn recherche_externe(f: &Fiche, adjectif: &str, nom_pays: &str) -> (String, String, String) {
    let noms = if f.romanized_title != f.title { format!("{} {}", f.title, f.romanized_title) } else { f.title.clone() };
    let video = js_sys::encode_uri_component(&format!("{noms} recette {adjectif}").split_whitespace().collect::<Vec<_>>().join(" "));
    let images = js_sys::encode_uri_component(&format!("{noms} recette {adjectif} {nom_pays}").split_whitespace().collect::<Vec<_>>().join(" "));
    (
        format!("https://www.tiktok.com/search?q={video}"),
        format!("https://www.youtube.com/results?search_query={video}"),
        format!("https://www.google.com/search?tbm=isch&q={images}"),
    )
}

fn partager(f: &Fiche) {
    let Some(fenetre) = web_sys::window() else { return };
    let adresse = format!("{}/recette/{}", fenetre.location().origin().unwrap_or_default(), f.id);
    let navigateur = fenetre.navigator();
    let donnees = js_sys::Object::new();
    let _ = js_sys::Reflect::set(&donnees, &"title".into(), &f.title.as_str().into());
    let _ = js_sys::Reflect::set(&donnees, &"url".into(), &adresse.as_str().into());
    let partage = js_sys::Reflect::get(&navigateur, &"share".into()).ok().and_then(|p| wasm_bindgen::JsCast::dyn_into::<js_sys::Function>(p).ok());
    match partage {
        Some(p) => {
            let _ = p.call1(&navigateur, &donnees);
        }
        None => {
            let _ = navigateur.clipboard().write_text(&adresse);
        }
    }
}

#[component]
pub fn FicheRecette(id: String) -> Element {
    let etat = use_context::<Etat>();
    let compte = crate::compte::use_compte();
    let favori = compte.est_favori(&id);
    let (ligne, fiche) = use_fiche(id.clone());
    let mut portions = use_signal(|| None::<f64>);
    let meta = etat.meta.read().clone();
    let resultat = fiche.read().clone();
    let corps = match resultat {
        None => rsx! {
            if let Some(l) = ligne.as_ref() {
                Visuel { ligne: Some(l.clone()), titre: l.titre.clone() }
                div { class: "pad", h2 { class: "title", "{l.titre}" } p { class: "muted", "Chargement de la recette…" } }
            } else {
                p { class: "attente", "Chargement de la recette…" }
            }
        },
        Some(Err(e)) => rsx! {
            div { class: "message-plein",
                {icone("avertissement")}
                h2 { "Recette indisponible" }
                p { "{e}" }
                Link { to: Route::Explorer {}, class: "btn g", "Explorer les recettes" }
            }
        },
        Some(Ok(f)) => {
            let pays = meta.as_ref().and_then(|m| m.pays.get(&f.country).cloned());
            let (nom_pays, adjectif) = pays.map_or((f.country.clone(), String::new()), |p| (p.nom, p.adjectif));
            let (tiktok, youtube, google) = recherche_externe(&f, &adjectif, &nom_pays);
            let base = f.servings.max(1.0);
            let pour = portions().unwrap_or(base);
            let facteur = pour / base;
            let local: Vec<String> = [f.native_title.clone(), f.romanized_title.clone()].into_iter().filter(|t| *t != f.title).fold(Vec::new(), |mut v, t| { if !v.contains(&t) { v.push(t) } v });
            let moments: Vec<&str> = MOMENTS.iter().filter(|(m, _)| f.meal_types.iter().any(|x| x == m)).map(|(_, n)| *n).collect();
            let f2 = f.clone();
            rsx! {
                Visuel { ligne: ligne.clone(), titre: f.title.clone() }
                div { class: "acts",
                    crate::social::ActionsRecette { id: f.id.clone() }
                    button { class: "bouton-icone", "aria-label": "Partager la recette", onclick: move |_| partager(&f2), {icone("envoyer")} }
                    span { class: "sp" }
                    if compte.utilisateur.read().is_some() {
                        button {
                            class: if favori { "bouton-icone actif" } else { "bouton-icone" },
                            "aria-label": if favori { "Retirer des enregistrements" } else { "Enregistrer la recette" },
                            "aria-pressed": "{favori}",
                            onclick: { let id = f.id.clone(); move |_| compte.basculer_favori(&id) },
                            {icone("signet")}
                        }
                    }
                }
                div { class: "pad",
                    h2 { class: "title", "{f.title}" }
                    if !local.is_empty() {
                        p { class: "native", lang: f.native_language.clone().unwrap_or_default(), "{local.join(\" · \")}" }
                    }
                    p { class: "facts",
                        img { class: "f", src: "/flags/{f.country.to_lowercase()}.svg", alt: "" }
                        span { "{nom_pays}" } span { "·" }
                        {icone("horloge")} span { "{f.total_time} min" } span { "·" }
                        span { "{f.difficulty}" }
                    }
                    p { class: "facts", "{moments.join(\" · \")}" if !f.dietary.is_empty() { " · {f.dietary.join(\", \")}" } }
                    if !f.allergens.is_empty() {
                        p { class: "allergenes", "Allergènes : {f.allergens.join(\", \").to_lowercase()}" }
                    }
                    div { class: "row-actions",
                        crate::ecrans::planifier::ActionsFiche { fiche: (*f).clone() }
                        Link { to: Route::ModeCuisine { id: f.id.clone() }, class: "btn g", {icone("lecture")} "Cuisiner" }
                    }
                    div { class: "links",
                        a { href: "{tiktok}", target: "_blank", rel: "noopener noreferrer", "TikTok" }
                        a { href: "{youtube}", target: "_blank", rel: "noopener noreferrer", "YouTube" }
                        a { href: "{google}", target: "_blank", rel: "noopener noreferrer", "Google Images" }
                    }
                    if !f.description.is_empty() { p { class: "description", "{f.description}" } }
                    div { class: "sec",
                        h3 { "Ingrédients" }
                        div { class: "step", role: "group", "aria-label": "Nombre de personnes",
                            button { "aria-label": "Une personne de moins", disabled: pour <= 1.0, onclick: move |_| portions.set(Some((pour - 1.0).max(1.0))), {icone("moins")} }
                            span { "{pour} pers." }
                            button { "aria-label": "Une personne de plus", disabled: pour >= 24.0, onclick: move |_| portions.set(Some((pour + 1.0).min(24.0))), {icone("plus")} }
                        }
                    }
                    ul { class: "ingredients",
                        for (i, ing) in f.ingredients.iter().enumerate() {
                            li { key: "{i}", class: "li",
                                span { "{ing.item}" if let Some(n) = ing.note.as_ref() { small { " {n}" } } }
                                span { "{quantite_lisible(ing.quantity.map(|q| q * facteur), ing.unit.as_deref())}" }
                            }
                        }
                    }
                    div { class: "sec", h3 { "Étapes" } }
                    ol { class: "etapes",
                        for (i, e) in f.steps.iter().enumerate() {
                            li { key: "{i}", span { class: "num", "{i + 1}" } p { "{e}" } }
                        }
                    }
                    if !f.tip.is_empty() {
                        div { class: "conseil", h3 { "Le conseil Cuisine Commune" } p { "{f.tip}" } }
                    }
                    if !f.storage.is_empty() {
                        div { class: "conseil", h3 { "Conservation" } p { "{f.storage}" } }
                    }
                    if !f.cultural_note.is_empty() {
                        div { class: "conseil", h3 { "Dans son pays" } p { "{f.cultural_note}" } }
                    }
                    crate::creation::PartageStory { id: f.id.clone() }
                }
            }
        }
    };
    rsx! {
        div { class: "fiche",
            Haut { titre: "Recette", retour: true }
            div { class: "defile", {corps} }
        }
    }
}

#[component]
fn Visuel(ligne: Option<Rc<Ligne>>, titre: String) -> Element {
    match ligne.as_ref().and_then(|l| l.image(480).map(|m| (m, l.image(960).unwrap_or_default()))) {
        Some((moyenne, grande)) => rsx! {
            img { class: "hero", src: "{moyenne}", srcset: "{moyenne} 480w, {grande} 960w", sizes: "(min-width: 900px) 50vw, 100vw", alt: "{titre}", decoding: "async" }
        },
        None => rsx! { div { class: "hero noimg", role: "img", "aria-label": "Image à venir", span { "Image à venir" } } },
    }
}

/// `/recette/lien/<pays>/<slug>` : ancien lien, résolu par l’index du pays.
#[component]
pub fn AncienLien(pays: String, slug: String) -> Element {
    let etat = use_context::<Etat>();
    let navigateur = use_navigator();
    let index = etat.index.read();
    let trouve = index.0.iter().find(|(p, _)| *p == pays).and_then(|(_, l)| l.iter().find(|x| x.slug == slug).map(|x| x.id.clone()));
    let charge = index.a(&pays) || etat.meta.read().as_ref().is_some_and(|m| index.0.len() == m.ordre.len());
    use_effect(use_reactive!(|trouve| if let Some(id) = trouve { navigateur.replace(Route::FicheRecette { id }); }));
    rsx! {
        Haut { titre: "Recette", retour: true }
        if charge && trouve.is_none() {
            div { class: "message-plein", h2 { "Recette introuvable" } p { "Ce lien ne correspond plus à une recette." } Link { to: Route::Explorer {}, class: "btn g", "Explorer les recettes" } }
        } else {
            p { class: "attente", "Ouverture de la recette…" }
        }
    }
}

/// Durée en minutes citée par une étape (« 10 minutes », « 2 heures »), pour le minuteur.
fn duree_citee(etape: &str) -> Option<u32> {
    let mots: Vec<&str> = etape.split(|c: char| c.is_whitespace() || c == '\u{a0}').collect();
    for (i, m) in mots.iter().enumerate() {
        let Ok(n) = m.parse::<u32>() else { continue };
        match mots.get(i + 1).map(|s| s.trim_end_matches([',', '.', ';', ')'])) {
            Some("minutes" | "minute" | "min") => return Some(n),
            Some("heures" | "heure" | "h") => return Some(n * 60),
            _ => {}
        }
    }
    None
}

#[component]
pub fn ModeCuisine(id: String) -> Element {
    let (_, fiche) = use_fiche(id.clone());
    let navigateur = use_navigator();
    let mut etape = use_signal(|| 0usize);
    let mut ecran = use_signal(String::new);
    let mut minuteur = use_signal(|| None::<i64>);
    use_future(move || async move {
        if let Err(e) = appareil::garder_ecran_allume().await {
            ecran.set(e);
        }
    });
    // Le minuteur décompte une fois par seconde tant qu’il tourne.
    use_future(move || async move {
        loop {
            dormir(1000).await;
            let reste = *minuteur.peek();
            if let Some(s) = reste.filter(|s| *s > 0) {
                minuteur.set(Some(s - 1));
            }
        }
    });
    let resultat = fiche.read().clone();
    let Some(Ok(f)) = resultat else {
        return rsx! { div { class: "cuisine", p { class: "attente", "Chargement…" } } };
    };
    let total = f.steps.len();
    let n = etape().min(total.saturating_sub(1));
    let texte = f.steps.get(n).cloned().unwrap_or_default();
    let duree = duree_citee(&texte);
    let id_retour = f.id.clone();
    rsx! {
        div { class: "cuisine", tabindex: "0", autofocus: true,
            onkeydown: move |e| match e.key() {
                Key::ArrowRight => etape.set((n + 1).min(total - 1)),
                Key::ArrowLeft => etape.set(n.saturating_sub(1)),
                _ => {}
            },
            header { class: "haut",
                button { class: "bouton-icone", "aria-label": "Fermer le mode cuisine", onclick: move |_| { navigateur.replace(Route::FicheRecette { id: id_retour.clone() }); }, {icone("fermer")} }
                h1 { class: "titre", "{f.title}" }
                span { class: "bouton-icone" }
            }
            div { class: "progression", role: "progressbar", "aria-valuemin": "1", "aria-valuemax": "{total}", "aria-valuenow": "{n + 1}",
                for i in 0..total { i { key: "{i}", class: if i <= n { "fait" } else { "" } } }
            }
            p { class: "numero", "Étape {n + 1} sur {total}" }
            p { class: "texte-etape", "{texte}" }
            if let Some(m) = duree {
                div { class: "minuteur",
                    match minuteur() {
                        Some(s) if s > 0 => rsx! { span { class: "temps", "{s / 60}:{s % 60:02}" } button { class: "btn g", onclick: move |_| minuteur.set(None), "Arrêter" } },
                        Some(_) => rsx! { span { class: "temps fini", "Terminé" } button { class: "btn g", onclick: move |_| minuteur.set(None), "OK" } },
                        None => rsx! { button { class: "btn g", onclick: move |_| minuteur.set(Some(i64::from(m) * 60)), {icone("horloge")} "Minuteur {m} min" } },
                    }
                }
            }
            if !ecran.read().is_empty() { p { class: "note", "{ecran}" } }
            footer { class: "bar",
                button { class: "btn g big", disabled: n == 0, onclick: move |_| etape.set(n.saturating_sub(1)), {icone("retour")} "Précédente" }
                if n + 1 < total {
                    button { class: "btn p big", onclick: move |_| etape.set(n + 1), "Suivante" {icone("suivant")} }
                } else {
                    Link { to: Route::FicheRecette { id: f.id.clone() }, class: "btn p big", {icone("coche")} "Terminé" }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn durees() {
        assert_eq!(super::duree_citee("Laisser mijoter 10 minutes à couvert."), Some(10));
        assert_eq!(super::duree_citee("Cuire 2 heures, puis servir."), Some(120));
        assert_eq!(super::duree_citee("Ajouter 3 œufs."), None);
    }
}
