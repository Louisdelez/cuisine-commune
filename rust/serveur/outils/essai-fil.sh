#!/bin/sh
# Tests du serveur Rust, dont celui du fil (`/api/v2/fil`, comptes suivis d'abord), sur un
# PostgreSQL 17 jetable (podman, effacé à la fin). Le mot de passe est tiré au hasard et jamais affiché.
#   rust/serveur/outils/essai-fil.sh
set -eu
REPO=$(cd "$(dirname "$0")/../../.." && pwd)
export RUSTUP_HOME="${RUSTUP_HOME:-$HOME/.local/share/cuisine-rust/rustup}"
export CARGO_HOME="${CARGO_HOME:-$HOME/.local/share/cuisine-rust/cargo}"
export PATH="$CARGO_HOME/bin:$PATH"
NOM="cuisine-essai-fil-$$"
PORT_PG=${PORT_PG:-55442}
nettoyer() { podman rm -f "$NOM" >/dev/null 2>&1 || true; }
trap nettoyer EXIT INT TERM
MDP=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')
podman run -d --rm --name "$NOM" -e POSTGRES_PASSWORD="$MDP" -e POSTGRES_DB=cuisine -p "127.0.0.1:$PORT_PG:5432" ${IMAGE_PG:-docker.io/library/postgres:17.11-bookworm} >/dev/null
for _ in $(seq 1 60); do podman exec "$NOM" pg_isready -U postgres -d cuisine >/dev/null 2>&1 && break; sleep 1; done
sleep 2
cd "$REPO/rust"
CUISINE_TEST_DATABASE_URL="postgres://postgres:$MDP@127.0.0.1:$PORT_PG/cuisine?sslmode=disable" \
  cargo test -q -p cuisine-serveur -j "${JOBS:-3}" -- --nocapture 2>&1 | grep -v "^$"
