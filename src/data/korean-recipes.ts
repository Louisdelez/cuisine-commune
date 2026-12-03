import type { Budget, Difficulty, Ingredient, MealType, Recipe, Season } from '../types'

type CoreMeal = Extract<MealType, 'breakfast' | 'lunch'>
type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
type KoreanRecipe = Omit<Recipe, 'country'> & { country: 'KR' }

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

interface KoreanVariant {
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

interface KoreanFamily {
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
  variants: readonly KoreanVariant[]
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
  variants: readonly KoreanVariant[]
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

const eggPattern = /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?=$|[^\p{L}])|omelette|mayonnaise/iu
const dairyPattern = /fromage|(?:^|[^\p{L}])lait(?=$|[^\p{L}])|beurre|crème/iu
const nutPattern = /noix|châtaigne|(?:^|[^\p{L}])pignons?(?=$|[^\p{L}])|amande|fruits? à coque/iu

const inferDiet = (item: string): DietLevel => {
  if (/porc|poulet|bœuf|boeuf|canard|agneau|jambon|saucisse|spam|tripes|intestin|abats|poitrine|viande|os de/i.test(item)) return 'omnivore'
  if (/poisson|crevette|crabe|calamar|poulpe|palourde|coquillage|huître|anchois|maquereau|thon|lieu jaune|fruits de mer|eomuk|saeujeot|myeongnan/i.test(item)) return 'pescetarian'
  if (eggPattern.test(item) || dairyPattern.test(item)) return 'vegetarian'
  return 'vegan'
}

const inferAllergens = (item: string): string[] => {
  const values: string[] = []
  if (/blé|farine|nouilles|pain|mandu|seitan|gluten|pané|orge/i.test(item)) values.push('Gluten')
  if (/tofu|soja|doenjang|ganjang|gochujang|chunjang|ssamjang/i.test(item)) values.push('Soja')
  if (eggPattern.test(item)) values.push('Œuf')
  if (/poisson|anchois|maquereau|thon|lieu jaune|eomuk|myeongnan/i.test(item)) values.push('Poisson')
  if (/crevette|crabe|saeujeot/i.test(item)) values.push('Crustacés')
  if (/calamar|poulpe|palourde|coquillage|huître/i.test(item)) values.push('Mollusques')
  if (dairyPattern.test(item)) values.push('Lait')
  if (/sésame/i.test(item)) values.push('Sésame')
  if (/arachide|cacahuète/i.test(item)) values.push('Arachides')
  if (nutPattern.test(item)) values.push('Fruits à coque')
  return values
}

const makeVariants = (values: readonly VariantInput[]): readonly KoreanVariant[] => values.map(([
  key, title, nativeTitle, romanizedTitle, mainIngredient, quantity = 320, unit = 'g',
]) => {
  const diet = inferDiet(mainIngredient)
  return {
    key,
    title,
    nativeTitle,
    romanizedTitle,
    mainIngredient,
    ingredients: [ing(mainIngredient, quantity, unit)],
    action: unit === 'ml'
      ? `Mesurer ${mainIngredient}, l’homogénéiser puis le réserver pour contrôler précisément son ajout à la préparation.`
      : unit === 'pièces'
        ? `Préparer ${mainIngredient}, contrôler chaque pièce puis la réserver séparément afin de respecter exactement sa cuisson.`
        : `Parer ${mainIngredient}, le détailler régulièrement puis le réserver séparément afin de préserver sa texture à la cuisson.`,
    diet,
    allergens: inferAllergens(mainIngredient),
    calories: diet === 'omnivore' ? 190 : diet === 'pescetarian' ? 145 : diet === 'vegetarian' ? 110 : 80,
    protein: diet === 'omnivore' ? 22 : diet === 'pescetarian' ? 19 : diet === 'vegetarian' ? 10 : 7,
  }
})

const family = (value: FamilyInput): KoreanFamily => {
  const ingredientText = value.baseIngredients.map(({ item }) => item).join(' ')
  return {
    key: value.key,
    title: value.title,
    nativeTitle: value.nativeTitle,
    romanizedTitle: value.romanizedTitle,
    description: `${value.title} respecte une préparation sud-coréenne précise, avec des textures franches, des condiments fermentés dosés et une garniture équilibrée.`,
    culturalNote: `${value.context} Les accompagnements et l’intensité de l’assaisonnement changent selon la saison, la région et les habitudes de chaque foyer.`,
    category: value.category,
    mealType: value.mealType,
    region: value.region,
    style: value.style,
    role: value.role ?? 'Repas complet',
    variants: value.variants,
    baseIngredients: value.baseIngredients,
    miseEnPlace: 'Laver, peser et tailler tous les ingrédients, puis disposer séparément aromates, bouillon et assaisonnements avant la cuisson.',
    technique: value.technique,
    service: 'Dresser dans des bols ou plats chauds, ajouter la finition prévue et servir avec du riz et des banchan lorsque la tradition le demande.',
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
    familyScore: 4.7,
    tip: `Préparez les condiments de ${value.title} avant d’allumer le feu : la cuisson coréenne gagne en précision lorsque tout est à portée de main.`,
    storage: value.storage ?? 'Conserver au réfrigérateur dans une boîte hermétique pendant deux jours et réchauffer une seule fois jusqu’à cœur.',
    emoji: value.emoji ?? '🍚',
    palette: ['#C74636', '#315C4B'],
  }
}

const proteinVariants = makeVariants([
  ['soegogi', 'au bœuf', '쇠고기', 'soegogi', 'bœuf émincé'],
  ['dwaejigogi', 'au porc', '돼지고기', 'dwaejigogi', 'porc émincé'],
  ['dakgogi', 'au poulet', '닭고기', 'dakgogi', 'poulet effiloché'],
  ['godeungeo', 'au maquereau', '고등어', 'godeungeo', 'filets de maquereau'],
  ['saeu', 'aux crevettes', '새우', 'saeu', 'crevettes décortiquées'],
  ['dalgyal', 'à l’œuf', '달걀', 'dalgyal', 'œufs', 4, 'pièces'],
  ['dubu', 'au tofu', '두부', 'dubu', 'tofu ferme'],
  ['beoseot', 'aux champignons', '버섯', 'beoseot', 'champignons variés'],
  ['gimchi', 'au kimchi', '김치', 'gimchi', 'kimchi de chou napa'],
  ['namul', 'aux namul de saison', '제철 나물', 'jecheol namul', 'légumes sauvages assaisonnés'],
])

const soupVariants = makeVariants([
  ['yangji', 'à la poitrine de bœuf', '소고기 양지', 'sogogi yangji', 'poitrine de bœuf'],
  ['dakgogi', 'au poulet', '닭고기', 'dakgogi', 'poulet effiloché'],
  ['dwaejigogi', 'au porc maigre', '돼지고기', 'dwaejigogi', 'porc maigre'],
  ['bugeo', 'au lieu jaune séché', '북어', 'bugeo', 'lieu jaune séché'],
  ['bajirak', 'aux palourdes', '바지락', 'bajirak', 'palourdes'],
  ['dubu', 'au tofu', '두부', 'dubu', 'tofu ferme'],
  ['dalgyal', 'à l’œuf battu', '달걀', 'dalgyal', 'œufs', 4, 'pièces'],
  ['pyogo', 'aux shiitakés', '표고버섯', 'pyogo-beoseot', 'champignons shiitakés'],
  ['mu', 'au radis coréen', '무', 'mu', 'radis coréen'],
  ['siraegi', 'aux fanes de radis', '시래기', 'siraegi', 'fanes de radis séchées'],
])

const vegetableVariants = makeVariants([
  ['aehobak', 'à la courgette coréenne', '애호박', 'aehobak', 'courgette coréenne'],
  ['gamja', 'à la pomme de terre', '감자', 'gamja', 'pommes de terre'],
  ['beoseot', 'aux champignons', '버섯', 'beoseot', 'champignons variés'],
  ['dubu', 'au tofu', '두부', 'dubu', 'tofu ferme'],
  ['kongnamul', 'aux pousses de soja', '콩나물', 'kongnamul', 'pousses de soja'],
  ['baechu', 'au chou napa', '배추', 'baechu', 'chou napa'],
  ['mu', 'au radis coréen', '무', 'mu', 'radis coréen'],
  ['sigeumchi', 'aux épinards', '시금치', 'sigeumchi', 'épinards'],
  ['gosari', 'aux crosses de fougère', '고사리', 'gosari', 'crosses de fougère'],
  ['kkaennip', 'aux feuilles de périlla', '깻잎', 'kkaennip', 'feuilles de périlla'],
])

const noodleVariants = makeVariants([
  ['soegogi', 'au bœuf', '쇠고기', 'soegogi', 'bœuf émincé'],
  ['dakgogi', 'au poulet', '닭고기', 'dakgogi', 'poulet effiloché'],
  ['dwaejigogi', 'au porc', '돼지고기', 'dwaejigogi', 'porc émincé'],
  ['bajirak', 'aux palourdes', '바지락', 'bajirak', 'palourdes'],
  ['haemul', 'aux fruits de mer', '해물', 'haemul', 'crevettes et calamar'],
  ['myeolchi', 'au bouillon d’anchois', '멸치', 'myeolchi', 'anchois séchés'],
  ['dalgyal', 'à l’œuf', '달걀', 'dalgyal', 'œufs', 4, 'pièces'],
  ['dubu', 'au tofu', '두부', 'dubu', 'tofu ferme'],
  ['beoseot', 'aux champignons', '버섯', 'beoseot', 'champignons variés'],
  ['yachae', 'aux légumes', '야채', 'yachae', 'légumes coréens variés'],
])

const stewVariants = makeVariants([
  ['samgyeopsal', 'à la poitrine de porc', '삼겹살', 'samgyeopsal', 'poitrine de porc'],
  ['dwaeji-galbi', 'aux côtes de porc', '돼지갈비', 'dwaeji-galbi', 'côtes de porc'],
  ['chadolbagi', 'à la poitrine de bœuf', '차돌박이', 'chadolbagi', 'poitrine de bœuf'],
  ['chamchi', 'au thon', '참치', 'chamchi', 'thon au naturel'],
  ['godeungeo', 'au maquereau', '고등어', 'godeungeo', 'filets de maquereau'],
  ['soseji', 'aux saucisses', '소시지', 'sosiji', 'saucisses coréennes'],
  ['bajirak', 'aux palourdes', '바지락', 'bajirak', 'palourdes'],
  ['dubu', 'au tofu', '두부', 'dubu', 'tofu ferme'],
  ['beoseot', 'aux champignons', '버섯', 'beoseot', 'champignons variés'],
  ['mandu', 'aux mandu', '만두', 'mandu', 'mandu aux légumes'],
])

const breakfastFamilies: KoreanFamily[] = [
  family({
    key: 'juk', title: 'Juk, bouillie de riz coréenne', nativeTitle: '죽', romanizedTitle: 'juk', category: 'Bouillies de riz', mealType: 'breakfast', region: 'Toute la Corée du Sud', style: 'Cuisine familiale matinale', role: 'Soupe',
    context: 'Le juk est préparé lorsque l’on recherche un repas doux et digeste, mais aussi comme petit-déjeuner nourrissant garni selon la saison.',
    baseIngredients: ingredients(['riz rond', 280, 'g'], ['eau ou bouillon clair', 1500, 'ml'], ['huile de sésame', 18, 'ml'], ['gingembre', 18, 'g'], ['cébettes', 4, 'pièces'], ['graines de sésame', 24, 'g']),
    technique: 'Faire revenir le riz rincé dans un peu d’huile, mouiller progressivement puis frémir en remuant jusqu’à une texture souple et crémeuse.',
    variants: proteinVariants, prepTime: 14, cookTime: 42, baseCalories: 235, baseProtein: 5,
  }),
  family({
    key: 'nurungji', title: 'Nurungji réconfortant', nativeTitle: '누룽지', romanizedTitle: 'nurungji', category: 'Riz grillé réhydraté', mealType: 'breakfast', region: 'Toute la Corée du Sud', style: 'Cuisine domestique anti-gaspillage', role: 'Soupe',
    context: 'La croûte dorée laissée au fond du chaudron est séchée puis réhydratée en soupe légère, un usage ancien qui valorise chaque grain de riz.',
    baseIngredients: ingredients(['riz cuit', 800, 'g'], ['eau', 1400, 'ml'], ['sel fin', 5, 'g'], ['huile de sésame', 12, 'ml'], ['graines de sésame', 20, 'g'], ['cébettes', 3, 'pièces']),
    technique: 'Dorer le riz en couche mince sans le brûler, le casser en plaques puis le frémir dans l’eau jusqu’à obtenir un bouillon légèrement lacté.',
    variants: soupVariants, prepTime: 12, cookTime: 30, baseCalories: 245, baseProtein: 5,
  }),
  family({
    key: 'tteokguk', title: 'Tteokguk aux rondelles de riz', nativeTitle: '떡국', romanizedTitle: 'tteokguk', category: 'Soupes de gâteaux de riz', mealType: 'breakfast', region: 'Toute la Corée du Sud', style: 'Cuisine du Nouvel An', role: 'Soupe',
    context: 'Le tteokguk se mange traditionnellement au Nouvel An lunaire; ses fines rondelles blanches symbolisent un nouveau départ et la prospérité.',
    baseIngredients: ingredients(['tteok en rondelles', 650, 'g'], ['bouillon clair', 1500, 'ml'], ['ganjang pour soupe', 35, 'ml'], ['ail', 25, 'g'], ['cébettes', 4, 'pièces'], ['algue gim', 12, 'feuilles']),
    technique: 'Rincer les rondelles de riz, les pocher dans le bouillon frémissant jusqu’à tendreté puis finir avec garnitures taillées très finement.',
    variants: soupVariants, prepTime: 18, cookTime: 24, baseCalories: 335, baseProtein: 9,
  }),
  family({
    key: 'mandutguk', title: 'Mandutguk, soupe de raviolis', nativeTitle: '만둣국', romanizedTitle: 'mandutguk', category: 'Soupes de mandu', mealType: 'breakfast', region: 'Séoul et Nord de la péninsule', style: 'Cuisine familiale hivernale', role: 'Soupe',
    context: 'Cette soupe de raviolis est particulièrement appréciée en hiver et pendant les fêtes, seule ou combinée aux rondelles de tteok.',
    baseIngredients: ingredients(['pâte à mandu au blé', 500, 'g'], ['bouillon clair', 1500, 'ml'], ['chou napa', 360, 'g'], ['cébettes', 4, 'pièces'], ['ail', 25, 'g'], ['huile de sésame', 18, 'ml']),
    technique: 'Façonner les mandu avec une farce froide, les pocher sans forte ébullition puis les servir dès que leur enveloppe devient translucide.',
    variants: proteinVariants, prepTime: 40, cookTime: 22, difficulty: 'Intermédiaire', baseCalories: 330, baseProtein: 10,
  }),
  family({
    key: 'miyeokguk', title: 'Miyeokguk aux algues', nativeTitle: '미역국', romanizedTitle: 'miyeokguk', category: 'Soupes d’algues', mealType: 'breakfast', region: 'Toute la Corée du Sud', style: 'Cuisine familiale et rituelle', role: 'Soupe',
    context: 'Servie notamment aux anniversaires et après une naissance, cette soupe d’algues wakame reste aussi un bol matinal simple dans de nombreux foyers.',
    baseIngredients: ingredients(['algues miyeok séchées', 45, 'g'], ['bouillon clair', 1500, 'ml'], ['ail', 24, 'g'], ['ganjang pour soupe', 35, 'ml'], ['huile de sésame', 18, 'ml'], ['riz cuit', 650, 'g']),
    technique: 'Réhydrater et couper les algues, les faire revenir brièvement puis laisser frémir assez longtemps pour développer un bouillon rond.',
    variants: soupVariants, prepTime: 15, cookTime: 32, baseCalories: 260, baseProtein: 7,
  }),
  family({
    key: 'bugeotguk', title: 'Bugeotguk au lieu jaune séché', nativeTitle: '북엇국', romanizedTitle: 'bugeotguk', category: 'Soupes de poisson séché', mealType: 'breakfast', region: 'Toute la Corée du Sud', style: 'Soupe matinale claire', role: 'Soupe',
    context: 'Le lieu jaune séché donne un bouillon léger et savoureux, souvent choisi au réveil ou comme soupe réparatrice après une soirée festive.',
    baseIngredients: ingredients(['lieu jaune séché', 180, 'g'], ['radis coréen', 420, 'g'], ['eau', 1500, 'ml'], ['œufs', 4, 'pièces'], ['ail', 25, 'g'], ['cébettes', 4, 'pièces']),
    technique: 'Faire revenir brièvement le poisson effiloché, cuire le radis jusqu’à transparence puis verser l’œuf en filet sans troubler le bouillon.',
    variants: vegetableVariants, prepTime: 16, cookTime: 25, baseCalories: 245, baseProtein: 20,
  }),
  family({
    key: 'kongnamul-gukbap', title: 'Kongnamul-gukbap de Jeonju', nativeTitle: '콩나물국밥', romanizedTitle: 'kongnamul-gukbap', category: 'Soupes de riz aux pousses de soja', mealType: 'breakfast', region: 'Jeonju, Jeolla du Nord', style: 'Cuisine régionale populaire', role: 'Soupe',
    context: 'Spécialité de Jeonju, ce bol réunit riz, pousses de soja croquantes et bouillon d’anchois, avec œuf et condiments servis selon les maisons.',
    baseIngredients: ingredients(['riz cuit', 700, 'g'], ['pousses de soja', 520, 'g'], ['bouillon d’anchois', 1500, 'ml'], ['kimchi', 220, 'g'], ['cébettes', 4, 'pièces'], ['ail', 25, 'g']),
    technique: 'Cuire les pousses sans soulever inutilement le couvercle, ajouter le riz à la fin puis maintenir une ébullition courte avant de servir.',
    variants: proteinVariants, prepTime: 18, cookTime: 24, baseCalories: 325, baseProtein: 11,
  }),
  family({
    key: 'seolleongtang', title: 'Seolleongtang laiteux de Séoul', nativeTitle: '설렁탕', romanizedTitle: 'seolleongtang', category: 'Soupes d’os de bœuf', mealType: 'breakfast', region: 'Séoul', style: 'Cuisine de grandes marmites', role: 'Soupe',
    context: 'Les os de bœuf longuement bouillis produisent le bouillon blanc caractéristique, assaisonné à table avec sel, poivre et cébettes.',
    baseIngredients: ingredients(['os de bœuf', 1800, 'g'], ['eau', 3000, 'ml'], ['poitrine de bœuf', 520, 'g'], ['nouilles somyeon', 240, 'g'], ['cébettes', 5, 'pièces'], ['radis kkakdugi', 320, 'g']),
    technique: 'Blanchir et nettoyer les os, les bouillir longuement en renouvelant l’eau au besoin puis filtrer le bouillon avant d’ajouter la viande.',
    variants: vegetableVariants, prepTime: 35, cookTime: 180, difficulty: 'Intermédiaire', baseCalories: 390, baseProtein: 28,
  }),
  family({
    key: 'dwaeji-gukbap', title: 'Dwaeji-gukbap de Busan', nativeTitle: '돼지국밥', romanizedTitle: 'dwaeji-gukbap', category: 'Soupes de porc et riz', mealType: 'breakfast', region: 'Busan et Gyeongsang du Sud', style: 'Cuisine populaire de Busan', role: 'Soupe',
    context: 'Né comme repas substantiel dans le Sud-Est, ce bouillon de porc se complète à table de ciboulette, crevettes salées et pâte pimentée.',
    baseIngredients: ingredients(['os de porc', 1500, 'g'], ['épaule de porc', 720, 'g'], ['riz cuit', 700, 'g'], ['ciboulette buchu', 120, 'g'], ['saeujeot', 45, 'g'], ['cébettes', 5, 'pièces']),
    technique: 'Blanchir les os, maintenir un long frémissement, pocher la viande séparément puis assembler riz, tranches de porc et bouillon brûlant.',
    variants: vegetableVariants, prepTime: 35, cookTime: 150, difficulty: 'Intermédiaire', baseCalories: 430, baseProtein: 31,
  }),
  family({
    key: 'haejangguk', title: 'Haejangguk, soupe du réveil', nativeTitle: '해장국', romanizedTitle: 'haejangguk', category: 'Soupes restauratrices', mealType: 'breakfast', region: 'Toute la Corée du Sud', style: 'Cuisine populaire matinale', role: 'Soupe',
    context: 'Le mot désigne plusieurs soupes revigorantes servies tôt, des versions au sang de bœuf à celles aux pousses de soja ou au poisson séché.',
    baseIngredients: ingredients(['bouillon de bœuf', 1600, 'ml'], ['chou napa', 480, 'g'], ['fanes siraegi', 220, 'g'], ['doenjang', 55, 'g'], ['ail', 30, 'g'], ['cébettes', 5, 'pièces']),
    technique: 'Cuire longuement les feuilles dans le bouillon assaisonné, écumer soigneusement puis ajouter la garniture choisie selon son temps de cuisson.',
    variants: soupVariants, prepTime: 24, cookTime: 55, baseCalories: 340, baseProtein: 20,
  }),
  family({
    key: 'siraegi-guk', title: 'Siraegi-guk aux fanes séchées', nativeTitle: '시래기국', romanizedTitle: 'siraegi-guk', category: 'Soupes de feuilles séchées', mealType: 'breakfast', region: 'Provinces rurales coréennes', style: 'Cuisine paysanne', role: 'Soupe',
    context: 'Les fanes de radis séchées et réhydratées parfument une soupe rustique au doenjang, traditionnellement préparée durant les mois froids.',
    baseIngredients: ingredients(['fanes de radis siraegi', 320, 'g'], ['bouillon d’anchois', 1500, 'ml'], ['doenjang', 65, 'g'], ['ail', 28, 'g'], ['cébettes', 4, 'pièces'], ['piment gochugaru', 12, 'g']),
    technique: 'Réhydrater et attendrir longuement les fanes, les masser avec le doenjang puis les laisser mijoter jusqu’à ce qu’elles deviennent soyeuses.',
    variants: soupVariants, prepTime: 25, cookTime: 45, season: 'Hiver', baseCalories: 245, baseProtein: 10,
  }),
  family({
    key: 'doenjang-guk', title: 'Doenjang-guk quotidien', nativeTitle: '된장국', romanizedTitle: 'doenjang-guk', category: 'Soupes au soja fermenté', mealType: 'breakfast', region: 'Toute la Corée du Sud', style: 'Cuisine familiale', role: 'Soupe',
    context: 'Plus léger qu’un jjigae, ce bouillon au doenjang accompagne volontiers le riz du matin avec les légumes disponibles dans la cuisine.',
    baseIngredients: ingredients(['bouillon d’anchois et dasima', 1500, 'ml'], ['doenjang', 75, 'g'], ['ail', 25, 'g'], ['cébettes', 4, 'pièces'], ['piment vert', 2, 'pièces'], ['riz cuit', 650, 'g']),
    technique: 'Dissoudre le doenjang dans le bouillon filtré, cuire les légumes du plus ferme au plus tendre puis garder une saveur nette et légère.',
    variants: vegetableVariants, prepTime: 16, cookTime: 24, baseCalories: 255, baseProtein: 9,
  }),
  family({
    key: 'gyeran-bap', title: 'Gyeran-bap, riz à l’œuf', nativeTitle: '계란밥', romanizedTitle: 'gyeran-bap', category: 'Bols de riz aux œufs', mealType: 'breakfast', region: 'Toute la Corée du Sud', style: 'Cuisine domestique rapide',
    context: 'Un œuf, du riz chaud, un peu de ganjang et d’huile de sésame composent ce repas express familier, enrichi selon le contenu du réfrigérateur.',
    baseIngredients: ingredients(['riz blanc cuit', 850, 'g'], ['œufs', 8, 'pièces'], ['ganjang', 45, 'ml'], ['huile de sésame', 22, 'ml'], ['algue gim', 8, 'feuilles'], ['cébettes', 4, 'pièces']),
    technique: 'Cuire les œufs avec les jaunes encore souples, les poser sur le riz brûlant puis mélanger avec ganjang, huile et gim juste avant de manger.',
    variants: proteinVariants, prepTime: 10, cookTime: 10, batchable: false, leftoverFriendly: false, baseCalories: 395, baseProtein: 15,
    storage: 'Conserver le riz seul un jour au froid et cuire les œufs au moment du service; ne pas stocker le bol déjà mélangé.',
  }),
  family({
    key: 'gyeran-jjim', title: 'Gyeran-jjim vapeur', nativeTitle: '계란찜', romanizedTitle: 'gyeran-jjim', category: 'Flans d’œufs salés', mealType: 'breakfast', region: 'Toute la Corée du Sud', style: 'Cuisine au ttukbaegi', role: 'Repas complet',
    context: 'Ce flan d’œufs gonflé cuit doucement dans un pot en terre ou au bain-marie et se partage chaud au centre de la table.',
    baseIngredients: ingredients(['œufs', 10, 'pièces'], ['bouillon d’anchois', 450, 'ml'], ['saeujeot', 24, 'g'], ['cébettes', 4, 'pièces'], ['huile de sésame', 12, 'ml'], ['graines de sésame', 18, 'g']),
    technique: 'Battre sans trop mousser, filtrer l’appareil, cuire doucement en remuant au début puis couvrir pour obtenir une texture tendre et gonflée.',
    variants: vegetableVariants, prepTime: 12, cookTime: 18, batchable: false, leftoverFriendly: false, baseCalories: 220, baseProtein: 17,
  }),
  family({
    key: 'baekban', title: 'Baekban, table familiale du matin', nativeTitle: '백반', romanizedTitle: 'baekban', category: 'Menus de riz et banchan', mealType: 'breakfast', region: 'Toute la Corée du Sud', style: 'Table familiale complète',
    context: 'Le baekban associe un bol de riz, une soupe et plusieurs petits banchan; sa composition illustre l’équilibre quotidien de la table coréenne.',
    baseIngredients: ingredients(['riz blanc', 420, 'g'], ['bouillon léger', 900, 'ml'], ['kimchi de chou napa', 320, 'g'], ['épinards assaisonnés', 240, 'g'], ['pousses de soja assaisonnées', 240, 'g'], ['graines de sésame', 24, 'g']),
    technique: 'Cuire le riz et la soupe en parallèle, préparer chaque banchan séparément puis dresser de petites portions aux saveurs bien distinctes.',
    variants: proteinVariants, prepTime: 30, cookTime: 32, baseCalories: 430, baseProtein: 13,
  }),
  family({
    key: 'gimbap', title: 'Gimbap roulé du matin', nativeTitle: '김밥', romanizedTitle: 'gimbap', category: 'Rouleaux de riz au gim', mealType: 'breakfast', region: 'Toute la Corée du Sud', style: 'Cuisine nomade et familiale',
    context: 'Le gimbap enveloppe riz assaisonné et garnitures colorées dans une feuille de gim; il se prépare pour les trajets, pique-niques et matinées pressées.',
    baseIngredients: ingredients(['riz rond cuit', 850, 'g'], ['feuilles de gim', 10, 'pièces'], ['huile de sésame', 25, 'ml'], ['radis danmuji', 220, 'g'], ['carottes', 220, 'g'], ['épinards', 240, 'g']),
    technique: 'Assaisonner le riz encore chaud, aligner des garnitures bien égouttées, rouler fermement dans le gim puis trancher avec un couteau huilé.',
    variants: makeVariants([
      ['wonjo', 'classique au bœuf', '원조 김밥', 'wonjo gimbap', 'bœuf bulgogi'],
      ['chamchi', 'au thon mayonnaise', '참치 김밥', 'chamchi gimbap', 'thon et mayonnaise'],
      ['gimchi', 'au kimchi', '김치 김밥', 'gimchi gimbap', 'kimchi bien égoutté'],
      ['dongaeseu', 'à l’escalope de porc', '돈가스 김밥', 'donkkaseu gimbap', 'escalope de porc panée'],
      ['gyeran', 'à l’omelette épaisse', '계란 김밥', 'gyeran gimbap', 'omelette coréenne'],
      ['chijeu', 'au fromage', '치즈 김밥', 'chijeu gimbap', 'fromage doux'],
      ['myeolchi', 'aux anchois pimentés', '멸치 김밥', 'myeolchi gimbap', 'anchois sautés au piment'],
      ['dubu', 'au tofu braisé', '두부 김밥', 'dubu gimbap', 'tofu braisé'],
      ['beoseot', 'aux champignons', '버섯 김밥', 'beoseot gimbap', 'champignons sautés'],
      ['yachae', 'tout légumes', '야채 김밥', 'yachae gimbap', 'légumes coréens variés'],
    ]), prepTime: 35, cookTime: 24, difficulty: 'Intermédiaire', baseCalories: 390, baseProtein: 9,
    storage: 'Conserver au maximum une journée bien emballé à température fraîche; le froid durcit le riz et altère le gim.',
  }),
  family({
    key: 'samgak-gimbap', title: 'Samgak-gimbap triangulaire', nativeTitle: '삼각김밥', romanizedTitle: 'samgak-gimbap', category: 'Triangles de riz garnis', mealType: 'breakfast', region: 'Toute la Corée du Sud', style: 'Cuisine pratique contemporaine',
    context: 'Popularisé par les supérettes, ce triangle de riz enveloppé de gim propose des farces familières et constitue un petit-déjeuner rapide très courant.',
    baseIngredients: ingredients(['riz rond cuit', 850, 'g'], ['feuilles de gim', 10, 'pièces'], ['huile de sésame', 22, 'ml'], ['graines de sésame', 24, 'g'], ['sel fin', 6, 'g'], ['cébettes', 4, 'pièces']),
    technique: 'Refroidir légèrement le riz assaisonné, enfermer une petite farce au centre du triangle puis poser le gim au dernier moment.',
    variants: makeVariants([
      ['chamchi-mayo', 'thon mayonnaise', '참치마요', 'chamchi-mayo', 'thon et mayonnaise'],
      ['jeonju-bibim', 'bibim de Jeonju', '전주비빔', 'Jeonju-bibim', 'bœuf, namul et gochujang'],
      ['gimchi-bokkeum', 'kimchi sauté', '김치볶음', 'gimchi-bokkeum', 'kimchi sauté'],
      ['bulgogi', 'bœuf bulgogi', '불고기', 'bulgogi', 'bœuf bulgogi'],
      ['dakgalbi', 'poulet dakgalbi', '닭갈비', 'dakgalbi', 'poulet pimenté'],
      ['jeyuk', 'porc jeyuk', '제육', 'jeyuk', 'porc au gochujang'],
      ['myeongnan', 'œufs de lieu jaune', '명란', 'myeongnan', 'rogue salée de lieu jaune'],
      ['myeolchi', 'anchois et piment', '멸치고추', 'myeolchi-gochu', 'anchois et piment vert'],
      ['dubu', 'tofu au ganjang', '두부간장', 'dubu-ganjang', 'tofu au ganjang'],
      ['beoseot', 'champignons assaisonnés', '버섯', 'beoseot', 'champignons assaisonnés'],
    ]), prepTime: 24, cookTime: 16, baseCalories: 315, baseProtein: 7,
  }),
  family({
    key: 'gimchi-bokkeumbap', title: 'Riz sauté au kimchi', nativeTitle: '김치볶음밥', romanizedTitle: 'gimchi-bokkeumbap', category: 'Riz sautés au kimchi', mealType: 'breakfast', region: 'Toute la Corée du Sud', style: 'Cuisine domestique rapide',
    context: 'Ce plat transforme riz froid et kimchi bien fermenté en un bol vif, souvent couronné d’un œuf au plat pour un repas matinal complet.',
    baseIngredients: ingredients(['riz cuit refroidi', 900, 'g'], ['kimchi mûr', 480, 'g'], ['jus de kimchi', 100, 'ml'], ['gochujang', 35, 'g'], ['huile de sésame', 22, 'ml'], ['cébettes', 4, 'pièces']),
    technique: 'Sauter le kimchi jusqu’à légère caramélisation, ajouter le riz en le séparant puis réduire le jus pour garder des grains bien distincts.',
    variants: proteinVariants, prepTime: 16, cookTime: 14, baseCalories: 395, baseProtein: 9,
  }),
  family({
    key: 'janchi-guksu', title: 'Janchi-guksu en bouillon clair', nativeTitle: '잔치국수', romanizedTitle: 'janchi-guksu', category: 'Nouilles fines en bouillon', mealType: 'breakfast', region: 'Toute la Corée du Sud', style: 'Cuisine de fête populaire', role: 'Soupe',
    context: 'Les longues nouilles somyeon symbolisent la longévité et sont servies lors des célébrations, mais leur bouillon léger convient aussi au matin.',
    baseIngredients: ingredients(['nouilles somyeon', 600, 'g'], ['bouillon d’anchois et dasima', 1500, 'ml'], ['courgette coréenne', 260, 'g'], ['carottes', 160, 'g'], ['ganjang', 40, 'ml'], ['cébettes', 4, 'pièces']),
    technique: 'Cuire et rincer les nouilles pour retirer l’amidon, les réchauffer dans le bouillon puis répartir les garnitures taillées en fins filaments.',
    variants: noodleVariants, prepTime: 20, cookTime: 22, baseCalories: 330, baseProtein: 9,
  }),
  family({
    key: 'gilgeori-toseuteu', title: 'Toast de rue coréen', nativeTitle: '길거리 토스트', romanizedTitle: 'gilgeori-toseuteu', category: 'Sandwichs chauds du matin', mealType: 'breakfast', region: 'Villes de Corée du Sud', style: 'Cuisine de rue contemporaine',
    context: 'Vendu près des gares et écoles, le toast coréen réunit pain doré, omelette au chou et sauce douce dans un format facile à emporter.',
    baseIngredients: ingredients(['pain de mie', 8, 'tranches'], ['œufs', 8, 'pièces'], ['chou blanc', 420, 'g'], ['carottes', 160, 'g'], ['beurre', 45, 'g'], ['ketchup', 80, 'ml']),
    technique: 'Dorer le pain au beurre, cuire une galette d’œuf et de légumes à la même taille puis assembler et presser légèrement le sandwich.',
    variants: makeVariants([
      ['wonjo', 'classique au chou', '원조 토스트', 'wonjo toseuteu', 'chou blanc supplémentaire'],
      ['haem', 'au jambon', '햄 토스트', 'haem toseuteu', 'jambon cuit'],
      ['chijeu', 'au fromage', '치즈 토스트', 'chijeu toseuteu', 'fromage doux'],
      ['haem-chijeu', 'jambon-fromage', '햄치즈 토스트', 'haem-chijeu toseuteu', 'jambon et fromage'],
      ['bulgogi', 'au bulgogi', '불고기 토스트', 'bulgogi toseuteu', 'bœuf bulgogi'],
      ['jeyuk', 'au porc pimenté', '제육 토스트', 'jeyuk toseuteu', 'porc au gochujang'],
      ['chamchi', 'au thon', '참치 토스트', 'chamchi toseuteu', 'thon assaisonné'],
      ['gamja', 'à la pomme de terre', '감자 토스트', 'gamja toseuteu', 'galette de pomme de terre'],
      ['oksusu', 'au maïs doux', '옥수수 토스트', 'oksusu toseuteu', 'maïs doux'],
      ['gimchi', 'au kimchi', '김치 토스트', 'gimchi toseuteu', 'kimchi sauté'],
    ]), prepTime: 20, cookTime: 18, batchable: false, leftoverFriendly: false, baseCalories: 380, baseProtein: 16,
    storage: 'Préparer les garnitures un jour à l’avance au froid, mais griller et assembler le toast juste avant de le manger.',
  }),
]

const lunchFamilies: KoreanFamily[] = [
  family({
    key: 'bibimbap', title: 'Bibimbap aux namul', nativeTitle: '비빔밥', romanizedTitle: 'bibimbap', category: 'Bols de riz mélangés', mealType: 'lunch', region: 'Toute la Corée du Sud', style: 'Cuisine régionale du riz',
    context: 'Le riz est couvert de namul préparés séparément avant d’être mélangé avec gochujang et huile de sésame; plusieurs villes possèdent leur style.',
    baseIngredients: ingredients(['riz rond cuit', 850, 'g'], ['épinards', 220, 'g'], ['pousses de soja', 240, 'g'], ['carottes', 180, 'g'], ['gochujang', 80, 'g'], ['huile de sésame', 24, 'ml']),
    technique: 'Cuire et assaisonner chaque légume séparément, disposer les couleurs autour du riz puis mélanger seulement à table avec la sauce.',
    variants: makeVariants([
      ['jeonju', 'façon Jeonju au yukhoe', '전주비빔밥', 'Jeonju-bibimbap', 'bœuf cru assaisonné yukhoe'],
      ['jinju', 'façon Jinju', '진주비빔밥', 'Jinju-bibimbap', 'bœuf haché assaisonné'],
      ['tongyeong', 'façon Tongyeong aux fruits de mer', '통영비빔밥', 'Tongyeong-bibimbap', 'fruits de mer cuits'],
      ['dolsot', 'en bol de pierre', '돌솥비빔밥', 'dolsot-bibimbap', 'riz croustillant de bol en pierre'],
      ['yukhoe', 'au tartare yukhoe', '육회비빔밥', 'yukhoe-bibimbap', 'tartare de bœuf coréen'],
      ['hoedeopbap', 'au poisson cru', '회덮밥', 'hoe-deopbap', 'poisson cru très frais'],
      ['sanchae', 'aux herbes de montagne', '산채비빔밥', 'sanchae-bibimbap', 'herbes sauvages de montagne'],
      ['bori', 'à l’orge', '보리비빔밥', 'bori-bibimbap', 'orge cuit'],
      ['kongnamul', 'aux pousses de soja', '콩나물비빔밥', 'kongnamul-bibimbap', 'pousses de soja assaisonnées'],
      ['sachal', 'façon cuisine de temple', '사찰비빔밥', 'sachal-bibimbap', 'namul sans alliacées'],
    ]), prepTime: 35, cookTime: 28, baseCalories: 410, baseProtein: 10,
  }),
  family({
    key: 'bulgogi', title: 'Bulgogi mariné', nativeTitle: '불고기', romanizedTitle: 'bulgogi', category: 'Viandes marinées grillées', mealType: 'lunch', region: 'Toute la Corée du Sud', style: 'Cuisine de grill et de poêle', role: 'Plat principal',
    context: 'La marinade au ganjang, poire coréenne, ail et sésame attendrit de fines tranches saisies rapidement, avec des styles régionaux distincts.',
    baseIngredients: ingredients(['ganjang', 70, 'ml'], ['poire coréenne', 260, 'g'], ['ail', 35, 'g'], ['cébettes', 5, 'pièces'], ['huile de sésame', 25, 'ml'], ['graines de sésame', 24, 'g']),
    technique: 'Mélanger la marinade, enrober les tranches sans les noyer, laisser reposer au froid puis saisir par petites quantités à feu vif.',
    variants: makeVariants([
      ['seoul', 'bœuf au bouillon de Séoul', '서울식 불고기', 'Seoul-sik bulgogi', 'bœuf finement tranché'],
      ['eonyang', 'bœuf grillé d’Eonyang', '언양불고기', 'Eonyang-bulgogi', 'bœuf haché grossièrement'],
      ['gwangyang', 'bœuf de Gwangyang', '광양불고기', 'Gwangyang-bulgogi', 'bœuf mariné pour charbon'],
      ['dwaeji', 'porc au gochujang', '돼지불고기', 'dwaeji-bulgogi', 'porc émincé'],
      ['dak', 'poulet mariné', '닭불고기', 'dak-bulgogi', 'poulet désossé'],
      ['ori', 'canard mariné', '오리불고기', 'ori-bulgogi', 'canard émincé'],
      ['ojingeo', 'calamar pimenté', '오징어불고기', 'ojingeo-bulgogi', 'calamar préparé'],
      ['beoseot', 'champignons au ganjang', '버섯불고기', 'beoseot-bulgogi', 'champignons variés'],
      ['dubu', 'tofu grillé mariné', '두부불고기', 'dubu-bulgogi', 'tofu ferme'],
      ['maeun', 'bœuf pimenté', '매운 불고기', 'maeun bulgogi', 'bœuf et gochujang'],
    ]), prepTime: 28, cookTime: 14, baseCalories: 280, baseProtein: 8,
  }),
  family({
    key: 'galbi-jjim', title: 'Galbi-jjim braisé', nativeTitle: '갈비찜', romanizedTitle: 'galbi-jjim', category: 'Côtes braisées', mealType: 'lunch', region: 'Toute la Corée du Sud', style: 'Cuisine de fête', role: 'Plat principal',
    context: 'Les côtes mijotent dans une sauce douce au ganjang avec radis, carotte et aromates; le plat est associé aux fêtes et réunions familiales.',
    baseIngredients: ingredients(['côtes de bœuf', 1200, 'g'], ['ganjang', 100, 'ml'], ['radis coréen', 420, 'g'], ['poire coréenne', 240, 'g'], ['ail', 40, 'g'], ['huile de sésame', 22, 'ml']),
    technique: 'Dégorger et blanchir les côtes, les braiser doucement puis ajouter les légumes assez tard pour conserver leurs contours et glacer la sauce.',
    variants: vegetableVariants, prepTime: 35, cookTime: 90, difficulty: 'Intermédiaire', budget: 'Généreux', baseCalories: 490, baseProtein: 34,
  }),
  family({
    key: 'samgyeopsal-gui', title: 'Samgyeopsal grillé', nativeTitle: '삼겹살구이', romanizedTitle: 'samgyeopsal-gui', category: 'Grillades de poitrine de porc', mealType: 'lunch', region: 'Toute la Corée du Sud', style: 'Barbecue coréen', role: 'Plat principal',
    context: 'Les tranches de poitrine grillent à table et se mangent en ssam avec laitue, ail, ssamjang et accompagnements acides ou fermentés.',
    baseIngredients: ingredients(['poitrine de porc', 900, 'g'], ['feuilles de laitue', 24, 'pièces'], ['ssamjang', 120, 'g'], ['ail', 40, 'g'], ['kimchi', 360, 'g'], ['huile de sésame', 25, 'ml']),
    technique: 'Chauffer fortement la plaque, griller sans entasser, évacuer l’excès de gras puis découper les bandes avant de composer chaque ssam.',
    variants: vegetableVariants, prepTime: 22, cookTime: 20, budget: 'Moyen', batchable: false, leftoverFriendly: false, baseCalories: 530, baseProtein: 32,
  }),
  family({
    key: 'bossam', title: 'Bossam de porc poché', nativeTitle: '보쌈', romanizedTitle: 'bossam', category: 'Porc poché et feuilles', mealType: 'lunch', region: 'Toute la Corée du Sud', style: 'Cuisine de partage', role: 'Plat principal',
    context: 'Le porc doucement poché est tranché puis enveloppé dans chou salé ou laitue avec ssamjang, ail et kimchi fraîche de saison.',
    baseIngredients: ingredients(['poitrine de porc', 1000, 'g'], ['chou napa salé', 700, 'g'], ['doenjang', 65, 'g'], ['ail', 45, 'g'], ['gingembre', 30, 'g'], ['ssamjang', 120, 'g']),
    technique: 'Pocher le porc sous le frémissement avec les aromates, le laisser reposer dans le bouillon puis le trancher contre les fibres.',
    variants: vegetableVariants, prepTime: 30, cookTime: 65, budget: 'Moyen', baseCalories: 470, baseProtein: 31,
  }),
  family({
    key: 'dakgalbi', title: 'Dakgalbi de Chuncheon', nativeTitle: '닭갈비', romanizedTitle: 'dakgalbi', category: 'Poulet sauté au gochujang', mealType: 'lunch', region: 'Chuncheon, Gangwon', style: 'Cuisine sur plaque', role: 'Plat principal',
    context: 'À Chuncheon, poulet, chou, patate douce et tteok cuisent ensemble sur une large plaque dans une sauce rouge relevée.',
    baseIngredients: ingredients(['poulet désossé', 900, 'g'], ['chou blanc', 520, 'g'], ['patate douce', 380, 'g'], ['gochujang', 90, 'g'], ['gochugaru', 25, 'g'], ['feuilles de périlla', 40, 'g']),
    technique: 'Mariner le poulet, démarrer avec les légumes fermes puis remuer sur la plaque jusqu’à cuisson et caramélisation légère de la sauce.',
    variants: vegetableVariants, prepTime: 28, cookTime: 24, baseCalories: 430, baseProtein: 35,
  }),
  family({
    key: 'jjimdak', title: 'Jjimdak d’Andong', nativeTitle: '찜닭', romanizedTitle: 'jjimdak', category: 'Poulet braisé au ganjang', mealType: 'lunch', region: 'Andong, Gyeongsang du Nord', style: 'Cuisine régionale braisée', role: 'Plat principal',
    context: 'Le poulet d’Andong est braisé avec ganjang, piments, légumes et nouilles de patate douce dans une sauce sombre, douce et relevée.',
    baseIngredients: ingredients(['poulet en morceaux', 1200, 'g'], ['ganjang', 110, 'ml'], ['nouilles dangmyeon', 260, 'g'], ['pommes de terre', 420, 'g'], ['carottes', 240, 'g'], ['piments séchés', 18, 'g']),
    technique: 'Blanchir le poulet, le braiser avec la sauce et les légumes puis ajouter les dangmyeon réhydratées seulement en fin de cuisson.',
    variants: vegetableVariants, prepTime: 30, cookTime: 48, baseCalories: 465, baseProtein: 37,
  }),
  family({
    key: 'gimchi-jjigae', title: 'Gimchi-jjigae mijoté', nativeTitle: '김치찌개', romanizedTitle: 'gimchi-jjigae', category: 'Ragoûts au kimchi', mealType: 'lunch', region: 'Toute la Corée du Sud', style: 'Cuisine familiale en ttukbaegi', role: 'Soupe',
    context: 'Un kimchi bien fermenté donne acidité et profondeur à ce ragoût quotidien, servi bouillonnant avec riz et quelques banchan.',
    baseIngredients: ingredients(['kimchi mûr', 650, 'g'], ['jus de kimchi', 150, 'ml'], ['bouillon d’anchois', 1100, 'ml'], ['gochugaru', 20, 'g'], ['ail', 30, 'g'], ['cébettes', 4, 'pièces']),
    technique: 'Faire revenir le kimchi pour concentrer ses arômes, ajouter le bouillon et laisser mijoter avant d’incorporer les éléments fragiles.',
    variants: stewVariants, prepTime: 18, cookTime: 32, baseCalories: 285, baseProtein: 9,
  }),
  family({
    key: 'doenjang-jjigae', title: 'Doenjang-jjigae rustique', nativeTitle: '된장찌개', romanizedTitle: 'doenjang-jjigae', category: 'Ragoûts au soja fermenté', mealType: 'lunch', region: 'Toute la Corée du Sud', style: 'Cuisine familiale en ttukbaegi', role: 'Soupe',
    context: 'Plus concentré que le doenjang-guk, ce ragoût mêle pâte de soja fermentée, légumes et bouillon d’anchois dans un petit pot de terre.',
    baseIngredients: ingredients(['bouillon d’anchois et dasima', 1100, 'ml'], ['doenjang', 95, 'g'], ['courgette coréenne', 320, 'g'], ['radis coréen', 280, 'g'], ['ail', 28, 'g'], ['piment vert', 3, 'pièces']),
    technique: 'Dissoudre le doenjang dans le bouillon, cuire d’abord radis et pomme de terre puis finir avec les ingrédients tendres sans trop réduire.',
    variants: stewVariants, prepTime: 18, cookTime: 28, baseCalories: 270, baseProtein: 11,
  }),
  family({
    key: 'budae-jjigae', title: 'Budae-jjigae d’Uijeongbu', nativeTitle: '부대찌개', romanizedTitle: 'budae-jjigae', category: 'Ragoûts composés épicés', mealType: 'lunch', region: 'Uijeongbu, Gyeonggi', style: 'Cuisine d’après-guerre', role: 'Soupe',
    context: 'Né après la guerre de Corée, ce ragoût associe kimchi et assaisonnements coréens à des viandes en conserve et nouilles instantanées.',
    baseIngredients: ingredients(['kimchi mûr', 420, 'g'], ['bouillon d’anchois', 1200, 'ml'], ['jambon en conserve', 280, 'g'], ['saucisses', 280, 'g'], ['gochujang', 65, 'g'], ['nouilles ramyeon', 2, 'paquets']),
    technique: 'Disposer les éléments en secteurs, verser le bouillon assaisonné, laisser bouillir à table puis cuire les nouilles seulement à la fin.',
    variants: stewVariants, prepTime: 24, cookTime: 25, baseCalories: 470, baseProtein: 24,
  }),
  family({
    key: 'sundubu-jjigae', title: 'Sundubu-jjigae bouillonnant', nativeTitle: '순두부찌개', romanizedTitle: 'sundubu-jjigae', category: 'Ragoûts de tofu soyeux', mealType: 'lunch', region: 'Toute la Corée du Sud', style: 'Cuisine en ttukbaegi', role: 'Soupe',
    context: 'Le tofu très tendre mijote dans un bouillon rouge servi encore bouillonnant; un œuf est souvent cassé dans le pot juste avant le repas.',
    baseIngredients: ingredients(['tofu soyeux sundubu', 900, 'g'], ['bouillon d’anchois et dasima', 1100, 'ml'], ['gochugaru', 28, 'g'], ['huile pimentée', 35, 'ml'], ['ail', 28, 'g'], ['cébettes', 4, 'pièces']),
    technique: 'Parfumer l’huile avec le piment sans le brûler, verser le bouillon puis déposer le tofu en larges cuillerées pour conserver sa texture.',
    variants: stewVariants, prepTime: 18, cookTime: 22, baseCalories: 285, baseProtein: 15,
  }),
  family({
    key: 'gamjatang', title: 'Gamjatang aux os de porc', nativeTitle: '감자탕', romanizedTitle: 'gamjatang', category: 'Ragoûts d’échine de porc', mealType: 'lunch', region: 'Incheon et toute la Corée du Sud', style: 'Cuisine populaire en marmite', role: 'Soupe',
    context: 'Des vertèbres de porc mijotent avec fanes de radis, pommes de terre, doenjang et poudre de périlla dans un bouillon robuste à partager.',
    baseIngredients: ingredients(['os charnus de porc', 1600, 'g'], ['pommes de terre', 700, 'g'], ['fanes siraegi', 300, 'g'], ['doenjang', 70, 'g'], ['gochugaru', 28, 'g'], ['poudre de périlla', 45, 'g']),
    technique: 'Blanchir et rincer les os, les mijoter jusqu’à tendreté puis ajouter pommes de terre et fanes assez tard pour garder leur tenue.',
    variants: vegetableVariants, prepTime: 35, cookTime: 100, difficulty: 'Intermédiaire', baseCalories: 455, baseProtein: 33,
  }),
  family({
    key: 'naengmyeon', title: 'Naengmyeon, nouilles froides', nativeTitle: '냉면', romanizedTitle: 'naengmyeon', category: 'Nouilles froides de sarrasin', mealType: 'lunch', region: 'Séoul et traditions du Nord', style: 'Cuisine froide estivale',
    context: 'Issues des traditions de Pyongyang et Hamhung, les nouilles froides se servent dans un bouillon glacé ou mélangées à une sauce pimentée.',
    baseIngredients: ingredients(['nouilles de sarrasin naengmyeon', 700, 'g'], ['bouillon de bœuf', 1200, 'ml'], ['dongchimi', 500, 'ml'], ['concombre', 280, 'g'], ['radis mariné', 260, 'g'], ['vinaigre de riz', 45, 'ml']),
    technique: 'Cuire très brièvement les nouilles, les rincer jusqu’à parfait refroidissement puis les servir dans un bol et un bouillon tous deux glacés.',
    variants: makeVariants([
      ['pyeongyang', 'mul naengmyeon de Pyongyang', '평양냉면', 'Pyeongyang-naengmyeon', 'bouillon clair de bœuf et dongchimi', 900, 'ml'],
      ['hamheung', 'bibim naengmyeon de Hamhung', '함흥냉면', 'Hamheung-naengmyeon', 'sauce pimentée de Hamhung'],
      ['mul', 'en bouillon glacé', '물냉면', 'mul-naengmyeon', 'bouillon glacé au dongchimi', 900, 'ml'],
      ['bibim', 'mélangé au gochujang', '비빔냉면', 'bibim-naengmyeon', 'sauce au gochujang'],
      ['hoe', 'au poisson cru assaisonné', '회냉면', 'hoe-naengmyeon', 'poisson cru assaisonné'],
      ['yeolmu', 'au kimchi de jeunes radis', '열무냉면', 'yeolmu-naengmyeon', 'kimchi de jeunes radis'],
      ['dongchimi', 'au dongchimi pur', '동치미냉면', 'dongchimi-naengmyeon', 'bouillon de dongchimi', 900, 'ml'],
      ['yukjeon', 'aux lamelles de bœuf', '육전냉면', 'yukjeon-naengmyeon', 'bœuf finement poêlé'],
      ['memil', 'au sarrasin prononcé', '메밀냉면', 'memil-naengmyeon', 'nouilles riches en sarrasin'],
      ['chaesik', 'aux légumes marinés', '채식냉면', 'chaesik-naengmyeon', 'légumes et poire coréenne'],
    ]), prepTime: 28, cookTime: 15, season: 'Été', batchable: false, baseCalories: 360, baseProtein: 12,
  }),
  family({
    key: 'bibim-guksu', title: 'Bibim-guksu pimentées', nativeTitle: '비빔국수', romanizedTitle: 'bibim-guksu', category: 'Nouilles froides mélangées', mealType: 'lunch', region: 'Toute la Corée du Sud', style: 'Cuisine estivale et bunsik',
    context: 'Les fines somyeon froides sont mélangées à une sauce gochujang aigre-douce avec concombre, kimchi et garnitures fraîches.',
    baseIngredients: ingredients(['nouilles somyeon', 620, 'g'], ['gochujang', 90, 'g'], ['vinaigre de riz', 65, 'ml'], ['concombre', 320, 'g'], ['kimchi', 280, 'g'], ['huile de sésame', 24, 'ml']),
    technique: 'Cuire puis rincer abondamment les nouilles, préparer une sauce vive et mélanger au dernier moment pour éviter qu’elles ne collent.',
    variants: proteinVariants, prepTime: 22, cookTime: 10, season: 'Été', batchable: false, baseCalories: 350, baseProtein: 9,
  }),
  family({
    key: 'kalguksu', title: 'Kalguksu, nouilles taillées au couteau', nativeTitle: '칼국수', romanizedTitle: 'kalguksu', category: 'Nouilles fraîches en bouillon', mealType: 'lunch', region: 'Séoul, Gyeonggi et Chungcheong', style: 'Cuisine de marché', role: 'Soupe',
    context: 'Une pâte de blé abaissée et taillée au couteau cuit directement dans un bouillon, auquel elle apporte une légère onctuosité.',
    baseIngredients: ingredients(['farine de blé', 520, 'g'], ['eau', 260, 'ml'], ['bouillon d’anchois et dasima', 1500, 'ml'], ['courgette coréenne', 280, 'g'], ['ail', 25, 'g'], ['cébettes', 4, 'pièces']),
    technique: 'Pétrir et laisser détendre la pâte, l’abaisser puis tailler des rubans réguliers avant de les cuire directement dans le bouillon frémissant.',
    variants: noodleVariants, prepTime: 38, cookTime: 20, difficulty: 'Intermédiaire', baseCalories: 345, baseProtein: 10,
  }),
  family({
    key: 'jjajangmyeon', title: 'Jjajangmyeon sino-coréennes', nativeTitle: '짜장면', romanizedTitle: 'jjajangmyeon', category: 'Nouilles à la pâte de haricot noir', mealType: 'lunch', region: 'Incheon et toute la Corée du Sud', style: 'Cuisine sino-coréenne',
    context: 'La pâte chunjang frite avec oignon et garniture forme une sauce noire épaisse, devenue un classique populaire de livraison et de restaurant.',
    baseIngredients: ingredients(['nouilles de blé fraîches', 760, 'g'], ['pâte chunjang', 130, 'g'], ['oignons', 620, 'g'], ['courgette', 280, 'g'], ['chou blanc', 260, 'g'], ['fécule de pomme de terre', 35, 'g']),
    technique: 'Frire le chunjang pour adoucir son amertume, cuire les dés de légumes et réduire la sauce avant de la lier légèrement.',
    variants: proteinVariants, prepTime: 24, cookTime: 22, baseCalories: 420, baseProtein: 12,
  }),
  family({
    key: 'jjamppong', title: 'Jjamppong rouge et fumé', nativeTitle: '짬뽕', romanizedTitle: 'jjamppong', category: 'Soupes de nouilles pimentées', mealType: 'lunch', region: 'Incheon et toute la Corée du Sud', style: 'Cuisine sino-coréenne au wok', role: 'Soupe',
    context: 'Légumes et garnitures sont saisis au wok avant d’être mouillés, donnant au bouillon pimenté un parfum fumé caractéristique.',
    baseIngredients: ingredients(['nouilles de blé fraîches', 720, 'g'], ['bouillon clair', 1500, 'ml'], ['chou napa', 420, 'g'], ['oignons', 320, 'g'], ['gochugaru', 32, 'g'], ['ail', 30, 'g']),
    technique: 'Saisir fortement aromates et légumes, torréfier le gochugaru sans le brûler, verser le bouillon puis cuire les nouilles séparément.',
    variants: noodleVariants, prepTime: 26, cookTime: 22, baseCalories: 370, baseProtein: 12,
  }),
  family({
    key: 'tteokbokki', title: 'Tteokbokki de bunsik', nativeTitle: '떡볶이', romanizedTitle: 'tteokbokki', category: 'Gâteaux de riz en sauce', mealType: 'lunch', region: 'Toute la Corée du Sud', style: 'Cuisine de rue et bunsik',
    context: 'Les cylindres de riz mijotent dans une sauce rouge douce et pimentée; la version royale au ganjang rappelle une histoire plus ancienne du plat.',
    baseIngredients: ingredients(['tteok cylindriques', 800, 'g'], ['bouillon d’anchois et dasima', 900, 'ml'], ['gochujang', 100, 'g'], ['gochugaru', 24, 'g'], ['eomuk', 320, 'g'], ['cébettes', 4, 'pièces']),
    technique: 'Détendre la sauce dans le bouillon, mijoter les tteok jusqu’à tendreté et réduction brillante puis ajouter les éléments fragiles en dernier.',
    variants: makeVariants([
      ['gochujang', 'rouge classique', '고추장 떡볶이', 'gochujang-tteokbokki', 'sauce gochujang'],
      ['gungjung', 'royal au ganjang', '궁중 떡볶이', 'gungjung-tteokbokki', 'bœuf et sauce ganjang'],
      ['gukmul', 'en sauce abondante', '국물 떡볶이', 'gungmul-tteokbokki', 'bouillon pimenté', 900, 'ml'],
      ['gireum', 'sauté à l’huile', '기름 떡볶이', 'gireum-tteokbokki', 'huile au gochugaru', 70, 'ml'],
      ['jjajang', 'à la sauce noire', '짜장 떡볶이', 'jjajang-tteokbokki', 'pâte chunjang'],
      ['keori', 'au curry', '카레 떡볶이', 'kare-tteokbokki', 'poudre de curry coréenne'],
      ['chijeu', 'au fromage', '치즈 떡볶이', 'chijeu-tteokbokki', 'fromage doux'],
      ['roje', 'sauce rosée moderne', '로제 떡볶이', 'roje-tteokbokki', 'crème et gochujang', 350, 'ml'],
      ['haemul', 'aux fruits de mer', '해물 떡볶이', 'haemul-tteokbokki', 'crevettes et calamar'],
      ['kkaennip', 'aux feuilles de périlla', '깻잎 떡볶이', 'kkaennip-tteokbokki', 'feuilles de périlla'],
    ]), prepTime: 18, cookTime: 22, baseCalories: 400, baseProtein: 10,
  }),
  family({
    key: 'japchae', title: 'Japchae aux dangmyeon', nativeTitle: '잡채', romanizedTitle: 'japchae', category: 'Vermicelles de patate douce', mealType: 'lunch', region: 'Toute la Corée du Sud', style: 'Cuisine de fête et familiale',
    context: 'Les dangmyeon translucides sont mélangées avec légumes cuits séparément et sauce au ganjang, un plat fréquent lors des fêtes.',
    baseIngredients: ingredients(['nouilles dangmyeon', 420, 'g'], ['épinards', 320, 'g'], ['carottes', 220, 'g'], ['oignons', 280, 'g'], ['ganjang', 70, 'ml'], ['huile de sésame', 28, 'ml']),
    technique: 'Cuire chaque légume séparément, assaisonner les nouilles encore chaudes puis réunir délicatement tous les éléments sans les écraser.',
    variants: proteinVariants, prepTime: 30, cookTime: 24, baseCalories: 390, baseProtein: 9,
  }),
  family({
    key: 'pajeon', title: 'Pajeon aux longues cébettes', nativeTitle: '파전', romanizedTitle: 'pajeon', category: 'Galettes salées coréennes', mealType: 'lunch', region: 'Toute la Corée du Sud', style: 'Cuisine de poêle et de makgeolli',
    context: 'De longues cébettes liées par une pâte légère sont poêlées jusqu’à des bords croustillants; la galette accompagne volontiers le makgeolli.',
    baseIngredients: ingredients(['cébettes longues', 520, 'g'], ['farine de blé', 260, 'g'], ['farine de riz', 80, 'g'], ['eau glacée', 420, 'ml'], ['œufs', 4, 'pièces'], ['huile neutre', 90, 'ml']),
    technique: 'Aligner les cébettes dans la poêle, verser juste assez de pâte pour les lier puis retourner une fois lorsque le dessous est bien doré.',
    variants: makeVariants([
      ['haemul', 'aux fruits de mer', '해물파전', 'haemul-pajeon', 'crevettes, moules et calamar'],
      ['ojingeo', 'au calamar', '오징어파전', 'ojingeo-pajeon', 'calamar préparé'],
      ['saeu', 'aux crevettes', '새우파전', 'saeu-pajeon', 'crevettes décortiquées'],
      ['gul', 'aux huîtres', '굴파전', 'gul-pajeon', 'huîtres fraîches'],
      ['bajirak', 'aux palourdes', '바지락파전', 'bajirak-pajeon', 'palourdes décoquillées'],
      ['gimchi', 'au kimchi', '김치파전', 'gimchi-pajeon', 'kimchi bien égoutté'],
      ['soegogi', 'au bœuf', '쇠고기파전', 'soegogi-pajeon', 'bœuf finement haché'],
      ['dwaejigogi', 'au porc', '돼지고기파전', 'dwaejigogi-pajeon', 'porc finement haché'],
      ['beoseot', 'aux champignons', '버섯파전', 'beoseot-pajeon', 'champignons variés'],
      ['minari', 'au minari', '미나리파전', 'minari-pajeon', 'minari frais'],
    ]), prepTime: 24, cookTime: 20, difficulty: 'Intermédiaire', batchable: false, baseCalories: 360, baseProtein: 11,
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

const buildRecipe = (spec: KoreanFamily, selected: KoreanVariant, index: number): KoreanRecipe => {
  const title = `${spec.title} — ${selected.title}`
  const prepTime = spec.prepTime + (index % 3) * 2
  return {
    id: `kr-${String(index + 1).padStart(3, '0')}-${spec.key}-${selected.key}`,
    slug: `kr-${slugify(title)}`,
    country: 'KR',
    region: spec.region,
    style: spec.style,
    role: spec.role,
    familyKey: `kr-${spec.key}`,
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
      `Peser tous les ingrédients puis préparer ${selected.mainIngredient} en morceaux réguliers avant de commencer la recette.`,
      spec.miseEnPlace,
      selected.action,
      spec.technique,
      'Goûter et rectifier le ganjang, l’acidité, le gochugaru et l’huile de sésame sans couvrir la saveur principale.',
      spec.service,
    ],
    tags: unique(['Corée du Sud', spec.region, spec.style, spec.category.toLowerCase(), selected.mainIngredient, spec.mealType === 'breakfast' ? 'petit-déjeuner' : 'déjeuner']),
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
export const koreanBreakfastLunchRecipes: KoreanRecipe[] = allFamilies.flatMap((spec, familyIndex) =>
  spec.variants.map((selected, variantIndex) => buildRecipe(spec, selected, familyIndex * 10 + variantIndex)),
)

const photoNoise = '-menu -logo -packaging -illustration -drawing -raw -uncooked -restaurant'

/** Requêtes Wikimedia anglaises explicites, une entrée stable pour chaque familyKey publié. */
export const koreanBreakfastLunchPhotoQueries = {
  'kr-juk': [`Korean juk rice porridge bowl -noodles ${photoNoise}`, `intitle:Juk Korean porridge ${photoNoise}`, `Jeonbok-juk Korean ${photoNoise}`],
  'kr-nurungji': [`Korean nurungji scorched rice -seafood ${photoNoise}`, `nurungji porridge Korean breakfast -seafood ${photoNoise}`],
  'kr-tteokguk': [`Korean tteokguk sliced rice cake soup ${photoNoise}`, `Korean New Year rice cake soup ${photoNoise}`],
  'kr-mandutguk': [`Korean mandutguk dumpling soup bowl ${photoNoise}`, `Korean mandu soup food ${photoNoise}`],
  'kr-miyeokguk': [`intitle:Miyeok-guk Korean soup ${photoNoise}`, `Korean miyeokguk seaweed soup -cold -cucumber ${photoNoise}`, `So-gogi-miyeok-guk ${photoNoise}`],
  'kr-bugeotguk': [`Korean bugeotguk dried pollack soup ${photoNoise}`, `Korean dried pollock breakfast soup ${photoNoise}`],
  'kr-kongnamul-gukbap': [`intitle:Kongnamul-gukbap ${photoNoise}`, `Jeonju kongnamul gukbap rice soup ${photoNoise}`],
  'kr-seolleongtang': [`Korean seolleongtang ox bone soup bowl ${photoNoise}`, `Seoul milky beef bone soup ${photoNoise}`],
  'kr-dwaeji-gukbap': [`Korean dwaeji gukbap Busan ${photoNoise}`, `Busan pork rice soup bowl ${photoNoise}`],
  'kr-haejangguk': [`Korean haejangguk hangover soup bowl ${photoNoise}`, `Korean hearty morning soup ${photoNoise}`],
  'kr-siraegi-guk': [`Korean siraegi guk dried radish greens soup ${photoNoise}`, `Korean radish leaf soup bowl ${photoNoise}`],
  'kr-doenjang-guk': [`Korean doenjang guk light soybean paste soup ${photoNoise}`, `Korean soybean paste breakfast soup ${photoNoise}`],
  'kr-gyeran-bap': [`intitle:Ganjang-gyeran-bap ${photoNoise}`, `Korean gyeran bap egg rice bowl -bento ${photoNoise}`, `Korean egg soy sauce rice ${photoNoise}`],
  'kr-gyeran-jjim': [`Korean gyeran jjim steamed eggs ${photoNoise}`, `Korean steamed egg earthenware bowl ${photoNoise}`],
  'kr-baekban': [`Korean baekban set meal rice side dishes ${photoNoise}`, `Korean home style set meal banchan ${photoNoise}`],
  'kr-gimbap': [`Korean gimbap sliced seaweed rice rolls ${photoNoise}`, `Korean kimbap platter ${photoNoise}`],
  'kr-samgak-gimbap': [`Korean samgak gimbap triangular rice ${photoNoise}`, `Korean triangle rice ball seaweed ${photoNoise}`],
  'kr-gimchi-bokkeumbap': [`Korean kimchi fried rice egg ${photoNoise}`, `Korean gimchi bokkeumbap bowl ${photoNoise}`],
  'kr-janchi-guksu': [`Korean janchi guksu banquet noodle soup ${photoNoise}`, `Korean anchovy broth thin noodles ${photoNoise}`],
  'kr-gilgeori-toseuteu': [`Korean street toast cabbage egg sandwich ${photoNoise}`, `Korean gilgeori toast breakfast ${photoNoise}`],
  'kr-bibimbap': [`Korean bibimbap mixed rice bowl ${photoNoise}`, `Jeonju bibimbap food ${photoNoise}`],
  'kr-bulgogi': [`Korean bulgogi grilled marinated beef ${photoNoise}`, `Korean beef bulgogi plate ${photoNoise}`],
  'kr-galbi-jjim': [`Korean galbi jjim braised short ribs ${photoNoise}`, `Korean soy braised beef ribs ${photoNoise}`],
  'kr-samgyeopsal-gui': [`Korean samgyeopsal grilled pork belly ${photoNoise}`, `Korean pork belly barbecue lettuce wraps ${photoNoise}`],
  'kr-bossam': [`Korean bossam boiled pork wraps ${photoNoise}`, `Korean sliced pork cabbage wraps ${photoNoise}`],
  'kr-dakgalbi': [`intitle:Dak-galbi Korean ${photoNoise}`, `Korean Chuncheon dakgalbi spicy chicken -feet ${photoNoise}`, `Korean dakgalbi griddle food ${photoNoise}`],
  'kr-jjimdak': [`Korean Andong jjimdak braised chicken ${photoNoise}`, `Korean soy braised chicken glass noodles ${photoNoise}`],
  'kr-gimchi-jjigae': [`Korean kimchi jjigae earthenware stew ${photoNoise}`, `Korean kimchi stew tofu pork ${photoNoise}`],
  'kr-doenjang-jjigae': [`Korean doenjang jjigae soybean paste stew ${photoNoise}`, `Korean soybean paste stew earthenware ${photoNoise}`],
  'kr-budae-jjigae': [`Korean budae jjigae army stew ${photoNoise}`, `Uijeongbu sausage kimchi stew ${photoNoise}`],
  'kr-sundubu-jjigae': [`Korean sundubu jjigae soft tofu stew ${photoNoise}`, `Korean spicy soft tofu stew egg ${photoNoise}`],
  'kr-gamjatang': [`Korean gamjatang pork bone stew ${photoNoise}`, `Korean pork spine potato soup ${photoNoise}`],
  'kr-naengmyeon': [`Korean naengmyeon cold buckwheat noodles ${photoNoise}`, `Korean mul naengmyeon chilled noodle soup ${photoNoise}`],
  'kr-bibim-guksu': [`Korean bibim guksu spicy mixed noodles ${photoNoise}`, `Korean cold spicy wheat noodles ${photoNoise}`],
  'kr-kalguksu': [`intitle:Kalguksu Korean hot soup ${photoNoise}`, `Korean kalguksu knife cut noodle soup -cold -kaljebi ${photoNoise}`, `Korean handmade noodle soup bowl ${photoNoise}`],
  'kr-jjajangmyeon': [`intitle:Jjajangmyeon noodles -museum ${photoNoise}`, `Korean jjajangmyeon black bean noodles bowl -museum ${photoNoise}`, `Korean black bean sauce noodle bowl ${photoNoise}`],
  'kr-jjamppong': [`Korean jjamppong spicy seafood noodle soup ${photoNoise}`, `Korean red seafood noodle soup ${photoNoise}`],
  'kr-tteokbokki': [`Korean tteokbokki spicy rice cakes ${photoNoise}`, `Korean street food rice cake sauce ${photoNoise}`],
  'kr-japchae': [`Korean japchae glass noodles vegetables ${photoNoise}`, `Korean sweet potato noodles plate ${photoNoise}`],
  'kr-pajeon': [`Korean pajeon scallion pancake ${photoNoise}`, `Korean haemul pajeon seafood pancake ${photoNoise}`],
} as const satisfies Record<string, readonly string[]>

const breakfastCount = koreanBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes[0] === 'breakfast').length
const lunchCount = koreanBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes[0] === 'lunch').length
const familyKeys = koreanBreakfastLunchRecipes.map((recipe) => recipe.familyKey)
const uniqueFields = [
  koreanBreakfastLunchRecipes.map((recipe) => recipe.id),
  koreanBreakfastLunchRecipes.map((recipe) => recipe.slug),
  koreanBreakfastLunchRecipes.map((recipe) => recipe.title),
  koreanBreakfastLunchRecipes.map((recipe) => recipe.nativeTitle),
  koreanBreakfastLunchRecipes.map((recipe) => recipe.romanizedTitle),
]

if (breakfastFamilies.length !== 20 || lunchFamilies.length !== 20
  || new Set(allFamilies.map((spec) => spec.key)).size !== 40
  || allFamilies.some((spec) => spec.variants.length !== 10)
  || koreanBreakfastLunchRecipes.length !== 400 || breakfastCount !== 200 || lunchCount !== 200) {
  throw new Error('Le catalogue coréen matin/midi doit contenir 40 familles de 10 variantes, réparties 200/200.')
}

if (!koreanBreakfastLunchRecipes.every((recipe, index) => recipe.id.startsWith(`kr-${String(index + 1).padStart(3, '0')}-`))
  || uniqueFields.some((values) => new Set(values).size !== 400)) {
  throw new Error('Les recettes coréennes matin/midi doivent couvrir kr-001 à kr-400 sans identifiant ni titre dupliqué.')
}

if (koreanBreakfastLunchRecipes.some((recipe) => recipe.country !== 'KR'
  || !/^kr-/.test(recipe.slug) || !/^kr-/.test(recipe.familyKey)
  || !/[\uac00-\ud7a3]/u.test(recipe.nativeTitle)
  || /[\uac00-\ud7a3]/u.test(recipe.romanizedTitle)
  || recipe.description.length <= 80 || recipe.culturalNote.length <= 80
  || recipe.ingredients.length < 6
  || recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0)
  || recipe.steps.length < 5 || recipe.steps.some((step) => step.length <= 25)
  || recipe.totalTime !== recipe.prepTime + recipe.cookTime
  || recipe.calories <= 0 || recipe.protein <= 0 || recipe.dietary.length === 0
  || recipe.storage.length <= 25 || recipe.tip.length <= 25)) {
  throw new Error('Une recette coréenne matin/midi ne respecte pas les invariants de contenu détaillé.')
}

const familyCounts = new Map<string, number>()
for (const key of familyKeys) familyCounts.set(key, (familyCounts.get(key) ?? 0) + 1)
const photoKeys = Object.keys(koreanBreakfastLunchPhotoQueries)

if (familyCounts.size !== 40 || [...familyCounts.values()].some((count) => count !== 10)
  || photoKeys.length !== 40 || photoKeys.some((key) => !familyCounts.has(key))
  || [...familyCounts.keys()].some((key) => !koreanBreakfastLunchPhotoQueries[key as keyof typeof koreanBreakfastLunchPhotoQueries]?.length)
  || Object.values(koreanBreakfastLunchPhotoQueries).some((queries) => queries.some((query) => !query.includes('-menu')))) {
  throw new Error('Les 40 familles coréennes doivent avoir dix recettes et des requêtes Wikimedia anglaises explicites.')
}
