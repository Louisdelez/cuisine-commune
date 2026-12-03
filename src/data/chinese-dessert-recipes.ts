import type { Ingredient, Recipe } from '../types'

type Diet = 'vegan' | 'vegetarian' | 'omnivore'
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

const ings = (...values: Ing[]): Ingredient[] => values.map(([item, quantity, unit, note]) => ({
  item, quantity, ...(unit ? { unit } : {}), ...(note ? { note } : {}),
}))

const variants = (values: readonly VariantInput[]): Variant[] => values.map(([
  key, title, nativeTitle, romanizedTitle, item, quantity, unit, diet, allergens,
]) => ({ key, title, nativeTitle, romanizedTitle, ingredient: { item, quantity, unit }, diet, allergens: [...allergens] }))

const families: Family[] = [
  {
    key: 'tangyuan', title: 'Tangyuan au sirop parfumé', nativeTitle: '汤圆', romanizedTitle: 'tāngyuán',
    description: 'Des boulettes de riz gluant au cœur doux sont pochées jusqu’à devenir souples, puis servies dans un bouillon sucré délicatement parfumé.',
    culturalNote: 'Rondes comme la pleine lune, les tangyuan symbolisent la réunion familiale et sont particulièrement liés à la fête des Lanternes et au solstice d’hiver.',
    category: 'Boulettes de riz gluant', region: 'Toute la Chine', style: 'Dessert festif',
    ingredients: ings(['farine de riz gluant', 420, 'g'], ['eau tiède', 245, 'ml'], ['sucre candi', 120, 'g'], ['gingembre frais', 35, 'g'], ['eau', 1.2, 'l'], ['osmanthus séché', 8, 'g']),
    variants: variants([
      ['ningbo-zhima', 'de Ningbo au sésame noir', '宁波黑芝麻汤圆', 'Níngbō hēizhīma tāngyuán', 'farce de sésame noir au saindoux', 300, 'g', 'omnivore', ['Sésame']],
      ['huasheng', 'à la cacahuète', '花生汤圆', 'huāshēng tāngyuán', 'pâte de cacahuètes grillées', 300, 'g', 'vegan', ['Arachides']],
      ['dousha', 'aux haricots rouges', '豆沙汤圆', 'dòushā tāngyuán', 'pâte de haricots rouges', 320, 'g', 'vegan', []],
      ['guihua', 'à l’osmanthus', '桂花汤圆', 'guìhuā tāngyuán', 'pâte d’osmanthus sucrée', 280, 'g', 'vegan', []],
      ['meigui', 'à la rose', '玫瑰汤圆', 'méiguī tāngyuán', 'confit de pétales de rose', 280, 'g', 'vegan', []],
      ['jiuniang', 'au riz fermenté jiuniang', '酒酿汤圆', 'jiǔniàng tāngyuán', 'riz gluant fermenté jiuniang', 350, 'g', 'vegan', []],
      ['leisha', 'Leisha de Shanghai', '擂沙汤圆', 'léishā tāngyuán', 'poudre de soja grillée', 150, 'g', 'vegan', ['Soja']],
      ['yuhuashi', 'marbré pierre de pluie', '雨花石汤圆', 'yǔhuāshí tāngyuán', 'poudre de cacao pour marbrure', 35, 'g', 'vegan', []],
      ['hongtang', 'au cœur de sucre brun', '红糖汤圆', 'hóngtáng tāngyuán', 'sucre brun compact', 260, 'g', 'vegan', []],
      ['wuren', 'aux cinq fruits à coque', '五仁汤圆', 'wǔrén tāngyuán', 'mélange de cinq noix et graines', 300, 'g', 'vegan', ['Fruits à coque', 'Sésame']],
    ]),
    preparation: 'Pétrir la farine avec l’eau jusqu’à souplesse, préparer la garniture puis enfermer chaque portion sans laisser de fissure.',
    cooking: 'Pocher les boulettes dans une eau frémissante et prolonger doucement la cuisson après leur remontée à la surface.',
    finish: 'Préparer le sirop au gingembre et à l’osmanthus, y déposer les tangyuan et servir dans des bols préchauffés.',
    prepTime: 38, cookTime: 15, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Hiver', diet: 'vegan', allergens: [], calories: 240, protein: 4,
    tip: 'Gardez la pâte couverte pendant le façonnage, car une surface sèche se fendrait et laisserait échapper la farce.', storage: 'Congeler les boulettes crues sur un plateau pendant un mois et les pocher directement encore gelées.', palette: ['#EFE1CC', '#A93B38'],
  },
  {
    key: 'yuebing', title: 'Gâteau de lune', nativeTitle: '月饼', romanizedTitle: 'yuèbǐng',
    description: 'Une enveloppe finement travaillée enferme une farce dense, moulée avec des motifs auspicieux puis cuite ou refroidie selon le style régional.',
    culturalNote: 'Offerts et partagés pendant la fête de la Mi-Automne, les gâteaux de lune portent des caractères de bon augure et expriment le lien entre proches éloignés.',
    category: 'Pâtisseries de fête', region: 'Toute la Chine', style: 'Pâtisserie cérémonielle',
    ingredients: ings(['farine de blé', 420, 'g'], ['sirop de sucre inverti', 280, 'g'], ['huile d’arachide', 105, 'ml'], ['eau alcaline alimentaire', 8, 'ml'], ['sucre', 90, 'g'], ['sel fin', 4, 'g']),
    variants: variants([
      ['guangshi-lianrong', 'cantonais au lotus', '广式莲蓉月饼', 'Guǎngshì liánróng yuèbǐng', 'pâte de graines de lotus', 650, 'g', 'vegan', ['Gluten', 'Arachides']],
      ['danhuang-lianrong', 'au lotus et jaune salé', '蛋黄莲蓉月饼', 'dànhuáng liánróng yuèbǐng', 'pâte de lotus et jaunes salés', 680, 'g', 'vegetarian', ['Gluten', 'Arachides', 'Œuf']],
      ['wuren', 'traditionnel aux cinq noix', '五仁月饼', 'wǔrén yuèbǐng', 'cinq noix, graines et fruits confits', 680, 'g', 'vegan', ['Gluten', 'Arachides', 'Fruits à coque', 'Sésame']],
      ['dousha', 'à la pâte de haricots rouges', '豆沙月饼', 'dòushā yuèbǐng', 'pâte de haricots rouges', 650, 'g', 'vegan', ['Gluten', 'Arachides']],
      ['zaoni', 'à la pâte de jujubes', '枣泥月饼', 'zǎoní yuèbǐng', 'pâte de jujubes rouges', 650, 'g', 'vegan', ['Gluten', 'Arachides']],
      ['yuntui', 'du Yunnan au jambon', '云腿月饼', 'yúntuǐ yuèbǐng', 'jambon du Yunnan et miel', 620, 'g', 'omnivore', ['Gluten', 'Arachides']],
      ['sushi-xianrou', 'feuilleté de Suzhou au porc', '苏式鲜肉月饼', 'Sūshì xiānròu yuèbǐng', 'porc frais assaisonné', 620, 'g', 'omnivore', ['Gluten', 'Arachides']],
      ['jingzhi-zilaibai', 'pékinois zilaibai', '京式自来白月饼', 'Jīngshì zìláibái yuèbǐng', 'fruits confits et graines', 600, 'g', 'vegan', ['Gluten', 'Arachides', 'Sésame']],
      ['chaoshi-yuni', 'de Chaozhou au taro', '潮式芋泥月饼', 'Cháoshì yùní yuèbǐng', 'purée de taro sucrée', 650, 'g', 'vegan', ['Gluten', 'Arachides']],
      ['lvdou', 'à la pâte de haricot mungo', '绿豆蓉月饼', 'lǜdòuróng yuèbǐng', 'pâte de haricots mungo', 650, 'g', 'vegan', ['Gluten', 'Arachides']],
    ]),
    preparation: 'Préparer la farce jusqu’à ce qu’elle se tienne, reposer la pâte puis peser enveloppes et centres pour un moulage régulier.',
    cooking: 'Enrober chaque cœur, presser dans le moule fariné puis cuire selon le style en contrôlant la coloration de la croûte.',
    finish: 'Refroidir complètement et laisser les gâteaux reposer afin que l’huile assouplisse la peau avant de les partager en quartiers.',
    prepTime: 50, cookTime: 25, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Automne', diet: 'vegan', allergens: ['Gluten', 'Arachides'], calories: 410, protein: 8,
    tip: 'Une farce assez sèche conserve les motifs du moule et empêche la croûte fine de se fissurer pendant la cuisson.', storage: 'Emballer séparément et conserver cinq jours dans une boîte fraîche, ou davantage selon la nature de la farce.', palette: ['#C78932', '#8D2F2A'],
  },
  {
    key: 'douhua', title: 'Douhua sucré et soyeux', nativeTitle: '甜豆花', romanizedTitle: 'tián dòuhuā',
    description: 'Un lait de soja fraîchement coagulé forme des pétales extrêmement tendres, nappés d’un sirop léger et de garnitures douces ou croquantes.',
    culturalNote: 'Le douhua se mange sucré dans de nombreuses régions méridionales, alors que le nord connaît aussi des versions salées; sa texture doit rester plus fragile que le tofu.',
    category: 'Crèmes de soja', region: 'Chine du Sud et du Sud-Ouest', style: 'Dessert de rue',
    ingredients: ings(['graines de soja jaunes', 360, 'g'], ['eau', 2.2, 'l'], ['glucono-delta-lactone', 5, 'g'], ['sucre candi', 150, 'g'], ['gingembre frais', 30, 'g'], ['écorce de mandarine séchée', 5, 'g']),
    variants: variants([
      ['guangdong-jiangzhi', 'cantonais au sirop de gingembre', '广东姜汁豆花', 'Guǎngdōng jiāngzhī dòuhuā', 'sirop de gingembre brun', 220, 'ml', 'vegan', ['Soja']],
      ['sichuan-hongtang', 'du Sichuan au sucre brun', '四川红糖豆花', 'Sìchuān hóngtáng dòuhuā', 'sirop de sucre brun', 220, 'ml', 'vegan', ['Soja']],
      ['guihua', 'au miel d’osmanthus', '桂花豆花', 'guìhuā dòuhuā', 'sirop d’osmanthus', 180, 'ml', 'vegan', ['Soja']],
      ['hongdou', 'aux haricots rouges', '红豆豆花', 'hóngdòu dòuhuā', 'haricots rouges sucrés', 300, 'g', 'vegan', ['Soja']],
      ['lvdou', 'aux haricots mungo', '绿豆豆花', 'lǜdòu dòuhuā', 'haricots mungo sucrés', 300, 'g', 'vegan', ['Soja']],
      ['huasheng', 'aux cacahuètes braisées', '花生豆花', 'huāshēng dòuhuā', 'cacahuètes douces mijotées', 260, 'g', 'vegan', ['Soja', 'Arachides']],
      ['heizhima', 'au sésame noir', '黑芝麻豆花', 'hēizhīma dòuhuā', 'pâte fluide de sésame noir', 180, 'g', 'vegan', ['Soja', 'Sésame']],
      ['yutou', 'au taro fondant', '芋头豆花', 'yùtou dòuhuā', 'dés de taro au sucre', 320, 'g', 'vegan', ['Soja']],
      ['jiuniang', 'au riz fermenté', '酒酿豆花', 'jiǔniàng dòuhuā', 'riz fermenté jiuniang', 300, 'g', 'vegan', ['Soja']],
      ['shuiguo', 'aux fruits frais', '水果豆花', 'shuǐguǒ dòuhuā', 'fruits frais de saison', 380, 'g', 'vegan', ['Soja']],
    ]),
    preparation: 'Tremper les graines, les mixer avec l’eau puis filtrer soigneusement le lait de soja sans presser de résidus grossiers.',
    cooking: 'Faire bouillir le lait, le verser sur le coagulant dilué et laisser prendre couvert sans déplacer le récipient.',
    finish: 'Prélever de larges pétales avec une cuillère plate, ajouter le sirop tiède puis disposer la garniture avec légèreté.',
    prepTime: 25, cookTime: 18, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: ['Soja'], calories: 185, protein: 9,
    tip: 'Le lait doit être suffisamment concentré et encore très chaud au contact du coagulant pour produire une prise délicate.', storage: 'Conserver le douhua couvert deux jours au frais et préparer les garnitures séparément avant chaque service.', palette: ['#EFE4CB', '#B8773A'],
  },
  {
    key: 'bingfen', title: 'Bingfen glacé du Sichuan', nativeTitle: '冰粉', romanizedTitle: 'bīngfěn',
    description: 'Une gelée presque transparente et très souple est servie froide avec sirop de sucre brun, fruits et éléments moelleux ou croustillants.',
    culturalNote: 'Le bingfen est un rafraîchissement emblématique du Sichuan et de Chongqing; la méthode traditionnelle extrait le gel des graines de Nicandra physalodes.',
    category: 'Gelées glacées', region: 'Sichuan et Chongqing', style: 'Dessert de rue estival',
    ingredients: ings(['graines de bingfen', 80, 'g'], ['eau minérale', 1.5, 'l'], ['eau de chaux alimentaire', 45, 'ml'], ['sucre brun', 240, 'g'], ['glace pilée', 500, 'g'], ['raisins secs', 100, 'g']),
    variants: variants([
      ['hongtang', 'classique au sucre brun', '红糖冰粉', 'hóngtáng bīngfěn', 'sirop de sucre brun', 260, 'ml', 'vegan', []],
      ['meigui', 'à la rose', '玫瑰冰粉', 'méiguī bīngfěn', 'confit de pétales de rose', 150, 'g', 'vegan', []],
      ['ciba', 'au ciba de riz gluant', '糍粑冰粉', 'cíbā bīngfěn', 'petits cubes de ciba', 300, 'g', 'vegan', []],
      ['laozao', 'au riz fermenté laozao', '醪糟冰粉', 'láozāo bīngfěn', 'riz gluant fermenté laozao', 320, 'g', 'vegan', []],
      ['shanzha', 'à l’aubépine', '山楂冰粉', 'shānzhā bīngfěn', 'lamelles d’aubépine confites', 180, 'g', 'vegan', []],
      ['xigua', 'à la pastèque', '西瓜冰粉', 'xīguā bīngfěn', 'pastèque fraîche', 420, 'g', 'vegan', []],
      ['guihua', 'à l’osmanthus', '桂花冰粉', 'guìhuā bīngfěn', 'miel végétal d’osmanthus', 150, 'g', 'vegan', []],
      ['shuiguo', 'aux fruits assortis', '水果冰粉', 'shuǐguǒ bīngfěn', 'fruits frais assortis', 450, 'g', 'vegan', []],
      ['huasheng-zhima', 'aux cacahuètes et sésame', '花生芝麻冰粉', 'huāshēng zhīma bīngfěn', 'cacahuètes et sésame grillés', 160, 'g', 'vegan', ['Arachides', 'Sésame']],
      ['sanxian', 'aux trois délices de Chengdu', '三鲜冰粉', 'sānxiān bīngfěn', 'riz fermenté, petites boules et tremella', 380, 'g', 'vegan', []],
    ]),
    preparation: 'Frotter les graines dans l’eau jusqu’à extraction du mucilage, filtrer puis doser précisément l’eau de chaux.',
    cooking: 'Mélanger sans fouetter, laisser la gelée prendre au froid et cuire séparément un sirop épais de sucre brun.',
    finish: 'Prélever la gelée en larges morceaux, ajouter glace, sirop et garniture seulement juste avant la dégustation.',
    prepTime: 24, cookTime: 10, difficulty: 'Facile', budget: 'Petit', season: 'Été', diet: 'vegan', allergens: [], calories: 170, protein: 2,
    tip: 'Trop d’eau de chaux donne une saveur minérale; ajoutez-la progressivement et cessez dès que la prise devient stable.', storage: 'Garder la gelée et le sirop séparés au frais pendant deux jours, sans ajouter la glace ni les fruits.', palette: ['#D9C6A0', '#A84B3E'],
  },
  {
    key: 'guihuagao', title: 'Gâteau d’osmanthus', nativeTitle: '桂花糕', romanizedTitle: 'guìhuā gāo',
    description: 'Une pâte de riz délicatement fleurie est cuite à la vapeur ou prise en gelée, donnant des bouchées tendres dont le parfum précède la douceur.',
    culturalNote: 'L’osmanthus parfume les douceurs de Jiangnan depuis des siècles; ces petits gâteaux évoquent particulièrement l’automne, saison de floraison de l’arbuste.',
    category: 'Gâteaux vapeur au riz', region: 'Jiangnan et Chine du Sud', style: 'Pâtisserie florale',
    ingredients: ings(['farine de riz', 300, 'g'], ['farine de riz gluant', 120, 'g'], ['sucre glace', 150, 'g'], ['eau', 230, 'ml'], ['osmanthus séché', 15, 'g'], ['huile neutre', 18, 'ml']),
    variants: variants([
      ['chuantong', 'classique à l’osmanthus', '传统桂花糕', 'chuántǒng guìhuā gāo', 'sirop d’osmanthus', 130, 'ml', 'vegan', []],
      ['hongzao', 'aux jujubes rouges', '红枣桂花糕', 'hóngzǎo guìhuā gāo', 'purée de jujubes rouges', 260, 'g', 'vegan', []],
      ['gouqi', 'aux baies de goji', '枸杞桂花糕', 'gǒuqǐ guìhuā gāo', 'baies de goji réhydratées', 120, 'g', 'vegan', []],
      ['lianou', 'à la fécule de lotus', '藕粉桂花糕', 'ǒufěn guìhuā gāo', 'fécule de racine de lotus', 160, 'g', 'vegan', []],
      ['mati', 'à la châtaigne d’eau', '马蹄桂花糕', 'mǎtí guìhuā gāo', 'châtaignes d’eau hachées', 280, 'g', 'vegan', []],
      ['lvdou', 'au haricot mungo', '绿豆桂花糕', 'lǜdòu guìhuā gāo', 'purée de haricots mungo', 300, 'g', 'vegan', []],
      ['zimi', 'au riz violet', '紫米桂花糕', 'zǐmǐ guìhuā gāo', 'riz gluant violet cuit', 320, 'g', 'vegan', []],
      ['fengmi', 'au miel', '蜂蜜桂花糕', 'fēngmì guìhuā gāo', 'miel', 120, 'g', 'vegetarian', []],
      ['hongtang', 'au sucre brun', '红糖桂花糕', 'hóngtáng guìhuā gāo', 'sucre brun chinois', 150, 'g', 'vegan', []],
      ['heizhima', 'au sésame noir', '黑芝麻桂花糕', 'hēizhīma guìhuā gāo', 'poudre de sésame noir', 120, 'g', 'vegan', ['Sésame']],
    ]),
    preparation: 'Humidifier progressivement les farines, tamiser les miettes obtenues puis les mêler au sucre sans les comprimer.',
    cooking: 'Répartir la pâte dans un moule chemisé, ajouter la garniture et cuire à vapeur vive en évitant toute condensation.',
    finish: 'Refroidir avant de démouler, badigeonner très légèrement de sirop d’osmanthus puis découper en petites pièces nettes.',
    prepTime: 28, cookTime: 30, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Automne', diet: 'vegan', allergens: [], calories: 205, protein: 3,
    tip: 'La farine doit ressembler à du sable humide après tamisage; une pâte pétrie donnerait un gâteau lourd et collant.', storage: 'Conserver deux jours dans une boîte hermétique et réchauffer quelques minutes à la vapeur avant le service.', palette: ['#E0B448', '#877A3B'],
  },
  {
    key: 'jiandui', title: 'Jiandui au sésame', nativeTitle: '煎堆', romanizedTitle: 'jiānduī',
    description: 'Une coque de riz gluant couverte de sésame gonfle dans l’huile autour d’une farce douce, avec un extérieur croustillant et un intérieur creux.',
    culturalNote: 'Connu comme jiandui dans le Guangdong et ma tuan dans le bas Yangzi, ce beignet rond est associé à la prospérité car il prend du volume en cuisant.',
    category: 'Beignets de riz gluant', region: 'Guangdong et Jiangnan', style: 'Pâtisserie frite',
    ingredients: ings(['farine de riz gluant', 430, 'g'], ['sucre', 125, 'g'], ['eau tiède', 245, 'ml'], ['graines de sésame blanc', 170, 'g'], ['huile d’arachide', 900, 'ml'], ['levure chimique', 4, 'g']),
    variants: variants([
      ['dousha', 'à la pâte de haricots rouges', '豆沙煎堆', 'dòushā jiānduī', 'pâte de haricots rouges', 330, 'g', 'vegan', ['Sésame', 'Arachides']],
      ['lianrong', 'à la pâte de lotus', '莲蓉煎堆', 'liánróng jiānduī', 'pâte de graines de lotus', 330, 'g', 'vegan', ['Sésame', 'Arachides']],
      ['heizhima', 'au sésame noir', '黑芝麻煎堆', 'hēizhīma jiānduī', 'pâte de sésame noir', 320, 'g', 'vegan', ['Sésame', 'Arachides']],
      ['huasheng', 'à la cacahuète', '花生煎堆', 'huāshēng jiānduī', 'pâte de cacahuètes', 320, 'g', 'vegan', ['Sésame', 'Arachides']],
      ['lvdou', 'au haricot mungo', '绿豆煎堆', 'lǜdòu jiānduī', 'pâte de haricots mungo', 330, 'g', 'vegan', ['Sésame', 'Arachides']],
      ['yuni', 'au taro de Chaozhou', '芋泥煎堆', 'yùní jiānduī', 'purée de taro sucrée', 330, 'g', 'vegan', ['Sésame', 'Arachides']],
      ['zishu', 'à la patate douce violette', '紫薯煎堆', 'zǐshǔ jiānduī', 'purée de patate douce violette', 330, 'g', 'vegan', ['Sésame', 'Arachides']],
      ['yezi', 'à la noix de coco', '椰蓉煎堆', 'yēróng jiānduī', 'noix de coco râpée sucrée', 300, 'g', 'vegan', ['Sésame', 'Arachides']],
      ['zaoni', 'à la pâte de jujubes', '枣泥煎堆', 'zǎoní jiānduī', 'pâte de jujubes rouges', 320, 'g', 'vegan', ['Sésame', 'Arachides']],
      ['kongxin', 'cantonais creux', '空心煎堆', 'kōngxīn jiānduī', 'sucre candi pulvérisé', 170, 'g', 'vegan', ['Sésame', 'Arachides']],
    ]),
    preparation: 'Former une pâte souple avec farine, sucre et eau, diviser puis enfermer la farce en chassant toutes les poches d’air.',
    cooking: 'Rouler dans le sésame et frire à chaleur modérée en pressant doucement les boules pour favoriser leur gonflement.',
    finish: 'Égoutter longuement sur une grille et laisser tiédir afin que la coque se raffermisse avant de servir.',
    prepTime: 35, cookTime: 18, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegan', allergens: ['Sésame', 'Arachides'], calories: 275, protein: 5,
    tip: 'Une huile trop chaude colore le sésame avant que la vapeur intérieure ait eu le temps de faire gonfler la coque.', storage: 'Consommer le jour même ou rendre le croustillant quelques minutes au four sans remettre les pièces dans l’huile.', palette: ['#D2A542', '#7A3E29'],
  },
  {
    key: 'shaqima', title: 'Sachima au maltose', nativeTitle: '沙琪玛', romanizedTitle: 'shāqímǎ',
    description: 'De fins rubans de pâte frite sont liés par un sirop de maltose, tassés sans excès puis découpés en pavés légers et friables.',
    culturalNote: 'D’origine mandchoue, le sachima est devenu une douceur familière dans toute la Chine; son nom et sa texture connaissent plusieurs variantes régionales.',
    category: 'Confiseries de pâte frite', region: 'Nord-Est et toute la Chine', style: 'Confiserie mandchoue',
    ingredients: ings(['farine de blé', 420, 'g'], ['œufs', 6, 'pièces'], ['maltose', 260, 'g'], ['sucre', 120, 'g'], ['huile d’arachide', 800, 'ml'], ['eau', 90, 'ml']),
    variants: variants([
      ['chuantong', 'mandchou classique', '传统沙琪玛', 'chuántǒng shāqímǎ', 'raisins secs', 130, 'g', 'vegetarian', ['Gluten', 'Œuf', 'Arachides']],
      ['heizhima', 'au sésame noir', '黑芝麻沙琪玛', 'hēizhīma shāqímǎ', 'graines de sésame noir', 100, 'g', 'vegetarian', ['Gluten', 'Œuf', 'Arachides', 'Sésame']],
      ['huasheng', 'aux cacahuètes', '花生沙琪玛', 'huāshēng shāqímǎ', 'cacahuètes grillées', 150, 'g', 'vegetarian', ['Gluten', 'Œuf', 'Arachides']],
      ['jianguo', 'aux fruits à coque', '坚果沙琪玛', 'jiānguǒ shāqímǎ', 'noix et amandes grillées', 160, 'g', 'vegetarian', ['Gluten', 'Œuf', 'Arachides', 'Fruits à coque']],
      ['guihua', 'à l’osmanthus', '桂花沙琪玛', 'guìhuā shāqímǎ', 'sirop d’osmanthus', 120, 'ml', 'vegetarian', ['Gluten', 'Œuf', 'Arachides']],
      ['hongtang', 'au sucre brun', '红糖沙琪玛', 'hóngtáng shāqímǎ', 'sucre brun chinois', 150, 'g', 'vegetarian', ['Gluten', 'Œuf', 'Arachides']],
      ['niunai', 'au lait', '牛奶沙琪玛', 'niúnǎi shāqímǎ', 'lait en poudre entier', 80, 'g', 'vegetarian', ['Gluten', 'Œuf', 'Arachides', 'Lait']],
      ['shanzha', 'à l’aubépine', '山楂沙琪玛', 'shānzhā shāqímǎ', 'lamelles d’aubépine', 140, 'g', 'vegetarian', ['Gluten', 'Œuf', 'Arachides']],
      ['nangua', 'aux graines de courge', '南瓜籽沙琪玛', 'nánguāzǐ shāqímǎ', 'graines de courge grillées', 130, 'g', 'vegetarian', ['Gluten', 'Œuf', 'Arachides']],
      ['haitai', 'salé aux algues', '海苔沙琪玛', 'hǎitái shāqímǎ', 'algues nori émiettées', 45, 'g', 'vegetarian', ['Gluten', 'Œuf', 'Arachides']],
    ]),
    preparation: 'Pétrir farine et œufs, laisser détendre puis abaisser et couper des rubans minces en les séparant avec un peu de farine.',
    cooking: 'Frire brièvement les rubans, cuire maltose et sucre jusqu’au bon fil puis enrober rapidement toute la pâte.',
    finish: 'Tasser très légèrement dans un cadre huilé, ajouter la garniture et découper avant refroidissement complet du sirop.',
    prepTime: 38, cookTime: 20, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', diet: 'vegetarian', allergens: ['Gluten', 'Œuf', 'Arachides'], calories: 305, protein: 6,
    tip: 'Ne compactez pas fortement les rubans, car les petites poches d’air donnent au sachima sa légèreté caractéristique.', storage: 'Conserver une semaine à température ambiante dans une boîte sèche et hermétique, loin de toute humidité.', palette: ['#D6A845', '#8B552F'],
  },
  {
    key: 'xingrendoufu', title: 'Tofu d’amande frais', nativeTitle: '杏仁豆腐', romanizedTitle: 'xìngrén dòufu',
    description: 'Un lait parfumé aux noyaux d’abricot doux est pris en gelée très tendre, découpé en losanges puis servi froid dans un sirop clair.',
    culturalNote: 'Malgré son nom, le tofu d’amande ne contient pas nécessairement de soja; cette douceur cantonaise et pékinoise doit sa blancheur aux noyaux appelés xingren.',
    category: 'Gelées aux noyaux', region: 'Guangdong et Pékin', style: 'Dessert frais',
    ingredients: ings(['amandes d’abricot douces', 180, 'g'], ['eau', 1.2, 'l'], ['agar-agar', 10, 'g'], ['sucre candi', 150, 'g'], ['extrait d’amande amère', 2, 'ml'], ['sel fin', 2, 'g']),
    variants: variants([
      ['guihua', 'au sirop d’osmanthus', '桂花杏仁豆腐', 'guìhuā xìngrén dòufu', 'sirop d’osmanthus', 180, 'ml', 'vegan', ['Fruits à coque']],
      ['lizhi', 'aux litchis', '荔枝杏仁豆腐', 'lìzhī xìngrén dòufu', 'litchis frais ou au sirop', 360, 'g', 'vegan', ['Fruits à coque']],
      ['longyan', 'aux longanes', '龙眼杏仁豆腐', 'lóngyǎn xìngrén dòufu', 'longanes dénoyautés', 340, 'g', 'vegan', ['Fruits à coque']],
      ['mangguo', 'à la mangue', '芒果杏仁豆腐', 'mángguǒ xìngrén dòufu', 'mangue mûre', 380, 'g', 'vegan', ['Fruits à coque']],
      ['gouqi', 'aux baies de goji', '枸杞杏仁豆腐', 'gǒuqǐ xìngrén dòufu', 'baies de goji', 90, 'g', 'vegan', ['Fruits à coque']],
      ['shanzha', 'à l’aubépine', '山楂杏仁豆腐', 'shānzhā xìngrén dòufu', 'compotée d’aubépine', 240, 'g', 'vegan', ['Fruits à coque']],
      ['jiuniang', 'au riz fermenté', '酒酿杏仁豆腐', 'jiǔniàng xìngrén dòufu', 'riz gluant fermenté', 280, 'g', 'vegan', ['Fruits à coque']],
      ['yezi', 'au lait de coco', '椰香杏仁豆腐', 'yēxiāng xìngrén dòufu', 'lait de coco', 300, 'ml', 'vegan', ['Fruits à coque']],
      ['moli', 'au jasmin', '茉莉杏仁豆腐', 'mòlì xìngrén dòufu', 'infusion de jasmin', 240, 'ml', 'vegan', ['Fruits à coque']],
      ['shuiguo', 'aux fruits assortis', '什锦水果杏仁豆腐', 'shíjǐn shuǐguǒ xìngrén dòufu', 'fruits frais assortis', 420, 'g', 'vegan', ['Fruits à coque']],
    ]),
    preparation: 'Tremper puis mixer les noyaux avec l’eau, filtrer le lait obtenu et préparer séparément la garniture choisie.',
    cooking: 'Porter le lait à frémissement avec sucre et agar, maintenir une courte ébullition puis verser sans créer de mousse.',
    finish: 'Laisser prendre au froid, découper en losanges délicats et verser le sirop avec la garniture au dernier moment.',
    prepTime: 22, cookTime: 12, difficulty: 'Facile', budget: 'Petit', season: 'Été', diet: 'vegan', allergens: ['Fruits à coque'], calories: 165, protein: 4,
    tip: 'Dosez peu d’agar pour conserver un tremblement délicat; une gelée trop ferme perdrait le caractère du dessert.', storage: 'Réfrigérer deux jours dans son moule couvert et ajouter fruits ou sirop seulement au moment du service.', palette: ['#F2E7CF', '#C1854B'],
  },
  {
    key: 'babaofan', title: 'Riz aux huit trésors', nativeTitle: '八宝饭', romanizedTitle: 'bābǎofàn',
    description: 'Un dôme de riz gluant brillant cache une couche de pâte douce et présente en surface fruits secs, graines et noix disposés avec symétrie.',
    culturalNote: 'Servi au Nouvel An lunaire et lors des banquets du Jiangnan, le riz aux huit trésors associe abondance, douceur et symboles favorables dans un même moule.',
    category: 'Riz gluant de fête', region: 'Jiangnan et Shanghai', style: 'Dessert de banquet',
    ingredients: ings(['riz gluant', 620, 'g'], ['sucre', 150, 'g'], ['saindoux', 75, 'g'], ['jujubes rouges', 100, 'g'], ['graines de lotus', 100, 'g'], ['raisins secs', 80, 'g']),
    variants: variants([
      ['shanghai-dousha', 'shanghaïen aux haricots rouges', '上海豆沙八宝饭', 'Shànghǎi dòushā bābǎofàn', 'pâte de haricots rouges', 360, 'g', 'omnivore', []],
      ['lianrong', 'à la pâte de lotus', '莲蓉八宝饭', 'liánróng bābǎofàn', 'pâte de graines de lotus', 360, 'g', 'omnivore', []],
      ['hongzao', 'aux jujubes rouges', '红枣八宝饭', 'hóngzǎo bābǎofàn', 'jujubes rouges supplémentaires', 220, 'g', 'omnivore', []],
      ['jianguo', 'aux fruits à coque', '坚果八宝饭', 'jiānguǒ bābǎofàn', 'noix, amandes et pignons', 240, 'g', 'omnivore', ['Fruits à coque']],
      ['guihua', 'au sirop d’osmanthus', '桂花八宝饭', 'guìhuā bābǎofàn', 'sirop d’osmanthus', 160, 'ml', 'omnivore', []],
      ['zimi', 'au riz gluant violet', '紫米八宝饭', 'zǐmǐ bābǎofàn', 'riz gluant violet', 360, 'g', 'omnivore', []],
      ['hongmi', 'au riz rouge', '红米八宝饭', 'hóngmǐ bābǎofàn', 'riz rouge gluant', 360, 'g', 'omnivore', []],
      ['banli', 'aux châtaignes', '板栗八宝饭', 'bǎnlì bābǎofàn', 'châtaignes cuites', 300, 'g', 'omnivore', []],
      ['longyan', 'aux longanes séchés', '桂圆八宝饭', 'guìyuán bābǎofàn', 'longanes séchés', 180, 'g', 'omnivore', []],
      ['ningbo', 'à la manière de Ningbo', '宁波八宝饭', 'Níngbō bābǎofàn', 'melon confit et graines variées', 260, 'g', 'omnivore', ['Fruits à coque']],
    ]),
    preparation: 'Tremper puis cuire le riz à la vapeur, l’assaisonner chaud et huiler généreusement un bol résistant à la chaleur.',
    cooking: 'Disposer les fruits en motif, tasser une couche de riz, ajouter la farce puis refermer et cuire une seconde fois à la vapeur.',
    finish: 'Démouler sur un plat chaud et napper d’un sirop léger pour faire briller le dôme sans masquer son dessin.',
    prepTime: 35, cookTime: 55, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Hiver', diet: 'omnivore', allergens: [], calories: 390, protein: 6,
    tip: 'Tassez suffisamment pour tenir au démoulage, mais sans écraser les grains qui doivent rester perceptibles et brillants.', storage: 'Réfrigérer trois jours dans le moule couvert puis remettre longuement à température à la vapeur avant de démouler.', palette: ['#8C3C38', '#D7A543'],
  },
  {
    key: 'niangao', title: 'Nian gao sucré', nativeTitle: '甜年糕', romanizedTitle: 'tián niángāo',
    description: 'Une pâte dense de riz gluant et de sucre cuit lentement à la vapeur jusqu’à devenir lisse, élastique et facile à trancher après repos.',
    culturalNote: 'Le nian gao est une douceur majeure du Nouvel An chinois; son nom évoque une progression annuelle et sa texture collante symbolise la cohésion familiale.',
    category: 'Gâteaux de riz du Nouvel An', region: 'Toute la Chine', style: 'Cuisine festive',
    ingredients: ings(['farine de riz gluant', 520, 'g'], ['eau', 420, 'ml'], ['sucre brun', 230, 'g'], ['huile neutre', 30, 'ml'], ['gingembre frais', 25, 'g'], ['jujubes rouges', 90, 'g']),
    variants: variants([
      ['guangdong-hongtang', 'cantonais au sucre brun', '广东红糖年糕', 'Guǎngdōng hóngtáng niángāo', 'sucre brun en plaque', 180, 'g', 'vegan', []],
      ['hainan-yezi', 'de Hainan à la noix de coco', '海南椰子年糕', 'Hǎinán yēzi niángāo', 'lait et chair de coco', 380, 'g', 'vegan', []],
      ['fujian-baitang', 'du Fujian au sucre blanc', '福建白糖年糕', 'Fújiàn báitáng niángāo', 'sucre blanc', 210, 'g', 'vegan', []],
      ['suzhou-guihua', 'de Suzhou à l’osmanthus', '苏州桂花糖年糕', 'Sūzhōu guìhuā táng niángāo', 'sirop d’osmanthus', 150, 'ml', 'vegan', []],
      ['hongdou', 'aux haricots rouges', '红豆年糕', 'hóngdòu niángāo', 'haricots rouges sucrés', 320, 'g', 'vegan', []],
      ['hongzao', 'aux jujubes', '红枣年糕', 'hóngzǎo niángāo', 'jujubes rouges supplémentaires', 220, 'g', 'vegan', []],
      ['nangua', 'à la courge', '南瓜年糕', 'nánguā niángāo', 'purée de courge', 360, 'g', 'vegan', []],
      ['zishu', 'à la patate douce violette', '紫薯年糕', 'zǐshǔ niángāo', 'purée de patate douce violette', 360, 'g', 'vegan', []],
      ['heizhima', 'au sésame noir', '黑芝麻年糕', 'hēizhīma niángāo', 'poudre de sésame noir', 130, 'g', 'vegan', ['Sésame']],
      ['huangjin', 'doré poêlé à l’œuf', '黄金煎年糕', 'huángjīn jiān niángāo', 'œufs battus pour la poêle', 5, 'pièces', 'vegetarian', ['Œuf']],
    ]),
    preparation: 'Dissoudre le sucre dans l’eau chaude, incorporer progressivement la farine et passer la pâte au tamis pour éliminer les grumeaux.',
    cooking: 'Verser dans un moule huilé, ajouter la garniture et cuire longtemps à vapeur régulière jusqu’à prise complète du centre.',
    finish: 'Laisser refroidir une nuit avant de trancher; servir tel quel ou poêler doucement les tranches selon la tradition choisie.',
    prepTime: 22, cookTime: 75, difficulty: 'Facile', budget: 'Petit', season: 'Hiver', diet: 'vegan', allergens: [], calories: 285, protein: 4,
    tip: 'Le repos complet transforme la masse brûlante et collante en un gâteau ferme que le couteau huilé peut découper nettement.', storage: 'Garder cinq jours au réfrigérateur bien emballé ou congeler les tranches séparées pendant un mois.', palette: ['#A95739', '#D3AC55'],
  },
]

const dietRank: Record<Diet, number> = { vegan: 0, vegetarian: 1, omnivore: 2 }
const labels = (a: Diet, b: Diet): string[] => {
  const diet = dietRank[a] >= dietRank[b] ? a : b
  if (diet === 'vegan') return ['Végétalien', 'Végétarien', 'Pescétarien']
  if (diet === 'vegetarian') return ['Végétarien', 'Pescétarien']
  return ['Omnivore']
}

const slugify = (value: string): string => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const buildRecipe = (family: Family, variant: Variant, familyIndex: number, variantIndex: number): Recipe => {
  const number = 701 + familyIndex * 10 + variantIndex
  const prepTime = family.prepTime + (variantIndex % 3) * 2
  const familyKey = `cn-dessert-${family.key}`
  const title = `${family.title} — ${variant.title}`
  return {
    id: `cn-${number}-${familyKey.slice(3)}-${variant.key}`,
    slug: `cn-${slugify(title)}`,
    country: 'CN', region: family.region, style: family.style, role: 'Dessert', familyKey,
    title, nativeTitle: `${family.nativeTitle} · ${variant.nativeTitle}`, romanizedTitle: `${family.romanizedTitle} — ${variant.romanizedTitle}`,
    description: `${family.description} Cette interprétation ${variant.title} met précisément en valeur ${variant.ingredient.item} dans le respect de la texture traditionnelle.`,
    culturalNote: family.culturalNote, category: family.category, mealTypes: ['dessert'],
    prepTime, cookTime: family.cookTime, totalTime: prepTime + family.cookTime, difficulty: family.difficulty, budget: family.budget, servings: 6,
    ingredients: [...family.ingredients, { ...variant.ingredient }].map((ingredient) => ({ ...ingredient })),
    steps: [
      `Peser tous les ingrédients et préparer ${variant.ingredient.item} avec soin avant de commencer la recette.`,
      family.preparation,
      `Traiter ${variant.ingredient.item} selon sa nature puis le réserver à la bonne température pour préserver sa texture.`,
      family.cooking,
      family.finish,
    ],
    tags: unique(['Chine', 'dessert', 'fait maison', family.category.toLowerCase(), family.region, family.style.toLowerCase(), variant.ingredient.item.toLowerCase()]),
    dietary: labels(family.diet, variant.diet), allergens: unique([...family.allergens, ...variant.allergens]), season: family.season,
    mainIngredient: variant.ingredient.item, calories: family.calories + (variantIndex % 5) * 16, protein: family.protein + (variantIndex % 3),
    familyScore: Math.round((4.8 - (variantIndex % 4) * 0.1) * 10) / 10, batchable: true, bentoSafe: false, leftoverFriendly: true,
    tip: family.tip, storage: family.storage, emoji: '🥮', palette: [...family.palette],
  }
}

export const chineseDessertRecipes: Recipe[] = families.flatMap((family, familyIndex) =>
  family.variants.map((variant, variantIndex) => buildRecipe(family, variant, familyIndex, variantIndex)),
)

export const chineseDessertPhotoQueries: Record<string, readonly string[]> = {
  'cn-dessert-tangyuan': ['Tangyuan', '汤圆 元宵节 中国', 'sweet tangyuan -package -logo'],
  'cn-dessert-yuebing': ['Mooncake', '月饼 中秋节 中国', 'Chinese yuebing cut open -box -logo'],
  'cn-dessert-douhua': ['Douhua', '甜豆花 中国 甜品', 'sweet tofu pudding douhua -savory -menu'],
  'cn-dessert-bingfen': ['Bingfen', '四川冰粉 红糖', 'ice jelly bingfen Chengdu -package -logo'],
  'cn-dessert-guihuagao': ['Osmanthus cake', '桂花糕 江南', 'gui hua gao dessert -soap -cosmetic'],
  'cn-dessert-jiandui': ['Chinese sesame balls', '煎堆 广东 点心', 'Chinese sesame balls jiandui -package -logo'],
  'cn-dessert-shaqima': ['Sachima', '沙琪玛 满族 糕点', 'shaqima pastry -wrapper -logo'],
  'cn-dessert-xingrendoufu': ['Almond tofu', '杏仁豆腐 甜品', 'xingren doufu jelly -savory -menu'],
  'cn-dessert-babaofan': ['Eight treasure rice', '八宝饭 上海 甜品', 'ba bao fan dessert -instant -package'],
  'cn-dessert-niangao': ['Nian gao', '甜年糕 春节 中国', 'Chinese sweet rice cake niangao -savory -package'],
}

const ids = chineseDessertRecipes.map((recipe) => recipe.id)
const uniqueFields = [ids, chineseDessertRecipes.map((recipe) => recipe.slug), chineseDessertRecipes.map((recipe) => recipe.title), chineseDessertRecipes.map((recipe) => recipe.nativeTitle), chineseDessertRecipes.map((recipe) => recipe.romanizedTitle)]

if (families.length !== 10 || families.some((family) => family.variants.length !== 10) || chineseDessertRecipes.length !== 100) {
  throw new Error('Le catalogue chinois de desserts doit contenir exactement dix familles de dix variantes.')
}
if (!ids.every((id, index) => id.startsWith(`cn-${701 + index}-`)) || uniqueFields.some((values) => new Set(values).size !== 100)) {
  throw new Error('Les desserts chinois doivent utiliser la plage cn-701 à cn-800 sans doublon.')
}
if (chineseDessertRecipes.some((recipe) => recipe.country !== 'CN' || recipe.role !== 'Dessert' || recipe.mealTypes.join('|') !== 'dessert'
  || !recipe.familyKey.startsWith('cn-dessert-') || recipe.description.length <= 80 || recipe.culturalNote.length <= 80
  || recipe.ingredients.length < 6 || recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0)
  || recipe.steps.length < 5 || recipe.steps.some((step) => step.length <= 25) || recipe.tags.length < 5)) {
  throw new Error('Une recette de dessert chinoise ne respecte pas les contraintes de contenu.')
}
if (Object.keys(chineseDessertPhotoQueries).length !== 10 || families.some((family) => !chineseDessertPhotoQueries[`cn-dessert-${family.key}`])) {
  throw new Error('Chaque famille de desserts chinois doit avoir plusieurs requêtes photo ciblées.')
}
