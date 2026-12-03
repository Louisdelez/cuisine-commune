import type { Budget, Difficulty, Ingredient, Recipe, Season } from '../types'

export type IndianDinnerRecipe = Omit<Recipe, 'country'> & { country: 'IN' }

type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
type IngredientInput = readonly [item: string, quantity: number, unit?: string, note?: string]

interface IndianDinnerVariant {
  key: string
  label: string
  nativeTitle: string
  romanizedTitle: string
  ingredient: Ingredient
  additionalIngredients: Ingredient[]
  preparation: string
}

interface IndianDinnerFamily {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  region: string
  style: string
  category: string
  description: string
  culturalNote: string
  baseIngredients: Ingredient[]
  variants: readonly IndianDinnerVariant[]
  variantPosition?: 0 | 1 | 2
  stepsBeforeVariant: readonly [string, string]
  stepsAfterVariant: readonly [string, string, string]
  prepTime: number
  cookTime: number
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

const variant = (
  key: string,
  label: string,
  nativeTitle: string,
  romanizedTitle: string,
  item: string,
  quantity: number,
  unit: string,
  preparation: string,
  additionalIngredients: readonly IngredientInput[] = [],
): IndianDinnerVariant => ({
  key,
  label,
  nativeTitle,
  romanizedTitle,
  ingredient: ingredient(item, quantity, unit),
  additionalIngredients: ingredients(...additionalIngredients),
  preparation,
})

const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const meatPattern = /(?<!\p{L})(?:poulet|coq|agneau|mouton|chèvre|chevre|porc|bœuf|boeuf|canard|viande)(?!\p{L})/iu
const fishPattern = /(?<!\p{L})(?:poissons?|hilsa|rohu|katla|bhetki|pomfrets?|pabda|chital|koi|karimeen|thazard|vivaneau|crevettes?|moules?|crabe)(?!\p{L})/iu
const eggPattern = /(?<!\p{L})(?:œufs?|oeufs?)(?!\p{L})/iu
const dairyPattern = /(?<!\p{L})(?:ghee|yaourt|lait(?!\s+de\s+coco)|crème|creme|paneer|beurre)(?!\p{L})/iu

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
  if (/(?<!\p{L})(?:blé|chapati|pav|litti)(?!\p{L})/iu.test(text)) allergens.push('Gluten')
  if (eggPattern.test(text)) allergens.push('Œuf')
  if (dairyPattern.test(text)) allergens.push('Lait')
  if (/(?<!\p{L})(?:poissons?|hilsa|rohu|katla|bhetki|pomfrets?|pabda|chital|koi|karimeen|thazard|vivaneau)(?!\p{L})/iu.test(text)) allergens.push('Poisson')
  if (/crevettes?|crabe/iu.test(text)) allergens.push('Crustacés')
  if (/moules?/iu.test(text)) allergens.push('Mollusques')
  if (/cacahuètes?|arachides?/iu.test(text)) allergens.push('Arachides')
  if (/noix de cajou|amandes?/iu.test(text)) allergens.push('Fruits à coque')
  if (/graines? de sésame|sésame/iu.test(text)) allergens.push('Sésame')
  if (/graines? de moutarde|huile de moutarde|moutarde/iu.test(text)) allergens.push('Moutarde')
  if (/soja/iu.test(text)) allergens.push('Soja')
  return allergens
}

const nutritionFor = (item: string): readonly [number, number] => {
  if (meatPattern.test(item)) return [255, 31]
  if (fishPattern.test(item)) return [170, 27]
  if (eggPattern.test(item)) return [145, 13]
  if (/paneer/iu.test(item)) return [245, 18]
  if (/tofu/iu.test(item)) return [120, 12]
  if (/lentilles?|pois chiches|haricots|doliques|soja/iu.test(item)) return [155, 10]
  if (/riz|millet|blé/iu.test(item)) return [175, 5]
  return [70, 4]
}

const slugify = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/œ/g, 'oe')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

const fillMain = (step: string, mainIngredient: string): string =>
  step.replaceAll('{main}', mainIngredient)

const families: readonly IndianDinnerFamily[] = [
  {
    key: 'makhani-delhi',
    title: 'Curry makhani de Delhi',
    nativeTitle: 'दिल्ली मख़नी',
    romanizedTitle: 'Dillī makhanī',
    region: 'Delhi et Pendjab oriental',
    style: 'Curry tomaté, beurré et doucement fumé',
    category: 'Currys du Nord',
    description: 'Une sauce de tomate longuement réduite, enrichie de noix de cajou et de kasuri methi, reçoit une garniture cuite séparément avant une finition crémeuse.',
    culturalNote: 'La famille makhani s’est imposée dans les restaurants de Delhi après la Partition. Son équilibre repose sur la tomate cuite, le beurre, la crème et le fenugrec séché, non sur une sauce simplement sucrée.',
    baseIngredients: ingredients(
      ['tomates concassées', 700, 'g'], ['oignons', 180, 'g'], ['gingembre frais', 30, 'g'], ['ail', 24, 'g'],
      ['ghee', 55, 'g'], ['noix de cajou', 90, 'g'], ['piment du Cachemire moulu', 8, 'g'],
      ['garam masala', 7, 'g'], ['kasuri methi', 8, 'g'], ['crème entière', 140, 'ml'], ['sel fin', 9, 'g'],
    ),
    variants: [
      variant('murgh-tandoori', 'au poulet tandoori', 'तंदूरी मुर्ग', 'tandūrī murgh', 'hauts de cuisse de poulet', 720, 'g', 'Mélanger les hauts de cuisse de poulet avec un tiers du gingembre, un tiers de l’ail, 2 g de piment du Cachemire et 2 g de sel prélevés sur les quantités indiquées; griller jusqu’à une chair opaque sans zone rosée, puis réserver.'),
      variant('murgh-os', 'au poulet avec os', 'हड्डी वाला मुर्ग', 'haḍḍī vālā murgh', 'morceaux de poulet avec os', 850, 'g', 'Saisir les morceaux de poulet avec os dans 15 g de ghee prélevés, puis les couvrir et les cuire jusqu’à 74 °C à cœur avant de les réserver avec leur jus.'),
      variant('murgh-desh', 'au poulet fermier', 'देसी मुर्ग', 'desī murgh', 'poulet fermier en morceaux', 850, 'g', 'Colorer le poulet fermier en morceaux dans 15 g de ghee prélevés; couvrir et cuire doucement dans son propre jus jusqu’à une chair tendre et intégralement cuite, puis faire réduire le liquide rendu.'),
      variant('paneer', 'au paneer grillé', 'तंदूरी पनीर', 'tandūrī panīr', 'paneer', 560, 'g', 'Tailler le paneer en cubes, le badigeonner avec 10 g de ghee prélevés et 1 g de piment du Cachemire, puis le griller sur deux faces et le réserver sans l’émietter.'),
      variant('kofta', 'aux kofta de légumes', 'सब्ज़ी कोफ़्ता', 'sabzī koftā', 'kofta de légumes cuits', 520, 'g', 'Réchauffer les kofta de légumes cuits au four jusqu’à ce que leur centre soit brûlant, puis les réserver sur une grille afin qu’ils restent fermes.'),
      variant('champignons', 'aux champignons rôtis', 'भुना मशरूम', 'bhunā mashrūm', 'champignons bruns', 560, 'g', 'Couper les champignons bruns en quartiers et les saisir dans 15 g de ghee prélevés jusqu’à évaporation complète de leur eau; les saler avec 1 g de sel prélevé et réserver.'),
      variant('chou-fleur', 'au chou-fleur rôti', 'भुनी गोभी', 'bhunī gobhī', 'fleurettes de chou-fleur', 650, 'g', 'Enrober les fleurettes de chou-fleur avec 15 g de ghee prélevés et 1 g de garam masala, puis les rôtir jusqu’à tendreté et coloration avant de les réserver.'),
      variant('soja', 'aux morceaux de soja', 'सोया चंक्स', 'soyā chaṅks', 'morceaux de soja réhydratés', 520, 'g', 'Presser les morceaux de soja réhydratés, les saisir dans 15 g de ghee prélevés jusqu’à légère coloration, puis les réserver.'),
      variant('pois-chiches', 'aux pois chiches', 'काबुली चना', 'kābulī chanā', 'pois chiches cuits', 620, 'g', 'Égoutter les pois chiches cuits, les faire revenir dans 15 g de ghee prélevés avec 1 g de garam masala, puis les réserver lorsqu’ils sont bien chauds.'),
      variant('aubergine', 'à l’aubergine fumée', 'धुँआ बैंगन', 'dhuā̃ baiṅgan', 'aubergines', 700, 'g', 'Rôtir les aubergines entières jusqu’à une chair fondante et fumée; les peler, les égoutter puis les couper grossièrement et les réserver.'),
    ],
    stepsBeforeVariant: [
      'Faire fondre le ghee restant; y cuire les oignons finement émincés jusqu’à blondissement, puis ajouter le gingembre et l’ail restants sans les brûler.',
      'Ajouter les tomates concassées, le piment du Cachemire restant, le garam masala restant et le sel restant; mijoter vingt minutes, puis mixer avec les noix de cajou jusqu’à une sauce parfaitement lisse.',
    ],
    stepsAfterVariant: [
      'Remettre {main} dans la sauce makhani et laisser frémir doucement jusqu’à ce que la garniture soit chaude à cœur et que la sauce la nappe.',
      'Écraser le kasuri methi entre les paumes, l’incorporer avec la crème entière et chauffer sans forte ébullition pendant trois minutes.',
      'Goûter sans ajouter de sel hors liste, puis servir le curry makhani brûlant sans ajouter une seconde fois crème ou garniture.',
    ],
    prepTime: 30, cookTime: 50, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année',
    baseCalories: 365, baseProtein: 9, familyScore: 4.9, batchable: true, leftoverFriendly: true,
    tip: 'Cuire réellement la tomate avant d’ajouter la crème évite une acidité crue et une sauce qui tranche.',
    storage: 'Conserver au réfrigérateur deux jours et réchauffer une seule fois à feu doux jusqu’à une température bien chaude à cœur.',
    emoji: '🍛', palette: ['#C84C2F', '#F3C969'],
  },
  {
    key: 'kosha-mangsho',
    title: 'Kosha du Bengale',
    nativeTitle: 'কষা তরকারি',
    romanizedTitle: 'Koshā tarkāri',
    region: 'Bengale occidental',
    style: 'Viande brunie en sauce courte et épicée',
    category: 'Ragoûts de viande',
    description: 'Une garniture saisie est longuement travaillée avec oignons, yaourt et épices jusqu’à ce que la matière grasse se sépare et que la sauce sombre adhère aux morceaux.',
    culturalNote: 'Kosha décrit moins une quantité de sauce qu’une cuisson patiente par réduction et remouillage. Le plat de fête bengali se sert volontiers avec luchi, pulao ou riz blanc.',
    baseIngredients: ingredients(
      ['oignons rouges', 520, 'g'], ['yaourt entier', 240, 'g'], ['tomates concassées', 260, 'g'], ['huile de moutarde', 90, 'ml'],
      ['gingembre frais', 34, 'g'], ['ail', 28, 'g'], ['piment rouge moulu', 9, 'g'], ['curcuma moulu', 5, 'g'],
      ['cumin moulu', 10, 'g'], ['coriandre moulue', 12, 'g'], ['garam masala bengali', 7, 'g'], ['eau chaude', 450, 'ml'], ['sel fin', 12, 'g'],
    ),
    variants: [
      variant('chevre', 'à la chèvre', 'খাসির মাংস', 'khāsir māngsho', 'épaule de chèvre', 950, 'g', 'Couper l’épaule de chèvre en cubes, la masser avec 80 g de yaourt, 2 g de curcuma et 3 g de sel prélevés, puis laisser mariner trente minutes au frais.'),
      variant('mouton', 'au mouton', 'পাঁঠার মাংস', 'pā̃ṭhār māngsho', 'épaule de mouton', 950, 'g', 'Tailler l’épaule de mouton en morceaux de 4 cm, les enrober avec 80 g de yaourt, 2 g de curcuma et 3 g de sel prélevés, puis réserver trente minutes au frais.'),
      variant('agneau', 'à l’agneau', 'মেষের মাংস', 'mēṣer māngsho', 'épaule d’agneau', 900, 'g', 'Couper l’épaule d’agneau en cubes réguliers et les mariner avec 80 g de yaourt, 2 g de curcuma et 3 g de sel prélevés pendant trente minutes au frais.'),
      variant('jarret', 'au jarret', 'নলির মাংস', 'nalir māngsho', 'jarret de chèvre en rouelles', 1.1, 'kg', 'Inciser les rouelles de jarret de chèvre et les mariner avec 80 g de yaourt, 2 g de curcuma et 3 g de sel prélevés; garder les os et leur moelle.'),
      variant('pommes-terre', 'aux pommes de terre', 'আলু দিয়ে কষা', 'ālu diye koshā', 'pommes de terre', 600, 'g', 'Peler les pommes de terre, les couper en gros quartiers, les enrober de 2 g de curcuma et 2 g de sel prélevés puis les dorer dans 20 ml d’huile de moutarde prélevée; réserver.'),
      variant('jacquier', 'au jacquier jeune', 'এঁচোড় কষা', 'ẽchor koshā', 'jacquier jeune égoutté', 750, 'g', 'Presser le jacquier jeune égoutté, le couper en morceaux et le dorer dans 20 ml d’huile de moutarde prélevée avec 2 g de curcuma et 2 g de sel prélevés.'),
      variant('soja', 'aux morceaux de soja', 'সয়াবিন কষা', 'soyābin koshā', 'morceaux de soja réhydratés', 620, 'g', 'Presser les morceaux de soja réhydratés puis les saisir dans 20 ml d’huile de moutarde prélevée avec 2 g de curcuma et 2 g de sel; réserver.'),
      variant('champignons', 'aux champignons', 'মাশরুম কষা', 'māshrum koshā', 'champignons bruns', 700, 'g', 'Couper les champignons bruns et les saisir dans 20 ml d’huile de moutarde prélevée jusqu’à évaporation de leur eau; saler avec 2 g de sel prélevé et réserver.'),
      variant('oeufs', 'aux œufs', 'ডিম কষা', 'ḍim koshā', 'œufs durs écalés', 8, 'pièces', 'Inciser les œufs durs écalés puis les dorer dans 20 ml d’huile de moutarde prélevée avec 2 g de curcuma et 2 g de sel; réserver lorsqu’ils sont chauds à cœur.'),
      variant('paneer', 'au chhana ferme', 'ছানা কষা', 'chhānā koshā', 'paneer ferme', 650, 'g', 'Tailler le paneer ferme en cubes et le dorer dans 20 ml d’huile de moutarde prélevée avec 2 g de curcuma; saler avec 2 g de sel prélevé puis réserver.'),
    ],
    stepsBeforeVariant: [
      'Chauffer l’huile de moutarde restante et brunir lentement les oignons rouges; ajouter le gingembre et l’ail pilés, puis cuire jusqu’à disparition de leur odeur crue.',
      'Ajouter les tomates concassées, le piment rouge, le cumin, la coriandre, le curcuma restant et le sel restant; réduire en remuant jusqu’à ce que l’huile se sépare du masala.',
    ],
    stepsAfterVariant: [
      'Ajouter {main} préparé, puis incorporer progressivement le yaourt restant en remuant; travailler à feu moyen jusqu’à ce que la sauce accroche légèrement au fond sans brûler.',
      'Verser l’eau chaude en trois fois et cuire à couvert jusqu’à tendreté complète de {main}; découvrir ensuite pour obtenir une sauce courte, sombre et brillante.',
      'Incorporer le garam masala bengali, laisser reposer dix minutes et servir très chaud sans ajouter une seconde fois huile ou garniture.',
    ],
    prepTime: 35, cookTime: 90, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année',
    baseCalories: 335, baseProtein: 9, familyScore: 4.9, batchable: true, leftoverFriendly: true,
    tip: 'Les remouillages successifs développent la sauce; une grande quantité d’eau versée d’un coup donne un simple curry bouilli.',
    storage: 'Conserver deux jours au réfrigérateur et réchauffer une seule fois jusqu’à frémissement et chaleur complète à cœur.',
    emoji: '🍲', palette: ['#7E2A20', '#C98A32'],
  },
  {
    key: 'xacuti-goa',
    title: 'Xacuti de Goa',
    nativeTitle: 'शागोती',
    romanizedTitle: 'Xacuti / śāgotī',
    region: 'Goa',
    style: 'Curry torréfié à la noix de coco',
    category: 'Currys côtiers',
    description: 'Une pâte de noix de coco grillée, pavot, coriandre et épices entières enveloppe une garniture cuite jusqu’à tendreté dans un curry brun et très aromatique.',
    culturalNote: 'Le xacuti goanais se distingue par une torréfaction poussée de la noix de coco et des épices. Son nom et ses versions circulent en konkani dans les cuisines hindoues comme catholiques de Goa.',
    baseIngredients: ingredients(
      ['noix de coco râpée', 220, 'g'], ['oignons', 360, 'g'], ['ail', 24, 'g'], ['gingembre frais', 28, 'g'],
      ['graines de coriandre', 18, 'g'], ['graines de pavot', 16, 'g'], ['graines de cumin', 8, 'g'],
      ['piments rouges séchés', 18, 'g'], ['poivre noir en grains', 6, 'g'], ['clous de girofle', 2, 'g'],
      ['cannelle', 4, 'g'], ['huile de coco', 65, 'ml'], ['eau', 650, 'ml'], ['tamarin', 35, 'g'], ['sel fin', 11, 'g'],
    ),
    variants: [
      variant('poulet', 'au poulet', 'कोंबडी शागोती', 'kombḍī śāgotī', 'morceaux de poulet avec os', 900, 'g', 'Saisir les morceaux de poulet avec os dans 20 ml d’huile de coco prélevée jusqu’à coloration, puis les réserver; ils termineront leur cuisson dans la sauce.'),
      variant('chevre', 'à la chèvre', 'बोकड शागोती', 'bokaḍ śāgotī', 'épaule de chèvre', 900, 'g', 'Couper l’épaule de chèvre en cubes, la saisir dans 20 ml d’huile de coco prélevée, puis la précuire vingt minutes avec 150 ml d’eau prélevée.'),
      variant('agneau', 'à l’agneau', 'मटण शागोती', 'maṭaṇ śāgotī', 'épaule d’agneau', 850, 'g', 'Tailler l’épaule d’agneau en cubes et les colorer dans 20 ml d’huile de coco prélevée; réserver avec le jus rendu.'),
      variant('porc', 'au porc', 'डुकराचे शागोती', 'ḍukarāche śāgotī', 'échine de porc', 850, 'g', 'Couper l’échine de porc en morceaux, la saisir dans 20 ml d’huile de coco prélevée jusqu’à une surface dorée, puis réserver.'),
      variant('poisson', 'au poisson de récif', 'नुस्त्याचे शागोती', 'nustyāche śāgotī', 'filets de poisson ferme', 750, 'g', 'Portionner les filets de poisson ferme, les saler avec 3 g de sel prélevé et les réserver au froid; ne pas les précuire.'),
      variant('crevettes', 'aux crevettes', 'सुंगटांचे शागोती', 'suṅgaṭā̃che śāgotī', 'grosses crevettes décortiquées', 650, 'g', 'Déveiner les grosses crevettes décortiquées, les saler avec 3 g de sel prélevé puis les garder au froid jusqu’à la cuisson finale.'),
      variant('champignons', 'aux champignons', 'आळंबी शागोती', 'āḷambī śāgotī', 'pleurotes', 700, 'g', 'Déchirer les pleurotes, les saisir dans 20 ml d’huile de coco prélevée jusqu’à évaporation de leur eau puis réserver.'),
      variant('jacquier', 'au jacquier jeune', 'कुवलो शागोती', 'kuvalo śāgotī', 'jacquier jeune égoutté', 760, 'g', 'Presser le jacquier jeune égoutté, le couper et le dorer dans 20 ml d’huile de coco prélevée; réserver.'),
      variant('chou-fleur', 'au chou-fleur', 'फुलकोबी शागोती', 'phulakobī śāgotī', 'fleurettes de chou-fleur', 750, 'g', 'Rôtir les fleurettes de chou-fleur avec 20 ml d’huile de coco prélevée jusqu’à coloration, tout en gardant un cœur ferme; réserver.'),
      variant('pois-chiches', 'aux pois chiches noirs', 'काळे चणे शागोती', 'kāḷe chaṇe śāgotī', 'pois chiches noirs cuits', 650, 'g', 'Égoutter les pois chiches noirs cuits et les faire revenir dans 15 ml d’huile de coco prélevée jusqu’à ce qu’ils soient bien chauds; réserver.'),
    ],
    stepsBeforeVariant: [
      'Torréfier à sec noix de coco, coriandre, pavot, cumin, piments rouges, poivre, clous de girofle et cannelle jusqu’à parfum net; refroidir puis mixer avec 200 ml d’eau prélevée.',
      'Chauffer l’huile de coco restante, brunir les oignons, ajouter ail et gingembre puis cuire la pâte torréfiée jusqu’à ce qu’elle soit sombre et que l’huile réapparaisse.',
    ],
    stepsAfterVariant: [
      'Ajouter {main} préparé et l’eau restante; mijoter jusqu’à cuisson complète et texture tendre, en ajoutant poissons et crustacés seulement assez longtemps pour qu’ils deviennent opaques.',
      'Délayer le tamarin dans une louche de sauce, le remettre avec le sel restant puis cuire cinq minutes pour obtenir un équilibre acidulé sans goût cru.',
      'Laisser reposer cinq minutes puis servir le xacuti chaud avec toute sa sauce, sans seconde garniture ni ajout d’épices après le mixage.',
    ],
    prepTime: 35, cookTime: 65, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année',
    baseCalories: 345, baseProtein: 10, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Refroidir les épices torréfiées avant de les mixer évite de libérer une huile amère.',
    storage: 'Conserver deux jours au réfrigérateur, vingt-quatre heures pour les versions marines; réchauffer une seule fois à cœur.',
    emoji: '🥥', palette: ['#8D4C28', '#D6A541'],
  },
  {
    key: 'vindaloo-goa',
    variantPosition: 1,
    title: 'Vindaloo goanais',
    nativeTitle: 'विंदालू',
    romanizedTitle: 'Vindālū',
    region: 'Goa',
    style: 'Curry vinaigré à l’ail et au piment',
    category: 'Currys indo-portugais',
    description: 'Une marinade de vinaigre, ail et épices pénètre la garniture avant une cuisson lente qui équilibre acidité, chaleur et légère douceur sans ajouter de pomme de terre par défaut.',
    culturalNote: 'Vindaloo dérive du portugais vinha d’alhos, vin et ail. À Goa, le vinaigre de palme, les piments et les épices locales ont transformé cette conservation en curry de fête.',
    baseIngredients: ingredients(
      ['vinaigre de palme', 150, 'ml'], ['ail', 42, 'g'], ['gingembre frais', 26, 'g'], ['piments rouges séchés', 20, 'g'],
      ['graines de cumin', 9, 'g'], ['graines de coriandre', 12, 'g'], ['graines de moutarde', 7, 'g'],
      ['poivre noir en grains', 6, 'g'], ['cannelle', 4, 'g'], ['clous de girofle', 2, 'g'],
      ['oignons', 300, 'g'], ['huile de coco', 70, 'ml'], ['jaggery', 28, 'g'], ['eau', 420, 'ml'], ['sel fin', 11, 'g'],
    ),
    variants: [
      variant('porc', 'au porc traditionnel', 'डुकराचे विंदालू', 'ḍukarāche vindālū', 'épaule de porc', 950, 'g', 'Couper l’épaule de porc en cubes, l’enrober de la pâte vinaigrée préparée et laisser mariner au réfrigérateur au moins quatre heures.'),
      variant('poitrine-porc', 'à la poitrine de porc', 'पोर्क बेली विंदालू', 'pork belī vindālū', 'poitrine de porc', 900, 'g', 'Tailler la poitrine de porc en cubes, retirer l’excès de gras dur puis l’enrober de pâte vinaigrée et la mariner quatre heures au froid.'),
      variant('poulet', 'au poulet', 'चिकन विंदालू', 'chikan vindālū', 'hauts de cuisse de poulet', 850, 'g', 'Couper les hauts de cuisse de poulet, les mélanger à la pâte vinaigrée puis les mariner deux heures au réfrigérateur.'),
      variant('agneau', 'à l’agneau', 'मटण विंदालू', 'maṭaṇ vindālū', 'épaule d’agneau', 900, 'g', 'Couper l’épaule d’agneau en cubes, l’enrober de pâte vinaigrée puis la laisser mariner quatre heures au réfrigérateur.'),
      variant('chevre', 'à la chèvre', 'बोकड विंदालू', 'bokaḍ vindālū', 'épaule de chèvre', 900, 'g', 'Tailler l’épaule de chèvre, l’enrober de pâte vinaigrée et la mariner quatre heures au froid avant la cuisson longue.'),
      variant('canard', 'au canard', 'बदक विंदालू', 'badak vindālū', 'cuisses de canard', 900, 'g', 'Dégraisser partiellement les cuisses de canard, les inciser, les enrober de pâte vinaigrée puis les mariner quatre heures au réfrigérateur.'),
      variant('crevettes', 'aux crevettes', 'सुंगट विंदालू', 'suṅgaṭ vindālū', 'grosses crevettes décortiquées', 650, 'g', 'Déveiner les grosses crevettes décortiquées et les enrober de quatre cuillerées de pâte vinaigrée seulement vingt minutes au frais.'),
      variant('poisson', 'au poisson ferme', 'नुस्ते विंदालू', 'nustē vindālū', 'filets de poisson ferme', 750, 'g', 'Portionner les filets de poisson ferme et les enduire de quatre cuillerées de pâte vinaigrée pendant vingt minutes au frais.'),
      variant('champignons', 'aux champignons', 'आळंबी विंदालू', 'āḷambī vindālū', 'champignons bruns', 750, 'g', 'Couper les champignons bruns, les saisir dans 20 ml d’huile de coco prélevée jusqu’à évaporation de leur eau, puis les enrober brièvement de pâte vinaigrée.'),
      variant('jacquier', 'au jacquier jeune', 'कुवलो विंदालू', 'kuvalo vindālū', 'jacquier jeune égoutté', 800, 'g', 'Presser le jacquier jeune égoutté, le couper et l’enrober de pâte vinaigrée pendant une heure au réfrigérateur.'),
    ],
    stepsBeforeVariant: [
      'Faire tremper les piments rouges dans le vinaigre de palme, puis mixer avec ail, gingembre, cumin, coriandre, moutarde, poivre, cannelle, clous de girofle et 5 g de sel pour obtenir la pâte vinaigrée.',
      'Brunir les oignons dans l’huile de coco restante à feu moyen; garder ce fond d’oignons dans la cocotte sans ajouter de tomate.',
    ],
    stepsAfterVariant: [
      'Ajouter {main} avec toute sa marinade au fond d’oignons; pour les variantes au poisson ou aux crevettes, incorporer aussi toute la pâte vinaigrée restée après les quatre cuillerées. Saisir en remuant, verser l’eau, couvrir et cuire jusqu’à tendreté complète, mais cuire poisson ou crevettes uniquement jusqu’à opacité.',
      'Découvrir, dissoudre le jaggery dans la sauce avec les 6 g de sel restants et réduire jusqu’à un jus brillant où l’acidité reste franche sans être agressive.',
      'Laisser reposer dix minutes puis servir chaud; ne pas rajouter de vinaigre cru ni d’épices après cuisson.',
    ],
    prepTime: 35, cookTime: 75, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année',
    baseCalories: 300, baseProtein: 6, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'La durée de marinade doit rester courte pour poisson et crustacés afin que le vinaigre ne dégrade pas leur texture.',
    storage: 'Conserver deux jours au réfrigérateur, vingt-quatre heures pour poisson ou crustacés; réchauffer une seule fois à cœur.',
    emoji: '🌶️', palette: ['#A42B24', '#E0A03A'],
  },
  {
    key: 'meen-molee',
    title: 'Molee du Kerala',
    nativeTitle: 'മോളി കറി',
    romanizedTitle: 'Mōḷi kari',
    region: 'Kerala côtier',
    style: 'Curry doux au lait de coco',
    category: 'Currys de poisson',
    description: 'Une garniture marine cuit doucement dans une sauce claire de lait de coco, gingembre, piment vert et feuilles de curry, relevée de tomate et d’un trait de citron.',
    culturalNote: 'Fish molee appartient au répertoire chrétien syriaque du Kerala et traduit des circulations maritimes anciennes. Sa sauce reste pâle, douce et peu épaisse, sans longue torréfaction d’épices.',
    baseIngredients: ingredients(
      ['lait de coco', 650, 'ml'], ['oignons', 240, 'g'], ['tomates', 320, 'g'], ['gingembre frais', 32, 'g'],
      ['piments verts', 20, 'g'], ['feuilles de curry', 18, 'g'], ['curcuma moulu', 4, 'g'],
      ['graines de moutarde', 6, 'g'], ['huile de coco', 60, 'ml'], ['jus de citron', 45, 'ml'], ['sel fin', 10, 'g'],
    ),
    variants: [
      variant('karimeen', 'au karimeen', 'കരിമീൻ മോളി', 'karimīn mōḷi', 'poissons karimeen nettoyés', 850, 'g', 'Inciser les poissons karimeen nettoyés, les frotter avec 2 g de curcuma et 3 g de sel prélevés puis les saisir très brièvement dans 15 ml d’huile de coco prélevée.'),
      variant('seer', 'au thazard', 'നെയ്മീൻ മോളി', 'neyimīn mōḷi', 'darnes de thazard', 780, 'g', 'Assaisonner les darnes de thazard avec 2 g de curcuma et 3 g de sel prélevés puis les saisir trente secondes par face dans 15 ml d’huile de coco prélevée.'),
      variant('pomfret', 'au pomfret', 'ആവോലി മോളി', 'āvoli mōḷi', 'pomfrets vidés', 900, 'g', 'Inciser les pomfrets vidés, les enduire de 2 g de curcuma et 3 g de sel prélevés puis les réserver au frais.'),
      variant('vivaneau', 'au vivaneau', 'ചെമ്പല്ലി മോളി', 'chempalli mōḷi', 'filets de vivaneau', 760, 'g', 'Portionner les filets de vivaneau, les assaisonner avec 2 g de curcuma et 3 g de sel prélevés puis les garder au froid.'),
      variant('cabillaud', 'au poisson blanc', 'വെള്ളമീൻ മോളി', 'veḷḷamīn mōḷi', 'filets de poisson blanc', 760, 'g', 'Couper les filets de poisson blanc en portions et les frotter avec 2 g de curcuma et 3 g de sel prélevés; réserver au froid.'),
      variant('crevettes', 'aux crevettes', 'ചെമ്മീൻ മോളി', 'chemmīn mōḷi', 'grosses crevettes décortiquées', 650, 'g', 'Déveiner les grosses crevettes décortiquées, les assaisonner avec 2 g de curcuma et 3 g de sel prélevés puis les garder au frais.'),
      variant('moules', 'aux moules', 'കല്ലുമ്മക്കായ മോളി', 'kallummakkāya mōḷi', 'moules en coquille', 1.1, 'kg', 'Nettoyer les moules en coquille, les faire ouvrir à couvert avec les 60 ml d’eau, jeter celles restées fermées et filtrer leur jus; réserver moules et jus séparément.', [['eau', 60, 'ml']]),
      variant('crabe', 'au crabe', 'ഞണ്ട് മോളി', 'ñaṇṭ mōḷi', 'morceaux de crabe préparés', 900, 'g', 'Rincer les morceaux de crabe préparés, fissurer les pinces et les assaisonner avec 2 g de curcuma et 3 g de sel prélevés.'),
      variant('oeufs', 'aux œufs', 'മുട്ട മോളി', 'muṭṭa mōḷi', 'œufs durs écalés', 8, 'pièces', 'Inciser les œufs durs écalés et les dorer dans 15 ml d’huile de coco prélevée avec 2 g de curcuma; réserver lorsqu’ils sont chauds à cœur.'),
      variant('legumes', 'aux légumes du Kerala', 'പച്ചക്കറി മോളി', 'pachakkari mōḷi', 'carottes et haricots verts', 700, 'g', 'Couper les carottes et haricots verts régulièrement, les blanchir quatre minutes dans les 700 ml d’eau bouillante puis les égoutter; ils finiront de cuire dans la sauce.', [['eau', 700, 'ml']]),
    ],
    stepsBeforeVariant: [
      'Chauffer l’huile de coco restante, faire éclater les graines de moutarde puis ajouter oignons émincés, gingembre, piments verts et feuilles de curry; cuire sans coloration forte.',
      'Ajouter les tomates, le curcuma restant et le sel restant; cuire jusqu’à ce que les tomates s’affaissent, puis verser 400 ml de lait de coco et amener à peine au frémissement.',
    ],
    stepsAfterVariant: [
      'Déposer {main} préparé dans la sauce; pour la variante aux moules, verser aussi tout le jus filtré réservé. Cuire doucement sans forte ébullition jusqu’à opacité et cuisson à cœur, ou jusqu’à tendreté pour les variantes végétales; les moules déjà ouvertes ne reviennent que deux minutes.',
      'Ajouter les 250 ml de lait de coco restants, chauffer deux minutes puis retirer du feu et incorporer le jus de citron mesuré.',
      'Servir aussitôt en nappant délicatement {main}; ne pas refaire bouillir après le citron et ne pas ajouter une seconde quantité de lait de coco.',
    ],
    prepTime: 30, cookTime: 32, difficulty: 'Intermédiaire', budget: 'Généreux', season: 'Toute l’année',
    baseCalories: 315, baseProtein: 7, familyScore: 4.8, batchable: false, leftoverFriendly: false,
    tip: 'Un frémissement discret garde le poisson entier et empêche le lait de coco de se séparer.',
    storage: 'Conserver au maximum vingt-quatre heures au réfrigérateur et réchauffer une seule fois sans ébullition violente.',
    emoji: '🥥', palette: ['#E8D8A8', '#3D7C55'],
  },
  {
    key: 'avial-kerala',
    title: 'Avial du Kerala',
    nativeTitle: 'അവിയൽ',
    romanizedTitle: 'Aviyal',
    region: 'Kerala et pays tamoul occidental',
    style: 'Mélange de légumes au coco et au yaourt',
    category: 'Plats végétariens',
    description: 'Des légumes taillés en bâtonnets cuisent avec curcuma avant d’être liés par une pâte de coco et cumin, puis finis au yaourt et à l’huile de coco.',
    culturalNote: 'Avial occupe une place importante dans le sadya du Kerala. La sélection varie selon la saison, mais la coupe régulière, le coco frais et les feuilles de curry donnent son identité au plat.',
    baseIngredients: ingredients(
      ['carottes', 240, 'g'], ['haricots verts', 220, 'g'], ['igname', 300, 'g'], ['banane plantain verte', 300, 'g'],
      ['noix de coco fraîche râpée', 180, 'g'], ['yaourt entier', 260, 'g'], ['graines de cumin', 8, 'g'],
      ['piments verts', 18, 'g'], ['curcuma moulu', 5, 'g'], ['feuilles de curry', 16, 'g'],
      ['huile de coco', 45, 'ml'], ['eau', 420, 'ml'], ['sel fin', 10, 'g'],
    ),
    variants: [
      variant('classique', 'classique au concombre serpent', 'പടവലങ്ങ അവിയൽ', 'paṭavalaṅṅa aviyal', 'concombre serpent', 320, 'g', 'Peler partiellement le concombre serpent, retirer les graines mûres et le tailler en bâtonnets de même taille que les carottes.'),
      variant('moringa', 'aux pilons de moringa', 'മുരിങ്ങക്ക അവിയൽ', 'muriṅṅakka aviyal', 'gousses de moringa', 320, 'g', 'Gratter légèrement les gousses de moringa et les couper en tronçons de 6 cm; les précuire cinq minutes dans 80 ml d’eau prélevée.'),
      variant('courge-cireuse', 'à la courge cireuse', 'കുമ്പളങ്ങ അവിയൽ', 'kumpaḷaṅṅa aviyal', 'courge cireuse', 420, 'g', 'Peler la courge cireuse, retirer ses graines et la tailler en bâtonnets épais; réserver sans la blanchir.'),
      variant('mangue', 'à la mangue verte', 'മാങ്ങ അവിയൽ', 'māṅṅa aviyal', 'mangue verte', 260, 'g', 'Peler la mangue verte et la tailler en bâtonnets; la garder séparée pour l’ajouter en seconde moitié de cuisson afin qu’elle ne se défasse pas.'),
      variant('jacquier', 'aux graines de jacquier', 'ചക്കക്കുരു അവിയൽ', 'chakkakuru aviyal', 'graines de jacquier pelées', 300, 'g', 'Couper les graines de jacquier pelées en deux et les précuire quinze minutes dans 120 ml d’eau prélevée jusqu’à ce qu’elles commencent à s’attendrir.'),
      variant('aubergine', 'à l’aubergine', 'വഴുതന അവിയൽ', 'vazhuthana aviyal', 'aubergines longues', 320, 'g', 'Couper les aubergines longues en bâtonnets et les saler avec 2 g de sel prélevé; les laisser dégorger dix minutes puis les éponger.'),
      variant('citrouille', 'à la citrouille', 'മത്തങ്ങ അവിയൽ', 'mattaṅṅa aviyal', 'citrouille', 400, 'g', 'Peler la citrouille et la couper en bâtonnets épais; la réserver pour les dix dernières minutes afin de garder les morceaux entiers.'),
      variant('chayote', 'à la chayote', 'ചൗചൗ അവിയൽ', 'chauchau aviyal', 'chayotes', 380, 'g', 'Peler les chayotes, retirer leur noyau tendre et les tailler en bâtonnets réguliers.'),
      variant('courge-serpent', 'à la courge serpent', 'പീച്ചിങ്ങ അവിയൽ', 'pīchchiṅṅa aviyal', 'courge serpent', 360, 'g', 'Peler les arêtes de la courge serpent et la tailler en bâtonnets; la réserver sans cuisson préalable.'),
      variant('pois-cornilles', 'aux pois cornilles', 'വൻപയർ അവിയൽ', 'vanpayar aviyal', 'pois cornilles cuits', 360, 'g', 'Égoutter les pois cornilles cuits et les rincer; les réchauffer cinq minutes dans 80 ml d’eau prélevée puis les égoutter.'),
    ],
    stepsBeforeVariant: [
      'Tailler carottes, haricots verts, igname et banane plantain en bâtonnets; les cuire à couvert avec le curcuma, l’eau restante et le sel restant jusqu’à ce qu’ils soient presque tendres.',
      'Mixer grossièrement la noix de coco fraîche avec graines de cumin, piments verts et deux cuillerées du jus de cuisson pour obtenir une pâte encore granuleuse.',
    ],
    stepsAfterVariant: [
      'Ajouter {main} préparé aux légumes selon sa fermeté, puis poursuivre la cuisson juste assez pour que chaque morceau soit tendre mais conserve sa forme.',
      'Incorporer la pâte de coco, cuire trois minutes, retirer du feu puis mélanger délicatement le yaourt entier sans laisser bouillir.',
      'Froisser les feuilles de curry, les ajouter avec toute l’huile de coco mesurée, couvrir cinq minutes puis servir tiède sans seconde finition.',
    ],
    prepTime: 35, cookTime: 35, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Été',
    baseCalories: 350, baseProtein: 10, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Adapter l’ordre d’ajout à la fermeté de chaque légume évite une purée et constitue le geste essentiel de l’avial.',
    storage: 'Conserver vingt-quatre heures au réfrigérateur et réchauffer doucement sans faire bouillir le yaourt.',
    emoji: '🥕', palette: ['#E5C85B', '#4B873E'],
  },
  {
    key: 'sarson-saag',
    variantPosition: 2,
    title: 'Saag pendjabi',
    nativeTitle: 'ਸਰ੍ਹੋਂ ਦਾ ਸਾਗ',
    romanizedTitle: 'Sarhō̃ dā sāg',
    region: 'Pendjab',
    style: 'Feuilles vertes mijotées et liées au maïs',
    category: 'Plats de légumes-feuilles',
    description: 'Des feuilles longuement mijotées sont pilées grossièrement, liées avec un peu de farine de maïs et finies par un tarka parfumé au ghee.',
    culturalNote: 'Sarson da saag accompagne traditionnellement le makki di roti pendant l’hiver pendjabi. La texture reste rustique : les feuilles sont écrasées mais ne deviennent pas une purée totalement lisse.',
    baseIngredients: ingredients(
      ['feuilles de moutarde', 850, 'g'], ['épinards', 350, 'g'], ['oignons', 180, 'g'], ['tomates', 300, 'g'],
      ['gingembre frais', 28, 'g'], ['ail', 22, 'g'], ['piments verts', 18, 'g'], ['farine de maïs', 45, 'g'],
      ['ghee', 65, 'g'], ['graines de cumin', 7, 'g'], ['sel fin', 10, 'g'],
    ),
    variants: [
      variant('classique', 'classique à la moutarde', 'ਰਵਾਇਤੀ ਸਰ੍ਹੋਂ', 'ravāitī sarhō̃', 'jeunes feuilles de moutarde', 300, 'g', 'Laver et hacher les jeunes feuilles de moutarde, les cuire quinze minutes à couvert avec une petite louche du jus du saag, puis les écraser grossièrement et réserver.'),
      variant('bathua', 'au bathua', 'ਬਥੂਆ ਸਾਗ', 'bathūā sāg', 'feuilles de bathua', 300, 'g', 'Trier les feuilles de bathua, retirer les tiges dures, les hacher puis les cuire quinze minutes avec une petite louche du jus du saag; écraser et réserver.'),
      variant('methi', 'au fenugrec frais', 'ਮੇਥੀ ਸਾਗ', 'mēthī sāg', 'feuilles de fenugrec', 240, 'g', 'Laver les feuilles de fenugrec, les hacher puis les faire tomber dans 10 g de ghee prélevés afin d’adoucir leur amertume; réserver.'),
      variant('mooli', 'aux fanes de radis', 'ਮੂਲੀ ਦੇ ਪੱਤੇ', 'mūlī dē pattē', 'fanes de radis', 300, 'g', 'Laver les fanes de radis, retirer les tiges fibreuses, les blanchir deux minutes dans les 500 ml d’eau puis les égoutter et les hacher.', [['eau', 500, 'ml']]),
      variant('chana', 'aux feuilles de pois chiche', 'ਚਨੇ ਦਾ ਸਾਗ', 'chanē dā sāg', 'feuilles de pois chiche', 260, 'g', 'Trier, laver et hacher les feuilles de pois chiche, les cuire douze minutes à couvert avec une petite louche du jus du saag puis les écraser et réserver.'),
      variant('palak', 'riche en épinards', 'ਪਾਲਕ ਵਾਲਾ ਸਾਗ', 'pālak vālā sāg', 'jeunes épinards', 420, 'g', 'Laver les jeunes épinards, les faire tomber cinq minutes dans leur propre eau, puis les hacher grossièrement et les réserver avec leur jus.'),
      variant('chou-kale', 'au chou vert du Pendjab', 'ਹਰਾ ਪੱਤਾ ਗੋਭੀ', 'harā pattā gobhī', 'feuilles de chou vert', 300, 'g', 'Émincer les feuilles de chou vert, les blanchir cinq minutes dans les 500 ml d’eau puis les égoutter et les cuire dix minutes avec une louche du jus du saag; réserver.', [['eau', 500, 'ml']]),
      variant('navet', 'aux fanes de navet', 'ਸ਼ਲਗਮ ਦੇ ਪੱਤੇ', 'shalagam dē pattē', 'fanes de navet', 300, 'g', 'Laver et émincer les fanes de navet, les cuire dix minutes à couvert avec une louche du jus du saag puis les écraser grossièrement et réserver.'),
      variant('paneer', 'au paneer doré', 'ਪਨੀਰ ਸਾਗ', 'panīr sāg', 'paneer', 480, 'g', 'Tailler le paneer en cubes et le dorer dans 15 g de ghee prélevés; réserver les cubes sur une assiette sans les couvrir.'),
      variant('pois-chiches', 'aux pois chiches noirs', 'ਕਾਲਾ ਚਨਾ ਸਾਗ', 'kālā chanā sāg', 'pois chiches noirs cuits', 520, 'g', 'Égoutter les pois chiches noirs cuits, les réchauffer avec 10 g de ghee prélevés et une pincée de cumin prélevée, puis les réserver.'),
    ],
    stepsBeforeVariant: [
      'Réunir les feuilles de moutarde et les épinards avec les tomates, la moitié des oignons, la moitié du gingembre, la moitié de l’ail, les piments verts et 7 g de sel; couvrir et mijoter quarante-cinq minutes.',
      'Écraser les feuilles cuites au pilon, délayer la farine de maïs dans un peu de leur jus puis l’incorporer; cuire encore dix minutes pour supprimer tout goût de farine crue.',
    ],
    stepsAfterVariant: [
      'Incorporer {main} préparé au saag et maintenir un frémissement doux jusqu’à ce que l’ensemble soit homogène et chaud à cœur.',
      'Faire un tarka avec le ghee restant, les graines de cumin restantes, les oignons, le gingembre et l’ail restants; verser une seule fois sur le saag et mélanger avec les 3 g de sel restants.',
      'Servir très chaud, avec une texture épaisse mais encore rustique; ne pas mixer après le tarka et ne pas ajouter une seconde quantité de ghee.',
    ],
    prepTime: 35, cookTime: 65, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Hiver',
    baseCalories: 270, baseProtein: 12, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Un écrasement au pilon préserve mieux la texture traditionnelle qu’un mixage prolongé.',
    storage: 'Conserver deux jours au réfrigérateur; porter à frémissement en remuant avant de servir, sans réchauffer plusieurs fois.',
    emoji: '🥬', palette: ['#356B35', '#E1B955'],
  },
  {
    key: 'rogan-josh',
    title: 'Rogan josh du Cachemire',
    nativeTitle: 'रोगन जोश',
    romanizedTitle: 'Rogan josh',
    region: 'Vallée du Cachemire',
    style: 'Viande rouge braisée au fenouil et au piment doux',
    category: 'Ragoûts cachemiris',
    description: 'Une viande saisie mijote avec fenouil, gingembre sec et piment du Cachemire jusqu’à devenir tendre dans une sauce rouge brillante, sans excès de tomate.',
    culturalNote: 'Le rogan josh appartient au répertoire wazwan comme aux cuisines pandites du Cachemire. Les versions diffèrent notamment par l’emploi de l’oignon et de l’ail, mais gardent fenouil, gingembre sec et couleur rouge.',
    baseIngredients: ingredients(
      ['yaourt entier', 280, 'g'], ['ghee', 70, 'g'], ['piment du Cachemire moulu', 16, 'g'],
      ['graines de fenouil moulues', 14, 'g'], ['gingembre sec moulu', 7, 'g'], ['cardamome verte', 6, 'g'],
      ['cardamome noire', 4, 'g'], ['clous de girofle', 2, 'g'], ['asafoetida', 1, 'g'], ['eau', 550, 'ml'], ['sel fin', 11, 'g'],
    ),
    variants: [
      variant('mouton-pandit', 'pandit au mouton', 'पंडित मटन', 'paṇḍit maṭan', 'épaule de mouton', 900, 'g', 'Parer l’épaule de mouton, la couper en cubes de 4 cm puis la saisir dans 25 g de ghee prélevés jusqu’à coloration sur toutes les faces; réserver.'),
      variant('agneau', 'à l’agneau', 'मेमने का रोगन जोश', 'mēmnē kā rogan josh', 'épaule d’agneau', 850, 'g', 'Couper l’épaule d’agneau en morceaux réguliers, les saisir dans 25 g de ghee prélevés puis les réserver avec le jus rendu.'),
      variant('chevre', 'à la chèvre', 'बकरे का रोगन जोश', 'bakarē kā rogan josh', 'épaule de chèvre', 900, 'g', 'Tailler l’épaule de chèvre en cubes, la colorer dans 25 g de ghee prélevés puis la précuire à couvert avec 100 ml d’eau prélevée pendant vingt minutes.'),
      variant('jarret', 'au jarret', 'नल्ली रोगन जोश', 'nallī rogan josh', 'jarret de mouton en rouelles', 1.1, 'kg', 'Éponger les rouelles de jarret de mouton et les colorer dans 25 g de ghee prélevés en gardant la moelle dans les os; réserver.'),
      variant('cotes', 'aux côtes de mouton', 'मटन चाप रोगन जोश', 'maṭan chāp rogan josh', 'côtes de mouton', 900, 'g', 'Séparer les côtes de mouton, les saisir dans 25 g de ghee prélevés jusqu’à une surface brune, puis les réserver.'),
      variant('oignons', 'façon wazwan aux oignons', 'वाज़वान रोगन जोश', 'wāzwān rogan josh', 'épaule de mouton', 900, 'g', 'Couper l’épaule de mouton en cubes et la saisir dans 20 g de ghee prélevés; brunir ensuite les oignons rouges, les écraser en pâte et réserver viande et pâte ensemble.', [['oignons rouges', 260, 'g']]),
      variant('ratan-jot', 'coloré au ratan jot', 'रतनजोत रोगन जोश', 'ratanjot rogan josh', 'épaule de mouton', 900, 'g', 'Saisir les cubes d’épaule de mouton dans 20 g de ghee prélevés; infuser la racine de ratan jot dans ce ghee deux minutes, la retirer, puis réserver la viande avec le ghee rouge.', [['racine de ratan jot', 8, 'g']]),
      variant('mawal', 'au mawal cachemiri', 'मावल रोगन जोश', 'māwal rogan josh', 'épaule de mouton', 900, 'g', 'Saisir l’épaule de mouton en cubes dans 20 g de ghee prélevés; infuser les fleurs de mawal dix minutes dans 100 ml d’eau prélevée, filtrer puis réserver viande et infusion.', [['fleurs de mawal séchées', 12, 'g']]),
      variant('ail', 'façon musulmane à l’ail', 'लहसुन रोगन जोश', 'lahasun rogan josh', 'épaule de mouton', 900, 'g', 'Piler l’ail supplémentaire, le faire revenir dans 20 g de ghee prélevés puis y saisir les cubes d’épaule de mouton; réserver ensemble lorsque la viande est colorée.', [['ail supplémentaire', 24, 'g']]),
      variant('navets', 'aux navets du Cachemire', 'गोगजी रोगन जोश', 'gogjī rogan josh', 'épaule de mouton', 850, 'g', 'Saisir l’épaule de mouton en cubes dans 20 g de ghee prélevés; dorer séparément les quartiers de navets dans le même ghee puis réserver les deux pour le braisage.', [['navets', 520, 'g']]),
    ],
    stepsBeforeVariant: [
      'Chauffer le ghee restant avec cardamomes verte et noire et clous de girofle; ajouter l’asafoetida puis le piment du Cachemire hors du feu afin qu’il colore sans brûler.',
      'Fouetter le yaourt entier avec le fenouil moulu, le gingembre sec moulu et le sel, puis l’ajouter progressivement en remuant jusqu’à ce que sa matière grasse se sépare légèrement.',
    ],
    stepsAfterVariant: [
      'Ajouter {main} préparé; pour la variante au mawal, verser aussi toute l’infusion filtrée réservée. Ajouter ensuite l’eau restante, couvrir et braiser à très petit frémissement jusqu’à tendreté complète; les variantes végétales doivent devenir fondantes sans se défaire.',
      'Découvrir, réduire le jus jusqu’à une sauce rouge brillante qui enrobe {main}, puis vérifier qu’aucune viande n’est ferme ou crue près de l’os.',
      'Laisser reposer dix minutes hors du feu, retirer cardamome noire et clous de girofle visibles, puis servir très chaud avec une seule louche de sauce.',
    ],
    prepTime: 30, cookTime: 95, difficulty: 'Intermédiaire', budget: 'Généreux', season: 'Hiver',
    baseCalories: 330, baseProtein: 8, familyScore: 4.9, batchable: true, leftoverFriendly: true,
    tip: 'Ajouter le yaourt par petites quantités empêche la sauce de trancher et conserve son brillant.',
    storage: 'Refroidir rapidement, conserver deux jours au réfrigérateur et réchauffer jusqu’à frémissement une seule fois.',
    emoji: '🍖', palette: ['#8E2528', '#D9A441'],
  },
  {
    key: 'gatte-sabzi',
    variantPosition: 2,
    title: 'Gatte ki sabzi du Rajasthan',
    nativeTitle: 'गट्टे की सब्ज़ी',
    romanizedTitle: 'Gaṭṭe kī sabzī',
    region: 'Rajasthan',
    style: 'Boulettes de pois chiche en sauce au yaourt',
    category: 'Currys végétariens',
    description: 'Des rouleaux de farine de pois chiche sont pochés, découpés puis mijotés dans une sauce épicée au yaourt, technique adaptée au climat sec du Rajasthan.',
    culturalNote: 'Gatte ki sabzi illustre une cuisine où farines, laitages et épices remplacent souvent les légumes frais rares. L’eau de pochage sert à ajuster la sauce et ne doit pas être jetée trop tôt.',
    baseIngredients: ingredients(
      ['farine de pois chiche', 360, 'g'], ['yaourt entier', 360, 'g'], ['huile de moutarde', 70, 'ml'],
      ['graines de cumin', 7, 'g'], ['graines de coriandre moulues', 12, 'g'], ['curcuma moulu', 5, 'g'],
      ['piment rouge moulu', 7, 'g'], ['asafoetida', 1, 'g'], ['eau', 900, 'ml'], ['sel fin', 11, 'g'],
    ),
    variants: [
      variant('classique', 'classique de Jodhpur', 'जोधपुरी गट्टे', 'jodhapurī gaṭṭē', 'graines de carambole', 5, 'g', 'Torréfier à sec les graines de carambole, les écraser légèrement puis les réserver pour parfumer la sauce et les tronçons de gatte.'),
      variant('methi', 'au fenugrec', 'मेथी गट्टे', 'mēthī gaṭṭē', 'feuilles de fenugrec', 100, 'g', 'Hacher les feuilles de fenugrec, les faire tomber avec deux cuillerées d’eau de pochage réservée jusqu’à tendreté, puis les réserver avec leur jus.'),
      variant('palak', 'aux épinards', 'पालक गट्टे', 'pālak gaṭṭē', 'épinards blanchis et pressés', 180, 'g', 'Hacher les épinards blanchis et pressés, les réchauffer avec deux cuillerées d’eau de pochage réservée puis les garder pour la sauce.'),
      variant('masala', 'au masala de fenouil', 'मसाला गट्टे', 'masālā gaṭṭē', 'masala de fenouil et coriandre', 35, 'g', 'Torréfier le masala de fenouil et coriandre trente secondes à sec, le moudre puis le réserver pour l’incorporer entièrement à la sauce.'),
      variant('paneer', 'au paneer émietté', 'पनीर गट्टे', 'panīr gaṭṭē', 'paneer émietté', 180, 'g', 'Faire chauffer le paneer émietté dans une petite louche d’eau de pochage jusqu’à ce qu’il soit brûlant, puis le réserver sans l’écraser davantage.'),
      variant('ail', 'à l’ail', 'लहसुनी गट्टे', 'lahasunī gaṭṭē', 'ail supplémentaire', 24, 'g', 'Piler l’ail supplémentaire et le cuire dans trois cuillerées d’eau de pochage jusqu’à disparition de son odeur crue; réserver cette pâte.'),
      variant('oignons', 'en sauce aux oignons', 'प्याज़ वाले गट्टे', 'pyāz vālē gaṭṭē', 'oignons rouges', 280, 'g', 'Émincer les oignons rouges et les faire compoter à couvert avec une louche d’eau de pochage; découvrir, laisser sécher puis écraser en pâte.'),
      variant('tomate', 'en sauce tomate', 'टमाटर गट्टे', 'ṭamāṭar gaṭṭē', 'tomates concassées', 380, 'g', 'Cuire les tomates concassées à découvert jusqu’à évaporation de leur eau crue et concentration en purée; réserver cette réduction.'),
      variant('papad', 'au papad grillé', 'पापड़ गट्टे', 'pāpaṛ gaṭṭē', 'papad de lentilles', 100, 'g', 'Griller le papad de lentilles sans matière grasse, le réduire en éclats fins puis le réserver pour épaissir et parfumer la sauce.'),
      variant('mirchi', 'aux piments verts', 'हरी मिर्च गट्टे', 'harī mirch gaṭṭē', 'piments verts doux', 90, 'g', 'Fendre les piments verts doux, retirer une partie des graines puis les cuire à couvert avec une louche d’eau de pochage jusqu’à tendreté; réserver.'),
    ],
    stepsBeforeVariant: [
      'Pétrir la farine de pois chiche avec 80 g de yaourt, 25 ml d’huile de moutarde, 4 g de sel et 90 ml d’eau; façonner des rouleaux, les pocher douze minutes dans l’eau restante, puis les égoutter en réservant 500 ml de cette eau et les couper.',
      'Chauffer l’huile de moutarde restante, ajouter cumin et asafoetida, puis coriandre moulue, curcuma et piment rouge; cuire trente secondes sans brûler les épices.',
    ],
    stepsAfterVariant: [
      'Fouetter le yaourt restant, l’ajouter hors du feu puis remettre à feu doux; incorporer {main} préparé et assez d’eau de pochage réservée pour obtenir une sauce nappante.',
      'Ajouter les tronçons de gatte et le sel restant, puis mijoter dix minutes afin que les rouleaux absorbent la sauce sans se déliter.',
      'Servir après cinq minutes de repos, avec {main} réparti une seule fois et une sauce homogène sans goût de farine crue.',
    ],
    prepTime: 35, cookTime: 45, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année',
    baseCalories: 410, baseProtein: 17, familyScore: 4.7, batchable: true, leftoverFriendly: true,
    tip: 'Réserver l’eau de pochage amidonnée permet de détendre la sauce sans affaiblir son goût.',
    storage: 'Conserver deux jours au réfrigérateur; détendre avec un peu d’eau et porter à frémissement au réchauffage.',
    emoji: '🥣', palette: ['#D69A31', '#9C3B27'],
  },
  {
    key: 'shorshe-maach',
    title: 'Curry shorshe du Bengale',
    nativeTitle: 'সরষে ঝোল',
    romanizedTitle: 'Shorshe jhol',
    region: 'Bengale occidental et delta du Gange',
    style: 'Poisson vapeur ou poché à la moutarde',
    category: 'Currys de poisson',
    description: 'Une garniture cuit brièvement dans une pâte de moutarde jaune et noire, piment vert et huile de moutarde, afin de préserver la puissance aromatique sans amertume.',
    culturalNote: 'Le shorshe maachh est un geste bengali emblématique. Les graines de moutarde doivent tremper puis être moulues sans échauffement excessif, faute de quoi la sauce devient amère.',
    baseIngredients: ingredients(
      ['graines de moutarde jaune', 45, 'g'], ['graines de moutarde noire', 25, 'g'], ['huile de moutarde', 75, 'ml'],
      ['piments verts', 24, 'g'], ['curcuma moulu', 6, 'g'], ['graines de nigelle', 5, 'g'],
      ['eau', 320, 'ml'], ['sel fin', 10, 'g'],
    ),
    variants: [
      variant('ilish', 'au hilsa', 'ইলিশ সরষে', 'ilish shorshe', 'tranches de hilsa', 760, 'g', 'Frotter les tranches de hilsa avec 2 g de curcuma et 3 g de sel prélevés; les laisser reposer dix minutes puis les garder au frais.'),
      variant('rohu', 'au rohu', 'রুই সরষে', 'rui shorshe', 'darnes de rohu', 800, 'g', 'Éponger les darnes de rohu, les assaisonner avec 2 g de curcuma et 3 g de sel prélevés, puis les saisir trente secondes par face dans 15 ml d’huile de moutarde prélevée.'),
      variant('katla', 'au katla', 'কাতলা সরষে', 'kātlā shorshe', 'darnes de katla', 800, 'g', 'Assaisonner les darnes de katla avec 2 g de curcuma et 3 g de sel prélevés, puis les saisir brièvement dans 15 ml d’huile de moutarde prélevée et réserver.'),
      variant('bhetki', 'au bhetki', 'ভেটকি সরষে', 'bheṭki shorshe', 'filets de bhetki', 720, 'g', 'Couper les filets de bhetki en portions, les enduire de 2 g de curcuma et 3 g de sel prélevés puis les garder au frais.'),
      variant('pomfret', 'au pomfret', 'পমফ্রেট সরষে', 'pomphreṭ shorshe', 'pomfrets vidés', 900, 'g', 'Inciser les pomfrets vidés, les enduire de 2 g de curcuma et 3 g de sel prélevés puis les réserver dix minutes au frais.'),
      variant('pabda', 'au pabda', 'পাবদা সরষে', 'pābdā shorshe', 'poissons pabda nettoyés', 760, 'g', 'Rincer puis sécher les poissons pabda nettoyés; les assaisonner avec 2 g de curcuma et 3 g de sel prélevés sans briser leur chair.'),
      variant('chingri', 'aux crevettes', 'চিংড়ি সরষে', 'chiṅṛi shorshe', 'grosses crevettes décortiquées', 650, 'g', 'Déveiner les grosses crevettes décortiquées, les mélanger avec 2 g de curcuma et 3 g de sel prélevés puis les garder au froid.'),
      variant('chitol', 'aux darnes de chital', 'চিতল সরষে', 'chital shorshe', 'darnes de chital', 800, 'g', 'Éponger les darnes de chital, les assaisonner avec 2 g de curcuma et 3 g de sel prélevés puis les saisir brièvement dans 15 ml d’huile de moutarde prélevée.'),
      variant('koi', 'au koi', 'কৈ সরষে', 'koi shorshe', 'poissons koi nettoyés', 760, 'g', 'Pratiquer deux incisions sur les poissons koi nettoyés, les frotter avec 2 g de curcuma et 3 g de sel prélevés puis les réserver.'),
      variant('aubergine', 'aux aubergines', 'বেগুন সরষে', 'begun shorshe', 'aubergines longues', 700, 'g', 'Couper les aubergines longues en quartiers, les enduire de 2 g de curcuma et 3 g de sel prélevés puis les dorer dans 20 ml d’huile de moutarde prélevée; réserver.'),
    ],
    stepsBeforeVariant: [
      'Faire tremper quinze minutes les graines de moutarde jaune et noire, puis les mixer à froid avec la moitié des piments verts et 120 ml d’eau prélevée; filtrer cette pâte sans presser les enveloppes amères.',
      'Chauffer l’huile de moutarde restante jusqu’à ce qu’elle fume légèrement, baisser le feu, ajouter les graines de nigelle puis la pâte de moutarde, le curcuma restant et le sel restant.',
    ],
    stepsAfterVariant: [
      'Verser l’eau restante, porter à petit frémissement puis déposer {main} en une seule couche; couvrir et cuire jusqu’à une chair opaque qui se détache facilement, ou jusqu’à tendreté complète pour l’aubergine.',
      'Fendre les piments verts restants, les ajouter à la sauce puis laisser reposer trois minutes hors du feu afin de préserver leur parfum.',
      'Servir immédiatement avec la sauce moutardée, sans retourner une seconde fois les morceaux fragiles ni ajouter d’huile crue non mesurée.',
    ],
    prepTime: 20, cookTime: 25, difficulty: 'Intermédiaire', budget: 'Généreux', season: 'Toute l’année',
    baseCalories: 245, baseProtein: 7, familyScore: 4.9, batchable: false, leftoverFriendly: false,
    tip: 'Moudre la moutarde avec une eau fraîche et filtrer les enveloppes limite son amertume.',
    storage: 'Refroidir rapidement et conserver au maximum vingt-quatre heures au réfrigérateur; réchauffer une seule fois à cœur.',
    emoji: '🐟', palette: ['#D8A821', '#557A35'],
  },
  {
    key: 'chettinad-kuzhambu',
    title: 'Curry Chettinad',
    nativeTitle: 'செட்டிநாடு குழம்பு',
    romanizedTitle: 'Cheṭṭināṭu kuḻampu',
    region: 'Chettinad, Tamil Nadu',
    style: 'Curry torréfié au poivre et au fenouil',
    category: 'Currys tamouls',
    description: 'Une pâte fraîche de coco et épices torréfiées forme un curry sombre et poivré où la garniture mijote avec tomate, échalote et feuilles de curry.',
    culturalNote: 'La cuisine chettiar associe des épices entières précisément torréfiées à des produits du Tamil Nadu. Le poivre noir, le fenouil et les feuilles de curry structurent le plat davantage qu’une chaleur uniforme.',
    baseIngredients: ingredients(
      ['petits oignons rouges', 360, 'g'], ['tomates', 420, 'g'], ['noix de coco râpée', 150, 'g'], ['gingembre frais', 30, 'g'],
      ['ail', 28, 'g'], ['graines de coriandre', 18, 'g'], ['graines de cumin', 8, 'g'], ['graines de fenouil', 9, 'g'],
      ['poivre noir en grains', 9, 'g'], ['piments rouges séchés', 16, 'g'], ['feuilles de curry', 18, 'g'],
      ['curcuma moulu', 5, 'g'], ['huile de sésame', 70, 'ml'], ['eau', 650, 'ml'], ['sel fin', 11, 'g'],
    ),
    variants: [
      variant('poulet', 'au poulet', 'செட்டிநாடு கோழி', 'Cheṭṭināṭu kōḻi', 'morceaux de poulet avec os', 900, 'g', 'Saisir les morceaux de poulet avec os dans 20 ml d’huile de sésame prélevée jusqu’à coloration; ils finiront de cuire dans le kuzhambu.'),
      variant('mouton', 'au mouton', 'செட்டிநாடு மட்டன்', 'Cheṭṭināṭu maṭṭaṉ', 'épaule de mouton', 900, 'g', 'Couper l’épaule de mouton en cubes, la saisir dans 20 ml d’huile de sésame prélevée puis la précuire vingt minutes avec 150 ml d’eau prélevée.'),
      variant('poisson', 'au poisson', 'செட்டிநாடு மீன்', 'Cheṭṭināṭu mīn', 'darnes de poisson ferme', 780, 'g', 'Assaisonner les darnes de poisson ferme avec 3 g de sel et 1 g de curcuma prélevés puis les garder au frais sans les précuire.'),
      variant('crevettes', 'aux crevettes', 'செட்டிநாடு இறால்', 'Cheṭṭināṭu iṟāl', 'crevettes décortiquées', 650, 'g', 'Déveiner les crevettes décortiquées, les mélanger avec 3 g de sel et 1 g de curcuma prélevés puis les réserver au froid.'),
      variant('oeufs', 'aux œufs', 'செட்டிநாடு முட்டை', 'Cheṭṭināṭu muṭṭai', 'œufs durs écalés', 8, 'pièces', 'Inciser les œufs durs écalés puis les dorer dans 15 ml d’huile de sésame prélevée avec 1 g de curcuma; réserver lorsqu’ils sont chauds à cœur.'),
      variant('champignons', 'aux champignons', 'செட்டிநாடு காளான்', 'Cheṭṭināṭu kāḷāṉ', 'pleurotes', 700, 'g', 'Déchirer les pleurotes et les saisir dans 20 ml d’huile de sésame prélevée jusqu’à évaporation complète de leur eau; réserver.'),
      variant('aubergine', 'aux aubergines', 'செட்டிநாடு கத்தரி', 'Cheṭṭināṭu kattari', 'petites aubergines', 720, 'g', 'Fendre les petites aubergines en quatre sans séparer le pédoncule et les dorer dans 20 ml d’huile de sésame prélevée; réserver.'),
      variant('pois-chiches', 'aux pois chiches noirs', 'செட்டிநாடு கொண்டைக்கடலை', 'Cheṭṭināṭu koṇṭaikkaṭalai', 'pois chiches noirs cuits', 650, 'g', 'Égoutter les pois chiches noirs cuits et les faire revenir dans 15 ml d’huile de sésame prélevée jusqu’à ce qu’ils soient chauds et légèrement secs.'),
      variant('jacquier', 'au jacquier jeune', 'செட்டிநாடு பலாக்காய்', 'Cheṭṭināṭu palākkāy', 'jacquier jeune égoutté', 760, 'g', 'Presser et couper le jacquier jeune égoutté, puis le dorer dans 20 ml d’huile de sésame prélevée; réserver.'),
      variant('chou-fleur', 'au chou-fleur', 'செட்டிநாடு காலிஃபிளவர்', 'Cheṭṭināṭu kālipiḷavar', 'fleurettes de chou-fleur', 750, 'g', 'Rôtir les fleurettes de chou-fleur avec 20 ml d’huile de sésame prélevée jusqu’à coloration et début de tendreté; réserver.'),
    ],
    stepsBeforeVariant: [
      'Torréfier noix de coco, coriandre, cumin, fenouil, poivre noir et piments rouges; refroidir puis mixer avec 180 ml d’eau prélevée en une pâte fine.',
      'Chauffer l’huile de sésame restante, faire crépiter la moitié des feuilles de curry, puis brunir les petits oignons; ajouter gingembre, ail, tomates, curcuma restant et sel restant jusqu’à réduction.',
    ],
    stepsAfterVariant: [
      'Ajouter {main} préparé, la pâte d’épices et l’eau restante; couvrir et mijoter jusqu’à cuisson complète, en limitant poisson et crevettes au temps nécessaire pour devenir opaques.',
      'Découvrir et réduire jusqu’à une sauce nappante; froisser les feuilles de curry restantes, les incorporer puis cuire deux minutes.',
      'Laisser reposer cinq minutes, vérifier la tendreté ou la cuisson à cœur de {main}, puis servir sans rajouter de poudre d’épices crue.',
    ],
    prepTime: 35, cookTime: 55, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année',
    baseCalories: 310, baseProtein: 9, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Torréfier chaque épice jusqu’au parfum, et non jusqu’à une couleur noire, préserve la complexité du masala.',
    storage: 'Conserver deux jours au réfrigérateur, vingt-quatre heures pour les versions marines, puis réchauffer une seule fois à cœur.',
    emoji: '🌶️', palette: ['#8D3225', '#E09A37'],
  },
  {
    key: 'sambar-tamil',
    title: 'Sambar du Tamil Nadu',
    nativeTitle: 'சாம்பார்',
    romanizedTitle: 'Sāmbār',
    region: 'Tamil Nadu',
    style: 'Lentilles acidulées aux légumes',
    category: 'Dals et soupes-repas',
    description: 'Des lentilles toor très tendres sont réunies à un légume cuit dans le tamarin et le sambar podi, puis finies par un tempérage de moutarde, fenugrec et curry.',
    culturalNote: 'Le sambar est partagé par plusieurs régions du Sud, avec des équilibres différents. Au Tamil Nadu, le tamarin et le sambar podi donnent une base franche servie avec riz, idli ou dosa.',
    baseIngredients: ingredients(
      ['lentilles toor', 320, 'g'], ['tamarin', 55, 'g'], ['sambar podi', 28, 'g'], ['curcuma moulu', 5, 'g'],
      ['graines de moutarde', 7, 'g'], ['graines de fenugrec', 3, 'g'], ['asafoetida', 1, 'g'], ['feuilles de curry', 16, 'g'],
      ['piments rouges séchés', 10, 'g'], ['huile de sésame', 55, 'ml'], ['eau', 1.7, 'l'], ['sel fin', 12, 'g'],
    ),
    variants: [
      variant('moringa', 'aux pilons de moringa', 'முருங்கைக்காய் சாம்பார்', 'muruṅgaikkāy sāmbār', 'gousses de moringa', 420, 'g', 'Gratter les gousses de moringa, les couper en tronçons et les précuire dix minutes dans 250 ml d’eau prélevée; réserver avec leur eau.'),
      variant('oignons', 'aux petits oignons', 'சின்ன வெங்காய சாம்பார்', 'chiṉṉa veṅkāya sāmbār', 'petits oignons rouges', 380, 'g', 'Peler les petits oignons rouges et les dorer dans 15 ml d’huile de sésame prélevée jusqu’à une surface blonde; réserver.'),
      variant('aubergine', 'aux aubergines', 'கத்தரிக்காய் சாம்பார்', 'kattarikkāy sāmbār', 'petites aubergines', 450, 'g', 'Couper les petites aubergines en quartiers et les saisir dans 15 ml d’huile de sésame prélevée jusqu’à légère coloration; réserver.'),
      variant('radis', 'au radis blanc', 'முள்ளங்கி சாம்பார்', 'muḷḷaṅgi sāmbār', 'radis blanc', 450, 'g', 'Peler le radis blanc, le couper en demi-rondelles et le précuire huit minutes dans 250 ml d’eau prélevée; réserver avec son eau.'),
      variant('citrouille', 'à la citrouille', 'பூசணிக்காய் சாம்பார்', 'pūsaṇikkāy sāmbār', 'citrouille', 520, 'g', 'Peler la citrouille, la couper en cubes de 3 cm et la réserver pour une cuisson courte afin qu’elle conserve sa forme.'),
      variant('gombo', 'aux gombos', 'வெண்டைக்காய் சாம்பார்', 'veṇṭaikkāy sāmbār', 'gombos', 420, 'g', 'Sécher les gombos, couper leurs extrémités et les saisir entiers dans 15 ml d’huile de sésame prélevée jusqu’à disparition de leur mucilage de surface.'),
      variant('tomate', 'aux tomates', 'தக்காளி சாம்பார்', 'takkāḷi sāmbār', 'tomates mûres', 520, 'g', 'Couper les tomates mûres et les cuire dans 15 ml d’huile de sésame prélevée jusqu’à ce qu’elles s’effondrent; réserver leur pulpe.'),
      variant('epinards', 'aux épinards', 'கீரை சாம்பார்', 'kīrai sāmbār', 'épinards', 420, 'g', 'Laver et hacher les épinards, les faire tomber avec une cuillerée d’eau prélevée puis les réserver sans les essorer.'),
      variant('mangue', 'à la mangue verte', 'மாங்காய் சாம்பார்', 'māṅkāy sāmbār', 'mangue verte', 360, 'g', 'Peler la mangue verte et la couper en gros morceaux; la réserver pour la seconde moitié de la cuisson afin qu’elle parfume sans se défaire.'),
      variant('legumes', 'aux légumes mélangés', 'கதம்ப சாம்பார்', 'kadamba sāmbār', 'carottes, haricots et courge', 650, 'g', 'Tailler les carottes, haricots et courge en morceaux réguliers, puis les précuire huit minutes dans 300 ml d’eau prélevée; réserver avec leur eau.'),
    ],
    stepsBeforeVariant: [
      'Rincer les lentilles toor et les cuire avec 900 ml d’eau et le curcuma jusqu’à ce qu’elles s’écrasent; les fouetter en purée souple sans jeter leur liquide.',
      'Faire tremper le tamarin dans 250 ml d’eau chaude prélevée, le presser puis filtrer cette eau; la faire bouillir cinq minutes avec le sambar podi et le sel.',
    ],
    stepsAfterVariant: [
      'Ajouter {main} préparé à l’eau de tamarin et cuire jusqu’à tendreté, puis incorporer les lentilles et toute l’eau restante, y compris celle réservée avec la variante; laisser frémir huit minutes.',
      'Chauffer l’huile de sésame restante, faire éclater moutarde puis fenugrec, ajouter asafoetida, piments rouges et feuilles de curry; verser ce tempérage une seule fois dans le sambar.',
      'Couvrir deux minutes pour fixer les arômes, mélanger et servir très chaud lorsque {main} est tendre et les lentilles parfaitement cuites.',
    ],
    prepTime: 25, cookTime: 50, difficulty: 'Facile', budget: 'Petit', season: 'Toute l’année',
    baseCalories: 340, baseProtein: 18, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Faire bouillir le tamarin avant de le mêler aux lentilles évite de ralentir leur cuisson dans un milieu acide.',
    storage: 'Conserver deux jours au réfrigérateur; ajouter un peu d’eau et porter à frémissement avant de servir.',
    emoji: '🥣', palette: ['#C9792C', '#7B3F28'],
  },
  {
    key: 'biryani-hyderabad',
    title: 'Biryani d’Hyderabad',
    nativeTitle: 'హైదరాబాదీ బిర్యానీ',
    romanizedTitle: 'Haidarābādī biryānī',
    region: 'Hyderabad, Telangana',
    style: 'Riz parfumé cuit en dum',
    category: 'Plats de riz',
    description: 'Du riz basmati partiellement cuit est superposé à une garniture marinée, aux herbes, oignons frits et safran, puis scellé pour une cuisson lente en dum.',
    culturalNote: 'Le biryani hyderabadi reflète la table des Nizams et des techniques indo-persanes. Kacchi et pakki distinguent notamment une viande crue marinée d’une garniture déjà cuite avant le montage.',
    baseIngredients: ingredients(
      ['riz basmati', 650, 'g'], ['oignons', 420, 'g'], ['yaourt entier', 300, 'g'], ['gingembre frais', 34, 'g'],
      ['ail', 30, 'g'], ['menthe fraîche', 45, 'g'], ['coriandre fraîche', 45, 'g'], ['piments verts', 18, 'g'],
      ['cardamome verte', 7, 'g'], ['cannelle', 5, 'g'], ['clous de girofle', 3, 'g'], ['feuilles de laurier', 4, 'pièces'],
      ['safran', 0.5, 'g'], ['lait entier', 120, 'ml'], ['ghee', 90, 'g'], ['eau', 2.5, 'l'], ['sel fin', 16, 'g'],
    ),
    variants: [
      variant('agneau-marine', 'à l’agneau longuement mariné', 'మరినేట్ మటన్ బిర్యానీ', 'marinēṭ maṭan biryānī', 'épaule d’agneau', 900, 'g', 'Mariner quatre heures l’épaule d’agneau avec le yaourt, gingembre, ail, piments verts, 5 g de sel et la moitié de menthe et coriandre, puis la braiser jusqu’à ce qu’elle soit presque tendre et sans zone crue.'),
      variant('pakki-mouton', 'pakki au mouton', 'పక్కి మటన్ బిర్యానీ', 'pakki maṭan biryānī', 'épaule de mouton', 900, 'g', 'Mariner l’épaule de mouton avec le yaourt, gingembre, ail, piments verts et 5 g de sel, puis la cuire à couvert jusqu’à tendreté complète et réduction de son jus.'),
      variant('poulet', 'au poulet', 'చికెన్ బిర్యానీ', 'chiken biryānī', 'hauts de cuisse de poulet', 900, 'g', 'Mariner les hauts de cuisse de poulet deux heures avec le yaourt, gingembre, ail, piments verts et 5 g de sel; les saisir puis les cuire jusqu’à 74 °C à cœur.'),
      variant('chevre', 'à la chèvre', 'మేక మాంసం బిర్యానీ', 'mēka mānsaṃ biryānī', 'épaule de chèvre', 900, 'g', 'Mariner l’épaule de chèvre quatre heures avec le yaourt, gingembre, ail, piments verts et 5 g de sel, puis la braiser jusqu’à tendreté avant le montage.'),
      variant('boeuf', 'au bœuf du Deccan', 'బీఫ్ బిర్యానీ', 'bīph biryānī', 'paleron de bœuf', 900, 'g', 'Mariner le paleron de bœuf avec le yaourt, gingembre, ail, piments verts et 5 g de sel, puis le braiser jusqu’à ce qu’il soit tendre et entièrement cuit.'),
      variant('poisson', 'au poisson', 'చేప బిర్యానీ', 'chēpa biryānī', 'filets de poisson ferme', 760, 'g', 'Mariner les filets de poisson ferme vingt minutes avec tout le yaourt, le gingembre, l’ail, les piments verts et 5 g de sel; les saisir trente secondes par face et faire frémir l’excédent de marinade avant le dum.'),
      variant('crevettes', 'aux crevettes', 'రొయ్యల బిర్యానీ', 'royyala biryānī', 'grosses crevettes décortiquées', 650, 'g', 'Mariner les crevettes vingt minutes avec tout le yaourt, le gingembre, l’ail, les piments verts et 5 g de sel; les saisir trente secondes et faire frémir l’excédent de marinade avant le dum.'),
      variant('oeufs', 'aux œufs', 'గుడ్డు బిర్యానీ', 'guḍḍu biryānī', 'œufs durs écalés', 8, 'pièces', 'Inciser les œufs durs écalés, les enrober avec tout le yaourt, le gingembre, l’ail, les piments verts et 3 g de sel, puis les rôtir au four jusqu’à ce que l’enrobage soit pris.'),
      variant('legumes', 'aux légumes', 'కూరగాయల బిర్యానీ', 'kūragāyala biryānī', 'carottes, haricots et chou-fleur', 800, 'g', 'Mariner carottes, haricots et chou-fleur trente minutes avec le yaourt, gingembre, ail, piments verts et 4 g de sel, puis les rôtir jusqu’à mi-cuisson.'),
      variant('jacquier', 'au jacquier jeune', 'పనస బిర్యానీ', 'panasa biryānī', 'jacquier jeune égoutté', 800, 'g', 'Presser le jacquier jeune égoutté, le mariner une heure avec le yaourt, gingembre, ail, piments verts et 4 g de sel, puis le saisir jusqu’à coloration.'),
    ],
    stepsBeforeVariant: [
      'Rincer puis faire tremper le riz basmati trente minutes; frire les oignons dans 60 g de ghee jusqu’à brunissement, les égoutter et réserver séparément ghee et oignons.',
      'Porter l’eau à ébullition avec cardamome, cannelle, clous de girofle, laurier et le sel restant; y cuire le riz jusqu’aux deux tiers, puis l’égoutter sans le rincer.',
    ],
    stepsAfterVariant: [
      'Dans une cocotte, déposer {main} préparé avec sa marinade, puis alterner riz, oignons frits, menthe et coriandre restantes sans tasser.',
      'Infuser le safran dans le lait chaud, le répartir avec le ghee réservé et les 30 g de ghee restants; sceller la cocotte et cuire en dum vingt-cinq minutes à feu très doux.',
      'Laisser reposer quinze minutes, vérifier que {main} est intégralement cuit, puis soulever le riz par couches et servir sans remélanger brutalement.',
    ],
    prepTime: 45, cookTime: 75, difficulty: 'Intermédiaire', budget: 'Généreux', season: 'Toute l’année',
    baseCalories: 740, baseProtein: 13, familyScore: 5, batchable: true, leftoverFriendly: true,
    tip: 'Égoutter le riz aux deux tiers de cuisson lui permet de finir en dum sans devenir pâteux.',
    storage: 'Refroidir rapidement en portions, conserver vingt-quatre heures au réfrigérateur et réchauffer une seule fois jusqu’à vapeur à cœur.',
    emoji: '🍚', palette: ['#D39A2F', '#7B3425'],
  },
  {
    key: 'salan-hyderabad',
    title: 'Salan d’Hyderabad',
    nativeTitle: 'హైదరాబాదీ సాలన్',
    romanizedTitle: 'Haidarābādī sālan',
    region: 'Hyderabad, Telangana',
    style: 'Sauce aigre aux arachides, sésame et coco',
    category: 'Currys de légumes',
    description: 'Une pâte grillée d’arachide, sésame et coco épaissit une sauce au tamarin où la garniture est d’abord saisie puis mijotée jusqu’à tendreté.',
    culturalNote: 'Mirchi ka salan accompagne classiquement le biryani hyderabadi. Sa sauce complexe conjugue gras des graines, acidité du tamarin et amertume légère des piments longs.',
    baseIngredients: ingredients(
      ['cacahuètes non salées', 120, 'g'], ['graines de sésame', 70, 'g'], ['noix de coco râpée', 100, 'g'],
      ['oignons', 320, 'g'], ['gingembre frais', 26, 'g'], ['ail', 24, 'g'], ['tamarin', 55, 'g'],
      ['graines de cumin', 8, 'g'], ['graines de moutarde', 6, 'g'], ['curcuma moulu', 5, 'g'],
      ['piment rouge moulu', 7, 'g'], ['huile d’arachide', 75, 'ml'], ['eau', 750, 'ml'], ['sel fin', 11, 'g'],
    ),
    variants: [
      variant('mirchi', 'aux longs piments verts', 'మిర్చి కా సాలన్', 'mirchi kā sālan', 'longs piments verts doux', 520, 'g', 'Inciser les longs piments verts doux, retirer une partie des graines et les saisir dans 25 ml d’huile d’arachide prélevée jusqu’à cloques; réserver.'),
      variant('aubergine', 'aux petites aubergines', 'బగారా బైంగన్', 'baghārā baiṅgan', 'petites aubergines', 700, 'g', 'Fendre les petites aubergines en quatre sans séparer le pédoncule, puis les dorer dans 25 ml d’huile d’arachide prélevée; réserver.'),
      variant('gombo', 'aux gombos', 'బెండకాయ సాలన్', 'beṇḍakāya sālan', 'gombos', 520, 'g', 'Sécher les gombos et les saisir entiers dans 25 ml d’huile d’arachide prélevée jusqu’à ce que leur surface ne soit plus mucilagineuse.'),
      variant('tomates', 'aux tomates farcies', 'టమాటా సాలన్', 'ṭamāṭā sālan', 'petites tomates fermes', 650, 'g', 'Évider légèrement les petites tomates fermes et les saisir sur leur face coupée dans 20 ml d’huile d’arachide prélevée; réserver.'),
      variant('oignons', 'aux petits oignons', 'ఉల్లి సాలన్', 'ulli sālan', 'petits oignons rouges', 520, 'g', 'Peler les petits oignons rouges et les dorer dans 25 ml d’huile d’arachide prélevée jusqu’à coloration sur plusieurs faces.'),
      variant('pommes-terre', 'aux petites pommes de terre', 'ఆలూ సాలన్', 'ālū sālan', 'petites pommes de terre', 700, 'g', 'Cuire les petites pommes de terre à couvert avec 200 ml d’eau prélevée jusqu’à mi-tendreté, les égoutter puis les dorer dans 20 ml d’huile d’arachide prélevée.'),
      variant('oeufs', 'aux œufs', 'గుడ్డు సాలన్', 'guḍḍu sālan', 'œufs durs écalés', 8, 'pièces', 'Inciser les œufs durs écalés puis les dorer dans 20 ml d’huile d’arachide prélevée avec 1 g de curcuma; réserver lorsqu’ils sont chauds à cœur.'),
      variant('paneer', 'au paneer', 'పనీర్ సాలన్', 'panīr sālan', 'paneer', 600, 'g', 'Tailler le paneer en cubes et le saisir sur deux faces dans 20 ml d’huile d’arachide prélevée; réserver sans couvrir.'),
      variant('chou-fleur', 'au chou-fleur', 'కాలీఫ్లవర్ సాలన్', 'kālīphlavar sālan', 'fleurettes de chou-fleur', 700, 'g', 'Rôtir les fleurettes de chou-fleur avec 20 ml d’huile d’arachide prélevée jusqu’à coloration et mi-tendreté; réserver.'),
      variant('courge', 'à la courge', 'గుమ్మడికాయ సాలన్', 'gummaḍikāya sālan', 'courge musquée', 700, 'g', 'Peler la courge musquée, la couper en gros cubes et la dorer dans 20 ml d’huile d’arachide prélevée; réserver.'),
    ],
    stepsBeforeVariant: [
      'Torréfier séparément cacahuètes, sésame et noix de coco; refroidir puis mixer avec 250 ml d’eau prélevée pour obtenir une pâte sans grains durs.',
      'Chauffer l’huile d’arachide restante, faire éclater cumin et moutarde, brunir les oignons puis ajouter gingembre, ail, curcuma, piment rouge et sel; cuire jusqu’à parfum net.',
    ],
    stepsAfterVariant: [
      'Ajouter la pâte de graines, {main} préparé et l’eau restante; couvrir et mijoter doucement jusqu’à ce que {main} soit tendre et la sauce onctueuse.',
      'Délayer le tamarin dans une louche de sauce, le filtrer dans la cocotte puis cuire huit minutes afin d’éliminer son goût cru sans séparer les huiles.',
      'Laisser reposer cinq minutes, remuer depuis le fond et servir le salan chaud avec {main} réparti une seule fois.',
    ],
    prepTime: 35, cookTime: 45, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année',
    baseCalories: 540, baseProtein: 13, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Refroidir arachides et sésame avant mixage donne une pâte fine plutôt qu’une masse huileuse.',
    storage: 'Conserver deux jours au réfrigérateur et réchauffer à feu doux en ajoutant un peu d’eau si la sauce épaissit.',
    emoji: '🥜', palette: ['#A95A2A', '#D5B14A'],
  },
  {
    key: 'gongura-andhra',
    title: 'Curry au gongura d’Andhra',
    nativeTitle: 'గోంగూర కూర',
    romanizedTitle: 'Gōngūra kūra',
    region: 'Andhra Pradesh et Telangana',
    style: 'Curry acidulé aux feuilles d’oseille',
    category: 'Currys télougous',
    description: 'Les feuilles de gongura sont fondues puis pilées avant d’enrober une garniture cuite dans un masala d’oignon, ail, piment et coriandre.',
    culturalNote: 'Le gongura, une roselle aux feuilles acidulées, est fortement associé aux cuisines télougoues. Son acidité naturelle remplace souvent tomate ou tamarin et demande une cuisson qui concentre sans ternir.',
    baseIngredients: ingredients(
      ['feuilles de gongura', 650, 'g'], ['oignons rouges', 360, 'g'], ['gingembre frais', 28, 'g'], ['ail', 30, 'g'],
      ['piments rouges séchés', 14, 'g'], ['piments verts', 18, 'g'], ['graines de coriandre', 14, 'g'],
      ['graines de cumin', 8, 'g'], ['curcuma moulu', 5, 'g'], ['huile d’arachide', 75, 'ml'], ['eau', 500, 'ml'], ['sel fin', 11, 'g'],
    ),
    variants: [
      variant('mouton', 'au mouton', 'గోంగూర మటన్', 'gōngūra maṭan', 'épaule de mouton', 900, 'g', 'Couper l’épaule de mouton en cubes et la saisir dans 25 ml d’huile d’arachide prélevée; ajouter 120 ml d’eau prélevée et précuire vingt minutes.'),
      variant('chevre', 'à la chèvre', 'గోంగూర మేకమాంసం', 'gōngūra mēkamānsaṃ', 'épaule de chèvre', 900, 'g', 'Tailler l’épaule de chèvre en cubes, la colorer dans 25 ml d’huile d’arachide prélevée puis la précuire vingt minutes avec 120 ml d’eau prélevée.'),
      variant('poulet', 'au poulet', 'గోంగూర చికెన్', 'gōngūra chiken', 'morceaux de poulet', 850, 'g', 'Saisir les morceaux de poulet dans 25 ml d’huile d’arachide prélevée jusqu’à coloration; réserver pour finir leur cuisson dans la sauce.'),
      variant('crevettes', 'aux crevettes', 'గోంగూర రొయ్యలు', 'gōngūra royyalu', 'crevettes décortiquées', 650, 'g', 'Déveiner les crevettes décortiquées, les mélanger avec 2 g de curcuma et 3 g de sel prélevés puis les garder au froid.'),
      variant('poisson', 'au poisson', 'గోంగూర చేప', 'gōngūra chēpa', 'darnes de poisson ferme', 760, 'g', 'Assaisonner les darnes de poisson ferme avec 2 g de curcuma et 3 g de sel prélevés puis les réserver au froid sans les superposer.'),
      variant('dal', 'aux lentilles toor', 'గోంగూర పప్పు', 'gōngūra pappu', 'lentilles toor cuites', 650, 'g', 'Égoutter les lentilles toor cuites en conservant leur jus, les fouetter en purée épaisse puis les réserver pour les incorporer au masala.'),
      variant('pois-chiches', 'aux pois chiches noirs', 'గోంగూర శనగలు', 'gōngūra śanagalu', 'pois chiches noirs cuits', 620, 'g', 'Égoutter les pois chiches noirs cuits et les faire revenir dans 20 ml d’huile d’arachide prélevée jusqu’à légère coloration; réserver.'),
      variant('champignons', 'aux champignons', 'గోంగూర పుట్టగొడుగులు', 'gōngūra puṭṭagoḍugulu', 'pleurotes', 700, 'g', 'Déchirer les pleurotes et les saisir dans 20 ml d’huile d’arachide prélevée jusqu’à évaporation de leur eau; réserver.'),
      variant('paneer', 'au paneer', 'గోంగూర పనీర్', 'gōngūra panīr', 'paneer', 600, 'g', 'Tailler le paneer en cubes et le dorer dans 20 ml d’huile d’arachide prélevée sur deux faces; réserver.'),
      variant('aubergine', 'aux aubergines', 'గోంగూర వంకాయ', 'gōngūra vaṅkāya', 'petites aubergines', 700, 'g', 'Fendre les petites aubergines en quatre et les dorer dans 20 ml d’huile d’arachide prélevée; réserver pour finir leur cuisson dans le curry.'),
    ],
    stepsBeforeVariant: [
      'Laver les feuilles de gongura et les faire tomber à sec avec les piments verts jusqu’à évaporation de leur eau; refroidir puis les piler en pâte grossière.',
      'Torréfier coriandre, cumin et piments rouges; les moudre, puis brunir les oignons dans l’huile d’arachide restante avec gingembre, ail, curcuma restant et sel restant.',
    ],
    stepsAfterVariant: [
      'Ajouter {main} préparé et l’eau restante au masala; pour la variante aux lentilles toor, incorporer aussi tout leur jus de cuisson réservé. Couvrir et cuire jusqu’à tendreté complète, ou seulement jusqu’à opacité pour poisson et crevettes.',
      'Incorporer la pâte de gongura et les épices moulues, puis mijoter dix minutes sans forte ébullition jusqu’à ce que l’acidité se fonde dans la sauce.',
      'Vérifier la cuisson à cœur de {main}, laisser reposer cinq minutes et servir chaud sans ajouter de tamarin ou de citron absent de la recette.',
    ],
    prepTime: 30, cookTime: 55, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Été',
    baseCalories: 250, baseProtein: 8, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Cuire le gongura jusqu’à évaporation de son eau concentre son acidité sans nécessiter de tamarin.',
    storage: 'Conserver deux jours au réfrigérateur, vingt-quatre heures pour les variantes marines, et réchauffer une seule fois à cœur.',
    emoji: '🌿', palette: ['#587A35', '#A63A2A'],
  },
  {
    key: 'bisi-bele-bath',
    title: 'Bisi bele bath du Karnataka',
    nativeTitle: 'ಬಿಸಿ ಬೇಳೆ ಬಾತ್',
    romanizedTitle: 'Bisi bēḷe bāt',
    region: 'Karnataka',
    style: 'Riz et lentilles épicés en plat unique',
    category: 'Plats de riz et dal',
    description: 'Riz et lentilles toor cuisent séparément avant d’être réunis aux légumes, au tamarin et à un masala torréfié, avec une texture souple servie très chaude.',
    culturalNote: 'Bisi bele bath signifie littéralement riz chaud aux lentilles en kannada. Le plat domestique du Karnataka se distingue du sambar rice par son masala grillé et sa texture volontairement moelleuse.',
    baseIngredients: ingredients(
      ['riz sona masuri', 360, 'g'], ['lentilles toor', 260, 'g'], ['carottes', 220, 'g'], ['haricots verts', 200, 'g'],
      ['oignons', 220, 'g'], ['tamarin', 50, 'g'], ['graines de coriandre', 16, 'g'], ['graines de cumin', 8, 'g'],
      ['cannelle', 4, 'g'], ['clous de girofle', 2, 'g'], ['piments rouges séchés', 14, 'g'],
      ['noix de coco râpée', 90, 'g'], ['ghee', 65, 'g'], ['graines de moutarde', 6, 'g'],
      ['feuilles de curry', 16, 'g'], ['eau', 2.2, 'l'], ['sel fin', 13, 'g'],
    ),
    variants: [
      variant('classique', 'classique de Bengaluru', 'ಬೆಂಗಳೂರು ಬಿಸಿ ಬೇಳೆ ಬಾತ್', 'Beṅgaḷūru bisi bēḷe bāt', 'petits pois', 220, 'g', 'Blanchir les petits pois trois minutes dans 150 ml d’eau prélevée puis les égoutter; réserver leur eau pour la cuisson finale.'),
      variant('aubergine', 'aux aubergines', 'ಬದನೆಕಾಯಿ ಬಿಸಿ ಬೇಳೆ ಬಾತ್', 'badnekāyi bisi bēḷe bāt', 'petites aubergines', 350, 'g', 'Couper les petites aubergines en quartiers et les dorer dans 15 g de ghee prélevé jusqu’à légère coloration; réserver.'),
      variant('moringa', 'aux pilons de moringa', 'ನುಗ್ಗೆಕಾಯಿ ಬಿಸಿ ಬೇಳೆ ಬಾತ್', 'nuggekāyi bisi bēḷe bāt', 'gousses de moringa', 360, 'g', 'Gratter les gousses de moringa, les couper en tronçons et les précuire dix minutes dans 250 ml d’eau prélevée; réserver avec leur eau.'),
      variant('dolique', 'aux doliques', 'ಅವರೆಕಾಳು ಬಿಸಿ ಬೇಳೆ ಬಾತ್', 'avarekāḷu bisi bēḷe bāt', 'doliques cuits', 360, 'g', 'Égoutter les doliques cuits et les réchauffer cinq minutes dans 150 ml d’eau prélevée; réserver avec ce liquide.'),
      variant('citrouille', 'à la citrouille', 'ಕುಂಬಳಕಾಯಿ ಬಿಸಿ ಬೇಳೆ ಬಾತ್', 'kumbaḷakāyi bisi bēḷe bāt', 'citrouille', 420, 'g', 'Peler la citrouille, la couper en cubes de 3 cm et la réserver pour une cuisson courte afin qu’elle conserve sa forme.'),
      variant('patate-douce', 'à la patate douce', 'ಗೆಣಸು ಬಿಸಿ ಬೇಳೆ ಬಾತ್', 'geṇasu bisi bēḷe bāt', 'patate douce', 420, 'g', 'Peler la patate douce, la couper en cubes et la précuire six minutes dans 180 ml d’eau prélevée; réserver avec son eau.'),
      variant('chou-rave', 'au chou-rave', 'ನವಿಲುಕೋಸು ಬಿಸಿ ಬೇಳೆ ಬಾತ್', 'navilukōsu bisi bēḷe bāt', 'chou-rave', 380, 'g', 'Peler le chou-rave, le couper en petits cubes et le précuire huit minutes dans 180 ml d’eau prélevée; réserver avec son eau.'),
      variant('cacahuetes', 'aux cacahuètes', 'ಕಡಲೆಕಾಯಿ ಬಿಸಿ ಬೇಳೆ ಬಾತ್', 'kaḍalekāyi bisi bēḷe bāt', 'cacahuètes non salées', 120, 'g', 'Griller les cacahuètes non salées à sec jusqu’à parfum net, les frotter pour retirer les peaux lâches puis les réserver.'),
      variant('noix-cajou', 'aux noix de cajou', 'ಗೋಡಂಬಿ ಬಿಸಿ ಬೇಳೆ ಬಾತ್', 'gōḍambi bisi bēḷe bāt', 'noix de cajou', 110, 'g', 'Dorer les noix de cajou dans 15 g de ghee prélevé, les égoutter puis les réserver pour le dernier mélange.'),
      variant('methi', 'aux feuilles de fenugrec', 'ಮೆಂತ್ಯ ಬಿಸಿ ಬೇಳೆ ಬಾತ್', 'menthya bisi bēḷe bāt', 'feuilles de fenugrec', 180, 'g', 'Laver et hacher les feuilles de fenugrec, les faire tomber dans 10 g de ghee prélevé jusqu’à disparition de leur amertume crue puis réserver.'),
    ],
    stepsBeforeVariant: [
      'Rincer séparément riz sona masuri et lentilles toor; les cuire dans 1,4 l d’eau jusqu’à grains très tendres, puis les mélanger sans les réduire totalement en purée.',
      'Torréfier coriandre, cumin, cannelle, clous, piments rouges et noix de coco; refroidir et moudre, puis faire tremper le tamarin dans 250 ml d’eau prélevée et filtrer son jus.',
    ],
    stepsAfterVariant: [
      'Cuire oignons, carottes et haricots verts dans 25 g de ghee avec 250 ml d’eau encore inutilisée; ajouter {main} préparé sans son éventuelle eau réservée et poursuivre jusqu’à tendreté de tous les légumes.',
      'Réunir riz-lentilles, légumes, masala moulu, jus de tamarin, sel, toute l’eau encore inutilisée et toute eau réservée avec {main}; mijoter dix minutes en remuant pour obtenir une consistance souple.',
      'Faire éclater la moutarde dans le ghee restant avec les feuilles de curry, verser ce tempérage une seule fois et servir le bisi bele bath brûlant.',
    ],
    prepTime: 30, cookTime: 55, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année',
    baseCalories: 760, baseProtein: 19, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Garder de l’eau chaude disponible permet de conserver la texture souple attendue pendant le repos.',
    storage: 'Conserver deux jours au réfrigérateur; détendre avec de l’eau et porter à vapeur avant de servir.',
    emoji: '🍚', palette: ['#B75B28', '#E2B443'],
  },
  {
    key: 'undhiyu-gujarat',
    variantPosition: 2,
    title: 'Undhiyu du Gujarat',
    nativeTitle: 'ઊંધિયું',
    romanizedTitle: 'Ūndhiyuṁ',
    region: 'Surat et Saurashtra, Gujarat',
    style: 'Mélange hivernal de légumes et muthiya',
    category: 'Plats végétariens',
    description: 'Légumes d’hiver, haricots et muthiya au fenugrec cuisent en couches avec un masala vert de coco, coriandre et ail jusqu’à tendreté sans se transformer en purée.',
    culturalNote: 'Le nom undhiyu évoque la cuisson renversée en pot de terre. La version surti réunit les produits d’hiver d’Uttarayan et exige un ordre précis selon la fermeté des légumes.',
    baseIngredients: ingredients(
      ['petites aubergines', 420, 'g'], ['igname violette', 380, 'g'], ['bananes plantain vertes', 360, 'g'],
      ['haricots surti papdi', 420, 'g'], ['pois d’Angole frais', 220, 'g'], ['farine de pois chiche', 180, 'g'],
      ['feuilles de fenugrec', 180, 'g'], ['noix de coco râpée', 140, 'g'], ['coriandre fraîche', 70, 'g'],
      ['ail', 26, 'g'], ['gingembre frais', 26, 'g'], ['piments verts', 18, 'g'], ['graines de carambole', 5, 'g'],
      ['huile d’arachide', 100, 'ml'], ['sucre jaggery', 30, 'g'], ['jus de citron', 55, 'ml'], ['eau', 450, 'ml'], ['sel fin', 13, 'g'],
    ),
    variants: [
      variant('surti', 'surti classique', 'સુરતી ઊંધિયું', 'suratī ūndhiyuṁ', 'pommes de terre grenaille', 500, 'g', 'Peler les pommes de terre grenaille, les inciser sans les séparer et les farcir d’une cuillerée de masala vert préparé; réserver.'),
      variant('matla', 'cuit lentement façon matla', 'માટલા ઊંધિયું', 'māṭlā ūndhiyuṁ', 'graines de fenouil', 8, 'g', 'Torréfier les graines de fenouil à sec et les écraser légèrement; les réserver, puis prévoir une cocotte lourde hermétiquement couverte pour reproduire la cuisson lente du matla.'),
      variant('kathiawadi', 'façon Kathiawar', 'કાઠિયાવાડી ઊંધિયું', 'kāṭhiyāvāḍī ūndhiyuṁ', 'piment vert supplémentaire', 30, 'g', 'Hacher très finement le piment vert supplémentaire puis le réserver pour le répartir avec le masala vert dans les couches de légumes.'),
      variant('patate-douce', 'à la patate douce', 'શક્કરિયા ઊંધિયું', 'śakkariyā ūndhiyuṁ', 'patates douces', 480, 'g', 'Peler les patates douces et les couper en gros cubes; les saisir dans 20 ml d’huile d’arachide prélevée puis réserver.'),
      variant('taro', 'au taro', 'અરબી ઊંધિયું', 'arabī ūndhiyuṁ', 'racines de taro', 460, 'g', 'Cuire les racines de taro dix minutes à couvert avec 180 ml d’eau prélevée, les refroidir, les peler puis les dorer dans 20 ml d’huile d’arachide prélevée.'),
      variant('papdi', 'riche en papdi', 'પાપડી ઊંધિયું', 'pāpaḍī ūndhiyuṁ', 'haricots papdi supplémentaires', 320, 'g', 'Équeuter les haricots papdi supplémentaires et retirer leurs fils, puis les mélanger aux haricots de base pour la cuisson en couches.'),
      variant('muthiya', 'riche en muthiya', 'મુઠિયા ઊંધિયું', 'muṭhiyā ūndhiyuṁ', 'muthiya au fenugrec cuits', 280, 'g', 'Réchauffer les muthiya au fenugrec cuits huit minutes à la vapeur puis les laisser sécher deux minutes; les réserver pour les couches de légumes.'),
      variant('cacahuetes', 'aux cacahuètes', 'શીંગ ઊંધિયું', 'śīṅg ūndhiyuṁ', 'cacahuètes grillées', 120, 'g', 'Moudre grossièrement les cacahuètes grillées et les réserver pour les répartir entièrement avec le masala vert entre les couches de légumes.'),
      variant('sesame', 'au sésame', 'તલ ઊંધિયું', 'tal ūndhiyuṁ', 'graines de sésame', 80, 'g', 'Griller les graines de sésame à sec, les moudre grossièrement puis les réserver pour les répartir entièrement dans les couches de légumes.'),
      variant('pois-chiches', 'aux pois chiches verts', 'લીલા ચણા ઊંધિયું', 'līlā chaṇā ūndhiyuṁ', 'pois chiches verts', 320, 'g', 'Cuire les pois chiches verts cinq minutes à couvert avec 120 ml d’eau prélevée, les égoutter puis les réserver pour la couche de légumineuses.'),
    ],
    stepsBeforeVariant: [
      'Mixer noix de coco, coriandre, ail, gingembre, piments verts, jaggery, jus de citron, 40 ml d’huile et 7 g de sel; farcir les aubergines incisées avec une partie de ce masala vert.',
      'Pétrir farine de pois chiche, feuilles de fenugrec, carambole, 30 ml d’huile, 4 g de sel et 120 ml d’eau prélevée; former des muthiya et les cuire à la vapeur douze minutes.',
    ],
    stepsAfterVariant: [
      'Chauffer l’huile restante, déposer igname, plantain, haricots surti papdi, pois d’Angole et {main} préparé, puis répartir le reste du masala vert entre les couches.',
      'Ajouter l’eau restante, couvrir hermétiquement et cuire à feu doux jusqu’à tendreté; poser aubergines et muthiya dans la seconde moitié pour qu’ils restent entiers.',
      'Ajouter les 2 g de sel restants, soulever délicatement depuis le fond et servir chaud sans écraser les légumes ni répéter le masala.',
    ],
    prepTime: 55, cookTime: 65, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Hiver',
    baseCalories: 800, baseProtein: 17, familyScore: 4.9, batchable: true, leftoverFriendly: true,
    tip: 'Superposer du plus ferme au plus fragile est essentiel pour garder chaque légume identifiable.',
    storage: 'Conserver deux jours au réfrigérateur et réchauffer à couvert avec une cuillerée d’eau, une seule fois.',
    emoji: '🥘', palette: ['#568A3C', '#D0A63B'],
  },
  {
    key: 'misal-maharashtra',
    variantPosition: 2,
    title: 'Misal pav du Maharashtra',
    nativeTitle: 'मिसळ पाव',
    romanizedTitle: 'Misaḷ pāv',
    region: 'Maharashtra',
    style: 'Pousses épicées, tarri et pain',
    category: 'Plats de légumineuses',
    description: 'Des haricots matki germés mijotent dans un usal épicé, nappé d’une tarri rouge puis servi avec pav, oignon, coriandre et citron.',
    culturalNote: 'Misal change nettement entre Kolhapur, Pune, Nashik et Mumbai. Le montage distingue l’usal de légumineuses, le jus pimenté appelé tarri ou kat, et les garnitures croquantes.',
    baseIngredients: ingredients(
      ['haricots matki germés', 650, 'g'], ['oignons', 360, 'g'], ['tomates', 360, 'g'], ['noix de coco râpée', 100, 'g'],
      ['gingembre frais', 28, 'g'], ['ail', 28, 'g'], ['goda masala', 16, 'g'], ['piment rouge moulu', 10, 'g'],
      ['curcuma moulu', 5, 'g'], ['huile d’arachide', 90, 'ml'], ['eau', 900, 'ml'], ['sel fin', 12, 'g'],
      ['pav de blé', 8, 'pièces'], ['coriandre fraîche', 55, 'g'], ['citron', 2, 'pièces'],
    ),
    variants: [
      variant('kolhapuri', 'kolhapuri très relevée', 'कोल्हापुरी मिसळ', 'Kolhāpurī misaḷ', 'masala Kolhapuri', 28, 'g', 'Torréfier le masala Kolhapuri trente secondes dans 15 ml d’huile d’arachide prélevée, puis le réserver sans le brûler pour assaisonner la tarri au montage.'),
      variant('puneri', 'puneri douce', 'पुणेरी मिसळ', 'Puṇērī misaḷ', 'pommes de terre cuites', 360, 'g', 'Écraser grossièrement les pommes de terre cuites et les réchauffer avec 10 ml d’huile d’arachide prélevée; réserver pour le fond de chaque bol au montage.'),
      variant('nashik', 'façon Nashik', 'नाशिक मिसळ', 'Nāśik misaḷ', 'masala kala', 24, 'g', 'Faire revenir le masala kala dans 15 ml d’huile d’arachide prélevée jusqu’à parfum net, puis le réserver pour assaisonner la sauce de Nashik au montage.'),
      variant('nagpuri', 'nagpuri au tarri', 'नागपुरी तर्री मिसळ', 'Nāgpurī tarrī misaḷ', 'huile pimentée tarri', 70, 'ml', 'Chauffer l’huile pimentée tarri à feu doux jusqu’à frémissement, sans la brûler, puis la réserver pour napper chaque portion une seule fois.'),
      variant('mumbai', 'façon Mumbai au farsan', 'मुंबई मिसळ', 'Mumbaī misaḷ', 'farsan de pois chiche', 180, 'g', 'Réchauffer le farsan de pois chiche deux minutes au four pour le rendre croustillant, puis le garder au sec jusqu’au montage.'),
      variant('moong', 'aux pousses de moong', 'मूग मिसळ', 'Mūg misaḷ', 'haricots moong germés', 420, 'g', 'Rincer les haricots moong germés, les cuire huit minutes à la vapeur puis les réserver encore fermes.'),
      variant('chana', 'aux pois chiches noirs', 'काळा चणा मिसळ', 'Kāḷā chaṇā misaḷ', 'pois chiches noirs cuits', 420, 'g', 'Égoutter les pois chiches noirs cuits et les réchauffer dans 120 ml d’eau prélevée pendant cinq minutes; réserver.'),
      variant('poha', 'avec poha', 'पोहे मिसळ', 'Pōhē misaḷ', 'riz poha', 220, 'g', 'Rincer rapidement le riz poha, l’égoutter dix minutes puis le cuire à la vapeur cinq minutes; réserver sans le tasser.'),
      variant('yaourt', 'au yaourt', 'दही मिसळ', 'Dahī misaḷ', 'yaourt entier', 260, 'g', 'Fouetter le yaourt entier jusqu’à texture lisse et le garder froid; il sera ajouté au montage sans être chauffé.'),
      variant('sev', 'au sev fin', 'शेव मिसळ', 'Śēv misaḷ', 'sev fin de pois chiche', 160, 'g', 'Étaler le sev fin de pois chiche sur une plaque et le réchauffer deux minutes au four, puis le réserver au sec pour le montage.'),
    ],
    stepsBeforeVariant: [
      'Cuire les haricots matki germés avec 500 ml d’eau, curcuma et 5 g de sel jusqu’à tendreté en gardant les graines entières; réserver haricots et liquide.',
      'Brunir la moitié des oignons et toute la noix de coco dans 45 ml d’huile, ajouter gingembre et ail, puis mixer avec tomates, goda masala et piment rouge; cuire cette pâte jusqu’à séparation de l’huile.',
    ],
    stepsAfterVariant: [
      'Ajouter les matki avec leur liquide, l’eau restante, l’huile d’arachide restante et le sel restant à la pâte épicée; mijoter quinze minutes pour obtenir un usal tendre et une tarri suffisamment fluide.',
      'Réchauffer les pav de blé au four, hacher la coriandre, émincer les oignons restants et couper les citrons en quartiers, en gardant chaque élément séparé.',
      'Monter chaque bol une seule fois avec usal, tarri, {main}, oignon et coriandre; servir aussitôt avec pav chaud et quartiers de citron.',
    ],
    prepTime: 30, cookTime: 45, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année',
    baseCalories: 545, baseProtein: 21, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Garder garnitures sèches et tarri séparées jusqu’au service préserve les contrastes du misal.',
    storage: 'Conserver l’usal deux jours au réfrigérateur et les garnitures au sec séparément; réchauffer l’usal à frémissement.',
    emoji: '🥣', palette: ['#A92F23', '#E0A537'],
  },
  {
    key: 'litti-chokha',
    variantPosition: 2,
    title: 'Litti chokha du Bihar',
    nativeTitle: 'लिट्टी चोखा',
    romanizedTitle: 'Liṭṭī chokhā',
    region: 'Bihar et Jharkhand',
    style: 'Boules de blé farcies au sattu et légumes fumés',
    category: 'Pains farcis et légumes',
    description: 'Des boules de pâte de blé farcies de sattu assaisonné cuisent au four ou sur braises, puis sont ouvertes et servies avec un chokha fumé.',
    culturalNote: 'Litti chokha associe la farine de pois chiche grillé appelée sattu à des légumes rôtis et pilés. La cuisson sur braise et l’huile de moutarde crue mesurée donnent son caractère bihari.',
    baseIngredients: ingredients(
      ['farine de blé complète', 650, 'g'], ['sattu de pois chiche', 320, 'g'], ['huile de moutarde', 90, 'ml'],
      ['graines de carambole', 6, 'g'], ['graines de nigelle', 5, 'g'], ['oignons rouges', 180, 'g'], ['ail', 26, 'g'],
      ['gingembre frais', 24, 'g'], ['piments verts', 18, 'g'], ['jus de citron', 55, 'ml'], ['eau', 360, 'ml'], ['sel fin', 12, 'g'],
    ),
    variants: [
      variant('melange', 'au chokha mélangé', 'मिश्रित चोखा', 'miśrit chokhā', 'aubergines, tomates et pommes de terre', 900, 'g', 'Rôtir les aubergines, tomates et pommes de terre jusqu’à peau noircie et chairs tendres, puis les peler et écraser ensemble les trois légumes.'),
      variant('aubergine', 'au chokha d’aubergine', 'बैंगन चोखा', 'baiṅgan chokhā', 'aubergines', 850, 'g', 'Rôtir les aubergines entières sur flamme jusqu’à chair fondante, les peler, retirer les parties brûlées dures puis écraser la chair.'),
      variant('tomate', 'au chokha de tomate', 'टमाटर चोखा', 'ṭamāṭar chokhā', 'tomates', 850, 'g', 'Rôtir les tomates jusqu’à peau cloquée, les peler puis écraser leur chair en conservant juste assez de jus pour un chokha épais.'),
      variant('pomme-terre', 'au chokha de pomme de terre', 'आलू चोखा', 'ālū chokhā', 'pommes de terre', 850, 'g', 'Rôtir les pommes de terre avec leur peau jusqu’à tendreté, les peler chaudes puis les écraser grossièrement sans les réduire en purée lisse.'),
      variant('mangue', 'au chokha de mangue verte', 'कच्चा आम चोखा', 'kacchā ām chokhā', 'mangues vertes', 650, 'g', 'Rôtir les mangues vertes jusqu’à tendreté, les peler puis détacher et écraser leur chair acidulée en retirant les noyaux.'),
      variant('citrouille', 'au chokha de citrouille', 'कद्दू चोखा', 'kaddu chokhā', 'citrouille', 850, 'g', 'Rôtir la citrouille en quartiers jusqu’à tendreté et bords caramélisés, retirer la peau puis écraser la chair.'),
      variant('patate-douce', 'au chokha de patate douce', 'शकरकंद चोखा', 'śakarakand chokhā', 'patates douces', 800, 'g', 'Rôtir les patates douces entières jusqu’à tendreté, les peler puis les écraser encore chaudes en texture grossière.'),
      variant('pois-chiches', 'au chokha de pois chiches', 'चना चोखा', 'chanā chokhā', 'pois chiches noirs cuits', 650, 'g', 'Égoutter les pois chiches noirs cuits, les réchauffer puis les écraser grossièrement en gardant quelques grains entiers.'),
      variant('poivrons', 'au chokha de poivrons', 'शिमला मिर्च चोखा', 'śimlā mirch chokhā', 'poivrons verts', 750, 'g', 'Griller les poivrons verts jusqu’à peau noircie, les enfermer cinq minutes, les peler et épépiner puis hacher la chair.'),
      variant('taro', 'au chokha de taro', 'अरबी चोखा', 'arabī chokhā', 'racines de taro', 750, 'g', 'Rôtir les racines de taro jusqu’à tendreté complète, les refroidir juste assez pour les peler puis les écraser grossièrement.'),
    ],
    stepsBeforeVariant: [
      'Pétrir farine de blé complète, carambole, nigelle, 25 ml d’huile de moutarde, 5 g de sel et l’eau jusqu’à une pâte ferme; couvrir et laisser détendre vingt minutes.',
      'Mélanger le sattu avec la moitié des oignons, de l’ail, du gingembre et des piments hachés, 35 ml d’huile, 25 ml de jus de citron et 4 g de sel; farcir la pâte, fermer puis cuire les litti jusqu’à croûte brune et cœur cuit.',
    ],
    stepsAfterVariant: [
      'Mélanger {main} rôti ou cuit avec oignons, ail, gingembre et piments verts restants, puis ajouter le jus de citron restant et les 3 g de sel restants.',
      'Badigeonner les litti chaudes avec les 30 ml d’huile de moutarde restants, les ouvrir légèrement sans retirer la farce de sattu et laisser la vapeur s’échapper une minute.',
      'Servir immédiatement les litti cuites avec le chokha de {main}, sans ajouter d’huile ou de farce non mesurée.',
    ],
    prepTime: 45, cookTime: 50, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année',
    baseCalories: 840, baseProtein: 21, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Une pâte ferme et une fermeture sans fissure empêchent le sattu de s’échapper pendant la cuisson.',
    storage: 'Conserver litti et chokha séparément pendant deux jours au réfrigérateur; réchauffer les litti au four et le chokha à cœur.',
    emoji: '🫓', palette: ['#A85C2A', '#D6B45A'],
  },
  {
    key: 'dalma-odisha',
    variantPosition: 2,
    title: 'Dalma d’Odisha',
    nativeTitle: 'ଡାଲମା',
    romanizedTitle: 'Ḍālamā',
    region: 'Odisha',
    style: 'Lentilles et légumes au cumin grillé',
    category: 'Dals régionaux',
    description: 'Lentilles et légumes cuisent ensemble sans sauce lourde, puis reçoivent un tempérage au ghee ou à l’huile et une poudre de cumin-piment torréfiée.',
    culturalNote: 'Dalma est quotidien en Odisha et possède aussi une forme rituelle dans la cuisine du temple de Jagannath. Les versions domestiques peuvent employer oignon et ail, contrairement à la variante du temple.',
    baseIngredients: ingredients(
      ['lentilles toor', 320, 'g'], ['papaye verte', 320, 'g'], ['citrouille', 320, 'g'], ['aubergines', 280, 'g'],
      ['tomates', 260, 'g'], ['gingembre frais', 24, 'g'], ['graines de cumin', 10, 'g'], ['piments rouges séchés', 12, 'g'],
      ['curcuma moulu', 5, 'g'], ['feuilles de laurier', 3, 'pièces'], ['ghee', 55, 'g'], ['noix de coco râpée', 80, 'g'],
      ['eau', 1.4, 'l'], ['sel fin', 12, 'g'],
    ),
    variants: [
      variant('classique', 'classique à la banane verte', 'କଞ୍ଚା କଦଳୀ ଡାଲମା', 'kañchā kadaḷī ḍālamā', 'banane plantain verte', 360, 'g', 'Peler la banane plantain verte juste avant son emploi et la couper en cubes de 3 cm; la réserver brièvement dans un récipient couvert pour éviter qu’elle noircisse.'),
      variant('temple', 'façon temple de Puri', 'ହବିଷ ଡାଲମା', 'habiṣa ḍālamā', 'pois d’Angole frais', 260, 'g', 'Rincer les pois d’Angole frais et les blanchir cinq minutes dans 180 ml d’eau prélevée; les égoutter sans ajouter oignon ni ail.'),
      variant('moong', 'aux lentilles moong', 'ମୁଗ ଡାଲମା', 'muga ḍālamā', 'lentilles moong', 180, 'g', 'Rincer les lentilles moong et les torréfier à sec jusqu’à parfum de noisette; les joindre ensuite aux lentilles toor pour la cuisson.'),
      variant('chana', 'aux lentilles chana', 'ଚଣା ଡାଲମା', 'chaṇā ḍālamā', 'lentilles chana', 180, 'g', 'Faire tremper les lentilles chana deux heures, les égoutter puis les précuire quinze minutes dans 300 ml d’eau prélevée.'),
      variant('igname', 'à l’igname', 'ଖମ୍ବା ଆଳୁ ଡାଲମା', 'khambā āḷu ḍālamā', 'igname éléphant', 360, 'g', 'Peler l’igname éléphant avec des gants, la couper en cubes et la cuire cinq minutes à couvert avec 250 ml d’eau prélevée; égoutter.'),
      variant('moringa', 'aux pilons de moringa', 'ସଜନା ଛୁଇଁ ଡାଲମା', 'sajanā chhuĩ ḍālamā', 'gousses de moringa', 320, 'g', 'Gratter les gousses de moringa, les couper en tronçons et les précuire huit minutes dans 200 ml d’eau prélevée; réserver avec leur eau.'),
      variant('patate-douce', 'à la patate douce', 'କନ୍ଦମୂଳ ଡାଲମା', 'kandamūḷa ḍālamā', 'patate douce', 380, 'g', 'Peler la patate douce et la couper en gros cubes; la réserver pour la seconde moitié de cuisson afin qu’elle reste entière.'),
      variant('epinards', 'aux épinards', 'ଶାଗ ଡାଲମା', 'śāga ḍālamā', 'épinards', 400, 'g', 'Laver et hacher les épinards, les faire tomber avec une cuillerée d’eau prélevée puis les réserver avec leur jus.'),
      variant('pois-chiches', 'aux pois chiches', 'ବୁଟ ଡାଲମା', 'buṭa ḍālamā', 'pois chiches cuits', 420, 'g', 'Égoutter les pois chiches cuits et les réchauffer cinq minutes dans 150 ml d’eau prélevée; réserver avec ce liquide.'),
      variant('haricots', 'aux haricots hyacinthes', 'ଶିମ୍ବ ଡାଲମା', 'śimba ḍālamā', 'haricots hyacinthes cuits', 420, 'g', 'Égoutter les haricots hyacinthes cuits et les réchauffer cinq minutes dans 150 ml d’eau prélevée; réserver.'),
    ],
    stepsBeforeVariant: [
      'Rincer les lentilles toor, les mettre dans une cocotte avec curcuma, laurier, gingembre et 900 ml d’eau, puis cuire jusqu’à ce qu’elles commencent à s’écraser.',
      'Tailler papaye verte, citrouille, aubergines et tomates en morceaux réguliers; les ajouter aux lentilles avec 8 g de sel et cuire à couvert selon leur fermeté.',
    ],
    stepsAfterVariant: [
      'Ajouter {main} préparé et l’eau restante, puis poursuivre jusqu’à ce que lentilles et légumes soient tendres tout en gardant des morceaux identifiables.',
      'Torréfier la moitié du cumin et les piments rouges, les moudre; faire crépiter le cumin restant dans le ghee et verser ce tempérage avec les 4 g de sel restants.',
      'Incorporer la poudre cumin-piment et la noix de coco râpée, retirer les feuilles de laurier visibles puis servir le dalma chaud sans second tempérage.',
    ],
    prepTime: 25, cookTime: 50, difficulty: 'Facile', budget: 'Petit', season: 'Toute l’année',
    baseCalories: 390, baseProtein: 18, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Ajouter les légumes selon leur fermeté conserve leur forme malgré la cuisson commune avec les lentilles.',
    storage: 'Conserver deux jours au réfrigérateur; détendre avec un peu d’eau et porter à frémissement avant de servir.',
    emoji: '🥣', palette: ['#D19A36', '#64813B'],
  },
]

const mandatoryWaitMinutes: Readonly<Record<string, number>> = {
  'vindaloo-goa:porc': 240,
  'vindaloo-goa:poitrine-porc': 240,
  'vindaloo-goa:poulet': 120,
  'vindaloo-goa:agneau': 240,
  'vindaloo-goa:chevre': 240,
  'vindaloo-goa:canard': 240,
  'vindaloo-goa:jacquier': 60,
  'biryani-hyderabad:agneau-marine': 240,
  'biryani-hyderabad:poulet': 120,
  'biryani-hyderabad:chevre': 240,
  'biryani-hyderabad:jacquier': 60,
  'dalma-odisha:chana': 120,
}

const buildDinnerRecipe = (
  family: IndianDinnerFamily,
  selected: IndianDinnerVariant,
  familyIndex: number,
  variantIndex: number,
): IndianDinnerRecipe => {
  const recipeNumber = 401 + familyIndex * 10 + variantIndex
  const title = family.title + ' — ' + selected.label
  const finalIngredients = [
    ...family.baseIngredients,
    selected.ingredient,
    ...selected.additionalIngredients,
  ].map((value) => ({ ...value }))
  const diet = inferDiet(finalIngredients)
  const [variantCalories, variantProtein] = nutritionFor(selected.ingredient.item)
  const mandatoryWaitTime = mandatoryWaitMinutes[family.key + ':' + selected.key] ?? 0
  const preparationSteps = [...family.stepsBeforeVariant]
  preparationSteps.splice(family.variantPosition ?? 0, 0, selected.preparation)

  return {
    id: 'in-' + String(recipeNumber).padStart(3, '0') + '-dinner-' + family.key + '-' + selected.key,
    slug: 'in-' + slugify(title),
    country: 'IN',
    region: family.region,
    style: family.style,
    role: 'Repas complet',
    familyKey: 'in-dinner-' + family.key,
    title,
    nativeTitle: family.nativeTitle + ' · ' + selected.nativeTitle,
    romanizedTitle: family.romanizedTitle + ' — ' + selected.romanizedTitle,
    description: family.description + ' Cette variante emploie précisément ' + selected.ingredient.item + ' pour quatre personnes.',
    culturalNote: family.culturalNote,
    category: family.category,
    mealTypes: ['dinner'],
    prepTime: family.prepTime,
    cookTime: family.cookTime,
    totalTime: family.prepTime + family.cookTime + mandatoryWaitTime,
    difficulty: family.difficulty,
    budget: family.budget,
    servings: 4,
    ingredients: finalIngredients,
    steps: [
      ...preparationSteps,
      fillMain(family.stepsAfterVariant[0], selected.ingredient.item),
      fillMain(family.stepsAfterVariant[1], selected.ingredient.item),
      fillMain(family.stepsAfterVariant[2], selected.ingredient.item),
    ],
    tags: unique(['Inde', 'dîner', 'cuisine régionale', family.region, family.category.toLowerCase()]),
    dietary: dietaryLabels(diet),
    allergens: inferAllergens(finalIngredients),
    season: family.season,
    mainIngredient: selected.ingredient.item,
    calories: Math.round(family.baseCalories + variantCalories),
    protein: Math.round(family.baseProtein + variantProtein),
    familyScore: Math.max(4.3, Math.round((family.familyScore - (variantIndex % 4) * 0.05) * 10) / 10),
    batchable: family.batchable,
    bentoSafe: false,
    leftoverFriendly: family.leftoverFriendly,
    tip: family.tip,
    storage: family.storage,
    emoji: family.emoji,
    palette: [...family.palette],
  }
}

export const indianDinnerRecipes: IndianDinnerRecipe[] = families.flatMap((family, familyIndex) =>
  family.variants.map((selected, variantIndex) =>
    buildDinnerRecipe(family, selected, familyIndex, variantIndex),
  ),
)

export const indianDinnerPhotoQueries: Record<string, readonly string[]> = {
  'in-dinner-makhani-delhi': [
    'Delhi butter chicken murgh makhani Indian curry Wikimedia Commons',
    'Indian makhani curry tomato cream Delhi food Wikimedia Commons',
  ],
  'in-dinner-kosha-mangsho': [
    'Bengali kosha mangsho mutton curry Wikimedia Commons',
    'West Bengal kosha mangsho traditional food Wikimedia Commons',
  ],
  'in-dinner-xacuti-goa': [
    'Goan chicken xacuti coconut curry Wikimedia Commons',
    'traditional Goa xacuti curry Indian food Wikimedia Commons',
  ],
  'in-dinner-vindaloo-goa': [
    'Goan pork vindaloo traditional curry Wikimedia Commons',
    'vindaloo Goa Indian Portuguese cuisine Wikimedia Commons',
  ],
  'in-dinner-meen-molee': [
    'Kerala fish molee coconut milk curry Wikimedia Commons',
    'meen moilee Kerala Syrian Christian food Wikimedia Commons',
  ],
  'in-dinner-avial-kerala': [
    'Kerala avial mixed vegetables coconut Wikimedia Commons',
    'traditional aviyal Kerala sadya Wikimedia Commons',
  ],
  'in-dinner-sarson-saag': [
    'Punjabi sarson da saag mustard greens Wikimedia Commons',
    'Punjab saag traditional Indian food Wikimedia Commons',
  ],
  'in-dinner-rogan-josh': [
    'Kashmiri rogan josh traditional curry Wikimedia Commons',
    'rogan josh Kashmir wazwan food Wikimedia Commons',
  ],
  'in-dinner-gatte-sabzi': [
    'Rajasthani gatte ki sabzi yogurt curry Wikimedia Commons',
    'besan gatta curry Rajasthan food Wikimedia Commons',
  ],
  'in-dinner-shorshe-maach': [
    'Bengali shorshe ilish mustard fish Wikimedia Commons',
    'shorshe mach West Bengal fish curry Wikimedia Commons',
  ],
  'in-dinner-chettinad-kuzhambu': [
    'Chettinad chicken curry Tamil Nadu Wikimedia Commons',
    'Tamil Chettinad kuzhambu pepper curry Wikimedia Commons',
  ],
  'in-dinner-sambar-tamil': [
    'Tamil Nadu sambar lentil vegetable stew Wikimedia Commons',
    'South Indian sambar drumstick curry Wikimedia Commons',
  ],
  'in-dinner-biryani-hyderabad': [
    'Hyderabadi biryani dum rice India Wikimedia Commons',
    'kacchi mutton biryani Hyderabad Wikimedia Commons',
  ],
  'in-dinner-salan-hyderabad': [
    'Hyderabadi mirchi ka salan green chili Wikimedia Commons',
    'baghara baingan salan Hyderabad Wikimedia Commons',
  ],
  'in-dinner-gongura-andhra': [
    'Andhra gongura mutton curry roselle Wikimedia Commons',
    'Telugu gongura curry traditional food Wikimedia Commons',
  ],
  'in-dinner-bisi-bele-bath': [
    'Karnataka bisi bele bath rice lentils Wikimedia Commons',
    'Bangalore bisi bele bath traditional food Wikimedia Commons',
  ],
  'in-dinner-undhiyu-gujarat': [
    'Gujarati undhiyu Surti winter vegetables Wikimedia Commons',
    'traditional undhiyu Gujarat food Wikimedia Commons',
  ],
  'in-dinner-misal-maharashtra': [
    'Maharashtrian misal pav spicy sprouts Wikimedia Commons',
    'Kolhapuri misal tarri pav Wikimedia Commons',
  ],
  'in-dinner-litti-chokha': [
    'Bihari litti chokha traditional food Wikimedia Commons',
    'litti sattu baingan chokha Bihar Wikimedia Commons',
  ],
  'in-dinner-dalma-odisha': [
    'Odia dalma lentils vegetables Wikimedia Commons',
    'Odisha temple dalma traditional food Wikimedia Commons',
  ],
}

const ids = indianDinnerRecipes.map(({ id }) => id)
const slugs = indianDinnerRecipes.map(({ slug }) => slug)
const titles = indianDinnerRecipes.map(({ title }) => title)
const nativeTitles = indianDinnerRecipes.map(({ nativeTitle }) => nativeTitle)
const romanizedTitles = indianDinnerRecipes.map(({ romanizedTitle }) => romanizedTitle)
const familyKeys = new Set(indianDinnerRecipes.map(({ familyKey }) => familyKey))
const photoFamilyKeys = Object.keys(indianDinnerPhotoQueries)

if (families.length !== 20 || families.some(({ variants }) => variants.length !== 10)) {
  throw new Error('Les dîners indiens doivent contenir exactement 20 familles de 10 variantes.')
}

if (indianDinnerRecipes.length !== 200
  || indianDinnerRecipes.some((recipe) => recipe.country !== 'IN' || recipe.mealTypes.join('|') !== 'dinner')) {
  throw new Error('Le catalogue indien du soir doit contenir exactement 200 dîners IN.')
}

if (!ids[0]?.startsWith('in-401-') || !ids[199]?.startsWith('in-600-')
  || ids.some((id, index) => Number(id.split('-')[1]) !== 401 + index)) {
  throw new Error('La plage stable des identifiants indiens du soir doit aller sans rupture de in-401 à in-600.')
}

for (const values of [ids, slugs, titles, nativeTitles, romanizedTitles]) {
  if (new Set(values).size !== indianDinnerRecipes.length) {
    throw new Error('Les identifiants, slugs et titres des dîners indiens doivent être uniques.')
  }
}

if (slugs.some((slug) => !slug.startsWith('in-'))
  || [...familyKeys].some((key) => !key.startsWith('in-dinner-'))) {
  throw new Error('Tous les slugs et familyKey des dîners indiens doivent employer le préfixe in-.')
}

if (indianDinnerRecipes.some((recipe) =>
  recipe.description.length <= 90
  || recipe.culturalNote.length <= 90
  || recipe.ingredients.length < 6
  || recipe.ingredients.some(({ item, quantity }) => !item.trim() || quantity === null || !Number.isFinite(quantity) || quantity <= 0)
  || recipe.steps.length < 5
  || recipe.steps.some((step) => step.trim().length <= 35 || step.includes('{main}'))
  || recipe.totalTime < recipe.prepTime + recipe.cookTime
  || !/[\u0900-\u0D7F]/u.test(recipe.nativeTitle)
)) {
  throw new Error('Chaque dîner indien doit respecter les exigences éditoriales, quantitatives et culinaires complètes.')
}

if (familyKeys.size !== 20
  || photoFamilyKeys.length !== 20
  || photoFamilyKeys.some((key) => !familyKeys.has(key))
  || [...familyKeys].some((key) => !indianDinnerPhotoQueries[key]?.length)) {
  throw new Error('Les 20 familles indiennes du soir doivent chacune avoir des requêtes photo Wikimedia explicites.')
}
