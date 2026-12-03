import { countries } from '../data/countries'
import type { Recipe } from '../types'

type ImageSearchableRecipe = Pick<Recipe, 'title' | 'romanizedTitle' | 'country'>

const MAX_TITLE_LENGTH = 180

function normalizeSearchPart(value: string): string {
  const normalized = value
    .normalize('NFKC')
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return Array.from(normalized).slice(0, MAX_TITLE_LENGTH).join('')
}

/**
 * Builds a focused text query without allowing a recipe title to inject URL
 * parameters. The French title is kept first; a distinct romanized name helps
 * Google Images match dishes whose original name is more widely indexed.
 */
export function getRecipeImageSearchQuery(recipe: ImageSearchableRecipe): string {
  const title = normalizeSearchPart(recipe.title)
  const romanizedTitle = normalizeSearchPart(recipe.romanizedTitle)
  const titles = [title]

  if (romanizedTitle && romanizedTitle.localeCompare(title, 'fr', { sensitivity: 'base' }) !== 0) {
    titles.push(romanizedTitle)
  }

  const country = countries[recipe.country]
  return [...titles, `recette ${country.adjective}`, country.name]
    .filter(Boolean)
    .join(' ')
}

/** Returns a normal HTTPS Google Images search URL suitable for a new tab. */
export function getRecipeGoogleImagesUrl(recipe: ImageSearchableRecipe): string {
  const url = new URL('https://www.google.com/search')
  url.searchParams.set('tbm', 'isch')
  url.searchParams.set('q', getRecipeImageSearchQuery(recipe))
  return url.toString()
}
