import type { Recipe } from '../types'

export function addRecentlyViewedByCountry(
  recentlyViewed: readonly string[],
  recipe: Pick<Recipe, 'id' | 'country'>,
  catalogue: readonly Pick<Recipe, 'id' | 'country'>[],
  limitPerCountry = 20,
): string[] {
  const countryById = new Map(catalogue.map((item) => [item.id, item.country]))
  const counts = new Map<Recipe['country'], number>()
  const seen = new Set<string>()
  const result: string[] = []

  for (const recipeId of [recipe.id, ...recentlyViewed]) {
    if (seen.has(recipeId)) continue
    seen.add(recipeId)
    const country = recipeId === recipe.id ? recipe.country : countryById.get(recipeId)
    if (country) {
      const count = counts.get(country) ?? 0
      if (count >= limitPerCountry) continue
      counts.set(country, count + 1)
    }
    result.push(recipeId)
  }

  return result
}
