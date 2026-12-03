import { describe, expect, it } from 'vitest'
import { getRecipeVideoSearchQuery, getRecipeVideoSearchUrl } from './videoSearch'

const recipe = {
  title: 'Curry japonais au riz — bœuf et oignon',
  romanizedTitle: 'kare raisu — gyū tamanegi',
  country: 'JP' as const,
}

describe('recherche vidéo des recettes', () => {
  it('construit une recherche explicite à partir des deux noms de la recette', () => {
    expect(getRecipeVideoSearchQuery(recipe)).toBe(
      'Curry japonais au riz — bœuf et oignon kare raisu — gyū tamanegi recette japonaise',
    )
  })

  it('génère une recherche YouTube encodée', () => {
    const url = new URL(getRecipeVideoSearchUrl('youtube', recipe))
    expect(url.origin).toBe('https://www.youtube.com')
    expect(url.pathname).toBe('/results')
    expect(url.searchParams.get('search_query')).toBe(getRecipeVideoSearchQuery(recipe))
  })

  it('génère une recherche TikTok encodée', () => {
    const url = new URL(getRecipeVideoSearchUrl('tiktok', recipe))
    expect(url.origin).toBe('https://www.tiktok.com')
    expect(url.pathname).toBe('/search')
    expect(url.searchParams.get('q')).toBe(getRecipeVideoSearchQuery(recipe))
  })

  it('génère un lien universel TikTok pour l’application mobile', () => {
    const url = new URL(getRecipeVideoSearchUrl('tiktok', recipe, true))
    expect(url.origin).toBe('https://www.tiktok.com')
    expect(url.pathname).toBe(
      '/discover/curry-japonais-au-riz-boeuf-et-oignon-kare-raisu-gyu-tamanegi-recette-japonaise',
    )
  })

  it('adapte la requête à la cuisine thaïlandaise', () => {
    expect(getRecipeVideoSearchQuery({
      title: 'Pad thaï aux crevettes',
      romanizedTitle: 'phat thai kung',
      country: 'TH',
    })).toBe('Pad thaï aux crevettes phat thai kung recette thaïlandaise')
  })

  it('adapte la requête à la cuisine chinoise', () => {
    expect(getRecipeVideoSearchQuery({
      title: 'Crêpe jianbing aux œufs',
      romanizedTitle: 'jiānbing guǒzi',
      country: 'CN',
    })).toBe('Crêpe jianbing aux œufs jiānbing guǒzi recette chinoise')
  })

  it('adapte la requête à la cuisine coréenne', () => {
    expect(getRecipeVideoSearchQuery({
      title: 'Bibimbap aux légumes',
      romanizedTitle: 'bibimbap',
      country: 'KR',
    })).toBe('Bibimbap aux légumes bibimbap recette coréenne')
  })

  it('adapte la requête à la cuisine algérienne', () => {
    expect(getRecipeVideoSearchQuery({
      title: 'Chakhchoukha de Biskra',
      romanizedTitle: 'chakhchoukha biskria',
      country: 'DZ',
    })).toBe('Chakhchoukha de Biskra chakhchoukha biskria recette algérienne')
  })

  it('adapte la requête à la cuisine italienne', () => {
    expect(getRecipeVideoSearchQuery({
      title: 'Risotto alla milanese',
      romanizedTitle: 'risotto alla milanese',
      country: 'IT',
    })).toBe('Risotto alla milanese risotto alla milanese recette italienne')
  })

  it('adapte la requête à la cuisine indienne', () => {
    expect(getRecipeVideoSearchQuery({
      title: 'Dal makhani du Pendjab',
      romanizedTitle: 'dal makhani',
      country: 'IN',
    })).toBe('Dal makhani du Pendjab dal makhani recette indienne')
  })

  it('adapte la requête à la cuisine brésilienne', () => {
    expect(getRecipeVideoSearchQuery({
      title: 'Feijão tropeiro du Minas Gerais',
      romanizedTitle: 'feijão tropeiro mineiro',
      country: 'BR',
    })).toBe('Feijão tropeiro du Minas Gerais feijão tropeiro mineiro recette brésilienne')
  })

  it('adapte la requête à la cuisine russe', () => {
    expect(getRecipeVideoSearchQuery({
      title: 'Pelmeni sibériens au bœuf',
      romanizedTitle: 'sibirskie pelmeni s govyadinoy',
      country: 'RU',
    })).toBe('Pelmeni sibériens au bœuf sibirskie pelmeni s govyadinoy recette russe')
  })

  it('adapte la requête à la cuisine israélienne', () => {
    expect(getRecipeVideoSearchQuery({
      title: 'Shakshuka aux poivrons',
      romanizedTitle: 'shakshuka im pilpelim',
      country: 'IL',
    })).toBe('Shakshuka aux poivrons shakshuka im pilpelim recette israélienne')
  })
})
