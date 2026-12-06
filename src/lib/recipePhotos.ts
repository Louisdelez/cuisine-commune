import photoCredits from '../data/photo-credits.json'
import japaneseIllustrations from '../data/japanese-illustrations.json'
import chineseIllustrations from '../data/chinese-illustrations.json'
import thaiIllustrations from '../data/thai-illustrations.json'
import koreanIllustrations from '../data/korean-illustrations.json'
import algerianIllustrations from '../data/algerian-illustrations.json'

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

interface IllustrationEntry {
  assetId: string
  title: string
  sha256: string
  generatedAt: string
}

/** Collections d’illustrations originales : une image par recette, servie sous /recipe-illustrations/<code>/. */
const illustrationCollections = [
  { code: 'jp', entries: japaneseIllustrations.illustrations as Record<string, IllustrationEntry> },
  { code: 'cn', entries: chineseIllustrations.illustrations as Record<string, IllustrationEntry> },
  { code: 'th', entries: thaiIllustrations.illustrations as Record<string, IllustrationEntry> },
  { code: 'kr', entries: koreanIllustrations.illustrations as Record<string, IllustrationEntry> },
  { code: 'dz', entries: algerianIllustrations.illustrations as Record<string, IllustrationEntry> },
] as const

const illustrations = new Map<string, IllustrationEntry & { collection: string }>(
  illustrationCollections.flatMap(({ code, entries }) => Object.entries(entries).map(([id, entry]) => [id, { ...entry, collection: code }] as const)),
)

export function getRecipePhotoCredit(recipeId: string): RecipePhotoCredit | undefined {
  const illustration = illustrations.get(recipeId)
  if (illustration) {
    return {
      kind: 'illustration',
      title: illustration.title,
      author: 'Imagegen',
      credit: 'Illustration originale générée pour Cuisine Commune',
      license: 'Générée par IA',
      licenseUrl: `/recipe-illustrations/${illustration.collection}/manifest.json`,
      sourceUrl: `/recipe-illustrations/${illustration.collection}/960/${illustration.assetId}.webp`,
      sha1: illustration.sha256.slice(0, 40),
    }
  }
  const sha1 = manifest.recipePhotos[recipeId]
  const source = sha1 ? manifest.photos[sha1] : undefined
  return source ? { ...source, sha1 } : undefined
}

export function getRecipePhotoAssetId(recipeId: string): string | undefined {
  const illustration = illustrations.get(recipeId)
  if (illustration) return illustration.assetId
  const sha1 = manifest.recipePhotos[recipeId]
  return sha1 ? `${sha1}-${manifest.assetSuffix}` : undefined
}

export function getRecipePhotoPath(recipeId: string, size: RecipePhotoSize): string | undefined {
  const assetId = getRecipePhotoAssetId(recipeId)
  const illustration = illustrations.get(recipeId)
  if (illustration) return `/recipe-illustrations/${illustration.collection}/${size}/${assetId}.webp`
  return assetId ? `/recipe-images/${size}/${assetId}.webp` : undefined
}

/**
 * Emplacement gris uni affiché tant qu’une recette n’a ni photo ni illustration
 * (catalogues ajoutés en attente de leurs images). Fichier unique au format 4:3,
 * précaché par le service worker pour rester disponible hors ligne.
 */
export const RECIPE_IMAGE_PLACEHOLDER = '/recipe-placeholders/image-a-venir.png'

export function isRecipeImagePending(recipeId: string): boolean {
  return getRecipePhotoAssetId(recipeId) === undefined
}
