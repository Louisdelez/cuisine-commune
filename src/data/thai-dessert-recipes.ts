import type { Ingredient, Recipe } from '../types'

type DietLevel = 'vegan' | 'vegetarian'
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

interface DessertVariant {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  ingredient: Ingredient
  diet: DietLevel
  allergens: string[]
}

interface DessertFamily {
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
  variants: readonly DessertVariant[]
  preparation: string
  cooking: string
  finishing: string
  prepTime: number
  cookTime: number
  difficulty: Recipe['difficulty']
  budget: Recipe['budget']
  season: Recipe['season']
  diet: DietLevel
  allergens: string[]
  calories: number
  protein: number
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

const makeVariants = (values: readonly VariantTuple[], defaultDiet: DietLevel = 'vegan'): DessertVariant[] =>
  values.map(([key, title, nativeTitle, romanizedTitle, item, quantity = 240, unit = 'g', diet = defaultDiet, allergens = []]) => ({
    key,
    title,
    nativeTitle,
    romanizedTitle,
    ingredient: { item, quantity, unit },
    diet,
    allergens: [...allergens],
  }))

const families: DessertFamily[] = [
  {
    key: 'dessert-khao-niao-mamuang',
    title: 'Khao niao mun au coco', nativeTitle: 'ข้าวเหนียวมูน', romanizedTitle: 'khao niao mun',
    description: 'Du riz gluant tiède absorbe une crème de coco légèrement salée avant de rencontrer un fruit mûr et une finition croquante.',
    culturalNote: 'Le khao niao mun désigne le riz gluant enrichi de coco; la mangue mûre en est l’accord le plus célèbre, tandis que le durian possède aussi une tradition bien établie.',
    category: 'Riz gluant et fruits', region: 'Thaïlande centrale', style: 'Dessert de marché',
    baseIngredients: ingredients(['riz gluant thaï', 420, 'g'], ['lait de coco', 520, 'ml'], ['sucre de palme', 95, 'g'], ['sel fin', 4, 'g'], ['feuilles de pandan', 3, 'pièces'], ['haricots mungo décortiqués', 45, 'g']),
    variants: makeVariants([
      ['nam-dok-mai', 'à la mangue nam dok mai', 'มะม่วงน้ำดอกไม้', 'mamuang nam dok mai', 'mangue nam dok mai'],
      ['ok-rong', 'à la mangue ok rong', 'มะม่วงอกร่อง', 'mamuang ok rong', 'mangue ok rong'],
      ['durian', 'au durian', 'ทุเรียน', 'thurian', 'chair de durian'],
      ['khanun', 'au jacquier', 'ขนุน', 'khanun', 'chair de jacquier'],
      ['lamyai', 'au longane', 'ลำไย', 'lamyai', 'longanes dénoyautés'],
      ['kluai-namwa', 'à la banane namwa', 'กล้วยน้ำว้า', 'kluai namwa', 'bananes namwa'],
      ['maphrao-on', 'à la jeune noix de coco', 'มะพร้าวอ่อน', 'maphrao on', 'chair de jeune noix de coco'],
      ['khao-niao-dam', 'au riz gluant noir', 'ข้าวเหนียวดำ', 'khao niao dam', 'riz gluant noir'],
      ['an-chan', 'bleu au pois papillon', 'ดอกอัญชัน', 'dok anchan', 'fleurs de pois papillon', 18, 'g'],
      ['bai-toei', 'vert au pandan', 'ใบเตย', 'bai toei', 'jus de pandan', 90, 'ml'],
    ]),
    preparation: 'Rincer puis tremper le riz gluant au moins quatre heures afin que chaque grain cuise uniformément.',
    cooking: 'Cuire le riz à la vapeur, chauffer coco, pandan, sucre et sel sans bouillir puis laisser le riz absorber cette crème.',
    finishing: 'Préparer la garniture selon sa nature, la disposer près du riz et terminer avec les haricots mungo grillés juste avant de servir.',
    prepTime: 25, cookTime: 32, difficulty: 'Facile', budget: 'Petit', season: 'Été', diet: 'vegan', allergens: [], calories: 295, protein: 5,
    tip: 'Versez la crème sur le riz encore chaud et laissez-le couvert vingt minutes pour conserver des grains tendres mais distincts.',
    storage: 'Conserver séparément riz et fruit au réfrigérateur pendant 24 heures; ramener le riz à température douce avant le service.',
    palette: ['#F3C44E', '#24634E'],
  },
  {
    key: 'dessert-bua-loi',
    title: 'Bua loi dans la crème de coco', nativeTitle: 'บัวลอย', romanizedTitle: 'bua loi',
    description: 'De petites perles de farine de riz gluant sont pochées puis servies dans une crème de coco parfumée, douce et légèrement salée.',
    culturalNote: 'Le nom évoque des lotus flottants. Les boulettes sont souvent colorées naturellement avec pandan, courge, taro ou pois papillon.',
    category: 'Perles de riz', region: 'Toute la Thaïlande', style: 'Dessert familial',
    baseIngredients: ingredients(['farine de riz gluant', 300, 'g'], ['lait de coco', 650, 'ml'], ['sucre de palme', 110, 'g'], ['sel fin', 4, 'g'], ['feuilles de pandan', 3, 'pièces'], ['eau tiède', 170, 'ml']),
    variants: makeVariants([
      ['fak-thong', 'à la courge', 'ฟักทอง', 'fak thong', 'purée de courge'],
      ['phueak', 'au taro', 'เผือก', 'phueak', 'taro cuit'],
      ['bai-toei', 'au pandan', 'ใบเตย', 'bai toei', 'jus de pandan', 90, 'ml'],
      ['an-chan', 'au pois papillon', 'ดอกอัญชัน', 'dok anchan', 'infusion de pois papillon', 90, 'ml'],
      ['nga-dam', 'au sésame noir', 'งาดำ', 'nga dam', 'pâte de sésame noir', 90, 'g', 'vegan', ['Sésame']],
      ['man-muang', 'à la patate douce violette', 'มันม่วง', 'man muang', 'patate douce violette'],
      ['maphrao-on', 'à la jeune noix de coco', 'มะพร้าวอ่อน', 'maphrao on', 'chair de jeune noix de coco'],
      ['khai-wan', 'avec œuf doux', 'ไข่หวาน', 'khai wan', 'œufs', 4, 'pièces', 'vegetarian', ['Œuf']],
      ['khing', 'au gingembre', 'ขิง', 'khing', 'gingembre frais', 55, 'g'],
      ['si-thammachat', 'aux quatre couleurs naturelles', 'สี่สีธรรมชาติ', 'si si thammachat', 'purées végétales assorties'],
    ]),
    preparation: 'Préparer la garniture selon sa nature, pétrir farine et eau, incorporer seulement les purées ou jus colorants puis rouler des perles régulières.',
    cooking: 'Pocher les perles jusqu’à ce qu’elles remontent, les rafraîchir puis chauffer doucement le lait de coco avec pandan, sucre et sel.',
    finishing: 'Réunir les perles et la crème seulement quelques minutes avant le service pour préserver leur texture souple.',
    prepTime: 32, cookTime: 18, difficulty: 'Facile', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: [], calories: 235, protein: 3,
    tip: 'Gardez les perles petites et de même diamètre : les plus grosses resteraient farineuses au centre.',
    storage: 'Réfrigérer au maximum 24 heures dans la crème; réchauffer très doucement avec un trait de lait de coco.',
    palette: ['#B889D6', '#286A57'],
  },
  {
    key: 'dessert-lod-chong',
    title: 'Lod chong au sirop de palme', nativeTitle: 'ลอดช่อง', romanizedTitle: 'lot chong',
    description: 'Des vermicelles moelleux parfumés au pandan glissent dans un lait de coco salé avec glace pilée et sirop de sucre de palme.',
    culturalNote: 'Les nouilles vertes sont pressées à travers un tamis, geste qui donne son nom au dessert et sa texture courte caractéristique.',
    category: 'Desserts glacés au coco', region: 'Thaïlande centrale', style: 'Cuisine de rue',
    baseIngredients: ingredients(['farine de riz', 180, 'g'], ['fécule de tapioca', 65, 'g'], ['jus de pandan', 260, 'ml'], ['lait de coco', 520, 'ml'], ['sucre de palme', 150, 'g'], ['glace pilée', 600, 'g']),
    variants: makeVariants([
      ['nam-tan-pip', 'classique au sucre de palme', 'น้ำตาลปี๊บ', 'nam tan pip', 'sirop de sucre de palme', 180, 'ml'],
      ['taeng-thai', 'au melon thaï', 'แตงไทย', 'taeng thai', 'melon thaï'],
      ['khanun', 'au jacquier', 'ขนุน', 'khanun', 'lamelles de jacquier'],
      ['maphrao-on', 'à la jeune noix de coco', 'มะพร้าวอ่อน', 'maphrao on', 'chair de jeune noix de coco'],
      ['khao-phot', 'au maïs doux', 'ข้าวโพด', 'khao phot', 'grains de maïs doux'],
      ['phueak', 'au taro', 'เผือก', 'phueak', 'dés de taro cuits'],
      ['saku', 'aux perles de tapioca', 'สาคู', 'saku', 'petites perles de tapioca'],
      ['khao-niao-dam', 'au riz gluant noir', 'ข้าวเหนียวดำ', 'khao niao dam', 'riz gluant noir cuit'],
      ['cha-thai', 'au thé thaï', 'ชาไทย', 'cha thai', 'infusion de thé thaï', 150, 'ml'],
      ['luk-chit', 'aux fruits de palmier', 'ลูกชิด', 'luk chit', 'fruits de palmier confits'],
    ]),
    preparation: 'Mélanger farines et jus de pandan, cuire en remuant jusqu’à obtenir une pâte translucide et très épaisse.',
    cooking: 'Presser la pâte chaude dans de l’eau glacée, égoutter les vermicelles puis fondre le sucre de palme séparément.',
    finishing: 'Répartir vermicelles, garniture et glace pilée, puis verser le lait de coco salé et le sirop au dernier instant.',
    prepTime: 28, cookTime: 20, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Été', diet: 'vegan', allergens: [], calories: 215, protein: 2,
    tip: 'La pâte doit devenir brillante avant le pressage; trop liquide, elle se dissout dans le bain glacé.',
    storage: 'Garder les éléments séparés au frais 24 heures et n’ajouter la glace pilée qu’au moment de servir.',
    palette: ['#63A76D', '#6B4936'],
  },
  {
    key: 'dessert-thap-thim-krop',
    title: 'Thap thim krop croquant', nativeTitle: 'ทับทิมกรอบ', romanizedTitle: 'thap thim krop',
    description: 'Des dés croquants enrobés de tapioca coloré ressemblent à des rubis et se dégustent avec lait de coco, sirop et glace.',
    culturalNote: 'Ce dessert joue sur l’illusion du rubis et le contraste des textures; la châtaigne d’eau doit rester très croquante sous son enveloppe tendre.',
    category: 'Perles et gelées', region: 'Thaïlande centrale', style: 'Dessert royal populaire',
    baseIngredients: ingredients(['châtaignes d’eau', 420, 'g'], ['fécule de tapioca', 170, 'g'], ['lait de coco', 520, 'ml'], ['sucre', 135, 'g'], ['sel fin', 3, 'g'], ['glace pilée', 500, 'g']),
    variants: makeVariants([
      ['daeng', 'aux rubis rouges', 'ทับทิมแดง', 'thap thim daeng', 'jus de betterave', 90, 'ml'],
      ['an-chan', 'aux perles bleues', 'อัญชัน', 'anchan', 'infusion de pois papillon', 90, 'ml'],
      ['bai-toei', 'aux perles de pandan', 'ใบเตย', 'bai toei', 'jus de pandan', 90, 'ml'],
      ['sam-si', 'aux trois couleurs', 'สามสี', 'sam si', 'colorants végétaux naturels', 90, 'ml'],
      ['khanun', 'au jacquier', 'ขนุน', 'khanun', 'lamelles de jacquier'],
      ['maphrao-on', 'à la jeune noix de coco', 'มะพร้าวอ่อน', 'maphrao on', 'chair de jeune noix de coco'],
      ['taeng-thai', 'au melon thaï', 'แตงไทย', 'taeng thai', 'dés de melon thaï'],
      ['khao-phot', 'au maïs doux', 'ข้าวโพด', 'khao phot', 'maïs doux cuit'],
      ['phueak', 'au taro', 'เผือก', 'phueak', 'dés de taro cuits'],
      ['som-o', 'au pomelo frais', 'ส้มโอ', 'som o', 'segments de pomelo'],
    ]),
    preparation: 'Tailler les châtaignes d’eau en petits cubes, les teinter avec la garniture choisie puis les enrober généreusement de tapioca.',
    cooking: 'Pocher les cubes par petites quantités jusqu’à transparence, les plonger dans l’eau glacée et préparer un sirop léger.',
    finishing: 'Servir les rubis égouttés sur glace pilée avec lait de coco salé, sirop et garniture fraîche.',
    prepTime: 35, cookTime: 16, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Été', diet: 'vegan', allergens: [], calories: 205, protein: 2,
    tip: 'Secouez chaque lot dans un tamis avant le pochage afin que les rubis ne collent pas les uns aux autres.',
    storage: 'Conserver les rubis dans un sirop léger pendant 24 heures; garder lait de coco et glace séparés.',
    palette: ['#D9536F', '#F3E6DC'],
  },
  {
    key: 'dessert-khanom-chan',
    title: 'Khanom chan en couches', nativeTitle: 'ขนมชั้น', romanizedTitle: 'khanom chan',
    description: 'Un gâteau vapeur souple alterne de fines couches colorées, parfumées au coco et détachables une à une avec les doigts.',
    culturalNote: 'Le khanom chan est associé aux cérémonies heureuses; ses couches régulières symbolisent traditionnellement une progression par degrés.',
    category: 'Gâteaux vapeur', region: 'Thaïlande centrale', style: 'Pâtisserie traditionnelle',
    baseIngredients: ingredients(['farine de tapioca', 250, 'g'], ['farine de riz', 70, 'g'], ['farine d’arrow-root', 45, 'g'], ['lait de coco', 650, 'ml'], ['sucre', 220, 'g'], ['huile de coco', 20, 'ml']),
    variants: makeVariants([
      ['bai-toei', 'vert au pandan', 'ใบเตย', 'bai toei', 'jus de pandan', 95, 'ml'],
      ['an-chan', 'bleu au pois papillon', 'ดอกอัญชัน', 'dok anchan', 'infusion de pois papillon', 95, 'ml'],
      ['cha-thai', 'au thé thaï', 'ชาไทย', 'cha thai', 'infusion de thé thaï', 95, 'ml'],
      ['kafae', 'au café thaï', 'กาแฟ', 'kafae', 'café thaï concentré', 75, 'ml'],
      ['krathip', 'blanc pur coco', 'กะทิ', 'kathi', 'crème de coco', 120, 'ml'],
      ['phueak', 'violet au taro', 'เผือก', 'phueak', 'purée de taro'],
      ['fak-thong', 'orange à la courge', 'ฟักทอง', 'fak thong', 'purée de courge'],
      ['man-muang', 'à la patate douce violette', 'มันม่วง', 'man muang', 'purée de patate douce violette'],
      ['krachiap', 'rose à la roselle', 'กระเจี๊ยบ', 'krachiap', 'infusion de roselle', 95, 'ml'],
      ['kao-chan', 'aux neuf couches', 'เก้าชั้น', 'kao chan', 'parfums naturels assortis'],
    ]),
    preparation: 'Dissoudre le sucre dans le lait de coco tiède, incorporer les farines tamisées puis diviser et parfumer la pâte.',
    cooking: 'Huiler le moule et cuire chaque fine couche à la vapeur avant d’ajouter la suivante, sans laisser tomber de condensation.',
    finishing: 'Refroidir complètement, démouler puis découper avec un couteau huilé pour révéler des couches nettes.',
    prepTime: 25, cookTime: 55, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: [], calories: 225, protein: 2,
    tip: 'Attendez que la surface soit prise mais encore collante avant de verser la couche suivante.',
    storage: 'Conserver deux jours à température fraîche dans une boîte hermétique; le réfrigérateur raffermit le tapioca.',
    palette: ['#71A97C', '#F3E8D3'],
  },
  {
    key: 'dessert-khanom-mo-kaeng',
    title: 'Khanom mo kaeng caramélisé', nativeTitle: 'ขนมหม้อแกง', romanizedTitle: 'khanom mo kaeng',
    description: 'Un flan thaï dense au lait de coco cuit jusqu’à former une surface brune, souvent relevée d’échalotes croustillantes.',
    culturalNote: 'Spécialité fortement associée à Phetchaburi, ce flan combine œufs, sucre de palme et coco dans une texture plus ferme qu’un custard européen.',
    category: 'Flans au coco', region: 'Phetchaburi', style: 'Pâtisserie régionale',
    baseIngredients: ingredients(['œufs de cane ou de poule', 6, 'pièces'], ['lait de coco', 520, 'ml'], ['sucre de palme', 190, 'g'], ['feuilles de pandan', 3, 'pièces'], ['échalotes', 100, 'g'], ['huile de coco', 35, 'ml']),
    variants: makeVariants([
      ['thua-khiao', 'aux haricots mungo', 'ถั่วเขียว', 'thua khiao', 'purée de haricots mungo', 320, 'g', 'vegetarian', ['Œuf']],
      ['phueak', 'au taro', 'เผือก', 'phueak', 'purée de taro', 320, 'g', 'vegetarian', ['Œuf']],
      ['fak-thong', 'à la courge', 'ฟักทอง', 'fak thong', 'purée de courge', 320, 'g', 'vegetarian', ['Œuf']],
      ['met-bua', 'aux graines de lotus', 'เม็ดบัว', 'met bua', 'graines de lotus cuites', 280, 'g', 'vegetarian', ['Œuf']],
      ['maphrao-on', 'à la jeune noix de coco', 'มะพร้าวอ่อน', 'maphrao on', 'chair de jeune noix de coco', 280, 'g', 'vegetarian', ['Œuf']],
      ['khao-niao-dam', 'au riz gluant noir', 'ข้าวเหนียวดำ', 'khao niao dam', 'riz gluant noir cuit', 300, 'g', 'vegetarian', ['Œuf']],
      ['nga-dam', 'au sésame noir', 'งาดำ', 'nga dam', 'pâte de sésame noir', 90, 'g', 'vegetarian', ['Œuf', 'Sésame']],
      ['cha-thai', 'au thé thaï', 'ชาไทย', 'cha thai', 'infusion de thé thaï', 100, 'ml', 'vegetarian', ['Œuf']],
      ['hom-daeng', 'aux échalotes croustillantes', 'หอมเจียว', 'hom chiao', 'échalotes croustillantes', 130, 'g', 'vegetarian', ['Œuf']],
      ['durian', 'au durian', 'ทุเรียน', 'thurian', 'chair de durian', 300, 'g', 'vegetarian', ['Œuf']],
    ], 'vegetarian'),
    preparation: 'Malaxer les œufs avec les feuilles de pandan pour les parfumer sans incorporer trop d’air, puis filtrer.',
    cooking: 'Mélanger avec coco, sucre et garniture, verser dans un plat bas puis cuire jusqu’à prise et coloration profonde.',
    finishing: 'Frire les échalotes à part, en parsemer le flan tiède et attendre le refroidissement avant de découper.',
    prepTime: 24, cookTime: 48, difficulty: 'Facile', budget: 'Petit', season: 'Toute l’année', diet: 'vegetarian', allergens: ['Œuf'], calories: 245, protein: 7,
    tip: 'Une cuisson modérée donne une tranche dense et lisse sans séparer le lait de coco.',
    storage: 'Réfrigérer jusqu’à trois jours dans une boîte fermée et laisser revenir dix minutes à température avant de servir.',
    palette: ['#B56B32', '#F0D6A1'],
  },
  {
    key: 'dessert-sangkhaya',
    title: 'Sangkhaya parfumée', nativeTitle: 'สังขยา', romanizedTitle: 'sangkhaya',
    description: 'Une crème thaïe aux œufs et au lait de coco est cuite doucement, servie dans une courge ou utilisée comme sauce onctueuse.',
    culturalNote: 'La sangkhaya accompagne le pain vapeur dans les cafés et remplit aussi une courge entière lors des repas familiaux et marchés.',
    category: 'Crèmes et custards', region: 'Toute la Thaïlande', style: 'Dessert familial',
    baseIngredients: ingredients(['œufs', 6, 'pièces'], ['lait de coco', 520, 'ml'], ['sucre de palme', 165, 'g'], ['feuilles de pandan', 5, 'pièces'], ['sel fin', 3, 'g'], ['fécule de tapioca', 22, 'g']),
    variants: makeVariants([
      ['fak-thong', 'dans une courge', 'สังขยาฟักทอง', 'sangkhaya fak thong', 'petite courge entière', 1200, 'g', 'vegetarian', ['Œuf']],
      ['bai-toei', 'verte au pandan', 'สังขยาใบเตย', 'sangkhaya bai toei', 'jus de pandan', 110, 'ml', 'vegetarian', ['Œuf']],
      ['cha-thai', 'au thé thaï', 'สังขยาชาไทย', 'sangkhaya cha thai', 'infusion de thé thaï', 110, 'ml', 'vegetarian', ['Œuf']],
      ['maphrao-on', 'à la jeune noix de coco', 'สังขยามะพร้าวอ่อน', 'sangkhaya maphrao on', 'chair de jeune noix de coco', 260, 'g', 'vegetarian', ['Œuf']],
      ['phueak', 'au taro', 'สังขยาเผือก', 'sangkhaya phueak', 'purée de taro', 280, 'g', 'vegetarian', ['Œuf']],
      ['khao-niao', 'sur riz gluant', 'ข้าวเหนียวสังขยา', 'khao niao sangkhaya', 'riz gluant cuit', 450, 'g', 'vegetarian', ['Œuf']],
      ['khanom-pang', 'avec pain vapeur', 'ขนมปังสังขยา', 'khanom pang sangkhaya', 'pain vapeur', 480, 'g', 'vegetarian', ['Œuf', 'Gluten']],
      ['kafae', 'au café thaï', 'สังขยากาแฟ', 'sangkhaya kafae', 'café thaï concentré', 90, 'ml', 'vegetarian', ['Œuf']],
      ['nga-dam', 'au sésame noir', 'สังขยางาดำ', 'sangkhaya nga dam', 'pâte de sésame noir', 85, 'g', 'vegetarian', ['Œuf', 'Sésame']],
      ['nam-tan-ma-phrao', 'au sucre de coco', 'สังขยาน้ำตาลมะพร้าว', 'sangkhaya nam tan maphrao', 'sucre de coco', 145, 'g', 'vegetarian', ['Œuf']],
    ], 'vegetarian'),
    preparation: 'Froisser le pandan dans les œufs et le sucre, ajouter le lait de coco puis filtrer pour obtenir une crème sans filaments.',
    cooking: 'Cuire à vapeur douce ou au bain-marie en remuant selon le contenant, jusqu’à ce que la crème nappe sans grainer.',
    finishing: 'Ajouter la garniture préparée et laisser la sangkhaya se raffermir légèrement avant de la trancher ou de la servir.',
    prepTime: 22, cookTime: 38, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegetarian', allergens: ['Œuf'], calories: 225, protein: 7,
    tip: 'Évitez toute ébullition : une chaleur douce préserve une crème soyeuse et un parfum net de pandan.',
    storage: 'Conserver deux jours au réfrigérateur, couvert au contact, et servir frais ou légèrement tiédi.',
    palette: ['#6C9D58', '#F0C76E'],
  },
  {
    key: 'dessert-buat-kathi',
    title: 'Fruits buat kathi au coco', nativeTitle: 'แกงบวด', romanizedTitle: 'kaeng buat',
    description: 'Des fruits ou tubercules sont mijotés dans un lait de coco sucré-salé jusqu’à devenir tendres sans perdre leur forme.',
    culturalNote: 'La famille des desserts buat chi et kaeng buat transforme les produits du jardin en douceurs simples où le lait de coco reste très présent.',
    category: 'Fruits au lait de coco', region: 'Toute la Thaïlande', style: 'Cuisine familiale',
    baseIngredients: ingredients(['lait de coco', 720, 'ml'], ['sucre de palme', 130, 'g'], ['sucre blanc', 45, 'g'], ['sel fin', 4, 'g'], ['feuilles de pandan', 3, 'pièces'], ['eau', 250, 'ml']),
    variants: makeVariants([
      ['kluai-buat-chi', 'aux bananes namwa', 'กล้วยบวชชี', 'kluai buat chi', 'bananes namwa', 700, 'g'],
      ['fak-thong', 'à la courge', 'แกงบวดฟักทอง', 'kaeng buat fak thong', 'courge', 700, 'g'],
      ['phueak', 'au taro', 'แกงบวดเผือก', 'kaeng buat phueak', 'taro', 650, 'g'],
      ['man-thet', 'à la patate douce', 'แกงบวดมันเทศ', 'kaeng buat man thet', 'patate douce', 700, 'g'],
      ['man-muang', 'à la patate douce violette', 'แกงบวดมันม่วง', 'kaeng buat man muang', 'patate douce violette', 700, 'g'],
      ['khanun', 'au jacquier mûr', 'แกงบวดขนุน', 'kaeng buat khanun', 'chair de jacquier mûr', 620, 'g'],
      ['khao-phot', 'au maïs doux', 'แกงบวดข้าวโพด', 'kaeng buat khao phot', 'maïs doux', 600, 'g'],
      ['maphrao-on', 'à la jeune noix de coco', 'มะพร้าวอ่อนกะทิ', 'maphrao on kathi', 'chair de jeune noix de coco', 560, 'g'],
      ['luk-tan', 'aux fruits du palmier', 'แกงบวดลูกตาล', 'kaeng buat luk tan', 'fruits du palmier', 600, 'g'],
      ['ruam-phueak-man', 'au trio de tubercules', 'เผือกมันรวม', 'phueak man ruam', 'taro et patates douces', 720, 'g'],
    ]),
    preparation: 'Éplucher et tailler la garniture en morceaux égaux, puis la rincer ou la précuire selon sa teneur en amidon.',
    cooking: 'Chauffer eau, pandan et sucres, cuire la garniture presque à cœur puis ajouter le lait de coco et le sel sans faire bouillir.',
    finishing: 'Laisser reposer dix minutes dans la casserole pour que les morceaux s’imprègnent avant de servir tiède.',
    prepTime: 18, cookTime: 25, difficulty: 'Très facile', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: [], calories: 210, protein: 3,
    tip: 'Ajoutez le lait de coco en fin de cuisson afin qu’il reste blanc, parfumé et homogène.',
    storage: 'Réfrigérer deux jours maximum et réchauffer à feu très doux sans ébullition.',
    palette: ['#E2A34E', '#F4E5C7'],
  },
  {
    key: 'dessert-ruam-mit',
    title: 'Ruam mit sur glace pilée', nativeTitle: 'รวมมิตร', romanizedTitle: 'ruam mit',
    description: 'Un bol frais réunit nouilles, gelées, fruits et graines dans un sirop léger avec lait de coco et glace finement pilée.',
    culturalNote: 'Son nom signifie littéralement réunion d’amis : la composition varie selon les marchands et rassemble plusieurs textures dans le même bol.',
    category: 'Coupes glacées', region: 'Toute la Thaïlande', style: 'Cuisine de rue',
    baseIngredients: ingredients(['lait de coco', 500, 'ml'], ['sirop de sucre', 240, 'ml'], ['glace pilée', 700, 'g'], ['gelée d’agar', 260, 'g'], ['perles de tapioca cuites', 240, 'g'], ['sel fin', 3, 'g']),
    variants: makeVariants([
      ['salim', 'aux nouilles salim', 'ซาหริ่ม', 'salim', 'nouilles salim colorées'],
      ['lot-chong', 'aux vermicelles lod chong', 'ลอดช่อง', 'lot chong', 'vermicelles de pandan'],
      ['thap-thim', 'aux rubis croquants', 'ทับทิมกรอบ', 'thap thim krop', 'rubis de châtaigne d’eau'],
      ['chao-kuai', 'à la gelée d’herbe', 'เฉาก๊วย', 'chao kuai', 'gelée d’herbe noire'],
      ['khanun', 'au jacquier', 'ขนุน', 'khanun', 'lamelles de jacquier'],
      ['luk-chit', 'aux fruits de palmier', 'ลูกชิด', 'luk chit', 'fruits de palmier confits'],
      ['maphrao-on', 'à la jeune noix de coco', 'มะพร้าวอ่อน', 'maphrao on', 'chair de jeune noix de coco'],
      ['thua-daeng', 'aux haricots rouges', 'ถั่วแดง', 'thua daeng', 'haricots rouges cuits'],
      ['khao-phot', 'au maïs doux', 'ข้าวโพด', 'khao phot', 'maïs doux cuit'],
      ['sip-yang', 'aux dix garnitures', 'สิบอย่าง', 'sip yang', 'garnitures thaïes assorties'],
    ]),
    preparation: 'Cuire et refroidir séparément gelées, perles et garniture afin que chaque élément garde sa couleur et sa texture.',
    cooking: 'Faire frémir le lait de coco avec le sel, préparer un sirop clair puis refroidir complètement les deux liquides.',
    finishing: 'Monter chaque bol sur une généreuse couche de glace pilée et verser sirop puis lait de coco juste avant dégustation.',
    prepTime: 35, cookTime: 18, difficulty: 'Facile', budget: 'Petit', season: 'Été', diet: 'vegan', allergens: [], calories: 190, protein: 2,
    tip: 'Égouttez chaque garniture avant le montage pour ne pas diluer le sirop et garder les couleurs distinctes.',
    storage: 'Conserver toutes les garnitures séparées jusqu’à deux jours; ne jamais stocker un bol déjà mélangé avec la glace.',
    palette: ['#D96F88', '#58A5A0'],
  },
  {
    key: 'dessert-thong-boran',
    title: 'Pâtisseries thong aux jaunes d’œuf', nativeTitle: 'ขนมตระกูลทอง', romanizedTitle: 'khanom trakun thong',
    description: 'Des jaunes d’œuf travaillés avec précision prennent différentes formes dorées avant d’être pochés ou cuits dans un sirop parfumé.',
    culturalNote: 'Les techniques aux jaunes d’œuf ont été adaptées à la cour d’Ayutthaya; les douceurs nommées thong, « or », portent aujourd’hui des souhaits de prospérité.',
    category: 'Pâtisserie auspicieuse', region: 'Thaïlande centrale', style: 'Cuisine de cérémonie',
    baseIngredients: ingredients(['jaunes d’œuf de cane', 12, 'pièces'], ['jaunes d’œuf de poule', 6, 'pièces'], ['sucre', 650, 'g'], ['eau de jasmin', 700, 'ml'], ['feuilles de pandan', 2, 'pièces'], ['sirop de glucose', 30, 'g']),
    variants: makeVariants([
      ['thong-yot', 'thong yot en gouttes', 'ทองหยอด', 'thong yot', 'farine de riz', 85, 'g', 'vegetarian', ['Œuf']],
      ['thong-yip', 'thong yip en fleurs', 'ทองหยิบ', 'thong yip', 'sirop parfumé au jasmin', 180, 'ml', 'vegetarian', ['Œuf']],
      ['foi-thong', 'foi thong en fils', 'ฝอยทอง', 'foi thong', 'eau de pandan', 90, 'ml', 'vegetarian', ['Œuf']],
      ['met-khanun', 'met khanun aux mungo', 'เม็ดขนุน', 'met khanun', 'pâte de haricots mungo', 360, 'g', 'vegetarian', ['Œuf']],
      ['thong-ek', 'thong ek sculpté', 'ทองเอก', 'thong ek', 'farine de blé', 120, 'g', 'vegetarian', ['Œuf', 'Gluten']],
      ['dara-thong', 'dara thong en couronne', 'ดาราทอง', 'dara thong', 'graines de pastèque', 90, 'g', 'vegetarian', ['Œuf']],
      ['foi-thong-krop', 'foi thong croustillant', 'ฝอยทองกรอบ', 'foi thong krop', 'farine de riz', 70, 'g', 'vegetarian', ['Œuf']],
      ['thong-ek-krachang', 'thong ek en motifs', 'ทองเอกกระจัง', 'thong ek krachang', 'farine de blé torréfiée', 120, 'g', 'vegetarian', ['Œuf', 'Gluten']],
      ['thong-yot-bai-toei', 'thong yot au pandan', 'ทองหยอดใบเตย', 'thong yot bai toei', 'jus de pandan', 90, 'ml', 'vegetarian', ['Œuf']],
      ['met-khanun-phueak', 'met khanun au taro', 'เม็ดขนุนเผือก', 'met khanun phueak', 'purée de taro', 320, 'g', 'vegetarian', ['Œuf']],
    ], 'vegetarian'),
    preparation: 'Filtrer les jaunes sans les faire mousser, préparer la garniture choisie et porter le sirop parfumé à une chaleur stable.',
    cooking: 'Façonner ou verser la préparation selon la forme traditionnelle, puis la cuire dans le sirop ou à chaleur douce jusqu’à prise.',
    finishing: 'Égoutter avec délicatesse, laisser refroidir sur un plateau huilé et présenter les pièces sans les empiler.',
    prepTime: 42, cookTime: 30, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année', diet: 'vegetarian', allergens: ['Œuf'], calories: 230, protein: 7,
    tip: 'Gardez le sirop juste frémissant : une ébullition forte casse les formes et ternit leur surface dorée.',
    storage: 'Conserver deux jours au réfrigérateur dans une boîte hermétique, en séparant les couches avec du papier cuisson.',
    palette: ['#DDA629', '#8A4F2A'],
  },
]

const slugify = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const buildRecipe = (family: DessertFamily, variant: DessertVariant, familyIndex: number, variantIndex: number): Recipe => {
  const number = 701 + familyIndex * 10 + variantIndex
  const title = `${family.title} — ${variant.title}`
  const diet: DietLevel = family.diet === 'vegetarian' || variant.diet === 'vegetarian' ? 'vegetarian' : 'vegan'

  return {
    id: `th-${String(number).padStart(3, '0')}-${family.key}-${variant.key}`,
    slug: `th-${slugify(title)}`,
    country: 'TH',
    region: family.region,
    style: family.style,
    role: 'Dessert',
    familyKey: `th-${family.key}`,
    title,
    nativeTitle: `${family.nativeTitle} · ${variant.nativeTitle}`,
    romanizedTitle: `${family.romanizedTitle} — ${variant.romanizedTitle}`,
    description: `${family.description} Cette interprétation met précisément en valeur ${variant.title}, préparé dans le respect de la texture du dessert.`,
    culturalNote: family.culturalNote,
    category: family.category,
    mealTypes: ['dessert'],
    prepTime: family.prepTime + (variantIndex % 3) * 2,
    cookTime: family.cookTime,
    totalTime: family.prepTime + (variantIndex % 3) * 2 + family.cookTime,
    difficulty: family.difficulty,
    budget: family.budget,
    servings: 6,
    ingredients: [...family.baseIngredients, { ...variant.ingredient }].map((ingredient) => ({ ...ingredient })),
    steps: [
      `Peser tous les ingrédients et préparer ${variant.ingredient.item} avant de commencer la recette.`,
      family.preparation,
      `Préparer ${variant.ingredient.item} selon sa nature puis l’intégrer au moment indiqué afin de préserver sa texture et son parfum.`,
      family.cooking,
      family.finishing,
    ],
    tags: unique(['Thaïlande', 'dessert', 'fait maison', family.category.toLowerCase(), family.style.toLowerCase(), variant.ingredient.item.toLowerCase()]),
    dietary: diet === 'vegan' ? ['Végétalien', 'Végétarien', 'Pescétarien'] : ['Végétarien', 'Pescétarien'],
    allergens: unique([...family.allergens, ...variant.allergens]),
    season: family.season,
    mainIngredient: variant.ingredient.item,
    calories: Math.min(620, family.calories + (variantIndex % 5) * 14),
    protein: family.protein + (variantIndex % 3),
    familyScore: Math.round((4.8 - (variantIndex % 4) * 0.1) * 10) / 10,
    batchable: true,
    bentoSafe: false,
    leftoverFriendly: true,
    tip: family.tip,
    storage: family.storage,
    emoji: '🥭',
    palette: [...family.palette],
  }
}

export const thaiDessertRecipes: Recipe[] = families.flatMap((family, familyIndex) =>
  family.variants.map((variant, variantIndex) => buildRecipe(family, variant, familyIndex, variantIndex)),
)

export const thaiDessertPhotoQueries: Record<string, readonly string[]> = {
  'th-dessert-khao-niao-mamuang': ['khao niao mamuang Thai mango sticky rice', 'ข้าวเหนียวมะม่วง'],
  'th-dessert-bua-loi': ['bua loi Thai dessert coconut', 'บัวลอย'],
  'th-dessert-lod-chong': ['lod chong Thai dessert', 'ลอดช่อง'],
  'th-dessert-thap-thim-krop': ['tub tim grob Thai dessert', 'ทับทิมกรอบ'],
  'th-dessert-khanom-chan': ['khanom chan Thai layer cake', 'ขนมชั้น'],
  'th-dessert-khanom-mo-kaeng': ['khanom mo kaeng Thai dessert', 'ขนมหม้อแกง'],
  'th-dessert-sangkhaya': ['Thai sangkhaya pandan custard', 'สังขยา'],
  'th-dessert-buat-kathi': ['kluai buat chi banana coconut milk', 'แกงบวด'],
  'th-dessert-ruam-mit': ['intitle:"Lod Chong Singapore"', 'ruam mit Thai dessert', 'รวมมิตร ของหวาน'],
  'th-dessert-thong-boran': ['thong yip thong yot foi thong Thai desserts', 'ขนมตระกูลทอง'],
}

if (families.length !== 10 || families.some((family) => family.variants.length !== 10) || thaiDessertRecipes.length !== 100) {
  throw new Error('Le catalogue thaïlandais de desserts doit contenir exactement 10 familles de 10 variantes.')
}

const dessertIds = thaiDessertRecipes.map((recipe) => recipe.id)
const uniqueFields = [
  dessertIds,
  thaiDessertRecipes.map((recipe) => recipe.slug),
  thaiDessertRecipes.map((recipe) => recipe.title),
  thaiDessertRecipes.map((recipe) => recipe.nativeTitle),
  thaiDessertRecipes.map((recipe) => recipe.romanizedTitle),
]

if (!dessertIds.every((id, index) => id.startsWith(`th-${String(701 + index).padStart(3, '0')}-`))
  || uniqueFields.some((values) => new Set(values).size !== 100)) {
  throw new Error('Les desserts thaïlandais doivent utiliser la plage stable th-701 à th-800 sans doublon.')
}

if (thaiDessertRecipes.some((recipe) => recipe.country !== 'TH'
  || recipe.role !== 'Dessert'
  || recipe.mealTypes.length !== 1
  || recipe.mealTypes[0] !== 'dessert'
  || recipe.description.length <= 80
  || recipe.culturalNote.length <= 80
  || recipe.ingredients.length < 6
  || recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0)
  || recipe.steps.length < 5
  || recipe.steps.some((step) => step.length <= 25))) {
  throw new Error('Une recette de dessert thaïlandais ne respecte pas les contraintes de contenu.')
}

const photoFamilyKeys = Object.keys(thaiDessertPhotoQueries)
if (photoFamilyKeys.length !== 10
  || families.some((family) => !thaiDessertPhotoQueries[`th-${family.key}`])) {
  throw new Error('Chaque famille de desserts thaïlandais doit avoir une requête photo explicite.')
}
