// Contrôle rapide d'un fichier de familles d'un pays « monde ».
// Usage : node scripts/check-world-families.mjs <CODE> src/data/world/<code>/breakfast-a.ts breakfast 1
import { createServer } from 'vite'

const [country, file, meal, startValue] = process.argv.slice(2)
if (!country || !file || !meal || !startValue) {
  console.error('Usage : node scripts/check-world-families.mjs <CODE> <fichier> <breakfast|lunch|dinner|snack|dessert> <numéro de départ>')
  process.exit(2)
}

const vite = await createServer({ root: process.cwd(), configFile: false, logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom' })
let failed = false
try {
  const { families } = await vite.ssrLoadModule('/' + file.replace(/^\.?\//, ''))
  const { createWorldRecipes } = await vite.ssrLoadModule('/src/data/world-catalog.ts')
  const { frenchMeatPattern, frenchFishPattern } = await vite.ssrLoadModule('/src/data/french-catalog.ts')
  const { worldCountries } = await vite.ssrLoadModule('/src/data/world/config.ts')
  const config = worldCountries[country]
  if (!config) throw new Error(`Pays inconnu : ${country}`)
  const recipes = createWorldRecipes(families, { country, countryName: config.name, nativeScript: config.nativeScript, meal, start: Number(startValue) })
  const problems = []
  for (const recipe of recipes) {
    const text = recipe.ingredients.map(({ item }) => item).join(' · ')
    if (recipe.dietary.includes('Végétarien') && (frenchMeatPattern.test(text) || frenchFishPattern.test(text))) problems.push(`${recipe.id} : régime végétarien alors qu’il contient viande ou poisson`)
  }
  if (new Set(recipes.map((recipe) => recipe.title)).size !== recipes.length) problems.push('titres dupliqués')
  if (new Set(recipes.map((recipe) => recipe.nativeTitle)).size !== recipes.length) problems.push('noms locaux dupliqués')
  console.log(`${families.length} familles, ${recipes.length} recettes générées (${recipes[0]?.id} → ${recipes.at(-1)?.id}).`)
  console.log(recipes.map((recipe) => `${recipe.id.slice(0, 6)} ${recipe.dietary[0].padEnd(11)} ${recipe.allergens.join(', ')} | ${recipe.title} | ${recipe.nativeTitle}`).join('\n'))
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
