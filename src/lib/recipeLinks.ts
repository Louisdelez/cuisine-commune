import { countryCodes } from '../data/countries'
import type { CountryCode, Recipe } from '../types'

const COUNTRY_ROUTE = new RegExp(`^#recette\\/(${countryCodes.join('|')})\\/([^/?#]+)$`)

export interface RecipeLinkTarget {
  country?: CountryCode
  slug: string
}

function decodeSlug(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

export function parseRecipeHash(hash: string): RecipeLinkTarget | null {
  const countryRoute = hash.match(COUNTRY_ROUTE)
  if (countryRoute) {
    return {
      country: countryRoute[1] as CountryCode,
      slug: decodeSlug(countryRoute[2]),
    }
  }

  const legacyRoute = hash.match(/^#recette\/([^/?#]+)$/)
  return legacyRoute ? { slug: decodeSlug(legacyRoute[1]) } : null
}

export function getRecipeHash(recipe: Pick<Recipe, 'country' | 'slug'>): string {
  return '#recette/' + recipe.country + '/' + encodeURIComponent(recipe.slug)
}
