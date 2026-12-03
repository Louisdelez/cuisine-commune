import { assertFrenchTitleOverrides, createFrenchRecipes, type FrenchRecipe } from './french-catalog'
import { families } from './french/dessert'
import { families as breakfastA } from './french/breakfast-a'
import { families as breakfastB } from './french/breakfast-b'
import { families as lunchA } from './french/lunch-a'
import { families as lunchB } from './french/lunch-b'
import { families as dinnerA } from './french/dinner-a'
import { families as dinnerB } from './french/dinner-b'
import { families as snack } from './french/snack'

/** Desserts français (fr-701 à fr-800). */
export const frenchDessertRecipes: FrenchRecipe[] = createFrenchRecipes(families, { meal: 'dessert', start: 701 })

if (frenchDessertRecipes.length !== 100) {
  throw new Error(`Le catalogue français des desserts doit contenir 100 recettes, reçu : ${frenchDessertRecipes.length}.`)
}

assertFrenchTitleOverrides([...breakfastA, ...breakfastB, ...lunchA, ...lunchB, ...dinnerA, ...dinnerB, ...snack, ...families])
