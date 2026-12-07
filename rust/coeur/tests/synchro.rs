//! La synchronisation Rust doit produire les mêmes journaux et les mêmes fusions que
//! `src/lib/accountApi.ts` (ancienne application, retirée le 7 décembre 2026) : cas de référence
//! exportés de son code et figés dans `tests/donnees/references-synchro.json`.
use cuisine_coeur::synchro::{appliquer_delta, calculer_delta, compacter, lire_journal, Delta, Entree};
use serde_json::{json, Value};

fn references() -> Value {
    let chemin = concat!(env!("CARGO_MANIFEST_DIR"), "/tests/donnees/references-synchro.json");
    serde_json::from_str(&std::fs::read_to_string(chemin).expect("tests/donnees/references-synchro.json")).unwrap()
}

/// Comparaison dans l’ordre des clés, comme `JSON.stringify`.
fn texte(v: &Value) -> String {
    v.to_string()
}

#[test]
fn memes_deltas_et_memes_fusions() {
    let r = references();
    for cas in r["cas"].as_array().unwrap() {
        let nom = cas["nom"].as_str().unwrap();
        let delta = calculer_delta(&cas["avant"], &cas["apres"]);
        assert_eq!(texte(&serde_json::to_value(&delta).unwrap()), texte(&cas["delta"]), "delta « {nom} »");
        let relu: Delta = serde_json::from_value(cas["delta"].clone()).unwrap();
        assert_eq!(texte(&appliquer_delta(&r["serveur"], &relu)), texte(&cas["surServeur"]), "fusion serveur « {nom} »");
        assert_eq!(texte(&appliquer_delta(&cas["avant"], &relu)), texte(&cas["surAvant"]), "fusion locale « {nom} »");
        if nom != "rien" {
            assert_eq!(texte(&appliquer_delta(&cas["avant"], &relu)), texte(&cas["apres"]), "aller-retour « {nom} »");
        }
    }
}

#[test]
fn meme_compactage() {
    let r = references();
    let c = &r["compactage"];
    let entrees: Vec<Entree> = lire_journal(&c["entrees"]);
    assert_eq!(entrees.len(), c["entrees"].as_array().unwrap().len(), "journal relu en entier");
    let nouveau = || "(nouveau)".to_owned();
    assert_eq!(texte(&serde_json::to_value(compacter(&entrees, None, nouveau)).unwrap()), texte(&c["compacte"]));
    let protege = c["protege"].as_str().unwrap();
    assert_eq!(texte(&serde_json::to_value(compacter(&entrees, Some(protege), nouveau)).unwrap()), texte(&c["compacteProtege"]));
}

#[test]
fn journal_mal_forme_ecarte() {
    let brut = json!([
        {"mutationId": "pas-un-uuid", "createdAt": "x", "delta": {"changes": [{"kind": "set", "path": ["favorites"], "add": ["a"], "remove": []}]}},
        {"mutationId": "6f1c2a9e-1111-4222-8333-444455556666", "createdAt": "2026-12-06", "delta": {"changes": [
            {"kind": "set", "path": ["favorites"], "add": ["a", "a"], "remove": []},
            {"kind": "set", "path": ["password"], "add": ["x"], "remove": []},
            {"kind": "value", "path": ["plans", "__proto__"], "beforePresent": true, "before": null, "afterPresent": true, "after": 1},
            {"kind": "value", "path": ["activeCountry"], "beforePresent": true, "afterPresent": true, "after": "IT"},
            {"kind": "set", "path": ["favorites"], "add": [1], "remove": []}
        ]}},
        "texte", null
    ]);
    let entrees = lire_journal(&brut);
    assert_eq!(entrees.len(), 1);
    assert_eq!(serde_json::to_value(&entrees[0].delta).unwrap(), json!({"changes": [{"kind": "set", "path": ["favorites"], "add": ["a"], "remove": []}]}));
}
