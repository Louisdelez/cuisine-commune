#!/bin/sh
# Comptes en mode Supabase Auth : serveur Node et serveur Rust branchés sur le même GoTrue
# (supabase/gotrue v2.196.0, version de la production) et le même PostgreSQL 17, tous jetables.
# Joue le même parcours sur les deux et compare. Rien n’est conservé à la fin.
#   rust/serveur/outils/essai-supabase.sh
set -eu
REPO=$(cd "$(dirname "$0")/../../.." && pwd)
export RUSTUP_HOME="${RUSTUP_HOME:-$HOME/.local/share/cuisine-rust/rustup}"
export CARGO_HOME="${CARGO_HOME:-$HOME/.local/share/cuisine-rust/cargo}"
export PATH="$CARGO_HOME/bin:$PATH"
TMP=$(mktemp -d)
PG=cuisine-essai-sb-pg-$$; AUTH=cuisine-essai-sb-auth-$$
PORT_PG=55610; PORT_AUTH=59999; PORT_NODE=4301; PORT_RUST=4302
ORIGINE=https://cuisine.example.test
nettoyer() {
  for p in ${PIDS:-}; do kill "$p" 2>/dev/null || true; done
  podman rm -f "$AUTH" "$PG" >/dev/null 2>&1 || true
  rm -rf "$TMP"
}
trap nettoyer EXIT INT TERM
MDP=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')
JWT=$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')
podman run -d --rm --name "$PG" -e POSTGRES_PASSWORD="$MDP" -e POSTGRES_DB=cuisine -p "127.0.0.1:$PORT_PG:5432" docker.io/library/postgres:17.11-bookworm >/dev/null
for _ in $(seq 1 60); do podman exec "$PG" pg_isready -U postgres -d cuisine >/dev/null 2>&1 && break; sleep 1; done; sleep 2
# Rôles attendus par les migrations de GoTrue.
podman exec "$PG" psql -q -U postgres -d cuisine -c "CREATE ROLE supabase_auth_admin LOGIN SUPERUSER; CREATE ROLE authenticated NOLOGIN; CREATE ROLE anon NOLOGIN; CREATE ROLE service_role NOLOGIN; CREATE SCHEMA IF NOT EXISTS auth AUTHORIZATION supabase_auth_admin;" >/dev/null
podman exec "$PG" psql -q -U postgres -d cuisine -c "ALTER ROLE supabase_auth_admin PASSWORD '$MDP'" >/dev/null
podman run -d --rm --name "$AUTH" --network host \
  -e GOTRUE_API_HOST=127.0.0.1 -e PORT="$PORT_AUTH" -e API_EXTERNAL_URL="http://127.0.0.1:$PORT_AUTH" \
  -e GOTRUE_DB_DRIVER=postgres -e GOTRUE_DB_DATABASE_URL="postgres://supabase_auth_admin:$MDP@127.0.0.1:$PORT_PG/cuisine?search_path=auth&sslmode=disable" \
  -e GOTRUE_SITE_URL=http://127.0.0.1 -e GOTRUE_JWT_SECRET="$JWT" -e GOTRUE_JWT_EXP=3600 -e GOTRUE_JWT_AUD=authenticated \
  -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated -e GOTRUE_JWT_ADMIN_ROLES=service_role -e GOTRUE_DISABLE_SIGNUP=false \
  -e GOTRUE_EXTERNAL_EMAIL_ENABLED=true -e GOTRUE_MAILER_AUTOCONFIRM=true \
  docker.io/supabase/gotrue:v2.196.0 >/dev/null
for _ in $(seq 1 60); do curl -fs "http://127.0.0.1:$PORT_AUTH/health" >/dev/null 2>&1 && break; sleep 1; done
curl -fs "http://127.0.0.1:$PORT_AUTH/health" >/dev/null || { echo "GoTrue ne démarre pas :"; podman logs "$AUTH" 2>&1 | tail -20; exit 1; }
# Clé service_role (JWT HS256), jamais affichée.
node -e 'const c=require("crypto");const b=(o)=>Buffer.from(JSON.stringify(o)).toString("base64url");const h=b({alg:"HS256",typ:"JWT"}),p=b({role:"service_role",iss:"supabase",iat:Math.floor(Date.now()/1e3),exp:Math.floor(Date.now()/1e3)+86400});process.stdout.write(h+"."+p+"."+c.createHmac("sha256",process.argv[1]).update(h+"."+p).digest("base64url"))' "$JWT" > "$TMP/cle"
printf 'postgres://postgres:%s@127.0.0.1:%s/cuisine?sslmode=disable' "$MDP" "$PORT_PG" > "$TMP/url"
chmod 600 "$TMP/cle" "$TMP/url"
(cd "$REPO/rust" && cargo build -q -p cuisine-serveur --release -j "${JOBS:-3}")
BIN=${SERVEUR:-$REPO/rust/target/release/cuisine-serveur}
mkdir -p "$TMP/n" "$TMP/r" "$TMP/l"
commun() { env DATABASE_URL_FILE="$TMP/url" CUISINE_COMMUNE_ALLOWED_ORIGINS="$ORIGINE" CUISINE_COMMUNE_AUTH_RATE_LIMIT=100000 CUISINE_COMMUNE_AUTH_ADDRESS_RATE_LIMIT=100000 "$@"; }
attendre() { for _ in $(seq 1 100); do curl -fs "http://127.0.0.1:$1/api/health" >/dev/null 2>&1 && return 0; sleep 0.2; done; return 1; }
# Anciens comptes : créés AVANT Supabase (empreinte locale), pour vérifier leur reprise.
commun CUISINE_COMMUNE_PORT=4303 CUISINE_COMMUNE_DATA_DIR="$TMP/l" CUISINE_COMMUNE_DIST_DIR="$REPO/server/contrat/dist-essai" "$BIN" >"$TMP/l.log" 2>&1 & PIDS="$!"
attendre 4303
for qui in node rust; do
  curl -fs -o /dev/null -X POST "http://127.0.0.1:4303/api/auth/register" -H "Origin: $ORIGINE" -H 'Content-Type: application/json' \
    --data-raw "{\"name\":\"Ancien\",\"email\":\"ancien-$qui@example.test\",\"password\":\"Mot-de-passe-supabase-2026\",\"intent\":\"create\"}"
done
kill $PIDS; wait 2>/dev/null || true; PIDS=""
commun SUPABASE_AUTH_URL="http://127.0.0.1:$PORT_AUTH" SUPABASE_SERVICE_KEY_FILE="$TMP/cle" CUISINE_COMMUNE_PORT=$PORT_NODE CUISINE_COMMUNE_DATA_DIR="$TMP/n" node "$REPO/server/index.mjs" >"$TMP/n.log" 2>&1 & PIDS="$!"
commun SUPABASE_AUTH_URL="http://127.0.0.1:$PORT_AUTH" SUPABASE_SERVICE_KEY_FILE="$TMP/cle" CUISINE_COMMUNE_PORT=$PORT_RUST CUISINE_COMMUNE_DATA_DIR="$TMP/r" CUISINE_COMMUNE_DIST_DIR="$REPO/server/contrat/dist-essai" "$BIN" >"$TMP/r.log" 2>&1 & PIDS="$PIDS $!"
attendre $PORT_NODE || { echo "Node ne démarre pas"; tail -20 "$TMP/n.log"; exit 1; }
attendre $PORT_RUST || { echo "Rust ne démarre pas"; tail -20 "$TMP/r.log"; exit 1; }
ANCIENS=1 node "$REPO/rust/serveur/outils/essai-supabase.mjs" "http://127.0.0.1:$PORT_NODE" "http://127.0.0.1:$PORT_RUST" "$ORIGINE"
