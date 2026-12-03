# RAPPORT DEV — Cuisine Commune

Date : 18 septembre 2026
Périmètre : copie locale expurgée `baseline-20260918` uniquement
Rôle : Dev / Coordinateur
Décision : candidat Dev prêt à être soumis à validation humaine, sans déploiement

## 1. Résumé de livraison

La reprise conserve l’architecture PWA + API Node même origine + PostgreSQL 17 et les invariants de compatibilité des installations existantes. Les corrections portent sur la robustesse serveur, l’expérience de suppression de compte, les notes personnelles, le statut réel de synchronisation du profil, la navigation clavier de Social, la vérification des photos sous Windows et la fiabilité des parcours Chrome.

Le candidat source a été validé localement sur données synthétiques. Le smoke final utilise des clics Puppeteer réels : les options des menus attendent d’être visibles et interactives, puis sont cliquées physiquement ; la liste de courses est cochée via `clickCentered` sur le contrôle visible. Aucun `element.click()` injecté ne masque un contrôle inaccessible dans le passage final.

Aucune action n’a été faite sur le NAS, la production, les comptes utilisateurs, les données privées ou DevOps. Aucun remote Git n’est configuré.

## 2. Corrections intégrées

- Serveur : traitement d’uploads et nettoyage rendus plus sûrs sans nettoyage PostgreSQL synchrone à chaque requête ; tests de non-régression associés.
- Suppression de compte : confirmation par modale applicative, mot de passe redemandé et flux idempotent préservé.
- Notes personnelles : focus de confirmation corrigé ; séparation note privée / copie partagée conservée.
- Profil : remplacement du badge « Synchronisé » permanent par les états réels Local, Synchronisation…, Synchronisé, en attente, hors ligne et erreur, avec compteur d’outbox et région de statut accessible.
- Social : suppression d’un arrêt Tab passif ; parcours clavier et tests conservés.
- Photos/build : appels ImageMagick découpés en lots bornés et sorties CRLF prises en charge sous Windows.
- Smoke : attente explicite de la persistance PostgreSQL, attente des options réellement visibles, clic Puppeteer réel sur les options et clic centré réel sur la case de courses.
- Livraison : exclusions explicites `.env*`, `.audit-runtime/`, données serveur, secrets, artefacts de build et photos WebP inchangées.

## 3. Résultats de validation déjà exécutés

Les validations ci-dessous proviennent des sessions Dev de la même copie `baseline-20260918`; elles n’ont pas été rejouées pendant la finalisation de livraison.

| Validation | Résultat réel |
|---|---|
| Frontend Vitest | 31 fichiers, 183/183 tests réussis |
| TypeScript | `npx tsc -b --pretty false` réussi |
| PostgreSQL 17 isolé | 1/1 intégration réelle réussie sur données synthétiques |
| Build Vite/PWA | réussi ; 8 000 recettes, 1 456 sources et trois formats WebP vérifiés |
| Smoke Social Chrome | réussi |
| Responsive Chrome | réussi sur 10 résolutions, de 320×568 à 1920×1080 |
| Smoke général final | réussi en 18,2 s sur le candidat exact ; aucun clic JavaScript de contournement |
| Serveur Linux/POSIX supervisé | 28/28 réussis, 0 échec, 0 ignoré, Node 22.23.0 Alpine 3.23 + PostgreSQL 17.11 isolés Fedora |

Le smoke général couvre notamment le catalogue et ses photos, les notes personnelles, la persistance PostgreSQL, le planning de 56 créneaux, la suppression d’une ligne de desserts laissant 49 créneaux, la liste de courses et la persistance de sa coche, les favoris par pays, les menus accessibles, les liens TikTok/YouTube/Google Images, le manifeste/service worker PWA et l’absence d’erreur navigateur.

## 4. Rattachement de la preuve Linux au candidat livré

La preuve supervisée est conservée dans `PREUVE-LINUX-DEV.md` et son manifeste dans `linux-dev-interim-server-manifest.json`.

Les SHA-256 des 13 fichiers serveur de la livraison ont été recalculés le 18 septembre 2026 et correspondent tous exactement au manifeste : 13/13 correspondances. La preuve Linux 28/28 est donc rattachée aux sources serveur livrées, et non à la seule preuve historique 27/27.

Fichiers rattachés : six modules/tests serveur, quatre migrations SQL et les trois autres fichiers serveur listés dans le manifeste. Les empreintes de `server/app-server.mjs` (`f43eab4d…0766`) et `server/app-server.test.mjs` (`73c10bc1…3036`) correspondent notamment à la copie supervisée.

## 5. Sources, assets et confidentialité

- Source de reprise unique : `baseline-20260918`.
- Empreinte de l’archive de réception expurgée : `69296bebd0f80020f7f9f4e1964c27819dfc97307c52570ec3b61fac76cfbcdc`.
- Les 4 368 photos WebP inchangées (141 289 714 octets) ne sont ni versionnées ni incluses dans l’archive source.
- `ASSET-MANIFEST.sha256` conserve leur chemin, taille et SHA-256 individuel ; empreinte agrégée des lignes : `269c78d01e3e3df390cc193bc5aa3fdafcab26caac1ec1ddbf8a9b60f1fdcbb0`.
- Les crédits, drapeaux, icônes et assets applicatifs nécessaires restent inclus.
- Sont exclus : `.env*`, `.audit-runtime`, `node_modules`, `dist`, `server/data`, `data`, `secrets`, uploads/données privées et photos WebP inchangées.
- L’inventaire des noms indexés ne contient aucun chemin `.env`, runtime d’audit, secret, upload ou donnée privée. Une recherche bornée de motifs usuels de secrets est exigée avant l’archive ; les identifiants de tests restent synthétiques.

## 6. Instructions de build

Prérequis : Node.js 22+, PostgreSQL 17 ; ImageMagick 7 pour vérifier ou régénérer les photos.

```text
npm ci
npm test
TEST_DATABASE_URL=<base-isolée> npm run server:test
npm run build
DATABASE_URL_FILE=<fichier-secret-local> npm start
```

Le détail des variables, migrations, contraintes proxy, sauvegardes et commandes de développement figure dans `README.md`. Aucun secret ne doit être passé dans l’archive ou journalisé.

## 7. Réserves transparentes

- Sous Windows natif, la suite serveur locale a obtenu 26/28 : le mode POSIX attendu `0600` est observé `0666`, et la création d’un lien symbolique est refusée avec `EPERM`. Ces tests n’ont pas été supprimés ni affaiblis. Le candidat exact passe 28/28 sans skip sous Linux/POSIX, avec correspondance SHA-256 intégrale du serveur.
- `git diff --cached --check` signale deux lignes blanches finales déjà présentes dans `src/lib/catalogCountry.ts` et `src/lib/catalogCountry.test.ts`. Ce constat de formatage sur la baseline ne justifie pas une réécriture massive du catalogue et n’affecte pas les validations fonctionnelles.
- Le build signale un chunk principal volumineux, conséquence connue du catalogue embarqué de 8 000 recettes ; le build réussit.
- Les rate limits restent en mémoire et devront être externalisés avant un éventuel déploiement multi-réplique.
- La récupération de mot de passe par e-mail n’existe pas encore ; une story reste visible pendant sa durée de vie pour toute personne ayant accès au service.
- La validation QA indépendante, la décision humaine et toute opération Ops restent hors de cette livraison Dev. Cette soumission ne vaut ni approbation humaine ni autorisation de déployer.

## 8. Critères Dev

- `code_versionne` : sources, tests, migrations et documentation prêts dans le dépôt local, sans remote.
- `integration_assets` : assets applicatifs et crédits inclus ; photos inchangées exclues mais intégralement manifestées.
- `tests_dev` : frontend, TypeScript, PostgreSQL, build, Social, responsive, smoke général et serveur Linux/POSIX documentés ci-dessus.
- `instructions_build` : commandes et prérequis présents dans ce rapport et détaillés dans `README.md`.

## 9. Conclusion

Le candidat Dev est prêt à être figé, archivé et soumis au contrôle humain natif avec les réserves ci-dessus. Il ne doit pas être présenté comme déployé ni approuvé avant le reçu de soumission et la décision humaine ultérieure.
