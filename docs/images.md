# Images des recettes

Chaque fiche affiche une image au format **4:3**, déclinée en WebP 160, 480 et 960 px.

| Source | Pays | Fichiers | Index |
|---|---|---|---|
| Illustrations originales générées par IA | Japon, Chine, Thaïlande, Corée du Sud, Algérie | `public/recipe-illustrations/<pays>/{160,480,960}/` et `manifest.json` (provenance) | `rust/coeur/donnees/images/illustrations/<pays>.json` |
| Photographies Wikimedia Commons (CC0, domaine public, CC BY, CC BY-SA) | Italie, Inde, Brésil, Russie, Israël | `public/recipe-images/{160,480,960}/` et `credits.json` (provenance complète) | `rust/coeur/donnees/images/photos.json` (index compact) |

`fabriquer-catalogue` construit la table des images à partir de ces index : une illustration passe avant une photo. L’auteur et la licence d’une photo s’affichent discrètement sous l’image. Avec un troisième argument (le dossier `public/`), il vérifie que chaque image existe dans les trois tailles :

```bash
cd rust && cargo run --release -p cuisine-coeur --features outils --bin fabriquer-catalogue -- coeur/donnees /tmp/catalogue ../public
```

Une recette sans image s’affiche avec un fond gris. Un pays ne publie dans le fil et les stories que lorsque **toutes** ses recettes ont une image.

## Intégrer les illustrations d’un pays

```bash
python3 scripts/build-recipe-illustrations.py <pays, ex. fr> <dossier des états JSON> <collection> <description>
```

Le script (ImageMagick 7 requis) refuse toute source absente, altérée ou partagée entre deux recettes, recadre au centre en 4:3, produit les WebP 160/480/960 (qualité 82/86/89, nom `<recette>-<SHA-256 court>`), écrit l’index `rust/coeur/donnees/images/illustrations/<pays>.json` et le manifeste public `public/recipe-illustrations/<pays>/manifest.json`. Les textes de génération restent privés (`output/imagegen/prompts/<pays>.json`, hors de Git). Ensuite : vérifier avec `fabriquer-catalogue` (ci-dessus), reconstruire l’application et mettre en ligne ; le fichier hors ligne garde déjà les illustrations de tous les pays.
