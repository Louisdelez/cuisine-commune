import { buildWorldCountry } from '../../world-catalog'
import { worldCountries } from '../config'
import { families as breakfastA } from './breakfast-a'
import { families as breakfastB } from './breakfast-b'
import { families as lunchA } from './lunch-a'
import { families as lunchB } from './lunch-b'
import { families as dinnerA } from './dinner-a'
import { families as dinnerB } from './dinner-b'
import { families as snack } from './snack'
import { families as dessert } from './dessert'
import { titleOverrides } from './titles'

/** Catalogue Australie : 800 recettes du quotidien (au-001 à au-800). */
export const recipes = buildWorldCountry('AU', worldCountries.AU.name, {
  breakfast: [...breakfastA, ...breakfastB],
  lunch: [...lunchA, ...lunchB],
  dinner: [...dinnerA, ...dinnerB],
  snack,
  dessert,
}, { titleOverrides, nativeScript: worldCountries.AU.nativeScript })
