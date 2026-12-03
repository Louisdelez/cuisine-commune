import type { Budget, Difficulty, Ingredient, MealType, Recipe, Season } from '../types'
import { inferFrenchAllergens, inferFrenchDietary, slugifyFrench } from './french-catalog'
import type { CountryCode } from '../types'

/**
 * Moteur générique des catalogues « monde » (un pays = 800 fiches).
 *
 * Même modèle que la France et la Suisse : 80 familles de dix variantes qui
 * modifient réellement ingrédients et étapes. Le titre affiché est en français ;
 * le nom local est donné dans la langue du plat (`nativeLanguage`, code BCP 47).
 * Numérotation par pays : 001–200 matin, 201–400 midi, 401–600 soir,
 * 601–700 goûters, 701–800 desserts.
 */

export type WorldRecipe = Recipe
export type WorldMeal = Extract<MealType, 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'dessert'>
export type WorldLanguage = string
export type WorldIngredientInput = readonly [item: string, quantity: number, unit: string, note?: string]
export type WorldVariantStage = 'before-technique' | 'after-technique' | 'after-finish'

export interface WorldVariant {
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
  stage: WorldVariantStage
  waitTime: number
}

export interface WorldVariantOptions {
  calories?: number
  protein?: number
  replaces?: readonly string[]
  stage?: WorldVariantStage
  waitTime?: number
}

export interface WorldFamily {
  key: string
  /** Nom français usuel du plat, base du titre affiché (« Émincé de veau à la zurichoise »). */
  name: string
  /** Nom local du plat dans sa langue d’origine (« Zürcher Geschnetzeltes »). */
  nativeTitle: string
  nativeLanguage: WorldLanguage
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
  variants: readonly WorldVariant[]
}

export type WorldFamilyInput = Omit<WorldFamily,
  | 'waitTime' | 'difficulty' | 'budget' | 'season' | 'servings' | 'batchable' | 'bentoSafe'
  | 'leftoverFriendly' | 'storage' | 'tip' | 'emoji' | 'palette' | 'tags'
> & Partial<Pick<WorldFamily,
  | 'waitTime' | 'difficulty' | 'budget' | 'season' | 'servings' | 'batchable' | 'bentoSafe'
  | 'leftoverFriendly' | 'storage' | 'tip' | 'emoji' | 'palette' | 'tags'
>>

export interface WorldCatalogConfig {
  country: CountryCode
  /** Nom français du pays, utilisé dans les tags (« Allemagne »). */
  countryName: string
  meal: WorldMeal
  start: number
  /** Noms d’usage `<famille>/<variante>` → titre affiché. */
  titleOverrides?: Readonly<Record<string, string>>
  /** Écriture attendue dans les noms locaux (ex. grec, cyrillique, devanagari). */
  nativeScript?: RegExp
}

export const wIngredient = (item: string, quantity: number, unit: string, note?: string): Ingredient => ({
  item,
  quantity,
  unit,
  ...(note ? { note } : {}),
})

export const wIngredients = (...values: readonly WorldIngredientInput[]): Ingredient[] =>
  values.map(([item, quantity, unit, note]) => wIngredient(item, quantity, unit, note))

export const wVariant = (
  key: string,
  label: string,
  nativeLabel: string,
  mainIngredient: string,
  ingredients: readonly WorldIngredientInput[],
  instruction: string,
  options: WorldVariantOptions = {},
): WorldVariant => ({
  key,
  label,
  nativeLabel,
  mainIngredient,
  ingredients: wIngredients(...ingredients),
  instruction,
  calories: options.calories ?? 0,
  protein: options.protein ?? 0,
  replaces: options.replaces ?? [],
  stage: options.stage ?? 'before-technique',
  waitTime: options.waitTime ?? 0,
})

export const wFamily = (value: WorldFamilyInput): WorldFamily => ({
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
  palette: ['#2F4858', '#F2E6D0'],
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

const mealLabel: Record<WorldMeal, string> = {
  breakfast: 'petit-déjeuner',
  lunch: 'dîner de midi',
  dinner: 'souper',
  snack: 'goûter',
  dessert: 'dessert',
}

const defaultRole: Record<WorldMeal, Recipe['role']> = {
  breakfast: 'Repas complet',
  lunch: 'Plat principal',
  dinner: 'Plat principal',
  snack: 'Goûter',
  dessert: 'Dessert',
}

const calorieRange: Record<WorldMeal, readonly [number, number]> = {
  breakfast: [150, 950],
  lunch: [250, 990],
  dinner: [200, 990],
  snack: [90, 800],
  dessert: [90, 900],
}

const keyPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const hexPattern = /^#[0-9A-Fa-f]{6}$/

function fail(message: string): never {
  throw new Error(`Catalogue monde : ${message}`)
}

function validateFamily(family: WorldFamily, meal: WorldMeal, country: string) {
  const where = `${country} ${meal}/${family.key}`
  if (!keyPattern.test(family.key)) fail(`${where} : clé invalide`)
  if (!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(family.nativeLanguage)) fail(`${where} : langue locale invalide (code BCP 47 attendu)`)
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

export function createWorldRecipes(families: readonly WorldFamily[], config: WorldCatalogConfig): WorldRecipe[] {
  const { meal, start, country, countryName, titleOverrides = {}, nativeScript } = config
  const prefix = country.toLowerCase()
  const [minCalories, maxCalories] = calorieRange[meal]
  const recipes = families.flatMap((family, familyIndex) => {
    validateFamily(family, meal, country)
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
      const title = titleOverrides[`${family.key}/${variant.key}`] ?? `${family.name} ${variant.label}`
      const nativeTitle = `${family.nativeTitle} ${variant.nativeLabel}`
      const waitTime = family.waitTime + variant.waitTime
      const dietary = inferFrenchDietary(ingredients)

      const recipe: WorldRecipe = {
        id: `${prefix}-${number}-${family.key}-${variant.key}`,
        slug: `${prefix}-${slugifyFrench(title)}`,
        country,
        region: family.region,
        style: family.style,
        role: family.role ?? defaultRole[meal],
        familyKey: `${prefix}-${meal}-${family.key}`,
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
        tags: unique([countryName, `cuisine · ${countryName}`, mealLabel[meal], family.nativeTitle, family.region, family.category.toLocaleLowerCase('fr'), ...family.tags, variant.mainIngredient.toLocaleLowerCase('fr')]),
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
      if (nativeScript && !nativeScript.test(recipe.nativeTitle)) fail(`${at} : le nom local « ${recipe.nativeTitle} » n’utilise pas l’écriture attendue`)
      return recipe
    })
  })

  for (const family of families) {
    const familyRecipes = recipes.filter((recipe) => recipe.familyKey === `${prefix}-${meal}-${family.key}`)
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

/** Vérifie que chaque nom d’usage correspond à une variante réelle du pays. */
export function assertWorldTitleOverrides(country: string, families: readonly WorldFamily[], overrides: Readonly<Record<string, string>>) {
  const known = new Set(families.flatMap((family) => family.variants.map((variant) => `${family.key}/${variant.key}`)))
  if (known.size !== families.reduce((total, family) => total + family.variants.length, 0)) fail(`${country} : clés famille/variante ambiguës entre repas`)
  const unknown = Object.keys(overrides).filter((key) => !known.has(key))
  if (unknown.length) fail(`${country} : noms d’usage sans variante correspondante : ${unknown.join(', ')}`)
}

export interface WorldCountryParts {
  breakfast: readonly WorldFamily[]
  lunch: readonly WorldFamily[]
  dinner: readonly WorldFamily[]
  snack: readonly WorldFamily[]
  dessert: readonly WorldFamily[]
}

/** Assemble les 800 fiches d’un pays (200/200/200/100/100) et vérifie l’ensemble. */
export function buildWorldCountry(
  country: CountryCode,
  countryName: string,
  parts: WorldCountryParts,
  options: { titleOverrides?: Readonly<Record<string, string>>, nativeScript?: RegExp } = {},
): WorldRecipe[] {
  const base = { country, countryName, ...options }
  const recipes = [
    ...createWorldRecipes(parts.breakfast, { ...base, meal: 'breakfast', start: 1 }),
    ...createWorldRecipes(parts.lunch, { ...base, meal: 'lunch', start: 201 }),
    ...createWorldRecipes(parts.dinner, { ...base, meal: 'dinner', start: 401 }),
    ...createWorldRecipes(parts.snack, { ...base, meal: 'snack', start: 601 }),
    ...createWorldRecipes(parts.dessert, { ...base, meal: 'dessert', start: 701 }),
  ]
  const all = [...parts.breakfast, ...parts.lunch, ...parts.dinner, ...parts.snack, ...parts.dessert]
  if (parts.breakfast.length !== 20 || parts.lunch.length !== 20 || parts.dinner.length !== 20
    || parts.snack.length !== 10 || parts.dessert.length !== 10 || recipes.length !== 800) {
    fail(`${country} : 20/20/20/10/10 familles et 800 fiches attendues, reçu ${recipes.length}`)
  }
  for (const [label, select] of [['titre', (recipe: WorldRecipe) => recipe.title], ['nom local', (recipe: WorldRecipe) => recipe.nativeTitle], ['slug', (recipe: WorldRecipe) => recipe.slug]] as const) {
    const values = recipes.map(select)
    const duplicates = values.filter((value, index) => values.indexOf(value) !== index)
    if (duplicates.length) fail(`${country} : ${label} dupliqué : ${[...new Set(duplicates)].slice(0, 5).join(' ; ')}`)
  }
  assertWorldTitleOverrides(country, all, options.titleOverrides ?? {})
  return recipes
}
