#!/bin/sh
# Construit la nouvelle application dans dist/ (étapes 4 et 5 de la refonte).
#   PROFILE=dev ./build.sh  → construction rapide non optimisée
# Données : catalogue, pays et images de référence dans rust/coeur/donnees/ (figés depuis le
# retrait de l’ancienne application), corrections d’étapes relues dans rust/coeur/donnees/corrections-etapes/.
set -e
cd "$(dirname "$0")"
export RUSTUP_HOME="${RUSTUP_HOME:-$HOME/.local/share/cuisine-rust/rustup}"
export CARGO_HOME="${CARGO_HOME:-$HOME/.local/share/cuisine-rust/cargo}"
export PATH="$CARGO_HOME/bin:${BINARYEN:-$HOME/.local/share/cuisine-rust/binaryen}/bin:$PATH"
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$PWD/../target}"
PROFILE="${PROFILE:-wasm-release}"
OUT="${OUT:-$PWD/dist}"
case "$PROFILE" in dev) DIR=debug ;; *) DIR="$PROFILE" ;; esac
REPO="$PWD/../.."

cargo build --lib --target wasm32-unknown-unknown --profile "$PROFILE" -p cuisine-appli -j "${JOBS:-3}"
mkdir -p "$OUT"
find "$OUT" -mindepth 1 -maxdepth 1 -exec rm -rf {} +
wasm-bindgen --target web --no-typescript --out-dir "$OUT/pkg" "$CARGO_TARGET_DIR/wasm32-unknown-unknown/$DIR/cuisine_appli.wasm"
# wasm-opt (binaryen, installé dans ~/.local/share/cuisine-rust/binaryen) : gardé seulement s’il
# réduit vraiment le fichier une fois compressé (ce n’est pas toujours le cas).
if [ "$PROFILE" != dev ] && command -v wasm-opt >/dev/null 2>&1; then
  W="$OUT/pkg/cuisine_appli_bg.wasm"
  wasm-opt -Oz --converge --enable-bulk-memory --enable-nontrapping-float-to-int --enable-sign-ext --enable-mutable-globals --enable-reference-types --enable-multivalue -o "$OUT/pkg/opt.wasm" "$W"
  if [ "$(brotli -q 11 -c "$OUT/pkg/opt.wasm" | wc -c)" -lt "$(brotli -q 11 -c "$W" | wc -c)" ]; then mv "$OUT/pkg/opt.wasm" "$W"; else rm -f "$OUT/pkg/opt.wasm"; fi
fi
cp web/index.html web/boot.mjs web/sw.js web/style.css web/compte.css web/social.css web/profil.css web/creation.css web/manifest.webmanifest "$OUT/"
cp -R "$REPO/public/flags" "$OUT/flags"
cp "$REPO/public/pwa-192x192.png" "$REPO/public/pwa-512x512.png" "$REPO/public/favicon.svg" "$OUT/"
# Catalogue à la demande (index par pays, fiches, pays.json) depuis l’export identique.
cargo run --release -q -p cuisine-coeur --features outils --bin fabriquer-catalogue -j "${JOBS:-3}" -- "$PWD/../coeur/donnees" "$OUT/catalogue"
SUM=$(sha256sum "$OUT/pkg/cuisine_appli_bg.wasm" | cut -c1-10)
VERSION="$(date -u +%Y%m%d%H%M)-$SUM"
SHELL_LIST=$(cd "$OUT" && find . -type f ! -name sw.js ! -path './flags/*' ! -path './catalogue/*' | sed 's|^\.||' | sort | awk 'BEGIN{printf "[\"/\""} {printf ",\"%s\"", $0} END{printf ",\"/catalogue/pays.json\"]"}')
for f in index.html boot.mjs sw.js; do sed -i "s/__VERSION__/$VERSION/g" "$OUT/$f"; done
SHELL_LIST=$(echo "$SHELL_LIST" | sed "s|\"/pkg/cuisine_appli.js\"|\"/pkg/cuisine_appli.js?v=$VERSION\"|; s|\"/pkg/cuisine_appli_bg.wasm\"|\"/pkg/cuisine_appli_bg.wasm?v=$VERSION\"|; s|\"/boot.mjs\"|\"/boot.mjs?v=$VERSION\"|; s|\"/style.css\"|\"/style.css?v=$VERSION\"|; s|\"/compte.css\"|\"/compte.css?v=$VERSION\"|; s|\"/social.css\"|\"/social.css?v=$VERSION\"|; s|\"/profil.css\"|\"/profil.css?v=$VERSION\"|; s|\"/creation.css\"|\"/creation.css?v=$VERSION\"|")
sed -i "s|__SHELL__|$SHELL_LIST|" "$OUT/sw.js"
W="$OUT/pkg/cuisine_appli_bg.wasm"
echo "version $VERSION"
echo "wasm : $(wc -c < "$W") octets bruts, $(gzip -9 -c "$W" | wc -c) gzip, $(brotli -q 11 -c "$W" | wc -c) brotli"
echo "js   : $(cat "$OUT/pkg/cuisine_appli.js" "$OUT/boot.mjs" | wc -c) octets bruts, $(cat "$OUT/pkg/cuisine_appli.js" "$OUT/boot.mjs" | brotli -q 11 -c | wc -c) brotli"
