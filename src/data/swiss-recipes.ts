import { createSwissRecipes, type SwissRecipe } from './swiss-catalog'
import { families as breakfastA } from './swiss/breakfast-a'
import { families as breakfastB } from './swiss/breakfast-b'
import { families as lunchA } from './swiss/lunch-a'
import { families as lunchB } from './swiss/lunch-b'

/** Catalogue suisse du matin (ch-001 à ch-200) et du midi (ch-201 à ch-400). */
export const swissBreakfastRecipes: SwissRecipe[] = createSwissRecipes([...breakfastA, ...breakfastB], { meal: 'breakfast', start: 1 })
export const swissLunchRecipes: SwissRecipe[] = createSwissRecipes([...lunchA, ...lunchB], { meal: 'lunch', start: 201 })
export const swissBreakfastLunchRecipes: SwissRecipe[] = [...swissBreakfastRecipes, ...swissLunchRecipes]

if (swissBreakfastRecipes.length !== 200 || swissLunchRecipes.length !== 200) {
  throw new Error(`Le catalogue suisse matin/midi doit contenir 200 + 200 recettes, reçu : ${swissBreakfastRecipes.length} + ${swissLunchRecipes.length}.`)
}
