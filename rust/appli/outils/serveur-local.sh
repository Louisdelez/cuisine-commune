#!/bin/sh
# Nouvelle application + serveur Rust + PostgreSQL 17 jetable, sur la même origine, en local.
#   rust/appli/outils/serveur-local.sh [port]      (défaut 4180 ; Ctrl-C arrête tout et efface la base)
# Construire d’abord l’application : PROFILE=dev rust/appli/build.sh
# Comptes d’essai : uniquement sur cette base jetable, jamais en production.
set -eu
PORT=${1:-4180}
REPO=$(cd "$(dirname "$0")/../../.." && pwd)
export RUSTUP_HOME="${RUSTUP_HOME:-$HOME/.local/share/cuisine-rust/rustup}"
export CARGO_HOME="${CARGO_HOME:-$HOME/.local/share/cuisine-rust/cargo}"
export PATH="$CARGO_HOME/bin:$PATH"
TMP=$(mktemp -d)
NOM="cuisine-local-$PORT"
PORT_PG=$((PORT + 50000 - 4000))
nettoyer() {
  [ -n "${PID:-}" ] && kill "$PID" 2>/dev/null || true
  podman rm -f "$NOM" >/dev/null 2>&1 || true
  rm -rf "$TMP"
}
trap nettoyer EXIT INT TERM
MDP=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')
podman rm -f "$NOM" >/dev/null 2>&1 || true
podman run -d --rm --name "$NOM" -e POSTGRES_PASSWORD="$MDP" -e POSTGRES_DB=cuisine -p "127.0.0.1:$PORT_PG:5432" "${IMAGE_PG:-docker.io/library/postgres:17.11-bookworm}" >/dev/null
printf 'postgres://postgres:%s@127.0.0.1:%s/cuisine?sslmode=disable' "$MDP" "$PORT_PG" > "$TMP/url"
chmod 600 "$TMP/url"
for _ in $(seq 1 60); do podman exec "$NOM" pg_isready -U postgres -d cuisine >/dev/null 2>&1 && break; sleep 1; done
sleep 2
cd "$REPO/rust" && cargo build -q -p cuisine-serveur --release -j "${JOBS:-3}"
mkdir -p "$TMP/donnees"
echo "Nouvelle application : http://127.0.0.1:$PORT/ (administrateur d’essai : admin-local@example.test)"
DATABASE_URL_FILE="$TMP/url" CUISINE_COMMUNE_PORT="$PORT" CUISINE_COMMUNE_ALLOWED_ORIGINS="http://127.0.0.1:$PORT" \
  CUISINE_COMMUNE_ADMIN_EMAILS=admin-local@example.test CUISINE_COMMUNE_DIST_DIR="$REPO/rust/appli/dist" \
  CUISINE_COMMUNE_IMAGES_DIR="$REPO/public" CUISINE_COMMUNE_DATA_DIR="$TMP/donnees" \
  "$REPO/rust/target/release/cuisine-serveur" &
PID=$!
wait "$PID"
