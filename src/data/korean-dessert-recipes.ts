import type { Ingredient, Recipe } from '../types'

type Diet = 'vegan' | 'vegetarian'
type IngredientInput = readonly [item: string, quantity: number, unit?: string, note?: string]
type VariantInput = readonly [key: string, title: string, nativeTitle: string, romanizedTitle: string, item: string, quantity?: number, unit?: string]

interface Variant {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  ingredient: Ingredient
  diet: Diet
  allergens: string[]
}

interface Family {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  description: string
  culturalNote: string
  category: string
  region: string
  style: string
  baseIngredients: Ingredient[]
  variants: readonly Variant[]
  preparation: string
  cooking: string
  finish: string
  prepTime: number
  cookTime: number
  difficulty: Recipe['difficulty']
  budget: Recipe['budget']
  season: Recipe['season']
  diet: Diet
  allergens: string[]
  calories: number
  protein: number
  tip: string
  storage: string
  palette: [string, string]
}

interface FamilyInput {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  category: string
  region: string
  style: string
  context: string
  baseIngredients: Ingredient[]
  variants: readonly Variant[]
  technique: string
  prepTime?: number
  cookTime?: number
  difficulty?: Recipe['difficulty']
  budget?: Recipe['budget']
  season?: Recipe['season']
  calories?: number
  protein?: number
  storage?: string
  palette?: [string, string]
}

const ing = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item, quantity, ...(unit ? { unit } : {}), ...(note ? { note } : {}),
})
const ingredients = (...values: IngredientInput[]): Ingredient[] => values.map(([item, quantity, unit, note]) => ing(item, quantity, unit, note))
const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]
const eggPattern = /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?=$|[^\p{L}])|castella/iu
const dairyPattern = /fromage|(?:^|[^\p{L}])lait(?=$|[^\p{L}])|beurre|crème/iu
const nutPattern = /noix|châtaigne|(?:^|[^\p{L}])pignons?(?=$|[^\p{L}])|amande|fruits? à coque/iu

const inferDiet = (text: string): Diet => eggPattern.test(text) || dairyPattern.test(text) || /miel/i.test(text) ? 'vegetarian' : 'vegan'
const inferAllergens = (text: string): string[] => {
  const result: string[] = []
  if (/blé|farine de blé|orge|castella|gluten/i.test(text)) result.push('Gluten')
  if (/soja|konggaru|tofu/i.test(text)) result.push('Soja')
  if (eggPattern.test(text)) result.push('Œuf')
  if (dairyPattern.test(text)) result.push('Lait')
  if (/sésame|heukimja|huile de sésame/i.test(text)) result.push('Sésame')
  if (/arachide|cacahuète/i.test(text)) result.push('Arachides')
  if (nutPattern.test(text)) result.push('Fruits à coque')
  return result
}

const makeVariants = (values: readonly VariantInput[]): Variant[] => values.map(([
  key, title, nativeTitle, romanizedTitle, item, quantity = 280, unit = 'g',
]) => ({ key, title, nativeTitle, romanizedTitle, ingredient: ing(item, quantity, unit), diet: inferDiet(item), allergens: inferAllergens(item) }))

const family = (value: FamilyInput): Family => {
  const ingredientText = value.baseIngredients.map(({ item }) => item).join(' ')
  return {
    key: value.key,
    title: value.title,
    nativeTitle: value.nativeTitle,
    romanizedTitle: value.romanizedTitle,
    description: `${value.title} suit une technique sud-coréenne précise afin d’équilibrer douceur modérée, parfum naturel et texture clairement identifiable.`,
    culturalNote: `${value.context} La présentation et les parfums évoluent selon les fêtes, les saisons et les usages propres aux différentes provinces coréennes.`,
    category: value.category,
    region: value.region,
    style: value.style,
    baseIngredients: value.baseIngredients,
    variants: value.variants,
    preparation: 'Peser et préparer tous les ingrédients, puis organiser séparément la base, le sirop et les garnitures avant la cuisson.',
    cooking: value.technique,
    finish: 'Laisser atteindre la texture attendue, ajouter la finition avec précision puis dresser en petites portions harmonieuses.',
    prepTime: value.prepTime ?? 26,
    cookTime: value.cookTime ?? 22,
    difficulty: value.difficulty ?? 'Facile',
    budget: value.budget ?? 'Petit',
    season: value.season ?? 'Toute l’année',
    diet: inferDiet(ingredientText),
    allergens: inferAllergens(ingredientText),
    calories: value.calories ?? 230,
    protein: value.protein ?? 4,
    tip: 'Dosez la chaleur et l’humidité avec régularité, car ces douceurs révèlent immédiatement une cuisson trop forte ou un sirop trop concentré.',
    storage: value.storage ?? 'Conserver les composants séparés au réfrigérateur pendant deux jours et terminer le dressage juste avant de servir.',
    palette: value.palette ?? ['#D36A55', '#E0B54A'],
  }
}

const families: Family[] = [
  family({
    key: 'bingsu', title: 'Bingsu à la glace fine', nativeTitle: '빙수', romanizedTitle: 'bingsu', category: 'Glaces pilées garnies', region: 'Toute la Corée du Sud', style: 'Dessert estival de café',
    context: 'Le bingsu dérive des glaces râpées anciennes et s’est imposé comme dessert estival à partager, du classique aux haricots rouges aux compositions de cafés.',
    baseIngredients: ingredients(['glace très finement pilée', 1.2, 'kg'], ['lait entier', 500, 'ml'], ['lait concentré sucré', 180, 'ml'], ['sucre', 70, 'g'], ['tteok miniatures', 180, 'g'], ['amandes effilées', 80, 'g']),
    technique: 'Râper la glace juste avant le service, la monter en dôme sans la tasser puis répartir la garniture et les sauces en couches légères.',
    variants: makeVariants([
      ['pat', 'classique aux haricots rouges', '팥빙수', 'patbingsu', 'haricots rouges sucrés', 420],
      ['injeolmi', 'à l’injeolmi', '인절미빙수', 'injeolmi-bingsu', 'injeolmi et poudre de soja', 360],
      ['mang-go', 'à la mangue', '망고빙수', 'manggo-bingsu', 'mangue mûre', 650],
      ['ttalgi', 'aux fraises', '딸기빙수', 'ttalgi-bingsu', 'fraises fraîches', 650],
      ['nokcha', 'au thé vert', '녹차빙수', 'nokcha-bingsu', 'poudre de thé vert', 35],
      ['keopi', 'au café', '커피빙수', 'keopi-bingsu', 'café coréen concentré', 180, 'ml'],
      ['uyu', 'au lait pur', '우유빙수', 'uyu-bingsu', 'lait entier supplémentaire', 350, 'ml'],
      ['heukimja', 'au sésame noir', '흑임자빙수', 'heukimja-bingsu', 'crème de sésame noir', 220],
      ['omija', 'aux cinq saveurs omija', '오미자빙수', 'omija-bingsu', 'sirop d’omija', 220, 'ml'],
      ['meron', 'dans un melon', '메론빙수', 'meron-bingsu', 'melon coréen et melon vert', 750],
    ]), prepTime: 28, cookTime: 8, season: 'Été', calories: 320, protein: 7,
  }),
  family({
    key: 'songpyeon', title: 'Songpyeon aux aiguilles de pin', nativeTitle: '송편', romanizedTitle: 'songpyeon', category: 'Tteok farcis de Chuseok', region: 'Toute la Corée du Sud', style: 'Cuisine rituelle de Chuseok',
    context: 'Façonnés en demi-lune pour Chuseok, les songpyeon cuisent sur des aiguilles de pin qui leur donnent parfum, brillance et valeur symbolique.',
    baseIngredients: ingredients(['farine de riz à grain court', 600, 'g'], ['eau bouillante', 310, 'ml'], ['aiguilles de pin fraîches', 180, 'g'], ['huile de sésame', 25, 'ml'], ['sucre', 90, 'g'], ['sel fin', 6, 'g']),
    technique: 'Pétrir chaque pâte colorée à chaud, enfermer une petite farce, former une demi-lune puis cuire sur un lit d’aiguilles de pin.',
    variants: makeVariants([
      ['kkae', 'au sésame et au miel', '깨송편', 'kkae-songpyeon', 'sésame grillé et miel', 260],
      ['nokdu', 'au haricot mungo', '녹두송편', 'nokdu-songpyeon', 'haricots mungo décortiqués', 300],
      ['bam', 'à la châtaigne', '밤송편', 'bam-songpyeon', 'châtaignes cuites', 300],
      ['pat', 'au haricot rouge', '팥송편', 'pat-songpyeon', 'pâte de haricots rouges', 320],
      ['kong', 'au soja concassé', '콩송편', 'kong-songpyeon', 'graines de soja cuites', 300],
      ['ssuk', 'vert à l’armoise', '쑥송편', 'ssuk-songpyeon', 'poudre d’armoise', 50],
      ['danhobak', 'orange à la courge', '단호박송편', 'danhobak-songpyeon', 'purée de courge kabocha', 300],
      ['omija', 'rose à l’omija', '오미자송편', 'omija-songpyeon', 'infusion concentrée d’omija', 140, 'ml'],
      ['mosi', 'Mosi de Yeonggwang', '영광 모시송편', 'Yeonggwang mosi-songpyeon', 'feuilles de ramie blanchies', 120],
      ['gamja', 'de pomme de terre du Gangwon', '감자송편', 'gamja-songpyeon', 'fécule de pomme de terre', 260],
    ]), prepTime: 45, cookTime: 25, difficulty: 'Intermédiaire', season: 'Automne', calories: 220,
  }),
  family({
    key: 'yakgwa', title: 'Yakgwa au miel', nativeTitle: '약과', romanizedTitle: 'yakgwa', category: 'Biscuits frits au miel', region: 'Toute la Corée du Sud', style: 'Hangwa de cérémonie',
    context: 'Le yakgwa, littéralement confiserie médicinale, associait autrefois farine, huile de sésame et miel précieux dans les rites, banquets et tables royales.',
    baseIngredients: ingredients(['farine de blé', 500, 'g'], ['huile de sésame', 90, 'ml'], ['miel', 230, 'g'], ['alcool de riz cheongju', 90, 'ml'], ['jus de gingembre', 35, 'ml'], ['huile neutre', 900, 'ml']),
    technique: 'Sabler la farine avec l’huile, mouiller sans pétrir, mouler les pièces puis les frire lentement avant une longue immersion dans le sirop.',
    variants: makeVariants([
      ['gaeseong', 'Moyakgwa de Gaeseong', '개성 모약과', 'Gaeseong moyakgwa', 'sirop de gingembre au miel', 260, 'ml'],
      ['gungjung', 'royal moulé', '궁중 약과', 'gungjung-yakgwa', 'miel d’acacia', 230],
      ['mini', 'miniature contemporain', '미니 약과', 'mini-yakgwa', 'graines de sésame décoratives', 70],
      ['saenggang', 'au gingembre', '생강 약과', 'saenggang-yakgwa', 'gingembre frais', 80],
      ['gyepi', 'à la cannelle', '계피 약과', 'gyepi-yakgwa', 'cannelle moulue', 18],
      ['yuja', 'au yuja', '유자 약과', 'yuja-yakgwa', 'écorce de yuja confite', 150],
      ['daechu', 'au jujube', '대추 약과', 'daechu-yakgwa', 'pâte de jujubes', 220],
      ['heukimja', 'au sésame noir', '흑임자 약과', 'heukimja-yakgwa', 'sésame noir moulu', 100],
      ['bam', 'à la châtaigne', '밤 약과', 'bam-yakgwa', 'purée de châtaignes', 240],
      ['ssuk', 'à l’armoise', '쑥 약과', 'ssuk-yakgwa', 'poudre d’armoise', 45],
    ]), prepTime: 38, cookTime: 28, difficulty: 'Intermédiaire', calories: 280,
  }),
  family({
    key: 'dasik', title: 'Dasik pressé', nativeTitle: '다식', romanizedTitle: 'dasik', category: 'Confiseries pressées pour le thé', region: 'Toute la Corée du Sud', style: 'Dado et cuisine de cour',
    context: 'Les dasik sont de petites bouchées de poudres naturelles liées au miel, comprimées dans un moule gravé et servies avec le thé lors des réceptions.',
    baseIngredients: ingredients(['farine de riz grillée', 260, 'g'], ['miel', 170, 'g'], ['sirop de riz', 80, 'ml'], ['huile de sésame', 12, 'ml'], ['eau', 45, 'ml'], ['sel fin', 2, 'g']),
    technique: 'Tamiser très finement la poudre choisie, incorporer juste assez de liant puis presser fermement dans un moule dasikpan légèrement huilé.',
    variants: makeVariants([
      ['nokcha', 'au thé vert', '녹차다식', 'nokcha-dasik', 'poudre de thé vert', 70],
      ['heukimja', 'au sésame noir', '흑임자다식', 'heukimja-dasik', 'sésame noir moulu', 150],
      ['songhwa', 'au pollen de pin', '송화다식', 'songhwa-dasik', 'pollen de pin', 100],
      ['bam', 'à la châtaigne', '밤다식', 'bam-dasik', 'farine de châtaignes', 180],
      ['kong', 'au soja', '콩다식', 'kong-dasik', 'farine de soja grillée', 180],
      ['nokdu', 'au haricot mungo', '녹두다식', 'nokdu-dasik', 'fécule de haricot mungo', 180],
      ['ssal', 'blanc au riz', '쌀다식', 'ssal-dasik', 'farine de riz supplémentaire', 180],
      ['omija', 'rose à l’omija', '오미자다식', 'omija-dasik', 'poudre d’omija', 65],
      ['danggwi', 'à l’angélique coréenne', '당귀다식', 'danggwi-dasik', 'poudre d’angélique coréenne', 45],
      ['gyepi', 'à la cannelle', '계피다식', 'gyepi-dasik', 'cannelle moulue', 35],
    ]), prepTime: 30, cookTime: 5, difficulty: 'Intermédiaire', calories: 155, protein: 3,
  }),
  family({
    key: 'gangjeong', title: 'Gangjeong au sirop de malt', nativeTitle: '강정', romanizedTitle: 'gangjeong', category: 'Graines et céréales caramélisées', region: 'Toute la Corée du Sud', style: 'Hangwa croustillant',
    context: 'Le gangjeong lie grains soufflés, graines ou fruits à coque avec un sirop de malt; il appartient aux présents et assortiments de fêtes traditionnels.',
    baseIngredients: ingredients(['riz soufflé', 420, 'g'], ['sirop de malt jocheong', 260, 'g'], ['sucre', 90, 'g'], ['huile neutre', 18, 'ml'], ['eau', 55, 'ml'], ['sel fin', 3, 'g']),
    technique: 'Cuire le sirop jusqu’au fil souple, enrober rapidement les éléments grillés puis presser dans un cadre huilé sans les écraser.',
    variants: makeVariants([
      ['kkae', 'au sésame blanc', '깨강정', 'kkae-gangjeong', 'graines de sésame blanc', 300],
      ['heukimja', 'au sésame noir', '흑임자강정', 'heukimja-gangjeong', 'graines de sésame noir', 300],
      ['ttangkong', 'aux cacahuètes', '땅콩강정', 'ttangkong-gangjeong', 'cacahuètes grillées', 340],
      ['hodu', 'aux noix', '호두강정', 'hodu-gangjeong', 'cerneaux de noix', 340],
      ['jat', 'aux pignons', '잣강정', 'jat-gangjeong', 'pignons de pin', 300],
      ['deulkkae', 'aux graines de périlla', '들깨강정', 'deulkkae-gangjeong', 'graines de périlla', 300],
      ['hyeonmi', 'au riz complet soufflé', '현미강정', 'hyeonmi-gangjeong', 'riz complet soufflé', 420],
      ['bori', 'à l’orge soufflée', '보리강정', 'bori-gangjeong', 'orge soufflée', 420],
      ['kong', 'au soja grillé', '콩강정', 'kong-gangjeong', 'graines de soja grillées', 340],
      ['yuja', 'au yuja', '유자강정', 'yuja-gangjeong', 'écorce de yuja confite', 150],
    ]), prepTime: 22, cookTime: 15, calories: 210,
  }),
  family({
    key: 'injeolmi', title: 'Injeolmi moelleux', nativeTitle: '인절미', romanizedTitle: 'injeolmi', category: 'Tteok pilé et poudré', region: 'Toute la Corée du Sud', style: 'Pâtisserie de riz traditionnelle',
    context: 'L’injeolmi est un tteok de riz gluant pilé, coupé puis généreusement poudré de soja grillé; il accompagne fêtes, cadeaux et collations familiales.',
    baseIngredients: ingredients(['riz gluant', 650, 'g'], ['eau', 420, 'ml'], ['sucre', 75, 'g'], ['sel fin', 6, 'g'], ['huile de sésame', 20, 'ml'], ['farine de soja grillée', 240, 'g']),
    technique: 'Cuire le riz à la vapeur, le piler encore chaud jusqu’à élasticité puis huiler, couper et enrober immédiatement chaque morceau.',
    variants: makeVariants([
      ['konggaru', 'classique au soja grillé', '콩가루 인절미', 'konggaru-injeolmi', 'farine de soja supplémentaire', 180],
      ['heukimja', 'au sésame noir', '흑임자 인절미', 'heukimja-injeolmi', 'poudre de sésame noir', 180],
      ['ssuk', 'à l’armoise', '쑥 인절미', 'ssuk-injeolmi', 'armoise blanchie', 160],
      ['danhobak', 'à la courge kabocha', '단호박 인절미', 'danhobak-injeolmi', 'purée de courge kabocha', 300],
      ['goguma', 'à la patate douce', '고구마 인절미', 'goguma-injeolmi', 'purée de patate douce', 300],
      ['pat', 'au haricot rouge', '팥 인절미', 'pat-injeolmi', 'poudre de haricots rouges', 220],
      ['bam', 'à la châtaigne', '밤 인절미', 'bam-injeolmi', 'purée de châtaignes', 260],
      ['daechu', 'au jujube', '대추 인절미', 'daechu-injeolmi', 'jujubes hachés', 180],
      ['nokcha', 'au thé vert', '녹차 인절미', 'nokcha-injeolmi', 'poudre de thé vert', 40],
      ['kastella', 'à la poudre de castella', '카스텔라 인절미', 'kaseutella-injeolmi', 'gâteau castella émietté aux œufs', 300],
    ]), prepTime: 35, cookTime: 35, difficulty: 'Intermédiaire', calories: 235,
  }),
  family({
    key: 'hwachae', title: 'Hwachae aux fruits', nativeTitle: '화채', romanizedTitle: 'hwachae', category: 'Punchs de fruits', region: 'Toute la Corée du Sud', style: 'Dessert rafraîchissant saisonnier',
    context: 'Le mot hwachae désigne de nombreux punchs frais aux fruits, fleurs ou baies, servis avec un sirop clair et parfois des pétales de tteok.',
    baseIngredients: ingredients(['eau minérale froide', 1, 'l'], ['sucre', 150, 'g'], ['miel', 80, 'g'], ['glaçons', 600, 'g'], ['pignons de pin', 60, 'g'], ['jus de citron', 45, 'ml']),
    technique: 'Préparer un sirop léger totalement froid, tailler les fruits au dernier moment puis les réunir sans les écraser juste avant le service.',
    variants: makeVariants([
      ['subak', 'à la pastèque', '수박화채', 'subak-hwachae', 'pastèque en billes', 900],
      ['omija', 'aux baies omija', '오미자화채', 'omija-hwachae', 'infusion de baies omija', 700, 'ml'],
      ['bae', 'à la poire coréenne', '배화채', 'bae-hwachae', 'poire coréenne', 700],
      ['milgam', 'aux agrumes de Jeju', '밀감화채', 'milgam-hwachae', 'mandarines de Jeju', 700],
      ['yuja', 'au yuja', '유자화채', 'yuja-hwachae', 'yuja frais et marmelade', 380],
      ['bokbunja', 'aux framboises noires', '복분자화채', 'bokbunja-hwachae', 'framboises noires coréennes', 520],
      ['maesil', 'à la prune verte', '매실화채', 'maesil-hwachae', 'sirop de prune maesil', 280, 'ml'],
      ['aengdu', 'aux cerises aengdu', '앵두화채', 'aengdu-hwachae', 'cerises coréennes', 520],
      ['ttalgi', 'aux fraises', '딸기화채', 'ttalgi-hwachae', 'fraises fraîches', 650],
      ['jindallae', 'aux azalées comestibles', '진달래화채', 'jindallae-hwachae', 'pétales d’azalée comestibles', 35],
    ]), prepTime: 24, cookTime: 8, season: 'Été', calories: 145, protein: 2,
  }),
  family({
    key: 'sikhye', title: 'Sikhye au malt', nativeTitle: '식혜', romanizedTitle: 'sikhye', category: 'Boissons de riz malté', region: 'Toute la Corée du Sud', style: 'Boisson-dessert fermentée',
    context: 'Le sikhye est une boisson douce où le malt d’orge transforme l’amidon du riz; quelques grains flottants signalent traditionnellement une fermentation réussie.',
    baseIngredients: ingredients(['orge maltée yeotgireum', 320, 'g'], ['riz rond cuit', 520, 'g'], ['eau', 3, 'l'], ['sucre', 260, 'g'], ['gingembre frais', 30, 'g'], ['pignons de pin', 45, 'g']),
    technique: 'Extraire l’eau de malt, la maintenir tiède avec le riz jusqu’à ce que des grains flottent puis bouillir avec le sucre et refroidir.',
    variants: makeVariants([
      ['jeontong', 'traditionnel aux grains flottants', '전통 식혜', 'jeontong-sikhye', 'riz cuit supplémentaire', 260],
      ['andong', 'Andong relevé au radis', '안동식혜', 'Andong-sikhye', 'radis coréen et gochugaru', 360],
      ['danhobak', 'à la courge kabocha', '단호박식혜', 'danhobak-sikhye', 'purée de courge kabocha', 420],
      ['chapssal', 'au riz gluant', '찹쌀식혜', 'chapssal-sikhye', 'riz gluant cuit', 360],
      ['heukmi', 'au riz noir', '흑미식혜', 'heukmi-sikhye', 'riz noir cuit', 320],
      ['bori', 'à l’orge', '보리식혜', 'bori-sikhye', 'orge perlé cuit', 320],
      ['daechu', 'au jujube', '대추식혜', 'daechu-sikhye', 'jujubes rouges', 220],
      ['saenggang', 'au gingembre', '생강식혜', 'saenggang-sikhye', 'gingembre supplémentaire', 70],
      ['yuja', 'au yuja', '유자식혜', 'yuja-sikhye', 'écorce de yuja', 140],
      ['jat', 'aux pignons', '잣식혜', 'jat-sikhye', 'pignons de pin supplémentaires', 120],
    ]), prepTime: 25, cookTime: 90, difficulty: 'Intermédiaire', season: 'Toute l’année', calories: 165, protein: 2,
  }),
  family({
    key: 'sujeonggwa', title: 'Sujeonggwa épicé', nativeTitle: '수정과', romanizedTitle: 'sujeonggwa', category: 'Punchs aux épices', region: 'Toute la Corée du Sud', style: 'Boisson-dessert de fête',
    context: 'Le sujeonggwa infuse séparément gingembre et cannelle avant de les réunir avec du sucre; kaki séché et pignons complètent cette boisson de fin de repas.',
    baseIngredients: ingredients(['bâtons de cannelle', 80, 'g'], ['gingembre frais', 180, 'g'], ['eau', 3, 'l'], ['sucre brun', 260, 'g'], ['kakis séchés gotgam', 8, 'pièces'], ['pignons de pin', 45, 'g']),
    technique: 'Infuser cannelle et gingembre dans deux casseroles, filtrer, réunir avec le sucre puis refroidir avant d’ajouter les fruits.',
    variants: makeVariants([
      ['jeontong', 'traditionnel au kaki séché', '전통 수정과', 'jeontong-sujeonggwa', 'kakis séchés supplémentaires', 6, 'pièces'],
      ['gotgam-mari', 'aux rouleaux de kaki et noix', '곶감말이 수정과', 'gotgam-mari sujeonggwa', 'kakis séchés roulés aux noix', 8, 'pièces'],
      ['bae', 'à la poire coréenne', '배수정과', 'bae-sujeonggwa', 'poire coréenne', 520],
      ['omija', 'aux baies omija', '오미자수정과', 'omija-sujeonggwa', 'infusion d’omija', 420, 'ml'],
      ['yuja', 'au yuja', '유자수정과', 'yuja-sujeonggwa', 'écorce de yuja confite', 160],
      ['daechu', 'aux jujubes', '대추수정과', 'daechu-sujeonggwa', 'jujubes rouges', 220],
      ['saenggang', 'intense au gingembre', '생강수정과', 'saenggang-sujeonggwa', 'gingembre supplémentaire', 100],
      ['gyepi', 'intense à la cannelle', '계피수정과', 'gyepi-sujeonggwa', 'cannelle supplémentaire', 45],
      ['heukseoltang', 'au sucre noir', '흑설탕수정과', 'heukseoltang-sujeonggwa', 'sucre noir coréen', 220],
      ['seongnyu', 'à la grenade', '석류수정과', 'seongnyu-sujeonggwa', 'graines et jus de grenade', 420],
    ]), prepTime: 20, cookTime: 55, season: 'Hiver', calories: 135, protein: 1,
  }),
  family({
    key: 'yeot', title: 'Yeot étiré au malt', nativeTitle: '엿', romanizedTitle: 'yeot', category: 'Confiseries de malt', region: 'Toute la Corée du Sud', style: 'Confiserie traditionnelle',
    context: 'Le yeot est obtenu par saccharification de céréales au malt puis longue réduction; collant ou cassant, il accompagne cadeaux, marchés et souhaits de réussite.',
    baseIngredients: ingredients(['riz rond', 700, 'g'], ['orge maltée yeotgireum', 300, 'g'], ['eau', 3, 'l'], ['sucre', 120, 'g'], ['huile neutre', 16, 'ml'], ['sel fin', 3, 'g']),
    technique: 'Transformer l’amidon avec l’eau de malt, filtrer puis réduire longuement le liquide avant de le refroidir ou de l’étirer encore chaud.',
    variants: makeVariants([
      ['ssal', 'blanc au riz', '쌀엿', 'ssal-yeot', 'riz supplémentaire', 320],
      ['hobak', 'à la courge d’Ulleungdo', '호박엿', 'hobak-yeot', 'purée de courge', 420],
      ['goguma', 'à la patate douce', '고구마엿', 'goguma-yeot', 'patates douces cuites', 420],
      ['oksusu', 'au maïs', '옥수수엿', 'oksusu-yeot', 'maïs concassé', 380],
      ['sususu', 'au sorgho', '수수엿', 'susu-yeot', 'sorgho cuit', 360],
      ['kkae', 'au sésame', '깨엿', 'kkae-yeot', 'graines de sésame', 180],
      ['ttangkong', 'aux cacahuètes', '땅콩엿', 'ttangkong-yeot', 'cacahuètes grillées', 240],
      ['saenggang', 'au gingembre', '생강엿', 'saenggang-yeot', 'jus de gingembre', 90, 'ml'],
      ['gyul', 'à la mandarine de Jeju', '제주 귤엿', 'Jeju gyul-yeot', 'écorce de mandarine de Jeju', 160],
      ['gang', 'cassant traditionnel', '갱엿', 'gaeng-yeot', 'sirop de riz très réduit', 300],
    ]), prepTime: 35, cookTime: 120, difficulty: 'Intermédiaire', calories: 205, protein: 2,
  }),
]

const dietaryLabels = (base: Diet, variant: Diet): string[] => base === 'vegetarian' || variant === 'vegetarian'
  ? ['Végétarien', 'Pescétarien']
  : ['Végétalien', 'Végétarien', 'Pescétarien']

const slugify = (value: string): string => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

const buildRecipe = (family: Family, variant: Variant, familyIndex: number, variantIndex: number): Recipe => {
  const number = 701 + familyIndex * 10 + variantIndex
  const prepTime = family.prepTime + (variantIndex % 3) * 2
  const familyKey = `kr-dessert-${family.key}`
  const title = `${family.title} — ${variant.title}`
  return {
    id: `kr-${number}-dessert-${family.key}-${variant.key}`,
    slug: `kr-${slugify(title)}`,
    country: 'KR', region: family.region, style: family.style, role: 'Dessert', familyKey,
    title, nativeTitle: `${family.nativeTitle} · ${variant.nativeTitle} · 한국 후식`, romanizedTitle: `${family.romanizedTitle} — ${variant.romanizedTitle} — Hanguk husik`,
    description: `${family.description} La version ${variant.title} met précisément en valeur ${variant.ingredient.item} tout en respectant la texture traditionnelle.`,
    culturalNote: family.culturalNote, category: family.category, mealTypes: ['dessert'],
    prepTime, cookTime: family.cookTime, totalTime: prepTime + family.cookTime, difficulty: family.difficulty, budget: family.budget, servings: 6,
    ingredients: [...family.baseIngredients, { ...variant.ingredient }].map((ingredient) => ({ ...ingredient })),
    steps: [
      `Peser tous les ingrédients et préparer ${variant.ingredient.item} avec soin avant de commencer la recette.`,
      family.preparation,
      `Traiter ${variant.ingredient.item} selon sa nature puis le réserver pour conserver sa couleur et sa texture.`,
      family.cooking,
      family.finish,
    ],
    tags: unique(['Corée du Sud', 'dessert', 'husik', family.category.toLowerCase(), family.region, family.style.toLowerCase(), variant.ingredient.item.toLowerCase()]),
    dietary: dietaryLabels(family.diet, variant.diet), allergens: unique([...family.allergens, ...variant.allergens]), season: family.season,
    mainIngredient: variant.ingredient.item, calories: family.calories + (variantIndex % 5) * 14, protein: family.protein + (variantIndex % 3),
    familyScore: Math.round((4.8 - (variantIndex % 4) * 0.1) * 10) / 10, batchable: true, bentoSafe: false, leftoverFriendly: true,
    tip: family.tip, storage: family.storage, emoji: '🍧', palette: [...family.palette],
  }
}

export const koreanDessertRecipes: Recipe[] = families.flatMap((entry, familyIndex) =>
  entry.variants.map((variant, variantIndex) => buildRecipe(entry, variant, familyIndex, variantIndex)),
)

export const koreanDessertPhotoQueries: Record<string, readonly string[]> = {
  'kr-dessert-bingsu': ['Korean patbingsu shaved ice dessert', 'Korean bingsu cafe dessert', 'bingsu food -package -logo'],
  'kr-dessert-songpyeon': ['Korean songpyeon Chuseok rice cakes', 'traditional half moon songpyeon', 'songpyeon food -craft -logo'],
  'kr-dessert-yakgwa': ['Korean yakgwa honey cookies', 'traditional Korean yakgwa hangwa', 'yakgwa pastry -package -logo'],
  'kr-dessert-dasik': ['Korean dasik tea cookies', 'traditional Korean pressed dasik', 'dasik confection -moldonly -logo'],
  'kr-dessert-gangjeong': ['Korean gangjeong rice confection', 'traditional Korean seed gangjeong', 'gangjeong sweet -chicken -logo'],
  'kr-dessert-injeolmi': ['Korean injeolmi rice cake', 'injeolmi soybean powder tteok', 'injeolmi dessert -toast -package'],
  'kr-dessert-hwachae': ['Korean hwachae fruit punch', 'subak hwachae watermelon dessert', 'hwachae drink -product -logo'],
  'kr-dessert-sikhye': ['Korean sikhye sweet rice drink', 'traditional Korean rice punch sikhye', 'sikhye drink -can -package'],
  'kr-dessert-sujeonggwa': ['Korean sujeonggwa cinnamon punch', 'traditional persimmon ginger punch Korea', 'sujeonggwa drink -bottle -logo'],
  'kr-dessert-yeot': ['traditional Korean yeot candy', 'Korean malt taffy yeot', 'yeot confection -package -logo'],
}

const ids = koreanDessertRecipes.map((recipe) => recipe.id)
const uniqueFields = [ids, koreanDessertRecipes.map((recipe) => recipe.slug), koreanDessertRecipes.map((recipe) => recipe.title), koreanDessertRecipes.map((recipe) => recipe.nativeTitle), koreanDessertRecipes.map((recipe) => recipe.romanizedTitle)]

if (families.length !== 10 || families.some((entry) => entry.variants.length !== 10) || koreanDessertRecipes.length !== 100) {
  throw new Error('Le catalogue coréen de desserts doit contenir exactement dix familles de dix variantes.')
}
if (!ids.every((id, index) => id.startsWith(`kr-${701 + index}-`)) || uniqueFields.some((values) => new Set(values).size !== 100)) {
  throw new Error('Les desserts coréens doivent utiliser la plage kr-701 à kr-800 sans doublon.')
}
if (koreanDessertRecipes.some((recipe) => recipe.country !== 'KR' || recipe.role !== 'Dessert' || recipe.mealTypes.join('|') !== 'dessert'
  || !recipe.familyKey.startsWith('kr-dessert-') || recipe.description.length <= 80 || recipe.culturalNote.length <= 80
  || recipe.ingredients.length < 6 || recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0)
  || recipe.steps.length < 5 || recipe.steps.some((step) => step.length <= 25) || recipe.tags.length < 5)) {
  throw new Error('Une recette de dessert coréenne ne respecte pas les contraintes de contenu.')
}
if (Object.keys(koreanDessertPhotoQueries).length !== 10 || families.some((entry) => !koreanDessertPhotoQueries[`kr-dessert-${entry.key}`])) {
  throw new Error('Chaque famille de desserts coréens doit avoir plusieurs requêtes photo anglaises explicites.')
}
