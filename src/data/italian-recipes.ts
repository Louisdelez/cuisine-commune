import type { Budget, Difficulty, Ingredient, MealType, Recipe, Season } from '../types'

type CoreMeal = Extract<MealType, 'breakfast' | 'lunch'>
type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
type ItalianRecipe = Omit<Recipe, 'country'> & { country: 'IT' }

type IngredientInput = readonly [item: string, quantity: number, unit?: string, note?: string]
type VariantInput = readonly [key: string, title: string, nativeTitle: string, mainIngredient: string, quantity?: number, unit?: string, replacedIngredient?: string]

interface ItalianVariant {
  key: string
  title: string
  nativeTitle: string
  mainIngredient: string
  ingredient: Ingredient
  replacedIngredient?: string
}

interface ItalianFamily {
  key: string
  title: string
  nativeTitle: string
  category: string
  mealType: CoreMeal
  region: string
  style: string
  context: string
  baseIngredients: Ingredient[]
  technique: string
  variants: readonly ItalianVariant[]
  role: Recipe['role']
  prepTime: number
  cookTime: number
  baseCalories: number
  baseProtein: number
  difficulty: Difficulty
  budget: Budget
  season: Season
  batchable: boolean
  leftoverFriendly: boolean
  storage: string
  emoji: string
}

interface FamilyInput {
  key: string
  title: string
  nativeTitle: string
  category: string
  mealType: CoreMeal
  region: string
  style: string
  context: string
  baseIngredients: Ingredient[]
  technique: string
  variants: readonly ItalianVariant[]
  role?: Recipe['role']
  prepTime?: number
  cookTime?: number
  baseCalories?: number
  baseProtein?: number
  difficulty?: Difficulty
  budget?: Budget
  season?: Season
  batchable?: boolean
  leftoverFriendly?: boolean
  storage?: string
  emoji?: string
}

const ing = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
})

const ingredients = (...values: IngredientInput[]): Ingredient[] => values.map((value) => ing(...value))
const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const mergeIngredients = (values: readonly Ingredient[]): Ingredient[] => {
  const merged: Ingredient[] = []
  for (const value of values) {
    const existing = merged.find((candidate) => candidate.item.toLocaleLowerCase('fr') === value.item.toLocaleLowerCase('fr')
      && candidate.unit === value.unit && candidate.note === value.note)
    if (existing && existing.quantity !== null && value.quantity !== null) existing.quantity += value.quantity
    else merged.push({ ...value })
  }
  return merged
}

const meatPattern = /(?:^|[^\p{L}])(?:bœuf|boeuf|veau|porc|agneau|poulet|dinde|viande|jambon|prosciutto|mortadelle|mortadella|pancetta|guanciale|salami|salame|saucisse|salsiccia|speck|ossobuco|ragù|ragu|saindoux)(?=$|[^\p{L}])/iu
const seafoodPattern = /(?:^|[^\p{L}])(?:poisson|thon|anchois|sardines?|crevettes?|palourdes?|moules?|calamars?|saumon|truite|morue)(?=$|[^\p{L}])|fruits de mer/iu
const eggPattern = /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?=$|[^\p{L}])|jaunes? d[’'](?:œuf|oeuf)/iu
const dairyPattern = /(?:^|[^\p{L}])(?:beurre|crème|ricotta|mascarpone|fromage|parmesan|pecorino|mozzarella|burrata|gorgonzola|fontina|scamorza|squacquerone|stracchino|provola|yaourt)(?=$|[^\p{L}])|(?:^|[^\p{L}])lait(?!\s+d[’']amandes)(?=$|[^\p{L}])/iu
const honeyPattern = /(?:^|[^\p{L}])miel(?=$|[^\p{L}])/iu
const glutenPattern = /(?:^|[^\p{L}])(?:blé|pain|pâtes?|pasta|spaghetti|orecchiette|trofie|lasagne|biscuit|brioche|cornetto|sfogliatella|focaccia|piadina|chapelure|orge|épeautre|semoule)(?=$|[^\p{L}])/iu
// L’étiquette suit les fruits à coque à déclaration obligatoire en Europe :
// pignons et châtaignes restent visibles dans les ingrédients, mais ne sont
// pas ajoutés à cette alerte réglementaire.
const nutPattern = /(?:^|[^\p{L}])(?:amandes?|noisettes?|pistaches?|noix)(?=$|[^\p{L}])/iu
const fishPattern = /(?:^|[^\p{L}])(?:poisson|thon|anchois|sardines?|saumon|truite|morue)(?=$|[^\p{L}])/iu
const crustaceanPattern = /(?:^|[^\p{L}])crevettes?(?=$|[^\p{L}])|fruits de mer/iu
const molluskPattern = /(?:^|[^\p{L}])(?:palourdes?|moules?|calamars?)(?=$|[^\p{L}])|fruits de mer/iu

const inferDiet = (text: string): DietLevel => {
  if (meatPattern.test(text)) return 'omnivore'
  if (seafoodPattern.test(text)) return 'pescetarian'
  if (eggPattern.test(text) || dairyPattern.test(text) || honeyPattern.test(text)) return 'vegetarian'
  return 'vegan'
}

const inferAllergens = (text: string): string[] => {
  const values: string[] = []
  if (glutenPattern.test(text)) values.push('Gluten')
  if (eggPattern.test(text)) values.push('Œuf')
  if (dairyPattern.test(text)) values.push('Lait')
  if (nutPattern.test(text)) values.push('Fruits à coque')
  if (fishPattern.test(text)) values.push('Poisson')
  if (crustaceanPattern.test(text)) values.push('Crustacés')
  if (molluskPattern.test(text)) values.push('Mollusques')
  if (/(?:^|[^\p{L}])céleri(?=$|[^\p{L}])/iu.test(text)) values.push('Céleri')
  if (/(?:^|[^\p{L}])moutarde(?=$|[^\p{L}])/iu.test(text)) values.push('Moutarde')
  if (/(?:^|[^\p{L}])sésame(?=$|[^\p{L}])/iu.test(text)) values.push('Sésame')
  return values
}

const variants = (values: readonly VariantInput[]): readonly ItalianVariant[] => values.map(([
  key, title, nativeTitle, mainIngredient, quantity = 220, unit = 'g', replacedIngredient,
]) => ({ key, title, nativeTitle, mainIngredient, ingredient: ing(mainIngredient, quantity, unit), ...(replacedIngredient ? { replacedIngredient } : {}) }))

const family = (value: FamilyInput): ItalianFamily => ({
  ...value,
  role: value.role ?? 'Repas complet',
  prepTime: value.prepTime ?? 24,
  cookTime: value.cookTime ?? 30,
  baseCalories: value.baseCalories ?? 320,
  baseProtein: value.baseProtein ?? 8,
  difficulty: value.difficulty ?? 'Facile',
  budget: value.budget ?? 'Petit',
  season: value.season ?? 'Toute l’année',
  batchable: value.batchable ?? true,
  leftoverFriendly: value.leftoverFriendly ?? true,
  storage: value.storage ?? 'Conserver au réfrigérateur dans une boîte hermétique pendant deux jours et réchauffer doucement une seule fois.',
  emoji: value.emoji ?? (value.mealType === 'breakfast' ? '☕' : '🍝'),
})

const filledPastryVariants = variants([
  ['crema', 'à la crème pâtissière', 'alla crema pasticcera', 'crème pâtissière', 240, 'g'],
  ['albicocca', 'à la confiture d’abricot', 'alla confettura di albicocche', 'confiture d’abricot', 190, 'g'],
  ['gianduia', 'au gianduia', 'al gianduia', 'crème gianduia aux noisettes', 200, 'g'],
  ['pistacchio', 'à la crème de pistache', 'alla crema di pistacchio', 'crème de pistache', 200, 'g'],
  ['ricotta', 'à la ricotta citronnée', 'alla ricotta e limone', 'ricotta citronnée', 250, 'g', 'ricotta'],
  ['mela', 'aux pommes et à la cannelle', 'alle mele e cannella', 'pommes à la cannelle', 280, 'g'],
  ['arancia', 'à la marmelade d’orange', 'alla marmellata di arance', 'marmelade d’orange', 190, 'g'],
  ['limone', 'à la crème de citron', 'alla crema di limone', 'crème de citron', 210, 'g'],
  ['mandorla', 'aux amandes', 'alle mandorle', 'pâte d’amandes', 180, 'g'],
  ['amarena', 'aux griottes amarena', 'alle amarene', 'griottes amarena', 220, 'g'],
])

const creamVariants = variants([
  ['panna', 'à la crème fouettée', 'con panna montata', 'crème fouettée', 300, 'g'],
  ['cacao', 'à la crème au cacao', 'con panna al cacao', 'crème fouettée au cacao', 300, 'g'],
  ['caffe', 'à la crème au café', 'con panna al caffè', 'crème fouettée au café', 300, 'g'],
  ['pistacchio', 'à la crème de pistache', 'con crema al pistacchio', 'crème de pistache', 240, 'g'],
  ['fragola', 'aux fraises et à la crème', 'con panna e fragole', 'crème fouettée et fraises fraîches', 500, 'g'],
  ['arancia', 'à l’orange confite', 'con arancia candita', 'orange confite', 180, 'g'],
  ['ricotta', 'à la ricotta', 'con ricotta montata', 'ricotta fouettée', 300, 'g'],
  ['zabaione', 'au sabayon', 'con crema allo zabaione', 'crème au sabayon', 260, 'g'],
  ['gianduia', 'au gianduia', 'con crema gianduia', 'crème gianduia aux noisettes', 240, 'g'],
  ['mandorla', 'aux amandes', 'con crema di mandorle', 'crème d’amandes', 230, 'g'],
])

const graffaVariants = variants([
  ['zucchero', 'au sucre semoule', 'allo zucchero', 'sucre semoule', 120, 'g'],
  ['cannella', 'au sucre et à la cannelle', 'allo zucchero e cannella', 'sucre à la cannelle', 130, 'g'],
  ['limone', 'au citron de Sorrente', 'al limone di Sorrento', 'zeste de citron de Sorrente', 30, 'g'],
  ['arancia', 'à l’orange', 'all’arancia', 'zeste d’orange', 35, 'g'],
  ['crema', 'à la crème pâtissière', 'alla crema pasticcera', 'crème pâtissière', 230, 'g'],
  ['pistacchio', 'à la pistache', 'al pistacchio', 'crème de pistache', 210, 'g'],
  ['cioccolato', 'au chocolat', 'al cioccolato', 'crème au chocolat noir', 210, 'g'],
  ['ricotta', 'à la ricotta citronnée', 'alla ricotta e limone', 'ricotta citronnée', 240, 'g'],
  ['mela', 'aux petits dés de pomme', 'alle mele', 'pommes en petits dés', 220, 'g'],
  ['miele', 'au miel de fleurs', 'al miele millefiori', 'miel de fleurs', 110, 'g'],
])

const cakeVariants = variants([
  ['limone', 'au citron', 'al limone', 'zeste et jus de citron', 90, 'g'],
  ['arancia', 'à l’orange', 'all’arancia', 'orange non traitée', 240, 'g'],
  ['mela', 'aux pommes', 'alle mele', 'pommes', 420, 'g'],
  ['pera', 'aux poires', 'alle pere', 'poires', 420, 'g'],
  ['yogurt', 'au yaourt', 'allo yogurt', 'yaourt entier', 320, 'g', 'yaourt entier'],
  ['ricotta', 'à la ricotta', 'alla ricotta', 'ricotta', 300, 'g'],
  ['cioccolato', 'au chocolat noir', 'al cioccolato fondente', 'chocolat noir', 220, 'g'],
  ['mandorla', 'aux amandes', 'alle mandorle', 'amandes moulues', 200, 'g'],
  ['nocciola', 'aux noisettes', 'alle nocciole', 'noisettes grillées', 200, 'g'],
  ['caffe', 'au café', 'al caffè', 'café espresso', 100, 'ml'],
])

const breadToppingVariants = variants([
  ['olio', 'à l’huile d’olive', 'all’olio extravergine', 'huile d’olive extra-vierge', 70, 'ml', 'huile d’olive'],
  ['pomodoro', 'à la tomate et à l’origan', 'al pomodoro e origano', 'tomates et origan', 300, 'g'],
  ['ricotta-miele', 'à la ricotta et au miel', 'con ricotta e miele', 'ricotta et miel', 260, 'g'],
  ['confettura', 'à la confiture de fruits rouges', 'con confettura ai frutti rossi', 'confiture de fruits rouges', 190, 'g'],
  ['nocciola', 'à la crème de noisette', 'con crema di nocciole', 'crème de noisettes', 190, 'g'],
  ['prosciutto', 'au jambon cru', 'con prosciutto crudo', 'jambon cru', 180, 'g'],
  ['mortadella', 'à la mortadelle', 'con mortadella', 'mortadelle', 200, 'g'],
  ['formaggio', 'au fromage frais', 'con formaggio fresco', 'fromage frais', 240, 'g'],
  ['verdure', 'aux légumes grillés', 'con verdure grigliate', 'légumes grillés', 340, 'g'],
  ['acciughe', 'aux anchois et câpres', 'con acciughe e capperi', 'anchois et câpres', 140, 'g'],
])

const marmellataVariants = variants([
  ['albicocca', 'à la confiture d’abricot', 'con confettura di albicocche', 'abricots', 520, 'g'],
  ['fragola', 'à la confiture de fraise', 'con confettura di fragole', 'fraises', 520, 'g'],
  ['ciliegia', 'à la confiture de cerise', 'con confettura di ciliegie', 'cerises dénoyautées', 520, 'g'],
  ['pesca', 'à la confiture de pêche', 'con confettura di pesche', 'pêches', 520, 'g'],
  ['fico', 'à la confiture de figue', 'con confettura di fichi', 'figues', 520, 'g'],
  ['prugna', 'à la confiture de prune', 'con confettura di prugne', 'prunes', 520, 'g'],
  ['frutti-bosco', 'à la confiture de fruits des bois', 'con confettura ai frutti di bosco', 'fruits des bois', 520, 'g'],
  ['arancia', 'à la marmelade d’orange', 'con marmellata di arance', 'oranges non traitées', 520, 'g'],
  ['limone', 'à la marmelade de citron', 'con marmellata di limoni', 'citrons non traités', 520, 'g'],
  ['castagna', 'à la crème de châtaigne', 'con crema di castagne', 'châtaignes cuites', 520, 'g'],
])

const focacciaGenoveseVariants = variants([
  ['classica', 'classique à la saumure', 'classica con salamoia', 'saumure à l’huile d’olive', 120, 'ml', 'saumure légère'],
  ['cipolla', 'aux oignons', 'con le cipolle', 'oignons doux', 340, 'g'],
  ['olive', 'aux olives taggiasche', 'con olive taggiasche', 'olives taggiasche', 190, 'g'],
  ['rosmarino', 'au romarin', 'al rosmarino', 'romarin frais', 28, 'g'],
  ['salvia', 'à la sauge', 'alla salvia', 'sauge fraîche', 24, 'g'],
  ['patate', 'aux pommes de terre', 'con le patate', 'pommes de terre', 460, 'g'],
  ['pomodorini', 'aux tomates cerises', 'con pomodorini', 'tomates cerises', 380, 'g'],
  ['stracchino', 'au stracchino', 'allo stracchino', 'stracchino', 300, 'g'],
  ['acciughe', 'aux anchois', 'con le acciughe', 'anchois', 130, 'g'],
  ['farinata', 'garnie de farinata', 'con la farinata', 'farinata de pois chiches', 360, 'g'],
])

const focacciaBareseVariants = variants([
  ['classica', 'classique aux tomates et olives', 'classica con pomodori e olive', 'origan des Pouilles', 22, 'g'],
  ['pomodorini', 'aux tomates cerises', 'con pomodorini', 'tomates cerises', 420, 'g', 'tomates cerises'],
  ['olive-baresane', 'aux olives baresane', 'con olive baresane', 'olives baresane', 190, 'g', 'olives'],
  ['cipolla', 'aux oignons rouges', 'con cipolle rosse', 'oignons rouges', 320, 'g'],
  ['patate', 'aux fines pommes de terre', 'con patate', 'pommes de terre en fines rondelles', 420, 'g'],
  ['cime-rapa', 'aux pousses de navet', 'con cime di rapa', 'pousses de navet', 420, 'g'],
  ['melanzane', 'aux aubergines', 'con melanzane', 'aubergines rôties', 420, 'g'],
  ['zucchine', 'aux courgettes', 'con zucchine', 'courgettes', 420, 'g'],
  ['capperi', 'aux câpres', 'con capperi', 'câpres dessalées', 90, 'g'],
  ['acciughe', 'aux anchois', 'con acciughe', 'anchois', 130, 'g'],
])

const granitaVariants = variants([
  ['mandorla', 'aux amandes', 'alla mandorla', 'lait d’amandes', 500, 'ml'],
  ['limone', 'au citron', 'al limone', 'jus de citron', 280, 'ml'],
  ['caffe', 'au café', 'al caffè', 'café espresso', 420, 'ml'],
  ['fragola', 'aux fraises', 'alla fragola', 'fraises', 520, 'g'],
  ['gelsi', 'aux mûres de mûrier', 'ai gelsi neri', 'mûres de mûrier', 500, 'g'],
  ['pistacchio', 'à la pistache de Bronte', 'al pistacchio di Bronte', 'pistaches de Bronte', 220, 'g'],
  ['pesca', 'à la pêche', 'alla pesca', 'pêches', 520, 'g'],
  ['mandarino', 'à la mandarine', 'al mandarino', 'jus de mandarine', 450, 'ml'],
  ['fico', 'aux figues', 'ai fichi', 'figues fraîches', 520, 'g'],
  ['anguria', 'à la pastèque', 'all’anguria', 'pastèque', 650, 'g'],
])

const polentaVariants = variants([
  ['latte', 'au lait entier', 'al latte intero', 'lait entier', 850, 'ml', 'lait entier'],
  ['capra', 'au lait de chèvre', 'al latte di capra', 'lait de chèvre', 850, 'ml', 'lait entier'],
  ['miele', 'au miel de montagne', 'al miele di montagna', 'miel de montagne', 110, 'g'],
  ['castagna', 'à la farine de châtaigne', 'alla farina di castagne', 'farine de châtaigne', 180, 'g'],
  ['mela', 'aux pommes', 'alle mele', 'pommes en dés', 300, 'g'],
  ['pera', 'aux poires', 'alle pere', 'poires en dés', 300, 'g'],
  ['nocciola', 'aux noisettes', 'alle nocciole', 'noisettes grillées', 130, 'g'],
  ['cacao', 'au cacao', 'al cacao', 'cacao non sucré', 45, 'g'],
  ['uvetta', 'aux raisins secs', 'all’uvetta', 'raisins secs', 150, 'g'],
  ['burro', 'au beurre noisette', 'al burro nocciola', 'beurre bruni', 100, 'g'],
])

const biscuitVariants = variants([
  ['anice', 'à l’anis', 'all’anice', 'graines d’anis', 25, 'g'],
  ['limone', 'au citron', 'al limone', 'zeste de citron', 30, 'g'],
  ['arancia', 'à l’orange', 'all’arancia', 'zeste d’orange', 35, 'g'],
  ['mandorla', 'aux amandes', 'alle mandorle', 'amandes', 180, 'g'],
  ['nocciola', 'aux noisettes', 'alle nocciole', 'noisettes', 180, 'g'],
  ['cioccolato', 'aux pépites de chocolat', 'con gocce di cioccolato', 'pépites de chocolat noir', 180, 'g'],
  ['caffe', 'au café', 'al caffè', 'café espresso', 90, 'ml'],
  ['miele', 'au miel', 'al miele', 'miel', 130, 'g'],
  ['uvetta', 'aux raisins secs', 'all’uvetta', 'raisins secs', 170, 'g'],
  ['sesamo', 'au sésame', 'al sesamo', 'graines de sésame', 100, 'g'],
])

const breakfastFamilies: ItalianFamily[] = [
  family({ key: 'cornetto', title: 'Cornetto italien', nativeTitle: 'Cornetto italiano', category: 'Viennoiseries italiennes', mealType: 'breakfast', region: 'Italie centrale et nationale', style: 'Petit-déjeuner au bar', context: 'Au bar italien, le cornetto accompagne le cappuccino; sa pâte levée, moins beurrée qu’un croissant français, peut être simple ou garnie après cuisson.', baseIngredients: ingredients(['farine de blé', 650, 'g'], ['lait entier', 260, 'ml'], ['œufs', 3, 'pièces'], ['beurre', 150, 'g'], ['sucre', 120, 'g'], ['levure boulangère', 12, 'g'], ['sel fin', 8, 'g']), technique: 'Pétrir, laisser lever lentement, laminer avec mesure, façonner les croissants puis les cuire jusqu’à obtenir une mie souple et une croûte dorée.', variants: filledPastryVariants, prepTime: 95, cookTime: 20, difficulty: 'Intermédiaire', baseCalories: 330, emoji: '🥐' }),
  family({ key: 'maritozzo', title: 'Maritozzo romain', nativeTitle: 'Maritozzo romano', category: 'Brioches romaines', mealType: 'breakfast', region: 'Rome et Latium', style: 'Petit-déjeuner de pâtisserie romaine', context: 'Le maritozzo est un petit pain brioché romain fendu après cuisson et généreusement rempli, dans sa forme moderne la plus connue, de crème fouettée.', baseIngredients: ingredients(['farine de blé', 650, 'g'], ['lait entier', 250, 'ml'], ['œufs', 2, 'pièces'], ['huile d’olive', 70, 'ml'], ['sucre', 130, 'g'], ['levure boulangère', 12, 'g'], ['zeste d’orange', 20, 'g']), technique: 'Développer une pâte souple parfumée aux agrumes, la laisser lever deux fois, cuire les petits pains puis les fendre froids sans séparer les moitiés.', variants: creamVariants, prepTime: 90, cookTime: 18, difficulty: 'Intermédiaire', baseCalories: 350, emoji: '🥯' }),
  family({ key: 'brioche-col-tuppo', title: 'Brioche col tuppo', nativeTitle: 'Brioche col tuppo siciliana', category: 'Brioches siciliennes', mealType: 'breakfast', region: 'Sicile', style: 'Petit-déjeuner sicilien de café', context: 'Reconnaissable à sa petite boule sommitale, la brioche col tuppo est servie en Sicile avec granita ou glace et possède une mie légère parfumée aux agrumes.', baseIngredients: ingredients(['farine de blé', 680, 'g'], ['lait entier', 260, 'ml'], ['œufs', 3, 'pièces'], ['beurre', 140, 'g'], ['sucre', 130, 'g'], ['levure boulangère', 12, 'g'], ['zeste de citron', 20, 'g']), technique: 'Pétrir jusqu’au voile, laisser maturer, fixer une petite boule sur chaque brioche sans l’écraser puis dorer et cuire uniformément.', variants: filledPastryVariants, prepTime: 105, cookTime: 20, difficulty: 'Intermédiaire', baseCalories: 345, emoji: '🍞' }),
  family({ key: 'sfogliatella', title: 'Sfogliatella napolitaine', nativeTitle: 'Sfogliatella napoletana', category: 'Pâtisseries feuilletées napolitaines', mealType: 'breakfast', region: 'Naples et Campanie', style: 'Petit-déjeuner de pasticceria', context: 'La sfogliatella riccia superpose de très fines couches croustillantes autour d’une farce de semoule et ricotta parfumée; elle se mange encore tiède à Naples.', baseIngredients: ingredients(['farine de blé', 620, 'g'], ['eau pour la pâte', 250, 'ml'], ['saindoux', 150, 'g'], ['sel fin', 7, 'g'], ['semoule fine', 180, 'g'], ['eau pour cuire la semoule', 520, 'ml'], ['ricotta', 420, 'g'], ['œufs', 2, 'pièces'], ['sucre', 190, 'g'], ['zeste d’orange', 25, 'g']), technique: 'Pétrir la farine avec l’eau destinée à la pâte et le sel jusqu’à obtenir une pâte ferme, la laisser détendre, puis l’étirer en un ruban presque transparent. Étaler le saindoux sur toute la surface, rouler très serré et raffermir le rouleau au froid. Porter l’eau réservée à la farce à frémissement, y verser la semoule en pluie et remuer jusqu’à épaississement; laisser refroidir complètement, puis incorporer la ricotta, les œufs, le sucre et le zeste d’orange. Détailler le rouleau, ouvrir chaque coquille avec les pouces, garnir de farce puis cuire à chaleur vive jusqu’à ce que les feuillets soient bien croustillants.', variants: filledPastryVariants, prepTime: 135, cookTime: 32, difficulty: 'Intermédiaire', budget: 'Moyen', baseCalories: 410, emoji: '🥐' }),
  family({ key: 'pasticciotto', title: 'Pasticciotto leccese', nativeTitle: 'Pasticciotto leccese', category: 'Tartelettes des Pouilles', mealType: 'breakfast', region: 'Lecce et Salento', style: 'Petit-déjeuner de bar salentin', context: 'Dans le Salento, le pasticciotto est une petite pâtisserie ovale de pâte sablée, traditionnellement remplie de crème et dégustée chaude au petit-déjeuner.', baseIngredients: ingredients(['farine de blé pour la pâte', 600, 'g'], ['beurre pour la pâte', 260, 'g'], ['œufs pour la pâte', 2, 'pièces'], ['sucre pour la pâte', 130, 'g'], ['lait entier pour la crème', 500, 'ml'], ['jaunes d’œufs pour la crème', 4, 'pièces'], ['sucre pour la crème', 100, 'g'], ['fécule de maïs', 55, 'g'], ['zeste de citron', 20, 'g']), technique: 'Sabler la farine avec le beurre et le sucre destinés à la pâte, incorporer les œufs de la pâte sans pétrir puis laisser cette pâte reposer au froid. Chauffer le lait avec le zeste; fouetter séparément les jaunes avec le sucre destiné à la crème et la fécule, verser le lait chaud, remettre sur feu doux et remuer jusqu’à épaississement. Refroidir cette crème pâtissière à cœur. Foncer les moules ovales, déposer la crème froide, sceller avec un couvercle fin puis cuire jusqu’à franche coloration.', variants: filledPastryVariants, prepTime: 70, cookTime: 28, difficulty: 'Intermédiaire', baseCalories: 390, emoji: '🥧' }),
  family({ key: 'bombolone', title: 'Bombolone toscan', nativeTitle: 'Bombolone toscano', category: 'Beignets italiens', mealType: 'breakfast', region: 'Toscane et Italie centrale', style: 'Petit-déjeuner de plage et de bar', context: 'Le bombolone est un beignet rond sans trou, frit puis roulé dans le sucre; en Toscane il est vendu au bar et sur les plages, souvent garni à la minute.', baseIngredients: ingredients(['farine de blé', 680, 'g'], ['lait entier', 280, 'ml'], ['œufs', 2, 'pièces'], ['beurre', 100, 'g'], ['sucre', 130, 'g'], ['levure boulangère', 14, 'g'], ['sel fin', 8, 'g'], ['huile de friture', 900, 'ml']), technique: 'Délayer la levure dans le lait tiède, puis pétrir avec la farine, les œufs et le sucre; incorporer le beurre souple et le sel, et poursuivre jusqu’à obtenir une pâte lisse et élastique. Laisser lever jusqu’au double du volume, abaisser sans chasser tout le gaz, découper des disques puis les laisser lever une seconde fois. Frire dans l’huile à température stable jusqu’à cuisson complète des deux faces, égoutter soigneusement et laisser tiédir sur une grille.', variants: filledPastryVariants, prepTime: 105, cookTime: 24, difficulty: 'Intermédiaire', leftoverFriendly: false, baseCalories: 420, emoji: '🍩' }),
  family({ key: 'graffa', title: 'Graffa napolitaine', nativeTitle: 'Graffa napoletana', category: 'Beignets de pomme de terre', mealType: 'breakfast', region: 'Naples et Campanie', style: 'Petit-déjeuner de friture napolitaine', context: 'La graffa napolitaine est un anneau levé dont la pâte peut contenir de la pomme de terre; elle est frite, sucrée et servie fraîche dans les bars de Campanie.', baseIngredients: ingredients(['farine de blé', 620, 'g'], ['pommes de terre', 280, 'g'], ['lait entier', 210, 'ml'], ['œufs', 2, 'pièces'], ['beurre', 90, 'g'], ['sucre', 120, 'g'], ['levure boulangère', 12, 'g'], ['huile de friture', 900, 'ml']), technique: 'Délayer la levure boulangère dans le lait tiède, pétrir avec la farine, les œufs, le beurre, le sucre et une purée de pomme de terre parfaitement sèche, puis laisser lever jusqu’au double du volume. Former des anneaux réguliers, les laisser lever une seconde fois puis frire sans surcharger le bain.', variants: graffaVariants, prepTime: 100, cookTime: 24, difficulty: 'Intermédiaire', leftoverFriendly: false, baseCalories: 405, emoji: '🍩' }),
  family({ key: 'veneziana', title: 'Veneziana milanaise', nativeTitle: 'Veneziana milanese', category: 'Brioches lombardes', mealType: 'breakfast', region: 'Milan et Lombardie', style: 'Petit-déjeuner de pasticceria lombarde', context: 'La veneziana est une brioche ronde et souple, souvent surmontée de crème et de sucre en grains; elle appartient au répertoire classique des bars milanais.', baseIngredients: ingredients(['farine de blé', 670, 'g'], ['lait entier', 260, 'ml'], ['œufs', 3, 'pièces'], ['beurre', 160, 'g'], ['sucre', 130, 'g'], ['levure boulangère', 12, 'g'], ['sel fin', 8, 'g'], ['sucre en grains', 80, 'g']), technique: 'Délayer la levure dans le lait tiède, pétrir avec la farine, les œufs et le sucre, puis incorporer le beurre souple et le sel jusqu’à obtenir une pâte élastique. Laisser lever jusqu’au double du volume, diviser, bouler avec tension puis laisser lever une seconde fois sans laisser croûter les brioches.', variants: filledPastryVariants, prepTime: 115, cookTime: 22, difficulty: 'Intermédiaire', baseCalories: 360, emoji: '🧁' }),
  family({ key: 'ciambella-romagnola', title: 'Ciambella romagnole', nativeTitle: 'Ciambella romagnola', category: 'Gâteaux rustiques régionaux', mealType: 'breakfast', region: 'Émilie-Romagne', style: 'Petit-déjeuner familial à trancher', context: 'La ciambella romagnola est un gâteau rustique allongé plutôt qu’un anneau, parsemé de sucre et coupé en tranches pour être trempé dans une boisson chaude.', baseIngredients: ingredients(['farine de blé', 620, 'g'], ['œufs', 3, 'pièces'], ['beurre', 160, 'g'], ['sucre', 220, 'g'], ['lait entier', 160, 'ml'], ['levure chimique', 16, 'g'], ['sel fin', 5, 'g'], ['sucre en grains', 70, 'g']), technique: 'Fouetter les œufs avec le sucre, incorporer le beurre fondu et refroidi puis le lait, et ajouter la farine, la levure chimique et le sel sans trop travailler. Façonner un pain large directement sur une plaque chemisée, parsemer de sucre en grains puis cuire jusqu’à ce que la tranche reste friable mais non sèche.', variants: cakeVariants, prepTime: 20, cookTime: 38, baseCalories: 340, emoji: '🍰' }),
  family({ key: 'pane-burro-marmellata', title: 'Pain, beurre et confiture', nativeTitle: 'Pane, burro e marmellata', category: 'Tartines italiennes', mealType: 'breakfast', region: 'Toute l’Italie', style: 'Petit-déjeuner domestique classique', context: 'Pain légèrement grillé, beurre et confiture composent un petit-déjeuner domestique courant, simple et variable selon les fruits conservés dans chaque région.', baseIngredients: ingredients(['pain de blé au levain', 520, 'g'], ['beurre', 160, 'g'], ['sucre', 180, 'g'], ['jus de citron', 35, 'ml'], ['eau', 90, 'ml'], ['sel fin', 4, 'g']), technique: 'Cuire le fruit choisi avec le sucre, le citron et l’eau jusqu’à une confiture souple; griller le pain sans le dessécher puis le beurrer et le garnir.', variants: marmellataVariants, prepTime: 18, cookTime: 25, difficulty: 'Très facile', batchable: true, baseCalories: 285, emoji: '🍞' }),
  family({ key: 'fette-biscottate', title: 'Fette biscottate artisanales', nativeTitle: 'Fette biscottate artigianali', category: 'Pains grillés du petit-déjeuner', mealType: 'breakfast', region: 'Toute l’Italie', style: 'Petit-déjeuner domestique croustillant', context: 'Les fette biscottate sont cuites une première fois en pain moulé, refroidies, tranchées puis desséchées; elles accueillent miel, confiture ou garnitures salées.', baseIngredients: ingredients(['farine de blé', 650, 'g'], ['lait entier', 250, 'ml'], ['huile d’olive', 70, 'ml'], ['sucre', 70, 'g'], ['levure boulangère', 12, 'g'], ['sel fin', 9, 'g'], ['eau', 120, 'ml']), technique: 'Délayer la levure dans le mélange tiède de lait et d’eau, puis pétrir avec la farine et le sucre; incorporer toute l’huile d’olive et enfin le sel jusqu’à obtenir une pâte lisse. Laisser lever jusqu’au double du volume, façonner un pâton serré dans un moule long puis laisser lever une seconde fois. Cuire ce pain, le démouler et le refroidir complètement avant de le trancher; dessécher ensuite les tranches à four doux sur leurs deux faces et les laisser refroidir sur une grille.', variants: breadToppingVariants, prepTime: 100, cookTime: 55, difficulty: 'Intermédiaire', storage: 'Conserver les tranches parfaitement refroidies jusqu’à deux semaines dans une boîte métallique hermétique à l’abri de l’humidité.', baseCalories: 300, emoji: '🍞' }),
  family({ key: 'crostata', title: 'Crostata familiale', nativeTitle: 'Crostata della nonna', category: 'Tartes italiennes à croisillons', mealType: 'breakfast', region: 'Toute l’Italie', style: 'Petit-déjeuner familial du dimanche', context: 'La crostata à la pasta frolla et aux croisillons est un classique domestique italien, préparé avec les confitures de saison et découpé au petit-déjeuner.', baseIngredients: ingredients(['farine de blé', 560, 'g'], ['beurre', 250, 'g'], ['œufs', 3, 'pièces'], ['sucre', 210, 'g'], ['zeste de citron', 20, 'g'], ['sel fin', 5, 'g'], ['levure chimique', 8, 'g']), technique: 'Sabler rapidement la pasta frolla, la laisser reposer au froid, foncer sans chauffer le beurre puis poser des croisillons fins avant cuisson.', variants: filledPastryVariants, prepTime: 45, cookTime: 38, difficulty: 'Intermédiaire', baseCalories: 390, emoji: '🥧' }),
  family({ key: 'ciambellone', title: 'Ciambellone de maison', nativeTitle: 'Ciambellone casalingo', category: 'Gâteaux italiens du matin', mealType: 'breakfast', region: 'Italie centrale et nationale', style: 'Petit-déjeuner familial moelleux', context: 'Le ciambellone est un grand gâteau en couronne, moelleux et peu sophistiqué, préparé à la maison pour plusieurs matins et trempé dans le café ou le lait.', baseIngredients: ingredients(['farine de blé', 520, 'g'], ['œufs', 4, 'pièces'], ['sucre', 230, 'g'], ['lait entier', 240, 'ml'], ['huile d’olive douce', 150, 'ml'], ['levure chimique', 16, 'g'], ['sel fin', 5, 'g']), technique: 'Fouetter les œufs avec le sucre, émulsionner avec le lait et l’huile, puis incorporer la farine, la levure chimique et le sel sans faire retomber la masse. Verser l’appareil dans un moule en couronne et cuire jusqu’à ce qu’une lame ressorte sans pâte crue.', variants: cakeVariants, prepTime: 18, cookTime: 42, baseCalories: 345, emoji: '🍰' }),
  family({ key: 'torta-paradiso', title: 'Torta paradiso', nativeTitle: 'Torta paradiso pavese', category: 'Gâteaux lombards', mealType: 'breakfast', region: 'Pavie et Lombardie', style: 'Petit-déjeuner de pâtisserie fine', context: 'Née dans la tradition pâtissière de Pavie, la torta paradiso se distingue par une mie aérienne riche en beurre, poudrée de sucre glace et servie en parts.', baseIngredients: ingredients(['farine de blé', 300, 'g'], ['fécule de pomme de terre', 220, 'g'], ['beurre', 280, 'g'], ['œufs', 5, 'pièces'], ['sucre', 260, 'g'], ['levure chimique', 12, 'g'], ['sucre glace', 70, 'g']), technique: 'Crémer longuement le beurre avec le sucre, incorporer les œufs progressivement puis la farine, la fécule et la levure tamisées afin de préserver une mie très légère. Verser dans le moule, cuire jusqu’à ce qu’une lame ressorte sans pâte crue, laisser refroidir puis poudrer une seule fois avec tout le sucre glace.', variants: cakeVariants, prepTime: 25, cookTime: 42, difficulty: 'Intermédiaire', baseCalories: 420, emoji: '🍰' }),
  family({ key: 'plumcake-yogurt', title: 'Plumcake italien', nativeTitle: 'Plumcake italiano', category: 'Cakes italiens du petit-déjeuner', mealType: 'breakfast', region: 'Toute l’Italie', style: 'Petit-déjeuner domestique moderne', context: 'Le plumcake au yaourt est devenu un incontournable des petits-déjeuners domestiques italiens, apprécié pour sa mie humide et sa découpe facile en tranches.', baseIngredients: ingredients(['farine de blé', 480, 'g'], ['yaourt entier', 320, 'g'], ['œufs', 4, 'pièces'], ['sucre', 210, 'g'], ['huile de tournesol', 140, 'ml'], ['levure chimique', 16, 'g'], ['sel fin', 5, 'g']), technique: 'Émulsionner les œufs avec le sucre, le yaourt et l’huile, puis incorporer la farine, la levure chimique et le sel sans insister. Verser l’appareil dans un moule long et cuire à chaleur modérée jusqu’à ce qu’une lame ressorte sans pâte crue.', variants: cakeVariants, prepTime: 16, cookTime: 43, baseCalories: 330, emoji: '🍰' }),
  family({ key: 'focaccia-genovese', title: 'Focaccia génoise', nativeTitle: 'Focaccia genovese', category: 'Focaccias ligures', mealType: 'breakfast', region: 'Gênes et Ligurie', style: 'Petit-déjeuner salé de boulangerie', context: 'À Gênes, la focaccia à l’huile et à la saumure se mange dès le matin, parfois trempée dans le cappuccino; ses alvéoles retiennent l’huile parfumée.', baseIngredients: ingredients(['farine de blé', 700, 'g'], ['eau', 470, 'ml'], ['huile d’olive extra-vierge', 130, 'ml'], ['levure boulangère', 10, 'g'], ['sel fin', 14, 'g'], ['malt d’orge', 15, 'g'], ['saumure légère', 100, 'ml']), technique: 'Pétrir la farine avec l’eau, la levure, le malt, le sel et 40 ml d’huile d’olive jusqu’à obtenir une pâte souple; laisser lever jusqu’au double du volume. Huiler la plaque avec 45 ml d’huile, y étaler la pâte sans la dégazer complètement puis laisser lever une seconde fois. Imprimer de profondes alvéoles avec les doigts, émulsionner les 45 ml d’huile restants avec la saumure, répartir cette émulsion une seule fois sur la surface puis cuire jusqu’aux bords croustillants et au-dessous bien doré.', variants: focacciaGenoveseVariants, prepTime: 115, cookTime: 22, difficulty: 'Intermédiaire', baseCalories: 355, emoji: '🫓' }),
  family({ key: 'focaccia-barese', title: 'Focaccia de Bari', nativeTitle: 'Focaccia barese', category: 'Focaccias des Pouilles', mealType: 'breakfast', region: 'Bari et Pouilles', style: 'Petit-déjeuner salé de panificio', context: 'La focaccia barese contient souvent de la pomme de terre dans la pâte et porte tomates, olives et origan; les panifici la vendent chaude dès le matin.', baseIngredients: ingredients(['farine de blé dur', 620, 'g'], ['pommes de terre', 250, 'g'], ['eau', 430, 'ml'], ['huile d’olive extra-vierge', 120, 'ml'], ['levure boulangère', 12, 'g'], ['sel fin', 12, 'g'], ['tomates cerises', 420, 'g'], ['olives', 150, 'g']), technique: 'Pétrir avec la pomme de terre écrasée et le sel, laisser lever dans un moule largement huilé, enfoncer les tomates et les olives puis cuire pour obtenir un dessous croustillant.', variants: focacciaBareseVariants, prepTime: 90, cookTime: 28, difficulty: 'Intermédiaire', baseCalories: 380, emoji: '🫓' }),
  family({ key: 'granita-brioche', title: 'Granita avec brioche', nativeTitle: 'Granita con brioche', category: 'Petits-déjeuners glacés siciliens', mealType: 'breakfast', region: 'Sicile orientale', style: 'Petit-déjeuner estival de café', context: 'En Sicile, surtout autour de Catane et Messine, la granita à texture cristalline est consommée au petit-déjeuner avec une brioche col tuppo.', baseIngredients: ingredients(['eau pour la granita', 700, 'ml'], ['sucre pour la granita', 170, 'g'], ['farine de blé pour les brioches', 430, 'g'], ['lait entier pour les brioches', 160, 'ml'], ['œufs pour les brioches', 2, 'pièces'], ['beurre pour les brioches', 90, 'g'], ['sucre pour les brioches', 50, 'g'], ['levure boulangère', 9, 'g'], ['sel fin', 7, 'g']), technique: 'Pétrir la farine avec le lait, les œufs, le sucre destiné aux brioches, la levure et le sel, puis incorporer le beurre et poursuivre jusqu’à obtenir une pâte élastique. Laisser lever, façonner chaque brioche avec sa petite boule sommitale, laisser lever une seconde fois puis cuire jusqu’à obtenir une mie cuite et souple. Dissoudre le sucre destiné à la granita dans l’eau destinée à la granita, refroidir ce sirop, incorporer le parfum choisi, congeler en brassant régulièrement pour former de petits cristaux et servir avec les brioches fraîches.', variants: granitaVariants, prepTime: 125, cookTime: 22, season: 'Été', batchable: false, baseCalories: 330, emoji: '🍧' }),
  family({ key: 'polenta-latte', title: 'Polenta au lait', nativeTitle: 'Polenta e latte', category: 'Bouillies alpines de maïs', mealType: 'breakfast', region: 'Piémont, Lombardie et Vénétie alpine', style: 'Petit-déjeuner rural montagnard', context: 'Dans les campagnes du Nord, des restes de polenta ou une polenta fraîche pouvaient être servis avec du lait chaud au petit-déjeuner, surtout en saison froide.', baseIngredients: ingredients(['farine de maïs', 420, 'g'], ['eau', 1100, 'ml'], ['lait entier', 650, 'ml'], ['sel fin', 7, 'g'], ['beurre', 70, 'g'], ['sucre', 60, 'g']), technique: 'Verser la farine de maïs en pluie, remuer jusqu’à cuisson complète puis détendre chaque portion avec le lait chaud sans perdre sa texture.', variants: polentaVariants, prepTime: 10, cookTime: 42, season: 'Hiver', baseCalories: 320, emoji: '🥣' }),
  family({ key: 'biscotti-inzuppo', title: 'Biscuits à tremper', nativeTitle: 'Biscotti da inzuppo', category: 'Biscuits italiens du matin', mealType: 'breakfast', region: 'Italie méridionale et nationale', style: 'Petit-déjeuner familial de garde', context: 'Les biscotti da inzuppo, épais, secs et poreux, sont conçus pour absorber le lait ou le café; chaque région du Sud en possède des formes domestiques.', baseIngredients: ingredients(['farine de blé', 620, 'g'], ['œufs', 3, 'pièces'], ['sucre', 210, 'g'], ['huile d’olive douce', 120, 'ml'], ['lait entier', 130, 'ml'], ['levure chimique', 14, 'g'], ['sel fin', 5, 'g']), technique: 'Former des biscuits épais sans trop pétrir, les espacer largement puis prolonger légèrement la cuisson pour obtenir une texture apte au trempage.', variants: biscuitVariants, prepTime: 25, cookTime: 25, storage: 'Conserver jusqu’à douze jours dans une boîte métallique hermétique, seulement après refroidissement complet des biscuits.', baseCalories: 315, emoji: '🍪' }),
]

const pastaTomatoVariants = variants([
  ['basilico', 'au basilic', 'al basilico', 'basilic frais', 45, 'g'], ['aglio', 'à l’ail rôti', 'all’aglio arrostito', 'ail rôti', 70, 'g', 'ail'],
  ['piccante', 'au piment calabrais', 'al peperoncino calabrese', 'piment calabrais', 35, 'g'], ['datterini', 'aux tomates datterini', 'ai pomodori datterini', 'tomates datterini', 500, 'g', 'tomates pelées'],
  ['capperi', 'aux câpres', 'ai capperi', 'câpres', 90, 'g'], ['olive', 'aux olives de Gaeta', 'alle olive di Gaeta', 'olives de Gaeta', 170, 'g'],
  ['ricotta', 'à la ricotta salée', 'alla ricotta salata', 'ricotta salée', 260, 'g', 'ricotta salée'], ['acciughe', 'aux anchois', 'alle acciughe', 'anchois', 130, 'g'],
  ['tonno', 'au thon', 'al tonno', 'thon au naturel', 260, 'g'], ['melanzane', 'aux aubergines', 'alle melanzane', 'aubergines', 1100, 'g', 'aubergines'],
])

const aglioOlioVariants = variants([
  ['peperoncino', 'au piment', 'aglio, olio e peperoncino', 'piment rouge', 30, 'g'], ['prezzemolo', 'au persil', 'al prezzemolo', 'persil plat', 55, 'g'],
  ['mollica', 'à la chapelure grillée', 'con mollica tostata', 'chapelure de pain grillée', 140, 'g'], ['acciughe', 'aux anchois', 'con acciughe', 'anchois', 120, 'g'],
  ['limone', 'au citron', 'al limone', 'citron non traité', 160, 'g'], ['capperi', 'aux câpres', 'ai capperi', 'câpres', 90, 'g'],
  ['olive', 'aux olives noires', 'alle olive nere', 'olives noires', 170, 'g'], ['cime-rapa', 'aux fanes de navet', 'alle cime di rapa', 'fanes de navet', 420, 'g'],
  ['funghi', 'aux champignons', 'ai funghi', 'champignons', 420, 'g'], ['tonno', 'au thon', 'al tonno', 'thon au naturel', 250, 'g'],
])

const pestoVariants = variants([
  ['genovese', 'au pesto génois et aux pommes de terre', 'al pesto genovese con patate', 'pommes de terre', 320, 'g'], ['noci', 'au pesto génois et aux noix', 'al pesto genovese con noci', 'noix', 180, 'g'],
  ['mandorle', 'au pesto génois et aux amandes', 'al pesto genovese con mandorle', 'amandes', 180, 'g'], ['rucola', 'au pesto génois et à la roquette', 'al pesto genovese con rucola', 'roquette', 220, 'g'],
  ['pistacchio', 'au pesto génois et aux pistaches', 'al pesto genovese con pistacchi', 'pistaches', 180, 'g'], ['pomodoro-mandorle', 'au pesto génois, tomates et amandes', 'al pesto genovese con pomodori e mandorle', 'tomates et amandes', 300, 'g'],
  ['zucchine', 'au pesto génois et aux courgettes', 'al pesto genovese con zucchine', 'courgettes', 350, 'g'], ['menta', 'au pesto génois et à la menthe', 'al pesto genovese con menta', 'menthe fraîche', 70, 'g'],
  ['pomodori-secchi', 'au pesto génois et aux tomates séchées', 'al pesto genovese con pomodori secchi', 'tomates séchées', 220, 'g'], ['carciofi', 'au pesto génois et aux artichauts', 'al pesto genovese con carciofi', 'cœurs d’artichaut', 350, 'g'],
])

const vegetablePastaVariants = variants([
  ['cime-rapa', 'aux fanes de navet', 'alle cime di rapa', 'fanes de navet', 700, 'g', 'fanes de navet'], ['broccoli', 'aux brocolis', 'ai broccoli', 'brocolis', 520, 'g'],
  ['pomodoro', 'aux tomates', 'al pomodoro', 'tomates mûres', 550, 'g'], ['ceci', 'aux pois chiches', 'ai ceci', 'pois chiches cuits', 380, 'g'],
  ['burrata', 'à la burrata', 'alla burrata', 'burrata', 260, 'g'], ['salsiccia', 'à la saucisse', 'alla salsiccia', 'saucisse italienne', 320, 'g'],
  ['acciughe', 'aux anchois', 'alle acciughe', 'anchois', 120, 'g'], ['funghi', 'aux champignons', 'ai funghi', 'champignons', 450, 'g'],
  ['cavolfiore', 'au chou-fleur', 'al cavolfiore', 'chou-fleur', 520, 'g'], ['fagioli', 'aux haricots', 'ai fagioli', 'haricots cannellini cuits', 380, 'g'],
])

const risottoVariants = variants([
  ['zafferano', 'au safran', 'allo zafferano', 'safran', 2, 'g', 'safran'], ['ossobuco', 'avec ossobuco', 'con ossobuco', 'ossobuco de veau', 720, 'g'],
  ['salsiccia', 'à la saucisse', 'alla salsiccia', 'saucisse italienne', 330, 'g'], ['porcini', 'aux cèpes', 'ai porcini', 'cèpes', 420, 'g', 'champignons'],
  ['piselli', 'aux petits pois et à la menthe', 'ai piselli e menta', 'menthe fraîche', 24, 'g'], ['asparagi', 'aux asperges', 'agli asparagi', 'asperges', 430, 'g'],
  ['zucca', 'au potiron', 'alla zucca', 'potiron', 520, 'g'], ['radicchio', 'au radicchio', 'al radicchio', 'radicchio', 380, 'g'],
  ['mare', 'aux fruits de mer', 'ai frutti di mare', 'fruits de mer', 520, 'g'], ['parmigiano', 'au parmesan affiné', 'al Parmigiano Reggiano', 'parmesan affiné', 180, 'g', 'parmesan'],
])

const ribollitaVariants = variants([
  ['cavolo-nero', 'au chou noir toscan', 'al cavolo nero', 'chou noir toscan', 420, 'g', 'chou noir toscan'], ['cannellini', 'aux cannellini', 'ai cannellini', 'haricots cannellini cuits', 430, 'g', 'haricots cannellini cuits'],
  ['borlotti', 'aux haricots borlotti', 'ai borlotti', 'haricots borlotti cuits', 430, 'g'], ['farro', 'à l’épeautre', 'al farro', 'épeautre cuit', 350, 'g'],
  ['bietola', 'aux blettes', 'alle bietole', 'blettes', 430, 'g'], ['verza', 'au chou de Milan', 'alla verza', 'chou de Milan', 430, 'g'],
  ['zucca', 'au potiron', 'alla zucca', 'potiron', 480, 'g'], ['patate', 'aux pommes de terre', 'alle patate', 'pommes de terre', 480, 'g'],
  ['porri', 'aux poireaux', 'ai porri', 'poireaux', 380, 'g'], ['rosmarino', 'au romarin toscan', 'al rosmarino', 'romarin frais', 35, 'g'],
])

const pappaVariants = variants([
  ['san-marzano', 'aux tomates San Marzano', 'ai pomodori San Marzano', 'tomates San Marzano', 1000, 'g', 'tomates mûres'], ['costoluto', 'aux tomates costoluto', 'ai pomodori costoluti', 'tomates costoluto', 1000, 'g', 'tomates mûres'],
  ['basilico', 'au basilic abondant', 'al basilico', 'basilic frais', 65, 'g'], ['aglio', 'à l’ail rôti', 'all’aglio arrostito', 'ail rôti', 70, 'g', 'ail'],
  ['peperoncino', 'au piment toscan', 'al peperoncino', 'piment rouge', 28, 'g'], ['capperi', 'aux câpres', 'ai capperi', 'câpres', 85, 'g'],
  ['olive', 'aux olives noires', 'alle olive nere', 'olives noires', 170, 'g'], ['peperoni', 'aux poivrons rôtis', 'ai peperoni arrostiti', 'poivrons rôtis', 380, 'g'],
  ['pane-integrale', 'au pain complet', 'al pane integrale', 'pain complet toscan', 480, 'g', 'pain toscan rassis'], ['ricotta', 'à la ricotta fraîche', 'alla ricotta fresca', 'ricotta fraîche', 220, 'g'],
])

const minestroneVariants = variants([
  ['genovese', 'au pesto génois', 'alla genovese con pesto', 'pesto génois au parmesan et aux pignons', 190, 'g'], ['milanese', 'au riz façon milanaise', 'alla milanese con riso', 'riz Arborio', 260, 'g'],
  ['veneto', 'aux haricots borlotti', 'veneto ai borlotti', 'haricots borlotti cuits', 450, 'g', 'haricots cuits'], ['toscano', 'à l’épeautre toscan', 'toscano al farro', 'épeautre cuit', 350, 'g'],
  ['primavera', 'aux asperges et petits pois', 'primaverile', 'asperges et petits pois', 500, 'g'], ['estate', 'd’été aux poivrons jaunes', 'estivo ai peperoni gialli', 'poivrons jaunes', 360, 'g'],
  ['autunno', 'au potiron et aux champignons', 'autunnale', 'potiron et champignons', 560, 'g'], ['inverno', 'au chou et aux pommes de terre', 'invernale', 'chou et pommes de terre', 560, 'g'],
  ['ligure', 'aux haricots verts', 'ligure ai fagiolini', 'haricots verts', 430, 'g'], ['romano', 'aux artichauts', 'romano ai carciofi', 'artichauts', 430, 'g'],
])

const pastaCeciVariants = variants([
  ['romana', 'au romarin', 'romana al rosmarino', 'romarin frais', 35, 'g', 'romarin'], ['pomodoro', 'à la tomate', 'al pomodoro', 'tomates pelées', 420, 'g', 'tomates pelées'],
  ['acciughe', 'aux anchois façon romaine', 'romana con acciughe', 'anchois', 100, 'g'], ['piccante', 'au piment', 'al peperoncino', 'piment rouge', 28, 'g'],
  ['cavolo-nero', 'au chou noir', 'al cavolo nero', 'chou noir', 380, 'g'], ['bietola', 'aux blettes', 'alle bietole', 'blettes', 380, 'g'],
  ['zucca', 'au potiron', 'alla zucca', 'potiron', 450, 'g'], ['vongole', 'aux palourdes', 'con vongole', 'palourdes', 580, 'g'],
  ['porcini', 'aux cèpes', 'ai porcini', 'cèpes', 360, 'g'], ['limone', 'au citron et au persil', 'al limone e prezzemolo', 'citron et persil', 150, 'g'],
])

const pastaFagioliVariants = variants([
  ['borlotti', 'aux borlotti', 'ai borlotti', 'haricots borlotti cuits', 430, 'g', 'haricots borlotti cuits'], ['cannellini', 'au mélange borlotti-cannellini', 'ai borlotti e cannellini', 'haricots cannellini cuits', 430, 'g'],
  ['lamon', 'au mélange borlotti-Lamon', 'ai borlotti e fagioli di Lamon', 'haricots de Lamon cuits', 430, 'g'], ['veneta', 'à la vénitienne au romarin', 'alla veneta al rosmarino', 'romarin frais', 25, 'g'],
  ['napoletana', 'aux deux formats de pâtes', 'con pasta corta e pasta mista', 'pâtes mélangées de blé dur', 280, 'g', 'petites pâtes de blé dur'], ['cozze', 'aux moules', 'con le cozze', 'moules', 600, 'g'],
  ['pancetta', 'à la pancetta', 'con pancetta', 'pancetta', 220, 'g'], ['pomodoro', 'aux tomates San Marzano', 'ai pomodori San Marzano', 'tomates San Marzano pelées', 520, 'g', 'tomates pelées'],
  ['cavolo', 'au chou', 'al cavolo', 'chou vert', 380, 'g'], ['radicchio', 'au radicchio', 'al radicchio', 'radicchio', 350, 'g'],
])

const pastaPatateVariants = variants([
  ['provola', 'à la provola', 'con provola', 'provola', 280, 'g'], ['provola-affumicata', 'à la provola fumée', 'con provola affumicata', 'provola fumée', 280, 'g'],
  ['pancetta', 'à la pancetta', 'con pancetta', 'pancetta', 220, 'g'], ['pomodoro', 'à la tomate pelée', 'al pomodoro pelato', 'tomates pelées', 420, 'g', 'tomates'],
  ['rosmarino', 'au romarin', 'al rosmarino', 'romarin frais', 35, 'g'], ['parmigiano', 'à la croûte de parmesan', 'con crosta di parmigiano', 'croûte de parmesan', 130, 'g'],
  ['cozze', 'aux moules', 'con le cozze', 'moules', 580, 'g'], ['porcini', 'aux cèpes', 'ai porcini', 'cèpes', 360, 'g'],
  ['zucca', 'au potiron', 'alla zucca', 'potiron', 430, 'g'], ['peperoncino', 'au piment', 'al peperoncino', 'piment rouge', 28, 'g'],
])

const gnocchiVariants = variants([
  ['pomodoro', 'à la tomate', 'al pomodoro', 'sauce tomate au basilic', 500, 'g'], ['burro-salvia', 'au beurre et à la sauge', 'burro e salvia', 'beurre et sauge', 170, 'g'],
  ['pesto', 'au pesto génois', 'al pesto genovese', 'pesto génois au parmesan et aux pignons', 220, 'g'], ['gorgonzola', 'au gorgonzola', 'al gorgonzola', 'gorgonzola', 230, 'g'],
  ['ragu', 'au ragù', 'al ragù', 'ragù de bœuf au soffritto de céleri, carotte et oignon', 480, 'g'], ['funghi', 'aux champignons', 'ai funghi', 'champignons', 430, 'g'],
  ['zucca', 'au potiron', 'alla zucca', 'purée de potiron', 450, 'g'], ['spinaci', 'aux épinards', 'agli spinaci', 'épinards', 380, 'g'],
  ['sorrentina', 'à la sorrentina', 'alla sorrentina', 'mozzarella et sauce tomate', 520, 'g'], ['nocciole', 'aux noisettes et parmesan', 'con nocciole e parmigiano', 'noisettes et parmesan', 220, 'g'],
])

const lasagnaVariants = variants([
  ['bolognese', 'à la bolognaise', 'alla bolognese', 'ragù de bœuf au soffritto de céleri, carotte et oignon', 650, 'g'], ['spinaci', 'aux épinards et ricotta', 'ricotta e spinaci', 'ricotta et épinards', 620, 'g'],
  ['pesto-pomodoro', 'au pesto et à la tomate', 'al pesto e pomodoro', 'pesto génois au parmesan et aux pignons', 300, 'g'], ['funghi', 'aux champignons', 'ai funghi', 'champignons', 600, 'g'],
  ['zucca', 'au potiron', 'alla zucca', 'potiron', 650, 'g'], ['carciofi', 'aux artichauts', 'ai carciofi', 'artichauts', 600, 'g'],
  ['mare', 'aux fruits de mer', 'ai frutti di mare', 'fruits de mer', 620, 'g'], ['salsiccia', 'à la saucisse', 'alla salsiccia', 'saucisse italienne', 520, 'g'],
  ['melanzane', 'aux aubergines', 'alle melanzane', 'aubergines', 650, 'g'], ['asparagi', 'aux asperges', 'agli asparagi', 'asperges', 560, 'g'],
])

const parmigianaVariants = variants([
  ['classica', 'classique aux aubergines', 'classica di melanzane', 'aubergines', 1200, 'g', 'aubergines'], ['provola', 'à la provola', 'con provola', 'provola', 330, 'g'],
  ['bufala', 'à la mozzarella de bufflonne', 'con mozzarella di bufala', 'mozzarella de bufflonne', 360, 'g', 'mozzarella'], ['caciocavallo', 'au caciocavallo', 'con caciocavallo', 'caciocavallo', 280, 'g'],
  ['ricotta-salata', 'à la ricotta salée', 'con ricotta salata', 'ricotta salée', 240, 'g'], ['pecorino', 'au pecorino', 'con pecorino', 'pecorino', 240, 'g'],
  ['basilico', 'au basilic généreux', 'con basilico abbondante', 'basilic frais', 90, 'g'], ['peperoncino', 'au piment calabrais', 'al peperoncino calabrese', 'piment calabrais', 28, 'g'],
  ['ragu', 'au ragù', 'con ragù', 'ragù de bœuf au soffritto de céleri, carotte et oignon', 480, 'g'], ['pangrattato', 'à la chapelure grillée', 'con pangrattato tostato', 'chapelure de pain grillée', 140, 'g'],
])

const piadinaVariants = variants([
  ['squacquerone', 'au squacquerone et à la roquette', 'squacquerone e rucola', 'squacquerone et roquette', 300, 'g'], ['prosciutto', 'au jambon cru', 'al prosciutto crudo', 'jambon cru', 220, 'g'],
  ['mortadella', 'à la mortadelle', 'alla mortadella', 'mortadelle', 240, 'g'], ['verdure', 'aux légumes grillés', 'alle verdure grigliate', 'légumes grillés', 420, 'g'],
  ['tonno', 'au thon et à l’oignon', 'tonno e cipolla', 'thon et oignon rouge', 300, 'g'], ['salsiccia', 'à la saucisse', 'alla salsiccia', 'saucisse italienne', 300, 'g'],
  ['stracchino', 'au stracchino et aux épinards', 'stracchino e spinaci', 'fromage stracchino et épinards', 360, 'g'], ['caprese', 'façon caprese', 'alla caprese', 'mozzarella, tomate et basilic', 420, 'g'],
  ['pollo', 'au poulet et à la roquette', 'pollo e rucola', 'poulet rôti et roquette', 340, 'g'], ['ceci', 'aux pois chiches et au romarin', 'ceci e rosmarino', 'pois chiches et romarin', 340, 'g'],
])

const panzanellaVariants = variants([
  ['classica', 'classique à l’huile toscane', 'classica all’olio toscano', 'huile d’olive extra-vierge toscane', 110, 'ml', 'huile d’olive'], ['cipolla', 'à l’oignon rouge', 'alla cipolla rossa', 'oignon rouge', 240, 'g', 'oignon rouge'],
  ['peperoni', 'aux poivrons grillés', 'ai peperoni grigliati', 'poivrons grillés', 420, 'g'], ['capperi', 'aux câpres', 'ai capperi', 'câpres', 90, 'g'],
  ['olive', 'aux olives', 'alle olive', 'olives', 180, 'g'], ['tonno', 'au thon', 'al tonno', 'thon au naturel', 280, 'g'],
  ['mozzarella', 'à la mozzarella', 'alla mozzarella', 'mozzarella', 300, 'g'], ['cannellini', 'aux haricots cannellini', 'ai cannellini', 'haricots cannellini cuits', 360, 'g'],
  ['finocchio', 'au fenouil', 'al finocchio', 'fenouil', 350, 'g'], ['pesca', 'aux pêches et au basilic', 'alle pesche e basilico', 'pêches et basilic', 420, 'g'],
])

const polentaLunchVariants = variants([
  ['fontina', 'à la fontina', 'alla fontina', 'fontina', 280, 'g', 'fontina'], ['gorgonzola', 'au gorgonzola', 'al gorgonzola', 'gorgonzola', 250, 'g', 'fontina'],
  ['funghi', 'aux champignons', 'ai funghi', 'champignons', 520, 'g'], ['salsiccia', 'à la saucisse', 'alla salsiccia', 'saucisse italienne', 380, 'g'],
  ['ragu', 'au ragù', 'al ragù', 'ragù de bœuf au soffritto de céleri, carotte et oignon', 520, 'g'], ['baccala', 'à la morue', 'al baccalà', 'morue dessalée', 500, 'g'],
  ['radicchio', 'au radicchio', 'al radicchio', 'radicchio', 380, 'g'], ['zucca', 'au potiron', 'alla zucca', 'potiron rôti', 500, 'g'],
  ['verdure', 'aux légumes rôtis', 'alle verdure arrostite', 'légumes rôtis', 620, 'g'], ['burro-salvia', 'au beurre et à la sauge', 'al burro e salvia', 'beurre et sauge', 180, 'g', 'beurre'],
])

const lunchFamilies: ItalianFamily[] = [
  family({ key: 'spaghetti-aglio-olio', title: 'Spaghetti ail et huile', nativeTitle: 'Spaghetti aglio e olio', category: 'Pâtes sèches napolitaines', mealType: 'lunch', region: 'Naples et Campanie', style: 'Primo piatto rapide de poêle', context: 'Ce primo napolitain repose sur l’émulsion de l’eau de cuisson et de l’huile parfumée à l’ail, sans crème; sa simplicité exige une cuisson très précise.', baseIngredients: ingredients(['spaghetti de blé dur', 520, 'g'], ['ail', 55, 'g'], ['huile d’olive extra-vierge', 130, 'ml'], ['persil plat', 45, 'g'], ['sel fin', 12, 'g'], ['eau', 2200, 'ml']), technique: 'Dorer doucement l’ail sans le brunir, transférer les pâtes très al dente dans la poêle puis émulsionner avec leur eau de cuisson.', variants: aglioOlioVariants, prepTime: 12, cookTime: 14, batchable: false, leftoverFriendly: false, baseCalories: 430 }),
  family({ key: 'pasta-pomodoro', title: 'Pâtes à la tomate', nativeTitle: 'Pasta al pomodoro', category: 'Primi à la tomate', mealType: 'lunch', region: 'Campanie et toute l’Italie', style: 'Cuisine quotidienne de trattoria', context: 'La pasta al pomodoro associe pâtes de blé dur, tomate cuite juste assez et huile d’olive; le basilic frais signe sa version estivale la plus emblématique.', baseIngredients: ingredients(['pâtes de blé dur', 520, 'g'], ['tomates pelées', 850, 'g'], ['huile d’olive extra-vierge', 90, 'ml'], ['ail', 35, 'g'], ['basilic frais', 40, 'g'], ['sel fin', 12, 'g']), technique: 'Concentrer doucement les tomates, cuire les pâtes al dente puis terminer une minute dans la sauce avec un peu d’eau amidonnée.', variants: pastaTomatoVariants, prepTime: 15, cookTime: 24, batchable: false, baseCalories: 440 }),
  family({ key: 'pasta-norma', title: 'Pâtes alla Norma', nativeTitle: 'Pasta alla Norma', category: 'Pâtes siciliennes', mealType: 'lunch', region: 'Catane et Sicile', style: 'Primo sicilien aux aubergines', context: 'Spécialité de Catane, la pasta alla Norma unit tomate, aubergine frite, basilic et ricotta salée; les composants sont assemblés sans noyer les pâtes.', baseIngredients: ingredients(['pâtes de blé dur', 520, 'g'], ['aubergines', 800, 'g'], ['tomates pelées', 750, 'g'], ['ricotta salée', 180, 'g'], ['huile d’olive', 180, 'ml'], ['basilic frais', 45, 'g'], ['ail', 30, 'g'], ['sel fin', 12, 'g']), technique: 'Saler et sécher les aubergines, les frire séparément, réduire la tomate puis réunir les pâtes, la sauce et les aubergines au dernier moment.', variants: pastaTomatoVariants, prepTime: 28, cookTime: 34, difficulty: 'Intermédiaire', baseCalories: 520 }),
  family({ key: 'trofie-pesto', title: 'Trofie au pesto', nativeTitle: 'Trofie al pesto', category: 'Pâtes ligures au pesto', mealType: 'lunch', region: 'Gênes et Ligurie', style: 'Primo ligure au mortier', context: 'Les trofie torsadées retiennent le pesto génois pilé sans chauffage; pommes de terre et haricots verts peuvent cuire dans la même eau selon l’usage ligure.', baseIngredients: ingredients(['trofie de blé dur', 520, 'g'], ['basilic frais', 100, 'g'], ['parmesan', 150, 'g'], ['pecorino', 70, 'g'], ['pignons', 90, 'g'], ['huile d’olive', 170, 'ml'], ['ail', 20, 'g']), technique: 'Piler le pesto à froid, cuire les trofie al dente, détendre la sauce avec leur eau puis mélanger hors du feu pour préserver le basilic.', variants: pestoVariants, prepTime: 24, cookTime: 16, batchable: false, baseCalories: 520 }),
  family({ key: 'orecchiette-cime-rapa', title: 'Orecchiette des Pouilles', nativeTitle: 'Orecchiette pugliesi', category: 'Pâtes fraîches des Pouilles', mealType: 'lunch', region: 'Bari et Pouilles', style: 'Primo méridional aux légumes', context: 'Dans les Pouilles, les orecchiette sont traditionnellement servies avec des fanes de navet, de l’ail, du piment et souvent un peu d’anchois fondu.', baseIngredients: ingredients(['orecchiette de blé dur', 540, 'g'], ['fanes de navet', 700, 'g'], ['huile d’olive', 120, 'ml'], ['ail', 40, 'g'], ['piment rouge', 20, 'g'], ['chapelure de pain', 100, 'g']), technique: 'Blanchir les fanes dans l’eau des pâtes, finir les orecchiette dans l’huile parfumée puis ajouter la chapelure grillée pour le contraste.', variants: vegetablePastaVariants, prepTime: 18, cookTime: 20, batchable: false, baseCalories: 470 }),
  family({ key: 'risotto-milanese', title: 'Risotto à la milanaise', nativeTitle: 'Risotto alla milanese', category: 'Risotti lombards', mealType: 'lunch', region: 'Milan et Lombardie', style: 'Primo de riz au safran', context: 'Le risotto alla milanese doit sa couleur au safran et sa texture à une cuisson progressive du riz; il peut accompagner l’ossobuco ou former un primo autonome.', baseIngredients: ingredients(['riz Carnaroli', 520, 'g'], ['bouillon de légumes', 1600, 'ml'], ['oignons', 180, 'g'], ['beurre', 130, 'g'], ['parmesan', 150, 'g'], ['safran', 2, 'g'], ['huile d’olive', 45, 'ml']), technique: 'Nacrer le riz, ajouter le bouillon chaud par petites quantités, incorporer le safran puis effectuer la mantecatura hors du feu.', variants: risottoVariants, prepTime: 15, cookTime: 24, batchable: false, leftoverFriendly: false, difficulty: 'Intermédiaire', baseCalories: 500 }),
  family({ key: 'risotto-funghi', title: 'Risotto aux champignons', nativeTitle: 'Risotto ai funghi', category: 'Risotti forestiers', mealType: 'lunch', region: 'Nord de l’Italie', style: 'Primo automnal crémeux', context: 'Le risotto ai funghi met en valeur cèpes ou champignons cultivés saisis séparément; la crème vient de l’amidon du riz et de la mantecatura.', baseIngredients: ingredients(['riz Carnaroli', 520, 'g'], ['champignons', 650, 'g'], ['bouillon de légumes', 1600, 'ml'], ['oignons', 180, 'g'], ['beurre', 120, 'g'], ['parmesan', 140, 'g'], ['persil plat', 45, 'g']), technique: 'Saisir les champignons à feu vif, cuire le riz par absorption puis réunir les éléments avant une mantecatura souple hors du feu.', variants: risottoVariants, prepTime: 18, cookTime: 28, season: 'Automne', batchable: false, leftoverFriendly: false, difficulty: 'Intermédiaire', baseCalories: 510 }),
  family({ key: 'risi-bisi', title: 'Risi e bisi vénitien', nativeTitle: 'Risi e bisi veneziano', category: 'Riz vénitiens', mealType: 'lunch', region: 'Venise et Vénétie', style: 'Primo entre soupe et risotto', context: 'Risi e bisi est une spécialité vénitienne printanière, plus fluide qu’un risotto et plus dense qu’une soupe, historiquement liée aux petits pois nouveaux.', baseIngredients: ingredients(['petits pois frais en cosses', 1050, 'g'], ['riz Vialone Nano', 500, 'g'], ['bouillon de légumes', 1700, 'ml'], ['oignons', 180, 'g'], ['beurre', 110, 'g'], ['parmesan', 130, 'g'], ['persil plat', 45, 'g']), technique: 'Écosser les petits pois, préparer un bouillon avec les cosses tendres, cuire riz et pois progressivement puis garder une consistance volontairement all’onda.', variants: risottoVariants, prepTime: 22, cookTime: 30, season: 'Printemps', batchable: false, leftoverFriendly: false, baseCalories: 480 }),
  family({ key: 'ribollita', title: 'Ribollita toscane', nativeTitle: 'Ribollita toscana', category: 'Soupes de pain toscanes', mealType: 'lunch', region: 'Toscane', style: 'Cuisine paysanne de réemploi', context: 'La ribollita réunit haricots, chou noir, légumes et pain rassis; son nom évoque le réchauffage du lendemain qui épaissit et approfondit les saveurs.', baseIngredients: ingredients(['pain toscan rassis', 420, 'g'], ['haricots cannellini cuits', 620, 'g'], ['chou noir toscan', 520, 'g'], ['tomates pelées', 450, 'g'], ['carottes', 260, 'g'], ['céleri', 180, 'g'], ['oignons', 220, 'g'], ['eau', 1600, 'ml']), technique: 'Cuire longuement les légumes et une partie des haricots mixés, alterner soupe et pain puis laisser reposer avant de réchauffer doucement.', variants: ribollitaVariants, role: 'Soupe', prepTime: 25, cookTime: 65, season: 'Hiver', baseCalories: 390, emoji: '🥣' }),
  family({ key: 'pappa-pomodoro', title: 'Pappa al pomodoro', nativeTitle: 'Pappa al pomodoro toscana', category: 'Soupes épaisses de pain', mealType: 'lunch', region: 'Toscane', style: 'Cuisine paysanne estivale', context: 'La pappa al pomodoro transforme pain toscan rassis, tomates mûres, ail et basilic en une préparation épaisse où le pain se défait entièrement.', baseIngredients: ingredients(['pain toscan rassis', 480, 'g'], ['tomates mûres', 1000, 'g'], ['bouillon de légumes', 900, 'ml'], ['ail', 40, 'g'], ['basilic frais', 55, 'g'], ['huile d’olive', 120, 'ml'], ['sel fin', 10, 'g']), technique: 'Cuire la tomate, imbiber le pain de bouillon puis remuer jusqu’à ce qu’il se défasse; laisser tiédir avant d’ajouter l’huile et le basilic.', variants: pappaVariants, role: 'Soupe', prepTime: 16, cookTime: 38, season: 'Été', baseCalories: 380, emoji: '🥣' }),
  family({ key: 'minestrone', title: 'Minestrone italien', nativeTitle: 'Minestrone all’italiana', category: 'Soupes de légumes', mealType: 'lunch', region: 'Toute l’Italie', style: 'Cuisine saisonnière familiale', context: 'Le minestrone n’a pas une formule unique: il suit les légumes disponibles, souvent avec légumineuses, petites pâtes ou riz, en respectant leur ordre de cuisson.', baseIngredients: ingredients(['tomates', 550, 'g'], ['courgettes', 420, 'g'], ['carottes', 300, 'g'], ['céleri', 180, 'g'], ['oignons', 220, 'g'], ['haricots cuits', 450, 'g'], ['bouillon de légumes', 1700, 'ml']), technique: 'Tailler régulièrement, faire suer les aromates puis ajouter chaque légume selon son temps de cuisson afin de conserver des textures lisibles.', variants: minestroneVariants, role: 'Soupe', prepTime: 28, cookTime: 48, baseCalories: 330, emoji: '🥣' }),
  family({ key: 'pasta-ceci', title: 'Pâtes et pois chiches', nativeTitle: 'Pasta e ceci', category: 'Pâtes aux légumineuses', mealType: 'lunch', region: 'Rome, Latium et Centre', style: 'Primo rustique en une marmite', context: 'Pasta e ceci est préparée dans plusieurs régions; à Rome, romarin et parfois anchois parfument une texture dense où une partie des pois chiches est écrasée.', baseIngredients: ingredients(['petites pâtes de blé dur', 420, 'g'], ['pois chiches cuits', 700, 'g'], ['tomates pelées', 380, 'g'], ['ail', 35, 'g'], ['romarin', 25, 'g'], ['huile d’olive', 100, 'ml'], ['bouillon de légumes', 1200, 'ml']), technique: 'Écraser une partie des pois chiches pour lier, cuire les pâtes directement dans le bouillon parfumé puis laisser reposer quelques minutes.', variants: pastaCeciVariants, prepTime: 18, cookTime: 36, baseCalories: 455 }),
  family({ key: 'pasta-fagioli', title: 'Pâtes et haricots', nativeTitle: 'Pasta e fagioli', category: 'Pâtes aux haricots', mealType: 'lunch', region: 'Vénétie, Campanie et nationale', style: 'Cuisine familiale nourrissante', context: 'Pasta e fagioli possède de nombreuses versions régionales, blanches ou tomatées; les pâtes cuisent souvent avec les haricots pour une liaison naturellement crémeuse.', baseIngredients: ingredients(['petites pâtes de blé dur', 420, 'g'], ['haricots borlotti cuits', 720, 'g'], ['tomates pelées', 380, 'g'], ['céleri', 160, 'g'], ['carottes', 220, 'g'], ['oignons', 220, 'g'], ['bouillon de légumes', 1200, 'ml']), technique: 'Faire fondre le soffritto, mixer une petite part des haricots puis cuire les pâtes dans la préparation en surveillant constamment la densité.', variants: pastaFagioliVariants, prepTime: 20, cookTime: 42, baseCalories: 465 }),
  family({ key: 'pasta-patate', title: 'Pâtes et pommes de terre', nativeTitle: 'Pasta e patate napoletana', category: 'Primi napolitains en marmite', mealType: 'lunch', region: 'Naples et Campanie', style: 'Cuisine populaire napolitaine', context: 'À Naples, pasta e patate est dense et non soupeuse; des formes de pâtes mélangées cuisent avec les pommes de terre et peuvent être liées à la provola.', baseIngredients: ingredients(['pâtes mélangées de blé dur', 430, 'g'], ['pommes de terre', 850, 'g'], ['tomates', 350, 'g'], ['céleri', 150, 'g'], ['carottes', 200, 'g'], ['oignons', 220, 'g'], ['bouillon de légumes', 1100, 'ml']), technique: 'Faire fondre le soffritto, cuire les dés de pomme de terre puis ajouter les pâtes directement et remuer jusqu’à une consistance presque filante.', variants: pastaPatateVariants, prepTime: 20, cookTime: 40, baseCalories: 470 }),
  family({ key: 'gnocchi-patate', title: 'Gnocchi de pomme de terre', nativeTitle: 'Gnocchi di patate', category: 'Pâtes fraîches de pomme de terre', mealType: 'lunch', region: 'Nord et Centre de l’Italie', style: 'Primo frais façonné à la main', context: 'Les gnocchi italiens réussis contiennent des pommes de terre farineuses et le moins de farine possible; ils sont façonnés puis cuits immédiatement dans l’eau frémissante.', baseIngredients: ingredients(['pommes de terre farineuses', 1100, 'g'], ['farine de blé', 280, 'g'], ['œuf', 1, 'pièces'], ['sel fin', 10, 'g'], ['parmesan', 100, 'g'], ['huile d’olive', 45, 'ml']), technique: 'Cuire les pommes de terre avec leur peau, les écraser chaudes, incorporer peu de farine, façonner rapidement puis retirer les gnocchi dès leur remontée.', variants: gnocchiVariants, prepTime: 45, cookTime: 18, difficulty: 'Intermédiaire', batchable: false, baseCalories: 460 }),
  family({ key: 'lasagne-forno', title: 'Lasagnes au four', nativeTitle: 'Lasagne al forno', category: 'Pâtes fraîches au four', mealType: 'lunch', region: 'Émilie-Romagne et nationale', style: 'Plat familial du dimanche', context: 'Les lasagne al forno superposent feuilles de pâte, sauce et garniture en couches fines; la version bolognaise associe ragù, béchamel et parmesan.', baseIngredients: ingredients(['feuilles de lasagne au blé et aux œufs', 620, 'g'], ['lait entier', 900, 'ml'], ['beurre', 100, 'g'], ['farine de blé', 100, 'g'], ['parmesan', 220, 'g'], ['sauce tomate', 650, 'g']), technique: 'Préparer des sauces assez fluides, monter des couches fines et régulières, enfourner jusqu’à frémissement et coloration, puis laisser reposer le plat afin qu’il se découpe nettement.', variants: lasagnaVariants, prepTime: 55, cookTime: 48, difficulty: 'Intermédiaire', budget: 'Moyen', baseCalories: 560, emoji: '🍝' }),
  family({ key: 'parmigiana-melanzane', title: 'Parmigiana au four', nativeTitle: 'Parmigiana di melanzane', category: 'Gratins méridionaux', mealType: 'lunch', region: 'Sicile, Campanie et Sud', style: 'Plat de légumes en couches', context: 'La parmigiana alterne aubergines, tomate, basilic et fromages; les aubergines sont traditionnellement frites avant un repos qui soude les couches.', baseIngredients: ingredients(['aubergines', 1200, 'g'], ['sauce tomate', 900, 'g'], ['mozzarella', 420, 'g'], ['parmesan', 180, 'g'], ['basilic frais', 55, 'g'], ['huile d’olive', 180, 'ml']), technique: 'Égoutter les légumes cuits et la mozzarella, monter des couches minces, cuire jusqu’à frémissement puis laisser reposer avant le service.', variants: parmigianaVariants, prepTime: 45, cookTime: 45, difficulty: 'Intermédiaire', baseCalories: 510, emoji: '🍆' }),
  family({ key: 'piadina-romagnola', title: 'Piadina romagnole', nativeTitle: 'Piadina romagnola', category: 'Galettes farcies de Romagne', mealType: 'lunch', region: 'Romagne, Émilie-Romagne', style: 'Cuisine de kiosque et de plage', context: 'La piadina est une galette non levée cuite sur le testo puis pliée autour d’une garniture; épaisseur et matière grasse varient entre Ravenne et Rimini.', baseIngredients: ingredients(['farine de blé', 650, 'g'], ['eau tiède', 300, 'ml'], ['saindoux', 110, 'g'], ['sel fin', 12, 'g'], ['bicarbonate', 6, 'g'], ['huile d’olive', 35, 'ml']), technique: 'Pétrir brièvement, laisser détendre, abaisser en disques réguliers puis cuire sur plaque très chaude avant de garnir et plier aussitôt.', variants: piadinaVariants, prepTime: 32, cookTime: 20, batchable: false, baseCalories: 490, emoji: '🫓' }),
  family({ key: 'panzanella', title: 'Panzanella toscane', nativeTitle: 'Panzanella toscana', category: 'Salades de pain', mealType: 'lunch', region: 'Toscane et Italie centrale', style: 'Cuisine estivale de réemploi', context: 'La panzanella réhydrate du pain toscan rassis avec tomate, oignon, basilic et vinaigre; elle repose avant service pour mêler les jus sans devenir pâteuse.', baseIngredients: ingredients(['pain toscan rassis', 520, 'g'], ['eau froide', 900, 'ml'], ['tomates mûres', 750, 'g'], ['concombre', 320, 'g'], ['oignon rouge', 220, 'g'], ['basilic frais', 55, 'g'], ['huile d’olive', 110, 'ml'], ['vinaigre de vin', 55, 'ml']), technique: 'Humidifier puis presser le pain sans le réduire en purée, mélanger aux légumes taillés et au vinaigre, laisser reposer au frais puis ajouter l’huile en finition.', variants: panzanellaVariants, prepTime: 24, cookTime: 5, season: 'Été', batchable: false, baseCalories: 370, emoji: '🥗' }),
  family({ key: 'polenta-concia', title: 'Polenta concia alpine', nativeTitle: 'Polenta concia', category: 'Polentas montagnardes', mealType: 'lunch', region: 'Vallée d’Aoste et Piémont', style: 'Cuisine alpine au chaudron', context: 'La polenta concia est enrichie de beurre et de fromages alpins, notamment fontina; elle se sert très chaude, souple et filante dans les vallées du Nord-Ouest.', baseIngredients: ingredients(['farine de maïs', 520, 'g'], ['eau', 1800, 'ml'], ['fontina', 320, 'g'], ['beurre', 150, 'g'], ['parmesan', 100, 'g'], ['sel fin', 10, 'g']), technique: 'Verser la farine en pluie, remuer jusqu’à cuisson complète puis incorporer beurre et fromage hors du feu pour obtenir une texture filante.', variants: polentaLunchVariants, prepTime: 12, cookTime: 48, season: 'Hiver', baseCalories: 520, emoji: '🥣' }),
]

const allFamilies = [...breakfastFamilies, ...lunchFamilies]

const dietaryLabels = (diet: DietLevel): string[] => {
  if (diet === 'vegan') return ['Végétalien', 'Végétarien', 'Pescétarien']
  if (diet === 'vegetarian') return ['Végétarien', 'Pescétarien']
  if (diet === 'pescetarian') return ['Pescétarien']
  return ['Omnivore']
}

const slugify = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/œ/g, 'oe')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

const transliterateItalian = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[’']/g, '')

const prepareVariantIngredient = (spec: ItalianFamily, selected: ItalianVariant): string => {
  const item = selected.mainIngredient.toLocaleLowerCase('fr')
  if (item.includes('ossobuco')) {
    return 'Saisir l’ossobuco sur toutes ses faces, puis le braiser à couvert avec un peu de bouillon pendant environ 90 minutes, jusqu’à ce que le veau soit tendre, avant de préparer le riz.'
  }
  if (item.includes('saucisse')) {
    return `Retirer le boyau de ${selected.mainIngredient}, l’émietter et la cuire complètement à la poêle, sans chair rosée, avant de l’incorporer à la recette.`
  }
  if (item.includes('pancetta')) {
    return 'Tailler la pancetta et la faire rissoler à la poêle jusqu’à ce que sa graisse soit fondue et ses bords dorés avant de l’incorporer.'
  }
  if (item.includes('palourdes') || item.includes('moules')) {
    return `Nettoyer ${selected.mainIngredient}, les faire ouvrir à couvert sur feu vif, jeter tout coquillage resté fermé puis filtrer leur jus avant de les ajouter.`
  }
  if (item.includes('fruits de mer')) {
    return 'Saisir les fruits de mer par type jusqu’à ce que les chairs soient opaques; faire ouvrir les coquillages à couvert et jeter ceux qui restent fermés avant le montage.'
  }
  if (item.includes('morue dessalée')) {
    return 'Pocher doucement la morue dessalée jusqu’à ce que sa chair soit opaque et se détache en pétales, retirer les arêtes puis l’incorporer encore moelleuse.'
  }
  if (spec.key === 'piadina-romagnola' && selected.key === 'salsiccia') {
    return 'Émietter la saucisse italienne et la cuire complètement à la poêle, sans aucune partie rosée, avant de préparer les galettes.'
  }
  return `Préparer avec soin ${selected.mainIngredient}, en respectant sa maturité, sa température et la taille adaptée à cette recette.`
}

const variantRequiresPrecooking = (selected: ItalianVariant): boolean =>
  /(?:ossobuco|saucisse|pancetta|palourdes|moules|fruits de mer|morue dessalée)/iu.test(selected.mainIngredient)

const lunchVariantTechnique = (spec: ItalianFamily, selected: ItalianVariant): string | undefined => {
  const item = selected.mainIngredient

  if (spec.key === 'spaghetti-aglio-olio') {
    const waterAddition = selected.key === 'cime-rapa'
      ? `blanchir ${item} jusqu’à tendreté, l’égoutter et le réserver, puis `
      : ''
    const oilPreparation = selected.key === 'funghi'
      ? `Saisir ${item} dans une partie de l’huile jusqu’à évaporation de son eau, le réserver, puis faire doucement dorer l’ail dans le reste de l’huile`
      : `Faire doucement dorer l’ail dans l’huile${selected.key === 'peperoncino'
        ? ` avec tout le ${item}`
        : selected.key === 'acciughe'
          ? ` et y faire fondre tous les ${item}`
          : selected.key === 'capperi' || selected.key === 'olive'
            ? ` avant d’ajouter ${item}`
            : ''}`
    const finish = selected.key === 'prezzemolo'
      ? 'ajouter tout le persil hors du feu'
      : selected.key === 'mollica'
        ? `ajouter le persil hors du feu puis parsemer ${item} seulement au dressage`
        : selected.key === 'limone'
          ? `ajouter le persil, le jus et le zeste de tout le ${item} hors du feu`
          : selected.key === 'cime-rapa' || selected.key === 'funghi'
            ? `remettre ${item} réservé et ajouter le persil hors du feu`
            : selected.key === 'tonno'
              ? `plier délicatement ${item} égoutté et le persil dans les pâtes hors du feu`
              : 'ajouter le persil hors du feu'
    return `Porter l’eau à ébullition, y dissoudre le sel fin, ${waterAddition}cuire les spaghetti très al dente et réserver une louche de leur eau. ${oilPreparation} sans le brunir; transférer les spaghetti dans la poêle, émulsionner avec l’eau réservée, puis ${finish}.`
  }

  if (spec.key === 'pasta-pomodoro') {
    const tomatoes = selected.key === 'datterini' ? item : 'les tomates pelées'
    const aubergines = selected.key === 'melanzane'
      ? `Tailler ${item}, les cuire dans une partie de l’huile jusqu’à tendreté puis les réserver. `
      : ''
    const sauceOil = selected.key === 'melanzane' ? 'le reste de l’huile' : 'l’huile'
    const aromatic = selected.key === 'aglio'
      ? `écraser ${item} dans ${sauceOil}`
      : `faire doucement revenir l’ail dans ${sauceOil}`
    const sauceAddition = ['piccante', 'capperi', 'olive', 'acciughe'].includes(selected.key)
      ? ` avec ${item}`
      : ''
    const finish = selected.key === 'basilico'
      ? 'tout le basilic'
      : selected.key === 'ricotta'
        ? `le basilic et toute la ${item}`
        : selected.key === 'melanzane'
          ? `les ${item} réservées et le basilic`
          : selected.key === 'tonno'
            ? `le basilic puis ${item} égoutté`
            : 'le basilic'
    return `${aubergines}Porter une casserole d’eau à ébullition, y dissoudre le sel fin et cuire les pâtes al dente. Pendant ce temps, ${aromatic}${sauceAddition}, ajouter ${tomatoes} et les concentrer doucement; terminer les pâtes une minute dans cette sauce avec un peu d’eau de cuisson, puis incorporer ${finish} hors du feu.`
  }

  if (spec.key === 'pasta-norma') {
    const tomatoes = selected.key === 'datterini' ? item : 'les tomates pelées'
    const eggplants = selected.key === 'melanzane' ? `toutes les ${item}` : 'les aubergines'
    const garlic = selected.key === 'aglio' ? item : 'l’ail'
    const sauceAddition = ['piccante', 'capperi', 'olive', 'acciughe'].includes(selected.key)
      ? ` avec ${item}`
      : ''
    const basil = selected.key === 'basilico' ? 'tout le basilic' : 'le basilic'
    const ricotta = selected.key === 'ricotta' ? 'toute la ricotta salée' : 'la ricotta salée'
    const protein = selected.key === 'tonno' ? ` et ${item} égoutté` : ''
    return `Réserver une partie du sel fin pour l’eau des pâtes; tailler ${eggplants}, les saler avec le reste, les éponger puis les frire dans une partie de l’huile et les égoutter. Faire revenir ${garlic} dans le reste de l’huile${sauceAddition}, ajouter ${tomatoes} et réduire la sauce; cuire les pâtes al dente, les réunir une seule fois avec la sauce et les aubergines, puis finir hors du feu avec ${basil}, ${ricotta}${protein}.`
  }

  if (spec.key === 'trofie-pesto') {
    const cookedSide = selected.key === 'genovese'
      ? `Tailler ${item}, les cuire dans l’eau bouillante jusqu’à tendreté, puis cuire les trofie dans la même eau. `
      : selected.key === 'zucchine' || selected.key === 'carciofi'
        ? `Saisir ${item} dans une petite partie de l’huile jusqu’à tendreté et les réserver. `
        : ''
    const pestoOil = selected.key === 'zucchine' || selected.key === 'carciofi' ? 'le reste de l’huile' : 'l’huile'
    const pestoAddition = ['noci', 'mandorle', 'rucola', 'pistacchio', 'pomodoro-mandorle', 'menta', 'pomodori-secchi'].includes(selected.key)
      ? ` et ${item}`
      : ''
    const sideFinish = ['genovese', 'zucchine', 'carciofi'].includes(selected.key) ? ` avec ${item}` : ''
    return `${cookedSide}Piler l’ail avec les pignons, ajouter le basilic${pestoAddition}, puis le parmesan et le pecorino; verser progressivement ${pestoOil} pour obtenir un pesto froid sans chauffer les herbes. Cuire les trofie al dente si elles ne le sont pas déjà, détendre le pesto avec un peu d’eau de cuisson et enrober les pâtes hors du feu${sideFinish}.`
  }

  if (spec.key === 'orecchiette-cime-rapa') {
    const blanchWithGreens = ['broccoli', 'cavolfiore'].includes(selected.key)
      ? ` et ${item}`
      : ''
    const oilAddition = selected.key === 'acciughe'
      ? ` et y faire fondre ${item}`
      : selected.key === 'pomodoro'
        ? ` puis y faire compoter ${item}`
        : selected.key === 'funghi'
          ? ` puis y saisir ${item} jusqu’à évaporation de son eau`
          : selected.key === 'ceci' || selected.key === 'fagioli'
            ? ` puis y réchauffer ${item}`
            : ''
    const lateAddition = selected.key === 'burrata'
      ? `; déposer ${item} égouttée sur les assiettes seulement après avoir retiré les pâtes du feu`
      : selected.key === 'salsiccia'
        ? `; incorporer ${item} déjà complètement cuite pendant la dernière minute`
        : ''
    return `Nettoyer les fanes de navet, les blanchir${blanchWithGreens} dans l’eau bouillante puis cuire les orecchiette al dente dans la même eau. Griller la chapelure à sec et la réserver; chauffer l’huile avec l’ail et le piment${oilAddition}, y terminer les fanes et les pâtes, puis ajouter la chapelure au dernier moment${lateAddition}.`
  }

  if (spec.key === 'risotto-milanese') {
    const cookedBefore = ['porcini', 'asparagi', 'zucca', 'radicchio'].includes(selected.key)
      ? `Saisir ${item} dans une partie de l’huile jusqu’à la cuisson adaptée puis le réserver. `
      : ''
    const onionOil = cookedBefore ? 'le reste de l’huile' : 'l’huile'
    const peas = selected.key === 'piselli'
      ? 'Ajouter les petits pois pendant la seconde moitié de la cuisson. '
      : ''
    const late = selected.key === 'salsiccia'
      ? 'Ajouter la saucisse italienne déjà complètement cuite pendant les deux dernières minutes, uniquement pour la réchauffer. '
      : selected.key === 'mare'
        ? 'Ajouter les fruits de mer déjà complètement cuits pendant les deux dernières minutes, uniquement pour les réchauffer. '
      : cookedBefore
        ? `Remettre la garniture de ${item} réservée pendant les dernières minutes. `
        : ''
    const parmesan = selected.key === 'parmigiano' ? `tout le ${item}` : 'le parmesan'
    const mint = selected.key === 'piselli' ? ' et toute la menthe fraîche' : ''
    const ossobuco = selected.key === 'ossobuco'
      ? ' Maintenir l’ossobuco braisé dans son jus et le dresser à côté du risotto sans l’incorporer aux grains.'
      : ''
    const broth = selected.key === 'ossobuco' ? 'le bouillon chaud restant' : 'le bouillon chaud'
    return `${cookedBefore}Faire fondre les oignons dans ${onionOil} avec une partie du beurre, nacrer le riz puis ajouter progressivement ${broth}. Incorporer le safran à mi-cuisson. ${peas}${late}Retirer du feu et effectuer la mantecatura avec le reste du beurre et ${parmesan}${mint}.${ossobuco}`
  }

  if (spec.key === 'risotto-funghi') {
    const variantBefore = ['asparagi', 'zucca', 'radicchio'].includes(selected.key)
      ? `Cuire ${item} séparément dans une petite partie du beurre puis le réserver. `
      : ''
    const mushrooms = selected.key === 'porcini' ? 'les cèpes' : 'les champignons'
    const saffron = selected.key === 'zafferano'
      ? `Infuser ${item} dans une petite louche de bouillon chaud et réserver cette infusion. `
      : ''
    const peas = selected.key === 'piselli'
      ? 'Ajouter les petits pois pendant la seconde moitié de la cuisson. '
      : ''
    const late = selected.key === 'salsiccia'
      ? 'Ajouter la saucisse italienne déjà complètement cuite pendant les deux dernières minutes, uniquement pour la réchauffer. '
      : selected.key === 'mare'
        ? 'Ajouter les fruits de mer déjà complètement cuits pendant les deux dernières minutes, uniquement pour les réchauffer. '
      : variantBefore
        ? `Remettre la garniture de ${item} réservée pendant les dernières minutes. `
        : ''
    const broth = selected.key === 'ossobuco' ? 'le bouillon chaud restant' : 'le bouillon chaud'
    const parmesan = selected.key === 'parmigiano' ? `tout le ${item}` : 'le parmesan'
    const saffronFinish = selected.key === 'zafferano' ? ' et l’infusion safranée' : ''
    const mint = selected.key === 'piselli' ? ' et toute la menthe fraîche' : ''
    const ossobuco = selected.key === 'ossobuco'
      ? ' Maintenir l’ossobuco braisé dans son jus et le dresser à côté du risotto sans l’incorporer aux grains.'
      : ''
    return `${saffron}${variantBefore}Saisir ${mushrooms} dans une partie du beurre et les réserver; faire fondre les oignons dans une autre partie, nacrer le riz puis ajouter progressivement ${broth}. ${peas}${late}Réunir ${mushrooms} et le riz avant la fin, puis retirer du feu et effectuer la mantecatura avec le reste du beurre, ${parmesan}, le persil${saffronFinish}${mint}.${ossobuco}`
  }

  if (spec.key === 'risi-bisi') {
    const saffron = selected.key === 'zafferano'
      ? `Infuser ${item} dans une petite louche de bouillon chaud. `
      : ''
    const cookedBefore = ['porcini', 'asparagi', 'zucca', 'radicchio'].includes(selected.key)
      ? `Cuire ${item} dans une petite partie du beurre et le réserver. `
      : ''
    const late = selected.key === 'salsiccia'
      ? 'Ajouter la saucisse italienne déjà complètement cuite pendant les deux dernières minutes. '
      : selected.key === 'mare'
        ? 'Ajouter les fruits de mer déjà complètement cuits pendant les deux dernières minutes. '
      : cookedBefore
        ? `Remettre la garniture de ${item} réservée pendant les dernières minutes. `
        : ''
    const parmesan = selected.key === 'parmigiano' ? `tout le ${item}` : 'le parmesan'
    const mint = selected.key === 'piselli' ? ' et toute la menthe fraîche' : ''
    const saffronFinish = selected.key === 'zafferano' ? ' et l’infusion safranée' : ''
    const ossobuco = selected.key === 'ossobuco'
      ? ' Maintenir l’ossobuco braisé dans son jus et le dresser à côté du riz sans l’incorporer aux grains.'
      : ''
    const broth = selected.key === 'ossobuco' ? 'le bouillon de légumes restant' : 'le bouillon de légumes'
    return `${saffron}${cookedBefore}Écosser les petits pois, faire frémir leurs cosses tendres dans ${broth} puis filtrer. Faire fondre les oignons dans une partie du beurre, nacrer le riz, ajouter les pois et verser progressivement le bouillon filtré jusqu’à une consistance all’onda. ${late}Retirer du feu et effectuer la mantecatura avec le reste du beurre, ${parmesan}, le persil${mint}${saffronFinish}.${ossobuco}`
  }

  if (spec.key === 'ribollita') {
    const beans = selected.key === 'cannellini'
      ? `tous les haricots cannellini cuits`
      : selected.key === 'borlotti'
        ? `du mélange de haricots cannellini et de ${item}`
        : 'des haricots cannellini cuits'
    const cookedLate = selected.key === 'farro'
      ? ` Réserver l’épeautre cuit et ne l’ajouter que pendant les quinze dernières minutes.`
      : ''
    const extraVegetable = ['bietola', 'verza', 'zucca', 'patate', 'porri'].includes(selected.key)
      ? ` avec ${item}`
      : ''
    const rosemary = selected.key === 'rosmarino' ? ` et ${item} ficelé en bouquet` : ''
    const beanAction = selected.key === 'cannellini'
      ? `Mixer une partie de ${beans}, l’ajouter pour lier puis incorporer le reste sans l’écraser.`
      : selected.key === 'borlotti'
        ? `Mixer une partie ${beans}, l’ajouter pour lier puis incorporer le reste du mélange sans l’écraser.`
        : `Mixer une partie ${beans}, l’ajouter pour lier puis incorporer le reste des haricots sans les écraser.`
    return `Tailler les oignons, les carottes et le céleri; les réunir avec les tomates, le chou noir${extraVegetable}${rosemary} et l’eau, puis mijoter jusqu’à tendreté. ${beanAction}${cookedLate} Alterner cette soupe avec le pain toscan rassis, laisser reposer, puis réchauffer doucement une seule fois.`
  }

  if (spec.key === 'pappa-pomodoro') {
    const tomatoes = selected.key === 'san-marzano' || selected.key === 'costoluto' ? item : 'les tomates mûres'
    const bread = selected.key === 'pane-integrale' ? item : 'le pain toscan rassis'
    const garlic = selected.key === 'aglio' ? item : 'l’ail'
    const cookedAddition = ['peperoncino', 'capperi', 'olive', 'peperoni'].includes(selected.key)
      ? ` avec ${item}`
      : ''
    const ricotta = selected.key === 'ricotta'
      ? `; répartir ${item} froide seulement dans les bols au moment du service`
      : ''
    const basil = selected.key === 'basilico' ? 'tout le basilic' : 'le basilic'
    return `Cuire doucement ${tomatoes} avec ${garlic}, le sel fin${cookedAddition} et une petite quantité de bouillon; ajouter ${bread} et le reste du bouillon, puis remuer jusqu’à ce que le pain se défasse. Laisser tiédir avant d’incorporer toute l’huile et ${basil} hors du feu${ricotta}.`
  }

  if (spec.key === 'minestrone') {
    const beans = selected.key === 'veneto' ? 'les haricots borlotti cuits' : 'les haricots cuits'
    const firmAddition = ['estate', 'autunno', 'inverno', 'romano'].includes(selected.key)
      ? ` Ajouter ${item} et le laisser commencer à cuire avant les légumes plus tendres.`
      : ''
    const tenderAddition = selected.key === 'primavera' || selected.key === 'ligure'
      ? ` Ajouter ${item} pendant les douze dernières minutes.`
      : ''
    const starchAddition = selected.key === 'milanese'
      ? ` Verser le riz Arborio environ dix-huit minutes avant la fin et le cuire dans la soupe.`
      : selected.key === 'toscano'
        ? ` Ajouter l’épeautre cuit pendant les huit dernières minutes uniquement pour le réchauffer.`
        : ''
    const pestoFinish = selected.key === 'genovese'
      ? ` Retirer du feu avant de délayer le pesto génois au parmesan et aux pignons dans le minestrone, sans le faire bouillir.`
      : ''
    return `Faire étuver les oignons, le céleri et les carottes dans une louche de bouillon de légumes. Ajouter les tomates puis le reste du bouillon.${firmAddition} Lorsque ces légumes commencent à s’attendrir, incorporer les courgettes.${tenderAddition}${starchAddition} Ajouter ${beans} pendant les dix dernières minutes pour les réchauffer sans les défaire.${pestoFinish}`
  }

  if (spec.key === 'pasta-ceci') {
    const tomatoes = selected.key === 'pomodoro' ? `les ${item}` : 'les tomates pelées'
    const rosemary = selected.key === 'romana' ? 'le romarin frais' : 'le romarin'
    const oilAromatic = selected.key === 'acciughe'
      ? ' et y faire fondre les anchois'
      : selected.key === 'piccante'
        ? ' avec le piment rouge'
        : ''
    const vegetable = selected.key === 'cavolo-nero'
      ? ' Ajouter le chou noir et le cuire jusqu’à ce qu’il commence à s’attendrir.'
      : selected.key === 'bietola'
        ? ' Ajouter les blettes et les cuire jusqu’à ce qu’elles commencent à s’attendrir.'
        : selected.key === 'zucca'
          ? ' Ajouter le potiron et le cuire jusqu’à ce qu’il commence à s’attendrir.'
          : selected.key === 'porcini'
            ? ' Ajouter les cèpes et les saisir jusqu’à ce qu’ils commencent à dorer.'
            : ''
    const clamJuice = selected.key === 'vongole'
      ? ' Remplacer une petite partie du bouillon par le jus filtré des palourdes préparées.'
      : ''
    const finish = selected.key === 'vongole'
      ? ` Incorporer les chairs des palourdes pendant la dernière minute uniquement pour les réchauffer.`
      : selected.key === 'limone'
        ? ` Hors du feu, incorporer le jus et le zeste du citron ainsi que le persil.`
        : ''
    return `Chauffer l’huile d’olive, y faire revenir l’ail et ${rosemary}${oilAromatic}.${vegetable} Ajouter ${tomatoes}, les pois chiches cuits et une partie du bouillon de légumes; écraser une partie des pois chiches pour lier.${clamJuice} Verser le bouillon restant, porter à frémissement puis cuire les petites pâtes de blé dur directement dans cette base en remuant jusqu’à ce qu’elles soient al dente.${finish} Laisser reposer quelques minutes avant de servir.`
  }

  if (spec.key === 'pasta-fagioli') {
    const pasta = selected.key === 'napoletana' ? 'les pâtes mélangées de blé dur' : 'les petites pâtes de blé dur'
    const tomatoes = selected.key === 'pomodoro' ? `les ${item}` : 'les tomates pelées'
    const baseBeans = 'les haricots borlotti cuits'
    const extraBeans = selected.key === 'cannellini' || selected.key === 'lamon'
      ? ` avec les ${item}`
      : ''
    const renderedFat = selected.key === 'pancetta'
      ? 'Utiliser la graisse rendue par la pancetta préparée pour faire fondre le céleri, les carottes et les oignons; réserver les morceaux croustillants. '
      : 'Faire fondre le céleri, les carottes et les oignons dans une louche de bouillon de légumes. '
    const herb = selected.key === 'veneta' ? ' Ajouter le romarin frais ficelé en bouquet.' : ''
    const vegetable = selected.key === 'cavolo'
      ? ' Ajouter le chou vert et le cuire dans la base jusqu’à tendreté.'
      : selected.key === 'radicchio'
        ? ' Ajouter le radicchio et le cuire dans la base jusqu’à tendreté.'
        : ''
    const musselJuice = selected.key === 'cozze'
      ? ' Remplacer une petite partie du bouillon par le jus filtré des moules préparées.'
      : ''
    const finish = selected.key === 'cozze'
      ? ` Incorporer les chairs des moules pendant la dernière minute uniquement pour les réchauffer.`
      : selected.key === 'pancetta'
        ? ` Remettre les morceaux de pancetta réservés au moment du service.`
        : ''
    return `${renderedFat}Ajouter ${tomatoes}, ${baseBeans}${extraBeans} et une partie du bouillon; mixer une petite portion des haricots pour lier sans réduire tout le mélange en purée.${herb}${vegetable}${musselJuice} Ajouter le bouillon restant puis cuire ${pasta} directement dans la préparation en remuant et en ajustant la densité.${finish}`
  }

  if (spec.key === 'pasta-patate') {
    const tomatoes = selected.key === 'pomodoro' ? `les ${item}` : 'les tomates'
    const renderedFat = selected.key === 'pancetta'
      ? 'Utiliser la graisse rendue par la pancetta préparée pour faire fondre le céleri, les carottes et les oignons; réserver les morceaux croustillants. '
      : 'Faire fondre le céleri, les carottes et les oignons dans une louche de bouillon de légumes. '
    const earlyAddition = selected.key === 'porcini'
      ? ' Ajouter les cèpes et les cuire avec les pommes de terre.'
      : selected.key === 'zucca'
        ? ' Ajouter le potiron et le cuire avec les pommes de terre.'
        : selected.key === 'peperoncino'
          ? ' Ajouter le piment rouge avec les pommes de terre.'
          : selected.key === 'rosmarino'
            ? ' Ajouter le romarin frais ficelé en bouquet pendant la cuisson.'
            : selected.key === 'parmigiano'
              ? ' Faire mijoter la croûte de parmesan dans la base, puis gratter sa partie tendre et retirer la partie devenue dure avant le service.'
              : ''
    const musselJuice = selected.key === 'cozze'
      ? ' Remplacer une petite partie du bouillon par le jus filtré des moules préparées.'
      : ''
    const finish = selected.key === 'provola' || selected.key === 'provola-affumicata'
      ? ` Retirer du feu puis incorporer la ${item} en dés jusqu’à obtenir une liaison filante.`
      : selected.key === 'cozze'
        ? ` Incorporer les chairs des moules pendant la dernière minute uniquement pour les réchauffer.`
        : selected.key === 'pancetta'
          ? ` Remettre les morceaux de pancetta réservés au moment du service.`
          : ''
    return `${renderedFat}Ajouter ${tomatoes}, les pommes de terre en dés et une partie du bouillon de légumes.${earlyAddition}${musselJuice} Cuire jusqu’à ce que les pommes de terre commencent à s’attendrir, ajouter les pâtes mélangées de blé dur et verser progressivement le bouillon restant; remuer jusqu’à une consistance dense et crémeuse.${finish}`
  }

  if (spec.key === 'gnocchi-patate') {
    const sauce = selected.key === 'pomodoro'
      ? 'Réchauffer doucement la sauce tomate au basilic. '
      : selected.key === 'burro-salvia'
        ? 'Faire mousser doucement le beurre et la sauge sans brûler cette dernière. '
        : selected.key === 'pesto'
          ? ''
          : selected.key === 'gorgonzola'
            ? 'Faire fondre doucement le gorgonzola avec une cuillerée d’eau de cuisson. '
            : selected.key === 'ragu'
              ? 'Mijoter le ragù de bœuf au soffritto jusqu’à ce que la viande soit complètement cuite et la sauce bien chaude. '
              : selected.key === 'funghi'
                ? 'Saisir les champignons jusqu’à évaporation de leur eau. '
                : selected.key === 'zucca'
                  ? 'Réchauffer doucement la purée de potiron. '
                  : selected.key === 'spinaci'
                    ? 'Faire tomber les épinards, les égoutter soigneusement puis les maintenir chauds. '
                    : selected.key === 'nocciole'
                      ? 'Torréfier brièvement les noisettes à sec, les laisser tiédir puis les mélanger au parmesan. '
                      : ''
    const finish = selected.key === 'pesto'
      ? 'Détendre le pesto génois au parmesan et aux pignons avec un peu d’eau de cuisson et enrober les gnocchi hors du feu.'
      : selected.key === 'sorrentina'
        ? 'Enrober les gnocchi avec la sauce tomate, répartir la mozzarella puis gratiner au four jusqu’à ce qu’elle soit fondue.'
        : `Enrober délicatement les gnocchi avec la garniture préparée de ${item}.`
    return `Cuire les pommes de terre farineuses avec leur peau, les peler et les écraser encore chaudes. Incorporer l’œuf, le sel fin, le parmesan et l’huile d’olive, puis ajouter la farine de blé sans pétrir excessivement; façonner les gnocchi. ${sauce}Les plonger dans l’eau frémissante et les retirer dès leur remontée. ${finish}`
  }

  if (spec.key === 'lasagne-forno') {
    const filling = selected.key === 'bolognese'
      ? 'Faire mijoter le ragù de bœuf au soffritto jusqu’à ce que la viande soit complètement cuite et la sauce bien liée.'
      : selected.key === 'spinaci'
        ? `Faire tomber les épinards de ${item}, les égoutter et les mélanger à leur ricotta.`
        : selected.key === 'pesto-pomodoro'
          ? 'Conserver le pesto génois au parmesan et aux pignons frais jusqu’au montage afin de ne pas le précuire.'
          : selected.key === 'funghi'
            ? 'Saisir les champignons jusqu’à évaporation de leur eau puis les égoutter.'
            : selected.key === 'zucca'
              ? 'Cuire le potiron jusqu’à tendreté puis bien l’égoutter.'
              : selected.key === 'carciofi'
                ? 'Cuire les artichauts jusqu’à tendreté puis bien les égoutter.'
                : selected.key === 'melanzane'
                  ? 'Cuire les aubergines jusqu’à tendreté puis bien les égoutter.'
                  : selected.key === 'asparagi'
                    ? 'Cuire les asperges jusqu’à tendreté puis bien les égoutter.'
                    : selected.key === 'mare'
                      ? 'Maintenir les fruits de mer déjà complètement cuits prêts pour le montage sans prolonger leur cuisson.'
                      : 'Maintenir la saucisse italienne déjà complètement cuite prête pour le montage sans prolonger sa cuisson.'
    const pestoLayer = selected.key === 'pesto-pomodoro'
      ? 'le pesto génois en touches, sans le précuire'
      : `la garniture préparée de ${item}`
    return `Faire fondre le beurre, incorporer la farine de blé pour former un roux puis verser progressivement le lait entier en fouettant; cuire jusqu’à obtenir une béchamel lisse. ${filling} Blanchir les feuilles de lasagne au blé et aux œufs si leur cuisson l’exige. Effectuer un seul montage en alternant les feuilles, la sauce tomate, la béchamel, le parmesan et ${pestoLayer} jusqu’à épuisement des ingrédients. Enfourner jusqu’à ce que le centre frémisse et que le dessus soit gratiné, puis laisser reposer avant de découper.`
  }

  if (spec.key === 'parmigiana-melanzane') {
    const eggplants = 'les aubergines'
    const mozzarella = selected.key === 'bufala' ? 'la mozzarella de bufflonne' : 'la mozzarella'
    const extraCheese = selected.key === 'provola'
      ? ' et de provola'
      : selected.key === 'caciocavallo'
        ? ' et de caciocavallo'
        : selected.key === 'ricotta-salata'
          ? ' et de ricotta salée'
          : selected.key === 'pecorino'
            ? ' et de pecorino'
            : ''
    const sauceAddition = selected.key === 'peperoncino' ? ' avec le piment calabrais' : ''
    const ragout = selected.key === 'ragu'
      ? ' Faire mijoter le ragù de bœuf au soffritto jusqu’à ce que la viande soit complètement cuite et la sauce bien liée.'
      : ''
    const ragoutLayer = selected.key === 'ragu' ? ' et du ragù cuit' : ''
    const basil = selected.key === 'basilico' ? 'tout le basilic frais' : 'le basilic frais'
    const crumb = selected.key === 'pangrattato'
      ? ' Parsemer la chapelure de pain grillée sur le dessus pendant les dernières minutes pour préserver son croustillant.'
      : ''
    return `Tailler ${eggplants}, les cuire dans l’huile d’olive jusqu’à tendreté puis les égoutter soigneusement. Réduire doucement la sauce tomate${sauceAddition}.${ragout} Égoutter ${mozzarella}; effectuer un seul montage en alternant des couches d’aubergines, de sauce, de ${mozzarella}, de parmesan, de ${basil}${extraCheese}${ragoutLayer}. Enfourner jusqu’à frémissement et coloration.${crumb} Laisser reposer avant de servir.`
  }

  if (spec.key === 'piadina-romagnola') {
    const fillingPreparation = selected.key === 'stracchino'
      ? 'Faire tomber les épinards, les égoutter soigneusement puis les réunir au fromage stracchino. '
      : ''
    const filling = selected.key === 'salsiccia'
      ? 'la saucisse italienne déjà complètement cuite et maintenue chaude'
      : selected.key === 'stracchino'
        ? 'le mélange de fromage stracchino et d’épinards préparé'
        : `la garniture de ${item}`
    return `Mélanger la farine de blé avec le bicarbonate et le sel fin; ajouter l’eau tiède, le saindoux et l’huile d’olive, puis pétrir brièvement jusqu’à obtenir une pâte souple. Laisser détendre, diviser et abaisser en disques réguliers; cuire chaque face sur une plaque très chaude. ${fillingPreparation}Garnir immédiatement avec ${filling}, replier et servir sans recuire inutilement la garniture.`
  }

  if (spec.key === 'panzanella') {
    const oil = selected.key === 'classica' ? 'l’huile d’olive extra-vierge toscane' : 'l’huile d’olive'
    const onion = selected.key === 'cipolla' ? `tout l’${item}` : 'l’oignon rouge'
    const addition = ['classica', 'cipolla'].includes(selected.key) ? '' : ` et la garniture de ${item}`
    return `Humidifier brièvement le pain toscan rassis avec l’eau froide mesurée puis le presser sans le réduire en purée. Tailler les tomates mûres, le concombre et ${onion}; les mélanger avec le pain, le basilic frais, le vinaigre de vin${addition}. Laisser reposer au frais pour que les jus se mêlent, puis incorporer ${oil} une seule fois juste avant le service.`
  }

  if (spec.key === 'polenta-concia') {
    const side = selected.key === 'funghi'
      ? 'Saisir les champignons dans une petite partie du beurre jusqu’à évaporation de leur eau et les réserver. '
      : selected.key === 'radicchio'
        ? 'Faire fondre le radicchio dans une petite partie du beurre et le réserver. '
        : selected.key === 'ragu'
          ? 'Faire mijoter le ragù de bœuf au soffritto jusqu’à ce que la viande soit complètement cuite et la sauce bien chaude. '
          : selected.key === 'salsiccia'
            ? 'Maintenir la saucisse italienne déjà complètement cuite au chaud sans prolonger sa cuisson. '
            : selected.key === 'baccala'
              ? 'Maintenir la morue dessalée déjà complètement cuite au chaud sans prolonger sa cuisson. '
              : ['zucca', 'verdure'].includes(selected.key)
                ? `Réchauffer doucement la garniture déjà rôtie de ${item}. `
              : selected.key === 'burro-salvia'
                ? 'Faire mousser doucement le beurre et la sauge sans brûler cette dernière. '
                : ''
    const butter = ['funghi', 'radicchio'].includes(selected.key) ? 'le reste du beurre' : 'le beurre'
    const cheeseFinish = selected.key === 'fontina'
      ? `${butter}, toute la fontina et le parmesan`
      : selected.key === 'gorgonzola'
        ? `${butter}, le gorgonzola et le parmesan`
        : selected.key === 'burro-salvia'
          ? 'la fontina et le parmesan'
          : `${butter}, la fontina et le parmesan`
    const service = selected.key === 'fontina' || selected.key === 'gorgonzola'
      ? ''
      : selected.key === 'burro-salvia'
        ? ' Napper ensuite avec le beurre et la sauge préparés.'
        : ` Dresser la garniture préparée de ${item} avec la polenta chaude.`
    return `${side}Porter l’eau à ébullition et y dissoudre le sel fin; verser la farine de maïs en pluie en fouettant, puis remuer à feu doux jusqu’à cuisson complète. Retirer du feu et incorporer ${cheeseFinish} une seule fois pour obtenir une polenta souple et filante.${service}`
  }

  return undefined
}

const variantTechnique = (spec: ItalianFamily, selected: ItalianVariant): string => {
  const item = selected.mainIngredient
  const lowerItem = item.toLocaleLowerCase('fr')

  const lunchTechnique = lunchVariantTechnique(spec, selected)
  if (lunchTechnique) return lunchTechnique

  if (variantRequiresPrecooking(selected)) {
    if (['risotto-milanese', 'risotto-funghi', 'risi-bisi'].includes(spec.key)) {
      return lowerItem.includes('ossobuco')
        ? `${spec.technique} Maintenir l’ossobuco braisé dans son jus à feu très doux, puis le dresser à côté du riz sans l’incorporer aux grains.`
        : `${spec.technique} Ajouter ${item}, déjà complètement cuit, pendant les toutes dernières minutes afin de le réchauffer sans le cuire une seconde fois.`
    }
    if (['spaghetti-aglio-olio', 'pasta-pomodoro', 'pasta-norma', 'trofie-pesto', 'orecchiette-cime-rapa'].includes(spec.key)) {
      return `${spec.technique} Réunir les pâtes et ${item}, déjà complètement cuit, seulement pendant la finition afin de l’enrober et de le réchauffer sans nouvelle cuisson prolongée.`
    }
    if (['ribollita', 'pappa-pomodoro', 'minestrone', 'pasta-ceci', 'pasta-fagioli', 'pasta-patate'].includes(spec.key)) {
      return `${spec.technique} Ajouter ${item}, déjà complètement cuit, dans les dernières minutes du mijotage uniquement pour le réchauffer et lier les saveurs.`
    }
    if (spec.key === 'gnocchi-patate') {
      return `${spec.technique} Égoutter les gnocchi dès leur remontée puis les enrober avec ${item}, déjà cuit et maintenu chaud, sans prolonger sa cuisson.`
    }
    if (spec.key === 'lasagne-forno') {
      return `Préparer les sauces et les feuilles de la base, puis répartir ${item}, déjà complètement cuit, entre les couches; monter les lasagnes une seule fois et les gratiner au four jusqu’à un cœur très chaud.`
    }
    if (spec.key === 'parmigiana-melanzane') {
      return `Préparer les aubergines et la sauce de la base, insérer ${item}, déjà complètement cuit, pendant l’unique montage puis cuire la parmigiana au four jusqu’à liaison des couches.`
    }
    if (spec.key === 'piadina-romagnola') {
      return `Pétrir brièvement, laisser détendre, abaisser puis cuire les disques sur une plaque très chaude; les garnir de ${item}, déjà complètement cuit et maintenu chaud, puis les replier sans recuire la garniture.`
    }
    if (spec.key === 'polenta-concia') {
      return `${spec.technique} Réchauffer doucement ${item}, déjà complètement cuit, puis le dresser avec la polenta chaude ou le plier hors du feu sans prolonger sa cuisson.`
    }
    return `${spec.technique} Ajouter ${item}, déjà complètement cuit, au dernier moment utile afin de l’intégrer ou de le servir chaud sans le cuire une seconde fois.`
  }

  if (spec.key === 'maritozzo') {
    return `${spec.technique} Une fois les pains complètement refroidis, les garnir de ${item} puis lisser la garniture sans écraser la mie.`
  }
  if (spec.key === 'cornetto' || spec.key === 'brioche-col-tuppo') {
    return `${spec.technique} Laisser refroidir, puis garnir chaque pièce de ${item} afin de ne pas détremper la pâte pendant la cuisson.`
  }
  if (spec.key === 'bombolone') {
    return `${spec.technique} Garnir chaque bombolone tiède avec ${item} une seule fois, sans repercer ni comprimer la mie, puis servir aussitôt.`
  }
  if (spec.key === 'veneziana') {
    const topping = selected.key === 'mela' || selected.key === 'amarena'
      ? `répartir ${item} sur les brioches levées en enfonçant légèrement les morceaux sans écraser la pâte`
      : `pocher ${item} sur les brioches levées`
    return `${spec.technique} ${topping.charAt(0).toLocaleUpperCase('fr')}${topping.slice(1)}, répartir le sucre en grains une seule fois puis cuire à chaleur douce jusqu’à cuisson complète de la mie.`
  }
  if (spec.key === 'sfogliatella') {
    const fillingStep = selected.key === 'ricotta'
      ? 'puis incorporer la ricotta citronnée, les œufs, le sucre et le zeste d’orange.'
      : `puis incorporer la ricotta, les œufs, le sucre et le zeste d’orange; mélanger ensuite ${item} à cette farce refroidie.`
    return spec.technique.replace('puis incorporer la ricotta, les œufs, le sucre et le zeste d’orange.', fillingStep)
  }
  if (spec.key === 'pasticciotto') {
    return selected.key === 'crema'
      ? spec.technique
      : spec.technique.replace('déposer la crème froide', `déposer la crème froide avec ${item}`)
  }
  if (spec.key === 'graffa') {
    return /zeste|pommes/iu.test(lowerItem)
      ? spec.technique.replace('puis laisser lever jusqu’au double du volume.', `incorporer ${item} sans déchirer la pâte, puis laisser lever jusqu’au double du volume.`)
      : `${spec.technique} Après égouttage, enrober ou garnir les graffe encore tièdes avec ${item}, selon sa texture.`
  }
  if (spec.key === 'ciambella-romagnola') {
    return spec.technique.replace('Façonner un pain large', `Incorporer ${item} sans trop travailler la pâte, puis façonner un pain large`)
  }
  if (spec.key === 'ciambellone') {
    return spec.technique.replace('Verser l’appareil', `Incorporer ${item} uniformément, puis verser l’appareil`)
  }
  if (spec.key === 'torta-paradiso') {
    return spec.technique.replace('Verser dans le moule', `Incorporer ${item} délicatement dans l’appareil, puis verser dans le moule`)
  }
  if (spec.key === 'plumcake-yogurt') {
    if (selected.key === 'yogurt') return spec.technique
    return spec.technique.replace('Verser l’appareil', `Incorporer ${item} uniformément, puis verser l’appareil`)
  }
  if (spec.key === 'pane-burro-marmellata') {
    return spec.technique
  }
  if (spec.key === 'fette-biscottate') {
    return selected.key === 'olio'
      ? spec.technique
      : `${spec.technique} Répartir ${item} une seule fois sur les tranches totalement refroidies, juste avant le service afin de conserver leur texture.`
  }
  if (spec.key === 'crostata') {
    return `Sabler rapidement la pasta frolla, la laisser reposer au froid puis foncer le moule sans chauffer le beurre; étaler ${item} sur le fond, poser des croisillons fins et cuire au four jusqu’à coloration complète du fond.`
  }
  if (spec.key === 'focaccia-barese') {
    const topping = selected.key === 'classica'
      ? `les tomates cerises, les olives et ${item}`
      : selected.key === 'pomodorini'
        ? 'toutes les tomates cerises indiquées et les olives'
        : selected.key === 'olive-baresane'
          ? 'les tomates cerises et toutes les olives baresane indiquées'
          : `les tomates cerises, les olives et ${item}`
    return `Pétrir la farine de blé dur avec la pomme de terre écrasée, l’eau, la levure et le sel, laisser lever dans un moule largement huilé, répartir ${topping} une seule fois puis cuire jusqu’à obtenir un dessous croustillant.`
  }
  if (spec.key === 'focaccia-genovese') {
    if (selected.key === 'classica') return spec.technique
    const postBakeTopping = /jambon|mortadelle|burrata|stracciatella|fromage frais/iu.test(lowerItem)
    if (postBakeTopping) return `${spec.technique} À la sortie du four, laisser retomber la vapeur deux minutes puis ajouter ${item} une seule fois avant de découper.`
    const preparation = selected.key === 'patate'
      ? 'Tailler les pommes de terre en lamelles de 2 mm, les blanchir jusqu’à ce qu’elles soient à peine tendres, puis les égoutter, les sécher et les refroidir.'
      : ''
    const topping = selected.key === 'farinata'
      ? `Répartir ${item} en petites cuillerées sur la pâte levée sans l’écraser.`
      : `Répartir ${item} sur la pâte levée en l’enfonçant légèrement si nécessaire.`
    const integratedTechnique = spec.technique.replace('Imprimer de profondes alvéoles avec les doigts,', `${topping} Imprimer ensuite de profondes alvéoles avec les doigts,`)
    return preparation ? `${preparation} ${integratedTechnique}` : integratedTechnique
  }
  if (spec.key === 'granita-brioche') {
    return spec.technique.replace('le parfum choisi', item)
  }
  if (spec.key === 'polenta-latte') {
    return `Préparer ${item}, l’ajouter au lait ou à la polenta pendant la cuisson selon sa texture, puis suivre cette méthode : ${spec.technique}`
  }
  if (spec.key === 'biscotti-inzuppo') {
    return `Incorporer ${item} à la pâte avant le façonnage. ${spec.technique}`
  }
  if (spec.key === 'trofie-pesto' && selected.key === 'genovese') {
    return 'Éplucher et tailler les pommes de terre, les cuire dans une eau salée jusqu’à tendreté puis cuire les trofie dans la même eau; égoutter ensemble et mélanger hors du feu avec le pesto génois détendu par un peu d’eau de cuisson.'
  }
  if (spec.key === 'pasta-norma') {
    if (selected.key === 'basilico') {
      return 'Réserver tout le basilic frais; saler et éponger les aubergines, les frire séparément, réduire la tomate puis réunir les pâtes, la sauce et les aubergines une seule fois; finir hors du feu avec le basilic et la ricotta salée.'
    }
    if (selected.key === 'ricotta') {
      return 'Saler et éponger les aubergines, les frire séparément, réduire la tomate puis réunir les pâtes, la sauce et les aubergines une seule fois; finir hors du feu avec le basilic et toute la ricotta salée indiquée.'
    }
    if (selected.key === 'melanzane') {
      return 'Tailler toutes les aubergines indiquées, les saler, les éponger puis les frire une seule fois; réduire la tomate, cuire les pâtes al dente, réunir les éléments au dernier moment puis finir avec le basilic et la ricotta salée.'
    }
    return `Préparer ${item} et l’ajouter à la sauce tomate au moment adapté; saler et éponger les aubergines, les frire séparément, cuire les pâtes al dente puis réunir une seule fois la sauce, les aubergines et les pâtes avant de finir avec le basilic et la ricotta salée.`
  }
  if (spec.key === 'orecchiette-cime-rapa' && selected.key === 'cime-rapa') {
    return 'Nettoyer toutes les fanes de navet indiquées, les blanchir dans l’eau des pâtes puis cuire les orecchiette al dente; réunir une seule fois les fanes et les pâtes dans l’huile parfumée à l’ail et au piment, puis ajouter la chapelure grillée.'
  }
  if (['spaghetti-aglio-olio', 'pasta-pomodoro', 'pasta-norma', 'trofie-pesto', 'orecchiette-cime-rapa'].includes(spec.key)) {
    return `Préparer ${item} et l’intégrer à la sauce ou à la garniture avant d’y terminer les pâtes. ${spec.technique}`
  }
  if (['risotto-milanese', 'risotto-funghi', 'risi-bisi'].includes(spec.key)) {
    if (lowerItem.includes('safran')) {
      if (spec.key === 'risotto-funghi') {
        return `Infuser ${item} dans une petite louche de bouillon chaud; saisir les champignons, nacrer le riz, ajouter progressivement le bouillon puis verser l’infusion safranée une seule fois avant de réunir les champignons et d’effectuer la mantecatura hors du feu.`
      }
      if (spec.key === 'risi-bisi') {
        return `Infuser ${item} dans une petite louche de bouillon chaud; écosser les pois, cuire progressivement le riz et les pois puis verser l’infusion safranée une seule fois avant de garder la préparation souple et d’effectuer la mantecatura.`
      }
      return `Infuser ${item} dans une petite louche de bouillon chaud; nacrer le riz, ajouter progressivement le reste du bouillon puis verser l’infusion safranée une seule fois avant d’effectuer la mantecatura au beurre et au parmesan hors du feu.`
    }
    return /fromage|parmesan|menthe|persil|herbe/iu.test(lowerItem)
      ? `${spec.technique} Incorporer ${item} hors du feu pendant la mantecatura.`
      : `Cuire ou saisir ${item} selon sa nature, puis l’ajouter avant la fin de l’absorption du bouillon. ${spec.technique}`
  }
  if (spec.key === 'pappa-pomodoro' && selected.key === 'basilico') {
    return 'Ciseler le basilic frais et le réserver sans le chauffer; cuire la tomate, imbiber le pain de bouillon puis remuer jusqu’à ce qu’il se défasse, laisser tiédir et incorporer tout le basilic avec l’huile seulement hors du feu.'
  }
  if (spec.key === 'minestrone' && selected.key === 'genovese') {
    return `${spec.technique} Retirer la marmite du feu, laisser cesser l’ébullition puis délayer le pesto génois dans le minestrone juste avant de servir afin de préserver le basilic.`
  }
  if (spec.key === 'pasta-patate' && (selected.key === 'provola' || selected.key === 'provola-affumicata')) {
    return `Faire fondre le soffritto, cuire les dés de pomme de terre puis ajouter les pâtes directement et remuer jusqu’à une consistance dense; retirer du feu, incorporer ${item} et couvrir brièvement afin qu’elle fonde et file sans bouillir.`
  }
  if (['ribollita', 'pappa-pomodoro', 'minestrone', 'pasta-ceci', 'pasta-fagioli', 'pasta-patate'].includes(spec.key)) {
    return `Tailler et, si nécessaire, saisir ${item}; l’ajouter avant le mijotage afin qu’il soit complètement cuit et lié à la préparation. ${spec.technique}`
  }
  if (spec.key === 'gnocchi-patate') {
    if (selected.key === 'pesto') {
      return `${spec.technique} Égoutter les gnocchi dès leur remontée, détendre le pesto avec un peu d’eau de cuisson puis les enrober hors du feu, sans cuire la sauce.`
    }
    return `Préparer et cuire la garniture ${item} séparément, puis suivre cette méthode : ${spec.technique} Égoutter les gnocchi dès leur remontée et les enrober aussitôt avec la garniture chaude.`
  }
  if (spec.key === 'lasagne-forno') {
    return `Préparer ${item} jusqu’à la cuisson requise, puis le répartir entre les couches pendant le montage. ${spec.technique}`
  }
  if (spec.key === 'parmigiana-melanzane') {
    return selected.key === 'classica'
      ? 'Tailler les aubergines dans la longueur, les saler, les éponger puis les frire ou les rôtir jusqu’à ce qu’elles soient souples; bien les égoutter, monter des couches minces avec la sauce tomate, la mozzarella, le parmesan et le basilic, puis cuire au four jusqu’à frémissement et laisser reposer.'
      : `Tailler les aubergines dans la longueur, les saler, les éponger puis les frire ou les rôtir jusqu’à ce qu’elles soient souples; bien les égoutter, préparer ${item} selon sa nature, l’insérer dans des couches minces avec la sauce et les fromages, puis cuire au four jusqu’à frémissement et laisser reposer.`
  }
  if (spec.key === 'piadina-romagnola') {
    return `Pétrir brièvement, laisser détendre, abaisser en disques réguliers puis cuire sur plaque très chaude; garnir chaque disque encore chaud avec ${item}, le replier et servir immédiatement.`
  }
  if (spec.key === 'panzanella') {
    if (selected.key === 'classica') {
      return 'Humidifier puis presser le pain sans le réduire en purée, le mélanger aux tomates, au concombre, à l’oignon, au basilic et au vinaigre; laisser reposer au frais puis ajouter toute l’huile d’olive toscane en une seule finition.'
    }
    return `Préparer ${item}; humidifier puis presser le pain sans le réduire en purée, le mélanger une seule fois aux tomates, au concombre, à l’oignon, au basilic, au vinaigre et à ${item}; laisser reposer au frais puis ajouter l’huile d’olive en finition.`
  }
  if (spec.key === 'polenta-concia') {
    return `Cuire ou préparer ${item} selon sa nature pendant que la polenta mijote. ${spec.technique} Incorporer la garniture cuite ou la servir immédiatement avec la polenta chaude.`
  }
  return `Préparer ${item}, l’intégrer avant la cuisson ou le repos final, puis suivre cette méthode : ${spec.technique}`
}

const buildRecipe = (spec: ItalianFamily, selected: ItalianVariant, index: number): ItalianRecipe => {
  const number = String(index + 1).padStart(3, '0')
  const title = `${spec.title} — ${selected.title}`
  const baseIngredients = selected.replacedIngredient
    ? spec.baseIngredients.filter(({ item }) => item.toLocaleLowerCase('fr') !== selected.replacedIngredient?.toLocaleLowerCase('fr'))
    : spec.baseIngredients
  const selectedIngredients = spec.key === 'pasticciotto' && selected.key === 'crema' ? [] : [selected.ingredient]
  const missingPeasForMintRisotto = selected.key === 'piselli'
    && (spec.key === 'risotto-milanese' || spec.key === 'risotto-funghi')
    ? [ing('petits pois', 380, 'g')]
    : []
  const recipeIngredients = mergeIngredients([...baseIngredients, ...selectedIngredients, ...missingPeasForMintRisotto])
  const ingredientText = recipeIngredients.map(({ item }) => item).join(' ')
  const diet = inferDiet(ingredientText)
  const prepTime = spec.prepTime + (index % 3) * 2
  const cookTime = spec.cookTime + (selected.mainIngredient.toLocaleLowerCase('fr').includes('ossobuco') ? 90 : 0)
  const requiresPrecooking = variantRequiresPrecooking(selected)
  return {
    id: `it-${number}-${spec.key}-${selected.key}`,
    slug: `it-${slugify(title)}`,
    country: 'IT',
    region: spec.region,
    style: spec.style,
    role: spec.role,
    familyKey: `it-${spec.key}`,
    title,
    nativeTitle: `${spec.nativeTitle} · ${selected.nativeTitle}`,
    romanizedTitle: `${transliterateItalian(spec.nativeTitle)} — ${transliterateItalian(selected.nativeTitle)}`,
    description: `${spec.title} respecte la méthode italienne de référence; la variante ${selected.title} apporte un accent distinct sans masquer la structure ni la texture du plat.`,
    culturalNote: `${spec.context} Les proportions et le service suivent ici un usage familial italien cohérent avec la région indiquée.`,
    category: spec.category,
    mealTypes: [spec.mealType],
    prepTime,
    cookTime,
    totalTime: prepTime + cookTime,
    difficulty: spec.difficulty,
    budget: spec.budget,
    servings: 4,
    ingredients: recipeIngredients,
    steps: [
      `Peser tous les ingrédients de ${spec.title}, préparer le matériel et organiser le plan de travail avant de commencer.`,
      prepareVariantIngredient(spec, selected),
      variantTechnique(spec, selected),
      requiresPrecooking
        ? `Vérifier que ${selected.mainIngredient} a reçu la cuisson requise et que la préparation finale ne présente aucune partie crue.`
        : `Vérifier que ${selected.mainIngredient} est bien réparti et possède la texture attendue dans la préparation finale.`,
      'Contrôler la cuisson, la consistance et l’assaisonnement, puis laisser reposer brièvement lorsque la structure du plat le demande.',
      spec.mealType === 'breakfast'
        ? 'Répartir en quatre portions et servir au petit-déjeuner à la température qui préserve le mieux le moelleux ou le croustillant.'
        : spec.role === 'Soupe'
          ? 'Répartir dans quatre bols chauds, ajouter la finition prévue et servir aussitôt pour conserver le juste équilibre de la soupe.'
          : 'Dresser quatre portions chaudes ou tempérées selon la tradition du plat, puis servir sans attendre afin de préserver sa texture.',
    ],
    tags: unique(['Italie', spec.region, spec.style, spec.category.toLowerCase(), selected.mainIngredient, spec.mealType === 'breakfast' ? 'petit-déjeuner' : 'déjeuner']),
    dietary: dietaryLabels(diet),
    allergens: inferAllergens(ingredientText),
    season: spec.season,
    mainIngredient: selected.mainIngredient,
    calories: Math.min(950, spec.baseCalories + (diet === 'omnivore' ? 180 : diet === 'pescetarian' ? 140 : diet === 'vegetarian' ? 105 : 75) + (index % 4) * 6),
    protein: spec.baseProtein + (diet === 'omnivore' ? 24 : diet === 'pescetarian' ? 20 : diet === 'vegetarian' ? 11 : 8),
    familyScore: Math.max(4.2, Math.round((4.8 - (index % 4) * 0.08) * 10) / 10),
    batchable: spec.batchable,
    bentoSafe: spec.mealType === 'lunch' && spec.role !== 'Soupe',
    leftoverFriendly: spec.leftoverFriendly,
    tip: `Pour réussir ${spec.title}, préparer la garniture avant la phase décisive et respecter les temps de repos indiqués par la technique régionale.`,
    storage: spec.storage,
    emoji: spec.emoji,
    palette: ['#1D7044', '#CE2B37'],
  }
}

/** 20 familles italiennes du matin et 20 familles du midi, déclinées en dix recettes chacune. */
export const italianBreakfastLunchRecipes: ItalianRecipe[] = allFamilies.flatMap((spec, familyIndex) =>
  spec.variants.map((selected, variantIndex) => buildRecipe(spec, selected, familyIndex * 10 + variantIndex)),
)

const photoNoise = '-logo -packaging -illustration -drawing -raw -uncooked -menu'
const photo = (...queries: string[]): readonly string[] => queries.map((query) => `${query} ${photoNoise}`)

/** Requêtes photo Wikimedia explicites et stables, une entrée par famille publiée. */
export const italianBreakfastLunchPhotoQueries: Record<string, readonly string[]> = {
  'it-cornetto': photo('Italian cornetto pastry breakfast', 'Cornetto italiano pastry'),
  'it-maritozzo': photo('Maritozzo con panna Rome pastry', 'Roman maritozzo cream bun'),
  'it-brioche-col-tuppo': photo('Brioche col tuppo Sicily', 'Sicilian brioche breakfast'),
  'it-sfogliatella': photo('Sfogliatella riccia Naples pastry', 'Neapolitan sfogliatella food'),
  'it-pasticciotto': photo('Pasticciotto leccese pastry', 'Pasticciotto Lecce food'),
  'it-bombolone': photo('Bombolone Italian doughnut', 'Tuscan bomboloni pastry'),
  'it-graffa': photo('Graffa napoletana doughnut', 'Neapolitan graffe pastry'),
  'it-veneziana': photo('Veneziana alla crema brioche', 'Italian veneziana pastry'),
  'it-ciambella-romagnola': photo('Ciambella romagnola cake', 'Romagna ciambella breakfast'),
  'it-pane-burro-marmellata': photo('Pane burro marmellata Italian breakfast', 'Italian bread butter jam'),
  'it-fette-biscottate': photo('Fette biscottate Italian breakfast', 'Italian twice baked bread slices'),
  'it-crostata': photo('Italian crostata jam tart', 'Crostata della nonna lattice tart'),
  'it-ciambellone': photo('Italian ciambellone cake', 'Ciambellone casalingo breakfast'),
  'it-torta-paradiso': photo('Torta paradiso Pavia cake', 'Italian torta paradiso'),
  'it-plumcake-yogurt': photo('Italian plumcake allo yogurt', 'Yogurt breakfast loaf Italy'),
  'it-focaccia-genovese': photo('Focaccia genovese Liguria', 'Genoese focaccia food'),
  'it-focaccia-barese': photo('Focaccia barese tomatoes olives', 'Bari focaccia Puglia'),
  'it-granita-brioche': photo('Granita con brioche Sicily', 'Sicilian granita brioche breakfast'),
  'it-polenta-latte': photo('Polenta e latte Italian breakfast', 'Italian polenta milk bowl'),
  'it-biscotti-inzuppo': photo('Biscotti da inzuppo Italian', 'Italian breakfast dipping biscuits'),
  'it-spaghetti-aglio-olio': photo('Spaghetti aglio olio peperoncino', 'Italian garlic oil spaghetti'),
  'it-pasta-pomodoro': photo('Pasta al pomodoro basil Italy', 'Italian tomato pasta dish'),
  'it-pasta-norma': photo('Pasta alla Norma Sicily', 'Pasta Norma aubergine ricotta salata'),
  'it-trofie-pesto': photo('Trofie al pesto Genovese', 'Ligurian trofie pesto'),
  'it-orecchiette-cime-rapa': photo('Orecchiette cime di rapa Puglia', 'Apulian orecchiette turnip greens'),
  'it-risotto-milanese': photo('Risotto alla Milanese saffron', 'Milanese risotto Italy'),
  'it-risotto-funghi': photo('Risotto ai funghi porcini Italy', 'Italian mushroom risotto'),
  'it-risi-bisi': photo('Risi e bisi Venetian dish', 'Veneto rice peas dish'),
  'it-ribollita': photo('Ribollita Toscana soup', 'Tuscan ribollita bread soup'),
  'it-pappa-pomodoro': photo('Pappa al pomodoro Toscana', 'Tuscan tomato bread soup'),
  'it-minestrone': photo('Italian minestrone soup', 'Minestrone all italiana vegetables'),
  'it-pasta-ceci': photo('Pasta e ceci Roman dish', 'Italian pasta chickpeas'),
  'it-pasta-fagioli': photo('Pasta e fagioli Italy', 'Italian pasta bean soup'),
  'it-pasta-patate': photo('Pasta e patate Napoletana', 'Neapolitan pasta potatoes'),
  'it-gnocchi-patate': photo('Gnocchi di patate Italian dish', 'Italian potato gnocchi sauce'),
  'it-lasagne-forno': photo('Lasagne al forno Bolognese', 'Italian baked lasagna dish'),
  'it-parmigiana-melanzane': photo('Parmigiana di melanzane Italy', 'Italian eggplant parmigiana'),
  'it-piadina-romagnola': photo('Piadina romagnola filled', 'Romagna piadina Italian food'),
  'it-panzanella': photo('Panzanella Toscana salad', 'Tuscan bread tomato salad'),
  'it-polenta-concia': photo('Polenta concia fontina Italy', 'Alpine Italian cheese polenta'),
}

const breakfastCount = italianBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes[0] === 'breakfast').length
const lunchCount = italianBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes[0] === 'lunch').length
const familyCounts = new Map<string, number>()
for (const recipe of italianBreakfastLunchRecipes) familyCounts.set(recipe.familyKey, (familyCounts.get(recipe.familyKey) ?? 0) + 1)
const uniqueFields = [
  italianBreakfastLunchRecipes.map((recipe) => recipe.id),
  italianBreakfastLunchRecipes.map((recipe) => recipe.slug),
  italianBreakfastLunchRecipes.map((recipe) => recipe.title),
  italianBreakfastLunchRecipes.map((recipe) => recipe.nativeTitle),
  italianBreakfastLunchRecipes.map((recipe) => recipe.romanizedTitle),
]

if (breakfastFamilies.length !== 20 || lunchFamilies.length !== 20
  || allFamilies.some((entry) => entry.variants.length !== 10)
  || new Set(allFamilies.map((entry) => entry.key)).size !== 40
  || italianBreakfastLunchRecipes.length !== 400 || breakfastCount !== 200 || lunchCount !== 200) {
  throw new Error('Le catalogue italien matin/midi doit contenir 40 familles de 10 variantes, réparties exactement 200/200.')
}

if (!italianBreakfastLunchRecipes.every((recipe, index) => recipe.id.startsWith(`it-${String(index + 1).padStart(3, '0')}-`))
  || uniqueFields.some((values) => new Set(values).size !== 400)) {
  throw new Error('Les recettes italiennes matin/midi doivent couvrir it-001 à it-400 sans identifiant, slug ni titre dupliqué.')
}

if (italianBreakfastLunchRecipes.some((recipe) => recipe.country !== 'IT'
  || !recipe.slug.startsWith('it-') || !recipe.familyKey.startsWith('it-')
  || recipe.description.length <= 80 || recipe.culturalNote.length <= 80
  || recipe.ingredients.length < 6
  || recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0)
  || recipe.steps.length < 5 || recipe.steps.some((step) => step.length <= 25)
  || recipe.totalTime !== recipe.prepTime + recipe.cookTime
  || recipe.calories <= 0 || recipe.protein <= 0 || recipe.dietary.length === 0
  || recipe.tip.length <= 25 || recipe.storage.length <= 25
  || (!recipe.ingredients.some(({ item }) => item.toLocaleLowerCase('fr') === recipe.mainIngredient.toLocaleLowerCase('fr'))
    && !(recipe.familyKey === 'it-pasticciotto' && recipe.mainIngredient === 'crème pâtissière'
      && ['lait entier pour la crème', 'jaunes d’œufs pour la crème', 'sucre pour la crème', 'fécule de maïs']
        .every((component) => recipe.ingredients.some(({ item }) => item === component)))))) {
  throw new Error('Une recette italienne matin/midi ne respecte pas les invariants éditoriaux, culinaires ou nutritionnels.')
}

const photoKeys = Object.keys(italianBreakfastLunchPhotoQueries)
if (familyCounts.size !== 40 || [...familyCounts.values()].some((count) => count !== 10)
  || photoKeys.length !== 40 || photoKeys.some((key) => !familyCounts.has(key))
  || [...familyCounts.keys()].some((key) => !italianBreakfastLunchPhotoQueries[key]?.length)
  || Object.values(italianBreakfastLunchPhotoQueries).flat().some((query) =>
    !query.includes('-logo') || !query.includes('-illustration') || !query.includes('-packaging'))) {
  throw new Error('Les 40 familles italiennes doivent avoir dix recettes et des requêtes photo explicites filtrées.')
}
