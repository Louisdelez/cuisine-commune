import type { Budget, Difficulty, Ingredient, MealType, Recipe, Season } from '../types'

type CoreMeal = Extract<MealType, 'breakfast' | 'lunch'>
type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
export type IsraeliRecipe = Omit<Recipe, 'country'> & { country: 'IL' }

type IngredientInput = readonly [item: string, quantity: number, unit: string, note?: string]
type VariantInput = readonly [
  key: string,
  title: string,
  nativeTitle: string,
  romanizedTitle: string,
  mainIngredient: string,
  quantity: number,
  unit: string,
  action: string,
  calories?: number,
  protein?: number,
  waitTime?: number,
]

interface IsraeliVariant {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  mainIngredient: string
  ingredients: Ingredient[]
  action: string
  calories: number
  protein: number
  waitTime: number
}

interface IsraeliFamily {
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
  variants: readonly IsraeliVariant[]
  baseIngredients: Ingredient[]
  steps: readonly string[]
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
  photoQueries: readonly [string, string, string]
}

type FamilyInput = Omit<IsraeliFamily,
  | 'role' | 'prepTime' | 'cookTime' | 'waitTime' | 'baseCalories' | 'baseProtein'
  | 'difficulty' | 'budget' | 'season' | 'batchable' | 'bentoSafe'
  | 'leftoverFriendly' | 'tip' | 'storage' | 'emoji' | 'palette' | 'tags'
> & Partial<Pick<IsraeliFamily,
  | 'role' | 'prepTime' | 'cookTime' | 'waitTime' | 'baseCalories' | 'baseProtein'
  | 'difficulty' | 'budget' | 'season' | 'batchable' | 'bentoSafe'
  | 'leftoverFriendly' | 'tip' | 'storage' | 'emoji' | 'palette' | 'tags'
>>

const ing = (item: string, quantity: number, unit: string, note?: string): Ingredient => ({
  item,
  quantity,
  unit,
  ...(note ? { note } : {}),
})

const ingredients = (...values: readonly IngredientInput[]): Ingredient[] => values.map((value) => ing(...value))
const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const variants = (values: readonly VariantInput[]): readonly IsraeliVariant[] => values.map(([
  key, title, nativeTitle, romanizedTitle, mainIngredient, quantity, unit, action,
  calories = 55, protein = 2, waitTime = 0,
]) => ({
  key,
  title,
  nativeTitle,
  romanizedTitle,
  mainIngredient,
  ingredients: ingredients([mainIngredient, quantity, unit]),
  action,
  calories,
  protein,
  waitTime,
}))

const family = (value: FamilyInput): IsraeliFamily => ({
  ...value,
  role: value.role ?? 'Repas complet',
  prepTime: value.prepTime ?? 20,
  cookTime: value.cookTime ?? 30,
  waitTime: value.waitTime ?? 0,
  baseCalories: value.baseCalories ?? 300,
  baseProtein: value.baseProtein ?? 8,
  difficulty: value.difficulty ?? 'Facile',
  budget: value.budget ?? 'Petit',
  season: value.season ?? 'Toute l’année',
  batchable: value.batchable ?? true,
  bentoSafe: value.bentoSafe ?? true,
  leftoverFriendly: value.leftoverFriendly ?? true,
  tip: value.tip ?? 'Préparer et peser tous les éléments avant de commencer, puis goûter avant de saler car plusieurs condiments sont déjà assaisonnés.',
  storage: value.storage ?? 'Refroidir rapidement, conserver dans une boîte hermétique au réfrigérateur pendant deux jours au maximum et réchauffer une seule fois à cœur.',
  emoji: value.emoji ?? (value.mealType === 'breakfast' ? '🍳' : value.role === 'Soupe' ? '🍲' : '🍽️'),
  palette: value.palette ?? ['#1E5B78', '#E8C76B'],
  tags: value.tags ?? [],
})

const vegetableVariants = variants([
  ['tomate', 'aux tomates rôties', 'עם עגבניות צלויות', 'im agvaniyot tzluyot', 'tomates grappes', 360, 'g', 'Rôtir les tomates jusqu’à concentration de leur jus, puis les incorporer à la préparation sans les réduire complètement en purée.', 35, 2],
  ['poivron', 'aux poivrons rouges', 'עם פלפלים אדומים', 'im pilpelim adumim', 'poivrons rouges', 320, 'g', 'Griller, peler et tailler les poivrons rouges avant de les mêler à la préparation pendant les dernières minutes de cuisson.', 30, 1],
  ['epinard', 'aux épinards', 'עם תרד', 'im tered', 'épinards frais', 280, 'g', 'Faire tomber les épinards à feu vif, les égoutter soigneusement puis les incorporer afin de ne pas détremper le plat.', 30, 4],
  ['aubergine', 'à l’aubergine fumée', 'עם חציל קלוי', 'im chatzil kalui', 'aubergines', 420, 'g', 'Brûler la peau des aubergines, récupérer la chair fumée et l’ajouter après l’avoir laissée égoutter dix minutes.', 45, 2, 10],
  ['courgette', 'aux courgettes', 'עם קישואים', 'im kishuim', 'courgettes', 360, 'g', 'Saisir les courgettes en dés jusqu’à coloration tout en gardant leur tenue, puis les répartir dans le plat.', 35, 2],
  ['champignon', 'aux champignons', 'עם פטריות', 'im pitriyot', 'champignons bruns', 340, 'g', 'Poêler les champignons jusqu’à évaporation de leur eau et les assaisonner avant de les incorporer à la base.', 55, 6],
  ['pois-chiche', 'aux pois chiches', 'עם גרגרי חומוס', 'im gargirei hummus', 'pois chiches cuits', 360, 'g', 'Rincer puis réchauffer les pois chiches avec une louche de sauce, afin qu’ils absorbent les aromates sans éclater.', 125, 7],
  ['feta', 'au fromage salé', 'עם גבינה מלוחה', 'im gvina meluha', 'fromage de brebis salé', 180, 'g', 'Émietter le fromage de brebis et l’ajouter hors du feu pour qu’il s’assouplisse tout en gardant quelques morceaux.', 145, 9],
  ['zaatar', 'au zaatar', 'עם זעתר', 'im zaatar', 'zaatar au sésame', 35, 'g', 'Mélanger le zaatar au sésame avec un peu d’huile de la recette puis le répartir à la fin pour préserver son parfum herbacé.', 25, 1],
  ['herbes', 'aux herbes fraîches', 'עם עשבי תיבול', 'im isvei tibul', 'persil, coriandre et menthe', 75, 'g', 'Ciseler les herbes sans les écraser et en incorporer la moitié hors du feu, en gardant le reste pour le service.', 12, 2],
])

const breakfastProteinVariants = variants([
  ['oeuf', 'aux œufs mollets', 'עם ביצים רכות', 'im beitzim rakot', 'œufs', 6, 'pièces', 'Cuire les œufs six minutes, les refroidir, les écaler puis les déposer en quartiers juste avant le service.', 120, 10],
  ['labneh', 'au labneh', 'עם לבנה', 'im labaneh', 'labneh', 240, 'g', 'Détendre le labneh avec une cuillerée d’eau froide et le déposer en quenelles sans le chauffer.', 135, 8],
  ['tahini', 'au tahini crémeux', 'עם טחינה קרמית', 'im tehina kremit', 'tahini', 120, 'g', 'Fouetter le tahini avec un peu d’eau jusqu’à obtenir une sauce lisse et fluide, puis rectifier son assaisonnement.', 180, 6],
  ['feta', 'au fromage de brebis', 'עם גבינת צאן', 'im gvinat tzon', 'fromage de brebis', 180, 'g', 'Émietter le fromage de brebis au dernier moment et le répartir sans saler davantage la préparation.', 145, 9],
  ['pois-chiche', 'aux pois chiches chauds', 'עם חומוס חם', 'im hummus ham', 'pois chiches cuits', 360, 'g', 'Réchauffer les pois chiches avec une partie des épices puis les écraser très légèrement avant de servir.', 125, 7],
  ['avocat', 'à l’avocat écrasé', 'עם אבוקדו מעוך', 'im avokado mauch', 'avocats', 3, 'pièces', 'Écraser grossièrement les avocats, les assaisonner puis les ajouter au dernier moment afin de limiter leur oxydation.', 160, 2],
  ['thon', 'au thon émietté', 'עם טונה מפוררת', 'im tuna meforeret', 'thon au naturel égoutté', 280, 'g', 'Égoutter soigneusement le thon, le séparer en gros pétales puis le répartir juste avant le dressage.', 110, 22],
  ['saumon', 'au saumon fumé', 'עם סלמון מעושן', 'im salmon meushan', 'saumon fumé', 220, 'g', 'Tailler le saumon fumé en rubans et les poser seulement au service pour préserver leur texture.', 130, 22],
  ['tofu', 'au tofu épicé', 'עם טופו מתובל', 'im tofu metubal', 'tofu ferme', 320, 'g', 'Presser le tofu, le couper en dés puis le saisir avec les épices jusqu’à ce que toutes les faces soient dorées.', 120, 13],
  ['lentille', 'aux lentilles brunes', 'עם עדשים חומות', 'im adashim humot', 'lentilles brunes cuites', 360, 'g', 'Égoutter les lentilles encore fermes, les assaisonner à chaud puis les mêler délicatement à la préparation.', 115, 8],
])

const breadVariants = variants([
  ['sesame', 'au sésame', 'עם שומשום', 'im shumshum', 'graines de sésame', 65, 'g', 'Torréfier brièvement les graines de sésame puis les appliquer sur la pâte humidifiée juste avant la cuisson.', 110, 4],
  ['nigelle', 'à la nigelle', 'עם קצח', 'im ketzach', 'graines de nigelle', 45, 'g', 'Écraser très légèrement la nigelle au mortier et la répartir sur la pâte avant de l’enfourner.', 55, 2],
  ['zaatar', 'au zaatar', 'עם זעתר', 'im zaatar', 'zaatar au sésame', 40, 'g', 'Mélanger le zaatar au sésame avec une cuillerée d’huile puis en badigeonner régulièrement la pâte avant cuisson.', 30, 1],
  ['olive', 'aux olives vertes', 'עם זיתים ירוקים', 'im zeitim yerukim', 'olives vertes dénoyautées', 180, 'g', 'Égoutter, hacher grossièrement et répartir les olives dans chaque portion de pâte avant le façonnage final.', 70, 1],
  ['oignon', 'aux oignons confits', 'עם בצל מקורמל', 'im batzal mekurmal', 'oignons jaunes', 360, 'g', 'Confire lentement les oignons jusqu’à couleur ambrée, les refroidir puis les incorporer sans déchirer la pâte.', 75, 3],
  ['epinard', 'aux épinards', 'עם תרד', 'im tered', 'épinards frais', 280, 'g', 'Faire tomber les épinards, les presser et les hacher avant de les répartir dans la pâte.', 30, 4],
  ['fromage', 'au fromage salé', 'עם גבינה מלוחה', 'im gvina meluha', 'fromage de brebis salé', 220, 'g', 'Émietter le fromage, l’éponger puis le répartir dans la pâte pour limiter les fuites à la cuisson.', 175, 11],
  ['pomme-terre', 'à la pomme de terre', 'עם תפוחי אדמה', 'im tapuhei adama', 'pommes de terre', 420, 'g', 'Cuire les pommes de terre, les écraser encore chaudes et laisser refroidir la purée avant le façonnage.', 110, 3],
  ['champignon', 'aux champignons', 'עם פטריות', 'im pitriyot', 'champignons bruns', 340, 'g', 'Sauter les champignons jusqu’à évaporation complète de leur eau puis les refroidir avant de garnir la pâte.', 55, 6],
  ['herbes', 'aux herbes fraîches', 'עם עשבי תיבול', 'im isvei tibul', 'persil, coriandre et ciboule', 75, 'g', 'Ciseler finement les herbes et les incorporer juste avant le façonnage pour conserver leur parfum.', 12, 2],
])

const fruitVariants = variants([
  ['datte', 'aux dattes', 'עם תמרים', 'im tamarim', 'dattes medjool dénoyautées', 220, 'g', 'Hacher les dattes et les attendrir cinq minutes avec une cuillerée d’eau avant de les incorporer.', 125, 2],
  ['figue', 'aux figues', 'עם תאנים', 'im teenim', 'figues fraîches', 320, 'g', 'Couper les figues en quartiers et les ajouter après cuisson pour conserver leur chair délicate.', 65, 2],
  ['grenade', 'à la grenade', 'עם רימון', 'im rimon', 'graines de grenade', 220, 'g', 'Prélever les graines de grenade sans membrane blanche et les parsemer seulement au moment de servir.', 45, 1],
  ['orange', 'à l’orange', 'עם תפוז', 'im tapuz', 'oranges non traitées', 3, 'pièces', 'Prélever le zeste, lever les suprêmes d’orange et les incorporer hors du feu avec leur jus.', 50, 1],
  ['pomme', 'aux pommes poêlées', 'עם תפוחים מוקפצים', 'im tapuhim mukpatzim', 'pommes acidulées', 360, 'g', 'Poêler les pommes jusqu’à tendreté en gardant des morceaux bien distincts et les laisser tiédir avant le service.', 70, 1],
  ['poire', 'aux poires', 'עם אגסים', 'im agasim', 'poires', 360, 'g', 'Tailler les poires en dés, les cuire brièvement puis les égoutter avant de les incorporer.', 65, 1],
  ['abricot', 'aux abricots', 'עם משמשים', 'im mishmishim', 'abricots', 340, 'g', 'Dénoyauter et rôtir les abricots jusqu’à légère caramélisation puis les ajouter à la préparation.', 55, 1],
  ['fraise', 'aux fraises', 'עם תותים', 'im tutim', 'fraises', 340, 'g', 'Équeuter et couper les fraises, puis les ajouter crues et bien froides juste avant le service.', 45, 1],
  ['raisin', 'aux raisins frais', 'עם ענבים טריים', 'im anavim triim', 'raisins frais', 300, 'g', 'Couper les raisins en deux, retirer les pépins si nécessaire puis les ajouter juste avant le dressage.', 55, 1],
  ['banane', 'à la banane poêlée', 'עם בננה מוקפצת', 'im banana mukpetzet', 'bananes mûres', 360, 'g', 'Poêler les bananes jusqu’à légère coloration puis les déposer encore tièdes sans les réduire en purée.', 95, 1],
])

const lunchProteinVariants = variants([
  ['poulet', 'au poulet épicé', 'עם עוף מתובל', 'im of metubal', 'hauts de cuisse de poulet désossés', 520, 'g', 'Cuire le poulet jusqu’à 74 °C à cœur, le laisser reposer cinq minutes puis le trancher contre les fibres.', 210, 34, 5],
  ['dinde', 'à la dinde grillée', 'עם הודו צלוי', 'im hodu tzalui', 'escalopes de dinde', 520, 'g', 'Griller la dinde jusqu’à cuisson complète, la laisser reposer puis la tailler en lamelles régulières.', 185, 38, 5],
  ['boeuf', 'au bœuf saisi', 'עם בקר צרוב', 'im bakar tzaruv', 'bœuf maigre', 480, 'g', 'Saisir le bœuf par petites quantités, assaisonner puis vérifier sa cuisson avant de le réunir à la base.', 230, 34],
  ['agneau', 'à l’agneau mijoté', 'עם כבש מבושל', 'im keves mevushal', 'agneau désossé', 480, 'g', 'Dorer l’agneau, poursuivre à feu doux jusqu’à tendreté puis le laisser reposer avant de le réunir au plat.', 260, 31],
  ['poisson', 'au poisson blanc', 'עם דג לבן', 'im dag lavan', 'filets de poisson blanc', 520, 'g', 'Cuire les filets jusqu’à chair opaque et température sûre, puis les séparer en gros morceaux sans les écraser.', 155, 32],
  ['oeuf', 'aux œufs durs', 'עם ביצים קשות', 'im beitzim kashot', 'œufs', 8, 'pièces', 'Cuire les œufs neuf minutes, les refroidir immédiatement puis les écaler et les couper en quartiers.', 155, 13],
  ['pois-chiche', 'aux pois chiches', 'עם גרגרי חומוס', 'im gargirei hummus', 'pois chiches cuits', 460, 'g', 'Rincer les pois chiches et les mijoter dix minutes dans les aromates pour qu’ils restent entiers et savoureux.', 155, 9],
  ['lentille', 'aux lentilles', 'עם עדשים', 'im adashim', 'lentilles vertes cuites', 460, 'g', 'Égoutter les lentilles encore fermes et les assaisonner à chaud avant de les mélanger délicatement au plat.', 145, 10],
  ['tofu', 'au tofu doré', 'עם טופו זהוב', 'im tofu zahuv', 'tofu ferme', 480, 'g', 'Presser le tofu, l’assaisonner puis le dorer sur toutes ses faces avant de l’ajouter au plat.', 170, 19],
  ['champignon', 'aux champignons rôtis', 'עם פטריות צלויות', 'im pitriyot tzluyot', 'champignons portobello', 520, 'g', 'Rôtir les champignons jusqu’à bords colorés et cœur tendre, puis les trancher seulement après cuisson.', 80, 8],
])

const grainVariants = variants([
  ['freekeh', 'au freekeh', 'עם פריקה', 'im frikeh', 'freekeh', 320, 'g', 'Rincer le freekeh puis le cuire à frémissement jusqu’à grain tendre et encore distinct avant de l’égoutter.', 180, 7],
  ['boulgour', 'au boulgour', 'עם בורגול', 'im burgul', 'boulgour moyen', 320, 'g', 'Couvrir le boulgour d’eau chaude, le laisser gonfler puis l’aérer à la fourchette avant assemblage.', 170, 6, 15],
  ['riz', 'au riz basmati', 'עם אורז בסמטי', 'im orez basmati', 'riz basmati', 340, 'g', 'Rincer le riz jusqu’à eau claire, le cuire couvert puis le laisser reposer dix minutes avant de l’aérer.', 185, 4, 10],
  ['couscous', 'à la semoule de couscous', 'עם קוסקוס', 'im kuskus', 'semoule de couscous moyenne', 340, 'g', 'Humidifier la semoule, la cuire à la vapeur et l’égrainer soigneusement avec une fourchette.', 180, 6],
  ['orge', 'à l’orge perlé', 'עם גריסי פנינה', 'im grisei pnina', 'orge perlé', 340, 'g', 'Rincer l’orge et le cuire jusqu’à tendreté avant de l’égoutter très soigneusement.', 175, 5],
  ['ptitim', 'aux ptitim', 'עם פתיתים', 'im ptitim', 'ptitim', 340, 'g', 'Torréfier brièvement les ptitim, les cuire dans un volume mesuré d’eau puis les aérer sans les rincer.', 190, 6],
  ['lentille', 'aux lentilles brunes', 'עם עדשים חומות', 'im adashim humot', 'lentilles brunes sèches', 320, 'g', 'Cuire les lentilles sans les défaire, les égoutter puis les assaisonner pendant qu’elles sont encore chaudes.', 180, 12],
  ['pois-chiche', 'aux pois chiches', 'עם גרגרי חומוס', 'im gargirei hummus', 'pois chiches cuits', 440, 'g', 'Rincer et réchauffer les pois chiches dans une partie du bouillon aromatique avant de les incorporer.', 150, 9],
  ['quinoa', 'au quinoa', 'עם קינואה', 'im kinoa', 'quinoa', 320, 'g', 'Rincer longuement le quinoa, le cuire couvert puis le laisser reposer avant de séparer les grains.', 175, 7, 10],
  ['haricot', 'aux haricots blancs', 'עם שעועית לבנה', 'im shueit levana', 'haricots blancs cuits', 440, 'g', 'Égoutter et rincer les haricots, puis les réchauffer doucement dans les épices sans les écraser.', 145, 9],
])

const soupVariants = variants([
  ['pois-chiche', 'aux pois chiches', 'עם גרגרי חומוס', 'im gargirei hummus', 'pois chiches cuits', 440, 'g', 'Ajouter les pois chiches rincés pendant les vingt dernières minutes afin qu’ils s’imprègnent du bouillon.', 150, 9],
  ['lentille', 'aux lentilles rouges', 'עם עדשים אדומות', 'im adashim adumot', 'lentilles corail', 300, 'g', 'Rincer les lentilles et les cuire dans le bouillon jusqu’à ce qu’elles lient légèrement la soupe.', 175, 12],
  ['boeuf', 'au bœuf longuement mijoté', 'עם בקר בבישול ארוך', 'im bakar bevishul aroch', 'paleron de bœuf', 520, 'g', 'Dorer le bœuf puis le mijoter jusqu’à tendreté complète, en retirant soigneusement l’excès de gras.', 245, 36],
  ['poulet', 'au poulet effiloché', 'עם עוף מפורק', 'im of mefurak', 'hauts de cuisse de poulet', 560, 'g', 'Pocher le poulet jusqu’à cuisson complète, l’effilocher puis le remettre dans le bouillon pour le réchauffer.', 220, 35],
  ['courge', 'à la courge', 'עם דלעת', 'im dlaat', 'courge', 520, 'g', 'Couper la courge en cubes réguliers et la mijoter jusqu’à tendreté sans la réduire entièrement en purée.', 80, 3],
  ['epinard', 'aux épinards', 'עם תרד', 'im tered', 'épinards frais', 320, 'g', 'Faire tomber les épinards séparément, les presser puis les ajouter pendant les cinq dernières minutes.', 35, 5],
  ['tomate', 'à la tomate', 'עם עגבניות', 'im agvaniyot', 'tomates concassées', 520, 'g', 'Faire réduire les tomates avec les épices avant de verser le bouillon afin de développer leur saveur.', 45, 2],
  ['citron', 'au citron confit', 'עם לימון כבוש', 'im limon kavush', 'citron confit rincé', 85, 'g', 'Rincer et hacher le citron confit, puis l’ajouter par petites quantités en goûtant le bouillon.', 20, 1],
  ['champignon', 'aux champignons', 'עם פטריות', 'im pitriyot', 'champignons bruns', 420, 'g', 'Dorer les champignons à part jusqu’à évaporation, puis les plonger dans la soupe en fin de cuisson.', 65, 7],
  ['herbes', 'aux herbes fraîches', 'עם עשבי תיבול', 'im isvei tibul', 'coriandre, persil et aneth', 90, 'g', 'Ciseler les herbes et les incorporer après avoir coupé le feu pour conserver couleur et fraîcheur.', 15, 2],
])

const yemeniteServingVariants = variants([
  ['tomate', 'à la tomate râpée', 'עם עגבנייה מרוסקת', 'im agvaniya meruseket', 'tomates mûres', 420, 'g', 'Râper les tomates, les égoutter brièvement puis les assaisonner juste avant de les servir avec le pain.', 40, 2],
  ['oeuf', 'aux œufs durs', 'עם ביצים קשות', 'im beitzim kashot', 'œufs', 8, 'pièces', 'Cuire les œufs neuf minutes, les refroidir, les écaler puis les couper en quartiers pour le service.', 155, 13],
  ['zhug-vert', 'au zhug vert', 'עם סחוג ירוק', 'im skhug yarok', 'zhug vert', 80, 'g', 'Délayer légèrement le zhug vert et le servir à part afin que chacun puisse doser sa force.', 35, 1],
  ['zhug-rouge', 'au zhug rouge', 'עם סחוג אדום', 'im skhug adom', 'zhug rouge', 80, 'g', 'Mélanger le zhug rouge puis en déposer une petite quantité sur chaque portion seulement au service.', 35, 1],
  ['tahini', 'au tahini', 'עם טחינה', 'im tehina', 'tahini', 140, 'g', 'Fouetter le tahini avec de l’eau jusqu’à consistance fluide puis le servir sans le chauffer.', 205, 7],
  ['poivron', 'aux poivrons rôtis', 'עם פלפלים קלויים', 'im pilpelim kluyim', 'poivrons rouges', 360, 'g', 'Griller, peler et tailler les poivrons en lanières, puis les assaisonner avant le service.', 35, 1],
  ['concombre', 'aux concombres marinés', 'עם מלפפונים חמוצים', 'im melafefonim hamutzim', 'concombres marinés', 260, 'g', 'Égoutter et trancher finement les concombres marinés pour apporter une garniture acide et croquante.', 25, 1],
  ['aubergine', 'à l’aubergine rôtie', 'עם חציל קלוי', 'im chatzil kalui', 'aubergines', 460, 'g', 'Rôtir les aubergines jusqu’à tendreté, les égoutter dix minutes puis les assaisonner pour le service.', 50, 2, 10],
  ['avocat', 'à l’avocat', 'עם אבוקדו', 'im avokado', 'avocats', 3, 'pièces', 'Écraser grossièrement les avocats, assaisonner et servir immédiatement pour éviter leur oxydation.', 160, 2],
  ['herbes', 'aux herbes fraîches', 'עם עשבי תיבול', 'im isvei tibul', 'coriandre et persil frais', 75, 'g', 'Ciseler les herbes et les parsemer généreusement au dernier moment, sans les cuire.', 12, 2],
])

const fulVariants = variants([
  ['oeuf', 'aux œufs durs', 'עם ביצים קשות', 'im beitzim kashot', 'œufs', 8, 'pièces', 'Cuire les œufs neuf minutes, les refroidir puis les servir en quartiers sur les fèves chaudes.', 155, 13],
  ['tahini', 'au tahini', 'עם טחינה', 'im tehina', 'tahini', 140, 'g', 'Fouetter le tahini avec un peu d’eau et en napper les fèves seulement après la cuisson.', 205, 7],
  ['tomate', 'aux tomates fraîches', 'עם עגבניות טריות', 'im agvaniyot triyot', 'tomates mûres', 360, 'g', 'Couper les tomates en petits dés et les déposer crues sur le ful juste avant de servir.', 35, 2],
  ['oignon', 'à l’oignon rouge', 'עם בצל סגול', 'im batzal sagol', 'oignon rouge', 180, 'g', 'Émincer l’oignon très finement, le rincer à l’eau froide puis l’égoutter avant de le parsemer.', 25, 1],
  ['piment', 'au piment vert', 'עם פלפל ירוק חריף', 'im pilpel yarok harif', 'piment vert frais', 35, 'g', 'Épépiner et ciseler le piment, puis l’ajouter progressivement en goûtant pour maîtriser la force.', 5, 0],
  ['pois-chiche', 'aux pois chiches', 'עם גרגרי חומוס', 'im gargirei hummus', 'pois chiches cuits', 360, 'g', 'Réchauffer les pois chiches avec les fèves pendant les dix dernières minutes sans les écraser.', 125, 7],
  ['citron-confit', 'au citron confit', 'עם לימון כבוש', 'im limon kavush', 'citron confit rincé', 80, 'g', 'Rincer, hacher très finement puis ajouter le citron confit par petites quantités en goûtant.', 20, 1],
  ['cornichon', 'aux légumes marinés', 'עם חמוצים', 'im hamutzim', 'légumes marinés égouttés', 260, 'g', 'Égoutter et détailler les légumes marinés, puis les servir à côté pour conserver leur croquant.', 30, 1],
  ['huile-paprika', 'à l’huile au paprika', 'עם שמן פפריקה', 'im shemen paprika', 'huile au paprika', 55, 'ml', 'Chauffer doucement l’huile au paprika sans la brûler puis la verser en filet sur les fèves.', 120, 0],
  ['coriandre', 'à la coriandre fraîche', 'עם כוסברה טרייה', 'im kusbara triya', 'coriandre fraîche', 60, 'g', 'Ciseler la coriandre et l’incorporer après avoir coupé le feu pour garder sa couleur.', 10, 1],
])

const hummusVariants = variants([
  ['pois-chiche', 'aux pois chiches entiers', 'עם גרגרי חומוס', 'im gargirei hummus', 'pois chiches cuits supplémentaires', 320, 'g', 'Réchauffer les pois chiches entiers dans un peu de leur eau puis les déposer au centre du houmous.', 110, 6],
  ['champignon', 'aux champignons', 'עם פטריות', 'im pitriyot', 'champignons bruns', 420, 'g', 'Saisir les champignons jusqu’à évaporation de leur eau et les déposer chauds sur le houmous.', 65, 7],
  ['boeuf', 'au bœuf épicé', 'עם בקר מתובל', 'im bakar metubal', 'bœuf haché', 420, 'g', 'Cuire entièrement le bœuf avec les épices, retirer l’excès de gras puis le servir chaud au centre.', 250, 32],
  ['agneau', 'à l’agneau', 'עם כבש', 'im keves', 'agneau haché', 420, 'g', 'Dorer et cuire entièrement l’agneau, l’égoutter puis le répartir sur le houmous encore tiède.', 275, 29],
  ['oeuf', 'aux œufs durs', 'עם ביצים קשות', 'im beitzim kashot', 'œufs', 8, 'pièces', 'Cuire les œufs neuf minutes, les refroidir, les écaler puis les servir en quartiers.', 155, 13],
  ['ful', 'aux fèves', 'עם פול', 'im ful', 'fèves cuites', 380, 'g', 'Réchauffer les fèves avec du cumin et les écraser légèrement avant de les déposer sur le houmous.', 125, 8],
  ['lentille', 'aux lentilles', 'עם עדשים', 'im adashim', 'lentilles brunes cuites', 360, 'g', 'Assaisonner les lentilles encore chaudes puis les répartir au centre sans les écraser.', 115, 8],
  ['pignon', 'aux pignons', 'עם צנוברים', 'im tznobarim', 'pignons', 80, 'g', 'Torréfier les pignons à sec jusqu’à légère coloration et les parsemer juste avant de servir.', 135, 3],
  ['poulet', 'au poulet grillé', 'עם עוף צלוי', 'im of tzalui', 'poulet désossé', 480, 'g', 'Griller le poulet jusqu’à 74 °C à cœur, le laisser reposer cinq minutes puis le trancher.', 210, 34, 5],
  ['aubergine', 'à l’aubergine rôtie', 'עם חציל קלוי', 'im chatzil kalui', 'aubergines', 460, 'g', 'Rôtir les aubergines jusqu’à tendreté, les égoutter dix minutes puis les disposer sur le houmous.', 50, 2, 10],
])

const savoryGarnishVariants = variants([
  ['tomate', 'aux tomates rôties', 'עם עגבניות צלויות', 'im agvaniyot tzluyot', 'tomates grappes', 360, 'g', 'Rôtir les tomates jusqu’à légère concentration, puis les ajouter sans masquer les épices du plat.', 35, 2],
  ['poivron', 'aux poivrons rôtis', 'עם פלפלים קלויים', 'im pilpelim kluyim', 'poivrons rouges', 360, 'g', 'Griller, peler et trancher les poivrons, puis les servir avec la préparation chaude.', 35, 1],
  ['aubergine', 'à l’aubergine grillée', 'עם חציל צלוי', 'im chatzil tzalui', 'aubergines', 460, 'g', 'Griller les aubergines jusqu’à tendreté, les égoutter dix minutes puis les assaisonner.', 50, 2, 10],
  ['champignon', 'aux champignons', 'עם פטריות', 'im pitriyot', 'champignons bruns', 420, 'g', 'Poêler les champignons jusqu’à évaporation de leur eau puis les ajouter au moment du service.', 65, 7],
  ['pois-chiche', 'aux pois chiches', 'עם גרגרי חומוס', 'im gargirei hummus', 'pois chiches cuits', 380, 'g', 'Réchauffer les pois chiches avec une partie des épices puis les répartir sans les écraser.', 130, 8],
  ['cornichon', 'aux légumes marinés', 'עם חמוצים', 'im hamutzim', 'légumes marinés égouttés', 260, 'g', 'Égoutter et tailler les légumes marinés, puis les ajouter seulement au service pour leur croquant.', 30, 1],
  ['pomme-terre', 'aux pommes de terre rôties', 'עם תפוחי אדמה צלויים', 'im tapuhei adama tzluyim', 'pommes de terre', 520, 'g', 'Rôtir les pommes de terre jusqu’à cœur tendre et surface dorée, puis les assaisonner à chaud.', 135, 4],
  ['citron-confit', 'au citron confit', 'עם לימון כבוש', 'im limon kavush', 'citron confit rincé', 80, 'g', 'Rincer, hacher finement puis ajouter le citron confit avec parcimonie en goûtant.', 20, 1],
  ['piment', 'au piment vert', 'עם פלפל ירוק חריף', 'im pilpel yarok harif', 'piment vert frais', 35, 'g', 'Épépiner et ciseler le piment, puis le proposer à part pour maîtriser la force.', 5, 0],
  ['herbes', 'aux herbes fraîches', 'עם עשבי תיבול', 'im isvei tibul', 'coriandre et persil frais', 75, 'g', 'Ciseler les herbes et les parsemer après cuisson pour préserver fraîcheur et couleur.', 12, 2],
])

const fishVegetableVariants = variants([
  ['poivron', 'aux poivrons rouges', 'עם פלפלים אדומים', 'im pilpelim adumim', 'poivrons rouges', 380, 'g', 'Griller, peler et ajouter les poivrons à la sauce avant d’y déposer le poisson.', 35, 1],
  ['pomme-terre', 'aux pommes de terre', 'עם תפוחי אדמה', 'im tapuhei adama', 'pommes de terre', 520, 'g', 'Précuire les pommes de terre en rondelles puis terminer leur cuisson dans la sauce.', 135, 4],
  ['pois-chiche', 'aux pois chiches', 'עם גרגרי חומוס', 'im gargirei hummus', 'pois chiches cuits', 380, 'g', 'Rincer les pois chiches et les laisser mijoter dix minutes dans la sauce avant le poisson.', 130, 8],
  ['citron-confit', 'au citron confit', 'עם לימון כבוש', 'im limon kavush', 'citron confit rincé', 80, 'g', 'Rincer et hacher le citron confit puis l’ajouter par petites quantités en goûtant la sauce.', 20, 1],
  ['olive', 'aux olives vertes', 'עם זיתים ירוקים', 'im zeitim yerukim', 'olives vertes dénoyautées', 180, 'g', 'Rincer les olives si elles sont très salées puis les ajouter pendant les dix dernières minutes.', 70, 1],
  ['carotte', 'aux carottes', 'עם גזר', 'im gezer', 'carottes', 420, 'g', 'Tailler les carottes en fines rondelles et les cuire dans la sauce jusqu’à tendreté.', 45, 2],
  ['fenouil', 'au fenouil', 'עם שומר', 'im shumar', 'bulbes de fenouil', 420, 'g', 'Émincer le fenouil et le faire fondre dans la sauce avant d’ajouter délicatement le poisson.', 40, 2],
  ['tomate-cerise', 'aux tomates cerises', 'עם עגבניות שרי', 'im agvaniyot sheri', 'tomates cerises', 420, 'g', 'Rôtir les tomates cerises jusqu’à ce qu’elles éclatent puis les incorporer à la sauce.', 40, 2],
  ['piment', 'au piment vert', 'עם פלפל ירוק חריף', 'im pilpel yarok harif', 'piment vert frais', 35, 'g', 'Épépiner et ciseler le piment, puis l’ajouter progressivement en contrôlant la force.', 5, 0],
  ['herbes', 'aux herbes fraîches', 'עם עשבי תיבול', 'im isvei tibul', 'coriandre et persil frais', 75, 'g', 'Ciseler les herbes et les ajouter hors du feu juste avant de servir le poisson.', 12, 2],
])

const ethiopianVariants = variants([
  ['pois-casse', 'aux pois cassés', 'עם אפונה יבשה', 'im afuna yevasha', 'pois cassés jaunes', 320, 'g', 'Rincer les pois cassés puis les cuire dans la sauce jusqu’à ce qu’ils soient tendres sans être secs.', 175, 12],
  ['pois-chiche', 'aux pois chiches', 'עם גרגרי חומוס', 'im gargirei hummus', 'pois chiches cuits', 380, 'g', 'Rincer les pois chiches et les laisser mijoter quinze minutes dans la sauce épicée.', 130, 8],
  ['chou-vert', 'au chou vert', 'עם כרוב ירוק', 'im kruv yarok', 'chou vert', 480, 'g', 'Émincer le chou vert et le cuire à couvert jusqu’à tendreté tout en gardant un peu de texture.', 40, 3],
  ['carotte', 'aux carottes', 'עם גזר', 'im gezer', 'carottes', 420, 'g', 'Tailler les carottes en dés et les faire mijoter jusqu’à tendreté complète dans la sauce.', 45, 2],
  ['pomme-terre', 'aux pommes de terre', 'עם תפוחי אדמה', 'im tapuhei adama', 'pommes de terre', 520, 'g', 'Couper les pommes de terre en cubes réguliers et les cuire dans la sauce jusqu’à cœur tendre.', 135, 4],
  ['courge', 'à la courge', 'עם דלעת', 'im dlaat', 'courge', 520, 'g', 'Ajouter la courge en cubes à mi-cuisson pour qu’elle soit tendre sans disparaître dans le ragoût.', 80, 3],
  ['lentille-verte', 'aux lentilles vertes', 'עם עדשים ירוקות', 'im adashim yerukot', 'lentilles vertes', 320, 'g', 'Cuire les lentilles vertes séparément jusqu’à tendreté puis les incorporer à la sauce.', 180, 12],
  ['betterave', 'à la betterave', 'עם סלק', 'im selek', 'betteraves', 420, 'g', 'Rôtir les betteraves en dés puis les ajouter en fin de cuisson pour garder leur texture.', 50, 2],
  ['champignon', 'aux champignons', 'עם פטריות', 'im pitriyot', 'champignons bruns', 420, 'g', 'Saisir les champignons jusqu’à évaporation puis les incorporer au ragoût pendant dix minutes.', 65, 7],
  ['epinard', 'aux épinards', 'עם תרד', 'im tered', 'épinards frais', 320, 'g', 'Faire tomber les épinards, les égoutter puis les incorporer pendant les cinq dernières minutes.', 35, 5],
])

const cottageVariants = variants([
  ['radis', 'aux radis croquants', 'עם צנוניות', 'im tzanuniyot', 'radis roses', 260, 'g', 'Émincer les radis en rondelles fines et les ajouter au dernier moment pour conserver leur croquant.', 20, 1],
  ['herbes', 'à l’aneth et au persil', 'עם שמיר ופטרוזיליה', 'im shamir vepetrozilia', 'aneth et persil frais', 70, 'g', 'Ciseler l’aneth et le persil puis les incorporer au cottage cheese juste avant le service.', 12, 2],
  ['olive', 'aux olives', 'עם זיתים', 'im zeitim', 'olives vertes dénoyautées', 180, 'g', 'Rincer les olives si nécessaire, les hacher grossièrement puis les répartir dans l’assiette.', 70, 1],
  ['zaatar', 'au zaatar', 'עם זעתר', 'im zaatar', 'zaatar au sésame', 35, 'g', 'Mélanger le zaatar au sésame avec une goutte d’huile puis le parsemer sur le fromage.', 25, 1],
  ['avocat', 'à l’avocat', 'עם אבוקדו', 'im avokado', 'avocats', 3, 'pièces', 'Tailler les avocats en lamelles, les assaisonner puis les disposer sans les écraser.', 160, 2],
  ['oeuf', 'aux œufs durs', 'עם ביצים קשות', 'im beitzim kashot', 'œufs', 8, 'pièces', 'Cuire les œufs neuf minutes, les refroidir puis les servir en quartiers dans chaque assiette.', 155, 13],
  ['saumon', 'au saumon fumé', 'עם סלמון מעושן', 'im salmon meushan', 'saumon fumé', 220, 'g', 'Tailler le saumon fumé en rubans et le poser à côté du fromage seulement au service.', 130, 22],
  ['thon', 'au thon émietté', 'עם טונה מפוררת', 'im tuna meforeret', 'thon au naturel égoutté', 280, 'g', 'Égoutter soigneusement le thon puis le séparer en gros pétales sans l’écraser.', 110, 22],
  ['poivron', 'aux poivrons rôtis', 'עם פלפלים קלויים', 'im pilpelim kluyim', 'poivrons rouges', 360, 'g', 'Griller, peler et tailler les poivrons, puis les laisser refroidir avant le dressage.', 35, 1],
  ['pois-chiche', 'aux pois chiches', 'עם גרגרי חומוס', 'im gargirei hummus', 'pois chiches cuits', 360, 'g', 'Rincer et assaisonner les pois chiches, puis les répartir froids ou tièdes dans les assiettes.', 125, 7],
])

const avocadoToastVariants = variants([
  ['oeuf', 'à l’œuf mollet', 'עם ביצה רכה', 'im beitza raka', 'œufs', 6, 'pièces', 'Cuire les œufs six minutes, les refroidir, les écaler puis les déposer en quartiers.', 120, 10],
  ['labneh', 'au labneh', 'עם לבנה', 'im labaneh', 'labneh', 220, 'g', 'Détendre le labneh et le déposer par petites touches sur l’avocat sans détremper le pain.', 125, 8],
  ['feta', 'au fromage de brebis', 'עם גבינת צאן', 'im gvinat tzon', 'fromage de brebis', 180, 'g', 'Émietter le fromage de brebis et le répartir juste avant de servir sans saler davantage.', 145, 9],
  ['pois-chiche', 'aux pois chiches épicés', 'עם גרגרי חומוס מתובלים', 'im gargirei hummus metubalim', 'pois chiches cuits', 320, 'g', 'Rôtir les pois chiches assaisonnés jusqu’à surface sèche puis les laisser tiédir.', 110, 6],
  ['radis', 'aux radis', 'עם צנוניות', 'im tzanuniyot', 'radis roses', 240, 'g', 'Émincer les radis très finement et les ajouter crus au dernier moment pour leur croquant.', 20, 1],
  ['champignon', 'aux champignons', 'עם פטריות', 'im pitriyot', 'champignons bruns', 320, 'g', 'Saisir les champignons jusqu’à évaporation complète de leur eau puis les assaisonner.', 55, 6],
  ['saumon', 'au saumon fumé', 'עם סלמון מעושן', 'im salmon meushan', 'saumon fumé', 220, 'g', 'Découper le saumon fumé en rubans et les poser sans cuisson sur les tartines.', 130, 22],
  ['thon', 'au thon', 'עם טונה', 'im tuna', 'thon au naturel égoutté', 260, 'g', 'Égoutter le thon, le séparer en pétales puis le répartir sans le mélanger à l’avocat.', 105, 21],
  ['tofu', 'au tofu doré', 'עם טופו זהוב', 'im tofu zahuv', 'tofu ferme', 300, 'g', 'Presser, assaisonner et dorer le tofu en dés sur toutes ses faces avant de le laisser tiédir.', 115, 12],
  ['tomate-zaatar', 'aux tomates et zaatar', 'עם עגבניות וזעתר', 'im agvaniyot vezaatar', 'tomates au zaatar et sésame', 320, 'g', 'Assaisonner les tomates avec le zaatar au sésame puis les égoutter avant de les déposer.', 40, 2],
])

const maqlubaVariants = variants([
  ['poulet', 'au poulet', 'עם עוף', 'im of', 'hauts de cuisse de poulet', 620, 'g', 'Dorer le poulet jusqu’à coloration et cuisson presque complète avant de le disposer dans la marmite.', 250, 40],
  ['agneau', 'à l’agneau', 'עם כבש', 'im keves', 'agneau désossé', 560, 'g', 'Saisir puis mijoter l’agneau jusqu’à presque tendre avant de l’intégrer aux couches.', 300, 36],
  ['boeuf', 'au bœuf', 'עם בקר', 'im bakar', 'bœuf à mijoter', 560, 'g', 'Dorer le bœuf et le précuire doucement jusqu’à tendreté avant le montage.', 275, 38],
  ['pois-chiche', 'aux pois chiches', 'עם גרגרי חומוס', 'im gargirei hummus', 'pois chiches cuits', 420, 'g', 'Rincer les pois chiches puis les répartir entre les couches de légumes sans les écraser.', 145, 9],
  ['lentille', 'aux lentilles', 'עם עדשים', 'im adashim', 'lentilles brunes cuites', 380, 'g', 'Cuire les lentilles jusqu’à tendreté encore ferme puis les égoutter avant le montage.', 120, 9],
  ['champignon', 'aux champignons', 'עם פטריות', 'im pitriyot', 'champignons portobello', 480, 'g', 'Rôtir les champignons jusqu’à évaporation de leur eau puis les disposer en couche régulière.', 75, 8],
  ['pomme-terre', 'aux pommes de terre', 'עם תפוחי אדמה', 'im tapuhei adama', 'pommes de terre', 520, 'g', 'Dorer les pommes de terre en rondelles et les placer contre le fond pour former la couronne.', 135, 4],
  ['courge', 'à la courge', 'עם דלעת', 'im dlaat', 'courge', 520, 'g', 'Rôtir les cubes de courge jusqu’à mi-tendreté puis les répartir sans les écraser.', 80, 3],
  ['artichaut', 'aux cœurs d’artichaut', 'עם לבבות ארטישוק', 'im levavot artishok', 'cœurs d’artichaut', 420, 'g', 'Égoutter et poêler les cœurs d’artichaut avant de les disposer dans le fond de la marmite.', 70, 4],
  ['courgette', 'aux courgettes', 'עם קישואים', 'im kishuim', 'courgettes', 480, 'g', 'Dorer les courgettes en rondelles puis les égoutter avant de construire les couches.', 45, 3],
])

const stuffingVariants = variants([
  ['boeuf', 'au bœuf', 'עם בקר', 'im bakar', 'bœuf haché', 420, 'g', 'Cuire le bœuf jusqu’à disparition complète du rose, l’égoutter puis le laisser tiédir.', 250, 32],
  ['agneau', 'à l’agneau', 'עם כבש', 'im keves', 'agneau haché', 420, 'g', 'Dorer et cuire entièrement l’agneau, retirer l’excès de gras puis le laisser tiédir.', 275, 29],
  ['poulet', 'au poulet', 'עם עוף', 'im of', 'poulet haché', 440, 'g', 'Cuire entièrement le poulet haché jusqu’à 74 °C puis le refroidir légèrement.', 190, 34],
  ['lentille', 'aux lentilles', 'עם עדשים', 'im adashim', 'lentilles brunes cuites', 380, 'g', 'Égoutter les lentilles encore fermes et les assaisonner à chaud avant de les ajouter à la farce.', 120, 9],
  ['pois-chiche', 'aux pois chiches', 'עם גרגרי חומוס', 'im gargirei hummus', 'pois chiches cuits', 380, 'g', 'Écraser grossièrement les pois chiches assaisonnés puis les incorporer à la farce de riz.', 130, 8],
  ['champignon', 'aux champignons', 'עם פטריות', 'im pitriyot', 'champignons bruns', 420, 'g', 'Saisir les champignons jusqu’à évaporation complète, les hacher puis les laisser tiédir.', 65, 7],
  ['pignon', 'aux pignons', 'עם צנוברים', 'im tznobarim', 'pignons', 80, 'g', 'Torréfier les pignons à sec puis les incorporer à la farce en gardant une partie pour le service.', 135, 3],
  ['raisin', 'aux raisins secs', 'עם צימוקים', 'im tzimukim', 'raisins secs', 120, 'g', 'Réhydrater les raisins dix minutes, les égoutter puis les répartir dans la farce.', 85, 1, 10],
  ['feta', 'au fromage de brebis', 'עם גבינת צאן', 'im gvinat tzon', 'fromage de brebis', 200, 'g', 'Émietter le fromage de brebis et l’ajouter à la farce refroidie pour qu’il reste distinct.', 160, 10],
  ['tofu', 'au tofu épicé', 'עם טופו מתובל', 'im tofu metubal', 'tofu ferme', 380, 'g', 'Émietter, assaisonner puis saisir le tofu jusqu’à surface sèche avant de le laisser tiédir.', 145, 15],
])

const tbitVariants = variants([
  ['abricot', 'aux abricots secs', 'עם משמשים מיובשים', 'im mishmishim meyubashim', 'abricots secs', 140, 'g', 'Couper les abricots en dés et les répartir dans le riz avant de fermer la marmite.', 100, 2],
  ['raisin', 'aux raisins secs', 'עם צימוקים', 'im tzimukim', 'raisins secs', 120, 'g', 'Rincer les raisins secs puis les répartir régulièrement dans le riz assaisonné.', 85, 1],
  ['amande', 'aux amandes', 'עם שקדים', 'im shkedim', 'amandes mondées', 100, 'g', 'Torréfier légèrement les amandes et en glisser la moitié dans le riz, en gardant le reste pour servir.', 170, 6],
  ['pois-chiche', 'aux pois chiches', 'עם גרגרי חומוס', 'im gargirei hummus', 'pois chiches cuits', 360, 'g', 'Rincer les pois chiches et les répartir autour du poulet avant la cuisson lente.', 125, 7],
  ['carotte', 'aux carottes', 'עם גזר', 'im gezer', 'carottes', 380, 'g', 'Tailler les carottes en petits dés et les incorporer au riz pour une cuisson homogène.', 40, 2],
  ['pomme-terre', 'aux pommes de terre', 'עם תפוחי אדמה', 'im tapuhei adama', 'pommes de terre', 480, 'g', 'Couper les pommes de terre en quartiers et les ranger contre les parois de la marmite.', 125, 4],
  ['champignon', 'aux champignons', 'עם פטריות', 'im pitriyot', 'champignons bruns', 420, 'g', 'Saisir les champignons jusqu’à évaporation puis les incorporer au riz avant la cuisson lente.', 65, 7],
  ['courge', 'à la courge', 'עם דלעת', 'im dlaat', 'courge', 480, 'g', 'Couper la courge en gros cubes et les placer autour du poulet pour éviter qu’ils se défassent.', 75, 3],
  ['citron-confit', 'au citron confit', 'עם לימון כבוש', 'im limon kavush', 'citron confit rincé', 70, 'g', 'Rincer, hacher finement puis répartir le citron confit avec parcimonie dans le riz.', 18, 1],
  ['herbes', 'aux herbes fraîches', 'עם עשבי תיבול', 'im isvei tibul', 'persil et coriandre frais', 75, 'g', 'Ciseler les herbes et les ajouter seulement après la cuisson lente pour préserver leur fraîcheur.', 12, 2],
])

const musakhanVariants = variants([
  ['amande', 'aux amandes', 'עם שקדים', 'im shkedim', 'amandes effilées', 90, 'g', 'Torréfier les amandes et les parsemer sur le poulet juste avant le dernier passage au four.', 155, 5],
  ['pois-chiche', 'aux pois chiches', 'עם גרגרי חומוס', 'im gargirei hummus', 'pois chiches cuits', 360, 'g', 'Rôtir les pois chiches avec du sumac puis les répartir sur les oignons confits.', 125, 7],
  ['chou-fleur', 'au chou-fleur rôti', 'עם כרובית צלויה', 'im kruvit tzluya', 'chou-fleur', 480, 'g', 'Rôtir le chou-fleur jusqu’à bords dorés puis l’ajouter entre le pain et le poulet.', 55, 4],
  ['aubergine', 'à l’aubergine rôtie', 'עם חציל צלוי', 'im chatzil tzalui', 'aubergines', 480, 'g', 'Rôtir les aubergines en quartiers jusqu’à tendreté puis les égoutter dix minutes.', 55, 2, 10],
  ['pomme-terre', 'aux pommes de terre', 'עם תפוחי אדמה', 'im tapuhei adama', 'pommes de terre', 480, 'g', 'Rôtir les pommes de terre jusqu’à cœur tendre et les ranger autour du pain.', 125, 4],
  ['piment', 'au piment vert', 'עם פלפל ירוק חריף', 'im pilpel yarok harif', 'piment vert frais', 35, 'g', 'Épépiner et ciseler le piment, puis le proposer à part pour que chacun dose sa force.', 5, 0],
  ['citron-confit', 'au citron confit', 'עם לימון כבוש', 'im limon kavush', 'citron confit rincé', 70, 'g', 'Rincer et hacher le citron confit puis l’ajouter par touches sur les oignons.', 18, 1],
  ['persil', 'au persil frais', 'עם פטרוזיליה', 'im petrozilia', 'persil frais supplémentaire', 65, 'g', 'Ciseler le persil et le parsemer après cuisson pour apporter une note fraîche.', 10, 2],
  ['ail-roti', 'à l’ail rôti', 'עם שום צלוי', 'im shum tzalui', 'têtes d’ail', 3, 'pièces', 'Rôtir les têtes d’ail jusqu’à pulpe fondante puis en répartir de petites touches sur le pain.', 35, 2],
  ['melasse-grenade', 'à la mélasse de grenade', 'עם רכז רימונים', 'im rakaz rimonim', 'mélasse de grenade', 55, 'ml', 'Délayer la mélasse de grenade et en verser un filet mesuré après cuisson sans masquer le sumac.', 55, 0],
])

const arayesVariants = variants([
  ['agneau', 'au bœuf et agneau', 'עם בקר וכבש', 'im bakar vekheves', 'agneau haché', 320, 'g', 'Mélanger l’agneau au bœuf en gardant la farce froide et sans la travailler excessivement.', 210, 22],
  ['pignon', 'aux pignons', 'עם צנוברים', 'im tznobarim', 'pignons', 75, 'g', 'Torréfier les pignons, les refroidir puis les incorporer à la farce avant de garnir les pitas.', 125, 3],
  ['menthe', 'à la menthe', 'עם נענע', 'im nana', 'menthe fraîche', 45, 'g', 'Ciseler la menthe et l’incorporer à la farce juste avant le garnissage.', 8, 1],
  ['piment', 'au piment vert', 'עם פלפל ירוק חריף', 'im pilpel yarok harif', 'piment vert frais', 30, 'g', 'Épépiner et hacher finement le piment puis l’incorporer uniformément à la farce.', 5, 0],
  ['sumac', 'au sumac', 'עם סומאק', 'im sumak', 'sumac', 18, 'g', 'Mélanger le sumac à la farce pour apporter son acidité sans ajouter de liquide.', 8, 0],
  ['poivron', 'au poivron rôti', 'עם פלפל קלוי', 'im pilpel kalui', 'poivrons rouges', 320, 'g', 'Griller, peler et hacher les poivrons puis les égoutter avant de les ajouter à la farce.', 30, 1],
  ['champignon', 'aux champignons', 'עם פטריות', 'im pitriyot', 'champignons bruns', 320, 'g', 'Saisir, hacher et refroidir les champignons avant de les mélanger à la viande.', 55, 6],
  ['tahini-herbes', 'au tahini vert', 'עם טחינה ירוקה', 'im tehina yeruka', 'tahini aux herbes', 150, 'g', 'Fouetter le tahini aux herbes avec un peu d’eau et le réserver comme sauce froide.', 205, 7],
  ['amba', 'à l’amba', 'עם עמבה', 'im amba', 'amba', 100, 'g', 'Mélanger l’amba et la proposer comme condiment à côté des arayes, sans la cuire.', 45, 1],
  ['tomate', 'à la salsa de tomate', 'עם סלסת עגבניות', 'im salsat agvaniyot', 'salsa de tomate', 300, 'g', 'Égoutter la salsa de tomate et la servir fraîche à côté pour ne pas ramollir les pitas.', 35, 2],
])

const chraimeFishVariants = variants([
  ['merlu', 'au merlu', 'עם בקלה צעיר', 'im bakala tzair', 'filets de merlu', 760, 'g', 'Éponger, portionner et saler légèrement le merlu avant de le réserver au froid.', 160, 34],
  ['cabillaud', 'au cabillaud', 'עם בקלה', 'im bakala', 'filets de cabillaud', 760, 'g', 'Éponger, portionner et assaisonner le cabillaud avant de le réserver au froid.', 165, 36],
  ['dorade', 'à la dorade', 'עם דניס', 'im denis', 'filets de dorade', 760, 'g', 'Retirer les arêtes, portionner et assaisonner les filets de dorade avant cuisson.', 185, 38],
  ['bar', 'au bar', 'עם לברק', 'im lavrak', 'filets de bar', 760, 'g', 'Vérifier les arêtes, éponger et portionner le bar avant de le réserver au froid.', 180, 38],
  ['mulet', 'au mulet', 'עם בורי', 'im buri', 'filets de mulet', 760, 'g', 'Désarêter, éponger et portionner le mulet, puis le saler très légèrement.', 190, 37],
  ['tilapia', 'au tilapia', 'עם אמנון', 'im amnun', 'filets de tilapia', 760, 'g', 'Éponger et portionner le tilapia, puis le réserver au froid jusqu’au pochage.', 160, 38],
  ['carpe', 'à la carpe', 'עם קרפיון', 'im karpion', 'filets de carpe désarêtés', 760, 'g', 'Contrôler soigneusement les arêtes, portionner et assaisonner la carpe.', 210, 36],
  ['lotte', 'à la lotte', 'עם לוט', 'im lot', 'médaillons de lotte', 760, 'g', 'Parer et portionner la lotte en médaillons réguliers avant de la garder au froid.', 170, 35],
  ['saumon', 'au saumon', 'עם סלמון', 'im salmon', 'filets de saumon', 760, 'g', 'Retirer les arêtes, portionner le saumon et l’éponger avant de le réserver au froid.', 260, 40],
  ['maquereau', 'au maquereau', 'עם מקרל', 'im makarel', 'filets de maquereau', 760, 'g', 'Désarêter et portionner le maquereau, puis le garder bien froid jusqu’à la cuisson.', 250, 39],
])

const moroccanFishVariants = variants([
  ['merlu', 'au merlu et coriandre', 'עם בקלה צעיר וכוסברה', 'im bakala tzair vekusbara', 'filets de merlu', 760, 'g', 'Éponger et portionner le merlu puis le réserver au froid avec une partie de la coriandre.', 160, 34],
  ['cabillaud', 'au cabillaud', 'עם בקלה', 'im bakala', 'filets de cabillaud', 760, 'g', 'Éponger et portionner le cabillaud avant de le réserver au froid.', 165, 36],
  ['dorade', 'à la dorade', 'עם דניס', 'im denis', 'filets de dorade', 760, 'g', 'Désarêter, éponger et portionner les filets de dorade avant cuisson.', 185, 38],
  ['bar', 'au bar', 'עם לברק', 'im lavrak', 'filets de bar', 760, 'g', 'Vérifier les arêtes, éponger et portionner le bar avant de le réserver.', 180, 38],
  ['mulet', 'au mulet', 'עם בורי', 'im buri', 'filets de mulet', 760, 'g', 'Désarêter et couper le mulet en portions régulières, puis le saler légèrement.', 190, 37],
  ['tilapia', 'au tilapia', 'עם אמנון', 'im amnun', 'filets de tilapia', 760, 'g', 'Éponger et portionner le tilapia puis le garder au froid jusqu’au pochage.', 160, 38],
  ['carpe', 'à la carpe', 'עם קרפיון', 'im karpion', 'filets de carpe désarêtés', 760, 'g', 'Contrôler les arêtes, portionner et éponger soigneusement la carpe.', 210, 36],
  ['lotte', 'à la lotte', 'עם לוט', 'im lot', 'médaillons de lotte', 760, 'g', 'Parer la lotte et tailler des médaillons réguliers avant de les réserver au froid.', 170, 35],
  ['saumon', 'au saumon', 'עם סלמון', 'im salmon', 'filets de saumon', 760, 'g', 'Désarêter, portionner et éponger le saumon avant de le garder au froid.', 260, 40],
  ['maquereau', 'au maquereau', 'עם מקרל', 'im makarel', 'filets de maquereau', 760, 'g', 'Désarêter et portionner le maquereau, puis le réserver au froid jusqu’à la cuisson.', 250, 39],
])

const panSteps: readonly string[] = [
  'Laver, parer et peser tous les légumes, puis les tailler régulièrement afin que leur cuisson soit homogène.',
  'Faire suer l’oignon dans l’huile à feu moyen, ajouter ail et épices, puis remuer jusqu’à ce que les parfums se développent.',
  '{{variantAction}}',
  'Réunir la base et la garniture {{variant}}, rectifier l’acidité et laisser cuire doucement sans dessécher la préparation.',
  'Vérifier la cuisson et l’assaisonnement, laisser reposer cinq minutes hors du feu puis servir avec les finitions prévues.',
]

const coldSteps: readonly string[] = [
  'Laver et sécher soigneusement tous les végétaux, puis préparer un plan de travail propre réservé aux éléments prêts à manger.',
  'Tailler les ingrédients de la base en morceaux réguliers et préparer séparément la sauce citronnée jusqu’à émulsion.',
  '{{variantAction}}',
  'Réunir délicatement la base et la garniture {{variant}}, puis verser la sauce juste avant le service pour garder les textures.',
  'Goûter, ajuster sel et acidité, parsemer les herbes réservées et servir immédiatement dans des assiettes fraîches.',
]

const breadSteps: readonly string[] = [
  'Mélanger farine, levure, eau et sel, puis pétrir jusqu’à obtenir une pâte souple qui se détache des parois.',
  'Couvrir la pâte et la laisser lever dans un endroit tempéré jusqu’à ce que son volume ait nettement augmenté.',
  '{{variantAction}}',
  'Diviser et façonner la pâte avec la garniture {{variant}}, puis laisser détendre les pièces avant de les cuire.',
  'Cuire jusqu’à coloration et cuisson complète de la mie, puis laisser tiédir sur une grille avant de servir.',
]

const stewSteps: readonly string[] = [
  'Préparer tous les légumes et aromates, puis les tailler en morceaux réguliers en gardant chaque élément séparé.',
  'Faire revenir oignon, ail et épices dans l’huile jusqu’à parfum marqué sans laisser brûler les aromates.',
  '{{variantAction}}',
  'Ajouter la garniture {{variant}} à la base et mouiller avec la quantité prévue de bouillon ou de tomate.',
  'Mijoter jusqu’à tendreté complète, vérifier la cuisson sûre des protéines, rectifier l’assaisonnement et servir chaud.',
]

const soupSteps: readonly string[] = [
  'Tailler les légumes de la base à taille régulière et préparer les épices afin de pouvoir les ajouter sans interrompre la cuisson.',
  'Faire suer l’oignon et l’ail dans l’huile, ajouter les épices puis verser le bouillon et porter à frémissement.',
  '{{variantAction}}',
  'Ajouter la garniture {{variant}} et maintenir un léger frémissement jusqu’à ce que tous les éléments soient cuits à cœur.',
  'Écumer si nécessaire, goûter le bouillon, ajuster sel et acidité puis servir très chaud avec les herbes fraîches.',
]

const shakshukaSteps: readonly string[] = [
  'Tailler oignon et poivron, puis les faire fondre dans l’huile jusqu’à ce qu’ils soient tendres sans brunir excessivement.',
  'Ajouter ail, cumin et paprika, verser les tomates concassées puis réduire la sauce jusqu’à ce qu’elle ne soit plus aqueuse.',
  '{{variantAction}}',
  'Réunir la sauce et la garniture {{variant}}, ménager huit cavités puis casser un œuf proprement dans chacune.',
  'Couvrir et cuire jusqu’à blancs pris et jaunes encore souples, vérifier l’assaisonnement puis servir sans attendre.',
]

const jachnunSteps: readonly string[] = [
  'Pétrir farine, eau, levure, sucre et sel jusqu’à pâte lisse, puis la couvrir et la laisser détendre pendant l’attente prévue.',
  'Diviser la pâte, étirer chaque portion très finement, l’enduire de beurre clarifié puis la replier et la rouler serrée.',
  'Ranger les rouleaux dans une cocotte chemisée, ajouter les œufs entiers en coquille et fermer hermétiquement le récipient.',
  'Cuire à très basse température pendant toute la nuit, puis vérifier la couleur brune et la texture fondante des rouleaux.',
  '{{variantAction}} Servir le jachnun chaud avec la garniture {{variant}}, sans prolonger sa cuisson.',
]

const malawachSteps: readonly string[] = [
  'Pétrir farine, eau, sucre et sel jusqu’à pâte souple, puis la laisser reposer couverte pendant la durée indiquée.',
  'Étaler chaque portion, l’enduire finement de beurre clarifié, la replier plusieurs fois puis former des disques réguliers.',
  'Cuire les disques à la poêle sur les deux faces jusqu’à feuilletage net, surface dorée et centre entièrement cuit.',
  '{{variantAction}}',
  'Servir chaque malawach chaud avec la garniture {{variant}}, en gardant celle-ci distincte pour préserver le croustillant.',
]

const bourekasSteps: readonly string[] = [
  'Pétrir rapidement farine, eau, huile, levure, sucre et sel, puis laisser la pâte se détendre sans la maintenir au chaud excessivement.',
  'Diviser et étaler la pâte en abaisses régulières, puis préparer la plaque et préchauffer le four à 190 °C.',
  '{{variantAction}}',
  'Garnir ou assaisonner chaque abaisse avec la préparation {{variant}}, fermer soigneusement et dorer avec l’œuf battu.',
  'Parsemer le sésame prévu puis cuire jusqu’à croûte bien dorée et intérieur chaud, avant de laisser reposer dix minutes.',
]

const sabichSteps: readonly string[] = [
  'Trancher les aubergines, les saler brièvement, les éponger puis les frire ou les rôtir jusqu’à tendreté complète.',
  'Cuire les œufs neuf minutes, les refroidir et les écaler; préparer ensuite salade, tahini et amba séparément.',
  '{{variantAction}}',
  'Réchauffer les pitas sans les dessécher, puis répartir aubergine, œuf et garniture {{variant}} en couches distinctes.',
  'Ajouter salade, tahini et amba au dernier moment, vérifier l’équilibre acide et servir aussitôt.',
]

const msabbahaSteps: readonly string[] = [
  'Faire tremper les pois chiches douze heures, les rincer puis les cuire dans une eau neuve jusqu’à texture très tendre.',
  'Fouetter tahini, citron, ail, cumin, sel et eau glacée jusqu’à obtenir une sauce claire, lisse et souple.',
  '{{variantAction}}',
  'Écraser grossièrement une partie des pois chiches chauds dans la sauce et garder les autres entiers avec la garniture {{variant}}.',
  'Dresser immédiatement, arroser d’huile d’olive, rectifier citron et sel puis servir encore chaud.',
]

const labnehSteps: readonly string[] = [
  'Mélanger le yaourt et le sel, verser dans une étamine propre puis suspendre au réfrigérateur pendant douze heures.',
  'Récupérer le labneh épaissi avec des ustensiles propres et le détendre brièvement sans le rendre liquide.',
  '{{variantAction}}',
  'Étaler le labneh dans les assiettes, disposer légumes, pita et garniture {{variant}} sans tout mélanger.',
  'Arroser d’huile d’olive, parsemer la menthe, vérifier l’assaisonnement puis servir bien frais.',
]

const composedPlateSteps: readonly string[] = [
  'Laver, sécher et tailler tomates, concombre et ciboule, puis griller le pain juste avant le dressage.',
  'Assaisonner séparément les légumes avec huile, citron et une petite quantité de sel.',
  '{{variantAction}}',
  'Répartir le cottage cheese, la salade, le pain et la garniture {{variant}} en éléments distincts dans chaque assiette.',
  'Goûter l’ensemble, ajuster l’acidité sans détremper le pain puis servir immédiatement.',
]

const kubanehSteps: readonly string[] = [
  'Pétrir farine, eau, levure, sucre et sel jusqu’à pâte élastique, puis laisser lever couverte pendant l’attente prévue.',
  'Diviser la pâte, étirer chaque portion, la badigeonner de beurre puis la rouler en spirale sans chasser toutes les bulles.',
  '{{variantAction}}',
  'Ranger les spirales et la préparation {{variant}} dans une cocotte beurrée, fermer puis démarrer la cuisson à four doux.',
  'Cuire lentement jusqu’à croûte brun acajou et mie cuite, puis laisser reposer quinze minutes avant de démouler.',
]

const lahohSteps: readonly string[] = [
  'Mélanger farines, levure, sucre, sel et eau pour obtenir une pâte fluide sans grumeaux, sans la pétrir comme un pain.',
  'Couvrir et laisser fermenter jusqu’à apparition de bulles nombreuses, puis remuer une seule fois très doucement.',
  'Verser une louche dans une poêle froide légèrement huilée et cuire d’un seul côté jusqu’à surface sèche et alvéolée.',
  '{{variantAction}}',
  'Empiler les galettes sous un linge propre puis les servir souples avec la garniture {{variant}} préparée séparément.',
]

const kaakSteps: readonly string[] = [
  'Pétrir farine, eau, levure, sucre, huile et sel jusqu’à pâte lisse, puis laisser lever pendant la durée indiquée.',
  'Diviser la pâte, former de longs anneaux ovales, les humidifier et les couvrir généreusement de sésame.',
  'Cuire à four très chaud jusqu’à croûte fine et mie entièrement cuite, puis laisser tiédir sur une grille.',
  '{{variantAction}}',
  'Ouvrir les ka’ak sans les séparer complètement et les garnir avec la préparation {{variant}} juste avant de servir.',
]

const kukuSteps: readonly string[] = [
  'Laver et sécher parfaitement persil, coriandre, aneth et ciboule, puis les hacher finement sans les réduire en purée.',
  'Battre les œufs avec curcuma et sel, puis incorporer toutes les herbes pour obtenir un mélange très vert et épais.',
  '{{variantAction}}',
  'Ajouter la garniture {{variant}}, verser dans une poêle huilée et cuire à feu doux jusqu’à base solidement prise.',
  'Retourner ou finir au four, contrôler la prise du centre puis laisser reposer cinq minutes avant de couper.',
]

const fulSteps: readonly string[] = [
  'Faire tremper les fèves douze heures, les rincer puis les couvrir d’eau neuve dans une casserole à fond épais.',
  'Cuire doucement jusqu’à fèves très tendres, en ajoutant de l’eau chaude si nécessaire et sans laisser attacher.',
  'Écraser grossièrement une partie des fèves avec ail, cumin, citron, huile et sel pour garder une texture irrégulière.',
  '{{variantAction}}',
  'Dresser le ful fumant avec la garniture {{variant}}, les tomates et le persil, puis rectifier citron et cumin.',
]

const eggplantTahiniSteps: readonly string[] = [
  'Piquer les aubergines et les rôtir entières jusqu’à chair effondrée et peau noircie, puis les laisser égoutter quinze minutes.',
  'Fouetter tahini, citron, ail, eau et sel jusqu’à sauce lisse; tailler séparément tomates et persil.',
  '{{variantAction}}',
  'Ouvrir les aubergines, assaisonner leur chair puis ajouter la sauce et la garniture {{variant}} sans tout écraser.',
  'Arroser d’huile d’olive, parsemer le persil et servir tiède ou à température fraîche sans attente prolongée.',
]

const frenchToastSteps: readonly string[] = [
  'Couper la hallah rassise en tranches épaisses et préparer une grande poêle à chaleur moyenne.',
  'Battre œufs, lait, sucre, cannelle et sel jusqu’à appareil homogène, puis y tremper chaque tranche sans la défaire.',
  'Faire fondre le beurre et dorer les tranches sur les deux faces jusqu’à centre chaud et œuf entièrement pris.',
  '{{variantAction}}',
  'Servir le pain perdu immédiatement avec la garniture {{variant}}, sans l’empiler pour garder les bords dorés.',
]

const granolaSteps: readonly string[] = [
  'Mélanger avoine, amandes et graines, puis émulsionner séparément miel, huile, cannelle et une pincée de sel.',
  'Enrober les éléments secs, étaler sur une plaque et cuire à 160 °C en remuant jusqu’à coloration uniforme.',
  'Laisser refroidir complètement pendant l’attente prévue afin que le granola devienne croustillant.',
  '{{variantAction}}',
  'Répartir yaourt, granola refroidi et garniture {{variant}} dans les bols seulement au moment de servir.',
]

const ptitimEggSteps: readonly string[] = [
  'Faire revenir l’oignon dans l’huile, ajouter les ptitim et les torréfier deux minutes sans les brûler.',
  'Verser le bouillon mesuré, couvrir et cuire jusqu’à absorption, puis laisser les ptitim reposer avant de les aérer.',
  '{{variantAction}}',
  'Battre les œufs, les cuire doucement puis les réunir aux ptitim et à la garniture {{variant}} sans les dessécher.',
  'Ajouter persil et paprika, vérifier la cuisson de l’œuf et servir chaud dès que l’assaisonnement est ajusté.',
]

const semolinaSteps: readonly string[] = [
  'Chauffer le lait avec sucre, zeste, cannelle et sel jusqu’au premier frémissement sans le laisser déborder.',
  'Verser la semoule en pluie en fouettant, puis cuire à feu doux jusqu’à épaississement et grain parfaitement tendre.',
  'Incorporer le beurre hors du feu et laisser la bouillie reposer deux minutes sous couvercle.',
  '{{variantAction}}',
  'Répartir dans les bols, ajouter la garniture {{variant}} et servir chaud sans laisser une peau se former.',
]

const avocadoToastSteps: readonly string[] = [
  'Griller le pain sur les deux faces, puis le garder sur une grille afin qu’il reste croustillant.',
  'Écraser les avocats avec citron, huile et sel en conservant quelques morceaux; tailler les tomates et la ciboule.',
  '{{variantAction}}',
  'Tartiner l’avocat au dernier moment puis répartir tomates, ciboule et garniture {{variant}} sans surcharger le pain.',
  'Rectifier acidité et sel, puis servir immédiatement avant que le pain ramollisse ou que l’avocat s’oxyde.',
]

const falafelSteps: readonly string[] = [
  'Faire tremper les pois chiches douze heures, les rincer et les sécher soigneusement sans jamais les cuire au préalable.',
  'Mixer par impulsions pois chiches, oignon, ail, coriandre et épices jusqu’à texture granuleuse qui se compacte.',
  'Laisser reposer la pâte, façonner des boulettes régulières puis les frire jusqu’à cœur cuit et croûte brun doré.',
  '{{variantAction}}',
  'Garnir les pitas de falafels, salade, tahini et préparation {{variant}}, puis servir immédiatement.',
]

const hummusSteps: readonly string[] = [
  'Faire tremper les pois chiches douze heures, les rincer puis les cuire dans une eau neuve jusqu’à texture très tendre.',
  'Égoutter en gardant un peu d’eau, puis mixer les pois chiches chauds jusqu’à obtenir une purée sans grains durs.',
  'Ajouter tahini, citron, ail, sel et eau glacée progressivement jusqu’à texture souple et parfaitement lisse.',
  '{{variantAction}}',
  'Dresser le houmous encore tiède, ajouter huile et garniture {{variant}}, puis servir sans le laisser croûter.',
]

const schnitzelSteps: readonly string[] = [
  'Aplatir les escalopes à épaisseur régulière, les saler puis préparer trois plats séparés pour farine, œuf et chapelure.',
  'Passer chaque escalope dans farine, œuf battu puis chapelure en pressant légèrement pour une panure uniforme.',
  'Frire par petites quantités jusqu’à croûte dorée et poulet à 74 °C à cœur, puis égoutter sur une grille.',
  '{{variantAction}}',
  'Ouvrir les pitas et ajouter schnitzel, cornichon et garniture {{variant}} juste avant de servir.',
]

const mixedGrillSteps: readonly string[] = [
  'Parer séparément cœurs, foies et poulet avec du matériel propre, puis tailler toutes les pièces à taille régulière.',
  'Faire dorer l’oignon dans l’huile, ajouter cumin et curcuma puis le réserver sans le laisser brûler.',
  'Saisir d’abord cœurs et poulet, ajouter les foies plus tard et cuire chaque abat jusqu’à température sûre.',
  '{{variantAction}}',
  'Réunir viande, oignon et garniture {{variant}}, vérifier la cuisson puis servir immédiatement dans les pitas.',
]

const shawarmaSteps: readonly string[] = [
  'Mélanger huile, cumin, coriandre, curcuma et oignon, puis enrober le poulet et le laisser mariner au froid deux heures.',
  'Rôtir le poulet en couches serrées à forte chaleur jusqu’à 74 °C à cœur et bords franchement colorés.',
  'Laisser reposer cinq minutes, trancher finement puis remettre brièvement sous le gril pour obtenir des pointes croustillantes.',
  '{{variantAction}}',
  'Dresser shawarma, pita, tahini et garniture {{variant}} en éléments distincts puis servir très chaud.',
]

const couscousSteps: readonly string[] = [
  'Faire revenir oignon et légumes, verser le bouillon puis mijoter jusqu’à légumes tendres en gardant leur forme.',
  'Humidifier la semoule, la cuire à la vapeur puis l’égrainer avec un peu d’huile sans former de blocs.',
  '{{variantAction}}',
  'Achever la cuisson sûre de la garniture {{variant}} dans ou à côté du bouillon selon sa nature.',
  'Dresser la semoule aérée, répartir légumes et garniture, puis servir le bouillon brûlant séparément.',
]

const maqlubaSteps: readonly string[] = [
  'Rincer le riz, le laisser tremper brièvement puis frire ou rôtir aubergine et chou-fleur jusqu’à coloration.',
  'Chemiser le fond de la marmite et disposer légumes en couches régulières afin que le démoulage reste stable.',
  '{{variantAction}}',
  'Ajouter la garniture {{variant}}, couvrir de riz assaisonné puis verser le bouillon mesuré sans déplacer les couches.',
  'Cuire couvert, laisser reposer quinze minutes puis renverser d’un geste sûr sur un grand plat et servir chaud.',
]

const mujaddaraSteps: readonly string[] = [
  'Cuire les lentilles dans le bouillon jusqu’à mi-tendreté, puis ajouter le riz rincé, cumin, cannelle et sel.',
  'Couvrir et poursuivre à feu doux jusqu’à absorption, puis laisser reposer dix minutes avant d’aérer délicatement.',
  'Émincer les oignons et les frire lentement dans l’huile jusqu’à brun doré sans goût brûlé.',
  '{{variantAction}}',
  'Dresser lentilles et riz, couvrir d’oignons et de garniture {{variant}}, puis vérifier l’assaisonnement.',
]

const stuffedVegetableSteps: readonly string[] = [
  'Découper les chapeaux des poivrons, retirer graines et membranes puis les rincer et les égoutter retournés.',
  'Faire revenir oignon, ajouter riz, herbes, cannelle et une partie de la tomate puis laisser la farce tiédir.',
  '{{variantAction}}',
  'Mélanger la garniture {{variant}} à la farce, remplir les légumes sans tasser et les ranger debout dans la sauce.',
  'Mijoter couvert jusqu’à légumes tendres, riz cuit et protéines sûres, puis laisser reposer dix minutes.',
]

const ptitimLunchSteps: readonly string[] = [
  'Faire suer oignon et ail dans l’huile, ajouter les ptitim puis les torréfier jusqu’à légère coloration.',
  'Ajouter tomate et cumin, verser le bouillon mesuré puis cuire couvert jusqu’à absorption presque complète.',
  '{{variantAction}}',
  'Réunir les ptitim et la garniture {{variant}}, puis achever la cuisson à feu doux sans écraser les petites pâtes.',
  'Laisser reposer cinq minutes, aérer à la fourchette, ajouter la coriandre et servir chaud.',
]

const fishStewSteps: readonly string[] = [
  'Éponger et portionner le poisson, le conserver au froid puis préparer tous les légumes et aromates de la sauce.',
  'Faire revenir ail et épices dans l’huile, ajouter les tomates puis réduire jusqu’à sauce concentrée mais encore fluide.',
  '{{variantAction}}',
  'Ajouter la garniture {{variant}}, déposer le poisson et le pocher doucement jusqu’à chair opaque et température sûre.',
  'Rectifier sel, piment et citron sans briser les morceaux, puis servir immédiatement avec la sauce brûlante.',
]

const kubehSteps: readonly string[] = [
  'Pétrir la semoule avec de l’eau salée jusqu’à pâte malléable, puis la couvrir pendant la préparation de la farce.',
  'Cuire le bœuf avec l’oignon, l’égoutter et le refroidir avant de former des boulettes bien fermées et sans fissures.',
  'Faire mijoter betterave, céleri, bouillon et citron jusqu’à obtenir une soupe équilibrée entre douceur et acidité.',
  '{{variantAction}}',
  'Pocher les kubeh et la garniture {{variant}} à léger frémissement jusqu’à enveloppe cuite, puis servir sans remuer brutalement.',
]

const yemeniteSoupSteps: readonly string[] = [
  'Faire suer oignon, carotte, céleri et ail dans l’huile, puis ajouter le hawaij et le chauffer sans le brûler.',
  'Verser le bouillon, ajouter les pommes de terre et porter à frémissement en écumant si nécessaire.',
  '{{variantAction}}',
  'Ajouter la garniture {{variant}} et mijoter jusqu’à ce que légumes et protéines soient entièrement cuits.',
  'Goûter, ajuster sel et épices puis servir très chaud avec les herbes ajoutées au dernier moment.',
]

const tbitSteps: readonly string[] = [
  'Rincer le riz jusqu’à eau claire, puis faire revenir oignon, tomate, cardamome et cannelle dans l’huile.',
  'Assaisonner le poulet à l’intérieur et à l’extérieur, puis le farcir d’une partie du riz sans trop tasser.',
  'Disposer le reste du riz autour du poulet, verser le bouillon mesuré et fermer hermétiquement la marmite.',
  '{{variantAction}}',
  'Cuire très lentement avec la garniture {{variant}}, vérifier poulet à 74 °C et riz tendre puis laisser reposer vingt minutes.',
]

const freekehSteps: readonly string[] = [
  'Rincer le freekeh, le cuire dans une eau frémissante jusqu’à grain tendre puis l’égoutter très soigneusement.',
  'Étaler le grain pour le refroidir pendant l’attente prévue, puis tailler concombre, tomate et oignon.',
  'Émulsionner huile et citron, ciseler persil et menthe puis assaisonner le freekeh refroidi.',
  '{{variantAction}}',
  'Ajouter légumes et garniture {{variant}}, mélanger délicatement, goûter puis servir sans attente prolongée.',
]

const musakhanSteps: readonly string[] = [
  'Assaisonner le poulet avec quatre-épices, sel et une partie du sumac, puis le rôtir jusqu’à 74 °C à cœur.',
  'Émincer les oignons et les confire lentement dans l’huile d’olive sans les rendre croustillants.',
  'Mélanger oignons et reste de sumac, puis en imbiber le pain taboun sans le détremper complètement.',
  '{{variantAction}}',
  'Déposer poulet et garniture {{variant}} sur le pain, parsemer les pignons puis réchauffer brièvement avant de servir.',
]

const arayesSteps: readonly string[] = [
  'Mélanger bœuf, oignon, persil, épices et sel sans travailler excessivement la farce.',
  'Ouvrir les pitas en poches, répartir une couche mince de farce jusqu’aux bords puis huiler légèrement l’extérieur.',
  'Griller à chaleur modérée sur toutes les faces jusqu’à pain croustillant et bœuf entièrement cuit au centre.',
  '{{variantAction}}',
  'Laisser reposer trois minutes puis servir les arayes avec tahini et garniture {{variant}} préparée séparément.',
]

const ethiopianStewSteps: readonly string[] = [
  'Rincer les lentilles rouges, puis hacher très finement oignon, ail et gingembre en gardant chaque élément séparé.',
  'Cuire longuement l’oignon presque à sec, ajouter huile, berbéré, ail et gingembre puis remuer sans brûler les épices.',
  'Ajouter tomate, lentilles et eau mesurée, puis mijoter jusqu’à texture épaisse et lentilles entièrement tendres.',
  '{{variantAction}}',
  'Incorporer la garniture {{variant}}, ajuster sel et consistance puis servir chaud avec l’injera de teff.',
]

const baseVegetables = ingredients(
  ['oignon jaune', 220, 'g'], ['ail', 18, 'g'], ['huile d’olive', 55, 'ml'], ['jus de citron', 45, 'ml'],
  ['cumin moulu', 6, 'g'], ['paprika doux', 6, 'g'], ['persil frais', 35, 'g'], ['sel fin', 8, 'g'],
)

const baseSalad = ingredients(
  ['concombre', 420, 'g'], ['tomates', 420, 'g'], ['oignon rouge', 120, 'g'], ['huile d’olive', 65, 'ml'],
  ['jus de citron', 55, 'ml'], ['persil frais', 45, 'g'], ['menthe fraîche', 20, 'g'], ['sel fin', 8, 'g'],
)

const baseBread = ingredients(
  ['farine de blé', 620, 'g'], ['eau tiède', 360, 'ml'], ['levure boulangère', 8, 'g'], ['huile d’olive', 45, 'ml'],
  ['sucre', 18, 'g'], ['sel fin', 10, 'g'],
)

const basePlate = ingredients(
  ['tomates', 320, 'g'], ['concombre', 320, 'g'], ['huile d’olive', 55, 'ml'], ['jus de citron', 45, 'ml'],
  ['persil frais', 35, 'g'], ['pita de blé', 4, 'pièces'], ['sel fin', 8, 'g'],
)

const baseGrain = ingredients(
  ['oignon jaune', 260, 'g'], ['ail', 18, 'g'], ['tomates concassées', 360, 'g'], ['huile d’olive', 65, 'ml'],
  ['bouillon de légumes', 900, 'ml'], ['cumin moulu', 6, 'g'], ['coriandre fraîche', 40, 'g'], ['sel fin', 9, 'g'],
)

const baseSoup = ingredients(
  ['oignon jaune', 260, 'g'], ['carotte', 320, 'g'], ['céleri branche', 180, 'g'], ['ail', 20, 'g'],
  ['huile d’olive', 55, 'ml'], ['bouillon de légumes', 1400, 'ml'], ['cumin moulu', 6, 'g'], ['sel fin', 10, 'g'],
)

const breakfastFamilies: readonly IsraeliFamily[] = [
  family({
    key: 'breakfast-shakshuka', title: 'Shakshuka du matin', nativeTitle: 'שקשוקה של בוקר', romanizedTitle: 'Shakshuka shel boker',
    description: 'Des œufs cuisent doucement dans une sauce de tomate, poivron, ail et épices, servis dès que les blancs sont pris et les jaunes encore souples.',
    culturalNote: 'La shakshuka est issue d’Afrique du Nord et s’est largement diffusée en Israël avec les migrations juives maghrébines; elle appartient aussi à un espace culinaire régional partagé.',
    category: 'Œufs et tomates', mealType: 'breakfast', region: 'Diffusion nationale', style: 'Héritage nord-africain en Israël',
    baseIngredients: [...baseVegetables, ...ingredients(['poivrons rouges', 240, 'g'], ['œufs', 8, 'pièces'], ['tomates concassées', 720, 'g'])], steps: shakshukaSteps, variants: vegetableVariants,
    prepTime: 20, cookTime: 30, baseCalories: 255, baseProtein: 12, batchable: false, bentoSafe: false,
    photoQueries: ['Israeli shakshuka eggs tomato', 'שקשוקה ישראלית', 'Shakshuka breakfast Israel cuisine'],
  }),
  family({
    key: 'breakfast-salad', title: 'Salade hachée du petit-déjeuner', nativeTitle: 'סלט קצוץ לארוחת בוקר', romanizedTitle: 'Salat katzutz learuhat boker',
    description: 'Tomate et concombre sont taillés en petits dés, relevés de citron, huile d’olive et herbes pour une assiette fraîche servie au petit-déjeuner.',
    culturalNote: 'Souvent appelée salade israélienne dans ce contexte, cette préparation s’inscrit dans les salades paysannes palestiniennes et levantines; son histoire partagée doit rester explicite.',
    category: 'Salades fraîches', mealType: 'breakfast', region: 'Levant', style: 'Tradition palestinienne et levantine partagée', role: 'Repas complet',
    baseIngredients: baseSalad, steps: coldSteps, variants: breakfastProteinVariants, prepTime: 22, cookTime: 8, baseCalories: 190, baseProtein: 5, batchable: false,
    photoQueries: ['Israeli chopped salad breakfast', 'סלט ישראלי קצוץ', 'Tomato cucumber salad Israel breakfast'],
  }),
  family({
    key: 'breakfast-jachnun', title: 'Jachnun du samedi matin', nativeTitle: 'ג׳חנון של שבת בבוקר', romanizedTitle: 'Jachnun shel Shabbat baboker',
    description: 'Une pâte finement étirée, roulée et longuement cuite à basse température devient brune et fondante, puis se sert avec tomate, œuf et zhug.',
    culturalNote: 'Le jachnun est une spécialité des Juifs yéménites, apportée en Israël avec cette communauté; sa cuisson nocturne et son service du shabbat viennent de cet héritage précis.',
    category: 'Pains yéménites cuits lentement', mealType: 'breakfast', region: 'Communautés yéménites', style: 'Cuisine juive yéménite en Israël',
    baseIngredients: [...baseBread, ...ingredients(['beurre clarifié', 180, 'g'], ['œufs', 4, 'pièces'])], steps: jachnunSteps, variants: yemeniteServingVariants,
    prepTime: 55, cookTime: 600, waitTime: 90, baseCalories: 430, baseProtein: 11, difficulty: 'Intermédiaire', bentoSafe: false,
    photoQueries: ['Jachnun Yemenite Jewish bread Israel', 'ג׳חנון שבת', 'Jachnun eggs tomato zhug'],
  }),
  family({
    key: 'breakfast-malawach', title: 'Malawach poêlé', nativeTitle: 'מלאווח במחבת', romanizedTitle: 'Malawach bemahavat',
    description: 'Des disques de pâte feuilletée sont cuits à la poêle jusqu’à devenir croustillants dehors et souples dedans, puis servis avec des garnitures fraîches.',
    culturalNote: 'Le malawach appartient à la cuisine juive yéménite et s’est installé dans le quotidien israélien grâce aux familles venues du Yémen; ce contexte est distinct d’une invention moderne.',
    category: 'Galettes feuilletées yéménites', mealType: 'breakfast', region: 'Communautés yéménites', style: 'Cuisine juive yéménite en Israël',
    baseIngredients: [...baseBread, ...ingredients(['beurre clarifié', 200, 'g'])], steps: malawachSteps, variants: yemeniteServingVariants,
    prepTime: 50, cookTime: 25, waitTime: 120, baseCalories: 410, baseProtein: 8, difficulty: 'Intermédiaire',
    photoQueries: ['Malawach Yemenite flatbread Israel', 'מלאווח ישראלי', 'Malawach tomato zhug egg'],
  }),
  family({
    key: 'breakfast-bourekas', title: 'Bourekas du matin', nativeTitle: 'בורקס לארוחת בוקר', romanizedTitle: 'Burekas learuhat boker',
    description: 'Une pâte croustillante enveloppe une garniture salée avant une cuisson dorée au four, avec salade, œuf et condiments servis à côté.',
    culturalNote: 'Les bourekas israéliens prolongent les traditions ottomanes, séfarades et balkaniques du börek; leurs formes et garnitures racontent ces migrations plutôt qu’une origine unique.',
    category: 'Feuilletés salés', mealType: 'breakfast', region: 'Villes et boulangeries du pays', style: 'Héritages ottoman, séfarade et balkanique',
    baseIngredients: [...baseBread, ...ingredients(['œufs', 2, 'pièces'], ['graines de sésame', 45, 'g'])], steps: bourekasSteps, variants: breadVariants,
    prepTime: 45, cookTime: 30, waitTime: 60, baseCalories: 370, baseProtein: 10, difficulty: 'Intermédiaire',
    photoQueries: ['Israeli bourekas pastry', 'בורקס גבינה ישראלי', 'Bourekas breakfast Israel bakery'],
  }),
  family({
    key: 'breakfast-sabich', title: 'Assiette sabich du matin', nativeTitle: 'צלחת סביח של בוקר', romanizedTitle: 'Tzalachat sabich shel boker',
    description: 'Aubergine frite, œuf dur, salade, tahini et amba sont assemblés dans une assiette matinale inspirée du sandwich devenu emblématique des rues israéliennes.',
    culturalNote: 'Le sabich est lié aux petits-déjeuners du shabbat des Juifs irakiens et à leur installation en Israël; sa forme en pita s’est développée localement, sur un socle irakien clairement reconnu.',
    category: 'Aubergines et œufs', mealType: 'breakfast', region: 'Ramat Gan et diffusion nationale', style: 'Cuisine juive irakienne en Israël',
    baseIngredients: [...basePlate, ...ingredients(['aubergines', 620, 'g'], ['œufs', 8, 'pièces'], ['amba', 100, 'g'], ['tahini', 120, 'g'])], steps: sabichSteps, variants: vegetableVariants,
    prepTime: 35, cookTime: 35, baseCalories: 420, baseProtein: 14, bentoSafe: false,
    photoQueries: ['Sabich Israeli eggplant egg', 'סביח ישראלי', 'Sabich plate pita amba tahini'],
  }),
  family({
    key: 'breakfast-msabbaha', title: 'Msabbaha chaude', nativeTitle: 'מסבחה חמה', romanizedTitle: 'Masabaha hama',
    description: 'Des pois chiches très tendres et encore chauds sont mêlés à une sauce de tahini, citron et ail, avec quelques grains gardés entiers pour la texture.',
    culturalNote: 'Houmous et msabbaha sont des préparations arabes levantines anciennes, cuisinées par Palestiniens et autres communautés de la région; leur consommation en Israël ne leur donne pas une origine exclusive.',
    category: 'Pois chiches et tahini', mealType: 'breakfast', region: 'Levant', style: 'Cuisine arabe levantine partagée',
    baseIngredients: ingredients(['pois chiches secs', 420, 'g'], ['tahini', 220, 'g'], ['jus de citron', 90, 'ml'], ['ail', 18, 'g'], ['cumin moulu', 6, 'g'], ['huile d’olive', 65, 'ml'], ['eau glacée', 160, 'ml'], ['sel fin', 9, 'g']),
    steps: msabbahaSteps, variants: vegetableVariants, prepTime: 25, cookTime: 90, waitTime: 720, baseCalories: 410, baseProtein: 18, bentoSafe: false,
    photoQueries: ['Msabbaha warm hummus Israel', 'מסבחה חמה חומוס', 'Masabacha chickpeas tahini'],
  }),
  family({
    key: 'breakfast-labneh', title: 'Assiette de labneh', nativeTitle: 'צלחת לבנה', romanizedTitle: 'Tzalachat labaneh',
    description: 'Le yaourt égoutté devient un labneh dense et acidulé, étalé avec huile d’olive, herbes, légumes frais et pain pour composer un petit-déjeuner.',
    culturalNote: 'Le labneh relève des traditions laitières arabes et levantines, notamment palestiniennes, libanaises, syriennes et jordaniennes; il est aussi très présent dans les tables israéliennes.',
    category: 'Produits laitiers égouttés', mealType: 'breakfast', region: 'Levant', style: 'Cuisine arabe levantine partagée',
    baseIngredients: ingredients(['yaourt entier', 900, 'g'], ['sel fin', 9, 'g'], ['huile d’olive', 70, 'ml'], ['concombre', 320, 'g'], ['tomates', 320, 'g'], ['pita de blé', 4, 'pièces'], ['menthe fraîche', 25, 'g']),
    steps: labnehSteps, variants: vegetableVariants, prepTime: 25, cookTime: 5, waitTime: 720, baseCalories: 310, baseProtein: 14, bentoSafe: false,
    photoQueries: ['Labneh plate Israel breakfast', 'צלחת לבנה זעתר', 'Labneh olive oil vegetables pita'],
  }),
  family({
    key: 'breakfast-cottage', title: 'Cottage cheese et légumes', nativeTitle: 'קוטג׳ וירקות', romanizedTitle: 'Koteg veyerakot',
    description: 'Du cottage cheese crémeux est servi avec une salade croquante, du pain et une garniture distincte pour un petit-déjeuner rapide et riche en protéines.',
    culturalNote: 'Le cottage cheese est devenu un produit quotidien en Israël au XXe siècle, au sein d’un petit-déjeuner laitier moderne; le fromage lui-même possède une histoire internationale plus vaste.',
    category: 'Petits-déjeuners laitiers', mealType: 'breakfast', region: 'Diffusion nationale', style: 'Cuisine domestique israélienne moderne',
    baseIngredients: ingredients(['cottage cheese', 600, 'g'], ['tomates', 320, 'g'], ['concombre', 320, 'g'], ['pain complet de blé', 320, 'g'], ['huile d’olive', 45, 'ml'], ['jus de citron', 35, 'ml'], ['ciboule', 35, 'g'], ['sel fin', 6, 'g']),
    steps: composedPlateSteps, variants: cottageVariants, prepTime: 20, cookTime: 5, baseCalories: 300, baseProtein: 22, batchable: false,
    photoQueries: ['Israeli cottage cheese breakfast vegetables', 'קוטג׳ וירקות ארוחת בוקר', 'Cottage cheese Israeli breakfast plate'],
  }),
  family({
    key: 'breakfast-kubaneh', title: 'Kubaneh lentement cuit', nativeTitle: 'קובנה בבישול ארוך', romanizedTitle: 'Kubaneh bevishul aroch',
    description: 'Des boules de pâte beurrée cuisent très lentement en cocotte jusqu’à une croûte brune et une mie filante, servies chaudes au petit-déjeuner.',
    culturalNote: 'La kubaneh vient de la tradition juive yéménite du shabbat; les familles yéménites l’ont ancrée en Israël sans effacer ses racines et ses techniques propres.',
    category: 'Pains yéménites du shabbat', mealType: 'breakfast', region: 'Communautés yéménites', style: 'Cuisine juive yéménite en Israël',
    baseIngredients: [...baseBread, ...ingredients(['beurre', 200, 'g'], ['œufs', 4, 'pièces'])], steps: kubanehSteps, variants: breadVariants,
    prepTime: 55, cookTime: 540, waitTime: 100, baseCalories: 430, baseProtein: 10, difficulty: 'Intermédiaire',
    photoQueries: ['Kubaneh Yemenite Jewish bread', 'קובנה תימנית', 'Kubaneh Shabbat bread Israel'],
  }),
  family({
    key: 'breakfast-lahoh', title: 'Lahoh aux mille pores', nativeTitle: 'לחוח תימני', romanizedTitle: 'Lahoh teimani',
    description: 'Une pâte fermentée est versée sur une poêle et cuite d’un seul côté, produisant une galette souple constellée de petites alvéoles.',
    culturalNote: 'Le lahoh est partagé entre le Yémen, la Somalie et Djibouti; en Israël, il est surtout transmis par les communautés juives yéménites et doit être présenté dans ce parcours régional.',
    category: 'Crêpes fermentées', mealType: 'breakfast', region: 'Communautés yéménites', style: 'Traditions de la mer Rouge en Israël',
    baseIngredients: ingredients(['farine de blé', 480, 'g'], ['farine de sorgho', 160, 'g'], ['eau tiède', 900, 'ml'], ['levure boulangère', 7, 'g'], ['sucre', 12, 'g'], ['sel fin', 10, 'g'], ['huile neutre', 30, 'ml']),
    steps: lahohSteps, variants: yemeniteServingVariants, prepTime: 25, cookTime: 25, waitTime: 90, baseCalories: 260, baseProtein: 7,
    photoQueries: ['Lahoh Yemenite pancake Israel', 'לחוח תימני מחבת', 'Lahoh spongy flatbread'],
  }),
  family({
    key: 'breakfast-jerusalem-kaak', title: 'Ka’ak de Jérusalem garni', nativeTitle: 'כעך ירושלמי ממולא', romanizedTitle: 'Kaak Yerushalmi memule',
    description: 'Le long pain ovale couvert de sésame est ouvert et garni au petit-déjeuner, tout en conservant sa croûte fine et sa mie légère.',
    culturalNote: 'Le ka’ak al-Quds est d’abord une tradition boulangère palestinienne de Jérusalem, aujourd’hui familière à tous dans la ville; cette origine palestinienne est essentielle à son histoire.',
    category: 'Pains de Jérusalem', mealType: 'breakfast', region: 'Jérusalem', style: 'Tradition boulangère palestinienne de Jérusalem',
    baseIngredients: [...baseBread, ...ingredients(['graines de sésame', 120, 'g'])], steps: kaakSteps, variants: breakfastProteinVariants,
    prepTime: 40, cookTime: 22, waitTime: 80, baseCalories: 330, baseProtein: 9,
    photoQueries: ['Jerusalem sesame bread kaak', 'כעך ירושלמי שומשום', 'Palestinian Jerusalem kaak bread'],
  }),
  family({
    key: 'breakfast-kuku-sabzi', title: 'Kuku sabzi aux herbes', nativeTitle: 'קוקו סבזי עם עשבי תיבול', romanizedTitle: 'Kuku sabzi im isvei tibul',
    description: 'Une grande quantité d’herbes hachées est liée par juste assez d’œuf, puis cuite doucement pour une omelette épaisse, verte et parfumée.',
    culturalNote: 'Le kuku sabzi est un plat iranien, conservé notamment par les Juifs persans installés en Israël; il faut donc le relier à cette communauté et non le rebaptiser invention israélienne.',
    category: 'Omelettes aux herbes', mealType: 'breakfast', region: 'Communautés juives persanes', style: 'Cuisine juive persane en Israël',
    baseIngredients: ingredients(['œufs', 10, 'pièces'], ['persil frais', 150, 'g'], ['coriandre fraîche', 120, 'g'], ['aneth frais', 100, 'g'], ['ciboule', 100, 'g'], ['huile d’olive', 55, 'ml'], ['curcuma', 4, 'g'], ['sel fin', 8, 'g']),
    steps: kukuSteps, variants: vegetableVariants, prepTime: 30, cookTime: 25, baseCalories: 285, baseProtein: 15,
    photoQueries: ['Kuku sabzi Persian Jewish Israel', 'קוקו סבזי', 'Persian herb frittata kuku sabzi'],
  }),
  family({
    key: 'breakfast-ful', title: 'Ful chaud du matin', nativeTitle: 'פול חם של בוקר', romanizedTitle: 'Ful ham shel boker',
    description: 'Des fèves longuement cuites sont écrasées grossièrement avec citron, cumin et huile d’olive, puis servies chaudes avec pain et garnitures.',
    culturalNote: 'Le ful medames est enraciné en Égypte et largement partagé dans les cuisines arabes du Levant; sa présence en Israël reflète ce voisinage et plusieurs circulations communautaires.',
    category: 'Fèves mijotées', mealType: 'breakfast', region: 'Levant et communautés venues d’Égypte', style: 'Cuisine arabe régionale partagée',
    baseIngredients: ingredients(['fèves sèches', 480, 'g'], ['ail', 20, 'g'], ['jus de citron', 90, 'ml'], ['huile d’olive', 80, 'ml'], ['cumin moulu', 8, 'g'], ['tomates', 300, 'g'], ['persil frais', 45, 'g'], ['sel fin', 9, 'g']),
    steps: fulSteps, variants: fulVariants, prepTime: 25, cookTime: 120, waitTime: 720, baseCalories: 390, baseProtein: 21, bentoSafe: false,
    photoQueries: ['Ful medames breakfast Israel', 'פול חם ארוחת בוקר', 'Fava bean ful Levant breakfast'],
  }),
  family({
    key: 'breakfast-eggplant-tahini', title: 'Aubergine et tahini du matin', nativeTitle: 'חציל וטחינה של בוקר', romanizedTitle: 'Chatzil utehina shel boker',
    description: 'L’aubergine rôtie et fumée est ouverte puis nappée de tahini citronné, de légumes et d’herbes pour une assiette matinale savoureuse.',
    culturalNote: 'L’association aubergine-tahini traverse les cuisines palestinienne, arabe levantine, séfarade et mizrahi; elle est courante en Israël sans appartenir exclusivement à une seule nation.',
    category: 'Aubergines rôties', mealType: 'breakfast', region: 'Levant', style: 'Traditions levantines partagées',
    baseIngredients: ingredients(['aubergines', 760, 'g'], ['tahini', 180, 'g'], ['eau froide', 120, 'ml'], ['jus de citron', 75, 'ml'], ['ail', 16, 'g'], ['huile d’olive', 65, 'ml'], ['tomates', 280, 'g'], ['persil frais', 40, 'g'], ['sel fin', 8, 'g']),
    steps: eggplantTahiniSteps, variants: savoryGarnishVariants, prepTime: 25, cookTime: 40, waitTime: 15, baseCalories: 350, baseProtein: 10, bentoSafe: false,
    photoQueries: ['Roasted eggplant tahini Israel breakfast', 'חציל קלוי עם טחינה', 'Eggplant tahini Levant plate'],
  }),
  family({
    key: 'breakfast-challah-toast', title: 'Pain perdu de hallah', nativeTitle: 'פרנץ׳ טוסט מחלה', romanizedTitle: 'French toast mehallah',
    description: 'Des tranches de hallah rassise absorbent un appareil léger aux œufs avant d’être dorées à la poêle et servies avec des fruits ou garnitures.',
    culturalNote: 'La hallah est un pain rituel juif aux formes multiples, particulièrement associé ici aux traditions ashkénazes; son emploi en pain perdu est une adaptation domestique contemporaine.',
    category: 'Pains perdus', mealType: 'breakfast', region: 'Foyers urbains', style: 'Cuisine juive ashkénaze et adaptation moderne',
    baseIngredients: ingredients(['hallah de blé rassise', 520, 'g'], ['œufs', 6, 'pièces'], ['lait', 420, 'ml'], ['sucre', 55, 'g'], ['beurre', 55, 'g'], ['cannelle moulue', 4, 'g'], ['sel fin', 3, 'g']),
    steps: frenchToastSteps, variants: fruitVariants, prepTime: 20, cookTime: 22, baseCalories: 360, baseProtein: 12, batchable: false,
    photoQueries: ['Challah French toast Israeli breakfast', 'פרנץ׳ טוסט חלה', 'Challah bread French toast fruit'],
  }),
  family({
    key: 'breakfast-granola', title: 'Yaourt et granola du matin', nativeTitle: 'יוגורט וגרנולה של בוקר', romanizedTitle: 'Yogurt vegranola shel boker',
    description: 'Un granola croustillant d’avoine, graines et noix est servi sur du yaourt avec un fruit préparé séparément pour préserver les contrastes.',
    culturalNote: 'Muesli et granola ont des origines européennes et nord-américaines; leur place dans les buffets et foyers israéliens relève d’un petit-déjeuner moderne, pas d’une tradition antique locale.',
    category: 'Céréales et yaourt', mealType: 'breakfast', region: 'Diffusion nationale', style: 'Petit-déjeuner israélien contemporain',
    baseIngredients: ingredients(['flocons d’avoine', 360, 'g'], ['yaourt entier', 720, 'g'], ['amandes', 100, 'g'], ['graines de tournesol', 70, 'g'], ['miel', 80, 'g'], ['huile d’olive', 35, 'ml'], ['eau', 15, 'ml'], ['cannelle moulue', 4, 'g'], ['sel fin', 2, 'g']),
    steps: granolaSteps, variants: fruitVariants, prepTime: 20, cookTime: 28, waitTime: 20, baseCalories: 360, baseProtein: 13,
    photoQueries: ['Israeli breakfast granola yogurt fruit', 'יוגורט גרנולה פירות', 'Granola yogurt Israeli breakfast buffet'],
  }),
  family({
    key: 'breakfast-ptitim', title: 'Ptitim salés aux œufs', nativeTitle: 'פתיתים מלוחים עם ביצים', romanizedTitle: 'Ptitim meluhim im beitzim',
    description: 'Les petites pâtes grillées sont cuites jusqu’à tendreté, puis associées aux œufs et à une garniture salée pour un petit-déjeuner chaud et nourrissant.',
    culturalNote: 'Les ptitim ont été mis au point en Israël dans les années 1950, en période d’austérité alimentaire, comme substitut au riz; leur service au petit-déjeuner est une proposition domestique moderne.',
    category: 'Petites pâtes grillées', mealType: 'breakfast', region: 'Diffusion nationale', style: 'Cuisine israélienne moderne',
    baseIngredients: ingredients(['ptitim', 420, 'g'], ['œufs', 8, 'pièces'], ['oignon jaune', 220, 'g'], ['huile d’olive', 55, 'ml'], ['bouillon de légumes', 850, 'ml'], ['persil frais', 35, 'g'], ['paprika doux', 5, 'g'], ['sel fin', 8, 'g']),
    steps: ptitimEggSteps, variants: vegetableVariants, prepTime: 20, cookTime: 30, baseCalories: 390, baseProtein: 16,
    photoQueries: ['Israeli ptitim eggs breakfast', 'פתיתים עם ביצים', 'Ptitim Israeli couscous vegetables'],
  }),
  family({
    key: 'breakfast-semolina', title: 'Bouillie de semoule', nativeTitle: 'דייסת סולת', romanizedTitle: 'Daisat solet',
    description: 'La semoule fine cuit lentement dans le lait jusqu’à devenir onctueuse, puis reçoit une garniture fruitée et parfumée préparée avec précision.',
    culturalNote: 'Les bouillies de semoule existent dans de nombreuses cuisines d’Europe, du Moyen-Orient et d’Afrique du Nord; en Israël, elles reflètent surtout des transmissions familiales diasporiques.',
    category: 'Bouillies de céréales', mealType: 'breakfast', region: 'Foyers du pays', style: 'Héritages diasporiques partagés',
    baseIngredients: ingredients(['semoule fine de blé', 240, 'g'], ['lait', 1000, 'ml'], ['sucre', 65, 'g'], ['beurre', 35, 'g'], ['cannelle moulue', 4, 'g'], ['zeste de citron', 8, 'g'], ['sel fin', 3, 'g']),
    steps: semolinaSteps, variants: fruitVariants, prepTime: 15, cookTime: 25, baseCalories: 300, baseProtein: 10, bentoSafe: false,
    photoQueries: ['Israeli semolina porridge breakfast', 'דייסת סולת חלב', 'Semolina milk porridge Middle East'],
  }),
  family({
    key: 'breakfast-avocado', title: 'Tartine d’avocat du matin', nativeTitle: 'לחם עם אבוקדו של בוקר', romanizedTitle: 'Lehem im avokado shel boker',
    description: 'Du pain grillé reçoit une purée d’avocat citronnée, des légumes et une garniture distincte pour une assiette simple à préparer au dernier moment.',
    culturalNote: 'L’avocat est cultivé en Israël depuis le XXe siècle, mais la tartine d’avocat est un format international contemporain; elle figure ici comme usage quotidien plutôt que patrimoine ancien.',
    category: 'Tartines contemporaines', mealType: 'breakfast', region: 'Diffusion nationale', style: 'Cuisine israélienne contemporaine',
    baseIngredients: ingredients(['pain complet de blé', 420, 'g'], ['avocats', 4, 'pièces'], ['jus de citron', 55, 'ml'], ['huile d’olive', 35, 'ml'], ['tomates cerises', 280, 'g'], ['ciboule', 35, 'g'], ['sel fin', 7, 'g']),
    steps: avocadoToastSteps, variants: avocadoToastVariants, prepTime: 20, cookTime: 8, baseCalories: 350, baseProtein: 9, batchable: false,
    photoQueries: ['Avocado toast Israeli breakfast', 'לחם אבוקדו ארוחת בוקר', 'Israeli avocado bread vegetables'],
  }),
]

const lunchFamilies: readonly IsraeliFamily[] = [
  family({
    key: 'lunch-falafel', title: 'Pita de falafel', nativeTitle: 'פיתה עם פלאפל', romanizedTitle: 'Pita im falafel',
    description: 'Des boulettes de pois chiches aux herbes sont frites jusqu’à cœur cuit, puis glissées dans une pita avec salade, tahini et pickles.',
    culturalNote: 'Le falafel est généralement rattaché à l’Égypte avant sa diffusion levantine; Palestiniens et autres Arabes en ont une longue tradition, puis il a été adopté comme symbole populaire en Israël.',
    category: 'Sandwichs de rue', mealType: 'lunch', region: 'Levant', style: 'Cuisine de rue levantine partagée',
    baseIngredients: ingredients(['pois chiches secs', 460, 'g'], ['oignon jaune', 180, 'g'], ['ail', 20, 'g'], ['coriandre fraîche', 70, 'g'], ['cumin moulu', 8, 'g'], ['pita de blé', 8, 'pièces'], ['tahini', 160, 'g'], ['tomates', 320, 'g'], ['concombre', 280, 'g'], ['sel fin', 9, 'g'], ['huile de friture', 700, 'ml']),
    steps: falafelSteps, variants: vegetableVariants, prepTime: 35, cookTime: 30, waitTime: 720, baseCalories: 520, baseProtein: 18, difficulty: 'Intermédiaire',
    photoQueries: ['Falafel pita Israel street food', 'פיתה פלאפל טחינה', 'Falafel sandwich Levant'],
  }),
  family({
    key: 'lunch-sabich', title: 'Pita sabich', nativeTitle: 'פיתה סביח', romanizedTitle: 'Pita sabich',
    description: 'La pita accueille aubergine frite, œuf, salade, tahini et amba dans un assemblage généreux où chaque élément reste identifiable.',
    culturalNote: 'Le sabich transpose en sandwich le petit-déjeuner du shabbat des Juifs irakiens installés en Israël; ses racines communautaires irakiennes sont indissociables de sa forme de rue locale.',
    category: 'Sandwichs à l’aubergine', mealType: 'lunch', region: 'Ramat Gan et diffusion nationale', style: 'Cuisine juive irakienne en Israël',
    baseIngredients: ingredients(['pita de blé', 8, 'pièces'], ['aubergines', 720, 'g'], ['œufs', 8, 'pièces'], ['tahini', 160, 'g'], ['amba', 120, 'g'], ['tomates', 320, 'g'], ['concombre', 260, 'g'], ['sel fin', 9, 'g'], ['huile de friture', 700, 'ml']),
    steps: sabichSteps, variants: vegetableVariants, prepTime: 35, cookTime: 35, baseCalories: 560, baseProtein: 18, bentoSafe: false,
    photoQueries: ['Sabich pita Israel street food', 'פיתה סביח עמבה', 'Sabich eggplant egg sandwich'],
  }),
  family({
    key: 'lunch-hummus', title: 'Assiette de houmous', nativeTitle: 'צלחת חומוס', romanizedTitle: 'Tzalachat hummus',
    description: 'Les pois chiches très tendres sont mixés avec tahini, citron et ail, dressés encore tièdes puis complétés d’une garniture cuisinée.',
    culturalNote: 'Le houmous est une préparation arabe levantine partagée, particulièrement importante dans la cuisine palestinienne; sa popularité en Israël ne justifie aucune revendication d’invention exclusive.',
    category: 'Purées de pois chiches', mealType: 'lunch', region: 'Levant', style: 'Cuisine arabe levantine partagée',
    baseIngredients: ingredients(['pois chiches secs', 480, 'g'], ['tahini', 240, 'g'], ['jus de citron', 90, 'ml'], ['ail', 18, 'g'], ['eau glacée', 200, 'ml'], ['huile d’olive', 70, 'ml'], ['cumin moulu', 6, 'g'], ['sel fin', 9, 'g']),
    steps: hummusSteps, variants: hummusVariants, prepTime: 30, cookTime: 100, waitTime: 720, baseCalories: 440, baseProtein: 18, bentoSafe: false,
    photoQueries: ['Hummus plate Israel restaurant', 'צלחת חומוס ישראל', 'Palestinian Levant hummus bowl'],
  }),
  family({
    key: 'lunch-schnitzel', title: 'Schnitzel de poulet en pita', nativeTitle: 'שניצל עוף בפיתה', romanizedTitle: 'Shnitzel of bepita',
    description: 'Une escalope de poulet panée est frite jusqu’à cuisson sûre et glissée dans une pita avec salade, pickles et sauce citronnée.',
    culturalNote: 'Le schnitzel vient d’Europe centrale; les immigrants juifs l’ont adapté en Israël, souvent avec poulet ou dinde et huile plutôt que veau et beurre, selon les pratiques casher.',
    category: 'Poulet pané', mealType: 'lunch', region: 'Diffusion nationale', style: 'Adaptation israélienne d’Europe centrale',
    baseIngredients: ingredients(['escalopes de poulet', 720, 'g'], ['chapelure de blé', 220, 'g'], ['œufs', 4, 'pièces'], ['farine de blé', 120, 'g'], ['pita de blé', 8, 'pièces'], ['huile de friture', 650, 'ml'], ['concombre mariné', 220, 'g'], ['sel fin', 9, 'g']),
    steps: schnitzelSteps, variants: savoryGarnishVariants, prepTime: 30, cookTime: 28, baseCalories: 570, baseProtein: 39,
    photoQueries: ['Israeli chicken schnitzel pita', 'שניצל בפיתה ישראלי', 'Chicken schnitzel sandwich Israel'],
  }),
  family({
    key: 'lunch-meorav', title: 'Grillade mélangée de Jérusalem', nativeTitle: 'מעורב ירושלמי', romanizedTitle: 'Meorav Yerushalmi',
    description: 'Des morceaux de poulet et d’abats sont saisis rapidement avec oignon et épices, puis servis dans une pita avec tahini et salade.',
    culturalNote: 'Le meorav Yerushalmi est associé aux grillades des marchés de Jérusalem depuis la seconde moitié du XXe siècle; plusieurs échoppes revendiquent sa création, qui reste discutée.',
    category: 'Grillades de Jérusalem', mealType: 'lunch', region: 'Jérusalem', style: 'Cuisine de marché israélienne',
    baseIngredients: ingredients(['cœurs de poulet parés', 300, 'g'], ['foies de poulet', 280, 'g'], ['poulet désossé', 320, 'g'], ['oignon jaune', 360, 'g'], ['huile neutre', 65, 'ml'], ['cumin moulu', 7, 'g'], ['curcuma', 5, 'g'], ['pita de blé', 8, 'pièces']),
    steps: mixedGrillSteps, variants: savoryGarnishVariants, prepTime: 35, cookTime: 25, baseCalories: 510, baseProtein: 44, bentoSafe: false,
    storage: 'Refroidir les abats sans délai, les conserver au réfrigérateur moins de vingt-quatre heures et les réchauffer une seule fois jusqu’à chaleur complète.',
    photoQueries: ['Jerusalem mixed grill meorav', 'מעורב ירושלמי בפיתה', 'Meorav Yerushalmi Mahane Yehuda'],
  }),
  family({
    key: 'lunch-shawarma', title: 'Shawarma en assiette', nativeTitle: 'צלחת שווארמה', romanizedTitle: 'Tzalachat shawarma',
    description: 'La viande marinée aux épices est rôtie puis tranchée finement, servie avec pita, salade, tahini et pickles dans une assiette complète.',
    culturalNote: 'Le shawarma descend du döner ottoman et appartient largement aux cuisines arabes du Levant; il est omniprésent en Israël mais son histoire régionale partagée doit être nommée.',
    category: 'Viandes rôties à la broche', mealType: 'lunch', region: 'Levant', style: 'Cuisine de rue ottomane et levantine partagée',
    baseIngredients: ingredients(['hauts de cuisse de poulet', 760, 'g'], ['oignon jaune', 260, 'g'], ['huile d’olive', 70, 'ml'], ['cumin moulu', 8, 'g'], ['coriandre moulue', 7, 'g'], ['curcuma', 5, 'g'], ['pita de blé', 8, 'pièces'], ['tahini', 160, 'g']),
    steps: shawarmaSteps, variants: savoryGarnishVariants, prepTime: 35, cookTime: 40, waitTime: 120, baseCalories: 540, baseProtein: 39,
    photoQueries: ['Israeli shawarma plate pita', 'צלחת שווארמה ישראל', 'Chicken shawarma Levant plate'],
  }),
  family({
    key: 'lunch-couscous', title: 'Couscous des familles maghrébines', nativeTitle: 'קוסקוס משפחתי', romanizedTitle: 'Kuskus mishpahti',
    description: 'La semoule cuite à la vapeur accompagne un bouillon de légumes et une garniture mijotée, chaque grain restant léger et bien séparé.',
    culturalNote: 'Le couscous est un patrimoine amazigh et maghrébin, transmis en Israël par des Juifs du Maroc, d’Algérie, de Tunisie et de Libye; cette origine nord-africaine est fondamentale.',
    category: 'Semoule et bouillon', mealType: 'lunch', region: 'Communautés juives maghrébines', style: 'Cuisine juive nord-africaine en Israël',
    baseIngredients: ingredients(['semoule de couscous moyenne', 520, 'g'], ['carotte', 360, 'g'], ['courgette', 360, 'g'], ['navet', 260, 'g'], ['oignon jaune', 240, 'g'], ['pois chiches cuits', 360, 'g'], ['bouillon de légumes', 1200, 'ml'], ['huile d’olive', 65, 'ml']),
    steps: couscousSteps, variants: lunchProteinVariants, prepTime: 35, cookTime: 55, baseCalories: 480, baseProtein: 16,
    photoQueries: ['Israeli Moroccan couscous vegetables', 'קוסקוס מרוקאי ישראלי', 'Jewish North African couscous Israel'],
  }),
  family({
    key: 'lunch-maqluba', title: 'Maqlouba renversée', nativeTitle: 'מקלובה', romanizedTitle: 'Makluba',
    description: 'Riz, légumes et garniture sont disposés en couches, cuits dans une même marmite puis renversés pour révéler leur couronne colorée.',
    culturalNote: 'La maqlouba est un plat arabe levantin, particulièrement associé à la cuisine palestinienne; elle figure ici parce qu’elle est cuisinée dans le pays, sans la détacher de cette identité.',
    category: 'Riz renversé', mealType: 'lunch', region: 'Palestine et Levant', style: 'Cuisine palestinienne',
    baseIngredients: ingredients(['riz basmati', 480, 'g'], ['aubergines', 520, 'g'], ['chou-fleur', 420, 'g'], ['oignon jaune', 240, 'g'], ['bouillon de légumes', 1050, 'ml'], ['huile d’olive', 80, 'ml'], ['quatre-épices', 7, 'g'], ['sel fin', 10, 'g']),
    steps: maqlubaSteps, variants: maqlubaVariants, prepTime: 40, cookTime: 60, waitTime: 15, baseCalories: 500, baseProtein: 12, difficulty: 'Intermédiaire',
    photoQueries: ['Palestinian maqluba rice eggplant', 'מקלובה אורז וחצילים', 'Maqluba upside down rice Levant'],
  }),
  family({
    key: 'lunch-mujaddara', title: 'Mujaddara aux oignons', nativeTitle: 'מג׳דרה עם בצל', romanizedTitle: 'Mujaddara im batzal',
    description: 'Lentilles et céréales cuisent ensemble puis sont couvertes d’oignons profondément dorés, avec une salade acidulée qui équilibre le plat.',
    culturalNote: 'La mujaddara est une préparation arabe ancienne partagée au Levant, très présente dans la cuisine palestinienne; son caractère quotidien précède les frontières nationales modernes.',
    category: 'Lentilles et céréales', mealType: 'lunch', region: 'Levant', style: 'Cuisine arabe levantine partagée',
    baseIngredients: ingredients(['lentilles brunes sèches', 360, 'g'], ['riz long', 360, 'g'], ['oignon jaune', 620, 'g'], ['huile d’olive', 90, 'ml'], ['cumin moulu', 8, 'g'], ['cannelle moulue', 3, 'g'], ['bouillon de légumes', 1100, 'ml'], ['sel fin', 10, 'g']),
    steps: mujaddaraSteps, variants: vegetableVariants, prepTime: 30, cookTime: 50, baseCalories: 450, baseProtein: 17,
    photoQueries: ['Mujaddara lentils rice onions Israel', 'מג׳דרה עדשים ואורז', 'Palestinian mujaddara caramelized onion'],
  }),
  family({
    key: 'lunch-memulaim', title: 'Légumes farcis', nativeTitle: 'ירקות ממולאים', romanizedTitle: 'Yerakot memulaim',
    description: 'Des légumes évidés sont garnis de riz, herbes et épices avant de mijoter dans une sauce tomate acidulée jusqu’à parfaite tendreté.',
    culturalNote: 'Les légumes farcis appartiennent aux répertoires ottoman, arabe, séfarade et mizrahi; les nombreuses versions israéliennes reflètent ces héritages familiaux plutôt qu’une source unique.',
    category: 'Légumes farcis', mealType: 'lunch', region: 'Diffusion nationale', style: 'Héritages ottomans, arabes, séfarades et mizrahi',
    baseIngredients: ingredients(['poivrons', 720, 'g'], ['riz long', 360, 'g'], ['oignon jaune', 260, 'g'], ['tomates concassées', 720, 'g'], ['huile d’olive', 70, 'ml'], ['persil frais', 55, 'g'], ['menthe fraîche', 25, 'g'], ['cannelle moulue', 3, 'g']),
    steps: stuffedVegetableSteps, variants: stuffingVariants, prepTime: 45, cookTime: 70, baseCalories: 420, baseProtein: 10, difficulty: 'Intermédiaire',
    photoQueries: ['Israeli stuffed vegetables memulaim', 'ירקות ממולאים אורז', 'Middle Eastern stuffed peppers rice'],
  }),
  family({
    key: 'lunch-ptitim', title: 'Ptitim à la tomate', nativeTitle: 'פתיתים ברוטב עגבניות', romanizedTitle: 'Ptitim berotev agvaniyot',
    description: 'Les petites pâtes grillées cuisent dans une sauce tomate mesurée, jusqu’à grains tendres mais distincts, avec une garniture ajoutée séparément.',
    culturalNote: 'Les ptitim ont été développés en Israël dans les années 1950 durant la période d’austérité, à la demande de remplacer le riz; ils sont depuis un aliment familial courant.',
    category: 'Petites pâtes grillées', mealType: 'lunch', region: 'Diffusion nationale', style: 'Cuisine israélienne moderne',
    baseIngredients: [...baseGrain, ...ingredients(['ptitim', 420, 'g'])], steps: ptitimLunchSteps, variants: lunchProteinVariants, prepTime: 25, cookTime: 35, baseCalories: 420, baseProtein: 12,
    photoQueries: ['Israeli ptitim tomato sauce', 'פתיתים ברוטב עגבניות', 'Ptitim Israeli couscous lunch'],
  }),
  family({
    key: 'lunch-chraime', title: 'Poisson chraime', nativeTitle: 'דג חריימה', romanizedTitle: 'Dag chraime',
    description: 'Des morceaux de poisson cuisent brièvement dans une sauce rouge à l’ail, paprika, cumin et piment, assez concentrée pour être épongée avec du pain.',
    culturalNote: 'Le chraime est associé aux Juifs de Libye et d’autres communautés nord-africaines; sa forte présence en Israël vient de ces migrations et doit conserver cette attribution.',
    category: 'Poissons en sauce rouge', mealType: 'lunch', region: 'Communautés juives libyennes', style: 'Cuisine juive libyenne en Israël',
    baseIngredients: ingredients(['tomates concassées', 720, 'g'], ['ail', 28, 'g'], ['huile d’olive', 80, 'ml'], ['paprika doux', 12, 'g'], ['cumin moulu', 7, 'g'], ['piment rouge', 4, 'g'], ['jus de citron', 55, 'ml'], ['sel fin', 9, 'g']),
    steps: fishStewSteps, variants: chraimeFishVariants, prepTime: 30, cookTime: 35, baseCalories: 190, baseProtein: 5, budget: 'Moyen', bentoSafe: false,
    storage: 'Refroidir le poisson immédiatement, conserver moins de vingt-quatre heures au réfrigérateur et réchauffer une seule fois jusqu’à chair fumante à cœur.',
    photoQueries: ['Chraime fish Libyan Jewish Israel', 'דג חריימה חריף', 'Libyan Jewish chraime tomato fish'],
  }),
  family({
    key: 'lunch-kubeh-soup', title: 'Soupe de kubeh', nativeTitle: 'מרק קובה', romanizedTitle: 'Marak kubeh',
    description: 'Des boulettes de semoule farcies cuisent dans un bouillon coloré aux légumes, où l’enveloppe reste tendre sans se désagréger.',
    culturalNote: 'Les soupes de kubeh sont transmises en Israël par des Juifs irakiens et kurdes, au sein d’une famille plus vaste de kubba partagée au Moyen-Orient; chaque communauté garde ses variantes.',
    category: 'Soupes aux boulettes farcies', mealType: 'lunch', region: 'Communautés juives irakiennes et kurdes', style: 'Cuisine juive irakienne et kurde en Israël', role: 'Soupe',
    baseIngredients: ingredients(['semoule fine', 420, 'g'], ['eau tiède', 250, 'ml'], ['sel fin', 10, 'g'], ['bœuf haché', 420, 'g'], ['betteraves', 520, 'g'], ['oignon jaune', 300, 'g'], ['céleri branche', 180, 'g'], ['bouillon de bœuf', 1500, 'ml'], ['jus de citron', 80, 'ml'], ['huile d’olive', 55, 'ml']),
    steps: kubehSteps, variants: soupVariants, prepTime: 55, cookTime: 65, baseCalories: 480, baseProtein: 24, difficulty: 'Intermédiaire', bentoSafe: false,
    photoQueries: ['Israeli kubeh soup beet', 'מרק קובה סלק', 'Iraqi Kurdish Jewish kubbeh soup'],
  }),
  family({
    key: 'lunch-yemenite-soup', title: 'Soupe yéménite', nativeTitle: 'מרק תימני', romanizedTitle: 'Marak teimani',
    description: 'Un bouillon longuement mijoté au hawaij réunit viande ou légumineuses, légumes et herbes dans une soupe chaleureuse servie avec pain.',
    culturalNote: 'La soupe yéménite est liée aux communautés juives du Yémen et à leur mélange d’épices hawaij; sa transmission en Israël conserve ce cadre yéménite spécifique.',
    category: 'Soupes au hawaij', mealType: 'lunch', region: 'Communautés yéménites', style: 'Cuisine juive yéménite en Israël', role: 'Soupe',
    baseIngredients: [...baseSoup, ...ingredients(['hawaij pour soupe', 12, 'g'], ['pommes de terre', 520, 'g'], ['coriandre fraîche', 35, 'g'])], steps: yemeniteSoupSteps, variants: soupVariants,
    prepTime: 30, cookTime: 100, baseCalories: 390, baseProtein: 14, bentoSafe: false,
    photoQueries: ['Yemenite Jewish soup Israel', 'מרק תימני חוואיג׳', 'Yemenite soup hawaij potatoes'],
  }),
  family({
    key: 'lunch-tbit', title: 'Tbit au riz', nativeTitle: 'טבית עיראקי', romanizedTitle: 'Tbit iraki',
    description: 'Poulet et riz épicé cuisent très lentement dans une marmite couverte, jusqu’à grains fondants et surface profondément colorée.',
    culturalNote: 'Le tbit est un plat du shabbat des Juifs irakiens, conçu pour une cuisson lente respectant le repos; il a voyagé en Israël avec cette communauté au XXe siècle.',
    category: 'Marmites du shabbat', mealType: 'lunch', region: 'Communautés juives irakiennes', style: 'Cuisine juive irakienne en Israël',
    baseIngredients: ingredients(['poulet entier', 1400, 'g'], ['riz basmati', 520, 'g'], ['oignon jaune', 320, 'g'], ['tomates', 360, 'g'], ['huile d’olive', 70, 'ml'], ['cardamome moulue', 4, 'g'], ['cannelle moulue', 3, 'g'], ['bouillon de poulet', 900, 'ml'], ['sel fin', 10, 'g']),
    steps: tbitSteps, variants: tbitVariants, prepTime: 40, cookTime: 480, waitTime: 20, baseCalories: 620, baseProtein: 43, difficulty: 'Intermédiaire',
    photoQueries: ['Tbit Iraqi Jewish chicken rice', 'טבית עיראקי עוף ואורז', 'Iraqi Jewish Shabbat tbit Israel'],
  }),
  family({
    key: 'lunch-moroccan-fish', title: 'Poisson marocain du vendredi', nativeTitle: 'דג מרוקאי של יום שישי', romanizedTitle: 'Dag marokai shel yom shishi',
    description: 'Le poisson mijote brièvement dans une sauce aux poivrons, tomate, ail, paprika et coriandre, avec suffisamment de jus pour accompagner le pain.',
    culturalNote: 'Ce poisson du vendredi appartient aux traditions juives marocaines et à leurs tables de shabbat; sa popularité en Israël vient de la migration marocaine, non d’une origine locale isolée.',
    category: 'Poissons du shabbat', mealType: 'lunch', region: 'Communautés juives marocaines', style: 'Cuisine juive marocaine en Israël',
    baseIngredients: ingredients(['poivrons rouges', 420, 'g'], ['tomates', 620, 'g'], ['ail', 30, 'g'], ['huile d’olive', 90, 'ml'], ['paprika doux', 12, 'g'], ['piment rouge', 4, 'g'], ['jus de citron', 55, 'ml'], ['coriandre fraîche', 70, 'g'], ['pois chiches cuits', 320, 'g'], ['sel fin', 9, 'g']),
    steps: fishStewSteps, variants: moroccanFishVariants, prepTime: 35, cookTime: 40, baseCalories: 210, baseProtein: 6, budget: 'Moyen', bentoSafe: false,
    photoQueries: ['Moroccan Jewish fish Friday Israel', 'דג מרוקאי חריף', 'Moroccan fish Shabbat tomato peppers'],
  }),
  family({
    key: 'lunch-freekeh', title: 'Salade de freekeh', nativeTitle: 'סלט פריקה', romanizedTitle: 'Salat frikeh',
    description: 'Le blé vert fumé est cuit jusqu’à tendreté puis refroidi avant d’être mêlé aux légumes, herbes, citron et garniture choisie.',
    culturalNote: 'Le freekeh est une céréale ancienne des cuisines arabes, particulièrement palestinienne et levantine; son usage dans les restaurants israéliens contemporains reste redevable à cet héritage.',
    category: 'Salades de céréales', mealType: 'lunch', region: 'Levant', style: 'Cuisine arabe levantine partagée',
    baseIngredients: ingredients(['freekeh', 420, 'g'], ['concombre', 320, 'g'], ['tomates', 320, 'g'], ['oignon rouge', 140, 'g'], ['persil frais', 70, 'g'], ['menthe fraîche', 35, 'g'], ['huile d’olive', 70, 'ml'], ['jus de citron', 65, 'ml']),
    steps: freekehSteps, variants: lunchProteinVariants, prepTime: 30, cookTime: 35, waitTime: 20, baseCalories: 410, baseProtein: 14,
    photoQueries: ['Freekeh salad Israel restaurant', 'סלט פריקה ירקות', 'Palestinian freekeh salad Levant'],
  }),
  family({
    key: 'lunch-musakhan', title: 'Musakhan au sumac', nativeTitle: 'מסחאן עם סומאק', romanizedTitle: 'Musakhan im sumak',
    description: 'Du pain taboun reçoit des oignons fondants au sumac et du poulet rôti, puis absorbe les jus tout en gardant ses bords légèrement croustillants.',
    culturalNote: 'Le musakhan est un plat palestinien emblématique, fortement associé aux villages et à la récolte de l’huile d’olive; il est inclus ici avec son identité palestinienne pleinement nommée.',
    category: 'Pain, poulet et sumac', mealType: 'lunch', region: 'Palestine', style: 'Cuisine palestinienne',
    baseIngredients: ingredients(['poulet en morceaux', 1400, 'g'], ['pain taboun de blé', 600, 'g'], ['oignon jaune', 720, 'g'], ['huile d’olive', 160, 'ml'], ['sumac', 35, 'g'], ['pignons', 80, 'g'], ['quatre-épices', 6, 'g'], ['sel fin', 10, 'g']),
    steps: musakhanSteps, variants: musakhanVariants, prepTime: 40, cookTime: 65, baseCalories: 690, baseProtein: 45, budget: 'Moyen', difficulty: 'Intermédiaire',
    photoQueries: ['Palestinian musakhan chicken sumac', 'מסחאן פלסטיני', 'Musakhan taboon bread onions'],
  }),
  family({
    key: 'lunch-arayes', title: 'Arayes grillés', nativeTitle: 'עראייס על האש', romanizedTitle: 'Arayes al haesh',
    description: 'Des quartiers de pita sont garnis d’une farce assaisonnée puis grillés jusqu’à pain croustillant et intérieur entièrement cuit.',
    culturalNote: 'Les arayes sont une préparation de viande et pain partagée dans la cuisine arabe levantine; leur popularité dans les restaurants israéliens ne supprime pas cette origine régionale.',
    category: 'Pitas farcies grillées', mealType: 'lunch', region: 'Levant', style: 'Cuisine arabe levantine partagée',
    baseIngredients: ingredients(['pita de blé', 8, 'pièces'], ['bœuf haché', 620, 'g'], ['oignon jaune', 220, 'g'], ['persil frais', 65, 'g'], ['piment de la Jamaïque', 5, 'g'], ['cumin moulu', 5, 'g'], ['huile d’olive', 70, 'ml'], ['tahini', 160, 'g'], ['sel fin', 9, 'g']),
    steps: arayesSteps, variants: arayesVariants, prepTime: 35, cookTime: 25, baseCalories: 590, baseProtein: 35,
    photoQueries: ['Arayes grilled pita meat Israel', 'עראייס בפיתה', 'Levantine arayes stuffed pita'],
  }),
  family({
    key: 'lunch-ethiopian-stew', title: 'Ragoût de lentilles à l’éthiopienne', nativeTitle: 'תבשיל עדשים אתיופי', romanizedTitle: 'Tavshil adashim etiopi',
    description: 'Les lentilles mijotent avec oignon, ail et épices jusqu’à une texture épaisse, servies avec pain plat et garniture fraîche pour un déjeuner complet.',
    culturalNote: 'Les Israéliens d’origine éthiopienne ont apporté des traditions de wot et d’injera; cette fiche s’en inspire en nommant leur origine éthiopienne sans les fondre dans un récit national uniforme.',
    category: 'Ragoûts de légumineuses', mealType: 'lunch', region: 'Communautés juives éthiopiennes', style: 'Cuisine juive éthiopienne en Israël',
    baseIngredients: ingredients(['lentilles rouges', 420, 'g'], ['oignon jaune', 420, 'g'], ['ail', 24, 'g'], ['tomates concassées', 520, 'g'], ['eau', 900, 'ml'], ['huile neutre', 70, 'ml'], ['berbéré', 12, 'g'], ['gingembre frais', 25, 'g'], ['injera pur teff', 4, 'pièces'], ['sel fin', 9, 'g']),
    steps: ethiopianStewSteps, variants: ethiopianVariants, prepTime: 30, cookTime: 55, baseCalories: 470, baseProtein: 22,
    photoQueries: ['Ethiopian Jewish lentil stew Israel', 'תבשיל עדשים אתיופי אינג׳רה', 'Misir wot injera Ethiopian Jewish'],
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

const meatPattern = /(?:^|[^\p{L}])(?:bœuf|boeuf|poulet|dinde|agneau|veau|viandes?|foies?|cœurs?|abats?|paleron)(?=$|[^\p{L}])/iu
const fishPattern = /(?:^|[^\p{L}])(?:poissons?|saumon|thon|sardines?|merlu|cabillaud|dorade|bar|mulet|tilapia|carpe|lotte|maquereau)(?=$|[^\p{L}])/iu
const eggPattern = /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?=$|[^\p{L}])/iu
const dairyPattern = /(?:^|[^\p{L}])(?:lait|beurre|yaourt|labneh|cottage cheese|fromage|feta)(?=$|[^\p{L}])/iu
const honeyPattern = /(?:^|[^\p{L}])miel(?=$|[^\p{L}])/iu

const inferDiet = (text: string): DietLevel => {
  if (meatPattern.test(text)) return 'omnivore'
  if (fishPattern.test(text)) return 'pescetarian'
  if (eggPattern.test(text) || dairyPattern.test(text) || honeyPattern.test(text)) return 'vegetarian'
  return 'vegan'
}

const dietaryLabels = (level: DietLevel): string[] => {
  if (level === 'vegan') return ['Végétalien', 'Végétarien', 'Pescétarien']
  if (level === 'vegetarian') return ['Végétarien', 'Pescétarien']
  if (level === 'pescetarian') return ['Pescétarien']
  return ['Omnivore']
}

const inferAllergens = (text: string): string[] => {
  const values: string[] = []
  if (/(?:farine de blé|pain complet de blé|pain taboun de blé|pita de blé|chapelure de blé|hallah de blé|semoule|boulgour|freekeh|orge|ptitim|avoine)/iu.test(text)) values.push('Gluten')
  if (eggPattern.test(text)) values.push('Œuf')
  if (dairyPattern.test(text)) values.push('Lait')
  if (/(?:^|[^\p{L}])(?:amandes?|noix|pignons?)(?=$|[^\p{L}])/iu.test(text)) values.push('Fruits à coque')
  if (/(?:tahini|sésame|sesame|zaatar)/iu.test(text)) values.push('Sésame')
  if (fishPattern.test(text)) values.push('Poisson')
  if (/(?:céleri)/iu.test(text)) values.push('Céleri')
  if (/(?:tofu)/iu.test(text)) values.push('Soja')
  return unique(values)
}

const inferBudget = (text: string, fallback: Budget): Budget => {
  if (/(?:saumon fumé|agneau|pignons)/iu.test(text)) return 'Généreux'
  if (meatPattern.test(text) || fishPattern.test(text) || dairyPattern.test(text)) return fallback === 'Petit' ? 'Moyen' : fallback
  return fallback
}

const slugify = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/œ/g, 'oe')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

const renderStep = (template: string, selected: IsraeliVariant): string => template
  .replaceAll('{{variantAction}}', selected.action)
  .replaceAll('{{variant}}', selected.title)

const mealTag: Record<CoreMeal, string> = {
  breakfast: 'petit-déjeuner',
  lunch: 'déjeuner',
}

const allFamilies = [...breakfastFamilies, ...lunchFamilies]

const buildRecipe = (spec: IsraeliFamily, selected: IsraeliVariant, index: number): IsraeliRecipe => {
  const recipeNumber = String(index + 1).padStart(3, '0')
  const title = `${spec.title} — ${selected.title}`
  const recipeIngredients = mergeIngredients([...spec.baseIngredients, ...selected.ingredients])
  const ingredientText = recipeIngredients.map(({ item }) => item).join(' ')
  const diet = inferDiet(ingredientText)
  return {
    id: `il-${recipeNumber}-${spec.key}-${selected.key}`,
    slug: `il-${slugify(title)}`,
    country: 'IL',
    region: spec.region,
    style: spec.style,
    role: spec.role,
    familyKey: `il-${spec.key}`,
    title,
    nativeTitle: `${spec.nativeTitle} · ${selected.nativeTitle} · ${spec.mealType === 'breakfast' ? 'ארוחת בוקר' : 'ארוחת צהריים'}`,
    romanizedTitle: `${spec.romanizedTitle} — ${selected.romanizedTitle} — ${spec.mealType === 'breakfast' ? 'aruhat boker' : 'aruhat tzohorayim'}`,
    description: `${spec.description} La version ${selected.title} ajoute une préparation réellement détaillée dans les ingrédients et dans les étapes.`,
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
    tags: unique(['Israël', 'cuisine israélienne', mealTag[spec.mealType], spec.region, spec.category.toLowerCase(), ...spec.tags]),
    dietary: dietaryLabels(diet),
    allergens: inferAllergens(ingredientText),
    season: spec.season,
    mainIngredient: selected.mainIngredient,
    calories: Math.round(spec.baseCalories + selected.calories),
    protein: Math.round(spec.baseProtein + selected.protein),
    familyScore: Math.max(4.2, Math.round((4.86 - (index % 5) * 0.06) * 10) / 10),
    batchable: spec.batchable,
    bentoSafe: spec.bentoSafe,
    leftoverFriendly: spec.leftoverFriendly,
    tip: spec.tip,
    storage: spec.storage,
    emoji: spec.emoji,
    palette: [...spec.palette],
  }
}

export const israeliBreakfastLunchRecipes: IsraeliRecipe[] = allFamilies.flatMap((spec, familyIndex) =>
  spec.variants.map((selected, variantIndex) => buildRecipe(spec, selected, familyIndex * 10 + variantIndex)),
)

export const israeliBreakfastLunchPhotoQueries: Record<string, readonly string[]> = Object.fromEntries(
  allFamilies.map((spec) => [`il-${spec.key}`, [...spec.photoQueries]]),
)

const breakfastCount = israeliBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes.includes('breakfast')).length
const lunchCount = israeliBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes.includes('lunch')).length

if (breakfastFamilies.length !== 20 || lunchFamilies.length !== 20
  || new Set(allFamilies.map((spec) => spec.key)).size !== 40
  || allFamilies.some((spec) => spec.variants.length !== 10)
  || israeliBreakfastLunchRecipes.length !== 400 || breakfastCount !== 200 || lunchCount !== 200) {
  throw new Error(`Le catalogue israélien matin/midi doit contenir 40 familles de 10 variantes réparties 200/200, reçu : ${israeliBreakfastLunchRecipes.length}.`)
}

for (const selector of [
  (recipe: IsraeliRecipe) => recipe.id,
  (recipe: IsraeliRecipe) => recipe.slug,
  (recipe: IsraeliRecipe) => recipe.title,
  (recipe: IsraeliRecipe) => recipe.nativeTitle,
  (recipe: IsraeliRecipe) => recipe.romanizedTitle,
]) {
  if (new Set(israeliBreakfastLunchRecipes.map(selector)).size !== israeliBreakfastLunchRecipes.length) {
    throw new Error('Chaque recette israélienne matin/midi doit posséder des identifiants et titres uniques.')
  }
}

if (!israeliBreakfastLunchRecipes.every((recipe, index) =>
  recipe.id.startsWith(`il-${String(index + 1).padStart(3, '0')}-`)
  && recipe.country === 'IL'
  && /^il-/.test(recipe.slug)
  && /^il-/.test(recipe.familyKey)
  && /[\u0590-\u05FF]/u.test(recipe.nativeTitle)
  && !/[\u0590-\u05FF]/u.test(recipe.romanizedTitle)
)) {
  throw new Error('Les recettes israéliennes doivent couvrir il-001 à il-400, employer un titre hébreu et une translittération latine.')
}

if (Object.keys(israeliBreakfastLunchPhotoQueries).length !== 40
  || allFamilies.some((spec) => spec.photoQueries.length !== 3)) {
  throw new Error('Chaque famille israélienne matin/midi doit fournir exactement trois requêtes Wikimedia Commons explicites.')
}

if (israeliBreakfastLunchRecipes.some((recipe) => recipe.ingredients.length < 6
  || recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0 || !ingredient.unit)
  || new Set(recipe.ingredients.map((ingredient) => `${ingredient.item.toLocaleLowerCase('fr')}|${ingredient.unit}|${ingredient.note ?? ''}`)).size !== recipe.ingredients.length
  || recipe.steps.length < 5
  || recipe.steps.some((step) => step.length <= 25 || step.includes('{{'))
  || recipe.description.length < 80
  || recipe.culturalNote.length < 80
  || recipe.totalTime < recipe.prepTime + recipe.cookTime
  || recipe.calories < 150 || recipe.calories > 1200
  || recipe.protein < 0 || recipe.protein > 100
  || recipe.dietary.length === 0
  || recipe.tip.length < 40 || recipe.storage.length < 50)) {
  throw new Error('Les recettes israéliennes matin/midi doivent être complètes, quantifiées, exécutables et nutritionnellement plausibles par portion.')
}

for (const spec of allFamilies) {
  const familyRecipes = israeliBreakfastLunchRecipes.filter((recipe) => recipe.familyKey === `il-${spec.key}`)
  const ingredientSignatures = familyRecipes.map((recipe) => recipe.ingredients
    .map(({ item, quantity, unit }) => `${item}:${quantity}:${unit}`)
    .sort()
    .join('|'))
  const stepSignatures = familyRecipes.map((recipe) => recipe.steps.join('|'))
  const hasInvalidTime = spec.waitTime < 0 || spec.variants.some((variant, variantIndex) =>
    variant.waitTime < 0
    || familyRecipes[variantIndex]?.totalTime !== spec.prepTime + spec.cookTime + spec.waitTime + variant.waitTime)
  if (familyRecipes.length !== 10 || new Set(ingredientSignatures).size !== 10 || new Set(stepSignatures).size !== 10) {
    throw new Error(`Les dix variantes de la famille israélienne ${spec.key} doivent réellement modifier ingrédients et étapes.`)
  }
  if (hasInvalidTime) {
    throw new Error(`Les durées de la famille israélienne ${spec.key} doivent inclure chaque attente obligatoire.`)
  }
}
