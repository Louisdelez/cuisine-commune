import type { Budget, Difficulty, Ingredient, MealType, Recipe, Season } from '../types'

type CoreMeal = Extract<MealType, 'breakfast' | 'lunch'>
type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
export type RussianRecipe = Omit<Recipe, 'country'> & { country: 'RU' }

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
  extraIngredients?: readonly IngredientInput[],
  waitTime?: number,
]

interface RussianVariant {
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

interface RussianFamily {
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
  variants: readonly RussianVariant[]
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

type FamilyInput = Omit<RussianFamily,
  | 'role' | 'prepTime' | 'cookTime' | 'waitTime' | 'baseCalories' | 'baseProtein'
  | 'difficulty' | 'budget' | 'season' | 'batchable' | 'bentoSafe'
  | 'leftoverFriendly' | 'tip' | 'storage' | 'emoji' | 'palette' | 'tags'
> & Partial<Pick<RussianFamily,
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

const makeVariants = (values: readonly VariantInput[]): readonly RussianVariant[] => values.map(([
  key, title, nativeTitle, romanizedTitle, mainIngredient, quantity, unit, action,
  calories = 70, protein = 3, extraIngredients = [], waitTime = 0,
]) => ({
  key,
  title,
  nativeTitle,
  romanizedTitle,
  mainIngredient,
  ingredients: ingredients([mainIngredient, quantity, unit], ...extraIngredients),
  action,
  calories,
  protein,
  waitTime,
}))

const family = (value: FamilyInput): RussianFamily => ({
  ...value,
  role: value.role ?? (value.mealType === 'lunch' ? 'Repas complet' : 'Repas complet'),
  prepTime: value.prepTime ?? 20,
  cookTime: value.cookTime ?? 30,
  waitTime: value.waitTime ?? 0,
  baseCalories: value.baseCalories ?? 300,
  baseProtein: value.baseProtein ?? 8,
  difficulty: value.difficulty ?? 'Facile',
  budget: value.budget ?? 'Petit',
  season: value.season ?? 'Toute l’année',
  batchable: value.batchable ?? true,
  bentoSafe: value.bentoSafe ?? value.role !== 'Soupe',
  leftoverFriendly: value.leftoverFriendly ?? true,
  tip: value.tip ?? 'Préparer tous les ingrédients avant la cuisson et maintenir une chaleur modérée pour préserver les textures de cette recette russe.',
  storage: value.storage ?? 'Refroidir rapidement, conserver dans une boîte hermétique au réfrigérateur pendant deux jours au maximum et réchauffer une seule fois à cœur.',
  emoji: value.emoji ?? (value.mealType === 'breakfast' ? '🥣' : value.role === 'Soupe' ? '🍲' : '🍽️'),
  palette: value.palette ?? ['#A62B2B', '#E8C878'],
  tags: value.tags ?? [],
})

const bliniVariants = makeVariants([
  ['smetana', 'à la crème aigre', 'со сметаной', 'so smetanoy', 'smetana', 180, 'g', 'Fouetter la smetana pour la détendre puis en déposer une cuillerée sur chaque blini encore chaud.', 125, 3],
  ['ikra', 'aux œufs de saumon', 'с красной икрой', 's krasnoy ikroy', 'œufs de saumon', 90, 'g', 'Égoutter délicatement les œufs de saumon et les répartir sur les blini tièdes juste avant le service.', 85, 10],
  ['losos', 'au saumon salé', 'с малосольным лососем', 's malosolnym lososem', 'saumon légèrement salé', 220, 'g', 'Tailler le saumon en rubans réguliers et le poser sur les blini après la cuisson afin de ne pas le dessécher.', 135, 23],
  ['griby', 'aux champignons forestiers', 'с лесными грибами', 's lesnymi gribami', 'champignons forestiers', 320, 'g', 'Sauter les champignons jusqu’à évaporation de leur eau puis les assaisonner et garnir les blini.', 55, 6],
  ['tvorog', 'au tvorog et à l’aneth', 'с творогом и укропом', 's tvorogom i ukropom', 'tvorog', 260, 'g', 'Écraser le tvorog avec l’aneth prévu, vérifier l’assaisonnement puis rouler cette farce dans les blini.', 175, 20, [['aneth frais', 25, 'g']]],
  ['brusnika', 'aux airelles', 'с брусникой', 's brusnikoy', 'airelles', 220, 'g', 'Compoter les airelles huit minutes avec une partie du sucre de la base puis les servir tièdes sur les blini.', 55, 1],
  ['med', 'au miel de fleurs', 'с цветочным мёдом', 's tsvetochnym myodom', 'miel de fleurs', 110, 'g', 'Tiédir le miel au bain-marie sans le faire bouillir puis le verser en filet sur les blini.', 85, 0],
  ['yabloko', 'aux pommes et à la cannelle', 'с яблоками и корицей', 's yablokami i koritsey', 'pommes acidulées', 320, 'g', 'Poêler les pommes en lamelles avec la cannelle jusqu’à tendreté en gardant les morceaux entiers.', 65, 1, [['cannelle moulue', 4, 'g']]],
  ['mak', 'au pavot', 'с маком', 's makom', 'graines de pavot', 75, 'g', 'Ébouillanter puis égoutter le pavot, le moudre grossièrement et le répartir dans la pâte avant cuisson.', 110, 4],
  ['grechka', 'à la farine de sarrasin', 'с гречневой мукой', 's grechnevoy mukoy', 'farine de sarrasin', 180, 'g', 'Remplacer une part égale de farine de la base par le sarrasin et mélanger sans battre excessivement.', 125, 5],
])

const oladiVariants = makeVariants([
  ['yabloko', 'aux pommes râpées', 'с яблоками', 's yablokami', 'pommes acidulées', 300, 'g', 'Râper grossièrement les pommes, les presser légèrement puis les incorporer à la pâte juste avant la poêle.', 60, 1],
  ['tykva', 'à la courge', 'с тыквой', 's tykvoy', 'courge', 320, 'g', 'Cuire la courge à la vapeur, l’écraser et la laisser refroidir avant de l’incorporer à la pâte.', 55, 2],
  ['tvorog', 'au tvorog', 'с творогом', 's tvorogom', 'tvorog', 240, 'g', 'Émietter finement le tvorog, l’incorporer sans lisser complètement afin de garder une mie moelleuse.', 160, 19],
  ['izium', 'aux raisins secs', 'с изюмом', 's izyumom', 'raisins secs', 100, 'g', 'Réhydrater les raisins dix minutes dans de l’eau chaude, les sécher puis les ajouter à la pâte.', 75, 1],
  ['vishnya', 'aux cerises', 'с вишней', 's vishney', 'cerises dénoyautées', 240, 'g', 'Égoutter et couper les cerises, puis déposer quelques morceaux au centre de chaque oladi avant de le retourner.', 45, 1],
  ['kapusta', 'au chou blanc', 'с капустой', 's kapustoy', 'chou blanc', 260, 'g', 'Émincer et étuver le chou jusqu’à tendreté, le refroidir puis le répartir dans la pâte.', 35, 2],
  ['luk', 'à la ciboule', 'с зелёным луком', 's zelyonym lukom', 'ciboule fraîche', 65, 'g', 'Ciseler la ciboule et la mélanger à la pâte au dernier moment pour préserver sa fraîcheur.', 15, 1],
  ['grechka', 'au sarrasin', 'с гречневой мукой', 's grechnevoy mukoy', 'farine de sarrasin', 160, 'g', 'Substituer la farine de sarrasin à une part de la farine de blé et ajuster la pâte avec le kéfir prévu.', 115, 5],
  ['morkov', 'à la carotte', 'с морковью', 's morkovyu', 'carotte', 280, 'g', 'Râper finement la carotte et la faire tomber trois minutes avant de l’incorporer à la pâte.', 35, 1],
  ['banana', 'à la banane', 'с бананом', 's bananom', 'banane mûre', 300, 'g', 'Écraser la banane en purée grossière et la mélanger aux ingrédients liquides avant la farine.', 80, 1],
])

const porridgeVariants = makeVariants([
  ['yabloko', 'aux pommes et à la cannelle', 'с яблоком и корицей', 's yablokom i koritsey', 'pommes acidulées', 300, 'g', 'Cuire les pommes en dés avec la cannelle et les incorporer à la céréale seulement en fin de cuisson.', 60, 1, [['cannelle moulue', 4, 'g']]],
  ['grusha', 'aux poires', 'с грушей', 's grushey', 'poires', 320, 'g', 'Poêler les poires en quartiers jusqu’à tendreté puis les dresser sur la bouillie chaude.', 60, 1],
  ['kuraga', 'aux abricots secs', 'с курагой', 's kuragoy', 'abricots secs', 120, 'g', 'Rincer, hacher et mijoter les abricots secs cinq minutes dans une louche du liquide de cuisson.', 85, 2],
  ['chernosliv', 'aux pruneaux', 'с черносливом', 's chernoslivom', 'pruneaux dénoyautés', 130, 'g', 'Couper les pruneaux en quatre et les cuire avec la céréale pendant les dix dernières minutes.', 90, 1],
  ['brusnika', 'aux airelles', 'с брусникой', 's brusnikoy', 'airelles', 200, 'g', 'Écraser légèrement les airelles et les ajouter hors du feu pour conserver leur acidité.', 40, 1],
  ['med-orekh', 'au miel et aux noix', 'с мёдом и орехами', 's myodom i orekhami', 'noix', 90, 'g', 'Torréfier et concasser les noix puis les servir avec le miel ajouté après cuisson.', 190, 5, [['miel', 90, 'g']]],
  ['griby', 'aux champignons et à l’oignon', 'с грибами и луком', 's gribami i lukom', 'champignons bruns', 300, 'g', 'Dorer les champignons avec l’oignon supplémentaire jusqu’à évaporation, puis les incorporer à la bouillie salée.', 60, 7, [['oignon', 120, 'g']]],
  ['tykva', 'à la courge rôtie', 'с печёной тыквой', 's pechyonoy tykvoy', 'courge', 320, 'g', 'Rôtir la courge en dés jusqu’à tendreté puis l’écraser grossièrement dans la bouillie.', 55, 2],
  ['yaitso', 'à l’œuf et au beurre', 'с яйцом и маслом', 's yaytsom i maslom', 'œufs', 4, 'pièces', 'Cuire les œufs huit minutes, les écaler et les servir en quartiers avec le beurre fondu prévu.', 125, 10, [['beurre', 45, 'g']]],
  ['ukrop', 'à l’aneth et à la ciboule', 'с укропом и зелёным луком', 's ukropom i zelyonym lukom', 'aneth frais', 35, 'g', 'Ciseler l’aneth et la ciboule, puis les incorporer hors du feu à la version salée.', 12, 1, [['ciboule fraîche', 45, 'g']]],
])

const sweetPorridgeVariants = makeVariants([
  ['yabloko', 'aux pommes et à la cannelle', 'с яблоком и корицей', 's yablokom i koritsey', 'pommes acidulées', 300, 'g', 'Cuire les pommes en dés avec la cannelle puis les incorporer à la céréale en fin de cuisson.', 60, 1, [['cannelle moulue', 4, 'g']]],
  ['grusha', 'aux poires', 'с грушей', 's grushey', 'poires', 320, 'g', 'Poêler les poires en quartiers jusqu’à tendreté puis les dresser sur la bouillie chaude.', 60, 1],
  ['kuraga', 'aux abricots secs', 'с курагой', 's kuragoy', 'abricots secs', 120, 'g', 'Rincer, hacher et mijoter les abricots secs cinq minutes dans une louche du liquide de cuisson.', 85, 2],
  ['chernosliv', 'aux pruneaux', 'с черносливом', 's chernoslivom', 'pruneaux dénoyautés', 130, 'g', 'Couper les pruneaux en quatre et les cuire avec la céréale pendant les dix dernières minutes.', 90, 1],
  ['brusnika', 'aux airelles', 'с брусникой', 's brusnikoy', 'airelles', 200, 'g', 'Écraser légèrement les airelles et les ajouter hors du feu pour conserver leur acidité.', 40, 1],
  ['med-orekh', 'au miel et aux noix', 'с мёдом и орехами', 's myodom i orekhami', 'noix', 90, 'g', 'Torréfier et concasser les noix puis les servir avec le miel ajouté après cuisson.', 190, 5, [['miel', 90, 'g']]],
  ['vishnya', 'aux cerises', 'с вишней', 's vishney', 'cerises dénoyautées', 240, 'g', 'Égoutter les cerises et les ajouter pendant les cinq dernières minutes sans les écraser.', 45, 1],
  ['malina', 'aux framboises', 'с малиной', 's malinoy', 'framboises', 220, 'g', 'Ajouter les framboises hors du feu et remuer une seule fois pour garder des fruits entiers.', 40, 1],
  ['smorodina', 'au cassis', 'с чёрной смородиной', 's chyornoy smorodinoy', 'cassis', 220, 'g', 'Compoter la moitié du cassis cinq minutes et garder le reste cru pour la finition.', 45, 1],
  ['apelsin', 'à l’orange', 'с апельсином', 's apelsinom', 'orange non traitée', 2, 'pièces', 'Prélever le zeste, lever les suprêmes et les ajouter seulement après la cuisson de la bouillie.', 35, 1],
])

const dairyVariants = makeVariants([
  ['izium', 'aux raisins secs', 'с изюмом', 's izyumom', 'raisins secs', 110, 'g', 'Réhydrater les raisins dix minutes, les sécher soigneusement puis les incorporer à la préparation.', 80, 1, [], 10],
  ['kuraga', 'aux abricots secs', 'с курагой', 's kuragoy', 'abricots secs', 120, 'g', 'Hacher les abricots secs en petits dés et les répartir uniformément dans la préparation.', 85, 2],
  ['mak', 'au pavot', 'с маком', 's makom', 'graines de pavot', 70, 'g', 'Ébouillanter, égoutter puis moudre légèrement le pavot avant de l’ajouter à la masse de tvorog.', 105, 4],
  ['limon', 'au citron', 'с лимоном', 's limonom', 'citron non traité', 2, 'pièces', 'Prélever finement le zeste des citrons et en presser le jus avant de les incorporer au mélange.', 20, 1],
  ['vanil', 'à la vanille', 'с ванилью', 's vanilyu', 'gousse de vanille', 1, 'pièce', 'Fendre la gousse, gratter les graines et les mélanger au sucre de la base.', 5, 0],
  ['yabloko', 'aux pommes', 'с яблоками', 's yablokami', 'pommes acidulées', 300, 'g', 'Couper les pommes en petits dés, les poêler cinq minutes puis les refroidir avant incorporation.', 60, 1],
  ['vishnya', 'aux cerises', 'с вишней', 's vishney', 'cerises dénoyautées', 240, 'g', 'Égoutter les cerises, les sécher et les répartir dans la préparation sans les écraser.', 45, 1],
  ['morkov', 'à la carotte', 'с морковью', 's morkovyu', 'carotte', 260, 'g', 'Râper finement la carotte, l’étuver cinq minutes puis la refroidir avant de la mélanger au tvorog.', 35, 1],
  ['chernika', 'aux myrtilles', 'с черникой', 's chernikoy', 'myrtilles', 220, 'g', 'Sécher les myrtilles et les incorporer délicatement à la préparation pour ne pas toutes les écraser.', 40, 1],
  ['kakao', 'au cacao', 'с какао', 's kakao', 'cacao non sucré', 35, 'g', 'Tamiser le cacao avec la semoule ou la farine prévue afin d’éviter les grumeaux.', 25, 2],
])

const eggVariants = makeVariants([
  ['pomidor', 'aux tomates', 'с помидорами', 's pomidorami', 'tomates', 320, 'g', 'Épépiner et faire réduire les tomates avant d’ajouter la préparation aux œufs.', 30, 2],
  ['griby', 'aux champignons', 'с грибами', 's gribami', 'champignons bruns', 300, 'g', 'Saisir les champignons jusqu’à évaporation complète puis verser les œufs par-dessus.', 55, 6],
  ['kolbasa', 'à la saucisse fumée', 'с копчёной колбасой', 's kopchyonoy kolbasoy', 'saucisse fumée', 240, 'g', 'Couper la saucisse en rondelles et la dorer jusqu’à cuisson complète avant d’ajouter les œufs.', 210, 12],
  ['kartofel', 'aux pommes de terre', 'с картофелем', 's kartofelem', 'pommes de terre', 420, 'g', 'Cuire les pommes de terre en dés jusqu’à cœur tendre et surface dorée avant les œufs.', 110, 3],
  ['losos', 'au saumon', 'с лососем', 's lososem', 'saumon', 220, 'g', 'Cuire le saumon en morceaux jusqu’à chair opaque puis ajouter les œufs à feu doux.', 135, 23],
  ['tvorog', 'au tvorog', 'с творогом', 's tvorogom', 'tvorog', 220, 'g', 'Émietter le tvorog et le répartir dans les œufs lorsqu’ils commencent à prendre.', 145, 17],
  ['shpinat', 'aux épinards', 'со шпинатом', 'so shpinatom', 'épinards', 260, 'g', 'Faire tomber les épinards, les presser puis les ajouter aux œufs battus.', 35, 4],
  ['luk', 'à la ciboule', 'с зелёным луком', 's zelyonym lukom', 'ciboule fraîche', 65, 'g', 'Ciseler la ciboule et en incorporer les deux tiers aux œufs, puis garder le reste pour servir.', 15, 1],
  ['grechka', 'au sarrasin cuit', 'с гречневой кашей', 's grechnevoy kashey', 'sarrasin cuit', 320, 'g', 'Réchauffer le sarrasin cuit avec un peu de beurre puis verser les œufs battus.', 135, 5],
  ['perets', 'au poivron doux', 'со сладким перцем', 'so sladkim pertsem', 'poivron rouge', 280, 'g', 'Tailler le poivron en dés et le cuire jusqu’à tendreté avant d’ajouter les œufs.', 30, 1],
])

const herringVariants = makeVariants([
  ['kartofel', 'à la pomme de terre', 'с картофелем', 's kartofelem', 'pommes de terre', 360, 'g', 'Cuire les pommes de terre avec leur peau, les refroidir puis les couper en rondelles sur le pain.', 95, 3],
  ['svekla', 'à la betterave', 'со свёклой', 'so svyokloy', 'betterave cuite', 280, 'g', 'Râper la betterave cuite, l’égoutter puis en déposer une couche fine sous le hareng.', 40, 2],
  ['yabloko', 'à la pomme verte', 'с зелёным яблоком', 's zelyonym yablokom', 'pomme verte', 220, 'g', 'Tailler la pomme en julienne et la citronner avant de l’associer au hareng.', 45, 1],
  ['ogurets', 'au concombre mariné', 'с солёным огурцом', 's solyonym ogurtsom', 'concombres marinés', 220, 'g', 'Égoutter et trancher finement les concombres marinés puis les répartir sur le hareng.', 20, 1],
  ['yaitso', 'à l’œuf dur', 'с варёным яйцом', 's varyonym yaytsom', 'œufs', 4, 'pièces', 'Cuire les œufs neuf minutes, les refroidir, les écaler et les trancher avant le montage.', 120, 10],
  ['redis', 'au radis', 'с редисом', 's redisom', 'radis roses', 220, 'g', 'Émincer les radis en rondelles très fines et les poser au dernier moment pour conserver leur croquant.', 20, 1],
  ['gorchitsa', 'à la moutarde russe', 'с русской горчицей', 's russkoy gorchitsey', 'moutarde forte', 45, 'g', 'Délayer la moutarde avec une cuillerée d’eau et l’étaler en voile mince sous le hareng.', 25, 1],
  ['khren', 'au raifort', 'с хреном', 's khrenom', 'raifort râpé', 55, 'g', 'Mélanger le raifort râpé à la smetana prévue puis tartiner le pain avant le hareng.', 25, 1],
  ['luk', 'à l’oignon rouge', 'с красным луком', 's krasnym lukom', 'oignon rouge', 180, 'g', 'Émincer l’oignon, le rincer à l’eau froide puis l’égoutter avant le montage.', 25, 1],
  ['ukrop', 'à l’aneth', 'с укропом', 's ukropom', 'aneth frais', 35, 'g', 'Ciseler l’aneth et le répartir généreusement sur les tartines juste avant de servir.', 12, 1],
])

const spratVariants = makeVariants([
  ['ogurets', 'au concombre mariné', 'с солёным огурцом', 's solyonym ogurtsom', 'concombres marinés', 220, 'g', 'Égoutter et tailler les concombres en rubans avant de les glisser sous les sprats.', 20, 1],
  ['yaitso', 'à l’œuf dur', 'с варёным яйцом', 's varyonym yaytsom', 'œufs', 4, 'pièces', 'Cuire les œufs neuf minutes, les refroidir et les râper sur les tartines avant les sprats.', 120, 10],
  ['pomidor', 'à la tomate', 'с помидором', 's pomidorom', 'tomates', 260, 'g', 'Épépiner et trancher les tomates, les égoutter puis les déposer sur le pain grillé.', 25, 1],
  ['limon', 'au citron', 'с лимоном', 's limonom', 'citron non traité', 2, 'pièces', 'Couper un citron en fines demi-rondelles et presser l’autre sur les sprats au moment du service.', 20, 1],
  ['chesnok', 'à l’ail', 'с чесноком', 's chesnokom', 'ail', 22, 'g', 'Frotter le pain grillé avec l’ail coupé puis poursuivre immédiatement le montage.', 10, 1],
  ['syr', 'au fromage', 'с сыром', 's syrom', 'fromage à pâte ferme', 180, 'g', 'Râper le fromage sur le pain et le faire fondre au four avant d’ajouter les sprats.', 155, 11],
  ['avokado', 'à l’avocat', 'с авокадо', 's avokado', 'avocat', 260, 'g', 'Écraser l’avocat avec un peu de jus de citron puis l’étaler sous les sprats.', 125, 2],
  ['svekla', 'à la betterave', 'со свёклой', 'so svyokloy', 'betterave cuite', 260, 'g', 'Râper et presser la betterave cuite avant d’en garnir le pain en couche régulière.', 40, 2],
  ['luk', 'à l’oignon doux', 'со сладким луком', 'so sladkim lukom', 'oignon doux', 170, 'g', 'Émincer très finement l’oignon et le rincer avant de le poser sur les sprats.', 25, 1],
  ['ukrop', 'à l’aneth', 'с укропом', 's ukropom', 'aneth frais', 35, 'g', 'Ciseler l’aneth et le parsemer après le montage afin de conserver son arôme.', 12, 1],
])

const kalitkiVariants = makeVariants([
  ['kartofel', 'à la pomme de terre', 'с картофелем', 's kartofelem', 'pommes de terre', 520, 'g', 'Cuire les pommes de terre, les écraser avec un peu de lait de la base et refroidir la farce avant le façonnage.', 135, 4],
  ['psheno', 'au millet', 'с пшеном', 's pshenom', 'millet', 220, 'g', 'Rincer puis cuire le millet dans deux fois son volume d’eau jusqu’à absorption avant de le refroidir.', 160, 5],
  ['perlovka', 'à l’orge perlé', 'с перловкой', 's perlovkoy', 'orge perlé', 220, 'g', 'Tremper l’orge quatre heures, le cuire jusqu’à tendreté puis l’égoutter complètement avant de garnir.', 155, 5, [], 240],
  ['ris', 'au riz au lait', 'с молочным рисом', 's molochnym risom', 'riz rond', 220, 'g', 'Cuire le riz dans une partie du lait jusqu’à consistance épaisse puis le refroidir.', 160, 4],
  ['tvorog', 'au tvorog', 'с творогом', 's tvorogom', 'tvorog', 360, 'g', 'Égoutter le tvorog, l’écraser avec une pincée de sel puis le réserver au frais.', 235, 28],
  ['griby', 'aux champignons', 'с грибами', 's gribami', 'champignons forestiers', 360, 'g', 'Hacher et sauter les champignons jusqu’à évaporation complète avant de les refroidir.', 60, 7],
  ['morkov', 'à la carotte', 'с морковью', 's morkovyu', 'carotte', 380, 'g', 'Râper et étuver la carotte avec un peu de beurre jusqu’à tendreté puis refroidir.', 50, 2],
  ['repa', 'au navet', 'с репой', 's repoy', 'navet', 420, 'g', 'Rôtir le navet en dés, l’écraser grossièrement et l’assaisonner avant de garnir.', 45, 2],
  ['yachka', 'au gruau d’orge', 'с ячневой кашей', 's yachnevoy kashey', 'gruau d’orge', 220, 'g', 'Cuire doucement le gruau d’orge jusqu’à texture épaisse puis le laisser tiédir.', 155, 5],
  ['brusnika', 'aux airelles', 'с брусникой', 's brusnikoy', 'airelles', 300, 'g', 'Compoter brièvement les airelles avec le sucre prévu puis refroidir entièrement la garniture.', 60, 1],
])

const shangiVariants = makeVariants([
  ['kartofel', 'à la pomme de terre', 'с картофелем', 's kartofelem', 'pommes de terre', 520, 'g', 'Cuire et écraser les pommes de terre avec une part du beurre, puis laisser la purée tiédir.', 135, 4],
  ['tvorog', 'au tvorog salé', 'с солёным творогом', 's solyonym tvorogom', 'tvorog', 380, 'g', 'Égoutter le tvorog, l’assaisonner et le travailler en couche souple pour couvrir les pâtons.', 245, 29],
  ['smetana', 'à la crème aigre', 'со сметаной', 'so smetanoy', 'smetana', 300, 'g', 'Fouetter la smetana avec une cuillerée de farine prévue afin qu’elle reste en place sur les pâtons.', 210, 6],
  ['psheno', 'au millet', 'с пшённой кашей', 's pshyonnoy kashey', 'millet', 220, 'g', 'Cuire le millet jusqu’à texture épaisse, le beurrer puis le refroidir avant d’étaler.', 160, 5],
  ['grechka', 'au sarrasin', 'с гречневой кашей', 's grechnevoy kashey', 'sarrasin', 220, 'g', 'Torréfier et cuire le sarrasin jusqu’à absorption complète puis le laisser tiédir.', 165, 6],
  ['griby', 'aux champignons', 'с грибами', 's gribami', 'champignons forestiers', 340, 'g', 'Hacher et dorer les champignons avec une petite part d’oignon jusqu’à préparation sèche.', 60, 7, [['oignon', 100, 'g']]],
  ['morkov', 'à la carotte', 'с морковью', 's morkovyu', 'carotte', 380, 'g', 'Râper la carotte et l’étuver doucement jusqu’à tendreté avant de la refroidir.', 50, 2],
  ['yagody', 'aux baies du Nord', 'с северными ягодами', 's severnymi yagodami', 'mélange airelles et myrtilles', 300, 'g', 'Cuire les baies cinq minutes avec le sucre prévu puis refroidir la compote avant de garnir.', 60, 1],
  ['kapusta', 'au chou étuvé', 'с тушёной капустой', 's tushyonoy kapustoy', 'chou blanc', 420, 'g', 'Émincer et étuver le chou jusqu’à ce qu’il soit tendre et presque sec, puis refroidir.', 55, 3],
  ['sir', 'au fromage russe', 'с российским сыром', 's rossiyskim syrom', 'fromage russe', 260, 'g', 'Râper le fromage et le mélanger à une petite quantité de smetana avant de couvrir les pâtons.', 220, 16],
])

const pirozhkiVariants = makeVariants([
  ['yaitso', 'à l’œuf et à l’aneth', 'с яйцом и укропом', 's yaytsom i ukropom', 'œufs', 5, 'pièces', 'Cuire les œufs neuf minutes, les hacher avec l’aneth puis les mêler au chou refroidi.', 145, 13, [['aneth frais', 25, 'g']]],
  ['griby', 'aux champignons', 'с грибами', 's gribami', 'champignons forestiers', 320, 'g', 'Sauter les champignons jusqu’à évaporation complète puis les mélanger au chou.', 55, 6],
  ['kartofel', 'à la pomme de terre', 'с картофелем', 's kartofelem', 'pommes de terre', 420, 'g', 'Cuire et écraser les pommes de terre, puis les réunir au chou avant de refroidir la farce.', 110, 3],
  ['morkov', 'à la carotte', 'с морковью', 's morkovyu', 'carotte', 280, 'g', 'Râper la carotte et l’étuver avec le chou jusqu’à ce que la farce soit sèche.', 35, 1],
  ['grechka', 'au sarrasin', 'с гречкой', 's grechkoy', 'sarrasin cuit', 300, 'g', 'Mélanger le sarrasin cuit au chou étuvé et rectifier l’assaisonnement avant refroidissement.', 125, 5],
  ['govyadina', 'au bœuf', 'с говядиной', 's govyadinoy', 'bœuf haché', 340, 'g', 'Cuire complètement le bœuf haché avec l’oignon, l’égoutter puis le mélanger au chou.', 225, 27],
  ['kuritsa', 'au poulet', 'с курицей', 's kuritsey', 'poulet haché', 340, 'g', 'Cuire le poulet haché jusqu’à 74 °C, le laisser tiédir puis l’ajouter au chou.', 165, 28],
  ['ryba', 'au saumon', 'с лососем', 's lososem', 'saumon', 320, 'g', 'Cuire le saumon jusqu’à chair opaque, retirer les arêtes et l’émietter dans le chou.', 195, 32],
  ['yabloko', 'au chou et à la pomme', 'с капустой и яблоком', 's kapustoy i yablokom', 'pomme acidulée', 240, 'g', 'Râper la pomme et la cuire avec le chou pendant les cinq dernières minutes pour évaporer son jus.', 45, 1],
  ['tmin', 'au carvi', 'с тмином', 's tminom', 'graines de carvi', 14, 'g', 'Écraser légèrement le carvi et le faire revenir avec le chou pour libérer son parfum.', 5, 0],
])

const heartySoupVariants = makeVariants([
  ['govyadina', 'au bœuf', 'с говядиной', 's govyadinoy', 'paleron de bœuf', 520, 'g', 'Couper et saisir le bœuf, puis le laisser mijoter dans le bouillon jusqu’à tendreté complète.', 290, 38],
  ['svinina', 'au porc', 'со свининой', 'so svininoy', 'épaule de porc', 520, 'g', 'Dorer le porc en cubes puis le cuire dans la soupe jusqu’à atteindre 71 °C et devenir tendre.', 315, 34],
  ['kuritsa', 'au poulet', 'с курицей', 's kuritsey', 'hauts de cuisse de poulet', 560, 'g', 'Pocher le poulet dans le bouillon jusqu’à 74 °C, le désosser puis remettre la chair dans la soupe.', 235, 41],
  ['kolbasa', 'à la saucisse fumée', 'с копчёной колбасой', 's kopchyonoy kolbasoy', 'saucisse fumée', 340, 'g', 'Dorer les rondelles de saucisse jusqu’à cuisson complète puis les ajouter pour les quinze dernières minutes.', 300, 16],
  ['fasol', 'aux haricots blancs', 'с белой фасолью', 's beloy fasolyu', 'haricots blancs secs', 240, 'g', 'Tremper les haricots huit heures, jeter l’eau puis les cuire dans de l’eau neuve avant de les ajouter.', 175, 11, [], 480],
  ['griby', 'aux cèpes', 'с белыми грибами', 's belymi gribami', 'cèpes', 300, 'g', 'Brosser, trancher et dorer les cèpes jusqu’à évaporation avant de les réunir à la soupe.', 65, 8],
  ['perlovka', 'à l’orge perlé', 'с перловкой', 's perlovkoy', 'orge perlé', 180, 'g', 'Rincer et cuire l’orge séparément jusqu’à presque tendreté puis terminer sa cuisson dans la soupe.', 130, 4],
  ['repa', 'au navet', 'с репой', 's repoy', 'navet', 320, 'g', 'Tailler le navet en cubes égaux et l’ajouter assez tôt pour qu’il soit tendre sans se déliter.', 35, 2],
  ['ukrop', 'à l’aneth frais', 'с укропом', 's ukropom', 'aneth frais', 40, 'g', 'Ciseler l’aneth et en ajouter la moitié hors du feu, puis garder le reste pour les bols.', 12, 1],
  ['smetana', 'à la crème aigre', 'со сметаной', 'so smetanoy', 'smetana', 220, 'g', 'Détendre la smetana avec une louche de bouillon chaud puis la servir séparément sans la faire bouillir.', 155, 4],
])

const fishVariants = makeVariants([
  ['sudak', 'au sandre', 'с судаком', 's sudakom', 'filet de sandre', 620, 'g', 'Désarêter le sandre et le couper en gros morceaux réguliers afin qu’ils cuisent uniformément.', 170, 36],
  ['okun', 'à la perche', 'с окунем', 's okunem', 'filet de perche', 620, 'g', 'Désarêter la perche et la portionner sans déchirer sa chair délicate.', 165, 35],
  ['shchuka', 'au brochet', 'со щукой', 'so shchukoy', 'filet de brochet', 620, 'g', 'Retirer méticuleusement toutes les arêtes du brochet puis couper le filet en portions égales.', 160, 34],
  ['losos', 'au saumon', 'с лососем', 's lososem', 'filet de saumon', 620, 'g', 'Désarêter le saumon, retirer les parties grasses excédentaires et le portionner régulièrement.', 285, 39],
  ['forel', 'à la truite', 'с форелью', 's forelyu', 'filet de truite', 620, 'g', 'Désarêter la truite, conserver la peau si souhaité puis la couper en portions égales.', 245, 38],
  ['treska', 'au cabillaud', 'с треской', 's treskoy', 'filet de cabillaud', 640, 'g', 'Désarêter le cabillaud et le couper en gros morceaux qui resteront moelleux après cuisson.', 150, 35],
  ['nalim', 'à la lotte de rivière', 'с налимом', 's nalimom', 'filet de lotte de rivière', 620, 'g', 'Parer la lotte de rivière et la couper régulièrement en retirant toute membrane résistante.', 175, 36],
  ['sterlyad', 'au sterlet', 'со стерлядью', 'so sterlyadyu', 'filet de sterlet', 620, 'g', 'Vérifier le filet de sterlet, retirer les arêtes et le portionner avec précaution.', 220, 37],
  ['sig', 'au corégone', 'с сигом', 's sigom', 'filet de corégone', 620, 'g', 'Vérifier chaque filet de corégone, retirer les arêtes puis le couper en portions égales.', 205, 38],
  ['karp', 'à la carpe', 'с карпом', 's karpom', 'filet de carpe', 640, 'g', 'Désarêter soigneusement la carpe et la portionner en vérifiant chaque morceau au toucher.', 225, 36],
])

const coldSoupVariants = makeVariants([
  ['govyadina', 'au bœuf bouilli', 'с отварной говядиной', 's otvarnoy govyadinoy', 'bœuf maigre', 360, 'g', 'Pocher le bœuf jusqu’à cuisson complète, le refroidir rapidement puis le couper en petits dés.', 200, 29],
  ['kuritsa', 'au poulet', 'с курицей', 's kuritsey', 'blanc de poulet', 380, 'g', 'Pocher le poulet jusqu’à 74 °C, le refroidir puis le détailler en dés réguliers.', 165, 32],
  ['kolbasa', 'à la saucisse cuite', 'с варёной колбасой', 's varyonoy kolbasoy', 'saucisse cuite', 340, 'g', 'Vérifier la saucisse cuite, retirer son boyau puis la tailler en petits dés.', 285, 15],
  ['yazyk', 'à la langue de bœuf', 'с говяжьим языком', 's govyazhim yazykom', 'langue de bœuf cuite', 340, 'g', 'Peler la langue encore tiède, la refroidir rapidement puis la couper en dés fins.', 225, 24],
  ['redis', 'au radis croquant', 'с редисом', 's redisom', 'radis roses', 260, 'g', 'Couper les radis en petits dés et les garder au froid jusqu’au mélange final.', 20, 1],
  ['khren', 'au raifort', 'с хреном', 's khrenom', 'raifort râpé', 55, 'g', 'Délayer le raifort dans une louche de liquide froid puis l’incorporer progressivement.', 25, 1],
  ['gorchitsa', 'à la moutarde', 'с горчицей', 's gorchitsey', 'moutarde russe', 50, 'g', 'Mélanger la moutarde aux jaunes d’œufs prévus avant de la délayer avec le liquide froid.', 30, 1],
  ['griby', 'aux champignons salés', 'с солёными грибами', 's solyonymi gribami', 'champignons salés égouttés', 280, 'g', 'Rincer brièvement, presser et hacher les champignons salés avant de les ajouter.', 45, 5],
  ['ukrop', 'à l’aneth renforcé', 'с укропом', 's ukropom', 'aneth frais', 55, 'g', 'Ciseler l’aneth au dernier moment et l’incorporer juste avant le repos au froid.', 15, 1],
  ['raki', 'aux queues d’écrevisses', 'с раковыми шейками', 's rakovymi sheykami', 'queues d’écrevisses cuites', 260, 'g', 'Décortiquer et vérifier les queues d’écrevisses cuites, puis les garder au froid jusqu’au service.', 120, 24],
])

const mushroomVariants = makeVariants([
  ['belye', 'aux cèpes', 'с белыми грибами', 's belymi gribami', 'cèpes', 420, 'g', 'Brosser, trancher et dorer les cèpes pour concentrer leur saveur avant de mouiller.', 90, 10],
  ['lisichki', 'aux girolles', 'с лисичками', 's lisichkami', 'girolles', 420, 'g', 'Nettoyer soigneusement les girolles et les sauter jusqu’à évaporation complète de leur eau.', 80, 8],
  ['opyata', 'aux armillaires', 'с опятами', 's opyatami', 'armillaires comestibles certifiées', 420, 'g', 'Nettoyer et faire bouillir les armillaires dix minutes, jeter l’eau puis les ajouter à la soupe.', 80, 8],
  ['podberez', 'aux bolets du bouleau', 'с подберёзовиками', 's podberyozovikami', 'bolets du bouleau', 420, 'g', 'Parer les bolets, les couper et les dorer avant leur cuisson dans le bouillon.', 85, 9],
  ['gruzdi', 'aux lactaires salés', 'с солёными груздями', 's solyonymi gruzdyami', 'lactaires salés égouttés', 360, 'g', 'Rincer et presser les lactaires salés, les émincer puis réduire le sel de la base.', 70, 7],
  ['veshenki', 'aux pleurotes', 'с вёшенками', 's vyoshenkami', 'pleurotes', 420, 'g', 'Déchirer les pleurotes en bandes et les saisir vivement avant de les mettre dans la marmite.', 80, 10],
  ['shamp', 'aux champignons de Paris', 'с шампиньонами', 's shampinonami', 'champignons de Paris', 440, 'g', 'Émincer les champignons de Paris et les dorer par petites quantités pour éviter qu’ils ne bouillent.', 85, 11],
  ['grechka', 'au sarrasin', 'с гречкой', 's grechkoy', 'sarrasin', 160, 'g', 'Torréfier le sarrasin à sec puis le cuire directement dans le bouillon jusqu’à tendreté.', 120, 5],
  ['perlovka', 'à l’orge perlé', 'с перловкой', 's perlovkoy', 'orge perlé', 170, 'g', 'Tremper l’orge quatre heures, jeter l’eau puis le cuire dans la soupe jusqu’à tendreté.', 125, 4, [], 240],
  ['kartofel', 'aux pommes de terre', 'с картофелем', 's kartofelem', 'pommes de terre', 480, 'g', 'Tailler les pommes de terre en cubes égaux et les cuire dans le bouillon jusqu’à cœur tendre.', 125, 4],
])

const peaSoupVariants = makeVariants([
  ['rebra', 'aux côtes de porc fumées', 'с копчёными рёбрышками', 's kopchyonymi ryobrishkami', 'côtes de porc fumées', 520, 'g', 'Faire frémir les côtes fumées jusqu’à tendreté, retirer les os et remettre la viande dans la soupe.', 335, 29],
  ['rulka', 'au jarret fumé', 'с копчёной рулькой', 's kopchyonoy rulkoy', 'jarret de porc fumé', 560, 'g', 'Pocher le jarret jusqu’à tendreté, retirer peau et os puis effilocher la viande dans la soupe.', 350, 31],
  ['kolbasa', 'à la saucisse fumée', 'с копчёной колбасой', 's kopchyonoy kolbasoy', 'saucisse fumée', 340, 'g', 'Dorer les rondelles de saucisse jusqu’à cuisson complète puis les ajouter en fin de mijotage.', 300, 16],
  ['bekon', 'au lard fumé', 'с копчёным беконом', 's kopchyonym bekonom', 'lard fumé', 220, 'g', 'Faire fondre et dorer le lard, égoutter l’excès de graisse puis le répartir dans la soupe.', 320, 12],
  ['kuritsa', 'au poulet', 'с курицей', 's kuritsey', 'hauts de cuisse de poulet', 520, 'g', 'Pocher le poulet jusqu’à 74 °C, le désosser puis remettre la chair effilochée dans la marmite.', 220, 38],
  ['govyadina', 'au bœuf', 'с говядиной', 's govyadinoy', 'paleron de bœuf', 500, 'g', 'Dorer puis mijoter le bœuf jusqu’à tendreté complète avant de le couper dans la soupe.', 280, 36],
  ['griby', 'aux champignons', 'с грибами', 's gribami', 'champignons forestiers', 360, 'g', 'Sauter les champignons jusqu’à évaporation puis les cuire avec les pois pendant vingt minutes.', 65, 8],
  ['grenki', 'aux croûtons de seigle', 'с ржаными гренками', 's rzhanymi grenkami', 'pain de seigle', 240, 'g', 'Couper le pain en cubes, le sécher au four et servir les croûtons séparément pour qu’ils restent croustillants.', 165, 5],
  ['repa', 'au navet rôti', 'с печёной репой', 's pechyonoy repoy', 'navet', 360, 'g', 'Rôtir le navet en dés jusqu’à coloration puis l’ajouter durant les dix dernières minutes.', 40, 2],
  ['ukrop', 'à l’aneth et à l’ail', 'с укропом и чесноком', 's ukropom i chesnokom', 'aneth frais', 40, 'g', 'Ciseler l’aneth avec l’ail supplémentaire et les ajouter hors du feu.', 15, 1, [['ail', 18, 'g']]],
])

const pelmeniVariants = makeVariants([
  ['sibir', 'sibériens au bœuf et au porc', 'сибирские с говядиной и свининой', 'sibirskie s govyadinoy i svininoy', 'mélange bœuf et porc haché', 620, 'g', 'Pétrir les viandes avec l’oignon et un peu d’eau glacée jusqu’à farce homogène, puis maintenir au froid.', 390, 37],
  ['govyadina', 'au bœuf', 'с говядиной', 's govyadinoy', 'bœuf haché', 620, 'g', 'Mélanger le bœuf avec l’oignon râpé et l’eau glacée sans tasser excessivement la farce.', 335, 40],
  ['svinina', 'au porc', 'со свининой', 'so svininoy', 'porc haché', 620, 'g', 'Assaisonner le porc, le pétrir brièvement avec l’oignon puis le garder à moins de 4 °C.', 410, 34],
  ['baranina', 'à l’agneau', 'с бараниной', 's baraninoy', 'agneau haché', 620, 'g', 'Mélanger l’agneau avec l’oignon finement râpé puis réfrigérer la farce avant le façonnage.', 400, 35],
  ['olenina', 'au gibier sibérien', 'с олениной', 's oleninoy', 'viande de gibier hachée', 620, 'g', 'Mélanger le gibier maigre avec le beurre supplémentaire râpé afin de garder la farce juteuse.', 315, 43, [['beurre', 55, 'g']]],
  ['kuritsa', 'au poulet', 'с курицей', 's kuritsey', 'poulet haché', 620, 'g', 'Assaisonner le poulet avec l’oignon, travailler brièvement la farce puis la maintenir au froid jusqu’au façonnage.', 275, 46],
  ['shchuka', 'au brochet', 'со щукой', 'so shchukoy', 'filet de brochet sans arêtes', 620, 'g', 'Vérifier les arêtes, hacher le brochet avec l’oignon puis garder la farce très froide.', 180, 38],
  ['griby', 'aux champignons', 'с грибами', 's gribami', 'champignons forestiers', 620, 'g', 'Hacher et cuire les champignons jusqu’à préparation sèche, puis les refroidir complètement.', 105, 12],
  ['kapusta', 'au chou étuvé', 'с капустой', 's kapustoy', 'chou blanc', 650, 'g', 'Émincer et étuver le chou jusqu’à tendreté et évaporation, puis refroidir la farce.', 85, 5],
  ['kartofel', 'à la pomme de terre', 'с картофелем', 's kartofelem', 'pommes de terre', 650, 'g', 'Cuire, égoutter et écraser les pommes de terre avec l’oignon doré, puis refroidir.', 170, 5],
])

const golubtsyVariants = makeVariants([
  ['govyadina', 'au bœuf et au riz', 'с говядиной и рисом', 's govyadinoy i risom', 'bœuf haché', 520, 'g', 'Assaisonner le bœuf et le mélanger au riz précuit sans compacter excessivement la farce.', 285, 34],
  ['svinina', 'au porc et au riz', 'со свининой и рисом', 'so svininoy i risom', 'porc haché', 520, 'g', 'Assaisonner le porc et le mélanger au riz précuit, puis maintenir la farce au froid.', 335, 30],
  ['smes', 'à la farce mixte', 'со смешанным фаршем', 'so smeshannym farshem', 'mélange bœuf et porc haché', 520, 'g', 'Pétrir brièvement les deux viandes avec le riz et l’oignon avant de garnir les feuilles.', 310, 32],
  ['kuritsa', 'au poulet et au sarrasin', 'с курицей и гречкой', 's kuritsey i grechkoy', 'poulet haché', 500, 'g', 'Mélanger le poulet au sarrasin cuit et maintenir cette farce souple au réfrigérateur.', 230, 38, [['sarrasin cuit', 260, 'g']]],
  ['indeika', 'à la dinde et à l’orge', 'с индейкой и перловкой', 's indeykoy i perlovkoy', 'dinde hachée', 500, 'g', 'Associer la dinde à l’orge précuit et assaisonner uniformément avant le roulage.', 240, 39, [['orge perlé cuit', 260, 'g']]],
  ['baranina', 'à l’agneau', 'с бараниной', 's baraninoy', 'agneau haché', 520, 'g', 'Mélanger l’agneau avec le riz et les aromates puis garder la farce froide avant le roulage.', 340, 32],
  ['griby', 'aux champignons et au sarrasin', 'с грибами и гречкой', 's gribami i grechkoy', 'champignons forestiers', 440, 'g', 'Sauter les champignons jusqu’à sec puis les associer au sarrasin cuit avant de rouler.', 90, 9, [['sarrasin cuit', 300, 'g']]],
  ['chechevitsa', 'aux lentilles et au riz', 'с чечевицей и рисом', 's chechevitsey i risom', 'lentilles vertes cuites', 420, 'g', 'Égoutter les lentilles, les mélanger au riz précuit puis garnir les feuilles sans trop les serrer.', 170, 12],
  ['ryba', 'au sandre et au riz', 'с судаком и рисом', 's sudakom i risom', 'filet de sandre sans arêtes', 520, 'g', 'Hacher grossièrement le sandre désarêté avec le riz et cuire jusqu’à chair opaque.', 180, 34],
  ['psheno', 'au millet et aux champignons', 'с пшеном и грибами', 's pshenom i gribami', 'millet cuit', 320, 'g', 'Mélanger le millet aux champignons supplémentaires dorés puis garnir les feuilles blanchies.', 155, 6, [['champignons bruns', 320, 'g']]],
])

const stroganoffVariants = makeVariants([
  ['shamp', 'aux champignons de Paris', 'с шампиньонами', 's shampinonami', 'champignons de Paris', 320, 'g', 'Saisir les champignons à part jusqu’à coloration puis les réunir à la sauce en fin de cuisson.', 60, 7],
  ['belye', 'aux cèpes', 'с белыми грибами', 's belymi gribami', 'cèpes', 300, 'g', 'Dorer les cèpes à feu vif puis les ajouter à la sauce sans prolonger la cuisson du bœuf.', 65, 8],
  ['gorchitsa', 'à la moutarde russe', 'с русской горчицей', 's russkoy gorchitsey', 'moutarde forte', 45, 'g', 'Délayer la moutarde dans la smetana avant de l’incorporer hors de l’ébullition.', 25, 1],
  ['ogurets', 'aux concombres marinés', 'с солёными огурцами', 's solyonymi ogurtsami', 'concombres marinés', 220, 'g', 'Tailler les concombres en julienne et les ajouter durant les deux dernières minutes.', 20, 1],
  ['tomat', 'à la tomate', 'с томатной пастой', 's tomatnoy pastoy', 'concentré de tomate', 70, 'g', 'Caraméliser brièvement le concentré avec l’oignon avant de déglacer.', 40, 2],
  ['ukrop', 'à l’aneth', 'с укропом', 's ukropom', 'aneth frais', 35, 'g', 'Ciseler l’aneth et l’ajouter hors du feu pour ne pas ternir son parfum.', 12, 1],
  ['paprika', 'au paprika doux', 'со сладкой паприкой', 'so sladkoy paprikoy', 'paprika doux', 10, 'g', 'Ajouter le paprika aux oignons et le chauffer trente secondes sans le brûler.', 5, 0],
  ['luk', 'aux oignons fondants', 'с томлёным луком', 's tomlyonym lukom', 'oignon supplémentaire', 300, 'g', 'Cuire lentement l’oignon supplémentaire jusqu’à blond foncé avant de saisir le bœuf.', 45, 1],
  ['khren', 'au raifort', 'с хреном', 's khrenom', 'raifort râpé', 50, 'g', 'Mélanger le raifort à la smetana et l’incorporer après avoir coupé le feu.', 25, 1],
  ['grechka', 'avec sarrasin grillé', 'с гречневой кашей', 's grechnevoy kashey', 'sarrasin', 260, 'g', 'Torréfier et cuire le sarrasin séparément, puis le servir sous le bœuf et sa sauce.', 190, 7],
])

const cutletVariants = makeVariants([
  ['klassika', 'classiques au beurre', 'классические сливочные', 'klassicheskie slivochnye', 'beurre supplémentaire', 80, 'g', 'Râper le beurre très froid dans la farce et la remettre au froid avant de façonner.', 145, 1],
  ['ukrop', 'à l’aneth', 'с укропом', 's ukropom', 'aneth frais', 35, 'g', 'Ciseler l’aneth et le répartir dans la farce sans la pétrir excessivement.', 12, 1],
  ['griby', 'aux champignons', 'с грибами', 's gribami', 'champignons forestiers', 260, 'g', 'Dorer les champignons jusqu’à préparation sèche, les refroidir puis les enfermer au centre.', 50, 5],
  ['syr', 'au fromage', 'с сыром', 's syrom', 'fromage russe', 180, 'g', 'Couper le fromage en bâtonnets et en enfermer un au centre de chaque kotleta.', 155, 11],
  ['chesnok', 'à l’ail rôti', 'с печёным чесноком', 's pechyonym chesnokom', 'ail rôti', 60, 'g', 'Écraser l’ail rôti refroidi et le mélanger doucement à la farce.', 25, 1],
  ['luk', 'à l’oignon doré', 'с жареным луком', 's zharenym lukom', 'oignon', 260, 'g', 'Dorer lentement l’oignon, le refroidir entièrement puis l’incorporer à la farce.', 40, 1],
  ['grechka', 'au sarrasin', 'с гречкой', 's grechkoy', 'sarrasin cuit', 260, 'g', 'Refroidir le sarrasin cuit puis l’incorporer à la farce pour obtenir une texture plus rustique.', 110, 4],
  ['tvorog', 'au tvorog', 'с творогом', 's tvorogom', 'tvorog', 200, 'g', 'Égoutter le tvorog puis le répartir dans la farce pour maintenir son moelleux.', 130, 15],
  ['paprika', 'au paprika doux', 'со сладкой паприкой', 'so sladkoy paprikoy', 'paprika doux', 10, 'g', 'Tamiser le paprika dans la farce et mélanger brièvement pour le répartir.', 5, 0],
  ['gorchitsa', 'à la moutarde', 'с горчицей', 's gorchitsey', 'moutarde douce', 45, 'g', 'Mélanger la moutarde à la crème de la base avant de l’incorporer à la farce.', 25, 1],
])

const roastVariants = makeVariants([
  ['govyadina', 'au bœuf', 'с говядиной', 's govyadinoy', 'paleron de bœuf', 680, 'g', 'Couper le bœuf en cubes et le dorer par petites quantités avant de le répartir dans les cocottes.', 380, 49],
  ['svinina', 'au porc', 'со свининой', 'so svininoy', 'épaule de porc', 680, 'g', 'Couper le porc en cubes réguliers et les saisir sur toutes leurs faces avant la cuisson en cocotte.', 410, 43],
  ['kuritsa', 'au poulet', 'с курицей', 's kuritsey', 'hauts de cuisse de poulet', 720, 'g', 'Désosser et dorer les morceaux de poulet sans chercher à les cuire entièrement à la poêle.', 315, 52],
  ['baranina', 'à l’agneau', 'с бараниной', 's baraninoy', 'épaule d’agneau', 680, 'g', 'Parer l’agneau, le couper en cubes puis le saisir vivement avant de le mettre en cocotte.', 430, 43],
  ['krolik', 'au lapin', 'с кроликом', 's krolikom', 'lapin découpé', 720, 'g', 'Sécher et dorer les morceaux de lapin sur toutes leurs faces avant la cuisson couverte.', 300, 50],
  ['utka', 'au canard', 'с уткой', 's utkoy', 'canard désossé', 700, 'g', 'Dorer le canard, retirer l’excès de graisse puis le répartir avec les légumes.', 480, 42],
  ['indeika', 'à la dinde', 'с индейкой', 's indeykoy', 'haut de cuisse de dinde', 700, 'g', 'Couper et dorer la dinde en plusieurs fois avant de la répartir dans les cocottes.', 310, 53],
  ['olenina', 'au gibier', 'с олениной', 's oleninoy', 'viande de gibier', 680, 'g', 'Parer le gibier, le couper régulièrement puis le saisir à feu vif sans le cuire à cœur.', 330, 49],
  ['griby', 'aux champignons', 'с грибами', 's gribami', 'champignons forestiers', 560, 'g', 'Dorer les champignons séparément jusqu’à évaporation de leur eau avant de les mettre en cocotte.', 100, 13],
  ['fasol', 'aux haricots blancs', 'с белой фасолью', 's beloy fasolyu', 'haricots blancs secs', 280, 'g', 'Tremper les haricots huit heures, jeter l’eau puis les précuire vingt minutes avant la cocotte.', 200, 13, [], 480],
])

const merchantBuckwheatVariants = makeVariants([
  ['svinina', 'au porc', 'со свининой', 'so svininoy', 'épaule de porc', 520, 'g', 'Dorer le porc en petits cubes puis le cuire avec le sarrasin jusqu’à 71 °C.', 315, 34],
  ['govyadina', 'au bœuf', 'с говядиной', 's govyadinoy', 'paleron de bœuf', 520, 'g', 'Saisir le bœuf puis le laisser mijoter presque à tendreté avant d’ajouter le sarrasin.', 290, 38],
  ['kuritsa', 'au poulet', 'с курицей', 's kuritsey', 'hauts de cuisse de poulet', 540, 'g', 'Dorer le poulet, le désosser après cuisson complète puis le mêler au sarrasin.', 235, 41],
  ['indeika', 'à la dinde', 'с индейкой', 's indeykoy', 'haut de cuisse de dinde', 540, 'g', 'Dorer la dinde en cubes et vérifier 74 °C à cœur avant le repos final.', 240, 42],
  ['utka', 'au canard', 'с уткой', 's utkoy', 'magret de canard', 500, 'g', 'Saisir le canard, retirer l’excès de graisse puis terminer sa cuisson avec la céréale.', 375, 31],
  ['griby', 'aux champignons', 'с грибами', 's gribami', 'champignons forestiers', 480, 'g', 'Sauter les champignons jusqu’à coloration et les incorporer au sarrasin cuit.', 85, 11],
  ['pechen', 'au foie de volaille', 'с куриной печенью', 's kurinoy pechenyu', 'foies de volaille', 460, 'g', 'Parer et saisir les foies jusqu’à cuisson complète mais encore moelleuse, puis les ajouter en fin de cuisson.', 260, 34],
  ['kolbasa', 'à la saucisse fumée', 'с копчёной колбасой', 's kopchyonoy kolbasoy', 'saucisse fumée', 360, 'g', 'Dorer les rondelles de saucisse puis les enfouir dans le sarrasin pour les dix dernières minutes.', 315, 18],
  ['fasol', 'aux haricots blancs', 'с белой фасолью', 's beloy fasolyu', 'haricots blancs cuits', 420, 'g', 'Égoutter les haricots cuits et les ajouter au sarrasin sans les écraser.', 190, 12],
  ['tykva', 'à la courge et aux champignons', 'с тыквой и грибами', 's tykvoy i gribami', 'courge', 420, 'g', 'Rôtir la courge et dorer les champignons supplémentaires avant de les mêler au sarrasin.', 75, 3, [['champignons bruns', 300, 'g']]],
])

const navyPastaVariants = makeVariants([
  ['govyadina', 'au bœuf', 'с говядиной', 's govyadinoy', 'bœuf haché', 560, 'g', 'Cuire le bœuf en l’émiettant jusqu’à évaporation de son jus avant de le mélanger aux pâtes.', 365, 43],
  ['svinina', 'au porc', 'со свининой', 'so svininoy', 'porc haché', 560, 'g', 'Cuire le porc haché jusqu’à 71 °C et légère coloration avant d’ajouter les pâtes.', 430, 37],
  ['smes', 'à la viande mixte', 'со смешанным фаршем', 'so smeshannym farshem', 'mélange bœuf et porc haché', 560, 'g', 'Faire revenir la farce mixte jusqu’à cuisson complète et texture grumeleuse.', 395, 40],
  ['kuritsa', 'au poulet', 'с курицей', 's kuritsey', 'poulet haché', 560, 'g', 'Cuire le poulet haché jusqu’à 74 °C, puis l’enrober des sucs d’oignon.', 300, 44],
  ['indeika', 'à la dinde', 'с индейкой', 's indeykoy', 'dinde hachée', 560, 'g', 'Cuire la dinde jusqu’à 74 °C en séparant bien les grains de viande.', 305, 45],
  ['baranina', 'à l’agneau', 'с бараниной', 's baraninoy', 'agneau haché', 560, 'g', 'Dorer l’agneau haché, égoutter l’excès de graisse puis ajouter les pâtes.', 435, 37],
  ['tushenka', 'au bœuf mijoté en conserve', 'с говяжьей тушёнкой', 's govyazhey tushyonkoy', 'bœuf mijoté en conserve', 520, 'g', 'Réchauffer le bœuf en conserve jusqu’à frémissement et l’effilocher avant d’ajouter les pâtes.', 390, 38],
  ['pechen', 'au foie', 'с печенью', 's pechenyu', 'foie de bœuf', 520, 'g', 'Parer et cuire complètement le foie, puis le hacher finement avec les oignons dorés.', 310, 42],
  ['griby', 'aux champignons', 'с грибами', 's gribami', 'champignons forestiers', 520, 'g', 'Hacher et saisir les champignons jusqu’à préparation sèche avant de mélanger aux pâtes.', 90, 12],
  ['chechevitsa', 'aux lentilles', 'с чечевицей', 's chechevitsey', 'lentilles vertes cuites', 480, 'g', 'Égoutter et écraser grossièrement les lentilles, puis les faire revenir avec l’oignon.', 195, 14],
])

const breakfastFamilies: readonly RussianFamily[] = [
  family({
    key: 'breakfast-blini', title: 'Blini russes levés', nativeTitle: 'Русские дрожжевые блины', romanizedTitle: 'Russkie drozhzhevye bliny',
    description: 'Des crêpes russes souples et finement alvéolées, préparées avec une pâte levée puis cuites une à une sur une poêle bien chaude.',
    culturalNote: 'Les blini sont liés à la semaine de Maslenitsa, mais se servent aussi toute l’année; les farines et garnitures varient depuis longtemps selon les foyers russes.',
    category: 'Crêpes levées', mealType: 'breakfast', region: 'Russie centrale', style: 'Cuisine russe traditionnelle',
    baseIngredients: ingredients(['farine de blé', 360, 'g'], ['lait entier', 620, 'ml'], ['œufs', 3, 'pièces'], ['levure boulangère sèche', 7, 'g'], ['beurre', 70, 'g'], ['sucre', 25, 'g'], ['sel fin', 7, 'g'], ['huile neutre', 30, 'ml']),
    steps: [
      'Tiédir le lait, y dissoudre levure et sucre, ajouter la moitié de la farine puis laisser fermenter quarante-cinq minutes à couvert.',
      'Ajouter les œufs, le sel, le beurre fondu et la farine restante; mélanger jusqu’à pâte lisse puis laisser lever encore trente minutes.',
      '{{variantAction}}',
      'Chauffer une poêle légèrement huilée, verser une fine louche de pâte et cuire chaque face jusqu’à coloration blonde.',
      'Empiler les blini sous un linge propre et servir immédiatement la version {{variant}} sans les laisser se dessécher.',
    ],
    variants: bliniVariants, prepTime: 25, cookTime: 35, waitTime: 75, baseCalories: 360, baseProtein: 12,
    photoQueries: ['Russian yeast blini pancakes', 'Русские дрожжевые блины', 'Blini Maslenitsa Russian cuisine'],
  }),
  family({
    key: 'breakfast-oladi', title: 'Oladi matinaux au kéfir', nativeTitle: 'Оладьи на кефире', romanizedTitle: 'Oladi na kefire',
    description: 'De petits beignets épais au kéfir, gonflés au bicarbonate et poêlés par portions pour obtenir un bord doré et un centre moelleux.',
    culturalNote: 'Les oladi constituent un petit-déjeuner domestique répandu en Russie; plus épais que les blini, ils accueillent aussi bien des ajouts sucrés que salés.',
    category: 'Petites crêpes épaisses', mealType: 'breakfast', region: 'Diffusion nationale', style: 'Cuisine familiale russe',
    baseIngredients: ingredients(['farine de blé', 380, 'g'], ['kéfir', 520, 'ml'], ['œufs', 2, 'pièces'], ['sucre', 30, 'g'], ['bicarbonate alimentaire', 6, 'g'], ['sel fin', 6, 'g'], ['huile de tournesol', 90, 'ml']),
    steps: [
      'Sortir le kéfir vingt minutes avant usage, le fouetter avec les œufs, le sucre et le sel sans chercher à l’aérer.',
      'Tamiser farine et bicarbonate, les incorporer sans excès puis laisser la pâte reposer dix minutes.',
      '{{variantAction}}',
      'Déposer la pâte par cuillerées dans une poêle huilée et cuire à feu moyen jusqu’à bulles visibles avant de retourner.',
      'Égoutter brièvement les oladi et servir la version {{variant}} chaude, avec une mie entièrement cuite.',
    ],
    variants: oladiVariants, prepTime: 18, cookTime: 28, waitTime: 10, baseCalories: 390, baseProtein: 11,
    photoQueries: ['Russian oladi kefir pancakes', 'Оладьи на кефире', 'Russian fluffy oladyi breakfast'],
  }),
  family({
    key: 'breakfast-syrniki', title: 'Syrniki du petit-déjeuner', nativeTitle: 'Сырники из творога', romanizedTitle: 'Syrniki iz tvoroga',
    description: 'Des galettes de tvorog légèrement farinées, façonnées sans trop travailler le fromage puis dorées doucement pour garder un cœur tendre.',
    culturalNote: 'Les syrniki sont un classique du petit-déjeuner russe et postsoviétique; un tvorog bien égoutté permet de limiter la farine et de préserver leur texture.',
    category: 'Galettes de fromage frais', mealType: 'breakfast', region: 'Diffusion nationale', style: 'Cuisine familiale russe',
    baseIngredients: ingredients(['tvorog égoutté', 720, 'g'], ['farine de blé', 120, 'g'], ['œufs', 2, 'pièces'], ['sucre', 55, 'g'], ['smetana', 180, 'g'], ['huile de tournesol', 55, 'ml'], ['sel fin', 4, 'g']),
    steps: [
      'Presser le tvorog dans une étamine si nécessaire puis l’écraser avec les œufs, le sucre et le sel.',
      'Ajouter la farine en gardant vingt grammes pour le façonnage, mélanger brièvement puis laisser reposer vingt minutes au frais.',
      '{{variantAction}}',
      'Former douze disques farinés et les cuire dans l’huile à feu moyen quatre minutes par face jusqu’à cœur chaud.',
      'Servir les syrniki {{variant}} avec la smetana, après avoir vérifié que le centre n’est plus pâteux.',
    ],
    variants: dairyVariants, prepTime: 25, cookTime: 20, waitTime: 20, baseCalories: 430, baseProtein: 29,
    photoQueries: ['Russian syrniki tvorog pancakes', 'Сырники из творога', 'Syrniki cottage cheese breakfast'],
  }),
  family({
    key: 'breakfast-grechnevaya-kasha', title: 'Kacha de sarrasin friable', nativeTitle: 'Рассыпчатая гречневая каша', romanizedTitle: 'Rassypchataya grechnevaya kasha',
    description: 'Du sarrasin torréfié cuit par absorption, avec des grains séparés et une finition beurrée qui constitue un petit-déjeuner russe nourrissant.',
    culturalNote: 'La kacha de sarrasin tient une place majeure dans la cuisine quotidienne russe; la torréfaction préalable renforce son parfum de noisette sans ajout d’arôme.',
    category: 'Bouillies de céréales', mealType: 'breakfast', region: 'Russie centrale', style: 'Cuisine russe quotidienne',
    baseIngredients: ingredients(['sarrasin décortiqué', 320, 'g'], ['eau', 700, 'ml'], ['beurre', 55, 'g'], ['sel fin', 7, 'g'], ['feuilles de laurier', 2, 'pièces'], ['smetana', 160, 'g']),
    steps: [
      'Trier le sarrasin, le rincer rapidement puis le torréfier à sec jusqu’à parfum net sans brûler les grains.',
      'Porter l’eau au frémissement avec sel et laurier, verser le sarrasin puis couvrir hermétiquement.',
      '{{variantAction}}',
      'Cuire dix-huit minutes à feu très doux sans remuer, couper le feu puis laisser gonfler dix minutes sous couvercle.',
      'Égrener au beurre et servir la kacha {{variant}} avec la smetana ou sa garniture salée selon la variante.',
    ],
    variants: porridgeVariants, prepTime: 12, cookTime: 28, waitTime: 10, baseCalories: 385, baseProtein: 12,
    photoQueries: ['Russian buckwheat kasha bowl', 'Гречневая каша рассыпчатая', 'Russian grechka breakfast porridge'],
  }),
  family({
    key: 'breakfast-pshennaya-tykva', title: 'Kacha de millet à la courge', nativeTitle: 'Пшённая каша с тыквой', romanizedTitle: 'Pshyonnaya kasha s tykvoy',
    description: 'Du millet soigneusement rincé mijote avec du lait et de la courge jusqu’à une consistance crémeuse, sans perdre complètement la texture des grains.',
    culturalNote: 'La kacha de millet à la courge est une préparation familiale ancienne, adaptée aux récoltes d’automne et souvent cuite longuement dans un récipient épais.',
    category: 'Bouillies de millet', mealType: 'breakfast', region: 'Russie centrale et Volga', style: 'Cuisine paysanne russe',
    baseIngredients: ingredients(['millet', 260, 'g'], ['courge', 480, 'g'], ['lait entier', 780, 'ml'], ['eau', 400, 'ml'], ['beurre', 55, 'g'], ['sucre', 30, 'g'], ['sel fin', 6, 'g']),
    steps: [
      'Rincer le millet plusieurs fois puis l’ébouillanter une minute et l’égoutter pour atténuer son amertume.',
      'Couper la courge en petits dés, la cuire dix minutes dans l’eau puis ajouter le lait chaud et le millet.',
      '{{variantAction}}',
      'Mijoter trente minutes à feu très doux en remuant régulièrement, jusqu’à millet tendre et courge fondante.',
      'Incorporer le beurre, laisser reposer dix minutes à couvert puis servir la kacha {{variant}}.',
    ],
    variants: sweetPorridgeVariants, prepTime: 18, cookTime: 42, waitTime: 10, baseCalories: 410, baseProtein: 11,
    season: 'Automne', photoQueries: ['Russian millet pumpkin porridge', 'Пшённая каша с тыквой', 'Pshennaya kasha pumpkin milk'],
  }),
  family({
    key: 'breakfast-gurievskaya-kasha', title: 'Kacha de Gouriev au four', nativeTitle: 'Гурьевская каша', romanizedTitle: 'Gurievskaya kasha',
    description: 'Une semoule au lait montée en couches avec des mousses de lait cuit, puis gratinée au four selon la tradition du dessert-déjeuner de Gouriev.',
    culturalNote: 'La kacha de Gouriev apparaît dans la cuisine russe du XIXe siècle; sa signature vient des fines mousses prélevées successivement sur du lait chauffé.',
    category: 'Kachas festives', mealType: 'breakfast', region: 'Moscou et Russie impériale', style: 'Cuisine russe historique',
    baseIngredients: ingredients(['semoule de blé', 190, 'g'], ['lait entier', 1200, 'ml'], ['crème entière', 300, 'ml'], ['beurre', 55, 'g'], ['sucre', 90, 'g'], ['amandes', 90, 'g'], ['sel fin', 4, 'g']),
    steps: [
      'Chauffer huit cents millilitres de lait, verser la semoule en pluie et cuire huit minutes en remuant jusqu’à épaississement.',
      'Verser le lait restant avec la crème dans un plat large, chauffer au four et prélever plusieurs mousses dorées au fur et à mesure.',
      '{{variantAction}}',
      'Alterner semoule, mousses de lait, amandes et préparation {{variant}} dans un plat beurré.',
      'Cuire vingt minutes à 190 °C jusqu’à surface dorée, laisser reposer dix minutes puis servir tiède.',
    ],
    variants: sweetPorridgeVariants, prepTime: 35, cookTime: 55, waitTime: 10, baseCalories: 590, baseProtein: 16,
    difficulty: 'Intermédiaire', budget: 'Moyen', photoQueries: ['Russian Guryev porridge', 'Гурьевская каша', 'Guriev kasha semolina baked milk foam'],
  }),
  family({
    key: 'breakfast-mannaya-kasha', title: 'Semoule au lait russe', nativeTitle: 'Манная каша на молоке', romanizedTitle: 'Mannaya kasha na moloke',
    description: 'Une bouillie de semoule très lisse, cuite dans du lait à petit feu et fouettée avec précision pour éviter les grumeaux et la peau en surface.',
    culturalNote: 'La mannaya kasha est un petit-déjeuner domestique répandu depuis l’époque soviétique; sa texture dépend surtout du versement en pluie et du fouettage continu.',
    category: 'Bouillies de semoule', mealType: 'breakfast', region: 'Diffusion nationale', style: 'Cuisine familiale russe',
    baseIngredients: ingredients(['semoule de blé fine', 170, 'g'], ['lait entier', 950, 'ml'], ['eau', 220, 'ml'], ['beurre', 50, 'g'], ['sucre', 40, 'g'], ['sel fin', 5, 'g']),
    steps: [
      'Rincer une casserole épaisse à l’eau froide, y verser lait et eau puis porter juste sous l’ébullition.',
      'Mélanger semoule, sucre et sel puis verser en pluie tout en fouettant sans interruption.',
      '{{variantAction}}',
      'Cuire huit minutes à feu doux en remuant jusque dans les angles, jusqu’à texture nappante et grains tendres.',
      'Ajouter le beurre, laisser reposer cinq minutes à couvert puis servir la semoule {{variant}}.',
    ],
    variants: sweetPorridgeVariants, prepTime: 10, cookTime: 15, waitTime: 5, baseCalories: 330, baseProtein: 10,
    photoQueries: ['Russian semolina milk porridge', 'Манная каша на молоке', 'Mannaya kasha Russian breakfast'],
  }),
  family({
    key: 'breakfast-risovaya-kasha', title: 'Kacha de riz au lait', nativeTitle: 'Рисовая молочная каша', romanizedTitle: 'Risovaya molochnaya kasha',
    description: 'Du riz rond cuit d’abord à l’eau puis longuement au lait, jusqu’à une bouillie souple aux grains fondants mais encore discernables.',
    culturalNote: 'La kacha de riz au lait appartient au répertoire matinal russe; la cuisson en deux liquides limite l’accrochage et permet au grain de s’attendrir régulièrement.',
    category: 'Bouillies de riz', mealType: 'breakfast', region: 'Diffusion nationale', style: 'Cuisine familiale russe',
    baseIngredients: ingredients(['riz rond', 260, 'g'], ['eau', 520, 'ml'], ['lait entier', 760, 'ml'], ['beurre', 55, 'g'], ['sucre', 40, 'g'], ['sel fin', 5, 'g']),
    steps: [
      'Rincer le riz jusqu’à eau presque claire, le mettre dans l’eau avec le sel puis cuire dix minutes à faible frémissement.',
      'Ajouter progressivement le lait chaud et poursuivre la cuisson sans couvercle en remuant régulièrement.',
      '{{variantAction}}',
      'Cuire encore vingt-cinq minutes jusqu’à grains tendres et consistance crémeuse, en ajoutant un peu d’eau si nécessaire.',
      'Incorporer le beurre, laisser gonfler dix minutes puis servir la kacha de riz {{variant}}.',
    ],
    variants: sweetPorridgeVariants, prepTime: 12, cookTime: 38, waitTime: 10, baseCalories: 375, baseProtein: 10,
    photoQueries: ['Russian rice milk porridge', 'Рисовая молочная каша', 'Risovaya kasha Russian breakfast'],
  }),
  family({
    key: 'breakfast-ovsyanaya-kasha', title: 'Kacha d’avoine russe', nativeTitle: 'Овсяная каша', romanizedTitle: 'Ovsyanaya kasha',
    description: 'Des flocons d’avoine épais mijotés avec lait et eau jusqu’à une texture crémeuse, puis reposés pour que les grains s’hydratent sans se déliter.',
    culturalNote: 'L’avoine fait partie des céréales adaptées aux climats russes; cette kacha moderne prolonge une tradition plus ancienne de gruaux et de tolokno.',
    category: 'Bouillies d’avoine', mealType: 'breakfast', region: 'Nord et Russie centrale', style: 'Cuisine russe quotidienne',
    baseIngredients: ingredients(['flocons d’avoine épais', 280, 'g'], ['lait entier', 700, 'ml'], ['eau', 420, 'ml'], ['beurre', 45, 'g'], ['sucre', 30, 'g'], ['sel fin', 5, 'g']),
    steps: [
      'Porter l’eau et le lait au frémissement dans une casserole épaisse en surveillant pour éviter le débordement.',
      'Ajouter l’avoine et le sel, baisser le feu puis remuer afin que les flocons restent bien immergés.',
      '{{variantAction}}',
      'Cuire douze minutes à faible frémissement jusqu’à texture crémeuse mais encore structurée.',
      'Couper le feu, ajouter le beurre, laisser reposer cinq minutes puis servir la kacha {{variant}}.',
    ],
    variants: sweetPorridgeVariants, prepTime: 8, cookTime: 16, waitTime: 5, baseCalories: 365, baseProtein: 12,
    photoQueries: ['Russian oatmeal porridge bowl', 'Овсяная каша русская', 'Ovsyanaya kasha breakfast'],
  }),
  family({
    key: 'breakfast-perlovaya-kasha', title: 'Kacha d’orge perlé', nativeTitle: 'Перловая каша', romanizedTitle: 'Perlovaya kasha',
    description: 'De l’orge perlé trempé puis cuit très doucement jusqu’à grains tendres et séparés, avec une finition beurrée typique des kachas nourrissantes.',
    culturalNote: 'La perlovaya kasha est une bouillie ancienne et économique de la cuisine russe; le trempage raccourcit la cuisson et régularise la texture du grain.',
    category: 'Bouillies d’orge', mealType: 'breakfast', region: 'Russie du Nord et centrale', style: 'Cuisine paysanne russe',
    baseIngredients: ingredients(['orge perlé', 300, 'g'], ['eau', 1700, 'ml'], ['beurre', 60, 'g'], ['sel fin', 7, 'g'], ['feuilles de laurier', 2, 'pièces'], ['smetana', 160, 'g']),
    steps: [
      'Trier et rincer l’orge, le couvrir de neuf cents millilitres d’eau froide et le laisser tremper huit heures au réfrigérateur.',
      'Jeter l’eau de trempage, rincer puis verser les huit cents millilitres d’eau neuve avec sel et laurier.',
      '{{variantAction}}',
      'Cuire à faible frémissement cinquante minutes jusqu’à grains tendres, égoutter seulement si un excès d’eau subsiste.',
      'Incorporer le beurre, laisser reposer dix minutes puis servir la kacha d’orge {{variant}} avec la smetana.',
    ],
    variants: porridgeVariants, prepTime: 12, cookTime: 55, waitTime: 490, baseCalories: 400, baseProtein: 11,
    photoQueries: ['Russian pearl barley porridge', 'Перловая каша', 'Perlovaya kasha Russian cuisine'],
  }),
  family({
    key: 'breakfast-tvorozhnaya-zapekanka', title: 'Zapekanka matinale au tvorog', nativeTitle: 'Творожная запеканка', romanizedTitle: 'Tvorozhnaya zapekanka',
    description: 'Un gâteau-casserole de tvorog lié à la semoule et aux œufs, cuit jusqu’à surface dorée tout en conservant une mie humide et régulière.',
    culturalNote: 'La tvorozhnaya zapekanka est familière des petits-déjeuners domestiques et collectifs russes; elle se sert volontiers tiède avec de la smetana.',
    category: 'Gratins de fromage frais', mealType: 'breakfast', region: 'Diffusion nationale', style: 'Cuisine familiale russe',
    baseIngredients: ingredients(['tvorog égoutté', 800, 'g'], ['semoule de blé', 100, 'g'], ['œufs', 4, 'pièces'], ['smetana', 220, 'g'], ['sucre', 90, 'g'], ['beurre', 45, 'g'], ['sel fin', 4, 'g']),
    steps: [
      'Mélanger la semoule avec la moitié de la smetana et laisser gonfler vingt minutes avant de préparer l’appareil.',
      'Écraser le tvorog avec les œufs, le sucre et le sel, puis incorporer la semoule hydratée sans trop fouetter.',
      '{{variantAction}}',
      'Verser dans un plat beurré, lisser avec la smetana restante et cuire quarante minutes à 180 °C jusqu’à centre pris.',
      'Laisser reposer quinze minutes avant de découper et servir la zapekanka {{variant}} encore tiède.',
    ],
    variants: dairyVariants, prepTime: 22, cookTime: 40, waitTime: 35, baseCalories: 455, baseProtein: 30,
    photoQueries: ['Russian tvorog casserole zapekanka', 'Творожная запеканка', 'Russian cottage cheese breakfast casserole'],
  }),
  family({
    key: 'breakfast-krupenik', title: 'Kroupenik de sarrasin', nativeTitle: 'Гречневый крупеник', romanizedTitle: 'Grechnevyy krupenik',
    description: 'Un gratin de sarrasin cuit et de tvorog, lié aux œufs puis doré au four pour former des portions fermes mais encore moelleuses.',
    culturalNote: 'Le kroupenik appartient au répertoire russe des plats de céréales cuits au four; l’association du gruau et du tvorog en fait un repas complet.',
    category: 'Gratins de céréales', mealType: 'breakfast', region: 'Russie centrale', style: 'Cuisine russe traditionnelle',
    baseIngredients: ingredients(['sarrasin', 280, 'g'], ['eau', 650, 'ml'], ['tvorog égoutté', 520, 'g'], ['œufs', 3, 'pièces'], ['smetana', 180, 'g'], ['beurre', 55, 'g'], ['sel fin', 6, 'g'], ['sucre', 25, 'g']),
    steps: [
      'Rincer le sarrasin et le cuire dans l’eau salée jusqu’à absorption complète, puis l’étaler pour le laisser tiédir.',
      'Écraser le tvorog avec les œufs, la smetana, le sucre et le sel, puis incorporer le sarrasin sans l’écraser.',
      '{{variantAction}}',
      'Verser dans un plat beurré et cuire trente-cinq minutes à 185 °C jusqu’à surface dorée et centre pris.',
      'Laisser reposer dix minutes puis couper le kroupenik {{variant}} en portions nettes.',
    ],
    variants: dairyVariants, prepTime: 22, cookTime: 55, waitTime: 10, baseCalories: 475, baseProtein: 25,
    photoQueries: ['Russian buckwheat krupenik casserole', 'Гречневый крупеник', 'Krupenik buckwheat tvorog'],
  }),
  family({
    key: 'breakfast-lenivye-vareniki', title: 'Vareniki paresseux au tvorog', nativeTitle: 'Ленивые вареники', romanizedTitle: 'Lenivye vareniki',
    description: 'Des bouchées de tvorog et de farine façonnées en petits coussins puis pochées brièvement, sans la farce séparée des vareniki traditionnels.',
    culturalNote: 'Les lenivye vareniki sont une solution matinale courante en Russie: la pâte intègre directement le tvorog et réduit le temps de façonnage.',
    category: 'Bouchées pochées au fromage', mealType: 'breakfast', region: 'Diffusion nationale', style: 'Cuisine familiale russe',
    baseIngredients: ingredients(['tvorog égoutté', 720, 'g'], ['farine de blé', 210, 'g'], ['œufs', 2, 'pièces'], ['sucre', 45, 'g'], ['beurre', 60, 'g'], ['smetana', 200, 'g'], ['sel fin', 6, 'g'], ['eau', 2400, 'ml']),
    steps: [
      'Presser le tvorog puis le mélanger aux œufs, au sucre et au sel jusqu’à obtenir une masse homogène mais non liquide.',
      'Incorporer la farine sans pétrir excessivement, former deux boudins farinés puis les réfrigérer quinze minutes.',
      '{{variantAction}}',
      'Couper en coussins et les pocher par lots dans l’eau frémissante salée pendant deux minutes après leur remontée.',
      'Égoutter, enrober de beurre et servir les vareniki paresseux {{variant}} avec la smetana.',
    ],
    variants: dairyVariants, prepTime: 25, cookTime: 18, waitTime: 15, baseCalories: 460, baseProtein: 27,
    photoQueries: ['Russian lazy vareniki tvorog', 'Ленивые вареники', 'Lenivye vareniki cottage cheese dumplings'],
  }),
  family({
    key: 'breakfast-drachena', title: 'Dratchena aux œufs', nativeTitle: 'Яичная драчёна', romanizedTitle: 'Yaichnaya drachyona',
    description: 'Une préparation d’œufs, de lait et d’un peu de farine cuite au four jusqu’à gonflement, entre omelette soufflée et pudding salé.',
    culturalNote: 'La dratchena est attestée dans le répertoire ancien russe et voisin; elle se mange immédiatement car son volume retombe naturellement après le four.',
    category: 'Œufs cuits au four', mealType: 'breakfast', region: 'Russie occidentale et centrale', style: 'Cuisine russe ancienne',
    baseIngredients: ingredients(['œufs', 8, 'pièces'], ['lait entier', 420, 'ml'], ['farine de blé', 80, 'g'], ['smetana', 140, 'g'], ['beurre', 65, 'g'], ['sel fin', 7, 'g'], ['poivre noir moulu', 3, 'g']),
    steps: [
      'Préchauffer le four et le plat en fonte à 200 °C, puis séparer les blancs des jaunes d’œufs.',
      'Fouetter jaunes, lait, smetana, farine, sel et poivre; monter les blancs en mousse souple puis les incorporer.',
      '{{variantAction}}',
      'Faire fondre le beurre dans le plat chaud, verser l’appareil et cuire dix-huit minutes sans ouvrir le four.',
      'Vérifier que le centre est pris puis servir immédiatement la dratchena {{variant}} avant qu’elle ne retombe.',
    ],
    variants: eggVariants, prepTime: 18, cookTime: 18, baseCalories: 390, baseProtein: 18,
    photoQueries: ['Russian drachena egg dish', 'Яичная драчёна', 'Drachena Russian baked omelette'],
  }),
  family({
    key: 'breakfast-yaichnitsa', title: 'Œufs sur le plat à la russe', nativeTitle: 'Русская яичница', romanizedTitle: 'Russkaya yaichnitsa',
    description: 'Des œufs cuits à la poêle avec blancs entièrement pris et jaunes encore souples, enrichis d’une garniture préparée avant leur ajout.',
    culturalNote: 'La yaichnitsa est un petit-déjeuner simple des foyers russes; la poêle accueille fréquemment les restes cuits, légumes de saison ou charcuteries.',
    category: 'Œufs à la poêle', mealType: 'breakfast', region: 'Diffusion nationale', style: 'Cuisine quotidienne russe',
    baseIngredients: ingredients(['œufs', 8, 'pièces'], ['beurre', 55, 'g'], ['pain de seigle', 320, 'g'], ['smetana', 140, 'g'], ['sel fin', 6, 'g'], ['poivre noir moulu', 3, 'g']),
    steps: [
      'Sortir les œufs du froid dix minutes avant la cuisson et couper le pain de seigle en tranches régulières.',
      'Faire fondre le beurre dans une grande poêle à feu moyen sans le laisser brunir.',
      '{{variantAction}}',
      'Casser les œufs séparément, les glisser dans la poêle et cuire jusqu’à blancs complètement opaques.',
      'Assaisonner et servir la yaichnitsa {{variant}} avec le pain grillé et la smetana.',
    ],
    variants: eggVariants, prepTime: 12, cookTime: 15, waitTime: 10, baseCalories: 405, baseProtein: 20,
    photoQueries: ['Russian fried eggs yaichnitsa', 'Русская яичница', 'Yaichnitsa Russian breakfast'],
  }),
  family({
    key: 'breakfast-buterbrod-seldi', title: 'Tartines russes au hareng', nativeTitle: 'Бутерброды с сельдью', romanizedTitle: 'Buterbrody s seldyu',
    description: 'Du pain noir tartiné puis garni de hareng salé soigneusement paré, avec un complément frais, acidulé ou féculent selon la version.',
    culturalNote: 'Le buterbrod ouvert est courant au petit-déjeuner et parmi les zakuski; le hareng avec pain de seigle reste une association russe très familière.',
    category: 'Tartines salées', mealType: 'breakfast', region: 'Russie du Nord-Ouest', style: 'Cuisine russe quotidienne',
    baseIngredients: ingredients(['pain de seigle', 420, 'g'], ['filets de hareng salé', 360, 'g'], ['beurre', 90, 'g'], ['smetana', 120, 'g'], ['jus de citron', 35, 'ml'], ['poivre noir moulu', 3, 'g']),
    steps: [
      'Vérifier les filets de hareng, retirer peau et arêtes résiduelles puis les couper en bouchées régulières.',
      'Trancher le pain, le griller légèrement et le laisser tiédir afin que le beurre ne fonde pas complètement.',
      '{{variantAction}}',
      'Tartiner chaque tranche de beurre ou de smetana, puis disposer le hareng et la garniture préparée.',
      'Poivrer, ajouter le citron et servir aussitôt les tartines au hareng {{variant}}.',
    ],
    variants: herringVariants, prepTime: 22, cookTime: 8, baseCalories: 455, baseProtein: 24,
    budget: 'Moyen', bentoSafe: false, storage: 'Conserver les composants séparément au réfrigérateur au plus un jour et monter les tartines juste avant de les manger.',
    photoQueries: ['Russian herring rye bread sandwich', 'Бутерброды с сельдью', 'Russian open sandwich herring'],
  }),
  family({
    key: 'breakfast-buterbrod-shproty', title: 'Tartines russes aux sprats', nativeTitle: 'Бутерброды со шпротами', romanizedTitle: 'Buterbrody so shprotami',
    description: 'Des tranches de pain grillé portent des sprats fumés à l’huile, équilibrés par une garniture fraîche, marinée ou crémeuse selon la version.',
    culturalNote: 'Les buterbrody aux sprats sont associés aux tables festives de l’époque soviétique et restent une préparation familière, rapide et très reconnaissable.',
    category: 'Tartines de poisson fumé', mealType: 'breakfast', region: 'Saint-Pétersbourg et diffusion nationale', style: 'Cuisine russe soviétique',
    baseIngredients: ingredients(['pain de blé', 420, 'g'], ['sprats fumés à l’huile égouttés', 320, 'g'], ['mayonnaise', 120, 'g'], ['beurre', 55, 'g'], ['jus de citron', 35, 'ml'], ['poivre noir moulu', 3, 'g']),
    steps: [
      'Égoutter les sprats sans les briser et les contrôler un à un afin d’écarter toute arête dure.',
      'Trancher le pain, le beurrer légèrement puis le griller au four jusqu’à bords dorés.',
      '{{variantAction}}',
      'Laisser le pain tiédir, étaler la mayonnaise puis disposer les sprats et la garniture choisie.',
      'Ajouter le citron et le poivre, puis servir les tartines aux sprats {{variant}} sans attendre.',
    ],
    variants: spratVariants, prepTime: 20, cookTime: 10, baseCalories: 485, baseProtein: 21,
    budget: 'Moyen', bentoSafe: false, storage: 'Conserver les garnitures au froid pendant un jour au maximum et griller puis monter le pain au moment du service.',
    photoQueries: ['Russian sprats sandwich buterbrod', 'Бутерброды со шпротами', 'Soviet sprat open sandwiches'],
  }),
  family({
    key: 'breakfast-kalitki', title: 'Kalitki caréliennes du matin', nativeTitle: 'Карельские калитки', romanizedTitle: 'Karelskie kalitki',
    description: 'De petites tartelettes ouvertes en pâte de seigle, pincées à la main autour d’une garniture épaisse puis badigeonnées après cuisson.',
    culturalNote: 'Les kalitki appartiennent à la tradition carélienne du Nord-Ouest russe; leur pâte simple de seigle encadre souvent pomme de terre ou bouillie de céréales.',
    category: 'Tartelettes de seigle', mealType: 'breakfast', region: 'République de Carélie', style: 'Cuisine carélienne de Russie',
    baseIngredients: ingredients(['farine de seigle', 320, 'g'], ['farine de blé', 100, 'g'], ['kéfir', 260, 'ml'], ['beurre', 70, 'g'], ['lait entier', 180, 'ml'], ['smetana', 120, 'g'], ['sel fin', 7, 'g']),
    steps: [
      'Mélanger les farines et le sel, ajouter le kéfir puis pétrir juste assez pour obtenir une pâte souple.',
      'Couvrir la pâte et la laisser reposer trente minutes pendant la préparation et le refroidissement de la garniture.',
      '{{variantAction}}',
      'Abaisser en disques ovales, déposer la garniture {{variant}}, relever et pincer les bords puis cuire vingt minutes à 220 °C.',
      'Badigeonner de lait et beurre fondus, couvrir dix minutes sous un linge puis servir tiède.',
    ],
    variants: kalitkiVariants, prepTime: 38, cookTime: 35, waitTime: 40, baseCalories: 380, baseProtein: 9,
    difficulty: 'Intermédiaire', photoQueries: ['Karelian pasties kalitki Russia', 'Карельские калитки', 'Kalitki rye pastry Karelia'],
  }),
  family({
    key: 'breakfast-shangi', title: 'Changi matinaux de l’Oural', nativeTitle: 'Уральские шаньги', romanizedTitle: 'Uralskie shangi',
    description: 'Des petits pains levés ouverts, couverts d’une couche de garniture avant cuisson et servis encore tièdes avec beurre ou lait.',
    culturalNote: 'Les shangi sont caractéristiques de l’Oural, du Nord russe et de la Sibérie occidentale; contrairement aux pirojki, leur garniture reste visible.',
    category: 'Petits pains garnis', mealType: 'breakfast', region: 'Oural et Sibérie occidentale', style: 'Cuisine régionale russe',
    baseIngredients: ingredients(['farine de blé', 520, 'g'], ['lait entier', 310, 'ml'], ['levure boulangère sèche', 8, 'g'], ['œufs', 2, 'pièces'], ['beurre', 80, 'g'], ['smetana', 140, 'g'], ['sucre', 25, 'g'], ['sel fin', 7, 'g']),
    steps: [
      'Dissoudre levure et sucre dans le lait tiède, attendre dix minutes puis ajouter œufs, sel, beurre et farine.',
      'Pétrir huit minutes et laisser lever soixante minutes à couvert, jusqu’à doublement approximatif du volume.',
      '{{variantAction}}',
      'Diviser la pâte, laisser détendre vingt minutes, creuser chaque pâton et étaler la garniture {{variant}} sans fermer les bords.',
      'Cuire vingt-deux minutes à 190 °C, badigeonner de beurre et laisser reposer dix minutes sous un linge.',
    ],
    variants: shangiVariants, prepTime: 35, cookTime: 30, waitTime: 100, baseCalories: 430, baseProtein: 12,
    difficulty: 'Intermédiaire', photoQueries: ['Russian shangi buns Ural', 'Уральские шаньги', 'Shanga Russian open bun'],
  }),
  family({
    key: 'breakfast-pirozhki-kapusta', title: 'Pirojki au chou', nativeTitle: 'Пирожки с капустой', romanizedTitle: 'Pirozhki s kapustoy',
    description: 'Des chaussons russes en pâte levée enfermant une farce de chou étuvé et bien refroidi, cuits au four jusqu’à une croûte dorée.',
    culturalNote: 'Les pirojki se vendent et se préparent dans toute la Russie; le chou constitue l’une des farces domestiques les plus classiques et économiques.',
    category: 'Chaussons levés', mealType: 'breakfast', region: 'Diffusion nationale', style: 'Cuisine boulangère russe',
    baseIngredients: ingredients(['farine de blé', 560, 'g'], ['lait entier', 320, 'ml'], ['levure boulangère sèche', 8, 'g'], ['œufs', 2, 'pièces'], ['beurre', 70, 'g'], ['chou blanc', 650, 'g'], ['oignon', 200, 'g'], ['huile de tournesol', 45, 'ml'], ['sucre', 25, 'g'], ['sel fin', 9, 'g']),
    steps: [
      'Mélanger lait tiède, levure et sucre, attendre dix minutes puis pétrir avec farine, un œuf, beurre et la moitié du sel.',
      'Laisser lever la pâte soixante minutes; émincer chou et oignon puis les étuver dans l’huile jusqu’à farce presque sèche.',
      '{{variantAction}}',
      'Refroidir la farce, former vingt chaussons bien scellés et les laisser lever encore vingt minutes sur la plaque.',
      'Dorer avec l’œuf restant, cuire vingt-cinq minutes à 190 °C et laisser reposer dix minutes avant de servir {{variant}}.',
    ],
    variants: pirozhkiVariants, prepTime: 42, cookTime: 40, waitTime: 100, baseCalories: 445, baseProtein: 13,
    difficulty: 'Intermédiaire', photoQueries: ['Russian cabbage pirozhki baked', 'Пирожки с капустой', 'Piroshki cabbage Russian pastry'],
  }),
]

const lunchFamilies: readonly RussianFamily[] = [
  family({
    key: 'lunch-shchi-kislye', title: 'Chtchi à la choucroute', nativeTitle: 'Щи из квашеной капусты', romanizedTitle: 'Shchi iz kvashenoy kapusty',
    description: 'Une soupe russe longuement mijotée où la choucroute, les racines et une garniture choisie donnent un bouillon acidulé et profondément aromatique.',
    culturalNote: 'Les chtchi comptent parmi les soupes centrales de la table russe; la version à la choucroute est particulièrement associée à l’hiver et peut gagner à reposer.',
    category: 'Soupes au chou fermenté', mealType: 'lunch', region: 'Russie centrale et Nord', style: 'Cuisine russe traditionnelle', role: 'Soupe',
    baseIngredients: ingredients(['choucroute nature', 650, 'g'], ['bouillon de légumes non salé', 1800, 'ml'], ['pommes de terre', 480, 'g'], ['carotte', 220, 'g'], ['oignon', 220, 'g'], ['céleri-rave', 160, 'g'], ['concentré de tomate', 55, 'g'], ['huile de tournesol', 40, 'ml'], ['feuilles de laurier', 3, 'pièces'], ['poivre noir en grains', 3, 'g'], ['sel fin', 6, 'g']),
    steps: [
      'Presser légèrement la choucroute en conservant son jus, puis la couper si les filaments sont très longs.',
      'Faire suer oignon, carotte et céleri dans l’huile, ajouter le concentré de tomate puis la choucroute.',
      '{{variantAction}}',
      'Verser le bouillon, ajouter laurier, poivre et pommes de terre puis mijoter quarante-cinq minutes jusqu’à tendreté.',
      'Finaliser la version {{variant}} selon le geste indiqué, ajuster l’acidité avec le jus réservé et laisser reposer quinze minutes avant de servir.',
    ],
    variants: heartySoupVariants, prepTime: 28, cookTime: 65, waitTime: 15, baseCalories: 270, baseProtein: 7,
    season: 'Hiver', bentoSafe: false, photoQueries: ['Russian sauerkraut shchi soup', 'Щи из квашеной капусты', 'Sour shchi Russian cabbage soup'],
  }),
  family({
    key: 'lunch-shchi-svezhie', title: 'Chtchi au chou frais', nativeTitle: 'Щи из свежей капусты', romanizedTitle: 'Shchi iz svezhey kapusty',
    description: 'Du chou blanc frais, des légumes-racines et une garniture cuisent dans un bouillon clair jusqu’à former une soupe douce aux légumes encore distincts.',
    culturalNote: 'Les chtchi au chou frais complètent les versions fermentées et témoignent de la grande variété régionale d’une soupe quotidienne russe très ancienne.',
    category: 'Soupes au chou frais', mealType: 'lunch', region: 'Russie centrale', style: 'Cuisine familiale russe', role: 'Soupe',
    baseIngredients: ingredients(['chou blanc', 700, 'g'], ['bouillon de légumes non salé', 1900, 'ml'], ['pommes de terre', 500, 'g'], ['carotte', 230, 'g'], ['oignon', 220, 'g'], ['céleri-rave', 150, 'g'], ['tomates', 300, 'g'], ['huile de tournesol', 40, 'ml'], ['feuilles de laurier', 3, 'pièces'], ['poivre noir moulu', 3, 'g'], ['sel fin', 8, 'g']),
    steps: [
      'Émincer le chou en lanières régulières, couper les pommes de terre et les racines en morceaux de taille voisine.',
      'Faire suer oignon, carotte et céleri dans l’huile, ajouter les tomates puis cuire jusqu’à légère réduction.',
      '{{variantAction}}',
      'Ajouter bouillon, laurier et pommes de terre, puis le chou après dix minutes et poursuivre vingt-cinq minutes.',
      'Finaliser la version {{variant}} selon le geste indiqué, vérifier la tendreté des légumes et laisser reposer dix minutes avant de servir.',
    ],
    variants: heartySoupVariants, prepTime: 28, cookTime: 55, waitTime: 10, baseCalories: 255, baseProtein: 7,
    bentoSafe: false, photoQueries: ['Russian fresh cabbage shchi soup', 'Щи из свежей капусты', 'Shchi fresh cabbage Russian cuisine'],
  }),
  family({
    key: 'lunch-borshch-moskovskiy', title: 'Bortsch à la moscovite', nativeTitle: 'Борщ московский', romanizedTitle: 'Borshch moskovskiy',
    description: 'Une soupe rouge de betterave et de chou, construite par cuissons séparées pour conserver sa couleur, puis enrichie de la garniture choisie.',
    culturalNote: 'Le bortsch est partagé par plusieurs traditions d’Europe orientale; la version dite moscovite appartient au répertoire russe et associe souvent des viandes variées.',
    category: 'Soupes de betterave', mealType: 'lunch', region: 'Moscou', style: 'Cuisine moscovite', role: 'Soupe',
    baseIngredients: ingredients(['betteraves crues', 620, 'g'], ['chou blanc', 480, 'g'], ['bouillon de légumes non salé', 1900, 'ml'], ['pommes de terre', 420, 'g'], ['carotte', 220, 'g'], ['oignon', 220, 'g'], ['concentré de tomate', 75, 'g'], ['vinaigre de cidre', 35, 'ml'], ['sucre', 15, 'g'], ['huile de tournesol', 45, 'ml'], ['feuilles de laurier', 3, 'pièces'], ['sel fin', 9, 'g']),
    steps: [
      'Tailler les betteraves en julienne et les étuver avec vinaigre, sucre, tomate et une louche de bouillon pendant vingt minutes.',
      'Faire suer séparément oignon et carotte dans l’huile; porter le reste du bouillon à frémissement avec le laurier.',
      '{{variantAction}}',
      'Ajouter pommes de terre et chou au bouillon, cuire quinze minutes puis réunir légumes sautés et betteraves.',
      'Finaliser la version {{variant}} selon le geste indiqué, frémir dix minutes sans forte ébullition et laisser reposer quinze minutes.',
    ],
    variants: heartySoupVariants, prepTime: 35, cookTime: 70, waitTime: 15, baseCalories: 280, baseProtein: 8,
    season: 'Hiver', bentoSafe: false, photoQueries: ['Moscow borscht Russian soup', 'Борщ московский', 'Borshch Moskovskiy Russian cuisine'],
  }),
  family({
    key: 'lunch-rassolnik-leningradskiy', title: 'Rassolnik de Léningrad', nativeTitle: 'Рассольник ленинградский', romanizedTitle: 'Rassolnik leningradskiy',
    description: 'Une soupe acidulée aux concombres en saumure et à l’orge perlé, dont le bouillon est ajusté avec la saumure seulement après cuisson des légumes.',
    culturalNote: 'Le rassolnik leningradskiy s’est fixé dans la restauration soviétique avec orge et pomme de terre; son équilibre dépend d’une saumure propre et bien dosée.',
    category: 'Soupes à la saumure', mealType: 'lunch', region: 'Saint-Pétersbourg', style: 'Cuisine russe soviétique', role: 'Soupe',
    baseIngredients: ingredients(['orge perlé', 200, 'g'], ['concombres en saumure', 420, 'g'], ['saumure filtrée de concombre', 220, 'ml'], ['bouillon de légumes non salé', 1800, 'ml'], ['pommes de terre', 480, 'g'], ['carotte', 220, 'g'], ['oignon', 220, 'g'], ['céleri-rave', 140, 'g'], ['huile de tournesol', 40, 'ml'], ['feuilles de laurier', 3, 'pièces'], ['sel fin', 5, 'g']),
    steps: [
      'Rincer l’orge, le cuire trente minutes dans une partie du bouillon puis l’égoutter en conservant le liquide.',
      'Faire suer oignon, carotte et céleri; couper les concombres et les étuver séparément avec un peu de bouillon.',
      '{{variantAction}}',
      'Cuire les pommes de terre dans le bouillon, ajouter l’orge, les légumes et les concombres seulement quand elles sont tendres.',
      'Finaliser la version {{variant}} selon le geste indiqué, verser la saumure portée à ébullition, frémir cinq minutes puis reposer dix minutes.',
    ],
    variants: heartySoupVariants, prepTime: 32, cookTime: 70, waitTime: 10, baseCalories: 315, baseProtein: 9,
    bentoSafe: false, photoQueries: ['Russian rassolnik Leningrad soup', 'Рассольник ленинградский', 'Rassolnik pearl barley pickle soup'],
  }),
  family({
    key: 'lunch-solyanka-myasnaya', title: 'Solianka russe composée', nativeTitle: 'Сборная мясная солянка', romanizedTitle: 'Sbornaya myasnaya solyanka',
    description: 'Une soupe concentrée, salée et acidulée, mêlant bouillon, tomate, cornichons, olives et une garniture cuite ajoutée avec précision.',
    culturalNote: 'La solianka composée est connue pour juxtaposer plusieurs produits salés ou fumés; citron et smetana se servent dans le bol plutôt que bouillis.',
    category: 'Soupes composées acidulées', mealType: 'lunch', region: 'Russie centrale', style: 'Cuisine de traktir russe', role: 'Soupe',
    baseIngredients: ingredients(['bouillon de bœuf non salé', 1800, 'ml'], ['assortiment de bœuf bouilli, jambon et saucisse cuite', 420, 'g'], ['concombres marinés', 380, 'g'], ['oignon', 260, 'g'], ['concentré de tomate', 90, 'g'], ['olives dénoyautées', 140, 'g'], ['câpres', 50, 'g'], ['citron non traité', 2, 'pièces'], ['smetana', 200, 'g'], ['beurre', 45, 'g'], ['feuilles de laurier', 3, 'pièces'], ['poivre noir en grains', 3, 'g']),
    steps: [
      'Émincer l’oignon et les concombres, tailler les viandes cuites, puis cuire les légumes au beurre avec la tomate jusqu’à préparation brillante.',
      'Porter le bouillon au frémissement avec le laurier et le poivre, sans ajouter de sel avant la fin.',
      '{{variantAction}}',
      'Ajouter le mélange tomate-concombre, les olives et les câpres, finaliser {{variant}} selon le geste indiqué puis frémir quinze minutes.',
      'Laisser reposer dix minutes et servir avec une rondelle de citron et la smetana, après contrôle du sel.',
    ],
    variants: heartySoupVariants, prepTime: 30, cookTime: 50, waitTime: 10, baseCalories: 330, baseProtein: 13,
    budget: 'Moyen', bentoSafe: false, photoQueries: ['Russian meat solyanka soup', 'Сборная мясная солянка', 'Solyanka Russian pickle olive soup'],
  }),
  family({
    key: 'lunch-ukha', title: 'Oukha de poisson', nativeTitle: 'Русская уха', romanizedTitle: 'Russkaya ukha',
    description: 'Une soupe claire de poisson aux pommes de terre et aux aromates, cuite sans agitation excessive pour garder un bouillon limpide et des morceaux intacts.',
    culturalNote: 'L’oukha désigne une tradition russe de soupe de poisson plutôt qu’une recette unique; espèces d’eau douce et détails de cuisson changent selon les régions.',
    category: 'Soupes claires de poisson', mealType: 'lunch', region: 'Russie du Nord et régions fluviales', style: 'Cuisine russe de pêche', role: 'Soupe',
    baseIngredients: ingredients(['eau', 2200, 'ml'], ['pommes de terre', 520, 'g'], ['oignon', 220, 'g'], ['carotte', 200, 'g'], ['céleri-rave', 120, 'g'], ['aneth frais', 35, 'g'], ['feuilles de laurier', 3, 'pièces'], ['poivre noir en grains', 4, 'g'], ['sel fin', 9, 'g'], ['jus de citron', 35, 'ml']),
    steps: [
      'Couper les légumes régulièrement, les couvrir d’eau froide avec laurier et poivre puis porter lentement au frémissement.',
      'Cuire quinze minutes jusqu’à pommes de terre presque tendres et écumer soigneusement la surface du bouillon.',
      '{{variantAction}}',
      'Ajouter le poisson de la version {{variant}} et pocher sans forte ébullition jusqu’à chair opaque et détachable.',
      'Retirer le laurier, ajouter citron et aneth puis laisser reposer cinq minutes avant de servir.',
    ],
    variants: fishVariants, prepTime: 28, cookTime: 35, waitTime: 5, baseCalories: 230, baseProtein: 5,
    budget: 'Moyen', bentoSafe: false, storage: 'Refroidir immédiatement et conserver au réfrigérateur pendant un jour au maximum; réchauffer doucement une seule fois sans faire bouillir.',
    photoQueries: ['Russian ukha fish soup', 'Русская уха', 'Ukha clear fish soup Russia'],
  }),
  family({
    key: 'lunch-okroshka-kvas', title: 'Okrochka du déjeuner au kvas', nativeTitle: 'Окрошка на квасе', romanizedTitle: 'Okroshka na kvase',
    description: 'Une soupe froide de kvas non alcoolisé, pommes de terre, concombre et œufs, où tous les éléments sont taillés finement et refroidis avant mélange.',
    culturalNote: 'L’okrochka au kvas est une soupe estivale très reconnaissable en Russie; son nom évoque les ingrédients finement émiettés ou hachés.',
    category: 'Soupes froides au kvas', mealType: 'lunch', region: 'Russie centrale', style: 'Cuisine estivale russe', role: 'Soupe',
    baseIngredients: ingredients(['kvas de pain non alcoolisé', 1600, 'ml'], ['pommes de terre', 520, 'g'], ['concombre', 420, 'g'], ['œufs', 5, 'pièces'], ['radis roses', 260, 'g'], ['smetana', 240, 'g'], ['ciboule fraîche', 70, 'g'], ['aneth frais', 40, 'g'], ['sel fin', 7, 'g'], ['poivre noir moulu', 3, 'g']),
    steps: [
      'Cuire les pommes de terre avec leur peau et les œufs neuf minutes, puis refroidir rapidement les deux au réfrigérateur.',
      'Peler et couper pommes de terre, œufs, concombre et radis en petits dés de taille régulière.',
      '{{variantAction}}',
      'Mélanger les éléments solides avec ciboule, aneth et préparation {{variant}}, puis garder trente minutes au froid.',
      'Verser le kvas très froid au dernier moment, assaisonner et servir avec la smetana sans conserver à température ambiante.',
    ],
    variants: coldSoupVariants, prepTime: 32, cookTime: 22, waitTime: 30, baseCalories: 330, baseProtein: 12,
    season: 'Été', bentoSafe: false, storage: 'Garder liquide et garniture séparés au réfrigérateur pendant un jour au maximum, puis assembler uniquement au moment de manger.',
    photoQueries: ['Russian okroshka kvass cold soup', 'Окрошка на квасе', 'Okroshka Russian summer soup'],
  }),
  family({
    key: 'lunch-botvinya', title: 'Botvinia au kvas', nativeTitle: 'Ботвинья', romanizedTitle: 'Botvinya',
    description: 'Une soupe froide au kvas, feuilles de betterave, oseille et épinards, traditionnellement accompagnée de poisson cuit et servie très fraîche.',
    culturalNote: 'La botvinia est une ancienne soupe estivale russe plus rare aujourd’hui; son nom vient des fanes et sa présentation distingue souvent soupe et poisson.',
    category: 'Soupes froides aux herbes', mealType: 'lunch', region: 'Russie centrale et bassin de la Volga', style: 'Cuisine russe historique', role: 'Soupe',
    baseIngredients: ingredients(['kvas de pain non alcoolisé', 1500, 'ml'], ['feuilles de betterave', 360, 'g'], ['oseille fraîche', 240, 'g'], ['épinards', 240, 'g'], ['concombre', 360, 'g'], ['ciboule fraîche', 70, 'g'], ['aneth frais', 40, 'g'], ['raifort râpé', 45, 'g'], ['jus de citron', 40, 'ml'], ['sel fin', 7, 'g']),
    steps: [
      'Laver soigneusement les feuilles, les blanchir séparément deux minutes puis les refroidir dans de l’eau glacée.',
      'Presser et hacher les feuilles, les mélanger au kvas avec citron et raifort puis réfrigérer trente minutes.',
      '{{variantAction}}',
      'Pocher le poisson {{variant}} jusqu’à chair opaque, le refroidir rapidement; couper le concombre et ciseler les herbes dans la soupe.',
      'Servir la botvinia très froide avec le poisson {{variant}} refroidi rapidement et conservé séparément.',
    ],
    variants: fishVariants, prepTime: 35, cookTime: 25, waitTime: 30, baseCalories: 210, baseProtein: 6,
    season: 'Été', budget: 'Moyen', bentoSafe: false, storage: 'Conserver séparément la soupe et le poisson au réfrigérateur pendant un jour au maximum et ne jamais rompre la chaîne du froid.',
    photoQueries: ['Russian botvinya cold soup fish', 'Ботвинья русская', 'Botvinia kvass beet greens soup'],
  }),
  family({
    key: 'lunch-gribnoy-sup', title: 'Soupe russe aux champignons', nativeTitle: 'Русский грибной суп', romanizedTitle: 'Russkiy gribnoy sup',
    description: 'Une soupe aux racines et aux champignons préparés séparément, puis réunis dans un bouillon clair qui conserve le parfum de la forêt.',
    culturalNote: 'La cueillette et la conservation des champignons occupent une place importante dans de nombreuses régions russes; l’espèce choisie transforme nettement la soupe.',
    category: 'Soupes de champignons', mealType: 'lunch', region: 'Russie du Nord et centrale', style: 'Cuisine forestière russe', role: 'Soupe',
    baseIngredients: ingredients(['bouillon de légumes non salé', 1900, 'ml'], ['pommes de terre', 500, 'g'], ['carotte', 220, 'g'], ['oignon', 220, 'g'], ['céleri-rave', 140, 'g'], ['huile de tournesol', 45, 'ml'], ['aneth frais', 35, 'g'], ['feuilles de laurier', 3, 'pièces'], ['poivre noir moulu', 3, 'g'], ['sel fin', 8, 'g']),
    steps: [
      'Couper les racines et pommes de terre en morceaux réguliers, puis porter le bouillon à frémissement avec le laurier.',
      'Faire suer oignon, carotte et céleri dans l’huile jusqu’à légère coloration sans les brûler.',
      '{{variantAction}}',
      'Ajouter les pommes de terre au bouillon, puis légumes et préparation {{variant}}; mijoter jusqu’à complète tendreté.',
      'Retirer le laurier, rectifier le sel, ajouter l’aneth et laisser reposer dix minutes avant de servir.',
    ],
    variants: mushroomVariants, prepTime: 28, cookTime: 48, waitTime: 10, baseCalories: 245, baseProtein: 6,
    season: 'Automne', bentoSafe: false, photoQueries: ['Russian mushroom soup forest mushrooms', 'Русский грибной суп', 'Gribnoy sup Russian cuisine'],
  }),
  family({
    key: 'lunch-gorokhovyy-sup', title: 'Soupe russe aux pois cassés', nativeTitle: 'Гороховый суп', romanizedTitle: 'Gorokhovyy sup',
    description: 'Des pois cassés trempés puis mijotés avec pommes de terre et racines jusqu’à texture veloutée, complétés d’une garniture fumée ou végétale.',
    culturalNote: 'Le gorokhovyy sup est une soupe économique et nourrissante répandue en Russie; les viandes fumées sont fréquentes mais ne sont pas indispensables.',
    category: 'Soupes de légumineuses', mealType: 'lunch', region: 'Diffusion nationale', style: 'Cuisine familiale russe', role: 'Soupe',
    baseIngredients: ingredients(['pois cassés secs', 360, 'g'], ['eau', 2400, 'ml'], ['pommes de terre', 480, 'g'], ['carotte', 220, 'g'], ['oignon', 220, 'g'], ['céleri-rave', 140, 'g'], ['huile de tournesol', 40, 'ml'], ['feuilles de laurier', 3, 'pièces'], ['poivre noir moulu', 3, 'g'], ['sel fin', 8, 'g']),
    steps: [
      'Trier et rincer les pois cassés, les couvrir de mille millilitres d’eau et les laisser tremper quatre heures.',
      'Jeter l’eau, rincer puis cuire les pois dans mille quatre cents millilitres d’eau neuve pendant quarante minutes.',
      '{{variantAction}}',
      'Faire suer les légumes, les ajouter avec pommes de terre et laurier puis mijoter encore trente minutes.',
      'Finaliser la version {{variant}} selon le geste indiqué, vérifier la cuisson complète, saler et laisser reposer dix minutes avant de servir.',
    ],
    variants: peaSoupVariants, prepTime: 28, cookTime: 80, waitTime: 250, baseCalories: 360, baseProtein: 18,
    season: 'Hiver', bentoSafe: false, photoQueries: ['Russian split pea soup', 'Гороховый суп русский', 'Gorokhovy sup smoked meat'],
  }),
  family({
    key: 'lunch-pelmeni-sibirskie', title: 'Pelmeni maison', nativeTitle: 'Домашние пельмени', romanizedTitle: 'Domashnie pelmeni',
    description: 'De petits raviolis russes à pâte fine, farcis puis pochés directement depuis le frais ou le congélateur jusqu’à cuisson complète de leur cœur.',
    culturalNote: 'Les pelmeni sont fortement associés à la Sibérie, où la congélation hivernale facilitait leur conservation; les farces carnées y restent les plus classiques.',
    category: 'Raviolis russes', mealType: 'lunch', region: 'Sibérie et Oural', style: 'Cuisine sibérienne de Russie',
    baseIngredients: ingredients(['farine de blé', 560, 'g'], ['œufs', 2, 'pièces'], ['eau glacée', 260, 'ml'], ['oignon', 240, 'g'], ['beurre', 60, 'g'], ['smetana', 220, 'g'], ['poivre noir moulu', 5, 'g'], ['sel fin', 10, 'g'], ['eau de cuisson', 3000, 'ml'], ['feuilles de laurier', 3, 'pièces']),
    steps: [
      'Pétrir farine, œufs, cent quatre-vingts millilitres d’eau et la moitié du sel pendant huit minutes, puis reposer trente minutes.',
      'Râper finement l’oignon et préparer une surface farinée pour abaisser la pâte en une feuille de deux millimètres.',
      '{{variantAction}}',
      'Mélanger la farce {{variant}} avec oignon, poivre et eau glacée restante, découper la pâte puis sceller chaque pelmeni.',
      'Pocher dans l’eau frémissante avec laurier jusqu’à remontée puis trois à six minutes selon la farce; servir au beurre et à la smetana.',
    ],
    variants: pelmeniVariants, prepTime: 55, cookTime: 25, waitTime: 30, baseCalories: 480, baseProtein: 14,
    difficulty: 'Intermédiaire', budget: 'Moyen', photoQueries: ['Russian pelmeni dumplings', 'Домашние пельмени', 'Siberian pelmeni Russian cuisine'],
  }),
  family({
    key: 'lunch-golubtsy', title: 'Goloubtsy en sauce', nativeTitle: 'Голубцы в соусе', romanizedTitle: 'Golubtsy v souse',
    description: 'Des feuilles de chou blanchies entourent une farce de céréale et de protéine, puis mijotent dans une sauce tomate à la smetana jusqu’à tendreté.',
    culturalNote: 'Les goloubtsy sont partagés dans plusieurs cuisines d’Europe orientale; la table russe les sert souvent avec une sauce tomate crémeuse et de l’aneth.',
    category: 'Chou farci', mealType: 'lunch', region: 'Russie centrale et méridionale', style: 'Cuisine familiale russe',
    baseIngredients: ingredients(['chou blanc entier', 1400, 'g'], ['riz rond précuit', 320, 'g'], ['oignon', 260, 'g'], ['carotte', 240, 'g'], ['coulis de tomate', 650, 'ml'], ['smetana', 240, 'g'], ['bouillon de légumes non salé', 600, 'ml'], ['huile de tournesol', 45, 'ml'], ['aneth frais', 35, 'g'], ['poivre noir moulu', 4, 'g'], ['sel fin', 10, 'g']),
    steps: [
      'Retirer le trognon du chou et détacher les feuilles en les blanchissant progressivement dans une grande eau frémissante.',
      'Amincir les côtes épaisses; faire suer oignon et carotte puis en garder la moitié pour la sauce.',
      '{{variantAction}}',
      'Mélanger la farce {{variant}} au riz et aux légumes, rouler les feuilles et les ranger joint dessous dans une cocotte.',
      'Verser tomate, bouillon et smetana, mijoter couvert cinquante minutes; contrôler 74 °C pour la volaille, 71 °C pour le porc ou une chair de poisson opaque, puis finir à l’aneth.',
    ],
    variants: golubtsyVariants, prepTime: 50, cookTime: 65, baseCalories: 390, baseProtein: 10,
    difficulty: 'Intermédiaire', budget: 'Moyen', photoQueries: ['Russian golubtsy cabbage rolls', 'Голубцы в соусе', 'Golubtsy Russian stuffed cabbage'],
  }),
  family({
    key: 'lunch-befstroganov', title: 'Bœuf Stroganov', nativeTitle: 'Бефстроганов', romanizedTitle: 'Befstroganov',
    description: 'De fines lanières de bœuf saisies rapidement sont nappées d’une sauce à l’oignon et à la smetana, sans cuisson prolongée qui durcirait la viande.',
    culturalNote: 'Le bœuf Stroganov apparaît dans la cuisine russe du XIXe siècle avant sa diffusion mondiale; les versions historiques et domestiques ne sont pas toutes identiques.',
    category: 'Bœuf en sauce', mealType: 'lunch', region: 'Saint-Pétersbourg et Russie impériale', style: 'Cuisine russe historique', role: 'Plat principal',
    baseIngredients: ingredients(['filet ou rumsteck de bœuf', 720, 'g'], ['smetana', 320, 'g'], ['oignon', 300, 'g'], ['bouillon de bœuf non salé', 320, 'ml'], ['beurre', 65, 'g'], ['farine de blé', 35, 'g'], ['poivre noir moulu', 5, 'g'], ['sel fin', 9, 'g']),
    steps: [
      'Couper le bœuf contre les fibres en lanières fines, le sécher puis l’assaisonner juste avant la poêle.',
      'Saisir la viande par petites quantités dans la moitié du beurre et la réserver dès coloration extérieure.',
      '{{variantAction}}',
      'Fondre l’oignon dans le beurre restant, ajouter farine et bouillon puis cuire la sauce jusqu’à légère liaison.',
      'Baisser le feu, incorporer smetana, bœuf et préparation {{variant}} sans forte ébullition puis servir immédiatement.',
    ],
    variants: stroganoffVariants, prepTime: 28, cookTime: 28, baseCalories: 560, baseProtein: 45,
    budget: 'Généreux', bentoSafe: false, photoQueries: ['Russian beef Stroganoff smetana', 'Бефстроганов русский', 'Befstroganov Russian cuisine'],
  }),
  family({
    key: 'lunch-pozharskie-kotlety', title: 'Kotlety Pojarski', nativeTitle: 'Пожарские котлеты', romanizedTitle: 'Pozharskie kotlety',
    description: 'Des croquettes de volaille très moelleuses, enrichies de beurre et de crème, puis enveloppées de petits dés de pain avant une cuisson dorée.',
    culturalNote: 'Les kotlety Pojarski sont associés à Torjok et à l’auberge de la famille Pojarski au XIXe siècle; la panure de pain et la farce beurrée les distinguent.',
    category: 'Croquettes de volaille', mealType: 'lunch', region: 'Torjok, oblast de Tver', style: 'Cuisine russe historique', role: 'Plat principal',
    baseIngredients: ingredients(['chair de poulet hachée', 780, 'g'], ['pain de blé rassis', 320, 'g'], ['crème entière', 260, 'ml'], ['beurre froid', 140, 'g'], ['œufs', 2, 'pièces'], ['huile de tournesol', 55, 'ml'], ['poivre blanc moulu', 3, 'g'], ['sel fin', 9, 'g']),
    steps: [
      'Retirer les croûtes du pain, en tremper un tiers dans la crème et couper le reste en très petits dés pour la panure.',
      'Mélanger poulet, pain pressé, œufs, sel et poivre en gardant tous les éléments bien froids.',
      '{{variantAction}}',
      'Incorporer le beurre râpé et la préparation {{variant}}, façonner huit kotlety puis les couvrir de dés de pain.',
      'Dorer à la poêle puis terminer quinze minutes à 180 °C, jusqu’à 74 °C au cœur, et laisser reposer cinq minutes.',
    ],
    variants: cutletVariants, prepTime: 38, cookTime: 28, waitTime: 5, baseCalories: 610, baseProtein: 43,
    difficulty: 'Intermédiaire', budget: 'Moyen', photoQueries: ['Pozharsky cutlets Russian chicken', 'Пожарские котлеты', 'Pozharskie kotlety Torzhok'],
  }),
  family({
    key: 'lunch-zharkoe', title: 'Jarkoïé en cocotte', nativeTitle: 'Жаркое в горшочке', romanizedTitle: 'Zharkoe v gorshochke',
    description: 'Des pommes de terre, légumes-racines et une garniture dorée mijotent en cocotte fermée jusqu’à former un plat complet aux sucs concentrés.',
    culturalNote: 'Le terme zharkoe désigne aujourd’hui en Russie différents ragoûts ou rôtis, souvent servis dans des pots individuels qui gardent longtemps la chaleur.',
    category: 'Ragoûts en cocotte', mealType: 'lunch', region: 'Diffusion nationale', style: 'Cuisine russe en pot',
    baseIngredients: ingredients(['pommes de terre', 900, 'g'], ['bouillon de légumes non salé', 650, 'ml'], ['oignon', 260, 'g'], ['carotte', 240, 'g'], ['céleri-rave', 160, 'g'], ['smetana', 220, 'g'], ['huile de tournesol', 55, 'ml'], ['ail', 22, 'g'], ['feuilles de laurier', 3, 'pièces'], ['poivre noir moulu', 4, 'g'], ['sel fin', 10, 'g']),
    steps: [
      'Couper pommes de terre et racines en morceaux égaux, puis faire suer oignon, carotte et céleri dans une partie de l’huile.',
      'Chauffer les cocottes au four à 190 °C et répartir les légumes avec ail, laurier, sel et poivre.',
      '{{variantAction}}',
      'Ajouter la préparation {{variant}}, les pommes de terre et le bouillon, couvrir puis cuire jusqu’à tendreté complète.',
      'Vérifier la température de la garniture, laisser reposer dix minutes et servir avec la smetana.',
    ],
    variants: roastVariants, prepTime: 32, cookTime: 80, waitTime: 10, baseCalories: 410, baseProtein: 8,
    budget: 'Moyen', photoQueries: ['Russian zharkoe clay pot roast', 'Жаркое в горшочке', 'Zharkoe Russian potato stew'],
  }),
  family({
    key: 'lunch-grechka-kupecheski', title: 'Sarrasin à la marchande', nativeTitle: 'Гречка по-купечески', romanizedTitle: 'Grechka po-kupecheski',
    description: 'Du sarrasin torréfié cuit par absorption avec légumes et une garniture dorée, pour un plat unique aux grains distincts et aux sucs bien répartis.',
    culturalNote: 'La dénomination po-kupecheski évoque une préparation plus riche que la kacha simple; les recettes russes contemporaines emploient souvent porc ou champignons.',
    category: 'Sarrasin cuisiné', mealType: 'lunch', region: 'Russie centrale', style: 'Cuisine familiale russe',
    baseIngredients: ingredients(['sarrasin', 360, 'g'], ['bouillon de légumes non salé', 820, 'ml'], ['oignon', 260, 'g'], ['carotte', 240, 'g'], ['concentré de tomate', 55, 'g'], ['huile de tournesol', 55, 'ml'], ['ail', 20, 'g'], ['feuilles de laurier', 2, 'pièces'], ['poivre noir moulu', 4, 'g'], ['sel fin', 9, 'g']),
    steps: [
      'Trier, rincer rapidement puis torréfier le sarrasin à sec jusqu’à ce qu’un parfum de noisette se dégage.',
      'Faire suer oignon et carotte dans l’huile, ajouter ail et concentré de tomate puis cuire deux minutes.',
      '{{variantAction}}',
      'Réunir sarrasin, bouillon, laurier et préparation {{variant}}, couvrir et cuire vingt minutes à feu doux.',
      'Vérifier l’absorption, laisser reposer dix minutes sous couvercle puis égrener soigneusement avant de servir.',
    ],
    variants: merchantBuckwheatVariants, prepTime: 25, cookTime: 42, waitTime: 10, baseCalories: 430, baseProtein: 13,
    photoQueries: ['Russian merchant style buckwheat', 'Гречка по-купечески', 'Grechka po kupecheski'],
  }),
  family({
    key: 'lunch-makarony-flotski', title: 'Pâtes à la marine', nativeTitle: 'Макароны по-флотски', romanizedTitle: 'Makarony po-flotski',
    description: 'Des pâtes courtes sont mélangées à une garniture hachée cuite avec beaucoup d’oignon, de façon à enrober chaque morceau sans sauce liquide.',
    culturalNote: 'Les makarony po-flotski sont un plat soviétique très répandu, apprécié pour sa simplicité; leur lien historique exact avec la marine fait l’objet de récits variés.',
    category: 'Pâtes à la viande', mealType: 'lunch', region: 'Diffusion nationale', style: 'Cuisine russe soviétique',
    baseIngredients: ingredients(['pâtes de blé courtes', 480, 'g'], ['oignon', 320, 'g'], ['beurre', 65, 'g'], ['huile de tournesol', 35, 'ml'], ['eau', 3000, 'ml'], ['feuilles de laurier', 2, 'pièces'], ['poivre noir moulu', 5, 'g'], ['sel fin', 14, 'g']),
    steps: [
      'Porter l’eau à ébullition avec une partie du sel et cuire les pâtes jusqu’à tendreté en gardant une louche d’eau de cuisson.',
      'Émincer l’oignon et le faire dorer lentement dans le beurre et l’huile jusqu’à texture fondante.',
      '{{variantAction}}',
      'Ajouter la préparation {{variant}} à l’oignon et vérifier sa cuisson complète avant d’incorporer les pâtes égouttées.',
      'Mélanger à feu vif avec un peu d’eau réservée, poivrer et servir lorsque les pâtes sont uniformément enrobées.',
    ],
    variants: navyPastaVariants, prepTime: 22, cookTime: 32, baseCalories: 525, baseProtein: 16,
    budget: 'Moyen', photoQueries: ['Russian navy style pasta', 'Макароны по-флотски', 'Makarony po flotski minced meat'],
  }),
  family({
    key: 'lunch-kulebyaka-ryba', title: 'Koulibiac au poisson', nativeTitle: 'Кулебяка с рыбой', romanizedTitle: 'Kulebyaka s ryboy',
    description: 'Une grande tourte levée renferme poisson, riz, œufs et aneth en couches distinctes, protégées par une pâte scellée puis cuite au four.',
    culturalNote: 'La koulibiac est une tourte russe élaborée, documentée dans la cuisine du XIXe siècle; ses couches et sa forte proportion de garniture la distinguent.',
    category: 'Grandes tourtes au poisson', mealType: 'lunch', region: 'Russie du Nord-Ouest', style: 'Cuisine russe festive', role: 'Plat principal',
    baseIngredients: ingredients(['farine de blé', 620, 'g'], ['lait entier', 330, 'ml'], ['levure boulangère sèche', 8, 'g'], ['œufs', 5, 'pièces'], ['riz rond', 240, 'g'], ['beurre', 100, 'g'], ['oignon', 240, 'g'], ['aneth frais', 40, 'g'], ['sucre', 25, 'g'], ['sel fin', 10, 'g']),
    steps: [
      'Pétrir farine, lait tiède, levure, un œuf, sucre, beurre et sel, puis laisser lever soixante minutes à couvert.',
      'Cuire le riz, cuire trois œufs neuf minutes, faire fondre l’oignon et refroidir tous les éléments séparément.',
      '{{variantAction}}',
      'Abaisser la pâte, monter riz, poisson {{variant}}, œufs et aneth, puis fermer et sceller la tourte joint dessous.',
      'Laisser lever vingt minutes, dorer avec l’œuf restant et cuire quarante minutes à 185 °C; reposer quinze minutes avant découpe.',
    ],
    variants: fishVariants, prepTime: 55, cookTime: 65, waitTime: 95, baseCalories: 560, baseProtein: 18,
    difficulty: 'Intermédiaire', budget: 'Généreux', photoQueries: ['Russian fish kulebyaka pie', 'Кулебяка с рыбой', 'Coulibiac Russian fish pie'],
  }),
  family({
    key: 'lunch-rasstegai', title: 'Rasstegaï au poisson', nativeTitle: 'Расстегаи с рыбой', romanizedTitle: 'Rasstegai s ryboy',
    description: 'De petits pâtés levés au poisson restent ouverts au centre, ce qui permet d’ajouter une cuillerée de bouillon chaud juste après la cuisson.',
    culturalNote: 'Le rasstegaï doit son nom à son ouverture centrale et accompagne traditionnellement soupes de poisson ou bouillons dans la cuisine russe de restauration.',
    category: 'Pâtés ouverts au poisson', mealType: 'lunch', region: 'Moscou et bassin de la Volga', style: 'Cuisine de traktir russe', role: 'Plat principal',
    baseIngredients: ingredients(['farine de blé', 560, 'g'], ['lait entier', 300, 'ml'], ['levure boulangère sèche', 8, 'g'], ['œufs', 3, 'pièces'], ['riz rond cuit', 300, 'g'], ['bouillon de poisson non salé', 320, 'ml'], ['beurre', 80, 'g'], ['oignon', 220, 'g'], ['aneth frais', 35, 'g'], ['sucre', 22, 'g'], ['sel fin', 9, 'g']),
    steps: [
      'Pétrir farine, lait tiède, levure, un œuf, sucre, beurre et sel puis laisser lever soixante minutes.',
      'Faire fondre l’oignon, le mélanger au riz cuit et à l’aneth puis refroidir cette base de farce.',
      '{{variantAction}}',
      'Former seize pâtés autour du riz et du poisson {{variant}}, pincer les extrémités en laissant le centre ouvert.',
      'Lever vingt minutes, dorer avec les œufs restants, cuire vingt-cinq minutes à 190 °C puis verser un peu de bouillon chaud dans chaque ouverture.',
    ],
    variants: fishVariants, prepTime: 48, cookTime: 42, waitTime: 80, baseCalories: 500, baseProtein: 17,
    difficulty: 'Intermédiaire', budget: 'Moyen', photoQueries: ['Russian rasstegai fish pies', 'Расстегаи с рыбой', 'Rasstegai open fish pie Russia'],
  }),
  family({
    key: 'lunch-ryba-marinad', title: 'Poisson sous marinade de légumes', nativeTitle: 'Рыба под маринадом', romanizedTitle: 'Ryba pod marinadom',
    description: 'Du poisson poêlé est couvert d’une marinade cuite de carotte, oignon, tomate et vinaigre, puis laissé au frais pour que les saveurs se fondent.',
    culturalNote: 'La ryba pod marinadom est un plat froid familier de la cuisine soviétique et des tables de fête; le mot marinade désigne ici une garniture végétale cuite.',
    category: 'Poissons marinés cuits', mealType: 'lunch', region: 'Diffusion nationale', style: 'Cuisine russe soviétique', role: 'Plat principal',
    baseIngredients: ingredients(['carotte', 520, 'g'], ['oignon', 360, 'g'], ['coulis de tomate', 420, 'ml'], ['vinaigre de cidre', 45, 'ml'], ['farine de blé', 90, 'g'], ['huile de tournesol', 90, 'ml'], ['sucre', 20, 'g'], ['feuilles de laurier', 3, 'pièces'], ['poivre noir en grains', 4, 'g'], ['sel fin', 10, 'g']),
    steps: [
      'Tailler carotte et oignon en fine julienne, puis les cuire doucement dans la moitié de l’huile jusqu’à tendreté.',
      'Ajouter tomate, vinaigre, sucre, laurier et poivre, puis mijoter vingt minutes jusqu’à marinade liée.',
      '{{variantAction}}',
      'Fariner légèrement le poisson {{variant}}, le poêler dans l’huile restante jusqu’à chair opaque et le ranger dans un plat.',
      'Couvrir de marinade chaude, refroidir rapidement puis laisser reposer deux heures au réfrigérateur avant de servir.',
    ],
    variants: fishVariants, prepTime: 35, cookTime: 42, waitTime: 120, baseCalories: 350, baseProtein: 7,
    budget: 'Moyen', bentoSafe: false, storage: 'Conserver immédiatement au réfrigérateur et consommer dans la journée suivante sans laisser le poisson plus de deux heures à température ambiante.',
    photoQueries: ['Russian fish under marinade', 'Рыба под маринадом', 'Ryba pod marinadom Soviet dish'],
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

const meatPattern = /(?:^|[^\p{L}])(?:bœuf|boeuf|porc|poulet|dinde|agneau|canard|lapin|gibier|veau|saucisse|jambon|lard|bacon|foies?|foie|langue\s+de\s+bœuf|viandes?|paleron|rumsteck|jarret|côtes?\s+de\s+porc|hauts?\s+de\s+cuisse)(?=$|[^\p{L}])/iu
const fishPattern = /(?:^|[^\p{L}])(?:poissons?|saumon|truite|hareng|sprats?|sardines?|sandre|perche|brochet|cabillaud|lotte|esturgeon|sterlet|carpe|corégone|œufs?\s+de\s+saumon)(?=$|[^\p{L}])/iu
const crustaceanPattern = /(?:^|[^\p{L}])(?:écrevisses?|ecrevisses?|crustacés?)(?=$|[^\p{L}])/iu
const eggPattern = /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?!\s+de\s+(?:saumon|poisson|truite))(?=$|[^\p{L}])|mayonnaise/iu
const dairyPattern = /(?:^|[^\p{L}])(?:lait|beurre|crème|creme|smetana|kéfir|kefir|tvorog|fromage)(?=$|[^\p{L}])/iu
const honeyPattern = /(?:^|[^\p{L}])(?:miel)(?=$|[^\p{L}])/iu

const inferDiet = (text: string): DietLevel => {
  if (meatPattern.test(text)) return 'omnivore'
  if (fishPattern.test(text) || crustaceanPattern.test(text)) return 'pescetarian'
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
  if (/(?:^|[^\p{L}])(?:farine\s+de\s+blé|farine\s+de\s+seigle|semoule\s+de\s+blé|pain\s+de\s+(?:blé|seigle)|pâtes?\s+de\s+blé|orge|avoine|kvas|kvass|malt)(?=$|[^\p{L}])/iu.test(text)) values.push('Gluten')
  if (eggPattern.test(text)) values.push('Œuf')
  if (dairyPattern.test(text)) values.push('Lait')
  if (/(?:^|[^\p{L}])(?:amandes?|noix)(?=$|[^\p{L}])/iu.test(text)) values.push('Fruits à coque')
  if (/(?:^|[^\p{L}])(?:cacahuètes?|cacahuetes?|arachides?)(?=$|[^\p{L}])/iu.test(text)) values.push('Arachides')
  if (fishPattern.test(text)) values.push('Poisson')
  if (crustaceanPattern.test(text)) values.push('Crustacés')
  if (/(?:^|[^\p{L}])(?:moutarde)(?=$|[^\p{L}])/iu.test(text)) values.push('Moutarde')
  if (/(?:^|[^\p{L}])(?:céleri|celeri)(?:-rave)?(?=$|[^\p{L}])/iu.test(text)) values.push('Céleri')
  return values
}

const inferBudget = (text: string, fallback: Budget): Budget => {
  if (/(?:^|[^\p{L}])(?:esturgeon|sterlet|saumon|truite|œufs?\s+de\s+saumon|filet\s+ou\s+rumsteck)(?=$|[^\p{L}])/iu.test(text)) return 'Généreux'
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

const renderStep = (template: string, selected: RussianVariant): string => template
  .replaceAll('{{variantAction}}', selected.action)
  .replaceAll('{{variant}}', selected.title)

const mealTag: Record<CoreMeal, string> = {
  breakfast: 'petit-déjeuner',
  lunch: 'déjeuner',
}

const allFamilies = [...breakfastFamilies, ...lunchFamilies]

const buildRecipe = (spec: RussianFamily, selected: RussianVariant, index: number): RussianRecipe => {
  const recipeNumber = String(index + 1).padStart(3, '0')
  const title = `${spec.title} — ${selected.title}`
  const recipeIngredients = mergeIngredients([...spec.baseIngredients, ...selected.ingredients])
  const ingredientText = recipeIngredients.map(({ item }) => item).join(' ')
  const diet = inferDiet(ingredientText)
  return {
    id: `ru-${recipeNumber}-${spec.key}-${selected.key}`,
    slug: `ru-${slugify(title)}`,
    country: 'RU',
    region: spec.region,
    style: spec.style,
    role: spec.role,
    familyKey: `ru-${spec.key}`,
    title,
    nativeTitle: `${spec.nativeTitle} · ${selected.nativeTitle} · ${spec.mealType === 'breakfast' ? 'на завтрак' : 'на обед'}`,
    romanizedTitle: `${spec.romanizedTitle} — ${selected.romanizedTitle} — ${spec.mealType === 'breakfast' ? 'na zavtrak' : 'na obed'}`,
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
    tags: unique(['Russie', 'cuisine russe', mealTag[spec.mealType], spec.region, spec.category.toLowerCase(), ...spec.tags]),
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

export const russianBreakfastLunchRecipes: RussianRecipe[] = allFamilies.flatMap((spec, familyIndex) =>
  spec.variants.map((selected, variantIndex) => buildRecipe(spec, selected, familyIndex * 10 + variantIndex)),
)

export const russianBreakfastLunchPhotoQueries: Record<string, readonly string[]> = Object.fromEntries(
  allFamilies.map((spec) => [`ru-${spec.key}`, [...spec.photoQueries]]),
)

const breakfastCount = russianBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes.includes('breakfast')).length
const lunchCount = russianBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes.includes('lunch')).length

if (breakfastFamilies.length !== 20 || lunchFamilies.length !== 20
  || new Set(allFamilies.map((spec) => spec.key)).size !== 40
  || allFamilies.some((spec) => spec.variants.length !== 10)
  || russianBreakfastLunchRecipes.length !== 400 || breakfastCount !== 200 || lunchCount !== 200) {
  throw new Error(`Le catalogue russe matin/midi doit contenir 40 familles de 10 variantes réparties 200/200, reçu : ${russianBreakfastLunchRecipes.length}.`)
}

for (const selector of [
  (recipe: RussianRecipe) => recipe.id,
  (recipe: RussianRecipe) => recipe.slug,
  (recipe: RussianRecipe) => recipe.title,
  (recipe: RussianRecipe) => recipe.nativeTitle,
  (recipe: RussianRecipe) => recipe.romanizedTitle,
]) {
  if (new Set(russianBreakfastLunchRecipes.map(selector)).size !== russianBreakfastLunchRecipes.length) {
    throw new Error('Chaque recette russe matin/midi doit posséder des identifiants et titres uniques.')
  }
}

if (!russianBreakfastLunchRecipes.every((recipe, index) =>
  recipe.id.startsWith(`ru-${String(index + 1).padStart(3, '0')}-`)
  && recipe.country === 'RU'
  && /^ru-/.test(recipe.slug)
  && /^ru-/.test(recipe.familyKey)
  && /[А-Яа-яЁё]/u.test(recipe.nativeTitle)
  && !/[А-Яа-яЁё]/u.test(recipe.romanizedTitle)
)) {
  throw new Error('Les recettes russes doivent couvrir ru-001 à ru-400, employer du cyrillique natif et une translittération latine.')
}

if (Object.keys(russianBreakfastLunchPhotoQueries).length !== 40
  || allFamilies.some((spec) => spec.photoQueries.length !== 3)) {
  throw new Error('Chaque famille russe matin/midi doit fournir exactement trois requêtes Wikimedia Commons explicites.')
}

if (russianBreakfastLunchRecipes.some((recipe) => recipe.ingredients.length < 6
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
  throw new Error('Les recettes russes matin/midi doivent être complètes, quantifiées, exécutables et nutritionnellement plausibles par portion.')
}

for (const spec of allFamilies) {
  const familyRecipes = russianBreakfastLunchRecipes.filter((recipe) => recipe.familyKey === `ru-${spec.key}`)
  const ingredientSignatures = familyRecipes.map((recipe) => recipe.ingredients
    .map(({ item, quantity, unit }) => `${item}:${quantity}:${unit}`)
    .sort()
    .join('|'))
  const stepSignatures = familyRecipes.map((recipe) => recipe.steps.join('|'))
  const hasInvalidTime = spec.waitTime < 0 || spec.variants.some((variant, variantIndex) =>
    variant.waitTime < 0
    || familyRecipes[variantIndex]?.totalTime !== spec.prepTime + spec.cookTime + spec.waitTime + variant.waitTime)
  if (familyRecipes.length !== 10 || new Set(ingredientSignatures).size !== 10 || new Set(stepSignatures).size !== 10) {
    throw new Error(`Les dix variantes de la famille russe ${spec.key} doivent réellement modifier ingrédients et étapes.`)
  }
  if (hasInvalidTime) {
    throw new Error(`Les durées de la famille russe ${spec.key} doivent inclure chaque attente obligatoire.`)
  }
}
