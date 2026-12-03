import { describe, expect, it } from 'vitest'
import { getRecipeHash, parseRecipeHash } from './recipeLinks'

describe('liens profonds des recettes', () => {
  it('préserve explicitement le pays dans les routes des dix cuisines', () => {
    expect(parseRecipeHash('#recette/JP/jp-kare-raisu')).toEqual({
      country: 'JP',
      slug: 'jp-kare-raisu',
    })
    expect(parseRecipeHash('#recette/TH/th-phat-thai')).toEqual({
      country: 'TH',
      slug: 'th-phat-thai',
    })
    expect(parseRecipeHash('#recette/CN/cn-jianbing')).toEqual({
      country: 'CN',
      slug: 'cn-jianbing',
    })
    expect(parseRecipeHash('#recette/KR/kr-bibimbap')).toEqual({
      country: 'KR',
      slug: 'kr-bibimbap',
    })
    expect(parseRecipeHash('#recette/DZ/dz-couscous')).toEqual({
      country: 'DZ',
      slug: 'dz-couscous',
    })
    expect(parseRecipeHash('#recette/IT/it-risotto')).toEqual({
      country: 'IT',
      slug: 'it-risotto',
    })
    expect(parseRecipeHash('#recette/IN/in-dal-makhani')).toEqual({
      country: 'IN',
      slug: 'in-dal-makhani',
    })
    expect(parseRecipeHash('#recette/BR/br-feijoada')).toEqual({
      country: 'BR',
      slug: 'br-feijoada',
    })
    expect(parseRecipeHash('#recette/RU/ru-pelmeni')).toEqual({
      country: 'RU',
      slug: 'ru-pelmeni',
    })
    expect(parseRecipeHash('#recette/IL/il-shakshuka')).toEqual({
      country: 'IL',
      slug: 'il-shakshuka',
    })
  })

  it('garde la compatibilité avec les anciens liens sans pays', () => {
    expect(parseRecipeHash('#recette/ancien-slug')).toEqual({ slug: 'ancien-slug' })
  })

  it('rejette les pays inconnus et les routes ambiguës', () => {
    expect(parseRecipeHash('#recette/US/plat')).toBeNull()
    expect(parseRecipeHash('#recette/TH/plat/extra')).toBeNull()
    expect(parseRecipeHash('#recette/TH/')).toBeNull()
  })

  it('encode le slug sans perdre le code cuisine', () => {
    const hash = getRecipeHash({ country: 'TH', slug: 'th-khao-soi-épicé' })
    expect(hash).toBe('#recette/TH/th-khao-soi-%C3%A9pic%C3%A9')
    expect(parseRecipeHash(hash)).toEqual({
      country: 'TH',
      slug: 'th-khao-soi-épicé',
    })
  })
})
