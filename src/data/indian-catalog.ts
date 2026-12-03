import type { Ingredient, MealType, Recipe } from '../types'

export type IndianRecipe = Omit<Recipe, 'country'> & { country: 'IN' }
export type IndianIngredientInput = readonly [item: string, quantity: number, unit?: string, note?: string]

export interface IndianVariant {
  key: string
  label: string
  nativeLabel: string
  romanizedLabel: string
  mainIngredient: string
  ingredients: Ingredient[]
  instruction: string
  calories?: number
  protein?: number
  replaces: readonly string[]
  instructionStage: 'before-technique' | 'after-technique' | 'after-finish'
  waitTime: number
}

export interface IndianFamily {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  region: string
  style: string
  category: string
  context: string
  baseIngredients: Ingredient[]
  variants: readonly IndianVariant[]
  preparation: string
  technique: string
  finish: string
  service: string
  prepTime: number
  cookTime: number
  waitTime: number
  difficulty: Recipe['difficulty']
  budget: Recipe['budget']
  season: Recipe['season']
  servings: number
  calories: number
  protein: number
  batchable: boolean
  bentoSafe: boolean
  leftoverFriendly: boolean
  storage: string
  tip: string
  palette: [string, string]
}

export interface IndianFamilyInput extends Omit<IndianFamily,
  | 'prepTime' | 'cookTime' | 'waitTime' | 'difficulty' | 'budget' | 'season' | 'servings'
  | 'calories' | 'protein' | 'batchable' | 'bentoSafe' | 'leftoverFriendly'
  | 'storage' | 'tip' | 'palette'> {
  prepTime?: number
  cookTime?: number
  waitTime?: number
  difficulty?: Recipe['difficulty']
  budget?: Recipe['budget']
  season?: Recipe['season']
  servings?: number
  calories?: number
  protein?: number
  batchable?: boolean
  bentoSafe?: boolean
  leftoverFriendly?: boolean
  storage?: string
  tip?: string
  palette?: [string, string]
}

export interface IndianCatalogConfig {
  start: number
  kind: 'snack' | 'dessert'
  mealType: Extract<MealType, 'snack' | 'dessert'>
  role: Extract<Recipe['role'], 'Goûter' | 'Dessert'>
  label: string
  emoji: string
}

export const indianIngredient = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
})

export const indianIngredients = (...values: IndianIngredientInput[]): Ingredient[] =>
  values.map(([item, quantity, unit, note]) => indianIngredient(item, quantity, unit, note))

export const indianVariant = (
  key: string,
  label: string,
  nativeLabel: string,
  romanizedLabel: string,
  mainIngredient: string,
  ingredients: readonly IndianIngredientInput[],
  instruction: string,
  calories = 0,
  protein = 0,
  replaces: readonly string[] = [],
  instructionStage: IndianVariant['instructionStage'] = 'before-technique',
  waitTime = 0,
): IndianVariant => ({
  key,
  label,
  nativeLabel,
  romanizedLabel,
  mainIngredient,
  ingredients: indianIngredients(...ingredients),
  instruction,
  calories,
  protein,
  replaces,
  instructionStage,
  waitTime,
})

export const indianFamily = (value: IndianFamilyInput): IndianFamily => ({
  prepTime: 28,
  cookTime: 30,
  waitTime: 0,
  difficulty: 'Intermédiaire',
  budget: 'Petit',
  season: 'Toute l’année',
  servings: 6,
  calories: 290,
  protein: 7,
  batchable: true,
  bentoSafe: true,
  leftoverFriendly: true,
  storage: 'Refroidir rapidement, conserver au réfrigérateur dans une boîte hermétique et consommer dans les deux jours; réchauffer une seule fois jusqu’à cœur.',
  tip: 'Mesurer les épices avant d’allumer le feu permet de les torréfier brièvement sans les brûler et de garder leur parfum net.',
  palette: ['#E28B34', '#266044'],
  ...value,
})

const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const mergeIngredients = (ingredients: readonly Ingredient[]): Ingredient[] => {
  const merged: Ingredient[] = []
  for (const ingredient of ingredients) {
    const existing = merged.find((candidate) => candidate.item.toLocaleLowerCase('fr') === ingredient.item.toLocaleLowerCase('fr')
      && candidate.unit === ingredient.unit && candidate.note === ingredient.note)
    if (existing && existing.quantity !== null && ingredient.quantity !== null) existing.quantity += ingredient.quantity
    else merged.push({ ...ingredient })
  }
  return merged
}

const ingredientText = (ingredients: readonly Ingredient[]) => ingredients.map(({ item }) => item).join(' ')

function inferAllergens(ingredients: readonly Ingredient[]): string[] {
  const text = ingredientText(ingredients)
  const allergens: string[] = []
  if (/farine de blé|semoule(?: de blé)?|pain|\bpav\b|\bpuri\b|chapelure|vermicelles de blé|maida|atta/iu.test(text)) allergens.push('Gluten')
  if (/œuf|oeuf/iu.test(text)) allergens.push('Œuf')
  if (/lait(?! de coco)|yaourt|ghee|beurre|paneer|chhena|chenna|khoa|khoya|crème(?! de coco)|malai|fromage/iu.test(text)) allergens.push('Lait')
  if (/amande|pistache|noix de cajou|noisette|noix(?! de coco)/iu.test(text)) allergens.push('Fruits à coque')
  if (/cacahuète|arachide/iu.test(text)) allergens.push('Arachides')
  if (/sésame|til /iu.test(text)) allergens.push('Sésame')
  if (/moutarde/iu.test(text)) allergens.push('Moutarde')
  if (/soja|tofu/iu.test(text)) allergens.push('Soja')
  if (/poisson|cabillaud|saumon/iu.test(text)) allergens.push('Poisson')
  if (/crevette|crabe|homard/iu.test(text)) allergens.push('Crustacés')
  if (/(?<!\p{L})moules?(?!\p{L})|palourde|huître|calmar|poulpe/iu.test(text)) allergens.push('Mollusques')
  return unique(allergens)
}

function inferDietary(ingredients: readonly Ingredient[]): string[] {
  const text = ingredientText(ingredients)
  if (/poulet|agneau|mouton|chèvre|bœuf|boeuf|porc|viande|keema/iu.test(text)) return ['Omnivore']
  if (/poisson|cabillaud|saumon|crevette|crabe|homard|(?<!\p{L})moules?(?!\p{L})|palourde|huître|calmar|poulpe/iu.test(text)) return ['Pescétarien']
  if (/œuf|oeuf|lait(?! de coco)|yaourt|ghee|beurre|paneer|chhena|chenna|khoa|khoya|crème(?! de coco)|malai|fromage|miel/iu.test(text)) {
    return ['Végétarien', 'Pescétarien']
  }
  return ['Végétalien', 'Végétarien', 'Pescétarien']
}

const slugify = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/œ/g, 'oe')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')

export function createIndianCatalog(families: readonly IndianFamily[], config: IndianCatalogConfig): IndianRecipe[] {
  return families.flatMap((family, familyIndex) => family.variants.map((variant, variantIndex) => {
    const number = String(config.start + familyIndex * 10 + variantIndex).padStart(3, '0')
    const title = `${family.title} — ${variant.label}`
    const nativeTitle = `${family.nativeTitle} — ${variant.nativeLabel}`
    const romanizedTitle = `${family.romanizedTitle} — ${variant.romanizedLabel}`
    const replacedIngredients = new Set(variant.replaces.map((item) => item.toLocaleLowerCase('fr')))
    const ingredients = mergeIngredients([
      ...family.baseIngredients.filter(({ item }) => !replacedIngredients.has(item.toLocaleLowerCase('fr'))),
      ...variant.ingredients,
    ])
    const variantItems = variant.ingredients.map(({ item }) => item).join(', ')
    const preparation = family.preparation.replaceAll('{{variantIngredients}}', variantItems)
    const technique = family.technique.replaceAll('{{variant}}', variant.label)
    const finish = family.finish.replaceAll('{{variant}}', variant.label)
    const service = family.service.replaceAll('{{variant}}', variant.label)
    const waitTime = family.waitTime + variant.waitTime
    const stagedInstructions = variant.instructionStage === 'after-finish'
      ? [technique, finish, variant.instruction]
      : variant.instructionStage === 'after-technique'
        ? [technique, variant.instruction, finish]
        : [variant.instruction, technique, finish]

    return {
      id: `in-${number}-${config.kind}-${family.key}-${variant.key}`,
      slug: `in-${slugify(title)}`,
      country: 'IN',
      region: family.region,
      style: family.style,
      role: config.role,
      familyKey: `in-${config.kind}-${family.key}`,
      title,
      nativeTitle,
      romanizedTitle,
      description: `${family.title} appartient à une tradition culinaire indienne bien identifiée. Cette version ${variant.label} emploie ${variant.mainIngredient} tout en respectant le geste, la texture et l’assaisonnement de la famille.`,
      culturalNote: `${family.context} Les proportions, les accompagnements et le nom peuvent varier d’une communauté à l’autre; cette fiche décrit une version domestique complète et réalisable.`,
      category: family.category,
      mealTypes: [config.mealType],
      prepTime: family.prepTime,
      cookTime: family.cookTime,
      totalTime: family.prepTime + family.cookTime + waitTime,
      difficulty: family.difficulty,
      budget: family.budget,
      servings: family.servings,
      ingredients,
      steps: [
        'Peser tous les ingrédients, laver les produits frais et disposer le matériel avant de commencer afin que les cuissons courtes restent maîtrisées.',
        preparation,
        ...stagedInstructions,
        'Goûter la préparation, contrôler la cuisson à cœur et rectifier uniquement avec le sel, les épices ou le liquide déjà indiqués dans la liste.',
        service,
      ],
      tags: unique(['Inde', config.label, family.region, family.style.toLowerCase(), family.category.toLowerCase(), family.romanizedTitle.toLowerCase(), variant.mainIngredient.toLowerCase()]),
      dietary: inferDietary(ingredients),
      allergens: inferAllergens(ingredients),
      season: family.season,
      mainIngredient: variant.mainIngredient,
      calories: Math.min(980, Math.max(90, family.calories + (variant.calories ?? 0) + (variantIndex % 4) * 8)),
      protein: Math.max(1, family.protein + (variant.protein ?? 0) + (variantIndex % 3)),
      familyScore: Math.round((4.9 - (variantIndex % 4) * 0.1) * 10) / 10,
      batchable: family.batchable,
      bentoSafe: family.bentoSafe,
      leftoverFriendly: family.leftoverFriendly,
      tip: family.tip,
      storage: family.storage,
      emoji: config.emoji,
      palette: [...family.palette],
    }
  }))
}

export const indianPhotoQueries = (...queries: string[]): readonly string[] => {
  const noise = '-menu -logo -package -packaging -illustration -drawing -raw -uncooked'
  return queries.map((query) => `${query} ${noise}`)
}
