import { createFrenchRecipes, type FrenchRecipe } from './french-catalog'
import { families } from './french/snack'

/** Goûters français (fr-601 à fr-700). */
export const frenchSnackRecipes: FrenchRecipe[] = createFrenchRecipes(families, { meal: 'snack', start: 601 })

if (frenchSnackRecipes.length !== 100) {
  throw new Error(`Le catalogue français des goûters doit contenir 100 recettes, reçu : ${frenchSnackRecipes.length}.`)
}
