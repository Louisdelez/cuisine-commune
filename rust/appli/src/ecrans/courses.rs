//! Courses (étape 5, lot 4 ; maquettes 6, 28, 29 et 45) : la liste du jour, de la semaine ou du
//! mois, rangée par rayons dans l'ordre du magasin, les produits identiques regroupés, le rond à
//! cocher sous le pouce, l'ajout à la main, ce qu'on a toujours à la maison mis à part, le panier
//! et le partage. Les coches restent celles de l'application actuelle (`shoppingChecks`).
use crate::compte::use_compte;
use crate::ecrans::planning::{aujourdhui, libelle_semaine, plans_types, MOIS_LONGS};
use crate::{icone, Etat, Route};
use cuisine_coeur::courses::{agreger, periode, quantite_lisible, Liste};
use cuisine_coeur::date::Jour;
use cuisine_coeur::rayons::{Reference, AUTRES};
use cuisine_coeur::texte::cle;
use dioxus::prelude::*;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::{BTreeMap, HashSet};
use std::rc::Rc;

const CLE_AJOUTS: &str = "cuisine.v2.courses.ajouts";
const CLE_MAISON: &str = "cuisine.v2.courses.maison";
/// Ce qu'on a presque toujours à la maison : mis à part, à vérifier avant de partir.
const MAISON_PAR_DEFAUT: [&str; 6] = ["Sel fin", "Poivre noir", "Sucre en poudre", "Huile d’olive", "Huile de tournesol", "Eau"];

#[derive(Clone, Copy, Debug, PartialEq)]
enum Nature {
    Jour,
    Semaine,
    Mois,
}

impl Nature {
    fn code(self) -> &'static str {
        match self {
            Nature::Jour => "day",
            Nature::Semaine => "week",
            Nature::Mois => "month",
        }
    }
}

/// Article ajouté à la main (données nouvelles, sur l'appareil en attendant le serveur).
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
struct Ajout {
    id: String,
    nom: String,
    rayon: String,
    quantite: String,
    periode: String,
    fait: bool,
}

fn lire_ajouts() -> Vec<Ajout> {
    crate::compte::lire_json(CLE_AJOUTS).and_then(|v| serde_json::from_value(v).ok()).unwrap_or_default()
}

fn ecrire_ajouts(a: &[Ajout]) {
    if let (Some(s), Ok(t)) = (crate::compte::stockage(), serde_json::to_string(a)) {
        let _ = s.set_item(CLE_AJOUTS, &t);
    }
}

fn lire_maison() -> Vec<String> {
    crate::compte::lire_json(CLE_MAISON).and_then(|v| serde_json::from_value(v).ok()).unwrap_or_else(|| MAISON_PAR_DEFAUT.iter().map(|s| (*s).to_owned()).collect())
}

fn ecrire_maison(m: &[String]) {
    if let (Some(s), Ok(t)) = (crate::compte::stockage(), serde_json::to_string(m)) {
        let _ = s.set_item(CLE_MAISON, &t);
    }
}

/// Une ligne de la liste : un produit (plusieurs libellés de recettes regroupés sous son nom).
#[derive(Clone, Debug, PartialEq)]
struct Produit {
    nom: String,
    rayon: String,
    quantite: String,
    ids: Vec<String>,
    recettes: Vec<String>,
}

fn majuscule(t: &str) -> String {
    let mut c = t.chars();
    c.next().map(|p| p.to_uppercase().collect::<String>() + c.as_str()).unwrap_or_default()
}

/// Regroupe les articles agrégés par produit de la liste de référence ; les quantités de même
/// unité s'additionnent, les autres s'affichent côte à côte.
fn produits(liste: &Liste) -> Vec<Produit> {
    let reference = Reference::integree();
    let mut groupes: BTreeMap<String, (String, String, BTreeMap<String, Option<f64>>, Vec<String>, Vec<String>)> = BTreeMap::new();
    for a in &liste.articles {
        let (nom, rayon) = reference.trouver(&a.item).map_or_else(|| (majuscule(&a.item), AUTRES.to_owned()), |f| (f.nom.clone(), f.rayon.clone()));
        let g = groupes.entry(cle(&nom)).or_insert_with(|| (nom.clone(), rayon.clone(), BTreeMap::new(), Vec::new(), Vec::new()));
        let unite = a.unit.clone().unwrap_or_default();
        let q = g.2.entry(unite).or_insert(None);
        if let Some(x) = a.quantity {
            *q = Some(q.unwrap_or(0.0) + x);
        }
        g.3.push(a.id.clone());
        for r in &a.recipe_ids {
            if !g.4.contains(r) {
                g.4.push(r.clone());
            }
        }
    }
    groupes
        .into_values()
        .map(|(nom, rayon, quantites, ids, recettes)| {
            let quantite = quantites.iter().map(|(u, q)| quantite_lisible(*q, (!u.is_empty()).then_some(u.as_str()))).filter(|t| !t.is_empty()).collect::<Vec<_>>().join(" + ");
            Produit { nom, rayon, quantite, ids, recettes }
        })
        .collect()
}

fn libelle_periode(nature: Nature, ancre: Jour) -> String {
    let auj = aujourdhui();
    match nature {
        Nature::Jour if ancre == auj => "aujourd’hui".into(),
        Nature::Jour => format!("{} {}", ancre.civil().2, MOIS_LONGS[(ancre.civil().1 - 1) as usize]),
        Nature::Semaine if ancre.debut_semaine_iso() == auj.debut_semaine_iso() => "cette semaine".into(),
        Nature::Semaine => libelle_semaine(ancre.debut_semaine_iso()),
        Nature::Mois if ancre.debut_du_mois() == auj.debut_du_mois() => "ce mois-ci".into(),
        Nature::Mois => format!("{} {}", MOIS_LONGS[(ancre.civil().1 - 1) as usize], ancre.civil().0),
    }
}

#[component]
pub fn Courses() -> Element {
    let etat = use_context::<Etat>();
    let compte = use_compte();
    let mut nature = use_signal(|| Nature::Semaine);
    let mut ancre = use_signal(aujourdhui);
    let mut periode_ouverte = use_signal(|| false);
    let mut ajout_ouvert = use_signal(|| false);
    let mut maison_ouverte = use_signal(|| false);
    let mut panier_ouvert = use_signal(|| false);
    let mut ajouts = use_signal(lire_ajouts);
    let mut maison = use_signal(lire_maison);
    // Coches déjà là à l'ouverture : rangées dans « Dans le panier » ; celles faites ensuite
    // restent à leur place pour que la liste ne bouge pas pendant qu'on coche.
    let mut deja = use_signal(|| None::<(String, HashSet<String>)>);

    let liste = use_resource(move || async move {
        let plans_valeur = compte.lire("plans").unwrap_or(json!({}));
        let p = periode(nature().code(), ancre());
        let mut plans = plans_types(&plans_valeur);
        let (debut, fin) = (p.debut.to_string(), p.fin.to_string());
        let mut pays: Vec<String> = Vec::new();
        // Recettes ajoutées aux courses depuis leur fiche, sans être au planning.
        let ajoutees: Vec<_> = crate::ecrans::planifier::recettes_en_courses().into_iter().filter(|r| r.periode == p.cle).collect();
        if !ajoutees.is_empty() {
            let mut s = cuisine_coeur::planning::Semaine { week_key: "courses".into(), country: "MIXED".into(), slots: Default::default() };
            for (i, r) in ajoutees.iter().enumerate() {
                s.slots.insert(format!("{debut}:courses:{i}"), cuisine_coeur::planning::RepasPrevu { recipe_id: r.id.clone(), servings: r.portions, locked: false, country: r.pays.clone() });
            }
            plans.insert("courses".into(), s);
        }
        for s in plans.values() {
            for (k, r) in &s.slots {
                let d = &k[..k.len().min(10)];
                if d >= debut.as_str() && d <= fin.as_str() && !pays.contains(&r.country) {
                    pays.push(r.country.clone());
                }
            }
        }
        let recettes = etat.recettes_des(&pays).await?;
        Ok::<_, String>(Rc::new(agreger(&plans, &recettes, p)))
    });

    if compte.utilisateur.read().is_none() {
        return rsx! {
            header { class: "haut", span { class: "bouton-icone" } h1 { class: "titre", "Courses" } span { class: "actions" } }
            div { class: "message-plein",
                {icone("panier")}
                h2 { "Votre liste de courses" }
                p { "Connectez-vous pour retrouver la liste des repas que vous avez prévus." }
                Link { to: Route::Connexion {}, class: "btn p big", "Se connecter" }
            }
        };
    }

    let resultat = liste.read().clone();
    let libelle = libelle_periode(nature(), ancre());
    let corps = match resultat {
        None => rsx! { p { class: "attente", "Préparation de la liste…" } },
        Some(Err(e)) => rsx! { p { class: "attente", "Liste indisponible : {e}" } },
        Some(Ok(l)) => {
            let cle_periode = l.periode.cle.clone();
            let coches: HashSet<String> = compte.lire("shoppingChecks").and_then(|c| c.get(&cle_periode).cloned()).and_then(|v| serde_json::from_value::<Vec<String>>(v).ok()).unwrap_or_default().into_iter().collect();
            if deja.peek().as_ref().is_none_or(|(c, _)| *c != cle_periode) {
                deja.set(Some((cle_periode.clone(), coches.clone())));
            }
            let fige: HashSet<String> = deja.peek().as_ref().map(|(_, s)| s.clone()).unwrap_or_default();
            let tous = produits(&l);
            let maison_liste = maison();
            let a_la_maison = |p: &Produit| p.rayon == "placard" || maison_liste.iter().any(|m| cle(m) == cle(&p.nom));
            let fait = |p: &Produit| p.ids.iter().all(|i| coches.contains(i));
            let au_panier = |p: &Produit| p.ids.iter().all(|i| fige.contains(i));
            let mes_ajouts: Vec<Ajout> = ajouts().into_iter().filter(|a| a.periode == cle_periode).collect();
            let reference = Reference::integree();
            // Rayons dans l'ordre du magasin.
            let mut rayons: Vec<(String, String, Vec<Produit>, Vec<Ajout>)> = reference.rayons.iter().filter(|r| r.id != "placard").map(|r| (r.id.clone(), r.nom.clone(), Vec::new(), Vec::new())).collect();
            let mut verifier = Vec::new();
            let mut panier = Vec::new();
            for p in tous.iter().cloned() {
                if a_la_maison(&p) {
                    verifier.push(p);
                } else if au_panier(&p) {
                    panier.push(p);
                } else if let Some(r) = rayons.iter_mut().find(|r| r.0 == p.rayon).or_else(|| None) {
                    r.2.push(p);
                }
            }
            for a in mes_ajouts.iter().cloned() {
                if let Some(r) = rayons.iter_mut().find(|r| r.0 == a.rayon) {
                    r.3.push(a);
                } else if let Some(r) = rayons.iter_mut().find(|r| r.0 == AUTRES) {
                    r.3.push(a);
                }
            }
            rayons.retain(|r| !r.2.is_empty() || !r.3.is_empty());
            let total = tous.iter().filter(|p| !a_la_maison(p)).count() + mes_ajouts.len();
            let faits = tous.iter().filter(|p| !a_la_maison(p) && fait(p)).count() + mes_ajouts.iter().filter(|a| a.fait).count();
            if l.repas == 0 && mes_ajouts.is_empty() {
                rsx! {
                    div { class: "message-plein",
                        {icone("panier")}
                        h2 { "Rien à acheter pour {libelle}" }
                        p { "Prévoyez vos repas dans le planning : leurs ingrédients arrivent ici, rangés par rayons." }
                        Link { to: Route::Planning {}, class: "btn p big", {icone("etincelles")} "Remplir ma semaine" }
                        button { class: "btn g", onclick: move |_| ajout_ouvert.set(true), {icone("plus")} "Ajouter un article" }
                    }
                }
            } else {
                let titres = |ids: &[String]| -> String {
                    if ids.len() > 2 {
                        format!("{} recettes", ids.len())
                    } else {
                        let index = etat.index.read();
                        ids.iter().map(|i| index.trouver(i).map_or(i.clone(), |l| l.titre.split(" — ").next().unwrap_or(&l.titre).to_owned())).collect::<Vec<_>>().join(", ")
                    }
                };
                let colonnes = rayons.iter().map(|r| format!("{}fr", r.2.len() + r.3.len())).collect::<Vec<_>>().join(" ");
                let apercu_maison = verifier.iter().take(3).map(|p| p.nom.to_lowercase()).collect::<Vec<_>>().join(", ");
                rsx! {
                    div { class: "prog", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "{total}", "aria-valuenow": "{faits}", "aria-label": "Articles cochés",
                        div { class: "segs", style: "grid-template-columns:{colonnes}",
                            for r in rayons.iter() {
                                {
                                    let n = r.2.len() + r.3.len();
                                    let f = r.2.iter().filter(|p| fait(p)).count() + r.3.iter().filter(|a| a.fait).count();
                                    let part = if n == 0 { 0.0 } else { 100.0 * f as f64 / n as f64 };
                                    rsx! { i { key: "{r.0}", style: "background:linear-gradient(90deg,var(--success) {part}%,var(--surface-3) {part}%)" } }
                                }
                            }
                        }
                        span { "{faits} / {total}" }
                    }
                    button { class: "add", onclick: move |_| ajout_ouvert.set(true), {icone("plus")} "Ajouter un article" }
                    div { class: "rayons",
                        for r in rayons.iter() {
                            section { key: "{r.0}", class: "rayon",
                                h2 { class: "aisle", span { "{r.1}" } span { "{r.2.iter().filter(|p| fait(p)).count() + r.3.iter().filter(|a| a.fait).count()} sur {r.2.len() + r.3.len()}" } }
                                for p in r.2.iter().cloned() {
                                    {
                                        let coche = fait(&p);
                                        let ids = p.ids.clone();
                                        let sous = titres(&p.recettes);
                                        rsx! {
                                            button { key: "{p.nom}", class: if coche { "it done" } else { "it" }, role: "checkbox", "aria-checked": "{coche}",
                                                onclick: { let c = cle_periode.clone(); move |_| basculer(compte, &c, ids.clone(), !coche) },
                                                span { class: "nm", "{p.nom}" small { "{sous}" } }
                                                span { class: "q", "{p.quantite}" }
                                                span { class: "ck", if coche { {icone("coche")} } }
                                            }
                                        }
                                    }
                                }
                                for a in r.3.iter().cloned() {
                                    button { key: "{a.id}", class: if a.fait { "it done" } else { "it" }, role: "checkbox", "aria-checked": "{a.fait}",
                                        onclick: { let id = a.id.clone(); move |_| basculer_ajout(ajouts, &id) },
                                        span { class: "nm", "{a.nom}" small { "Ajouté à la main" } }
                                        span { class: "q", "{a.quantite}" }
                                        span { class: "ck", if a.fait { {icone("coche")} } }
                                    }
                                }
                            }
                        }
                    }
                    if !verifier.is_empty() {
                        button { class: "fold", onclick: move |_| maison_ouverte.set(!maison_ouverte()), "aria-expanded": "{maison_ouverte()}",
                            span { b { "À vérifier chez vous" } small { " · {apercu_maison}…" } }
                            {icone(if maison_ouverte() { "chevron_bas" } else { "suivant" })}
                        }
                        if maison_ouverte() {
                            div { class: "rayon",
                                for p in verifier.iter().cloned() {
                                    {
                                        let coche = fait(&p);
                                        let ids = p.ids.clone();
                                        let nom = p.nom.clone();
                                        rsx! {
                                            div { key: "{p.nom}", class: "it-ligne",
                                                button { class: if coche { "it done" } else { "it" }, role: "checkbox", "aria-checked": "{coche}", onclick: { let c = cle_periode.clone(); move |_| basculer(compte, &c, ids.clone(), !coche) },
                                                    span { class: "nm", "{p.nom}" } span { class: "q", "{p.quantite}" } span { class: "ck", if coche { {icone("coche")} } }
                                                }
                                                if p.rayon != "placard" {
                                                    button { class: "lien-texte", onclick: move |_| { let m: Vec<String> = maison().into_iter().filter(|x| cle(x) != cle(&nom)).collect(); ecrire_maison(&m); maison.set(m); }, "Remettre dans la liste" }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    if !panier.is_empty() {
                        button { class: "fold", onclick: move |_| panier_ouvert.set(!panier_ouvert()), "aria-expanded": "{panier_ouvert()}",
                            span { b { "Dans le panier" } small { " · {panier.len()} articles" } }
                            {icone(if panier_ouvert() { "chevron_bas" } else { "suivant" })}
                        }
                        if panier_ouvert() {
                            div { class: "rayon",
                                for p in panier.iter().cloned() {
                                    {
                                        let coche = fait(&p);
                                        let ids = p.ids.clone();
                                        rsx! {
                                            button { key: "{p.nom}", class: if coche { "it done" } else { "it" }, role: "checkbox", "aria-checked": "{coche}", onclick: { let c = cle_periode.clone(); move |_| basculer(compte, &c, ids.clone(), !coche) },
                                                span { class: "nm", "{p.nom}" } span { class: "q", "{p.quantite}" } span { class: "ck", if coche { {icone("coche")} } }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    p { class: "note-bas", "{l.repas} repas · rayons dans l’ordre d’un supermarché" }
                }
            }
        }
    };

    let partager = move |_| {
        let Some(Ok(l)) = liste.read().clone() else { return };
        let maison_liste = maison();
        let coches: HashSet<String> = compte.lire("shoppingChecks").and_then(|c| c.get(&l.periode.cle).cloned()).and_then(|v| serde_json::from_value::<Vec<String>>(v).ok()).unwrap_or_default().into_iter().collect();
        let reference = Reference::integree();
        let mut texte = format!("Courses · {}\n", libelle_periode(nature(), ancre()));
        let tous = produits(&l);
        for r in reference.rayons.iter().filter(|r| r.id != "placard") {
            let lignes: Vec<String> = tous.iter().filter(|p| p.rayon == r.id && !p.ids.iter().all(|i| coches.contains(i)) && !maison_liste.iter().any(|m| cle(m) == cle(&p.nom)))
                .map(|p| if p.quantite.is_empty() { format!("- {}", p.nom) } else { format!("- {} : {}", p.nom, p.quantite) }).collect();
            if !lignes.is_empty() {
                texte.push_str(&format!("\n{}\n{}\n", r.nom, lignes.join("\n")));
            }
        }
        for a in ajouts().iter().filter(|a| a.periode == l.periode.cle && !a.fait) {
            texte.push_str(&format!("- {} {}\n", a.nom, a.quantite));
        }
        if let Some(w) = web_sys::window() {
            let n = w.navigator();
            let donnees = js_sys::Object::new();
            let _ = js_sys::Reflect::set(&donnees, &"title".into(), &"Liste de courses".into());
            let _ = js_sys::Reflect::set(&donnees, &"text".into(), &texte.as_str().into());
            match js_sys::Reflect::get(&n, &"share".into()).ok().and_then(|p| wasm_bindgen::JsCast::dyn_into::<js_sys::Function>(p).ok()) {
                Some(f) => { let _ = f.call1(&n, &donnees); }
                None => { let _ = n.clipboard().write_text(&texte); }
            }
        }
    };

    let periode_actuelle = liste.read().as_ref().and_then(|r| r.as_ref().ok()).map(|l| l.periode.cle.clone()).unwrap_or_default();
    rsx! {
        div { class: "courses",
            header { class: "haut planning-haut",
                h1 { class: "titre", "Courses" }
                button { class: "periode", "aria-haspopup": "dialog", onclick: move |_| periode_ouverte.set(true), "{libelle}" {icone("chevron_bas")} }
                span { class: "vide" }
                button { class: "bouton-icone", "aria-label": "Partager la liste", onclick: partager, {icone("partager")} }
            }
            div { class: "defile", {corps} }
            if periode_ouverte() {
                div { class: "voile", onclick: move |_| periode_ouverte.set(false) }
                div { class: "panneau", role: "dialog", "aria-modal": "true", "aria-label": "Période", tabindex: "-1", autofocus: true,
                    onkeydown: move |e| if e.key() == Key::Escape { periode_ouverte.set(false) },
                    div { class: "poignee" }
                    header { class: "panneau-haut", span {} h2 { "Période" } button { class: "bouton-icone", "aria-label": "Fermer", onclick: move |_| periode_ouverte.set(false), {icone("fermer")} } }
                    div { class: "panneau-corps",
                        div { class: "segments",
                            for (n, nom) in [(Nature::Jour, "Jour"), (Nature::Semaine, "Semaine"), (Nature::Mois, "Mois")] {
                                button { key: "{nom}", class: if nature() == n { "seg on" } else { "seg" }, "aria-pressed": "{nature() == n}", onclick: move |_| nature.set(n), "{nom}" }
                            }
                        }
                        div { class: "navigation-periode",
                            button { class: "btn g", onclick: move |_| { let a = ancre(); ancre.set(match nature() { Nature::Mois => a.debut_du_mois().plus(-1), Nature::Jour => a.plus(-1), Nature::Semaine => a.plus(-7) }); }, {icone("retour")} "Précédent" }
                            button { class: "btn g", onclick: move |_| ancre.set(aujourdhui()), "Maintenant" }
                            button { class: "btn g", onclick: move |_| { let a = ancre(); ancre.set(match nature() { Nature::Mois => a.fin_du_mois().plus(1), Nature::Jour => a.plus(1), Nature::Semaine => a.plus(7) }); }, "Suivant" {icone("suivant")} }
                        }
                    }
                }
            }
            if ajout_ouvert() {
                AjoutArticle { periode: periode_actuelle.clone(), fermer: move |nouvel: Option<Ajout>| {
                    if let Some(n) = nouvel { let mut a = ajouts(); a.push(n); ecrire_ajouts(&a); ajouts.set(a); }
                    ajout_ouvert.set(false);
                } }
            }
        }
    }
}

/// Coche ou décoche les articles d'un produit pour la période (`shoppingChecks`).
fn basculer(compte: crate::compte::Compte, cle_periode: &str, ids: Vec<String>, cocher: bool) {
    let cle_periode = cle_periode.to_owned();
    compte.modifier(move |u| {
        if !u.get("shoppingChecks").is_some_and(Value::is_object) {
            u["shoppingChecks"] = json!({});
        }
        let checks = u["shoppingChecks"].as_object_mut().unwrap();
        let mut liste: Vec<String> = checks.get(&cle_periode).and_then(|v| serde_json::from_value(v.clone()).ok()).unwrap_or_default();
        for id in &ids {
            let present = liste.contains(id);
            if cocher && !present {
                liste.push(id.clone());
            } else if !cocher && present {
                liste.retain(|x| x != id);
            }
        }
        if liste.is_empty() {
            checks.shift_remove(&cle_periode);
        } else {
            checks.insert(cle_periode.clone(), json!(liste));
        }
    });
}

fn basculer_ajout(mut ajouts: Signal<Vec<Ajout>>, id: &str) {
    let mut a = ajouts();
    if let Some(x) = a.iter_mut().find(|x| x.id == id) {
        x.fait = !x.fait;
    }
    ecrire_ajouts(&a);
    ajouts.set(a);
}

const SUGGESTIONS: [&str; 6] = ["Pain", "Œufs", "Bananes", "Yaourts", "Lait", "Café"];

/// Ajouter un article à la main (maquette 28) : le rayon est trouvé tout seul.
#[component]
fn AjoutArticle(periode: String, fermer: EventHandler<Option<Ajout>>) -> Element {
    let mut nom = use_signal(String::new);
    let mut quantite = use_signal(String::new);
    let mut rayon_choisi = use_signal(|| None::<String>);
    let reference = Reference::integree();
    let devine = reference.trouver(&nom()).map_or(AUTRES.to_owned(), |f| f.rayon.clone());
    let rayon = rayon_choisi().unwrap_or(devine);
    let nom_rayon = reference.rayons.iter().find(|r| r.id == rayon).map_or("Autres".to_owned(), |r| r.nom.clone());
    let mut choix_rayon = use_signal(|| false);
    let valider = {
        let periode = periode.clone();
        let rayon = rayon.clone();
        move || {
            let n = nom().trim().to_owned();
            if n.is_empty() {
                return;
            }
            fermer.call(Some(Ajout { id: crate::api::uuid(), nom: majuscule(&n.chars().take(80).collect::<String>()), rayon: rayon.clone(), quantite: quantite().trim().chars().take(30).collect(), periode: periode.clone(), fait: false }));
        }
    };
    let valider2 = valider.clone();
    rsx! {
        div { class: "voile", onclick: move |_| fermer.call(None) }
        div { class: "panneau", role: "dialog", "aria-modal": "true", "aria-label": "Ajouter un article",
            onkeydown: move |e| if e.key() == Key::Escape { fermer.call(None) },
            div { class: "poignee" }
            header { class: "panneau-haut centre", h2 { "Ajouter un article" } }
            form { class: "panneau-corps ajout-article", onsubmit: move |e: FormEvent| { e.prevent_default(); valider2(); },
                input { class: "champ", value: "{nom}", placeholder: "Par exemple : lait d’avoine", "aria-label": "Article", autofocus: true, maxlength: "80", oninput: move |e| { nom.set(e.value()); rayon_choisi.set(None); } }
                div { class: "choix",
                    for s in SUGGESTIONS { button { key: "{s}", r#type: "button", class: "chip", onclick: move |_| nom.set(s.to_owned()), "{s}" } }
                }
                button { r#type: "button", class: "ligne-reglage", onclick: move |_| choix_rayon.set(!choix_rayon()), span { "Rayon" } small { "{nom_rayon}" } }
                if choix_rayon() {
                    div { class: "choix",
                        for r in reference.rayons.iter().filter(|r| r.id != "placard") {
                            button { key: "{r.id}", r#type: "button", class: if r.id == rayon { "chip on" } else { "chip" }, onclick: { let id = r.id.clone(); move |_| { rayon_choisi.set(Some(id.clone())); choix_rayon.set(false); } }, "{r.nom}" }
                        }
                    }
                }
                label { class: "ligne-reglage", span { "Quantité" }
                    input { value: "{quantite}", placeholder: "1 l, 2 paquets…", "aria-label": "Quantité", maxlength: "30", oninput: move |e| quantite.set(e.value()) }
                }
                button { class: "btn p big", r#type: "submit", disabled: nom().trim().is_empty(), "Ajouter" }
            }
        }
    }
}
