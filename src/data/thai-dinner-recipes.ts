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
]

interface DinnerVariant {
  key: string
  label: string
  nativeTitle: string
  romanizedTitle: string
  mainIngredient: string
  ingredient: Ingredient
  action: string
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
  miseEnPlace: string
  technique: string
  finish: string
  service: string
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

type FamilyInput = Omit<DinnerFamily,
  | 'role'
  | 'prepTime'
  | 'cookTime'
  | 'difficulty'
  | 'budget'
  | 'servings'
  | 'baseCalories'
  | 'baseProtein'
  | 'diet'
  | 'allergens'
  | 'season'
  | 'familyScore'
  | 'batchable'
  | 'bentoSafe'
  | 'leftoverFriendly'
  | 'tags'
  | 'emoji'
  | 'palette'
> & Partial<Pick<DinnerFamily,
  | 'role'
  | 'prepTime'
  | 'cookTime'
  | 'difficulty'
  | 'budget'
  | 'servings'
  | 'baseCalories'
  | 'baseProtein'
  | 'diet'
  | 'allergens'
  | 'season'
  | 'familyScore'
  | 'batchable'
  | 'bentoSafe'
  | 'leftoverFriendly'
  | 'tags'
  | 'emoji'
  | 'palette'
>>

const ingredient = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
})

const ingredients = (...values: IngredientInput[]): Ingredient[] =>
  values.map(([item, quantity, unit, note]) => ingredient(item, quantity, unit, note))

const makeVariants = (values: readonly VariantInput[]): readonly DinnerVariant[] => values.map(([
  key, label, nativeTitle, romanizedTitle, mainIngredient, quantity, unit, diet, allergens, calories, protein,
]) => ({
  key,
  label,
  nativeTitle,
  romanizedTitle,
  mainIngredient,
  ingredient: ingredient(mainIngredient, quantity, unit),
  action: 'Préparer ' + mainIngredient + ' selon sa texture, le portionner régulièrement puis le réserver séparément jusqu’à son ajout.',
  diet,
  allergens: [...allergens],
  calories,
  protein,
}))

const family = (value: FamilyInput): DinnerFamily => ({
  role: 'Repas complet',
  prepTime: 22,
  cookTime: 28,
  difficulty: 'Facile',
  budget: 'Moyen',
  servings: 4,
  baseCalories: 260,
  baseProtein: 6,
  diet: 'vegan',
  allergens: [],
  season: 'Toute l’année',
  familyScore: 4.7,
  batchable: true,
  bentoSafe: false,
  leftoverFriendly: true,
  tags: [],
  emoji: '🍛',
  palette: ['#D98B2B', '#315F50'],
  ...value,
})

const curryVariants = makeVariants([
  ['kai-ban', 'au poulet fermier', 'ไก่บ้าน', 'kai ban', 'cuisses de poulet', 650, 'g', 'omnivore', [], 225, 31],
  ['nuea', 'au bœuf tendre', 'เนื้อวัว', 'nuea wua', 'bœuf à mijoter', 620, 'g', 'omnivore', [], 260, 34],
  ['mu', 'au porc fondant', 'หมู', 'mu', 'échine de porc', 620, 'g', 'omnivore', [], 245, 32],
  ['pet', 'au canard rôti', 'เป็ดย่าง', 'pet yang', 'canard rôti', 620, 'g', 'omnivore', [], 285, 29],
  ['kung', 'aux crevettes', 'กุ้ง', 'kung', 'crevettes décortiquées', 520, 'g', 'pescetarian', ['Crustacés'], 150, 27],
  ['pla', 'au poisson ferme', 'ปลา', 'pla', 'filets de poisson blanc', 600, 'g', 'pescetarian', ['Poisson'], 145, 30],
  ['taohu', 'au tofu doré', 'เต้าหู้', 'taohu', 'tofu ferme', 520, 'g', 'vegan', ['Soja'], 160, 18],
  ['het', 'aux champignons', 'เห็ดรวม', 'het ruam', 'champignons variés', 520, 'g', 'vegan', [], 85, 8],
  ['khanun-on', 'au jacquier jeune', 'ขนุนอ่อน', 'khanun on', 'jacquier jeune', 560, 'g', 'vegan', [], 125, 5],
  ['phak-ruam', 'aux légumes de saison', 'ผักรวม', 'phak ruam', 'légumes thaïlandais variés', 650, 'g', 'vegan', [], 105, 7],
])

const massamanVariants = makeVariants([
  ['kai', 'au poulet', 'ไก่', 'kai', 'cuisses de poulet', 700, 'g', 'omnivore', [], 240, 32],
  ['nuea', 'au bœuf', 'เนื้อ', 'nuea', 'paleron de bœuf', 680, 'g', 'omnivore', [], 285, 35],
  ['kaem-wua', 'à la joue de bœuf', 'แก้มวัว', 'kaem wua', 'joue de bœuf', 680, 'g', 'omnivore', [], 275, 34],
  ['kae', 'à l’agneau', 'แกะ', 'kae', 'épaule d’agneau', 680, 'g', 'omnivore', [], 295, 32],
  ['phae', 'à la chèvre', 'แพะ', 'phae', 'épaule de chèvre', 680, 'g', 'omnivore', [], 260, 33],
  ['pet', 'au canard', 'เป็ด', 'pet', 'cuisses de canard', 680, 'g', 'omnivore', [], 300, 30],
  ['taohu', 'au tofu', 'เต้าหู้', 'taohu', 'tofu ferme', 540, 'g', 'vegan', ['Soja'], 165, 18],
  ['khanun', 'au jacquier jeune', 'ขนุนอ่อน', 'khanun on', 'jacquier jeune', 580, 'g', 'vegan', [], 130, 5],
  ['het', 'aux pleurotes', 'เห็ดนางฟ้า', 'het nang fa', 'pleurotes', 560, 'g', 'vegan', [], 90, 9],
  ['thua-luk-kai', 'aux pois chiches', 'ถั่วลูกไก่', 'thua luk kai', 'pois chiches cuits', 620, 'g', 'vegan', [], 220, 13],
])

const soupVariants = makeVariants([
  ['kai', 'au poulet', 'ไก่', 'kai', 'blancs de poulet', 560, 'g', 'omnivore', [], 185, 34],
  ['kung', 'aux crevettes', 'กุ้ง', 'kung', 'crevettes décortiquées', 500, 'g', 'pescetarian', ['Crustacés'], 145, 27],
  ['pla', 'au poisson', 'ปลา', 'pla', 'poisson blanc', 560, 'g', 'pescetarian', ['Poisson'], 135, 29],
  ['pla-muek', 'au calamar', 'ปลาหมึก', 'pla muek', 'calamar nettoyé', 540, 'g', 'pescetarian', ['Mollusques'], 130, 25],
  ['hoi', 'aux moules', 'หอยแมลงภู่', 'hoi malaeng phu', 'moules décoquillées', 520, 'g', 'pescetarian', ['Mollusques'], 125, 24],
  ['mu', 'au porc', 'หมู', 'mu', 'filet de porc', 560, 'g', 'omnivore', [], 205, 33],
  ['taohu', 'au tofu soyeux', 'เต้าหู้อ่อน', 'taohu on', 'tofu soyeux', 560, 'g', 'vegan', ['Soja'], 135, 15],
  ['het-fang', 'aux champignons de paille', 'เห็ดฟาง', 'het fang', 'champignons de paille', 520, 'g', 'vegan', [], 75, 7],
  ['khanun', 'au jacquier jeune', 'ขนุนอ่อน', 'khanun on', 'jacquier jeune', 560, 'g', 'vegan', [], 120, 5],
  ['phak-ruam', 'aux légumes croquants', 'ผักรวม', 'phak ruam', 'légumes variés', 650, 'g', 'vegan', [], 95, 7],
])

const wokVariants = makeVariants([
  ['moo-sap', 'au porc haché', 'หมูสับ', 'mu sap', 'porc haché', 560, 'g', 'omnivore', [], 235, 31],
  ['kai-sap', 'au poulet haché', 'ไก่สับ', 'kai sap', 'poulet haché', 560, 'g', 'omnivore', [], 195, 33],
  ['nuea-sap', 'au bœuf haché', 'เนื้อสับ', 'nuea sap', 'bœuf haché', 560, 'g', 'omnivore', [], 250, 32],
  ['pet-sap', 'au canard haché', 'เป็ดสับ', 'pet sap', 'canard haché', 560, 'g', 'omnivore', [], 275, 29],
  ['kung', 'aux crevettes', 'กุ้ง', 'kung', 'crevettes décortiquées', 500, 'g', 'pescetarian', ['Crustacés'], 145, 27],
  ['pla-muek', 'au calamar', 'ปลาหมึก', 'pla muek', 'calamar', 520, 'g', 'pescetarian', ['Mollusques'], 130, 25],
  ['taohu', 'au tofu émietté', 'เต้าหู้', 'taohu', 'tofu ferme', 520, 'g', 'vegan', ['Soja'], 160, 18],
  ['het', 'aux champignons', 'เห็ดรวม', 'het ruam', 'champignons variés', 520, 'g', 'vegan', [], 80, 8],
  ['khanun', 'au jacquier jeune', 'ขนุนอ่อน', 'khanun on', 'jacquier jeune', 550, 'g', 'vegan', [], 120, 5],
  ['phak-ruam', 'aux légumes', 'ผักรวม', 'phak ruam', 'légumes variés', 620, 'g', 'vegan', [], 95, 7],
])

const northernVariants = makeVariants([
  ['moo-sam-chan', 'à la poitrine de porc', 'หมูสามชั้น', 'mu sam chan', 'poitrine de porc', 650, 'g', 'omnivore', [], 310, 27],
  ['si-khrong-mu', 'aux travers de porc', 'ซี่โครงหมู', 'si khrong mu', 'travers de porc', 720, 'g', 'omnivore', [], 295, 30],
  ['kai', 'au poulet', 'ไก่', 'kai', 'cuisses de poulet', 680, 'g', 'omnivore', [], 225, 31],
  ['nuea', 'au bœuf', 'เนื้อ', 'nuea', 'bœuf à braiser', 650, 'g', 'omnivore', [], 275, 34],
  ['pet', 'au canard', 'เป็ด', 'pet', 'cuisses de canard', 680, 'g', 'omnivore', [], 295, 29],
  ['pla', 'au poisson de rivière', 'ปลาแม่น้ำ', 'pla mae nam', 'poisson de rivière', 620, 'g', 'pescetarian', ['Poisson'], 155, 30],
  ['taohu', 'au tofu ferme', 'เต้าหู้', 'taohu', 'tofu ferme', 540, 'g', 'vegan', ['Soja'], 160, 18],
  ['khanun', 'au jacquier jeune', 'ขนุนอ่อน', 'khanun on', 'jacquier jeune', 580, 'g', 'vegan', [], 125, 5],
  ['het-hom', 'aux shiitakés', 'เห็ดหอม', 'het hom', 'champignons shiitakés', 520, 'g', 'vegan', [], 90, 9],
  ['no-mai', 'aux pousses de bambou', 'หน่อไม้', 'no mai', 'pousses de bambou', 600, 'g', 'vegan', [], 80, 6],
])

const mincedVariants = makeVariants([
  ['moo', 'au porc', 'หมู', 'mu', 'porc haché', 560, 'g', 'omnivore', [], 235, 31],
  ['kai', 'au poulet', 'ไก่', 'kai', 'poulet haché', 560, 'g', 'omnivore', [], 195, 33],
  ['nuea', 'au bœuf', 'เนื้อ', 'nuea', 'bœuf haché', 560, 'g', 'omnivore', [], 250, 32],
  ['pet', 'au canard', 'เป็ด', 'pet', 'canard haché', 560, 'g', 'omnivore', [], 275, 29],
  ['pla-duk', 'au poisson-chat grillé', 'ปลาดุก', 'pla duk', 'poisson-chat grillé', 540, 'g', 'pescetarian', ['Poisson'], 175, 29],
  ['taohu', 'au tofu émietté', 'เต้าหู้', 'taohu', 'tofu ferme émietté', 520, 'g', 'vegan', ['Soja'], 160, 18],
  ['het', 'aux champignons hachés', 'เห็ด', 'het', 'champignons hachés', 540, 'g', 'vegan', [], 85, 9],
  ['khanun', 'au jacquier effiloché', 'ขนุน', 'khanun', 'jacquier jeune effiloché', 560, 'g', 'vegan', [], 120, 5],
  ['hua-pli', 'à la fleur de bananier', 'หัวปลี', 'hua pli', 'fleur de bananier', 520, 'g', 'vegan', [], 95, 6],
  ['no-mai', 'aux pousses de bambou', 'หน่อไม้', 'no mai', 'pousses de bambou hachées', 560, 'g', 'vegan', [], 80, 6],
])

const grilledVariants = makeVariants([
  ['kai-yang', 'au poulet grillé', 'ไก่ย่าง', 'kai yang', 'poulet grillé', 720, 'g', 'omnivore', [], 240, 38],
  ['kho-mu-yang', 'au cou de porc grillé', 'คอหมูย่าง', 'kho mu yang', 'échine de porc grillée', 650, 'g', 'omnivore', [], 285, 33],
  ['nuea-yang', 'au bœuf grillé', 'เนื้อย่าง', 'nuea yang', 'bœuf grillé', 620, 'g', 'omnivore', [], 260, 36],
  ['pet-yang', 'au canard grillé', 'เป็ดย่าง', 'pet yang', 'canard grillé', 650, 'g', 'omnivore', [], 290, 31],
  ['pla-duk-yang', 'au poisson-chat grillé', 'ปลาดุกย่าง', 'pla duk yang', 'poisson-chat grillé', 620, 'g', 'pescetarian', ['Poisson'], 180, 31],
  ['pla-chon-yang', 'au poisson serpent grillé', 'ปลาช่อนย่าง', 'pla chon yang', 'poisson serpent grillé', 620, 'g', 'pescetarian', ['Poisson'], 170, 32],
  ['taohu-yang', 'au tofu grillé', 'เต้าหู้ย่าง', 'taohu yang', 'tofu ferme grillé', 540, 'g', 'vegan', ['Soja'], 165, 18],
  ['het-yang', 'aux pleurotes grillés', 'เห็ดย่าง', 'het yang', 'pleurotes grillés', 560, 'g', 'vegan', [], 90, 9],
  ['makhuea-yang', 'aux aubergines grillées', 'มะเขือย่าง', 'makhuea yang', 'aubergines thaïes grillées', 620, 'g', 'vegan', [], 105, 6],
  ['khanun-yang', 'au jacquier grillé', 'ขนุนย่าง', 'khanun yang', 'jacquier jeune grillé', 580, 'g', 'vegan', [], 130, 5],
])

const isaanStewVariants = makeVariants([
  ['kai-ban', 'au poulet fermier', 'ไก่บ้าน', 'kai ban', 'poulet fermier', 700, 'g', 'omnivore', [], 230, 34],
  ['si-khrong-mu', 'aux travers de porc', 'ซี่โครงหมู', 'si khrong mu', 'travers de porc', 720, 'g', 'omnivore', [], 290, 31],
  ['nuea', 'au bœuf', 'เนื้อ', 'nuea', 'bœuf à mijoter', 650, 'g', 'omnivore', [], 270, 35],
  ['pla-duk', 'au poisson-chat', 'ปลาดุก', 'pla duk', 'poisson-chat', 620, 'g', 'pescetarian', ['Poisson'], 175, 31],
  ['kop', 'aux cuisses de grenouille', 'กบ', 'kop', 'cuisses de grenouille', 560, 'g', 'omnivore', [], 145, 28],
  ['het', 'aux champignons sauvages', 'เห็ดป่า', 'het pa', 'champignons sauvages', 540, 'g', 'vegan', [], 85, 9],
  ['no-mai', 'aux pousses de bambou', 'หน่อไม้', 'no mai', 'pousses de bambou', 620, 'g', 'vegan', [], 80, 6],
  ['fak-thong', 'à la courge', 'ฟักทอง', 'fak thong', 'courge thaïlandaise', 650, 'g', 'vegan', [], 120, 6],
  ['taohu', 'au tofu', 'เต้าหู้', 'taohu', 'tofu ferme', 540, 'g', 'vegan', ['Soja'], 160, 18],
  ['phak-wan', 'aux légumes et herbes', 'ผักหวาน', 'phak wan', 'légumes et herbes isan', 650, 'g', 'vegan', [], 95, 7],
])

const southernVariants = makeVariants([
  ['mu', 'au porc', 'หมู', 'mu', 'échine de porc', 620, 'g', 'omnivore', [], 245, 32],
  ['kai', 'au poulet', 'ไก่', 'kai', 'cuisses de poulet', 650, 'g', 'omnivore', [], 225, 31],
  ['nuea', 'au bœuf', 'เนื้อ', 'nuea', 'bœuf à mijoter', 620, 'g', 'omnivore', [], 265, 34],
  ['pla', 'au poisson', 'ปลา', 'pla', 'poisson blanc ferme', 600, 'g', 'pescetarian', ['Poisson'], 145, 30],
  ['kung', 'aux crevettes', 'กุ้ง', 'kung', 'crevettes décortiquées', 520, 'g', 'pescetarian', ['Crustacés'], 150, 27],
  ['pu', 'au crabe', 'ปู', 'pu', 'chair de crabe', 500, 'g', 'pescetarian', ['Crustacés'], 135, 25],
  ['pla-muek', 'au calamar', 'ปลาหมึก', 'pla muek', 'calamar nettoyé', 540, 'g', 'pescetarian', ['Mollusques'], 130, 25],
  ['hoi', 'aux moules', 'หอยแมลงภู่', 'hoi malaeng phu', 'moules décoquillées', 520, 'g', 'pescetarian', ['Mollusques'], 125, 24],
  ['khanun', 'au jacquier jeune', 'ขนุนอ่อน', 'khanun on', 'jacquier jeune', 580, 'g', 'vegan', [], 125, 5],
  ['het', 'aux champignons', 'เห็ดรวม', 'het ruam', 'champignons variés', 540, 'g', 'vegan', [], 85, 9],
])

const saiUaVariants = makeVariants([
  ['takhrai', 'très citronnelle', 'ตะไคร้', 'takhrai', 'citronnelle fraîche', 70, 'g', 'vegan', [], 20, 1],
  ['bai-makrut', 'aux feuilles de combava', 'ใบมะกรูด', 'bai makrut', 'feuilles de combava', 12, 'pièces', 'vegan', [], 8, 1],
  ['kha', 'au galanga', 'ข่า', 'kha', 'galanga frais', 55, 'g', 'vegan', [], 18, 1],
  ['khamin', 'au curcuma frais', 'ขมิ้น', 'khamin', 'curcuma frais', 45, 'g', 'vegan', [], 15, 1],
  ['phrik-haeng', 'au piment séché', 'พริกแห้ง', 'phrik haeng', 'piments rouges séchés', 28, 'g', 'vegan', [], 12, 1],
  ['makhwaen', 'au poivre makhwaen', 'มะแขว่น', 'makhwaen', 'poivre makhwaen', 14, 'g', 'vegan', [], 6, 1],
  ['hom-daeng', 'aux échalotes', 'หอมแดง', 'hom daeng', 'échalotes', 120, 'g', 'vegan', [], 45, 1],
  ['krathiam', 'à l’ail', 'กระเทียม', 'krathiam', 'ail thaï', 75, 'g', 'vegan', [], 30, 1],
  ['phak-chi', 'aux racines de coriandre', 'รากผักชี', 'rak phak chi', 'racines de coriandre', 45, 'g', 'vegan', [], 12, 1],
  ['makham', 'au tamarin', 'มะขาม', 'makham', 'pulpe de tamarin', 65, 'g', 'vegan', [], 35, 1],
])

const khaoYamVariants = makeVariants([
  ['budu', 'à la sauce budu', 'น้ำบูดู', 'nam budu', 'sauce budu', 90, 'ml', 'pescetarian', ['Poisson'], 45, 4],
  ['pla-yang', 'au poisson grillé', 'ปลาย่าง', 'pla yang', 'poisson grillé émietté', 360, 'g', 'pescetarian', ['Poisson'], 155, 27],
  ['kung-haeng', 'aux crevettes séchées', 'กุ้งแห้ง', 'kung haeng', 'crevettes séchées', 120, 'g', 'pescetarian', ['Crustacés'], 120, 22],
  ['pu', 'au crabe', 'ปู', 'pu', 'chair de crabe', 360, 'g', 'pescetarian', ['Crustacés'], 130, 24],
  ['khai-foi', 'aux rubans d’omelette', 'ไข่ฝอย', 'khai foi', 'œufs', 6, 'pièces', 'vegetarian', ['Œuf'], 170, 15],
  ['taohu-yang', 'au tofu grillé', 'เต้าหู้ย่าง', 'taohu yang', 'tofu grillé', 420, 'g', 'vegan', ['Soja'], 155, 18],
  ['khanun', 'au jacquier', 'ขนุน', 'khanun', 'jacquier jeune', 480, 'g', 'vegan', [], 120, 5],
  ['som-o', 'au pomelo', 'ส้มโอ', 'som o', 'pomelo', 420, 'g', 'vegan', [], 85, 3],
  ['sapparot', 'à l’ananas', 'สับปะรด', 'sapparot', 'ananas frais', 420, 'g', 'vegan', [], 95, 2],
  ['dok-an-chan', 'au riz bleu', 'ดอกอัญชัน', 'dok anchan', 'fleurs de pois bleu', 20, 'g', 'vegan', [], 5, 1],
])

const fishVariants = makeVariants([
  ['kaphong', 'au bar', 'ปลากะพง', 'pla kaphong', 'bar entier vidé', 1100, 'g', 'pescetarian', ['Poisson'], 220, 38],
  ['thu', 'au maquereau', 'ปลาทู', 'pla thu', 'maquereaux entiers', 1000, 'g', 'pescetarian', ['Poisson'], 250, 36],
  ['daeng', 'au vivaneau rouge', 'ปลาแดง', 'pla daeng', 'vivaneau rouge entier', 1100, 'g', 'pescetarian', ['Poisson'], 225, 39],
  ['chame', 'à la dorade', 'ปลาจาระเม็ด', 'pla charamet', 'dorade entière', 1100, 'g', 'pescetarian', ['Poisson'], 235, 38],
  ['kao', 'au mérou', 'ปลาเก๋า', 'pla kao', 'mérou entier', 1100, 'g', 'pescetarian', ['Poisson'], 215, 40],
  ['nin', 'au tilapia', 'ปลานิล', 'pla nin', 'tilapia entier', 1100, 'g', 'pescetarian', ['Poisson'], 220, 39],
  ['chalong', 'au pomfret', 'ปลาจะละเม็ด', 'pla chalamet', 'pomfret entier', 1000, 'g', 'pescetarian', ['Poisson'], 245, 36],
  ['kabok', 'au mulet', 'ปลากระบอก', 'pla krabok', 'mulet entier', 1100, 'g', 'pescetarian', ['Poisson'], 230, 38],
  ['sai', 'au threadfin', 'ปลาทรายแดง', 'pla sai daeng', 'threadfin entier', 1000, 'g', 'pescetarian', ['Poisson'], 220, 37],
  ['sardin', 'aux sardines', 'ปลาซาร์ดีน', 'pla sadin', 'sardines entières', 1000, 'g', 'pescetarian', ['Poisson'], 255, 35],
])

const dinnerFamilies: DinnerFamily[] = [
  family({
    key: 'kaeng-khiao-wan',
    title: 'Kaeng khiao wan, curry vert',
    nativeTitle: 'แกงเขียวหวาน',
    romanizedTitle: 'kaeng khiao wan',
    description: 'Un curry vert central onctueux où lait de coco, basilic thaï et aubergines composent un dîner vif, parfumé et généreux.',
    culturalNote: 'Dans le Centre, ce curry accompagne volontiers le riz jasmin ou les nouilles khanom chin; sa douceur coco équilibre une pâte aromatique fraîche.',
    category: 'Currys au lait de coco',
    region: 'Centre de la Thaïlande',
    style: 'Thaï central',
    variants: curryVariants,
    baseIngredients: ingredients(
      ['lait de coco', 700, 'ml'], ['pâte de curry vert', 90, 'g'], ['aubergines thaïes', 360, 'g'],
      ['basilic thaï', 35, 'g'], ['feuilles de combava', 8, 'pièces'], ['sauce poisson', 35, 'ml'], ['sucre de palme', 24, 'g'],
    ),
    miseEnPlace: 'Couper les aubergines, effeuiller le basilic et séparer la crème épaisse du lait de coco.',
    technique: 'Faire éclater la pâte dans la crème de coco, cuire la garniture puis détendre progressivement avec le lait restant.',
    finish: 'Ajouter aubergines, combava et basilic en préservant leur couleur et leur texture encore légèrement ferme.',
    service: 'Présenter brûlant avec du riz jasmin et quelques feuilles de basilic, sans noyer le bol sous la sauce.',
    prepTime: 22,
    cookTime: 28,
    baseCalories: 315,
    baseProtein: 5,
    diet: 'pescetarian',
    allergens: ['Poisson'],
    tags: ['curry vert', 'coco', 'basilic thaï'],
    tip: 'Ne faites pas bouillir vivement le basilic, dont le parfum délicat disparaîtrait dans la sauce.',
    storage: 'Conserver deux jours au réfrigérateur et réchauffer doucement sans faire trancher le lait de coco.',
    emoji: '🌿',
    palette: ['#79A65A', '#E7B64A'],
  }),
  family({
    key: 'kaeng-phet-pet-yang',
    title: 'Kaeng phet, curry rouge',
    nativeTitle: 'แกงเผ็ด',
    romanizedTitle: 'kaeng phet',
    description: 'Un curry rouge du Centre associe pâte pimentée, coco soyeuse, fruits ou légumes et garniture savoureuse pour le repas du soir.',
    culturalNote: 'La version au canard rôti est célèbre, mais les foyers déclinent la même architecture avec les produits disponibles et un piment ajusté à table.',
    category: 'Currys au lait de coco',
    region: 'Bangkok et Centre',
    style: 'Thaï central',
    variants: curryVariants,
    baseIngredients: ingredients(
      ['lait de coco', 720, 'ml'], ['pâte de curry rouge', 95, 'g'], ['tomates cerises', 260, 'g'],
      ['ananas frais', 260, 'g'], ['basilic thaï', 30, 'g'], ['sauce poisson', 38, 'ml'], ['feuilles de combava', 8, 'pièces'],
    ),
    miseEnPlace: 'Tailler ananas et tomates, effeuiller le basilic puis mesurer tous les assaisonnements avant la cuisson.',
    technique: 'Frire doucement la pâte dans la crème de coco avant de cuire la garniture et de monter une sauce brillante.',
    finish: 'Ajouter fruits et feuilles aromatiques en fin de cuisson afin de conserver une acidité nette et une couleur fraîche.',
    service: 'Servir avec riz jasmin, concombre frais et piment émincé proposé séparément pour respecter chaque convive.',
    prepTime: 24,
    cookTime: 30,
    baseCalories: 330,
    baseProtein: 5,
    diet: 'pescetarian',
    allergens: ['Poisson'],
    familyScore: 4.8,
    tags: ['curry rouge', 'coco', 'dîner familial'],
    tip: 'Goûtez après l’ajout de l’ananas car son sucre naturel modifie fortement l’équilibre final.',
    storage: 'Réfrigérer deux jours dans un récipient fermé et réchauffer à feu doux en remuant délicatement.',
    emoji: '🌶️',
    palette: ['#C54D32', '#E9B85A'],
  }),
  family({
    key: 'phanaeng',
    title: 'Phanaeng, curry épais',
    nativeTitle: 'พะแนง',
    romanizedTitle: 'phanaeng',
    description: 'Plus concentré qu’un curry servi en soupe, le phanaeng enrobe sa garniture d’une sauce coco aux agrumes, piments et cacahuètes.',
    culturalNote: 'Ce curry populaire du Centre se sert en petite quantité avec beaucoup de riz; les feuilles de combava finement ciselées signent son parfum.',
    category: 'Currys concentrés',
    region: 'Centre de la Thaïlande',
    style: 'Cuisine familiale centrale',
    variants: curryVariants,
    baseIngredients: ingredients(
      ['lait de coco', 620, 'ml'], ['pâte de curry phanaeng', 90, 'g'], ['cacahuètes grillées', 90, 'g'],
      ['feuilles de combava', 10, 'pièces'], ['sauce poisson', 34, 'ml'], ['sucre de palme', 28, 'g'], ['piments rouges doux', 3, 'pièces'],
    ),
    miseEnPlace: 'Moudre les cacahuètes, ciseler le combava en cheveux très fins et détailler la garniture choisie.',
    technique: 'Réduire la crème de coco avec la pâte, cuire la garniture puis laisser la sauce épaissir sans couvrir.',
    finish: 'Incorporer cacahuètes et combava hors du feu pour garder une texture nappante et un parfum d’agrume précis.',
    service: 'Déposer sur un plat peu profond, décorer de crème de coco et accompagner de riz jasmin bien chaud.',
    prepTime: 20,
    cookTime: 32,
    baseCalories: 365,
    baseProtein: 10,
    diet: 'pescetarian',
    allergens: ['Poisson', 'Arachides'],
    difficulty: 'Intermédiaire',
    tags: ['phanaeng', 'cacahuète', 'coco'],
    tip: 'La sauce est prête lorsqu’elle nappe la cuillère sans devenir huileuse ni excessivement salée.',
    storage: 'Garder deux jours au réfrigérateur et détendre avec un trait de lait de coco au réchauffage.',
    emoji: '🥜',
    palette: ['#B84B33', '#D9A13A'],
  }),
  family({
    key: 'massaman',
    title: 'Massaman aux épices douces',
    nativeTitle: 'แกงมัสมั่น',
    romanizedTitle: 'kaeng matsaman',
    description: 'Ce curry lent réunit coco, pommes de terre, oignons et épices chaudes dans une sauce douce-acidulée destinée au dîner partagé.',
    culturalNote: 'Le massaman raconte les échanges anciens avec les cuisines musulmanes et persanes; cannelle, cardamome et cumin y remplacent la verdeur des currys frais.',
    category: 'Currys mijotés',
    region: 'Sud et Centre',
    style: 'Thaï musulman',
    variants: massamanVariants,
    baseIngredients: ingredients(
      ['lait de coco', 760, 'ml'], ['pâte de curry massaman', 95, 'g'], ['pommes de terre', 620, 'g'],
      ['oignons grelots', 300, 'g'], ['cacahuètes grillées', 100, 'g'], ['tamarin', 55, 'ml'], ['sauce poisson', 32, 'ml'], ['cardamome', 8, 'g'],
    ),
    miseEnPlace: 'Torréfier les épices, peler les pommes de terre et préparer des morceaux réguliers pour un mijotage homogène.',
    technique: 'Faire revenir la pâte avec le coco puis mijoter lentement la garniture, les oignons et les pommes de terre.',
    finish: 'Équilibrer avec tamarin et sucre de palme, puis laisser reposer dix minutes pour fondre les arômes.',
    service: 'Servir dans un plat profond avec riz jasmin, concombre vinaigré et oignons frits proposés à part.',
    prepTime: 28,
    cookTime: 62,
    baseCalories: 410,
    baseProtein: 9,
    diet: 'pescetarian',
    allergens: ['Poisson', 'Arachides'],
    difficulty: 'Intermédiaire',
    budget: 'Généreux',
    familyScore: 4.9,
    tags: ['massaman', 'mijoté', 'épices douces'],
    tip: 'Une cuisson très calme évite que le coco ne se sépare et garde les pommes de terre intactes.',
    storage: 'Conserver trois jours au froid; comme beaucoup de mijotés, le massaman gagne en profondeur le lendemain.',
    emoji: '🥘',
    palette: ['#9B5637', '#D5A54A'],
  }),
  family({
    key: 'tom-kha',
    title: 'Tom kha au galanga',
    nativeTitle: 'ต้มข่า',
    romanizedTitle: 'tom kha',
    description: 'Une soupe au lait de coco, galanga et citronnelle offre un dîner aromatique où acidité, douceur et piment restent distincts.',
    culturalNote: 'Le nom met le galanga au premier plan; il parfume le bouillon sans être mangé, tandis que citron vert et herbes fraîches arrivent au dernier moment.',
    category: 'Soupes au lait de coco',
    region: 'Centre de la Thaïlande',
    style: 'Cuisine familiale centrale',
    role: 'Soupe',
    variants: soupVariants,
    baseIngredients: ingredients(
      ['lait de coco', 700, 'ml'], ['bouillon clair', 650, 'ml'], ['galanga frais', 80, 'g'],
      ['citronnelle', 70, 'g'], ['feuilles de combava', 8, 'pièces'], ['jus de citron vert', 75, 'ml'], ['sauce poisson', 34, 'ml'],
    ),
    miseEnPlace: 'Trancher le galanga, écraser la citronnelle et déchirer les feuilles de combava sans les hacher.',
    technique: 'Infuser les aromates dans le bouillon, cuire doucement la garniture puis ajouter le coco sans forte ébullition.',
    finish: 'Couper le feu avant de verser citron vert, coriandre et piments afin de préserver leurs notes fraîches.',
    service: 'Répartir la soupe dans des bols chauds et servir avec du riz jasmin pour constituer un repas complet.',
    prepTime: 20,
    cookTime: 24,
    baseCalories: 285,
    baseProtein: 4,
    diet: 'pescetarian',
    allergens: ['Poisson'],
    batchable: false,
    leftoverFriendly: false,
    tags: ['tom kha', 'galanga', 'soupe coco'],
    tip: 'Le galanga parfume le bouillon mais ses tranches fibreuses restent traditionnellement au fond du bol.',
    storage: 'Réfrigérer au maximum deux jours et ajouter un nouveau trait de citron vert seulement après réchauffage.',
    emoji: '🥥',
    palette: ['#E8D8B0', '#789058'],
  }),
  family({
    key: 'tom-yam',
    title: 'Tom yam clair et acidulé',
    nativeTitle: 'ต้มยำ',
    romanizedTitle: 'tom yam',
    description: 'Ce bouillon vif fait dialoguer citronnelle, galanga, combava, piment et citron vert autour d’une garniture cuite avec précision.',
    culturalNote: 'Le tom yam peut être clair ou enrichi de lait concentré; cette version nam sai privilégie un bouillon limpide et une acidité ajoutée hors du feu.',
    category: 'Soupes aigres et pimentées',
    region: 'Centre de la Thaïlande',
    style: 'Cuisine thaïe classique',
    role: 'Soupe',
    variants: soupVariants,
    baseIngredients: ingredients(
      ['bouillon clair', 1300, 'ml'], ['citronnelle', 80, 'g'], ['galanga', 65, 'g'],
      ['feuilles de combava', 9, 'pièces'], ['piments oiseaux', 8, 'pièces'], ['jus de citron vert', 90, 'ml'], ['sauce poisson', 36, 'ml'], ['champignons de paille', 280, 'g'],
    ),
    miseEnPlace: 'Écraser les aromates, nettoyer les champignons et presser le citron vert juste avant la cuisson.',
    technique: 'Infuser le bouillon, cuire les champignons puis pocher brièvement la garniture sans troubler excessivement le liquide.',
    finish: 'Assaisonner hors du feu avec citron vert et piments pilés pour conserver une acidité lumineuse et franche.',
    service: 'Servir immédiatement avec riz jasmin et feuilles de coriandre, en laissant les aromates d’infusion visibles.',
    prepTime: 18,
    cookTime: 20,
    baseCalories: 110,
    baseProtein: 4,
    diet: 'pescetarian',
    allergens: ['Poisson'],
    batchable: false,
    leftoverFriendly: false,
    familyScore: 4.9,
    tags: ['tom yam', 'citronnelle', 'bouillon acidulé'],
    tip: 'N’ajoutez jamais le jus de citron vert pendant une longue ébullition, qui ternirait son parfum.',
    storage: 'Garder le bouillon infusé deux jours, mais cuire la garniture et ajouter le citron au moment de servir.',
    emoji: '🍋',
    palette: ['#D56B35', '#91A84F'],
  }),
  family({
    key: 'phat-kaphrao',
    title: 'Phat kaphrao au basilic sacré',
    nativeTitle: 'ผัดกะเพรา',
    romanizedTitle: 'phat kaphrao',
    description: 'Un sauté minute puissant en ail, piment et basilic sacré se pose sur le riz chaud pour un dîner rapide aux arômes nets.',
    culturalNote: 'Le phat kaphrao est un choix quotidien des restaurants à la commande; le basilic sacré kaphrao, plus poivré, ne se confond pas avec le basilic doux.',
    category: 'Sautés au wok',
    region: 'Toute la Thaïlande',
    style: 'Cuisine à la commande',
    variants: wokVariants,
    baseIngredients: ingredients(
      ['riz jasmin', 420, 'g'], ['basilic sacré', 55, 'g'], ['ail', 45, 'g'],
      ['piments oiseaux', 12, 'pièces'], ['sauce poisson', 32, 'ml'], ['sauce huître', 28, 'ml'], ['huile de riz', 35, 'ml'],
    ),
    miseEnPlace: 'Cuire le riz, piler grossièrement ail et piments puis effeuiller le basilic juste avant le wok.',
    technique: 'Saisir la garniture à feu vif, ajouter les sauces et faire sauter jusqu’à légère caramélisation.',
    finish: 'Couper le feu et incorporer le basilic sacré en quelques tours de wok pour le flétrir sans le noircir.',
    service: 'Servir aussitôt sur riz jasmin, avec concombre et éventuellement un œuf frit aux bords croustillants.',
    prepTime: 16,
    cookTime: 14,
    baseCalories: 365,
    baseProtein: 8,
    diet: 'pescetarian',
    allergens: ['Poisson', 'Mollusques'],
    batchable: false,
    bentoSafe: true,
    leftoverFriendly: false,
    tags: ['wok', 'basilic sacré', 'repas rapide'],
    tip: 'Travaillez en deux fois si le wok est petit afin de saisir les ingrédients plutôt que de les étuver.',
    storage: 'Ce sauté est meilleur minute; les restes se conservent un jour au froid et se réchauffent vivement.',
    emoji: '🔥',
    palette: ['#4F7A45', '#C64E33'],
  }),
  family({
    key: 'phat-phrik-khing',
    title: 'Phat phrik khing, curry sec',
    nativeTitle: 'ผัดพริกขิง',
    romanizedTitle: 'phat phrik khing',
    description: 'Cette préparation sèche enrobe haricots longs et garniture d’une pâte de curry rouge réduite, sans bain de lait de coco.',
    culturalNote: 'Malgré son nom, le gingembre peut être absent; le plat se définit surtout par une pâte rouge frite, des haricots croquants et des feuilles de combava.',
    category: 'Currys sautés',
    region: 'Centre de la Thaïlande',
    style: 'Cuisine familiale centrale',
    variants: wokVariants,
    baseIngredients: ingredients(
      ['haricots longs', 480, 'g'], ['pâte de curry rouge', 85, 'g'], ['huile de riz', 45, 'ml'],
      ['feuilles de combava', 9, 'pièces'], ['sauce poisson', 30, 'ml'], ['sucre de palme', 22, 'g'], ['riz jasmin', 420, 'g'],
    ),
    miseEnPlace: 'Couper les haricots en tronçons, ciseler le combava et préparer la garniture en morceaux de même taille.',
    technique: 'Frire la pâte jusqu’à ce qu’elle parfume l’huile, saisir la garniture puis enrober les haricots sans les ramollir.',
    finish: 'Réduire presque à sec et ajouter le combava au dernier instant pour une finale citronnée très nette.',
    service: 'Servir avec riz jasmin et crudités fraîches qui tempèrent le caractère concentré de la pâte de curry.',
    prepTime: 18,
    cookTime: 18,
    baseCalories: 325,
    baseProtein: 8,
    diet: 'pescetarian',
    allergens: ['Poisson'],
    bentoSafe: true,
    tags: ['curry sec', 'haricots longs', 'wok'],
    tip: 'Gardez les haricots franchement croquants, car leur fraîcheur équilibre la pâte de curry concentrée.',
    storage: 'Conserver deux jours au réfrigérateur et réchauffer rapidement au wok sans ajouter beaucoup d’eau.',
    emoji: '🫛',
    palette: ['#B84A32', '#547B47'],
  }),
  family({
    key: 'khao-soi',
    title: 'Khao soi lanna',
    nativeTitle: 'ข้าวซอย',
    romanizedTitle: 'khao soi',
    description: 'Des nouilles aux œufs baignent dans un curry coco du Nord, surmontées de nouilles frites, d’échalotes et de légumes marinés.',
    culturalNote: 'Emblématique de Chiang Mai, le khao soi reflète des influences musulmanes et chinoises; chaque convive règle acidité et piquant à table.',
    category: 'Soupes de nouilles au curry',
    region: 'Nord de la Thaïlande',
    style: 'Lanna',
    role: 'Soupe',
    variants: northernVariants,
    baseIngredients: ingredients(
      ['nouilles aux œufs', 620, 'g'], ['lait de coco', 720, 'ml'], ['bouillon', 700, 'ml'],
      ['pâte de curry khao soi', 95, 'g'], ['légumes moutardes marinés', 240, 'g'], ['échalotes', 180, 'g'], ['citron vert', 4, 'pièces'],
    ),
    miseEnPlace: 'Préparer séparément nouilles bouillies et nouilles frites, puis couper échalotes, citron et légumes marinés.',
    technique: 'Frire la pâte dans le coco, mijoter la garniture puis ajuster le bouillon pour obtenir une sauce souple.',
    finish: 'Cuire les nouilles à la demande et les napper juste avant de poser la garniture croustillante.',
    service: 'Apporter avec échalotes, citron vert, légumes marinés et huile pimentée dans des coupelles individuelles.',
    prepTime: 30,
    cookTime: 42,
    baseCalories: 430,
    baseProtein: 14,
    diet: 'vegetarian',
    allergens: ['Gluten', 'Œuf'],
    difficulty: 'Intermédiaire',
    batchable: false,
    leftoverFriendly: false,
    familyScore: 4.9,
    tags: ['khao soi', 'nouilles', 'Lanna'],
    tip: 'Gardez les nouilles frites parfaitement sèches et ajoutez-les seulement au moment de poser le bol.',
    storage: 'Conserver curry, nouilles et condiments séparément pendant deux jours pour préserver chaque texture.',
    emoji: '🍜',
    palette: ['#C47A2F', '#E0B34D'],
  }),
  family({
    key: 'kaeng-hang-le',
    title: 'Kaeng hang le mijoté',
    nativeTitle: 'แกงฮังเล',
    romanizedTitle: 'kaeng hang le',
    description: 'Un curry lanna longuement mijoté marie gingembre, tamarin, ail et épices dans une sauce sombre presque dépourvue de coco.',
    culturalNote: 'Servi lors des fêtes et repas communautaires du Nord, le hang le montre les liens de la cuisine lanna avec les traditions birmanes voisines.',
    category: 'Currys mijotés sans coco',
    region: 'Nord de la Thaïlande',
    style: 'Lanna',
    variants: northernVariants,
    baseIngredients: ingredients(
      ['pâte de curry hang le', 95, 'g'], ['gingembre frais', 110, 'g'], ['ail mariné', 100, 'g'],
      ['tamarin', 65, 'ml'], ['sucre de palme', 32, 'g'], ['sauce soja claire', 35, 'ml'], ['bouillon', 750, 'ml'],
    ),
    miseEnPlace: 'Tailler le gingembre en fins bâtonnets, rincer l’ail mariné et torréfier les épices de la pâte.',
    technique: 'Colorer la garniture avec la pâte puis mijoter lentement jusqu’à une sauce courte et une texture fondante.',
    finish: 'Ajouter gingembre et ail mariné en fin de mijotage afin qu’ils gardent une présence aromatique distincte.',
    service: 'Servir au centre de la table avec riz gluant, légumes blanchis et herbes fraîches du Nord.',
    prepTime: 30,
    cookTime: 85,
    baseCalories: 255,
    baseProtein: 7,
    diet: 'vegan',
    allergens: ['Soja'],
    difficulty: 'Intermédiaire',
    budget: 'Généreux',
    familyScore: 4.8,
    tags: ['hang le', 'Lanna', 'mijoté'],
    tip: 'Le repos d’une nuit arrondit le tamarin et permet au gingembre de mieux parfumer la sauce.',
    storage: 'Réfrigérer trois jours dans sa sauce ou congeler un mois en portions parfaitement refroidies.',
    emoji: '🫚',
    palette: ['#8D4D35', '#D49A40'],
  }),
  family({
    key: 'nam-phrik-ong',
    title: 'Nam phrik ong et légumes',
    nativeTitle: 'น้ำพริกอ่อง',
    romanizedTitle: 'nam phrik ong',
    description: 'Cette relish lanna de tomate et piment se partage avec riz gluant, crudités et légumes blanchis pour un dîner varié et convivial.',
    culturalNote: 'Dans le Nord, un plateau de nam phrik se compose autant par les légumes qui l’entourent que par la relish; textures crues, tendres et grillées se répondent.',
    category: 'Relish et plateaux de légumes',
    region: 'Nord de la Thaïlande',
    style: 'Lanna',
    variants: mincedVariants,
    baseIngredients: ingredients(
      ['tomates mûres', 620, 'g'], ['piments rouges séchés', 24, 'g'], ['échalotes', 160, 'g'],
      ['ail', 55, 'g'], ['pâte de crevettes', 18, 'g'], ['riz gluant', 440, 'g'], ['légumes à croquer', 700, 'g'],
    ),
    miseEnPlace: 'Réhydrater les piments, piler ail et échalotes puis couper les tomates en petits morceaux réguliers.',
    technique: 'Faire revenir la pâte pilée, cuire la garniture puis compoter les tomates en gardant quelques morceaux visibles.',
    finish: 'Rectifier le salé et le piment avant de laisser la relish tiédir légèrement pour concentrer ses parfums.',
    service: 'Placer la relish au centre d’un plateau entouré de riz gluant, crudités et légumes simplement blanchis.',
    prepTime: 28,
    cookTime: 26,
    baseCalories: 310,
    baseProtein: 9,
    diet: 'pescetarian',
    allergens: ['Crustacés'],
    tags: ['nam phrik', 'tomate', 'plateau lanna'],
    tip: 'Ne réduisez pas totalement les tomates en purée; leur texture distingue une relish fraîche d’une sauce.',
    storage: 'Conserver la relish trois jours au froid, mais renouveler quotidiennement crudités et légumes blanchis.',
    emoji: '🍅',
    palette: ['#C45338', '#5F7C48'],
  }),
  family({
    key: 'sai-ua',
    title: 'Sai ua lanna grillé',
    nativeTitle: 'ไส้อั่ว',
    romanizedTitle: 'sai ua',
    description: 'La saucisse emblématique du Nord concentre porc, pâte de curry et herbes fraîches avant une cuisson lente qui parfume tout le repas.',
    culturalNote: 'Le sai ua se vend en longues spirales sur les marchés lanna; à la maison, on le tranche avec riz gluant, gingembre et légumes croquants.',
    category: 'Saucisses et grillades',
    region: 'Nord de la Thaïlande',
    style: 'Lanna',
    variants: saiUaVariants,
    baseIngredients: ingredients(
      ['chair de porc persillée', 900, 'g'], ['boyau naturel', 3, 'm'], ['pâte de curry rouge', 80, 'g'],
      ['riz gluant', 440, 'g'], ['gingembre frais', 90, 'g'], ['concombre', 320, 'g'], ['sauce poisson', 32, 'ml'],
    ),
    miseEnPlace: 'Refroidir la viande, rincer le boyau et hacher très finement toutes les herbes de la farce.',
    technique: 'Mélanger sans échauffer, embosser souplement puis griller la spirale à chaleur modérée en la retournant souvent.',
    finish: 'Laisser reposer la saucisse quelques minutes avant de la découper pour préserver ses jus aromatiques.',
    service: 'Servir en rondelles avec riz gluant, lamelles de gingembre, concombre et petits piments frais.',
    prepTime: 42,
    cookTime: 34,
    baseCalories: 520,
    baseProtein: 34,
    diet: 'omnivore',
    allergens: ['Poisson'],
    difficulty: 'Intermédiaire',
    budget: 'Généreux',
    familyScore: 4.8,
    tags: ['sai ua', 'grillade', 'herbes lanna'],
    tip: 'Piquez seulement les bulles d’air visibles afin que la farce reste juteuse pendant la cuisson.',
    storage: 'Réfrigérer deux jours après cuisson ou congeler les spirales crues pendant un mois au maximum.',
    emoji: '🌭',
    palette: ['#A84C32', '#557A46'],
  }),
  family({
    key: 'lap-isan',
    title: 'Lap isan aux herbes',
    nativeTitle: 'ลาบอีสาน',
    romanizedTitle: 'lap isan',
    description: 'Une garniture hachée ou émiettée se mêle à citron vert, échalotes, menthe et riz grillé pour un dîner frais au caractère torréfié.',
    culturalNote: 'Dans l’Isan, le lap est un plat de partage servi avec riz gluant et légumes crus; le khao khua moulu lui apporte son parfum de noisette.',
    category: 'Salades tièdes épicées',
    region: 'Isan',
    style: 'Cuisine isan',
    variants: mincedVariants,
    baseIngredients: ingredients(
      ['riz gluant grillé moulu', 55, 'g'], ['échalotes', 150, 'g'], ['menthe fraîche', 45, 'g'],
      ['coriandre longue', 35, 'g'], ['jus de citron vert', 90, 'ml'], ['sauce poisson', 34, 'ml'], ['piment séché moulu', 16, 'g'], ['riz gluant', 440, 'g'],
    ),
    miseEnPlace: 'Torréfier et moudre le riz, ciseler les herbes puis préparer les légumes crus servis à côté.',
    technique: 'Cuire ou réchauffer brièvement la garniture, retirer du feu puis l’assaisonner encore tiède.',
    finish: 'Incorporer riz grillé, menthe et coriandre sans les écraser, puis ajuster citron et piment.',
    service: 'Apporter avec riz gluant, chou, haricots longs et concombre afin de composer chaque bouchée à la main.',
    prepTime: 24,
    cookTime: 16,
    baseCalories: 285,
    baseProtein: 8,
    diet: 'pescetarian',
    allergens: ['Poisson'],
    batchable: false,
    leftoverFriendly: false,
    familyScore: 4.9,
    tags: ['lap', 'Isan', 'riz grillé'],
    tip: 'Ajoutez le riz grillé juste avant le service, sinon il absorbe le jus et perd son parfum torréfié.',
    storage: 'Conserver un jour au réfrigérateur sans les herbes, à incorporer fraîches juste avant de manger.',
    emoji: '🌱',
    palette: ['#67904E', '#C76838'],
  }),
  family({
    key: 'nam-tok',
    title: 'Nam tok grillé',
    nativeTitle: 'น้ำตก',
    romanizedTitle: 'nam tok',
    description: 'Des tranches grillées encore juteuses sont assaisonnées comme un lap avec citron vert, piment, menthe et poudre de riz torréfié.',
    culturalNote: 'Le nom évoque les jus qui perlent de la viande sur le gril; en Isan, le nam tok se partage avec riz gluant et un grand panier de crudités.',
    category: 'Salades de grillades',
    region: 'Isan',
    style: 'Cuisine isan',
    variants: grilledVariants,
    baseIngredients: ingredients(
      ['riz gluant grillé moulu', 55, 'g'], ['échalotes', 160, 'g'], ['menthe', 45, 'g'],
      ['coriandre longue', 35, 'g'], ['jus de citron vert', 85, 'ml'], ['sauce poisson', 34, 'ml'], ['piment moulu', 15, 'g'], ['riz gluant', 440, 'g'],
    ),
    miseEnPlace: 'Préparer un feu vif, torréfier le riz puis ciseler échalotes et herbes pendant que le gril chauffe.',
    technique: 'Griller la garniture jusqu’au point juste, la laisser reposer puis la trancher contre les fibres.',
    finish: 'Récupérer les jus, assaisonner les tranches encore tièdes et ajouter menthe et riz grillé au dernier moment.',
    service: 'Servir avec riz gluant, chou croquant, concombre et haricots longs présentés dans un panier commun.',
    prepTime: 26,
    cookTime: 22,
    baseCalories: 295,
    baseProtein: 8,
    diet: 'pescetarian',
    allergens: ['Poisson'],
    batchable: false,
    leftoverFriendly: false,
    tags: ['nam tok', 'grillade', 'Isan'],
    tip: 'Le repos après le gril est indispensable pour garder les jus qui donnent son identité au plat.',
    storage: 'Manger de préférence aussitôt; conserver séparément grillade et herbes pendant un jour seulement.',
    emoji: '🥩',
    palette: ['#8B5037', '#6E8D4C'],
  }),
  family({
    key: 'som-tam-khao-niao',
    title: 'Som tam et riz gluant',
    nativeTitle: 'ส้มตำข้าวเหนียว',
    romanizedTitle: 'som tam khao niao',
    description: 'Papaye verte pilée, riz gluant et garniture grillée forment un dîner isan complet où croquant, fumé, acide et pimenté restent lisibles.',
    culturalNote: 'Le som tam se pile par petites portions pour meurtrir sans broyer; avec riz gluant et grillade, il compose un repas quotidien particulièrement convivial.',
    category: 'Salades pilées et grillades',
    region: 'Isan',
    style: 'Cuisine isan',
    variants: grilledVariants,
    baseIngredients: ingredients(
      ['papaye verte', 720, 'g'], ['riz gluant', 480, 'g'], ['haricots longs', 220, 'g'],
      ['tomates cerises', 260, 'g'], ['jus de citron vert', 90, 'ml'], ['sauce poisson', 34, 'ml'], ['crevettes séchées', 70, 'g'], ['cacahuètes', 90, 'g'],
    ),
    miseEnPlace: 'Faire tremper le riz, râper la papaye en longs filaments et préparer la garniture pour le gril.',
    technique: 'Piler ail et piments, ajouter les assaisonnements puis meurtrir papaye, haricots et tomates par petites quantités.',
    finish: 'Griller la garniture choisie et cuire le riz à la vapeur pendant que la salade repose quelques minutes.',
    service: 'Présenter som tam, riz gluant et grillade dans des plats séparés afin de varier chaque bouchée.',
    prepTime: 32,
    cookTime: 28,
    baseCalories: 405,
    baseProtein: 14,
    diet: 'pescetarian',
    allergens: ['Poisson', 'Crustacés', 'Arachides'],
    batchable: false,
    leftoverFriendly: false,
    familyScore: 4.9,
    tags: ['som tam', 'riz gluant', 'Isan'],
    tip: 'Pilez avec une cuillère dans l’autre main pour soulever les ingrédients sans réduire la papaye en purée.',
    storage: 'La salade ne se conserve pas; garder papaye râpée et sauce séparées quelques heures au froid.',
    emoji: '🥗',
    palette: ['#7FA14D', '#E0703C'],
  }),
  family({
    key: 'kaeng-om',
    title: 'Kaeng om aux herbes isan',
    nativeTitle: 'แกงอ่อม',
    romanizedTitle: 'kaeng om',
    description: 'Ce bouillon isan peu gras rassemble aneth, basilic citronné, légumes et garniture dans une soupe herbacée servie avec du riz gluant.',
    culturalNote: 'Le kaeng om doit sa personnalité à l’abondance d’herbes fraîches plutôt qu’au lait de coco; chaque village adapte son panier de légumes et son ferment.',
    category: 'Soupes d’herbes',
    region: 'Isan',
    style: 'Cuisine isan',
    role: 'Soupe',
    variants: isaanStewVariants,
    baseIngredients: ingredients(
      ['bouillon clair', 1300, 'ml'], ['aneth frais', 55, 'g'], ['basilic citronné', 45, 'g'],
      ['citronnelle', 65, 'g'], ['pousses de bambou', 320, 'g'], ['aubergines thaïes', 320, 'g'], ['sauce de poisson fermenté', 32, 'ml'], ['riz gluant', 420, 'g'],
    ),
    miseEnPlace: 'Couper les légumes en morceaux rustiques, écraser la citronnelle et effeuiller généreusement toutes les herbes.',
    technique: 'Infuser le bouillon, cuire la garniture puis ajouter les légumes selon leur fermeté sans les surcuire.',
    finish: 'Ajouter aneth et basilic à la toute fin pour que le bouillon reste franchement vert et parfumé.',
    service: 'Servir dans un grand bol commun avec riz gluant et piments grillés proposés séparément.',
    prepTime: 24,
    cookTime: 34,
    baseCalories: 230,
    baseProtein: 7,
    diet: 'pescetarian',
    allergens: ['Poisson'],
    tags: ['kaeng om', 'aneth', 'bouillon isan'],
    tip: 'Une cuisson courte des herbes conserve le parfum qui distingue ce bouillon des currys plus lourds.',
    storage: 'Conserver deux jours au réfrigérateur et ajouter une poignée d’herbes fraîches après réchauffage.',
    emoji: '🌿',
    palette: ['#4F7D4D', '#B2A944'],
  }),
  family({
    key: 'kaeng-som-tai',
    title: 'Kaeng som du Sud',
    nativeTitle: 'แกงส้มใต้',
    romanizedTitle: 'kaeng som tai',
    description: 'Le curry aigre du Sud offre un bouillon jaune sans coco, fortement parfumé au curcuma, au tamarin et aux piments frais pilés.',
    culturalNote: 'Plus vif que son cousin central, le kaeng som tai accompagne plusieurs plats à table; son acidité franche coupe les fritures et les préparations riches.',
    category: 'Currys aigres sans coco',
    region: 'Sud de la Thaïlande',
    style: 'Thaï du Sud',
    role: 'Soupe',
    variants: southernVariants,
    baseIngredients: ingredients(
      ['bouillon clair', 1350, 'ml'], ['pâte de curry aigre du Sud', 95, 'g'], ['curcuma frais', 55, 'g'],
      ['tamarin', 90, 'ml'], ['pâte de crevettes', 18, 'g'], ['haricots longs', 300, 'g'], ['papaye verte', 420, 'g'], ['sauce poisson', 30, 'ml'],
    ),
    miseEnPlace: 'Piler curcuma et pâte de curry, tailler la papaye puis préparer la garniture en portions égales.',
    technique: 'Dissoudre la pâte dans le bouillon frémissant, cuire les légumes puis pocher la garniture sans remuer brutalement.',
    finish: 'Ajuster tamarin, sel et piment jusqu’à obtenir une acidité nette qui demeure agréable avec le riz.',
    service: 'Servir brûlant avec riz jasmin et une omelette ou des légumes frais pour tempérer la puissance du bouillon.',
    prepTime: 26,
    cookTime: 32,
    baseCalories: 165,
    baseProtein: 6,
    diet: 'pescetarian',
    allergens: ['Poisson', 'Crustacés'],
    familyScore: 4.8,
    tags: ['kaeng som', 'curcuma', 'Sud'],
    tip: 'Ajoutez le tamarin en plusieurs fois, car sa concentration varie beaucoup selon les préparations.',
    storage: 'Réfrigérer deux jours; le bouillon peut être préparé en avance mais la garniture gagne à être pochée minute.',
    emoji: '🟡',
    palette: ['#D19B2F', '#C65332'],
  }),
  family({
    key: 'khua-kling',
    title: 'Khua kling au curcuma',
    nativeTitle: 'คั่วกลิ้ง',
    romanizedTitle: 'khua kling',
    description: 'Ce curry sec du Sud concentre piment, curcuma, citronnelle et combava autour d’une garniture émiettée, sans sauce ni lait de coco.',
    culturalNote: 'Le khua kling se mange en petites bouchées avec beaucoup de riz et de légumes crus; son nom renvoie au geste de remuer jusqu’à une texture sèche.',
    category: 'Currys secs du Sud',
    region: 'Sud de la Thaïlande',
    style: 'Thaï du Sud',
    variants: mincedVariants,
    baseIngredients: ingredients(
      ['pâte de curry khua kling', 95, 'g'], ['curcuma frais', 45, 'g'], ['citronnelle', 65, 'g'],
      ['feuilles de combava', 10, 'pièces'], ['pâte de crevettes', 18, 'g'], ['sauce poisson', 28, 'ml'], ['riz jasmin', 440, 'g'], ['crudités variées', 600, 'g'],
    ),
    miseEnPlace: 'Ciseler citronnelle et combava, cuire le riz puis disposer les crudités qui calmeront le piment.',
    technique: 'Frire la pâte, ajouter la garniture et remuer constamment jusqu’à évaporation complète de son humidité.',
    finish: 'Ajouter le combava et le curcuma frais en dernier pour garder un parfum vif malgré la cuisson sèche.',
    service: 'Servir une portion mesurée avec beaucoup de riz jasmin, concombre, haricots et herbes fraîches.',
    prepTime: 22,
    cookTime: 20,
    baseCalories: 315,
    baseProtein: 10,
    diet: 'pescetarian',
    allergens: ['Poisson', 'Crustacés'],
    bentoSafe: true,
    familyScore: 4.8,
    tags: ['khua kling', 'curry sec', 'Sud'],
    tip: 'Remuez sans cesse sur feu moyen pour sécher la préparation sans brûler les aromates de la pâte.',
    storage: 'Conserver deux jours au froid; réchauffer au wok avec une cuillère d’eau puis sécher de nouveau.',
    emoji: '🌶️',
    palette: ['#B9442F', '#D59B2E'],
  }),
  family({
    key: 'khao-yam',
    title: 'Khao yam aux herbes du Sud',
    nativeTitle: 'ข้าวยำ',
    romanizedTitle: 'khao yam',
    description: 'Un riz coloré s’entoure d’herbes finement ciselées, de légumes, de coco grillée et d’une garniture choisie pour un dîner frais.',
    culturalNote: 'Dans le Sud, le geste essentiel consiste à couper une grande diversité de plantes très finement; le mélange avec la sauce se fait juste avant chaque bouchée.',
    category: 'Salades de riz',
    region: 'Sud de la Thaïlande',
    style: 'Thaï du Sud',
    variants: khaoYamVariants,
    baseIngredients: ingredients(
      ['riz jasmin', 440, 'g'], ['citronnelle', 55, 'g'], ['feuilles de combava', 10, 'pièces'],
      ['haricots longs', 220, 'g'], ['germes de soja', 260, 'g'], ['noix de coco grillée', 100, 'g'], ['jus de citron vert', 75, 'ml'], ['mangue verte', 260, 'g'],
    ),
    miseEnPlace: 'Cuire puis refroidir le riz, ciseler toutes les herbes très finement et garder les composants séparés.',
    technique: 'Torréfier la coco, préparer la garniture choisie puis dresser les éléments autour du riz sans les mélanger.',
    finish: 'Assaisonner la sauce avec citron vert et une pointe de sucre avant de la servir dans une petite coupelle.',
    service: 'Mélanger à table par petites portions pour conserver le croquant, les parfums végétaux et la couleur du riz.',
    prepTime: 34,
    cookTime: 18,
    baseCalories: 385,
    baseProtein: 9,
    diet: 'vegan',
    allergens: ['Soja'],
    batchable: false,
    bentoSafe: true,
    leftoverFriendly: false,
    tags: ['khao yam', 'herbes', 'salade de riz'],
    tip: 'Une coupe presque filiforme répartit les herbes dans chaque bouchée sans qu’aucune ne domine.',
    storage: 'Conserver les composants séparément pendant un jour et ne verser la sauce qu’au moment du repas.',
    emoji: '🌈',
    palette: ['#5F8A50', '#A96A9B'],
  }),
  family({
    key: 'pla-thot-khamin',
    title: 'Pla thot khamin croustillant',
    nativeTitle: 'ปลาทอดขมิ้น',
    romanizedTitle: 'pla thot khamin',
    description: 'Un poisson entier mariné au curcuma et à l’ail est frit jusqu’à peau croustillante, puis servi avec riz et légumes frais.',
    culturalNote: 'Très associé au Sud, ce plat utilise le curcuma frais autant pour son parfum terreux que pour sa couleur; les éclats d’ail frit se mangent avec le poisson.',
    category: 'Poissons frits',
    region: 'Sud de la Thaïlande',
    style: 'Thaï du Sud',
    role: 'Plat principal',
    variants: fishVariants,
    baseIngredients: ingredients(
      ['curcuma frais', 70, 'g'], ['ail', 100, 'g'], ['racines de coriandre', 35, 'g'],
      ['poivre blanc', 8, 'g'], ['sauce poisson', 38, 'ml'], ['huile de friture', 1000, 'ml'], ['riz jasmin', 440, 'g'], ['concombre', 320, 'g'],
    ),
    miseEnPlace: 'Inciser le poisson, piler curcuma, ail et coriandre puis chauffer une huile propre dans un récipient stable.',
    technique: 'Mariner brièvement, frire à température constante et arroser le poisson jusqu’à une peau uniformément croustillante.',
    finish: 'Frire séparément les éclats de marinade, les égoutter puis les répartir sur le poisson juste avant le service.',
    service: 'Présenter entier avec riz jasmin, concombre, herbes fraîches et une sauce acidulée servie à part.',
    prepTime: 28,
    cookTime: 24,
    baseCalories: 440,
    baseProtein: 10,
    diet: 'pescetarian',
    allergens: ['Poisson'],
    difficulty: 'Intermédiaire',
    budget: 'Généreux',
    batchable: false,
    leftoverFriendly: false,
    familyScore: 4.8,
    tags: ['poisson frit', 'curcuma', 'Sud'],
    tip: 'Séchez parfaitement le poisson avant la marinade afin de limiter les projections et obtenir une peau nette.',
    storage: 'Manger aussitôt pour préserver le croustillant; les restes se gardent un jour et se réchauffent au four.',
    emoji: '🐟',
    palette: ['#D7A12F', '#3E7165'],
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

const buildDinnerRecipe = (
  spec: DinnerFamily,
  selected: DinnerVariant,
  familyIndex: number,
  variantIndex: number,
): Recipe => {
  const recipeNumber = 401 + familyIndex * 10 + variantIndex
  const title = spec.title + ' — ' + selected.label

  return {
    id: 'th-' + String(recipeNumber).padStart(3, '0') + '-' + spec.key + '-' + selected.key,
    slug: 'th-' + slugify(title),
    country: 'TH',
    region: spec.region,
    style: spec.style,
    role: spec.role,
    familyKey: 'th-dinner-' + spec.key,
    title,
    nativeTitle: spec.nativeTitle + ' · ' + selected.nativeTitle + ' · สำรับเย็น',
    romanizedTitle: spec.romanizedTitle + ' — ' + selected.romanizedTitle + ' — samrap yen',
    description: spec.description + ' Cette version met précisément en valeur ' + selected.mainIngredient + ' pour quatre personnes.',
    culturalNote: spec.culturalNote,
    category: spec.category,
    mealTypes: ['dinner'],
    prepTime: spec.prepTime,
    cookTime: spec.cookTime,
    totalTime: spec.prepTime + spec.cookTime,
    difficulty: spec.difficulty,
    budget: spec.budget,
    servings: spec.servings,
    ingredients: [...spec.baseIngredients, selected.ingredient].map((item) => ({ ...item })),
    steps: [
      'Organiser toute la mise en place avant la cuisson : ' + spec.miseEnPlace,
      selected.action + ' Cette préparation séparée garantit une cuisson régulière et une texture juste.',
      'Réaliser ensuite la technique principale de la famille : ' + spec.technique,
      'Goûter la préparation et équilibrer progressivement le salé, l’acide, le doux et le pimenté sans masquer les aromates.',
      'Achever le plat avec attention juste avant de dresser : ' + spec.finish,
      'Dresser sans attendre pour préserver températures et textures : ' + spec.service,
    ],
    tags: unique(['Thaïlande', 'dîner', 'cuisine régionale', spec.region, spec.category.toLowerCase(), ...spec.tags]),
    dietary: dietaryLabels(spec.diet, selected.diet),
    allergens: unique([...spec.allergens, ...selected.allergens]),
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

export const thaiDinnerRecipes: Recipe[] = dinnerFamilies.flatMap((spec, familyIndex) =>
  spec.variants.map((selected, variantIndex) =>
    buildDinnerRecipe(spec, selected, familyIndex, variantIndex),
  ),
)

const thaiDinnerBasePhotoQueries: Record<string, readonly string[]> = {
  'th-kaeng-khiao-wan': ['Thai green curry kaeng khiao wan', 'แกงเขียวหวาน อาหารไทย'],
  'th-kaeng-phet-pet-yang': ['Thai red curry kaeng phet', 'แกงเผ็ด อาหารไทย'],
  'th-phanaeng': ['phanaeng curry Thailand', 'พะแนง อาหารไทย'],
  'th-massaman': ['massaman curry Thailand', 'แกงมัสมั่น'],
  'th-tom-kha': ['tom kha Thai coconut soup', 'ต้มข่า'],
  'th-tom-yam': ['tom yum nam sai Thailand', 'ต้มยำ'],
  'th-phat-kaphrao': ['pad kra pao holy basil rice', 'ผัดกะเพรา'],
  'th-phat-phrik-khing': ['pad prik king Thai dry curry', 'ผัดพริกขิง'],
  'th-khao-soi': ['khao soi Chiang Mai noodles', 'ข้าวซอย เชียงใหม่'],
  'th-kaeng-hang-le': ['gaeng hang lay northern Thai curry', 'แกงฮังเล'],
  'th-nam-phrik-ong': ['nam prik ong northern Thailand', 'น้ำพริกอ่อง'],
  'th-sai-ua': ['sai ua Chiang Mai sausage', 'ไส้อั่ว'],
  'th-lap-isan': ['Isan larb Thailand', 'Lap mu isan', 'larb isaan Thailand', 'ลาบอีสาน'],
  'th-nam-tok': ['nam tok moo Thailand', 'Nam tok kor moo yang', 'nam tok grilled meat salad Thailand', 'น้ำตก อาหารอีสาน'],
  'th-som-tam-khao-niao': ['som tam Thailand', 'som tam sticky rice grilled chicken', 'ส้มตำข้าวเหนียว'],
  'th-kaeng-om': ['gaeng om isaan herb soup', 'แกงอ่อม'],
  'th-kaeng-som-tai': ['Kaeng som', 'Thai sour curry', 'แกงส้ม', 'gaeng som southern Thailand curry', 'แกงส้มใต้'],
  'th-khua-kling': ['Khua kling', 'Thai dry curry', 'khua kling southern Thai curry', 'คั่วกลิ้ง'],
  'th-khao-yam': ['intitle:"Khao yam"', 'Thai rice salad khao yam', 'khao yam Southern Thailand', 'khao yam southern Thai rice salad', 'ข้าวยำปักษ์ใต้'],
  'th-pla-thot-khamin': ['Thai fried fish', 'pla tod kamin turmeric fish Thailand', 'ปลาทอดขมิ้น'],
}

export const thaiDinnerPhotoQueries: Record<string, readonly string[]> = Object.fromEntries(
  Object.entries(thaiDinnerBasePhotoQueries).map(([familyKey, queries]) => [familyKey.replace(/^th-/, 'th-dinner-'), queries]),
)

const ids = thaiDinnerRecipes.map((recipe) => recipe.id)
const slugs = thaiDinnerRecipes.map((recipe) => recipe.slug)
const titles = thaiDinnerRecipes.map((recipe) => recipe.title)
const nativeTitles = thaiDinnerRecipes.map((recipe) => recipe.nativeTitle)
const romanizedTitles = thaiDinnerRecipes.map((recipe) => recipe.romanizedTitle)
const familyKeys = new Set(thaiDinnerRecipes.map((recipe) => recipe.familyKey))
const photoFamilyKeys = Object.keys(thaiDinnerPhotoQueries)

if (dinnerFamilies.length !== 20 || dinnerFamilies.some((spec) => spec.variants.length !== 10)) {
  throw new Error('Les dîners thaïlandais doivent contenir exactement 20 familles de 10 variantes.')
}

if (thaiDinnerRecipes.length !== 200
  || thaiDinnerRecipes.some((recipe) => recipe.country !== 'TH' || recipe.mealTypes.join('|') !== 'dinner')) {
  throw new Error('Le catalogue du soir thaïlandais doit contenir exactement 200 dîners TH.')
}

if (!ids[0]?.startsWith('th-401-') || !ids[199]?.startsWith('th-600-')
  || ids.some((id, index) => Number(id.split('-')[1]) !== 401 + index)) {
  throw new Error('La plage stable des identifiants du soir doit aller sans rupture de th-401 à th-600.')
}

for (const values of [ids, slugs, titles, nativeTitles, romanizedTitles]) {
  if (new Set(values).size !== thaiDinnerRecipes.length) {
    throw new Error('Les identifiants, slugs et trois formes de titres des dîners thaïlandais doivent être uniques.')
  }
}

if (slugs.some((slug) => !slug.startsWith('th-'))
  || [...familyKeys].some((key) => !key.startsWith('th-'))) {
  throw new Error('Tous les slugs et familyKey des dîners thaïlandais doivent être préfixés par th-.')
}

if (thaiDinnerRecipes.some((recipe) =>
  recipe.description.length <= 80
  || recipe.culturalNote.length <= 80
  || recipe.ingredients.length < 6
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
)) {
  throw new Error('Chaque dîner thaïlandais doit respecter les exigences éditoriales et culinaires complètes.')
}

if (familyKeys.size !== 20
  || photoFamilyKeys.length !== 20
  || photoFamilyKeys.some((key) => !familyKeys.has(key))
  || [...familyKeys].some((key) => !thaiDinnerPhotoQueries[key]?.length)) {
  throw new Error('Les 20 familles de dîners doivent chacune posséder des requêtes photo explicites.')
}
