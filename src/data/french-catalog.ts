import type { Budget, Difficulty, Ingredient, MealType, Recipe, Season } from '../types'
import { frenchTitleOverrides } from './french/titles'

/**
 * Moteur commun du catalogue français (800 fiches).
 *
 * Chaque famille décrit un plat du quotidien des foyers français ; chacune de
 * ses dix variantes modifie réellement les ingrédients et au moins une étape.
 * Les fiches sont générées de façon déterministe : fr-001 à fr-200 pour le
 * matin, fr-201 à fr-400 pour le midi, fr-401 à fr-600 pour le soir,
 * fr-601 à fr-700 pour les goûters et fr-701 à fr-800 pour les desserts.
 */

export type FrenchRecipe = Omit<Recipe, 'country'> & { country: 'FR' }
export type FrenchMeal = Extract<MealType, 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'dessert'>
export type FrenchIngredientInput = readonly [item: string, quantity: number, unit: string, note?: string]
export type FrenchVariantStage = 'before-technique' | 'after-technique' | 'after-finish'

export interface FrenchVariant {
  key: string
  /** Complément lisible après le nom du plat : « aux pommes », « à la provençale »… */
  label: string
  mainIngredient: string
  ingredients: Ingredient[]
  /** Étape propre à la variante, rédigée comme une vraie instruction. */
  instruction: string
  calories: number
  protein: number
  /** Ingrédients de base (nom exact) remplacés par ceux de la variante. */
  replaces: readonly string[]
  stage: FrenchVariantStage
  waitTime: number
}

export interface FrenchVariantOptions {
  calories?: number
  protein?: number
  replaces?: readonly string[]
  stage?: FrenchVariantStage
  waitTime?: number
}

export interface FrenchFamily {
  key: string
  /** Titre français affiché, unique dans le catalogue. */
  title: string
  /** Nom usuel du plat (nom de carte), unique dans le catalogue. */
  nativeTitle: string
  region: string
  style: string
  category: string
  description: string
  context: string
  role?: Recipe['role']
  baseIngredients: Ingredient[]
  /** Peut contenir {{variantIngredients}}. */
  preparation: string
  /** Peut contenir {{variant}}. */
  technique: string
  /** Peut contenir {{variant}}. */
  finish: string
  /** Peut contenir {{variant}}. */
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
  variants: readonly FrenchVariant[]
}

export type FrenchFamilyInput = Omit<FrenchFamily,
  | 'waitTime' | 'difficulty' | 'budget' | 'season' | 'servings' | 'batchable' | 'bentoSafe'
  | 'leftoverFriendly' | 'storage' | 'tip' | 'emoji' | 'palette' | 'tags'
> & Partial<Pick<FrenchFamily,
  | 'waitTime' | 'difficulty' | 'budget' | 'season' | 'servings' | 'batchable' | 'bentoSafe'
  | 'leftoverFriendly' | 'storage' | 'tip' | 'emoji' | 'palette' | 'tags'
>>

export interface FrenchCatalogConfig {
  meal: FrenchMeal
  /** Numéro de la première fiche (1, 201, 401, 601 ou 701). */
  start: number
}

export const frIngredient = (item: string, quantity: number, unit: string, note?: string): Ingredient => ({
  item,
  quantity,
  unit,
  ...(note ? { note } : {}),
})

export const frIngredients = (...values: readonly FrenchIngredientInput[]): Ingredient[] =>
  values.map(([item, quantity, unit, note]) => frIngredient(item, quantity, unit, note))

export const frVariant = (
  key: string,
  label: string,
  mainIngredient: string,
  ingredients: readonly FrenchIngredientInput[],
  instruction: string,
  options: FrenchVariantOptions = {},
): FrenchVariant => ({
  key,
  label,
  mainIngredient,
  ingredients: frIngredients(...ingredients),
  instruction,
  calories: options.calories ?? 0,
  protein: options.protein ?? 0,
  replaces: options.replaces ?? [],
  stage: options.stage ?? 'before-technique',
  waitTime: options.waitTime ?? 0,
})

export const frFamily = (value: FrenchFamilyInput): FrenchFamily => ({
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
  palette: ['#1F3A93', '#E4B95B'],
  tags: [],
  ...value,
})

/* -------------------------------------------------------------------------- */
/* Inférences régime / allergènes, adaptées au vocabulaire culinaire français. */
/* -------------------------------------------------------------------------- */

const L = '\\p{L}'
const word = (pattern: string) => new RegExp(`(?<!${L})(?:${pattern})(?!${L})`, 'iu')

const meatPattern = word([
  'bœuf', 'boeuf', 'veau', 'porc', 'agneau', 'mouton', 'poulet', 'poule', 'chapon', 'volailles?', 'dinde', 'canard', 'pintade', 'caille',
  'lapin', 'gibier', 'jambons?', 'jambonneaux?', 'lardons?', 'lard', 'bacon', 'saucisses?(?! végétales?)', 'saucissons?', 'chipolatas?(?! végétales?)', 'chorizo', 'merguez(?! végétales?)', 'diots?', 'oies?', 'cuisses? d’oie',
  'andouillettes?', 'andouille', 'boudins?', 'pancetta', 'coppa', 'viandes?', 'steaks?', 'bavette', 'onglet', 'rumsteck', 'entrecôtes?',
  'côtes? de (?:bœuf|porc|veau|agneau)', 'côtelettes?', 'magrets?', 'confits? de canard', 'gésiers?', 'foies? de volaille', 'foie gras',
  'rognons?', 'poitrine (?:fumée|de porc|salée|demi-sel)', 'échine', 'jarrets?', 'paleron', 'gîte', 'plat de côtes', 'joues? de (?:bœuf|porc)',
  'queue de bœuf', 'épaule', 'gigot', 'souris d’agneau', 'travers', 'filet mignon', 'escalopes?', 'cuisses? de (?:poulet|canard|lapin|dinde)',
  'hauts? de cuisses?', 'pilons?', 'blancs? de (?:poulet|dinde|volaille)', 'bouillon de (?:volaille|bœuf|poule|veau)', 'fond de (?:veau|volaille)',
  'graisse de canard', 'graisse d’oie', 'saindoux', 'gélatine', 'feuilles? de gélatine', 'chair à saucisse', 'pieds? de porc', 'couenne', 'cervelas', 'knacks?',
  'paupiettes?(?! de (?:poisson|saumon|limande|cabillaud|lotte|colin))', 'quenelles? de (?:volaille|veau)', 'pâté', 'rillettes', 'tête de veau', 'grenouilles?', 'osso-buco', 'tendrons?', 'noix de veau',
  'quasi', 'carré d’agneau', 'navarin', 'viande séchée', 'viande des Grisons', 'speck', 'salsiz', 'landjäger', 'saucissons? vaudois', 'longeoles?', 'atriaux', 'cervelas', 'schüblig', 'wienerlis?', 'saucisses? de veau', 'bratwurst', 'lard paysan', 'jambon de campagne', 'émincé de (?:veau|porc|bœuf|poulet)', 'ragoût de (?:bœuf|porc|veau)', 'poitrine de veau', 'collier', 'basse côte', 'macreuse', 'hampe', 'filet de bœuf', 'filet de porc',
].join('|'))

const fishPattern = word([
  'poissons?', 'saumon', 'cabillaud', 'colin', 'merlu', 'lieu(?: noir| jaune)?', 'merlans?', 'soles?', 'truites?', 'thon', 'sardines?', 'maquereaux?',
  'harengs?', 'anchois', 'morue', 'haddock', 'dorade', 'daurade', 'bar', 'loup', 'lotte', 'rougets?', 'carrelet', 'flétan', 'églefin', 'limandes?',
  'surimi', 'fumet de poisson', 'brandade', 'raie', 'turbot', 'sandre', 'brochet', 'perche', 'tacaud', 'grondin', 'congre', 'rascasse',
  'œufs de (?:saumon|truite|cabillaud|lump)', 'tarama', 'poutargue', 'féras?', 'corégones?', 'felchen', 'ombles?(?: chevaliers?)?', 'palées?', 'brochets?',
].join('|'))

const crustaceanPattern = word(['crevettes?', 'langoustines?', 'crabes?', 'homards?', 'écrevisses?', 'tourteaux?', 'étrilles?', 'gambas', 'araignée de mer', 'bisque'].join('|'))
const molluscPattern = word(['(?<!pour (?:les|le|la) )(?<!graisser (?:les|le) )moules?(?! (?:à|en|de \\d|pour|beurrés?|chemisés?))', 'coques?(?! de (?:meringue|noix|chocolat|noisettes?))', 'huîtres?', 'calamars?', 'encornets?', 'seiches?', 'poulpes?', 'saint-jacques', 'bulots?', 'palourdes?', 'escargots?', 'praires?', 'pétoncles?', 'bigorneaux?', 'tellines?', 'ormeaux?'].join('|'))
const eggPattern = word(['œufs?(?! de (?:saumon|truite|cabillaud|lump))', 'oeufs?', 'jaunes? d’œufs?', 'blancs? d’œufs?', 'mayonnaise', 'meringues?', 'sauce béarnaise', 'sauce hollandaise', 'pâte à choux', 'biscuits? à la cuillère', 'pâtes? aux œufs'].join('|'))
const dairyPattern = word([
  'laits?(?! de (?:coco|soja|riz|avoine|amande|noisette))(?! d’(?:amande|avoine))', 'lait concentré', 'lait en poudre', 'beurre(?! de (?:cacahuète|cacahuètes|arachide|cacao))',
  'crème(?! de (?:marrons?|coco|cassis|soja|avoine|riz|châtaigne))', 'crème fraîche', 'crème liquide', 'chantilly', 'béchamel', 'fromages?', 'fromage blanc',
  'faisselle', 'petits?-suisses?', 'yaourts?(?! (?:de soja|au soja|végétal))', 'yogourts?(?! (?:de soja|au soja|végétal))', 'emmentaler', 'tilsiter', 'alpkäse', 'bergkäse', 'sbrinz', 'gruyère AOP', 'mascarpone', 'comté', 'gruyère', 'emmental', 'reblochon', 'roquefort', 'chèvre(?! frais végétal)', 'bûche de chèvre', 'crottin',
  'parmesan', 'mozzarella', 'camembert', 'brie', 'raclette', 'beaufort', 'cantal', 'munster', 'mascarpone', 'ricotta', 'bleu d’auvergne', 'fourme',
  'tomme', 'morbier', 'mimolette', 'saint-nectaire', 'maroilles', 'mont-d’or', 'ossau-iraty', 'abondance', 'feta', 'coulommiers', 'saint-marcellin',
  'tome fraîche', 'caillé', 'séré', 'quark', 'appenzeller', 'vacherin', 'sbrinz', 'tête de moine', 'tilsit', 'formaggini', 'double crème', 'fromage d’alpage', 'fromage à fondue', 'gorgonzola', 'bagnes', 'fromage de montagne', 'fromage d’Italie', 'babeurre', 'lactosérum', 'chocolat au lait', 'chocolat blanc', 'caramel au beurre salé', 'pâte feuilletée', 'pâte brisée',
  'pâte sablée', 'brioche', 'pain au lait', 'pains au lait', 'pain de mie', 'boursin', 'cancoillotte', 'kiri', 'gouda', 'cheddar', 'neufchâtel', 'langres', 'époisses',
  'pont-l’évêque', 'livarot', 'salers', 'laguiole', 'brocciu', 'sérac', 'petit-lait', 'crème anglaise', 'crème pâtissière', 'glace à la vanille', 'pâte à tartiner',
].join('|'))
const honeyPattern = word('miel')
const glutenPattern = word([
  'farine(?! de (?:riz|maïs|sarrasin|châtaigne|châtaignes|pois chiches?|coco|amandes?|noisettes?|lentilles|millet|quinoa))', 'farines?(?! de (?:riz|maïs|sarrasin|châtaigne|pois chiches?))',
  'pains?(?! de (?:sucre|savon))', 'baguettes?', 'brioches?', 'biscottes?', 'biscuits?', 'chapelure', 'croûtons?', 'pâtes?(?! de (?:fruits?|coings?|amandes?|pistache|cacao|curry|piment))(?! d’(?:amandes?|arachide))(?! à tartiner)',
  'coquillettes', 'vermicelles?(?! de riz)', 'spaghetti', 'macaronis?', 'tagliatelles?', 'penne', 'nouilles', 'lasagnes?', 'raviolis?', 'gnocchis?', 'semoule(?! de (?:maïs|riz))', 'boulgour', 'blé', 'épeautre', 'seigle',
  'orge', 'avoine', 'flocons d’avoine', 'muesli', 'granola', 'malt', 'bière', 'sauce soja', 'pâte feuilletée', 'pâte brisée', 'pâte sablée', 'pâte à pizza',
  'croissants?', 'chouquettes?', 'crêpes?', 'galettes? de blé', 'fond de tarte', 'cakes?', 'gaufres?', 'pain d’épices', 'speculoos', 'biscuits? à la cuillère',
  'madeleines?', 'quenelles?', 'chapelure', 'panure', 'roux (?:blanc|brun|blond)', 'tortillas?', 'blinis?', 'sablés?', 'boudoirs?', 'gaufrettes?', 'génoise', 'pâte à choux', 'bouchées à la reine',
  'vol-au-vent', 'feuilles de brick', 'petit épeautre', 'spätzli', 'knöpfli', 'zwieback', 'pizokel', 'croûtes?', 'zopf', 'tresse', 'gipfelis?', 'weggli', 'pâte à gâteau', 'pâte à pain', 'pâte levée', 'magronen', 'cornettes', 'hörnli',
].join('|'))
const sarrasinOnlyPattern = /farine de sarrasin/iu
const treeNutPattern = word(['amandes?', 'poudre d’amandes?', '(?<!beurre )noisettes?', 'noix(?! de (?:coco|muscade|saint-jacques|veau|beurre|jambon))', 'cerneaux de noix', 'pistaches?', 'noix de cajou', 'cajou', 'noix de pécan', 'pécan', 'macadamia', 'praliné', 'pralin', 'pralines?', 'nougatine', 'frangipane', 'massepain', 'pâte d’amandes', 'gianduja', 'pâte à tartiner', 'amaretti'].join('|'))
const peanutPattern = word(['cacahuètes?', 'arachides?', 'beurre de cacahuètes?', 'huile d’arachide'].join('|'))
const sesamePattern = word(['sésame', 'tahin', 'tahini'].join('|'))
const soyPattern = word(['soja', 'tofu', 'tamari', 'edamame', 'miso', 'tempeh', 'sauce soja'].join('|'))
const mustardPattern = word(['moutarde', 'moutardes', 'graines de moutarde'].join('|'))
const celeryPattern = word(['céleri', 'céleri-rave', 'céleri-branche', 'sel de céleri', 'celeri'].join('|'))

const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

export function inferFrenchAllergens(ingredients: readonly Ingredient[]): string[] {
  const text = ingredients.map(({ item }) => item).join(' · ')
  const allergens: string[] = []
  const glutenText = text.replace(sarrasinOnlyPattern, '')
  if (glutenPattern.test(glutenText)) allergens.push('Gluten')
  if (eggPattern.test(text)) allergens.push('Œuf')
  if (dairyPattern.test(text)) allergens.push('Lait')
  if (soyPattern.test(text)) allergens.push('Soja')
  if (fishPattern.test(text)) allergens.push('Poisson')
  if (crustaceanPattern.test(text)) allergens.push('Crustacés')
  if (molluscPattern.test(text)) allergens.push('Mollusques')
  if (peanutPattern.test(text)) allergens.push('Arachides')
  if (treeNutPattern.test(text)) allergens.push('Fruits à coque')
  if (sesamePattern.test(text)) allergens.push('Sésame')
  if (mustardPattern.test(text)) allergens.push('Moutarde')
  if (celeryPattern.test(text)) allergens.push('Céleri')
  return allergens
}

export function inferFrenchDietary(ingredients: readonly Ingredient[]): string[] {
  const text = ingredients.map(({ item }) => item).join(' · ')
  if (meatPattern.test(text)) return ['Omnivore']
  if (fishPattern.test(text) || crustaceanPattern.test(text) || molluscPattern.test(text)) return ['Pescétarien']
  if (eggPattern.test(text) || dairyPattern.test(text) || honeyPattern.test(text)) return ['Végétarien', 'Pescétarien']
  return ['Végétalien', 'Végétarien', 'Pescétarien']
}

export const frenchMeatPattern = meatPattern
export const frenchFishPattern = fishPattern

const inferBudget = (ingredients: readonly Ingredient[], fallback: Budget): Budget => {
  const text = ingredients.map(({ item }) => item).join(' · ')
  if (word('saint-jacques|homards?|langoustines?|foie gras|truffes?|morilles|turbot|sole|bar|filet de bœuf|magrets?|carré d’agneau|ris de veau').test(text)) return 'Généreux'
  if (fallback === 'Petit' && (meatPattern.test(text) || fishPattern.test(text) || crustaceanPattern.test(text) || molluscPattern.test(text))) return 'Moyen'
  return fallback
}

/* -------------------------------------------------------------------------- */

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

export const slugifyFrench = (value: string): string => value
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .toLowerCase()
  .replace(/œ/g, 'oe')
  .replace(/æ/g, 'ae')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')

const mealLabel: Record<FrenchMeal, string> = {
  breakfast: 'petit-déjeuner',
  lunch: 'déjeuner',
  dinner: 'dîner',
  snack: 'goûter',
  dessert: 'dessert',
}

const defaultRole: Record<FrenchMeal, Recipe['role']> = {
  breakfast: 'Repas complet',
  lunch: 'Plat principal',
  dinner: 'Plat principal',
  snack: 'Goûter',
  dessert: 'Dessert',
}

const calorieRange: Record<FrenchMeal, readonly [number, number]> = {
  breakfast: [150, 950],
  lunch: [250, 990],
  dinner: [200, 990],
  snack: [90, 800],
  dessert: [90, 900],
}

const keyPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const hexPattern = /^#[0-9A-Fa-f]{6}$/

function fail(message: string): never {
  throw new Error(`Catalogue français : ${message}`)
}

function validateFamily(family: FrenchFamily, meal: FrenchMeal) {
  const where = `famille ${meal}/${family.key}`
  if (!keyPattern.test(family.key)) fail(`${where} : clé invalide`)
  if (family.variants.length !== 10) fail(`${where} : ${family.variants.length} variantes au lieu de 10`)
  if (new Set(family.variants.map(({ key }) => key)).size !== 10) fail(`${where} : clés de variantes dupliquées`)
  if (new Set(family.variants.map(({ label }) => label.toLocaleLowerCase('fr'))).size !== 10) fail(`${where} : libellés de variantes dupliqués`)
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

export function createFrenchRecipes(families: readonly FrenchFamily[], config: FrenchCatalogConfig): FrenchRecipe[] {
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
      // En France, le titre affiché est le nom usuel du plat suivi de sa variante
      // (« Coquillettes au jambon et à l’emmental ») ; l’écriture locale étant le
      // français, nativeTitle et romanizedTitle reprennent ce même nom.
      const title = frenchTitleOverrides[`${family.key}/${variant.key}`] ?? `${family.nativeTitle} ${variant.label}`
      const nativeTitle = title
      const waitTime = family.waitTime + variant.waitTime

      const recipe: FrenchRecipe = {
        id: `fr-${number}-${family.key}-${variant.key}`,
        slug: `fr-${slugifyFrench(title)}`,
        country: 'FR',
        region: family.region,
        style: family.style,
        role: family.role ?? defaultRole[meal],
        familyKey: `fr-${meal}-${family.key}`,
        title,
        nativeTitle,
        romanizedTitle: nativeTitle,
        description: `${family.description} Ingrédient vedette de cette version : ${variant.mainIngredient}.`,
        culturalNote: family.context,
        category: family.category,
        mealTypes: [meal],
        prepTime: family.prepTime,
        cookTime: family.cookTime,
        totalTime: family.prepTime + family.cookTime + waitTime,
        difficulty: family.difficulty,
        budget: inferBudget(ingredients, family.budget),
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
        tags: unique(['France', 'cuisine française', mealLabel[meal], family.title, family.region, family.category.toLocaleLowerCase('fr'), ...family.tags, variant.mainIngredient.toLocaleLowerCase('fr')]),
        dietary: inferFrenchDietary(ingredients),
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
    const familyRecipes = recipes.filter((recipe) => recipe.familyKey === `fr-${meal}-${family.key}`)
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

/** Vérifie que chaque nom d’usage de `french/titles.ts` correspond à une variante réelle. */
export function assertFrenchTitleOverrides(families: readonly FrenchFamily[]) {
  const known = new Set(families.flatMap((family) => family.variants.map((variant) => `${family.key}/${variant.key}`)))
  if (known.size !== families.reduce((total, family) => total + family.variants.length, 0)) fail('clés famille/variante ambiguës entre repas')
  const unknown = Object.keys(frenchTitleOverrides).filter((key) => !known.has(key))
  if (unknown.length) fail(`noms d’usage sans variante correspondante : ${unknown.join(', ')}`)
}
