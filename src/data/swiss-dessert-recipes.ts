import { assertSwissTitleOverrides, createSwissRecipes, type SwissRecipe } from './swiss-catalog'
import { families } from './swiss/dessert'
import { families as breakfastA } from './swiss/breakfast-a'
import { families as breakfastB } from './swiss/breakfast-b'
import { families as lunchA } from './swiss/lunch-a'
import { families as lunchB } from './swiss/lunch-b'
import { families as dinnerA } from './swiss/dinner-a'
import { families as dinnerB } from './swiss/dinner-b'
import { families as snack } from './swiss/snack'

/** Desserts suisses (ch-701 à ch-800). */
export const swissDessertRecipes: SwissRecipe[] = createSwissRecipes(families, { meal: 'dessert', start: 701 })

if (swissDessertRecipes.length !== 100) {
  throw new Error(`Le catalogue suisse des desserts doit contenir 100 recettes, reçu : ${swissDessertRecipes.length}.`)
}

assertSwissTitleOverrides([...breakfastA, ...breakfastB, ...lunchA, ...lunchB, ...dinnerA, ...dinnerB, ...snack, ...families])
