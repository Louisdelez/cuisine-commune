// Étape 6 de la refonte : répétition du passage de l’application actuelle à la nouvelle (et retour),
// sur la MÊME adresse, avec des profils d’utilisateurs différents. Lancé par
// rust/appli/outils/essai-bascule.sh (serveur Rust + PostgreSQL jetable + dossier servi basculable).
//   node scripts/essai-bascule.mjs <adresse> <dossier servi> <dist actuelle> <dist nouvelle>
//   ESSAIS=10 PROFILS=invite,connecte,… (défaut : tous)
import { execFileSync } from 'node:child_process'
import puppeteer from 'puppeteer-core'
import { browserPath } from './browser-path.mjs'

const [adresse, servi, distActuelle, distNouvelle] = process.argv.slice(2)
const essais = Number(process.env.ESSAIS ?? 10)
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const servir = (dossier) => execFileSync('rsync', ['-a', '--delete', `${dossier}/`, `${servi}/`])
const MOT_DE_PASSE = 'Mot-de-passe-bascule-2026'
const FAV_A = 'jp-001-ochazuke-saumon-grille'
const FAV_B = 'th-211-pad-thai-kung-haeng'
const IMAGES = ['/recipe-illustrations/jp/160/jp-001-ochazuke-saumon-grille-b21e4a2dfde1.webp', '/recipe-illustrations/th/160/th-211-pad-thai-kung-haeng-3b1bc4b9e419.webp']
const CLES = ['cuisine.account.context.v1', 'cuisine.account.pending-logout.v1', 'cuisine.account.pending-delete.v1', 'meshi.guest.v1', 'meshi.guest.active', 'cuisine.social.seen.v1', 'miatlas.social.stories.v1', 'meshi.users.v1']

const uuid = () => crypto.randomUUID()
// Au changement de version, l’application se recharge d’elle-même : une navigation lancée au même
// instant est interrompue (ERR_ABORTED). On la relance, c’est ce que verrait la personne.
async function aller(page, url) {
  for (let i = 0; ; i += 1) {
    try { return await page.goto(url, { waitUntil: 'load' }) } catch (e) {
      if (i >= 3 || !/ERR_ABORTED|frame was detached|Navigating frame/.test(e.message)) throw e
      await new Promise((r) => setTimeout(r, 1500))
    }
  }
}
const invite = (extra = {}) => ({
  id: 'guest', name: 'Invité', email: '', createdAt: '2026-12-01T10:00:00.000Z', activeCountry: 'JP',
  preferences: { householdSize: 2, snacksPerDay: 1, dessertsPerDay: 1, maxMinutes: 45, budget: 'Tous', diet: 'Tous', excludedAllergens: [], excludedIngredients: [], variety: 'Équilibrée' },
  mealCountsByCountry: {}, favorites: [FAV_A], recentlyViewed: [],
  plans: { '2026-W50': { weekKey: '2026-W50', country: 'KR', slots: { '2026-12-10:dinner': { recipeId: 'kr-201-bibimbap-jeonju', servings: 2, locked: false, country: 'KR' } } } },
  shoppingChecks: { 'week:2026-W50': ['riz rond cuit::g'] }, recipeNotes: { [FAV_A]: 'Moins de sel' }, ...extra,
})

// --- Outils dans la page --------------------------------------------------------------------
const etat = (page) => page.evaluate(async (cles) => {
  const stockage = Object.fromEntries(cles.map((c) => [c, localStorage.getItem(c)]))
  for (let i = 0; i < localStorage.length; i++) { const c = localStorage.key(i); if (c.startsWith('cuisine.sync.outbox.v1:') || c.startsWith('cuisine.v2.sync.ecartes:')) stockage[c] = localStorage.getItem(c) }
  const caches_ = {}
  for (const nom of await caches.keys()) caches_[nom] = (await (await caches.open(nom)).keys()).length
  const reg = await navigator.serviceWorker.getRegistration('/')
  return { stockage, caches: caches_, sw: reg?.active?.scriptURL ?? null }
}, CLES)
const api = (page, methode, chemin, corps, csrf) => page.evaluate(async (m, c, b, j) => {
  const r = await fetch(c, { method: m, credentials: 'same-origin', headers: { 'X-Essai': '1', ...(b ? { 'Content-Type': 'application/json' } : {}), ...(j ? { 'X-CSRF-Token': j } : {}) }, body: b ? JSON.stringify(b) : undefined })
  return { statut: r.status, corps: r.status === 204 ? null : await r.json().catch(() => null) }
}, methode, chemin, corps ?? null, csrf ?? null)
const ancienneApp = (page) => page.waitForSelector('.auth-page, .home-view, .app-nav', { timeout: 120_000 })
const nouvelleApp = (page) => page.waitForFunction(() => !document.getElementById('boot') && document.querySelector('#main')?.children.length > 0 && Boolean(document.querySelector('#main .app, #main .message-plein, #main main, #main header, #main form')), { timeout: 120_000 })
const estNouvelle = (page) => page.evaluate(() => Boolean(document.querySelector('script[src^="/boot.mjs"]')))

async function connecter(page, label) {
  const email = `bascule-${label}-${uuid().slice(0, 8)}@example.test`
  const r = await api(page, 'POST', '/api/auth/register', { name: `Bascule ${label}`, email, password: MOT_DE_PASSE, intent: 'create' })
  if (r.statut !== 201 && r.statut !== 200) throw new Error(`inscription ${r.statut} ${JSON.stringify(r.corps)}`)
  const contexte = { userId: r.corps.user.id, revision: r.corps.revision, csrfToken: r.corps.csrfToken, serverSnapshot: r.corps.user }
  await page.evaluate((c) => localStorage.setItem('cuisine.account.context.v1', JSON.stringify(c)), contexte)
  return contexte
}
const journal = (id, entrees) => [`cuisine.sync.outbox.v1:${encodeURIComponent(id)}`, JSON.stringify(entrees)]
const entree = (createdAt, changes) => ({ mutationId: uuid(), createdAt, delta: { changes } })
const favori = (add, remove = []) => ({ kind: 'set', path: ['favorites'], add, remove })
const ecrire = (page, paires) => page.evaluate((p) => { for (const [k, v] of p) v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v) }, paires)

// --- Profils : préparer (application actuelle), vérifier (nouvelle), vérifier au retour --------
const PROFILS = {
  visiteur: {
    async preparer() {},
    async verifier(page, constats) {
      if (!page.url().includes('/connexion')) constats.push(`visiteur : arrive sur ${new URL(page.url()).pathname} au lieu de l’écran de connexion`)
    },
  },
  invite: {
    async preparer(page) { await ecrire(page, [['meshi.guest.v1', JSON.stringify(invite())], ['meshi.guest.active', '1']]) },
    async verifier(page, constats) {
      await aller(page, `${adresse}/recette/${FAV_A}`); await nouvelleApp(page); await pause(1500)
      const enregistre = await page.evaluate(() => document.querySelector('[aria-label="Retirer des enregistrements"]') !== null)
      if (!enregistre) constats.push('invité : le favori n’apparaît pas comme enregistré')
      await aller(page, `${adresse}/courses`); await nouvelleApp(page)
      const p = await page.evaluate(() => ({ g: JSON.parse(localStorage.getItem('meshi.guest.v1') ?? '{}') }))
      if (!p.g.plans?.['2026-W50']?.slots?.['2026-12-10:dinner']) constats.push('invité : planning perdu')
      if (p.g.recipeNotes?.[FAV_A] !== 'Moins de sel') constats.push('invité : note perdue')
      if (!p.g.shoppingChecks?.['week:2026-W50']?.includes('riz rond cuit::g')) constats.push('invité : coche de courses perdue')
    },
  },
  connecte: {
    async preparer(page, ctx) {
      ctx.c = await connecter(page, 'connecte')
      const r = await api(page, 'PUT', '/api/sync', { baseRevision: ctx.c.revision, mutationId: uuid(), snapshot: { ...ctx.c.serverSnapshot, favorites: [FAV_A] } }, ctx.c.csrfToken)
      if (r.statut !== 200) throw new Error(`préparation ${r.statut}`)
      await ecrire(page, [['cuisine.account.context.v1', JSON.stringify({ userId: ctx.c.userId, revision: r.corps.revision, csrfToken: ctx.c.csrfToken, serverSnapshot: r.corps.user })]])
    },
    async verifier(page, constats) {
      const s = await api(page, 'GET', '/api/auth/session')
      if (s.statut !== 200) constats.push(`connecté : session perdue (${s.statut})`)
      await aller(page, `${adresse}/recette/${FAV_A}`); await nouvelleApp(page); await pause(1500)
      if (!(await page.evaluate(() => document.querySelector('[aria-label="Retirer des enregistrements"]') !== null))) constats.push('connecté : favori non affiché')
    },
  },
  en_attente: {
    async preparer(page, ctx) {
      ctx.c = await connecter(page, 'attente')
      ctx.e = entree('2026-12-06T09:00:00.000Z', [favori([FAV_B])])
      await ecrire(page, [journal(ctx.c.userId, [ctx.e])])
    },
    async verifier(page, constats, ctx) {
      await pause(4000)
      const r = await api(page, 'GET', '/api/sync')
      if (!r.corps?.user?.favorites?.includes(FAV_B)) constats.push('changement en attente : pas envoyé après la bascule')
      const reste = await page.evaluate((id) => localStorage.getItem(`cuisine.sync.outbox.v1:${encodeURIComponent(id)}`), ctx.c.userId)
      if (reste && JSON.parse(reste).length) constats.push('changement en attente : toujours dans le journal')
    },
  },
  refuse_en_tete: {
    async preparer(page, ctx) {
      ctx.c = await connecter(page, 'refuse')
      await ecrire(page, [journal(ctx.c.userId, [entree('2026-12-06T09:00:00.000Z', [favori(['PAS UNE RECETTE'])]), entree('2026-12-06T09:01:00.000Z', [favori([FAV_B])])])])
    },
    async verifier(page, constats, ctx) {
      await pause(4000)
      const r = await api(page, 'GET', '/api/sync')
      if (!r.corps?.user?.favorites?.includes(FAV_B)) constats.push('refus en tête : le changement suivant n’est pas parti')
      const ecartes = await page.evaluate((id) => JSON.parse(localStorage.getItem(`cuisine.v2.sync.ecartes:${encodeURIComponent(id)}`) ?? '[]'), ctx.c.userId)
      if (ecartes.length !== 1) constats.push(`refus en tête : ${ecartes.length} changement(s) mis de côté au lieu de 1`)
    },
  },
  vieux_changement: {
    async preparer(page, ctx) {
      ctx.c = await connecter(page, 'vieux')
      // Un autre appareil a changé le pays actif après le changement local.
      const autre = await api(page, 'PUT', '/api/sync', { baseRevision: ctx.c.revision, mutationId: uuid(), snapshot: { ...ctx.c.serverSnapshot, activeCountry: 'KR' } }, ctx.c.csrfToken)
      if (autre.statut !== 200) throw new Error(`autre appareil ${autre.statut}`)
      await ecrire(page, [journal(ctx.c.userId, [entree('2026-12-01T09:00:00.000Z', [{ kind: 'value', path: ['activeCountry'], beforePresent: true, before: 'JP', afterPresent: true, after: 'IT' }, favori([FAV_B])])])])
    },
    async verifier(page, constats) {
      await pause(4000)
      const r = await api(page, 'GET', '/api/sync')
      if (r.corps?.user?.activeCountry !== 'KR') constats.push(`vieux changement : la valeur plus récente a été écrasée (${r.corps?.user?.activeCountry})`)
      if (!r.corps?.user?.favorites?.includes(FAV_B)) constats.push('vieux changement : l’ajout de favori est perdu')
    },
  },
  deconnexion_en_attente: {
    async preparer(page, ctx) {
      ctx.c = await connecter(page, 'sortie')
      await ecrire(page, [['cuisine.account.pending-logout.v1', JSON.stringify({ userId: ctx.c.userId, csrfToken: ctx.c.csrfToken, requestedAt: new Date().toISOString() })]])
    },
    async verifier(page, constats) {
      await pause(3000)
      const s = await api(page, 'GET', '/api/auth/session')
      if (s.statut !== 401) constats.push(`déconnexion en attente : session toujours ouverte (${s.statut})`)
      if (await page.evaluate(() => localStorage.getItem('cuisine.account.pending-logout.v1'))) constats.push('déconnexion en attente : marqueur non levé')
    },
  },
  hors_ligne_a_la_bascule: {
    async preparer(page) { await ecrire(page, [['meshi.guest.v1', JSON.stringify(invite())], ['meshi.guest.active', '1']]) },
    horsLigne: true,
    async verifier() {},
  },
}

// --- Déroulé d’un essai -----------------------------------------------------------------------
async function essai(browser, nom, profil) {
  const contexte = await browser.createBrowserContext()
  const page = await contexte.newPage()
  await page.setViewport({ width: 390, height: 844 })
  const constats = []
  const ctx = {}
  try {
    servir(distActuelle)
    await aller(page, adresse)
    await ancienneApp(page)
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.setRequestInterception(true)
    let bloquer = true
    // Tant que l’application actuelle tourne, ses envois au serveur sont retenus : les changements
    // préparés restent « en attente » au moment de la bascule.
    page.on('request', (r) => (bloquer && r.method() === 'PUT' && r.url().endsWith('/api/sync') && !r.headers()['x-essai'] ? r.abort('internetdisconnected') : r.continue()))
    await profil.preparer(page, ctx)
    await page.reload({ waitUntil: 'load' })
    await ancienneApp(page)
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), { timeout: 30_000 })
    await page.evaluate(async (urls) => { for (const u of urls) await fetch(u) }, IMAGES)
    await pause(400)
    const avant = await etat(page)

    // Bascule vers la nouvelle application (même adresse).
    servir(distNouvelle)
    if (profil.horsLigne) {
      // Le catalogue ne peut pas être téléchargé en entier (réseau coupé en cours de route) :
      // la nouvelle version ne doit pas prendre la main, l’application actuelle reste utilisable.
      execFileSync('rm', ['-f', `${servi}/catalogue/NP.fiches.json`])
      await page.evaluate(async () => { try { await (await navigator.serviceWorker.getRegistration('/')).update() } catch {} })
      await pause(8000)
      await page.reload({ waitUntil: 'load' })
      await ancienneApp(page).catch(() => constats.push('catalogue incomplet : l’application actuelle ne s’ouvre plus'))
      if (await estNouvelle(page)) constats.push('catalogue incomplet : la nouvelle version a pris la main sans tout son catalogue')
      servir(distNouvelle)
    }
    bloquer = false
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration('/')).update() })
    await page.waitForFunction(async () => (await caches.keys()).some((n) => n.startsWith('cuisine-coquille-')) && !(await caches.keys()).some((n) => n.startsWith('workbox-precache')), { timeout: 180_000, polling: 500 })
    await aller(page, adresse)
    await nouvelleApp(page)
    if (!(await estNouvelle(page))) constats.push('la nouvelle application ne s’est pas ouverte')
    const apres = await etat(page)
    for (const [nomCache, n] of Object.entries(avant.caches)) if (!nomCache.startsWith('workbox') && (apres.caches[nomCache] ?? 0) < n) constats.push(`bascule : cache ${nomCache} vidé`)
    for (const cle of ['meshi.guest.v1', 'meshi.guest.active', 'cuisine.social.seen.v1', 'meshi.users.v1']) if (avant.stockage[cle] !== apres.stockage[cle]) constats.push(`bascule : ${cle} modifiée`)
    const catalogue = apres.caches['cuisine-catalogue-v1'] ?? 0
    if (catalogue < 29 * 3) constats.push(`catalogue hors ligne incomplet (${catalogue} fichiers)`)
    await profil.verifier(page, constats, ctx)
    const pendant = await etat(page)

    // Retour arrière vers l’application actuelle : rien n’est perdu.
    servir(distActuelle)
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration('/')).update() })
    await page.waitForFunction(async () => (await caches.keys()).some((n) => n.startsWith('workbox-precache')), { timeout: 120_000, polling: 500 })
    await pause(800)
    await aller(page, adresse)
    await ancienneApp(page)
    const retour = await etat(page)
    for (const [cle, v] of Object.entries(pendant.stockage)) if (cle.startsWith('meshi.') && retour.stockage[cle] !== v) constats.push(`retour : ${cle} modifiée`)
    for (const [nomCache, n] of Object.entries(avant.caches)) if (!nomCache.startsWith('workbox') && (retour.caches[nomCache] ?? 0) < n) constats.push(`retour : cache ${nomCache} vidé`)
    if (ctx.c && nom !== 'deconnexion_en_attente') {
      const s = await api(page, 'GET', '/api/auth/session')
      if (s.statut !== 200) constats.push(`retour : session perdue (${s.statut})`)
    }
  } catch (error) {
    constats.push(`erreur : ${error.message.split('\n')[0]}`)
  } finally {
    await contexte.close()
  }
  return constats
}

const choisis = (process.env.PROFILS ?? Object.keys(PROFILS).join(',')).split(',')
const browser = await puppeteer.launch({ executablePath: browserPath(), headless: true, timeout: 180_000, protocolTimeout: 300_000, args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const bilan = {}
for (const nom of choisis) {
  bilan[nom] = { reussis: 0, essais, echecs: [] }
  for (let i = 1; i <= essais; i += 1) {
    const constats = await essai(browser, nom, PROFILS[nom])
    if (constats.length === 0) bilan[nom].reussis += 1
    else bilan[nom].echecs.push({ essai: i, constats })
    console.error(`${nom} ${i}/${essais} : ${constats.length ? 'ÉCHEC ' + constats.join(' | ') : 'réussi'}`)
  }
}
await browser.close()
console.log(JSON.stringify(bilan, null, 2))
process.exitCode = Object.values(bilan).every((b) => b.reussis === b.essais) ? 0 : 1
