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
  batchable: boolean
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
  finish: string
  prepTime?: number
  cookTime?: number
  difficulty?: Recipe['difficulty']
  budget?: Recipe['budget']
  season?: Recipe['season']
  calories?: number
  protein?: number
  batchable?: boolean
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
const dairyPattern = /(?:^|[^\p{L}])lait(?=$|[^\p{L}])|beurre|smen|crème|yaourt|fromage/iu
const nutPattern = /(?:^|[^\p{L}])(?:amandes?|noisettes?|noix(?! de coco)|pistaches?|pignons?|fruits? à coque)(?=$|[^\p{L}])/iu

const inferDiet = (text: string): Diet => {
  if (/bœuf|boeuf|veau|agneau|mouton|poulet|viande/i.test(text)) return 'omnivore'
  if (/poisson|thon|sardine|anchois|crevette|calamar/i.test(text)) return 'pescetarian'
  if (eggPattern.test(text) || dairyPattern.test(text) || /miel/i.test(text)) return 'vegetarian'
  return 'vegan'
}

const inferAllergens = (text: string): string[] => {
  const values: string[] = []
  if (/blé|semoule|orge|dioul|gluten/i.test(text)) values.push('Gluten')
  if (eggPattern.test(text)) values.push('Œuf')
  if (dairyPattern.test(text)) values.push('Lait')
  if (/sésame|sesame/i.test(text)) values.push('Sésame')
  if (/arachide|cacahuète/i.test(text)) values.push('Arachides')
  if (nutPattern.test(text)) values.push('Fruits à coque')
  return values
}

const makeVariants = (values: readonly VariantInput[]): readonly Variant[] => values.map(([
  key, title, nativeTitle, romanizedTitle, item, quantity = 220, unit = 'g', instruction,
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
    description: `${value.title} conserve la structure d’une douceur algérienne reconnue, avec une cuisson contrôlée, un parfum mesuré et une texture fidèle à sa famille.`,
    culturalNote: `${value.context} Les proportions, les formes et les décors portent souvent la marque d’une ville, d’une fête religieuse ou d’une transmission familiale.`,
    baseIngredients: value.baseIngredients,
    variants: value.variants,
    preparation: 'Peser séparément tous les ingrédients, tamiser les poudres qui le demandent puis préparer uniquement le matériel nécessaire à la technique indiquée.',
    technique: value.technique,
    finish: value.finish,
    prepTime: value.prepTime ?? 35,
    cookTime: value.cookTime ?? 28,
    difficulty: value.difficulty ?? 'Intermédiaire',
    budget: value.budget ?? 'Moyen',
    season: value.season ?? 'Toute l’année',
    diet: inferDiet(baseText),
    allergens: inferAllergens(baseText),
    calories: value.calories ?? 330,
    protein: value.protein ?? 5,
    batchable: value.batchable ?? true,
    leftoverFriendly: value.leftoverFriendly ?? true,
    storage: value.storage ?? 'Conserver cinq jours dans une boîte hermétique à température fraîche, à l’abri de l’humidité et des odeurs.',
    tip: value.tip ?? 'Respectez les températures et les temps de repos indiqués : ils fixent la texture attendue sans masquer le parfum principal.',
    palette: value.palette ?? ['#0F7654', '#D9A52E'],
  }
}

const families: Family[] = [
  family({
    key: 'makroud', title: 'Makroud algérien', nativeTitle: 'مقروط جزائري', romanizedTitle: 'makroud jazairi', category: 'Losanges de semoule fourrés', region: 'Constantine, Biskra et Est algérien', style: 'Pâtisserie de semoule et de dattes',
    context: 'Dans l’Est algérien, le makroud associe une pâte sablée de semoule à un cœur de ghars ou de Deglet Nour, puis reçoit du miel parfumé après friture ou cuisson au four.',
    baseIngredients: ingredients(['semoule moyenne de blé dur', 750, 'g'], ['pâte de dattes ghars', 520, 'g'], ['smen', 210, 'g'], ['eau de fleur d’oranger', 75, 'ml'], ['cannelle moulue', 8, 'g'], ['miel', 520, 'g'], ['huile de friture', 1, 'l']),
    technique: 'Sabler la semoule sans pétrir, enfermer un boudin de dattes, imprimer le décor, couper en losanges puis cuire sans fissurer la farce.',
    finish: 'Plonger les pièces encore chaudes dans le miel tiède, égoutter sur grille puis laisser maturer avant de servir.',
    variants: makeVariants([
      ['ghars', 'au ghars traditionnel', 'بالغرس التقليدي', 'bil-ghars at-taqlidi', 'pâte de dattes ghars', 220],
      ['deglet-nour', 'à la Deglet Nour', 'بدقلة نور', 'bi-deglet nour', 'dattes Deglet Nour', 320],
      ['frit', 'frit et miellé', 'مقلي بالعسل', 'maqli bil-aasal', 'miel de fleurs', 180],
      ['four', 'cuit au four', 'مخبوز في الفرن', 'makhbouz fil-fourn', null, undefined, undefined, 'Préchauffer le four à 180 °C, ranger les losanges sur une plaque et les cuire jusqu’à une coloration ambrée régulière.', ['huile de friture']],
      ['figues', 'aux figues sèches', 'بالتين المجفف', 'bit-tin al-moujaffaf', 'figues sèches', 300],
      ['sesame', 'au sésame', 'بالسمسم', 'bis-simsim', 'graines de sésame', 110],
      ['fleur-oranger', 'à la fleur d’oranger', 'بماء الزهر', 'bi-ma zahar', 'eau de fleur d’oranger', 45, 'ml'],
      ['cannelle', 'à la cannelle', 'بالقرفة', 'bil-qerfa', 'cannelle moulue', 14],
      ['citron', 'au zeste de citron', 'بقشر الليمون', 'bi-qishr al-laymoun', 'zeste de citron', 28],
      ['constantine', 'façon Constantine', 'على طريقة قسنطينة', 'ala tariqat Qasantina', 'dattes et sésame de Constantine', 260],
    ]), prepTime: 48, cookTime: 28, calories: 395, protein: 6,
    storage: 'Conserver les makrouds une semaine dans une boîte métallique, en séparant les couches avec du papier cuisson.',
  }),
  family({
    key: 'baklawa', title: 'Baklawa algérienne', nativeTitle: 'بقلاوة جزائرية', romanizedTitle: 'baklawa jazairiya', category: 'Feuilletés aux fruits à coque', region: 'Alger, Constantine et grandes villes', style: 'Pâtisserie de réception héritée de l’époque ottomane',
    context: 'La baklawa algérienne superpose de très fines abaisses beurrées autour d’une farce généreuse aux amandes ou aux noix, puis s’imbibe de miel après cuisson.',
    baseIngredients: ingredients(['farine de blé', 620, 'g'], ['beurre clarifié', 320, 'g'], ['amandes mondées', 520, 'g'], ['noix', 260, 'g'], ['sucre', 210, 'g'], ['eau de fleur d’oranger', 70, 'ml'], ['miel', 560, 'g']),
    technique: 'Abaisser chaque feuille presque transparente, beurrer sans détremper, répartir la farce, découper avant cuisson puis dorer lentement.',
    finish: 'Verser le miel tiède dès la sortie du four, laisser absorber une nuit puis séparer les losanges avec un couteau fin.',
    variants: makeVariants([
      ['amandes', 'aux amandes', 'باللوز', 'bil-louz', 'amandes mondées', 260],
      ['noix', 'constantinoise aux noix', 'قسنطينية بالجوز', 'qasantiniya bil-jouz', 'noix de Constantine', 280],
      ['pistaches', 'aux pistaches', 'بالفستق', 'bil-fostoq', 'pistaches non salées', 260],
      ['melange', 'aux fruits à coque mélangés', 'بالمكسرات المشكلة', 'bil-mokassarat al-moshakkala', 'amandes, noix et pistaches', 300],
      ['fleur-oranger', 'à la fleur d’oranger', 'بماء الزهر', 'bi-ma zahar', 'eau de fleur d’oranger', 45, 'ml'],
      ['rose', 'à l’eau de rose', 'بماء الورد', 'bi-ma al-ward', 'eau de rose', 38, 'ml'],
      ['miel', 'au miel de montagne', 'بعسل الجبل', 'bi-aasal al-jabal', 'miel de montagne', 240],
      ['noisettes', 'aux noisettes', 'بالبندق', 'bil-bondoq', 'noisettes grillées', 280],
      ['feuilles', 'aux feuilles très fines', 'برقائق رقيقة', 'bi-raqaiq raqiqa', null, undefined, undefined, 'Diviser la pâte en petites portions et abaisser chacune jusqu’à obtenir des feuilles presque transparentes avant le montage.'],
      ['losanges', 'en petits losanges', 'معينات صغيرة', 'muayyanat saghira', null, undefined, undefined, 'Tracer puis découper de petits losanges réguliers avant cuisson, sans transformer leur forme en ingrédient supplémentaire.'],
    ]), prepTime: 75, cookTime: 48, difficulty: 'Intermédiaire', budget: 'Généreux', calories: 430, protein: 8,
    storage: 'Garder la baklawa sept jours dans une boîte à température fraîche, sans réfrigérer afin de préserver le feuilletage.',
  }),
  family({
    key: 'kalb-el-louz', title: 'Kalb el louz ramadanesque', nativeTitle: 'قلب اللوز الرمضاني', romanizedTitle: 'qalb el-louz ramadani', category: 'Gâteaux de semoule au sirop', region: 'Alger et toute l’Algérie', style: 'Douceur emblématique du Ramadan',
    context: 'Très recherché pendant les soirées du Ramadan, le kalb el louz est une plaque de grosse semoule au cœur d’amande, cuite puis largement arrosée d’un sirop à la fleur d’oranger.',
    baseIngredients: ingredients(['grosse semoule de blé dur', 720, 'g'], ['sucre', 420, 'g'], ['beurre fondu', 150, 'g'], ['amandes mondées', 220, 'g'], ['eau', 850, 'ml'], ['eau de fleur d’oranger', 80, 'ml'], ['jus de citron', 35, 'ml']),
    technique: 'Humecter la semoule sans la pétrir, laisser gonfler, tasser régulièrement autour du cœur d’amande puis cuire jusqu’à une croûte acajou.',
    finish: 'Arroser en plusieurs fois de sirop froid ou tiède selon la température du gâteau, puis attendre l’absorption complète avant la découpe.',
    variants: makeVariants([
      ['classique', 'classique aux amandes', 'تقليدي باللوز', 'taqlidi bil-louz', 'amandes moulues', 220],
      ['amande-entiere', 'à l’amande entière', 'بحبة لوز', 'bi-habbat louz', 'amandes entières', 36, 'pièces'],
      ['fleur-oranger', 'à la fleur d’oranger', 'بماء الزهر', 'bi-ma zahar', 'eau de fleur d’oranger', 55, 'ml'],
      ['citron', 'au citron', 'بالليمون', 'bil-laymoun', 'zeste et jus de citron', 80],
      ['pistaches', 'aux pistaches', 'بالفستق', 'bil-fostoq', 'pistaches concassées', 180],
      ['coco', 'à la noix de coco', 'بجوز الهند', 'bi-jouz al-hind', 'noix de coco râpée', 180],
      ['cannelle', 'à la cannelle', 'بالقرفة', 'bil-qerfa', 'cannelle moulue', 12],
      ['rose', 'à l’eau de rose', 'بماء الورد', 'bi-ma al-ward', 'eau de rose', 40, 'ml'],
      ['sesame', 'au sésame', 'بالجلجلان', 'bil-jeljlan', 'graines de sésame', 100],
      ['sirop', 'très fondant au sirop', 'مشرب بالشربات', 'msharrab bish-sharbat', null, undefined, undefined, 'Cuire un sirop avec le sucre, l’eau, le citron et la fleur d’oranger déjà listés, puis arroser le gâteau en plusieurs passages pour une absorption profonde.'],
    ]), prepTime: 34, cookTime: 42, calories: 385, protein: 6,
    storage: 'Couvrir le plat après absorption et conserver quatre jours à température fraîche ou six jours au réfrigérateur.',
  }),
  family({
    key: 'zlabia', title: 'Zlabia de Boufarik', nativeTitle: 'زلابية بوفاريك', romanizedTitle: 'zlabia Boufarik', category: 'Spirales frites au sirop', region: 'Boufarik, Blida et toute l’Algérie', style: 'Confiserie de rue du Ramadan',
    context: 'Boufarik est particulièrement associée à la zlabia algérienne, une pâte fermentée coulée en spirales dans l’huile puis plongée dans un sirop brillant.',
    baseIngredients: ingredients(['farine de blé', 520, 'g'], ['fécule de maïs', 120, 'g'], ['eau tiède', 620, 'ml'], ['levure boulangère', 8, 'g'], ['sucre', 620, 'g'], ['jus de citron', 35, 'ml'], ['huile de friture', 1.2, 'l']),
    technique: 'Fermenter jusqu’aux premières bulles, couler un filet continu en spirale dans l’huile chaude et retourner sans casser le réseau.',
    finish: 'Immerger brièvement dans le sirop tiède, égoutter verticalement puis laisser la coque se raffermir à l’air libre.',
    variants: makeVariants([
      ['boufarik', 'en spirales de Boufarik', 'حلزونية بوفاريك', 'halazouniya Boufarik', null, undefined, undefined, 'Laisser fermenter la pâte jusqu’aux bulles franches puis former de larges spirales continues selon le façonnage de Boufarik.'],
      ['safran', 'au safran', 'بالزعفران', 'biz-zaafaran', 'safran infusé', 2, 'g'],
      ['miel', 'au miel', 'بالعسل', 'bil-aasal', 'miel', 260],
      ['citron', 'au citron', 'بالليمون', 'bil-laymoun', 'zeste de citron', 28],
      ['fleur-oranger', 'à la fleur d’oranger', 'بماء الزهر', 'bi-ma zahar', 'eau de fleur d’oranger', 50, 'ml'],
      ['sesame', 'au sésame', 'بالجلجلان', 'bil-jeljlan', 'graines de sésame', 100],
      ['cannelle', 'à la cannelle', 'بالقرفة', 'bil-qerfa', 'cannelle moulue', 12],
      ['rose', 'à l’eau de rose', 'بماء الورد', 'bi-ma al-ward', 'eau de rose', 42, 'ml'],
      ['fine', 'fine et croustillante', 'رقيقة ومقرمشة', 'raqiqa wa mqarmsha', null, undefined, undefined, 'Verser la pâte en un filet particulièrement fin et espacer les croisements afin d’obtenir une coque légère et croustillante.'],
      ['mini', 'en petites spirales', 'حلزونات صغيرة', 'halazounat saghira', null, undefined, undefined, 'Former de petites spirales de diamètre régulier et réduire légèrement leur temps de friture pour conserver un cœur tendre.'],
    ]), prepTime: 18, cookTime: 25, season: 'Toute l’année', calories: 350, protein: 3,
    storage: 'Garder les zlabias trois jours dans une boîte non hermétique à température ambiante pour limiter le ramollissement.',
  }),
  family({
    key: 'griwech', title: 'Griwech tressé', nativeTitle: 'قريوش مضفور', romanizedTitle: 'griwech madhfour', category: 'Rubans frits au miel', region: 'Alger, Constantine et toute l’Algérie', style: 'Pâtisserie de fête façonnée à la main',
    context: 'Le griwech algérien est une pâte riche découpée puis savamment tressée, frite et enrobée de miel; il accompagne particulièrement Ramadan, l’Aïd et les réceptions.',
    baseIngredients: ingredients(['farine de blé', 700, 'g'], ['beurre fondu', 180, 'g'], ['œufs', 2, 'pièces'], ['vinaigre', 25, 'ml'], ['eau de fleur d’oranger', 65, 'ml'], ['miel', 520, 'g'], ['huile de friture', 1.2, 'l'], ['graines de sésame', 90, 'g']),
    technique: 'Abaisser finement, découper des rectangles incisés, tresser chaque pièce sans déchirer puis frire jusqu’à une couleur blonde uniforme.',
    finish: 'Enrober de miel tiède parfumé à la fleur d’oranger et parsemer la finition avant refroidissement complet.',
    variants: makeVariants([
      ['sesame', 'au sésame doré', 'بالجلجلان المحمص', 'bil-jeljlan al-muhammas', 'graines de sésame dorées', 120],
      ['miel', 'au miel de fleurs', 'بعسل الزهور', 'bi-aasal az-zouhour', 'miel de fleurs', 220],
      ['fleur-oranger', 'à la fleur d’oranger', 'بماء الزهر', 'bi-ma zahar', 'eau de fleur d’oranger', 45, 'ml'],
      ['citron', 'au zeste de citron', 'بقشر الليمون', 'bi-qishr al-laymoun', 'zeste de citron', 26],
      ['cannelle', 'à la cannelle', 'بالقرفة', 'bil-qerfa', 'cannelle moulue', 12],
      ['safran', 'au safran', 'بالزعفران', 'biz-zaafaran', 'safran infusé', 2, 'g'],
      ['anis', 'à l’anis', 'باليانسون', 'bil-yansoun', 'graines d’anis', 18],
      ['amandes', 'aux amandes', 'باللوز', 'bil-louz', 'amandes effilées', 150],
      ['pistaches', 'aux pistaches', 'بالفستق', 'bil-fostoq', 'pistaches concassées', 140],
      ['sesame-noir', 'au sésame noir', 'بالجلجلان الأسود', 'bil-jeljlan al-aswad', 'graines de sésame noir', 110],
    ]), prepTime: 55, cookTime: 26, difficulty: 'Intermédiaire', calories: 390, protein: 5,
    storage: 'Ranger les griwech refroidis cinq jours dans une boîte, sans les empiler tant que le miel reste coulant.',
  }),
  family({
    key: 'tcharek', title: 'Tcharek algérois', nativeTitle: 'تشاراك عاصمي', romanizedTitle: 'tcharek aasimi', category: 'Croissants fourrés aux amandes', region: 'Alger et Mitidja', style: 'Pâtisserie algéroise de cérémonie',
    context: 'Le tcharek, littéralement croissant, est une spécialité algéroise farcie d’amandes et parfumée à la fleur d’oranger, servie nue, poudrée ou glacée selon la forme.',
    baseIngredients: ingredients(['farine de blé', 650, 'g'], ['beurre', 260, 'g'], ['amandes moulues', 480, 'g'], ['sucre glace', 260, 'g'], ['eau de fleur d’oranger', 75, 'ml'], ['œufs', 2, 'pièces'], ['zeste de citron', 20, 'g']),
    technique: 'Abaisser sans échauffer le beurre, enfermer un fin boudin d’amandes, cintrer chaque pièce puis cuire en conservant une couleur claire.',
    finish: 'Refroidir avant de poudrer, glacer ou décorer; laisser sécher la finition plusieurs heures sans couvrir.',
    variants: makeVariants([
      ['aryane', 'aryane aux amandes', 'العريان باللوز', 'al-aryane bil-louz', 'amandes entières pour décor', 120],
      ['mseker', 'mseker au sucre glace', 'مسكر بالسكر الناعم', 'mseker bis-sukkar an-naim', 'sucre glace', 220],
      ['glace', 'glacé à la fleur d’oranger', 'مطلي بماء الزهر', 'matli bi-ma zahar', null, undefined, undefined, 'Prélever le sucre glace et l’eau de fleur d’oranger de la liste, préparer un glaçage lisse puis l’appliquer uniquement sur les tchareks refroidis.'],
      ['pistaches', 'fourré aux pistaches', 'محشي بالفستق', 'mahshi bil-fostoq', 'pistaches moulues', 280],
      ['noix', 'fourré aux noix', 'محشي بالجوز', 'mahshi bil-jouz', 'noix moulues', 280],
      ['citron', 'au citron', 'بالليمون', 'bil-laymoun', 'zeste de citron', 30],
      ['cannelle', 'à la cannelle', 'بالقرفة', 'bil-qerfa', 'cannelle moulue', 12],
      ['sesame', 'au sésame', 'بالجلجلان', 'bil-jeljlan', 'graines de sésame', 100],
      ['miel', 'au miel', 'بالعسل', 'bil-aasal', 'miel', 220],
      ['noisettes', 'aux noisettes', 'بالبندق', 'bil-bondoq', 'noisettes moulues', 280],
    ]), prepTime: 58, cookTime: 22, difficulty: 'Intermédiaire', budget: 'Généreux', calories: 370, protein: 7,
    storage: 'Conserver les tchareks cinq jours dans une boîte hermétique, en isolant les pièces glacées avec du papier cuisson.',
  }),
  family({
    key: 'samsa', title: 'Samsa algérienne', nativeTitle: 'صامصة جزائرية', romanizedTitle: 'samsa jazairiya', category: 'Triangles aux amandes et au miel', region: 'Alger, Constantine, Annaba et Oranie', style: 'Pâtisserie festive en triangle',
    context: 'La samsa algérienne enferme une farce d’amandes dans une pâte maison à Alger ou une feuille de dioul dans plusieurs régions de l’Est et de l’Ouest.',
    baseIngredients: ingredients(['feuilles de dioul', 20, 'pièces'], ['amandes moulues', 520, 'g'], ['sucre', 190, 'g'], ['eau de fleur d’oranger', 65, 'ml'], ['cannelle moulue', 8, 'g'], ['miel', 480, 'g'], ['huile de friture', 1, 'l'], ['graines de sésame', 80, 'g']),
    technique: 'Former une farce souple, plier les bandes en triangles serrés, sceller la pointe puis frire sans laisser le miel pénétrer dans l’huile.',
    finish: 'Tremper dans le miel parfumé, égoutter longuement et parsemer la garniture choisie sur les deux faces.',
    variants: makeVariants([
      ['alger', 'algéroise à pâte maison', 'عاصمية بعجينة الدار', 'aasimiya bi-ajinat ad-dar', null, undefined, undefined, 'Pétrir farine, beurre et eau en une pâte souple, la laisser reposer puis l’abaisser en bandes fines avant de former les triangles.', ['feuilles de dioul'], [['farine de blé', 360, 'g'], ['beurre', 110, 'g'], ['eau', 140, 'ml']]],
      ['dioul', 'constantinoise en dioul', 'قسنطينية بالديول', 'qasantiniya bid-dyoul', null, undefined, undefined, 'Découper les feuilles de dioul de la liste en bandes régulières, les garder couvertes puis plier chaque triangle bien serré.'],
      ['amandes', 'aux amandes', 'باللوز', 'bil-louz', 'amandes mondées', 240],
      ['noix', 'aux noix', 'بالجوز', 'bil-jouz', 'noix moulues', 260],
      ['pistaches', 'aux pistaches', 'بالفستق', 'bil-fostoq', 'pistaches moulues', 240],
      ['sesame', 'au sésame', 'بالجلجلان', 'bil-jeljlan', 'graines de sésame', 110],
      ['fleur-oranger', 'à la fleur d’oranger', 'بماء الزهر', 'bi-ma zahar', 'eau de fleur d’oranger', 45, 'ml'],
      ['cannelle', 'à la cannelle', 'بالقرفة', 'bil-qerfa', 'cannelle moulue', 13],
      ['miel', 'au miel de fleurs', 'بعسل الزهور', 'bi-aasal az-zouhour', 'miel de fleurs', 230],
      ['citron', 'au citron', 'بالليمون', 'bil-laymoun', 'zeste de citron', 28],
    ]), prepTime: 48, cookTime: 24, calories: 380, protein: 7,
    storage: 'Garder les samsas cinq jours dans une boîte métallique, une fois le miel égoutté et la surface complètement refroidie.',
  }),
  family({
    key: 'tamina', title: 'Tamina au miel', nativeTitle: 'طمينة بالعسل', romanizedTitle: 'tamina bil-aasal', category: 'Crèmes épaisses de semoule grillée', region: 'Alger, Constantine et Est algérien', style: 'Douceur familiale de naissance et du Mawlid',
    context: 'La tamina mêle semoule torréfiée, miel et beurre en une pâte chaude décorée de cannelle; elle accompagne notamment les naissances et le Mawlid.',
    baseIngredients: ingredients(['semoule moyenne de blé dur', 520, 'g'], ['miel', 360, 'g'], ['beurre', 240, 'g'], ['cannelle moulue', 14, 'g'], ['eau de fleur d’oranger', 40, 'ml'], ['graines de sésame', 80, 'g']),
    technique: 'Torréfier la semoule uniformément sans la brûler, fondre doucement miel et beurre puis incorporer hors du feu jusqu’à une pâte lisse.',
    finish: 'Étaler dans de petites assiettes, dessiner la surface à la cuillère et décorer avant de servir tiède.',
    variants: makeVariants([
      ['classique', 'classique à la cannelle', 'تقليدية بالقرفة', 'taqlidiya bil-qerfa', 'cannelle moulue', 12],
      ['naissance', 'de naissance aux dragées', 'النفاس بالدراجي', 'an-nifas bid-draji', 'dragées aux amandes', 160],
      ['mawlid', 'du Mawlid', 'المولد النبوي', 'al-Mawlid an-nabawi', 'dragées multicolores', 120],
      ['dattes', 'aux dattes', 'بالتمر', 'bit-tamr', 'pâte de dattes', 260],
      ['amandes', 'aux amandes', 'باللوز', 'bil-louz', 'amandes moulues', 200],
      ['sesame', 'au sésame', 'بالجلجلان', 'bil-jeljlan', 'graines de sésame', 120],
      ['cacahuetes', 'aux cacahuètes', 'بالكاوكاو', 'bil-kawkaw', 'cacahuètes grillées moulues', 220],
      ['caroube', 'à la caroube', 'بالخروب', 'bil-kharroub', 'poudre de caroube', 80],
      ['cacao', 'au cacao', 'بالكاكاو', 'bil-kakao', 'cacao non sucré', 55],
      ['pistaches', 'aux pistaches', 'بالفستق', 'bil-fostoq', 'pistaches concassées', 160],
    ]), prepTime: 16, cookTime: 18, difficulty: 'Facile', calories: 410, protein: 6,
    storage: 'Réfrigérer la tamina deux jours dans un récipient fermé et la ramener doucement à température ambiante avant dégustation.',
  }),
  family({
    key: 'rfiss-constantinois', title: 'Rfiss constantinois de dessert', nativeTitle: 'رفيس قسنطيني للتحلية', romanizedTitle: 'rfiss qasantini lil-tahliya', category: 'Miettes de galette aux dattes', region: 'Constantine et Est algérien', style: 'Dessert cérémoniel constantinois',
    context: 'Le rfiss constantinois émiette une galette de semoule cuite puis l’associe aux dattes, au beurre et souvent au lait chaud; il se sert lors de réunions et célébrations.',
    baseIngredients: ingredients(['semoule moyenne de blé dur', 680, 'g'], ['pâte de dattes ghars', 480, 'g'], ['beurre', 220, 'g'], ['lait entier', 520, 'ml'], ['eau de fleur d’oranger', 55, 'ml'], ['cannelle moulue', 10, 'g'], ['sucre glace', 90, 'g']),
    technique: 'Cuire la galette de semoule, l’émietter très finement encore tiède puis travailler avec dattes et beurre avant d’humecter progressivement.',
    finish: 'Dresser en dôme, napper d’un peu de beurre fondu et appliquer le décor choisi juste avant le service.',
    variants: makeVariants([
      ['ghars', 'au ghars', 'بالغرس', 'bil-ghars', 'pâte de dattes ghars', 220],
      ['noix', 'aux noix', 'بالجوز', 'bil-jouz', 'noix concassées', 200],
      ['amandes', 'aux amandes', 'باللوز', 'bil-louz', 'amandes grillées', 200],
      ['sesame', 'au sésame', 'بالجلجلان', 'bil-jeljlan', 'graines de sésame', 110],
      ['lait', 'au lait chaud', 'بالحليب الساخن', 'bil-halib as-sakhin', 'lait entier chaud', 320, 'ml'],
      ['fleur-oranger', 'à la fleur d’oranger', 'بماء الزهر', 'bi-ma zahar', 'eau de fleur d’oranger', 45, 'ml'],
      ['cannelle', 'à la cannelle', 'بالقرفة', 'bil-qerfa', 'cannelle moulue', 14],
      ['pistaches', 'aux pistaches', 'بالفستق', 'bil-fostoq', 'pistaches concassées', 170],
      ['miel', 'au miel', 'بالعسل', 'bil-aasal', 'miel', 200],
      ['raisins', 'aux raisins secs', 'بالزبيب', 'biz-zbib', 'raisins secs', 190],
    ]), prepTime: 38, cookTime: 32, calories: 405, protein: 8,
    storage: 'Réfrigérer le rfiss deux jours au maximum et le réchauffer doucement avec une cuillerée de lait pour lui rendre son moelleux.',
  }),
  family({
    key: 'mhalbi', title: 'Mhalbi algérien', nativeTitle: 'محلبي جزائري', romanizedTitle: 'mhalbi jazairi', category: 'Crèmes de riz au lait', region: 'Alger, Constantine et toute l’Algérie', style: 'Entremets parfumé à la fleur d’oranger',
    context: 'Le mhalbi est une crème algérienne de riz et de lait, délicatement parfumée à la fleur d’oranger et généralement décorée de cannelle en arabesques.',
    baseIngredients: ingredients(['lait entier', 1.2, 'l'], ['farine de riz', 110, 'g'], ['sucre', 180, 'g'], ['eau de fleur d’oranger', 45, 'ml'], ['cannelle moulue', 8, 'g'], ['pistaches non salées', 90, 'g']),
    technique: 'Délayer la farine de riz à froid, cuire en remuant continuellement jusqu’à épaississement puis parfumer hors du feu pour garder les arômes frais.',
    finish: 'Verser immédiatement en coupes, filmer au contact si nécessaire, refroidir puis dessiner le décor de cannelle au dernier moment.',
    variants: makeVariants([
      ['classique', 'classique à la cannelle', 'تقليدي بالقرفة', 'taqlidi bil-qerfa', 'cannelle moulue', 10],
      ['fleur-oranger', 'à la fleur d’oranger', 'بماء الزهر', 'bi-ma zahar', 'eau de fleur d’oranger', 40, 'ml'],
      ['pistaches', 'aux pistaches', 'بالفستق', 'bil-fostoq', 'pistaches concassées', 140],
      ['amandes', 'aux amandes', 'باللوز', 'bil-louz', 'amandes effilées', 140],
      ['rose', 'à l’eau de rose', 'بماء الورد', 'bi-ma al-ward', 'eau de rose', 35, 'ml'],
      ['citron', 'au citron', 'بالليمون', 'bil-laymoun', 'zeste de citron', 24],
      ['vanille', 'à la vanille', 'بالفانيليا', 'bil-vanilia', 'vanille naturelle', 8, 'g'],
      ['dattes', 'aux dattes', 'بالتمر', 'bit-tamr', 'dattes Deglet Nour en brunoise', 180],
      ['coco', 'à la noix de coco', 'بجوز الهند', 'bi-jouz al-hind', 'noix de coco râpée', 140],
      ['caramel', 'au caramel léger', 'بالكراميل', 'bil-karamil', 'caramel blond', 180],
    ]), prepTime: 14, cookTime: 18, difficulty: 'Facile', budget: 'Petit', calories: 230, protein: 7,
    storage: 'Réfrigérer les coupes couvertes jusqu’à trois jours et ajouter fruits à coque ou cannelle seulement avant de servir.',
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
  const number = 701 + familyIndex * 10 + variantIndex
  const familyKey = `dz-dessert-${spec.key}`
  const title = `${spec.title} — ${variant.title}`
  const prepTime = spec.prepTime + (variantIndex % 3) * 2
  const variantIngredients = [...(variant.ingredient ? [variant.ingredient] : []), ...variant.additionalIngredients]
  const excludedItems = new Set(variant.excludedItems.map((item) => item.toLocaleLowerCase('fr')))
  const focus = variantIngredients[0]?.item ?? spec.baseIngredients[0].item
  const variantPreparation = variant.instruction
    ?? `Préparer ${variantIngredients.map(({ item }) => item).join(', ')} selon sa nature, puis réserver proprement pour cette variante.`
  const variantApplication = variantIngredients.length > 0
    ? `Incorporer ${variantIngredients.map(({ item }) => item).join(', ')} à la pâte, à la crème, à la farce ou à la finition correspondant précisément à « ${variant.title} ».`
    : `Suivre la méthode propre à « ${variant.title} » sans ajouter d’ingrédient absent de la liste.`
  return {
    id: `dz-${number}-dessert-${spec.key}-${variant.key}`,
    slug: `dz-${slugify(title)}`,
    country: 'DZ',
    region: spec.region,
    style: spec.style,
    role: 'Dessert',
    familyKey,
    title,
    nativeTitle: `${spec.nativeTitle} · ${variant.nativeTitle} · حلوى جزائرية`,
    romanizedTitle: `${spec.romanizedTitle} — ${variant.romanizedTitle} — halwa jazairiya`,
    description: variantIngredients.length > 0
      ? `${spec.description} La variante ${variant.title} emploie ${focus} avec une quantité définie afin de conserver l’équilibre de la recette de référence.`
      : `${spec.description} La variante ${variant.title} précise une forme ou une méthode sans ajouter d’ingrédient artificiel à la liste.`,
    culturalNote: spec.culturalNote,
    category: spec.category,
    mealTypes: ['dessert'],
    prepTime,
    cookTime: spec.cookTime,
    totalTime: prepTime + spec.cookTime,
    difficulty: spec.difficulty,
    budget: spec.budget,
    servings: 8,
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
      'Vérifier la cuisson avec les repères propres à cette famille — couleur, texture, épaississement ou tenue — avant de passer à la finition prévue.',
      spec.finish,
    ],
    tags: unique(['Algérie', spec.region, spec.style.toLowerCase(), spec.category.toLowerCase(), 'dessert algérien', focus.toLowerCase()]),
    dietary: dietaryLabels(spec.diet, variant.diet),
    allergens: unique([...spec.allergens, ...variant.allergens]),
    season: spec.season,
    mainIngredient: focus,
    calories: spec.calories + (variantIndex % 5) * 14,
    protein: spec.protein + (variantIndex % 3),
    familyScore: Math.round((4.9 - (variantIndex % 4) * 0.1) * 10) / 10,
    batchable: spec.batchable,
    bentoSafe: false,
    leftoverFriendly: spec.leftoverFriendly,
    tip: spec.tip,
    storage: spec.storage,
    emoji: '🍯',
    palette: [...spec.palette],
  }
}

export const algerianDessertRecipes: AlgerianRecipe[] = families.flatMap((spec, familyIndex) =>
  spec.variants.map((variant, variantIndex) => buildRecipe(spec, variant, familyIndex, variantIndex)),
)

const photoNoise = '-menu -logo -package -packaging -illustration -drawing -raw -uncooked'

export const algerianDessertPhotoQueries: Record<string, readonly string[]> = {
  'dz-dessert-makroud': [`Algerian makroud date semolina pastry ${photoNoise}`, `Constantine makroud dates honey ${photoNoise}`, `Algerian makrout diamond pastry ${photoNoise}`],
  'dz-dessert-baklawa': [`Algerian baklawa almond pastry ${photoNoise}`, `Algerian baklava diamond pastries ${photoNoise}`, `Constantine baklawa walnuts ${photoNoise}`],
  'dz-dessert-kalb-el-louz': [`Algerian kalb el louz semolina cake ${photoNoise}`, `qalb el louz Ramadan Algeria ${photoNoise}`, `Algerian almond semolina syrup cake ${photoNoise}`],
  'dz-dessert-zlabia': [`Algerian zlabia Boufarik spirals ${photoNoise}`, `Boufarik zlabiya Ramadan sweet ${photoNoise}`, `Algerian fried syrup spirals ${photoNoise}`],
  'dz-dessert-griwech': [`Algerian griwech honey pastry ${photoNoise}`, `Algerian griouech sesame braid ${photoNoise}`, `griwech Ramadan sweets Algeria ${photoNoise}`],
  'dz-dessert-tcharek': [`Algerian tcharek almond crescent pastry ${photoNoise}`, `Algiers tcharek mseker cookies ${photoNoise}`, `tcharek el ariane Algeria ${photoNoise}`],
  'dz-dessert-samsa': [`Algerian samsa almond honey triangles ${photoNoise}`, `Algerian samsa pastry dioul ${photoNoise}`, `samsa sweets Algeria ${photoNoise}`],
  'dz-dessert-tamina': [`Algerian tamina semolina honey dessert ${photoNoise}`, `tamina birth celebration Algeria ${photoNoise}`, `Algerian tamina cinnamon plate ${photoNoise}`],
  'dz-dessert-rfiss-constantinois': [`Algerian rfiss constantinois date dessert ${photoNoise}`, `Constantine rfiss semolina dates ${photoNoise}`, `rfiss qsentini Algeria ${photoNoise}`],
  'dz-dessert-mhalbi': [`Algerian mhalbi rice milk pudding ${photoNoise}`, `Algerian mahalabiya cinnamon dessert ${photoNoise}`, `mhalbi dessert Algeria ${photoNoise}`],
}

const dessertIds = algerianDessertRecipes.map((recipe) => recipe.id)
const dessertUniqueFields = [
  dessertIds,
  algerianDessertRecipes.map((recipe) => recipe.slug),
  algerianDessertRecipes.map((recipe) => recipe.title),
  algerianDessertRecipes.map((recipe) => recipe.nativeTitle),
  algerianDessertRecipes.map((recipe) => recipe.romanizedTitle),
]

if (families.length !== 10 || families.some((entry) => entry.variants.length !== 10) || algerianDessertRecipes.length !== 100) {
  throw new Error('Le catalogue algérien de desserts doit contenir exactement dix familles de dix variantes.')
}
if (!dessertIds.every((id, index) => id.startsWith(`dz-${701 + index}-`)) || dessertUniqueFields.some((values) => new Set(values).size !== 100)) {
  throw new Error('Les desserts algériens doivent utiliser la plage dz-701 à dz-800 avec cinq champs identitaires uniques.')
}
if (algerianDessertRecipes.some((recipe) => recipe.country !== 'DZ' || recipe.role !== 'Dessert' || recipe.mealTypes.join('|') !== 'dessert'
  || !recipe.familyKey.startsWith('dz-dessert-') || recipe.description.length <= 100 || recipe.culturalNote.length <= 100
  || recipe.ingredients.length < 6 || recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0)
  || recipe.steps.length < 6 || recipe.steps.some((step) => step.length <= 30) || recipe.tags.length < 6
  || recipe.dietary.length === 0 || recipe.allergens.some((allergen) => !['Gluten', 'Œuf', 'Lait', 'Sésame', 'Arachides', 'Fruits à coque'].includes(allergen)))) {
  throw new Error('Une recette de dessert algérienne ne respecte pas les contraintes de contenu, de régime ou d’allergènes.')
}
if (Object.keys(algerianDessertPhotoQueries).length !== 10 || families.some((entry) => !algerianDessertPhotoQueries[`dz-dessert-${entry.key}`])) {
  throw new Error('Chaque famille de desserts algériens doit avoir des requêtes photo Wikimedia anglaises.')
}
