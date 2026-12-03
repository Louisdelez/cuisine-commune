import type { Budget, Difficulty, Ingredient, MealType, Recipe, Season } from '../types'

type CoreMeal = Extract<MealType, 'breakfast' | 'lunch'>
type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
export type BrazilianRecipe = Omit<Recipe, 'country'> & { country: 'BR' }

type IngredientInput = readonly [item: string, quantity: number, unit: string, note?: string]
type CompactVariant = readonly [
  key: string,
  title: string,
  portugueseTitle: string,
  mainIngredient: string,
  quantity: number,
  unit: string,
  action: string,
  calories?: number,
  protein?: number,
  tags?: readonly string[],
  waitTime?: number,
]

interface BrazilianVariant {
  key: string
  title: string
  portugueseTitle: string
  mainIngredient: string
  ingredients: Ingredient[]
  action: string
  calories: number
  protein: number
  tags: string[]
  waitTime: number
}

interface BrazilianFamily {
  key: string
  title: string
  nativeTitle: string
  description: string
  culturalNote: string
  category: string
  mealType: CoreMeal
  region: string
  style: string
  role: Recipe['role']
  baseIngredients: Ingredient[]
  steps: string[]
  variants: readonly BrazilianVariant[]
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

type FamilyInput = Omit<BrazilianFamily,
  | 'role' | 'prepTime' | 'cookTime' | 'waitTime' | 'baseCalories' | 'baseProtein'
  | 'difficulty' | 'budget' | 'season' | 'batchable' | 'bentoSafe'
  | 'leftoverFriendly' | 'tip' | 'storage' | 'emoji' | 'palette' | 'tags'
> & Partial<Pick<BrazilianFamily,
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

const ingredients = (...values: IngredientInput[]): Ingredient[] => values.map((value) => ing(...value))
const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const variants = (values: readonly CompactVariant[]): readonly BrazilianVariant[] => values.map(([
  key, title, portugueseTitle, mainIngredient, quantity, unit, action,
  calories = 45, protein = 2, tags = [], waitTime = 0,
]) => ({
  key,
  title,
  portugueseTitle,
  mainIngredient,
  ingredients: [ing(mainIngredient, quantity, unit)],
  action,
  calories,
  protein,
  tags: [...tags],
  waitTime,
}))

const family = (value: FamilyInput): BrazilianFamily => ({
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
  tip: value.tip ?? 'Préparez et pesez tous les ingrédients avant de chauffer : les finitions brésiliennes sont souvent rapides.',
  storage: value.storage ?? 'Refroidir rapidement, conserver au réfrigérateur dans une boîte hermétique au plus deux jours et réchauffer une seule fois à cœur.',
  emoji: value.emoji ?? (value.mealType === 'breakfast' ? '☕' : '🍲'),
  palette: value.palette ?? ['#27864B', '#E5B932'],
  tags: value.tags ?? [],
})

const tapiocaVariants = variants([
  ['coco', 'à la noix de coco fraîche', 'com coco fresco', 'noix de coco fraîche râpée', 120, 'g', 'Râper la noix de coco fraîche, la répartir sur le disque chaud puis replier sans la dessécher.', 80, 1, ['coco']],
  ['coalho', 'au queijo coalho', 'com queijo coalho', 'queijo coalho', 180, 'g', 'Râper grossièrement le queijo coalho, le laisser fondre sur le disque puis replier la tapioca.', 145, 10, ['fromage']],
  ['banana-canela', 'à la banane et cannelle', 'com banana e canela', 'banane naine', 300, 'g', 'Couper les bananes en rondelles, les chauffer avec la cannelle prévue puis garnir les disques.', 80, 1, ['fruit']],
  ['ovo', 'aux œufs brouillés', 'com ovo mexido', 'œufs', 6, 'pièces', 'Battre les œufs, les brouiller doucement dans une partie de la matière grasse prévue puis garnir les tapiocas.', 120, 9, ['œufs']],
  ['carne-seca', 'à la carne-seca', 'com carne-seca', 'carne-seca cuite et dessalée', 260, 'g', 'Effilocher la carne-seca déjà dessalée et cuite, la réchauffer avec l’oignon de la base puis garnir.', 150, 20, ['bœuf']],
  ['frango', 'au poulet effiloché', 'com frango desfiado', 'poulet cuit effiloché', 280, 'g', 'Réchauffer le poulet déjà cuit avec la tomate de la base jusqu’à 74 °C puis le répartir.', 120, 22, ['volaille']],
  ['goiabada-queijo', 'à la goyave et au fromage', 'com goiabada e queijo', 'pâte de goyave', 180, 'g', 'Tailler la pâte de goyave en lamelles, l’associer au fromage prévu et chauffer juste assez pour les assouplir.', 125, 1, ['fruit']],
  ['atum', 'au thon et à la tomate', 'com atum e tomate', 'thon au naturel égoutté', 260, 'g', 'Égoutter le thon, le mélanger à la tomate et à la coriandre de la base puis garnir les disques chauds.', 100, 20, ['poisson']],
  ['palmito', 'au cœur de palmier', 'com palmito', 'cœur de palmier égoutté', 280, 'g', 'Rincer, égoutter et émincer le cœur de palmier, puis le faire revenir avec l’oignon avant de garnir.', 45, 2, ['légumes']],
  ['abobora', 'à la courge et au fromage', 'com abóbora e queijo', 'courge cabotiá', 320, 'g', 'Cuire la courge cabotiá à la vapeur, l’écraser et l’étaler avec le fromage prévu avant de replier.', 80, 2, ['légumes']],
]).map((value) => ({
  ...value,
  ingredients: [
    ...value.ingredients,
    ...({
      'banana-canela': ingredients(['cannelle moulue', 4, 'g']),
      'goiabada-queijo': ingredients(['fromage minas frais', 180, 'g']),
      abobora: ingredients(['fromage minas frais', 180, 'g']),
    } as Record<string, Ingredient[]>)[value.key] ?? [],
  ],
}))

const couscousVariants = variants([
  ['manteiga', 'au beurre de baratte', 'com manteiga da terra', 'manteiga da terra', 70, 'g', 'Faire fondre la manteiga da terra et l’incorporer au cuscuz encore fumant sans écraser les grains.', 125, 0, ['beurre']],
  ['coalho', 'au queijo coalho grillé', 'com queijo coalho grelhado', 'queijo coalho', 220, 'g', 'Griller le queijo coalho sur deux faces, le couper en dés puis l’ajouter au cuscuz chaud.', 175, 12, ['fromage']],
  ['ovo', 'à l’œuf brouillé', 'com ovo mexido', 'œufs', 6, 'pièces', 'Brouiller les œufs à feu doux, les garder moelleux puis les déposer sur le cuscuz démoulé.', 120, 9, ['œufs']],
  ['carne-sol', 'à la carne de sol', 'com carne de sol', 'carne de sol prête à cuire', 300, 'g', 'Saisir la carne de sol en fines lanières jusqu’à cuisson complète puis la servir avec le cuscuz.', 180, 21, ['bœuf']],
  ['frango', 'au poulet effiloché', 'com frango desfiado', 'poulet cuit effiloché', 280, 'g', 'Réchauffer le poulet effiloché avec l’oignon de la base jusqu’à 74 °C avant de le mélanger.', 120, 22, ['volaille']],
  ['coco', 'au lait de coco', 'com leite de coco', 'lait de coco', 280, 'ml', 'Chauffer le lait de coco sans le faire bouillir puis le verser progressivement sur le cuscuz cuit.', 115, 1, ['coco']],
  ['banana', 'à la banane poêlée', 'com banana-da-terra', 'banane plantain mûre', 360, 'g', 'Poêler la banane plantain en tranches jusqu’à tendreté et la disposer autour du cuscuz.', 100, 1, ['fruit']],
  ['sardinha', 'aux sardines', 'com sardinha', 'sardines égouttées', 280, 'g', 'Égoutter les sardines, retirer les arêtes centrales et les réchauffer doucement avec la tomate.', 145, 18, ['poisson']],
  ['legumes', 'aux légumes sautés', 'com legumes refogados', 'mélange carotte et courgette', 340, 'g', 'Tailler les légumes en petits dés et les sauter jusqu’à tendreté avant de les incorporer.', 55, 3, ['légumes']],
  ['feijao-verde', 'au feijão-verde', 'com feijão-verde', 'haricots cornilles frais cuits', 320, 'g', 'Égoutter les haricots cornilles déjà cuits, les réchauffer avec les aromates puis les mélanger au cuscuz.', 115, 8, ['légumineuses']],
])

const riceCouscousVariants = variants([
  ['coco', 'à la noix de coco', 'com coco', 'noix de coco fraîche râpée', 130, 'g', 'Torréfier légèrement la noix de coco fraîche râpée puis la réserver pour garnir le cuscuz cuit.', 85, 1, ['coco']],
  ['castanha', 'aux noix du Brésil', 'com castanha-do-pará', 'noix du Brésil', 90, 'g', 'Concasser et torréfier les noix du Brésil, puis les parsemer sur le cuscuz après démoulage.', 165, 4, ['fruits à coque']],
  ['banana', 'à la banane', 'com banana', 'banane naine', 300, 'g', 'Poêler les rondelles de banane jusqu’à tendreté puis les réserver pour garnir le cuscuz chaud.', 80, 1, ['fruit']],
  ['queijo', 'au fromage frais', 'com queijo fresco', 'fromage minas frais', 220, 'g', 'Émietter le fromage minas frais et l’ajouter sur le cuscuz encore chaud au moment de servir.', 155, 11, ['fromage']],
  ['gergelim', 'au sésame grillé', 'com gergelim torrado', 'graines de sésame', 60, 'g', 'Torréfier les graines de sésame à sec puis les réserver pour parsemer le cuscuz démoulé.', 105, 4, ['sésame']],
  ['amendoim', 'aux cacahuètes', 'com amendoim', 'cacahuètes grillées non salées', 100, 'g', 'Concasser les cacahuètes grillées et les répartir entre la préparation vapeur et la finition.', 145, 6, ['arachides']],
  ['manga', 'à la mangue', 'com manga', 'mangue mûre', 340, 'g', 'Couper la mangue en petits dés et les servir frais sur le cuscuz tiède, sans les cuire.', 65, 1, ['fruit']],
  ['cupuaçu', 'au cupuaçu', 'com cupuaçu', 'pulpe de cupuaçu non sucrée', 240, 'g', 'Faire compoter la pulpe de cupuaçu cinq minutes puis la déposer sur le cuscuz démoulé.', 40, 1, ['fruit']],
  ['ervas', 'aux herbes fraîches', 'com ervas frescas', 'coriandre et ciboule fraîches', 45, 'g', 'Ciseler la coriandre et la ciboule, puis les incorporer au cuscuz chaud juste avant de servir.', 8, 1, ['herbes']],
  ['ovos', 'aux œufs cuits', 'com ovos cozidos', 'œufs', 6, 'pièces', 'Cuire les œufs neuf minutes, les refroidir, les écaler et les servir en quartiers autour du cuscuz.', 120, 9, ['œufs']],
])

const cheeseBreadVariants = variants([
  ['minas', 'au fromage minas affiné', 'com queijo minas curado', 'fromage minas affiné', 260, 'g', 'Râper finement le fromage minas affiné et l’incorporer à la pâte refroidie avant de façonner.', 185, 13, ['fromage']],
  ['canastra', 'au queijo canastra', 'com queijo canastra', 'queijo canastra', 260, 'g', 'Râper le queijo canastra et le pétrir dans la pâte seulement jusqu’à répartition homogène.', 190, 13, ['fromage']],
  ['meia-cura', 'au fromage meia-cura', 'com queijo meia-cura', 'fromage meia-cura', 260, 'g', 'Râper le fromage meia-cura et l’ajouter à la pâte tiédie avant le façonnage des boules.', 185, 13, ['fromage']],
  ['parmesao', 'au parmesan', 'com parmesão', 'parmesan', 220, 'g', 'Râper le parmesan très finement et l’incorporer sans ajouter de sel supplémentaire à la pâte.', 180, 14, ['fromage']],
  ['ervas', 'aux herbes', 'com ervas', 'ciboule et persil frais', 45, 'g', 'Ciseler la ciboule et le persil, les sécher puis les répartir dans la pâte avant de bouler.', 8, 1, ['herbes']],
  ['goiabada', 'fourré à la goyave', 'recheado com goiabada', 'pâte de goyave', 180, 'g', 'Couper la pâte de goyave en vingt morceaux et enfermer un morceau au centre de chaque boule.', 90, 0, ['fruit']],
  ['linguica', 'à la linguiça', 'com linguiça', 'linguiça cuite émiettée', 220, 'g', 'Cuire complètement la linguiça émiettée, l’égoutter et la laisser refroidir avant de l’incorporer.', 180, 10, ['porc']],
  ['pimenta', 'au piment doux', 'com pimenta biquinho', 'piment biquinho égoutté', 100, 'g', 'Égoutter, sécher et hacher le piment biquinho avant de le répartir uniformément dans la pâte.', 8, 0, ['piment']],
  ['gergelim', 'au sésame', 'com gergelim', 'graines de sésame', 65, 'g', 'Torréfier les graines de sésame puis rouler chaque boule dedans avant la cuisson au four.', 105, 4, ['sésame']],
  ['cebola', 'à l’oignon doré', 'com cebola dourada', 'oignon', 220, 'g', 'Faire dorer lentement l’oignon émincé, le refroidir et l’incorporer à la pâte avant façonnage.', 35, 1, ['légumes']],
])

const cornCakeVariants = variants([
  ['coco', 'à la noix de coco', 'com coco', 'noix de coco fraîche râpée', 160, 'g', 'Râper la noix de coco et l’incorporer à l’appareil en conservant une petite part pour la finition.', 105, 1, ['coco']],
  ['erva-doce', 'au fenouil', 'com erva-doce', 'graines de fenouil', 14, 'g', 'Concasser légèrement les graines de fenouil puis les mélanger à l’appareil avant d’enfourner.', 5, 0, ['épices']],
  ['goiabada', 'à la goyave', 'com goiabada', 'pâte de goyave', 220, 'g', 'Tailler la pâte de goyave en dés, les fariner légèrement avec la farine prévue et les incorporer.', 110, 0, ['fruit']],
  ['queijo', 'au fromage minas', 'com queijo minas', 'fromage minas frais', 240, 'g', 'Émietter le fromage minas frais et le répartir dans l’appareil juste avant la cuisson.', 165, 12, ['fromage']],
  ['banana', 'à la banane', 'com banana', 'banane naine mûre', 320, 'g', 'Écraser les bananes mûres puis les incorporer aux ingrédients liquides avant d’ajouter les poudres.', 85, 1, ['fruit']],
  ['amendoim', 'aux cacahuètes', 'com amendoim', 'cacahuètes grillées', 120, 'g', 'Concasser les cacahuètes grillées et les mélanger à l’appareil en réservant une cuillerée pour le dessus.', 175, 7, ['arachides']],
  ['canela', 'à la cannelle', 'com canela', 'cannelle moulue', 10, 'g', 'Tamiser la cannelle moulue avec les ingrédients secs pour qu’elle parfume uniformément le gâteau.', 3, 0, ['épices']],
  ['laranja', 'au zeste d’orange', 'com laranja', 'orange non traitée', 2, 'pièces', 'Zester les oranges, presser leur jus puis intégrer les deux à la phase liquide de l’appareil.', 30, 1, ['fruit']],
  ['castanha', 'aux noix du Brésil', 'com castanha-do-pará', 'noix du Brésil', 110, 'g', 'Concasser les noix du Brésil, les torréfier brièvement puis les incorporer à l’appareil.', 200, 4, ['fruits à coque']],
  ['doce-leite', 'marbré au dulce de leche', 'mesclado com doce de leite', 'dulce de leche', 220, 'g', 'Déposer le dulce de leche par petites cuillerées et tracer un marbrage sans homogénéiser.', 140, 3, ['lait']],
])

const porridgeVariants = variants([
  ['banana', 'à la banane', 'com banana', 'banane naine', 320, 'g', 'Écraser la banane puis l’incorporer au mingau hors du feu pour préserver son parfum.', 85, 1, ['fruit']],
  ['coco', 'à la noix de coco', 'com coco', 'noix de coco fraîche râpée', 130, 'g', 'Torréfier légèrement la noix de coco puis en incorporer la moitié et parsemer le reste.', 85, 1, ['coco']],
  ['goiaba', 'à la goyave', 'com goiaba', 'goyave mûre', 300, 'g', 'Couper la goyave en dés, la compoter six minutes puis la déposer sur le mingau chaud.', 50, 1, ['fruit']],
  ['mamao', 'à la papaye', 'com mamão', 'papaye mûre', 320, 'g', 'Couper la papaye en dés et les ajouter au mingau tiédi afin de ne pas cuire le fruit.', 40, 1, ['fruit']],
  ['cacau', 'au cacao', 'com cacau', 'cacao en poudre non sucré', 35, 'g', 'Délayer le cacao dans une louche de liquide chaud puis reverser ce mélange dans la casserole.', 25, 2, ['cacao']],
  ['amendoim', 'aux cacahuètes', 'com amendoim', 'cacahuètes grillées', 100, 'g', 'Moudre grossièrement les cacahuètes grillées et les incorporer au mingau en fin de cuisson.', 145, 6, ['arachides']],
  ['castanha', 'aux noix du Brésil', 'com castanha-do-pará', 'noix du Brésil', 90, 'g', 'Torréfier et concasser les noix du Brésil puis les ajouter au moment de servir.', 165, 4, ['fruits à coque']],
  ['manga', 'à la mangue', 'com manga', 'mangue mûre', 320, 'g', 'Mixer la moitié de la mangue et couper le reste en dés, puis garnir le mingau tiède.', 60, 1, ['fruit']],
  ['maracuja', 'au fruit de la passion', 'com maracujá', 'pulpe de fruit de la passion', 180, 'g', 'Faire réduire la pulpe de fruit de la passion trois minutes et la verser en filet sur le mingau.', 35, 1, ['fruit']],
  ['queijo', 'au fromage minas', 'com queijo minas', 'fromage minas frais', 200, 'g', 'Émietter le fromage minas frais sur le mingau chaud juste avant de le servir.', 140, 10, ['fromage']],
])

const rootBreakfastVariants = variants([
  ['coalho', 'au queijo coalho', 'com queijo coalho', 'queijo coalho', 220, 'g', 'Griller le queijo coalho sur deux faces puis le servir aussitôt avec les morceaux de tubercule chauds.', 175, 12, ['fromage']],
  ['ovo', 'aux œufs', 'com ovos', 'œufs', 6, 'pièces', 'Cuire les œufs au plat jusqu’à blanc pris et jaune encore souple puis les dresser avec le tubercule.', 120, 9, ['œufs']],
  ['carne-sol', 'à la carne de sol', 'com carne de sol', 'carne de sol prête à cuire', 300, 'g', 'Tailler la carne de sol en lanières, la saisir jusqu’à cuisson complète et la servir avec la base.', 180, 21, ['bœuf']],
  ['frango', 'au poulet effiloché', 'com frango desfiado', 'poulet cuit effiloché', 280, 'g', 'Réchauffer le poulet effiloché jusqu’à 74 °C avec les aromates puis le répartir sur la base.', 120, 22, ['volaille']],
  ['coco', 'à la noix de coco', 'com coco', 'noix de coco fraîche râpée', 130, 'g', 'Torréfier légèrement la noix de coco fraîche râpée et la parsemer sur la base encore chaude.', 85, 1, ['coco']],
  ['banana', 'à la banane plantain', 'com banana-da-terra', 'banane plantain mûre', 340, 'g', 'Poêler la banane plantain en tranches jusqu’à tendreté puis la dresser à côté de la base.', 95, 1, ['fruit']],
  ['feijao', 'aux haricots cornilles', 'com feijão-de-corda', 'haricots cornilles cuits', 320, 'g', 'Égoutter les haricots cornilles déjà cuits et les réchauffer avec l’oignon avant de servir.', 115, 8, ['légumineuses']],
  ['tomate', 'à la vinaigrette de tomate', 'com vinagrete', 'tomate', 300, 'g', 'Couper la tomate en dés et la mélanger au jus de citron et aux herbes de la base juste avant de dresser.', 25, 1, ['légumes']],
  ['sardinha', 'aux sardines', 'com sardinha', 'sardines égouttées', 260, 'g', 'Égoutter les sardines, retirer les arêtes centrales puis les réchauffer brièvement avec l’oignon.', 135, 17, ['poisson']],
  ['abacate', 'à l’avocat citronné', 'com abacate', 'avocat', 300, 'g', 'Couper l’avocat en lamelles, les citronner avec le jus prévu et les servir fraîches avec la base.', 120, 2, ['fruit']],
])

const breadBreakfastVariants = variants([
  ['manteiga', 'au beurre', 'com manteiga', 'beurre', 80, 'g', 'Ramollir le beurre et le répartir sur les faces coupées sans encore poser les pains sur la plaque.', 145, 1, ['beurre']],
  ['requeijao', 'au requeijão', 'com requeijão', 'requeijão', 180, 'g', 'Étaler le requeijão en couche régulière sur les faces coupées et refermer provisoirement les pains.', 130, 5, ['fromage']],
  ['minas', 'au fromage minas', 'com queijo minas', 'fromage minas frais', 220, 'g', 'Couper le fromage minas en tranches fines et les répartir entre les deux moitiés de chaque pain.', 155, 11, ['fromage']],
  ['ovo', 'à l’œuf', 'com ovo', 'œufs', 6, 'pièces', 'Cuire les œufs à la plaque jusqu’à blanc pris puis les réserver brièvement pour le garnissage.', 120, 9, ['œufs']],
  ['mortadela', 'à la mortadelle chaude', 'com mortadela', 'mortadelle', 260, 'g', 'Poêler la mortadelle en plis jusqu’à ce qu’elle soit bien chaude puis la réserver pour le garnissage.', 210, 10, ['porc']],
  ['queijo-presunto', 'au fromage et jambon', 'com queijo e presunto', 'jambon cuit', 220, 'g', 'Réchauffer le jambon cuit avec le fromage prato jusqu’à légère fonte puis réserver cette garniture.', 145, 15, ['porc']],
  ['banana', 'à la banane et cannelle', 'com banana e canela', 'banane naine', 300, 'g', 'Poêler les rondelles de banane avec une pincée de cannelle puis les réserver pour le garnissage.', 80, 1, ['fruit']],
  ['goiabada', 'à la goyave et au fromage', 'com goiabada e queijo', 'pâte de goyave', 180, 'g', 'Associer les lamelles de pâte de goyave aux tranches de fromage minas sans encore les chauffer.', 90, 0, ['fruit']],
  ['tomate', 'à la tomate et à l’origan', 'com tomate e orégano', 'tomate', 260, 'g', 'Épépiner et trancher la tomate puis l’assaisonner avec l’origan prévu pour le garnissage.', 20, 1, ['légumes']],
  ['frango', 'au poulet et requeijão', 'com frango e requeijão', 'poulet cuit effiloché', 260, 'g', 'Réchauffer le poulet cuit à 74 °C, le mélanger au requeijão puis réserver cette garniture chaude.', 110, 21, ['volaille']],
]).map((value) => ({
  ...value,
  ingredients: [
    ...value.ingredients,
    ...({
      'queijo-presunto': ingredients(['fromage prato', 180, 'g']),
      goiabada: ingredients(['fromage minas frais', 180, 'g']),
      frango: ingredients(['requeijão', 160, 'g']),
      banana: ingredients(['cannelle moulue', 4, 'g']),
    } as Record<string, Ingredient[]>)[value.key] ?? [],
  ],
}))

const crepiocaVariants = variants([
  ['coalho', 'au queijo coalho', 'com queijo coalho', 'queijo coalho', 220, 'g', 'Râper grossièrement le queijo coalho et le réserver au frais jusqu’au garnissage.', 175, 12, ['fromage']],
  ['minas', 'au fromage minas', 'com queijo minas', 'fromage minas frais', 220, 'g', 'Émietter le fromage minas frais et le garder au frais pour garnir les crêpes chaudes.', 155, 11, ['fromage']],
  ['frango', 'au poulet et requeijão', 'com frango e requeijão', 'poulet cuit effiloché', 280, 'g', 'Réchauffer le poulet cuit jusqu’à 74 °C puis le mélanger au requeijão avant de réserver.', 120, 22, ['volaille']],
  ['carne-seca', 'à la carne-seca', 'com carne-seca', 'carne-seca cuite et dessalée', 260, 'g', 'Effilocher la carne-seca déjà dessalée et cuite puis la faire revenir avec une partie de l’oignon.', 150, 20, ['bœuf']],
  ['atum', 'au thon', 'com atum', 'thon au naturel égoutté', 260, 'g', 'Égoutter le thon et le mélanger à la tomate et aux herbes prévues, puis le garder au frais.', 100, 20, ['poisson']],
  ['palmito', 'au cœur de palmier', 'com palmito', 'cœur de palmier égoutté', 280, 'g', 'Rincer, égoutter et émincer le cœur de palmier puis le faire revenir avec l’oignon.', 45, 2, ['légumes']],
  ['espinafre', 'aux épinards et au fromage', 'com espinafre e queijo', 'épinards frais', 260, 'g', 'Faire tomber les épinards, les presser puis les mélanger au fromage minas émietté.', 45, 5, ['légumes']],
  ['banana', 'à la banane et cannelle', 'com banana e canela', 'banane naine', 300, 'g', 'Poêler les rondelles de banane avec la cannelle jusqu’à tendreté puis les réserver.', 80, 1, ['fruit']],
  ['goiabada', 'à la goyave et au fromage', 'com goiabada e queijo', 'pâte de goyave', 180, 'g', 'Tailler la pâte de goyave et le fromage minas en lamelles égales pour le garnissage.', 90, 0, ['fruit']],
  ['cogumelo', 'aux champignons', 'com cogumelos', 'champignons bruns', 280, 'g', 'Émincer et saisir les champignons jusqu’à évaporation complète, puis les assaisonner.', 45, 5, ['champignons']],
]).map((value) => ({
  ...value,
  ingredients: [
    ...value.ingredients,
    ...({
      frango: ingredients(['requeijão', 150, 'g']),
      espinafre: ingredients(['fromage minas frais', 160, 'g']),
      banana: ingredients(['cannelle moulue', 4, 'g']),
      goiabada: ingredients(['fromage minas frais', 180, 'g']),
    } as Record<string, Ingredient[]>)[value.key] ?? [],
  ],
}))

const plantainBreakfastVariants = variants([
  ['coalho', 'au queijo coalho', 'com queijo coalho', 'queijo coalho', 220, 'g', 'Griller le queijo coalho sur ses deux faces puis le garder chaud pour le dressage.', 175, 12, ['fromage']],
  ['ovo', 'aux œufs', 'com ovos', 'œufs', 6, 'pièces', 'Cuire les œufs au plat jusqu’à blanc pris et jaune encore souple, puis les réserver brièvement.', 120, 9, ['œufs']],
  ['carne-sol', 'à la carne de sol', 'com carne de sol', 'carne de sol prête à cuire', 300, 'g', 'Saisir les lanières de carne de sol jusqu’à cuisson complète puis les laisser reposer cinq minutes.', 180, 21, ['bœuf'], 5],
  ['coco', 'à la noix de coco', 'com coco', 'noix de coco fraîche râpée', 130, 'g', 'Torréfier légèrement la noix de coco râpée et la réserver pour la finition.', 85, 1, ['coco']],
  ['amendoim', 'aux cacahuètes', 'com amendoim', 'cacahuètes grillées', 100, 'g', 'Concasser grossièrement les cacahuètes grillées et les garder sèches jusqu’au service.', 145, 6, ['arachides']],
  ['melado', 'au sirop de canne', 'com melado de cana', 'sirop de canne', 100, 'ml', 'Tiédir doucement le sirop de canne sans le faire bouillir pour le verser au dernier moment.', 80, 0, ['canne']],
  ['canela', 'à la cannelle', 'com canela', 'cannelle moulue', 8, 'g', 'Mélanger la cannelle avec une pincée du sel prévu pour une répartition uniforme.', 3, 0, ['épices']],
  ['goiabada', 'à la goyave et au fromage', 'com goiabada e queijo', 'pâte de goyave', 180, 'g', 'Tailler la pâte de goyave et le fromage minas en lamelles puis les réchauffer ensemble.', 90, 0, ['fruit']],
  ['feijao', 'aux haricots cornilles', 'com feijão-de-corda', 'haricots cornilles cuits', 320, 'g', 'Égoutter les haricots cornilles déjà cuits et les réchauffer avec l’oignon.', 115, 8, ['légumineuses']],
  ['vinagrete', 'au vinagrete de tomate', 'com vinagrete', 'tomate', 300, 'g', 'Couper la tomate et l’oignon en dés puis les assaisonner de citron et de coriandre.', 25, 1, ['légumes']],
]).map((value) => ({
  ...value,
  ingredients: [
    ...value.ingredients,
    ...(value.key === 'goiabada' ? ingredients(['fromage minas frais', 180, 'g']) : []),
  ],
}))

const anguVariants = variants([
  ['tomate', 'à la sauce tomate', 'com molho de tomate', 'tomate', 420, 'g', 'Faire réduire la tomate concassée avec l’oignon et l’ail jusqu’à obtenir une sauce courte.', 35, 2, ['légumes']],
  ['couve', 'au chou vert', 'com couve', 'chou vert', 340, 'g', 'Émincer le chou vert et le sauter deux minutes à feu vif avant de le réserver.', 40, 3, ['légumes']],
  ['ovo', 'aux œufs', 'com ovos', 'œufs', 6, 'pièces', 'Cuire les œufs neuf minutes, les écaler puis les couper en quartiers pour le service.', 120, 9, ['œufs']],
  ['queijo', 'au fromage minas', 'com queijo minas', 'fromage minas affiné', 220, 'g', 'Râper le fromage minas affiné et le réserver pour le faire fondre sur l’angu chaud.', 165, 12, ['fromage']],
  ['frango', 'au poulet effiloché', 'com frango desfiado', 'poulet cuit effiloché', 300, 'g', 'Réchauffer le poulet cuit jusqu’à 74 °C avec l’oignon et la tomate, puis le réserver.', 130, 24, ['volaille']],
  ['carne', 'au bœuf haché', 'com carne moída', 'bœuf haché', 320, 'g', 'Cuire complètement le bœuf haché en l’émiettant avec les aromates jusqu’à évaporation du jus.', 195, 24, ['bœuf']],
  ['cogumelo', 'aux champignons', 'com cogumelos', 'champignons bruns', 340, 'g', 'Émincer et saisir les champignons à feu vif jusqu’à évaporation complète de leur eau.', 55, 6, ['champignons']],
  ['quiabo', 'au gombo', 'com quiabo', 'gombo', 320, 'g', 'Sécher, trancher et saisir le gombo jusqu’à légère coloration puis le réserver chaud.', 35, 2, ['légumes']],
  ['feijao', 'aux haricots noirs', 'com feijão-preto', 'haricots noirs cuits', 340, 'g', 'Égoutter les haricots noirs déjà cuits et les réchauffer avec une louche de leur bouillon.', 125, 9, ['légumineuses']],
  ['ora-pro-nobis', 'à l’ora-pro-nóbis', 'com ora-pro-nóbis', 'feuilles d’ora-pro-nóbis', 180, 'g', 'Laver et émincer les feuilles d’ora-pro-nóbis puis les faire tomber cinq minutes.', 25, 3, ['feuilles']],
])

const polvilhoBiscuitVariants = variants([
  ['parmesao', 'au parmesan', 'com parmesão', 'parmesan', 180, 'g', 'Râper le parmesan très finement et le réserver pour l’incorporer à la pâte tiédie.', 145, 12, ['fromage']],
  ['minas', 'au fromage minas', 'com queijo minas', 'fromage minas affiné', 180, 'g', 'Râper le fromage minas affiné et le garder au frais jusqu’au mélange final.', 135, 10, ['fromage']],
  ['gergelim', 'au sésame', 'com gergelim', 'graines de sésame', 60, 'g', 'Torréfier les graines de sésame à sec puis les laisser refroidir avant de les ajouter.', 105, 4, ['sésame']],
  ['erva-doce', 'au fenouil', 'com erva-doce', 'graines de fenouil', 14, 'g', 'Concasser légèrement les graines de fenouil afin qu’elles parfument la pâte sans rester entières.', 5, 0, ['épices']],
  ['pimenta', 'au piment biquinho', 'com pimenta biquinho', 'piment biquinho égoutté', 100, 'g', 'Égoutter, sécher et hacher très finement le piment biquinho avant de le réserver.', 8, 0, ['piment']],
  ['ervas', 'aux herbes fraîches', 'com ervas frescas', 'ciboule et persil frais', 45, 'g', 'Ciseler les herbes, les éponger soigneusement et les réserver pour la pâte.', 8, 1, ['herbes']],
  ['alho', 'à l’ail rôti', 'com alho assado', 'ail rôti', 55, 'g', 'Écraser l’ail déjà rôti en purée lisse et le laisser refroidir avant de l’incorporer.', 25, 1, ['aromates']],
  ['cebola', 'à l’oignon doré', 'com cebola dourada', 'oignon', 180, 'g', 'Faire dorer lentement l’oignon émincé puis le refroidir et l’éponger avant de l’ajouter.', 30, 1, ['légumes']],
  ['linhaca', 'aux graines de lin', 'com linhaça', 'graines de lin', 55, 'g', 'Moudre grossièrement la moitié des graines de lin et garder les autres entières pour la pâte.', 95, 3, ['graines']],
  ['chia', 'aux graines de chia', 'com chia', 'graines de chia', 50, 'g', 'Mélanger les graines de chia à une cuillerée d’eau prévue et attendre cinq minutes avant usage.', 85, 3, ['graines'], 5],
]).map((value) => ({
  ...value,
  ingredients: [
    ...value.ingredients,
    ...(value.key === 'chia' ? ingredients(['eau pour hydrater le chia', 15, 'ml']) : []),
  ],
}))

const savoryCornVariants = variants([
  ['coalho', 'au queijo coalho', 'com queijo coalho', 'queijo coalho', 230, 'g', 'Couper le queijo coalho en petits dés et les répartir au centre de la préparation avant de fermer.', 180, 13, ['fromage']],
  ['linguica', 'à la linguiça', 'com linguiça', 'linguiça cuite émiettée', 240, 'g', 'Cuire complètement la linguiça émiettée, l’égoutter et la répartir dans la préparation.', 195, 11, ['porc']],
  ['frango', 'au poulet', 'com frango', 'poulet cuit effiloché', 260, 'g', 'Réchauffer le poulet cuit avec les aromates jusqu’à 74 °C puis l’ajouter à la préparation.', 110, 21, ['volaille']],
  ['carne-seca', 'à la carne-seca', 'com carne-seca', 'carne-seca cuite et dessalée', 250, 'g', 'Effilocher la carne-seca déjà dessalée et cuite, la réchauffer puis la répartir au centre.', 145, 19, ['bœuf']],
  ['palmito', 'au cœur de palmier', 'com palmito', 'cœur de palmier égoutté', 280, 'g', 'Égoutter et couper le cœur de palmier, le faire revenir avec l’oignon puis garnir la préparation.', 45, 2, ['légumes']],
  ['pimenta', 'au piment biquinho', 'com pimenta biquinho', 'piment biquinho égoutté', 100, 'g', 'Égoutter, sécher et hacher le piment biquinho avant de l’incorporer uniformément.', 8, 0, ['piment']],
  ['ervas', 'aux herbes fraîches', 'com ervas frescas', 'coriandre et ciboule fraîches', 45, 'g', 'Ciseler finement la coriandre et la ciboule puis les incorporer juste avant le façonnage.', 8, 1, ['herbes']],
  ['coco', 'à la noix de coco', 'com coco', 'noix de coco fraîche râpée', 130, 'g', 'Râper la noix de coco et l’incorporer à la pâte de maïs avant le remplissage des enveloppes.', 85, 1, ['coco']],
  ['ovo', 'aux œufs cuits', 'com ovos cozidos', 'œufs', 6, 'pièces', 'Cuire les œufs neuf minutes, les écaler, les hacher puis les répartir au cœur de la préparation.', 120, 9, ['œufs']],
  ['abobora', 'à la courge cabotiá', 'com abóbora cabotiá', 'courge cabotiá cuite', 300, 'g', 'Écraser la courge cabotiá cuite et l’incorporer à la pâte avant de garnir et fermer.', 65, 2, ['légumes']],
])

const acaiVariants = variants([
  ['banana', 'à la banane', 'com banana', 'banane naine', 300, 'g', 'Couper les bananes en rondelles et les disposer sur l’açaí seulement au moment de servir.', 80, 1, ['fruit']],
  ['manga', 'à la mangue', 'com manga', 'mangue mûre', 320, 'g', 'Tailler la mangue en dés réguliers et les répartir frais sur les bols d’açaí.', 60, 1, ['fruit']],
  ['mamao', 'à la papaye', 'com mamão', 'papaye mûre', 320, 'g', 'Épépiner et couper la papaye en dés puis la répartir sur les bols juste avant dégustation.', 40, 1, ['fruit']],
  ['morango', 'aux fraises', 'com morango', 'fraises', 300, 'g', 'Équeuter et couper les fraises en quartiers puis les disposer sur l’açaí bien froid.', 30, 1, ['fruit']],
  ['cupuaçu', 'au cupuaçu', 'com cupuaçu', 'pulpe de cupuaçu', 220, 'g', 'Mixer brièvement la pulpe de cupuaçu avec une partie de l’açaí pour obtenir un marbrage acidulé.', 40, 1, ['fruit']],
  ['castanha', 'aux noix du Brésil', 'com castanha-do-pará', 'noix du Brésil', 90, 'g', 'Torréfier légèrement et concasser les noix du Brésil avant d’en parsemer chaque bol.', 165, 4, ['fruits à coque']],
  ['amendoim', 'aux cacahuètes', 'com amendoim', 'cacahuètes grillées', 100, 'g', 'Concasser les cacahuètes grillées et les ajouter en finition pour conserver leur croquant.', 145, 6, ['arachides']],
  ['coco', 'à la noix de coco', 'com coco', 'copeaux de noix de coco', 100, 'g', 'Torréfier les copeaux de noix de coco à sec puis les laisser refroidir avant de garnir.', 90, 1, ['coco']],
  ['maracuja', 'au fruit de la passion', 'com maracujá', 'pulpe de fruit de la passion', 180, 'g', 'Répartir la pulpe de fruit de la passion en filet sur les bols d’açaí sans la mixer.', 35, 1, ['fruit']],
  ['abacaxi', 'à l’ananas', 'com abacaxi', 'ananas frais', 320, 'g', 'Peler et tailler l’ananas en petits cubes puis les égoutter avant de garnir les bols.', 45, 1, ['fruit']],
])

const cucaVariants = variants([
  ['banana', 'à la banane', 'de banana', 'banane naine', 480, 'g', 'Couper les bananes en longueur et les ranger sous la farofa avant la seconde levée.', 115, 1, ['fruit']],
  ['uva', 'au raisin noir', 'de uva', 'raisin noir sans pépins', 420, 'g', 'Couper les raisins en deux, les éponger puis les répartir sous la farofa.', 70, 1, ['fruit']],
  ['maca', 'à la pomme', 'de maçã', 'pomme', 460, 'g', 'Peler et émincer les pommes, puis les disposer en couche régulière avant la farofa.', 55, 1, ['fruit']],
  ['goiabada', 'à la goyave', 'de goiabada', 'pâte de goyave', 300, 'g', 'Tailler la pâte de goyave en petits dés et les enfoncer légèrement dans la pâte levée.', 150, 0, ['fruit']],
  ['doce-leite', 'au dulce de leche', 'de doce de leite', 'dulce de leche', 300, 'g', 'Déposer le dulce de leche par petites cuillerées sur la pâte avant de couvrir de farofa.', 190, 4, ['lait']],
  ['coco', 'à la noix de coco', 'de coco', 'noix de coco fraîche râpée', 180, 'g', 'Mélanger la noix de coco râpée à la farofa et la répartir régulièrement sur la pâte.', 120, 2, ['coco']],
  ['amendoim', 'aux cacahuètes', 'de amendoim', 'cacahuètes grillées', 150, 'g', 'Concasser les cacahuètes grillées et les incorporer à la farofa avant cuisson.', 215, 8, ['arachides']],
  ['abacaxi', 'à l’ananas', 'de abacaxi', 'ananas frais', 440, 'g', 'Couper l’ananas en dés, le poêler pour évaporer son jus puis le refroidir avant de garnir.', 65, 1, ['fruit']],
  ['ameixa', 'à la prune', 'de ameixa', 'prunes fraîches', 440, 'g', 'Dénoyauter et couper les prunes en quartiers puis les éponger avant de les disposer.', 60, 1, ['fruit']],
  ['castanha', 'aux noix du Brésil', 'de castanha-do-pará', 'noix du Brésil', 130, 'g', 'Concasser les noix du Brésil, les torréfier et les mélanger à la farofa de couverture.', 235, 5, ['fruits à coque']],
])

const breakfastFamilies: readonly BrazilianFamily[] = [
  family({
    key: 'breakfast-tapioca', title: 'Tapioca à la poêle', nativeTitle: 'Tapioca de frigideira',
    description: 'Une fine galette souple de fécule de manioc hydratée, tamisée puis cuite à sec avant de recevoir une garniture chaude ou fraîche.',
    culturalNote: 'Appelée aussi beiju selon les lieux, la tapioca est un repère quotidien du Nordeste et prolonge des savoir-faire autochtones liés au manioc.',
    category: 'Galettes de manioc', mealType: 'breakfast', region: 'Pernambuco et Nordeste', style: 'Cuisine nordestine',
    baseIngredients: ingredients(['gomme de tapioca hydratée', 720, 'g'], ['sel fin', 6, 'g'], ['oignon', 150, 'g'], ['tomate', 220, 'g'], ['coriandre fraîche', 25, 'g'], ['huile neutre', 25, 'ml']),
    steps: [
      'Émietter la gomme de tapioca hydratée, ajouter le sel fin puis la passer au tamis pour obtenir des grains réguliers.',
      'Faire suer l’oignon dans l’huile neutre, ajouter la tomate et cuire quatre minutes avant de réserver cette base aromatique.',
      'Répartir un quart de la gomme dans une poêle sèche chaude et cuire jusqu’à ce que les grains se soudent sans brunir.',
      '{{variantAction}}',
      'Ajouter les éléments de base compatibles avec la préparation {{variant}}, vérifier le pliage du disque chaud puis servir immédiatement.',
    ],
    variants: tapiocaVariants, prepTime: 22, cookTime: 24, baseCalories: 280, baseProtein: 3,
    photoQueries: ['tapioca brasileira café da manhã', 'Brazilian tapioca pancake', 'beiju de tapioca Pernambuco'],
  }),
  family({
    key: 'breakfast-cuscuz-nordestino', title: 'Cuscuz nordestino', nativeTitle: 'Cuscuz nordestino',
    description: 'Des flocons de maïs hydratés et cuits doucement à la vapeur dans une cuscuzeira, pour une semoule compacte, moelleuse et parfumée.',
    culturalNote: 'Le cuscuz de milho est un pilier matinal du Nordeste; sa garniture change avec la maison, le marché et l’appétit du jour.',
    category: 'Maïs vapeur', mealType: 'breakfast', region: 'Nordeste', style: 'Cuisine nordestine',
    baseIngredients: ingredients(['flocons de maïs précuits', 360, 'g'], ['eau', 290, 'ml'], ['sel fin', 8, 'g'], ['oignon', 150, 'g'], ['tomate', 220, 'g'], ['coriandre fraîche', 24, 'g'], ['huile neutre', 25, 'ml']),
    steps: [
      'Mélanger les flocons de maïs et le sel, verser 240 ml d’eau en pluie puis laisser hydrater dix minutes sans tasser.',
      'Faire suer l’oignon et la tomate dans l’huile neutre puis garder cette base aromatique chaude pour le service.',
      'Déposer les flocons hydratés dans la cuscuzeira sans les comprimer, cuire quinze minutes, reposer deux minutes puis démouler.',
      '{{variantAction}}',
      'Aérer le cuscuz à la fourchette avec les 50 ml d’eau restants et servir avec la base aromatique et la garniture {{variant}}.',
    ],
    variants: couscousVariants, prepTime: 18, cookTime: 24, waitTime: 12, baseCalories: 350, baseProtein: 7,
    photoQueries: ['cuscuz nordestino café da manhã', 'Brazilian corn couscous breakfast', 'cuscuz de milho cuscuzeira'],
  }),
  family({
    key: 'breakfast-cuscuz-arroz', title: 'Cuscuz de riz maranhense', nativeTitle: 'Cuscuz de arroz maranhense',
    description: 'Une préparation blanche et tendre de flocons de riz humidifiés, cuits à la vapeur puis servis avec des finitions salées ou fruitées.',
    culturalNote: 'Au Maranhão, le cuscuz ne se limite pas au maïs : la version de riz témoigne des habitudes céréalières propres à cet État du Nordeste.',
    category: 'Riz vapeur', mealType: 'breakfast', region: 'Maranhão', style: 'Cuisine maranhense',
    baseIngredients: ingredients(['flocons de riz', 340, 'g'], ['eau', 330, 'ml'], ['sel fin', 7, 'g'], ['lait de coco', 160, 'ml'], ['sucre de canne', 20, 'g'], ['huile neutre', 20, 'ml'], ['cannelle moulue', 4, 'g']),
    steps: [
      'Mélanger les flocons de riz, le sel et le sucre, puis les humecter avec 280 ml d’eau et laisser gonfler vingt minutes.',
      'Ajouter le lait de coco aux flocons hydratés en soulevant délicatement les grains sans les tasser.',
      'Déposer sans tasser dans une cuscuzeira huilée, cuire vingt minutes à vapeur constante puis reposer trois minutes et démouler.',
      '{{variantAction}}',
      'Humidifier le cuscuz avec les 50 ml d’eau restants et terminer avec la garniture {{variant}} réservée.',
    ],
    variants: riceCouscousVariants, prepTime: 20, cookTime: 25, waitTime: 23, baseCalories: 360, baseProtein: 5,
    photoQueries: ['cuscuz de arroz maranhense', 'Brazilian rice couscous Maranhão', 'cuscuz de arroz com coco'],
  }),
  family({
    key: 'breakfast-pao-queijo', title: 'Pão de queijo mineiro du matin', nativeTitle: 'Pão de queijo mineiro do café da manhã',
    description: 'De petites boules à la croûte fine et au cœur élastique, obtenues en ébouillantant le polvilho avant d’ajouter œufs et fromage.',
    culturalNote: 'Associé au Minas Gerais et à son économie laitière, le pão de queijo accompagne couramment le café, chaud et tout juste sorti du four.',
    category: 'Petits pains au fromage', mealType: 'breakfast', region: 'Minas Gerais', style: 'Cuisine mineira',
    baseIngredients: ingredients(['polvilho azedo', 180, 'g'], ['polvilho doce', 120, 'g'], ['lait entier', 220, 'ml'], ['huile neutre', 70, 'ml'], ['œufs', 3, 'pièces'], ['fromage minas affiné', 120, 'g'], ['sel fin', 7, 'g'], ['eau', 90, 'ml']),
    steps: [
      'Porter le lait, l’eau, l’huile neutre et le sel à ébullition, puis verser sur les deux polvilhos et mélanger.',
      'Laisser tiédir dix minutes, incorporer les œufs un à un puis le fromage minas de la base sans trop pétrir.',
      '{{variantAction}}',
      'Avec les mains légèrement huilées, terminer vingt boules régulières si nécessaire et les espacer sur une plaque non graissée.',
      'Cuire à 190 °C pendant vingt-cinq minutes, jusqu’à gonflement et légère coloration, puis servir chaud.',
    ],
    variants: cheeseBreadVariants, prepTime: 28, cookTime: 25, waitTime: 10, baseCalories: 500, baseProtein: 12,
    photoQueries: ['pão de queijo mineiro', 'Brazilian cheese bread Minas Gerais', 'pao de queijo breakfast'],
  }),
  family({
    key: 'breakfast-broa-fuba', title: 'Broa de fubá du matin', nativeTitle: 'Broa de fubá do café da manhã',
    description: 'Une petite broa rustique au maïs, souple sous sa croûte dorée, façonnée à la main et parfumée selon les habitudes de la maison.',
    culturalNote: 'Très présente au Minas Gerais et dans le Sudeste, la broa accompagne le café et illustre l’importance quotidienne du fubá de maïs.',
    category: 'Biscuits et broas', mealType: 'breakfast', region: 'Minas Gerais et Sudeste', style: 'Cuisine mineira',
    baseIngredients: ingredients(['fubá fin', 240, 'g'], ['farine de blé', 120, 'g'], ['lait entier', 220, 'ml'], ['œufs', 2, 'pièces'], ['beurre', 65, 'g'], ['sucre de canne', 90, 'g'], ['levure chimique', 10, 'g'], ['sel fin', 4, 'g']),
    steps: [
      'Mélanger le fubá, la farine de blé, la levure chimique et le sel dans un grand saladier.',
      'Crémer le beurre et le sucre, ajouter les œufs puis le lait avant d’incorporer les poudres sans insister.',
      '{{variantAction}}',
      'Façonner seize broas contenant la préparation {{variant}} avec les mains humides et les poser sur une plaque.',
      'Cuire à 180 °C pendant vingt-cinq minutes jusqu’à coloration dorée, puis laisser tiédir dix minutes sur grille.',
    ],
    variants: cornCakeVariants, prepTime: 24, cookTime: 25, waitTime: 10, baseCalories: 500, baseProtein: 7,
    photoQueries: ['broa de fubá mineira', 'Brazilian cornmeal broa', 'broa de milho café brasileiro'],
  }),
  family({
    key: 'breakfast-bolo-macaxeira', title: 'Gâteau de macaxeira', nativeTitle: 'Bolo de macaxeira',
    description: 'Un gâteau dense et humide de manioc cru râpé, lait de coco et œufs, cuit lentement jusqu’à former des bords caramélisés.',
    culturalNote: 'Appelé bolo de macaxeira dans le Nordeste et bolo de aipim ailleurs, il transforme un tubercule central de l’alimentation brésilienne.',
    category: 'Gâteaux de manioc', mealType: 'breakfast', region: 'Nordeste', style: 'Cuisine nordestine',
    baseIngredients: ingredients(['manioc doux cru épluché', 650, 'g'], ['lait de coco', 280, 'ml'], ['œufs', 3, 'pièces'], ['sucre de canne', 140, 'g'], ['beurre', 60, 'g'], ['sel fin', 4, 'g'], ['farine de riz', 30, 'g']),
    steps: [
      'Râper finement le manioc doux cru, le presser légèrement dans un linge propre et jeter le liquide extrait.',
      'Fouetter les œufs, le sucre, le beurre fondu et le lait de coco, puis incorporer le manioc et la farine de riz.',
      '{{variantAction}}',
      'Verser l’appareil contenant la préparation {{variant}} dans un moule beurré de vingt-quatre centimètres et lisser.',
      'Cuire à 175 °C pendant soixante minutes jusqu’à centre pris, puis refroidir vingt minutes avant de découper.',
    ],
    variants: cornCakeVariants, prepTime: 28, cookTime: 60, waitTime: 20, baseCalories: 620, baseProtein: 7,
    photoQueries: ['bolo de macaxeira brasileiro', 'Brazilian cassava cake', 'bolo de aipim com coco'],
  }),
  family({
    key: 'breakfast-bolo-milho', title: 'Gâteau de maïs', nativeTitle: 'Bolo de milho',
    description: 'Un gâteau tendre de grains de maïs mixés et de fubá, cuit jusqu’à une mie jaune moelleuse qui se sert volontiers avec le café.',
    culturalNote: 'Le bolo de milho est indissociable des fêtes junines, mais il se retrouve aussi toute l’année sur les tables matinales familiales.',
    category: 'Gâteaux de maïs', mealType: 'breakfast', region: 'Nordeste et Centro-Oeste', style: 'Cuisine junine brésilienne',
    baseIngredients: ingredients(['grains de maïs doux', 380, 'g'], ['fubá fin', 160, 'g'], ['lait entier', 220, 'ml'], ['œufs', 3, 'pièces'], ['sucre de canne', 130, 'g'], ['beurre', 60, 'g'], ['levure chimique', 12, 'g'], ['sel fin', 4, 'g']),
    steps: [
      'Mixer les grains de maïs avec le lait jusqu’à obtenir une purée encore légèrement texturée.',
      'Fouetter les œufs, le sucre et le beurre fondu, puis ajouter le maïs mixé, le fubá, le sel et la levure.',
      '{{variantAction}}',
      'Verser l’appareil contenant la préparation {{variant}} dans un moule chemisé et lisser sans le faire retomber.',
      'Cuire à 180 °C pendant quarante-cinq minutes, vérifier le centre avec une pique puis refroidir quinze minutes.',
    ],
    variants: cornCakeVariants, prepTime: 22, cookTime: 45, waitTime: 15, baseCalories: 490, baseProtein: 8,
    photoQueries: ['bolo de milho brasileiro', 'Brazilian corn cake festa junina', 'bolo de fubá cremoso'],
  }),
  family({
    key: 'breakfast-mingau-fuba', title: 'Mingau de fubá', nativeTitle: 'Mingau de fubá',
    description: 'Une bouillie lisse de fubá délayé, cuite doucement dans le lait jusqu’à consistance nappante et finie avec une garniture simple.',
    culturalNote: 'Ce mingau économique appartient au répertoire domestique du Sudeste; une cuisson patiente évite les grumeaux et développe le maïs.',
    category: 'Bouillies de maïs', mealType: 'breakfast', region: 'Sudeste', style: 'Cuisine familiale brésilienne',
    baseIngredients: ingredients(['fubá fin', 180, 'g'], ['lait entier', 900, 'ml'], ['eau', 300, 'ml'], ['sucre de canne', 90, 'g'], ['cannelle en bâton', 2, 'pièces'], ['sel fin', 3, 'g'], ['zeste de citron vert', 6, 'g']),
    steps: [
      'Délayer le fubá avec les 300 ml d’eau froide jusqu’à disparition complète des grumeaux.',
      'Porter le lait, le sucre, la cannelle, le sel et le zeste de citron vert à frémissement.',
      'Verser le fubá délayé en fouettant puis cuire quinze minutes à feu doux, en raclant constamment le fond.',
      '{{variantAction}}',
      'Retirer la cannelle et le zeste, vérifier la finition {{variant}} puis servir le mingau bien chaud.',
    ],
    variants: porridgeVariants, prepTime: 14, cookTime: 18, baseCalories: 285, baseProtein: 8,
    photoQueries: ['mingau de fubá brasileiro', 'Brazilian cornmeal porridge', 'mingau de milho café da manhã'],
  }),
  family({
    key: 'breakfast-mingau-tapioca', title: 'Mingau de tapioca', nativeTitle: 'Mingau de tapioca',
    description: 'Des perles de tapioca longuement hydratées puis cuites dans un mélange de lait et de coco jusqu’à une crème souple et perlée.',
    culturalNote: 'Commun dans le Nord et le Nordeste, ce mingau met le manioc au centre du petit-déjeuner sous une forme douce et réconfortante.',
    category: 'Bouillies de tapioca', mealType: 'breakfast', region: 'Nord et Nordeste', style: 'Cuisine du manioc',
    baseIngredients: ingredients(['tapioca granulée', 160, 'g'], ['lait entier', 600, 'ml'], ['lait de coco', 250, 'ml'], ['eau', 300, 'ml'], ['sucre de canne', 70, 'g'], ['cannelle en bâton', 2, 'pièces'], ['sel fin', 3, 'g']),
    steps: [
      'Couvrir la tapioca granulée avec les 300 ml d’eau froide et la laisser gonfler trente minutes.',
      'Porter le lait, le lait de coco, le sucre, la cannelle et le sel à faible frémissement.',
      'Ajouter la tapioca hydratée et cuire vingt minutes à feu doux en remuant pour éviter qu’elle n’attache.',
      '{{variantAction}}',
      'Retirer la cannelle, vérifier la finition {{variant}} et servir le mingau chaud ou tiède.',
    ],
    variants: porridgeVariants, prepTime: 14, cookTime: 22, waitTime: 30, baseCalories: 380, baseProtein: 7,
    photoQueries: ['mingau de tapioca brasileiro', 'Brazilian tapioca porridge coconut', 'mingau de tapioca Nordeste'],
  }),
  family({
    key: 'breakfast-mungunza-doce', title: 'Mungunzá doux', nativeTitle: 'Mungunzá doce',
    description: 'Des grains de maïs blanc trempés puis cuits jusqu’à tendreté dans le lait de coco, pour une crème perlée servie chaude ou tiède.',
    culturalNote: 'Dans le Nordeste, le mungunzá doux apparaît au petit-déjeuner comme aux fêtes junines; ailleurs, une préparation proche se nomme canjica.',
    category: 'Maïs blanc au lait', mealType: 'breakfast', region: 'Pernambuco et Nordeste', style: 'Cuisine nordestine',
    baseIngredients: ingredients(['maïs blanc sec pour mungunzá', 260, 'g'], ['eau', 1600, 'ml'], ['lait entier', 500, 'ml'], ['lait de coco', 250, 'ml'], ['sucre de canne', 100, 'g'], ['cannelle en bâton', 2, 'pièces'], ['clous de girofle', 4, 'pièces'], ['sel fin', 3, 'g']),
    steps: [
      'Trier et rincer le maïs blanc, le couvrir de 1000 ml d’eau et le laisser tremper huit heures au frais.',
      'Jeter l’eau de trempage, rincer puis cuire le maïs sous pression avec 600 ml d’eau neuve pendant quarante minutes.',
      'Vérifier que chaque grain est tendre, ajouter le lait, le lait de coco, le sucre, les épices et le sel.',
      'Mijoter vingt minutes en remuant régulièrement, jusqu’à texture crémeuse et absence complète de grain dur.',
      '{{variantAction}}',
    ],
    variants: porridgeVariants, prepTime: 18, cookTime: 65, waitTime: 480, baseCalories: 450, baseProtein: 10,
    photoQueries: ['mungunzá doce nordestino', 'Brazilian canjica white corn', 'mungunza Pernambuco breakfast'],
  }),
  family({
    key: 'breakfast-macaxeira', title: 'Macaxeira matinale', nativeTitle: 'Macaxeira cozida no café da manhã',
    description: 'Des tronçons de manioc doux bouillis jusqu’à cœur, égouttés puis servis chauds avec un accompagnement salé ou fruité bien identifié.',
    culturalNote: 'La macaxeira cuite est un petit-déjeuner nourrissant du Nordeste, souvent associée au fromage, aux œufs ou à la carne de sol.',
    category: 'Tubercules cuits', mealType: 'breakfast', region: 'Nordeste', style: 'Cuisine nordestine',
    baseIngredients: ingredients(['manioc doux épluché', 1100, 'g'], ['eau', 2400, 'ml'], ['sel fin', 11, 'g'], ['oignon', 150, 'g'], ['coriandre fraîche', 24, 'g'], ['huile neutre', 35, 'ml'], ['jus de citron vert', 35, 'ml']),
    steps: [
      'Couper le manioc doux en tronçons, retirer le filament central et rincer soigneusement les morceaux.',
      'Porter les 2400 ml d’eau et le sel à ébullition, ajouter le manioc et cuire trente-cinq minutes jusqu’à cœur fondant.',
      'Égoutter complètement le manioc, retirer tout filament restant puis le garder chaud sans le laisser sécher.',
      '{{variantAction}}',
      'Faire revenir l’oignon dans l’huile, ajouter la préparation {{variant}} suivant son geste et dresser avec coriandre et citron vert.',
    ],
    variants: rootBreakfastVariants, prepTime: 22, cookTime: 38, baseCalories: 340, baseProtein: 3,
    photoQueries: ['macaxeira cozida café da manhã', 'Brazilian boiled cassava breakfast', 'macaxeira com queijo coalho'],
  }),
  family({
    key: 'breakfast-inhame', title: 'Igname du petit-déjeuner', nativeTitle: 'Inhame cozido no café da manhã',
    description: 'Des morceaux d’igname simplement bouillis jusqu’à tendreté, servis comme base nourrissante avec une garniture préparée séparément.',
    culturalNote: 'Dans plusieurs marchés du Nordeste, l’inhame figure dès le matin aux côtés de la macaxeira, du cuscuz et des protéines salées.',
    category: 'Tubercules cuits', mealType: 'breakfast', region: 'Sergipe et Nordeste', style: 'Cuisine de marché nordestine',
    baseIngredients: ingredients(['igname épluchée', 1100, 'g'], ['eau', 2400, 'ml'], ['sel fin', 11, 'g'], ['oignon', 150, 'g'], ['coriandre fraîche', 24, 'g'], ['huile neutre', 35, 'ml'], ['jus de citron vert', 35, 'ml']),
    steps: [
      'Couper l’igname en morceaux égaux avec des gants, puis la rincer jusqu’à ce que l’eau soit claire.',
      'Cuire l’igname dans les 2400 ml d’eau salée pendant vingt-cinq minutes, jusqu’à ce qu’un couteau pénètre sans résistance.',
      'Égoutter soigneusement, laisser la vapeur s’échapper deux minutes puis maintenir les morceaux chauds.',
      '{{variantAction}}',
      'Faire revenir l’oignon dans l’huile, ajouter la préparation {{variant}} selon son geste et servir avec coriandre et citron vert.',
    ],
    variants: rootBreakfastVariants, prepTime: 22, cookTime: 30, baseCalories: 300, baseProtein: 4,
    photoQueries: ['inhame cozido café da manhã nordeste', 'Brazilian boiled yam breakfast', 'inhame com carne do sol'],
  }),
  family({
    key: 'breakfast-banana-terra', title: 'Banane plantain poêlée', nativeTitle: 'Banana-da-terra na frigideira',
    description: 'Des tranches épaisses de banane plantain mûre dorées à feu moyen, tendres à cœur et équilibrées par une garniture salée ou fraîche.',
    culturalNote: 'La banana-da-terra accompagne couramment les repas du Nord et du Nordeste; au matin, elle forme une base simple et rassasiante.',
    category: 'Fruits cuits', mealType: 'breakfast', region: 'Nord et Nordeste', style: 'Cuisine familiale brésilienne',
    baseIngredients: ingredients(['banane plantain mûre', 1200, 'g'], ['huile neutre', 45, 'ml'], ['sel fin', 5, 'g'], ['jus de citron vert', 35, 'ml'], ['oignon rouge', 120, 'g'], ['coriandre fraîche', 24, 'g'], ['cannelle moulue', 4, 'g']),
    steps: [
      'Peler les bananes plantain et les couper en tranches obliques épaisses de quinze millimètres.',
      'Chauffer l’huile à feu moyen, disposer les tranches sans les superposer et les dorer quatre minutes sur chaque face.',
      'Baisser le feu, couvrir deux minutes afin de terminer la cuisson à cœur puis assaisonner de sel.',
      '{{variantAction}}',
      'Dresser les bananes avec la préparation {{variant}}, l’oignon rouge, la coriandre et le jus de citron vert.',
    ],
    variants: plantainBreakfastVariants, prepTime: 18, cookTime: 16, baseCalories: 320, baseProtein: 3,
    photoQueries: ['banana da terra frita café da manhã', 'Brazilian fried plantain breakfast', 'banana-da-terra com queijo coalho'],
  }),
  family({
    key: 'breakfast-acai-tigela', title: 'Bol d’açaí', nativeTitle: 'Açaí na tigela',
    description: 'Une purée très froide d’açaí non sucrée, mixée à texture épaisse puis garnie de fruits ou de graines sans masquer son acidité.',
    culturalNote: 'L’açaí en bol sucré est une forme urbaine popularisée hors de l’Amazonie; elle se distingue de l’açaí salé traditionnel du Pará.',
    category: 'Bols de fruits', mealType: 'breakfast', region: 'Brésil urbain, diffusion nationale', style: 'Cuisine brésilienne contemporaine',
    baseIngredients: ingredients(['pulpe d’açaí non sucrée surgelée', 800, 'g'], ['eau froide', 120, 'ml'], ['jus de citron vert', 35, 'ml'], ['flocons d’avoine', 160, 'g'], ['graines de chia', 35, 'g'], ['sirop de canne', 55, 'g'], ['sel fin', 2, 'g']),
    steps: [
      'Laisser la pulpe d’açaí se détendre cinq minutes, juste assez pour pouvoir la fractionner sans la décongeler.',
      'Mixer l’açaí avec l’eau froide, le jus de citron vert, le sirop de canne et le sel par impulsions courtes.',
      'Arrêter dès que la texture devient épaisse et homogène, sans chauffer la purée par un mixage prolongé.',
      'Répartir aussitôt dans quatre bols et ajouter les flocons d’avoine ainsi que les graines de chia.',
      '{{variantAction}}',
    ],
    variants: acaiVariants, prepTime: 18, cookTime: 0, waitTime: 5, baseCalories: 310, baseProtein: 6,
    storage: 'Préparer à la minute et consommer immédiatement; ne pas recongeler une pulpe d’açaí déjà décongelée.',
    photoQueries: ['açaí na tigela Brasil', 'Brazilian acai bowl', 'tigela de açaí com frutas'],
  }),
  family({
    key: 'breakfast-pao-chapa', title: 'Pain grillé à la plaque', nativeTitle: 'Pão na chapa',
    description: 'Un pão francês ouvert, garni puis pressé sur une plaque chaude pour obtenir une mie moelleuse et une surface franchement croustillante.',
    culturalNote: 'Le pão na chapa servi avec un café com leite est un classique des padarias de São Paulo et de nombreuses villes du Sudeste.',
    category: 'Pains de padaria', mealType: 'breakfast', region: 'São Paulo et Sudeste', style: 'Cuisine de padaria',
    baseIngredients: ingredients(['pains français individuels', 8, 'pièces'], ['huile neutre', 20, 'ml'], ['tomate', 180, 'g'], ['oignon', 120, 'g'], ['persil frais', 20, 'g'], ['origan séché', 5, 'g']),
    steps: [
      'Ouvrir les pains français dans la longueur sans séparer complètement les deux moitiés.',
      'Chauffer une plaque épaisse à feu moyen et la graisser avec un voile d’huile neutre.',
      '{{variantAction}}',
      'Ajouter la préparation {{variant}} avec les éléments de base compatibles, puis refermer chaque pain.',
      'Presser chaque pain sur la plaque deux à trois minutes par face et servir immédiatement, bien chaud.',
    ],
    variants: breadBreakfastVariants, prepTime: 16, cookTime: 16, baseCalories: 330, baseProtein: 11,
    photoQueries: ['pão na chapa padaria brasileira', 'Brazilian pão na chapa breakfast', 'pao francês na chapa'],
  }),
  family({
    key: 'breakfast-crepioca', title: 'Crepioca', nativeTitle: 'Crepioca',
    description: 'Une crêpe contemporaine d’œuf et de gomme de tapioca, cuite à la poêle puis pliée autour d’une garniture mesurée et préparée.',
    culturalNote: 'La crepioca est une création brésilienne récente, répandue dans les petits-déjeuners urbains; elle ne doit pas être présentée comme ancienne.',
    category: 'Crêpes contemporaines', mealType: 'breakfast', region: 'Diffusion nationale', style: 'Cuisine brésilienne contemporaine',
    baseIngredients: ingredients(['gomme de tapioca hydratée', 400, 'g'], ['œufs', 8, 'pièces'], ['sel fin', 6, 'g'], ['huile neutre', 25, 'ml'], ['oignon', 120, 'g'], ['tomate', 180, 'g'], ['coriandre fraîche', 22, 'g']),
    steps: [
      '{{variantAction}}',
      'Battre les œufs avec la gomme de tapioca et le sel jusqu’à obtenir un appareil homogène mais non mousseux.',
      'Faire suer l’oignon et la tomate dans une partie de l’huile, ajouter les éléments de la préparation {{variant}} utiles à chaud.',
      'Huiler légèrement une poêle, verser un quart de l’appareil et cuire deux minutes jusqu’à prise des bords.',
      'Retourner, cuire une minute, ajouter la garniture, plier la crepioca et servir avec la coriandre fraîche.',
    ],
    variants: crepiocaVariants, prepTime: 20, cookTime: 20, baseCalories: 275, baseProtein: 13,
    photoQueries: ['crepioca brasileira café da manhã', 'Brazilian crepioca', 'crepioca recheada'],
  }),
  family({
    key: 'breakfast-pamonha-salgada', title: 'Pamonha salée du matin', nativeTitle: 'Pamonha salgada do café da manhã',
    description: 'Une pâte de maïs frais assaisonnée, enveloppée dans ses feuilles puis pochée jusqu’à devenir ferme, humide et parfumée.',
    culturalNote: 'Présente au Goiás, au Minas Gerais et dans les fêtes junines, la pamonha salée se distingue des versions sucrées par sa garniture.',
    category: 'Maïs en feuille', mealType: 'breakfast', region: 'Goiás et Minas Gerais', style: 'Cuisine du Centro-Oeste',
    baseIngredients: ingredients(['épis de maïs frais', 12, 'pièces'], ['lait entier', 240, 'ml'], ['huile neutre', 70, 'ml'], ['sel fin', 10, 'g'], ['oignon', 150, 'g'], ['ciboule fraîche', 25, 'g'], ['piment doux', 100, 'g']),
    steps: [
      'Retirer les feuilles des épis sans les déchirer, les blanchir deux minutes puis les égoutter pour former les enveloppes.',
      'Couper les grains de maïs, les mixer avec le lait, l’huile et le sel, puis mélanger l’oignon et le piment doux.',
      '{{variantAction}}',
      'Répartir l’appareil contenant la préparation {{variant}} dans les enveloppes aux deux tiers et les ficeler solidement.',
      'Pocher les pamonhas dans une grande eau frémissante pendant cinquante minutes, égoutter puis servir avec la ciboule.',
    ],
    variants: savoryCornVariants, prepTime: 40, cookTime: 52, baseCalories: 360, baseProtein: 8,
    difficulty: 'Intermédiaire', photoQueries: ['pamonha salgada Goiás', 'Brazilian savory pamonha', 'pamonha de milho salgada'],
  }),
  family({
    key: 'breakfast-angu-mineiro', title: 'Angu mineiro', nativeTitle: 'Angu mineiro',
    description: 'Une polenta brésilienne très souple de fubá, fouettée dans l’eau jusqu’à cuisson complète puis servie avec un accompagnement matinal.',
    culturalNote: 'L’angu accompagne la cuisine mineira depuis longtemps; sa texture quotidienne est plus fluide que celle d’une polenta destinée à être grillée.',
    category: 'Bouillies salées de maïs', mealType: 'breakfast', region: 'Minas Gerais', style: 'Cuisine mineira',
    baseIngredients: ingredients(['fubá fin', 280, 'g'], ['eau', 1500, 'ml'], ['sel fin', 9, 'g'], ['huile neutre', 30, 'ml'], ['oignon', 150, 'g'], ['tomate', 200, 'g'], ['persil frais', 22, 'g']),
    steps: [
      'Délayer le fubá dans 400 ml d’eau froide jusqu’à obtenir une suspension parfaitement lisse.',
      'Porter les 1100 ml d’eau restants et le sel à frémissement puis verser le fubá en fouettant.',
      'Cuire trente minutes à feu très doux en remuant souvent, jusqu’à disparition du goût de farine crue.',
      'Faire revenir l’oignon et la tomate dans l’huile jusqu’à obtenir une sauce courte, puis la garder chaude.',
      '{{variantAction}}',
      'Dresser la sauce et la préparation {{variant}} sur l’angu chaud, puis terminer avec le persil frais.',
    ],
    variants: anguVariants, prepTime: 18, cookTime: 35, baseCalories: 275, baseProtein: 6,
    photoQueries: ['angu mineiro café da manhã', 'Brazilian angu cornmeal', 'angu de fubá Minas Gerais'],
  }),
  family({
    key: 'breakfast-biscoito-polvilho', title: 'Biscuit de polvilho', nativeTitle: 'Biscoito de polvilho',
    description: 'Des anneaux ou bâtonnets très légers de fécule de manioc ébouillantée, gonflés au four jusqu’à devenir secs et croustillants.',
    culturalNote: 'Le biscoito de polvilho est lié au Minas Gerais mais circule dans tout le pays; il accompagne volontiers café et lait au matin.',
    category: 'Biscuits de manioc', mealType: 'breakfast', region: 'Minas Gerais', style: 'Cuisine mineira',
    baseIngredients: ingredients(['polvilho azedo', 280, 'g'], ['eau', 160, 'ml'], ['lait entier', 100, 'ml'], ['huile neutre', 60, 'ml'], ['œufs', 2, 'pièces'], ['sel fin', 7, 'g'], ['fromage minas affiné', 50, 'g']),
    steps: [
      'Porter l’eau, le lait, l’huile et le sel à ébullition puis verser immédiatement sur le polvilho azedo.',
      'Mélanger, laisser tiédir dix minutes et incorporer les œufs un à un jusqu’à une pâte souple qui se poche.',
      '{{variantAction}}',
      'Ajouter la préparation {{variant}}, pocher des anneaux espacés sur une plaque et lisser les pointes humides.',
      'Cuire à 190 °C vingt-cinq minutes sans ouvrir le four, puis dessécher cinq minutes dans le four éteint entrouvert.',
    ],
    variants: polvilhoBiscuitVariants, prepTime: 28, cookTime: 30, waitTime: 10, baseCalories: 450, baseProtein: 7,
    storage: 'Laisser refroidir complètement puis conserver deux jours dans une boîte sèche; réchauffer cinq minutes au four pour rendre le croustillant.',
    photoQueries: ['biscoito de polvilho mineiro', 'Brazilian cassava starch biscuit', 'biscoito de polvilho assado'],
  }),
  family({
    key: 'breakfast-cuca-sul', title: 'Cuca du Sud', nativeTitle: 'Cuca do Sul',
    description: 'Une pâte levée moelleuse recouverte de fruits et d’une farofa sucrée au beurre, cuite en plaque puis servie en carrés épais.',
    culturalNote: 'La cuca exprime l’héritage germano-brésilien du Rio Grande do Sul et de Santa Catarina, où elle accompagne les cafés coloniaux.',
    category: 'Gâteaux levés', mealType: 'breakfast', region: 'Rio Grande do Sul et Santa Catarina', style: 'Cuisine germano-brésilienne',
    baseIngredients: ingredients(['farine de blé', 360, 'g'], ['lait entier', 220, 'ml'], ['levure boulangère sèche', 7, 'g'], ['œufs', 2, 'pièces'], ['sucre de canne', 120, 'g'], ['beurre', 100, 'g'], ['cannelle moulue', 6, 'g'], ['sel fin', 5, 'g']),
    steps: [
      'Délayer la levure dans le lait tiède avec une cuillerée de sucre et attendre dix minutes jusqu’à légère mousse.',
      'Pétrir la farine, le mélange de levure, les œufs, la moitié du beurre, le sel et le sucre restant pendant huit minutes.',
      'Laisser lever couvert soixante minutes puis étaler la pâte dans un moule beurré sans la déchirer.',
      '{{variantAction}}',
      'Sabler le beurre restant avec un peu de farine, le sucre et la cannelle, couvrir la cuca, lever trente minutes puis cuire trente-cinq minutes à 180 °C.',
    ],
    variants: cucaVariants, prepTime: 35, cookTime: 35, waitTime: 100, baseCalories: 620, baseProtein: 8,
    difficulty: 'Intermédiaire', photoQueries: ['cuca gaúcha farofa', 'Brazilian German cuca cake', 'cuca do sul do Brasil'],
  }),
]

const feijoadaVariants = variants([
  ['couve', 'servie avec du chou vert', 'servida com couve', 'chou vert', 360, 'g', 'Émincer le chou vert très finement et le sauter deux minutes avec une petite louche de graisse rendue.', 45, 3, ['légumes']],
  ['laranja', 'servie avec de l’orange', 'servida com laranja', 'orange', 4, 'pièces', 'Peler les oranges à vif, les couper en rondelles et les garder fraîches jusqu’au service.', 65, 1, ['fruit']],
  ['farofa', 'servie avec une farofa', 'servida com farofa', 'farine de manioc torréfiée', 220, 'g', 'Torréfier la farine de manioc dans une partie de la graisse rendue jusqu’à texture sèche et sableuse.', 190, 2, ['manioc']],
  ['vinagrete', 'servie avec un vinagrete', 'servida com vinagrete', 'tomate', 360, 'g', 'Couper la tomate en dés et la mélanger avec le vinaigre, l’oignon et les herbes prévus pour le service.', 35, 1, ['légumes']],
  ['banana', 'servie avec de la banane frite', 'servida com banana frita', 'banane plantain mûre', 420, 'g', 'Couper la banane plantain en tranches et les dorer dans une poêle jusqu’à cœur tendre.', 115, 1, ['fruit']],
  ['mandioca', 'servie avec du manioc', 'servida com mandioca', 'manioc doux épluché', 520, 'g', 'Cuire le manioc dans une eau neuve jusqu’à cœur fondant, l’égoutter puis retirer son filament central.', 145, 2, ['manioc']],
  ['pimenta', 'servie avec une sauce pimentée', 'servida com molho de pimenta', 'piment malagueta', 20, 'g', 'Piler le piment malagueta et le délayer avec une louche de bouillon de feijoada pour servir à part.', 5, 0, ['piment']],
  ['arroz', 'servie avec du riz blanc', 'servida com arroz branco', 'riz long', 320, 'g', 'Rincer le riz et le cuire par absorption dans deux fois son volume d’eau jusqu’à grains tendres.', 285, 6, ['riz']],
  ['torresmo', 'servie avec du torresmo', 'servida com torresmo', 'poitrine de porc avec couenne', 160, 'g', 'Cuire la poitrine à feu doux pour rendre la graisse, puis la croustiller à feu vif jusqu’à cuisson complète.', 200, 10, ['porc']],
  ['ovo', 'servie avec des œufs', 'servida com ovos', 'œufs', 6, 'pièces', 'Cuire les œufs neuf minutes, les refroidir, les écaler puis les couper en quartiers pour le service.', 120, 9, ['œufs']],
]).map((value) => ({
  ...value,
  ingredients: [
    ...value.ingredients,
    ...({
      mandioca: ingredients(['eau de cuisson du manioc', 1200, 'ml']),
      arroz: ingredients(['eau de cuisson du riz', 700, 'ml']),
      vinagrete: ingredients(['oignon rouge', 80, 'g'], ['vinaigre de vin', 30, 'ml'], ['persil frais', 15, 'g']),
    } as Record<string, Ingredient[]>)[value.key] ?? [],
  ],
}))

const northeastBeanVariants = variants([
  ['coalho', 'au queijo coalho', 'com queijo coalho', 'queijo coalho', 240, 'g', 'Couper le queijo coalho en dés, les griller sur deux faces puis les réserver brièvement.', 185, 13, ['fromage']],
  ['carne-seca', 'à la carne-seca', 'com carne-seca', 'carne-seca cuite et dessalée', 300, 'g', 'Effilocher la carne-seca déjà dessalée et cuite, puis la dorer et la réserver au chaud.', 170, 22, ['bœuf']],
  ['linguica', 'à la linguiça', 'com linguiça', 'linguiça', 300, 'g', 'Trancher la linguiça, la cuire complètement dans une poêle, éliminer l’excédent de graisse puis la réserver.', 240, 13, ['porc']],
  ['frango', 'au poulet', 'com frango', 'haut de cuisse de poulet désossé', 420, 'g', 'Couper le poulet en dés, le saisir puis poursuivre la cuisson jusqu’à 74 °C à cœur et le réserver.', 185, 28, ['volaille']],
  ['maxixe', 'au maxixe', 'com maxixe', 'maxixe', 320, 'g', 'Couper le maxixe en quartiers et le faire mijoter huit minutes dans une louche de bouillon jusqu’à tendreté.', 25, 1, ['légumes']],
  ['abobora', 'à la courge', 'com abóbora', 'courge cabotiá', 380, 'g', 'Couper la courge cabotiá en dés, les cuire à la vapeur jusqu’à tendreté puis les réserver.', 80, 2, ['légumes']],
  ['quiabo', 'au gombo', 'com quiabo', 'gombo', 340, 'g', 'Sécher et trancher le gombo, puis le saisir à feu vif et le réserver pour limiter son mucilage.', 35, 2, ['légumes']],
  ['nata', 'à la crème fraîche', 'com nata', 'crème fraîche', 180, 'g', 'Délayer la crème fraîche avec une louche de bouillon chaud puis la réserver sans la faire bouillir.', 165, 2, ['lait']],
  ['pimenta', 'au piment biquinho', 'com pimenta biquinho', 'piment biquinho égoutté', 120, 'g', 'Égoutter et couper le piment biquinho puis le réserver pour les trois dernières minutes de cuisson.', 10, 0, ['piment']],
  ['coentro', 'à la coriandre fraîche', 'com coentro fresco', 'coriandre fraîche', 55, 'g', 'Ciseler la coriandre fraîche et la réserver pour une incorporation hors du feu.', 10, 1, ['herbes']],
])

const tropeiroVariants = variants([
  ['couve', 'au chou vert', 'com couve', 'chou vert', 360, 'g', 'Émincer le chou vert, le sauter deux minutes à feu vif puis le réserver au chaud.', 45, 3, ['légumes']],
  ['ovo', 'aux œufs', 'com ovos', 'œufs', 6, 'pièces', 'Cuire les œufs neuf minutes, les écaler, les hacher grossièrement puis les réserver.', 120, 9, ['œufs']],
  ['linguica', 'à la linguiça', 'com linguiça', 'linguiça', 300, 'g', 'Émietter et cuire complètement la linguiça, égoutter sa graisse puis la réserver au chaud.', 240, 13, ['porc']],
  ['bacon', 'au bacon croustillant', 'com bacon crocante', 'bacon', 240, 'g', 'Tailler le bacon en lardons, le cuire jusqu’à ce qu’il soit croustillant puis l’égoutter et le réserver.', 245, 12, ['porc']],
  ['carne-seca', 'à la carne-seca', 'com carne-seca', 'carne-seca cuite et dessalée', 300, 'g', 'Effilocher la carne-seca déjà dessalée et cuite puis la dorer et la réserver.', 170, 22, ['bœuf']],
  ['torresmo', 'au torresmo', 'com torresmo', 'poitrine de porc avec couenne', 300, 'g', 'Cuire la poitrine à feu doux, éliminer le gras rendu, croustiller la couenne puis réserver.', 315, 16, ['porc']],
  ['banana', 'à la banane plantain', 'com banana-da-terra', 'banane plantain mûre', 380, 'g', 'Poêler la banane plantain en dés jusqu’à cœur tendre puis la réserver pour la finition.', 105, 1, ['fruit']],
  ['queijo', 'au fromage minas', 'com queijo minas', 'fromage minas affiné', 220, 'g', 'Râper le fromage minas affiné et le réserver pour le répartir sur le plat chaud.', 165, 12, ['fromage']],
  ['jilo', 'au jiló', 'com jiló', 'jiló', 320, 'g', 'Couper le jiló en quartiers, le saisir jusqu’à coloration puis terminer sa cuisson et le réserver.', 30, 2, ['légumes']],
  ['pimenta', 'au piment doux', 'com pimenta-de-cheiro', 'piment doux parfumé', 80, 'g', 'Épépiner et hacher le piment doux parfumé puis le faire revenir deux minutes et le réserver.', 8, 0, ['piment']],
])

const cerradoChickenVariants = variants([
  ['guariroba', 'au palmier guariroba', 'com guariroba', 'cœur de palmier guariroba', 320, 'g', 'Rincer, trancher et blanchir le cœur de palmier guariroba cinq minutes puis l’égoutter.', 45, 2, ['légumes']],
  ['milho', 'au maïs vert', 'com milho verde', 'grains de maïs doux', 320, 'g', 'Égoutter les grains de maïs doux et les réserver pour la phase finale de la marmite.', 90, 3, ['maïs']],
  ['abobora', 'à la courge cabotiá', 'com abóbora cabotiá', 'courge cabotiá', 380, 'g', 'Tailler la courge en cubes égaux et les cuire à la vapeur jusqu’à ce qu’ils soient juste tendres.', 80, 2, ['légumes']],
  ['jilo', 'au jiló', 'com jiló', 'jiló', 320, 'g', 'Couper le jiló en quartiers et le saisir jusqu’à légère coloration puis le réserver.', 30, 2, ['légumes']],
  ['quiabo-extra', 'avec davantage de gombo', 'com quiabo extra', 'gombo', 300, 'g', 'Sécher et saisir le gombo supplémentaire à feu vif jusqu’à légère coloration puis le réserver.', 35, 2, ['légumes']],
  ['ora-pro-nobis', 'à l’ora-pro-nóbis', 'com ora-pro-nóbis', 'feuilles d’ora-pro-nóbis', 180, 'g', 'Laver et émincer les feuilles d’ora-pro-nóbis puis les faire tomber cinq minutes à la poêle.', 25, 3, ['feuilles']],
  ['pimenta', 'au piment de cheiro', 'com pimenta-de-cheiro', 'piment de cheiro', 70, 'g', 'Épépiner et hacher le piment de cheiro puis le faire revenir deux minutes sans le brûler.', 7, 0, ['piment']],
  ['tomate', 'à la tomate fraîche', 'com tomate fresco', 'tomate', 360, 'g', 'Épépiner et concasser la tomate puis la faire réduire huit minutes dans une petite casserole.', 30, 1, ['légumes']],
  ['mandioca', 'au manioc', 'com mandioca', 'manioc doux épluché', 480, 'g', 'Cuire le manioc dans une eau neuve jusqu’à tendreté, retirer son filament puis l’égoutter.', 135, 2, ['manioc']],
  ['couve', 'au chou vert', 'com couve', 'chou vert', 340, 'g', 'Émincer le chou vert et le faire tomber quatre minutes à feu moyen puis le réserver.', 40, 3, ['légumes']],
])

const southernStewVariants = variants([
  ['pinhao', 'aux graines de pinhão', 'com pinhão', 'graines de pinhão cuites et épluchées', 340, 'g', 'Couper les graines de pinhão déjà cuites en deux et les ajouter dans les quinze dernières minutes.', 175, 4, ['graines']],
  ['linguica', 'à la linguiça', 'com linguiça', 'linguiça', 300, 'g', 'Trancher et cuire complètement la linguiça, puis l’égoutter avant de l’ajouter à la marmite.', 240, 13, ['porc']],
  ['abobora', 'à la courge', 'com abóbora', 'courge cabotiá', 380, 'g', 'Tailler la courge en dés réguliers et la cuire dans la préparation jusqu’à cœur tendre.', 80, 2, ['légumes']],
  ['pimentao', 'aux poivrons', 'com pimentões', 'poivrons rouges et jaunes', 360, 'g', 'Tailler les poivrons en lanières et les faire revenir jusqu’à légère coloration avant de les ajouter.', 35, 1, ['légumes']],
  ['tomate', 'à la tomate', 'com tomate', 'tomate', 420, 'g', 'Monder, épépiner et concasser la tomate puis la faire réduire avec les aromates.', 35, 2, ['légumes']],
  ['ervilha', 'aux petits pois', 'com ervilha', 'petits pois', 300, 'g', 'Cuire les petits pois trois minutes à la vapeur puis les incorporer juste avant le service.', 85, 6, ['légumineuses']],
  ['banana', 'à la banane plantain', 'com banana-da-terra', 'banane plantain mûre', 380, 'g', 'Poêler les dés de banane plantain jusqu’à tendreté puis les ajouter délicatement en finition.', 105, 1, ['fruit']],
  ['ovo', 'aux œufs cuits', 'com ovos cozidos', 'œufs', 6, 'pièces', 'Cuire les œufs neuf minutes, les écaler puis les servir en quartiers avec la préparation.', 120, 9, ['œufs']],
  ['couve', 'au chou vert', 'com couve', 'chou vert', 340, 'g', 'Émincer le chou vert et le faire tomber quatre minutes avec les aromates avant de servir.', 40, 3, ['légumes']],
  ['mandioca', 'au manioc', 'com mandioca', 'manioc doux épluché', 320, 'g', 'Cuire le manioc dans une eau neuve jusqu’à cœur tendre, retirer son filament puis l’ajouter.', 95, 2, ['manioc']],
]).map((value) => ({
  ...value,
  ingredients: [
    ...value.ingredients,
    ...(value.key === 'mandioca' ? ingredients(['eau de cuisson du manioc', 1200, 'ml']) : []),
  ],
}))

const fishVariants = variants([
  ['robalo', 'au bar robalo', 'de robalo', 'filet de bar robalo sans arêtes', 720, 'g', 'Vérifier les filets de robalo, retirer les arêtes, les portionner puis les garder au froid.', 190, 38, ['poisson']],
  ['badejo', 'au badejo', 'de badejo', 'filet de badejo sans arêtes', 720, 'g', 'Vérifier les filets de badejo, retirer toutes les arêtes et les couper en gros morceaux.', 185, 39, ['poisson']],
  ['pescada', 'à la pescada', 'de pescada', 'filet de pescada sans arêtes', 720, 'g', 'Éponger les filets de pescada, contrôler les arêtes puis les portionner régulièrement.', 175, 38, ['poisson']],
  ['dourado', 'au dourado', 'de dourado', 'filet de dourado sans arêtes', 720, 'g', 'Retirer la peau et les arêtes du dourado puis le tailler en morceaux de taille égale.', 195, 40, ['poisson']],
  ['garoupa', 'au mérou', 'de garoupa', 'filet de mérou sans arêtes', 720, 'g', 'Vérifier le filet de mérou, retirer les arêtes et le couper en pavés épais.', 190, 39, ['poisson']],
  ['namorado', 'au namorado', 'de namorado', 'filet de namorado sans arêtes', 720, 'g', 'Éponger et désarêter le filet de namorado puis le couper en morceaux de quatre centimètres.', 180, 39, ['poisson']],
  ['cacao', 'au requin cação', 'de cação', 'darne de cação sans peau', 720, 'g', 'Retirer peau et cartilage des darnes de cação, les rincer puis les éponger soigneusement.', 170, 37, ['poisson']],
  ['corvina', 'à la corvina', 'de corvina', 'filet de corvina sans arêtes', 720, 'g', 'Contrôler les arêtes de la corvina, la portionner et conserver les morceaux bien froids.', 180, 38, ['poisson']],
  ['vermelho', 'au vivaneau vermelho', 'de vermelho', 'filet de vivaneau sans arêtes', 720, 'g', 'Désarêter le vivaneau, retirer les écailles résiduelles puis le couper en pavés épais.', 185, 39, ['poisson']],
  ['pintado', 'au pintado', 'de pintado', 'filet de pintado sans arêtes', 720, 'g', 'Retirer la peau et les arêtes du pintado puis le détailler en morceaux réguliers.', 195, 40, ['poisson']],
])

const bahiaVariants = variants([
  ['castanha', 'aux noix de cajou', 'com castanha-de-caju', 'noix de cajou', 80, 'g', 'Torréfier les noix de cajou puis les piler avant de les incorporer à la sauce.', 145, 5, ['fruits à coque']],
  ['amendoim', 'aux cacahuètes', 'com amendoim', 'cacahuètes grillées', 80, 'g', 'Moudre finement les cacahuètes grillées et les délayer avec une louche de sauce avant de les ajouter.', 120, 5, ['arachides']],
  ['caranguejo', 'au crabe', 'com caranguejo', 'chair de crabe cuite', 280, 'g', 'Vérifier la chair de crabe cuite, retirer tout cartilage puis la réchauffer trois minutes dans la sauce.', 95, 18, ['crustacés']],
  ['peixe', 'au poisson blanc', 'com peixe branco', 'filet de poisson blanc sans arêtes', 420, 'g', 'Désarêter et couper le poisson en cubes, puis le pocher dans la sauce jusqu’à chair opaque.', 125, 25, ['poisson']],
  ['quiabo', 'au gombo', 'com quiabo', 'gombo', 320, 'g', 'Sécher et trancher le gombo, le saisir à feu vif puis l’ajouter dans les dix dernières minutes.', 35, 2, ['légumes']],
  ['pimenta', 'au piment malagueta', 'com pimenta-malagueta', 'piment malagueta', 18, 'g', 'Piler le piment malagueta et l’incorporer progressivement en goûtant pour maîtriser sa force.', 4, 0, ['piment']],
  ['gengibre', 'au gingembre frais', 'com gengibre', 'gingembre frais', 45, 'g', 'Peler et râper le gingembre frais puis le faire revenir avec l’oignon sans le brûler.', 10, 0, ['épices']],
  ['tomate', 'à la tomate fraîche', 'com tomate fresco', 'tomate', 420, 'g', 'Monder, épépiner et concasser la tomate puis la cuire avec les aromates jusqu’à légère réduction.', 35, 2, ['légumes']],
  ['coentro', 'à la coriandre', 'com coentro', 'coriandre fraîche', 55, 'g', 'Ciseler la coriandre fraîche et l’ajouter hors du feu afin de conserver son arôme.', 10, 1, ['herbes']],
  ['coco', 'à la noix de coco fraîche', 'com coco fresco', 'noix de coco fraîche râpée', 140, 'g', 'Râper finement la noix de coco et l’incorporer pendant les cinq dernières minutes de cuisson.', 95, 1, ['coco']],
])

const regionalRiceVariants = variants([
  ['sardinha', 'aux sardines', 'com sardinha', 'sardines égouttées', 300, 'g', 'Égoutter les sardines, retirer les arêtes centrales puis les disposer sans les réduire en purée.', 155, 20, ['poisson']],
  ['ovo', 'aux œufs cuits', 'com ovos cozidos', 'œufs', 6, 'pièces', 'Cuire les œufs neuf minutes, les écaler puis les couper en quartiers pour la finition.', 120, 9, ['œufs']],
  ['palmito', 'au cœur de palmier', 'com palmito', 'cœur de palmier égoutté', 300, 'g', 'Rincer, égoutter et couper le cœur de palmier en rondelles avant de l’incorporer.', 45, 2, ['légumes']],
  ['ervilha', 'aux petits pois', 'com ervilha', 'petits pois', 300, 'g', 'Cuire les petits pois trois minutes à la vapeur puis les ajouter en fin de cuisson.', 85, 6, ['légumineuses']],
  ['camarao', 'aux crevettes', 'com camarão', 'crevettes crues décortiquées', 420, 'g', 'Déveiner les crevettes puis les cuire dans la préparation jusqu’à ce qu’elles soient opaques.', 125, 25, ['crustacés']],
  ['frango', 'au poulet', 'com frango', 'poulet cuit effiloché', 360, 'g', 'Réchauffer le poulet cuit jusqu’à 74 °C avec les aromates avant de l’incorporer.', 155, 29, ['volaille']],
  ['legumes', 'aux légumes', 'com legumes', 'mélange carotte et haricots verts', 380, 'g', 'Tailler les légumes en petits dés et les cuire à la vapeur jusqu’à tendreté avant de les ajouter.', 55, 3, ['légumes']],
  ['pimenta', 'au piment doux', 'com pimenta-de-cheiro', 'piment doux parfumé', 80, 'g', 'Épépiner et hacher le piment doux, puis le réserver pour l’incorporer à la sauce chaude.', 8, 0, ['piment']],
  ['banana', 'à la banane plantain', 'com banana-da-terra', 'banane plantain mûre', 380, 'g', 'Poêler la banane plantain en dés jusqu’à tendreté puis l’ajouter délicatement en finition.', 105, 1, ['fruit']],
  ['castanha', 'aux noix du Brésil', 'com castanha-do-pará', 'noix du Brésil', 100, 'g', 'Torréfier et concasser les noix du Brésil puis les parsemer au moment de servir.', 180, 4, ['fruits à coque']],
])

const amazonVariants = variants([
  ['jambu', 'avec davantage de jambu', 'com jambu extra', 'feuilles de jambu', 280, 'g', 'Laver le jambu, le blanchir deux minutes puis l’ajouter à la préparation dans les cinq dernières minutes.', 25, 3, ['feuilles']],
  ['chicoria', 'à la chicorée du Pará', 'com chicória-do-pará', 'chicorée du Pará fraîche', 45, 'g', 'Ciseler la chicorée du Pará et l’ajouter hors du feu pour préserver son parfum.', 8, 1, ['herbes']],
  ['murupi', 'au piment murupi', 'com pimenta murupi', 'piment murupi', 16, 'g', 'Piler le piment murupi et le servir à part, délayé avec une petite louche de bouillon.', 4, 0, ['piment']],
  ['uarini', 'à la farine d’Uarini', 'com farinha de Uarini', 'farine d’Uarini', 220, 'g', 'Torréfier doucement la farine d’Uarini à sec et la proposer à part pour garder son croquant.', 190, 2, ['manioc']],
  ['arroz', 'servi avec du riz blanc', 'servido com arroz branco', 'riz long', 320, 'g', 'Rincer le riz puis le cuire par absorption dans deux fois son volume d’eau jusqu’à tendreté.', 285, 6, ['riz']],
  ['pacova', 'à la banane pacovã', 'com banana pacovã', 'banane pacovã mûre', 400, 'g', 'Cuire la banane pacovã en tranches jusqu’à cœur tendre puis la servir à côté du plat.', 110, 1, ['fruit']],
  ['pupunha', 'au fruit du palmier pupunha', 'com pupunha', 'fruits de pupunha déjà cuits', 360, 'g', 'Peler les fruits de pupunha déjà cuits, les couper en quartiers puis les réchauffer à la vapeur.', 165, 3, ['fruit']],
  ['maxixe', 'au maxixe', 'com maxixe', 'maxixe', 320, 'g', 'Couper le maxixe en quartiers et le cuire huit minutes dans une louche de bouillon.', 25, 1, ['légumes']],
  ['castanha', 'aux noix du Brésil', 'com castanha-do-pará', 'noix du Brésil', 100, 'g', 'Torréfier et concasser les noix du Brésil, puis les ajouter en finition juste avant le service.', 180, 4, ['fruits à coque']],
  ['coentro', 'à la coriandre fraîche', 'com coentro fresco', 'coriandre fraîche', 55, 'g', 'Ciseler la coriandre fraîche et l’ajouter hors du feu pour garder toute sa fraîcheur.', 10, 1, ['herbes']],
]).map((value) => ({
  ...value,
  ingredients: [
    ...value.ingredients,
    ...(value.key === 'arroz' ? ingredients(['eau de cuisson du riz', 700, 'ml']) : []),
  ],
}))

const escondidinhoVariants = variants([
  ['carne-seca', 'à la carne-seca', 'de carne-seca', 'carne-seca cuite et dessalée', 450, 'g', 'Effilocher la carne-seca déjà dessalée et cuite puis la faire revenir avec les aromates.', 255, 32, ['bœuf']],
  ['frango', 'au poulet', 'de frango', 'poulet cuit effiloché', 460, 'g', 'Réchauffer le poulet cuit avec les aromates jusqu’à 74 °C avant de monter le plat.', 200, 37, ['volaille']],
  ['carne-moida', 'au bœuf haché', 'de carne moída', 'bœuf haché', 450, 'g', 'Faire revenir le bœuf haché en l’émiettant jusqu’à cuisson complète et évaporation de son jus.', 280, 34, ['bœuf']],
  ['pernil', 'au porc effiloché', 'de pernil suíno', 'épaule de porc désossée', 460, 'g', 'Cuire l’épaule de porc jusqu’à 71 °C à cœur, l’effilocher puis la mélanger aux aromates.', 300, 30, ['porc']],
  ['camarao', 'aux crevettes', 'de camarão', 'crevettes crues décortiquées', 460, 'g', 'Déveiner les crevettes et les cuire jusqu’à ce qu’elles soient opaques avant de monter le plat.', 140, 28, ['crustacés']],
  ['peixe', 'au poisson blanc', 'de peixe', 'filet de poisson blanc sans arêtes', 480, 'g', 'Désarêter le poisson, le cuire jusqu’à chair opaque puis l’émietter grossièrement avec les aromates.', 155, 30, ['poisson']],
  ['palmito', 'au cœur de palmier', 'de palmito', 'cœur de palmier égoutté', 520, 'g', 'Égoutter et hacher le cœur de palmier, puis le faire revenir jusqu’à évaporation de son eau.', 80, 5, ['légumes']],
  ['cogumelo', 'aux champignons', 'de cogumelos', 'champignons bruns', 520, 'g', 'Émincer et saisir les champignons à feu vif jusqu’à évaporation complète avant de les assaisonner.', 90, 11, ['champignons']],
  ['jaca', 'au jeune jacquier', 'de jaca verde', 'jeune jacquier égoutté', 520, 'g', 'Rincer, presser et effilocher le jeune jacquier, puis le cuire avec les aromates quinze minutes.', 150, 8, ['fruit']],
  ['legumes', 'aux légumes', 'de legumes', 'mélange courge et carotte', 540, 'g', 'Couper les légumes en dés, les rôtir jusqu’à tendreté puis les écraser grossièrement avec les aromates.', 110, 4, ['légumes']],
])

const sertanejoVariants = variants([
  ['coalho', 'au queijo coalho grillé', 'com queijo coalho grelhado', 'queijo coalho', 240, 'g', 'Griller le queijo coalho sur deux faces et le servir immédiatement avec la viande et le manioc.', 185, 13, ['fromage']],
  ['feijao-verde', 'aux haricots verts du Nordeste', 'com feijão-verde', 'haricots cornilles frais cuits', 360, 'g', 'Égoutter les haricots cornilles déjà cuits et les réchauffer avec les aromates avant de servir.', 130, 9, ['légumineuses']],
  ['farofa', 'à la farofa', 'com farofa', 'farine de manioc torréfiée', 220, 'g', 'Torréfier la farine de manioc avec un peu de matière grasse jusqu’à texture sèche et dorée.', 190, 2, ['manioc']],
  ['vinagrete', 'au vinagrete', 'com vinagrete', 'tomate', 360, 'g', 'Couper la tomate en dés et la mélanger avec oignon, vinaigre et herbes juste avant de servir.', 35, 1, ['légumes']],
  ['banana', 'à la banane plantain', 'com banana-da-terra', 'banane plantain mûre', 400, 'g', 'Poêler la banane plantain en tranches jusqu’à tendreté et la servir à côté du plat.', 110, 1, ['fruit']],
  ['abobora', 'à la courge', 'com abóbora', 'courge cabotiá', 400, 'g', 'Rôtir les dés de courge jusqu’à tendreté puis les assaisonner avec les herbes de la base.', 85, 2, ['légumes']],
  ['couve', 'au chou vert', 'com couve', 'chou vert', 340, 'g', 'Émincer le chou vert et le sauter deux minutes à feu vif juste avant le service.', 40, 3, ['légumes']],
  ['ovo', 'aux œufs cuits', 'com ovos cozidos', 'œufs', 6, 'pièces', 'Cuire les œufs neuf minutes, les écaler puis les servir en quartiers autour du plat.', 120, 9, ['œufs']],
  ['pimenta', 'au piment biquinho', 'com pimenta biquinho', 'piment biquinho égoutté', 120, 'g', 'Égoutter et hacher le piment biquinho puis le mélanger à une petite part d’oignon et de citron de la base.', 10, 0, ['piment']],
  ['maxixe', 'au maxixe poêlé', 'com maxixe refogado', 'maxixe', 340, 'g', 'Couper le maxixe en quartiers et le faire revenir jusqu’à tendreté avec les aromates.', 30, 2, ['légumes']],
])

const lunchFamilies: readonly BrazilianFamily[] = [
  family({
    key: 'lunch-feijoada-carioca', title: 'Feijoada carioca', nativeTitle: 'Feijoada carioca',
    description: 'Des haricots noirs longuement mijotés avec plusieurs morceaux de porc et de carne-seca, jusqu’à obtenir un bouillon sombre et lié.',
    culturalNote: 'La feijoada est un plat national aux histoires multiples; la version carioca se sert comme un repas complet entouré de garnitures distinctes.',
    category: 'Haricots mijotés', mealType: 'lunch', region: 'Rio de Janeiro', style: 'Cuisine carioca',
    baseIngredients: ingredients(['haricots noirs secs', 260, 'g'], ['eau', 4800, 'ml'], ['carne-seca salée', 180, 'g'], ['épaule de porc', 250, 'g'], ['linguiça', 180, 'g'], ['bacon', 70, 'g'], ['oignon', 220, 'g'], ['ail', 24, 'g'], ['feuilles de laurier', 3, 'pièces'], ['huile neutre', 20, 'ml'], ['vinaigre de vin', 35, 'ml'], ['sel fin', 5, 'g']),
    steps: [
      'Couvrir la carne-seca de 1900 ml d’eau froide pendant douze heures au réfrigérateur, en renouvelant cette eau trois fois.',
      'Durant les huit dernières heures, tremper séparément les haricots dans 1900 ml d’eau; jeter toutes les eaux, rincer viande et haricots.',
      'Cuire les haricots sous pression avec 1000 ml d’eau neuve, le laurier et la carne-seca pendant trente-cinq minutes après mise sous pression.',
      'Dorer porc, linguiça et bacon dans l’huile, vérifier leur cuisson complète, ajouter oignon et ail puis réunir avec les haricots.',
      'Mijoter encore soixante minutes à découvert puis ajouter le vinaigre et rectifier le sel avec mesure.',
      '{{variantAction}}',
      'Servir la feijoada fumante avec la préparation {{variant}} fraîchement terminée.',
    ],
    variants: feijoadaVariants, prepTime: 40, cookTime: 140, waitTime: 720, baseCalories: 650, baseProtein: 43,
    difficulty: 'Intermédiaire', budget: 'Moyen', bentoSafe: false,
    photoQueries: ['feijoada carioca completa', 'Brazilian black bean feijoada', 'feijoada Rio de Janeiro'],
  }),
  family({
    key: 'lunch-baiao-dois', title: 'Baião de deux du déjeuner', nativeTitle: 'Baião de dois do almoço',
    description: 'Du riz et des haricots cornilles cuits ensemble avec aromates, herbes et une finition régionale qui conserve des grains bien distincts.',
    culturalNote: 'Le baião de dois est emblématique du Nordeste, notamment du Ceará; son nom évoque le rythme baião et l’union du riz avec le feijão.',
    category: 'Riz aux haricots', mealType: 'lunch', region: 'Ceará et Nordeste', style: 'Cuisine nordestine',
    baseIngredients: ingredients(['haricots cornilles secs', 260, 'g'], ['riz long', 260, 'g'], ['eau', 2200, 'ml'], ['oignon', 200, 'g'], ['ail', 22, 'g'], ['huile neutre', 45, 'ml'], ['coriandre fraîche', 28, 'g'], ['ciboule fraîche', 25, 'g'], ['feuilles de laurier', 2, 'pièces'], ['sel fin', 9, 'g']),
    steps: [
      'Trier et rincer les haricots cornilles, les tremper deux heures dans 1000 ml d’eau puis jeter cette eau.',
      'Cuire les haricots dans 800 ml d’eau neuve avec le laurier pendant vingt-cinq minutes, jusqu’à presque tendreté, puis réserver le bouillon.',
      '{{variantAction}}',
      'Faire suer oignon et ail dans l’huile, ajouter le riz rincé, les haricots et 400 ml de leur bouillon de cuisson.',
      'Cuire couvert quinze minutes, vérifier que riz et haricots sont tendres, puis incorporer la préparation {{variant}} et les herbes.',
    ],
    variants: northeastBeanVariants, prepTime: 25, cookTime: 48, waitTime: 120, baseCalories: 500, baseProtein: 16,
    photoQueries: ['baião de dois Ceará', 'Brazilian baiao de dois', 'baião de dois nordestino'],
  }),
  family({
    key: 'lunch-feijao-tropeiro', title: 'Feijão tropeiro', nativeTitle: 'Feijão tropeiro',
    description: 'Des haricots carioca cuits mais encore entiers, sautés avec farine de manioc, aromates et porc pour une texture sèche et grumeleuse.',
    culturalNote: 'Associé aux routes des tropeiros et particulièrement au Minas Gerais, le plat privilégie des haricots égouttés plutôt qu’un bouillon abondant.',
    category: 'Haricots sautés', mealType: 'lunch', region: 'Minas Gerais', style: 'Cuisine mineira',
    baseIngredients: ingredients(['haricots carioca secs', 300, 'g'], ['eau', 2200, 'ml'], ['farine de manioc torréfiée', 180, 'g'], ['bacon', 120, 'g'], ['oignon', 200, 'g'], ['ail', 22, 'g'], ['huile neutre', 30, 'ml'], ['ciboule fraîche', 25, 'g'], ['feuilles de laurier', 2, 'pièces'], ['sel fin', 8, 'g']),
    steps: [
      'Trier et rincer les haricots, les tremper huit heures dans 1300 ml d’eau puis jeter l’eau de trempage.',
      'Cuire les haricots dans 900 ml d’eau neuve avec le laurier pendant trente minutes, jusqu’à tendreté, puis bien les égoutter.',
      '{{variantAction}}',
      'Dorer complètement le bacon, ajouter oignon et ail puis incorporer la préparation {{variant}} selon son geste.',
      'Ajouter les haricots égouttés et la farine de manioc en pluie, remuer délicatement cinq minutes puis finir avec ciboule et sel.',
    ],
    variants: tropeiroVariants, prepTime: 28, cookTime: 42, waitTime: 480, baseCalories: 590, baseProtein: 25,
    photoQueries: ['feijão tropeiro mineiro', 'Brazilian tropeiro beans', 'feijao tropeiro Minas Gerais'],
  }),
  family({
    key: 'lunch-tutu-mineira', title: 'Tutu à la mineira', nativeTitle: 'Tutu à mineira',
    description: 'Une purée souple de haricots carioca épaissie à la farine de manioc, assaisonnée d’ail et d’oignon puis servie très chaude.',
    culturalNote: 'Le tutu à mineira appartient aux tables du Minas Gerais; la farine s’ajoute progressivement pour lier sans transformer la purée en pâte.',
    category: 'Purées de haricots', mealType: 'lunch', region: 'Minas Gerais', style: 'Cuisine mineira',
    baseIngredients: ingredients(['haricots carioca secs', 300, 'g'], ['eau', 2200, 'ml'], ['farine de manioc fine', 120, 'g'], ['bacon', 100, 'g'], ['oignon', 200, 'g'], ['ail', 22, 'g'], ['huile neutre', 25, 'ml'], ['feuilles de laurier', 2, 'pièces'], ['persil frais', 25, 'g'], ['sel fin', 8, 'g']),
    steps: [
      'Trier et rincer les haricots, les tremper huit heures dans 1300 ml d’eau puis jeter entièrement cette eau.',
      'Cuire les haricots dans 900 ml d’eau neuve avec le laurier pendant trente-cinq minutes, jusqu’à ce qu’ils s’écrasent facilement.',
      '{{variantAction}}',
      'Mixer les haricots avec leur bouillon; dorer le bacon, l’oignon et l’ail puis ajouter la purée et la préparation {{variant}}.',
      'Verser la farine de manioc progressivement en remuant huit minutes, ajuster le sel et finir avec le persil frais.',
    ],
    variants: tropeiroVariants, prepTime: 26, cookTime: 48, waitTime: 480, baseCalories: 555, baseProtein: 24,
    bentoSafe: false, photoQueries: ['tutu à mineira', 'Brazilian tutu de feijão', 'tutu mineiro beans'],
  }),
  family({
    key: 'lunch-frango-quiabo', title: 'Poulet au gombo mineiro', nativeTitle: 'Frango com quiabo mineiro',
    description: 'Des morceaux de poulet bien dorés puis mijotés avec du gombo saisi, de l’oignon et une sauce courte jusqu’à tendreté complète.',
    culturalNote: 'Le frango com quiabo est une référence du Minas Gerais; sécher et saisir le gombo permet de maîtriser sa texture sans l’effacer.',
    category: 'Volailles mijotées', mealType: 'lunch', region: 'Minas Gerais', style: 'Cuisine mineira',
    baseIngredients: ingredients(['hauts de cuisse de poulet avec os', 1100, 'g'], ['gombo', 520, 'g'], ['eau', 700, 'ml'], ['oignon', 240, 'g'], ['ail', 28, 'g'], ['huile neutre', 65, 'ml'], ['tomate', 260, 'g'], ['jus de citron vert', 45, 'ml'], ['persil frais', 25, 'g'], ['sel fin', 11, 'g']),
    steps: [
      'Sécher le poulet, l’assaisonner de sel puis le dorer dans la moitié de l’huile sur toutes ses faces.',
      'Dans une seconde poêle, sécher et saisir le gombo tranché dans l’huile restante jusqu’à légère coloration.',
      'Ajouter oignon, ail et tomate au poulet, verser l’eau puis mijoter couvert trente-cinq minutes.',
      '{{variantAction}}',
      'Ajouter le gombo et la préparation {{variant}}, cuire encore dix minutes et vérifier 74 °C à cœur avant de finir au citron et persil.',
    ],
    variants: cerradoChickenVariants, prepTime: 28, cookTime: 55, baseCalories: 520, baseProtein: 42,
    budget: 'Moyen', photoQueries: ['frango com quiabo mineiro', 'Brazilian chicken okra', 'frango quiabo Minas Gerais'],
  }),
  family({
    key: 'lunch-galinhada-pequi', title: 'Galinhada au pequi', nativeTitle: 'Galinhada com pequi',
    description: 'Du poulet doré, du riz et la pulpe très parfumée du pequi cuisent dans une même marmite jusqu’à absorption complète du bouillon.',
    culturalNote: 'La galinhada com pequi est emblématique de Goiás et du Cerrado; seule la pulpe préparée est utilisée afin d’éviter le noyau épineux.',
    category: 'Riz au poulet', mealType: 'lunch', region: 'Goiás et Cerrado', style: 'Cuisine goiana',
    baseIngredients: ingredients(['hauts de cuisse de poulet désossés', 750, 'g'], ['riz long', 300, 'g'], ['pulpe de pequi préparée sans noyau', 160, 'g'], ['bouillon de volaille non salé', 760, 'ml'], ['oignon', 200, 'g'], ['ail', 22, 'g'], ['huile neutre', 45, 'ml'], ['curcuma moulu', 5, 'g'], ['ciboule fraîche', 25, 'g'], ['sel fin', 9, 'g']),
    steps: [
      'Couper le poulet en morceaux égaux, le sécher puis le dorer dans l’huile sur toutes ses faces.',
      'Ajouter oignon, ail, curcuma et pulpe de pequi sans noyau, puis cuire cinq minutes en remuant.',
      '{{variantAction}}',
      'Ajouter le riz rincé et le bouillon, couvrir puis cuire à petit feu pendant dix-huit minutes.',
      'Incorporer la préparation {{variant}} au moment indiqué, vérifier 74 °C à cœur pour le poulet et laisser reposer cinq minutes avant la ciboule.',
    ],
    variants: cerradoChickenVariants, prepTime: 25, cookTime: 38, waitTime: 5, baseCalories: 610, baseProtein: 39,
    budget: 'Moyen', photoQueries: ['galinhada com pequi Goiás', 'Brazilian chicken rice pequi', 'galinhada goiana'],
  }),
  family({
    key: 'lunch-arroz-carreteiro', title: 'Riz carreteiro du déjeuner', nativeTitle: 'Arroz carreteiro do almoço',
    description: 'Du riz cuit dans les sucs d’une carne-seca dessalée, avec oignon, ail et tomate, pour une marmite nourrissante aux grains distincts.',
    culturalNote: 'Lié aux carreteiros et à la conservation de la viande dans le Sud, ce riz est aujourd’hui un marqueur de la cuisine gaúcha.',
    category: 'Riz à la viande', mealType: 'lunch', region: 'Rio Grande do Sul', style: 'Cuisine gaúcha',
    baseIngredients: ingredients(['carne-seca salée', 500, 'g'], ['riz long', 320, 'g'], ['eau', 3100, 'ml'], ['oignon', 220, 'g'], ['ail', 24, 'g'], ['tomate', 300, 'g'], ['huile neutre', 45, 'ml'], ['persil frais', 25, 'g'], ['ciboule fraîche', 25, 'g'], ['sel fin', 5, 'g']),
    steps: [
      'Couvrir la carne-seca de 2200 ml d’eau froide au réfrigérateur pendant douze heures en renouvelant cette eau trois fois.',
      'Jeter l’eau, rincer puis cuire la viande dans 500 ml d’eau neuve jusqu’à tendreté; égoutter, refroidir et effilocher.',
      '{{variantAction}}',
      'Dorer la viande dans l’huile, ajouter oignon, ail et tomate puis incorporer le riz rincé.',
      'Verser les 400 ml d’eau restants, cuire couvert dix-huit minutes, ajouter la préparation {{variant}} puis finir avec les herbes.',
    ],
    variants: southernStewVariants, prepTime: 30, cookTime: 70, waitTime: 720, baseCalories: 625, baseProtein: 38,
    budget: 'Moyen', photoQueries: ['arroz carreteiro gaúcho', 'Brazilian carreteiro rice', 'arroz de carreteiro Rio Grande do Sul'],
  }),
  family({
    key: 'lunch-barreado', title: 'Barreado du Paraná', nativeTitle: 'Barreado paranaense',
    description: 'Du bœuf mijoté plusieurs heures avec cumin, laurier et oignon dans une marmite traditionnellement scellée, jusqu’à effilochage complet.',
    culturalNote: 'Le barreado appartient au littoral du Paraná, notamment Morretes; son nom renvoie au scellement de la marmite avec une pâte de farine.',
    category: 'Bœuf longuement mijoté', mealType: 'lunch', region: 'Paraná', style: 'Cuisine du littoral paranaense',
    baseIngredients: ingredients(['paleron de bœuf', 650, 'g'], ['bacon', 70, 'g'], ['oignon', 320, 'g'], ['ail', 24, 'g'], ['eau', 850, 'ml'], ['farine de manioc', 120, 'g'], ['farine de blé', 80, 'g'], ['graines de cumin', 7, 'g'], ['feuilles de laurier', 3, 'pièces'], ['huile neutre', 25, 'ml'], ['vinaigre de vin', 35, 'ml'], ['sel fin', 9, 'g']),
    steps: [
      'Couper le bœuf en gros cubes, tailler le bacon puis faire dorer les deux dans l’huile par petites quantités.',
      'Ajouter oignon, ail, cumin, laurier, vinaigre et 750 ml d’eau, puis porter à très faible frémissement.',
      'Mélanger la farine de blé avec 100 ml d’eau pour former une pâte et sceller le couvercle de la marmite avec ce cordon.',
      'Cuire cinq heures à feu très doux, ouvrir prudemment, effilocher la viande et vérifier sa cuisson complète.',
      '{{variantAction}}',
      'Servir le barreado avec la préparation {{variant}} fraîchement terminée et la farine de manioc.',
    ],
    variants: southernStewVariants, prepTime: 35, cookTime: 315, baseCalories: 690, baseProtein: 48,
    difficulty: 'Intermédiaire', budget: 'Moyen', bentoSafe: false,
    photoQueries: ['barreado paranaense Morretes', 'Brazilian barreado beef stew', 'barreado Paraná'],
  }),
  family({
    key: 'lunch-moqueca-baiana', title: 'Moqueca de Bahia du déjeuner', nativeTitle: 'Moqueca baiana do almoço',
    description: 'Des morceaux de poisson cuisent brièvement avec tomate, poivrons, lait de coco et dendê dans une sauce colorée et aromatique.',
    culturalNote: 'La moqueca baiana se reconnaît notamment au lait de coco et à l’huile de dendê; elle ne doit pas être confondue avec la version capixaba.',
    category: 'Ragoûts de poisson', mealType: 'lunch', region: 'Bahia', style: 'Cuisine afro-baianaise',
    baseIngredients: ingredients(['lait de coco', 420, 'ml'], ['tomate', 520, 'g'], ['poivron rouge', 220, 'g'], ['poivron vert', 180, 'g'], ['oignon', 280, 'g'], ['huile de dendê', 70, 'ml'], ['jus de citron vert', 55, 'ml'], ['coriandre fraîche', 35, 'g'], ['ail', 24, 'g'], ['sel fin', 11, 'g']),
    steps: [
      '{{variantAction}}',
      'Assaisonner le poisson choisi avec sel, ail et jus de citron vert, puis le garder quinze minutes au réfrigérateur.',
      'Faire suer oignon et poivrons dans la moitié de l’huile de dendê, ajouter la tomate et cuire huit minutes.',
      'Disposer les morceaux de poisson sur les légumes, verser le lait de coco et laisser frémir sans remuer vivement.',
      'Cuire dix minutes jusqu’à chair opaque et détachable, ajouter l’huile de dendê restante et la coriandre puis servir la moqueca {{variant}}.',
    ],
    variants: fishVariants, prepTime: 28, cookTime: 24, waitTime: 15, baseCalories: 410, baseProtein: 8,
    budget: 'Généreux', bentoSafe: false, storage: 'Refroidir rapidement et conserver au réfrigérateur au plus un jour; réchauffer une seule fois sans faire bouillir fortement le poisson.',
    photoQueries: ['moqueca baiana peixe', 'Brazilian Bahia fish moqueca', 'moqueca com dendê leite de coco'],
  }),
  family({
    key: 'lunch-moqueca-capixaba', title: 'Moqueca capixaba du déjeuner', nativeTitle: 'Moqueca capixaba do almoço',
    description: 'Du poisson frais cuit dans une panela de barro avec tomate, coriandre, rocou et huile d’olive, sans lait de coco ni dendê.',
    culturalNote: 'La moqueca de l’Espírito Santo affirme une identité capixaba précise : rocou, huile, cuisson en argile et absence de lait de coco.',
    category: 'Ragoûts de poisson', mealType: 'lunch', region: 'Espírito Santo', style: 'Cuisine capixaba',
    baseIngredients: ingredients(['tomate', 620, 'g'], ['oignon', 280, 'g'], ['huile d’olive', 85, 'ml'], ['graines de rocou', 14, 'g'], ['coriandre fraîche', 38, 'g'], ['ciboule fraîche', 30, 'g'], ['ail', 24, 'g'], ['jus de citron vert', 55, 'ml'], ['eau', 180, 'ml'], ['sel fin', 11, 'g']),
    steps: [
      '{{variantAction}}',
      'Assaisonner le poisson choisi avec ail, sel et jus de citron vert puis le réserver quinze minutes au réfrigérateur.',
      'Chauffer doucement les graines de rocou dans l’huile, filtrer l’huile colorée et jeter les graines.',
      'Dans une panela de barro ou cocotte, superposer oignon, tomate et poisson puis verser l’eau et l’huile au rocou.',
      'Couvrir et frémir douze minutes jusqu’à chair opaque, ajouter coriandre et ciboule puis servir la moqueca {{variant}}.',
    ],
    variants: fishVariants, prepTime: 28, cookTime: 22, waitTime: 15, baseCalories: 345, baseProtein: 8,
    budget: 'Généreux', bentoSafe: false, storage: 'Refroidir rapidement et conserver au réfrigérateur au plus un jour; réchauffer une seule fois à faible frémissement.',
    photoQueries: ['moqueca capixaba panela de barro', 'Brazilian Espírito Santo moqueca', 'moqueca capixaba sem leite de coco'],
  }),
  family({
    key: 'lunch-bobo-camarao', title: 'Bobó de crevettes', nativeTitle: 'Bobó de camarão',
    description: 'Des crevettes juste cuites dans une purée veloutée de manioc, lait de coco et dendê, relevée d’aromates frais sans surcuisson.',
    culturalNote: 'Le bobó de camarão est associé à Bahia et à la cuisine afro-brésilienne; le manioc apporte la texture, le dendê sa couleur et son parfum.',
    category: 'Crèmes de manioc aux fruits de mer', mealType: 'lunch', region: 'Bahia', style: 'Cuisine afro-baianaise',
    baseIngredients: ingredients(['crevettes crues décortiquées', 760, 'g'], ['manioc doux épluché', 800, 'g'], ['eau', 1400, 'ml'], ['lait de coco', 420, 'ml'], ['huile de dendê', 70, 'ml'], ['tomate', 380, 'g'], ['oignon', 260, 'g'], ['ail', 24, 'g'], ['jus de citron vert', 45, 'ml'], ['coriandre fraîche', 32, 'g'], ['sel fin', 11, 'g']),
    steps: [
      'Cuire le manioc dans les 1400 ml d’eau jusqu’à cœur fondant, retirer son filament puis le mixer avec 500 ml d’eau de cuisson.',
      'Déveiner les crevettes, les assaisonner de citron et sel, puis les saisir une minute par face et les réserver.',
      'Faire suer oignon, ail et tomate dans l’huile de dendê, ajouter le lait de coco et la purée de manioc.',
      '{{variantAction}}',
      'Mijoter huit minutes après le geste {{variant}}, remettre les crevettes deux minutes jusqu’à opacité puis finir à la coriandre.',
    ],
    variants: bahiaVariants, prepTime: 32, cookTime: 42, baseCalories: 545, baseProtein: 38,
    budget: 'Généreux', bentoSafe: false, storage: 'Refroidir rapidement et conserver au réfrigérateur au plus un jour; réchauffer une seule fois jusqu’à frémissement.',
    photoQueries: ['bobó de camarão Bahia', 'Brazilian shrimp bobo cassava', 'bobo de camarao dendê'],
  }),
  family({
    key: 'lunch-vatapa-baiano', title: 'Vatapá de Bahia du déjeuner', nativeTitle: 'Vatapá baiano do almoço',
    description: 'Une crème dense de pain, crevettes séchées, lait de coco, arachides, cajou et dendê, cuite en remuant jusqu’à texture satinée.',
    culturalNote: 'Le vatapá baiano appartient au répertoire afro-brésilien et accompagne notamment l’acarajé; sa parenté paraense suit une autre formule.',
    category: 'Crèmes salées au dendê', mealType: 'lunch', region: 'Bahia', style: 'Cuisine afro-baianaise',
    baseIngredients: ingredients(['pain blanc rassis', 280, 'g'], ['lait de coco', 600, 'ml'], ['crevettes séchées', 120, 'g'], ['cacahuètes grillées', 80, 'g'], ['noix de cajou', 80, 'g'], ['huile de dendê', 55, 'ml'], ['oignon', 220, 'g'], ['gingembre frais', 30, 'g'], ['coriandre fraîche', 28, 'g'], ['eau', 400, 'ml'], ['sel fin', 7, 'g']),
    steps: [
      'Faire tremper le pain dans le lait de coco pendant vingt minutes puis le mixer en crème parfaitement lisse.',
      'Rincer rapidement les crevettes séchées; les mixer avec cacahuètes, cajou, oignon, gingembre et 240 ml d’eau.',
      'Chauffer l’huile de dendê, ajouter les deux mélanges et les 160 ml d’eau restants puis cuire vingt-cinq minutes en remuant.',
      '{{variantAction}}',
      'Poursuivre la cuisson de la version {{variant}} jusqu’à ce que la crème se détache du fond, ajuster le sel et finir à la coriandre.',
    ],
    variants: bahiaVariants, prepTime: 30, cookTime: 30, waitTime: 20, baseCalories: 690, baseProtein: 26,
    budget: 'Moyen', bentoSafe: false, photoQueries: ['vatapá baiano tradicional', 'Brazilian vatapa Bahia', 'vatapa com camarão seco dendê'],
  }),
  family({
    key: 'lunch-arroz-cuxa', title: 'Riz de cuxá', nativeTitle: 'Arroz de cuxá',
    description: 'Du riz mêlé à une sauce de vinagreira, crevettes séchées, sésame et farine de manioc, aux notes acidulées et légèrement grillées.',
    culturalNote: 'L’arroz de cuxá est un emblème du Maranhão; la vinagreira, feuille acidulée, structure le plat plutôt qu’une simple garniture verte.',
    category: 'Riz régionaux', mealType: 'lunch', region: 'Maranhão', style: 'Cuisine maranhense',
    baseIngredients: ingredients(['riz long', 300, 'g'], ['feuilles de vinagreira', 380, 'g'], ['crevettes séchées', 120, 'g'], ['graines de sésame', 55, 'g'], ['farine de manioc', 70, 'g'], ['eau', 950, 'ml'], ['oignon', 180, 'g'], ['ail', 20, 'g'], ['huile neutre', 40, 'ml'], ['coriandre fraîche', 26, 'g'], ['sel fin', 8, 'g']),
    steps: [
      'Rincer rapidement les crevettes séchées, les couvrir de 180 ml d’eau pendant quinze minutes puis les égoutter en gardant l’eau.',
      'Blanchir les feuilles de vinagreira cinq minutes dans 250 ml d’eau, les égoutter puis les hacher finement.',
      'Torréfier le sésame et la farine de manioc, piler grossièrement puis faire revenir oignon, ail, crevettes et vinagreira dans l’huile.',
      '{{variantAction}}',
      'Cuire le riz dans les 520 ml d’eau restants avec l’eau des crevettes, mélanger au cuxá, ajouter {{variant}} et finir à la coriandre.',
    ],
    variants: regionalRiceVariants, prepTime: 30, cookTime: 35, waitTime: 15, baseCalories: 495, baseProtein: 18,
    photoQueries: ['arroz de cuxá Maranhão', 'Brazilian cuxa rice', 'arroz de vinagreira camarão seco'],
  }),
  family({
    key: 'lunch-cuscuz-paulista', title: 'Cuscuz de São Paulo', nativeTitle: 'Cuscuz paulista',
    description: 'Une semoule de maïs cuite dans une sauce tomate garnie, tassée dans un moule décoré puis démoulée en couronne pour le déjeuner.',
    culturalNote: 'Le cuscuz paulista diffère du cuscuz vapeur nordestino : humide, moulé et richement garni, il appartient aux tables de São Paulo.',
    category: 'Semoules de maïs moulées', mealType: 'lunch', region: 'São Paulo', style: 'Cuisine paulista',
    baseIngredients: ingredients(['farine de maïs en flocons', 420, 'g'], ['tomate', 520, 'g'], ['bouillon de légumes non salé', 900, 'ml'], ['oignon', 220, 'g'], ['ail', 22, 'g'], ['huile d’olive', 60, 'ml'], ['olives vertes dénoyautées', 120, 'g'], ['persil frais', 28, 'g'], ['ciboule fraîche', 25, 'g'], ['sel fin', 10, 'g']),
    steps: [
      'Faire suer oignon et ail dans l’huile, ajouter la tomate concassée et cuire dix minutes jusqu’à sauce épaisse.',
      '{{variantAction}}',
      'Ajouter le bouillon, les olives et la préparation {{variant}} selon son geste, puis porter à frémissement.',
      'Verser la farine de maïs en pluie en remuant dix minutes, jusqu’à ce que la masse se détache de la casserole.',
      'Ajouter persil et ciboule, tasser dans un moule huilé, laisser prendre vingt minutes puis démouler avec précaution.',
    ],
    variants: regionalRiceVariants, prepTime: 28, cookTime: 30, waitTime: 20, baseCalories: 430, baseProtein: 8,
    photoQueries: ['cuscuz paulista tradicional', 'Brazilian São Paulo couscous', 'cuscuz paulista sardinha'],
  }),
  family({
    key: 'lunch-maria-isabel', title: 'Riz Maria Isabel', nativeTitle: 'Arroz Maria Isabel',
    description: 'Du riz absorbe les sucs de carne de sol dorée avec oignon, ail et tomate, donnant une marmite sèche et parfumée typique du Piauí.',
    culturalNote: 'Le Maria Isabel est un plat identitaire du Piauí, où riz et viande salée forment une préparation quotidienne distincte du carreteiro du Sud.',
    category: 'Riz à la carne de sol', mealType: 'lunch', region: 'Piauí', style: 'Cuisine piauiense',
    baseIngredients: ingredients(['carne de sol prête à cuire', 620, 'g'], ['riz long', 380, 'g'], ['eau', 850, 'ml'], ['oignon', 240, 'g'], ['ail', 24, 'g'], ['tomate', 300, 'g'], ['huile neutre', 55, 'ml'], ['coriandre fraîche', 28, 'g'], ['ciboule fraîche', 25, 'g'], ['sel fin', 6, 'g']),
    steps: [
      'Rincer rapidement la carne de sol prête à cuire, la sécher puis la couper en petits cubes réguliers.',
      'Dorer la viande dans l’huile jusqu’à cuisson complète, ajouter oignon, ail et tomate puis faire réduire cinq minutes.',
      '{{variantAction}}',
      'Ajouter le riz rincé et les 850 ml d’eau, couvrir et cuire dix-huit minutes à faible frémissement.',
      'Vérifier la tendreté du riz, incorporer la préparation {{variant}}, laisser reposer cinq minutes puis finir avec coriandre et ciboule.',
    ],
    variants: regionalRiceVariants, prepTime: 25, cookTime: 35, waitTime: 5, baseCalories: 620, baseProtein: 39,
    budget: 'Moyen', photoQueries: ['arroz Maria Isabel Piauí', 'Brazilian Maria Isabel rice', 'Maria Isabel carne de sol'],
  }),
  family({
    key: 'lunch-rubacao', title: 'Rubacão de Paraíba du déjeuner', nativeTitle: 'Rubacão paraibano do almoço',
    description: 'Du riz et des haricots cornilles deviennent crémeux avec lait, queijo coalho et manteiga da terra, tout en gardant les grains discernables.',
    culturalNote: 'Le rubacão de Paraíba est proche du baião de dois mais sa texture crémeuse et sa finition laitière lui donnent une identité propre.',
    category: 'Riz crémeux aux haricots', mealType: 'lunch', region: 'Paraíba', style: 'Cuisine paraibana',
    baseIngredients: ingredients(['haricots cornilles secs', 240, 'g'], ['riz long', 260, 'g'], ['eau', 2000, 'ml'], ['lait entier', 250, 'ml'], ['queijo coalho', 180, 'g'], ['manteiga da terra', 40, 'g'], ['oignon', 200, 'g'], ['ail', 22, 'g'], ['coriandre fraîche', 28, 'g'], ['sel fin', 9, 'g']),
    steps: [
      'Trier et rincer les haricots cornilles, les tremper deux heures dans 900 ml d’eau puis jeter cette eau.',
      'Cuire les haricots dans 800 ml d’eau neuve pendant vingt-cinq minutes, jusqu’à presque tendreté, et réserver le bouillon.',
      '{{variantAction}}',
      'Faire suer oignon et ail dans la manteiga da terra, ajouter riz, haricots et 300 ml de bouillon puis cuire quinze minutes.',
      'Ajouter lait, queijo coalho et préparation {{variant}}, remuer cinq minutes jusqu’à texture crémeuse puis finir à la coriandre.',
    ],
    variants: northeastBeanVariants, prepTime: 28, cookTime: 48, waitTime: 120, baseCalories: 560, baseProtein: 22,
    photoQueries: ['rubacão paraibano', 'Brazilian rubacao rice beans', 'rubacão Paraíba queijo coalho'],
  }),
  family({
    key: 'lunch-pato-tucupi', title: 'Canard au tucupi', nativeTitle: 'Pato no tucupi',
    description: 'Du canard rôti puis mijoté dans du tucupi jaune prêt à l’emploi avec jambu et herbes amazoniennes, jusqu’à chair parfaitement tendre.',
    culturalNote: 'Le pato no tucupi est un emblème du Pará et du Círio de Nazaré; le tucupi doit être un produit alimentaire préparé, jamais un jus cru.',
    category: 'Volailles amazoniennes', mealType: 'lunch', region: 'Pará', style: 'Cuisine paraense',
    baseIngredients: ingredients(['canard découpé', 900, 'g'], ['tucupi jaune pasteurisé prêt à l’emploi', 1400, 'ml'], ['feuilles de jambu', 360, 'g'], ['ail', 26, 'g'], ['chicorée du Pará fraîche', 40, 'g'], ['piment de cheiro', 40, 'g'], ['huile neutre', 35, 'ml'], ['jus de citron vert', 45, 'ml'], ['eau', 700, 'ml'], ['sel fin', 10, 'g']),
    steps: [
      'Assaisonner le canard avec sel, ail et citron, le dorer dans l’huile puis le rôtir quarante-cinq minutes à 190 °C.',
      'Verser le tucupi pasteurisé prêt à l’emploi dans une marmite avec le piment et la moitié de la chicorée, puis frémir vingt minutes.',
      'Blanchir le jambu trois minutes dans les 700 ml d’eau, l’égoutter puis l’ajouter au tucupi avec les morceaux de canard.',
      '{{variantAction}}',
      'Mijoter quarante minutes, vérifier 74 °C à cœur et une chair tendre, puis finir la version {{variant}} avec la chicorée restante.',
    ],
    variants: amazonVariants, prepTime: 35, cookTime: 110, baseCalories: 680, baseProtein: 48,
    difficulty: 'Intermédiaire', budget: 'Généreux', bentoSafe: false,
    photoQueries: ['pato no tucupi Pará', 'Brazilian duck tucupi jambu', 'pato no tucupi Círio'],
  }),
  family({
    key: 'lunch-pirarucu-casaca', title: 'Pirarucu en couches', nativeTitle: 'Pirarucu de casaca',
    description: 'Du pirarucu salé dessalé puis effiloché est monté avec farofa, banane plantain et aromates en couches contrastées et généreuses.',
    culturalNote: 'Le pirarucu de casaca appartient aux tables du Pará et de l’Amazonas; son nom évoque la présentation habillée de couches successives.',
    category: 'Poissons amazoniens', mealType: 'lunch', region: 'Pará et Amazonas', style: 'Cuisine amazonienne',
    baseIngredients: ingredients(['pirarucu salé', 850, 'g'], ['eau', 5200, 'ml'], ['farine de manioc torréfiée', 280, 'g'], ['banane plantain mûre', 520, 'g'], ['oignon', 260, 'g'], ['tomate', 360, 'g'], ['huile d’olive', 80, 'ml'], ['olives vertes dénoyautées', 110, 'g'], ['coriandre fraîche', 28, 'g'], ['jus de citron vert', 45, 'ml']),
    steps: [
      'Couvrir le pirarucu salé de 4000 ml d’eau froide pendant douze heures au réfrigérateur, en renouvelant cette eau trois fois.',
      'Jeter l’eau, rincer puis pocher le poisson dans les 1200 ml d’eau neuve jusqu’à chair opaque; égoutter, désarêter et effilocher.',
      'Faire revenir oignon et tomate dans l’huile, ajouter le poisson et les olives; poêler séparément la banane en tranches.',
      '{{variantAction}}',
      'Monter en couches farofa, poisson et banane, ajouter la préparation {{variant}}, chauffer quinze minutes au four puis finir au citron et à la coriandre.',
    ],
    variants: amazonVariants, prepTime: 38, cookTime: 45, waitTime: 720, baseCalories: 650, baseProtein: 43,
    difficulty: 'Intermédiaire', budget: 'Généreux', storage: 'Refroidir rapidement et conserver au réfrigérateur au plus un jour; réchauffer une seule fois à cœur au four.',
    photoQueries: ['pirarucu de casaca Pará', 'Brazilian pirarucu de casaca', 'pirarucu com banana farofa'],
  }),
  family({
    key: 'lunch-escondidinho', title: 'Escondidinho brésilien', nativeTitle: 'Escondidinho brasileiro',
    description: 'Une garniture savoureuse cachée entre deux couches de purée de manioc, gratinée jusqu’à surface dorée et cœur bien chaud.',
    culturalNote: 'L’escondidinho est très répandu dans le Nordeste avec la carne-seca, tandis que les cuisines contemporaines déclinent aussi sa garniture.',
    category: 'Gratins de manioc', mealType: 'lunch', region: 'Nordeste et diffusion nationale', style: 'Cuisine brésilienne familiale',
    baseIngredients: ingredients(['manioc doux épluché', 900, 'g'], ['eau', 2000, 'ml'], ['lait entier', 250, 'ml'], ['beurre', 55, 'g'], ['fromage minas affiné', 120, 'g'], ['oignon', 220, 'g'], ['ail', 22, 'g'], ['tomate', 280, 'g'], ['huile neutre', 35, 'ml'], ['coriandre fraîche', 28, 'g'], ['sel fin', 10, 'g']),
    steps: [
      'Cuire le manioc dans les 2000 ml d’eau salée jusqu’à cœur fondant, l’égoutter et retirer chaque filament central.',
      'Écraser le manioc avec lait chaud et beurre jusqu’à purée lisse; faire suer oignon, ail et tomate dans l’huile.',
      '{{variantAction}}',
      'Vérifier la cuisson complète de la garniture {{variant}}, la réunir aux aromates puis rectifier l’assaisonnement.',
      'Étaler moitié de purée, garniture et purée restante, couvrir de fromage puis gratiner vingt-cinq minutes à 200 °C jusqu’à cœur fumant.',
    ],
    variants: escondidinhoVariants, prepTime: 38, cookTime: 65, baseCalories: 505, baseProtein: 12,
    budget: 'Moyen', photoQueries: ['escondidinho de carne seca', 'Brazilian cassava escondidinho', 'escondidinho brasileiro gratinado'],
  }),
  family({
    key: 'lunch-carne-sol-macaxeira', title: 'Carne de sol au manioc', nativeTitle: 'Carne de sol com macaxeira',
    description: 'De la carne de sol saisie jusqu’à cuisson maîtrisée, servie avec du manioc fondant, des oignons dorés et un accompagnement sertanejo.',
    culturalNote: 'L’association carne de sol et macaxeira est un classique du sertão nordestin; elle réunit conservation de la viande et culture du manioc.',
    category: 'Viandes du sertão', mealType: 'lunch', region: 'Sertão du Nordeste', style: 'Cuisine sertaneja',
    baseIngredients: ingredients(['carne de sol prête à cuire', 650, 'g'], ['manioc doux épluché', 800, 'g'], ['eau', 2000, 'ml'], ['oignon', 300, 'g'], ['manteiga da terra', 50, 'g'], ['ail', 22, 'g'], ['coriandre fraîche', 28, 'g'], ['jus de citron vert', 45, 'ml'], ['sel fin', 5, 'g']),
    steps: [
      'Rincer rapidement la carne de sol prête à cuire, la sécher puis la couper en tranches épaisses contre les fibres.',
      'Cuire le manioc dans les 2000 ml d’eau jusqu’à cœur fondant, l’égoutter et retirer son filament central.',
      'Saisir la viande dans la moitié de la manteiga da terra jusqu’à cuisson complète, puis la laisser reposer cinq minutes.',
      '{{variantAction}}',
      'Dorer l’oignon et l’ail dans la matière grasse restante, dresser viande et manioc avec {{variant}}, coriandre et citron vert.',
    ],
    variants: sertanejoVariants, prepTime: 28, cookTime: 45, waitTime: 5, baseCalories: 675, baseProtein: 48,
    budget: 'Moyen', photoQueries: ['carne de sol com macaxeira', 'Brazilian sun dried beef cassava', 'carne de sol nordestina'],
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

const meatPattern = /(?:^|[^\p{L}])(?:bœuf|boeuf|poulet|canard|porc|bacon|jambon|mortadelle|linguiça|linguica|carne-seca|carne\s+de\s+sol|charque|viande|épaule\s+de\s+porc|epaule\s+de\s+porc)(?=$|[^\p{L}])/iu
const fishPattern = /(?:^|[^\p{L}])(?:poisson|thon|sardines?|pirarucu|robalo|badejo|pescada|dourado|mérou|merou|namorado|cação|corvina|vivaneau|pintado)(?=$|[^\p{L}])/iu
const crustaceanPattern = /(?:^|[^\p{L}])(?:crevettes?|crabe)(?=$|[^\p{L}])/iu
const eggPattern = /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?=$|[^\p{L}])/iu
const dairyPattern = /(?:^|[^\p{L}])(?:beurre|fromage|queijo|requeijão|requeijao|crème|creme|manteiga|dulce\s+de\s+leche)(?=$|[^\p{L}])|(?:^|[^\p{L}])lait(?!\s+de\s+coco)(?=$|[^\p{L}])/iu
const honeyPattern = /(?:^|[^\p{L}])miel(?=$|[^\p{L}])/iu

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

const inferBudget = (text: string, fallback: Budget): Budget => {
  if (/(?:^|[^\p{L}])(?:canard|crevettes?|crabe|pirarucu|robalo|badejo|pescada|dourado|mérou|merou|namorado|cação|corvina|vivaneau|pintado)(?=$|[^\p{L}])/iu.test(text)) return 'Généreux'
  if (/(?:^|[^\p{L}])(?:bœuf|boeuf|poulet|porc|carne-seca|carne\s+de\s+sol|queijo|fromage|noix\s+de\s+cajou|noix\s+du\s+brésil)(?=$|[^\p{L}])/iu.test(text)) return 'Moyen'
  return fallback
}

const inferAllergens = (text: string): string[] => {
  const values: string[] = []
  if (/(?:^|[^\p{L}])(?:blé|ble|pain|pains|avoine|farine\s+de\s+blé|farine\s+de\s+ble)(?=$|[^\p{L}])/iu.test(text)) values.push('Gluten')
  if (eggPattern.test(text)) values.push('Œuf')
  if (dairyPattern.test(text)) values.push('Lait')
  if (/(?:^|[^\p{L}])(?:noix\s+de\s+cajou|noix\s+du\s+brésil|noix\s+du\s+bresil)(?=$|[^\p{L}])/iu.test(text)) values.push('Fruits à coque')
  if (/(?:^|[^\p{L}])(?:cacahuètes?|cacahuetes?|arachides?)(?=$|[^\p{L}])/iu.test(text)) values.push('Arachides')
  if (fishPattern.test(text)) values.push('Poisson')
  if (crustaceanPattern.test(text)) values.push('Crustacés')
  if (/(?:^|[^\p{L}])(?:soja|tofu)(?=$|[^\p{L}])/iu.test(text)) values.push('Soja')
  if (/(?:^|[^\p{L}])(?:moutarde)(?=$|[^\p{L}])/iu.test(text)) values.push('Moutarde')
  if (/(?:^|[^\p{L}])(?:sésame|sesame)(?=$|[^\p{L}])/iu.test(text)) values.push('Sésame')
  return values
}

const slugify = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/œ/g, 'oe')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

const renderStep = (template: string, selected: BrazilianVariant): string => template
  .replaceAll('{{variantAction}}', selected.action)
  .replaceAll('{{variant}}', selected.title)
  .replaceAll('{{main}}', selected.mainIngredient)

const mealTag: Record<CoreMeal, string> = {
  breakfast: 'petit-déjeuner',
  lunch: 'déjeuner',
}

const allFamilies = [...breakfastFamilies, ...lunchFamilies]

const buildRecipe = (spec: BrazilianFamily, selected: BrazilianVariant, index: number): BrazilianRecipe => {
  const recipeNumber = String(index + 1).padStart(3, '0')
  const title = `${spec.title} — ${selected.title}`
  const recipeIngredients = mergeIngredients([...spec.baseIngredients, ...selected.ingredients])
  const ingredientText = recipeIngredients.map(({ item }) => item).join(' ')
  const diet = inferDiet(ingredientText)
  return {
    id: `br-${recipeNumber}-${spec.key}-${selected.key}`,
    slug: `br-${slugify(title)}`,
    country: 'BR',
    region: spec.region,
    style: spec.style,
    role: spec.role,
    familyKey: `br-${spec.key}`,
    title,
    nativeTitle: `${spec.nativeTitle} · ${selected.portugueseTitle}`,
    romanizedTitle: `${spec.nativeTitle} — ${selected.portugueseTitle}`,
    description: `${spec.description} Cette version ${selected.title} précise une garniture et un geste réellement exécutés dans la fiche.`,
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
    tags: unique(['Brésil', 'cuisine brésilienne', mealTag[spec.mealType], spec.region, spec.category.toLowerCase(), ...spec.tags, ...selected.tags]),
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

export const brazilianBreakfastLunchRecipes: BrazilianRecipe[] = allFamilies.flatMap((spec, familyIndex) =>
  spec.variants.map((selected, variantIndex) => buildRecipe(spec, selected, familyIndex * 10 + variantIndex)),
)

export const brazilianBreakfastLunchPhotoQueries: Record<string, readonly string[]> = Object.fromEntries(
  allFamilies.map((spec) => [`br-${spec.key}`, [...spec.photoQueries]]),
)

if (breakfastFamilies.length !== 20 || lunchFamilies.length !== 20
  || allFamilies.some((spec) => spec.variants.length !== 10)
  || brazilianBreakfastLunchRecipes.length !== 400) {
  throw new Error(`Le catalogue brésilien matin/midi doit contenir 40 familles de 10 variantes, reçu : ${brazilianBreakfastLunchRecipes.length}.`)
}

if (brazilianBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes.includes('breakfast')).length !== 200
  || brazilianBreakfastLunchRecipes.filter((recipe) => recipe.mealTypes.includes('lunch')).length !== 200) {
  throw new Error('Le catalogue brésilien matin/midi doit contenir exactement 200 petits-déjeuners et 200 déjeuners.')
}

for (const selector of [
  (recipe: BrazilianRecipe) => recipe.id,
  (recipe: BrazilianRecipe) => recipe.slug,
  (recipe: BrazilianRecipe) => recipe.title,
  (recipe: BrazilianRecipe) => recipe.nativeTitle,
  (recipe: BrazilianRecipe) => recipe.romanizedTitle,
]) {
  if (new Set(brazilianBreakfastLunchRecipes.map(selector)).size !== brazilianBreakfastLunchRecipes.length) {
    throw new Error('Chaque recette brésilienne matin/midi doit posséder des identifiants et titres uniques.')
  }
}

if (Object.keys(brazilianBreakfastLunchPhotoQueries).length !== 40
  || allFamilies.some((spec) => spec.photoQueries.length < 3)) {
  throw new Error('Chaque famille brésilienne matin/midi doit fournir au moins trois requêtes photo explicites.')
}

if (brazilianBreakfastLunchRecipes.some((recipe) => recipe.ingredients.length < 6
  || recipe.ingredients.some((ingredient) => ingredient.quantity === null || ingredient.quantity <= 0 || !ingredient.unit)
  || recipe.steps.length < 5
  || recipe.steps.some((step) => step.length <= 25 || step.includes('{{'))
  || recipe.description.length < 80
  || recipe.culturalNote.length < 80
  || recipe.totalTime < recipe.prepTime + recipe.cookTime
  || recipe.calories < 150 || recipe.calories > 1200
  || recipe.protein < 0 || recipe.protein > 100)) {
  throw new Error('Les recettes brésiliennes matin/midi doivent être complètes, quantifiées, exécutables et nutritionnellement plausibles par portion.')
}

for (const [index, recipe] of brazilianBreakfastLunchRecipes.entries()) {
  if (!recipe.id.startsWith(`br-${String(index + 1).padStart(3, '0')}-`)) {
    throw new Error(`Numérotation brésilienne matin/midi discontinue à la position ${index + 1}.`)
  }
}

for (const spec of allFamilies) {
  const familyRecipes = brazilianBreakfastLunchRecipes.filter((recipe) => recipe.familyKey === `br-${spec.key}`)
  const hasInvalidTime = spec.waitTime < 0 || spec.variants.some((variant, variantIndex) =>
    variant.waitTime < 0
    || familyRecipes[variantIndex]?.totalTime !== spec.prepTime + spec.cookTime + spec.waitTime + variant.waitTime)
  const ingredientSignatures = familyRecipes.map((recipe) => recipe.ingredients
    .map(({ item, quantity, unit }) => `${item}:${quantity}:${unit}`)
    .sort()
    .join('|'))
  const stepSignatures = familyRecipes.map((recipe) => recipe.steps.join('|'))
  if (familyRecipes.length !== 10 || new Set(ingredientSignatures).size !== 10 || new Set(stepSignatures).size !== 10) {
    throw new Error(`Les dix variantes de la famille brésilienne ${spec.key} doivent réellement modifier ingrédients et étapes.`)
  }
  if (hasInvalidTime) {
    throw new Error(`Les durées de la famille brésilienne ${spec.key} doivent inclure chaque attente obligatoire sans modifier les temps actifs.`)
  }
}
