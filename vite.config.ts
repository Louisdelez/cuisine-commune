import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const webHost = env.CUISINE_COMMUNE_WEB_HOST || env.CUISINE_COMMUNE_HOST || env.MIATLAS_WEB_HOST || env.MIATLAS_HOST || '127.0.0.1'
  return {
  build: {
    rolldownOptions: {
      output: {
        // Catalogue découpé par pays : chaque fichier reste sous la limite de précache
        // du service worker (8 Mo) et l’application principale reste légère.
        advancedChunks: {
          groups: [
            { name: 'catalog-core', priority: 30, test: /[\\/]src[\\/]data[\\/](?:world-catalog|french-catalog|swiss-catalog|world[\\/]config|french[\\/]titles|swiss[\\/]titles)\.ts$/ },
            { name: 'catalog-historique', priority: 10, test: /[\\/]src[\\/]data[\\/](?:japanese|thai|chinese|korean|algerian|italian|indian|brazilian|russian|israeli|snack-dessert|recipes)[-.]/ },
            { name: 'catalog-french', priority: 40, test: /[\\/]src[\\/]data[\\/]french[\\/-]/ },
            { name: 'catalog-swiss', priority: 40, test: /[\\/]src[\\/]data[\\/]swiss[\\/-]/ },
            ...['de', 'gr', 'pt', 'se', 'no', 'be', 'es', 'ua', 'gb', 'ma', 'us', 'ca', 'au', 'vn', 'mx', 'bo', 'np'].map((code) => ({
              name: `catalog-${code}`,
              priority: 40,
              test: new RegExp(`[\\\\/]src[\\\\/]data[\\\\/]world[\\\\/]${code}[\\\\/]`),
            })),
          ],
        },
      },
    },
  },
  server: {
    host: webHost,
    proxy: {
      '/api': 'http://127.0.0.1:8787',
      '/uploads': 'http://127.0.0.1:8787'
    }
  },
  preview: {
    host: webHost,
    proxy: {
      '/api': 'http://127.0.0.1:8787',
      '/uploads': 'http://127.0.0.1:8787'
    }
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'brand/meshi-world-table-*.webp',
        'brand/meshi-app-icon-192-v2.png',
        'brand/meshi-app-icon-512-v2.png',
        'brand/meshi-app-icon-maskable-512-v2.png',
      ],
      manifest: {
        id: '/',
        name: 'Cuisine Commune — Cuisines du monde',
        short_name: 'Cuisine Commune',
        description: '23 200 recettes du quotidien de vingt-neuf pays, d’Asie, d’Europe, d’Afrique, des Amériques et d’Océanie, avec goûters, desserts et planning personnalisé.',
        theme_color: '#173d32',
        background_color: '#173d32',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        lang: 'fr',
        categories: ['food', 'lifestyle'],
        icons: [
          { src: '/brand/meshi-app-icon-192-v2.png', sizes: '192x192', type: 'image/png' },
          { src: '/brand/meshi-app-icon-512-v2.png', sizes: '512x512', type: 'image/png' },
          { src: '/brand/meshi-app-icon-maskable-512-v2.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api(?:\/|$)/, /^\/uploads(?:\/|$)/],
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: [
          'brand/meshi-emblem-v1.png',
          'brand/meshi-world-table-v1.png',
        ],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && /^\/recipe-illustrations\/jp\/(?:160|480|960)\/[^/]+\.webp$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'cuisine-japanese-illustrations-v1',
              expiration: {
                maxEntries: 2_400,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },
              cacheableResponse: { statuses: [200] }
            }
          },
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && /^\/recipe-illustrations\/cn\/(?:160|480|960)\/[^/]+\.webp$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'cuisine-chinese-illustrations-v1',
              expiration: {
                maxEntries: 2_400,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },
              cacheableResponse: { statuses: [200] }
            }
          },
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && /^\/recipe-illustrations\/(?:th|kr|dz)\/(?:160|480|960)\/[^/]+\.webp$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'cuisine-recipe-illustrations-v1',
              expiration: {
                maxEntries: 7_200,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },
              cacheableResponse: { statuses: [200] }
            }
          },
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && /^\/recipe-images\/(?:160|480|960)\/[^/]+\.webp$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'meshi-recipe-photos-v3',
              expiration: {
                maxEntries: 8_000,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },
              cacheableResponse: { statuses: [200] }
            }
          }
        ]
      }
    })
  ]
  }
})
