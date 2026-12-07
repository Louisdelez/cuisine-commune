# Cuisine Commune — cuisines du monde

**Site : [cuisine.dowze.ch](https://cuisine.dowze.ch)** · Licence : [MIT](LICENSE) · Documentation : [docs/](docs/README.md)

Cuisine Commune est une application web installable (PWA) pour téléphone, tablette et ordinateur. Elle réunit 23 200 recettes de vingt-neuf pays, un fil social façon réseau photo (stories, publications, J’aime, commentaires, abonnements), un planning qui se remplit en une touche et une liste de courses rangée par rayons.

L’application est écrite en **Rust** : interface web en [Dioxus](https://dioxuslabs.com/) compilée en WebAssembly (`rust/appli`), serveur [axum](https://github.com/tokio-rs/axum) + [sqlx](https://github.com/launchbadge/sqlx) (`rust/serveur`) et cœur partagé (`rust/coeur`). La première version (React + Node) a été retirée le 7 décembre 2026, après la mise en ligne de la version Rust ; elle reste consultable dans l’historique Git.

## Démarrer le projet

Prérequis : Rust 1.100 avec la cible `wasm32-unknown-unknown`, `wasm-bindgen-cli` 0.2.130, `brotli`, podman ou Docker pour la base d’essai, et Node.js 22 pour les essais navigateur. `binaryen` (`wasm-opt`) est facultatif.

```bash
rust/appli/build.sh                          # application → rust/appli/dist (PROFILE=dev pour aller vite)
rust/appli/outils/serveur-local.sh 4180      # serveur Rust + PostgreSQL jetable + application : http://127.0.0.1:4180/
```

Vérifications :

```bash
cd rust && cargo test -p cuisine-coeur --release   # catalogue (23 200 recettes) et parité avec la première version
cargo test -p cuisine-appli -p cuisine-serveur
cd .. && rust/serveur/outils/essai-contrat.sh       # contrat HTTP (22 scénarios) sur PostgreSQL jetable
rust/serveur/outils/essai-supabase.sh               # comptes Supabase Auth sur un vrai GoTrue
npm ci && node rust/appli/outils/essai-responsive.mjs http://127.0.0.1:4180   # 14 écrans × 12 formats × 2 thèmes
node scripts/mesures-appli.mjs rust/appli/dist      # vitesse, mémoire, hors ligne
```

Les autres essais navigateur sont dans `rust/appli/outils/` (`essai-compte`, `essai-social`, `essai-profil`, `essai-creation`, `essai-finitions`). L’image de production se construit avec le `Dockerfile`.

Réglages du serveur (variables d’environnement) : voir [docs/deploiement.md](docs/deploiement.md). N’activer `CUISINE_COMMUNE_TRUST_PROXY=true` que derrière un proxy maîtrisé, inaccessible directement depuis Internet et qui **écrase** `X-Real-IP` : le serveur ignore `X-Forwarded-For`, contrôlable par le client.

## Fonctionnalités

- **Accueil : le fil**, comme un réseau photo. Rangée de stories (la vôtre, la communauté, un compte officiel par pays), publications des comptes suivis d’abord, puis des comptes pays (une recette illustrée chaque jour, recette complète dans la description). J’aime, commentaires, « Aimé par… », abonnements, notifications, signalement, blocage, tirer pour rafraîchir. Seuls les pays dont toutes les recettes ont leur image publient.
- **Création** : appareil photo en direct (caméra arrière, retournement, flash), photothèque, story 9:16 visible 24 heures avec recette liée, publication 4:5 permanente sur le profil. Une copie de la note personnelle n’est partagée qu’avec un consentement explicite.
- **Explorer** : recherche instantanée dans les 23 200 recettes (accents, ligatures et plusieurs mots compris), comptes et pays, filtres rapides et panneau de filtres, grille de 3 à 6 colonnes.
- **Fiche recette** : photo, allergènes sous le titre, Planifier (jour puis repas, deux touches), Courses (ajoute vraiment les ingrédients), Cuisiner (une étape à la fois, minuteur, écran allumé), portions, J’aime et commentaires, recherches TikTok, YouTube et Google Images.
- **Planning** : la semaine sur un écran, vue jour et vue mois, « Remplir ma semaine » en une touche (proposition en pointillé, rien n’est enregistré avant « Garder »), menu de chaque repas (autre idée, déplacer, portions, verrouiller, retirer), réglages mémorisés : cuisines, pays selon les jours, foyer, temps, régime, goûters, desserts, allergènes et ingrédients à éviter.
- **Courses** : par jour, semaine ou mois, rangées par rayons dans l’ordre d’un supermarché, produits identiques regroupés, ajout à la main, « À vérifier chez vous », « Dans le panier », partage de la liste.
- **Profil** : photo, nom d’utilisateur, bio, compteurs réels, grille des publications, enregistrements, abonnés et abonnements. Paramètres sur une page : thème sombre, clair ou automatique, compte, comptes bloqués, pages légales. Écran de modération pour l’administrateur.
- **Hors ligne** : tout le catalogue est téléchargé à l’installation ; recettes, planning et courses restent lisibles sans réseau. Les changements faits hors ligne partent au retour du réseau.
- **Comptes** : mode découverte sans compte, ou compte synchronisé entre appareils (Supabase Auth en production, PBKDF2-SHA-256 sinon), sessions en cookie sécurisé, protection Origin et CSRF.
- **Pages légales** : mentions, confidentialité, conditions d’utilisation et formulaire « Nous écrire ».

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
- `GET|POST /api/social/stories`, `DELETE /api/social/stories/:id`, `GET|HEAD /uploads/:fichier`, ainsi que publications, J’aime, commentaires, abonnements, profils, activité, signalements et modération sous `/api/social/…` et `/api/admin/…`.
- Routes ajoutées par la version Rust (`/api/v2/…`) : fil (comptes suivis d’abord), publications, stories, commentaires et activité avec photo d’auteur, profil (nom d’utilisateur, bio, photo), abonnés, recherche de comptes, blocage, formulaire de contact et messages reçus (administrateur).

Les routes historiques sont figées par une suite de contrat (`server/contrat/`), écrite contre la première version et que le serveur Rust passe à l’identique.

### Production : epic-01 et Supabase

Image de production : serveur Rust et nouvelle application (`Dockerfile`), contrôle de santé `cuisine-serveur --sante`. Depuis le 3 décembre 2026, le service tourne sur le serveur epic-01 (ancien hébergement : NAS, domaine `cuisine.delez.ovh`, désormais redirigé). La base est le PostgreSQL de Supabase : schéma `cuisine` appartenant au rôle `cuisine`, sans privilège global, non exposé par l’API REST de Supabase. Le conteneur rejoint le réseau `supabase_default` (hôte `db`) et publie seulement `10.0.0.4:30884`, joignable uniquement depuis edge-01 par WireGuard ; edge-01 termine le TLS de `cuisine.dowze.ch` et écrase `X-Real-IP`.

Le seul secret est l’URL PostgreSQL du rôle `cuisine`, montée en lecture seule sous `/run/secrets/database_url` (fichier `root:1000`, `0440`, généré sur le serveur et jamais versionné). Le volume `/srv/epicube/cuisine/data` contient uniquement les médias sociaux. Chaque livraison utilise un tag d’image immuable ; le précédent reste disponible pour un retour arrière.

Le schéma `cuisine` de Supabase et le volume `/data` doivent être sauvegardés ensemble. Vérifications minimales avant mise en ligne : `docker compose config --quiet`, lecture du secret par l’UID 1000, santé `/api/health`, présence des migrations 001–010 et absence de port PostgreSQL exposé.

## Structure

```text
rust/
  coeur/             cœur partagé : recherche, planning, courses, synchronisation, rayons
    donnees/         données de référence : catalogue (23 200 recettes), pays, images, rayons, corrections
    src/bin/         fabriquer-catalogue (fichiers servis à l’application), empreintes
  appli/             application web (Dioxus, WebAssembly), fichier hors ligne, essais navigateur
  serveur/           serveur axum + sqlx : API, sécurité, fichiers statiques, migrations embarquées
server/
  migrations/        migrations SQL (appliquées sous verrou au démarrage)
  contrat/           suite de contrat HTTP des routes historiques
public/
  recipe-images/     photos WebP et manifeste public des crédits
  recipe-illustrations/  illustrations WebP par pays et manifestes de provenance
  flags/             drapeaux SVG des 29 pays
scripts/             intégration des illustrations, liste des corrections, mesures
```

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

Les textes de recettes sont originaux. Les photographies proviennent de [Wikimedia Commons](https://commons.wikimedia.org/) et sont limitées aux licences CC0, domaine public, CC BY ou CC BY-SA. L’auteur, la licence et la page source sont affichés sur les fiches. `rust/coeur/donnees/images/photos.json` est l’index compact dédupliqué des photos ; `public/recipe-images/credits.json` conserve le manifeste complet, recette par recette, pour la provenance et la rétrocompatibilité.

Certaines variantes du catalogue sont des compositions éditoriales sans photographie publique exacte. Dans ce cas, Cuisine Commune réutilise une photo réelle et contrôlée de la même famille culinaire plutôt que d’afficher une image approximative ou hors sujet.

## Documentation

- [Architecture](docs/architecture.md)
- [Catalogue de recettes, corrections et ajout d’un pays](docs/catalogue-recettes.md)
- [Images, crédits et emplacements en attente](docs/images.md)
- [Déploiement](docs/deploiement.md)
- [Refonte en Rust](docs/rust.md)

## Licence

Le code et les textes originaux de ce dépôt sont publiés sous licence [MIT](LICENSE). Les photographies de recettes restent sous la licence de leurs auteurs (Wikimedia Commons, crédits dans `public/recipe-images/credits.json`) et les drapeaux sous la licence MIT de flag-icons (détails dans [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).
