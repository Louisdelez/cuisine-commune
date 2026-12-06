// Mesures de l’étape 2 de la refonte : prototype Rust contre application actuelle, mêmes conditions.
// Téléphone simulé (processeur ralenti 4 fois, écran 390 × 844), réseau « 4G lente »
// (1,6 Mbit/s, 150 ms), première visite (cache vide), fichiers compressés comme en production.
//   node scripts/mesures-prototype.mjs [adresse du prototype] [adresse de l’application actuelle]
import puppeteer from 'puppeteer-core'
import { browserPath } from './browser-path.mjs'

const prototype = process.argv[2] ?? 'http://127.0.0.1:4176'
const actuelle = process.argv[3] ?? 'http://127.0.0.1:4174'
const browser = await puppeteer.launch({ executablePath: browserPath(), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function page(conditions = true) {
  const contexte = await browser.createBrowserContext()
  const p = await contexte.newPage()
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const cdp = await p.createCDPSession()
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
  if (conditions) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 })
  }
  let octets = 0
  cdp.on('Network.loadingFinished', (event) => { octets += event.encodedDataLength })
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()) })
  await p.evaluateOnNewDocument(() => {
    window.__violations = []
    document.addEventListener('securitypolicyviolation', (e) => window.__violations.push(`${e.violatedDirective} ${e.blockedURI}`))
    window.__longues = []
    new PerformanceObserver((liste) => { for (const e of liste.getEntries()) window.__longues.push(Math.round(e.duration)) }).observe({ type: 'longtask', buffered: true })
  })
  return { p, cdp, contexte, octets: () => octets, erreurs }
}

async function memoire(cdp, p) {
  const { metrics } = await cdp.send('Performance.getMetrics')
  const tas = metrics.find((m) => m.name === 'JSHeapUsedSize')?.value ?? 0
  const wasm = await p.evaluate(() => {
    const t = performance.getEntriesByType('resource').length
    return t
  })
  return Math.round(tas / 1024 / 1024)
}

const resultat = {}

/* ---------- Prototype ---------- */
{
  const { p, cdp, contexte, octets, erreurs } = await page()
  await cdp.send('Performance.enable')
  const debut = Date.now()
  await p.goto(prototype, { waitUntil: 'domcontentloaded' })
  await p.waitForFunction(() => performance.getEntriesByName('cuisine-interface-utilisable').length > 0, { timeout: 60_000 })
  const utilisable = await p.evaluate(() => Math.round(performance.getEntriesByName('cuisine-interface-utilisable')[0].startTime))
  await p.waitForFunction(() => performance.getEntriesByName('cuisine-catalogue-pret').length > 0, { timeout: 120_000 })
  const catalogue = await p.evaluate(() => Math.round(performance.getEntriesByName('cuisine-catalogue-pret')[0].startTime))
  await pause(1500)
  const octetsAvantCatalogue = await p.evaluate(() => performance.getEntriesByType('resource').filter((r) => !r.name.includes('catalogue.json') && !/recipe-|flags/.test(r.name)).reduce((s, r) => s + r.transferSize, 0) + (performance.getEntriesByType('navigation')[0]?.transferSize ?? 0))
  const tasAccueil = await memoire(cdp, p)
  await p.evaluate(() => document.querySelector('a[aria-label=Profil]').click())
  await p.waitForSelector('section.bloc', { timeout: 30_000 })
  const wasmMo = await p.$$eval('section.bloc p', (blocs) => blocs.map((x) => x.textContent).find((t) => t.includes('mémoire')) ?? '')
  // Explorer : recherche lettre par lettre et défilement de la grille de 23 200 plats.
  await p.evaluate(() => document.querySelector('a[aria-label=Explorer]').click())
  await p.waitForSelector('.grille .tuile', { timeout: 30_000 })
  const recherche = []
  for (const texte of ['b', 'bo', 'boe', 'boeu', 'boeuf']) {
    await p.$eval('.recherche', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })) }, texte)
    await pause(250)
    recherche.push(await p.$eval('.compte', (el) => el.textContent))
  }
  await p.$eval('.recherche', (el) => { el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })) })
  await pause(400)
  const defiler = async (pas, images) => {
    await p.evaluate(() => { window.__longues = []; document.getElementById('grille').scrollTop = 0 })
    await pause(300)
    const info = await p.evaluate(async (pas, images) => {
      const grille = document.getElementById('grille')
      const tuilesMax = []
      for (let i = 0; i < images; i += 1) {
        grille.scrollTop += pas
        await new Promise((r) => requestAnimationFrame(() => r()))
        tuilesMax.push(document.querySelectorAll('.tuile').length)
      }
      return { haut: Math.round(grille.scrollTop), tuilesMax: Math.max(...tuilesMax) }
    }, pas, images)
    await pause(300)
    const longues = await p.evaluate(() => window.__longues)
    return { ...info, taches_longues: longues.length, max_ms: Math.max(0, ...longues), au_dessus_de_50: longues.filter((x) => x > 50).length }
  }
  const defilement = { rapide_300px: await defiler(300, 200), tres_rapide_900px: await defiler(900, 120) }
  const longues = []
  const violations = await p.evaluate(() => window.__violations)
  // Fichier hors ligne : enregistré, contrôle la page, et l’application se rouvre sans réseau.
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: false })
  const sw = await p.evaluate(async () => {
    const r = await navigator.serviceWorker.ready
    return { etat: r.active?.state, caches: await caches.keys() }
  })
  await p.reload({ waitUntil: 'load' })
  await pause(1500)
  await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  let horsLigne = false
  try {
    await p.goto(`${prototype}/explorer`, { waitUntil: 'domcontentloaded', timeout: 15_000 })
    await p.waitForSelector('.grille .tuile', { timeout: 30_000 })
    horsLigne = true
  } catch { horsLigne = false }
  resultat.prototype = {
    utilisable_ms: utilisable, catalogue_pret_ms: catalogue, transfere_avant_catalogue_ko: Math.round(octetsAvantCatalogue / 1024),
    transfere_total_ko: Math.round(octets() / 1024), tas_js_accueil_mo: tasAccueil, mesures_page: wasmMo,
    recherche, defilement, taches_longues_ms: longues, max_tache_longue_ms: Math.max(0, ...longues),
    violations_securite: violations, fichier_hors_ligne: sw, rouvre_sans_reseau: horsLigne, erreurs, duree_totale_s: Math.round((Date.now() - debut) / 1000),
  }
  await contexte.close()
}

/* ---------- Application actuelle ---------- */
{
  const { p, cdp, contexte, octets, erreurs } = await page()
  await cdp.send('Performance.enable')
  const debut = Date.now()
  await p.goto(actuelle, { waitUntil: 'domcontentloaded' })
  await p.waitForSelector('.auth-page, .home-view, .app-nav', { timeout: 120_000 })
  const utilisable = Date.now() - debut
  const navigation = await p.evaluate(() => Math.round(performance.now()))
  await pause(1500)
  const tas = await memoire(cdp, p)
  resultat.actuelle = { utilisable_ms_approx: utilisable, horloge_page_ms: navigation, transfere_total_ko: Math.round(octets() / 1024), tas_js_mo: tas, erreurs: erreurs.slice(0, 3) }
  await contexte.close()
}

await browser.close()
console.log(JSON.stringify(resultat, null, 2))
