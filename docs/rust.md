# Refonte en Rust

En décembre 2026, Cuisine Commune a été réécrite en Rust, côté navigateur comme côté serveur, sans rien perdre des installations existantes. La version Rust est en ligne depuis le 7 décembre 2026 ; la première version (React + Node) a été retirée le même jour et reste dans l’historique Git.

## Les quatre morceaux

| Dossier | Rôle |
|---|---|
| `rust/coeur` | Cœur partagé : clés de recherche et pertinence, générateur de planning (même tirage à graine fixe), agrégation des courses, rayons du magasin, synchronisation hors ligne (journal par ressource). Chaque fonction reprend exactement le code TypeScript de la première version : `cargo test -p cuisine-coeur --release` compare les résultats à des cas exportés de ce code avant son retrait (plannings, listes de courses, recherches, synchronisation, figés dans `rust/coeur/tests/donnees/`). |
| `rust/appli` | Application web en Dioxus compilée en WebAssembly : cadre à cinq onglets, accueil social, Explorer, fiche et mode cuisine, planning, courses, profil, création, pages légales. Fichier hors ligne `web/sw.js` écrit à la main. |
| `rust/serveur` | Serveur axum + sqlx : toutes les routes de l’ancien serveur à l’identique (même base, mêmes sessions, mêmes cookies, mêmes comptes Supabase), plus les routes nouvelles `/api/v2/…` de la nouvelle application. Migrations SQL embarquées depuis `server/migrations/`. |

## Catalogue

Les recettes ont été exportées à l’identique de la première version (une empreinte par recette) et sont depuis la référence (`rust/coeur/donnees/catalogue/`) ; `fabriquer-catalogue` (`cargo run -p cuisine-coeur --features outils --bin fabriquer-catalogue`) en tire, par pays, un index léger pour les listes et la recherche, les champs du planning et des courses, et les fiches complètes, chacun avec son empreinte dans l’adresse. Il applique au passage la liste relue des corrections d’étapes (`rust/coeur/donnees/corrections-etapes/`) : 2 110 étapes de 1 397 recettes demandaient encore un ingrédient retiré par la variante. La liste de référence des ingrédients (`rust/coeur/donnees/ingredients.json`) range les courses par rayons.

## Compatibilité avec les installations existantes

La nouvelle application relit telles quelles les clés de stockage de l’ancienne (compte, journal hors ligne, mode découverte, marqueurs de déconnexion et de suppression), garde l’adresse `/sw.js`, l’identité du manifeste et les noms des caches d’images. Les données nouvelles vivent sous des clés `cuisine.v2.*` ou dans des tables nouvelles. Deux règles de synchronisation s’ajoutent : un changement refusé par le serveur est mis de côté et signalé au lieu de bloquer les suivants, et un vieux changement n’écrase pas une valeur modifiée depuis sur un autre appareil.

Avant la mise en ligne, le passage de la première version à la nouvelle (et le retour) a été répété dix fois sur huit profils (visiteur, invité, connecté, changements en attente, changement refusé, vieux changement, déconnexion en attente, catalogue incomplet) ; le script de cette répétition reste dans l’historique Git.

## Essais

- Contrat HTTP : `rust/serveur/outils/essai-contrat.sh` (PostgreSQL jetable).
- Comptes Supabase : `rust/serveur/outils/essai-supabase.sh` (vrai GoTrue ; avant le retrait, le serveur Rust y a été comparé au serveur Node, réponses identiques).
- Navigateur : `rust/appli/outils/essai-*.mjs` contre `rust/appli/outils/serveur-local.sh`.
- Écrans : `rust/appli/outils/essai-responsive.mjs` (14 écrans × 12 formats × sombre et clair).
- Vitesse et hors ligne : `scripts/mesures-appli.mjs` (téléphone lent ou `PROFIL=moyen`).
