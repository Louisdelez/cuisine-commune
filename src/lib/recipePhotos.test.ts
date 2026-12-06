import { describe, expect, it } from 'vitest'

import compactCredits from '../data/photo-credits.json'
import japaneseIllustrations from '../data/japanese-illustrations.json'
import chineseIllustrations from '../data/chinese-illustrations.json'
import { recipes } from '../data/recipes'
import { RECIPE_IMAGE_PLACEHOLDER, getRecipePhotoAssetId, getRecipePhotoCredit, getRecipePhotoPath, isRecipeImagePending } from './recipePhotos'

const knownRecipeId = 'jp-001-ochazuke-saumon-grille'
const illustrated = japaneseIllustrations.illustrations[knownRecipeId]
const compactIndex = compactCredits as unknown as {
  version: number
  count: number
  sourceCount: number
  recipePhotos: Record<string, string>
  photos: Record<string, unknown>
}

describe('index compact des photos de recettes', () => {
  it('couvre strictement les 8 000 recettes avec les 1 456 sources', () => {
    expect(compactCredits.version).toBe(2)
    expect(compactCredits.count).toBe(8_000)
    expect(compactCredits.sourceCount).toBe(1_456)
    expect(Object.keys(compactIndex.recipePhotos)).toHaveLength(8_000)
    expect(Object.keys(compactIndex.photos)).toHaveLength(1_456)
    expect(Object.values(compactIndex.recipePhotos).every((sha1) => Boolean(compactIndex.photos[sha1]))).toBe(true)
  })

  it('affiche un crédit Imagegen honnête pour une illustration japonaise', () => {
    expect(getRecipePhotoCredit(knownRecipeId)).toMatchObject({
      kind: 'illustration',
      title: 'Ochazuke du matin — saumon grillé',
      author: 'Imagegen',
      license: 'Générée par IA',
      sourceUrl: `/recipe-illustrations/jp/960/${illustrated.assetId}.webp`,
    })
  })

  it('construit les trois chemins WebP à partir du même actif', () => {
    const assetId = illustrated.assetId
    expect(getRecipePhotoAssetId(knownRecipeId)).toBe(assetId)
    expect(getRecipePhotoPath(knownRecipeId, 160)).toBe(`/recipe-illustrations/jp/160/${assetId}.webp`)
    expect(getRecipePhotoPath(knownRecipeId, 480)).toBe(`/recipe-illustrations/jp/480/${assetId}.webp`)
    expect(getRecipePhotoPath(knownRecipeId, 960)).toBe(`/recipe-illustrations/jp/960/${assetId}.webp`)
  })

  it('couvre les 800 variantes japonaises avec 800 illustrations différentes', () => {
    const japanese = recipes.filter(recipe => recipe.country === 'JP')
    expect(japanese).toHaveLength(800)
    expect(japaneseIllustrations.count).toBe(800)
    const paths = japanese.map(recipe => getRecipePhotoPath(recipe.id, 480))
    expect(paths.every(path => path?.startsWith('/recipe-illustrations/jp/480/'))).toBe(true)
    expect(new Set(paths).size).toBe(800)
  })

  it('couvre les 800 variantes chinoises avec 800 illustrations différentes et un crédit honnête', () => {
    const chinese = recipes.filter(recipe => recipe.country === 'CN')
    expect(chinese).toHaveLength(800)
    expect(chineseIllustrations.count).toBe(800)
    const paths = chinese.map(recipe => getRecipePhotoPath(recipe.id, 480))
    expect(paths.every(path => path?.startsWith('/recipe-illustrations/cn/480/'))).toBe(true)
    expect(new Set(paths).size).toBe(800)
    expect(getRecipePhotoCredit(chinese[0].id)).toMatchObject({
      kind: 'illustration',
      author: 'Imagegen',
      licenseUrl: '/recipe-illustrations/cn/manifest.json',
    })
  })

  it.each([['TH', 'th'], ['KR', 'kr'], ['DZ', 'dz']] as const)('illustre les 800 recettes %s avec 800 images originales différentes', (country, code) => {
    const countryRecipes = recipes.filter(recipe => recipe.country === country)
    expect(countryRecipes).toHaveLength(800)
    const paths = countryRecipes.map(recipe => getRecipePhotoPath(recipe.id, 480))
    expect(paths.every(path => path?.startsWith(`/recipe-illustrations/${code}/480/`))).toBe(true)
    expect(new Set(paths).size).toBe(800)
    expect(getRecipePhotoCredit(countryRecipes[0].id)).toMatchObject({ kind: 'illustration', author: 'Imagegen', licenseUrl: `/recipe-illustrations/${code}/manifest.json` })
  })

  it('conserve les chemins et crédits photographiques des 4 000 autres recettes', () => {
    const others = recipes.filter(recipe => ['IT', 'IN', 'BR', 'RU', 'IL'].includes(recipe.country))
    expect(others).toHaveLength(4_000)
    const index = compactCredits as unknown as { recipePhotos: Record<string, string> }
    for (const recipe of others) {
      expect(getRecipePhotoPath(recipe.id, 480)).toBe(`/recipe-images/480/${index.recipePhotos[recipe.id]}-c4x3-v1.webp`)
      expect(getRecipePhotoCredit(recipe.id)?.sourceUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\//)
      expect(getRecipePhotoCredit(recipe.id)?.kind).not.toBe('illustration')
    }
  })

  it('laisse un emplacement gris uni aux recettes françaises et suisses en attente d’images', () => {
    const french = recipes.filter(recipe => recipe.country === 'FR')
    expect(french).toHaveLength(800)
    expect(RECIPE_IMAGE_PLACEHOLDER).toBe('/recipe-placeholders/image-a-venir.png')
    for (const recipe of french) {
      expect(isRecipeImagePending(recipe.id)).toBe(true)
      expect(getRecipePhotoPath(recipe.id, 480)).toBeUndefined()
      expect(getRecipePhotoCredit(recipe.id)).toBeUndefined()
    }
    const swiss = recipes.filter(recipe => recipe.country === 'CH')
    expect(swiss).toHaveLength(800)
    expect(swiss.every(recipe => isRecipeImagePending(recipe.id) && getRecipePhotoCredit(recipe.id) === undefined)).toBe(true)
    const pendingCountries = recipes.filter(recipe => !['JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL'].includes(recipe.country))
    expect(pendingCountries).toHaveLength(15_200)
    expect(pendingCountries.every(recipe => isRecipeImagePending(recipe.id))).toBe(true)
    expect(recipes.filter(recipe => ['JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL'].includes(recipe.country)).some(recipe => isRecipeImagePending(recipe.id))).toBe(false)
  })

  it('retourne undefined pour une recette inconnue', () => {
    expect(getRecipePhotoCredit('recette-inconnue')).toBeUndefined()
    expect(getRecipePhotoAssetId('recette-inconnue')).toBeUndefined()
    expect(getRecipePhotoPath('recette-inconnue', 480)).toBeUndefined()
  })
})
