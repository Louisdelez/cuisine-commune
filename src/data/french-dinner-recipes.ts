import { createFrenchRecipes, type FrenchRecipe } from './french-catalog'
import { families as dinnerA } from './french/dinner-a'
import { families as dinnerB } from './french/dinner-b'

/** Catalogue français du soir (fr-401 à fr-600). */
export const frenchDinnerRecipes: FrenchRecipe[] = createFrenchRecipes([...dinnerA, ...dinnerB], { meal: 'dinner', start: 401 })

if (frenchDinnerRecipes.length !== 200) {
  throw new Error(`Le catalogue français du soir doit contenir 200 recettes, reçu : ${frenchDinnerRecipes.length}.`)
}
