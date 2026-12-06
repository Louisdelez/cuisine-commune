# Illustrations japonaises — Cuisine Commune

Demande propriétaire du 2 décembre 2026 : une illustration originale distincte
pour chacune des **800 recettes japonaises**, dans une esthétique originale de
manga/anime culinaire.

Chaque recette est générée séparément avec **Imagegen intégré**, à partir de son
titre, de sa variante, de ses ingrédients et de sa préparation. Une image n'est
pas partagée entre les variantes d'une même famille.

- `manifest.json` conserve les associations, les dates, les empreintes des
  sources et des exports. Les textes de génération sont conservés à part,
  hors de ce dossier public.
- `160/`, `480/` et `960/` contiennent les exports WebP en 4:3.
- Les noms incluent une empreinte du contenu : une nouvelle illustration reçoit
  une nouvelle URL, y compris pour les PWA installées.
- Les originaux PNG sont conservés dans `output/imagegen/japanese/` du projet
  de travail ; ils ne sont pas téléchargés par les navigateurs.
- L'interface indique « Illustration · Imagegen · Générée par IA ». Ces images
  ne sont pas présentées comme des photographies Wikimedia Commons.

Le script `npm run illustrations:verify` impose 800 recettes, 800 originaux
distincts et 2 400 WebP valides. Il refuse une collection partielle.

Les photographies et crédits des neuf autres pays sont conservés. Le cache
des illustrations est rempli à la demande ; les 800 images ne sont pas toutes
précachées à l'installation de la PWA.
