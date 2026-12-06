# Images des recettes

Chaque fiche affiche une image au format **4:3**, déclinée en WebP 160, 480 et 960 px.

| Source | Pays | Emplacement | Index |
|---|---|---|---|
| Photographies Wikimedia Commons (CC0, domaine public, CC BY, CC BY-SA) | tous sauf exceptions ci-dessous | `public/recipe-images/{160,480,960}/` (non versionné, régénérable) | `src/data/photo-credits.json` (compact) et `public/recipe-images/credits.json` (complet) |
| Illustrations originales générées par IA | Japon | `public/recipe-illustrations/jp/{160,480,960}/` | `src/data/japanese-illustrations.json` et `public/recipe-illustrations/jp/manifest.json` |
| Illustrations originales générées par IA | Chine | `public/recipe-illustrations/cn/{160,480,960}/` | `src/data/chinese-illustrations.json` et `public/recipe-illustrations/cn/manifest.json` |
| Illustrations originales générées par IA | Thaïlande, Corée du Sud, Algérie | `public/recipe-illustrations/{th,kr,dz}/{160,480,960}/` | `src/data/{thai,korean,algerian}-illustrations.json` et `public/recipe-illustrations/{th,kr,dz}/manifest.json` |

`src/lib/recipePhotos.ts` choisit l’image d’une recette : illustration si elle existe, sinon photographie. Les crédits (auteur, licence, page source) s’affichent discrètement sous l’image de la fiche.

## Commandes

```bash
npm run photos:fetch     # recherche et télécharge les photos Commons (ImageMagick 7 requis)
npm run photos:verify    # vérifie manifestes, licences, fichiers et dimensions
npm run illustrations:verify
```

Les photos ne sont pas toutes précachées : le service worker les garde à la demande.

## Recettes en attente d’image

Une recette sans photo ni illustration affiche un **emplacement gris uni** (`public/recipe-placeholders/image-a-venir.png`, 960×720), précaché pour le hors-ligne. Pour brancher de nouvelles images, ajouter un index et un manifeste sur le modèle des illustrations japonaises, puis étendre `src/lib/recipePhotos.ts`.

## Intégrer une nouvelle collection d’illustrations

`scripts/build-recipe-illustrations.py <code> <dossier des états JSON> <collection> <description>` reprend la méthode japonaise : recadrage centré 4:3, WebP 160/480/960 (qualité 82/86/89), nom d’actif `<recette>-<SHA-256 court>`, index embarqué et manifeste public. Ajouter ensuite la collection dans `src/lib/recipePhotos.ts`, une règle de cache dans `vite.config.ts` et un script de vérification appelé par `illustrations:verify`.
