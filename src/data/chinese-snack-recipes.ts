import type { Ingredient, Recipe } from '../types'

type Diet = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
type Ing = readonly [item: string, quantity: number, unit?: string, note?: string]
type VariantInput = readonly [key: string, title: string, nativeTitle: string, romanizedTitle: string, item: string, quantity: number, unit: string, diet: Diet, allergens: readonly string[]]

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
  ingredients: Ingredient[]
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

const ings = (...values: Ing[]): Ingredient[] => values.map(([item, quantity, unit, note]) => ({
  item, quantity, ...(unit ? { unit } : {}), ...(note ? { note } : {}),
}))

const variants = (values: readonly VariantInput[]): Variant[] => values.map(([
  key, title, nativeTitle, romanizedTitle, item, quantity, unit, diet, allergens,
]) => ({ key, title, nativeTitle, romanizedTitle, ingredient: { item, quantity, unit }, diet, allergens: [...allergens] }))

const families: Family[] = [
  {
    key: 'jianbing', title: 'Jianbing croustillant', nativeTitle: '煎饼果子', romanizedTitle: 'jiānbing guǒzi',
    description: 'Une crêpe très fine aux céréales est cuite sur plaque, couverte d’œuf et de condiments, puis repliée autour d’un élément croustillant.',
    culturalNote: 'Né dans le nord de la Chine et emblématique de Tianjin, le jianbing est préparé à la minute par les vendeurs matinaux selon un geste rapide et précis.',
    category: 'Crêpes de rue', region: 'Tianjin et Chine du Nord', style: 'Cuisine de rue',
    ingredients: ings(['farine de blé', 180, 'g'], ['farine de haricot mungo', 90, 'g'], ['œufs', 6, 'pièces'], ['eau', 390, 'ml'], ['sauce de haricots fermentés', 80, 'g'], ['cébettes', 80, 'g']),
    variants: variants([
      ['tianjin-youtiao', 'au youtiao de Tianjin', '天津油条馃子', 'Tiānjīn yóutiáo guǒzi', 'youtiao croustillant', 6, 'pièces', 'vegetarian', ['Gluten', 'Œuf', 'Soja']],
      ['beijing-baocui', 'au baocui pékinois', '北京薄脆煎饼', 'Běijīng báocuì jiānbing', 'feuilles baocui frites', 6, 'pièces', 'vegetarian', ['Gluten', 'Œuf', 'Soja']],
      ['shandong-zaliang', 'aux multigrains du Shandong', '山东杂粮煎饼', 'Shāndōng záliáng jiānbing', 'farine multigrains', 120, 'g', 'vegetarian', ['Gluten', 'Œuf', 'Soja']],
      ['huotuichang', 'à la saucisse de jambon', '火腿肠煎饼果子', 'huǒtuǐcháng jiānbing guǒzi', 'saucisse de jambon', 240, 'g', 'omnivore', ['Gluten', 'Œuf', 'Soja']],
      ['jiliu', 'au filet de poulet', '鸡柳煎饼果子', 'jīliǔ jiānbing guǒzi', 'filet de poulet mariné', 320, 'g', 'omnivore', ['Gluten', 'Œuf', 'Soja']],
      ['jiangniurou', 'au bœuf braisé', '酱牛肉煎饼', 'jiàng niúròu jiānbing', 'bœuf braisé en lamelles', 300, 'g', 'omnivore', ['Gluten', 'Œuf', 'Soja']],
      ['dougan', 'au tofu séché parfumé', '豆干煎饼', 'dòugān jiānbing', 'tofu séché aux cinq parfums', 280, 'g', 'vegetarian', ['Gluten', 'Œuf', 'Soja']],
      ['douya', 'aux pousses de haricot mungo', '豆芽煎饼', 'dòuyá jiānbing', 'pousses de haricot mungo', 260, 'g', 'vegetarian', ['Gluten', 'Œuf', 'Soja']],
      ['zhacai', 'à la moutarde de Sichuan', '榨菜煎饼', 'zhàcài jiānbing', 'zhacai émincé', 150, 'g', 'vegetarian', ['Gluten', 'Œuf', 'Soja']],
      ['malajiang', 'à la sauce pimentée', '麻辣酱煎饼', 'málàjiàng jiānbing', 'sauce pimentée au sésame', 90, 'g', 'vegetarian', ['Gluten', 'Œuf', 'Soja', 'Sésame']],
    ]),
    preparation: 'Fouetter les farines avec l’eau, laisser hydrater la pâte puis préparer toutes les garnitures à portée de la plaque.',
    cooking: 'Étaler une louche en disque très mince, casser un œuf dessus, retourner puis badigeonner de sauce et ajouter la garniture.',
    service: 'Replier fermement la crêpe autour du croustillant, la couper en deux et la servir aussitôt dans une feuille de papier.',
    prepTime: 25, cookTime: 12, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegetarian', allergens: ['Gluten', 'Œuf', 'Soja'], calories: 310, protein: 11, batchable: false,
    tip: 'Une pâte fluide et une plaque bien chaude donnent une crêpe assez souple pour se plier sans devenir molle.', storage: 'Conserver la pâte un jour au frais, mais cuire et garnir chaque jianbing seulement au moment de le manger.', palette: ['#D6A449', '#8B342B'],
  },
  {
    key: 'baozi', title: 'Baozi cuits à la vapeur', nativeTitle: '包子', romanizedTitle: 'bāozi',
    description: 'Une pâte de blé levée enveloppe une farce salée ou douce avant une cuisson vapeur qui lui donne une mie blanche, souple et légère.',
    culturalNote: 'Les baozi se mangent dans toute la Chine au petit déjeuner ou comme collation; formes, tailles et farces reflètent fortement les habitudes régionales.',
    category: 'Brioches vapeur', region: 'Toute la Chine', style: 'Cuisine populaire',
    ingredients: ings(['farine de blé', 520, 'g'], ['eau tiède', 285, 'ml'], ['levure boulangère', 7, 'g'], ['sucre', 28, 'g'], ['huile neutre', 22, 'ml'], ['sel fin', 5, 'g']),
    variants: variants([
      ['xianrou', 'au porc frais du Jiangnan', '鲜肉包', 'xiānròu bāo', 'porc haché au gingembre', 420, 'g', 'omnivore', ['Gluten']],
      ['chashao', 'au porc char siu cantonais', '叉烧包', 'chāshāo bāo', 'porc char siu', 420, 'g', 'omnivore', ['Gluten', 'Soja']],
      ['niurou', 'au bœuf et céleri', '牛肉芹菜包', 'niúròu qíncài bāo', 'bœuf haché et céleri', 430, 'g', 'omnivore', ['Gluten']],
      ['yangrou', 'à l’agneau et carotte', '羊肉胡萝卜包', 'yángròu húluóbo bāo', 'agneau haché et carotte', 430, 'g', 'omnivore', ['Gluten']],
      ['qingcai-xianggu', 'au bok choy et shiitakés', '青菜香菇包', 'qīngcài xiānggū bāo', 'bok choy et shiitakés', 430, 'g', 'vegan', ['Gluten']],
      ['meicai', 'à la moutarde séchée', '梅干菜包', 'méigāncài bāo', 'moutarde meigan cai', 320, 'g', 'vegan', ['Gluten']],
      ['dousha', 'à la pâte de haricots rouges', '豆沙包', 'dòushā bāo', 'pâte de haricots rouges', 380, 'g', 'vegan', ['Gluten']],
      ['lianrong', 'à la pâte de lotus', '莲蓉包', 'liánróng bāo', 'pâte de graines de lotus', 380, 'g', 'vegan', ['Gluten']],
      ['naihuang', 'à la crème aux jaunes d’œuf', '奶黄包', 'nǎihuáng bāo', 'crème aux jaunes d’œuf et lait', 380, 'g', 'vegetarian', ['Gluten', 'Œuf', 'Lait']],
      ['heizhima', 'au sésame noir', '黑芝麻包', 'hēizhīma bāo', 'pâte de sésame noir', 360, 'g', 'vegan', ['Gluten', 'Sésame']],
    ]),
    preparation: 'Pétrir une pâte lisse, la laisser doubler de volume puis diviser et abaisser chaque portion en gardant le centre épais.',
    cooking: 'Déposer la farce, plisser soigneusement les bords, laisser reprendre quinze minutes puis cuire les baozi à la vapeur.',
    service: 'Attendre trois minutes avant de soulever le couvercle et présenter les brioches chaudes dans leur panier de bambou.',
    prepTime: 35, cookTime: 18, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: ['Gluten'], calories: 245, protein: 7, batchable: true,
    tip: 'Le bref repos après façonnage évite une mie compacte et aide les plis du baozi à rester bien dessinés.', storage: 'Réfrigérer deux jours ou congeler après cuisson; réchauffer directement à la vapeur sans décongélation complète.', palette: ['#F0DFC0', '#9A3D32'],
  },
  {
    key: 'guokui', title: 'Guokui doré au four', nativeTitle: '锅盔', romanizedTitle: 'guōkuī',
    description: 'Un pain plat de blé, parfois farci et souvent très mince, cuit contre une plaque brûlante jusqu’à devenir feuilleté et sonore.',
    culturalNote: 'Le guokui possède de nombreuses lignées du Shaanxi au Sichuan; les versions urbaines très fines voisinent avec des pains anciens plus épais et nourrissants.',
    category: 'Pains plats farcis', region: 'Shaanxi, Sichuan et Hubei', style: 'Four et cuisine de rue',
    ingredients: ings(['farine de blé', 500, 'g'], ['eau', 275, 'ml'], ['levure boulangère', 5, 'g'], ['huile de colza', 50, 'ml'], ['sel fin', 6, 'g'], ['poivre du Sichuan moulu', 3, 'g']),
    variants: variants([
      ['juntun', 'Juntun au porc du Sichuan', '军屯锅盔', 'jūntún guōkuī', 'porc haché et cébettes', 380, 'g', 'omnivore', ['Gluten']],
      ['niurou', 'croustillant au bœuf', '牛肉锅盔', 'niúròu guōkuī', 'bœuf haché au cumin', 380, 'g', 'omnivore', ['Gluten']],
      ['meigancai', 'au meigan cai et porc', '梅干菜锅盔', 'méigāncài guōkuī', 'porc et meigan cai', 390, 'g', 'omnivore', ['Gluten']],
      ['yangrou', 'à l’agneau au cumin', '孜然羊肉锅盔', 'zīrán yángròu guōkuī', 'agneau haché au cumin', 380, 'g', 'omnivore', ['Gluten']],
      ['jirou', 'au poulet pimenté', '香辣鸡肉锅盔', 'xiānglà jīròu guōkuī', 'poulet haché pimenté', 380, 'g', 'omnivore', ['Gluten']],
      ['zhacai', 'à la moutarde zhacai', '榨菜锅盔', 'zhàcài guōkuī', 'moutarde zhacai émincée', 250, 'g', 'vegan', ['Gluten']],
      ['hongtang', 'au sucre brun fondu', '红糖锅盔', 'hóngtáng guōkuī', 'sucre brun chinois', 190, 'g', 'vegan', ['Gluten']],
      ['jiaoyan', 'au sel et poivre', '椒盐锅盔', 'jiāoyán guōkuī', 'mélange sel et poivre du Sichuan', 45, 'g', 'vegan', ['Gluten']],
      ['zhima', 'aux graines de sésame', '芝麻锅盔', 'zhīma guōkuī', 'graines de sésame grillées', 90, 'g', 'vegan', ['Gluten', 'Sésame']],
      ['congxiang', 'aux cébettes parfumées', '葱香锅盔', 'cōngxiāng guōkuī', 'cébettes fraîches', 180, 'g', 'vegan', ['Gluten']],
    ]),
    preparation: 'Pétrir la pâte, la laisser se détendre puis préparer une farce assez sèche pour qu’elle ne déchire pas les abaisses.',
    cooking: 'Enfermer la garniture, étirer chaque disque avec précaution et cuire sur plaque puis au four jusqu’à coloration soutenue.',
    service: 'Laisser évacuer la vapeur sur une grille, couper le guokui en quartiers et servir pendant que les bords craquent encore.',
    prepTime: 32, cookTime: 20, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: ['Gluten'], calories: 330, protein: 8, batchable: true,
    tip: 'Une farce froide et peu humide permet d’étirer le pain presque jusqu’à transparence sans provoquer de fuite.', storage: 'Garder deux jours au réfrigérateur et rendre le croustillant dans un four très chaud pendant quelques minutes.', palette: ['#C98533', '#6D3428'],
  },
  {
    key: 'shaobing', title: 'Shaobing feuilleté', nativeTitle: '烧饼', romanizedTitle: 'shāobing',
    description: 'Des couches de pâte huilée sont roulées puis cuites au four ou sur paroi chaude afin de former un petit pain friable et parfumé.',
    culturalNote: 'Le terme shaobing réunit une vaste famille de pains cuits du nord et de l’est chinois, chaque ville cultivant sa forme, son feuilletage et sa garniture.',
    category: 'Pains au four', region: 'Chine du Nord et de l’Est', style: 'Boulangerie traditionnelle',
    ingredients: ings(['farine de blé', 500, 'g'], ['eau tiède', 270, 'ml'], ['huile de sésame', 55, 'ml'], ['graines de sésame', 85, 'g'], ['sel fin', 6, 'g'], ['levure boulangère', 4, 'g']),
    variants: variants([
      ['zhoucun', 'fin de Zhoucun', '周村烧饼', 'Zhōucūn shāobing', 'sésame blanc grillé', 100, 'g', 'vegan', ['Gluten', 'Sésame']],
      ['huangqiao', 'Huangqiao au jambon', '黄桥烧饼', 'Huángqiáo shāobing', 'jambon chinois et cébettes', 300, 'g', 'omnivore', ['Gluten', 'Sésame']],
      ['majiang', 'pékinois à la pâte de sésame', '麻酱烧饼', 'májiàng shāobing', 'pâte de sésame grillé', 150, 'g', 'vegan', ['Gluten', 'Sésame']],
      ['xiekehuang', 'Xiekehuang de Shanghai', '蟹壳黄', 'xièkéhuáng', 'cébettes et graisse de porc', 260, 'g', 'omnivore', ['Gluten', 'Sésame']],
      ['lvrou', 'de Hebei à la viande d’âne', '驴肉火烧', 'lǘròu huǒshāo', 'viande d’âne braisée', 380, 'g', 'omnivore', ['Gluten', 'Sésame']],
      ['niurou', 'halal au bœuf', '牛肉烧饼', 'niúròu shāobing', 'bœuf haché aux épices', 360, 'g', 'omnivore', ['Gluten', 'Sésame']],
      ['dousha', 'à la pâte de haricots rouges', '豆沙烧饼', 'dòushā shāobing', 'pâte de haricots rouges', 320, 'g', 'vegan', ['Gluten', 'Sésame']],
      ['hongtang', 'au sucre brun', '红糖烧饼', 'hóngtáng shāobing', 'sucre brun à la farine', 220, 'g', 'vegan', ['Gluten', 'Sésame']],
      ['jiaoyan', 'au poivre et au sel', '椒盐烧饼', 'jiāoyán shāobing', 'sel au poivre du Sichuan', 45, 'g', 'vegan', ['Gluten', 'Sésame']],
      ['wuxiang-cong', 'aux cinq parfums et cébettes', '五香葱油烧饼', 'wǔxiāng cōngyóu shāobing', 'cébettes aux cinq parfums', 190, 'g', 'vegan', ['Gluten', 'Sésame']],
    ]),
    preparation: 'Pétrir la pâte et la laisser détendre, puis préparer un roux d’huile et de farine qui séparera nettement les couches.',
    cooking: 'Rouler, plier et façonner chaque pièce, humecter la surface de sésame puis cuire jusqu’à obtenir une croûte ambrée.',
    service: 'Reposer cinq minutes sur une grille avant d’ouvrir ou de couper les pains afin de ne pas écraser leur feuilletage.',
    prepTime: 30, cookTime: 22, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: ['Gluten', 'Sésame'], calories: 315, protein: 8, batchable: true,
    tip: 'La pâte doit se détendre entre deux tours pour que les disques gardent leur diamètre et leurs couches fines.', storage: 'Conserver trois jours dans une boîte puis réchauffer au four; congeler les pièces cuites jusqu’à un mois.', palette: ['#D2A04D', '#763B2D'],
  },
  {
    key: 'roujiamo', title: 'Roujiamo garni', nativeTitle: '肉夹馍', romanizedTitle: 'ròujiāmó',
    description: 'Un pain baijimo fendu reçoit une garniture hachée, longuement braisée ou vivement sautée, dont les jus imprègnent la mie sans la détremper.',
    culturalNote: 'Associé au Shaanxi et particulièrement à Xi’an, le roujiamo est une collation ancienne; les communautés musulmanes emploient traditionnellement bœuf ou mouton.',
    category: 'Pains garnis', region: 'Shaanxi et Chine du Nord', style: 'Cuisine de rue',
    ingredients: ings(['farine de blé', 520, 'g'], ['eau', 275, 'ml'], ['levure boulangère', 4, 'g'], ['huile neutre', 24, 'ml'], ['sel fin', 6, 'g'], ['sucre', 8, 'g']),
    variants: variants([
      ['lazhizhi', 'au porc lazhizhi de Xi’an', '腊汁肉夹馍', 'làzhī ròujiāmó', 'poitrine de porc braisée', 650, 'g', 'omnivore', ['Gluten']],
      ['tongguan', 'croustillant de Tongguan', '潼关肉夹馍', 'Tóngguān ròujiāmó', 'porc braisé de Tongguan', 650, 'g', 'omnivore', ['Gluten']],
      ['lazhi-niurou', 'au bœuf en sauce', '腊汁牛肉夹馍', 'làzhī niúròu jiāmó', 'bœuf braisé aux épices', 620, 'g', 'omnivore', ['Gluten']],
      ['lazhi-yangrou', 'au mouton en sauce', '腊汁羊肉夹馍', 'làzhī yángròu jiāmó', 'mouton braisé aux épices', 620, 'g', 'omnivore', ['Gluten']],
      ['lvrou', 'à la viande d’âne de Baoding', '驴肉夹馍', 'lǘròu jiāmó', 'viande d’âne braisée', 600, 'g', 'omnivore', ['Gluten']],
      ['ziranniurou', 'au bœuf et cumin', '孜然牛肉夹馍', 'zīrán niúròu jiāmó', 'bœuf sauté au cumin', 560, 'g', 'omnivore', ['Gluten']],
      ['ziranyangrou', 'à l’agneau et cumin', '孜然羊肉夹馍', 'zīrán yángròu jiāmó', 'agneau sauté au cumin', 560, 'g', 'omnivore', ['Gluten']],
      ['lajirou', 'au poulet pimenté', '辣鸡肉夹馍', 'là jīròu jiāmó', 'poulet sauté au piment', 560, 'g', 'omnivore', ['Gluten']],
      ['tudousi', 'aux pommes de terre râpées', '土豆丝夹馍', 'tǔdòusī jiāmó', 'pommes de terre aigres-piquantes', 520, 'g', 'vegan', ['Gluten']],
      ['mianjin', 'au gluten braisé', '面筋夹馍', 'miànjin jiāmó', 'gluten de blé braisé', 480, 'g', 'vegan', ['Gluten']],
    ]),
    preparation: 'Pétrir et détendre la pâte pendant que la garniture mijote ou marine, puis façonner des disques épais aux bords lisses.',
    cooking: 'Cuire les pains sur une plaque sèche puis au four, et réduire la garniture jusqu’à ce que son jus devienne concentré.',
    service: 'Hacher la garniture avec un peu de jus, fendre chaque pain encore chaud et le remplir généreusement sans attendre.',
    prepTime: 35, cookTime: 75, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année', diet: 'vegan', allergens: ['Gluten'], calories: 430, protein: 15, batchable: true,
    tip: 'Le pain doit rester assez dense pour retenir le jus, avec une surface tachetée et un intérieur encore tendre.', storage: 'Garder pains et garniture séparés trois jours au frais; réchauffer avant de monter chaque sandwich.', palette: ['#B96531', '#5A3328'],
  },
  {
    key: 'congyoubing', title: 'Galette aux cébettes', nativeTitle: '葱油饼', romanizedTitle: 'cōngyóubǐng',
    description: 'Une pâte ébouillantée est roulée avec huile et cébettes, spiralée puis aplatie pour produire des couches croustillantes autour d’un cœur souple.',
    culturalNote: 'Très répandue de Shanghai au nord de la Chine, la galette aux cébettes illustre la technique du feuilletage à l’huile propre à de nombreux bing populaires.',
    category: 'Galettes poêlées', region: 'Shanghai et Chine du Nord', style: 'Cuisine familiale et de rue',
    ingredients: ings(['farine de blé', 480, 'g'], ['eau bouillante', 180, 'ml'], ['eau froide', 100, 'ml'], ['cébettes', 180, 'g'], ['huile de colza', 90, 'ml'], ['sel fin', 7, 'g']),
    variants: variants([
      ['jingdian', 'classique aux cébettes', '经典葱油饼', 'jīngdiǎn cōngyóubǐng', 'cébettes supplémentaires', 120, 'g', 'vegan', ['Gluten']],
      ['shanghai', 'épaisse à la shanghaïenne', '上海葱油饼', 'Shànghǎi cōngyóubǐng', 'saindoux traditionnel', 70, 'g', 'omnivore', ['Gluten']],
      ['jidan', 'avec œuf saisi', '鸡蛋葱油饼', 'jīdàn cōngyóubǐng', 'œufs', 6, 'pièces', 'vegetarian', ['Gluten', 'Œuf']],
      ['niuroujuan', 'roulée au bœuf', '牛肉卷饼', 'niúròu juǎnbǐng', 'bœuf braisé en tranches', 360, 'g', 'omnivore', ['Gluten']],
      ['huotui', 'au jambon de rue', '火腿葱油饼', 'huǒtuǐ cōngyóubǐng', 'jambon chinois', 280, 'g', 'omnivore', ['Gluten']],
      ['zhima', 'au sésame grillé', '芝麻葱油饼', 'zhīma cōngyóubǐng', 'graines de sésame', 80, 'g', 'vegan', ['Gluten', 'Sésame']],
      ['xiangla', 'au piment parfumé', '香辣葱油饼', 'xiānglà cōngyóubǐng', 'huile pimentée', 65, 'ml', 'vegan', ['Gluten']],
      ['wuxiang', 'aux cinq parfums', '五香葱油饼', 'wǔxiāng cōngyóubǐng', 'poudre aux cinq parfums', 12, 'g', 'vegan', ['Gluten']],
      ['suancai', 'aux légumes saumurés', '酸菜葱油饼', 'suāncài cōngyóubǐng', 'feuilles de moutarde saumurées', 260, 'g', 'vegan', ['Gluten']],
      ['jiucai', 'à la ciboule chinoise', '韭菜油饼', 'jiǔcài yóubǐng', 'ciboule chinoise', 240, 'g', 'vegan', ['Gluten']],
    ]),
    preparation: 'Hydrater la farine avec les deux eaux, laisser reposer puis étaler, huiler et parsemer chaque portion de cébettes.',
    cooking: 'Rouler en boudin, former une spirale, aplatir délicatement puis poêler à feu moyen en retournant plusieurs fois.',
    service: 'Séparer légèrement les couches avec les mains, couper en pointes et servir chaud avec le condiment choisi.',
    prepTime: 30, cookTime: 16, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: ['Gluten'], calories: 285, protein: 6, batchable: true,
    tip: 'Le mélange d’eau bouillante et froide donne une pâte extensible qui reste tendre malgré la poêle très chaude.', storage: 'Empiler les galettes crues entre des feuilles et congeler un mois, ou réchauffer les cuites à la poêle.', palette: ['#C7A346', '#4B773D'],
  },
  {
    key: 'guotie', title: 'Guotie dorés', nativeTitle: '锅贴', romanizedTitle: 'guōtiē',
    description: 'Des raviolis allongés cuisent d’abord à couvert avec un peu d’eau, puis leur base frit dans la poêle jusqu’à devenir brune et croustillante.',
    culturalNote: 'Les guotie sont particulièrement associés au nord de la Chine; leur fond doré les distingue des jiaozi simplement bouillis ou entièrement cuits à la vapeur.',
    category: 'Raviolis poêlés', region: 'Chine du Nord', style: 'Maison de raviolis',
    ingredients: ings(['farine de blé', 480, 'g'], ['eau tiède', 245, 'ml'], ['sauce soja claire', 55, 'ml'], ['huile de sésame', 28, 'ml'], ['gingembre frais', 35, 'g'], ['cébettes', 100, 'g']),
    variants: variants([
      ['zhurou-baicai', 'au porc et chou chinois', '猪肉白菜锅贴', 'zhūròu báicài guōtiē', 'porc haché et chou chinois', 560, 'g', 'omnivore', ['Gluten', 'Soja', 'Sésame']],
      ['zhurou-jiucai', 'au porc et ciboule chinoise', '猪肉韭菜锅贴', 'zhūròu jiǔcài guōtiē', 'porc haché et ciboule chinoise', 560, 'g', 'omnivore', ['Gluten', 'Soja', 'Sésame']],
      ['niurou-qincai', 'au bœuf et céleri', '牛肉芹菜锅贴', 'niúròu qíncài guōtiē', 'bœuf haché et céleri', 560, 'g', 'omnivore', ['Gluten', 'Soja', 'Sésame']],
      ['yangrou-huluobo', 'à l’agneau et carotte', '羊肉胡萝卜锅贴', 'yángròu húluóbo guōtiē', 'agneau haché et carotte', 560, 'g', 'omnivore', ['Gluten', 'Soja', 'Sésame']],
      ['jirou-xianggu', 'au poulet et shiitakés', '鸡肉香菇锅贴', 'jīròu xiānggū guōtiē', 'poulet haché et shiitakés', 560, 'g', 'omnivore', ['Gluten', 'Soja', 'Sésame']],
      ['xiaren-jiucai', 'aux crevettes et ciboule', '虾仁韭菜锅贴', 'xiārén jiǔcài guōtiē', 'crevettes et ciboule chinoise', 520, 'g', 'pescetarian', ['Gluten', 'Soja', 'Sésame', 'Crustacés']],
      ['yurou-huixiang', 'au poisson et fenouil', '鱼肉茴香锅贴', 'yúròu huíxiāng guōtiē', 'poisson blanc et fenouil', 540, 'g', 'pescetarian', ['Gluten', 'Soja', 'Sésame', 'Poisson']],
      ['jidan-jiucai', 'aux œufs et ciboule', '韭菜鸡蛋锅贴', 'jiǔcài jīdàn guōtiē', 'œufs brouillés et ciboule', 520, 'g', 'vegetarian', ['Gluten', 'Soja', 'Sésame', 'Œuf']],
      ['doufu-xianggu', 'au tofu et shiitakés', '豆腐香菇锅贴', 'dòufu xiānggū guōtiē', 'tofu ferme et shiitakés', 540, 'g', 'vegan', ['Gluten', 'Soja', 'Sésame']],
      ['sanxian', 'aux trois délices', '三鲜锅贴', 'sānxiān guōtiē', 'porc, crevettes et œufs', 560, 'g', 'omnivore', ['Gluten', 'Soja', 'Sésame', 'Crustacés', 'Œuf']],
    ]),
    preparation: 'Pétrir la pâte et la laisser reposer, hacher finement la garniture puis la travailler jusqu’à ce qu’elle devienne liée.',
    cooking: 'Façonner les raviolis, dorer leur base dans l’huile, ajouter un peu d’eau et couvrir avant de laisser évaporer.',
    service: 'Décoller les guotie avec une spatule large et les servir face croustillante visible avec vinaigre noir et gingembre.',
    prepTime: 42, cookTime: 15, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année', diet: 'vegan', allergens: ['Gluten', 'Soja', 'Sésame'], calories: 295, protein: 11, batchable: true,
    tip: 'Une fine pellicule de fécule diluée peut former une dentelle, mais la poêle doit être antiadhésive et bien chaude.', storage: 'Congeler les raviolis crus sur plateau puis les ensacher; les cuire directement sans les laisser décongeler.', palette: ['#D7A34D', '#7B2F28'],
  },
  {
    key: 'zongzi', title: 'Zongzi en feuille de bambou', nativeTitle: '粽子', romanizedTitle: 'zòngzi',
    description: 'Du riz gluant trempé est serré dans des feuilles parfumées autour d’une garniture, puis longuement bouilli jusqu’à former un paquet tendre et compact.',
    culturalNote: 'Les zongzi sont indissociables de la fête des Bateaux-Dragons; le nord privilégie souvent les versions douces, tandis que le sud affectionne les farces salées.',
    category: 'Paquets de riz gluant', region: 'Toute la Chine', style: 'Cuisine festive',
    ingredients: ings(['riz gluant', 850, 'g'], ['feuilles de bambou séchées', 40, 'pièces'], ['eau', 3, 'l'], ['sel fin', 8, 'g'], ['sucre candi', 45, 'g'], ['huile neutre', 25, 'ml']),
    variants: variants([
      ['jiaxing-xianrou', 'salé au porc de Jiaxing', '嘉兴鲜肉粽', 'Jiāxīng xiānròu zòng', 'poitrine de porc marinée', 520, 'g', 'omnivore', []],
      ['guangdong-danhuang', 'cantonais au jaune salé', '广东咸蛋黄粽', 'Guǎngdōng xiándànhuáng zòng', 'porc et jaunes d’œuf salés', 560, 'g', 'omnivore', ['Œuf']],
      ['beijing-zaoni', 'pékinois aux jujubes', '北京红枣粽', 'Běijīng hóngzǎo zòng', 'jujubes rouges séchés', 300, 'g', 'vegan', []],
      ['dousha', 'à la pâte de haricots rouges', '豆沙粽', 'dòushā zòng', 'pâte de haricots rouges', 420, 'g', 'vegan', []],
      ['jianshui', 'alcalin au sucre', '碱水粽', 'jiǎnshuǐ zòng', 'eau alcaline alimentaire', 18, 'ml', 'vegan', []],
      ['banli', 'aux châtaignes', '板栗粽', 'bǎnlì zòng', 'châtaignes pelées', 380, 'g', 'vegan', []],
      ['yunnan-ham', 'au jambon du Yunnan', '云南火腿粽', 'Yúnnán huǒtuǐ zòng', 'jambon du Yunnan', 380, 'g', 'omnivore', []],
      ['hainan-yezi', 'au coco de Hainan', '海南椰子粽', 'Hǎinán yēzi zòng', 'chair de noix de coco', 360, 'g', 'vegan', []],
      ['lvdou-xianrou', 'au porc et haricot mungo', '绿豆鲜肉粽', 'lǜdòu xiānròu zòng', 'porc et haricots mungo', 520, 'g', 'omnivore', []],
      ['babao', 'aux huit trésors', '八宝粽', 'bābǎo zòng', 'fruits secs et graines assortis', 420, 'g', 'vegan', ['Fruits à coque']],
    ]),
    preparation: 'Tremper séparément riz et feuilles, préparer la garniture puis superposer deux feuilles en formant un cône étanche.',
    cooking: 'Remplir sans tasser excessivement, refermer et ficeler chaque paquet puis maintenir une cuisson douce et continue.',
    service: 'Égoutter les zongzi, laisser leur amidon se raffermir quelques minutes et ouvrir les feuilles directement à table.',
    prepTime: 45, cookTime: 110, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Été', diet: 'vegan', allergens: [], calories: 340, protein: 7, batchable: true,
    tip: 'Gardez les paquets immergés durant toute la cuisson pour éviter un cœur de riz sec ou insuffisamment gonflé.', storage: 'Réfrigérer quatre jours ou congeler un mois, puis réchauffer les paquets fermés à la vapeur ou dans l’eau.', palette: ['#6E7E3E', '#B78A3D'],
  },
  {
    key: 'tanghulu', title: 'Tanghulu au sucre craquant', nativeTitle: '糖葫芦', romanizedTitle: 'tánghúlu',
    description: 'Des fruits alignés sur une brochette reçoivent une pellicule extrêmement fine de sucre cuit qui durcit aussitôt en coque transparente et cassante.',
    culturalNote: 'Originaire du nord et très lié aux hivers pékinois, le tanghulu classique utilise l’aubépine chinoise; les marchands proposent aujourd’hui de nombreux fruits.',
    category: 'Fruits confits', region: 'Pékin et Chine du Nord', style: 'Confiserie de rue',
    ingredients: ings(['sucre cristal', 430, 'g'], ['eau', 190, 'ml'], ['sucre candi', 45, 'g'], ['sirop de maltose', 30, 'g'], ['jus de citron', 12, 'ml'], ['huile neutre', 5, 'ml']),
    variants: variants([
      ['shanzha', 'classique à l’aubépine', '山楂糖葫芦', 'shānzhā tánghúlu', 'fruits d’aubépine chinoise', 650, 'g', 'vegan', []],
      ['haitang', 'aux pommettes haitang', '海棠果糖葫芦', 'hǎitángguǒ tánghúlu', 'pommettes haitang', 650, 'g', 'vegan', []],
      ['caomei', 'aux fraises', '草莓糖葫芦', 'cǎoméi tánghúlu', 'fraises fermes', 650, 'g', 'vegan', []],
      ['putao', 'aux grains de raisin', '葡萄糖葫芦', 'pútáo tánghúlu', 'raisins sans pépins', 620, 'g', 'vegan', []],
      ['jinju', 'aux kumquats', '金桔糖葫芦', 'jīnjú tánghúlu', 'kumquats frais', 620, 'g', 'vegan', []],
      ['juzi', 'aux quartiers de mandarine', '橘子糖葫芦', 'júzi tánghúlu', 'quartiers de mandarine', 620, 'g', 'vegan', []],
      ['shanyao', 'à l’igname chinoise', '山药豆糖葫芦', 'shānyàodòu tánghúlu', 'bulbilles d’igname cuits', 580, 'g', 'vegan', []],
      ['shengnuguo', 'aux tomates cerises', '圣女果糖葫芦', 'shèngnǚguǒ tánghúlu', 'tomates cerises', 620, 'g', 'vegan', []],
      ['mihoutao', 'au kiwi', '猕猴桃糖葫芦', 'míhóutáo tánghúlu', 'kiwis fermes', 600, 'g', 'vegan', []],
      ['boluo', 'à l’ananas', '菠萝糖葫芦', 'bōluó tánghúlu', 'ananas en morceaux', 620, 'g', 'vegan', []],
    ]),
    preparation: 'Laver puis sécher parfaitement les fruits, retirer les noyaux si nécessaire et les enfiler régulièrement sur des brochettes.',
    cooking: 'Cuire les sucres sans remuer jusqu’au grand cassé, incliner la casserole puis tourner rapidement chaque brochette.',
    service: 'Déposer sur une surface très légèrement huilée et servir dès que la coque est froide, brillante et parfaitement dure.',
    prepTime: 25, cookTime: 14, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Hiver', diet: 'vegan', allergens: [], calories: 190, protein: 1, batchable: false,
    tip: 'La moindre eau sur le fruit fait glisser le caramel; séchez chaque pièce et ne remuez jamais le sirop en cuisson.', storage: 'Conserver quelques heures dans un endroit froid et sec; l’humidité du réfrigérateur ramollit rapidement le sucre.', palette: ['#C73135', '#F0C45A'],
  },
  {
    key: 'mahua', title: 'Mahua torsadé', nativeTitle: '麻花', romanizedTitle: 'máhuā',
    description: 'Des cordons de pâte sont torsadés avec régularité puis frits jusqu’à devenir dorés, friables ou tendres selon la tradition régionale choisie.',
    culturalNote: 'Le mahua existe dans de nombreuses provinces; Tianjin est célèbre pour ses grandes torsades garnies, tandis que Chongqing et Jinhua préfèrent des pièces plus fines.',
    category: 'Pâtes frites', region: 'Tianjin et nombreuses provinces', style: 'Confiserie populaire',
    ingredients: ings(['farine de blé', 500, 'g'], ['eau tiède', 220, 'ml'], ['sucre', 85, 'g'], ['huile d’arachide', 750, 'ml'], ['levure boulangère', 5, 'g'], ['bicarbonate alimentaire', 3, 'g']),
    variants: variants([
      ['tianjin-guifaxiang', 'Guifaxiang de Tianjin', '天津桂发祥麻花', 'Tiānjīn Guìfāxiáng máhuā', 'farce sucrée aux fruits confits', 260, 'g', 'vegan', ['Gluten', 'Arachides']],
      ['chongqing', 'fin et croustillant de Chongqing', '重庆小麻花', 'Chóngqìng xiǎo máhuā', 'sucre parfumé', 120, 'g', 'vegan', ['Gluten', 'Arachides']],
      ['jinhua', 'sec de Jinhua', '金华酥麻花', 'Jīnhuá sū máhuā', 'farine de riz grillée', 100, 'g', 'vegan', ['Gluten', 'Arachides']],
      ['fengmi', 'glacé au miel', '蜂蜜麻花', 'fēngmì máhuā', 'miel', 140, 'g', 'vegetarian', ['Gluten', 'Arachides']],
      ['zhima', 'au sésame', '芝麻麻花', 'zhīma máhuā', 'graines de sésame', 90, 'g', 'vegan', ['Gluten', 'Arachides', 'Sésame']],
      ['guihua', 'à l’osmanthus', '桂花麻花', 'guìhuā máhuā', 'sirop d’osmanthus', 110, 'ml', 'vegan', ['Gluten', 'Arachides']],
      ['hongtang', 'au sucre brun', '红糖麻花', 'hóngtáng máhuā', 'sucre brun chinois', 150, 'g', 'vegan', ['Gluten', 'Arachides']],
      ['jidan', 'enrichi à l’œuf', '鸡蛋麻花', 'jīdàn máhuā', 'œufs', 4, 'pièces', 'vegetarian', ['Gluten', 'Arachides', 'Œuf']],
      ['niunai', 'moelleux au lait', '牛奶麻花', 'niúnǎi máhuā', 'lait entier', 220, 'ml', 'vegetarian', ['Gluten', 'Arachides', 'Lait']],
      ['jiaoyan', 'salé au poivre', '椒盐麻花', 'jiāoyán máhuā', 'sel au poivre du Sichuan', 40, 'g', 'vegan', ['Gluten', 'Arachides']],
    ]),
    preparation: 'Pétrir une pâte ferme, la laisser se détendre puis rouler des cordons de diamètre identique sur un plan très peu fariné.',
    cooking: 'Torsader les cordons en maintenant leur tension et les frire par petites quantités jusqu’à cuisson complète du centre.',
    service: 'Égoutter sur une grille, appliquer le glaçage éventuel encore tiède et laisser refroidir avant de croquer.',
    prepTime: 35, cookTime: 20, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: ['Gluten', 'Arachides'], calories: 290, protein: 6, batchable: true,
    tip: 'Des cordons égaux brunissent au même rythme et donnent une torsade régulière qui ne s’ouvre pas dans l’huile.', storage: 'Conserver une semaine dans une boîte parfaitement sèche; repasser brièvement au four si les torsades ramollissent.', palette: ['#C77D32', '#73412A'],
  },
]

const dietRank: Record<Diet, number> = { vegan: 0, vegetarian: 1, pescetarian: 2, omnivore: 3 }
const labels = (a: Diet, b: Diet): string[] => {
  const diet = dietRank[a] >= dietRank[b] ? a : b
  if (diet === 'vegan') return ['Végétalien', 'Végétarien', 'Pescétarien']
  if (diet === 'vegetarian') return ['Végétarien', 'Pescétarien']
  if (diet === 'pescetarian') return ['Pescétarien']
  return ['Omnivore']
}

const slugify = (value: string): string => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const buildRecipe = (family: Family, variant: Variant, familyIndex: number, variantIndex: number): Recipe => {
  const number = 601 + familyIndex * 10 + variantIndex
  const prepTime = family.prepTime + (variantIndex % 3) * 2
  const familyKey = `cn-snack-${family.key}`
  const title = `${family.title} — ${variant.title}`
  return {
    id: `cn-${number}-${familyKey.slice(3)}-${variant.key}`,
    slug: `cn-${slugify(title)}`,
    country: 'CN', region: family.region, style: family.style, role: 'Goûter', familyKey,
    title, nativeTitle: `${family.nativeTitle} · ${variant.nativeTitle} · 街头小吃`, romanizedTitle: `${family.romanizedTitle} — ${variant.romanizedTitle} — jiētóu xiǎochī`,
    description: `${family.description} Cette version ${variant.title} met en valeur ${variant.ingredient.item} sans modifier le geste essentiel de la spécialité.`,
    culturalNote: family.culturalNote, category: family.category, mealTypes: ['snack'],
    prepTime, cookTime: family.cookTime, totalTime: prepTime + family.cookTime, difficulty: family.difficulty, budget: family.budget, servings: 6,
    ingredients: [...family.ingredients, { ...variant.ingredient }].map((ingredient) => ({ ...ingredient })),
    steps: [
      `Peser tous les ingrédients et préparer ${variant.ingredient.item} en portions régulières avant de commencer la recette.`,
      family.preparation,
      `Traiter ${variant.ingredient.item} selon sa nature, puis le réserver à la bonne température pour préserver sa texture.`,
      family.cooking,
      family.service,
    ],
    tags: unique(['Chine', 'goûter', family.category.toLowerCase(), family.region, family.style.toLowerCase(), variant.ingredient.item.toLowerCase()]),
    dietary: labels(family.diet, variant.diet), allergens: unique([...family.allergens, ...variant.allergens]), season: family.season,
    mainIngredient: variant.ingredient.item, calories: family.calories + (variantIndex % 5) * 18, protein: family.protein + (variantIndex % 4),
    familyScore: Math.round((4.8 - (variantIndex % 4) * 0.1) * 10) / 10, batchable: family.batchable, bentoSafe: family.batchable,
    leftoverFriendly: true, tip: family.tip, storage: family.storage, emoji: '🥟', palette: [...family.palette],
  }
}

export const chineseSnackRecipes: Recipe[] = families.flatMap((family, familyIndex) =>
  family.variants.map((variant, variantIndex) => buildRecipe(family, variant, familyIndex, variantIndex)),
)

export const chineseSnackPhotoQueries: Record<string, readonly string[]> = {
  'cn-snack-jianbing': ['intitle:"Jianbing" Chinese street food', '煎饼果子 天津 街头', 'jianbing guozi -menu -logo'],
  'cn-snack-baozi': ['intitle:"Baozi" steamed buns China', '包子 蒸笼 中国', 'Chinese baozi -restaurant -logo'],
  'cn-snack-guokui': ['intitle:"Guokui" Chinese flatbread', '锅盔 四川 小吃', 'guo kui bread -packaging -logo'],
  'cn-snack-shaobing': ['intitle:"Shaobing" sesame bread', '烧饼 中国 小吃', 'Chinese shaobing -menu -logo'],
  'cn-snack-roujiamo': ['intitle:"Roujiamo" Xi’an', '肉夹馍 西安 小吃', 'rou jia mo street food -sign -logo'],
  'cn-snack-congyoubing': ['intitle:"Cong you bing"', '葱油饼 上海 小吃', 'Chinese scallion pancake -mix -package'],
  'cn-snack-guotie': ['intitle:"Guotie" dumplings', '锅贴 中国 煎饺', 'Chinese potstickers guotie -menu -logo'],
  'cn-snack-zongzi': ['intitle:"Zongzi" rice dumpling', '粽子 端午节 中国', 'Chinese zongzi bamboo leaves -package -logo'],
  'cn-snack-tanghulu': ['intitle:"Tanghulu" Beijing', '冰糖葫芦 北京 街头', 'candied haw tanghulu -toy -logo'],
  'cn-snack-mahua': ['intitle:"Mahua" Chinese snack', '天津麻花 桂发祥', 'Chinese fried dough twist mahua -package -logo'],
}

const ids = chineseSnackRecipes.map((recipe) => recipe.id)
const uniqueFields = [ids, chineseSnackRecipes.map((recipe) => recipe.slug), chineseSnackRecipes.map((recipe) => recipe.title), chineseSnackRecipes.map((recipe) => recipe.nativeTitle), chineseSnackRecipes.map((recipe) => recipe.romanizedTitle)]

if (families.length !== 10 || families.some((family) => family.variants.length !== 10) || chineseSnackRecipes.length !== 100) {
  throw new Error('Le catalogue chinois de goûters doit contenir exactement dix familles de dix variantes.')
}
if (!ids.every((id, index) => id.startsWith(`cn-${601 + index}-`)) || uniqueFields.some((values) => new Set(values).size !== 100)) {
  throw new Error('Les goûters chinois doivent utiliser la plage cn-601 à cn-700 sans doublon.')
}
if (chineseSnackRecipes.some((recipe) => recipe.country !== 'CN' || recipe.role !== 'Goûter' || recipe.mealTypes.join('|') !== 'snack'
  || !recipe.familyKey.startsWith('cn-snack-') || recipe.description.length <= 80 || recipe.culturalNote.length <= 80
  || recipe.ingredients.length < 6 || recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0)
  || recipe.steps.length < 5 || recipe.steps.some((step) => step.length <= 25) || recipe.tags.length < 5)) {
  throw new Error('Une recette de goûter chinoise ne respecte pas les contraintes de contenu.')
}
if (Object.keys(chineseSnackPhotoQueries).length !== 10 || families.some((family) => !chineseSnackPhotoQueries[`cn-snack-${family.key}`])) {
  throw new Error('Chaque famille de goûters chinois doit avoir plusieurs requêtes photo ciblées.')
}
