//! Recalcule `donnees/catalogue/empreintes.json` après une modification VOULUE du catalogue
//! (correction d’une recette, nouveau pays) : une empreinte SHA-256 par recette, sur sa forme
//! canonique (clés triées), et l’ordre du catalogue (pays de `pays.json`, puis ordre des fichiers).
//! Le test « 23 200 recettes identiques » de `tests/references.rs` vérifie ensuite ces empreintes.
//!
//!   cargo run -p cuisine-coeur --features outils --bin empreintes
use serde_json::{json, Map, Value};
use sha2::{Digest, Sha256};
use std::fs;
use std::path::PathBuf;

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

fn main() {
    let donnees = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("donnees");
    let pays: Value = serde_json::from_str(&fs::read_to_string(donnees.join("pays.json")).expect("pays.json")).expect("pays.json valide");
    let ordre_pays: Vec<String> = pays["ordre"].as_array().expect("ordre").iter().map(|p| p.as_str().unwrap().to_owned()).collect();
    let (mut ordre, mut empreintes) = (Vec::new(), Map::new());
    for code in &ordre_pays {
        let recettes: Value = serde_json::from_str(&fs::read_to_string(donnees.join(format!("catalogue/{code}.json"))).expect("fichier du pays")).expect("JSON valide");
        for r in recettes.as_array().expect("liste") {
            let id = r["id"].as_str().expect("id").to_owned();
            let e: String = Sha256::digest(canonique(r).as_bytes()).iter().map(|b| format!("{b:02x}")).collect();
            assert!(empreintes.insert(id.clone(), Value::String(e)).is_none(), "identifiant en double : {id}");
            ordre.push(Value::String(id));
        }
    }
    let total = ordre.len();
    let sortie = json!({ "version": 1, "total": total, "pays": ordre_pays, "ordre": ordre, "empreintes": empreintes });
    fs::write(donnees.join("catalogue/empreintes.json"), serde_json::to_string(&sortie).unwrap()).expect("écriture");
    println!("{total} recettes, {} pays → donnees/catalogue/empreintes.json", ordre_pays.len());
}
