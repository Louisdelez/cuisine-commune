// Étape 2 de la refonte : le fichier hors ligne écrit à la main remplace celui de l’application
// actuelle (Workbox) sur la MÊME adresse, sans rien perdre, puis retour arrière. Dix essais.
//   BASCULE=<fichier> node rust/prototype/outils/serveur.mjs 4178   (serveur basculable)
//   node scripts/essai-bascule-prototype.mjs <fichier de bascule> <dist actuelle> <dist prototype>
import { writeFile } from 'node:fs/promises'
import puppeteer from 'puppeteer-core'
import { browserPath } from './browser-path.mjs'

const [fichierBascule, distActuelle, distPrototype] = process.argv.slice(2)
const adresse = 'http://127.0.0.1:4178'
const essais = Number(process.env.ESSAIS ?? 10)
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const servir = (dossier) => writeFile(fichierBascule, dossier)

const donnees = {
  'meshi.guest.v1': JSON.stringify({ id: 'guest', name: 'Invité', email: '', favorites: ['jp-001-ochazuke-saumon-grille', 'kr-206-bibimbap-hoedeopbap'], plans: { '2026-W50': { weekKey: '2026-W50', country: 'JP', slots: { '2026-12-10:dinner': { recipeId: 'kr-206-bibimbap-hoedeopbap', country: 'KR', servings: 2 } } } }, recipeNotes: { 'jp-001-ochazuke-saumon-grille': 'Moins de sel' } }),
  'cuisine.sync.outbox.v1:00000000-0000-4000-8000-000000000001': JSON.stringify([{ mutationId: '11111111-1111-4111-8111-111111111111', createdAt: '2026-12-06T10:00:00.000Z', delta: { changes: [] } }]),
  'cuisine.social.seen.v1': JSON.stringify(['story-a', 'story-b']),
}
const images = ['/recipe-illustrations/jp/160/jp-001-ochazuke-saumon-grille-b21e4a2dfde1.webp', '/recipe-illustrations/th/160/th-211-pad-thai-kung-haeng-3b1bc4b9e419.webp']

async function etat(page) {
  return page.evaluate(async (cles) => {
    const stockage = Object.fromEntries(cles.map((cle) => [cle, localStorage.getItem(cle)]))
    const caches_ = {}
    for (const nom of await caches.keys()) caches_[nom] = (await (await caches.open(nom)).keys()).length
    const reg = await navigator.serviceWorker.getRegistration('/')
    return { stockage, caches: caches_, sw: reg?.active?.scriptURL ?? null }
  }, Object.keys(donnees))
}

const browser = await puppeteer.launch({ executablePath: browserPath(), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const resultats = []
for (let essai = 1; essai <= essais; essai += 1) {
  const contexte = await browser.createBrowserContext()
  const page = await contexte.newPage()
  await page.setViewport({ width: 390, height: 844 })
  const constats = []
  try {
    // 1. L’application actuelle s’installe, avec des données et des images en cache.
    await servir(distActuelle)
    await page.goto(adresse, { waitUntil: 'load' })
    await page.waitForSelector('.auth-page, .home-view, .app-nav', { timeout: 120_000 })
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.evaluate((d) => { for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v) }, donnees)
    await page.reload({ waitUntil: 'load' })
    await page.waitForSelector('.auth-page, .home-view, .app-nav', { timeout: 120_000 })
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), { timeout: 30_000 })
    await page.evaluate(async (urls) => { for (const u of urls) await fetch(u) }, images)
    await pause(500)
    const avant = await etat(page)
    if (!Object.keys(avant.caches).some((n) => n.startsWith('workbox-precache'))) constats.push('pas de précache Workbox au départ')
    const imagesAvant = Object.entries(avant.caches).filter(([n]) => !n.startsWith('workbox')).reduce((s, [, v]) => s + v, 0)
    if (imagesAvant < images.length) constats.push(`images en cache au départ : ${imagesAvant}`)

    // 2. Bascule vers le prototype, même adresse.
    await servir(distPrototype)
    await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration('/'); await r.update() })
    await page.waitForFunction(async () => (await caches.keys()).some((n) => n.startsWith('cuisine-coquille-')) && !(await caches.keys()).some((n) => n.startsWith('workbox-precache')), { timeout: 60_000, polling: 500 })
    await page.goto(adresse, { waitUntil: 'load' })
    await page.waitForSelector('.app .barre', { timeout: 60_000 })
    const apres = await etat(page)
    for (const [cle, valeur] of Object.entries(avant.stockage)) if (apres.stockage[cle] !== valeur) constats.push(`bascule : ${cle} a changé`)
    for (const [nom, n] of Object.entries(avant.caches)) if (!nom.startsWith('workbox') && (apres.caches[nom] ?? 0) < n) constats.push(`bascule : cache ${nom} vidé`)
    const lu = await page.evaluate(async () => {
      document.querySelector('a[aria-label=Profil]').click()
      await new Promise((r) => setTimeout(r, 400))
      return document.querySelector('section.bloc ul.cles')?.textContent ?? ''
    })
    if (!lu.includes('meshi.guest.v1 ·') || lu.includes('meshi.guest.v1 · absente')) constats.push('le prototype ne relit pas le mode découverte')

    // 3. Retour arrière vers l’application actuelle.
    await servir(distActuelle)
    await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration('/'); await r.update() })
    await page.waitForFunction(async () => (await caches.keys()).some((n) => n.startsWith('workbox-precache')), { timeout: 60_000, polling: 500 })
    await pause(800)
    await page.goto(adresse, { waitUntil: 'load' })
    await page.waitForSelector('.auth-page, .home-view, .app-nav', { timeout: 120_000 })
    const retour = await etat(page)
    for (const [cle, valeur] of Object.entries(avant.stockage)) if (retour.stockage[cle] !== valeur) constats.push(`retour : ${cle} a changé`)
    for (const [nom, n] of Object.entries(avant.caches)) if (!nom.startsWith('workbox') && (retour.caches[nom] ?? 0) < n) constats.push(`retour : cache ${nom} vidé`)
    resultats.push({ essai, ok: constats.length === 0, constats, caches_apres_bascule: Object.keys(apres.caches), caches_apres_retour: Object.keys(retour.caches) })
  } catch (error) {
    resultats.push({ essai, ok: false, constats: [...constats, `erreur : ${error.message}`] })
  } finally {
    await contexte.close()
  }
  console.error(`essai ${essai} : ${resultats.at(-1).ok ? 'réussi' : 'ÉCHEC ' + resultats.at(-1).constats.join(' | ')}`)
}
await browser.close()
console.log(JSON.stringify({ reussis: resultats.filter((r) => r.ok).length, essais, detail: resultats }, null, 2))
