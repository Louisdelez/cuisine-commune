import type { Recipe } from '../types'
import { searchKey } from './recipeSearch'

/**
 * Allergènes oubliés par les générateurs de certains pays (audit du 6 décembre 2026,
 * rapport 93, constat A1). Cette passe ne fait qu’AJOUTER un allergène quand un
 * ingrédient le contient ; elle n’en retire jamais et ne change ni les identifiants,
 * ni les titres, ni les ingrédients.
 *
 * Cas corrigés : sauce soja (contient du blé) en Thaïlande et en Chine, sauce hoisin,
 * « spaghettis », « calmars », « fruits de mer », céleri, karashi et autres moutardes,
 * sésame, sauce Worcestershire (anchois).
 *
 * Feuilles et légumes de moutarde (feuilles de moutarde, zhacai, suancai, meigan cai,
 * légumes moutarde marinés) : comptés comme moutarde, décision de Louis du 6 décembre 2026.
 */
interface AllergenRule {
  allergen: string
  /** Débuts de mots cherchés dans le libellé de l’ingrédient (après `searchKey`). */
  words: readonly string[]
  /** Libellés qui ne déclenchent pas la règle (ex. « sans gluten »). */
  unless?: RegExp
  /** Autres libellés qui la déclenchent (après `searchKey`). */
  also?: RegExp
}

const MUSTARD_GREENS = /feuilles? de moutarde|moutarde (de chine|chinoise|brune|verte|en feuilles|marinee|salee|saumuree|conservee|sechee|meigan)|chou moutarde|legumes? (de )?moutardes?|suancai|zha ?cai|suan ?cai|pak ?kad|phak ?kat|sayur asin|gai choy|dong ?cai|xue ?cai|mei ?(gan ?)?cai/

const RULES: readonly AllergenRule[] = [
  { allergen: 'Gluten', words: ['sauce soja', 'sauces soja', 'sauce hoisin', 'spaghetti', 'spaghettis'], unless: /sans gluten|tamari/ },
  { allergen: 'Mollusques', words: ['calmar', 'calmars', 'fruits de mer'] },
  { allergen: 'Crustacés', words: ['fruits de mer'] },
  { allergen: 'Céleri', words: ['celeri'] },
  { allergen: 'Moutarde', words: ['karashi', 'moutarde', 'moutardes'], also: MUSTARD_GREENS },
  { allergen: 'Sésame', words: ['sesame'] },
  // La sauce Worcestershire anglaise contient des anchois ; la version japonaise (type Bull-Dog), non.
  { allergen: 'Poisson', words: ['sauce worcestershire', 'worcestershire'], unless: /japonaise|vegetarienne|vegane|sans anchois/ },
]

function startsAWord(haystack: string, phrase: string): boolean {
  let index = haystack.indexOf(phrase)
  while (index !== -1) {
    const before = index === 0 || haystack[index - 1] === ' '
    const after = index + phrase.length === haystack.length || haystack[index + phrase.length] === ' '
    if (before && after) return true
    index = haystack.indexOf(phrase, index + 1)
  }
  return false
}

/** Allergènes absents de la fiche alors qu’un ingrédient les contient. */
export function missingAllergens(recipe: Pick<Recipe, 'allergens' | 'ingredients'>): string[] {
  const declared = new Set(recipe.allergens)
  const missing = new Set<string>()
  for (const ingredient of recipe.ingredients) {
    const item = searchKey(ingredient.item)
    for (const rule of RULES) {
      if (declared.has(rule.allergen) || missing.has(rule.allergen)) continue
      if (rule.unless?.test(item)) continue
      if (rule.words.some((word) => startsAWord(item, word)) || rule.also?.test(item)) missing.add(rule.allergen)
    }
  }
  return [...missing]
}

/** Complète les fiches une fois, à l’assemblage du catalogue. Renvoie le nombre de fiches modifiées. */
export function completeAllergens(recipes: readonly Recipe[]): number {
  let changed = 0
  for (const recipe of recipes) {
    const missing = missingAllergens(recipe)
    if (!missing.length) continue
    recipe.allergens = [...recipe.allergens, ...missing]
    changed += 1
  }
  return changed
}
