import { createSwissRecipes, type SwissRecipe } from './swiss-catalog'
import { families } from './swiss/snack'

/** Goûters suisses (ch-601 à ch-700). */
export const swissSnackRecipes: SwissRecipe[] = createSwissRecipes(families, { meal: 'snack', start: 601 })

if (swissSnackRecipes.length !== 100) {
  throw new Error(`Le catalogue suisse des goûters doit contenir 100 recettes, reçu : ${swissSnackRecipes.length}.`)
}
