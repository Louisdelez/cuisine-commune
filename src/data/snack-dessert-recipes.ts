import type { Ingredient, Recipe } from '../types'

type SweetMoment = 'snack' | 'dessert'
type SweetRole = 'Goûter' | 'Dessert'
type DietLevel = 'vegan' | 'vegetarian'

interface SweetVariant {
  key: string
  fr: string
  ja: string
  romanizedTitle: string
  mainIngredient: string
  ingredients: Ingredient[]
  action: string
  calories: number
  protein: number
  diet: DietLevel
  allergens: string[]
  tags: string[]
}

interface SweetFamily {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  description: string
  culturalNote: string
  category: string
  moment: SweetMoment
  role: SweetRole
  region: string
  style: Recipe['style']
  servings: number
  variants: readonly SweetVariant[]
  baseIngredients: Ingredient[]
  steps: string[]
  prepTime: number
  cookTime: number
  baseCalories: number
  baseProtein: number
  diet: DietLevel
  allergens: string[]
  difficulty: Recipe['difficulty']
  budget: Recipe['budget']
  season: Recipe['season']
  tags: string[]
  familyScore: number
  batchable: boolean
  bentoSafe: boolean
  leftoverFriendly: boolean
  tip: string
  storage: string
  emoji: string
  palette: [string, string]
}

type FamilyInput = Omit<SweetFamily,
  | 'role'
  | 'region'
  | 'style'
  | 'servings'
  | 'difficulty'
  | 'budget'
  | 'season'
  | 'tags'
  | 'familyScore'
  | 'batchable'
  | 'bentoSafe'
  | 'leftoverFriendly'
  | 'emoji'
  | 'palette'
> & Partial<Pick<SweetFamily,
  | 'region'
  | 'style'
  | 'servings'
  | 'difficulty'
  | 'budget'
  | 'season'
  | 'tags'
  | 'familyScore'
  | 'batchable'
  | 'bentoSafe'
  | 'leftoverFriendly'
  | 'emoji'
  | 'palette'
>>

const ing = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
})

const v = (
  key: string,
  fr: string,
  ja: string,
  romanizedTitle: string,
  mainIngredient: string,
  ingredients: Ingredient[],
  action: string,
  calories: number,
  protein: number,
  diet: DietLevel = 'vegan',
  allergens: string[] = [],
  tags: string[] = [],
): SweetVariant => ({ key, fr, ja, romanizedTitle, mainIngredient, ingredients, action, calories, protein, diet, allergens, tags })

const family = (value: FamilyInput): SweetFamily => ({
  role: value.moment === 'snack' ? 'Goûter' : 'Dessert',
  region: 'Tout le Japon',
  style: 'Washoku',
  servings: 6,
  difficulty: 'Facile',
  budget: 'Petit',
  season: 'Toute l’année',
  tags: [],
  familyScore: 4.7,
  batchable: true,
  bentoSafe: value.moment === 'snack',
  leftoverFriendly: true,
  emoji: value.moment === 'snack' ? '🍡' : '🍮',
  palette: value.moment === 'snack' ? ['#E7B4A6', '#70483F'] : ['#E7C9D8', '#65465C'],
  ...value,
})

const snackFamilies: SweetFamily[] = [
  family({
    key: 'oyatsu-daifuku', title: 'Daifuku moelleux', nativeTitle: '大福', romanizedTitle: 'daifuku',
    description: 'Une enveloppe de mochi souple façonnée autour d’une garniture japonaise, pour une bouchée douce à l’heure du thé.',
    culturalNote: 'Le daifuku appartient à la grande famille des wagashi. Sa pâte doit rester tendre et sa garniture assez ferme pour être enfermée proprement.',
    category: 'Wagashi et mochi', moment: 'snack', servings: 8,
    baseIngredients: [ing('farine de riz gluant shiratamako', 180, 'g'), ing('sucre', 75, 'g'), ing('eau', 210, 'ml'), ing('fécule de pomme de terre', 55, 'g'), ing('sirop de riz', 18, 'g'), ing('sel fin', 1, 'g')],
    steps: ['{{variantAction}}', 'Mélanger le shiratamako, le sucre, le sel, le sirop de riz et l’eau jusqu’à disparition complète des grumeaux.', 'Cuire la pâte couverte à la vapeur 12 minutes, puis la travailler avec une spatule humide jusqu’à ce qu’elle soit brillante et élastique.', 'Poudrer le plan de travail de fécule, déposer la pâte encore chaude et la diviser en huit portions égales sans la dessécher.', 'Aplatir chaque portion, enfermer {{variant}}, pincer la fermeture puis retourner le daifuku et retirer l’excès de fécule.'],
    prepTime: 24, cookTime: 12, baseCalories: 105, baseProtein: 1, diet: 'vegan', allergens: [], difficulty: 'Intermédiaire',
    tip: 'Travaillez la pâte tant qu’elle est chaude avec des mains bien poudrées : froide, elle se déchire au pliage.',
    storage: 'Conserver à température fraîche dans une boîte hermétique et consommer sous 24 heures; éviter le réfrigérateur qui durcit le mochi.',
    variants: [
      v('tsubuan', 'anko tsubuan', '粒あん', 'tsubuan', 'haricots azuki', [ing('anko tsubuan', 320, 'g')], 'Former huit boules d’anko tsubuan de 40 g et les raffermir 15 minutes au frais.', 58, 2),
      v('koshian', 'anko koshian', 'こしあん', 'koshian', 'haricots azuki', [ing('anko koshian', 320, 'g')], 'Portionner le koshian en huit boules lisses et les réserver sur un plateau.', 55, 2),
      v('ichigo', 'fraise et anko', 'いちご大福', 'ichigo daifuku', 'fraise', [ing('petites fraises', 8, 'pièces'), ing('anko koshian', 240, 'g')], 'Sécher les fraises, les couvrir chacune de 30 g de koshian en laissant leur pointe visible, puis refroidir.', 62, 2),
      v('mame', 'haricots noirs', '豆大福', 'mame daifuku', 'haricots noirs', [ing('haricots noirs cuits non sucrés', 120, 'g'), ing('anko tsubuan', 240, 'g')], 'Sécher les haricots noirs, les incorporer délicatement à la pâte cuite et former huit boules d’anko.', 65, 3, 'vegan', [], ['mame']),
      v('yomogi', 'armoise yomogi', 'よもぎ大福', 'yomogi daifuku', 'yomogi', [ing('poudre de yomogi', 10, 'g'), ing('anko tsubuan', 300, 'g')], 'Délayer le yomogi dans une cuillère d’eau chaude et l’incorporer à la pâte; former huit boules d’anko.', 58, 2, 'vegan', [], ['herbacé']),
      v('matcha', 'matcha et shiroan', '抹茶白あん', 'matcha shiroan', 'matcha', [ing('shiroan', 300, 'g'), ing('matcha', 7, 'g')], 'Tamiser le matcha dans le shiroan, mélanger sans marbrures puis former huit portions.', 56, 2, 'vegan', [], ['matcha']),
      v('kuri', 'châtaigne', '栗大福', 'kuri daifuku', 'châtaigne', [ing('châtaignes confites égouttées', 160, 'g'), ing('shiroan', 220, 'g')], 'Enrober chaque demi-châtaigne de shiroan et rouler huit garnitures compactes.', 78, 2, 'vegan', ['Fruits à coque'], ['automne']),
      v('mikan', 'mandarine mikan', 'みかん大福', 'mikan daifuku', 'mandarine', [ing('petites mandarines pelées', 8, 'pièces'), ing('shiroan', 200, 'g')], 'Sécher parfaitement les mandarines et les masquer d’une fine couche de shiroan.', 67, 2, 'vegan', [], ['fruit']),
      v('kinako', 'kinako et kuromitsu', 'きなこ黒蜜', 'kinako kuromitsu', 'kinako', [ing('kinako', 35, 'g'), ing('sirop kuromitsu', 60, 'ml'), ing('anko', 240, 'g')], 'Former huit boules d’anko; mélanger la moitié du kinako à la fécule et réserver le kuromitsu pour le service.', 72, 3, 'vegan', ['Soja'], ['kinako']),
      v('nama-choco', 'chocolat fondant', '生チョコ大福', 'nama choko daifuku', 'chocolat', [ing('chocolat noir', 180, 'g'), ing('crème entière', 90, 'ml'), ing('cacao non sucré', 18, 'g')], 'Faire fondre chocolat et crème, couler huit petites portions, les congeler 25 minutes puis les poudrer de cacao.', 105, 2, 'vegetarian', ['Lait'], ['moderne']),
    ],
  }),
  family({
    key: 'oyatsu-dorayaki', title: 'Dorayaki maison', nativeTitle: 'どら焼き', romanizedTitle: 'dorayaki',
    description: 'Deux pancakes japonais souples au miel entourent une garniture onctueuse, facile à emporter pour le goûter.',
    culturalNote: 'Le dorayaki moderne est associé aux pâtisseries de quartier et aux goûters familiaux; ses disques doivent rester moelleux plutôt que croustillants.',
    category: 'Gâteaux japonais', moment: 'snack', style: 'Moderne', servings: 6,
    baseIngredients: [ing('farine de blé', 190, 'g'), ing('œufs', 3, 'pièces'), ing('sucre', 85, 'g'), ing('miel', 30, 'g'), ing('levure chimique', 5, 'g'), ing('eau', 75, 'ml'), ing('huile neutre', 10, 'ml')],
    steps: ['{{variantAction}}', 'Fouetter les œufs avec le sucre et le miel, puis incorporer la farine et la levure tamisées sans trop travailler.', 'Ajouter l’eau progressivement, couvrir et laisser reposer la pâte 20 minutes afin qu’elle s’étale régulièrement.', 'Huiler à peine une poêle, cuire douze disques identiques à feu doux et les retourner lorsque les bulles restent ouvertes.', 'Laisser tiédir sous un linge, répartir {{variant}} sur six disques, fermer avec les autres et presser doucement les bords.'],
    prepTime: 22, cookTime: 18, baseCalories: 145, baseProtein: 4, diet: 'vegetarian', allergens: ['Gluten', 'Œuf'],
    tip: 'Essuyez l’huile après chaque fournée : une poêle presque sèche donne la surface brune et uniforme caractéristique.',
    storage: 'Emballer individuellement et garder 2 jours au réfrigérateur; laisser revenir 15 minutes à température avant de servir.',
    variants: [
      v('tsubuan', 'anko tsubuan', '粒あん', 'tsubuan', 'haricots azuki', [ing('anko tsubuan', 360, 'g')], 'Assouplir le tsubuan à la spatule et le diviser en six portions.', 72, 3),
      v('koshian', 'anko lisse', 'こしあん', 'koshian', 'haricots azuki', [ing('anko koshian', 360, 'g')], 'Détendre le koshian avec une cuillère d’eau tiède et le portionner.', 68, 3),
      v('kuri', 'anko aux châtaignes', '栗あん', 'kuri an', 'châtaigne', [ing('anko', 280, 'g'), ing('châtaignes confites hachées', 120, 'g')], 'Mélanger les éclats de châtaigne à l’anko sans les écraser.', 92, 3, 'vegan', ['Fruits à coque'], ['automne']),
      v('matcha', 'matcha et shiroan', '抹茶白あん', 'matcha shiroan', 'matcha', [ing('shiroan', 340, 'g'), ing('matcha', 7, 'g')], 'Tamiser le matcha sur le shiroan et malaxer jusqu’à couleur homogène.', 70, 2, 'vegan', [], ['matcha']),
      v('an-bata', 'anko et beurre', 'あんバター', 'an bata', 'beurre', [ing('anko tsubuan', 300, 'g'), ing('beurre demi-sel', 72, 'g')], 'Couper le beurre froid en six fines plaques et préparer six portions d’anko.', 112, 3, 'vegetarian', ['Lait'], ['moderne']),
      v('nama-kurimu', 'crème et anko', '生クリームあん', 'nama kurimu an', 'crème', [ing('anko koshian', 240, 'g'), ing('crème entière', 180, 'ml'), ing('sucre glace', 18, 'g')], 'Monter la crème avec le sucre glace et la garder ferme au froid avec l’anko.', 118, 3, 'vegetarian', ['Lait']),
      v('kasutado', 'crème custard', 'カスタード', 'kasutado', 'crème pâtissière', [ing('crème pâtissière épaisse', 360, 'g')], 'Refroidir complètement la crème pâtissière et la fouetter brièvement avant de la portionner.', 96, 3, 'vegetarian', ['Lait', 'Œuf']),
      v('choko', 'ganache chocolat', 'チョコ', 'choko', 'chocolat', [ing('chocolat noir', 210, 'g'), ing('crème entière', 120, 'ml')], 'Verser la crème chaude sur le chocolat, émulsionner puis laisser épaissir au frais.', 126, 3, 'vegetarian', ['Lait']),
      v('satsumaimo', 'patate douce', 'さつま芋あん', 'satsumaimo an', 'patate douce', [ing('patate douce cuite', 320, 'g'), ing('sucre', 35, 'g'), ing('lait', 45, 'ml')], 'Écraser la patate douce avec sucre et lait, puis dessécher la purée 3 minutes à feu doux.', 88, 2, 'vegetarian', ['Lait'], ['automne']),
      v('kabocha', 'courge kabocha', 'かぼちゃあん', 'kabocha an', 'courge kabocha', [ing('kabocha cuite', 330, 'g'), ing('sucre brun', 30, 'g'), ing('beurre', 24, 'g')], 'Passer la kabocha au tamis, incorporer sucre et beurre puis refroidir cette pâte.', 82, 2, 'vegetarian', ['Lait'], ['automne']),
    ],
  }),
  family({
    key: 'oyatsu-taiyaki', title: 'Taiyaki crousti-moelleux', nativeTitle: 'たい焼き', romanizedTitle: 'taiyaki',
    description: 'Un gâteau en forme de poisson, cuit dans un moule et garni généreusement comme dans les échoppes japonaises.',
    culturalNote: 'Le taiyaki est un en-cas de rue né à Tokyo au début du XXe siècle. Le poisson représente la forme du moule, non un ingrédient.',
    category: 'Goûters de rue', moment: 'snack', style: 'Régional', region: 'Tokyo et tout le Japon', servings: 6,
    baseIngredients: [ing('farine de blé', 210, 'g'), ing('œufs', 2, 'pièces'), ing('lait', 300, 'ml'), ing('sucre', 38, 'g'), ing('levure chimique', 7, 'g'), ing('huile neutre', 18, 'ml'), ing('sel', 2, 'g')],
    steps: ['{{variantAction}}', 'Tamiser farine, levure et sel; fouetter séparément œufs, lait et sucre puis réunir les deux mélanges.', 'Laisser reposer la pâte 20 minutes et préchauffer le moule à taiyaki sur feu moyen-doux.', 'Huiler les empreintes, verser une couche de pâte, déposer {{variant}} au centre sans toucher les bords puis couvrir de pâte.', 'Fermer le moule, cuire 3 minutes de chaque côté et laisser les taiyaki reposer 2 minutes sur une grille avant de servir.'],
    prepTime: 18, cookTime: 24, baseCalories: 142, baseProtein: 5, diet: 'vegetarian', allergens: ['Gluten', 'Œuf', 'Lait'], difficulty: 'Intermédiaire',
    tip: 'Une garniture froide et compacte reste au centre au lieu de s’échapper lorsque le moule est retourné.',
    storage: 'Conserver 2 jours au réfrigérateur ou congeler 1 mois; réchauffer au grille-pain pour retrouver une coque nette.',
    variants: [
      v('tsubuan', 'anko tsubuan', '粒あん', 'tsubuan', 'haricots azuki', [ing('anko tsubuan', 360, 'g')], 'Former six boudins courts d’anko tsubuan et les refroidir.', 74, 3),
      v('koshian', 'anko lisse', 'こしあん', 'koshian', 'haricots azuki', [ing('anko koshian', 360, 'g')], 'Portionner le koshian en six palets plus courts que le moule.', 70, 3),
      v('kasutado', 'crème custard', 'カスタード', 'kasutado', 'crème pâtissière', [ing('crème pâtissière épaisse', 360, 'g')], 'Pocher six traits de crème pâtissière sur papier et les raffermir 20 minutes au froid.', 98, 3, 'vegetarian', ['Lait', 'Œuf']),
      v('choko', 'chocolat', 'チョコレート', 'chokoreto', 'chocolat', [ing('ganache ferme au chocolat', 330, 'g')], 'Refroidir la ganache jusqu’à consistance modelable et former six portions.', 118, 3, 'vegetarian', ['Lait']),
      v('matcha', 'crème au matcha', '抹茶クリーム', 'matcha kurimu', 'matcha', [ing('crème pâtissière', 340, 'g'), ing('matcha', 8, 'g')], 'Tamiser le matcha dans la crème pâtissière froide et remplir une poche.', 101, 3, 'vegetarian', ['Lait', 'Œuf'], ['matcha']),
      v('satsumaimo', 'patate douce', 'さつま芋', 'satsumaimo', 'patate douce', [ing('pâte de patate douce', 360, 'g')], 'Dessécher la pâte de patate douce à feu doux puis la diviser en six portions.', 88, 2),
      v('kuri', 'châtaigne', '栗あん', 'kuri an', 'châtaigne', [ing('pâte de châtaigne japonaise', 330, 'g'), ing('éclats de châtaigne', 60, 'g')], 'Mélanger pâte et éclats de châtaigne puis façonner six garnitures.', 112, 2, 'vegan', ['Fruits à coque'], ['automne']),
      v('kuro-goma', 'sésame noir', '黒ごまあん', 'kuro goma an', 'sésame noir', [ing('shiroan', 300, 'g'), ing('pâte de sésame noir', 55, 'g')], 'Incorporer la pâte de sésame au shiroan et refroidir la garniture.', 105, 3, 'vegan', ['Sésame']),
      v('sakura', 'anko sakura', '桜あん', 'sakura an', 'fleur de cerisier', [ing('shiroan', 320, 'g'), ing('pâte de sakura', 28, 'g'), ing('feuilles de cerisier salées', 3, 'pièces')], 'Rincer et hacher les feuilles de cerisier, puis les mélanger avec shiroan et pâte de sakura.', 78, 2, 'vegan', [], ['printemps']),
      v('ringo', 'pomme cannelle', 'りんごシナモン', 'ringo shinamon', 'pomme', [ing('pommes', 300, 'g'), ing('sucre brun', 38, 'g'), ing('cannelle', 2, 'g')], 'Cuire les pommes en petits dés avec sucre et cannelle jusqu’à évaporation complète du jus.', 76, 1, 'vegan', [], ['fruit']),
    ],
  }),
  family({
    key: 'oyatsu-dango', title: 'Dango au riz', nativeTitle: '団子', romanizedTitle: 'dango',
    description: 'Des boulettes de riz tendres pochées puis nappées ou poudrées, servies en petites brochettes pour le thé.',
    culturalNote: 'Les dango changent de couleur et d’assaisonnement selon les régions et les saisons; leur texture reste plus ferme que celle du daifuku.',
    category: 'Wagashi et mochi', moment: 'snack', servings: 6,
    baseIngredients: [ing('farine de riz joshinko', 170, 'g'), ing('farine de riz gluant shiratamako', 90, 'g'), ing('sucre', 25, 'g'), ing('eau tiède', 190, 'ml'), ing('sel', 1, 'g'), ing('huile neutre', 6, 'ml')],
    steps: ['{{variantAction}}', 'Mélanger les deux farines, le sucre et le sel, puis ajouter l’eau peu à peu jusqu’à une pâte souple comme un lobe d’oreille.', 'Former dix-huit boulettes identiques, les plonger dans une eau frémissante et poursuivre la cuisson 3 minutes après leur remontée.', 'Refroidir les dango dans de l’eau glacée, les égoutter soigneusement puis enfiler trois boulettes sur chaque pique huilée.', 'Griller très légèrement les brochettes si la garniture le demande, ajouter {{variant}} et servir le jour même.'],
    prepTime: 22, cookTime: 12, baseCalories: 104, baseProtein: 2, diet: 'vegan', allergens: [],
    tip: 'Ajoutez l’eau progressivement : une pâte trop humide perd sa forme et devient collante après le pochage.',
    storage: 'Garder couvert à température fraîche et consommer le jour même; le froid raffermit rapidement l’amidon du riz.',
    variants: [
      v('mitarashi', 'sauce mitarashi', 'みたらし', 'mitarashi', 'sauce soja', [ing('sauce soja', 35, 'ml'), ing('sucre', 70, 'g'), ing('fécule de pomme de terre', 12, 'g'), ing('eau', 120, 'ml')], 'Porter sauce soja, sucre et eau à frémissement, ajouter la fécule délayée et cuire jusqu’à sauce translucide.', 54, 1, 'vegan', ['Soja', 'Gluten'], ['classique']),
      v('anko', 'anko tsubuan', 'あん団子', 'an dango', 'haricots azuki', [ing('anko tsubuan', 270, 'g')], 'Assouplir l’anko avec une cuillère d’eau chaude et le répartir en ruban sur les brochettes.', 65, 2),
      v('kinako', 'kinako sucré', 'きなこ団子', 'kinako dango', 'kinako', [ing('kinako', 48, 'g'), ing('sucre', 36, 'g')], 'Mélanger intimement kinako et sucre dans un plat large pour y rouler les dango.', 46, 4, 'vegan', ['Soja']),
      v('kuro-goma', 'sésame noir', '黒ごま団子', 'kuro goma dango', 'sésame noir', [ing('sésame noir moulu', 55, 'g'), ing('sucre', 32, 'g')], 'Broyer le sésame avec le sucre jusqu’à une poudre humide et parfumée.', 60, 2, 'vegan', ['Sésame']),
      v('zunda', 'edamame zunda', 'ずんだ団子', 'zunda dango', 'edamame', [ing('edamame écossés', 220, 'g'), ing('sucre', 45, 'g'), ing('sel', 1, 'g')], 'Blanchir les edamame, retirer les peaux puis les piler avec sucre et sel en pâte grossière.', 72, 5, 'vegan', ['Soja'], ['Tohoku']),
      v('yomogi', 'armoise yomogi', 'よもぎ団子', 'yomogi dango', 'yomogi', [ing('poudre de yomogi', 10, 'g'), ing('anko koshian', 220, 'g')], 'Délayer le yomogi et l’incorporer à la pâte avant façonnage; garder l’anko pour le dessus.', 56, 2),
      v('hanami', 'trois couleurs hanami', '花見団子', 'hanami dango', 'fleur de cerisier', [ing('poudre de fraise', 8, 'g'), ing('matcha', 5, 'g')], 'Diviser la pâte en trois, teinter une part à la fraise, une au matcha et laisser la dernière blanche.', 8, 0, 'vegan', [], ['printemps']),
      v('isobe', 'shōyu et nori', '磯辺団子', 'isobe dango', 'nori', [ing('sauce soja', 35, 'ml'), ing('mirin', 25, 'ml'), ing('nori grillé', 3, 'feuilles')], 'Réduire sauce soja et mirin 2 minutes; griller les brochettes puis les badigeonner et les entourer de nori.', 28, 1, 'vegan', ['Soja', 'Gluten']),
      v('kurumi-miso', 'noix et miso', 'くるみ味噌', 'kurumi miso', 'noix', [ing('cerneaux de noix', 75, 'g'), ing('miso blond', 40, 'g'), ing('sucre', 35, 'g')], 'Piler les noix, incorporer miso et sucre puis détendre avec deux cuillères d’eau chaude.', 86, 3, 'vegan', ['Fruits à coque', 'Soja']),
      v('matcha', 'matcha et shiroan', '抹茶白あん', 'matcha shiroan', 'matcha', [ing('shiroan', 240, 'g'), ing('matcha', 7, 'g')], 'Tamiser le matcha dans le shiroan et mélanger jusqu’à une pâte verte homogène.', 57, 2, 'vegan', [], ['matcha']),
    ],
  }),
  family({
    key: 'oyatsu-manju', title: 'Manjū vapeur', nativeTitle: '蒸しまんじゅう', romanizedTitle: 'mushi manju',
    description: 'Une petite brioche japonaise sans levure boulangère, cuite à la vapeur autour d’une pâte sucrée parfumée.',
    culturalNote: 'Les manjū accompagnent depuis longtemps le thé et les cadeaux régionaux. La cuisson vapeur garde leur enveloppe fine et tendre.',
    category: 'Wagashi vapeur', moment: 'snack', servings: 8,
    baseIngredients: [ing('farine de blé', 220, 'g'), ing('sucre', 55, 'g'), ing('levure chimique', 7, 'g'), ing('eau', 115, 'ml'), ing('sirop de riz', 22, 'g'), ing('fécule de pomme de terre', 35, 'g')],
    steps: ['{{variantAction}}', 'Mélanger sucre, sirop de riz et eau, puis incorporer farine et levure tamisées juste assez pour former une pâte.', 'Laisser reposer 15 minutes, poudrer les mains de fécule et diviser pâte et garniture en huit portions.', 'Aplatir chaque morceau de pâte, enfermer {{variant}}, pincer soigneusement puis poser la fermeture dessous sur un carré de papier.', 'Cuire 11 minutes dans un panier vapeur déjà chaud, entrouvrir le couvercle 1 minute puis laisser refroidir sur une grille.'],
    prepTime: 28, cookTime: 11, baseCalories: 108, baseProtein: 2, diet: 'vegan', allergens: ['Gluten'],
    tip: 'Enveloppez le couvercle du cuit-vapeur dans un linge pour empêcher les gouttes de marquer la surface des manjū.',
    storage: 'Conserver 2 jours au réfrigérateur ou congeler 1 mois; réchauffer 2 minutes à la vapeur avant dégustation.',
    variants: [
      v('koshian', 'anko koshian', 'こしあん', 'koshian', 'haricots azuki', [ing('anko koshian', 360, 'g')], 'Former huit boules de koshian de même poids, puis les raffermir dix minutes au frais.', 56, 2),
      v('tsubuan', 'anko tsubuan', '粒あん', 'tsubuan', 'haricots azuki', [ing('anko tsubuan', 360, 'g')], 'Égoutter si nécessaire le tsubuan et le rouler en huit boules compactes.', 60, 2),
      v('kurozato', 'sucre noir', '黒糖', 'kurozato', 'sucre noir', [ing('anko koshian', 330, 'g'), ing('sucre noir d’Okinawa', 45, 'g')], 'Dissoudre le sucre noir dans l’eau de pâte et préparer huit boules de koshian.', 69, 2, 'vegan', [], ['Okinawa']),
      v('matcha', 'matcha et shiroan', '抹茶白あん', 'matcha shiroan', 'matcha', [ing('shiroan', 340, 'g'), ing('matcha', 8, 'g')], 'Mélanger le matcha tamisé au shiroan et diviser en huit.', 58, 2, 'vegan', [], ['matcha']),
      v('kuri', 'châtaigne', '栗まんじゅう', 'kuri manju', 'châtaigne', [ing('shiroan', 260, 'g'), ing('châtaignes confites', 160, 'g')], 'Enrober chaque demi-châtaigne de shiroan pour obtenir huit cœurs réguliers.', 82, 2, 'vegan', ['Fruits à coque'], ['automne']),
      v('satsumaimo', 'patate douce', 'さつま芋あん', 'satsumaimo an', 'patate douce', [ing('pâte de patate douce', 360, 'g')], 'Dessécher la pâte de patate douce puis former huit boules.', 68, 1, 'vegan', [], ['automne']),
      v('kabocha', 'courge kabocha', 'かぼちゃあん', 'kabocha an', 'courge kabocha', [ing('pâte de kabocha', 360, 'g')], 'Passer la kabocha cuite au tamis, la dessécher et la portionner.', 58, 1, 'vegan', [], ['automne']),
      v('kuro-goma', 'sésame noir', '黒ごまあん', 'kuro goma an', 'sésame noir', [ing('shiroan', 310, 'g'), ing('pâte de sésame noir', 55, 'g')], 'Malaxer shiroan et sésame noir puis former huit centres.', 82, 3, 'vegan', ['Sésame']),
      v('yuzu', 'yuzu et shiroan', '柚子白あん', 'yuzu shiroan', 'yuzu', [ing('shiroan', 340, 'g'), ing('zeste de yuzu', 8, 'g'), ing('jus de yuzu', 20, 'ml')], 'Parfumer le shiroan de zeste et de jus de yuzu, puis le raffermir à feu doux.', 57, 2, 'vegan', [], ['agrume']),
      v('sakura', 'fleur de cerisier', '桜あん', 'sakura an', 'fleur de cerisier', [ing('shiroan', 330, 'g'), ing('pâte de sakura', 30, 'g'), ing('fleurs de cerisier salées', 8, 'pièces')], 'Rincer les fleurs; mélanger la pâte de sakura au shiroan et garder une fleur pour chaque manjū.', 60, 2, 'vegan', [], ['printemps']),
    ],
  }),
  family({
    key: 'oyatsu-monaka', title: 'Monaka croustillant', nativeTitle: '最中', romanizedTitle: 'monaka',
    description: 'Deux fines coques de riz soufflé enferment une garniture de wagashi et un cœur de gyūhi juste avant le service.',
    culturalNote: 'Le monaka joue sur le contraste entre une coque très sèche et une pâte de haricots humide. Il est donc assemblé au dernier moment.',
    category: 'Wagashi croustillants', moment: 'snack', servings: 6,
    baseIngredients: [ing('coques de monaka', 12, 'pièces'), ing('farine de riz gluant shiratamako', 45, 'g'), ing('sucre', 35, 'g'), ing('eau', 65, 'ml'), ing('sirop de riz', 15, 'g'), ing('fécule de pomme de terre', 18, 'g')],
    steps: ['{{variantAction}}', 'Mélanger shiratamako, sucre, sirop de riz et eau puis cuire 3 minutes au micro-ondes en remuant à mi-cuisson.', 'Déposer le gyūhi sur la fécule, l’étaler finement, le refroidir puis le découper en six petits rectangles.', 'Réchauffer les coques 3 minutes à 140 °C et les laisser refroidir pour restaurer leur croustillant.', 'Garnir six coques de {{variant}} et de gyūhi, fermer avec les autres coques et servir immédiatement.'],
    prepTime: 18, cookTime: 6, baseCalories: 86, baseProtein: 1, diet: 'vegan', allergens: [], batchable: false,
    tip: 'Transportez toujours coques et garniture séparément; quelques minutes de contact suffisent à ramollir le riz soufflé.',
    storage: 'Conserver les coques au sec 1 semaine et la garniture 2 jours au réfrigérateur; assembler seulement au service.',
    variants: [
      v('tsubuan', 'anko tsubuan', '粒あん', 'tsubuan', 'haricots azuki', [ing('anko tsubuan', 300, 'g')], 'Assouplir le tsubuan et le répartir en six portions.', 67, 2),
      v('koshian', 'anko koshian', 'こしあん', 'koshian', 'haricots azuki', [ing('anko koshian', 300, 'g')], 'Fouetter brièvement le koshian pour faciliter un garnissage net.', 64, 2),
      v('matcha', 'shiroan au matcha', '抹茶白あん', 'matcha shiroan', 'matcha', [ing('shiroan', 285, 'g'), ing('matcha', 7, 'g')], 'Tamiser le matcha dans le shiroan et mélanger jusqu’à couleur uniforme.', 65, 2, 'vegan', [], ['matcha']),
      v('kuri', 'châtaigne et anko', '栗あん', 'kuri an', 'châtaigne', [ing('anko', 230, 'g'), ing('châtaignes confites', 120, 'g')], 'Hacher grossièrement les châtaignes et les mêler à l’anko.', 88, 2, 'vegan', ['Fruits à coque'], ['automne']),
      v('yuzu', 'shiroan au yuzu', '柚子白あん', 'yuzu shiroan', 'yuzu', [ing('shiroan', 290, 'g'), ing('marmelade de yuzu', 45, 'g')], 'Incorporer la marmelade au shiroan puis dessécher 2 minutes à feu doux.', 71, 2),
      v('sakura', 'anko sakura', '桜あん', 'sakura an', 'fleur de cerisier', [ing('shiroan', 285, 'g'), ing('pâte de sakura', 28, 'g')], 'Mélanger shiroan et pâte de sakura, puis refroidir.', 65, 2, 'vegan', [], ['printemps']),
      v('zunda', 'edamame zunda', 'ずんだ', 'zunda', 'edamame', [ing('pâte zunda', 310, 'g')], 'Égoutter la pâte zunda et la raffermir quelques minutes à feu doux.', 74, 4, 'vegan', ['Soja'], ['Tohoku']),
      v('kuro-goma', 'sésame noir', '黒ごま', 'kuro goma', 'sésame noir', [ing('shiroan', 270, 'g'), ing('pâte de sésame noir', 48, 'g')], 'Mélanger la pâte de sésame noir au shiroan sans laisser de marbrures.', 88, 3, 'vegan', ['Sésame']),
      v('an-bata', 'anko et beurre', 'あんバター', 'an bata', 'beurre', [ing('anko', 250, 'g'), ing('beurre demi-sel', 60, 'g')], 'Préparer six portions d’anko et six lamelles de beurre très froid.', 105, 2, 'vegetarian', ['Lait'], ['moderne']),
      v('aisu', 'glace au matcha', '抹茶アイス', 'matcha aisu', 'glace au matcha', [ing('glace au matcha', 360, 'g')], 'Former six petits palets de glace au matcha et les recongeler sur un plateau.', 112, 3, 'vegetarian', ['Lait'], ['été']),
    ],
  }),
  family({
    key: 'oyatsu-ohagi', title: 'Ohagi de riz', nativeTitle: 'おはぎ', romanizedTitle: 'ohagi',
    description: 'Du riz gluant légèrement écrasé est façonné puis enveloppé ou roulé dans une garniture traditionnelle.',
    culturalNote: 'Les mêmes douceurs sont souvent appelées botamochi au printemps et ohagi en automne, en lien avec les fleurs saisonnières.',
    category: 'Wagashi de riz', moment: 'snack', servings: 8, season: 'Automne',
    baseIngredients: [ing('riz gluant', 260, 'g'), ing('riz japonais', 90, 'g'), ing('eau', 500, 'ml'), ing('sucre', 32, 'g'), ing('sirop de riz', 18, 'g'), ing('sel', 2, 'g')],
    steps: ['{{variantAction}}', 'Rincer les deux riz, les faire tremper 45 minutes puis les cuire ensemble avec l’eau.', 'Laisser étuver 12 minutes, ajouter sucre, sirop de riz et sel puis écraser grossièrement en gardant quelques grains visibles.', 'Humidifier les mains, diviser le riz tiède en huit portions et leur donner une forme ovale régulière.', 'Enrober ou garnir chaque portion avec {{variant}}, laisser la surface sécher 5 minutes puis servir à température ambiante.'],
    prepTime: 25, cookTime: 28, baseCalories: 132, baseProtein: 2, diet: 'vegan', allergens: [],
    tip: 'Écrasez le riz encore chaud mais seulement aux deux tiers : les grains restants donnent la texture caractéristique.',
    storage: 'Conserver couvert à température fraîche et consommer le jour même; éviter le réfrigérateur qui durcit le riz.',
    variants: [
      v('tsubuan', 'enrobage tsubuan', '粒あん', 'tsubuan', 'haricots azuki', [ing('anko tsubuan', 400, 'g')], 'Assouplir le tsubuan, le diviser en huit disques et réserver.', 78, 3),
      v('koshian', 'enrobage koshian', 'こしあん', 'koshian', 'haricots azuki', [ing('anko koshian', 400, 'g')], 'Étaler huit disques de koshian entre deux feuilles de papier cuisson.', 74, 3),
      v('kinako', 'kinako', 'きなこ', 'kinako', 'kinako', [ing('kinako', 65, 'g'), ing('sucre', 48, 'g'), ing('anko', 180, 'g')], 'Former huit petits cœurs d’anko et mélanger kinako et sucre pour l’enrobage.', 68, 4, 'vegan', ['Soja']),
      v('kuro-goma', 'sésame noir', '黒ごま', 'kuro goma', 'sésame noir', [ing('sésame noir moulu', 70, 'g'), ing('sucre', 42, 'g'), ing('anko', 180, 'g')], 'Préparer huit cœurs d’anko puis mélanger sésame moulu et sucre.', 78, 3, 'vegan', ['Sésame']),
      v('zunda', 'edamame zunda', 'ずんだ', 'zunda', 'edamame', [ing('edamame écossés', 300, 'g'), ing('sucre', 55, 'g')], 'Piler les edamame blanchis avec le sucre en pâte encore légèrement granuleuse.', 80, 5, 'vegan', ['Soja']),
      v('kurumi', 'noix', 'くるみ', 'kurumi', 'noix', [ing('cerneaux de noix', 120, 'g'), ing('sucre brun', 48, 'g'), ing('miso blond', 18, 'g')], 'Griller puis piler les noix avec sucre et miso pour obtenir une pâte friable.', 105, 3, 'vegan', ['Fruits à coque', 'Soja']),
      v('matcha', 'matcha et kinako', '抹茶きなこ', 'matcha kinako', 'matcha', [ing('kinako', 55, 'g'), ing('matcha', 8, 'g'), ing('sucre', 45, 'g'), ing('anko', 180, 'g')], 'Former huit cœurs d’anko et tamiser ensemble kinako, matcha et sucre.', 68, 4, 'vegan', ['Soja'], ['matcha']),
      v('sakura', 'sakura et shiroan', '桜白あん', 'sakura shiroan', 'fleur de cerisier', [ing('shiroan', 350, 'g'), ing('pâte de sakura', 30, 'g')], 'Mélanger le shiroan à la pâte de sakura et le diviser en huit disques.', 72, 2, 'vegan', [], ['printemps']),
      v('satsumaimo', 'patate douce', 'さつま芋', 'satsumaimo', 'patate douce', [ing('pâte de patate douce', 390, 'g'), ing('sésame noir', 12, 'g')], 'Dessécher la pâte de patate douce, incorporer le sésame et former huit disques.', 82, 2, 'vegan', ['Sésame'], ['automne']),
      v('kabocha', 'courge kabocha', 'かぼちゃ', 'kabocha', 'courge kabocha', [ing('pâte de kabocha', 390, 'g'), ing('graines de courge', 24, 'g')], 'Dessécher la pâte de kabocha et hacher les graines grillées pour la finition.', 72, 2, 'vegan', [], ['automne']),
    ],
  }),
  family({
    key: 'oyatsu-anpan', title: 'Anpan brioché', nativeTitle: 'あんパン', romanizedTitle: 'anpan',
    description: 'Un petit pain japonais tendre et doré cache une garniture sucrée, façonnée en portion individuelle.',
    culturalNote: 'Créé à Tokyo à l’ère Meiji, l’anpan a contribué à intégrer le pain occidental aux goûts japonais grâce à l’anko.',
    category: 'Pains sucrés japonais', moment: 'snack', style: 'Yōshoku', region: 'Tokyo et tout le Japon', servings: 8,
    baseIngredients: [ing('farine à pain', 360, 'g'), ing('lait', 190, 'ml'), ing('œuf', 1, 'pièce'), ing('sucre', 45, 'g'), ing('beurre', 42, 'g'), ing('levure boulangère sèche', 6, 'g'), ing('sel', 5, 'g')],
    steps: ['{{variantAction}}', 'Pétrir farine, lait, œuf, sucre, levure et sel 8 minutes, puis incorporer le beurre et pétrir jusqu’à pâte lisse.', 'Laisser lever couvert 70 minutes, dégazer et diviser la pâte en huit portions égales.', 'Aplatir chaque portion, enfermer {{variant}}, fermer dessous et disposer sur une plaque en espaçant les pains.', 'Laisser lever 35 minutes, dorer avec un peu de lait et cuire 15 à 17 minutes à 180 °C avant de refroidir sur grille.'],
    prepTime: 30, cookTime: 17, baseCalories: 185, baseProtein: 6, diet: 'vegetarian', allergens: ['Gluten', 'Œuf', 'Lait'], difficulty: 'Intermédiaire', bentoSafe: true,
    tip: 'Pincez fermement la soudure et posez-la dessous; une garniture humide ouvrirait le pain pendant la pousse.',
    storage: 'Conserver 2 jours dans une boîte hermétique ou congeler 1 mois; réchauffer 5 minutes à 150 °C.',
    variants: [
      v('tsubuan', 'anko tsubuan', '粒あん', 'tsubuan', 'haricots azuki', [ing('anko tsubuan', 400, 'g'), ing('sésame noir', 10, 'g')], 'Former huit boules d’anko et réserver le sésame pour marquer le dessus.', 82, 3, 'vegan', ['Sésame']),
      v('koshian', 'anko koshian', 'こしあん', 'koshian', 'haricots azuki', [ing('anko koshian', 400, 'g'), ing('graines de pavot', 10, 'g')], 'Former huit boules de koshian et réserver le pavot pour la finition.', 78, 3),
      v('shiroan', 'shiroan', '白あん', 'shiroan', 'haricots blancs', [ing('shiroan', 400, 'g')], 'Portionner le shiroan froid en huit boules compactes.', 76, 3),
      v('uguisu', 'uguisu-an', 'うぐいすあん', 'uguisu an', 'pois verts', [ing('pâte sucrée de pois verts uguisu-an', 400, 'g')], 'Raffermir l’uguisu-an au réfrigérateur puis former huit boules.', 74, 4),
      v('kuri', 'anko aux châtaignes', '栗あん', 'kuri an', 'châtaigne', [ing('anko', 300, 'g'), ing('châtaignes confites', 140, 'g')], 'Hacher les châtaignes, les incorporer à l’anko et portionner.', 102, 3, 'vegan', ['Fruits à coque'], ['automne']),
      v('sakura', 'anko sakura', '桜あん', 'sakura an', 'fleur de cerisier', [ing('shiroan', 370, 'g'), ing('pâte de sakura', 32, 'g'), ing('fleurs de cerisier salées', 8, 'pièces')], 'Mélanger shiroan et sakura; rincer les fleurs et en poser une sur chaque pain.', 80, 3, 'vegan', [], ['printemps']),
      v('matcha', 'matcha et shiroan', '抹茶白あん', 'matcha shiroan', 'matcha', [ing('shiroan', 380, 'g'), ing('matcha', 9, 'g')], 'Tamiser le matcha dans le shiroan et former huit boules.', 79, 3, 'vegan', [], ['matcha']),
      v('kuro-goma', 'sésame noir', '黒ごまあん', 'kuro goma an', 'sésame noir', [ing('shiroan', 340, 'g'), ing('pâte de sésame noir', 65, 'g')], 'Mélanger shiroan et pâte de sésame, puis portionner.', 102, 4, 'vegan', ['Sésame']),
      v('satsumaimo', 'patate douce', 'さつま芋あん', 'satsumaimo an', 'patate douce', [ing('pâte de patate douce', 420, 'g')], 'Dessécher la pâte de patate douce et la diviser en huit.', 87, 2, 'vegan', [], ['automne']),
      v('an-bata', 'anko et beurre', 'あんバター', 'an bata', 'beurre', [ing('anko tsubuan', 330, 'g'), ing('beurre demi-sel', 80, 'g')], 'Former huit boules d’anko; réserver le beurre en huit cubes très froids à enfermer au centre.', 125, 3, 'vegetarian', ['Lait'], ['moderne']),
    ],
  }),
  family({
    key: 'oyatsu-melonpan', title: 'Melonpan japonais', nativeTitle: 'メロンパン', romanizedTitle: 'meronpan',
    description: 'Une brioche légère est coiffée d’une pâte biscuitée quadrillée qui devient croustillante au four.',
    culturalNote: 'Le nom melonpan évoque surtout son quadrillage historique; le parfum de melon n’est qu’une variante parmi beaucoup d’autres.',
    category: 'Pains sucrés japonais', moment: 'snack', style: 'Yōshoku', servings: 8,
    baseIngredients: [ing('farine à pain', 320, 'g'), ing('farine pâtissière', 160, 'g'), ing('lait', 190, 'ml'), ing('œufs', 2, 'pièces'), ing('sucre', 120, 'g'), ing('beurre', 105, 'g'), ing('levure boulangère sèche', 6, 'g'), ing('sel', 5, 'g')],
    steps: ['{{variantAction}}', 'Pétrir la farine à pain avec lait, un œuf, la moitié du sucre, levure et sel, puis incorporer 40 g de beurre.', 'Laisser lever 65 minutes; pendant ce temps, sabler farine pâtissière, reste de beurre et sucre avec le second œuf.', 'Diviser brioche et pâte biscuitée en huit, envelopper chaque boule de brioche d’un disque biscuité et marquer un quadrillage.', 'Rouler le dessus dans un peu de sucre, laisser lever 30 minutes puis cuire 15 minutes à 180 °C et refroidir sur grille.'],
    prepTime: 35, cookTime: 15, baseCalories: 235, baseProtein: 6, diet: 'vegetarian', allergens: ['Gluten', 'Œuf', 'Lait'], difficulty: 'Intermédiaire',
    tip: 'Gardez la pâte biscuitée fraîche mais souple : trop chaude elle colle, trop froide elle craque au façonnage.',
    storage: 'Conserver 2 jours dans une boîte; repasser 4 minutes à 150 °C pour raviver la croûte.',
    variants: [
      v('classic', 'classique vanille', 'プレーン', 'puren', 'vanille', [ing('extrait de vanille', 5, 'ml'), ing('sucre cristal', 25, 'g')], 'Parfumer la pâte biscuitée à la vanille et réserver le sucre cristal pour l’enrobage.', 22, 0, 'vegetarian'),
      v('matcha', 'matcha', '抹茶', 'matcha', 'matcha', [ing('matcha', 10, 'g'), ing('sucre cristal', 25, 'g')], 'Tamiser le matcha avec la farine pâtissière avant de préparer la coque.', 25, 1, 'vegetarian', [], ['matcha']),
      v('choko', 'chocolat', 'チョコ', 'choko', 'chocolat', [ing('cacao non sucré', 22, 'g'), ing('pépites de chocolat', 90, 'g')], 'Remplacer 20 g de farine biscuitée par le cacao et incorporer les pépites à la brioche.', 58, 1, 'vegetarian', ['Lait']),
      v('ichigo', 'fraise', 'いちご', 'ichigo', 'fraise', [ing('poudre de fraise', 16, 'g'), ing('confiture de fraise', 100, 'g')], 'Parfumer la coque à la fraise et enfermer une cuillère de confiture épaisse dans chaque brioche.', 42, 0, 'vegetarian', [], ['fruit']),
      v('melon', 'melon', 'メロン', 'meron', 'melon', [ing('purée de melon réduite', 75, 'g'), ing('arôme naturel de melon', 3, 'ml')], 'Incorporer purée réduite et arôme à la pâte biscuitée en diminuant légèrement l’œuf.', 28, 0, 'vegetarian', [], ['fruit']),
      v('hojicha', 'hōjicha', 'ほうじ茶', 'hojicha', 'hōjicha', [ing('poudre de hōjicha', 12, 'g'), ing('sucre cristal', 25, 'g')], 'Tamiser le hōjicha dans la farine de la coque et enrober de sucre.', 24, 1, 'vegetarian', [], ['thé']),
      v('remon', 'citron', 'レモン', 'remon', 'citron', [ing('zeste de citron', 8, 'g'), ing('jus de citron', 20, 'ml'), ing('sucre cristal', 25, 'g')], 'Frotter le zeste dans le sucre de la coque puis ajouter le jus avec l’œuf.', 23, 0, 'vegetarian', [], ['agrume']),
      v('kuro-goma', 'sésame noir', '黒ごま', 'kuro goma', 'sésame noir', [ing('sésame noir moulu', 35, 'g'), ing('pâte de sésame noir', 25, 'g')], 'Incorporer sésame moulu et pâte de sésame à la coque biscuitée.', 52, 2, 'vegetarian', ['Sésame']),
      v('anko', 'cœur d’anko', 'あん入り', 'an iri', 'haricots azuki', [ing('anko tsubuan', 280, 'g')], 'Former huit boules d’anko froid et les enfermer dans la pâte à brioche avant la coque.', 64, 2, 'vegetarian'),
      v('kasutado', 'cœur custard', 'カスタード入り', 'kasutado iri', 'crème pâtissière', [ing('crème pâtissière épaisse', 280, 'g')], 'Congeler huit petites portions de crème pâtissière 20 minutes avant de les enfermer.', 72, 2, 'vegetarian', ['Lait', 'Œuf']),
    ],
  }),
  family({
    key: 'oyatsu-castella', title: 'Castella de Nagasaki', nativeTitle: 'カステラ', romanizedTitle: 'kasutera',
    description: 'Un gâteau japonais haut et finement alvéolé, sucré au miel et cuit lentement pour garder une mie humide.',
    culturalNote: 'Introduit à Nagasaki par les Portugais, le castella a évolué en spécialité japonaise à la texture dense, élastique et régulière.',
    category: 'Gâteaux régionaux', moment: 'snack', style: 'Régional', region: 'Nagasaki', servings: 8,
    baseIngredients: [ing('œufs', 6, 'pièces'), ing('sucre', 170, 'g'), ing('farine à pain', 150, 'g'), ing('miel', 45, 'g'), ing('sirop de riz mizuame', 30, 'g'), ing('lait', 35, 'ml'), ing('sucre cristal', 25, 'g')],
    steps: ['{{variantAction}}', 'Chemiser un moule haut, répartir le sucre cristal au fond et préchauffer le four à 160 °C.', 'Tiédir miel, mizuame et lait; fouetter les œufs avec le sucre 8 minutes jusqu’au ruban puis incorporer le liquide.', 'Tamiser la farine, l’incorporer en trois fois et ajouter {{variant}} sans faire retomber la mousse.', 'Verser, chasser les grosses bulles avec une baguette, cuire 45 minutes puis emballer le gâteau encore tiède et attendre une nuit avant de trancher.'],
    prepTime: 24, cookTime: 45, baseCalories: 162, baseProtein: 5, diet: 'vegetarian', allergens: ['Œuf', 'Gluten', 'Lait'], difficulty: 'Intermédiaire', bentoSafe: true,
    tip: 'Le repos emballé répartit l’humidité de la croûte vers la mie et donne au castella sa coupe nette.',
    storage: 'Conserver emballé 4 jours à température fraîche ou congeler les tranches 1 mois.',
    variants: [
      v('hachimitsu', 'miel classique', '蜂蜜', 'hachimitsu', 'miel', [ing('miel supplémentaire', 25, 'g')], 'Ajouter le miel supplémentaire au mélange tiède.', 10, 0, 'vegetarian'),
      v('matcha', 'matcha', '抹茶', 'matcha', 'matcha', [ing('matcha', 11, 'g')], 'Tamiser le matcha avec la farine à pain afin de répartir sa couleur sans grumeaux.', 3, 1, 'vegetarian', [], ['matcha']),
      v('kurozato', 'sucre noir', '黒糖', 'kurozato', 'sucre noir', [ing('sucre noir d’Okinawa', 90, 'g')], 'Remplacer 90 g de sucre blanc par le sucre noir finement râpé.', 1, 0, 'vegetarian', [], ['Okinawa']),
      v('choko', 'chocolat', 'チョコ', 'choko', 'chocolat', [ing('cacao non sucré', 24, 'g'), ing('chocolat noir fondu', 70, 'g')], 'Tamiser le cacao avec la farine et incorporer le chocolat au mélange de miel.', 58, 1, 'vegetarian', ['Lait']),
      v('hojicha', 'hōjicha', 'ほうじ茶', 'hojicha', 'hōjicha', [ing('poudre de hōjicha', 13, 'g')], 'Tamiser la poudre de hōjicha avec la farine pour parfumer uniformément la pâte.', 4, 1, 'vegetarian', [], ['thé']),
      v('yuzu', 'yuzu', '柚子', 'yuzu', 'yuzu', [ing('zeste de yuzu', 9, 'g'), ing('jus de yuzu', 22, 'ml')], 'Parfumer le liquide au zeste et au jus de yuzu.', 6, 0, 'vegetarian', [], ['agrume']),
      v('remon', 'citron', 'レモン', 'remon', 'citron', [ing('zeste de citron', 9, 'g'), ing('jus de citron', 24, 'ml')], 'Frotter le zeste dans le sucre et ajouter le jus au lait.', 6, 0, 'vegetarian', [], ['agrume']),
      v('kuro-goma', 'sésame noir', '黒ごま', 'kuro goma', 'sésame noir', [ing('sésame noir moulu', 35, 'g')], 'Tamiser le sésame moulu avec la farine et écraser les derniers amas au fouet.', 24, 1, 'vegetarian', ['Sésame']),
      v('kohii', 'café', 'コーヒー', 'kohi', 'café', [ing('café soluble', 12, 'g'), ing('eau chaude', 18, 'ml')], 'Dissoudre le café dans l’eau et l’ajouter au mélange miel-lait.', 4, 0, 'vegetarian'),
      v('kuri', 'châtaigne', '栗', 'kuri', 'châtaigne', [ing('crème de châtaigne', 90, 'g'), ing('brisures de châtaigne', 70, 'g')], 'Détendre la crème de châtaigne dans le liquide et fariner légèrement les brisures avant de les ajouter.', 68, 1, 'vegetarian', ['Fruits à coque'], ['automne']),
    ],
  }),
]

const dessertFamilies: SweetFamily[] = [
  family({
    key: 'dessert-mizu-yokan', title: 'Mizu-yōkan frais', nativeTitle: '水羊羹', romanizedTitle: 'mizu yokan',
    description: 'Une gelée de haricots fine et fondante, prise à l’agar puis servie froide en tranches nettes.',
    culturalNote: 'Plus léger et plus aqueux que le neri-yōkan, le mizu-yōkan est particulièrement apprécié pendant les mois chauds.',
    category: 'Wagashi gélifiés', moment: 'dessert', servings: 8, season: 'Été',
    baseIngredients: [ing('agar-agar japonais kanten', 6, 'g'), ing('eau', 620, 'ml'), ing('sucre', 90, 'g'), ing('sirop de riz', 25, 'g'), ing('fécule de kudzu', 12, 'g'), ing('sel', 1, 'g')],
    steps: ['{{variantAction}}', 'Faire tremper le kanten 10 minutes dans l’eau, porter à ébullition et cuire 2 minutes en remuant.', 'Ajouter sucre, sirop de riz et sel, puis incorporer la fécule de kudzu délayée dans deux cuillères d’eau.', 'Ajouter {{variant}}, cuire encore 2 minutes à petit bouillon et écumer soigneusement la surface.', 'Verser dans un moule rincé à l’eau, refroidir puis réfrigérer 3 heures avant de démouler et couper en huit parts.'],
    prepTime: 15, cookTime: 9, baseCalories: 66, baseProtein: 0, diet: 'vegan', allergens: [], bentoSafe: false,
    tip: 'Remuez doucement pendant le refroidissement initial pour éviter que la pâte de haricots ne descende au fond.',
    storage: 'Réfrigérer couvert et consommer sous 3 jours; ne pas congeler car le kanten rendrait de l’eau.',
    variants: [
      v('azuki', 'azuki koshian', '小豆こしあん', 'azuki koshian', 'haricots azuki', [ing('anko koshian', 420, 'g')], 'Détendre le koshian avec une louche d’eau chaude avant de l’ajouter.', 62, 2),
      v('matcha', 'matcha et shiroan', '抹茶白あん', 'matcha shiroan', 'matcha', [ing('shiroan', 390, 'g'), ing('matcha', 10, 'g')], 'Tamiser le matcha dans le shiroan et délayer avec une louche de sirop chaud.', 58, 2, 'vegan', [], ['matcha']),
      v('kuri', 'châtaigne', '栗', 'kuri', 'châtaigne', [ing('anko koshian', 320, 'g'), ing('châtaignes confites', 150, 'g')], 'Couper les châtaignes en dés et les répartir dans le moule avant le coulage.', 82, 2, 'vegan', ['Fruits à coque'], ['automne']),
      v('satsumaimo', 'patate douce', 'さつま芋', 'satsumaimo', 'patate douce', [ing('purée fine de patate douce', 390, 'g')], 'Passer la purée au tamis et la détendre avec le sirop chaud.', 58, 1, 'vegan', [], ['automne']),
      v('kabocha', 'courge kabocha', 'かぼちゃ', 'kabocha', 'courge kabocha', [ing('purée fine de kabocha', 390, 'g')], 'Passer la kabocha au tamis et la réchauffer avant incorporation.', 48, 1, 'vegan', [], ['automne']),
      v('kuro-goma', 'sésame noir', '黒ごま', 'kuro goma', 'sésame noir', [ing('shiroan', 340, 'g'), ing('pâte de sésame noir', 65, 'g')], 'Mélanger la pâte de sésame au shiroan et délayer avec le sirop.', 76, 3, 'vegan', ['Sésame']),
      v('yuzu', 'yuzu', '柚子', 'yuzu', 'yuzu', [ing('shiroan', 370, 'g'), ing('jus de yuzu', 35, 'ml'), ing('zeste de yuzu', 8, 'g')], 'Parfumer le shiroan au jus et au zeste de yuzu hors du feu.', 55, 2, 'vegan', [], ['agrume']),
      v('mikan', 'mandarine mikan', 'みかん', 'mikan', 'mandarine', [ing('shiroan', 330, 'g'), ing('quartiers de mikan', 240, 'g')], 'Égoutter les quartiers de mikan et les répartir dans le moule.', 60, 2, 'vegan', [], ['fruit']),
      v('sakura', 'sakura', '桜', 'sakura', 'fleur de cerisier', [ing('shiroan', 380, 'g'), ing('pâte de sakura', 30, 'g'), ing('fleurs de cerisier salées', 8, 'pièces')], 'Mélanger shiroan et sakura; rincer les fleurs et les placer au fond du moule.', 58, 2, 'vegan', [], ['printemps']),
      v('kohii', 'café et shiroan', '珈琲白あん', 'kohi shiroan', 'café', [ing('shiroan', 370, 'g'), ing('café soluble', 14, 'g')], 'Dissoudre le café dans le sirop chaud puis incorporer le shiroan.', 56, 2, 'vegan', [], ['moderne']),
    ],
  }),
  family({
    key: 'dessert-warabi-mochi', title: 'Warabi-mochi fondant', nativeTitle: 'わらび餅', romanizedTitle: 'warabi mochi',
    description: 'Une pâte translucide de fécule de fougère, cuite jusqu’à élasticité puis découpée et généreusement poudrée.',
    culturalNote: 'Le warabi-mochi est une douceur estivale de Kansai. Il ne contient pas de riz malgré son nom de mochi.',
    category: 'Desserts au kanten et fécules', moment: 'dessert', region: 'Kansai et tout le Japon', season: 'Été', servings: 6,
    baseIngredients: [ing('fécule de warabi', 105, 'g'), ing('sucre', 75, 'g'), ing('eau', 480, 'ml'), ing('sirop de riz', 22, 'g'), ing('fécule de pomme de terre', 35, 'g'), ing('sel', 1, 'g')],
    steps: ['{{variantAction}}', 'Fouetter fécule de warabi, sucre, sirop de riz, sel et eau dans une casserole avant de chauffer.', 'Cuire à feu moyen en remuant sans arrêt jusqu’à masse translucide, puis poursuivre 3 minutes à feu doux.', 'Verser sur un plateau humide, lisser sur 2 cm d’épaisseur et refroidir 30 minutes sans réfrigérer.', 'Découper avec un couteau mouillé, enrober de {{variant}} et servir frais mais non glacé.'],
    prepTime: 14, cookTime: 12, baseCalories: 92, baseProtein: 0, diet: 'vegan', allergens: [], bentoSafe: false, batchable: false,
    tip: 'La pâte est prête lorsqu’elle devient entièrement translucide et se détache en masse du fond de la casserole.',
    storage: 'Consommer le jour même à température fraîche; le réfrigérateur rend la texture opaque et cassante.',
    variants: [
      v('kinako', 'kinako', 'きなこ', 'kinako', 'kinako', [ing('kinako', 65, 'g'), ing('sucre', 38, 'g')], 'Mélanger le kinako et le sucre dans un plat large pour obtenir un enrobage régulier.', 52, 5, 'vegan', ['Soja']),
      v('kuromitsu', 'kuromitsu', '黒蜜', 'kuromitsu', 'sucre noir', [ing('sirop kuromitsu', 120, 'ml'), ing('kinako', 35, 'g')], 'Préparer le kuromitsu et garder le kinako dans un plat pour empêcher les morceaux de coller.', 64, 3, 'vegan', ['Soja']),
      v('matcha', 'matcha', '抹茶', 'matcha', 'matcha', [ing('kinako', 50, 'g'), ing('matcha', 9, 'g'), ing('sucre', 35, 'g')], 'Tamiser ensemble le kinako, le matcha et le sucre jusqu’à une poudre sans marbrures.', 48, 4, 'vegan', ['Soja'], ['matcha']),
      v('kuro-goma', 'sésame noir', '黒ごま', 'kuro goma', 'sésame noir', [ing('sésame noir moulu', 65, 'g'), ing('sucre', 35, 'g')], 'Moudre finement le sésame avec le sucre jusqu’à obtenir une poudre humide et parfumée.', 65, 2, 'vegan', ['Sésame']),
      v('hojicha', 'hōjicha', 'ほうじ茶', 'hojicha', 'hōjicha', [ing('kinako', 48, 'g'), ing('poudre de hōjicha', 12, 'g'), ing('sucre', 35, 'g')], 'Tamiser le hōjicha, le kinako et le sucre, puis homogénéiser soigneusement au fouet.', 48, 4, 'vegan', ['Soja'], ['thé']),
      v('ichigo', 'fraise', 'いちご', 'ichigo', 'fraise', [ing('poudre de fraise', 22, 'g'), ing('sucre glace', 35, 'g'), ing('fraises fraîches', 180, 'g')], 'Mélanger poudre de fraise et sucre; couper les fraises pour le service.', 42, 1, 'vegan', [], ['fruit']),
      v('yuzu', 'yuzu', '柚子', 'yuzu', 'yuzu', [ing('marmelade de yuzu', 90, 'g'), ing('kinako', 40, 'g')], 'Détendre la marmelade avec une cuillère d’eau et préparer le kinako séparément.', 51, 3, 'vegan', ['Soja'], ['agrume']),
      v('sakura', 'sakura', '桜', 'sakura', 'fleur de cerisier', [ing('poudre de sakura', 12, 'g'), ing('sucre glace', 38, 'g'), ing('shiroan', 120, 'g')], 'Mélanger poudre de sakura et sucre; détendre le shiroan pour le service.', 56, 1, 'vegan', [], ['printemps']),
      v('kokoa', 'cacao', 'ココア', 'kokoa', 'cacao', [ing('cacao non sucré', 28, 'g'), ing('sucre glace', 42, 'g')], 'Tamiser le cacao et le sucre glace dans un plat large pour préparer un enrobage fin.', 37, 1, 'vegan', [], ['moderne']),
      v('kohii', 'café', 'コーヒー', 'kohi', 'café', [ing('café soluble fin', 10, 'g'), ing('cacao', 15, 'g'), ing('sucre glace', 38, 'g')], 'Moudre le café si nécessaire et le tamiser avec cacao et sucre.', 35, 1, 'vegan', [], ['moderne']),
    ],
  }),
  family({
    key: 'dessert-anmitsu', title: 'Anmitsu aux fruits', nativeTitle: 'あんみつ', romanizedTitle: 'anmitsu',
    description: 'Des cubes de kanten, des fruits, de l’anko et du sirop brun sont assemblés en coupe juste avant le dessert.',
    culturalNote: 'Né dans les salons de thé de Tokyo, l’anmitsu associe textures fermes, crémeuses et juteuses dans une présentation très lisible.',
    category: 'Coupes japonaises', moment: 'dessert', style: 'Moderne', region: 'Tokyo et tout le Japon', servings: 6,
    baseIngredients: [ing('agar-agar kanten', 7, 'g'), ing('eau', 700, 'ml'), ing('sucre', 75, 'g'), ing('anko tsubuan', 300, 'g'), ing('sirop kuromitsu', 150, 'ml'), ing('gyūhi en petits cubes', 180, 'g')],
    steps: ['{{variantAction}}', 'Dissoudre le kanten dans l’eau, faire bouillir 2 minutes, ajouter le sucre puis couler dans un plat sur 2 cm.', 'Réfrigérer 2 heures, démouler la gelée et la couper en cubes réguliers de 2 cm.', 'Former six petites quenelles d’anko et répartir kanten et gyūhi dans six coupes froides.', 'Ajouter {{variant}}, poser l’anko et servir le kuromitsu à part pour préserver les couleurs.'],
    prepTime: 22, cookTime: 6, baseCalories: 126, baseProtein: 2, diet: 'vegan', allergens: [], bentoSafe: false,
    tip: 'Égouttez parfaitement les fruits : leur jus diluerait le kuromitsu et ramollirait le gyūhi.',
    storage: 'Conserver les composants séparément 3 jours au réfrigérateur et assembler juste avant de servir.',
    variants: [
      v('classic', 'fruits classiques', 'フルーツ', 'furutsu', 'fruits', [ing('mandarine au sirop égouttée', 240, 'g'), ing('pêche au sirop égouttée', 240, 'g')], 'Égoutter mandarine et pêche puis les couper en bouchées.', 58, 1),
      v('cream', 'crème anmitsu', 'クリームあんみつ', 'kurimu anmitsu', 'glace vanille', [ing('glace vanille', 360, 'g'), ing('mandarine', 180, 'g')], 'Former six boules de glace et les garder au congélateur; égoutter les mandarines.', 112, 3, 'vegetarian', ['Lait']),
      v('matcha', 'glace au matcha', '抹茶あんみつ', 'matcha anmitsu', 'matcha', [ing('glace au matcha', 360, 'g'), ing('matcha', 4, 'g')], 'Former six boules de glace au matcha et réserver un peu de matcha pour poudrer.', 108, 3, 'vegetarian', ['Lait'], ['matcha']),
      v('shiratama', 'shiratama', '白玉あんみつ', 'shiratama anmitsu', 'shiratama', [ing('farine shiratamako', 120, 'g'), ing('eau', 105, 'ml')], 'Former dix-huit shiratama, les pocher jusqu’à remontée puis les refroidir dans l’eau glacée.', 70, 1),
      v('kuri', 'châtaignes', '栗あんみつ', 'kuri anmitsu', 'châtaigne', [ing('châtaignes confites', 240, 'g'), ing('mikan', 180, 'g')], 'Égoutter châtaignes et mikan puis couper les plus grosses châtaignes.', 90, 2, 'vegan', ['Fruits à coque'], ['automne']),
      v('ichigo', 'fraises', 'いちごあんみつ', 'ichigo anmitsu', 'fraise', [ing('fraises', 420, 'g'), ing('jus de citron', 18, 'ml')], 'Équeuter et couper les fraises, puis les arroser de citron.', 34, 1, 'vegan', [], ['printemps']),
      v('momo', 'pêche blanche', '白桃あんみつ', 'hakuto anmitsu', 'pêche', [ing('pêches blanches', 480, 'g')], 'Peler les pêches, les couper en quartiers et les garder au frais.', 38, 1, 'vegan', [], ['été']),
      v('mikan', 'mandarine', 'みかんあんみつ', 'mikan anmitsu', 'mandarine', [ing('quartiers de mikan', 480, 'g')], 'Égoutter soigneusement les quartiers de mikan.', 42, 1, 'vegan', [], ['hiver']),
      v('kohii', 'kanten au café', '珈琲寒天', 'kohi kanten', 'café', [ing('café fort', 350, 'ml'), ing('agar-agar', 3, 'g'), ing('crème fouettée', 150, 'g')], 'Préparer séparément une gelée de café, la refroidir puis la couper en cubes; fouetter la crème.', 75, 2, 'vegetarian', ['Lait'], ['moderne']),
      v('soya', 'glace soja et fruits', '豆乳アイス', 'tonyu aisu', 'lait de soja', [ing('glace au lait de soja', 360, 'g'), ing('kiwis', 240, 'g')], 'Former six boules de glace soja et couper les kiwis en demi-lunes.', 96, 3, 'vegan', ['Soja'], ['moderne']),
    ],
  }),
  family({
    key: 'dessert-zenzai', title: 'Zenzai à l’azuki', nativeTitle: 'ぜんざい', romanizedTitle: 'zenzai',
    description: 'Une soupe sucrée de haricots azuki accueille une garniture de riz moelleuse ou grillée pour un dessert réconfortant.',
    culturalNote: 'Le degré d’écrasement des azuki et le nom oshiruko ou zenzai varient selon les régions; ici les grains restent visibles.',
    category: 'Desserts chauds', moment: 'dessert', season: 'Hiver', servings: 6,
    baseIngredients: [ing('haricots azuki secs', 320, 'g'), ing('eau', 1500, 'ml'), ing('sucre', 190, 'g'), ing('sucre noir kurozato', 35, 'g'), ing('sirop de riz', 25, 'g'), ing('sel', 2, 'g')],
    steps: ['{{variantAction}}', 'Rincer les azuki, les faire bouillir 5 minutes, jeter cette première eau puis remettre 1,5 litre d’eau fraîche.', 'Cuire à petit frémissement 55 à 70 minutes jusqu’à tendreté, en ajoutant un peu d’eau si nécessaire.', 'Ajouter les deux sucres, le sirop de riz et le sel en trois fois, puis mijoter encore 12 minutes sans briser tous les grains.', 'Répartir le zenzai chaud dans six bols, ajouter {{variant}} et servir avec un petit élément salé si souhaité.'],
    prepTime: 15, cookTime: 82, baseCalories: 176, baseProtein: 6, diet: 'vegan', allergens: [], bentoSafe: false, batchable: true,
    tip: 'N’ajoutez le sucre qu’après cuisson complète des azuki : trop tôt, il raffermit leur peau.',
    storage: 'Réfrigérer 3 jours ou congeler 1 mois; porter à frémissement en ajoutant un peu d’eau au réchauffage.',
    variants: [
      v('yakimochi', 'mochi grillé', '焼き餅', 'yaki mochi', 'mochi', [ing('mochi kiri', 6, 'pièces')], 'Griller les mochi jusqu’à gonflement et légère coloration.', 78, 1),
      v('shiratama', 'shiratama', '白玉', 'shiratama', 'shiratama', [ing('farine shiratamako', 150, 'g'), ing('eau', 130, 'ml')], 'Former dix-huit shiratama, les pocher et les refroidir avant le service.', 86, 1),
      v('kuri', 'châtaigne', '栗', 'kuri', 'châtaigne', [ing('châtaignes confites', 240, 'g')], 'Égoutter les châtaignes et les réchauffer doucement dans une louche de zenzai.', 92, 2, 'vegan', ['Fruits à coque'], ['automne']),
      v('satsumaimo', 'patate douce', 'さつま芋', 'satsumaimo', 'patate douce', [ing('patate douce japonaise', 420, 'g')], 'Cuire la patate douce à la vapeur et la couper en bouchées.', 76, 1, 'vegan', [], ['automne']),
      v('kabocha', 'courge kabocha', 'かぼちゃ', 'kabocha', 'courge kabocha', [ing('courge kabocha', 420, 'g')], 'Cuire la kabocha à la vapeur jusqu’à tendreté tout en gardant les morceaux entiers.', 54, 1, 'vegan', [], ['automne']),
      v('yomogi', 'mochi au yomogi', 'よもぎ餅', 'yomogi mochi', 'yomogi', [ing('mochi au yomogi', 6, 'pièces')], 'Griller les mochi au yomogi jusqu’à ce qu’ils gonflent.', 80, 1, 'vegan', [], ['herbacé']),
      v('matcha', 'shiratama au matcha', '抹茶白玉', 'matcha shiratama', 'matcha', [ing('farine shiratamako', 145, 'g'), ing('matcha', 7, 'g'), ing('eau', 130, 'ml')], 'Mélanger matcha et shiratamako, former puis pocher dix-huit boulettes.', 88, 2, 'vegan', [], ['matcha']),
      v('kuro-goma', 'dango au sésame noir', '黒ごま団子', 'kuro goma dango', 'sésame noir', [ing('farine shiratamako', 135, 'g'), ing('sésame noir moulu', 35, 'g'), ing('eau', 125, 'ml')], 'Former dix-huit dango au sésame et les pocher jusqu’à remontée.', 102, 3, 'vegan', ['Sésame']),
      v('awa', 'mochi au millet', '粟餅', 'awa mochi', 'millet', [ing('mochi au millet', 300, 'g')], 'Couper le mochi au millet en six portions et les griller légèrement.', 84, 2),
      v('hiyashi', 'zenzai froid et glace pilée', '冷やしぜんざい', 'hiyashi zenzai', 'glace pilée', [ing('glace pilée', 600, 'g'), ing('shiratama cuits', 240, 'g')], 'Refroidir complètement le zenzai et préparer la glace pilée ainsi que les shiratama.', 62, 1, 'vegan', [], ['été']),
    ],
  }),
  family({
    key: 'dessert-kakigori', title: 'Kakigōri japonais', nativeTitle: 'かき氷', romanizedTitle: 'kakigori',
    description: 'Une montagne de glace très fine reçoit un sirop maison et des garnitures japonaises juste avant dégustation.',
    culturalNote: 'Le kakigōri est un emblème de l’été japonais. Sa légèreté dépend autant de la glace tempérée que du mouvement de la machine.',
    category: 'Desserts glacés', moment: 'dessert', season: 'Été', servings: 6, batchable: false, leftoverFriendly: false,
    baseIngredients: [ing('blocs de glace pure', 1800, 'g'), ing('sucre', 210, 'g'), ing('eau', 300, 'ml'), ing('sirop de riz', 35, 'g'), ing('jus de citron', 25, 'ml'), ing('sel', 1, 'g')],
    steps: ['{{variantAction}}', 'Porter sucre, eau, sirop de riz et sel à ébullition 2 minutes, puis refroidir ce sirop de base.', 'Incorporer le jus de citron et la préparation aromatique, puis réfrigérer au moins 1 heure.', 'Tempérer les blocs de glace 8 minutes et les râper très finement dans six bols froids en formant un dôme.', 'Verser {{variant}} en trois passages pour parfumer toute la glace, ajouter les garnitures et servir immédiatement.'],
    prepTime: 18, cookTime: 4, baseCalories: 76, baseProtein: 0, diet: 'vegan', allergens: [], bentoSafe: false,
    tip: 'Une glace légèrement tempérée se rase en flocons souples; trop froide, elle produit des cristaux grossiers.',
    storage: 'Conserver les sirops 5 jours au réfrigérateur; râper la glace uniquement au moment de servir.',
    variants: [
      v('ichigo-miruku', 'fraise au lait', 'いちごミルク', 'ichigo miruku', 'fraise', [ing('fraises', 500, 'g'), ing('lait concentré sucré', 150, 'g')], 'Mixer les fraises, les cuire 4 minutes avec un tiers du sirop puis refroidir; garder le lait concentré pour finir.', 92, 2, 'vegetarian', ['Lait'], ['fruit']),
      v('uji-kintoki', 'uji-kintoki', '宇治金時', 'uji kintoki', 'matcha', [ing('matcha', 14, 'g'), ing('anko tsubuan', 300, 'g'), ing('lait concentré', 120, 'g')], 'Délayer le matcha dans le sirop chaud; préparer l’anko et le lait concentré séparément.', 112, 3, 'vegetarian', ['Lait'], ['matcha']),
      v('melon', 'melon vert', 'メロン', 'meron', 'melon', [ing('chair de melon', 520, 'g'), ing('jus de citron', 18, 'ml')], 'Mixer le melon avec le citron et un tiers du sirop, puis filtrer.', 48, 1, 'vegan', [], ['fruit']),
      v('remon', 'citron', 'レモン', 'remon', 'citron', [ing('jus de citron', 110, 'ml'), ing('zeste de citron', 8, 'g')], 'Infuser le zeste dans le sirop chaud, refroidir puis ajouter le jus.', 12, 0, 'vegan', [], ['agrume']),
      v('mango', 'mangue', 'マンゴー', 'mango', 'mangue', [ing('chair de mangue', 560, 'g'), ing('jus de citron vert', 24, 'ml')], 'Mixer mangue et citron vert avec un tiers du sirop, puis refroidir.', 58, 1, 'vegan', [], ['fruit']),
      v('momo', 'pêche blanche', '白桃', 'hakuto', 'pêche', [ing('pêches blanches', 600, 'g')], 'Peler, mixer et filtrer les pêches avec un tiers du sirop.', 52, 1, 'vegan', [], ['fruit']),
      v('mikan', 'mandarine', 'みかん', 'mikan', 'mandarine', [ing('jus de mandarine', 420, 'ml'), ing('quartiers de mikan', 240, 'g')], 'Réduire légèrement le jus avec un tiers du sirop et garder les quartiers pour garnir.', 55, 1, 'vegan', [], ['agrume']),
      v('kuro-goma', 'sésame noir', '黒ごま', 'kuro goma', 'sésame noir', [ing('pâte de sésame noir', 95, 'g'), ing('lait de soja', 260, 'ml')], 'Émulsionner la pâte de sésame, le lait de soja et un tiers du sirop.', 92, 4, 'vegan', ['Sésame', 'Soja']),
      v('hojicha', 'hōjicha au lait', 'ほうじ茶ミルク', 'hojicha miruku', 'hōjicha', [ing('poudre de hōjicha', 18, 'g'), ing('lait concentré sucré', 150, 'g')], 'Infuser le hōjicha dans le sirop chaud, filtrer et garder le lait concentré pour la finition.', 82, 2, 'vegetarian', ['Lait'], ['thé']),
      v('shirokuma', 'shirokuma de Kagoshima', '白熊', 'shirokuma', 'fruits', [ing('lait concentré sucré', 180, 'g'), ing('mikan', 180, 'g'), ing('ananas', 180, 'g'), ing('haricots amanattō', 90, 'g')], 'Égoutter et couper les fruits, puis préparer lait concentré et amanattō pour décorer.', 118, 3, 'vegetarian', ['Lait'], ['Kagoshima']),
    ],
  }),
  family({
    key: 'dessert-purin', title: 'Purin japonais', nativeTitle: 'プリン', romanizedTitle: 'purin',
    description: 'Un flan japonais lisse, cuit doucement au bain-marie et démoulé avec une sauce caramel fluide.',
    culturalNote: 'Le purin est une adaptation japonaise du custard pudding devenue un dessert familier des cafés, cantines et konbini.',
    category: 'Flans japonais', moment: 'dessert', style: 'Yōshoku', servings: 6,
    baseIngredients: [ing('lait entier', 650, 'ml'), ing('œufs', 4, 'pièces'), ing('jaunes d’œufs', 2, 'pièces'), ing('sucre', 115, 'g'), ing('sucre pour caramel', 90, 'g'), ing('eau', 45, 'ml'), ing('extrait de vanille', 5, 'ml')],
    steps: ['{{variantAction}}', 'Cuire le sucre à caramel avec la moitié de l’eau jusqu’à couleur ambrée, ajouter le reste d’eau avec prudence puis répartir dans six moules.', 'Chauffer le lait avec la préparation aromatique sans bouillir; fouetter doucement œufs, jaunes et sucre sans incorporer d’air.', 'Verser le lait chaud sur les œufs, filtrer deux fois puis remplir les moules au-dessus du caramel.', 'Cuire au bain-marie 35 minutes à 150 °C, refroidir puis réfrigérer 4 heures avant de démouler avec {{variant}}.'],
    prepTime: 20, cookTime: 35, baseCalories: 168, baseProtein: 7, diet: 'vegetarian', allergens: ['Œuf', 'Lait'], bentoSafe: false,
    tip: 'Le bain-marie doit frémir à peine; une eau bouillante crée des bulles et une texture granuleuse.',
    storage: 'Réfrigérer les purin couverts et consommer sous 3 jours; ne pas congeler.',
    variants: [
      v('classic', 'caramel classique', 'カラメル', 'karameru', 'caramel', [ing('crème fouettée', 120, 'g')], 'Garder la vanille comme parfum principal et monter la crème pour le service.', 58, 1, 'vegetarian', ['Lait']),
      v('matcha', 'matcha', '抹茶', 'matcha', 'matcha', [ing('matcha', 10, 'g')], 'Tamiser le matcha dans une louche de lait chaud avant de le reverser.', 3, 1, 'vegetarian', [], ['matcha']),
      v('hojicha', 'hōjicha', 'ほうじ茶', 'hojicha', 'hōjicha', [ing('feuilles de hōjicha', 18, 'g')], 'Infuser le hōjicha 8 minutes dans le lait chaud puis filtrer.', 2, 0, 'vegetarian', [], ['thé']),
      v('kuro-goma', 'sésame noir', '黒ごま', 'kuro goma', 'sésame noir', [ing('pâte de sésame noir', 65, 'g')], 'Émulsionner la pâte de sésame noir dans le lait chaud.', 54, 2, 'vegetarian', ['Sésame']),
      v('kabocha', 'courge kabocha', 'かぼちゃ', 'kabocha', 'courge kabocha', [ing('purée de kabocha', 240, 'g')], 'Mixer la purée de kabocha avec le lait chaud puis filtrer finement.', 35, 1, 'vegetarian', [], ['automne']),
      v('satsumaimo', 'patate douce', 'さつま芋', 'satsumaimo', 'patate douce', [ing('purée de patate douce', 240, 'g')], 'Mixer la patate douce au lait chaud jusqu’à texture parfaitement lisse.', 48, 1, 'vegetarian', [], ['automne']),
      v('choko', 'chocolat', 'チョコ', 'choko', 'chocolat', [ing('chocolat noir', 120, 'g')], 'Faire fondre le chocolat dans le lait chaud avant de le verser sur les œufs.', 92, 1, 'vegetarian', ['Lait']),
      v('kohii', 'café', 'コーヒー', 'kohi', 'café', [ing('café soluble', 16, 'g')], 'Dissoudre complètement le café dans le lait chaud, puis laisser infuser deux minutes.', 5, 0, 'vegetarian'),
      v('yuzu', 'yuzu', '柚子', 'yuzu', 'yuzu', [ing('zeste de yuzu', 8, 'g'), ing('jus de yuzu', 18, 'ml')], 'Infuser le zeste dans le lait et ajouter le jus refroidi juste avant de filtrer.', 5, 0, 'vegetarian', [], ['agrume']),
      v('kuromitsu', 'soja et kuromitsu', '豆乳黒蜜', 'tonyu kuromitsu', 'lait de soja', [ing('lait de soja', 300, 'ml'), ing('sirop kuromitsu', 90, 'ml')], 'Remplacer 300 ml de lait par le lait de soja et réserver le kuromitsu pour le démoulage.', 48, 3, 'vegetarian', ['Soja']),
    ],
  }),
  family({
    key: 'dessert-cheesecake', title: 'Cheesecake soufflé japonais', nativeTitle: 'スフレチーズケーキ', romanizedTitle: 'sufure chizu keki',
    description: 'Un gâteau au fromage japonais très aérien, cuit au bain-marie pour obtenir une mie souple et tremblotante.',
    culturalNote: 'Cette interprétation japonaise du cheesecake équilibre fromage frais, meringue et cuisson douce plutôt qu’une base biscuitée lourde.',
    category: 'Pâtisserie japonaise moderne', moment: 'dessert', style: 'Yōshoku', servings: 8,
    baseIngredients: [ing('fromage frais', 420, 'g'), ing('œufs', 5, 'pièces'), ing('lait', 170, 'ml'), ing('beurre', 55, 'g'), ing('farine', 70, 'g'), ing('fécule de maïs', 24, 'g'), ing('sucre', 135, 'g'), ing('jus de citron', 20, 'ml')],
    steps: ['{{variantAction}}', 'Chemiser un moule haut, envelopper sa base de papier aluminium et préchauffer le four à 150 °C.', 'Faire fondre fromage, lait et beurre au bain-marie; ajouter jaunes, citron, farine, fécule et préparation aromatique.', 'Monter les blancs avec le sucre en meringue souple, puis les incorporer en trois fois sans casser les bulles.', 'Cuire 60 minutes au bain-marie, laisser 15 minutes dans le four entrouvert puis refroidir avant de servir avec {{variant}}.'],
    prepTime: 28, cookTime: 60, baseCalories: 246, baseProtein: 7, diet: 'vegetarian', allergens: ['Lait', 'Œuf', 'Gluten'], difficulty: 'Intermédiaire', bentoSafe: false,
    tip: 'Une meringue à bec souple se mélange mieux et limite les grosses fissures pendant le refroidissement.',
    storage: 'Réfrigérer 3 jours sous cloche; servir frais ou laisser revenir 20 minutes à température.',
    variants: [
      v('classic', 'nature citronné', 'プレーン', 'puren', 'fromage frais', [ing('zeste de citron', 8, 'g')], 'Râper finement le zeste et l’ajouter au mélange de fromage.', 2, 0, 'vegetarian', [], ['classique']),
      v('matcha', 'matcha', '抹茶', 'matcha', 'matcha', [ing('matcha', 13, 'g')], 'Tamiser le matcha avec la farine et la fécule pour éviter toute poche amère.', 4, 1, 'vegetarian', [], ['matcha']),
      v('yuzu', 'yuzu', '柚子', 'yuzu', 'yuzu', [ing('zeste de yuzu', 9, 'g'), ing('jus de yuzu', 30, 'ml')], 'Remplacer le citron par le jus et le zeste de yuzu.', 6, 0, 'vegetarian', [], ['agrume']),
      v('ichigo', 'fraise', 'いちご', 'ichigo', 'fraise', [ing('purée de fraise réduite', 120, 'g'), ing('fraises', 200, 'g')], 'Incorporer la purée réduite à l’appareil et garder les fraises pour servir.', 32, 1, 'vegetarian', [], ['fruit']),
      v('choko', 'chocolat', 'チョコ', 'choko', 'chocolat', [ing('chocolat noir', 120, 'g'), ing('cacao', 18, 'g')], 'Faire fondre le chocolat avec le fromage et tamiser le cacao avec la farine.', 88, 2, 'vegetarian', ['Lait']),
      v('hojicha', 'hōjicha', 'ほうじ茶', 'hojicha', 'hōjicha', [ing('poudre de hōjicha', 15, 'g')], 'Tamiser le hōjicha avec les poudres sèches pour répartir son arôme torréfié.', 5, 1, 'vegetarian', [], ['thé']),
      v('kuro-goma', 'sésame noir', '黒ごま', 'kuro goma', 'sésame noir', [ing('pâte de sésame noir', 72, 'g')], 'Émulsionner la pâte de sésame dans le mélange chaud de fromage.', 65, 2, 'vegetarian', ['Sésame']),
      v('satsumaimo', 'patate douce', 'さつま芋', 'satsumaimo', 'patate douce', [ing('purée de patate douce', 220, 'g')], 'Mixer la purée de patate douce dans le mélange de fromage avant les jaunes.', 42, 1, 'vegetarian', [], ['automne']),
      v('kabocha', 'courge kabocha', 'かぼちゃ', 'kabocha', 'courge kabocha', [ing('purée de kabocha', 220, 'g')], 'Mixer la kabocha dans le fromage fondu puis filtrer.', 31, 1, 'vegetarian', [], ['automne']),
      v('mikan', 'mandarine', 'みかん', 'mikan', 'mandarine', [ing('zeste de mikan', 8, 'g'), ing('quartiers de mikan', 240, 'g')], 'Parfumer l’appareil au zeste et égoutter les quartiers pour le service.', 24, 1, 'vegetarian', [], ['hiver']),
    ],
  }),
  family({
    key: 'dessert-roll-cake', title: 'Roll cake japonais', nativeTitle: 'ロールケーキ', romanizedTitle: 'roru keki',
    description: 'Une génoise japonaise très souple est roulée autour d’une crème légère et d’une garniture nette.',
    culturalNote: 'Le roll cake japonais privilégie une mie humide, une crème peu sucrée et une coupe précise, souvent vendue en pâtisserie ou en konbini.',
    category: 'Pâtisserie japonaise moderne', moment: 'dessert', style: 'Yōshoku', servings: 8,
    baseIngredients: [ing('œufs', 5, 'pièces'), ing('sucre', 105, 'g'), ing('farine pâtissière', 105, 'g'), ing('lait', 65, 'ml'), ing('huile neutre', 38, 'ml'), ing('crème entière', 330, 'ml'), ing('extrait de vanille', 4, 'ml')],
    steps: ['{{variantAction}}', 'Fouetter jaunes, moitié du sucre, lait, huile et vanille, puis incorporer la farine tamisée.', 'Monter les blancs avec le reste du sucre en meringue souple et les incorporer délicatement à la pâte.', 'Étaler sur une plaque, cuire 13 minutes à 175 °C, retourner sur un papier propre et laisser refroidir couvert.', 'Fouetter la crème, répartir {{variant}}, rouler fermement avec le papier puis réfrigérer 2 heures avant de parer et trancher.'],
    prepTime: 30, cookTime: 13, baseCalories: 226, baseProtein: 5, diet: 'vegetarian', allergens: ['Œuf', 'Gluten', 'Lait'], difficulty: 'Intermédiaire', bentoSafe: false,
    tip: 'Roulez la génoise lorsqu’elle est refroidie mais encore souple; une surface laissée à l’air se fend.',
    storage: 'Réfrigérer 2 jours dans une boîte longue et couper les tranches au dernier moment.',
    variants: [
      v('matcha-azuki', 'matcha et azuki', '抹茶小豆', 'matcha azuki', 'matcha', [ing('matcha', 11, 'g'), ing('anko tsubuan', 180, 'g')], 'Tamiser le matcha avec la farine et détendre l’anko pour former un ruban dans la crème.', 52, 2, 'vegetarian', [], ['matcha']),
      v('ichigo', 'fraise et crème', 'いちご', 'ichigo', 'fraise', [ing('fraises', 360, 'g')], 'Sécher les fraises, les aligner entières près du bord de départ et garder les petites pour décorer.', 28, 1, 'vegetarian', [], ['printemps']),
      v('mikan', 'mandarine', 'みかん', 'mikan', 'mandarine', [ing('quartiers de mikan', 420, 'g')], 'Égoutter les quartiers de mikan pendant 20 minutes et les éponger.', 34, 1, 'vegetarian', [], ['hiver']),
      v('momo', 'pêche blanche', '白桃', 'hakuto', 'pêche', [ing('pêches blanches', 420, 'g')], 'Peler, couper et éponger les pêches avant de les aligner.', 32, 1, 'vegetarian', [], ['été']),
      v('kuri', 'châtaigne', '栗', 'kuri', 'châtaigne', [ing('crème de châtaigne', 180, 'g'), ing('châtaignes confites', 120, 'g')], 'Marbrer la crème de châtaigne dans la crème fouettée et hacher les châtaignes.', 92, 2, 'vegetarian', ['Fruits à coque'], ['automne']),
      v('hojicha', 'hōjicha', 'ほうじ茶', 'hojicha', 'hōjicha', [ing('poudre de hōjicha', 14, 'g'), ing('sirop kuromitsu', 70, 'ml')], 'Tamiser le hōjicha avec la farine et garder le kuromitsu en filet dans la crème.', 38, 1, 'vegetarian', [], ['thé']),
      v('kuro-goma', 'sésame noir', '黒ごま', 'kuro goma', 'sésame noir', [ing('pâte de sésame noir', 70, 'g')], 'Incorporer la pâte de sésame noir à un tiers de la crème puis marbrer.', 64, 2, 'vegetarian', ['Sésame']),
      v('yuzu', 'yuzu', '柚子', 'yuzu', 'yuzu', [ing('marmelade de yuzu', 120, 'g'), ing('zeste de yuzu', 7, 'g')], 'Parfumer la crème au zeste et étaler une fine couche de marmelade sur la génoise.', 48, 1, 'vegetarian', [], ['agrume']),
      v('choko', 'chocolat', 'チョコ', 'choko', 'chocolat', [ing('cacao', 22, 'g'), ing('chocolat noir', 120, 'g')], 'Tamiser le cacao avec la farine et incorporer le chocolat fondu refroidi à la crème.', 86, 2, 'vegetarian', ['Lait']),
      v('sakura', 'sakura', '桜', 'sakura', 'fleur de cerisier', [ing('pâte de sakura', 35, 'g'), ing('cerises amarena égouttées', 160, 'g')], 'Parfumer la crème à la pâte de sakura et aligner les cerises égouttées.', 54, 1, 'vegetarian', [], ['printemps']),
    ],
  }),
  family({
    key: 'dessert-fruit-sando', title: 'Fruit sando japonais', nativeTitle: 'フルーツサンド', romanizedTitle: 'furutsu sando',
    description: 'Du shokupan très moelleux, une crème peu sucrée et des fruits alignés composent un dessert à la coupe graphique.',
    culturalNote: 'Le fruit sando est lié aux cafés, fruiteries et konbini japonais. Le placement des fruits est pensé avant la coupe diagonale.',
    category: 'Sandwichs sucrés', moment: 'dessert', style: 'Moderne', servings: 6, batchable: false,
    baseIngredients: [ing('tranches de shokupan sans croûte', 12, 'pièces'), ing('crème entière', 420, 'ml'), ing('mascarpone', 110, 'g'), ing('sucre glace', 48, 'g'), ing('extrait de vanille', 4, 'ml'), ing('sel', 1, 'g')],
    steps: ['{{variantAction}}', 'Fouetter crème, mascarpone, sucre glace, vanille et sel jusqu’à tenue ferme mais encore lisse.', 'Repérer la future diagonale de coupe et étaler une fine couche de crème sur les douze tranches.', 'Aligner {{variant}} sur six tranches, combler les espaces de crème puis fermer sans écraser le pain.', 'Emballer serré, marquer le sens des fruits, réfrigérer 2 heures puis couper avec un couteau chaud et propre.'],
    prepTime: 28, cookTime: 0, baseCalories: 252, baseProtein: 5, diet: 'vegetarian', allergens: ['Gluten', 'Lait'], difficulty: 'Intermédiaire', bentoSafe: false, leftoverFriendly: false,
    tip: 'Épongez chaque fruit et mémorisez son axe : une coupe dans le mauvais sens perd le motif central.',
    storage: 'Réfrigérer immédiatement et consommer sous 12 heures; transporter avec un bloc froid.',
    variants: [
      v('ichigo', 'fraises', 'いちご', 'ichigo', 'fraise', [ing('grosses fraises', 18, 'pièces')], 'Laver, équeuter et sécher parfaitement les fraises.', 36, 1, 'vegetarian', [], ['printemps']),
      v('mikan', 'mandarines', 'みかん', 'mikan', 'mandarine', [ing('petites mandarines pelées', 6, 'pièces')], 'Retirer soigneusement les filaments blancs et sécher les mandarines entières.', 42, 1, 'vegetarian', [], ['hiver']),
      v('kiwi', 'kiwis', 'キウイ', 'kiui', 'kiwi', [ing('kiwis', 6, 'pièces')], 'Peler les kiwis et parer leurs extrémités pour obtenir des cylindres réguliers.', 38, 1, 'vegetarian', [], ['fruit']),
      v('banana', 'banane', 'バナナ', 'banana', 'banane', [ing('bananes', 6, 'pièces'), ing('jus de citron', 18, 'ml')], 'Peler les bananes, les citronner très légèrement et les éponger.', 62, 1, 'vegetarian', [], ['fruit']),
      v('mango', 'mangue', 'マンゴー', 'mango', 'mangue', [ing('mangues mûres fermes', 3, 'pièces')], 'Peler les mangues et tailler six longs pavés identiques.', 58, 1, 'vegetarian', [], ['été']),
      v('momo', 'pêche blanche', '白桃', 'hakuto', 'pêche', [ing('pêches blanches', 6, 'pièces')], 'Peler les pêches, retirer le noyau et tailler de gros quartiers secs.', 48, 1, 'vegetarian', [], ['été']),
      v('budou', 'raisin', 'ぶどう', 'budo', 'raisin', [ing('gros raisins sans pépins', 36, 'pièces')], 'Laver, sécher et aligner les raisins en deux rangées sur chaque sandwich.', 52, 1, 'vegetarian', [], ['automne']),
      v('melon', 'melon', 'メロン', 'meron', 'melon', [ing('chair de melon ferme', 720, 'g')], 'Tailler la chair de melon en six barres épaisses et les éponger.', 45, 1, 'vegetarian', [], ['été']),
      v('mix', 'fruits mélangés', 'ミックスフルーツ', 'mikkusu furutsu', 'fruits', [ing('fraises', 180, 'g'), ing('kiwis', 180, 'g'), ing('mangue', 180, 'g')], 'Tailler les trois fruits à la même hauteur et prévoir leur motif de coupe.', 46, 1, 'vegetarian', [], ['fruit']),
      v('matcha-ichigo', 'fraise et crème matcha', '抹茶いちご', 'matcha ichigo', 'matcha', [ing('fraises', 360, 'g'), ing('matcha', 9, 'g')], 'Sécher les fraises et tamiser le matcha dans la crème avant de la fouetter.', 40, 1, 'vegetarian', [], ['matcha', 'printemps']),
    ],
  }),
  family({
    key: 'dessert-nerikiri', title: 'Nerikiri saisonnier', nativeTitle: '練り切り', romanizedTitle: 'nerikiri',
    description: 'Une pâte fine de shiroan et gyūhi est colorée puis sculptée en motif saisonnier autour d’un cœur de haricots.',
    culturalNote: 'Le nerikiri est un namagashi de cérémonie du thé. Sa forme, son nom poétique et ses couleurs évoquent un instant précis de la saison.',
    category: 'Wagashi artistiques', moment: 'dessert', region: 'Kyoto et tout le Japon', servings: 8, difficulty: 'Intermédiaire', season: 'Toute l’année',
    baseIngredients: [ing('shiroan', 520, 'g'), ing('farine shiratamako', 35, 'g'), ing('sucre', 42, 'g'), ing('eau', 70, 'ml'), ing('fécule de pomme de terre', 22, 'g'), ing('colorants alimentaires végétaux', 8, 'g')],
    steps: ['{{variantAction}}', 'Mélanger shiratamako, sucre et eau, cuire jusqu’à gyūhi translucide puis l’incorporer au shiroan.', 'Dessécher la pâte à feu doux en la repliant jusqu’à ce qu’elle ne colle plus à la spatule, puis la refroidir sous un linge.', 'Teinter de petites portions selon le motif, diviser pâte extérieure et cœur en huit parts de poids égal.', 'Enfermer le cœur, modeler {{variant}} avec doigts et outils en bois, puis laisser reposer 20 minutes avant le thé.'],
    prepTime: 45, cookTime: 12, baseCalories: 112, baseProtein: 3, diet: 'vegan', allergens: [], bentoSafe: false,
    tip: 'Colorez par touches minuscules : les teintes du nerikiri restent volontairement douces et translucides.',
    storage: 'Conserver dans une boîte hermétique au réfrigérateur et consommer sous 2 jours; laisser revenir 15 minutes avant service.',
    variants: [
      v('sakura', 'fleur de sakura', '桜', 'sakura', 'fleur de cerisier', [ing('pâte de sakura', 24, 'g'), ing('anko koshian', 240, 'g')], 'Parfumer une portion au sakura, préparer des teintes rose et blanche et huit cœurs de koshian.', 35, 1, 'vegan', [], ['printemps']),
      v('ume', 'fleur de prunier', '梅', 'ume', 'ume', [ing('purée d’ume douce', 28, 'g'), ing('shiroan supplémentaire', 240, 'g')], 'Parfumer les cœurs à l’ume et préparer des pâtes rose soutenu et blanche.', 34, 1, 'vegan', [], ['hiver']),
      v('kiku', 'chrysanthème', '菊', 'kiku', 'chrysanthème', [ing('zeste de yuzu', 7, 'g'), ing('anko koshian', 240, 'g')], 'Parfumer les cœurs au yuzu et teinter la pâte en jaune pâle et blanc.', 31, 1, 'vegan', [], ['automne']),
      v('momiji', 'feuille d’érable', '紅葉', 'momiji', 'érable', [ing('sirop d’érable', 28, 'ml'), ing('anko koshian', 240, 'g')], 'Parfumer les cœurs d’un peu de sirop et préparer des pâtes rouge, orange et jaune.', 38, 1, 'vegan', [], ['automne']),
      v('ajisai', 'hortensia', '紫陽花', 'ajisai', 'hortensia', [ing('gelée kanten violette', 120, 'g'), ing('shiroan supplémentaire', 240, 'g')], 'Découper la gelée violette en minuscules cubes et préparer huit cœurs de shiroan.', 30, 1, 'vegan', [], ['été']),
      v('tsubaki', 'camélia', '椿', 'tsubaki', 'camélia', [ing('matcha', 5, 'g'), ing('anko koshian', 240, 'g')], 'Préparer des pâtes rouge, blanche et une petite portion verte au matcha avec huit cœurs d’anko.', 29, 1, 'vegan', [], ['hiver']),
      v('asagao', 'ipomée du matin', '朝顔', 'asagao', 'ipomée', [ing('jus de myrtille réduit', 30, 'ml'), ing('shiroan supplémentaire', 240, 'g')], 'Teinter naturellement une portion au jus de myrtille et préparer huit cœurs blancs.', 34, 1, 'vegan', [], ['été']),
      v('kingyo', 'poisson rouge', '金魚', 'kingyo', 'kanten', [ing('gelée kanten transparente', 160, 'g'), ing('shiroan supplémentaire', 220, 'g')], 'Préparer huit petits motifs rouges et blancs et des disques de gelée transparente.', 30, 1, 'vegan', [], ['été']),
      v('tsukimi-usagi', 'lapin de la lune', '月見うさぎ', 'tsukimi usagi', 'sésame noir', [ing('sésame noir', 12, 'g'), ing('anko koshian', 240, 'g')], 'Garder la pâte blanche, teinter une petite lune jaune et préparer le sésame pour les yeux.', 33, 1, 'vegan', ['Sésame'], ['automne']),
      v('yuki-usagi', 'lapin des neiges', '雪うさぎ', 'yuki usagi', 'haricots azuki', [ing('petits haricots azuki cuits', 16, 'pièces'), ing('anko koshian', 240, 'g')], 'Garder la pâte blanche, préparer de minuscules oreilles roses et les azuki pour les yeux.', 34, 2, 'vegan', [], ['hiver']),
    ],
  }),
]

const allSweetFamilies = [...snackFamilies, ...dessertFamilies]

const slugify = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/œ/g, 'oe')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const dietaryLabels = (familyDiet: DietLevel, variantDiet: DietLevel): string[] =>
  familyDiet === 'vegan' && variantDiet === 'vegan'
    ? ['Végétalien', 'Végétarien', 'Pescétarien']
    : ['Végétarien', 'Pescétarien']

const renderStep = (template: string, selected: SweetVariant): string => template
  .replaceAll('{{variantAction}}', selected.action)
  .replaceAll('{{variant}}', selected.fr)
  .replaceAll('{{main}}', selected.mainIngredient)

const buildSweetRecipe = (spec: SweetFamily, selected: SweetVariant, familyIndex: number, variantIndex: number): Recipe => {
  const recipeNumber = 601 + familyIndex * 10 + variantIndex
  const title = `${spec.title} — ${selected.fr}`

  return {
    id: `jp-${String(recipeNumber).padStart(3, '0')}-${spec.key}-${selected.key}`,
    slug: slugify(title),
    country: 'JP',
    region: spec.region,
    style: spec.style,
    role: spec.role,
    familyKey: `jp-${spec.key}`,
    title,
    nativeTitle: `${spec.nativeTitle}・${selected.ja}`,
    romanizedTitle: `${spec.romanizedTitle} — ${selected.romanizedTitle}`,
    description: `${spec.description} Cette version met en avant « ${selected.fr} » avec un équilibre pensé pour ${spec.servings} portions.`,
    culturalNote: spec.culturalNote,
    category: spec.category,
    mealTypes: [spec.moment],
    prepTime: spec.prepTime,
    cookTime: spec.cookTime,
    totalTime: spec.prepTime + spec.cookTime,
    difficulty: spec.difficulty,
    budget: spec.budget,
    servings: spec.servings,
    ingredients: [...spec.baseIngredients, ...selected.ingredients].map((item) => ({ ...item })),
    steps: spec.steps.map((step) => renderStep(step, selected)),
    tags: unique(['Japon', 'fait maison', spec.moment === 'snack' ? 'goûter' : 'dessert', spec.category.toLowerCase(), ...spec.tags, ...selected.tags]),
    dietary: dietaryLabels(spec.diet, selected.diet),
    allergens: unique([...spec.allergens, ...selected.allergens]),
    season: spec.season,
    mainIngredient: selected.mainIngredient,
    calories: Math.round(spec.baseCalories + selected.calories),
    protein: Math.max(1, Math.round(spec.baseProtein + selected.protein)),
    familyScore: Math.max(4.2, Math.round((spec.familyScore - (variantIndex % 3) * 0.1) * 10) / 10),
    batchable: spec.batchable,
    bentoSafe: spec.bentoSafe,
    leftoverFriendly: spec.leftoverFriendly,
    tip: spec.tip,
    storage: spec.storage,
    emoji: spec.emoji,
    palette: [...spec.palette],
  }
}

export const snackDessertRecipes: Recipe[] = allSweetFamilies.flatMap((spec, familyIndex) =>
  spec.variants.map((selected, variantIndex) => buildSweetRecipe(spec, selected, familyIndex, variantIndex)),
)

export const snackDessertPhotoQueries: Record<string, readonly string[]> = {
  'jp-oyatsu-daifuku': ['daifuku mochi', 'ichigo daifuku', '豆大福', '大福 和菓子'],
  'jp-oyatsu-dorayaki': ['dorayaki', 'どら焼き'],
  'jp-oyatsu-taiyaki': ['taiyaki Japanese cake', 'たい焼き'],
  'jp-oyatsu-dango': ['mitarashi dango', 'hanami dango', 'Japanese dango food', '団子 和菓子'],
  'jp-oyatsu-manju': ['onsen manju Japanese sweet', 'momiji manju food', 'Japanese manju wagashi', 'Japanese steamed manju'],
  'jp-oyatsu-monaka': ['monaka wagashi', '最中 和菓子'],
  'jp-oyatsu-ohagi': ['ohagi food', 'botamochi', 'おはぎ 和菓子'],
  'jp-oyatsu-anpan': ['anpan bread', 'Japanese red bean bun', 'あんパン'],
  'jp-oyatsu-melonpan': ['melonpan bread', 'Japanese melon pan', 'メロンパン'],
  'jp-oyatsu-castella': ['castella cake Japan', 'Nagasaki kasutera', 'カステラ'],
  'jp-dessert-mizu-yokan': ['mizu yokan wagashi', '水羊羹', 'yokan Japanese sweet'],
  'jp-dessert-warabi-mochi': ['warabi mochi', 'わらび餅'],
  'jp-dessert-anmitsu': ['anmitsu dessert', 'cream anmitsu', 'あんみつ'],
  'jp-dessert-zenzai': ['zenzai Japanese dessert', 'oshiruko', 'ぜんざい'],
  'jp-dessert-kakigori': ['kakigori', 'uji kintoki shaved ice', 'かき氷'],
  'jp-dessert-purin': ['Japanese custard pudding purin', 'プリン デザート'],
  'jp-dessert-cheesecake': ['Japanese souffle cheesecake', 'Japanese cotton cheesecake', 'スフレチーズケーキ'],
  'jp-dessert-roll-cake': ['Japanese roll cake', 'matcha roll cake', 'ロールケーキ'],
  'jp-dessert-fruit-sando': ['Japanese fruit sandwich', 'fruit sando', 'フルーツサンド'],
  'jp-dessert-nerikiri': ['nerikiri wagashi', '練り切り 和菓子'],
}

const ids = snackDessertRecipes.map((recipe) => recipe.id)
const slugs = snackDessertRecipes.map((recipe) => recipe.slug)
const titles = snackDessertRecipes.map((recipe) => recipe.title)
const japaneseTitles = snackDessertRecipes.map((recipe) => recipe.nativeTitle)
const romanizedTitles = snackDessertRecipes.map((recipe) => recipe.romanizedTitle)
const snackCount = snackDessertRecipes.filter((recipe) => recipe.mealTypes.includes('snack')).length
const dessertCount = snackDessertRecipes.filter((recipe) => recipe.mealTypes.includes('dessert')).length

if (snackFamilies.length !== 10 || dessertFamilies.length !== 10 || allSweetFamilies.some((spec) => spec.variants.length !== 10)) {
  throw new Error('Le catalogue sucré doit contenir 10 familles de goûters et 10 familles de desserts, avec 10 variantes chacune.')
}

if (snackDessertRecipes.length !== 200 || snackCount !== 100 || dessertCount !== 100) {
  throw new Error(`Le catalogue sucré doit contenir exactement 200 recettes (100 goûters et 100 desserts), reçu : ${snackDessertRecipes.length}.`)
}

if (ids[0] !== 'jp-601-oyatsu-daifuku-tsubuan' || !ids[199]?.startsWith('jp-800-dessert-nerikiri-')) {
  throw new Error('La plage stable des identifiants sucrés doit aller de jp-601 à jp-800.')
}

for (const values of [ids, slugs, titles, japaneseTitles, romanizedTitles]) {
  if (new Set(values).size !== snackDessertRecipes.length) throw new Error('Les identifiants et titres du catalogue sucré doivent être uniques.')
}

if (snackDessertRecipes.some((recipe) => recipe.ingredients.length < 6
  || recipe.ingredients.some((item) => item.quantity === null || item.quantity <= 0)
  || recipe.steps.length < 5)) {
  throw new Error('Chaque recette sucrée doit avoir au moins six ingrédients positifs et cinq étapes détaillées.')
}
