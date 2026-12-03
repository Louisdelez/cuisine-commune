import photoCredits from '../data/photo-credits.json'
import japaneseIllustrations from '../data/japanese-illustrations.json'

export type RecipePhotoSize = 160 | 480 | 960

export interface RecipePhotoCredit {
  kind?: 'photo' | 'illustration'
  title: string
  author: string
  credit?: string
  license: string
  licenseUrl: string
  sourceUrl: string
  sha1: string
}

interface CompactPhotoSource extends Omit<RecipePhotoCredit, 'sha1'> {}

interface CompactPhotoCredits {
  assetSuffix: string
  recipePhotos: Record<string, string>
  photos: Record<string, CompactPhotoSource>
}

const manifest = photoCredits as CompactPhotoCredits
const illustrations = japaneseIllustrations.illustrations as Record<string, {
  assetId: string
  title: string
  sha256: string
  generatedAt: string
}>

export function getRecipePhotoCredit(recipeId: string): RecipePhotoCredit | undefined {
  const illustration = illustrations[recipeId]
  if (illustration) {
    return {
      kind: 'illustration',
      title: illustration.title,
      author: 'Imagegen',
      credit: 'Illustration originale générée pour Cuisine Commune',
      license: 'Générée par IA',
      licenseUrl: '/recipe-illustrations/jp/manifest.json',
      sourceUrl: `/recipe-illustrations/jp/960/${illustration.assetId}.webp`,
      sha1: illustration.sha256.slice(0, 40),
    }
  }
  const sha1 = manifest.recipePhotos[recipeId]
  const source = sha1 ? manifest.photos[sha1] : undefined
  return source ? { ...source, sha1 } : undefined
}

export function getRecipePhotoAssetId(recipeId: string): string | undefined {
  if (illustrations[recipeId]) return illustrations[recipeId].assetId
  const sha1 = manifest.recipePhotos[recipeId]
  return sha1 ? `${sha1}-${manifest.assetSuffix}` : undefined
}

export function getRecipePhotoPath(recipeId: string, size: RecipePhotoSize): string | undefined {
  const assetId = getRecipePhotoAssetId(recipeId)
  if (illustrations[recipeId]) return `/recipe-illustrations/jp/${size}/${assetId}.webp`
  return assetId ? `/recipe-images/${size}/${assetId}.webp` : undefined
}

/**
 * Emplacement gris uni affiché tant qu’une recette n’a ni photo ni illustration
 * (catalogue français en attente de ses images). Fichier unique au format 4:3,
 * précaché par le service worker pour rester disponible hors ligne.
 */
export const RECIPE_IMAGE_PLACEHOLDER = '/recipe-placeholders/image-a-venir.png'

export function isRecipeImagePending(recipeId: string): boolean {
  return getRecipePhotoAssetId(recipeId) === undefined
}
