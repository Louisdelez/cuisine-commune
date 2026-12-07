# Architecture

Cuisine Commune est une **PWA mobile-first** servie avec son API sur une seule origine HTTPS. Depuis décembre 2026, l’application et le serveur sont écrits en Rust (Dioxus + WebAssembly, axum + sqlx) : voir [rust.md](rust.md). Ce qui suit décrit aussi l’ancienne application (React + TypeScript + Vite, API Node.js), qui reste dans le dépôt pour fabriquer le catalogue et servir de référence.

```text
Navigateur (PWA)                         Serveur Node (server/)
├─ src/views      écrans                 ├─ app-server.mjs   API /api, /uploads, fichiers statiques
├─ src/components composants             ├─ domain.mjs       validation, mots de passe, identifiants
├─ src/lib        planning, courses,     ├─ repository.mjs   accès PostgreSQL (schéma « cuisine »)
│                 comptes, synchro       ├─ migrations/      SQL appliqué sous verrou au démarrage
├─ src/data       catalogue de recettes  └─ index.mjs        configuration et lancement
└─ service worker cache hors ligne
```

## Données des recettes

Le catalogue est **entièrement embarqué** dans le bundle : il est généré de façon déterministe à partir des fichiers `src/data/*-recipes.ts` (voir [catalogue-recettes.md](catalogue-recettes.md)). Aucune base de données n’est nécessaire pour consulter les recettes, ce qui permet un fonctionnement complet hors ligne.

## Comptes et synchronisation

- PostgreSQL est la source de vérité des comptes, sessions, snapshots synchronisés, mutations idempotentes, stories et consentements.
- Mots de passe : PBKDF2-SHA-256 à 600 000 itérations ; sessions opaques en cookie `HttpOnly`, `Secure`, `SameSite=Strict` ; vérification d’Origin et jeton CSRF.
- Le navigateur garde un snapshot serveur et un **journal de mutations granulaires** ; en cas de conflit `409`, il rebase ses mutations sur la dernière révision au lieu d’écraser le profil.

## Social

Stories verticales 9:16 visibles 24 heures. Les médias vivent sous `/data/uploads`, validés côté serveur (signature, dimensions, 2 Mo maximum) et rendus inaccessibles dès l’expiration.

## Hors ligne

Le service worker (vite-plugin-pwa / Workbox) précache l’application, les drapeaux et les emplacements d’image, puis met en cache **à la demande** les photos et illustrations consultées.

## Compatibilité

Certains identifiants techniques historiques (`meshi.*`, `miatlas.*`, cache `meshi-recipe-photos-v3`, variables `MESHI_*`/`MIATLAS_*`) sont conservés volontairement pour ne perdre aucune donnée des installations existantes. Ne pas les renommer sans migration.
