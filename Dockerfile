FROM node:22.23.0-trixie-slim AS build

RUN apt-get update \
    && apt-get install -y --no-install-recommends imagemagick \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts ./
COPY public ./public
COPY scripts ./scripts
COPY src ./src
RUN npm run build

FROM node:22.23.0-alpine3.23 AS production-dependencies

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts \
    && npm cache clean --force

FROM node:22.23.0-alpine3.23

LABEL org.opencontainers.image.title="Cuisine Commune PWA" \
      org.opencontainers.image.description="PWA Cuisine Commune, API synchronisee et stockage PostgreSQL"

ENV NODE_ENV=production \
    CUISINE_COMMUNE_HOST=0.0.0.0 \
    CUISINE_COMMUNE_PORT=8787 \
    CUISINE_COMMUNE_DATA_DIR=/data

WORKDIR /app
COPY --chown=node:node package.json ./
COPY --chown=node:node --from=production-dependencies /app/node_modules ./node_modules
COPY --chown=node:node --from=build /app/dist ./dist
COPY --chown=node:node server/index.mjs server/app-server.mjs server/domain.mjs server/repository.mjs server/social-server.mjs server/supabase-auth.mjs ./server/
COPY --chown=node:node server/migrations ./server/migrations

USER node:node
EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8787/api/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "server/index.mjs"]
