// Étape 4 de la refonte : cas de référence de la synchronisation hors ligne (journal granulaire),
// produits par le code actuel (src/lib/accountApi.ts) pour le cœur Rust.
//   node scripts/export-references-synchro.mjs [fichier]   (défaut : rust/donnees/references-synchro.json)
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { createServer } from 'vite'

const sortie = resolve(process.argv[2] ?? 'rust/donnees/references-synchro.json')
// Les fonctions du journal ne sont pas exportées : on les expose ici, sans toucher au fichier.
const exposer = { name: 'exposer-journal', transform(code, id) { if (id.endsWith('/src/lib/accountApi.ts')) return `${code}\nexport { makeDelta as __makeDelta, applyDelta as __applyDelta, compactOutbox as __compactOutbox }\n` } }
const vite = await createServer({ root: process.cwd(), configFile: false, logLevel: 'silent', plugins: [exposer], server: { middlewareMode: true }, appType: 'custom' })
try {
  const api = await vite.ssrLoadModule('/src/lib/accountApi.ts')
  const { defaultPreferences } = await vite.ssrLoadModule('/src/types.ts')
  const { normalizeMealCountsByCountry } = await vite.ssrLoadModule('/src/lib/countryStorage.ts')
  const clone = (v) => structuredClone(v)
  const u0 = {
    id: '6f1c2a9e-1111-4222-8333-444455556666', name: 'Essai', email: 'essai@example.test', createdAt: '2026-12-01T10:00:00.000Z',
    activeCountry: 'JP', preferences: { ...defaultPreferences }, mealCountsByCountry: normalizeMealCountsByCountry(undefined, defaultPreferences),
    favorites: ['jp-001-a', 'th-002-b'], plans: { '2026-W50': { weekKey: '2026-W50', country: 'JP', generatedAt: '2026-12-06T08:00:00.000Z', slots: {
      '2026-12-07:lunch': { recipeId: 'jp-201-x', servings: 2, locked: false, country: 'JP' },
      '2026-12-07:dinner': { recipeId: 'jp-401-y', servings: 2, locked: true, country: 'JP' },
    } } }, recentlyViewed: ['jp-001-a', 'kr-005-c'], shoppingChecks: { 'week:2026-W50': ['ail::', 'riz::g'] }, recipeNotes: { 'jp-001-a': 'Moins de sel.' },
  }
  const modifs = [
    ['favori ajouté', (u) => { u.favorites.push('fr-010-z') }],
    ['favori retiré', (u) => { u.favorites = u.favorites.filter((f) => f !== 'jp-001-a') }],
    ['pays actif', (u) => { u.activeCountry = 'IT' }],
    ['préférences simples', (u) => { u.preferences.householdSize = 4; u.preferences.maxMinutes = 30; u.preferences.diet = 'Végétarien' }],
    ['ingrédients à éviter', (u) => { u.preferences.excludedIngredients = ['coriandre', 'porc']; u.preferences.excludedAllergens = ['Gluten'] }],
    ['goûters par pays', (u) => { u.mealCountsByCountry.JP.snacksPerDay = 3; u.mealCountsByCountry.FR.dessertsPerDay = 0 }],
    ['créneau ajouté', (u) => { u.plans['2026-W50'].slots['2026-12-08:snack:1'] = { recipeId: 'jp-601-s', servings: 2, locked: false, country: 'JP' } }],
    ['créneau retiré', (u) => { delete u.plans['2026-W50'].slots['2026-12-07:lunch'] }],
    ['créneau verrouillé', (u) => { u.plans['2026-W50'].slots['2026-12-07:lunch'].locked = true }],
    ['nouvelle semaine', (u) => { u.plans['2026-W51'] = { weekKey: '2026-W51', country: 'FR', slots: { '2026-12-14:dinner': { recipeId: 'fr-401-a', servings: 3, locked: false, country: 'FR' } } } }],
    ['semaine supprimée', (u) => { delete u.plans['2026-W50'] }],
    ['date de génération', (u) => { delete u.plans['2026-W50'].generatedAt }],
    ['courses cochées', (u) => { u.shoppingChecks['week:2026-W50'].push('oignon::'); u.shoppingChecks['day:2026-12-07'] = ['sel::'] }],
    ['courses décochées', (u) => { u.shoppingChecks['week:2026-W50'] = ['riz::g'] }],
    ['note modifiée', (u) => { u.recipeNotes['jp-001-a'] = 'Moins de sel, plus de gingembre.' }],
    ['note ajoutée', (u) => { u.recipeNotes['kr-005-c'] = 'Très bon froid.' }],
    ['note supprimée', (u) => { delete u.recipeNotes['jp-001-a'] }],
    ['vu récemment', (u) => { u.recentlyViewed = ['vn-007-q', ...u.recentlyViewed] }],
    ['rien', () => {}],
    ['tout à la fois', (u) => { u.favorites.push('ma-003-k'); u.preferences.variety = 'Maximale'; u.plans['2026-W50'].slots['2026-12-07:dinner'].servings = 5; u.recipeNotes['th-002-b'] = 'Piment doux.'; u.recentlyViewed.unshift('ma-003-k') }],
  ]
  // Pendant ce temps, le serveur a reçu d’autres changements (autre appareil).
  const serveur = clone(u0)
  serveur.favorites.push('gr-111-p'); serveur.activeCountry = 'KR'; serveur.preferences.maxMinutes = 60
  serveur.plans['2026-W50'].slots['2026-12-09:lunch'] = { recipeId: 'kr-210-l', servings: 2, locked: false, country: 'KR' }
  serveur.shoppingChecks['week:2026-W50'].push('tofu::g'); serveur.recipeNotes['jp-001-a'] = 'Note de l’autre appareil.'
  serveur.recentlyViewed = ['gr-111-p', ...serveur.recentlyViewed]

  const cas = modifs.map(([nom, f]) => {
    const apres = clone(u0); f(apres)
    const delta = api.__makeDelta(u0, apres)
    return { nom, avant: u0, apres, delta, surServeur: api.__applyDelta(serveur, delta), surAvant: api.__applyDelta(u0, delta) }
  })
  // Compactage : toutes les modifications à la suite, puis fusion en une entrée (et entrée protégée).
  const entrees = []; let courant = clone(u0)
  for (const [i, [, f]] of modifs.entries()) {
    const suivant = clone(courant); f(suivant)
    const delta = api.__makeDelta(courant, suivant)
    if (delta.changes.length) entrees.push({ mutationId: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`, createdAt: `2026-12-06T09:${String(i).padStart(2, '0')}:00.000Z`, delta })
    if (['créneau retiré', 'semaine supprimée'].includes(modifs[i][0])) continue
    courant = suivant
  }
  const sansId = (liste) => liste.map(({ mutationId, ...e }) => ({ mutationId: mutationId.startsWith('00000000-') ? mutationId : '(nouveau)', ...e }))
  const compactage = {
    entrees,
    compacte: sansId(api.__compactOutbox(entrees)),
    protege: entrees[3].mutationId,
    compacteProtege: sansId(api.__compactOutbox(entrees, entrees[3].mutationId)),
    final: courant,
  }
  await mkdir(dirname(sortie), { recursive: true })
  await writeFile(sortie, JSON.stringify({ version: 1, serveur, cas, compactage }))
  console.log(`${cas.length} cas, ${entrees.length} entrées à compacter → ${sortie}`)
} finally {
  await vite.close()
}
