import type { Budget, Difficulty, Ingredient, Recipe, Season } from '../types'

export type IsraeliDinnerRecipe = Omit<Recipe, 'country'> & { country: 'IL' }

type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
type CookingMode = 'soup' | 'stew' | 'bake' | 'grill' | 'skillet' | 'stuffed' | 'rice' | 'fried' | 'plate'
type IngredientInput = readonly [item: string, quantity: number, unit?: string, note?: string]
type VariantInput = readonly [
  key: string,
  label: string,
  nativeLabel: string,
  romanizedLabel: string,
  item: string,
  quantity: number,
  unit: string,
  preparation?: string,
  cookTime?: number,
  waitTime?: number,
]

interface IsraeliDinnerVariant {
  key: string
  label: string
  nativeLabel: string
  romanizedLabel: string
  ingredient: Ingredient
  preparation?: string
  cookTime?: number
  waitTime?: number
}

interface IsraeliDinnerFamily {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  region: string
  style: string
  role?: Recipe['role']
  category: string
  description: string
  culturalNote: string
  baseIngredients: Ingredient[]
  variants: readonly IsraeliDinnerVariant[]
  baseSteps: readonly [string, string]
  finishSteps: readonly [string, string, string]
  mode: CookingMode
  prepTime: number
  cookTime: number
  waitTime?: number
  difficulty: Difficulty
  budget: Budget
  season: Season
  baseCalories: number
  baseProtein: number
  familyScore: number
  batchable: boolean
  leftoverFriendly: boolean
  tip: string
  storage: string
  emoji: string
  palette: [string, string]
}

const ingredient = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
})

const ingredients = (...values: IngredientInput[]): Ingredient[] =>
  values.map(([item, quantity, unit, note]) => ingredient(item, quantity, unit, note))

const variants = (...values: VariantInput[]): IsraeliDinnerVariant[] =>
  values.map(([key, label, nativeLabel, romanizedLabel, item, quantity, unit, preparation, cookTime, waitTime]) => ({
    key,
    label,
    nativeLabel,
    romanizedLabel,
    ingredient: ingredient(item, quantity, unit),
    ...(preparation ? { preparation } : {}),
    ...(cookTime ? { cookTime } : {}),
    ...(waitTime ? { waitTime } : {}),
  }))

const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const meatPattern = /(?<!\p{L})(?:bœuf|boeuf|veau|poulet|dinde|canard|cailles?|agneau|mouton|oie|viande|foie|foies|cœur|cœurs|coeur|coeurs|gésier|gésiers|shawarma)(?!\p{L})/iu
const poultryPattern = /(?<!\p{L})(?:poulet|dinde|canard|cailles?|oie)(?!\p{L})/iu
const groundMeatPattern = /haché|hachée|hachés|hachées|farce de|boulettes?|kebabs?/iu
const fishPattern = /(?<!\p{L})(?:poissons?|saumon|cabillaud|dorade|bar|mérou|merou|tilapia|mulet|thon|sériole|seriole|maquereau|sardines?|lotte)(?!\p{L})/iu
const eggPattern = /(?<!\p{L})(?:œufs?|oeufs?)(?!\p{L})/iu
const dairyPattern = /(?<!\p{L})(?:beurre|lait|crème|creme|yaourt|feta|labneh|halloumi|fromages?)(?!\p{L})/iu
const legumePattern = /(?<!\p{L})(?:haricots?|lentilles?|pois chiches|pois cassés|pois casses|fèves?|feves?|niébé|niebe)(?!\p{L})/iu

const inferDiet = (values: readonly Ingredient[]): DietLevel => {
  const text = values.map(({ item }) => item).join(' ')
  if (meatPattern.test(text)) return 'omnivore'
  if (fishPattern.test(text)) return 'pescetarian'
  if (eggPattern.test(text) || dairyPattern.test(text)) return 'vegetarian'
  return 'vegan'
}

const dietaryLabels = (level: DietLevel): string[] => {
  if (level === 'vegan') return ['Végétalien', 'Végétarien', 'Pescétarien']
  if (level === 'vegetarian') return ['Végétarien', 'Pescétarien']
  if (level === 'pescetarian') return ['Pescétarien']
  return ['Omnivore']
}

const inferAllergens = (values: readonly Ingredient[]): string[] => {
  const text = values.map(({ item }) => item).join(' ')
  const allergens: string[] = []
  if (/(?<!\p{L})(?:blé|ble|chapelure|pitas?|pains? taboon|pains? plats?|laffas?|pain challah|ptitim|boulgour|freekeh|orge|seitan)(?!\p{L})/iu.test(text)) allergens.push('Gluten')
  if (eggPattern.test(text)) allergens.push('Œuf')
  if (dairyPattern.test(text)) allergens.push('Lait')
  if (fishPattern.test(text)) allergens.push('Poisson')
  if (/(?<!\p{L})(?:tahini|tahina|sésame|sesame)(?!\p{L})/iu.test(text)) allergens.push('Sésame')
  if (/(?<!\p{L})(?:amandes?|noix|pistaches?|pignons?)(?!\p{L})/iu.test(text)) allergens.push('Fruits à coque')
  if (/(?<!\p{L})(?:soja|tofu)(?!\p{L})/iu.test(text)) allergens.push('Soja')
  if (/(?<!\p{L})(?:moutarde)(?!\p{L})/iu.test(text)) allergens.push('Moutarde')
  if (/(?<!\p{L})(?:céleri|celeri)(?!\p{L})/iu.test(text)) allergens.push('Céleri')
  return allergens
}

const nutritionFor = (item: string): readonly [number, number] => {
  if (meatPattern.test(item)) return [250, 29]
  if (fishPattern.test(item)) return [180, 25]
  if (eggPattern.test(item)) return [150, 13]
  if (dairyPattern.test(item)) return [190, 12]
  if (/tofu|soja|seitan/iu.test(item)) return [145, 16]
  if (legumePattern.test(item)) return [145, 10]
  if (/champignons?|pleurotes?|portobello/iu.test(item)) return [70, 6]
  return [105, 5]
}

const slugify = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/œ/g, 'oe')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

const fillMain = (value: string, mainIngredient: string): string =>
  value.replaceAll('{main}', `la garniture « ${mainIngredient} »`)

const prepareVariant = (family: IsraeliDinnerFamily, selected: IsraeliDinnerVariant): string => {
  if (selected.preparation) return selected.preparation
  const item = selected.ingredient.item
  if (family.key === 'falafel-houmous') {
    return `Égoutter parfaitement la ou les légumineuses trempées de « ${item} ». Préparer séparément tout légume ou aromate associé et ne réunir les éléments qu’au hachage cru des falafels.`
  }
  if (family.key === 'mujaddara') {
    return `Trier les deux composants de ${item}, les rincer séparément puis ajuster leur ordre d’ajout selon leur temps de cuisson sans les cuire à l’avance.`
  }
  if (family.key === 'hamin' && legumePattern.test(item)) {
    return `Égoutter et rincer ${item} après son trempage, éliminer tout grain abîmé puis le réserver cru pour qu’il supporte la très longue cuisson du hamin.`
  }
  if (poultryPattern.test(item)) {
    return `Parer ${item} sur une planche réservée au cru, diviser en portions régulières puis conserver à moins de 4 °C jusqu’à la cuisson complète.`
  }
  if (meatPattern.test(item)) {
    return `Parer et tailler ${item} en portions régulières avec des ustensiles réservés au cru, puis garder au réfrigérateur jusqu’à la cuisson.`
  }
  if (fishPattern.test(item)) {
    return `Retirer les arêtes de ${item}, éponger délicatement les portions puis les conserver couvertes au froid jusqu’au moment précis de les cuire.`
  }
  if (eggPattern.test(item)) {
    return `Casser les œufs un à un dans un bol propre; préparer séparément les autres éléments de « ${item} » puis garder le tout au froid jusqu’à l’incorporation.`
  }
  if (/\b(?:tofu|seitan)\b/iu.test(item) && !/\bet\b/iu.test(item)) {
    return `Éponger et portionner régulièrement ${item}, puis réserver couvert jusqu’à l’étape de cuisson ou d’assemblage.`
  }
  if (dairyPattern.test(item)) {
    return `Égoutter ${item} si nécessaire, portionner sans écraser puis conserver au froid jusqu’au moment de l’ajout.`
  }
  if (/\bet\b/iu.test(item)) {
    return `Préparer séparément chaque composant de « ${item} » selon sa nature, puis les réserver en portions régulières jusqu’à l’assemblage.`
  }
  if (/rôti|rôtie|rôties|précuit|vapeur|poêlé|cuits?|tombés?|grillé|grillée|grillés|grillées|émietté|hachés?.*\bégoutt/iu.test(item)) {
    return `Égoutter ou éponger ${item} si nécessaire, répartir en portions régulières puis réserver couvert sans recuire avant l’assemblage.`
  }
  if (legumePattern.test(item)) {
    return `Rincer soigneusement ${item}, égoutter puis précuire à petit frémissement jusqu’à tendreté avant de réserver avec un peu de liquide de cuisson.`
  }
  return `Parer ${item}, retirer les parties abîmées puis tailler en portions adaptées; réserver séparément jusqu’à l’étape de cuisson ou d’assemblage.`
}

const safetyNote = (family: IsraeliDinnerFamily, item: string): string => {
  if (poultryPattern.test(item)) return ' Vérifier 74 °C au centre de la volaille avant le service.'
  if (fishPattern.test(item)) return ' Le poisson doit être opaque et se détacher en lamelles, sans zone translucide.'
  if (meatPattern.test(item) && groundMeatPattern.test(item)) return ' Vérifier au moins 71 °C au centre de toute farce ou viande hachée.'
  if (meatPattern.test(item)) return ' Poursuivre jusqu’à cuisson sûre et homogène à cœur sans réutiliser les ustensiles du cru.'
  if (eggPattern.test(item)) return ' Cuire jusqu’à ce que les blancs soient pris; employer des œufs pasteurisés si le jaune reste coulant.'
  if (family.mode === 'plate') return ' Maintenir les éléments chauds au-dessus de 60 °C et les crudités au froid jusqu’au dressage.'
  return ' Vérifier que le plat est fumant à cœur et que les céréales, légumes ou légumineuses sont parfaitement tendres.'
}

const families: readonly IsraeliDinnerFamily[] = [
  {
    key: 'meorav-yerushalmi', title: 'Me’orav Yerushalmi', nativeTitle: 'מעורב ירושלמי', romanizedTitle: 'Me’orav Yerushalmi',
    region: 'Jérusalem', style: 'Grillade hachée aux épices et aux oignons', category: 'Grillades de Jérusalem',
    description: 'Une garniture taillée finement est saisie avec beaucoup d’oignon, cumin, coriandre et curcuma, puis servie brûlante avec pita, tahini et pickles.',
    culturalNote: 'Le me’orav Yerushalmi est étroitement associé aux échoppes de Jérusalem depuis la seconde moitié du XXe siècle; les récits sur sa création et le mélange exact d’abats varient selon les maisons.',
    baseIngredients: ingredients(['oignons émincés', 420, 'g'], ['huile d’olive', 45, 'ml'], ['cumin moulu', 8, 'g'], ['coriandre moulue', 7, 'g'], ['curcuma moulu', 4, 'g'], ['poivre noir', 4, 'g'], ['pitas de blé', 4, 'pièces'], ['tahini au sésame', 120, 'g'], ['pickles de concombre', 180, 'g'], ['sel fin', 8, 'g']),
    variants: variants(
      ['classique', 'au mélange d’abats de volaille', 'בתערובת חלקי פנים', 'be-ta’arovet helkei pnim', 'foies, cœurs et gésiers de poulet', 720, 'g'],
      ['foies', 'aux foies de poulet', 'בכבד עוף', 'be-kaved of', 'foies de poulet', 700, 'g'],
      ['coeurs', 'aux cœurs de poulet', 'בלבבות עוף', 'be-levavot of', 'cœurs de poulet', 700, 'g'],
      ['gesiers', 'aux gésiers de poulet', 'בקורקבני עוף', 'be-korkevanei of', 'gésiers de poulet', 720, 'g'],
      ['poulet', 'au poulet', 'בעוף', 'be-of', 'hauts de cuisse de poulet', 720, 'g'],
      ['dinde', 'à la dinde', 'בהודו', 'be-hodu', 'cuisse de dinde désossée', 720, 'g'],
      ['agneau', 'à l’agneau', 'בטלה', 'be-tale', 'épaule d’agneau', 700, 'g'],
      ['portobello', 'aux portobellos', 'בפטריות פורטובלו', 'be-pitriyot portobello', 'champignons portobello', 760, 'g'],
      ['tofu', 'au tofu ferme', 'בטופו', 'be-tofu', 'tofu ferme', 720, 'g'],
      ['seitan', 'au seitan épicé', 'בסייטן מתובל', 'be-seitan metubal', 'seitan épicé', 700, 'g'],
    ),
    baseSteps: ['Mélanger cumin, coriandre, curcuma, poivre et sel, puis préparer pita, tahini et pickles à l’écart de la zone réservée aux aliments crus.', 'Chauffer une large plaque ou poêle en fonte, ajouter l’huile et faire tomber les oignons jusqu’à coloration brune sur leurs arêtes sans les brûler.'],
    finishSteps: ['Ajouter {main} en une seule couche, saupoudrer le mélange d’épices et saisir par petites quantités pour conserver une chaleur vive.', 'Réunir oignons et garniture, remuer deux minutes afin d’enrober chaque morceau et rectifier le sel seulement après réduction des sucs.', 'Réchauffer les pitas, répartir la grillade avec tahini et pickles puis servir immédiatement pour conserver les bords croustillants.'],
    mode: 'grill', prepTime: 30, cookTime: 28, difficulty: 'Facile', budget: 'Moyen', season: 'Toute l’année', baseCalories: 350, baseProtein: 12, familyScore: 4.8, batchable: false, leftoverFriendly: true,
    tip: 'Une poêle très large évite que les ingrédients rendent leur eau et permet la coloration caractéristique du plat.', storage: 'Réfrigérer la grillade seule sous deux heures, la garder deux jours et la réchauffer une fois à feu vif jusqu’à cœur fumant.', emoji: '🔥', palette: ['#8A4328', '#E6A54F'],
  },
  {
    key: 'schnitzel-poulet', title: 'Schnitzel à l’israélienne', nativeTitle: 'שניצל ישראלי', romanizedTitle: 'Shnitsel Yisre’eli',
    region: 'Foyers et cantines dans tout Israël', style: 'Escalope fine panée au sésame', category: 'Schnitzels et panures',
    description: 'Une escalope très fine reçoit une panure dorée au sésame et au paprika avant une cuisson rapide, accompagnée de salade hachée et de citron.',
    culturalNote: 'Le schnitzel vient d’Europe centrale; les communautés ashkénazes l’ont adapté en Israël, où le poulet et la dinde ont souvent remplacé le veau et où la chapelure est volontiers relevée.',
    baseIngredients: ingredients(['farine de blé', 160, 'g'], ['œufs', 3, 'pièces'], ['chapelure de blé', 260, 'g'], ['graines de sésame', 45, 'g'], ['paprika doux', 8, 'g'], ['huile de tournesol', 150, 'ml'], ['citrons', 2, 'pièces'], ['concombres', 280, 'g'], ['tomates', 320, 'g'], ['persil plat', 22, 'g'], ['sel fin', 9, 'g']),
    variants: variants(
      ['poulet', 'au blanc de poulet', 'מחזה עוף', 'me-hazeh of', 'blancs de poulet', 720, 'g'],
      ['cuisse', 'à la cuisse de poulet', 'מפרגית', 'mi-pargit', 'hauts de cuisse de poulet désossés', 740, 'g'],
      ['dinde', 'à la dinde', 'מהודו', 'me-hodu', 'escalopes de dinde', 720, 'g'],
      ['veau', 'au veau', 'מעגל', 'me-egel', 'escalopes de veau', 700, 'g'],
      ['cabillaud', 'au cabillaud', 'מדג בקלה', 'mi-dag bakala', 'filets de cabillaud', 720, 'g'],
      ['aubergine', 'à l’aubergine', 'מחציל', 'me-hatsil', 'aubergines en longues tranches', 760, 'g'],
      ['chou-fleur', 'au chou-fleur', 'מכרובית', 'mi-kruvit', 'tranches de chou-fleur précuites', 760, 'g'],
      ['portobello', 'aux portobellos', 'מפטריות פורטובלו', 'mi-pitriyot portobello', 'grands chapeaux de portobello', 720, 'g'],
      ['tofu', 'au tofu', 'מטופו', 'mi-tofu', 'tranches de tofu ferme', 720, 'g'],
      ['seitan', 'au seitan', 'מסייטן', 'mi-seitan', 'escalopes de seitan', 700, 'g'],
    ),
    baseSteps: ['Préparer trois plats avec farine, œufs battus et mélange de chapelure, sésame, paprika et sel, puis hacher concombre, tomate et persil pour la salade.', 'Aplatir ou tailler la garniture choisie à une épaisseur régulière inférieure à un centimètre, puis l’éponger afin que la panure adhère.'],
    finishSteps: ['Passer {main} successivement dans farine, œuf et chapelure sans tasser, puis déposer les pièces sur une grille pendant cinq minutes.', 'Cuire par petites séries dans l’huile chaude en retournant une fois, jusqu’à panure dorée et centre entièrement cuit.', 'Égoutter sur grille plutôt que sur papier, assaisonner aussitôt et servir avec salade hachée et quartiers de citron.'],
    mode: 'fried', prepTime: 30, cookTime: 24, waitTime: 5, difficulty: 'Facile', budget: 'Petit', season: 'Toute l’année', baseCalories: 390, baseProtein: 14, familyScore: 4.8, batchable: false, leftoverFriendly: true,
    tip: 'Le court repos après panure forme une enveloppe plus stable qui se détache moins pendant la friture.', storage: 'Réfrigérer deux jours, puis réchauffer une seule fois sur grille au four à 190 °C jusqu’à centre brûlant.', emoji: '🍋', palette: ['#C78A2F', '#E8D07A'],
  },
  {
    key: 'ptitim', title: 'Ptitim en casserole', nativeTitle: 'פתיתים בסיר', romanizedTitle: 'Ptitim ba-sir',
    region: 'Cuisine domestique israélienne', style: 'Petites pâtes de blé grillées en plat complet', category: 'Plats de ptitim',
    description: 'Les ptitim sont légèrement grillés avant d’absorber un bouillon tomaté avec légumes et aromates, donnant un plat de semaine souple mais non collant.',
    culturalNote: 'Les ptitim ont été développés en Israël au début des années 1950 comme produit de blé de substitution durant une période de rationnement; hors du pays, ils sont parfois appelés à tort « couscous israélien ».',
    baseIngredients: ingredients(['ptitim de blé', 420, 'g'], ['oignons', 180, 'g'], ['carottes', 180, 'g'], ['courgettes', 260, 'g'], ['tomates concassées', 320, 'g'], ['bouillon de légumes', 900, 'ml'], ['huile d’olive', 40, 'ml'], ['paprika doux', 7, 'g'], ['persil plat', 22, 'g'], ['sel fin', 8, 'g'], ['poivre noir', 3, 'g']),
    variants: variants(
      ['poulet', 'au poulet', 'עם עוף', 'im of', 'hauts de cuisse de poulet', 650, 'g'],
      ['dinde', 'à la dinde', 'עם הודו', 'im hodu', 'cuisse de dinde en dés', 650, 'g'],
      ['boeuf', 'aux boulettes de bœuf', 'עם קציצות בקר', 'im ktsitsot bakar', 'boulettes de bœuf haché', 640, 'g'],
      ['saumon', 'au saumon', 'עם סלמון', 'im salmon', 'filet de saumon en cubes', 620, 'g'],
      ['pois-chiches', 'aux pois chiches', 'עם חומוס', 'im humus', 'pois chiches cuits', 560, 'g'],
      ['lentilles', 'aux lentilles vertes', 'עם עדשים ירוקות', 'im adashim yerukot', 'lentilles vertes cuites', 540, 'g'],
      ['champignons', 'aux champignons', 'עם פטריות', 'im pitriyot', 'champignons bruns', 600, 'g'],
      ['chou-fleur', 'au chou-fleur rôti', 'עם כרובית צלויה', 'im kruvit tseluya', 'fleurettes de chou-fleur rôties', 620, 'g'],
      ['aubergine', 'à l’aubergine', 'עם חציל', 'im hatsil', 'aubergines en dés', 620, 'g'],
      ['tofu', 'au tofu fumé', 'עם טופו מעושן', 'im tofu me’ushan', 'tofu fumé', 560, 'g'],
    ),
    baseSteps: ['Faire suer oignons et carottes dans l’huile, ajouter courgettes, paprika et poivre puis cuire jusqu’à légère coloration des légumes.', 'Verser les ptitim secs et les remuer trois minutes afin de les nacrer, puis ajouter tomates et bouillon chaud en grattant le fond.'],
    finishSteps: ['Incorporer {main}, couvrir et cuire à petit frémissement en remuant une fois à mi-cuisson pour éviter que les pâtes n’attachent.', 'Couper le feu lorsque le liquide est absorbé, vérifier le sel puis laisser reposer dix minutes à couvert pour finir l’hydratation.', 'Aérer délicatement à la fourchette, ajouter le persil et servir dans des assiettes chaudes avec une part égale de garniture.'],
    mode: 'rice', prepTime: 22, cookTime: 32, waitTime: 10, difficulty: 'Très facile', budget: 'Petit', season: 'Toute l’année', baseCalories: 400, baseProtein: 13, familyScore: 4.7, batchable: true, leftoverFriendly: true,
    tip: 'Griller brièvement les ptitim développe leur goût et les aide à rester séparés après absorption du bouillon.', storage: 'Refroidir en récipient peu profond, conserver deux jours au réfrigérateur et réchauffer une seule fois avec un trait d’eau.', emoji: '🍲', palette: ['#B87732', '#E7B95F'],
  },
  {
    key: 'kubeh-hamusta', title: 'Soupe kubeh hamusta', nativeTitle: 'מרק קובה חמוסטה', romanizedTitle: 'Marak kubeh hamusta',
    region: 'Jérusalem et traditions juives kurdes et irakiennes', style: 'Bouillon citronné aux boulettes de semoule', role: 'Soupe', category: 'Soupes de kubeh',
    description: 'Des boulettes de semoule farcies mijotent dans un bouillon vert acidulé au citron, aux blettes et aux herbes, servi comme repas complet du soir.',
    culturalNote: 'La kubeh hamusta est issue des traditions culinaires kurdes et irakiennes transmises par des familles juives installées en Israël; Jérusalem en est devenue un important lieu de transmission sans effacer ces origines.',
    baseIngredients: ingredients(['semoule de blé fine', 420, 'g'], ['eau tiède', 250, 'ml'], ['blettes', 520, 'g'], ['courgettes', 340, 'g'], ['céleri branche', 160, 'g'], ['oignons', 180, 'g'], ['jus de citron', 110, 'ml'], ['huile d’olive', 35, 'ml'], ['menthe fraîche', 20, 'g'], ['bouillon de légumes', 1.5, 'l'], ['sel fin', 9, 'g']),
    variants: variants(
      ['boeuf', 'farcie au bœuf', 'במילוי בקר', 'be-milui bakar', 'bœuf haché', 520, 'g'],
      ['agneau', 'farcie à l’agneau', 'במילוי טלה', 'be-milui tale', 'agneau haché', 520, 'g'],
      ['poulet', 'farcie au poulet', 'במילוי עוף', 'be-milui of', 'poulet haché', 520, 'g'],
      ['dinde', 'farcie à la dinde', 'במילוי הודו', 'be-milui hodu', 'dinde hachée', 520, 'g'],
      ['poisson', 'farcie au poisson', 'במילוי דג', 'be-milui dag', 'filet de cabillaud haché', 520, 'g'],
      ['champignons', 'farcie aux champignons', 'במילוי פטריות', 'be-milui pitriyot', 'champignons bruns hachés', 540, 'g'],
      ['lentilles', 'farcie aux lentilles', 'במילוי עדשים', 'be-milui adashim', 'lentilles brunes cuites écrasées', 520, 'g'],
      ['pois-chiches', 'farcie aux pois chiches', 'במילוי חומוס', 'be-milui humus', 'pois chiches cuits écrasés', 520, 'g'],
      ['courge', 'farcie à la courge', 'במילוי דלעת', 'be-milui dla’at', 'courge rôtie écrasée', 540, 'g'],
      ['epinards', 'farcie aux épinards', 'במילוי תרד', 'be-milui tered', 'épinards cuits hachés', 520, 'g'],
    ),
    baseSteps: ['Mélanger semoule, eau et une pincée de sel, pétrir brièvement puis couvrir trente minutes pour obtenir une enveloppe souple et non friable.', 'Faire suer oignons et céleri dans l’huile, ajouter blettes, courgettes et bouillon puis laisser frémir quinze minutes avant d’ajouter le citron.'],
    finishSteps: ['Assaisonner {main}, enfermer de petites portions dans la pâte de semoule avec des mains humides puis vérifier soigneusement chaque soudure.', 'Glisser les kubeh dans le bouillon frémissant sans les entasser et cuire doucement jusqu’à enveloppe tendre et farce entièrement cuite.', 'Rectifier l’équilibre entre sel et citron, ajouter la menthe puis reposer dix minutes avant de servir cinq boulettes et du bouillon par personne.'],
    mode: 'soup', prepTime: 55, cookTime: 48, waitTime: 40, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Hiver', baseCalories: 360, baseProtein: 11, familyScore: 4.9, batchable: true, leftoverFriendly: true,
    tip: 'Une pâte reposée et des mains humides permettent d’étirer la semoule finement sans percer les boulettes.', storage: 'Réfrigérer soupe et kubeh ensemble jusqu’à deux jours, puis réchauffer une seule fois à très petit frémissement.', emoji: '🍋', palette: ['#54753A', '#C9B94F'],
  },
  {
    key: 'marak-teimani', title: 'Marak teimani', nativeTitle: 'מרק תימני', romanizedTitle: 'Marak teimani',
    region: 'Communautés juives yéménites en Israël', style: 'Soupe longuement mijotée au hawaïj', role: 'Soupe', category: 'Soupes yéménites',
    description: 'Un bouillon safrané par le curcuma mijote avec pommes de terre, tomate et hawaïj, puis se sert avec herbes fraîches et une sauce hilbe à part.',
    culturalNote: 'Le marak teimani appartient à la cuisine juive du Yémen, maintenue et transformée par les familles yéménites en Israël; ses mélanges de hawaïj et ses accompagnements varient selon les foyers.',
    baseIngredients: ingredients(['pommes de terre', 620, 'g'], ['tomates', 420, 'g'], ['oignons', 220, 'g'], ['carottes', 240, 'g'], ['bouillon de légumes', 1.6, 'l'], ['hawaïj pour soupe', 18, 'g'], ['curcuma moulu', 5, 'g'], ['coriandre fraîche', 28, 'g'], ['ail', 18, 'g'], ['huile d’olive', 35, 'ml'], ['hilbe au fenugrec', 120, 'g'], ['sel fin', 9, 'g']),
    variants: variants(
      ['boeuf', 'au jarret de bœuf', 'עם רגל בקר', 'im regel bakar', 'jarret de bœuf', 760, 'g'],
      ['poulet', 'au poulet', 'עם עוף', 'im of', 'cuisses de poulet', 760, 'g'],
      ['agneau', 'à l’agneau', 'עם טלה', 'im tale', 'épaule d’agneau', 740, 'g'],
      ['dinde', 'à la dinde', 'עם הודו', 'im hodu', 'cuisse de dinde', 760, 'g'],
      ['veau', 'au veau', 'עם עגל', 'im egel', 'jarret de veau', 740, 'g'],
      ['pois-chiches', 'aux pois chiches', 'עם חומוס', 'im humus', 'pois chiches cuits', 620, 'g'],
      ['haricots', 'aux haricots blancs', 'עם שעועית לבנה', 'im she’uit levana', 'haricots blancs cuits', 620, 'g'],
      ['lentilles', 'aux lentilles brunes', 'עם עדשים חומות', 'im adashim humot', 'lentilles brunes cuites', 600, 'g'],
      ['champignons', 'aux champignons', 'עם פטריות', 'im pitriyot', 'champignons bruns', 650, 'g'],
      ['seitan', 'au seitan', 'עם סייטן', 'im seitan', 'seitan en morceaux', 600, 'g'],
    ),
    baseSteps: ['Faire revenir oignons et ail dans l’huile, ajouter hawaïj et curcuma puis remuer trente secondes sans laisser les épices noircir.', 'Ajouter tomates, carottes, pommes de terre et bouillon, porter à frémissement puis écumer soigneusement la surface.'],
    finishSteps: ['Ajouter {main}, couvrir partiellement et cuire à frémissement calme jusqu’à garniture tendre et bouillon concentré.', 'Retirer les morceaux cuits si nécessaire, rectifier le sel puis remettre la garniture dans le bouillon pour la réchauffer uniformément.', 'Ajouter la coriandre juste avant le service et proposer le hilbe séparément afin que chacun règle son amertume et son piquant.'],
    mode: 'soup', prepTime: 28, cookTime: 90, waitTime: 10, difficulty: 'Facile', budget: 'Moyen', season: 'Hiver', baseCalories: 300, baseProtein: 10, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Le hawaïj doit parfumer l’huile très brièvement; une torréfaction excessive rendrait le curcuma et le fenugrec amers.', storage: 'Refroidir rapidement, garder trois jours au réfrigérateur et réchauffer une seule fois jusqu’au frémissement.', emoji: '🥣', palette: ['#B87928', '#D8C54B'],
  },
  {
    key: 'tbit-irakien', title: 'T’bit du shabbat', nativeTitle: 'טבית לשבת', romanizedTitle: 'T’bit le-Shabbat',
    region: 'Traditions juives irakiennes en Israël', style: 'Riz épicé cuit très lentement', category: 'Plats juifs irakiens',
    description: 'Le riz parfumé à la cardamome, cannelle et baharat cuit très lentement avec tomate et garniture, jusqu’à former des bords caramélisés et un centre moelleux.',
    culturalNote: 'Le t’bit est un plat de shabbat de la communauté juive irakienne, traditionnellement préparé avec du poulet et gardé chaud toute la nuit; les versions végétales proposées ici sont des adaptations contemporaines clairement assumées.',
    baseIngredients: ingredients(['riz basmati', 520, 'g'], ['tomates concassées', 480, 'g'], ['oignons', 280, 'g'], ['ail', 20, 'g'], ['bouillon de légumes', 1.1, 'l'], ['huile d’olive', 50, 'ml'], ['baharat irakien', 14, 'g'], ['cardamome moulue', 3, 'g'], ['cannelle moulue', 3, 'g'], ['œufs en coquille lavée', 4, 'pièces'], ['sel fin', 10, 'g'], ['poivre noir', 4, 'g']),
    variants: variants(
      ['poulet-entier', 'au poulet entier', 'עם עוף שלם', 'im of shalem', 'poulet entier', 1.4, 'kg'],
      ['cuisses', 'aux cuisses de poulet', 'עם כרעי עוף', 'im kar’ei of', 'cuisses de poulet', 1.1, 'kg'],
      ['dinde', 'à la dinde', 'עם הודו', 'im hodu', 'cuisse de dinde désossée', 900, 'g'],
      ['agneau', 'à l’agneau', 'עם טלה', 'im tale', 'épaule d’agneau', 850, 'g'],
      ['boeuf', 'au bœuf', 'עם בקר', 'im bakar', 'paleron de bœuf', 850, 'g'],
      ['aubergine', 'à l’aubergine rôtie', 'עם חציל צלוי', 'im hatsil tsalui', 'aubergines rôties', 820, 'g'],
      ['champignons', 'aux portobellos', 'עם פטריות פורטובלו', 'im pitriyot portobello', 'champignons portobello', 780, 'g'],
      ['pois-chiches', 'aux pois chiches', 'עם חומוס', 'im humus', 'pois chiches cuits', 680, 'g'],
      ['lentilles', 'aux lentilles brunes', 'עם עדשים חומות', 'im adashim humot', 'lentilles brunes cuites', 660, 'g'],
      ['tofu', 'au tofu ferme', 'עם טופו', 'im tofu', 'tofu ferme', 700, 'g'],
    ),
    baseSteps: ['Rincer le riz jusqu’à eau presque claire, puis faire revenir oignons et ail dans l’huile avant d’ajouter baharat, cardamome et cannelle.', 'Ajouter tomates, riz et bouillon, mélanger soigneusement puis déposer les œufs en coquille sans les fissurer dans une cocotte épaisse.'],
    finishSteps: ['Enfouir {main} au centre du riz, porter brièvement à frémissement puis couvrir la cocotte de manière aussi étanche que possible.', 'Cuire une heure à 160 °C, abaisser à 105 °C et poursuivre six heures sans ouvrir, jusqu’à riz brun doré et garniture entièrement cuite.', 'Laisser reposer vingt minutes hors du four, écaler les œufs puis aérer le riz et répartir croûte, centre et garniture dans chaque assiette.'],
    mode: 'bake', prepTime: 35, cookTime: 420, waitTime: 20, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année', baseCalories: 440, baseProtein: 16, familyScore: 4.9, batchable: true, leftoverFriendly: true,
    tip: 'Une cocotte lourde et un couvercle bien ajusté permettent la longue cuisson sans dessécher les grains supérieurs.', storage: 'Refroidir en portions peu profondes sous deux heures, garder deux jours et réchauffer une seule fois jusqu’à cœur fumant.', emoji: '🍚', palette: ['#765035', '#C7954F'],
  },
  {
    key: 'hamin', title: 'Hamin de longue cuisson', nativeTitle: 'חמין', romanizedTitle: 'Hamin',
    region: 'Foyers juifs séfarades, mizrahis et ashkénazes en Israël', style: 'Ragoût de shabbat mijoté à basse température', category: 'Ragoûts de shabbat',
    description: 'Pommes de terre, céréales et légumineuses cuisent de longues heures dans une cocotte scellée, jusqu’à obtenir un jus sombre et des textures fondantes.',
    culturalNote: 'Hamin désigne une vaste famille juive de plats gardés chauds pour le shabbat; dafina, tcholent, skhina et autres formes ont des histoires communautaires distinctes que le terme israélien ne doit pas uniformiser.',
    baseIngredients: ingredients(['haricots blancs secs trempés', 320, 'g'], ['orge perlé', 220, 'g'], ['pommes de terre', 700, 'g'], ['oignons', 280, 'g'], ['ail', 20, 'g'], ['œufs en coquille lavée', 4, 'pièces'], ['paprika doux', 10, 'g'], ['cumin moulu', 6, 'g'], ['sirop de datte', 35, 'ml'], ['bouillon de légumes', 1.3, 'l'], ['huile d’olive', 40, 'ml'], ['sel fin', 10, 'g']),
    variants: variants(
      ['boeuf', 'au paleron de bœuf', 'עם בקר', 'im bakar', 'paleron de bœuf', 850, 'g'],
      ['jarret', 'au jarret de bœuf', 'עם שריר בקר', 'im shrir bakar', 'jarret de bœuf', 900, 'g'],
      ['agneau', 'à l’agneau', 'עם טלה', 'im tale', 'épaule d’agneau', 850, 'g'],
      ['poulet', 'au poulet', 'עם עוף', 'im of', 'cuisses de poulet', 900, 'g'],
      ['dinde', 'à la dinde', 'עם הודו', 'im hodu', 'cuisse de dinde', 900, 'g'],
      ['oie', 'à l’oie', 'עם אווז', 'im avaz', 'cuisses d’oie', 850, 'g'],
      ['pois-chiches', 'aux pois chiches', 'עם חומוס', 'im humus', 'pois chiches trempés', 520, 'g'],
      ['haricots-rouges', 'aux haricots rouges', 'עם שעועית אדומה', 'im she’uit aduma', 'haricots rouges trempés', 520, 'g'],
      ['champignons', 'aux champignons', 'עם פטריות', 'im pitriyot', 'champignons bruns', 700, 'g'],
      ['seitan', 'au seitan et aux noix', 'עם סייטן ואגוזים', 'im seitan ve-egozim', 'seitan et noix', 650, 'g'],
    ),
    baseSteps: ['Égoutter les haricots trempés et rincer l’orge, puis faire colorer les oignons dans l’huile avec paprika et cumin au fond d’une cocotte.', 'Disposer haricots, orge, pommes de terre, ail et œufs par couches, puis verser bouillon et sirop de datte sans dépasser les ingrédients.'],
    finishSteps: ['Déposer {main} au centre, porter dix minutes à frémissement puis compléter avec un peu d’eau chaude si la surface n’est pas juste affleurante.', 'Couvrir hermétiquement et cuire huit heures à 100 °C, en contrôlant une fois le niveau après quatre heures sans remuer les couches.', 'Laisser reposer vingt minutes, écaler les œufs et servir chaque composant séparément avec une cuillerée de jus brun.'],
    mode: 'stew', prepTime: 35, cookTime: 500, waitTime: 20, difficulty: 'Facile', budget: 'Petit', season: 'Hiver', baseCalories: 480, baseProtein: 17, familyScore: 4.9, batchable: true, leftoverFriendly: true,
    tip: 'Une feuille de papier cuisson posée directement sur les ingrédients réduit l’évaporation pendant cette très longue cuisson.', storage: 'Refroidir rapidement en plusieurs contenants, garder deux jours au réfrigérateur et réchauffer une seule fois à cœur.', emoji: '🫘', palette: ['#70402F', '#B87938'],
  },
  {
    key: 'chraime', title: 'Poisson chraime', nativeTitle: 'דג חריימה', romanizedTitle: 'Dag chraime',
    region: 'Traditions juives libyennes et tripolitaines en Israël', style: 'Poisson en sauce tomate très épicée', category: 'Poissons nord-africains',
    description: 'Des darnes de poisson cuisent doucement dans une sauce rouge dense à la tomate, l’ail, le paprika et le carvi, avec une acidité citronnée nette.',
    culturalNote: 'Le chraime est un plat de poisson des Juifs de Libye, particulièrement de Tripolitaine, transmis en Israël avec les migrations; son piquant et ses épices diffèrent selon les familles.',
    baseIngredients: ingredients(['tomates concassées', 700, 'g'], ['concentré de tomate', 70, 'g'], ['eau', 250, 'ml'], ['ail', 28, 'g'], ['huile d’olive', 60, 'ml'], ['paprika doux', 14, 'g'], ['paprika fort', 5, 'g'], ['carvi moulu', 5, 'g'], ['cumin moulu', 5, 'g'], ['jus de citron', 70, 'ml'], ['coriandre fraîche', 25, 'g'], ['piments rouges', 2, 'pièces'], ['sel fin', 8, 'g']),
    variants: variants(
      ['merou', 'au mérou', 'מלוקוס', 'mi-lokus', 'darnes de mérou', 850, 'g'],
      ['cabillaud', 'au cabillaud', 'מבקלה', 'mi-bakala', 'dos de cabillaud', 850, 'g'],
      ['dorade', 'à la dorade', 'מדניס', 'mi-denis', 'filets de dorade', 850, 'g'],
      ['bar', 'au bar', 'מלברק', 'mi-lavrak', 'filets de bar', 850, 'g'],
      ['mulet', 'au mulet', 'מבורי', 'mi-buri', 'darnes de mulet', 850, 'g'],
      ['tilapia', 'au tilapia', 'ממושט', 'mi-musht', 'filets de tilapia', 850, 'g'],
      ['thon', 'au thon frais', 'מטונה', 'mi-tuna', 'darnes de thon frais', 850, 'g'],
      ['saumon', 'au saumon', 'מסלמון', 'mi-salmon', 'filet de saumon', 850, 'g'],
      ['lotte', 'à la lotte', 'ממונקפיש', 'mi-monkfish', 'médaillons de lotte', 850, 'g'],
      ['maquereau', 'au maquereau', 'ממקרל', 'mi-makrel', 'filets de maquereau', 850, 'g'],
    ),
    baseSteps: ['Faire chauffer l’huile avec ail, paprika doux et fort, carvi et cumin pendant trente secondes, sans brûler l’ail ni les poudres.', 'Ajouter tomates, concentré, piments et 250 ml d’eau, puis laisser réduire vingt minutes jusqu’à sauce brillante et épaisse.'],
    finishSteps: ['Déposer {main} en une seule couche dans la sauce et napper chaque morceau sans remuer brutalement.', 'Couvrir et cuire à petit frémissement jusqu’à poisson juste cuit, puis ajouter citron et moitié de la coriandre.', 'Reposer cinq minutes hors du feu, parsemer de coriandre restante et servir avec assez de sauce pour chaque portion.'],
    mode: 'stew', prepTime: 25, cookTime: 35, waitTime: 5, difficulty: 'Facile', budget: 'Moyen', season: 'Toute l’année', baseCalories: 290, baseProtein: 8, familyScore: 4.9, batchable: true, leftoverFriendly: false,
    tip: 'Ajouter le citron en fin de cuisson préserve son parfum et évite de durcir la chair par une longue exposition à l’acidité.', storage: 'Réfrigérer sous deux heures, consommer dans la journée et réchauffer une seule fois à feu très doux.', emoji: '🐟', palette: ['#A32F23', '#E36A35'],
  },
  {
    key: 'dag-marokai', title: 'Dag marokai', nativeTitle: 'דג מרוקאי', romanizedTitle: 'Dag maroka’i',
    region: 'Traditions juives marocaines en Israël', style: 'Poisson aux poivrons, pois chiches et coriandre', category: 'Poissons marocains',
    description: 'Le poisson repose sur des poivrons, tomates et pois chiches parfumés à l’ail et au paprika, dans une sauce plus légère mais abondamment herbacée.',
    culturalNote: 'Ce « poisson marocain » renvoie aux cuisines juives du Maroc, elles-mêmes diverses selon villes et régions; en Israël, il est notamment associé au repas du vendredi soir sans résumer toute la cuisine marocaine.',
    baseIngredients: ingredients(['poivrons rouges', 420, 'g'], ['tomates', 620, 'g'], ['pois chiches cuits', 300, 'g'], ['eau', 250, 'ml'], ['ail', 30, 'g'], ['huile d’olive', 70, 'ml'], ['paprika doux', 14, 'g'], ['curcuma moulu', 4, 'g'], ['coriandre fraîche', 45, 'g'], ['piment rouge', 1, 'pièce'], ['citron confit', 80, 'g'], ['sel fin', 8, 'g']),
    variants: variants(
      ['dorade', 'à la dorade', 'מדניס', 'mi-denis', 'filets de dorade', 850, 'g'],
      ['bar', 'au bar', 'מלברק', 'mi-lavrak', 'filets de bar', 850, 'g'],
      ['merou', 'au mérou', 'מלוקוס', 'mi-lokus', 'darnes de mérou', 850, 'g'],
      ['mulet', 'au mulet', 'מבורי', 'mi-buri', 'darnes de mulet', 850, 'g'],
      ['tilapia', 'au tilapia', 'ממושט', 'mi-musht', 'filets de tilapia', 850, 'g'],
      ['cabillaud', 'au cabillaud', 'מבקלה', 'mi-bakala', 'dos de cabillaud', 850, 'g'],
      ['saumon', 'au saumon', 'מסלמון', 'mi-salmon', 'filet de saumon', 850, 'g'],
      ['thon', 'au thon frais', 'מטונה', 'mi-tuna', 'darnes de thon frais', 850, 'g'],
      ['seriole', 'à la sériole', 'מאינטיאס', 'me-intias', 'filets de sériole', 850, 'g'],
      ['sardines', 'aux sardines', 'מסרדינים', 'mi-sardinim', 'sardines fraîches vidées', 900, 'g'],
    ),
    baseSteps: ['Faire fondre poivrons, tomates, ail et piment dans la moitié de l’huile, puis ajouter paprika et curcuma sans les laisser attacher.', 'Ajouter pois chiches, citron confit, moitié de la coriandre et 250 ml d’eau, puis cuire quinze minutes à découvert.'],
    finishSteps: ['Poser {main} sur les légumes, arroser avec l’huile restante et napper délicatement de sauce.', 'Couvrir et cuire à feu doux jusqu’à chair opaque et sauce légèrement réduite, sans retourner les morceaux fragiles.', 'Goûter avant de saler à cause du citron confit, ajouter la coriandre restante et servir directement dans le plat de cuisson.'],
    mode: 'stew', prepTime: 28, cookTime: 38, waitTime: 5, difficulty: 'Facile', budget: 'Moyen', season: 'Toute l’année', baseCalories: 320, baseProtein: 12, familyScore: 4.8, batchable: true, leftoverFriendly: false,
    tip: 'Poser le poisson seulement après que les légumes ont rendu leur jus permet une cuisson courte et une chair intacte.', storage: 'Réfrigérer rapidement, consommer dans la journée et réchauffer une seule fois à petit feu jusqu’à cœur chaud.', emoji: '🌶️', palette: ['#A94728', '#D9A243'],
  },
  {
    key: 'gondi', title: 'Soupe de gondi', nativeTitle: 'מרק גונדי', romanizedTitle: 'Marak gondi',
    region: 'Communautés juives iraniennes en Israël', style: 'Boulettes à la farine de pois chiche dans un bouillon', role: 'Soupe', category: 'Cuisine juive iranienne',
    description: 'De grosses boulettes moelleuses à la farine de pois chiche et à la cardamome cuisent dans un bouillon doré avec pois chiches et herbes.',
    culturalNote: 'Le gondi est une spécialité juive iranienne, souvent servie le vendredi soir ou lors de fêtes; sa présence en Israël vient des familles iraniennes qui en maintiennent les recettes et les noms.',
    baseIngredients: ingredients(['farine de pois chiche', 320, 'g'], ['oignons râpés', 260, 'g'], ['pois chiches cuits', 320, 'g'], ['bouillon de légumes', 1.6, 'l'], ['huile d’olive', 45, 'ml'], ['cardamome moulue', 4, 'g'], ['curcuma moulu', 4, 'g'], ['cumin moulu', 5, 'g'], ['persil plat', 28, 'g'], ['coriandre fraîche', 22, 'g'], ['jus de citron', 50, 'ml'], ['sel fin', 9, 'g']),
    variants: variants(
      ['poulet', 'au poulet', 'מעוף', 'me-of', 'poulet haché', 560, 'g'],
      ['dinde', 'à la dinde', 'מהודו', 'me-hodu', 'dinde hachée', 560, 'g'],
      ['boeuf', 'au bœuf', 'מבקר', 'mi-bakar', 'bœuf haché', 560, 'g'],
      ['agneau', 'à l’agneau', 'מטלה', 'mi-tale', 'agneau haché', 560, 'g'],
      ['poisson', 'au poisson blanc', 'מדג לבן', 'mi-dag lavan', 'cabillaud haché', 560, 'g'],
      ['champignons', 'aux champignons', 'מפטריות', 'mi-pitriyot', 'champignons hachés et égouttés', 580, 'g'],
      ['lentilles', 'aux lentilles', 'מעדשים', 'me-adashim', 'lentilles brunes écrasées', 560, 'g'],
      ['tofu', 'au tofu', 'מטופו', 'mi-tofu', 'tofu ferme émietté', 560, 'g'],
      ['epinards', 'aux épinards et noix', 'מתרד ואגוזים', 'mi-tered ve-egozim', 'épinards hachés et noix', 560, 'g'],
      ['courge', 'à la courge et aux herbes', 'מדלעת ועשבים', 'mi-dla’at ve-asavim', 'courge rôtie aux herbes', 580, 'g'],
    ),
    baseSteps: ['Presser les oignons râpés, les mélanger à la farine de pois chiche, l’huile, cardamome, cumin et moitié des herbes, puis laisser reposer trente minutes.', 'Porter le bouillon à frémissement avec curcuma et pois chiches, puis régler le feu pour maintenir seulement de petites bulles.'],
    finishSteps: ['Incorporer {main} à la pâte, assaisonner puis façonner douze boulettes souples avec les mains mouillées sans les compacter.', 'Déposer les gondi dans le bouillon, couvrir partiellement et cuire sans forte ébullition jusqu’à centre ferme et entièrement cuit.', 'Ajouter citron et herbes restantes, laisser reposer dix minutes puis servir trois boulettes et beaucoup de bouillon par personne.'],
    mode: 'soup', prepTime: 45, cookTime: 48, waitTime: 40, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Hiver', baseCalories: 340, baseProtein: 16, familyScore: 4.9, batchable: true, leftoverFriendly: true,
    tip: 'Le repos hydrate la farine de pois chiche; une pâte encore souple donne des gondi légers plutôt que denses.', storage: 'Réfrigérer dans le bouillon jusqu’à deux jours et réchauffer une seule fois à frémissement très doux.', emoji: '🧆', palette: ['#B28B3F', '#D8C873'],
  },
  {
    key: 'sofrito-yerushalmi', title: 'Sofrito de Jérusalem', nativeTitle: 'סופריטו ירושלמי', romanizedTitle: 'Sofrito Yerushalmi',
    region: 'Jérusalem et cuisines séfarades', style: 'Braisé de pommes de terre très dorées', category: 'Braisés séfarades',
    description: 'Pommes de terre et garniture sont d’abord vivement dorées, puis braisent avec très peu de liquide pour concentrer les sucs et garder des arêtes caramélisées.',
    culturalNote: 'Sofrito est un terme ibérique et méditerranéen aux usages multiples; dans des foyers séfarades de Jérusalem, il désigne notamment cette méthode de brunissage puis de braisage, non une invention isolée de la ville.',
    baseIngredients: ingredients(['pommes de terre', 900, 'g'], ['oignons', 280, 'g'], ['ail', 18, 'g'], ['huile d’olive', 70, 'ml'], ['bouillon de légumes', 420, 'ml'], ['curcuma moulu', 4, 'g'], ['paprika doux', 7, 'g'], ['jus de citron', 45, 'ml'], ['persil plat', 25, 'g'], ['sel fin', 9, 'g'], ['poivre noir', 4, 'g']),
    variants: variants(
      ['poulet', 'au poulet', 'עם עוף', 'im of', 'cuisses de poulet', 850, 'g'],
      ['dinde', 'à la dinde', 'עם הודו', 'im hodu', 'cuisse de dinde', 820, 'g'],
      ['boeuf', 'au bœuf', 'עם בקר', 'im bakar', 'paleron de bœuf', 820, 'g'],
      ['veau', 'au veau', 'עם עגל', 'im egel', 'épaule de veau', 820, 'g'],
      ['agneau', 'à l’agneau', 'עם טלה', 'im tale', 'épaule d’agneau', 820, 'g'],
      ['poisson', 'au poisson blanc', 'עם דג לבן', 'im dag lavan', 'filets de cabillaud', 760, 'g'],
      ['champignons', 'aux portobellos', 'עם פטריות פורטובלו', 'im pitriyot portobello', 'champignons portobello', 760, 'g'],
      ['artichauts', 'aux fonds d’artichaut', 'עם תחתיות ארטישוק', 'im takhtiyot artishok', 'fonds d’artichaut', 760, 'g'],
      ['pois-chiches', 'aux pois chiches', 'עם חומוס', 'im humus', 'pois chiches cuits', 620, 'g'],
      ['seitan', 'au seitan', 'עם סייטן', 'im seitan', 'seitan en gros morceaux', 650, 'g'],
    ),
    baseSteps: ['Couper les pommes de terre en gros quartiers, les sécher puis les faire dorer dans la moitié de l’huile sur toutes leurs faces avant de les réserver.', 'Faire brunir oignons et ail dans la même cocotte, ajouter curcuma, paprika et poivre puis déglacer avec un tiers du bouillon.'],
    finishSteps: ['Colorer {main} séparément, la replacer dans la cocotte avec les pommes de terre et mouiller avec le bouillon restant sans tout recouvrir.', 'Couvrir et braiser doucement jusqu’à garniture cuite et pommes de terre fondantes, puis découvrir pour réduire le jus en glaçage.', 'Ajouter citron et persil hors du feu, reposer dix minutes puis servir sans remuer afin de conserver les quartiers entiers.'],
    mode: 'stew', prepTime: 30, cookTime: 72, waitTime: 10, difficulty: 'Facile', budget: 'Moyen', season: 'Toute l’année', baseCalories: 360, baseProtein: 9, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Sécher les pommes de terre et les dorer par petites séries donne au plat son goût sans les faire bouillir dans l’huile.', storage: 'Réfrigérer deux jours et réchauffer une seule fois à couvert jusqu’à cœur fumant, puis découvrir pour raviver les bords.', emoji: '🥔', palette: ['#9B6433', '#D4A643'],
  },
  {
    key: 'memulaim', title: 'Memulaim au riz et aux herbes', nativeTitle: 'ממולאים באורז ועשבים', romanizedTitle: 'Memula’im be-orez ve-asavim',
    region: 'Cuisines domestiques d’Israël et Méditerranée orientale', style: 'Légumes farcis en sauce tomate', category: 'Légumes farcis',
    description: 'Un légume ou une feuille accueille une farce de riz, herbes et épices, puis cuit lentement dans une sauce tomate citronnée jusqu’à texture fondante.',
    culturalNote: 'Les memulaim appartiennent à une vaste famille ottomane, levantine, balkanique et nord-africaine de dolmas et légumes farcis; les cuisines juives et arabes d’Israël en préservent des versions nombreuses sans origine unique.',
    baseIngredients: ingredients(['riz rond', 360, 'g'], ['oignons', 240, 'g'], ['tomates concassées', 650, 'g'], ['persil plat', 35, 'g'], ['menthe fraîche', 20, 'g'], ['pignons de pin', 55, 'g'], ['huile d’olive', 65, 'ml'], ['jus de citron', 70, 'ml'], ['cannelle moulue', 3, 'g'], ['piment de la Jamaïque moulu', 4, 'g'], ['bouillon de légumes', 600, 'ml'], ['sel fin', 9, 'g']),
    variants: variants(
      ['courgettes', 'dans des courgettes', 'בקישואים', 'be-kishu’im', 'courgettes évidées', 1.2, 'kg', 'Laver les courgettes, retirer leur cœur sans percer la base et conserver la pulpe finement hachée pour la sauce.'],
      ['poivrons', 'dans des poivrons', 'בפלפלים', 'be-pilpelim', 'poivrons évidés', 1.2, 'kg', 'Couper le chapeau des poivrons, retirer graines et membranes puis les rincer et les garder debout pour le remplissage.'],
      ['aubergines', 'dans des aubergines', 'בחצילים', 'be-hatsilim', 'petites aubergines évidées', 1.2, 'kg', 'Évider les aubergines en gardant une paroi régulière, saler légèrement l’intérieur puis éponger après dix minutes.'],
      ['vigne', 'en feuilles de vigne', 'בעלי גפן', 'be-alei gefen', 'feuilles de vigne blanchies', 520, 'g', 'Rincer les feuilles de vigne, les blanchir une minute puis les étaler nervures vers le haut et retirer les tiges dures.'],
      ['chou', 'en feuilles de chou', 'בעלי כרוב', 'be-alei kruv', 'feuilles de chou blanchies', 900, 'g', 'Détacher les feuilles de chou, les blanchir jusqu’à souplesse puis amincir leur grosse nervure sans les déchirer.'],
      ['oignons', 'dans des couches d’oignon', 'בבצלים', 'be-betsalim', 'gros oignons blanchis et séparés', 1.1, 'kg', 'Inciser les oignons jusqu’au cœur, les blanchir puis séparer délicatement leurs couches souples pour former des enveloppes.'],
      ['tomates', 'dans des tomates', 'בעגבניות', 'be-agvaniyot', 'grosses tomates évidées', 1.2, 'kg', 'Couper le chapeau des tomates, retirer pulpe et graines à la cuillère puis égoutter les coques retournées dix minutes.'],
      ['pommes-terre', 'dans des pommes de terre', 'בתפוחי אדמה', 'be-tapuhei adama', 'grosses pommes de terre évidées', 1.3, 'kg', 'Peler les pommes de terre, creuser une cavité régulière avec une cuillère parisienne puis les rincer pour retirer l’amidon de surface.'],
      ['artichauts', 'dans des fonds d’artichaut', 'בתחתיות ארטישוק', 'be-takhtiyot artishok', 'fonds d’artichaut', 900, 'g', 'Parer les fonds d’artichaut, retirer le foin résiduel et les garder dans de l’eau citronnée jusqu’au remplissage.'],
      ['courge', 'dans une courge', 'בדלעת', 'be-dla’at', 'quartiers de courge évidés', 1.2, 'kg', 'Tailler la courge en quartiers épais, retirer graines et fibres puis creuser légèrement chaque morceau sans traverser la peau.'],
    ),
    baseSteps: ['Rincer le riz, le mélanger cru avec oignon haché, herbes, pignons, épices, moitié de l’huile et 200 g de tomates concassées.', 'Mélanger tomates restantes, bouillon, citron et huile dans une cocotte large, puis en verser une fine couche au fond.'],
    finishSteps: ['Remplir ou rouler {main} aux deux tiers seulement pour laisser le riz gonfler, puis ranger les pièces serrées et soudure vers le bas.', 'Verser la sauce autour, couvrir d’une assiette résistante à la chaleur et laisser mijoter doucement jusqu’à riz tendre et enveloppe fondante.', 'Reposer quinze minutes à couvert, retirer l’assiette avec précaution et servir en nappant chaque pièce de sauce.'],
    mode: 'stuffed', prepTime: 55, cookTime: 70, waitTime: 15, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', baseCalories: 340, baseProtein: 9, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Ne remplir qu’aux deux tiers évite que le riz en gonflant ne déchire les légumes ou les feuilles.', storage: 'Réfrigérer jusqu’à trois jours dans la sauce et réchauffer une seule fois à feu doux jusqu’à centre chaud.', emoji: '🫑', palette: ['#6D7C3A', '#C15338'],
  },
  {
    key: 'couscous-israel', title: 'Couscous familial', nativeTitle: 'קוסקוס משפחתי', romanizedTitle: 'Kuskus mishpahti',
    region: 'Familles originaires du Maghreb en Israël', style: 'Semoule roulée et bouillon de légumes', category: 'Couscous du Maghreb',
    description: 'Une semoule aérée à la vapeur accompagne un bouillon de légumes, courge et épices, avec une garniture cuite séparément pour préserver chaque texture.',
    culturalNote: 'Le couscous possède de profondes racines amazighes et nord-africaines; il est devenu familier en Israël par les communautés venues notamment du Maroc, d’Algérie, de Tunisie et de Libye, dont les recettes restent distinctes.',
    baseIngredients: ingredients(['semoule de blé moyenne', 520, 'g'], ['eau', 400, 'ml'], ['carottes', 280, 'g'], ['courgettes', 320, 'g'], ['courge', 420, 'g'], ['navets', 240, 'g'], ['tomates', 360, 'g'], ['oignons', 220, 'g'], ['bouillon de légumes', 1.3, 'l'], ['huile d’olive', 55, 'ml'], ['curcuma moulu', 5, 'g'], ['cannelle moulue', 3, 'g'], ['coriandre fraîche', 25, 'g'], ['sel fin', 9, 'g']),
    variants: variants(
      ['poulet', 'au poulet', 'עם עוף', 'im of', 'cuisses de poulet', 800, 'g'],
      ['agneau', 'à l’agneau', 'עם טלה', 'im tale', 'épaule d’agneau', 780, 'g'],
      ['boeuf', 'au bœuf', 'עם בקר', 'im bakar', 'paleron de bœuf', 780, 'g'],
      ['dinde', 'à la dinde', 'עם הודו', 'im hodu', 'cuisse de dinde', 800, 'g'],
      ['poisson', 'au poisson blanc', 'עם דג לבן', 'im dag lavan', 'darnes de mérou', 760, 'g'],
      ['boulettes', 'aux boulettes de bœuf', 'עם קציצות בקר', 'im ktsitsot bakar', 'boulettes de bœuf haché', 760, 'g'],
      ['pois-chiches', 'aux pois chiches', 'עם חומוס', 'im humus', 'pois chiches cuits', 620, 'g'],
      ['feves', 'aux fèves', 'עם פול', 'im ful', 'fèves cuites', 620, 'g'],
      ['lentilles', 'aux lentilles', 'עם עדשים', 'im adashim', 'lentilles vertes cuites', 600, 'g'],
      ['seitan', 'au seitan', 'עם סייטן', 'im seitan', 'seitan en cubes', 620, 'g'],
    ),
    baseSteps: ['Faire suer oignons et tomates dans l’huile, ajouter curcuma et cannelle puis mouiller avec le bouillon avant d’incorporer navets et carottes.', 'Humidifier la semoule avec de l’eau salée, séparer les grains à la main puis la cuire à la vapeur vingt minutes au-dessus du bouillon.'],
    finishSteps: ['Ajouter courgettes, courge et {main} au bouillon, puis poursuivre à petit frémissement jusqu’à cuisson complète de chaque élément.', 'Égrener la semoule avec une louche de bouillon, la remettre dix minutes à la vapeur puis l’aérer une dernière fois sans l’écraser.', 'Dresser semoule, légumes et garniture séparément, ajouter coriandre et proposer le bouillon chaud dans un bol à part.'],
    mode: 'stew', prepTime: 40, cookTime: 65, waitTime: 10, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', baseCalories: 390, baseProtein: 13, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Deux passages à la vapeur avec un égrenage intermédiaire donnent une semoule légère sans recourir à une grande quantité de matière grasse.', storage: 'Conserver semoule et bouillon séparément deux jours, puis réchauffer une seule fois chacun jusqu’à vapeur visible.', emoji: '🥕', palette: ['#C18A3C', '#E2C76E'],
  },
  {
    key: 'maqluba-palestinienne', title: 'Maqluba palestinienne', nativeTitle: 'מקלובה פלסטינית', romanizedTitle: 'Makluba falastinit',
    region: 'Cuisine palestinienne en Israël et dans le Levant', style: 'Marmite de riz et légumes renversée', category: 'Cuisine palestinienne',
    description: 'Riz épicé, légumes dorés et garniture sont empilés dans une marmite, cuits par absorption puis renversés pour révéler leurs couches.',
    culturalNote: 'La maqluba est un plat palestinien emblématique et appartient aussi à un espace culinaire levantin plus large; sa présence dans un catalogue d’Israël doit conserver explicitement ce nom et cette histoire palestiniens.',
    baseIngredients: ingredients(['riz basmati', 500, 'g'], ['aubergines', 520, 'g'], ['chou-fleur', 520, 'g'], ['pommes de terre', 420, 'g'], ['tomates', 260, 'g'], ['oignons', 200, 'g'], ['bouillon de légumes', 1.1, 'l'], ['huile d’olive', 80, 'ml'], ['piment de la Jamaïque moulu', 6, 'g'], ['cannelle moulue', 3, 'g'], ['curcuma moulu', 4, 'g'], ['amandes effilées', 70, 'g'], ['sel fin', 9, 'g']),
    variants: variants(
      ['poulet', 'au poulet', 'עם עוף', 'im of', 'cuisses de poulet', 820, 'g'],
      ['agneau', 'à l’agneau', 'עם טלה', 'im tale', 'épaule d’agneau', 800, 'g'],
      ['boeuf', 'au bœuf', 'עם בקר', 'im bakar', 'paleron de bœuf', 800, 'g'],
      ['dinde', 'à la dinde', 'עם הודו', 'im hodu', 'cuisse de dinde', 820, 'g'],
      ['poisson', 'au poisson blanc', 'עם דג לבן', 'im dag lavan', 'filets de bar', 760, 'g'],
      ['pois-chiches', 'aux pois chiches', 'עם חומוס', 'im humus', 'pois chiches cuits', 620, 'g'],
      ['lentilles', 'aux lentilles brunes', 'עם עדשים חומות', 'im adashim humot', 'lentilles brunes cuites', 600, 'g'],
      ['champignons', 'aux portobellos', 'עם פטריות פורטובלו', 'im pitriyot portobello', 'champignons portobello', 700, 'g'],
      ['tofu', 'au tofu', 'עם טופו', 'im tofu', 'tofu ferme', 620, 'g'],
      ['seitan', 'au seitan', 'עם סייטן', 'im seitan', 'seitan en morceaux', 620, 'g'],
    ),
    baseSteps: ['Saler aubergines, chou-fleur et pommes de terre, les éponger puis les dorer séparément au four avec l’huile sans les cuire complètement.', 'Rincer le riz, mélanger les épices au bouillon chaud et tapisser le fond d’une marmite droite de rondelles de tomate.'],
    finishSteps: ['Saisir {main}, puis empiler garniture, légumes et riz dans la marmite en tassant seulement assez pour stabiliser les couches.', 'Verser le bouillon, couvrir et cuire par absorption à feu très doux jusqu’à riz tendre, puis laisser reposer vingt minutes sans ouvrir.', 'Décoller les bords, renverser d’un geste sûr sur un grand plat, retirer la marmite et parsemer d’amandes grillées.'],
    mode: 'rice', prepTime: 50, cookTime: 62, waitTime: 20, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année', baseCalories: 440, baseProtein: 13, familyScore: 4.9, batchable: true, leftoverFriendly: true,
    tip: 'Le repos achève l’absorption et consolide les couches; renverser trop tôt ferait s’effondrer la marmite.', storage: 'Réfrigérer en parts sous deux heures, garder deux jours et réchauffer une seule fois à couvert jusqu’à cœur fumant.', emoji: '🍆', palette: ['#6F4C38', '#D0A648'],
  },
  {
    key: 'musakhan-palestinien', title: 'Musakhan palestinien', nativeTitle: 'מסח׳ן פלסטיני', romanizedTitle: 'Musakhan falastini',
    region: 'Cuisine palestinienne, notamment Galilée et Cisjordanie', style: 'Pain taboon aux oignons, sumac et garniture rôtie', category: 'Cuisine palestinienne',
    description: 'Un pain taboon absorbe l’huile d’olive et les jus d’oignons longuement fondus au sumac, puis reçoit une garniture rôtie et des pignons.',
    culturalNote: 'Le musakhan est un plat palestinien emblématique, traditionnellement préparé avec poulet, oignons, sumac, huile d’olive et pain taboon; les alternatives sans poulet ci-dessous sont des adaptations contemporaines, non des formes traditionnelles équivalentes.',
    baseIngredients: ingredients(['pains taboon de blé', 4, 'pièces'], ['oignons', 900, 'g'], ['huile d’olive', 150, 'ml'], ['sumac moulu', 35, 'g'], ['pignons de pin', 70, 'g'], ['piment de la Jamaïque moulu', 4, 'g'], ['cannelle moulue', 3, 'g'], ['jus de citron', 45, 'ml'], ['persil plat', 25, 'g'], ['sel fin', 9, 'g'], ['poivre noir', 4, 'g']),
    variants: variants(
      ['poulet-entier', 'au poulet rôti', 'עם עוף צלוי', 'im of tsalui', 'poulet découpé avec os', 1.4, 'kg'],
      ['cuisses', 'aux cuisses de poulet', 'עם כרעי עוף', 'im kar’ei of', 'cuisses de poulet', 1.1, 'kg'],
      ['pargit', 'au haut de cuisse désossé', 'עם פרגית', 'im pargit', 'hauts de cuisse de poulet désossés', 900, 'g'],
      ['dinde', 'à la dinde', 'עם הודו', 'im hodu', 'cuisse de dinde désossée', 900, 'g'],
      ['caille', 'aux cailles', 'עם שלווים', 'im slavim', 'cailles entières', 1, 'kg'],
      ['chou-fleur', 'au chou-fleur rôti', 'עם כרובית צלויה', 'im kruvit tseluya', 'chou-fleur en quartiers', 1.1, 'kg'],
      ['aubergine', 'à l’aubergine rôtie', 'עם חציל צלוי', 'im hatsil tsalui', 'aubergines en quartiers', 1.1, 'kg'],
      ['champignons', 'aux portobellos', 'עם פטריות פורטובלו', 'im pitriyot portobello', 'champignons portobello', 900, 'g'],
      ['tofu', 'au tofu rôti', 'עם טופו צלוי', 'im tofu tsalui', 'tofu ferme en pavés', 800, 'g'],
      ['seitan', 'au seitan rôti', 'עם סייטן צלוי', 'im seitan tsalui', 'seitan en tranches épaisses', 800, 'g'],
    ),
    baseSteps: ['Émincer les oignons, les cuire très doucement dans deux tiers de l’huile jusqu’à tendreté sans brunissement, puis ajouter sumac, épices et sel.', 'Griller les pignons à sec, mélanger le citron à l’huile restante et disposer les pains taboon sur une grande plaque.'],
    finishSteps: ['Enduire {main} d’huile citronnée et de sumac, puis rôtir jusqu’à coloration soutenue et cuisson complète à cœur.', 'Napper chaque pain d’oignons et de leur huile, enfourner cinq minutes puis poser la garniture rôtie dessus avec ses jus.', 'Parsemer de pignons et persil, ajouter un peu de sumac frais et servir immédiatement pendant que les bords du pain restent croustillants.'],
    mode: 'bake', prepTime: 35, cookTime: 58, waitTime: 5, difficulty: 'Facile', budget: 'Moyen', season: 'Toute l’année', baseCalories: 410, baseProtein: 11, familyScore: 4.9, batchable: false, leftoverFriendly: false,
    tip: 'Les oignons doivent confire sans brunir pour conserver leur douceur et produire assez d’huile parfumée pour imbiber le pain.', storage: 'Conserver garniture et pain séparément au maximum deux jours; réchauffer une seule fois la garniture à cœur et le pain au four.', emoji: '🫓', palette: ['#8D3D3B', '#C99846'],
  },
  {
    key: 'mujaddara', title: 'Mujaddara aux oignons', nativeTitle: 'מג׳דרה עם בצל', romanizedTitle: 'Mujaddara im batsal',
    region: 'Levant, dans des cuisines arabes et juives d’Israël', style: 'Céréales et légumineuses sous oignons croustillants', category: 'Plats levantins végétaux',
    description: 'Une céréale et une légumineuse cuisent ensemble avec cumin et piment de la Jamaïque, puis reçoivent une généreuse couche d’oignons bruns et croustillants.',
    culturalNote: 'La mujaddara est un ancien plat levantin partagé, particulièrement ancré dans les cuisines arabes palestiniennes, libanaises et syriennes; sa consommation en Israël ne lui confère pas une origine nationale israélienne.',
    baseIngredients: ingredients(['oignons', 700, 'g'], ['huile d’olive', 90, 'ml'], ['bouillon de légumes', 1.1, 'l'], ['cumin moulu', 8, 'g'], ['piment de la Jamaïque moulu', 4, 'g'], ['cannelle moulue', 2, 'g'], ['persil plat', 28, 'g'], ['jus de citron', 55, 'ml'], ['concombres', 280, 'g'], ['tomates', 320, 'g'], ['sel fin', 9, 'g'], ['poivre noir', 4, 'g']),
    variants: variants(
      ['riz-brunes', 'aux lentilles brunes et riz', 'עם עדשים חומות ואורז', 'im adashim humot ve-orez', 'lentilles brunes et riz long', 480, 'g'],
      ['boulgour-vertes', 'aux lentilles vertes et boulgour', 'עם עדשים ירוקות ובורגול', 'im adashim yerukot ve-burgul', 'lentilles vertes et boulgour', 480, 'g'],
      ['riz-noires', 'aux lentilles noires et riz', 'עם עדשים שחורות ואורז', 'im adashim shehorot ve-orez', 'lentilles noires et riz basmati', 480, 'g'],
      ['freekeh-brunes', 'aux lentilles brunes et freekeh', 'עם עדשים חומות ופריקה', 'im adashim humot ve-frikeh', 'lentilles brunes et freekeh', 480, 'g'],
      ['orge-vertes', 'aux lentilles vertes et orge', 'עם עדשים ירוקות וגריסים', 'im adashim yerukot ve-grisim', 'lentilles vertes et orge perlé', 480, 'g'],
      ['riz-corail', 'aux lentilles corail et riz', 'עם עדשים כתומות ואורז', 'im adashim ktumot ve-orez', 'lentilles corail et riz rond', 480, 'g'],
      ['ble-vertes', 'aux lentilles vertes et blé', 'עם עדשים ירוקות וחיטה', 'im adashim yerukot ve-hita', 'lentilles vertes et grains de blé', 480, 'g'],
      ['riz-pois', 'aux pois cassés et riz', 'עם אפונה יבשה ואורז', 'im afuna yevesha ve-orez', 'pois cassés et riz long', 480, 'g'],
      ['riz-niebe', 'au niébé et riz', 'עם לוביה ואורז', 'im lubiya ve-orez', 'niébé et riz basmati', 480, 'g'],
      ['sarrasin-lentilles', 'aux lentilles et sarrasin', 'עם עדשים וכוסמת', 'im adashim ve-kusemet', 'lentilles brunes et sarrasin', 480, 'g'],
    ),
    baseSteps: ['Émincer les oignons, en faire brunir les trois quarts lentement dans l’huile jusqu’à couleur acajou, puis les égoutter en gardant l’huile parfumée.', 'Hacher concombre et tomate avec le persil, assaisonner de citron et réserver cette salade couverte au réfrigérateur.'],
    finishSteps: ['Rincer {main}, la faire revenir dans l’huile d’oignon avec cumin, cannelle et piment de la Jamaïque, puis ajouter le bouillon.', 'Cuire à couvert et à feu doux jusqu’à absorption et tendreté, saler en fin de cuisson puis laisser reposer quinze minutes sans ouvrir.', 'Aérer les grains, incorporer les oignons non frits, couvrir d’oignons croustillants et servir avec la salade froide.'],
    mode: 'rice', prepTime: 25, cookTime: 48, waitTime: 15, difficulty: 'Très facile', budget: 'Petit', season: 'Toute l’année', baseCalories: 310, baseProtein: 8, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Retirer les oignons en plusieurs fois à mesure qu’ils brunissent évite qu’une partie brûle avant que le reste soit croustillant.', storage: 'Conserver la mujaddara et la salade séparément trois jours; réchauffer une seule fois la partie chaude avec une cuillerée d’eau.', emoji: '🧅', palette: ['#87532E', '#CBA24C'],
  },
  {
    key: 'shakshuka-soir', title: 'Shakshuka du soir', nativeTitle: 'שקשוקה לארוחת ערב', romanizedTitle: 'Shakshuka la-aruhat erev',
    region: 'Israël, avec racines nord-africaines', style: 'Poêlée tomate-poivron épicée', category: 'Shakshukas',
    description: 'Tomates et poivrons réduisent avec ail, cumin et paprika jusqu’à sauce dense, puis accueillent une garniture cuite juste avant le service avec du pain.',
    culturalNote: 'La shakshuka a des racines nord-africaines, notamment tunisiennes et libyennes, et circule plus largement au Maghreb; des Juifs nord-africains ont contribué à sa grande popularité en Israël.',
    baseIngredients: ingredients(['tomates mûres', 1.1, 'kg'], ['poivrons rouges', 420, 'g'], ['oignons', 220, 'g'], ['ail', 22, 'g'], ['huile d’olive', 55, 'ml'], ['concentré de tomate', 45, 'g'], ['cumin moulu', 7, 'g'], ['paprika doux', 9, 'g'], ['piment rouge', 1, 'pièce'], ['persil plat', 25, 'g'], ['pain pita de blé', 4, 'pièces'], ['sel fin', 8, 'g']),
    variants: variants(
      ['oeufs', 'aux œufs classiques', 'עם ביצים', 'im betsím', 'œufs', 8, 'pièces'],
      ['feta', 'aux œufs et feta', 'עם ביצים ופטה', 'im betsím ve-feta', 'œufs et feta', 620, 'g'],
      ['epinards', 'aux œufs et épinards', 'עם ביצים ותרד', 'im betsím ve-tered', 'œufs et épinards frais', 700, 'g'],
      ['aubergine', 'aux œufs et aubergine', 'עם ביצים וחציל', 'im betsím ve-hatsil', 'œufs et aubergine rôtie', 760, 'g'],
      ['pois-chiches', 'aux œufs et pois chiches', 'עם ביצים וחומוס', 'im betsím ve-humus', 'œufs et pois chiches cuits', 760, 'g'],
      ['champignons', 'aux œufs et champignons', 'עם ביצים ופטריות', 'im betsím ve-pitriyot', 'œufs et champignons bruns', 760, 'g'],
      ['poisson', 'au poisson blanc', 'עם דג לבן', 'im dag lavan', 'filets de cabillaud', 720, 'g'],
      ['tofu', 'au tofu émietté', 'עם טופו מפורר', 'im tofu meforar', 'tofu ferme émietté', 650, 'g'],
      ['lentilles', 'aux lentilles brunes', 'עם עדשים חומות', 'im adashim humot', 'lentilles brunes cuites', 620, 'g'],
      ['halloumi', 'au halloumi', 'עם חלומי', 'im halumi', 'halloumi en cubes', 600, 'g'],
    ),
    baseSteps: ['Faire suer oignons et poivrons dans l’huile jusqu’à tendreté, puis ajouter ail, cumin, paprika et piment pendant une minute.', 'Ajouter tomates et concentré, saler légèrement puis réduire à découvert vingt-cinq minutes jusqu’à obtenir des sillons nets au passage de la cuillère.'],
    finishSteps: ['Créer des espaces réguliers dans la sauce, ajouter {main} et répartir doucement sans refroidir toute la poêle.', 'Couvrir et poursuivre à feu modéré jusqu’à cuisson sûre de la garniture, en laissant s’échapper l’excès de vapeur si la sauce se détend.', 'Parsemer de persil, apporter la poêle à table sur un support résistant à la chaleur et servir avec les pitas réchauffées.'],
    mode: 'skillet', prepTime: 22, cookTime: 38, waitTime: 5, difficulty: 'Très facile', budget: 'Petit', season: 'Été', baseCalories: 310, baseProtein: 9, familyScore: 4.8, batchable: false, leftoverFriendly: false,
    tip: 'Réduire complètement la sauce avant d’ajouter la garniture évite une shakshuka aqueuse et concentre la douceur des poivrons.', storage: 'Réfrigérer sous deux heures et consommer dans la journée; réchauffer une seule fois jusqu’à cœur chaud sans prolonger la cuisson.', emoji: '🍅', palette: ['#B33A2F', '#E58D32'],
  },
  {
    key: 'sabich-assiette', title: 'Assiette de sabich', nativeTitle: 'צלחת סביח', romanizedTitle: 'Tsalahat sabih',
    region: 'Ramat Gan, Tel-Aviv et cuisine juive irakienne en Israël', style: 'Aubergine, œuf, tahini et amba en assiette', category: 'Sabich et assiettes',
    description: 'Aubergine dorée, œufs durs, salade hachée, tahini et amba sont disposés en couches avec une garniture supplémentaire et du pain pita chaud.',
    culturalNote: 'Le sabich s’est développé en Israël au sein de la communauté juive irakienne à partir d’aliments du shabbat, notamment aubergine et œuf; l’étymologie exacte de son nom reste discutée.',
    baseIngredients: ingredients(['aubergines', 850, 'g'], ['œufs', 6, 'pièces'], ['pitas de blé', 4, 'pièces'], ['tomates', 320, 'g'], ['concombres', 280, 'g'], ['tahini au sésame', 160, 'g'], ['sauce amba à la moutarde', 90, 'g'], ['huile d’olive', 75, 'ml'], ['jus de citron', 55, 'ml'], ['persil plat', 24, 'g'], ['pickles de concombre', 160, 'g'], ['sel fin', 8, 'g']),
    variants: variants(
      ['pommes-terre', 'aux pommes de terre', 'עם תפוחי אדמה', 'im tapuhei adama', 'pommes de terre vapeur', 520, 'g'],
      ['chou-fleur', 'au chou-fleur rôti', 'עם כרובית צלויה', 'im kruvit tseluya', 'chou-fleur rôti', 520, 'g'],
      ['pois-chiches', 'aux pois chiches', 'עם חומוס', 'im humus', 'pois chiches cuits', 500, 'g'],
      ['champignons', 'aux champignons', 'עם פטריות', 'im pitriyot', 'champignons bruns poêlés', 520, 'g'],
      ['epinards', 'aux épinards', 'עם תרד', 'im tered', 'épinards tombés', 480, 'g'],
      ['feta', 'à la feta', 'עם פטה', 'im feta', 'feta émiettée', 320, 'g'],
      ['tofu', 'au tofu', 'עם טופו', 'im tofu', 'tofu grillé', 500, 'g'],
      ['poivrons', 'aux poivrons rôtis', 'עם פלפלים קלויים', 'im pilpelim kluyim', 'poivrons rouges rôtis', 520, 'g'],
      ['artichauts', 'aux artichauts', 'עם ארטישוק', 'im artishok', 'fonds d’artichaut grillés', 500, 'g'],
      ['patate-douce', 'à la patate douce', 'עם בטטה', 'im batata', 'patate douce rôtie', 520, 'g'],
    ),
    baseSteps: ['Cuire les œufs dix minutes, les refroidir immédiatement et les écaler, puis préparer une salade fine de tomate, concombre, persil et citron.', 'Tailler les aubergines, les badigeonner d’huile et les rôtir à 220 °C en les retournant jusqu’à chair fondante et bords bruns.'],
    finishSteps: ['Préparer {main} et la maintenir à la température adaptée pendant que pitas, tahini, amba et pickles sont disposés séparément.', 'Répartir aubergine, œufs en quartiers, salade et garniture dans quatre assiettes sans mélanger les sauces à l’avance.', 'Ajouter tahini et amba en traits fins, compléter avec pickles et servir immédiatement avec la pita chaude.'],
    mode: 'plate', prepTime: 35, cookTime: 35, waitTime: 10, difficulty: 'Facile', budget: 'Petit', season: 'Toute l’année', baseCalories: 440, baseProtein: 17, familyScore: 4.8, batchable: true, leftoverFriendly: false,
    tip: 'Rôtir l’aubergine plutôt que l’empiler dans une poêle garde les tranches entières et limite l’huile absorbée.', storage: 'Conserver chaque composant séparément au maximum deux jours; ne réchauffer que les éléments cuits et dresser à nouveau au dernier moment.', emoji: '🍆', palette: ['#6B4A3A', '#D3A23F'],
  },
  {
    key: 'falafel-houmous', title: 'Assiette falafel-houmous', nativeTitle: 'צלחת פלאפל וחומוס', romanizedTitle: 'Tsalahat falafel ve-humus',
    region: 'Villes d’Israël et espace culinaire levantin', style: 'Croquettes de légumineuses et houmous', category: 'Falafels et houmous',
    description: 'Des croquettes très herbacées sont frites à la commande puis servies sur du houmous avec tahini, salade, pickles et pain pita.',
    culturalNote: 'Les origines du falafel sont débattues et s’inscrivent dans des traditions égyptiennes et arabes régionales; il occupe une place majeure dans les cuisines palestinienne et israélienne, et ne doit pas être présenté comme une invention exclusivement israélienne.',
    baseIngredients: ingredients(['houmous nature', 520, 'g'], ['tahini au sésame', 140, 'g'], ['oignons', 180, 'g'], ['ail', 20, 'g'], ['persil plat', 45, 'g'], ['coriandre fraîche', 40, 'g'], ['cumin moulu', 8, 'g'], ['huile de tournesol', 700, 'ml'], ['tomates', 320, 'g'], ['concombres', 280, 'g'], ['pitas de blé', 4, 'pièces'], ['pickles variés', 180, 'g'], ['sel fin', 9, 'g']),
    variants: variants(
      ['pois-chiches', 'aux pois chiches', 'מחומוס', 'me-humus', 'pois chiches secs trempés', 520, 'g'],
      ['feves', 'aux fèves', 'מפול', 'mi-ful', 'fèves sèches trempées', 520, 'g'],
      ['mixte', 'aux pois chiches et fèves', 'מחומוס ופול', 'me-humus u-ful', 'pois chiches et fèves trempés', 520, 'g'],
      ['herbes', 'vert aux herbes', 'ירוק עם עשבים', 'yarok im asavim', 'pois chiches trempés et herbes fraîches', 560, 'g'],
      ['betterave', 'à la betterave', 'עם סלק', 'im selek', 'pois chiches trempés et betterave', 600, 'g'],
      ['patate-douce', 'à la patate douce', 'עם בטטה', 'im batata', 'pois chiches trempés et patate douce', 600, 'g'],
      ['courge', 'à la courge', 'עם דלעת', 'im dla’at', 'pois chiches trempés et courge', 600, 'g'],
      ['lentilles', 'aux lentilles', 'מעדשים', 'me-adashim', 'lentilles vertes trempées', 520, 'g'],
      ['petits-pois', 'aux petits pois', 'מאפונה ירוקה', 'me-afuna yeruka', 'petits pois et pois chiches trempés', 560, 'g'],
      ['niebe', 'au niébé', 'מלוביה', 'mi-lubiya', 'niébé sec trempé', 520, 'g'],
    ),
    baseSteps: ['Égoutter parfaitement la légumineuse trempée, puis préparer oignon, ail, persil et coriandre sans les laisser mouillés.', 'Hacher salade et pickles, détendre tahini et houmous séparément, puis chauffer l’huile à 175 °C dans une casserole stable.'],
    finishSteps: ['Mixer grossièrement {main} avec aromates, cumin et sel, reposer trente minutes puis façonner vingt petites croquettes sans ajouter de farine.', 'Frire par petites séries jusqu’à croûte brune et centre cuit, égoutter sur grille et vérifier la température de l’huile entre les fournées.', 'Étaler le houmous, ajouter falafels, tahini, salade et pickles puis servir aussitôt avec les pitas chaudes.'],
    mode: 'fried', prepTime: 35, cookTime: 28, waitTime: 30, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', baseCalories: 480, baseProtein: 18, familyScore: 4.9, batchable: false, leftoverFriendly: false,
    tip: 'Employer des légumineuses trempées mais non cuites donne une pâte qui tient naturellement et un centre plus léger.', storage: 'Réfrigérer la pâte crue au maximum vingt-quatre heures; conserver les falafels cuits un jour et les réchauffer une fois au four.', emoji: '🧆', palette: ['#8A7A36', '#D5B84B'],
  },
  {
    key: 'shawarma', title: 'Shawarma en laffa', nativeTitle: 'שווארמה בלאפה', romanizedTitle: 'Shawarma be-laffa',
    region: 'Villes d’Israël et cuisine levantine', style: 'Garniture épicée rôtie et tranchée finement', category: 'Shawarmas',
    description: 'Une garniture marinée au baharat est rôtie très chaud, tranchée finement puis roulée dans une laffa avec tahini, salade et pickles.',
    culturalNote: 'La shawarma appartient à la famille du döner ottoman et circule dans tout le Moyen-Orient; ses formes palestiniennes, arabes et israéliennes partagent cette histoire régionale plutôt qu’une origine nationale unique.',
    baseIngredients: ingredients(['laffas de blé', 4, 'pièces'], ['oignons', 300, 'g'], ['huile d’olive', 65, 'ml'], ['jus de citron', 65, 'ml'], ['baharat', 14, 'g'], ['cumin moulu', 6, 'g'], ['curcuma moulu', 4, 'g'], ['tahini au sésame', 150, 'g'], ['eau froide', 100, 'ml'], ['tomates', 320, 'g'], ['concombres', 280, 'g'], ['pickles de navet', 180, 'g'], ['persil plat', 25, 'g'], ['sel fin', 9, 'g']),
    variants: variants(
      ['poulet', 'au poulet', 'מעוף', 'me-of', 'hauts de cuisse de poulet', 850, 'g'],
      ['dinde', 'à la dinde', 'מהודו', 'me-hodu', 'cuisse de dinde désossée', 850, 'g'],
      ['agneau', 'à l’agneau', 'מטלה', 'mi-tale', 'épaule d’agneau', 820, 'g'],
      ['boeuf', 'au bœuf', 'מבקר', 'mi-bakar', 'faux-filet de bœuf', 820, 'g'],
      ['veau', 'au veau', 'מעגל', 'me-egel', 'épaule de veau', 820, 'g'],
      ['poisson', 'au poisson', 'מדג', 'mi-dag', 'filets de sériole', 780, 'g'],
      ['portobello', 'aux portobellos', 'מפטריות פורטובלו', 'mi-pitriyot portobello', 'champignons portobello', 800, 'g'],
      ['chou-fleur', 'au chou-fleur', 'מכרובית', 'mi-kruvit', 'chou-fleur en gros bouquets', 850, 'g'],
      ['tofu', 'au tofu', 'מטופו', 'mi-tofu', 'tofu ferme', 750, 'g'],
      ['seitan', 'au seitan', 'מסייטן', 'mi-seitan', 'seitan en tranches', 750, 'g'],
    ),
    baseSteps: ['Mélanger huile, citron, baharat, cumin, curcuma et sel, puis émincer les oignons et préparer une plaque très chaude ou une broche adaptée.', 'Hacher tomate, concombre et persil, détendre le tahini avec de l’eau froide puis égoutter soigneusement les pickles.'],
    finishSteps: ['Enrober {main} et les oignons de marinade, laisser reposer trente minutes au froid puis disposer en couches serrées.', 'Rôtir à chaleur vive jusqu’à bords brunis et centre entièrement cuit, laisser reposer cinq minutes puis trancher très finement.', 'Réchauffer les laffas, ajouter garniture, salade, tahini et pickles, rouler fermement et servir sans attendre.'],
    mode: 'grill', prepTime: 30, cookTime: 35, waitTime: 35, difficulty: 'Facile', budget: 'Moyen', season: 'Toute l’année', baseCalories: 410, baseProtein: 13, familyScore: 4.8, batchable: false, leftoverFriendly: true,
    tip: 'Superposer les morceaux sur une plaque étroite reproduit mieux l’alternance de bords grillés et de cœur juteux d’une broche.', storage: 'Réfrigérer la garniture seule deux jours et la réchauffer une fois à feu vif; assembler les laffas uniquement au service.', emoji: '🌯', palette: ['#8B5031', '#D49B43'],
  },
]

const buildDinnerRecipe = (
  family: IsraeliDinnerFamily,
  selected: IsraeliDinnerVariant,
  familyIndex: number,
  variantIndex: number,
): IsraeliDinnerRecipe => {
  const recipeNumber = 401 + familyIndex * 10 + variantIndex
  const title = `${family.title} (dîner) — ${selected.label}`
  const finalIngredients = [...family.baseIngredients, selected.ingredient].map((value) => ({ ...value }))
  const diet = inferDiet(finalIngredients)
  const [variantCalories, variantProtein] = nutritionFor(selected.ingredient.item)
  const cookTime = selected.cookTime ?? family.cookTime
  const waitTime = (family.waitTime ?? 0) + (selected.waitTime ?? 0)

  return {
    id: `il-${String(recipeNumber).padStart(3, '0')}-dinner-${family.key}-${selected.key}`,
    slug: `il-${slugify(title)}`,
    country: 'IL',
    region: family.region,
    style: family.style,
    role: family.role ?? 'Repas complet',
    familyKey: `il-dinner-${family.key}`,
    title,
    nativeTitle: `${family.nativeTitle} · ${selected.nativeLabel} · ארוחת ערב`,
    romanizedTitle: `${family.romanizedTitle} — ${selected.romanizedLabel} — aruhat erev`,
    description: `${family.description} Cette version pour quatre personnes met précisément en valeur « ${selected.ingredient.item} » sans confondre la variante avec l’histoire de la famille culinaire.`,
    culturalNote: family.culturalNote,
    category: family.category,
    mealTypes: ['dinner'],
    prepTime: family.prepTime,
    cookTime,
    totalTime: family.prepTime + cookTime + waitTime,
    difficulty: family.difficulty,
    budget: family.budget,
    servings: 4,
    ingredients: finalIngredients,
    steps: [
      family.baseSteps[0],
      family.baseSteps[1],
      prepareVariant(family, selected),
      fillMain(family.finishSteps[0], selected.ingredient.item) + safetyNote(family, selected.ingredient.item),
      fillMain(family.finishSteps[1], selected.ingredient.item),
      fillMain(family.finishSteps[2], selected.ingredient.item),
    ],
    tags: unique(['Israël', 'dîner', 'cuisine multi-communautaire', family.region, family.category.toLowerCase()]),
    dietary: dietaryLabels(diet),
    allergens: inferAllergens(finalIngredients),
    season: family.season,
    mainIngredient: selected.ingredient.item,
    calories: Math.round(family.baseCalories + variantCalories),
    protein: Math.round(family.baseProtein + variantProtein),
    familyScore: Math.max(4.2, Math.round((family.familyScore - (variantIndex % 4) * 0.05) * 10) / 10),
    batchable: family.batchable,
    bentoSafe: false,
    leftoverFriendly: family.leftoverFriendly,
    tip: family.tip,
    storage: family.storage,
    emoji: family.emoji,
    palette: [...family.palette],
  }
}

export const israeliDinnerRecipes: IsraeliDinnerRecipe[] = families.flatMap((family, familyIndex) =>
  family.variants.map((selected, variantIndex) => buildDinnerRecipe(family, selected, familyIndex, variantIndex)),
)

export const israeliDinnerPhotoQueries: Record<string, readonly string[]> = {
  'il-dinner-meorav-yerushalmi': ['Meorav Yerushalmi Jerusalem mixed grill Wikimedia Commons', 'מעורב ירושלמי Wikimedia Commons', 'Jerusalem mixed grill pita Israel Commons'],
  'il-dinner-schnitzel-poulet': ['Israeli chicken schnitzel Wikimedia Commons', 'שניצל עוף ישראלי Wikimedia Commons', 'Chicken schnitzel salad Israel Commons'],
  'il-dinner-ptitim': ['Ptitim Israeli toasted pasta dish Wikimedia Commons', 'פתיתים ברוטב Wikimedia Commons', 'Cooked ptitim pearl pasta Israel Commons'],
  'il-dinner-kubeh-hamusta': ['Kubeh hamusta soup Wikimedia Commons', 'מרק קובה חמוסטה Wikimedia Commons', 'Kurdish Jewish kubbeh hamusta Jerusalem Commons'],
  'il-dinner-marak-teimani': ['Yemenite soup marak teimani Wikimedia Commons', 'מרק תימני Wikimedia Commons', 'Yemenite Jewish soup hawaij Israel Commons'],
  'il-dinner-tbit-irakien': ['Iraqi Jewish tbit chicken rice Wikimedia Commons', 'טבית עיראקי Wikimedia Commons', 'Tbit Shabbat rice chicken Commons'],
  'il-dinner-hamin': ['Hamin Jewish Shabbat stew Wikimedia Commons', 'חמין לשבת Wikimedia Commons', 'Israeli hamin cholent pot Commons'],
  'il-dinner-chraime': ['Chraime Libyan Jewish fish Wikimedia Commons', 'דג חריימה Wikimedia Commons', 'Hraime spicy tomato fish Commons'],
  'il-dinner-dag-marokai': ['Moroccan Jewish fish dag marokai Wikimedia Commons', 'דג מרוקאי Wikimedia Commons', 'Moroccan fish peppers chickpeas Israel Commons'],
  'il-dinner-gondi': ['Gondi Persian Jewish soup Wikimedia Commons', 'מרק גונדי Wikimedia Commons', 'Iranian Jewish gondi chickpea dumplings Commons'],
  'il-dinner-sofrito-yerushalmi': ['Jerusalem sofrito chicken potatoes Wikimedia Commons', 'סופריטו ירושלמי Wikimedia Commons', 'Sephardic sofrito potatoes Israel Commons'],
  'il-dinner-memulaim': ['Israeli memulaim stuffed vegetables Wikimedia Commons', 'ממולאים אורז Wikimedia Commons', 'Levantine stuffed peppers courgettes rice Commons'],
  'il-dinner-couscous-israel': ['Couscous served in Israel Wikimedia Commons', 'קוסקוס ירקות Wikimedia Commons', 'Maghrebi Jewish couscous vegetables Commons'],
  'il-dinner-maqluba-palestinienne': ['Palestinian maqluba Wikimedia Commons', 'مقلوبة فلسطينية Wikimedia Commons', 'Maqluba rice eggplant cauliflower Palestine Commons'],
  'il-dinner-musakhan-palestinien': ['Palestinian musakhan Wikimedia Commons', 'مسخن فلسطيني Wikimedia Commons', 'Musakhan chicken sumac taboon bread Commons'],
  'il-dinner-mujaddara': ['Levantine mujaddara lentils rice Wikimedia Commons', 'مجدرة بصل Wikimedia Commons', 'Palestinian mujaddara caramelized onions Commons'],
  'il-dinner-shakshuka-soir': ['Shakshuka eggs tomato skillet Wikimedia Commons', 'שקשוקה ישראל Wikimedia Commons', 'North African shakshouka in Israel Commons'],
  'il-dinner-sabich-assiette': ['Sabich plate Israel Wikimedia Commons', 'סביח חציל ביצה Wikimedia Commons', 'Sabich eggplant egg tahini amba Commons'],
  'il-dinner-falafel-houmous': ['Falafel hummus plate Wikimedia Commons', 'פלאפל חומוס צלחת Wikimedia Commons', 'Falafel tahini salad pita Israel Commons'],
  'il-dinner-shawarma': ['Shawarma laffa Israel Wikimedia Commons', 'שווארמה בלאפה Wikimedia Commons', 'Levantine shawarma wrap tahini pickles Commons'],
}

const ids = israeliDinnerRecipes.map(({ id }) => id)
const slugs = israeliDinnerRecipes.map(({ slug }) => slug)
const titles = israeliDinnerRecipes.map(({ title }) => title)
const nativeTitles = israeliDinnerRecipes.map(({ nativeTitle }) => nativeTitle)
const romanizedTitles = israeliDinnerRecipes.map(({ romanizedTitle }) => romanizedTitle)
const familyKeys = new Set(israeliDinnerRecipes.map(({ familyKey }) => familyKey))
const photoFamilyKeys = Object.keys(israeliDinnerPhotoQueries)

if (families.length !== 20 || families.some(({ variants: familyVariants }) => familyVariants.length !== 10)) {
  throw new Error('Les dîners israéliens doivent contenir exactement 20 familles de 10 variantes.')
}

if (families.some(({ variants: familyVariants }) =>
  new Set(familyVariants.map(({ key }) => key)).size !== 10
  || new Set(familyVariants.map(({ label }) => label)).size !== 10
  || new Set(familyVariants.map(({ nativeLabel }) => nativeLabel)).size !== 10
  || new Set(familyVariants.map(({ romanizedLabel }) => romanizedLabel)).size !== 10
  || new Set(familyVariants.map(({ ingredient: { item } }) => item)).size !== 10
)) {
  throw new Error('Chaque famille israélienne du soir doit proposer dix variantes culinaires réellement distinctes.')
}

if (israeliDinnerRecipes.length !== 200
  || israeliDinnerRecipes.some((recipe) => recipe.country !== 'IL' || recipe.mealTypes.join('|') !== 'dinner')) {
  throw new Error('Le catalogue israélien du soir doit contenir exactement 200 dîners IL.')
}

if (!ids[0]?.startsWith('il-401-') || !ids[199]?.startsWith('il-600-')
  || ids.some((id, index) => Number(id.split('-')[1]) !== 401 + index)) {
  throw new Error('La plage stable des identifiants israéliens du soir doit aller sans rupture de il-401 à il-600.')
}

for (const values of [ids, slugs, titles, nativeTitles, romanizedTitles]) {
  if (new Set(values).size !== israeliDinnerRecipes.length) {
    throw new Error('Les identifiants, slugs et titres français, hébreux et romanisés des dîners israéliens doivent être uniques.')
  }
}

const editorialFailures = israeliDinnerRecipes.filter((recipe) =>
  recipe.description.length <= 100
  || recipe.culturalNote.length <= 100
  || recipe.ingredients.length < 6
  || new Set(recipe.ingredients.map(({ item }) => item.toLocaleLowerCase('fr'))).size !== recipe.ingredients.length
  || recipe.ingredients.some(({ item, quantity }) => !item.trim() || quantity === null || !Number.isFinite(quantity) || quantity <= 0)
  || recipe.steps.length < 6
  || recipe.steps.some((step) => step.trim().length <= 40 || step.includes('{main}'))
  || recipe.totalTime < recipe.prepTime + recipe.cookTime
  || recipe.calories < 280 || recipe.calories > 900
  || recipe.protein < 8 || recipe.protein > 70
  || !/[\u0590-\u05FF]/u.test(recipe.nativeTitle)
  || /[\u0590-\u05FF]/u.test(recipe.romanizedTitle)
)

if (editorialFailures.length > 0) {
  throw new Error(`Chaque dîner israélien doit respecter les exigences éditoriales, quantitatives, nutritionnelles et culinaires complètes: ${editorialFailures.map(({ id }) => id).join(', ')}.`)
}

if (familyKeys.size !== 20
  || photoFamilyKeys.length !== 20
  || photoFamilyKeys.some((key) => !familyKeys.has(key))
  || [...familyKeys].some((key) => (israeliDinnerPhotoQueries[key]?.length ?? 0) !== 3)) {
  throw new Error('Les 20 familles israéliennes du soir doivent chacune avoir exactement trois requêtes photo Wikimedia explicites.')
}
