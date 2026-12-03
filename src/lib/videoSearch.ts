import type { Recipe } from '../types'

export type VideoPlatform = 'tiktok' | 'youtube'

type SearchableRecipe = Pick<Recipe, 'title' | 'romanizedTitle' | 'country'>

export function getRecipeVideoSearchQuery(recipe: SearchableRecipe): string {
  const cuisine = {
    JP: 'recette japonaise',
    TH: 'recette thaïlandaise',
    CN: 'recette chinoise',
    KR: 'recette coréenne',
    DZ: 'recette algérienne',
    IT: 'recette italienne',
    IN: 'recette indienne',
    BR: 'recette brésilienne',
    RU: 'recette russe',
    IL: 'recette israélienne',
    FR: 'recette française',
    CH: 'recette suisse',
  }[recipe.country]
  const names = recipe.romanizedTitle && recipe.romanizedTitle !== recipe.title ? `${recipe.title} ${recipe.romanizedTitle}` : recipe.title
  return `${names} ${cuisine}`
    .replace(/\s+/g, ' ')
    .trim()
}

function toDiscoverSlug(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function getRecipeVideoSearchUrl(platform: VideoPlatform, recipe: SearchableRecipe, preferNativeApp = false): string {
  const searchQuery = getRecipeVideoSearchQuery(recipe)
  const query = encodeURIComponent(searchQuery)
  if (platform === 'tiktok' && preferNativeApp) {
    return `https://www.tiktok.com/discover/${toDiscoverSlug(searchQuery)}`
  }
  return platform === 'youtube'
    ? `https://www.youtube.com/results?search_query=${query}`
    : `https://www.tiktok.com/search?q=${query}`
}
