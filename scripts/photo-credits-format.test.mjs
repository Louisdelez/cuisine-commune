import { describe, expect, it } from 'vitest'

import { buildCompactPhotoCredits } from './photo-credits-format.mjs'

const sha1 = '0123456789abcdef0123456789abcdef01234567'
const displayCredit = {
  title: 'Plat.jpg',
  author: 'Photographe',
  credit: 'Travail personnel',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:Plat.jpg',
}

function fullManifest(photos) {
  return {
    version: 1,
    generatedAt: '2026-09-02T00:00:00.000Z',
    provider: 'Wikimedia Commons',
    providerUrl: 'https://commons.wikimedia.org/',
    transform: 'Recadrage (c4x3-v1)',
    count: Object.keys(photos).length,
    photos,
  }
}

describe('normalisation du manifeste de crédits photo', () => {
  it('déduplique les crédits identiques tout en conservant chaque recette', () => {
    const compact = buildCompactPhotoCredits(fullManifest({
      'recette-1': { ...displayCredit, sha1, query: 'plat un', originalUrl: 'https://upload.wikimedia.org/1.jpg' },
      'recette-2': { ...displayCredit, sha1, query: 'plat deux', originalUrl: 'https://upload.wikimedia.org/1.jpg' },
    }))

    expect(compact).toMatchObject({
      version: 2,
      assetSuffix: 'c4x3-v1',
      count: 2,
      sourceCount: 1,
      recipePhotos: { 'recette-1': sha1, 'recette-2': sha1 },
      photos: { [sha1]: displayCredit },
    })
  })

  it('refuse deux crédits d’affichage contradictoires pour le même fichier', () => {
    expect(() => buildCompactPhotoCredits(fullManifest({
      'recette-1': { ...displayCredit, sha1 },
      'recette-2': { ...displayCredit, author: 'Autre photographe', sha1 },
    }))).toThrow(`Métadonnées contradictoires pour la source ${sha1}`)
  })

  it('refuse un SHA-1 ou un champ de crédit invalide', () => {
    expect(() => buildCompactPhotoCredits(fullManifest({
      'recette-1': { ...displayCredit, sha1: 'invalide' },
    }))).toThrow('SHA-1 photo invalide')

    expect(() => buildCompactPhotoCredits(fullManifest({
      'recette-1': { ...displayCredit, licenseUrl: null, sha1 },
    }))).toThrow('Champ photo licenseUrl invalide')
  })
})
