import type { Ingredient, MealType, Recipe } from '../types'

export type IsraeliRecipe = Omit<Recipe, 'country'> & { country: 'IL' }
export type IsraeliIngredientInput = readonly [item: string, quantity: number, unit?: string, note?: string]

export interface IsraeliVariant {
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

export interface IsraeliFamily {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  region: string
  style: string
  category: string
  context: string
  baseIngredients: Ingredient[]
  variants: readonly IsraeliVariant[]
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

export interface IsraeliFamilyInput extends Omit<IsraeliFamily,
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

export interface IsraeliCatalogConfig {
  start: number
  kind: 'snack' | 'dessert'
  mealType: Extract<MealType, 'snack' | 'dessert'>
  role: Extract<Recipe['role'], 'Goûter' | 'Dessert'>
  label: string
  emoji: string
}

export const israeliIngredient = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
})

export const israeliIngredients = (...values: IsraeliIngredientInput[]): Ingredient[] =>
  values.map(([item, quantity, unit, note]) => israeliIngredient(item, quantity, unit, note))

export const israeliVariant = (
  key: string,
  label: string,
  nativeLabel: string,
  romanizedLabel: string,
  mainIngredient: string,
  ingredients: readonly IsraeliIngredientInput[],
  instruction: string,
  calories = 0,
  protein = 0,
  replaces: readonly string[] = [],
  instructionStage: IsraeliVariant['instructionStage'] = 'before-technique',
  waitTime = 0,
): IsraeliVariant => ({
  key,
  label,
  nativeLabel,
  romanizedLabel,
  mainIngredient,
  ingredients: israeliIngredients(...ingredients),
  instruction,
  calories,
  protein,
  replaces,
  instructionStage,
  waitTime,
})

export const israeliFamily = (value: IsraeliFamilyInput): IsraeliFamily => ({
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
  storage: 'Laisser refroidir rapidement, placer dans une boîte hermétique et conserver au réfrigérateur pendant deux jours au maximum; ne réchauffer qu’une seule fois les préparations qui se servent chaudes.',
  tip: 'Peser les ingrédients et respecter les temps de repos permet de reproduire la texture attendue; goûter les condiments salés avant toute correction finale.',
  palette: ['#1769AA', '#E6C45C'],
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
  if (/farine de blé|semoule de blé|pain|pita|chapelure|pâte feuilletée|pâte filo|kadaïf|biscuit|boulgour|flocons d’avoine|malt/iu.test(text)) allergens.push('Gluten')
  if (/(?<!\p{L})(?:œufs?|oeufs?|blancs? d’œuf|jaunes? d’œuf)(?!\p{L})/iu.test(text)) allergens.push('Œuf')
  if (/lait(?! de (?:coco|soja|riz|avoine|amande))|crème(?! de (?:coco|soja|riz|avoine|amande))|beurre|fromage|feta|labneh|yaourt|mascarpone/iu.test(text)) allergens.push('Lait')
  if (/amande|noisette|noix de pécan|noix de cajou|noix de pin|pignons? de pin|pistache|noix(?! de (?:muscade|coco))/iu.test(text)) allergens.push('Fruits à coque')
  if (/arachide|cacahuète/iu.test(text)) allergens.push('Arachides')
  if (/sésame|tahini/iu.test(text)) allergens.push('Sésame')
  if (/soja|tofu/iu.test(text)) allergens.push('Soja')
  if (/moutarde/iu.test(text)) allergens.push('Moutarde')
  if (/céleri|celeri/iu.test(text)) allergens.push('Céleri')
  if (/poisson|saumon|thon|sardine|anchois/iu.test(text)) allergens.push('Poisson')
  if (/crevette|crabe|homard/iu.test(text)) allergens.push('Crustacés')
  return unique(allergens)
}

function inferDietary(ingredients: readonly Ingredient[]): string[] {
  const text = ingredientText(ingredients)
  if (/poulet|dinde|bœuf|boeuf|veau|agneau|mouton|viande|foie|gélatine|gelatine/iu.test(text)) return ['Omnivore']
  if (/poisson|saumon|thon|sardine|anchois|crevette|crabe|homard/iu.test(text)) return ['Pescétarien']
  if (/(?<!\p{L})(?:œufs?|oeufs?|blancs? d’œuf|jaunes? d’œuf)(?!\p{L})/iu.test(text)
    || /lait(?! de (?:coco|soja|riz|avoine|amande))|crème(?! de (?:coco|soja|riz|avoine|amande))|beurre|fromage|feta|labneh|yaourt|mascarpone|miel/iu.test(text)) {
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

export function createIsraeliCatalog(families: readonly IsraeliFamily[], config: IsraeliCatalogConfig): IsraeliRecipe[] {
  return families.flatMap((family, familyIndex) => family.variants.map((variant, variantIndex) => {
    const number = String(config.start + familyIndex * 10 + variantIndex).padStart(3, '0')
    const usage = config.kind === 'snack'
      ? { french: 'pour le goûter', native: 'לנשנוש', romanized: 'le-nishnush' }
      : { french: 'en dessert', native: 'לקינוח', romanized: 'le-kinuach' }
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

    const recipe: IsraeliRecipe = {
      id: `il-${number}-${config.kind}-${family.key}-${variant.key}`,
      slug: `il-${slugify(title)}`,
      country: 'IL',
      region: family.region,
      style: family.style,
      role: config.role,
      familyKey: `il-${config.kind}-${family.key}`,
      title,
      nativeTitle,
      romanizedTitle,
      description: `${family.title} est préparé ou vendu en Israël dans un paysage culinaire façonné par plusieurs communautés. La version « ${variant.label} » met en valeur ${variant.mainIngredient} tout en conservant la technique et la texture propres à cette famille.`,
      culturalNote: `${family.context} Cette fiche situe explicitement cet héritage et ne présente pas la spécialité comme une invention exclusivement israélienne lorsque son histoire est palestinienne, arabe, levantine ou diasporique.`,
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
        'Vérifier la cuisson à cœur, la tenue et la texture, puis rectifier seulement avec le sel, le sucre, les épices ou le liquide déjà mesurés dans la liste.',
        service,
      ],
      tags: unique(['Israël', config.label, family.region, family.style.toLowerCase(), family.category.toLowerCase(), family.romanizedTitle.toLowerCase(), variant.mainIngredient.toLowerCase()]),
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
      throw new Error(`Fiche israélienne incomplète: ${recipe.id}`)
    }
    return recipe
  }))
}

export const israeliPhotoQueries = (...queries: string[]): readonly string[] => {
  const noise = '-menu -logo -package -packaging -illustration -drawing -raw -uncooked'
  return queries.map((query) => `${query} ${noise}`)
}
