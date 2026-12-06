# Suite « contrat » HTTP

Cette suite fige le comportement exact du serveur Node actuel (`server/app-server.mjs`), vu de
l'extérieur, en HTTP uniquement. Elle sert à l'étape 3 de la refonte : porter tous les points
d'entrée à l'identique dans le serveur Rust, puis rejouer **les mêmes tests** contre les deux serveurs.

Pour chaque réponse, elle vérifie : le code HTTP, le type de contenu, `Cache-Control`, la longueur,
les champs du JSON (noms exacts, valeurs déterministes ; identifiants, dates et jetons vérifiés
seulement par leur forme), le texte exact de `error` et de `code`, les en-têtes de sécurité
(CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`,
`Cross-Origin-Resource-Policy`, absence de HSTS en HTTP direct), les en-têtes CORS, les attributs du
cookie `__Host-cuisine_session` et `Retry-After` sur les réponses 429.

Aucune dépendance nouvelle : `node:test`, `node:assert` et `fetch`.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `contrat.test.mjs` | Suite principale (16 scénarios). |
| `limites.test.mjs` | Limites de débit et de concurrence (5 scénarios ordonnés, serveur neuf aux limites basses). |
| `outils.mjs` | Client HTTP, vérifications communes, images d'essai, démarrage du serveur Node en mémoire. |
| `dist-essai/` | Petit dossier statique d'essai (index.html, JS haché, CSS, manifeste, SVG, JSON, woff2, image de recette). |

## Lancer contre le serveur Node (rien à préparer)

```bash
node --test server/contrat/
```

Sans `CONTRAT_URL`, chaque fichier démarre lui-même le serveur Node en mémoire
(`createApplicationServer` + `MemoryRepository`, comme `fixture` dans `server/app-server.test.mjs`),
sur un port libre, avec `dist-essai/` comme dossier statique, `CONTRAT_ORIGIN` comme seule origine
autorisée et `CONTRAT_ADMIN_EMAIL` comme administrateur. Les limites sont alors toujours testées
(serveur dédié aux limites basses). Durée : une dizaine de secondes.

Cette suite n'est pas incluse dans `npm run server:test` (`server/*.test.mjs`) ni dans Vitest
(`server/**` exclu).

## Lancer contre un serveur quelconque (par exemple le serveur Rust)

```bash
CONTRAT_URL=http://127.0.0.1:8787 \
CONTRAT_ORIGIN=https://cuisine.example.test \
CONTRAT_ADMIN_EMAIL=contrat-admin@example.test \
CONTRAT_STATIQUES=1 \
node --test server/contrat/
```

| Variable | Rôle | Défaut |
| --- | --- | --- |
| `CONTRAT_URL` | Adresse de base d'un serveur déjà lancé. | (serveur Node en mémoire) |
| `CONTRAT_ORIGIN` | Origine autorisée par ce serveur (`CUISINE_COMMUNE_ALLOWED_ORIGINS`). | `https://cuisine.example.test` |
| `CONTRAT_ADMIN_EMAIL` | Adresse administrateur de ce serveur (`CUISINE_COMMUNE_ADMIN_EMAILS`). | `contrat-admin@example.test` |
| `CONTRAT_ADMIN_PASSWORD` | Mot de passe de ce compte s'il existe déjà. | celui de la suite |
| `CONTRAT_STATIQUES=1` | Le serveur sert `server/contrat/dist-essai` comme dossier statique : active le scénario statique détaillé. | désactivé en mode distant |
| `CONTRAT_LIMITES=1` | Active `limites.test.mjs` en mode distant (voir plus bas). | désactivé en mode distant |

Conditions côté serveur testé :

- joint en HTTP direct, **sans** proxy de confiance (`CUISINE_COMMUNE_TRUST_PROXY=false`) ;
- base vide ou partagée : chaque scénario crée ses propres comptes avec des adresses uniques
  (`contrat-<exécution>-<rôle>@example.test`) ; le compte administrateur est créé (ou, s'il existe,
  connecté) puis supprimé à la fin ;
- comptes locaux (pas de comptes Supabase) ;
- limites par défaut ou plus larges. Une exécution fait 41 requêtes d'authentification (42 si le
  compte administrateur existe déjà) : la limite par adresse par défaut (120 par heure) n'admet que
  deux exécutions par heure contre un même serveur. Au-delà, relancer le serveur ou augmenter
  `CUISINE_COMMUNE_AUTH_ADDRESS_RATE_LIMIT`.

### Limites de débit en mode distant

Lancer un serveur **neuf** avec ces variables, puis seulement le fichier des limites :

```bash
CUISINE_COMMUNE_AUTH_RATE_LIMIT=3 \
CUISINE_COMMUNE_AUTH_ADDRESS_RATE_LIMIT=12 \
CUISINE_COMMUNE_AUTH_GLOBAL_RATE_LIMIT=1000 \
CUISINE_COMMUNE_AUTH_CONCURRENCY=1 \
CUISINE_COMMUNE_MAX_SESSIONS_PER_USER=2 \
CUISINE_COMMUNE_PUBLISH_RATE_LIMIT=2 \
CUISINE_COMMUNE_STORY_READ_RATE_LIMIT=5 \
  <commande de démarrage du serveur>

CONTRAT_LIMITES=1 CONTRAT_URL=http://127.0.0.1:8787 CONTRAT_ORIGIN=https://cuisine.example.test \
  node --test server/contrat/limites.test.mjs
```

Les scénarios comptent les requêtes : ne pas lancer la suite principale contre ce serveur-là.

## Scénarios

### `contrat.test.mjs`

1. **Santé** — `GET /api/health` (corps exact, `service: miatlas-social`), `HEAD` et `POST` refusés (405, `Allow: GET, OPTIONS`).
2. **Origine, CORS, OPTIONS** — origine autorisée (en-têtes CORS exacts), origines refusées (403 « Origine non autorisée. », y compris `null`, barre finale, mauvais schéma), `X-Forwarded-*` ignorés, Origin obligatoire pour toute méthode non sûre (403 « Origine requise ou non autorisée. »), `OPTIONS` 204 vide sur tout chemin.
3. **404 et 405** — routes API inconnues (« Route API introuvable. ») et 32 couples méthode/chemin refusés avec leur en-tête `Allow` exact.
4. **Corps de requête** — 415 (type), 400 « Corps JSON invalide. », 400 « Le corps JSON doit être un objet. », 413 (16 Kio pour l'authentification, 2 Kio pour `deletion-status`).
5. **Inscription** — validations dans l'ordre du serveur (e-mail, motif `invalid_registration_intent`, nom, mot de passe), normalisation de l'e-mail et du nom, snapshot par défaut complet (29 pays), cookie exact, doublon 409 `email_exists`, motif `legacy-migration`.
6. **Connexion, session, déconnexion** — erreurs 400/401, connexion insensible à la casse, `GET /api/auth/session` (cookie absent, mal formé, inconnu), jeton CSRF (absent, d'une autre session, trop long), déconnexion 204 avec cookie effacé, l'autre session reste ouverte.
7. **Synchronisation** — `GET`/`PUT /api/sync` : CSRF, mutation invalide, snapshot invalide (pays, préférences, favoris, quantités, planning, date, note), normalisation (identité imposée, doublons, champs inconnus, `MIXED`, dates), mutation rejouée (`duplicate: true`), conflit 409 avec `user`, révisions successives.
8. **Migration historique** — `POST /api/sync/legacy-import` : `imported` vrai puis faux pour la même source, préférences historiques retenues seulement sur un compte vierge, fusion des listes.
9. **Suppression de compte** — `deletion-status`, `DELETE /api/account` (CSRF, `deletionId`, mot de passe `invalid_password`), effets (session, connexion, photos, profil), tombstone 410 `legacy_account_deleted` puis recréation explicite.
10. **Stories** — toutes les erreurs de photo (absente, format, encodage, contenu, ratio, taille 413), de légende, de recette et de note partagée (consentement), création PNG/JPEG/WebP, liste (ordre), photo servie (octets, type, `CORP: cross-origin`, `HEAD`), suppression par l'auteur et refus pour un autre.
11. **Publications** — erreurs (ratio 4:5, légende, recette), création, pagination `limit`/`before`/`author` (bornes, valeurs illisibles), fil global, suppression.
12. **Interactions** — engagement (cibles invalides, plus de 60, dédoublonnage), J'aime (pose, idempotence, retrait, `likedBy`), commentaires (validations, liste, `before`, suppression par l'auteur du commentaire ou de la publication), abonnements (soi-même refusé, comptes pays), profils, activité, nettoyage à la suppression d'une publication.
13. **Signalements et administration** — `POST`/`GET /api/social/reports`, `GET /api/admin/status`, `GET`/`POST /api/admin/reports` (aperçus, motifs, décisions `garder`/`retirer`, CSRF vérifié avant le rôle, retrait effectif des photos et commentaires).
14. **/uploads** — noms refusés et photos inconnues (404 « Photo introuvable. »), méthodes refusées.
15. **Statique, refus génériques** — extension absente, `Accept` sans `text/html`, sortie du dossier, encodage invalide, octet nul.
16. **Statique, dossier d'essai** (`dist-essai/`) — `index.html`, repli d'une adresse d'écran avec `Accept: text/html`, types de contenu, `Cache-Control` (`no-cache` ou `immutable`), `HEAD`.

### `limites.test.mjs`

1. Sessions plafonnées par compte (la plus ancienne révoquée), puis limite par compte (429, `Retry-After`).
2. Limite de publication commune aux stories et publications, comptée avant la validation du corps.
3. Limite de consultation commune (stories, publications, engagement, commentaires, profils) et ses deux messages.
4. Une seule dérivation de mot de passe à la fois : 429 `auth_busy`, `Retry-After: 1`.
5. Limite par adresse : comptée même pour une demande invalide, mais pas pour un corps illisible ; routes sans limite toujours ouvertes.

## Non couvert

- Comptes Supabase (`SUPABASE_AUTH_URL`), mode proxy de confiance (`X-Real-IP`, HSTS), dossier d'images séparé (`CUISINE_COMMUNE_IMAGES_DIR`), import de l'ancien `social-state.json` au démarrage : configurations différentes du serveur.
- Expiration réelle des stories (24 h) et des sessions (30 jours) : durées non réglables par variable d'environnement.
- Base indisponible (503), stockage plein (507), plafonds de stories, publications, commentaires, abonnements, limite d'interactions (1 200 par heure), limite commune de connexion : non réglables ou trop longs à atteindre.
- Liens symboliques et « Application non construite. » : demandent un dossier statique particulier.
