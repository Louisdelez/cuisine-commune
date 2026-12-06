// Exporte un index léger du catalogue (pour le prototype Rust de l’étape 2) :
// une ligne par recette, colonnes fixes, sans les ingrédients ni les étapes.
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createServer } from 'vite'

const root = process.cwd()
const out = resolve(root, process.argv[2] ?? 'rust/prototype/public/catalogue.json')
const vite = await createServer({ root, configFile: false, logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom' })
try {
  const { recipes } = await vite.ssrLoadModule('/src/data/recipes.ts')
  const { getRecipePhotoPath } = await vite.ssrLoadModule('/src/lib/recipePhotos.ts')
  const { countries } = await vite.ssrLoadModule('/src/data/countries.ts')
  const meals = ['breakfast', 'lunch', 'dinner', 'snack', 'dessert']
  const rows = recipes.map((recipe) => [
    recipe.id,
    recipe.title,
    recipe.country,
    meals.reduce((mask, meal, index) => (recipe.mealTypes.includes(meal) ? mask | (1 << index) : mask), 0),
    recipe.totalTime,
    getRecipePhotoPath(recipe.id, 160) ?? '',
    recipe.category,
    recipe.mainIngredient,
  ])
  const pays = Object.fromEntries(Object.entries(countries).map(([code, c]) => [code, c.name]))
  const text = JSON.stringify({ version: 1, colonnes: ['id', 'titre', 'pays', 'moments', 'minutes', 'image', 'categorie', 'ingredient'], pays, recettes: rows })
  await writeFile(out, text)
  console.log(`${rows.length} recettes → ${out} (${Math.round(text.length / 1024)} Ko)`)
} finally {
  await vite.close()
}
