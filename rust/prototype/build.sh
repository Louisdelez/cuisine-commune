#!/bin/sh
# Construit le prototype Rust dans dist/ (étape 2 de la refonte).
#   PROFILE=dev ./build.sh  → construction rapide non optimisée
# Outils : Rust isolé dans ~/.local/share/cuisine-rust (cible wasm32-unknown-unknown) et
# wasm-bindgen-cli 0.2.130. Aucun outil JavaScript.
set -e
cd "$(dirname "$0")"
export RUSTUP_HOME="${RUSTUP_HOME:-$HOME/.local/share/cuisine-rust/rustup}"
export CARGO_HOME="${CARGO_HOME:-$HOME/.local/share/cuisine-rust/cargo}"
export PATH="$CARGO_HOME/bin:${BINARYEN:-$HOME/.local/share/cuisine-rust/binaryen}/bin:$PATH"
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$PWD/../target}"
PROFILE="${PROFILE:-wasm-release}"
OUT="$PWD/dist"
case "$PROFILE" in dev) DIR=debug ;; *) DIR="$PROFILE" ;; esac
REPO="$PWD/../.."

cargo build --lib --target wasm32-unknown-unknown --profile "$PROFILE" -p cuisine-prototype -j "${JOBS:-3}"
mkdir -p "$OUT"
find "$OUT" -mindepth 1 -maxdepth 1 -exec rm -rf {} +
wasm-bindgen --target web --no-typescript --out-dir "$OUT/pkg" "$CARGO_TARGET_DIR/wasm32-unknown-unknown/$DIR/cuisine_prototype.wasm"
if [ "$PROFILE" != dev ] && command -v wasm-opt >/dev/null 2>&1; then
  wasm-opt -Oz --enable-bulk-memory --enable-nontrapping-float-to-int --enable-sign-ext --enable-mutable-globals --enable-reference-types -o "$OUT/pkg/opt.wasm" "$OUT/pkg/cuisine_prototype_bg.wasm"
  mv "$OUT/pkg/opt.wasm" "$OUT/pkg/cuisine_prototype_bg.wasm"
fi
cp web/index.html web/boot.mjs web/sw.js web/style.css web/manifest.webmanifest "$OUT/"
cp -R "$REPO/public/flags" "$OUT/flags"
cp "$REPO/public/pwa-192x192.png" "$REPO/public/pwa-512x512.png" "$REPO/public/favicon.svg" "$OUT/"
# Index du catalogue exporté depuis l’application actuelle (node scripts/export-catalog-index.mjs).
cp public/catalogue.json "$OUT/catalogue.json"
SUM=$(sha256sum "$OUT/pkg/cuisine_prototype_bg.wasm" | cut -c1-10)
VERSION="$(date -u +%Y%m%d%H%M)-$SUM"
SHELL_LIST=$(cd "$OUT" && find . -type f ! -name sw.js ! -path './flags/*' | sed 's|^\.||' | sort | awk 'BEGIN{printf "[\"/\""} {printf ",\"%s\"", $0} END{printf "]"}')
for f in index.html boot.mjs sw.js; do sed -i "s/__VERSION__/$VERSION/g" "$OUT/$f"; done
# Les fichiers précachés sont appelés avec ?v= : la coquille les met en cache sous ce nom exact.
SHELL_LIST=$(echo "$SHELL_LIST" | sed "s|\"/pkg/cuisine_prototype.js\"|\"/pkg/cuisine_prototype.js?v=$VERSION\"|; s|\"/pkg/cuisine_prototype_bg.wasm\"|\"/pkg/cuisine_prototype_bg.wasm?v=$VERSION\"|; s|\"/boot.mjs\"|\"/boot.mjs?v=$VERSION\"|; s|\"/style.css\"|\"/style.css?v=$VERSION\"|")
sed -i "s|__SHELL__|$SHELL_LIST|" "$OUT/sw.js"
W="$OUT/pkg/cuisine_prototype_bg.wasm"
echo "version $VERSION"
echo "wasm : $(wc -c < "$W") octets bruts, $(gzip -9 -c "$W" | wc -c) gzip, $(brotli -q 11 -c "$W" | wc -c) brotli"
echo "js   : $(cat "$OUT/pkg/cuisine_prototype.js" "$OUT/boot.mjs" | wc -c) octets bruts, $(cat "$OUT/pkg/cuisine_prototype.js" "$OUT/boot.mjs" | brotli -q 11 -c | wc -c) brotli"
