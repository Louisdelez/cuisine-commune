#!/bin/sh
# Rejoue la suite de contrat HTTP (server/contrat/) contre le serveur Rust, sur un PostgreSQL 17
# jetable (podman, effacé à la fin). Le mot de passe est tiré au hasard et jamais affiché.
#   rust/serveur/outils/essai-contrat.sh
set -eu
REPO=$(cd "$(dirname "$0")/../../.." && pwd)
export RUSTUP_HOME="${RUSTUP_HOME:-$HOME/.local/share/cuisine-rust/rustup}"
export CARGO_HOME="${CARGO_HOME:-$HOME/.local/share/cuisine-rust/cargo}"
export PATH="$CARGO_HOME/bin:$PATH"
TMP=$(mktemp -d)
NOM="cuisine-essai-contrat-$$"
PORT_PG=${PORT_PG:-55432}
nettoyer() {
  [ -n "${PID1:-}" ] && kill "$PID1" 2>/dev/null || true
  [ -n "${PID2:-}" ] && kill "$PID2" 2>/dev/null || true
  podman rm -f "$NOM" >/dev/null 2>&1 || true
  rm -rf "$TMP"
}
trap nettoyer EXIT INT TERM
MDP=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')
podman run -d --rm --name "$NOM" -e POSTGRES_PASSWORD="$MDP" -e POSTGRES_DB=cuisine -p "127.0.0.1:$PORT_PG:5432" ${IMAGE_PG:-docker.io/library/postgres:17.11-bookworm} >/dev/null
printf 'postgres://postgres:%s@127.0.0.1:%s/cuisine?sslmode=disable' "$MDP" "$PORT_PG" > "$TMP/url"
chmod 600 "$TMP/url"
for _ in $(seq 1 60); do podman exec "$NOM" pg_isready -U postgres -d cuisine >/dev/null 2>&1 && break; sleep 1; done
sleep 2
cd "$REPO/rust" && cargo build -q -p cuisine-serveur --release -j "${JOBS:-3}"
BIN="$REPO/rust/target/release/cuisine-serveur"
ORIGINE=https://cuisine.example.test
mkdir -p "$TMP/donnees1" "$TMP/donnees2"
DATABASE_URL_FILE="$TMP/url" CUISINE_COMMUNE_PORT=18787 CUISINE_COMMUNE_ALLOWED_ORIGINS=$ORIGINE \
  CUISINE_COMMUNE_ADMIN_EMAILS=contrat-admin@example.test CUISINE_COMMUNE_DIST_DIR="$REPO/server/contrat/dist-essai" \
  CUISINE_COMMUNE_DATA_DIR="$TMP/donnees1" "$BIN" >"$TMP/serveur1.log" 2>&1 &
PID1=$!
for _ in $(seq 1 50); do curl -fs http://127.0.0.1:18787/api/health >/dev/null 2>&1 && break; sleep 0.2; done
cd "$REPO"
CONTRAT_URL=http://127.0.0.1:18787 CONTRAT_ORIGIN=$ORIGINE CONTRAT_ADMIN_EMAIL=contrat-admin@example.test CONTRAT_STATIQUES=1 \
  node --test server/contrat/contrat.test.mjs > "$TMP/contrat.log" 2>&1 || grep -B2 -A25 "not ok\|✖" "$TMP/contrat.log" | head -80
tail -9 "$TMP/contrat.log"
kill "$PID1"; PID1=
# Limites : serveur neuf aux limites basses (valeurs du README de la suite).
export CUISINE_COMMUNE_AUTH_RATE_LIMIT=3 CUISINE_COMMUNE_AUTH_ADDRESS_RATE_LIMIT=12 CUISINE_COMMUNE_AUTH_GLOBAL_RATE_LIMIT=1000 \
  CUISINE_COMMUNE_AUTH_CONCURRENCY=1 CUISINE_COMMUNE_MAX_SESSIONS_PER_USER=2 CUISINE_COMMUNE_PUBLISH_RATE_LIMIT=2 CUISINE_COMMUNE_STORY_READ_RATE_LIMIT=5
DATABASE_URL_FILE="$TMP/url" CUISINE_COMMUNE_PORT=18789 CUISINE_COMMUNE_ALLOWED_ORIGINS=$ORIGINE \
  CUISINE_COMMUNE_DIST_DIR="$REPO/server/contrat/dist-essai" CUISINE_COMMUNE_DATA_DIR="$TMP/donnees2" "$BIN" >"$TMP/serveur2.log" 2>&1 &
PID2=$!
for _ in $(seq 1 50); do curl -fs http://127.0.0.1:18789/api/health >/dev/null 2>&1 && break; sleep 0.2; done
CONTRAT_LIMITES=1 CONTRAT_URL=http://127.0.0.1:18789 CONTRAT_ORIGIN=$ORIGINE node --test server/contrat/limites.test.mjs > "$TMP/limites.log" 2>&1 || grep -B2 -A25 "not ok\|✖" "$TMP/limites.log" | head -80
tail -9 "$TMP/limites.log"
