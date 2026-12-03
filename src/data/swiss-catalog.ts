import type { Budget, Difficulty, Ingredient, MealType, Recipe, Season } from '../types'
import { inferFrenchAllergens, inferFrenchDietary, slugifyFrench } from './french-catalog'
import { swissTitleOverrides } from './swiss/titles'

/**
 * Moteur commun du catalogue suisse (800 fiches).
 *
 * Même modèle que la France : chaque famille est un plat du quotidien des foyers
 * suisses, déclinée en dix variantes qui modifient réellement ingrédients et
 * étapes. Particularité suisse : le nom local du plat est donné dans sa langue
 * d’origine (allemand/suisse allemand, français, italien ou romanche).
 * Numérotation : ch-001–ch-200 matin, ch-201–ch-400 midi, ch-401–ch-600 soir,
 * ch-601–ch-700 goûters, ch-701–ch-800 desserts.
 */

export type SwissRecipe = Omit<Recipe, 'country'> & { country: 'CH' }
export type SwissMeal = Extract<MealType, 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'dessert'>
export type SwissLanguage = 'de' | 'fr' | 'it' | 'rm'
export type SwissIngredientInput = readonly [item: string, quantity: number, unit: string, note?: string]
export type SwissVariantStage = 'before-technique' | 'after-technique' | 'after-finish'

export interface SwissVariant {
  key: string
  /** Complément français lisible après le nom du plat : « aux lardons », « à la tessinoise »… */
  label: string
  /** Même complément dans la langue du plat : « mit Speck », « alla ticinese »… */
  nativeLabel: string
  mainIngredient: string
  ingredients: Ingredient[]
  instruction: string
  calories: number
  protein: number
  replaces: readonly string[]
  stage: SwissVariantStage
  waitTime: number
}

export interface SwissVariantOptions {
  calories?: number
  protein?: number
  replaces?: readonly string[]
  stage?: SwissVariantStage
  waitTime?: number
}

export interface SwissFamily {
  key: string
  /** Nom français usuel du plat, base du titre affiché (« Émincé de veau à la zurichoise »). */
  name: string
  /** Nom local du plat dans sa langue d’origine (« Zürcher Geschnetzeltes »). */
  nativeTitle: string
  nativeLanguage: SwissLanguage
  region: string
  style: string
  category: string
  description: string
  context: string
  role?: Recipe['role']
  baseIngredients: Ingredient[]
  preparation: string
  technique: string
  finish: string
  service: string
  prepTime: number
  cookTime: number
  waitTime: number
  difficulty: Difficulty
  budget: Budget
  season: Season
  servings: number
  calories: number
  protein: number
  batchable: boolean
  bentoSafe: boolean
  leftoverFriendly: boolean
  storage: string
  tip: string
  emoji: string
  palette: [string, string]
  tags: readonly string[]
  variants: readonly SwissVariant[]
}

export type SwissFamilyInput = Omit<SwissFamily,
  | 'waitTime' | 'difficulty' | 'budget' | 'season' | 'servings' | 'batchable' | 'bentoSafe'
  | 'leftoverFriendly' | 'storage' | 'tip' | 'emoji' | 'palette' | 'tags'
> & Partial<Pick<SwissFamily,
  | 'waitTime' | 'difficulty' | 'budget' | 'season' | 'servings' | 'batchable' | 'bentoSafe'
  | 'leftoverFriendly' | 'storage' | 'tip' | 'emoji' | 'palette' | 'tags'
>>

export interface SwissCatalogConfig {
  meal: SwissMeal
  start: number
}

export const chIngredient = (item: string, quantity: number, unit: string, note?: string): Ingredient => ({
  item,
  quantity,
  unit,
  ...(note ? { note } : {}),
})

export const chIngredients = (...values: readonly SwissIngredientInput[]): Ingredient[] =>
  values.map(([item, quantity, unit, note]) => chIngredient(item, quantity, unit, note))

export const chVariant = (
  key: string,
  label: string,
  nativeLabel: string,
  mainIngredient: string,
  ingredients: readonly SwissIngredientInput[],
  instruction: string,
  options: SwissVariantOptions = {},
): SwissVariant => ({
  key,
  label,
  nativeLabel,
  mainIngredient,
  ingredients: chIngredients(...ingredients),
  instruction,
  calories: options.calories ?? 0,
  protein: options.protein ?? 0,
  replaces: options.replaces ?? [],
  stage: options.stage ?? 'before-technique',
  waitTime: options.waitTime ?? 0,
})

export const chFamily = (value: SwissFamilyInput): SwissFamily => ({
  waitTime: 0,
  difficulty: 'Facile',
  budget: 'Petit',
  season: 'Toute l’année',
  servings: 4,
  batchable: true,
  bentoSafe: true,
  leftoverFriendly: true,
  storage: 'Laisser refroidir, couvrir puis conserver au réfrigérateur dans une boîte hermétique pendant deux jours au maximum; réchauffer une seule fois à cœur les préparations servies chaudes.',
  tip: 'Peser les ingrédients avant de commencer et régler le feu ou le four avec précision : la régularité des cuissons fait la réussite de cette recette du quotidien.',
  emoji: '🍽️',
  palette: ['#C8102E', '#F2E6D0'],
  tags: [],
  ...value,
})

const generousPattern = /(?<!\p{L})(?:filet de bœuf|morilles|truffes?|saint-jacques|homards?|langoustines?|viande des Grisons|viande séchée|filets de perche|perche)(?!\p{L})/iu

const inferBudget = (dietary: readonly string[], ingredients: readonly Ingredient[], fallback: Budget): Budget => {
  const text = ingredients.map(({ item }) => item).join(' · ')
  if (generousPattern.test(text)) return 'Généreux'
  if (fallback === 'Petit' && (dietary[0] === 'Omnivore' || dietary[0] === 'Pescétarien' && dietary.length === 1)) return 'Moyen'
  return fallback
}

const mergeIngredients = (values: readonly Ingredient[]): Ingredient[] => {
  const merged: Ingredient[] = []
  for (const value of values) {
    const existing = merged.find((candidate) => candidate.item.toLocaleLowerCase('fr') === value.item.toLocaleLowerCase('fr')
      && candidate.unit === value.unit && candidate.note === value.note)
    if (existing && existing.quantity !== null && value.quantity !== null) existing.quantity = Math.round((existing.quantity + value.quantity) * 100) / 100
    else merged.push({ ...value })
  }
  return merged
}

const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const mealLabel: Record<SwissMeal, string> = {
  breakfast: 'petit-déjeuner',
  lunch: 'dîner de midi',
  dinner: 'souper',
  snack: 'goûter',
  dessert: 'dessert',
}

const defaultRole: Record<SwissMeal, Recipe['role']> = {
  breakfast: 'Repas complet',
  lunch: 'Plat principal',
  dinner: 'Plat principal',
  snack: 'Goûter',
  dessert: 'Dessert',
}

const calorieRange: Record<SwissMeal, readonly [number, number]> = {
  breakfast: [150, 950],
  lunch: [250, 990],
  dinner: [200, 990],
  snack: [90, 800],
  dessert: [90, 900],
}

const keyPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const hexPattern = /^#[0-9A-Fa-f]{6}$/

function fail(message: string): never {
  throw new Error(`Catalogue suisse : ${message}`)
}

function validateFamily(family: SwissFamily, meal: SwissMeal) {
  const where = `famille ${meal}/${family.key}`
  if (!keyPattern.test(family.key)) fail(`${where} : clé invalide`)
  if (!['de', 'fr', 'it', 'rm'].includes(family.nativeLanguage)) fail(`${where} : langue locale invalide`)
  if (family.variants.length !== 10) fail(`${where} : ${family.variants.length} variantes au lieu de 10`)
  if (new Set(family.variants.map(({ key }) => key)).size !== 10) fail(`${where} : clés de variantes dupliquées`)
  if (new Set(family.variants.map(({ label }) => label.toLocaleLowerCase('fr'))).size !== 10) fail(`${where} : libellés de variantes dupliqués`)
  if (new Set(family.variants.map(({ nativeLabel }) => nativeLabel.toLocaleLowerCase())).size !== 10) fail(`${where} : libellés locaux dupliqués`)
  if (family.baseIngredients.length < 4) fail(`${where} : moins de quatre ingrédients de base`)
  if (family.description.length < 80 || family.context.length < 80) fail(`${where} : description ou contexte culturel trop courts`)
  if (family.tip.length < 40 || family.storage.length < 50) fail(`${where} : astuce ou conservation trop courtes`)
  if (!family.preparation.includes('{{variantIngredients}}')) fail(`${where} : la préparation doit citer {{variantIngredients}}`)
  if (![family.technique, family.finish, family.service].some((text) => text.includes('{{variant}}'))) fail(`${where} : technique, finition ou service doit citer {{variant}}`)
  if (family.prepTime <= 0 || family.cookTime < 0 || family.waitTime < 0) fail(`${where} : temps invalides`)
  if (family.servings < 1 || family.servings > 12) fail(`${where} : nombre de portions invalide`)
  const role = family.role ?? defaultRole[meal]
  const allowedRoles: readonly Recipe['role'][] = meal === 'snack' ? ['Goûter'] : meal === 'dessert' ? ['Dessert'] : ['Repas complet', 'Plat principal', 'Soupe']
  if (!allowedRoles.includes(role)) fail(`${where} : rôle « ${role} » interdit pour ce repas (${allowedRoles.join(', ')})`)
  if (!family.palette.every((color) => hexPattern.test(color))) fail(`${where} : palette invalide`)
  const baseNames = new Set(family.baseIngredients.map(({ item }) => item.toLocaleLowerCase('fr')))
  if (baseNames.size !== family.baseIngredients.length) fail(`${where} : ingrédient de base en double`)
  for (const variant of family.variants) {
    const at = `${where}/${variant.key}`
    if (!keyPattern.test(variant.key)) fail(`${at} : clé invalide`)
    if (variant.ingredients.length < 1) fail(`${at} : aucun ingrédient propre`)
    if (variant.instruction.length < 40) fail(`${at} : instruction trop courte`)
    if (variant.waitTime < 0) fail(`${at} : attente négative`)
    for (const replaced of variant.replaces) {
      if (!baseNames.has(replaced.toLocaleLowerCase('fr'))) fail(`${at} : « ${replaced} » remplacé mais absent de la base`)
    }
  }
}

export function createSwissRecipes(families: readonly SwissFamily[], config: SwissCatalogConfig): SwissRecipe[] {
  const { meal, start } = config
  const [minCalories, maxCalories] = calorieRange[meal]
  const recipes = families.flatMap((family, familyIndex) => {
    validateFamily(family, meal)
    return family.variants.map((variant, variantIndex) => {
      const number = String(start + familyIndex * 10 + variantIndex).padStart(3, '0')
      const replaced = new Set(variant.replaces.map((item) => item.toLocaleLowerCase('fr')))
      const ingredients = mergeIngredients([
        ...family.baseIngredients.filter(({ item }) => !replaced.has(item.toLocaleLowerCase('fr'))),
        ...variant.ingredients,
      ])
      const variantItems = variant.ingredients.map(({ item }) => item).join(', ')
      const fill = (template: string) => template
        .replaceAll('{{variantIngredients}}', variantItems)
        .replaceAll('{{variant}}', variant.label)
      const preparation = fill(family.preparation)
      const technique = fill(family.technique)
      const finish = fill(family.finish)
      const service = fill(family.service)
      const staged = variant.stage === 'after-finish'
        ? [technique, finish, variant.instruction]
        : variant.stage === 'after-technique'
          ? [technique, variant.instruction, finish]
          : [variant.instruction, technique, finish]
      const sweet = meal === 'snack' || meal === 'dessert'
      const title = swissTitleOverrides[`${family.key}/${variant.key}`] ?? `${family.name} ${variant.label}`
      const nativeTitle = `${family.nativeTitle} ${variant.nativeLabel}`
      const waitTime = family.waitTime + variant.waitTime
      const dietary = inferFrenchDietary(ingredients)

      const recipe: SwissRecipe = {
        id: `ch-${number}-${family.key}-${variant.key}`,
        slug: `ch-${slugifyFrench(title)}`,
        country: 'CH',
        region: family.region,
        style: family.style,
        role: family.role ?? defaultRole[meal],
        familyKey: `ch-${meal}-${family.key}`,
        title,
        nativeTitle,
        romanizedTitle: nativeTitle,
        nativeLanguage: family.nativeLanguage,
        description: `${family.description} Ingrédient vedette de cette version : ${variant.mainIngredient}.`,
        culturalNote: family.context,
        category: family.category,
        mealTypes: [meal],
        prepTime: family.prepTime,
        cookTime: family.cookTime,
        totalTime: family.prepTime + family.cookTime + waitTime,
        difficulty: family.difficulty,
        budget: inferBudget(dietary, ingredients, family.budget),
        servings: family.servings,
        ingredients,
        steps: [
          'Sortir et peser tous les ingrédients, laver les produits frais et préparer le matériel avant de commencer pour cuisiner sans précipitation.',
          preparation,
          ...staged,
          sweet
            ? 'Contrôler la cuisson et la texture, puis laisser reposer le temps indiqué avant de découper ou de démouler, sans ajouter d’ingrédient hors liste.'
            : 'Goûter et rectifier l’assaisonnement uniquement avec le sel, le poivre ou les éléments déjà prévus dans la liste, puis vérifier la cuisson à cœur.',
          service,
        ],
        tags: unique(['Suisse', 'cuisine suisse', mealLabel[meal], family.nativeTitle, family.region, family.category.toLocaleLowerCase('fr'), ...family.tags, variant.mainIngredient.toLocaleLowerCase('fr')]),
        dietary,
        allergens: inferFrenchAllergens(ingredients),
        season: family.season,
        mainIngredient: variant.mainIngredient,
        calories: Math.round(family.calories + variant.calories),
        protein: Math.max(1, Math.round(family.protein + variant.protein)),
        familyScore: Math.round((4.9 - (variantIndex % 5) * 0.08) * 10) / 10,
        batchable: family.batchable,
        bentoSafe: family.bentoSafe,
        leftoverFriendly: family.leftoverFriendly,
        tip: family.tip,
        storage: family.storage,
        emoji: family.emoji,
        palette: [...family.palette],
      }

      const at = recipe.id
      if (recipe.ingredients.length < 6) fail(`${at} : moins de six ingrédients après fusion (${recipe.ingredients.length})`)
      if (recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0 || !ingredient.unit)) fail(`${at} : ingrédient sans quantité ou unité`)
      if (new Set(recipe.ingredients.map(({ item }) => item.toLocaleLowerCase('fr'))).size !== recipe.ingredients.length) {
        fail(`${at} : un même ingrédient apparaît deux fois avec des unités ou notes différentes (${recipe.ingredients.map(({ item }) => item).join(', ')})`)
      }
      if (recipe.steps.some((step) => step.length <= 25 || step.includes('{{'))) fail(`${at} : étape vide ou gabarit non remplacé`)
      if (recipe.calories < minCalories || recipe.calories > maxCalories) fail(`${at} : ${recipe.calories} kcal hors de la plage ${minCalories}–${maxCalories}`)
      if (recipe.protein > 100) fail(`${at} : protéines implausibles`)
      return recipe
    })
  })

  for (const family of families) {
    const familyRecipes = recipes.filter((recipe) => recipe.familyKey === `ch-${meal}-${family.key}`)
    const ingredientSignatures = familyRecipes.map((recipe) => recipe.ingredients
      .map(({ item, quantity, unit }) => `${item}:${quantity}:${unit}`).sort().join('|'))
    const stepSignatures = familyRecipes.map((recipe) => recipe.steps.join('|'))
    if (new Set(ingredientSignatures).size !== 10 || new Set(stepSignatures).size !== 10) {
      fail(`les dix variantes de ${meal}/${family.key} doivent réellement modifier ingrédients et étapes`)
    }
  }
  if (new Set(families.map(({ key }) => key)).size !== families.length) fail(`clés de familles dupliquées (${meal})`)
  return recipes
}

/** Vérifie que chaque nom d’usage de `swiss/titles.ts` correspond à une variante réelle. */
export function assertSwissTitleOverrides(families: readonly SwissFamily[]) {
  const known = new Set(families.flatMap((family) => family.variants.map((variant) => `${family.key}/${variant.key}`)))
  if (known.size !== families.reduce((total, family) => total + family.variants.length, 0)) fail('clés famille/variante ambiguës entre repas')
  const unknown = Object.keys(swissTitleOverrides).filter((key) => !known.has(key))
  if (unknown.length) fail(`noms d’usage sans variante correspondante : ${unknown.join(', ')}`)
}
