//! Le cœur Rust doit donner exactement les mêmes résultats que le code TypeScript actuel.
//! Le catalogue figé (`donnees/catalogue/`) et les cas de référence exportés du code TypeScript
//! (`tests/donnees/references-coeur.json`) sont gardés depuis le retrait de l’ancienne application.
use cuisine_coeur::courses::{agreger, periode, quantite_lisible};
use cuisine_coeur::date::Jour;
use cuisine_coeur::planning::{generer_periode, Options, Preferences, Semaine};
use cuisine_coeur::recette::Recette;
use cuisine_coeur::recherche::{score, Champs};
use cuisine_coeur::texte::{cle, mentionne, mots};
use indexmap::IndexMap;
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::path::PathBuf;
use std::sync::OnceLock;

fn donnees() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("donnees")
}

fn lire(chemin: PathBuf) -> Value {
    serde_json::from_str(&std::fs::read_to_string(&chemin).unwrap_or_else(|_| panic!("{} absent", chemin.display()))).unwrap()
}

/// Les 23 200 recettes, dans l’ordre du catalogue actuel, en valeurs JSON brutes.
fn brutes() -> &'static Vec<Value> {
    static B: OnceLock<Vec<Value>> = OnceLock::new();
    B.get_or_init(|| {
        let index = lire(donnees().join("catalogue/empreintes.json"));
        let mut par_id = std::collections::HashMap::new();
        for pays in index["pays"].as_array().unwrap() {
            for r in lire(donnees().join(format!("catalogue/{}.json", pays.as_str().unwrap()))).as_array().unwrap() {
                par_id.insert(r["id"].as_str().unwrap().to_owned(), r.clone());
            }
        }
        index["ordre"].as_array().unwrap().iter().map(|id| par_id.remove(id.as_str().unwrap()).unwrap()).collect()
    })
}

fn recettes() -> &'static Vec<Recette> {
    static R: OnceLock<Vec<Recette>> = OnceLock::new();
    R.get_or_init(|| brutes().iter().map(|v| serde_json::from_value(v.clone()).unwrap()).collect())
}

fn references() -> &'static Value {
    static R: OnceLock<Value> = OnceLock::new();
    R.get_or_init(|| lire(PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tests/donnees/references-coeur.json")))
}

/// Écriture JSON « à la JavaScript » : clés dans leur ordre, entiers sans « .0 ».
fn js(v: &Value) -> String {
    match v {
        Value::Number(n) => {
            let f = n.as_f64().unwrap();
            if f == f.trunc() && f.abs() < 1e21 { format!("{}", f as i64) } else { format!("{f}") }
        }
        Value::Array(a) => format!("[{}]", a.iter().map(js).collect::<Vec<_>>().join(",")),
        Value::Object(o) => format!("{{{}}}", o.iter().map(|(k, v)| format!("{}:{}", serde_json::to_string(k).unwrap(), js(v))).collect::<Vec<_>>().join(",")),
        autre => autre.to_string(),
    }
}

/// Forme canonique (clés triées) comme `canonique` de `scripts/export-catalogue.mjs`.
fn canonique(v: &Value) -> String {
    match v {
        Value::Array(a) => format!("[{}]", a.iter().map(canonique).collect::<Vec<_>>().join(",")),
        Value::Object(o) => {
            let mut cles: Vec<&String> = o.keys().collect();
            cles.sort();
            format!("{{{}}}", cles.iter().map(|k| format!("{}:{}", serde_json::to_string(k).unwrap(), canonique(&o[*k]))).collect::<Vec<_>>().join(","))
        }
        autre => autre.to_string(),
    }
}

#[test]
fn les_23_200_recettes_sont_identiques() {
    let index = lire(donnees().join("catalogue/empreintes.json"));
    let empreintes = index["empreintes"].as_object().unwrap();
    let mut identiques = 0;
    for r in brutes() {
        let empreinte: String = Sha256::digest(canonique(r).as_bytes()).iter().map(|b| format!("{b:02x}")).collect();
        if empreintes[r["id"].as_str().unwrap()].as_str() == Some(empreinte.as_str()) {
            identiques += 1;
        }
    }
    assert_eq!(identiques, 23_200, "{identiques} recettes identiques sur 23 200");
    assert_eq!(recettes().len(), 23_200);
}

#[test]
fn memes_cles_de_recherche() {
    let mut differences = Vec::new();
    for paire in references()["cles"].as_array().unwrap() {
        let (texte, attendu) = (paire[0].as_str().unwrap(), paire[1].as_str().unwrap());
        if cle(texte) != attendu {
            differences.push(format!("{texte:?} → {:?} au lieu de {attendu:?}", cle(texte)));
        }
    }
    assert!(differences.is_empty(), "{} clés différentes :\n{}", differences.len(), differences.join("\n"));
    for cas in references()["mentions"].as_array().unwrap() {
        assert_eq!(mentionne(cas[0].as_str().unwrap(), cas[1].as_str().unwrap()), cas[2].as_bool().unwrap(), "{cas}");
    }
}

#[test]
fn meme_pertinence_de_recherche() {
    let pays = references()["pays"].as_object().unwrap();
    let champs: Vec<Champs> = recettes().iter().map(|r| {
        let p = &pays[&r.country];
        Champs::de(r, p["name"].as_str().unwrap(), p["adjective"].as_str().unwrap())
    }).collect();
    for cas in references()["pertinence"].as_array().unwrap() {
        let m = mots(cas["requete"].as_str().unwrap());
        let scores: Vec<u32> = champs.iter().map(|c| score(c, &m)).collect();
        let trouves = scores.iter().filter(|s| **s > 0).count();
        assert_eq!(trouves as u64, cas["trouves"].as_u64().unwrap(), "{}", cas["requete"]);
        let mut tries: Vec<(usize, u32)> = scores.iter().enumerate().filter(|(_, s)| **s > 0).map(|(i, s)| (i, *s)).collect();
        tries.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(&b.0)));
        let premiers: Vec<Value> = tries.iter().take(10).map(|(i, s)| serde_json::json!([recettes()[*i].id, s])).collect();
        assert_eq!(Value::Array(premiers), cas["premiers"], "{}", cas["requete"]);
    }
}

#[test]
fn memes_plannings() {
    for cas in references()["plannings"].as_array().unwrap() {
        let preferences: Preferences = serde_json::from_value(cas["preferences"].clone()).unwrap();
        let options: Options = serde_json::from_value(cas["options"].clone()).unwrap();
        let existants: IndexMap<String, Semaine> = serde_json::from_value(cas["existants"].clone()).unwrap();
        let debut = Jour::lire(cas["debut"].as_str().unwrap()).unwrap();
        let jours: Vec<Jour> = (0..cas["jours"].as_i64().unwrap()).map(|i| debut.plus(i)).collect();
        let obtenu = generer_periode(recettes(), &jours, &preferences, &existants, &options);
        assert_eq!(js(&serde_json::to_value(&obtenu).unwrap()), js(&cas["resultat"]), "planning « {} »", cas["nom"]);
    }
}

#[test]
fn memes_listes_de_courses() {
    for cas in references()["courses"].as_array().unwrap() {
        let plans: IndexMap<String, Semaine> = serde_json::from_value(cas["plans"].clone()).unwrap();
        let ancre = Jour::lire(cas["ancre"].as_str().unwrap()).unwrap();
        let liste = agreger(&plans, recettes(), periode(cas["periode"].as_str().unwrap(), ancre));
        let attendu = &cas["resultat"];
        assert_eq!(liste.repas as u64, attendu["mealCount"].as_u64().unwrap(), "{}", cas["nom"]);
        assert_eq!(serde_json::to_value(&liste.pays).unwrap(), attendu["countries"], "{}", cas["nom"]);
        assert_eq!(liste.periode.cle, attendu["scopeKey"].as_str().unwrap());
        let obtenus: Vec<Value> = liste.articles.iter().map(|a| {
            let mut v = serde_json::to_value(a).unwrap();
            v["affiche"] = Value::String(quantite_lisible(a.quantity, a.unit.as_deref()));
            v
        }).collect();
        let attendus = attendu["items"].as_array().unwrap();
        assert_eq!(obtenus.len(), attendus.len(), "{} : nombre d’articles", cas["nom"]);
        for (o, a) in obtenus.iter().zip(attendus) {
            let (qo, qa) = (o["quantity"].as_f64(), a["quantity"].as_f64());
            assert!(match (qo, qa) { (Some(x), Some(y)) => (x - y).abs() <= 1e-9 * y.abs().max(1.0), (None, None) => true, _ => false }, "{} : quantité de {}", cas["nom"], a["id"]);
            for champ in ["id", "item", "unit", "notes", "recipeIds", "affiche"] {
                assert_eq!(o.get(champ), a.get(champ), "{} : {} de {}", cas["nom"], champ, a["id"]);
            }
        }
    }
}

#[test]
fn rayons_couvrent_80_pour_cent_des_lignes() {
    let reference = cuisine_coeur::rayons::Reference::integree();
    let (mut toutes, mut rangees) = (0usize, 0usize);
    for r in recettes() {
        for i in &r.ingredients {
            toutes += 1;
            rangees += usize::from(reference.trouver(&i.item).is_some());
        }
    }
    let part = rangees as f64 / toutes as f64;
    eprintln!("rayons : {rangees} lignes rangées sur {toutes} ({:.1} %)", part * 100.0);
    assert!(part >= 0.80, "{:.1} % seulement", part * 100.0);
}
