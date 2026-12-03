import type { Ingredient, MealType, Recipe } from '../types'

export type ItalianRecipe = Omit<Recipe, 'country'> & { country: 'IT' }
export type ItalianDiet = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
export type ItalianIngredientInput = readonly [item: string, quantity: number, unit?: string, note?: string]
export type ItalianVariantInput = readonly [
  key: string,
  label: string,
  italianLabel: string,
  item: string,
  quantity?: number,
  unit?: string,
  note?: string,
  excludedItems?: readonly string[],
  additionalIngredients?: readonly ItalianIngredientInput[],
  instruction?: string,
  serviceInstruction?: string,
  techniqueOverride?: string,
]

export interface ItalianVariant {
  key: string
  label: string
  italianLabel: string
  ingredient: Ingredient
  excludedItems: readonly string[]
  additionalIngredients: Ingredient[]
  instruction?: string
  serviceInstruction?: string
  techniqueOverride?: string
}

export interface ItalianFamily {
  key: string
  title: string
  nativeTitle: string
  region: string
  style: string
  category: string
  context: string
  baseIngredients: Ingredient[]
  variants: readonly ItalianVariant[]
  technique: string
  service: string
  prepTime: number
  cookTime: number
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

export interface ItalianFamilyInput extends Omit<ItalianFamily,
  | 'prepTime'
  | 'cookTime'
  | 'difficulty'
  | 'budget'
  | 'season'
  | 'servings'
  | 'calories'
  | 'protein'
  | 'batchable'
  | 'bentoSafe'
  | 'leftoverFriendly'
  | 'storage'
  | 'tip'
  | 'palette'
> {
  prepTime?: number
  cookTime?: number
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

export interface ItalianCatalogConfig {
  start: number
  kind: 'dinner' | 'snack' | 'dessert'
  mealType: Extract<MealType, 'dinner' | 'snack' | 'dessert'>
  role: Extract<Recipe['role'], 'Repas complet' | 'Goûter' | 'Dessert'>
  label: string
  emoji: string
}

export const italianIngredient = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
})

export const italianIngredients = (...values: ItalianIngredientInput[]): Ingredient[] =>
  values.map(([item, quantity, unit, note]) => italianIngredient(item, quantity, unit, note))

export const italianVariants = (...values: ItalianVariantInput[]): readonly ItalianVariant[] => values.map(([
  key, label, italianLabel, item, quantity = 240, unit = 'g', note, excludedItems = [], additionalIngredients = [], instruction, serviceInstruction, techniqueOverride,
]) => ({
  key,
  label,
  italianLabel,
  ingredient: italianIngredient(item, quantity, unit, note),
  excludedItems,
  additionalIngredients: italianIngredients(...additionalIngredients),
  ...(instruction ? { instruction } : {}),
  ...(serviceInstruction ? { serviceInstruction } : {}),
  ...(techniqueOverride ? { techniqueOverride } : {}),
}))

export const italianFamily = (value: ItalianFamilyInput): ItalianFamily => ({
  prepTime: 25,
  cookTime: 35,
  difficulty: 'Facile',
  budget: 'Moyen',
  season: 'Toute l’année',
  servings: 4,
  calories: 430,
  protein: 16,
  batchable: true,
  bentoSafe: false,
  leftoverFriendly: true,
  storage: 'Conserver deux jours au réfrigérateur dans une boîte hermétique et réchauffer doucement une seule fois.',
  tip: 'Préparez et pesez tous les ingrédients avant la cuisson afin de respecter le geste régional et la texture attendue.',
  palette: ['#18864B', '#CE2B37'],
  ...value,
})

const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const mergeIngredients = (values: readonly Ingredient[]): Ingredient[] => {
  const merged: Ingredient[] = []
  values.forEach((value) => {
    const existing = merged.find((candidate) => candidate.item.toLocaleLowerCase('fr') === value.item.toLocaleLowerCase('fr')
      && candidate.unit === value.unit && candidate.note === value.note)
    if (existing && existing.quantity !== null && value.quantity !== null) existing.quantity += value.quantity
    else merged.push({ ...value })
  })
  return merged
}

const eggPattern = /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?=$|[^\p{L}])|jaunes? d[’']œuf|blancs? d[’']œuf/iu
const dairyPattern = /(?<!\p{L})(?:lait|beurre|crème|fromages?|parmesan|parmigiano|pecorino|ricotta|mozzarella|mascarpone|montasio|provolone|caciocavallo|gorgonzola|fontina|crescenza|stracchino|squacquerone|prescinsêua|béchamel)(?!\p{L})/iu
const meatPattern = /(?<!\p{L})(?:bœuf|boeuf|veau|porc|agneau|mouton|castrato|sanglier|poulet|dinde|canard|lapin|viande|jambon|prosciutto|pancetta|guanciale|lardo|mortadelle|mortadella|saucisse|salsiccia|speck|foie|abats?|saindoux|porchetta|roast-beef|ragù|gélatine)(?!\p{L})/iu
const fishPattern = /(?<!\p{L})(?:poissons?|thon|anchois|sardines?|saumon|morue|stockfish|cabillaud|lotte|bar|dorade|maquereau|espadon|rascasse|émissole|palourdes?|coques?|moules?|crevettes?|langoustines?|calamars?|seiches?|poulpe|fruits de mer|bottarga|bianchetti)(?!\p{L})/iu

const inferDiet = (ingredients: readonly Ingredient[]): ItalianDiet => {
  const text = ingredients.map(({ item }) => item).join(' ')
  if (meatPattern.test(text)) return 'omnivore'
  if (fishPattern.test(text)) return 'pescetarian'
  if (eggPattern.test(text) || dairyPattern.test(text) || /miel/iu.test(text)) return 'vegetarian'
  return 'vegan'
}

const dietaryLabels = (diet: ItalianDiet): string[] => {
  if (diet === 'vegan') return ['Végétalien', 'Végétarien', 'Pescétarien']
  if (diet === 'vegetarian') return ['Végétarien', 'Pescétarien']
  if (diet === 'pescetarian') return ['Pescétarien']
  return ['Omnivore']
}

const inferAllergens = (ingredients: readonly Ingredient[]): string[] => {
  const text = ingredients.map(({ item }) => item).join(' ')
  const allergens: string[] = []
  if (/(?<!\p{L})(?:farine de blé|pâtes? de blé|spaghetti|lasagnes?|orecchiette|trofie|malloreddus|pain|chapelure|savoiardi|semoule|orge|épeautre)(?!\p{L})/iu.test(text)) allergens.push('Gluten')
  if (eggPattern.test(text)) allergens.push('Œuf')
  if (dairyPattern.test(text)) allergens.push('Lait')
  if (/(?<!\p{L})(?:poissons?|thon|anchois|sardines?|saumon|morue|stockfish|cabillaud|lotte|bar|dorade|maquereau|espadon|rascasse|émissole|bottarga|bianchetti)(?!\p{L})/iu.test(text)) allergens.push('Poisson')
  if (/(?<!\p{L})(?:crevettes?|langoustines?|crabes?|homards?)(?!\p{L})/iu.test(text)) allergens.push('Crustacés')
  if (/(?<!\p{L})(?:palourdes?|coques?|moules?|calamars?|seiches?|poulpe|fruits de mer)(?!\p{L})/iu.test(text)) allergens.push('Mollusques')
  // Pignons et châtaignes ne font pas partie des fruits à coque soumis à la
  // déclaration obligatoire européenne; leurs noms restent dans la recette.
  if (/(?<!\p{L})(?:amandes?|noisettes?|noix(?! de muscade)|pistaches?)(?!\p{L})/iu.test(text)) allergens.push('Fruits à coque')
  if (/céleri/iu.test(text)) allergens.push('Céleri')
  if (/moutarde/iu.test(text)) allergens.push('Moutarde')
  if (/soja/iu.test(text)) allergens.push('Soja')
  if (/sésame/iu.test(text)) allergens.push('Sésame')
  if (/arachide|cacahuète/iu.test(text)) allergens.push('Arachides')
  return allergens
}

const slugify = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/œ/g, 'oe')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

const safetyPreparationForVariant = (spec: ItalianFamily, variant: ItalianVariant): string | undefined => {
  if (variant.instruction) return undefined
  const ingredients = [variant.ingredient, ...variant.additionalIngredients]
    .map(({ item }) => item.toLocaleLowerCase('fr'))
    .join(' ')

  if (spec.key === 'canederli' && ingredients.includes('foie de veau')) {
    return 'Parer et hacher finement le foie de veau, le saisir seul jusqu’à cuisson complète, le refroidir puis le réserver pour la pâte de pain.'
  }
  if (spec.key === 'frico' && ingredients.includes('saucisse')) {
    return 'Retirer le boyau, émietter la saucisse frioulane et la cuire complètement à la poêle; bien l’égoutter puis la réserver pour le montage de la galette.'
  }
  if (spec.key === 'caponata' && ingredients.includes('espadon')) {
    return 'Tailler l’espadon, le saisir séparément jusqu’à ce que sa chair soit opaque à cœur, puis le réserver au chaud sans le réunir encore aux légumes.'
  }
  if (spec.key === 'pizza-al-taglio' && ingredients.includes('guanciale')) {
    return 'Faire rissoler le guanciale jusqu’à ce que sa graisse soit fondue et ses bords dorés, puis l’égoutter et le réserver pour la garniture.'
  }
  if (spec.key === 'arancini' && ingredients.includes('espadon')) {
    return 'Cuire complètement l’espadon à la poêle jusqu’à ce que sa chair soit opaque à cœur, puis le refroidir avant de l’enfermer dans le riz et de paner les arancini.'
  }
  if (spec.key === 'arancini' && ingredients.includes('saucisse')) {
    return 'Retirer le boyau, émietter la saucisse et la cuire complètement à la poêle, sans chair rosée, puis la refroidir avant de l’enfermer dans le riz et de paner les arancini.'
  }
  if (spec.key === 'suppli' && ingredients.includes('guanciale')) {
    return 'Faire rissoler le guanciale jusqu’à ce qu’il soit croustillant, l’égoutter puis le réserver pour l’assemblage des supplì.'
  }
  if (spec.key === 'suppli' && ingredients.includes('abats de poulet')) {
    return 'Parer et hacher les abats de poulet, les faire revenir jusqu’à cuisson complète puis les refroidir avant l’assemblage des supplì.'
  }
  if (spec.key === 'panzerotti' && ingredients.includes('bœuf haché')) {
    return 'Faire revenir le bœuf haché jusqu’à cuisson complète, puis laisser refroidir et égoutter soigneusement cette farce avant le façonnage.'
  }
  if (spec.key === 'panzerotti' && variant.key === 'cipolla-olive') {
    return 'Émincer les oignons, les faire fondre jusqu’à tendreté, ajouter les olives puis laisser évaporer toute humidité et refroidir complètement la farce.'
  }
  if (spec.key === 'panzerotti' && variant.key === 'cime-rapa') {
    return 'Blanchir les pousses de navet, les presser très soigneusement puis les faire revenir brièvement; les hacher et laisser refroidir cette farce peu humide.'
  }
  if (spec.key === 'panzerotti' && variant.key === 'funghi') {
    return 'Émincer les champignons et les saisir à feu vif jusqu’à évaporation complète de leur eau; les assaisonner puis les laisser refroidir.'
  }
  if (spec.key === 'panzerotti' && variant.key === 'melanzane') {
    return 'Tailler les aubergines en petits dés, les rôtir ou les poêler jusqu’à cuisson complète et surface dorée, puis les laisser refroidir sur une grille.'
  }
  if (spec.key === 'panzerotti' && variant.key === 'spinaci') {
    return 'Faire tomber les épinards, les refroidir puis les presser fortement; les hacher, les mélanger à la ricotta et réserver cette farce froide et peu humide.'
  }
  if (spec.key === 'panzerotti' && variant.key === 'patate') {
    return 'Cuire les pommes de terre jusqu’à tendreté, les égoutter et les écraser à sec avec le provolone; laisser refroidir complètement la farce avant le façonnage.'
  }
  if (spec.key === 'tramezzini' && ingredients.includes('crevettes')) {
    return 'Pocher ou saisir les crevettes jusqu’à ce qu’elles soient opaques, les refroidir rapidement au réfrigérateur puis les mélanger à la sauce rose.'
  }
  if (spec.key === 'farinata' && ingredients.includes('saucisse')) {
    return 'Émietter et cuire complètement la saucisse, sans chair rosée, puis l’égoutter et la réserver pour l’incorporer à la pâte.'
  }
  if (spec.key === 'farinata' && ingredients.includes('bianchetti')) {
    return 'Rincer soigneusement les bianchetti, les sécher puis les réserver au froid jusqu’à leur incorporation à la pâte.'
  }
  if (spec.key === 'olive-ascolane' && /(?:bœuf|porc|poulet|veau|saucisse)/u.test(ingredients)) {
    return 'Cuire complètement les viandes de la farce à la poêle, sans partie crue, puis les laisser refroidir et les hacher finement; réserver cette préparation pour composer la farce.'
  }
  if (spec.key === 'olive-ascolane' && /poisson/u.test(ingredients)) {
    return 'Cuire le poisson de la farce jusqu’à ce que sa chair soit opaque, retirer soigneusement les arêtes puis le laisser refroidir et le hacher finement; réserver cette préparation pour composer la farce.'
  }
  if (spec.key === 'olive-ascolane' && ingredients.includes('champignons')) {
    return 'Hacher finement les champignons, les saisir à feu vif jusqu’à évaporation complète de leur eau, puis les refroidir avant de composer la farce.'
  }
  if (ingredients.includes('saucisse')) {
    return 'Retirer le boyau, émietter la saucisse et la cuire complètement à la poêle, sans chair rosée, avant de l’incorporer à la préparation.'
  }
  if (ingredients.includes('pancetta') || ingredients.includes('guanciale')) {
    return 'Tailler la charcuterie et la faire rissoler jusqu’à ce que sa graisse soit fondue et ses bords dorés avant de l’incorporer.'
  }
  if (/(?:espadon|poisson blanc|morue dessalée)/u.test(ingredients)) {
    return 'Cuire le poisson jusqu’à ce que sa chair soit opaque et se détache facilement, retirer les arêtes puis l’incorporer sans le dessécher.'
  }
  return undefined
}

const safetyTechniqueForVariant = (spec: ItalianFamily, variant: ItalianVariant): string | undefined => {
  const ingredient = variant.ingredient.item.toLocaleLowerCase('fr')

  if (spec.key === 'cotoletta-milanese' && ingredient.includes('blancs de poulet')) {
    return 'Aplatir les blancs de poulet à épaisseur régulière, les fariner puis les passer dans l’œuf et la chapelure; cuire au beurre clarifié jusqu’à une croûte dorée et une chair opaque à cœur, sans aucune zone rosée, puis laisser reposer deux minutes.'
  }
  return undefined
}

const integratedTechniqueForVariant = (spec: ItalianFamily, variant: ItalianVariant): string | undefined => {
  const item = variant.ingredient.item
  const ingredients = [variant.ingredient, ...variant.additionalIngredients]
    .map((ingredient) => ingredient.item)
    .join(', ')
  const lowerItem = item.toLocaleLowerCase('fr')

  if (spec.key === 'ossobuco') {
    const braiseAddition = ['pomodoro', 'piselli', 'porcini', 'carciofi'].includes(variant.key)
      ? `, ajouter ${ingredients} au moment adapté`
      : ''
    const wine = variant.key === 'vino-bianco' ? 'tout le vin blanc lombard' : 'le vin blanc sec'
    const finish = variant.key === 'limone'
      ? ' Hors du feu, ajouter le jus et le zeste des citrons avec tout le persil.'
      : variant.key === 'salvia'
        ? ' Faire mousser le beurre avec la sauge et verser cette finition sur les rouelles juste avant le dressage.'
        : ''
    return `Faire suer les oignons, les carottes et le céleri dans l’huile; fariner légèrement les rouelles, les colorer sans brûler la farine, déglacer avec ${wine}${braiseAddition}, puis verser le bouillon de veau et braiser à couvert jusqu’à une viande tendre qui reste attachée à l’os.${finish}`
  }
  if (spec.key === 'saltimbocca') {
    const meat = variant.key === 'pollo'
      ? 'les escalopes de poulet'
      : variant.key === 'tacchino'
        ? 'les escalopes de dinde'
        : 'les escalopes de veau'
    const prosciutto = variant.key === 'romana' ? 'tout le prosciutto di Parma' : 'le prosciutto crudo'
    const wine = variant.key === 'marsala' ? 'tout le Marsala sec' : 'le vin blanc sec'
    const doneness = variant.key === 'pollo' || variant.key === 'tacchino'
      ? ' jusqu’à une chair opaque à cœur, sans aucune zone rosée'
      : ' en gardant la viande juteuse'
    const side = ['carciofi', 'radicchio', 'funghi'].includes(variant.key)
      ? `; cuire ${ingredients} séparément dans une petite partie du beurre et le réserver pour le dressage`
      : ''
    const topping = variant.key === 'mozzarella'
      ? `, ajouter ${ingredients} sur la viande et couvrir juste le temps de le faire fondre`
      : variant.key === 'rosmarino'
        ? `, ajouter ${ingredients} au jus`
        : ''
    const lemon = variant.key === 'limone' ? ', puis ajouter le jus de tout le citron hors du feu' : ''
    return `Aplatir ${meat} sans les déchirer, fixer ${prosciutto} et la sauge, fariner légèrement, poivrer puis saisir au beurre${doneness}; déglacer avec ${wine}${topping}${lemon} pour former une sauce courte${side}.`
  }
  if (spec.key === 'canederli') {
    const preparedVariant = variant.key === 'fegato' ? 'le foie déjà complètement cuit et refroidi' : ingredients
    const addition = variant.key === 'brodo' ? '' : ` et ${preparedVariant}`
    return `Faire fondre les oignons dans le beurre; imbiber le pain rassis avec le lait, ajouter les œufs, la farine, le persil, les oignons fondus${addition}, puis mélanger sans réduire le pain en purée. Façonner des boulettes fermes avec les mains humides et les pocher à frémissement dans le bouillon sans les casser.`
  }
  if (spec.key === 'bollito-misto') {
    const base = 'Porter les 3,2 l d’eau à frémissement avec le céleri, les carottes, les oignons et les 14 g de sel; plonger le bœuf, le veau et la poule à des moments adaptés à leur taille, écumer puis maintenir une cuisson douce jusqu’à ce que chaque viande soit tendre et complètement cuite.'
    if (['cotechino', 'lingua', 'cappone', 'testina'].includes(variant.key)) {
      return `${base} Cuire aussi ${ingredients} à frémissement pendant la durée propre à ce morceau, dans une casserole séparée avec une partie du bouillon si ses graisses ou sa texture l’exigent, puis le maintenir humide et chaud jusqu’à la découpe.`
    }
    if (variant.key === 'verdure') {
      return `${base} Ajouter aussi les légumes de la variante au bouillon selon leur temps de cuisson afin qu’ils soient tendres mais encore entiers au moment de les égoutter.`
    }
    return base
  }
  if (spec.key === 'cacciucco') {
    const seafood = variant.key === 'piccante' || variant.key === 'vino-rosso' || variant.key === 'pane-agliato'
      ? 'les éléments marins les plus fermes'
      : `${ingredients} et les éléments marins les plus fermes`
    const pepper = variant.key === 'piccante' ? 'tout le piment rouge' : 'le piment rouge'
    const wine = variant.key === 'vino-rosso' ? 'tout le vin rouge toscan' : 'le vin rouge sec'
    if (variant.key === 'cozze') {
      return `Réserver une gousse d’ail, un peu d’huile et de persil pour la finition; nettoyer les moules, les faire ouvrir à couvert, jeter toutes celles restées fermées puis filtrer leur jus. Faire revenir le reste de l’ail et ${pepper} dans l’huile, déglacer avec ${wine}, ajouter les tomates et le jus filtré puis laisser réduire; cuire les poissons de roche du plus ferme au plus fragile et remettre les moules seulement à la fin.`
    }
    return `Réserver une gousse d’ail, un peu d’huile et de persil pour la finition; faire revenir le reste de l’ail et ${pepper} dans le reste de l’huile, déglacer avec ${wine}, ajouter les tomates puis laisser réduire. Cuire d’abord ${seafood}, ajouter les poissons fragiles à la fin et mijoter jusqu’à des chairs opaques sans les briser.`
  }
  if (spec.key === 'caponata') {
    const separateProtein = variant.key === 'pesce-spada' || variant.key === 'tonno'
    const olives = variant.key === 'palermitana' ? 'toutes les olives vertes' : 'les olives vertes'
    const addition = separateProtein
      ? ''
      : variant.key === 'palermitana'
        ? ''
        : `, ${ingredients}`
    return `Dorer les aubergines séparément dans une partie de l’huile; faire fondre les oignons et le céleri dans le reste, ajouter les tomates, ${olives}, les câpres${addition} puis mijoter jusqu’à tendreté. Dissoudre le sucre dans le vinaigre, verser cet aigre-doux, réunir les aubergines et cuire brièvement pour préserver les morceaux.`
  }
  if (spec.key === 'vitello-tonnato') {
    const wine = variant.key === 'vino-bianco' ? 'tout le vin blanc piémontais' : 'le vin blanc sec'
    return `Pocher ou rôtir doucement le veau avec ${wine}, puis le refroidir complètement; mixer tout le thon égoutté, tous les anchois, les œufs durs écalés, toutes les câpres, tout le jus de citron, l’huile d’olive et un peu de jus de cuisson en sauce lisse, trancher la viande très finement et la napper sans la réchauffer.`
  }
  if (spec.key === 'pollo-cacciatora') {
    const wine = variant.key === 'toscano'
      ? 'tout le vin rouge toscan'
      : variant.key === 'romano'
        ? 'tout le vin blanc sec'
        : 'le vin rouge'
    const aromatics = variant.key === 'rosmarino' ? 'l’ail et tout le romarin' : 'l’ail et le romarin'
    const addition = ['toscano', 'romano', 'rosmarino'].includes(variant.key) ? '' : `, ajouter ${ingredients}`
    return `Saler le poulet, le colorer dans l’huile par petites quantités, le réserver, puis faire fondre les oignons avec ${aromatics}; déglacer avec ${wine}, remettre le poulet, ajouter les tomates${addition} et braiser à feu doux jusqu’à une chair complètement cuite et tendre et une sauce courte.`
  }
  if (spec.key === 'abbacchio-romano') {
    const wine = variant.key === 'vino-bianco' ? 'tout le vin blanc du Latium' : 'le vin blanc sec'
    const addition = ['carciofi', 'piselli', 'cipolle', 'pomodoro'].includes(variant.key)
      ? `, ajouter ${ingredients}`
      : ''
    const finish = variant.key === 'limone'
      ? ' Hors du feu, ajouter le jus et le zeste de tout le citron.'
      : variant.key === 'menta'
        ? ' Hors du feu, ajouter toute la mentuccia finement ciselée.'
        : ''
    return `Saisir l’agneau dans l’huile avec l’ail et le romarin, saler et poivrer, puis déglacer avec ${wine}${addition}; poursuivre doucement jusqu’à une viande cuite et juteuse et laisser le jus réduire.${finish}`
  }
  if (spec.key === 'sarde-beccafico') {
    const variantAddition = variant.key === 'arancia'
      ? 'le zeste finement râpé des oranges'
      : variant.key === 'agrodolci' || variant.key === 'alloro'
        ? ''
        : ingredients
    const acid = variant.key === 'arancia'
      ? 'le jus filtré des oranges et des citrons'
      : variant.key === 'agrodolci'
        ? 'le vinaigre de vin blanc et le jus des citrons'
        : 'le jus des citrons'
    const arrangement = variant.key === 'alloro' ? ' Ranger les rouleaux avec toutes les feuilles de laurier.' : ''
    return `Ouvrir les sardines en portefeuille; mélanger la chapelure, les raisins, les pignons, le persil, une partie de l’huile${variantAddition ? ` et ${variantAddition}` : ''} en farce compacte, puis rouler les poissons autour.${arrangement} Dissoudre le sucre dans ${acid}, en arroser les rouleaux avec le reste de l’huile et cuire au four jusqu’à une surface dorée et une chair opaque qui se détache facilement.`
  }
  if (spec.key === 'involtini-pesce-spada') {
    const filling = variant.key === 'arancia'
      ? 'le zeste finement râpé des oranges'
      : ingredients
    const orangeFinish = variant.key === 'arancia' ? ' Arroser les roulades avec le jus filtré des oranges après cuisson.' : ''
    return `Aplatir les tranches d’espadon sans les déchirer; mélanger la chapelure, le pecorino, le persil, les câpres, une partie de l’huile et ${filling}, déposer peu de cette farce, rouler serré puis fixer sur brochette. Huiler avec le reste et griller ou rôtir en retournant jusqu’à ce que l’espadon soit opaque à cœur sans être desséché.${orangeFinish}`
  }
  if (spec.key === 'porchetta-ariccia') {
    const seasoning = variant.key === 'ariccia'
      ? 'l’ail et tout le romarin'
      : ['norcia', 'umbra', 'piccante', 'salvia'].includes(variant.key)
        ? `l’ail, le romarin, les graines de fenouil et ${ingredients}`
        : 'l’ail, le romarin et les graines de fenouil'
    const stuffing = ['castagne', 'mele'].includes(variant.key) ? ` avec ${ingredients}` : ''
    const side = ['patate', 'carciofi'].includes(variant.key)
      ? `; cuire ${ingredients} séparément dans le jus du rôti jusqu’à tendreté puis le réserver pour le dressage`
      : ''
    return `Étaler la poitrine et la longe, répartir ${seasoning}, le sel et le poivre${stuffing}, rouler très serré puis ficeler régulièrement; arroser avec le vin blanc et l’huile, rôtir longuement puis terminer à chaleur vive pour souffler la couenne${side}.`
  }

  if (spec.key === 'frico') {
    if (variant.key === 'polenta') {
      return 'Cuire les pommes de terre avec les oignons dans l’huile jusqu’à tendreté, saler modérément, poivrer, incorporer le Montasio puis former et dorer la galette une seule fois sur ses deux faces jusqu’à une croûte nette et un cœur fondant.'
    }
    const preparedItem = variant.key === 'salsiccia' ? 'la saucisse déjà cuite et égouttée' : ingredients
    if (variant.key === 'porri' || variant.key === 'funghi') {
      return `Faire suer ${ingredients} séparément dans une partie de l’huile jusqu’à tendreté et évaporation de l’humidité; cuire les pommes de terre avec les oignons dans le reste de l’huile, saler modérément, poivrer, incorporer le Montasio et la garniture précuite puis former et dorer la galette sur ses deux faces.`
    }
    return `Cuire les pommes de terre avec les oignons dans l’huile jusqu’à tendreté, saler modérément, poivrer, incorporer le Montasio et ${preparedItem}, puis former et dorer la galette une seule fois sur ses deux faces jusqu’à une croûte nette et un cœur fondant.`
  }
  if (spec.key === 'spaghetti-vongole') {
    const shellfish = variant.key === 'bianco' || variant.key === 'lupini'
      ? item
      : variant.key === 'cozze' || variant.key === 'fasolari'
        ? `les palourdes et ${item}`
        : 'les palourdes'
    const preparation = variant.key === 'rosso'
      ? 'faire tomber les tomates cerises avec l’ail et le piment dans une partie de l’huile'
      : variant.key === 'zucchine'
        ? 'saisir les courgettes dans une partie de l’huile, les réserver, puis faire revenir l’ail et le piment'
        : variant.key === 'peperoncino'
          ? 'faire doucement revenir l’ail et tout le piment calabrais dans une partie de l’huile'
        : 'faire doucement revenir l’ail et le piment dans une partie de l’huile'
    const finishing = variant.key === 'limone'
      ? 'ajouter le jus et le zeste de tout le citron de Sorrente avec le persil hors du feu'
      : variant.key === 'prezzemolo'
        ? 'ajouter tout le persil haché hors du feu'
        : variant.key === 'zucchine'
          ? 'remettre les courgettes et ajouter le persil hors du feu'
          : 'ajouter le persil hors du feu'
    return `Faire dégorger ${shellfish}; saler modérément l’eau de cuisson des spaghetti, puis ${preparation}, mouiller au vin blanc et ouvrir les coquillages à couvert. Jeter ceux qui restent fermés, filtrer leur jus, y terminer les spaghetti avec le reste de l’huile, ${finishing}, puis remettre les coquillages dans l’émulsion juste avant de dresser.`
  }
  if (spec.key === 'malloreddus') {
    if (variant.key === 'campidanese') {
      return 'Saler l’eau de cuisson des malloreddus; faire revenir l’oignon dans l’huile, ajouter la saucisse sarde déjà émiettée et complètement cuite, puis les tomates, le safran et le basilic; réduire la sauce, y terminer les malloreddus al dente et incorporer tout le pecorino sardo hors du feu avec un peu d’eau de cuisson.'
    }
    if (variant.key === 'agnello') {
      return 'Saler l’eau de cuisson des malloreddus; saisir les dés d’agneau dans une partie de l’huile et les réserver; faire revenir l’oignon dans le reste, remettre l’agneau, ajouter les tomates puis mijoter jusqu’à une viande complètement cuite et tendre. Parfumer au safran et au basilic, y terminer les malloreddus al dente et incorporer tout le pecorino sardo hors du feu.'
    }
    if (variant.key === 'pecorino') {
      return 'Saler l’eau de cuisson des malloreddus; faire fondre l’oignon dans l’huile, ajouter les tomates et le safran puis réduire la sauce; cuire les malloreddus al dente, les lier avec un peu d’eau de cuisson et incorporer hors du feu les 300 g de pecorino sardo ainsi que le basilic.'
    }
    if (variant.key === 'zafferano') {
      return 'Saler l’eau de cuisson des malloreddus; faire fondre l’oignon dans l’huile, ajouter les tomates et tout le safran sarde puis réduire la sauce; cuire les malloreddus al dente, les lier à la sauce avec un peu d’eau de cuisson et incorporer le pecorino sardo et le basilic hors du feu.'
    }
    return `Saler l’eau de cuisson des malloreddus; faire fondre l’oignon dans l’huile, cuire ${ingredients} au point adapté puis ajouter les tomates et le safran; réduire la sauce, y terminer les malloreddus al dente et incorporer le pecorino sardo et le basilic hors du feu.`
  }
  if (spec.key === 'arrosticini') {
    const meat = variant.key === 'pecora'
      ? 'la viande de brebis'
      : variant.key === 'castrato'
        ? 'la viande de mouton castré'
        : variant.key === 'fegato'
          ? 'le foie de mouton et l’oignon rouge alternés'
          : 'la viande de mouton'
    const seasoning = variant.key === 'piccanti'
      ? 'l’ail, le romarin et tout le piment rouge'
      : variant.key === 'rosmarino'
        ? 'l’ail et tout le romarin'
        : variant.key === 'aglio'
          ? 'tout l’ail et le romarin'
          : variant.key === 'cipolla'
            ? 'l’ail, le romarin et l’oignon rouge finement émincé'
            : 'l’ail et le romarin'
    return `Réserver un tiers de l’huile pour le pain et mélanger le reste avec ${seasoning}, puis poivrer; enrober légèrement ${meat} et laisser parfumer, couper des morceaux réguliers, les serrer sur les brochettes et les griller très près des braises en les tournant souvent${variant.key === 'fegato' ? ' jusqu’à cuisson complète du foie' : ''}.`
  }
  if (spec.key === 'cotoletta-milanese') {
    const meat = variant.key === 'osso'
      ? 'la côte de veau épaisse avec son os'
      : variant.key === 'orecchia-elefante'
        ? 'les escalopes de veau très finement aplaties'
        : 'les côtes de veau avec os'
    const breading = variant.key === 'nocciole'
      ? 'la chapelure mélangée à toutes les noisettes moulues'
      : variant.key === 'parmigiano'
        ? 'la chapelure mélangée à tout le Parmigiano Reggiano'
        : 'la chapelure'
    if (variant.key === 'patate') {
      return 'Prélever une partie du beurre clarifié pour enrober les pommes de terre et les rôtir jusqu’à ce qu’elles soient dorées et fondantes; fariner les côtes de veau, les passer dans l’œuf puis la chapelure et les cuire dans le reste du beurre clarifié jusqu’à une croûte régulière et une viande juteuse.'
    }
    if (variant.key === 'salvia') {
      return `Fariner ${meat}, passer dans l’œuf puis dans ${breading}; faire infuser toute la sauge dans le beurre clarifié, retirer les feuilles lorsqu’elles sont croustillantes puis y cuire la viande jusqu’à une croûte régulière et un cœur juteux.`
    }
    return `Fariner ${meat}, passer dans l’œuf puis dans ${breading}; chauffer ${variant.key === 'burro-chiarificato' ? 'tout le beurre clarifié indiqué' : 'le beurre clarifié'} et y cuire la viande jusqu’à une croûte régulière et un cœur encore juteux.`
  }
  if (spec.key === 'brasato-barolo') {
    if (variant.key === 'polenta' || variant.key === 'pure') {
      return 'Mariner la viande dans le Barolo avec les carottes, le céleri, les oignons et le laurier; l’éponger, la fariner légèrement puis la colorer au beurre. Filtrer la marinade et braiser à couvert jusqu’à tendreté avant de réduire et mixer la sauce.'
    }
    if (variant.key === 'barolo' || variant.key === 'nebbiolo') {
      const wineName = variant.key === 'barolo' ? 'le Barolo' : 'le Nebbiolo'
      return `Mariner la viande dans ${wineName} avec les carottes, le céleri, les oignons et le laurier; l’éponger, la fariner légèrement puis la colorer au beurre. Filtrer la marinade et braiser à couvert jusqu’à tendreté avant de réduire et mixer la sauce.`
    }
    if (['porcini', 'castagne', 'cipolline'].includes(variant.key)) {
      return `Mariner la viande dans le vin avec les légumes et le laurier; l’éponger, la fariner légèrement puis la colorer au beurre. Filtrer la marinade, ajouter ${ingredients} au moment adapté et braiser à couvert jusqu’à tendreté avant de réduire et mixer la sauce.`
    }
    return `Mariner la viande avec le vin, les légumes, le laurier et ${ingredients}; l’éponger, la fariner légèrement puis la colorer au beurre. Filtrer la marinade et braiser à couvert jusqu’à tendreté avant de réduire et mixer la sauce.`
  }

  if (spec.key === 'tigelle') {
    return 'Délayer les 9 g de levure boulangère dans les 260 ml d’eau et les 180 ml de lait entier. Réunir les 680 g de farine et les 12 g de sel, ajouter les liquides puis incorporer progressivement les 80 g de saindoux; pétrir jusqu’à souplesse, laisser lever, découper des disques égaux puis cuire entre deux plaques chaudes en les retournant pour marquer les deux faces. Maintenir les tigelle couvertes quelques instants après cuisson afin que la mie reste chaude et souple pour la garniture.'
  }
  if (spec.key === 'pizza-al-taglio') {
    const pizzaDough = 'Délayer les 7 g de levure boulangère dans les 520 ml d’eau. Réunir les 700 g de farine et les 13 g de sel, ajouter le liquide puis incorporer 50 ml des 70 ml d’huile d’olive; travailler cette pâte très hydratée par rabats et la fermenter longuement. Réserver les 20 ml d’huile restants pour la plaque et utiliser les 70 g de semoule de blé dur pour fleurer le plan de travail et faciliter l’étalage; étaler délicatement la pâte sur la plaque huilée.'
    if (variant.key === 'patate') {
      return `${pizzaDough} Tailler les pommes de terre en lamelles de 2 mm, les blanchir jusqu’à ce qu’elles soient à peine tendres, les égoutter, les sécher et les laisser refroidir avant de les répartir sur la pâte. Cuire à chaleur forte jusqu’à des pommes de terre dorées, une base croustillante et une mie légère.`
    }
    return `${pizzaDough} Répartir ${ingredients} sur la pâte et cuire à chaleur forte jusqu’à une base croustillante et une mie légère.`
  }
  if (spec.key === 'panzerotti') {
    return `Délayer les 8 g de levure boulangère dans les 390 ml d’eau. Réunir les 680 g de farine et les 12 g de sel, ajouter le liquide puis incorporer les 55 ml d’huile d’olive; pétrir jusqu’à obtenir une pâte souple et la laisser fermenter. Abaisser des disques réguliers, déposer au centre la garniture refroidie (${ingredients}), sceller soigneusement puis frire dans l’huile de friture jusqu’à ce que chaque panzerotto soit gonflé et doré.`
  }
  if (spec.key === 'piadina') {
    return `Pétrir brièvement, laisser détendre, abaisser les disques puis les cuire sur une plaque très chaude; garnir immédiatement chaque piadina de ${ingredients}, la replier et la servir chaude.`
  }
  if (spec.key === 'tramezzini') {
    return `Assaisonner légèrement la laitue avec l’huile d’olive, le jus de citron et le poivre; retirer les croûtes, étaler la mayonnaise jusqu’aux bords, répartir ${ingredients} avec la laitue assaisonnée sans tasser puis refermer et couvrir afin d’éviter tout dessèchement.`
  }
  if (spec.key === 'farinata') {
    const farinataSeasoning = variant.key === 'genovese'
      ? 'incorporer les 10 g de sel, le romarin et la majeure partie du poivre, en réservant une petite pincée pour la sortie du four'
      : variant.key === 'rosmarino'
        ? 'incorporer les 10 g de sel, tout le romarin et la majeure partie du poivre, en réservant une petite pincée pour la sortie du four'
        : variant.key === 'pepe'
          ? 'incorporer les 10 g de sel, le romarin et la majeure partie de tout le poivre indiqué, en réservant une petite pincée pour la sortie du four'
          : `incorporer les 10 g de sel, le romarin, ${ingredients} et la majeure partie du poivre, en réservant une petite pincée pour la sortie du four`
    return `Hydrater la farine de pois chiches dans l’eau pendant plusieurs heures en écumant, ${farinataSeasoning}; verser dans un plat brûlant avec toute l’huile d’olive et cuire à très haute température jusqu’à une surface dorée et un cœur pris.`
  }
  if (spec.key === 'olive-ascolane') {
    const doubleBreading = 'Passer chaque olive farcie dans les 160 g de farine, puis dans les 4 œufs battus et les 300 g de chapelure; pour la seconde couche, la repasser dans les mêmes œufs puis dans la même chapelure, sans ajouter une seconde quantité. Frire dans l’huile de friture jusqu’à une croûte dorée et un cœur très chaud.'
    if (variant.key === 'funghi') {
      return `Mélanger les champignons refroidis avec les 100 g de Parmigiano Reggiano et les 3 g de noix de muscade pour former une farce ferme. Dénoyauter les olives en spirale et les reformer autour de cette farce. ${doubleBreading}`
    }
    return `Préparer une farce homogène avec ${ingredients}, les 100 g de Parmigiano Reggiano et les 3 g de noix de muscade. Dénoyauter les olives en spirale et les reformer autour de cette farce. ${doubleBreading}`
  }
  if (spec.key === 'panelle') {
    const panelleBase = 'Cuire la farine de pois chiches dans l’eau en remuant jusqu’à épaississement, incorporer tout le persil haché et le poivre, étaler très finement, laisser raffermir, découper puis frire jusqu’à coloration uniforme.'
    if (variant.key === 'limone') {
      return `${panelleBase} À la sortie de friture, les arroser avec tout le citron indiqué.`
    }
    if (variant.key === 'mafalda') return panelleBase
    if (variant.key === 'crocchi') return `${variant.instruction} ${panelleBase}`
    if (variant.key === 'prezzemolo') return panelleBase
    if (variant.key === 'pepe') {
      return 'Cuire la farine de pois chiches dans l’eau en remuant jusqu’à épaississement, incorporer tout le persil et tout le poivre indiqués, étaler très finement, laisser raffermir, découper puis frire jusqu’à coloration uniforme.'
    }
    return `Cuire la farine de pois chiches dans l’eau en remuant jusqu’à épaississement, incorporer tout le persil, le poivre et ${ingredients}, étaler très finement, laisser raffermir, découper puis frire jusqu’à coloration uniforme.`
  }
  if (spec.key === 'schiacciata') {
    const addAfterBaking = /jambon|prosciutto|mortadelle|stracchino|burrata|charcuterie/iu.test(lowerItem)
    if (variant.key === 'patate') {
      return 'Pétrir la farine avec l’eau, la levure, le sucre, le sel et une partie de l’huile, puis fermenter lentement et presser la pâte sur plaque avec les doigts huilés; tailler les pommes de terre en lamelles de 2 mm, les blanchir jusqu’à ce qu’elles soient à peine tendres, les égoutter, les sécher et les laisser refroidir. Répartir les lamelles et le reste de l’huile sur la pâte puis cuire vivement jusqu’à des pommes de terre dorées, une croûte fine et une mie souple.'
    }
    return addAfterBaking
      ? `Pétrir la farine avec l’eau, la levure, le sucre, le sel et 60 ml des 100 ml d’huile, puis réserver les 40 ml restants et fermenter lentement. Utiliser une petite partie de cette huile réservée pour huiler la plaque et les doigts, y presser la pâte, répartir tout le reliquat sur sa surface puis cuire vivement; laisser retomber la vapeur deux minutes, fendre la pâte et ajouter ${ingredients} avant le service.`
      : variant.key === 'olio-sale'
        ? 'Pétrir la farine avec l’eau, la levure, le sucre, le sel et une partie de l’huile d’olive toscane, puis fermenter lentement; presser la pâte sur plaque avec les doigts huilés, répartir le reste de l’huile et cuire vivement jusqu’à une croûte fine et une mie souple.'
        : `Pétrir la farine avec l’eau, la levure, le sucre, le sel et une partie de l’huile, puis fermenter lentement; presser la pâte sur plaque avec les doigts huilés, répartir ${ingredients} et le reste de l’huile puis cuire vivement jusqu’à une croûte fine et une mie souple.`
  }
  if (spec.key === 'focaccia') {
    const addAfterBaking = /jambon|prosciutto|mortadelle|stracchino|burrata|charcuterie/iu.test(lowerItem)
    return addAfterBaking
      ? `${spec.technique} Laisser retomber la vapeur deux minutes, fendre ou ouvrir la pâte puis ajouter ${ingredients} avant le service.`
      : `Fermenter lentement, presser la pâte sur plaque avec les doigts huilés, répartir ${ingredients} puis cuire vivement jusqu’à une croûte fine et une mie souple.`
  }
  if (spec.key === 'tiramisu') {
    if (variant.key === 'classico' || variant.key === 'trevigiano') {
      return `Fouetter les jaunes pasteurisés avec le sucre, incorporer le mascarpone, imbiber brièvement les savoiardi de ${item} froid puis monter des couches régulières sans les tasser.`
    }
    if (/liqueur|amaretto/iu.test(lowerItem)) {
      return `Fouetter les jaunes pasteurisés avec le sucre, incorporer le mascarpone, mélanger ${item} au café froid, y imbiber brièvement les savoiardi puis monter les couches sans les tasser.`
    }
    if (variant.key === 'arancia') {
      return 'Prélever finement le zeste des oranges et l’incorporer à la crème de jaunes pasteurisés, sucre et mascarpone; presser et filtrer leur jus, le mélanger au café froid, y imbiber brièvement les savoiardi puis monter les couches sans les tasser.'
    }
    return `Fouetter les jaunes pasteurisés avec le sucre, incorporer le mascarpone puis ${ingredients}; imbiber brièvement les savoiardi de café froid et monter les couches sans les tasser.`
  }
  if (spec.key === 'cannoli') {
    const shell = 'Prélever 30 g sur les 180 g de sucre; pétrir les 520 g de farine avec ces 30 g de sucre, les 90 g de saindoux, les 120 ml de Marsala et les 5 g de sel. Laisser reposer, abaisser finement, enrouler sur les tubes puis frire dans l’huile à température stable; égoutter et laisser refroidir complètement.'
    const ricottaBase = 'Égoutter soigneusement les 720 g de ricotta, la tamiser avec les 150 g de sucre restants'
    if (variant.key === 'ricotta') {
      return `${shell} ${ricottaBase}, puis réserver séparément les coques froides et cette crème sans chocolat jusqu’au garnissage final.`
    }
    const cannoliFilling = variant.key === 'cioccolato'
      ? 'puis y incorporer les 320 g de chocolat noir finement haché'
      : variant.key === 'caffe'
        ? 'faire réduire les 85 ml de café espresso à feu doux, les refroidir puis les incorporer avec les 120 g de chocolat noir haché'
        : `puis y incorporer les 120 g de chocolat noir haché et ${ingredients}`
    return `${shell} ${ricottaBase}, ${cannoliFilling}; réserver séparément les coques froides et la crème jusqu’au garnissage final.`
  }
  if (spec.key === 'panna-cotta') {
    if (variant.key === 'limone' || variant.key === 'arancia') {
      const fruit = variant.key === 'limone' ? 'citrons' : 'oranges'
      return `Hydrater la gélatine; prélever le zeste des trois ${fruit}, presser et filtrer leur jus puis réserver séparément. Chauffer la crème, le lait, la vanille, le sel, 140 g de sucre et les zestes sans faire bouillir, filtrer puis dissoudre 13 g de gélatine hors du feu et laisser prendre en contenants. Chauffer à part le jus avec les 30 g de sucre restants, y dissoudre les 3 g de gélatine restants, refroidir puis verser ce nappage sur la panna cotta déjà prise.`
    }
    return `Hydrater la gélatine; chauffer ensemble la crème, le lait, la vanille, le sucre, le sel et ${ingredients} sans faire bouillir, laisser infuser puis filtrer si nécessaire; dissoudre la gélatine hors du feu, répartir dans les contenants et laisser prendre au froid.`
  }
  if (spec.key === 'sfogliatelle') {
    return `Étirer la pâte très finement, l’enduire de matière grasse, rouler serré puis découper et ouvrir chaque spirale; mélanger ${ingredients} à la farce, garnir les coques et cuire au four jusqu’à un feuilletage franchement doré.`
  }
  if (spec.key === 'baba') {
    const babaDough = 'Prélever 40 g sur les 420 g de sucre; pétrir les 520 g de farine avec les 7 œufs, les 16 g de levure et ces 40 g de sucre, incorporer progressivement les 170 g de beurre puis les 7 g de sel, et travailler jusqu’à obtenir une pâte très élastique.'
    const babaBake = 'Laisser lever dans les moules, cuire jusqu’à une coloration régulière puis démouler.'
    const babaSyrup = 'Porter les 850 ml d’eau et les 380 g de sucre restants à frémissement, refroidir légèrement'
    if (variant.key === 'arancia') {
      return `${babaDough} ${babaBake} ${babaSyrup}; prélever le zeste des trois oranges, presser et filtrer leur jus, puis incorporer ce zeste, ce jus et les 260 ml de rhum. Immerger les babà encore tièdes jusqu’à un imbibage homogène.`
    }
    if (variant.key === 'mignon') {
      return `${babaDough} Beurrer les petits ramequins avec les 35 g de beurre fondu, y répartir la pâte à mi-hauteur, laisser lever puis cuire en contrôlant plus tôt la coloration. ${babaSyrup}, ajouter les 260 ml de rhum, puis immerger les babà mignons encore tièdes jusqu’à un imbibage homogène.`
    }
    const syrupFlavor = variant.key === 'rum'
      ? 'ajouter les 260 ml de rhum brun'
      : variant.key === 'limoncello'
        ? 'ajouter les 260 ml de limoncello'
        : variant.key === 'caffe'
          ? 'ajouter les 260 ml de rhum brun et les 160 ml de café espresso'
          : 'ajouter les 260 ml de rhum brun'
    if (['rum', 'limoncello', 'caffe'].includes(variant.key)) {
      return `${babaDough} ${babaBake} ${babaSyrup}, ${syrupFlavor}, puis immerger les babà encore tièdes jusqu’à un imbibage homogène.`
    }
    return `${babaDough} ${babaBake} ${babaSyrup}, ${syrupFlavor}, puis immerger les babà encore tièdes jusqu’à un imbibage homogène. Préparer ${ingredients}, laisser égoutter les babà une seule fois et réserver cette garniture pour le service.`
  }
  if (spec.key === 'pastiera') {
    const cereal = variant.key === 'classica' || variant.key === 'grano-antico' || variant.key === 'riso'
      ? item
      : 'blé cuit'
    const cerealQuantity = variant.key === 'riso' ? 440 : 520
    const crust = 'Préparer une pâte sablée avec les 540 g de farine, les 220 g de beurre, 2 des 7 œufs et 160 g des 420 g de sucre; la laisser reposer et en réserver un quart pour les bandes.'
    const filling = `Détendre les 620 g de ricotta avec les 260 g de sucre et les 5 œufs restants; cuire les ${cerealQuantity} g de ${cereal} avec les 420 ml de lait jusqu’à absorption puis laisser tiédir. Réunir ricotta et céréale avec les 140 g d’orange confite et les 45 ml d’eau de fleur d’oranger sans incorporer trop d’air`
    if (variant.key === 'monoporzione') {
      return `${crust} Beurrer les petits ramequins avec les 35 g de beurre fondu puis les foncer avec les trois quarts de pâte restants. ${filling}; remplir les fonds, poser de petites bandes avec le quart réservé et cuire en contrôlant chaque pastiera individuelle jusqu’à ce que la farce soit prise et dorée.`
    }
    const variantAddition = variant.key === 'classica' || variant.key === 'grano-antico' || variant.key === 'riso'
      ? ''
      : `, puis incorporer ${ingredients}`
    return `${crust} Foncer le moule avec les trois quarts de pâte restants. ${filling}${variantAddition}. Remplir le fond, poser les bandes réservées et cuire au four jusqu’à ce que la pastiera soit prise et dorée.`
  }
  if (spec.key === 'cassata') {
    const cassataFilling = variant.key === 'messinese'
      ? 'incorporer tout le chocolat noir indiqué à la ricotta sucrée'
      : variant.key === 'palermitana'
        ? 'réserver une petite partie des fruits confits siciliens pour le décor et incorporer le reste avec le chocolat noir à la ricotta sucrée'
        : variant.key === 'limone'
          ? 'incorporer le chocolat noir et le zeste finement râpé des trois citrons à la ricotta sucrée'
        : `incorporer le chocolat noir de la base et ${ingredients} à la ricotta sucrée`
    const soakingLiquid = variant.key === 'limone'
      ? 'du jus filtré des trois citrons mélangé à la liqueur Maraschino'
      : 'de liqueur Maraschino'
    return `Égoutter la ricotta et la tamiser avec le sucre, puis ${cassataFilling}; trancher la génoise, l’imbiber uniformément ${soakingLiquid} et chemiser le moule avec la génoise et la pâte d’amande; répartir la farce, presser légèrement et laisser prendre longuement au froid.`
  }
  if (spec.key === 'seadas') {
    const dough = 'Pétrir les 520 g de semoule avec les 240 ml d’eau et les 6 g de sel, puis incorporer progressivement les 95 g de saindoux jusqu’à une pâte ferme et souple; couvrir et laisser reposer.'
    const cheese = variant.key === 'pecorino' ? 'les 520 g de pecorino sardo frais' : 'les 520 g de pecorino frais'
    const lemon = variant.key === 'limone'
      ? 'les zestes finement râpés des deux citrons et les 30 g de zeste de citron supplémentaires'
      : 'les zestes finement râpés des deux citrons'
    const fillingAddition = ['menta', 'zafferano', 'noci'].includes(variant.key) ? ` et ${ingredients}` : ''
    const filling = `Faire fondre doucement ${cheese}, incorporer ${lemon}${fillingAddition}, étaler en petits disques puis laisser refroidir complètement.`
    if (variant.key === 'forno') {
      return `${dough} ${filling} Enfermer chaque disque de fromage entre deux abaisses, sceller sans air, badigeonner avec les 45 ml d’huile d’olive puis cuire au four jusqu’à une surface dorée.`
    }
    const size = variant.key === 'piccole' ? 'de petits disques réguliers' : 'des disques réguliers'
    return `${dough} ${filling} Enfermer le fromage entre deux abaisses pour former ${size}, sceller sans air puis frire dans l’huile à température stable jusqu’à coloration; égoutter soigneusement et maintenir chaud pour la finition au miel.`
  }
  if (spec.key === 'bonet') {
    if (variant.key === 'arancia') {
      return 'Prélever finement le zeste des trois oranges et presser leur jus; réduire doucement le jus de moitié, le laisser tiédir puis en détendre le caramel blond avant de le répartir au fond du moule. Infuser le lait avec les zestes; émietter les amaretti, fouetter doucement les œufs avec le sucre et le cacao puis incorporer les biscuits, le rhum et le lait filtré sans faire mousser. Verser sur le caramel à l’orange et cuire au bain-marie jusqu’à un centre encore tremblant.'
    }
    const bonetAlcohol = variant.key === 'langhe' || variant.key === 'rum'
      ? ingredients
      : `le rhum brun et ${ingredients}`
    return `Infuser le lait; émietter finement les amaretti, fouetter doucement les œufs avec le sucre et le cacao puis incorporer les biscuits, ${bonetAlcohol} et le lait tiédi sans faire mousser; verser sur le caramel et cuire au bain-marie jusqu’à un centre encore tremblant.`
  }
  if (spec.key === 'cantucci') {
    if (variant.key === 'castagne') {
      return 'Réunir les 400 g de farine de blé et les 220 g de farine de châtaigne avec le sucre, les œufs, la levure, le zeste et le sel, puis incorporer les amandes entières. Former des pains étroits sans trop travailler la pâte, cuire une première fois, trancher encore tiède puis sécher les biscuits sur les deux faces.'
    }
    const inclusions = variant.key === 'prato' ? 'toutes les amandes entières indiquées' : `les amandes entières de la base et ${ingredients}`
    return `Réunir la farine, le sucre, les œufs, la levure, le zeste et le sel puis incorporer ${inclusions}; former des pains étroits sans trop travailler la pâte, cuire une première fois, trancher encore tiède puis sécher les biscuits sur les deux faces.`
  }
  if (spec.key === 'sbrisolona') {
    if (variant.key === 'mais') {
      return 'Sabler les 500 g de farine de maïs fine avec la farine de blé, le sucre, le beurre, les jaunes d’œuf, le zeste, le sel et les amandes entières du bout des doigts; répartir de grosses miettes sans les tasser puis cuire jusqu’à une couleur ambrée.'
    }
    if (variant.key === 'limone') {
      return 'Sabler les farines de maïs et de blé, le sucre, le beurre, les jaunes d’œuf, tout le zeste de citron, le sel et les amandes entières du bout des doigts; répartir de grosses miettes sans les tasser puis cuire jusqu’à une couleur ambrée.'
    }
    const inclusions = variant.key === 'mantovana' ? 'toutes les amandes entières indiquées' : `les amandes entières de la base et ${ingredients}`
    return `Sabler les deux farines, le sucre, le beurre, les jaunes d’œuf, le zeste, le sel et ${inclusions} du bout des doigts; répartir de grosses miettes sans les tasser puis cuire jusqu’à une couleur ambrée.`
  }
  if (spec.key === 'baccala-vicentina') {
    const saltFinish = ' Goûter la sauce en fin de cuisson et n’ajouter le sel fin qu’avec parcimonie, si nécessaire.'
    if (variant.key === 'vicentina' || variant.key === 'polenta') return `${spec.technique}${saltFinish}`
    const lateAddition = ['capperi', 'olive', 'erbe', 'olio'].includes(variant.key)
    const basePreparation = lateAddition
      ? 'faire fondre les oignons avec les sardines salées'
      : `faire fondre les oignons avec les sardines salées et précuire ${ingredients}`
    const finish = lateAddition ? `; ajouter ${ingredients} pendant la dernière partie de cette cuisson` : ''
    return `Parer le stockfish réhydraté, retirer les arêtes et le couper en morceaux réguliers; le fariner, ${basePreparation}, ranger le poisson dessus, répartir fromage grana, persil et poivre puis cuire à peine frémissant avec le lait et l’huile sans remuer brutalement${finish}.${saltFinish}`
  }
  if (spec.key === 'peposo-impruneta') {
    if (variant.key === 'polenta' || variant.key === 'pane') return spec.technique
    if (variant.key === 'chianti') {
      return 'Réunir les deux morceaux de bœuf avec tout le Chianti, l’ail, le poivre et le sel fin puis mijoter très lentement à couvert jusqu’à ce que le jus sombre enrobe une viande fondante.'
    }
    if (variant.key === 'fagioli') {
      return `Réunir les deux morceaux de bœuf avec le Chianti, l’ail, le poivre et le sel fin, puis mijoter très lentement à couvert; ajouter ${ingredients} déjà cuits pendant les vingt dernières minutes, juste le temps de les réchauffer dans le jus.`
    }
    if (variant.key === 'patate') {
      return `Réunir les deux morceaux de bœuf avec le Chianti, l’ail, le poivre et le sel fin, puis mijoter très lentement à couvert; ajouter ${ingredients} en gros morceaux pendant la dernière partie de la cuisson afin qu’elles deviennent tendres sans se défaire.`
    }
    return `Réunir les deux morceaux de bœuf avec le Chianti, l’ail, le poivre, le sel fin et ${ingredients}, puis mijoter très lentement à couvert jusqu’à ce que le jus sombre enrobe une viande fondante.`
  }
  return undefined
}

const postTechniqueInstructionForVariant = (spec: ItalianFamily, variant: ItalianVariant): string | undefined => {
  if (spec.key === 'ossobuco' && (variant.key === 'gremolata' || variant.key === 'risotto' || variant.key === 'polenta')) {
    return variant.instruction
  }
  if (spec.key === 'arrosticini' && variant.key === 'pane-unto') {
    return 'Pendant les dernières minutes de cuisson des brochettes, griller le pain, le badigeonner avec l’huile réservée puis le maintenir chaud et croustillant pour le service final.'
  }
  if (spec.key === 'arrosticini' && variant.key === 'limone') {
    return 'Presser une partie du citron sur les arrosticini juste après la grillade et réserver le reste en quartiers pour le service final.'
  }
  if (spec.key === 'arrosticini' && variant.key === 'verdure') {
    return 'Réchauffer les légumes déjà grillés à côté des braises puis les dresser avec les arrosticini, sans les enfiler ni les recuire avec la viande.'
  }
  if (spec.key === 'spaghetti-vongole' && variant.key === 'bottarga') {
    return 'Râper finement la bottarga sur les spaghetti hors du feu, juste avant le service, afin de préserver son parfum marin.'
  }
  if (spec.key === 'cotoletta-milanese' && variant.key === 'rucola') {
    return 'Assaisonner la roquette et les tomates cerises puis les réserver brièvement, sans les déposer dans l’assiette avant l’égouttage de la cotoletta.'
  }
  if (spec.key === 'cotoletta-milanese' && variant.key === 'limone') {
    return 'Découper tous les citrons indiqués en quartiers et les réserver, sans les chauffer dans le beurre de cuisson.'
  }
  if (spec.key === 'cacciucco' && variant.key === 'pane-agliato') {
    return 'Griller le pain pendant les dernières minutes de cuisson du cacciucco, le frotter avec la gousse d’ail réservée, le poser dans les assiettes puis verser dessus la soupe brûlante et finir avec l’huile et le persil réservés.'
  }
  if (spec.key === 'brasato-barolo' && variant.key === 'polenta') {
    return 'Réchauffer doucement la polenta cuite et la maintenir souple au chaud jusqu’au dressage final du brasato.'
  }
  if (spec.key === 'brasato-barolo' && variant.key === 'pure') {
    return 'Réchauffer doucement la purée de pommes de terre et la maintenir au chaud jusqu’au dressage final du brasato.'
  }
  if (spec.key === 'frico' && variant.key === 'polenta') {
    return 'Réchauffer la polenta jaune séparément et la maintenir souple au chaud jusqu’au dressage final du frico.'
  }
  if (spec.key === 'baccala-vicentina' && variant.key === 'polenta') {
    return 'Réchauffer la polenta blanche séparément et la maintenir souple au chaud jusqu’au dressage final du baccalà.'
  }
  if (spec.key === 'bollito-misto' && ['piemontese', 'peara', 'salsa-rossa'].includes(variant.key)) {
    if (variant.key === 'piemontese') return variant.instruction
    if (variant.key === 'peara') {
      return 'Faire fondre la moelle, y griller le pain rassis finement émietté puis verser peu à peu le bouillon; cuire très doucement jusqu’à épaississement, poivrer généreusement et maintenir la pearà chaude pour le dressage final.'
    }
    return 'Mixer les tomates pelées avec le poivron rouge rôti et l’ail, cuire cette base jusqu’à épaississement puis l’émulsionner avec le vinaigre et l’huile d’olive; réserver la salsa rossa froide pour le dressage final.'
  }
  if (spec.key === 'bollito-misto' && variant.key === 'mostarda') {
    return 'Égoutter la mostarda de Crémone et la réserver froide dans un petit plat séparé jusqu’au dressage des viandes chaudes.'
  }
  if (spec.key === 'bollito-misto' && variant.key === 'cren') {
    return 'Râper le raifort au dernier moment et le réserver froid, sans le cuire dans le bouillon, jusqu’au dressage des viandes.'
  }
  if (spec.key === 'bollito-misto' && variant.key === 'verdure') {
    return 'Égoutter les légumes du bouillon lorsqu’ils sont tendres et les maintenir au chaud jusqu’à ce que les viandes soient tranchées.'
  }
  if (spec.key === 'abbacchio-romano' && variant.key === 'brodettato') {
    return variant.instruction
  }
  if (spec.key === 'vitello-tonnato' && ['rucola', 'sedano', 'pepe-rosa', 'olive', 'prezzemolo'].includes(variant.key)) {
    return `Préparer ${variant.ingredient.item} et le réserver au froid pour ne le répartir qu’après le repos du vitello tonnato.`
  }
  if (spec.key === 'porchetta-ariccia' && variant.key === 'panino') {
    return 'Ouvrir le pain rustique et le réserver à température ambiante afin de pouvoir le garnir seulement après le repos et la découpe de la porchetta.'
  }
  if (spec.key === 'peposo-impruneta' && variant.key === 'pane') {
    return variant.instruction
  }
  if (spec.key === 'peposo-impruneta' && variant.key === 'polenta') {
    return 'Réchauffer la polenta cuite séparément et la maintenir souple au chaud jusqu’au dressage final du peposo.'
  }
  if (spec.key === 'caponata' && variant.key === 'tonno') {
    return 'Égoutter le thon à l’huile, l’émietter grossièrement puis le plier délicatement dans la caponata refroidie juste avant le repos final.'
  }
  if (spec.key === 'caponata' && variant.key === 'pesce-spada') {
    return 'Lorsque la caponata est cuite et encore chaude, y plier délicatement l’espadon déjà saisi et opaque à cœur, puis laisser l’ensemble reposer sans recuire le poisson.'
  }
  return undefined
}

const serviceInstructionForVariant = (spec: ItalianFamily, variant: ItalianVariant): string => {
  if (variant.serviceInstruction) return variant.serviceInstruction
  if (spec.key === 'spaghetti-vongole') {
    return 'Dresser immédiatement les spaghetti avec les coquillages déjà remis dans leur émulsion, sans ajouter une seconde fois le persil ou la garniture.'
  }
  if (spec.key === 'saltimbocca') {
    return ['carciofi', 'radicchio', 'funghi'].includes(variant.key)
      ? `Dresser ${variant.ingredient.item} réservé à côté des saltimbocca, napper la viande du jus de poêle puis servir immédiatement.`
      : 'Napper les saltimbocca avec leur jus de poêle et les servir immédiatement, sans répéter la variante déjà cuite.'
  }
  if (spec.key === 'malloreddus') {
    return 'Dresser les malloreddus très chauds dès qu’ils sont liés, sans ajouter une seconde quantité de pecorino ou de garniture.'
  }
  if (spec.key === 'arrosticini') {
    return variant.key === 'pane-unto'
      ? 'Porter aussitôt à table les brochettes et le pain déjà grillé et huilé, sans répéter le dressage.'
      : 'Badigeonner le pain rustique avec le tiers d’huile réservé, le griller, saler les brochettes puis porter immédiatement l’ensemble à table avec l’accompagnement déjà préparé.'
  }
  if (spec.key === 'frico' && variant.key === 'polenta') {
    return 'Découper le frico brûlant en quartiers, dresser la polenta déjà réchauffée à côté et servir immédiatement sans répéter le dressage.'
  }
  if (spec.key === 'cotoletta-milanese') {
    return variant.key === 'limone'
      ? 'Égoutter la cotoletta une seule fois, la saler, dresser les quartiers de citron réservés puis porter aussitôt l’assiette à table.'
      : variant.key === 'rucola'
        ? 'Égoutter la cotoletta une seule fois, la saler, dresser la salade réservée et les quartiers de citron de la recette puis porter aussitôt l’assiette à table.'
        : 'Égoutter la cotoletta une seule fois, la saler puis la porter aussitôt à table avec les quartiers de citron de la recette et l’accompagnement déjà préparé.'
  }
  if (spec.key === 'tiramisu') {
    return variant.key === 'fragole' || variant.key === 'limone'
      ? 'Réfrigérer au moins six heures puis servir très frais, sans ajouter de finition absente de la liste d’ingrédients.'
      : 'Réfrigérer au moins six heures, poudrer uniformément avec le cacao non sucré de la base puis servir très frais avec des couches encore nettes.'
  }
  if (spec.key === 'cannoli') {
    return 'Farcir les coques complètement refroidies une seule fois, juste avant le service, afin qu’elles restent cassantes.'
  }
  if (spec.key === 'panelle' && variant.key === 'forno') {
    return 'Retirer les panelle dorées de la plaque, les laisser perdre leur vapeur une minute puis les servir chaudes, sans égouttage puisqu’elles sont cuites au four.'
  }
  if (spec.key === 'ossobuco') {
    return 'Napper les rouelles d’un peu de jus réduit et les servir bien chaudes, sans répéter la finition déjà réalisée.'
  }
  if (spec.key === 'canederli') {
    return variant.key === 'brodo'
      ? 'Répartir le bouillon de bœuf brûlant dans les assiettes, y déposer les canederli pochés puis servir aussitôt.'
      : 'Servir les canederli pochés en assiettes chaudes avec un peu de leur bouillon de pochage, sans ajouter de beurre ni une seconde fois la garniture déjà incorporée.'
  }
  if (spec.key === 'bollito-misto') {
    const accompaniment = variant.key === 'piemontese'
      ? 'proposer la salsa verde froide réservée'
      : variant.key === 'peara'
        ? 'dresser la pearà chaude réservée à côté'
        : variant.key === 'salsa-rossa'
          ? 'proposer la salsa rossa froide réservée'
          : variant.key === 'mostarda'
            ? 'proposer la mostarda froide réservée dans son petit plat'
            : variant.key === 'cren'
              ? 'proposer le raifort râpé réservé'
              : variant.key === 'verdure'
                ? 'dresser les légumes chauds réservés autour des viandes'
                : 'répartir aussi la viande de la variante cuite dans le bouillon'
    return `Trancher toutes les viandes juste avant le repas, les humecter de leur liquide de cuisson chaud, ${accompaniment} puis servir immédiatement.`
  }
  if (spec.key === 'cacciucco') {
    return variant.key === 'pane-agliato'
      ? 'Porter immédiatement les assiettes de cacciucco déjà dressées à table afin que le pain reste ferme et la soupe brûlante.'
      : 'Frotter le pain toscan grillé avec la gousse d’ail réservée, le poser dans les assiettes, répartir le cacciucco brûlant puis finir avec l’huile et le persil réservés.'
  }
  if (spec.key === 'brasato-barolo') {
    if (variant.key === 'polenta') {
      return 'Laisser reposer le brasato, le découper en tranches épaisses, dresser la polenta chaude à côté, napper uniquement la viande de sauce passée puis servir.'
    }
    if (variant.key === 'pure') {
      return 'Laisser reposer le brasato, le découper en tranches épaisses, dresser la purée chaude à côté, napper uniquement la viande de sauce passée puis servir.'
    }
    return 'Laisser reposer le brasato, le découper en tranches épaisses, napper uniquement la viande de sauce passée puis servir.'
  }
  if (spec.key === 'vitello-tonnato') {
    return ['rucola', 'sedano', 'pepe-rosa', 'olive', 'prezzemolo'].includes(variant.key)
      ? `Laisser le vitello tonnato reposer une heure au froid, répartir alors ${variant.ingredient.item} réservé puis servir immédiatement.`
      : 'Laisser le vitello tonnato reposer une heure au froid puis le servir tel qu’il a été nappé, sans ajouter une seconde garniture.'
  }
  if (spec.key === 'baccala-vicentina') {
    return variant.key === 'polenta'
      ? 'Laisser le baccalà reposer quelques minutes, dresser la polenta blanche chaude à côté puis napper uniquement le poisson avec sa sauce onctueuse.'
      : 'Laisser le baccalà reposer quelques minutes, le napper avec sa sauce onctueuse puis servir sans ajouter une seconde fois la variante déjà cuite.'
  }
  if (spec.key === 'pollo-cacciatora') {
    return 'Laisser reposer le poulet quelques minutes, dégraisser le jus si nécessaire puis servir sans ajouter une seconde fois le vin, les aromates ou la variante déjà cuite.'
  }
  if (spec.key === 'abbacchio-romano') {
    return 'Laisser reposer brièvement l’agneau puis le servir très chaud avec le jus et la variante déjà cuite ou ajoutée, sans répéter la finition.'
  }
  if (spec.key === 'sarde-beccafico') {
    return 'Laisser reposer les sardines quelques minutes puis les servir telles qu’elles ont été farcies et finies, sans ajouter une seconde fois la variante.'
  }
  if (spec.key === 'porchetta-ariccia') {
    if (variant.key === 'panino') {
      return 'Laisser reposer la porchetta, la découper finement, garnir alors le pain réservé et porter aussitôt le sandwich à table afin de préserver la couenne croustillante.'
    }
    if (variant.key === 'patate' || variant.key === 'carciofi') {
      return `Laisser reposer la porchetta, la découper en tranches, dresser ${variant.ingredient.item} réservé à côté puis servir sans ramollir la couenne.`
    }
    return 'Laisser reposer la porchetta, la découper en tranches et la servir sans ajouter une seconde fois les aromates ou la variante déjà cuite.'
  }
  if (spec.key === 'peposo-impruneta') {
    return variant.key === 'polenta'
      ? 'Laisser le peposo reposer dix minutes, dresser la polenta chaude à côté puis napper uniquement la viande avec une quantité mesurée de sauce.'
      : 'Servir le peposo après dix minutes de repos avec l’accompagnement déjà préparé et une quantité mesurée de sauce, sans répéter la variante.'
  }
  if (spec.key === 'baba') {
    return ['rum', 'limoncello', 'caffe', 'arancia'].includes(variant.key)
      ? 'Laisser les babà s’égoutter une seule fois, les lustrer avec leur sirop puis les servir frais mais non glacés, sans ajouter de garniture absente de la recette.'
      : 'Garnir les babà déjà égouttés avec la préparation réservée, les lustrer avec leur sirop puis les servir frais mais non glacés.'
  }
  if (spec.key === 'sbrisolona') {
    return 'Laisser refroidir complètement, rompre la sbrisolona à la main et la servir telle quelle, sans ajouter de finition absente de la liste d’ingrédients.'
  }
  if (spec.key === 'caponata') {
    return 'Laisser reposer la caponata plusieurs heures puis la servir à température ambiante telle qu’elle a été cuite et finie, sans ajouter une seconde fois la variante.'
  }
  if (spec.key === 'involtini-pesce-spada') {
    return 'Servir les roulades d’espadon juste cuites avec le jus de citron, sans répéter la garniture déjà incorporée à la farce ou à la cuisson.'
  }
  if (spec.key === 'porchetta-ariccia' && variant.key === 'panino') {
    return 'Porter le sandwich déjà monté immédiatement à table afin de préserver le contraste entre la mie et la couenne croustillante.'
  }
  if (spec.key === 'panelle' && variant.key === 'mafalda') {
    return 'Ouvrir le pain mafalda, y glisser les panelle encore brûlantes, refermer sans les écraser puis servir immédiatement.'
  }
  return spec.service
}

const filledRicePreparationForVariant = (spec: ItalianFamily, variant: ItalianVariant): string | undefined => {
  if (spec.key === 'suppli' && ['funghi', 'zucchine', 'melanzane'].includes(variant.key)) {
    const ingredient = variant.ingredient.item
    return `Tailler ${ingredient}, le cuire séparément jusqu’à tendreté et évaporation complète de l’humidité, puis le laisser refroidir avant le façonnage.`
  }
  if (spec.key !== 'arancini') return undefined
  if (variant.key === 'burro') {
    return 'Couper le jambon cuit et la mozzarella bien égouttée en petits dés, les mélanger à la béchamel froide et laisser raffermir cette garniture au réfrigérateur avant le façonnage.'
  }
  if (variant.key === 'norma') {
    return 'Cuire les aubergines jusqu’à ce qu’elles soient dorées, réduire les tomates jusqu’à une consistance peu humide puis refroidir; incorporer seulement alors la ricotta salata et le basilic frais ciselé.'
  }
  if (variant.key === 'pistacchio') {
    return 'Torréfier très légèrement les pistaches de Bronte, les laisser refroidir puis les concasser; les mélanger à la ricotta et au caciocavallo en petits dés, puis raffermir cette farce liée au réfrigérateur avant le façonnage.'
  }
  if (variant.key === 'spinaci') {
    return 'Faire tomber les épinards, les refroidir et les presser soigneusement avant de les mélanger à la ricotta; réserver cette farce froide et peu humide.'
  }
  if (variant.key === 'funghi') {
    return 'Émincer les champignons, les saisir à feu vif jusqu’à évaporation complète de leur eau puis les refroidir avant le façonnage.'
  }
  if (variant.key === 'cacio-pepe') {
    return 'Râper finement le pecorino, le mélanger au poivre fraîchement concassé puis réserver cette farce au frais sans la cuire ni la mouiller.'
  }
  return undefined
}

export const createItalianRecipeCatalog = (
  families: readonly ItalianFamily[],
  config: ItalianCatalogConfig,
): ItalianRecipe[] => families.flatMap((spec, familyIndex) => spec.variants.map((variant, variantIndex) => {
  const number = config.start + familyIndex * 10 + variantIndex
  const title = `${spec.title} — ${variant.label}`
  const nativeTitle = `${spec.nativeTitle} — ${variant.italianLabel}`
  const excludedItems = new Set(variant.excludedItems.map((item) => item.toLocaleLowerCase('fr')))
  const ingredients = mergeIngredients([
    ...spec.baseIngredients.filter(({ item }) => !excludedItems.has(item.toLocaleLowerCase('fr'))),
    variant.ingredient,
    ...variant.additionalIngredients,
  ])
  const diet = inferDiet(ingredients)
  const prepTime = spec.prepTime + (variantIndex % 3) * 2
  const variantIngredientNames = [variant.ingredient, ...variant.additionalIngredients].map(({ item }) => item)
  const variantIngredientText = variantIngredientNames.join(', ')
  const isFilledRice = spec.key === 'arancini' || spec.key === 'suppli'
  const hasTomato = ingredients.some(({ item }) => item.toLocaleLowerCase('fr') === 'tomates pelées')
  const hasMozzarella = ingredients.some(({ item }) => item.toLocaleLowerCase('fr') === 'mozzarella')
  const safetyPreparation = safetyPreparationForVariant(spec, variant)
  const safetyTechnique = safetyTechniqueForVariant(spec, variant)
  const integratedTechnique = integratedTechniqueForVariant(spec, variant)
  const resolvedTechnique = variant.techniqueOverride ?? safetyTechnique ?? integratedTechnique ?? spec.technique
  const techniqueHandlesVariant = Boolean(variant.techniqueOverride || safetyTechnique || integratedTechnique)
  const postTechniqueInstruction = isFilledRice ? undefined : postTechniqueInstructionForVariant(spec, variant)
  const serviceHandlesVariant = Boolean(variant.serviceInstruction)
    || spec.key === 'tigelle'
    || (spec.key === 'panelle' && variant.key === 'mafalda')
    || (spec.key === 'baba' && ['crema', 'frutta', 'cioccolato', 'pistacchio', 'amarena'].includes(variant.key))
    || (spec.key === 'seadas' && variant.ingredient.item.toLocaleLowerCase('fr').includes('miel'))
  const resolvedServiceInstruction = serviceInstructionForVariant(spec, variant)
  const earlyVariantInstruction = isFilledRice
    ? undefined
    : safetyPreparation
      ?? (postTechniqueInstruction
        ? undefined
        : techniqueHandlesVariant
          ? undefined
          : variant.instruction
            ?? `Préparer ${variantIngredientText}, puis l’intégrer à la base, à la farce ou à la garniture avant toute cuisson, tout montage ou tout repos final décrit à l’étape suivante.`)
  const variantVerification = safetyPreparation
    ? `Vérifier que la garniture (${variantIngredientText}) a reçu la cuisson requise et ne présente aucune partie crue.`
    : `Vérifier que ${variantIngredientText} a bien été intégré au moment annoncé et possède la texture attendue dans la préparation finale.`
  const filledRicePreparation = variant.instruction
    ?? safetyPreparation
    ?? filledRicePreparationForVariant(spec, variant)
    ?? (spec.key === 'suppli' && variant.key === 'telefono'
      ? 'Égoutter la mozzarella, la couper en bâtonnets réguliers puis la réserver au froid afin de former un seul cœur filant dans chaque supplì.'
      : undefined)
    ?? (spec.key === 'suppli' && variant.key === 'cacio-pepe'
      ? 'Râper finement le pecorino romano et concasser le poivre noir; les réserver séparément afin de les incorporer au riz encore tiède sans faire fondre le fromage trop tôt.'
      : undefined)
    ?? `Cuire ou égoutter ${variantIngredientText} selon sa nature jusqu’à obtenir une garniture peu humide, puis la laisser refroidir avant le façonnage.`
  const filledRiceSteps = [
    'Peser tous les ingrédients, laver les produits frais et préparer le matériel nécessaire avant de commencer la recette.',
    spec.key === 'arancini'
      ? 'Cuire le riz dans le bouillon avec le safran et les 10 g de sel fin jusqu’à ce qu’il soit ferme et assez sec, l’étaler sur une plaque puis le laisser refroidir complètement.'
      : variant.key === 'carbonara'
        ? 'Cuire le riz dans le bouillon avec les 9 g de sel fin jusqu’à absorption, puis l’étaler et le laisser redescendre à une température tiède avant d’ajouter la liaison aux œufs.'
        : hasTomato
          ? 'Cuire le riz avec les tomates pelées, le bouillon et les 9 g de sel fin jusqu’à ce qu’il soit ferme et assez sec, l’étaler sur une plaque puis le laisser refroidir complètement.'
          : 'Cuire le riz dans le bouillon avec les 9 g de sel fin jusqu’à ce qu’il soit ferme et assez sec, l’étaler sur une plaque puis le laisser tiédir.',
    filledRicePreparation,
    spec.key === 'arancini'
      ? `Enfermer la garniture (${variantIngredientText}) au centre du riz froid et former des pièces compactes sans fissure.`
      : variant.key === 'telefono'
        ? 'Enfermer un seul bâtonnet de mozzarella au centre de chaque portion de riz, puis façonner des supplì allongés et réguliers sans répartir une seconde quantité de fromage dans le riz.'
      : hasMozzarella
        ? `Répartir la garniture (${variantIngredientText}) dans le riz préparé, enfermer un cœur de mozzarella puis façonner des supplì allongés et réguliers.`
        : `Incorporer la garniture (${variantIngredientText}) au riz préparé, puis façonner des supplì allongés et réguliers sans ajouter de cœur absent de la liste d’ingrédients.`,
    'Passer chaque pièce dans la farine, puis dans l’œuf et la chapelure; frire à température stable jusqu’à une croûte uniformément dorée et un cœur très chaud.',
    spec.key === 'arancini'
      ? 'Vérifier la tenue et la température du cœur sur une première pièce, puis rectifier uniquement avec les ingrédients présents dans la liste.'
      : 'Égoutter sur une grille, vérifier la tenue et la température du cœur sur une première pièce, puis rectifier uniquement avec les ingrédients présents dans la liste.',
    variant.serviceInstruction ?? spec.service,
  ]
  const cookTime = spec.cookTime + (safetyPreparation || isFilledRice ? 12 : 0)
  return {
    id: `it-${number}-${config.kind}-${spec.key}-${variant.key}`,
    slug: `it-${slugify(title)}`,
    country: 'IT',
    region: spec.region,
    style: spec.style,
    role: config.role,
    familyKey: `it-${config.kind}-${spec.key}`,
    title,
    nativeTitle,
    romanizedTitle: nativeTitle,
    description: `${spec.title} appartient à une tradition italienne précisément située. Cette version ${variant.label} met en valeur ${variant.ingredient.item} tout en conservant la structure, la cuisson et l’équilibre caractéristiques de la famille.`,
    culturalNote: `${spec.context} Les usages changent selon la ville, la saison et la table familiale, mais le nom et le geste principal restent identifiables dans la cuisine régionale italienne.`,
    category: spec.category,
    mealTypes: [config.mealType],
    prepTime,
    cookTime,
    totalTime: prepTime + cookTime,
    difficulty: spec.difficulty,
    budget: spec.budget,
    servings: spec.servings,
    ingredients,
    steps: isFilledRice ? filledRiceSteps : [
      'Peser tous les ingrédients, laver les produits frais et préparer le matériel nécessaire avant de commencer la recette.',
      `Préparer ${variantIngredientText} selon la nature de chaque élément, en respectant la découpe et les quantités indiquées pour cette variante.`,
      `Mettre en place la base de ${spec.nativeTitle} sans précipitation afin de construire une saveur nette et une texture régulière.`,
      ...(earlyVariantInstruction ? [earlyVariantInstruction] : []),
      resolvedTechnique,
      ...(postTechniqueInstruction ? [postTechniqueInstruction] : []),
      ...(!serviceHandlesVariant ? [variantVerification] : []),
      'Contrôler l’étape décisive — cuisson, prise ou refroidissement — avec les repères de couleur, de texture et de tenue propres à cette préparation.',
      resolvedServiceInstruction,
      ...(serviceHandlesVariant ? [variantVerification] : []),
    ],
    tags: unique(['Italie', config.label, spec.region, spec.style.toLowerCase(), spec.category.toLowerCase(), spec.nativeTitle.toLowerCase(), variant.ingredient.item.toLowerCase()]),
    dietary: dietaryLabels(diet),
    allergens: inferAllergens(ingredients),
    season: spec.season,
    mainIngredient: variant.ingredient.item,
    calories: spec.calories + (variantIndex % 5) * 12,
    protein: Math.max(1, spec.protein + (variantIndex % 3)),
    familyScore: Math.round((4.9 - (variantIndex % 4) * 0.1) * 10) / 10,
    batchable: spec.batchable,
    bentoSafe: spec.bentoSafe,
    leftoverFriendly: spec.leftoverFriendly,
    tip: spec.tip,
    storage: spec.storage,
    emoji: config.emoji,
    palette: [...spec.palette],
  }
}))

const sourceDinnerFamilies: ItalianFamily[] = [
  italianFamily({
    key: 'lasagne-al-forno', title: 'Lasagnes au four', nativeTitle: 'Lasagne al forno', region: 'Émilie-Romagne et Italie centrale', style: 'Pâtes fraîches gratinées', category: 'Pâtes au four',
    context: 'À Bologne, les feuilles aux œufs alternent traditionnellement ragù, béchamel et Parmigiano Reggiano; Naples possède une version festive enrichie de ricotta et de petites boulettes.',
    baseIngredients: italianIngredients(['feuilles de lasagnes aux œufs', 500, 'g'], ['tomates pelées', 700, 'g'], ['oignons', 180, 'g'], ['huile d’olive', 55, 'ml'], ['béchamel', 650, 'ml'], ['Parmigiano Reggiano', 180, 'g'], ['sel fin', 8, 'g']),
    technique: 'Monter des couches fines et régulières, napper chaque feuille sans excès puis cuire jusqu’à ce que les bords soient croustillants et le centre lié.',
    service: 'Laisser reposer quinze minutes hors du four, découper des parts nettes puis servir avec une salade simplement assaisonnée.',
    variants: italianVariants(
      ['bolognese', 'bolognaises au ragù', 'alla bolognese', 'ragù de bœuf et porc', 520],
      ['verdi', 'vertes aux épinards', 'verdi agli spinaci', 'épinards frais', 420],
      ['napoletane', 'napolitaines aux polpettine', 'alla napoletana con polpettine', 'petites boulettes de bœuf', 480],
      ['radicchio', 'au radicchio de Trévise', 'al radicchio di Treviso', 'radicchio de Trévise', 420],
      ['carciofi', 'aux artichauts romains', 'ai carciofi romani', 'cœurs d’artichauts', 520],
      ['funghi', 'aux cèpes', 'ai funghi porcini', 'cèpes', 400],
      ['zucca', 'à la courge de Mantoue', 'alla zucca mantovana', 'courge de Mantoue', 650],
      ['pesto', 'au pesto, haricots verts et pommes de terre', 'al pesto con fagiolini e patate', 'pesto génois', 220, 'g', undefined, [], [['haricots verts', 320, 'g'], ['pommes de terre', 360, 'g']]],
      ['mare', 'aux fruits de mer', 'ai frutti di mare', 'fruits de mer', 620],
      ['melanzane', 'aux aubergines rôties', 'alle melanzane arrostite', 'aubergines', 680],
    ), prepTime: 45, cookTime: 48, difficulty: 'Intermédiaire', calories: 610, protein: 25,
  }),
  italianFamily({
    key: 'risotto', title: 'Risotto italien', nativeTitle: 'Risotto italiano', region: 'Lombardie, Piémont et Vénétie', style: 'Riz nacré et mantecato', category: 'Riz crémeux',
    context: 'Dans le nord de l’Italie, le riz riche en amidon est nacré, mouillé progressivement puis mantecato hors du feu pour obtenir une texture fluide dite all’onda.',
    baseIngredients: italianIngredients(['riz Carnaroli', 360, 'g'], ['bouillon de légumes', 1.25, 'l'], ['oignons', 120, 'g'], ['vin blanc sec', 140, 'ml'], ['beurre', 70, 'g'], ['Parmigiano Reggiano', 100, 'g'], ['huile d’olive', 35, 'ml'], ['sel fin', 7, 'g']),
    technique: 'Nacrer le riz, ajouter le bouillon chaud louche après louche puis réaliser la mantecatura hors du feu pour garder un grain ferme dans une crème souple.',
    service: 'Étaler aussitôt dans des assiettes chaudes et servir all’onda, avant que le riz ne continue à absorber son liquide.',
    variants: italianVariants(
      ['milanese', 'à la milanaise au safran', 'alla milanese', 'safran', 0.7, 'g'],
      ['porcini', 'aux cèpes du Piémont', 'ai funghi porcini', 'cèpes', 380],
      ['radicchio', 'au radicchio et Amarone', 'al radicchio e Amarone', 'radicchio de Trévise', 360],
      ['mare', 'aux fruits de mer', 'ai frutti di mare', 'fruits de mer', 560],
      ['zucca', 'à la courge de Mantoue', 'alla zucca mantovana', 'courge de Mantoue', 560],
      ['asparagi', 'aux asperges vertes', 'agli asparagi', 'asperges vertes', 480],
      ['barolo', 'au Barolo', 'al Barolo', 'vin Barolo', 280, 'ml'],
      ['limone', 'au citron d’Amalfi', 'al limone di Amalfi', 'citron d’Amalfi', 2, 'pièces'],
      ['nero-seppia', 'noir à l’encre de seiche', 'al nero di seppia', 'encre de seiche', 36, 'g'],
      ['gorgonzola', 'au gorgonzola et aux poires', 'al gorgonzola e pere', 'gorgonzola', 180],
    ), prepTime: 18, cookTime: 24, batchable: false, leftoverFriendly: false, calories: 520, protein: 15,
  }),
  italianFamily({
    key: 'ossobuco', title: 'Ossobuco mijoté', nativeTitle: 'Ossobuco', region: 'Milan et Lombardie', style: 'Jarret de veau braisé', category: 'Viandes mijotées',
    context: 'L’ossobuco milanais est une tranche épaisse de jarret de veau avec son os à moelle, cuite lentement puis réveillée par la gremolata de persil, ail et citron.',
    baseIngredients: italianIngredients(['rouelles de jarret de veau', 1.2, 'kg'], ['farine de blé', 65, 'g'], ['oignons', 180, 'g'], ['carottes', 180, 'g'], ['céleri branche', 120, 'g'], ['vin blanc sec', 220, 'ml'], ['bouillon de veau', 650, 'ml'], ['huile d’olive', 55, 'ml']),
    technique: 'Fariner légèrement les rouelles, les colorer sans brûler la farine puis braiser à couvert jusqu’à une viande tendre qui reste attachée à l’os.',
    service: 'Napper de jus réduit, ajouter la finition de la variante au dernier instant puis servir les rouelles bien chaudes.',
    variants: italianVariants(
      ['gremolata', 'à la gremolata classique', 'alla gremolata classica', 'persil plat', 45, 'g', undefined, [], [['zeste de citron', 15, 'g'], ['ail', 12, 'g']], 'Hacher très finement le persil plat, le zeste de citron et l’ail juste avant le service; parsemer cette gremolata crue sur l’ossobuco chaud sans la cuire.'],
      ['risotto', 'avec risotto au safran', 'con risotto allo zafferano', 'riz Carnaroli', 320, 'g', undefined, [], [['bouillon de légumes', 900, 'ml'], ['beurre', 55, 'g'], ['Parmigiano Reggiano', 80, 'g'], ['safran', 0.5, 'g']], 'Préparer à part le risotto avec le riz Carnaroli, le bouillon chaud et le safran, puis réaliser la mantecatura au beurre et au Parmigiano Reggiano juste avant de servir avec l’ossobuco.'],
      ['pomodoro', 'à la tomate', 'al pomodoro', 'tomates concassées', 420],
      ['piselli', 'aux petits pois', 'con piselli', 'petits pois', 380],
      ['porcini', 'aux cèpes', 'ai funghi porcini', 'cèpes', 300],
      ['carciofi', 'aux artichauts', 'ai carciofi', 'artichauts', 420],
      ['limone', 'au citron et persil', 'al limone e prezzemolo', 'citron non traité', 2, 'pièces', undefined, [], [['persil plat', 40, 'g']]],
      ['vino-bianco', 'au vin blanc lombard', 'al vino bianco lombardo', 'vin blanc lombard', 280, 'ml', undefined, ['vin blanc sec']],
      ['polenta', 'avec polenta crémeuse', 'con polenta morbida', 'farine de maïs', 220, 'g', undefined, [], [['eau', 850, 'ml'], ['sel fin', 6, 'g'], ['beurre', 45, 'g'], ['Parmigiano Reggiano', 50, 'g']], 'Verser la farine de maïs en pluie dans l’eau frémissante avec les 6 g de sel, remuer jusqu’à cuisson complète puis incorporer le beurre et le Parmigiano hors du feu pour obtenir une polenta souple à servir avec l’ossobuco.'],
      ['salvia', 'à la sauge et au beurre', 'al burro e salvia', 'sauge fraîche', 28, 'g', undefined, [], [['beurre', 80, 'g']]],
    ), prepTime: 28, cookTime: 110, difficulty: 'Intermédiaire', budget: 'Généreux', calories: 590, protein: 45,
  }),
  italianFamily({
    key: 'saltimbocca', title: 'Saltimbocca poêlés', nativeTitle: 'Saltimbocca', region: 'Rome et Latium', style: 'Escalopes minute à la sauge', category: 'Viandes poêlées',
    context: 'Les saltimbocca alla romana réunissent veau, prosciutto crudo et sauge, maintenus ensemble puis déglacés rapidement pour préserver leur moelleux.',
    baseIngredients: italianIngredients(['escalopes de veau', 720, 'g'], ['prosciutto crudo', 180, 'g'], ['sauge fraîche', 24, 'g'], ['farine de blé', 45, 'g'], ['beurre', 65, 'g'], ['vin blanc sec', 180, 'ml'], ['poivre noir', 4, 'g']),
    technique: 'Aplatir sans déchirer, fixer jambon et sauge, saisir brièvement puis déglacer afin de créer une sauce courte sans surcuire la viande.',
    service: 'Servir immédiatement avec le jus de poêle et goûter le prosciutto avant de rectifier éventuellement l’assaisonnement.',
    variants: italianVariants(
      ['romana', 'à la romaine classique', 'alla romana classica', 'prosciutto di Parma', 180, 'g', undefined, ['prosciutto crudo']],
      ['marsala', 'au Marsala sec', 'al Marsala secco', 'Marsala sec', 160, 'ml', undefined, ['vin blanc sec']],
      ['limone', 'au citron', 'al limone', 'citron', 2, 'pièces'],
      ['carciofi', 'aux artichauts', 'con carciofi', 'artichauts poivrade', 420],
      ['radicchio', 'au radicchio', 'con radicchio', 'radicchio', 320],
      ['funghi', 'aux champignons', 'ai funghi', 'champignons bruns', 360],
      ['mozzarella', 'à la mozzarella', 'con mozzarella', 'mozzarella', 220],
      ['pollo', 'de poulet à la romaine', 'di pollo alla romana', 'escalopes de poulet', 720, 'g', undefined, ['escalopes de veau']],
      ['tacchino', 'de dinde à la sauge', 'di tacchino alla salvia', 'escalopes de dinde', 720, 'g', undefined, ['escalopes de veau']],
      ['rosmarino', 'au romarin et vin blanc', 'al rosmarino e vino bianco', 'romarin frais', 24, 'g'],
    ), prepTime: 22, cookTime: 14, batchable: false, leftoverFriendly: false, calories: 480, protein: 43,
  }),
  italianFamily({
    key: 'parmigiana-melanzane', title: 'Parmigiana d’aubergines', nativeTitle: 'Parmigiana di melanzane', region: 'Campanie, Sicile et Italie méridionale', style: 'Aubergines gratinées en couches', category: 'Gratins de légumes',
    context: 'La parmigiana superpose aubergines, sauce tomate, basilic et fromage; les maisons du Sud débattent volontiers de la friture, du passage au four et du fromage idéal.',
    baseIngredients: italianIngredients(['aubergines', 1.2, 'kg'], ['tomates pelées', 850, 'g'], ['mozzarella', 380, 'g'], ['Parmigiano Reggiano', 160, 'g'], ['basilic frais', 35, 'g'], ['huile d’olive', 90, 'ml'], ['ail', 18, 'g'], ['sel fin', 10, 'g']),
    technique: 'Dégorger si nécessaire, frire ou rôtir les aubergines, égoutter soigneusement puis monter des couches fines pour éviter un gratin aqueux.',
    service: 'Laisser tiédir vingt minutes, découper proprement et finir avec quelques feuilles de basilic frais.',
    variants: italianVariants(
      ['napoletana', 'napolitaine frite', 'napoletana fritta', 'aubergines frites', 700],
      ['siciliana', 'sicilienne au caciocavallo', 'siciliana al caciocavallo', 'caciocavallo', 220],
      ['forno', 'aux aubergines rôties', 'con melanzane al forno', 'aubergines rôties', 720],
      ['provola', 'à la provola fumée', 'con provola affumicata', 'provola fumée', 240],
      ['pecorino', 'au pecorino', 'al pecorino', 'pecorino', 180],
      ['zucchine', 'aux courgettes', 'di zucchine', 'courgettes', 900],
      ['carciofi', 'aux artichauts', 'di carciofi', 'cœurs d’artichauts', 720],
      ['bianca', 'blanche sans tomate', 'bianca senza pomodoro', 'béchamel', 620, 'ml', undefined, ['tomates pelées']],
      ['bufala', 'à la mozzarella di bufala', 'con mozzarella di bufala', 'mozzarella di bufala', 320],
      ['menta', 'sicilienne à la menthe', 'siciliana alla menta', 'menthe fraîche', 28, 'g'],
    ), prepTime: 42, cookTime: 48, difficulty: 'Intermédiaire', calories: 490, protein: 21,
  }),
  italianFamily({
    key: 'pasta-alla-norma', title: 'Pâtes alla Norma', nativeTitle: 'Pasta alla Norma', region: 'Catane et Sicile orientale', style: 'Pâtes siciliennes à l’aubergine', category: 'Pâtes sèches en sauce',
    context: 'Associée à Catane et au nom de l’opéra de Bellini, la pasta alla Norma marie tomate, aubergine frite, basilic et ricotta salata râpée.',
    baseIngredients: italianIngredients(['pâtes de blé dur', 420, 'g'], ['aubergines', 720, 'g'], ['tomates pelées', 720, 'g'], ['ricotta salata', 150, 'g'], ['basilic frais', 30, 'g'], ['ail', 16, 'g'], ['huile d’olive', 90, 'ml'], ['sel fin', 9, 'g']),
    technique: 'Frire ou rôtir les aubergines séparément, réduire la tomate puis unir pâtes et sauce avec un peu d’eau de cuisson avant la ricotta salata.',
    service: 'Dresser très chaud, répartir les aubergines sans les écraser et râper la ricotta salata au dernier moment.',
    variants: italianVariants(
      ['maccheroni', 'aux maccheroni de Catane', 'con maccheroni catanesi', 'maccheroni', 420],
      ['rigatoni', 'aux rigatoni', 'con rigatoni', 'rigatoni', 420],
      ['spaghetti', 'aux spaghetti', 'con spaghetti', 'spaghetti', 420],
      ['melanzane-fritte', 'aux aubergines frites', 'con melanzane fritte', 'aubergines frites', 520],
      ['melanzane-forno', 'aux aubergines rôties', 'con melanzane al forno', 'aubergines rôties', 520],
      ['pomodorini', 'aux tomates cerises', 'con pomodorini', 'tomates cerises', 460],
      ['menta', 'à la menthe sicilienne', 'alla menta siciliana', 'menthe fraîche', 24, 'g'],
      ['peperoncino', 'au piment frais', 'al peperoncino fresco', 'piment rouge frais', 24, 'g'],
      ['ricotta-infornata', 'à la ricotta infornata', 'con ricotta infornata', 'ricotta infornata', 160],
      ['mandorle', 'aux amandes siciliennes', 'alle mandorle siciliane', 'amandes grillées', 90],
    ), prepTime: 25, cookTime: 32, calories: 560, protein: 18,
  }),
  italianFamily({
    key: 'spaghetti-vongole', title: 'Spaghetti aux palourdes', nativeTitle: 'Spaghetti alle vongole', region: 'Naples et littoral campanien', style: 'Pâtes marines en sauce courte', category: 'Pâtes aux coquillages',
    context: 'Sur le golfe de Naples, les palourdes s’ouvrent à feu vif avec ail, huile et vin; leur eau filtrée émulsionne les spaghetti sans crème.',
    baseIngredients: italianIngredients(['spaghetti de blé dur', 420, 'g'], ['palourdes', 1.2, 'kg'], ['ail', 22, 'g'], ['huile d’olive', 85, 'ml'], ['vin blanc sec', 160, 'ml'], ['persil plat', 42, 'g'], ['piment rouge', 8, 'g'], ['sel fin', 6, 'g']),
    technique: 'Faire dégorger les palourdes, les ouvrir rapidement, filtrer leur jus puis terminer les pâtes dans cette eau en créant une émulsion brillante.',
    service: 'Ajouter les coquillages et le persil à la toute fin, servir immédiatement et retirer toute coquille restée fermée.',
    variants: italianVariants(
      ['bianco', 'en blanc napolitain', 'in bianco alla napoletana', 'palourdes veraci', 1.2, 'kg', undefined, ['palourdes']],
      ['rosso', 'en rouge aux tomates cerises', 'in rosso con pomodorini', 'tomates cerises', 360],
      ['bottarga', 'à la bottarga', 'con bottarga', 'bottarga de mulet', 70],
      ['cozze', 'aux palourdes et moules', 'con vongole e cozze', 'moules', 700],
      ['fasolari', 'aux fasolari', 'con fasolari', 'coques fasolari', 760],
      ['limone', 'au citron de Sorrente', 'al limone di Sorrento', 'citron de Sorrente', 2, 'pièces'],
      ['peperoncino', 'au peperoncino calabrais', 'al peperoncino calabrese', 'piment calabrais', 16, 'g', undefined, ['piment rouge']],
      ['prezzemolo', 'au persil généreux', 'al prezzemolo', 'persil plat', 55, 'g'],
      ['zucchine', 'aux courgettes', 'con zucchine', 'courgettes', 380],
      ['lupini', 'aux petites palourdes lupini', 'con vongole lupini', 'petites palourdes lupini', 1.2, 'kg', undefined, ['palourdes']],
    ), prepTime: 35, cookTime: 18, batchable: false, leftoverFriendly: false, budget: 'Généreux', calories: 540, protein: 31,
  }),
  italianFamily({
    key: 'orecchiette-cime-rapa', title: 'Orecchiette aux pousses de navet', nativeTitle: 'Orecchiette con le cime di rapa', region: 'Bari et Pouilles', style: 'Pâtes pugliesi aux légumes amers', category: 'Pâtes régionales',
    context: 'Dans les Pouilles, les orecchiette retiennent l’émulsion d’huile, d’ail et de cime di rapa; anchois et chapelure frite peuvent renforcer le contraste salin et croquant.',
    baseIngredients: italianIngredients(['orecchiette de blé dur', 420, 'g'], ['pousses de navet', 850, 'g'], ['ail', 20, 'g'], ['huile d’olive', 90, 'ml'], ['piment rouge', 8, 'g'], ['sel fin', 8, 'g']),
    technique: 'Blanchir les pousses dans l’eau des pâtes, les sauter avec l’ail puis finir les orecchiette dans la poêle pour lier l’amidon à l’huile.',
    service: 'Servir sans attendre, avec la garniture choisie et un filet d’huile des Pouilles; le légume doit rester franc et légèrement amer.',
    variants: italianVariants(
      ['baresi', 'à la manière de Bari', 'alla barese', 'anchois', 55],
      ['mollica', 'à la chapelure frite', 'con mollica fritta', 'chapelure de pain', 95],
      ['salsiccia', 'à la saucisse pugliese', 'con salsiccia pugliese', 'saucisse de porc', 360],
      ['pomodorini', 'aux tomates cerises', 'con pomodorini', 'tomates cerises', 360],
      ['broccoli', 'aux brocolis', 'con broccoli', 'brocolis', 720],
      ['ricotta-forte', 'à la ricotta forte', 'con ricotta forte', 'ricotta forte', 100],
      ['olive', 'aux olives des Pouilles', 'con olive pugliesi', 'olives noires', 180],
      ['capperi', 'aux câpres', 'con capperi', 'câpres au sel', 55],
      ['peperone-crusco', 'au peperone crusco', 'con peperone crusco', 'poivrons cruschi', 80],
      ['fave', 'aux fèves fraîches', 'con fave fresche', 'fèves fraîches', 420],
    ), prepTime: 22, cookTime: 23, calories: 510, protein: 17,
  }),
  italianFamily({
    key: 'ribollita', title: 'Ribollita toscane', nativeTitle: 'Ribollita toscana', region: 'Florence, Arezzo et Toscane', style: 'Soupe paysanne réchauffée', category: 'Soupes de pain et légumes',
    context: 'La ribollita transforme pain toscan rassis, haricots cannellini, cavolo nero et légumes en une soupe dense, meilleure après un repos puis une seconde cuisson.',
    baseIngredients: italianIngredients(['haricots cannellini cuits', 620, 'g'], ['cavolo nero', 480, 'g'], ['pain toscan rassis', 360, 'g'], ['carottes', 220, 'g'], ['céleri branche', 150, 'g'], ['oignons', 220, 'g'], ['tomates pelées', 420, 'g'], ['huile d’olive', 80, 'ml']),
    technique: 'Cuire les légumes et haricots longuement, alterner avec le pain, laisser reposer puis réchauffer jusqu’à obtenir une soupe épaisse mais encore moelleuse.',
    service: 'Servir très chaud avec une huile toscane poivrée et, selon l’usage local, un oignon rouge cru émincé.',
    variants: italianVariants(
      ['fiorentina', 'florentine au cavolo nero', 'fiorentina al cavolo nero', 'cavolo nero', 360],
      ['aretina', 'd’Arezzo aux blettes', 'aretina con bietole', 'blettes', 420],
      ['senese', 'siennoise au chou de Savoie', 'senese con verza', 'chou de Savoie', 420],
      ['cipolla', 'à l’oignon rouge', 'con cipolla rossa', 'oignon rouge', 220],
      ['farro', 'à l’épeautre', 'con farro', 'épeautre', 240],
      ['zucca', 'à la courge', 'con zucca', 'courge', 420],
      ['porri', 'aux poireaux', 'con porri', 'poireaux', 340],
      ['patate', 'aux pommes de terre', 'con patate', 'pommes de terre', 440],
      ['rosmarino', 'au romarin', 'al rosmarino', 'romarin frais', 22, 'g'],
      ['peperoncino', 'au piment toscan', 'al peperoncino toscano', 'piment rouge', 14, 'g'],
    ), prepTime: 28, cookTime: 75, budget: 'Petit', calories: 390, protein: 16,
  }),
  italianFamily({
    key: 'pappa-pomodoro', title: 'Pappa à la tomate', nativeTitle: 'Pappa al pomodoro', region: 'Toscane', style: 'Soupe épaisse de pain', category: 'Cuisine de récupération',
    context: 'La pappa al pomodoro est une préparation toscane essentielle où pain non salé, tomate, ail, basilic et huile deviennent une crème rustique sans être mixés.',
    baseIngredients: italianIngredients(['pain toscan rassis', 420, 'g'], ['tomates mûres', 1.1, 'kg'], ['bouillon de légumes', 800, 'ml'], ['ail', 24, 'g'], ['basilic frais', 40, 'g'], ['huile d’olive', 95, 'ml'], ['sel fin', 8, 'g'], ['poivre noir', 4, 'g']),
    technique: 'Détremper le pain dans la tomate et le bouillon, travailler à la cuillère jusqu’à une texture irrégulière puis laisser reposer avant de réchauffer.',
    service: 'Servir chaude ou tiède avec une huile d’olive fruitée, du basilic déchiré et la garniture de la variante.',
    variants: italianVariants(
      ['fiorentina', 'florentine classique', 'fiorentina classica', 'basilic frais', 35, 'g'],
      ['pomodori-arrosto', 'aux tomates rôties', 'con pomodori arrostiti', 'tomates rôties', 650],
      ['aglio', 'à l’ail nouveau', 'all’aglio novello', 'ail nouveau', 45, 'g'],
      ['peperoncino', 'au piment', 'al peperoncino', 'piment rouge', 14, 'g'],
      ['cipolla', 'à l’oignon rouge', 'con cipolla rossa', 'oignon rouge', 220],
      ['olive', 'aux olives noires', 'con olive nere', 'olives noires', 170],
      ['capperi', 'aux câpres', 'con capperi', 'câpres', 55],
      ['pecorino', 'au pecorino toscan', 'al pecorino toscano', 'pecorino toscan', 130],
      ['fagioli', 'aux cannellini', 'con cannellini', 'haricots cannellini', 360],
      ['estate', 'estivale servie tiède', 'estiva servita tiepida', 'tomates cerises', 380],
    ), prepTime: 18, cookTime: 40, budget: 'Petit', calories: 350, protein: 10,
  }),
  italianFamily({
    key: 'polenta', title: 'Polenta du Nord', nativeTitle: 'Polenta del Nord', region: 'Lombardie, Piémont, Vénétie et Vallée d’Aoste', style: 'Semoule de maïs longuement cuite', category: 'Plats de maïs',
    context: 'La polenta accompagne depuis des siècles les cuisines alpines et padanes; souple, grillée ou enrichie de fromage, elle change nettement d’une vallée à l’autre.',
    baseIngredients: italianIngredients(['farine de maïs pour polenta', 420, 'g'], ['eau', 1.7, 'l'], ['sel fin', 10, 'g'], ['huile d’olive', 35, 'ml'], ['poivre noir', 4, 'g'], ['herbes fraîches', 30, 'g']),
    technique: 'Verser la farine en pluie dans l’eau frémissante, remuer sans cesse au départ puis cuire lentement jusqu’à ce que la masse se détache du chaudron.',
    service: 'Servir souple à la louche ou étaler puis griller, en ajoutant la garniture régionale bien chaude juste avant de passer à table.',
    variants: italianVariants(
      ['concia', 'concia valdôtaine', 'concia valdostana', 'fontina', 260],
      ['taragna', 'taragna de Valteline', 'taragna valtellinese', 'farine de sarrasin', 180],
      ['funghi', 'aux cèpes', 'ai funghi porcini', 'cèpes', 420],
      ['salsiccia', 'à la saucisse', 'con salsiccia', 'saucisse de porc', 480],
      ['brasato', 'au bœuf braisé', 'con brasato di manzo', 'bœuf braisé', 620],
      ['baccala', 'à la morue vénitienne', 'con baccalà veneto', 'morue dessalée', 560],
      ['gorgonzola', 'au gorgonzola', 'al gorgonzola', 'gorgonzola', 220],
      ['schiz', 'au fromage schiz', 'con formaggio schiz', 'fromage schiz', 240],
      ['grigliata', 'grillée aux herbes', 'grigliata alle erbe', 'romarin et sauge', 35, 'g'],
      ['pomodoro', 'à la tomate et parmesan', 'al pomodoro e parmigiano', 'sauce tomate', 420],
    ), prepTime: 12, cookTime: 55, budget: 'Petit', calories: 430, protein: 12,
  }),
  italianFamily({
    key: 'canederli', title: 'Canederli du Trentin', nativeTitle: 'Canederli trentini', region: 'Trentin-Haut-Adige', style: 'Boulettes de pain alpines', category: 'Plats de pain en bouillon',
    context: 'Issus de la cuisine alpine germanophone et italophone, les canederli valorisent le pain rassis avec lait, œufs, herbes et garnitures avant pochage dans le bouillon.',
    baseIngredients: italianIngredients(['pain rassis', 520, 'g'], ['lait entier', 480, 'ml'], ['œufs', 4, 'pièces'], ['farine de blé', 80, 'g'], ['oignons', 150, 'g'], ['persil plat', 36, 'g'], ['bouillon de légumes', 1.4, 'l'], ['beurre', 55, 'g']),
    technique: 'Hydrater le pain sans le réduire en purée, façonner des boulettes fermes avec les mains humides puis les pocher à frémissement sans les casser.',
    service: 'Servir en bouillon clair ou égouttés, puis répartir uniquement la garniture indiquée pour la variante.',
    variants: italianVariants(
      ['speck', 'au speck', 'allo speck', 'speck du Haut-Adige', 260],
      ['formaggio', 'au fromage alpin', 'al formaggio alpino', 'fromage alpin', 240],
      ['spinaci', 'aux épinards', 'agli spinaci', 'épinards', 360],
      ['barbabietola', 'à la betterave', 'alla barbabietola', 'betteraves cuites', 340],
      ['fegato', 'au foie', 'al fegato', 'foie de veau', 320],
      ['ortica', 'aux orties', 'alle ortiche', 'jeunes orties', 280],
      ['funghi', 'aux champignons', 'ai funghi', 'champignons de montagne', 360],
      ['grano-saraceno', 'au sarrasin', 'al grano saraceno', 'farine de sarrasin', 160],
      ['erbe', 'aux herbes alpines', 'alle erbe alpine', 'herbes alpines', 55, 'g'],
      ['brodo', 'classiques en bouillon', 'classici in brodo', 'bouillon de bœuf', 1.2, 'l', undefined, ['bouillon de légumes']],
    ), prepTime: 32, cookTime: 28, calories: 460, protein: 20,
  }),
  italianFamily({
    key: 'frico', title: 'Frico frioulan', nativeTitle: 'Frico friulano', region: 'Frioul-Vénétie Julienne', style: 'Galette de fromage et pommes de terre', category: 'Spécialités alpines poêlées',
    context: 'Le frico du Frioul transforme le Montasio en galette dorée, parfois croustillante et parfois moelleuse avec pommes de terre et oignons.',
    baseIngredients: italianIngredients(['pommes de terre', 850, 'g'], ['fromage Montasio', 480, 'g'], ['oignons', 180, 'g'], ['huile d’olive', 45, 'ml'], ['poivre noir', 4, 'g'], ['sel fin', 6, 'g']),
    technique: 'Cuire les pommes de terre et oignons, incorporer le Montasio puis dorer la galette sur les deux faces jusqu’à une croûte nette et un cœur fondant.',
    service: 'Servir brûlant en quartiers afin de conserver la croûte dorée et le cœur fondant de la galette.',
    variants: italianVariants(
      ['morbido', 'moelleux traditionnel', 'morbido tradizionale', 'Montasio affiné', 260],
      ['porri', 'moelleux aux poireaux', 'morbido con porri', 'poireaux', 360],
      ['cipolla', 'aux oignons', 'con cipolla', 'oignons doux', 260],
      ['speck', 'au speck', 'con speck', 'speck', 220],
      ['salsiccia', 'à la saucisse frioulane', 'con salsiccia friulana', 'saucisse frioulane', 340],
      ['funghi', 'aux champignons', 'ai funghi', 'champignons', 360],
      ['erbe', 'aux herbes de montagne', 'alle erbe di montagna', 'herbes de montagne', 42, 'g'],
      ['polenta', 'avec polenta jaune', 'con polenta gialla', 'polenta jaune', 520],
      ['radicchio', 'au radicchio', 'con radicchio', 'radicchio', 300],
      ['pere', 'aux poires et Montasio', 'con pere e Montasio', 'poires fermes', 280],
    ), prepTime: 25, cookTime: 34, calories: 590, protein: 27,
  }),
  italianFamily({
    key: 'risi-bisi', title: 'Riz aux petits pois vénitien', nativeTitle: 'Risi e bisi', region: 'Venise et Vénétie', style: 'Riz souple entre soupe et risotto', category: 'Riz régional',
    context: 'Risi e bisi, plat printanier de la Vénétie, doit rester plus souple qu’un risotto; les cosses des pois peuvent parfumer le bouillon.',
    baseIngredients: italianIngredients(['riz Vialone Nano', 360, 'g'], ['petits pois frais', 620, 'g'], ['bouillon de légumes', 1.25, 'l'], ['oignons', 140, 'g'], ['beurre', 70, 'g'], ['Parmigiano Reggiano', 95, 'g'], ['persil plat', 30, 'g'], ['huile d’olive', 35, 'ml']),
    technique: 'Préparer un bouillon avec les cosses, cuire riz et pois ensemble puis maintenir une consistance souple, presque de soupe, avant la mantecatura.',
    service: 'Servir immédiatement dans des assiettes creuses avec persil et fromage, sans laisser le riz se figer.',
    variants: italianVariants(
      ['veneziana', 'vénitien classique', 'alla veneziana classica', 'petits pois de Lumignano', 420],
      ['pancetta', 'à la pancetta', 'con pancetta', 'pancetta', 180],
      ['prosciutto', 'au jambon cru', 'con prosciutto crudo', 'prosciutto crudo', 170],
      ['menta', 'à la menthe fraîche', 'alla menta fresca', 'menthe fraîche', 28, 'g'],
      ['asparagi', 'aux asperges', 'con asparagi', 'asperges vertes', 420],
      ['fave', 'aux fèves', 'con fave', 'fèves fraîches', 380],
      ['zucchine', 'aux courgettes', 'con zucchine', 'courgettes', 420],
      ['gamberi', 'aux crevettes de lagune', 'con gamberi di laguna', 'crevettes', 380],
      ['zafferano', 'au safran', 'allo zafferano', 'safran', 0.6, 'g'],
      ['limone', 'au citron', 'al limone', 'citron', 2, 'pièces'],
    ), prepTime: 22, cookTime: 26, batchable: false, leftoverFriendly: false, calories: 470, protein: 17,
  }),
  italianFamily({
    key: 'trofie-pesto', title: 'Trofie au pesto', nativeTitle: 'Trofie al pesto', region: 'Gênes et Ligurie', style: 'Pâtes torsadées au basilic', category: 'Pâtes ligures',
    context: 'Le pesto génois traditionnel pile basilic, ail, pignons, fromages et huile au mortier; les trofie sont souvent cuites avec pommes de terre et haricots verts.',
    baseIngredients: italianIngredients(['trofie de blé dur', 420, 'g'], ['basilic génois', 90, 'g'], ['pignons de pin', 70, 'g'], ['Parmigiano Reggiano', 80, 'g'], ['pecorino sardo', 45, 'g'], ['ail', 14, 'g'], ['huile d’olive ligure', 150, 'ml'], ['sel fin', 7, 'g']),
    technique: 'Piler le pesto sans chauffer le basilic, détendre avec l’eau amidonnée puis enrober les trofie hors du feu pour préserver couleur et parfum.',
    service: 'Servir aussitôt, sans réchauffer directement le pesto, avec quelques pignons et une feuille de basilic.',
    variants: italianVariants(
      ['genovese', 'génoises classiques', 'alla genovese classica', 'basilic génois', 65, 'g'],
      ['patate-fagiolini', 'avec pommes de terre et haricots verts', 'con patate e fagiolini', 'haricots verts', 360],
      ['noci', 'au pesto de noix', 'al pesto di noci', 'noix', 130],
      ['rucola', 'au pesto de roquette', 'al pesto di rucola', 'roquette', 120],
      ['pomodori-secchi', 'aux tomates séchées', 'con pomodori secchi', 'tomates séchées', 140],
      ['prescinseua', 'à la prescinsêua', 'con prescinsêua', 'prescinsêua', 180],
      ['limone', 'au citron ligure', 'al limone ligure', 'citron ligure', 2, 'pièces'],
      ['mandorle', 'aux amandes', 'alle mandorle', 'amandes', 120],
      ['zucchine', 'aux courgettes', 'con zucchine', 'courgettes', 380],
      ['fave', 'aux fèves et pecorino', 'con fave e pecorino', 'fèves fraîches', 380],
    ), prepTime: 24, cookTime: 16, batchable: false, leftoverFriendly: false, calories: 590, protein: 19,
  }),
  italianFamily({
    key: 'malloreddus', title: 'Malloreddus sardes', nativeTitle: 'Malloreddus', region: 'Sardaigne', style: 'Petites pâtes rainurées au safran', category: 'Pâtes sardes',
    context: 'Les malloreddus, parfois appelés gnocchetti sardi, sont des pâtes de semoule rainurées; la version campidanese les associe à saucisse, tomate, safran et pecorino sardo.',
    baseIngredients: italianIngredients(['malloreddus de semoule', 440, 'g'], ['tomates pelées', 650, 'g'], ['oignons', 140, 'g'], ['huile d’olive', 60, 'ml'], ['pecorino sardo', 120, 'g'], ['safran', 0.5, 'g'], ['basilic frais', 25, 'g'], ['sel fin', 8, 'g']),
    technique: 'Réduire la sauce jusqu’à ce qu’elle accroche aux rainures, cuire les malloreddus al dente puis les lier avec pecorino et eau de cuisson.',
    service: 'Servir très chaud avec pecorino sardo râpé et la garniture régionale répartie régulièrement.',
    variants: italianVariants(
      ['campidanese', 'à la campidanese', 'alla campidanese', 'saucisse sarde', 420],
      ['zafferano', 'au safran', 'allo zafferano', 'safran sarde', 0.8, 'g', undefined, ['safran']],
      ['pecorino', 'au pecorino sardo', 'al pecorino sardo', 'pecorino sardo', 180],
      ['cinghiale', 'au sanglier', 'al cinghiale', 'sanglier mijoté', 480],
      ['agnello', 'à l’agneau', 'all’agnello', 'agneau', 480],
      ['carciofi', 'aux artichauts sardes', 'ai carciofi sardi', 'artichauts épineux sardes', 420],
      ['funghi', 'aux champignons', 'ai funghi', 'champignons', 380],
      ['melanzane', 'aux aubergines', 'alle melanzane', 'aubergines', 440],
      ['tonno', 'au thon et câpres', 'al tonno e capperi', 'thon à l’huile égoutté', 320, 'g', undefined, [], [['câpres', 60, 'g']]],
      ['pomodorini', 'aux tomates cerises', 'ai pomodorini', 'tomates cerises', 420],
    ), prepTime: 22, cookTime: 32, calories: 560, protein: 21,
  }),
  italianFamily({
    key: 'arrosticini', title: 'Arrosticini des Abruzzes', nativeTitle: 'Arrosticini abruzzesi', region: 'Abruzzes', style: 'Brochettes grillées au charbon', category: 'Grillades pastorales',
    context: 'Les arrosticini abruzzesi sont de fines brochettes de viande ovine coupée en petits cubes, grillées sur une canalina étroite et servies avec pain huilé.',
    baseIngredients: italianIngredients(['viande de mouton', 1.1, 'kg'], ['huile d’olive', 75, 'ml'], ['pain rustique', 420, 'g'], ['ail', 18, 'g'], ['romarin frais', 22, 'g'], ['sel fin', 10, 'g'], ['poivre noir', 5, 'g']),
    technique: 'Mélanger l’huile avec l’ail finement haché et le romarin, enrober légèrement la viande puis laisser parfumer; couper des cubes réguliers en alternant maigre et gras, les serrer sur les brochettes et griller très près des braises en tournant souvent.',
    service: 'Servir directement dans un bouquet de papier avec pain bruschetté, huile et sel, pendant que la graisse est encore chaude.',
    variants: italianVariants(
      ['pecora', 'classiques de brebis', 'classici di pecora', 'viande de brebis', 1.1, 'kg', undefined, ['viande de mouton']],
      ['castrato', 'de mouton castré', 'di castrato', 'viande de mouton castré', 1.1, 'kg', undefined, ['viande de mouton']],
      ['fegato', 'au foie et oignon', 'di fegato e cipolla', 'foie de mouton', 900, 'g', undefined, ['viande de mouton'], [['oignon rouge', 220, 'g']]],
      ['piccanti', 'au piment des Abruzzes', 'piccanti abruzzesi', 'piment rouge', 18, 'g'],
      ['rosmarino', 'au romarin', 'al rosmarino', 'romarin frais', 30, 'g'],
      ['aglio', 'à l’ail', 'all’aglio', 'ail', 35, 'g'],
      ['limone', 'au citron', 'al limone', 'citron', 2, 'pièces'],
      ['pane-unto', 'avec pane unto', 'con pane unto', 'pain grillé huilé', 480, 'g', undefined, ['pain rustique']],
      ['verdure', 'avec légumes grillés', 'con verdure grigliate', 'légumes grillés', 620],
      ['cipolla', 'à l’oignon rouge', 'alla cipolla rossa', 'oignon rouge', 260],
    ), prepTime: 35, cookTime: 14, budget: 'Moyen', batchable: false, leftoverFriendly: false, calories: 620, protein: 48,
  }),
  italianFamily({
    key: 'cotoletta-milanese', title: 'Côtelette à la milanaise', nativeTitle: 'Cotoletta alla milanese', region: 'Milan et Lombardie', style: 'Côte de veau panée au beurre', category: 'Viandes panées',
    context: 'La cotoletta milanese classique conserve l’os, reçoit œuf et chapelure puis cuit au beurre clarifié; elle se distingue par une croûte sèche et dorée.',
    baseIngredients: italianIngredients(['côtes de veau avec os', 1.1, 'kg'], ['œufs', 4, 'pièces'], ['chapelure de pain', 260, 'g'], ['farine de blé', 90, 'g'], ['beurre clarifié', 220, 'g'], ['citron', 2, 'pièces'], ['sel fin', 9, 'g']),
    technique: 'Aplatir selon l’épaisseur recherchée, paner sans tasser puis cuire au beurre clarifié jusqu’à une croûte régulière et une viande encore juteuse.',
    service: 'Égoutter brièvement, saler après cuisson et servir aussitôt avec la finition indiquée pour la variante.',
    variants: italianVariants(
      ['osso', 'classique avec os', 'classica con l’osso', 'côte de veau épaisse', 1.1, 'kg', undefined, ['côtes de veau avec os']],
      ['orecchia-elefante', 'fine en oreille d’éléphant', 'a orecchia d’elefante', 'escalopes de veau fines', 720, 'g', undefined, ['côtes de veau avec os']],
      ['burro-chiarificato', 'au beurre clarifié', 'al burro chiarificato', 'beurre clarifié', 120],
      ['patate', 'avec pommes de terre rôties', 'con patate arrosto', 'pommes de terre', 620, 'g', undefined, [], [], 'Tailler les pommes de terre, les enrober d’une partie du beurre clarifié puis les rôtir au four jusqu’à ce qu’elles soient dorées et fondantes avant de les servir avec la cotoletta.'],
      ['rucola', 'avec roquette et tomates', 'con rucola e pomodori', 'roquette', 160, 'g', undefined, [], [['tomates cerises', 280, 'g']]],
      ['limone', 'au citron', 'al limone', 'citron', 2, 'pièces'],
      ['salvia', 'à la sauge', 'alla salvia', 'sauge fraîche', 24, 'g'],
      ['nocciole', 'à la chapelure de noisette', 'con panatura alle nocciole', 'noisettes moulues', 100],
      ['parmigiano', 'au Parmigiano dans la panure', 'con Parmigiano nella panatura', 'Parmigiano Reggiano', 110],
      ['pollo', 'de poulet à la milanaise', 'di pollo alla milanese', 'blancs de poulet', 760, 'g', undefined, ['côtes de veau avec os']],
    ), prepTime: 25, cookTime: 18, budget: 'Généreux', batchable: false, leftoverFriendly: false, calories: 680, protein: 49,
  }),
  italianFamily({
    key: 'pasta-fagioli', title: 'Pâtes aux haricots', nativeTitle: 'Pasta e fagioli', region: 'Vénétie, Campanie, Latium et Italie centrale', style: 'Soupe rustique de pâtes et légumineuses', category: 'Soupes de pâtes',
    context: 'Pasta e fagioli existe dans toute l’Italie sous des formes plus ou moins épaisses; haricots, petites pâtes et soffritto constituent sa base populaire.',
    baseIngredients: italianIngredients(['petites pâtes de blé dur', 320, 'g'], ['haricots borlotti cuits', 720, 'g'], ['tomates pelées', 420, 'g'], ['oignons', 170, 'g'], ['carottes', 150, 'g'], ['céleri branche', 120, 'g'], ['huile d’olive', 75, 'ml'], ['bouillon de légumes', 1.1, 'l']),
    technique: 'Mixer une petite partie des haricots pour lier, cuire les pâtes directement dans la soupe puis laisser reposer quelques minutes pour obtenir une texture dense.',
    service: 'Servir avec huile crue, poivre et herbes; proposer le fromage séparément afin de respecter les variantes régionales.',
    variants: italianVariants(
      ['veneta', 'vénitienne aux borlotti', 'veneta con borlotti', 'haricots borlotti', 420],
      ['napoletana', 'napolitaine dense', 'napoletana azzeccata', 'pâtes mélangées napolitaines', 320],
      ['romana', 'romaine au pecorino', 'romana al pecorino', 'pecorino romano', 120],
      ['pancetta', 'à la pancetta', 'con pancetta', 'pancetta', 190],
      ['cozze', 'napolitaine aux moules', 'napoletana con cozze', 'moules', 760],
      ['cannellini', 'aux cannellini toscans', 'con cannellini toscani', 'haricots cannellini', 520],
      ['ceci', 'aux pois chiches', 'con ceci', 'pois chiches', 480],
      ['cavolo-nero', 'au cavolo nero', 'con cavolo nero', 'cavolo nero', 380],
      ['rosmarino', 'au romarin', 'al rosmarino', 'romarin frais', 24, 'g'],
      ['peperoncino', 'au piment calabrais', 'al peperoncino calabrese', 'piment calabrais', 16, 'g'],
    ), prepTime: 22, cookTime: 46, budget: 'Petit', calories: 460, protein: 19,
  }),
  italianFamily({
    key: 'cacciucco', title: 'Cacciucco de Livourne', nativeTitle: 'Cacciucco alla livornese', region: 'Livourne et côte toscane', style: 'Ragoût marin tomaté et pimenté', category: 'Ragoûts de poisson',
    context: 'Le cacciucco livournais assemble poissons de roche, mollusques et crustacés dans un jus tomaté puissant servi sur du pain grillé frotté d’ail.',
    baseIngredients: italianIngredients(['poissons de roche', 900, 'g'], ['tomates pelées', 720, 'g'], ['vin rouge sec', 220, 'ml'], ['ail', 28, 'g'], ['piment rouge', 12, 'g'], ['huile d’olive', 90, 'ml'], ['persil plat', 38, 'g'], ['pain toscan grillé', 420, 'g']),
    technique: 'Cuire d’abord les éléments marins les plus fermes, ajouter les poissons fragiles à la fin puis réduire le jus sans briser les chairs.',
    service: 'Poser le pain aillé dans les assiettes, répartir poissons et sauce brûlante puis finir avec persil et huile toscane.',
    variants: italianVariants(
      ['livornese', 'livournais classique', 'livornese classico', 'seiches', 420],
      ['polpo', 'au poulpe', 'con polpo', 'poulpe', 560],
      ['cozze', 'aux moules', 'con cozze', 'moules', 760],
      ['gamberi', 'aux crevettes', 'con gamberi', 'crevettes', 480],
      ['scorfano', 'à la rascasse', 'allo scorfano', 'rascasse', 680],
      ['palombo', 'à l’émissole', 'al palombo', 'émissole', 620],
      ['calamari', 'aux calamars', 'ai calamari', 'calamars', 520],
      ['piccante', 'très pimenté', 'molto piccante', 'piment rouge frais', 28, 'g'],
      ['vino-rosso', 'au vin rouge toscan', 'al vino rosso toscano', 'vin rouge toscan', 280, 'ml', undefined, ['vin rouge sec']],
      ['pane-agliato', 'sur pain fortement aillé', 'su pane agliato', 'pain grillé à l’ail', 480, 'g', undefined, ['pain toscan grillé']],
    ), prepTime: 38, cookTime: 55, budget: 'Généreux', batchable: false, leftoverFriendly: false, calories: 510, protein: 44,
  }),
]

const replacedLunchFamilyKeys = new Set([
  'lasagne-al-forno',
  'risotto',
  'parmigiana-melanzane',
  'pasta-alla-norma',
  'orecchiette-cime-rapa',
  'ribollita',
  'pappa-pomodoro',
  'polenta',
  'risi-bisi',
  'trofie-pesto',
  'pasta-fagioli',
])

const replacementDinnerFamilies: ItalianFamily[] = [
  italianFamily({
    key: 'bollito-misto', title: 'Pot-au-feu italien varié', nativeTitle: 'Bollito misto', region: 'Piémont, Émilie-Romagne et Vénétie', style: 'Viandes pochées et sauces régionales', category: 'Viandes en bouillon',
    context: 'Le bollito misto réunit plusieurs morceaux de bœuf, veau et volaille cuits doucement; au Piémont, il s’accompagne d’un assortiment codifié de sauces.',
    baseIngredients: italianIngredients(['bœuf à bouillir', 900, 'g'], ['veau à bouillir', 620, 'g'], ['poule fermière', 1, 'pièce'], ['céleri branche', 180, 'g'], ['carottes', 260, 'g'], ['oignons', 220, 'g'], ['eau', 3.2, 'l'], ['sel fin', 14, 'g']),
    technique: 'Plonger les différentes viandes au moment adapté dans une eau frémissante aromatisée et maintenir une cuisson douce afin que chaque morceau reste moelleux.',
    service: 'Trancher les viandes juste avant le repas, les humecter de leur liquide de cuisson chaud et proposer la garniture de la variante dans le même plat.',
    variants: italianVariants(
      ['piemontese', 'piémontais à la salsa verde', 'piemontese con salsa verde', 'persil plat', 70, 'g', undefined, [], [['ail', 12, 'g'], ['anchois salés', 35, 'g'], ['pain rassis', 120, 'g'], ['vinaigre de vin', 60, 'ml'], ['huile d’olive', 130, 'ml']], 'Imbiber le pain rassis de vinaigre puis le mixer avec le persil, l’ail et les anchois; émulsionner progressivement avec l’huile d’olive et réserver la salsa verde froide jusqu’au service.'],
      ['cotechino', 'au cotechino', 'con cotechino', 'cotechino', 520],
      ['lingua', 'à la langue de veau', 'con lingua di vitello', 'langue de veau', 620],
      ['cappone', 'au chapon', 'con cappone', 'chapon', 1, 'pièce'],
      ['testina', 'à la tête de veau', 'con testina di vitello', 'tête de veau préparée', 720],
      ['mostarda', 'à la mostarda de Crémone', 'con mostarda di Cremona', 'mostarda de fruits à la moutarde', 260],
      ['peara', 'véronais à la pearà', 'veronese con pearà', 'pain rassis', 160, 'g', undefined, [], [['moelle de bœuf', 90, 'g'], ['bouillon de viande', 320, 'ml'], ['poivre noir moulu', 12, 'g']], 'Faire fondre la moelle, y griller le pain rassis finement émietté puis verser peu à peu le bouillon; cuire très doucement jusqu’à épaississement, poivrer généreusement et servir la pearà chaude avec les viandes.'],
      ['salsa-rossa', 'à la sauce rouge piémontaise', 'con salsa rossa piemontese', 'tomates pelées', 260, 'g', undefined, [], [['poivron rouge rôti', 180, 'g'], ['vinaigre de vin rouge', 45, 'ml'], ['ail', 12, 'g'], ['huile d’olive', 65, 'ml']], 'Mixer les tomates pelées avec le poivron rouge rôti et l’ail, cuire cette base jusqu’à épaississement puis l’émulsionner avec le vinaigre et l’huile d’olive; refroidir la salsa rossa avant de la servir avec le bollito.'],
      ['cren', 'au raifort', 'con cren', 'raifort râpé', 90],
      ['verdure', 'aux légumes du bouillon', 'con verdure del brodo', 'légumes du bouillon', 620],
    ), prepTime: 32, cookTime: 155, difficulty: 'Intermédiaire', budget: 'Généreux', calories: 610, protein: 52,
  }),
  italianFamily({
    key: 'brasato-barolo', title: 'Bœuf braisé au vin', nativeTitle: 'Brasato piemontese', region: 'Langhe et Piémont', style: 'Bœuf longuement mariné et braisé', category: 'Braisés piémontais',
    context: 'Le brasato al Barolo marine un morceau de bœuf dans le grand vin des Langhe avec légumes et épices avant une cuisson très lente.',
    baseIngredients: italianIngredients(['paleron de bœuf', 1.25, 'kg'], ['vin Barolo', 900, 'ml'], ['carottes', 220, 'g'], ['céleri branche', 150, 'g'], ['oignons', 240, 'g'], ['beurre', 65, 'g'], ['farine de blé', 45, 'g'], ['laurier', 4, 'feuilles']),
    technique: 'Mariner la viande, l’éponger puis la colorer; filtrer la marinade et braiser à couvert jusqu’à tendreté avant de réduire et mixer la sauce.',
    service: 'Découper en tranches épaisses, napper de sauce passée et ajouter uniquement la garniture annoncée par la variante.',
    variants: italianVariants(
      ['barolo', 'classique au Barolo', 'classico al Barolo', 'vin Barolo', 900, 'ml', undefined, ['vin Barolo']],
      ['nebbiolo', 'au Nebbiolo', 'al Nebbiolo', 'vin Nebbiolo', 900, 'ml', undefined, ['vin Barolo']],
      ['porcini', 'aux cèpes', 'ai funghi porcini', 'cèpes', 360],
      ['castagne', 'aux châtaignes', 'alle castagne', 'châtaignes cuites', 380],
      ['ginepro', 'aux baies de genièvre', 'al ginepro', 'baies de genièvre', 12, 'g'],
      ['spezie', 'aux épices des Langhe', 'alle spezie delle Langhe', 'clous de girofle et cannelle', 10, 'g'],
      ['polenta', 'avec polenta', 'con polenta', 'polenta cuite', 620],
      ['pure', 'avec purée de pommes de terre', 'con purè di patate', 'purée de pommes de terre', 620],
      ['cipolline', 'aux petits oignons', 'con cipolline', 'oignons grelots', 380],
      ['rosmarino', 'au romarin', 'al rosmarino', 'romarin frais', 28, 'g'],
    ), prepTime: 35, cookTime: 180, difficulty: 'Intermédiaire', budget: 'Généreux', calories: 650, protein: 48,
  }),
  italianFamily({
    key: 'vitello-tonnato', title: 'Veau froid au thon', nativeTitle: 'Vitello tonnato', region: 'Piémont', style: 'Veau tranché en sauce au thon', category: 'Plats froids de viande',
    context: 'Le vitello tonnato piémontais associe de fines tranches de veau refroidi à une sauce lisse au thon, anchois, œuf et câpres.',
    baseIngredients: italianIngredients(['rôti de veau', 1.1, 'kg'], ['thon à l’huile', 320, 'g'], ['anchois', 45, 'g'], ['œufs durs', 4, 'pièces'], ['câpres', 75, 'g'], ['huile d’olive', 150, 'ml'], ['citron', 2, 'pièces'], ['vin blanc sec', 220, 'ml']),
    technique: 'Pocher ou rôtir doucement le veau puis le refroidir complètement; mixer le thon égoutté avec les anchois, les œufs durs écalés, les câpres, le jus de citron, l’huile d’olive et un peu de jus de cuisson jusqu’à une sauce lisse, puis trancher la viande très finement et la napper à froid.',
    service: 'Napper les tranches froides, laisser reposer une heure et répartir la finition choisie juste avant le service.',
    variants: italianVariants(
      ['classico', 'piémontais classique', 'piemontese classico', 'thon à l’huile', 320, 'g', undefined, ['thon à l’huile']],
      ['capperi', 'aux câpres de Pantelleria', 'con capperi di Pantelleria', 'câpres de Pantelleria', 70],
      ['acciughe', 'aux anchois généreux', 'alle acciughe', 'anchois', 55],
      ['limone', 'au citron', 'al limone', 'jus de citron', 90, 'ml'],
      ['vino-bianco', 'au vin blanc piémontais', 'al vino bianco piemontese', 'vin blanc piémontais', 240, 'ml', undefined, ['vin blanc sec']],
      ['rucola', 'à la roquette', 'con rucola', 'roquette', 140],
      ['sedano', 'au céleri tendre', 'con sedano tenero', 'céleri branche', 180],
      ['pepe-rosa', 'au poivre rose', 'al pepe rosa', 'baies roses', 18, 'g'],
      ['olive', 'aux olives', 'con olive', 'olives vertes', 160],
      ['prezzemolo', 'au persil', 'al prezzemolo', 'persil plat', 45, 'g'],
    ), prepTime: 30, cookTime: 58, budget: 'Généreux', batchable: false, bentoSafe: true, calories: 490, protein: 43,
  }),
  italianFamily({
    key: 'pollo-cacciatora', title: 'Poulet à la chasseuse', nativeTitle: 'Pollo alla cacciatora', region: 'Toscane, Latium et Italie centrale', style: 'Volaille braisée aux aromates', category: 'Ragoûts de volaille',
    context: 'Le pollo alla cacciatora est une préparation familiale de volaille braisée avec ail, herbes, vin et, selon les régions, tomate ou olives.',
    baseIngredients: italianIngredients(['poulet fermier', 1.4, 'kg'], ['tomates pelées', 620, 'g'], ['oignons', 220, 'g'], ['ail', 24, 'g'], ['vin rouge', 240, 'ml'], ['huile d’olive', 75, 'ml'], ['romarin frais', 24, 'g'], ['sel fin', 10, 'g']),
    technique: 'Colorer le poulet par petites quantités, faire fondre les aromates puis braiser à feu doux jusqu’à une chair tendre et une sauce courte.',
    service: 'Laisser reposer quelques minutes, dégraisser le jus si nécessaire et servir avec la garniture de la variante bien répartie.',
    variants: italianVariants(
      ['toscano', 'toscan au vin rouge', 'toscano al vino rosso', 'vin rouge toscan', 260, 'ml', undefined, ['vin rouge']],
      ['romano', 'romain au vin blanc', 'romano al vino bianco', 'vin blanc sec', 520, 'ml', undefined, ['vin rouge']],
      ['olive', 'aux olives', 'con olive', 'olives noires', 220],
      ['funghi', 'aux champignons', 'ai funghi', 'champignons', 420],
      ['peperoni', 'aux poivrons', 'ai peperoni', 'poivrons', 460],
      ['rosmarino', 'au romarin', 'al rosmarino', 'romarin frais', 35, 'g'],
      ['salvia', 'à la sauge', 'alla salvia', 'sauge fraîche', 26, 'g'],
      ['piccante', 'au piment', 'al peperoncino', 'piment rouge', 18, 'g'],
      ['carciofi', 'aux artichauts', 'ai carciofi', 'artichauts', 460],
      ['patate', 'aux pommes de terre', 'con patate', 'pommes de terre', 620],
    ), prepTime: 25, cookTime: 62, calories: 540, protein: 46,
  }),
  italianFamily({
    key: 'abbacchio-romano', title: 'Agneau romain', nativeTitle: 'Abbacchio romano', region: 'Rome et Latium', style: 'Jeune agneau rôti ou poêlé', category: 'Viandes du Latium',
    context: 'À Rome, l’abbacchio désigne un jeune agneau; il se prépare rôti avec pommes de terre, scottadito sur le gril ou en sauce parfumée aux anchois.',
    baseIngredients: italianIngredients(['agneau en morceaux', 1.25, 'kg'], ['ail', 26, 'g'], ['romarin frais', 28, 'g'], ['vin blanc sec', 240, 'ml'], ['huile d’olive', 80, 'ml'], ['sel fin', 10, 'g'], ['poivre noir', 5, 'g']),
    technique: 'Saisir ou rôtir l’agneau à chaleur vive au départ, poursuivre doucement selon le morceau puis laisser le jus réduire sans dessécher la chair.',
    service: 'Servir très chaud après un court repos, avec la garniture de la variante et le jus réduit.',
    variants: italianVariants(
      ['scottadito', 'côtes scottadito grillées', 'costolette a scottadito', 'côtes d’agneau', 820, 'g', undefined, ['agneau en morceaux', 'vin blanc sec'], [['citron', 2, 'pièces']], undefined, 'Arroser de citron et servir immédiatement les côtes brûlantes, assez chaudes pour justifier leur nom scottadito.', 'Séparer les côtes, les éponger et les laisser revenir brièvement à température; les saler, les poivrer et les badigeonner d’huile avec l’ail et le romarin, puis les griller à chaleur très vive sur les deux faces jusqu’à la cuisson désirée, avec une surface bien saisie et un cœur encore juteux.'],
      ['forno-patate', 'rôti aux pommes de terre', 'al forno con patate', 'pommes de terre', 720, 'g', undefined, [], [], undefined, undefined, 'Saler et poivrer les morceaux d’agneau, les colorer rapidement puis les disposer dans un plat avec les pommes de terre, l’ail, le romarin, le vin blanc et l’huile; rôtir au four en les retournant jusqu’à ce que les pommes de terre soient dorées et la viande cuite et juteuse.'],
      ['brodettato', 'brodettato aux œufs et citron', 'brodettato all’uovo e limone', 'œufs', 3, 'pièces', undefined, [], [['jus de citron', 80, 'ml']], 'Battre les œufs avec le jus de citron, les tempérer avec un peu de jus chaud puis remettre la liaison sur feu très doux en remuant jusqu’à 72 °C; retirer aussitôt du feu afin d’obtenir une sauce sûre et onctueuse sans la faire grainer.'],
      ['carciofi', 'aux artichauts romains', 'con carciofi romani', 'artichauts romains', 460],
      ['limone', 'au citron', 'al limone', 'citron', 2, 'pièces'],
      ['menta', 'à la menthe romaine', 'alla mentuccia romana', 'mentuccia (menthe romaine)', 30, 'g'],
      ['piselli', 'aux petits pois', 'con piselli', 'petits pois', 420],
      ['cipolle', 'aux petits oignons', 'con cipolline', 'oignons grelots', 380],
      ['vino-bianco', 'au vin blanc du Latium', 'al vino bianco laziale', 'vin blanc du Latium', 280, 'ml', undefined, ['vin blanc sec']],
      ['pomodoro', 'à la tomate', 'al pomodoro', 'tomates concassées', 460],
    ), prepTime: 25, cookTime: 52, budget: 'Généreux', calories: 610, protein: 47,
  }),
  italianFamily({
    key: 'baccala-vicentina', title: 'Morue à la vicentine', nativeTitle: 'Baccalà alla vicentina', region: 'Vicence et Vénétie', style: 'Stockfish longuement mijoté au lait', category: 'Poissons mijotés',
    context: 'À Vicence, le nom baccalà désigne traditionnellement le stockfish; il cuit très lentement avec oignons, sardines salées, lait et huile avant d’être servi avec polenta.',
    baseIngredients: italianIngredients(['stockfish réhydraté', 1.1, 'kg'], ['lait entier', 720, 'ml'], ['oignons', 420, 'g'], ['sardines salées', 55, 'g'], ['farine de blé', 70, 'g'], ['fromage grana râpé', 100, 'g'], ['huile d’olive', 180, 'ml'], ['persil plat', 38, 'g'], ['poivre noir', 6, 'g'], ['sel fin', 6, 'g']),
    technique: 'Parer le stockfish réhydraté, retirer les arêtes et le couper en morceaux réguliers; le fariner, le ranger sur les oignons fondus aux sardines salées, répartir fromage grana, persil et poivre puis cuire à peine frémissant avec le lait et l’huile sans remuer brutalement.',
    service: 'Laisser reposer quelques minutes, napper avec la sauce onctueuse et ajouter la garniture annoncée.',
    variants: italianVariants(
      ['vicentina', 'vicentine classique', 'alla vicentina classica', 'stockfish réhydraté', 1.1, 'kg', undefined, ['stockfish réhydraté']],
      ['polenta', 'avec polenta blanche', 'con polenta bianca', 'polenta blanche', 620],
      ['aglio', 'à l’ail', 'all’aglio', 'ail', 30, 'g'],
      ['capperi', 'aux câpres', 'con capperi', 'câpres', 70],
      ['olive', 'aux olives', 'con olive', 'olives vertes', 180],
      ['patate', 'aux pommes de terre', 'con patate', 'pommes de terre', 560],
      ['porri', 'aux poireaux', 'con porri', 'poireaux', 360],
      ['pomodoro', 'à la tomate', 'al pomodoro', 'tomates pelées', 420],
      ['erbe', 'aux herbes vénitiennes', 'alle erbe venete', 'herbes fraîches', 45, 'g'],
      ['olio', 'à l’huile d’olive généreuse', 'con olio d’oliva generoso', 'huile d’olive supplémentaire', 100, 'ml'],
    ), prepTime: 35, cookTime: 210, difficulty: 'Intermédiaire', budget: 'Généreux', calories: 530, protein: 42,
  }),
  italianFamily({
    key: 'sarde-beccafico', title: 'Sardines à la sicilienne', nativeTitle: 'Sarde a beccafico', region: 'Palerme et Catane, Sicile', style: 'Sardines farcies aigres-douces', category: 'Poissons farcis',
    context: 'Les sarde a beccafico roulent les sardines autour d’une farce de chapelure, raisins et pignons; Palerme les cuit au four tandis que Catane connaît une version panée et frite.',
    baseIngredients: italianIngredients(['sardines fraîches', 1.1, 'kg'], ['chapelure de pain', 260, 'g'], ['raisins secs', 120, 'g'], ['pignons de pin', 95, 'g'], ['persil plat', 38, 'g'], ['huile d’olive', 95, 'ml'], ['citron', 2, 'pièces'], ['sucre', 25, 'g']),
    technique: 'Ouvrir les sardines en portefeuille, préparer une farce humide mais compacte, former les pièces en rouleaux ou en sandwiches puis les cuire au four jusqu’à une surface dorée et une chair opaque qui se détache facilement.',
    service: 'Laisser reposer quelques minutes après cuisson et servir avec la finition indiquée pour la variante.',
    variants: italianVariants(
      ['palermitane', 'palermitaines au four', 'palermitane al forno', 'feuilles de laurier', 12, 'pièces', undefined, [], [], undefined, undefined, 'Ouvrir les sardines en portefeuille, préparer une farce compacte avec la chapelure, les raisins, les pignons, le persil et une partie de l’huile, puis rouler les poissons autour de cette farce; les ranger serrés avec les feuilles de laurier, dissoudre le sucre dans le jus des citrons, en arroser les rouleaux avec le reste de l’huile et cuire au four jusqu’à une surface dorée et une chair opaque.'],
      ['catanesi', 'catanaises frites au caciocavallo', 'catanesi fritte al caciocavallo', 'caciocavallo', 220, 'g', undefined, ['raisins secs', 'pignons de pin', 'sucre'], [['œufs', 3, 'pièces'], ['farine de blé', 110, 'g'], ['huile de friture', 1.1, 'l']], undefined, undefined, 'Mélanger le caciocavallo, le persil, la chapelure, l’huile d’olive et une partie des œufs, enfermer la farce entre deux sardines puis fariner, passer dans l’œuf restant, paner et frire dans l’huile de friture jusqu’à une croûte dorée, une farce très chaude et une chair opaque; égoutter puis arroser avec le jus des citrons.'],
      ['arancia', 'à l’orange', 'all’arancia', 'orange', 2, 'pièces'],
      ['alloro', 'au laurier', 'all’alloro', 'laurier', 14, 'feuilles'],
      ['mandorle', 'aux amandes', 'alle mandorle', 'amandes', 120],
      ['pistacchio', 'à la pistache', 'al pistacchio', 'pistaches', 120],
      ['finocchietto', 'au fenouil sauvage', 'al finocchietto selvatico', 'fenouil sauvage', 35, 'g'],
      ['capperi', 'aux câpres', 'con capperi', 'câpres', 65],
      ['piccanti', 'au piment', 'piccanti', 'piment rouge', 16, 'g'],
      ['agrodolci', 'aigres-douces', 'in agrodolce', 'vinaigre de vin blanc', 80, 'ml'],
    ), prepTime: 42, cookTime: 24, difficulty: 'Intermédiaire', calories: 470, protein: 35,
  }),
  italianFamily({
    key: 'involtini-pesce-spada', title: 'Roulades d’espadon', nativeTitle: 'Involtini di pesce spada', region: 'Messine, Palerme et Sicile', style: 'Fines tranches de poisson farcies', category: 'Poissons roulés',
    context: 'Les involtini siciliens enveloppent une farce de chapelure, fromage, herbes et câpres dans de fines tranches d’espadon avant grillade ou cuisson au four.',
    baseIngredients: italianIngredients(['fines tranches d’espadon', 900, 'g'], ['chapelure de pain', 220, 'g'], ['pecorino', 110, 'g'], ['persil plat', 38, 'g'], ['huile d’olive', 85, 'ml'], ['citron', 2, 'pièces'], ['câpres', 55, 'g']),
    technique: 'Aplatir les tranches sans les déchirer, déposer peu de farce, rouler serré puis fixer sur brochette; griller ou rôtir aussitôt en retournant les roulades jusqu’à ce que l’espadon soit opaque à cœur sans être desséché.',
    service: 'Servir les roulades juste cuites, arroser de jus de citron et répartir la finition choisie.',
    variants: italianVariants(
      ['messinesi', 'à la manière de Messine', 'alla messinese', 'chapelure sicilienne', 160],
      ['palermitani', 'palermitains aux raisins et pignons', 'palermitani con uvetta e pinoli', 'raisins et pignons', 150],
      ['arancia', 'à l’orange', 'all’arancia', 'orange', 2, 'pièces'],
      ['pistacchio', 'à la pistache', 'al pistacchio', 'pistaches', 130],
      ['melanzane', 'aux aubergines', 'alle melanzane', 'aubergines grillées', 360],
      ['pomodoro', 'à la tomate', 'al pomodoro', 'tomates cerises', 320],
      ['menta', 'à la menthe', 'alla menta', 'menthe fraîche', 28, 'g'],
      ['olive', 'aux olives', 'alle olive', 'olives noires', 160],
      ['piccanti', 'au piment', 'piccanti', 'piment rouge', 16, 'g'],
      ['grigliati', 'grillés au charbon', 'grigliati alla brace', 'romarin frais', 25, 'g', undefined, [], [], undefined, undefined, 'Aplatir les tranches d’espadon sans les déchirer, les garnir de chapelure, pecorino, persil et câpres puis les rouler serrées; monter les roulades sur des brochettes, les huiler avec le romarin et les griller sur des braises très chaudes en les retournant jusqu’à ce que le poisson soit opaque à cœur.'],
    ), prepTime: 38, cookTime: 16, difficulty: 'Intermédiaire', budget: 'Généreux', calories: 460, protein: 39,
  }),
  italianFamily({
    key: 'porchetta-ariccia', title: 'Porchetta rôtie', nativeTitle: 'Porchetta arrosto italiana', region: 'Italie centrale, Latium, Ombrie et Marches', style: 'Rôti de porc aux herbes', category: 'Rôtis de fête et de rue',
    context: 'La porchetta change d’assaisonnement entre l’Ariccia du Latium, où domine le romarin, et plusieurs usages ombriens où le fenouil est courant; sa longue cuisson doit donner une viande juteuse et une couenne fine et croustillante.',
    baseIngredients: italianIngredients(['poitrine et longe de porc avec couenne', 2.2, 'kg'], ['ail', 32, 'g'], ['romarin frais', 36, 'g'], ['graines de fenouil', 24, 'g'], ['vin blanc sec', 220, 'ml'], ['huile d’olive', 55, 'ml'], ['sel fin', 18, 'g'], ['poivre noir', 8, 'g']),
    technique: 'Assaisonner la viande à plat, rouler très serré, ficeler régulièrement puis rôtir longtemps avant une chaleur finale vive qui souffle la couenne.',
    service: 'Laisser reposer, découper en tranches et servir avec la garniture annoncée sans ramollir la couenne.',
    variants: italianVariants(
      ['ariccia', 'façon Ariccia au romarin', 'in stile Ariccia al rosmarino', 'romarin frais', 32, 'g', undefined, ['graines de fenouil']],
      ['norcia', 'de Norcia au fenouil', 'di Norcia al finocchio', 'fenouil sauvage', 34, 'g'],
      ['umbra', 'ombrienne aux herbes', 'umbra alle erbe', 'herbes ombriennes', 50, 'g'],
      ['piccante', 'au piment', 'al peperoncino', 'piment rouge', 18, 'g'],
      ['castagne', 'aux châtaignes', 'alle castagne', 'châtaignes', 380],
      ['mele', 'aux pommes', 'alle mele', 'pommes', 420],
      ['panino', 'en sandwich romain', 'nel panino romano', 'pain rustique', 520],
      ['patate', 'aux pommes de terre rôties', 'con patate arrosto', 'pommes de terre', 680],
      ['carciofi', 'aux artichauts', 'con carciofi', 'artichauts', 460],
      ['salvia', 'à la sauge', 'alla salvia', 'sauge fraîche', 28, 'g'],
    ), prepTime: 50, cookTime: 190, difficulty: 'Intermédiaire', budget: 'Généreux', calories: 720, protein: 46,
  }),
  italianFamily({
    key: 'peposo-impruneta', title: 'Bœuf très poivré de Toscane', nativeTitle: 'Peposo all’Imprunetina', region: 'Impruneta et Toscane', style: 'Bœuf au Chianti et poivre noir', category: 'Ragoûts toscans',
    context: 'Le peposo est lié aux fornacini, ouvriers des fours d’Impruneta; bœuf, vin rouge, ail et beaucoup de poivre mijotent sans soffritto compliqué.',
    baseIngredients: italianIngredients(['muscle de bœuf toscan', 850, 'g'], ['joue de bœuf toscane', 400, 'g'], ['vin Chianti', 850, 'ml'], ['poivre noir en grains', 24, 'g'], ['ail', 34, 'g'], ['sel fin', 10, 'g']),
    technique: 'Réunir la viande crue avec le vin, l’ail, le poivre et le sel fin puis mijoter très lentement dans un récipient couvert jusqu’à ce que le jus sombre enrobe des morceaux fondants.',
    service: 'Servir après un repos de dix minutes, avec la garniture de la variante et une quantité mesurée de sauce.',
    variants: italianVariants(
      ['imprunetino', 'd’Impruneta très poivré', 'all’Imprunetina molto pepato', 'poivre noir concassé', 18, 'g'],
      ['chianti', 'au Chianti', 'al Chianti', 'vin Chianti', 300, 'ml'],
      ['ginepro', 'au genièvre', 'al ginepro', 'baies de genièvre', 12, 'g'],
      ['rosmarino', 'au romarin', 'al rosmarino', 'romarin frais', 28, 'g'],
      ['cipolle', 'aux oignons', 'con cipolle', 'oignons rouges', 340],
      ['funghi', 'aux champignons', 'ai funghi', 'champignons', 420],
      ['fagioli', 'aux haricots cannellini', 'con fagioli cannellini', 'haricots cannellini cuits', 480],
      ['polenta', 'avec polenta', 'con polenta', 'polenta cuite', 620],
      ['patate', 'aux pommes de terre', 'con patate', 'pommes de terre', 620],
      ['pane', 'sur pain toscan grillé', 'su pane toscano tostato', 'pain toscan', 420, 'g', undefined, [], [], 'Trancher le pain toscan et le griller sur les deux faces jusqu’à ce qu’il soit croustillant, puis le disposer sous le peposo juste avant le service.'],
    ), prepTime: 25, cookTime: 190, difficulty: 'Facile', calories: 640, protein: 49,
  }),
  italianFamily({
    key: 'caponata', title: 'Caponata sicilienne', nativeTitle: 'Caponata siciliana', region: 'Palerme, Catane et Trapani, Sicile', style: 'Légumes aigres-doux mijotés', category: 'Plats végétaux siciliens',
    context: 'La caponata sicilienne associe aubergine frite, céleri, tomate, olives, câpres, vinaigre et sucre; chaque ville ajuste les légumes et les fruits secs.',
    baseIngredients: italianIngredients(['aubergines', 1.1, 'kg'], ['céleri branche', 220, 'g'], ['tomates mûres', 620, 'g'], ['oignons', 240, 'g'], ['olives vertes', 190, 'g'], ['câpres', 70, 'g'], ['vinaigre de vin', 110, 'ml'], ['sucre', 55, 'g'], ['huile d’olive', 120, 'ml']),
    technique: 'Cuire les aubergines séparément, préparer la sauce avec céleri et oignons puis réunir brièvement avec l’aigre-doux pour préserver les morceaux.',
    service: 'Laisser reposer plusieurs heures et servir à température ambiante avec la finition de la variante.',
    variants: italianVariants(
      ['palermitana', 'palermitaine classique', 'palermitana classica', 'olives vertes', 150],
      ['catanese', 'catanaise aux poivrons', 'catanese con peperoni', 'poivrons', 420],
      ['trapanese', 'de Trapani aux amandes', 'trapanese alle mandorle', 'amandes', 130],
      ['pinoli', 'aux pignons', 'ai pinoli', 'pignons de pin', 110],
      ['carciofi', 'aux artichauts', 'ai carciofi', 'artichauts', 420],
      ['zucchine', 'aux courgettes', 'alle zucchine', 'courgettes', 420],
      ['patate', 'aux pommes de terre', 'alle patate', 'pommes de terre', 460],
      ['pesce-spada', 'à l’espadon', 'al pesce spada', 'espadon', 360],
      ['tonno', 'au thon', 'al tonno', 'thon à l’huile égoutté', 320],
      ['uvetta', 'aux raisins secs', 'all’uvetta', 'raisins secs', 120],
    ), prepTime: 35, cookTime: 42, budget: 'Petit', calories: 390, protein: 8,
  }),
]

const dinnerFamilies: ItalianFamily[] = [
  ...sourceDinnerFamilies.filter((family) => !replacedLunchFamilyKeys.has(family.key)),
  ...replacementDinnerFamilies,
]

export const italianDinnerRecipes: ItalianRecipe[] = createItalianRecipeCatalog(dinnerFamilies, {
  start: 401,
  kind: 'dinner',
  mealType: 'dinner',
  role: 'Repas complet',
  label: 'dîner italien',
  emoji: '🍝',
})

const photoNoise = '-menu -logo -package -packaging -illustration -drawing -raw -uncooked'
const photoQueries = (...queries: string[]): readonly string[] => queries.map((query) => `${query} ${photoNoise}`)

export const italianDinnerPhotoQueries: Record<string, readonly string[]> = {
  'it-dinner-ossobuco': photoQueries('ossobuco alla milanese gremolata', 'Italian braised veal shank ossobuco', 'ossobuco with risotto Milan'),
  'it-dinner-saltimbocca': photoQueries('saltimbocca alla romana plated', 'Italian veal prosciutto sage saltimbocca', 'Roman saltimbocca dish'),
  'it-dinner-spaghetti-vongole': photoQueries('spaghetti alle vongole Naples', 'Italian pasta clams plated', 'linguine alle vongole dish'),
  'it-dinner-canederli': photoQueries('canederli trentini in brodo', 'Italian bread dumplings Trentino', 'canederli allo speck dish'),
  'it-dinner-frico': photoQueries('frico friulano potato cheese', 'Italian Montasio frico dish', 'Friuli frico with polenta'),
  'it-dinner-malloreddus': photoQueries('malloreddus alla campidanese Sardinia', 'gnocchetti sardi sausage tomato', 'Italian Sardinian malloreddus dish'),
  'it-dinner-arrosticini': photoQueries('arrosticini abruzzesi grilled skewers', 'Abruzzo lamb arrosticini dish', 'Italian arrosticini charcoal'),
  'it-dinner-cotoletta-milanese': photoQueries('cotoletta alla milanese bone in', 'Milan breaded veal cutlet dish', 'Italian cotoletta milanese plated'),
  'it-dinner-cacciucco': photoQueries('cacciucco alla livornese', 'Livorno Italian fish stew', 'Tuscan cacciucco seafood dish'),
  'it-dinner-bollito-misto': photoQueries('bollito misto piemontese', 'Italian mixed boiled meats platter', 'bollito misto salsa verde'),
  'it-dinner-brasato-barolo': photoQueries('brasato al Barolo plated', 'Piedmont beef braised Barolo', 'Italian brasato beef dish'),
  'it-dinner-vitello-tonnato': photoQueries('vitello tonnato piemontese', 'Italian veal tuna sauce plated', 'vitello tonnato capers dish'),
  'it-dinner-pollo-cacciatora': photoQueries('pollo alla cacciatora Italian', 'Tuscan chicken cacciatore dish', 'Italian braised chicken tomato olives'),
  'it-dinner-abbacchio-romano': photoQueries('abbacchio romano dish', 'abbacchio alla romana lamb', 'Roman lamb scottadito'),
  'it-dinner-baccala-vicentina': photoQueries('baccala alla vicentina', 'Vicenza stockfish polenta dish', 'Italian baccala vicentina plated'),
  'it-dinner-sarde-beccafico': photoQueries('sarde a beccafico Sicilian', 'Palermo stuffed sardines beccafico', 'Italian sarde beccafico dish'),
  'it-dinner-involtini-pesce-spada': photoQueries('involtini di pesce spada Sicilian', 'Sicilian swordfish rolls plated', 'Messina pesce spada involtini'),
  'it-dinner-porchetta-ariccia': photoQueries('porchetta di Ariccia sliced', 'Italian porchetta roast crispy', 'Ariccia porchetta dish'),
  'it-dinner-peposo-impruneta': photoQueries('peposo all Imprunetina', 'Tuscan peposo beef stew', 'Italian Impruneta pepper beef'),
  'it-dinner-caponata': photoQueries('caponata siciliana plated', 'Palermo eggplant caponata', 'Italian Sicilian caponata dish'),
}

const dinnerIds = italianDinnerRecipes.map((recipe) => recipe.id)
const dinnerIdentityFields = [
  dinnerIds,
  italianDinnerRecipes.map((recipe) => recipe.slug),
  italianDinnerRecipes.map((recipe) => recipe.title),
  italianDinnerRecipes.map((recipe) => recipe.nativeTitle),
  italianDinnerRecipes.map((recipe) => recipe.romanizedTitle),
]
const dinnerFamilyKeys = new Set(italianDinnerRecipes.map((recipe) => recipe.familyKey))

if (dinnerFamilies.length !== 20 || dinnerFamilies.some((family) => family.variants.length !== 10) || italianDinnerRecipes.length !== 200) {
  throw new Error('Le catalogue italien du soir doit contenir exactement vingt familles de dix variantes.')
}
if (!dinnerIds.every((id, index) => id.startsWith(`it-${401 + index}-`))
  || dinnerIdentityFields.some((values) => new Set(values).size !== 200)) {
  throw new Error('Les dîners italiens doivent utiliser it-401 à it-600 avec cinq champs identitaires uniques.')
}
if (dinnerFamilyKeys.size !== 20
  || italianDinnerRecipes.some((recipe) => recipe.country !== 'IT' || recipe.role !== 'Repas complet'
    || recipe.mealTypes.join('|') !== 'dinner' || !recipe.familyKey.startsWith('it-dinner-')
    || recipe.ingredients.length < 6 || recipe.steps.length < 7 || recipe.dietary.length === 0
    || recipe.totalTime !== recipe.prepTime + recipe.cookTime || recipe.calories <= 0 || recipe.protein <= 0)) {
  throw new Error('Une recette italienne du soir ne respecte pas la structure éditoriale ou nutritionnelle attendue.')
}
if (Object.keys(italianDinnerPhotoQueries).length !== 20
  || [...dinnerFamilyKeys].some((key) => !italianDinnerPhotoQueries[key]?.length)) {
  throw new Error('Chaque famille italienne du soir doit posséder ses requêtes photo explicites.')
}
