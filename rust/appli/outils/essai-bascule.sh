#!/bin/sh
# Répétition de la bascule (étape 6) : application actuelle (dist/) ↔ nouvelle (rust/appli/dist/),
# même adresse, serveur Rust + PostgreSQL 17 jetable (effacé à la fin).
#   ESSAIS=10 rust/appli/outils/essai-bascule.sh      (PROFILS=invite,connecte,… pour en choisir)
# Prérequis : npm run build (dist/ actuel) et rust/appli/build.sh.
set -eu
PORT=${PORT:-4190}
REPO=$(cd "$(dirname "$0")/../../.." && pwd)
export RUSTUP_HOME="${RUSTUP_HOME:-$HOME/.local/share/cuisine-rust/rustup}"
export CARGO_HOME="${CARGO_HOME:-$HOME/.local/share/cuisine-rust/cargo}"
export PATH="$CARGO_HOME/bin:$PATH"
TMP=$(mktemp -d)
NOM="cuisine-bascule-$$"
PORT_PG=$((PORT + 50000 - 4000))
nettoyer() {
  [ -n "${PID:-}" ] && kill "$PID" 2>/dev/null || true
  podman rm -f "$NOM" >/dev/null 2>&1 || true
  rm -rf "$TMP"
}
trap nettoyer EXIT INT TERM
MDP=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')
podman run -d --rm --name "$NOM" -e POSTGRES_PASSWORD="$MDP" -e POSTGRES_DB=cuisine -p "127.0.0.1:$PORT_PG:5432" "${IMAGE_PG:-docker.io/library/postgres:17.11-bookworm}" >/dev/null
printf 'postgres://postgres:%s@127.0.0.1:%s/cuisine?sslmode=disable' "$MDP" "$PORT_PG" > "$TMP/url"
chmod 600 "$TMP/url"
for _ in $(seq 1 60); do podman exec "$NOM" pg_isready -U postgres -d cuisine >/dev/null 2>&1 && break; sleep 1; done
sleep 2
# SERVEUR=<binaire> pour utiliser un serveur déjà construit (sinon : celui du dépôt).
BIN=${SERVEUR:-}
if [ -z "$BIN" ]; then
  (cd "$REPO/rust" && cargo build -q -p cuisine-serveur --release -j "${JOBS:-3}")
  BIN="$REPO/rust/target/release/cuisine-serveur"
fi
mkdir -p "$TMP/servi" "$TMP/donnees"
rsync -a "$REPO/dist/" "$TMP/servi/"
DATABASE_URL_FILE="$TMP/url" CUISINE_COMMUNE_PORT="$PORT" CUISINE_COMMUNE_ALLOWED_ORIGINS="http://127.0.0.1:$PORT" \
  CUISINE_COMMUNE_DIST_DIR="$TMP/servi" CUISINE_COMMUNE_IMAGES_DIR="$REPO/public" CUISINE_COMMUNE_DATA_DIR="$TMP/donnees" \
  CUISINE_COMMUNE_AUTH_ADDRESS_RATE_LIMIT=100000 CUISINE_COMMUNE_AUTH_RATE_LIMIT=100000 \
  "$BIN" >"$TMP/serveur.log" 2>&1 &
PID=$!
for _ in $(seq 1 50); do curl -fs "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1 && break; sleep 0.2; done
cd "$REPO"
node scripts/essai-bascule.mjs "http://127.0.0.1:$PORT" "$TMP/servi" "$REPO/dist" "${NOUVELLE:-$REPO/rust/appli/dist}"
