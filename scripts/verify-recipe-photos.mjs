import { execFile } from 'node:child_process'
import { readFile, readdir, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { createServer } from 'vite'

import { buildCompactPhotoCredits } from './photo-credits-format.mjs'

const execFileAsync = promisify(execFile)
const root = process.cwd()
const compactCreditsPath = resolve(root, 'src/data/photo-credits.json')
const publicCreditsPath = resolve(root, 'public/recipe-images/credits.json')
const transformVersion = 'c4x3-v1'
const expectedPhotoSourceCount = 1_456
const expectedCountryCatalog = {
  JP: { recipes: 800, families: 80, recipesPerFamily: 10 },
  TH: { recipes: 800, families: 80, recipesPerFamily: 10 },
  CN: { recipes: 800, families: 80, recipesPerFamily: 10 },
  KR: { recipes: 800, families: 80, recipesPerFamily: 10 },
  DZ: { recipes: 800, families: 80, recipesPerFamily: 10 },
  IT: { recipes: 800, families: 80, recipesPerFamily: 10 },
  IN: { recipes: 800, families: 80, recipesPerFamily: 10 },
  BR: { recipes: 800, families: 80, recipesPerFamily: 10 },
  RU: { recipes: 800, families: 80, recipesPerFamily: 10 },
  IL: { recipes: 800, families: 80, recipesPerFamily: 10 },
  FR: { recipes: 800, families: 80, recipesPerFamily: 10 },
  CH: { recipes: 800, families: 80, recipesPerFamily: 10 },
  DE: { recipes: 800, families: 80, recipesPerFamily: 10 },
  GR: { recipes: 800, families: 80, recipesPerFamily: 10 },
  PT: { recipes: 800, families: 80, recipesPerFamily: 10 },
  SE: { recipes: 800, families: 80, recipesPerFamily: 10 },
  NO: { recipes: 800, families: 80, recipesPerFamily: 10 },
  BE: { recipes: 800, families: 80, recipesPerFamily: 10 },
  ES: { recipes: 800, families: 80, recipesPerFamily: 10 },
  UA: { recipes: 800, families: 80, recipesPerFamily: 10 },
  GB: { recipes: 800, families: 80, recipesPerFamily: 10 },
  MA: { recipes: 800, families: 80, recipesPerFamily: 10 },
  US: { recipes: 800, families: 80, recipesPerFamily: 10 },
  CA: { recipes: 800, families: 80, recipesPerFamily: 10 },
  AU: { recipes: 800, families: 80, recipesPerFamily: 10 },
  VN: { recipes: 800, families: 80, recipesPerFamily: 10 },
  MX: { recipes: 800, families: 80, recipesPerFamily: 10 },
  BO: { recipes: 800, families: 80, recipesPerFamily: 10 },
  NP: { recipes: 800, families: 80, recipesPerFamily: 10 },
}
// Pays dont les images arriveront plus tard : aucune photo Commons, emplacement gris uni.
const imagePendingCountries = new Set(['FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP'])
const placeholderPath = resolve(root, 'public/recipe-placeholders/image-a-venir.png')
const expectedCatalogSize = Object.values(expectedCountryCatalog)
  .reduce((total, country) => total + country.recipes, 0)
const acceptedLicense = /^(CC0|Public domain|Public Domain Mark|CC BY(?:-SA)?(?: |$)|Free Art License|FAL(?: |$))/i

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

async function verifyDimensions(directory, assetIds, expectedWidth, expectedHeight) {
  const directoryPath = resolve(root, 'public/recipe-images', directory)
  const expectedFileNames = new Set(assetIds.map((assetId) => `${assetId}.webp`))
  const actualFileNames = (await readdir(directoryPath, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name.endsWith('.webp'))
    .map((entry) => entry.name)
  const missingFileNames = [...expectedFileNames].filter((fileName) => !actualFileNames.includes(fileName))
  const unexpectedFileNames = actualFileNames.filter((fileName) => !expectedFileNames.has(fileName))
  assert(missingFileNames.length === 0, `Photos manquantes dans recipe-images/${directory} : ${missingFileNames.join(', ')}`)
  assert(unexpectedFileNames.length === 0, `Photos orphelines dans recipe-images/${directory} : ${unexpectedFileNames.join(', ')}`)

  const paths = assetIds.map((assetId) => resolve(directoryPath, `${assetId}.webp`))
  for (const path of paths) {
    const file = await stat(path)
    assert(file.isFile() && file.size > 500, `Photo absente ou vide : ${path}`)
  }

  // Windows limits the full command line to roughly 32 KiB. Keep each
  // ImageMagick invocation bounded while preserving the asset order.
  const dimensions = []
  const batchSize = 64
  for (let offset = 0; offset < paths.length; offset += batchSize) {
    const batch = paths.slice(offset, offset + batchSize)
    const { stdout } = await execFileAsync(
      'magick',
      ['identify', '-format', '%w %h\n', ...batch],
      { maxBuffer: 10 * 1024 * 1024 },
    )
    dimensions.push(...stdout.trim().split(/\r?\n/).filter(Boolean))
  }
  assert(dimensions.length === paths.length, `Décodage incomplet dans recipe-images/${directory}`)
  dimensions.forEach((value, index) => {
    assert(value === `${expectedWidth} ${expectedHeight}`, `Dimensions invalides (${value}) : ${paths[index]}`)
  })
}

const vite = await createServer({
  root,
  configFile: false,
  logLevel: 'silent',
  server: { middlewareMode: true },
  appType: 'custom',
})

try {
  const { recipes: catalogRecipes } = await vite.ssrLoadModule('/src/data/recipes.ts')
  const [compactCreditsBytes, publicCreditsBytes] = await Promise.all([
    readFile(compactCreditsPath),
    readFile(publicCreditsPath),
  ])
  const compactCredits = JSON.parse(compactCreditsBytes.toString('utf8'))
  const credits = JSON.parse(publicCreditsBytes.toString('utf8'))
  const expectedCompactCredits = buildCompactPhotoCredits(credits)
  assert(
    JSON.stringify(compactCredits) === JSON.stringify(expectedCompactCredits),
    'Le manifeste photo compact ne correspond pas au manifeste public complet',
  )
  assert(catalogRecipes.length === expectedCatalogSize, `Le catalogue contient ${catalogRecipes.length} recettes au lieu de ${expectedCatalogSize}`)
  assert(new Set(catalogRecipes.map((recipe) => recipe.id)).size === catalogRecipes.length, 'Les identifiants de recettes ne sont pas tous uniques')
  const supportedCountries = Object.keys(expectedCountryCatalog)
  const unknownCountries = [...new Set(catalogRecipes.map((recipe) => recipe.country))]
    .filter((country) => !supportedCountries.includes(country))
  assert(unknownCountries.length === 0, `Pays inattendus dans le catalogue : ${unknownCountries.join(', ')}`)

  for (const [country, expected] of Object.entries(expectedCountryCatalog)) {
    const countryRecipes = catalogRecipes.filter((recipe) => recipe.country === country)
    const families = Map.groupBy(countryRecipes, (recipe) => recipe.familyKey)
    assert(countryRecipes.length === expected.recipes, `Le catalogue ${country} contient ${countryRecipes.length} recettes au lieu de ${expected.recipes}`)
    assert(families.size === expected.families, `Le catalogue ${country} contient ${families.size} familles au lieu de ${expected.families}`)
    const invalidFamilies = [...families.entries()]
      .filter(([, familyRecipes]) => familyRecipes.length !== expected.recipesPerFamily)
      .map(([familyKey, familyRecipes]) => `${familyKey} (${familyRecipes.length})`)
    assert(invalidFamilies.length === 0, `Familles ${country} sans exactement ${expected.recipesPerFamily} recettes : ${invalidFamilies.join(', ')}`)
    assert([...families.entries()].every(([, familyRecipes]) => familyRecipes.every((recipe) => recipe.country === country)), `Une famille ${country} mélange plusieurs pays`)
  }

  const pendingRecipeIds = catalogRecipes.filter((recipe) => imagePendingCountries.has(recipe.country)).map((recipe) => recipe.id)
  const placeholder = await stat(placeholderPath)
  assert(placeholder.isFile() && placeholder.size > 100, 'Emplacement gris absent : public/recipe-placeholders/image-a-venir.png')
  const { stdout: placeholderSize } = await execFileAsync('magick', ['identify', '-format', '%w %h', placeholderPath])
  assert(placeholderSize.trim() === '960 720', `Emplacement gris aux dimensions invalides (${placeholderSize.trim()})`)

  // Le reste du contrôle porte uniquement sur les recettes photographiées.
  const recipes = catalogRecipes.filter((recipe) => !imagePendingCountries.has(recipe.country))
  const recipeIds = recipes.map((recipe) => recipe.id)
  const uniqueRecipeIds = new Set(recipeIds)
  const creditIds = Object.keys(credits.photos ?? {})
  const compactRecipeIds = Object.keys(compactCredits.recipePhotos ?? {})
  const compactSourceIds = Object.keys(compactCredits.photos ?? {})

  assert(credits.count === recipes.length && creditIds.length === recipes.length, `Le manifeste photo ne couvre pas exactement ${recipes.length} recettes`)
  assert(credits.transform?.includes(transformVersion), 'La version de transformation photo est absente du manifeste')
  assert(recipeIds.every((id) => credits.photos[id]), 'Une ou plusieurs recettes n’ont aucun crédit photo')
  assert(creditIds.every((id) => uniqueRecipeIds.has(id)), 'Le manifeste contient un identifiant de recette inconnu')
  assert(compactCredits.version === 2, 'Le manifeste photo compact doit utiliser le format v2')
  assert(compactCredits.assetSuffix === transformVersion, 'Le suffixe des actifs photo compacts est invalide')
  assert(compactCredits.count === recipes.length && compactRecipeIds.length === recipes.length, `L’index compact ne couvre pas exactement ${recipes.length} recettes`)
  assert(compactCredits.sourceCount === expectedPhotoSourceCount && compactSourceIds.length === expectedPhotoSourceCount, `Le manifeste compact contient ${compactSourceIds.length} sources au lieu de ${expectedPhotoSourceCount}`)
  assert(recipeIds.every((id) => compactCredits.recipePhotos[id]), 'Une ou plusieurs recettes sont absentes de l’index photo compact')
  assert(compactRecipeIds.every((id) => uniqueRecipeIds.has(id)), 'L’index photo compact contient une recette inconnue')
  assert(Object.values(compactCredits.recipePhotos).every((sha1) => compactCredits.photos[sha1]), 'L’index photo compact référence une source absente')

  for (const [recipeId, photo] of Object.entries(credits.photos)) {
    assert(typeof photo.title === 'string' && photo.title.trim(), `Titre photo absent : ${recipeId}`)
    assert(typeof photo.author === 'string' && photo.author.trim(), `Auteur photo absent : ${recipeId}`)
    assert(typeof photo.sha1 === 'string' && /^[a-f0-9]{40}$/i.test(photo.sha1), `SHA-1 invalide : ${recipeId}`)
    assert(typeof photo.sourceTimestamp === 'string' && !Number.isNaN(Date.parse(photo.sourceTimestamp)), `Version source absente : ${recipeId}`)
    assert(typeof photo.sourceUrl === 'string' && /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/i.test(photo.sourceUrl), `Source Commons invalide : ${recipeId}`)
    assert(typeof photo.license === 'string' && acceptedLicense.test(photo.license), `Licence non autorisée : ${recipeId}`)
  }

  const assetIds = [...new Set(Object.values(credits.photos).map((photo) => `${photo.sha1}-${transformVersion}`))]
  await verifyDimensions('160', assetIds, 160, 120)
  await verifyDimensions('480', assetIds, 480, 360)
  await verifyDimensions('960', assetIds, 960, 720)

  assert(pendingRecipeIds.every((id) => !credits.photos[id] && !compactCredits.recipePhotos[id]), 'Une recette en attente d’image possède déjà une photo dans le manifeste')
  console.log(`Photos vérifiées : ${recipes.length} recettes, ${assetIds.length} sources, 3 formats WebP; ${pendingRecipeIds.length} recettes en attente d’image avec emplacement gris.`)
} finally {
  await vite.close()
}
