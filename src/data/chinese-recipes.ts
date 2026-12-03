import type { Budget, Difficulty, Ingredient, MealType, Recipe, Season } from '../types'

type CoreMeal = Extract<MealType, 'breakfast' | 'lunch'>
type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
type ChineseRecipe = Omit<Recipe, 'country'> & { country: 'CN' }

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

interface ChineseVariant {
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

interface ChineseFamily {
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
  variants: readonly ChineseVariant[]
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
  variants: readonly ChineseVariant[]
  description?: string
  miseEnPlace?: string
  service?: string
  tip?: string
  storage?: string
  diet?: DietLevel
  allergens?: string[]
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
  familyScore?: number
  emoji?: string
  palette?: [string, string]
}

const ing = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
})

const ingredients = (...values: IngredientInput[]): Ingredient[] => values.map((value) => ing(...value))
const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const inferDiet = (item: string): DietLevel => {
  if (/porc|poulet|bœuf|boeuf|canard|oie|agneau|mouton|chèvre|jambon|saucisse|foie|tripes|intestin|abats|lard|viande|gélatine animale/i.test(item)) return 'omnivore'
  if (/poisson|crevette|crabe|calamar|seiche|moule|huître|coquillage|pétoncle|anguille|carpe|bar|mérou|cabillaud|fruits de mer|sauce d.huître|bouillon de palourdes/i.test(item)) return 'pescetarian'
  if (/œuf|oeuf|lait|beurre|crème/i.test(item)) return 'vegetarian'
  return 'vegan'
}

const inferAllergens = (item: string): string[] => {
  const values: string[] = []
  if (/blé|farine|pain|nouilles aux œufs|seitan|gluten|youtiao|mantou|wonton|huntun|shaobing/i.test(item)) values.push('Gluten')
  if (/tofu|soja|doubanjiang|douchi|haricots noirs fermentés|tofu fermenté/i.test(item)) values.push('Soja')
  if (/œuf|oeuf/i.test(item)) values.push('Œuf')
  if (/poisson|carpe|bar|mérou|cabillaud|anguille/i.test(item)) values.push('Poisson')
  if (/crevette|crabe/i.test(item)) values.push('Crustacés')
  if (/calamar|seiche|moule|huître|coquillage|pétoncle|palourde/i.test(item)) values.push('Mollusques')
  if (/lait|beurre|crème/i.test(item)) values.push('Lait')
  if (/sésame/i.test(item)) values.push('Sésame')
  if (/arachide|cacahuète/i.test(item)) values.push('Arachides')
  if (/noix|amande|noisette|châtaigne/i.test(item)) values.push('Fruits à coque')
  if (/céleri/i.test(item)) values.push('Céleri')
  return values
}

const makeVariants = (values: readonly VariantInput[]): readonly ChineseVariant[] => values.map(([
  key, title, nativeTitle, romanizedTitle, mainIngredient, quantity = 320, unit = 'g',
]) => {
  const diet = inferDiet(mainIngredient)
  const protein = diet === 'omnivore' ? 22 : diet === 'pescetarian' ? 19 : diet === 'vegetarian' ? 10 : 7
  const calories = diet === 'omnivore' ? 190 : diet === 'pescetarian' ? 145 : diet === 'vegetarian' ? 110 : 80
  return {
    key,
    title,
    nativeTitle,
    romanizedTitle,
    mainIngredient,
    ingredients: [ing(mainIngredient, quantity, unit)],
    action: unit === 'ml'
      ? `Mesurer ${mainIngredient}, l’homogénéiser puis le réserver afin de maîtriser précisément son ajout à la préparation.`
      : unit === 'pièces'
        ? `Préparer ${mainIngredient} avec soin, contrôler chaque pièce puis la réserver séparément pour respecter sa cuisson.`
        : `Parer ${mainIngredient}, le détailler régulièrement puis le réserver séparément pour respecter sa texture et sa cuisson.`,
    diet,
    allergens: inferAllergens(mainIngredient),
    calories,
    protein,
  }
})

const family = (value: FamilyInput): ChineseFamily => {
  const ingredientText = value.baseIngredients.map(({ item }) => item).join(' ')
  return {
    key: value.key,
    title: value.title,
    nativeTitle: value.nativeTitle,
    romanizedTitle: value.romanizedTitle,
    description: value.description ?? `${value.title} met en valeur une préparation chinoise précise, construite autour de textures nettes, d’aromates frais et d’un assaisonnement mesuré.`,
    culturalNote: `${value.context} Les dosages, les garnitures et le service peuvent varier d’une ville à l’autre et selon les habitudes familiales.`,
    category: value.category,
    mealType: value.mealType,
    region: value.region,
    style: value.style,
    role: value.role ?? 'Repas complet',
    variants: value.variants,
    baseIngredients: value.baseIngredients,
    miseEnPlace: value.miseEnPlace ?? 'Laver, peser et tailler tous les ingrédients avant d’allumer le wok, le cuiseur vapeur ou le réchaud.',
    technique: value.technique,
    service: value.service ?? 'Dresser sans attendre, ajouter les aromates de finition puis présenter les condiments traditionnels séparément.',
    prepTime: value.prepTime ?? 20,
    cookTime: value.cookTime ?? 24,
    baseCalories: value.baseCalories ?? 320,
    baseProtein: value.baseProtein ?? 8,
    diet: value.diet ?? inferDiet(ingredientText),
    allergens: unique([...inferAllergens(ingredientText), ...(value.allergens ?? [])]),
    difficulty: value.difficulty ?? 'Facile',
    budget: value.budget ?? 'Petit',
    season: value.season ?? 'Toute l’année',
    batchable: value.batchable ?? true,
    leftoverFriendly: value.leftoverFriendly ?? true,
    familyScore: value.familyScore ?? 4.7,
    tip: value.tip ?? `Préparez tous les éléments de ${value.title} à l’avance : la justesse vient d’une cuisson courte et bien ordonnée.`,
    storage: value.storage ?? 'Conserver au réfrigérateur dans une boîte hermétique pendant deux jours et réchauffer une seule fois jusqu’à cœur.',
    emoji: value.emoji ?? '🥢',
    palette: value.palette ?? ['#B83A2D', '#D4A64A'],
  }
}

const everydayVariants = makeVariants([
  ['zhurou', 'au porc et cébettes', '猪肉大葱', 'zhūròu dàcōng', 'porc émincé et cébettes'],
  ['jirou', 'au poulet et gingembre', '姜香鸡肉', 'jiāngxiāng jīròu', 'poulet et gingembre'],
  ['niurou', 'au bœuf et poivre', '黑椒牛肉', 'hēijiāo niúròu', 'bœuf émincé au poivre'],
  ['xiaren', 'aux crevettes', '鲜虾仁', 'xiān xiārén', 'crevettes décortiquées'],
  ['yupian', 'au poisson blanc', '鲜鱼片', 'xiān yúpiàn', 'poisson blanc en lamelles'],
  ['jidan', 'aux œufs et ciboulette', '鸡蛋韭菜', 'jīdàn jiǔcài', 'œufs et ciboulette chinoise'],
  ['doufu', 'au tofu mariné', '卤豆腐', 'lǔ dòufu', 'tofu ferme mariné'],
  ['xianggu', 'aux shiitakés', '香菇', 'xiānggū', 'champignons shiitakés'],
  ['shicai', 'aux légumes de saison', '时令蔬菜', 'shílìng shūcài', 'légumes chinois de saison'],
  ['sanxian', 'aux trois délices', '素三鲜', 'sù sānxiān', 'tofu, champignons et pousses de bambou'],
])

const vegetableVariants = makeVariants([
  ['qingcai', 'au pak-choï', '青菜', 'qīngcài', 'pak-choï'],
  ['qiezi', 'à l’aubergine chinoise', '茄子', 'qiézi', 'aubergines chinoises'],
  ['xianggu', 'aux shiitakés', '香菇', 'xiānggū', 'champignons shiitakés'],
  ['doufu', 'au tofu ferme', '豆腐', 'dòufu', 'tofu ferme'],
  ['dongsun', 'aux pousses de bambou', '冬笋', 'dōngsǔn', 'pousses de bambou'],
  ['lianou', 'à la racine de lotus', '莲藕', 'lián’ǒu', 'racine de lotus'],
  ['tudou', 'à la pomme de terre', '土豆', 'tǔdòu', 'pommes de terre'],
  ['sijidou', 'aux haricots verts', '四季豆', 'sìjìdòu', 'haricots verts'],
  ['baicai', 'au chou chinois', '白菜', 'báicài', 'chou chinois'],
  ['muer', 'aux oreilles-de-Judas', '木耳', 'mù’ěr', 'champignons oreilles-de-Judas'],
])

const breakfastCoreFamilies: ChineseFamily[] = [
  family({
    key: 'zhou', title: 'Congee chinois soyeux', nativeTitle: '粥', romanizedTitle: 'zhōu', category: 'Bouillies de céréales', mealType: 'breakfast', region: 'Toute la Chine', style: 'Cuisine matinale familiale', role: 'Soupe',
    context: 'Le zhou accompagne le réveil dans de nombreuses provinces, tantôt très fluide au Sud, tantôt plus nourrissant au Nord.',
    baseIngredients: ingredients(['riz rond ou brisé', 280, 'g'], ['eau ou bouillon clair', 1600, 'ml'], ['gingembre frais', 25, 'g'], ['cébettes', 4, 'pièces'], ['huile de sésame', 18, 'ml'], ['poivre blanc', 3, 'g']),
    technique: 'Frémir le riz longuement, en remuant davantage en fin de cuisson, jusqu’à obtenir des grains ouverts dans une texture crémeuse.',
    prepTime: 12, cookTime: 48, baseCalories: 230, baseProtein: 5,
    variants: makeVariants([
      ['pidan-shourou', 'porc maigre et œuf centenaire', '皮蛋瘦肉', 'pídàn shòuròu', 'porc maigre et œuf centenaire'],
      ['xianggu-jirou', 'poulet aux shiitakés', '香菇鸡肉', 'xiānggū jīròu', 'poulet et champignons shiitakés'],
      ['shenggun-yupian', 'lamelles de poisson au gingembre', '生滚鱼片', 'shēnggǔn yúpiàn', 'filets de poisson blanc'],
      ['xianxia', 'crevettes fraîches', '鲜虾', 'xiānxiā', 'crevettes fraîches'],
      ['niurou-xiangcai', 'bœuf et coriandre', '牛肉香菜', 'niúròu xiāngcài', 'bœuf émincé'],
      ['paigu', 'petites côtes de porc', '排骨', 'páigǔ', 'côtes de porc'],
      ['fanshu', 'patate douce', '番薯', 'fānshǔ', 'patate douce'],
      ['nangua', 'courge douce', '南瓜', 'nánguā', 'courge chinoise'],
      ['xiaomi', 'millet jaune', '小米', 'xiǎomǐ', 'millet jaune'],
      ['babao', 'huit trésors', '八宝', 'bābǎo', 'haricots rouges, jujubes et graines de lotus'],
    ]),
  }),
  family({
    key: 'cifantuan', title: 'Rouleaux de riz gluant cifantuan', nativeTitle: '粢饭团', romanizedTitle: 'cīfàntuán', category: 'Riz gluant garni', mealType: 'breakfast', region: 'Shanghai et Jiangnan', style: 'Petit-déjeuner de rue',
    context: 'À Shanghai, le riz gluant chaud enveloppe traditionnellement un morceau de youtiao avec légumes conservés, sésame ou porc séché.',
    baseIngredients: ingredients(['riz gluant', 520, 'g'], ['youtiao', 4, 'pièces'], ['moutarde zhacai', 120, 'g'], ['graines de sésame', 35, 'g'], ['huile de sésame', 16, 'ml'], ['cébettes', 4, 'pièces']),
    technique: 'Étaler le riz vapeur sur un linge humide, répartir la garniture, serrer autour du youtiao puis rouler sans écraser les grains.',
    variants: everydayVariants, prepTime: 24, cookTime: 28, baseCalories: 350, baseProtein: 8,
  }),
  family({
    key: 'changfen', title: 'Rouleaux de riz vapeur changfen', nativeTitle: '肠粉', romanizedTitle: 'chángfěn', category: 'Feuilles de riz vapeur', mealType: 'breakfast', region: 'Guangdong', style: 'Petit-déjeuner cantonais',
    context: 'Dans le Guangdong, une pâte de riz très fluide est cuite en couche mince, roulée puis nappée d’une sauce soja douce et parfumée.',
    baseIngredients: ingredients(['farine de riz', 300, 'g'], ['fécule de blé', 80, 'g'], ['eau', 850, 'ml'], ['sauce soja claire', 65, 'ml'], ['huile neutre', 28, 'ml'], ['cébettes', 4, 'pièces']),
    technique: 'Huiler un plateau, verser une couche presque transparente, cuire à vapeur vive puis racler et rouler dès que la feuille devient translucide.',
    variants: everydayVariants, prepTime: 25, cookTime: 24, difficulty: 'Intermédiaire', batchable: false, leftoverFriendly: false,
  }),
  family({
    key: 'doufunao', title: 'Tofu soyeux doufunao', nativeTitle: '豆腐脑', romanizedTitle: 'dòufunǎo', category: 'Tofu frais assaisonné', mealType: 'breakfast', region: 'Toute la Chine', style: 'Cuisine matinale régionale', role: 'Soupe',
    context: 'Le doufunao se mange salé dans une grande partie du Nord et du Centre, tandis que certaines régions préfèrent une version doucement sucrée.',
    baseIngredients: ingredients(['tofu soyeux frais', 900, 'g'], ['bouillon végétal', 600, 'ml'], ['sauce soja claire', 45, 'ml'], ['vinaigre noir', 30, 'ml'], ['huile de sésame', 16, 'ml'], ['cébettes', 4, 'pièces']),
    technique: 'Prélever le tofu en larges pétales, le réchauffer sans le briser puis verser l’assaisonnement et la garniture juste avant le service.',
    variants: everydayVariants, prepTime: 14, cookTime: 12, baseCalories: 190, baseProtein: 13,
  }),
  family({
    key: 'hulatang', title: 'Soupe poivrée hulatang', nativeTitle: '胡辣汤', romanizedTitle: 'húlàtāng', category: 'Soupes épaissies épicées', mealType: 'breakfast', region: 'Henan', style: 'Petit-déjeuner du Henan', role: 'Soupe',
    context: 'Très populaire au Henan, cette soupe matinale combine poivre, aromates, gluten de blé et légumes dans un bouillon légèrement lié.',
    baseIngredients: ingredients(['bouillon clair', 1500, 'ml'], ['gluten de blé cuit', 220, 'g'], ['vermicelles de patate douce', 180, 'g'], ['poivre blanc', 8, 'g'], ['vinaigre noir', 45, 'ml'], ['coriandre fraîche', 35, 'g']),
    technique: 'Cuire séparément les éléments les plus fermes, les réunir dans le bouillon épicé puis lier avec une fécule délayée sans alourdir la soupe.',
    variants: everydayVariants, prepTime: 22, cookTime: 30, baseCalories: 270, baseProtein: 10,
  }),
  family({
    key: 'reganmian', title: 'Nouilles sèches chaudes de Wuhan', nativeTitle: '热干面', romanizedTitle: 'règānmiàn', category: 'Nouilles mélangées', mealType: 'breakfast', region: 'Wuhan, Hubei', style: 'Petit-déjeuner de Wuhan',
    context: 'Les reganmian sont précuites, huilées puis réchauffées avant d’être vivement mélangées à une sauce de sésame, des pickles et des cébettes.',
    baseIngredients: ingredients(['nouilles alcalines de blé', 700, 'g'], ['pâte de sésame', 120, 'g'], ['sauce soja claire', 55, 'ml'], ['vinaigre noir', 35, 'ml'], ['radis conservé', 120, 'g'], ['cébettes', 5, 'pièces']),
    technique: 'Précuire et huiler les nouilles, les replonger brièvement dans l’eau chaude puis les mélanger énergiquement avec la sauce détendue.',
    variants: everydayVariants, prepTime: 20, cookTime: 16, baseCalories: 390, baseProtein: 13, batchable: false,
  }),
  family({
    key: 'xiaoguo-mixian', title: 'Nouilles de riz xiaoguo', nativeTitle: '小锅米线', romanizedTitle: 'xiǎoguō mǐxiàn', category: 'Nouilles de riz en bouillon', mealType: 'breakfast', region: 'Yunnan', style: 'Cuisine populaire du Yunnan', role: 'Soupe',
    context: 'Au Yunnan, chaque petite casserole reçoit bouillon, nouilles de riz, légumes marinés et garniture avant d’être servie encore bouillonnante.',
    baseIngredients: ingredients(['nouilles de riz du Yunnan', 680, 'g'], ['bouillon clair', 1500, 'ml'], ['légumes marinés suancai', 180, 'g'], ['tomates', 320, 'g'], ['ciboulette chinoise', 80, 'g'], ['huile pimentée', 35, 'ml']),
    technique: 'Porter une petite casserole à vive ébullition, cuire la garniture puis les nouilles et ajuster l’acidité avant de servir directement.',
    variants: everydayVariants, prepTime: 20, cookTime: 22, baseCalories: 330, baseProtein: 9,
  }),
  family({
    key: 'lanzhou-niuroumian-zao', title: 'Nouilles au bouillon façon Lanzhou', nativeTitle: '兰州牛肉面', romanizedTitle: 'Lánzhōu niúròumiàn', category: 'Nouilles tirées en bouillon', mealType: 'breakfast', region: 'Gansu', style: 'Cuisine musulmane de Lanzhou', role: 'Soupe',
    context: 'À Lanzhou, ce bol matinal recherche un bouillon clair, du radis blanc, de la coriandre, une huile pimentée vive et des nouilles étirées.',
    baseIngredients: ingredients(['nouilles de blé fraîches', 720, 'g'], ['bouillon de bœuf clair', 1700, 'ml'], ['radis blanc', 360, 'g'], ['coriandre fraîche', 45, 'g'], ['cébettes', 5, 'pièces'], ['huile pimentée', 55, 'ml']),
    technique: 'Clarifier le bouillon, cuire le radis séparément, pocher les nouilles à la commande puis assembler le bol avec les aromates frais.',
    variants: everydayVariants, prepTime: 28, cookTime: 55, baseCalories: 380, baseProtein: 16,
  }),
  family({
    key: 'mantou-huajuan', title: 'Pains vapeur mantou et huajuan', nativeTitle: '馒头花卷', romanizedTitle: 'mántou huājuǎn', category: 'Pains vapeur', mealType: 'breakfast', region: 'Nord de la Chine', style: 'Cuisine familiale du Nord',
    context: 'Dans le Nord, mantou nature et huajuan torsadés remplacent souvent le riz et accompagnent lait de soja, œufs, légumes ou petites préparations salées.',
    baseIngredients: ingredients(['farine de blé', 650, 'g'], ['eau tiède', 350, 'ml'], ['levure boulangère', 8, 'g'], ['sucre', 16, 'g'], ['huile neutre', 20, 'ml'], ['sel fin', 6, 'g']),
    technique: 'Pétrir jusqu’à souplesse, laisser lever, façonner ou torsader les portions puis cuire à la vapeur et attendre avant de soulever le couvercle.',
    variants: vegetableVariants, prepTime: 35, cookTime: 18, baseCalories: 285, baseProtein: 8,
  }),
  family({
    key: 'jiucai-hezi', title: 'Chaussons jiucai hezi', nativeTitle: '韭菜盒子', romanizedTitle: 'jiǔcài hézi', category: 'Chaussons poêlés', mealType: 'breakfast', region: 'Nord-Est et Nord de la Chine', style: 'Cuisine familiale à la poêle',
    context: 'Ces chaussons plats du Nord enferment classiquement ciboulette chinoise, œuf et vermicelles avant une cuisson sèche qui rend la pâte croustillante.',
    baseIngredients: ingredients(['farine de blé', 560, 'g'], ['eau chaude', 310, 'ml'], ['ciboulette chinoise', 420, 'g'], ['vermicelles de patate douce', 150, 'g'], ['huile de sésame', 20, 'ml'], ['poivre blanc', 3, 'g']),
    technique: 'Préparer une pâte à l’eau chaude, refroidir totalement la farce, fermer en demi-lune puis dorer lentement les deux faces à couvert.',
    variants: everydayVariants, prepTime: 36, cookTime: 20, baseCalories: 315, baseProtein: 9,
  }),
  family({
    key: 'congyou-bing', title: 'Galettes aux cébettes congyou bing', nativeTitle: '葱油饼', romanizedTitle: 'cōngyóu bǐng', category: 'Galettes feuilletées', mealType: 'breakfast', region: 'Toute la Chine', style: 'Cuisine de rue et familiale',
    context: 'La pâte à l’eau chaude est roulée avec huile et cébettes, puis spiralée pour créer de fines couches croustillantes autour d’un cœur souple.',
    baseIngredients: ingredients(['farine de blé', 560, 'g'], ['eau chaude', 320, 'ml'], ['cébettes', 160, 'g'], ['huile neutre', 90, 'ml'], ['sel fin', 7, 'g'], ['poivre blanc', 3, 'g']),
    technique: 'Rouler la pâte huilée, la former en spirale, laisser détendre puis abaisser sans chasser les couches et cuire sur une poêle bien chaude.',
    variants: vegetableVariants, prepTime: 32, cookTime: 18, baseCalories: 320, baseProtein: 8,
  }),
]

const lunchFamilies: ChineseFamily[] = [
  family({
    key: 'chaofan', title: 'Riz sauté chinois au wok', nativeTitle: '炒饭', romanizedTitle: 'chǎofàn', category: 'Riz sautés', mealType: 'lunch', region: 'Toute la Chine', style: 'Cuisine familiale au wok',
    context: 'Le riz de la veille est séparé grain par grain dans un wok très chaud avec aromates, légumes et une garniture choisie.',
    baseIngredients: ingredients(['riz long cuit et refroidi', 900, 'g'], ['cébettes', 5, 'pièces'], ['petits pois', 180, 'g'], ['carottes', 180, 'g'], ['sauce soja claire', 45, 'ml'], ['huile neutre', 35, 'ml']),
    technique: 'Défaire le riz froid, saisir les éléments séparément puis les réunir à feu très vif en remuant jusqu’à ce que les grains soient secs et parfumés.',
    variants: everydayVariants, prepTime: 18, cookTime: 12, baseCalories: 370, baseProtein: 9,
  }),
  family({
    key: 'chaomian', title: 'Nouilles sautées chaomian', nativeTitle: '炒面', romanizedTitle: 'chǎomiàn', category: 'Nouilles sautées', mealType: 'lunch', region: 'Toute la Chine', style: 'Cuisine familiale au wok',
    context: 'Les nouilles précuites sont saisies avec légumes croquants et sauce courte, une préparation quotidienne déclinée dans de nombreuses régions.',
    baseIngredients: ingredients(['nouilles de blé fraîches', 760, 'g'], ['chou chinois', 360, 'g'], ['pousses de soja', 260, 'g'], ['carottes', 160, 'g'], ['sauce soja claire', 55, 'ml'], ['huile neutre', 35, 'ml']),
    technique: 'Égoutter et huiler légèrement les nouilles, saisir légumes et garniture, puis ajouter les nouilles et réduire la sauce sans les ramollir.',
    variants: everydayVariants, prepTime: 20, cookTime: 14, baseCalories: 380, baseProtein: 11,
  }),
  family({
    key: 'fanqie-jidan-gaifan', title: 'Riz à la tomate et aux œufs', nativeTitle: '番茄鸡蛋盖饭', romanizedTitle: 'fānqié jīdàn gàifàn', category: 'Riz nappés familiaux', mealType: 'lunch', region: 'Toute la Chine', style: 'Cuisine familiale',
    context: 'Tomate et œufs brouillés forment un classique domestique doux et acidulé, souvent versé directement sur un bol de riz chaud.',
    baseIngredients: ingredients(['riz cuit', 850, 'g'], ['tomates mûres', 760, 'g'], ['œufs', 8, 'pièces'], ['cébettes', 4, 'pièces'], ['sucre', 12, 'g'], ['huile neutre', 32, 'ml']),
    technique: 'Cuire les œufs juste pris, les retirer, compoter brièvement les tomates puis réunir le tout en conservant de gros morceaux moelleux.',
    variants: vegetableVariants, prepTime: 16, cookTime: 14, baseCalories: 360, baseProtein: 15,
  }),
  family({
    key: 'huiguorou', title: 'Porc deux fois cuit du Sichuan', nativeTitle: '回锅肉', romanizedTitle: 'huíguōròu', category: 'Sautés du Sichuan', mealType: 'lunch', region: 'Sichuan', style: 'Cuisine sichuanaise',
    context: 'Le huiguorou cuit d’abord le porc à l’eau avant de le trancher et de le remettre au wok avec doubanjiang, ail et légumes.',
    baseIngredients: ingredients(['poitrine de porc', 720, 'g'], ['doubanjiang', 55, 'g'], ['poireaux chinois', 320, 'g'], ['poivrons verts', 260, 'g'], ['douchi', 25, 'g'], ['huile neutre', 25, 'ml']),
    technique: 'Pocher puis refroidir la viande, la trancher finement, faire rendre son gras et torréfier les pâtes fermentées avant d’ajouter les légumes.',
    variants: vegetableVariants, prepTime: 25, cookTime: 28, baseCalories: 470, baseProtein: 26,
  }),
  family({
    key: 'disanxian', title: 'Trois délices de la terre', nativeTitle: '地三鲜', romanizedTitle: 'dì sān xiān', category: 'Légumes braisés', mealType: 'lunch', region: 'Nord-Est de la Chine', style: 'Cuisine du Dongbei',
    context: 'Aubergine, pomme de terre et poivron composent ce plat emblématique du Nord-Est, brillant et savoureux après une cuisson en deux temps.',
    baseIngredients: ingredients(['aubergines chinoises', 520, 'g'], ['pommes de terre', 480, 'g'], ['poivrons verts', 300, 'g'], ['ail', 35, 'g'], ['sauce soja claire', 45, 'ml'], ['fécule de maïs', 24, 'g']),
    technique: 'Dorer séparément les légumes selon leur temps de cuisson, préparer une sauce courte puis les enrober ensemble sans perdre leurs formes.',
    variants: vegetableVariants, prepTime: 22, cookTime: 22, baseCalories: 330, baseProtein: 7,
  }),
  family({
    key: 'ganbian-sijidou', title: 'Haricots verts sautés à sec', nativeTitle: '干煸四季豆', romanizedTitle: 'gānbiān sìjìdòu', category: 'Sautés à sec', mealType: 'lunch', region: 'Sichuan', style: 'Cuisine sichuanaise',
    context: 'La technique ganbian ride la peau des haricots avant de les parfumer avec ail, piment, poivre du Sichuan et légumes conservés.',
    baseIngredients: ingredients(['haricots verts', 760, 'g'], ['légumes yacai conservés', 80, 'g'], ['ail', 35, 'g'], ['piments séchés', 18, 'g'], ['poivre du Sichuan', 6, 'g'], ['huile neutre', 45, 'ml']),
    technique: 'Sécher parfaitement les haricots, les saisir jusqu’à ce que leur peau se plisse puis ajouter les aromates et remuer sans liquide.',
    variants: everydayVariants, prepTime: 18, cookTime: 18, baseCalories: 250, baseProtein: 8,
  }),
  family({
    key: 'hongshao-qiezi', title: 'Aubergines braisées hongshao', nativeTitle: '红烧茄子', romanizedTitle: 'hóngshāo qiézi', category: 'Braisés végétaux', mealType: 'lunch', region: 'Nord et Est de la Chine', style: 'Cuisine familiale rouge',
    context: 'Les aubergines sont dorées puis mijotées brièvement dans une sauce soja aromatique qui leur donne une surface brillante et un cœur fondant.',
    baseIngredients: ingredients(['aubergines chinoises', 820, 'g'], ['sauce soja claire', 45, 'ml'], ['sauce soja foncée', 16, 'ml'], ['ail', 35, 'g'], ['gingembre', 25, 'g'], ['sucre de roche', 18, 'g']),
    technique: 'Saler puis éponger les aubergines, les dorer à feu vif et terminer dans une sauce réduite qui doit les napper sans les noyer.',
    variants: everydayVariants, prepTime: 20, cookTime: 20, baseCalories: 290, baseProtein: 7,
  }),
  family({
    key: 'suancai-yu', title: 'Poisson aux légumes saumurés', nativeTitle: '酸菜鱼', romanizedTitle: 'suāncài yú', category: 'Poissons en bouillon pimenté', mealType: 'lunch', region: 'Sichuan et Chongqing', style: 'Cuisine sichuanaise', role: 'Soupe',
    context: 'Des lamelles de poisson juste pochées rencontrent la moutarde saumurée, le piment et un bouillon acidulé très apprécié dans le Sud-Ouest.',
    baseIngredients: ingredients(['filets de poisson blanc', 820, 'g'], ['moutarde chinoise saumurée', 420, 'g'], ['bouillon clair', 1100, 'ml'], ['gingembre', 35, 'g'], ['piments séchés', 20, 'g'], ['poivre du Sichuan', 7, 'g']),
    technique: 'Mariner les lamelles avec un peu de fécule, cuire la moutarde dans le bouillon puis pocher le poisson sans faire bouillir fortement.',
    variants: vegetableVariants, prepTime: 28, cookTime: 24, baseCalories: 300, baseProtein: 32,
  }),
  family({
    key: 'shizitou', title: 'Boulettes tête-de-lion', nativeTitle: '狮子头', romanizedTitle: 'shīzitóu', category: 'Boulettes braisées', mealType: 'lunch', region: 'Jiangsu et Huaiyang', style: 'Cuisine Huaiyang',
    context: 'Ces grosses boulettes moelleuses sont façonnées sans tasser la farce puis braisées lentement avec chou ou pak-choï dans un bouillon délicat.',
    baseIngredients: ingredients(['porc haché persillé', 760, 'g'], ['châtaignes d’eau', 180, 'g'], ['chou chinois', 520, 'g'], ['gingembre', 30, 'g'], ['sauce soja claire', 45, 'ml'], ['bouillon clair', 900, 'ml']),
    technique: 'Mélanger la farce dans un seul sens, façonner de grosses boulettes humides, les colorer puis les braiser doucement sous une couche de chou.',
    variants: vegetableVariants, prepTime: 30, cookTime: 55, baseCalories: 420, baseProtein: 29,
  }),
  family({
    key: 'xiaochao-rou', title: 'Petit sauté de porc du Hunan', nativeTitle: '小炒肉', romanizedTitle: 'xiǎochǎo ròu', category: 'Sautés pimentés', mealType: 'lunch', region: 'Hunan', style: 'Cuisine hunanaise',
    context: 'Le xiaochao rou associe fines tranches de porc, piments verts frais, ail et sauce fermentée dans une cuisson vive au wok.',
    baseIngredients: ingredients(['échine de porc', 680, 'g'], ['piments verts longs', 420, 'g'], ['ail', 40, 'g'], ['gingembre', 25, 'g'], ['sauce soja claire', 45, 'ml'], ['douchi', 25, 'g']),
    technique: 'Faire légèrement cloquer les piments, saisir la viande en petites quantités puis réunir le tout avec les aromates fermentés.',
    variants: vegetableVariants, prepTime: 20, cookTime: 14, baseCalories: 390, baseProtein: 30,
  }),
  family({
    key: 'dandan-mian', title: 'Nouilles dandan du Sichuan', nativeTitle: '担担面', romanizedTitle: 'dàndànmiàn', category: 'Nouilles épicées', mealType: 'lunch', region: 'Sichuan', style: 'Cuisine sichuanaise',
    context: 'Les dandanmian combinent nouilles, pâte de sésame, huile pimentée, poivre du Sichuan et yacai dans un bol intensément parfumé.',
    baseIngredients: ingredients(['nouilles de blé', 720, 'g'], ['pâte de sésame', 95, 'g'], ['huile pimentée', 70, 'ml'], ['yacai conservé', 85, 'g'], ['poivre du Sichuan', 7, 'g'], ['cébettes', 5, 'pièces']),
    technique: 'Préparer la sauce directement dans chaque bol, cuire les nouilles fermes, les égoutter soigneusement puis mélanger avant de garnir.',
    variants: everydayVariants, prepTime: 20, cookTime: 14, baseCalories: 420, baseProtein: 13,
  }),
  family({
    key: 'liangpi', title: 'Rubans liangpi du Shaanxi', nativeTitle: '凉皮', romanizedTitle: 'liángpí', category: 'Nouilles froides', mealType: 'lunch', region: 'Shaanxi', style: 'Cuisine de rue du Nord-Ouest',
    context: 'Les feuilles souples d’amidon sont coupées en rubans et assaisonnées avec vinaigre, ail, huile pimentée, concombre et parfois gluten vapeur.',
    baseIngredients: ingredients(['liangpi de blé ou de riz', 760, 'g'], ['concombre', 360, 'g'], ['vinaigre noir', 70, 'ml'], ['huile pimentée', 60, 'ml'], ['ail', 35, 'g'], ['graines de sésame', 28, 'g']),
    technique: 'Séparer les rubans sans les casser, préparer une sauce vive, mélanger rapidement puis laisser reposer seulement quelques minutes.',
    variants: everydayVariants, prepTime: 24, cookTime: 10, baseCalories: 340, baseProtein: 9, season: 'Été', batchable: false,
  }),
  family({
    key: 'yuntun-mian', title: 'Nouilles aux wontons cantonais', nativeTitle: '云吞面', romanizedTitle: 'yúntūn miàn', category: 'Soupes de nouilles', mealType: 'lunch', region: 'Guangdong et Hong Kong', style: 'Cuisine cantonaise', role: 'Soupe',
    context: 'Un bouillon clair, des nouilles fines et élastiques et de petits wontons composent ce repas cantonais servi aussi bien à midi que tard le soir.',
    baseIngredients: ingredients(['nouilles fines aux œufs', 640, 'g'], ['feuilles de wonton', 420, 'g'], ['bouillon clair', 1600, 'ml'], ['pak-choï', 320, 'g'], ['gingembre', 25, 'g'], ['cébettes', 4, 'pièces']),
    technique: 'Façonner de petits wontons, les pocher séparément, cuire les nouilles très brièvement puis assembler dans un bouillon brûlant.',
    variants: everydayVariants, prepTime: 35, cookTime: 18, baseCalories: 360, baseProtein: 14,
  }),
  family({
    key: 'chaoshan-niurouwan', title: 'Soupe de boulettes de Chaoshan', nativeTitle: '潮汕牛肉丸汤', romanizedTitle: 'Cháoshàn niúròuwán tāng', category: 'Soupes de boulettes', mealType: 'lunch', region: 'Chaoshan, Guangdong', style: 'Cuisine teochew', role: 'Soupe',
    context: 'Les boulettes de bœuf de Chaoshan sont longuement travaillées pour obtenir leur rebond caractéristique puis servies dans un bouillon clair.',
    baseIngredients: ingredients(['bœuf maigre', 760, 'g'], ['bouillon de bœuf clair', 1500, 'ml'], ['fécule de tapioca', 55, 'g'], ['céleri chinois', 65, 'g'], ['ail frit', 35, 'g'], ['poivre blanc', 4, 'g']),
    technique: 'Piler ou mixer la viande très froide jusqu’à liaison, pocher les boulettes sous le frémissement puis les finir dans le bouillon assaisonné.',
    variants: vegetableVariants, prepTime: 35, cookTime: 28, difficulty: 'Intermédiaire', baseCalories: 320, baseProtein: 34,
  }),
  family({
    key: 'yangrou-paomo', title: 'Pain émietté au bouillon d’agneau', nativeTitle: '羊肉泡馍', romanizedTitle: 'yángròu pàomó', category: 'Soupes de pain', mealType: 'lunch', region: 'Xi’an, Shaanxi', style: 'Cuisine musulmane du Nord-Ouest', role: 'Soupe',
    context: 'À Xi’an, le convive émiette un pain dense avant qu’il soit recuit dans un bouillon d’agneau avec vermicelles, aromates et condiments.',
    baseIngredients: ingredients(['épaule d’agneau', 850, 'g'], ['pains mo', 4, 'pièces'], ['bouillon clair', 1700, 'ml'], ['vermicelles de patate douce', 180, 'g'], ['coriandre fraîche', 45, 'g'], ['ail mariné', 80, 'g']),
    technique: 'Mijoter et dégraisser le bouillon, émietter finement le pain, le recuire à la commande puis ajouter viande et vermicelles.',
    variants: vegetableVariants, prepTime: 30, cookTime: 80, baseCalories: 450, baseProtein: 31,
  }),
  family({
    key: 'mushu-rou', title: 'Sauté mou shu familial', nativeTitle: '木须肉', romanizedTitle: 'mùxū ròu', category: 'Sautés aux œufs', mealType: 'lunch', region: 'Nord de la Chine', style: 'Cuisine familiale du Nord',
    context: 'Porc, œufs, oreilles-de-Judas et fleurs de lys séchées forment un sauté tendre et coloré, connu comme plat domestique du Nord.',
    baseIngredients: ingredients(['porc maigre', 560, 'g'], ['œufs', 6, 'pièces'], ['oreilles-de-Judas', 45, 'g'], ['fleurs de lys séchées', 45, 'g'], ['concombre', 320, 'g'], ['sauce soja claire', 45, 'ml']),
    technique: 'Réhydrater les végétaux, cuire les œufs séparément puis saisir la viande et réunir tous les éléments sans prolonger la cuisson.',
    variants: vegetableVariants, prepTime: 25, cookTime: 16, baseCalories: 360, baseProtein: 28,
  }),
  family({
    key: 'shuijiao', title: 'Raviolis bouillis shuijiao', nativeTitle: '水饺', romanizedTitle: 'shuǐjiǎo', category: 'Raviolis bouillis', mealType: 'lunch', region: 'Nord de la Chine', style: 'Cuisine familiale du Nord',
    context: 'Les shuijiao sont préparés en famille, particulièrement dans le Nord, puis bouillis jusqu’à une enveloppe souple autour d’une farce juteuse.',
    baseIngredients: ingredients(['farine de blé', 620, 'g'], ['eau', 330, 'ml'], ['chou chinois', 420, 'g'], ['gingembre', 30, 'g'], ['cébettes', 5, 'pièces'], ['vinaigre noir', 90, 'ml']),
    technique: 'Pétrir une pâte ferme, étaler des disques fins au bord, enfermer la farce froide puis bouillir en plusieurs reprises sans percer.',
    variants: everydayVariants, prepTime: 48, cookTime: 16, difficulty: 'Intermédiaire', baseCalories: 330, baseProtein: 10,
  }),
  family({
    key: 'ganchaoniuhe', title: 'Hefen sautées au bœuf', nativeTitle: '干炒牛河', romanizedTitle: 'gānchǎo niúhé', category: 'Nouilles de riz sautées', mealType: 'lunch', region: 'Guangdong', style: 'Cuisine cantonaise au wok',
    context: 'Le ganchaoniuhe met à l’épreuve le wok hei : larges nouilles de riz, bœuf, ciboule et pousses de soja doivent rester secs et parfumés.',
    baseIngredients: ingredients(['nouilles hefen fraîches', 800, 'g'], ['bœuf en fines tranches', 560, 'g'], ['pousses de soja', 320, 'g'], ['ciboule chinoise', 120, 'g'], ['sauce soja claire', 45, 'ml'], ['sauce soja foncée', 16, 'ml']),
    technique: 'Séparer les nouilles à température ambiante, saisir la viande, puis sauter les hefen par petites portions sans les briser.',
    variants: vegetableVariants, prepTime: 22, cookTime: 12, difficulty: 'Intermédiaire', baseCalories: 410, baseProtein: 27,
  }),
  family({
    key: 'koushui-ji', title: 'Poulet froid koushui ji', nativeTitle: '口水鸡', romanizedTitle: 'kǒushuǐ jī', category: 'Volailles froides pimentées', mealType: 'lunch', region: 'Sichuan', style: 'Cuisine froide sichuanaise',
    context: 'Le poulet poché et refroidi est nappé d’une sauce parfumée au piment, poivre du Sichuan, sésame, vinaigre et ail.',
    baseIngredients: ingredients(['poulet entier ou cuisses', 1100, 'g'], ['huile pimentée', 80, 'ml'], ['vinaigre noir', 45, 'ml'], ['pâte de sésame', 45, 'g'], ['poivre du Sichuan', 7, 'g'], ['cébettes', 5, 'pièces']),
    technique: 'Pocher doucement le poulet, le laisser reposer dans son bouillon, le refroidir puis verser la sauce seulement avant le service.',
    variants: vegetableVariants, prepTime: 25, cookTime: 32, baseCalories: 390, baseProtein: 36,
  }),
  family({
    key: 'mala-xiangguo', title: 'Wok parfumé mala xiangguo', nativeTitle: '麻辣香锅', romanizedTitle: 'málà xiāngguō', category: 'Woks málà composés', mealType: 'lunch', region: 'Sichuan et Chongqing', style: 'Cuisine málà contemporaine',
    context: 'Ce wok sans bouillon permet de choisir légumes, tofu et protéines avant de les enrober d’une base aromatique pimentée et engourdissante.',
    baseIngredients: ingredients(['racine de lotus', 280, 'g'], ['chou chinois', 360, 'g'], ['tofu ferme', 320, 'g'], ['pâte de piment doubanjiang', 65, 'g'], ['poivre du Sichuan', 8, 'g'], ['ail', 40, 'g']),
    technique: 'Blanchir chaque ingrédient selon sa fermeté, torréfier la base aromatique puis tout sauter à feu vif jusqu’à enrobage uniforme.',
    variants: everydayVariants, prepTime: 32, cookTime: 20, baseCalories: 390, baseProtein: 17,
  }),
]

const breakfastExtendedFamilies: ChineseFamily[] = [
  family({
    key: 'doujiang-youtiao', title: 'Doujiang et youtiao du matin', nativeTitle: '豆浆油条', romanizedTitle: 'dòujiāng yóutiáo', category: 'Lait de soja et beignets', mealType: 'breakfast', region: 'Toute la Chine', style: 'Échoppe matinale',
    context: 'Le duo lait de soja et bâtonnets frits se vend dès l’aube; le doujiang est sucré dans certains foyers et salé dans la tradition shanghaienne.',
    baseIngredients: ingredients(['graines de soja jaunes', 260, 'g'], ['eau', 1500, 'ml'], ['farine de blé', 500, 'g'], ['levure chimique', 8, 'g'], ['huile de friture', 900, 'ml'], ['sel fin', 7, 'g']),
    technique: 'Mixer puis filtrer le soja, cuire le lait à frémissement et frire les bandes de pâte étirées dans une huile à température stable.',
    prepTime: 30, cookTime: 25, difficulty: 'Intermédiaire', batchable: false, leftoverFriendly: false, baseCalories: 340, baseProtein: 14,
    storage: 'Boire le lait de soja dans les vingt-quatre heures et consommer les youtiao le jour même, réchauffés brièvement au four.',
    variants: makeVariants([
      ['tiandoujiang', 'lait de soja légèrement sucré', '甜豆浆', 'tián dòujiāng', 'sucre de canne', 45, 'g'],
      ['xiandoujiang', 'doujiang salé de Shanghai', '咸豆浆', 'xián dòujiāng', 'moutarde zhacai et crevettes séchées'],
      ['heidoujiang', 'soja noir', '黑豆浆', 'hēi dòujiāng', 'graines de soja noir'],
      ['hongzao', 'jujubes rouges', '红枣豆浆', 'hóngzǎo dòujiāng', 'jujubes rouges dénoyautés'],
      ['huasheng', 'arachides grillées', '花生豆浆', 'huāshēng dòujiāng', 'arachides grillées'],
      ['heizhima', 'sésame noir', '黑芝麻豆浆', 'hēizhīma dòujiāng', 'sésame noir'],
      ['wugu', 'cinq céréales', '五谷豆浆', 'wǔgǔ dòujiāng', 'mélange de millet, avoine et riz noir'],
      ['shengjiang', 'gingembre frais', '姜汁豆浆', 'jiāngzhī dòujiāng', 'jus de gingembre', 45, 'ml'],
      ['xiapi', 'salé aux petites crevettes', '虾皮咸豆浆', 'xiāpí xián dòujiāng', 'petites crevettes séchées'],
      ['furu', 'tofu fermenté', '腐乳豆浆', 'fǔrǔ dòujiāng', 'tofu fermenté rouge'],
    ]),
  }),
  family({
    key: 'jianbing-guozi', title: 'Jianbing guozi croustillant', nativeTitle: '煎饼果子', romanizedTitle: 'jiānbing guǒzi', category: 'Crêpes salées', mealType: 'breakfast', region: 'Tianjin et Nord de la Chine', style: 'Cuisine de rue',
    context: 'À Tianjin, la crêpe minute enveloppe œuf, sauce fermentée, cébettes et youtiao ou fine plaque baocui croustillante.',
    baseIngredients: ingredients(['farine de blé', 260, 'g'], ['farine de haricot mungo', 140, 'g'], ['eau', 620, 'ml'], ['œufs', 4, 'pièces'], ['pâte de soja fermentée', 70, 'g'], ['cébettes', 5, 'pièces']),
    technique: 'Étaler une couche très fine sur la plaque chaude, casser l’œuf dessus, retourner puis garnir et replier rapidement.',
    prepTime: 20, cookTime: 18, batchable: false, leftoverFriendly: false, baseCalories: 300, baseProtein: 11,
    storage: 'Préparer la pâte la veille au frais, mais cuire et manger chaque jianbing immédiatement pour préserver son croustillant.',
    variants: makeVariants([
      ['youtiao', 'au youtiao traditionnel', '油条果子', 'yóutiáo guǒzi', 'youtiao croustillant'],
      ['baocui', 'à la feuille baocui', '薄脆果子', 'báocuì guǒzi', 'feuilles baocui croustillantes'],
      ['shuangdan', 'double œuf', '双蛋', 'shuāngdàn', 'œufs supplémentaires', 4, 'pièces'],
      ['heizhima', 'au sésame noir', '黑芝麻', 'hēizhīma', 'sésame noir'],
      ['lajiao', 'au piment de Tianjin', '辣椒', 'làjiāo', 'pâte de piment chinoise'],
      ['huotui', 'au jambon', '火腿', 'huǒtuǐ', 'jambon chinois'],
      ['jirou', 'au poulet effiloché', '鸡肉', 'jīròu', 'poulet effiloché'],
      ['niurou', 'au bœuf braisé', '牛肉', 'niúròu', 'bœuf braisé'],
      ['shengcai', 'à la laitue croquante', '生菜', 'shēngcài', 'laitue croquante'],
      ['doufupi', 'à la peau de tofu', '豆腐皮', 'dòufupí', 'peau de tofu assaisonnée'],
    ]),
  }),
  family({
    key: 'baozi', title: 'Baozi cuits à la vapeur', nativeTitle: '包子', romanizedTitle: 'bāozi', category: 'Brioches farcies', mealType: 'breakfast', region: 'Nord de la Chine', style: 'Cuisine populaire vapeur',
    context: 'Les baozi sont façonnés tôt le matin dans les échoppes du Nord, avec une pâte levée souple qui enferme une farce juteuse.',
    baseIngredients: ingredients(['farine de blé', 600, 'g'], ['eau tiède', 330, 'ml'], ['levure boulangère', 8, 'g'], ['sucre', 18, 'g'], ['huile de sésame', 20, 'ml'], ['cébettes', 5, 'pièces']),
    technique: 'Pétrir et laisser lever la pâte, enfermer la farce froide en pinçant des plis réguliers puis cuire sur vapeur vive sans découvrir.',
    prepTime: 35, cookTime: 18, difficulty: 'Intermédiaire', baseCalories: 280, baseProtein: 8,
    variants: makeVariants([
      ['zhurou-dacong', 'porc et cébette', '猪肉大葱馅', 'zhūròu dàcōng xiàn', 'porc haché et cébette'],
      ['xianrou', 'porc juteux', '鲜肉馅', 'xiānròu xiàn', 'porc haché juteux'],
      ['niurou', 'bœuf et oignon', '牛肉洋葱馅', 'niúròu yángcōng xiàn', 'bœuf haché et oignon'],
      ['yangrou', 'agneau au cumin', '孜然羊肉馅', 'zīrán yángròu xiàn', 'agneau au cumin'],
      ['sanxian', 'trois délices', '三鲜馅', 'sānxiān xiàn', 'porc, crevettes et ciboulette chinoise'],
      ['jiucai-jidan', 'ciboulette et œuf', '韭菜鸡蛋馅', 'jiǔcài jīdàn xiàn', 'ciboulette chinoise et œufs'],
      ['xianggu-qingcai', 'shiitakés et légumes verts', '香菇青菜馅', 'xiānggū qīngcài xiàn', 'shiitakés et pak-choï'],
      ['doufu', 'tofu aux légumes', '豆腐蔬菜馅', 'dòufu shūcài xiàn', 'tofu ferme et légumes'],
      ['dousha', 'pâte de haricot rouge', '豆沙馅', 'dòushā xiàn', 'pâte de haricot rouge'],
      ['heizhima', 'sésame noir sucré', '黑芝麻馅', 'hēizhīma xiàn', 'pâte de sésame noir'],
    ]),
  }),
  family({
    key: 'shengjianbao', title: 'Shengjianbao dorés', nativeTitle: '生煎馒头', romanizedTitle: 'shēngjiān mántou', category: 'Brioches poêlées', mealType: 'breakfast', region: 'Shanghai et Jiangnan', style: 'Cuisine de rue shanghaienne',
    context: 'Le shengjian de Shanghai cuit serré dans une grande poêle: dessous doré, pâte levée et farce riche en jus se répondent.',
    baseIngredients: ingredients(['farine de blé', 560, 'g'], ['eau', 315, 'ml'], ['levure boulangère', 7, 'g'], ['gelée de bouillon adaptée', 220, 'g'], ['huile de sésame', 18, 'ml'], ['cébettes', 5, 'pièces']),
    technique: 'Plisser les petits pains, les saisir côté fermeture ou côté lisse selon le style, ajouter un peu d’eau puis couvrir avant de redorer.',
    prepTime: 40, cookTime: 20, difficulty: 'Intermédiaire', baseCalories: 315, baseProtein: 8,
    variants: makeVariants([
      ['xianrou', 'porc frais de Shanghai', '鲜肉生煎', 'xiānròu shēngjiān', 'porc frais haché'],
      ['xiarou', 'crevettes et porc', '虾肉生煎', 'xiāròu shēngjiān', 'crevettes et porc haché'],
      ['xiefen', 'chair et corail de crabe', '蟹粉生煎', 'xièfěn shēngjiān', 'chair et corail de crabe'],
      ['niurou', 'bœuf au poivre', '牛肉生煎', 'niúròu shēngjiān', 'bœuf haché au poivre'],
      ['jirou', 'poulet au gingembre', '鸡肉生煎', 'jīròu shēngjiān', 'poulet haché au gingembre'],
      ['jiucai', 'ciboulette chinoise et porc', '韭菜肉生煎', 'jiǔcài ròu shēngjiān', 'porc et ciboulette chinoise'],
      ['xianggu', 'shiitakés et pak-choï', '香菇菜生煎', 'xiānggū cài shēngjiān', 'shiitakés et pak-choï'],
      ['doufu', 'tofu et légumes', '豆腐菜生煎', 'dòufu cài shēngjiān', 'tofu et légumes chinois'],
      ['suncai', 'pousses de bambou', '笋菜生煎', 'sǔncài shēngjiān', 'pousses de bambou assaisonnées'],
      ['meigancai', 'légumes conservés meigancai', '梅干菜生煎', 'méigāncài shēngjiān', 'légumes meigancai et tofu'],
    ]),
  }),
  family({
    key: 'xiaolongbao', title: 'Xiaolongbao au bouillon', nativeTitle: '小笼包', romanizedTitle: 'xiǎolóngbāo', category: 'Raviolis vapeur au jus', mealType: 'breakfast', region: 'Jiangnan', style: 'Cuisine de Nanxiang et Shanghai',
    context: 'Originaires du Jiangnan et associés à Nanxiang, ces petits raviolis vapeur retiennent un bouillon chaud dans une enveloppe très fine.',
    baseIngredients: ingredients(['farine de blé', 520, 'g'], ['eau chaude', 275, 'ml'], ['gelée de bouillon adaptée', 250, 'g'], ['gingembre', 35, 'g'], ['vinaigre noir de Zhenjiang', 80, 'ml'], ['cébettes', 4, 'pièces']),
    technique: 'Abaisser des disques fins au bord, incorporer la gelée à la farce froide, former de nombreux plis puis cuire brièvement en panier.',
    prepTime: 55, cookTime: 12, difficulty: 'Intermédiaire', budget: 'Moyen', batchable: true, leftoverFriendly: false, baseCalories: 285, baseProtein: 7,
    storage: 'Congeler les xiaolongbao crus bien espacés, puis les cuire sans décongélation; ne pas conserver les raviolis déjà cuits plus d’un jour.',
    variants: makeVariants([
      ['nanxiang-xianrou', 'porc frais de Nanxiang', '南翔鲜肉', 'Nánxiáng xiānròu', 'porc frais haché'],
      ['xiefen', 'crabe poilu et porc', '蟹粉鲜肉', 'xièfěn xiānròu', 'chair de crabe et porc'],
      ['chunxia', 'crevettes entières', '纯虾仁', 'chún xiārén', 'crevettes décortiquées'],
      ['xiarou', 'porc aux crevettes', '虾肉', 'xiāròu', 'porc et crevettes'],
      ['jirou', 'poulet au bouillon', '鸡肉', 'jīròu', 'poulet haché'],
      ['niurou', 'bœuf au gingembre', '牛肉', 'niúròu', 'bœuf haché au gingembre'],
      ['yangrou', 'agneau et cébette', '羊肉', 'yángròu', 'agneau et cébette'],
      ['xianggu', 'shiitakés et légumes', '香菇素菜', 'xiānggū sùcài', 'shiitakés et légumes verts'],
      ['sunsi', 'pousses de bambou', '笋丝', 'sǔnsī', 'pousses de bambou et tofu'],
      ['songlu', 'champignons parfumés', '菌菇', 'jūngū', 'mélange de champignons parfumés'],
    ]),
  }),
  family({
    key: 'huntun', title: 'Soupe de huntun délicats', nativeTitle: '馄饨汤', romanizedTitle: 'húntun tāng', category: 'Soupes de raviolis', mealType: 'breakfast', region: 'Shanghai, Jiangsu et Zhejiang', style: 'Cuisine de Jiangnan', role: 'Soupe',
    context: 'Petits ou grands selon la ville, les huntun du Jiangnan se servent dans un bouillon clair avec cébette, algue et parfois lamelles d’œuf.',
    baseIngredients: ingredients(['feuilles de wonton au blé', 500, 'g'], ['bouillon clair', 1500, 'ml'], ['pak-choï', 320, 'g'], ['cébettes', 4, 'pièces'], ['huile de sésame', 18, 'ml'], ['poivre blanc', 3, 'g']),
    technique: 'Emprisonner peu de farce dans chaque feuille, pocher jusqu’à ce que les raviolis remontent puis les transférer dans le bouillon assaisonné.',
    prepTime: 35, cookTime: 16, baseCalories: 260, baseProtein: 7,
    variants: makeVariants([
      ['xianrou', 'petits huntun au porc', '鲜肉小馄饨', 'xiānròu xiǎo húntun', 'porc haché'],
      ['sanxian', 'trois délices', '三鲜大馄饨', 'sānxiān dà húntun', 'porc, crevettes et poisson'],
      ['xiaren', 'crevettes et ciboulette', '虾仁韭菜', 'xiārén jiǔcài', 'crevettes et ciboulette chinoise'],
      ['jicai', 'bourse-à-pasteur et porc', '荠菜鲜肉', 'jìcài xiānròu', 'porc et bourse-à-pasteur'],
      ['jirou', 'poulet et shiitakés', '香菇鸡肉', 'xiānggū jīròu', 'poulet et shiitakés'],
      ['yurou', 'poisson au gingembre', '鱼肉姜香', 'yúròu jiāngxiāng', 'poisson blanc au gingembre'],
      ['niurou', 'bœuf et cébette', '牛肉大葱', 'niúròu dàcōng', 'bœuf et cébette'],
      ['danta', 'rubans d’œuf et algue', '蛋皮紫菜', 'dànpí zǐcài', 'œufs et algue nori'],
      ['xianggu-qingcai', 'shiitakés et pak-choï', '香菇青菜', 'xiānggū qīngcài', 'shiitakés et pak-choï'],
      ['doufu-suncai', 'tofu et pousses de bambou', '豆腐笋菜', 'dòufu sǔncài', 'tofu et pousses de bambou'],
    ]),
  }),
  family({
    key: 'guotie', title: 'Guotie à la base croustillante', nativeTitle: '锅贴', romanizedTitle: 'guōtiē', category: 'Raviolis poêlés', mealType: 'breakfast', region: 'Nord de la Chine', style: 'Cuisine populaire du Nord',
    context: 'Ces raviolis allongés sont saisis puis étuvés dans la même poêle; leur fond croustillant contraste avec une enveloppe souple.',
    baseIngredients: ingredients(['pâte à raviolis de blé', 600, 'g'], ['chou chinois', 420, 'g'], ['cébettes', 5, 'pièces'], ['gingembre', 30, 'g'], ['huile de sésame', 22, 'ml'], ['vinaigre noir', 90, 'ml']),
    technique: 'Aligner les raviolis dans une poêle huilée, colorer leur base, ajouter une fine couche d’eau puis découvrir pour retrouver le croustillant.',
    prepTime: 38, cookTime: 18, difficulty: 'Intermédiaire', baseCalories: 310, baseProtein: 8,
    variants: makeVariants([
      ['zhurou-baicai', 'porc et chou chinois', '猪肉白菜', 'zhūròu báicài', 'porc haché et chou chinois'],
      ['zhurou-jiucai', 'porc et ciboulette', '猪肉韭菜', 'zhūròu jiǔcài', 'porc et ciboulette chinoise'],
      ['niurou-qincai', 'bœuf et céleri', '牛肉芹菜', 'niúròu qíncài', 'bœuf et céleri chinois'],
      ['yangrou-huluobo', 'agneau et carotte', '羊肉胡萝卜', 'yángròu húluóbo', 'agneau et carotte'],
      ['jirou-xianggu', 'poulet et shiitakés', '鸡肉香菇', 'jīròu xiānggū', 'poulet et shiitakés'],
      ['xiarou-sanxian', 'crevettes trois délices', '虾仁三鲜', 'xiārén sānxiān', 'crevettes, œufs et ciboulette'],
      ['bayu', 'maquereau espagnol du Shandong', '鲅鱼', 'bàyú', 'poisson maquereau espagnol'],
      ['jiucai-jidan', 'ciboulette et œuf', '韭菜鸡蛋', 'jiǔcài jīdàn', 'ciboulette chinoise et œufs'],
      ['suxian', 'légumes et vermicelles', '素三鲜', 'sù sānxiān', 'chou, carotte et vermicelles'],
      ['xianggu-doufu', 'shiitakés et tofu', '香菇豆腐', 'xiānggū dòufu', 'shiitakés et tofu ferme'],
    ]),
  }),
  family({
    key: 'shaobing', title: 'Shaobing feuilletés au sésame', nativeTitle: '烧饼', romanizedTitle: 'shāobing', category: 'Galettes cuites au four', mealType: 'breakfast', region: 'Nord de la Chine', style: 'Boulangerie populaire',
    context: 'Le shaobing du Nord est une galette stratifiée, souvent couverte de sésame, mangée seule ou ouverte pour recevoir une garniture salée.',
    baseIngredients: ingredients(['farine de blé', 560, 'g'], ['eau tiède', 310, 'ml'], ['levure boulangère', 6, 'g'], ['pâte de sésame', 90, 'g'], ['graines de sésame', 70, 'g'], ['sel', 7, 'g']),
    technique: 'Rouler la pâte avec la matière aromatique, replier plusieurs fois, aplatir puis cuire très chaud jusqu’à séparation des feuillets.',
    prepTime: 35, cookTime: 20, difficulty: 'Intermédiaire', baseCalories: 330, baseProtein: 9,
    variants: makeVariants([
      ['majiang', 'pâte de sésame pékinoise', '麻酱烧饼', 'májiàng shāobing', 'pâte de sésame grillé'],
      ['jiaoyan', 'sel et poivre du Sichuan', '椒盐烧饼', 'jiāoyán shāobing', 'poivre du Sichuan et sel'],
      ['conghua', 'cébettes parfumées', '葱花烧饼', 'cōnghuā shāobing', 'cébettes ciselées'],
      ['zhima', 'double sésame', '芝麻烧饼', 'zhīma shāobing', 'sésame blanc et noir'],
      ['hongtang', 'sucre brun', '红糖烧饼', 'hóngtáng shāobing', 'sucre brun chinois'],
      ['dousha', 'haricot rouge', '豆沙烧饼', 'dòushā shāobing', 'pâte de haricot rouge'],
      ['niurou', 'bœuf braisé', '牛肉烧饼', 'niúròu shāobing', 'bœuf braisé émincé'],
      ['yangrou', 'agneau au cumin', '羊肉烧饼', 'yángròu shāobing', 'agneau au cumin'],
      ['zhurou', 'porc haché', '鲜肉烧饼', 'xiānròu shāobing', 'porc haché assaisonné'],
      ['meigancai', 'meigancai et tofu', '梅干菜烧饼', 'méigāncài shāobing', 'légumes meigancai et tofu'],
    ]),
  }),
  family({
    key: 'roujiamo', title: 'Roujiamo du Shaanxi', nativeTitle: '肉夹馍', romanizedTitle: 'ròujiāmó', category: 'Pains garnis', mealType: 'breakfast', region: 'Shaanxi', style: 'Cuisine de rue de Xi’an',
    context: 'Le pain baijimo du Shaanxi est fendu puis rempli de viande longuement braisée et hachée avec une petite quantité de jus parfumé.',
    baseIngredients: ingredients(['farine de blé', 600, 'g'], ['eau', 330, 'ml'], ['levure boulangère', 5, 'g'], ['anis étoilé', 4, 'pièces'], ['cannelle chinoise', 6, 'g'], ['vinaigre noir', 45, 'ml']),
    technique: 'Cuire les pains à la poêle puis au four, braiser la garniture avec les épices, la hacher finement et humecter de jus avant de farcir.',
    prepTime: 40, cookTime: 70, difficulty: 'Intermédiaire', baseCalories: 365, baseProtein: 9,
    variants: makeVariants([
      ['lazhirou', 'porc lazhirou traditionnel', '腊汁肉夹馍', 'làzhīròu jiāmó', 'épaule de porc braisée'],
      ['chunshou', 'porc maigre', '纯瘦肉夹馍', 'chúnshòu ròujiāmó', 'porc maigre braisé'],
      ['feishou', 'porc persillé', '肥瘦肉夹馍', 'féishòu ròujiāmó', 'poitrine et épaule de porc'],
      ['niurou', 'bœuf braisé halal', '牛肉夹馍', 'niúròu jiāmó', 'bœuf braisé'],
      ['larou', 'bœuf épicé au cumin', '孜然牛肉夹馍', 'zīrán niúròu jiāmó', 'bœuf au cumin'],
      ['yangrou', 'agneau de Xi’an', '羊肉夹馍', 'yángròu jiāmó', 'agneau braisé'],
      ['jirou', 'poulet braisé', '鸡肉夹馍', 'jīròu jiāmó', 'poulet braisé'],
      ['dougan', 'tofu pressé épicé', '豆干夹馍', 'dòugān jiāmó', 'tofu pressé épicé'],
      ['tudousi', 'lamelles de pomme de terre', '土豆丝夹馍', 'tǔdòusī jiāmó', 'pommes de terre sautées en filaments'],
      ['xianggu', 'shiitakés braisés', '香菇夹馍', 'xiānggū jiāmó', 'champignons shiitakés braisés'],
    ]),
  }),
]

const breakfastFamilies = [...breakfastCoreFamilies, ...breakfastExtendedFamilies]
const allChineseBreakfastLunchFamilies = [...breakfastFamilies, ...lunchFamilies]

const dietRank: Record<DietLevel, number> = { vegan: 0, vegetarian: 1, pescetarian: 2, omnivore: 3 }

const dietaryLabels = (base: DietLevel, variant: DietLevel): string[] => {
  const diet = dietRank[base] >= dietRank[variant] ? base : variant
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

const buildRecipe = (spec: ChineseFamily, selected: ChineseVariant, index: number): ChineseRecipe => {
  const number = index + 1
  const title = `${spec.title} — ${selected.title}`
  const prepTime = spec.prepTime + (index % 3) * 2
  return {
    id: `cn-${String(number).padStart(3, '0')}-${spec.key}-${selected.key}`,
    slug: `cn-${slugify(title)}`,
    country: 'CN',
    region: spec.region,
    style: spec.style,
    role: spec.role,
    familyKey: `cn-${spec.key}`,
    title,
    nativeTitle: `${spec.nativeTitle} · ${selected.nativeTitle}`,
    romanizedTitle: `${spec.romanizedTitle} — ${selected.romanizedTitle}`,
    description: `${spec.description} Cette version ${selected.title} conserve la technique de la famille tout en adaptant précisément la garniture.`,
    culturalNote: spec.culturalNote,
    category: spec.category,
    mealTypes: [spec.mealType],
    prepTime,
    cookTime: spec.cookTime,
    totalTime: prepTime + spec.cookTime,
    difficulty: spec.difficulty,
    budget: spec.budget,
    servings: 4,
    ingredients: [...spec.baseIngredients, ...selected.ingredients].map((ingredient) => ({ ...ingredient })),
    steps: [
      `Peser tous les ingrédients et préparer ${selected.mainIngredient} en portions régulières avant de commencer la cuisson.`,
      spec.miseEnPlace,
      selected.action,
      spec.technique,
      'Goûter la préparation et rectifier séparément le salé, l’acidité, le piment et les arômes grillés sans masquer l’ingrédient principal.',
      spec.service,
    ],
    tags: unique(['Chine', spec.region, spec.category.toLowerCase(), spec.style.toLowerCase(), selected.mainIngredient.toLowerCase(), spec.mealType]),
    dietary: dietaryLabels(spec.diet, selected.diet),
    allergens: unique([...spec.allergens, ...selected.allergens]),
    season: spec.season,
    mainIngredient: selected.mainIngredient,
    calories: Math.min(950, spec.baseCalories + selected.calories + (index % 4) * 8),
    protein: Math.max(1, spec.baseProtein + selected.protein),
    familyScore: Math.max(4.2, Math.round((spec.familyScore - (index % 4) * 0.08) * 10) / 10),
    batchable: spec.batchable,
    bentoSafe: spec.mealType === 'lunch' && spec.role !== 'Soupe',
    leftoverFriendly: spec.leftoverFriendly,
    tip: spec.tip,
    storage: spec.storage,
    emoji: spec.emoji,
    palette: [...spec.palette],
  }
}

/** 20 familles matinales et 20 familles de déjeuner, déclinées en dix recettes chacune. */
export const chineseBreakfastLunchRecipes: Recipe[] = allChineseBreakfastLunchFamilies.flatMap((spec, familyIndex) =>
  spec.variants.map((selected, variantIndex) => buildRecipe(spec, selected, familyIndex * 10 + variantIndex)),
)

const photoNegatives = (spec: ChineseFamily): string => {
  const shared = ['menu', 'logo', 'package', 'illustration', 'drawing', 'restaurant exterior']
  const adapted = spec.role === 'Soupe'
    ? ['instant', 'powder', 'soup packet']
    : /nouilles|riz/i.test(spec.category)
      ? ['instant noodle', 'dried noodles', 'uncooked']
      : /pain|galette|brioche|crêpe/i.test(spec.category)
        ? ['raw dough', 'flour bag', 'bakery sign']
        : ['ingredients', 'uncooked', 'food sample']
  return unique([...shared, ...adapted])
    .map((term) => term.includes(' ') ? `-"${term}"` : `-${term}`)
    .join(' ')
}

const internationalPhotoTerms: Record<string, string> = {
  zhou: 'Chinese rice congee',
  cifantuan: 'fan tuan rice',
  changfen: 'cheung fun rice noodle rolls',
  doufunao: 'douhua',
  hulatang: 'Hu La tang',
  reganmian: 'Wuhan hot dry noodles',
  'xiaoguo-mixian': 'Yunnan rice noodles',
  'lanzhou-niuroumian-zao': 'Lanzhou beef noodle soup',
  'mantou-huajuan': 'Chinese mantou steamed buns',
  'jiucai-hezi': 'Chinese chive pockets',
  'congyou-bing': 'Chinese scallion pancakes',
  'doujiang-youtiao': 'Chinese soy milk youtiao breakfast',
  'jianbing-guozi': 'jianbing Chinese breakfast crepe',
  baozi: 'Chinese baozi steamed buns',
  shengjianbao: 'Shanghai shengjianbao buns',
  xiaolongbao: 'xiaolongbao soup dumplings',
  huntun: 'Chinese wonton soup',
  guotie: 'Chinese guotie potstickers',
  shaobing: 'Chinese shaobing sesame bread',
  roujiamo: 'Roujiamo',
  chaofan: 'Chinese fried rice',
  chaomian: 'Chinese chow mein noodles',
  'fanqie-jidan-gaifan': 'tomato scrambled eggs Chinese',
  huiguorou: 'Sichuan twice cooked pork',
  disanxian: 'Chinese di san xian',
  'ganbian-sijidou': 'Sichuan dry fried green beans',
  'hongshao-qiezi': 'Chinese red braised eggplant',
  'suancai-yu': 'Suan cai yu',
  shizitou: 'Chinese lions head meatballs',
  'xiaochao-rou': 'Hunan stir fried pork',
  'dandan-mian': 'Sichuan dan dan noodles',
  liangpi: 'Shaanxi liangpi noodles',
  'yuntun-mian': 'Cantonese wonton noodles',
  'chaoshan-niurouwan': 'Chaoshan beef ball soup',
  'yangrou-paomo': 'Yangrou paomo',
  'mushu-rou': 'Chinese moo shu pork',
  shuijiao: 'Chinese boiled jiaozi dumplings',
  ganchaoniuhe: 'Cantonese beef chow fun',
  'koushui-ji': 'Sichuan kou shui chicken',
  'mala-xiangguo': 'Mala xiang guo',
}

/** Requêtes Wikimedia ciblées; les négatifs écartent menus, emballages, préparations crues et illustrations. */
export const chineseBreakfastLunchPhotoQueries: Record<string, readonly string[]> = Object.fromEntries(
  allChineseBreakfastLunchFamilies.map((spec) => {
    const negatives = photoNegatives(spec)
    return [
      `cn-${spec.key}`,
      [
        `${internationalPhotoTerms[spec.key]} -menu -logo -packaging -illustration`,
        `intitle:"${spec.nativeTitle}" Chinese food ${negatives}`,
        `"${spec.romanizedTitle}" ${spec.region} cuisine ${negatives}`,
        `${spec.nativeTitle} ${spec.category} 中国菜 ${negatives}`,
      ],
    ]
  }),
)

const breakfastCount = chineseBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes[0] === 'breakfast').length
const lunchCount = chineseBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes[0] === 'lunch').length
const familyKeys = chineseBreakfastLunchRecipes.map((recipe) => recipe.familyKey)
const uniqueFields = [
  chineseBreakfastLunchRecipes.map((recipe) => recipe.id),
  chineseBreakfastLunchRecipes.map((recipe) => recipe.slug),
  chineseBreakfastLunchRecipes.map((recipe) => recipe.title),
  chineseBreakfastLunchRecipes.map((recipe) => recipe.nativeTitle),
  chineseBreakfastLunchRecipes.map((recipe) => recipe.romanizedTitle),
]

if (breakfastFamilies.length !== 20 || lunchFamilies.length !== 20
  || new Set(allChineseBreakfastLunchFamilies.map((spec) => spec.key)).size !== 40
  || allChineseBreakfastLunchFamilies.some((spec) => spec.variants.length !== 10)
  || chineseBreakfastLunchRecipes.length !== 400 || breakfastCount !== 200 || lunchCount !== 200) {
  throw new Error('Le catalogue chinois matin/midi doit contenir 40 familles de 10 variantes, réparties 200/200.')
}

if (!chineseBreakfastLunchRecipes.every((recipe, index) => recipe.id.startsWith(`cn-${String(index + 1).padStart(3, '0')}-`))
  || uniqueFields.some((values) => new Set(values).size !== 400)) {
  throw new Error('Les recettes chinoises matin/midi doivent utiliser la plage cn-001 à cn-400 sans doublon.')
}

if (chineseBreakfastLunchRecipes.some((recipe) => recipe.country !== 'CN'
  || !/^cn-/.test(recipe.familyKey)
  || !/[\u3400-\u9fff]/u.test(recipe.nativeTitle)
  || recipe.description.length <= 80 || recipe.culturalNote.length <= 80
  || recipe.ingredients.length < 6
  || recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0)
  || recipe.steps.length < 5 || recipe.steps.some((step) => step.length <= 25)
  || recipe.prepTime <= 0 || recipe.cookTime <= 0 || recipe.totalTime !== recipe.prepTime + recipe.cookTime
  || recipe.calories <= 0 || recipe.protein <= 0 || recipe.dietary.length === 0
  || recipe.storage.length <= 25 || recipe.tip.length <= 25)) {
  throw new Error('Une recette chinoise matin/midi ne respecte pas les contraintes de contenu.')
}

const familyRecipeCounts = new Map<string, number>()
for (const key of familyKeys) familyRecipeCounts.set(key, (familyRecipeCounts.get(key) ?? 0) + 1)
const photoFamilyKeys = Object.keys(chineseBreakfastLunchPhotoQueries)

if (familyRecipeCounts.size !== 40
  || [...familyRecipeCounts.values()].some((count) => count !== 10)
  || photoFamilyKeys.length !== 40
  || photoFamilyKeys.some((key) => !familyRecipeCounts.has(key))
  || allChineseBreakfastLunchFamilies.some((spec) => {
    const queries = chineseBreakfastLunchPhotoQueries[`cn-${spec.key}`]
    return !queries?.length || queries.some((query) => !query.includes('-'))
  })) {
  throw new Error('Chaque famille chinoise matin/midi doit avoir dix recettes et des requêtes photo Wikimedia ciblées.')
}
