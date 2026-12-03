// Contrôle rapide d'un fichier de familles suisses.
// Usage : node scripts/check-swiss-families.mjs src/data/swiss/breakfast-a.ts breakfast 1
import { createServer } from 'vite'

const [file, meal, startValue] = process.argv.slice(2)
if (!file || !meal || !startValue) {
  console.error('Usage : node scripts/check-swiss-families.mjs <fichier> <breakfast|lunch|dinner|snack|dessert> <numéro de départ>')
  process.exit(2)
}

const vite = await createServer({ root: process.cwd(), configFile: false, logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom' })
let failed = false
try {
  const { families } = await vite.ssrLoadModule('/' + file.replace(/^\.?\//, ''))
  const { createSwissRecipes } = await vite.ssrLoadModule("/src/data/swiss-catalog.ts")
  const { frenchMeatPattern, frenchFishPattern } = await vite.ssrLoadModule("/src/data/french-catalog.ts")
  const recipes = createSwissRecipes(families, { meal, start: Number(startValue) })
  const problems = []
  for (const recipe of recipes) {
    const text = recipe.ingredients.map(({ item }) => item).join(' · ')
    if (recipe.dietary.includes('Végétarien') && (frenchMeatPattern.test(text) || frenchFishPattern.test(text))) problems.push(`${recipe.id} : régime végétarien alors qu’il contient viande ou poisson`)
  }
  const titles = new Set(recipes.map((recipe) => recipe.title))
  if (titles.size !== recipes.length) problems.push('titres dupliqués')
  if (new Set(recipes.map((recipe) => recipe.nativeTitle)).size !== recipes.length) problems.push('noms locaux dupliqués')
  console.log(`${families.length} familles, ${recipes.length} recettes générées (${recipes[0]?.id} → ${recipes.at(-1)?.id}).`)
  const sample = recipes[Math.min(3, recipes.length - 1)]
  console.log(JSON.stringify({ title: sample.title, nativeTitle: sample.nativeTitle, nativeLanguage: sample.nativeLanguage, dietary: sample.dietary, allergens: sample.allergens, calories: sample.calories, ingredients: sample.ingredients, steps: sample.steps }, null, 2))
  const dietSummary = recipes.map((recipe) => `${recipe.id.slice(0, 6)} ${recipe.dietary[0].padEnd(11)} ${recipe.allergens.join(', ')} | ${recipe.title} | ${recipe.nativeTitle}`)
  console.log(dietSummary.join('\n'))
  if (problems.length) {
    failed = true
    console.error(problems.join('\n'))
  }
} catch (error) {
  failed = true
  console.error(error instanceof Error ? error.message : error)
} finally {
  await vite.close()
}
process.exit(failed ? 1 : 0)
