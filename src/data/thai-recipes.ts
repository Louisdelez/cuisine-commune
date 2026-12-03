import type { Budget, Difficulty, Ingredient, MealType, Recipe, Season } from '../types'

type CoreMeal = Extract<MealType, 'breakfast' | 'lunch' | 'dinner'>
type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'

type ThaiRecipe = Recipe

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

interface ThaiVariant {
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

interface ThaiFamily {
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
  role: ThaiRecipe['role']
  variants: readonly ThaiVariant[]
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

type FamilyInput = Omit<ThaiFamily,
  | 'role'
  | 'difficulty'
  | 'budget'
  | 'season'
  | 'batchable'
  | 'leftoverFriendly'
  | 'familyScore'
  | 'emoji'
  | 'palette'
> & Partial<Pick<ThaiFamily,
  | 'role'
  | 'difficulty'
  | 'budget'
  | 'season'
  | 'batchable'
  | 'leftoverFriendly'
  | 'familyScore'
  | 'emoji'
  | 'palette'
>>

const ing = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
})

const ingredients = (...values: IngredientInput[]): Ingredient[] => values.map((value) => ing(...value))

const inferDiet = (item: string): DietLevel => {
  if (/poisson|crevette|crabe|calamar|seiche|moule|huître|coquillage|fruits de mer|saumon|thon|bar|mérou|maquereau/i.test(item)) return 'pescetarian'
  if (/porc|poulet|bœuf|boeuf|canard|agneau|chèvre|jarret|foie|saucisse|mortadelle|abats|intestin|estomac|cœur|tendon|cartilage|sang|couenne|travers|côte|viande/i.test(item)) return 'omnivore'
  if (/lait de (?:coco|soja)|crème de (?:coco|pandan|sésame|thé|tamarin|arachide)/i.test(item)) return 'vegan'
  if (/œuf|omelette|lait|crème/i.test(item)) return 'vegetarian'
  return 'vegan'
}

const inferAllergens = (item: string): string[] => {
  const values: string[] = []
  if (/tofu|soja/i.test(item)) values.push('Soja')
  if (/œuf|omelette/i.test(item)) values.push('Œuf')
  if (/poisson|saumon|thon|bar|mérou|maquereau/i.test(item)) values.push('Poisson')
  if (/crevette|crabe/i.test(item)) values.push('Crustacés')
  if (/calamar|seiche|moule|huître|coquillage/i.test(item)) values.push('Mollusques')
  if (/lait|crème/i.test(item)) values.push('Lait')
  if (/sésame/i.test(item)) values.push('Sésame')
  if (/arachide|cacahuète/i.test(item)) values.push('Arachides')
  if (/cajou|noix/i.test(item)) values.push('Fruits à coque')
  return values
}

const makeVariants = (values: readonly VariantInput[]): readonly ThaiVariant[] => values.map(([
  key, title, nativeTitle, romanizedTitle, mainIngredient, quantity = 320, unit = 'g',
]) => {
  const diet = inferDiet(mainIngredient)
  const protein = diet === 'omnivore' ? 22 : diet === 'pescetarian' ? 19 : diet === 'vegetarian' ? 10 : 6
  const calories = diet === 'omnivore' ? 190 : diet === 'pescetarian' ? 145 : diet === 'vegetarian' ? 110 : 75
  return {
    key,
    title,
    nativeTitle,
    romanizedTitle,
    mainIngredient,
    ingredients: [ing(mainIngredient, quantity, unit)],
    action: unit === 'ml'
      ? `Mesurer ${mainIngredient}, le mélanger jusqu’à texture homogène puis le réserver afin de doser précisément son ajout dans le plat.`
      : unit === 'pièces'
        ? `Préparer ${mainIngredient} avec soin, vérifier chaque pièce puis la réserver séparément afin de respecter précisément sa cuisson.`
        : `Parer ${mainIngredient}, le détailler régulièrement puis le réserver séparément afin de respecter précisément son temps de cuisson.`,
    diet,
    allergens: inferAllergens(mainIngredient),
    calories,
    protein,
  }
})

const family = (value: FamilyInput): ThaiFamily => ({
  role: 'Repas complet',
  difficulty: 'Facile',
  budget: 'Petit',
  season: 'Toute l’année',
  batchable: true,
  leftoverFriendly: true,
  familyScore: 4.7,
  emoji: '🍚',
  palette: ['#E3A43B', '#356653'],
  ...value,
})

interface CompactFamilyInput {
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
  variants: readonly ThaiVariant[]
  diet?: DietLevel
  allergens?: string[]
  role?: ThaiRecipe['role']
  prepTime?: number
  cookTime?: number
  baseCalories?: number
  baseProtein?: number
  difficulty?: Difficulty
  budget?: Budget
  batchable?: boolean
  leftoverFriendly?: boolean
  emoji?: string
  palette?: [string, string]
}

const compactFamily = (value: CompactFamilyInput): ThaiFamily => family({
  key: value.key,
  title: value.title,
  nativeTitle: value.nativeTitle,
  romanizedTitle: value.romanizedTitle,
  description: `${value.title} met en valeur une préparation thaïlandaise précise, équilibrée entre aromates frais, texture principale et assaisonnement mesuré.`,
  culturalNote: `${value.context} Les usages et le degré de piment varient selon la région, la saison et les habitudes de chaque foyer.`,
  category: value.category,
  mealType: value.mealType,
  region: value.region,
  style: value.style,
  role: value.role ?? 'Repas complet',
  baseIngredients: value.baseIngredients,
  variants: value.variants,
  miseEnPlace: 'Laver, peser et tailler tous les aromates avant d’allumer le wok ou de commencer le bouillon.',
  technique: value.technique,
  service: 'Rectifier séparément salé, acide, doux et pimenté, puis servir avec les condiments traditionnels adaptés.',
  prepTime: value.prepTime ?? 18,
  cookTime: value.cookTime ?? 22,
  baseCalories: value.baseCalories ?? 330,
  baseProtein: value.baseProtein ?? 8,
  diet: value.diet ?? 'vegan',
  allergens: value.allergens ?? [],
  difficulty: value.difficulty ?? 'Facile',
  budget: value.budget ?? 'Petit',
  batchable: value.batchable ?? true,
  leftoverFriendly: value.leftoverFriendly ?? true,
  tip: `Préparez les condiments de ${value.title} avant la cuisson : le rythme thaïlandais repose sur une mise en place complète.`,
  storage: 'Conserver au réfrigérateur dans une boîte hermétique pendant deux jours et réchauffer une seule fois jusqu’à cœur.',
  emoji: value.emoji ?? '🍚',
  palette: value.palette ?? ['#E3A43B', '#356653'],
  season: 'Toute l’année',
  familyScore: 4.7,
})

const breakfastFamilies: ThaiFamily[] = [
  family({
    key: 'jok', title: 'Jok, bouillie de riz soyeuse', nativeTitle: 'โจ๊ก', romanizedTitle: 'chok',
    description: 'Une bouillie de riz longuement détendue, souple et réconfortante, garnie au dernier moment.',
    culturalNote: 'Le jok est un petit-déjeuner familier vendu tôt le matin aussi bien dans les marchés que dans les échoppes de quartier.',
    category: 'Bouillies de riz', mealType: 'breakfast', region: 'Toute la Thaïlande', style: 'Cuisine de rue', role: 'Soupe',
    baseIngredients: ingredients(['riz jasmin brisé', 280, 'g'], ['bouillon clair', 1500, 'ml'], ['gingembre frais', 24, 'g'], ['cébettes', 3, 'pièces'], ['coriandre', 20, 'g'], ['poivre blanc', 3, 'g']),
    miseEnPlace: 'Rincer le riz puis ciseler finement gingembre, cébettes et coriandre.',
    technique: 'Cuire le riz dans le bouillon à petit frémissement jusqu’à ce que les grains se défassent naturellement.',
    service: 'Répartir la bouillie brûlante dans les bols et ajouter la garniture choisie avec les aromates frais.',
    prepTime: 12, cookTime: 42, baseCalories: 245, baseProtein: 5, diet: 'vegan', allergens: [],
    tip: 'Remuez régulièrement en fin de cuisson pour obtenir une texture lisse sans attacher le fond.',
    storage: 'Conserver deux jours au réfrigérateur et détendre avec du bouillon au réchauffage.',
    variants: makeVariants([
      ['moo-sap', 'porc haché et gingembre', 'หมูสับ', 'mu sap', 'porc haché'], ['kai', 'poulet effiloché', 'ไก่ฉีก', 'kai chik', 'poulet'],
      ['pla', 'poisson blanc', 'ปลา', 'pla', 'poisson blanc'], ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'],
      ['khai-yiao-ma', 'œuf de cent ans', 'ไข่เยี่ยวม้า', 'khai yiao ma', 'œuf de cent ans', 4, 'pièces'], ['khai-luak', 'œuf mollet', 'ไข่ลวก', 'khai luak', 'œufs', 4, 'pièces'],
      ['tap-mu', 'foie de porc', 'ตับหมู', 'tap mu', 'foie de porc'], ['si-khrong', 'travers de porc', 'ซี่โครงหมู', 'si khrong mu', 'travers de porc'],
      ['het-hom', 'shiitakés', 'เห็ดหอม', 'het hom', 'champignons shiitakés'], ['taohu', 'tofu tendre', 'เต้าหู้', 'taohu', 'tofu tendre'],
    ]),
  }),
  family({
    key: 'khao-tom', title: 'Khao tom, soupe de riz', nativeTitle: 'ข้าวต้ม', romanizedTitle: 'khao tom',
    description: 'Du riz jasmin cuit reste distinct dans un bouillon aromatique, avec une garniture légère et fraîche.',
    culturalNote: 'Plus fluide et moins homogène que le jok, le khao tom se mange au réveil mais aussi tard le soir après une longue journée.',
    category: 'Soupes de riz', mealType: 'breakfast', region: 'Toute la Thaïlande', style: 'Thaï central', role: 'Soupe',
    baseIngredients: ingredients(['riz jasmin cuit', 600, 'g'], ['bouillon clair', 1400, 'ml'], ['ail', 20, 'g'], ['racines de coriandre', 12, 'g'], ['cébettes', 3, 'pièces'], ['sauce poisson', 35, 'ml']),
    miseEnPlace: 'Piler ail, racines de coriandre et poivre, puis préparer les herbes de finition.',
    technique: 'Frémir le bouillon avec la pâte aromatique avant d’ajouter le riz sans le laisser se déliter.',
    service: 'Servir aussitôt avec cébettes, coriandre et une petite quantité d’ail frit croustillant.',
    prepTime: 14, cookTime: 22, baseCalories: 280, baseProtein: 6, diet: 'pescetarian', allergens: ['Poisson'],
    tip: 'Ajoutez le riz déjà cuit seulement à la fin afin que le bouillon reste clair.',
    storage: 'Garder riz et bouillon séparés au froid pendant deux jours au maximum.',
    variants: makeVariants([
      ['kai', 'poulet', 'ไก่', 'kai', 'poulet'], ['moo-ba', 'boulettes de porc', 'หมูบะช่อ', 'mu bacho', 'boulettes de porc'],
      ['pla-kaphong', 'bar asiatique', 'ปลากะพง', 'pla kaphong', 'poisson bar'], ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'],
      ['pla-muek', 'calamar', 'ปลาหมึก', 'pla muek', 'calamar'], ['hoi-nang-rom', 'huîtres', 'หอยนางรม', 'hoi nang rom', 'huîtres'],
      ['pet', 'canard', 'เป็ด', 'pet', 'canard'], ['si-khrong-mu', 'côtes de porc', 'ซี่โครงหมู', 'si khrong mu', 'côtes de porc'],
      ['taohu-het', 'tofu et shiitakés', 'เต้าหู้เห็ดหอม', 'taohu het hom', 'tofu et champignons'], ['phak-ruam', 'légumes croquants', 'ผักรวม', 'phak ruam', 'légumes variés'],
    ]),
  }),
  family({
    key: 'khai-kratha', title: 'Khai kratha à la poêle', nativeTitle: 'ไข่กระทะ', romanizedTitle: 'khai kratha',
    description: 'Des œufs cuits directement dans une petite poêle avec des garnitures salées et des herbes.',
    culturalNote: 'Associé notamment aux villes du nord-est, ce petit-déjeuner reflète les influences vietnamiennes et chinoises des communautés locales.',
    category: 'Œufs du matin', mealType: 'breakfast', region: 'Isan', style: 'Thaï-Vietnamien',
    baseIngredients: ingredients(['œufs', 8, 'pièces'], ['huile de riz', 20, 'ml'], ['cébettes', 3, 'pièces'], ['coriandre', 18, 'g'], ['poivre blanc', 2, 'g'], ['sauce soja claire', 25, 'ml']),
    miseEnPlace: 'Ciseler les herbes, tempérer les œufs et chauffer quatre petites poêles individuelles.',
    technique: 'Saisir la garniture puis casser les œufs autour et cuire doucement jusqu’à ce que les blancs prennent.',
    service: 'Présenter dans la poêle avec poivre blanc, cébettes et sauce soja servie à part.',
    prepTime: 12, cookTime: 10, baseCalories: 225, baseProtein: 13, diet: 'vegetarian', allergens: ['Œuf', 'Soja'], batchable: false,
    tip: 'Couvrez brièvement la poêle pour figer le blanc tout en gardant le jaune coulant.',
    storage: 'Ce plat se mange immédiatement et ne doit pas être conservé après cuisson.',
    variants: makeVariants([
      ['kun-chiang', 'saucisse chinoise', 'กุนเชียง', 'kun chiang', 'saucisse chinoise'], ['moo-yor', 'mortadelle thaïe moo yor', 'หมูยอ', 'mu yo', 'mortadelle de porc moo yor'],
      ['moo-sap', 'porc haché', 'หมูสับ', 'mu sap', 'porc haché'], ['kai-sap', 'poulet haché', 'ไก่สับ', 'kai sap', 'poulet haché'],
      ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'], ['pu', 'chair de crabe', 'ปู', 'pu', 'chair de crabe'],
      ['het', 'champignons', 'เห็ด', 'het', 'champignons variés'], ['khao-phot', 'maïs doux', 'ข้าวโพด', 'khao phot', 'maïs doux'],
      ['phak-khom', 'épinards', 'ผักโขม', 'phak khom', 'légumes épinards'], ['taohu', 'tofu fumé', 'เต้าหู้รมควัน', 'taohu rom khwan', 'tofu fumé'],
    ]),
  }),
  family({
    key: 'moo-ping', title: 'Moo ping et riz gluant', nativeTitle: 'หมูปิ้งข้าวเหนียว', romanizedTitle: 'mu ping khao niao',
    description: 'Des brochettes de porc marinées, grillées et légèrement caramélisées accompagnent du riz gluant chaud.',
    culturalNote: 'Le duo moo ping et khao niao est un petit-déjeuner de rue pratique, préparé dès l’aube sur de petits braseros au charbon.',
    category: 'Brochettes et riz gluant', mealType: 'breakfast', region: 'Toute la Thaïlande', style: 'Cuisine de rue',
    baseIngredients: ingredients(['échine de porc', 720, 'g'], ['riz gluant', 420, 'g'], ['sauce poisson', 35, 'ml'], ['sucre de palme', 40, 'g'], ['racines de coriandre', 18, 'g'], ['poivre blanc', 3, 'g']),
    miseEnPlace: 'Trancher finement le porc contre les fibres et faire tremper le riz gluant plusieurs heures.',
    technique: 'Mariner le porc puis l’enfiler serré sur des piques et le griller en le retournant souvent.',
    service: 'Servir les brochettes brillantes avec des portions de riz gluant cuit à la vapeur.',
    prepTime: 24, cookTime: 24, baseCalories: 520, baseProtein: 30, diet: 'omnivore', allergens: ['Poisson'],
    tip: 'Une tranche fine avec un peu de gras reste tendre malgré la chaleur vive du gril.',
    storage: 'Conserver les brochettes marinées un jour au froid et les cuire au dernier moment.',
    variants: makeVariants([
      ['kati', 'marinade au lait de coco', 'กะทิ', 'kathi', 'lait de coco', 100, 'ml'], ['nam-phueng', 'marinade au miel', 'น้ำผึ้ง', 'nam phueng', 'miel', 45, 'g'],
      ['sam-kloe', 'ail et coriandre sam kloe', 'สามเกลอ', 'sam kloe', 'ail et coriandre', 55, 'g'], ['makham', 'tamarin acidulé', 'มะขาม', 'makham', 'tamarin', 55, 'g'],
      ['phrik-thai-dam', 'poivre noir', 'พริกไทยดำ', 'phrik thai dam', 'poivre noir', 12, 'g'], ['nga', 'sésame grillé', 'งา', 'nga', 'sésame', 35, 'g'],
      ['phrik-haeng', 'piment séché', 'พริกแห้ง', 'phrik haeng', 'piment séché', 18, 'g'], ['takhrai', 'citronnelle', 'ตะไคร้', 'takhrai', 'citronnelle', 45, 'g'],
      ['krathiam', 'ail rôti', 'กระเทียม', 'krathiam', 'ail rôti', 55, 'g'], ['nam-tok', 'épices façon nam tok', 'น้ำตก', 'nam tok', 'herbes grillées', 45, 'g'],
    ]),
  }),
  family({
    key: 'patongo', title: 'Patongo croustillants', nativeTitle: 'ปาท่องโก๋', romanizedTitle: 'pathongko',
    description: 'De petits beignets levés, légers et croustillants, servis avec une boisson ou une crème à tremper.',
    culturalNote: 'Adapté du youtiao chinois, le patongo est devenu un classique matinal thaï, souvent acheté par paire avec du café ou du lait de soja.',
    category: 'Beignets du matin', mealType: 'breakfast', region: 'Toute la Thaïlande', style: 'Thaï-Chinois',
    baseIngredients: ingredients(['farine de blé', 500, 'g'], ['eau', 310, 'ml'], ['levure boulangère', 7, 'g'], ['levure chimique', 5, 'g'], ['sel', 6, 'g'], ['huile de friture', 900, 'ml']),
    miseEnPlace: 'Pétrir brièvement la pâte, la couvrir et la laisser fermenter jusqu’à ce qu’elle soit souple.',
    technique: 'Découper des bandes jumelles, les souder au centre puis les frire à température stable.',
    service: 'Égoutter soigneusement et servir chaud avec l’accompagnement choisi dans un petit bol.',
    prepTime: 22, cookTime: 18, baseCalories: 265, baseProtein: 6, diet: 'vegan', allergens: ['Gluten'], difficulty: 'Intermédiaire', batchable: false,
    tip: 'Étirez chaque paire juste avant la friture pour obtenir un centre creux et léger.',
    storage: 'Consommer le jour même ou réchauffer quelques minutes au four sans couvrir.',
    variants: makeVariants([
      ['nom-khon-wan', 'lait concentré sucré', 'นมข้นหวาน', 'nom khon wan', 'lait concentré sucré', 180, 'ml'], ['sangkhaya-baitoey', 'crème pandan', 'สังขยาใบเตย', 'sangkhaya bai toei', 'crème de pandan', 240, 'g'],
      ['nam-taohu', 'lait de soja chaud', 'น้ำเต้าหู้', 'nam taohu', 'lait de soja', 800, 'ml'], ['nam-taohu-khing', 'lait de soja au gingembre', 'น้ำเต้าหู้ขิง', 'nam taohu khing', 'soja au gingembre', 800, 'ml'],
      ['kafae-boran', 'café thaï traditionnel', 'กาแฟโบราณ', 'kafae boran', 'café thaï', 800, 'ml'], ['cha-thai', 'thé thaï', 'ชาไทย', 'cha thai', 'thé thaï au lait', 800, 'ml'],
      ['kati', 'crème de coco', 'กะทิ', 'kathi', 'crème de coco', 240, 'ml'], ['nga-dam', 'crème de sésame noir', 'งาดำ', 'nga dam', 'sésame noir', 90, 'g'],
      ['namtan-maprao', 'sirop de sucre de coco', 'น้ำตาลมะพร้าว', 'namtan maprao', 'sucre de coco', 120, 'g'], ['sangkhaya-cha', 'crème au thé thaï', 'สังขยาชาไทย', 'sangkhaya cha thai', 'crème de thé thaï', 240, 'g'],
    ]),
  }),
  family({
    key: 'khao-khai-jiao', title: 'Riz à l’omelette thaïe', nativeTitle: 'ข้าวไข่เจียว', romanizedTitle: 'khao khai chiao',
    description: 'Une omelette gonflée aux bords croustillants recouvre du riz jasmin et une garniture savoureuse.',
    culturalNote: 'Le khao khai jiao est un repas extrêmement courant et économique, proposé dès le matin dans les cantines et préparé rapidement à la maison.',
    category: 'Œufs et riz', mealType: 'breakfast', region: 'Toute la Thaïlande', style: 'Cuisine familiale',
    baseIngredients: ingredients(['œufs', 8, 'pièces'], ['riz jasmin cuit', 800, 'g'], ['sauce poisson', 25, 'ml'], ['huile de riz', 180, 'ml'], ['poivre blanc', 2, 'g'], ['sauce sriracha', 80, 'ml']),
    miseEnPlace: 'Battre vivement les œufs avec la sauce poisson et préparer la garniture en petits morceaux.',
    technique: 'Verser l’appareil de haut dans une huile très chaude pour former des bords dentelés et aérés.',
    service: 'Égoutter brièvement l’omelette, la poser sur le riz et accompagner de sauce pimentée.',
    prepTime: 10, cookTime: 12, baseCalories: 445, baseProtein: 16, diet: 'pescetarian', allergens: ['Œuf', 'Poisson'], batchable: false,
    tip: 'Un petit filet de jus de citron dans les œufs favorise une omelette légère et gonflée.',
    storage: 'Réfrigérer au plus un jour et réchauffer à découvert pour préserver les bords.',
    variants: makeVariants([
      ['moo-sap', 'porc haché', 'หมูสับ', 'mu sap', 'porc haché'], ['pu', 'crabe', 'ปู', 'pu', 'chair de crabe'],
      ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'], ['hoi-nang-rom', 'huîtres', 'หอยนางรม', 'hoi nang rom', 'huîtres'],
      ['cha-om', 'pousses de cha-om', 'ชะอม', 'cha om', 'légumes cha-om'], ['horapha', 'basilic thaï', 'โหระพา', 'horapha', 'herbes de basilic thaï'],
      ['hom-yai', 'oignon', 'หอมใหญ่', 'hom yai', 'légumes oignons'], ['chai-po', 'radis salé', 'ไชโป๊', 'chai po', 'légumes radis salé'],
      ['het', 'champignons', 'เห็ด', 'het', 'champignons'], ['taohu', 'tofu émietté', 'เต้าหู้', 'taohu', 'tofu émietté'],
    ]),
  }),
  family({
    key: 'khao-man-gai', title: 'Khao man gai parfumé', nativeTitle: 'ข้าวมันไก่', romanizedTitle: 'khao man kai',
    description: 'Du poulet tendre accompagne un riz cuit dans un bouillon parfumé, avec sauce fermentée et concombre.',
    culturalNote: 'Parent thaï du riz au poulet de Hainan, le khao man gai possède une sauce au soja fermenté, gingembre et piment qui lui est propre.',
    category: 'Riz au poulet', mealType: 'breakfast', region: 'Thaïlande centrale', style: 'Thaï-Chinois',
    baseIngredients: ingredients(['riz jasmin', 420, 'g'], ['bouillon de poulet', 900, 'ml'], ['ail', 25, 'g'], ['gingembre', 35, 'g'], ['concombre', 280, 'g'], ['soja fermenté tao jiao', 65, 'g']),
    miseEnPlace: 'Rincer le riz, piler ail et gingembre puis préparer concombre et sauce fermentée.',
    technique: 'Pocher doucement le poulet et utiliser une partie du bouillon gras pour cuire le riz.',
    service: 'Trancher la garniture, la poser sur le riz et servir sauce relevée et bouillon clair à côté.',
    prepTime: 20, cookTime: 38, baseCalories: 410, baseProtein: 10, diet: 'omnivore', allergens: ['Soja'],
    tip: 'Laissez reposer le poulet poché avant de le trancher pour conserver tous ses jus.',
    storage: 'Conserver poulet, riz et sauce séparément deux jours au réfrigérateur.',
    variants: makeVariants([
      ['tom', 'poulet poché classique', 'ไก่ต้ม', 'kai tom', 'poulet poché'], ['yang', 'poulet rôti', 'ไก่ย่าง', 'kai yang', 'poulet rôti'],
      ['thot', 'poulet frit', 'ไก่ทอด', 'kai thot', 'poulet frit'], ['phasoem', 'duo poché et frit', 'ไก่ผสม', 'kai phasom', 'poulet poché et frit'],
      ['nong', 'cuisse fondante', 'น่องไก่', 'nong kai', 'cuisses de poulet'], ['ok', 'blanc de poulet', 'อกไก่', 'ok kai', 'blanc de poulet'],
      ['ban', 'poulet fermier', 'ไก่บ้าน', 'kai ban', 'poulet fermier'], ['khing', 'gingembre frais', 'ขิงสด', 'khing sot', 'gingembre frais'],
      ['si-io-dam', 'sauce soja noire', 'ซีอิ๊วดำ', 'si io dam', 'soja noir', 55, 'ml'], ['phrik', 'piment frais', 'พริกสด', 'phrik sot', 'piment frais', 35, 'g'],
    ]),
  }),
  family({
    key: 'khanom-chin-nam-ya', title: 'Khanom chin en sauce', nativeTitle: 'ขนมจีนน้ำยา', romanizedTitle: 'khanom chin nam ya',
    description: 'Des nouilles de riz fermentées reçoivent une sauce parfumée et un généreux assortiment de crudités.',
    culturalNote: 'Les khanom chin se mangent volontiers le matin dans plusieurs régions; leurs sauces et garnitures racontent les terroirs thaïlandais.',
    category: 'Nouilles de riz', mealType: 'breakfast', region: 'Toute la Thaïlande', style: 'Régional',
    baseIngredients: ingredients(['nouilles khanom chin', 800, 'g'], ['lait de coco', 650, 'ml'], ['citronnelle', 35, 'g'], ['galanga', 25, 'g'], ['feuilles de combava', 8, 'pièces'], ['crudités thaïes', 500, 'g']),
    miseEnPlace: 'Préparer les nouilles en nids et disposer séparément les nombreuses herbes et crudités.',
    technique: 'Piler les aromates, cuire la pâte obtenue puis détendre progressivement avec le liquide choisi.',
    service: 'Napper les nouilles de sauce chaude et laisser chacun compléter avec légumes et herbes.',
    prepTime: 24, cookTime: 34, baseCalories: 380, baseProtein: 7, diet: 'vegan', allergens: [],
    tip: 'Servez les crudités très froides pour contraster avec la sauce chaude et épicée.',
    storage: 'Garder sauce et nouilles séparées deux jours au froid, les crudités un jour.',
    variants: makeVariants([
      ['nam-ya-pla', 'nam ya au poisson', 'น้ำยาปลา', 'nam ya pla', 'poisson blanc'], ['nam-ya-tai', 'curry du Sud', 'น้ำยาปักษ์ใต้', 'nam ya pak tai', 'poisson au curcuma'],
      ['nam-ngiao', 'nam ngiao du Nord', 'น้ำเงี้ยว', 'nam ngiao', 'porc et tomates'], ['kaeng-khiao-wan', 'curry vert au poulet', 'แกงเขียวหวานไก่', 'kaeng khiao wan kai', 'poulet'],
      ['nam-ya-pu', 'curry au crabe', 'น้ำยาปู', 'nam ya pu', 'chair de crabe'], ['nam-phrik', 'sauce douce aux arachides', 'น้ำพริก', 'nam phrik', 'crème d’arachide'],
      ['sao-nam', 'sao nam à l’ananas', 'ซาวน้ำ', 'sao nam', 'ananas'], ['pa', 'curry forestier au poisson', 'น้ำยาป่า', 'nam ya pa', 'poisson aux herbes'],
      ['het', 'curry aux champignons', 'น้ำยาเห็ด', 'nam ya het', 'champignons'], ['taohu', 'curry au tofu', 'น้ำยาเต้าหู้', 'nam ya taohu', 'tofu ferme'],
    ]),
  }),
  family({
    key: 'khao-rad-kaeng', title: 'Assiette khao rad kaeng', nativeTitle: 'ข้าวราดแกง', romanizedTitle: 'khao rat kaeng',
    description: 'Une portion de riz jasmin reçoit un curry ou une poêlée déjà préparée, comme dans les cantines matinales.',
    culturalNote: 'Les boutiques de khao rad kaeng exposent plusieurs plats cuisinés dès l’aube; chacun compose rapidement son assiette sur du riz.',
    category: 'Riz et currys', mealType: 'breakfast', region: 'Toute la Thaïlande', style: 'Cuisine de cantine',
    baseIngredients: ingredients(['riz jasmin cuit', 850, 'g'], ['concombre', 240, 'g'], ['bouillon clair', 600, 'ml'], ['ail frit', 30, 'g'], ['coriandre', 18, 'g'], ['sauce poisson', 25, 'ml']),
    miseEnPlace: 'Cuire le riz à l’avance et préparer concombre, herbes ainsi qu’un bouillon léger.',
    technique: 'Réchauffer doucement la garniture choisie sans la réduire afin de conserver assez de sauce.',
    service: 'Déposer la garniture à côté du riz plutôt que dessus et servir le bouillon séparément.',
    prepTime: 14, cookTime: 28, baseCalories: 330, baseProtein: 6, diet: 'pescetarian', allergens: ['Poisson'],
    tip: 'Deux textures contrastées suffisent pour composer une assiette équilibrée et lisible.',
    storage: 'Conserver chaque préparation séparément deux jours au froid et réchauffer à cœur.',
    variants: makeVariants([
      ['khiao-wan-kai', 'curry vert au poulet', 'แกงเขียวหวานไก่', 'kaeng khiao wan kai', 'poulet au curry vert'], ['massaman-nuea', 'massaman au bœuf', 'มัสมั่นเนื้อ', 'matsaman nuea', 'bœuf massaman'],
      ['phanaeng-mu', 'phanaeng au porc', 'พะแนงหมู', 'phanaeng mu', 'porc phanaeng'], ['kai-palo', 'œufs au cinq-épices', 'ไข่พะโล้', 'khai phalo', 'œufs au cinq-épices', 8, 'pièces'],
      ['pad-phak', 'légumes sautés', 'ผัดผัก', 'phat phak', 'légumes sautés'], ['pla-thot', 'poisson frit', 'ปลาทอด', 'pla thot', 'poisson frit'],
      ['moo-wan', 'porc doux', 'หมูหวาน', 'mu wan', 'porc caramélisé'], ['khua-kling', 'khua kling du Sud', 'คั่วกลิ้ง', 'khua kling', 'porc aux épices du Sud'],
      ['taohu-phalo', 'tofu aux cinq-épices', 'เต้าหู้พะโล้', 'taohu phalo', 'tofu aux cinq-épices'], ['het-kaeng', 'curry de champignons', 'แกงเห็ด', 'kaeng het', 'champignons au curry'],
    ]),
  }),
  family({
    key: 'kuai-tiao-ruea', title: 'Nouilles bateau parfumées', nativeTitle: 'ก๋วยเตี๋ยวเรือ', romanizedTitle: 'kuai tiao ruea',
    description: 'Un petit bol de nouilles concentre un bouillon sombre, aromatique et relevé avec herbes fraîches.',
    culturalNote: 'Les nouilles bateau étaient historiquement servies depuis les embarcations des canaux; les petits bols limitaient les éclaboussures.',
    category: 'Soupes de nouilles', mealType: 'breakfast', region: 'Thaïlande centrale', style: 'Cuisine de rue', role: 'Soupe',
    baseIngredients: ingredients(['nouilles de riz', 600, 'g'], ['bouillon corsé', 1500, 'ml'], ['anis étoilé', 3, 'pièces'], ['cannelle', 1, 'bâton'], ['basilic sacré', 40, 'g'], ['pousses de soja', 260, 'g']),
    miseEnPlace: 'Tremper les nouilles, blanchir les pousses et préparer les herbes en portions individuelles.',
    technique: 'Infuser les épices dans le bouillon puis cuire séparément nouilles et garniture pour garder leur texture.',
    service: 'Assembler de petits bols et compléter avec basilic, piment grillé, vinaigre et sucre à table.',
    prepTime: 24, cookTime: 38, baseCalories: 315, baseProtein: 8, diet: 'vegan', allergens: [],
    tip: 'Un bol modeste garde le bouillon très chaud et permet de varier les assaisonnements.',
    storage: 'Réfrigérer le bouillon trois jours et conserver nouilles et herbes séparément.',
    variants: makeVariants([
      ['nuea-sot', 'bœuf tendre', 'เนื้อสด', 'nuea sot', 'bœuf'], ['moo', 'porc mariné', 'หมูหมัก', 'mu mak', 'porc mariné'],
      ['luk-chin-nuea', 'boulettes de bœuf', 'ลูกชิ้นเนื้อ', 'luk chin nuea', 'boulettes de bœuf'], ['luk-chin-mu', 'boulettes de porc', 'ลูกชิ้นหมู', 'luk chin mu', 'boulettes de porc'],
      ['tap', 'foie finement tranché', 'ตับ', 'tap', 'foie de porc'], ['en-kaeo', 'tendon fondant', 'เอ็นแก้ว', 'en kaeo', 'tendon de bœuf'],
      ['nuea-pueay', 'poitrine de bœuf braisée', 'เนื้อเปื่อย', 'nuea pueay', 'poitrine de bœuf'], ['pet', 'canard braisé', 'เป็ด', 'pet', 'canard braisé'],
      ['taohu', 'tofu frit', 'เต้าหู้ทอด', 'taohu thot', 'tofu frit'], ['het', 'champignons bruns', 'เห็ด', 'het', 'champignons bruns'],
    ]),
  }),
  family({
    key: 'tom-lueat-mu', title: 'Tom lueat mu matinal', nativeTitle: 'ต้มเลือดหมู', romanizedTitle: 'tom lueat mu',
    description: 'Un bouillon poivré rassemble porc, légumes verts et garnitures traditionnelles dans un bol nourrissant.',
    culturalNote: 'Cette soupe d’origine sino-thaïe est particulièrement appréciée le matin, quand son bouillon clair et poivré réchauffe sans être lourd.',
    category: 'Soupes sino-thaïes', mealType: 'breakfast', region: 'Thaïlande centrale', style: 'Thaï-Chinois', role: 'Soupe',
    baseIngredients: ingredients(['bouillon de porc', 1600, 'ml'], ['feuilles de laitue', 240, 'g'], ['céleri chinois', 45, 'g'], ['ail frit', 30, 'g'], ['poivre blanc', 4, 'g'], ['sauce soja claire', 30, 'ml']),
    miseEnPlace: 'Laver les verdures, ciseler le céleri chinois et maintenir le bouillon juste frémissant.',
    technique: 'Pocher chaque garniture séparément dans le bouillon pour obtenir une cuisson nette et sûre.',
    service: 'Assembler avec laitue, céleri, ail frit et poivre blanc fraîchement moulu.',
    prepTime: 20, cookTime: 35, baseCalories: 180, baseProtein: 8, diet: 'omnivore', allergens: ['Soja'],
    tip: 'Un frémissement régulier donne un bouillon clair tandis qu’une forte ébullition le trouble.',
    storage: 'Conserver le bouillon et les garnitures séparément un jour au réfrigérateur.',
    variants: makeVariants([
      ['lueat', 'sang de porc coagulé traditionnel', 'เลือดหมู', 'lueat mu', 'sang de porc coagulé'], ['moo-noom', 'porc tendre', 'หมูนุ่ม', 'mu num', 'porc tendre'],
      ['tap', 'foie de porc', 'ตับหมู', 'tap mu', 'foie de porc'], ['sai-on', 'intestin de porc', 'ไส้อ่อน', 'sai on', 'intestin de porc'],
      ['krapho', 'estomac de porc', 'กระเพาะหมู', 'krapho mu', 'estomac de porc'], ['hua-chai', 'cœur de porc', 'หัวใจหมู', 'hua chai mu', 'cœur de porc'],
      ['luk-chin', 'boulettes de porc', 'ลูกชิ้นหมู', 'luk chin mu', 'boulettes de porc'], ['kraduk-on', 'cartilage tendre', 'กระดูกอ่อน', 'kraduk on', 'cartilage de porc'],
      ['moo-sap', 'porc haché assaisonné', 'หมูสับ', 'mu sap', 'porc haché'], ['taohu', 'tofu et champignons', 'เต้าหู้เห็ด', 'taohu het', 'tofu et champignons'],
    ]),
  }),
  family({
    key: 'khao-mok', title: 'Khao mok au curcuma', nativeTitle: 'ข้าวหมก', romanizedTitle: 'khao mok',
    description: 'Un riz épicé cuit par absorption avec une garniture parfumée, servi avec sauce verte acidulée.',
    culturalNote: 'Le khao mok témoigne des cuisines musulmanes de Thaïlande et de leurs liens anciens avec les traditions de riz épicé d’Asie du Sud.',
    category: 'Riz épicés', mealType: 'breakfast', region: 'Sud de la Thaïlande', style: 'Thaï musulman',
    baseIngredients: ingredients(['riz jasmin', 440, 'g'], ['curcuma', 8, 'g'], ['coriandre moulue', 6, 'g'], ['cardamome', 5, 'g'], ['oignons', 240, 'g'], ['bouillon', 760, 'ml']),
    miseEnPlace: 'Rincer le riz, émincer les oignons et torréfier brièvement les épices entières.',
    technique: 'Colorer la garniture avec les épices puis cuire le riz couvert par absorption sans le remuer.',
    service: 'Aérer le riz, ajouter oignons frits, concombre et sauce verte aux herbes.',
    prepTime: 22, cookTime: 38, baseCalories: 395, baseProtein: 7, diet: 'vegan', allergens: [],
    tip: 'Laissez le riz reposer dix minutes couvert après cuisson pour séparer parfaitement les grains.',
    storage: 'Réfrigérer deux jours et réchauffer couvert avec une cuillère d’eau.',
    variants: makeVariants([
      ['kai-nong', 'cuisse de poulet', 'น่องไก่', 'nong kai', 'cuisses de poulet'], ['kai-yang', 'poulet grillé', 'ไก่ย่าง', 'kai yang', 'poulet grillé'],
      ['nuea', 'bœuf braisé', 'เนื้อ', 'nuea', 'bœuf braisé'], ['phae', 'chèvre', 'แพะ', 'phae', 'viande de chèvre'],
      ['kae', 'agneau', 'แกะ', 'kae', 'agneau'], ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'],
      ['pla', 'poisson ferme', 'ปลา', 'pla', 'poisson ferme'], ['taohu', 'tofu mariné', 'เต้าหู้', 'taohu', 'tofu mariné'],
      ['khanun', 'jacquier jeune', 'ขนุน', 'khanun', 'jacquier jeune'], ['het', 'champignons royaux', 'เห็ด', 'het', 'champignons royaux'],
    ]),
  }),
  family({
    key: 'khao-kha-mu', title: 'Khao kha mu braisé', nativeTitle: 'ข้าวขาหมู', romanizedTitle: 'khao kha mu',
    description: 'Du jarret de porc longuement braisé aux épices est tranché sur du riz avec légumes saumurés.',
    culturalNote: 'Ce plat sino-thaï est vendu dès le matin dans des marmites profondes; la sauce sombre doit être parfumée plutôt que simplement sucrée.',
    category: 'Porc braisé et riz', mealType: 'breakfast', region: 'Toute la Thaïlande', style: 'Thaï-Chinois',
    baseIngredients: ingredients(['jarret de porc', 900, 'g'], ['riz jasmin cuit', 800, 'g'], ['sauce soja noire', 45, 'ml'], ['anis étoilé', 4, 'pièces'], ['cannelle', 1, 'bâton'], ['légumes moutardes marinés', 260, 'g']),
    miseEnPlace: 'Blanchir le jarret, rincer les légumes marinés et torréfier les épices à sec.',
    technique: 'Braiser très doucement jusqu’à ce que la viande soit tendre et que la sauce nappe la cuillère.',
    service: 'Trancher sur le riz et ajouter légumes marinés, œuf, coriandre et sauce pimentée.',
    prepTime: 24, cookTime: 105, baseCalories: 560, baseProtein: 32, diet: 'omnivore', allergens: ['Soja'], difficulty: 'Intermédiaire', budget: 'Moyen',
    tip: 'Refroidir puis dégraisser la sauce permet un goût plus net sans perdre son onctuosité.',
    storage: 'Conserver trois jours au réfrigérateur dans sa sauce ou congeler un mois.',
    variants: makeVariants([
      ['nang', 'jarret avec couenne', 'ขาหมูหนัง', 'kha mu nang', 'couenne de porc'], ['nuea-luan', 'jarret sans couenne', 'ขาหมูเนื้อล้วน', 'kha mu nuea luan', 'porc maigre'],
      ['khaki', 'pied de porc fondant', 'คากิ', 'khaki', 'pied de porc'], ['sai', 'abats braisés', 'เครื่องใน', 'khrueang nai', 'abats de porc'],
      ['khai-phalo', 'œufs au soja', 'ไข่พะโล้', 'khai phalo', 'œufs au soja', 8, 'pièces'], ['phak-kat-dong', 'moutarde marinée', 'ผักกาดดอง', 'phak kat dong', 'légumes moutarde marinée'],
      ['khana', 'brocoli chinois', 'คะน้า', 'khana', 'légumes brocoli chinois'], ['het-hom', 'shiitakés braisés', 'เห็ดหอม', 'het hom', 'champignons shiitakés'],
      ['taohu-phalo', 'tofu aux épices', 'เต้าหู้พะโล้', 'taohu phalo', 'tofu aux épices'], ['phrik-som', 'vinaigre pimenté', 'พริกน้ำส้ม', 'phrik nam som', 'piment au vinaigre', 80, 'ml'],
    ]),
  }),
  family({
    key: 'kuai-chap', title: 'Kuai chap au bouillon poivré', nativeTitle: 'กวยจั๊บ', romanizedTitle: 'kuai chap',
    description: 'Des rouleaux de pâte de riz glissent dans un bouillon très poivré avec garnitures sino-thaïes.',
    culturalNote: 'Le kuai chap est lié aux communautés chinoises de Thaïlande; ses pâtes roulées et son poivre franc le distinguent des autres soupes.',
    category: 'Soupes de nouilles', mealType: 'breakfast', region: 'Bangkok et centre', style: 'Thaï-Chinois', role: 'Soupe',
    baseIngredients: ingredients(['rouleaux de nouilles de riz', 600, 'g'], ['bouillon de porc', 1500, 'ml'], ['poivre blanc', 6, 'g'], ['ail', 25, 'g'], ['coriandre', 20, 'g'], ['sauce soja claire', 35, 'ml']),
    miseEnPlace: 'Séparer les rouleaux de nouilles et préparer ail frit, coriandre et poivre fraîchement moulu.',
    technique: 'Cuire les nouilles à part puis les réunir au bouillon seulement au moment de dresser.',
    service: 'Servir très chaud avec la garniture, de l’ail frit et une généreuse pincée de poivre.',
    prepTime: 20, cookTime: 42, baseCalories: 305, baseProtein: 9, diet: 'omnivore', allergens: ['Soja'],
    tip: 'Rincez les nouilles après cuisson pour éviter qu’elles n’épaississent excessivement le bouillon.',
    storage: 'Garder bouillon et nouilles séparés deux jours au réfrigérateur.',
    variants: makeVariants([
      ['moo-krop', 'porc croustillant', 'หมูกรอบ', 'mu krop', 'porc croustillant'], ['moo-daeng', 'porc rouge rôti', 'หมูแดง', 'mu daeng', 'porc rouge rôti'],
      ['sai-on', 'intestin tendre', 'ไส้อ่อน', 'sai on', 'intestin de porc'], ['tap', 'foie de porc', 'ตับหมู', 'tap mu', 'foie de porc'],
      ['lueat', 'sang de porc coagulé', 'เลือดหมู', 'lueat mu', 'sang de porc coagulé'], ['khai-phalo', 'œuf au cinq-épices', 'ไข่พะโล้', 'khai phalo', 'œufs au cinq-épices', 4, 'pièces'],
      ['pet', 'canard rôti', 'เป็ดย่าง', 'pet yang', 'canard rôti'], ['luk-chin', 'boulettes de porc', 'ลูกชิ้นหมู', 'luk chin mu', 'boulettes de porc'],
      ['taohu', 'tofu frit', 'เต้าหู้ทอด', 'taohu thot', 'tofu frit'], ['het-hom', 'shiitakés', 'เห็ดหอม', 'het hom', 'champignons shiitakés'],
    ]),
  }),
  family({
    key: 'rat-na', title: 'Rat na en sauce veloutée', nativeTitle: 'ราดหน้า', romanizedTitle: 'rat na',
    description: 'Des nouilles saisies sont nappées d’une sauce de bouillon épaissie, garnie de brocoli chinois.',
    culturalNote: 'Plat sino-thaï très populaire, le rat na joue sur le contraste entre nouilles marquées par le wok et sauce douce liée à la fécule.',
    category: 'Nouilles en sauce', mealType: 'breakfast', region: 'Toute la Thaïlande', style: 'Thaï-Chinois',
    baseIngredients: ingredients(['nouilles de riz larges', 700, 'g'], ['brocoli chinois', 420, 'g'], ['bouillon', 850, 'ml'], ['sauce soja fermentée', 35, 'ml'], ['fécule de tapioca', 28, 'g'], ['huile de riz', 25, 'ml']),
    miseEnPlace: 'Séparer les nouilles, couper le brocoli et délayer soigneusement la fécule dans du bouillon froid.',
    technique: 'Saisir les nouilles au wok, cuire la garniture puis lier le bouillon jusqu’à texture brillante.',
    service: 'Napper les nouilles juste avant de servir avec vinaigre pimenté et poivre blanc.',
    prepTime: 18, cookTime: 16, baseCalories: 390, baseProtein: 9, diet: 'vegan', allergens: ['Soja'],
    tip: 'Versez la fécule délayée en filet tout en remuant pour obtenir une sauce sans grumeaux.',
    storage: 'Conserver sauce et nouilles séparément deux jours et réchauffer au wok.',
    variants: makeVariants([
      ['moo-mak', 'porc mariné', 'หมูหมัก', 'mu mak', 'porc mariné'], ['kai', 'poulet', 'ไก่', 'kai', 'poulet'],
      ['nuea', 'bœuf', 'เนื้อ', 'nuea', 'bœuf'], ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'],
      ['pla-muek', 'calamar', 'ปลาหมึก', 'pla muek', 'calamar'], ['thale', 'fruits de mer', 'ทะเล', 'thale', 'fruits de mer'],
      ['sen-mi', 'vermicelles de riz', 'เส้นหมี่', 'sen mi', 'vermicelles de riz'], ['mi-krop', 'nouilles croustillantes', 'หมี่กรอบ', 'mi krop', 'nouilles croustillantes'],
      ['taohu', 'tofu', 'เต้าหู้', 'taohu', 'tofu ferme'], ['het-ruam', 'mélange de champignons', 'เห็ดรวม', 'het ruam', 'champignons variés'],
    ]),
  }),
  family({
    key: 'khao-pad-chao', title: 'Riz sauté du matin', nativeTitle: 'ข้าวผัดยามเช้า', romanizedTitle: 'khao phat yam chao',
    description: 'Du riz jasmin froid est sauté rapidement avec œuf, aromates et une garniture en petits morceaux.',
    culturalNote: 'Le riz sauté est une manière domestique courante d’utiliser le riz de la veille; concombre et citron vert apportent la fraîcheur attendue.',
    category: 'Riz sauté', mealType: 'breakfast', region: 'Toute la Thaïlande', style: 'Cuisine familiale',
    baseIngredients: ingredients(['riz jasmin froid', 800, 'g'], ['œufs', 4, 'pièces'], ['ail', 25, 'g'], ['oignons', 180, 'g'], ['sauce poisson', 30, 'ml'], ['concombre', 240, 'g']),
    miseEnPlace: 'Égrener le riz froid, battre les œufs et couper aromates et garniture en morceaux réguliers.',
    technique: 'Sauter à feu vif en petites quantités pour sécher le riz sans cuire les ingrédients à la vapeur.',
    service: 'Servir avec concombre, quartiers de citron vert et nam pla phrik à part.',
    prepTime: 15, cookTime: 12, baseCalories: 405, baseProtein: 12, diet: 'pescetarian', allergens: ['Œuf', 'Poisson'],
    tip: 'Le riz refroidi et légèrement sec se sépare mieux et absorbe les parfums du wok.',
    storage: 'Refroidir rapidement, conserver un jour au froid et réchauffer une seule fois.',
    variants: makeVariants([
      ['kai', 'poulet', 'ไก่', 'kai', 'poulet'], ['moo', 'porc', 'หมู', 'mu', 'porc'],
      ['nuea', 'bœuf', 'เนื้อ', 'nuea', 'bœuf'], ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'],
      ['pu', 'crabe', 'ปู', 'pu', 'chair de crabe'], ['pla-khem', 'poisson salé', 'ปลาเค็ม', 'pla khem', 'poisson salé'],
      ['kun-chiang', 'saucisse chinoise', 'กุนเชียง', 'kun chiang', 'saucisse chinoise'], ['sapparot', 'ananas', 'สับปะรด', 'sapparot', 'ananas'],
      ['taohu', 'tofu', 'เต้าหู้', 'taohu', 'tofu ferme'], ['phak-ruam', 'légumes', 'ผักรวม', 'phak ruam', 'légumes variés'],
    ]),
  }),
  family({
    key: 'sai-ua-set', title: 'Sai ua et riz gluant', nativeTitle: 'ไส้อั่วข้าวเหนียว', romanizedTitle: 'sai ua khao niao',
    description: 'Une saucisse du Nord riche en herbes accompagne riz gluant, crudités et couennes croustillantes.',
    culturalNote: 'Le sai ua de tradition lanna concentre citronnelle, feuilles de combava et pâte de curry dans une farce de porc grillée en spirale.',
    category: 'Spécialités du Nord', mealType: 'breakfast', region: 'Nord de la Thaïlande', style: 'Lanna',
    baseIngredients: ingredients(['chair de porc', 760, 'g'], ['boyau naturel', 3, 'm'], ['riz gluant', 420, 'g'], ['citronnelle', 60, 'g'], ['feuilles de combava', 10, 'pièces'], ['pâte de curry rouge', 65, 'g']),
    miseEnPlace: 'Hacher la viande, ciseler très finement les herbes et faire tremper le riz gluant.',
    technique: 'Mélanger la farce sans la chauffer, embosser souplement puis griller la spirale à feu modéré.',
    service: 'Couper en rondelles épaisses et servir avec riz gluant, gingembre et légumes crus.',
    prepTime: 35, cookTime: 28, baseCalories: 535, baseProtein: 29, diet: 'omnivore', allergens: [], difficulty: 'Intermédiaire', budget: 'Moyen',
    tip: 'Piquez seulement les bulles visibles pour que la saucisse garde ses jus pendant la cuisson.',
    storage: 'Réfrigérer deux jours après cuisson ou congeler la saucisse crue un mois.',
    variants: makeVariants([
      ['takhrai', 'citronnelle intense', 'ตะไคร้', 'takhrai', 'citronnelle', 75, 'g'], ['makrut', 'feuilles de combava', 'ใบมะกรูด', 'bai makrut', 'herbes de combava', 25, 'g'],
      ['phrik-haeng', 'piment séché', 'พริกแห้ง', 'phrik haeng', 'piment séché', 28, 'g'], ['khamin', 'curcuma frais', 'ขมิ้น', 'khamin', 'curcuma frais', 35, 'g'],
      ['kha', 'galanga', 'ข่า', 'kha', 'galanga', 45, 'g'], ['phak-chi', 'racines de coriandre', 'รากผักชี', 'rak phak chi', 'herbes de coriandre', 40, 'g'],
      ['krathiam', 'ail généreux', 'กระเทียม', 'krathiam', 'ail', 65, 'g'], ['hom-daeng', 'échalotes', 'หอมแดง', 'hom daeng', 'légumes échalotes', 90, 'g'],
      ['khanun', 'jacquier jeune', 'ขนุน', 'khanun', 'jacquier jeune', 260, 'g'], ['het', 'champignons lanna', 'เห็ด', 'het', 'champignons', 260, 'g'],
    ]),
  }),
  family({
    key: 'nam-phrik-ong-set', title: 'Plateau nam phrik ong', nativeTitle: 'น้ำพริกอ่อง', romanizedTitle: 'nam phrik ong',
    description: 'Une relish douce de tomate et piment s’accompagne de légumes, riz gluant et couennes grillées.',
    culturalNote: 'Le nam phrik ong est une spécialité lanna dont la couleur rouge vient autant de la tomate que des piments secs modérément relevés.',
    category: 'Relish et légumes', mealType: 'breakfast', region: 'Nord de la Thaïlande', style: 'Lanna',
    baseIngredients: ingredients(['tomates', 520, 'g'], ['piments secs', 18, 'g'], ['échalotes', 120, 'g'], ['ail', 35, 'g'], ['riz gluant', 420, 'g'], ['légumes à croquer', 600, 'g']),
    miseEnPlace: 'Réhydrater les piments, piler échalotes et ail puis couper les tomates en petits dés.',
    technique: 'Faire revenir la pâte, ajouter la garniture et compoter les tomates sans les réduire en purée.',
    service: 'Présenter la relish au centre avec riz gluant, légumes blanchis et crudités de saison.',
    prepTime: 22, cookTime: 24, baseCalories: 325, baseProtein: 7, diet: 'vegan', allergens: [],
    tip: 'Gardez quelques morceaux de tomate visibles pour une texture fraîche et non pâteuse.',
    storage: 'Conserver la relish trois jours au froid et préparer les légumes chaque jour.',
    variants: makeVariants([
      ['moo-sap', 'porc haché classique', 'หมูสับ', 'mu sap', 'porc haché'], ['kai-sap', 'poulet haché', 'ไก่สับ', 'kai sap', 'poulet haché'],
      ['nuea-sap', 'bœuf haché', 'เนื้อสับ', 'nuea sap', 'bœuf haché'], ['pla-yang', 'poisson grillé émietté', 'ปลาย่าง', 'pla yang', 'poisson grillé'],
      ['kung-haeng', 'crevettes séchées', 'กุ้งแห้ง', 'kung haeng', 'crevettes séchées'], ['thua-nao', 'soja fermenté thua nao', 'ถั่วเน่า', 'thua nao', 'soja fermenté', 80, 'g'],
      ['taohu', 'tofu émietté', 'เต้าหู้', 'taohu', 'tofu émietté'], ['het', 'champignons hachés', 'เห็ด', 'het', 'champignons hachés'],
      ['makhuea', 'aubergine grillée', 'มะเขือ', 'makhuea', 'légumes aubergines'], ['khanun', 'jacquier jeune', 'ขนุน', 'khanun', 'jacquier jeune'],
    ]),
  }),
  family({
    key: 'kai-yang-set', title: 'Kai yang et riz gluant', nativeTitle: 'ไก่ย่างข้าวเหนียว', romanizedTitle: 'kai yang khao niao',
    description: 'Du poulet mariné puis grillé accompagne riz gluant, concombre et sauce jaew torréfiée.',
    culturalNote: 'Le kai yang est emblématique de l’Isan; sa marinade aromatique et sa cuisson lente sur braises donnent une peau parfumée et une chair juteuse.',
    category: 'Grillades et riz gluant', mealType: 'breakfast', region: 'Isan', style: 'Isan',
    baseIngredients: ingredients(['poulet', 1200, 'g'], ['riz gluant', 440, 'g'], ['racines de coriandre', 20, 'g'], ['ail', 40, 'g'], ['sauce poisson', 40, 'ml'], ['concombre', 300, 'g']),
    miseEnPlace: 'Ouvrir ou découper le poulet, piler la marinade et faire tremper le riz gluant.',
    technique: 'Mariner plusieurs heures puis griller à chaleur moyenne en retournant régulièrement sans brûler la peau.',
    service: 'Découper et servir avec riz gluant, concombre et sauce jaew au riz grillé.',
    prepTime: 25, cookTime: 40, baseCalories: 525, baseProtein: 38, diet: 'omnivore', allergens: ['Poisson'],
    tip: 'Commencez côté os près des braises et terminez côté peau pour la rendre croustillante.',
    storage: 'Réfrigérer deux jours après cuisson et réchauffer au four à découvert.',
    variants: makeVariants([
      ['sam-kloe', 'ail, poivre et coriandre', 'สามเกลอ', 'sam kloe', 'ail et coriandre', 70, 'g'], ['takhrai', 'citronnelle', 'ตะไคร้', 'takhrai', 'citronnelle', 60, 'g'],
      ['nam-phueng', 'miel léger', 'น้ำผึ้ง', 'nam phueng', 'miel', 45, 'g'], ['kati', 'lait de coco', 'กะทิ', 'kathi', 'lait de coco', 120, 'ml'],
      ['khamin', 'curcuma du Sud', 'ขมิ้น', 'khamin', 'curcuma frais', 40, 'g'], ['phrik-thai-dam', 'poivre noir', 'พริกไทยดำ', 'phrik thai dam', 'poivre noir', 14, 'g'],
      ['makham', 'tamarin', 'มะขาม', 'makham', 'tamarin', 55, 'g'], ['bai-toei', 'feuilles de pandan', 'ใบเตย', 'bai toei', 'pandan', 8, 'feuilles'],
      ['nam-jaew', 'glaçage jaew', 'น้ำจิ้มแจ่ว', 'nam chim chaeo', 'herbes grillées', 70, 'g'], ['krathiam-thiam', 'ail rôti', 'กระเทียมย่าง', 'krathiam yang', 'ail rôti', 70, 'g'],
    ]),
  }),
  family({
    key: 'khao-yam', title: 'Khao yam aux herbes', nativeTitle: 'ข้าวยำ', romanizedTitle: 'khao yam',
    description: 'Un riz coloré se mélange à une profusion d’herbes, de légumes fins et de sauce budu.',
    culturalNote: 'Le khao yam du Sud met en valeur le geste de ciseler de nombreuses plantes locales; le mélange se fait juste avant chaque bouchée.',
    category: 'Salades de riz', mealType: 'breakfast', region: 'Sud de la Thaïlande', style: 'Thaï du Sud',
    baseIngredients: ingredients(['riz jasmin cuit', 720, 'g'], ['citronnelle', 45, 'g'], ['feuilles de combava', 8, 'pièces'], ['haricots longs', 180, 'g'], ['germes de soja', 220, 'g'], ['noix de coco grillée', 80, 'g']),
    miseEnPlace: 'Ciseler toutes les herbes très finement et garder séparés les éléments humides et croustillants.',
    technique: 'Préparer la sauce choisie puis refroidir complètement le riz avant de réunir les éléments.',
    service: 'Disposer les garnitures autour du riz et mélanger à table avec citron vert et sauce.',
    prepTime: 30, cookTime: 12, baseCalories: 345, baseProtein: 8, diet: 'vegan', allergens: [],
    tip: 'Une coupe extrêmement fine répartit les parfums sans qu’aucune herbe ne domine.',
    storage: 'Conserver les composants séparés un jour au froid et mélanger au dernier moment.',
    variants: makeVariants([
      ['budu', 'sauce budu traditionnelle', 'น้ำบูดู', 'nam budu', 'poisson fermenté budu', 90, 'ml'], ['kati', 'coco douce', 'กะทิ', 'kathi', 'crème de coco', 120, 'ml'],
      ['dok-an-chan', 'riz bleu à la fleur de pois', 'ดอกอัญชัน', 'dok anchan', 'fleur de pois bleu', 20, 'g'], ['khamin', 'riz jaune au curcuma', 'ขมิ้น', 'khamin', 'curcuma frais', 25, 'g'],
      ['bai-yo', 'feuilles de noni', 'ใบยอ', 'bai yo', 'herbes de noni', 80, 'g'], ['sapparot', 'ananas frais', 'สับปะรด', 'sapparot', 'ananas'],
      ['som-o', 'pomelo', 'ส้มโอ', 'som o', 'pomelo'], ['pla-haeng', 'poisson séché', 'ปลาแห้ง', 'pla haeng', 'poisson séché'],
      ['kung-haeng', 'crevettes séchées', 'กุ้งแห้ง', 'kung haeng', 'crevettes séchées'], ['taohu', 'tofu grillé', 'เต้าหู้ย่าง', 'taohu yang', 'tofu grillé'],
    ]),
  }),
]

const lunchFamilies: ThaiFamily[] = [
  compactFamily({
    key: 'pad-kra-pao', title: 'Pad kra pao au wok', nativeTitle: 'ผัดกะเพรา', romanizedTitle: 'phat kaphrao', category: 'Sautés au basilic', mealType: 'lunch', region: 'Toute la Thaïlande', style: 'Cuisine de rue',
    context: 'Ce sauté au basilic sacré est un déjeuner minute emblématique, généralement accompagné de riz et parfois d’un œuf frit.',
    baseIngredients: ingredients(['riz jasmin cuit', 800, 'g'], ['basilic sacré kra pao', 70, 'g'], ['ail', 35, 'g'], ['piments oiseaux', 18, 'g'], ['sauce poisson', 35, 'ml'], ['sauce huître', 35, 'ml']),
    technique: 'Piler ail et piment, les saisir vivement, cuire la garniture puis incorporer le basilic hors du feu.', diet: 'pescetarian', allergens: ['Poisson', 'Mollusques'], cookTime: 12, batchable: false,
    variants: makeVariants([
      ['moo-sap', 'porc haché', 'หมูสับ', 'mu sap', 'porc haché'], ['kai-sap', 'poulet haché', 'ไก่สับ', 'kai sap', 'poulet haché'],
      ['nuea-sap', 'bœuf haché', 'เนื้อสับ', 'nuea sap', 'bœuf haché'], ['moo-krop', 'porc croustillant', 'หมูกรอบ', 'mu krop', 'porc croustillant'],
      ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'], ['pla-muek', 'calamar', 'ปลาหมึก', 'pla muek', 'calamar'],
      ['pet', 'canard', 'เป็ด', 'pet', 'canard'], ['pla', 'poisson', 'ปลา', 'pla', 'poisson ferme'],
      ['taohu', 'tofu', 'เต้าหู้', 'taohu', 'tofu ferme'], ['het', 'champignons', 'เห็ด', 'het', 'champignons'],
    ]),
  }),
  compactFamily({
    key: 'pad-thai', title: 'Pad thaï au tamarin', nativeTitle: 'ผัดไทย', romanizedTitle: 'phat thai', category: 'Nouilles sautées', mealType: 'lunch', region: 'Thaïlande centrale', style: 'Cuisine de rue',
    context: 'Le pad thaï moderne s’est diffusé au XXe siècle; sa sauce repose sur le tamarin, le sucre de palme et un assaisonnement salé.',
    baseIngredients: ingredients(['nouilles de riz sen lek', 520, 'g'], ['tamarin', 90, 'g'], ['sucre de palme', 65, 'g'], ['pousses de soja', 300, 'g'], ['ciboulette chinoise', 90, 'g'], ['cacahuètes grillées', 90, 'g']),
    technique: 'Assouplir les nouilles au wok avec la sauce, pousser sur le côté, cuire la garniture puis réunir sans casser.', allergens: ['Arachides'], cookTime: 16, batchable: false,
    variants: makeVariants([
      ['kung-haeng', 'crevettes séchées traditionnelles', 'กุ้งแห้ง', 'kung haeng', 'crevettes séchées'], ['kung-sot', 'crevettes fraîches', 'กุ้งสด', 'kung sot', 'crevettes fraîches'],
      ['kai', 'poulet', 'ไก่', 'kai', 'poulet'], ['moo', 'porc', 'หมู', 'mu', 'porc'],
      ['pu', 'crabe', 'ปู', 'pu', 'chair de crabe'], ['pla-muek', 'calamar', 'ปลาหมึก', 'pla muek', 'calamar'],
      ['hoi-maeng-phu', 'moules', 'หอยแมลงภู่', 'hoi maeng phu', 'moules'], ['khai-khem', 'œuf salé', 'ไข่เค็ม', 'khai khem', 'œuf salé', 4, 'pièces'],
      ['taohu', 'tofu jaune', 'เต้าหู้เหลือง', 'taohu lueang', 'tofu jaune'], ['het', 'champignons', 'เห็ด', 'het', 'champignons'],
    ]),
  }),
  compactFamily({
    key: 'pad-see-ew', title: 'Pad see ew caramélisé', nativeTitle: 'ผัดซีอิ๊ว', romanizedTitle: 'phat si-io', category: 'Nouilles sautées', mealType: 'lunch', region: 'Toute la Thaïlande', style: 'Thaï-Chinois',
    context: 'Ce plat sino-thaï associe larges nouilles de riz, sauce soja sombre, œuf et brocoli chinois saisis sur un wok très chaud.',
    baseIngredients: ingredients(['nouilles de riz larges', 720, 'g'], ['brocoli chinois khana', 420, 'g'], ['œufs', 4, 'pièces'], ['sauce soja noire', 30, 'ml'], ['sauce soja claire', 35, 'ml'], ['huile de riz', 30, 'ml']),
    technique: 'Saisir les nouilles sans les remuer constamment afin de créer des zones grillées et légèrement fumées.', diet: 'vegetarian', allergens: ['Œuf', 'Soja'], cookTime: 14, batchable: false,
    variants: makeVariants([
      ['moo', 'porc mariné', 'หมูหมัก', 'mu mak', 'porc mariné'], ['kai', 'poulet', 'ไก่', 'kai', 'poulet'],
      ['nuea', 'bœuf', 'เนื้อ', 'nuea', 'bœuf'], ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'],
      ['pla-muek', 'calamar', 'ปลาหมึก', 'pla muek', 'calamar'], ['thale', 'fruits de mer', 'ทะเล', 'thale', 'fruits de mer'],
      ['pet', 'canard rôti', 'เป็ดย่าง', 'pet yang', 'canard rôti'], ['moo-krop', 'porc croustillant', 'หมูกรอบ', 'mu krop', 'porc croustillant'],
      ['taohu', 'tofu', 'เต้าหู้', 'taohu', 'tofu ferme'], ['het-hom', 'shiitakés', 'เห็ดหอม', 'het hom', 'champignons shiitakés'],
    ]),
  }),
  compactFamily({
    key: 'khao-pad', title: 'Khao pad au riz jasmin', nativeTitle: 'ข้าวผัด', romanizedTitle: 'khao phat', category: 'Riz sauté', mealType: 'lunch', region: 'Toute la Thaïlande', style: 'Cuisine familiale',
    context: 'Le khao pad thaï reste sobre, avec riz jasmin, œuf et oignon; concombre, citron vert et nam pla phrik complètent l’assiette.',
    baseIngredients: ingredients(['riz jasmin froid', 820, 'g'], ['œufs', 4, 'pièces'], ['oignons', 180, 'g'], ['ail', 25, 'g'], ['sauce poisson', 30, 'ml'], ['concombre', 260, 'g']),
    technique: 'Sauter le riz à feu vif par petites quantités, ajouter l’assaisonnement sur le bord du wok puis aérer.', diet: 'pescetarian', allergens: ['Œuf', 'Poisson'], cookTime: 12, batchable: false,
    variants: makeVariants([
      ['pu', 'crabe', 'ปู', 'pu', 'chair de crabe'], ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'],
      ['kai', 'poulet', 'ไก่', 'kai', 'poulet'], ['moo', 'porc', 'หมู', 'mu', 'porc'],
      ['nuea', 'bœuf', 'เนื้อ', 'nuea', 'bœuf'], ['pla-khem', 'poisson salé', 'ปลาเค็ม', 'pla khem', 'poisson salé'],
      ['kun-chiang', 'saucisse chinoise', 'กุนเชียง', 'kun chiang', 'saucisse chinoise'], ['sapparot', 'ananas et noix de cajou', 'สับปะรด', 'sapparot', 'ananas'],
      ['tom-yam', 'aromates tom yum', 'ต้มยำ', 'tom yam', 'herbes tom yum'], ['phak', 'légumes', 'ผัก', 'phak', 'légumes variés'],
    ]),
  }),
  compactFamily({
    key: 'khao-soi', title: 'Khao soi du Nord', nativeTitle: 'ข้าวซอย', romanizedTitle: 'khao soi', category: 'Nouilles au curry', mealType: 'lunch', region: 'Nord de la Thaïlande', style: 'Lanna',
    context: 'Le khao soi de tradition lanna combine bouillon de curry au coco, nouilles souples et nouilles frites avec condiments acidulés.',
    baseIngredients: ingredients(['nouilles aux œufs', 650, 'g'], ['lait de coco', 750, 'ml'], ['pâte de curry khao soi', 85, 'g'], ['légumes moutardes marinés', 220, 'g'], ['échalotes', 140, 'g'], ['citron vert', 4, 'pièces']),
    technique: 'Frire une partie des nouilles, cuire le curry jusqu’à séparation de l’huile puis pocher la garniture doucement.', diet: 'vegetarian', allergens: ['Gluten', 'Œuf'], cookTime: 34,
    variants: makeVariants([
      ['kai', 'poulet classique', 'ไก่', 'kai', 'poulet'], ['nuea', 'bœuf braisé', 'เนื้อ', 'nuea', 'bœuf braisé'],
      ['moo', 'porc', 'หมู', 'mu', 'porc'], ['luk-chin', 'boulettes de bœuf', 'ลูกชิ้น', 'luk chin', 'boulettes de bœuf'],
      ['pet', 'canard', 'เป็ด', 'pet', 'canard'], ['pla', 'poisson du Nord', 'ปลา', 'pla', 'poisson ferme'],
      ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'], ['taohu', 'tofu frit', 'เต้าหู้ทอด', 'taohu thot', 'tofu frit'],
      ['het', 'champignons', 'เห็ด', 'het', 'champignons'], ['khanun', 'jacquier jeune', 'ขนุน', 'khanun', 'jacquier jeune'],
    ]),
  }),
  compactFamily({
    key: 'som-tam', title: 'Som tam pilée au mortier', nativeTitle: 'ส้มตำ', romanizedTitle: 'som tam', category: 'Salades pilées', mealType: 'lunch', region: 'Isan', style: 'Isan',
    context: 'Le som tam se prépare au mortier par pressions mesurées; la papaye reste croquante tandis que piment, acidité et salinité s’unissent.',
    baseIngredients: ingredients(['papaye verte', 650, 'g'], ['haricots longs', 180, 'g'], ['tomates cerises', 220, 'g'], ['ail', 24, 'g'], ['piments oiseaux', 16, 'g'], ['citron vert', 4, 'pièces']),
    technique: 'Piler ail et piment, écraser légèrement les assaisonnements puis retourner la papaye sans la meurtrir.', cookTime: 5, batchable: false, baseCalories: 180,
    variants: makeVariants([
      ['thai', 'style thaï aux cacahuètes', 'ตำไทย', 'tam thai', 'cacahuètes grillées', 80, 'g'], ['pu-pla-ra', 'crabe salé et pla ra', 'ตำปูปลาร้า', 'tam pu pla ra', 'crabe salé et poisson fermenté'],
      ['korat', 'style Korat', 'ตำโคราช', 'tam khorat', 'poisson fermenté et cacahuètes'], ['khao-phot', 'maïs doux', 'ตำข้าวโพด', 'tam khao phot', 'maïs doux'],
      ['phonlamai', 'fruits croquants', 'ตำผลไม้', 'tam phonlamai', 'fruits croquants'], ['khai-khem', 'œuf salé', 'ตำไข่เค็ม', 'tam khai khem', 'œuf salé', 4, 'pièces'],
      ['pu-ma', 'crabe bleu', 'ตำปูม้า', 'tam pu ma', 'crabe bleu'], ['sua-rong-hai', 'bœuf grillé', 'ตำเนื้อย่าง', 'tam nuea yang', 'bœuf grillé'],
      ['taeng', 'concombre', 'ตำแตง', 'tam taeng', 'légumes concombre'], ['thua', 'haricots longs', 'ตำถั่ว', 'tam thua', 'légumes haricots longs'],
    ]),
  }),
  compactFamily({
    key: 'larb', title: 'Larb aux herbes fraîches', nativeTitle: 'ลาบ', romanizedTitle: 'lap', category: 'Salades de viande', mealType: 'lunch', region: 'Isan', style: 'Isan',
    context: 'Le larb isan assaisonne une garniture hachée de citron vert, piment, sauce poisson et poudre de riz gluant grillé.',
    baseIngredients: ingredients(['riz gluant grillé moulu', 45, 'g'], ['échalotes', 140, 'g'], ['menthe', 45, 'g'], ['coriandre', 30, 'g'], ['citron vert', 5, 'pièces'], ['piment séché', 14, 'g']),
    technique: 'Cuire ou préparer la garniture selon sa nature, puis l’assaisonner tiède afin que les herbes restent fraîches.', cookTime: 14, baseCalories: 220,
    variants: makeVariants([
      ['moo', 'porc haché', 'ลาบหมู', 'lap mu', 'porc haché'], ['kai', 'poulet haché', 'ลาบไก่', 'lap kai', 'poulet haché'],
      ['nuea', 'bœuf', 'ลาบเนื้อ', 'lap nuea', 'bœuf haché'], ['pet', 'canard', 'ลาบเป็ด', 'lap pet', 'canard haché'],
      ['pla', 'poisson cuit', 'ลาบปลา', 'lap pla', 'poisson cuit'], ['kung', 'crevettes', 'ลาบกุ้ง', 'lap kung', 'crevettes'],
      ['pla-muek', 'calamar', 'ลาบปลาหมึก', 'lap pla muek', 'calamar'], ['het', 'champignons', 'ลาบเห็ด', 'lap het', 'champignons'],
      ['taohu', 'tofu émietté', 'ลาบเต้าหู้', 'lap taohu', 'tofu émietté'], ['hua-pli', 'fleur de bananier', 'ลาบหัวปลี', 'lap hua pli', 'légumes fleur de bananier'],
    ]),
  }),
  compactFamily({
    key: 'nam-tok', title: 'Nam tok grillé', nativeTitle: 'น้ำตก', romanizedTitle: 'nam tok', category: 'Salades grillées', mealType: 'lunch', region: 'Isan', style: 'Isan',
    context: 'Le nam tok partage l’assaisonnement du larb mais part d’une pièce grillée et tranchée, dont les jus nourrissent la salade.',
    baseIngredients: ingredients(['riz gluant grillé moulu', 42, 'g'], ['échalotes', 130, 'g'], ['menthe', 45, 'g'], ['coriandre longue', 35, 'g'], ['citron vert', 5, 'pièces'], ['sauce poisson', 35, 'ml']),
    technique: 'Griller la pièce entière, la laisser reposer, la trancher finement puis recueillir ses jus dans l’assaisonnement.', diet: 'pescetarian', allergens: ['Poisson'], cookTime: 18, baseCalories: 210,
    variants: makeVariants([
      ['moo', 'échine de porc', 'น้ำตกหมู', 'nam tok mu', 'échine de porc'], ['nuea', 'bœuf', 'น้ำตกเนื้อ', 'nam tok nuea', 'bœuf'],
      ['kai', 'poulet', 'น้ำตกไก่', 'nam tok kai', 'poulet'], ['pet', 'canard', 'น้ำตกเป็ด', 'nam tok pet', 'canard'],
      ['kor-moo', 'échine persillée kor moo', 'คอหมู', 'kho mu', 'échine persillée de porc'], ['si-khrong', 'travers de porc', 'ซี่โครงหมู', 'si khrong mu', 'travers de porc'],
      ['pla', 'poisson grillé', 'น้ำตกปลา', 'nam tok pla', 'poisson grillé'], ['kung', 'grosses crevettes', 'น้ำตกกุ้ง', 'nam tok kung', 'grosses crevettes'],
      ['het', 'pleurotes grillés', 'น้ำตกเห็ด', 'nam tok het', 'champignons pleurotes'], ['taohu', 'tofu grillé', 'น้ำตกเต้าหู้', 'nam tok taohu', 'tofu grillé'],
    ]),
  }),
  compactFamily({
    key: 'yam-woon-sen', title: 'Yam woon sen acidulée', nativeTitle: 'ยำวุ้นเส้น', romanizedTitle: 'yam wun sen', category: 'Salades de vermicelles', mealType: 'lunch', region: 'Toute la Thaïlande', style: 'Thaï central',
    context: 'Cette salade mélange les vermicelles encore tièdes à une sauce vive au citron vert afin qu’ils absorbent les saveurs sans ramollir.',
    baseIngredients: ingredients(['vermicelles de haricot mungo', 320, 'g'], ['céleri chinois', 70, 'g'], ['oignons', 180, 'g'], ['tomates', 260, 'g'], ['citron vert', 5, 'pièces'], ['sauce poisson', 40, 'ml']),
    technique: 'Cuire brièvement les vermicelles, les égoutter puis les mélanger encore tièdes à la sauce et aux légumes.', diet: 'pescetarian', allergens: ['Poisson'], cookTime: 10, batchable: false, baseCalories: 210,
    variants: makeVariants([
      ['moo-sap', 'porc haché', 'หมูสับ', 'mu sap', 'porc haché'], ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'],
      ['pla-muek', 'calamar', 'ปลาหมึก', 'pla muek', 'calamar'], ['thale', 'fruits de mer', 'ทะเล', 'thale', 'fruits de mer'],
      ['moo-yor', 'moo yor', 'หมูยอ', 'mu yo', 'mortadelle de porc moo yor'], ['kai-sap', 'poulet haché', 'ไก่สับ', 'kai sap', 'poulet haché'],
      ['kung-haeng', 'crevettes séchées', 'กุ้งแห้ง', 'kung haeng', 'crevettes séchées'], ['het', 'champignons', 'เห็ด', 'het', 'champignons'],
      ['taohu', 'tofu', 'เต้าหู้', 'taohu', 'tofu ferme'], ['hua-pli', 'fleur de bananier', 'หัวปลี', 'hua pli', 'légumes fleur de bananier'],
    ]),
  }),
  compactFamily({
    key: 'yam-mamuang', title: 'Yam mamuang à la mangue verte', nativeTitle: 'ยำมะม่วง', romanizedTitle: 'yam mamuang', category: 'Salades de fruits verts', mealType: 'lunch', region: 'Toute la Thaïlande', style: 'Cuisine de rue',
    context: 'La mangue verte très ferme fournit l’acidité et le croquant de cette salade, équilibrés par échalote, piment et une garniture salée.',
    baseIngredients: ingredients(['mangues vertes', 700, 'g'], ['échalotes', 150, 'g'], ['piments oiseaux', 12, 'g'], ['citron vert', 4, 'pièces'], ['sucre de palme', 35, 'g'], ['coriandre', 25, 'g']),
    technique: 'Tailler la mangue en filaments, dissoudre l’assaisonnement puis mélanger rapidement sans faire dégorger le fruit.', cookTime: 4, batchable: false, baseCalories: 165,
    variants: makeVariants([
      ['pla-krop', 'poisson croustillant', 'ปลากรอบ', 'pla krop', 'poisson croustillant'], ['kung-haeng', 'crevettes séchées', 'กุ้งแห้ง', 'kung haeng', 'crevettes séchées'],
      ['pu-ma', 'crabe bleu', 'ปูม้า', 'pu ma', 'crabe bleu'], ['pla-duk-fu', 'poisson-chat soufflé', 'ปลาดุกฟู', 'pla duk fu', 'poisson-chat croustillant'],
      ['kung-sot', 'crevettes fraîches', 'กุ้งสด', 'kung sot', 'crevettes fraîches'], ['pla-muek', 'calamar', 'ปลาหมึก', 'pla muek', 'calamar'],
      ['kai-yang', 'poulet grillé', 'ไก่ย่าง', 'kai yang', 'poulet grillé'], ['met-mamuang', 'noix de cajou', 'เม็ดมะม่วง', 'met mamuang', 'noix de cajou'],
      ['thua-lisong', 'cacahuètes', 'ถั่วลิสง', 'thua lisong', 'cacahuètes'], ['taohu', 'tofu croustillant', 'เต้าหู้ทอด', 'taohu thot', 'tofu croustillant'],
    ]),
  }),
  compactFamily({
    key: 'kuai-tiao-khua', title: 'Kuai tiao khua au wok', nativeTitle: 'ก๋วยเตี๋ยวคั่ว', romanizedTitle: 'kuai tiao khua', category: 'Nouilles grillées', mealType: 'lunch', region: 'Bangkok', style: 'Thaï-Chinois',
    context: 'Ces larges nouilles sont saisies presque à sec avec œuf et laitue; le wok doit leur donner des bords fumés sans les dessécher.',
    baseIngredients: ingredients(['nouilles de riz larges', 720, 'g'], ['œufs', 4, 'pièces'], ['laitue', 260, 'g'], ['ail', 25, 'g'], ['sauce soja claire', 35, 'ml'], ['huile de riz', 30, 'ml']),
    technique: 'Griller les nouilles par portions, les laisser prendre couleur avant de les retourner puis enrober avec l’œuf.', diet: 'vegetarian', allergens: ['Œuf', 'Soja'], cookTime: 13, batchable: false,
    variants: makeVariants([
      ['kai', 'poulet mariné', 'ไก่', 'kai', 'poulet mariné'], ['moo', 'porc', 'หมู', 'mu', 'porc'],
      ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'], ['pla-muek', 'calamar', 'ปลาหมึก', 'pla muek', 'calamar'],
      ['thale', 'fruits de mer', 'ทะเล', 'thale', 'fruits de mer'], ['moo-krop', 'porc croustillant', 'หมูกรอบ', 'mu krop', 'porc croustillant'],
      ['pet-yang', 'canard rôti', 'เป็ดย่าง', 'pet yang', 'canard rôti'], ['kun-chiang', 'saucisse chinoise', 'กุนเชียง', 'kun chiang', 'saucisse chinoise'],
      ['taohu', 'tofu', 'เต้าหู้', 'taohu', 'tofu ferme'], ['het', 'champignons', 'เห็ด', 'het', 'champignons'],
    ]),
  }),
  compactFamily({
    key: 'kuai-tiao-tom-yum', title: 'Nouilles tom yum', nativeTitle: 'ก๋วยเตี๋ยวต้มยำ', romanizedTitle: 'kuai tiao tom yam', category: 'Soupes de nouilles', mealType: 'lunch', region: 'Thaïlande centrale', style: 'Cuisine de rue', role: 'Soupe',
    context: 'Dans cette soupe de nouilles, l’assaisonnement tom yum est assemblé dans chaque bol avec citron vert, piment grillé et cacahuètes.',
    baseIngredients: ingredients(['nouilles de riz', 600, 'g'], ['bouillon clair', 1500, 'ml'], ['citron vert', 5, 'pièces'], ['piment grillé', 18, 'g'], ['cacahuètes moulues', 80, 'g'], ['pousses de soja', 260, 'g']),
    technique: 'Blanchir nouilles et garniture séparément, assaisonner chaque bol puis verser le bouillon frémissant.', allergens: ['Arachides'], cookTime: 22, baseCalories: 285,
    variants: makeVariants([
      ['moo-sap', 'porc haché', 'หมูสับ', 'mu sap', 'porc haché'], ['luk-chin-mu', 'boulettes de porc', 'ลูกชิ้นหมู', 'luk chin mu', 'boulettes de porc'],
      ['kai', 'poulet', 'ไก่', 'kai', 'poulet'], ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'],
      ['pla', 'poisson', 'ปลา', 'pla', 'poisson blanc'], ['pla-muek', 'calamar', 'ปลาหมึก', 'pla muek', 'calamar'],
      ['thale', 'fruits de mer', 'ทะเล', 'thale', 'fruits de mer'], ['moo-daeng', 'porc rouge rôti', 'หมูแดง', 'mu daeng', 'porc rouge rôti'],
      ['taohu', 'tofu', 'เต้าหู้', 'taohu', 'tofu tendre'], ['het', 'champignons', 'เห็ด', 'het', 'champignons'],
    ]),
  }),
  compactFamily({
    key: 'bami-haeng', title: 'Bami haeng sans bouillon', nativeTitle: 'บะหมี่แห้ง', romanizedTitle: 'bami haeng', category: 'Nouilles aux œufs', mealType: 'lunch', region: 'Toute la Thaïlande', style: 'Thaï-Chinois',
    context: 'Le bami haeng sert les nouilles aux œufs égouttées et assaisonnées, avec bouillon clair proposé séparément.',
    baseIngredients: ingredients(['nouilles aux œufs bami', 650, 'g'], ['ail frit', 35, 'g'], ['huile à l’ail', 30, 'ml'], ['cébettes', 35, 'g'], ['coriandre', 25, 'g'], ['bouillon clair', 800, 'ml']),
    technique: 'Cuire les nouilles juste al dente, les enrober immédiatement d’huile à l’ail puis dresser sans attendre.', diet: 'vegetarian', allergens: ['Gluten', 'Œuf'], cookTime: 15, batchable: false,
    variants: makeVariants([
      ['moo-daeng', 'porc rouge rôti', 'หมูแดง', 'mu daeng', 'porc rouge rôti'], ['moo-krop', 'porc croustillant', 'หมูกรอบ', 'mu krop', 'porc croustillant'],
      ['pet-yang', 'canard rôti', 'เป็ดย่าง', 'pet yang', 'canard rôti'], ['kai', 'poulet poché', 'ไก่', 'kai', 'poulet poché'],
      ['pu', 'crabe', 'ปู', 'pu', 'chair de crabe'], ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'],
      ['luk-chin-pla', 'boulettes de poisson', 'ลูกชิ้นปลา', 'luk chin pla', 'boulettes de poisson'], ['kiao', 'wontons au porc', 'เกี๊ยว', 'kiao', 'wontons au porc'],
      ['taohu', 'tofu rouge', 'เต้าหู้แดง', 'taohu daeng', 'tofu rouge'], ['het-hom', 'shiitakés', 'เห็ดหอม', 'het hom', 'champignons shiitakés'],
    ]),
  }),
  compactFamily({
    key: 'suki-haeng', title: 'Suki haeng sauté', nativeTitle: 'สุกี้แห้ง', romanizedTitle: 'suki haeng', category: 'Vermicelles sautés', mealType: 'lunch', region: 'Toute la Thaïlande', style: 'Thaï-Chinois',
    context: 'Adapté du sukiyaki chinois, le suki thaï sec associe vermicelles, chou et céleri à une sauce rouge fermentée caractéristique.',
    baseIngredients: ingredients(['vermicelles de haricot mungo', 360, 'g'], ['chou chinois', 450, 'g'], ['céleri chinois', 65, 'g'], ['œufs', 4, 'pièces'], ['sauce suki thaïe', 140, 'ml'], ['ail', 25, 'g']),
    technique: 'Sauter la garniture, ajouter légumes et vermicelles puis laisser la sauce s’absorber avant d’incorporer l’œuf.', diet: 'vegetarian', allergens: ['Œuf', 'Soja'], cookTime: 15, batchable: false,
    variants: makeVariants([
      ['moo', 'porc mariné', 'หมู', 'mu', 'porc mariné'], ['kai', 'poulet', 'ไก่', 'kai', 'poulet'],
      ['nuea', 'bœuf', 'เนื้อ', 'nuea', 'bœuf'], ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'],
      ['pla-muek', 'calamar', 'ปลาหมึก', 'pla muek', 'calamar'], ['thale', 'fruits de mer', 'ทะเล', 'thale', 'fruits de mer'],
      ['pla', 'poisson', 'ปลา', 'pla', 'poisson ferme'], ['pet', 'canard', 'เป็ด', 'pet', 'canard'],
      ['taohu', 'tofu aux œufs', 'เต้าหู้ไข่', 'taohu khai', 'tofu aux œufs'], ['het-ruam', 'champignons variés', 'เห็ดรวม', 'het ruam', 'champignons variés'],
    ]),
  }),
  compactFamily({
    key: 'hoi-thot', title: 'Hoi thot croustillant', nativeTitle: 'หอยทอด', romanizedTitle: 'hoi thot', category: 'Crêpes croustillantes', mealType: 'lunch', region: 'Bangkok et littoral', style: 'Thaï-Chinois',
    context: 'Cette crêpe de fécule aux coquillages oppose dessous croustillant, centre moelleux, œuf et pousses de soja encore fraîches.',
    baseIngredients: ingredients(['fécule de tapioca', 150, 'g'], ['farine de riz', 80, 'g'], ['œufs', 4, 'pièces'], ['pousses de soja', 400, 'g'], ['cébettes', 45, 'g'], ['huile de riz', 90, 'ml']),
    technique: 'Verser la pâte sur une plaque très chaude, ajouter coquillages et œuf puis retourner par grandes plaques croustillantes.', diet: 'vegetarian', allergens: ['Œuf'], difficulty: 'Intermédiaire', cookTime: 18, batchable: false,
    variants: makeVariants([
      ['maeng-phu', 'moules', 'หอยแมลงภู่', 'hoi maeng phu', 'moules'], ['nang-rom', 'huîtres', 'หอยนางรม', 'hoi nang rom', 'huîtres'],
      ['suan', 'huîtres version moelleuse', 'ออส่วน', 'o suan', 'huîtres fraîches'], ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'],
      ['pu', 'crabe', 'ปู', 'pu', 'chair de crabe'], ['pla-muek', 'calamar', 'ปลาหมึก', 'pla muek', 'calamar'],
      ['thale', 'fruits de mer', 'ทะเล', 'thale', 'fruits de mer'], ['hoi-chen', 'coquilles Saint-Jacques', 'หอยเชลล์', 'hoi chel', 'coquillages Saint-Jacques'],
      ['taohu', 'tofu croustillant', 'เต้าหู้', 'taohu', 'tofu croustillant'], ['het', 'pleurotes', 'เห็ด', 'het', 'champignons pleurotes'],
    ]),
  }),
  compactFamily({
    key: 'khao-kluk-kapi', title: 'Khao kluk kapi garni', nativeTitle: 'ข้าวคลุกกะปิ', romanizedTitle: 'khao khluk kapi', category: 'Riz composé', mealType: 'lunch', region: 'Thaïlande centrale', style: 'Thaï central',
    context: 'Le riz sauté à la pâte de crevette est entouré de garnitures découpées avec précision, réunies bouchée après bouchée.',
    baseIngredients: ingredients(['riz jasmin froid', 800, 'g'], ['pâte de crevette kapi', 45, 'g'], ['mangue verte', 220, 'g'], ['échalotes', 130, 'g'], ['omelette fine', 180, 'g'], ['concombre', 240, 'g']),
    technique: 'Faire fondre la pâte de crevette dans le wok, enrober le riz puis préparer chaque garniture séparément.', diet: 'pescetarian', allergens: ['Crustacés', 'Œuf'], cookTime: 20,
    variants: makeVariants([
      ['moo-wan', 'porc doux', 'หมูหวาน', 'mu wan', 'porc caramélisé'], ['kai-wan', 'poulet doux', 'ไก่หวาน', 'kai wan', 'poulet caramélisé'],
      ['kung-wan', 'crevettes douces', 'กุ้งหวาน', 'kung wan', 'crevettes caramélisées'], ['pla-wan', 'poisson doux', 'ปลาหวาน', 'pla wan', 'poisson caramélisé'],
      ['kun-chiang', 'saucisse chinoise', 'กุนเชียง', 'kun chiang', 'saucisse chinoise'], ['moo-krop', 'porc croustillant', 'หมูกรอบ', 'mu krop', 'porc croustillant'],
      ['khai-khem', 'œuf salé', 'ไข่เค็ม', 'khai khem', 'œuf salé', 4, 'pièces'], ['pu', 'crabe', 'ปู', 'pu', 'chair de crabe'],
      ['taohu-wan', 'tofu caramélisé', 'เต้าหู้หวาน', 'taohu wan', 'tofu caramélisé'], ['het-wan', 'shiitakés caramélisés', 'เห็ดหวาน', 'het wan', 'champignons shiitakés'],
    ]),
  }),
  compactFamily({
    key: 'khao-moo-daeng', title: 'Khao moo daeng rôti', nativeTitle: 'ข้าวหมูแดง', romanizedTitle: 'khao mu daeng', category: 'Porc rôti et riz', mealType: 'lunch', region: 'Toute la Thaïlande', style: 'Thaï-Chinois',
    context: 'Le porc rouge rôti, le riz et la sauce légèrement douce forment un classique des échoppes sino-thaïes, garni de concombre.',
    baseIngredients: ingredients(['riz jasmin cuit', 820, 'g'], ['sauce soja', 45, 'ml'], ['sucre de palme', 40, 'g'], ['cinq-épices', 6, 'g'], ['concombre', 280, 'g'], ['coriandre', 24, 'g']),
    technique: 'Rôtir ou réchauffer la garniture, réduire la sauce jusqu’à consistance nappante puis trancher très finement.', allergens: ['Soja'], cookTime: 36, baseCalories: 390,
    variants: makeVariants([
      ['moo-daeng', 'porc rouge classique', 'หมูแดง', 'mu daeng', 'filet de porc rouge'], ['moo-krop', 'porc croustillant', 'หมูกรอบ', 'mu krop', 'porc croustillant'],
      ['phasoem', 'duo rouge et croustillant', 'หมูแดงหมูกรอบ', 'mu daeng mu krop', 'porc rouge et croustillant'], ['kun-chiang', 'saucisse chinoise', 'กุนเชียง', 'kun chiang', 'saucisse chinoise'],
      ['kai-daeng', 'poulet rouge rôti', 'ไก่แดง', 'kai daeng', 'poulet rouge rôti'], ['pet-yang', 'canard rôti', 'เป็ดย่าง', 'pet yang', 'canard rôti'],
      ['khai-tom', 'œuf dur', 'ไข่ต้ม', 'khai tom', 'œufs durs', 4, 'pièces'], ['pu', 'crabe et sauce rôtie', 'ปู', 'pu', 'chair de crabe'],
      ['taohu-daeng', 'tofu rouge rôti', 'เต้าหู้แดง', 'taohu daeng', 'tofu rouge'], ['het-daeng', 'shiitakés rôtis', 'เห็ดแดง', 'het daeng', 'champignons shiitakés'],
    ]),
  }),
  compactFamily({
    key: 'kai-pad-met-mamuang', title: 'Sauté aux noix de cajou', nativeTitle: 'ผัดเม็ดมะม่วงหิมพานต์', romanizedTitle: 'phat met mamuang himmaphan', category: 'Sautés au wok', mealType: 'lunch', region: 'Thaïlande centrale', style: 'Thaï-Chinois',
    context: 'Ce sauté associe noix de cajou grillées, piments séchés et oignons dans une sauce brillante, avec une cuisson très courte.',
    baseIngredients: ingredients(['noix de cajou', 160, 'g'], ['oignons', 220, 'g'], ['poivrons', 240, 'g'], ['piments séchés', 16, 'g'], ['sauce soja', 35, 'ml'], ['cébettes', 55, 'g']),
    technique: 'Griller les noix séparément, saisir la garniture puis réunir tous les éléments dans la sauce à feu vif.', allergens: ['Fruits à coque', 'Soja'], cookTime: 14, batchable: false,
    variants: makeVariants([
      ['kai', 'poulet classique', 'ไก่', 'kai', 'poulet'], ['moo', 'porc', 'หมู', 'mu', 'porc'],
      ['nuea', 'bœuf', 'เนื้อ', 'nuea', 'bœuf'], ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'],
      ['pla', 'poisson', 'ปลา', 'pla', 'poisson ferme'], ['pla-muek', 'calamar', 'ปลาหมึก', 'pla muek', 'calamar'],
      ['pet', 'canard', 'เป็ด', 'pet', 'canard'], ['moo-krop', 'porc croustillant', 'หมูกรอบ', 'mu krop', 'porc croustillant'],
      ['taohu', 'tofu', 'เต้าหู้', 'taohu', 'tofu ferme'], ['het', 'champignons', 'เห็ด', 'het', 'champignons'],
    ]),
  }),
  compactFamily({
    key: 'pad-prik-khing', title: 'Pad prik khing sec', nativeTitle: 'ผัดพริกขิง', romanizedTitle: 'phat phrik khing', category: 'Sautés au curry', mealType: 'lunch', region: 'Thaïlande centrale', style: 'Thaï central',
    context: 'Malgré son nom, ce sauté sec repose surtout sur une pâte de curry rouge et des feuilles de combava, sans sauce coco abondante.',
    baseIngredients: ingredients(['haricots longs', 420, 'g'], ['pâte de curry rouge', 75, 'g'], ['feuilles de combava', 8, 'pièces'], ['sauce poisson', 30, 'ml'], ['sucre de palme', 28, 'g'], ['huile de riz', 30, 'ml']),
    technique: 'Frire la pâte jusqu’à ce qu’elle parfume l’huile, cuire la garniture puis garder les haricots encore croquants.', diet: 'pescetarian', allergens: ['Poisson'], cookTime: 15,
    variants: makeVariants([
      ['moo', 'porc', 'หมู', 'mu', 'porc'], ['kai', 'poulet', 'ไก่', 'kai', 'poulet'],
      ['nuea', 'bœuf', 'เนื้อ', 'nuea', 'bœuf'], ['moo-krop', 'porc croustillant', 'หมูกรอบ', 'mu krop', 'porc croustillant'],
      ['pla-duk', 'poisson-chat frit', 'ปลาดุก', 'pla duk', 'poisson-chat frit'], ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'],
      ['pla-muek', 'calamar', 'ปลาหมึก', 'pla muek', 'calamar'], ['khai-khem', 'œuf salé', 'ไข่เค็ม', 'khai khem', 'œuf salé', 4, 'pièces'],
      ['taohu', 'tofu', 'เต้าหู้', 'taohu', 'tofu ferme'], ['het', 'champignons', 'เห็ด', 'het', 'champignons'],
    ]),
  }),
  compactFamily({
    key: 'pad-pak-ruam', title: 'Pad pak ruam croquant', nativeTitle: 'ผัดผักรวม', romanizedTitle: 'phat phak ruam', category: 'Légumes sautés', mealType: 'lunch', region: 'Toute la Thaïlande', style: 'Cuisine familiale',
    context: 'Cette poêlée familiale adapte les légumes disponibles mais respecte un ordre de cuisson qui garde couleurs et croquant.',
    baseIngredients: ingredients(['brocoli', 260, 'g'], ['carottes', 180, 'g'], ['chou chinois', 280, 'g'], ['maïs miniature', 160, 'g'], ['ail', 28, 'g'], ['sauce soja', 35, 'ml']),
    technique: 'Sauter l’ail puis introduire les légumes du plus ferme au plus tendre avant d’ajouter la garniture cuite.', allergens: ['Soja'], cookTime: 12, baseCalories: 205, batchable: false,
    variants: makeVariants([
      ['kai', 'poulet', 'ไก่', 'kai', 'poulet'], ['moo', 'porc', 'หมู', 'mu', 'porc'],
      ['nuea', 'bœuf', 'เนื้อ', 'nuea', 'bœuf'], ['kung', 'crevettes', 'กุ้ง', 'kung', 'crevettes'],
      ['pla-muek', 'calamar', 'ปลาหมึก', 'pla muek', 'calamar'], ['thale', 'fruits de mer', 'ทะเล', 'thale', 'fruits de mer'],
      ['khai', 'œuf brouillé', 'ไข่', 'khai', 'œufs', 4, 'pièces'], ['taohu', 'tofu', 'เต้าหู้', 'taohu', 'tofu ferme'],
      ['het-ruam', 'champignons variés', 'เห็ดรวม', 'het ruam', 'champignons variés'], ['met-mamuang', 'noix de cajou', 'เม็ดมะม่วง', 'met mamuang', 'noix de cajou'],
    ]),
  }),
]

const allFamilies = [...breakfastFamilies, ...lunchFamilies]

const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const slugify = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/œ/g, 'oe')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

const dietRank: Record<DietLevel, number> = { vegan: 0, vegetarian: 1, pescetarian: 2, omnivore: 3 }

const dietaryLabels = (familyDiet: DietLevel, variantDiet: DietLevel): string[] => {
  const level = dietRank[familyDiet] >= dietRank[variantDiet] ? familyDiet : variantDiet
  if (level === 'vegan') return ['Végétalien', 'Végétarien', 'Pescétarien']
  if (level === 'vegetarian') return ['Végétarien', 'Pescétarien']
  if (level === 'pescetarian') return ['Pescétarien']
  return ['Omnivore']
}

const mealTag: Record<CoreMeal, string> = {
  breakfast: 'petit-déjeuner',
  lunch: 'déjeuner',
  dinner: 'dîner',
}

const buildRecipe = (spec: ThaiFamily, selected: ThaiVariant, index: number): ThaiRecipe => {
  const number = String(index + 1).padStart(3, '0')
  const title = `${spec.title} — ${selected.title}`
  const steps = [
    selected.action,
    `${spec.miseEnPlace} Ranger chaque élément dans l’ordre exact où il rejoindra la cuisson.`,
    `${spec.technique} Ajuster la chaleur à chaque ajout pour préserver la texture de tous les ingrédients.`,
    'Goûter avant le dressage et corriger séparément le salé, l’acide, le doux puis le pimenté sans masquer les aromates.',
    `${spec.service} Apporter immédiatement à table afin de conserver les contrastes de température et de texture.`,
  ]

  return {
    id: `th-${number}-${spec.key}-${selected.key}`,
    slug: `th-${slugify(title)}`,
    country: 'TH',
    region: spec.region,
    style: spec.style,
    role: spec.role,
    familyKey: `th-${spec.key}`,
    title,
    nativeTitle: `${spec.nativeTitle} · ${selected.nativeTitle}`,
    romanizedTitle: `${spec.romanizedTitle} — ${selected.romanizedTitle}`,
    description: `${spec.description} Dans cette variante, ${selected.title} apporte une identité distincte tout en respectant la technique du plat.`,
    culturalNote: spec.culturalNote,
    category: spec.category,
    mealTypes: [spec.mealType],
    prepTime: spec.prepTime,
    cookTime: spec.cookTime,
    totalTime: spec.prepTime + spec.cookTime,
    difficulty: spec.difficulty,
    budget: spec.budget,
    servings: 4,
    ingredients: [...spec.baseIngredients, ...selected.ingredients].map((item) => ({ ...item })),
    steps,
    tags: unique(['Thaïlande', mealTag[spec.mealType], spec.region, spec.style, spec.category.toLowerCase(), selected.mainIngredient]),
    dietary: dietaryLabels(spec.diet, selected.diet),
    allergens: unique([...spec.allergens, ...selected.allergens]),
    season: spec.season,
    mainIngredient: selected.mainIngredient,
    calories: Math.round(spec.baseCalories + selected.calories),
    protein: Math.max(1, Math.round(spec.baseProtein + selected.protein)),
    familyScore: Math.max(4.2, Math.round((spec.familyScore - (index % 4) * 0.05) * 10) / 10),
    batchable: spec.batchable,
    bentoSafe: spec.mealType === 'lunch' && spec.role !== 'Soupe',
    leftoverFriendly: spec.leftoverFriendly,
    tip: spec.tip,
    storage: spec.storage,
    emoji: spec.emoji,
    palette: [...spec.palette],
  }
}

/**
 * Première moitié stable du catalogue thaïlandais :
 * 20 familles de petits-déjeuners + 20 familles de déjeuners, 10 variantes chacune.
 */
export const thaiBreakfastLunchRecipes: Recipe[] = allFamilies.flatMap((spec, familyIndex) =>
  spec.variants.map((selected, variantIndex) => buildRecipe(spec, selected, familyIndex * 10 + variantIndex)),
)

/** Requêtes Wikimedia explicites, une entrée par famille publiée dans ce module. */
export const thaiBreakfastLunchPhotoQueries = {
  'th-jok': ['intitle:"โจ๊กหมูสามย่าน"', 'Thai jok rice porridge', 'โจ๊กหมู', 'jok Thailand breakfast'],
  'th-khao-tom': ['intitle:"Khao tom pla"', 'Thai khao tom rice soup', 'ข้าวต้มกุ้ง', 'khao tom Thailand'],
  'th-khai-kratha': ['intitle:"Khai dao"', 'Thai pan fried eggs', 'khai kratha Thai pan eggs', 'ไข่กระทะ', 'Thai breakfast pan eggs'],
  'th-moo-ping': ['Thai pork skewers', 'moo ping sticky rice', 'หมูปิ้งข้าวเหนียว', 'Thai grilled pork skewers breakfast'],
  'th-patongo': ['pathongko Thailand', 'ปาท่องโก๋', 'Thai fried dough breakfast'],
  'th-khao-khai-jiao': ['khao khai jiao', 'ข้าวไข่เจียว', 'Thai omelette rice'],
  'th-khao-man-gai': ['khao man gai Thailand', 'ข้าวมันไก่', 'Thai Hainanese chicken rice'],
  'th-khanom-chin-nam-ya': ['khanom chin nam ya', 'ขนมจีนน้ำยา', 'Thai rice noodles curry'],
  'th-khao-rad-kaeng': ['khao rat kaeng', 'Thai curry rice street food', 'khao rad kaeng Thailand', 'ข้าวราดแกง', 'Thai rice curry stall'],
  'th-kuai-tiao-ruea': ['boat noodles Thailand', 'ก๋วยเตี๋ยวเรือ', 'kuai tiao ruea'],
  'th-tom-lueat-mu': ['intitle:"Pork intestine with blood cake soup"', 'tom lueat mu soup', 'ต้มเลือดหมู', 'Thai pork blood soup'],
  'th-khao-mok': ['Thai khao mok gai', 'ข้าวหมกไก่', 'Thai Muslim yellow rice'],
  'th-khao-kha-mu': ['khao kha mu', 'ข้าวขาหมู', 'Thai braised pork leg rice'],
  'th-kuai-chap': ['kuai chap Thailand', 'กวยจั๊บ', 'Thai rolled rice noodle soup'],
  'th-rat-na': ['intitle:"Kuai-tiao rat na mu"', 'rat na noodles Thailand', 'ราดหน้า', 'Thai noodles gravy'],
  'th-khao-pad-chao': ['intitle:"Khao phat"', 'Thai fried rice breakfast', 'ข้าวผัด', 'khao pad Thailand'],
  'th-sai-ua-set': ['sai ua Chiang Mai', 'ไส้อั่ว', 'Northern Thai sausage sticky rice'],
  'th-nam-phrik-ong-set': ['nam phrik ong', 'น้ำพริกอ่อง', 'Northern Thai tomato chili dip'],
  'th-kai-yang-set': ['Isan gai yang sticky rice', 'ไก่ย่างข้าวเหนียว', 'Thai grilled chicken'],
  'th-khao-yam': ['intitle:"Khao yam"', 'Thai rice salad khao yam', 'khao yam Southern Thailand', 'ข้าวยำ', 'Thai herb rice salad'],
  'th-pad-kra-pao': ['pad kra pao Thailand', 'ผัดกะเพรา', 'Thai holy basil stir fry'],
  'th-pad-thai': ['pad thai Thailand', 'ผัดไทย', 'Thai tamarind noodles'],
  'th-pad-see-ew': ['pad see ew Thailand', 'ผัดซีอิ๊ว', 'Thai soy sauce noodles'],
  'th-khao-pad': ['khao pad Thailand', 'ข้าวผัดปู', 'Thai fried rice'],
  'th-khao-soi': ['khao soi Chiang Mai', 'ข้าวซอย', 'Northern Thai curry noodles'],
  'th-som-tam': ['som tam Thailand', 'ส้มตำไทย', 'Thai green papaya salad'],
  'th-larb': ['Isan larb Thailand', 'ลาบหมู', 'Thai minced meat herb salad'],
  'th-nam-tok': ['intitle:"Nam tok kor moo yang"', 'nam tok moo Thailand', 'น้ำตกหมู', 'Thai grilled meat salad'],
  'th-yam-woon-sen': ['yam woon sen', 'ยำวุ้นเส้น', 'Thai glass noodle salad'],
  'th-yam-mamuang': ['yam mamuang Thailand', 'ยำมะม่วง', 'Thai green mango salad'],
  'th-kuai-tiao-khua': ['kuai tiao khua kai', 'ก๋วยเตี๋ยวคั่วไก่', 'Bangkok fried wide noodles'],
  'th-kuai-tiao-tom-yum': ['Thai tom yum noodles', 'ก๋วยเตี๋ยวต้มยำ', 'kuai tiao tom yum'],
  'th-bami-haeng': ['intitle:"Bami haeng"', 'bami haeng Thailand', 'บะหมี่แห้งหมูแดง', 'Thai dry egg noodles'],
  'th-suki-haeng': ['intitle:"Thai Suki of MK Restaurant"', 'intitle:"2019 02 Suki street food Korat"', 'Thai suki food', 'Thai hot pot', 'Thai suki haeng', 'สุกี้แห้ง', 'Thai dry sukiyaki noodles'],
  'th-hoi-thot': ['Thai oyster omelette', 'hoi tod food', 'Thai mussel pancake', 'hoi thot Thailand', 'หอยทอด'],
  'th-khao-kluk-kapi': ['khao kluk kapi', 'ข้าวคลุกกะปิ', 'Thai shrimp paste rice'],
  'th-khao-moo-daeng': ['intitle:"Khao mu daeng"', 'khao moo daeng', 'ข้าวหมูแดง', 'Thai red pork rice'],
  'th-kai-pad-met-mamuang': ['gai pad med mamuang', 'ไก่ผัดเม็ดมะม่วง', 'Thai cashew chicken'],
  'th-pad-prik-khing': ['pad prik khing Thailand', 'ผัดพริกขิง', 'Thai dry red curry stir fry'],
  'th-pad-pak-ruam': ['pad pak ruam Thailand', 'ผัดผักรวม', 'Thai mixed vegetable stir fry'],
} as const satisfies Record<string, readonly string[]>

const ids = thaiBreakfastLunchRecipes.map((recipe) => recipe.id)
const slugs = thaiBreakfastLunchRecipes.map((recipe) => recipe.slug)
const titles = thaiBreakfastLunchRecipes.map((recipe) => recipe.title)
const nativeTitles = thaiBreakfastLunchRecipes.map((recipe) => recipe.nativeTitle)
const romanizedTitles = thaiBreakfastLunchRecipes.map((recipe) => recipe.romanizedTitle)
const photoFamilyKeys = Object.keys(thaiBreakfastLunchPhotoQueries)

if (breakfastFamilies.length !== 20 || lunchFamilies.length !== 20 || allFamilies.some((spec) => spec.variants.length !== 10)) {
  throw new Error('Le catalogue thaï petit-déjeuner/déjeuner exige 40 familles de 10 variantes.')
}

if (thaiBreakfastLunchRecipes.length !== 400
  || thaiBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes.includes('breakfast')).length !== 200
  || thaiBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes.includes('lunch')).length !== 200) {
  throw new Error('Le catalogue thaï partiel doit contenir exactement 200 petits-déjeuners et 200 déjeuners.')
}

if (!ids[0]?.startsWith('th-001-') || !ids[399]?.startsWith('th-400-')) {
  throw new Error('Les identifiants thaïlandais partiels doivent couvrir la plage stable th-001 à th-400.')
}

for (const values of [ids, slugs, titles, nativeTitles, romanizedTitles]) {
  if (new Set(values).size !== thaiBreakfastLunchRecipes.length) {
    throw new Error('Identifiants, slugs et titres thaïlandais doivent être uniques.')
  }
}

if (thaiBreakfastLunchRecipes.some((recipe) => recipe.country !== 'TH'
  || recipe.description.length <= 80
  || recipe.culturalNote.length <= 80
  || recipe.ingredients.length < 6
  || recipe.ingredients.some((item) => item.quantity === null || item.quantity <= 0)
  || recipe.steps.length < 5
  || recipe.steps.some((step) => step.length <= 25))) {
  throw new Error('Une recette thaïlandaise partielle ne respecte pas les invariants de contenu.')
}

if (photoFamilyKeys.length !== 40
  || allFamilies.some((spec) => !thaiBreakfastLunchPhotoQueries[`th-${spec.key}` as keyof typeof thaiBreakfastLunchPhotoQueries])) {
  throw new Error('Les 40 familles thaïlandaises partielles doivent avoir des requêtes photo explicites.')
}
