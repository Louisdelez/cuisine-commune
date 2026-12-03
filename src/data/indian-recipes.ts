import type { Budget, Difficulty, Ingredient, MealType, Recipe, Season } from '../types'

type CoreMeal = Extract<MealType, 'breakfast' | 'lunch'>
type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
export type IndianRecipe = Omit<Recipe, 'country'> & { country: 'IN' }

type IngredientInput = readonly [item: string, quantity: number, unit?: string, note?: string]
type VariantInput = readonly [
  key: string,
  title: string,
  romanizedTitle: string,
  mainIngredient: string,
  ingredients: readonly IngredientInput[],
  action: string,
  calories?: number,
  protein?: number,
  tags?: readonly string[],
  waitTime?: number,
]

interface IndianVariant {
  key: string
  title: string
  romanizedTitle: string
  mainIngredient: string
  ingredients: Ingredient[]
  action: string
  finishAction?: string
  calories: number
  protein: number
  tags: string[]
  waitTime: number
}

interface IndianFamily {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  description: string
  culturalNote: string
  category: string
  mealType: CoreMeal
  region: string
  style: string
  role: Recipe['role']
  baseIngredients: Ingredient[]
  steps: string[]
  variants: readonly IndianVariant[]
  prepTime: number
  cookTime: number
  waitTime: number
  baseCalories: number
  baseProtein: number
  difficulty: Difficulty
  budget: Budget
  season: Season
  batchable: boolean
  bentoSafe: boolean
  leftoverFriendly: boolean
  tip: string
  storage: string
  emoji: string
  palette: [string, string]
  tags: string[]
  photoQueries: readonly string[]
}

type FamilyInput = Omit<IndianFamily,
  | 'role' | 'prepTime' | 'cookTime' | 'waitTime' | 'baseCalories' | 'baseProtein' | 'difficulty'
  | 'budget' | 'season' | 'batchable' | 'bentoSafe' | 'leftoverFriendly'
  | 'tip' | 'storage' | 'emoji' | 'palette' | 'tags'
> & Partial<Pick<IndianFamily,
  | 'role' | 'prepTime' | 'cookTime' | 'waitTime' | 'baseCalories' | 'baseProtein' | 'difficulty'
  | 'budget' | 'season' | 'batchable' | 'bentoSafe' | 'leftoverFriendly'
  | 'tip' | 'storage' | 'emoji' | 'palette' | 'tags'
>>

const ing = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
})

const ingredients = (...values: IngredientInput[]): Ingredient[] => values.map((value) => ing(...value))
const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const variants = (values: readonly VariantInput[]): readonly IndianVariant[] => values.map(([
  key, title, romanizedTitle, mainIngredient, ingredientInputs, action,
  calories = 45, protein = 2, tags = [], waitTime = 0,
]) => ({
  key,
  title,
  romanizedTitle,
  mainIngredient,
  ingredients: ingredientInputs.map((value) => ing(...value)),
  action,
  calories,
  protein,
  tags: [...tags],
  waitTime,
}))

const family = (value: FamilyInput): IndianFamily => ({
  ...value,
  role: value.role ?? 'Repas complet',
  prepTime: value.prepTime ?? 20,
  cookTime: value.cookTime ?? 28,
  waitTime: value.waitTime ?? 0,
  baseCalories: value.baseCalories ?? 300,
  baseProtein: value.baseProtein ?? 8,
  difficulty: value.difficulty ?? 'Facile',
  budget: value.budget ?? 'Petit',
  season: value.season ?? 'Toute l’année',
  batchable: value.batchable ?? true,
  bentoSafe: value.bentoSafe ?? true,
  leftoverFriendly: value.leftoverFriendly ?? true,
  tip: value.tip ?? 'Mesurez les épices avant de commencer : leur torréfaction est courte et détermine l’équilibre final.',
  storage: value.storage ?? 'Refroidir rapidement, conserver au réfrigérateur dans une boîte hermétique au plus deux jours et réchauffer une seule fois jusqu’à cœur.',
  emoji: value.emoji ?? (value.mealType === 'breakfast' ? '🌅' : '🍛'),
  palette: value.palette ?? ['#D99035', '#315846'],
  tags: value.tags ?? [],
})

const vegetableMixVariants = variants([
  ['aloo-mungphali', 'aux pommes de terre et cacahuètes', 'aloo mungphali', 'pomme de terre', [['pomme de terre', 240, 'g'], ['cacahuètes grillées', 55, 'g']], 'Couper la pomme de terre en dés, la cuire à la vapeur jusqu’à tendreté puis concasser les cacahuètes grillées.', 145, 5, ['légumes', 'arachides']],
  ['matar-gajar', 'aux petits pois et carottes', 'matar gajar', 'petits pois', [['petits pois', 170, 'g'], ['carotte', 140, 'g']], 'Cuire les 170 g de petits pois deux minutes à la vapeur et tailler les 140 g de carotte en petits dés réguliers.', 70, 4, ['légumes']],
  ['makai-shimla', 'au maïs et poivron vert', 'makai shimla mirch', 'maïs', [['maïs doux égoutté', 180, 'g'], ['poivron vert', 130, 'g']], 'Égoutter le maïs doux et couper le poivron vert en dés de cinq millimètres.', 75, 3, ['légumes']],
  ['chukandar-nariyal', 'à la betterave et noix de coco', 'chukandar nariyal', 'betterave', [['betterave crue', 210, 'g'], ['noix de coco séchée râpée', 65, 'g']], 'Râper finement la betterave crue et mélanger séparément la noix de coco séchée râpée.', 80, 2, ['légumes', 'coco']],
  ['palak-makai', 'aux épinards et maïs', 'palak makai', 'épinards', [['épinards frais', 190, 'g'], ['maïs doux égoutté', 150, 'g']], 'Émincer les épinards frais, égoutter le maïs doux puis les faire tomber ensemble deux minutes.', 65, 4, ['légumes']],
  ['phool-gobi-matar', 'au chou-fleur et petits pois', 'phool gobi matar', 'chou-fleur', [['chou-fleur', 230, 'g'], ['petits pois', 130, 'g']], 'Détailler le chou-fleur en très petits bouquets et cuire les petits pois deux minutes à la vapeur.', 60, 4, ['légumes']],
  ['khumb-kali-mirch', 'aux champignons et poivre noir', 'khumb kali mirch', 'champignons', [['champignons bruns', 230, 'g'], ['poivre noir concassé', 4, 'g']], 'Émincer les champignons bruns et les saisir à sec jusqu’à évaporation, puis ajouter le poivre noir concassé.', 50, 5, ['champignons']],
  ['kaddu-nariyal', 'à la courge et noix de coco', 'kaddu nariyal', 'courge', [['courge musquée', 250, 'g'], ['noix de coco séchée râpée', 55, 'g']], 'Tailler la courge musquée en petits cubes, la cuire à la vapeur puis l’enrober de noix de coco séchée râpée.', 90, 2, ['légumes', 'coco']],
  ['methi-aloo', 'au fenugrec frais et pomme de terre', 'methi aloo', 'fenugrec frais', [['feuilles de fenugrec fraîches', 120, 'g'], ['pomme de terre', 220, 'g']], 'Laver et hacher les 120 g de feuilles de fenugrec fraîches; cuire la pomme de terre à la vapeur puis la couper en dés.', 105, 4, ['légumes']],
  ['ankurit-moong', 'aux pousses de haricot mungo', 'ankurit moong', 'pousses de haricot mungo', [['pousses de haricot mungo', 250, 'g']], 'Cuire les pousses de haricot mungo trois minutes à la vapeur puis les égoutter soigneusement.', 75, 8, ['légumineuses']],
])

const batterVariants = variants([
  ['gajar-dhaniya', 'à la carotte et coriandre', 'gajar dhaniya', 'carotte', [['carotte râpée', 170, 'g'], ['coriandre fraîche', 24, 'g']], 'Presser légèrement la carotte râpée et ciseler la coriandre fraîche avant de les réunir.', 50, 2, ['légumes']],
  ['chukandar', 'à la betterave', 'chukandar', 'betterave', [['betterave râpée', 190, 'g']], 'Presser la betterave râpée afin de retirer l’excès de jus tout en conservant sa couleur.', 35, 1, ['légumes']],
  ['palak', 'aux épinards', 'palak', 'épinards', [['épinards frais', 200, 'g']], 'Blanchir les épinards frais trente secondes, les presser puis les hacher très finement.', 30, 4, ['légumes']],
  ['methi', 'au fenugrec frais', 'methi', 'fenugrec frais', [['feuilles de fenugrec fraîches', 130, 'g']], 'Laver les feuilles de fenugrec fraîches, les essorer puis les ciseler finement.', 25, 3, ['herbes']],
  ['lauki', 'à la gourde bouteille', 'lauki', 'gourde bouteille', [['gourde bouteille râpée', 220, 'g']], 'Enfermer la gourde bouteille râpée dans un linge propre puis la presser soigneusement pour retirer son excès d’eau.', 35, 1, ['légumes']],
  ['ragi', 'au millet ragi', 'ragi', 'farine de ragi', [['farine de ragi', 150, 'g'], ['eau', 120, 'ml']], 'Délayer la farine de ragi avec les 120 ml d’eau jusqu’à obtenir une pâte lisse.', 135, 4, ['millet']],
  ['avoine', 'à l’avoine grillée', 'jai', 'farine d’avoine', [['farine d’avoine', 150, 'g'], ['eau', 130, 'ml']], 'Torréfier la farine d’avoine deux minutes puis la délayer avec les 130 ml d’eau.', 140, 5, ['céréales']],
  ['matar', 'aux petits pois écrasés', 'matar', 'petits pois', [['petits pois', 210, 'g']], 'Cuire les petits pois trois minutes à la vapeur puis les écraser grossièrement au pilon.', 70, 5, ['légumineuses']],
  ['til-gajar', 'au sésame et carotte', 'til gajar', 'sésame', [['graines de sésame', 38, 'g'], ['carotte râpée', 150, 'g']], 'Torréfier les graines de sésame et presser légèrement la carotte râpée avant de les mélanger.', 105, 4, ['sésame', 'légumes']],
  ['mirch-adrak', 'au gingembre et piment vert', 'mirch adrak', 'gingembre', [['gingembre frais', 32, 'g'], ['piment vert', 18, 'g']], 'Peler et râper 32 g de gingembre frais, épépiner les 18 g de piment vert puis les hacher finement.', 15, 1, ['relevé']],
])

const riceGarnishVariants = variants([
  ['kaju', 'aux noix de cajou', 'kaju', 'noix de cajou', [['noix de cajou', 70, 'g']], 'Griller à sec les noix de cajou jusqu’à coloration blonde puis les réserver.', 120, 4, ['fruits à coque']],
  ['mungphali', 'aux cacahuètes', 'mungphali', 'cacahuètes', [['cacahuètes grillées', 75, 'g']], 'Concasser grossièrement toutes les cacahuètes grillées pour les incorporer à la préparation.', 130, 5, ['arachides']],
  ['matar', 'aux petits pois', 'matar', 'petits pois', [['petits pois', 210, 'g']], 'Cuire les petits pois trois minutes à la vapeur puis les égoutter.', 70, 5, ['légumineuses']],
  ['gajar-sem', 'aux carottes et haricots verts', 'gajar sem', 'carotte', [['carotte', 150, 'g'], ['haricots verts', 170, 'g']], 'Tailler la carotte et les haricots verts en petits dés, puis les cuire trois minutes à la vapeur.', 55, 3, ['légumes']],
  ['palak', 'aux épinards', 'palak', 'épinards', [['épinards frais', 210, 'g']], 'Laver, essorer et émincer les épinards frais, puis les faire tomber deux minutes.', 30, 4, ['légumes']],
  ['nariyal', 'à la noix de coco', 'nariyal', 'noix de coco', [['noix de coco fraîche râpée', 90, 'g']], 'Torréfier doucement 90 g de noix de coco fraîche râpée jusqu’à ce qu’elle soit sèche mais encore claire.', 115, 1, ['coco']],
  ['anar', 'à la grenade', 'anar', 'grenade', [['graines de grenade', 150, 'g']], 'Éponger soigneusement les graines de grenade afin qu’elles n’ajoutent pas d’humidité excessive à la préparation.', 45, 1, ['fruit']],
  ['til', 'au sésame', 'til', 'sésame', [['graines de sésame', 55, 'g']], 'Torréfier les graines de sésame jusqu’aux premiers crépitements puis les concasser.', 105, 4, ['sésame']],
  ['methi', 'au fenugrec frais', 'methi', 'fenugrec frais', [['feuilles de fenugrec fraîches', 130, 'g']], 'Laver, essorer et hacher les feuilles de fenugrec fraîches.', 25, 3, ['herbes']],
  ['ankurit-moong', 'aux pousses de haricot mungo', 'ankurit moong', 'pousses de haricot mungo', [['pousses de haricot mungo', 220, 'g']], 'Cuire les pousses de haricot mungo cinq minutes à la vapeur, jusqu’à ce qu’elles soient bien chaudes et tendres à cœur, puis les égoutter soigneusement.', 65, 7, ['légumineuses']],
])

const breadFillingVariants = variants([
  ['aloo-ajwain', 'à la pomme de terre et ajowan', 'aloo ajwain', 'pomme de terre', [['pomme de terre', 360, 'g'], ['graines d’ajowan', 5, 'g']], 'Cuire la pomme de terre à la vapeur, l’écraser puis incorporer les graines d’ajowan.', 150, 4, ['légumes']],
  ['gobi-adrak', 'au chou-fleur et gingembre', 'gobi adrak', 'chou-fleur', [['chou-fleur râpé', 330, 'g'], ['gingembre frais', 25, 'g']], 'Presser le chou-fleur râpé, râper le gingembre frais puis les faire revenir à sec quatre minutes.', 55, 4, ['légumes']],
  ['mooli-dhaniya', 'au radis blanc et coriandre', 'mooli dhaniya', 'radis blanc', [['radis blanc râpé', 340, 'g'], ['coriandre fraîche', 24, 'g']], 'Presser fortement le radis blanc râpé puis le mélanger avec la coriandre fraîche ciselée.', 45, 3, ['légumes']],
  ['paneer-jeera', 'au paneer et cumin', 'paneer jeera', 'paneer', [['paneer émietté', 320, 'g'], ['graines de cumin', 6, 'g']], 'Émietter le paneer puis le mélanger avec les graines de cumin préalablement torréfiées.', 275, 18, ['fromage']],
  ['matar-pudina', 'aux petits pois et menthe', 'matar pudina', 'petits pois', [['petits pois', 320, 'g'], ['menthe fraîche', 20, 'g']], 'Cuire les petits pois, les écraser grossièrement puis ajouter la menthe fraîche ciselée hors du feu.', 105, 7, ['légumineuses']],
  ['moong-saunf', 'au moong dal et fenouil', 'moong saunf', 'moong dal', [['moong dal', 260, 'g'], ['graines de fenouil', 7, 'g'], ['eau', 520, 'ml']], 'Cuire le moong dal dans les 520 ml d’eau jusqu’à absorption, puis incorporer les graines de fenouil concassées.', 220, 15, ['lentilles']],
  ['chana-hing', 'au chana dal et asafoetida', 'chana hing', 'chana dal', [['chana dal', 260, 'g'], ['asafoetida pure', 2, 'g'], ['eau', 560, 'ml']], 'Cuire le chana dal dans les 560 ml d’eau, l’égoutter puis l’écraser avec l’asafoetida pure.', 230, 14, ['lentilles']],
  ['palak-til', 'aux épinards et sésame', 'palak til', 'épinards', [['épinards frais', 300, 'g'], ['graines de sésame', 35, 'g']], 'Faire tomber les épinards frais, les presser, les hacher puis incorporer les graines de sésame torréfiées.', 95, 7, ['légumes', 'sésame']],
  ['kaddu-kalonji', 'à la courge et nigelle', 'kaddu kalonji', 'courge', [['courge musquée', 350, 'g'], ['graines de nigelle', 6, 'g']], 'Cuire la courge musquée à la vapeur, l’écraser puis ajouter les graines de nigelle.', 80, 3, ['légumes']],
  ['sattu-achar', 'au sattu et masala de pickle', 'sattu achar', 'sattu', [['sattu de pois chiches grillés', 280, 'g'], ['masala de pickle de mangue', 24, 'g'], ['eau', 120, 'ml']], 'Humecter le sattu de pois chiches grillés avec les 120 ml d’eau puis incorporer le masala de pickle de mangue.', 245, 16, ['pois chiches']],
])

const dalVariants = variants([
  ['toor', 'au toor dal', 'toor dal', 'toor dal', [['toor dal', 320, 'g']], 'Trier, rincer puis faire tremper le toor dal trente minutes avant cuisson.', 270, 18, ['lentilles'], 30],
  ['moong', 'au moong dal', 'moong dal', 'moong dal', [['moong dal', 320, 'g']], 'Trier, rincer puis faire tremper le moong dal trente minutes avant cuisson.', 265, 19, ['lentilles'], 30],
  ['masoor', 'au masoor dal', 'masoor dal', 'masoor dal', [['masoor dal', 320, 'g']], 'Trier, rincer puis faire tremper le masoor dal trente minutes avant cuisson.', 270, 19, ['lentilles'], 30],
  ['chana', 'au chana dal', 'chana dal', 'chana dal', [['chana dal', 320, 'g']], 'Trier, rincer puis faire tremper le chana dal une heure avant cuisson.', 280, 18, ['lentilles'], 60],
  ['urad', 'à l’urad dal', 'urad dal', 'urad dal', [['urad dal décortiqué', 320, 'g']], 'Rincer l’urad dal décortiqué puis le faire tremper trente minutes.', 285, 20, ['lentilles'], 30],
  ['panchmel', 'aux cinq lentilles panchmel', 'panchmel dal', 'mélange de cinq lentilles', [['mélange toor, moong, masoor, chana et urad dal', 340, 'g']], 'Trier et rincer le mélange de toor, moong, masoor, chana et urad dal, puis le faire tremper une heure.', 290, 20, ['lentilles'], 60],
  ['sabut-moong', 'au haricot mungo entier', 'sabut moong', 'haricot mungo entier', [['haricots mungo entiers', 330, 'g']], 'Trier, rincer puis faire tremper les haricots mungo entiers quatre heures.', 280, 19, ['légumineuses'], 240],
  ['kulthi', 'au pois cheval', 'kulthi dal', 'pois cheval', [['pois cheval', 330, 'g']], 'Trier, rincer puis faire tremper le pois cheval pendant huit heures.', 275, 18, ['légumineuses'], 480],
  ['lobia', 'aux cornilles', 'lobia dal', 'cornilles', [['cornilles sèches', 340, 'g']], 'Trier, rincer puis faire tremper les cornilles sèches pendant six heures.', 285, 19, ['légumineuses'], 360],
  ['kala-chana', 'aux pois chiches noirs', 'kala chana dal', 'pois chiches noirs', [['pois chiches noirs secs', 350, 'g']], 'Trier, rincer puis faire tremper les pois chiches noirs secs pendant huit heures.', 300, 20, ['pois chiches'], 480],
])

const curryProteinVariants = variants([
  ['paneer', 'au paneer', 'paneer', 'paneer', [['paneer', 420, 'g']], 'Couper le paneer en cubes de deux centimètres et les dorer sur deux faces dans une poêle antiadhésive bien chaude, sans matière grasse ajoutée.', 300, 22, ['fromage']],
  ['chana', 'aux pois chiches', 'chana', 'pois chiches', [['pois chiches cuits égouttés', 520, 'g']], 'Rincer et égoutter les pois chiches cuits avant de les écraser très légèrement.', 250, 20, ['pois chiches']],
  ['anda', 'aux œufs durs', 'anda', 'œuf', [['œufs', 8, 'pièces'], ['eau', 900, 'ml']], 'Cuire les œufs neuf minutes dans les 900 ml d’eau, les refroidir, les écaler puis les inciser.', 155, 13, ['œufs']],
  ['murgh', 'au poulet', 'murgh', 'poulet', [['haut de cuisse de poulet désossé', 650, 'g']], 'Couper le haut de cuisse de poulet désossé en morceaux réguliers et le réserver au froid.', 290, 40, ['volaille']],
  ['gosht', 'à l’agneau', 'gosht', 'agneau', [['épaule d’agneau désossée', 680, 'g']], 'Parer l’épaule d’agneau désossée et la couper en cubes de trois centimètres.', 360, 38, ['viande']],
  ['bakra', 'à la chèvre', 'bakra', 'chèvre', [['épaule de chèvre désossée', 680, 'g']], 'Parer l’épaule de chèvre désossée et la couper en cubes réguliers.', 330, 40, ['viande']],
  ['machhli', 'au poisson', 'machhli', 'poisson', [['filet de poisson blanc sans arêtes', 620, 'g']], 'Vérifier le filet de poisson blanc, retirer les arêtes puis le couper en gros morceaux.', 220, 38, ['poisson']],
  ['jhinga', 'aux crevettes', 'jhinga', 'crevettes', [['crevettes crues décortiquées', 620, 'g']], 'Déveiner, rincer puis sécher soigneusement les crevettes crues décortiquées.', 180, 36, ['crustacés']],
  ['khumb', 'aux champignons', 'khumb', 'champignons', [['champignons bruns', 520, 'g']], 'Brosser et couper les champignons bruns en quartiers, puis les saisir à sec jusqu’à évaporation.', 90, 12, ['champignons']],
  ['kathal', 'au jeune jacquier', 'kathal', 'jeune jacquier', [['jeune jacquier égoutté', 560, 'g']], 'Rincer, presser et défaire le jeune jacquier égoutté en morceaux de trois centimètres.', 160, 8, ['fruit']],
]).map((value) => ({
  ...value,
  finishAction: ({
    paneer: 'Ajouter le paneer doré à la sauce et le laisser frémir quatre minutes.',
    chana: 'Ajouter les pois chiches cuits à la sauce et laisser mijoter douze minutes.',
    anda: 'Ajouter les œufs durs incisés à la sauce et laisser frémir six minutes.',
    murgh: 'Ajouter le poulet cru à la sauce, couvrir et cuire vingt-cinq minutes, jusqu’à atteindre 74 °C à cœur.',
    gosht: 'Ajouter l’agneau cru à la sauce, couvrir et mijoter cinquante-cinq minutes, jusqu’à tendreté et cuisson complète.',
    bakra: 'Ajouter la chèvre crue à la sauce, couvrir et mijoter soixante minutes, jusqu’à tendreté et cuisson complète.',
    machhli: 'Ajouter le poisson à la sauce frémissante et cuire huit minutes, jusqu’à chair opaque et facilement détachable.',
    jhinga: 'Ajouter les crevettes à la sauce frémissante et cuire quatre à cinq minutes, jusqu’à ce qu’elles soient opaques.',
    khumb: 'Ajouter les champignons saisis à la sauce et laisser mijoter huit minutes.',
    kathal: 'Ajouter le jeune jacquier à la sauce, couvrir et laisser mijoter dix-huit minutes.',
  } as Record<string, string>)[value.key],
}))

const riceMealVariants = variants([
  ['sabzi', 'aux légumes de saison', 'sabzi', 'légumes', [['carotte', 130, 'g'], ['haricots verts', 140, 'g'], ['petits pois', 130, 'g']], 'Tailler la carotte et les haricots verts en dés puis cuire ces légumes avec les petits pois trois minutes à la vapeur.', 85, 5, ['légumes']],
  ['paneer', 'au paneer', 'paneer', 'paneer', [['paneer', 360, 'g']], 'Couper le paneer en cubes et les dorer sur deux faces dans une poêle antiadhésive bien chaude, sans matière grasse ajoutée.', 260, 20, ['fromage']],
  ['anda', 'aux œufs', 'anda', 'œuf', [['œufs', 6, 'pièces'], ['eau', 800, 'ml']], 'Cuire les œufs neuf minutes dans les 800 ml d’eau, les refroidir, les écaler puis les couper en deux.', 120, 10, ['œufs']],
  ['murgh', 'au poulet', 'murgh', 'poulet', [['haut de cuisse de poulet désossé', 580, 'g']], 'Couper le haut de cuisse de poulet désossé en morceaux de trois centimètres.', 260, 36, ['volaille']],
  ['gosht', 'à l’agneau', 'gosht', 'agneau', [['épaule d’agneau désossée', 620, 'g']], 'Parer l’épaule d’agneau désossée et la détailler en cubes réguliers.', 330, 34, ['viande']],
  ['jhinga', 'aux crevettes', 'jhinga', 'crevettes', [['crevettes crues décortiquées', 560, 'g']], 'Déveiner, rincer puis sécher les crevettes crues décortiquées.', 165, 33, ['crustacés']],
  ['machhli', 'au poisson', 'machhli', 'poisson', [['filet de poisson ferme sans arêtes', 580, 'g']], 'Vérifier le filet de poisson ferme, retirer les arêtes et le couper en gros cubes.', 205, 35, ['poisson']],
  ['khumb', 'aux champignons', 'khumb', 'champignons', [['champignons bruns', 480, 'g']], 'Brosser les champignons bruns, les couper en quartiers puis les saisir à sec.', 80, 11, ['champignons']],
  ['kathal', 'au jeune jacquier', 'kathal', 'jeune jacquier', [['jeune jacquier égoutté', 520, 'g']], 'Rincer, presser puis séparer le jeune jacquier égoutté en bouchées.', 145, 7, ['fruit']],
  ['soya', 'aux morceaux de soja', 'soya', 'soja', [['morceaux de protéines de soja secs', 260, 'g'], ['eau', 700, 'ml']], 'Réhydrater les morceaux de protéines de soja dans les 700 ml d’eau chaude, puis les presser.', 220, 30, ['soja']],
]).map((value) => ({
  ...value,
  finishAction: ({
    sabzi: 'Sauter les légumes cinq minutes dans une partie de la matière grasse de la base puis les réserver.',
    paneer: 'Réserver le paneer déjà doré pour le montage du riz.',
    anda: 'Réserver les œufs durs coupés pour le montage du riz.',
    murgh: 'Saisir le poulet dans une partie du ghee prévu par la base, le cuire à couvert jusqu’à 74 °C à cœur, puis le réserver avec son jus.',
    gosht: 'Saisir l’agneau dans une partie du ghee prévu par la base, le braiser à couvert jusqu’à tendreté et cuisson complète, puis le réserver avec son jus.',
    jhinga: 'Saisir les crevettes trois minutes dans une partie du ghee prévu par la base, jusqu’à ce qu’elles soient juste opaques, puis les réserver.',
    machhli: 'Saisir le poisson dans une partie du ghee prévu par la base jusqu’à chair opaque, environ trois minutes par face, puis le réserver sans le briser.',
    khumb: 'Réserver les champignons déjà saisis pour le montage du riz.',
    kathal: 'Saisir le jeune jacquier huit minutes dans une partie de la matière grasse de la base puis le réserver.',
    soya: 'Saisir les morceaux de soja réhydratés six minutes dans une partie de la matière grasse de la base puis les réserver.',
  } as Record<string, string>)[value.key],
}))

const sproutVariants = variants([
  ['matki', 'aux haricots matki germés', 'matki usal', 'haricots matki', [['haricots matki germés', 430, 'g']], 'Rincer les haricots matki germés et retirer les enveloppes détachées.', 175, 14, ['légumineuses']],
  ['moong', 'aux haricots mungo germés', 'moong usal', 'haricots mungo', [['haricots mungo germés', 430, 'g']], 'Rincer les haricots mungo germés puis les égoutter soigneusement.', 165, 15, ['légumineuses']],
  ['kala-chana', 'aux pois chiches noirs germés', 'kala chana usal', 'pois chiches noirs', [['pois chiches noirs germés', 450, 'g']], 'Rincer les pois chiches noirs germés et les précuire dix minutes à la vapeur.', 210, 15, ['pois chiches']],
  ['lobia', 'aux cornilles germées', 'lobia usal', 'cornilles', [['cornilles germées', 440, 'g']], 'Rincer les cornilles germées et les précuire huit minutes à la vapeur.', 190, 14, ['légumineuses']],
  ['moth-moong', 'au mélange matki et mungo', 'matki moong usal', 'mélange de pousses', [['haricots matki germés', 230, 'g'], ['haricots mungo germés', 220, 'g']], 'Rincer séparément les haricots matki et mungo germés puis les réunir après égouttage.', 180, 15, ['légumineuses']],
  ['vatana', 'aux pois jaunes germés', 'vatana usal', 'pois jaunes', [['pois jaunes germés', 450, 'g']], 'Rincer les pois jaunes germés et les précuire dix minutes à la vapeur.', 205, 14, ['légumineuses']],
  ['masoor', 'aux lentilles brunes germées', 'masoor usal', 'lentilles brunes', [['lentilles brunes germées', 430, 'g']], 'Rincer les lentilles brunes germées et les égoutter sans briser les germes.', 175, 15, ['lentilles']],
  ['chawli', 'aux haricots chawli germés', 'chawli usal', 'haricots chawli', [['haricots chawli germés', 440, 'g']], 'Rincer les haricots chawli germés puis les précuire huit minutes à la vapeur.', 190, 14, ['légumineuses']],
  ['mixte', 'aux cinq pousses', 'panch ankurit usal', 'cinq légumineuses germées', [['mélange de cinq légumineuses germées', 460, 'g']], 'Rincer le mélange de cinq légumineuses germées puis l’égoutter soigneusement.', 190, 15, ['légumineuses']],
  ['matki-palak', 'aux pousses matki et épinards', 'matki palak usal', 'haricots matki', [['haricots matki germés', 390, 'g'], ['épinards frais', 180, 'g']], 'Rincer les haricots matki germés; laver, essorer puis émincer les épinards frais.', 180, 16, ['légumineuses', 'légumes']],
])

const chickpeaVariants = variants([
  ['pindi', 'façon Pindi à l’anardana', 'pindi chole', 'anardana', [['graines de grenade séchées anardana', 24, 'g']], 'Moudre finement les graines de grenade séchées anardana.', 20, 1, ['Punjab']],
  ['amritsari', 'façon Amritsar au thé noir', 'amritsari chole', 'thé noir', [['thé noir Assam', 8, 'g'], ['eau', 300, 'ml']], 'Infuser le thé noir Assam dans les 300 ml d’eau pendant cinq minutes puis filtrer.', 5, 1, ['Punjab']],
  ['aloo', 'aux pommes de terre', 'aloo chole', 'pomme de terre', [['pomme de terre', 340, 'g']], 'Cuire la pomme de terre à la vapeur puis la couper en cubes de deux centimètres.', 130, 4, ['légumes']],
  ['palak', 'aux épinards', 'palak chole', 'épinards', [['épinards frais', 300, 'g']], 'Blanchir les épinards frais, les presser puis les réduire en purée.', 40, 6, ['légumes']],
  ['paneer', 'au paneer doré', 'paneer chole', 'paneer', [['paneer', 300, 'g']], 'Couper le paneer en cubes et les dorer dans une poêle antiadhésive bien chaude, sans matière grasse ajoutée.', 220, 17, ['fromage']],
  ['kala', 'au mélange kabuli et pois chiches noirs', 'kabuli kala chana chole', 'pois chiches noirs', [['pois chiches noirs cuits', 360, 'g']], 'Rincer et égoutter les pois chiches noirs cuits puis les écraser très légèrement.', 210, 14, ['pois chiches']],
  ['methi', 'au fenugrec frais', 'methi chole', 'fenugrec frais', [['feuilles de fenugrec fraîches', 130, 'g']], 'Laver, essorer et hacher les feuilles de fenugrec fraîches.', 25, 3, ['herbes']],
  ['nariyal', 'à la noix de coco du Sud', 'nariyal chole', 'noix de coco', [['noix de coco fraîche râpée', 90, 'g']], 'Torréfier la noix de coco fraîche râpée jusqu’à coloration blonde.', 115, 1, ['coco']],
  ['tamatar', 'à la tomate rôtie', 'bhuna tamatar chole', 'tomate rôtie', [['tomates', 320, 'g']], 'Rôtir 320 g de tomates vingt minutes à 210 °C puis les concasser avec leur jus.', 45, 2, ['légumes']],
  ['adrak', 'au gingembre en julienne', 'adrak chole', 'gingembre', [['gingembre frais', 45, 'g']], 'Peler le gingembre frais et le tailler entièrement en fine julienne.', 15, 1, ['relevé']],
])

const potatoCurryVariants = variants([
  ['hing-jeera', 'au cumin et asafoetida', 'hing jeera aloo', 'cumin', [['graines de cumin', 8, 'g'], ['asafoetida pure', 2, 'g']], 'Torréfier les graines de cumin puis les mélanger à l’asafoetida pure.', 15, 1, ['épices']],
  ['methi', 'au fenugrec frais', 'methi aloo', 'fenugrec frais', [['feuilles de fenugrec fraîches', 140, 'g']], 'Laver, essorer puis hacher les feuilles de fenugrec fraîches.', 25, 3, ['herbes']],
  ['palak', 'aux épinards', 'palak aloo', 'épinards', [['épinards frais', 260, 'g']], 'Blanchir les épinards frais, les presser puis les hacher grossièrement.', 35, 5, ['légumes']],
  ['matar', 'aux petits pois', 'aloo matar', 'petits pois', [['petits pois', 220, 'g']], 'Blanchir les petits pois trois minutes puis les égoutter.', 75, 5, ['légumineuses']],
  ['gobi', 'au chou-fleur', 'aloo gobi', 'chou-fleur', [['chou-fleur', 300, 'g']], 'Détailler le chou-fleur en petits bouquets et les cuire deux minutes à la vapeur.', 45, 4, ['légumes']],
  ['baingan', 'à l’aubergine', 'aloo baingan', 'aubergine', [['aubergine', 330, 'g']], 'Couper l’aubergine en cubes de deux centimètres et les éponger.', 40, 2, ['légumes']],
  ['tamatar', 'à la tomate', 'tamatar aloo', 'tomate', [['tomates', 350, 'g']], 'Concasser 350 g de tomates en conservant leur jus.', 50, 2, ['légumes']],
  ['sarson', 'aux graines de moutarde', 'sarson aloo', 'moutarde', [['graines de moutarde noire', 9, 'g']], 'Torréfier les graines de moutarde noire à sec jusqu’aux premiers crépitements puis les concasser.', 20, 1, ['moutarde']],
  ['til', 'au sésame', 'til aloo', 'sésame', [['graines de sésame', 45, 'g']], 'Torréfier les graines de sésame puis les concasser grossièrement.', 90, 3, ['sésame']],
  ['kashmiri', 'au piment du Cachemire', 'kashmiri aloo', 'piment du Cachemire', [['piment du Cachemire moulu', 10, 'g']], 'Tamiser le piment du Cachemire moulu puis le réserver pour l’ajouter au masala de pommes de terre.', 10, 1, ['relevé']],
])

const littiFlavorVariants = variants([
  ['ajwain', 'au sattu et ajowan', 'sattu ajwain', 'sattu', [['sattu de pois chiches grillés', 300, 'g'], ['graines d’ajowan', 6, 'g']], 'Mélanger le sattu de pois chiches grillés avec les graines d’ajowan concassées.', 255, 17, ['Bihar']],
  ['lahsun', 'au sattu et ail rôti', 'sattu lahsun', 'sattu', [['sattu de pois chiches grillés', 300, 'g'], ['ail rôti', 35, 'g']], 'Écraser l’ail rôti puis l’incorporer au sattu de pois chiches grillés.', 260, 18, ['Bihar']],
  ['mirch', 'au sattu et piment vert', 'sattu mirch', 'sattu', [['sattu de pois chiches grillés', 300, 'g'], ['piment vert', 20, 'g']], 'Épépiner et hacher le piment vert puis le mélanger au sattu de pois chiches grillés.', 255, 17, ['Bihar']],
  ['achar', 'au sattu et pickle de mangue', 'sattu achar', 'sattu', [['sattu de pois chiches grillés', 300, 'g'], ['pickle de mangue', 45, 'g']], 'Hacher le pickle de mangue puis le répartir dans le sattu de pois chiches grillés.', 275, 17, ['Bihar']],
  ['kalonji', 'au sattu et nigelle', 'sattu kalonji', 'sattu', [['sattu de pois chiches grillés', 300, 'g'], ['graines de nigelle', 6, 'g']], 'Torréfier les graines de nigelle puis les mélanger au sattu de pois chiches grillés.', 255, 17, ['Bihar']],
  ['pyaz', 'au sattu et oignon rouge', 'sattu pyaz', 'sattu', [['sattu de pois chiches grillés', 300, 'g'], ['oignon rouge', 120, 'g']], 'Ciseler très finement l’oignon rouge puis le mélanger au sattu de pois chiches grillés.', 265, 18, ['Bihar']],
  ['dhaniya', 'au sattu et coriandre', 'sattu dhaniya', 'sattu', [['sattu de pois chiches grillés', 300, 'g'], ['coriandre fraîche', 28, 'g']], 'Ciseler 28 g de coriandre fraîche puis les mélanger au sattu de pois chiches grillés.', 255, 18, ['Bihar']],
  ['sarson', 'au sattu et huile de moutarde', 'sattu sarson', 'sattu', [['sattu de pois chiches grillés', 300, 'g'], ['huile de moutarde', 28, 'ml']], 'Sabler le sattu de pois chiches grillés avec 28 ml d’huile de moutarde.', 310, 17, ['Bihar', 'moutarde']],
  ['nimbu', 'au sattu et citron vert', 'sattu nimbu', 'sattu', [['sattu de pois chiches grillés', 300, 'g'], ['jus de citron vert', 45, 'ml']], 'Humecter le sattu de pois chiches grillés avec 45 ml de jus de citron vert.', 255, 17, ['Bihar']],
  ['jeera', 'au sattu et cumin rôti', 'sattu jeera', 'sattu', [['sattu de pois chiches grillés', 300, 'g'], ['graines de cumin', 8, 'g']], 'Torréfier et moudre les graines de cumin puis les incorporer au sattu de pois chiches grillés.', 260, 18, ['Bihar']],
])

const jolpanVariants = variants([
  ['chira', 'au riz aplati chira', 'chira doi gur', 'riz aplati', [['riz aplati chira', 320, 'g'], ['eau', 500, 'ml']], 'Rincer rapidement le riz aplati chira avec les 500 ml d’eau, l’égoutter puis le laisser s’assouplir cinq minutes.', 280, 6, ['Assam'], 5],
  ['muri', 'au riz soufflé muri', 'muri doi gur', 'riz soufflé', [['riz soufflé muri', 220, 'g']], 'Torréfier le riz soufflé muri deux minutes à sec pour lui rendre son croquant.', 210, 5, ['Assam']],
  ['komal-saul', 'au riz tendre komal saul', 'komal saul jolpan', 'riz komal saul', [['riz komal saul', 330, 'g'], ['eau', 700, 'ml']], 'Rincer le riz komal saul puis le tremper dans les 700 ml d’eau pendant vingt minutes avant de l’égoutter.', 285, 6, ['Assam'], 20],
  ['bora-saul', 'au riz gluant bora saul', 'bora saul jolpan', 'riz bora saul', [['riz gluant bora saul cuit', 480, 'g']], 'Égrener le riz gluant bora saul cuit pendant qu’il est encore tiède.', 300, 6, ['Assam']],
  ['xandoh', 'à la poudre de riz grillé xandoh', 'xandoh doi gur', 'xandoh', [['poudre de riz grillé xandoh', 300, 'g']], 'Tamiser la poudre de riz grillé xandoh afin de retirer les grumeaux.', 290, 7, ['Assam']],
  ['akhoi', 'au riz éclaté akhoi', 'akhoi doi gur', 'riz éclaté', [['riz éclaté akhoi', 230, 'g']], 'Trier puis réchauffer le riz éclaté akhoi deux minutes à sec.', 220, 5, ['Assam']],
  ['til-pitha', 'aux pitha de riz et sésame', 'til pitha jolpan', 'pitha au sésame', [['pitha de riz au sésame', 480, 'g']], 'Couper les pitha de riz au sésame en bouchées régulières.', 390, 9, ['Assam', 'sésame']],
  ['ghila-pitha', 'aux ghila pitha', 'ghila pitha jolpan', 'ghila pitha', [['ghila pitha cuits', 480, 'g']], 'Réchauffer les ghila pitha cuits à la vapeur pendant cinq minutes.', 400, 8, ['Assam']],
  ['kola-saul', 'au riz noir kola saul', 'kola saul jolpan', 'riz noir kola saul', [['riz noir kola saul cuit', 470, 'g']], 'Égrener le riz noir kola saul cuit et le laisser tiédir.', 310, 8, ['Assam']],
  ['ankurit-moong', 'aux pousses de haricot mungo', 'ankurit moong jolpan', 'pousses de haricot mungo', [['pousses de haricot mungo', 300, 'g']], 'Cuire les pousses de haricot mungo cinq minutes à la vapeur, jusqu’à ce qu’elles soient bien chaudes et tendres à cœur, puis les refroidir rapidement.', 90, 10, ['Assam', 'légumineuses']],
])

const beanVariants = variants([
  ['lal-rajma', 'aux haricots rouges', 'lal rajma', 'haricots rouges', [['haricots rouges secs', 360, 'g']], 'Trier, rincer puis faire tremper les haricots rouges secs pendant huit heures.', 300, 21, ['légumineuses'], 480],
  ['jammu', 'au petit rajma du Jammu', 'jammu rajma', 'rajma du Jammu', [['petits haricots rajma du Jammu secs', 360, 'g']], 'Trier, rincer puis faire tremper les petits haricots rajma du Jammu secs pendant huit heures.', 305, 22, ['Jammu'], 480],
  ['chitra', 'au rajma chitra', 'chitra rajma', 'rajma chitra', [['haricots rajma chitra secs', 360, 'g']], 'Trier, rincer puis faire tremper les haricots rajma chitra secs pendant huit heures.', 300, 21, ['légumineuses'], 480],
  ['kashmiri', 'au rajma du Cachemire', 'kashmiri rajma', 'rajma du Cachemire', [['petits haricots rajma du Cachemire secs', 360, 'g']], 'Trier, rincer puis faire tremper les petits haricots rajma du Cachemire secs pendant huit heures.', 305, 22, ['Cachemire'], 480],
  ['kala-rajma', 'aux haricots noirs', 'kala rajma', 'haricots noirs', [['haricots noirs secs', 360, 'g']], 'Trier, rincer puis faire tremper les haricots noirs secs pendant huit heures.', 310, 22, ['légumineuses'], 480],
  ['safed-rajma', 'aux haricots blancs', 'safed rajma', 'haricots blancs', [['haricots blancs secs', 360, 'g']], 'Trier, rincer puis faire tremper les haricots blancs secs pendant huit heures.', 300, 21, ['légumineuses'], 480],
  ['lobia', 'aux cornilles', 'lobia masala', 'cornilles', [['cornilles sèches', 360, 'g']], 'Trier, rincer puis faire tremper les cornilles sèches pendant six heures.', 295, 22, ['légumineuses'], 360],
  ['moth', 'aux haricots matki', 'matki masala', 'haricots matki', [['haricots matki secs', 360, 'g']], 'Trier, rincer puis faire tremper les haricots matki secs pendant six heures.', 300, 22, ['légumineuses'], 360],
  ['kulthi', 'au pois cheval', 'kulthi masala', 'pois cheval', [['pois cheval sec', 360, 'g']], 'Trier, rincer puis faire tremper le pois cheval sec pendant huit heures.', 295, 21, ['légumineuses'], 480],
  ['mixte', 'au mélange de haricots', 'mishrit rajma', 'haricots mélangés', [['mélange de haricots rouges, chitra et noirs secs', 370, 'g']], 'Trier, rincer puis faire tremper le mélange de haricots rouges, chitra et noirs secs pendant huit heures.', 310, 22, ['légumineuses'], 480],
])

const rasamVariants = variants([
  ['milagu', 'au poivre noir', 'milagu rasam', 'poivre noir', [['poivre noir en grains', 10, 'g']], 'Torréfier puis concasser grossièrement le poivre noir en grains.', 10, 1, ['Tamil Nadu']],
  ['poondu', 'à l’ail', 'poondu rasam', 'ail', [['ail', 45, 'g']], 'Peler puis écraser grossièrement l’ail au pilon.', 20, 1, ['Tamil Nadu']],
  ['thakkali', 'à la tomate', 'thakkali rasam', 'tomate', [['tomates', 360, 'g']], 'Concasser 360 g de tomates en conservant leur jus.', 50, 2, ['légumes']],
  ['elumichai', 'au citron', 'elumichai rasam', 'citron', [['jus de citron', 70, 'ml']], 'Réserver le jus de citron pour l’ajouter uniquement hors du feu.', 15, 1, ['agrume']],
  ['kollu', 'au pois cheval', 'kollu rasam', 'pois cheval', [['pois cheval cuits', 260, 'g']], 'Écraser grossièrement les pois cheval cuits en gardant une partie de leur texture.', 150, 11, ['légumineuses']],
  ['ananas', 'à l’ananas', 'annasi rasam', 'ananas', [['ananas frais', 300, 'g']], 'Couper l’ananas frais en très petits dés et recueillir son jus.', 75, 1, ['fruit']],
  ['jeera', 'au cumin grillé', 'jeera rasam', 'cumin', [['graines de cumin', 11, 'g']], 'Torréfier puis moudre grossièrement les graines de cumin.', 20, 1, ['épices']],
  ['pudina', 'à la menthe', 'pudina rasam', 'menthe', [['menthe fraîche', 35, 'g']], 'Laver, sécher puis ciseler la menthe fraîche et la réserver pour la fin de cuisson.', 5, 1, ['herbes']],
  ['beetroot', 'à la betterave', 'beetroot rasam', 'betterave', [['betterave cuite', 260, 'g']], 'Mixer finement la betterave cuite jusqu’à obtenir une purée homogène.', 50, 2, ['légumes']],
  ['murungai-keerai', 'aux feuilles de moringa', 'murungai keerai rasam', 'feuilles de moringa', [['feuilles de moringa', 100, 'g']], 'Laver les feuilles de moringa et retirer leurs tiges les plus dures.', 25, 5, ['feuilles']],
]).map((value) => ({
  ...value,
  finishAction: ({
    milagu: 'Ajouter le poivre noir concassé puis chauffer jusqu’aux premiers bouillons sans prolonger.',
    poondu: 'Ajouter l’ail écrasé puis chauffer jusqu’aux premiers bouillons sans prolonger.',
    thakkali: 'Ajouter les 360 g de tomates concassées réservés à la variante puis chauffer jusqu’aux premiers bouillons sans prolonger.',
    elumichai: 'Chauffer jusqu’aux premiers bouillons, couper aussitôt le feu puis incorporer le jus de citron réservé.',
    kollu: 'Ajouter le pois cheval écrasé puis chauffer jusqu’aux premiers bouillons sans prolonger.',
    ananas: 'Ajouter les dés d’ananas et leur jus puis chauffer jusqu’aux premiers bouillons sans prolonger.',
    jeera: 'Ajouter le cumin grillé moulu puis chauffer jusqu’aux premiers bouillons sans prolonger.',
    pudina: 'Chauffer jusqu’aux premiers bouillons, couper aussitôt le feu puis incorporer la menthe ciselée.',
    beetroot: 'Ajouter la purée de betterave puis chauffer jusqu’aux premiers bouillons sans prolonger.',
    'murungai-keerai': 'Ajouter les feuilles de moringa, laisser frémir cinq minutes puis couper le feu.',
  } as Record<string, string>)[value.key],
}))

const breakfastFamilies: readonly IndianFamily[] = [
  family({
    key: 'breakfast-idli', title: 'Idli fermentés à la vapeur', nativeTitle: 'இட்லி', romanizedTitle: 'idli',
    description: 'Des gâteaux souples de riz et d’urad fermentés, cuits uniquement à la vapeur pour un petit-déjeuner léger et nourrissant.',
    culturalNote: 'Dans le Tamil Nadu et le Karnataka, la fermentation nocturne de la pâte d’idli rythme encore la cuisine familiale du matin.',
    category: 'Tiffin fermenté', mealType: 'breakfast', region: 'Tamil Nadu et Karnataka', style: 'Cuisine du Sud',
    baseIngredients: ingredients(['riz étuvé', 300, 'g'], ['urad dal décortiqué', 110, 'g'], ['graines de fenugrec', 3, 'g'], ['eau', 1900, 'ml'], ['sel fin', 7, 'g'], ['huile neutre', 14, 'ml']),
    steps: [
      '{{variantAction}}',
      'Rincer le riz étuvé et le tremper dans 900 ml d’eau; tremper séparément l’urad dal décortiqué et les graines de fenugrec dans 700 ml d’eau pendant six heures.',
      'Égoutter, mixer l’urad dal et le fenugrec avec 180 ml d’eau, puis mixer le riz avec les 120 ml d’eau restants en gardant une texture très légèrement granuleuse.',
      'Réunir les pâtes, incorporer la préparation {{variant}}, couvrir et laisser fermenter huit à douze heures dans un endroit tiède.',
      'Ajouter le sel fin, badigeonner les moules avec l’huile neutre, les remplir aux trois quarts puis cuire les idli douze minutes à la vapeur.',
      'Laisser reposer deux minutes hors vapeur, démouler les idli et les servir bien chauds.',
    ],
    variants: batterVariants, prepTime: 25, cookTime: 12, waitTime: 842, baseCalories: 395, baseProtein: 9, difficulty: 'Intermédiaire',
    storage: 'Réfrigérer les idli cuits au plus deux jours; les remettre à température par une vapeur franche de quatre minutes.', emoji: '⚪',
    photoQueries: ['South Indian idli sambar', 'steamed idli India', 'Tamil Nadu idli breakfast'],
  }),
  family({
    key: 'breakfast-dosa', title: 'Dosa croustillant fermenté', nativeTitle: 'தோசை', romanizedTitle: 'dosai',
    description: 'Une grande crêpe de riz et d’urad fermentés, étalée très finement sur une plaque chaude jusqu’à devenir dentelée et croustillante.',
    culturalNote: 'Le dosa appartient au répertoire quotidien des tiffin du Sud; sa texture dépend d’une fermentation vivante et d’un tawa bien réglé.',
    category: 'Crêpes fermentées', mealType: 'breakfast', region: 'Karnataka et Tamil Nadu', style: 'Cuisine du Sud',
    baseIngredients: ingredients(['riz cru', 330, 'g'], ['urad dal décortiqué', 95, 'g'], ['graines de fenugrec', 3, 'g'], ['eau', 2050, 'ml'], ['sel fin', 8, 'g'], ['huile neutre', 45, 'ml']),
    steps: [
      '{{variantAction}}',
      'Rincer le riz cru puis le tremper dans 950 ml d’eau; tremper l’urad dal décortiqué et les graines de fenugrec dans 700 ml d’eau pendant six heures.',
      'Égoutter et mixer séparément avec 280 ml d’eau, puis réunir les pâtes et laisser fermenter huit à douze heures.',
      'Incorporer le sel fin, la préparation {{variant}} et les 120 ml d’eau restants pour obtenir une pâte coulante mais nappante.',
      'Chauffer un tawa, verser une petite louche, l’étaler en spirale très fine et répartir un peu d’huile neutre autour du disque.',
      'Cuire jusqu’à ce que la face inférieure soit dorée et que les bords se soulèvent, puis plier et servir immédiatement.',
    ],
    variants: batterVariants, prepTime: 25, cookTime: 22, waitTime: 840, baseCalories: 470, baseProtein: 9, difficulty: 'Intermédiaire', batchable: false,
    storage: 'Conserver seulement la pâte fermentée au réfrigérateur pendant vingt-quatre heures; cuire les dosa à la demande et les manger aussitôt.', emoji: '🥞',
    photoQueries: ['masala dosa India', 'plain dosa South Indian breakfast', 'crispy dosa Karnataka'],
  }),
  family({
    key: 'breakfast-upma', title: 'Upma aux épices', nativeTitle: 'ಉಪ್ಪಿಟ್ಟು', romanizedTitle: 'uppittu',
    description: 'Une semoule grillée cuite par absorption avec aromates et tempérage, souple sans être collante et ponctuée d’une variante végétale.',
    culturalNote: 'Appelé uppittu au Karnataka et upma ailleurs dans le Sud, ce plat rapide transforme une céréale sèche en petit-déjeuner complet.',
    category: 'Semoules salées', mealType: 'breakfast', region: 'Karnataka', style: 'Cuisine kannada',
    baseIngredients: ingredients(['semoule de blé fine', 270, 'g'], ['eau', 760, 'ml'], ['oignon', 130, 'g'], ['gingembre frais', 22, 'g'], ['piment vert', 16, 'g'], ['feuilles de curry', 12, 'pièces'], ['graines de moutarde noire', 7, 'g'], ['chana dal', 28, 'g'], ['huile neutre', 35, 'ml'], ['sel fin', 8, 'g']),
    steps: [
      '{{variantAction}}',
      'Griller la semoule de blé fine à sec six minutes, jusqu’à ce qu’elle sente la noisette sans brunir, puis la réserver.',
      'Chauffer l’huile neutre, faire crépiter les graines de moutarde noire, dorer le chana dal puis ajouter les feuilles de curry, le piment vert haché, l’oignon émincé et le gingembre frais râpé.',
      'Ajouter la préparation {{variant}}, verser l’eau et le sel fin, puis porter à franche ébullition.',
      'Verser la semoule grillée en pluie tout en fouettant, couvrir et cuire cinq minutes à feu doux.',
      'Égrener soigneusement l’upma à la fourchette et le servir chaud dès que toute l’eau est absorbée.',
    ],
    variants: vegetableMixVariants, prepTime: 18, cookTime: 18, baseCalories: 325, baseProtein: 10,
    photoQueries: ['upma South Indian breakfast', 'uppittu Karnataka', 'vegetable upma India'],
  }),
  family({
    key: 'breakfast-ven-pongal', title: 'Ven pongal crémeux', nativeTitle: 'வெண் பொங்கல்', romanizedTitle: 'ven pongal',
    description: 'Un mélange très tendre de riz et de moong dal, relevé de poivre, cumin, gingembre et feuilles de curry dans un tempérage parfumé.',
    culturalNote: 'Le ven pongal salé est servi au petit-déjeuner comme dans les temples tamouls; sa texture doit rester volontairement souple et crémeuse.',
    category: 'Riz et lentilles', mealType: 'breakfast', region: 'Tamil Nadu', style: 'Cuisine tamoule',
    baseIngredients: ingredients(['riz ponni', 240, 'g'], ['moong dal', 110, 'g'], ['eau', 1200, 'ml'], ['gingembre frais', 24, 'g'], ['graines de cumin', 8, 'g'], ['poivre noir concassé', 7, 'g'], ['feuilles de curry', 12, 'pièces'], ['ghee', 45, 'g'], ['sel fin', 8, 'g']),
    steps: [
      '{{variantAction}}',
      'Torréfier le moong dal trois minutes à sec, puis le rincer avec le riz ponni.',
      'Cuire le riz et le moong dal avec 1100 ml d’eau et le sel fin sous pression jusqu’à ce que les grains s’écrasent facilement.',
      'Écraser légèrement le mélange et incorporer la préparation {{variant}} avec les 100 ml d’eau restants pour conserver une consistance crémeuse.',
      'Faire fondre le ghee, y frire le gingembre frais râpé, les graines de cumin, le poivre noir concassé et les feuilles de curry.',
      'Verser ce tempérage brûlant sur le pongal, mélanger et servir immédiatement.',
    ],
    variants: riceGarnishVariants, prepTime: 15, cookTime: 28, baseCalories: 380, baseProtein: 12,
    photoQueries: ['ven pongal Tamil breakfast', 'khara pongal India', 'pongal sambar chutney'],
  }),
  family({
    key: 'breakfast-appam', title: 'Appam à dentelle', nativeTitle: 'അപ്പം', romanizedTitle: 'appam',
    description: 'Une crêpe-bol du Kerala, fine et dentelée sur les bords mais moelleuse au centre grâce à une pâte fermentée de riz et noix de coco.',
    culturalNote: 'L’appam se cuit dans une petite poêle incurvée appelée appachatti et accompagne traditionnellement les ragoûts doux du Kerala.',
    category: 'Crêpes de riz', mealType: 'breakfast', region: 'Kerala', style: 'Cuisine malayalie',
    baseIngredients: ingredients(['riz cru', 310, 'g'], ['riz cuit', 70, 'g'], ['noix de coco fraîche râpée', 110, 'g'], ['eau', 1300, 'ml'], ['sucre de canne', 10, 'g'], ['levure boulangère sèche', 4, 'g'], ['sel fin', 7, 'g'], ['huile de coco', 22, 'ml']),
    steps: [
      '{{variantAction}}',
      'Rincer le riz cru et le tremper cinq heures dans 850 ml d’eau, puis l’égoutter.',
      'Mixer le riz trempé avec le riz cuit, la noix de coco fraîche râpée et 330 ml d’eau jusqu’à obtenir une pâte parfaitement lisse.',
      'Délayer la levure boulangère sèche et le sucre de canne dans 60 ml d’eau, incorporer ce mélange à la pâte et laisser fermenter huit heures.',
      'Ajouter le sel fin, la préparation {{variant}} et les 60 ml d’eau restants; huiler légèrement l’appachatti avec l’huile de coco.',
      'Verser une louche, faire tourner la poêle pour former la dentelle, couvrir et cuire sans retourner jusqu’à ce que le centre soit pris.',
    ],
    variants: batterVariants, prepTime: 24, cookTime: 20, waitTime: 780, baseCalories: 460, baseProtein: 6, difficulty: 'Intermédiaire', batchable: false,
    storage: 'Réfrigérer la pâte fermentée au plus vingt-quatre heures; les appam cuits perdent leur dentelle et doivent être consommés aussitôt.',
    photoQueries: ['Kerala appam breakfast', 'palappam Kerala', 'appam lace hopper India'],
  }),
  family({
    key: 'breakfast-puttu', title: 'Puttu étagé à la noix de coco', nativeTitle: 'പുട്ട്', romanizedTitle: 'puttu',
    description: 'Des cylindres friables de farine de riz humidifiée, montés en couches avec de la noix de coco puis cuits à la vapeur dans un puttu-kutti.',
    culturalNote: 'Au Kerala, le test de la poignée de farine qui se tient puis s’émiette garantit la texture du puttu, souvent servi dès le matin.',
    category: 'Vapeur de riz', mealType: 'breakfast', region: 'Kerala', style: 'Cuisine malayalie',
    baseIngredients: ingredients(['farine de riz grossière grillée', 320, 'g'], ['noix de coco fraîche râpée', 130, 'g'], ['eau', 1350, 'ml'], ['sel fin', 7, 'g'], ['graines de cumin', 5, 'g'], ['huile de coco', 12, 'ml']),
    steps: [
      '{{variantAction}}',
      'Mélanger la farine de riz grossière grillée avec le sel fin et les graines de cumin concassées.',
      'Asperger progressivement avec 210 ml d’eau et frotter entre les doigts jusqu’à obtenir un sable humide qui s’agglomère puis s’effrite.',
      'Graisser légèrement le puttu-kutti avec l’huile de coco, puis alterner les 130 g de noix de coco fraîche râpée réservés aux couches, la farine humide et la préparation {{variant}}.',
      'Porter les 1140 ml d’eau restants à ébullition dans la base du cuiseur, fixer le cylindre et cuire huit minutes après l’apparition de vapeur.',
      'Pousser délicatement le cylindre hors du moule et servir le puttu sans le comprimer.',
    ],
    variants: riceGarnishVariants, prepTime: 18, cookTime: 12, baseCalories: 430, baseProtein: 7,
    photoQueries: ['puttu kadala curry Kerala', 'Kerala puttu coconut', 'puttu steam cylinder India'],
  }),
  family({
    key: 'breakfast-idiyappam', title: 'Idiyappam en nids vapeur', nativeTitle: 'ഇടിയപ്പം', romanizedTitle: 'idiyappam',
    description: 'De fins vermicelles de pâte de riz pressés en nids et cuits brièvement à la vapeur, puis relevés d’un tempérage très léger.',
    culturalNote: 'L’idiyappam, aussi appelé nool puttu, est pressé au sevanazhi dans les foyers du Kerala et du Tamil Nadu.',
    category: 'Nouilles de riz vapeur', mealType: 'breakfast', region: 'Kerala et Tamil Nadu', style: 'Cuisine du Sud',
    baseIngredients: ingredients(['farine de riz grillée', 320, 'g'], ['eau', 1450, 'ml'], ['sel fin', 7, 'g'], ['huile de coco', 26, 'ml'], ['graines de moutarde noire', 6, 'g'], ['feuilles de curry', 10, 'pièces']),
    steps: [
      '{{variantAction}}',
      'Porter 430 ml d’eau à ébullition avec le sel fin et 10 ml d’huile de coco, puis les verser progressivement sur la farine de riz grillée.',
      'Mélanger à la spatule puis pétrir prudemment la pâte encore chaude jusqu’à ce qu’elle soit lisse et souple.',
      'Presser la pâte au sevanazhi en nids sur des plaques huilées avec 8 ml d’huile de coco et répartir la préparation {{variant}} sans tasser.',
      'Faire bouillir 1020 ml d’eau dans le cuit-vapeur et cuire les nids six à huit minutes, sans les dessécher.',
      'Chauffer les 8 ml d’huile de coco restants, faire crépiter les graines de moutarde noire avec les feuilles de curry et verser ce tempérage sur les idiyappam.',
    ],
    variants: riceGarnishVariants, prepTime: 24, cookTime: 14, baseCalories: 315, baseProtein: 6, difficulty: 'Intermédiaire',
    photoQueries: ['idiyappam Kerala breakfast', 'string hoppers India', 'idiyappam coconut South India'],
  }),
  family({
    key: 'breakfast-pesarattu', title: 'Pesarattu de haricot mungo', nativeTitle: 'పెసరట్టు', romanizedTitle: 'pesarattu',
    description: 'Une crêpe verte non fermentée de haricot mungo entier, parfumée au gingembre, cumin et piment puis cuite finement sur un tawa.',
    culturalNote: 'Spécialité matinale de l’Andhra Pradesh, le pesarattu se distingue du dosa par sa pâte de mungo utilisée sans fermentation.',
    category: 'Crêpes de légumineuses', mealType: 'breakfast', region: 'Andhra Pradesh', style: 'Cuisine télougoue',
    baseIngredients: ingredients(['haricots mungo entiers', 320, 'g'], ['riz cru', 40, 'g'], ['eau', 1500, 'ml'], ['gingembre frais', 28, 'g'], ['piment vert', 18, 'g'], ['graines de cumin', 7, 'g'], ['sel fin', 8, 'g'], ['huile neutre', 42, 'ml']),
    steps: [
      '{{variantAction}}',
      'Rincer les haricots mungo entiers et le riz cru, puis les tremper six heures dans 1100 ml d’eau.',
      'Égoutter et mixer avec les 28 g de gingembre frais, les 18 g de piment vert, les graines de cumin, le sel fin et 300 ml d’eau réservés à la pâte de base.',
      'Incorporer la préparation {{variant}} et les 100 ml d’eau restants pour obtenir une pâte fluide mais encore légèrement texturée.',
      'Verser une louche sur un tawa chaud, étaler en spirale et répartir un peu d’huile neutre autour des bords.',
      'Dorer la première face, retourner brièvement pour cuire le centre à cœur puis plier et servir.',
    ],
    variants: batterVariants, prepTime: 20, cookTime: 20, waitTime: 360, baseCalories: 400, baseProtein: 17, batchable: false,
    photoQueries: ['pesarattu Andhra Pradesh', 'green gram dosa India', 'pesarattu breakfast'],
  }),
  family({
    key: 'breakfast-akki-rotti', title: 'Akki rotti pressé à la main', nativeTitle: 'ಅಕ್ಕಿ ರೊಟ್ಟಿ', romanizedTitle: 'akki rotti',
    description: 'Une galette de farine de riz garnie d’aromates, pressée directement sur une feuille ou une poêle froide puis dorée sous couvercle.',
    culturalNote: 'Dans le Karnataka, l’akki rotti est façonné avec les doigts mouillés; les petits trous répartissent la chaleur et l’huile.',
    category: 'Pains plats de riz', mealType: 'breakfast', region: 'Karnataka', style: 'Cuisine kannada',
    baseIngredients: ingredients(['farine de riz', 330, 'g'], ['eau chaude', 390, 'ml'], ['oignon rouge', 140, 'g'], ['noix de coco fraîche râpée', 70, 'g'], ['graines de cumin', 7, 'g'], ['piment vert', 16, 'g'], ['coriandre fraîche', 28, 'g'], ['sel fin', 8, 'g'], ['huile neutre', 48, 'ml']),
    steps: [
      '{{variantAction}}',
      'Mélanger la farine de riz avec l’oignon rouge finement ciselé, la noix de coco fraîche râpée, les graines de cumin, le piment vert haché, la coriandre fraîche et le sel fin.',
      'Ajouter la préparation {{variant}}, puis verser l’eau chaude progressivement et pétrir à la cuillère jusqu’à obtenir une pâte souple.',
      'Huiler une poêle froide avec une partie de l’huile neutre, en enduire aussi les doigts, déposer une boule de pâte et la presser très finement en formant trois petits trous.',
      'Couvrir et cuire à feu moyen jusqu’à ce que le dessous soit doré et le dessus complètement pris.',
      'Retourner, ajouter le reste de l’huile neutre autour des bords, dorer la seconde face puis servir chaud.',
    ],
    variants: vegetableMixVariants, prepTime: 22, cookTime: 24, baseCalories: 450, baseProtein: 7, batchable: false,
    photoQueries: ['akki rotti Karnataka', 'masala akki roti', 'rice flour rotti India'],
  }),
  family({
    key: 'breakfast-poha', title: 'Poha tempéré', nativeTitle: 'पोहे', romanizedTitle: 'pohe',
    description: 'Du riz aplati brièvement rincé puis réchauffé avec oignon, moutarde, curry, curcuma et citron afin de rester léger et bien séparé.',
    culturalNote: 'Le poha est un petit-déjeuner quotidien du Maharashtra et du Madhya Pradesh; son rinçage doit l’assouplir sans le détremper.',
    category: 'Riz aplati', mealType: 'breakfast', region: 'Maharashtra', style: 'Cuisine marathe',
    baseIngredients: ingredients(['riz aplati épais poha', 320, 'g'], ['eau', 850, 'ml'], ['oignon', 150, 'g'], ['graines de moutarde noire', 7, 'g'], ['feuilles de curry', 12, 'pièces'], ['curcuma moulu', 4, 'g'], ['piment vert', 15, 'g'], ['huile neutre', 38, 'ml'], ['jus de citron', 45, 'ml'], ['sel fin', 8, 'g']),
    steps: [
      '{{variantAction}}',
      'Rincer rapidement le riz aplati épais poha avec les 850 ml d’eau, l’égoutter puis le laisser gonfler dix minutes.',
      'Chauffer l’huile neutre, faire crépiter les graines de moutarde noire puis ajouter les feuilles de curry et le piment vert haché.',
      'Faire suer l’oignon émincé, ajouter le curcuma moulu, le sel fin et la préparation {{variant}}.',
      'Incorporer délicatement le poha, couvrir et réchauffer quatre minutes à feu doux sans l’écraser.',
      'Couper le feu, arroser de jus de citron, égrener puis servir immédiatement.',
    ],
    variants: vegetableMixVariants, prepTime: 16, cookTime: 12, waitTime: 10, baseCalories: 315, baseProtein: 6,
    photoQueries: ['kanda poha Maharashtra', 'poha Indian breakfast', 'vegetable poha India'],
  }),
  family({
    key: 'breakfast-misal-pav', title: 'Misal pav au tarri', nativeTitle: 'मिसळ पाव', romanizedTitle: 'misal pav',
    description: 'Un curry de légumineuses germées servi avec sauce pimentée tarri, pain pav, coriandre et citron pour un petit-déjeuner généreux.',
    culturalNote: 'Le misal change de force et de couleur selon Pune, Kolhapur ou Nashik, mais conserve le contraste entre usal, tarri et pav.',
    category: 'Currys de rue', mealType: 'breakfast', region: 'Maharashtra', style: 'Cuisine marathe',
    baseIngredients: ingredients(['oignon', 190, 'g'], ['tomates', 300, 'g'], ['ail', 28, 'g'], ['goda masala', 22, 'g'], ['piment rouge moulu', 8, 'g'], ['graines de moutarde noire', 7, 'g'], ['huile neutre', 48, 'ml'], ['eau', 900, 'ml'], ['pains pav', 8, 'pièces'], ['coriandre fraîche', 28, 'g'], ['jus de citron', 50, 'ml'], ['sel fin', 9, 'g']),
    steps: [
      '{{variantAction}}',
      'Chauffer la moitié de l’huile neutre, faire crépiter les graines de moutarde noire puis brunir la moitié de l’oignon avec l’ail.',
      'Ajouter les tomates concassées, le goda masala, le piment rouge moulu et le sel fin; compoter jusqu’à ce que l’huile se sépare.',
      'Ajouter la préparation {{variant}} et 600 ml d’eau, couvrir et mijoter jusqu’à ce que les légumineuses soient tendres.',
      'Prélever un tiers de la sauce, ajouter les 300 ml d’eau et l’huile neutre restants puis faire bouillir cinq minutes pour former le tarri.',
      'Dresser l’usal avec le tarri, le reste d’oignon cru, la coriandre fraîche et le jus de citron; servir les pains pav à côté.',
    ],
    variants: sproutVariants, prepTime: 25, cookTime: 32, baseCalories: 390, baseProtein: 12, difficulty: 'Intermédiaire',
    photoQueries: ['misal pav Maharashtra', 'Kolhapuri misal pav', 'Puneri misal India'],
  }),
  family({
    key: 'breakfast-stuffed-paratha', title: 'Paratha farci du Nord', nativeTitle: 'भरवाँ पराठा', romanizedTitle: 'bharwan paratha',
    description: 'Un pain plat d’atta enfermant une farce sèche et parfumée, abaissé avec soin puis cuit sur le tawa avec un peu de ghee.',
    culturalNote: 'Dans le Pendjab et le nord de l’Inde, le paratha farci transforme légumes, lentilles ou paneer en petit-déjeuner complet.',
    category: 'Pains plats farcis', mealType: 'breakfast', region: 'Pendjab et nord de l’Inde', style: 'Cuisine du Nord',
    baseIngredients: ingredients(['farine de blé atta', 380, 'g'], ['eau', 235, 'ml'], ['sel fin', 8, 'g'], ['ghee', 55, 'g'], ['coriandre moulue', 8, 'g'], ['piment rouge moulu', 5, 'g']),
    steps: [
      '{{variantAction}}',
      'Pétrir la farine de blé atta avec 235 ml d’eau, la moitié du sel fin et 10 g de ghee pendant huit minutes, puis laisser reposer vingt-cinq minutes.',
      'Assaisonner la préparation {{variant}} refroidie avec la coriandre moulue, le piment rouge moulu et le reste du sel fin.',
      'Diviser la pâte, enfermer une portion de farce dans chaque pâton et sceller soigneusement les bords.',
      'Abaisser chaque pâton farci sans le déchirer, puis le poser sur un tawa chaud.',
      'Cuire les deux faces en répartissant le ghee restant jusqu’à apparition de taches dorées et servir brûlant.',
    ],
    variants: breadFillingVariants, prepTime: 28, cookTime: 24, waitTime: 25, baseCalories: 385, baseProtein: 11,
    photoQueries: ['aloo paratha Punjabi breakfast', 'stuffed paratha India', 'gobi paratha tawa'],
  }),
  family({
    key: 'breakfast-chole-bhature', title: 'Chole bhature levés', nativeTitle: 'छोले भटूरे', romanizedTitle: 'chole bhature',
    description: 'Des pois chiches longuement mijotés dans un masala sombre, accompagnés de pains de farine blanche levés puis frits jusqu’à gonflement.',
    culturalNote: 'Associé au Pendjab et à Delhi, le chole bhature est un petit-déjeuner tardif de dhaba dont les pains doivent être frits à la minute.',
    category: 'Pois chiches et pains frits', mealType: 'breakfast', region: 'Pendjab et Delhi', style: 'Cuisine du Nord',
    baseIngredients: ingredients(['pois chiches kabuli cuits', 620, 'g'], ['farine de blé maida', 420, 'g'], ['yaourt nature', 140, 'g'], ['levure boulangère sèche', 5, 'g'], ['eau', 410, 'ml'], ['oignon', 190, 'g'], ['tomates', 320, 'g'], ['pâte de gingembre et ail', 35, 'g'], ['chole masala', 22, 'g'], ['amchur', 7, 'g'], ['huile de friture', 900, 'ml'], ['sel fin', 10, 'g']),
    steps: [
      '{{variantAction}}',
      'Pétrir la farine de blé maida avec le yaourt nature, la levure boulangère sèche, 210 ml d’eau et la moitié du sel fin; couvrir et laisser lever deux heures.',
      'Chauffer 20 ml d’huile de friture, faire suer l’oignon, ajouter la pâte de gingembre et ail, les 320 g de tomates réservés à la sauce, le chole masala, l’amchur et le reste du sel fin; compoter dix minutes.',
      'Ajouter les pois chiches kabuli cuits, la préparation {{variant}} et les 200 ml d’eau restants; mijoter vingt minutes en écrasant quelques pois.',
      'Chauffer les 880 ml d’huile de friture restants à 180 °C, diviser et abaisser la pâte en ovales sans la déchirer.',
      'Frire chaque bhatura jusqu’à gonflement et cuisson complète, égoutter soigneusement puis servir immédiatement avec les chole.',
    ],
    variants: chickpeaVariants, prepTime: 30, cookTime: 38, waitTime: 120, baseCalories: 610, baseProtein: 20, difficulty: 'Intermédiaire', batchable: false,
    storage: 'Réfrigérer uniquement les chole pendant deux jours; ne pas conserver ni réchauffer les bhature frits, qui doivent être servis à la minute.',
    photoQueries: ['chole bhature Delhi', 'Punjabi chole bhature', 'Pindi chole bhatura'],
  }),
  family({
    key: 'breakfast-bedmi-puri', title: 'Bedmi puri avec aloo sabzi', nativeTitle: 'बेड़मी पूरी', romanizedTitle: 'bedmi puri aloo',
    description: 'Des puri croustillants enrichis de lentilles moulues et d’épices, servis avec une sauce de pommes de terre parfumée au gingembre.',
    culturalNote: 'À Delhi, Agra et dans l’Uttar Pradesh, le bedmi puri et son aloo sabzi forment un petit-déjeuner de rue dominical très apprécié.',
    category: 'Pains frits aux lentilles', mealType: 'breakfast', region: 'Uttar Pradesh et Delhi', style: 'Cuisine du Nord',
    baseIngredients: ingredients(['farine de blé atta', 360, 'g'], ['semoule de blé fine', 80, 'g'], ['pommes de terre', 600, 'g'], ['tomates', 260, 'g'], ['gingembre frais', 28, 'g'], ['graines de fenouil', 8, 'g'], ['curcuma moulu', 4, 'g'], ['eau', 1900, 'ml'], ['huile de friture', 850, 'ml'], ['sel fin', 10, 'g']),
    steps: [
      '{{variantAction}}',
      'Égoutter la préparation {{variant}} après son trempage dans 1000 ml d’eau, la moudre grossièrement, puis la pétrir avec la farine de blé atta, la semoule de blé fine, 230 ml d’eau et la moitié du sel fin; reposer vingt minutes.',
      'Cuire les pommes de terre dans 600 ml d’eau, les peler puis les casser en gros morceaux.',
      'Chauffer 20 ml d’huile de friture, faire revenir le gingembre frais râpé et les graines de fenouil, ajouter les tomates, le curcuma moulu, le reste du sel fin et les 70 ml d’eau restants.',
      'Ajouter les pommes de terre et mijoter dix minutes en les écrasant légèrement pour lier la sauce.',
      'Abaisser de petits disques de pâte, les frire dans les 830 ml d’huile de friture restants à 180 °C jusqu’à cuisson complète, égoutter puis servir avec l’aloo sabzi.',
    ],
    variants: dalVariants, prepTime: 28, cookTime: 36, waitTime: 20, baseCalories: 570, baseProtein: 17, difficulty: 'Intermédiaire', batchable: false,
    storage: 'Réfrigérer l’aloo sabzi deux jours; les bedmi puri frits ne se réchauffent pas de façon satisfaisante et doivent être consommés le jour même.',
    photoQueries: ['bedmi puri aloo sabzi', 'Delhi bedmi poori breakfast', 'Agra bedai aloo'],
  }),
  family({
    key: 'breakfast-dhokla', title: 'Dhokla moelleux à la vapeur', nativeTitle: 'ઢોકળા', romanizedTitle: 'dhokla',
    description: 'Un gâteau salé de farine de pois chiches acidulée et aérée, cuit à la vapeur puis arrosé d’un tempérage moutardé légèrement citronné.',
    culturalNote: 'Au Gujarat, khaman et dhokla appartiennent aux farsan; l’agent levant est incorporé juste avant la vapeur pour préserver les bulles.',
    category: 'Gâteaux salés vapeur', mealType: 'breakfast', region: 'Gujarat', style: 'Cuisine gujaratie',
    baseIngredients: ingredients(['farine de pois chiches besan', 310, 'g'], ['yaourt nature', 190, 'g'], ['eau', 950, 'ml'], ['jus de citron', 45, 'ml'], ['sucre de canne', 28, 'g'], ['sel fin', 8, 'g'], ['bicarbonate alimentaire', 7, 'g'], ['huile neutre', 34, 'ml'], ['graines de moutarde noire', 7, 'g'], ['feuilles de curry', 12, 'pièces']),
    steps: [
      '{{variantAction}}',
      'Fouetter la farine de pois chiches besan avec le yaourt nature, 230 ml d’eau, la moitié du jus de citron, la moitié du sucre de canne et le sel fin; reposer vingt minutes.',
      'Incorporer la préparation {{variant}}, puis ajouter le bicarbonate alimentaire en dernier et mélanger très brièvement.',
      'Verser dans un plateau huilé avec 10 ml d’huile neutre et cuire dix-huit minutes au-dessus de 650 ml d’eau bouillante.',
      'Chauffer 24 ml d’huile neutre, faire crépiter les graines de moutarde noire et les feuilles de curry, puis ajouter les 70 ml d’eau, le jus de citron et le sucre restants.',
      'Verser ce tempérage sur le dhokla chaud, laisser absorber dix minutes puis découper en carrés.',
    ],
    variants: batterVariants, prepTime: 20, cookTime: 20, waitTime: 30, baseCalories: 425, baseProtein: 13,
    photoQueries: ['Gujarati dhokla', 'nylon khaman India', 'steamed dhokla mustard tempering'],
  }),
  family({
    key: 'breakfast-thepla', title: 'Thepla au fenugrec', nativeTitle: 'થેપલા', romanizedTitle: 'thepla',
    description: 'Des pains plats gujaratis souples à l’atta, au besan et au fenugrec, pétris avec yaourt et épices puis cuits sur le tawa.',
    culturalNote: 'Le thepla se transporte facilement lors des voyages; le yaourt et l’huile l’aident à rester souple plus longtemps qu’un roti ordinaire.',
    category: 'Pains plats épicés', mealType: 'breakfast', region: 'Gujarat', style: 'Cuisine gujaratie',
    baseIngredients: ingredients(['farine de blé atta', 320, 'g'], ['farine de pois chiches besan', 90, 'g'], ['feuilles de fenugrec fraîches', 150, 'g'], ['yaourt nature', 130, 'g'], ['eau', 100, 'ml'], ['curcuma moulu', 4, 'g'], ['piment rouge moulu', 5, 'g'], ['sel fin', 8, 'g'], ['huile neutre', 55, 'ml']),
    steps: [
      '{{variantAction}}',
      'Mélanger la farine de blé atta, la farine de pois chiches besan, le curcuma moulu, le piment rouge moulu et le sel fin.',
      'Laver, sécher et hacher les 150 g de feuilles de fenugrec fraîches réservés à la pâte, puis les incorporer avec le yaourt nature et la préparation {{variant}}.',
      'Ajouter progressivement l’eau et 15 ml d’huile neutre, pétrir une pâte souple puis la laisser reposer vingt minutes.',
      'Diviser la pâte et abaisser de fins disques entre deux feuilles de papier cuisson.',
      'Cuire chaque thepla sur le tawa en répartissant les 40 ml d’huile neutre restants, jusqu’à ce que les deux faces soient ponctuées de brun.',
    ],
    variants: vegetableMixVariants, prepTime: 24, cookTime: 22, waitTime: 20, baseCalories: 505, baseProtein: 13,
    photoQueries: ['Gujarati methi thepla', 'thepla Indian flatbread', 'thepla Gujarat breakfast'],
  }),
  family({
    key: 'breakfast-litti-chokha', title: 'Litti chokha du Bihar', nativeTitle: 'लिट्टी चोखा', romanizedTitle: 'litti chokha',
    description: 'Des boules de pâte de blé farcies de sattu épicé, rôties jusqu’à cœur puis servies avec un chokha fumé d’aubergine, tomate et pomme de terre.',
    culturalNote: 'Emblématique du Bihar, la litti se rôtissait sur des braises de bouse séchée; le four domestique reproduit aujourd’hui cette chaleur enveloppante.',
    category: 'Pains rôtis farcis', mealType: 'breakfast', region: 'Bihar', style: 'Cuisine biharie',
    baseIngredients: ingredients(['farine de blé atta', 380, 'g'], ['eau', 240, 'ml'], ['ghee', 65, 'g'], ['sel fin', 9, 'g'], ['aubergine', 420, 'g'], ['tomates', 300, 'g'], ['pomme de terre', 320, 'g'], ['huile de moutarde', 28, 'ml'], ['jus de citron', 42, 'ml'], ['coriandre fraîche', 26, 'g']),
    steps: [
      '{{variantAction}}',
      'Pétrir la farine de blé atta avec l’eau, 15 g de ghee et la moitié du sel fin; couvrir et laisser reposer vingt minutes.',
      'Humecter la préparation {{variant}} avec 21 ml de jus de citron et 14 ml d’huile de moutarde, puis former une farce qui se tient sans devenir pâteuse.',
      'Enfermer la farce dans les pâtons, bien sceller et rôtir les litti au four à 210 °C pendant trente minutes en les retournant à mi-cuisson.',
      'Rôtir l’aubergine et les tomates jusqu’à peau noircie; cuire la pomme de terre à la vapeur, puis peler et écraser les trois légumes avec le reste du sel fin, les 21 ml de jus de citron et les 14 ml d’huile de moutarde réservés au chokha.',
      'Badigeonner les litti brûlantes avec le ghee restant, parsemer le chokha avec les 26 g de coriandre fraîche réservés à la finition et servir ensemble.',
    ],
    variants: littiFlavorVariants, prepTime: 32, cookTime: 38, waitTime: 20, baseCalories: 650, baseProtein: 16, difficulty: 'Intermédiaire',
    photoQueries: ['litti chokha Bihar', 'Bihari litti chokha', 'roasted litti sattu India'],
  }),
  family({
    key: 'breakfast-luchi-alur-dom', title: 'Luchi avec alur dom', nativeTitle: 'লুচি আলুর দম', romanizedTitle: 'luchi alur dom',
    description: 'De petits pains bengalis de farine blanche frits et gonflés, accompagnés d’un curry de pommes de terre épais aux épices chaudes.',
    culturalNote: 'Le couple luchi–alur dom marque les matinées de fête au Bengale; les luchi doivent gonfler sans colorer excessivement.',
    category: 'Pains frits et curry', mealType: 'breakfast', region: 'Bengale-Occidental', style: 'Cuisine bengalie',
    baseIngredients: ingredients(['farine de blé maida', 400, 'g'], ['eau', 1230, 'ml'], ['ghee', 35, 'g'], ['pommes de terre nouvelles', 650, 'g'], ['tomates', 280, 'g'], ['gingembre frais', 28, 'g'], ['curcuma moulu', 4, 'g'], ['garam masala bengali', 9, 'g'], ['huile de friture', 900, 'ml'], ['sel fin', 10, 'g']),
    steps: [
      '{{variantAction}}',
      'Sabler la farine de blé maida avec le ghee, ajouter 190 ml d’eau et la moitié du sel fin, pétrir puis reposer trente minutes.',
      'Cuire les pommes de terre nouvelles dans 1000 ml d’eau jusqu’à tendreté, les peler puis les piquer sans les briser.',
      'Chauffer 20 ml d’huile de friture, faire revenir le gingembre frais râpé, les 280 g de tomates concassées réservés à la sauce, le curcuma moulu, le garam masala bengali et le reste du sel fin; ajouter la préparation {{variant}}.',
      'Ajouter les pommes de terre et les 40 ml d’eau restants, couvrir puis mijoter quinze minutes jusqu’à sauce épaisse.',
      'Abaisser les luchi, les frire une à une dans les 880 ml d’huile de friture restants à 180 °C jusqu’à gonflement complet, égoutter et servir avec l’alur dom.',
    ],
    variants: potatoCurryVariants, prepTime: 28, cookTime: 34, waitTime: 30, baseCalories: 590, baseProtein: 11, batchable: false,
    photoQueries: ['luchi alur dom Bengali breakfast', 'Bengali luchi potato curry', 'luchi aloo dum India'],
  }),
  family({
    key: 'breakfast-pakhala', title: 'Pakhala bhata fermenté', nativeTitle: 'ପଖାଳ ଭାତ', romanizedTitle: 'pakhala bhata',
    description: 'Du riz cuit rafraîchi dans de l’eau légèrement fermentée et acidulée, tempéré avec moutarde et curry puis garni selon la saison.',
    culturalNote: 'En Odisha, le pakhala hydrate pendant les fortes chaleurs; une fermentation courte au frais développe son acidité sans compromettre la sécurité.',
    category: 'Riz fermenté', mealType: 'breakfast', region: 'Odisha', style: 'Cuisine odia',
    baseIngredients: ingredients(['riz sona masuri', 300, 'g'], ['eau', 1500, 'ml'], ['yaourt nature', 180, 'g'], ['sel fin', 8, 'g'], ['graines de moutarde noire', 7, 'g'], ['feuilles de curry', 12, 'pièces'], ['piment vert', 14, 'g'], ['huile de moutarde', 30, 'ml'], ['jus de citron vert', 40, 'ml']),
    steps: [
      '{{variantAction}}',
      'Rincer le riz sona masuri puis le cuire avec 700 ml d’eau jusqu’à tendreté; l’étaler et le refroidir rapidement.',
      'Mélanger le riz refroidi avec 740 ml d’eau, le yaourt nature et le sel fin; couvrir et laisser acidifier six heures au réfrigérateur.',
      'Chauffer l’huile de moutarde, faire crépiter les graines de moutarde noire puis ajouter les feuilles de curry et le piment vert fendu.',
      'Verser le tempérage sur le riz, incorporer la préparation {{variant}} et ajuster avec les 60 ml d’eau restants.',
      'Ajouter le jus de citron vert au dernier moment et servir le pakhala bien frais le jour même.',
    ],
    variants: riceGarnishVariants, prepTime: 18, cookTime: 22, waitTime: 360, baseCalories: 320, baseProtein: 8,
    storage: 'Maintenir le pakhala au réfrigérateur pendant sa courte acidification et le consommer dans la journée; ne jamais le laisser fermenter à température ambiante.',
    photoQueries: ['pakhala bhata Odisha', 'Odia pakhala rice', 'dahi pakhala India'],
  }),
  family({
    key: 'breakfast-jolpan', title: 'Jolpan assamais au doi et gur', nativeTitle: 'জলপান', romanizedTitle: 'jolpan',
    description: 'Un petit-déjeuner assamais assemblé autour d’un produit de riz, de yaourt, de jaggery, de banane et de noix de coco, sans cuisson lourde.',
    culturalNote: 'Le jolpan désigne moins une recette unique qu’une manière assamaise d’accueillir le matin avec riz transformé, doi et gur.',
    category: 'Bols de riz traditionnels', mealType: 'breakfast', region: 'Assam', style: 'Cuisine assamaise',
    baseIngredients: ingredients(['yaourt nature épais', 520, 'g'], ['jaggery de canne', 120, 'g'], ['banane mûre', 320, 'g'], ['noix de coco fraîche râpée', 90, 'g'], ['cardamome verte', 5, 'g'], ['sel fin', 2, 'g']),
    steps: [
      '{{variantAction}}',
      'Écraser grossièrement la banane mûre et râper finement le jaggery de canne.',
      'Ouvrir les gousses de cardamome verte, moudre les graines puis les mélanger au yaourt nature épais avec le sel fin.',
      'Répartir la préparation {{variant}} dans quatre bols sans la compacter.',
      'Ajouter le yaourt parfumé, la banane écrasée et le jaggery râpé en couches distinctes.',
      'Terminer avec la noix de coco fraîche râpée et servir immédiatement pour préserver les textures.',
    ],
    variants: jolpanVariants, prepTime: 18, cookTime: 5, baseCalories: 290, baseProtein: 9, difficulty: 'Très facile', batchable: false,
    storage: 'Conserver séparément les éléments au réfrigérateur pendant vingt-quatre heures au maximum et assembler le jolpan uniquement au moment de servir.',
    photoQueries: ['Assamese jolpan doi gur', 'Assam jolpan breakfast', 'chira doi gur Assam'],
  }),
]

const lunchFamilies: readonly IndianFamily[] = [
  family({
    key: 'lunch-dal-tadka', title: 'Dal tadka avec riz', nativeTitle: 'दाल तड़का चावल', romanizedTitle: 'dal tadka chawal',
    description: 'Des lentilles fondantes cuites au curcuma, couvertes d’un tempérage brûlant au cumin, ail et ghee puis accompagnées de riz vapeur.',
    culturalNote: 'Le dal tadka est un pilier des repas familiaux du nord de l’Inde; le second tempérage apporte son parfum au moment du service.',
    category: 'Lentilles et riz', mealType: 'lunch', region: 'Nord de l’Inde', style: 'Cuisine familiale du Nord',
    baseIngredients: ingredients(['riz basmati', 300, 'g'], ['eau', 3100, 'ml'], ['oignon', 160, 'g'], ['tomates', 300, 'g'], ['ail', 32, 'g'], ['gingembre frais', 25, 'g'], ['curcuma moulu', 4, 'g'], ['graines de cumin', 8, 'g'], ['ghee', 45, 'g'], ['coriandre fraîche', 28, 'g'], ['sel fin', 10, 'g']),
    steps: [
      '{{variantAction}}',
      'Égoutter la préparation {{variant}} après son trempage dans 1000 ml d’eau, puis la cuire avec 900 ml d’eau, le curcuma moulu et la moitié du sel fin jusqu’à tendreté complète.',
      'Rincer le riz basmati et le cuire à couvert avec 750 ml d’eau; le laisser reposer dix minutes hors du feu.',
      'Faire fondre la moitié du ghee, suer l’oignon, les tomates et le gingembre frais râpé, puis incorporer ce masala aux lentilles avec les 450 ml d’eau restants.',
      'Faire chauffer le reste du ghee, y dorer l’ail émincé et faire crépiter les graines de cumin; verser ce tadka brûlant sur le dal avec le reste du sel fin.',
      'Parsemer de coriandre fraîche et servir le dal immédiatement avec le riz basmati.',
    ],
    variants: dalVariants, prepTime: 22, cookTime: 42, waitTime: 10, baseCalories: 420, baseProtein: 11,
    photoQueries: ['dal tadka chawal India', 'Indian dal tadka rice', 'yellow dal tadka bowl'],
  }),
  family({
    key: 'lunch-rajma-chawal', title: 'Haricots masala avec riz', nativeTitle: 'राजमा चावल', romanizedTitle: 'rajma chawal',
    description: 'Des haricots trempés puis cuits jusqu’à devenir crémeux, mijotés dans un masala d’oignon et tomate et servis sur du riz basmati.',
    culturalNote: 'Le rajma chawal est particulièrement associé au Pendjab, à Delhi, au Jammu et au Cachemire, où les variétés de haricot diffèrent.',
    category: 'Haricots et riz', mealType: 'lunch', region: 'Pendjab, Jammu et Cachemire', style: 'Cuisine du Nord',
    baseIngredients: ingredients(['riz basmati', 300, 'g'], ['eau', 3800, 'ml'], ['oignon', 190, 'g'], ['tomates', 340, 'g'], ['pâte de gingembre et ail', 38, 'g'], ['coriandre moulue', 10, 'g'], ['cumin moulu', 7, 'g'], ['garam masala', 7, 'g'], ['huile neutre', 42, 'ml'], ['coriandre fraîche', 28, 'g'], ['sel fin', 11, 'g']),
    steps: [
      '{{variantAction}}',
      'Égoutter la préparation {{variant}} après son trempage dans 1600 ml d’eau, puis la cuire sous pression avec 1050 ml d’eau et la moitié du sel fin jusqu’à ce qu’elle s’écrase facilement.',
      'Rincer le riz basmati, le cuire avec 750 ml d’eau puis le laisser reposer couvert dix minutes.',
      'Chauffer l’huile neutre, brunir l’oignon, ajouter la pâte de gingembre et ail, les tomates, la coriandre moulue et le cumin moulu; compoter douze minutes.',
      'Ajouter les haricots cuits avec les 400 ml d’eau restants, mijoter vingt minutes en écrasant une petite louche puis ajouter le garam masala et le reste du sel fin.',
      'Parsemer de coriandre fraîche et servir le rajma masala sur le riz basmati.',
    ],
    variants: beanVariants, prepTime: 25, cookTime: 58, waitTime: 10, baseCalories: 430, baseProtein: 12,
    photoQueries: ['rajma chawal India', 'Punjabi rajma rice', 'Jammu rajma curry'],
  }),
  family({
    key: 'lunch-chole-chawal', title: 'Chole masala avec riz', nativeTitle: 'छोले चावल', romanizedTitle: 'chole chawal',
    description: 'Des pois chiches kabuli enrobés d’une sauce d’oignon, tomate et chole masala, servis avec un riz basmati bien détaché.',
    culturalNote: 'Plus quotidien et moins riche que le chole bhature, le chole chawal compose un déjeuner végétarien courant dans le nord de l’Inde.',
    category: 'Pois chiches et riz', mealType: 'lunch', region: 'Pendjab et Delhi', style: 'Cuisine du Nord',
    baseIngredients: ingredients(['pois chiches kabuli cuits', 650, 'g'], ['riz basmati', 300, 'g'], ['eau', 1250, 'ml'], ['oignon', 190, 'g'], ['tomates', 340, 'g'], ['pâte de gingembre et ail', 38, 'g'], ['chole masala', 22, 'g'], ['huile neutre', 42, 'ml'], ['coriandre fraîche', 28, 'g'], ['jus de citron', 45, 'ml'], ['sel fin', 10, 'g']),
    steps: [
      '{{variantAction}}',
      'Rincer le riz basmati, le cuire à couvert avec 750 ml d’eau et la moitié du sel fin puis le laisser reposer dix minutes.',
      'Chauffer l’huile neutre, brunir l’oignon puis ajouter la pâte de gingembre et ail, les 340 g de tomates réservés à la sauce et le chole masala; compoter douze minutes.',
      'Ajouter les pois chiches kabuli cuits, la préparation {{variant}}, les 500 ml d’eau restants et le reste du sel fin.',
      'Mijoter vingt minutes à découvert en écrasant une petite partie des pois chiches pour lier la sauce.',
      'Ajouter le jus de citron, parsemer de coriandre fraîche et servir avec le riz basmati.',
    ],
    variants: chickpeaVariants, prepTime: 20, cookTime: 34, waitTime: 10, baseCalories: 700, baseProtein: 16,
    photoQueries: ['chole chawal India', 'chana masala rice', 'Punjabi chickpea curry rice'],
  }),
  family({
    key: 'lunch-kadhi-chawal', title: 'Kadhi chawal aux pakora', nativeTitle: 'कढ़ी चावल', romanizedTitle: 'kadhi chawal',
    description: 'Une sauce acidulée au yaourt et au besan, cuite longuement puis garnie de petits pakora végétaux et servie avec du riz.',
    culturalNote: 'La kadhi varie du Pendjab au Gujarat et au Rajasthan; cette version du Nord conserve la cuisson lente qui retire le goût cru du besan.',
    category: 'Sauces au yaourt', mealType: 'lunch', region: 'Pendjab et Rajasthan', style: 'Cuisine du Nord-Ouest',
    baseIngredients: ingredients(['yaourt nature', 600, 'g'], ['farine de pois chiches besan', 330, 'g'], ['riz basmati', 300, 'g'], ['eau', 2450, 'ml'], ['curcuma moulu', 4, 'g'], ['graines de moutarde noire', 7, 'g'], ['graines de fenugrec', 4, 'g'], ['feuilles de curry', 12, 'pièces'], ['huile de friture', 850, 'ml'], ['sel fin', 11, 'g']),
    steps: [
      '{{variantAction}}',
      'Fouetter le yaourt nature avec 190 g de farine de pois chiches besan, 1050 ml d’eau, le curcuma moulu et la moitié du sel fin.',
      'Porter doucement à ébullition en remuant, puis cuire la kadhi trente minutes à petit frémissement.',
      'Mélanger la préparation {{variant}} avec les 140 g de besan restants et 100 ml d’eau, former de petits pakora puis les frire à 175 °C dans l’huile de friture jusqu’à cuisson complète.',
      'Rincer le riz basmati et le cuire avec 750 ml d’eau; chauffer une cuillerée de l’huile de friture refroidie et filtrée pour faire crépiter les graines de moutarde noire, les graines de fenugrec et les feuilles de curry.',
      'Ajouter les 550 ml d’eau et le sel restants à la kadhi, incorporer les pakora, verser le tempérage et servir avec le riz.',
    ],
    variants: vegetableMixVariants, prepTime: 24, cookTime: 45, baseCalories: 760, baseProtein: 16, difficulty: 'Intermédiaire',
    storage: 'Réfrigérer la kadhi sans le riz pendant deux jours; conserver les pakora séparément et réchauffer la sauce jusqu’à frémissement avant de les ajouter.',
    photoQueries: ['Punjabi kadhi chawal pakora', 'kadhi rice India', 'Indian yogurt curry pakora'],
  }),
  family({
    key: 'lunch-sambar-sadam', title: 'Sambar sadam complet', nativeTitle: 'சாம்பார் சாதம்', romanizedTitle: 'sambar sadam',
    description: 'Du riz et du toor dal cuits avec tamarin, sambar podi et légumes jusqu’à une texture souple, puis terminés par un tempérage moutardé.',
    culturalNote: 'Le sambar sadam réunit en un seul récipient le riz et le sambar du repas tamoul, tout en conservant l’acidité du tamarin.',
    category: 'Riz aux lentilles du Sud', mealType: 'lunch', region: 'Tamil Nadu', style: 'Cuisine tamoule',
    baseIngredients: ingredients(['riz sona masuri', 280, 'g'], ['toor dal', 150, 'g'], ['eau', 1800, 'ml'], ['pulpe de tamarin', 65, 'g'], ['sambar podi', 24, 'g'], ['curcuma moulu', 4, 'g'], ['graines de moutarde noire', 7, 'g'], ['feuilles de curry', 12, 'pièces'], ['huile de sésame', 38, 'ml'], ['sel fin', 10, 'g']),
    steps: [
      '{{variantAction}}',
      'Rincer le riz sona masuri et le toor dal, puis les cuire sous pression avec 1050 ml d’eau et le curcuma moulu jusqu’à tendreté.',
      'Délayer la pulpe de tamarin dans 350 ml d’eau, filtrer puis faire bouillir cet extrait avec le sambar podi, le sel fin et la préparation {{variant}} pendant douze minutes.',
      'Ajouter le riz et le dal cuits, verser 350 ml d’eau et mijoter huit minutes en remuant pour obtenir une texture souple.',
      'Chauffer l’huile de sésame, faire crépiter les graines de moutarde noire et frire les feuilles de curry.',
      'Verser le tempérage sur le sambar sadam, ajuster avec les 50 ml d’eau restants et servir brûlant.',
    ],
    variants: vegetableMixVariants, prepTime: 22, cookTime: 38, baseCalories: 430, baseProtein: 14,
    photoQueries: ['sambar sadam Tamil Nadu', 'sambar rice South India', 'vegetable sambar rice'],
  }),
  family({
    key: 'lunch-rasam-rice', title: 'Rasam avec riz vapeur', nativeTitle: 'ரசம் சாதம்', romanizedTitle: 'rasam sadam',
    description: 'Un bouillon tamoul vif au tamarin, tomate, épices et toor dal, servi très chaud sur un riz vapeur pour un déjeuner léger.',
    culturalNote: 'Le rasam est bu ou versé sur le riz au fil du repas du Sud; il ne doit pas bouillir longtemps après son dernier tempérage.',
    category: 'Bouillons épicés et riz', mealType: 'lunch', region: 'Tamil Nadu', style: 'Cuisine tamoule', role: 'Soupe',
    baseIngredients: ingredients(['riz sona masuri', 300, 'g'], ['toor dal cuit', 220, 'g'], ['tomates', 280, 'g'], ['pulpe de tamarin', 55, 'g'], ['eau', 1900, 'ml'], ['rasam podi', 18, 'g'], ['graines de moutarde noire', 7, 'g'], ['feuilles de curry', 12, 'pièces'], ['ghee', 28, 'g'], ['coriandre fraîche', 25, 'g'], ['sel fin', 10, 'g']),
    steps: [
      '{{variantAction}}',
      'Rincer le riz sona masuri et le cuire à couvert avec 750 ml d’eau et la moitié du sel fin.',
      'Délayer la pulpe de tamarin dans 350 ml d’eau, filtrer puis faire frémir avec les 280 g de tomates concassées réservés à la base, le rasam podi et le reste du sel fin pendant dix minutes.',
      'Écraser le toor dal cuit avec 500 ml d’eau et l’ajouter au rasam. {{variantFinish}}',
      'Faire fondre le ghee, faire crépiter les graines de moutarde noire et frire les feuilles de curry, puis verser sur le rasam.',
      'Ajouter les 300 ml d’eau restants pour régler la fluidité, parsemer de coriandre fraîche et servir le rasam fumant avec le riz.',
    ],
    variants: rasamVariants, prepTime: 18, cookTime: 28, baseCalories: 345, baseProtein: 10,
    photoQueries: ['rasam rice Tamil Nadu', 'South Indian rasam sadam', 'tomato rasam bowl India'],
  }),
  family({
    key: 'lunch-lemon-rice', title: 'Riz au citron tempéré', nativeTitle: 'எலுமிச்சை சாதம்', romanizedTitle: 'elumichai sadam',
    description: 'Un riz refroidi puis enrobé d’un tempérage au curcuma, moutarde et curry, acidulé généreusement au citron hors du feu.',
    culturalNote: 'Le riz au citron voyage bien dans les boîtes-repas du Sud; l’ajout du jus hors du feu préserve son parfum et évite l’amertume.',
    category: 'Riz assaisonné', mealType: 'lunch', region: 'Tamil Nadu et Karnataka', style: 'Cuisine du Sud',
    baseIngredients: ingredients(['riz sona masuri', 340, 'g'], ['eau', 850, 'ml'], ['jus de citron', 100, 'ml'], ['graines de moutarde noire', 7, 'g'], ['urad dal', 25, 'g'], ['feuilles de curry', 14, 'pièces'], ['curcuma moulu', 4, 'g'], ['piment vert', 16, 'g'], ['huile de sésame', 42, 'ml'], ['sel fin', 9, 'g']),
    steps: [
      '{{variantAction}}',
      'Rincer le riz sona masuri, le cuire avec l’eau et la moitié du sel fin, puis l’étaler pour qu’il refroidisse rapidement sans coller.',
      'Chauffer l’huile de sésame, faire crépiter les graines de moutarde noire puis dorer l’urad dal.',
      'Ajouter les feuilles de curry, le piment vert haché et le curcuma moulu; cuire deux minutes.',
      'Ajouter le riz froid, le reste du sel fin et la préparation {{variant}}, puis mélanger délicatement jusqu’à réchauffement complet.',
      'Couper le feu, incorporer le jus de citron et servir tiède ou refroidir rapidement pour une boîte-repas.',
    ],
    variants: riceGarnishVariants, prepTime: 18, cookTime: 22, baseCalories: 370, baseProtein: 7,
    storage: 'Refroidir le riz en moins d’une heure, le réfrigérer aussitôt et le consommer dans les vingt-quatre heures, froid ou réchauffé une seule fois.',
    photoQueries: ['lemon rice South India', 'elumichai sadam Tamil', 'Indian lemon rice curry leaves'],
  }),
  family({
    key: 'lunch-puliyodarai', title: 'Puliyodarai au tamarin', nativeTitle: 'புளியோதரை', romanizedTitle: 'puliyodarai',
    description: 'Un riz refroidi mélangé à une pâte concentrée de tamarin, piments et épices torréfiées, fini par un tempérage de moutarde et curry.',
    culturalNote: 'Le puliyodarai est offert dans plusieurs temples du Sud; sa pâte pulikaichal doit être cuite jusqu’à perdre toute humidité crue.',
    category: 'Riz au tamarin', mealType: 'lunch', region: 'Tamil Nadu et Karnataka', style: 'Cuisine de temple du Sud',
    baseIngredients: ingredients(['riz sona masuri', 340, 'g'], ['eau', 1000, 'ml'], ['pulpe de tamarin', 100, 'g'], ['jaggery de canne', 35, 'g'], ['coriandre en grains', 12, 'g'], ['piments rouges secs', 14, 'g'], ['graines de moutarde noire', 7, 'g'], ['feuilles de curry', 14, 'pièces'], ['huile de sésame', 50, 'ml'], ['sel fin', 10, 'g']),
    steps: [
      '{{variantAction}}',
      'Rincer le riz sona masuri, le cuire avec 760 ml d’eau et la moitié du sel fin puis l’étaler pour le refroidir rapidement.',
      'Torréfier la coriandre en grains et les piments rouges secs, puis les moudre en poudre.',
      'Délayer la pulpe de tamarin dans 240 ml d’eau, filtrer et cuire avec le jaggery de canne, la poudre d’épices et le reste du sel fin jusqu’à pâte épaisse.',
      'Chauffer l’huile de sésame, faire crépiter les graines de moutarde noire et frire les feuilles de curry.',
      'Mélanger la pâte de tamarin, le tempérage, la préparation {{variant}} et le riz refroidi; laisser reposer trente minutes avant de servir.',
    ],
    variants: riceGarnishVariants, prepTime: 20, cookTime: 30, waitTime: 30, baseCalories: 395, baseProtein: 7,
    storage: 'Refroidir rapidement, conserver au réfrigérateur au plus vingt-quatre heures et ne réchauffer qu’une seule fois jusqu’à cœur.',
    photoQueries: ['puliyodarai tamarind rice', 'South Indian tamarind rice', 'temple puliyogare India'],
  }),
  family({
    key: 'lunch-curd-rice', title: 'Riz au yaourt tempéré', nativeTitle: 'தயிர் சாதம்', romanizedTitle: 'thayir sadam',
    description: 'Un riz très tendre refroidi puis mélangé au yaourt, au lait et à un tempérage moutardé, avec une garniture fraîche ou croquante.',
    culturalNote: 'Le thayir sadam clôt souvent le repas tamoul; il apaise le palais et doit rester frais, souple et légèrement acidulé.',
    category: 'Riz au yaourt', mealType: 'lunch', region: 'Tamil Nadu', style: 'Cuisine tamoule',
    baseIngredients: ingredients(['riz sona masuri', 320, 'g'], ['eau', 1050, 'ml'], ['yaourt nature', 650, 'g'], ['lait entier', 180, 'ml'], ['sel fin', 8, 'g'], ['graines de moutarde noire', 7, 'g'], ['urad dal', 24, 'g'], ['feuilles de curry', 12, 'pièces'], ['gingembre frais', 22, 'g'], ['huile neutre', 32, 'ml']),
    steps: [
      '{{variantAction}}',
      'Rincer le riz sona masuri et le cuire avec l’eau et la moitié du sel fin jusqu’à ce qu’il soit très tendre; l’écraser légèrement.',
      'Étaler le riz, le refroidir rapidement puis incorporer le lait entier et le yaourt nature froid.',
      'Chauffer l’huile neutre, faire crépiter les graines de moutarde noire, dorer l’urad dal puis ajouter les feuilles de curry et le gingembre frais haché.',
      'Verser le tempérage sur le riz, ajouter le reste du sel fin et incorporer la préparation {{variant}}.',
      'Maintenir au froid et servir dans l’heure, sans laisser le riz au yaourt à température ambiante.',
    ],
    variants: riceGarnishVariants, prepTime: 18, cookTime: 25, baseCalories: 410, baseProtein: 13, batchable: false,
    storage: 'Réfrigérer immédiatement et consommer le riz au yaourt dans les vingt-quatre heures; ne pas le congeler ni le laisser à température ambiante.',
    photoQueries: ['curd rice South India', 'thayir sadam Tamil Nadu', 'Indian yogurt rice tempering'],
  }),
  family({
    key: 'lunch-biryani', title: 'Biryani dum parfumé', nativeTitle: 'बिरयानी', romanizedTitle: 'biryani',
    description: 'Du riz basmati partiellement cuit, monté en couches avec une garniture masala, herbes, safran et oignons frits puis fini à l’étouffée.',
    culturalNote: 'Les traditions de biryani varient fortement entre Hyderabad, Lucknow, Kolkata et les côtes; la cuisson dum scelle leurs parfums.',
    category: 'Riz dum', mealType: 'lunch', region: 'Hyderabad, Lucknow et toute l’Inde', style: 'Cuisine indo-musulmane',
    baseIngredients: ingredients(['riz basmati vieilli', 380, 'g'], ['eau', 2400, 'ml'], ['oignon', 260, 'g'], ['yaourt nature', 220, 'g'], ['pâte de gingembre et ail', 38, 'g'], ['garam masala', 12, 'g'], ['safran', 0.5, 'g'], ['lait entier', 90, 'ml'], ['menthe fraîche', 28, 'g'], ['coriandre fraîche', 28, 'g'], ['ghee', 65, 'g'], ['sel fin', 12, 'g']),
    steps: [
      '{{variantAction}}',
      '{{variantFinish}}',
      'Rincer le riz basmati vieilli, le précuire sept minutes dans 2200 ml d’eau avec la moitié du sel fin, puis l’égoutter encore ferme.',
      'Faire dorer l’oignon dans le ghee restant après la préparation de la variante, en réserver la moitié; ajouter la pâte de gingembre et ail, le yaourt nature, le garam masala, la préparation {{variant}} et le reste du sel fin.',
      'Monter en couches le masala et le riz avec la menthe fraîche, la coriandre fraîche et l’oignon réservé; infuser le safran dans le lait entier chaud et le verser avec les 200 ml d’eau restants.',
      'Fermer hermétiquement, cuire huit minutes à feu moyen puis douze minutes à feu très doux; vérifier que la garniture est fumante avant de servir.',
    ],
    variants: riceMealVariants, prepTime: 32, cookTime: 80, baseCalories: 480, baseProtein: 10, difficulty: 'Intermédiaire',
    storage: 'Refroidir le biryani rapidement, le réfrigérer dans les deux heures et le consommer sous vingt-quatre heures après un seul réchauffage complet.',
    photoQueries: ['Indian dum biryani', 'Hyderabadi biryani rice', 'Lucknowi biryani India'],
  }),
  family({
    key: 'lunch-khichdi', title: 'Khichdi de riz et lentilles', nativeTitle: 'खिचड़ी', romanizedTitle: 'khichdi',
    description: 'Un plat souple de riz et de légumineuses cuit dans une seule marmite avec curcuma, gingembre, cumin et ghee jusqu’à parfaite tendreté.',
    culturalNote: 'La khichdi traverse l’Inde sous de nombreuses formes régionales; sa simplicité en fait un repas domestique réconfortant et digeste.',
    category: 'Marmites de riz et dal', mealType: 'lunch', region: 'Toute l’Inde', style: 'Cuisine familiale',
    baseIngredients: ingredients(['riz sona masuri', 280, 'g'], ['eau', 2700, 'ml'], ['gingembre frais', 25, 'g'], ['graines de cumin', 8, 'g'], ['curcuma moulu', 4, 'g'], ['asafoetida pure', 2, 'g'], ['ghee', 45, 'g'], ['coriandre fraîche', 26, 'g'], ['sel fin', 10, 'g']),
    steps: [
      '{{variantAction}}',
      'Égoutter la préparation {{variant}} après son trempage dans 900 ml d’eau; rincer séparément le riz sona masuri.',
      'Faire fondre le ghee, faire crépiter les graines de cumin puis ajouter le gingembre frais râpé, l’asafoetida pure et le curcuma moulu.',
      'Ajouter le riz, la préparation {{variant}}, 1500 ml d’eau et le sel fin; cuire sous pression jusqu’à ce que les grains soient très tendres.',
      'Mélanger vigoureusement et ajouter progressivement les 300 ml d’eau restants jusqu’à obtenir la consistance souhaitée.',
      'Parsemer de coriandre fraîche et servir la khichdi fumante.',
    ],
    variants: dalVariants, prepTime: 18, cookTime: 32, baseCalories: 390, baseProtein: 10,
    photoQueries: ['Indian khichdi rice lentils', 'moong dal khichdi India', 'khichdi bowl ghee'],
  }),
  family({
    key: 'lunch-roti-sabzi', title: 'Roti avec sabzi sèche', nativeTitle: 'रोटी सब्ज़ी', romanizedTitle: 'roti sabzi',
    description: 'Des roti d’atta gonflés sur le tawa, servis avec une poêlée de légumes aux épices cuite sans excès de sauce pour le repas quotidien.',
    culturalNote: 'Roti-sabzi décrit une structure essentielle du déjeuner domestique du nord et de l’ouest de l’Inde plutôt qu’une recette figée.',
    category: 'Pains et légumes', mealType: 'lunch', region: 'Nord et Ouest de l’Inde', style: 'Cuisine familiale',
    baseIngredients: ingredients(['farine de blé atta', 380, 'g'], ['eau', 245, 'ml'], ['oignon', 170, 'g'], ['tomates', 260, 'g'], ['graines de cumin', 8, 'g'], ['coriandre moulue', 10, 'g'], ['curcuma moulu', 4, 'g'], ['huile neutre', 48, 'ml'], ['coriandre fraîche', 28, 'g'], ['sel fin', 10, 'g']),
    steps: [
      '{{variantAction}}',
      'Pétrir la farine de blé atta avec l’eau, la moitié du sel fin et 8 ml d’huile neutre pendant huit minutes; couvrir et reposer vingt minutes.',
      'Chauffer 30 ml d’huile neutre, faire crépiter les graines de cumin puis suer l’oignon.',
      'Ajouter les tomates, la coriandre moulue, le curcuma moulu, le reste du sel fin et la préparation {{variant}}; cuire à couvert jusqu’à tendreté puis découvrir pour assécher la sabzi.',
      'Diviser et abaisser la pâte; cuire chaque roti sur le tawa puis le faire gonfler directement sur la flamme ou sur la plaque très chaude, sans partie crue.',
      'Badigeonner les roti avec les 10 ml d’huile neutre restants, parsemer la sabzi de coriandre fraîche et servir ensemble.',
    ],
    variants: vegetableMixVariants, prepTime: 25, cookTime: 30, waitTime: 20, baseCalories: 490, baseProtein: 11,
    photoQueries: ['roti sabzi Indian lunch', 'chapati vegetable curry India', 'Indian home meal roti sabzi'],
  }),
  family({
    key: 'lunch-palak-curry', title: 'Curry de palak velouté', nativeTitle: 'पालक करी', romanizedTitle: 'palak curry',
    description: 'Une purée d’épinards vert vif relevée de cumin, tomate, gingembre et ail, enrichie d’une garniture cuite selon sa nature.',
    culturalNote: 'Les currys de palak du nord ne se limitent pas au paneer; œufs, légumineuses et viandes peuvent rejoindre la même base feuillue.',
    category: 'Currys d’épinards', mealType: 'lunch', region: 'Pendjab et nord de l’Inde', style: 'Cuisine du Nord',
    baseIngredients: ingredients(['épinards frais', 850, 'g'], ['eau', 500, 'ml'], ['oignon', 180, 'g'], ['tomates', 300, 'g'], ['pâte de gingembre et ail', 38, 'g'], ['graines de cumin', 8, 'g'], ['garam masala', 8, 'g'], ['huile neutre', 50, 'ml'], ['coriandre fraîche', 25, 'g'], ['sel fin', 10, 'g']),
    steps: [
      '{{variantAction}}',
      'Blanchir les épinards frais deux minutes dans 350 ml d’eau, les refroidir, les égoutter puis les mixer avec les 150 ml d’eau restants.',
      'Chauffer l’huile neutre restante après la préparation de la variante, faire crépiter les graines de cumin puis brunir l’oignon.',
      'Ajouter la pâte de gingembre et ail, les tomates et le sel fin; compoter jusqu’à séparation de l’huile puis incorporer la purée d’épinards.',
      '{{variantFinish}}',
      'Ajouter le garam masala, laisser reposer cinq minutes hors du feu, parsemer de coriandre fraîche et servir.',
    ],
    variants: curryProteinVariants, prepTime: 24, cookTime: 75, waitTime: 5, baseCalories: 245, baseProtein: 9,
    photoQueries: ['palak paneer India', 'Indian spinach curry', 'saag curry bowl India'],
  }),
  family({
    key: 'lunch-korma', title: 'Korma aux épices douces', nativeTitle: 'क़ोरमा', romanizedTitle: 'qorma',
    description: 'Une garniture mijotée dans une sauce douce d’oignon, yaourt, noix de cajou et épices entières, liée sans excès de piment.',
    culturalNote: 'Le qorma est lié aux cuisines de cour indo-musulmanes; la cuisson lente des oignons et du yaourt construit sa profondeur.',
    category: 'Currys de cour', mealType: 'lunch', region: 'Uttar Pradesh et Hyderabad', style: 'Cuisine indo-musulmane',
    baseIngredients: ingredients(['oignon', 300, 'g'], ['yaourt nature', 300, 'g'], ['noix de cajou', 90, 'g'], ['eau', 650, 'ml'], ['pâte de gingembre et ail', 40, 'g'], ['cardamome verte', 6, 'g'], ['cannelle', 5, 'g'], ['coriandre moulue', 11, 'g'], ['ghee', 60, 'g'], ['sel fin', 11, 'g']),
    steps: [
      '{{variantAction}}',
      'Faire tremper les noix de cajou vingt minutes dans 150 ml d’eau puis les mixer; faire fondre le ghee restant après la préparation de la variante et brunir lentement l’oignon.',
      'Ajouter la cardamome verte, la cannelle, la pâte de gingembre et ail et la coriandre moulue; cuire deux minutes.',
      'Baisser le feu, incorporer progressivement le yaourt nature puis la purée de noix de cajou, les 500 ml d’eau restants et le sel fin.',
      '{{variantFinish}}',
      'Faire réduire à découvert jusqu’à sauce nappante, retirer la cannelle visible et servir le korma fumant.',
    ],
    variants: curryProteinVariants, prepTime: 26, cookTime: 85, waitTime: 20, baseCalories: 355, baseProtein: 10, difficulty: 'Intermédiaire',
    photoQueries: ['Indian korma curry', 'vegetable navratan korma India', 'chicken qorma India'],
  }),
  family({
    key: 'lunch-chettinad', title: 'Curry Chettinad torréfié', nativeTitle: 'செட்டிநாடு குழம்பு', romanizedTitle: 'chettinad kuzhambu',
    description: 'Un curry tamoul corsé fondé sur un masala fraîchement torréfié de coriandre, cumin, fenouil, poivre et piments rouges.',
    culturalNote: 'La cuisine chettiar de Sivaganga est réputée pour ses mélanges d’épices moulus à la minute et ses sauces sans lourdeur excessive.',
    category: 'Currys épicés tamouls', mealType: 'lunch', region: 'Chettinad, Tamil Nadu', style: 'Cuisine chettiar',
    baseIngredients: ingredients(['oignon', 240, 'g'], ['tomates', 330, 'g'], ['noix de coco fraîche râpée', 100, 'g'], ['eau', 700, 'ml'], ['coriandre en grains', 16, 'g'], ['graines de cumin', 7, 'g'], ['graines de fenouil', 7, 'g'], ['poivre noir en grains', 7, 'g'], ['piments rouges secs', 15, 'g'], ['huile de sésame', 55, 'ml'], ['feuilles de curry', 14, 'pièces'], ['sel fin', 11, 'g']),
    steps: [
      '{{variantAction}}',
      'Torréfier la coriandre en grains, les graines de cumin, les graines de fenouil, le poivre noir en grains, les piments rouges secs et la noix de coco fraîche râpée, puis mixer avec 200 ml d’eau.',
      'Chauffer l’huile de sésame restante après la préparation de la variante, frire les feuilles de curry puis brunir l’oignon.',
      'Ajouter les tomates et le sel fin, compoter dix minutes puis incorporer le masala torréfié et les 500 ml d’eau restants.',
      '{{variantFinish}}',
      'Faire réduire jusqu’à ce que l’huile perle à la surface et servir le curry Chettinad bien chaud.',
    ],
    variants: curryProteinVariants, prepTime: 28, cookTime: 90, baseCalories: 300, baseProtein: 8, difficulty: 'Intermédiaire',
    photoQueries: ['Chettinad curry Tamil Nadu', 'chicken Chettinad India', 'Chettinad vegetable curry'],
  }),
  family({
    key: 'lunch-bengali-jhol', title: 'Jhol bengali léger', nativeTitle: 'বাংলা ঝোল', romanizedTitle: 'bangla jhol',
    description: 'Un curry bengali fluide à la tomate, gingembre, cumin, coriandre et nigelle, conçu pour napper généreusement le riz du déjeuner.',
    culturalNote: 'Le mot jhol désigne une sauce légère plutôt qu’un plat unique; légumes et protéines y changent selon le marché et la saison.',
    category: 'Currys bengalis légers', mealType: 'lunch', region: 'Bengale-Occidental', style: 'Cuisine bengalie',
    baseIngredients: ingredients(['riz gobindobhog', 300, 'g'], ['eau', 1700, 'ml'], ['tomates', 320, 'g'], ['gingembre frais', 28, 'g'], ['graines de cumin', 7, 'g'], ['graines de nigelle', 6, 'g'], ['coriandre moulue', 10, 'g'], ['curcuma moulu', 4, 'g'], ['huile de moutarde', 55, 'ml'], ['coriandre fraîche', 26, 'g'], ['sel fin', 11, 'g']),
    steps: [
      '{{variantAction}}',
      'Rincer le riz gobindobhog, le cuire à couvert avec 750 ml d’eau et la moitié du sel fin, puis le laisser reposer dix minutes hors du feu.',
      'Chauffer l’huile de moutarde restante après la préparation de la variante, faire crépiter les graines de cumin et les graines de nigelle.',
      'Ajouter le gingembre frais râpé, les tomates, la coriandre moulue, le curcuma moulu et le reste du sel fin; compoter huit minutes puis verser les 950 ml d’eau restants.',
      '{{variantFinish}}',
      'Maintenir une sauce fluide, parsemer de coriandre fraîche et servir le jhol avec le riz gobindobhog.',
    ],
    variants: curryProteinVariants, prepTime: 24, cookTime: 80, waitTime: 10, baseCalories: 360, baseProtein: 8,
    photoQueries: ['Bengali jhol curry rice', 'machher jhol Bengal', 'Bengali vegetable jhol'],
  }),
  family({
    key: 'lunch-assamese-khar', title: 'Khar assamais à la papaye', nativeTitle: 'খাৰ', romanizedTitle: 'khar',
    description: 'Une préparation assamaise douce-amère à la papaye verte, assaisonnée d’un filtrat alcalin de peau de banane et d’un tempérage sobre.',
    culturalNote: 'Le khar ouvre traditionnellement le repas assamais; son alcalinité doit rester mesurée afin de soutenir la papaye sans devenir agressive.',
    category: 'Préparations alcalines', mealType: 'lunch', region: 'Assam', style: 'Cuisine assamaise',
    baseIngredients: ingredients(['papaye verte', 650, 'g'], ['eau', 850, 'ml'], ['filtrat de khar alimentaire', 45, 'ml'], ['lentilles moong', 120, 'g'], ['graines de moutarde noire', 7, 'g'], ['piment vert', 14, 'g'], ['huile de moutarde', 35, 'ml'], ['coriandre fraîche', 24, 'g'], ['sel fin', 8, 'g']),
    steps: [
      '{{variantAction}}',
      'Rincer les lentilles moong et les cuire avec 350 ml d’eau jusqu’à ce qu’elles soient tendres mais encore distinctes.',
      'Peler, épépiner et couper la papaye verte en cubes; chauffer l’huile de moutarde et faire crépiter les graines de moutarde noire avec le piment vert fendu.',
      'Ajouter la papaye, la préparation {{variant}}, les lentilles cuites, 455 ml d’eau et le sel fin; couvrir et mijoter jusqu’à tendreté.',
      'Délayer le filtrat de khar alimentaire dans les 45 ml d’eau restants, l’ajouter puis cuire exactement deux minutes sans prolonger.',
      'Couper le feu, parsemer de coriandre fraîche et servir le khar bien chaud.',
    ],
    variants: vegetableMixVariants, prepTime: 22, cookTime: 32, baseCalories: 265, baseProtein: 10,
    photoQueries: ['Assamese khar papaya', 'omita khar Assam', 'traditional Assamese khar'],
  }),
  family({
    key: 'lunch-avial', title: 'Avial du Kerala', nativeTitle: 'അവിയൽ', romanizedTitle: 'avial',
    description: 'Un assortiment de légumes taillés en bâtonnets, cuits juste tendres puis liés par une pâte de noix de coco, cumin et yaourt.',
    culturalNote: 'L’avial fait partie du sadya du Kerala; les légumes conservent leur forme et l’huile de coco est ajoutée hors du feu.',
    category: 'Mélanges de légumes', mealType: 'lunch', region: 'Kerala', style: 'Cuisine malayalie',
    baseIngredients: ingredients(['gourde serpent', 220, 'g'], ['carotte', 180, 'g'], ['haricots longs', 180, 'g'], ['igname', 220, 'g'], ['banane plantain verte', 220, 'g'], ['noix de coco fraîche râpée', 150, 'g'], ['yaourt nature', 300, 'g'], ['graines de cumin', 8, 'g'], ['piment vert', 16, 'g'], ['eau', 500, 'ml'], ['huile de coco', 35, 'ml'], ['feuilles de curry', 14, 'pièces'], ['sel fin', 10, 'g']),
    steps: [
      '{{variantAction}}',
      'Peler et tailler la gourde serpent, les 180 g de carotte réservés à la base, les haricots longs, l’igname et la banane plantain verte en bâtonnets de taille égale.',
      'Cuire ces légumes avec la préparation {{variant}}, 420 ml d’eau et le sel fin à couvert, jusqu’à ce qu’ils soient juste tendres.',
      'Mixer la noix de coco fraîche râpée, les graines de cumin et le piment vert avec les 80 ml d’eau restants en pâte grossière.',
      'Incorporer la pâte de coco puis le yaourt nature à feu très doux, sans laisser bouillir, et chauffer trois minutes.',
      'Couper le feu, froisser les feuilles de curry, ajouter l’huile de coco et mélanger une seule fois avant de servir.',
    ],
    variants: vegetableMixVariants, prepTime: 30, cookTime: 25, baseCalories: 430, baseProtein: 10,
    photoQueries: ['Kerala avial', 'aviyal vegetable curry India', 'Onam sadya avial'],
  }),
  family({
    key: 'lunch-goan-curry', title: 'Curry goanais au coco et kokum', nativeTitle: 'गोंयची करी', romanizedTitle: 'goenchi curry',
    description: 'Une sauce côtière de noix de coco, coriandre, piment et kokum, cuite jusqu’à équilibre entre rondeur, chaleur et acidité.',
    culturalNote: 'Les currys goanais changent selon les communautés et la côte; le kokum apporte ici l’acidité sans recourir au vinaigre.',
    category: 'Currys côtiers', mealType: 'lunch', region: 'Goa', style: 'Cuisine konkani',
    baseIngredients: ingredients(['noix de coco fraîche râpée', 180, 'g'], ['eau', 850, 'ml'], ['kokum séché', 25, 'g'], ['coriandre en grains', 14, 'g'], ['graines de cumin', 7, 'g'], ['piments rouges secs', 14, 'g'], ['curcuma moulu', 4, 'g'], ['oignon', 190, 'g'], ['huile de coco', 52, 'ml'], ['coriandre fraîche', 25, 'g'], ['sel fin', 11, 'g']),
    steps: [
      '{{variantAction}}',
      'Tremper le kokum séché quinze minutes dans 150 ml d’eau; torréfier la coriandre en grains, les graines de cumin et les piments rouges secs.',
      'Mixer les épices torréfiées avec la noix de coco fraîche râpée, le curcuma moulu et 300 ml d’eau en pâte lisse.',
      'Chauffer l’huile de coco restante après la préparation de la variante, faire suer l’oignon puis cuire la pâte d’épices six minutes.',
      'Ajouter les 400 ml d’eau restants, le kokum avec son eau de trempage et le sel fin, puis porter à frémissement. {{variantFinish}}',
      'Vérifier la cuisson de la garniture, parsemer de coriandre fraîche et servir le curry goanais immédiatement.',
    ],
    variants: curryProteinVariants, prepTime: 26, cookTime: 80, waitTime: 15, baseCalories: 315, baseProtein: 7,
    storage: 'Refroidir rapidement et conserver au réfrigérateur au plus deux jours, ou un seul jour pour les variantes de poisson et crevettes; réchauffer une fois jusqu’à cœur.',
    photoQueries: ['Goan curry coconut kokum', 'Goan fish curry India', 'Goan vegetable curry'],
  }),
  family({
    key: 'lunch-bisi-bele-bath', title: 'Bisi bele bath du Karnataka', nativeTitle: 'ಬಿಸಿ ಬೇಳೆ ಬಾತ್', romanizedTitle: 'bisi bele bath',
    description: 'Une marmite souple de riz, toor dal, légumes, tamarin et masala torréfié, finie au ghee et aux feuilles de curry.',
    culturalNote: 'Son nom signifie littéralement “riz chaud aux lentilles”; le bisi bele bath du Karnataka doit rester plus souple qu’un pulao.',
    category: 'Riz aux lentilles épicé', mealType: 'lunch', region: 'Karnataka', style: 'Cuisine kannada',
    baseIngredients: ingredients(['riz sona masuri', 280, 'g'], ['toor dal', 150, 'g'], ['eau', 1900, 'ml'], ['pulpe de tamarin', 65, 'g'], ['bisi bele bath masala', 26, 'g'], ['jaggery de canne', 28, 'g'], ['ghee', 48, 'g'], ['graines de moutarde noire', 7, 'g'], ['feuilles de curry', 14, 'pièces'], ['coriandre fraîche', 26, 'g'], ['sel fin', 11, 'g']),
    steps: [
      '{{variantAction}}',
      'Rincer le riz sona masuri et le toor dal, puis les cuire sous pression avec 1050 ml d’eau jusqu’à parfaite tendreté.',
      'Délayer la pulpe de tamarin dans 300 ml d’eau, filtrer et faire bouillir avec le bisi bele bath masala, le jaggery de canne, le sel fin et la préparation {{variant}} pendant douze minutes.',
      'Ajouter le riz et le dal cuits avec 500 ml d’eau, mélanger et mijoter huit minutes jusqu’à texture très souple.',
      'Faire fondre le ghee, faire crépiter les graines de moutarde noire et frire les feuilles de curry, puis verser ce tempérage dans la marmite.',
      'Ajuster avec les 50 ml d’eau restants, parsemer de coriandre fraîche et servir brûlant.',
    ],
    variants: vegetableMixVariants, prepTime: 24, cookTime: 40, baseCalories: 445, baseProtein: 14,
    photoQueries: ['bisi bele bath Karnataka', 'bisibelebath India', 'Karnataka rice lentil dish'],
  }),
]

const mergeIngredients = (values: readonly Ingredient[]): Ingredient[] => {
  const merged: Ingredient[] = []
  for (const value of values) {
    const existing = merged.find((candidate) => candidate.item.toLocaleLowerCase('fr') === value.item.toLocaleLowerCase('fr')
      && candidate.unit === value.unit && candidate.note === value.note)
    if (existing && existing.quantity !== null && value.quantity !== null) existing.quantity += value.quantity
    else merged.push({ ...value })
  }
  return merged
}

const meatPattern = /(?:^|[^\p{L}])(?:poulet|agneau|chèvre|chevre|mouton|bœuf|boeuf|porc|viande|keema)(?=$|[^\p{L}])/iu
const seafoodPattern = /(?:^|[^\p{L}])(?:poisson|crevettes?|crabe|moules?|palourdes?|calamars?)(?=$|[^\p{L}])/iu
const eggPattern = /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?=$|[^\p{L}])/iu
const dairyPattern = /(?:^|[^\p{L}])(?:ghee|yaourt|paneer|beurre|crème|creme|fromage)(?=$|[^\p{L}])|(?:^|[^\p{L}])lait(?!\s+de\s+coco)(?=$|[^\p{L}])/iu
const honeyPattern = /(?:^|[^\p{L}])miel(?=$|[^\p{L}])/iu

const inferDiet = (text: string): DietLevel => {
  if (meatPattern.test(text)) return 'omnivore'
  if (seafoodPattern.test(text)) return 'pescetarian'
  if (eggPattern.test(text) || dairyPattern.test(text) || honeyPattern.test(text)) return 'vegetarian'
  return 'vegan'
}

const dietaryLabels = (level: DietLevel): string[] => {
  if (level === 'vegan') return ['Végétalien', 'Végétarien', 'Pescétarien']
  if (level === 'vegetarian') return ['Végétarien', 'Pescétarien']
  if (level === 'pescetarian') return ['Pescétarien']
  return ['Omnivore']
}

const inferBudget = (text: string, fallback: Budget): Budget => {
  if (/(?:^|[^\p{L}])(?:agneau|chèvre|chevre|crevettes?|poisson)(?=$|[^\p{L}])/iu.test(text)) return 'Généreux'
  if (/(?:^|[^\p{L}])(?:poulet|paneer|noix\s+de\s+cajou|safran)(?=$|[^\p{L}])/iu.test(text)) return 'Moyen'
  return fallback
}

const inferAllergens = (text: string): string[] => {
  const values: string[] = []
  if (/(?:^|[^\p{L}])(?:blé|ble|atta|maida|semoule|pains?|pav|avoine)(?=$|[^\p{L}])/iu.test(text)) values.push('Gluten')
  if (eggPattern.test(text)) values.push('Œuf')
  if (dairyPattern.test(text)) values.push('Lait')
  if (/(?:^|[^\p{L}])(?:noix\s+de\s+cajou|amandes?|pistaches?|noisettes?|noix(?!\s+de\s+coco))(?=$|[^\p{L}])/iu.test(text)) values.push('Fruits à coque')
  if (/(?:^|[^\p{L}])(?:cacahuètes?|arachides?)(?=$|[^\p{L}])/iu.test(text)) values.push('Arachides')
  if (/(?:^|[^\p{L}])poisson(?=$|[^\p{L}])/iu.test(text)) values.push('Poisson')
  if (/(?:^|[^\p{L}])(?:crevettes?|crabe)(?=$|[^\p{L}])/iu.test(text)) values.push('Crustacés')
  if (/(?:^|[^\p{L}])(?:moules?|palourdes?|calamars?)(?=$|[^\p{L}])/iu.test(text)) values.push('Mollusques')
  if (/(?:^|[^\p{L}])(?:soja|tofu)(?=$|[^\p{L}])/iu.test(text)) values.push('Soja')
  if (/(?:^|[^\p{L}])(?:moutarde)(?=$|[^\p{L}])/iu.test(text)) values.push('Moutarde')
  if (/(?:^|[^\p{L}])(?:sésame|sesame)(?=$|[^\p{L}])/iu.test(text)) values.push('Sésame')
  if (/(?:^|[^\p{L}])céleri(?=$|[^\p{L}])/iu.test(text)) values.push('Céleri')
  return values
}

const slugify = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/œ/g, 'oe')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

const renderStep = (template: string, selected: IndianVariant): string => template
  .replaceAll('{{variantAction}}', selected.action)
  .replaceAll('{{variantFinish}}', selected.finishAction ?? `Incorporer ${selected.mainIngredient} et poursuivre la cuisson jusqu’à tendreté complète.`)
  .replaceAll('{{variant}}', selected.title)
  .replaceAll('{{main}}', selected.mainIngredient)

const mealTag: Record<CoreMeal, string> = {
  breakfast: 'petit-déjeuner',
  lunch: 'déjeuner',
}

const allFamilies = [...breakfastFamilies, ...lunchFamilies]

const buildRecipe = (spec: IndianFamily, selected: IndianVariant, index: number): IndianRecipe => {
  const recipeNumber = String(index + 1).padStart(3, '0')
  const title = `${spec.title} — ${selected.title}`
  const recipeIngredients = mergeIngredients([...spec.baseIngredients, ...selected.ingredients])
  const ingredientText = recipeIngredients.map(({ item }) => item).join(' ')
  const diet = inferDiet(ingredientText)
  return {
    id: `in-${recipeNumber}-${spec.key}-${selected.key}`,
    slug: `in-${slugify(title)}`,
    country: 'IN',
    region: spec.region,
    style: spec.style,
    role: spec.role,
    familyKey: `in-${spec.key}`,
    title,
    nativeTitle: `${spec.nativeTitle} · ${selected.romanizedTitle}`,
    romanizedTitle: `${spec.romanizedTitle} — ${selected.romanizedTitle}`,
    description: `${spec.description} Cette version ${selected.title} adapte concrètement la garniture et son geste de préparation.`,
    culturalNote: spec.culturalNote,
    category: spec.category,
    mealTypes: [spec.mealType],
    prepTime: spec.prepTime,
    cookTime: spec.cookTime,
    totalTime: spec.prepTime + spec.cookTime + spec.waitTime + selected.waitTime,
    difficulty: spec.difficulty,
    budget: inferBudget(ingredientText, spec.budget),
    servings: 4,
    ingredients: recipeIngredients,
    steps: spec.steps.map((step) => renderStep(step, selected)),
    tags: unique(['Inde', 'cuisine indienne', mealTag[spec.mealType], spec.region, spec.category.toLowerCase(), ...spec.tags, ...selected.tags]),
    dietary: dietaryLabels(diet),
    allergens: inferAllergens(ingredientText),
    season: spec.season,
    mainIngredient: selected.mainIngredient,
    calories: Math.round(spec.baseCalories + selected.calories),
    protein: Math.round(spec.baseProtein + selected.protein),
    familyScore: Math.max(4.2, Math.round((4.85 - (index % 5) * 0.06) * 10) / 10),
    batchable: spec.batchable,
    bentoSafe: spec.bentoSafe,
    leftoverFriendly: spec.leftoverFriendly,
    tip: spec.tip,
    storage: spec.storage,
    emoji: spec.emoji,
    palette: [...spec.palette],
  }
}

export const indianBreakfastLunchRecipes: IndianRecipe[] = allFamilies.flatMap((spec, familyIndex) =>
  spec.variants.map((selected, variantIndex) => buildRecipe(spec, selected, familyIndex * 10 + variantIndex)),
)

export const indianBreakfastLunchPhotoQueries: Record<string, readonly string[]> = Object.fromEntries(
  allFamilies.map((spec) => [`in-${spec.key}`, [...spec.photoQueries]]),
)

if (breakfastFamilies.length !== 20 || lunchFamilies.length !== 20
  || allFamilies.some((spec) => spec.variants.length !== 10)
  || indianBreakfastLunchRecipes.length !== 400) {
  throw new Error(`Le catalogue indien matin/midi doit contenir 40 familles de 10 variantes, reçu : ${indianBreakfastLunchRecipes.length}.`)
}

if (indianBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes.includes('breakfast')).length !== 200
  || indianBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes.includes('lunch')).length !== 200) {
  throw new Error('Le catalogue indien matin/midi doit contenir exactement 200 petits-déjeuners et 200 déjeuners.')
}

for (const selector of [
  (recipe: IndianRecipe) => recipe.id,
  (recipe: IndianRecipe) => recipe.slug,
  (recipe: IndianRecipe) => recipe.title,
  (recipe: IndianRecipe) => recipe.nativeTitle,
  (recipe: IndianRecipe) => recipe.romanizedTitle,
]) {
  if (new Set(indianBreakfastLunchRecipes.map(selector)).size !== indianBreakfastLunchRecipes.length) {
    throw new Error('Chaque recette indienne matin/midi doit posséder des identifiants et titres uniques.')
  }
}

if (Object.keys(indianBreakfastLunchPhotoQueries).length !== 40
  || allFamilies.some((spec) => !(spec.photoQueries.length >= 3))) {
  throw new Error('Chaque famille indienne matin/midi doit fournir au moins trois requêtes photo explicites.')
}

if (indianBreakfastLunchRecipes.some((recipe) => recipe.ingredients.length < 6
  || recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0 || !ingredient.unit)
  || recipe.steps.length < 5
  || recipe.steps.some((step) => step.length <= 25 || step.includes('{{')))) {
  throw new Error('Les recettes indiennes matin/midi doivent fournir des ingrédients quantifiés et au moins cinq étapes exécutables.')
}

for (const [index, recipe] of indianBreakfastLunchRecipes.entries()) {
  if (!recipe.id.startsWith(`in-${String(index + 1).padStart(3, '0')}-`)) {
    throw new Error(`Numérotation indienne matin/midi discontinue à la position ${index + 1}.`)
  }
}

for (const spec of allFamilies) {
  const familyRecipes = indianBreakfastLunchRecipes.filter((recipe) => recipe.familyKey === `in-${spec.key}`)
  const hasInvalidTime = spec.waitTime < 0 || spec.variants.some((variant, variantIndex) =>
    variant.waitTime < 0
    || familyRecipes[variantIndex]?.totalTime !== spec.prepTime + spec.cookTime + spec.waitTime + variant.waitTime)
  const ingredientSignatures = familyRecipes.map((recipe) => recipe.ingredients
    .map(({ item, quantity, unit }) => `${item}:${quantity}:${unit}`)
    .sort()
    .join('|'))
  const stepSignatures = familyRecipes.map((recipe) => recipe.steps.join('|'))
  if (familyRecipes.length !== 10 || new Set(ingredientSignatures).size !== 10 || new Set(stepSignatures).size !== 10) {
    throw new Error(`Les dix variantes de la famille indienne ${spec.key} doivent modifier réellement ingrédients et étapes.`)
  }
  if (hasInvalidTime) {
    throw new Error(`Les durées de la famille indienne ${spec.key} doivent inclure chaque attente obligatoire sans modifier les temps actifs.`)
  }
}
