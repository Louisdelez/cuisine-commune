import type { Ingredient, Recipe } from '../types'

type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
type IngredientTuple = readonly [item: string, quantity: number, unit?: string, note?: string]
type VariantTuple = readonly [
  key: string,
  title: string,
  nativeTitle: string,
  romanizedTitle: string,
  ingredient: string,
  quantity?: number,
  unit?: string,
  diet?: DietLevel,
  allergens?: readonly string[],
]

interface SnackVariant {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  ingredient: Ingredient
  diet: DietLevel
  allergens: string[]
}

interface SnackFamily {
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
  variants: readonly SnackVariant[]
  preparation: string
  cooking: string
  service: string
  prepTime: number
  cookTime: number
  difficulty: Recipe['difficulty']
  budget: Recipe['budget']
  season: Recipe['season']
  diet: DietLevel
  allergens: string[]
  calories: number
  protein: number
  batchable: boolean
  tip: string
  storage: string
  palette: [string, string]
}

const ingredients = (...values: IngredientTuple[]): Ingredient[] => values.map(([item, quantity, unit, note]) => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
}))

const makeVariants = (values: readonly VariantTuple[], defaultDiet: DietLevel = 'vegan'): SnackVariant[] =>
  values.map(([key, title, nativeTitle, romanizedTitle, item, quantity = 260, unit = 'g', diet = defaultDiet, allergens = []]) => ({
    key,
    title,
    nativeTitle,
    romanizedTitle,
    ingredient: { item, quantity, unit },
    diet,
    allergens: [...allergens],
  }))

const families: SnackFamily[] = [
  {
    key: 'snack-khanom-krok',
    title: 'Khanom krok crousti-fondant', nativeTitle: 'ขนมครก', romanizedTitle: 'khanom khrok',
    description: 'De petites crêpes de riz au lait de coco cuisent dans leurs alvéoles jusqu’à offrir une base dorée et un cœur presque crémeux.',
    culturalNote: 'Le khanom krok se prépare sur une plaque ronde caractéristique et se vend par paires dans les marchés matinaux de toute la Thaïlande.',
    category: 'Crêpes de rue', region: 'Toute la Thaïlande', style: 'Cuisine de marché',
    baseIngredients: ingredients(['farine de riz', 230, 'g'], ['riz jasmin cuit', 100, 'g'], ['lait de coco', 620, 'ml'], ['sucre de palme', 65, 'g'], ['sel fin', 4, 'g'], ['huile de coco', 22, 'ml']),
    variants: makeVariants([
      ['ton-hom', 'aux cébettes', 'ต้นหอม', 'ton hom', 'cébettes', 80, 'g'],
      ['khao-phot', 'au maïs doux', 'ข้าวโพด', 'khao phot', 'maïs doux'],
      ['phueak', 'au taro', 'เผือก', 'phueak', 'taro cuit'],
      ['fak-thong', 'à la courge', 'ฟักทอง', 'fak thong', 'courge cuite'],
      ['maphrao-on', 'à la jeune noix de coco', 'มะพร้าวอ่อน', 'maphrao on', 'chair de jeune noix de coco'],
      ['bai-toei', 'au pandan', 'ใบเตย', 'bai toei', 'jus de pandan', 90, 'ml'],
      ['an-chan', 'au pois papillon', 'ดอกอัญชัน', 'dok anchan', 'infusion de pois papillon', 90, 'ml'],
      ['nga-dam', 'au sésame noir', 'งาดำ', 'nga dam', 'sésame noir', 55, 'g', 'vegan', ['Sésame']],
      ['khao-niao-dam', 'au riz gluant noir', 'ข้าวเหนียวดำ', 'khao niao dam', 'riz gluant noir cuit'],
      ['ruam-na', 'aux garnitures assorties', 'หน้ารวม', 'na ruam', 'garnitures végétales assorties'],
    ]),
    preparation: 'Mixer le riz cuit avec farine, lait de coco, sucre et sel, puis laisser cette pâte reposer vingt minutes.',
    cooking: 'Chauffer et huiler la plaque à alvéoles, verser la pâte, ajouter la garniture puis couvrir jusqu’à prise du centre.',
    service: 'Décoller les demi-sphères dorées, les réunir par deux et les servir encore chaudes pour préserver le contraste des textures.',
    prepTime: 24, cookTime: 18, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: [], calories: 180, protein: 3, batchable: false,
    tip: 'La plaque doit être chaude mais non fumante : la base colore pendant que le cœur reste souple.',
    storage: 'À consommer immédiatement; réchauffer les restes quelques minutes dans une poêle couverte le jour même.',
    palette: ['#E7C16D', '#47805A'],
  },
  {
    key: 'snack-satay',
    title: 'Brochettes satay thaïes', nativeTitle: 'สะเต๊ะ', romanizedTitle: 'sate',
    description: 'De fines bouchées marinées au curcuma et aux épices sont grillées sur de petites brochettes puis accompagnées de sauce cacahuète.',
    culturalNote: 'Arrivé par les routes maritimes d’Asie du Sud-Est, le satay thaï se distingue par sa marinade au coco et son condiment de concombre acidulé.',
    category: 'Brochettes grillées', region: 'Bangkok et Sud', style: 'Cuisine de rue',
    baseIngredients: ingredients(['lait de coco', 320, 'ml'], ['curcuma moulu', 8, 'g'], ['coriandre moulue', 7, 'g'], ['cacahuètes grillées', 150, 'g'], ['pâte de curry rouge végétale', 35, 'g'], ['concombre', 280, 'g']),
    variants: makeVariants([
      ['mu', 'au porc', 'หมูสะเต๊ะ', 'mu sate', 'échine de porc', 620, 'g', 'omnivore'],
      ['kai', 'au poulet', 'ไก่สะเต๊ะ', 'kai sate', 'haut de cuisse de poulet', 620, 'g', 'omnivore'],
      ['nuea', 'au bœuf', 'เนื้อสะเต๊ะ', 'nuea sate', 'bœuf tendre', 600, 'g', 'omnivore'],
      ['pet', 'au canard', 'เป็ดสะเต๊ะ', 'pet sate', 'magret de canard', 600, 'g', 'omnivore'],
      ['kung', 'aux crevettes', 'กุ้งสะเต๊ะ', 'kung sate', 'crevettes', 540, 'g', 'pescetarian', ['Crustacés']],
      ['pla', 'au poisson', 'ปลาสะเต๊ะ', 'pla sate', 'poisson ferme', 580, 'g', 'pescetarian', ['Poisson']],
      ['pla-muek', 'au calamar', 'ปลาหมึกสะเต๊ะ', 'pla muek sate', 'calamar', 560, 'g', 'pescetarian', ['Mollusques']],
      ['taohu', 'au tofu', 'เต้าหู้สะเต๊ะ', 'taohu sate', 'tofu ferme', 560, 'g', 'vegan', ['Soja']],
      ['het', 'aux pleurotes', 'เห็ดสะเต๊ะ', 'het sate', 'pleurotes', 560, 'g'],
      ['khanun', 'au jacquier jeune', 'ขนุนสะเต๊ะ', 'khanun sate', 'jacquier jeune', 580, 'g'],
    ]),
    preparation: 'Tailler la garniture en lamelles régulières, la masser avec coco, curcuma et coriandre puis la laisser mariner au frais.',
    cooking: 'Enfiler sur des piques trempées et griller rapidement en retournant souvent, avec un dernier badigeon de marinade.',
    service: 'Réduire les cacahuètes avec la pâte de curry et servir cette sauce avec un condiment de concombre vinaigré.',
    prepTime: 28, cookTime: 14, difficulty: 'Facile', budget: 'Moyen', season: 'Toute l’année', diet: 'vegan', allergens: ['Arachides'], calories: 215, protein: 8, batchable: true,
    tip: 'Des morceaux fins cuisent avant que le lait de coco de la marinade ne brûle sur le gril.',
    storage: 'Conserver les brochettes cuites deux jours au réfrigérateur et la sauce séparément; réchauffer à la poêle.',
    palette: ['#D88437', '#613F2E'],
  },
  {
    key: 'snack-thot-man',
    title: 'Thot man aux herbes', nativeTitle: 'ทอดมัน', romanizedTitle: 'thot man',
    description: 'De petites galettes parfumées au curry et aux feuilles de combava sont frites rapidement puis servies avec un condiment aigre-doux.',
    culturalNote: 'Les thot man sont un en-cas de marché partagé à plusieurs; leur texture élastique vient du travail de la farce avant la friture.',
    category: 'Beignets salés', region: 'Toute la Thaïlande', style: 'Cuisine de rue',
    baseIngredients: ingredients(['pâte de curry rouge végétale', 55, 'g'], ['haricots longs', 220, 'g'], ['feuilles de combava', 10, 'pièces'], ['farine de riz', 85, 'g'], ['huile de riz', 650, 'ml'], ['sauce aigre-douce thaïe', 180, 'ml']),
    variants: makeVariants([
      ['pla-krai', 'au poisson couteau', 'ทอดมันปลากราย', 'thot man pla krai', 'chair de poisson couteau', 650, 'g', 'pescetarian', ['Poisson']],
      ['kung', 'aux crevettes', 'ทอดมันกุ้ง', 'thot man kung', 'crevettes', 620, 'g', 'pescetarian', ['Crustacés']],
      ['pu', 'au crabe', 'ทอดมันปู', 'thot man pu', 'chair de crabe', 560, 'g', 'pescetarian', ['Crustacés']],
      ['pla-muek', 'au calamar', 'ทอดมันปลาหมึก', 'thot man pla muek', 'calamar', 600, 'g', 'pescetarian', ['Mollusques']],
      ['khao-phot', 'au maïs doux', 'ทอดมันข้าวโพด', 'thot man khao phot', 'maïs doux', 620, 'g'],
      ['hua-pli', 'à la fleur de bananier', 'ทอดมันหัวปลี', 'thot man hua pli', 'fleur de bananier', 580, 'g'],
      ['fak-thong', 'à la courge', 'ทอดมันฟักทอง', 'thot man fak thong', 'courge râpée', 600, 'g'],
      ['taohu', 'au tofu', 'ทอดมันเต้าหู้', 'thot man taohu', 'tofu ferme', 600, 'g', 'vegan', ['Soja']],
      ['het', 'aux champignons', 'ทอดมันเห็ด', 'thot man het', 'pleurotes hachés', 600, 'g'],
      ['hua-chai-thao', 'au radis blanc', 'ทอดมันหัวไชเท้า', 'thot man hua chai thao', 'radis blanc râpé', 620, 'g'],
    ]),
    preparation: 'Hacher ou râper finement la garniture, puis la travailler avec curry, farine, haricots et combava jusqu’à liaison.',
    cooking: 'Former de petites galettes avec les mains humides et les frire par lots jusqu’à coloration uniforme des deux faces.',
    service: 'Égoutter sur une grille plutôt que sur du papier et servir avec sauce aigre-douce et concombre croquant.',
    prepTime: 25, cookTime: 16, difficulty: 'Facile', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: [], calories: 225, protein: 7, batchable: true,
    tip: 'Travaillez la farce dans un seul sens quelques minutes pour obtenir une galette qui ne se défait pas.',
    storage: 'Réfrigérer deux jours ou congeler les galettes façonnées un mois; réchauffer au four chaud.',
    palette: ['#C96A35', '#397052'],
  },
  {
    key: 'snack-miang-kham',
    title: 'Miang kham en bouchées', nativeTitle: 'เมี่ยงคำ', romanizedTitle: 'miang kham',
    description: 'Une feuille fraîche enveloppe de minuscules dés aromatiques, une garniture croquante et une sauce de palme concentrée en une bouchée.',
    culturalNote: 'Le miang kham invite chacun à composer son équilibre entre piment, citron vert, gingembre, coco, cacahuète et notes salées.',
    category: 'Bouchées végétales', region: 'Toute la Thaïlande', style: 'Collation traditionnelle',
    baseIngredients: ingredients(['feuilles de cha-phlu', 30, 'pièces'], ['citron vert avec peau', 180, 'g'], ['gingembre frais', 90, 'g'], ['échalotes', 140, 'g'], ['noix de coco grillée', 160, 'g'], ['sucre de palme', 120, 'g'], ['piments oiseaux frais', 18, 'g'], ['pulpe de tamarin', 55, 'g']),
    variants: makeVariants([
      ['thua-lisong', 'aux cacahuètes', 'ถั่วลิสง', 'thua lisong', 'cacahuètes grillées', 180, 'g', 'vegan', ['Arachides']],
      ['kung-haeng', 'aux crevettes séchées', 'กุ้งแห้ง', 'kung haeng', 'crevettes séchées', 140, 'g', 'pescetarian', ['Crustacés']],
      ['pla-haeng', 'au poisson séché', 'ปลาแห้ง', 'pla haeng', 'poisson séché émietté', 140, 'g', 'pescetarian', ['Poisson']],
      ['met-mamuang', 'aux noix de cajou', 'เม็ดมะม่วง', 'met mamuang', 'noix de cajou grillées', 180, 'g', 'vegan', ['Fruits à coque']],
      ['taohu', 'au tofu croustillant', 'เต้าหู้กรอบ', 'taohu krop', 'tofu croustillant', 240, 'g', 'vegan', ['Soja']],
      ['het-hom', 'aux shiitakés', 'เห็ดหอม', 'het hom', 'shiitakés rôtis'],
      ['som-o', 'au pomelo', 'ส้มโอ', 'som o', 'chair de pomelo'],
      ['mamuang-dip', 'à la mangue verte', 'มะม่วงดิบ', 'mamuang dip', 'mangue verte'],
      ['maphrao-on', 'à la jeune noix de coco', 'มะพร้าวอ่อน', 'maphrao on', 'chair de jeune noix de coco'],
      ['dok-mai', 'aux fleurs comestibles', 'ดอกไม้กินได้', 'dok mai kin dai', 'fleurs comestibles thaïes', 80, 'g'],
    ]),
    preparation: 'Laver et sécher les feuilles, puis couper citron, gingembre et échalotes en dés assez petits pour une seule bouchée.',
    cooking: 'Réduire le sucre de palme avec un peu d’eau et les assaisonnements jusqu’à obtenir une sauce épaisse et brillante.',
    service: 'Disposer chaque élément séparément et laisser chacun plier une feuille autour de la garniture avec une goutte de sauce.',
    prepTime: 32, cookTime: 10, difficulty: 'Facile', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: [], calories: 150, protein: 3, batchable: true,
    tip: 'Coupez tous les éléments à la même petite taille pour ressentir chaque saveur sans qu’une seule domine.',
    storage: 'Garder les éléments séparés au frais pendant deux jours et les feuilles sèches dans un linge humide.',
    palette: ['#3F7D51', '#C69247'],
  },
  {
    key: 'snack-khanom-bueang',
    title: 'Khanom bueang croustillant', nativeTitle: 'ขนมเบื้อง', romanizedTitle: 'khanom bueang',
    description: 'Une très fine crêpe de riz devient croustillante sur la plaque avant de recevoir une mousse légère et une garniture sucrée ou salée.',
    culturalNote: 'Ces petites crêpes pliées sont reconnaissables aux fils dorés ou à la noix de coco; elles exigent un geste rapide sur une plaque sèche.',
    category: 'Crêpes fines', region: 'Thaïlande centrale', style: 'Cuisine de rue',
    baseIngredients: ingredients(['farine de riz', 190, 'g'], ['farine de haricot mungo', 55, 'g'], ['sucre de palme', 70, 'g'], ['eau de chaux claire', 260, 'ml'], ['blancs d’œuf', 4, 'pièces'], ['sucre', 120, 'g']),
    variants: makeVariants([
      ['foi-thong', 'aux fils d’or foi thong', 'ฝอยทอง', 'foi thong', 'foi thong', 240, 'g', 'vegetarian', ['Œuf']],
      ['maphrao', 'à la noix de coco sucrée', 'มะพร้าวหวาน', 'maphrao wan', 'noix de coco sucrée', 260, 'g', 'vegetarian', ['Œuf']],
      ['kung', 'aux crevettes et coco', 'หน้ากุ้ง', 'na kung', 'crevettes hachées', 240, 'g', 'pescetarian', ['Œuf', 'Crustacés']],
      ['khem', 'salé au poivre et coriandre', 'หน้าเค็ม', 'na khem', 'coco salée à la coriandre', 260, 'g', 'vegetarian', ['Œuf']],
      ['thua', 'aux haricots mungo', 'หน้าถั่ว', 'na thua', 'pâte de haricots mungo', 260, 'g', 'vegetarian', ['Œuf']],
      ['nga-dam', 'au sésame noir', 'งาดำ', 'nga dam', 'pâte de sésame noir', 100, 'g', 'vegetarian', ['Œuf', 'Sésame']],
      ['bai-toei', 'au pandan', 'ใบเตย', 'bai toei', 'crème de pandan', 260, 'g', 'vegetarian', ['Œuf']],
      ['cha-thai', 'au thé thaï', 'ชาไทย', 'cha thai', 'crème au thé thaï', 260, 'g', 'vegetarian', ['Œuf']],
      ['khao-phot', 'au maïs doux', 'ข้าวโพด', 'khao phot', 'maïs doux', 260, 'g', 'vegetarian', ['Œuf']],
      ['ruam-rot', 'aux deux garnitures', 'สองหน้า', 'song na', 'garnitures sucrée et salée', 280, 'g', 'pescetarian', ['Œuf', 'Crustacés']],
    ], 'vegetarian'),
    preparation: 'Mélanger les farines avec le liquide jusqu’à une pâte fluide et monter les blancs avec le sucre en mousse ferme.',
    cooking: 'Étaler un disque presque transparent sur la plaque chaude, ajouter une fine couche de mousse puis la garniture choisie.',
    service: 'Attendre que les bords brunissent, replier la crêpe sans l’écraser et la laisser refroidir sur une grille.',
    prepTime: 30, cookTime: 22, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegetarian', allergens: ['Œuf'], calories: 165, protein: 4, batchable: false,
    tip: 'Une couche de pâte presque translucide est essentielle pour obtenir le craquant caractéristique après refroidissement.',
    storage: 'Conserver quelques heures dans une boîte non hermétique; l’humidité ramollit rapidement les crêpes.',
    palette: ['#E6A840', '#7B3D2D'],
  },
  {
    key: 'snack-roti-thai',
    title: 'Roti thaï à la plaque', nativeTitle: 'โรตี', romanizedTitle: 'roti thai',
    description: 'Une pâte très fine est étirée sur la plaque chaude, repliée autour d’une garniture puis découpée en bouchées croustillantes.',
    culturalNote: 'Très présent dans les rues du Sud et les marchés du soir, le roti reflète les influences musulmanes intégrées au paysage culinaire thaï.',
    category: 'Pains de rue', region: 'Sud et toute la Thaïlande', style: 'Cuisine de rue',
    baseIngredients: ingredients(['farine de blé', 420, 'g'], ['eau', 190, 'ml'], ['lait concentré non sucré', 70, 'ml'], ['huile de riz', 80, 'ml'], ['sucre', 45, 'g'], ['sel fin', 4, 'g']),
    variants: makeVariants([
      ['kluai', 'à la banane', 'โรตีกล้วย', 'roti kluai', 'bananes namwa', 420, 'g', 'vegetarian', ['Gluten', 'Lait']],
      ['khai', 'à l’œuf', 'โรตีใส่ไข่', 'roti sai khai', 'œufs', 4, 'pièces', 'vegetarian', ['Gluten', 'Lait', 'Œuf']],
      ['kluai-khai', 'à la banane et à l’œuf', 'โรตีกล้วยไข่', 'roti kluai khai', 'banane et œufs', 460, 'g', 'vegetarian', ['Gluten', 'Lait', 'Œuf']],
      ['maphrao', 'à la noix de coco', 'โรตีมะพร้าว', 'roti maphrao', 'noix de coco râpée', 260, 'g', 'vegetarian', ['Gluten', 'Lait']],
      ['foi-thong', 'aux fils d’or', 'โรตีฝอยทอง', 'roti foi thong', 'foi thong', 260, 'g', 'vegetarian', ['Gluten', 'Lait', 'Œuf']],
      ['cha-thai', 'au thé thaï', 'โรตีชาไทย', 'roti cha thai', 'crème au thé thaï', 280, 'g', 'vegetarian', ['Gluten', 'Lait']],
      ['bai-toei', 'à la crème de pandan', 'โรตีสังขยา', 'roti sangkhaya', 'crème de pandan', 280, 'g', 'vegetarian', ['Gluten', 'Lait', 'Œuf']],
      ['chokolaet', 'au chocolat', 'โรตีช็อกโกแลต', 'roti chokolaet', 'chocolat noir', 220, 'g', 'vegetarian', ['Gluten', 'Lait']],
      ['khao-phot', 'au maïs doux', 'โรตีข้าวโพด', 'roti khao phot', 'maïs doux', 300, 'g', 'vegetarian', ['Gluten', 'Lait']],
      ['mataba-phak', 'salé façon mataba', 'มะตะบะผัก', 'mataba phak', 'légumes épicés', 380, 'g', 'vegetarian', ['Gluten', 'Lait']],
    ], 'vegetarian'),
    preparation: 'Pétrir une pâte souple, la diviser en boules huilées puis les laisser détendre au moins deux heures sous film.',
    cooking: 'Étirer une boule jusqu’à transparence, la poser sur la plaque huilée, garnir puis replier en carré et dorer les deux faces.',
    service: 'Égoutter brièvement, découper en petites bouchées et ajouter les condiments choisis seulement au moment de servir.',
    prepTime: 25, cookTime: 12, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegetarian', allergens: ['Gluten', 'Lait'], calories: 235, protein: 5, batchable: false,
    tip: 'Le long repos permet d’étirer la pâte très finement sans la déchirer ni la faire revenir sur elle-même.',
    storage: 'Conserver la pâte crue huilée deux jours au frais; un roti cuit est meilleur immédiatement.',
    palette: ['#D69138', '#563C2E'],
  },
  {
    key: 'snack-kluai-khaek',
    title: 'Beignets thaïs croustillants', nativeTitle: 'กล้วยแขก', romanizedTitle: 'kluai khaek',
    description: 'Des fruits ou tubercules sont enrobés d’une pâte de riz au sésame et à la noix de coco puis frits jusqu’à devenir très croustillants.',
    culturalNote: 'La banane frite reste la forme la plus connue, mais les vendeurs proposent souvent taro et patate douce dans la même pâte parfumée.',
    category: 'Fritures sucrées', region: 'Toute la Thaïlande', style: 'Cuisine de rue',
    baseIngredients: ingredients(['farine de riz', 210, 'g'], ['noix de coco râpée', 120, 'g'], ['graines de sésame', 35, 'g'], ['sucre', 55, 'g'], ['eau de chaux claire', 260, 'ml'], ['huile de riz', 800, 'ml']),
    variants: makeVariants([
      ['kluai-namwa', 'à la banane namwa', 'กล้วยน้ำว้าทอด', 'kluai namwa thot', 'bananes namwa', 700, 'g', 'vegan', ['Sésame']],
      ['man-thet', 'à la patate douce', 'มันทอด', 'man thot', 'patate douce', 700, 'g', 'vegan', ['Sésame']],
      ['phueak', 'au taro', 'เผือกทอด', 'phueak thot', 'taro', 700, 'g', 'vegan', ['Sésame']],
      ['fak-thong', 'à la courge', 'ฟักทองทอด', 'fak thong thot', 'courge', 700, 'g', 'vegan', ['Sésame']],
      ['khanun', 'au jacquier mûr', 'ขนุนทอด', 'khanun thot', 'jacquier mûr', 620, 'g', 'vegan', ['Sésame']],
      ['sapparot', 'à l’ananas', 'สับปะรดทอด', 'sapparot thot', 'ananas', 650, 'g', 'vegan', ['Sésame']],
      ['maphrao-on', 'à la jeune noix de coco', 'มะพร้าวอ่อนทอด', 'maphrao on thot', 'chair de jeune noix de coco', 560, 'g', 'vegan', ['Sésame']],
      ['khao-phot', 'au maïs doux', 'ข้าวโพดทอด', 'khao phot thot', 'maïs doux', 620, 'g', 'vegan', ['Sésame']],
      ['man-muang', 'à la patate douce violette', 'มันม่วงทอด', 'man muang thot', 'patate douce violette', 700, 'g', 'vegan', ['Sésame']],
      ['ruam', 'au trio banane, taro et patate', 'รวมสามอย่าง', 'ruam sam yang', 'banane, taro et patate douce', 760, 'g', 'vegan', ['Sésame']],
    ]),
    preparation: 'Tailler la garniture en tranches régulières et mélanger farine, coco, sésame, sucre et eau en pâte épaisse.',
    cooking: 'Enrober les morceaux et les frire par petites quantités jusqu’à ce que les bulles diminuent et la croûte soit dorée.',
    service: 'Égoutter sur une grille, laisser la vapeur s’échapper deux minutes puis servir sans couvrir pour préserver le croustillant.',
    prepTime: 18, cookTime: 20, difficulty: 'Facile', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: ['Sésame'], calories: 240, protein: 3, batchable: false,
    tip: 'L’eau de chaux alimentaire et une huile à température stable donnent une croûte légère qui reste nette.',
    storage: 'À manger le jour même; réchauffer quelques minutes au four très chaud sans couvrir.',
    palette: ['#E0A241', '#7A4C30'],
  },
  {
    key: 'snack-luk-chin-ping',
    title: 'Luk chin ping en brochettes', nativeTitle: 'ลูกชิ้นปิ้ง', romanizedTitle: 'luk chin ping',
    description: 'Des boulettes élastiques sont grillées sur des brochettes, laquées de sauce pimentée et servies avec du chou ou du concombre frais.',
    culturalNote: 'Faciles à manger debout, les luk chin ping sont omniprésents près des marchés, écoles et gares, avec une sauce propre à chaque vendeur.',
    category: 'Boulettes grillées', region: 'Toute la Thaïlande', style: 'Cuisine de rue',
    baseIngredients: ingredients(['fécule de tapioca', 85, 'g'], ['ail', 28, 'g'], ['poivre blanc', 5, 'g'], ['sel fin', 12, 'g'], ['sauce pimentée thaïe', 180, 'ml'], ['sucre de palme', 55, 'g'], ['chou blanc', 320, 'g']),
    variants: makeVariants([
      ['mu', 'au porc', 'ลูกชิ้นหมู', 'luk chin mu', 'porc maigre haché', 650, 'g', 'omnivore'],
      ['nuea', 'au bœuf', 'ลูกชิ้นเนื้อ', 'luk chin nuea', 'bœuf maigre haché', 650, 'g', 'omnivore'],
      ['kai', 'au poulet', 'ลูกชิ้นไก่', 'luk chin kai', 'poulet haché', 650, 'g', 'omnivore'],
      ['pla', 'au poisson', 'ลูกชิ้นปลา', 'luk chin pla', 'chair de poisson', 650, 'g', 'pescetarian', ['Poisson']],
      ['kung', 'aux crevettes', 'ลูกชิ้นกุ้ง', 'luk chin kung', 'crevettes hachées', 620, 'g', 'pescetarian', ['Crustacés']],
      ['pla-muek', 'au calamar', 'ลูกชิ้นปลาหมึก', 'luk chin pla muek', 'calamar haché', 620, 'g', 'pescetarian', ['Mollusques']],
      ['thale', 'aux fruits de mer', 'ลูกชิ้นทะเล', 'luk chin thale', 'fruits de mer hachés', 650, 'g', 'pescetarian', ['Crustacés', 'Mollusques']],
      ['taohu', 'au tofu', 'ลูกชิ้นเต้าหู้', 'luk chin taohu', 'tofu ferme', 620, 'g', 'vegan', ['Soja']],
      ['het', 'aux champignons', 'ลูกชิ้นเห็ด', 'luk chin het', 'champignons hachés', 620, 'g'],
      ['phak', 'aux légumes', 'ลูกชิ้นผัก', 'luk chin phak', 'légumes thaïs hachés', 650, 'g'],
    ]),
    preparation: 'Mixer la garniture très froide avec tapioca, ail et poivre jusqu’à une farce collante, puis former de petites boulettes.',
    cooking: 'Pocher les boulettes sans forte ébullition, les refroidir, les enfiler puis les griller en les laquant plusieurs fois.',
    service: 'Faire réduire la sauce pimentée avec le sucre et présenter les brochettes chaudes avec beaucoup de légumes croquants.',
    prepTime: 30, cookTime: 18, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: [], calories: 190, protein: 9, batchable: true,
    tip: 'Gardez la farce et le bol très froids pendant le mixage pour obtenir des boulettes souples plutôt que friables.',
    storage: 'Réfrigérer les boulettes pochées trois jours ou les congeler un mois avant de les griller.',
    palette: ['#B95E3E', '#3E6547'],
  },
  {
    key: 'snack-khanom-pang-ping',
    title: 'Khanom pang ping grillé', nativeTitle: 'ขนมปังปิ้ง', romanizedTitle: 'khanom pang ping',
    description: 'D’épaisses tranches de pain sont grillées jusqu’à devenir dorées dehors et tendres dedans, puis nappées d’une garniture généreuse.',
    culturalNote: 'Le toast grillé accompagne les boissons chaudes dans les cafés et stands du soir; les parfums pandan et lait concentré sont des classiques.',
    category: 'Toasts thaïs', region: 'Bangkok et toute la Thaïlande', style: 'Café populaire',
    baseIngredients: ingredients(['pain de mie épais', 12, 'tranches'], ['beurre', 90, 'g'], ['lait concentré sucré', 140, 'ml'], ['lait concentré non sucré', 80, 'ml'], ['sucre', 35, 'g'], ['sel fin', 2, 'g']),
    variants: makeVariants([
      ['nom-khon', 'au lait concentré', 'นมข้น', 'nom khon', 'lait concentré sucré', 180, 'ml', 'vegetarian', ['Gluten', 'Lait']],
      ['sangkhaya', 'à la crème de pandan', 'สังขยาใบเตย', 'sangkhaya bai toei', 'crème de pandan', 320, 'g', 'vegetarian', ['Gluten', 'Lait', 'Œuf']],
      ['cha-thai', 'à la crème de thé thaï', 'ชาไทย', 'cha thai', 'crème de thé thaï', 320, 'g', 'vegetarian', ['Gluten', 'Lait']],
      ['ovaltine', 'au cacao malté', 'โอวัลติน', 'owantin', 'poudre de cacao malté', 100, 'g', 'vegetarian', ['Gluten', 'Lait']],
      ['nam-tan', 'au beurre et sucre', 'เนยน้ำตาล', 'noei nam tan', 'sucre blond', 120, 'g', 'vegetarian', ['Gluten', 'Lait']],
      ['maphrao', 'à la noix de coco', 'มะพร้าว', 'maphrao', 'noix de coco râpée', 260, 'g', 'vegetarian', ['Gluten', 'Lait']],
      ['kluai', 'à la banane', 'กล้วย', 'kluai', 'bananes mûres', 420, 'g', 'vegetarian', ['Gluten', 'Lait']],
      ['thua-dam', 'à la pâte de haricots noirs', 'ถั่วดำ', 'thua dam', 'pâte de haricots noirs', 300, 'g', 'vegetarian', ['Gluten', 'Lait']],
      ['khao-phot', 'au maïs doux', 'ข้าวโพด', 'khao phot', 'maïs doux', 300, 'g', 'vegetarian', ['Gluten', 'Lait']],
      ['phrik-phao', 'salé au chili jam', 'น้ำพริกเผา', 'nam phrik phao', 'confit de piment thaï', 180, 'g', 'pescetarian', ['Gluten', 'Lait', 'Crustacés']],
    ], 'vegetarian'),
    preparation: 'Mélanger beurre et sel, préparer la garniture choisie puis laisser le pain à découvert quelques minutes pour sécher sa surface.',
    cooking: 'Beurrer les deux faces et griller à chaleur moyenne en pressant légèrement jusqu’à une croûte brune et un centre chaud.',
    service: 'Découper chaque tranche en cubes, ajouter la garniture et un filet de lait concentré juste avant de servir.',
    prepTime: 15, cookTime: 12, difficulty: 'Très facile', budget: 'Petit', season: 'Toute l’année', diet: 'vegetarian', allergens: ['Gluten', 'Lait'], calories: 220, protein: 6, batchable: false,
    tip: 'Une chaleur moyenne colore le beurre sans brûler le sucre ni dessécher le cœur du pain.',
    storage: 'Préparer les garnitures deux jours à l’avance mais griller le pain uniquement au moment de le manger.',
    palette: ['#C9823A', '#6D4632'],
  },
  {
    key: 'snack-khao-tang',
    title: 'Khao tang croustillant', nativeTitle: 'ข้าวตัง', romanizedTitle: 'khao tang',
    description: 'Des galettes de riz séchées puis frites deviennent aérées et croustillantes, prêtes à recevoir une sauce ou une garniture parfumée.',
    culturalNote: 'Le khao tang valorise traditionnellement la croûte de riz attachée au fond de la marmite; il est aujourd’hui façonné en disques réguliers.',
    category: 'Galettes de riz', region: 'Thaïlande centrale', style: 'Collation traditionnelle',
    baseIngredients: ingredients(['riz jasmin cuit', 720, 'g'], ['farine de riz', 75, 'g'], ['graines de sésame', 28, 'g'], ['huile de riz', 750, 'ml'], ['sucre de palme', 45, 'g'], ['feuilles de coriandre', 35, 'g']),
    variants: makeVariants([
      ['na-tang-mu-kung', 'à la sauce na tang traditionnelle', 'หน้าตั้งหมูกุ้ง', 'na tang mu kung', 'sauce coco au porc, crevettes, cacahuètes et sauce de poisson', 520, 'g', 'omnivore', ['Sésame', 'Arachides', 'Crustacés', 'Poisson']],
      ['na-tang-kung', 'à la sauce na tang aux crevettes', 'หน้าตั้งกุ้ง', 'na tang kung', 'sauce coco aux crevettes et cacahuètes', 460, 'g', 'pescetarian', ['Sésame', 'Arachides', 'Crustacés']],
      ['moo-yong', 'au porc effiloché', 'หมูหยอง', 'mu yong', 'porc séché effiloché', 260, 'g', 'omnivore', ['Sésame']],
      ['kung-haeng', 'aux crevettes séchées', 'กุ้งแห้ง', 'kung haeng', 'crevettes séchées', 220, 'g', 'pescetarian', ['Sésame', 'Crustacés']],
      ['nam-phrik-phao', 'au confit de piment', 'น้ำพริกเผา', 'nam phrik phao', 'confit de piment aux crevettes séchées', 180, 'g', 'pescetarian', ['Sésame', 'Crustacés']],
      ['taohu', 'à la sauce au tofu', 'เต้าหู้', 'taohu', 'tofu émietté', 420, 'g', 'vegan', ['Sésame', 'Soja']],
      ['het', 'aux champignons', 'เห็ด', 'het', 'champignons hachés', 420, 'g', 'vegan', ['Sésame']],
      ['maphrao', 'à la noix de coco épicée', 'มะพร้าว', 'maphrao', 'noix de coco épicée', 320, 'g', 'vegan', ['Sésame']],
      ['bai-toei', 'sucré au pandan', 'ใบเตย', 'bai toei', 'sirop de pandan', 180, 'ml', 'vegan', ['Sésame']],
      ['nam-tan-oi', 'au sucre de canne', 'น้ำตาลอ้อย', 'nam tan oi', 'sirop de sucre de canne', 180, 'ml', 'vegan', ['Sésame']],
    ]),
    preparation: 'Écraser le riz avec la farine, former des disques minces, les parsemer de sésame puis les sécher jusqu’à fermeté complète.',
    cooking: 'Frire les galettes une à une dans une huile chaude jusqu’à gonflement, puis préparer séparément la garniture choisie.',
    service: 'Égoutter sur une grille et garnir seulement au dernier moment afin que chaque galette reste sèche et sonore.',
    prepTime: 28, cookTime: 18, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: ['Sésame'], calories: 210, protein: 4, batchable: true,
    tip: 'Le séchage doit être total avant la friture; la moindre humidité empêche la galette de gonfler correctement.',
    storage: 'Conserver les galettes non garnies une semaine dans une boîte sèche et les sauces trois jours au frais.',
    palette: ['#D9AF5E', '#704A32'],
  },
]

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

const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const buildRecipe = (family: SnackFamily, variant: SnackVariant, familyIndex: number, variantIndex: number): Recipe => {
  const number = 601 + familyIndex * 10 + variantIndex
  const title = `${family.title} — ${variant.title}`
  const prepTime = family.prepTime + (variantIndex % 3) * 2

  return {
    id: `th-${String(number).padStart(3, '0')}-${family.key}-${variant.key}`,
    slug: `th-${slugify(title)}`,
    country: 'TH',
    region: family.region,
    style: family.style,
    role: 'Goûter',
    familyKey: `th-${family.key}`,
    title,
    nativeTitle: `${family.nativeTitle} · ${variant.nativeTitle}`,
    romanizedTitle: `${family.romanizedTitle} — ${variant.romanizedTitle}`,
    description: `${family.description} La version ${variant.title} adapte la garniture tout en conservant le geste et le contraste propres à cette collation.`,
    culturalNote: family.culturalNote,
    category: family.category,
    mealTypes: ['snack'],
    prepTime,
    cookTime: family.cookTime,
    totalTime: prepTime + family.cookTime,
    difficulty: family.difficulty,
    budget: family.budget,
    servings: 6,
    ingredients: [...family.baseIngredients, { ...variant.ingredient }].map((ingredient) => ({ ...ingredient })),
    steps: [
      `Peser tous les ingrédients et préparer ${variant.ingredient.item} en portions régulières avant de commencer.`,
      family.preparation,
      `Préparer ${variant.ingredient.item} selon sa nature puis l’intégrer au moment indiqué afin de préserver sa texture et son parfum.`,
      family.cooking,
      family.service,
    ],
    tags: unique(['Thaïlande', 'goûter', 'cuisine de rue', family.category.toLowerCase(), family.region, variant.ingredient.item.toLowerCase()]),
    dietary: dietaryLabels(family.diet, variant.diet),
    allergens: unique([...family.allergens, ...variant.allergens]),
    season: family.season,
    mainIngredient: variant.ingredient.item,
    calories: family.calories + (variantIndex % 5) * 16,
    protein: Math.max(1, family.protein + (variantIndex % 4)),
    familyScore: Math.round((4.8 - (variantIndex % 4) * 0.1) * 10) / 10,
    batchable: family.batchable,
    bentoSafe: family.batchable,
    leftoverFriendly: true,
    tip: family.tip,
    storage: family.storage,
    emoji: '🥥',
    palette: [...family.palette],
  }
}

export const thaiSnackRecipes: Recipe[] = families.flatMap((family, familyIndex) =>
  family.variants.map((variant, variantIndex) => buildRecipe(family, variant, familyIndex, variantIndex)),
)

export const thaiSnackPhotoQueries: Record<string, readonly string[]> = {
  'th-snack-khanom-krok': ['khanom krok Thai coconut pancakes', 'ขนมครก'],
  'th-snack-satay': ['Thai pork satay street food', 'หมูสะเต๊ะ'],
  'th-snack-thot-man': ['tod mun pla Thai fish cakes', 'ทอดมันปลา'],
  'th-snack-miang-kham': ['miang kham Thai leaf wraps', 'เมี่ยงคำ'],
  'th-snack-khanom-bueang': ['khanom buang Thai crispy crepe', 'ขนมเบื้อง'],
  'th-snack-roti-thai': ['Thai banana roti street food', 'โรตีกล้วย'],
  'th-snack-kluai-khaek': ['intitle:"Kluai thot"', 'Fried bananas Chiang Mai', 'Thai fried banana', 'kluai khaek Thai fried banana', 'กล้วยแขก'],
  'th-snack-luk-chin-ping': ['luk chin ping Thai meatball skewers', 'ลูกชิ้นปิ้ง'],
  'th-snack-khanom-pang-ping': ['Thai grilled toast khanom pang ping', 'ขนมปังปิ้ง'],
  'th-snack-khao-tang': ['intitle:"Rice cakes with pork"', 'intitle:"Garlic pork with rice crackers"', 'khao tang na tang Thai rice crackers', 'ข้าวตังหน้าตั้ง'],
}

const ids = thaiSnackRecipes.map((recipe) => recipe.id)
const uniqueFields = [
  ids,
  thaiSnackRecipes.map((recipe) => recipe.slug),
  thaiSnackRecipes.map((recipe) => recipe.title),
  thaiSnackRecipes.map((recipe) => recipe.nativeTitle),
  thaiSnackRecipes.map((recipe) => recipe.romanizedTitle),
]

if (families.length !== 10 || families.some((family) => family.variants.length !== 10) || thaiSnackRecipes.length !== 100) {
  throw new Error('Le catalogue thaïlandais de goûters doit contenir exactement 10 familles de 10 variantes.')
}

if (!ids.every((id, index) => id.startsWith(`th-${String(601 + index).padStart(3, '0')}-`))
  || uniqueFields.some((values) => new Set(values).size !== 100)) {
  throw new Error('Les goûters thaïlandais doivent utiliser la plage stable th-601 à th-700 sans doublon.')
}

if (thaiSnackRecipes.some((recipe) => recipe.country !== 'TH'
  || recipe.role !== 'Goûter'
  || recipe.mealTypes.join('|') !== 'snack'
  || recipe.description.length <= 80
  || recipe.culturalNote.length <= 80
  || recipe.ingredients.length < 6
  || recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0)
  || recipe.steps.length < 5
  || recipe.steps.some((step) => step.length <= 25))) {
  throw new Error('Une recette de goûter thaïlandais ne respecte pas les contraintes de contenu.')
}

const allergenMarkers: readonly [RegExp, string][] = [
  [/cacahuèt/i, 'Arachides'],
  [/sésame/i, 'Sésame'],
  [/tofu/i, 'Soja'],
  [/(?:crevette|crabe)/i, 'Crustacés'],
  [/(?:calamar|fruits de mer)/i, 'Mollusques'],
  [/(?:poisson|fish sauce|sauce de poisson)/i, 'Poisson'],
  [/(?:blanc d’œuf|blancs d’œuf|œuf entier|œufs|foi thong|sangkhaya)/i, 'Œuf'],
  [/(?:farine de blé|pain de mie)/i, 'Gluten'],
  [/(?:lait concentré|beurre)/i, 'Lait'],
]

if (thaiSnackRecipes.some((recipe) => {
  const ingredientText = recipe.ingredients.map((ingredient) => ingredient.item).join(' · ')
  return allergenMarkers.some(([marker, allergen]) => marker.test(ingredientText) && !recipe.allergens.includes(allergen))
})) {
  throw new Error('Un allergène explicite manque dans une recette de goûter thaïlandais.')
}

const animalIngredient = /(?:porc|bœuf|poulet|canard|crevette|crabe|poisson|calamar|fruits de mer)/i
const vegetarianIngredient = /(?:blanc d’œuf|blancs d’œuf|œuf entier|œufs|foi thong|sangkhaya|lait concentré|beurre)/i
if (thaiSnackRecipes.some((recipe) => {
  const ingredientText = recipe.ingredients.map((ingredient) => ingredient.item).join(' · ')
  return (animalIngredient.test(ingredientText)
      && (recipe.dietary.includes('Végétalien') || recipe.dietary.includes('Végétarien')))
    || (vegetarianIngredient.test(ingredientText) && recipe.dietary.includes('Végétalien'))
})) {
  throw new Error('Une étiquette de régime contredit les ingrédients d’un goûter thaïlandais.')
}

if (Object.keys(thaiSnackPhotoQueries).length !== 10
  || families.some((family) => !thaiSnackPhotoQueries[`th-${family.key}`])) {
  throw new Error('Chaque famille de goûters thaïlandais doit avoir une requête photo explicite.')
}
