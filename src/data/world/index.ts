import type { Recipe } from '../../types'
import type { WorldCountryCode } from './config'
import { recipes as deRecipes } from './de'
import { recipes as grRecipes } from './gr'
import { recipes as ptRecipes } from './pt'
import { recipes as seRecipes } from './se'
import { recipes as noRecipes } from './no'
import { recipes as beRecipes } from './be'
import { recipes as esRecipes } from './es'
import { recipes as uaRecipes } from './ua'
import { recipes as gbRecipes } from './gb'
import { recipes as maRecipes } from './ma'
import { recipes as usRecipes } from './us'
import { recipes as caRecipes } from './ca'
import { recipes as auRecipes } from './au'
import { recipes as vnRecipes } from './vn'
import { recipes as mxRecipes } from './mx'
import { recipes as boRecipes } from './bo'
import { recipes as npRecipes } from './np'

/** Les 17 catalogues « monde » (800 fiches chacun), indexés par code pays. */
export const worldRecipesByCountry: Record<WorldCountryCode, Recipe[]> = {
  DE: deRecipes,
  GR: grRecipes,
  PT: ptRecipes,
  SE: seRecipes,
  NO: noRecipes,
  BE: beRecipes,
  ES: esRecipes,
  UA: uaRecipes,
  GB: gbRecipes,
  MA: maRecipes,
  US: usRecipes,
  CA: caRecipes,
  AU: auRecipes,
  VN: vnRecipes,
  MX: mxRecipes,
  BO: boRecipes,
  NP: npRecipes,
}
