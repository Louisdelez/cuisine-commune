import { countries } from '../data/countries'
import type { Recipe } from '../types'

/**
 * Recherche commune aux recettes (catalogue, choix d’une recette du planning,
 * recette liée d’une story) et aux ingrédients à éviter.
 *
 * - accents, casse et ligatures ignorés : « oeuf » trouve « œuf », « boeuf » trouve « bœuf » ;
 * - apostrophes, tirets et ponctuation valent un espace : « l'ail » trouve « l’ail »,
 *   « pot au feu » trouve « pot-au-feu » ;
 * - plusieurs mots : tous doivent être présents, dans n’importe quel ordre ;
 * - un mot doit commencer un mot de la recette (« oeuf » ne trouve pas « bœuf »).
 */
export function searchKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

export function searchTokens(query: string): string[] {
  return searchKey(query).split(' ').filter(Boolean)
}

/** Vrai si `phrase` (déjà passée par `searchKey`) commence un mot de `haystack` (idem). */
function startsAWord(haystack: string, phrase: string): boolean {
  if (!phrase) return false
  let index = haystack.indexOf(phrase)
  while (index !== -1) {
    if (index === 0 || haystack[index - 1] === ' ') return true
    index = haystack.indexOf(phrase, index + 1)
  }
  return false
}

/** Un ingrédient à éviter (saisi librement) apparaît-il dans ce texte ? */
export function mentionsIngredient(text: string, ingredient: string): boolean {
  const needle = searchKey(ingredient)
  return Boolean(needle) && startsAWord(searchKey(text), needle)
}

interface RecipeSearchFields {
  title: string
  all: string
}

const fieldCache = new WeakMap<Recipe, RecipeSearchFields>()

function fieldsOf(recipe: Recipe): RecipeSearchFields {
  const cached = fieldCache.get(recipe)
  if (cached) return cached
  const country = countries[recipe.country]
  const fields = {
    title: searchKey(recipe.title),
    all: searchKey([
      recipe.title, recipe.nativeTitle, recipe.romanizedTitle, recipe.category, recipe.mainIngredient,
      country.name, country.adjective, ...recipe.tags, ...recipe.ingredients.map((ingredient) => ingredient.item),
    ].join(' ')),
  }
  fieldCache.set(recipe, fields)
  return fields
}

/**
 * Pertinence d’une recette pour des mots cherchés : 0 si un mot manque.
 * Le titre compte plus que le reste (ingrédients, pays, nom local).
 */
export function recipeSearchScore(recipe: Recipe, tokens: readonly string[]): number {
  if (!tokens.length) return 1
  const { title, all } = fieldsOf(recipe)
  let score = 0
  for (const token of tokens) {
    if (startsAWord(title, token)) score += 10
    else if (startsAWord(all, token)) score += 3
    else return 0
  }
  if (title.startsWith(tokens.join(' '))) score += 5
  return score
}

/**
 * Recettes qui correspondent à `query`, les plus pertinentes d’abord ; à
 * pertinence égale, `tieBreak` (ordre d’origine si absent). Sans requête : tout, trié par `tieBreak`.
 */
export function searchRecipes(
  recipes: readonly Recipe[],
  query: string,
  tieBreak?: (left: Recipe, right: Recipe) => number,
): Recipe[] {
  const tokens = searchTokens(query)
  const scored: { recipe: Recipe, score: number, index: number }[] = []
  recipes.forEach((recipe, index) => {
    const score = recipeSearchScore(recipe, tokens)
    if (score > 0) scored.push({ recipe, score, index })
  })
  scored.sort((left, right) => right.score - left.score
    || (tieBreak ? tieBreak(left.recipe, right.recipe) : 0)
    || left.index - right.index)
  return scored.map((entry) => entry.recipe)
}
