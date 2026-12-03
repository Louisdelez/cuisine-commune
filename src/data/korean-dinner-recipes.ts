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
]) => ({
  key,
  label,
  nativeTitle,
  romanizedTitle,
  mainIngredient,
  ingredient: ingredient(mainIngredient, quantity, unit),
  diet,
  allergens: [...allergens],
  calories,
  protein,
}))

const family = (value: FamilyInput): DinnerFamily => ({
  role: 'Repas complet',
  prepTime: 25,
  cookTime: 30,
  difficulty: 'Facile',
  budget: 'Moyen',
  servings: 4,
  baseCalories: 300,
  baseProtein: 8,
  diet: 'vegan',
  allergens: [],
  season: 'Toute l’année',
  familyScore: 4.7,
  batchable: true,
  bentoSafe: false,
  leftoverFriendly: true,
  tags: [],
  tip: 'Préparez tous les banchan et condiments avant la cuisson afin de servir le plat principal à sa température idéale.',
  storage: 'Conserver deux jours au réfrigérateur dans un récipient fermé et réchauffer doucement une seule fois.',
  emoji: '🍚',
  palette: ['#C84B3A', '#3E7254'],
  ...value,
})

const bibimbapVariants = makeVariants([
  ['jeonju-yukhoe', 'de Jeonju au yukhoe', '전주 육회', 'Jeonju yukhoe', 'bœuf très frais pour yukhoe', 360, 'g', 'omnivore', [], 240, 31],
  ['jinju-yukjeon', 'de Jinju au bœuf poêlé', '진주 육전', 'Jinju yukjeon', 'fines tranches de bœuf', 400, 'g', 'omnivore', ['Œuf'], 255, 32],
  ['tongyeong-haemul', 'de Tongyeong aux fruits de mer', '통영 해물', 'Tongyeong haemul', 'fruits de mer variés', 480, 'g', 'pescetarian', ['Crustacés', 'Mollusques'], 170, 28],
  ['dolsot', 'en bol de pierre croustillant', '돌솥', 'dolsot', 'œufs', 4, 'pièces', 'vegetarian', ['Œuf'], 190, 17],
  ['sanchae', 'aux herbes sauvages', '산채', 'sanchae', 'herbes sauvages coréennes', 520, 'g', 'vegan', [], 105, 9],
  ['kkomak', 'aux coques de Beolgyo', '벌교 꼬막', 'Beolgyo kkomak', 'coques décoquillées', 440, 'g', 'pescetarian', ['Mollusques'], 155, 27],
  ['bori', 'à l’orge et aux légumes', '보리', 'bori', 'orge perlé', 360, 'g', 'vegan', ['Gluten'], 260, 9],
  ['nakji', 'au poulpe épicé', '낙지', 'nakji', 'petits poulpes nettoyés', 480, 'g', 'pescetarian', ['Mollusques'], 150, 27],
  ['dubu', 'au tofu doré', '두부', 'dubu', 'tofu ferme', 480, 'g', 'vegan', ['Soja'], 170, 19],
  ['beoseot', 'aux champignons de montagne', '버섯', 'beoseot', 'champignons coréens variés', 520, 'g', 'vegan', [], 90, 10],
])

const kimchiJjigaeVariants = makeVariants([
  ['samgyeopsal', 'à la poitrine de porc', '삼겹살', 'samgyeopsal', 'poitrine de porc', 520, 'g', 'omnivore', [], 375, 27],
  ['moksal', 'à l’échine de porc', '목살', 'moksal', 'échine de porc', 520, 'g', 'omnivore', [], 295, 31],
  ['chamchi', 'au thon', '참치', 'chamchi', 'thon au naturel égoutté', 420, 'g', 'pescetarian', ['Poisson'], 180, 34],
  ['godeungeo', 'au maquereau', '고등어', 'godeungeo', 'filets de maquereau', 520, 'g', 'pescetarian', ['Poisson'], 250, 32],
  ['kkongchi', 'au balaou du Pacifique', '꽁치', 'kkongchi', 'balaou du Pacifique', 520, 'g', 'pescetarian', ['Poisson'], 225, 31],
  ['budae', 'au jambon et à la saucisse', '부대식', 'budaesik', 'jambon cuit et saucisses', 480, 'g', 'omnivore', [], 290, 24],
  ['chadolbagi', 'à la poitrine de bœuf', '차돌박이', 'chadolbagi', 'poitrine de bœuf en fines tranches', 460, 'g', 'omnivore', [], 315, 31],
  ['dakgogi', 'au poulet', '닭고기', 'dakgogi', 'haut de cuisse de poulet', 520, 'g', 'omnivore', [], 230, 34],
  ['dubu', 'double tofu', '두부', 'dubu', 'tofu ferme', 520, 'g', 'pescetarian', ['Soja'], 175, 19],
  ['beoseot', 'aux champignons', '버섯', 'beoseot', 'pleurotes et shiitakés', 520, 'g', 'pescetarian', [], 90, 10],
])

const doenjangJjigaeVariants = makeVariants([
  ['chadolbagi', 'à la poitrine de bœuf', '차돌박이', 'chadolbagi', 'poitrine de bœuf', 440, 'g', 'omnivore', [], 315, 29],
  ['ujae', 'au bœuf et radis', '소고기 무', 'sogogi mu', 'bœuf et radis blanc', 560, 'g', 'omnivore', [], 260, 30],
  ['kkotge', 'au crabe bleu', '꽃게', 'kkotge', 'crabes bleus', 3, 'pièces', 'pescetarian', ['Crustacés'], 175, 25],
  ['bajirak', 'aux palourdes', '바지락', 'bajirak', 'palourdes', 700, 'g', 'pescetarian', ['Mollusques'], 135, 23],
  ['myeolchi', 'aux anchois séchés', '멸치', 'myeolchi', 'anchois séchés', 55, 'g', 'pescetarian', ['Poisson'], 105, 16],
  ['dubu', 'au tofu généreux', '두부', 'dubu', 'tofu ferme', 560, 'g', 'pescetarian', ['Soja'], 180, 20],
  ['aehobak', 'à la courgette coréenne', '애호박', 'aehobak', 'courgettes coréennes', 620, 'g', 'pescetarian', [], 80, 6],
  ['beoseot', 'aux champignons', '버섯', 'beoseot', 'shiitakés et pleurotes', 560, 'g', 'pescetarian', [], 90, 10],
  ['naengi', 'aux herbes naengi', '냉이', 'naengi', 'bourse-à-pasteur coréenne', 320, 'g', 'pescetarian', [], 65, 7],
  ['ureong', 'aux escargots d’eau douce', '우렁', 'ureong', 'escargots d’eau douce préparés', 420, 'g', 'pescetarian', ['Mollusques'], 130, 22],
])

const sundubuVariants = makeVariants([
  ['haemul', 'aux fruits de mer', '해물', 'haemul', 'fruits de mer variés', 520, 'g', 'pescetarian', ['Crustacés', 'Mollusques'], 175, 29],
  ['bajirak', 'aux palourdes', '바지락', 'bajirak', 'palourdes', 700, 'g', 'pescetarian', ['Mollusques'], 135, 23],
  ['saeu', 'aux crevettes', '새우', 'saeu', 'crevettes décortiquées', 480, 'g', 'pescetarian', ['Crustacés'], 145, 27],
  ['gogi', 'au bœuf haché', '소고기', 'sogogi', 'bœuf haché', 420, 'g', 'omnivore', [], 260, 29],
  ['dwaejigogi', 'au porc', '돼지고기', 'dwaejigogi', 'porc haché', 440, 'g', 'omnivore', [], 275, 27],
  ['dakgogi', 'au poulet', '닭고기', 'dakgogi', 'poulet émincé', 480, 'g', 'omnivore', [], 210, 32],
  ['kimchi', 'au kimchi mûr', '김치', 'kimchi', 'kimchi mûr', 420, 'g', 'pescetarian', ['Poisson'], 75, 4],
  ['beoseot', 'aux champignons', '버섯', 'beoseot', 'champignons variés', 520, 'g', 'pescetarian', [], 90, 10],
  ['gulg', 'aux huîtres', '굴', 'gul', 'huîtres décoquillées', 480, 'g', 'pescetarian', ['Mollusques'], 145, 25],
  ['deulkkae', 'au périlla moulu', '들깨', 'deulkkae', 'graines de périlla moulues', 120, 'g', 'pescetarian', ['Sésame'], 245, 8],
])

const budaeJjigaeVariants = makeVariants([
  ['uijeongbu', 'dans le style d’Uijeongbu', '의정부식', 'Uijeongbu-sik', 'jambon, saucisses et porc haché', 620, 'g', 'omnivore', [], 360, 30],
  ['songtan', 'dans le style de Songtan', '송탄식', 'Songtan-sik', 'saucisses fumées et bœuf haché', 620, 'g', 'omnivore', [], 375, 31],
  ['ramyeon', 'aux nouilles ramyeon', '라면', 'ramyeon', 'nouilles ramyeon', 4, 'portions', 'omnivore', ['Gluten'], 385, 10],
  ['tteok', 'aux gâteaux de riz', '떡', 'tteok', 'gâteaux de riz cylindriques', 480, 'g', 'omnivore', [], 290, 6],
  ['mandu', 'aux mandu de porc', '만두', 'mandu', 'mandu au porc', 16, 'pièces', 'omnivore', ['Gluten', 'Soja'], 330, 19],
  ['baked-beans', 'aux haricots blancs tomatés', '베이크드 빈스', 'beikeudeu binseu', 'haricots blancs à la tomate', 420, 'g', 'omnivore', [], 210, 12],
  ['chijeu', 'au fromage fondu', '치즈', 'chijeu', 'tranches de fromage fondu', 8, 'pièces', 'omnivore', ['Lait'], 275, 16],
  ['dubu', 'au tofu grillé', '두부', 'dubu', 'tofu ferme', 520, 'g', 'omnivore', ['Soja'], 170, 19],
  ['beoseot', 'aux shiitakés frais', '버섯', 'beoseot', 'champignons variés', 520, 'g', 'omnivore', [], 90, 10],
  ['extra-kimchi', 'au kimchi longuement mûri', '묵은지', 'mugeunji', 'kimchi longuement mûri', 520, 'g', 'omnivore', ['Poisson'], 85, 4],
])

const jeongolVariants = makeVariants([
  ['bulgogi', 'au bulgogi', '불고기', 'bulgogi', 'bœuf mariné en fines tranches', 620, 'g', 'omnivore', [], 290, 38],
  ['beoseot', 'aux champignons', '버섯', 'beoseot', 'champignons coréens assortis', 760, 'g', 'vegan', [], 125, 16],
  ['mandu', 'aux raviolis mandu', '만두', 'mandu', 'mandu', 20, 'pièces', 'omnivore', ['Gluten', 'Soja'], 360, 22],
  ['dubu', 'au tofu', '두부', 'dubu', 'tofu ferme', 620, 'g', 'vegan', ['Soja'], 200, 23],
  ['gopchang', 'aux abats de bœuf', '곱창', 'gopchang', 'intestins de bœuf nettoyés', 620, 'g', 'omnivore', [], 340, 25],
  ['haemul', 'aux fruits de mer', '해물', 'haemul', 'fruits de mer variés', 720, 'g', 'pescetarian', ['Crustacés', 'Mollusques'], 205, 36],
  ['nakji', 'au poulpe', '낙지', 'nakji', 'petits poulpes nettoyés', 620, 'g', 'pescetarian', ['Mollusques'], 160, 30],
  ['dak', 'au poulet', '닭', 'dak', 'cuisses de poulet désossées', 700, 'g', 'omnivore', [], 265, 41],
  ['eomuk', 'aux gâteaux de poisson', '어묵', 'eomuk', 'gâteaux de poisson coréens', 620, 'g', 'pescetarian', ['Poisson', 'Gluten'], 245, 20],
  ['sachal', 'aux légumes de temple', '사찰 채소', 'sachal chaeso', 'légumes et tofu de temple', 820, 'g', 'vegan', ['Soja'], 175, 20],
])

const bulgogiVariants = makeVariants([
  ['seoul-sogogi', 'au bœuf façon Séoul', '서울 소불고기', 'Seoul sobulgogi', 'faux-filet de bœuf', 720, 'g', 'omnivore', [], 310, 42],
  ['eonyang', 'grillé façon Eonyang', '언양식', 'Eonyang-sik', 'bœuf haché au couteau', 720, 'g', 'omnivore', [], 300, 40],
  ['gwangyang', 'sur braise façon Gwangyang', '광양식', 'Gwangyang-sik', 'bœuf en très fines tranches', 720, 'g', 'omnivore', [], 305, 41],
  ['dwaeji', 'au porc pimenté', '돼지', 'dwaeji', 'échine de porc', 720, 'g', 'omnivore', [], 320, 39],
  ['dak', 'au poulet', '닭', 'dak', 'hauts de cuisse de poulet', 720, 'g', 'omnivore', [], 250, 42],
  ['ori', 'au canard', '오리', 'ori', 'magret de canard', 700, 'g', 'omnivore', [], 335, 36],
  ['ojingeo', 'au calamar', '오징어', 'ojingeo', 'calamar nettoyé', 680, 'g', 'pescetarian', ['Mollusques'], 155, 31],
  ['nakji', 'au poulpe', '낙지', 'nakji', 'petits poulpes nettoyés', 680, 'g', 'pescetarian', ['Mollusques'], 160, 32],
  ['beoseot', 'aux pleurotes', '버섯', 'beoseot', 'pleurotes du panicaut', 680, 'g', 'vegan', [], 115, 12],
  ['dubu', 'au tofu ferme', '두부', 'dubu', 'tofu ferme', 680, 'g', 'vegan', ['Soja'], 215, 25],
])

const jjimVariants = makeVariants([
  ['sogalbi', 'aux côtes de bœuf galbi-jjim', '소갈비찜', 'sogalbi-jjim', 'côtes courtes de bœuf', 1200, 'g', 'omnivore', [], 430, 42],
  ['maeun-galbi', 'aux côtes épicées de Daegu', '매운 갈비찜', 'maeun galbi-jjim', 'côtes de bœuf', 1200, 'g', 'omnivore', [], 425, 41],
  ['dwaeji-galbi', 'aux travers de porc', '돼지갈비찜', 'dwaeji-galbi-jjim', 'travers de porc', 1200, 'g', 'omnivore', [], 410, 39],
  ['andong-jjimdak', 'au poulet d’Andong', '안동찜닭', 'Andong jjimdak', 'poulet fermier en morceaux', 1200, 'g', 'omnivore', [], 330, 43],
  ['dakbokkeumtang', 'au poulet pimenté', '닭볶음탕', 'dakbokkeumtang', 'cuisses de poulet', 1100, 'g', 'omnivore', [], 320, 42],
  ['agwi', 'à la baudroie épicée', '아귀찜', 'agwi-jjim', 'baudroie en morceaux', 900, 'g', 'pescetarian', ['Poisson'], 190, 38],
  ['haemul', 'aux fruits de mer', '해물찜', 'haemul-jjim', 'fruits de mer variés', 900, 'g', 'pescetarian', ['Crustacés', 'Mollusques'], 205, 39],
  ['kodari', 'au lieu jaune séché', '코다리찜', 'kodari-jjim', 'lieu jaune semi-séché', 900, 'g', 'pescetarian', ['Poisson'], 215, 40],
  ['dubu', 'au tofu braisé', '두부찜', 'dubu-jjim', 'tofu ferme', 760, 'g', 'vegan', ['Soja'], 225, 27],
  ['beoseot', 'aux champignons et racines', '버섯 채소찜', 'beoseot chaeso-jjim', 'champignons et légumes-racines', 1000, 'g', 'vegan', [], 180, 14],
])

const barbecueVariants = makeVariants([
  ['samgyeopsal', 'à la poitrine de porc samgyeopsal', '삼겹살', 'samgyeopsal', 'poitrine de porc en tranches épaisses', 900, 'g', 'omnivore', [], 440, 32],
  ['moksal', 'à l’échine de porc moksal', '목살', 'moksal', 'échine de porc', 900, 'g', 'omnivore', [], 340, 39],
  ['hangjeongsal', 'à la joue de porc hangjeongsal', '항정살', 'hangjeongsal', 'joue de porc', 820, 'g', 'omnivore', [], 390, 35],
  ['galmaegisal', 'à l’onglet de porc galmaegisal', '갈매기살', 'galmaegisal', 'onglet de porc', 820, 'g', 'omnivore', [], 315, 40],
  ['dwaejigalbi', 'aux côtes de porc marinées', '돼지갈비', 'dwaeji-galbi', 'côtes de porc désossées', 900, 'g', 'omnivore', [], 360, 38],
  ['sogalbi', 'aux côtes de bœuf marinées', '소갈비', 'sogalbi', 'côtes courtes de bœuf', 900, 'g', 'omnivore', [], 405, 41],
  ['deungsim', 'à l’entrecôte de bœuf', '등심', 'deungsim', 'entrecôte de bœuf', 820, 'g', 'omnivore', [], 355, 44],
  ['chadolbagi', 'à la poitrine de bœuf très fine', '차돌박이', 'chadolbagi', 'poitrine de bœuf en lamelles', 820, 'g', 'omnivore', [], 380, 38],
  ['dakgui', 'au poulet mariné', '닭구이', 'dak-gui', 'hauts de cuisse de poulet', 900, 'g', 'omnivore', [], 275, 45],
  ['origui', 'au canard grillé', '오리구이', 'ori-gui', 'magret de canard', 860, 'g', 'omnivore', [], 350, 39],
])

const dakgalbiVariants = makeVariants([
  ['chuncheon', 'classique de Chuncheon', '춘천식', 'Chuncheon-sik', 'pâte pimentée de Chuncheon', 150, 'g', 'omnivore', ['Soja'], 175, 6],
  ['ppyeo', 'au poulet avec os', '뼈 닭갈비', 'ppyeo dakgalbi', 'morceaux de poulet avec os', 420, 'g', 'omnivore', [], 185, 24],
  ['chijeu', 'au fromage', '치즈', 'chijeu', 'mozzarella', 320, 'g', 'omnivore', ['Lait'], 310, 23],
  ['tteok', 'aux gâteaux de riz', '떡', 'tteok', 'gâteaux de riz', 480, 'g', 'omnivore', [], 290, 6],
  ['goguma', 'à la patate douce', '고구마', 'goguma', 'patates douces', 560, 'g', 'omnivore', [], 240, 5],
  ['kkaennip', 'aux feuilles de périlla', '깻잎', 'kkaennip', 'feuilles de périlla', 120, 'g', 'omnivore', ['Sésame'], 45, 4],
  ['beoseot', 'aux champignons', '버섯', 'beoseot', 'champignons variés', 520, 'g', 'omnivore', [], 90, 10],
  ['udong', 'aux nouilles udon', '우동', 'udong', 'nouilles udon', 600, 'g', 'omnivore', ['Gluten'], 310, 10],
  ['makguksu', 'aux nouilles de sarrasin', '막국수', 'makguksu', 'nouilles de sarrasin', 560, 'g', 'omnivore', ['Gluten'], 285, 11],
  ['bokkeumbap', 'fini au riz sauté', '볶음밥', 'bokkeumbap', 'riz cuit froid', 720, 'g', 'omnivore', [], 270, 6],
])

const bossamVariants = makeVariants([
  ['samgyeopsal', 'à la poitrine de porc', '삼겹살', 'samgyeopsal', 'poitrine de porc', 950, 'g', 'omnivore', [], 430, 34],
  ['moksal', 'à l’échine de porc', '목살', 'moksal', 'échine de porc', 950, 'g', 'omnivore', [], 335, 41],
  ['apdarisal', 'à l’épaule de porc', '앞다리살', 'apdarisal', 'épaule de porc', 950, 'g', 'omnivore', [], 315, 42],
  ['jokbal', 'au jarret façon jokbal', '족발', 'jokbal', 'jarret de porc', 1100, 'g', 'omnivore', [], 365, 39],
  ['suyuk', 'au bœuf suyuk', '소고기 수육', 'sogogi suyuk', 'paleron de bœuf', 900, 'g', 'omnivore', [], 310, 44],
  ['dak', 'au poulet poché', '닭', 'dak', 'poulet fermier', 1100, 'g', 'omnivore', [], 270, 45],
  ['ori', 'au canard poché', '오리', 'ori', 'canard en morceaux', 1000, 'g', 'omnivore', [], 345, 39],
  ['gul', 'aux huîtres fraîches', '굴', 'gul', 'huîtres décoquillées', 480, 'g', 'pescetarian', ['Mollusques'], 145, 25],
  ['hongeo-samhap', 'en samhap au poisson fermenté', '홍어삼합', 'hongeo samhap', 'raie fermentée et porc bouilli', 800, 'g', 'omnivore', ['Poisson'], 320, 37],
  ['dubu-beoseot', 'au tofu et aux champignons', '두부 버섯', 'dubu beoseot', 'tofu ferme et pleurotes', 760, 'g', 'vegan', ['Soja'], 205, 24],
])

const gukbapVariants = makeVariants([
  ['busan-dwaeji', 'au porc de Busan', '부산 돼지국밥', 'Busan dwaeji-gukbap', 'porc bouilli et son bouillon', 720, 'g', 'omnivore', [], 315, 42],
  ['sundae', 'au boudin sundae', '순대국밥', 'sundae-gukbap', 'sundae et abats de porc', 680, 'g', 'omnivore', [], 340, 31],
  ['someori', 'à la tête de bœuf', '소머리국밥', 'someori-gukbap', 'joue et tête de bœuf cuites', 680, 'g', 'omnivore', [], 300, 39],
  ['seolleongtang', 'au bouillon d’os seolleongtang', '설렁탕', 'seolleongtang', 'os et poitrine de bœuf', 1200, 'g', 'omnivore', [], 295, 37],
  ['gomtang', 'au bouillon clair gomtang', '곰탕', 'gomtang', 'jarret de bœuf', 760, 'g', 'omnivore', [], 310, 42],
  ['jeonju-kongnamul', 'aux pousses de soja de Jeonju', '전주 콩나물국밥', 'Jeonju kongnamul-gukbap', 'pousses de soja', 620, 'g', 'pescetarian', ['Poisson', 'Soja'], 95, 10],
  ['gul', 'aux huîtres', '굴국밥', 'gul-gukbap', 'huîtres décoquillées', 520, 'g', 'pescetarian', ['Mollusques'], 150, 27],
  ['dak', 'au poulet', '닭국밥', 'dak-gukbap', 'poulet effiloché', 680, 'g', 'omnivore', [], 250, 43],
  ['chueo', 'à la loche', '추어국밥', 'chueo-gukbap', 'loches cuites et passées', 600, 'g', 'pescetarian', ['Poisson'], 190, 32],
  ['bugeo', 'au lieu jaune séché', '북어국밥', 'bugeo-gukbap', 'lieu jaune séché', 320, 'g', 'pescetarian', ['Poisson'], 180, 35],
])

const coldNoodleVariants = makeVariants([
  ['pyeongyang-mul', 'mul-naengmyeon de style Pyongyang', '평양 물냉면', 'Pyeongyang mul-naengmyeon', 'nouilles fines au sarrasin', 680, 'g', 'omnivore', ['Gluten'], 290, 11],
  ['hamheung-bibim', 'bibim-naengmyeon de Hamhung', '함흥 비빔냉면', 'Hamheung bibim-naengmyeon', 'nouilles d’amidon de patate douce', 680, 'g', 'omnivore', [], 285, 7],
  ['hoe-naengmyeon', 'hoe-naengmyeon à la raie', '회냉면', 'hoe-naengmyeon', 'raie crue assaisonnée', 420, 'g', 'pescetarian', ['Poisson'], 165, 28],
  ['yeolmu', 'aux jeunes radis yeolmu', '열무냉면', 'yeolmu-naengmyeon', 'kimchi de jeunes radis', 480, 'g', 'pescetarian', ['Poisson'], 85, 5],
  ['dongchimi', 'au bouillon de dongchimi', '동치미냉면', 'dongchimi-naengmyeon', 'dongchimi et son jus', 900, 'g', 'vegan', [], 70, 3],
  ['chuncheon-makguksu', 'makguksu de Chuncheon', '춘천 막국수', 'Chuncheon makguksu', 'nouilles de sarrasin', 680, 'g', 'vegan', ['Gluten'], 295, 11],
  ['busan-milmyeon', 'milmyeon de Busan', '부산 밀면', 'Busan milmyeon', 'nouilles de blé et amidon', 680, 'g', 'omnivore', ['Gluten'], 300, 10],
  ['chogye', 'chogye-guksu au poulet', '초계국수', 'chogye-guksu', 'poulet froid effiloché', 520, 'g', 'omnivore', [], 220, 36],
  ['jjolmyeon', 'jjolmyeon épicé et élastique', '쫄면', 'jjolmyeon', 'nouilles jjolmyeon', 680, 'g', 'vegan', ['Gluten'], 310, 10],
  ['bibim-guksu', 'bibim-guksu au kimchi', '김치 비빔국수', 'kimchi bibim-guksu', 'nouilles somyeon et kimchi', 760, 'g', 'pescetarian', ['Gluten', 'Poisson'], 320, 11],
])

const kalguksuVariants = makeVariants([
  ['myeolchi', 'au bouillon d’anchois', '멸치', 'myeolchi', 'anchois séchés', 65, 'g', 'pescetarian', ['Poisson'], 110, 18],
  ['bajirak', 'aux palourdes', '바지락', 'bajirak', 'palourdes', 800, 'g', 'pescetarian', ['Mollusques'], 145, 25],
  ['dak', 'au poulet', '닭', 'dak', 'poulet fermier', 950, 'g', 'omnivore', [], 270, 44],
  ['deulkkae', 'au périlla moulu', '들깨', 'deulkkae', 'graines de périlla moulues', 150, 'g', 'vegan', ['Sésame'], 290, 9],
  ['haemul', 'aux fruits de mer', '해물', 'haemul', 'fruits de mer variés', 680, 'g', 'pescetarian', ['Crustacés', 'Mollusques'], 190, 34],
  ['beoseot', 'aux champignons', '버섯', 'beoseot', 'champignons variés', 620, 'g', 'vegan', [], 100, 11],
  ['sogogi', 'au bœuf', '소고기', 'sogogi', 'bœuf en fines lamelles', 520, 'g', 'omnivore', [], 270, 34],
  ['jang', 'au bouillon pimenté jang', '장', 'jang', 'gochujang et doenjang', 120, 'g', 'vegan', ['Soja'], 145, 8],
  ['aehobak', 'à la courgette coréenne', '애호박', 'aehobak', 'courgettes coréennes', 620, 'g', 'vegan', [], 80, 6],
  ['maesaengi', 'à l’algue maesaengi', '매생이', 'maesaengi', 'algue maesaengi', 280, 'g', 'pescetarian', [], 45, 7],
])

const japchaeVariants = makeVariants([
  ['sogogi', 'au bœuf', '소고기', 'sogogi', 'bœuf en fines lanières', 520, 'g', 'omnivore', [], 270, 34],
  ['dwaejigogi', 'au porc', '돼지고기', 'dwaejigogi', 'porc en fines lanières', 520, 'g', 'omnivore', [], 255, 32],
  ['dakgogi', 'au poulet', '닭고기', 'dakgogi', 'poulet en fines lanières', 520, 'g', 'omnivore', [], 210, 35],
  ['haemul', 'aux fruits de mer', '해물', 'haemul', 'crevettes et calamar', 560, 'g', 'pescetarian', ['Crustacés', 'Mollusques'], 175, 31],
  ['gungjung', 'royal multicolore', '궁중', 'gungjung', 'œufs en fines omelettes colorées', 6, 'pièces', 'vegetarian', ['Œuf'], 220, 19],
  ['beoseot', 'aux champignons', '버섯', 'beoseot', 'shiitakés et pleurotes', 620, 'g', 'vegan', [], 100, 11],
  ['dubu', 'au tofu doré', '두부', 'dubu', 'tofu ferme', 560, 'g', 'vegan', ['Soja'], 185, 21],
  ['sigeumchi', 'aux épinards abondants', '시금치', 'sigeumchi', 'épinards frais', 720, 'g', 'vegan', [], 95, 12],
  ['buchu', 'à la ciboule aillée', '부추', 'buchu', 'ciboule aillée', 520, 'g', 'vegan', [], 75, 8],
  ['saesongi', 'aux pleurotes du panicaut', '새송이', 'saesongi', 'pleurotes du panicaut', 620, 'g', 'vegan', [], 110, 12],
])

const tteokbokkiVariants = makeVariants([
  ['gochujang', 'classique au gochujang', '고추장', 'gochujang', 'gochujang', 130, 'g', 'vegan', ['Soja'], 170, 7],
  ['gungjung', 'royal à la sauce soja', '궁중', 'gungjung', 'bœuf mariné et sauce soja', 520, 'g', 'omnivore', ['Soja', 'Gluten'], 295, 33],
  ['rabokki', 'aux nouilles ramyeon', '라볶이', 'rabokki', 'nouilles ramyeon', 4, 'portions', 'vegan', ['Gluten'], 385, 10],
  ['eomuk', 'aux gâteaux de poisson de Busan', '부산 어묵', 'Busan eomuk', 'gâteaux de poisson', 560, 'g', 'pescetarian', ['Poisson', 'Gluten'], 235, 19],
  ['haemul', 'aux fruits de mer', '해물', 'haemul', 'fruits de mer variés', 620, 'g', 'pescetarian', ['Crustacés', 'Mollusques'], 185, 32],
  ['deulkkae', 'au périlla', '들깨', 'deulkkae', 'graines de périlla moulues', 130, 'g', 'vegan', ['Sésame'], 255, 8],
  ['chijeu', 'au fromage gratiné', '치즈', 'chijeu', 'mozzarella', 320, 'g', 'vegetarian', ['Lait'], 310, 23],
  ['roje', 'à la sauce rosée moderne', '로제', 'roje', 'crème et gochujang', 420, 'ml', 'vegetarian', ['Lait', 'Soja'], 280, 9],
  ['keore', 'au curry coréen', '카레', 'kare', 'curry coréen en poudre', 75, 'g', 'vegan', ['Gluten'], 115, 4],
  ['jjajang', 'à la pâte de haricots noirs', '짜장', 'jjajang', 'chunjang', 120, 'g', 'vegan', ['Soja', 'Gluten'], 145, 8],
])

const jeonVariants = makeVariants([
  ['haemul-pajeon', 'haemul-pajeon aux fruits de mer', '해물파전', 'haemul-pajeon', 'fruits de mer et cébettes', 620, 'g', 'pescetarian', ['Crustacés', 'Mollusques'], 200, 31],
  ['kimchi-jeon', 'kimchi-jeon bien croustillant', '김치전', 'kimchi-jeon', 'kimchi mûr', 520, 'g', 'pescetarian', ['Poisson'], 85, 5],
  ['bindaetteok', 'bindaetteok au haricot mungo', '빈대떡', 'bindaetteok', 'haricots mungo décortiqués', 520, 'g', 'vegan', [], 320, 20],
  ['gamja-jeon', 'gamja-jeon de pomme de terre', '감자전', 'gamja-jeon', 'pommes de terre râpées', 800, 'g', 'vegan', [], 245, 7],
  ['hobak-jeon', 'hobak-jeon de courgette', '호박전', 'hobak-jeon', 'courgettes coréennes', 700, 'g', 'vegetarian', ['Œuf'], 145, 12],
  ['dubu-jeon', 'dubu-jeon au tofu', '두부전', 'dubu-jeon', 'tofu ferme', 680, 'g', 'vegetarian', ['Soja', 'Œuf'], 235, 25],
  ['dongtae-jeon', 'dongtae-jeon au lieu jaune', '동태전', 'dongtae-jeon', 'filets de lieu jaune', 680, 'g', 'pescetarian', ['Poisson', 'Œuf'], 195, 35],
  ['gul-jeon', 'gul-jeon aux huîtres', '굴전', 'gul-jeon', 'huîtres décoquillées', 560, 'g', 'pescetarian', ['Mollusques', 'Œuf'], 180, 28],
  ['yukjeon', 'yukjeon au bœuf', '육전', 'yukjeon', 'fines tranches de bœuf', 620, 'g', 'omnivore', ['Œuf'], 285, 38],
  ['beoseot-jeon', 'beoseot-jeon aux champignons', '버섯전', 'beoseot-jeon', 'champignons variés', 680, 'g', 'vegetarian', ['Œuf'], 155, 15],
])

const grilledFishVariants = makeVariants([
  ['godeungeo', 'au maquereau salé', '고등어', 'godeungeo', 'maquereau entier préparé', 900, 'g', 'pescetarian', ['Poisson'], 265, 39],
  ['galchi', 'au poisson-sabre', '갈치', 'galchi', 'tronçons de poisson-sabre', 900, 'g', 'pescetarian', ['Poisson'], 205, 36],
  ['jogi', 'au croaker jaune', '조기', 'jogi', 'croakers jaunes entiers', 4, 'pièces', 'pescetarian', ['Poisson'], 190, 35],
  ['kkongchi', 'au balaou du Pacifique', '꽁치', 'kkongchi', 'balaous du Pacifique', 8, 'pièces', 'pescetarian', ['Poisson'], 240, 36],
  ['hwangtae', 'au lieu jaune séché', '황태', 'hwangtae', 'lieu jaune séché', 4, 'pièces', 'pescetarian', ['Poisson'], 180, 38],
  ['imyeonsu', 'au maquereau atka', '임연수', 'imyeonsu', 'maquereaux atka', 4, 'pièces', 'pescetarian', ['Poisson'], 250, 38],
  ['jangeo', 'à l’anguille en sauce', '장어', 'jangeo', 'anguilles préparées', 720, 'g', 'pescetarian', ['Poisson'], 320, 34],
  ['domi', 'à la dorade entière', '도미', 'domi', 'dorade entière vidée', 1000, 'g', 'pescetarian', ['Poisson'], 195, 39],
  ['gajami', 'au flet', '가자미', 'gajami', 'flets entiers', 4, 'pièces', 'pescetarian', ['Poisson'], 185, 36],
  ['yeoneo', 'au saumon', '연어', 'yeoneo', 'pavés de saumon', 760, 'g', 'pescetarian', ['Poisson'], 285, 40],
])

const jorimVariants = makeVariants([
  ['godeungeo', 'au maquereau et radis', '고등어조림', 'godeungeo-jorim', 'maquereau', 900, 'g', 'pescetarian', ['Poisson'], 260, 39],
  ['galchi', 'au poisson-sabre de Jeju', '갈치조림', 'galchi-jorim', 'poisson-sabre', 900, 'g', 'pescetarian', ['Poisson'], 205, 36],
  ['eundaegu', 'à la morue charbonnière', '은대구조림', 'eundaegu-jorim', 'morue charbonnière', 820, 'g', 'pescetarian', ['Poisson'], 245, 38],
  ['kodari', 'au lieu jaune semi-séché', '코다리조림', 'kodari-jorim', 'lieu jaune semi-séché', 820, 'g', 'pescetarian', ['Poisson'], 215, 40],
  ['dubu', 'au tofu', '두부조림', 'dubu-jorim', 'tofu ferme', 760, 'g', 'vegan', ['Soja'], 230, 27],
  ['gamja', 'aux pommes de terre', '감자조림', 'gamja-jorim', 'pommes de terre grelots', 820, 'g', 'vegan', [], 240, 7],
  ['yeongeun', 'à la racine de lotus', '연근조림', 'yeongeun-jorim', 'racine de lotus', 700, 'g', 'vegan', [], 210, 8],
  ['sogogi-jang', 'au bœuf jangjorim', '소고기장조림', 'sogogi-jangjorim', 'paleron de bœuf', 720, 'g', 'omnivore', [], 315, 42],
  ['mechurial', 'aux œufs de caille', '메추리알장조림', 'mechurial-jangjorim', 'œufs de caille', 32, 'pièces', 'vegetarian', ['Œuf'], 235, 20],
  ['ueong', 'à la bardane', '우엉조림', 'ueong-jorim', 'racines de bardane', 680, 'g', 'vegan', [], 185, 7],
])

const sotbapVariants = makeVariants([
  ['jeonbok', 'à l’ormeau de Jeju', '전복', 'jeonbok', 'ormeaux préparés', 12, 'pièces', 'pescetarian', ['Mollusques'], 210, 30],
  ['gul', 'aux huîtres de Tongyeong', '통영 굴', 'Tongyeong gul', 'huîtres décoquillées', 560, 'g', 'pescetarian', ['Mollusques'], 155, 27],
  ['kongnamul', 'aux pousses de soja', '콩나물', 'kongnamul', 'pousses de soja', 620, 'g', 'vegan', ['Soja'], 95, 11],
  ['beoseot', 'aux champignons', '버섯', 'beoseot', 'shiitakés et pleurotes', 620, 'g', 'vegan', [], 100, 11],
  ['bam-daechu', 'aux châtaignes et jujubes', '밤 대추', 'bam daechu', 'châtaignes et jujubes', 520, 'g', 'vegan', ['Fruits à coque'], 260, 7],
  ['goguma', 'à la patate douce', '고구마', 'goguma', 'patates douces', 620, 'g', 'vegan', [], 245, 5],
  ['sogogi', 'au bœuf mariné', '소고기', 'sogogi', 'bœuf mariné', 520, 'g', 'omnivore', [], 275, 35],
  ['dakgogi', 'au poulet et ginseng', '닭고기 인삼', 'dakgogi insam', 'poulet et racines de ginseng', 620, 'g', 'omnivore', [], 245, 38],
  ['nakji', 'au poulpe', '낙지', 'nakji', 'petits poulpes nettoyés', 560, 'g', 'pescetarian', ['Mollusques'], 155, 29],
  ['ogok', 'aux cinq céréales', '오곡', 'ogok', 'millet, sorgho, haricot rouge et riz noir', 520, 'g', 'vegan', [], 310, 13],
])

const dinnerFamilies: DinnerFamily[] = [
  family({
    key: 'bibimbap',
    title: 'Bibimbap coréen aux namul',
    nativeTitle: '나물 비빔밥',
    romanizedTitle: 'namul bibimbap',
    description: 'Un bol de riz chaud rassemble légumes assaisonnés séparément, pâte de piment, huile de sésame et garniture avant d’être mélangé à table.',
    culturalNote: 'Le bibimbap valorise les préparations de légumes appelées namul; couleurs, saveurs et textures sont disposées distinctement avant le mélange final.',
    category: 'Bols de riz composés',
    region: 'Toute la Corée du Sud',
    style: 'Cuisine familiale et régionale',
    variants: bibimbapVariants,
    baseIngredients: ingredients(
      ['riz rond coréen', 480, 'g'], ['pousses de soja', 320, 'g'], ['épinards', 320, 'g'],
      ['carottes', 260, 'g'], ['courgette coréenne', 320, 'g'], ['gochujang', 90, 'g'],
      ['huile de sésame grillé', 32, 'ml'], ['graines de sésame', 28, 'g'], ['ail', 24, 'g'],
    ),
    technique: 'Cuire et assaisonner chaque namul séparément, dresser par couleurs sur le riz et ne mélanger avec le gochujang qu’au moment de manger.',
    prepTime: 38,
    cookTime: 30,
    baseCalories: 470,
    baseProtein: 14,
    allergens: ['Soja', 'Sésame'],
    bentoSafe: true,
    tags: ['bibimbap', 'namul', 'riz', 'bol composé'],
    tip: 'Essorez soigneusement les légumes blanchis afin que leurs assaisonnements restent distincts et que le riz ne devienne pas aqueux.',
    emoji: '🍚',
    palette: ['#C54934', '#4E8152'],
  }),
  family({
    key: 'kimchi-jjigae',
    title: 'Kimchi-jjigae au kimchi mûr',
    nativeTitle: '묵은지 김치찌개',
    romanizedTitle: 'mugeunji kimchi-jjigae',
    description: 'Un ragoût rouge et acidulé fait longuement mijoter du kimchi bien mûr avec tofu, aromates et une garniture savoureuse, servi avec du riz.',
    culturalNote: 'Le kimchi-jjigae utilise idéalement un kimchi âgé dont l’acidité résiste à la cuisson; son jus est un assaisonnement à part entière.',
    category: 'Ragoûts jjigae',
    region: 'Toute la Corée du Sud',
    style: 'Cuisine domestique coréenne',
    role: 'Soupe',
    variants: kimchiJjigaeVariants,
    baseIngredients: ingredients(
      ['kimchi de chou bien mûr', 720, 'g'], ['jus de kimchi', 220, 'ml'], ['tofu ferme', 520, 'g'],
      ['bouillon d’anchois et kombu', 1200, 'ml'], ['cébettes', 100, 'g'], ['ail', 28, 'g'],
      ['gochugaru', 22, 'g'], ['huile de sésame', 18, 'ml'], ['riz rond coréen', 440, 'g'],
    ),
    technique: 'Faire revenir kimchi et garniture, mouiller avec le bouillon puis mijoter jusqu’à tendreté avant d’ajouter le tofu sans le briser.',
    prepTime: 22,
    cookTime: 38,
    baseCalories: 430,
    baseProtein: 22,
    diet: 'pescetarian',
    allergens: ['Poisson', 'Soja', 'Sésame'],
    tags: ['kimchi-jjigae', 'mugeunji', 'ragoût', 'kimchi'],
    tip: 'Un kimchi encore jeune donnera un bouillon plat; prolongez sa maturation ou ajoutez davantage de son jus acidulé.',
    emoji: '🍲',
    palette: ['#B63A31', '#6B4935'],
  }),
  family({
    key: 'doenjang-jjigae',
    title: 'Doenjang-jjigae à la pâte de soja',
    nativeTitle: '된장찌개',
    romanizedTitle: 'doenjang-jjigae',
    description: 'Ce ragoût quotidien associe pâte de soja fermentée, bouillon d’anchois, tofu et légumes taillés en bouchées dans un ttukbaegi fumant.',
    culturalNote: 'La saveur varie avec chaque doenjang familial; la pâte est dissoute dans le bouillon plutôt que frite afin de conserver son parfum fermenté.',
    category: 'Ragoûts de soja fermenté',
    region: 'Toute la Corée du Sud',
    style: 'Cuisine familiale coréenne',
    role: 'Soupe',
    variants: doenjangJjigaeVariants,
    baseIngredients: ingredients(
      ['doenjang', 105, 'g'], ['bouillon d’anchois et kombu', 1350, 'ml'], ['tofu ferme', 480, 'g'],
      ['courgette coréenne', 420, 'g'], ['pomme de terre', 380, 'g'], ['oignon', 260, 'g'],
      ['piment vert', 45, 'g'], ['ail', 25, 'g'], ['riz rond coréen', 440, 'g'],
    ),
    technique: 'Dissoudre le doenjang dans le bouillon, cuire les légumes selon leur fermeté puis ajouter tofu et garniture sans ébullition excessive.',
    prepTime: 20,
    cookTime: 32,
    baseCalories: 445,
    baseProtein: 23,
    diet: 'pescetarian',
    allergens: ['Poisson', 'Soja'],
    tags: ['doenjang-jjigae', 'soja fermenté', 'ttukbaegi', 'ragoût'],
    tip: 'Dosez la pâte après l’avoir goûtée : la salinité d’un doenjang artisanal varie fortement d’un producteur à l’autre.',
    emoji: '🥘',
    palette: ['#8B603A', '#6D8247'],
  }),
  family({
    key: 'sundubu-jjigae',
    title: 'Sundubu-jjigae au tofu soyeux',
    nativeTitle: '순두부찌개',
    romanizedTitle: 'sundubu-jjigae',
    description: 'Du tofu non pressé frémit dans un bouillon rouge parfumé au gochugaru, à l’ail et à l’huile pimentée, avec une garniture choisie.',
    culturalNote: 'Le sundubu est si fragile qu’il se prélève à la cuillère; le ragoût arrive encore bouillonnant dans son pot de terre individuel.',
    category: 'Ragoûts de tofu soyeux',
    region: 'Toute la Corée du Sud',
    style: 'Cuisine de ttukbaegi',
    role: 'Soupe',
    variants: sundubuVariants,
    baseIngredients: ingredients(
      ['sundubu', 900, 'g'], ['bouillon d’anchois et kombu', 1300, 'ml'], ['gochugaru', 28, 'g'],
      ['huile pimentée coréenne', 40, 'ml'], ['ail', 30, 'g'], ['oignon', 260, 'g'],
      ['cébettes', 90, 'g'], ['œufs', 4, 'pièces'], ['riz rond coréen', 440, 'g'],
    ),
    technique: 'Parfumer doucement l’huile au gochugaru, construire le bouillon puis déposer le sundubu à la cuillère et cuire sans le remuer.',
    prepTime: 18,
    cookTime: 26,
    baseCalories: 430,
    baseProtein: 24,
    diet: 'pescetarian',
    allergens: ['Poisson', 'Soja', 'Œuf'],
    batchable: false,
    tags: ['sundubu-jjigae', 'tofu soyeux', 'ttukbaegi', 'gochugaru'],
    tip: 'Ajoutez le tofu en larges cuillerées et secouez le pot plutôt que de mélanger pour préserver ses morceaux délicats.',
    emoji: '🌶️',
    palette: ['#BA382F', '#D6953E'],
  }),
  family({
    key: 'budae-jjigae',
    title: 'Budae-jjigae d’Uijeongbu',
    nativeTitle: '의정부 부대찌개',
    romanizedTitle: 'Uijeongbu budae-jjigae',
    description: 'Ce ragoût moderne réunit kimchi, charcuteries, haricots, tofu et nouilles dans un bouillon pimenté servi bouillonnant au centre de la table.',
    culturalNote: 'Né après la guerre de Corée autour des bases américaines, le budae-jjigae transforme des produits importés en plat collectif pleinement coréen.',
    category: 'Ragoûts contemporains',
    region: 'Uijeongbu et Songtan, Gyeonggi',
    style: 'Cuisine urbaine d’après-guerre',
    role: 'Soupe',
    variants: budaeJjigaeVariants,
    baseIngredients: ingredients(
      ['kimchi mûr', 560, 'g'], ['bouillon de porc et bœuf', 1500, 'ml'], ['tofu ferme', 420, 'g'],
      ['gâteaux de riz', 320, 'g'], ['gochujang', 85, 'g'], ['gochugaru', 22, 'g'],
      ['ail', 28, 'g'], ['cébettes', 100, 'g'], ['riz rond coréen', 440, 'g'],
    ),
    technique: 'Ranger les composants dans une marmite large, verser le bouillon assaisonné puis cuire à table en ajoutant les nouilles vers la fin.',
    prepTime: 25,
    cookTime: 30,
    baseCalories: 520,
    baseProtein: 25,
    diet: 'omnivore',
    allergens: ['Poisson', 'Soja', 'Gluten'],
    familyScore: 4.8,
    tags: ['budae-jjigae', 'Uijeongbu', 'ragoût collectif', 'cuisine moderne'],
    tip: 'Ajoutez les nouilles seulement quand les autres éléments sont chauds, sinon leur amidon épaissit trop vite le bouillon.',
    emoji: '🍲',
    palette: ['#B13B31', '#6B5740'],
  }),
  family({
    key: 'jeongol',
    title: 'Jeongol coréen à partager',
    nativeTitle: '모둠 전골',
    romanizedTitle: 'modeum jeongol',
    description: 'Une marmite basse présente légumes, tofu, nouilles et garniture en motifs ordonnés avant une cuisson douce dans un bouillon clair ou relevé.',
    culturalNote: 'Plus composé qu’un jjigae quotidien, le jeongol vient d’une tradition de plats de cour devenue repas convivial cuit au centre de la table.',
    category: 'Marmites jeongol',
    region: 'Toute la Corée du Sud',
    style: 'Cuisine collective coréenne',
    variants: jeongolVariants,
    baseIngredients: ingredients(
      ['bouillon de kombu et shiitaké', 1600, 'ml'], ['chou napa', 620, 'g'], ['tofu ferme', 420, 'g'],
      ['radis blanc', 320, 'g'], ['vermicelles de patate douce', 260, 'g'], ['cébettes', 110, 'g'],
      ['ail', 28, 'g'], ['sauce soja pour soupe', 48, 'ml'], ['riz rond coréen', 440, 'g'],
    ),
    technique: 'Tailler les composants régulièrement, les ranger en secteurs dans la marmite puis cuire à frémissement en prélevant par petites portions.',
    prepTime: 35,
    cookTime: 32,
    baseCalories: 465,
    baseProtein: 20,
    allergens: ['Soja', 'Gluten'],
    batchable: false,
    tags: ['jeongol', 'marmite', 'repas partagé', 'cuisine de cour'],
    tip: 'Le bouillon doit affleurer les ingrédients sans les submerger pour conserver la présentation et concentrer les saveurs.',
    emoji: '🥘',
    palette: ['#A85439', '#4E7654'],
  }),
  family({
    key: 'bulgogi',
    title: 'Bulgogi mariné à la poire nashi',
    nativeTitle: '배 양념 불고기',
    romanizedTitle: 'bae yangnyeom bulgogi',
    description: 'De fines tranches marinées au soja, à la poire, à l’ail et au sésame sont saisies rapidement avec oignon et cébettes.',
    culturalNote: 'Le mot bulgogi signifie « viande au feu »; les styles de Séoul, Eonyang et Gwangyang diffèrent notamment par la coupe et le mode de grillade.',
    category: 'Grillades marinées',
    region: 'Séoul, Ulsan et Jeolla du Sud',
    style: 'Cuisine de grillade coréenne',
    variants: bulgogiVariants,
    baseIngredients: ingredients(
      ['poire nashi', 260, 'g'], ['sauce soja', 90, 'ml'], ['oignons', 360, 'g'],
      ['cébettes', 120, 'g'], ['ail', 35, 'g'], ['huile de sésame', 30, 'ml'],
      ['graines de sésame', 25, 'g'], ['poivre noir', 7, 'g'], ['riz rond coréen', 440, 'g'],
    ),
    technique: 'Mariner brièvement les tranches, égoutter l’excédent puis saisir en petites quantités sur plaque très chaude sans les faire bouillir.',
    prepTime: 32,
    cookTime: 18,
    baseCalories: 470,
    baseProtein: 12,
    allergens: ['Soja', 'Gluten', 'Sésame'],
    batchable: false,
    bentoSafe: true,
    tags: ['bulgogi', 'grillade', 'poire nashi', 'marinade'],
    tip: 'La poire attendrit vite : une longue marinade rendrait les tranches molles, surtout lorsqu’elles sont très fines.',
    emoji: '🥩',
    palette: ['#8B4A32', '#C58D3C'],
  }),
  family({
    key: 'jjim',
    title: 'Braisé coréen jjim de fête',
    nativeTitle: '잔치 찜요리',
    romanizedTitle: 'janchi jjim-yori',
    description: 'Une garniture généreuse cuit lentement avec radis, carotte, aromates et sauce soja ou pimentée jusqu’à devenir tendre et brillamment nappée.',
    culturalNote: 'Jjim désigne plusieurs plats cuits à couvert ou braisés; les versions de galbi accompagnent fêtes familiales et grandes célébrations.',
    category: 'Braisés et cuissons jjim',
    region: 'Toute la Corée du Sud',
    style: 'Cuisine de fête coréenne',
    variants: jjimVariants,
    baseIngredients: ingredients(
      ['radis blanc', 520, 'g'], ['carottes', 360, 'g'], ['châtaignes', 180, 'g'],
      ['jujubes séchés', 60, 'g'], ['sauce soja', 90, 'ml'], ['poire nashi', 240, 'g'],
      ['ail', 36, 'g'], ['gingembre', 28, 'g'], ['riz rond coréen', 440, 'g'],
    ),
    technique: 'Blanchir la garniture si nécessaire, braiser lentement avec les aromates puis découvrir pour réduire le jus en glaçage souple.',
    prepTime: 38,
    cookTime: 85,
    baseCalories: 510,
    baseProtein: 12,
    allergens: ['Soja', 'Gluten', 'Fruits à coque'],
    difficulty: 'Intermédiaire',
    budget: 'Généreux',
    familyScore: 4.9,
    tags: ['jjim', 'braisage', 'plat de fête', 'galbi-jjim'],
    tip: 'Taillez les légumes très gros afin qu’ils gardent leur forme pendant la longue réduction du jus.',
    storage: 'Conserver trois jours au frais dans la sauce; dégraisser à froid puis réchauffer lentement à couvert.',
    emoji: '🍖',
    palette: ['#82442E', '#BA7A39'],
  }),
  family({
    key: 'gogi-gui',
    title: 'Barbecue coréen gogi-gui',
    nativeTitle: '모둠 고기구이',
    romanizedTitle: 'modeum gogi-gui',
    description: 'Les morceaux grillent à table puis se glissent dans une feuille de laitue avec ssamjang, ail, piment et accompagnements acidulés.',
    culturalNote: 'Le barbecue coréen est autant un mode de repas qu’une cuisson; chaque bouchée de ssam se construit individuellement autour du gril partagé.',
    category: 'Barbecues de table',
    region: 'Toute la Corée du Sud',
    style: 'Cuisine de grillade à table',
    variants: barbecueVariants,
    baseIngredients: ingredients(
      ['feuilles de laitue', 420, 'g'], ['feuilles de périlla', 120, 'g'], ['ssamjang', 140, 'g'],
      ['ail', 60, 'g'], ['piments verts', 100, 'g'], ['kimchi', 360, 'g'],
      ['huile de sésame', 32, 'ml'], ['sel fin', 10, 'g'], ['riz rond coréen', 440, 'g'],
    ),
    technique: 'Griller par petites quantités sur une plaque bien chaude, retourner une seule fois puis couper en bouchées au-dessus du gril.',
    prepTime: 30,
    cookTime: 28,
    baseCalories: 450,
    baseProtein: 13,
    allergens: ['Soja', 'Sésame', 'Poisson'],
    batchable: false,
    leftoverFriendly: false,
    familyScore: 4.9,
    tags: ['gogi-gui', 'barbecue coréen', 'ssam', 'grillade'],
    tip: 'Nettoyez ou remplacez la plaque entre les marinades sucrées et les viandes nature pour éviter les dépôts brûlés.',
    emoji: '🔥',
    palette: ['#9C4430', '#47724B'],
  }),
  family({
    key: 'dakgalbi',
    title: 'Dakgalbi de Chuncheon sur plaque',
    nativeTitle: '춘천 철판 닭갈비',
    romanizedTitle: 'Chuncheon cheolpan dakgalbi',
    description: 'Poulet, chou, patate douce et gâteaux de riz sautent ensemble sur une grande plaque dans une sauce rouge au gochujang et au gochugaru.',
    culturalNote: 'Spécialité de Chuncheon apparue dans les années 1960, le dakgalbi est remué et partagé à table avant une finale fréquente de riz sauté.',
    category: 'Sautés sur plaque',
    region: 'Chuncheon, Gangwon',
    style: 'Cuisine populaire de Gangwon',
    variants: dakgalbiVariants,
    baseIngredients: ingredients(
      ['cuisses de poulet désossées', 720, 'g'], ['chou blanc', 620, 'g'], ['patates douces', 420, 'g'],
      ['gochujang', 95, 'g'], ['gochugaru', 24, 'g'], ['sauce soja', 45, 'ml'],
      ['ail', 32, 'g'], ['gingembre', 20, 'g'], ['cébettes', 100, 'g'],
    ),
    technique: 'Saisir le poulet mariné, ajouter les légumes selon leur fermeté puis remuer constamment sur la plaque jusqu’à sauce brillante.',
    prepTime: 32,
    cookTime: 28,
    baseCalories: 480,
    baseProtein: 44,
    diet: 'omnivore',
    allergens: ['Soja', 'Gluten'],
    batchable: false,
    leftoverFriendly: false,
    tags: ['dakgalbi', 'Chuncheon', 'cheolpan', 'poulet pimenté'],
    tip: 'Gardez une zone moins chaude sur la plaque pour déplacer les éléments cuits pendant que les plus fermes terminent.',
    emoji: '🍗',
    palette: ['#B43A2F', '#D58B32'],
  }),
  family({
    key: 'bossam',
    title: 'Bossam aux feuilles et kimchi frais',
    nativeTitle: '김장 보쌈',
    romanizedTitle: 'gimjang bossam',
    description: 'Une garniture pochée ou préparée simplement se déguste en feuilles avec kimchi frais, radis épicé, ail, ssamjang et petite crevette salée.',
    culturalNote: 'Le bossam est étroitement associé au gimjang : après la préparation collective du kimchi d’hiver, le porc bouilli récompense les participants.',
    category: 'Viandes pochées et wraps',
    region: 'Toute la Corée du Sud',
    style: 'Cuisine de partage et de gimjang',
    variants: bossamVariants,
    baseIngredients: ingredients(
      ['feuilles de chou napa salées', 520, 'g'], ['radis blanc', 420, 'g'], ['kimchi frais geotjeori', 480, 'g'],
      ['ssamjang', 130, 'g'], ['saeujeot', 55, 'g'], ['ail', 55, 'g'],
      ['piments verts', 90, 'g'], ['feuilles de périlla', 100, 'g'], ['riz rond coréen', 440, 'g'],
    ),
    technique: 'Cuire la garniture sans ébullition forte, la laisser reposer puis la trancher juste avant de composer les wraps avec les condiments.',
    prepTime: 34,
    cookTime: 70,
    baseCalories: 440,
    baseProtein: 13,
    diet: 'pescetarian',
    allergens: ['Poisson', 'Crustacés', 'Soja', 'Sésame'],
    tags: ['bossam', 'gimjang', 'ssam', 'geotjeori'],
    tip: 'Laissez reposer la viande couverte avant de la trancher : ses jus restent dans les fibres et les tranches demeurent nettes.',
    emoji: '🥬',
    palette: ['#B54438', '#56824C'],
  }),
  family({
    key: 'gukbap',
    title: 'Gukbap régional, soupe au riz',
    nativeTitle: '향토 국밥',
    romanizedTitle: 'hyangto gukbap',
    description: 'Un bouillon longuement construit est versé sur du riz et une garniture régionale, avec cébettes, ail, kimchi et condiments servis à part.',
    culturalNote: 'Le gukbap est un repas populaire complet dont les identités locales sont fortes, du porc laiteux de Busan aux pousses de soja de Jeonju.',
    category: 'Soupes au riz',
    region: 'Busan, Jeonju et provinces coréennes',
    style: 'Cuisine régionale populaire',
    role: 'Soupe',
    variants: gukbapVariants,
    baseIngredients: ingredients(
      ['riz rond coréen', 520, 'g'], ['eau', 2600, 'ml'], ['radis blanc', 420, 'g'],
      ['cébettes', 130, 'g'], ['ail', 35, 'g'], ['poivre noir', 8, 'g'],
      ['kimchi de chou', 420, 'g'], ['kkakdugi', 360, 'g'], ['sel', 16, 'g'],
    ),
    technique: 'Préparer un bouillon net adapté à la garniture, chauffer le riz dans le bol puis verser très chaud et assaisonner individuellement.',
    prepTime: 30,
    cookTime: 120,
    baseCalories: 400,
    baseProtein: 9,
    allergens: ['Poisson'],
    budget: 'Moyen',
    tags: ['gukbap', 'soupe au riz', 'cuisine régionale', 'Busan'],
    tip: 'Servez le sel et le dae-pa à part : le bouillon reste volontairement peu salé pour que chacun l’ajuste dans son bol.',
    storage: 'Conserver bouillon, riz et garniture séparément trois jours; porter le bouillon à franche ébullition avant le service.',
    emoji: '🥣',
    palette: ['#B68A4C', '#58714C'],
  }),
  family({
    key: 'naengmyeon',
    title: 'Nouilles froides coréennes',
    nativeTitle: '한국 냉면과 찬국수',
    romanizedTitle: 'Hanguk naengmyeon-gwa chan-guksu',
    description: 'Des nouilles élastiques sont rincées dans l’eau glacée puis servies en bouillon froid ou mélangées à une sauce pimentée avec crudités.',
    culturalNote: 'Autrefois plat d’hiver dans le Nord, le naengmyeon est devenu un classique estival et une conclusion appréciée après le barbecue.',
    category: 'Nouilles froides',
    region: 'Séoul, Busan et péninsule coréenne',
    style: 'Cuisine de nouilles régionales',
    variants: coldNoodleVariants,
    baseIngredients: ingredients(
      ['concombre', 360, 'g'], ['radis blanc', 320, 'g'], ['poire nashi', 280, 'g'],
      ['vinaigre de riz', 75, 'ml'], ['moutarde coréenne', 28, 'g'], ['gochugaru', 20, 'g'],
      ['huile de sésame', 24, 'ml'], ['graines de sésame', 22, 'g'], ['bouillon froid de dongchimi', 1200, 'ml'], ['glaçons', 800, 'g'],
    ),
    technique: 'Cuire les nouilles juste à cœur, les frotter sous eau froide jusqu’à élimination de l’amidon puis les servir immédiatement très froides.',
    prepTime: 36,
    cookTime: 18,
    baseCalories: 260,
    baseProtein: 6,
    allergens: ['Moutarde', 'Sésame'],
    season: 'Été',
    batchable: false,
    leftoverFriendly: false,
    tags: ['naengmyeon', 'nouilles froides', 'bibim', 'mul'],
    tip: 'Le rinçage énergique donne la texture nette recherchée; égouttez ensuite parfaitement pour ne pas diluer sauce ou bouillon.',
    emoji: '🧊',
    palette: ['#5A8791', '#C84D3C'],
  }),
  family({
    key: 'kalguksu',
    title: 'Kalguksu, nouilles coupées au couteau',
    nativeTitle: '손칼국수',
    romanizedTitle: 'son-kalguksu',
    description: 'Une pâte de blé roulée puis coupée au couteau cuit directement dans un bouillon savoureux avec courgette, pomme de terre et garniture.',
    culturalNote: 'Le nom signifie littéralement « nouilles au couteau »; leur amidon trouble et épaissit légèrement le bouillon, contrairement à beaucoup de soupes claires.',
    category: 'Soupes de nouilles fraîches',
    region: 'Toute la Corée du Sud',
    style: 'Cuisine populaire de nouilles',
    role: 'Soupe',
    variants: kalguksuVariants,
    baseIngredients: ingredients(
      ['farine de blé', 680, 'g'], ['eau', 320, 'ml'], ['sel', 10, 'g'],
      ['bouillon de kombu', 1800, 'ml'], ['courgette coréenne', 420, 'g'], ['pomme de terre', 360, 'g'],
      ['oignon', 240, 'g'], ['cébettes', 100, 'g'], ['sauce soja pour soupe', 40, 'ml'],
    ),
    technique: 'Pétrir et reposer la pâte, l’abaisser finement, couper des rubans irréguliers puis les cuire directement dans le bouillon frémissant.',
    prepTime: 45,
    cookTime: 28,
    baseCalories: 490,
    baseProtein: 16,
    allergens: ['Gluten', 'Soja'],
    difficulty: 'Intermédiaire',
    tags: ['kalguksu', 'nouilles au couteau', 'soupe', 'pâte fraîche'],
    tip: 'Farinez peu au moment de couper : assez pour séparer les rubans, mais pas au point de rendre le bouillon pâteux.',
    emoji: '🍜',
    palette: ['#D2B467', '#54816B'],
  }),
  family({
    key: 'japchae',
    title: 'Japchae aux vermicelles de patate douce',
    nativeTitle: '당면 잡채',
    romanizedTitle: 'dangmyeon japchae',
    description: 'Des vermicelles translucides sont mélangés à des légumes sautés séparément, sauce soja, sucre et huile de sésame pour un plat brillant.',
    culturalNote: 'Créé comme plat de légumes à la cour de Joseon, le japchae n’a adopté les dangmyeon qu’au XXe siècle et reste associé aux célébrations.',
    category: 'Vermicelles sautés',
    region: 'Toute la Corée du Sud',
    style: 'Cuisine de fête et familiale',
    variants: japchaeVariants,
    baseIngredients: ingredients(
      ['dangmyeon', 520, 'g'], ['épinards', 420, 'g'], ['carottes', 300, 'g'],
      ['oignons', 320, 'g'], ['poivrons rouges', 260, 'g'], ['sauce soja', 75, 'ml'],
      ['sucre', 32, 'g'], ['huile de sésame', 32, 'ml'], ['graines de sésame', 24, 'g'],
    ),
    technique: 'Cuire et assaisonner chaque légume séparément, enrober les dangmyeon encore chauds de sauce puis réunir sans écraser.',
    prepTime: 38,
    cookTime: 26,
    baseCalories: 480,
    baseProtein: 10,
    allergens: ['Soja', 'Gluten', 'Sésame'],
    bentoSafe: true,
    tags: ['japchae', 'dangmyeon', 'plat de fête', 'vermicelles'],
    tip: 'Coupez les dangmyeon après cuisson et mélangez-les encore tièdes : ils absorbent alors la sauce uniformément.',
    emoji: '🍝',
    palette: ['#B76B36', '#4C814F'],
  }),
  family({
    key: 'tteokbokki',
    title: 'Tteokbokki en plat du soir',
    nativeTitle: '저녁 떡볶이',
    romanizedTitle: 'jeonyeok tteokbokki',
    description: 'Des gâteaux de riz cylindriques mijotent jusqu’à devenir souples et élastiques dans une sauce pimentée, soja ou crémeuse enrichie de garnitures.',
    culturalNote: 'Du gungjung-tteokbokki de cour aux versions rouges des marchés, le plat illustre l’évolution vive de la cuisine populaire sud-coréenne.',
    category: 'Gâteaux de riz mijotés',
    region: 'Séoul et toute la Corée du Sud',
    style: 'Cuisine de marché et contemporaine',
    variants: tteokbokkiVariants,
    baseIngredients: ingredients(
      ['garaetteok', 900, 'g'], ['bouillon de kombu', 1100, 'ml'], ['chou blanc', 420, 'g'],
      ['cébettes', 130, 'g'], ['oignon', 260, 'g'], ['ail', 28, 'g'],
      ['sucre brun', 35, 'g'], ['graines de sésame', 22, 'g'], ['radis mariné danmuji', 320, 'g'],
    ),
    technique: 'Réhydrater les tteok si nécessaire, réduire la sauce à frémissement puis remuer souvent jusqu’à enrobage brillant sans les fendre.',
    prepTime: 22,
    cookTime: 28,
    baseCalories: 520,
    baseProtein: 10,
    allergens: ['Sésame'],
    batchable: false,
    leftoverFriendly: false,
    tags: ['tteokbokki', 'garaetteok', 'cuisine de rue', 'Séoul'],
    tip: 'Des tteok frais n’ont pas besoin de trempage; les versions réfrigérées retrouvent leur souplesse dans l’eau froide.',
    emoji: '🌶️',
    palette: ['#C23830', '#E19235'],
  }),
  family({
    key: 'jeon',
    title: 'Assortiment de jeon coréens',
    nativeTitle: '모둠 전',
    romanizedTitle: 'modeum jeon',
    description: 'Galettes et petites pièces farinées sont poêlées dans peu d’huile jusqu’à bords croustillants, puis servies avec une sauce soja vinaigrée.',
    culturalNote: 'Les jeon accompagnent fêtes, rites familiaux et jours de pluie; le grésillement rappelle traditionnellement le bruit de l’averse.',
    category: 'Galettes et bouchées poêlées',
    region: 'Toute la Corée du Sud',
    style: 'Cuisine familiale et festive',
    variants: jeonVariants,
    baseIngredients: ingredients(
      ['farine de blé', 420, 'g'], ['farine de riz', 120, 'g'], ['eau glacée', 620, 'ml'],
      ['cébettes', 180, 'g'], ['huile de colza', 120, 'ml'], ['sauce soja', 55, 'ml'],
      ['vinaigre de riz', 35, 'ml'], ['gochugaru', 8, 'g'], ['riz rond coréen', 400, 'g'],
    ),
    technique: 'Préparer une pâte froide peu travaillée, poêler en couche fine ou en petites pièces puis retourner une seule fois pour garder le croustillant.',
    prepTime: 32,
    cookTime: 26,
    baseCalories: 500,
    baseProtein: 14,
    allergens: ['Gluten', 'Soja'],
    batchable: false,
    bentoSafe: true,
    tags: ['jeon', 'galettes coréennes', 'poêle', 'repas de fête'],
    tip: 'Une pâte glacée et une poêle déjà chaude limitent l’absorption d’huile et donnent des contours très nets.',
    storage: 'Conserver un jour au froid et réchauffer à sec dans une poêle; éviter le micro-ondes qui ramollit les bords.',
    emoji: '🥞',
    palette: ['#C7953F', '#5F854F'],
  }),
  family({
    key: 'saengseon-gui',
    title: 'Poisson grillé saengseon-gui',
    nativeTitle: '생선구이 한상',
    romanizedTitle: 'saengseon-gui hansang',
    description: 'Un poisson légèrement salé est grillé jusqu’à peau croustillante et chair juteuse, puis servi avec riz, soupe et plusieurs banchan.',
    culturalNote: 'Le poisson grillé forme un repas coréen quotidien classique; salage préalable, saison et proximité de la côte déterminent souvent le choix.',
    category: 'Poissons grillés',
    region: 'Côtes de Corée du Sud',
    style: 'Cuisine de poisson familiale',
    variants: grilledFishVariants,
    baseIngredients: ingredients(
      ['sel marin', 16, 'g'], ['huile de colza', 38, 'ml'], ['radis blanc', 420, 'g'],
      ['citron coréen yuja', 1, 'pièce'], ['sauce soja', 40, 'ml'], ['cébettes', 80, 'g'],
      ['riz rond coréen', 440, 'g'], ['soupe de doenjang', 900, 'ml'], ['kimchi', 360, 'g'],
    ),
    technique: 'Saler brièvement puis éponger le poisson, griller d’abord côté peau et terminer à chaleur plus douce sans dessécher la chair.',
    prepTime: 20,
    cookTime: 22,
    baseCalories: 430,
    baseProtein: 14,
    diet: 'pescetarian',
    allergens: ['Soja', 'Gluten', 'Poisson'],
    batchable: false,
    leftoverFriendly: false,
    tags: ['saengseon-gui', 'poisson grillé', 'banchan', 'cuisine côtière'],
    tip: 'Incisez seulement les poissons épais et séchez parfaitement la peau pour favoriser une coloration régulière.',
    storage: 'Consommer aussitôt; conserver les restes un jour au frais et les réchauffer brièvement sous le gril.',
    emoji: '🐟',
    palette: ['#547E80', '#C99743'],
  }),
  family({
    key: 'jorim',
    title: 'Jorim braisé à la sauce soja',
    nativeTitle: '집밥 조림',
    romanizedTitle: 'jipbap jorim',
    description: 'La garniture mijote à découvert avec soja, radis, ail et parfois piment jusqu’à ce que le liquide réduit l’enrobe d’un assaisonnement profond.',
    culturalNote: 'Le jorim est une technique essentielle du 집밥, la cuisine du foyer; ses plats concentrés accompagnent volontiers plusieurs bols de riz.',
    category: 'Braisés jorim',
    region: 'Toute la Corée du Sud',
    style: 'Cuisine domestique jipbap',
    variants: jorimVariants,
    baseIngredients: ingredients(
      ['radis blanc', 620, 'g'], ['bouillon de kombu', 900, 'ml'], ['sauce soja', 85, 'ml'],
      ['ail', 32, 'g'], ['gingembre', 22, 'g'], ['gochugaru', 18, 'g'],
      ['cébettes', 100, 'g'], ['sirop de riz', 35, 'ml'], ['riz rond coréen', 440, 'g'],
    ),
    technique: 'Installer le radis au fond, ajouter la garniture et le liquide puis arroser régulièrement pendant une réduction sans couvercle.',
    prepTime: 24,
    cookTime: 42,
    baseCalories: 410,
    baseProtein: 10,
    allergens: ['Soja', 'Gluten'],
    tags: ['jorim', 'braisage', 'jipbap', 'sauce soja'],
    tip: 'Une casserole large favorise la réduction; arrosez plutôt que remuer pour garder les morceaux fragiles intacts.',
    emoji: '🍲',
    palette: ['#8E4B32', '#607844'],
  }),
  family({
    key: 'sotbap',
    title: 'Sotbap, riz coréen en marmite',
    nativeTitle: '영양 솥밥',
    romanizedTitle: 'yeongyang sotbap',
    description: 'Le riz cuit avec une garniture saisonnière dans une marmite épaisse, développe une croûte nurungji avant d’être mélangé à une sauce de cébette.',
    culturalNote: 'Le sotbap transforme le riz en plat central; après le service, de l’eau chaude versée sur le nurungji produit une infusion finale appelée sungnyung.',
    category: 'Riz en marmite',
    region: 'Toute la Corée du Sud',
    style: 'Cuisine du riz coréenne',
    variants: sotbapVariants,
    baseIngredients: ingredients(
      ['riz rond coréen', 560, 'g'], ['eau', 700, 'ml'], ['kombu', 18, 'g'],
      ['sauce soja', 55, 'ml'], ['cébettes', 110, 'g'], ['huile de sésame', 24, 'ml'],
      ['graines de sésame', 22, 'g'], ['ail', 22, 'g'], ['radis blanc', 320, 'g'],
    ),
    technique: 'Tremper le riz, cuire couvert avec la garniture puis laisser reposer avant de découvrir et de détacher délicatement le nurungji.',
    prepTime: 30,
    cookTime: 34,
    baseCalories: 500,
    baseProtein: 11,
    allergens: ['Soja', 'Gluten', 'Sésame'],
    bentoSafe: true,
    tags: ['sotbap', 'nurungji', 'riz en marmite', 'sungnyung'],
    tip: 'Écoutez le léger crépitement en fin de cuisson : il signale la formation du nurungji sans qu’il brûle.',
    storage: 'Réfrigérer le riz hors de la marmite pendant deux jours; réchauffer à la vapeur et préparer le sungnyung le jour même.',
    emoji: '🍚',
    palette: ['#C49A4B', '#59794E'],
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

const koreanCountry = 'KR' as Recipe['country']

const buildDinnerRecipe = (
  spec: DinnerFamily,
  selected: DinnerVariant,
  familyIndex: number,
  variantIndex: number,
): Recipe => {
  const recipeNumber = 401 + familyIndex * 10 + variantIndex
  const title = spec.title + ' — ' + selected.label
  const allIngredients = [...spec.baseIngredients, selected.ingredient]
  if (selected.allergens.includes('Œuf') && !allIngredients.some(({ item }) => /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?=$|[^\p{L}])|omelette/iu.test(item))) {
    allIngredients.push(ingredient('œufs', 4, 'pièces', 'pour l’enrobage'))
  }

  return {
    id: 'kr-' + String(recipeNumber).padStart(3, '0') + '-' + spec.key + '-' + selected.key,
    slug: 'kr-' + slugify(title),
    country: koreanCountry,
    region: spec.region,
    style: spec.style,
    role: spec.role,
    familyKey: 'kr-dinner-' + spec.key,
    title,
    nativeTitle: spec.nativeTitle + ' · ' + selected.nativeTitle + ' · 저녁상',
    romanizedTitle: spec.romanizedTitle + ' — ' + selected.romanizedTitle + ' — jeonyeoksang',
    description: spec.description + ' Cette version met précisément à l’honneur ' + selected.mainIngredient + ' dans un repas prévu pour quatre personnes.',
    culturalNote: spec.culturalNote,
    category: spec.category,
    mealTypes: ['dinner'],
    prepTime: spec.prepTime,
    cookTime: spec.cookTime,
    totalTime: spec.prepTime + spec.cookTime,
    difficulty: spec.difficulty,
    budget: spec.budget,
    servings: spec.servings,
    ingredients: mergeIngredients(allIngredients),
    steps: [
      'Préparer le riz, les banchan et tous les aromates avant la cuisson afin que le repas puisse être servi ensemble.',
      'Parer ' + selected.mainIngredient + ', le portionner régulièrement et l’assaisonner séparément pour respecter sa texture.',
      'Mettre en place la méthode propre à cette famille : ' + spec.technique,
      'Surveiller la chaleur et goûter progressivement pour équilibrer ganjang ou doenjang, douceur, acidité et gochugaru sans surcharger le plat.',
      'Ajouter cébettes, huile ou graines de sésame seulement à la fin lorsque leur parfum doit rester frais et distinct.',
      'Dresser aussitôt avec le riz et les banchan, en conservant le contraste entre éléments chauds, croquants, fermentés et rafraîchissants.',
    ],
    tags: unique(['Corée du Sud', 'dîner', 'cuisine coréenne', spec.region, spec.category.toLowerCase(), ...spec.tags]),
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

export const koreanDinnerRecipes: Recipe[] = dinnerFamilies.flatMap((spec, familyIndex) =>
  spec.variants.map((selected, variantIndex) =>
    buildDinnerRecipe(spec, selected, familyIndex, variantIndex),
  ),
)

const photoExclusions = ' -logo -menu -packaging -illustration -drawing -diagram -map'
const photoQueries = (...queries: string[]): readonly string[] =>
  queries.map((query) => query + photoExclusions)

export const koreanDinnerPhotoQueries: Record<string, readonly string[]> = {
  'kr-dinner-bibimbap': photoQueries('Korean bibimbap bowl namul', 'Jeonju bibimbap Korean food', 'dolsot bibimbap stone bowl'),
  'kr-dinner-kimchi-jjigae': photoQueries('Korean kimchi jjigae stew', 'kimchi stew tofu Korean dinner', 'mugeunji kimchi jjigae'),
  'kr-dinner-doenjang-jjigae': photoQueries('Korean doenjang jjigae earthenware pot', 'soybean paste stew Korean food', 'doenjang jjigae tofu vegetables'),
  'kr-dinner-sundubu-jjigae': photoQueries('Korean sundubu jjigae soft tofu stew', 'spicy tofu stew ttukbaegi', 'seafood sundubu jjigae'),
  'kr-dinner-budae-jjigae': photoQueries('Korean budae jjigae army stew', 'Uijeongbu budae jjigae hot pot', 'Korean army base stew'),
  'kr-dinner-jeongol': photoQueries('Korean jeongol hot pot', 'Korean mushroom jeongol', 'bulgogi jeongol Korean food'),
  'kr-dinner-bulgogi': photoQueries('Korean beef bulgogi grilled', 'Gwangyang bulgogi Korean barbecue', 'Eonyang bulgogi Korean dish'),
  'kr-dinner-jjim': photoQueries('Korean galbi jjim braised short ribs', 'Andong jjimdak Korean dish', 'Korean haemul jjim seafood'),
  'kr-dinner-gogi-gui': photoQueries('Korean barbecue samgyeopsal table', 'Korean gogi gui lettuce wraps', 'Korean galbi barbecue grill'),
  'kr-dinner-dakgalbi': photoQueries('Chuncheon dakgalbi Korean food', 'Korean spicy chicken iron plate', 'dakgalbi cabbage rice cakes'),
  'kr-dinner-bossam': photoQueries('Korean bossam pork lettuce wraps', 'gimjang bossam Korean food', 'bossam pork kimchi platter'),
  'kr-dinner-gukbap': photoQueries('Korean gukbap soup rice', 'Busan dwaeji gukbap', 'Jeonju kongnamul gukbap'),
  'kr-dinner-naengmyeon': photoQueries('Korean naengmyeon cold noodles', 'Pyeongyang mul naengmyeon', 'Korean bibim naengmyeon'),
  'kr-dinner-kalguksu': photoQueries('Korean kalguksu noodle soup', 'bajirak kalguksu clams', 'Korean hand cut noodle soup'),
  'kr-dinner-japchae': photoQueries('Korean japchae glass noodles', 'dangmyeon japchae Korean food', 'Korean vegetable japchae'),
  'kr-dinner-tteokbokki': photoQueries('Korean tteokbokki rice cakes', 'Seoul spicy tteokbokki dish', 'gungjung tteokbokki Korean food'),
  'kr-dinner-jeon': photoQueries('Korean jeon savory pancakes', 'haemul pajeon Korean pancake', 'Korean modeum jeon platter'),
  'kr-dinner-saengseon-gui': photoQueries('intitle:Godeungeo-gui', 'saengseon-gui Korean grilled fish', 'godeungeo gui Korean mackerel'),
  'kr-dinner-jorim': photoQueries('Korean fish jorim braised dish', 'godeungeo jorim Korean food', 'Korean dubu jorim tofu'),
  'kr-dinner-sotbap': photoQueries('Sotbap', 'Dolsotbap Korean rice', 'Korean abalone pot rice'),
}

const ids = koreanDinnerRecipes.map((recipe) => recipe.id)
const slugs = koreanDinnerRecipes.map((recipe) => recipe.slug)
const titles = koreanDinnerRecipes.map((recipe) => recipe.title)
const nativeTitles = koreanDinnerRecipes.map((recipe) => recipe.nativeTitle)
const romanizedTitles = koreanDinnerRecipes.map((recipe) => recipe.romanizedTitle)
const familyKeys = new Set(koreanDinnerRecipes.map((recipe) => recipe.familyKey))
const photoFamilyKeys = Object.keys(koreanDinnerPhotoQueries)

if (dinnerFamilies.length !== 20 || dinnerFamilies.some((spec) => spec.variants.length !== 10)) {
  throw new Error('Les dîners coréens doivent contenir exactement 20 familles authentiques de 10 variantes.')
}

if (koreanDinnerRecipes.length !== 200
  || koreanDinnerRecipes.some((recipe) => (recipe.country as string) !== 'KR' || recipe.mealTypes.join('|') !== 'dinner')) {
  throw new Error('Le catalogue sud-coréen du soir doit contenir exactement 200 dîners KR.')
}

if (!ids[0]?.startsWith('kr-401-') || !ids[199]?.startsWith('kr-600-')
  || ids.some((id, index) => Number(id.split('-')[1]) !== 401 + index)) {
  throw new Error('La plage stable des identifiants doit aller sans rupture de kr-401 à kr-600.')
}

for (const values of [ids, slugs, titles, nativeTitles, romanizedTitles]) {
  if (new Set(values).size !== koreanDinnerRecipes.length) {
    throw new Error('Les identifiants, slugs et trois formes de titres des dîners coréens doivent être uniques.')
  }
}

if (slugs.some((slug) => !slug.startsWith('kr-'))
  || [...familyKeys].some((key) => !key.startsWith('kr-dinner-'))) {
  throw new Error('Tous les slugs et familyKey doivent utiliser les préfixes coréens réservés au dîner.')
}

if (koreanDinnerRecipes.some((recipe) =>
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
  throw new Error('Chaque dîner coréen doit respecter toutes les exigences éditoriales et culinaires.')
}

if (familyKeys.size !== 20
  || photoFamilyKeys.length !== 20
  || photoFamilyKeys.some((key) => !familyKeys.has(key))
  || [...familyKeys].some((key) => !koreanDinnerPhotoQueries[key]?.length)
  || Object.values(koreanDinnerPhotoQueries).flat().some((query) =>
    !query.includes('-logo') || !query.includes('-illustration') || !query.includes('-packaging')
  )) {
  throw new Error('Chaque famille du dîner doit posséder des requêtes Wikimedia anglaises précises avec filtres négatifs.')
}
