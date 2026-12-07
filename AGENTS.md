# Contexte durable — Cuisine Commune

Ce fichier est la mémoire opérationnelle du projet pour les prochains agents. Le produit et les commandes générales sont décrits dans [README.md](README.md) ; ne pas dupliquer inutilement ce contenu ici.

> **Depuis le 7 décembre 2026, tout est en Rust** (`rust/coeur`, `rust/appli`, `rust/serveur`) et la première version (React + Node : `src/`, `server/*.mjs`, `vite.config.ts`, scripts `npm`) a été **retirée** après la mise en ligne de la version Rust. Les sections historiques ci-dessous citent encore ces fichiers : elles restent pour mémoire (décisions, invariants), mais les chemins et commandes à utiliser sont ceux du README, de `docs/` et des sections « Refonte en Rust » en bas de ce fichier. Catalogue de référence : `rust/coeur/donnees/` (voir `docs/catalogue-recettes.md`) ; images : `docs/images.md` ; vérifications : `.github/workflows/verifications.yml`.

## Identité et intention produit

- Le produit s'appelle **Cuisine Commune** depuis le 2 septembre 2026. Ce nom, choisi par l'utilisateur, remplace les anciennes marques « Miatlas » et « Meshi » dans toute l'interface et les métadonnées PWA.
- Le nom officiel s'écrit **Cuisine Commune**. Le wordmark de l'interface reste volontairement en minuscules (`cuisine commune`) avec la signature `cuisines du monde` ; ne pas réintroduire « Miatlas » dans les textes visibles.
- Cuisine Commune est une PWA de recettes et de planification, conçue d'abord pour smartphone et tablette en format vertical, avec une version PC complète.
- L'utilisateur travaille en français, préfère Chrome à Safari pour les essais et attend une vérification visuelle dans une vraie fenêtre Chrome lorsqu'il la demande.
- L'interface doit rester moderne, élégante, ergonomique et sobre. Les contrôles secondaires, crédits photo et liens vidéo doivent être petits et discrets.

## Invariants fonctionnels

- Le catalogue contient **29 pays** : Japon, Thaïlande, Chine, Corée du Sud, Algérie, Italie, Inde, Brésil, Russie, Israël, puis (3 décembre 2026) France, Suisse, Allemagne, Grèce, Portugal, Suède, Norvège, Belgique, Espagne, Ukraine, Royaume-Uni, Maroc, États-Unis, Canada, Australie, Vietnam, Mexique, Bolivie et Népal.
- Chaque pays contient **800 recettes** : 600 repas, 100 goûters et 100 desserts, soit **23 200 recettes** au total.
- Japon, Chine, Thaïlande, Corée du Sud et Algérie : une illustration originale Imagegen par recette (voir plus bas). Italie, Inde, Brésil, Russie et Israël : photos réelles téléchargées et servies localement en WebP, avec crédits courts et discrets ; ne pas les remplacer par des illustrations génériques. Les 19 pays ajoutés le 3 décembre 2026 affichent un emplacement gris en attendant leurs images.
- Demande propriétaire du 2 décembre 2026 : les **800 recettes japonaises** doivent chacune avoir **leur propre illustration originale Imagegen**, manga/anime culinaire (référence de style précise dans les textes de génération privés). Ne pas partager une image entre dix variantes d’une famille. Les visuels, garnitures et ingrédients doivent correspondre à chaque recette. La collection est séparée sous `public/recipe-illustrations/jp/{160,480,960}` ; index embarqué `src/data/japanese-illustrations.json`, provenance dans le manifeste public ; textes de génération dans `output/imagegen/prompts/<pays>.json`, hors de Git, copie dans le dossier de travail de la refonte. Les anciennes photos Commons restent archivées sans être utilisées pour ces 800 recettes. Les neuf autres pays restent photographiques.
- L'accueil est global et personnalisé. Recherche et favoris se filtrent par pays.
- Le planning manuel et automatique accepte jour, semaine ou mois, une cuisine globale ou des pays différents selon les jours.
- Les quantités de goûters et desserts (0 à 3) se règlent uniquement dans la fenêtre de génération automatique. Sur la page Planning, un petit `+` en bas ouvre le choix Goûter/Dessert ; chaque module ajouté doit pouvoir être supprimé.
- La liste de courses fonctionne par jour, semaine et mois.
- Chaque recette propose trois recherches discrètes côte à côte : TikTok, YouTube et Google Images. TikTok/YouTube ouvrent un nouvel onglet sur ordinateur et l'application quand le système mobile le permet ; Google Images ouvre toujours un nouvel onglet avec la recherche du plat préremplie. Ne pas transformer ce lien en galerie distante, proxy ou téléchargement automatique sans nouvelle demande explicite.
- Chaque recette affiche le vrai drapeau local du pays comme premier tag.
- Chaque compte possède une note personnelle privée par recette, placée immédiatement sous « Le conseil Cuisine Commune », modifiable/supprimable, persistante et limitée à **5 000 caractères**.
- La rubrique **Social** occupe le centre exact de la barre basse. Depuis le 6 décembre 2026 elle suit le modèle d’un réseau photo : un **+** en haut à gauche ouvre un panneau « Créer » qui monte du bas (Publication ou Story), une rangée horizontale de stories (la vôtre, la communauté, puis un compte officiel par pays), puis un fil vertical de publications chargé au fil du défilement. Les stories restent exclusivement verticales en 9:16 et visibles 24 heures ; les publications utilisateur sont des photos 4:5 persistantes (table `cuisine.posts`, API `/api/social/posts`).
- Comptes pays (`src/lib/socialCountryFeed.ts`) : un compte `cuisine.<pays>` par pays, calculé dans l’application (aucune tâche planifiée ni ligne en base). Chaque matin à **6 h 30** (heure locale), chaque compte publie une story avec le petit-déjeuner du jour ; toutes les recettes du pays sont ses publications, dans un ordre tournant chaque jour. **Depuis le 6 décembre 2026, seuls les pays dont toutes les recettes ont leur image (photo ou illustration) publient dans le fil et les stories** (`getPublishingCountries`) : un pays encore gris y entre automatiquement dès que ses images sont intégrées ; ses recettes restent partout ailleurs, la recette complète (ingrédients, étapes) apparaissant en commentaire. J’aime = local à l’appareil ; l’icône d’enregistrement = favoris (synchronisés).
- Une story peut être créée depuis Social ou depuis le bouton placé en bas d’une recette. Création façon réseau photo (`SocialStoryComposer`, plein écran) : appareil photo en direct (`getUserMedia`, caméra arrière par défaut, retournement, flash si disponible, photothèque en bas à gauche, onglets PUBLICATION / STORY), repli sur l’appareil photo du système (`input capture`) si la caméra est refusée ou indisponible. Story : aperçu 9:16, sticker recette, légende, bouton « Votre story ». Publication : « Nouvelle publication » → « Suivant » → légende, recette liée → « Partager ». Le cercle « Votre story » ouvre votre story si elle existe, sinon l’appareil photo ; le petit + bleu n’apparaît que sans story active.
- Une story peut contenir une recette liée et une copie de la note personnelle de son auteur. Le partage de cette copie est toujours désactivé par défaut et exige un consentement explicite ; la note privée originale reste séparée.
- Le bouton recette d’une story ouvre la fiche avec la copie partagée de la note de l’auteur, sans remplacer la note privée du compte qui consulte.

## Invariants UI et responsive

- La barre principale de catégories est présente sur toutes les pages et flotte au-dessus du bord inférieur avec une marge visible et les safe areas iOS. Elle ne doit jamais être collée, coupée ou chevaucher le contenu.
- La barre basse ne contient aucun sélecteur de pays. Le pays se choisit dans Recettes/Recherche, Favoris et Planning ; Social reste au centre exact.
- Les actions « Courses » et « Planifier » d'une recette sont placées en haut de la fiche, pas dans la barre de navigation basse.
- Le bloc de partage Story placé en bas d'une recette conserve les mêmes marges latérales responsives que le contenu principal ; il ne doit jamais être bord à bord.
- Toute résolution de 320×568 à 1920×1080 doit rester utilisable sans débordement horizontal ni contenu inaccessible. Vérifier aussi les formats paysage.
- Aucun `<select>` natif ne doit réapparaître. Les choix passent par les menus Cuisine Commune accessibles (`SelectPopover`) : défilement intérieur, ouverture vers le haut ou le bas selon l'espace, et aucun chevauchement avec la barre basse.
- Aucun emoji ne doit servir d'icône. Utiliser Lucide ou les assets locaux.
- Les drapeaux sont de vrais SVG locaux sous `public/flags/`, jamais des emojis.
- L'identité visuelle ImageGen est sous `public/brand/` et sa provenance est documentée dans `public/brand/README.md`.

## Compatibilité à préserver pendant le rebranding

- Ne pas effectuer de remplacement aveugle de `meshi` dans le dépôt.
- Les clés `localStorage` historiques `meshi.*` et `miatlas.*`, les champs History API `meshiRecipeId` et `miatlasSocialStoryId`, les attributs QA `data-meshi-*`, le cache Workbox `meshi-recipe-photos-v3`, les anciennes variables d'environnement `MESHI_*` et `MIATLAS_*`, ainsi que les noms de fichiers d'assets `meshi-*`, sont conservés volontairement comme identifiants techniques rétrocompatibles.
- L'identifiant de santé du serveur reste `service: 'miatlas-social'` pour les clients existants ; le champ lisible `name: 'Cuisine Commune'` porte la nouvelle marque.
- Changer ces identifiants exige une migration avec fallback et tests ; ne jamais sacrifier les comptes, favoris, notes, plannings, historique ou cache hors ligne existants pour un renommage interne.
- Conserver `manifest.id`, `start_url` et `scope` à `/` afin que les installations PWA existantes soient mises à jour au lieu d'être dupliquées.

## Données et contraintes techniques

- PostgreSQL, schéma `cuisine`, est la source de vérité des comptes, sessions, snapshots synchronisés, mutations idempotentes, migrations legacy, stories et consentements. Les médias des stories seuls vivent sous `/data/uploads` ; ne pas réintroduire un état JSON de production.
- Le navigateur garde un snapshot serveur et un journal hors ligne granulaire. Les conflits se rebasent par ressource (ajout/retrait de listes, propriété, semaine/créneau, recette ou scope de courses) ; ne jamais revenir au remplacement aveugle d’un snapshot complet.
- Les comptes utilisent PBKDF2-SHA-256 à 600 000 itérations, sessions opaques en cookie sécurisé, Origin exact et CSRF. Les dérivations simultanées, les tentatives et les sessions par utilisateur sont plafonnées. Aucun hash/sel historique ne doit quitter le navigateur comme authentifiant.
- La migration automatique d’un compte `meshi.users.v1` doit envoyer `intent: legacy-migration`. Un tombstone PostgreSQL durable par empreinte d’e-mail bloque toute résurrection depuis un autre appareil ; seule une création explicitement choisie (`intent: create`) peut effacer ce marqueur.
- Les suppressions de compte redemandent le mot de passe et utilisent un identifiant idempotent. Les tombstones logout/suppression côté navigateur priment même hors ligne ou face à une réponse perdue ; ne jamais restaurer un cache après une sortie de compte en cours.
- Le serveur valide signature et dimensions des photos, limite leur taille à 2 Mo, plafonne publications actives et stockage, refuse les origines inconnues et rend toute photo expirée inaccessible avant même son effacement physique.
- L’API et l’application sont servies sous la même origine HTTPS. `CUISINE_COMMUNE_TRUST_PROXY=true` suppose que Nginx Proxy Manager écrase `X-Real-IP` et que le conteneur n’est pas joignable directement depuis Internet ; l’API ignore `X-Forwarded-For`.
- Le package s'appelle `cuisine-commune-pwa`. Le serveur, Vite et les URL de QA migrées utilisent désormais le préfixe `CUISINE_COMMUNE_*`, avec fallback sur `MIATLAS_*`/`MESHI_*`. Certains réglages internes de QA et de téléchargement photo restent volontairement uniquement en `MESHI_*`.
- Les photos sont sous `public/recipe-images/{160,480,960}` et ne doivent pas toutes être précachées ; le cache runtime les conserve à la demande.
- `src/data/photo-credits.json` est un index compact dédupliqué (8 000 associations vers 1 456 sources). Le manifeste public complet `public/recipe-images/credits.json` reste la référence exhaustive de provenance et ne doit pas être supprimé.
- Le bundle de recettes est volumineux à cause des 8 000 entrées. Un avertissement de taille de chunk n'est pas à lui seul un échec de build.
- Préserver les modifications existantes du workspace et ne jamais régénérer ou écraser les 8 000 recettes/photos sans demande explicite.

## Dernières décisions confirmées

- L’idée d’un carrousel alimenté automatiquement par Google Images ou un autre fournisseur d’images en direct a été explicitement abandonnée par l’utilisateur. Ne pas ajouter d’API d’images, de proxy, de hotlinking, de scraper ou de téléchargement automatique pour cette fonction sans une nouvelle demande explicite.
- La solution retenue est uniquement le petit bouton **Google Images** placé à côté de TikTok et YouTube sur la fiche recette. Il construit une recherche à partir du titre français, de la romanisation et du pays, puis l’ouvre dans un nouvel onglet sécurisé. L’implémentation de référence se trouve dans `src/lib/imageSearch.ts` et `src/views/RecipeDetail.tsx`.
- Le dernier travail remplace le stockage privé local et le serveur social JSON par une API Node même origine, une authentification centralisée et PostgreSQL, tout en conservant les données hors ligne et la migration des installations historiques. Le service reste une seule instance applicative : les quotas sont en mémoire et doivent passer dans un stockage partagé avant tout déploiement multi-réplique.

## Validation attendue

Avant de déclarer une modification importante terminée, exécuter en proportion du risque (depuis le 7 décembre 2026) :

```bash
cd rust && cargo test -p cuisine-coeur --release && cargo test -p cuisine-appli -p cuisine-serveur
cd .. && rust/serveur/outils/essai-contrat.sh
rust/serveur/outils/essai-supabase.sh                       # si les comptes sont touchés
PROFILE=dev rust/appli/build.sh && rust/appli/outils/serveur-local.sh 4180   # puis les essais rust/appli/outils/essai-*.mjs
node rust/appli/outils/essai-responsive.mjs http://127.0.0.1:4180
```

Les validations datées ci-dessous (Vitest, `npm run …`) concernent la première version, retirée.

Utiliser `npm run chrome:open` pour le contrôle visuel dans Chrome. Baseline complète du 2 septembre 2026 avant le dernier rebranding : 130/130 tests Vitest, 6/6 tests serveur, build PWA réussi, smokes Chrome général et social réussis, et matrice responsive validée de 320×568 à 1920×1080.

Contrôle post-rebranding **Cuisine Commune** du 2 septembre 2026 : 130/130 tests Vitest, 6/6 tests serveur, `npm run build` et `npm run smoke` réussis. Le wordmark a été contrôlé à 320×568 sans débordement ni coupure. Après correction du bloc Story en bas des recettes, le build a été relancé et ses marges ont été mesurées dans Chrome à 16 px par côté sur 390 px et 32 px par côté sur 900 px. La version a été rouverte dans Google Chrome sur `http://127.0.0.1:4173/`. Mettre cette référence à jour lorsque de nouveaux tests sont ajoutés.

Audit complet du 2 septembre 2026 après ajout de Google Images : **170/170 tests Vitest** et **15/15 tests serveur**, build PWA, smoke général, smoke social et matrice responsive réussis. Les dix résolutions de 320×568 à 1920×1080 passent ; la barre basse conserve 14 px de marge sur smartphone et 32 px sur tablette/PC. Les crédits embarqués ont été compactés de 5,88 Mo à 1,21 Mo (-79,3 %) tout en conservant le manifeste public complet. Le bundle principal produit mesure 3 901,45 kB (975,50 kB gzip). Le serveur social a été renforcé contre les états corrompus, les conflits entre publication et nettoyage, les uploads invalides ou concurrents, les proxys non approuvés, les chemins statiques et les liens symboliques. Le bouton Google Images a été vérifié dans la vraie fenêtre Chrome avec `target="_blank"`, `noopener noreferrer` et une recherche `tbm=isch` encodée.

Livraison PostgreSQL/auth/synchronisation du 3 septembre 2026 : **180/180 tests Vitest**, **27 tests serveur découverts : 26 réussis et 1 intégration PostgreSQL conditionnelle ignorée faute de `TEST_DATABASE_URL`**, puis **1/1 intégration PostgreSQL 17 réelle** avec migrations 001–004. `npm run build`, smoke Chrome général, smoke Social et matrice responsive 320×568 à 1920×1080 réussissent. Le build vérifie 8 000 recettes, 1 456 sources et trois formats WebP ; le bundle principal mesure 3 917,02 kB (979,87 kB gzip). L’image de production `delez/cuisine-commune-pwa:2026-09-03.3` (`sha256:6f96c2743c4c999689bb160784052daf00dfffb873910c2973ca0da25ad31c54`) a démarré en lecture seule comme UID 1000 + GID 12000, lu le secret `0440`, appliqué les quatre migrations, servi `/api/health`, créé puis supprimé un compte réel et n’a publié aucun port PostgreSQL ni port applicatif dans sa configuration de production.

Correctif inclus dans l’image `.3` du 3 septembre 2026 : la déconnexion reste fail-closed quand `localStorage` est plein, invalide toujours l’interface et tente toujours de révoquer le cookie serveur ; la suppression de compte conserve son journal obligatoire avant mutation. Le pool PostgreSQL absorbe désormais les erreurs de clients idle (dont `57P01`) et ne journalise qu’un code et un message nettoyés, sans objet `Client`, secret ni DSN. L’image a été reconstruite, déployée et vérifiée derrière le domaine public.

## Dette connue non bloquante

- Une partie du CSS historique des anciens sélecteurs et de l'ancienne navigation reste neutralisée plus bas dans la cascade ; la nettoyer seulement avec une validation visuelle complète.
- Les noms techniques historiques « meshi » et « miatlas » peuvent rester tant que la migration de données, de serveur et de cache n'est pas explicitement planifiée.
- Pour un déploiement multi-instance, déplacer les rate limits en mémoire dans un stockage partagé et placer les médias sous un stockage commun. L’état privé et la révocation des sessions sont déjà centralisés dans PostgreSQL.
- La validation des uploads vérifie leur structure, leurs dimensions et leur format 9:16, mais ne remplace pas un décodage complet ni un scan antivirus si le service devient public à grande échelle.


## Livraison des illustrations japonaises — 3 décembre 2026

800 illustrations Imagegen individuelles et 2 400 WebP sont intégrés et déployés sur https://cuisine.delez.ovh. Les anciennes photos sont conservées ; leurs 4 368 fichiers correspondent exactement au manifeste SHA-256. Source livrée : `944a26c41f1f399c91f936ad6f64536f567d5fdc`. Image frontend NAS : `delez/cuisine-commune-pwa:jp-800-20261203-v1` (`sha256:3b6606a2f14d36639cd2a8e9edb9b060638b3228c8cda7116dc952c33cc5251d`). Elle hérite du serveur existant sans changer PostgreSQL, les volumes ou les comptes.

Validation : 185/185 tests frontend, 27 tests serveur réussis et 1 intégration PostgreSQL ignorée faute de base isolée, build PWA, vérification exhaustive des images. Contrôles navigateur locaux puis publics sur cinq formats (320×568, 390×844, 820×1180, 1440×900, 844×390), chargement de variantes japonaises, conservation des photos thaïlandaises et lecture hors ligne réussis. Les 2 400 URL WebP publiques, le manifeste, les empreintes du frontend et la santé API/base sont vérifiés ; surveillance saine pendant deux minutes. Aucun compte de production créé pour les tests.

Déploiement et retour arrière sont documentés dans le dépôt privé d’exploitation (`prod-control`, fiche `docs/changes/cuisine-japon-800-illustrations-20261202.md`). Les sources PNG restent sous `output/imagegen/japanese/` et la provenance publique sous `public/recipe-illustrations/jp/manifest.json`.

## Demande Chine — 3 décembre 2026

Louis demande désormais aussi une illustration Imagegen originale pour chacune des 800 recettes chinoises, dans le même style manga/anime culinaire que le Japon, avec les ingrédients et la préparation de chaque variante. Générer d'abord les 800 sources avant de passer à l'intégration et à la mise en ligne. Les sources préparatoires sont sous `output/imagegen/chinese/` ; prompts et états dans le dossier de travail local hors dépôt (`Documents/Cuisine-Chine-Anime-20261203/`). La collection japonaise est conservée. Les huit autres pays conservent leurs photographies.


## Ajout de la France — 3 décembre 2026 (local, non publié)

Demande de Louis : ajouter la France comme onzième pays, 800 recettes du quotidien des foyers français, exactement sur le modèle des autres pays, **sans image pour l’instant** et **sans publication**. Travail sur la branche `france-800-recettes`. Validation du 3 décembre 2026 : 188/188 tests Vitest, 27 tests serveur réussis + 1 intégration PostgreSQL ignorée, build PWA (8 000 photos vérifiées, 800 fiches françaises avec emplacement gris), contrôle navigateur local mobile/ordinateur sans débordement.

- Moteur commun : `src/data/french-catalog.ts` (familles de 10 variantes, validations strictes, inférence allergènes/régimes adaptée au vocabulaire français). Familles rédigées dans `src/data/french/*.ts`, assemblées par `french-recipes.ts` (fr-001–fr-400), `french-dinner-recipes.ts` (fr-401–fr-600), `french-snack-recipes.ts` (fr-601–fr-700) et `french-dessert-recipes.ts` (fr-701–fr-800). Contrôle d’un fichier : `node scripts/check-french-families.mjs <fichier> <meal> <start>`.
- Titres : `title` = `nativeTitle` = `romanizedTitle` = nom usuel français + libellé de variante (« Coquillettes au jambon et à l’emmental »). Quand l’assemblage sonne faux, un nom d’usage est fixé dans `src/data/french/titles.ts` (« Sole meunière »), vérifié au build. L’interface masque les lignes « écriture locale » et « romanisation » lorsqu’elles répètent le titre.
- Images : aucune photo Commons. Tant qu’une recette n’a ni photo ni illustration, `RecipeVisual` affiche `public/recipe-placeholders/image-a-venir.png` (gris uni 960×720, précaché). `photos:fetch` ignore la France ; `photos:verify` vérifie l’emplacement gris et qu’aucune fiche française n’a de photo. Pour brancher les futures images françaises, suivre le modèle japonais (index embarqué + manifeste) dans `src/lib/recipePhotos.ts`.
- Le serveur accepte désormais `FR`/`fr-` (domain, app-server, social-server) : un déploiement de la France nécessitera donc aussi l’image serveur, pas seulement le frontend.

## Ajout de la Suisse — 3 décembre 2026 (local, non publié sur le site)

Même demande et même méthode que la France : 800 recettes du quotidien des foyers suisses, images grises en attendant, aucune mise en ligne. Branche `suisse-800-recettes` (construite sur `france-800-recettes`). Validation du 3 décembre 2026 : 190/190 tests Vitest, 27 tests serveur + 1 intégration ignorée, build PWA (8 000 photos vérifiées, 1 600 fiches FR/CH avec emplacement gris), contrôle navigateur local (noms locaux de/it avec attribut `lang`, catalogue « Suisse · 800 », sans débordement).

- Moteur `src/data/swiss-catalog.ts` (`chFamily`, `chVariant`, `chIngredients`), familles dans `src/data/swiss/*.ts`, assemblées par `swiss-recipes.ts` (ch-001–ch-400), `swiss-dinner-recipes.ts` (ch-401–ch-600), `swiss-snack-recipes.ts` (ch-601–ch-700), `swiss-dessert-recipes.ts` (ch-701–ch-800). Contrôle : `node scripts/check-swiss-families.mjs <fichier> <meal> <start>`.
- Titre affiché en français (`name` + libellé, ou nom d’usage dans `src/data/swiss/titles.ts`) ; `nativeTitle` = `romanizedTitle` = nom local dans la langue du plat (`nativeLanguage` : de, fr, it ou rm, exposé sur la recette et utilisé comme attribut `lang`).
- Allergènes et régimes : mêmes règles que la France (`inferFrenchAllergens`/`inferFrenchDietary`, enrichies du vocabulaire suisse : séré, sbrinz, vacherin, viande séchée, spätzli…).
- Images : emplacement gris uni comme la France ; `photos:fetch` ignore FR et CH, `photos:verify` les contrôle. Le serveur accepte `CH`/`ch-`.

## Ajout de 17 pays « monde » — 3 décembre 2026 (local, non publié sur le site)

Demande de Louis : même chose que la France et la Suisse pour Allemagne, Grèce, Portugal, Suède, Norvège, Belgique, Espagne, Ukraine, Royaume-Uni (choisi plutôt que « Angleterre » seule : Union Jack, quatre nations), Maroc, États-Unis, Canada, Australie, Vietnam, Mexique, Bolivie et Népal. Branche `monde-17-pays` (sur `suisse-800-recettes`).

- Moteur générique `src/data/world-catalog.ts` (`wFamily`, `wVariant`, `wIngredients`, `buildWorldCountry`) dérivé du moteur suisse ; configuration des pays dans `src/data/world/config.ts` (nom français, écriture locale exigée : grec, cyrillique, arabe, devanagari). Chaque pays vit dans `src/data/world/<code>/` (8 fichiers de familles, `titles.ts`, `index.ts`) ; registre `src/data/world/index.ts`.
- Contrôles : `node scripts/check-world-families.mjs <CODE> <fichier> <meal> <start>` et `node scripts/check-world-country.mjs <code>`.
- Rédaction orchestrée par un workflow : par pays, un plan de 80 familles, 8 rédacteurs, puis un assemblage qui corrige doublons et titres.
- Les listes de pays côté client dérivent désormais de `countryCodes` (`countryStorage`, `recipeLinks`). Le serveur accepte les 29 codes.
- Drapeaux : 17 SVG flag-icons (MIT) téléchargés avec l’accord de Louis, vérifiés sans contenu actif.
- Bundle : le catalogue est découpé par pays (`build.rolldownOptions.output.advancedChunks`, groupes avec priorités : `manualChunks` fusionnait plusieurs pays) ; plus gros fichier 2,6 Mo, chaque pays ≈ 450 Ko, tout reste sous la limite de précache de 8 Mo. Dette : un chargement à la demande par pays réduirait le premier téléchargement (≈ 4,5 Mo gzip au total).
- Validation du 3 décembre 2026 : 17 × 800 fiches contrôlées pays par pays, 191/191 tests Vitest, 27 tests serveur + 1 ignoré, `tsc` sans erreur, build PWA (8 000 photos vérifiées, 15 200 fiches avec emplacement gris), contrôle navigateur local (Népal en devanagari, Maroc en arabe, 800 fiches par pays, mobile sans débordement).

## Illustrations chinoises intégrées — 3 décembre 2026 (local, non publié)

Les 800 illustrations Imagegen chinoises (générées dans une autre session, même style manga/anime culinaire) sont intégrées localement : 2 400 WebP sous `public/recipe-illustrations/cn/{160,480,960}`, index `src/data/chinese-illustrations.json`, manifeste de provenance `public/recipe-illustrations/cn/manifest.json`, script réutilisable `scripts/build-recipe-illustrations.py`, vérification `scripts/verify-chinese-illustrations.mjs` (appelée par `illustrations:verify`), cache runtime `cuisine-chinese-illustrations-v1`. Les photos Commons chinoises restent dans les manifestes photo mais ne sont plus affichées. Trois images connues comme inexactes restent à régénérer (tranches de bœuf visibles alors que le bœuf n’est que dans le bouillon) : `cn-076-lanzhou-niuroumian-zao-jidan`, `cn-078-lanzhou-niuroumian-zao-xianggu`, `cn-079-lanzhou-niuroumian-zao-shicai`. Rien n’est déployé sur le NAS.

## Production déplacée sur epic-01 — 3 décembre 2026

À la demande de Louis, le service a quitté le NAS : il tourne sur **epic-01** avec la base **Supabase** et le domaine **https://cuisine.dowze.ch** ; `cuisine.delez.ovh` redirige en 301 (chemin conservé). Version en ligne : `main` (commit `23aad75e5bda`), image `delez/cuisine-commune-pwa:23aad75e5bda` construite sur epic-01 (`sha256:2de2efd0568a…`), soit les 29 pays (23 200 recettes) et les illustrations japonaises et chinoises.

- Base : schéma `cuisine` du PostgreSQL de Supabase (`supabase-db`, hôte `db` du réseau `supabase_default`), rôle `cuisine` sans privilège global (CONNECT + CREATE sur la base `postgres`, `statement_timeout` 30 s, `lock_timeout` 10 s). Secret : `/srv/epicube/cuisine/config/secrets/database-url` (`root:1000`, `0440`), généré sur le serveur, jamais affiché ni versionné.
- Données migrées depuis le dump officiel du NAS (10 tables, comptages identiques, migrations 001–004). Coupure : environ une minute (11 h 26 → 11 h 27).
- Réseau : conteneur publié sur `10.0.0.4:30884`, ouvert seulement à edge-01 (`10.0.0.1`, règle firewalld) ; edge-01 : Traefik SNI `cuisine.dowze.ch` → nginx `127.0.0.1:8558` (certificat `cuisine-dowze`, renouvellement automatique) → WireGuard.
- Configuration et scripts : dépôt `prod-control`, `apps/epic-01/cuisine/` et `ops/cuisine-epic/` (préparation, restauration, démarrage, bascule et retour arrière edge-01).
- NAS : plus rien de la production n’y est (précision de Louis, 6 décembre 2026) ; tout est sur epic-01, sauvegardes comprises. Ne jamais prendre le NAS pour cible.
- Note : depuis epic-01 lui-même, `curl 10.0.0.4:<port publié>` échoue (comportement préexistant) ; tester depuis edge-01 ou l’IP du conteneur.

## Illustrations Thaïlande, Corée du Sud et Algérie — 6 décembre 2026 (local)

Les collections Imagegen générées dans d’autres sessions (`Documents/Cuisine-{Thailande,Coree,Algerie}-Anime-20261204/`, sources sous `output/imagegen/{thai,korean,algerian}/`) sont intégrées avec `scripts/build-recipe-illustrations.py` : 3 × 800 illustrations, 7 200 WebP sous `public/recipe-illustrations/{th,kr,dz}/{160,480,960}`, index `src/data/{thai,korean,algerian}-illustrations.json`, manifestes publics de provenance, vérifications `scripts/verify-{thai,korean,algerian}-illustrations.mjs` (dans `illustrations:verify`), cache runtime `cuisine-recipe-illustrations-v1`. Le générateur déclaré peut être « Imagegen built-in (boucle codex exec) » (même outil, lancé par une boucle) : les vérifications acceptent tout générateur commençant par « Imagegen built-in ». Japon et Chine inchangés ; les trois images chinoises inexactes (cn-076, cn-078, cn-079) ne sont toujours pas régénérées. L’Italie est en cours de génération (217/800) et reste photographique. Validation : 195/195 tests Vitest, 31 tests serveur + 1 ignoré, `tsc`, build PWA (12 000 WebP d’illustrations vérifiés), contrôle navigateur local.

## Social façon réseau photo — 6 décembre 2026 (local)

Refonte demandée par Louis (capture d’un réseau photo à l’appui) : stories en rangée horizontale, publications en fil vertical, menu « Créer » depuis le bas, comptes pays automatiques. Fichiers : `src/views/SocialView.tsx`, `src/components/SocialSheet.tsx`, `src/components/SocialStoryViewer.tsx`, `src/lib/socialCountryFeed.ts`, composer `SocialStoryComposer` (prop `kind` : story 9:16 / publication 4:5), serveur `server/migrations/006_social_posts.sql` et routes `/api/social/posts` (création, liste paginée `before`, suppression par l’auteur, photo servie tant que la publication existe, suppression avec le compte). Correctif au passage : `social-server.mjs` utilise désormais la classe `HttpError` de `domain.mjs`, si bien qu’une photo invalide renvoie 400 et non 500. Validation : 202/202 tests Vitest, 32 tests serveur + 1 ignoré, `tsc`, build, contrôle navigateur mobile local (rangée de stories, visionneuse, commentaire recette, chargement au défilement). Ajustement du même jour : les publications suivent les captures fournies par Louis (fond noir, photo 4:5 bord à bord, en-tête avec anneau de story, « Suivre » et menu « ••• », actions J’aime / republier en story / partager / favoris) et la recette complète est dans la **description** coupée à deux lignes avec « … plus » qui la déroule sur place, et non dans un panneau de commentaires. Pas de faux compteurs ni de commentaires tant qu’ils n’existent pas côté serveur.

**En ligne depuis le 6 décembre 2026 (09:27)** sur https://cuisine.dowze.ch : image `delez/cuisine-commune-pwa:f641dfd2c244` construite sur epic-01 avec `/root/cuisine-build-epic01.sh` (attention : `/root/build-epic01.sh` est celui de Dowze Note), migration 006 appliquée, illustrations TH/KR/DZ servies. Fiche : `prod-control/docs/changes/cuisine-social-illustrations-20261206.md`.

## Social et profil façon réseau photo, interactions réelles — 6 décembre 2026

Demande de Louis : « tout comme sur Instagram de A à Z ».

- **Interactions réelles** (migration `007_social_interactions.sql`) : `cuisine.social_likes`, `cuisine.social_comments` et `cuisine.social_follows`, partagés par tous les comptes. Une cible de contenu vaut `post:<uuid>` (publication d’un compte) ou `recipe:<id>` (publication d’un compte pays). Une cible d’abonnement vaut `user:<uuid>` ou `country:<CC>`. Routes : `GET /api/social/engagement?targets=`, `POST`/`DELETE /api/social/likes`, `GET`/`POST /api/social/comments`, `DELETE /api/social/comments/:id` (l’auteur du commentaire ou de la publication), `GET`/`POST`/`DELETE /api/social/follows`, `GET /api/social/profile?target=`, `GET /api/social/activity`, `GET /api/social/posts?author=`. J’aime et commentaires sont effacés avec leur publication ; abonnements, J’aime et commentaires sont effacés avec le compte. Aucun faux compteur.
- **Client** : `useSocialInteractions` (dans `App`, mises à jour optimistes avec retour arrière) et `SocialHost` (contexte partagé et couches plein écran : profils empilés, publications ouvertes depuis une grille, commentaires, options, notifications, stories). `SocialPostCard` affiche les compteurs, « Aimé par… » et « Voir les N commentaires ». Toucher un nom ou un avatar ouvre le profil, le cœur en haut à droite ouvre les notifications.
- **Profil** (`SocialProfileScreen`, page Profil et profils des autres comptes et des 29 pays) : barre avec le pseudo, + et ☰, avatar avec anneau de story (+ bleu sans story), compteurs réels publications / abonnés / abonnements, bio, « Modifier le profil » / « Partager le profil » ou « Suivre » / « Abonné(e) », « Nouveau », onglets grille et enregistrements (favoris), grille 3 colonnes. Le menu ☰ ouvre « Paramètres et activité », qui regroupe tous les anciens réglages du profil.
- **Stories** : glisser vers le bas ferme la story (elle suit le doigt et rétrécit), glisser à gauche ou à droite change de compte, un appui long met en pause, toucher à gauche ou à droite passe à la story précédente ou suivante.
- Validation : 208/208 tests Vitest et 33 tests serveur (+1 ignoré). Les tests d’API rejouent aussi sur un vrai PostgreSQL 17 jetable avec `TEST_API_DATABASE_URL` : publications, interactions et suppression de compte réussissent ; deux tests lisent l’intérieur du dépôt en mémoire et n’ont donc de sens qu’avec lui. Contrôle navigateur local avec deux comptes (J’aime, commentaire, abonnement, notifications, profils, grille, gestes).

## Refonte validée — 6 décembre 2026

Louis a validé le plan de refonte (audit, nouvelle interface avec le fil en page d’accueil, passage en Rust) avec les huit recommandations : interface web en Rust (Dioxus) après un prototype mesuré, web d’abord, barre du bas à icônes seules, thème sombre par défaut, fil en accueil dès que le signalement et les pages légales existent, pays sans images hors du fil et des stories, **seulement des corrections et des protections dans l’application actuelle pendant la refonte**, et les 19 pays sans images illustrés avant l’Inde, le Brésil, la Russie et Israël. Le plan détaillé reste hors du dépôt (`docs/refonte/` est exclu de Git sur le poste de Louis).

Étape 0a (en cours) : le panneau `SocialSheet` ne reprend plus le focus à chaque rendu ; la fenêtre de génération automatique ne se réinitialise plus pendant la synchronisation ; chaque changement du compte s’applique à l’état enregistré (`commitUser` → `updateUser(id, updater)`) et une synchronisation qui revient pendant un envoi ne réaffiche plus l’ancien état ; limite de tentatives de connexion par adresse (IPv4, ou /64 en IPv6 ; `CUISINE_COMMUNE_AUTH_ADDRESS_RATE_LIMIT`, 120 par heure) vérifiée avant la limite commune, qui ne compte plus les demandes mal formées ; versions des dépendances figées (plus aucun `latest`). Validation : 210/210 tests Vitest, 35 tests serveur + 1 ignoré, `tsc`, build PWA, et contrôle dans le navigateur sur serveur local (réglages et aperçu conservés après deux synchronisations, focus gardé pendant et après l’envoi d’un commentaire, deux favoris rapprochés sur réseau ralenti tous deux enregistrés, fil limité aux dix pays imagés).

## Ce qui ne doit jamais changer pendant la refonte (Rust compris)

Les installations existantes en dépendent ; toute exception exige une migration testée sur une installation réelle.

1. `/sw.js` répond toujours 200 à cette adresse exacte, sur chaque origine où l’application a été servie : jamais de redirection, de 404 ni de HTML (sans date de fin pour `cuisine.dowze.ch`, et pour `cuisine.delez.ovh` tant que le domaine existe).
2. `manifest.id`, `start_url` et `scope` restent à `/`.
3. Les douze clés `localStorage` sont relues telles quelles par tout nouveau client : `cuisine.account.context.v1`, `cuisine.sync.outbox.v1:<id>`, `cuisine.account.pending-logout.v1`, `cuisine.account.pending-delete.v1`, `cuisine.account.deleted-legacy-emails.v1`, `cuisine.account.cache.v1` (obsolète, seulement supprimée), `meshi.users.v1`, `meshi.session.v1`, `meshi.guest.v1`, `meshi.guest.active`, `miatlas.social.stories.v1`, `cuisine.social.seen.v1`. Ne supprimer une clé qu’après avoir repris son contenu.
4. Une entrée du journal hors ligne est rejouée avec son identifiant de mutation d’origine ; les marqueurs de déconnexion et de suppression en attente priment sur tout cache.
5. Un ancien client ne reçoit que des réponses sûres : 2xx conforme, 5xx ou erreur de transport (un 401 efface son contexte, un 4xx sur une suppression l’annule).
6. Les caches d’images gardent leurs noms (`meshi-recipe-photos-v3`, `cuisine-japanese-illustrations-v1`, `cuisine-chinese-illustrations-v1`, `cuisine-recipe-illustrations-v1`) ; aucune réponse `/api` ni `/uploads` n’entre dans un cache de service worker.
7. Identifiants de recettes et anciens liens `#recette/<PAYS>/<slug>` inchangés ; le cookie `__Host-cuisine_session` et les champs d’historique `meshiRecipeId` / `miatlasSocialStoryId` aussi.
8. Jamais d’en-tête `Clear-Site-Data` avec `"storage"` sur l’ancien domaine pendant la reprise des données.
9. Ajouter un pays ou une valeur nouvelle dans les données synchronisées bloque les appareils pas encore à jour tant que le serveur ne complète pas lui-même les pays inconnus : ne pas en ajouter avant l’étape 3 de la refonte.

## Étape 0b — 6 décembre 2026 (en cours)

- Signaler et retirer : `POST /api/social/reports` (publication, commentaire, story ou compte ; motif `inapproprie`, `harcelement`, `spam` ou `autre`), contenu masqué aussitôt pour la personne qui signale (`GET /api/social/reports`). Administrateur désigné par `CUISINE_COMMUNE_ADMIN_EMAILS` (configuration du serveur, jamais dans ce dépôt) : `GET /api/admin/status`, `GET`/`POST /api/admin/reports` (retirer ou garder), journal `cuisine.moderation_log` (migration 008). Écran « Signalements » en tête de « Paramètres et activité ».
- Recherche commune `src/lib/recipeSearch.ts` (catalogue, choix de recette du planning, recette liée d’une story, ingrédients à éviter) : accents, ligatures, apostrophes et tirets ignorés, plusieurs mots, début de mot, pertinence.
- Courses : unités convertibles additionnées (g/kg, ml/cl/dl/l, pluriels des unités de compte).
- Allergènes : `src/lib/allergenRules.ts` complète 362 fiches distinctes à l’assemblage du catalogue (ajout seulement) ; un test empêche les oublis de revenir. Feuilles et légumes de moutarde (zhacai, suancai, meigancai…) comptés comme moutarde sur décision de Louis du 6 décembre 2026 (91 fiches).
- Textes de génération des illustrations : hors des fichiers publics, dans `output/imagegen/prompts/<pays>.json` (copie dans le dossier de travail de la refonte).
- Filets : tests navigateur réparés (`browser-path.mjs` trouve Chrome, Chromium ou Brave ; `CUISINE_COMMUNE_URL=http://127.0.0.1:4174` vers un serveur local en mémoire) ; vérifications GitHub (`.github/workflows/verifications.yml` : types, tests application et serveur).
- Validation : 219 tests Vitest, 36 tests serveur + 1 ignoré, tests serveur rejoués sur un PostgreSQL 17 jetable (migrations 001 à 008), `tsc`, build, `smoke`, `social:smoke` (deux comptes, story, publication, signalement, notifications) et `responsive` (dix formats) réussis.
- Reste : pages légales et fil en page d’accueil (attendent les informations de Louis), images hors du paquet du serveur, ancienne adresse, sauvegarde des images d’origine, registre des constats.

## Refonte en Rust, étapes 2 à 4 — 6 décembre 2026 (local uniquement, rien en ligne)

Depuis le soir du 6 décembre, Louis demande de travailler **uniquement en local sur ce PC** (ni epic-01, ni NAS, ni push GitHub) et de dérouler le plan sans lui demander de validation. Commits locaux seulement.

- Boîte à outils Rust isolée : `RUSTUP_HOME=$HOME/.local/share/cuisine-rust/rustup CARGO_HOME=$HOME/.local/share/cuisine-rust/cargo` (cible wasm32, wasm-bindgen-cli 0.2.130). Espace `rust/` : `prototype` (étape 2), `coeur`, `appli`, `serveur`. Données exportées hors Git sous `rust/donnees/` (`node scripts/export-catalogue.mjs`, `export-references-coeur.mjs`, `export-references-synchro.mjs`, `export-images-pays.mjs`, `export-variantes-remplacees.mjs`).
- `rust/coeur` : recherche, planning, courses, synchronisation (journal par ressource) et rayons, portés à l’identique. `cargo test -p cuisine-coeur --release` compare au code TypeScript : 23 200/23 200 empreintes, 9 plannings, 9 listes de courses, 462 clés, pertinence, 20 cas de synchronisation et compactage.
- Rayons : `rust/coeur/donnees/ingredients.json` (510 libellés = 80,0 % des lignes, 334 produits, 15 rayons dans l’ordre du magasin), outils dans `rust/coeur/donnees/outils/`.
- Étapes corrigées : 2 110 étapes de 1 397 fiches citaient un ingrédient retiré par la variante. Liste rejouable relue (rédacteur + relecteur par pays) dans `rust/coeur/donnees/corrections-etapes/`, appliquée par `fabriquer-catalogue` (qui vérifie le texte d’origine) ; liste lisible : `node scripts/liste-corrections-etapes.mjs` → `docs/refonte/corrections-etapes.html`. L’application actuelle n’est pas modifiée.
- Catalogue à la demande : `cargo run -p cuisine-coeur --features outils --bin fabriquer-catalogue` → `pays.json`, `<CC>.index.json` (≈ 25 à 45 Ko compressé) et `<CC>.fiches.json`, adresses `?v=<empreinte>`.
- `rust/appli` : nouvelle interface Dioxus (cadre cinq onglets, thème sombre par défaut via `cuisine.v2.theme`, Explorer, fiche, mode cuisine, anciens liens). `rust/appli/build.sh` ; aperçu local : `node rust/prototype/outils/serveur.mjs 4179 rust/appli/dist`. Wasm ≈ 307 Ko compressé.
- `rust/serveur` (axum, sqlx) : portage identique de `server/app-server.mjs`. Suite de contrat `server/contrat/` (22 scénarios) : `node --test server/contrat/` (Node en mémoire) et `rust/serveur/outils/essai-contrat.sh` (Rust sur PostgreSQL 17 jetable) passent tous deux. Avec PostgreSQL, l’ordre des clés des objets renvoyés est celui de `jsonb` (Node comme Rust).
- Pays inconnus (invariant 9) : les deux serveurs complètent désormais un pays absent des quantités avec les goûters/desserts des préférences au lieu de refuser l’envoi (non déployé).
- Suite : étape 5 (lots 1 à 7) dans `rust/appli` ; le fil servi par le serveur et les données nouvelles (tables à part) s’écrivent avec les lots qui en ont besoin, côté serveur Rust.

## Refonte en Rust, étapes 5 à 7 — 7 décembre 2026 (local uniquement, rien en ligne)

- **Lots 1 à 7 de la nouvelle interface faits dans `rust/appli`** : compte et synchronisation hors ligne (`compte.rs`, `compte/`), accueil social (`social/`), Explorer/fiche/mode cuisine (`ecrans/`), planning, courses, profil/paramètres/modération (`profil/`), création (`creation/`), pages légales et formulaire « Nous écrire » (`legal.rs`). Essais navigateur rejouables dans `rust/appli/outils/` (`essai-compte`, `essai-social`, `essai-profil`, `essai-creation`, `essai-finitions`, `essai-responsive`) ; serveur local complet : `rust/appli/outils/serveur-local.sh <port>`.
- **Serveur Rust, routes nouvelles seulement** (`/api/v2/…`) : fil (comptes suivis d’abord, bloqués exclus), publications, stories, commentaires et activité avec photo d’auteur, profil (nom d’utilisateur, bio, photo), abonnés, recherche de comptes, blocage, contact. Migrations additives 009 (profils, blocages) et 010 (messages de contact). Les routes `/api/social/…` et le reste sont figés par le contrat (22/22 Node, 17/17 + 5/5 Rust).
- **Décisions de Louis du 7 décembre 2026** : pages légales déléguées « comme une application du même type », **sans âge minimum** ; contact par formulaire (l’adresse e-mail de Louis n’est publiée nulle part) ; éditeur affiché « Louis Delez, particulier domicilié en Suisse » (`rust/appli/src/legal.rs`, constantes `EDITEUR`/`PAYS_EDITEUR`) ; **stories 24 heures, publications permanentes comme Instagram** (jusqu’à 10 000 par personne, place totale réglable par `CUISINE_COMMUNE_POST_DISK_LIMIT_MB`) ; mise en ligne = toute dernière étape, validée par Louis lui-même ; la génération des images est l’affaire de Louis.
- **Bascule (étape 6) répétée** : `rust/appli/outils/essai-bascule.sh` (application actuelle ↔ nouvelle, même adresse, serveur Rust + PostgreSQL jetable) : 8 profils × 10 essais réussis dans les deux sens. Règles : changement refusé (400/413/422) mis de côté sous `cuisine.v2.sync.ecartes:<id>` et signalé ; vieux changement qui n’écrase pas une valeur modifiée depuis (`appliquer_delta_prudent`, date `updatedAt` relue au besoin) ; le fichier hors ligne ne prend la main qu’une fois tout le catalogue téléchargé.
- **Mesures** (`scripts/mesures-appli.mjs`) : téléphone moyen simulé utilisable en 1,4 s (actuelle 9,8 s) ; téléphone lent 4,9 s (27,8 s) ; 0,75 Mo avant affichage (2,9 Mo) ; mémoire JS 3 Mo (74 Mo) ; recherche médiane 36 ms par lettre sur téléphone lent ; hors ligne serveur arrêté : tous les écrans lisibles. Responsive : 14 écrans × 12 formats × 2 thèmes = 336/336.
- Outils installés sur ce PC : binaryen 134 (`~/.local/share/cuisine-rust/binaryen`, empreinte vérifiée) ; `wasm-opt` n’est gardé que s’il réduit le fichier compressé.
- Reste avant la mise en ligne : la validation de Louis, puis la préparation de la mise en ligne elle-même (serveur Rust à la place de Node sur epic-01, CSP `wasm-unsafe-eval`, migrations 009-010, réglage de la place des photos).

## Refonte en Rust EN LIGNE — 7 décembre 2026 (09:47)

Sur demande de Louis (« commit, push, mets à jour la description, readme, doc… et mets-le en ligne »), production uniquement sur **epic-01** avec sa **Supabase** (base `cuisine` et Supabase Auth ; rien sur le NAS). Image `delez/cuisine-commune-pwa:db0246fe8bc9` (nouveau `Dockerfile` : serveur Rust + nouvelle application + images ; l’ancienne image se construit avec `Dockerfile.node`). Mise en ligne par `/root/cuisine-deploy-epic01.sh` après `/root/cuisine-build-epic01.sh` (jamais enchaînés), sauvegarde avant, retour possible vers `176abee1efbf` (serveur Node) : `.env.avant-db0246fe8bc9`. edge-01 compresse désormais `application/wasm` et le JSON sous `/catalogue/` seulement. Vérifié : santé et base « ok », nouvelle application, `sw.js` 200, WebAssembly 765 Ko transférés, catalogue compressé, illustrations, 2 min stables, 5,9 Mo de mémoire. Fiche : `prod-control/docs/changes/cuisine-refonte-rust-20261207.md`. Comptes Supabase : parcours vérifié identique à Node sur un vrai GoTrue v2.196.0 (`rust/serveur/outils/essai-supabase.sh`).

## Première version retirée — 7 décembre 2026

Sur demande de Louis (« enlève-le »), après la mise en ligne de la version Rust : suppression de l’application React (`src/`, `index.html`, Vite, TypeScript), du serveur Node (`server/*.mjs` et ses tests), de `Dockerfile.node`, des scripts de l’ancienne chaîne (exports, smokes, photos, vérifications) et du prototype `rust/prototype`. Gardés : `server/migrations/` (embarquées par le serveur Rust), `server/contrat/` (contrat HTTP, désormais seulement contre un serveur donné par `CONTRAT_URL`), les images et manifestes de `public/`, les outils `scripts/build-recipe-illustrations.py` (écrit maintenant `rust/coeur/donnees/images/illustrations/<pays>.json`, tous pays), `liste-corrections-etapes.mjs`, `mesures-appli.mjs`, `profil-recherche.mjs`, `export-ingredients-a-classer.mjs`.

- Le catalogue exporté devient la référence : `rust/coeur/donnees/catalogue/` (+ `empreintes.json`, recalculées par `cargo run -p cuisine-coeur --features outils --bin empreintes`), `pays.json`, `images/` (index des photos et illustrations ; la table des images est construite en Rust). Le catalogue fabriqué à partir de ces données est identique octet pour octet à celui mis en ligne. Les cas de parité exportés de l’ancien code TypeScript sont figés dans `rust/coeur/tests/donnees/`.
- Le fichier hors ligne garde désormais les illustrations de tous les pays (règle générale, plus seulement th/kr/dz).
- Les huit anciennes images Node ont été supprimées d’epic-01 le 7 décembre 2026 (demande de Louis) : seule `db0246fe8bc9` reste. Un retour vers Node exigerait de reconstruire l’image depuis l’historique Git (`176abee1efbf`, `Dockerfile.node`).
