// Étape 4 de la refonte : cas de référence produits par le code actuel (TypeScript), que le cœur
// Rust doit reproduire exactement : plannings générés (graine fixe), listes de courses, clés de
// recherche, ingrédients à éviter et pertinence de la recherche.
//   node scripts/export-references-coeur.mjs [fichier]   (défaut : rust/donnees/references-coeur.json)
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { createServer } from 'vite'

const sortie = resolve(process.argv[2] ?? 'rust/donnees/references-coeur.json')
const vite = await createServer({ root: process.cwd(), configFile: false, logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom' })
try {
  const { recipes } = await vite.ssrLoadModule('/src/data/recipes.ts')
  const { defaultPreferences } = await vite.ssrLoadModule('/src/types.ts')
  const { generatePlanRange } = await vite.ssrLoadModule('/src/lib/planner.ts')
  const { getWeekDays } = await vite.ssrLoadModule('/src/lib/date.ts')
  const { aggregateShoppingList, getShoppingScope, formatShoppingQuantity } = await vite.ssrLoadModule('/src/lib/shopping.ts')
  const { searchKey, mentionsIngredient, recipeSearchScore, searchTokens } = await vite.ssrLoadModule('/src/lib/recipeSearch.ts')
  const { addDays, format } = await import('date-fns')
  const { countries } = await vite.ssrLoadModule('/src/data/countries.ts')
  const pays = Object.fromEntries(Object.entries(countries).map(([code, c]) => [code, { name: c.name, adjective: c.adjective }]))

  const jour = (texte) => { const [a, m, j] = texte.split('-').map(Number); return new Date(a, m - 1, j) }
  const jours = (debut, n) => Array.from({ length: n }, (_, i) => addDays(jour(debut), i))
  const sansDate = (plans) => plans.map(({ generatedAt: _g, ...plan }) => plan)

  const scenarios = [
    { nom: 'semaine par défaut, toutes cuisines', debut: '2026-12-07', n: 7, preferences: {}, options: { keepExisting: false, meals: ['breakfast', 'lunch', 'snack', 'dinner', 'dessert'], seed: 42 } },
    { nom: 'semaine Japon, végétarien, 30 min', debut: '2026-12-07', n: 7, preferences: { diet: 'Végétarien', maxMinutes: 30 }, options: { keepExisting: false, meals: ['breakfast', 'lunch', 'dinner'], seed: 7, cuisine: 'JP' } },
    { nom: 'semaine France, sans bœuf ni gluten, variété maximale', debut: '2026-12-14', n: 7, preferences: { excludedIngredients: ['boeuf', 'porc'], excludedAllergens: ['Gluten'], variety: 'Maximale', maxMinutes: 90 }, options: { keepExisting: false, meals: ['lunch', 'dinner'], seed: 1234, cuisine: 'FR' } },
    { nom: 'un pays par jour', debut: '2026-12-07', n: 7, preferences: { snacksPerDay: 2, dessertsPerDay: 0 }, options: { keepExisting: false, meals: ['breakfast', 'lunch', 'snack', 'dinner'], seed: 99, countryByDate: { '2026-12-07': 'JP', '2026-12-08': 'TH', '2026-12-09': 'IT', '2026-12-10': 'MA', '2026-12-11': 'VN', '2026-12-12': 'NP', '2026-12-13': 'GR' } } },
    { nom: 'un jour seul, petit budget', debut: '2026-12-10', n: 1, preferences: { budget: 'Petit', householdSize: 4 }, options: { keepExisting: false, meals: ['breakfast', 'lunch', 'dinner', 'dessert'], seed: 5 } },
    { nom: 'mois de décembre, Corée du Sud', debut: '2026-12-01', n: 31, preferences: { maxMinutes: 60, dessertsPerDay: 2 }, options: { keepExisting: false, meals: ['breakfast', 'lunch', 'snack', 'dinner', 'dessert'], seed: 2026, cuisine: 'KR' } },
    { nom: 'garder l’existant et un repas verrouillé', debut: '2026-12-07', n: 7, preferences: {}, existant: true, options: { keepExisting: true, meals: ['breakfast', 'lunch', 'snack', 'dinner', 'dessert'], seed: 314 } },
    { nom: 'remplacer l’existant sauf le verrouillé', debut: '2026-12-07', n: 7, preferences: {}, existant: true, options: { keepExisting: false, meals: ['lunch', 'dinner'], seed: 315 } },
    { nom: 'Népal, végétalien', debut: '2026-12-07', n: 7, preferences: { diet: 'Végétalien', maxMinutes: 90 }, options: { keepExisting: false, meals: ['breakfast', 'lunch', 'dinner'], seed: 8, cuisine: 'NP' } },
  ]
  const existant = {
    '2026-W50': { weekKey: '2026-W50', country: 'JP', slots: {
      '2026-12-07:dinner': { recipeId: recipes.find((r) => r.country === 'JP' && r.mealTypes.includes('dinner')).id, servings: 2, locked: true, country: 'JP' },
      '2026-12-08:lunch': { recipeId: recipes.find((r) => r.country === 'TH' && r.mealTypes.includes('lunch')).id, servings: 3, locked: false, country: 'TH' },
      '2026-12-09:snack:3': { recipeId: recipes.find((r) => r.mealTypes.includes('snack')).id, servings: 2, locked: false, country: recipes.find((r) => r.mealTypes.includes('snack')).country },
    } },
  }
  const plannings = scenarios.map((s) => {
    const preferences = { ...defaultPreferences, ...s.preferences }
    const plans = generatePlanRange(recipes, jours(s.debut, s.n), preferences, s.existant ? existant : {}, s.options)
    return { nom: s.nom, debut: s.debut, jours: s.n, preferences, existants: s.existant ? existant : {}, options: s.options, resultat: sansDate(plans) }
  })

  // Courses : chaque planning généré, agrégé sur la semaine (ou le jour, ou le mois) de son début.
  const courses = plannings.map((p) => {
    const plans = Object.fromEntries(p.resultat.map((plan) => [plan.weekKey, plan]))
    const periode = p.jours === 1 ? 'day' : p.jours > 7 ? 'month' : 'week'
    const scope = getShoppingScope(periode, jour(p.debut))
    const liste = aggregateShoppingList(plans, recipes, scope)
    return {
      nom: p.nom, periode, ancre: p.debut, plans,
      resultat: { mealCount: liste.mealCount, countries: liste.countries, scopeKey: scope.key, items: liste.items.map((i) => ({ ...i, affiche: formatShoppingQuantity(i.quantity, i.unit) })) },
    }
  })

  // Clés de recherche : un échantillon de titres et d’ingrédients dans toutes les écritures.
  const echantillon = []
  for (const pays of [...new Set(recipes.map((r) => r.country))]) {
    const liste = recipes.filter((r) => r.country === pays)
    for (const r of [liste[0], liste[137], liste[401], liste[799]]) {
      echantillon.push(r.title, r.nativeTitle, r.romanizedTitle, r.ingredients[0].item, r.mainIngredient)
    }
  }
  echantillon.push('Bœuf', 'Œufs brouillés', 'l’ail', "l'ail", 'Pot-au-feu', 'Hambāgu', 'Phở bò', 'Dal bhāt', 'Ελληνική σαλάτα', 'Борщ', 'دجاج', 'दाल भात', 'Smørrebrød', 'Ærtesuppe', 'Straße', '  plusieurs   espaces  ', 'ÉLÉPHANT ÇA', 'café crème', 'piña colada', 'naïve façade')
  const cles = [...new Set(echantillon)].map((texte) => [texte, searchKey(texte)])
  const mentions = [
    ['Bœuf haché', 'oeuf'], ['Œufs frais', 'oeuf'], ['Lait de coco', 'lait de coco'], ['Épinards', 'epinards'], ['banh chuoi caramen', 'ramen'], ['Pâtes fraîches', 'pates'],
  ].map(([texte, ingredient]) => [texte, ingredient, mentionsIngredient(texte, ingredient)])
  const requetes = ['boeuf', 'oeuf', "l'ail", 'pot au feu', 'biryani mouton', 'ramen', 'riz', 'poulet curry', 'xyz']
  const pertinence = requetes.map((q) => {
    const mots = searchTokens(q)
    const scores = recipes.map((r) => recipeSearchScore(r, mots))
    const trouves = scores.filter((s) => s > 0).length
    const premiers = recipes.map((r, i) => [i, scores[i]]).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 10).map(([i, s]) => [recipes[i].id, s])
    return { requete: q, trouves, premiers }
  })

  await mkdir(dirname(sortie), { recursive: true })
  await writeFile(sortie, JSON.stringify({ version: 1, pays, plannings, courses, cles, mentions, pertinence }))
  const creneaux = plannings.reduce((s, p) => s + p.resultat.reduce((t, plan) => t + Object.keys(plan.slots).length, 0), 0)
  console.log(`${plannings.length} plannings (${creneaux} créneaux), ${courses.length} listes de courses, ${cles.length} clés, ${pertinence.length} recherches → ${sortie}`)
} finally {
  await vite.close()
}
