import type { Ingredient, Recipe } from '../types'

type Diet = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
type AlgerianRecipe = Omit<Recipe, 'country'> & { country: 'DZ' }
type IngredientInput = readonly [item: string, quantity: number, unit?: string, note?: string]
type VariantInput = readonly [
  key: string,
  title: string,
  nativeTitle: string,
  romanizedTitle: string,
  item: string | null,
  quantity?: number,
  unit?: string,
  instruction?: string,
  excludedItems?: readonly string[],
  additionalIngredients?: readonly IngredientInput[],
]

interface Variant {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  ingredient: Ingredient | null
  additionalIngredients: Ingredient[]
  instruction?: string
  excludedItems: readonly string[]
  diet: Diet
  allergens: string[]
}

interface Family {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  category: string
  region: string
  style: string
  description: string
  culturalNote: string
  baseIngredients: Ingredient[]
  variants: readonly Variant[]
  preparation: string
  technique: string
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
  bentoSafe: boolean
  leftoverFriendly: boolean
  storage: string
  tip: string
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
  service: string
  prepTime?: number
  cookTime?: number
  difficulty?: Recipe['difficulty']
  budget?: Recipe['budget']
  season?: Recipe['season']
  calories?: number
  protein?: number
  batchable?: boolean
  bentoSafe?: boolean
  leftoverFriendly?: boolean
  storage?: string
  tip?: string
  palette?: [string, string]
}

const ing = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
})

const ingredients = (...values: IngredientInput[]): Ingredient[] => values.map(([item, quantity, unit, note]) => ing(item, quantity, unit, note))
const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const mergeIngredients = (values: readonly Ingredient[]): Ingredient[] => {
  const merged: Ingredient[] = []
  values.forEach((value) => {
    const current = merged.find((candidate) => candidate.item.toLocaleLowerCase('fr') === value.item.toLocaleLowerCase('fr')
      && candidate.unit === value.unit && candidate.note === value.note)
    if (current && current.quantity !== null && value.quantity !== null) current.quantity += value.quantity
    else merged.push({ ...value })
  })
  return merged
}

const eggPattern = /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?=$|[^\p{L}])|blancs? d[’']œuf|jaunes? d[’']œuf/iu
const dairyPattern = /(?:^|[^\p{L}])lait(?=$|[^\p{L}])|beurre|smen|fromage|crème|yaourt/iu
const nutPattern = /(?:^|[^\p{L}])(?:amandes?|noisettes?|noix(?! de coco)|pistaches?|pignons?|fruits? à coque)(?=$|[^\p{L}])/iu

const inferDiet = (text: string): Diet => {
  if (/bœuf|boeuf|veau|agneau|mouton|poulet|dinde|merguez|viande|kefta/i.test(text)) return 'omnivore'
  if (/thon|sardine|anchois|poisson|crevette|calamar|fruits de mer/i.test(text)) return 'pescetarian'
  if (eggPattern.test(text) || dairyPattern.test(text) || /miel/i.test(text)) return 'vegetarian'
  return 'vegan'
}

const inferAllergens = (text: string): string[] => {
  const values: string[] = []
  if (/blé|semoule|orge|pain|baguette|dioul|gluten/i.test(text)) values.push('Gluten')
  if (eggPattern.test(text)) values.push('Œuf')
  if (dairyPattern.test(text)) values.push('Lait')
  if (/thon|sardine|anchois|poisson/i.test(text)) values.push('Poisson')
  if (/crevette/i.test(text)) values.push('Crustacés')
  if (/calamar|fruits de mer/i.test(text)) values.push('Mollusques')
  if (/sésame/i.test(text)) values.push('Sésame')
  if (/arachide|cacahuète/i.test(text)) values.push('Arachides')
  if (nutPattern.test(text)) values.push('Fruits à coque')
  if (/moutarde/i.test(text)) values.push('Moutarde')
  return values
}

const makeVariants = (values: readonly VariantInput[]): readonly Variant[] => values.map(([
  key, title, nativeTitle, romanizedTitle, item, quantity = 260, unit = 'g', instruction,
  excludedItems = [], additionalIngredientInputs = [],
]) => {
  const additionalIngredients = ingredients(...additionalIngredientInputs)
  const ingredientText = [item ?? '', ...additionalIngredients.map(({ item: extraItem }) => extraItem)].join(' ')
  return {
    key,
    title,
    nativeTitle,
    romanizedTitle,
    ingredient: item ? ing(item, quantity, unit) : null,
    additionalIngredients,
    ...(instruction ? { instruction } : {}),
    excludedItems,
    diet: inferDiet(ingredientText),
    allergens: inferAllergens(ingredientText),
  }
})

const family = (value: FamilyInput): Family => {
  const baseText = value.baseIngredients.map(({ item }) => item).join(' ')
  return {
    key: value.key,
    title: value.title,
    nativeTitle: value.nativeTitle,
    romanizedTitle: value.romanizedTitle,
    category: value.category,
    region: value.region,
    style: value.style,
    description: `${value.title} est préparé selon un geste algérien identifiable, avec une pâte ou une base maîtrisée et une garniture dosée pour conserver la texture attendue.`,
    culturalNote: `${value.context} La recette varie d’un foyer et d’une wilaya à l’autre, tout en restant liée aux pauses familiales, aux marchés ou aux tables de fête.`,
    baseIngredients: value.baseIngredients,
    variants: value.variants,
    preparation: 'Peser les ingrédients, préparer la pâte ou l’appareil sans précipitation, puis laisser le repos indiqué afin d’obtenir une texture régulière.',
    technique: value.technique,
    service: value.service,
    prepTime: value.prepTime ?? 25,
    cookTime: value.cookTime ?? 20,
    difficulty: value.difficulty ?? 'Facile',
    budget: value.budget ?? 'Petit',
    season: value.season ?? 'Toute l’année',
    diet: inferDiet(baseText),
    allergens: inferAllergens(baseText),
    calories: value.calories ?? 285,
    protein: value.protein ?? 7,
    batchable: value.batchable ?? true,
    bentoSafe: value.bentoSafe ?? true,
    leftoverFriendly: value.leftoverFriendly ?? true,
    storage: value.storage ?? 'Conserver au réfrigérateur dans une boîte hermétique pendant deux jours et réchauffer doucement avant de servir.',
    tip: value.tip ?? 'Respectez le temps de repos et gardez des portions de même épaisseur : la chaleur atteindra ainsi le cœur sans dessécher les bords.',
    palette: value.palette ?? ['#147A53', '#E5B33D'],
  }
}

const families: Family[] = [
  family({
    key: 'garantita', title: 'Garantita oranaise', nativeTitle: 'كرانتيكا وهرانية', romanizedTitle: 'karantika wahraniyya', category: 'Flans salés de pois chiches', region: 'Oran et Algérie du Nord', style: 'Cuisine de rue oranaise',
    context: 'Née dans le paysage populaire d’Oran, la garantita est un flan de farine de pois chiches servi brûlant, poudré de cumin et souvent glissé dans du pain avec de la harissa.',
    baseIngredients: ingredients(['farine de pois chiches', 420, 'g'], ['eau', 1.2, 'l'], ['œufs', 3, 'pièces'], ['huile d’olive', 70, 'ml'], ['cumin moulu', 12, 'g'], ['sel fin', 9, 'g'], ['poivre noir', 4, 'g']),
    technique: 'Fouetter sans incorporer trop d’air, laisser la farine s’hydrater puis cuire dans un plat très chaud jusqu’à une croûte brune et un centre tremblotant.',
    service: 'Découper chaud, poudrer de cumin et servir immédiatement afin de garder le dessus coloré et le centre fondant.',
    variants: makeVariants([
      ['cumin', 'au cumin torréfié', 'بالكمون المحمص', 'bil-kammoun al-muhammas', 'cumin torréfié', 18],
      ['harissa', 'à la harissa', 'بالهريسة', 'bil-harissa', 'harissa algérienne', 70],
      ['fromage', 'au fromage fondant', 'بالجبن', 'bil-jben', 'fromage algérien doux', 180],
      ['persil', 'au persil frais', 'بالمعدنوس', 'bil-maadnous', 'persil plat', 55],
      ['piment', 'au piment vert', 'بالفلفل الأخضر', 'bil-felfel al-akhdar', 'piments verts', 90],
      ['olives', 'aux olives noires', 'بالزيتون الأسود', 'biz-zitoun al-aswad', 'olives noires dénoyautées', 180],
      ['huile', 'à l’huile d’olive fruitée', 'بزيت الزيتون', 'bi-zit az-zitoun', 'huile d’olive fruitée', 45, 'ml'],
      ['paprika', 'au paprika doux', 'بالفلفل الحلو', 'bil-felfel al-hlou', 'paprika doux', 14],
      ['sandwich', 'en sandwich algérois', 'في خبز الجزائر', 'fi khobz al-jazair', 'pain baguette algérien', 4, 'pièces'],
      ['carvi', 'au carvi d’Oran', 'بكروية وهران', 'bi-karwiya Wahran', 'carvi moulu', 14],
    ]), prepTime: 15, cookTime: 28, batchable: false, bentoSafe: false, calories: 245, protein: 11,
    storage: 'Réfrigérer les parts refroidies vingt-quatre heures au maximum; réchauffer au four pour reformer la croûte.',
  }),
  family({
    key: 'mhadjeb', title: 'Mhadjeb de semoule', nativeTitle: 'محاجب السميد', romanizedTitle: 'mhadjeb as-samid', category: 'Galettes feuilletées farcies', region: 'Hauts Plateaux, Sahara et toute l’Algérie', style: 'Cuisine de plaque et de marché',
    context: 'Les mhadjeb sont de fines feuilles de semoule étirées à la main, repliées autour d’une compotée d’oignon et de tomate puis cuites sur un tajine métallique.',
    baseIngredients: ingredients(['semoule fine de blé dur', 700, 'g'], ['eau tiède', 390, 'ml'], ['huile d’olive', 90, 'ml'], ['oignons', 520, 'g'], ['tomates mûres', 650, 'g'], ['ail', 25, 'g'], ['sel fin', 10, 'g'], ['harissa', 35, 'g']),
    technique: 'Pétrir jusqu’à élasticité, huiler les pâtons, les étirer presque transparents puis enfermer une farce froide avant de cuire chaque carré sur les deux faces.',
    service: 'Servir les carrés chauds ou tièdes, entiers pour la rue ou coupés en bandes pour le thé.',
    variants: makeVariants([
      ['classique', 'classiques tomate-oignon', 'بالطماطم والبصل', 'bit-tamatem wal-basal', null, undefined, undefined, 'Faire compoter les tomates et les oignons déjà présents dans la liste, refroidir complètement cette farce puis la répartir avant le pliage.'],
      ['poivrons', 'aux poivrons grillés', 'بالفلفل المشوي', 'bil-felfel al-meshwi', 'poivrons grillés', 320],
      ['piquants', 'aux piments forts', 'بالفلفل الحار', 'bil-felfel al-harr', 'piments forts', 65],
      ['fromage', 'au fromage', 'بالجبن', 'bil-jben', 'fromage râpé', 260],
      ['kefta', 'à la kefta', 'بالكفتة', 'bil-kefta', 'bœuf haché épicé', 420],
      ['thon', 'au thon', 'بالتونة', 'bit-touna', 'thon au naturel égoutté', 320],
      ['poulet', 'au poulet', 'بالدجاج', 'bid-djaj', 'poulet effiloché', 380],
      ['olives', 'aux olives vertes', 'بالزيتون الأخضر', 'biz-zitoun al-akhdar', 'olives vertes', 210],
      ['herbes', 'aux herbes du jardin', 'بالأعشاب', 'bil-aachab', 'persil et coriandre', 85],
      ['pommes-terre', 'à la pomme de terre', 'بالبطاطا', 'bil-batata', 'pommes de terre écrasées', 420],
    ]), prepTime: 45, cookTime: 24, difficulty: 'Intermédiaire', batchable: false, calories: 355, protein: 9,
    storage: 'Empiler les mhadjeb refroidis entre des feuilles de papier cuisson et les garder deux jours au réfrigérateur.',
  }),
  family({
    key: 'maakouda', title: 'Maakouda dorée', nativeTitle: 'معقودة ذهبية', romanizedTitle: 'maakouda dhahabiya', category: 'Galettes de pommes de terre', region: 'Oranie et Algérie du Nord', style: 'Cuisine familiale et de rue',
    context: 'Très présente dans l’Ouest algérien, la maakouda transforme la pomme de terre en petite galette assaisonnée, frite et parfois servie dans un sandwich avec harissa.',
    baseIngredients: ingredients(['pommes de terre farineuses', 1100, 'g'], ['œufs', 3, 'pièces'], ['farine de blé', 90, 'g'], ['ail', 24, 'g'], ['persil plat', 60, 'g'], ['cumin moulu', 10, 'g'], ['sel fin', 10, 'g'], ['huile de friture', 900, 'ml']),
    technique: 'Sécher la purée sur feu doux, incorporer les aromates, façonner à froid puis fariner légèrement et frire jusqu’à une enveloppe uniformément dorée.',
    service: 'Égoutter soigneusement, rectifier le sel si nécessaire et servir chaud tant que la croûte reste croustillante.',
    variants: makeVariants([
      ['oranaise', 'façon Oran à la harissa', 'وهرانية بالهريسة', 'wahraniya bil-harissa', 'harissa algérienne', 65],
      ['fromage', 'au fromage', 'بالجبن', 'bil-jben', 'fromage râpé', 220],
      ['thon', 'au thon', 'بالتونة', 'bit-touna', 'thon égoutté', 300],
      ['sardines', 'aux sardines', 'بالسردين', 'bis-sardine', 'sardines cuites émiettées', 320],
      ['kefta', 'au bœuf épicé', 'باللحم المفروم', 'bil-lahm al-mafroum', 'bœuf haché épicé', 340],
      ['coriandre', 'à la coriandre', 'بالقزبر', 'bil-kosbor', 'coriandre fraîche', 70],
      ['olives', 'aux olives vertes', 'بالزيتون الأخضر', 'biz-zitoun al-akhdar', 'olives vertes hachées', 180],
      ['piment', 'au piment rouge', 'بالفلفل الأحمر', 'bil-felfel al-ahmar', 'piment rouge frais', 70],
      ['petits-pois', 'aux petits pois', 'بالجلبانة', 'bil-jelbana', 'petits pois cuits', 260],
      ['sesame', 'au sésame', 'بالجلجلان', 'bil-jeljlan', 'graines de sésame', 90],
    ]), prepTime: 22, cookTime: 20, calories: 310, protein: 8,
    storage: 'Garder les galettes cuites deux jours au réfrigérateur et les réchauffer sur plaque ou au four, jamais dans l’huile refroidie.',
  }),
  family({
    key: 'bourek', title: 'Bourek algérien', nativeTitle: 'بوراك جزائري', romanizedTitle: 'bourak jazairi', category: 'Feuilles de dioul farcies', region: 'Toute l’Algérie', style: 'Cuisine ramadanesque et de rue',
    context: 'Le bourek algérien, particulièrement associé aux tables du Ramadan, enveloppe une farce salée dans une feuille de dioul roulée ou pliée avant friture.',
    baseIngredients: ingredients(['feuilles de dioul', 20, 'pièces'], ['oignons', 280, 'g'], ['persil plat', 70, 'g'], ['ail', 22, 'g'], ['poivre noir', 5, 'g'], ['sel fin', 8, 'g'], ['huile de friture', 1, 'l']),
    technique: 'Cuire et refroidir totalement la farce, rabattre la dioul sans poche d’air, sceller les bords puis frire rapidement à 175 °C.',
    service: 'Égoutter verticalement et servir aussitôt afin de préserver le croustillant de la feuille de dioul.',
    variants: makeVariants([
      ['viande', 'à la viande hachée', 'باللحم المفروم', 'bil-lahm al-mafroum', 'bœuf haché', 520],
      ['pomme-terre', 'à la pomme de terre', 'بالبطاطا', 'bil-batata', 'pommes de terre écrasées', 520],
      ['thon', 'au thon', 'بالتونة', 'bit-touna', 'thon au naturel', 360],
      ['poulet', 'au poulet', 'بالدجاج', 'bid-djaj', 'poulet effiloché', 420],
      ['fromage', 'au fromage', 'بالجبن', 'bil-jben', 'fromage doux', 340],
      ['crevettes', 'aux crevettes', 'بالقمرون', 'bil-kamroun', 'crevettes décortiquées', 420],
      ['epinards', 'aux épinards et fromage', 'بالسبانخ والجبن', 'bis-sbanekh wal-jben', 'épinards et fromage', 480],
      ['champignons', 'aux champignons', 'بالفطر', 'bil-fitr', 'champignons poêlés', 420],
      ['oeuf', 'à l’œuf et au persil', 'بالبيض والمعدنوس', 'bil-bayd wal-maadnous', 'œufs durs', 6, 'pièces'],
      ['merguez', 'à la merguez', 'بالمرقاز', 'bil-mergaz', 'merguez cuite émiettée', 420],
    ]), prepTime: 22, cookTime: 18, batchable: false, calories: 330, protein: 8,
    storage: 'Conserver les rouleaux crus garnis douze heures au froid ou congeler à plat; frire seulement au moment de servir.',
  }),
  family({
    key: 'coca', title: 'Coca algérienne', nativeTitle: 'كوكا جزائرية', romanizedTitle: 'koka jazairiya', category: 'Chaussons à la frita', region: 'Alger, Oran et littoral occidental', style: 'Boulangerie populaire algérienne',
    context: 'La coca algérienne hérite des échanges méditerranéens du littoral et renferme généralement une frita de tomate, oignon et poivron dans une pâte levée.',
    baseIngredients: ingredients(['farine de blé', 650, 'g'], ['eau tiède', 340, 'ml'], ['levure boulangère', 8, 'g'], ['huile d’olive', 90, 'ml'], ['tomates', 650, 'g'], ['oignons', 360, 'g'], ['poivrons rouges', 360, 'g'], ['sel fin', 11, 'g']),
    technique: 'Faire lever la pâte, réduire la frita jusqu’à évaporation de son eau, garnir sans excès puis souder et cuire au four jusqu’à coloration.',
    service: 'Laisser reposer cinq minutes sur grille et servir les chaussons tièdes, lorsque la pâte est encore souple et la frita concentrée.',
    variants: makeVariants([
      ['frita', 'à la frita classique', 'بالفريطة التقليدية', 'bil-frita at-taqlidiya', null, undefined, undefined, 'Réduire les tomates, poivrons et oignons de la liste en une frita épaisse, puis la refroidir avant de garnir la pâte.'],
      ['olives', 'aux olives noires', 'بالزيتون الأسود', 'biz-zitoun al-aswad', 'olives noires', 190],
      ['thon', 'au thon', 'بالتونة', 'bit-touna', 'thon égoutté', 330],
      ['anchois', 'aux anchois', 'بالأنشوفة', 'bil-anshoufa', 'filets d’anchois', 140],
      ['sardines', 'aux sardines', 'بالسردين', 'bis-sardine', 'sardines grillées émiettées', 300],
      ['kefta', 'à la viande hachée', 'باللحم المفروم', 'bil-lahm al-mafroum', 'bœuf haché', 380],
      ['merguez', 'à la merguez', 'بالمرقاز', 'bil-mergaz', 'merguez grillée', 360],
      ['fromage', 'au fromage', 'بالجبن', 'bil-jben', 'fromage râpé', 260],
      ['oeuf', 'à l’œuf', 'بالبيض', 'bil-bayd', 'œufs durs en quartiers', 5, 'pièces'],
      ['piment', 'au piment fort', 'بالفلفل الحار', 'bil-felfel al-harr', 'piments rouges forts', 65],
    ]), prepTime: 42, cookTime: 26, difficulty: 'Intermédiaire', calories: 345, protein: 9,
    storage: 'Conserver les cocas cuites deux jours au réfrigérateur et les remettre quelques minutes au four sur une grille.',
  }),
  family({
    key: 'sfenj', title: 'Sfenj algérien', nativeTitle: 'سفنج جزائري', romanizedTitle: 'sfenj jazairi', category: 'Beignets levés en anneau', region: 'Alger, Kabylie, Constantine et Oranie', style: 'Beignets de marché et de café',
    context: 'Le sfenj, aussi nommé khfaf dans plusieurs régions, est une pâte très hydratée longuement travaillée puis étirée en anneau et frite pour le café ou le thé.',
    baseIngredients: ingredients(['farine de blé', 700, 'g'], ['eau tiède', 520, 'ml'], ['levure boulangère', 10, 'g'], ['sel fin', 10, 'g'], ['sucre', 25, 'g'], ['huile de friture', 1.2, 'l']),
    technique: 'Battre la pâte jusqu’à ce qu’elle devienne élastique, la laisser lever, mouiller les mains puis étirer chaque portion avant une friture vive.',
    service: 'Égoutter brièvement et servir sans attendre, nature ou avec la finition prévue par la variante.',
    variants: makeVariants([
      ['nature', 'nature traditionnel', 'طبيعي تقليدي', 'tabii taqlidi', null, undefined, undefined, 'Conserver la pâte levée sans parfum ni garniture supplémentaire, puis former les anneaux avec les mains mouillées.'],
      ['sucre', 'au sucre fin', 'بالسكر', 'bis-sukkar', 'sucre fin', 140],
      ['miel', 'au miel', 'بالعسل', 'bil-aasal', 'miel', 180],
      ['fleur-oranger', 'à la fleur d’oranger', 'بماء الزهر', 'bi-ma zahar', 'eau de fleur d’oranger', 45, 'ml'],
      ['sesame', 'au sésame', 'بالجلجلان', 'bil-jeljlan', 'graines de sésame', 110],
      ['anis', 'à l’anis', 'باليانسون', 'bil-yansoun', 'graines d’anis', 18],
      ['citron', 'au zeste de citron', 'بقشر الليمون', 'bi-qishr al-laymoun', 'zeste de citron', 25],
      ['cannelle', 'au sucre cannelle', 'بالسكر والقرفة', 'bis-sukkar wal-qerfa', 'sucre et cannelle', 160],
      ['dattes', 'aux éclats de dattes', 'بقطع التمر', 'bi-qita at-tamr', 'dattes Deglet Nour hachées', 220],
      ['raisins', 'aux raisins secs', 'بالزبيب', 'biz-zbib', 'raisins secs', 200],
    ]), prepTime: 30, cookTime: 18, difficulty: 'Intermédiaire', batchable: false, bentoSafe: false, calories: 295, protein: 6,
    storage: 'Le sfenj est meilleur dans l’heure; à défaut, garder une journée à température ambiante et réchauffer au four.',
  }),
  family({
    key: 'baghrir', title: 'Baghrir de goûter aux mille trous', nativeTitle: 'بغرير اللمجة بألف ثقب', romanizedTitle: 'baghrir al-lamja bi-alf thoqb', category: 'Crêpes de semoule spongieuses', region: 'Toute l’Algérie', style: 'Cuisine familiale du thé',
    context: 'Le baghrir algérien est cuit sur une seule face; sa pâte fermentée forme une multitude d’alvéoles capables d’absorber beurre, miel ou huile d’olive.',
    baseIngredients: ingredients(['semoule fine de blé dur', 520, 'g'], ['farine de blé', 120, 'g'], ['eau tiède', 950, 'ml'], ['levure boulangère', 8, 'g'], ['levure chimique', 10, 'g'], ['sel fin', 7, 'g']),
    technique: 'Mixer brièvement l’appareil, le laisser fermenter puis verser sans étaler sur une poêle sèche et cuire uniquement jusqu’à disparition des zones humides.',
    service: 'Empiler sans tasser et servir tiède avec le nappage choisi afin que les alvéoles restent ouvertes.',
    variants: makeVariants([
      ['beurre-miel', 'au beurre et au miel', 'بالزبدة والعسل', 'biz-zebda wal-aasal', 'beurre fondu et miel', 220],
      ['huile-olive', 'à l’huile d’olive', 'بزيت الزيتون', 'bi-zit az-zitoun', 'huile d’olive', 110, 'ml'],
      ['rob-dattes', 'au rob de dattes', 'برب التمر', 'bi-robb at-tamr', 'sirop de dattes', 180],
      ['fleur-oranger', 'à la fleur d’oranger', 'بماء الزهر', 'bi-ma zahar', 'eau de fleur d’oranger', 50, 'ml'],
      ['kabyle', 'kabyle à l’huile et au sucre', 'قبائلي بالزيت والسكر', 'qbayli biz-zit was-sukkar', 'huile d’olive et sucre', 190],
      ['amandes', 'aux amandes', 'باللوز', 'bil-louz', 'amandes grillées concassées', 180],
      ['sesame', 'au sésame', 'بالجلجلان', 'bil-jeljlan', 'graines de sésame grillées', 120],
      ['figues', 'à la confiture de figues', 'بمربى التين', 'bi-morabba at-tin', 'confiture de figues', 260],
      ['dattes', 'à la pâte de dattes', 'بعجينة التمر', 'bi-ajinat at-tamr', 'pâte de dattes', 240],
      ['raisins', 'aux raisins secs', 'بالزبيب', 'biz-zbib', 'raisins secs réhydratés', 190],
    ]), prepTime: 20, cookTime: 20, batchable: false, calories: 235, protein: 6,
    storage: 'Séparer les crêpes refroidies par du papier cuisson et les garder deux jours au réfrigérateur; napper seulement au service.',
  }),
  family({
    key: 'msemen', title: 'Msemen algérien feuilleté', nativeTitle: 'مسمن جزائري مورق', romanizedTitle: 'msemen jazairi mwaraq', category: 'Galettes feuilletées de semoule', region: 'Toute l’Algérie', style: 'Cuisine familiale sur tajine',
    context: 'Le msemen algérien naît d’une pâte de semoule étirée, graissée, pliée en carré puis cuite sur plaque; il se mange au goûter en version douce ou salée.',
    baseIngredients: ingredients(['semoule extra-fine', 520, 'g'], ['farine de blé', 180, 'g'], ['eau tiède', 390, 'ml'], ['huile neutre', 110, 'ml'], ['smen', 80, 'g'], ['sel fin', 9, 'g']),
    technique: 'Pétrir longuement, détendre les boules huilées, étirer en voile, graisser et plier en carré avant de cuire sur un tajine chaud.',
    service: 'Servir chaud en quartiers, avec le condiment ou la garniture appliqué après cuisson lorsque sa texture le demande.',
    variants: makeVariants([
      ['nature', 'nature au smen', 'طبيعي بالسمن', 'tabii bis-smen', 'smen fondu', 70],
      ['miel', 'au miel', 'بالعسل', 'bil-aasal', 'miel', 190],
      ['sucre-cannelle', 'au sucre et à la cannelle', 'بالسكر والقرفة', 'bis-sukkar wal-qerfa', 'sucre et cannelle', 160],
      ['dattes', 'fourré aux dattes', 'محشي بالتمر', 'mahshi bit-tamr', 'pâte de dattes', 280],
      ['olives', 'aux olives et aux herbes', 'بالزيتون والأعشاب', 'biz-zitoun wal-aachab', 'olives et herbes fraîches', 250],
      ['fromage', 'au fromage', 'بالجبن', 'bil-jben', 'fromage doux', 260],
      ['oignons', 'aux oignons confits', 'بالبصل المعسل', 'bil-basal al-maassal', 'oignons compotés', 360],
      ['figues', 'aux figues sèches', 'بالتين المجفف', 'bit-tin al-moujaffaf', 'figues sèches hachées', 220],
      ['sesame', 'au sésame', 'بالجلجلان', 'bil-jeljlan', 'graines de sésame', 100],
      ['harissa', 'à la harissa', 'بالهريسة', 'bil-harissa', 'harissa algérienne', 65],
    ]), prepTime: 42, cookTime: 22, difficulty: 'Intermédiaire', batchable: false, calories: 315, protein: 7,
    storage: 'Empiler entre des feuilles de papier cuisson, réfrigérer deux jours ou congeler; réchauffer à sec sur la plaque.',
  }),
  family({
    key: 'kesra', title: 'Kesra de semoule', nativeTitle: 'كسرة السميد', romanizedTitle: 'kesra as-samid', category: 'Pains plats de semoule', region: 'Est algérien, Kabylie et Hauts Plateaux', style: 'Pain quotidien cuit sur tajine',
    context: 'La kesra est un pain plat algérien de semoule, plus ou moins fin et friable selon la région, cuit directement sur un tajine de terre ou de métal.',
    baseIngredients: ingredients(['semoule fine de blé dur', 720, 'g'], ['eau tiède', 360, 'ml'], ['huile d’olive', 95, 'ml'], ['sel fin', 11, 'g'], ['levure boulangère', 5, 'g'], ['graines de nigelle', 12, 'g']),
    technique: 'Sabler la semoule avec l’huile, hydrater sans ramollir, abaisser en disque régulier, piquer puis cuire en tournant sur le tajine.',
    service: 'Rompre ou couper la galette encore tiède et servir avec la garniture propre à la variante lorsque celle-ci en prévoit une.',
    variants: makeVariants([
      ['rakhsis', 'rakhsis fine et friable', 'رخيص رقيق', 'rakhsis raqiq', 'semoule fine supplémentaire', 180],
      ['khmira', 'levée à la khmira', 'مخمرة', 'mkhammra', 'levain de blé', 140],
      ['nigelle', 'à la nigelle', 'بالسانوج', 'bis-sanouj', 'graines de nigelle', 40],
      ['huile-olive', 'à l’huile d’olive kabyle', 'بزيت الزيتون القبائلي', 'bi-zit az-zitoun al-qbayli', 'huile d’olive kabyle', 80, 'ml'],
      ['orge', 'à l’orge', 'بالشعير', 'bish-shair', 'farine d’orge', 240],
      ['complete', 'au blé complet', 'بالقمح الكامل', 'bil-qamh al-kamil', 'farine de blé complet', 240],
      ['herbes', 'aux herbes', 'بالأعشاب', 'bil-aachab', 'thym et romarin', 45],
      ['oignons', 'aux oignons', 'بالبصل', 'bil-basal', 'oignons finement hachés', 260],
      ['olives', 'aux olives', 'بالزيتون', 'biz-zitoun', 'olives vertes hachées', 180],
      ['dattes', 'aux dattes', 'بالتمر', 'bit-tamr', 'dattes hachées', 220],
    ]), prepTime: 22, cookTime: 18, calories: 275, protein: 7,
    storage: 'Envelopper la kesra refroidie dans un linge puis une boîte; garder deux jours et réchauffer directement sur le tajine.',
  }),
  family({
    key: 'bradj', title: 'Bradj aux dattes', nativeTitle: 'براج بالتمر', romanizedTitle: 'bradj bit-tamr', category: 'Galettes de semoule fourrées', region: 'Hauts Plateaux et Est algérien', style: 'Pâtisserie printanière au tajine',
    context: 'Préparé notamment à l’arrivée du printemps, le bradj enferme une couche de ghars parfumée entre deux abaisses de semoule sablée et cuit sans friture sur le tajine.',
    baseIngredients: ingredients(['semoule moyenne de blé dur', 720, 'g'], ['pâte de dattes ghars', 520, 'g'], ['smen', 210, 'g'], ['huile neutre', 55, 'ml'], ['eau de fleur d’oranger', 55, 'ml'], ['cannelle moulue', 8, 'g'], ['sel fin', 6, 'g']),
    technique: 'Sabler sans pétrir, étaler une première couche, couvrir uniformément de ghars puis ajouter la seconde abaisse, découper et cuire sur tajine.',
    service: 'Laisser tiédir pour stabiliser la pâte de dattes et servir les losanges avec thé ou café.',
    variants: makeVariants([
      ['ghars', 'au ghars traditionnel', 'بالغرس التقليدي', 'bil-ghars at-taqlidi', 'pâte de dattes ghars', 180],
      ['msila', 'façon M’Sila', 'على طريقة المسيلة', 'ala tariqat al-Msila', 'dattes de M’Sila', 260],
      ['sesame', 'au sésame', 'بالجلجلان', 'bil-jeljlan', 'graines de sésame', 100],
      ['amandes', 'aux amandes', 'باللوز', 'bil-louz', 'amandes moulues', 180],
      ['fleur-oranger', 'à la fleur d’oranger', 'بماء الزهر', 'bi-ma zahar', 'eau de fleur d’oranger', 40, 'ml'],
      ['cannelle', 'à la cannelle', 'بالقرفة', 'bil-qerfa', 'cannelle moulue', 14],
      ['girofle', 'au clou de girofle', 'بالقرنفل', 'bil-qronfel', 'clou de girofle moulu', 5],
      ['citron', 'au zeste de citron', 'بقشر الليمون', 'bi-qishr al-laymoun', 'zeste de citron', 24],
      ['semoule', 'à la semoule complète', 'بالسميد الكامل', 'bis-samid al-kamil', 'semoule complète', 240],
      ['mini', 'en petits losanges', 'معينات صغيرة', 'muayyanat saghira', null, undefined, undefined, 'Abaisser les couches plus finement puis découper de petits losanges réguliers avant la cuisson sur le tajine.'],
    ]), prepTime: 38, cookTime: 25, difficulty: 'Intermédiaire', season: 'Printemps', calories: 340, protein: 6,
    storage: 'Conserver les bradj cinq jours dans une boîte métallique à température fraîche, séparés par du papier cuisson.',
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

const slugify = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/œ/g, 'oe')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

const buildRecipe = (spec: Family, variant: Variant, familyIndex: number, variantIndex: number): AlgerianRecipe => {
  const number = 601 + familyIndex * 10 + variantIndex
  const familyKey = `dz-snack-${spec.key}`
  const title = `${spec.title} — ${variant.title}`
  const prepTime = spec.prepTime + (variantIndex % 3) * 2
  const variantIngredients = [...(variant.ingredient ? [variant.ingredient] : []), ...variant.additionalIngredients]
  const excludedItems = new Set(variant.excludedItems.map((item) => item.toLocaleLowerCase('fr')))
  const focus = variantIngredients[0]?.item ?? spec.baseIngredients[0].item
  const variantPreparation = variant.instruction
    ?? `Préparer ${variantIngredients.map(({ item }) => item).join(', ')} selon sa nature, puis réserver proprement pour cette variante.`
  const variantApplication = variantIngredients.length > 0
    ? `Intégrer ${variantIngredients.map(({ item }) => item).join(', ')} de façon régulière dans la garniture, l’appareil ou la finition correspondant précisément à « ${variant.title} ».`
    : `Suivre la méthode propre à « ${variant.title} » sans ajouter d’ingrédient absent de la liste.`
  return {
    id: `dz-${number}-snack-${spec.key}-${variant.key}`,
    slug: `dz-${slugify(title)}`,
    country: 'DZ',
    region: spec.region,
    style: spec.style,
    role: 'Goûter',
    familyKey,
    title,
    nativeTitle: `${spec.nativeTitle} · ${variant.nativeTitle} · لمجة جزائرية`,
    romanizedTitle: `${spec.romanizedTitle} — ${variant.romanizedTitle} — lamja jazairiya`,
    description: variantIngredients.length > 0
      ? `${spec.description} Cette variante ${variant.title} met en valeur ${focus} sans masquer la base ni modifier le geste essentiel de la famille.`
      : `${spec.description} Cette variante ${variant.title} précise une forme ou une méthode sans ajouter d’ingrédient artificiel à la liste.`,
    culturalNote: spec.culturalNote,
    category: spec.category,
    mealTypes: ['snack'],
    prepTime,
    cookTime: spec.cookTime,
    totalTime: prepTime + spec.cookTime,
    difficulty: spec.difficulty,
    budget: spec.budget,
    servings: 6,
    ingredients: mergeIngredients([
      ...spec.baseIngredients.filter(({ item }) => !excludedItems.has(item.toLocaleLowerCase('fr'))),
      ...variantIngredients,
    ]),
    steps: [
      'Peser tous les ingrédients de la liste, contrôler leur fraîcheur et préparer le matériel adapté avant de commencer.',
      spec.preparation,
      variantPreparation,
      variantApplication,
      spec.technique,
      'Contrôler la coloration, la tenue et la cuisson à cœur avec les repères propres à cette préparation, puis retirer du feu au bon moment.',
      spec.service,
    ],
    tags: unique(['Algérie', spec.region, spec.style.toLowerCase(), spec.category.toLowerCase(), 'goûter algérien', focus.toLowerCase()]),
    dietary: dietaryLabels(spec.diet, variant.diet),
    allergens: unique([...spec.allergens, ...variant.allergens]),
    season: spec.season,
    mainIngredient: focus,
    calories: spec.calories + (variantIndex % 5) * 13,
    protein: spec.protein + (variantIndex % 3),
    familyScore: Math.round((4.8 - (variantIndex % 4) * 0.1) * 10) / 10,
    batchable: spec.batchable,
    bentoSafe: spec.bentoSafe,
    leftoverFriendly: spec.leftoverFriendly,
    tip: spec.tip,
    storage: spec.storage,
    emoji: '🫓',
    palette: [...spec.palette],
  }
}

export const algerianSnackRecipes: AlgerianRecipe[] = families.flatMap((spec, familyIndex) =>
  spec.variants.map((variant, variantIndex) => buildRecipe(spec, variant, familyIndex, variantIndex)),
)

const photoNoise = '-menu -logo -package -packaging -illustration -drawing -raw -uncooked'

export const algerianSnackPhotoQueries: Record<string, readonly string[]> = {
  'dz-snack-garantita': [`Algerian garantita chickpea flan ${photoNoise}`, `Oran karantika street food ${photoNoise}`, `garantita sandwich Algeria ${photoNoise}`],
  'dz-snack-mhadjeb': [`Algerian mhadjeb stuffed semolina flatbread ${photoNoise}`, `mahjouba Algerian street food ${photoNoise}`, `mhadjeb tomato onion flatbread ${photoNoise}`],
  'dz-snack-maakouda': [`Algerian maakouda potato fritters ${photoNoise}`, `Oran maakouda street food ${photoNoise}`, `maakouda patties Algeria ${photoNoise}`],
  'dz-snack-bourek': [`Algerian bourek fried pastry rolls ${photoNoise}`, `Algerian bourek dioul food ${photoNoise}`, `bourek meat rolls Algeria ${photoNoise}`],
  'dz-snack-coca': [`Algerian coca tomato pepper turnover ${photoNoise}`, `coca algérienne frita pastry ${photoNoise}`, `Oran coca savory pastry ${photoNoise}`],
  'dz-snack-sfenj': [`Algerian sfenj fried dough rings ${photoNoise}`, `Algerian khfaf doughnuts ${photoNoise}`, `sfenj street food Algeria ${photoNoise}`],
  'dz-snack-baghrir': [`Algerian baghrir thousand hole pancakes ${photoNoise}`, `baghrir honey butter Algeria ${photoNoise}`, `Algerian semolina pancakes ${photoNoise}`],
  'dz-snack-msemen': [`Algerian msemen layered flatbread ${photoNoise}`, `msemen tea snack Algeria ${photoNoise}`, `Algerian square semolina flatbread ${photoNoise}`],
  'dz-snack-kesra': [`Algerian kesra semolina flatbread ${photoNoise}`, `kesra bread Algeria tajine griddle ${photoNoise}`, `Algerian kesra rakhsis ${photoNoise}`],
  'dz-snack-bradj': [`Algerian bradj date semolina cakes ${photoNoise}`, `mbardja Algerian date diamonds ${photoNoise}`, `bradj pastry Algeria ${photoNoise}`],
}

const snackIds = algerianSnackRecipes.map((recipe) => recipe.id)
const snackUniqueFields = [
  snackIds,
  algerianSnackRecipes.map((recipe) => recipe.slug),
  algerianSnackRecipes.map((recipe) => recipe.title),
  algerianSnackRecipes.map((recipe) => recipe.nativeTitle),
  algerianSnackRecipes.map((recipe) => recipe.romanizedTitle),
]

if (families.length !== 10 || families.some((entry) => entry.variants.length !== 10) || algerianSnackRecipes.length !== 100) {
  throw new Error('Le catalogue algérien de goûters doit contenir exactement dix familles de dix variantes.')
}
if (!snackIds.every((id, index) => id.startsWith(`dz-${601 + index}-`)) || snackUniqueFields.some((values) => new Set(values).size !== 100)) {
  throw new Error('Les goûters algériens doivent utiliser la plage dz-601 à dz-700 avec cinq champs identitaires uniques.')
}
if (algerianSnackRecipes.some((recipe) => recipe.country !== 'DZ' || recipe.role !== 'Goûter' || recipe.mealTypes.join('|') !== 'snack'
  || !recipe.familyKey.startsWith('dz-snack-') || recipe.description.length <= 100 || recipe.culturalNote.length <= 100
  || recipe.ingredients.length < 6 || recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0)
  || recipe.steps.length < 6 || recipe.steps.some((step) => step.length <= 30) || recipe.tags.length < 6
  || recipe.dietary.length === 0 || recipe.allergens.some((allergen) => !['Gluten', 'Œuf', 'Lait', 'Poisson', 'Crustacés', 'Mollusques', 'Sésame', 'Arachides', 'Fruits à coque', 'Moutarde'].includes(allergen)))) {
  throw new Error('Une recette de goûter algérienne ne respecte pas les contraintes de contenu, de régime ou d’allergènes.')
}
if (Object.keys(algerianSnackPhotoQueries).length !== 10 || families.some((entry) => !algerianSnackPhotoQueries[`dz-snack-${entry.key}`])) {
  throw new Error('Chaque famille de goûters algériens doit avoir des requêtes photo Wikimedia anglaises.')
}
