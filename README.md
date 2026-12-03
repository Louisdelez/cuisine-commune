# Cuisine Commune — cuisines du monde

**Site : [cuisine.delez.ovh](https://cuisine.delez.ovh)** · Licence : [MIT](LICENSE) · Documentation : [docs/](docs/README.md)

Cuisine Commune est une PWA mobile-first pour iOS, Android et ordinateur. Elle réunit 23 200 recettes de vingt-neuf pays, un accueil personnalisé, un catalogue global, des favoris, un planning multi-pays, une liste de courses et des stories culinaires verticales reliées aux recettes.

## Démarrer le projet

Prérequis : Node.js 22 ou plus récent et PostgreSQL 17. La régénération des photos demande aussi ImageMagick 7 (`magick`).

```bash
npm ci
DATABASE_URL_FILE=/chemin/vers/cuisine_database_url npm run dev:all
```

`dev:all` lance Vite et l’API Node. Le fichier désigné par `DATABASE_URL_FILE` contient l’URL PostgreSQL complète et n’est jamais journalisé. Le serveur applique sous verrou les migrations de `server/migrations/` avant d’écouter. Pour travailler uniquement sur l’interface, `npm run dev` reste disponible.

Vérifications de production :

```bash
npm test
npm run server:test
npm run build
DATABASE_URL_FILE=/chemin/vers/cuisine_database_url npm start
```

Après le build, `npm start` sert l’application, l’API et les photos sociales sur `http://127.0.0.1:8787`. `TEST_DATABASE_URL=... npm run server:test` active en plus le test d’intégration PostgreSQL réel (il reste explicitement ignoré sans cette variable). Pour un essai sur téléphone ou tablette du même réseau :

```bash
CUISINE_COMMUNE_HOST=0.0.0.0 DATABASE_URL_FILE=/chemin/vers/cuisine_database_url npm run dev:all
```

Le déploiement public utilise HTTPS et la même origine `https://cuisine.delez.ovh` pour l’application, `/api` et `/uploads`. `CUISINE_COMMUNE_PORT`, `CUISINE_COMMUNE_DATA_DIR` et `CUISINE_COMMUNE_ALLOWED_ORIGINS` adaptent le port, le stockage et l’unique allowlist d’Origin. N’activer `CUISINE_COMMUNE_TRUST_PROXY=true` que derrière Nginx Proxy Manager maîtrisé, inaccessible directement depuis Internet et configuré pour **écraser** `X-Real-IP` : l’API ignore `X-Forwarded-For`, qui reste contrôlable par le client. Si cette frontière n’est pas garantie, laisser `TRUST_PROXY=false`. Les anciennes variables frontend `MIATLAS_*` restent reconnues pour préserver les installations existantes.

Les quotas se règlent avec `CUISINE_COMMUNE_AUTH_RATE_LIMIT` (clé IP + e-mail), `CUISINE_COMMUNE_AUTH_GLOBAL_RATE_LIMIT`, `CUISINE_COMMUNE_PUBLISH_RATE_LIMIT` et `CUISINE_COMMUNE_STORY_READ_RATE_LIMIT`. `CUISINE_COMMUNE_AUTH_CONCURRENCY` (4 par défaut) borne aussi les dérivations PBKDF2 simultanées et répond `429 auth_busy` à un burst excédentaire. `CUISINE_COMMUNE_MAX_SESSIONS_PER_USER` plafonne et évince atomiquement les anciennes sessions. Cette combinaison évite qu’une adresse proxy partagée (`10.0.0.1`) impose à tous les visiteurs un petit quota commun sans laisser un burst de mots de passe saturer la file de travail Node.

## Fonctionnalités

- 800 recettes par pays — 600 repas, 100 goûters et 100 desserts — avec nom français, écriture locale, romanisation, ingrédients quantifiés, étapes, temps, saison, budget, allergènes et repères nutritionnels.
- Une photographie culinaire réelle (ou une illustration pour le Japon) pour les 8 000 fiches des dix premiers pays — les 15 200 fiches des dix-neuf pays ajoutés ensuite affichent pour l’instant un emplacement gris uni en attendant leurs images — déclinée en WebP 160, 480 et 960 px avec source, auteur et licence conservés.
- Trois recherches discrètes sur chaque recette : TikTok, YouTube et Google Images. Google Images s’ouvre dans un nouvel onglet avec le nom du plat déjà saisi, sans importer ni recopier d’image distante dans l’application.
- Accueil global avec recommandations liées au profil, repas à venir, aperçu de la semaine, historique récent et découverte des vingt-neuf cuisines.
- Recherche par plat, ingrédient, romanisation ou pays, avec filtres matin/midi/goûter/soir/dessert, catégorie, durée et alimentation.
- Favoris réunis dans une seule vue, filtrables et triables par pays comme le catalogue.
- Planning multi-pays configurable avec 0 à 3 goûters et 0 à 3 desserts par jour, ajout et remplacement manuel, choix de cuisine dans chaque sélecteur, verrouillage et navigation par semaine.
- Génération automatique par jour, semaine ou mois, avec une cuisine pour toute la période ou un pays différent pour chaque journée, aperçu, taille du foyer, temps maximal, régime et niveau de variété.
- Liste de courses par jour, semaine ou mois, quantités regroupées depuis le planning et cases cochées conservées par profil.
- Favoris, historique, préférences, plannings, courses et notes isolés par compte, synchronisés entre appareils et disponibles hors ligne via un journal de mutations.
- Comptes serveur avec PBKDF2-SHA-256 à 600 000 itérations et sel aléatoire ; sessions opaques en cookie `HttpOnly`, `Secure`, `SameSite=Strict`, protection Origin + CSRF et aucun mot de passe en clair.
- Manifest, icônes, service worker, cache hors ligne et interface respectant les zones sûres iOS.
- Rubrique Social placée au centre de la barre basse, avec un flux de stories strictement verticales au format 9:16.
- Prise de photo ou galerie depuis une recette, cadrage et compression sur l’appareil, légende facultative et recette déjà associée.
- Partage facultatif d’une **copie** de la note personnelle, désactivé par défaut ; la note privée d’origine n’est jamais modifiée ni publiée automatiquement.
- Stories et photos supprimées côté serveur après 24 heures, suppression anticipée réservée à l’auteur et ancienne URL rendue inaccessible dès l’expiration.
- Export JSON des données du profil.

## Installation sur téléphone

- **iPhone/iPad** : ouvrir l’URL avec Safari, toucher Partager, puis « Sur l’écran d’accueil ».
- **Android** : ouvrir avec Chrome et accepter « Installer l’application », ou utiliser le menu du navigateur.

Le mode PWA complet demande un contexte HTTPS en production. `localhost` est accepté pendant le développement.

## Stockage, comptes et serveur social

PostgreSQL conserve les utilisateurs, hashes de mots de passe, sessions, révisions/snapshots synchronisés, mutations idempotentes, marqueurs de migration, métadonnées des stories et consentements de notes partagées dans le schéma `cuisine`. Les médias seuls vivent sous `/data/uploads`. Une story expire en base après 24 heures ; sa photo devient immédiatement inaccessible puis est nettoyée. Une copie de note ne peut être publiée que si le client envoie le consentement explicite produit par la case décochée par défaut.

Le navigateur conserve un snapshot serveur et un journal hors ligne compact : listes sous forme d’ajouts/retraits, planning par semaine/créneau, notes par recette, courses par période et préférences par propriété. Sur conflit `409`, le client rebase ces mutations granulaires sur la dernière révision au lieu de remplacer aveuglément un profil complet. Le journal est persisté avant que l’interface considère un changement acquis et reste borné. Un retry a lieu au retour réseau, au focus, toutes les 30 secondes et lors d’une nouvelle mutation.

Les comptes historiques `meshi.users.v1` sont importés uniquement après vérification locale du mot de passe saisi : ni ancien hash ni ancien sel ne sont envoyés comme authentifiant. Le record historique est supprimé seulement après confirmation d’import. L’inscription annonce obligatoirement son intention : `legacy-migration` est refusée lorsqu’une empreinte d’e-mail durable prouve que le compte a été supprimé, tandis que `create` correspond à une recréation volontaire et efface ce marqueur. Ces marqueurs serveur ne sont pas purgés selon l’âge, afin qu’un appareil resté longtemps hors ligne ne puisse pas ressusciter automatiquement un profil. Les logout et suppressions utilisent aussi des tombstones locales durables ; la suppression redemande le mot de passe et un identifiant idempotent résout une réponse réseau perdue avant toute restauration.

Il n’existe pas encore de récupération de mot de passe par e-mail. Une story reste publique pendant sa durée de vie pour toute personne ayant accès au service.

### API même origine

- `GET /api/health`, `GET /api/auth/session`, `POST /api/auth/register` avec `intent: "create" | "legacy-migration"`, `POST /api/auth/login`, `POST /api/auth/logout`.
- `GET /api/sync`, `PUT /api/sync` avec `baseRevision` + `mutationId`, et `POST /api/sync/legacy-import`.
- `DELETE /api/account` avec mot de passe + identifiant idempotent, et `POST /api/account/deletion-status` pour résoudre une réponse perdue.
- `GET|POST /api/social/stories`, `DELETE /api/social/stories/:id`, `GET|HEAD /uploads/:fichier`.

### NAS, secrets et sauvegardes

Le compose ne publie aucun port hôte. Le conteneur rejoint `docker_default` pour Nginx Proxy Manager et le réseau Docker externe interne `pwa_backend` pour `pwa-postgres`. Son seul montage de secret est `/opt/docker/pwa-postgres/runtime-secrets/cuisine_database_url` sous `/run/secrets/database_url` ; le volume persistant `./data:/data` contient uniquement les médias sociaux. Sur le NAS, ce secret est `root:pwa-secrets` en `0440`; le processus reste UID 1000 et reçoit uniquement le groupe supplémentaire GID 12000. `DATABASE_URL_FILE` pointe vers ce montage. Le tag de cette livraison est `delez/cuisine-commune-pwa:2026-09-03.3`, distinct des tags précédents pour permettre le rollback.

Le volume `/data` et le dump PostgreSQL `cuisine` doivent être sauvegardés ensemble. La procédure de l’infrastructure suspend brièvement les deux écrivains, crée les dumps PostgreSQL custom validés avec `pg_restore --list`, prend un snapshot par hardlinks des deux volumes, puis reprend les applications avant l’envoi Restic. Ne restaurer ni la base ni les médias isolément sans accepter une éventuelle story orpheline. Vérifications minimales avant mise en ligne : `docker compose config --quiet`, lecture du secret par UID 1000 + GID 12000, santé `/api/health`, présence des migrations 001–004 et absence de socket hôte `:5432`.

## Structure

```text
src/
  components/       composants partagés et modales
  data/             catalogue déterministe des 23 200 recettes
  lib/              comptes, dates, planning, stockage et client social
  views/            accueil, catalogue, planning, social, courses, profil et recette
  App.tsx            orchestration et état de l’application
  styles.css         système visuel responsive
public/
  recipe-images/     photos WebP optimisées et manifeste public des crédits
  recipe-placeholders/ emplacement gris uni des recettes en attente d’image
server/
  index.mjs          configuration, secret PostgreSQL et lancement
  app-server.mjs     API même origine, sécurité, uploads et fichiers statiques
  domain.mjs         validation stricte et primitives d’authentification
  repository.mjs     repositories PostgreSQL et mémoire de test
  migrations/        migrations SQL automatiques sous verrou
  social-server.mjs  import/validation du format social historique
scripts/
  fetch-recipe-photos.mjs  recherche, téléchargement et optimisation des photos
  social-smoke.mjs         parcours social réel dans Chrome
```

Les photos peuvent être régénérées avec `npm run photos:fetch`, puis contrôlées avec `npm run photos:verify` (ImageMagick est requis). Une sélection d’essai (`--select-only` ou `--limit`) reste dans `/tmp` et ne remplace jamais le manifeste publié. Les images ne sont pas toutes précachées lors de l’installation : le service worker les conserve à la demande dans un cache plafonné à 8 000 fichiers.

## Méthode éditoriale

Le catalogue vise les tables quotidiennes japonaise, thaïlandaise, chinoise, sud-coréenne, algérienne, italienne, indienne, brésilienne, russe, israélienne, française et suisse, puis celles de l’Allemagne, la Grèce, le Portugal, la Suède, la Norvège, la Belgique, l’Espagne, l’Ukraine, le Royaume-Uni, le Maroc, les États-Unis, le Canada, l’Australie, le Vietnam, le Mexique, la Bolivie et le Népal. Pour Israël, il explicite les origines juives diasporiques, palestiniennes, arabes et levantines ainsi que les traditions partagées, sans présenter un héritage commun comme une invention nationale exclusive.

Références de cadrage :

- [Enquête nationale sur l’éducation alimentaire, MAFF 2026](https://www.maff.go.jp/j/syokuiku/ishiki/r08/)
- [Guide alimentaire japonais, MAFF](https://www.maff.go.jp/j/syokuiku/kenzensyokuseikatsu/about_b_guide.html)
- [Base des cuisines régionales, MAFF](https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/)
- [Thèmes de petits-déjeuners Kikkoman](https://www.kikkoman.co.jp/homecook/theme/kisetsu/breakfast.html)
- [Menus familiaux Ajinomoto](https://park.ajinomoto.co.jp/recipe/menu/)
- [Cuisine et saveurs de Thaïlande, Tourism Authority of Thailand](https://www.tourismthailand.org/)
- [Cuisines chinoises, site officiel Travel China](https://www.travelchina.org.cn/en/channel/tastes-of-China)
- [Les huit grandes traditions culinaires chinoises, SCIO](https://english.scio.gov.cn/m/featured/chinakeywords/2024-08/30/content_117397262.htm)
- [Présentation officielle de la cuisine coréenne, VISITKOREA](https://english.visitkorea.or.kr/svc/contents/contentsView.do?menuSn=903&vcontsId=229195)
- [Cuisine algérienne, Visit Algeria](https://www.visitalgeria.dz/fr/culture-history/algerian-cuisine)
- [Cuisine et vin en Italie, Italia.it](https://www.italia.it/en/italy/things-to-do/food-and-wine)
- [Peuples et cultures de l’Inde, Incredible India](https://www.incredibleindia.gov.in/en/people-and-culture)
- [Programme national de tourisme gastronomique, ministère du Tourisme du Brésil](https://www.gov.br/turismo/pt-br/acesso-a-informacao/acoes-e-programas/acoes-programas-e-eventos-encerrados-concluidos/programa-nacional-de-turismo-gastronomico)
- [Cuisine du Brésil, Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Cuisine_of_Brazil)
- [Cuisines de Russie, Culture.ru](https://www.culture.ru/materials/254771/kukhni-rossii-tradicionnye-blyuda-i-ikh-istoriya)
- [Cuisine de Russie, Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Cuisine_of_Russia)
- [Archives sur l’alimentation en Israël, Bibliothèque nationale d’Israël](https://www.nli.org.il/he/discover/israel-culture-and-society/israeli-food)
- [Cuisine d’Israël, Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Cuisine_of_Israel)
- [Le repas gastronomique des Français, UNESCO](https://ich.unesco.org/fr/RL/le-repas-gastronomique-des-francais-00437)
- [Patrimoine culinaire suisse](https://www.patrimoineculinaire.ch/)

Les textes de recettes sont originaux. Les photographies proviennent de [Wikimedia Commons](https://commons.wikimedia.org/) et sont limitées aux licences CC0, domaine public, CC BY ou CC BY-SA. L’auteur, la licence et la page source sont affichés sur les fiches. `src/data/photo-credits.json` est l’index compact dédupliqué chargé par l’application ; `public/recipe-images/credits.json` conserve le manifeste complet, recette par recette, pour la provenance et la rétrocompatibilité.

Certaines variantes du catalogue sont des compositions éditoriales sans photographie publique exacte. Dans ce cas, Cuisine Commune réutilise une photo réelle et contrôlée de la même famille culinaire plutôt que d’afficher une image approximative ou hors sujet.

## Documentation

- [Architecture](docs/architecture.md)
- [Catalogue de recettes et ajout d’un pays](docs/catalogue-recettes.md)
- [Images, crédits et emplacements en attente](docs/images.md)
- [Déploiement](docs/deploiement.md)

## Licence

Le code et les textes originaux de ce dépôt sont publiés sous licence [MIT](LICENSE). Les photographies de recettes restent sous la licence de leurs auteurs (Wikimedia Commons, crédits dans `public/recipe-images/credits.json`) et les drapeaux sous la licence MIT de flag-icons (détails dans [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).
