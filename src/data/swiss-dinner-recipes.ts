import { createSwissRecipes, type SwissRecipe } from './swiss-catalog'
import { families as dinnerA } from './swiss/dinner-a'
import { families as dinnerB } from './swiss/dinner-b'

/** Catalogue suisse du soir (ch-401 à ch-600). */
export const swissDinnerRecipes: SwissRecipe[] = createSwissRecipes([...dinnerA, ...dinnerB], { meal: 'dinner', start: 401 })

if (swissDinnerRecipes.length !== 200) {
  throw new Error(`Le catalogue suisse du soir doit contenir 200 recettes, reçu : ${swissDinnerRecipes.length}.`)
}
