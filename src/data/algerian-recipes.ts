import type { Budget, Difficulty, Ingredient, MealType, Recipe, Season } from '../types'

type CoreMeal = Extract<MealType, 'breakfast' | 'lunch'>
type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
type AlgerianRecipe = Omit<Recipe, 'country'> & { country: 'DZ' }

type IngredientInput = readonly [item: string, quantity: number, unit?: string, note?: string]
type VariantInput = readonly [
  key: string,
  title: string,
  nativeTitle: string,
  romanizedTitle: string,
  mainIngredient: string,
  quantity?: number,
  unit?: string,
]

interface AlgerianVariant {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  mainIngredient: string
  ingredients: Ingredient[]
  action: string
  diet: DietLevel
  allergens: string[]
  calories: number
  protein: number
}

interface AlgerianFamily {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  description: string
  culturalNote: string
  category: string
  mealType: CoreMeal
  region: string
  style: string
  role: Recipe['role']
  variants: readonly AlgerianVariant[]
  baseIngredients: Ingredient[]
  miseEnPlace: string
  technique: string
  service: string
  prepTime: number
  cookTime: number
  baseCalories: number
  baseProtein: number
  diet: DietLevel
  allergens: string[]
  difficulty: Difficulty
  budget: Budget
  season: Season
  batchable: boolean
  leftoverFriendly: boolean
  familyScore: number
  tip: string
  storage: string
  emoji: string
  palette: [string, string]
}

interface FamilyInput {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  category: string
  mealType: CoreMeal
  region: string
  style: string
  context: string
  baseIngredients: Ingredient[]
  technique: string
  variants: readonly AlgerianVariant[]
  role?: Recipe['role']
  prepTime?: number
  cookTime?: number
  baseCalories?: number
  baseProtein?: number
  diet?: DietLevel
  allergens?: string[]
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
  values.forEach((value) => {
    const existing = merged.find((candidate) => candidate.item.toLocaleLowerCase('fr') === value.item.toLocaleLowerCase('fr')
      && candidate.unit === value.unit && candidate.note === value.note)
    if (existing && existing.quantity !== null && value.quantity !== null) existing.quantity += value.quantity
    else merged.push({ ...value })
  })
  return merged
}

const eggPattern = /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?=$|[^\p{L}])|omelette/iu
const dairyPattern = /fromage|(?:^|[^\p{L}])lait(?=$|[^\p{L}])|lben|raïb|beurre|smen|crème/iu
const nutPattern = /(?:^|[^\p{L}])(?:noix|amandes?|noisettes?|pistaches?|pignons?|fruits? à coque)(?=$|[^\p{L}])/iu
const molluskPattern = /(?:^|[^\p{L}])(?:calamars?|moules?)(?=$|[^\p{L}])/iu
const meatPattern = /agneau|mouton|bœuf|boeuf|veau|poulet|dinde|merguez|viande|foie|abats|kaddid|gueddid|osbane/iu
const seafoodPattern = /sardine|thon|poisson|crevette|anchois|fruits de mer/iu
const portionedMeatPattern = /haché|boulettes|effiloché|en dés|en morceaux|osbane farci/iu
const readySeafoodPattern = /au naturel|cuites?/iu
const readyProducePattern = /oignons fondants|poivrons? grillés?|pois chiches cuits|pommes de terre écrasées|citron confit|dattes dénoyautées|amandes? (?:grillées|émondées)|légumes sauvages assaisonnés/iu
const slowCookProducePattern = /pommes de terre|courgettes?|potiron|navets?|fèves (?:fraîches|sèches|décortiquées)|pois chiches (?:secs|noirs)|lentilles|haricots|petits pois|légumes de saison|sept légumes|artichauts?|carottes|champignons|tomates mûres|poivrons (?:doux|rouges)|piments forts?|oignons|épinards|frik|coings|pommes fermes|poires fermes/iu
const flourVariantPattern = /farine|semoule/iu
const cookingAromaticPattern = /dersa|harissa|piment rouge|cannelle/iu

const inferDiet = (item: string): DietLevel => {
  if (meatPattern.test(item)) return 'omnivore'
  if (seafoodPattern.test(item) || molluskPattern.test(item)) return 'pescetarian'
  if (eggPattern.test(item) || dairyPattern.test(item) || /miel/i.test(item)) return 'vegetarian'
  return 'vegan'
}

const inferAllergens = (item: string): string[] => {
  const values: string[] = []
  if (/blé|semoule|pain|galette|pâte|nouilles|frik|orge|boulgour|dioul|chapelure|msemen|rechta|trida|tlitli|berkoukes|kesra/i.test(item)) values.push('Gluten')
  if (eggPattern.test(item)) values.push('Œuf')
  if (/sardine|thon|poisson|anchois/i.test(item)) values.push('Poisson')
  if (/crevette/i.test(item)) values.push('Crustacés')
  if (molluskPattern.test(item)) values.push('Mollusques')
  if (dairyPattern.test(item)) values.push('Lait')
  if (/sésame/i.test(item)) values.push('Sésame')
  if (/arachide|cacahuète/i.test(item)) values.push('Arachides')
  if (nutPattern.test(item)) values.push('Fruits à coque')
  if (/céleri/i.test(item)) values.push('Céleri')
  return values
}

const makeVariants = (values: readonly VariantInput[]): readonly AlgerianVariant[] => values.map(([
  key, title, nativeTitle, romanizedTitle, mainIngredient, quantity = 320, unit = 'g',
]) => {
  const diet = inferDiet(mainIngredient)
  const action = meatPattern.test(mainIngredient)
    ? portionedMeatPattern.test(mainIngredient)
      ? `Répartir l’ingrédient principal (${mainIngredient}) dans la préparation, puis le cuire à cœur selon la technique indiquée.`
      : `Parer l’ingrédient principal (${mainIngredient}), le découper régulièrement puis le cuire à cœur avec la préparation selon la technique indiquée.`
    : seafoodPattern.test(mainIngredient) || molluskPattern.test(mainIngredient)
      ? readySeafoodPattern.test(mainIngredient)
        ? `Égoutter ou effeuiller l’ingrédient principal (${mainIngredient}), puis l’ajouter en fin de préparation sans prolonger sa cuisson.`
        : `Préparer soigneusement l’ingrédient principal (${mainIngredient}), puis l’ajouter au moment prévu afin de le cuire complètement sans l’assécher.`
      : eggPattern.test(mainIngredient)
        ? `Préparer l’ingrédient principal (${mainIngredient}), puis l’incorporer au moment prévu et poursuivre la cuisson jusqu’à la texture recherchée.`
        : unit === 'ml'
          ? `Mesurer précisément l’ingrédient principal (${mainIngredient}), puis l’incorporer progressivement pendant la préparation ou en finition.`
          : readyProducePattern.test(mainIngredient)
            ? `Préparer l’ingrédient principal (${mainIngredient}), puis l’ajouter en fin de préparation sans altérer sa texture.`
            : slowCookProducePattern.test(mainIngredient)
              ? `Rincer, parer ou tailler l’ingrédient principal (${mainIngredient}) selon sa nature, puis l’ajouter assez tôt pour obtenir une texture tendre.`
              : flourVariantPattern.test(mainIngredient)
                ? `Tamiser l’ingrédient principal (${mainIngredient}), puis l’incorporer progressivement afin de conserver une préparation homogène.`
                : cookingAromaticPattern.test(mainIngredient)
                  ? `Préparer l’ingrédient principal (${mainIngredient}), puis l’ajouter pendant la cuisson afin de diffuser son parfum sans le brûler.`
                  : unit === 'pièces'
                    ? `Préparer séparément l’ingrédient principal (${mainIngredient}), puis l’intégrer pendant la cuisson ou au dressage selon sa texture.`
                    : `Préparer l’ingrédient principal (${mainIngredient}), puis l’ajouter vers la fin de la préparation afin de préserver sa texture et son parfum.`
  return {
    key,
    title,
    nativeTitle,
    romanizedTitle,
    mainIngredient,
    ingredients: [ing(mainIngredient, quantity, unit)],
    action,
    diet,
    allergens: inferAllergens(mainIngredient),
    calories: diet === 'omnivore' ? 190 : diet === 'pescetarian' ? 145 : diet === 'vegetarian' ? 110 : 80,
    protein: diet === 'omnivore' ? 22 : diet === 'pescetarian' ? 19 : diet === 'vegetarian' ? 10 : 7,
  }
})

const family = (value: FamilyInput): AlgerianFamily => {
  const ingredientText = value.baseIngredients.map(({ item }) => item).join(' ')
  const miseEnPlaceItems = value.baseIngredients.slice(0, 3).map(({ item }) => item).join(', ')
  return {
    key: value.key,
    title: value.title,
    nativeTitle: value.nativeTitle,
    romanizedTitle: value.romanizedTitle,
    description: `${value.title} suit une préparation algérienne précise, fondée sur une cuisson attentive, des épices mesurées et une texture fidèle au plat familial.`,
    culturalNote: `${value.context} La composition varie avec les saisons, le terroir et les gestes transmis dans chaque foyer algérien.`,
    category: value.category,
    mealType: value.mealType,
    region: value.region,
    style: value.style,
    role: value.role ?? 'Repas complet',
    variants: value.variants,
    baseIngredients: value.baseIngredients,
    miseEnPlace: `Réunir les trois ingrédients de base suivants : ${miseEnPlaceItems}. Disposer ensuite les autres ingrédients déjà pesés dans leur ordre d’utilisation.`,
    technique: value.technique,
    service: value.mealType === 'breakfast'
      ? 'Présenter la préparation pour quatre personnes et la servir dès que sa température et sa texture sont agréables à la dégustation.'
      : (value.role ?? 'Repas complet') === 'Soupe'
        ? 'Répartir la préparation bien chaude dans quatre bols et servir aussitôt afin de conserver sa texture et ses parfums.'
        : 'Dresser la préparation dans un plat de partage chaud, répartir équitablement les éléments et servir aussitôt.',
    prepTime: value.prepTime ?? 22,
    cookTime: value.cookTime ?? 32,
    baseCalories: value.baseCalories ?? 310,
    baseProtein: value.baseProtein ?? 8,
    diet: value.diet ?? inferDiet(ingredientText),
    allergens: unique([...inferAllergens(ingredientText), ...(value.allergens ?? [])]),
    difficulty: value.difficulty ?? 'Facile',
    budget: value.budget ?? 'Petit',
    season: value.season ?? 'Toute l’année',
    batchable: value.batchable ?? true,
    leftoverFriendly: value.leftoverFriendly ?? true,
    familyScore: 4.7,
    tip: `Préparez et pesez tous les ingrédients de ${value.title} avant la cuisson : leur ajout dans le bon ordre garde le goût net et la texture précise.`,
    storage: value.storage ?? 'Conserver au réfrigérateur dans une boîte hermétique pendant deux jours et réchauffer une seule fois jusqu’à cœur.',
    emoji: value.emoji ?? '🍲',
    palette: ['#16705A', '#D4A248'],
  }
}

const breadVariants = makeVariants([
  ['nature', 'nature à l’huile d’olive', 'طبيعية بزيت الزيتون', 'tabiia bi-zit ez-zitoun', 'huile d’olive', 45, 'ml'],
  ['sanouj', 'aux graines de nigelle', 'بحبة البركة', 'bi-habbat el-baraka', 'graines de nigelle', 28, 'g'],
  ['jeldjlane', 'au sésame grillé', 'بالجلجلان المحمص', 'bil-jeldjlane el-mhammass', 'graines de sésame', 35, 'g'],
  ['zaatar', 'aux herbes et au thym', 'بالأعشاب والزعتر', 'bil-aachab wa zaatar', 'thym et herbes fraîches', 35, 'g'],
  ['zitoun', 'aux olives vertes', 'بالزيتون الأخضر', 'biz-zitoun el-akhdar', 'olives vertes', 180, 'g'],
  ['besla', 'aux oignons fondants', 'بالبصل', 'bil-besla', 'oignons fondants', 260, 'g'],
  ['felfel', 'aux poivrons grillés', 'بالفلفل المشوي', 'bil-felfel el-mchoui', 'poivrons grillés', 260, 'g'],
  ['jben', 'au fromage frais', 'بالجبن الطري', 'bil-jben et-tari', 'fromage frais', 220, 'g'],
  ['tmar', 'aux dattes de Tolga', 'بتمر طولقة', 'bi-tmar Tolga', 'dattes dénoyautées', 220, 'g'],
  ['chair', 'à l’orge', 'بالشعير', 'bich-chair', 'farine d’orge', 280, 'g'],
])

const sweetMorningVariants = makeVariants([
  ['asel', 'au miel', 'بالعسل', 'bil-asel', 'miel', 120, 'ml'],
  ['tmar', 'aux dattes', 'بالتمر', 'bit-tmar', 'dattes dénoyautées', 240, 'g'],
  ['zhar', 'à la fleur d’oranger', 'بماء الزهر', 'bi-ma ez-zhar', 'eau de fleur d’oranger', 45, 'ml'],
  ['qerfa', 'à la cannelle', 'بالقرفة', 'bil-qerfa', 'cannelle moulue', 12, 'g'],
  ['zbib', 'aux raisins secs', 'بالزبيب', 'biz-zbib', 'raisins secs', 180, 'g'],
  ['louz', 'aux amandes', 'باللوز', 'bil-louz', 'amandes grillées', 180, 'g'],
  ['jeldjlane', 'au sésame', 'بالجلجلان', 'bil-jeldjlane', 'graines de sésame', 90, 'g'],
  ['tin', 'aux figues sèches', 'بالتين المجفف', 'bit-tin el-mjafef', 'figues sèches', 220, 'g'],
  ['remmane', 'à la grenade', 'بالرمان', 'bir-remmane', 'graines de grenade', 220, 'g'],
  ['rob', 'au rob de dattes', 'برب التمر', 'bi-rob et-tmar', 'sirop de dattes', 100, 'ml'],
])

const vegetableVariants = makeVariants([
  ['tomate', 'aux tomates mûres', 'بالطماطم الناضجة', 'bit-tamatem en-nadja', 'tomates mûres'],
  ['felfel', 'aux poivrons doux', 'بالفلفل الحلو', 'bil-felfel el-helou', 'poivrons doux'],
  ['har', 'au piment fort', 'بالفلفل الحار', 'bil-felfel el-har', 'piments forts', 80, 'g'],
  ['besla', 'aux oignons', 'بالبصل', 'bil-besla', 'oignons'],
  ['qaraa', 'à la courgette', 'بالقرعة', 'bil-qaraa', 'courgettes'],
  ['batata', 'aux pommes de terre', 'بالبطاطا', 'bil-batata', 'pommes de terre'],
  ['hommos', 'aux pois chiches', 'بالحمص', 'bil-hommos', 'pois chiches cuits'],
  ['foul', 'aux fèves', 'بالفول', 'bil-foul', 'fèves fraîches'],
  ['bid', 'aux œufs', 'بالبيض', 'bil-bid', 'œufs', 4, 'pièces'],
  ['zitoun', 'aux olives', 'بالزيتون', 'biz-zitoun', 'olives vertes'],
])

const pulseVariants = makeVariants([
  ['hommos', 'aux pois chiches', 'بالحمص', 'bil-hommos', 'pois chiches secs'],
  ['adas', 'aux lentilles vertes', 'بالعدس الأخضر', 'bil-adas el-akhdar', 'lentilles vertes'],
  ['loubia', 'aux haricots blancs', 'باللوبيا البيضاء', 'bil-loubia el-bida', 'haricots blancs'],
  ['foul', 'aux fèves sèches', 'بالفول اليابس', 'bil-foul el-yabes', 'fèves sèches'],
  ['jelbana', 'aux petits pois', 'بالجلبانة', 'bil-jelbana', 'petits pois'],
  ['lablab', 'aux pois chiches noirs', 'بالحمص الأسود', 'bil-hommos el-aswad', 'pois chiches noirs'],
  ['qaraa', 'au potiron', 'بالقرع الأحمر', 'bil-qaraa el-hamra', 'potiron'],
  ['batata', 'aux pommes de terre', 'بالبطاطا', 'bil-batata', 'pommes de terre'],
  ['felfel', 'aux poivrons', 'بالفلفل', 'bil-felfel', 'poivrons rouges'],
  ['khodra', 'aux légumes de saison', 'بخضر الموسم', 'bi-khodret el-mawsim', 'légumes de saison'],
])

const couscousVariants = makeVariants([
  ['kharouf', 'à l’agneau', 'بلحم الخروف', 'bi-lham el-kharouf', 'épaule d’agneau'],
  ['djej', 'au poulet fermier', 'بالدجاج البلدي', 'bid-djej el-beldi', 'poulet fermier'],
  ['baqar', 'au bœuf', 'بلحم البقر', 'bi-lham el-baqar', 'bœuf à mijoter'],
  ['gueddid', 'au gueddid', 'بالقديد', 'bil-gueddid', 'viande séchée gueddid'],
  ['hout', 'au poisson du littoral', 'بالسمك', 'bil-hout', 'poisson blanc ferme'],
  ['khodra', 'aux sept légumes', 'بسبع خضر', 'bi-sabaa khodar', 'sept légumes de saison'],
  ['qaraa', 'au potiron', 'بالقرع الأحمر', 'bil-qaraa el-hamra', 'potiron'],
  ['foul', 'aux fèves printanières', 'بالفول الأخضر', 'bil-foul el-akhdar', 'fèves fraîches'],
  ['osbane', 'à l’osbane', 'بالعصبان', 'bil-osbane', 'osbane farci'],
  ['asmar', 'à l’orge du Sahara', 'بشعير الصحراء', 'bi-chair es-sahra', 'semoule d’orge', 650, 'g'],
])

const sauceVariants = makeVariants([
  ['kharouf', 'à l’agneau', 'بلحم الخروف', 'bi-lham el-kharouf', 'agneau en morceaux'],
  ['djej', 'au poulet', 'بالدجاج', 'bid-djej', 'poulet en morceaux'],
  ['baqar', 'au bœuf', 'بلحم البقر', 'bi-lham el-baqar', 'bœuf à mijoter'],
  ['kefta', 'aux boulettes de viande', 'بكويرات اللحم', 'bi-kouirat el-lham', 'boulettes de bœuf'],
  ['gueddid', 'à la viande séchée', 'بالقديد', 'bil-gueddid', 'viande séchée gueddid'],
  ['left', 'aux navets', 'باللفت', 'bil-left', 'navets'],
  ['hommos', 'aux pois chiches', 'بالحمص', 'bil-hommos', 'pois chiches cuits'],
  ['jelbana', 'aux petits pois', 'بالجلبانة', 'bil-jelbana', 'petits pois'],
  ['qaraa', 'au potiron', 'بالقرع الأحمر', 'bil-qaraa el-hamra', 'potiron'],
  ['khodra', 'aux légumes de saison', 'بخضر الموسم', 'bi-khodret el-mawsim', 'légumes de saison'],
])

const soupVariants = makeVariants([
  ['kharouf', 'à l’agneau', 'بلحم الخروف', 'bi-lham el-kharouf', 'agneau en dés'],
  ['djej', 'au poulet', 'بالدجاج', 'bid-djej', 'poulet effiloché'],
  ['baqar', 'au bœuf', 'بلحم البقر', 'bi-lham el-baqar', 'bœuf en dés'],
  ['kefta', 'aux petites boulettes', 'بكويرات اللحم', 'bi-kouirat el-lham', 'boulettes de bœuf'],
  ['hommos', 'aux pois chiches', 'بالحمص', 'bil-hommos', 'pois chiches cuits'],
  ['adas', 'aux lentilles', 'بالعدس', 'bil-adas', 'lentilles vertes'],
  ['foul', 'aux fèves', 'بالفول', 'bil-foul', 'fèves décortiquées'],
  ['khodra', 'aux légumes', 'بالخضر', 'bil-khodra', 'légumes de saison'],
  ['freekeh', 'au frik fumé', 'بالفريك المدخن', 'bil-frik el-mdekhen', 'frik fumé'],
  ['har', 'bien relevée', 'حارة', 'harra', 'piment rouge', 45, 'g'],
])

const garnishVariants = makeVariants([
  ['louz', 'aux amandes', 'باللوز', 'bil-louz', 'amandes émondées'],
  ['berqouq', 'aux pruneaux', 'بالبرقوق المجفف', 'bil-berqouq el-mjafef', 'pruneaux'],
  ['mechmech', 'aux abricots secs', 'بالمشمش المجفف', 'bil-mechmech el-mjafef', 'abricots secs'],
  ['zbib', 'aux raisins secs', 'بالزبيب', 'biz-zbib', 'raisins secs'],
  ['tmar', 'aux dattes', 'بالتمر', 'bit-tmar', 'dattes dénoyautées'],
  ['sfarjel', 'aux coings', 'بالسفرجل', 'bis-sfarjel', 'coings'],
  ['tuffah', 'aux pommes', 'بالتفاح', 'bit-tuffah', 'pommes fermes'],
  ['ijass', 'aux poires', 'بالإجاص', 'bil-ijass', 'poires fermes'],
  ['remmane', 'à la grenade', 'بالرمان', 'bir-remmane', 'graines de grenade'],
  ['qerfa', 'à la cannelle', 'بالقرفة', 'bil-qerfa', 'bâtons de cannelle', 18, 'g'],
])

const breakfastFamilies: AlgerianFamily[] = [
  family({
    key: 'kesra', title: 'Kesra, galette de semoule', nativeTitle: 'الكسرة', romanizedTitle: 'el-kesra', category: 'Galettes de semoule', mealType: 'breakfast', region: 'Constantinois et Hauts Plateaux', style: 'Petit-déjeuner au pain de tajine', role: 'Repas complet',
    context: 'Dans l’Est algérien, la kesra accompagne le lait fermenté, l’huile d’olive, les soupes et les plats en sauce; sa croûte se forme sur un tajine très chaud.',
    baseIngredients: ingredients(['semoule fine de blé dur', 700, 'g'], ['eau tiède', 360, 'ml'], ['huile d’olive', 55, 'ml'], ['sel fin', 10, 'g'], ['levure boulangère', 6, 'g'], ['graines de nigelle', 12, 'g']),
    technique: 'Sabler la semoule avec l’huile, hydrater sans détremper, laisser détendre puis cuire les disques sur le tajine en les retournant une seule fois.',
    variants: breadVariants, prepTime: 25, cookTime: 18, baseCalories: 315, baseProtein: 8, difficulty: 'Intermédiaire', emoji: '🫓',
  }),
  family({
    key: 'matlouh', title: 'Matlouh moelleux', nativeTitle: 'المطلوع', romanizedTitle: 'el-matloua', category: 'Pains levés à la semoule', mealType: 'breakfast', region: 'Toute l’Algérie', style: 'Petit-déjeuner au pain levé', role: 'Repas complet',
    context: 'Ce pain rond levé, aussi appelé khobz et-tajine selon les foyers, est cuit sur une plaque ou un tajine et sert à recueillir sauces et huile d’olive.',
    baseIngredients: ingredients(['semoule extra-fine', 620, 'g'], ['farine de blé', 180, 'g'], ['eau tiède', 500, 'ml'], ['levure boulangère', 12, 'g'], ['sel fin', 12, 'g'], ['huile d’olive', 25, 'ml']),
    technique: 'Pétrir jusqu’à obtenir une pâte souple et élastique, laisser lever, former des pains épais puis cuire lentement chaque face sans percer la mie.',
    variants: breadVariants, prepTime: 70, cookTime: 22, baseCalories: 320, baseProtein: 10, difficulty: 'Intermédiaire', emoji: '🍞',
  }),
  family({
    key: 'khobz-eddar', title: 'Khobz eddar, pain de maison', nativeTitle: 'خبز الدار', romanizedTitle: 'khobz ed-dar', category: 'Pains briochés algériens', mealType: 'breakfast', region: 'Nord et Est algériens', style: 'Petit-déjeuner familial de fête', role: 'Repas complet',
    context: 'Le « pain de la maison » est pétri à la semoule, enrichi et décoré de graines; il est particulièrement présent pendant le Ramadan et les réunions familiales.',
    baseIngredients: ingredients(['semoule extra-fine', 650, 'g'], ['farine de blé', 150, 'g'], ['lait tiède', 320, 'ml'], ['œufs', 2, 'pièces'], ['levure boulangère', 12, 'g'], ['graines de sésame', 30, 'g']),
    technique: 'Pétrir longuement la pâte enrichie, la laisser doubler de volume, façonner un disque, dorer à l’œuf puis cuire jusqu’à une mie légère.',
    variants: breadVariants, prepTime: 85, cookTime: 28, baseCalories: 350, baseProtein: 12, difficulty: 'Intermédiaire', emoji: '🍞',
  }),
  family({
    key: 'msemen', title: 'Msemen feuilleté', nativeTitle: 'المسمن', romanizedTitle: 'el-msemen', category: 'Crêpes feuilletées de semoule', mealType: 'breakfast', region: 'Toute l’Algérie', style: 'Petit-déjeuner cuit sur plaque', role: 'Repas complet',
    context: 'Ces carrés de pâte finement étirée et repliée sont servis chauds au petit-déjeuner ou au goûter, avec miel, huile d’olive ou une garniture salée.',
    baseIngredients: ingredients(['semoule extra-fine', 520, 'g'], ['farine de blé', 220, 'g'], ['eau tiède', 430, 'ml'], ['sel fin', 10, 'g'], ['huile neutre', 90, 'ml'], ['smen', 45, 'g']),
    technique: 'Pétrir une pâte extensible, laisser détendre les boules huilées, étirer très finement puis plier en carrés avant une cuisson vive sur plaque.',
    variants: breadVariants, prepTime: 55, cookTime: 24, baseCalories: 365, baseProtein: 9, difficulty: 'Intermédiaire', batchable: false, emoji: '🥞',
  }),
  family({
    key: 'mhajeb', title: 'Mhajeb farcis', nativeTitle: 'المحاجب', romanizedTitle: 'el-mhajeb', category: 'Crêpes de semoule farcies', mealType: 'breakfast', region: 'Hauts Plateaux et toute l’Algérie', style: 'Cuisine familiale et de rue',
    context: 'Le mhajeb enferme traditionnellement une fondue d’oignon, tomate et piment dans une pâte de semoule étirée; il se mange chaud, souvent sur le pouce.',
    baseIngredients: ingredients(['semoule extra-fine', 700, 'g'], ['eau tiède', 430, 'ml'], ['oignons', 500, 'g'], ['tomates', 600, 'g'], ['piments doux', 220, 'g'], ['huile d’olive', 75, 'ml']),
    technique: 'Compoter et refroidir complètement la farce, étirer la pâte huilée sans la déchirer, enfermer une fine couche puis cuire les deux faces sur plaque.',
    variants: vegetableVariants, prepTime: 60, cookTime: 35, baseCalories: 375, baseProtein: 9, difficulty: 'Intermédiaire', batchable: false, emoji: '🫓',
  }),
  family({
    key: 'baghrir', title: 'Baghrir aux mille trous', nativeTitle: 'البغرير', romanizedTitle: 'el-baghrir', category: 'Crêpes de semoule alvéolées', mealType: 'breakfast', region: 'Toute l’Algérie', style: 'Petit-déjeuner cuit sur une face', role: 'Repas complet',
    context: 'La pâte fermentée forme une multitude d’alvéoles pendant sa cuisson sur une seule face; celles-ci retiennent le miel, le beurre fondu ou le sirop servi dessus.',
    baseIngredients: ingredients(['semoule fine', 480, 'g'], ['farine de blé', 120, 'g'], ['eau tiède', 900, 'ml'], ['levure boulangère', 10, 'g'], ['levure chimique', 12, 'g'], ['sel fin', 6, 'g']),
    technique: 'Mixer une pâte fluide, la laisser fermenter brièvement puis verser sans étaler sur une poêle régulière; ne cuire que jusqu’à disparition de l’humidité.',
    variants: sweetMorningVariants, prepTime: 35, cookTime: 24, baseCalories: 275, baseProtein: 7, batchable: false, emoji: '🥞',
  }),
  family({
    key: 'sfenj', title: 'Sfenj, beignet levé', nativeTitle: 'السفنج', romanizedTitle: 'es-sfenj', category: 'Beignets traditionnels', mealType: 'breakfast', region: 'Alger, Oranie et villes du Nord', style: 'Petit-déjeuner de friture artisanale', role: 'Repas complet',
    context: 'Le sfenj est façonné en anneau avec une pâte très hydratée et frit à la demande; il accompagne volontiers café ou thé lorsqu’il est encore chaud.',
    baseIngredients: ingredients(['farine de blé', 760, 'g'], ['eau tiède', 560, 'ml'], ['levure boulangère', 12, 'g'], ['sel fin', 10, 'g'], ['huile de friture', 900, 'ml'], ['sucre', 30, 'g']),
    technique: 'Battre et replier la pâte humide pour développer son élasticité, laisser lever puis former chaque anneau avec les mains mouillées avant de frire.',
    variants: sweetMorningVariants, prepTime: 80, cookTime: 25, baseCalories: 390, baseProtein: 8, difficulty: 'Intermédiaire', batchable: false, leftoverFriendly: false, emoji: '🍩',
  }),
  family({
    key: 'harcha', title: 'Harcha de semoule', nativeTitle: 'الحرشة', romanizedTitle: 'el-harcha', category: 'Galettes sablées', mealType: 'breakfast', region: 'Ouest et Centre algériens', style: 'Petit-déjeuner de galette au tajine', role: 'Repas complet',
    context: 'Cette galette de semoule au beurre ou au smen est peu pétrie afin de garder une texture friable; elle se sert tiède avec miel, confiture ou lait.',
    baseIngredients: ingredients(['semoule moyenne', 650, 'g'], ['smen', 120, 'g'], ['lait', 260, 'ml'], ['sel fin', 8, 'g'], ['levure chimique', 10, 'g'], ['huile neutre', 25, 'ml']),
    technique: 'Sabler la semoule avec le gras, hydrater sans pétrir, laisser gonfler puis cuire un disque épais à feu modéré pour dorer sans dessécher.',
    variants: sweetMorningVariants, prepTime: 25, cookTime: 22, baseCalories: 370, baseProtein: 9, emoji: '🫓',
  }),
  family({
    key: 'tamina', title: 'Tamina à la semoule grillée', nativeTitle: 'الطمينة', romanizedTitle: 'et-tamina', category: 'Entremets de semoule au miel', mealType: 'breakfast', region: 'Algérois et Est algérien', style: 'Préparation cérémonielle énergétique', role: 'Repas complet',
    context: 'La tamina mêle semoule grillée, miel et beurre; elle est préparée notamment pour célébrer une naissance et lors de certaines fêtes religieuses.',
    baseIngredients: ingredients(['semoule moyenne', 520, 'g'], ['miel', 300, 'ml'], ['beurre', 180, 'g'], ['cannelle moulue', 12, 'g'], ['amandes', 80, 'g'], ['eau de fleur d’oranger', 30, 'ml']),
    technique: 'Torréfier la semoule à sec jusqu’à une teinte noisette, incorporer hors du feu le beurre et le miel tièdes puis lisser sans cuire à nouveau.',
    variants: sweetMorningVariants, prepTime: 15, cookTime: 18, baseCalories: 445, baseProtein: 9, leftoverFriendly: true, emoji: '🥣',
  }),
  family({
    key: 'bsissa', title: 'Bsissa aux céréales grillées', nativeTitle: 'البسيسة', romanizedTitle: 'el-bsissa', category: 'Mélanges de céréales torréfiées', mealType: 'breakfast', region: 'Est algérien et Aurès', style: 'Préparation sèche nourrissante', role: 'Repas complet',
    context: 'La bsissa repose sur des céréales et légumineuses torréfiées puis moulues, conservées sèches et liées au moment de manger avec huile, miel ou eau.',
    baseIngredients: ingredients(['farine d’orge grillée', 400, 'g'], ['blé grillé moulu', 240, 'g'], ['pois chiches grillés moulus', 160, 'g'], ['huile d’olive', 120, 'ml'], ['graines de coriandre', 18, 'g'], ['graines de fenouil', 14, 'g']),
    technique: 'Torréfier séparément chaque grain, moudre finement, tamiser et mélanger; n’humidifier que la portion servie afin de préserver la conservation.',
    variants: sweetMorningVariants, prepTime: 25, cookTime: 20, baseCalories: 400, baseProtein: 13, storage: 'Garder la poudre sèche un mois dans un bocal hermétique; conserver une préparation déjà liée deux jours au réfrigérateur.', emoji: '🥣',
  }),
  family({
    key: 'assida', title: 'Assida de semoule', nativeTitle: 'العصيدة', romanizedTitle: 'el-assida', category: 'Bouillies épaisses de céréales', mealType: 'breakfast', region: 'Est, Sud et Hauts Plateaux', style: 'Cuisine hivernale et cérémonielle', role: 'Repas complet',
    context: 'L’assida est une bouillie lisse de semoule ou de farine, travaillée à la cuillère puis servie chaude avec beurre, miel ou pâte de dattes.',
    baseIngredients: ingredients(['semoule fine', 430, 'g'], ['eau', 1200, 'ml'], ['sel fin', 6, 'g'], ['beurre', 90, 'g'], ['miel', 150, 'ml'], ['eau de fleur d’oranger', 25, 'ml']),
    technique: 'Verser la semoule en pluie dans l’eau frémissante, remuer constamment jusqu’à une masse lisse qui se détache puis creuser un puits de beurre.',
    variants: sweetMorningVariants, prepTime: 10, cookTime: 28, baseCalories: 355, baseProtein: 7, season: 'Hiver', batchable: false, emoji: '🥣',
  }),
  family({
    key: 'rouina', title: 'Rouina grillée', nativeTitle: 'الروينة', romanizedTitle: 'er-rouina', category: 'Farines grillées préparées', mealType: 'breakfast', region: 'Centre, Est et Sahara algériens', style: 'Réserve familiale de céréales', role: 'Repas complet',
    context: 'La rouina est une farine de grains torréfiés préparée à l’avance; elle devient rapidement une crème nourrissante avec eau, huile, lait ou miel.',
    baseIngredients: ingredients(['blé dur grillé moulu', 520, 'g'], ['orge grillée moulue', 180, 'g'], ['pois chiches grillés moulus', 120, 'g'], ['huile d’olive', 90, 'ml'], ['graines de fenouil', 12, 'g'], ['sel fin', 5, 'g']),
    technique: 'Torréfier sans brûler, refroidir complètement avant de moudre puis incorporer lentement le liquide choisi pour éviter tout grumeau.',
    variants: sweetMorningVariants, prepTime: 18, cookTime: 20, baseCalories: 390, baseProtein: 12, storage: 'Conserver le mélange sec quatre semaines à l’abri de l’humidité; réfrigérer deux jours seulement après hydratation.', emoji: '🥣',
  }),
  family({
    key: 'rfiss-constantinois', title: 'Rfiss constantinois', nativeTitle: 'الرفيس القسنطيني', romanizedTitle: 'rfiss el-qsentini', category: 'Galette émiettée aux dattes', mealType: 'breakfast', region: 'Constantine et Est algérien', style: 'Mets de fête à la semoule', role: 'Repas complet',
    context: 'Le rfiss constantinois associe galette de semoule émiettée, dattes ou miel et beurre; il accompagne fêtes, naissances et moments de convivialité.',
    baseIngredients: ingredients(['semoule moyenne', 620, 'g'], ['pâte de dattes', 320, 'g'], ['beurre', 170, 'g'], ['miel', 110, 'ml'], ['eau de fleur d’oranger', 35, 'ml'], ['cannelle moulue', 10, 'g']),
    technique: 'Cuire une galette friable, l’émietter encore tiède, la tamiser puis travailler rapidement avec dattes et beurre pour garder des grains distincts.',
    variants: sweetMorningVariants, prepTime: 35, cookTime: 28, baseCalories: 460, baseProtein: 8, difficulty: 'Intermédiaire', emoji: '🥣',
  }),
  family({
    key: 'chakchouka', title: 'Chakchouka algérienne', nativeTitle: 'الشكشوكة الجزائرية', romanizedTitle: 'ech-chakchouka el-djazairia', category: 'Poêlées de poivrons et tomates', mealType: 'breakfast', region: 'Toute l’Algérie', style: 'Cuisine de poêle familiale',
    context: 'Tomates, poivrons et oignons compotent dans l’huile d’olive avant l’ajout éventuel d’œufs; ce plat simple se mange volontiers avec du pain.',
    baseIngredients: ingredients(['tomates mûres', 850, 'g'], ['poivrons doux', 520, 'g'], ['oignons', 360, 'g'], ['huile d’olive', 70, 'ml'], ['ail', 30, 'g'], ['paprika', 15, 'g']),
    technique: 'Griller ou faire fondre les poivrons, réduire les tomates jusqu’à concentration de leur jus puis achever doucement la compotée sans l’assécher.',
    variants: vegetableVariants, prepTime: 20, cookTime: 32, baseCalories: 245, baseProtein: 7, batchable: true, emoji: '🍳',
  }),
  family({
    key: 'hmiss', title: 'Hmiss de poivrons grillés', nativeTitle: 'الحميس', romanizedTitle: 'el-hmiss', category: 'Salades chaudes de poivrons', mealType: 'breakfast', region: 'Constantinois et Est algérien', style: 'Petit-déjeuner de légumes grillés', role: 'Repas complet',
    context: 'Dans l’Est, le hmiss réunit poivrons grillés, tomates, ail et huile d’olive; il est pilé ou haché puis servi tiède avec une galette.',
    baseIngredients: ingredients(['poivrons verts', 700, 'g'], ['tomates mûres', 520, 'g'], ['ail', 35, 'g'], ['huile d’olive', 80, 'ml'], ['sel fin', 8, 'g'], ['piment rouge', 35, 'g']),
    technique: 'Noircir les peaux, enfermer les légumes pour les peler, égoutter puis concasser au couteau avant une courte réduction avec ail et huile.',
    variants: vegetableVariants, prepTime: 28, cookTime: 28, baseCalories: 220, baseProtein: 6, emoji: '🫑',
  }),
  family({
    key: 'doubara', title: 'Doubara de Biskra', nativeTitle: 'الدوبارة البسكرية', romanizedTitle: 'ed-doubara el-biskria', category: 'Ragoûts de légumineuses pimentés', mealType: 'breakfast', region: 'Biskra et Ziban', style: 'Cuisine populaire des oasis', role: 'Soupe',
    context: 'La doubara de Biskra associe pois chiches ou fèves à une dersa vive de tomate, ail, cumin, coriandre et piment, servie fumante avec du pain.',
    baseIngredients: ingredients(['pois chiches secs', 520, 'g'], ['tomates', 650, 'g'], ['ail', 45, 'g'], ['cumin moulu', 18, 'g'], ['coriandre fraîche', 70, 'g'], ['huile d’olive', 65, 'ml']),
    technique: 'Cuire les légumineuses jusqu’à tendreté, piler ail et épices, réduire la tomate puis réunir le tout sans écraser complètement les grains.',
    variants: pulseVariants, prepTime: 25, cookTime: 75, baseCalories: 340, baseProtein: 15, season: 'Hiver', emoji: '🥣',
  }),
  family({
    key: 'garantita', title: 'Garantita oranaise', nativeTitle: 'القرنطيطة الوهرانية', romanizedTitle: 'el-garantita el-wahrania', category: 'Flans de pois chiches', mealType: 'breakfast', region: 'Oran et Ouest algérien', style: 'Cuisine de rue populaire', role: 'Repas complet',
    context: 'À Oran, la garantita est un flan moelleux de farine de pois chiches vendu en parts, poudré de cumin et souvent glissé dans du pain.',
    baseIngredients: ingredients(['farine de pois chiches', 420, 'g'], ['eau', 1200, 'ml'], ['œufs', 3, 'pièces'], ['huile neutre', 90, 'ml'], ['cumin moulu', 16, 'g'], ['sel fin', 10, 'g']),
    technique: 'Délayer la farine sans grumeaux, laisser reposer l’appareil, incorporer l’œuf puis cuire assez chaud pour obtenir une surface dorée et un cœur tremblant.',
    variants: vegetableVariants, prepTime: 12, cookTime: 45, baseCalories: 315, baseProtein: 14, batchable: false, emoji: '🟨',
  }),
  family({
    key: 'foul', title: 'Foul à l’algérienne', nativeTitle: 'الفول على الطريقة الجزائرية', romanizedTitle: 'el-foul ala et-tariqa el-djazairia', category: 'Fèves mijotées', mealType: 'breakfast', region: 'Est et villes du Nord', style: 'Bol populaire de légumineuses', role: 'Soupe',
    context: 'Les fèves longuement cuites sont assaisonnées de cumin, ail, citron et huile d’olive; selon les villes, elles restent entières ou sont grossièrement écrasées.',
    baseIngredients: ingredients(['fèves sèches', 620, 'g'], ['eau', 1800, 'ml'], ['ail', 40, 'g'], ['cumin moulu', 18, 'g'], ['jus de citron', 75, 'ml'], ['huile d’olive', 70, 'ml'], ['sel fin', 8, 'g']),
    technique: 'Tremper puis cuire les fèves à frémissement jusqu’à tendreté, saler en fin de cuisson et assaisonner avec cumin, ail et citron juste avant de servir.',
    variants: pulseVariants, prepTime: 20, cookTime: 90, baseCalories: 330, baseProtein: 17, emoji: '🫘',
  }),
  family({
    key: 'mesfouf', title: 'Mesfouf algérien', nativeTitle: 'المسفوف الجزائري', romanizedTitle: 'el-mesfouf el-djazairi', category: 'Couscous légers du matin', mealType: 'breakfast', region: 'Kabylie, Constantinois et Sahara', style: 'Couscous sans sauce', role: 'Repas complet',
    context: 'Le mesfouf est une semoule cuite à la vapeur sans bouillon, servie avec raisins, dattes, grenade, fèves ou lait fermenté, notamment au shour du Ramadan.',
    baseIngredients: ingredients(['semoule de couscous fine', 700, 'g'], ['eau', 500, 'ml'], ['huile d’olive', 45, 'ml'], ['beurre', 70, 'g'], ['raisins secs', 180, 'g'], ['lben', 600, 'ml']),
    technique: 'Humidifier et rouler les grains, les cuire à la vapeur à plusieurs reprises puis les égrener soigneusement avec matière grasse avant la garniture.',
    variants: sweetMorningVariants, prepTime: 28, cookTime: 38, baseCalories: 380, baseProtein: 10, difficulty: 'Intermédiaire', emoji: '🍚',
  }),
  family({
    key: 'mchewcha', title: 'Mchewcha au miel', nativeTitle: 'المشوشة بالعسل', romanizedTitle: 'el-mchewcha bil-asel', category: 'Omelettes soufflées au miel', mealType: 'breakfast', region: 'Kabylie et Centre algérien', style: 'Préparation rapide à la poêle', role: 'Repas complet',
    context: 'La mchewcha est une omelette épaisse et soufflée, légèrement sucrée puis arrosée de miel; elle est servie chaude au petit-déjeuner ou après une naissance.',
    baseIngredients: ingredients(['œufs', 8, 'pièces'], ['farine de blé', 140, 'g'], ['semoule fine', 90, 'g'], ['miel', 140, 'ml'], ['huile neutre', 70, 'ml'], ['levure chimique', 8, 'g']),
    technique: 'Fouetter les œufs avec les poudres sans chasser toute l’air, cuire couvert à feu doux puis retourner brièvement avant d’imbiber de miel tiède.',
    variants: sweetMorningVariants, prepTime: 12, cookTime: 18, baseCalories: 365, baseProtein: 15, batchable: false, leftoverFriendly: false, emoji: '🍳',
  }),
]

const oliveTagineVariants = makeVariants([
  ['djej', 'au poulet', 'بالدجاج', 'bid-djej', 'poulet en morceaux'],
  ['kharouf', 'à l’agneau', 'بلحم الخروف', 'bi-lham el-kharouf', 'agneau en morceaux'],
  ['baqar', 'au bœuf', 'بلحم البقر', 'bi-lham el-baqar', 'bœuf à mijoter'],
  ['kefta', 'aux boulettes', 'بكويرات اللحم', 'bi-kouirat el-lham', 'boulettes de bœuf'],
  ['dinde', 'à la dinde', 'بالديك الرومي', 'bid-dik er-roumi', 'dinde en morceaux'],
  ['qarnoun', 'aux artichauts', 'بالقرنون', 'bil-qarnoun', 'fonds d’artichauts'],
  ['khizzou', 'aux carottes', 'بالجزر', 'bil-khizzou', 'carottes'],
  ['fitr', 'aux champignons', 'بالفطر', 'bil-fitr', 'champignons'],
  ['hamd', 'au citron confit', 'بالليمون المصير', 'bil-limoun el-msayyar', 'citron confit'],
  ['zitoun', 'aux olives violettes et vertes', 'بالزيتون الأخضر والبنفسجي', 'biz-zitoun el-akhdar wal-banafsaji', 'olives vertes et violettes'],
])

const sardineVariants = makeVariants([
  ['dersa', 'à la dersa d’ail et cumin', 'بالدرسة والثوم والكمون', 'bid-dersa wat-toum wal-kammoun', 'dersa à l’ail et au cumin'],
  ['maadnous', 'au persil', 'بالمعدنوس', 'bil-maadnous', 'persil frais'],
  ['qosbor', 'à la coriandre', 'بالقزبر', 'bil-qosbor', 'coriandre fraîche'],
  ['harissa', 'à la harissa', 'بالهريسة', 'bil-harissa', 'harissa algérienne'],
  ['limoun', 'au citron confit', 'بالليمون المصير', 'bil-limoun el-msayyar', 'citron confit'],
  ['zitoun', 'aux olives', 'بالزيتون', 'biz-zitoun', 'olives vertes'],
  ['roz', 'au riz et aux herbes', 'بالأرز والأعشاب', 'bir-rouz wal-aachab', 'riz aux herbes'],
  ['batata', 'à la pomme de terre', 'بالبطاطا', 'bil-batata', 'pommes de terre écrasées'],
  ['khobz', 'à la mie de pain persillée', 'بلب الخبز والمعدنوس', 'bi-loubb el-khobz wal-maadnous', 'mie de pain persillée'],
  ['felfel', 'au poivron rouge', 'بالفلفل الأحمر', 'bil-felfel el-ahmar', 'poivron rouge grillé'],
])

const bourekVariants = makeVariants([
  ['kefta', 'à la viande hachée', 'باللحم المفروم', 'bil-lham el-mafroum', 'bœuf haché'],
  ['djej', 'au poulet', 'بالدجاج', 'bid-djej', 'poulet effiloché'],
  ['thon', 'au thon', 'بالتونة', 'bit-touna', 'thon au naturel'],
  ['sardine', 'aux sardines', 'بالسردين', 'bis-sardine', 'sardines cuites'],
  ['batata', 'à la pomme de terre', 'بالبطاطا', 'bil-batata', 'pommes de terre écrasées'],
  ['sbanekh', 'aux épinards', 'بالسبانخ', 'bis-sbanekh', 'épinards'],
  ['jben', 'au fromage', 'بالجبن', 'bil-jben', 'fromage doux'],
  ['bid', 'à l’œuf coulant', 'بالبيض', 'bil-bid', 'œufs', 4, 'pièces'],
  ['fitr', 'aux champignons', 'بالفطر', 'bil-fitr', 'champignons'],
  ['crevette', 'aux crevettes', 'بالروبيان', 'bir-roubian', 'crevettes décortiquées'],
])

const lunchFamilies: AlgerianFamily[] = [
  family({
    key: 'couscous', title: 'Couscous algérien', nativeTitle: 'الكسكس الجزائري', romanizedTitle: 'el-kseksou el-djazairi', category: 'Couscous cuits à la vapeur', mealType: 'lunch', region: 'Toute l’Algérie', style: 'Cuisine familiale et cérémonielle',
    context: 'Plat de partage des vendredis, fêtes et grands passages de la vie, le couscous reflète chaque terroir par ses céréales, légumes, viandes et produits saisonniers.',
    baseIngredients: ingredients(['semoule de couscous moyenne', 800, 'g'], ['pois chiches trempés', 280, 'g'], ['oignons', 420, 'g'], ['tomates', 500, 'g'], ['carottes', 420, 'g'], ['courgettes', 420, 'g'], ['eau', 2500, 'ml']),
    technique: 'Rouler, humidifier et cuire les grains à la vapeur trois fois, en les égrenant entre chaque passage; cuire séparément un bouillon clair et parfumé.',
    variants: couscousVariants, prepTime: 45, cookTime: 85, baseCalories: 470, baseProtein: 13, difficulty: 'Intermédiaire', budget: 'Moyen', emoji: '🍲',
  }),
  family({
    key: 'rechta', title: 'Rechta algéroise', nativeTitle: 'الرشتة العاصمية', romanizedTitle: 'er-rechta el-assimia', category: 'Nouilles de semoule à la vapeur', mealType: 'lunch', region: 'Alger et Centre algérien', style: 'Cuisine citadine de fête',
    context: 'Les fines nouilles de rechta sont cuites à la vapeur puis servies avec une sauce blanche parfumée à la cannelle, traditionnellement au poulet, navets et pois chiches.',
    baseIngredients: ingredients(['rechta fraîche', 800, 'g'], ['poulet fermier', 900, 'g'], ['navets', 520, 'g'], ['pois chiches trempés', 240, 'g'], ['oignons', 320, 'g'], ['cannelle', 8, 'g'], ['eau', 1600, 'ml'], ['huile neutre', 30, 'ml']),
    technique: 'Séparer et huiler les nouilles, les cuire à la vapeur sans les tasser, puis les humecter de sauce blanche avant de dresser la garniture.',
    variants: sauceVariants, prepTime: 40, cookTime: 70, baseCalories: 485, baseProtein: 28, difficulty: 'Intermédiaire', budget: 'Moyen', emoji: '🍜',
  }),
  family({
    key: 'chakhchoukha', title: 'Chakhchoukha de l’Est', nativeTitle: 'الشخشوخة الشرقية', romanizedTitle: 'ech-chakhchoukha ech-charqia', category: 'Galettes émiettées en sauce', mealType: 'lunch', region: 'Biskra, M’Sila, Aurès et Constantinois', style: 'Cuisine des Hauts Plateaux',
    context: 'Des feuilles fines ou une galette de semoule sont déchirées puis imprégnées d’une sauce rouge aux pois chiches, légumes et viande, lors des fêtes et repas d’hiver.',
    baseIngredients: ingredients(['semoule fine', 700, 'g'], ['pois chiches trempés', 260, 'g'], ['tomates', 600, 'g'], ['oignons', 400, 'g'], ['piments', 120, 'g'], ['ras el hanout algérien', 16, 'g'], ['eau', 1800, 'ml']),
    technique: 'Cuire les galettes très fines, les déchirer régulièrement, les passer brièvement à la vapeur puis verser la sauce par petites quantités jusqu’à absorption.',
    variants: sauceVariants, prepTime: 55, cookTime: 80, baseCalories: 500, baseProtein: 14, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Hiver', emoji: '🍲',
  }),
  family({
    key: 'trida', title: 'Trida en carrés', nativeTitle: 'التريدة', romanizedTitle: 'et-trida', category: 'Pâtes carrées artisanales', mealType: 'lunch', region: 'Constantine, Annaba et Alger', style: 'Cuisine citadine de célébration',
    context: 'La pâte de semoule est abaissée et découpée en petits carrés, cuits à la vapeur puis servis avec une sauce blanche ou rouge selon les villes et les occasions.',
    baseIngredients: ingredients(['carrés de trida', 760, 'g'], ['pois chiches trempés', 240, 'g'], ['oignons', 360, 'g'], ['cannelle', 8, 'g'], ['poivre noir', 8, 'g'], ['smen', 55, 'g'], ['eau', 1500, 'ml'], ['huile neutre', 30, 'ml']),
    technique: 'Huiler et aérer les carrés, les passer plusieurs fois à la vapeur puis les arroser progressivement de sauce pour les attendrir sans les coller.',
    variants: sauceVariants, prepTime: 40, cookTime: 65, baseCalories: 465, baseProtein: 12, difficulty: 'Intermédiaire', budget: 'Moyen', emoji: '🍝',
  }),
  family({
    key: 'tlitli', title: 'Tlitli constantinois', nativeTitle: 'التليتلي القسنطيني', romanizedTitle: 'et-tlitli el-qsentini', category: 'Pâtes en grains de riz', mealType: 'lunch', region: 'Constantine et Est algérien', style: 'Cuisine citadine en sauce',
    context: 'Le tlitli utilise de petites pâtes en forme de grains, cuites à la vapeur et mêlées à une sauce parfumée, souvent servies avec poulet, boulettes et œufs.',
    baseIngredients: ingredients(['pâtes tlitli', 760, 'g'], ['pois chiches trempés', 240, 'g'], ['oignons', 360, 'g'], ['tomates', 420, 'g'], ['cannelle', 8, 'g'], ['smen', 55, 'g'], ['eau', 1400, 'ml'], ['huile neutre', 30, 'ml']),
    technique: 'Huiler les pâtes et les cuire à la vapeur, puis terminer leur cuisson dans une quantité mesurée de sauce jusqu’à ce que chaque grain soit tendre et séparé.',
    variants: sauceVariants, prepTime: 32, cookTime: 62, baseCalories: 470, baseProtein: 13, difficulty: 'Intermédiaire', emoji: '🍝',
  }),
  family({
    key: 'berkoukes', title: 'Berkoukes en gros grains', nativeTitle: 'البركوكس', romanizedTitle: 'el-berkoukes', category: 'Gros grains de semoule en bouillon', mealType: 'lunch', region: 'Hauts Plateaux, Kabylie et Sahara', style: 'Cuisine rustique hivernale', role: 'Soupe',
    context: 'Ces gros grains de semoule roulés à la main mijotent avec légumes, légumineuses et parfois gueddid; le plat est particulièrement apprécié par temps froid.',
    baseIngredients: ingredients(['grains de berkoukes', 700, 'g'], ['tomates', 520, 'g'], ['oignons', 380, 'g'], ['céleri', 140, 'g'], ['pois chiches trempés', 220, 'g'], ['coriandre fraîche', 70, 'g'], ['eau', 1800, 'ml']),
    technique: 'Construire le bouillon avant d’ajouter les grains rincés, puis remuer régulièrement à feu doux afin qu’ils gonflent sans accrocher au fond.',
    variants: sauceVariants, prepTime: 30, cookTime: 70, baseCalories: 420, baseProtein: 13, season: 'Hiver', emoji: '🥣',
  }),
  family({
    key: 'tikourbabine', title: 'Tikourbabine kabyles', nativeTitle: 'تيكوربابين القبائلية', romanizedTitle: 'tikourbabine el-qbaylia', category: 'Boulettes de semoule en sauce', mealType: 'lunch', region: 'Petite Kabylie et Béjaïa', style: 'Cuisine berbère mijotée',
    context: 'Les boulettes de semoule parfumées à la menthe et à la coriandre cuisent directement dans une sauce rouge aux légumes, parfois avec viande.',
    baseIngredients: ingredients(['semoule moyenne', 620, 'g'], ['tomates', 560, 'g'], ['oignons', 420, 'g'], ['menthe fraîche', 40, 'g'], ['coriandre fraîche', 70, 'g'], ['huile d’olive', 80, 'ml'], ['eau', 1600, 'ml']),
    technique: 'Humidifier la semoule avec herbes et un peu de sauce, serrer des boulettes régulières puis les pocher sans forte ébullition pour éviter qu’elles ne se défassent.',
    variants: sauceVariants, prepTime: 38, cookTime: 60, baseCalories: 430, baseProtein: 12, difficulty: 'Intermédiaire', season: 'Hiver', emoji: '🍲',
  }),
  family({
    key: 'chorba-frik', title: 'Chorba frik', nativeTitle: 'شربة الفريك', romanizedTitle: 'chorba frik', category: 'Soupes au blé vert concassé', mealType: 'lunch', region: 'Constantinois et toute l’Algérie', style: 'Soupe du Ramadan', role: 'Soupe',
    context: 'Le frik, blé vert grillé et concassé, épaissit cette soupe tomate aux herbes; elle ouvre traditionnellement de nombreuses tables de l’iftar.',
    baseIngredients: ingredients(['frik concassé', 260, 'g'], ['tomates', 650, 'g'], ['oignons', 360, 'g'], ['céleri', 160, 'g'], ['coriandre fraîche', 80, 'g'], ['pois chiches trempés', 220, 'g'], ['eau', 1800, 'ml']),
    technique: 'Faire revenir aromates et tomate, mouiller et cuire la garniture, puis verser le frik rincé en fin de parcours pour conserver ses grains souples.',
    variants: soupVariants, prepTime: 22, cookTime: 55, baseCalories: 330, baseProtein: 14, emoji: '🥣',
  }),
  family({
    key: 'harira-tlemcen', title: 'Harira de Tlemcen', nativeTitle: 'حريرة تلمسان', romanizedTitle: 'harira Tlemcen', category: 'Soupes liées aux légumes secs', mealType: 'lunch', region: 'Tlemcen et Ouest algérien', style: 'Soupe andalouse du Ramadan', role: 'Soupe',
    context: 'À Tlemcen, la harira combine tomate, légumes secs, céleri, coriandre et épices dans une soupe veloutée, servie notamment pendant le Ramadan.',
    baseIngredients: ingredients(['tomates', 700, 'g'], ['pois chiches trempés', 220, 'g'], ['lentilles', 180, 'g'], ['céleri', 160, 'g'], ['coriandre fraîche', 80, 'g'], ['farine de blé', 65, 'g'], ['eau', 1800, 'ml']),
    technique: 'Cuire longuement légumes secs et aromates, mixer seulement une partie puis lier avec une fine tadouira de farine sans rendre la soupe pâteuse.',
    variants: soupVariants, prepTime: 25, cookTime: 70, baseCalories: 345, baseProtein: 15, emoji: '🥣',
  }),
  family({
    key: 'dolma-qarnoun', title: 'Dolma qarnoun algéroise', nativeTitle: 'دولمة القرنون العاصمية', romanizedTitle: 'dolma qarnoun el-assimia', category: 'Artichauts farcis en sauce blanche', mealType: 'lunch', region: 'Alger et Centre algérien', style: 'Cuisine ottomane algérienne', role: 'Plat principal',
    context: 'Des fonds d’artichauts sont garnis de viande hachée puis mijotés avec pois chiches dans une sauce blanche citronnée et parfumée de cannelle.',
    baseIngredients: ingredients(['fonds d’artichauts', 12, 'pièces'], ['bœuf haché', 520, 'g'], ['pois chiches trempés', 220, 'g'], ['oignons', 320, 'g'], ['citron', 2, 'pièces'], ['cannelle', 7, 'g'], ['eau', 1000, 'ml']),
    technique: 'Citronner les artichauts, tasser une farce souple, les saisir face garnie puis les laisser mijoter dans une sauce courte sans les retourner.',
    variants: vegetableVariants, prepTime: 40, cookTime: 55, baseCalories: 410, baseProtein: 30, difficulty: 'Intermédiaire', budget: 'Moyen', emoji: '🫕',
  }),
  family({
    key: 'mtewem', title: 'Mtewem algérois', nativeTitle: 'المثوم العاصمي', romanizedTitle: 'el-mtewem el-assimi', category: 'Boulettes à l’ail', mealType: 'lunch', region: 'Alger et Centre algérien', style: 'Tajine de fête en sauce blanche ou rouge', role: 'Plat principal',
    context: 'Le nom du mtewem vient de l’ail abondant qui parfume viande et sauce; boulettes, morceaux d’agneau, pois chiches et amandes composent le plat de réception.',
    baseIngredients: ingredients(['bœuf haché', 650, 'g'], ['agneau en morceaux', 520, 'g'], ['pois chiches trempés', 220, 'g'], ['ail', 70, 'g'], ['amandes émondées', 120, 'g'], ['cannelle', 7, 'g'], ['eau', 1000, 'ml']),
    technique: 'Piler l’ail avec les épices, pétrir les boulettes sans les compacter, cuire d’abord la viande puis pocher les boulettes dans une sauce réduite.',
    variants: vegetableVariants, prepTime: 35, cookTime: 62, baseCalories: 510, baseProtein: 39, difficulty: 'Intermédiaire', budget: 'Généreux', emoji: '🫕',
  }),
  family({
    key: 'tajine-zitoune', title: 'Tajine zitoune', nativeTitle: 'طاجين الزيتون', romanizedTitle: 'tajine ez-zitoun', category: 'Tajines aux olives', mealType: 'lunch', region: 'Centre et Ouest algériens', style: 'Cuisine familiale en sauce', role: 'Plat principal',
    context: 'Poulet ou viande mijote avec carottes et olives dessalées dans une sauce claire, liée selon les foyers et relevée de citron en fin de cuisson.',
    baseIngredients: ingredients(['olives vertes', 520, 'g'], ['carottes', 480, 'g'], ['oignons', 360, 'g'], ['ail', 30, 'g'], ['citron', 2, 'pièces'], ['poivre noir', 8, 'g'], ['eau', 900, 'ml']),
    technique: 'Blanchir les olives plusieurs fois pour les dessaler, cuire la garniture principale dans la sauce puis ajouter olives et carottes sans prolonger inutilement.',
    variants: oliveTagineVariants, prepTime: 30, cookTime: 55, baseCalories: 360, baseProtein: 10, budget: 'Moyen', emoji: '🫒',
  }),
  family({
    key: 'lham-lahlou', title: 'Lham lahlou', nativeTitle: 'اللحم الحلو', romanizedTitle: 'el-lham el-lahlou', category: 'Tajines sucrés-salés aux fruits', mealType: 'lunch', region: 'Alger et villes du Nord', style: 'Cuisine de fête et du Ramadan', role: 'Plat principal',
    context: 'Ce « plat de viande douce » associe agneau, pruneaux, fruits secs, cannelle et sirop brillant; il est servi en petite portion lors des repas de fête.',
    baseIngredients: ingredients(['agneau en morceaux', 850, 'g'], ['pruneaux', 360, 'g'], ['abricots secs', 240, 'g'], ['sucre', 150, 'g'], ['cannelle', 12, 'g'], ['eau de fleur d’oranger', 35, 'ml'], ['eau', 500, 'ml']),
    technique: 'Colorer doucement la viande, construire un sirop parfumé puis pocher séparément les fruits afin qu’ils restent entiers avant l’assemblage final.',
    variants: garnishVariants, prepTime: 28, cookTime: 70, baseCalories: 535, baseProtein: 31, budget: 'Généreux', emoji: '🍑',
  }),
  family({
    key: 'chtitha-djej', title: 'Chtitha djej', nativeTitle: 'شطيطحة الدجاج', romanizedTitle: 'chtitha djej', category: 'Poulet en dersa rouge', mealType: 'lunch', region: 'Algérois et Centre algérien', style: 'Cuisine relevée en sauce courte', role: 'Plat principal',
    context: 'Le poulet mijote dans une dersa pilée d’ail, paprika, piment et épices, avec pois chiches; la sauce rouge reste courte et intensément parfumée.',
    baseIngredients: ingredients(['poulet en morceaux', 1200, 'g'], ['pois chiches trempés', 240, 'g'], ['ail', 65, 'g'], ['paprika', 22, 'g'], ['piment rouge', 12, 'g'], ['tomates', 420, 'g'], ['eau', 1000, 'ml']),
    technique: 'Piler la dersa, la faire revenir sans brûler, enrober le poulet puis mouiller modérément et réduire jusqu’à ce que la sauce nappe les morceaux.',
    variants: vegetableVariants, prepTime: 25, cookTime: 58, baseCalories: 445, baseProtein: 42, budget: 'Moyen', emoji: '🍗',
  }),
  family({
    key: 'kebda-mchermla', title: 'Kebda mchermla', nativeTitle: 'الكبدة المشرملة', romanizedTitle: 'el-kebda el-mchermla', category: 'Foie en chermoula', mealType: 'lunch', region: 'Nord algérien', style: 'Cuisine de poêle et d’abats', role: 'Plat principal',
    context: 'Le foie est saisi rapidement puis enrobé d’une chermoula à l’ail, cumin, paprika et vinaigre; la cuisson courte préserve une texture tendre.',
    baseIngredients: ingredients(['foie d’agneau', 850, 'g'], ['ail', 55, 'g'], ['cumin moulu', 16, 'g'], ['paprika', 18, 'g'], ['vinaigre', 50, 'ml'], ['huile d’olive', 65, 'ml']),
    technique: 'Sécher et saisir le foie par petites quantités, préparer la chermoula séparément puis réunir brièvement sans laisser les morceaux durcir.',
    variants: vegetableVariants, prepTime: 18, cookTime: 16, baseCalories: 365, baseProtein: 38, batchable: false, leftoverFriendly: false, emoji: '🍳',
  }),
  family({
    key: 'sardines-farcies', title: 'Sardines farcies à l’algérienne', nativeTitle: 'السردين المحشي على الطريقة الجزائرية', romanizedTitle: 'es-sardine el-mahchi ala et-tariqa el-djazairia', category: 'Poissons farcis du littoral', mealType: 'lunch', region: 'Alger, Oran, Jijel et littoral', style: 'Cuisine méditerranéenne en chermoula', role: 'Plat principal',
    context: 'Sur le littoral, les sardines ouvertes en portefeuille sont garnies d’herbes, ail et épices, puis poêlées, frites ou cuites dans une sauce tomate.',
    baseIngredients: ingredients(['sardines fraîches', 1000, 'g', 'ouvertes en portefeuille par le poissonnier'], ['ail', 45, 'g'], ['persil frais', 70, 'g'], ['coriandre fraîche', 60, 'g'], ['cumin moulu', 14, 'g'], ['jus de citron', 70, 'ml']),
    technique: 'Lever l’arête sans séparer les filets, éponger soigneusement, enfermer une fine farce entre deux poissons puis cuire sans multiplier les manipulations.',
    variants: sardineVariants, prepTime: 22, cookTime: 18, baseCalories: 380, baseProtein: 38, difficulty: 'Intermédiaire', batchable: false, emoji: '🐟',
  }),
  family({
    key: 'bourek-annabi', title: 'Bourek annabi', nativeTitle: 'البوراك العنابي', romanizedTitle: 'el-bourek el-annabi', category: 'Feuilles de dioul farcies', mealType: 'lunch', region: 'Annaba et Est algérien', style: 'Entrée généreuse du Ramadan', role: 'Plat principal',
    context: 'Le bourek d’Annaba se distingue par son grand format et une farce généreuse, souvent complétée d’un œuf, enfermée dans une feuille de dioul croustillante.',
    baseIngredients: ingredients(['feuilles de dioul', 12, 'pièces'], ['pommes de terre', 650, 'g'], ['oignons', 300, 'g'], ['persil frais', 70, 'g'], ['œufs', 6, 'pièces'], ['huile de friture', 900, 'ml']),
    technique: 'Égoutter et refroidir la farce, replier la feuille sans la percer, maintenir l’œuf au centre puis frire à température stable jusqu’à coloration uniforme.',
    variants: bourekVariants, prepTime: 38, cookTime: 24, baseCalories: 460, baseProtein: 17, difficulty: 'Intermédiaire', batchable: false, leftoverFriendly: false, emoji: '🥟',
  }),
  family({
    key: 'zviti', title: 'Zviti de Bou Saâda', nativeTitle: 'الزفيطي البوسعادي', romanizedTitle: 'ez-zviti el-bousaadi', category: 'Galette pilée au piment', mealType: 'lunch', region: 'Bou Saâda et M’Sila', style: 'Cuisine au mortier du Hodna', role: 'Repas complet',
    context: 'Une galette dure est pilée dans un grand mortier avec tomates, ail, coriandre et beaucoup de piment; le zviti se mange très chaud dans le plat en bois.',
    baseIngredients: ingredients(['kesra sèche', 650, 'g'], ['tomates mûres', 700, 'g'], ['piments forts', 180, 'g'], ['ail', 55, 'g'], ['coriandre fraîche', 80, 'g'], ['huile d’olive', 70, 'ml'], ['eau', 350, 'ml']),
    technique: 'Griller tomates et piments, les piler avec ail et coriandre, ajouter la galette cassée et un peu d’eau bouillante puis travailler jusqu’à homogénéité.',
    variants: vegetableVariants, prepTime: 18, cookTime: 20, baseCalories: 395, baseProtein: 10, batchable: false, leftoverFriendly: false, emoji: '🌶️',
  }),
  family({
    key: 'chtitha-batata', title: 'Chtitha batata', nativeTitle: 'شطيطحة البطاطا', romanizedTitle: 'chtitha batata', category: 'Pommes de terre en sauce rouge', mealType: 'lunch', region: 'Centre et Nord algériens', style: 'Cuisine familiale économique', role: 'Repas complet',
    context: 'Les pommes de terre mijotent dans une sauce rouge relevée par une dersa d’ail, cumin et paprika; le plat peut rester végétal ou recevoir viande et pois chiches.',
    baseIngredients: ingredients(['pommes de terre', 1200, 'g'], ['tomates', 550, 'g'], ['ail', 55, 'g'], ['paprika', 20, 'g'], ['cumin moulu', 14, 'g'], ['huile d’olive', 65, 'ml'], ['eau', 850, 'ml']),
    technique: 'Piler la dersa, la faire revenir doucement, ajouter les quartiers de pomme de terre puis mijoter avec peu d’eau pour obtenir une sauce courte.',
    variants: vegetableVariants, prepTime: 12, cookTime: 28, baseCalories: 330, baseProtein: 8, emoji: '🥔',
  }),
  family({
    key: 'tajine-el-khoukh', title: 'Tajine el khoukh', nativeTitle: 'طاجين الخوخ', romanizedTitle: 'tajine el-khoukh', category: 'Croquettes farcies en sauce blanche', mealType: 'lunch', region: 'Alger et Centre algérien', style: 'Cuisine citadine de réception', role: 'Plat principal',
    context: 'Malgré son nom de « tajine aux pêches », ce plat ne contient pas de fruit: des boules de pomme de terre cachent un cœur de viande et évoquent une pêche.',
    baseIngredients: ingredients(['pommes de terre', 1100, 'g'], ['bœuf haché', 560, 'g'], ['poulet en morceaux', 750, 'g'], ['pois chiches trempés', 220, 'g'], ['œufs', 3, 'pièces'], ['chapelure', 180, 'g'], ['eau', 1200, 'ml']),
    technique: 'Préparer une purée sèche, enfermer une boulette cuite dans chaque coque, paner et dorer puis servir autour du poulet en sauce blanche.',
    variants: vegetableVariants, prepTime: 55, cookTime: 55, baseCalories: 525, baseProtein: 36, difficulty: 'Intermédiaire', budget: 'Généreux', emoji: '🍑',
  }),
]

const allFamilies = [...breakfastFamilies, ...lunchFamilies]
const dietRank: Record<DietLevel, number> = { vegan: 0, vegetarian: 1, pescetarian: 2, omnivore: 3 }

const dietaryLabels = (familyDiet: DietLevel, variantDiet: DietLevel): string[] => {
  const diet = dietRank[familyDiet] >= dietRank[variantDiet] ? familyDiet : variantDiet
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

const buildRecipe = (spec: AlgerianFamily, selected: AlgerianVariant, index: number): AlgerianRecipe => {
  const title = `${spec.title} — ${selected.title}`
  const prepTime = spec.prepTime + (index % 3) * 2
  return {
    id: `dz-${String(index + 1).padStart(3, '0')}-${spec.key}-${selected.key}`,
    slug: `dz-${slugify(title)}`,
    country: 'DZ',
    region: spec.region,
    style: spec.style,
    role: spec.role,
    familyKey: `dz-${spec.key}`,
    title,
    nativeTitle: `${spec.nativeTitle} · ${selected.nativeTitle}`,
    romanizedTitle: `${spec.romanizedTitle} — ${selected.romanizedTitle}`,
    description: `${spec.description} La variante ${selected.title} conserve la méthode de référence tout en donnant une identité distincte à la garniture.`,
    culturalNote: spec.culturalNote,
    category: spec.category,
    mealTypes: [spec.mealType],
    prepTime,
    cookTime: spec.cookTime,
    totalTime: prepTime + spec.cookTime,
    difficulty: spec.difficulty,
    budget: spec.budget,
    servings: 4,
    ingredients: mergeIngredients([...spec.baseIngredients, ...selected.ingredients]),
    steps: [
      'Contrôler les quantités, réunir le matériel utile et ordonner tous les ingrédients avant de commencer la recette.',
      spec.miseEnPlace,
      selected.action,
      spec.technique,
      'Goûter la préparation, vérifier sa texture et son équilibre, puis ajuster uniquement avec les ingrédients déjà pesés si nécessaire.',
      spec.service,
    ],
    tags: unique(['Algérie', spec.region, spec.style, spec.category.toLowerCase(), selected.mainIngredient, spec.mealType === 'breakfast' ? 'petit-déjeuner' : 'déjeuner']),
    dietary: dietaryLabels(spec.diet, selected.diet),
    allergens: unique([...spec.allergens, ...selected.allergens]),
    season: spec.season,
    mainIngredient: selected.mainIngredient,
    calories: Math.min(950, spec.baseCalories + selected.calories + (index % 4) * 7),
    protein: Math.max(1, spec.baseProtein + selected.protein),
    familyScore: Math.max(4.2, Math.round((spec.familyScore - (index % 4) * 0.07) * 10) / 10),
    batchable: spec.batchable,
    bentoSafe: spec.mealType === 'lunch' && spec.role !== 'Soupe',
    leftoverFriendly: spec.leftoverFriendly,
    tip: spec.tip,
    storage: spec.storage,
    emoji: spec.emoji,
    palette: [...spec.palette],
  }
}

/** 20 familles du matin et 20 familles du midi, déclinées en dix recettes chacune. */
export const algerianBreakfastLunchRecipes: AlgerianRecipe[] = allFamilies.flatMap((spec, familyIndex) =>
  spec.variants.map((selected, variantIndex) => buildRecipe(spec, selected, familyIndex * 10 + variantIndex)),
)

const photoNoise = '-menu -logo -packaging -illustration -drawing -raw -uncooked -restaurant'

/** Requêtes Wikimedia anglaises explicites, une entrée stable pour chaque familyKey publié. */
export const algerianBreakfastLunchPhotoQueries = {
  'dz-kesra': [`Algerian kesra semolina flatbread ${photoNoise}`, `Kesra Algeria bread food ${photoNoise}`],
  'dz-matlouh': [`Algerian matlouh semolina bread ${photoNoise}`, `Matlouh Algeria flatbread ${photoNoise}`],
  'dz-khobz-eddar': [`Algerian khobz eddar homemade bread ${photoNoise}`, `Khobz dar Algeria sesame bread ${photoNoise}`],
  'dz-msemen': [`Algerian msemen square flatbread ${photoNoise}`, `Msemen Algeria pancake food ${photoNoise}`],
  'dz-mhajeb': [`Algerian mhajeb stuffed semolina flatbread ${photoNoise}`, `Mahjouba Algeria street food ${photoNoise}`],
  'dz-baghrir': [`Algerian baghrir thousand hole pancakes ${photoNoise}`, `Baghrir Algeria pancakes honey ${photoNoise}`],
  'dz-sfenj': [`Algerian sfenj ring doughnut ${photoNoise}`, `Sfenj Algeria fried dough food ${photoNoise}`],
  'dz-harcha': [`Algerian harcha semolina griddle bread ${photoNoise}`, `Harcha Algeria semolina cake ${photoNoise}`],
  'dz-tamina': [`Algerian tamina semolina honey dessert ${photoNoise}`, `Tamina Algeria birth celebration food ${photoNoise}`],
  'dz-bsissa': [`Algerian bsissa roasted cereal bowl ${photoNoise}`, `Bsissa Algeria food ${photoNoise}`],
  'dz-assida': [`Algerian assida semolina porridge ${photoNoise}`, `Asida Algeria food bowl ${photoNoise}`],
  'dz-rouina': [`Algerian rouina roasted wheat porridge ${photoNoise}`, `Rouina Algeria cereal food ${photoNoise}`],
  'dz-rfiss-constantinois': [`Algerian rfiss constantinois date semolina ${photoNoise}`, `Rfiss Constantine Algeria food ${photoNoise}`],
  'dz-chakchouka': [`Algerian chakchouka peppers tomatoes eggs ${photoNoise}`, `Chakchouka Algeria skillet food ${photoNoise}`],
  'dz-hmiss': [`Algerian hmiss grilled pepper salad ${photoNoise}`, `Hmiss Algeria food peppers ${photoNoise}`],
  'dz-doubara': [`Algerian doubara Biskra chickpea stew ${photoNoise}`, `Doubara Algeria spicy beans ${photoNoise}`],
  'dz-garantita': [`Algerian garantita Oran chickpea flan ${photoNoise}`, `Calentica Algeria street food ${photoNoise}`],
  'dz-foul': [`Algerian foul fava bean bowl ${photoNoise}`, `Algeria cooked fava beans cumin ${photoNoise}`],
  'dz-mesfouf': [`Algerian mesfouf sweet couscous ${photoNoise}`, `Mesfouf Algeria raisins dates ${photoNoise}`],
  'dz-mchewcha': [`Algerian mchewcha honey omelette ${photoNoise}`, `Mchewcha Algeria egg cake ${photoNoise}`],
  'dz-couscous': [`Algerian couscous vegetables lamb ${photoNoise}`, `Couscous Algeria traditional food ${photoNoise}`],
  'dz-rechta': [`Algerian rechta noodles chicken turnips ${photoNoise}`, `Rechta Algiers traditional food ${photoNoise}`],
  'dz-chakhchoukha': [`Algerian chakhchoukha flatbread stew ${photoNoise}`, `Chakhchoukha Biskra Algeria food ${photoNoise}`],
  'dz-trida': [`Algerian trida square pasta chicken ${photoNoise}`, `Trida Constantine Algeria food ${photoNoise}`],
  'dz-tlitli': [`Algerian tlitli pasta dish ${photoNoise}`, `Tlitli Constantine Algeria food ${photoNoise}`],
  'dz-berkoukes': [`Algerian berkoukes large couscous soup ${photoNoise}`, `Berkoukes Algeria winter food ${photoNoise}`],
  'dz-tikourbabine': [`Algerian tikourbabine semolina balls stew ${photoNoise}`, `Tikourbabine Kabyle food ${photoNoise}`],
  'dz-chorba-frik': [`Algerian chorba frik soup ${photoNoise}`, `Chorba frik Algeria Ramadan food ${photoNoise}`],
  'dz-harira-tlemcen': [`Algerian harira Tlemcen soup ${photoNoise}`, `Tlemcen harira Algeria food ${photoNoise}`],
  'dz-dolma-qarnoun': [`Algerian dolma qarnoun stuffed artichokes ${photoNoise}`, `Dolma artichoke Algeria food ${photoNoise}`],
  'dz-mtewem': [`Algerian mtewem meatballs garlic sauce ${photoNoise}`, `Mtewem Algiers traditional food ${photoNoise}`],
  'dz-tajine-zitoune': [`Algerian tajine zitoune chicken olives ${photoNoise}`, `Algeria olive tagine food ${photoNoise}`],
  'dz-lham-lahlou': [`Algerian lham lahlou lamb prunes ${photoNoise}`, `Lham hlou Algeria sweet meat tagine ${photoNoise}`],
  'dz-chtitha-djej': [`Algerian chtitha djedj chicken stew ${photoNoise}`, `Chtitha djej Algeria red sauce ${photoNoise}`],
  'dz-kebda-mchermla': [`Algerian kebda mchermla liver chermoula ${photoNoise}`, `Algeria spiced liver food ${photoNoise}`],
  'dz-sardines-farcies': [`Algerian stuffed sardines chermoula ${photoNoise}`, `Algeria sardines farcies food ${photoNoise}`],
  'dz-bourek-annabi': [`Algerian bourek Annabi pastry ${photoNoise}`, `Bourek Annaba Algeria food ${photoNoise}`],
  'dz-zviti': [`Algerian zviti Bou Saada spicy flatbread ${photoNoise}`, `Zviti Algeria wooden mortar food ${photoNoise}`],
  'dz-chtitha-batata': [`Algerian chtitha batata potato stew ${photoNoise}`, `Chtitha batata Algeria food ${photoNoise}`],
  'dz-tajine-el-khoukh': [`Algerian tajine el khoukh potato croquettes ${photoNoise}`, `Tajine khoukh Algiers food ${photoNoise}`],
} as const satisfies Record<string, readonly string[]>

const breakfastCount = algerianBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes[0] === 'breakfast').length
const lunchCount = algerianBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes[0] === 'lunch').length
const familyKeys = algerianBreakfastLunchRecipes.map((recipe) => recipe.familyKey)
const uniqueFields = [
  algerianBreakfastLunchRecipes.map((recipe) => recipe.id),
  algerianBreakfastLunchRecipes.map((recipe) => recipe.slug),
  algerianBreakfastLunchRecipes.map((recipe) => recipe.title),
  algerianBreakfastLunchRecipes.map((recipe) => recipe.nativeTitle),
  algerianBreakfastLunchRecipes.map((recipe) => recipe.romanizedTitle),
]

if (breakfastFamilies.length !== 20 || lunchFamilies.length !== 20
  || new Set(allFamilies.map((spec) => spec.key)).size !== 40
  || allFamilies.some((spec) => spec.variants.length !== 10)
  || algerianBreakfastLunchRecipes.length !== 400 || breakfastCount !== 200 || lunchCount !== 200) {
  throw new Error('Le catalogue algérien matin/midi doit contenir 40 familles de 10 variantes, réparties 200/200.')
}

if (!algerianBreakfastLunchRecipes.every((recipe, index) => recipe.id.startsWith(`dz-${String(index + 1).padStart(3, '0')}-`))
  || uniqueFields.some((values) => new Set(values).size !== 400)) {
  throw new Error('Les recettes algériennes matin/midi doivent couvrir dz-001 à dz-400 sans identifiant ni titre dupliqué.')
}

if (algerianBreakfastLunchRecipes.some((recipe) => recipe.country !== 'DZ'
  || !/^dz-/.test(recipe.slug) || !/^dz-/.test(recipe.familyKey)
  || !/[\u0600-\u06ff]/u.test(recipe.nativeTitle)
  || /[\u0600-\u06ff]/u.test(recipe.romanizedTitle)
  || recipe.description.length <= 80 || recipe.culturalNote.length <= 80
  || recipe.ingredients.length < 6
  || recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0)
  || recipe.steps.length < 5 || recipe.steps.some((step) => step.length <= 25)
  || recipe.totalTime !== recipe.prepTime + recipe.cookTime
  || recipe.calories <= 0 || recipe.protein <= 0 || recipe.dietary.length === 0
  || recipe.storage.length <= 25 || recipe.tip.length <= 25)) {
  throw new Error('Une recette algérienne matin/midi ne respecte pas les invariants de contenu détaillé.')
}

const semanticInstructionTerms: readonly {
  name: string
  stepPattern: RegExp
  ingredientPattern: RegExp
}[] = [
  { name: 'eau', stepPattern: /(?:^|[^\p{L}])eau(?:$|[^\p{L}])/iu, ingredientPattern: /(?:^|[^\p{L}])eau(?:$|[^\p{L}])/iu },
  { name: 'sel', stepPattern: /(?:^|[^\p{L}])(?:sel|saler|salé|salée|salés|salées)(?:$|[^\p{L}])/iu, ingredientPattern: /(?:^|[^\p{L}])sel(?:$|[^\p{L}])/iu },
  { name: 'œuf', stepPattern: /œuf|oeuf/iu, ingredientPattern: /œuf|oeuf/iu },
  { name: 'miel', stepPattern: /miel/iu, ingredientPattern: /miel/iu },
  { name: 'beurre', stepPattern: /beurre/iu, ingredientPattern: /beurre/iu },
  { name: 'huile', stepPattern: /huil/iu, ingredientPattern: /huil/iu },
  { name: 'semoule', stepPattern: /semoul/iu, ingredientPattern: /semoul/iu },
  { name: 'farine', stepPattern: /farin/iu, ingredientPattern: /farin/iu },
  { name: 'cumin', stepPattern: /cumin/iu, ingredientPattern: /cumin/iu },
  { name: 'paprika', stepPattern: /paprika/iu, ingredientPattern: /paprika/iu },
  { name: 'poivre', stepPattern: /poivre/iu, ingredientPattern: /poivre/iu },
  { name: 'citron', stepPattern: /citron/iu, ingredientPattern: /citron/iu },
  { name: 'tomate', stepPattern: /tomat/iu, ingredientPattern: /tomat/iu },
  { name: 'piment', stepPattern: /piment/iu, ingredientPattern: /piment/iu },
  { name: 'ail', stepPattern: /(?:^|[^\p{L}])ail(?:$|[^\p{L}])/iu, ingredientPattern: /(?:^|[^\p{L}])ail(?:$|[^\p{L}])/iu },
  { name: 'oignon', stepPattern: /oignon/iu, ingredientPattern: /oignon/iu },
  { name: 'pois chiches', stepPattern: /pois chiches/iu, ingredientPattern: /pois chiches/iu },
  { name: 'amande', stepPattern: /amande/iu, ingredientPattern: /amande/iu },
  { name: 'cannelle', stepPattern: /cannelle/iu, ingredientPattern: /cannelle/iu },
  { name: 'smen', stepPattern: /(?:^|[^\p{L}])smen(?:$|[^\p{L}])/iu, ingredientPattern: /(?:^|[^\p{L}])smen(?:$|[^\p{L}])/iu },
  { name: 'lait', stepPattern: /(?:^|[^\p{L}])lait(?:$|[^\p{L}])/iu, ingredientPattern: /(?:^|[^\p{L}])lait(?:$|[^\p{L}])/iu },
  { name: 'sésame', stepPattern: /sésame/iu, ingredientPattern: /sésame/iu },
  { name: 'nigelle', stepPattern: /nigelle/iu, ingredientPattern: /nigelle/iu },
  { name: 'sardine', stepPattern: /sardine/iu, ingredientPattern: /sardine/iu },
  { name: 'poulet', stepPattern: /poulet/iu, ingredientPattern: /poulet/iu },
  { name: 'olive', stepPattern: /olive/iu, ingredientPattern: /olive/iu },
  { name: 'carotte', stepPattern: /carotte/iu, ingredientPattern: /carotte/iu },
  { name: 'coriandre', stepPattern: /coriandre/iu, ingredientPattern: /coriandre/iu },
  { name: 'persil', stepPattern: /persil/iu, ingredientPattern: /persil/iu },
  { name: 'menthe', stepPattern: /menthe/iu, ingredientPattern: /menthe/iu },
  { name: 'viande', stepPattern: /viande/iu, ingredientPattern: /viande|bœuf|boeuf|agneau|mouton|veau|poulet|dinde/iu },
]

const unlistedInstructionIngredient = (recipe: AlgerianRecipe): string | undefined => {
  const stepText = recipe.steps.join(' ')
  const ingredientText = recipe.ingredients.map(({ item }) => item).join(' ')
  return semanticInstructionTerms.find(({ stepPattern, ingredientPattern }) =>
    stepPattern.test(stepText) && !ingredientPattern.test(ingredientText))?.name
}

const invalidInstructionRecipe = algerianBreakfastLunchRecipes.find((recipe) =>
  !recipe.ingredients.some(({ item }) => item.toLocaleLowerCase('fr') === recipe.mainIngredient.toLocaleLowerCase('fr'))
  || unlistedInstructionIngredient(recipe)
  || /peser la semoule, les légumes|rectifier le sel, le cumin|présenter les condiments/iu.test(recipe.steps.join(' ')))

if (invalidInstructionRecipe) {
  const term = unlistedInstructionIngredient(invalidInstructionRecipe)
  throw new Error(`Les étapes de ${invalidInstructionRecipe.id} mentionnent un ingrédient absent${term ? ` : ${term}` : ''}.`)
}

const familyCounts = new Map<string, number>()
for (const key of familyKeys) familyCounts.set(key, (familyCounts.get(key) ?? 0) + 1)
const photoKeys = Object.keys(algerianBreakfastLunchPhotoQueries)

if (familyCounts.size !== 40 || [...familyCounts.values()].some((count) => count !== 10)
  || photoKeys.length !== 40 || photoKeys.some((key) => !familyCounts.has(key))
  || [...familyCounts.keys()].some((key) => !algerianBreakfastLunchPhotoQueries[key as keyof typeof algerianBreakfastLunchPhotoQueries]?.length)
  || Object.values(algerianBreakfastLunchPhotoQueries).some((queries) => queries.some((query) => !query.includes('-menu')))) {
  throw new Error('Les 40 familles algériennes doivent avoir dix recettes et des requêtes Wikimedia anglaises explicites.')
}
