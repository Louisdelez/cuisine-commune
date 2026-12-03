// Contrôle d’un pays complet (800 fiches) : node scripts/check-world-country.mjs <code>
import { createServer } from 'vite'

const code = (process.argv[2] ?? '').toLowerCase()
if (!/^[a-z]{2}$/.test(code)) { console.error('Usage : node scripts/check-world-country.mjs <code>'); process.exit(2) }
const vite = await createServer({ root: process.cwd(), configFile: false, logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom' })
let failed = false
try {
  const { recipes } = await vite.ssrLoadModule(`/src/data/world/${code}/index.ts`)
  const meals = ['breakfast', 'lunch', 'dinner', 'snack', 'dessert'].map((meal) => `${meal} ${recipes.filter((r) => r.mealTypes.includes(meal)).length}`)
  console.log(`${recipes.length} fiches (${meals.join(', ')}) ; régimes : ${[...new Set(recipes.map((r) => r.dietary[0]))].map((d) => `${d} ${recipes.filter((r) => r.dietary[0] === d).length}`).join(', ')}`)
  if (recipes.length !== 800) failed = true
} catch (error) {
  failed = true
  console.error(error instanceof Error ? error.message : error)
} finally {
  await vite.close()
}
process.exit(failed ? 1 : 0)
