// Lot 7 de la refonte : chaque écran de la nouvelle application sur douze formats (de 320 × 568 à
// 1920 × 1080, paysage compris), en sombre et en clair. Vérifie : aucun débordement horizontal,
// chaque bouton et lien a un nom lisible par un lecteur d’écran, chaque image a un texte de
// remplacement, aucune erreur dans la console. Captures dans le dossier donné.
//   node rust/appli/outils/essai-responsive.mjs <adresse> [dossier de captures]
import { mkdir } from 'node:fs/promises'
import puppeteer from 'puppeteer-core'
import { browserPath } from '../../../scripts/browser-path.mjs'

const [adresse, captures = 'rust/target/captures-lot7'] = process.argv.slice(2)
await mkdir(captures, { recursive: true })
const FORMATS = [[320, 568], [360, 640], [375, 667], [390, 844], [414, 896], [768, 1024], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [844, 390], [568, 320]]
const RECETTE = 'kr-201-bibimbap-jeonju'
const ECRANS = [
  ['arrivee', '/connexion', false],
  ['explorer', '/explorer', true],
  ['fiche', `/recette/${RECETTE}`, true],
  ['cuisiner', `/recette/${RECETTE}/cuisiner`, true],
  ['accueil', '/', true],
  ['planning', '/planning', true],
  ['reglages-planning', '/planning/reglages', true],
  ['courses', '/courses', true],
  ['profil', '/profil', true],
  ['parametres', '/parametres', true],
  ['pays', '/u/cuisine.japon', true],
  ['notifications', '/notifications', true],
  ['mentions', '/legal/mentions', false],
  ['contact', '/contact', false],
]
const invite = {
  id: 'guest', name: 'Invité', email: '', createdAt: '2026-12-01T10:00:00.000Z', activeCountry: 'JP',
  preferences: { householdSize: 2, snacksPerDay: 1, dessertsPerDay: 1, maxMinutes: 45, budget: 'Tous', diet: 'Tous', excludedAllergens: [], excludedIngredients: [], variety: 'Équilibrée' },
  mealCountsByCountry: {}, favorites: [RECETTE], recentlyViewed: [],
  plans: {}, shoppingChecks: {}, recipeNotes: {},
}

// Contrôles dans la page.
const controler = () => {
  const vw = window.innerWidth
  const constats = []
  if (document.documentElement.scrollWidth > vw + 1) constats.push(`page plus large que l’écran (${document.documentElement.scrollWidth} > ${vw})`)
  const defilant = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true } return false }
  const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' }
  let deborde = 0
  for (const el of document.querySelectorAll('#main *')) {
    if (!visible(el)) continue
    const r = el.getBoundingClientRect()
    if ((r.right > vw + 1 || r.left < -1) && !defilant(el)) { deborde += 1; if (deborde <= 3) constats.push(`déborde : <${el.tagName.toLowerCase()} class="${el.className?.baseVal ?? el.className}"> ${Math.round(r.left)}→${Math.round(r.right)}`) }
  }
  const nom = (el) => (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || el.querySelector('img[alt]')?.getAttribute('alt') || '').trim()
  let sansNom = 0
  for (const el of document.querySelectorAll('#main button, #main a[href], #main [role=button]')) {
    if (!visible(el) || nom(el)) continue
    sansNom += 1
    if (sansNom <= 3) constats.push(`sans nom accessible : <${el.tagName.toLowerCase()} class="${el.className}">`)
  }
  for (const img of document.querySelectorAll('#main img')) if (!img.hasAttribute('alt')) { constats.push(`image sans texte de remplacement : ${img.getAttribute('src')}`); break }
  for (const champ of document.querySelectorAll('#main input:not([type=hidden]), #main textarea')) {
    if (!visible(champ)) continue
    const etiquette = champ.getAttribute('aria-label') || champ.labels?.length || champ.getAttribute('placeholder')
    if (!etiquette) { constats.push(`champ sans étiquette : ${champ.outerHTML.slice(0, 80)}`); break }
  }
  return constats
}

const browser = await puppeteer.launch({ executablePath: browserPath(), headless: true, timeout: 180_000, args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const bilan = []
for (const theme of ['sombre', 'clair']) {
  const contexte = await browser.createBrowserContext()
  const page = await contexte.newPage()
  const erreurs = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !/ServiceWorker|Failed to load resource/.test(m.text())) erreurs.push(m.text()) })
  await page.goto(`${adresse}/connexion`, { waitUntil: 'load' })
  for (const [nom, chemin, avecInvite] of ECRANS) {
    await page.evaluate((t, inv, avec) => {
      localStorage.setItem('cuisine.v2.theme', t)
      if (avec) { localStorage.setItem('meshi.guest.v1', JSON.stringify(inv)); localStorage.setItem('meshi.guest.active', '1') } else { localStorage.removeItem('meshi.guest.active') }
    }, theme, invite, avecInvite)
    for (const [l, h] of FORMATS) {
      await page.setViewport({ width: l, height: h })
      try { await page.goto(`${adresse}${chemin}`, { waitUntil: 'load' }) } catch (e) { bilan.push({ theme, ecran: nom, format: `${l}×${h}`, constats: [`ouverture impossible : ${e.message.split('\n')[0]}`] }); continue }
      await page.waitForFunction(() => !document.getElementById('boot') && document.querySelector('#main')?.children.length > 0, { timeout: 60_000 }).catch(() => {})
      await new Promise((r) => setTimeout(r, nom === 'explorer' || nom === 'accueil' ? 1800 : 900))
      const constats = await page.evaluate(controler)
      if (erreurs.length) constats.push(...erreurs.splice(0).map((e) => `console : ${e.slice(0, 160)}`))
      if (constats.length) bilan.push({ theme, ecran: nom, format: `${l}×${h}`, constats })
      if ([320, 390, 1440, 844].includes(l)) await page.screenshot({ path: `${captures}/${nom}-${l}x${h}-${theme}.png` })
    }
    console.error(`${theme} ${nom} : ${bilan.filter((b) => b.ecran === nom && b.theme === theme).length} format(s) avec constats`)
  }
  await contexte.close()
}
await browser.close()
const total = ECRANS.length * FORMATS.length * 2
console.log(JSON.stringify({ controles: total, sansConstat: total - bilan.length, constats: bilan }, null, 2))
process.exitCode = bilan.length ? 1 : 0
