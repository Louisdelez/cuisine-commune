# Catalogue de recettes

## Règles communes à tous les pays

- **800 recettes par pays** : 200 matin, 200 midi, 200 soir, 100 goûters, 100 desserts.
- **80 familles de 10 variantes** : chaque variante modifie réellement ses ingrédients **et** au moins une étape (contrôlé au build).
- Identifiant stable `<pays>-<numéro sur 3 chiffres>-<famille>-<variante>`, par exemple `ru-001-breakfast-blini-smetana`. Le serveur n’accepte que ce format (`server/domain.mjs`, `RECIPE_ID`).
- Chaque fiche contient : titre français, titre dans l’écriture locale et romanisation, région, style, catégorie, description, note culturelle, ingrédients quantifiés avec unité, étapes, temps (préparation, cuisson, attente), difficulté, budget, saison, portions, calories et protéines par portion, régimes, allergènes, conservation et astuce.
- Les régimes et allergènes sont **déduits des noms d’ingrédients** ; nommer les ingrédients de façon explicite (« lardons fumés », « farine de blé », « comté »…).

## Organisation des fichiers

```text
src/data/
  countries.ts                 métadonnées des pays (nom, langue, salutations, textes)
  <pays>-recipes.ts            matin + midi
  <pays>-dinner-recipes.ts     soir
  <pays>-snack-recipes.ts      goûters
  <pays>-dessert-recipes.ts    desserts
  recipes.ts                   assemblage, index par pays et contrôles globaux
```

`recipes.ts` lève une erreur au chargement si un pays n’a pas exactement 800 fiches, si un identifiant est dupliqué ou si un titre se répète dans un pays : un catalogue incohérent ne peut pas être construit.

## Ajouter un pays

1. Ajouter le code dans `CountryCode` (`src/types.ts`), `countryCodes` et ses métadonnées (`src/data/countries.ts`), et le drapeau SVG local dans `public/flags/`.
2. Écrire les quatre fichiers de recettes et les brancher dans `src/data/recipes.ts` (`recipesByCountry`, `recipes`, contrôle des 800 fiches).
3. Ajouter le code pays aux listes du serveur (`server/domain.mjs`, `server/app-server.mjs`, `server/social-server.mjs`), à `src/lib/countryStorage.ts`, `src/lib/recipeLinks.ts`, `src/lib/videoSearch.ts` et aux scripts de contrôle (`scripts/*.mjs`).
4. Fournir des images (voir [images.md](images.md)) ou un emplacement d’attente.
5. Lancer `npm test`, `npm run server:test`, `npm run build`, puis les smokes navigateur.

## Cas de la France

La France utilise un moteur dédié, `src/data/french-catalog.ts` :

- les familles sont rédigées dans `src/data/french/*.ts` (`frFamily`, `frVariant`, `frIngredients`) ;
- le titre est le nom usuel du plat suivi de la variante ; les assemblages maladroits reçoivent un nom d’usage dans `src/data/french/titles.ts` ;
- l’écriture locale étant le français, `nativeTitle` et `romanizedTitle` reprennent le titre, et l’interface n’affiche pas ces lignes en double ;
- un fichier se contrôle seul avec `node scripts/check-french-families.mjs src/data/french/<fichier>.ts <repas> <premier numéro>`.

Les 800 fiches françaises (et les 800 fiches suisses) n’ont pas encore d’image : elles affichent l’emplacement gris décrit dans [images.md](images.md).

## Cas de la Suisse

La Suisse suit le même modèle que la France avec `src/data/swiss-catalog.ts`. Le titre est en français ; le nom local est donné dans la langue d’origine du plat (allemand ou suisse allemand, français, italien, romanche) et la recette porte sa langue (`nativeLanguage`), utilisée par l’interface pour l’attribut `lang`. Contrôle d’un fichier : `node scripts/check-swiss-families.mjs src/data/swiss/<fichier>.ts <repas> <premier numéro>`.

## Pays « monde » (moteur générique)

Depuis le 3 décembre 2026, les nouveaux pays utilisent `src/data/world-catalog.ts`. Ajouter un pays :

1. Code dans `CountryCode` (`src/types.ts`), métadonnées et `countryCodes` (`src/data/countries.ts`), drapeau `public/flags/<code>.svg`, entrée dans `src/data/world/config.ts`.
2. Dossier `src/data/world/<code>/` : `breakfast-a/b`, `lunch-a/b`, `dinner-a/b`, `snack`, `dessert` (10 familles chacun), `titles.ts`, `index.ts` (`buildWorldCountry`) ; l’ajouter au registre `src/data/world/index.ts`.
3. Code pays côté serveur (`server/domain.mjs`, `app-server.mjs`, `social-server.mjs`), recherche vidéo (`src/lib/videoSearch.ts`) et listes des scripts de contrôle.
4. `node scripts/check-world-country.mjs <code>`, puis `npm test` et `npm run build`.
