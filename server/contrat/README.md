# Contrat HTTP du serveur Cuisine Commune

Cette suite fige le comportement exact du serveur, route par route : codes, en-têtes, cookies, corps JSON, erreurs et limites de débit. Elle a été écrite contre l’ancien serveur Node (retiré le 7 décembre 2026) pour garantir que le serveur Rust (`rust/serveur`) répond à l’identique ; elle reste la référence de toutes les routes historiques. Les bizarreries de l’ancien serveur y sont figées volontairement (par exemple `following: 0`, `404` sur `POST /api/sync`, certains en-têtes `Allow`).

| Fichier | Contenu |
|---|---|
| `contrat.test.mjs` | 17 scénarios : santé, CORS et sécurité, routes inconnues, corps, inscription, connexion, synchronisation (dont un appareil pas encore à jour), migration historique, suppression de compte, stories, publications, interactions, signalements et administration, `/uploads`, fichiers statiques. |
| `limites.test.mjs` | 5 scénarios de limites de débit, sur un serveur neuf aux limites basses. |
| `outils.mjs` | Client HTTP, vérifications communes, images d’essai. |
| `dist-essai/` | Petit dossier de fichiers statiques d’essai. |

## Lancer

Le plus simple : `rust/serveur/outils/essai-contrat.sh` (PostgreSQL 17 jetable, serveur Rust, les deux fichiers).

À la main, contre un serveur déjà lancé (origine autorisée `https://cuisine.example.test`, administrateur `contrat-admin@example.test`, dossier statique `server/contrat/dist-essai`) :

```bash
CONTRAT_URL=http://127.0.0.1:8787 CONTRAT_ORIGIN=https://cuisine.example.test \
  CONTRAT_ADMIN_EMAIL=contrat-admin@example.test CONTRAT_STATIQUES=1 node --test server/contrat/contrat.test.mjs
```

Limites : serveur **neuf** lancé avec `CUISINE_COMMUNE_AUTH_RATE_LIMIT=3`, `CUISINE_COMMUNE_AUTH_ADDRESS_RATE_LIMIT=12`, `CUISINE_COMMUNE_AUTH_GLOBAL_RATE_LIMIT=1000`, `CUISINE_COMMUNE_AUTH_CONCURRENCY=1`, `CUISINE_COMMUNE_MAX_SESSIONS_PER_USER=2`, `CUISINE_COMMUNE_PUBLISH_RATE_LIMIT=2`, `CUISINE_COMMUNE_STORY_READ_RATE_LIMIT=5`, puis :

```bash
CONTRAT_LIMITES=1 CONTRAT_URL=http://127.0.0.1:8787 CONTRAT_ORIGIN=https://cuisine.example.test \
  node --test server/contrat/limites.test.mjs
```

Une exécution fait une quarantaine de requêtes d’authentification : contre un serveur aux limites par défaut (120 par heure et par adresse), deux exécutions par heure passent.
