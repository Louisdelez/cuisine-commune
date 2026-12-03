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
  action: 'Parer ' + mainIngredient + ', le détailler régulièrement et le réserver séparément afin de maîtriser précisément sa cuisson.',
  diet,
  allergens: [...allergens],
  calories,
  protein,
}))

const family = (value: FamilyInput): DinnerFamily => ({
  role: 'Repas complet',
  prepTime: 24,
  cookTime: 30,
  difficulty: 'Facile',
  budget: 'Moyen',
  servings: 4,
  baseCalories: 260,
  baseProtein: 7,
  diet: 'vegan',
  allergens: [],
  season: 'Toute l’année',
  familyScore: 4.7,
  batchable: true,
  bentoSafe: false,
  leftoverFriendly: true,
  tags: [],
  emoji: '🥢',
  palette: ['#C84A32', '#D9A441'],
  ...value,
})

const mapoVariants = makeVariants([
  ['niurou-mo', 'au bœuf haché', '牛肉末', 'niúròu mò', 'bœuf haché', 260, 'g', 'omnivore', [], 250, 28],
  ['zhurou-mo', 'au porc haché', '猪肉末', 'zhūròu mò', 'porc haché', 260, 'g', 'omnivore', [], 270, 26],
  ['yangrou-mo', 'à l’agneau haché', '羊肉末', 'yángròu mò', 'agneau haché', 260, 'g', 'omnivore', [], 285, 25],
  ['jirou-mo', 'au poulet haché', '鸡肉末', 'jīròu mò', 'poulet haché', 260, 'g', 'omnivore', [], 205, 29],
  ['xianggu', 'aux shiitakés', '香菇', 'xiānggū', 'shiitakés frais', 300, 'g', 'vegan', [], 75, 7],
  ['xingbaogu', 'aux pleurotes du panicaut', '杏鲍菇', 'xìngbàogū', 'pleurotes du panicaut', 320, 'g', 'vegan', [], 90, 8],
  ['douchi-suji', 'au tofu fumé', '豆豉素鸡', 'dòuchǐ sùjī', 'tofu fumé', 300, 'g', 'vegan', ['Soja'], 185, 20],
  ['qiezi', 'à l’aubergine chinoise', '茄子', 'qiézi', 'aubergines chinoises', 420, 'g', 'vegan', [], 105, 4],
  ['qingwandou', 'aux petits pois frais', '青豌豆', 'qīng wāndòu', 'petits pois frais', 300, 'g', 'vegan', [], 180, 12],
  ['dongsun', 'aux pousses de bambou', '冬笋', 'dōngsǔn', 'pousses de bambou', 340, 'g', 'vegan', [], 70, 5],
])

const gongbaoVariants = makeVariants([
  ['jiding', 'au poulet traditionnel', '鸡丁', 'jīdīng', 'cuisses de poulet désossées', 600, 'g', 'omnivore', [], 220, 35],
  ['yading', 'au canard', '鸭丁', 'yādīng', 'magret de canard', 560, 'g', 'omnivore', [], 285, 29],
  ['niurou', 'au bœuf', '牛肉', 'niúròu', 'rumsteck de bœuf', 560, 'g', 'omnivore', [], 255, 34],
  ['zhurou', 'au porc', '猪肉', 'zhūròu', 'filet de porc', 560, 'g', 'omnivore', [], 230, 33],
  ['xiaren', 'aux crevettes', '虾仁', 'xiārén', 'crevettes décortiquées', 520, 'g', 'pescetarian', ['Crustacés'], 150, 28],
  ['doufu', 'au tofu ferme', '豆腐', 'dòufu', 'tofu ferme', 520, 'g', 'vegan', ['Soja'], 165, 18],
  ['caihua', 'au chou-fleur', '菜花', 'càihuā', 'chou-fleur', 620, 'g', 'vegan', [], 105, 8],
  ['lianou', 'à la racine de lotus', '莲藕', 'lián’ǒu', 'racine de lotus', 560, 'g', 'vegan', [], 155, 7],
  ['xingbaogu', 'aux pleurotes du panicaut', '杏鲍菇', 'xìngbàogū', 'pleurotes du panicaut', 520, 'g', 'vegan', [], 90, 8],
  ['yaoguoren', 'aux noix de cajou', '腰果仁', 'yāoguǒrén', 'noix de cajou', 240, 'g', 'vegan', ['Fruits à coque'], 395, 13],
])

const shuizhuVariants = makeVariants([
  ['niurou', 'au bœuf', '牛肉', 'niúròu', 'bœuf tendre', 620, 'g', 'omnivore', [], 260, 36],
  ['roupian', 'au porc', '肉片', 'ròupiàn', 'filet de porc', 620, 'g', 'omnivore', [], 235, 35],
  ['yupian', 'au poisson blanc', '鱼片', 'yúpiàn', 'filets de poisson blanc', 680, 'g', 'pescetarian', ['Poisson'], 155, 32],
  ['jipian', 'au poulet', '鸡片', 'jīpiàn', 'blancs de poulet', 620, 'g', 'omnivore', [], 205, 38],
  ['xiaren', 'aux crevettes', '虾仁', 'xiārén', 'crevettes décortiquées', 560, 'g', 'pescetarian', ['Crustacés'], 155, 30],
  ['yangrou', 'à l’agneau', '羊肉', 'yángròu', 'gigot d’agneau', 620, 'g', 'omnivore', [], 285, 34],
  ['doufu', 'au tofu', '豆腐', 'dòufu', 'tofu ferme', 600, 'g', 'vegan', ['Soja'], 185, 21],
  ['mogu', 'aux champignons', '蘑菇', 'mógū', 'champignons variés', 600, 'g', 'vegan', [], 95, 9],
  ['lianou', 'à la racine de lotus', '莲藕', 'lián’ǒu', 'racine de lotus', 620, 'g', 'vegan', [], 170, 8],
  ['tudoupian', 'aux pommes de terre en lamelles', '土豆片', 'tǔdòupiàn', 'pommes de terre', 680, 'g', 'vegan', [], 205, 6],
])

const yuxiangVariants = makeVariants([
  ['qiezi', 'à l’aubergine', '茄子', 'qiézi', 'aubergines chinoises', 720, 'g', 'vegan', [], 180, 5],
  ['rousi', 'au porc effiloché', '肉丝', 'ròusī', 'porc en fines lanières', 560, 'g', 'omnivore', [], 245, 33],
  ['jisi', 'au poulet effiloché', '鸡丝', 'jīsī', 'poulet en fines lanières', 560, 'g', 'omnivore', [], 205, 36],
  ['doufu', 'au tofu', '豆腐', 'dòufu', 'tofu ferme', 560, 'g', 'vegan', ['Soja'], 175, 20],
  ['xianggu', 'aux shiitakés', '香菇', 'xiānggū', 'shiitakés frais', 520, 'g', 'vegan', [], 90, 9],
  ['lianou', 'à la racine de lotus', '莲藕', 'lián’ǒu', 'racine de lotus', 620, 'g', 'vegan', [], 170, 8],
  ['tudousi', 'aux pommes de terre râpées', '土豆丝', 'tǔdòusī', 'pommes de terre à chair ferme', 680, 'g', 'vegan', [], 210, 6],
  ['dongsun', 'aux pousses de bambou', '冬笋', 'dōngsǔn', 'pousses de bambou', 580, 'g', 'vegan', [], 75, 6],
  ['sijidou', 'aux haricots verts', '四季豆', 'sìjìdòu', 'haricots verts', 620, 'g', 'vegan', [], 115, 8],
  ['caihua', 'au chou-fleur', '菜花', 'càihuā', 'chou-fleur', 680, 'g', 'vegan', [], 115, 9],
])

const hongshaoVariants = makeVariants([
  ['wuhuarou', 'à la poitrine de porc', '五花肉', 'wǔhuāròu', 'poitrine de porc', 760, 'g', 'omnivore', [], 410, 28],
  ['niunan', 'au paleron de bœuf', '牛腩', 'niúnǎn', 'paleron de bœuf', 760, 'g', 'omnivore', [], 315, 38],
  ['jichi', 'aux ailes de poulet', '鸡翅', 'jīchì', 'ailes de poulet', 900, 'g', 'omnivore', [], 300, 31],
  ['paigu', 'aux travers de porc', '排骨', 'páigǔ', 'travers de porc', 900, 'g', 'omnivore', [], 355, 33],
  ['yu', 'au poisson entier', '鱼', 'yú', 'poisson entier vidé', 950, 'g', 'pescetarian', ['Poisson'], 190, 34],
  ['doufu', 'au tofu frit', '豆腐', 'dòufu', 'tofu ferme frit', 600, 'g', 'vegan', ['Soja'], 225, 22],
  ['qiezi', 'à l’aubergine', '茄子', 'qiézi', 'aubergines chinoises', 700, 'g', 'vegan', [], 165, 5],
  ['donggua', 'à la courge cireuse', '冬瓜', 'dōngguā', 'courge cireuse', 780, 'g', 'vegan', [], 80, 5],
  ['xianggu', 'aux shiitakés', '香菇', 'xiānggū', 'shiitakés frais', 560, 'g', 'vegan', [], 95, 10],
  ['houtougu', 'à l’hydne hérisson', '猴头菇', 'hóutóugū', 'hydne hérisson', 520, 'g', 'vegan', [], 90, 11],
])

const scallionNoodleVariants = makeVariants([
  ['dapai', 'à la côte de porc', '大排', 'dàpái', 'côtes de porc désossées', 600, 'g', 'omnivore', [], 310, 34],
  ['rousi', 'au porc effiloché', '肉丝', 'ròusī', 'porc en lanières', 480, 'g', 'omnivore', [], 235, 31],
  ['xiaren', 'aux crevettes', '虾仁', 'xiārén', 'crevettes décortiquées', 460, 'g', 'pescetarian', ['Crustacés'], 145, 26],
  ['xunyu', 'au poisson fumé', '熏鱼', 'xūnyú', 'poisson fumé à la shanghaïenne', 520, 'g', 'pescetarian', ['Poisson'], 220, 30],
  ['xiehuang', 'au corail de crabe', '蟹黄', 'xièhuáng', 'chair et corail de crabe', 360, 'g', 'pescetarian', ['Crustacés'], 190, 24],
  ['jiangniurou', 'au bœuf braisé', '酱牛肉', 'jiàng niúròu', 'bœuf braisé en tranches', 500, 'g', 'omnivore', [], 260, 35],
  ['jisi', 'au poulet effiloché', '鸡丝', 'jīsī', 'poulet poché effiloché', 480, 'g', 'omnivore', [], 195, 35],
  ['xianggu', 'aux shiitakés', '香菇', 'xiānggū', 'shiitakés frais', 420, 'g', 'vegan', [], 80, 8],
  ['yousun', 'aux pousses de bambou', '油笋', 'yóusǔn', 'pousses de bambou', 460, 'g', 'vegan', [], 70, 5],
  ['qingcai', 'aux légumes verts', '青菜', 'qīngcài', 'bok choy', 560, 'g', 'vegan', [], 65, 7],
])

const claypotRiceVariants = makeVariants([
  ['lachang', 'à la saucisse cantonaise', '腊肠', 'làcháng', 'saucisses cantonaises', 360, 'g', 'omnivore', [], 360, 22],
  ['larou', 'au porc salé-séché', '腊肉', 'làròu', 'poitrine de porc salée-séchée', 420, 'g', 'omnivore', [], 390, 25],
  ['xianggu-ji', 'au poulet et shiitakés', '香菇鸡', 'xiānggū jī', 'cuisses de poulet et shiitakés', 680, 'g', 'omnivore', [], 285, 39],
  ['wolu-niurou', 'au bœuf mariné', '窝蛋牛肉', 'wōdàn niúròu', 'bœuf mariné', 560, 'g', 'omnivore', ['Œuf'], 275, 35],
  ['huangshan', 'à l’anguille jaune', '黄鳝', 'huángshàn', 'anguille jaune préparée', 560, 'g', 'pescetarian', ['Poisson'], 220, 31],
  ['douchi-paigu', 'aux travers et haricots noirs', '豆豉排骨', 'dòuchǐ páigǔ', 'travers de porc', 680, 'g', 'omnivore', [], 340, 32],
  ['xianyu-roubing', 'au poisson salé et porc', '咸鱼肉饼', 'xiányú ròubǐng', 'porc haché et poisson salé', 580, 'g', 'omnivore', ['Poisson'], 315, 31],
  ['shaoya', 'au canard rôti', '烧鸭', 'shāoyā', 'canard rôti cantonais', 560, 'g', 'omnivore', [], 330, 28],
  ['xiaren', 'aux crevettes et ail', '蒜香虾仁', 'suànxiāng xiārén', 'crevettes décortiquées', 500, 'g', 'pescetarian', ['Crustacés'], 160, 28],
  ['doufu-xianggu', 'au tofu et shiitakés', '豆腐香菇', 'dòufu xiānggū', 'tofu ferme et shiitakés', 600, 'g', 'vegan', ['Soja'], 190, 19],
])

const cantoneseSteamVariants = makeVariants([
  ['luyu', 'au bar entier', '鲈鱼', 'lúyú', 'bar entier vidé', 1000, 'g', 'pescetarian', ['Poisson'], 180, 38],
  ['duobaoyu', 'au turbot', '多宝鱼', 'duōbǎoyú', 'turbot entier vidé', 1050, 'g', 'pescetarian', ['Poisson'], 195, 39],
  ['liyu', 'à la carpe', '鲤鱼', 'lǐyú', 'carpe entière vidée', 1100, 'g', 'pescetarian', ['Poisson'], 205, 37],
  ['suannir-fensi', 'aux coquilles Saint-Jacques', '蒜蓉粉丝扇贝', 'suànróng fěnsī shànbèi', 'coquilles Saint-Jacques', 16, 'pièces', 'pescetarian', ['Mollusques'], 150, 25],
  ['daxia', 'aux grosses crevettes', '清蒸大虾', 'qīngzhēng dàxiā', 'grosses crevettes entières', 720, 'g', 'pescetarian', ['Crustacés'], 175, 31],
  ['xianggu-ji', 'au poulet et shiitakés', '香菇蒸鸡', 'xiānggū zhēng jī', 'cuisses de poulet', 760, 'g', 'omnivore', [], 265, 39],
  ['xianyu-roubing', 'au palet de porc et poisson salé', '咸鱼蒸肉饼', 'xiányú zhēng ròubǐng', 'porc haché et poisson salé', 620, 'g', 'omnivore', ['Poisson'], 320, 32],
  ['douchi-paigu', 'aux travers et haricots noirs', '豉汁蒸排骨', 'chǐzhī zhēng páigǔ', 'travers de porc', 720, 'g', 'omnivore', [], 345, 33],
  ['meicai-doufu', 'au tofu et légumes conservés', '梅菜蒸豆腐', 'méicài zhēng dòufu', 'tofu ferme et feuilles de moutarde', 680, 'g', 'vegan', ['Soja'], 190, 20],
  ['roumo-zhengdan', 'aux œufs et porc haché', '肉末蒸蛋', 'ròumò zhēngdàn', 'œufs et porc haché', 8, 'pièces', 'omnivore', ['Œuf'], 280, 28],
])

const hakkaStuffedTofuVariants = makeVariants([
  ['zhurou-xiaren', 'au porc et crevettes', '猪肉虾仁馅', 'zhūròu xiārén xiàn', 'porc haché et crevettes', 520, 'g', 'omnivore', ['Crustacés'], 300, 31],
  ['yuhua', 'à la farce de poisson', '鱼滑馅', 'yúhuá xiàn', 'pâte de poisson blanc', 500, 'g', 'pescetarian', ['Poisson'], 175, 28],
  ['xianggu-jirou', 'au poulet et shiitakés', '香菇鸡肉馅', 'xiānggū jīròu xiàn', 'poulet haché et shiitakés', 520, 'g', 'omnivore', [], 225, 31],
  ['niurou', 'au bœuf', '牛肉馅', 'niúròu xiàn', 'bœuf haché', 500, 'g', 'omnivore', [], 265, 30],
  ['xiaren', 'aux crevettes', '鲜虾馅', 'xiānxiā xiàn', 'crevettes hachées', 500, 'g', 'pescetarian', ['Crustacés'], 150, 27],
  ['xianyu-zhurou', 'au porc et poisson salé', '咸鱼猪肉馅', 'xiányú zhūròu xiàn', 'porc haché et poisson salé', 520, 'g', 'omnivore', ['Poisson'], 290, 30],
  ['xianggu-banli', 'aux shiitakés et châtaignes', '香菇板栗馅', 'xiānggū bǎnlì xiàn', 'shiitakés et châtaignes', 520, 'g', 'vegan', [], 185, 9],
  ['biqi-dougan', 'aux châtaignes d’eau et tofu séché', '荸荠豆干馅', 'bíqí dòugān xiàn', 'châtaignes d’eau et tofu séché', 520, 'g', 'vegan', ['Soja'], 175, 17],
  ['meicai-zhurou', 'au porc et moutarde conservée', '梅菜猪肉馅', 'méicài zhūròu xiàn', 'porc haché et moutarde conservée', 520, 'g', 'omnivore', [], 285, 29],
  ['yutou-zhurou', 'au taro et porc', '芋头猪肉馅', 'yùtou zhūròu xiàn', 'taro et porc haché', 560, 'g', 'omnivore', [], 300, 27],
])

const chaozhouCongeeVariants = makeVariants([
  ['lushui-ya', 'au canard braisé aux épices', '卤水鸭', 'lǔshuǐ yā', 'canard braisé chaozhou', 620, 'g', 'omnivore', [], 310, 29],
  ['qingzheng-yu', 'au poisson vapeur', '清蒸鱼', 'qīngzhēng yú', 'poisson entier', 850, 'g', 'pescetarian', ['Poisson'], 180, 34],
  ['xianyu', 'au poisson salé poêlé', '煎咸鱼', 'jiān xiányú', 'poisson salé', 260, 'g', 'pescetarian', ['Poisson'], 205, 26],
  ['caipu-dan', 'à l’omelette au radis conservé', '菜脯蛋', 'càipǔ dàn', 'œufs et radis conservé', 8, 'pièces', 'vegetarian', ['Œuf'], 240, 21],
  ['suancai-zhurou', 'au porc et feuilles de moutarde', '酸菜猪肉', 'suāncài zhūròu', 'porc et feuilles de moutarde acidulées', 560, 'g', 'omnivore', [], 260, 30],
  ['lushui-doufu', 'au tofu braisé', '卤水豆腐', 'lǔshuǐ dòufu', 'tofu ferme braisé', 580, 'g', 'vegan', ['Soja'], 185, 20],
  ['chaokongxincai', 'au liseron d’eau sauté', '炒空心菜', 'chǎo kōngxīncài', 'liseron d’eau', 620, 'g', 'vegan', [], 100, 8],
  ['chiyou-shenghao', 'aux huîtres vapeur', '豉油生蚝', 'chǐyóu shēngháo', 'huîtres en coquille', 20, 'pièces', 'pescetarian', ['Mollusques'], 165, 25],
  ['lushui-huasheng', 'aux arachides braisées', '卤水花生', 'lǔshuǐ huāshēng', 'arachides en coque', 420, 'g', 'vegan', ['Arachides'], 310, 13],
  ['furu-shicai', 'aux légumes et tofu fermenté', '腐乳时菜', 'fǔrǔ shícài', 'légumes verts et tofu fermenté', 620, 'g', 'vegan', ['Soja'], 125, 10],
])

const zhajiangVariants = makeVariants([
  ['wuhuarou', 'à la poitrine de porc', '五花肉丁', 'wǔhuāròu dīng', 'poitrine de porc en dés', 520, 'g', 'omnivore', [], 340, 27],
  ['zhurou-mo', 'au porc haché', '猪肉末', 'zhūròu mò', 'porc haché', 520, 'g', 'omnivore', [], 275, 29],
  ['niurou', 'au bœuf', '牛肉丁', 'niúròu dīng', 'bœuf en petits dés', 520, 'g', 'omnivore', [], 270, 31],
  ['yangrou', 'à l’agneau', '羊肉丁', 'yángròu dīng', 'agneau en petits dés', 520, 'g', 'omnivore', [], 290, 29],
  ['jirou', 'au poulet', '鸡肉丁', 'jīròu dīng', 'poulet en petits dés', 520, 'g', 'omnivore', [], 210, 32],
  ['xungandoufu', 'au tofu fumé', '熏干豆腐', 'xūngān dòufu', 'tofu fumé', 520, 'g', 'vegan', ['Soja'], 190, 21],
  ['xianggu', 'aux shiitakés', '香菇', 'xiānggū', 'shiitakés frais', 480, 'g', 'vegan', [], 85, 8],
  ['qiezi', 'à l’aubergine', '茄子丁', 'qiézi dīng', 'aubergines chinoises', 620, 'g', 'vegan', [], 125, 5],
  ['maodou', 'aux fèves de soja vertes', '毛豆', 'máodòu', 'fèves de soja vertes', 420, 'g', 'vegan', ['Soja'], 245, 23],
  ['sanxian-gu', 'aux trois champignons', '三鲜菇', 'sānxiān gū', 'shiitakés, pleurotes et shimeji', 540, 'g', 'vegan', [], 95, 10],
])

const beijingHotpotVariants = makeVariants([
  ['yangrou', 'à l’agneau finement tranché', '鲜切羊肉', 'xiānqiē yángròu', 'gigot d’agneau en tranches fines', 760, 'g', 'omnivore', [], 305, 38],
  ['yangshangnao', 'à l’épaule d’agneau', '羊上脑', 'yáng shàngnǎo', 'épaule d’agneau persillée', 760, 'g', 'omnivore', [], 325, 36],
  ['niurou', 'au bœuf', '鲜切牛肉', 'xiānqiē niúròu', 'faux-filet de bœuf en tranches fines', 760, 'g', 'omnivore', [], 285, 40],
  ['niubaiye', 'au feuillet de bœuf', '牛百叶', 'niúbǎiyè', 'feuillet de bœuf nettoyé', 620, 'g', 'omnivore', [], 170, 27],
  ['zhurou', 'au porc', '鲜切猪肉', 'xiānqiē zhūròu', 'échine de porc en tranches fines', 720, 'g', 'omnivore', [], 295, 37],
  ['jipian', 'au poulet', '鲜鸡片', 'xiān jīpiàn', 'poulet en tranches fines', 720, 'g', 'omnivore', [], 215, 41],
  ['yupian', 'au poisson', '鲜鱼片', 'xiān yúpiàn', 'poisson blanc en fines tranches', 720, 'g', 'pescetarian', ['Poisson'], 160, 34],
  ['xiaren', 'aux crevettes', '鲜虾仁', 'xiān xiārén', 'crevettes décortiquées', 620, 'g', 'pescetarian', ['Crustacés'], 155, 32],
  ['doufupi', 'aux feuilles de tofu', '豆腐皮', 'dòufupí', 'feuilles de tofu', 560, 'g', 'vegan', ['Soja'], 220, 24],
  ['junzi-pinyin', 'aux champignons assortis', '菌子拼盘', 'jūnzi pīnpán', 'champignons assortis', 720, 'g', 'vegan', [], 110, 12],
])

const biangbiangVariants = makeVariants([
  ['youpo', 'à l’huile pimentée', '油泼', 'yóupō', 'piment en flocons et ail', 90, 'g', 'vegan', [], 110, 3],
  ['larou-zaosao', 'à la sauce de porc', '腊汁肉臊子', 'làzhī ròu sàozi', 'porc braisé émietté', 520, 'g', 'omnivore', [], 310, 30],
  ['niurou', 'au bœuf braisé', '红烧牛肉', 'hóngshāo niúròu', 'bœuf braisé', 560, 'g', 'omnivore', [], 300, 36],
  ['fanqie-jidan', 'à la tomate et aux œufs', '番茄鸡蛋', 'fānqié jīdàn', 'tomates et œufs', 760, 'g', 'vegetarian', ['Œuf'], 245, 20],
  ['ziran-yangrou', 'à l’agneau au cumin', '孜然羊肉', 'zīrán yángròu', 'agneau au cumin', 560, 'g', 'omnivore', [], 320, 33],
  ['lazi-jiding', 'au poulet pimenté', '辣子鸡丁', 'làzi jīdīng', 'poulet en dés', 560, 'g', 'omnivore', [], 245, 35],
  ['mala-doufu', 'au tofu málà', '麻辣豆腐', 'málà dòufu', 'tofu ferme', 560, 'g', 'vegan', ['Soja'], 180, 20],
  ['xianggu-muer', 'aux shiitakés et oreilles-de-Judas', '香菇木耳', 'xiānggū mù’ěr', 'shiitakés et oreilles-de-Judas', 520, 'g', 'vegan', [], 85, 9],
  ['bocai', 'aux épinards', '菠菜', 'bōcài', 'épinards frais', 620, 'g', 'vegan', [], 85, 10],
  ['suancai', 'aux légumes saumurés', '酸菜', 'suāncài', 'feuilles de moutarde saumurées', 420, 'g', 'vegan', [], 60, 4],
])

const lanzhouNoodleVariants = makeVariants([
  ['maoxi', 'aux nouilles « máoxì » très fines', '毛细', 'máoxì', 'nouilles tirées máoxì', 680, 'g', 'omnivore', ['Gluten'], 285, 10],
  ['xi', 'aux nouilles « xì » fines', '细', 'xì', 'nouilles tirées xì', 680, 'g', 'omnivore', ['Gluten'], 285, 10],
  ['erxi', 'aux nouilles « èrxì »', '二细', 'èrxì', 'nouilles tirées èrxì', 680, 'g', 'omnivore', ['Gluten'], 290, 10],
  ['sanxi', 'aux nouilles « sānxì »', '三细', 'sānxì', 'nouilles tirées sānxì', 680, 'g', 'omnivore', ['Gluten'], 290, 10],
  ['jiuye', 'aux nouilles en feuille de ciboulette', '韭叶', 'jiǔyè', 'nouilles tirées jiǔyè', 680, 'g', 'omnivore', ['Gluten'], 295, 10],
  ['qiaomaileng', 'aux nouilles « arête de sarrasin »', '荞麦棱', 'qiáomài léng', 'nouilles tirées qiáomài léng', 680, 'g', 'omnivore', ['Gluten'], 295, 10],
  ['kuan', 'aux nouilles larges', '宽', 'kuān', 'nouilles tirées kuān', 680, 'g', 'omnivore', ['Gluten'], 300, 10],
  ['dakuan', 'aux nouilles très larges', '大宽', 'dàkuān', 'nouilles tirées dàkuān', 680, 'g', 'omnivore', ['Gluten'], 300, 10],
  ['houkuan', 'aux nouilles larges épaisses', '厚宽', 'hòukuān', 'nouilles tirées hòukuān', 680, 'g', 'omnivore', ['Gluten'], 305, 10],
  ['dajiuye', 'aux grandes nouilles en feuille', '大韭叶', 'dà jiǔyè', 'nouilles tirées dà jiǔyè', 680, 'g', 'omnivore', ['Gluten'], 305, 10],
])

const xinjiangSkewerVariants = makeVariants([
  ['yangrou', 'à l’agneau classique', '羊肉串', 'yángròu chuàn', 'épaule d’agneau', 760, 'g', 'omnivore', [], 335, 37],
  ['yangpai', 'aux côtes d’agneau', '羊排串', 'yángpái chuàn', 'côtes d’agneau', 900, 'g', 'omnivore', [], 390, 34],
  ['niurou', 'au bœuf', '牛肉串', 'niúròu chuàn', 'bœuf à griller', 760, 'g', 'omnivore', [], 285, 40],
  ['jirou', 'au poulet', '鸡肉串', 'jīròu chuàn', 'haut de cuisse de poulet', 760, 'g', 'omnivore', [], 235, 40],
  ['yanggan', 'au foie d’agneau', '羊肝串', 'yánggān chuàn', 'foie d’agneau', 680, 'g', 'omnivore', [], 210, 34],
  ['yangxin', 'au cœur d’agneau', '羊心串', 'yángxīn chuàn', 'cœur d’agneau', 680, 'g', 'omnivore', [], 225, 35],
  ['yangyao', 'aux rognons d’agneau', '羊腰串', 'yángyāo chuàn', 'rognons d’agneau', 680, 'g', 'omnivore', [], 245, 31],
  ['kaoyu', 'au poisson', '烤鱼串', 'kǎoyú chuàn', 'poisson ferme', 720, 'g', 'pescetarian', ['Poisson'], 175, 34],
  ['doufu', 'au tofu', '烤豆腐串', 'kǎo dòufu chuàn', 'tofu ferme', 680, 'g', 'vegan', ['Soja'], 195, 23],
  ['mogu', 'aux champignons', '烤蘑菇串', 'kǎo mógū chuàn', 'pleurotes et shiitakés', 720, 'g', 'vegan', [], 105, 11],
])

const ironPotStewVariants = makeVariants([
  ['daye', 'à l’oie fermière', '大鹅', 'dàyé', 'oie fermière en morceaux', 1200, 'g', 'omnivore', [], 380, 36],
  ['xiaoji', 'au poulet fermier', '小鸡', 'xiǎojī', 'poulet fermier en morceaux', 1100, 'g', 'omnivore', [], 285, 39],
  ['paigu', 'aux travers de porc', '排骨', 'páigǔ', 'travers de porc', 1050, 'g', 'omnivore', [], 365, 34],
  ['jiangyu', 'au poisson de rivière', '江鱼', 'jiāngyú', 'poisson de rivière entier', 1100, 'g', 'pescetarian', ['Poisson'], 205, 37],
  ['niurou', 'au bœuf', '牛肉', 'niúròu', 'bœuf à braiser', 900, 'g', 'omnivore', [], 325, 41],
  ['yangrou', 'à l’agneau', '羊肉', 'yángròu', 'épaule d’agneau', 900, 'g', 'omnivore', [], 345, 38],
  ['wuhuarou', 'à la poitrine de porc', '五花肉', 'wǔhuāròu', 'poitrine de porc', 850, 'g', 'omnivore', [], 410, 29],
  ['doufu-mogu', 'au tofu et champignons', '豆腐蘑菇', 'dòufu mógū', 'tofu ferme et champignons', 820, 'g', 'vegan', ['Soja'], 210, 23],
  ['baicai-tudou', 'au chou chinois et pommes de terre', '白菜土豆', 'báicài tǔdòu', 'chou chinois et pommes de terre', 1100, 'g', 'vegan', [], 180, 10],
  ['doujiao-nangua', 'aux haricots et potiron', '豆角南瓜', 'dòujiǎo nánguā', 'haricots longs et potiron', 1100, 'g', 'vegan', [], 195, 11],
])

const choppedChiliSteamVariants = makeVariants([
  ['yutou', 'à la tête de poisson', '鱼头', 'yútóu', 'tête de carpe argentée', 1300, 'g', 'pescetarian', ['Poisson'], 220, 35],
  ['luyu', 'au bar', '鲈鱼', 'lúyú', 'bar entier vidé', 1000, 'g', 'pescetarian', ['Poisson'], 180, 38],
  ['liyu', 'à la carpe', '鲤鱼', 'lǐyú', 'carpe entière vidée', 1100, 'g', 'pescetarian', ['Poisson'], 205, 37],
  ['daxia', 'aux crevettes', '大虾', 'dàxiā', 'grosses crevettes', 760, 'g', 'pescetarian', ['Crustacés'], 175, 32],
  ['shanbei-fensi', 'aux Saint-Jacques et vermicelles', '扇贝粉丝', 'shànbèi fěnsī', 'coquilles Saint-Jacques et vermicelles', 16, 'pièces', 'pescetarian', ['Mollusques'], 185, 26],
  ['jikuai', 'au poulet', '鸡块', 'jīkuài', 'cuisses de poulet en morceaux', 820, 'g', 'omnivore', [], 270, 42],
  ['paigu', 'aux travers de porc', '排骨', 'páigǔ', 'travers de porc', 820, 'g', 'omnivore', [], 350, 35],
  ['doufu', 'au tofu', '豆腐', 'dòufu', 'tofu ferme', 700, 'g', 'vegan', ['Soja'], 190, 22],
  ['qiezi', 'à l’aubergine', '茄子', 'qiézi', 'aubergines chinoises', 760, 'g', 'vegan', [], 135, 6],
  ['jinzhengu', 'aux champignons enoki', '金针菇', 'jīnzhēngū', 'champignons enoki', 700, 'g', 'vegan', [], 100, 10],
])

const redLeesVariants = makeVariants([
  ['wuhuarou', 'à la poitrine de porc', '五花肉', 'wǔhuāròu', 'poitrine de porc', 760, 'g', 'omnivore', [], 405, 28],
  ['paigu', 'aux travers de porc', '排骨', 'páigǔ', 'travers de porc', 860, 'g', 'omnivore', [], 360, 34],
  ['jirou', 'au poulet', '鸡肉', 'jīròu', 'cuisses de poulet', 820, 'g', 'omnivore', [], 270, 42],
  ['yarou', 'au canard', '鸭肉', 'yāròu', 'cuisses de canard', 820, 'g', 'omnivore', [], 335, 34],
  ['niunan', 'au bœuf', '牛腩', 'niúnǎn', 'paleron de bœuf', 760, 'g', 'omnivore', [], 320, 39],
  ['yu', 'au poisson', '鱼', 'yú', 'poisson blanc ferme', 760, 'g', 'pescetarian', ['Poisson'], 175, 35],
  ['manyu', 'à l’anguille', '鳗鱼', 'mányú', 'anguille préparée', 720, 'g', 'pescetarian', ['Poisson'], 260, 32],
  ['doufu', 'au tofu', '豆腐', 'dòufu', 'tofu ferme', 680, 'g', 'vegan', ['Soja'], 190, 22],
  ['dongsun', 'aux pousses de bambou', '冬笋', 'dōngsǔn', 'pousses de bambou', 720, 'g', 'vegan', [], 85, 7],
  ['xianggu', 'aux shiitakés', '香菇', 'xiānggū', 'shiitakés frais', 620, 'g', 'vegan', [], 100, 11],
])

const crossingBridgeVariants = makeVariants([
  ['jirou', 'au poulet', '鸡肉', 'jīròu', 'poulet fermier émincé', 520, 'g', 'omnivore', [], 210, 34],
  ['liji', 'au filet de porc', '里脊肉', 'lǐjǐròu', 'filet de porc émincé', 520, 'g', 'omnivore', [], 235, 33],
  ['niurou', 'au bœuf', '牛肉', 'niúròu', 'bœuf émincé', 520, 'g', 'omnivore', [], 265, 34],
  ['yupian', 'au poisson', '鱼片', 'yúpiàn', 'poisson blanc en lamelles', 560, 'g', 'omnivore', ['Poisson'], 155, 31],
  ['xiaren', 'aux crevettes', '虾仁', 'xiārén', 'crevettes décortiquées', 500, 'g', 'omnivore', ['Crustacés'], 150, 28],
  ['yarou', 'au canard', '鸭肉', 'yāròu', 'magret de canard émincé', 520, 'g', 'omnivore', [], 285, 29],
  ['anchundan', 'aux œufs de caille', '鹌鹑蛋', 'ānchúndàn', 'œufs de caille', 24, 'pièces', 'omnivore', ['Œuf'], 205, 18],
  ['doufu', 'au tofu', '豆腐', 'dòufu', 'tofu ferme', 560, 'g', 'omnivore', ['Soja'], 175, 20],
  ['junzi', 'aux champignons du Yunnan', '云南菌子', 'Yúnnán jūnzi', 'champignons cultivés variés', 620, 'g', 'omnivore', [], 100, 11],
  ['xuanwei-huotui', 'au jambon de Xuanwei', '宣威火腿', 'Xuānwēi huǒtuǐ', 'jambon de Xuanwei', 360, 'g', 'omnivore', [], 285, 29],
])

const ningboRiceCakeVariants = makeVariants([
  ['qingxie', 'au crabe bleu', '青蟹', 'qīngxiè', 'crabe bleu en morceaux', 900, 'g', 'pescetarian', ['Crustacés'], 210, 29],
  ['xiaren', 'aux crevettes', '虾仁', 'xiārén', 'crevettes décortiquées', 520, 'g', 'pescetarian', ['Crustacés'], 150, 28],
  ['huangyu', 'au maigre jaune', '黄鱼', 'huángyú', 'filets de maigre jaune', 620, 'g', 'pescetarian', ['Poisson'], 180, 34],
  ['youyu', 'au calamar', '鱿鱼', 'yóuyú', 'calamar nettoyé', 600, 'g', 'pescetarian', ['Mollusques'], 145, 27],
  ['xuelicai-rousi', 'au porc et chou-neige', '雪里菜肉丝', 'xuělǐcài ròusī', 'porc effiloché et chou-neige', 620, 'g', 'omnivore', [], 250, 31],
  ['jirou', 'au poulet', '鸡肉', 'jīròu', 'haut de cuisse de poulet', 600, 'g', 'omnivore', [], 225, 35],
  ['niurou', 'au bœuf', '牛肉', 'niúròu', 'bœuf en fines tranches', 600, 'g', 'omnivore', [], 275, 36],
  ['doufu-qingcai', 'au tofu et légumes verts', '豆腐青菜', 'dòufu qīngcài', 'tofu ferme et bok choy', 720, 'g', 'vegan', ['Soja'], 185, 21],
  ['xianggu-dongsun', 'aux shiitakés et bambou', '香菇冬笋', 'xiānggū dōngsǔn', 'shiitakés et pousses de bambou', 620, 'g', 'vegan', [], 105, 11],
  ['jicai', 'à la bourse-à-pasteur', '荠菜', 'jìcài', 'bourse-à-pasteur', 520, 'g', 'vegan', [], 80, 8],
])

const dinnerFamilies: DinnerFamily[] = [
  family({
    key: 'mapo-doufu',
    title: 'Mapo doufu du Sichuan',
    nativeTitle: '四川麻婆豆腐',
    romanizedTitle: 'Sìchuān mápó dòufu',
    description: 'Le tofu tendre mijote dans une sauce rouge au doubanjiang, aux haricots noirs fermentés et au poivre du Sichuan pour un dîner intensément parfumé.',
    culturalNote: 'Né à Chengdu, le mapo doufu recherche les sensations málà, la chaleur du piment et le picotement du poivre, tout en préservant les cubes de tofu.',
    category: 'Tofu mijoté',
    region: 'Sichuan',
    style: 'Cuisine sichuanaise',
    variants: mapoVariants,
    baseIngredients: ingredients(
      ['tofu mi-ferme', 850, 'g'], ['doubanjiang du Sichuan', 65, 'g'], ['douchi rincés', 24, 'g'],
      ['poivre du Sichuan', 10, 'g'], ['ail', 28, 'g'], ['gingembre frais', 28, 'g'],
      ['bouillon de légumes', 420, 'ml'], ['cébettes', 70, 'g'], ['huile de colza', 55, 'ml'], ['riz jasmin', 440, 'g'],
    ),
    miseEnPlace: 'Égoutter puis couper le tofu sans l’émietter, hacher finement ail, gingembre et douchi, et moudre une partie du poivre.',
    technique: 'Frire doucement doubanjiang et douchi jusqu’à ce que l’huile rougisse, mouiller puis faire glisser le tofu dans la sauce sans le briser.',
    finish: 'Lier légèrement la sauce en deux ajouts, secouer le wok au lieu de remuer et poudrer de poivre du Sichuan fraîchement moulu.',
    service: 'Servir brûlant dans un plat creux avec du riz nature, des cébettes et le supplément de poivre proposé à part.',
    prepTime: 24,
    cookTime: 24,
    baseCalories: 420,
    baseProtein: 24,
    diet: 'vegan',
    allergens: ['Soja'],
    familyScore: 4.9,
    tags: ['mapo doufu', 'málà', 'doubanjiang', 'Chengdu'],
    tip: 'Blanchir brièvement le tofu dans une eau salée le raffermit et l’assaisonne sans altérer sa texture crémeuse.',
    storage: 'Conserver deux jours au réfrigérateur; réchauffer à feu doux avec un trait de bouillon pour ne pas casser le tofu.',
    emoji: '🌶️',
    palette: ['#B5362D', '#5E392D'],
  }),
  family({
    key: 'gongbao',
    title: 'Sauté gōngbǎo aux arachides',
    nativeTitle: '宫保小炒',
    romanizedTitle: 'gōngbǎo xiǎochǎo',
    description: 'Un sauté sichuanais vif associe dés saisis, piments secs, poivre parfumé et arachides dans une sauce aigre-douce courte et brillante.',
    culturalNote: 'La version du Sichuan reste sèche, aromatique et peu sucrée; les piments parfument l’huile sans transformer le plat en sauce épaisse.',
    category: 'Sautés au wok',
    region: 'Sichuan',
    style: 'Cuisine sichuanaise',
    variants: gongbaoVariants,
    baseIngredients: ingredients(
      ['arachides grillées', 150, 'g'], ['piments erjingtiao séchés', 26, 'g'], ['poivre du Sichuan', 8, 'g'],
      ['sauce soja claire', 45, 'ml'], ['vinaigre noir de Zhenjiang', 42, 'ml'], ['sucre', 28, 'g'],
      ['gingembre frais', 32, 'g'], ['ail', 28, 'g'], ['cébettes', 100, 'g'], ['riz jasmin', 440, 'g'],
    ),
    miseEnPlace: 'Découper tous les éléments en dés comparables, mélanger la sauce à l’avance et tronçonner les piments en retirant une partie des graines.',
    technique: 'Parfumer l’huile avec piment et poivre, saisir la garniture à feu très vif puis verser la sauce sur le bord brûlant du wok.',
    finish: 'Réduire jusqu’à ce que la sauce nappe à peine, puis incorporer les arachides hors du feu pour conserver tout leur croquant.',
    service: 'Dresser immédiatement avec le riz vapeur et répartir régulièrement cébettes, piments et arachides dans chaque portion.',
    prepTime: 28,
    cookTime: 16,
    baseCalories: 440,
    baseProtein: 16,
    diet: 'vegan',
    allergens: ['Arachides', 'Soja', 'Gluten'],
    batchable: false,
    leftoverFriendly: false,
    tags: ['gōngbǎo', 'wok', 'arachides', 'Sichuan'],
    tip: 'Une sauce mesurée et un wok très chaud évitent l’effet bouilli et donnent le brillant caractéristique du plat.',
    storage: 'Conserver un jour au froid; réchauffer vivement et ajouter de nouvelles arachides juste avant de servir.',
    emoji: '🥜',
    palette: ['#A93E2E', '#D29B38'],
  }),
  family({
    key: 'shuizhu',
    title: 'Poêlon shuǐzhǔ málà',
    nativeTitle: '麻辣水煮',
    romanizedTitle: 'málà shuǐzhǔ',
    description: 'De fines tranches sont pochées sur un lit de légumes, puis couvertes de piments, de poivre du Sichuan et d’huile brûlante parfumée.',
    culturalNote: 'Dans cette technique sichuanaise, « cuit à l’eau » ne signifie pas fade : le pochage tendre contraste avec une finition d’huile puissamment aromatique.',
    category: 'Pochés pimentés',
    region: 'Sichuan et Chongqing',
    style: 'Cuisine málà',
    role: 'Plat principal',
    variants: shuizhuVariants,
    baseIngredients: ingredients(
      ['germes de soja', 380, 'g'], ['chou chinois', 480, 'g'], ['doubanjiang', 70, 'g'],
      ['piments séchés', 32, 'g'], ['poivre du Sichuan', 14, 'g'], ['ail', 38, 'g'],
      ['bouillon de légumes', 1200, 'ml'], ['huile de colza', 110, 'ml'], ['cébettes', 80, 'g'], ['riz jasmin', 440, 'g'],
    ),
    miseEnPlace: 'Trancher très finement la garniture, blanchir séparément les légumes et préparer piments, ail et poivre dans trois coupelles.',
    technique: 'Construire le bouillon avec le doubanjiang, pocher brièvement la garniture par petites quantités puis la déposer sur les légumes.',
    finish: 'Coiffer de piments, ail et poivre concassé, puis verser prudemment une petite quantité d’huile fumante pour libérer les parfums.',
    service: 'Présenter le poêlon au centre de la table avec riz nature et une écumoire afin que chacun prélève sans emporter trop d’huile.',
    prepTime: 30,
    cookTime: 26,
    baseCalories: 390,
    baseProtein: 12,
    diet: 'vegan',
    allergens: ['Soja'],
    difficulty: 'Intermédiaire',
    budget: 'Moyen',
    batchable: false,
    leftoverFriendly: false,
    tags: ['shuǐzhǔ', 'málà', 'pochage', 'Chongqing'],
    tip: 'Une marinade très légère à la fécule protège les tranches pendant le pochage et maintient un bouillon net.',
    storage: 'Réfrigérer au maximum un jour; retirer l’excédent d’huile et réchauffer sans refaire bouillir la garniture.',
    emoji: '🔥',
    palette: ['#B62F29', '#4D2B28'],
  }),
  family({
    key: 'yuxiang',
    title: 'Préparation yúxiāng aigre-piquante',
    nativeTitle: '鱼香家常菜',
    romanizedTitle: 'yúxiāng jiācháng cài',
    description: 'La sauce dite « parfum de poisson » équilibre piment mariné, gingembre, ail, cébette, vinaigre et sucre autour d’une garniture sautée.',
    culturalNote: 'Malgré son nom, le profil yúxiāng ne contient traditionnellement pas de poisson : il reprend les aromates autrefois employés pour cuisiner celui-ci.',
    category: 'Sautés aigres-piquants',
    region: 'Sichuan',
    style: 'Cuisine sichuanaise familiale',
    variants: yuxiangVariants,
    baseIngredients: ingredients(
      ['piments rouges marinés', 65, 'g'], ['doubanjiang', 38, 'g'], ['vinaigre noir', 55, 'ml'],
      ['sauce soja claire', 38, 'ml'], ['sucre', 38, 'g'], ['gingembre frais', 32, 'g'],
      ['ail', 32, 'g'], ['cébettes', 90, 'g'], ['fécule de pomme de terre', 18, 'g'], ['riz jasmin', 440, 'g'],
    ),
    miseEnPlace: 'Tailler la garniture de façon uniforme, hacher les trois aromates et dissoudre sucre et fécule dans les liquides.',
    technique: 'Saisir la garniture, frire piments et doubanjiang jusqu’à coloration de l’huile, puis réunir le tout sur feu vif.',
    finish: 'Verser la sauce mélangée, remuer seulement jusqu’à ce qu’elle devienne brillante et ajouter la partie verte des cébettes.',
    service: 'Servir sans attendre avec du riz vapeur afin de préserver le contraste entre garniture ferme et sauce courte.',
    prepTime: 26,
    cookTime: 20,
    baseCalories: 355,
    baseProtein: 8,
    diet: 'vegan',
    allergens: ['Soja', 'Gluten'],
    bentoSafe: true,
    tags: ['yúxiāng', 'piment mariné', 'vinaigre noir', 'Sichuan'],
    tip: 'Mélangez la sauce juste avant de la verser, car la fécule retombe rapidement au fond du bol.',
    storage: 'Conserver deux jours au frais et réchauffer vivement au wok avec une cuillerée d’eau.',
    emoji: '🍆',
    palette: ['#A94332', '#69422E'],
  }),
  family({
    key: 'hongshao',
    title: 'Braisé hóngshāo au sucre roux',
    nativeTitle: '红烧家常菜',
    romanizedTitle: 'hóngshāo jiācháng cài',
    description: 'La cuisson rouge jiangnan fait doucement braiser la garniture dans soja, vin de Shaoxing, sucre candi et épices jusqu’à un glaçage acajou.',
    culturalNote: 'Le hóngshāo désigne une méthode domestique plus qu’une recette unique; le caramel, le soja et le temps produisent sa couleur profonde caractéristique.',
    category: 'Braisés rouges',
    region: 'Jiangnan',
    style: 'Cuisine de Shanghai, Jiangsu et Zhejiang',
    variants: hongshaoVariants,
    baseIngredients: ingredients(
      ['sucre candi jaune', 55, 'g'], ['sauce soja claire', 55, 'ml'], ['sauce soja foncée', 22, 'ml'],
      ['vin de Shaoxing', 90, 'ml'], ['gingembre frais', 45, 'g'], ['cébettes', 90, 'g'],
      ['anis étoilé', 3, 'pièces'], ['cannelle de Chine', 5, 'g'], ['huile de colza', 35, 'ml'], ['riz jasmin', 440, 'g'],
    ),
    miseEnPlace: 'Blanchir si nécessaire la garniture, concasser le sucre candi et nouer les cébettes pour pouvoir les retirer facilement.',
    technique: 'Colorer le sucre sans le brûler, enrober la garniture, ajouter les assaisonnements puis braiser couvert à frémissement doux.',
    finish: 'Retirer les épices, découvrir et réduire patiemment le jus en arrosant jusqu’à obtenir un glaçage rouge-brun.',
    service: 'Servir avec riz vapeur et un légume vert simplement blanchi pour équilibrer la richesse du braisage.',
    prepTime: 28,
    cookTime: 72,
    baseCalories: 390,
    baseProtein: 8,
    diet: 'vegan',
    allergens: ['Soja', 'Gluten'],
    difficulty: 'Intermédiaire',
    familyScore: 4.9,
    tags: ['hóngshāo', 'braisage', 'Shaoxing', 'Jiangnan'],
    tip: 'La réduction finale doit se faire à découvert et sous surveillance : le sucre passe vite du brillant à l’amer.',
    storage: 'Conserver trois jours au froid; le braisé gagne en profondeur après une nuit et se réchauffe doucement.',
    emoji: '🍲',
    palette: ['#8D392B', '#B77A39'],
  }),
  family({
    key: 'congyou-ban-mian',
    title: 'Nouilles shanghaïennes à l’huile de cébette',
    nativeTitle: '上海葱油拌面',
    romanizedTitle: 'Shànghǎi cōngyóu bànmiàn',
    description: 'Des nouilles de blé sont enrobées d’une huile longuement parfumée aux cébettes et d’un assaisonnement soja légèrement caramélisé.',
    culturalNote: 'Plat emblématique des petites tables de Shanghai, le cōngyóu bànmiàn repose sur la cuisson lente des cébettes, devenues brunes et croustillantes.',
    category: 'Nouilles mélangées',
    region: 'Shanghai',
    style: 'Cuisine shanghaïenne',
    variants: scallionNoodleVariants,
    baseIngredients: ingredients(
      ['nouilles chinoises de blé', 720, 'g'], ['cébettes', 320, 'g'], ['huile de colza', 150, 'ml'],
      ['sauce soja claire', 65, 'ml'], ['sauce soja foncée', 24, 'ml'], ['sucre', 24, 'g'],
      ['vinaigre de riz', 18, 'ml'], ['bok choy', 520, 'g'], ['graines de sésame', 25, 'g'],
    ),
    miseEnPlace: 'Séparer les parties blanches et vertes des cébettes, préparer la garniture puis mesurer les sauces avant de cuire les nouilles.',
    technique: 'Confire les cébettes à feu doux jusqu’à brunissement, filtrer l’huile puis y faire mousser soja et sucre quelques secondes.',
    finish: 'Cuire les nouilles juste fermes, les égoutter soigneusement et les mélanger aussitôt avec l’huile, la sauce et la garniture.',
    service: 'Dresser en bols chauds avec les cébettes croustillantes, le bok choy blanchi et quelques graines de sésame.',
    prepTime: 26,
    cookTime: 24,
    baseCalories: 610,
    baseProtein: 20,
    diet: 'vegan',
    allergens: ['Gluten', 'Soja', 'Sésame'],
    batchable: false,
    bentoSafe: true,
    leftoverFriendly: false,
    tags: ['bànmiàn', 'huile de cébette', 'nouilles', 'Shanghai'],
    tip: 'Gardez un feu doux : les cébettes doivent déshydrater et brunir sans donner d’amertume à l’huile.',
    storage: 'Conserver l’huile de cébette cinq jours séparément; les nouilles assemblées se dégustent le jour même.',
    emoji: '🍜',
    palette: ['#B58A3D', '#315F47'],
  }),
  family({
    key: 'baozaifan',
    title: 'Riz cantonais en marmite d’argile',
    nativeTitle: '广式煲仔饭',
    romanizedTitle: 'Guǎngshì bāozǎifàn',
    description: 'Le riz cuit dans une petite marmite d’argile avec une garniture parfumée et forme au fond une croûte dorée appelée fàngāo.',
    culturalNote: 'Le bāozǎifàn est particulièrement apprécié en hiver à Canton; l’huile versée le long de la marmite aide à former le riz croustillant recherché.',
    category: 'Riz en marmite',
    region: 'Guangdong',
    style: 'Cuisine cantonaise',
    variants: claypotRiceVariants,
    baseIngredients: ingredients(
      ['riz jasmin', 520, 'g'], ['eau', 650, 'ml'], ['gingembre frais', 38, 'g'],
      ['cébettes', 85, 'g'], ['sauce soja claire', 55, 'ml'], ['sauce aux champignons', 32, 'ml'],
      ['huile de sésame', 20, 'ml'], ['huile d’arachide', 35, 'ml'], ['choy sum', 520, 'g'],
    ),
    miseEnPlace: 'Rincer puis tremper le riz, mariner la garniture et préparer une sauce fluide pendant que la marmite chauffe doucement.',
    technique: 'Cuire le riz couvert jusqu’à absorption, disposer la garniture à mi-cuisson puis verser un filet d’huile contre les parois.',
    finish: 'Poursuivre à feu doux jusqu’au léger crépitement, laisser reposer couvert et blanchir séparément les légumes verts.',
    service: 'Arroser de sauce, ajouter cébettes et choy sum puis gratter la croûte de riz au moment de mélanger à table.',
    prepTime: 30,
    cookTime: 34,
    baseCalories: 570,
    baseProtein: 16,
    diet: 'vegan',
    allergens: ['Soja', 'Gluten', 'Sésame', 'Arachides'],
    batchable: false,
    leftoverFriendly: false,
    familyScore: 4.9,
    tags: ['bāozǎifàn', 'riz croustillant', 'marmite d’argile', 'Canton'],
    tip: 'Le crépitement doit rester léger : une odeur de noisette annonce la croûte, une fumée sombre annonce qu’elle brûle.',
    storage: 'Transférer les restes hors de la marmite et réfrigérer un jour; réchauffer à la vapeur plutôt qu’au feu direct.',
    emoji: '🍚',
    palette: ['#A96936', '#3F6C4C'],
  }),
  family({
    key: 'qingzheng',
    title: 'Cuisson vapeur cantonaise au gingembre',
    nativeTitle: '广式清蒸菜',
    romanizedTitle: 'Guǎngshì qīngzhēng cài',
    description: 'Une cuisson vapeur précise garde la garniture juteuse avant une finition de gingembre, cébette, sauce soja claire et huile très chaude.',
    culturalNote: 'Dans la cuisine cantonaise, la vapeur met en avant la fraîcheur du produit; le temps se compte dès que la vapeur est pleinement formée.',
    category: 'Plats vapeur',
    region: 'Guangdong',
    style: 'Cuisine cantonaise',
    variants: cantoneseSteamVariants,
    baseIngredients: ingredients(
      ['gingembre frais', 70, 'g'], ['cébettes', 140, 'g'], ['sauce soja claire', 55, 'ml'],
      ['vin de Shaoxing', 45, 'ml'], ['huile de sésame', 18, 'ml'], ['poivre blanc', 6, 'g'],
      ['huile d’arachide', 45, 'ml'], ['riz jasmin', 440, 'g'], ['choy sum', 520, 'g'],
    ),
    miseEnPlace: 'Chauffer le cuiseur vapeur à pleine puissance, tailler gingembre et cébettes en fins filaments et éponger la garniture.',
    technique: 'Poser la garniture sur une assiette résistante, cuire à vapeur vive selon son épaisseur puis vérifier immédiatement le point.',
    finish: 'Éliminer le liquide de cuisson si nécessaire, ajouter aromates et soja puis verser avec précaution l’huile très chaude.',
    service: 'Servir dès la sortie du cuiseur avec riz vapeur et choy sum, en répartissant le jus parfumé dans chaque bol.',
    prepTime: 25,
    cookTime: 22,
    baseCalories: 395,
    baseProtein: 12,
    diet: 'vegan',
    allergens: ['Soja', 'Gluten', 'Sésame', 'Arachides'],
    batchable: false,
    leftoverFriendly: false,
    tags: ['qīngzhēng', 'vapeur', 'gingembre', 'Canton'],
    tip: 'Utilisez une assiette chaude et évitez d’ouvrir le couvercle : toute chute de vapeur rallonge et dérègle la cuisson.',
    storage: 'Consommer idéalement aussitôt; conserver un jour au froid et réchauffer très brièvement à la vapeur.',
    emoji: '♨️',
    palette: ['#6D9A66', '#D6A94B'],
  }),
  family({
    key: 'hakka-niangdoufu',
    title: 'Tofu farci des Hakka',
    nativeTitle: '客家酿豆腐',
    romanizedTitle: 'Kèjiā niàng dòufu',
    description: 'Des rectangles de tofu sont creusés, garnis d’une farce assaisonnée, dorés côté farce puis doucement braisés dans une sauce claire.',
    culturalNote: 'Le niàng dòufu est souvent relié à la mémoire des raviolis chez les Hakka : le tofu disponible dans le Sud remplaçait l’enveloppe de blé.',
    category: 'Tofu farci et braisé',
    region: 'Meizhou et pays hakka',
    style: 'Cuisine hakka',
    variants: hakkaStuffedTofuVariants,
    baseIngredients: ingredients(
      ['tofu ferme', 900, 'g'], ['ail', 28, 'g'], ['cébettes', 90, 'g'],
      ['sauce soja claire', 45, 'ml'], ['vin de riz', 38, 'ml'], ['bouillon de légumes', 480, 'ml'],
      ['fécule de pomme de terre', 25, 'g'], ['huile d’arachide', 55, 'ml'], ['riz jasmin', 440, 'g'], ['légumes verts', 480, 'g'],
    ),
    miseEnPlace: 'Égoutter le tofu sous un poids léger, découper des blocs égaux, creuser une cavité nette et préparer une farce bien liée.',
    technique: 'Presser la farce dans le tofu, saisir d’abord le côté garni jusqu’à coloration puis retourner avec une spatule large.',
    finish: 'Ajouter bouillon et assaisonnements, braiser couvert puis réduire la sauce juste assez pour napper les blocs sans les casser.',
    service: 'Disposer le tofu avec légumes verts et riz, puis répartir la sauce et les cébettes sur chaque pièce.',
    prepTime: 38,
    cookTime: 32,
    baseCalories: 470,
    baseProtein: 28,
    diet: 'vegan',
    allergens: ['Soja', 'Gluten', 'Arachides'],
    difficulty: 'Intermédiaire',
    bentoSafe: true,
    tags: ['niàng dòufu', 'tofu farci', 'Hakka', 'Meizhou'],
    tip: 'Une farce légèrement collante adhère mieux; tassez-la dans une cavité sèche avant la cuisson.',
    storage: 'Conserver deux jours au réfrigérateur dans la sauce et réchauffer couvert à feu doux.',
    emoji: '🧈',
    palette: ['#C79A55', '#55724D'],
  }),
  family({
    key: 'chaozhou-zhou',
    title: 'Table de bouillie de riz de Chaozhou',
    nativeTitle: '潮州白粥晚餐',
    romanizedTitle: 'Cháozhōu báizhōu wǎncān',
    description: 'Une bouillie de riz fluide aux grains encore distincts est entourée d’un accompagnement salé, de légumes et de condiments à partager.',
    culturalNote: 'À Chaozhou, le báizhōu du soir accompagne plusieurs petits plats puissants; sa neutralité tempère aliments braisés, salés ou fermentés.',
    category: 'Bouillies de riz et accompagnements',
    region: 'Chaoshan, Guangdong',
    style: 'Cuisine teochew',
    variants: chaozhouCongeeVariants,
    baseIngredients: ingredients(
      ['riz à grain long', 420, 'g'], ['eau', 2600, 'ml'], ['patate douce', 360, 'g'],
      ['gingembre frais', 30, 'g'], ['cébettes', 80, 'g'], ['feuilles de moutarde conservées', 160, 'g'],
      ['huile de sésame', 18, 'ml'], ['poivre blanc', 5, 'g'], ['légumes verts', 480, 'g'],
    ),
    miseEnPlace: 'Rincer le riz sans le casser, tailler la patate douce et préparer l’accompagnement ainsi que les petits condiments séparément.',
    technique: 'Cuire le riz dans beaucoup d’eau à découvert, en remuant peu, jusqu’à ce que les grains soient ouverts mais encore reconnaissables.',
    finish: 'Cuire ou réchauffer l’accompagnement choisi, blanchir les légumes et rectifier seulement leur assaisonnement, pas celui du riz.',
    service: 'Présenter la bouillie brûlante en bols et tous les accompagnements au centre pour composer chaque bouchée.',
    prepTime: 24,
    cookTime: 48,
    baseCalories: 400,
    baseProtein: 10,
    diet: 'vegan',
    allergens: ['Sésame'],
    batchable: true,
    tags: ['báizhōu', 'table partagée', 'Chaoshan', 'Teochew'],
    tip: 'Ne cherchez pas la texture homogène du congee cantonais : les grains doivent rester visibles dans un bouillon léger.',
    storage: 'Conserver bouillie et accompagnements séparément deux jours; détendre le riz avec de l’eau au réchauffage.',
    emoji: '🥣',
    palette: ['#E6D5AA', '#59745A'],
  }),
  family({
    key: 'zhajiangmian',
    title: 'Nouilles pékinoises zhájiàngmiàn',
    nativeTitle: '老北京炸酱面',
    romanizedTitle: 'Lǎo Běijīng zhájiàngmiàn',
    description: 'Des nouilles de blé fraîches reçoivent une sauce longuement revenue aux pâtes de soja et un assortiment croquant de légumes taillés.',
    culturalNote: 'À Pékin, chaque bol se compose à table avec plusieurs « codes » de légumes; la sauce doit être concentrée afin d’assaisonner les nouilles sans les noyer.',
    category: 'Nouilles en sauce',
    region: 'Pékin',
    style: 'Cuisine pékinoise',
    variants: zhajiangVariants,
    baseIngredients: ingredients(
      ['nouilles fraîches de blé', 720, 'g'], ['pâte de soja jaune', 85, 'g'], ['sauce de farine fermentée', 85, 'g'],
      ['concombre', 320, 'g'], ['radis blanc', 240, 'g'], ['germes de haricot mungo', 260, 'g'],
      ['cébettes', 100, 'g'], ['ail', 25, 'g'], ['huile d’arachide', 55, 'ml'],
    ),
    miseEnPlace: 'Tailler les légumes en fins bâtonnets, détendre les pâtes fermentées avec un peu d’eau et préparer la garniture en petits dés.',
    technique: 'Faire revenir la garniture, ajouter les pâtes et cuire doucement jusqu’à séparation de l’huile et concentration des arômes.',
    finish: 'Cuire les nouilles souples mais fermes, les égoutter puis répartir sauce chaude et légumes crus sans prémélanger.',
    service: 'Laisser chacun mélanger son bol et ajuster avec ail cru ou vinaigre noir selon l’usage pékinois.',
    prepTime: 32,
    cookTime: 28,
    baseCalories: 560,
    baseProtein: 19,
    diet: 'vegan',
    allergens: ['Gluten', 'Soja', 'Arachides'],
    bentoSafe: true,
    tags: ['zhájiàngmiàn', 'nouilles', 'Pékin', 'pâte de soja'],
    tip: 'Cuisez la sauce jusqu’à ce qu’une fine couche d’huile réapparaisse : elle sera alors assez concentrée pour les nouilles.',
    storage: 'Conserver sauce et crudités séparément trois jours; cuire les nouilles au moment du repas.',
    emoji: '🍜',
    palette: ['#805331', '#6D8C50'],
  }),
  family({
    key: 'tongguo-shuanrou',
    title: 'Fondue pékinoise au chaudron de cuivre',
    nativeTitle: '老北京铜锅涮肉',
    romanizedTitle: 'Lǎo Běijīng tóngguō shuànròu',
    description: 'Un bouillon clair chauffé au charbon permet de saisir de très fines tranches, ensuite trempées dans une sauce au sésame et tofu fermenté.',
    culturalNote: 'Le shuànròu pékinois privilégie historiquement le mouton et un bouillon discret; la qualité de la coupe et la brièveté du geste sont essentielles.',
    category: 'Fondues au bouillon clair',
    region: 'Pékin et Chine du Nord',
    style: 'Cuisine pékinoise',
    variants: beijingHotpotVariants,
    baseIngredients: ingredients(
      ['eau', 2200, 'ml'], ['gingembre frais', 45, 'g'], ['cébettes', 140, 'g'],
      ['chou chinois', 700, 'g'], ['vermicelles de patate douce', 360, 'g'], ['pâte de sésame', 160, 'g'],
      ['tofu fermenté', 60, 'g'], ['sauce de fleurs de ciboulette', 55, 'g'], ['coriandre', 60, 'g'],
    ),
    miseEnPlace: 'Refroidir la garniture pour la trancher presque transparente et disposer légumes, vermicelles et condiments en plats séparés.',
    technique: 'Maintenir un frémissement clair, plonger chaque tranche quelques secondes et écumer régulièrement pour garder le bouillon propre.',
    finish: 'Délayer la pâte de sésame avec du bouillon chaud puis équilibrer tofu fermenté et sauce de ciboulette.',
    service: 'Cuire à table par petites quantités, tremper dans la sauce individuelle et terminer par légumes et vermicelles.',
    prepTime: 38,
    cookTime: 26,
    baseCalories: 440,
    baseProtein: 16,
    diet: 'vegan',
    allergens: ['Sésame', 'Soja'],
    difficulty: 'Intermédiaire',
    batchable: false,
    leftoverFriendly: false,
    tags: ['shuànròu', 'fondue', 'chaudron de cuivre', 'Pékin'],
    tip: 'Ne surchargez jamais le bouillon : une poignée de tranches suffit pour conserver sa température et leur tendreté.',
    storage: 'Jeter le bouillon ayant servi à table; garder les ingrédients crus séparés au froid pendant un jour.',
    emoji: '♨️',
    palette: ['#A44D34', '#C69543'],
  }),
  family({
    key: 'biangbiang-mian',
    title: 'Nouilles biángbiáng du Shaanxi',
    nativeTitle: '陕西油泼𰻞𰻞面',
    romanizedTitle: 'Shǎnxī yóupō biángbiáng miàn',
    description: 'De longues ceintures de pâte étirées à la main sont coiffées d’ail, de piment et d’aromates avant d’être saisies par une huile brûlante.',
    culturalNote: 'Ces nouilles du Shaanxi sont célèbres pour leur largeur et le claquement de la pâte sur le plan de travail; elles se mélangent juste avant de manger.',
    category: 'Nouilles larges tirées',
    region: 'Shaanxi',
    style: 'Cuisine du Guanzhong',
    variants: biangbiangVariants,
    baseIngredients: ingredients(
      ['farine de blé', 700, 'g'], ['eau', 350, 'ml'], ['sel', 10, 'g'],
      ['ail', 42, 'g'], ['cébettes', 100, 'g'], ['piment du Shaanxi moulu', 30, 'g'],
      ['vinaigre noir', 65, 'ml'], ['sauce soja claire', 40, 'ml'], ['huile de colza', 120, 'ml'], ['bok choy', 480, 'g'],
    ),
    miseEnPlace: 'Pétrir une pâte souple, la diviser et la laisser reposer huilée assez longtemps pour pouvoir l’étirer sans déchirure.',
    technique: 'Aplatir chaque pâton, l’étirer en ruban puis le frapper sur le plan avant une cuisson rapide dans une eau abondante.',
    finish: 'Poser ail, cébette et piment sur les nouilles, verser l’huile fumante puis ajouter vinaigre, soja et garniture.',
    service: 'Mélanger immédiatement au fond d’un grand bol et servir avec le bok choy blanchi encore croquant.',
    prepTime: 48,
    cookTime: 18,
    baseCalories: 590,
    baseProtein: 18,
    diet: 'vegan',
    allergens: ['Gluten', 'Soja'],
    difficulty: 'Intermédiaire',
    batchable: false,
    leftoverFriendly: false,
    tags: ['biángbiáng miàn', 'huile pimentée', 'Shaanxi', 'nouilles tirées'],
    tip: 'Le long repos fait davantage pour l’élasticité que la force; une pâte détendue s’étire sans revenir sur elle-même.',
    storage: 'Conserver les pâtons huilés un jour au froid; les nouilles cuites doivent être mangées immédiatement.',
    emoji: '🍜',
    palette: ['#C1432E', '#D39B3B'],
  }),
  family({
    key: 'lanzhou-niuroumian',
    title: 'Soupe de nouilles au bœuf de Lanzhou',
    nativeTitle: '兰州牛肉面',
    romanizedTitle: 'Lánzhōu niúròumiàn',
    description: 'Un bouillon de bœuf limpide accueille radis blanc, coriandre, huile pimentée et nouilles tirées selon les largeurs traditionnelles de Lanzhou.',
    culturalNote: 'Le bol idéal suit la formule locale : bouillon clair, radis blanc, huile rouge, herbes vertes et nouilles jaunes, chacune tirée à la commande.',
    category: 'Soupes de nouilles tirées',
    region: 'Lanzhou, Gansu',
    style: 'Cuisine musulmane hui',
    role: 'Soupe',
    variants: lanzhouNoodleVariants,
    baseIngredients: ingredients(
      ['paleron de bœuf', 760, 'g'], ['os de bœuf', 1200, 'g'], ['eau', 3000, 'ml'],
      ['radis blanc', 520, 'g'], ['gingembre frais', 50, 'g'], ['anis étoilé', 3, 'pièces'],
      ['coriandre', 90, 'g'], ['cébettes', 110, 'g'], ['huile pimentée', 75, 'ml'],
    ),
    miseEnPlace: 'Blanchir os et viande, laver les aromates et préparer séparément radis, herbes et huile pimentée.',
    technique: 'Faire frémir le bouillon sans ébullition forte, écumer soigneusement puis cuire le bœuf jusqu’à tendreté.',
    finish: 'Tirer et cuire la forme de nouille choisie à la minute, puis la transférer directement dans le bouillon clarifié.',
    service: 'Ajouter fines tranches de bœuf, radis, coriandre, cébette et un cercle d’huile rouge dans chaque bol.',
    prepTime: 42,
    cookTime: 150,
    baseCalories: 420,
    baseProtein: 38,
    diet: 'omnivore',
    allergens: [],
    difficulty: 'Intermédiaire',
    budget: 'Généreux',
    tags: ['niúròumiàn', 'nouilles tirées', 'Lanzhou', 'cuisine hui'],
    tip: 'Une très faible ébullition et un écumage patient donnent le bouillon clair qui distingue le style de Lanzhou.',
    storage: 'Conserver le bouillon trois jours au froid et les nouilles crues séparément; assembler uniquement au service.',
    emoji: '🍜',
    palette: ['#B23E2C', '#4C844E'],
  }),
  family({
    key: 'xinjiang-kaochuan',
    title: 'Brochettes au cumin du Xinjiang',
    nativeTitle: '新疆孜然烤串',
    romanizedTitle: 'Xīnjiāng zīrán kǎochuàn',
    description: 'Des brochettes généreuses grillent sur braises vives sous une pluie de cumin, de piment et de sel, accompagnées de naan et de crudités.',
    culturalNote: 'Les kǎochuàn sont liés aux marchés nocturnes et aux traditions ouïghoures; le cumin est appliqué pendant la cuisson plutôt que caché dans une marinade lourde.',
    category: 'Grillades sur brochettes',
    region: 'Xinjiang',
    style: 'Cuisine ouïghoure',
    variants: xinjiangSkewerVariants,
    baseIngredients: ingredients(
      ['graines de cumin', 32, 'g'], ['piment en poudre', 24, 'g'], ['oignons', 280, 'g'],
      ['huile de tournesol', 65, 'ml'], ['sel', 14, 'g'], ['naan du Xinjiang', 4, 'pièces'],
      ['tomates', 420, 'g'], ['concombre', 320, 'g'], ['vinaigre de riz', 35, 'ml'],
    ),
    miseEnPlace: 'Découper la garniture en morceaux réguliers, alterner gras et maigre si besoin, puis préparer un feu de braises sans flammes.',
    technique: 'Griller près des braises en tournant souvent, huiler légèrement et assaisonner cumin et piment en plusieurs passages.',
    finish: 'Donner une dernière chaleur vive pour fixer les épices tout en gardant la garniture juteuse.',
    service: 'Servir sur le naan chaud avec salade de tomate, concombre et oignon assaisonnée au vinaigre.',
    prepTime: 30,
    cookTime: 20,
    baseCalories: 430,
    baseProtein: 12,
    diet: 'vegan',
    allergens: ['Gluten'],
    batchable: false,
    leftoverFriendly: false,
    tags: ['kǎochuàn', 'cumin', 'Xinjiang', 'grillade ouïghoure'],
    tip: 'Concassez une partie du cumin au dernier moment : les graines entières grillent tandis que la poudre adhère.',
    storage: 'Garder les brochettes crues un jour au froid; les restes cuits se conservent un jour et se réchauffent au gril.',
    emoji: '🍢',
    palette: ['#9F442D', '#D08C32'],
  }),
  family({
    key: 'dongbei-tieguodun',
    title: 'Mijoté du Nord-Est en marmite de fer',
    nativeTitle: '东北铁锅炖',
    romanizedTitle: 'Dōngběi tiěguō dùn',
    description: 'Une grande marmite de fer réunit garniture, pommes de terre, maïs et haricots dans une sauce de soja fermenté, avec galettes cuites sur le bord.',
    culturalNote: 'Le tiěguō dùn est un repas collectif du Dongbei adapté aux hivers rigoureux; les galettes absorbent la vapeur et le jus du ragoût.',
    category: 'Ragoûts en marmite de fer',
    region: 'Dongbei',
    style: 'Cuisine du Nord-Est chinois',
    variants: ironPotStewVariants,
    baseIngredients: ingredients(
      ['pâte de soja fermentée', 75, 'g'], ['pommes de terre', 620, 'g'], ['épis de maïs', 3, 'pièces'],
      ['haricots plats', 420, 'g'], ['gingembre frais', 38, 'g'], ['ail', 35, 'g'],
      ['cébettes', 100, 'g'], ['bouillon de légumes', 1300, 'ml'], ['farine de maïs', 360, 'g'],
    ),
    miseEnPlace: 'Couper la garniture en gros morceaux, préparer les légumes rustiques et pétrir une pâte souple à la farine de maïs.',
    technique: 'Faire revenir aromates et pâte de soja, ajouter la garniture et le bouillon puis mijoter lentement dans la marmite.',
    finish: 'Plaquer de petites galettes sur la paroi intérieure, couvrir et cuire jusqu’à dessous doré et dessus moelleux.',
    service: 'Poser la marmite au centre, détacher les galettes et servir chacune avec beaucoup de légumes et de jus.',
    prepTime: 34,
    cookTime: 78,
    baseCalories: 470,
    baseProtein: 14,
    diet: 'vegan',
    allergens: ['Soja'],
    tags: ['tiěguō dùn', 'Dongbei', 'marmite de fer', 'ragoût'],
    tip: 'Laissez assez de liquide avant de coller les galettes : leur cuisson à la vapeur concentre fortement la sauce.',
    storage: 'Conserver le ragoût trois jours au froid; garder les galettes séparées et les réchauffer à la vapeur.',
    emoji: '🍲',
    palette: ['#7F4A32', '#B7853E'],
  }),
  family({
    key: 'duojiao-zhengcai',
    title: 'Plat vapeur au piment haché du Hunan',
    nativeTitle: '湖南剁椒蒸菜',
    romanizedTitle: 'Húnán duòjiāo zhēngcài',
    description: 'La garniture cuit sous une couche de piments rouges hachés et fermentés, d’ail et de gingembre qui libère un jus salé, vif et fruité.',
    culturalNote: 'Le duòjiāo est un condiment domestique majeur du Hunan; fermenté avec du sel, il apporte autant de parfum que de chaleur aux plats vapeur.',
    category: 'Plats vapeur pimentés',
    region: 'Hunan',
    style: 'Cuisine xiang',
    variants: choppedChiliSteamVariants,
    baseIngredients: ingredients(
      ['piments rouges hachés fermentés', 180, 'g'], ['ail', 48, 'g'], ['gingembre frais', 40, 'g'],
      ['douchi', 24, 'g'], ['cébettes', 100, 'g'], ['sauce soja claire', 35, 'ml'],
      ['huile de colza', 55, 'ml'], ['riz jasmin', 440, 'g'], ['légumes verts', 480, 'g'],
    ),
    miseEnPlace: 'Égoutter le piment fermenté s’il est très salé, hacher ail et gingembre puis installer un cuiseur vapeur déjà fumant.',
    technique: 'Répartir la garniture sur un plat peu profond, couvrir régulièrement de duòjiāo et cuire à vapeur vive.',
    finish: 'Ajouter cébettes et douchi, arroser d’un filet d’huile chaude puis goûter le jus avant tout ajout de soja.',
    service: 'Servir au centre avec riz nature et légumes verts, en distribuant le jus pimenté avec mesure.',
    prepTime: 24,
    cookTime: 28,
    baseCalories: 360,
    baseProtein: 10,
    diet: 'vegan',
    allergens: ['Soja', 'Gluten'],
    batchable: false,
    leftoverFriendly: false,
    tags: ['duòjiāo', 'vapeur', 'Hunan', 'cuisine xiang'],
    tip: 'Rincez brièvement un duòjiāo très salé plutôt que de réduire sa quantité, afin de conserver sa couverture aromatique.',
    storage: 'Conserver un jour au réfrigérateur et réchauffer doucement à la vapeur pour éviter le dessèchement.',
    emoji: '🌶️',
    palette: ['#BF332C', '#5F7C3C'],
  }),
  family({
    key: 'fuzhou-hongzao',
    title: 'Braisé aux lies rouges de Fuzhou',
    nativeTitle: '福州红糟菜',
    romanizedTitle: 'Fúzhōu hóngzāo cài',
    description: 'Les lies rouges du vin de riz fermenté colorent et parfument un braisage doux, légèrement vineux, équilibré par gingembre et sucre.',
    culturalNote: 'Le hóngzāo est une signature de Fuzhou issue de la fabrication du vin de riz rouge; il parfume soupes, fritures et plats mijotés familiaux.',
    category: 'Braisés aux lies de riz',
    region: 'Fuzhou, Fujian',
    style: 'Cuisine min',
    variants: redLeesVariants,
    baseIngredients: ingredients(
      ['lies rouges de vin de riz', 120, 'g'], ['vin de riz de Fujian', 90, 'ml'], ['gingembre frais', 55, 'g'],
      ['ail', 30, 'g'], ['sucre candi', 30, 'g'], ['sauce soja claire', 38, 'ml'],
      ['bouillon de légumes', 850, 'ml'], ['huile d’arachide', 45, 'ml'], ['riz jasmin', 440, 'g'], ['légumes verts', 460, 'g'],
    ),
    miseEnPlace: 'Délayer les lies rouges dans le vin de riz, tailler le gingembre et blanchir la garniture lorsqu’elle l’exige.',
    technique: 'Faire revenir le gingembre, frire brièvement les lies sans les brûler puis mouiller et braiser à petit frémissement.',
    finish: 'Découvrir en fin de cuisson, ajuster sucre et sel puis réduire jusqu’à une sauce rouge souple et parfumée.',
    service: 'Servir avec riz blanc et légumes verts afin de mettre en valeur la couleur et le parfum fermenté.',
    prepTime: 28,
    cookTime: 58,
    baseCalories: 390,
    baseProtein: 10,
    diet: 'vegan',
    allergens: ['Soja', 'Gluten', 'Arachides'],
    tags: ['hóngzāo', 'Fuzhou', 'vin de riz rouge', 'cuisine min'],
    tip: 'Les lies doivent frire moins d’une minute : une chaleur excessive détruit leur parfum vineux et les rend amères.',
    storage: 'Conserver trois jours au réfrigérateur; réchauffer à couvert avec un peu de bouillon.',
    emoji: '🟥',
    palette: ['#9A3C3A', '#D09A54'],
  }),
  family({
    key: 'guoqiao-mixian',
    title: 'Nouilles « traversant le pont » du Yunnan',
    nativeTitle: '云南过桥米线',
    romanizedTitle: 'Yúnnán guòqiáo mǐxiàn',
    description: 'Un bouillon brûlant couvert d’une fine pellicule de gras cuit à table nouilles de riz, fines lamelles, légumes et aromates disposés séparément.',
    culturalNote: 'Le récit populaire évoque une épouse traversant un pont pour porter le repas; la couche de gras aurait conservé le bouillon assez chaud pour cuire les ingrédients.',
    category: 'Soupes de nouilles de riz',
    region: 'Yunnan',
    style: 'Cuisine du Yunnan',
    role: 'Soupe',
    variants: crossingBridgeVariants,
    baseIngredients: ingredients(
      ['bouillon de poulet et porc', 2400, 'ml'], ['nouilles de riz du Yunnan', 720, 'g'], ['graisse de poulet', 55, 'g'],
      ['pousses de bambou', 260, 'g'], ['fèves de soja germées', 260, 'g'], ['ciboulette chinoise', 90, 'g'],
      ['feuilles de moutarde', 320, 'g'], ['gingembre frais', 38, 'g'], ['poivre blanc', 6, 'g'],
    ),
    miseEnPlace: 'Trancher tous les éléments très finement, cuire les nouilles à part et chauffer bols et bouillon jusqu’au dernier instant.',
    technique: 'Verser le bouillon bouillant dans les bols, ajouter d’abord les ingrédients crus puis légumes et nouilles selon leur temps de cuisson.',
    finish: 'Attendre brièvement sous la pellicule chaude, remuer, vérifier la cuisson et rectifier avec poivre blanc.',
    service: 'Présenter les petites assiettes autour du bol et expliquer l’ordre d’ajout pour une cuisson sûre et régulière.',
    prepTime: 40,
    cookTime: 110,
    baseCalories: 520,
    baseProtein: 30,
    diet: 'omnivore',
    allergens: ['Soja'],
    difficulty: 'Intermédiaire',
    budget: 'Généreux',
    tags: ['guòqiáo mǐxiàn', 'Yunnan', 'bouillon', 'nouilles de riz'],
    tip: 'Le bouillon doit être réellement bouillant et les tranches presque translucides pour qu’elles cuisent correctement dans le bol.',
    storage: 'Réfrigérer bouillon et composants séparément deux jours; faire bouillir le bouillon avant un nouvel assemblage.',
    emoji: '🍜',
    palette: ['#D6A342', '#63864E'],
  }),
  family({
    key: 'ningbo-chaoniangao',
    title: 'Gâteaux de riz sautés de Ningbo',
    nativeTitle: '宁波炒年糕',
    romanizedTitle: 'Níngbō chǎo niángāo',
    description: 'Des tranches de gâteau de riz moelleuses sont sautées avec chou, aromates et garniture, puis brièvement étuvées pour absorber un jus savoureux.',
    culturalNote: 'Le niángāo de Ningbo est fait de riz non gluant pilé; sa texture souple et son nom associé à une année plus prospère en font un aliment festif.',
    category: 'Gâteaux de riz sautés',
    region: 'Ningbo, Zhejiang',
    style: 'Cuisine du Zhejiang',
    variants: ningboRiceCakeVariants,
    baseIngredients: ingredients(
      ['gâteaux de riz de Ningbo', 820, 'g'], ['chou chinois', 560, 'g'], ['gingembre frais', 38, 'g'],
      ['ail', 28, 'g'], ['cébettes', 90, 'g'], ['vin de Shaoxing', 48, 'ml'],
      ['sauce soja claire', 42, 'ml'], ['bouillon de légumes', 360, 'ml'], ['huile de colza', 55, 'ml'],
    ),
    miseEnPlace: 'Séparer les gâteaux de riz, les faire tremper seulement s’ils sont très secs et tailler chou et garniture en morceaux fins.',
    technique: 'Saisir la garniture, ajouter aromates et chou puis faire sauter les gâteaux de riz avant de mouiller légèrement.',
    finish: 'Couvrir quelques minutes, remuer souvent et réduire jusqu’à ce que chaque tranche soit souple, brillante et non collée.',
    service: 'Servir immédiatement dans des assiettes chaudes avec cébettes et un peu de vinaigre noir proposé à part.',
    prepTime: 26,
    cookTime: 24,
    baseCalories: 510,
    baseProtein: 13,
    diet: 'vegan',
    allergens: ['Soja', 'Gluten'],
    bentoSafe: true,
    tags: ['chǎo niángāo', 'Ningbo', 'gâteau de riz', 'Zhejiang'],
    tip: 'Ajoutez le bouillon progressivement : trop de liquide transforme les gâteaux de riz en masse collante.',
    storage: 'Conserver un jour au frais; réchauffer au wok avec une cuillère d’eau pour rendre leur souplesse aux tranches.',
    emoji: '🥢',
    palette: ['#D3B469', '#4E7659'],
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
    id: 'cn-' + String(recipeNumber).padStart(3, '0') + '-' + spec.key + '-' + selected.key,
    slug: 'cn-' + slugify(title),
    country: 'CN',
    region: spec.region,
    style: spec.style,
    role: spec.role,
    familyKey: 'cn-dinner-' + spec.key,
    title,
    nativeTitle: spec.nativeTitle + ' · ' + selected.nativeTitle + ' · 家常晚餐',
    romanizedTitle: spec.romanizedTitle + ' — ' + selected.romanizedTitle + ' — jiācháng wǎncān',
    description: spec.description + ' Cette interprétation met précisément en valeur ' + selected.mainIngredient + ' pour quatre convives.',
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
      'Organiser toute la mise en place avant d’allumer le feu : ' + spec.miseEnPlace,
      selected.action + ' Cette préparation séparée assure une cuisson homogène et une texture fidèle au plat.',
      'Appliquer ensuite la technique régionale principale : ' + spec.technique,
      'Goûter en cours de cuisson et ajuster progressivement le sel, le sucre, l’acidité et le piment sans masquer les produits fermentés ni les aromates.',
      'Achever la recette avec attention juste avant le dressage : ' + spec.finish,
      'Servir sans attendre afin de préserver chaleur, parfums et textures : ' + spec.service,
    ],
    tags: unique(['Chine', 'dîner', 'cuisine régionale', spec.region, spec.category.toLowerCase(), ...spec.tags]),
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

export const chineseDinnerRecipes: Recipe[] = dinnerFamilies.flatMap((spec, familyIndex) =>
  spec.variants.map((selected, variantIndex) =>
    buildDinnerRecipe(spec, selected, familyIndex, variantIndex),
  ),
)

const photoExclusions = ' -logo -packaging -illustration'
const precisePhotoQueries = (...queries: string[]): readonly string[] =>
  queries.map((query) => query + photoExclusions)

export const chineseDinnerPhotoQueries: Record<string, readonly string[]> = {
  'cn-dinner-mapo-doufu': precisePhotoQueries('Mapo tofu', '麻婆豆腐 四川 成菜', 'mápó dòufu Chengdu food'),
  'cn-dinner-gongbao': precisePhotoQueries('Kung Pao chicken', '宫保鸡丁 四川菜 成菜', 'gōngbǎo jīdīng peanuts wok'),
  'cn-dinner-shuizhu': precisePhotoQueries('Shuizhu Chinese dish', '水煮肉片 川菜 成菜', '水煮鱼 四川 菜'),
  'cn-dinner-yuxiang': precisePhotoQueries('Yuxiang eggplant', '鱼香茄子 四川菜 成菜', 'yúxiāng ròusī dish'),
  'cn-dinner-hongshao': precisePhotoQueries('Hong shao rou', '红烧肉 江南菜 成菜', 'hóngshāo braised Chinese dish'),
  'cn-dinner-congyou-ban-mian': precisePhotoQueries('Scallion oil noodles', '上海葱油拌面 成菜', 'cōngyóu bànmiàn bowl'),
  'cn-dinner-baozaifan': precisePhotoQueries('Chinese claypot rice', '广式煲仔饭 锅巴 成菜', 'bāozǎifàn Guangdong clay pot'),
  'cn-dinner-qingzheng': precisePhotoQueries('Cantonese steamed fish', '粤式清蒸鱼 成菜', 'Guangdong qingzheng steamed dish'),
  'cn-dinner-hakka-niangdoufu': precisePhotoQueries('Hakka stuffed tofu', '客家酿豆腐 梅州 成菜', 'Kèjiā niàng dòufu'),
  'cn-dinner-chaozhou-zhou': precisePhotoQueries('Chaozhou congee', '潮州白粥 配菜 晚餐', 'Chaozhou congee meal'),
  'cn-dinner-zhajiangmian': precisePhotoQueries('Zhajiangmian', '老北京炸酱面 成菜', 'zhájiàngmiàn vegetable toppings'),
  'cn-dinner-tongguo-shuanrou': precisePhotoQueries('Beijing hot pot mutton', '老北京铜锅涮肉', 'shuàn yángròu copper pot'),
  'cn-dinner-biangbiang-mian': precisePhotoQueries('Biangbiang noodles', '陕西油泼面 成菜', 'biángbiáng miàn wide noodles'),
  'cn-dinner-lanzhou-niuroumian': precisePhotoQueries('Lanzhou beef noodles', '兰州牛肉面 成菜', 'Lánzhōu niúròumiàn pulled noodles'),
  'cn-dinner-xinjiang-kaochuan': precisePhotoQueries('Xinjiang lamb skewers', '新疆羊肉串 烤串 成菜', 'Uyghur kawap kebab'),
  'cn-dinner-dongbei-tieguodun': precisePhotoQueries('Chinese iron pot stew', '东北铁锅炖 成菜', 'Dōngběi tiěguō dùn'),
  'cn-dinner-duojiao-zhengcai': precisePhotoQueries('Chopped chili fish head', '剁椒鱼头 湖南菜 成菜', 'duòjiāo steamed dish Hunan'),
  'cn-dinner-fuzhou-hongzao': precisePhotoQueries('Hong shao rou', '福州红糟肉 成菜', 'Fujian hongzao braised food'),
  'cn-dinner-guoqiao-mixian': precisePhotoQueries('Crossing the bridge noodles', '云南过桥米线 成菜', 'guòqiáo mǐxiàn soup'),
  'cn-dinner-ningbo-chaoniangao': precisePhotoQueries('Shanghai fried rice cakes', '宁波炒年糕 成菜', 'Níngbō chǎo niángāo'),
}

const ids = chineseDinnerRecipes.map((recipe) => recipe.id)
const slugs = chineseDinnerRecipes.map((recipe) => recipe.slug)
const titles = chineseDinnerRecipes.map((recipe) => recipe.title)
const nativeTitles = chineseDinnerRecipes.map((recipe) => recipe.nativeTitle)
const romanizedTitles = chineseDinnerRecipes.map((recipe) => recipe.romanizedTitle)
const familyKeys = new Set(chineseDinnerRecipes.map((recipe) => recipe.familyKey))
const photoFamilyKeys = Object.keys(chineseDinnerPhotoQueries)

if (dinnerFamilies.length !== 20 || dinnerFamilies.some((spec) => spec.variants.length !== 10)) {
  throw new Error('Les dîners chinois doivent contenir exactement 20 familles authentiques de 10 variantes.')
}

if (chineseDinnerRecipes.length !== 200
  || chineseDinnerRecipes.some((recipe) => recipe.country !== 'CN' || recipe.mealTypes.join('|') !== 'dinner')) {
  throw new Error('Le catalogue chinois du soir doit contenir exactement 200 dîners CN.')
}

if (!ids[0]?.startsWith('cn-401-') || !ids[199]?.startsWith('cn-600-')
  || ids.some((id, index) => Number(id.split('-')[1]) !== 401 + index)) {
  throw new Error('La plage stable des identifiants doit aller sans rupture de cn-401 à cn-600.')
}

for (const values of [ids, slugs, titles, nativeTitles, romanizedTitles]) {
  if (new Set(values).size !== chineseDinnerRecipes.length) {
    throw new Error('Les identifiants, slugs et trois formes de titres des dîners chinois doivent être uniques.')
  }
}

if (slugs.some((slug) => !slug.startsWith('cn-'))
  || [...familyKeys].some((key) => !key.startsWith('cn-dinner-'))) {
  throw new Error('Tous les slugs et familyKey doivent utiliser les préfixes chinois réservés au dîner.')
}

if (chineseDinnerRecipes.some((recipe) =>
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
  || recipe.calories <= 0
  || recipe.protein <= 0
)) {
  throw new Error('Chaque dîner chinois doit respecter toutes les exigences éditoriales et culinaires.')
}

if (familyKeys.size !== 20
  || photoFamilyKeys.length !== 20
  || photoFamilyKeys.some((key) => !familyKeys.has(key))
  || [...familyKeys].some((key) => !chineseDinnerPhotoQueries[key]?.length)
  || Object.values(chineseDinnerPhotoQueries).flat().some((query) =>
    !query.includes('-logo') || !query.includes('-illustration') || !query.includes('-packaging')
  )) {
  throw new Error('Chaque famille du dîner doit posséder des requêtes Wikimedia précises avec filtres négatifs.')
}
