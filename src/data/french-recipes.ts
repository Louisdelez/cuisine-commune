import { createFrenchRecipes, type FrenchRecipe } from './french-catalog'
import { families as breakfastA } from './french/breakfast-a'
import { families as breakfastB } from './french/breakfast-b'
import { families as lunchA } from './french/lunch-a'
import { families as lunchB } from './french/lunch-b'

/** Catalogue français du matin (fr-001 à fr-200) et du midi (fr-201 à fr-400). */
export const frenchBreakfastRecipes: FrenchRecipe[] = createFrenchRecipes([...breakfastA, ...breakfastB], { meal: 'breakfast', start: 1 })
export const frenchLunchRecipes: FrenchRecipe[] = createFrenchRecipes([...lunchA, ...lunchB], { meal: 'lunch', start: 201 })
export const frenchBreakfastLunchRecipes: FrenchRecipe[] = [...frenchBreakfastRecipes, ...frenchLunchRecipes]

if (frenchBreakfastRecipes.length !== 200 || frenchLunchRecipes.length !== 200) {
  throw new Error(`Le catalogue français matin/midi doit contenir 200 + 200 recettes, reçu : ${frenchBreakfastRecipes.length} + ${frenchLunchRecipes.length}.`)
}
