# Déploiement

## Construire et vérifier

```bash
npm ci
npm test
npm run server:test
npm run build        # contrôle aussi photos et illustrations avant le build
```

`npm start` sert ensuite l’application, l’API et les médias sociaux sur `http://127.0.0.1:8787`.

## Production actuelle

Depuis le 3 décembre 2026 : serveur epic-01, base PostgreSQL de Supabase (schéma `cuisine`), domaine `https://cuisine.dowze.ch`. Détails dans le README (section « Production : epic-01 et Supabase »).

## Conteneur

Le `Dockerfile` produit l’image de la refonte : export du catalogue (Node), construction de l’application WebAssembly et du serveur Rust, puis une image Debian minimale qui ne contient que le binaire `cuisine-serveur`, l’application et les images des recettes (contrôle de santé : `cuisine-serveur --sante`). `Dockerfile.node` produit l’ancienne image Node non-root ; `compose.yaml` montre une configuration durcie : système de fichiers en lecture seule, `cap_drop: ALL`, `no-new-privileges`, aucun port publié sur l’hôte (accès par reverse proxy), limites mémoire et processus, healthcheck sur `/api/health`.

Utiliser un **tag d’image immuable** par livraison et conserver le précédent pour un retour arrière.

## Variables d’environnement

| Variable | Rôle |
|---|---|
| `DATABASE_URL_FILE` | Fichier contenant l’URL PostgreSQL (secret monté, jamais une variable en clair). |
| `CUISINE_COMMUNE_HOST`, `CUISINE_COMMUNE_PORT` | Adresse et port d’écoute (8787 par défaut). |
| `CUISINE_COMMUNE_DATA_DIR` | Stockage des médias sociaux (`/data`). |
| `CUISINE_COMMUNE_ALLOWED_ORIGINS` | Origine HTTPS publique autorisée. |
| `CUISINE_COMMUNE_TRUST_PROXY` | `true` uniquement derrière un proxy maîtrisé qui écrase `X-Real-IP`. |
| `CUISINE_COMMUNE_*_RATE_LIMIT`, `CUISINE_COMMUNE_AUTH_CONCURRENCY`, `CUISINE_COMMUNE_MAX_SESSIONS_PER_USER` | Quotas et protections contre les abus. |
| `CUISINE_COMMUNE_ADMIN_EMAILS` | Comptes administrateurs (signalements, messages « Nous écrire »). |
| `SUPABASE_AUTH_URL`, `SUPABASE_SERVICE_KEY_FILE` | Comptes Supabase Auth (adresse interne de GoTrue, fichier de la clé `service_role`). |
| `CUISINE_COMMUNE_DIST_DIR`, `CUISINE_COMMUNE_IMAGES_DIR` | Serveur Rust : dossier de l’application et dossier des images des recettes. |
| `CUISINE_COMMUNE_POST_DISK_LIMIT_MB` | Serveur Rust : place totale des photos de publications (4 096 Mo par défaut). |

## Sauvegardes

Sauvegarder **ensemble** le dump PostgreSQL (schéma `cuisine`) et le volume `/data` : une restauration partielle peut laisser des stories orphelines.

## Avant chaque mise en ligne

`docker compose config --quiet`, lecture du secret par l’utilisateur du conteneur, santé `/api/health`, migrations appliquées (001 à 010), aucun port PostgreSQL exposé, puis contrôle navigateur sur mobile, tablette et ordinateur.
