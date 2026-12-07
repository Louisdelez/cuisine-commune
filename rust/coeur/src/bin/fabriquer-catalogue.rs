//! Fabrique le catalogue de la nouvelle application (étape 4 de la refonte) à partir de l’export
//! identique des 23 200 recettes (`rust/donnees/catalogue/`) et des images (`images-pays.json`) :
//!
//! - `pays.json` : ordre, noms, pays qui publient (toutes leurs images), fichiers et empreintes ;
//! - `<CC>.index.json` : une ligne par recette pour les listes, filtres et la recherche instantanée ;
//! - `<CC>.planning.json` : les champs du générateur de planning et des courses ;
//! - `<CC>.fiches.json` : les fiches complètes, chargées à l’ouverture d’une recette et en
//!   arrière-plan pour le hors-ligne ;
//!
//! en appliquant la liste rejouable des corrections d’étapes (`coeur/donnees/corrections-etapes/*.json`,
//! relues) : chaque correction vérifie que le texte d’origine n’a pas changé.
//!
//!   cargo run --release -p cuisine-coeur --bin fabriquer-catalogue -- <donnees> <sortie>
use cuisine_coeur::texte::cle;
use serde_json::{json, Map, Value};
use sha2::{Digest, Sha256};
use std::collections::{BTreeSet, HashMap};
use std::fs;
use std::path::{Path, PathBuf};

const MOMENTS: [&str; 5] = ["breakfast", "lunch", "dinner", "snack", "dessert"];

fn lire(chemin: &Path) -> Value {
    let texte = fs::read_to_string(chemin).unwrap_or_else(|e| panic!("{} : {e}", chemin.display()));
    serde_json::from_str(&texte).unwrap_or_else(|e| panic!("{} : {e}", chemin.display()))
}

fn empreinte(octets: &[u8]) -> String {
    Sha256::digest(octets).iter().take(8).map(|b| format!("{b:02x}")).collect()
}

/// Corrections d’étapes relues, par identifiant de recette : (indice, avant, après).
fn corrections(dossier: &Path) -> HashMap<String, Vec<(usize, String, String)>> {
    let mut toutes: HashMap<String, Vec<(usize, String, String)>> = HashMap::new();
    let Ok(fichiers) = fs::read_dir(dossier) else { return toutes };
    let mut fichiers: Vec<PathBuf> = fichiers.filter_map(|f| f.ok().map(|f| f.path())).filter(|p| p.extension().is_some_and(|e| e == "json")).collect();
    fichiers.sort();
    for f in fichiers {
        for c in lire(&f)["corrections"].as_array().into_iter().flatten() {
            let id = c["id"].as_str().expect("id").to_owned();
            let etape = c["etape"].as_u64().expect("etape") as usize;
            let (avant, apres) = (c["avant"].as_str().expect("avant").to_owned(), c["apres"].as_str().expect("apres").to_owned());
            toutes.entry(id).or_default().push((etape, avant, apres));
        }
    }
    toutes
}

/// Table des images (référence de chaque recette vers sa photo ou son illustration), comme
/// `getRecipePhotoPath` / `getRecipePhotoCredit` de l’ancienne application : une illustration
/// passe avant une photo.
fn table_images(donnees: &Path) -> Map<String, Value> {
    let mut images = Map::new();
    let photos = lire(&donnees.join("images/photos.json"));
    let suffixe = photos["assetSuffix"].as_str().expect("assetSuffix");
    for (id, sha1) in photos["recipePhotos"].as_object().expect("recipePhotos") {
        let sha1 = sha1.as_str().expect("empreinte");
        let source = &photos["photos"][sha1];
        let texte = |cle: &str| Value::String(source.get(cle).and_then(Value::as_str).unwrap_or_default().to_owned());
        images.insert(id.clone(), json!({
            "chemin": format!("/recipe-images/{{taille}}/{sha1}-{suffixe}.webp"),
            "genre": "photo", "auteur": texte("author"), "licence": texte("license"), "source": texte("sourceUrl"),
        }));
    }
    let mut collections: Vec<PathBuf> = fs::read_dir(donnees.join("images/illustrations")).map(|d| d.filter_map(|f| f.ok().map(|f| f.path())).collect()).unwrap_or_default();
    collections.sort();
    for fichier in collections.into_iter().filter(|p| p.extension().is_some_and(|e| e == "json")) {
        let code = fichier.file_stem().and_then(|s| s.to_str()).expect("nom de collection").to_owned();
        for (id, entree) in lire(&fichier)["illustrations"].as_object().expect("illustrations") {
            let actif = entree["assetId"].as_str().expect("assetId");
            images.insert(id.clone(), json!({ "chemin": format!("/recipe-illustrations/{code}/{{taille}}/{actif}.webp"), "genre": "illustration" }));
        }
    }
    images
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    // Données de référence (figées depuis le retrait de l’ancienne application, 7 décembre 2026).
    let donnees = args.get(1).map_or_else(|| PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("donnees"), PathBuf::from);
    let sortie = PathBuf::from(args.get(2).map_or("rust/appli/dist/catalogue", String::as_str));
    // Facultatif : dossier public des images, pour vérifier que chaque image référencée existe.
    let public = args.get(3).map(PathBuf::from);
    fs::create_dir_all(&sortie).expect("dossier de sortie");

    let index = lire(&donnees.join("catalogue/empreintes.json"));
    let pays_meta = lire(&donnees.join("pays.json"));
    let table = table_images(&donnees);
    if let Some(public) = &public {
        let manquantes: Vec<String> = table.values().flat_map(|i| ["160", "480", "960"].map(|t| i["chemin"].as_str().unwrap().replace("{taille}", t))).filter(|c| !public.join(c.trim_start_matches('/')).is_file()).collect();
        assert!(manquantes.is_empty(), "{} images absentes de {}, par exemple {:?}", manquantes.len(), public.display(), manquantes.iter().take(3).collect::<Vec<_>>());
        println!("{} images vérifiées sur le disque (3 tailles chacune)", table.len());
    }
    let images = &table;
    let images_pays = json!({ "ordre": pays_meta["ordre"], "pays": pays_meta["pays"] });
    let mut a_corriger = corrections(&PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("donnees/corrections-etapes"));
    let nb_corrections: usize = a_corriger.values().map(Vec::len).sum();

    let mut fichiers = Map::new();
    let mut publient = Vec::new();
    let mut total = 0;
    let (mut octets_index, mut octets_fiches) = (0, 0);
    for code in images_pays["ordre"].as_array().expect("ordre") {
        let code = code.as_str().unwrap();
        let mut recettes = lire(&donnees.join(format!("catalogue/{code}.json")));
        let recettes = recettes.as_array_mut().expect("liste");
        let mut avec_image = 0;
        let mut lignes = Vec::with_capacity(recettes.len());
        for r in recettes.iter_mut() {
            let id = r["id"].as_str().unwrap().to_owned();
            if let Some(liste) = a_corriger.remove(&id) {
                let etapes = r["steps"].as_array_mut().expect("steps");
                for (n, avant, apres) in liste {
                    assert_eq!(etapes.get(n).and_then(Value::as_str), Some(avant.as_str()), "{id} étape {n} : le texte d’origine a changé, correction à revoir");
                    etapes[n] = Value::String(apres);
                }
            }
            let image = images.get(&id).map(|i| i["chemin"].as_str().unwrap().to_owned());
            avec_image += usize::from(image.is_some());
            let moments = MOMENTS.iter().enumerate().filter(|(_, m)| r["mealTypes"].as_array().unwrap().iter().any(|x| x == *m)).fold(0u64, |a, (i, _)| a | (1 << i));
            let titre = r["title"].as_str().unwrap();
            let local = [r["nativeTitle"].as_str().unwrap(), r["romanizedTitle"].as_str().unwrap()].into_iter().filter(|t| *t != titre).collect::<BTreeSet<_>>().into_iter().collect::<Vec<_>>().join(" · ");
            // Mots de recherche hors titre (catégorie, ingrédients, étiquettes), dédoublonnés.
            let mut mots = BTreeSet::new();
            let titre_cle = cle(titre);
            let titre_mots: BTreeSet<&str> = titre_cle.split(' ').collect();
            let mut sources = vec![r["category"].as_str().unwrap().to_owned(), r["mainIngredient"].as_str().unwrap().to_owned(), local.clone()];
            sources.extend(r["tags"].as_array().unwrap().iter().map(|t| t.as_str().unwrap().to_owned()));
            sources.extend(r["ingredients"].as_array().unwrap().iter().map(|i| i["item"].as_str().unwrap().to_owned()));
            for s in &sources {
                for m in cle(s).split(' ').filter(|m| !m.is_empty() && !titre_mots.contains(m)) {
                    mots.insert(m.to_owned());
                }
            }
            lignes.push(json!([
                id, titre, local, moments, r["totalTime"], image.unwrap_or_default(), r["category"],
                r["dietary"], r["allergens"], r["difficulty"], r["slug"], mots.into_iter().collect::<Vec<_>>().join(" "),
            ]));
        }
        total += recettes.len();
        if avec_image == recettes.len() {
            publient.push(code.to_owned());
        }
        let texte_index = serde_json::to_string(&json!({ "version": 1, "pays": code, "colonnes": ["id", "titre", "local", "moments", "minutes", "image", "categorie", "regimes", "allergenes", "difficulte", "slug", "mots"], "recettes": lignes })).unwrap();
        let texte_fiches = serde_json::to_string(&recettes).unwrap();
        // Champs du planning et des courses seulement (sans étapes ni textes) : générateur et liste.
        let pour_planning: Vec<cuisine_coeur::recette::Recette> = recettes.iter().map(|r| serde_json::from_value(r.clone()).expect("recette")).collect();
        let texte_planning = serde_json::to_string(&pour_planning).unwrap();
        octets_index += texte_index.len();
        octets_fiches += texte_fiches.len();
        for (nom, texte) in [(format!("{code}.index.json"), &texte_index), (format!("{code}.fiches.json"), &texte_fiches), (format!("{code}.planning.json"), &texte_planning)] {
            fs::write(sortie.join(&nom), texte).expect("écriture");
            fichiers.insert(nom, Value::String(empreinte(texte.as_bytes())));
        }
    }
    assert!(a_corriger.is_empty(), "corrections pour des recettes inconnues : {:?}", a_corriger.keys().take(5).collect::<Vec<_>>());
    assert_eq!(total, index["total"].as_u64().unwrap() as usize, "nombre de recettes");
    let pays = json!({
        "version": 1,
        "total": total,
        "ordre": images_pays["ordre"],
        "pays": images_pays["pays"],
        "publient": publient,
        "fichiers": fichiers,
    });
    fs::write(sortie.join("pays.json"), serde_json::to_string(&pays).unwrap()).expect("écriture");
    println!(
        "{total} recettes, {} pays ({} publient), {nb_corrections} étapes corrigées → {} (index {} Ko, fiches {} Ko)",
        images_pays["ordre"].as_array().unwrap().len(), publient.len(), sortie.display(), octets_index / 1024, octets_fiches / 1024
    );
}
