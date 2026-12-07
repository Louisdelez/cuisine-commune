// Lot 7 de la refonte : mesures de la nouvelle application et vérification finale du hors-ligne.
// 1. Téléphone lent simulé (processeur ralenti 4 fois, 390 × 844, « 4G lente » 1,6 Mbit/s et 150 ms,
//    première visite) : temps jusqu’à l’interface utilisable, octets téléchargés, mémoire, temps
//    d’une recherche, même mesure pour l’application actuelle.
// 2. Hors ligne : après une visite (fichier hors ligne installé, catalogue téléchargé), le serveur
//    est ARRÊTÉ pour de vrai, puis chaque écran est rouvert.
//   node scripts/mesures-appli.mjs <dist nouvelle> <dist actuelle>
import { spawn } from 'node:child_process'
import puppeteer from 'puppeteer-core'
import { browserPath } from './browser-path.mjs'

const [distNouvelle, distActuelle] = process.argv.slice(2)
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const RECETTE = 'kr-201-bibimbap-jeonju'

function servir(dossier, port) {
  const p = spawn('node', ['rust/prototype/outils/serveur.mjs', String(port), dossier], { stdio: 'ignore' })
  return { arreter: () => new Promise((r) => { p.once('exit', r); p.kill() }) }
}
async function attendre(adresse) {
  for (let i = 0; i < 100; i += 1) { try { if ((await fetch(adresse)).ok) return } catch {} await pause(100) }
  throw new Error(`serveur muet : ${adresse}`)
}

const browser = await puppeteer.launch({ executablePath: browserPath(), headless: true, timeout: 180_000, args: ['--no-sandbox', '--disable-dev-shm-usage'] })

async function mesurer(adresse, chemin, pret) {
  const contexte = await browser.createBrowserContext()
  const p = await contexte.newPage()
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const cdp = await p.createCDPSession()
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
  // PROFIL=moyen : téléphone de milieu de gamme (processeur ralenti 2 fois, 4G normale 9 Mbit/s, 60 ms).
  const moyen = process.env.PROFIL === 'moyen'
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: moyen ? 2 : 4 })
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: moyen ? 60 : 150, downloadThroughput: ((moyen ? 9 : 1.6) * 1024 * 1024) / 8, uploadThroughput: ((moyen ? 3 : 0.75) * 1024 * 1024) / 8 })
  let octets = 0
  cdp.on('Network.loadingFinished', (e) => { octets += e.encodedDataLength })
  await p.evaluateOnNewDocument(() => {
    window.__longues = []
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__longues.push(Math.round(e.duration)) }).observe({ type: 'longtask', buffered: true })
  })
  const debut = Date.now()
  await p.goto(`${adresse}${chemin}`, { waitUntil: 'domcontentloaded' })
  await p.waitForFunction(pret, { timeout: 180_000, polling: 50 })
  const utilisable = Date.now() - debut
  const octetsUtilisable = octets
  const blocage = await p.evaluate(() => Math.max(0, ...window.__longues))
  await pause(4000)
  await cdp.send('Performance.enable')
  const { metrics } = await cdp.send('Performance.getMetrics')
  const tas = metrics.find((m) => m.name === 'JSHeapUsedSize')?.value ?? 0
  const wasm = await p.evaluate(() => { try { return [...performance.getEntriesByType('resource')].length } catch { return 0 } })
  await contexte.close()
  return { utilisable_ms: utilisable, octets_jusqu_a_utilisable: octetsUtilisable, tas_js_mo: Math.round(tas / 1048576), plus_long_blocage_ms: blocage, ressources: wasm }
}

const resultats = {}
const nouvelle = servir(distNouvelle, 4191)
const actuelle = servir(distActuelle, 4192)
await attendre('http://127.0.0.1:4191/')
await attendre('http://127.0.0.1:4192/')

// 1. Mesures, trois fois chacune (médiane).
const mediane = (l, c) => l.map((x) => x[c]).sort((a, b) => a - b)[Math.floor(l.length / 2)]
for (const [nom, adresse, chemin, pret] of [
  ['nouvelle — Explorer', 'http://127.0.0.1:4191', '/explorer', () => document.querySelectorAll('.tile').length > 0],
  ['nouvelle — fiche', 'http://127.0.0.1:4191', `/recette/${RECETTE}`, () => Boolean(document.querySelector('.title'))],
  ['actuelle — accueil', 'http://127.0.0.1:4192', '/', () => Boolean(document.querySelector('.auth-page, .home-view, .app-nav'))],
]) {
  const essais = []
  for (let i = 0; i < 3; i += 1) essais.push(await mesurer(adresse, chemin, pret))
  resultats[nom] = { utilisable_ms: mediane(essais, 'utilisable_ms'), octets: mediane(essais, 'octets_jusqu_a_utilisable'), tas_js_mo: mediane(essais, 'tas_js_mo'), plus_long_blocage_ms_telephone_lent: mediane(essais, 'plus_long_blocage_ms') }
  console.error(nom, JSON.stringify(resultats[nom]))
}

// Recherche : temps entre une frappe et la grille mise à jour (téléphone lent, catalogue chargé).
{
  const contexte = await browser.createBrowserContext()
  const p = await contexte.newPage()
  await p.setViewport({ width: 390, height: 844 })
  await p.goto('http://127.0.0.1:4191/explorer', { waitUntil: 'load' })
  await p.waitForFunction(() => /^[\d\s  ]+ recettes$/.test(document.querySelector('.compte-resultats')?.textContent?.trim() ?? ''), { timeout: 180_000 })
  const cdp = await p.createCDPSession()
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const temps = []
  for (const mot of ['boeuf', 'poulet curry', 'riz', 'pot au feu']) {
    await p.evaluate(() => { const i = document.querySelector('.search input'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })) })
    await pause(400)
    // Lettre par lettre, comme une personne : temps jusqu’à la grille mise à jour.
    for (let n = 1; n <= mot.length; n += 1) {
      const t = await p.evaluate(async (m) => {
        const i = document.querySelector('.search input')
        const d = performance.now()
        i.value = m
        i.dispatchEvent(new Event('input', { bubbles: true }))
        await new Promise((r) => setTimeout(r, 0))
        await new Promise((r) => requestAnimationFrame(() => r()))
        return Math.round(performance.now() - d)
      }, mot.slice(0, n))
      temps.push(t)
      await pause(150)
    }
  }
  temps.sort((a, b) => a - b)
  resultats['recherche par lettre, téléphone lent (médiane, 90 %, max en ms)'] = [temps[Math.floor(temps.length / 2)], temps[Math.floor(temps.length * 0.9)], temps.at(-1)]
  await contexte.close()
}

// 2. Hors ligne : visite, installation, puis serveur arrêté.
{
  const contexte = await browser.createBrowserContext()
  const p = await contexte.newPage()
  await p.setViewport({ width: 390, height: 844 })
  await p.goto('http://127.0.0.1:4191/connexion', { waitUntil: 'load' })
  await p.evaluate(() => {
    localStorage.setItem('meshi.guest.v1', JSON.stringify({ id: 'guest', name: 'Invité', email: '', createdAt: '2026-12-01T10:00:00.000Z', activeCountry: 'JP', preferences: { householdSize: 2, snacksPerDay: 1, dessertsPerDay: 1, maxMinutes: 45, budget: 'Tous', diet: 'Tous', excludedAllergens: [], excludedIngredients: [], variety: 'Équilibrée' }, mealCountsByCountry: {}, favorites: ['kr-201-bibimbap-jeonju'], recentlyViewed: [], plans: { '2026-W50': { weekKey: '2026-W50', country: 'KR', slots: { '2026-12-08:dinner': { recipeId: 'kr-201-bibimbap-jeonju', servings: 2, locked: false, country: 'KR' } } } }, shoppingChecks: {}, recipeNotes: {} }))
    localStorage.setItem('meshi.guest.active', '1')
  })
  await p.goto('http://127.0.0.1:4191/explorer', { waitUntil: 'load' })
  await p.waitForFunction(async () => (await caches.keys()).includes('cuisine-catalogue-v1') && Boolean(navigator.serviceWorker.controller) && (await (await caches.open('cuisine-catalogue-v1')).keys()).length >= 29 * 3, { timeout: 300_000, polling: 1000 }).catch(() => {})
  const fichiers = await p.evaluate(async () => (await (await caches.open('cuisine-catalogue-v1')).keys()).length)
  await nouvelle.arreter()
  const ecrans = {}
  for (const [nom, chemin, pret] of [
    ['explorer', '/explorer', () => document.querySelectorAll('.tile').length > 0],
    ['recherche', '/explorer', () => document.querySelectorAll('.tile').length > 0],
    ['fiche', `/recette/${RECETTE}`, () => Boolean(document.querySelector('.title')) && document.querySelectorAll('ol.etapes li').length > 0],
    ['fiche d’un autre pays', '/recette/fr-311-boeuf-bourguignon-classique', () => document.querySelectorAll('ol.etapes li').length > 0],
    ['planning', '/planning', () => document.body.textContent.includes('Bibimbap') || document.querySelectorAll('.cell, .meal').length > 0],
    ['courses', '/courses', () => document.querySelectorAll('.it').length > 0],
    ['mentions légales', '/legal/mentions', () => document.body.textContent.includes('Éditeur')],
  ]) {
    try {
      await p.goto(`http://127.0.0.1:4191${chemin}`, { waitUntil: 'load', timeout: 30_000 })
      await p.waitForFunction(pret, { timeout: 30_000 })
      ecrans[nom] = 'lisible'
    } catch (e) {
      ecrans[nom] = `ÉCHEC : ${e.message.split('\n')[0]}`
    }
  }
  resultats['hors ligne'] = { fichiers_du_catalogue_en_cache: fichiers, ecrans }
  await contexte.close()
}
await actuelle.arreter()
await browser.close()
console.log(JSON.stringify(resultats, null, 2))
