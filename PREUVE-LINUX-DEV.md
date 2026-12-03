# Serveur Dev intermédiaire — validation de supervision

28/28 tests réussis, zéro skip sous Node 22.23.0 Alpine 3.23 + PostgreSQL 17.11 isolés Fedora. Baseline serveur NAS avec les deux fichiers app-server.mjs et app-server.test.mjs exportés pour revue. Le manifeste SHA-256 complet associé est `linux-dev-interim-server-manifest.json`.

Cette preuve ne vaut pour la livraison que si tous les fichiers serveur livrés correspondent au manifeste. Le 18 septembre 2026, la comparaison locale des 13 fichiers serveur de `baseline-20260918` a confirmé 13/13 empreintes identiques. Aucun test QA natif ni aucune production ne sont affirmés. Preuve attribuée au superviseur.
