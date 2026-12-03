import type { Ingredient, Recipe } from '../types'

type Diet = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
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
  service: string
  prepTime: number
  cookTime: number
  difficulty: Recipe['difficulty']
  budget: Recipe['budget']
  season: Recipe['season']
  diet: Diet
  allergens: string[]
  calories: number
  protein: number
  batchable: boolean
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
  batchable?: boolean
  storage?: string
  palette?: [string, string]
}

const ing = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item, quantity, ...(unit ? { unit } : {}), ...(note ? { note } : {}),
})
const ingredients = (...values: IngredientInput[]): Ingredient[] => values.map(([item, quantity, unit, note]) => ing(item, quantity, unit, note))
const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]
const eggPattern = /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?=$|[^\p{L}])|omelette|custard/iu
const dairyPattern = /fromage|(?:^|[^\p{L}])lait(?=$|[^\p{L}])|beurre|crème/iu
const nutPattern = /noix|châtaigne|(?:^|[^\p{L}])pignons?(?=$|[^\p{L}])|amande|fruits? à coque/iu

const inferDiet = (text: string): Diet => {
  if (/porc|poulet|bœuf|boeuf|canard|agneau|jambon|bacon|saucisse|sang|boyau|abats|viande|bulgogi/i.test(text)) return 'omnivore'
  if (/poisson|eomuk|crevette|crabe|calamar|poulpe|mollusque|fruits de mer|anchois|thon/i.test(text)) return 'pescetarian'
  if (eggPattern.test(text) || dairyPattern.test(text) || /miel/i.test(text)) return 'vegetarian'
  return 'vegan'
}

const inferAllergens = (text: string): string[] => {
  const result: string[] = []
  if (/blé|farine|pain|ramyeon|mandu|chapssal hotteok|gluten|gochujang/i.test(text)) result.push('Gluten')
  if (/soja|dubu|tofu|ganjang|doenjang|gochujang|ssamjang/i.test(text)) result.push('Soja')
  if (eggPattern.test(text)) result.push('Œuf')
  if (/poisson|eomuk|anchois|thon/i.test(text)) result.push('Poisson')
  if (/crevette|crabe/i.test(text)) result.push('Crustacés')
  if (/calamar|poulpe|mollusque|fruits de mer/i.test(text)) result.push('Mollusques')
  if (dairyPattern.test(text)) result.push('Lait')
  if (/sésame|heukimja/i.test(text)) result.push('Sésame')
  if (/arachide|cacahuète/i.test(text)) result.push('Arachides')
  if (nutPattern.test(text)) result.push('Fruits à coque')
  if (/moutarde/i.test(text)) result.push('Moutarde')
  return result
}

const makeVariants = (values: readonly VariantInput[]): Variant[] => values.map(([
  key, title, nativeTitle, romanizedTitle, item, quantity = 320, unit = 'g',
]) => ({ key, title, nativeTitle, romanizedTitle, ingredient: ing(item, quantity, unit), diet: inferDiet(item), allergens: inferAllergens(item) }))

const family = (value: FamilyInput): Family => {
  const ingredientText = value.baseIngredients.map(({ item }) => item).join(' ')
  return {
    key: value.key,
    title: value.title,
    nativeTitle: value.nativeTitle,
    romanizedTitle: value.romanizedTitle,
    description: `${value.title} applique un geste sud-coréen précis pour obtenir un contraste net entre la base, l’assaisonnement et la garniture choisie.`,
    culturalNote: `${value.context} Les vendeurs et les foyers ajustent encore aujourd’hui forme, piquant et accompagnements selon la région et la saison.`,
    category: value.category,
    region: value.region,
    style: value.style,
    baseIngredients: value.baseIngredients,
    variants: value.variants,
    preparation: 'Peser, laver et tailler tous les éléments, puis préparer séparément sauces, pâte et garnitures avant de chauffer le matériel.',
    cooking: value.technique,
    service: 'Vérifier la cuisson à cœur, ajouter la finition prévue puis servir chaud dans un format facile à partager ou à emporter.',
    prepTime: value.prepTime ?? 24,
    cookTime: value.cookTime ?? 18,
    difficulty: value.difficulty ?? 'Facile',
    budget: value.budget ?? 'Petit',
    season: value.season ?? 'Toute l’année',
    diet: inferDiet(ingredientText),
    allergens: inferAllergens(ingredientText),
    calories: value.calories ?? 280,
    protein: value.protein ?? 7,
    batchable: value.batchable ?? true,
    tip: 'Gardez des portions régulières et une chaleur stable afin que la garniture soit cuite quand l’extérieur atteint sa texture idéale.',
    storage: value.storage ?? 'Conserver les éléments séparés deux jours au réfrigérateur et réchauffer brièvement avant de les assembler.',
    palette: value.palette ?? ['#C94D36', '#D9A441'],
  }
}

const families: Family[] = [
  family({
    key: 'tteokbokki', title: 'Tteokbokki en sauce', nativeTitle: '떡볶이', romanizedTitle: 'tteokbokki', category: 'Gâteaux de riz en sauce', region: 'Séoul et toute la Corée du Sud', style: 'Cuisine de rue bunsik',
    context: 'Le tteokbokki est un pilier des échoppes bunsik, où les cylindres de riz mijotent dans une sauce rouge douce, salée et pimentée.',
    baseIngredients: ingredients(['tteok de riz cylindriques', 900, 'g'], ['gochujang', 100, 'g'], ['gochugaru', 22, 'g'], ['sirop de riz', 65, 'ml'], ['bouillon de dasima', 900, 'ml'], ['cébettes', 5, 'pièces']),
    technique: 'Délayer la sauce dans le bouillon, ajouter les tteok rincés et laisser réduire en remuant jusqu’à ce qu’ils soient souples et brillants.',
    variants: makeVariants([
      ['jeukseok', 'instantané sur réchaud', '즉석 떡볶이', 'jeukseok-tteokbokki', 'légumes, ramyeon et œufs', 480],
      ['sindangdong', 'de Sindang-dong', '신당동 떡볶이', 'Sindang-dong tteokbokki', 'chunjang et ramyeon', 300],
      ['busan-garaetteok', 'aux gros garaetteok de Busan', '부산 가래떡 떡볶이', 'Busan garaetteok-tteokbokki', 'gros garaetteok de riz', 900],
      ['gungjung', 'royal au ganjang', '궁중 떡볶이', 'gungjung-tteokbokki', 'bœuf, ganjang et légumes', 520],
      ['rabokki', 'avec nouilles ramyeon', '라볶이', 'rabokki', 'nouilles ramyeon', 3, 'paquets'],
      ['chijeu', 'au fromage fondant', '치즈 떡볶이', 'chijeu-tteokbokki', 'fromage mozzarella', 260],
      ['eomuk', 'aux feuilles d’eomuk', '어묵 떡볶이', 'eomuk-tteokbokki', 'eomuk de poisson', 420],
      ['haemul', 'aux fruits de mer', '해물 떡볶이', 'haemul-tteokbokki', 'crevettes et calamar', 480],
      ['roje', 'à la sauce rosée', '로제 떡볶이', 'roje-tteokbokki', 'crème et lait', 420, 'ml'],
      ['kare', 'au curry coréen', '카레 떡볶이', 'kare-tteokbokki', 'poudre de curry coréen', 45],
    ]), prepTime: 18, cookTime: 20, batchable: false, calories: 360, protein: 8,
  }),
  family({
    key: 'hotteok', title: 'Hotteok poêlé', nativeTitle: '호떡', romanizedTitle: 'hotteok', category: 'Crêpes levées farcies', region: 'Toute la Corée du Sud', style: 'Cuisine de rue hivernale',
    context: 'Le hotteok, introduit par des marchands chinois puis profondément coréanisé, est aplati sur la plaque autour d’un cœur sucré ou salé.',
    baseIngredients: ingredients(['farine de blé', 480, 'g'], ['farine de riz gluant', 120, 'g'], ['eau tiède', 350, 'ml'], ['levure boulangère', 7, 'g'], ['sucre', 45, 'g'], ['huile neutre', 80, 'ml']),
    technique: 'Faire lever la pâte, enfermer la farce dans chaque boule puis cuire sur une plaque huilée en aplatissant avec une presse ronde.',
    variants: makeVariants([
      ['kkul', 'au sucre, miel et cannelle', '꿀호떡', 'kkul-hotteok', 'miel, sucre brun et cannelle', 260],
      ['busan-ssiat', 'aux graines de Busan', '부산 씨앗호떡', 'Busan ssiat-hotteok', 'graines et fruits à coque', 260],
      ['nokcha', 'au thé vert', '녹차호떡', 'nokcha-hotteok', 'poudre de thé vert', 35],
      ['danpat', 'aux haricots rouges', '단팥호떡', 'danpat-hotteok', 'pâte de haricots rouges', 360],
      ['japchae', 'salé au japchae', '잡채호떡', 'japchae-hotteok', 'nouilles de patate douce et légumes', 420],
      ['gimchi', 'salé au kimchi', '김치호떡', 'gimchi-hotteok', 'kimchi égoutté', 360],
      ['chijeu', 'au fromage', '치즈호떡', 'chijeu-hotteok', 'fromage mozzarella', 300],
      ['oksusu', 'au maïs doux', '옥수수호떡', 'oksusu-hotteok', 'maïs doux', 320],
      ['heukimja', 'au sésame noir', '흑임자호떡', 'heukimja-hotteok', 'pâte de sésame noir', 260],
      ['injeolmi', 'à l’injeolmi', '인절미호떡', 'injeolmi-hotteok', 'poudre de soja grillée', 180],
    ]), prepTime: 32, cookTime: 16, difficulty: 'Intermédiaire', batchable: false, calories: 295,
  }),
  family({
    key: 'bungeoppang', title: 'Bungeoppang en forme de poisson', nativeTitle: '붕어빵', romanizedTitle: 'bungeoppang', category: 'Gaufres moulées farcies', region: 'Toute la Corée du Sud', style: 'Cuisine de rue hivernale',
    context: 'Cuit dans un moule en forme de carassin, le bungeoppang apparaît surtout en hiver et renferme traditionnellement une pâte de haricots rouges.',
    baseIngredients: ingredients(['farine de blé', 420, 'g'], ['lait entier', 520, 'ml'], ['œufs', 4, 'pièces'], ['sucre', 80, 'g'], ['levure chimique', 10, 'g'], ['huile neutre', 35, 'ml']),
    technique: 'Verser une première couche de pâte dans le moule chaud, déposer la farce, couvrir puis retourner jusqu’à obtenir des poissons dorés.',
    variants: makeVariants([
      ['danpat', 'classique au haricot rouge', '단팥 붕어빵', 'danpat-bungeoppang', 'pâte de haricots rouges', 420],
      ['syukeurim', 'à la crème pâtissière', '슈크림 붕어빵', 'syukeurim-bungeoppang', 'custard aux œufs et lait', 420],
      ['goguma', 'à la patate douce', '고구마 붕어빵', 'goguma-bungeoppang', 'purée de patate douce', 420],
      ['pija', 'façon pizza', '피자 붕어빵', 'pija-bungeoppang', 'tomate, fromage et jambon', 420],
      ['chijeu', 'au fromage filant', '치즈 붕어빵', 'chijeu-bungeoppang', 'fromage mozzarella', 340],
      ['choko', 'au chocolat', '초코 붕어빵', 'choko-bungeoppang', 'chocolat noir', 300],
      ['malcha', 'au thé vert matcha', '말차 붕어빵', 'malcha-bungeoppang', 'crème au thé vert et lait', 380],
      ['sosiji', 'à la saucisse', '소시지 붕어빵', 'sosiji-bungeoppang', 'saucisses coréennes', 8, 'pièces'],
      ['injeolmi', 'à l’injeolmi', '인절미 붕어빵', 'injeolmi-bungeoppang', 'tteok et poudre de soja', 360],
      ['hodu-pat', 'aux noix et haricots rouges', '호두팥 붕어빵', 'hodu-pat-bungeoppang', 'noix et pâte de haricots rouges', 420],
    ]), prepTime: 22, cookTime: 18, batchable: false, calories: 265, protein: 7,
  }),
  family({
    key: 'eomuk', title: 'Eomuk de Busan', nativeTitle: '어묵', romanizedTitle: 'eomuk', category: 'Pâtes de poisson façonnées', region: 'Busan et toute la Corée du Sud', style: 'Cuisine de rue en bouillon',
    context: 'Busan est particulièrement réputée pour ses eomuk, préparés avec une pâte de poisson assaisonnée, frits puis souvent servis sur brochette dans un bouillon.',
    baseIngredients: ingredients(['chair de poisson blanc', 720, 'g'], ['farine de blé', 120, 'g'], ['fécule de pomme de terre', 80, 'g'], ['blancs d’œuf', 3, 'pièces'], ['sel fin', 8, 'g'], ['huile neutre', 800, 'ml']),
    technique: 'Mixer la chair jusqu’à liaison, incorporer la garniture, façonner avec des mains huilées puis frire avant un éventuel passage au bouillon.',
    variants: makeVariants([
      ['busan-napjak', 'plat traditionnel de Busan', '부산 납작어묵', 'Busan napjak-eomuk', 'pâte de poisson en feuilles', 520],
      ['kkocchi', 'sur brochette en bouillon', '어묵꼬치', 'eomuk-kkochi', 'bouillon d’anchois et radis', 900, 'ml'],
      ['maeun', 'pimenté', '매운 어묵', 'maeun-eomuk', 'piments Cheongyang', 60],
      ['yachae', 'aux légumes', '야채어묵', 'yachae-eomuk', 'carotte, cébette et poivron', 300],
      ['saeu', 'aux crevettes', '새우어묵', 'saeu-eomuk', 'crevettes hachées', 320],
      ['ojingeo', 'au calamar', '오징어어묵', 'ojingeo-eomuk', 'calamar haché', 320],
      ['ge', 'au crabe', '게살어묵', 'gesal-eomuk', 'chair de crabe', 300],
      ['chijeu', 'fourré au fromage', '치즈어묵', 'chijeu-eomuk', 'fromage doux', 260],
      ['tteok', 'enroulé autour de tteok', '떡어묵', 'tteok-eomuk', 'bâtonnets de tteok', 420],
      ['gochu', 'fourré au piment vert', '고추어묵', 'gochu-eomuk', 'piments verts doux', 16, 'pièces'],
    ]), prepTime: 35, cookTime: 20, difficulty: 'Intermédiaire', calories: 250, protein: 18,
  }),
  family({
    key: 'twigim', title: 'Twigim croustillant', nativeTitle: '튀김', romanizedTitle: 'twigim', category: 'Fritures de rue', region: 'Toute la Corée du Sud', style: 'Cuisine bunsik',
    context: 'Les étals de bunsik proposent des twigim variés, servis seuls ou trempés dans la sauce du tteokbokki pour mêler croustillant et piquant.',
    baseIngredients: ingredients(['farine de blé', 300, 'g'], ['fécule de pomme de terre', 100, 'g'], ['eau glacée', 480, 'ml'], ['levure chimique', 8, 'g'], ['sel fin', 6, 'g'], ['huile neutre', 1, 'l']),
    technique: 'Préparer une pâte très froide sans trop la travailler, enrober la garniture sèche puis frire par petites quantités à chaleur vive.',
    variants: makeVariants([
      ['saeu', 'aux grosses crevettes', '새우튀김', 'saeu-twigim', 'grosses crevettes', 650],
      ['ojingeo', 'au calamar', '오징어튀김', 'ojingeo-twigim', 'anneaux de calamar', 650],
      ['goguma', 'à la patate douce', '고구마튀김', 'goguma-twigim', 'patates douces en tranches', 700],
      ['yachae', 'aux légumes râpés', '야채튀김', 'yachae-twigim', 'légumes coréens assortis', 700],
      ['gimmari', 'aux rouleaux d’algue', '김말이튀김', 'gimmari-twigim', 'rouleaux de gim et dangmyeon', 16, 'pièces'],
      ['gochu', 'aux piments farcis', '고추튀김', 'gochu-twigim', 'piments farcis au porc', 16, 'pièces'],
      ['gyeran', 'aux œufs', '계란튀김', 'gyeran-twigim', 'œufs durs', 8, 'pièces'],
      ['mandu', 'aux raviolis', '만두튀김', 'mandu-twigim', 'mandu au porc', 16, 'pièces'],
      ['yeongeun', 'à la racine de lotus', '연근튀김', 'yeongeun-twigim', 'racine de lotus', 620],
      ['kkaennip', 'aux feuilles de périlla', '깻잎튀김', 'kkaennip-twigim', 'feuilles de périlla', 24, 'pièces'],
    ]), prepTime: 25, cookTime: 18, batchable: false, calories: 285,
  }),
  family({
    key: 'sundae', title: 'Sundae coréen', nativeTitle: '순대', romanizedTitle: 'sundae', category: 'Boudins coréens', region: 'Toute la Corée du Sud', style: 'Cuisine de marché',
    context: 'Le sundae coréen farcit un boyau de porc de sang, céréales et nouilles; marchés et provinces conservent des compositions et assaisonnements distincts.',
    baseIngredients: ingredients(['boyaux de porc nettoyés', 2, 'm'], ['sang de porc', 500, 'ml'], ['nouilles dangmyeon', 260, 'g'], ['riz gluant cuit', 320, 'g'], ['cébettes', 100, 'g'], ['ail', 35, 'g']),
    technique: 'Mélanger la farce froide, remplir les boyaux sans les tendre, piquer les bulles puis pocher sous le frémissement avant de trancher.',
    variants: makeVariants([
      ['baegam', 'de Baegam', '백암순대', 'Baegam-sundae', 'tofu, légumes et viande de porc', 420],
      ['byeongcheon', 'de Byeongcheon', '병천순대', 'Byeongcheon-sundae', 'chou, riz et sang de porc', 420],
      ['abai', 'Abai du Hamgyeong', '아바이순대', 'abai-sundae', 'gros boyau et farce de porc', 520],
      ['jeju-suae', 'Suae de Jeju', '제주 수애', 'Jeju suae', 'millet et sang de porc', 420],
      ['ojingeo', 'au calamar de Sokcho', '오징어순대', 'ojingeo-sundae', 'calamars entiers farcis', 8, 'pièces'],
      ['chapssal', 'au riz gluant', '찹쌀순대', 'chapssal-sundae', 'riz gluant supplémentaire', 360],
      ['gimchi', 'au kimchi', '김치순대', 'gimchi-sundae', 'kimchi haché', 320],
      ['kkaennip', 'aux feuilles de périlla', '깻잎순대', 'kkaennip-sundae', 'feuilles de périlla hachées', 120],
      ['makchang', 'au gros intestin', '막창순대', 'makchang-sundae', 'gros intestin de porc', 2, 'm'],
      ['moseum', 'avec abats assortis', '모둠순대', 'modeum-sundae', 'foie et abats de porc', 520],
    ]), prepTime: 55, cookTime: 45, difficulty: 'Intermédiaire', budget: 'Moyen', calories: 390, protein: 20,
  }),
  family({
    key: 'dakkochi', title: 'Dakkochi grillé', nativeTitle: '닭꼬치', romanizedTitle: 'dak-kkochi', category: 'Brochettes de poulet', region: 'Toute la Corée du Sud', style: 'Cuisine de rue grillée',
    context: 'Les brochettes dakkochi alternent souvent poulet et tronçons de cébette, puis reçoivent une sauce salée, douce ou pimentée pendant la cuisson.',
    baseIngredients: ingredients(['haut de cuisse de poulet', 900, 'g'], ['cébettes épaisses', 8, 'pièces'], ['ganjang', 70, 'ml'], ['sirop de riz', 55, 'ml'], ['ail', 30, 'g'], ['huile de sésame', 20, 'ml']),
    technique: 'Mariner brièvement le poulet, monter des brochettes régulières et griller en retournant souvent tout en appliquant la sauce par couches.',
    variants: makeVariants([
      ['gochujang', 'rouge au gochujang', '고추장 닭꼬치', 'gochujang dak-kkochi', 'sauce gochujang', 160],
      ['ganjang', 'laqué au ganjang', '간장 닭꼬치', 'ganjang dak-kkochi', 'sauce ganjang douce', 160, 'ml'],
      ['sogeum', 'simple au sel', '소금 닭꼬치', 'sogeum dak-kkochi', 'sel grillé et poivre', 25],
      ['maeun', 'très pimenté', '매운 닭꼬치', 'maeun dak-kkochi', 'piment Cheongyang et gochugaru', 80],
      ['chijeu', 'nappé de fromage', '치즈 닭꼬치', 'chijeu dak-kkochi', 'fromage mozzarella', 260],
      ['heoni-meoseuteodeu', 'miel-moutarde', '허니머스터드 닭꼬치', 'heoni-meoseuteodeu dak-kkochi', 'miel et moutarde', 160],
      ['pa', 'aux longues cébettes', '파닭꼬치', 'pa-dak-kkochi', 'cébettes supplémentaires', 320],
      ['maneul-beoteo', 'à l’ail et au beurre', '마늘버터 닭꼬치', 'maneul-beoteo dak-kkochi', 'beurre à l’ail', 140],
      ['tteok', 'au poulet et tteok', '떡닭꼬치', 'tteok-dak-kkochi', 'tteok de riz', 420],
      ['bulmat', 'fumé au charbon', '불맛 닭꼬치', 'bulmat dak-kkochi', 'poudre de charbon de bambou alimentaire', 8],
    ]), prepTime: 28, cookTime: 16, budget: 'Moyen', batchable: false, calories: 330, protein: 27,
  }),
  family({
    key: 'kkwabaegi', title: 'Kkwabaegi torsadé', nativeTitle: '꽈배기', romanizedTitle: 'kkwabaegi', category: 'Beignets torsadés', region: 'Toute la Corée du Sud', style: 'Boulangerie de marché',
    context: 'Le kkwabaegi est un beignet levé torsadé, vendu dans les marchés et petites boulangeries puis roulé encore chaud dans du sucre fin.',
    baseIngredients: ingredients(['farine de blé', 500, 'g'], ['lait entier', 250, 'ml'], ['œufs', 2, 'pièces'], ['levure boulangère', 8, 'g'], ['sucre', 90, 'g'], ['huile neutre', 900, 'ml']),
    technique: 'Faire lever la pâte deux fois, torsader des cordons identiques puis frire à chaleur moyenne avant de les enrober encore chauds.',
    variants: makeVariants([
      ['seoltang', 'classique au sucre', '설탕 꽈배기', 'seoltang-kkwabaegi', 'sucre fin', 160],
      ['gyepigaru', 'au sucre cannelle', '계피 꽈배기', 'gyepi-kkwabaegi', 'cannelle moulue', 16],
      ['chapssal', 'au riz gluant', '찹쌀 꽈배기', 'chapssal-kkwabaegi', 'farine de riz gluant', 180],
      ['heukimja', 'au sésame noir', '흑임자 꽈배기', 'heukimja-kkwabaegi', 'poudre de sésame noir', 100],
      ['ssuk', 'à l’armoise', '쑥 꽈배기', 'ssuk-kkwabaegi', 'poudre d’armoise', 45],
      ['goguma', 'à la patate douce', '고구마 꽈배기', 'goguma-kkwabaegi', 'purée de patate douce', 320],
      ['danpat', 'fourré au haricot rouge', '단팥 꽈배기', 'danpat-kkwabaegi', 'pâte de haricots rouges', 340],
      ['syukeurim', 'fourré à la crème', '슈크림 꽈배기', 'syukeurim-kkwabaegi', 'custard aux œufs et lait', 340],
      ['choko', 'au chocolat', '초코 꽈배기', 'choko-kkwabaegi', 'chocolat noir', 260],
      ['injeolmi', 'à la poudre d’injeolmi', '인절미 꽈배기', 'injeolmi-kkwabaegi', 'poudre de soja grillée', 150],
    ]), prepTime: 35, cookTime: 18, calories: 280, protein: 6,
  }),
  family({
    key: 'gyeranppang', title: 'Gyeran-ppang moelleux', nativeTitle: '계란빵', romanizedTitle: 'gyeran-ppang', category: 'Petits pains à l’œuf', region: 'Séoul et toute la Corée du Sud', style: 'Cuisine de rue hivernale',
    context: 'Le gyeran-ppang est cuit dans de petits moules verticaux avec un œuf entier visible sur une pâte moelleuse légèrement sucrée.',
    baseIngredients: ingredients(['farine de blé', 380, 'g'], ['œufs', 10, 'pièces'], ['lait entier', 420, 'ml'], ['sucre', 70, 'g'], ['levure chimique', 10, 'g'], ['beurre', 60, 'g']),
    technique: 'Verser la pâte dans les moules beurrés, casser un œuf sur chaque portion, ajouter la garniture puis cuire jusqu’à prise du blanc.',
    variants: makeVariants([
      ['wonjo', 'classique de rue', '원조 계란빵', 'wonjo gyeran-ppang', 'œufs supplémentaires', 6, 'pièces'],
      ['chijeu', 'au fromage', '치즈 계란빵', 'chijeu gyeran-ppang', 'fromage doux', 260],
      ['haem', 'au jambon', '햄 계란빵', 'haem gyeran-ppang', 'jambon cuit', 260],
      ['beikeon', 'au bacon', '베이컨 계란빵', 'beikeon gyeran-ppang', 'bacon croustillant', 240],
      ['oksusu', 'au maïs doux', '옥수수 계란빵', 'oksusu gyeran-ppang', 'maïs doux', 300],
      ['gimchi', 'au kimchi', '김치 계란빵', 'gimchi gyeran-ppang', 'kimchi sauté', 280],
      ['sigeumchi', 'aux épinards', '시금치 계란빵', 'sigeumchi gyeran-ppang', 'épinards assaisonnés', 260],
      ['goguma', 'à la patate douce', '고구마 계란빵', 'goguma gyeran-ppang', 'purée de patate douce', 320],
      ['bulgogi', 'au bœuf bulgogi', '불고기 계란빵', 'bulgogi gyeran-ppang', 'bœuf bulgogi', 300],
      ['sosiji', 'à la saucisse', '소시지 계란빵', 'sosiji gyeran-ppang', 'saucisses coréennes', 8, 'pièces'],
    ]), prepTime: 20, cookTime: 22, batchable: false, calories: 275, protein: 11,
  }),
  family({
    key: 'mandu', title: 'Mandu de collation', nativeTitle: '만두', romanizedTitle: 'mandu', category: 'Raviolis coréens', region: 'Toute la Corée du Sud', style: 'Cuisine de marché et bunsik',
    context: 'Les mandu se mangent cuits à la vapeur, poêlés ou frits; leurs farces généreuses varient entre viande, kimchi, tofu et légumes.',
    baseIngredients: ingredients(['farine de blé', 500, 'g'], ['eau', 250, 'ml'], ['chou napa', 360, 'g'], ['cébettes', 100, 'g'], ['ganjang', 45, 'ml'], ['huile de sésame', 24, 'ml']),
    technique: 'Égoutter soigneusement la farce, sceller les disques de pâte sans air puis cuire à la vapeur, à la poêle ou en friture.',
    variants: makeVariants([
      ['gogi', 'classique à la viande', '고기만두', 'gogi-mandu', 'porc et bœuf hachés', 520],
      ['gimchi', 'au kimchi', '김치만두', 'gimchi-mandu', 'porc et kimchi', 520],
      ['yachae', 'aux légumes', '야채만두', 'yachae-mandu', 'légumes coréens hachés', 540],
      ['galbi', 'au bœuf galbi', '갈비만두', 'galbi-mandu', 'bœuf mariné galbi', 500],
      ['saeu', 'aux crevettes', '새우만두', 'saeu-mandu', 'crevettes hachées', 480],
      ['buchu', 'à la ciboule buchu', '부추만두', 'buchu-mandu', 'ciboule chinoise buchu', 420],
      ['dubu-beoseot', 'au tofu et champignons', '두부버섯만두', 'dubu-beoseot-mandu', 'tofu et shiitakés', 520],
      ['japchae', 'au japchae', '잡채만두', 'japchae-mandu', 'dangmyeon et légumes', 520],
      ['memil', 'au sarrasin du Gangwon', '메밀만두', 'memil-mandu', 'farine de sarrasin', 220],
      ['wangmandu', 'grand ravioli vapeur', '왕만두', 'wangmandu', 'porc, tofu et légumes', 620],
    ]), prepTime: 45, cookTime: 18, difficulty: 'Intermédiaire', calories: 310, protein: 10,
  }),
]

const dietRank: Record<Diet, number> = { vegan: 0, vegetarian: 1, pescetarian: 2, omnivore: 3 }
const dietaryLabels = (base: Diet, variant: Diet): string[] => {
  const diet = dietRank[base] >= dietRank[variant] ? base : variant
  if (diet === 'vegan') return ['Végétalien', 'Végétarien', 'Pescétarien']
  if (diet === 'vegetarian') return ['Végétarien', 'Pescétarien']
  if (diet === 'pescetarian') return ['Pescétarien']
  return ['Omnivore']
}

const slugify = (value: string): string => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

const buildRecipe = (family: Family, variant: Variant, familyIndex: number, variantIndex: number): Recipe => {
  const number = 601 + familyIndex * 10 + variantIndex
  const prepTime = family.prepTime + (variantIndex % 3) * 2
  const familyKey = `kr-snack-${family.key}`
  const title = `${family.title} — ${variant.title}`
  return {
    id: `kr-${number}-snack-${family.key}-${variant.key}`,
    slug: `kr-${slugify(title)}`,
    country: 'KR', region: family.region, style: family.style, role: 'Goûter', familyKey,
    title, nativeTitle: `${family.nativeTitle} · ${variant.nativeTitle} · 한국 간식`, romanizedTitle: `${family.romanizedTitle} — ${variant.romanizedTitle} — Hanguk gansik`,
    description: `${family.description} La version ${variant.title} met précisément en valeur ${variant.ingredient.item} sans perdre le caractère de la spécialité.`,
    culturalNote: family.culturalNote, category: family.category, mealTypes: ['snack'],
    prepTime, cookTime: family.cookTime, totalTime: prepTime + family.cookTime, difficulty: family.difficulty, budget: family.budget, servings: 6,
    ingredients: [...family.baseIngredients, { ...variant.ingredient }].map((ingredient) => ({ ...ingredient })),
    steps: [
      `Peser tous les ingrédients et préparer ${variant.ingredient.item} en portions régulières avant de commencer.`,
      family.preparation,
      `Traiter ${variant.ingredient.item} selon sa nature puis le réserver afin de préserver sa texture et son assaisonnement.`,
      family.cooking,
      family.service,
    ],
    tags: unique(['Corée du Sud', 'goûter', 'gansik', family.category.toLowerCase(), family.region, family.style.toLowerCase(), variant.ingredient.item.toLowerCase()]),
    dietary: dietaryLabels(family.diet, variant.diet), allergens: unique([...family.allergens, ...variant.allergens]), season: family.season,
    mainIngredient: variant.ingredient.item, calories: family.calories + (variantIndex % 5) * 17, protein: family.protein + (variantIndex % 4),
    familyScore: Math.round((4.8 - (variantIndex % 4) * 0.1) * 10) / 10, batchable: family.batchable, bentoSafe: family.batchable,
    leftoverFriendly: true, tip: family.tip, storage: family.storage, emoji: '🍢', palette: [...family.palette],
  }
}

export const koreanSnackRecipes: Recipe[] = families.flatMap((entry, familyIndex) =>
  entry.variants.map((variant, variantIndex) => buildRecipe(entry, variant, familyIndex, variantIndex)),
)

export const koreanSnackPhotoQueries: Record<string, readonly string[]> = {
  'kr-snack-tteokbokki': ['Korean tteokbokki street food', 'Seoul spicy rice cakes tteokbokki', 'tteokbokki food -package -logo'],
  'kr-snack-hotteok': ['Korean hotteok street pancake', 'Busan ssiat hotteok seeds', 'hotteok food -package -logo'],
  'kr-snack-bungeoppang': ['Korean bungeoppang fish pastry', 'bungeoppang red bean street food', 'fish shaped pastry Korea -toy -logo'],
  'kr-snack-eomuk': ['Busan eomuk fish cake skewers', 'Korean odeng street food broth', 'eomuk food -package -logo'],
  'kr-snack-twigim': ['Korean twigim street food', 'Korean fried snacks bunsik', 'twigim platter -menu -logo'],
  'kr-snack-sundae': ['Korean sundae blood sausage', 'Korean market sundae sausage', 'sundae Korean food -icecream -logo'],
  'kr-snack-dakkochi': ['Korean dakkochi chicken skewers', 'Seoul street chicken skewers', 'dak kkochi food -menu -logo'],
  'kr-snack-kkwabaegi': ['Korean kkwabaegi twisted doughnut', 'Korean market twisted donuts', 'kkwabaegi food -package -logo'],
  'kr-snack-gyeranppang': ['Korean gyeran ppang egg bread', 'Seoul street egg bread', 'gyeranppang food -recipecard -logo'],
  'kr-snack-mandu': ['Korean mandu dumplings steamed fried', 'Korean market mandu food', 'mandu dumplings -soup -package'],
}

const ids = koreanSnackRecipes.map((recipe) => recipe.id)
const uniqueFields = [ids, koreanSnackRecipes.map((recipe) => recipe.slug), koreanSnackRecipes.map((recipe) => recipe.title), koreanSnackRecipes.map((recipe) => recipe.nativeTitle), koreanSnackRecipes.map((recipe) => recipe.romanizedTitle)]

if (families.length !== 10 || families.some((entry) => entry.variants.length !== 10) || koreanSnackRecipes.length !== 100) {
  throw new Error('Le catalogue coréen de goûters doit contenir exactement dix familles de dix variantes.')
}
if (!ids.every((id, index) => id.startsWith(`kr-${601 + index}-`)) || uniqueFields.some((values) => new Set(values).size !== 100)) {
  throw new Error('Les goûters coréens doivent utiliser la plage kr-601 à kr-700 sans doublon.')
}
if (koreanSnackRecipes.some((recipe) => recipe.country !== 'KR' || recipe.role !== 'Goûter' || recipe.mealTypes.join('|') !== 'snack'
  || !recipe.familyKey.startsWith('kr-snack-') || recipe.description.length <= 80 || recipe.culturalNote.length <= 80
  || recipe.ingredients.length < 6 || recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0)
  || recipe.steps.length < 5 || recipe.steps.some((step) => step.length <= 25) || recipe.tags.length < 5)) {
  throw new Error('Une recette de goûter coréenne ne respecte pas les contraintes de contenu.')
}
if (Object.keys(koreanSnackPhotoQueries).length !== 10 || families.some((entry) => !koreanSnackPhotoQueries[`kr-snack-${entry.key}`])) {
  throw new Error('Chaque famille de goûters coréens doit avoir plusieurs requêtes photo anglaises explicites.')
}
