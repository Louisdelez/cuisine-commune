# Catalogue de recettes

## Ce qu’il contient

- **29 pays × 800 recettes** = 23 200 : par pays, 200 matin, 200 midi, 200 soir, 100 goûters et 100 desserts, en 80 familles de 10 variantes.
- Identifiant stable `<pays>-<numéro sur 3 chiffres>-<famille>-<variante>` (par exemple `ru-001-breakfast-blini-smetana`) : il ne change jamais, les anciens liens `#recette/<PAYS>/<slug>` en dépendent.
- Chaque fiche contient : titre français, titre dans l’écriture locale et romanisation, région, style, catégorie, description, note culturelle, ingrédients quantifiés, étapes, temps, difficulté, budget, saison, portions, calories et protéines, régimes, allergènes, conservation et astuce.

## Où il vit

```text
rust/coeur/donnees/
  catalogue/<PAYS>.json      les recettes d’un pays (format JSON de référence)
  catalogue/empreintes.json  une empreinte SHA-256 par recette et l’ordre du catalogue
  pays.json                  ordre des pays, nom, adjectif et langue
  images/                    index des photos et des illustrations (voir images.md)
  corrections-etapes/        corrections relues appliquées à la construction
  ingredients.json           rayons du magasin et unités d’achat
```

Ces fichiers sont la référence depuis le retrait de la première version (7 décembre 2026). Les programmes TypeScript qui les avaient produits restent dans l’historique Git.

## Corriger une recette

1. Modifier la fiche dans `catalogue/<PAYS>.json` (sans changer son identifiant).
2. Recalculer les empreintes : `cd rust && cargo run -p cuisine-coeur --features outils --bin empreintes`.
3. `cargo test -p cuisine-coeur --release`, puis `rust/appli/build.sh`.

Les tests de parité (plannings, courses, recherche) comparent la version Rust aux résultats de la première version sur ce catalogue : une modification voulue d’une recette concernée peut les faire changer, ce qui se vérifie à la main avant de mettre à jour la référence.

Pour une correction d’étape qui doit rester traçable, préférer une entrée dans `corrections-etapes/<PAYS>.json` (texte d’origine exact, nouveau texte, raison) : `fabriquer-catalogue` vérifie le texte d’origine avant de l’appliquer, et `node scripts/liste-corrections-etapes.mjs` en produit la liste lisible.

## Ajouter un pays

1. Ajouter `catalogue/<PAYS>.json` (800 recettes au format ci-dessus) et le pays dans `pays.json` ; drapeau SVG dans `public/flags/<pays>.svg`.
2. Ajouter le code à la liste des pays du serveur (`COUNTRIES` dans `rust/serveur/src/domain.rs`) : le serveur complète lui-même les pays inconnus d’un appareil pas encore à jour.
3. Recalculer les empreintes, lancer les tests, reconstruire l’application.
4. Images : voir [images.md](images.md). Tant qu’un pays n’a pas toutes ses images, ses recettes s’affichent avec un fond gris et il ne publie pas dans le fil.
