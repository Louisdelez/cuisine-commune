//! Embarque `server/migrations/*.sql` (mêmes fichiers et même ordre que `runMigrations`).
use std::{env, fs, path::PathBuf};

fn main() {
    let manifest = PathBuf::from(env::var("CARGO_MANIFEST_DIR").unwrap());
    let directory = manifest.join("../../server/migrations").canonicalize().expect("server/migrations introuvable");
    println!("cargo:rerun-if-changed={}", directory.display());
    let mut files: Vec<String> = fs::read_dir(&directory)
        .unwrap()
        .filter_map(|entry| entry.ok()?.file_name().into_string().ok())
        .filter(|name| name.starts_with(|c: char| c.is_ascii_digit()) && name.ends_with(".sql"))
        .collect();
    files.sort();
    let mut code = String::from("static MIGRATIONS: &[(&str, &str)] = &[\n");
    for file in files {
        let path = directory.join(&file);
        println!("cargo:rerun-if-changed={}", path.display());
        code.push_str(&format!("    ({:?}, include_str!({:?})),\n", file.trim_end_matches(".sql"), path.display().to_string()));
    }
    code.push_str("];\n");
    fs::write(PathBuf::from(env::var("OUT_DIR").unwrap()).join("migrations.rs"), code).unwrap();
}
