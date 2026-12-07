// Essai du profil de la nouvelle application (étape 5, lot 5), dans un navigateur sans interface,
// contre le serveur local complet (base PostgreSQL jetable) :
//   rust/appli/outils/serveur-local.sh 4183 &      (après PROFILE=dev rust/appli/build.sh)
//   node rust/appli/outils/essai-profil.mjs [http://127.0.0.1:4183] [dossier des captures]
// Crée des comptes d’essai (uniquement sur cette base jetable) et vérifie par l’API puis à
// 390 × 844, 320 × 568 et 1440 × 900, en sombre et en clair : mon profil, modifier photo / nom /
// nom d’utilisateur / bio, profil d’un membre et d’un pays, suivre puis liste d’abonnés, bloquer
// (fil, commentaires, abonnements), signaler un compte, signalement traité par l’administrateur,
// paramètres sur une seule page.
import puppeteer from 'puppeteer-core'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { tmpdir } from 'node:os'
import { browserPath } from '../../../scripts/browser-path.mjs'

const BASE = (process.argv[2] ?? 'http://127.0.0.1:4183').replace(/\/+$/, '')
const SORTIE = process.argv[3] ?? 'rust/target/captures-profil'
const RACINE = new URL('../../../', import.meta.url).pathname
mkdirSync(SORTIE, { recursive: true })
const RUN = randomBytes(3).toString('hex')
const MDP = 'Mot-de-passe-essai-2026'
const ADMIN = 'admin-local@example.test'
let echecs = 0
const ok = (cond, message) => {
  console.log(`${cond ? 'ok  ' : 'ÉCHEC'} ${message}`)
  if (!cond) echecs += 1
}

async function api(chemin, { method = 'GET', json, compte, attendu } = {}) {
  const headers = {}
  if (method !== 'GET') headers.Origin = BASE
  if (json !== undefined) headers['Content-Type'] = 'application/json'
  if (compte) { headers.Cookie = compte.cookie; headers['X-CSRF-Token'] = compte.csrf }
  const r = await fetch(`${BASE}${chemin}`, { method, headers, body: json === undefined ? undefined : JSON.stringify(json) })
  const texte = await r.text()
  const corps = texte ? JSON.parse(texte) : null
  if (attendu !== undefined) return { corps, statut: r.status }
  if (!r.ok) throw new Error(`${method} ${chemin} → ${r.status} ${texte}`)
  return { corps, r }
}

function session(nom, corps, r) {
  const cookie = r.headers.get('set-cookie').split(';')[0]
  return { nom, id: corps.user.id, user: corps.user, revision: corps.revision ?? 0, csrf: corps.csrfToken, cookie }
}

async function inscrire(nom, email = `${nom.replace(/\W/g, '')}-${RUN}@example.test`) {
  const essai = await fetch(`${BASE}/api/auth/register`, { method: 'POST', headers: { Origin: BASE, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nom, email, password: MDP, intent: 'create' }) })
  if (essai.status === 409) {
    const { corps, r } = await api('/api/auth/login', { method: 'POST', json: { email, password: MDP } })
    return session(nom, corps, r)
  }
  const corps = await essai.json()
  if (!essai.ok) throw new Error(`inscription ${essai.status} ${JSON.stringify(corps)}`)
  return session(nom, corps, essai)
}

// Images d’essai : illustrations du dépôt recadrées (4:5 publication, 1:1 photo de profil).
function image(pays, rang, ratio, fichier) {
  const dossier = join(RACINE, 'public/recipe-illustrations', pays, '960')
  const source = join(dossier, readdirSync(dossier).sort()[rang])
  const script = `import sys,io,base64
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB'); w,h=im.size; r=float(sys.argv[2])
nw=min(w,int(h*r)); nh=int(nw/r); x=(w-nw)//2; y=(h-nh)//2; im=im.crop((x,y,x+nw,y+nh))
b=io.BytesIO(); im.save(b,'JPEG',quality=82); print(base64.b64encode(b.getvalue()).decode())`
  const b64 = execFileSync('python3', ['-I', '-c', script, source, String(ratio)]).toString().trim()
  if (fichier) writeFileSync(fichier, Buffer.from(b64, 'base64'))
  return `data:image/jpeg;base64,${b64}`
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
const deborde = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll('.defile')].some((d) => d.scrollWidth > d.clientWidth + 1))

// ---------- Données d’essai et routes du serveur ----------
const louis = await inscrire('Louis')
const marie = await inscrire('Marie')
const paul = await inscrire('Paul')
const admin = await inscrire('Administrateur', ADMIN)
const pseudoMarie = `marie.cuisine.${RUN}`
let r = await api('/api/v2/profil', { method: 'PUT', compte: marie, json: { username: `@${pseudoMarie.toUpperCase()}`, bio: 'Recettes du quotidien, souvent coréennes.' } })
ok(r.corps.username === pseudoMarie && r.corps.bio.startsWith('Recettes'), `PUT /api/v2/profil : nom d’utilisateur « ${r.corps.username} » et bio`)
r = await api('/api/v2/profil', { method: 'PUT', compte: paul, json: { username: pseudoMarie }, attendu: 409 })
ok(r.statut === 409, `nom d’utilisateur déjà pris : ${r.statut} « ${r.corps.error} »`)
r = await api('/api/v2/profil', { method: 'PUT', compte: paul, json: { username: 'cuisine.japon' }, attendu: 400 })
ok(r.statut === 400 && /réservé/.test(r.corps.error), `nom réservé aux comptes pays : ${r.statut} « ${r.corps.error} »`)
r = await api('/api/v2/profil/photo', { method: 'PUT', compte: marie, json: { photoDataUrl: image('kr', 205, 1) } })
ok(/^\/uploads\/.+\.jpg$/.test(r.corps.photoUrl), 'photo de profil carrée acceptée')
const photo = await fetch(`${BASE}${r.corps.photoUrl}`)
ok(photo.ok && photo.headers.get('content-type') === 'image/jpeg', 'photo de profil servie sous /uploads/')
r = await api('/api/v2/profil/photo', { method: 'PUT', compte: paul, json: { photoDataUrl: image('kr', 205, 9 / 16) }, attendu: 400 })
ok(r.statut === 400 && /carrée ou au format 4:5/.test(r.corps.error), `photo 9:16 refusée : « ${r.corps.error} »`)
const postsMarie = []
for (const [pays, rang] of [['kr', 10], ['kr', 120], ['jp', 33], ['dz', 70]]) {
  postsMarie.push((await api('/api/social/posts', { method: 'POST', compte: marie, json: { photoDataUrl: image(pays, rang, 4 / 5), caption: `Plat ${rang}` } })).corps.post)
  await attendre(20)
}
const postLouis = (await api('/api/social/posts', { method: 'POST', compte: louis, json: { photoDataUrl: image('th', 50, 4 / 5), caption: 'Mon pad thaï.' } })).corps.post
const postPaul = (await api('/api/social/posts', { method: 'POST', compte: paul, json: { photoDataUrl: image('cn', 60, 4 / 5), caption: 'Raviolis du dimanche.' } })).corps.post
await api('/api/social/follows', { method: 'POST', compte: paul, json: { target: `user:${marie.id}` } })
await api('/api/social/follows', { method: 'POST', compte: paul, json: { target: `user:${louis.id}` } })
await api('/api/social/follows', { method: 'POST', compte: marie, json: { target: 'country:JP' } })
await api('/api/social/comments', { method: 'POST', compte: paul, json: { target: `post:${postLouis.id}`, body: 'Commentaire de Paul.' } })
await api('/api/social/comments', { method: 'POST', compte: marie, json: { target: `post:${postLouis.id}`, body: 'Commentaire de Marie.' } })
r = await api(`/api/v2/profil?compte=${pseudoMarie}`)
ok(r.corps.id === marie.id && r.corps.posts === 4 && r.corps.followers === 1 && r.corps.following === 1 && r.corps.photoUrl, `GET /api/v2/profil par nom d’utilisateur : ${r.corps.posts} publications, ${r.corps.followers} abonné, ${r.corps.following} abonnement`)
r = await api('/api/v2/profil?compte=country:JP')
ok(r.corps.country === 'JP' && r.corps.followers >= 1, `profil pays : ${r.corps.followers} abonné(s)`)
r = await api(`/api/v2/abonnes?compte=user:${marie.id}&liste=abonnements`)
ok(r.corps.comptes.length === 1 && r.corps.comptes[0].target === 'country:JP', 'abonnements de Marie : le Japon')
r = await api(`/api/v2/comptes?q=${encodeURIComponent(`marie.cuisine.${RUN}`.slice(0, 16))}`, { compte: louis })
ok(r.corps.comptes.some((c) => c.id === marie.id), `recherche de comptes par nom d’utilisateur (${r.corps.comptes.length} résultat(s))`)

// ---------- Navigateur ----------
const navigateur = await puppeteer.launch({ executablePath: browserPath(), headless: true, args: ['--no-sandbox', '--disable-gpu'] })
const erreursConsole = []
async function nouvellePage(largeur, hauteur, compte, theme) {
  const ctx = await navigateur.createBrowserContext()
  const page = await ctx.newPage()
  page.on('pageerror', (e) => erreursConsole.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreursConsole.push(m.text()) })
  page.on('dialog', (d) => d.accept())
  await page.setViewport({ width: largeur, height: hauteur, deviceScaleFactor: 2, isMobile: largeur < 768, hasTouch: largeur < 768 })
  if (compte) await contexte(page, compte)
  if (theme) {
    if (!compte) await page.goto(`${BASE}/connexion`, { waitUntil: 'domcontentloaded' })
    await page.evaluate((t) => localStorage.setItem('cuisine.v2.theme', t), theme)
  }
  return page
}
const texte = (page, sel) => page.$eval(sel, (e) => e.textContent.trim())
const attendreProfil = (page, cible) => page.waitForFunction((c) => document.querySelector(`[data-profil="${c}"] .profil-chiffres`), { timeout: 60_000 }, cible)

try {
  // Mon profil, puis Modifier le profil (photo, nom d’utilisateur, bio).
  const page = await nouvellePage(390, 844, louis)
  await page.goto(`${BASE}/profil`, { waitUntil: 'domcontentloaded' })
  await attendreProfil(page, `user:${louis.id}`)
  await page.waitForSelector('[data-grille="publications"] .profil-tuile img')
  ok((await page.$eval('[data-abonnes]', (e) => e.dataset.abonnes)) === '1', 'mon profil : 1 abonné (Paul)')
  await page.click('[data-modifier-profil]')
  await page.waitForSelector('[data-modifier-photo] input[type=file]')
  await page.waitForFunction(() => document.querySelector('input[name=username]').value.length > 0)
  ok((await page.$eval('input[name=username]', (e) => e.value)) === 'louis', 'nom d’utilisateur proposé à partir du nom')
  const fichier = join(tmpdir(), `profil-essai-${RUN}.jpg`)
  image('th', 50, 1.3, fichier)
  const champ = await page.$('[data-modifier-photo] input[type=file]')
  await champ.uploadFile(fichier)
  await page.waitForSelector('.modifier-photo .avatar.photo', { timeout: 30_000 })
  ok(true, 'photo choisie, recadrée au carré dans le navigateur et envoyée')
  const pseudoLouis = `louis.${RUN}`
  await page.$eval('input[name=username]', (e) => { e.value = '' })
  await page.type('input[name=username]', pseudoLouis)
  await page.type('textarea[name=bio]', 'Cuisine du monde à la maison, Genève.')
  await capture(page, '31-modifier-profil-390')
  await page.click('[data-ok]')
  await page.waitForFunction((p) => document.querySelector('.profil-barre .pseudo')?.textContent === p, { timeout: 20_000 }, pseudoLouis)
  await page.waitForSelector('.profil-tete .avatar.photo')
  ok((await texte(page, '.profil-bio')) === 'Cuisine du monde à la maison, Genève.', 'profil enregistré : pseudo, bio et photo affichés')
  r = await api(`/api/v2/profil?compte=${pseudoLouis}`)
  ok(r.corps.id === louis.id && r.corps.photoUrl, 'serveur : nom d’utilisateur et photo enregistrés')
  await attendre(500)
  await capture(page, '17-profil-390')
  await page.click('[data-enregistrements]')
  await page.waitForSelector('.profil-vide')
  ok((await texte(page, '.profil-vide b')) === 'Enregistrer', 'onglet enregistrements (aucun favori)')

  // Profil d’un membre : suivre, puis liste d’abonnés.
  await page.goto(`${BASE}/u/${pseudoMarie}`, { waitUntil: 'domcontentloaded' })
  await attendreProfil(page, `user:${marie.id}`)
  await page.waitForSelector('[data-grille="publications"] .profil-tuile img')
  ok((await page.$$('[data-grille="publications"] a.profil-tuile')).length === 4, 'profil de Marie : 4 publications dans la grille')
  await attendre(600)
  await capture(page, '18-profil-membre-390')
  await page.click('[data-suivre-profil]')
  await page.waitForFunction(() => document.querySelector('[data-suivre-profil]')?.getAttribute('aria-pressed') === 'true')
  await page.waitForFunction(() => document.querySelector('[data-abonnes]')?.dataset.abonnes === '2')
  await attendre(400)
  r = await api('/api/social/follows', { compte: louis })
  ok(r.corps.following.includes(`user:${marie.id}`), 'Suivre : abonnement enregistré, 2 abonnés affichés')
  await page.click('[data-abonnes]')
  await page.waitForSelector(`[data-liste="abonnes"] [data-compte="user:${louis.id}"]`)
  const noms = await page.$$eval('[data-liste="abonnes"] .tx b', (l) => l.map((x) => x.textContent))
  ok(noms.includes(pseudoLouis) && noms.length === 2, `liste d’abonnés : ${noms.join(', ')}`)
  await capture(page, '18b-abonnes-390')
  await page.click('.listes-onglets button:nth-child(2)')
  await page.waitForSelector('[data-liste="abonnements"] [data-compte="country:JP"]')
  ok(true, 'onglet abonnements : cuisine.japon')
  // Un nom de la liste mène au profil.
  await page.click('[data-liste="abonnements"] [data-compte="country:JP"] .tx')
  await attendreProfil(page, 'country:JP')
  await page.waitForSelector('[data-grille="pays"] .profil-tuile img')
  const tuiles = (await page.$$('[data-grille="pays"] .profil-tuile')).length
  const titre = await texte(page, '.profil-barre .pseudo')
  ok(titre === 'cuisine.japon' && tuiles >= 30 && (await texte(page, '.profil-nom')) === 'Cuisine japonaise', `profil pays : ${titre}, ${tuiles} tuiles, « Cuisine japonaise »`)
  await attendre(800)
  await capture(page, '19-profil-pays-390')

  // Bloquer Paul : abonnements retirés, fil et commentaires filtrés, plus d’abonnement possible.
  await page.goto(`${BASE}/u/${paul.id}`, { waitUntil: 'domcontentloaded' })
  await attendreProfil(page, `user:${paul.id}`)
  await page.click('[data-options-profil]')
  await page.waitForSelector('[data-bloquer]')
  await capture(page, '18c-options-membre-390')
  await page.click('[data-bloquer]')
  await page.waitForSelector('[data-debloquer]')
  await attendre(400)
  r = await api('/api/v2/blocages', { compte: louis })
  ok(r.corps.comptes.length === 1 && r.corps.comptes[0].id === paul.id, 'Bloquer : compte bloqué au serveur')
  r = await api('/api/social/follows', { compte: paul })
  ok(!r.corps.following.includes(`user:${louis.id}`), 'Paul ne suit plus Louis')
  r = await api('/api/social/follows', { method: 'POST', compte: paul, json: { target: `user:${louis.id}` }, attendu: 403 })
  ok(r.statut === 403, `Paul ne peut plus suivre Louis : ${r.statut} « ${r.corps.error} »`)
  r = await api('/api/v2/fil?limit=50', { compte: louis })
  ok(!r.corps.posts.some((p) => p.authorId === paul.id), 'fil de Louis sans les publications de Paul')
  r = await api(`/api/v2/profil?compte=user:${louis.id}`, { compte: paul, attendu: 404 })
  ok(r.statut === 404, 'le profil de Louis est introuvable pour Paul')
  await capture(page, '18d-bloque-390')
  await page.goto(`${BASE}/p/${postLouis.id}`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('[data-commenter]')
  await page.$eval('[data-commenter]', (b) => b.click())
  await page.waitForSelector('.feuille [data-commentaire]')
  await attendre(400)
  const corps = await page.$$eval('.feuille [data-commentaire] .corps', (l) => l.map((x) => x.textContent))
  ok(corps.length === 1 && corps[0] === 'Commentaire de Marie.', `commentaires sans ceux de Paul : ${corps.join(' | ')}`)
  // Le nom d’un commentaire mène au profil.
  await page.$eval('.feuille [data-commentaire] .nom-profil', (b) => b.click())
  await attendreProfil(page, `user:${marie.id}`)
  ok(true, 'nom d’un commentaire → profil de Marie')

  // Signaler le compte de Marie (motif), depuis son profil.
  await page.waitForSelector('[data-options-profil]')
  await page.$eval('[data-options-profil]', (b) => b.click())
  await page.waitForSelector('[data-signaler-compte]')
  await page.$eval('[data-signaler-compte]', (b) => b.click())
  await page.waitForSelector('[data-motif="spam"]')
  await page.$eval('[data-motif="spam"]', (b) => b.click())
  await attendre(600)
  r = await api('/api/social/reports', { compte: louis })
  ok(r.corps.targets.includes(`user:${marie.id}`), 'Signaler : compte signalé')
  await api('/api/social/reports', { method: 'POST', compte: louis, json: { target: `post:${postsMarie[0].id}`, reason: 'inapproprie' } })

  // Paramètres sur une seule page (membre : pas de « Signalements »).
  await page.goto(`${BASE}/parametres`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('[data-comptes-bloques]')
  await attendre(800)
  ok(!(await page.$('[data-signalements]')), 'paramètres d’un membre : pas de « Signalements »')
  await capture(page, '30-parametres-390')
  await page.click('[data-comptes-bloques]')
  await page.waitForSelector(`[data-bloque="${paul.id}"]`)
  await capture(page, '30b-comptes-bloques-390')
  await page.$eval(`[data-bloque="${paul.id}"] button`, (b) => b.click())
  await page.waitForFunction(() => !document.querySelector('[data-bloque]'))
  await attendre(400)
  r = await api('/api/v2/blocages', { compte: louis })
  ok(r.corps.comptes.length === 0, 'Débloquer depuis les paramètres')
  ok(!(await deborde(page)), '390 × 844 sans débordement (paramètres)')
  await page.close()

  // Administrateur : signalements, retirer la publication, garder le compte.
  const adm = await nouvellePage(390, 844, admin)
  await adm.goto(`${BASE}/parametres`, { waitUntil: 'domcontentloaded' })
  await adm.waitForSelector('[data-signalements]', { timeout: 30_000 })
  ok(true, 'paramètres de l’administrateur : « Signalements »')
  await adm.click('[data-signalements]')
  await adm.waitForSelector(`[data-signalement="post:${postsMarie[0].id}"]`)
  await adm.waitForSelector(`[data-signalement="user:${marie.id}"]`)
  await attendre(500)
  await capture(adm, '32-moderation-390')
  ok(!(await adm.$(`[data-signalement="user:${marie.id}"] [data-retirer]`)), 'un compte se garde mais ne se retire pas d’ici')
  await adm.click(`[data-signalement="post:${postsMarie[0].id}"] [data-retirer]`)
  await adm.waitForFunction((c) => !document.querySelector(`[data-signalement="${c}"]`), {}, `post:${postsMarie[0].id}`)
  r = await api(`/api/v2/publications/${postsMarie[0].id}`, { attendu: 404 })
  ok(r.statut === 404, 'Retirer : la publication n’existe plus')
  await adm.click(`[data-signalement="user:${marie.id}"] [data-garder]`)
  await adm.waitForFunction((c) => !document.querySelector(`[data-signalement="${c}"]`), {}, `user:${marie.id}`)
  ok(true, 'Garder : signalement du compte traité')
  await adm.close()

  // Thème clair (maquettes 56 et 57).
  const clair = await nouvellePage(390, 844, louis, 'clair')
  await clair.goto(`${BASE}/profil`, { waitUntil: 'domcontentloaded' })
  await attendreProfil(clair, `user:${louis.id}`)
  await clair.waitForSelector('[data-grille="publications"] .profil-tuile img')
  await attendre(800)
  await capture(clair, '56-profil-clair-390')
  await clair.goto(`${BASE}/parametres`, { waitUntil: 'domcontentloaded' })
  await clair.waitForSelector('[data-comptes-bloques]')
  await attendre(500)
  await capture(clair, '57-parametres-clair-390')
  await clair.goto(`${BASE}/u/${pseudoMarie}`, { waitUntil: 'domcontentloaded' })
  await attendreProfil(clair, `user:${marie.id}`)
  await attendre(800)
  await capture(clair, '18-profil-membre-clair-390')
  await clair.close()

  // Petit téléphone et ordinateur, en sombre et en clair : aucun débordement.
  for (const [l, h] of [[320, 568], [1440, 900]]) {
    for (const theme of ['sombre', 'clair']) {
      const p = await nouvellePage(l, h, louis, theme)
      for (const [chemin, cible, nom] of [['/profil', `user:${louis.id}`, '17-profil'], [`/u/${pseudoMarie}`, `user:${marie.id}`, '18-profil-membre'], ['/u/cuisine.japon', 'country:JP', '19-profil-pays']]) {
        await p.goto(`${BASE}${chemin}`, { waitUntil: 'domcontentloaded' })
        await attendreProfil(p, cible)
        await p.waitForSelector('.profil-grille .profil-tuile img', { timeout: 30_000 })
        await attendre(700)
        await capture(p, `${nom}-${theme}-${l}`)
        ok(!(await deborde(p)), `${nom} ${l} × ${h} (${theme}) sans débordement`)
      }
      await p.goto(`${BASE}/parametres`, { waitUntil: 'domcontentloaded' })
      await p.waitForSelector('[data-comptes-bloques]')
      await attendre(500)
      await capture(p, `30-parametres-${theme}-${l}`)
      ok(!(await deborde(p)), `paramètres ${l} × ${h} (${theme}) sans débordement`)
      await p.goto(`${BASE}/profil/modifier`, { waitUntil: 'domcontentloaded' })
      await p.waitForFunction(() => document.querySelector('input[name=username]')?.value.length > 0)
      await capture(p, `31-modifier-profil-${theme}-${l}`)
      ok(!(await deborde(p)), `modifier le profil ${l} × ${h} (${theme}) sans débordement`)
      await p.close()
    }
  }

  // Sans compte : invitation à se connecter.
  const visiteur = await nouvellePage(390, 844)
  await visiteur.goto(`${BASE}/profil`, { waitUntil: 'domcontentloaded' })
  await visiteur.waitForSelector('.profil-invite a[href="/connexion"]', { timeout: 30_000 })
  ok(true, 'sans compte : invitation à se connecter')
  await capture(visiteur, '17b-profil-sans-compte-390')
  await visiteur.goto(`${BASE}/u/${pseudoMarie}`, { waitUntil: 'domcontentloaded' })
  await attendreProfil(visiteur, `user:${marie.id}`)
  await visiteur.click('[data-suivre-profil]')
  await visiteur.waitForSelector('.feuille .invite')
  ok(true, 'sans compte : « Suivre » invite à se connecter')
  await visiteur.close()
} catch (e) {
  echecs += 1
  console.error('ÉCHEC', e)
} finally {
  await navigateur.close()
}
ok(erreursConsole.length === 0, `aucune erreur dans la console${erreursConsole.length ? ` : ${erreursConsole.slice(0, 3).join(' | ')}` : ''}`)
console.log(`\n${echecs ? `${echecs} échec(s)` : 'Tout est passé.'} Captures : ${SORTIE}`)
process.exit(echecs ? 1 : 0)
