# Cuisine Commune — image de production : serveur Rust (axum, sqlx) + application web Rust
# (Dioxus, WebAssembly) + images des recettes. Le catalogue vient des données de référence
# de rust/coeur/donnees (aucun Node ni JavaScript à la construction).

# 1. Application (WebAssembly) et serveur Rust.
FROM rust:1.100.1-slim-trixie AS rust
RUN apt-get update \
    && apt-get install -y --no-install-recommends brotli \
    && rm -rf /var/lib/apt/lists/* \
    && rustup target add wasm32-unknown-unknown \
    && cargo install wasm-bindgen-cli --version 0.2.130 --locked
WORKDIR /app
COPY server/migrations ./server/migrations
COPY public/flags ./public/flags
COPY public/pwa-192x192.png public/pwa-512x512.png public/favicon.svg ./public/
COPY rust ./rust
RUN cd rust \
    && OUT=/app/dist JOBS=4 ./appli/build.sh \
    && cargo build --release --locked -j 4 -p cuisine-serveur

# 2. Image finale : le binaire, l’application et les images, rien d’autre.
FROM debian:trixie-20261123-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /run/secrets /data \
    && chown 1000:1000 /data
LABEL org.opencontainers.image.title="Cuisine Commune" \
      org.opencontainers.image.description="Cuisine Commune : serveur Rust et application web Rust (refonte)"
ENV CUISINE_COMMUNE_HOST=0.0.0.0 \
    CUISINE_COMMUNE_PORT=8787 \
    CUISINE_COMMUNE_DATA_DIR=/data \
    CUISINE_COMMUNE_DIST_DIR=/app/dist \
    CUISINE_COMMUNE_IMAGES_DIR=/app/public
WORKDIR /app
COPY --from=rust /app/rust/target/release/cuisine-serveur /app/cuisine-serveur
COPY --from=rust /app/dist /app/dist
COPY public/recipe-images /app/public/recipe-images
COPY public/recipe-illustrations /app/public/recipe-illustrations
USER 1000:1000
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 CMD ["/app/cuisine-serveur", "--sante"]
CMD ["/app/cuisine-serveur"]
