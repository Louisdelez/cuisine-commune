// Essai de la création (étape 5, lot 6 ; maquettes 13 à 16) dans un navigateur sans interface avec
// une fausse caméra, contre le serveur local complet (base PostgreSQL jetable) :
//   rust/appli/outils/serveur-local.sh 4184 &      (après PROFILE=dev rust/appli/build.sh)
//   node rust/appli/outils/essai-creation.mjs [http://127.0.0.1:4184] [dossier des captures]
// Crée un compte d’essai (uniquement sur cette base jetable) avec une note personnelle, puis vérifie :
// panneau « Créer », story avec recette liée (note non partagée par défaut), story depuis une fiche
// avec la photothèque et la note partagée après consentement, publication avec légende et recette,
// caméra refusée ou absente → appareil photo du système, sans compte → invitation, et l’affichage à
// 390 × 844, 320 × 568 et 1440 × 900 (aucun débordement, boutons atteignables).
import puppeteer from 'puppeteer-core'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes, randomUUID } from 'node:crypto'
import { browserPath } from '../../../scripts/browser-path.mjs'

const BASE = (process.argv[2] ?? 'http://127.0.0.1:4184').replace(/\/+$/, '')
const SORTIE = process.argv[3] ?? 'rust/target/captures-creation'
const RACINE = new URL('../../../', import.meta.url).pathname
mkdirSync(SORTIE, { recursive: true })
const RUN = randomBytes(3).toString('hex')
const MDP = 'Mot-de-passe-essai-2026'
let echecs = 0
const ok = (cond, message) => {
  console.log(`${cond ? 'ok  ' : 'ÉCHEC'} ${message}`)
  if (!cond) echecs += 1
}

async function api(chemin, { method = 'GET', json, compte } = {}) {
  const headers = {}
  if (method !== 'GET') headers.Origin = BASE
  if (json !== undefined) headers['Content-Type'] = 'application/json'
  if (compte) { headers.Cookie = compte.cookie; headers['X-CSRF-Token'] = compte.csrf }
  const r = await fetch(`${BASE}${chemin}`, { method, headers, body: json === undefined ? undefined : JSON.stringify(json) })
  const texte = await r.text()
  const corps = texte ? JSON.parse(texte) : null
  if (!r.ok) throw new Error(`${method} ${chemin} → ${r.status} ${texte}`)
  return { corps, r }
}

async function inscrire(nom) {
  const email = `${nom.replace(/\W/g, '')}-${RUN}@example.test`
  const { corps, r } = await api('/api/auth/register', { method: 'POST', json: { name: nom, email, password: MDP, intent: 'create' } })
  const cookie = r.headers.get('set-cookie').split(';')[0]
  return { nom, email, id: corps.user.id, user: corps.user, revision: corps.revision ?? 0, csrf: corps.csrfToken, cookie }
}

async function contexte(page, compte) {
  await page.setCookie({ name: '__Host-cuisine_session', value: compte.cookie.split('=')[1], url: BASE, path: '/', secure: true, httpOnly: true, sameSite: 'Strict' })
  await page.goto(`${BASE}/connexion`, { waitUntil: 'domcontentloaded' })
  await page.evaluate((c) => {
    localStorage.setItem('cuisine.account.context.v1', JSON.stringify({ userId: c.id, revision: c.revision, csrfToken: c.csrf, serverSnapshot: c.user }))
  }, compte)
}

const attendre = (ms) => new Promise((r) => setTimeout(r, ms))
const capture = (page, nom) => page.screenshot({ path: join(SORTIE, `${nom}.png`) })
const idRecette = (pays, rang) => readdirSync(join(RACINE, 'public/recipe-illustrations', pays, '960')).sort()[rang].replace(/-[0-9a-f]{12}\.webp$/, '')

// Photo de la « photothèque » : une illustration du dépôt en paysage 1600 × 1200 (recadrage à faire).
const TEMP = mkdtempSync(join(tmpdir(), 'essai-creation-'))
const PHOTO = join(TEMP, 'plat.jpg')
{
  const dossier = join(RACINE, 'public/recipe-illustrations/kr/960')
  const source = join(dossier, readdirSync(dossier).sort()[205])
  execFileSync('python3', ['-I', '-c', `import sys
from PIL import Image
Image.open(sys.argv[1]).convert('RGB').resize((1600, 1200)).save(sys.argv[2], 'JPEG', quality=90)`, source, PHOTO])
}

// ---------- Compte d’essai : une recette en favori, avec une note personnelle ----------
const chef = await inscrire(`chef.${RUN}`)
const R = idRecette('jp', 12)
const NOTE = 'Moins de sauce soja, et un œuf mollet de 6 minutes.'
{
  const { corps } = await api('/api/sync', { compte: chef })
  const snapshot = { ...corps.user, favorites: [R], recipeNotes: { [R]: NOTE } }
  const { corps: apres } = await api('/api/sync', { method: 'PUT', compte: chef, json: { baseRevision: corps.revision, mutationId: randomUUID(), snapshot } })
  chef.user = apres.user
  chef.revision = apres.revision
  ok(apres.user.recipeNotes?.[R] === NOTE && apres.user.favorites.includes(R), `compte d’essai : ${R} en favori avec une note personnelle`)
  // Un compte suivi : sinon l’accueil d’un compte neuf montre la bienvenue (maquette 42) sans la rangée.
  await api('/api/social/follows', { method: 'POST', compte: chef, json: { target: 'country:JP' } })
}

// ---------- Navigateur (fausse caméra, autorisation accordée) ----------
const navigateur = await puppeteer.launch({
  executablePath: browserPath(), headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
})
const erreursConsole = []
async function nouvellePage(largeur, hauteur, compte, { camera = 'fausse' } = {}) {
  const ctx = await navigateur.createBrowserContext()
  const page = await ctx.newPage()
  page.on('pageerror', (e) => erreursConsole.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreursConsole.push(m.text()) })
  await page.setViewport({ width: largeur, height: hauteur, deviceScaleFactor: 2, isMobile: largeur < 768, hasTouch: largeur < 768 })
  await page.evaluateOnNewDocument((mode) => {
    // Flux ouverts, pour vérifier que la caméra est bien éteinte en quittant l’écran.
    window.__flux = []
    const md = navigator.mediaDevices
    if (mode === 'refusee' && md) {
      md.getUserMedia = () => Promise.reject(new DOMException('Permission refusée', 'NotAllowedError'))
    } else if (mode === 'absente') {
      Object.defineProperty(Navigator.prototype, 'mediaDevices', { get: () => undefined, configurable: true })
    } else if (md) {
      const original = md.getUserMedia.bind(md)
      md.getUserMedia = async (c) => { const f = await original(c); window.__flux.push({ f, c }); return f }
    }
  }, camera)
  if (compte) await contexte(page, compte)
  return page
}
const cameraPrete = (page) => page.waitForFunction(() => {
  const v = document.getElementById('creer-video')
  return v && v.videoWidth > 0 && !document.querySelector('.camera-message')
}, { timeout: 20_000 })
const etape = (page, nom) => page.waitForSelector(`[data-creer-etape="${nom}"]`, { timeout: 20_000 })
const ratio = async (page) => {
  const [l, h] = (await page.$eval('[data-apercu]', (e) => e.dataset.apercu)).split('x').map(Number)
  return { l, h, r: l / h }
}
const camerasEteintes = (page) => page.evaluate(() => window.__flux.every(({ f }) => f.getTracks().every((t) => t.readyState === 'ended')))
const derniereFace = (page) => page.evaluate(() => JSON.stringify(window.__flux.at(-1)?.c?.video?.facingMode))
const debordement = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.body.scrollWidth > innerWidth)
// Élément entièrement visible dans la fenêtre.
const visible = (page, selecteur) => page.$eval(selecteur, (e) => {
  const r = e.getBoundingClientRect()
  return r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5
})
const choisirPremiereRecette = async (page) => {
  await page.$eval('[data-choisir-recette]', (b) => b.click())
  await page.waitForSelector('.choix-recette [data-recette]', { timeout: 30_000 })
  const id = await page.$eval('.choix-recette [data-recette]', (b) => b.dataset.recette)
  await page.$eval('.choix-recette [data-recette]', (b) => b.click())
  return id
}
// Stories du compte, de la plus ancienne à la plus récente (le serveur les donne les plus récentes d’abord).
const histoires = async () => (await api('/api/social/stories')).corps.stories.filter((s) => s.authorId === chef.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt))

try {
  // ===== 390 × 844 : panneau « Créer », story à la caméra, recette liée, note non partagée =====
  const page = await nouvellePage(390, 844, chef)
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.fil-haut [data-creer]', { timeout: 30_000 })
  await page.waitForSelector('[data-votre-story] .plus-story', { timeout: 30_000 })
  await attendre(1200)
  await capture(page, '01-accueil-390')
  ok(true, 'accueil : « + » en haut à gauche, « Votre story » avec le petit + bleu (aucune story active)')
  await page.$eval('.fil-haut [data-creer]', (b) => b.click())
  await page.waitForSelector('[data-panneau-creer] [data-creer="story"]')
  await attendre(400)
  await capture(page, '13-creer-390')
  const options = await page.$$eval('[data-panneau-creer] .creer-options b', (l) => l.map((b) => b.textContent))
  ok(options.join(',') === 'Publication,Story', `panneau « Créer » : ${options.join(', ')}`)
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('[data-panneau-creer]'))
  ok(true, 'Échap ferme le panneau')

  // Le cercle « Votre story » ouvre directement l’appareil photo de la story.
  await page.$eval('[data-votre-story]', (b) => b.click())
  await page.waitForFunction(() => location.pathname === '/creer/story')
  await cameraPrete(page)
  await attendre(500)
  await capture(page, '14-camera-390')
  ok(await page.$eval('[data-mode="story"]', (b) => b.getAttribute('aria-selected') === 'true'), 'appareil photo en direct, onglet STORY actif, photothèque en bas à gauche')
  const face0 = await derniereFace(page)
  ok(face0 === JSON.stringify({ ideal: 'environment' }), `caméra arrière demandée par défaut (${face0})`)
  await page.$eval('[data-retourner]', (b) => b.click())
  await page.waitForFunction(() => document.getElementById('creer-video')?.classList.contains('miroir') && document.getElementById('creer-video').videoWidth > 0 && !document.querySelector('.camera-message'), { timeout: 20_000 })
  const face1 = await derniereFace(page)
  const anciens = await page.evaluate(() => window.__flux.slice(0, -1).every(({ f }) => f.getTracks().every((t) => t.readyState === 'ended')))
  ok(face1 === JSON.stringify({ ideal: 'user' }) && anciens, `retournement : caméra avant (${face1}, image en miroir), l’ancien flux est arrêté`)
  await page.$eval('[data-retourner]', (b) => b.click())
  await cameraPrete(page)
  await page.$eval('[data-declencheur]', (b) => b.click())
  await etape(page, 'retouche')
  let dim = await ratio(page)
  ok(Math.abs(dim.r - 9 / 16) <= 0.01, `photo recadrée en 9:16 (${dim.l} × ${dim.h})`)
  ok(await camerasEteintes(page), 'caméra éteinte dès l’aperçu')
  ok(!(await page.$('[data-consentement-note]')), 'sans recette liée : pas de partage de note proposé')
  const lie = await choisirPremiereRecette(page)
  ok(lie === R, `« Lier une recette » : le favori d’abord (${lie})`)
  await page.waitForSelector(`.sticker[data-recette-liee="${R}"]`)
  await page.waitForSelector('[data-consentement-note]')
  ok(!(await page.$eval('[data-partager-note]', (c) => c.checked)), 'note personnelle : partage désactivé par défaut')
  await page.type('[data-legende]', 'Ce soir à la maison')
  await attendre(300)
  await capture(page, '15-story-retouche-390')
  ok(await visible(page, '[data-publier]'), '« Votre story » visible sans défiler')
  await page.$eval('[data-publier]', (b) => b.click())
  await page.waitForFunction(() => location.pathname === '/', { timeout: 20_000 })
  let mes = await histoires()
  ok(mes.length === 1 && mes[0].recipeId === R && mes[0].caption === 'Ce soir à la maison' && !mes[0].sharedNote, 'story publiée avec la recette liée, sans la note')
  await page.waitForSelector(`.rail [data-groupe="user-${chef.id}"]`, { timeout: 10_000 })
  const premier = await page.$eval('.rail .st [data-groupe]', (b) => b.dataset.groupe)
  ok(premier === `user-${chef.id}` && !(await page.$('[data-votre-story]')), 'retour à l’accueil : « Votre story » en tête, sans le petit +')
  await attendre(600)
  await capture(page, '01b-accueil-apres-story-390')

  // ===== Partage en story depuis une fiche, photo de la photothèque, note partagée =====
  await page.goto(`${BASE}/recette/${R}`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('[data-partage-story]', { timeout: 60_000 })
  await page.$eval('.partage-story', (e) => e.scrollIntoView({ block: 'end' }))
  await attendre(500)
  await capture(page, '17-fiche-partage-390')
  const marges = await page.$eval('.partage-story', (e) => { const r = e.getBoundingClientRect(); return [r.left, innerWidth - r.right] })
  ok(marges[0] >= 12 && marges[1] >= 12, `bloc « Partager en story » dans les marges du contenu (${marges.map(Math.round).join(' / ')} px)`)
  await page.$eval('[data-partage-story]', (b) => b.click())
  await page.waitForFunction(() => location.pathname === '/creer/story')
  await page.waitForSelector(`.pastille-recette[data-recette-liee="${R}"]`)
  ok(true, 'la caméra s’ouvre avec la recette déjà liée')
  const galerie = await page.$('#creer-fichier-galerie')
  await galerie.uploadFile(PHOTO)
  await etape(page, 'retouche')
  dim = await ratio(page)
  ok(Math.abs(dim.r - 9 / 16) <= 0.01, `photothèque : 1600 × 1200 recadrée en 9:16 (${dim.l} × ${dim.h})`)
  await page.$eval('[data-partager-note]', (c) => c.click())
  await page.waitForSelector('[data-consentement-note] blockquote')
  await attendre(300)
  await capture(page, '15b-story-note-partagee-390')
  await page.$eval('[data-publier]', (b) => b.click())
  await page.waitForFunction(() => location.pathname === '/', { timeout: 20_000 })
  mes = await histoires()
  const derniere = mes.at(-1)
  ok(mes.length === 2 && derniere.recipeId === R && derniere.sharedNote === NOTE, 'story publiée avec la copie de la note (consentement explicite)')
  ok(await camerasEteintes(page), 'aucune caméra restée allumée')

  // ===== Publication : « Nouvelle publication » → « Suivant » → légende, recette → « Partager » =====
  await page.waitForSelector('.fil-haut [data-creer]')
  await page.$eval('.fil-haut [data-creer]', (b) => b.click())
  await page.waitForSelector('[data-panneau-creer] [data-creer="publication"]')
  await page.$eval('[data-panneau-creer] [data-creer="publication"]', (b) => b.click())
  await page.waitForFunction(() => location.pathname === '/creer/publication')
  await cameraPrete(page)
  ok(await page.$eval('[data-mode="publication"]', (b) => b.getAttribute('aria-selected') === 'true'), 'onglet PUBLICATION actif')
  const viseur = await page.$eval('.viseur', (e) => e.getBoundingClientRect().width / e.getBoundingClientRect().height)
  ok(Math.abs(viseur - 0.8) < 0.02, `viseur au format 4:5 (${viseur.toFixed(3)})`)
  await capture(page, '14b-camera-publication-390')
  await page.$eval('[data-declencheur]', (b) => b.click())
  await etape(page, 'retouche')
  dim = await ratio(page)
  ok(Math.abs(dim.r - 4 / 5) <= 0.01, `photo recadrée en 4:5 (${dim.l} × ${dim.h})`)
  await attendre(300)
  await capture(page, '16a-publication-apercu-390')
  await page.$eval('[data-suivant]', (b) => b.click())
  await etape(page, 'details')
  await page.type('[data-legende]', 'Mon premier essai, réussi !')
  const liee = await choisirPremiereRecette(page)
  await page.waitForSelector(`.ligne-recette [data-recette-liee="${liee}"]`)
  await attendre(300)
  await capture(page, '16-publication-390')
  const etiquette = await page.$eval('.ligne-recette small', (e) => e.getBoundingClientRect().height)
  ok(etiquette < 20, '« Recette liée » sur une seule ligne (défaut de la maquette 16 corrigé)')
  ok(await visible(page, '[data-publier]'), '« Partager » visible sans défiler')
  await page.$eval('[data-publier]', (b) => b.click())
  await page.waitForFunction(() => location.pathname === '/', { timeout: 20_000 })
  const posts = (await api(`/api/social/posts?author=${chef.id}`)).corps.posts
  ok(posts.length === 1 && posts[0].caption === 'Mon premier essai, réussi !' && posts[0].recipeId === liee, 'publication enregistrée avec légende et recette')
  await page.waitForSelector(`article.post[data-cible="post:${posts[0].id}"]`, { timeout: 20_000 })
  const tete = await page.$eval('article.post', (a) => a.dataset.cible)
  ok(tete === `post:${posts[0].id}`, 'retour à l’accueil : la publication en haut du fil')
  await attendre(800)
  await capture(page, '01c-accueil-apres-publication-390')
  ok(!(await debordement(page)), '390 × 844 sans débordement')
  await page.close()

  // ===== Caméra refusée : message, « Réessayer », appareil photo du système =====
  const refus = await nouvellePage(390, 844, chef, { camera: 'refusee' })
  await refus.goto(`${BASE}/creer/story`, { waitUntil: 'domcontentloaded' })
  await refus.waitForSelector('.camera-message[data-camera="Refusee"] [data-camera-systeme]', { timeout: 30_000 })
  await attendre(300)
  await capture(refus, '14c-camera-refusee-390')
  ok(await refus.$eval('#creer-fichier-camera', (i) => i.getAttribute('capture') === 'environment' && i.accept === 'image/*'), 'caméra refusée : repli sur l’appareil photo du système (input capture)')
  await refus.$eval('[data-mode="publication"]', (b) => b.click())
  await refus.waitForSelector('[data-creer-genre="publication"]')
  const [selecteur] = await Promise.all([refus.waitForFileChooser({ timeout: 10_000 }), refus.$eval('[data-declencheur]', (b) => b.click())])
  ok(!selecteur.isMultiple(), 'le déclencheur ouvre l’appareil photo du système')
  await selecteur.accept([PHOTO])
  await etape(refus, 'retouche')
  dim = await ratio(refus)
  ok(Math.abs(dim.r - 4 / 5) <= 0.01, `photo du système recadrée en 4:5 après le passage à PUBLICATION (${dim.l} × ${dim.h})`)
  await refus.close()

  const absente = await nouvellePage(390, 844, chef, { camera: 'absente' })
  await absente.goto(`${BASE}/creer/story`, { waitUntil: 'domcontentloaded' })
  await absente.waitForSelector('.camera-message[data-camera="Indisponible"] [data-camera-systeme]', { timeout: 30_000 })
  ok(true, 'sans caméra intégrée : « L’appareil photo intégré n’est pas disponible ici » et repli')
  await absente.close()

  // ===== Sans compte : invitation à se connecter =====
  const visiteur = await nouvellePage(390, 844, null)
  await visiteur.goto(`${BASE}/creer/publication`, { waitUntil: 'domcontentloaded' })
  await visiteur.waitForSelector('[data-creer-invite] a[href="/connexion"]', { timeout: 30_000 })
  await attendre(300)
  await capture(visiteur, '18-sans-compte-390')
  ok(true, 'sans compte : invitation à se connecter (/connexion)')
  await visiteur.close()

  // ===== 320 × 568 =====
  const petit = await nouvellePage(320, 568, chef)
  await petit.goto(`${BASE}/creer/story`, { waitUntil: 'domcontentloaded' })
  await cameraPrete(petit)
  await attendre(300)
  await capture(petit, '14-camera-320')
  ok(await visible(petit, '[data-declencheur]') && await visible(petit, '[data-mode="publication"]') && !(await debordement(petit)), '320 × 568 : déclencheur et onglets visibles, sans débordement')
  await petit.$eval('[data-declencheur]', (b) => b.click())
  await etape(petit, 'retouche')
  await choisirPremiereRecette(petit)
  await petit.waitForSelector('[data-consentement-note]')
  await petit.$eval('[data-partager-note]', (c) => c.click())
  await attendre(300)
  await capture(petit, '15-story-retouche-320')
  ok(await visible(petit, '[data-publier]') && await visible(petit, '[data-partager-note]') && !(await debordement(petit)), '320 × 568 : consentement et « Votre story » visibles, sans débordement')
  await petit.goto(`${BASE}/creer/publication`, { waitUntil: 'domcontentloaded' })
  await cameraPrete(petit)
  await petit.$eval('[data-declencheur]', (b) => b.click())
  await etape(petit, 'retouche')
  await petit.$eval('[data-suivant]', (b) => b.click())
  await etape(petit, 'details')
  await choisirPremiereRecette(petit)
  await attendre(300)
  await capture(petit, '16-publication-320')
  ok(await visible(petit, '[data-publier]') && !(await debordement(petit)), '320 × 568 : « Partager » visible, sans débordement')
  await petit.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' })
  await petit.waitForSelector('.fil-haut [data-creer]', { timeout: 30_000 })
  await petit.$eval('.fil-haut [data-creer]', (b) => b.click())
  await petit.waitForSelector('[data-panneau-creer]')
  await attendre(400)
  await capture(petit, '13-creer-320')
  ok(await visible(petit, '[data-panneau-creer] [data-creer="story"]'), '320 × 568 : panneau « Créer » entier')
  await petit.close()

  // ===== 1440 × 900 =====
  const ordi = await nouvellePage(1440, 900, chef)
  await ordi.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' })
  await ordi.waitForSelector('nav.cote a[href="/creer/publication"]', { timeout: 30_000 })
  await ordi.$eval('nav.cote a[href="/creer/publication"]', (a) => a.click())
  await cameraPrete(ordi)
  await attendre(300)
  await capture(ordi, '14-camera-1440')
  const largeur = await ordi.$eval('.viseur', (e) => e.getBoundingClientRect().width)
  ok(largeur <= 520 && await visible(ordi, '[data-declencheur]') && !(await debordement(ordi)), `ordinateur : appareil photo centré (${Math.round(largeur)} px), sans débordement`)
  await ordi.$eval('[data-mode="story"]', (b) => b.click())
  await (await ordi.$('#creer-fichier-galerie')).uploadFile(PHOTO)
  await etape(ordi, 'retouche')
  await choisirPremiereRecette(ordi)
  await ordi.waitForSelector('.sticker')
  await attendre(300)
  await capture(ordi, '15-story-retouche-1440')
  ok(await visible(ordi, '[data-publier]') && !(await debordement(ordi)), 'ordinateur : retouche de story entière')
  await ordi.goto(`${BASE}/creer/publication`, { waitUntil: 'domcontentloaded' })
  await cameraPrete(ordi)
  await ordi.$eval('[data-declencheur]', (b) => b.click())
  await etape(ordi, 'retouche')
  await capture(ordi, '16a-publication-apercu-1440')
  await ordi.$eval('[data-suivant]', (b) => b.click())
  await etape(ordi, 'details')
  await choisirPremiereRecette(ordi)
  await attendre(300)
  await capture(ordi, '16-publication-1440')
  ok(await visible(ordi, '[data-publier]') && !(await debordement(ordi)), 'ordinateur : « Partager » visible')
  await ordi.goto(`${BASE}/recette/${R}`, { waitUntil: 'domcontentloaded' })
  await ordi.waitForSelector('[data-partage-story]', { timeout: 60_000 })
  await ordi.$eval('.partage-story', (e) => e.scrollIntoView({ block: 'end' }))
  await attendre(500)
  await capture(ordi, '17-fiche-partage-1440')
  await ordi.close()
} catch (e) {
  echecs += 1
  console.error('ÉCHEC', e)
} finally {
  await navigateur.close()
  rmSync(TEMP, { recursive: true, force: true })
}
ok(erreursConsole.length === 0, `aucune erreur dans la console${erreursConsole.length ? ` : ${erreursConsole.slice(0, 3).join(' | ')}` : ''}`)
console.log(`\n${echecs ? `${echecs} échec(s)` : 'Tout est passé.'} Captures : ${SORTIE}`)
process.exit(echecs ? 1 : 0)
