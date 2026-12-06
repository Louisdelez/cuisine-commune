// Essai navigateur du compte de la nouvelle application (étape 5, lot 1).
//
// Prérequis : application construite (PROFILE=dev rust/appli/build.sh) et serveur local complet
//   rust/appli/outils/serveur-local.sh 4181      (serveur Rust + PostgreSQL jetable)
// puis :
//   node rust/appli/outils/essai-compte.mjs [http://127.0.0.1:4181]
//
// Crée des comptes d’essai : refuse toute adresse qui n’est pas locale.
import puppeteer from 'puppeteer-core'
import { pbkdf2Sync, randomBytes, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { browserPath } from '../../../scripts/browser-path.mjs'

const base = (process.argv[2] ?? process.env.CUISINE_COMMUNE_URL ?? 'http://127.0.0.1:4181').replace(/\/$/, '')
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(base)) throw new Error(`Essai réservé à un serveur local (reçu ${base}).`)

const ici = dirname(fileURLToPath(import.meta.url))
const index = JSON.parse(readFileSync(join(ici, '../dist/catalogue/JP.index.json'), 'utf8'))
const [r1, r2, r3, r4, r5] = index.recettes.slice(0, 5).map((r) => r[0])
const suffixe = `${Date.now().toString(36)}-${process.pid.toString(36)}`
const motDePasse = `essai-local-${suffixe}`
const erreurs = []
const resultats = []

const navigateur = await puppeteer.launch({ executablePath: browserPath(), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const pause = (ms) => new Promise((r) => setTimeout(r, ms))

function verifier(condition, message) {
  if (!condition) throw new Error(`ÉCHEC : ${message}`)
  resultats.push(`ok  ${message}`)
  console.log(`ok  ${message}`)
}

async function attendre(page, fonction, message, delai = 20_000) {
  const fin = Date.now() + delai
  for (;;) {
    let valeur
    try { valeur = await fonction() } catch { valeur = undefined }
    if (valeur) return valeur
    if (Date.now() > fin) throw new Error(`ÉCHEC (délai dépassé) : ${message}`)
    await pause(150)
  }
}

async function nouvellePage(nom) {
  const contexte = await navigateur.createBrowserContext()
  const page = await contexte.newPage()
  await page.setBypassServiceWorker(true)
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => erreurs.push(`${nom} : ${e.message}`))
  page.on('console', (m) => {
    // 401 (pas de session), 409 (conflit) et coupures simulées sont attendus.
    if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET_DISCONNECTED|ERR_FAILED/.test(m.text())) erreurs.push(`${nom} : ${m.text()}`)
  })
  return { contexte, page }
}

const stockage = (page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])))
const serveur = (page) => page.evaluate(() => fetch('/api/sync', { credentials: 'same-origin' }).then(async (r) => ({ statut: r.status, corps: r.status === 200 ? await r.json() : null })))
const sessionServeur = (page) => page.evaluate(() => fetch('/api/auth/session', { credentials: 'same-origin' }).then((r) => r.status))
const journal = async (page) => {
  const s = await stockage(page)
  const cle = Object.keys(s).find((k) => k.startsWith('cuisine.sync.outbox.v1:'))
  return cle ? JSON.parse(s[cle]) : null
}

async function cliquerTexte(page, selecteur, texte) {
  await attendre(page, () => page.evaluate((s, t) => [...document.querySelectorAll(s)].some((e) => e.textContent.trim() === t), selecteur, texte), `« ${texte} » visible`)
  await page.evaluate((s, t) => [...document.querySelectorAll(s)].find((e) => e.textContent.trim() === t).click(), selecteur, texte)
}

async function remplir(page, selecteur, valeur) {
  await page.waitForSelector(selecteur)
  await page.click(selecteur, { clickCount: 3 })
  await page.type(selecteur, valeur)
}

async function ouvrirFiche(page, id) {
  await page.goto(`${base}/recette/${id}`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.acts', { timeout: 30_000 })
}

const SIGNET = '.acts button[aria-label="Enregistrer la recette"], .acts button[aria-label="Retirer des enregistrements"]'
const signet = (page) => page.evaluate((s) => {
  const b = document.querySelector(s)
  return b ? b.getAttribute('aria-pressed') : 'absent'
}, SIGNET)

async function basculerFavori(page, attendu) {
  await attendre(page, async () => (await signet(page)) !== 'absent', 'bouton Enregistrer présent')
  await page.click(SIGNET)
  await attendre(page, async () => (await signet(page)) === String(attendu), `signet ${attendu}`)
}

async function enAttente(page) {
  return page.evaluate(() => document.querySelector('[data-en-attente]')?.getAttribute('data-en-attente') ?? null)
}

async function inscrire(page, nom, email) {
  await page.goto(`${base}/connexion`, { waitUntil: 'domcontentloaded' })
  await cliquerTexte(page, 'button', 'Créer un compte')
  await remplir(page, 'input[name="name"]', nom)
  await remplir(page, 'input[name="email"]', email)
  await remplir(page, 'input[name="password"]', motDePasse)
  await page.click('form button[type="submit"]')
  await attendre(page, () => page.url() === `${base}/`, 'retour à l’accueil après inscription', 30_000)
}

async function connecter(page, email, mdp = motDePasse) {
  await page.goto(`${base}/connexion`, { waitUntil: 'domcontentloaded' })
  await cliquerTexte(page, 'button', 'Se connecter')
  await remplir(page, 'input[name="email"]', email)
  await remplir(page, 'input[name="password"]', mdp)
  await page.click('form button[type="submit"]')
}

try {
  // 1. Inscription.
  const { contexte: c1, page } = await nouvellePage('compte')
  const email = `essai-compte-${suffixe}@example.test`
  await inscrire(page, 'Essai', email)
  let s = await stockage(page)
  const ctx = JSON.parse(s['cuisine.account.context.v1'])
  verifier(ctx && ctx.csrfToken.length >= 32 && ctx.serverSnapshot.email === email, 'inscription : contexte enregistré (cuisine.account.context.v1)')
  verifier(JSON.stringify(Object.keys(ctx)) === '["userId","revision","csrfToken","serverSnapshot"]', 'contexte écrit dans la forme de l’application actuelle')
  verifier((await sessionServeur(page)) === 200, 'inscription : session serveur active')

  // 2. Favori depuis la fiche, envoyé au serveur.
  await ouvrirFiche(page, r1)
  await basculerFavori(page, true)
  await attendre(page, async () => JSON.stringify(await journal(page)) === '[]', 'journal vidé après envoi')
  let distant = await serveur(page)
  verifier(distant.corps.user.favorites.includes(r1), `favori ${r1} reçu par le serveur (GET /api/sync)`)

  // 3. Rechargement : le favori reste.
  await page.reload({ waitUntil: 'domcontentloaded' })
  await attendre(page, async () => (await signet(page)) === 'true', 'favori affiché après rechargement')
  verifier(true, 'rechargement : favori toujours là')

  // 4. Serveur injoignable : le changement reste dans le journal, en_attente > 0.
  await page.setRequestInterception(true)
  const couper = (req) => (req.url().includes('/api/') ? req.abort('internetdisconnected') : req.continue())
  page.on('request', couper)
  await ouvrirFiche(page, r2)
  await basculerFavori(page, true)
  await pause(800)
  let j = await journal(page)
  verifier(j.length === 1 && j[0].delta.changes.some((c) => c.kind === 'set' && c.add.includes(r2)), 'serveur injoignable : favori gardé dans le journal')
  await page.goto(`${base}/profil`, { waitUntil: 'domcontentloaded' })
  await attendre(page, async () => (await enAttente(page)) === '1', 'Profil : 1 changement en attente')
  verifier(true, 'Profil : en_attente = 1')
  await attendre(page, () => page.evaluate(() => /Serveur indisponible/.test(document.querySelector('.bloc-compte')?.textContent ?? '')), 'message serveur indisponible')
  verifier(true, 'Profil : message « Serveur indisponible… » affiché')
  await ouvrirFiche(page, r2)
  await attendre(page, async () => (await signet(page)) === 'true', 'favori hors ligne affiché après rechargement')
  verifier(true, 'rechargement sans serveur : favori relu du journal')
  verifier(!(await serveur(page).catch(() => null))?.corps, 'serveur bien injoignable pendant l’essai')

  // 5. Retour du serveur : envoi à l’événement « online ».
  page.off('request', couper)
  await page.setRequestInterception(false)
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await attendre(page, async () => JSON.stringify(await journal(page)) === '[]', 'journal envoyé au retour du réseau')
  distant = await serveur(page)
  verifier(distant.corps.user.favorites.includes(r1) && distant.corps.user.favorites.includes(r2), 'retour du réseau : favori envoyé au serveur')

  // 6. Navigateur hors ligne : rien n’est tenté, envoi au retour.
  await ouvrirFiche(page, r1)
  await attendre(page, async () => (await signet(page)) === 'true', 'fiche r1')
  await page.setOfflineMode(true)
  await basculerFavori(page, false)
  j = await journal(page)
  verifier(j.length === 1 && j[0].delta.changes.some((c) => c.kind === 'set' && c.remove.includes(r1)), 'hors ligne : retrait gardé dans le journal')
  await page.setOfflineMode(false)
  await attendre(page, async () => JSON.stringify(await journal(page)) === '[]', 'envoi après « online »')
  distant = await serveur(page)
  verifier(!distant.corps.user.favorites.includes(r1), 'en ligne : retrait reçu par le serveur')

  // 7. Session écrite par l’application actuelle (mêmes clés, même forme) relue telle quelle.
  const revision = distant.corps.revision
  const mutation = randomUUID()
  await page.evaluate(({ user, revision, csrf, mutation, r3 }) => {
    const id = user.id
    localStorage.setItem('cuisine.account.context.v1', JSON.stringify({ userId: id, revision, csrfToken: csrf, serverSnapshot: user }))
    localStorage.setItem(`cuisine.sync.outbox.v1:${encodeURIComponent(id)}`, JSON.stringify([
      { mutationId: mutation, createdAt: new Date().toISOString(), delta: { changes: [{ kind: 'set', path: ['favorites'], add: [r3], remove: [] }] } },
    ]))
  }, { user: distant.corps.user, revision, csrf: ctx.csrfToken, mutation, r3 })
  const envoyes = []
  const noter = (req) => { if (req.method() === 'PUT' && req.url().endsWith('/api/sync')) envoyes.push(JSON.parse(req.postData()).mutationId) }
  page.on('request', noter)
  await page.goto(`${base}/recette/${r3}`, { waitUntil: 'domcontentloaded' })
  await attendre(page, async () => (await signet(page)) === 'true', 'favori du journal de l’application actuelle affiché')
  verifier(true, 'journal de l’application actuelle : favori relu et affiché')
  await attendre(page, async () => JSON.stringify(await journal(page)) === '[]', 'journal de l’application actuelle envoyé')
  distant = await serveur(page)
  verifier(distant.corps.user.favorites.includes(r3), 'journal de l’application actuelle : mutation envoyée au serveur')
  verifier(envoyes[0] === mutation, 'journal de l’application actuelle : rejoué avec son identifiant de mutation d’origine')
  page.off('request', noter)

  // 7 bis. Conflit : un autre appareil a avancé ; 409, état du serveur repris, entrée rejouée.
  await ouvrirFiche(page, r4)
  await attendre(page, async () => (await signet(page)) === 'false', 'fiche r4')
  const { contexte: cB, page: pB } = await nouvellePage('autre-appareil')
  await connecter(pB, email)
  await attendre(pB, () => pB.url() === `${base}/`, 'connexion de l’autre appareil')
  await ouvrirFiche(pB, r5)
  await basculerFavori(pB, true)
  await attendre(pB, async () => JSON.stringify(await journal(pB)) === '[]', 'autre appareil : envoi')
  await cB.close()
  const statuts = []
  const lire409 = (r) => { if (r.url().endsWith('/api/sync') && r.request().method() === 'PUT') statuts.push(r.status()) }
  page.on('response', lire409)
  await basculerFavori(page, true)
  await attendre(page, async () => JSON.stringify(await journal(page)) === '[]', 'envoi après conflit')
  page.off('response', lire409)
  distant = await serveur(page)
  verifier(statuts[0] === 409 && statuts.at(-1) === 200, `conflit : 409 puis 200 (${statuts.join(', ')})`)
  verifier(distant.corps.user.favorites.includes(r4) && distant.corps.user.favorites.includes(r5), 'conflit : les deux appareils gardent leur favori (fusion par ressource)')

  // 8. Déconnexion : plus aucune donnée du compte après rechargement.
  await page.goto(`${base}/profil`, { waitUntil: 'domcontentloaded' })
  await cliquerTexte(page, 'button', 'Se déconnecter')
  await attendre(page, async () => (await sessionServeur(page)) === 401, 'cookie révoqué')
  s = await stockage(page)
  verifier(!s['cuisine.account.context.v1'] && !s['cuisine.account.pending-logout.v1'], 'déconnexion : contexte effacé, marqueur levé après révocation')
  await page.goto(`${base}/profil`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.bloc-compte')
  const apres = await page.evaluate(() => document.body.innerText)
  verifier(!apres.includes('Essai') && !apres.includes(email) && apres.includes('Se connecter'), 'déconnexion : aucune donnée du compte affichée après rechargement')
  await ouvrirFiche(page, r3)
  verifier((await signet(page)) === 'absent', 'déconnexion : aucun favori du compte sur la fiche')

  // 9. Marqueur de déconnexion en attente (onglet) : prime sur le contexte encore présent.
  await connecter(page, email)
  await attendre(page, () => page.url() === `${base}/`, 'reconnexion')
  const ctx2 = JSON.parse((await stockage(page))['cuisine.account.context.v1'])
  await page.evaluate((c) => sessionStorage.setItem('cuisine.account.pending-logout.v1', JSON.stringify({ userId: c.userId, csrfToken: c.csrfToken, requestedAt: new Date().toISOString() })), ctx2)
  await page.goto(`${base}/profil`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.bloc-compte')
  verifier(!(await page.evaluate(() => document.body.innerText)).includes(email), 'marqueur de déconnexion : compte masqué malgré le contexte')
  await attendre(page, async () => (await sessionServeur(page)) === 401, 'marqueur rejoué : cookie révoqué')
  await attendre(page, () => page.evaluate(() => !sessionStorage.getItem('cuisine.account.pending-logout.v1')), 'marqueur levé')
  verifier(true, 'marqueur de déconnexion rejoué puis levé')

  // 10. Reconnexion puis suppression du compte (Paramètres).
  await connecter(page, email)
  await attendre(page, () => page.url() === `${base}/`, 'reconnexion 2')
  await page.goto(`${base}/parametres`, { waitUntil: 'domcontentloaded' })
  await cliquerTexte(page, 'button', 'Supprimer ce compte')
  await remplir(page, '.groupe input[type="password"]', motDePasse)
  await cliquerTexte(page, 'button', 'Supprimer définitivement le compte')
  await attendre(page, () => page.url() === `${base}/`, 'retour après suppression', 30_000)
  s = await stockage(page)
  verifier(!s['cuisine.account.context.v1'] && !s['cuisine.account.pending-delete.v1'] && JSON.parse(s['cuisine.account.deleted-legacy-emails.v1']).includes(email), 'suppression : contexte effacé, adresse bloquée pour la migration')
  await connecter(page, email)
  await page.waitForSelector('.compte-erreur', { timeout: 30_000 })
  verifier(/incorrect/.test(await page.$eval('.compte-erreur', (e) => e.textContent)), 'suppression : la connexion est refusée ensuite')
  await c1.close()

  // 11. Ancien compte local (meshi.users.v1) : migration après vérification du mot de passe.
  const { contexte: c2, page: p2 } = await nouvellePage('ancien')
  const emailAncien = `essai-ancien-${suffixe}@example.test`
  const sel = randomBytes(16)
  const empreinte = pbkdf2Sync(motDePasse, sel, 180_000, 32, 'sha256').toString('base64')
  await p2.goto(`${base}/connexion`, { waitUntil: 'domcontentloaded' })
  await p2.evaluate((u) => {
    localStorage.setItem('meshi.users.v1', JSON.stringify([u]))
    localStorage.setItem('meshi.session.v1', u.id)
  }, { id: 'ancien-1', name: 'Ancien Profil', email: emailAncien, passwordHash: empreinte, passwordSalt: sel.toString('base64'), createdAt: '2026-08-01T10:00:00.000Z', favorites: [r4], preferences: { householdSize: 4 } })
  await connecter(p2, emailAncien)
  await attendre(p2, () => p2.url() === `${base}/`, 'migration de l’ancien compte', 40_000)
  const d2 = await serveur(p2)
  verifier(d2.corps.user.name === 'Ancien Profil' && d2.corps.user.favorites.includes(r4) && d2.corps.user.preferences.householdSize === 4, 'ancien compte local : compte créé (legacy-migration) et données reprises')
  s = await stockage(p2)
  verifier(JSON.parse(s['meshi.users.v1']).length === 0 && !s['meshi.session.v1'], 'ancien compte local : empreinte effacée après confirmation du serveur')
  await c2.close()

  // 12. Mode découverte : écrit dans meshi.guest.v1, sans compte.
  const { contexte: c3, page: p3 } = await nouvellePage('decouverte')
  await p3.goto(`${base}/connexion`, { waitUntil: 'domcontentloaded' })
  await cliquerTexte(p3, 'button', 'Découvrir sans compte')
  await attendre(p3, () => p3.url() === `${base}/`, 'accueil en mode découverte')
  await ouvrirFiche(p3, r5)
  await basculerFavori(p3, true)
  s = await stockage(p3)
  verifier(s['meshi.guest.active'] === '1' && JSON.parse(s['meshi.guest.v1']).favorites.includes(r5) && !s['cuisine.account.context.v1'], 'mode découverte : favori écrit dans meshi.guest.v1')
  await p3.reload({ waitUntil: 'domcontentloaded' })
  await attendre(p3, async () => (await signet(p3)) === 'true', 'mode découverte relu')
  verifier(true, 'mode découverte : relu après rechargement')
  await c3.close()

  verifier(erreurs.length === 0, `aucune erreur de page (${erreurs.join(' | ')})`)
  console.log(`\n${resultats.length} vérifications réussies.`)
} catch (e) {
  console.error(e.message)
  if (erreurs.length) console.error('Erreurs de page :', erreurs)
  process.exitCode = 1
} finally {
  await navigateur.close()
}
