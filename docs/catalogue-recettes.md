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
