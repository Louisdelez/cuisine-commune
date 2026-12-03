import type { Ingredient, MealType, Recipe } from '../types'

export type RussianRecipe = Omit<Recipe, 'country'> & { country: 'RU' }
export type RussianIngredientInput = readonly [item: string, quantity: number, unit?: string, note?: string]

export interface RussianVariant {
  key: string
  label: string
  nativeLabel: string
  romanizedLabel: string
  mainIngredient: string
  ingredients: Ingredient[]
  instruction: string
  calories: number
  protein: number
  replaces: readonly string[]
  instructionStage: 'before-technique' | 'after-technique' | 'after-finish'
  waitTime: number
}

export interface RussianFamily {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  region: string
  style: string
  category: string
  context: string
  baseIngredients: Ingredient[]
  variants: readonly RussianVariant[]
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

export interface RussianFamilyInput extends Omit<RussianFamily,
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

export interface RussianCatalogConfig {
  start: number
  kind: 'snack' | 'dessert'
  mealType: Extract<MealType, 'snack' | 'dessert'>
  role: Extract<Recipe['role'], 'Goûter' | 'Dessert'>
  label: string
  emoji: string
}

export const russianIngredient = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
})

export const russianIngredients = (...values: RussianIngredientInput[]): Ingredient[] =>
  values.map(([item, quantity, unit, note]) => russianIngredient(item, quantity, unit, note))

export const russianVariant = (
  key: string,
  label: string,
  nativeLabel: string,
  romanizedLabel: string,
  mainIngredient: string,
  ingredients: readonly RussianIngredientInput[],
  instruction: string,
  calories = 0,
  protein = 0,
  replaces: readonly string[] = [],
  instructionStage: RussianVariant['instructionStage'] = 'before-technique',
  waitTime = 0,
): RussianVariant => ({
  key,
  label,
  nativeLabel,
  romanizedLabel,
  mainIngredient,
  ingredients: russianIngredients(...ingredients),
  instruction,
  calories,
  protein,
  replaces,
  instructionStage,
  waitTime,
})

export const russianFamily = (value: RussianFamilyInput): RussianFamily => ({
  prepTime: 30,
  cookTime: 30,
  waitTime: 0,
  difficulty: 'Intermédiaire',
  budget: 'Petit',
  season: 'Toute l’année',
  servings: 6,
  calories: 300,
  protein: 7,
  batchable: true,
  bentoSafe: true,
  leftoverFriendly: true,
  storage: 'Laisser refroidir, placer dans une boîte hermétique et conserver au réfrigérateur pendant deux jours au maximum; ne réchauffer qu’une fois les préparations qui se servent chaudes.',
  tip: 'Peser les farines et contrôler la température des liquides évite les pâtes lourdes; respecter aussi les temps de repos et de refroidissement indiqués dans la fiche.',
  palette: ['#B62834', '#D9B65D'],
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
  if (/farine de blé|farine de seigle|semoule de blé|pain de seigle|pain blanc|chapelure|biscuit|flocons d’avoine|orge|malt/iu.test(text)) allergens.push('Gluten')
  if (/(?<!\p{L})(?:œufs?|oeufs?|blancs? d’œuf|jaunes? d’œuf)(?!\p{L})/iu.test(text)) allergens.push('Œuf')
  if (/lait(?! de (?:coco|soja|riz|avoine|amande))|lait concentré|crème(?! de (?:coco|soja|riz|avoine|amande))|smetana|kéfir|beurre|tvorog|fromage|brynza/iu.test(text)) allergens.push('Lait')
  if (/amande|noisette|noix de pécan|noix de cajou|noix de pin|pistache|noix(?! de muscade)/iu.test(text)) allergens.push('Fruits à coque')
  if (/arachide|cacahuète/iu.test(text)) allergens.push('Arachides')
  if (/sésame/iu.test(text)) allergens.push('Sésame')
  if (/soja|tofu/iu.test(text)) allergens.push('Soja')
  if (/moutarde/iu.test(text)) allergens.push('Moutarde')
  if (/céleri|celeri/iu.test(text)) allergens.push('Céleri')
  if (/poisson|saumon|truite|hareng|morue|cabillaud|esturgeon|brochet|caviar/iu.test(text)) allergens.push('Poisson')
  if (/crevette|crabe|écrevisse|homard/iu.test(text)) allergens.push('Crustacés')
  if (ingredients.some(({ item }) => /^(?:moules|palourdes?|huîtres?|calmars?|poulpes?)\b/iu.test(item))) allergens.push('Mollusques')
  return unique(allergens)
}

function inferDietary(ingredients: readonly Ingredient[]): string[] {
  const text = ingredientText(ingredients)
  if (/poulet|canard|dinde|bœuf|boeuf|veau|porc|agneau|mouton|viande|jambon|saucisse|lard|foie|gélatine|gelatine/iu.test(text)) return ['Omnivore']
  if (/poisson|saumon|truite|hareng|morue|cabillaud|esturgeon|brochet|caviar|crevette|crabe|écrevisse|homard/iu.test(text)
    || ingredients.some(({ item }) => /^(?:moules|palourdes?|huîtres?|calmars?|poulpes?)\b/iu.test(item))) return ['Pescétarien']
  if (/(?<!\p{L})(?:œufs?|oeufs?|blancs? d’œuf|jaunes? d’œuf)(?!\p{L})/iu.test(text)
    || /lait(?! de (?:coco|soja|riz|avoine|amande))|lait concentré|crème(?! de (?:coco|soja|riz|avoine|amande))|smetana|kéfir|beurre|tvorog|fromage|brynza|miel/iu.test(text)) {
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

export function createRussianCatalog(families: readonly RussianFamily[], config: RussianCatalogConfig): RussianRecipe[] {
  return families.flatMap((family, familyIndex) => family.variants.map((variant, variantIndex) => {
    const number = String(config.start + familyIndex * 10 + variantIndex).padStart(3, '0')
    const usage = config.kind === 'snack'
      ? { french: 'pour le goûter', native: 'к полднику', romanized: 'k poldniku' }
      : { french: 'en dessert', native: 'на десерт', romanized: 'na desert' }
    const title = `${family.title} — ${variant.label}, ${usage.french}`
    const nativeTitle = `${family.nativeTitle} — ${variant.nativeLabel}, ${usage.native}`
    const romanizedTitle = `${family.romanizedTitle} — ${variant.romanizedLabel}, ${usage.romanized}`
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

    const recipe: RussianRecipe = {
      id: `ru-${number}-${config.kind}-${family.key}-${variant.key}`,
      slug: `ru-${slugify(title)}`,
      country: 'RU',
      region: family.region,
      style: family.style,
      role: config.role,
      familyKey: `ru-${config.kind}-${family.key}`,
      title,
      nativeTitle,
      romanizedTitle,
      description: `${family.title} appartient à une tradition culinaire russe précisément située. Cette version « ${variant.label} » met en valeur ${variant.mainIngredient} tout en conservant le façonnage, la cuisson et la texture caractéristiques de la famille.`,
      culturalNote: `${family.context} Les proportions et les garnitures varient selon les régions et les foyers; cette fiche en donne une interprétation domestique complète, mesurée et reproductible.`,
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
        'Peser tous les ingrédients, laver les produits frais et préparer le matériel avant de commencer afin de garder des portions et des cuissons régulières.',
        preparation,
        ...stagedInstructions,
        'Vérifier la cuisson à cœur et la texture, puis rectifier seulement avec le sel, le sucre, les épices ou le liquide déjà mesurés dans la liste.',
        service,
      ],
      tags: unique(['Russie', config.label, family.region, family.style.toLowerCase(), family.category.toLowerCase(), family.romanizedTitle.toLowerCase(), variant.mainIngredient.toLowerCase()]),
      dietary: inferDietary(ingredients),
      allergens: inferAllergens(ingredients),
      season: family.season,
      mainIngredient: variant.mainIngredient,
      calories: Math.min(900, Math.max(90, family.calories + variant.calories)),
      protein: Math.max(1, family.protein + variant.protein),
      familyScore: Math.round((4.9 - (variantIndex % 4) * 0.1) * 10) / 10,
      batchable: family.batchable,
      bentoSafe: family.bentoSafe,
      leftoverFriendly: family.leftoverFriendly,
      tip: family.tip,
      storage: family.storage,
      emoji: config.emoji,
      palette: [...family.palette],
    }

    if (recipe.ingredients.length < 6 || recipe.steps.length < 6 || recipe.description.length <= 80
      || recipe.culturalNote.length <= 80 || recipe.totalTime < recipe.prepTime + recipe.cookTime) {
      throw new Error(`Fiche russe incomplète: ${recipe.id}`)
    }
    return recipe
  }))
}

export const russianPhotoQueries = (...queries: string[]): readonly string[] => {
  const noise = '-menu -logo -package -packaging -illustration -drawing -raw -uncooked'
  return queries.map((query) => `${query} ${noise}`)
}
