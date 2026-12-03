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

/** Catalogue États-Unis : 800 recettes du quotidien (us-001 à us-800). */
export const recipes = buildWorldCountry('US', worldCountries.US.name, {
  breakfast: [...breakfastA, ...breakfastB],
  lunch: [...lunchA, ...lunchB],
  dinner: [...dinnerA, ...dinnerB],
  snack,
  dessert,
}, { titleOverrides, nativeScript: worldCountries.US.nativeScript })
