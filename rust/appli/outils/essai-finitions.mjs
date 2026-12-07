// Essai des finitions de l’étape 5, dans un navigateur sans interface, contre le serveur local
// complet (base PostgreSQL jetable) :
//   rust/appli/outils/serveur-local.sh 4186 &      (après rust/appli/build.sh)
//   node rust/appli/outils/essai-finitions.mjs [http://127.0.0.1:4186] [dossier des captures]
// Crée des comptes d’essai (uniquement sur cette base jetable) et vérifie :
// 1. photos de profil partout : routes nouvelles (`/api/v2/fil`, `/api/v2/publications/<id>`,
//    `/api/v2/stories`, `/api/v2/commentaires`, `/api/v2/activite`) avec la photo de l’auteur, routes
//    existantes inchangées, puis dans le fil, les stories, les commentaires et les notifications ;
//    l’initiale reste pour un compte sans photo ;
// 2. recherche de comptes et de pays dans Explorer (maquette 20) ;
// 3. recette liée gardée dans l’adresse de création (`/creer/<genre>?recette=<id>`).
// À 390 × 844, 320 × 568 et 1440 × 900.
import puppeteer from 'puppeteer-core'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { tmpdir } from 'node:os'
import { browserPath } from '../../../scripts/browser-path.mjs'

const BASE = (process.argv[2] ?? 'http://127.0.0.1:4186').replace(/\/+$/, '')
const SORTIE = process.argv[3] ?? 'rust/target/captures-finitions'
const RACINE = new URL('../../../', import.meta.url).pathname
mkdirSync(SORTIE, { recursive: true })
const RUN = randomBytes(3).toString('hex')
const MDP = 'Mot-de-passe-essai-2026'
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

async function inscrire(nom) {
  const email = `${nom.replace(/\W/g, '')}-${RUN}@example.test`.toLowerCase()
  const { corps, r } = await api('/api/auth/register', { method: 'POST', json: { name: nom, email, password: MDP, intent: 'create' } })
  const cookie = r.headers.get('set-cookie').split(';')[0]
  return { nom, id: corps.user.id, user: corps.user, revision: corps.revision ?? 0, csrf: corps.csrfToken, cookie }
}

// Images d’essai : illustrations du dépôt recadrées (1:1 profil, 4:5 publication, 9:16 story).
function image(pays, rang, ratio) {
  const dossier = join(RACINE, 'public/recipe-illustrations', pays, '960')
  const source = join(dossier, readdirSync(dossier).sort()[rang])
  const script = `import sys,io,base64
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB'); w,h=im.size; r=float(sys.argv[2])
nw=min(w,int(h*r)); nh=int(nw/r); x=(w-nw)//2; y=(h-nh)//2; im=im.crop((x,y,x+nw,y+nh))
b=io.BytesIO(); im.save(b,'JPEG',quality=82); print(base64.b64encode(b.getvalue()).decode())`
  return `data:image/jpeg;base64,${execFileSync('python3', ['-I', '-c', script, source, String(ratio)]).toString().trim()}`
}
const idRecette = (pays, rang) => readdirSync(join(RACINE, 'public/recipe-illustrations', pays, '960')).sort()[rang].replace(/-[0-9a-f]{12}\.webp$/, '')

// Photo de la « photothèque » pour la création.
const TEMP = mkdtempSync(join(tmpdir(), 'essai-finitions-'))
const PHOTO = join(TEMP, 'plat.jpg')
execFileSync('python3', ['-I', '-c', `import sys
from PIL import Image
Image.open(sys.argv[1]).convert('RGB').resize((1200, 1500)).save(sys.argv[2], 'JPEG', quality=88)`,
join(RACINE, 'public/recipe-illustrations/th/960', readdirSync(join(RACINE, 'public/recipe-illustrations/th/960')).sort()[40]), PHOTO])

async function contexte(page, compte) {
  await page.setCookie({ name: '__Host-cuisine_session', value: compte.cookie.split('=')[1], url: BASE, path: '/', secure: true, httpOnly: true, sameSite: 'Strict' })
  await page.goto(`${BASE}/connexion`, { waitUntil: 'domcontentloaded' })
  await page.evaluate((c) => {
    localStorage.setItem('cuisine.account.context.v1', JSON.stringify({ userId: c.id, revision: c.revision, csrfToken: c.csrf, serverSnapshot: c.user }))
  }, compte)
}

const attendre = (ms) => new Promise((r) => setTimeout(r, ms))
const capture = (page, nom) => page.screenshot({ path: join(SORTIE, `${nom}.png`) })
const deborde = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll('.defile, .grille')].some((d) => d.scrollWidth > d.clientWidth + 1))
// Fond d’un rond d’avatar : l’adresse de la photo, sinon rien.
const fond = (page, sel) => page.$eval(sel, (e) => getComputedStyle(e).backgroundImage)
const aPhoto = async (page, sel, url) => (await fond(page, sel)).includes(url)

// ---------- Données d’essai ----------
const louis = await inscrire('Louis')
const marie = await inscrire('Marie')
const paul = await inscrire(`Paul ${RUN}`)
const pseudoMarie = `marie.finitions.${RUN}`
await api('/api/v2/profil', { method: 'PUT', compte: marie, json: { username: pseudoMarie, bio: 'Cuisine coréenne du quotidien.' } })
const photoMarie = (await api('/api/v2/profil/photo', { method: 'PUT', compte: marie, json: { photoDataUrl: image('kr', 205, 1) } })).corps.photoUrl
const photoLouis = (await api('/api/v2/profil/photo', { method: 'PUT', compte: louis, json: { photoDataUrl: image('jp', 400, 1) } })).corps.photoUrl
ok(/^\/uploads\//.test(photoMarie) && /^\/uploads\//.test(photoLouis), 'photos de profil de Marie et Louis enregistrées ; Paul n’en a pas')
const postMarie = (await api('/api/social/posts', { method: 'POST', compte: marie, json: { photoDataUrl: image('kr', 10, 4 / 5), caption: 'Bibimbap du soir.' } })).corps.post
await attendre(20)
const postPaul = (await api('/api/social/posts', { method: 'POST', compte: paul, json: { photoDataUrl: image('cn', 60, 4 / 5), caption: 'Raviolis.' } })).corps.post
await attendre(20)
const postLouis = (await api('/api/social/posts', { method: 'POST', compte: louis, json: { photoDataUrl: image('th', 50, 4 / 5), caption: 'Mon pad thaï.' } })).corps.post
const storyMarie = (await api('/api/social/stories', { method: 'POST', compte: marie, json: { photoDataUrl: image('kr', 30, 9 / 16), caption: 'En cuisine' } })).corps.story
await api('/api/social/stories', { method: 'POST', compte: paul, json: { photoDataUrl: image('cn', 30, 9 / 16), caption: 'Vapeur' } })
await api('/api/social/follows', { method: 'POST', compte: louis, json: { target: `user:${marie.id}` } })
await api('/api/social/follows', { method: 'POST', compte: marie, json: { target: `user:${louis.id}` } })
await api('/api/social/likes', { method: 'POST', compte: marie, json: { target: `post:${postLouis.id}` } })
await api('/api/social/comments', { method: 'POST', compte: marie, json: { target: `post:${postLouis.id}`, body: 'Superbe, Louis !' } })
await attendre(20)
await api('/api/social/comments', { method: 'POST', compte: paul, json: { target: `post:${postLouis.id}`, body: 'Recette ?' } })

// ---------- 1. Routes nouvelles avec la photo de l’auteur ; routes existantes inchangées ----------
{
  let r = await api('/api/v2/fil?limit=50', { compte: louis })
  const pm = r.corps.posts.find((p) => p.id === postMarie.id)
  const pp = r.corps.posts.find((p) => p.id === postPaul.id)
  ok(pm?.authorPhotoUrl === photoMarie && pm?.authorUsername === pseudoMarie, 'GET /api/v2/fil : photo et nom d’utilisateur de l’autrice')
  ok(pp && pp.authorPhotoUrl === null && pp.authorUsername === null, 'GET /api/v2/fil : sans photo → null')
  r = await api(`/api/v2/publications/${postMarie.id}`)
  ok(r.corps.post.authorPhotoUrl === photoMarie, 'GET /api/v2/publications/<id> : photo de l’autrice')
  r = await api('/api/v2/stories')
  const sm = r.corps.stories.find((s) => s.id === storyMarie.id)
  ok(sm?.authorPhotoUrl === photoMarie && r.corps.stories.some((s) => s.authorId === paul.id && s.authorPhotoUrl === null), 'GET /api/v2/stories : photo, ou null sans photo')
  r = await api(`/api/v2/commentaires?target=${encodeURIComponent(`post:${postLouis.id}`)}`)
  const cm = r.corps.comments.find((c) => c.authorId === marie.id)
  const cp = r.corps.comments.find((c) => c.authorId === paul.id)
  ok(cm?.authorPhotoUrl === photoMarie && cp?.authorPhotoUrl === null && r.corps.hasMore === false, 'GET /api/v2/commentaires : photo des auteurs')
  r = await api('/api/v2/activite', { compte: louis })
  const am = r.corps.activity.filter((a) => a.actorId === marie.id)
  ok(am.length === 3 && am.every((a) => a.actorPhotoUrl === photoMarie && a.actorUsername === pseudoMarie), `GET /api/v2/activite : ${am.map((a) => a.type).join(', ')} de Marie avec sa photo`)
  r = await api('/api/v2/activite', { attendu: 401 })
  ok(r.statut === 401, 'GET /api/v2/activite sans session : 401')
  r = await api('/api/v2/stories', { method: 'POST', json: {}, attendu: 405 })
  ok(r.statut === 405, 'POST /api/v2/stories : 405')
  // Routes existantes : exactement la forme d’avant (pas de champ ajouté).
  const sansProfil = (o) => !('authorPhotoUrl' in o) && !('authorUsername' in o) && !('actorPhotoUrl' in o)
  const existants = [
    ...(await api('/api/social/stories')).corps.stories,
    ...(await api(`/api/social/comments?target=${encodeURIComponent(`post:${postLouis.id}`)}`)).corps.comments,
    ...(await api('/api/social/activity', { compte: louis })).corps.activity,
    ...(await api(`/api/social/posts?author=${marie.id}`)).corps.posts,
  ]
  ok(existants.length > 5 && existants.every(sansProfil), 'routes existantes inchangées (stories, commentaires, activité, publications)')
}

// ---------- Navigateur ----------
const navigateur = await puppeteer.launch({ executablePath: browserPath(), headless: true, args: ['--no-sandbox', '--disable-gpu'] })
const erreursConsole = []
async function nouvellePage(largeur, hauteur, compte) {
  const ctx = await navigateur.createBrowserContext()
  const page = await ctx.newPage()
  page.on('pageerror', (e) => erreursConsole.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreursConsole.push(m.text()) })
  page.on('dialog', (d) => d.accept())
  await page.setViewport({ width: largeur, height: hauteur, deviceScaleFactor: 2, isMobile: largeur < 768, hasTouch: largeur < 768 })
  if (compte) await contexte(page, compte)
  return page
}
const FORMATS = [[390, 844, 'telephone'], [320, 568, 'petit'], [1440, 900, 'ordinateur']]

try {
  for (const [l, h, nom] of FORMATS) {
    const page = await nouvellePage(l, h, louis)
    const tel = nom === 'telephone'

    // ----- 1. Fil et rangée de stories -----
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector(`[data-cible="post:${postMarie.id}"] .ph [data-photo-profil]`, { timeout: 60_000 })
    ok(await aPhoto(page, `[data-cible="post:${postMarie.id}"] .ph [data-photo-profil]`, photoMarie), `${nom} : fil, photo de Marie dans l’en-tête de sa publication`)
    const initialePaul = await page.$eval(`[data-cible="post:${postPaul.id}"] .ph i`, (e) => ({ t: e.textContent.trim(), photo: e.hasAttribute('data-photo-profil') }))
    ok(initialePaul.t === 'P' && !initialePaul.photo, `${nom} : fil, initiale « ${initialePaul.t} » pour Paul (sans photo)`)
    await page.waitForSelector(`[data-groupe="user-${marie.id}"] i[data-photo-profil]`, { timeout: 30_000 })
    ok(await aPhoto(page, `[data-groupe="user-${marie.id}"] i[data-photo-profil]`, photoMarie), `${nom} : rangée de stories, photo de Marie`)
    ok((await page.$eval(`[data-groupe="user-${paul.id}"] i`, (e) => e.textContent.trim())) === 'P', `${nom} : rangée de stories, initiale de Paul`)
    await page.waitForSelector('[data-votre-story] i[data-photo-profil]', { timeout: 30_000 })
    ok(await aPhoto(page, '[data-votre-story] i[data-photo-profil]', photoLouis), `${nom} : « Votre story » avec ma photo`)
    if (nom === 'ordinateur') {
      ok(await aPhoto(page, '.moi-cote .av[data-photo-profil]', photoLouis), 'ordinateur : colonne de droite avec ma photo')
    }
    ok(!(await deborde(page)), `${nom} : accueil sans débordement`)
    await capture(page, `${nom}-1-fil`)

    // ----- Commentaires (publication de Louis) -----
    await page.goto(`${BASE}/p/${postLouis.id}`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('[data-commenter]', { timeout: 30_000 })
    await page.$eval('[data-commenter]', (b) => b.click())
    await page.waitForSelector('[data-commentaire] .av', { timeout: 30_000 })
    const lignes = await page.$$eval('[data-commentaire]', (ls) => ls.map((x) => {
      const av = x.querySelector('.av')
      return { nom: x.querySelector('.nom-profil').textContent.trim(), photo: av.hasAttribute('data-photo-profil'), fond: getComputedStyle(av).backgroundImage, texte: av.textContent.trim() }
    }))
    const lm = lignes.find((x) => x.nom === 'Marie')
    const lp = lignes.find((x) => x.nom.startsWith('Paul'))
    ok(lm?.photo && lm.fond.includes(photoMarie) && lm.texte === '', `${nom} : commentaire de Marie avec sa photo`)
    ok(lp && !lp.photo && lp.texte === 'P', `${nom} : commentaire de Paul avec l’initiale`)
    ok(await aPhoto(page, '.composer .av[data-photo-profil]', photoLouis), `${nom} : champ « Ajouter un commentaire » avec ma photo`)
    await capture(page, `${nom}-2-commentaires`)

    // ----- Story de Marie -----
    await page.goto(`${BASE}/stories/user-${marie.id}`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.story-tete .mini img[data-photo-profil]', { timeout: 30_000 })
    ok((await page.$eval('.story-tete .mini img[data-photo-profil]', (i) => i.getAttribute('src'))) === photoMarie, `${nom} : visionneuse de story, photo de Marie`)
    await capture(page, `${nom}-3-story`)

    // ----- Notifications -----
    await page.goto(`${BASE}/notifications`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.notification .av', { timeout: 30_000 })
    const notes = await page.$$eval('.notification', (ns) => ns.map((n) => {
      const a = n.querySelector('.av')
      return { nom: n.querySelector('.nom-profil').textContent.trim(), photo: a.hasAttribute('data-photo-profil'), fond: getComputedStyle(a).backgroundImage, texte: a.textContent.trim() }
    }))
    const deMarie = notes.filter((n) => n.nom === 'Marie')
    const dePaul = notes.filter((n) => n.nom.startsWith('Paul'))
    ok(deMarie.length === 3 && deMarie.every((n) => n.photo && n.fond.includes(photoMarie)), `${nom} : ${deMarie.length} notifications de Marie avec sa photo`)
    ok(dePaul.length === 1 && !dePaul[0].photo && dePaul[0].texte === 'P', `${nom} : notification de Paul avec l’initiale`)
    ok(!(await deborde(page)), `${nom} : notifications sans débordement`)
    await capture(page, `${nom}-4-notifications`)

    // ----- 2. Recherche de comptes et de pays dans Explorer -----
    await page.goto(`${BASE}/explorer`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.explorer input[type=search]', { timeout: 30_000 })
    ok(!(await page.$('[data-onglet-recherche]')), `${nom} : Explorer sans recherche, pas d’onglets`)
    // Nom d’utilisateur complet : la correspondance exacte passe en tête (la base garde les essais précédents).
    await page.type('.explorer input[type=search]', `@${pseudoMarie}`)
    await page.waitForSelector(`[data-apercu-comptes] [data-compte="user:${marie.id}"]`, { timeout: 30_000 })
    ok(await aPhoto(page, `[data-apercu-comptes] [data-compte="user:${marie.id}"] .avatar.photo`, photoMarie), `${nom} : « @${pseudoMarie} » → Marie au-dessus des recettes, avec sa photo`)
    const onglets = await page.$$eval('[data-onglet-recherche]', (bs) => bs.map((b) => `${b.textContent}${b.getAttribute('aria-selected') === 'true' ? '*' : ''}`))
    ok(onglets.join(' ') === 'Recettes* Comptes Pays', `${nom} : onglets ${onglets.join(' / ')}`)
    await page.$eval('[data-onglet-recherche="Comptes"]', (b) => b.click())
    await page.waitForSelector(`[data-resultats="comptes"] [data-compte="user:${marie.id}"]`)
    const ligneMarie = await page.$eval(`[data-resultats="comptes"] [data-compte="user:${marie.id}"]`, (d) => d.querySelector('.tx').textContent)
    ok(ligneMarie.includes(pseudoMarie) && ligneMarie.includes('Marie'), `${nom} : onglet Comptes, « ${pseudoMarie} » et son nom`)
    await capture(page, `${nom}-5-recherche-comptes`)
    // Ouvrir le profil depuis le résultat.
    await page.$eval(`[data-resultats="comptes"] [data-compte="user:${marie.id}"] a.tx`, (a) => a.click())
    await page.waitForFunction((p) => location.pathname === `/u/${p}`, { timeout: 10_000 }, pseudoMarie)
    await page.waitForSelector(`[data-profil="user:${marie.id}"] .profil-chiffres`, { timeout: 30_000 })
    ok(true, `${nom} : résultat → profil /u/${pseudoMarie}`)
    await page.goBack()
    await page.waitForSelector('[data-resultats="comptes"]', { timeout: 10_000 })
    ok(true, `${nom} : retour : recherche et onglet « Comptes » gardés`)
    // Suivre depuis la recherche (Paul, sans photo : initiale).
    await page.$eval('.explorer input[type=search]', (i) => { i.select() })
    await page.type('.explorer input[type=search]', `Paul ${RUN}`)
    await page.waitForSelector(`[data-resultats="comptes"] [data-compte="user:${paul.id}"] .avatar.lettre`, { timeout: 30_000 })
    if (tel) {
      await page.waitForFunction((c) => document.querySelector(`[data-suivre="${c}"]`)?.textContent === 'Suivre', { timeout: 10_000 }, `user:${paul.id}`)
      await page.$eval(`[data-suivre="user:${paul.id}"]`, (b) => b.click())
      await page.waitForFunction((c) => document.querySelector(`[data-suivre="${c}"]`)?.textContent === 'Abonné(e)', { timeout: 10_000 }, `user:${paul.id}`)
      // Le bouton change tout de suite (mise à jour optimiste) ; le serveur suit.
      let suivis = []
      for (let i = 0; i < 25 && !suivis.includes(`user:${paul.id}`); i += 1) {
        await attendre(200)
        suivis = (await api('/api/social/follows', { compte: louis })).corps.following
      }
      ok(suivis.includes(`user:${paul.id}`), 'Suivre depuis la recherche : abonnement enregistré')
    }
    // Pays : accents ignorés, comptes officiels, ouverture du profil pays.
    await page.$eval('.explorer input[type=search]', (i) => { i.select() })
    await page.type('.explorer input[type=search]', 'coree')
    await page.$eval('[data-onglet-recherche="Pays"]', (b) => b.click())
    await page.waitForSelector('[data-resultats="pays"] [data-compte="country:KR"]', { timeout: 30_000 })
    const kr = await page.$eval('[data-resultats="pays"] [data-compte="country:KR"]', (d) => ({ t: d.querySelector('.tx').textContent, drapeau: getComputedStyle(d.querySelector('.avatar')).backgroundImage }))
    ok(kr.t.includes('cuisine.coree_du_sud') && kr.t.includes('Corée du Sud') && kr.drapeau.includes('/flags/kr.svg'), `${nom} : « coree » → onglet Pays, cuisine.coree_du_sud avec son drapeau`)
    await capture(page, `${nom}-6-recherche-pays`)
    await page.$eval('[data-resultats="pays"] [data-compte="country:KR"] a.tx', (a) => a.click())
    await page.waitForFunction(() => location.pathname === '/u/cuisine.coree_du_sud', { timeout: 10_000 })
    await page.waitForSelector('[data-profil="country:KR"] .profil-chiffres', { timeout: 30_000 })
    ok(true, `${nom} : pays → profil /u/cuisine.coree_du_sud`)
    await page.goBack()
    // Recettes : la grille reste principale, les comptes trouvés au-dessus.
    await page.waitForSelector('[data-onglet-recherche="Recettes"]', { timeout: 10_000 })
    await page.$eval('[data-onglet-recherche="Recettes"]', (b) => b.click())
    await page.$eval('.explorer input[type=search]', (i) => { i.select() })
    await page.type('.explorer input[type=search]', 'japon')
    await page.waitForSelector('[data-apercu-comptes] [data-compte="country:JP"]', { timeout: 30_000 })
    await page.waitForFunction(() => document.querySelectorAll('#grille a.tile').length > 3, { timeout: 60_000 })
    const disposition = await page.evaluate(() => {
      const apercu = document.querySelector('[data-apercu-comptes]').getBoundingClientRect()
      const tuile = document.querySelector('#grille a.tile').getBoundingClientRect()
      return { sousApercu: tuile.top >= apercu.bottom - 1, tuiles: document.querySelectorAll('#grille a.tile').length }
    })
    ok(disposition.sousApercu && disposition.tuiles > 3, `${nom} : « japon » → cuisine.japon au-dessus de la grille de recettes (${disposition.tuiles} tuiles affichées)`)
    // Défilement : la grille fenêtrée affiche toujours des tuiles sous l’aperçu.
    await page.$eval('#grille', (g) => { g.scrollTop = 2000 })
    await attendre(300)
    const visibles = await page.evaluate(() => [...document.querySelectorAll('#grille a.tile')].filter((t) => { const r = t.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight }).length)
    ok(visibles > 0, `${nom} : après défilement, ${visibles} tuiles visibles`)
    ok(!(await deborde(page)), `${nom} : recherche sans débordement`)
    await page.$eval('#grille', (g) => { g.scrollTop = 0 })
    await attendre(200)
    await capture(page, `${nom}-7-recherche-recettes`)
    await page.$eval('.explorer .effacer', (b) => b.click())
    await page.waitForFunction(() => !document.querySelector('[data-onglet-recherche]'), { timeout: 5_000 })
    ok(true, `${nom} : recherche effacée → plus d’onglets`)

    // ----- 3. Recette liée gardée dans l’adresse de création -----
    const R = idRecette('jp', 12 + FORMATS.findIndex((f) => f[2] === nom))
    await page.goto(`${BASE}/recette/${R}`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector(`[data-partage-story="${R}"]`, { timeout: 60_000 })
    await page.$eval(`[data-partage-story="${R}"]`, (b) => b.click())
    await page.waitForFunction((r) => location.pathname === '/creer/story' && location.search === `?recette=${r}`, { timeout: 10_000 }, R)
    await page.waitForSelector(`.pastille-recette[data-recette-liee="${R}"]`, { timeout: 30_000 })
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForSelector(`.pastille-recette[data-recette-liee="${R}"]`, { timeout: 60_000 })
    ok((await page.evaluate(() => location.search)).includes(R), `${nom} : « Partager en story » → /creer/story?recette=… ; rechargée, la recette reste liée`)
    // Passer en publication : l’adresse suit.
    await page.$eval('[data-mode="publication"]', (b) => b.click())
    await page.waitForFunction((r) => location.pathname === '/creer/publication' && location.search === `?recette=${r}`, { timeout: 10_000 }, R)
    ok(true, `${nom} : onglet Publication → /creer/publication?recette=…`)
    // Choisir une autre recette dans l’écran de création : l’adresse change, et tient au rechargement.
    await (await page.$('#creer-fichier-galerie')).uploadFile(PHOTO)
    await page.waitForSelector('[data-suivant]', { timeout: 20_000 })
    await page.$eval('[data-suivant]', (b) => b.click())
    await page.waitForSelector(`.ligne-recette [data-recette-liee="${R}"]`, { timeout: 20_000 })
    await page.$eval('[data-choisir-recette]', (b) => b.click())
    await page.waitForSelector('[data-recherche-recette]')
    await page.type('[data-recherche-recette]', 'pad thai')
    await page.waitForFunction(() => document.querySelector('.choix-recette [data-recette]')?.dataset.recette.startsWith('th-'), { timeout: 20_000 })
    const autre = await page.$eval('.choix-recette [data-recette]', (b) => b.dataset.recette)
    await page.$eval('.choix-recette [data-recette]', (b) => b.click())
    await page.waitForFunction((r) => location.search === `?recette=${r}`, { timeout: 10_000 }, autre)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForSelector(`.pastille-recette[data-recette-liee="${autre}"]`, { timeout: 60_000 })
    ok(true, `${nom} : recette changée (${autre}) → adresse mise à jour, gardée au rechargement`)
    if (tel) {
      // Retirer la recette : l’adresse redevient /creer/publication, sans « ? » au bout.
      await (await page.$('#creer-fichier-galerie')).uploadFile(PHOTO)
      await page.waitForSelector('[data-suivant]', { timeout: 20_000 })
      await page.$eval('[data-suivant]', (b) => b.click())
      await page.$eval('[data-choisir-recette]', (b) => b.click())
      await page.waitForSelector('.retirer-recette')
      await page.$eval('.retirer-recette', (b) => b.click())
      await page.waitForFunction(() => location.pathname === '/creer/publication' && location.search === '' && !location.href.endsWith('?'), { timeout: 10_000 })
      ok(true, 'recette retirée → /creer/publication')
      // Lien abîmé : recette inconnue oubliée une fois le pays chargé.
      await page.goto(`${BASE}/creer/story?recette=jp-999-inexistante`, { waitUntil: 'domcontentloaded' })
      await page.waitForFunction(() => location.pathname === '/creer/story' && location.search === '', { timeout: 60_000 })
      ok(!(await page.$('[data-recette-liee]')), 'recette inconnue dans l’adresse : ignorée et retirée de l’adresse')
      await page.goto(`${BASE}/creer/story?recette=../../x`, { waitUntil: 'domcontentloaded' })
      await page.waitForFunction(() => location.pathname === '/creer/story' && location.search === '', { timeout: 30_000 })
      ok(true, 'paramètre invalide : ignoré')
      // Liens sans recette : adresses propres.
      await page.goto(`${BASE}/profil`, { waitUntil: 'domcontentloaded' })
      await page.waitForSelector('a[aria-label="Créer une publication"]', { timeout: 30_000 })
      ok((await page.$eval('a[aria-label="Créer une publication"]', (a) => a.getAttribute('href'))) === '/creer/publication', 'lien « Créer une publication » : /creer/publication')
    }
    await capture(page, `${nom}-8-creation`)
    ok(!(await deborde(page)), `${nom} : création sans débordement`)
    await page.browserContext().close()
  }

  // Sans compte : la recherche de comptes fonctionne, « Suivre » invite à se connecter.
  const visiteur = await nouvellePage(390, 844)
  await visiteur.goto(`${BASE}/explorer`, { waitUntil: 'domcontentloaded' })
  await visiteur.waitForSelector('.explorer input[type=search]', { timeout: 30_000 })
  await visiteur.type('.explorer input[type=search]', pseudoMarie)
  await visiteur.$eval('[data-onglet-recherche="Comptes"]', (b) => b.click())
  await visiteur.waitForSelector(`[data-resultats="comptes"] [data-suivre="user:${marie.id}"]`, { timeout: 30_000 })
  await visiteur.$eval(`[data-suivre="user:${marie.id}"]`, (b) => b.click())
  await visiteur.waitForSelector('.feuille .invite', { timeout: 10_000 })
  ok(true, 'sans compte : recherche de comptes, « Suivre » invite à se connecter')
  await capture(visiteur, 'visiteur-recherche')
} catch (e) {
  ok(false, `essai interrompu : ${e.stack ?? e}`)
}
await navigateur.close()
ok(erreursConsole.length === 0, `aucune erreur dans la console${erreursConsole.length ? ` : ${erreursConsole.slice(0, 3).join(' | ')}` : ''}`)
console.log(echecs === 0 ? 'Tous les essais passent.' : `${echecs} échec(s).`)
process.exit(echecs === 0 ? 0 : 1)
