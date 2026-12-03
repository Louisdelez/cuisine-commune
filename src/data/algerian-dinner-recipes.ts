import type { Budget, Difficulty, Ingredient, Recipe, Season } from '../types'

type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
type IngredientInput = readonly [item: string, quantity: number, unit?: string, note?: string]
type VariantInput = readonly [
  key: string,
  label: string,
  nativeTitle: string,
  romanizedTitle: string,
  mainIngredient: string,
  quantity: number,
  unit: string,
  diet: DietLevel,
  allergens: readonly string[],
  calories: number,
  protein: number,
  extraIngredients?: readonly IngredientInput[],
]

interface DinnerVariant {
  key: string
  label: string
  nativeTitle: string
  romanizedTitle: string
  mainIngredient: string
  ingredient: Ingredient
  extraIngredients: Ingredient[]
  diet: DietLevel
  allergens: string[]
  calories: number
  protein: number
}

interface DinnerFamily {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  description: string
  culturalNote: string
  category: string
  region: string
  style: string
  role: Recipe['role']
  variants: readonly DinnerVariant[]
  baseIngredients: Ingredient[]
  technique: string
  prepTime: number
  cookTime: number
  difficulty: Difficulty
  budget: Budget
  servings: number
  baseCalories: number
  baseProtein: number
  diet: DietLevel
  allergens: string[]
  season: Season
  familyScore: number
  batchable: boolean
  bentoSafe: boolean
  leftoverFriendly: boolean
  tags: string[]
  tip: string
  storage: string
  emoji: string
  palette: [string, string]
}

type FamilyInput = Pick<DinnerFamily,
  | 'key'
  | 'title'
  | 'nativeTitle'
  | 'romanizedTitle'
  | 'description'
  | 'culturalNote'
  | 'category'
  | 'region'
  | 'style'
  | 'variants'
  | 'baseIngredients'
  | 'technique'
> & Partial<Omit<DinnerFamily,
  | 'key'
  | 'title'
  | 'nativeTitle'
  | 'romanizedTitle'
  | 'description'
  | 'culturalNote'
  | 'category'
  | 'region'
  | 'style'
  | 'variants'
  | 'baseIngredients'
  | 'technique'
>>

const ingredient = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
})

const ingredients = (...values: IngredientInput[]): Ingredient[] =>
  values.map(([item, quantity, unit, note]) => ingredient(item, quantity, unit, note))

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

const makeVariants = (values: readonly VariantInput[]): readonly DinnerVariant[] => values.map(([
  key, label, nativeTitle, romanizedTitle, mainIngredient, quantity, unit, diet, allergens, calories, protein,
  extraIngredients = [],
]) => ({
  key,
  label,
  nativeTitle,
  romanizedTitle,
  mainIngredient,
  ingredient: ingredient(mainIngredient, quantity, unit),
  extraIngredients: ingredients(...extraIngredients),
  diet,
  allergens: [...allergens],
  calories,
  protein,
}))

const family = (value: FamilyInput): DinnerFamily => ({
  role: 'Repas complet',
  prepTime: 25,
  cookTime: 35,
  difficulty: 'Facile',
  budget: 'Moyen',
  servings: 4,
  baseCalories: 320,
  baseProtein: 8,
  diet: 'vegan',
  allergens: [],
  season: 'Toute l’année',
  familyScore: 4.7,
  batchable: true,
  bentoSafe: false,
  leftoverFriendly: true,
  tags: [],
  tip: 'Préparez la dersa, les épices et les garnitures avant la cuisson afin de maîtriser précisément leur force et leur parfum.',
  storage: 'Conserver deux jours au réfrigérateur dans un récipient fermé et réchauffer doucement une seule fois.',
  emoji: '🍲',
  palette: ['#C44F32', '#3E7653'],
  ...value,
})

const couscousVariants = makeVariants([
  ['agneau-sept-legumes', 'à l’agneau et aux sept légumes', 'بلحم الضأن وسبع خضر', 'bilahm ad-dan wa sabaa khudar', 'épaule d’agneau', 720, 'g', 'omnivore', [], 310, 36, [
    ['courge', 480, 'g', 'pelée et coupée en gros morceaux'], ['chou vert', 320, 'g', 'coupé en quartiers'],
  ]],
  ['kabyle-poulet', 'kabyle au poulet et à l’huile d’olive', 'قبائلي بالدجاج وزيت الزيتون', 'qbayli bid-dajaj wa zit az-zaytun', 'poulet fermier', 900, 'g', 'omnivore', [], 250, 41],
  ['constantinois-boeuf', 'constantinois au bœuf et aux cardons', 'قسنطيني باللحم والخرشف', 'qsantini bil-lahm wal-khurshuf', 'paleron de bœuf', 760, 'g', 'omnivore', [], 285, 39, [
    ['cardons', 620, 'g', 'parés, effilés et coupés en tronçons'],
  ]],
  ['biskri-courge', 'biskri à l’agneau et à la courge', 'بسكري بالضأن والقرع', 'biskri bid-dan wal-qaraa', 'collier d’agneau', 760, 'g', 'omnivore', [], 325, 37, [
    ['courge', 520, 'g', 'pelée et coupée en gros morceaux'],
  ]],
  ['cherchell-poisson', 'de Cherchell au poisson', 'شرشالي بالسمك', 'sharshali bis-samak', 'dorade entière préparée', 2, 'pièces', 'pescetarian', ['Poisson'], 190, 35],
  ['osbane', 'à l’osbane de fête', 'بالعصبان', 'bil-usban', 'osbane algérien préparé', 720, 'g', 'omnivore', ['Gluten'], 360, 28],
  ['vegetal', 'aux légumes de saison', 'بالخضر الموسمية', 'bil-khudar al-mawsimiyya', 'courgettes, navets et courge', 1100, 'g', 'vegan', [], 125, 7],
  ['printemps-feves', 'printanier aux fèves et petits pois', 'بالفول والجلبانة', 'bil-ful wal-jilbana', 'fèves et petits pois frais', 800, 'g', 'vegan', [], 185, 13],
  ['gueddid', 'au gueddid des Hauts Plateaux', 'بالقديد', 'bil-qadid', 'viande séchée gueddid', 420, 'g', 'omnivore', [], 290, 34],
  ['tlemcen-poulet', 'de Tlemcen au poulet et aux raisins secs', 'تلمساني بالدجاج والزبيب', 'tilimsani bid-dajaj waz-zabib', 'cuisses de poulet', 800, 'g', 'omnivore', [], 265, 39, [
    ['raisins secs', 120, 'g', 'réhydratés puis égouttés'],
  ]],
])

const rechtaVariants = makeVariants([
  ['algéroise-poulet', 'algéroise au poulet et aux navets', 'عاصمية بالدجاج واللفت', 'aasimiyya bid-dajaj wal-lift', 'cuisses de poulet', 800, 'g', 'omnivore', [], 255, 39],
  ['agneau', 'à l’agneau en sauce blanche', 'بلحم الضأن والمرق الأبيض', 'bilahm ad-dan wal-marq al-abyad', 'épaule d’agneau', 720, 'g', 'omnivore', [], 320, 36],
  ['boulettes', 'aux boulettes parfumées', 'بكرات اللحم المعطرة', 'bikurat al-lahm al-muattara', 'bœuf haché', 600, 'g', 'omnivore', [], 290, 34],
  ['dinde', 'à la dinde et aux pois chiches', 'بالديك الرومي والحمص', 'bid-dik ar-rumi wal-hummus', 'haut de cuisse de dinde', 760, 'g', 'omnivore', [], 235, 40],
  ['gueddid', 'au gueddid et à la cannelle', 'بالقديد والقرفة', 'bil-qadid wal-qirfa', 'viande séchée gueddid', 400, 'g', 'omnivore', [], 285, 32],
  ['courgettes', 'aux courgettes et pois chiches', 'بالقرعة والحمص', 'bil-qaraa wal-hummus', 'courgettes', 760, 'g', 'vegan', ['Gluten'], 85, 5],
  ['navets', 'aux navets fondants', 'باللفت الطري', 'bil-lift at-tari', 'navets', 760, 'g', 'vegan', ['Gluten'], 70, 4],
  ['poulet-amandes', 'au poulet et aux amandes grillées', 'بالدجاج واللوز المحمص', 'bid-dajaj wal-lawz al-muhammas', 'blancs de poulet', 720, 'g', 'omnivore', ['Fruits à coque'], 250, 42],
  ['veau', 'au veau et au citron', 'بالعجل والليمون', 'bil-ijl wal-laymun', 'veau à mijoter', 720, 'g', 'omnivore', [], 275, 39, [
    ['citron', 1, 'pièce', 'jus et zeste finement râpé'],
  ]],
  ['pois-chiches', 'végétale aux pois chiches', 'نباتية بالحمص', 'nabatiyya bil-hummus', 'pois chiches cuits', 680, 'g', 'vegan', ['Gluten'], 230, 13],
])

const chakhchoukhaVariants = makeVariants([
  ['biskra-agneau', 'de Biskra à l’agneau', 'بسكرة بلحم الضأن', 'Biskra bilahm ad-dan', 'épaule d’agneau', 760, 'g', 'omnivore', [], 330, 37],
  ['batna-gueddid', 'de Batna au gueddid', 'باتنة بالقديد', 'Batna bil-qadid', 'viande séchée gueddid', 420, 'g', 'omnivore', [], 295, 34],
  ['constantine-dfer', 'dfer de Constantine', 'شخشوخة الظفر القسنطينية', 'shakhshukhat ad-dfar al-qsantiniyya', 'poulet fermier', 850, 'g', 'omnivore', [], 250, 41],
  ['msila-poulet', 'de M’Sila au poulet', 'المسيلة بالدجاج', 'al-Msila bid-dajaj', 'cuisses de poulet', 800, 'g', 'omnivore', [], 255, 39],
  ['bousaada-agneau', 'de Bou Saâda à l’agneau', 'بوسعادة بالضأن', 'Bu Saada bid-dan', 'collier d’agneau', 760, 'g', 'omnivore', [], 325, 36],
  ['pois-chiches', 'aux pois chiches et navets', 'بالحمص واللفت', 'bil-hummus wal-lift', 'pois chiches cuits', 700, 'g', 'vegan', ['Gluten'], 235, 13],
  ['feves', 'aux fèves des Aurès', 'بفول الأوراس', 'bi-ful al-Awras', 'fèves écossées', 720, 'g', 'vegan', ['Gluten'], 180, 12],
  ['boeuf', 'au bœuf et à la courge', 'بلحم البقر والقرع', 'bilahm al-baqar wal-qaraa', 'paleron de bœuf', 760, 'g', 'omnivore', [], 285, 39, [
    ['courge', 520, 'g', 'pelée et coupée en morceaux'],
  ]],
  ['dinde', 'à la dinde et aux courgettes', 'بالديك الرومي والقرعة', 'bid-dik ar-rumi wal-qaraa', 'dinde à mijoter', 760, 'g', 'omnivore', [], 235, 40, [
    ['courgettes', 520, 'g', 'coupées en tronçons'],
  ]],
  ['vegetale', 'rouge aux légumes', 'حمراء بالخضر', 'hamra bil-khudar', 'légumes de saison', 1100, 'g', 'vegan', ['Gluten'], 125, 7],
])

const tridaVariants = makeVariants([
  ['constantine-poulet', 'constantinoise au poulet', 'قسنطينية بالدجاج', 'qsantiniyya bid-dajaj', 'poulet fermier', 900, 'g', 'omnivore', [], 255, 41],
  ['agneau', 'à l’agneau et aux pois chiches', 'بالضأن والحمص', 'bid-dan wal-hummus', 'épaule d’agneau', 720, 'g', 'omnivore', [], 320, 36],
  ['boulettes', 'aux boulettes et aux œufs', 'بكرات اللحم والبيض', 'bikurat al-lahm wal-bayd', 'bœuf haché', 600, 'g', 'omnivore', ['Œuf'], 290, 34],
  ['dinde', 'à la dinde en sauce blanche', 'بالديك الرومي والمرق الأبيض', 'bid-dik ar-rumi wal-marq al-abyad', 'haut de cuisse de dinde', 760, 'g', 'omnivore', [], 235, 40],
  ['gueddid', 'au gueddid des Zibans', 'بقديد الزيبان', 'bi-qadid az-Ziban', 'viande séchée gueddid', 420, 'g', 'omnivore', [], 290, 34],
  ['poulet-amandes', 'au poulet et aux amandes', 'بالدجاج واللوز', 'bid-dajaj wal-lawz', 'blancs de poulet', 720, 'g', 'omnivore', ['Fruits à coque'], 245, 42],
  ['veau', 'au veau et à la cannelle', 'بالعجل والقرفة', 'bil-ijl wal-qirfa', 'veau à mijoter', 720, 'g', 'omnivore', [], 275, 39],
  ['navets', 'aux navets et pois chiches', 'باللفت والحمص', 'bil-lift wal-hummus', 'navets', 760, 'g', 'vegan', ['Gluten'], 70, 4],
  ['courgettes', 'aux courgettes et citron', 'بالقرعة والليمون', 'bil-qaraa wal-laymun', 'courgettes', 760, 'g', 'vegan', ['Gluten'], 85, 5, [
    ['citron', 1, 'pièce', 'jus et zeste finement râpé'],
  ]],
  ['pois-chiches', 'végétale aux pois chiches', 'نباتية بالحمص', 'nabatiyya bil-hummus', 'pois chiches cuits', 680, 'g', 'vegan', ['Gluten'], 230, 13],
])

const tlitliVariants = makeVariants([
  ['constantine-poulet', 'constantinois au poulet', 'قسنطيني بالدجاج', 'qsantini bid-dajaj', 'cuisses de poulet', 800, 'g', 'omnivore', [], 255, 39],
  ['agneau-rouge', 'à l’agneau en sauce rouge', 'بالضأن والمرق الأحمر', 'bid-dan wal-marq al-ahmar', 'épaule d’agneau', 720, 'g', 'omnivore', [], 320, 36],
  ['boulettes', 'aux boulettes et aux œufs', 'بكرات اللحم والبيض', 'bikurat al-lahm wal-bayd', 'bœuf haché', 600, 'g', 'omnivore', ['Œuf'], 290, 34],
  ['dinde-blanche', 'à la dinde en sauce blanche', 'بالديك الرومي والمرق الأبيض', 'bid-dik ar-rumi wal-marq al-abyad', 'haut de cuisse de dinde', 760, 'g', 'omnivore', [], 235, 40],
  ['gueddid', 'au gueddid et pois chiches', 'بالقديد والحمص', 'bil-qadid wal-hummus', 'viande séchée gueddid', 420, 'g', 'omnivore', [], 290, 34],
  ['poulet-tomate', 'au poulet et à la tomate', 'بالدجاج والطماطم', 'bid-dajaj wat-tamatim', 'poulet fermier', 850, 'g', 'omnivore', [], 250, 41],
  ['veau', 'au veau et aux carottes', 'بالعجل والجزر', 'bil-ijl wal-jazar', 'veau à mijoter', 720, 'g', 'omnivore', [], 275, 39, [
    ['carottes', 480, 'g', 'coupées en tronçons réguliers'],
  ]],
  ['lentilles', 'aux lentilles et légumes', 'بالعدس والخضر', 'bil-adas wal-khudar', 'lentilles vertes cuites', 650, 'g', 'vegan', ['Gluten'], 210, 15],
  ['pois-chiches', 'aux pois chiches et courgettes', 'بالحمص والقرعة', 'bil-hummus wal-qaraa', 'pois chiches cuits', 680, 'g', 'vegan', ['Gluten'], 230, 13, [
    ['courgettes', 480, 'g', 'coupées en tronçons'],
  ]],
  ['legumes', 'végétal aux légumes rôtis', 'نباتي بالخضر المشوية', 'nabati bil-khudar al-mashwiyya', 'légumes rôtis', 900, 'g', 'vegan', ['Gluten'], 150, 7],
])

const berkoukesVariants = makeVariants([
  ['agneau', 'à l’agneau et aux légumes', 'بالضأن والخضر', 'bid-dan wal-khudar', 'collier d’agneau', 760, 'g', 'omnivore', [], 325, 36],
  ['gueddid', 'au gueddid des Hauts Plateaux', 'بقديد الهضاب العليا', 'bi-qadid al-hidab al-ulya', 'viande séchée gueddid', 420, 'g', 'omnivore', [], 290, 34],
  ['poulet', 'au poulet fermier', 'بالدجاج البلدي', 'bid-dajaj al-baladi', 'poulet fermier', 850, 'g', 'omnivore', [], 250, 41],
  ['kabyle-legumes', 'kabyle aux légumes', 'قبائلي بالخضر', 'qbayli bil-khudar', 'légumes de saison', 1000, 'g', 'vegan', ['Gluten'], 125, 7],
  ['feves', 'aux fèves et à la menthe sèche', 'بالفول والنعناع اليابس', 'bil-ful wan-naanaa al-yabis', 'fèves écossées', 720, 'g', 'vegan', ['Gluten'], 180, 12, [
    ['menthe sèche', 8, 'g', 'émiettée'],
  ]],
  ['pois-chiches', 'aux pois chiches et courge', 'بالحمص والقرع', 'bil-hummus wal-qaraa', 'pois chiches cuits', 680, 'g', 'vegan', ['Gluten'], 230, 13, [
    ['courge', 520, 'g', 'pelée et coupée en morceaux'],
  ]],
  ['lentilles', 'aux lentilles et blettes', 'بالعدس والسلق', 'bil-adas was-salq', 'lentilles brunes cuites', 650, 'g', 'vegan', ['Gluten'], 210, 15, [
    ['blettes', 520, 'g', 'côtes et feuilles séparées puis émincées'],
  ]],
  ['boeuf', 'au bœuf et au paprika', 'بلحم البقر والفلفل الأحمر', 'bilahm al-baqar wal-filfil al-ahmar', 'paleron de bœuf', 760, 'g', 'omnivore', [], 285, 39],
  ['dinde', 'à la dinde et aux navets', 'بالديك الرومي واللفت', 'bid-dik ar-rumi wal-lift', 'dinde à mijoter', 760, 'g', 'omnivore', [], 235, 40, [
    ['navets', 480, 'g', 'pelés et coupés en quartiers'],
  ]],
  ['tomates-sechees', 'aux tomates séchées du Sud', 'بالطماطم المجففة', 'bit-tamatim al-mujaffafa', 'tomates séchées', 220, 'g', 'vegan', ['Gluten'], 80, 4],
])

const tikourbabineVariants = makeVariants([
  ['agneau', 'kabyles à l’agneau', 'قبائلية بلحم الضأن', 'qbayliyya bilahm ad-dan', 'épaule d’agneau', 720, 'g', 'omnivore', [], 320, 36],
  ['gueddid', 'au gueddid et aux herbes', 'بالقديد والأعشاب', 'bil-qadid wal-aashab', 'viande séchée gueddid', 400, 'g', 'omnivore', [], 285, 32],
  ['poulet', 'au poulet fermier', 'بالدجاج البلدي', 'bid-dajaj al-baladi', 'poulet fermier', 850, 'g', 'omnivore', [], 250, 41],
  ['boeuf', 'au bœuf et aux pois chiches', 'بلحم البقر والحمص', 'bilahm al-baqar wal-hummus', 'paleron de bœuf', 720, 'g', 'omnivore', [], 280, 38],
  ['menthe', 'végétales à la menthe', 'نباتية بالنعناع', 'nabatiyya bin-naanaa', 'menthe et coriandre fraîches', 180, 'g', 'vegan', ['Gluten'], 45, 3],
  ['blettes', 'aux blettes et pois chiches', 'بالسلق والحمص', 'bis-salq wal-hummus', 'blettes', 760, 'g', 'vegan', ['Gluten'], 95, 6],
  ['feves', 'aux fèves printanières', 'بالفول الربيعي', 'bil-ful ar-rabii', 'fèves écossées', 700, 'g', 'vegan', ['Gluten'], 180, 12],
  ['potiron', 'au potiron et au carvi', 'بالقرع والكروية', 'bil-qaraa wal-karwiya', 'potiron', 900, 'g', 'vegan', ['Gluten'], 110, 5, [
    ['carvi moulu', 8, 'g'],
  ]],
  ['tomate-pimentee', 'en bouillon rouge pimenté', 'بمرق أحمر حار', 'bi-marq ahmar harr', 'piments rouges doux et forts', 180, 'g', 'vegan', ['Gluten'], 55, 2],
  ['olives', 'aux olives et au citron', 'بالزيتون والليمون', 'biz-zaytun wal-laymun', 'olives vertes', 360, 'g', 'vegan', ['Gluten'], 145, 2, [
    ['citron', 1, 'pièce', 'jus et zeste finement râpé'],
  ]],
])

const chorbaFrikVariants = makeVariants([
  ['agneau', 'à l’agneau traditionnelle', 'تقليدية بلحم الضأن', 'taqlidiyya bilahm ad-dan', 'épaule d’agneau', 520, 'g', 'omnivore', [], 225, 28],
  ['poulet', 'au poulet et à la coriandre', 'بالدجاج والكزبرة', 'bid-dajaj wal-kuzbara', 'blancs de poulet', 560, 'g', 'omnivore', [], 185, 36],
  ['boeuf', 'au bœuf et au céleri', 'بلحم البقر والكرفس', 'bilahm al-baqar wal-karafs', 'paleron de bœuf', 560, 'g', 'omnivore', [], 220, 31],
  ['boulettes', 'aux boulettes de viande', 'بكرات اللحم', 'bikurat al-lahm', 'bœuf haché', 500, 'g', 'omnivore', [], 240, 29],
  ['gueddid', 'au gueddid', 'بالقديد', 'bil-qadid', 'viande séchée gueddid', 320, 'g', 'omnivore', [], 220, 26],
  ['pois-chiches', 'végétale aux pois chiches', 'نباتية بالحمص', 'nabatiyya bil-hummus', 'pois chiches cuits', 520, 'g', 'vegan', ['Gluten'], 175, 10],
  ['lentilles', 'aux lentilles brunes', 'بالعدس البني', 'bil-adas al-bunni', 'lentilles brunes cuites', 520, 'g', 'vegan', ['Gluten'], 165, 12],
  ['feves', 'aux fèves et à la menthe', 'بالفول والنعناع', 'bil-ful wan-naanaa', 'fèves écossées', 560, 'g', 'vegan', ['Gluten'], 150, 10, [
    ['menthe fraîche', 35, 'g', 'feuilles ciselées'],
  ]],
  ['tomate', 'rouge à la tomate fraîche', 'حمراء بالطماطم الطازجة', 'hamra bit-tamatim at-tazaja', 'tomates mûres', 900, 'g', 'vegan', ['Gluten'], 80, 4],
  ['tlemcen-cannelle', 'de Tlemcen à la cannelle', 'تلمسانية بالقرفة', 'tilimsaniyya bil-qirfa', 'veau à mijoter', 520, 'g', 'omnivore', [], 205, 29],
])

const hariraVariants = makeVariants([
  ['tlemcen-agneau', 'de Tlemcen à l’agneau', 'تلمسانية بلحم الضأن', 'tilimsaniyya bilahm ad-dan', 'épaule d’agneau', 520, 'g', 'omnivore', [], 225, 28],
  ['poulet', 'au poulet et au gingembre', 'بالدجاج والزنجبيل', 'bid-dajaj waz-zanjabil', 'blancs de poulet', 560, 'g', 'omnivore', [], 185, 36],
  ['boeuf', 'au bœuf et au céleri', 'بلحم البقر والكرفس', 'bilahm al-baqar wal-karafs', 'paleron de bœuf', 560, 'g', 'omnivore', [], 220, 31],
  ['boulettes', 'aux petites boulettes', 'بكويرات اللحم', 'bi-kuwayrat al-lahm', 'bœuf haché', 500, 'g', 'omnivore', [], 240, 29],
  ['pois-chiches-lentilles', 'aux pois chiches et lentilles', 'بالحمص والعدس', 'bil-hummus wal-adas', 'pois chiches et lentilles cuits', 720, 'g', 'vegan', ['Gluten'], 245, 17],
  ['feves', 'aux fèves sèches', 'بالفول اليابس', 'bil-ful al-yabis', 'fèves sèches cuites', 600, 'g', 'vegan', ['Gluten'], 190, 13],
  ['tomate', 'à la tomate et au carvi', 'بالطماطم والكروية', 'bit-tamatim wal-karwiya', 'tomates mûres', 900, 'g', 'vegan', ['Gluten'], 80, 4, [
    ['carvi moulu', 8, 'g'],
  ]],
  ['blettes', 'aux blettes et coriandre', 'بالسلق والكزبرة', 'bis-salq wal-kuzbara', 'blettes', 720, 'g', 'vegan', ['Gluten'], 90, 6],
  ['gueddid', 'au gueddid du Sud', 'بقديد الجنوب', 'bi-qadid al-janub', 'viande séchée gueddid', 320, 'g', 'omnivore', [], 220, 26],
  ['orge', 'à l’orge concassée', 'بالشعير المجروش', 'bish-shair al-majrush', 'orge concassée', 280, 'g', 'vegan', ['Gluten'], 230, 8],
])

const dolmaVariants = makeVariants([
  ['courgettes', 'algéroise aux courgettes', 'عاصمية بالقرعة', 'aasimiyya bil-qaraa', 'courgettes rondes', 8, 'pièces', 'omnivore', [], 120, 6],
  ['poivrons', 'aux poivrons farcis', 'بالفلفل المحشي', 'bil-filfil al-mahshi', 'poivrons', 8, 'pièces', 'omnivore', [], 105, 5],
  ['pommes-terre', 'aux pommes de terre farcies', 'بالبطاطا المحشية', 'bil-batata al-mahshiyya', 'pommes de terre', 8, 'pièces', 'omnivore', [], 190, 5],
  ['artichauts', 'aux fonds d’artichaut', 'بالقرنون المحشي', 'bil-qarnun al-mahshi', 'fonds d’artichaut', 8, 'pièces', 'omnivore', [], 90, 5],
  ['chou', 'aux feuilles de chou', 'بأوراق الملفوف', 'bi-awraq al-maluf', 'feuilles de chou blanchies', 16, 'pièces', 'omnivore', [], 75, 4],
  ['tomates', 'aux tomates farcies', 'بالطماطم المحشية', 'bit-tamatim al-mahshiyya', 'tomates fermes', 8, 'pièces', 'omnivore', [], 65, 3],
  ['oignons', 'aux oignons farcis', 'بالبصل المحشي', 'bil-basal al-mahshi', 'gros oignons', 8, 'pièces', 'omnivore', [], 100, 3],
  ['aubergines', 'aux aubergines farcies', 'بالباذنجان المحشي', 'bil-badhinjan al-mahshi', 'petites aubergines', 8, 'pièces', 'omnivore', [], 85, 3],
  ['fenouil', 'aux bulbes de fenouil', 'بالبسباس المحشي', 'bil-basbas al-mahshi', 'petits bulbes de fenouil', 8, 'pièces', 'omnivore', [], 80, 3],
  ['mixte', 'aux légumes farcis variés', 'بخضر محشية مشكلة', 'bi-khudar mahshiyya mushakkala', 'légumes à farcir variés', 1200, 'g', 'omnivore', [], 140, 6],
])

const mtewemVariants = makeVariants([
  ['blanc-amandes', 'blanc aux amandes', 'أبيض باللوز', 'abyad bil-lawz', 'bœuf haché', 650, 'g', 'omnivore', ['Fruits à coque'], 310, 36],
  ['rouge-pois-chiches', 'rouge aux pois chiches', 'أحمر بالحمص', 'ahmar bil-hummus', 'agneau haché', 650, 'g', 'omnivore', [], 335, 34],
  ['poulet', 'au poulet et aux boulettes', 'بالدجاج وكويرات اللحم', 'bid-dajaj wa kuwayrat al-lahm', 'poulet et boulettes de bœuf', 900, 'g', 'omnivore', [], 330, 45],
  ['agneau', 'aux morceaux d’agneau', 'بقطع لحم الضأن', 'bi-qitaa lahm ad-dan', 'épaule d’agneau', 760, 'g', 'omnivore', [], 320, 36],
  ['veau', 'au veau et au cumin', 'بالعجل والكمون', 'bil-ijl wal-kammun', 'veau haché', 650, 'g', 'omnivore', [], 285, 38],
  ['dinde', 'aux boulettes de dinde', 'بكويرات الديك الرومي', 'bi-kuwayrat ad-dik ar-rumi', 'dinde hachée', 650, 'g', 'omnivore', [], 230, 40],
  ['poulet-amandes', 'au poulet et amandes entières', 'بالدجاج واللوز الكامل', 'bid-dajaj wal-lawz al-kamil', 'cuisses de poulet', 800, 'g', 'omnivore', ['Fruits à coque'], 255, 39],
  ['boeuf-ail', 'au bœuf très aillé', 'بلحم البقر والثوم', 'bilahm al-baqar wath-thum', 'paleron de bœuf', 720, 'g', 'omnivore', [], 280, 38],
  ['kefta-persil', 'aux kefta et au persil', 'بالكفتة والمعدنوس', 'bil-kafta wal-maadnus', 'kefta de bœuf', 650, 'g', 'omnivore', [], 310, 36],
  ['boulettes-noix', 'aux boulettes et aux noix', 'بالكويرات والجوز', 'bil-kuwayrat wal-jawz', 'boulettes de veau', 650, 'g', 'omnivore', ['Fruits à coque'], 305, 38, [
    ['cerneaux de noix', 140, 'g', 'grossièrement concassés'],
  ]],
])

const sfiriaVariants = makeVariants([
  ['alger-poulet', 'algéroise au poulet', 'عاصمية بالدجاج', 'aasimiyya bid-dajaj', 'cuisses de poulet', 800, 'g', 'omnivore', ['Œuf', 'Lait', 'Gluten'], 255, 39],
  ['agneau', 'à l’agneau en sauce blanche', 'بالضأن والمرق الأبيض', 'bid-dan wal-marq al-abyad', 'épaule d’agneau', 720, 'g', 'omnivore', ['Œuf', 'Lait', 'Gluten'], 320, 36],
  ['boulettes', 'aux boulettes de bœuf', 'بكويرات لحم البقر', 'bi-kuwayrat lahm al-baqar', 'bœuf haché', 600, 'g', 'omnivore', ['Œuf', 'Lait', 'Gluten'], 290, 34],
  ['dinde', 'à la dinde et à la cannelle', 'بالديك الرومي والقرفة', 'bid-dik ar-rumi wal-qirfa', 'haut de cuisse de dinde', 760, 'g', 'omnivore', ['Œuf', 'Lait', 'Gluten'], 235, 40],
  ['amandes', 'aux amandes grillées', 'باللوز المحمص', 'bil-lawz al-muhammas', 'amandes mondées', 220, 'g', 'vegetarian', ['Œuf', 'Lait', 'Gluten', 'Fruits à coque'], 270, 8],
  ['pois-chiches', 'aux pois chiches', 'بالحمص', 'bil-hummus', 'pois chiches cuits', 620, 'g', 'vegetarian', ['Œuf', 'Lait', 'Gluten'], 210, 12],
  ['fromage', 'aux croquettes très fromagées', 'بكريات الجبن', 'bi-kurayyat al-jubn', 'fromage à pâte dure', 320, 'g', 'vegetarian', ['Œuf', 'Lait', 'Gluten'], 360, 22],
  ['veau', 'au veau et au citron', 'بالعجل والليمون', 'bil-ijl wal-laymun', 'veau à mijoter', 720, 'g', 'omnivore', ['Œuf', 'Lait', 'Gluten'], 275, 39],
  ['poulet-amandes', 'au poulet et aux amandes', 'بالدجاج واللوز', 'bid-dajaj wal-lawz', 'blancs de poulet', 720, 'g', 'omnivore', ['Œuf', 'Lait', 'Gluten', 'Fruits à coque'], 245, 42],
  ['croquettes-persil', 'aux croquettes de persil', 'بكريات المعدنوس', 'bi-kurayyat al-maadnus', 'persil plat', 160, 'g', 'vegetarian', ['Œuf', 'Lait', 'Gluten'], 55, 4],
])

const tajineZitouneVariants = makeVariants([
  ['poulet-carotte', 'au poulet et aux carottes', 'بالدجاج والجزر', 'bid-dajaj wal-jazar', 'cuisses de poulet', 800, 'g', 'omnivore', [], 255, 39],
  ['boulettes', 'aux boulettes de bœuf', 'بكويرات لحم البقر', 'bi-kuwayrat lahm al-baqar', 'bœuf haché', 600, 'g', 'omnivore', [], 290, 34],
  ['agneau', 'à l’agneau et au citron', 'بالضأن والليمون', 'bid-dan wal-laymun', 'épaule d’agneau', 720, 'g', 'omnivore', [], 320, 36],
  ['veau', 'au veau et aux champignons', 'بالعجل والفطر', 'bil-ijl wal-futr', 'veau à mijoter', 720, 'g', 'omnivore', [], 275, 39, [
    ['champignons de Paris', 420, 'g', 'nettoyés et coupés en quartiers'],
  ]],
  ['dinde', 'à la dinde et au citron confit', 'بالديك الرومي والليمون المصير', 'bid-dik ar-rumi wal-laymun al-msayyar', 'haut de cuisse de dinde', 760, 'g', 'omnivore', [], 235, 40, [
    ['citrons confits', 2, 'pièces', 'pulpe retirée, écorce rincée et émincée'],
  ]],
  ['poulet-rouge', 'au poulet en sauce rouge', 'بالدجاج والمرق الأحمر', 'bid-dajaj wal-marq al-ahmar', 'poulet fermier', 850, 'g', 'omnivore', [], 250, 41],
  ['kefta', 'aux kefta et aux pommes de terre', 'بالكفتة والبطاطا', 'bil-kafta wal-batata', 'kefta de bœuf', 620, 'g', 'omnivore', [], 300, 35, [
    ['pommes de terre', 620, 'g', 'pelées et coupées en quartiers'],
  ]],
  ['champignons', 'végétal aux champignons', 'نباتي بالفطر', 'nabati bil-futr', 'champignons de Paris', 700, 'g', 'vegan', [], 95, 9],
  ['artichauts', 'aux fonds d’artichaut', 'بالقرنون', 'bil-qarnun', 'fonds d’artichaut', 800, 'g', 'vegan', [], 100, 6],
  ['poisson', 'côtier au poisson blanc', 'ساحلي بالسمك الأبيض', 'sahili bis-samak al-abyad', 'filets de merlu', 720, 'g', 'pescetarian', ['Poisson'], 160, 34],
])

const lhamLahlouVariants = makeVariants([
  ['pruneaux-amandes', 'aux pruneaux et aux amandes', 'بالبرقوق واللوز', 'bil-barquq wal-lawz', 'épaule d’agneau', 720, 'g', 'omnivore', ['Fruits à coque'], 320, 36],
  ['abricots', 'aux abricots secs', 'بالمشمش المجفف', 'bil-mishmish al-mujaffaf', 'collier d’agneau', 720, 'g', 'omnivore', [], 325, 36],
  ['raisins', 'aux raisins secs et cannelle', 'بالزبيب والقرفة', 'biz-zabib wal-qirfa', 'épaule d’agneau', 720, 'g', 'omnivore', [], 320, 36],
  ['coings', 'aux coings fondants', 'بالسفرجل', 'bis-safarjal', 'veau à mijoter', 720, 'g', 'omnivore', [], 275, 39, [
    ['coings', 650, 'g', 'pelés, épépinés et coupés en quartiers'],
  ]],
  ['poires', 'aux poires et à la fleur d’oranger', 'بالإجاص وماء الزهر', 'bil-ijjas wa ma az-zahr', 'épaule d’agneau', 720, 'g', 'omnivore', [], 320, 36, [
    ['poires fermes', 4, 'pièces', 'pelées et coupées en quartiers'],
  ]],
  ['pommes', 'aux pommes et aux amandes', 'بالتفاح واللوز', 'bit-tuffah wal-lawz', 'veau à mijoter', 720, 'g', 'omnivore', ['Fruits à coque'], 275, 39, [
    ['pommes fermes', 4, 'pièces', 'pelées et coupées en quartiers'],
  ]],
  ['dattes', 'aux dattes du Sud', 'بتمر الجنوب', 'bi-tamr al-janub', 'collier d’agneau', 720, 'g', 'omnivore', [], 325, 36, [
    ['dattes', 260, 'g', 'dénoyautées'],
  ]],
  ['figues', 'aux figues sèches', 'بالتين المجفف', 'bit-tin al-mujaffaf', 'épaule d’agneau', 720, 'g', 'omnivore', [], 320, 36, [
    ['figues sèches', 280, 'g', 'réhydratées puis égouttées'],
  ]],
  ['fruits-secs', 'aux fruits secs variés', 'بالفواكه المجففة المشكلة', 'bil-fawakih al-mujaffafa al-mushakkala', 'veau à mijoter', 720, 'g', 'omnivore', ['Fruits à coque'], 275, 39],
  ['poulet-pruneaux', 'au poulet et aux pruneaux', 'بالدجاج والبرقوق', 'bid-dajaj wal-barquq', 'cuisses de poulet', 800, 'g', 'omnivore', ['Fruits à coque'], 255, 39],
])

const chtithaVariants = makeVariants([
  ['djedj', 'djedj au poulet', 'شطيطحة دجاج', 'shtitha djaj', 'cuisses de poulet', 800, 'g', 'omnivore', [], 255, 39],
  ['lham', 'lham au bœuf', 'شطيطحة لحم', 'shtitha lahm', 'paleron de bœuf', 720, 'g', 'omnivore', [], 280, 38],
  ['batata', 'batata aux pommes de terre', 'شطيطحة بطاطا', 'shtitha batata', 'pommes de terre', 1000, 'g', 'vegan', [], 190, 5],
  ['sardine', 'aux sardines', 'شطيطحة سردين', 'shtitha sardine', 'sardines vidées', 900, 'g', 'pescetarian', ['Poisson'], 200, 35],
  ['crevettes', 'aux crevettes', 'شطيطحة قمرون', 'shtitha qamrun', 'crevettes décortiquées', 720, 'g', 'pescetarian', ['Crustacés'], 145, 30],
  ['calamar', 'au calamar', 'شطيطحة حبار', 'shtitha hbar', 'calamar nettoyé', 800, 'g', 'pescetarian', ['Mollusques'], 150, 29],
  ['kebda', 'au foie', 'شطيطحة كبدة', 'shtitha kebda', 'foie d’agneau', 700, 'g', 'omnivore', [], 220, 36],
  ['loubia', 'aux haricots blancs', 'شطيطحة لوبيا', 'shtitha loubia', 'haricots blancs cuits', 750, 'g', 'vegan', [], 245, 17],
  ['chou-fleur', 'au chou-fleur', 'شطيطحة شفلور', 'shtitha shuflur', 'chou-fleur', 1000, 'g', 'vegan', [], 100, 8],
  ['oeufs', 'aux œufs et pois chiches', 'شطيطحة بيض', 'shtitha bayd', 'œufs', 8, 'pièces', 'vegetarian', ['Œuf'], 150, 13],
])

const doubaraVariants = makeVariants([
  ['pois-chiches', 'de Biskra aux pois chiches', 'بسكرة بالحمص', 'Biskra bil-hummus', 'pois chiches cuits', 900, 'g', 'vegan', [], 300, 18],
  ['feves', 'aux fèves sèches', 'بالفول اليابس', 'bil-ful al-yabis', 'fèves sèches cuites', 900, 'g', 'vegan', [], 285, 19],
  ['mixte', 'mixte pois chiches et fèves', 'مخلوطة بالحمص والفول', 'makhluta bil-hummus wal-ful', 'pois chiches et fèves cuits', 900, 'g', 'vegan', [], 295, 19],
  ['batna', 'de Batna au carvi', 'باتنية بالكروية', 'batniyya bil-karwiya', 'pois chiches cuits', 900, 'g', 'vegan', [], 300, 18, [
    ['carvi moulu', 8, 'g'],
  ]],
  ['harissa', 'très relevée à la harissa', 'حارة بالهريسة', 'harra bil-harisa', 'harissa algérienne', 90, 'g', 'vegan', [], 75, 2],
  ['citron', 'au citron et à la coriandre', 'بالليمون والكزبرة', 'bil-laymun wal-kuzbara', 'citrons frais', 3, 'pièces', 'vegan', [], 30, 1],
  ['tomate', 'à la tomate fraîche', 'بالطماطم الطازجة', 'bit-tamatim at-tazaja', 'tomates mûres', 900, 'g', 'vegan', [], 80, 4],
  ['piment', 'aux piments grillés', 'بالفلفل المشوي', 'bil-filfil al-mashwi', 'piments rouges grillés', 420, 'g', 'vegan', [], 70, 3],
  ['ail-cumin', 'à l’ail et au cumin', 'بالثوم والكمون', 'bith-thum wal-kammun', 'ail frais', 80, 'g', 'vegan', [], 60, 3],
  ['huile-olive', 'à l’huile d’olive des Aurès', 'بزيت زيتون الأوراس', 'bi-zit zaytun al-Awras', 'huile d’olive vierge', 100, 'ml', 'vegan', [], 220, 0],
])

const loubiaVariants = makeVariants([
  ['agneau', 'à l’agneau', 'بلحم الضأن', 'bilahm ad-dan', 'collier d’agneau', 650, 'g', 'omnivore', [], 280, 32],
  ['boeuf', 'au bœuf', 'بلحم البقر', 'bilahm al-baqar', 'paleron de bœuf', 650, 'g', 'omnivore', [], 245, 34],
  ['gueddid', 'au gueddid', 'بالقديد', 'bil-qadid', 'viande séchée gueddid', 360, 'g', 'omnivore', [], 250, 29],
  ['pied-veau', 'au pied de veau', 'بكراع العجل', 'bi-kraa al-ijl', 'pied de veau préparé', 900, 'g', 'omnivore', [], 210, 30],
  ['tripes', 'aux tripes', 'بالدوارة', 'bid-dawwara', 'tripes nettoyées', 700, 'g', 'omnivore', [], 190, 28],
  ['boulettes', 'aux boulettes', 'بكويرات اللحم', 'bi-kuwayrat al-lahm', 'bœuf haché', 560, 'g', 'omnivore', [], 270, 32],
  ['tomate', 'végétale à la tomate', 'نباتية بالطماطم', 'nabatiyya bit-tamatim', 'tomates mûres', 900, 'g', 'vegan', [], 80, 4],
  ['carottes', 'aux carottes et céleri', 'بالجزر والكرفس', 'bil-jazar wal-karafs', 'carottes et céleri', 760, 'g', 'vegan', [], 105, 5],
  ['blettes', 'aux blettes', 'بالسلق', 'bis-salq', 'blettes', 720, 'g', 'vegan', [], 90, 6],
  ['pimentee', 'rouge et pimentée', 'حمراء وحارة', 'hamra wa harra', 'piments rouges', 180, 'g', 'vegan', [], 55, 2],
])

const karantikaVariants = makeVariants([
  ['oran', 'oranaise classique', 'وهرانية أصلية', 'wahraniyya asliya', 'farine de pois chiches', 420, 'g', 'vegetarian', ['Œuf'], 460, 22],
  ['harissa', 'à la harissa', 'بالهريسة', 'bil-harisa', 'harissa algérienne', 80, 'g', 'vegetarian', ['Œuf'], 65, 2],
  ['cumin', 'au cumin généreux', 'بالكمون', 'bil-kammun', 'cumin moulu', 24, 'g', 'vegetarian', ['Œuf'], 30, 1],
  ['fromage', 'au fromage', 'بالجبن', 'bil-jubn', 'fromage râpé', 260, 'g', 'vegetarian', ['Œuf', 'Lait'], 330, 20],
  ['olives', 'aux olives vertes', 'بالزيتون الأخضر', 'biz-zaytun al-akhdar', 'olives vertes', 260, 'g', 'vegetarian', ['Œuf'], 115, 2],
  ['poivrons', 'aux poivrons grillés', 'بالفلفل المشوي', 'bil-filfil al-mashwi', 'poivrons grillés', 420, 'g', 'vegetarian', ['Œuf'], 70, 3],
  ['oignons', 'aux oignons fondants', 'بالبصل المعسل', 'bil-basal al-muassal', 'oignons', 480, 'g', 'vegetarian', ['Œuf'], 130, 4],
  ['tomate', 'à la tomate fraîche', 'بالطماطم الطازجة', 'bit-tamatim at-tazaja', 'tomates mûres', 480, 'g', 'vegetarian', ['Œuf'], 45, 2],
  ['thon', 'au thon', 'بالتونة', 'bit-tuna', 'thon au naturel égoutté', 320, 'g', 'pescetarian', ['Œuf', 'Poisson'], 150, 32],
  ['persil', 'au persil et citron', 'بالمعدنوس والليمون', 'bil-maadnus wal-laymun', 'persil plat', 140, 'g', 'vegetarian', ['Œuf'], 50, 4, [
    ['citron', 1, 'pièce', 'jus et zeste finement râpé'],
  ]],
])

const mahjoubaVariants = makeVariants([
  ['tomate-oignon', 'à la tomate et aux oignons', 'بالطماطم والبصل', 'bit-tamatim wal-basal', 'tomates et oignons', 900, 'g', 'vegan', ['Gluten'], 150, 5],
  ['piment', 'aux piments verts', 'بالفلفل الأخضر', 'bil-filfil al-akhdar', 'piments verts', 320, 'g', 'vegan', ['Gluten'], 65, 3],
  ['poivrons', 'aux poivrons grillés', 'بالفلفل المشوي', 'bil-filfil al-mashwi', 'poivrons grillés', 500, 'g', 'vegan', ['Gluten'], 85, 4],
  ['olives', 'aux olives noires', 'بالزيتون الأسود', 'biz-zaytun al-aswad', 'olives noires', 260, 'g', 'vegan', ['Gluten'], 120, 2],
  ['fromage', 'au fromage', 'بالجبن', 'bil-jubn', 'fromage râpé', 300, 'g', 'vegetarian', ['Gluten', 'Lait'], 380, 23],
  ['thon', 'au thon et à la tomate', 'بالتونة والطماطم', 'bit-tuna wat-tamatim', 'thon au naturel égoutté', 320, 'g', 'pescetarian', ['Gluten', 'Poisson'], 150, 32],
  ['kefta', 'à la kefta', 'بالكفتة', 'bil-kafta', 'kefta de bœuf', 480, 'g', 'omnivore', ['Gluten'], 255, 28],
  ['poulet', 'au poulet épicé', 'بالدجاج المتبل', 'bid-dajaj al-mutabbal', 'poulet émincé', 480, 'g', 'omnivore', ['Gluten'], 180, 31],
  ['pommes-terre', 'aux pommes de terre et cumin', 'بالبطاطا والكمون', 'bil-batata wal-kammun', 'pommes de terre', 700, 'g', 'vegan', ['Gluten'], 135, 4, [
    ['cumin moulu', 8, 'g'],
  ]],
  ['epinards', 'aux épinards et coriandre', 'بالسبانخ والكزبرة', 'bis-sabanikh wal-kuzbara', 'épinards', 600, 'g', 'vegan', ['Gluten'], 70, 6, [
    ['coriandre fraîche', 80, 'g', 'feuilles et tiges tendres ciselées'],
  ]],
])

const houtDersaVariants = makeVariants([
  ['sardines', 'aux sardines d’Alger', 'بسردين الجزائر', 'bi-sardin al-Jazair', 'sardines vidées', 1000, 'g', 'pescetarian', ['Poisson'], 220, 39],
  ['merlu', 'au merlu', 'بسمك النازلي', 'bis-samak an-nazli', 'filets de merlu', 800, 'g', 'pescetarian', ['Poisson'], 160, 38],
  ['dorade', 'à la dorade', 'بالوراطة', 'bil-warata', 'dorade entière préparée', 2, 'pièces', 'pescetarian', ['Poisson'], 190, 35],
  ['rougets', 'aux rougets', 'بسلطان إبراهيم', 'bi-sultan Ibrahim', 'rougets préparés', 8, 'pièces', 'pescetarian', ['Poisson'], 185, 34],
  ['maquereau', 'au maquereau', 'بالماكرو', 'bil-makru', 'maquereaux préparés', 4, 'pièces', 'pescetarian', ['Poisson'], 250, 36],
  ['thon', 'au thon frais', 'بالتونة الطازجة', 'bit-tuna at-tazaja', 'tranches de thon frais', 800, 'g', 'pescetarian', ['Poisson'], 230, 42],
  ['crevettes', 'aux crevettes', 'بالقمرون', 'bil-qamrun', 'crevettes décortiquées', 720, 'g', 'pescetarian', ['Crustacés'], 145, 30],
  ['calamar', 'au calamar', 'بالحبار', 'bil-hbar', 'calamar nettoyé', 800, 'g', 'pescetarian', ['Mollusques'], 150, 29],
  ['anchois', 'aux anchois frais', 'بالأنشوبة الطازجة', 'bil-anshuba at-tazaja', 'anchois frais nettoyés', 900, 'g', 'pescetarian', ['Poisson'], 190, 34],
  ['mulet', 'au mulet de Méditerranée', 'بالبوري المتوسطي', 'bil-buri al-mutawassiti', 'mulet entier préparé', 2, 'pièces', 'pescetarian', ['Poisson'], 200, 36],
])

const dinnerFamilies: DinnerFamily[] = [
  family({
    key: 'couscous',
    title: 'Couscous algérien roulé à la main',
    nativeTitle: 'الكسكس الجزائري المفتول',
    romanizedTitle: 'al-kuskus al-jazairi al-maftul',
    description: 'La semoule roulée est cuite plusieurs fois à la vapeur puis aérée avant de recevoir une marqa parfumée, ses légumes et sa garniture régionale.',
    culturalNote: 'Le couscous accompagne repas du vendredi, fêtes et hospitalité; son roulage, sa cuisson et son partage transmettent un savoir-faire familial reconnu par l’UNESCO.',
    category: 'Couscous et semoules vapeur',
    region: 'Toute l’Algérie',
    style: 'Cuisine familiale et cérémonielle',
    variants: couscousVariants,
    baseIngredients: ingredients(
      ['semoule de couscous moyenne', 600, 'g'], ['pois chiches cuits', 360, 'g'], ['oignons', 320, 'g'],
      ['carottes', 420, 'g'], ['navets', 360, 'g'], ['courgettes', 480, 'g'], ['tomates', 420, 'g'],
      ['huile d’olive', 55, 'ml'], ['ras el-hanout algérien', 16, 'g'], ['bouillon de légumes', 1800, 'ml'],
    ),
    technique: 'Humecter, rouler et aérer la semoule, la cuire à la vapeur à trois reprises puis la servir légère sous la marqa et les légumes.',
    prepTime: 40,
    cookTime: 75,
    difficulty: 'Intermédiaire',
    baseCalories: 470,
    baseProtein: 15,
    allergens: ['Gluten'],
    familyScore: 4.9,
    tags: ['couscous', 'semoule', 'marqa', 'repas du vendredi'],
    tip: 'Séparez chaque grain entre les passages vapeur avec un peu d’eau puis d’huile; la semoule doit gonfler sans former de paquets.',
    storage: 'Conserver semoule et marqa séparément trois jours au frais; réchauffer la semoule à la vapeur et la sauce à frémissement.',
    emoji: '🍲',
    palette: ['#C67632', '#3F7B54'],
  }),
  family({
    key: 'rechta',
    title: 'Rechta algéroise en sauce blanche',
    nativeTitle: 'الرشتة الجزائرية بالمرق الأبيض',
    romanizedTitle: 'ar-rashta al-jazairiyya bil-marq al-abyad',
    description: 'De fines nouilles artisanales de semoule cuisent à la vapeur puis sont nappées d’une sauce blanche aux pois chiches, navets, cannelle et garniture.',
    culturalNote: 'Plat emblématique d’Alger, la rechta est préparée pour les fêtes religieuses et familiales; les rubans sont encore souvent façonnés et découpés à la maison.',
    category: 'Pâtes vapeur traditionnelles',
    region: 'Alger et centre de l’Algérie',
    style: 'Cuisine citadine algéroise',
    variants: rechtaVariants,
    baseIngredients: ingredients(
      ['nouilles rechta fraîches', 700, 'g'], ['pois chiches cuits', 360, 'g'], ['oignons', 320, 'g'],
      ['navets', 620, 'g'], ['cannelle moulue', 5, 'g'], ['bâtons de cannelle', 2, 'pièces'],
      ['huile neutre', 45, 'ml'], ['poivre blanc', 6, 'g'], ['bouillon de légumes', 1600, 'ml'],
    ),
    technique: 'Huiler et cuire les rubans à la vapeur sans les coller, puis les finir avec quelques louches de sauce blanche juste avant le dressage.',
    prepTime: 35,
    cookTime: 55,
    difficulty: 'Intermédiaire',
    baseCalories: 490,
    baseProtein: 16,
    allergens: ['Gluten'],
    tags: ['rechta', 'Alger', 'nouilles vapeur', 'sauce blanche'],
    tip: 'Démêlez la rechta après chaque passage vapeur et ne la noyez pas : elle doit absorber un peu de sauce tout en restant distincte.',
    emoji: '🍜',
    palette: ['#D3B46A', '#75864E'],
  }),
  family({
    key: 'chakhchoukha',
    title: 'Chakhchoukha aux feuilles de rougag',
    nativeTitle: 'الشخشوخة برقاق السميد',
    romanizedTitle: 'ash-shakhshukha bi-ruqaq as-samid',
    description: 'Des feuilles fines de semoule déchirées absorbent une sauce rouge épicée aux pois chiches, légumes et garniture, tout en gardant une mâche souple.',
    culturalNote: 'Associée aux Aurès, aux Zibans, à M’Sila et Constantine, la chakhchoukha est un plat de fête dont la forme du pain et la sauce varient selon le terroir.',
    category: 'Galettes émiettées en sauce',
    region: 'Biskra, Batna, M’Sila et Constantine',
    style: 'Cuisine chaouie et des Hauts Plateaux',
    variants: chakhchoukhaVariants,
    baseIngredients: ingredients(
      ['feuilles de rougag', 700, 'g'], ['pois chiches cuits', 360, 'g'], ['oignons', 340, 'g'],
      ['tomates concassées', 650, 'g'], ['carottes', 360, 'g'], ['navets', 340, 'g'],
      ['paprika', 12, 'g'], ['ras el-hanout', 14, 'g'], ['bouillon de légumes', 1700, 'ml'],
    ),
    technique: 'Déchirer le rougag en bouchées, préparer une marqa bien réduite puis mouiller progressivement les feuilles pour les attendrir sans les dissoudre.',
    prepTime: 38,
    cookTime: 65,
    difficulty: 'Intermédiaire',
    baseCalories: 500,
    baseProtein: 15,
    allergens: ['Gluten'],
    familyScore: 4.9,
    tags: ['chakhchoukha', 'rougag', 'Aurès', 'Biskra'],
    tip: 'Ajoutez la sauce en plusieurs fois au rougag chaud; un seul versement trop abondant transformerait les feuilles en pâte.',
    emoji: '🥘',
    palette: ['#B7472F', '#B77B34'],
  }),
  family({
    key: 'trida',
    title: 'Trida constantinoise aux carrés de pâte',
    nativeTitle: 'التريدة القسنطينية',
    romanizedTitle: 'at-trida al-qsantiniyya',
    description: 'De petits carrés de pâte de semoule cuits à la vapeur sont servis avec pois chiches, œufs et une sauce parfumée à la cannelle.',
    culturalNote: 'La trida appartient au riche répertoire de pâtes domestiques de Constantine; son patient découpage en petits carrés accompagne volontiers fêtes et réunions.',
    category: 'Pâtes carrées vapeur',
    region: 'Constantine et Est algérien',
    style: 'Cuisine citadine constantinoise',
    variants: tridaVariants,
    baseIngredients: ingredients(
      ['carrés de pâte trida', 700, 'g'], ['pois chiches cuits', 360, 'g'], ['oignons', 320, 'g'],
      ['œufs durs', 4, 'pièces'], ['cannelle', 6, 'g'], ['poivre blanc', 6, 'g'],
      ['huile neutre', 45, 'ml'], ['bouillon de légumes', 1600, 'ml'], ['persil plat', 80, 'g'],
    ),
    technique: 'Cuire les carrés à la vapeur en les aérant entre les passages, les imbiber sobrement de sauce puis dresser avec pois chiches et œufs.',
    prepTime: 40,
    cookTime: 55,
    difficulty: 'Intermédiaire',
    baseCalories: 500,
    baseProtein: 19,
    diet: 'vegetarian',
    allergens: ['Gluten', 'Œuf'],
    tags: ['trida', 'Constantine', 'pâtes maison', 'sauce blanche'],
    tip: 'Étalez les carrés entre les cuissons vapeur afin qu’ils refroidissent légèrement et ne s’agglutinent pas.',
    emoji: '🍝',
    palette: ['#C9A85C', '#6D7F52'],
  }),
  family({
    key: 'tlitli',
    title: 'Tlitli constantinois aux grains de pâte',
    nativeTitle: 'التليتلي القسنطيني',
    romanizedTitle: 'at-tlitli al-qsantini',
    description: 'Les petits grains de pâte artisanale sont cuits à la vapeur puis absorbent une sauce rouge ou blanche aux pois chiches et à la garniture choisie.',
    culturalNote: 'Spécialité de l’Est et particulièrement de Constantine, le tlitli témoigne du savoir-faire algérien des pâtes roulées, séchées puis préparées à la vapeur.',
    category: 'Petites pâtes traditionnelles',
    region: 'Constantine et Est algérien',
    style: 'Cuisine familiale constantinoise',
    variants: tlitliVariants,
    baseIngredients: ingredients(
      ['pâtes tlitli', 680, 'g'], ['pois chiches cuits', 340, 'g'], ['oignons', 320, 'g'],
      ['tomates concassées', 520, 'g'], ['œufs durs', 4, 'pièces'], ['cannelle', 5, 'g'],
      ['paprika', 10, 'g'], ['huile neutre', 45, 'ml'], ['bouillon de légumes', 1500, 'ml'],
    ),
    technique: 'Huiler les grains, les cuire à la vapeur puis terminer leur cuisson dans une quantité mesurée de sauce jusqu’à absorption sans dessèchement.',
    prepTime: 32,
    cookTime: 52,
    baseCalories: 510,
    baseProtein: 18,
    diet: 'vegetarian',
    allergens: ['Gluten', 'Œuf'],
    tags: ['tlitli', 'Constantine', 'pâtes roulées', 'pois chiches'],
    tip: 'Remuez avec une fourchette et non une cuillère lourde pour garder les petits grains séparés pendant l’absorption finale.',
    emoji: '🍝',
    palette: ['#B75B35', '#C49B46'],
  }),
  family({
    key: 'berkoukes',
    title: 'Berkoukes aux gros grains de semoule',
    nativeTitle: 'البركوكس الجزائري',
    romanizedTitle: 'al-berkukes al-jazairi',
    description: 'De gros grains de semoule roulés mijotent dans un bouillon rouge aux légumineuses, légumes et herbes jusqu’à devenir tendres et nourrissants.',
    culturalNote: 'Aussi appelé aïch dans certaines régions, le berkoukes est particulièrement apprécié pendant le froid; ses gros grains sont traditionnellement roulés à la main.',
    category: 'Gros grains de semoule en bouillon',
    region: 'Hauts Plateaux, Kabylie et Ouest algérien',
    style: 'Cuisine rurale et hivernale',
    variants: berkoukesVariants,
    baseIngredients: ingredients(
      ['grains de berkoukes', 560, 'g'], ['oignons', 320, 'g'], ['tomates concassées', 650, 'g'],
      ['carottes', 360, 'g'], ['courgettes', 420, 'g'], ['céleri', 160, 'g'],
      ['pois chiches cuits', 320, 'g'], ['paprika', 12, 'g'], ['bouillon de légumes', 1900, 'ml'],
    ),
    technique: 'Faire revenir la base aromatique, mijoter légumes et légumineuses puis verser les grains en pluie et remuer jusqu’à cuisson souple.',
    prepTime: 25,
    cookTime: 48,
    baseCalories: 470,
    baseProtein: 16,
    allergens: ['Gluten', 'Céleri'],
    season: 'Hiver',
    tags: ['berkoukes', 'aïch', 'semoule roulée', 'plat d’hiver'],
    tip: 'Ajoutez un peu de bouillon chaud si le berkoukes épaissit avant que les grains soient tendres; il doit rester onctueux.',
    emoji: '🥣',
    palette: ['#A84A32', '#6C7B42'],
  }),
  family({
    key: 'tikourbabine',
    title: 'Tikourbabine, boulettes de semoule kabyles',
    nativeTitle: 'تيكوربابين القبائلية',
    romanizedTitle: 'tikourbabine al-qbayliyya',
    description: 'Des boulettes de semoule pétries aux herbes cuisent directement dans une sauce rouge aux légumes et légumineuses dont elles captent les parfums.',
    culturalNote: 'Le tikourbabine est un marqueur culinaire kabyle; les boulettes de semoule aux herbes transforment une marmite de légumes en repas collectif substantiel.',
    category: 'Boulettes de semoule en sauce',
    region: 'Kabylie',
    style: 'Cuisine amazighe kabyle',
    variants: tikourbabineVariants,
    baseIngredients: ingredients(
      ['semoule fine', 620, 'g'], ['menthe fraîche', 80, 'g'], ['coriandre', 100, 'g'],
      ['oignons', 320, 'g'], ['tomates concassées', 650, 'g'], ['pois chiches cuits', 320, 'g'],
      ['carottes', 360, 'g'], ['paprika', 12, 'g'], ['bouillon de légumes', 1800, 'ml'],
    ),
    technique: 'Pétrir les boulettes jusqu’à cohésion, les déposer dans le bouillon frémissant puis les cuire sans remuer brutalement pour éviter qu’elles se défassent.',
    prepTime: 35,
    cookTime: 50,
    difficulty: 'Intermédiaire',
    baseCalories: 480,
    baseProtein: 15,
    allergens: ['Gluten'],
    tags: ['tikourbabine', 'Kabylie', 'boulettes de semoule', 'herbes'],
    tip: 'Testez une petite boulette dans le bouillon : si elle s’ouvre, pétrissez encore la pâte avant de façonner le reste.',
    emoji: '🍲',
    palette: ['#B24B31', '#46784F'],
  }),
  family({
    key: 'chorba-frik',
    title: 'Chorba frik au blé vert concassé',
    nativeTitle: 'شوربة الفريك الجزائرية',
    romanizedTitle: 'shorbat al-frik al-jazairiyya',
    description: 'Le frik épaissit une soupe rouge à la tomate, au céleri, à la coriandre et aux pois chiches, complétée par une garniture nourrissante.',
    culturalNote: 'Très présente sur les tables de Ramadan et dans l’Est algérien, la chorba frik ouvre le repas par son bouillon aromatique et son blé vert légèrement fumé.',
    category: 'Soupes au frik',
    region: 'Constantine et toute l’Algérie',
    style: 'Cuisine familiale de Ramadan',
    role: 'Soupe',
    variants: chorbaFrikVariants,
    baseIngredients: ingredients(
      ['frik concassé', 260, 'g'], ['tomates concassées', 700, 'g'], ['oignons', 280, 'g'],
      ['céleri branche', 180, 'g'], ['coriandre fraîche', 120, 'g'], ['pois chiches cuits', 300, 'g'],
      ['paprika', 10, 'g'], ['cannelle', 4, 'g'], ['bouillon de légumes', 1800, 'ml'],
    ),
    technique: 'Faire suer les aromates, cuire la tomate puis ajouter le frik rincé en pluie et remuer régulièrement jusqu’à épaississement léger.',
    prepTime: 15,
    cookTime: 30,
    baseCalories: 330,
    baseProtein: 14,
    allergens: ['Gluten', 'Céleri'],
    tags: ['chorba frik', 'frik', 'Ramadan', 'Constantine'],
    tip: 'Rincez rapidement le frik sans le laisser tremper et surveillez la fin de cuisson, car il continue d’épaissir dans la marmite.',
    emoji: '🥣',
    palette: ['#A84431', '#588052'],
  }),
  family({
    key: 'harira',
    title: 'Harira de Tlemcen aux légumineuses',
    nativeTitle: 'حريرة تلمسان',
    romanizedTitle: 'harirat Tilimsan',
    description: 'Une soupe veloutée réunit tomate, pois chiches, lentilles, céleri et herbes, liée avec un peu de farine pour une texture souple et rassasiante.',
    culturalNote: 'La harira de Tlemcen possède une identité de l’Ouest algérien et occupe une place importante au Ramadan, avec des équilibres d’épices propres aux familles.',
    category: 'Soupes liées aux légumineuses',
    region: 'Tlemcen et Ouest algérien',
    style: 'Cuisine tlemcénienne de Ramadan',
    role: 'Soupe',
    variants: hariraVariants,
    baseIngredients: ingredients(
      ['tomates concassées', 720, 'g'], ['pois chiches cuits', 320, 'g'], ['lentilles cuites', 280, 'g'],
      ['oignons', 280, 'g'], ['céleri branche', 180, 'g'], ['coriandre fraîche', 120, 'g'],
      ['farine de blé', 45, 'g'], ['eau froide', 180, 'ml'], ['gingembre moulu', 7, 'g'], ['bouillon de légumes', 1800, 'ml'],
    ),
    technique: 'Mijoter tomate et légumineuses, délayer la farine dans de l’eau froide puis la verser en filet tout en remuant jusqu’à texture veloutée.',
    prepTime: 15,
    cookTime: 30,
    baseCalories: 345,
    baseProtein: 16,
    allergens: ['Gluten', 'Céleri'],
    tags: ['harira', 'Tlemcen', 'légumineuses', 'Ramadan'],
    tip: 'La tadwira doit être parfaitement lisse et ajoutée peu à peu afin de lier la soupe sans former de grumeaux.',
    emoji: '🥣',
    palette: ['#AE4C34', '#687D47'],
  }),
  family({
    key: 'dolma',
    title: 'Dolma algéroise de légumes farcis',
    nativeTitle: 'الدولمة الجزائرية بالخضر المحشية',
    romanizedTitle: 'ad-dolma al-jazairiyya bil-khudar al-mahshiyya',
    description: 'Des légumes évidés reçoivent une farce de viande, riz, persil et épices puis mijotent serrés dans une sauce blanche citronnée aux pois chiches.',
    culturalNote: 'Héritée du répertoire citadin de période ottomane puis pleinement adaptée aux produits locaux, la dolma algérienne varie selon la saison et les maisons.',
    category: 'Légumes farcis en sauce',
    region: 'Alger et villes du Nord',
    style: 'Cuisine citadine algérienne',
    variants: dolmaVariants,
    baseIngredients: ingredients(
      ['bœuf haché', 650, 'g'], ['riz rond', 180, 'g'], ['pois chiches cuits', 300, 'g'],
      ['oignons', 300, 'g'], ['persil plat', 120, 'g'], ['œufs', 2, 'pièces'],
      ['cannelle', 4, 'g'], ['citron', 2, 'pièces'], ['bouillon de légumes', 1200, 'ml'],
    ),
    technique: 'Farcir les légumes sans les tasser, les ranger ouverture vers le haut puis les mijoter à couvert dans une sauce qui arrive à mi-hauteur.',
    prepTime: 35,
    cookTime: 50,
    difficulty: 'Intermédiaire',
    baseCalories: 390,
    baseProtein: 34,
    diet: 'omnivore',
    allergens: ['Œuf'],
    tags: ['dolma', 'Alger', 'légumes farcis', 'sauce blanche'],
    tip: 'Laissez un peu d’espace dans chaque légume : le riz gonfle et fixe la farce pendant la cuisson.',
    emoji: '🫑',
    palette: ['#B8883C', '#47764E'],
  }),
  family({
    key: 'mtewem',
    title: 'Mtewem algérois à l’ail et au cumin',
    nativeTitle: 'المثوم العاصمي بالثوم والكمون',
    romanizedTitle: 'al-mtewem al-aasimi bith-thum wal-kammun',
    description: 'Boulettes ou morceaux de viande mijotent dans une sauce très parfumée à l’ail et au cumin, blanche ou rouge, souvent enrichie d’amandes.',
    culturalNote: 'Le nom mtewem renvoie à l’abondance d’ail; ce plat citadin algérois est associé aux tables de fête et aux sauces raffinées de la capitale.',
    category: 'Boulettes et viandes en sauce',
    region: 'Alger et centre de l’Algérie',
    style: 'Cuisine citadine algéroise',
    variants: mtewemVariants,
    baseIngredients: ingredients(
      ['ail', 90, 'g'], ['oignons', 280, 'g'], ['pois chiches cuits', 320, 'g'],
      ['cumin moulu', 16, 'g'], ['cannelle', 4, 'g'], ['huile neutre', 45, 'ml'],
      ['persil plat', 100, 'g'], ['citron', 2, 'pièces'], ['bouillon de légumes', 1200, 'ml'],
    ),
    technique: 'Piler ail et cumin en dersa, saisir la garniture puis la mijoter doucement dans la sauce jusqu’à réduction brillante et parfum profond.',
    prepTime: 20,
    cookTime: 30,
    baseCalories: 350,
    baseProtein: 13,
    tags: ['mtewem', 'Alger', 'ail', 'cumin'],
    tip: 'Écrasez l’ail avec le cumin et une pincée de sel plutôt que de le hacher; la dersa se disperse alors uniformément.',
    emoji: '🧄',
    palette: ['#B58A42', '#6B703E'],
  }),
  family({
    key: 'sfiria',
    title: 'Sfiria aux croquettes de pain et fromage',
    nativeTitle: 'السفيرية بكريات الخبز والجبن',
    romanizedTitle: 'as-sfiriyya bi-kurayyat al-khubz wal-jubn',
    description: 'Des croquettes moelleuses de pain, œufs et fromage sont dorées puis déposées dans une sauce blanche citronnée aux pois chiches et à la garniture.',
    culturalNote: 'La sfiria est une spécialité algéroise ingénieuse qui valorise le pain rassis; sa présentation généreuse appartient au répertoire des repas de fête.',
    category: 'Croquettes en sauce blanche',
    region: 'Alger et centre de l’Algérie',
    style: 'Cuisine citadine anti-gaspillage',
    variants: sfiriaVariants,
    baseIngredients: ingredients(
      ['pain rassis émietté', 520, 'g'], ['fromage râpé', 260, 'g'], ['œufs', 6, 'pièces'],
      ['pois chiches cuits', 320, 'g'], ['oignons', 280, 'g'], ['cannelle', 4, 'g'],
      ['persil plat', 100, 'g'], ['citron', 2, 'pièces'], ['bouillon de légumes', 1200, 'ml'],
    ),
    technique: 'Mélanger et façonner les croquettes, les frire ou les dorer au four puis les déposer dans la sauce seulement au moment de servir.',
    prepTime: 25,
    cookTime: 20,
    baseCalories: 480,
    baseProtein: 25,
    diet: 'vegetarian',
    allergens: ['Gluten', 'Œuf', 'Lait'],
    batchable: false,
    tags: ['sfiria', 'Alger', 'pain rassis', 'croquettes'],
    tip: 'Pressez une croquette test : si elle se fissure, ajoutez un peu d’œuf; si elle colle, un peu de chapelure.',
    storage: 'Conserver sauce et croquettes séparément deux jours; réchauffer les croquettes au four avant de les napper.',
    emoji: '🧆',
    palette: ['#D0A04B', '#747B48'],
  }),
  family({
    key: 'tajine-zitoune',
    title: 'Tajine zitoune aux olives vertes',
    nativeTitle: 'طاجين الزيتون الجزائري',
    romanizedTitle: 'tajin az-zaytun al-jazairi',
    description: 'Des olives vertes dessalées, carottes, aromates et garniture mijotent dans une sauce claire ou rouge légèrement liée et citronnée.',
    culturalNote: 'Le tajine zitoune est un classique familial algérien; contrairement au récipient marocain du même nom, tajine désigne ici d’abord le mets mijoté.',
    category: 'Tajines salés aux olives',
    region: 'Nord et centre de l’Algérie',
    style: 'Cuisine familiale algérienne',
    variants: tajineZitouneVariants,
    baseIngredients: ingredients(
      ['olives vertes dénoyautées', 520, 'g'], ['carottes', 520, 'g'], ['oignons', 300, 'g'],
      ['ail', 28, 'g'], ['persil plat', 100, 'g'], ['citron', 2, 'pièces'],
      ['farine', 28, 'g'], ['huile d’olive', 45, 'ml'], ['bouillon de légumes', 1200, 'ml'],
    ),
    technique: 'Blanchir les olives plusieurs fois pour les dessaler, construire la sauce puis les ajouter avec la garniture jusqu’à cuisson fondante.',
    prepTime: 15,
    cookTime: 30,
    baseCalories: 330,
    baseProtein: 7,
    allergens: ['Gluten'],
    tags: ['tajine zitoune', 'olives vertes', 'plat familial', 'Algérie'],
    tip: 'Goûtez les olives après chaque blanchiment : leur sel résiduel doit assaisonner la sauce sans la dominer.',
    emoji: '🫒',
    palette: ['#8E8940', '#3E7651'],
  }),
  family({
    key: 'lham-lahlou',
    title: 'Lham lahlou aux fruits secs',
    nativeTitle: 'اللحم الحلو بالفواكه المجففة',
    romanizedTitle: 'al-lham al-lahlu bil-fawakih al-mujaffafa',
    description: 'Viande tendre, fruits secs, cannelle et eau de fleur d’oranger mijotent dans un sirop brillant, sans oignon ni sel dans la tradition.',
    culturalNote: 'Servi notamment pendant Ramadan et les célébrations, lham lahlou symbolise le souhait de jours doux; son équilibre est sucré et parfumé plutôt que salé.',
    category: 'Tajines sucrés-salés de fête',
    region: 'Alger, Constantine et Nord algérien',
    style: 'Cuisine festive algérienne',
    variants: lhamLahlouVariants,
    baseIngredients: ingredients(
      ['pruneaux', 420, 'g'], ['abricots secs', 320, 'g'], ['raisins secs', 180, 'g'],
      ['sucre', 180, 'g'], ['cannelle en bâtons', 2, 'pièces'], ['eau de fleur d’oranger', 45, 'ml'],
      ['smen', 45, 'g'], ['amandes mondées', 180, 'g'], ['eau', 900, 'ml'],
    ),
    technique: 'Dorer brièvement la viande au smen, la cuire jusqu’à tendreté puis ajouter les fruits réhydratés et réduire sans caraméliser le sirop.',
    prepTime: 25,
    cookTime: 65,
    difficulty: 'Intermédiaire',
    budget: 'Généreux',
    baseCalories: 520,
    baseProtein: 12,
    diet: 'omnivore',
    allergens: ['Lait', 'Fruits à coque'],
    familyScore: 4.8,
    tags: ['lham lahlou', 'fruits secs', 'Ramadan', 'sucré-salé'],
    tip: 'Ajoutez l’eau de fleur d’oranger hors du feu afin de préserver son parfum et gardez un sirop fluide qui épaissira en refroidissant.',
    emoji: '🍑',
    palette: ['#9C573A', '#C6923F'],
  }),
  family({
    key: 'chtitha',
    title: 'Chtitha algérienne à la dersa rouge',
    nativeTitle: 'الشطيطحة الجزائرية بالدرسة الحمراء',
    romanizedTitle: 'ash-shtitha al-jazairiyya bid-dersa al-hamra',
    description: 'La garniture mijote dans une sauce courte et vive construite autour d’une dersa pilée d’ail, piment, paprika, cumin et parfois tomate.',
    culturalNote: 'Chtitha désigne une famille algérienne de plats relevés plutôt qu’une seule recette; poulet, viande, poisson ou légumes adoptent la même logique de dersa.',
    category: 'Mijotés relevés à la dersa',
    region: 'Alger et Nord algérien',
    style: 'Cuisine domestique épicée',
    variants: chtithaVariants,
    baseIngredients: ingredients(
      ['ail', 75, 'g'], ['tomates concassées', 620, 'g'], ['paprika', 16, 'g'],
      ['piment moulu', 8, 'g'], ['cumin moulu', 12, 'g'], ['pois chiches cuits', 300, 'g'],
      ['huile d’olive', 50, 'ml'], ['coriandre fraîche', 90, 'g'], ['bouillon de légumes', 900, 'ml'],
    ),
    technique: 'Piler la dersa, la faire revenir sans brûler l’ail puis mijoter la garniture à découvert jusqu’à obtenir une sauce courte et concentrée.',
    prepTime: 15,
    cookTime: 28,
    baseCalories: 300,
    baseProtein: 12,
    tags: ['chtitha', 'dersa', 'ail', 'piment'],
    tip: 'Faites revenir la dersa à feu modéré pendant moins d’une minute : l’ail amer gâcherait toute la sauce.',
    emoji: '🌶️',
    palette: ['#B5322D', '#D08132'],
  }),
  family({
    key: 'doubara',
    title: 'Doubara des Zibans aux légumineuses',
    nativeTitle: 'الدوبارة الزيبانية',
    romanizedTitle: 'ad-doubara az-zibaniyya',
    description: 'Pois chiches ou fèves chauds sont écrasés grossièrement avec tomate, ail, cumin, harissa, coriandre, huile d’olive et citron.',
    culturalNote: 'Spécialité populaire de Biskra et des Zibans, la doubara est servie fumante et fortement assaisonnée, souvent avec du pain pour recueillir son jus.',
    category: 'Ragoûts de légumineuses',
    region: 'Biskra et Zibans',
    style: 'Cuisine populaire des oasis',
    variants: doubaraVariants,
    baseIngredients: ingredients(
      ['pois chiches cuits', 620, 'g'], ['fèves sèches cuites', 520, 'g'], ['tomates concassées', 650, 'g'],
      ['ail', 55, 'g'], ['cumin moulu', 16, 'g'], ['harissa algérienne', 55, 'g'],
      ['coriandre fraîche', 100, 'g'], ['citron', 2, 'pièces'], ['huile d’olive', 65, 'ml'], ['eau de cuisson des légumineuses', 700, 'ml'],
    ),
    technique: 'Réchauffer les légumineuses dans leur bouillon, les écraser partiellement puis incorporer tomate et dersa avant le citron et l’huile crus.',
    prepTime: 12,
    cookTime: 25,
    budget: 'Petit',
    baseCalories: 390,
    baseProtein: 22,
    diet: 'vegan',
    tags: ['doubara', 'Biskra', 'pois chiches', 'fèves'],
    tip: 'Gardez une partie des légumineuses entières : le contraste avec la purée grossière fait la texture caractéristique du plat.',
    emoji: '🫘',
    palette: ['#AA4931', '#81763D'],
  }),
  family({
    key: 'loubia',
    title: 'Loubia algérienne en sauce rouge',
    nativeTitle: 'اللوبيا الجزائرية بالمرق الأحمر',
    romanizedTitle: 'al-lubya al-jazairiyya bil-marq al-ahmar',
    description: 'Des haricots blancs fondants mijotent avec tomate, ail, cumin, paprika et aromates dans une sauce généreuse conçue pour être mangée avec du pain.',
    culturalNote: 'Plat familial économique et réconfortant, la loubia traverse les régions algériennes; les versions végétales côtoient celles enrichies de viande ou de gueddid.',
    category: 'Haricots mijotés',
    region: 'Toute l’Algérie',
    style: 'Cuisine familiale quotidienne',
    variants: loubiaVariants,
    baseIngredients: ingredients(
      ['haricots blancs cuits', 1000, 'g'], ['tomates concassées', 700, 'g'], ['oignons', 320, 'g'],
      ['ail', 45, 'g'], ['carottes', 360, 'g'], ['céleri branche', 160, 'g'],
      ['cumin moulu', 14, 'g'], ['paprika', 12, 'g'], ['bouillon de légumes', 1200, 'ml'],
    ),
    technique: 'Faire revenir aromates et épices, ajouter tomate et haricots déjà tendres puis réduire à découvert jusqu’à sauce onctueuse.',
    prepTime: 15,
    cookTime: 30,
    budget: 'Petit',
    baseCalories: 420,
    baseProtein: 25,
    allergens: ['Céleri'],
    tags: ['loubia', 'haricots blancs', 'sauce rouge', 'plat familial'],
    tip: 'Écrasez une petite louche de haricots contre la paroi puis remettez-la dans la sauce pour l’épaissir naturellement.',
    emoji: '🫘',
    palette: ['#A84731', '#667848'],
  }),
  family({
    key: 'karantika',
    title: 'Karantika oranaise aux pois chiches',
    nativeTitle: 'الكرانتيكا الوهرانية',
    romanizedTitle: 'al-karantika al-wahraniyya',
    description: 'Une pâte fluide de farine de pois chiches, eau et œufs cuit au four jusqu’à surface brunie et cœur tremblotant, avec cumin et harissa.',
    culturalNote: 'Née à Oran et connue aussi sous les noms garantita ou calentica, la karantika est une nourriture populaire vendue chaude dans du pain.',
    category: 'Flans salés de pois chiches',
    region: 'Oran et Ouest algérien',
    style: 'Cuisine de rue oranaise',
    variants: karantikaVariants,
    baseIngredients: ingredients(
      ['farine de pois chiches', 420, 'g'], ['eau', 1300, 'ml'], ['œufs', 4, 'pièces'],
      ['huile neutre', 90, 'ml'], ['cumin moulu', 14, 'g'], ['sel', 12, 'g'],
      ['poivre noir', 6, 'g'], ['harissa', 45, 'g'], ['pain algérien', 4, 'portions'],
    ),
    technique: 'Fouetter la pâte sans grumeaux, la laisser reposer puis cuire dans un plat huilé jusqu’à croûte brune et centre encore crémeux.',
    prepTime: 10,
    cookTime: 30,
    budget: 'Petit',
    baseCalories: 470,
    baseProtein: 24,
    diet: 'vegetarian',
    allergens: ['Œuf', 'Gluten'],
    batchable: false,
    tags: ['karantika', 'Oran', 'pois chiches', 'cuisine de rue'],
    tip: 'Respectez le repos de la pâte et servez dès la sortie du four : le contraste entre croûte et cœur crémeux est essentiel.',
    storage: 'Conserver un jour au frais et réchauffer au four; la texture est toutefois meilleure immédiatement après cuisson.',
    emoji: '🟨',
    palette: ['#D29B38', '#B24A31'],
  }),
  family({
    key: 'mahjouba',
    title: 'Mahjouba, crêpe farcie algérienne',
    nativeTitle: 'المحجوبة الجزائرية المحشية',
    romanizedTitle: 'al-mahjuba al-jazairiyya al-mahshiyya',
    description: 'Une pâte très fine de semoule est étirée, garnie d’une fondue épicée puis repliée en carré et cuite sur tajine ou plaque chaude.',
    culturalNote: 'La mahjouba, pluriel mhajeb, est une spécialité populaire et familiale; son feuilletage sans levure naît du pétrissage, de l’huile et de l’étirement manuel.',
    category: 'Galettes fines farcies',
    region: 'Toute l’Algérie, particulièrement le Sud et les Hauts Plateaux',
    style: 'Cuisine familiale et de rue',
    variants: mahjoubaVariants,
    baseIngredients: ingredients(
      ['semoule fine', 700, 'g'], ['farine de blé', 180, 'g'], ['eau', 520, 'ml'],
      ['huile neutre', 110, 'ml'], ['oignons', 620, 'g'], ['tomates', 760, 'g'],
      ['ail', 24, 'g'], ['paprika', 10, 'g'], ['piment moulu', 5, 'g'],
    ),
    technique: 'Pétrir jusqu’à élasticité, reposer en boules huilées, étirer très finement puis enfermer la farce froide et cuire chaque carré sur plaque.',
    prepTime: 20,
    cookTime: 22,
    baseCalories: 520,
    baseProtein: 16,
    allergens: ['Gluten'],
    batchable: false,
    bentoSafe: true,
    tags: ['mahjouba', 'mhajeb', 'semoule', 'galette farcie'],
    tip: 'La farce doit être froide et assez sèche pour ne pas percer la pâte presque transparente pendant le pliage.',
    storage: 'Conserver un jour au frais entre des feuilles de papier cuisson et réchauffer sur une plaque sèche.',
    emoji: '🫓',
    palette: ['#C45B32', '#D1913B'],
  }),
  family({
    key: 'hout-dersa',
    title: 'Poisson algérien à la dersa',
    nativeTitle: 'الحوت الجزائري بالدرسة',
    romanizedTitle: 'al-hut al-jazairi bid-dersa',
    description: 'Poisson ou fruit de mer est frotté d’une dersa d’ail, cumin, paprika, piment, coriandre et citron puis grillé, poêlé ou mijoté brièvement.',
    culturalNote: 'Du port d’Oran à Alger, Cherchell et Annaba, la cuisine littorale algérienne adapte la dersa aux prises de Méditerranée et aux cuissons du jour.',
    category: 'Poissons et fruits de mer à la dersa',
    region: 'Littoral algérien',
    style: 'Cuisine méditerranéenne côtière',
    variants: houtDersaVariants,
    baseIngredients: ingredients(
      ['ail', 55, 'g'], ['cumin moulu', 14, 'g'], ['paprika', 14, 'g'],
      ['piment moulu', 6, 'g'], ['coriandre fraîche', 100, 'g'], ['citrons', 3, 'pièces'],
      ['huile d’olive', 75, 'ml'], ['tomates', 520, 'g'], ['pommes de terre', 720, 'g'],
    ),
    technique: 'Piler la dersa, mariner brièvement la pêche puis la cuire juste à cœur avant d’ajouter le citron frais et la coriandre.',
    prepTime: 20,
    cookTime: 22,
    baseCalories: 360,
    baseProtein: 10,
    diet: 'pescetarian',
    batchable: false,
    leftoverFriendly: false,
    tags: ['poisson algérien', 'dersa', 'littoral', 'Méditerranée'],
    tip: 'Salez peu avant la cuisson et adaptez le temps à l’épaisseur; la dersa parfume mieux une chair encore juteuse.',
    storage: 'Consommer de préférence aussitôt; conserver les restes un jour au réfrigérateur et les réchauffer brièvement.',
    emoji: '🐟',
    palette: ['#397B7E', '#C65332'],
  }),
]

const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const dietRank: Record<DietLevel, number> = {
  vegan: 0,
  vegetarian: 1,
  pescetarian: 2,
  omnivore: 3,
}

const dietaryLabels = (familyDiet: DietLevel, variantDiet: DietLevel): string[] => {
  const level = dietRank[familyDiet] >= dietRank[variantDiet] ? familyDiet : variantDiet
  if (level === 'vegan') return ['Végétalien', 'Végétarien', 'Pescétarien']
  if (level === 'vegetarian') return ['Végétarien', 'Pescétarien']
  if (level === 'pescetarian') return ['Pescétarien']
  return ['Omnivore']
}

const slugify = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/œ/g, 'oe')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

const algerianCountry = 'DZ' as Recipe['country']
const eggIngredientPattern = /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?=$|[^\p{L}])/iu

const ensureMaterializedAllergens = (values: Ingredient[], allergens: readonly string[]): Ingredient[] => {
  const result = [...values]
  const has = (pattern: RegExp) => result.some(({ item }) => pattern.test(item))
  if (allergens.includes('Œuf') && !has(eggIngredientPattern)) result.push(ingredient('œufs', 2, 'pièces', 'pour lier ou garnir'))
  if (allergens.includes('Lait') && !has(/lait|fromage|beurre|smen|crème/iu)) result.push(ingredient('fromage râpé', 120, 'g'))
  if (allergens.includes('Fruits à coque') && !has(/amande|noix|pistache|noisette/iu)) result.push(ingredient('amandes mondées', 120, 'g'))
  if (allergens.includes('Gluten') && !has(/blé|farine|semoule|pain|pâte|rechta|trida|tlitli|berkoukes|frik|rougag|couscous/iu)) {
    result.push(ingredient('farine de blé', 80, 'g', 'utilisée dans la préparation traditionnelle'))
  }
  return result
}

const ingredientAllergenRules: ReadonlyArray<readonly [ingredientPattern: RegExp, allergen: string]> = [
  [/(?:\bsemoule\b|\bblé\b|\bfarine de blé\b|\bpain\b|\b(?:rechta|trida|tlitli|berkoukes|frik|rougag|couscous)\b|\borge\b)/iu, 'Gluten'],
  [eggIngredientPattern, 'Œuf'],
  [/\b(?:lait|fromage|beurre|smen|crème)\b/iu, 'Lait'],
  [/\b(?:amandes?|noix|pistaches?|noisettes?)\b/iu, 'Fruits à coque'],
  [/\b(?:poisson|sardines?|merlu|dorade|rougets?|maquereaux?|thon|anchois|mulet)\b/iu, 'Poisson'],
  [/\bcrevettes?\b/iu, 'Crustacés'],
  [/\b(?:calamar|mollusques?)\b/iu, 'Mollusques'],
  [/\bcéleri\b/iu, 'Céleri'],
]

const inferIngredientAllergens = (values: readonly Ingredient[]): string[] => {
  const ingredientText = values.map(({ item }) => item).join(' ')
  return ingredientAllergenRules
    .filter(([ingredientPattern]) => ingredientPattern.test(ingredientText))
    .map(([, allergen]) => allergen)
}

const buildDinnerRecipe = (
  spec: DinnerFamily,
  selected: DinnerVariant,
  familyIndex: number,
  variantIndex: number,
): Recipe => {
  const recipeNumber = 401 + familyIndex * 10 + variantIndex
  const title = spec.title + ' — ' + selected.label
  const declaredAllergens = unique([...spec.allergens, ...selected.allergens])
  const allIngredients = ensureMaterializedAllergens(
    mergeIngredients([...spec.baseIngredients, selected.ingredient, ...selected.extraIngredients]),
    declaredAllergens,
  )
  const allergens = unique([...declaredAllergens, ...inferIngredientAllergens(allIngredients)])
  const variantIngredientNames = [selected.mainIngredient, ...selected.extraIngredients.map(({ item }) => item)].join(', ')
  const meatballTechniqueSteps = /\bboulettes?\b/iu.test(selected.label)
    && /(?:^|[^\p{L}])hachée?(?=$|[^\p{L}])/iu.test(selected.mainIngredient)
    ? [
        'Assaisonner ' + selected.mainIngredient + ' avec une petite partie des aromates déjà mesurés, façonner de petites boulettes régulières, puis les pocher dans le liquide de cuisson jusqu’à ce qu’elles soient cuites à cœur.',
      ]
    : []

  return {
    id: 'dz-' + String(recipeNumber).padStart(3, '0') + '-' + spec.key + '-' + selected.key,
    slug: 'dz-' + slugify(title),
    country: algerianCountry,
    region: spec.region,
    style: spec.style,
    role: spec.role,
    familyKey: 'dz-dinner-' + spec.key,
    title,
    nativeTitle: spec.nativeTitle + ' · ' + selected.nativeTitle + ' · عشاء',
    romanizedTitle: spec.romanizedTitle + ' — ' + selected.romanizedTitle + ' — asha',
    description: spec.description + ' Cette version met précisément à l’honneur ' + variantIngredientNames + ' pour un dîner algérien prévu pour quatre personnes.',
    culturalNote: spec.culturalNote,
    category: spec.category,
    mealTypes: ['dinner'],
    prepTime: spec.prepTime,
    cookTime: spec.cookTime,
    totalTime: spec.prepTime + spec.cookTime,
    difficulty: spec.difficulty,
    budget: spec.budget,
    servings: spec.servings,
    ingredients: allIngredients,
    steps: [
      'Rassembler et mesurer tous les ingrédients exactement comme ils figurent dans la liste, puis préparer le poste de travail avant la cuisson.',
      'Préparer selon leur nature les éléments caractéristiques de cette version — ' + variantIngredientNames + ' — en respectant les quantités indiquées, puis les réserver jusqu’à leur incorporation.',
      ...meatballTechniqueSteps,
      'Organiser le reste des ingrédients dans leur ordre d’utilisation et mettre en place l’ustensile correspondant à la technique du plat.',
      'Appliquer ensuite la méthode caractéristique de cette famille : ' + spec.technique,
      'Poursuivre la cuisson jusqu’à la texture décrite, goûter puis équilibrer le plat uniquement avec les assaisonnements déjà mesurés.',
      'Dresser à la température prévue et terminer avec les ingrédients réservés qui ne nécessitent pas de cuisson, s’il y en a.',
    ],
    tags: unique(['Algérie', 'dîner', 'cuisine algérienne', spec.region, spec.category.toLowerCase(), ...spec.tags]),
    dietary: dietaryLabels(spec.diet, selected.diet),
    allergens,
    season: spec.season,
    mainIngredient: selected.mainIngredient,
    calories: Math.round(spec.baseCalories + selected.calories),
    protein: Math.max(1, Math.round(spec.baseProtein + selected.protein)),
    familyScore: Math.max(4.3, Math.round((spec.familyScore - (variantIndex % 4) * 0.05) * 10) / 10),
    batchable: spec.batchable,
    bentoSafe: spec.bentoSafe,
    leftoverFriendly: spec.leftoverFriendly,
    tip: spec.tip,
    storage: spec.storage,
    emoji: spec.emoji,
    palette: [...spec.palette],
  }
}

export const algerianDinnerRecipes: Recipe[] = dinnerFamilies.flatMap((spec, familyIndex) =>
  spec.variants.map((selected, variantIndex) =>
    buildDinnerRecipe(spec, selected, familyIndex, variantIndex),
  ),
)

const photoExclusions = ' -logo -menu -packaging -illustration -drawing -diagram -map'
const photoQueries = (...queries: string[]): readonly string[] =>
  queries.map((query) => query + photoExclusions)

export const algerianDinnerPhotoQueries: Record<string, readonly string[]> = {
  'dz-dinner-couscous': photoQueries('Algerian couscous vegetables lamb', 'couscous algérien plat', 'Kabyle couscous Algeria'),
  'dz-dinner-rechta': photoQueries('Algerian rechta noodles chicken', 'rechta algéroise plat', 'rechta sauce blanche Algeria'),
  'dz-dinner-chakhchoukha': photoQueries('Algerian chakhchoukha Biskra', 'chakhchoukha rougag dish', 'chakhchoukha Constantine Algeria'),
  'dz-dinner-trida': photoQueries('Algerian trida pasta dish', 'trida Constantine Algeria food', 'trida sauce blanche poulet'),
  'dz-dinner-tlitli': photoQueries('Algerian tlitli pasta Constantine', 'tlitli Algerian dish', 'tlitli chicken chickpeas'),
  'dz-dinner-berkoukes': photoQueries('Algerian berkoukes dish', 'berkoukes aich Algeria soup', 'berkoukes semolina pearls'),
  'dz-dinner-tikourbabine': photoQueries('Algerian tikourbabine Kabyle dish', 'tikourbabine semolina balls', 'taasbanth Kabyle food'),
  'dz-dinner-chorba-frik': photoQueries('Algerian chorba frik soup', 'chorba frik Constantine', 'shorba freekeh Algeria'),
  'dz-dinner-harira': photoQueries('Algerian harira Tlemcen soup', 'harira algérienne plat', 'Tlemcen harira Algeria'),
  'dz-dinner-dolma': photoQueries('Algerian dolma stuffed vegetables', 'dolma algéroise courgettes', 'Algerian vegetable dolma dish'),
  'dz-dinner-mtewem': photoQueries('Algerian mtewem meatballs', 'mtewem algérois amandes', 'mtewem Algerian dish garlic'),
  'dz-dinner-sfiria': photoQueries('Algerian sfiria dish', 'sfiria algéroise chicken', 'sferia Algerian bread croquettes'),
  'dz-dinner-tajine-zitoune': photoQueries('Algerian tajine zitoune chicken olives', 'tajine zitoun algérien', 'Algerian olive stew'),
  'dz-dinner-lham-lahlou': photoQueries('Algerian lham lahlou prunes', 'lham hlou Algeria dish', 'Algerian sweet lamb dried fruit'),
  'dz-dinner-chtitha': photoQueries('Algerian chtitha djaj', 'chtitha Algerian chicken stew', 'chtitha sardine Algeria'),
  'dz-dinner-doubara': photoQueries('Algerian doubara Biskra', 'doubara chickpeas Algeria', 'doubara fèves plat algérien'),
  'dz-dinner-loubia': photoQueries('Algerian loubia white bean stew', 'loubia algérienne sauce rouge', 'Algerian beans dish'),
  'dz-dinner-karantika': photoQueries('Algerian karantika Oran', 'garantita Oran chickpea', 'calentica Algerian street food'),
  'dz-dinner-mahjouba': photoQueries('Algerian mahjouba stuffed flatbread', 'mhadjeb Algeria food', 'mahjouba tomato onion crepe'),
  'dz-dinner-hout-dersa': photoQueries('Algerian sardines chermoula dersa', 'Algerian grilled fish dish', 'Algerian fish dersa Mediterranean'),
}

const ids = algerianDinnerRecipes.map((recipe) => recipe.id)
const slugs = algerianDinnerRecipes.map((recipe) => recipe.slug)
const titles = algerianDinnerRecipes.map((recipe) => recipe.title)
const nativeTitles = algerianDinnerRecipes.map((recipe) => recipe.nativeTitle)
const romanizedTitles = algerianDinnerRecipes.map((recipe) => recipe.romanizedTitle)
const familyKeys = new Set(algerianDinnerRecipes.map((recipe) => recipe.familyKey))
const photoFamilyKeys = Object.keys(algerianDinnerPhotoQueries)
const fastDinnerCount = algerianDinnerRecipes.filter((recipe) => recipe.totalTime <= 45).length

const requiredTitleIngredients: Readonly<Record<number, readonly RegExp[]>> = {
  401: [/\boignons?\b/iu, /\btomates?\b/iu, /\bcarottes?\b/iu, /\bnavets?\b/iu, /\bcourgettes?\b/iu, /\bcourge\b/iu, /\bchou vert\b/iu],
  403: [/\bcardons?\b/iu],
  404: [/\bcourge\b/iu],
  410: [/\braisins? secs?\b/iu],
  419: [/\bcitrons?\b/iu],
  428: [/\bcourge\b/iu],
  429: [/\bcourgettes?\b/iu],
  439: [/\bcitrons?\b/iu],
  447: [/\bcarottes?\b/iu],
  449: [/\bcourgettes?\b/iu],
  455: [/\bmenthe sèche\b/iu],
  456: [/\bcourge\b/iu],
  457: [/\bblettes?\b/iu],
  459: [/\bnavets?\b/iu],
  468: [/\bcarvi\b/iu],
  470: [/\bcitrons?\b/iu],
  478: [/\bmenthe\b/iu],
  487: [/\bcarvi\b/iu],
  510: [/\bnoix\b/iu],
  524: [/\bchampignons?\b/iu],
  525: [/\bcitrons? confits?\b/iu],
  527: [/\bpommes? de terre\b/iu],
  534: [/\bcoings?\b/iu],
  535: [/\bpoires?\b/iu],
  536: [/\bpommes? fermes?\b/iu],
  537: [/\bdattes?\b/iu],
  538: [/\bfigues? sèches?\b/iu],
  554: [/\bcarvi\b/iu],
  580: [/\bcitrons?\b/iu],
  589: [/\bcumin\b/iu],
  590: [/\bcoriandre\b/iu],
}

const recipeWithMissingTitleIngredient = Object.entries(requiredTitleIngredients).find(([number, requirements]) => {
  const recipe = algerianDinnerRecipes[Number(number) - 401]
  const ingredientText = recipe?.ingredients.map(({ item }) => item).join(' ') ?? ''
  return !recipe || requirements.some((requirement) => !requirement.test(ingredientText))
})

const recipeWithMissingVariantIngredient = dinnerFamilies.find((spec, familyIndex) =>
  spec.variants.some((selected, variantIndex) => {
    const recipe = algerianDinnerRecipes[familyIndex * 10 + variantIndex]
    const stepText = recipe?.steps.join(' ') ?? ''
    return selected.extraIngredients.some(({ item }) =>
      !recipe?.ingredients.some((candidate) => candidate.item === item) || !stepText.includes(item)
    )
  })
)

const recipeWithIncorrectDerivedAllergen = algerianDinnerRecipes.find((recipe) =>
  inferIngredientAllergens(recipe.ingredients).some((allergen) => !recipe.allergens.includes(allergen))
)

const walnutMtewem = algerianDinnerRecipes[510 - 401]
const requiredMeatballTechniqueRecipeNumbers = [413, 433, 443, 474, 484, 506, 513, 522, 566]
const meatballTechniqueRecipeNumbers = algerianDinnerRecipes
  .filter((recipe) => recipe.steps.some((step) =>
    /Assaisonner .+ façonner de petites boulettes régulières.+les pocher.+cuites à cœur/iu.test(step)
  ))
  .map((recipe) => Number(recipe.id.split('-')[1]))

const stepIngredientRules: ReadonlyArray<readonly [mention: RegExp, ingredientPresent: RegExp]> = [
  [/\boignons?\b/iu, /\boignons?\b/iu],
  [/\bail\b/iu, /\bail\b/iu],
  [/\bhuil(?:e|é|er|ée)\b/iu, /\bhuile\b/iu],
  [/\b(?:sel|saler|salé|salée)\b/iu, /\bsel\b/iu],
  [/\bpiments?\b/iu, /\bpiments?\b/iu],
  [/\bcumin\b/iu, /\bcumin\b/iu],
  [/\bcitrons?\b/iu, /\bcitrons?\b/iu],
  [/\bpain\b/iu, /\bpain\b/iu],
  [/\bherbes?\b/iu, /\b(?:menthe|coriandre|persil|herbes?)\b/iu],
  [/\blégumineuses?\b/iu, /\b(?:pois chiches?|fèves?|lentilles?|haricots?)\b/iu],
  [/\blégumes?\b/iu, /\b(?:carottes?|navets?|courgettes?|tomates?|oignons?|céleri|courges?|potiron|blettes?|chou|poivrons?|aubergines?|fenouil|artichauts?)\b/iu],
  [eggIngredientPattern, eggIngredientPattern],
  [/\bfromage\b/iu, /\bfromage\b/iu],
  [/\bamandes?\b/iu, /\bamandes?\b/iu],
  [/\bpois chiches?\b/iu, /\bpois chiches?\b/iu],
  [/\bfèves?\b/iu, /\bfèves?\b/iu],
  [/\blentilles?\b/iu, /\blentilles?\b/iu],
  [/\bharicots?\b/iu, /\bharicots?\b/iu],
  [/\btomates?\b/iu, /\btomates?\b/iu],
  [/\bcoriandre\b/iu, /\bcoriandre\b/iu],
  [/\bpersil\b/iu, /\bpersil\b/iu],
  [/\bmenthe\b/iu, /\bmenthe\b/iu],
  [/\bsemoule\b/iu, /\bsemoule\b/iu],
  [/\bfarine\b/iu, /\bfarine\b/iu],
  [/\bfrik\b/iu, /\bfrik\b/iu],
  [/\bolives?\b/iu, /\bolives?\b/iu],
  [/\bpommes? de terre\b/iu, /\bpommes? de terre\b/iu],
  [/\bnavets?\b/iu, /\bnavets?\b/iu],
  [/\bcourgettes?\b/iu, /\bcourgettes?\b/iu],
  [/\bcarottes?\b/iu, /\bcarottes?\b/iu],
  [/\briz\b/iu, /\briz\b/iu],
  [/\beau\b/iu, /\beau\b/iu],
  [/\bbouillon\b/iu, /\b(?:bouillon|eau de cuisson)\b/iu],
  [/\bviande\b/iu, /\b(?:agneau|bœuf|veau|poulet|dinde|viande|gueddid)\b/iu],
  [/\bsmen\b/iu, /\bsmen\b/iu],
  [/\bfruits?\b/iu, /\b(?:pruneaux?|abricots?|raisins?|coings?|poires?|pommes?|dattes?|figues?|fruits?)\b/iu],
  [/\bpêche\b/iu, /\b(?:poisson|sardines?|merlu|dorade|rougets?|maquereaux?|thon|crevettes?|calamar|anchois|mulet)\b/iu],
]

const hasUnlistedIngredientInSteps = (recipe: Recipe): boolean => {
  const stepText = recipe.steps.join(' ')
  const ingredientText = recipe.ingredients.map(({ item }) => item).join(' ')
  return stepIngredientRules.some(([mention, ingredientPresent]) =>
    mention.test(stepText) && !ingredientPresent.test(ingredientText)
  )
}

if (dinnerFamilies.length !== 20 || dinnerFamilies.some((spec) => spec.variants.length !== 10)) {
  throw new Error('Les dîners algériens doivent contenir exactement 20 familles authentiques de 10 variantes.')
}

if (algerianDinnerRecipes.length !== 200
  || algerianDinnerRecipes.some((recipe) => (recipe.country as string) !== 'DZ' || recipe.mealTypes.join('|') !== 'dinner')) {
  throw new Error('Le catalogue algérien du soir doit contenir exactement 200 dîners DZ.')
}

if (!ids[0]?.startsWith('dz-401-') || !ids[199]?.startsWith('dz-600-')
  || ids.some((id, index) => Number(id.split('-')[1]) !== 401 + index)) {
  throw new Error('La plage stable des identifiants doit aller sans rupture de dz-401 à dz-600.')
}

for (const values of [ids, slugs, titles, nativeTitles, romanizedTitles]) {
  if (new Set(values).size !== algerianDinnerRecipes.length) {
    throw new Error('Les identifiants, slugs et trois formes de titres des dîners algériens doivent être uniques.')
  }
}

if (slugs.some((slug) => !slug.startsWith('dz-'))
  || [...familyKeys].some((key) => !key.startsWith('dz-dinner-'))) {
  throw new Error('Tous les slugs et familyKey doivent utiliser les préfixes algériens réservés au dîner.')
}

if (algerianDinnerRecipes.some((recipe) =>
  recipe.description.length <= 80
  || recipe.culturalNote.length <= 80
  || recipe.ingredients.length < 7
  || recipe.ingredients.some((item) => item.quantity === null || item.quantity <= 0)
  || recipe.steps.length < 5
  || recipe.steps.some((step) => step.trim().length <= 25)
  || !recipe.title.trim()
  || !recipe.nativeTitle.trim()
  || !recipe.romanizedTitle.trim()
  || !recipe.region.trim()
  || !recipe.style.trim()
  || !recipe.category.trim()
  || !recipe.tip.trim()
  || !recipe.storage.trim()
  || recipe.totalTime !== recipe.prepTime + recipe.cookTime
  || recipe.calories <= 0
  || recipe.protein <= 0
)) {
  throw new Error('Chaque dîner algérien doit respecter toutes les exigences éditoriales et culinaires.')
}

if (recipeWithMissingTitleIngredient
  || recipeWithMissingVariantIngredient
  || recipeWithIncorrectDerivedAllergen
  || !walnutMtewem?.allergens.includes('Fruits à coque')
  || walnutMtewem.ingredients.some(({ item }) => /\bamandes?\b/iu.test(item))) {
  throw new Error('Chaque ingrédient annoncé par les variantes du dîner doit être matérialisé, sans substitution allergène erronée.')
}

if (meatballTechniqueRecipeNumbers.join(',') !== requiredMeatballTechniqueRecipeNumbers.join(',')) {
  throw new Error('Les neuf variantes à la viande hachée doivent expliquer explicitement assaisonnement, façonnage et pochage des boulettes.')
}

if (algerianDinnerRecipes.some((recipe) =>
  hasUnlistedIngredientInSteps(recipe)
  || !recipe.steps.some((step) => step.includes(recipe.mainIngredient))
  || recipe.steps.some((step) => /rincer les légumes et légumineuses|^Parer |rectifier sel, piment, cumin|ajouter les herbes et le citron|servir avec le pain/iu.test(step))
)) {
  throw new Error('Les étapes des dîners algériens ne doivent citer que les ingrédients réellement présents et employer une préparation naturelle.')
}

if (algerianDinnerRecipes.some((recipe) =>
  recipe.familyKey === 'dz-dinner-lham-lahlou'
  && recipe.steps.some((step) => /\b(?:oignon|sel|salé|piment|cumin|acidité|herbes?|citron|pain)\b/iu.test(step))
)) {
  throw new Error('Les étapes du lham lahlou doivent respecter sa préparation traditionnelle sans oignon ni assaisonnement salé.')
}

if (fastDinnerCount < 60) {
  throw new Error('Le catalogue doit proposer assez de dîners algériens de 45 minutes ou moins pour le planning automatique.')
}

if (algerianDinnerRecipes.some((recipe) =>
  !(['Repas complet', 'Plat principal', 'Soupe'] as Recipe['role'][]).includes(recipe.role)
)) {
  throw new Error('Chaque dîner algérien doit porter un rôle éligible au planning automatique.')
}

if (familyKeys.size !== 20
  || photoFamilyKeys.length !== 20
  || photoFamilyKeys.some((key) => !familyKeys.has(key))
  || [...familyKeys].some((key) => !algerianDinnerPhotoQueries[key]?.length)
  || Object.values(algerianDinnerPhotoQueries).flat().some((query) =>
    !query.includes('-logo') || !query.includes('-illustration') || !query.includes('-packaging')
  )) {
  throw new Error('Chaque famille du dîner doit posséder des requêtes Wikimedia anglaises précises avec filtres négatifs.')
}
