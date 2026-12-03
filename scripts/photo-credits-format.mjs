export const PHOTO_TRANSFORM_VERSION = 'c4x3-v1'

const COMPACT_CREDIT_FIELDS = [
  'title',
  'author',
  'credit',
  'license',
  'licenseUrl',
  'sourceUrl',
]

function assertRecord(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} doit être un objet.`)
  }
  return value
}

function compactSource(photo, recipeId) {
  const source = {}
  for (const field of COMPACT_CREDIT_FIELDS) {
    if (typeof photo[field] !== 'string') {
      throw new Error(`Champ photo ${field} invalide : ${recipeId}`)
    }
    source[field] = photo[field]
  }
  return source
}

/**
 * Keeps one display credit per immutable Commons SHA-1 and a lightweight
 * recipe-to-source index. The complete acquisition provenance remains in the
 * public manifest; this compact form is the only one bundled by the PWA.
 */
export function buildCompactPhotoCredits(fullManifest) {
  const full = assertRecord(fullManifest, 'Le manifeste photo public')
  const fullPhotos = assertRecord(full.photos, 'Le champ photos du manifeste public')
  const recipePhotos = {}
  const photos = {}

  for (const [recipeId, rawPhoto] of Object.entries(fullPhotos)) {
    const photo = assertRecord(rawPhoto, `Le crédit photo ${recipeId}`)
    if (!/^[a-f0-9]{40}$/i.test(photo.sha1 ?? '')) {
      throw new Error(`SHA-1 photo invalide : ${recipeId}`)
    }

    const sha1 = photo.sha1.toLowerCase()
    const source = compactSource(photo, recipeId)
    const existing = photos[sha1]
    if (existing && JSON.stringify(existing) !== JSON.stringify(source)) {
      throw new Error(`Métadonnées contradictoires pour la source ${sha1}.`)
    }

    recipePhotos[recipeId] = sha1
    photos[sha1] = source
  }

  return {
    version: 2,
    generatedAt: full.generatedAt,
    provider: full.provider,
    providerUrl: full.providerUrl,
    transform: full.transform,
    assetSuffix: PHOTO_TRANSFORM_VERSION,
    count: Object.keys(recipePhotos).length,
    sourceCount: Object.keys(photos).length,
    recipePhotos,
    photos,
  }
}
