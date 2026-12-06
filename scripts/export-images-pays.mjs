// Étape 4 de la refonte : références des images (rangées à part des recettes) et métadonnées
// des pays, pour le catalogue de la nouvelle application.
//   node scripts/export-images-pays.mjs [fichier]   (défaut : rust/donnees/images-pays.json)
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createServer } from 'vite'

const sortie = resolve(process.argv[2] ?? 'rust/donnees/images-pays.json')
const vite = await createServer({ root: process.cwd(), configFile: false, logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom' })
try {
  const { recipes } = await vite.ssrLoadModule('/src/data/recipes.ts')
  const { countries, countryCodes } = await vite.ssrLoadModule('/src/data/countries.ts')
  const { getRecipePhotoPath, getRecipePhotoCredit } = await vite.ssrLoadModule('/src/lib/recipePhotos.ts')
  const images = {}
  for (const r of recipes) {
    const chemin = getRecipePhotoPath(r.id, 160)
    if (!chemin) continue
    const credit = getRecipePhotoCredit(r.id)
    images[r.id] = {
      chemin: chemin.replace('/160/', '/{taille}/'),
      genre: credit?.kind === 'illustration' ? 'illustration' : 'photo',
      ...(credit?.kind === 'illustration' ? {} : { auteur: credit?.author ?? '', licence: credit?.license ?? '', source: credit?.sourceUrl ?? '' }),
    }
  }
  const pays = Object.fromEntries(countryCodes.map((c) => [c, { nom: countries[c].name, adjectif: countries[c].adjective, langue: countries[c].language }]))
  await writeFile(sortie, JSON.stringify({ version: 1, ordre: countryCodes, pays, images }))
  const sans = countryCodes.filter((c) => recipes.some((r) => r.country === c && !images[r.id]))
  console.log(`${Object.keys(images).length} images, ${countryCodes.length} pays (${sans.length} sans toutes leurs images) → ${sortie}`)
} finally {
  await vite.close()
}
