// Essai de l’accueil social de la nouvelle application (étape 5, lot 1), dans un navigateur sans
// interface, contre le serveur local complet (base PostgreSQL jetable) :
//   rust/appli/outils/serveur-local.sh 4182 &      (après PROFILE=dev rust/appli/build.sh)
//   node rust/appli/outils/essai-social.mjs [http://127.0.0.1:4182] [dossier des captures]
// Crée des comptes d’essai (uniquement sur cette base jetable), des publications, une story,
// J’aime, commentaires et abonnements par l’API, puis vérifie à 390 × 844 et 1440 × 900 : fil (le
// compte suivi d’abord), story et gestes, J’aime, commentaire, signalement (contenu masqué),
// notifications, fil vide, invitation à se connecter, J’aime et commentaires de la fiche.
import puppeteer from 'puppeteer-core'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { browserPath } from '../../../scripts/browser-path.mjs'

const BASE = (process.argv[2] ?? 'http://127.0.0.1:4182').replace(/\/+$/, '')
const SORTIE = process.argv[3] ?? 'rust/target/captures-social'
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

// Images d’essai : illustrations du dépôt recadrées en 4:5 (publication) et 9:16 (story).
function image(pays, rang, format) {
  const dossier = join(RACINE, 'public/recipe-illustrations', pays, '960')
  const fichier = join(dossier, readdirSync(dossier).sort()[rang])
  const script = `import sys,io,base64
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB'); w,h=im.size; r=float(sys.argv[2])
nw=int(h*r); x=(w-nw)//2; im=im.crop((x,0,x+nw,h))
b=io.BytesIO(); im.save(b,'JPEG',quality=82); print(base64.b64encode(b.getvalue()).decode())`
  const b64 = execFileSync('python3', ['-I', '-c', script, fichier, format === 'story' ? String(9 / 16) : String(4 / 5)]).toString().trim()
  return `data:image/jpeg;base64,${b64}`
}
const idRecette = (pays, rang) => readdirSync(join(RACINE, 'public/recipe-illustrations', pays, '960')).sort()[rang].replace(/-[0-9a-f]{12}\.webp$/, '')

async function contexte(page, compte) {
  await page.setCookie({ name: '__Host-cuisine_session', value: compte.cookie.split('=')[1], url: BASE, path: '/', secure: true, httpOnly: true, sameSite: 'Strict' })
  await page.goto(`${BASE}/connexion`, { waitUntil: 'domcontentloaded' })
  await page.evaluate((c) => {
    localStorage.setItem('cuisine.account.context.v1', JSON.stringify({ userId: c.id, revision: c.revision, csrfToken: c.csrf, serverSnapshot: c.user }))
  }, compte)
}

const attendre = (ms) => new Promise((r) => setTimeout(r, ms))
const capture = (page, nom) => page.screenshot({ path: join(SORTIE, `${nom}.png`) })

// ---------- Données d’essai ----------
const marie = await inscrire(`marie.cuisine.${RUN}`)
const paul = await inscrire(`paul.aux.fourneaux.${RUN}`)
const louis = await inscrire(`louis.${RUN}`)
const nouveau = await inscrire(`nouveau.${RUN}`)
const thai = idRecette('th', 210)
const pPaul1 = (await api('/api/social/posts', { method: 'POST', compte: paul, json: { photoDataUrl: image('th', 210, 'post'), caption: 'Pad thaï du dimanche, avec beaucoup de cacahuètes.', recipeId: thai, recipeCountry: 'TH', recipeTitle: 'Pad thaï' } })).corps.post
await attendre(30)
const pPaul2 = (await api('/api/social/posts', { method: 'POST', compte: paul, json: { photoDataUrl: image('jp', 40, 'post'), caption: 'Premier essai réussi.' } })).corps.post
await attendre(30)
const pMarie1 = (await api('/api/social/posts', { method: 'POST', compte: marie, json: { photoDataUrl: image('kr', 205, 'post'), caption: 'Bibimbap maison, recette de la fiche coréenne.' } })).corps.post
await attendre(30)
const pMarie2 = (await api('/api/social/posts', { method: 'POST', compte: marie, json: { photoDataUrl: image('dz', 12, 'post'), caption: 'Chorba pour toute la famille.' } })).corps.post
const sMarie = (await api('/api/social/stories', { method: 'POST', compte: marie, json: { photoDataUrl: image('kr', 205, 'story'), caption: 'Ce soir à la maison', recipeId: idRecette('kr', 205), recipeCountry: 'KR', recipeTitle: 'Bibimbap' } })).corps.story
const pLouis = (await api('/api/social/posts', { method: 'POST', compte: louis, json: { photoDataUrl: image('dz', 30, 'post'), caption: 'Mon couscous.' } })).corps.post
await api('/api/social/follows', { method: 'POST', compte: louis, json: { target: `user:${paul.id}` } })
await api('/api/social/follows', { method: 'POST', compte: louis, json: { target: 'country:TH' } })
await api('/api/social/follows', { method: 'POST', compte: paul, json: { target: `user:${louis.id}` } })
await api('/api/social/likes', { method: 'POST', compte: marie, json: { target: `post:${pPaul1.id}` } })
await api('/api/social/likes', { method: 'POST', compte: paul, json: { target: `post:${pPaul1.id}` } })
await api('/api/social/likes', { method: 'POST', compte: marie, json: { target: `post:${pLouis.id}` } })
await api('/api/social/comments', { method: 'POST', compte: marie, json: { target: `post:${pPaul1.id}`, body: 'Je l’ai fait hier soir, avec moins de piment. Parfait !' } })
await api('/api/social/comments', { method: 'POST', compte: marie, json: { target: `post:${pLouis.id}`, body: 'Parfait !' } })

// Fil servi par le serveur : compte suivi (et soi-même) d’abord, malgré des publications plus récentes.
const fil = (await api('/api/v2/fil?limit=3', { compte: louis })).corps
const ordre = fil.posts.map((p) => p.authorId)
ok(ordre[0] === louis.id && ordre[1] === paul.id && ordre[2] === paul.id && fil.hasMore && fil.next?.startsWith('a'), `GET /api/v2/fil : soi-même puis le compte suivi d’abord (${fil.next})`)
const suite = (await api(`/api/v2/fil?limit=3&before=${encodeURIComponent(fil.next)}`, { compte: louis })).corps
ok(suite.posts[0].id === pMarie2.id && suite.posts[1].id === pMarie1.id, 'page suivante : les autres comptes, plus récents d’abord')
const anonyme = (await api('/api/v2/fil?limit=10')).corps
ok(anonyme.posts[0].id === pLouis.id && anonyme.posts[1].id === pMarie2.id, 'sans session : ordre chronologique')

// ---------- Navigateur ----------
const navigateur = await puppeteer.launch({ executablePath: browserPath(), headless: true, args: ['--no-sandbox', '--disable-gpu'] })
const erreursConsole = []
async function nouvellePage(largeur, hauteur, compte) {
  const ctx = await navigateur.createBrowserContext()
  const page = await ctx.newPage()
  page.on('pageerror', (e) => erreursConsole.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreursConsole.push(m.text()) })
  await page.setViewport({ width: largeur, height: hauteur, deviceScaleFactor: 2, isMobile: largeur < 768, hasTouch: largeur < 768 })
  if (compte) await contexte(page, compte)
  return page
}
const cibles = (page) => page.$$eval('article.post', (l) => l.map((a) => a.dataset.cible))
const attendreFil = (page) => page.waitForFunction(() => document.querySelectorAll('article.post').length >= 3, { timeout: 60_000 })
// Les comptes pays viennent après toutes les publications des comptes : défiler jusqu’à eux.
async function jusquAuxPays(page) {
  for (let i = 0; i < 40 && !(await page.$('article.post[data-publication="pays"]')); i += 1) {
    await page.evaluate(() => { const f = document.getElementById('fil'); f.scrollTop = f.scrollHeight })
    await attendre(400)
  }
  return page.$('article.post[data-publication="pays"]')
}

try {
  const page = await nouvellePage(390, 844, louis)
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' })
  await attendreFil(page)
  await page.waitForSelector('.rail [data-groupe]')
  await attendre(1500)
  await capture(page, '01-accueil-390')
  let liste = await cibles(page)
  ok(liste[0] === `post:${pLouis.id}` && liste[1] === `post:${pPaul2.id}` && liste[2] === `post:${pPaul1.id}`, 'fil : soi-même et le compte suivi d’abord')
  const rail = await page.$$eval('.rail .st .n', (l) => l.map((x) => x.textContent))
  ok(rail.includes(marie.nom) && rail.includes('Japon') && rail.includes('Thaïlande'), `rangée de stories : ${rail.slice(0, 5).join(', ')}…`)
  const aimePar = await page.$eval(`[data-cible="post:${pPaul1.id}"] .aime-par`, (e) => e.textContent)
  ok(/Aimé par .* et 1 autre personne/.test(aimePar), `compteurs réels : « ${aimePar} »`)
  const voir = await page.$eval(`[data-cible="post:${pPaul1.id}"] .voir-commentaires`, (e) => e.textContent)
  ok(voir === 'Voir le commentaire', `« ${voir} »`)

  // J’aime d’une publication de compte pays (cible recipe:<id>).
  const pays = await jusquAuxPays(page)
  await pays.evaluate((e) => e.scrollIntoView())
  const ciblePays = await pays.evaluate((e) => e.dataset.cible)
  liste = await cibles(page)
  const premierPays = liste.findIndex((c) => c.startsWith('recipe:'))
  ok(liste.indexOf(`post:${pMarie2.id}`) > liste.indexOf(`post:${pPaul1.id}`) && premierPays > liste.indexOf(`post:${pMarie1.id}`) && liste.slice(premierPays).every((c) => c.startsWith('recipe:')), 'puis les autres, puis les comptes pays')
  await pays.$eval('[data-aimer]', (b) => b.click())
  await page.waitForFunction((c) => document.querySelector(`[data-cible="${c}"] [data-aimer]`).getAttribute('aria-pressed') === 'true', {}, ciblePays)
  await attendre(400)
  const eng = (await api(`/api/social/engagement?targets=${encodeURIComponent(ciblePays)}`, { compte: louis })).corps.engagement[ciblePays]
  ok(eng.liked && eng.likes >= 1, `J’aime enregistré au serveur (${ciblePays})`)
  // « … plus » : la recette complète se déroule sur place.
  await pays.$eval('.legende .plus', (b) => b.click())
  await page.waitForFunction((c) => document.querySelector(`[data-cible="${c}"] .legende .recette ol li`), { timeout: 20_000 }, ciblePays)
  ok(true, '« … plus » déroule ingrédients et préparation')
  await capture(page, '01b-plus-390')

  // Commentaires (maquette 10).
  await page.evaluate(() => document.getElementById('fil').scrollTo(0, 0))
  await attendre(300)
  await page.$eval(`[data-cible="post:${pPaul1.id}"] [data-commenter]`, (b) => b.click())
  await page.waitForSelector('.feuille .commentaires [data-commentaire]')
  await page.type('.composer input', 'Au rayon asiatique, ou surgelée.')
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.querySelectorAll('.feuille [data-commentaire]').length === 2)
  const focus = await page.evaluate(() => document.activeElement?.matches('.composer input') && document.activeElement.value === '')
  ok(focus, 'commentaire publié, le champ garde la main')
  await attendre(300)
  await capture(page, '10-commentaires-390')
  const nb = (await api(`/api/social/engagement?targets=post:${pPaul1.id}`)).corps.engagement[`post:${pPaul1.id}`].comments
  ok(nb === 2, 'commentaire enregistré au serveur')
  // Le bouton retour ferme le panneau au lieu de quitter la page.
  await page.goBack()
  await page.waitForFunction(() => !document.querySelector('.feuille'))
  ok(new URL(page.url()).pathname === '/', 'retour du téléphone : panneau fermé, accueil gardé')

  // Signaler (maquette 11) : la publication de marie disparaît aussitôt.
  await page.$eval(`[data-cible="post:${pMarie1.id}"] [data-options]`, (b) => b.click())
  await page.waitForSelector('.feuille [data-signaler="publication"]')
  await page.$eval('.feuille [data-signaler="publication"]', (b) => b.click())
  await page.waitForSelector('.feuille [data-motif]')
  await attendre(300)
  await capture(page, '11-signaler-390')
  await page.$eval('.feuille [data-motif="spam"]', (b) => b.click())
  await page.waitForFunction((id) => !document.querySelector(`[data-cible="post:${id}"]`), {}, pMarie1.id)
  await attendre(500)
  const signales = (await api('/api/social/reports', { compte: louis })).corps.targets
  ok(signales.includes(`post:${pMarie1.id}`), 'signalement enregistré, publication masquée')

  // Story (maquette 9) et gestes.
  await page.$eval(`.rail [data-groupe="user-${marie.id}"]`, (b) => b.click())
  await page.waitForSelector('.story-cadre .sticker')
  await attendre(700)
  await capture(page, '09-story-390')
  ok(new URL(page.url()).pathname === `/stories/user-${marie.id}`, 'story ouverte à son adresse')
  // Appui long : pause.
  await page.mouse.move(200, 300)
  await page.mouse.down()
  await attendre(600)
  const enPause = await page.$eval('.story-cadre', (e) => e.classList.contains('en-pause') && getComputedStyle(e.querySelector('.en-cours')).animationPlayState === 'paused')
  await page.mouse.up()
  ok(enPause, 'appui long : pause')
  // Toucher à droite : story suivante (compte suivant, ici le premier compte pays).
  await attendre(200)
  await page.$eval('.zone.suivante', (b) => b.click())
  await page.waitForFunction(() => location.pathname.startsWith('/stories/country-'))
  ok(true, `toucher à droite : ${new URL(page.url()).pathname}`)
  // Glisser à droite : compte précédent.
  await page.mouse.move(100, 400); await page.mouse.down(); await page.mouse.move(180, 405, { steps: 5 }); await page.mouse.move(260, 405, { steps: 5 }); await page.mouse.up()
  await page.waitForFunction((id) => location.pathname === `/stories/user-${id}`, {}, marie.id)
  ok(true, 'glisser à droite : compte précédent')
  // Glisser vers le bas : fermeture, retour à l’accueil.
  await attendre(300)
  await page.mouse.move(200, 300); await page.mouse.down(); await page.mouse.move(202, 380, { steps: 5 }); await page.mouse.move(204, 520, { steps: 5 }); await page.mouse.up()
  await page.waitForFunction(() => location.pathname === '/', { timeout: 10_000 })
  ok(true, 'glisser vers le bas : story fermée')
  const vus = await page.evaluate(() => JSON.parse(localStorage.getItem('cuisine.social.seen.v1') ?? '[]'))
  ok(vus.includes(sMarie.id), 'story marquée vue (cuisine.social.seen.v1)')

  // Notifications (maquette 12).
  await page.waitForSelector('.fil-haut [data-notifications]')
  const point = await page.$eval('.fil-haut [data-notifications]', (e) => e.classList.contains('point'))
  ok(point, 'point rouge sur le cœur')
  await page.$eval('.fil-haut [data-notifications]', (e) => e.click())
  await page.waitForSelector('[data-activite]')
  await attendre(500)
  await capture(page, '12-notifications-390')
  const genres = await page.$$eval('[data-activite]', (l) => l.map((e) => e.dataset.activite))
  ok(genres.includes('like') && genres.includes('comment') && genres.includes('follow'), `notifications : ${genres.join(', ')}`)
  await page.goBack()
  await page.waitForSelector('.fil-haut [data-notifications]')
  await attendre(300)
  ok(!(await page.$eval('.fil-haut [data-notifications]', (e) => e.classList.contains('point'))), 'point rouge effacé une fois lues')

  // Publication seule.
  await page.goto(`${BASE}/p/${pPaul1.id}`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector(`article.post[data-cible="post:${pPaul1.id}"]`)
  ok(true, 'publication seule /p/<id>')

  // Fiche recette : J’aime et commentaires de la recette.
  await page.goto(`${BASE}/recette/${thai}`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.acts [data-aimer]')
  await page.$eval('.acts [data-aimer]', (b) => b.click())
  await page.waitForFunction(() => document.querySelector('.acts [data-aimer]').getAttribute('aria-pressed') === 'true')
  await attendre(300)
  await capture(page, '03-fiche-390')
  ok((await api(`/api/social/engagement?targets=recipe:${thai}`, { compte: louis })).corps.engagement[`recipe:${thai}`].liked, 'fiche : J’aime de la recette')
  await page.close()

  // Fil vide (maquette 42) : nouveau compte sans abonnement.
  const vide = await nouvellePage(390, 844, nouveau)
  await vide.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' })
  await vide.waitForSelector('.bienvenue [data-suivre]', { timeout: 60_000 })
  await attendre(800)
  await capture(vide, '42-fil-vide-390')
  ok((await vide.$$('article.post')).length === 0, 'fil vide : seulement les comptes à suivre')
  await vide.$eval('.bienvenue [data-suivre="country:JP"]', (b) => b.click())
  await attendreFil(vide)
  ok((await vide.$eval('.bienvenue [data-suivre="country:JP"]', (b) => b.textContent)) === 'Abonné(e)', 'Suivre → Abonné(e), le fil apparaît')
  await vide.close()

  // Sans compte : on regarde, aimer invite à se connecter.
  const invite = await nouvellePage(390, 844, null)
  await invite.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' })
  // Un visiteur arrive sur l’écran d’arrivée (maquette 34) : « Découvrir sans compte ».
  await invite.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Découvrir sans compte'), { timeout: 60_000 })
  await invite.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Découvrir sans compte').click())
  await attendreFil(invite)
  await invite.$eval('article.post [data-aimer]', (b) => b.click())
  await invite.waitForSelector('.feuille .invite')
  await capture(invite, '13-invitation-390')
  ok(true, 'sans compte : J’aime invite à se connecter')
  await invite.close()

  // Ordinateur (maquette 8).
  const ordi = await nouvellePage(1440, 900, louis)
  await ordi.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' })
  await attendreFil(ordi)
  await attendre(1500)
  await capture(ordi, '08-ordinateur-1440')
  const debordement = await ordi.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  ok(!debordement && (await ordi.$('.fil-cote .suggestions')), 'ordinateur : fil au centre, suggestions à droite, sans débordement')
  await ordi.$eval(`[data-cible="post:${pPaul1.id}"] [data-commenter]`, (b) => b.click())
  await ordi.waitForSelector('.feuille [data-commentaire]')
  await attendre(300)
  await capture(ordi, '10-commentaires-1440')
  await ordi.keyboard.press('Escape')
  await ordi.goto(`${BASE}/stories/user-${marie.id}`, { waitUntil: 'domcontentloaded' })
  await ordi.waitForSelector('.story-cadre .sticker')
  await attendre(600)
  await capture(ordi, '09-story-1440')
  await ordi.close()

  // Petit téléphone : aucun débordement.
  const petit = await nouvellePage(320, 568, louis)
  await petit.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' })
  await attendreFil(petit)
  await attendre(800)
  await capture(petit, '58-accueil-320')
  ok(!(await petit.evaluate(() => document.documentElement.scrollWidth > innerWidth)), '320 × 568 sans débordement')
  await petit.close()
} catch (e) {
  echecs += 1
  console.error('ÉCHEC', e)
} finally {
  await navigateur.close()
}
ok(erreursConsole.length === 0, `aucune erreur dans la console${erreursConsole.length ? ` : ${erreursConsole.slice(0, 3).join(' | ')}` : ''}`)
console.log(`\n${echecs ? `${echecs} échec(s)` : 'Tout est passé.'} Captures : ${SORTIE}`)
process.exit(echecs ? 1 : 0)
