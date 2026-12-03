import type { Budget, Difficulty, Ingredient, Recipe, Season } from '../types'

export type RussianDinnerRecipe = Omit<Recipe, 'country'> & { country: 'RU' }

type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
type CookingMode = 'soup' | 'cold' | 'raw-dough' | 'steam-dough' | 'stew' | 'direct-hot' | 'bake'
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

interface RussianDinnerVariant {
  key: string
  label: string
  nativeLabel: string
  romanizedLabel: string
  ingredient: Ingredient
  preparation?: string
  cookTime?: number
  waitTime?: number
}

interface RussianDinnerFamily {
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
  variants: readonly RussianDinnerVariant[]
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

const variants = (...values: VariantInput[]): RussianDinnerVariant[] =>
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

const meatPattern = /(?<!\p{L})(?:bœuf|boeuf|veau|porc|poulet|poule|dinde|canard|caille|agneau|mouton|renne|élan|elan|cheval|chevaline|gibier|jambon|saucisse|lard|viande|foie|rognons?|abats?)(?!\p{L})/iu
const poultryPattern = /(?<!\p{L})(?:poulet|poule|dinde|canard|caille)(?!\p{L})/iu
const groundMeatPattern = /haché|hachée|hachés|hachées|farce de|boulettes?/iu
const fishPattern = /(?<!\p{L})(?:poissons?|saumon|truites?|cabillaud|morue|brochet|sandre|perches?|lotte|sterlet|esturgeon|corégone|coregone|carpes?|hareng|maquereau)(?!\p{L})/iu
const crustaceanPattern = /(?<!\p{L})(?:crevettes?|écrevisses?|ecrevisses?|crabes?)(?!\p{L})/iu
const eggPattern = /(?<!\p{L})(?:œufs?|oeufs?)(?!\p{L})/iu
const dairyPattern = /(?<!\p{L})(?:beurre|lait|crème|creme|smetana|fromages?|tvorog)(?!\p{L})/iu
const legumePattern = /(?<!\p{L})(?:haricots?|lentilles?|pois chiches|pois cassés|pois casses)(?!\p{L})/iu

const inferDiet = (values: readonly Ingredient[]): DietLevel => {
  const text = values.map(({ item }) => item).join(' ')
  if (meatPattern.test(text)) return 'omnivore'
  if (fishPattern.test(text) || crustaceanPattern.test(text)) return 'pescetarian'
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
  if (/(?<!\p{L})(?:farine de blé|farine de ble|chapelure|pâtes? de blé|pates? de ble|kvas de seigle|orge perlé|orge perle|pain de seigle)(?!\p{L})/iu.test(text)) allergens.push('Gluten')
  if (eggPattern.test(text)) allergens.push('Œuf')
  if (dairyPattern.test(text)) allergens.push('Lait')
  if (fishPattern.test(text)) allergens.push('Poisson')
  if (crustaceanPattern.test(text)) allergens.push('Crustacés')
  if (/(?<!\p{L})(?:moutarde)(?!\p{L})/iu.test(text)) allergens.push('Moutarde')
  if (/(?<!\p{L})(?:céleri|celeri)(?!\p{L})/iu.test(text)) allergens.push('Céleri')
  if (/(?<!\p{L})(?:soja|tofu)(?!\p{L})/iu.test(text)) allergens.push('Soja')
  if (/(?<!\p{L})(?:noix|noisettes?|amandes?)(?!\p{L})/iu.test(text)) allergens.push('Fruits à coque')
  return allergens
}

const nutritionFor = (item: string): readonly [number, number] => {
  if (meatPattern.test(item)) return [225, 28]
  if (fishPattern.test(item)) return [165, 25]
  if (crustaceanPattern.test(item)) return [120, 23]
  if (eggPattern.test(item)) return [145, 13]
  if (dairyPattern.test(item)) return [190, 12]
  if (/tofu|soja/iu.test(item)) return [125, 13]
  if (legumePattern.test(item)) return [135, 9]
  if (/champignons?|cèpes|cepes|pleurotes?|bolets?/iu.test(item)) return [60, 5]
  return [95, 4]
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

const prepareVariant = (family: RussianDinnerFamily, selected: RussianDinnerVariant): string => {
  if (selected.preparation) return selected.preparation
  const item = selected.ingredient.item
  const animal = meatPattern.test(item) || fishPattern.test(item) || crustaceanPattern.test(item)

  if (/déjà cuit|rôti cuit|fumé|fumée|jambon/iu.test(item)) {
    return family.mode === 'cold'
      ? `Détailler ${item} avec des ustensiles propres et le garder couvert à moins de 4 °C jusqu’à l’assemblage de la soupe froide.`
      : `Détailler ${item} avec des ustensiles propres, le réchauffer séparément jusqu’à ce qu’il soit fumant puis le réserver couvert avec ses sucs.`
  }

  if (family.mode === 'cold' && animal) {
    return `Parer ${item}, le cuire séparément jusqu’à cuisson sûre et homogène, puis le refroidir dans un récipient peu profond et le réfrigérer dans les deux heures avant de le détailler.`
  }
  if (family.mode === 'bake' && animal) {
    return `Parer ${item}, le cuire séparément jusqu’à température sûre à cœur, l’égoutter soigneusement puis le laisser tiédir avant de l’enfermer dans la préparation.`
  }
  if ((family.mode === 'raw-dough' || family.mode === 'steam-dough') && animal) {
    return `Hacher ou tailler finement ${item} sur une planche réservée au cru, assaisonner sans goûter puis maintenir la farce à moins de 4 °C jusqu’au façonnage.`
  }
  if (family.mode === 'cold' && eggPattern.test(item)) {
    return `Cuire ${item} dix minutes dans l’eau frémissante, les refroidir immédiatement, les écaler puis les conserver au réfrigérateur jusqu’au découpage.`
  }
  if (animal) {
    return `Parer ${item}, le diviser en portions régulières avec des ustensiles réservés au cru puis le conserver au réfrigérateur jusqu’à sa cuisson complète dans le plat.`
  }
  if (legumePattern.test(item)) {
    return `Rincer et égoutter ${item}, le porter cinq minutes à frémissement dans une petite casserole puis le réserver couvert avec deux cuillerées de son liquide.`
  }
  return `Nettoyer ${item}, le tailler en morceaux réguliers puis le cuire ou le faire dorer séparément jusqu’à tendreté avant de le réserver couvert.`
}

const safetyNote = (family: RussianDinnerFamily, item: string): string => {
  if (family.mode === 'cold') {
    return ' Garder chaque élément cuit au froid et ne laisser la préparation finale hors du réfrigérateur que le temps du service.'
  }
  if (poultryPattern.test(item)) return ' Contrôler 74 °C au centre de la volaille avant le service.'
  if (groundMeatPattern.test(item)) return ' Contrôler au moins 71 °C au centre de toute farce ou viande hachée.'
  if (fishPattern.test(item)) return ' Le poisson doit être opaque, se détacher en lamelles et ne présenter aucune zone translucide.'
  if (crustaceanPattern.test(item)) return ' Les crustacés doivent devenir opaques et fermes jusque dans leur partie la plus épaisse.'
  if (meatPattern.test(item)) return ' Poursuivre jusqu’à cuisson homogène et température sûre à cœur, sans réutiliser les ustensiles du cru.'
  if (eggPattern.test(item)) return ' Vérifier que les œufs sont entièrement pris avant le service.'
  return ' Vérifier que la préparation est fumante à cœur et que les légumes ou légumineuses sont parfaitement tendres.'
}

const families: readonly RussianDinnerFamily[] = [
  {
    key: 'chtchi', title: 'Chtchi au chou', nativeTitle: 'Щи', romanizedTitle: 'Shchi',
    region: 'Russie centrale et Nord-Ouest', style: 'Soupe de chou longuement frémissante', category: 'Soupes au chou',
    description: 'Le chou frais et le chou fermenté mijotent avec racines et aromates pour donner une soupe acidulée, profonde et suffisamment nourrissante pour le repas du soir.',
    culturalNote: 'Les chtchi comptent parmi les soupes les plus durables de la table russe; les versions au chou frais, fermenté ou maigres accompagnaient les saisons et les jours de jeûne.',
    baseIngredients: ingredients(['chou blanc émincé', 650, 'g'], ['choucroute rincée', 260, 'g'], ['pommes de terre', 420, 'g'], ['carottes', 180, 'g'], ['oignons', 180, 'g'], ['bouillon de légumes', 1.5, 'l'], ['huile de tournesol', 35, 'ml'], ['feuilles de laurier', 2, 'pièces'], ['aneth frais', 22, 'g'], ['poivre noir', 3, 'g'], ['sel fin', 7, 'g']),
    variants: variants(
      ['boeuf', 'au paleron de bœuf', 'с говядиной', 's govyadinoy', 'paleron de bœuf', 620, 'g'],
      ['porc', 'à l’épaule de porc', 'со свининой', 'so svininoy', 'épaule de porc', 600, 'g'],
      ['poulet', 'au poulet fermier', 'с курицей', 's kuritsey', 'cuisses de poulet', 620, 'g'],
      ['canard', 'au canard', 'с уткой', 's utkoy', 'cuisses de canard', 620, 'g'],
      ['jambon', 'au jambon fumé', 'с копчёным окороком', 's kopchyonym okorokom', 'jambon fumé', 440, 'g'],
      ['cepes', 'aux cèpes', 'с белыми грибами', 's belymi gribami', 'cèpes frais', 500, 'g'],
      ['pleurotes', 'aux pleurotes', 'с вешенками', 's veshenkami', 'pleurotes', 520, 'g'],
      ['haricots', 'aux haricots blancs', 'с белой фасолью', 's beloy fasolyu', 'haricots blancs cuits', 520, 'g'],
      ['lentilles', 'aux lentilles vertes', 'с зелёной чечевицей', 's zelyonoy chechevitsey', 'lentilles vertes cuites', 500, 'g'],
      ['tofu', 'au tofu fumé', 'с копчёным тофу', 's kopchyonym tofu', 'tofu fumé', 480, 'g'],
    ),
    baseSteps: ['Faire suer les oignons et les carottes dans l’huile sans coloration, puis ajouter les deux choux et remuer jusqu’à ce qu’ils commencent à s’assouplir.', 'Verser le bouillon, ajouter pommes de terre, laurier et poivre puis laisser frémir vingt minutes à couvert pour construire la base de la soupe.'],
    finishSteps: ['Ajouter {main} et poursuivre à petit frémissement jusqu’à ce que la garniture et les pommes de terre soient entièrement cuites.', 'Retirer le laurier, goûter avant de saler puis laisser la soupe reposer dix minutes à couvert afin d’arrondir son acidité.', 'Parsemer d’aneth ciselé et servir très chaud avec une louche de bouillon, de chou et de garniture dans chaque assiette.'],
    mode: 'soup', prepTime: 25, cookTime: 70, waitTime: 10, difficulty: 'Facile', budget: 'Petit', season: 'Hiver', baseCalories: 220, baseProtein: 7, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Rincer seulement brièvement la choucroute conserve son caractère tout en évitant une soupe excessivement salée.', storage: 'Refroidir en récipient peu profond, garder trois jours au réfrigérateur et réchauffer une seule fois jusqu’au frémissement.', emoji: '🥬', palette: ['#657A3B', '#D6B96E'],
  },
  {
    key: 'borchtch-russie', title: 'Borchtch servi en Russie', nativeTitle: 'Борщ', romanizedTitle: 'Borshch',
    region: 'Russie occidentale, centrale et méridionale', style: 'Soupe de betterave aigre-douce', category: 'Soupes de betterave',
    description: 'Betterave, chou et tomate donnent une soupe rubis équilibrée par une pointe d’acidité; chaque garniture apporte sa texture sans masquer les légumes.',
    culturalNote: 'Le borchtch appartient à un patrimoine est-européen partagé et son héritage ukrainien doit être respecté; il est aussi cuisiné depuis longtemps dans de nombreux foyers de Russie.',
    baseIngredients: ingredients(['betteraves crues', 620, 'g'], ['chou blanc', 420, 'g'], ['pommes de terre', 400, 'g'], ['carottes', 170, 'g'], ['oignons', 180, 'g'], ['tomates concassées', 420, 'g'], ['bouillon de légumes', 1.4, 'l'], ['huile de tournesol', 35, 'ml'], ['vinaigre de pomme', 28, 'ml'], ['aneth frais', 22, 'g'], ['ail', 18, 'g'], ['sel fin', 8, 'g']),
    variants: variants(
      ['boeuf', 'au bœuf braisé', 'с тушёной говядиной', 's tushyonoy govyadinoy', 'paleron de bœuf', 620, 'g'],
      ['cotes-porc', 'aux côtes de porc', 'со свиными рёбрышками', 'so svinymi ryobryshkami', 'côtes de porc', 700, 'g'],
      ['poulet', 'au poulet', 'с курицей', 's kuritsey', 'hauts de cuisse de poulet', 620, 'g'],
      ['canard', 'au canard', 'с уткой', 's utkoy', 'magrets de canard', 580, 'g'],
      ['boulettes', 'aux boulettes de veau', 'с телячьими фрикадельками', 's telyachimi frikadelkami', 'boulettes de veau haché', 600, 'g'],
      ['haricots', 'aux haricots rouges', 'с красной фасолью', 's krasnoy fasolyu', 'haricots rouges cuits', 520, 'g'],
      ['lentilles', 'aux lentilles brunes', 'с бурой чечевицей', 's buroy chechevitsey', 'lentilles brunes cuites', 500, 'g'],
      ['cepes', 'aux cèpes', 'с белыми грибами', 's belymi gribami', 'cèpes frais', 500, 'g'],
      ['pruneaux', 'aux pruneaux fumés', 'с копчёным черносливом', 's kopchyonym chernoslivom', 'pruneaux fumés dénoyautés', 260, 'g'],
      ['tofu', 'au tofu fumé', 'с копчёным тофу', 's kopchyonym tofu', 'tofu fumé', 480, 'g'],
    ),
    baseSteps: ['Râper grossièrement betteraves et carottes, émincer oignons et chou puis faire revenir oignons, carottes et betteraves dans l’huile avec le vinaigre.', 'Ajouter tomates, ail, pommes de terre, chou et bouillon; porter à frémissement puis cuire vingt-cinq minutes sans laisser les betteraves se décolorer par forte ébullition.'],
    finishSteps: ['Incorporer {main} et laisser cuire doucement jusqu’à garniture tendre et bouillon rouge homogène.', 'Rectifier le sel et l’acidité, couper le feu puis laisser reposer quinze minutes afin que les saveurs végétales se fondent.', 'Ajouter l’aneth au dernier moment et répartir équitablement légumes, garniture et bouillon dans les bols chauds.'],
    mode: 'soup', prepTime: 30, cookTime: 75, waitTime: 15, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Hiver', baseCalories: 230, baseProtein: 7, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Le vinaigre ajouté pendant la cuisson des betteraves stabilise leur couleur et équilibre naturellement leur douceur.', storage: 'Réfrigérer jusqu’à trois jours; le borchtch gagne en profondeur le lendemain s’il est réchauffé jusqu’au frémissement.', emoji: '🫜', palette: ['#8B1839', '#D86A58'],
  },
  {
    key: 'rassolnik', title: 'Rassolnik aux cornichons salés', nativeTitle: 'Рассольник', romanizedTitle: 'Rassolnik',
    region: 'Moscou, Saint-Pétersbourg et Russie centrale', style: 'Soupe acidulée à la saumure et à l’orge', category: 'Soupes à la saumure',
    description: 'Orge perlé, pommes de terre et cornichons en saumure composent une soupe épaisse dont l’acidité est ajoutée progressivement pour préserver la cuisson des légumes.',
    culturalNote: 'Le rassolnik tire son nom du rassol, la saumure; ses formes historiques variaient selon les abats, les céréales et les poissons disponibles dans les cuisines urbaines.',
    baseIngredients: ingredients(['orge perlé', 190, 'g'], ['cornichons en saumure', 320, 'g'], ['saumure de cornichons', 180, 'ml'], ['pommes de terre', 430, 'g'], ['carottes', 170, 'g'], ['oignons', 180, 'g'], ['bouillon de légumes', 1.4, 'l'], ['huile de tournesol', 30, 'ml'], ['feuilles de laurier', 2, 'pièces'], ['aneth frais', 20, 'g'], ['poivre noir', 3, 'g']),
    variants: variants(
      ['rognons', 'aux rognons de bœuf', 'с говяжьими почками', 's govyazhimi pochkam', 'rognons de bœuf parés', 520, 'g', 'Faire tremper les rognons parés deux heures au réfrigérateur en changeant l’eau, les pocher dans une eau neuve jusqu’à cuisson complète puis les rincer et les trancher.', 85, 120],
      ['boeuf', 'au bœuf', 'с говядиной', 's govyadinoy', 'paleron de bœuf', 600, 'g'],
      ['poulet', 'au poulet', 'с курицей', 's kuritsey', 'cuisses de poulet', 600, 'g'],
      ['dinde', 'à la dinde', 'с индейкой', 's indeykoy', 'cuisse de dinde', 600, 'g'],
      ['porc', 'au porc', 'со свининой', 'so svininoy', 'épaule de porc', 600, 'g'],
      ['saumon', 'au saumon', 'с лососем', 's lososem', 'filet de saumon', 560, 'g'],
      ['champignons', 'aux champignons', 'с грибами', 's gribami', 'champignons bruns', 520, 'g'],
      ['haricots', 'aux haricots blancs', 'с белой фасолью', 's beloy fasolyu', 'haricots blancs cuits', 500, 'g'],
      ['lentilles', 'aux lentilles', 'с чечевицей', 's chechevitsey', 'lentilles vertes cuites', 480, 'g'],
      ['tofu', 'au tofu fumé', 'с копчёным тофу', 's kopchyonym tofu', 'tofu fumé', 460, 'g'],
    ),
    baseSteps: ['Rincer l’orge et le cuire vingt minutes dans une partie du bouillon, pendant que les oignons et carottes suent doucement dans l’huile.', 'Ajouter pommes de terre, légumes revenus et laurier à l’orge; cuire quinze minutes avant d’incorporer cornichons râpés et saumure.'],
    finishSteps: ['Ajouter {main} puis maintenir un frémissement régulier jusqu’à cuisson complète et orge parfaitement tendre.', 'Poivrer, goûter avant de saler et ajuster la saumure par petites quantités pour obtenir une acidité franche mais équilibrée.', 'Retirer le laurier, ajouter l’aneth et laisser reposer dix minutes à couvert avant de servir la soupe chaude.'],
    mode: 'soup', prepTime: 25, cookTime: 65, waitTime: 10, difficulty: 'Facile', budget: 'Petit', season: 'Hiver', baseCalories: 260, baseProtein: 8, familyScore: 4.7, batchable: true, leftoverFriendly: true,
    tip: 'Les ingrédients acides retardent l’attendrissement: cuire pommes de terre et orge avant d’ajouter cornichons et saumure.', storage: 'Conserver deux jours au réfrigérateur et réchauffer doucement; ajouter un peu d’eau si l’orge a absorbé le bouillon.', emoji: '🥒', palette: ['#718348', '#C7A35A'],
  },
  {
    key: 'solianka', title: 'Solianka aigre-salée', nativeTitle: 'Солянка', romanizedTitle: 'Solyanka',
    region: 'Russie européenne et cuisines urbaines', style: 'Soupe dense aux condiments salés', category: 'Soupes composées',
    description: 'Tomate, cornichons, câpres et olives forment une base aigre-salée dense, équilibrée par citron et aneth autour d’une garniture généreuse.',
    culturalNote: 'La solianka moderne rassemble des traditions de soupes de viande, de poisson ou de champignons; son caractère vient moins du piquant que du contraste entre saumure, tomate et gras.',
    baseIngredients: ingredients(['tomates concassées', 480, 'g'], ['cornichons en saumure', 300, 'g'], ['oignons', 220, 'g'], ['bouillon de légumes', 1.3, 'l'], ['olives noires dénoyautées', 160, 'g'], ['câpres', 45, 'g'], ['huile de tournesol', 30, 'ml'], ['citron', 1, 'pièce'], ['aneth frais', 20, 'g'], ['feuilles de laurier', 2, 'pièces'], ['poivre noir', 3, 'g']),
    variants: variants(
      ['viandes', 'aux viandes assorties', 'с мясным ассорти', 's myasnym assorti', 'assortiment de bœuf, porc et saucisse', 680, 'g'],
      ['boeuf', 'au bœuf fumé', 'с копчёной говядиной', 's kopchyonoy govyadinoy', 'bœuf fumé', 560, 'g'],
      ['saucisses', 'aux saucisses fumées', 'с копчёными колбасками', 's kopchyonymi kolbaskami', 'saucisses de porc fumées', 520, 'g'],
      ['poulet', 'au poulet rôti', 'с жареной курицей', 's zharenoy kuritsey', 'poulet rôti cuit', 560, 'g'],
      ['saumon', 'au saumon et à la morue', 'с лососем и треской', 's lososem i treskoy', 'saumon et cabillaud frais', 620, 'g'],
      ['esturgeon', 'à l’esturgeon', 'с осетриной', 's osetrinoy', 'filet d’esturgeon', 600, 'g'],
      ['crevettes', 'aux crevettes et poisson', 'с креветками и рыбой', 's krevetkami i ryboy', 'crevettes et poisson blanc', 620, 'g'],
      ['cepes', 'aux cèpes', 'с белыми грибами', 's belymi gribami', 'cèpes frais', 520, 'g'],
      ['chou', 'au chou braisé', 'с тушёной капустой', 's tushyonoy kapustoy', 'chou blanc braisé', 560, 'g'],
      ['haricots', 'aux haricots rouges fumés', 'с копчёной фасолью', 's kopchyonoy fasolyu', 'haricots rouges cuits et fumés', 500, 'g'],
    ),
    baseSteps: ['Faire fondre les oignons dans l’huile, ajouter tomates et laurier puis réduire douze minutes pour éliminer le goût cru de la tomate.', 'Verser le bouillon, ajouter cornichons émincés, câpres et moitié des olives puis laisser frémir quinze minutes sans saler.'],
    finishSteps: ['Incorporer {main} et cuire à petit frémissement jusqu’à ce que tous les éléments soient tendres et uniformément chauds.', 'Ajouter les olives restantes et le jus d’un demi-citron, poivrer puis goûter avant tout ajout de sel.', 'Servir avec l’aneth et de fines rondelles du demi-citron restant, en répartissant les condiments dans chaque bol.'],
    mode: 'soup', prepTime: 25, cookTime: 55, difficulty: 'Facile', budget: 'Moyen', season: 'Hiver', baseCalories: 230, baseProtein: 7, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Cornichons, câpres, olives et fumaisons sont déjà salés: l’assaisonnement final ne se décide qu’après dégustation.', storage: 'Réfrigérer deux jours, ou seulement un jour pour les variantes marines, puis réchauffer une seule fois à frémissement.', emoji: '🍋', palette: ['#9D3C2F', '#D5A548'],
  },
  {
    key: 'oukha', title: 'Oukha claire', nativeTitle: 'Уха', romanizedTitle: 'Ukha',
    region: 'Russie du Nord, Volga et Sibérie', style: 'Bouillon clair de poisson', category: 'Soupes de poisson',
    description: 'Un bouillon limpide de légumes et d’aromates accueille le poisson en fin de cuisson afin de conserver une chair moelleuse et un goût marin net.',
    culturalNote: 'L’oukha est une grande famille de soupes de poisson russes; rivières, lacs et littoral du Nord déterminent les espèces, tandis que la limpidité du bouillon reste recherchée.',
    baseIngredients: ingredients(['eau', 1.6, 'l'], ['pommes de terre', 480, 'g'], ['carottes', 160, 'g'], ['oignons', 180, 'g'], ['céleri branche', 120, 'g'], ['grains de poivre noir', 4, 'g'], ['feuilles de laurier', 2, 'pièces'], ['aneth frais', 24, 'g'], ['jus de citron', 35, 'ml'], ['sel fin', 9, 'g']),
    variants: variants(
      ['sandre', 'au sandre', 'из судака', 'iz sudaka', 'filets de sandre', 760, 'g'],
      ['brochet', 'au brochet', 'из щуки', 'iz shchuki', 'filets de brochet', 760, 'g'],
      ['perche', 'à la perche', 'из окуня', 'iz okunya', 'perches vidées', 820, 'g'],
      ['lotte', 'à la lotte de rivière', 'из налима', 'iz nalima', 'filet de lotte', 760, 'g'],
      ['sterlet', 'au sterlet', 'из стерляди', 'iz sterlyadi', 'darnes de sterlet', 800, 'g'],
      ['saumon', 'au saumon', 'из лосося', 'iz lososya', 'filet de saumon', 720, 'g'],
      ['truite', 'à la truite', 'из форели', 'iz foreli', 'filets de truite', 740, 'g'],
      ['cabillaud', 'au cabillaud pomor', 'из трески по-поморски', 'iz treski po-pomorski', 'filets de cabillaud', 760, 'g'],
      ['coregone', 'au corégone sibérien', 'из сибирского сига', 'iz sibirskogo siga', 'filets de corégone', 760, 'g'],
      ['carpe', 'à la carpe', 'из карпа', 'iz karpa', 'darnes de carpe', 820, 'g'],
    ),
    baseSteps: ['Mettre eau, oignons, carottes, céleri, poivre et laurier dans une marmite, porter à frémissement vingt minutes puis écumer soigneusement.', 'Ajouter les pommes de terre en morceaux et cuire douze minutes; filtrer les aromates flottants sans écraser les légumes afin de garder le bouillon clair.'],
    finishSteps: ['Déposer délicatement {main} dans le bouillon et pocher sans forte ébullition jusqu’à cuisson juste complète.', 'Retirer le laurier, saler et verser le jus de citron en remuant le moins possible pour ne pas briser les morceaux.', 'Ajouter l’aneth puis servir immédiatement, avec un morceau de poisson et des pommes de terre dans chaque assiette creuse.'],
    mode: 'soup', prepTime: 25, cookTime: 42, difficulty: 'Facile', budget: 'Moyen', season: 'Toute l’année', baseCalories: 190, baseProtein: 7, familyScore: 4.8, batchable: false, leftoverFriendly: false,
    tip: 'Un simple frémissement et un écumage régulier donnent un bouillon clair sans dessécher ni désagréger le poisson.', storage: 'Réfrigérer au plus tard deux heures après cuisson, consommer sous vingt-quatre heures et réchauffer une seule fois.', emoji: '🐟', palette: ['#527B89', '#D8C68B'],
  },
  {
    key: 'okrochka', title: 'Okrochka au kvas', nativeTitle: 'Окрошка', romanizedTitle: 'Okroshka',
    region: 'Russie centrale et vallée de la Volga', style: 'Soupe froide au kvas et aux herbes', category: 'Soupes froides',
    description: 'Pommes de terre, concombre, radis et herbes sont taillés régulièrement puis nappés de kvas froid pour une soupe estivale acidulée et croquante.',
    culturalNote: 'Le nom évoque l’action d’émietter ou de hacher; l’okrochka se prépare traditionnellement au kvas, même si des versions au kéfir se sont largement diffusées.',
    baseIngredients: ingredients(['kvas de seigle non alcoolisé', 1.2, 'l'], ['pommes de terre', 480, 'g'], ['concombres', 360, 'g'], ['radis roses', 240, 'g'], ['ciboule', 70, 'g'], ['aneth frais', 30, 'g'], ['moutarde', 24, 'g'], ['jus de citron', 35, 'ml'], ['sel fin', 8, 'g'], ['poivre noir', 3, 'g']),
    variants: variants(
      ['boeuf', 'au bœuf bouilli', 'с отварной говядиной', 's otvarnoy govyadinoy', 'bœuf maigre', 480, 'g'],
      ['poulet', 'au poulet', 'с курицей', 's kuritsey', 'blancs de poulet', 480, 'g'],
      ['dinde', 'à la dinde', 'с индейкой', 's indeykoy', 'blanc de dinde', 480, 'g'],
      ['jambon', 'au jambon', 'с ветчиной', 's vetchinoy', 'jambon blanc', 420, 'g'],
      ['saumon', 'au saumon poché', 'с лососем', 's lososem', 'filet de saumon', 460, 'g'],
      ['truite', 'à la truite fumée', 'с копчёной форелью', 's kopchyonoy forelyu', 'truite fumée', 420, 'g'],
      ['oeufs', 'aux œufs durs', 'с варёными яйцами', 's varyonymi yaytsami', 'œufs', 8, 'pièces'],
      ['champignons', 'aux champignons rôtis', 'с печёными грибами', 's pechyonymi gribami', 'champignons bruns', 480, 'g'],
      ['haricots', 'aux haricots blancs', 'с белой фасолью', 's beloy fasolyu', 'haricots blancs cuits', 460, 'g'],
      ['tofu', 'au tofu fumé', 'с копчёным тофу', 's kopchyonym tofu', 'tofu fumé', 420, 'g'],
    ),
    baseSteps: ['Cuire les pommes de terre entières dans l’eau jusqu’à tendreté, les refroidir rapidement puis les peler et les couper en dés réguliers.', 'Tailler concombres et radis en petits dés, ciseler ciboule et aneth puis mélanger le tout aux pommes de terre dans un saladier froid.'],
    finishSteps: ['Incorporer {main} complètement refroidi et mélanger doucement pour conserver des morceaux bien distincts.', 'Délayer la moutarde avec le jus de citron et une louche de kvas, verser ce mélange puis ajouter le reste du kvas très froid.', 'Saler, poivrer et servir aussitôt dans des bols réfrigérés, sans laisser la soupe attendre à température ambiante.'],
    mode: 'cold', prepTime: 30, cookTime: 25, waitTime: 60, difficulty: 'Très facile', budget: 'Petit', season: 'Été', baseCalories: 250, baseProtein: 7, familyScore: 4.7, batchable: false, leftoverFriendly: false,
    tip: 'Tous les solides doivent être froids avant le kvas, sinon la soupe perd son pétillant et reste trop longtemps en zone tiède.', storage: 'Conserver solides et kvas séparément au réfrigérateur et assembler uniquement les portions consommées dans les vingt-quatre heures.', emoji: '🥒', palette: ['#76985A', '#E4D9A3'],
  },
  {
    key: 'pelmeni-siberiens', title: 'Pelmeni sibériens', nativeTitle: 'Сибирские пельмени', romanizedTitle: 'Sibirskiye pelmeni',
    region: 'Sibérie, Oural et Oudmourtie', style: 'Petits raviolis bouillis à pâte fine', category: 'Raviolis russes',
    description: 'Une pâte souple très fine enferme une farce juteuse en petites portions régulières, ensuite cuite dans une eau frémissante jusqu’au cœur.',
    culturalNote: 'Les pelmeni sont étroitement associés à la Sibérie et à l’Oural, tout en ayant des parentés finno-ougriennes; ils étaient appréciés parce qu’ils pouvaient être congelés dehors.',
    baseIngredients: ingredients(['farine de blé', 620, 'g'], ['œufs', 2, 'pièces'], ['eau froide', 250, 'ml'], ['sel fin', 10, 'g'], ['oignons', 180, 'g'], ['poivre noir', 4, 'g'], ['feuilles de laurier', 2, 'pièces'], ['aneth frais', 18, 'g'], ['huile de tournesol', 12, 'ml']),
    variants: variants(
      ['mixte', 'au bœuf et au porc', 'с говядиной и свининой', 's govyadinoy i svininoy', 'farce de bœuf et porc hachés', 650, 'g'],
      ['boeuf', 'au bœuf', 'с говядиной', 's govyadinoy', 'bœuf haché', 650, 'g'],
      ['porc', 'au porc', 'со свининой', 'so svininoy', 'porc haché', 650, 'g'],
      ['agneau', 'à l’agneau', 'с бараниной', 's baraninoy', 'agneau haché', 650, 'g'],
      ['poulet', 'au poulet', 'с курицей', 's kuritsey', 'poulet haché', 650, 'g'],
      ['dinde', 'à la dinde', 'с индейкой', 's indeykoy', 'dinde hachée', 650, 'g'],
      ['renne', 'au renne du Nord', 'с олениной', 's oleninoy', 'viande de renne hachée', 650, 'g'],
      ['brochet', 'au brochet', 'со щукой', 'so shchukoy', 'filet de brochet haché', 650, 'g'],
      ['champignons', 'aux champignons', 'с грибами', 's gribami', 'champignons bruns hachés', 650, 'g'],
      ['chou', 'au chou et aux oignons', 'с капустой и луком', 's kapustoy i lukom', 'chou braisé aux oignons', 650, 'g'],
    ),
    baseSteps: ['Pétrir farine, œufs, eau et moitié du sel jusqu’à pâte lisse, couvrir puis laisser détendre trente minutes pour pouvoir l’abaisser finement.', 'Mélanger les oignons très finement hachés avec le poivre et le sel restant; fariner légèrement le plan de travail sans assécher la pâte.'],
    finishSteps: ['Mélanger {main} aux oignons, déposer de petites portions sur des disques de pâte puis pincer soigneusement chaque bord sans emprisonner d’air.', 'Plonger les pelmeni par petites quantités dans une grande casserole d’eau avec laurier et huile, remuer puis cuire encore cinq minutes après leur remontée.', 'Égoutter avec une écumoire, parsemer d’aneth et servir immédiatement pendant que la pâte reste souple et la farce juteuse.'],
    mode: 'raw-dough', prepTime: 55, cookTime: 25, waitTime: 30, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Hiver', baseCalories: 330, baseProtein: 11, familyScore: 4.9, batchable: true, leftoverFriendly: false,
    tip: 'Une petite farce et un bord parfaitement sec évitent que les pelmeni s’ouvrent pendant la cuisson.', storage: 'Congeler crus et séparés sur une plaque puis transférer en sac; cuire sans décongélation et ne jamais recongeler.', emoji: '🥟', palette: ['#D9C6A2', '#8A6545'],
  },
  {
    key: 'manty-volga', title: 'Manty de la Volga', nativeTitle: 'Манты Поволжья', romanizedTitle: 'Manty Povolzhya',
    region: 'Tatarstan, Bachkortostan et région de la Volga', style: 'Raviolis généreux cuits à la vapeur', category: 'Cuisine de la Volga',
    description: 'De grands raviolis à pâte fine cuisent à la vapeur autour d’une farce taillée finement, pour conserver les jus sans mouiller la pâte.',
    culturalNote: 'Les manty relèvent d’un vaste héritage turcique et centre-asiatique; ils font aussi partie des cuisines tatare et bachkire de la Fédération de Russie.',
    baseIngredients: ingredients(['farine de blé', 620, 'g'], ['œufs', 2, 'pièces'], ['eau froide', 250, 'ml'], ['sel fin', 11, 'g'], ['oignons', 300, 'g'], ['poivre noir', 4, 'g'], ['cumin moulu', 4, 'g'], ['huile de tournesol', 18, 'ml']),
    variants: variants(
      ['agneau', 'à l’agneau', 'с бараниной', 's baraninoy', 'agneau haché', 680, 'g'],
      ['boeuf', 'au bœuf', 'с говядиной', 's govyadinoy', 'bœuf haché', 680, 'g'],
      ['cheval', 'à la viande chevaline', 'с кониной', 's koninoy', 'viande chevaline hachée', 680, 'g'],
      ['canard', 'au canard', 'с уткой', 's utkoy', 'canard haché', 680, 'g'],
      ['dinde', 'à la dinde', 'с индейкой', 's indeykoy', 'dinde hachée', 680, 'g'],
      ['potiron', 'au potiron', 'с тыквой', 's tykvoy', 'potiron râpé', 720, 'g'],
      ['pommes-terre', 'aux pommes de terre', 'с картофелем', 's kartofelem', 'pommes de terre en petits dés', 720, 'g'],
      ['champignons', 'aux champignons', 'с грибами', 's gribami', 'champignons bruns hachés', 680, 'g'],
      ['chou', 'au chou', 'с капустой', 's kapustoy', 'chou blanc finement émincé', 700, 'g'],
      ['lentilles', 'aux lentilles', 'с чечевицей', 's chechevitsey', 'lentilles vertes cuites', 640, 'g'],
    ),
    baseSteps: ['Pétrir farine, œufs, eau et moitié du sel huit minutes, couvrir la pâte puis la laisser reposer trente minutes à température fraîche.', 'Mélanger oignons finement hachés, cumin, poivre et sel restant; huiler très légèrement les étages du panier vapeur.'],
    finishSteps: ['Associer {main} aux oignons, répartir sur des carrés de pâte fine puis réunir et pincer les quatre angles sans laisser de fuite.', 'Espacer les manty dans le panier et cuire à vapeur soutenue, couvercle fermé, pendant trente-cinq à quarante minutes sans manquer d’eau.', 'Laisser reposer trois minutes, décoller avec une spatule fine et servir chaud en veillant à conserver le jus dans chaque ravioli.'],
    mode: 'steam-dough', prepTime: 55, cookTime: 40, waitTime: 33, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année', baseCalories: 340, baseProtein: 11, familyScore: 4.8, batchable: true, leftoverFriendly: false,
    tip: 'La farce ne doit pas être tassée: la vapeur doit cuire uniformément le centre sans faire éclater les jointures.', storage: 'Réfrigérer les manty cuits un jour et les réchauffer une seule fois à la vapeur jusqu’à cœur fumant.', emoji: '🥟', palette: ['#C9945E', '#76503A'],
  },
  {
    key: 'goloubtsy', title: 'Goloubtsy roulés au chou', nativeTitle: 'Голубцы', romanizedTitle: 'Golubtsy',
    region: 'Russie européenne et région de la Volga', style: 'Feuilles de chou farcies et braisées', category: 'Légumes farcis',
    description: 'Des feuilles de chou assouplies enveloppent une farce au riz, puis braisent dans une sauce tomate douce jusqu’à devenir fondantes sans se défaire.',
    culturalNote: 'Les feuilles farcies circulent dans de nombreuses cuisines d’Europe orientale et ottomanes; la version russe moderne associe souvent chou blanc, riz et sauce tomatée.',
    baseIngredients: ingredients(['chou blanc entier', 1.4, 'kg'], ['riz rond', 220, 'g'], ['oignons', 220, 'g'], ['carottes', 180, 'g'], ['tomates concassées', 520, 'g'], ['bouillon de légumes', 650, 'ml'], ['huile de tournesol', 35, 'ml'], ['aneth frais', 20, 'g'], ['paprika doux', 5, 'g'], ['sel fin', 10, 'g'], ['poivre noir', 3, 'g']),
    variants: variants(
      ['boeuf-porc', 'au bœuf et au porc', 'с говядиной и свининой', 's govyadinoy i svininoy', 'farce de bœuf et porc hachés', 620, 'g'],
      ['boeuf', 'au bœuf', 'с говядиной', 's govyadinoy', 'bœuf haché', 620, 'g'],
      ['porc', 'au porc', 'со свининой', 'so svininoy', 'porc haché', 620, 'g'],
      ['agneau', 'à l’agneau', 'с бараниной', 's baraninoy', 'agneau haché', 620, 'g'],
      ['poulet', 'au poulet', 'с курицей', 's kuritsey', 'poulet haché', 620, 'g'],
      ['dinde', 'à la dinde', 'с индейкой', 's indeykoy', 'dinde hachée', 620, 'g'],
      ['champignons', 'aux champignons', 'с грибами', 's gribami', 'champignons bruns hachés', 620, 'g'],
      ['lentilles', 'aux lentilles', 'с чечевицей', 's chechevitsey', 'lentilles brunes cuites', 580, 'g'],
      ['haricots', 'aux haricots blancs', 'с белой фасолью', 's beloy fasolyu', 'haricots blancs cuits écrasés', 580, 'g'],
      ['sarrasin', 'au sarrasin et aux cèpes', 'с гречкой и белыми грибами', 's grechkoy i belymi gribami', 'sarrasin cuit aux cèpes', 600, 'g'],
    ),
    baseSteps: ['Blanchir le chou entier en détachant les feuilles assouplies, rafraîchir celles-ci puis amincir leur grosse nervure sans les percer.', 'Cuire le riz seulement à moitié, faire suer oignons et carottes dans l’huile puis mélanger la moitié des légumes au riz avec paprika, sel et poivre.'],
    finishSteps: ['Ajouter {main} au riz, déposer la farce sur les feuilles et rouler fermement en rabattant les côtés.', 'Ranger les rouleaux jointure dessous, couvrir de tomates, bouillon et légumes restants puis braiser à couvert jusqu’à feuilles tendres et farce cuite.', 'Laisser reposer dix minutes, parsemer d’aneth et servir avec la sauce de braisage réduite autour des rouleaux.'],
    mode: 'raw-dough', prepTime: 50, cookTime: 65, waitTime: 10, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Automne', baseCalories: 285, baseProtein: 8, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Amincir la nervure centrale permet de rouler sans déchirer la feuille et assure une cuisson régulière.', storage: 'Garder deux jours au réfrigérateur dans leur sauce et réchauffer une seule fois jusqu’à cœur très chaud.', emoji: '🥬', palette: ['#6C7D3E', '#C95D3F'],
  },
  {
    key: 'boeuf-stroganov', title: 'Stroganov à la smetana', nativeTitle: 'Бефстроганов', romanizedTitle: 'Befstroganov',
    region: 'Saint-Pétersbourg et cuisine russe urbaine', style: 'Émincé nappé de sauce à la smetana', category: 'Plats en sauce',
    description: 'Oignons, champignons, moutarde et smetana donnent une sauce courte et veloutée qui nappe la garniture saisie sans bouillir après l’ajout de crème.',
    culturalNote: 'Le bœuf Stroganov est documenté dans la cuisine russe du XIXe siècle et porte un nom aristocratique; ses formes internationales ont ensuite beaucoup varié.',
    baseIngredients: ingredients(['oignons', 240, 'g'], ['champignons bruns', 360, 'g'], ['smetana', 280, 'g'], ['bouillon de légumes', 350, 'ml'], ['moutarde', 28, 'g'], ['beurre', 45, 'g'], ['huile de tournesol', 25, 'ml'], ['farine de blé', 22, 'g'], ['aneth frais', 18, 'g'], ['poivre noir', 4, 'g'], ['sel fin', 8, 'g']),
    variants: variants(
      ['boeuf-filet', 'au filet de bœuf', 'с говяжьей вырезкой', 's govyazhey vyrezkoy', 'filet de bœuf', 680, 'g'],
      ['boeuf-paleron', 'au paleron de bœuf', 'с говяжьей лопаткой', 's govyazhey lopatkoy', 'paleron de bœuf', 700, 'g'],
      ['veau', 'au veau', 'с телятиной', 's telyatinoy', 'noix de veau', 680, 'g'],
      ['porc', 'au porc', 'со свининой', 'so svininoy', 'filet de porc', 680, 'g'],
      ['poulet', 'au poulet', 'с курицей', 's kuritsey', 'blancs de poulet', 680, 'g'],
      ['dinde', 'à la dinde', 'с индейкой', 's indeykoy', 'blanc de dinde', 680, 'g'],
      ['renne', 'au renne', 'с олениной', 's oleninoy', 'filet de renne', 680, 'g'],
      ['saumon', 'au saumon', 'с лососем', 's lososem', 'filet de saumon', 660, 'g'],
      ['cepes', 'aux cèpes', 'с белыми грибами', 's belymi gribami', 'cèpes frais', 700, 'g'],
      ['tofu', 'au tofu et aux champignons', 'с тофу и грибами', 's tofu i gribami', 'tofu ferme', 620, 'g'],
    ),
    baseSteps: ['Saisir les champignons dans l’huile jusqu’à évaporation de leur eau, ajouter oignons et beurre puis cuire doucement jusqu’à coloration blonde.', 'Saupoudrer de farine, remuer une minute puis verser le bouillon progressivement; laisser réduire jusqu’à sauce légèrement nappante.'],
    finishSteps: ['Saisir {main} par petites quantités dans une poêle très chaude puis l’incorporer avec ses sucs à la sauce.', 'Baisser le feu, mélanger moutarde et smetana puis chauffer sans faire bouillir jusqu’à texture lisse et cuisson complète de la garniture.', 'Poivrer, saler, ajouter l’aneth et servir immédiatement afin que la sauce reste brillante et non séparée.'],
    mode: 'direct-hot', prepTime: 25, cookTime: 35, difficulty: 'Facile', budget: 'Moyen', season: 'Toute l’année', baseCalories: 320, baseProtein: 10, familyScore: 4.8, batchable: false, leftoverFriendly: true,
    tip: 'Tempérer la smetana avec un peu de sauce chaude et ne plus faire bouillir évite qu’elle ne tranche.', storage: 'Réfrigérer deux jours et réchauffer doucement une seule fois sans forte ébullition, jusqu’à cœur fumant.', emoji: '🍄', palette: ['#9A6A43', '#E0C6A0'],
  },
  {
    key: 'kotlety-pojarski', title: 'Kotlety Pojarski', nativeTitle: 'Пожарские котлеты', romanizedTitle: 'Pozharskiye kotlety',
    region: 'Torjok, oblast de Tver', style: 'Croquettes moelleuses en chapelure', category: 'Croquettes poêlées',
    description: 'Une farce enrichie de crème et de beurre est façonnée en croquettes, panée puis dorée avant une finition douce qui garde le cœur moelleux.',
    culturalNote: 'Les côtelettes Pojarski sont associées à Torjok et à une auberge de la famille Pojarski; la version classique repose surtout sur une farce de volaille très tendre.',
    baseIngredients: ingredients(['pain de mie', 180, 'g'], ['chapelure de blé', 220, 'g'], ['crème entière', 180, 'ml'], ['beurre froid', 110, 'g'], ['œufs', 2, 'pièces'], ['huile de tournesol', 45, 'ml'], ['muscade moulue', 2, 'g'], ['poivre blanc', 3, 'g'], ['sel fin', 10, 'g'], ['persil plat', 18, 'g']),
    variants: variants(
      ['poulet', 'au poulet classique', 'из курицы', 'iz kuritsy', 'poulet haché', 720, 'g'],
      ['dinde', 'à la dinde', 'из индейки', 'iz indeyki', 'dinde hachée', 720, 'g'],
      ['veau', 'au veau', 'из телятины', 'iz telyatiny', 'veau haché', 720, 'g'],
      ['canard', 'au canard', 'из утки', 'iz utki', 'canard haché', 720, 'g'],
      ['brochet', 'au brochet', 'из щуки', 'iz shchuki', 'filet de brochet haché', 720, 'g'],
      ['saumon', 'au saumon', 'из лосося', 'iz lososya', 'filet de saumon haché', 720, 'g'],
      ['cabillaud', 'au cabillaud', 'из трески', 'iz treski', 'filet de cabillaud haché', 720, 'g'],
      ['champignons', 'aux champignons et noix', 'с грибами и орехами', 's gribami i orekhami', 'champignons hachés aux noix', 720, 'g'],
      ['haricots', 'aux haricots blancs', 'из белой фасоли', 'iz beloy fasoli', 'haricots blancs cuits écrasés', 700, 'g'],
      ['lentilles', 'aux lentilles et cèpes', 'из чечевицы с грибами', 'iz chechevitsy s gribami', 'lentilles cuites aux cèpes', 700, 'g'],
    ),
    baseSteps: ['Tremper le pain de mie dans la crème, l’essorer légèrement puis le mélanger avec beurre froid en petits dés, muscade, poivre et sel.', 'Battre les œufs dans une assiette, répartir la chapelure dans une autre et refroidir les ustensiles de façonnage pendant dix minutes.'],
    finishSteps: ['Incorporer {main} au pain, façonner huit croquettes épaisses puis les passer dans l’œuf et la chapelure sans compacter.', 'Dorer les croquettes dans l’huile sur les deux faces puis finir à feu doux ou au four jusqu’à cuisson complète du centre.', 'Reposer cinq minutes sur une grille, parsemer de persil et servir chaud pour conserver le contraste entre croûte et cœur.'],
    mode: 'direct-hot', prepTime: 35, cookTime: 25, waitTime: 15, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année', baseCalories: 390, baseProtein: 12, familyScore: 4.8, batchable: true, leftoverFriendly: false,
    tip: 'Le beurre doit rester froid dans la farce: il fond pendant la cuisson et donne la texture caractéristique.', storage: 'Réfrigérer un jour et réchauffer une seule fois au four jusqu’à cœur très chaud; la congélation crue est préférable.', emoji: '🍗', palette: ['#B57C39', '#E6C47B'],
  },
  {
    key: 'jarkoe-en-pot', title: 'Jarkoïe en pot', nativeTitle: 'Жаркое в горшочках', romanizedTitle: 'Zharkoye v gorshochkakh',
    region: 'Russie centrale et Oural', style: 'Ragoût de pommes de terre en pot', category: 'Plats mijotés',
    description: 'Pommes de terre, racines et garniture braisent en portions couvertes, concentrant les sucs dans un jus court parfumé au laurier et à l’ail.',
    culturalNote: 'Le mot jarkoïe désignait historiquement des préparations rôties; la forme domestique en pots d’argile est devenue un repas chaleureux largement reconnu en Russie.',
    baseIngredients: ingredients(['pommes de terre', 1.1, 'kg'], ['carottes', 240, 'g'], ['oignons', 260, 'g'], ['champignons bruns', 300, 'g'], ['bouillon de légumes', 800, 'ml'], ['huile de tournesol', 45, 'ml'], ['ail', 22, 'g'], ['feuilles de laurier', 2, 'pièces'], ['thym séché', 3, 'g'], ['sel fin', 10, 'g'], ['poivre noir', 4, 'g']),
    variants: variants(
      ['boeuf', 'au bœuf', 'с говядиной', 's govyadinoy', 'paleron de bœuf', 760, 'g'],
      ['porc', 'au porc', 'со свининой', 'so svininoy', 'épaule de porc', 740, 'g'],
      ['agneau', 'à l’agneau', 'с бараниной', 's baraninoy', 'épaule d’agneau', 740, 'g'],
      ['poulet', 'au poulet', 'с курицей', 's kuritsey', 'cuisses de poulet', 740, 'g'],
      ['canard', 'au canard', 'с уткой', 's utkoy', 'cuisses de canard', 740, 'g'],
      ['renne', 'au renne', 'с олениной', 's oleninoy', 'épaule de renne', 740, 'g'],
      ['saucisse', 'à la saucisse fumée', 'с копчёной колбасой', 's kopchyonoy kolbasoy', 'saucisse de porc fumée', 560, 'g'],
      ['cepes', 'aux cèpes', 'с белыми грибами', 's belymi gribami', 'cèpes frais', 680, 'g'],
      ['haricots', 'aux haricots rouges', 'с красной фасолью', 's krasnoy fasolyu', 'haricots rouges cuits', 620, 'g'],
      ['tofu', 'au tofu fumé', 'с копчёным тофу', 's kopchyonym tofu', 'tofu fumé', 560, 'g'],
    ),
    baseSteps: ['Couper pommes de terre et carottes en morceaux égaux, émincer oignons et champignons puis les faire dorer séparément dans la moitié de l’huile.', 'Répartir légumes, ail, laurier, thym, sel et poivre dans quatre pots allant au four, puis verser le bouillon chaud à mi-hauteur.'],
    finishSteps: ['Faire colorer {main} dans l’huile restante, le répartir avec ses sucs entre les pots puis couvrir hermétiquement.', 'Cuire au four à 180 °C jusqu’à viande ou garniture tendre et pommes de terre fondantes, en vérifiant qu’un fond de liquide subsiste.', 'Reposer dix minutes hors du four, retirer le laurier et servir prudemment dans les pots encore très chauds.'],
    mode: 'stew', prepTime: 30, cookTime: 85, waitTime: 10, difficulty: 'Facile', budget: 'Moyen', season: 'Hiver', baseCalories: 330, baseProtein: 8, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Un pot rempli aux trois quarts et bien couvert braise les aliments au lieu de les dessécher.', storage: 'Transvaser hors des pots chauds, refroidir rapidement, réfrigérer deux jours et réchauffer une seule fois à cœur.', emoji: '🍲', palette: ['#8B4F32', '#D7A85B'],
  },
  {
    key: 'chou-braise', title: 'Chou braisé à la russe', nativeTitle: 'Тушёная капуста', romanizedTitle: 'Tushyonaya kapusta',
    region: 'Russie européenne', style: 'Chou fondant aigre-doux', category: 'Poêlées de légumes',
    description: 'Le chou cuit lentement avec oignon, carotte, tomate et une pointe de vinaigre jusqu’à devenir fondant tout en gardant une légère acidité.',
    culturalNote: 'Le chou braisé est un plat domestique courant et une garniture classique; enrichi de viande, de champignons ou de légumineuses, il devient aisément un repas complet.',
    baseIngredients: ingredients(['chou blanc', 1.2, 'kg'], ['carottes', 240, 'g'], ['oignons', 260, 'g'], ['tomates concassées', 380, 'g'], ['huile de tournesol', 45, 'ml'], ['bouillon de légumes', 300, 'ml'], ['vinaigre de pomme', 25, 'ml'], ['sucre', 10, 'g'], ['feuilles de laurier', 2, 'pièces'], ['sel fin', 9, 'g'], ['poivre noir', 3, 'g']),
    variants: variants(
      ['porc', 'au porc', 'со свининой', 'so svininoy', 'épaule de porc', 620, 'g'],
      ['boeuf', 'au bœuf', 'с говядиной', 's govyadinoy', 'paleron de bœuf', 620, 'g'],
      ['saucisse', 'aux saucisses fumées', 'с копчёными колбасками', 's kopchyonymi kolbaskami', 'saucisses de porc fumées', 520, 'g'],
      ['poulet', 'au poulet', 'с курицей', 's kuritsey', 'cuisses de poulet', 620, 'g'],
      ['canard', 'au canard', 'с уткой', 's utkoy', 'cuisses de canard', 620, 'g'],
      ['cepes', 'aux cèpes', 'с белыми грибами', 's belymi gribami', 'cèpes frais', 560, 'g'],
      ['pleurotes', 'aux pleurotes', 'с вешенками', 's veshenkami', 'pleurotes', 580, 'g'],
      ['haricots', 'aux haricots blancs', 'с белой фасолью', 's beloy fasolyu', 'haricots blancs cuits', 520, 'g'],
      ['lentilles', 'aux lentilles vertes', 'с зелёной чечевицей', 's zelyonoy chechevitsey', 'lentilles vertes cuites', 500, 'g'],
      ['tofu', 'au tofu fumé', 'с копчёным тофу', 's kopchyonym tofu', 'tofu fumé', 480, 'g'],
    ),
    baseSteps: ['Émincer finement le chou, saler très légèrement et le masser deux minutes; faire revenir oignons et carottes dans l’huile.', 'Ajouter le chou par poignées, laisser tomber puis incorporer tomates, bouillon, laurier, vinaigre, sucre et poivre.'],
    finishSteps: ['Ajouter {main}, couvrir et braiser à feu doux en remuant régulièrement jusqu’à chou fondant et garniture entièrement cuite.', 'Découvrir les dix dernières minutes pour réduire le jus, puis goûter et ajuster sel, vinaigre ou sucre sans masquer le chou.', 'Retirer le laurier et laisser reposer cinq minutes avant de servir chaud dans des assiettes creuses.'],
    mode: 'stew', prepTime: 25, cookTime: 60, waitTime: 5, difficulty: 'Très facile', budget: 'Petit', season: 'Automne', baseCalories: 220, baseProtein: 6, familyScore: 4.6, batchable: true, leftoverFriendly: true,
    tip: 'Ajouter le chou en plusieurs fois permet une cuisson uniforme sans remplir excessivement la cocotte.', storage: 'Conserver trois jours au réfrigérateur, ou deux jours avec viande, puis réchauffer une fois jusqu’à frémissement.', emoji: '🥬', palette: ['#71823B', '#C86B3A'],
  },
  {
    key: 'sarrasin-marchand', title: 'Sarrasin façon marchand', nativeTitle: 'Гречка по-купечески', romanizedTitle: 'Grechka po-kupecheski',
    region: 'Russie centrale', style: 'Kacha de sarrasin aux sucs de cuisson', category: 'Kachas salées',
    description: 'Le sarrasin grillé absorbe un bouillon tomaté et les sucs d’une garniture dorée, donnant des grains séparés et un plat complet en une cocotte.',
    culturalNote: 'La kacha de sarrasin occupe une place centrale dans la cuisine russe; la dénomination « façon marchand » désigne aujourd’hui une version enrichie de viande et de légumes.',
    baseIngredients: ingredients(['sarrasin grillé', 420, 'g'], ['oignons', 230, 'g'], ['carottes', 220, 'g'], ['tomates concassées', 320, 'g'], ['bouillon de légumes', 900, 'ml'], ['huile de tournesol', 40, 'ml'], ['ail', 18, 'g'], ['feuilles de laurier', 2, 'pièces'], ['persil plat', 22, 'g'], ['sel fin', 9, 'g'], ['poivre noir', 3, 'g']),
    variants: variants(
      ['porc', 'au porc', 'со свининой', 'so svininoy', 'porc haché', 600, 'g'],
      ['boeuf', 'au bœuf', 'с говядиной', 's govyadinoy', 'bœuf haché', 600, 'g'],
      ['veau', 'au veau', 'с телятиной', 's telyatinoy', 'veau haché', 600, 'g'],
      ['poulet', 'au poulet', 'с курицей', 's kuritsey', 'poulet haché', 600, 'g'],
      ['dinde', 'à la dinde', 'с индейкой', 's indeykoy', 'dinde hachée', 600, 'g'],
      ['canard', 'au canard', 'с уткой', 's utkoy', 'canard haché', 600, 'g'],
      ['cepes', 'aux cèpes', 'с белыми грибами', 's belymi gribami', 'cèpes frais', 600, 'g'],
      ['champignons', 'aux champignons bruns', 'с шампиньонами', 's shampinonami', 'champignons bruns', 620, 'g'],
      ['lentilles', 'aux lentilles', 'с чечевицей', 's chechevitsey', 'lentilles vertes cuites', 540, 'g'],
      ['tofu', 'au tofu fumé', 'с копчёным тофу', 's kopchyonym tofu', 'tofu fumé', 500, 'g'],
    ),
    baseSteps: ['Rincer rapidement le sarrasin, l’égoutter puis le griller à sec trois minutes pour renforcer son parfum sans brûler les grains.', 'Faire revenir oignons et carottes dans l’huile, ajouter ail et tomates puis réduire avant de verser bouillon et laurier.'],
    finishSteps: ['Faire dorer {main}, l’ajouter avec le sarrasin au bouillon puis couvrir et cuire à feu doux jusqu’à absorption.', 'Couper le feu, saler, poivrer et laisser gonfler dix minutes sans soulever le couvercle afin de séparer les grains.', 'Retirer le laurier, aérer à la fourchette, ajouter le persil et servir chaud directement depuis la cocotte.'],
    mode: 'direct-hot', prepTime: 20, cookTime: 38, waitTime: 10, difficulty: 'Très facile', budget: 'Petit', season: 'Toute l’année', baseCalories: 340, baseProtein: 12, familyScore: 4.7, batchable: true, leftoverFriendly: true,
    tip: 'Le sarrasin doit gonfler hors du feu après absorption: le remuer pendant la cuisson le rend pâteux.', storage: 'Réfrigérer deux jours en boîte peu profonde et réchauffer une seule fois avec une cuillerée d’eau.', emoji: '🌾', palette: ['#7B583A', '#C89A54'],
  },
  {
    key: 'gratin-pommes-terre', title: 'Gratin russe de pommes de terre', nativeTitle: 'Картофельная запеканка', romanizedTitle: 'Kartofelnaya zapekanka',
    region: 'Russie européenne et cuisine soviétique domestique', style: 'Purée gratinée autour d’une farce', category: 'Gratins familiaux',
    description: 'Une farce savoureuse est enfermée entre deux couches de purée souple, badigeonnée d’œuf puis cuite jusqu’à croûte dorée et cœur brûlant.',
    culturalNote: 'La zapekanka désigne une vaste famille de plats cuits au four; la version de pommes de terre et viande est devenue un classique des cantines et foyers du XXe siècle.',
    baseIngredients: ingredients(['pommes de terre', 1.4, 'kg'], ['lait entier', 280, 'ml'], ['beurre', 65, 'g'], ['œufs', 2, 'pièces'], ['oignons', 240, 'g'], ['carottes', 180, 'g'], ['huile de tournesol', 30, 'ml'], ['muscade moulue', 2, 'g'], ['aneth frais', 20, 'g'], ['sel fin', 10, 'g'], ['poivre noir', 3, 'g']),
    variants: variants(
      ['boeuf', 'au bœuf haché', 'с говяжьим фаршем', 's govyazhim farshem', 'bœuf haché', 620, 'g'],
      ['porc', 'au porc haché', 'со свиным фаршем', 'so svinym farshem', 'porc haché', 620, 'g'],
      ['mixte', 'au bœuf et au porc', 'со смешанным фаршем', 'so smeshannym farshem', 'farce de bœuf et porc hachés', 620, 'g'],
      ['poulet', 'au poulet', 'с курицей', 's kuritsey', 'poulet haché', 620, 'g'],
      ['dinde', 'à la dinde', 'с индейкой', 's indeykoy', 'dinde hachée', 620, 'g'],
      ['saumon', 'au saumon', 'с лососем', 's lososem', 'filet de saumon', 600, 'g'],
      ['champignons', 'aux champignons', 'с грибами', 's gribami', 'champignons bruns hachés', 620, 'g'],
      ['cepes', 'aux cèpes et sarrasin', 'с белыми грибами и гречкой', 's belymi gribami i grechkoy', 'cèpes au sarrasin cuit', 620, 'g'],
      ['lentilles', 'aux lentilles', 'с чечевицей', 's chechevitsey', 'lentilles brunes cuites', 580, 'g'],
      ['chou', 'au chou braisé', 'с тушёной капустой', 's tushyonoy kapustoy', 'chou braisé', 650, 'g'],
    ),
    baseSteps: ['Cuire les pommes de terre jusqu’à tendreté, les égoutter puis les écraser avec lait chaud, beurre, muscade, moitié du sel et un œuf.', 'Faire suer oignons et carottes dans l’huile jusqu’à texture fondante, puis huiler légèrement un plat profond allant au four.'],
    finishSteps: ['Mélanger {main} aux légumes, étaler cette farce entre deux couches régulières de purée puis lisser sans tasser.', 'Badigeonner avec l’œuf restant battu et cuire à 190 °C jusqu’à surface dorée et centre entièrement chaud.', 'Laisser reposer dix minutes, parsemer d’aneth et découper en parts nettes avec un couteau propre.'],
    mode: 'bake', prepTime: 35, cookTime: 48, waitTime: 10, difficulty: 'Facile', budget: 'Petit', season: 'Hiver', baseCalories: 370, baseProtein: 11, familyScore: 4.7, batchable: true, leftoverFriendly: true,
    tip: 'Une farce refroidie et assez sèche empêche la purée de glisser et le gratin de rendre de l’eau.', storage: 'Réfrigérer deux jours en portions et réchauffer une seule fois au four jusqu’à 74 °C au centre.', emoji: '🥔', palette: ['#D5A94C', '#805B37'],
  },
  {
    key: 'koulibiac', title: 'Koulibiac en grande tourte', nativeTitle: 'Кулебяка', romanizedTitle: 'Kulebyaka',
    region: 'Moscou, Saint-Pétersbourg et Russie du Nord', style: 'Tourte longue à farce stratifiée', category: 'Grandes tourtes',
    description: 'Une pâte levée enferme une farce cuite et bien égouttée, séparée par sarrasin et herbes pour obtenir des tranches structurées sans fond détrempé.',
    culturalNote: 'Le koulibiac est une grande tourte russe connue pour ses farces généreuses parfois disposées en couches; poisson, céréales, chou et champignons y sont historiques.',
    baseIngredients: ingredients(['farine de blé', 700, 'g'], ['lait entier', 280, 'ml'], ['beurre', 100, 'g'], ['œufs', 3, 'pièces'], ['levure boulangère sèche', 8, 'g'], ['sarrasin grillé', 220, 'g'], ['oignons', 220, 'g'], ['aneth frais', 24, 'g'], ['sucre', 12, 'g'], ['sel fin', 11, 'g'], ['poivre noir', 3, 'g']),
    variants: variants(
      ['saumon', 'au saumon', 'с лососем', 's lososem', 'filet de saumon', 700, 'g'],
      ['esturgeon', 'à l’esturgeon', 'с осетриной', 's osetrinoy', 'filet d’esturgeon', 700, 'g'],
      ['cabillaud', 'au cabillaud', 'с треской', 's treskoy', 'filet de cabillaud', 700, 'g'],
      ['truite', 'à la truite', 'с форелью', 's forelyu', 'filet de truite', 700, 'g'],
      ['brochet', 'au brochet', 'со щукой', 'so shchukoy', 'filet de brochet', 700, 'g'],
      ['boeuf', 'au bœuf et au chou', 'с говядиной и капустой', 's govyadinoy i kapustoy', 'bœuf haché au chou', 700, 'g'],
      ['poulet', 'au poulet et aux champignons', 'с курицей и грибами', 's kuritsey i gribami', 'poulet haché aux champignons', 700, 'g'],
      ['cepes', 'aux cèpes', 'с белыми грибами', 's belymi gribami', 'cèpes poêlés', 700, 'g'],
      ['chou', 'au chou et aux œufs', 'с капустой и яйцом', 's kapustoy i yaytsom', 'chou braisé aux œufs durs', 700, 'g'],
      ['lentilles', 'aux lentilles et champignons', 'с чечевицей и грибами', 's chechevitsey i gribami', 'lentilles cuites aux champignons', 700, 'g'],
    ),
    baseSteps: ['Délayer levure et sucre dans le lait tiède, ajouter farine, deux œufs, beurre et sel puis pétrir; couvrir et laisser lever soixante minutes.', 'Cuire le sarrasin dans deux fois son volume d’eau, faire fondre les oignons, mélanger avec aneth et poivre puis refroidir complètement.'],
    finishSteps: ['Associer {main} au sarrasin, étaler la pâte, déposer la farce refroidie en longueur puis fermer et souder la tourte jointure dessous.', 'Laisser lever vingt minutes, dorer avec l’œuf restant, percer trois évents puis cuire à 185 °C jusqu’à croûte brune et centre chaud.', 'Reposer quinze minutes sur une grille avant de trancher, afin que la vapeur s’échappe sans détremper la croûte.'],
    mode: 'bake', prepTime: 55, cookTime: 45, waitTime: 95, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année', baseCalories: 440, baseProtein: 14, familyScore: 4.9, batchable: true, leftoverFriendly: true,
    tip: 'Toutes les farces doivent être froides et peu humides avant le montage pour préserver la levée et le fond de pâte.', storage: 'Conserver deux jours au réfrigérateur et réchauffer une seule fois au four jusqu’à cœur fumant.', emoji: '🥧', palette: ['#AD733C', '#E4C37C'],
  },
  {
    key: 'rybnik-pomor', title: 'Rybnik du Nord', nativeTitle: 'Поморский рыбник', romanizedTitle: 'Pomorskiy rybnik',
    region: 'Pomorié, Carélie et oblast d’Arkhangelsk', style: 'Tourte rustique au poisson', category: 'Tourtes du Nord',
    description: 'Une pâte de seigle et de blé enferme poisson, oignon et pomme de terre en couches serrées, puis cuit longuement pour concentrer le jus marin.',
    culturalNote: 'Les rybniki sont des tourtes de poisson du Nord russe; formes, pâte et espèces suivent les ressources des côtes de la mer Blanche, des lacs et des rivières.',
    baseIngredients: ingredients(['farine de blé', 440, 'g'], ['farine de seigle', 260, 'g'], ['eau tiède', 340, 'ml'], ['levure boulangère sèche', 8, 'g'], ['huile de tournesol', 55, 'ml'], ['pommes de terre', 480, 'g'], ['oignons', 280, 'g'], ['aneth frais', 24, 'g'], ['sucre', 10, 'g'], ['sel fin', 11, 'g'], ['poivre noir', 3, 'g']),
    variants: variants(
      ['saumon', 'au saumon', 'с лососем', 's lososem', 'filet de saumon', 820, 'g'],
      ['truite', 'à la truite', 'с форелью', 's forelyu', 'filet de truite', 820, 'g'],
      ['coregone', 'au corégone', 'с сигом', 's sigom', 'filet de corégone', 820, 'g'],
      ['cabillaud', 'au cabillaud', 'с треской', 's treskoy', 'filet de cabillaud', 820, 'g'],
      ['brochet', 'au brochet', 'со щукой', 'so shchukoy', 'filet de brochet', 820, 'g'],
      ['sandre', 'au sandre', 'с судаком', 's sudakom', 'filet de sandre', 820, 'g'],
      ['perche', 'à la perche', 'с окунем', 's okunem', 'filets de perche', 820, 'g'],
      ['lotte', 'à la lotte', 'с налимом', 's nalimom', 'filet de lotte', 820, 'g'],
      ['hareng', 'au hareng frais', 'со свежей сельдью', 'so svezhey seldyu', 'filets de hareng frais', 820, 'g'],
      ['saumon-cabillaud', 'au saumon et cabillaud', 'с лососем и треской', 's lososem i treskoy', 'saumon et cabillaud frais', 820, 'g'],
    ),
    baseSteps: ['Pétrir les deux farines avec eau, levure, sucre, moitié de l’huile et sel, couvrir puis laisser lever soixante minutes à l’abri des courants d’air.', 'Émincer très finement pommes de terre et oignons, les mélanger avec aneth, poivre et huile restante puis préparer une plaque chemisée.'],
    finishSteps: ['Répartir pommes de terre, {main} et oignons sur une abaisse, couvrir de pâte puis souder fermement et percer deux petites cheminées.', 'Cuire à 185 °C jusqu’à croûte bien colorée, pommes de terre tendres et poisson entièrement cuit au centre de la tourte.', 'Reposer quinze minutes sous un linge propre puis découper avec un couteau dentelé pour conserver les couches.'],
    mode: 'bake', prepTime: 45, cookTime: 55, waitTime: 75, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année', baseCalories: 390, baseProtein: 12, familyScore: 4.8, batchable: true, leftoverFriendly: false,
    tip: 'Des tranches de pomme de terre très fines cuisent dans le jus du poisson sans rester croquantes sous la croûte.', storage: 'Réfrigérer sous deux heures, consommer dans la journée et réchauffer une seule fois au four jusqu’à cœur chaud.', emoji: '🐟', palette: ['#6C7681', '#C49B5B'],
  },
  {
    key: 'kournik', title: 'Kournik de fête', nativeTitle: 'Курник', romanizedTitle: 'Kurnik',
    region: 'Russie centrale, Oural et région d’Orenbourg', style: 'Tourte cérémonielle à plusieurs couches', category: 'Tourtes de fête',
    description: 'Une tourte bombée alterne crêpes fines, céréale et farce cuite, afin que chaque tranche garde des couches nettes sous une croûte dorée.',
    culturalNote: 'Le kournik est traditionnellement associé aux mariages et fêtes; son nom rappelle la poule, mais les versions régionales ont multiplié céréales, œufs et champignons.',
    baseIngredients: ingredients(['farine de blé', 720, 'g'], ['lait entier', 420, 'ml'], ['beurre', 120, 'g'], ['œufs', 4, 'pièces'], ['levure boulangère sèche', 8, 'g'], ['riz rond', 240, 'g'], ['oignons', 240, 'g'], ['champignons bruns', 300, 'g'], ['aneth frais', 22, 'g'], ['sel fin', 11, 'g'], ['poivre noir', 3, 'g']),
    variants: variants(
      ['poulet-classique', 'au poulet classique', 'с курицей', 's kuritsey', 'cuisses de poulet désossées', 720, 'g'],
      ['poulet-cepes', 'au poulet et aux cèpes', 'с курицей и белыми грибами', 's kuritsey i belymi gribami', 'poulet haché aux cèpes', 720, 'g'],
      ['poulet-sarrasin', 'au poulet et au sarrasin', 'с курицей и гречкой', 's kuritsey i grechkoy', 'poulet haché au sarrasin cuit', 720, 'g'],
      ['poulet-oeufs', 'au poulet, œufs et aneth', 'с курицей, яйцом и укропом', 's kuritsey yaytsom i ukropom', 'poulet haché aux œufs durs', 720, 'g'],
      ['dinde', 'à la dinde et aux champignons', 'с индейкой и грибами', 's indeykoy i gribami', 'dinde hachée aux champignons', 720, 'g'],
      ['canard', 'au canard et au sarrasin', 'с уткой и гречкой', 's utkoy i grechkoy', 'canard haché au sarrasin cuit', 720, 'g'],
      ['caille', 'à la caille et au riz', 'с перепёлкой и рисом', 's perepyolkoy i risom', 'viande de caille hachée au riz', 720, 'g'],
      ['veau', 'au veau et aux cèpes', 'с телятиной и белыми грибами', 's telyatinoy i belymi gribami', 'veau haché aux cèpes', 720, 'g'],
      ['champignons', 'aux champignons et au sarrasin', 'с грибами и гречкой', 's gribami i grechkoy', 'champignons poêlés au sarrasin', 720, 'g'],
      ['chou', 'au chou, œufs et aneth', 'с капустой, яйцом и укропом', 's kapustoy yaytsom i ukropom', 'chou braisé aux œufs durs', 720, 'g'],
    ),
    baseSteps: ['Préparer une pâte levée avec farine, moitié du lait, beurre, deux œufs, levure et sel; pétrir puis laisser lever soixante minutes.', 'Cuire le riz, poêler oignons et champignons, puis confectionner avec le lait et les œufs restants quatre crêpes fines; tout refroidir.'],
    finishSteps: ['Mélanger {main} au riz et aux herbes, alterner crêpes et farce sur une abaisse puis recouvrir d’une seconde abaisse en formant un dôme.', 'Souder, décorer avec les chutes, percer une cheminée et cuire à 180 °C jusqu’à croûte brune et centre brûlant.', 'Laisser reposer vingt minutes sur une grille avant de trancher, afin que les couches se stabilisent sans détremper la pâte.'],
    mode: 'bake', prepTime: 70, cookTime: 55, waitTime: 80, difficulty: 'Intermédiaire', budget: 'Généreux', season: 'Toute l’année', baseCalories: 480, baseProtein: 16, familyScore: 4.9, batchable: true, leftoverFriendly: true,
    tip: 'Chaque composant doit être froid avant le montage; les crêpes internes isolent les couches et retiennent les jus.', storage: 'Réfrigérer deux jours en parts et réchauffer une seule fois au four jusqu’à centre très chaud.', emoji: '🥧', palette: ['#A86435', '#E7C475'],
  },
  {
    key: 'macaronis-marine', title: 'Macaronis à la marine', nativeTitle: 'Макароны по-флотски', romanizedTitle: 'Makarony po-flotski',
    region: 'Russie et cuisine soviétique du quotidien', style: 'Pâtes sautées à la garniture émiettée', category: 'Plats de pâtes',
    description: 'Des pâtes courtes encore fermes sont mélangées à une garniture émiettée, des oignons bien dorés et un peu d’eau de cuisson pour lier sans sauce lourde.',
    culturalNote: 'Les makarony po-flotski sont associés à l’alimentation navale et aux cuisines soviétiques, mais leur histoire précise est discutée; le plat reste un repère domestique simple.',
    baseIngredients: ingredients(['pâtes de blé courtes', 520, 'g'], ['oignons', 300, 'g'], ['carottes', 160, 'g'], ['huile de tournesol', 45, 'ml'], ['beurre', 35, 'g'], ['ail', 16, 'g'], ['feuilles de laurier', 2, 'pièces'], ['persil plat', 22, 'g'], ['sel fin', 9, 'g'], ['poivre noir', 4, 'g']),
    variants: variants(
      ['boeuf', 'au bœuf haché', 'с говяжьим фаршем', 's govyazhim farshem', 'bœuf haché', 650, 'g'],
      ['porc', 'au porc haché', 'со свиным фаршем', 'so svinym farshem', 'porc haché', 650, 'g'],
      ['mixte', 'au bœuf et au porc', 'со смешанным фаршем', 'so smeshannym farshem', 'farce de bœuf et porc hachés', 650, 'g'],
      ['poulet', 'au poulet', 'с курицей', 's kuritsey', 'poulet haché', 650, 'g'],
      ['dinde', 'à la dinde', 'с индейкой', 's indeykoy', 'dinde hachée', 650, 'g'],
      ['agneau', 'à l’agneau', 'с бараниной', 's baraninoy', 'agneau haché', 650, 'g'],
      ['foie', 'au foie de bœuf', 'с говяжьей печенью', 's govyazhey pechenyu', 'foie de bœuf haché', 620, 'g'],
      ['saumon', 'au saumon émietté', 'с лососем', 's lososem', 'filet de saumon', 620, 'g'],
      ['champignons', 'aux champignons', 'с грибами', 's gribami', 'champignons bruns hachés', 650, 'g'],
      ['lentilles', 'aux lentilles', 'с чечевицей', 's chechevitsey', 'lentilles brunes cuites', 600, 'g'],
    ),
    baseSteps: ['Cuire les pâtes dans une grande quantité d’eau salée jusqu’à texture ferme, réserver 250 ml d’eau de cuisson puis égoutter sans rincer.', 'Faire dorer lentement oignons et carottes dans huile et beurre, ajouter ail, laurier et poivre puis retirer le laurier après deux minutes.'],
    finishSteps: ['Ajouter {main} dans la poêle et l’émietter régulièrement pendant la cuisson afin d’éviter les gros amas.', 'Incorporer les pâtes et assez d’eau réservée pour enrober, puis sauter jusqu’à absorption et chaleur uniforme.', 'Rectifier le sel, ajouter le persil et servir aussitôt pendant que les pâtes restent souples mais non collantes.'],
    mode: 'direct-hot', prepTime: 20, cookTime: 28, difficulty: 'Très facile', budget: 'Petit', season: 'Toute l’année', baseCalories: 410, baseProtein: 13, familyScore: 4.6, batchable: true, leftoverFriendly: true,
    tip: 'L’eau amidonnée réservée lie les sucs aux pâtes et évite d’ajouter une sauce étrangère au caractère simple du plat.', storage: 'Réfrigérer deux jours en boîte peu profonde et réchauffer une seule fois jusqu’à vapeur visible.', emoji: '🍝', palette: ['#B6783D', '#E3BA70'],
  },
  {
    key: 'kotlety-maison', title: 'Kotlety maison', nativeTitle: 'Домашние котлеты', romanizedTitle: 'Domashniye kotlety',
    region: 'Russie européenne et Sibérie', style: 'Palets hachés moelleux et dorés', category: 'Croquettes familiales',
    description: 'Une farce assouplie au pain trempé et à l’oignon est façonnée en palets réguliers, colorée à la poêle puis terminée doucement à cœur.',
    culturalNote: 'Les kotlety russes modernes sont le plus souvent des palets de viande hachée plutôt que des côtes entières; elles incarnent une cuisine familiale et de cantine adaptable.',
    baseIngredients: ingredients(['pain de mie', 180, 'g'], ['lait entier', 180, 'ml'], ['oignons', 240, 'g'], ['œufs', 2, 'pièces'], ['chapelure de blé', 180, 'g'], ['huile de tournesol', 55, 'ml'], ['ail', 14, 'g'], ['persil plat', 20, 'g'], ['sel fin', 10, 'g'], ['poivre noir', 4, 'g']),
    variants: variants(
      ['boeuf-porc', 'au bœuf et au porc', 'из говядины и свинины', 'iz govyadiny i svininy', 'farce de bœuf et porc hachés', 720, 'g'],
      ['boeuf', 'au bœuf', 'из говядины', 'iz govyadiny', 'bœuf haché', 720, 'g'],
      ['porc', 'au porc', 'из свинины', 'iz svininy', 'porc haché', 720, 'g'],
      ['veau', 'au veau', 'из телятины', 'iz telyatiny', 'veau haché', 720, 'g'],
      ['agneau', 'à l’agneau', 'из баранины', 'iz baraniny', 'agneau haché', 720, 'g'],
      ['poulet', 'au poulet', 'из курицы', 'iz kuritsy', 'poulet haché', 720, 'g'],
      ['dinde', 'à la dinde', 'из индейки', 'iz indeyki', 'dinde hachée', 720, 'g'],
      ['brochet', 'au brochet', 'из щуки', 'iz shchuki', 'filet de brochet haché', 720, 'g'],
      ['champignons', 'aux champignons et sarrasin', 'из грибов и гречки', 'iz gribov i grechki', 'champignons hachés au sarrasin', 720, 'g'],
      ['haricots', 'aux haricots et oignons', 'из фасоли с луком', 'iz fasoli s lukom', 'haricots blancs cuits écrasés', 700, 'g'],
    ),
    baseSteps: ['Tremper le pain dans le lait dix minutes, l’essorer doucement puis le mélanger avec oignons et ail très finement hachés.', 'Battre les œufs, préparer la chapelure dans une assiette et refroidir le mélange de pain pendant dix minutes avant d’ajouter la garniture.'],
    finishSteps: ['Incorporer {main}, sel, poivre et persil, façonner huit palets identiques puis les enrober légèrement de chapelure.', 'Dorer dans l’huile chaude sans surcharger la poêle, retourner une fois puis couvrir et terminer à feu doux jusqu’à cuisson complète.', 'Reposer cinq minutes sur une grille et servir chaud, sans empiler les kotlety afin de préserver leur croûte.'],
    mode: 'direct-hot', prepTime: 30, cookTime: 25, waitTime: 15, difficulty: 'Facile', budget: 'Petit', season: 'Toute l’année', baseCalories: 350, baseProtein: 13, familyScore: 4.7, batchable: true, leftoverFriendly: true,
    tip: 'Humidifier légèrement les mains permet de façonner sans compacter, condition essentielle à une texture moelleuse.', storage: 'Réfrigérer deux jours et réchauffer une seule fois au four ou à couvert jusqu’à cœur très chaud.', emoji: '🍽️', palette: ['#9C6337', '#D7A759'],
  },
]

const buildDinnerRecipe = (
  family: RussianDinnerFamily,
  selected: RussianDinnerVariant,
  familyIndex: number,
  variantIndex: number,
): RussianDinnerRecipe => {
  const recipeNumber = 401 + familyIndex * 10 + variantIndex
  const title = `${family.title} (dîner) — ${selected.label}`
  const finalIngredients = [...family.baseIngredients, selected.ingredient].map((value) => ({ ...value }))
  const diet = inferDiet(finalIngredients)
  const [variantCalories, variantProtein] = nutritionFor(selected.ingredient.item)
  const cookTime = selected.cookTime ?? family.cookTime
  const waitTime = (family.waitTime ?? 0) + (selected.waitTime ?? 0)

  return {
    id: `ru-${String(recipeNumber).padStart(3, '0')}-dinner-${family.key}-${selected.key}`,
    slug: `ru-${slugify(title)}`,
    country: 'RU',
    region: family.region,
    style: family.style,
    role: 'Repas complet',
    familyKey: `ru-dinner-${family.key}`,
    title,
    nativeTitle: `${family.nativeTitle} (ужин) · ${selected.nativeLabel}`,
    romanizedTitle: `${family.romanizedTitle} (uzhin) — ${selected.romanizedLabel}`,
    description: `${family.description} Cette variante emploie précisément « ${selected.ingredient.item} » pour quatre personnes.`,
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
    tags: unique(['Russie', 'dîner', 'cuisine régionale', family.region, family.category.toLowerCase()]),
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

export const russianDinnerRecipes: RussianDinnerRecipe[] = families.flatMap((family, familyIndex) =>
  family.variants.map((selected, variantIndex) => buildDinnerRecipe(family, selected, familyIndex, variantIndex)),
)

export const russianDinnerPhotoQueries: Record<string, readonly string[]> = {
  'ru-dinner-chtchi': ['Russian shchi cabbage soup Wikimedia Commons', 'Щи русская кухня Wikimedia Commons', 'Traditional shchi sauerkraut soup Russia Commons'],
  'ru-dinner-borchtch-russie': ['Borscht served in Russia Wikimedia Commons', 'Борщ со свеклой Wikimedia Commons', 'Russian style beetroot borscht bowl Commons'],
  'ru-dinner-rassolnik': ['Rassolnik soup pickles pearl barley Wikimedia Commons', 'Рассольник русская кухня Wikimedia Commons', 'Traditional Russian rassolnik soup Commons'],
  'ru-dinner-solianka': ['Solyanka Russian soup Wikimedia Commons', 'Солянка сборная Wikimedia Commons', 'Traditional soljanka olives lemon soup Commons'],
  'ru-dinner-oukha': ['Ukha Russian fish soup Wikimedia Commons', 'Уха рыбный суп Wikimedia Commons', 'Traditional Russian clear fish soup ukha Commons'],
  'ru-dinner-okrochka': ['Okroshka kvass Russian cold soup Wikimedia Commons', 'Окрошка на квасе Wikimedia Commons', 'Traditional Russian okroshka bowl Commons'],
  'ru-dinner-pelmeni-siberiens': ['Siberian pelmeni Russian dumplings Wikimedia Commons', 'Сибирские пельмени Wikimedia Commons', 'Traditional pelmeni plate Russia Commons'],
  'ru-dinner-manty-volga': ['Manty Tatarstan steamed dumplings Wikimedia Commons', 'Манты Поволжье Wikimedia Commons', 'Russian Tatar manty cuisine Commons'],
  'ru-dinner-goloubtsy': ['Golubtsy Russian stuffed cabbage Wikimedia Commons', 'Голубцы русская кухня Wikimedia Commons', 'Traditional cabbage rolls Russia golubtsy Commons'],
  'ru-dinner-boeuf-stroganov': ['Beef Stroganoff Russian dish Wikimedia Commons', 'Бефстроганов со сметаной Wikimedia Commons', 'Traditional Russian befstroganov Commons'],
  'ru-dinner-kotlety-pojarski': ['Pozharsky cutlet Torzhok Wikimedia Commons', 'Пожарские котлеты Wikimedia Commons', 'Traditional Russian Pozharsky cutlets Commons'],
  'ru-dinner-jarkoe-en-pot': ['Russian zharkoye clay pot stew Wikimedia Commons', 'Жаркое в горшочках Wikimedia Commons', 'Traditional Russian pot roast potatoes Commons'],
  'ru-dinner-chou-braise': ['Russian braised cabbage tushyonaya kapusta Wikimedia Commons', 'Тушёная капуста Wikimedia Commons', 'Traditional cabbage stew Russia Commons'],
  'ru-dinner-sarrasin-marchand': ['Grechka po kupecheski buckwheat Wikimedia Commons', 'Гречка по-купечески Wikimedia Commons', 'Russian buckwheat kasha meat Commons'],
  'ru-dinner-gratin-pommes-terre': ['Russian potato zapekanka Wikimedia Commons', 'Картофельная запеканка Wikimedia Commons', 'Potato meat casserole Russian cuisine Commons'],
  'ru-dinner-koulibiac': ['Russian kulebyaka pie Wikimedia Commons', 'Кулебяка русская Wikimedia Commons', 'Traditional salmon coulibiac sliced Commons'],
  'ru-dinner-rybnik-pomor': ['Pomor rybnik fish pie Wikimedia Commons', 'Поморский рыбник Wikimedia Commons', 'Russian North fish pie rybnik Commons'],
  'ru-dinner-kournik': ['Russian kurnik ceremonial pie Wikimedia Commons', 'Курник русский пирог Wikimedia Commons', 'Traditional layered chicken pie kurnik Commons'],
  'ru-dinner-macaronis-marine': ['Makarony po flotski Russian pasta Wikimedia Commons', 'Макароны по-флотски Wikimedia Commons', 'Russian navy style pasta minced meat Commons'],
  'ru-dinner-kotlety-maison': ['Russian kotlety meat patties Wikimedia Commons', 'Домашние котлеты Wikimedia Commons', 'Traditional Russian cutlets kotleti Commons'],
}

const ids = russianDinnerRecipes.map(({ id }) => id)
const slugs = russianDinnerRecipes.map(({ slug }) => slug)
const titles = russianDinnerRecipes.map(({ title }) => title)
const nativeTitles = russianDinnerRecipes.map(({ nativeTitle }) => nativeTitle)
const romanizedTitles = russianDinnerRecipes.map(({ romanizedTitle }) => romanizedTitle)
const familyKeys = new Set(russianDinnerRecipes.map(({ familyKey }) => familyKey))
const photoFamilyKeys = Object.keys(russianDinnerPhotoQueries)

if (families.length !== 20 || families.some(({ variants: familyVariants }) => familyVariants.length !== 10)) {
  throw new Error('Les dîners russes doivent contenir exactement 20 familles de 10 variantes.')
}

if (families.some(({ variants: familyVariants }) =>
  new Set(familyVariants.map(({ key }) => key)).size !== 10
  || new Set(familyVariants.map(({ label }) => label)).size !== 10
  || new Set(familyVariants.map(({ nativeLabel }) => nativeLabel)).size !== 10
  || new Set(familyVariants.map(({ ingredient: { item } }) => item)).size !== 10
)) {
  throw new Error('Chaque famille russe du soir doit proposer dix variantes culinaires réellement distinctes.')
}

if (russianDinnerRecipes.length !== 200
  || russianDinnerRecipes.some((recipe) => recipe.country !== 'RU' || recipe.mealTypes.join('|') !== 'dinner')) {
  throw new Error('Le catalogue russe du soir doit contenir exactement 200 dîners RU.')
}

if (!ids[0]?.startsWith('ru-401-') || !ids[199]?.startsWith('ru-600-')
  || ids.some((id, index) => Number(id.split('-')[1]) !== 401 + index)) {
  throw new Error('La plage stable des identifiants russes du soir doit aller sans rupture de ru-401 à ru-600.')
}

for (const values of [ids, slugs, titles, nativeTitles, romanizedTitles]) {
  if (new Set(values).size !== russianDinnerRecipes.length) {
    throw new Error('Les identifiants, slugs et titres des dîners russes doivent être uniques.')
  }
}

const editorialFailures = russianDinnerRecipes.filter((recipe) =>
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
  || !/[А-Яа-яЁё]/u.test(recipe.nativeTitle)
  || /[А-Яа-яЁё]/u.test(recipe.romanizedTitle)
)

if (editorialFailures.length > 0) {
  throw new Error(`Chaque dîner russe doit respecter les exigences éditoriales, quantitatives, nutritionnelles et culinaires complètes: ${editorialFailures.map(({ id }) => id).join(', ')}.`)
}

if (familyKeys.size !== 20
  || photoFamilyKeys.length !== 20
  || photoFamilyKeys.some((key) => !familyKeys.has(key))
  || [...familyKeys].some((key) => (russianDinnerPhotoQueries[key]?.length ?? 0) !== 3)) {
  throw new Error('Les 20 familles russes du soir doivent chacune avoir exactement trois requêtes photo Wikimedia explicites.')
}
