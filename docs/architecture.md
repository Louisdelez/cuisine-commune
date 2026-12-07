# Architecture

Cuisine Commune est une **application web installable** (PWA) servie avec son API sur une seule origine HTTPS. Tout est écrit en Rust.

```text
Navigateur                                   Serveur (rust/serveur, axum + sqlx)
├─ rust/appli   application Dioxus           ├─ API /api (routes historiques) et /api/v2
│               compilée en WebAssembly      ├─ fichiers de l’application et images des recettes
├─ web/sw.js    fichier hors ligne           ├─ /uploads : photos des stories, publications, profils
└─ catalogue    chargé à la demande          └─ PostgreSQL (schéma « cuisine ») + Supabase Auth
        ▲
rust/coeur : recherche, planning, courses, synchronisation, rayons (partagé)
```

## Catalogue

Les 23 200 recettes sont des **données de référence** (`rust/coeur/donnees/catalogue/<PAYS>.json`). `fabriquer-catalogue` en tire, à chaque construction, des fichiers servis à l’application : un index léger par pays (listes, filtres, recherche instantanée), les champs du planning et des courses, et les fiches complètes. Chaque fichier porte son empreinte dans son adresse (`?v=`), ce qui permet de le garder hors ligne sans jamais servir une version périmée. Voir [catalogue-recettes.md](catalogue-recettes.md).

## Comptes et synchronisation

- PostgreSQL est la source de vérité des comptes, sessions, données synchronisées, mutations idempotentes, contenus sociaux et consentements. En production, les comptes passent par **Supabase Auth** ; les anciens comptes locaux y sont reliés à leur connexion suivante.
- Sessions opaques en cookie `__Host-cuisine_session` (`HttpOnly`, `Secure`, `SameSite=Strict`), Origin exact et jeton CSRF.
- Le navigateur garde l’instantané du serveur et un **journal de changements par ressource** (favori, créneau du planning, note…). Sur conflit, les changements sont rejoués sur la version du serveur. Un changement refusé est mis de côté et signalé ; un vieux changement n’écrase pas une valeur modifiée depuis sur un autre appareil.

## Social

Stories verticales 9:16 visibles 24 heures, publications 4:5 permanentes sur le profil. Les photos sont validées par le serveur (signature, dimensions, 2 Mo au plus) et vivent sous `/data/uploads`.

## Hors ligne

À son installation, le fichier hors ligne télécharge l’application et **tout le catalogue** ; la nouvelle version ne prend la main qu’ensuite. Les images des recettes sont gardées à la demande dans des caches dont les noms n’ont pas changé depuis la première version.

## Compatibilité

Des identifiants techniques historiques (`meshi.*`, `miatlas.*`, cache `meshi-recipe-photos-v3`, cookie `__Host-cuisine_session`, champ de santé `service: 'miatlas-social'`) sont gardés volontairement : les installations existantes en dépendent. Ne pas les renommer sans migration testée.
