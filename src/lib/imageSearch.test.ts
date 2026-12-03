import { describe, expect, it } from 'vitest'

import { getRecipeGoogleImagesUrl, getRecipeImageSearchQuery } from './imageSearch'

const recipe = {
  title: 'Pad thaï aux crevettes',
  romanizedTitle: 'phat thai kung',
  country: 'TH' as const,
}

describe('recherche Google Images des recettes', () => {
  it('associe les noms pertinents de la recette à sa cuisine et à son pays', () => {
    expect(getRecipeImageSearchQuery(recipe)).toBe(
      'Pad thaï aux crevettes phat thai kung recette thaïlandaise Thaïlande',
    )
  })

  it('construit une URL HTTPS Google Images avec des paramètres encodés', () => {
    const url = new URL(getRecipeGoogleImagesUrl(recipe))

    expect(url.origin).toBe('https://www.google.com')
    expect(url.pathname).toBe('/search')
    expect(url.searchParams.get('tbm')).toBe('isch')
    expect(url.searchParams.get('q')).toBe(getRecipeImageSearchQuery(recipe))
  })

  it('ne laisse pas le titre injecter de paramètres ou de fragment', () => {
    const url = new URL(getRecipeGoogleImagesUrl({
      title: 'Ramen &safe=off#pirate',
      romanizedTitle: 'ramen?tbm=vid&udm=7',
      country: 'JP',
    }))

    expect([...url.searchParams.keys()]).toEqual(['tbm', 'q'])
    expect(url.searchParams.get('tbm')).toBe('isch')
    expect(url.searchParams.get('safe')).toBeNull()
    expect(url.hash).toBe('')
    expect(url.searchParams.get('q')).toContain('Ramen &safe=off#pirate')
  })

  it('évite de répéter un nom romanisé identique au titre', () => {
    expect(getRecipeImageSearchQuery({
      title: 'Risotto alla milanese',
      romanizedTitle: 'risotto alla milanese',
      country: 'IT',
    })).toBe('Risotto alla milanese recette italienne Italie')
  })

  it('borne et nettoie les champs issus du catalogue', () => {
    const query = getRecipeImageSearchQuery({
      title: `  Curry\u0000   ${'x'.repeat(300)}  `,
      romanizedTitle: '',
      country: 'IN',
    })

    expect(query).not.toContain('\u0000')
    expect(query).not.toContain('  ')
    expect(query).toMatch(/ recette indienne Inde$/)
    expect(query.length).toBeLessThan(230)
  })
})
