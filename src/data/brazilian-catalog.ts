import type { Ingredient, MealType, Recipe } from '../types'

export type BrazilianRecipe = Omit<Recipe, 'country'> & { country: 'BR' }
export type BrazilianIngredientInput = readonly [item: string, quantity: number, unit?: string, note?: string]

export interface BrazilianVariant {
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

export interface BrazilianFamily {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  region: string
  style: string
  category: string
  context: string
  baseIngredients: Ingredient[]
  variants: readonly BrazilianVariant[]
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

export interface BrazilianFamilyInput extends Omit<BrazilianFamily,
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

export interface BrazilianCatalogConfig {
  start: number
  kind: 'snack' | 'dessert'
  mealType: Extract<MealType, 'snack' | 'dessert'>
  role: Extract<Recipe['role'], 'Goûter' | 'Dessert'>
  label: string
  emoji: string
}

export const brazilianIngredient = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
})

export const brazilianIngredients = (...values: BrazilianIngredientInput[]): Ingredient[] =>
  values.map(([item, quantity, unit, note]) => brazilianIngredient(item, quantity, unit, note))

export const brazilianVariant = (
  key: string,
  label: string,
  nativeLabel: string,
  romanizedLabel: string,
  mainIngredient: string,
  ingredients: readonly BrazilianIngredientInput[],
  instruction: string,
  calories = 0,
  protein = 0,
  replaces: readonly string[] = [],
  instructionStage: BrazilianVariant['instructionStage'] = 'before-technique',
  waitTime = 0,
): BrazilianVariant => ({
  key,
  label,
  nativeLabel,
  romanizedLabel,
  mainIngredient,
  ingredients: brazilianIngredients(...ingredients),
  instruction,
  calories,
  protein,
  replaces,
  instructionStage,
  waitTime,
})

export const brazilianFamily = (value: BrazilianFamilyInput): BrazilianFamily => ({
  prepTime: 28,
  cookTime: 30,
  waitTime: 0,
  difficulty: 'Intermédiaire',
  budget: 'Petit',
  season: 'Toute l’année',
  servings: 6,
  calories: 290,
  protein: 6,
  batchable: true,
  bentoSafe: true,
  leftoverFriendly: true,
  storage: 'Refroidir rapidement puis conserver au réfrigérateur dans une boîte hermétique pendant deux jours au maximum; réchauffer une seule fois si la recette se sert chaude.',
  tip: 'Peser les ingrédients avant la cuisson et respecter les températures indiquées permet de retrouver la texture brésilienne attendue sans dessécher la préparation.',
  palette: ['#248A4B', '#E2A72E'],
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
  if (/farine de blé|pain|chapelure|biscuit|pâte feuilletée|semoule de blé|sauce de soja|shoyu/iu.test(text)) allergens.push('Gluten')
  if (/(?<!\p{L})(?:œufs?|oeufs?)(?!\p{L})/iu.test(text)) allergens.push('Œuf')
  if (/lait(?! de (?:coco|soja|riz|avoine|amande))|lait concentré|crème(?! de (?:coco|soja|riz|avoine|amande))|beurre|fromage|queijo|parmesan|mozzarella|requeijão|catupiry|doce de leite/iu.test(text)) allergens.push('Lait')
  if (/amande|noix de cajou|noix du Brésil|noisette|pistache|noix(?! de (?:coco|muscade))/iu.test(text)) allergens.push('Fruits à coque')
  if (/arachide|cacahuète/iu.test(text)) allergens.push('Arachides')
  if (/sésame/iu.test(text)) allergens.push('Sésame')
  if (/soja|tofu/iu.test(text)) allergens.push('Soja')
  if (/moutarde/iu.test(text)) allergens.push('Moutarde')
  if (/céleri|celeri/iu.test(text)) allergens.push('Céleri')
  if (/morue|bacalhau|poisson|saumon|thon|sardine|anchois|maquereau|tilapia|tilápia/iu.test(text)) allergens.push('Poisson')
  if (/crevette|crabe|homard|langouste/iu.test(text)) allergens.push('Crustacés')
  if (ingredients.some(({ item }) => /^(?:moules|palourdes?|huîtres?|calmars?|poulpes?|coquilles? Saint-Jacques)\b/iu.test(item))) allergens.push('Mollusques')
  return unique(allergens)
}

function inferDietary(ingredients: readonly Ingredient[]): string[] {
  const text = ingredientText(ingredients)
  if (/poulet|poule|coq|canard|dinde|bœuf|boeuf|veau|porc|agneau|mouton|chèvre|chevre|viande|jambon|linguiça|linguica|saucisse|lard|bacon|charque|carne-seca|gélatine|gelatine|saindoux/iu.test(text)) return ['Omnivore']
  if (/morue|bacalhau|poisson|saumon|thon|sardine|anchois|maquereau|tilapia|tilápia|crevette|crabe|homard|langouste/iu.test(text)
    || ingredients.some(({ item }) => /^(?:moules|palourdes?|huîtres?|calmars?|poulpes?|coquilles? Saint-Jacques)\b/iu.test(item))) return ['Pescétarien']
  if (/(?<!\p{L})(?:œufs?|oeufs?)(?!\p{L})/iu.test(text)
    || /lait(?! de (?:coco|soja|riz|avoine|amande))|lait concentré|crème(?! de (?:coco|soja|riz|avoine|amande))|beurre|fromage|queijo|parmesan|mozzarella|requeijão|catupiry|doce de leite|miel/iu.test(text)) {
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

export function createBrazilianCatalog(families: readonly BrazilianFamily[], config: BrazilianCatalogConfig): BrazilianRecipe[] {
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

    const recipe: BrazilianRecipe = {
      id: `br-${number}-${config.kind}-${family.key}-${variant.key}`,
      slug: `br-${slugify(title)}`,
      country: 'BR',
      region: family.region,
      style: family.style,
      role: config.role,
      familyKey: `br-${config.kind}-${family.key}`,
      title,
      nativeTitle,
      romanizedTitle,
      description: `${family.title} appartient à une tradition culinaire brésilienne clairement située. Cette déclinaison, intitulée « ${variant.label} », emploie ${variant.mainIngredient} en conservant le geste, la texture et l’équilibre propres à la famille.`,
      culturalNote: `${family.context} Les usages et les proportions changent selon les villes et les foyers; cette fiche propose une interprétation domestique complète, fidèle et reproductible.`,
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
        'Peser tous les ingrédients, laver les produits frais et préparer le matériel avant de commencer afin que les cuissons et les façonnages restent réguliers.',
        preparation,
        ...stagedInstructions,
        'Contrôler la cuisson à cœur et la texture, puis rectifier uniquement avec le sel, le sucre, les épices ou le liquide déjà prévus dans la liste.',
        service,
      ],
      tags: unique(['Brésil', config.label, family.region, family.style.toLowerCase(), family.category.toLowerCase(), family.romanizedTitle.toLowerCase(), variant.mainIngredient.toLowerCase()]),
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

    if (recipe.ingredients.length < 6 || recipe.steps.length < 5 || recipe.description.length <= 80
      || recipe.culturalNote.length <= 80 || recipe.totalTime < recipe.prepTime + recipe.cookTime) {
      throw new Error(`Fiche brésilienne incomplète: ${recipe.id}`)
    }
    return recipe
  }))
}

export const brazilianPhotoQueries = (...queries: string[]): readonly string[] => {
  const noise = '-menu -logo -package -packaging -illustration -drawing -raw -uncooked'
  return queries.map((query) => `${query} ${noise}`)
}
