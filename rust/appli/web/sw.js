// Fichier hors ligne de la nouvelle application Cuisine Commune, écrit à la main (remplace celui de Workbox).
// Invariants (AGENTS.md) : même adresse /sw.js, caches d’images gardés sous leurs noms,
// aucune réponse /api ni /uploads en cache, seul le précache Workbox est supprimé.
const VERSION = '__VERSION__'
const COQUILLE = `cuisine-coquille-${VERSION}`
const FICHIERS = __SHELL__
const IMAGES = [
  [/^\/recipe-illustrations\/jp\/(?:160|480|960)\/[^/]+\.webp$/, 'cuisine-japanese-illustrations-v1'],
  [/^\/recipe-illustrations\/cn\/(?:160|480|960)\/[^/]+\.webp$/, 'cuisine-chinese-illustrations-v1'],
  // Tous les autres pays (Thaïlande, Corée, Algérie, puis chaque pays qui reçoit ses illustrations).
  [/^\/recipe-illustrations\/(?!jp\/|cn\/)[a-z]{2}\/(?:160|480|960)\/[^/]+\.webp$/, 'cuisine-recipe-illustrations-v1'],
  [/^\/recipe-images\/(?:160|480|960)\/[^/]+\.webp$/, 'meshi-recipe-photos-v3'],
]
// Catalogue : chaque fichier porte son empreinte (?v=) ; on garde la dernière version de chacun.
const CATALOGUE = 'cuisine-catalogue-v1'

// Tout le catalogue (index, planning, fiches) est téléchargé AVANT que la nouvelle version prenne
// la main : planning, courses et recettes restent lisibles sans réseau dès la bascule. Si le
// téléchargement échoue (hors ligne), l’installation échoue et l’ancienne version reste en place.
async function precacherCatalogue() {
  const cache = await caches.open(CATALOGUE)
  const reponse = await fetch('/catalogue/pays.json', { cache: 'no-store' })
  if (!reponse.ok) throw new Error('catalogue indisponible')
  const pays = await reponse.clone().json()
  const voulues = new Set()
  for (const [fichier, empreinte] of Object.entries(pays.fichiers ?? {})) {
    const adresse = `/catalogue/${fichier}?v=${empreinte}`
    voulues.add(adresse)
    if (await cache.match(adresse)) continue
    const r = await fetch(adresse)
    if (!r.ok) throw new Error(`catalogue : ${fichier}`)
    await cache.put(adresse, r)
  }
  await cache.put('/catalogue/pays.json', reponse)
  return voulues
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(COQUILLE)
    await cache.addAll(FICHIERS)
    await precacherCatalogue()
    // Ancienne application (Workbox) : on prend la main tout de suite, une seule fois.
    // Sinon, la nouvelle version attend que la personne touche « Recharger ».
    const anciens = await caches.keys()
    if (anciens.some((nom) => nom.startsWith('workbox-precache'))) await self.skipWaiting()
  })())
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'activer') self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const nom of await caches.keys()) {
      if (nom.startsWith('workbox-precache') || (nom.startsWith('cuisine-coquille-') && nom !== COQUILLE)) await caches.delete(nom)
    }
    // Anciennes versions des fichiers du catalogue : seules celles de pays.json restent.
    const catalogue = await caches.open(CATALOGUE)
    const pays = await (await catalogue.match('/catalogue/pays.json'))?.json().catch(() => null)
    if (pays?.fichiers) {
      for (const requete of await catalogue.keys()) {
        const url = new URL(requete.url)
        if (url.pathname === '/catalogue/pays.json') continue
        const fichier = url.pathname.replace('/catalogue/', '')
        if (pays.fichiers[fichier] !== url.searchParams.get('v')) await catalogue.delete(requete)
      }
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const requete = event.request
  if (requete.method !== 'GET') return
  const url = new URL(requete.url)
  if (url.origin !== location.origin) return
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/') || url.pathname === '/sw.js') return
  if (requete.mode === 'navigate') {
    event.respondWith(fetch(requete).catch(async () => (await caches.match('/index.html', { cacheName: COQUILLE })) ?? Response.error()))
    return
  }
  if (url.pathname === '/catalogue/pays.json') {
    // Liste des fichiers : le réseau d’abord, la dernière copie sans réseau.
    event.respondWith((async () => {
      const cache = await caches.open(CATALOGUE)
      try {
        const reponse = await fetch(requete)
        if (reponse.ok) await cache.put(url.pathname, reponse.clone())
        return reponse
      } catch {
        return (await cache.match(url.pathname)) ?? Response.error()
      }
    })())
    return
  }
  if (url.pathname.startsWith('/catalogue/') && url.searchParams.has('v')) {
    event.respondWith((async () => {
      const cache = await caches.open(CATALOGUE)
      const garde = await cache.match(requete)
      if (garde) return garde
      const reponse = await fetch(requete)
      if (reponse.ok) {
        for (const ancienne of await cache.keys()) {
          if (new URL(ancienne.url).pathname === url.pathname) await cache.delete(ancienne)
        }
        await cache.put(requete, reponse.clone())
      }
      return reponse
    })())
    return
  }
  const image = IMAGES.find(([motif]) => motif.test(url.pathname))
  if (image) {
    event.respondWith((async () => {
      const cache = await caches.open(image[1])
      const garde = await cache.match(requete)
      if (garde) return garde
      const reponse = await fetch(requete)
      if (reponse.ok) await cache.put(requete, reponse.clone())
      return reponse
    })())
    return
  }
  event.respondWith((async () => (await caches.match(requete, { cacheName: COQUILLE, ignoreSearch: false })) ?? fetch(requete))())
})
