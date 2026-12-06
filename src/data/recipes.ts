import { completeAllergens } from '../lib/allergenRules'
import type {
  Budget,
  CountryCode,
  Difficulty,
  Ingredient,
  MealType,
  Recipe,
  Season,
} from '../types'
import { snackDessertPhotoQueries, snackDessertRecipes } from './snack-dessert-recipes'
import { thaiBreakfastLunchPhotoQueries, thaiBreakfastLunchRecipes } from './thai-recipes'
import { thaiDinnerPhotoQueries, thaiDinnerRecipes } from './thai-dinner-recipes'
import { thaiSnackPhotoQueries, thaiSnackRecipes } from './thai-snack-recipes'
import { thaiDessertPhotoQueries, thaiDessertRecipes } from './thai-dessert-recipes'
import { chineseBreakfastLunchPhotoQueries, chineseBreakfastLunchRecipes } from './chinese-recipes'
import { chineseDinnerPhotoQueries, chineseDinnerRecipes } from './chinese-dinner-recipes'
import { chineseSnackPhotoQueries, chineseSnackRecipes } from './chinese-snack-recipes'
import { chineseDessertPhotoQueries, chineseDessertRecipes } from './chinese-dessert-recipes'
import { koreanBreakfastLunchPhotoQueries, koreanBreakfastLunchRecipes } from './korean-recipes'
import { koreanDinnerPhotoQueries, koreanDinnerRecipes } from './korean-dinner-recipes'
import { koreanSnackPhotoQueries, koreanSnackRecipes } from './korean-snack-recipes'
import { koreanDessertPhotoQueries, koreanDessertRecipes } from './korean-dessert-recipes'
import { algerianBreakfastLunchPhotoQueries, algerianBreakfastLunchRecipes } from './algerian-recipes'
import { algerianDinnerPhotoQueries, algerianDinnerRecipes } from './algerian-dinner-recipes'
import { algerianSnackPhotoQueries, algerianSnackRecipes } from './algerian-snack-recipes'
import { algerianDessertPhotoQueries, algerianDessertRecipes } from './algerian-dessert-recipes'
import { italianBreakfastLunchPhotoQueries, italianBreakfastLunchRecipes } from './italian-recipes'
import { italianDinnerPhotoQueries, italianDinnerRecipes } from './italian-dinner-recipes'
import { italianSnackPhotoQueries, italianSnackRecipes } from './italian-snack-recipes'
import { italianDessertPhotoQueries, italianDessertRecipes } from './italian-dessert-recipes'
import { indianBreakfastLunchPhotoQueries, indianBreakfastLunchRecipes } from './indian-recipes'
import { indianDinnerPhotoQueries, indianDinnerRecipes } from './indian-dinner-recipes'
import { indianSnackPhotoQueries, indianSnackRecipes } from './indian-snack-recipes'
import { indianDessertPhotoQueries, indianDessertRecipes } from './indian-dessert-recipes'
import { brazilianBreakfastLunchPhotoQueries, brazilianBreakfastLunchRecipes } from './brazilian-recipes'
import { brazilianDinnerPhotoQueries, brazilianDinnerRecipes } from './brazilian-dinner-recipes'
import { brazilianSnackPhotoQueries, brazilianSnackRecipes } from './brazilian-snack-recipes'
import { brazilianDessertPhotoQueries, brazilianDessertRecipes } from './brazilian-dessert-recipes'
import { russianBreakfastLunchPhotoQueries, russianBreakfastLunchRecipes } from './russian-recipes'
import { russianDinnerPhotoQueries, russianDinnerRecipes } from './russian-dinner-recipes'
import { russianSnackPhotoQueries, russianSnackRecipes } from './russian-snack-recipes'
import { russianDessertPhotoQueries, russianDessertRecipes } from './russian-dessert-recipes'
import { israeliBreakfastLunchPhotoQueries, israeliBreakfastLunchRecipes } from './israeli-recipes'
import { israeliDinnerPhotoQueries, israeliDinnerRecipes } from './israeli-dinner-recipes'
import { israeliSnackPhotoQueries, israeliSnackRecipes } from './israeli-snack-recipes'
import { israeliDessertPhotoQueries, israeliDessertRecipes } from './israeli-dessert-recipes'
import { frenchBreakfastLunchRecipes } from './french-recipes'
import { frenchDinnerRecipes } from './french-dinner-recipes'
import { frenchSnackRecipes } from './french-snack-recipes'
import { frenchDessertRecipes } from './french-dessert-recipes'
import { swissBreakfastLunchRecipes } from './swiss-recipes'
import { swissDinnerRecipes } from './swiss-dinner-recipes'
import { swissSnackRecipes } from './swiss-snack-recipes'
import { swissDessertRecipes } from './swiss-dessert-recipes'
import { worldRecipesByCountry } from './world'

type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'

interface Variant {
  key: string
  fr: string
  ja: string
  romanizedTitle: string
  mainIngredient: string
  ingredients: Ingredient[]
  action: string
  diet: DietLevel
  allergens?: string[]
  tags?: string[]
  calories: number
  protein: number
}

interface FamilySpec {
  key: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  description: string
  culturalNote: string
  category: string
  mealType: MealType
  region: string
  style: Recipe['style']
  role: Recipe['role']
  batchable: boolean
  bentoSafe: boolean
  variants: readonly Variant[]
  baseIngredients: Ingredient[]
  steps: string[]
  prepTime: number
  cookTime: number
  baseCalories: number
  baseProtein: number
  diet: DietLevel
  allergens?: string[]
  difficulty: Difficulty
  budget: Budget
  season: Season
  tags: string[]
  familyScore: number
  leftoverFriendly: boolean
  tip: string
  storage: string
  emoji: string
  palette: [string, string]
}

type FamilyInput = Omit<
  FamilySpec,
  | 'region'
  | 'style'
  | 'role'
  | 'batchable'
  | 'bentoSafe'
  | 'difficulty'
  | 'budget'
  | 'season'
  | 'tags'
  | 'familyScore'
  | 'leftoverFriendly'
  | 'tip'
  | 'storage'
  | 'emoji'
  | 'palette'
> & Partial<
  Pick<
    FamilySpec,
    | 'region'
    | 'style'
    | 'role'
    | 'batchable'
    | 'bentoSafe'
    | 'difficulty'
    | 'budget'
    | 'season'
    | 'tags'
    | 'familyScore'
    | 'leftoverFriendly'
    | 'tip'
    | 'storage'
    | 'emoji'
    | 'palette'
  >
>

const ing = (item: string, quantity: number, unit?: string, note?: string): Ingredient => ({
  item,
  quantity,
  ...(unit ? { unit } : {}),
  ...(note ? { note } : {}),
})

const variant = (value: Variant): Variant => value

const family = (value: FamilyInput): FamilySpec => ({
  region: 'Tout le Japon',
  style: 'Washoku',
  role: 'Repas complet',
  batchable: true,
  bentoSafe: false,
  difficulty: 'Facile',
  budget: 'Petit',
  season: 'Toute l’année',
  tags: [],
  familyScore: 4.6,
  leftoverFriendly: true,
  tip: 'Préparez et pesez tous les ingrédients avant d’allumer le feu : la cuisson japonaise du quotidien est courte et précise.',
  storage: 'Conserver au réfrigérateur dans une boîte hermétique et consommer sous 2 jours; réchauffer jusqu’à cœur.',
  emoji: '🍚',
  palette: ['#E7B86A', '#355C4B'],
  ...value,
})

const gohanToppings = [
  variant({
    key: 'saumon-grille', fr: 'saumon grillé', ja: '焼き鮭', romanizedTitle: 'yaki-zake',
    mainIngredient: 'saumon', ingredients: [ing('filet de saumon', 240, 'g'), ing('sel', 2, 'g')],
    action: 'Saler légèrement le saumon, le griller 3 minutes par face puis l’effeuiller en retirant les arêtes.',
    diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 125, protein: 13,
  }),
  variant({
    key: 'ume-shiso', fr: 'umeboshi et shiso', ja: '梅しそ', romanizedTitle: 'ume shiso',
    mainIngredient: 'umeboshi', ingredients: [ing('umeboshi', 4, 'pièces'), ing('feuilles de shiso', 8, 'pièces')],
    action: 'Dénoyauter les umeboshi, hacher leur chair avec le shiso et réserver cette garniture acidulée.',
    diet: 'vegan', tags: ['tsukemono'], calories: 12, protein: 0,
  }),
  variant({
    key: 'shirasu-negi', fr: 'shirasu et cébette', ja: 'しらすねぎ', romanizedTitle: 'shirasu negi',
    mainIngredient: 'shirasu', ingredients: [ing('petites sardines shirasu cuites', 160, 'g'), ing('cébettes', 2, 'pièces')],
    action: 'Égoutter les shirasu et ciseler finement les cébettes avant de les mélanger.',
    diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 70, protein: 10,
  }),
  variant({
    key: 'kombu-tsukudani', fr: 'kombu mijoté', ja: '昆布佃煮', romanizedTitle: 'konbu tsukudani',
    mainIngredient: 'kombu', ingredients: [ing('kombu réhydraté', 100, 'g'), ing('sauce soja', 20, 'ml'), ing('sucre', 8, 'g')],
    action: 'Émincer le kombu et le mijoter 8 minutes avec la sauce soja, le sucre et 80 ml d’eau.',
    diet: 'vegan', allergens: ['Soja', 'Gluten'], tags: ['algues'], calories: 35, protein: 1,
  }),
  variant({
    key: 'thon-mayo', fr: 'thon et mayonnaise', ja: 'ツナマヨ', romanizedTitle: 'tsuna mayo',
    mainIngredient: 'thon', ingredients: [ing('thon au naturel égoutté', 240, 'g'), ing('mayonnaise japonaise', 50, 'g')],
    action: 'Émietter le thon puis le mélanger à la mayonnaise jusqu’à obtenir une farce homogène.',
    diet: 'pescetarian', allergens: ['Poisson', 'Œuf'], tags: ['poisson'], calories: 135, protein: 14,
  }),
  variant({
    key: 'okaka', fr: 'bonite okaka', ja: 'おかか', romanizedTitle: 'okaka',
    mainIngredient: 'bonite séchée', ingredients: [ing('katsuobushi', 16, 'g'), ing('sauce soja', 15, 'ml')],
    action: 'Humecter les copeaux de bonite avec la sauce soja et les laisser reposer 2 minutes.',
    diet: 'pescetarian', allergens: ['Poisson', 'Soja', 'Gluten'], tags: ['umami'], calories: 22, protein: 3,
  }),
  variant({
    key: 'takana', fr: 'feuilles de moutarde takana', ja: '高菜', romanizedTitle: 'takana',
    mainIngredient: 'takana', ingredients: [ing('takana marinée égouttée', 140, 'g'), ing('huile de sésame', 8, 'ml')],
    action: 'Hacher la takana, la presser puis la réchauffer 2 minutes dans l’huile de sésame.',
    diet: 'vegan', allergens: ['Sésame'], tags: ['légumes'], calories: 35, protein: 1,
  }),
  variant({
    key: 'hijiki-carotte', fr: 'hijiki et carotte', ja: 'ひじき人参', romanizedTitle: 'hijiki ninjin',
    mainIngredient: 'hijiki', ingredients: [ing('hijiki séché', 16, 'g'), ing('carotte', 120, 'g'), ing('sauce soja', 15, 'ml')],
    action: 'Réhydrater le hijiki, râper la carotte et faire mijoter les deux 7 minutes avec la sauce soja et 100 ml d’eau.',
    diet: 'vegan', allergens: ['Soja', 'Gluten'], tags: ['algues', 'légumes'], calories: 40, protein: 1,
  }),
  variant({
    key: 'mentaiko', fr: 'œufs de colin mentaiko', ja: '明太子', romanizedTitle: 'mentaiko',
    mainIngredient: 'mentaiko', ingredients: [ing('mentaiko', 160, 'g'), ing('cébette', 1, 'pièce')],
    action: 'Fendre les poches de mentaiko, prélever les œufs à la cuillère et les mêler à la cébette ciselée.',
    diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson', 'relevé'], calories: 65, protein: 8,
  }),
  variant({
    key: 'edamame-sesame', fr: 'edamame et sésame', ja: '枝豆ごま', romanizedTitle: 'edamame goma',
    mainIngredient: 'edamame', ingredients: [ing('edamame écossés', 200, 'g'), ing('graines de sésame', 16, 'g')],
    action: 'Blanchir les edamame 3 minutes, les égoutter puis les écraser grossièrement avec le sésame.',
    diet: 'vegan', allergens: ['Soja', 'Sésame'], tags: ['légumineuses'], calories: 105, protein: 7,
  }),
] as const

const vegetableMixes = [
  variant({
    key: 'kabocha-oignon', fr: 'courge kabocha et oignon', ja: 'かぼちゃ玉ねぎ', romanizedTitle: 'kabocha tamanegi',
    mainIngredient: 'courge kabocha', ingredients: [ing('courge kabocha', 360, 'g'), ing('oignon', 160, 'g')],
    action: 'Couper la kabocha en cubes de 2 cm et émincer l’oignon.', diet: 'vegan', tags: ['légumes'], calories: 80, protein: 2,
  }),
  variant({
    key: 'satsumaimo-sesame', fr: 'patate douce et sésame noir', ja: 'さつま芋黒ごま', romanizedTitle: 'satsumaimo kuro-goma',
    mainIngredient: 'patate douce japonaise', ingredients: [ing('patate douce japonaise', 400, 'g'), ing('sésame noir', 12, 'g')],
    action: 'Brosser la patate douce, la couper en dés de 2 cm et la rincer pour retirer l’excès d’amidon.', diet: 'vegan', allergens: ['Sésame'], tags: ['légumes'], calories: 125, protein: 2,
  }),
  variant({
    key: 'epinards-sesame', fr: 'épinards au sésame', ja: 'ほうれん草ごま', romanizedTitle: 'horenso goma',
    mainIngredient: 'épinards', ingredients: [ing('épinards', 360, 'g'), ing('sésame blond moulu', 24, 'g')],
    action: 'Laver les épinards, couper les tiges en tronçons et garder les feuilles entières.', diet: 'vegan', allergens: ['Sésame'], tags: ['légumes'], calories: 55, protein: 3,
  }),
  variant({
    key: 'kinoko', fr: 'trois champignons', ja: 'きのこ三種', romanizedTitle: 'kinoko sanshu',
    mainIngredient: 'champignons', ingredients: [ing('shiitake frais', 120, 'g'), ing('shimeji', 120, 'g'), ing('maitake', 120, 'g')],
    action: 'Ôter les pieds durs, séparer les bouquets et émincer les plus gros champignons.', diet: 'vegan', tags: ['champignons'], calories: 35, protein: 3,
  }),
  variant({
    key: 'daikon-aburaage', fr: 'daikon et tofu frit', ja: '大根油揚げ', romanizedTitle: 'daikon aburaage',
    mainIngredient: 'daikon', ingredients: [ing('radis daikon', 400, 'g'), ing('aburaage', 120, 'g')],
    action: 'Peler et couper le daikon en demi-lunes fines; ébouillanter puis émincer l’aburaage.', diet: 'vegan', allergens: ['Soja'], tags: ['légumes', 'tofu'], calories: 95, protein: 5,
  }),
  variant({
    key: 'chou-mais', fr: 'chou et maïs', ja: 'キャベツコーン', romanizedTitle: 'kyabetsu kon',
    mainIngredient: 'chou', ingredients: [ing('chou blanc', 320, 'g'), ing('maïs égoutté', 180, 'g')],
    action: 'Émincer le chou en rubans de 1 cm et égoutter soigneusement le maïs.', diet: 'vegan', tags: ['légumes'], calories: 70, protein: 3,
  }),
  variant({
    key: 'aubergine-poivron', fr: 'aubergine et poivron', ja: 'なすピーマン', romanizedTitle: 'nasu piman',
    mainIngredient: 'aubergine japonaise', ingredients: [ing('aubergines japonaises', 400, 'g'), ing('poivrons verts', 160, 'g')],
    action: 'Couper les aubergines en biseaux et les poivrons en lanières, puis les éponger.', diet: 'vegan', tags: ['légumes'], calories: 45, protein: 2,
  }),
  variant({
    key: 'komatsuna-aburaage', fr: 'komatsuna et aburaage', ja: '小松菜油揚げ', romanizedTitle: 'komatsuna aburaage',
    mainIngredient: 'komatsuna', ingredients: [ing('komatsuna', 360, 'g'), ing('aburaage', 100, 'g')],
    action: 'Couper le komatsuna en tronçons de 4 cm; ébouillanter, presser puis tailler l’aburaage.', diet: 'vegan', allergens: ['Soja'], tags: ['légumes', 'tofu'], calories: 85, protein: 5,
  }),
  variant({
    key: 'renkon-carotte', fr: 'racine de lotus et carotte', ja: 'れんこん人参', romanizedTitle: 'renkon ninjin',
    mainIngredient: 'racine de lotus', ingredients: [ing('racine de lotus', 300, 'g'), ing('carotte', 160, 'g')],
    action: 'Peler et trancher finement le lotus, le tremper dans l’eau vinaigrée puis couper la carotte en demi-lunes.', diet: 'vegan', tags: ['légumes'], calories: 85, protein: 2,
  }),
  variant({
    key: 'tomate-okra', fr: 'tomate et okra', ja: 'トマトオクラ', romanizedTitle: 'tomato okura',
    mainIngredient: 'okra', ingredients: [ing('tomates', 320, 'g'), ing('okra', 240, 'g')],
    action: 'Couper les tomates en quartiers; frotter les okra au sel, les rincer et les trancher.', diet: 'vegan', tags: ['légumes', 'été'], calories: 45, protein: 2,
  }),
] as const

const eggAdditions = [
  variant({ key: 'dashi-negi', fr: 'dashi et cébette', ja: 'だしねぎ', romanizedTitle: 'dashi negi', mainIngredient: 'cébette', ingredients: [ing('cébettes', 3, 'pièces'), ing('dashi de kombu', 60, 'ml')], action: 'Ciseler les cébettes et les mélanger au dashi froid.', diet: 'vegan', tags: ['classique'], calories: 8, protein: 0 }),
  variant({ key: 'nori', fr: 'nori', ja: '海苔', romanizedTitle: 'nori', mainIngredient: 'nori', ingredients: [ing('feuilles de nori', 3, 'pièces')], action: 'Découper le nori en fines lanières avec des ciseaux propres.', diet: 'vegan', tags: ['algues'], calories: 5, protein: 1 }),
  variant({ key: 'shirasu', fr: 'shirasu', ja: 'しらす', romanizedTitle: 'shirasu', mainIngredient: 'shirasu', ingredients: [ing('petites sardines shirasu cuites', 140, 'g')], action: 'Égoutter les shirasu et vérifier qu’ils ne contiennent pas de coquillage.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 55, protein: 9 }),
  variant({ key: 'epinards', fr: 'épinards', ja: 'ほうれん草', romanizedTitle: 'horenso', mainIngredient: 'épinards', ingredients: [ing('épinards', 180, 'g')], action: 'Blanchir les épinards 40 secondes, les rafraîchir, les presser et les hacher.', diet: 'vegan', tags: ['légumes'], calories: 12, protein: 1 }),
  variant({ key: 'fromage', fr: 'fromage fondant', ja: 'チーズ', romanizedTitle: 'chizu', mainIngredient: 'fromage', ingredients: [ing('fromage doux râpé', 100, 'g')], action: 'Râper le fromage et le garder froid jusqu’au moment de l’incorporer.', diet: 'vegetarian', allergens: ['Lait'], tags: ['yoshoku'], calories: 95, protein: 6 }),
  variant({ key: 'mentaiko', fr: 'mentaiko', ja: '明太子', romanizedTitle: 'mentaiko', mainIngredient: 'mentaiko', ingredients: [ing('mentaiko', 120, 'g')], action: 'Ouvrir les poches de mentaiko et racler délicatement les œufs.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['relevé'], calories: 48, protein: 6 }),
  variant({ key: 'edamame', fr: 'edamame', ja: '枝豆', romanizedTitle: 'edamame', mainIngredient: 'edamame', ingredients: [ing('edamame écossés', 180, 'g')], action: 'Blanchir les edamame 3 minutes, égoutter et écraser légèrement la moitié.', diet: 'vegan', allergens: ['Soja'], tags: ['légumineuses'], calories: 90, protein: 7 }),
  variant({ key: 'hijiki-carotte', fr: 'hijiki et carotte', ja: 'ひじき人参', romanizedTitle: 'hijiki ninjin', mainIngredient: 'hijiki', ingredients: [ing('hijiki séché', 10, 'g'), ing('carotte', 80, 'g')], action: 'Réhydrater puis égoutter le hijiki et râper finement la carotte.', diet: 'vegan', tags: ['algues', 'légumes'], calories: 22, protein: 1 }),
  variant({ key: 'shiitake', fr: 'shiitake', ja: 'しいたけ', romanizedTitle: 'shiitake', mainIngredient: 'shiitake', ingredients: [ing('shiitake frais', 180, 'g')], action: 'Retirer les pieds durs et tailler les chapeaux de shiitake en lamelles fines.', diet: 'vegan', tags: ['champignons'], calories: 16, protein: 1 }),
  variant({ key: 'kani-kama', fr: 'surimi et ciboulette', ja: 'かにかま小ねぎ', romanizedTitle: 'kani-kama konegi', mainIngredient: 'surimi', ingredients: [ing('bâtonnets de surimi', 160, 'g'), ing('ciboulette japonaise', 20, 'g')], action: 'Effilocher le surimi et ciseler la ciboulette.', diet: 'pescetarian', allergens: ['Poisson', 'Crustacés', 'Œuf', 'Gluten'], tags: ['poisson'], calories: 55, protein: 5 }),
] as const

const breadFillings = [
  variant({ key: 'tamago', fr: 'œuf crémeux', ja: 'たまご', romanizedTitle: 'tamago', mainIngredient: 'œuf', ingredients: [ing('œufs', 6, 'pièces'), ing('mayonnaise japonaise', 50, 'g')], action: 'Cuire les œufs 9 minutes, les refroidir, les hacher puis les lier avec la mayonnaise.', diet: 'vegetarian', allergens: ['Œuf'], tags: ['sandwich'], calories: 155, protein: 10 }),
  variant({ key: 'thon-concombre', fr: 'thon et concombre', ja: 'ツナきゅうり', romanizedTitle: 'tsuna kyuri', mainIngredient: 'thon', ingredients: [ing('thon au naturel égoutté', 220, 'g'), ing('concombre japonais', 160, 'g'), ing('mayonnaise japonaise', 35, 'g')], action: 'Saler le concombre émincé 5 minutes, le presser puis le mélanger au thon et à la mayonnaise.', diet: 'pescetarian', allergens: ['Poisson', 'Œuf'], tags: ['sandwich'], calories: 130, protein: 13 }),
  variant({ key: 'jambon-chou', fr: 'jambon et chou', ja: 'ハムキャベツ', romanizedTitle: 'hamu kyabetsu', mainIngredient: 'jambon', ingredients: [ing('jambon blanc', 180, 'g'), ing('chou blanc', 180, 'g'), ing('moutarde douce', 20, 'g')], action: 'Émincer finement le chou, le masser avec une pincée de sel puis le presser et ajouter le jambon.', diet: 'omnivore', tags: ['sandwich'], calories: 95, protein: 10 }),
  variant({ key: 'shirasu-fromage', fr: 'shirasu et fromage', ja: 'しらすチーズ', romanizedTitle: 'shirasu chizu', mainIngredient: 'shirasu', ingredients: [ing('shirasu cuits', 140, 'g'), ing('fromage râpé', 120, 'g')], action: 'Égoutter les shirasu et les mélanger au fromage râpé.', diet: 'pescetarian', allergens: ['Poisson', 'Lait'], tags: ['sandwich'], calories: 145, protein: 12 }),
  variant({ key: 'ogura', fr: 'haricots azuki ogura', ja: '小倉あん', romanizedTitle: 'ogura-an', mainIngredient: 'pâte d’azuki', ingredients: [ing('pâte d’azuki sucrée', 240, 'g')], action: 'Détendre la pâte d’azuki avec une cuillère d’eau chaude pour pouvoir l’étaler finement.', diet: 'vegan', tags: ['sucré-salé', 'nagoya'], calories: 145, protein: 3 }),
  variant({ key: 'kinako-banane', fr: 'banane et kinako', ja: 'バナナきなこ', romanizedTitle: 'banana kinako', mainIngredient: 'banane', ingredients: [ing('bananes', 3, 'pièces'), ing('kinako', 32, 'g'), ing('miel', 24, 'g')], action: 'Écraser les bananes à la fourchette avec le kinako et le miel.', diet: 'vegetarian', allergens: ['Soja'], tags: ['sucré'], calories: 125, protein: 3 }),
  variant({ key: 'miso-mais-fromage', fr: 'miso, maïs et fromage', ja: '味噌コーンチーズ', romanizedTitle: 'miso kon chizu', mainIngredient: 'maïs', ingredients: [ing('maïs égoutté', 200, 'g'), ing('miso blond', 35, 'g'), ing('fromage râpé', 100, 'g')], action: 'Mélanger le maïs au miso puis incorporer le fromage.', diet: 'vegetarian', allergens: ['Soja', 'Lait'], tags: ['yoshoku'], calories: 140, protein: 7 }),
  variant({ key: 'poulet-teriyaki', fr: 'poulet teriyaki', ja: '照り焼きチキン', romanizedTitle: 'teriyaki chikin', mainIngredient: 'poulet', ingredients: [ing('haut de cuisse de poulet désossé', 280, 'g'), ing('sauce soja', 25, 'ml'), ing('mirin', 25, 'ml')], action: 'Poêler le poulet émincé 6 minutes, ajouter soja et mirin puis réduire jusqu’à ce qu’il soit laqué.', diet: 'omnivore', allergens: ['Soja', 'Gluten'], tags: ['volaille'], calories: 165, protein: 15 }),
  variant({ key: 'pomme-terre-concombre', fr: 'salade de pomme de terre', ja: 'ポテトサラダ', romanizedTitle: 'poteto sarada', mainIngredient: 'pomme de terre', ingredients: [ing('pommes de terre', 320, 'g'), ing('concombre', 120, 'g'), ing('mayonnaise japonaise', 50, 'g')], action: 'Cuire les pommes de terre 15 minutes, les écraser puis incorporer le concombre salé, pressé, et la mayonnaise.', diet: 'vegetarian', allergens: ['Œuf'], tags: ['yoshoku'], calories: 135, protein: 2 }),
  variant({ key: 'matcha-azuki', fr: 'matcha et azuki', ja: '抹茶あずき', romanizedTitle: 'matcha azuki', mainIngredient: 'pâte d’azuki', ingredients: [ing('pâte d’azuki sucrée', 220, 'g'), ing('matcha culinaire', 8, 'g'), ing('fromage frais', 100, 'g')], action: 'Mélanger le fromage frais au matcha jusqu’à disparition des grumeaux et garder l’azuki séparé.', diet: 'vegetarian', allergens: ['Lait'], tags: ['sucré'], calories: 165, protein: 4 }),
] as const

const everydayProteins = [
  variant({ key: 'poulet', fr: 'poulet et cébette', ja: '鶏ねぎ', romanizedTitle: 'tori negi', mainIngredient: 'poulet', ingredients: [ing('haut de cuisse de poulet désossé', 440, 'g'), ing('cébettes', 3, 'pièces')], action: 'Couper le poulet en bouchées de 3 cm et les cébettes en tronçons.', diet: 'omnivore', tags: ['volaille'], calories: 205, protein: 22 }),
  variant({ key: 'porc', fr: 'porc et chou', ja: '豚キャベツ', romanizedTitle: 'buta kyabetsu', mainIngredient: 'porc', ingredients: [ing('fines tranches de porc', 400, 'g'), ing('chou blanc', 260, 'g')], action: 'Couper le porc en bandes et le chou en carrés de 3 cm.', diet: 'omnivore', tags: ['porc'], calories: 225, protein: 21 }),
  variant({ key: 'boeuf', fr: 'bœuf et oignon', ja: '牛玉ねぎ', romanizedTitle: 'gyu tamanegi', mainIngredient: 'bœuf', ingredients: [ing('bœuf émincé', 400, 'g'), ing('oignon', 220, 'g')], action: 'Séparer les tranches de bœuf et émincer l’oignon dans le sens de la fibre.', diet: 'omnivore', tags: ['bœuf'], calories: 240, protein: 22 }),
  variant({ key: 'tofu', fr: 'tofu et shiitake', ja: '豆腐しいたけ', romanizedTitle: 'tofu shiitake', mainIngredient: 'tofu', ingredients: [ing('tofu ferme', 500, 'g'), ing('shiitake frais', 180, 'g')], action: 'Presser le tofu 10 minutes, le couper en cubes et émincer les shiitake.', diet: 'vegan', allergens: ['Soja'], tags: ['tofu'], calories: 125, protein: 10 }),
  variant({ key: 'saumon', fr: 'saumon et épinards', ja: '鮭ほうれん草', romanizedTitle: 'sake horenso', mainIngredient: 'saumon', ingredients: [ing('filet de saumon sans arêtes', 440, 'g'), ing('épinards', 220, 'g')], action: 'Couper le saumon en gros cubes et les épinards lavés en tronçons.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 235, protein: 24 }),
  variant({ key: 'maquereau', fr: 'maquereau et daikon', ja: 'さば大根', romanizedTitle: 'saba daikon', mainIngredient: 'maquereau', ingredients: [ing('filets de maquereau', 440, 'g'), ing('radis daikon', 280, 'g')], action: 'Désarêter le maquereau, le couper en morceaux et râper grossièrement le daikon.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 255, protein: 23 }),
  variant({ key: 'crevettes', fr: 'crevettes et pois gourmands', ja: 'えび絹さや', romanizedTitle: 'ebi kinusaya', mainIngredient: 'crevettes', ingredients: [ing('crevettes crues décortiquées', 400, 'g'), ing('pois gourmands', 180, 'g')], action: 'Retirer le boyau des crevettes et effiler les pois gourmands.', diet: 'pescetarian', allergens: ['Crustacés'], tags: ['fruits de mer'], calories: 115, protein: 22 }),
  variant({ key: 'cabillaud', fr: 'cabillaud et poireau', ja: 'たら長ねぎ', romanizedTitle: 'tara naganegi', mainIngredient: 'cabillaud', ingredients: [ing('filet de cabillaud', 480, 'g'), ing('poireau japonais', 220, 'g')], action: 'Éponger et couper le cabillaud en portions; tailler le poireau en biseaux.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 110, protein: 24 }),
  variant({ key: 'oeuf', fr: 'œuf et wakame', ja: '卵わかめ', romanizedTitle: 'tamago wakame', mainIngredient: 'œuf', ingredients: [ing('œufs', 8, 'pièces'), ing('wakame séché', 12, 'g')], action: 'Battre les œufs sans les faire mousser et réhydrater puis égoutter le wakame.', diet: 'vegetarian', allergens: ['Œuf'], tags: ['œuf', 'algues'], calories: 145, protein: 13 }),
  variant({ key: 'aburaage-kinoko', fr: 'aburaage et champignons', ja: '油揚げきのこ', romanizedTitle: 'aburaage kinoko', mainIngredient: 'aburaage', ingredients: [ing('aburaage', 240, 'g'), ing('mélange de champignons', 260, 'g')], action: 'Ébouillanter et émincer l’aburaage; séparer les champignons en petites bouchées.', diet: 'vegan', allergens: ['Soja'], tags: ['tofu', 'champignons'], calories: 165, protein: 9 }),
] as const

const seafoodCuts = [
  variant({ key: 'saumon', fr: 'saumon', ja: '鮭', romanizedTitle: 'sake', mainIngredient: 'saumon', ingredients: [ing('pavés de saumon', 520, 'g')], action: 'Retirer les arêtes à la pince, sécher les pavés et inciser légèrement la peau.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 270, protein: 27 }),
  variant({ key: 'saba', fr: 'maquereau saba', ja: 'さば', romanizedTitle: 'saba', mainIngredient: 'maquereau', ingredients: [ing('filets de maquereau', 520, 'g')], action: 'Retirer les arêtes, essuyer les filets et pratiquer deux entailles côté peau.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 300, protein: 25 }),
  variant({ key: 'buri', fr: 'sériole buri', ja: 'ぶり', romanizedTitle: 'buri', mainIngredient: 'sériole', ingredients: [ing('pavés de sériole', 520, 'g')], action: 'Éponger les pavés de sériole et saler leur surface 10 minutes avant de les essuyer.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 275, protein: 26 }),
  variant({ key: 'tara', fr: 'cabillaud tara', ja: 'たら', romanizedTitle: 'tara', mainIngredient: 'cabillaud', ingredients: [ing('pavés de cabillaud', 560, 'g')], action: 'Vérifier les arêtes, éponger le cabillaud et le saler très légèrement.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 125, protein: 28 }),
  variant({ key: 'aji', fr: 'chinchard aji', ja: 'あじ', romanizedTitle: 'aji', mainIngredient: 'chinchard', ingredients: [ing('filets de chinchard', 520, 'g')], action: 'Retirer les petites arêtes centrales et éponger les filets de chinchard.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 205, protein: 27 }),
  variant({ key: 'iwashi', fr: 'sardines iwashi', ja: 'いわし', romanizedTitle: 'iwashi', mainIngredient: 'sardine', ingredients: [ing('sardines vidées', 560, 'g')], action: 'Rincer rapidement les sardines, les sécher et retirer les arêtes visibles.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 245, protein: 25 }),
  variant({ key: 'tai', fr: 'dorade tai', ja: '鯛', romanizedTitle: 'tai', mainIngredient: 'dorade', ingredients: [ing('pavés de dorade', 520, 'g')], action: 'Écailler si nécessaire, retirer les arêtes et bien sécher la dorade.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 175, protein: 27 }),
  variant({ key: 'kajiki', fr: 'espadon kajiki', ja: 'かじき', romanizedTitle: 'kajiki', mainIngredient: 'espadon', ingredients: [ing('tranches d’espadon', 520, 'g')], action: 'Éponger l’espadon et couper les tranches en portions régulières.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 190, protein: 27 }),
  variant({ key: 'sanma', fr: 'balaou sanma', ja: 'さんま', romanizedTitle: 'sanma', mainIngredient: 'balaou', ingredients: [ing('balaous entiers vidés', 600, 'g')], action: 'Rincer la cavité des balaous, les sécher et pratiquer deux incisions sur chaque face.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson', 'automne'], calories: 310, protein: 24 }),
  variant({ key: 'hokke', fr: 'atka mackerel hokke', ja: 'ほっけ', romanizedTitle: 'hokke', mainIngredient: 'hokke', ingredients: [ing('filets de hokke', 560, 'g')], action: 'Éponger les filets de hokke et les aplatir pour une cuisson régulière.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson', 'hokkaido'], calories: 235, protein: 26 }),
] as const

const noodleCombinations = [
  variant({ key: 'poulet-negi', fr: 'poulet et negi', ja: '鶏ねぎ', romanizedTitle: 'tori negi', mainIngredient: 'poulet', ingredients: [ing('haut de cuisse de poulet', 360, 'g'), ing('poireau japonais', 220, 'g')], action: 'Couper le poulet en fines bouchées et le poireau en longs biseaux.', diet: 'omnivore', tags: ['volaille'], calories: 175, protein: 19 }),
  variant({ key: 'porc-chou', fr: 'porc et chou', ja: '豚キャベツ', romanizedTitle: 'buta kyabetsu', mainIngredient: 'porc', ingredients: [ing('porc émincé', 340, 'g'), ing('chou', 280, 'g')], action: 'Séparer les tranches de porc et couper le chou en carrés.', diet: 'omnivore', tags: ['porc'], calories: 195, protein: 18 }),
  variant({ key: 'boeuf-oignon', fr: 'bœuf et oignon', ja: '牛玉ねぎ', romanizedTitle: 'gyu tamanegi', mainIngredient: 'bœuf', ingredients: [ing('bœuf émincé', 360, 'g'), ing('oignon', 220, 'g')], action: 'Émincer l’oignon et dérouler les tranches de bœuf pour éviter qu’elles ne s’agglutinent.', diet: 'omnivore', tags: ['bœuf'], calories: 220, protein: 20 }),
  variant({ key: 'tofu-kinoko', fr: 'tofu et champignons', ja: '豆腐きのこ', romanizedTitle: 'tofu kinoko', mainIngredient: 'tofu', ingredients: [ing('tofu ferme', 440, 'g'), ing('shimeji', 220, 'g')], action: 'Presser puis couper le tofu en cubes; détacher les shimeji en bouquets.', diet: 'vegan', allergens: ['Soja'], tags: ['tofu'], calories: 105, protein: 9 }),
  variant({ key: 'saumon-epinards', fr: 'saumon et épinards', ja: '鮭ほうれん草', romanizedTitle: 'sake horenso', mainIngredient: 'saumon', ingredients: [ing('saumon sans peau', 360, 'g'), ing('épinards', 260, 'g')], action: 'Couper le saumon en cubes et les épinards en tronçons de 4 cm.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 195, protein: 20 }),
  variant({ key: 'crevettes-pois', fr: 'crevettes et pois gourmands', ja: 'えび絹さや', romanizedTitle: 'ebi kinusaya', mainIngredient: 'crevettes', ingredients: [ing('crevettes crues décortiquées', 360, 'g'), ing('pois gourmands', 180, 'g')], action: 'Déveiner les crevettes et couper les pois gourmands en deux en biais.', diet: 'pescetarian', allergens: ['Crustacés'], tags: ['fruits de mer'], calories: 105, protein: 20 }),
  variant({ key: 'calamar-chou', fr: 'calamar et chou', ja: 'いかキャベツ', romanizedTitle: 'ika kyabetsu', mainIngredient: 'calamar', ingredients: [ing('calamar nettoyé', 400, 'g'), ing('chou', 260, 'g')], action: 'Quadriller légèrement le calamar puis le couper en bandes; tailler le chou en carrés.', diet: 'pescetarian', allergens: ['Mollusques'], tags: ['fruits de mer'], calories: 100, protein: 18 }),
  variant({ key: 'oeuf-wakame', fr: 'œuf et wakame', ja: '卵わかめ', romanizedTitle: 'tamago wakame', mainIngredient: 'œuf', ingredients: [ing('œufs', 6, 'pièces'), ing('wakame séché', 12, 'g')], action: 'Battre grossièrement les œufs et réhydrater le wakame 5 minutes avant de l’égoutter.', diet: 'vegetarian', allergens: ['Œuf'], tags: ['œuf'], calories: 110, protein: 10 }),
  variant({ key: 'aburaage-komatsuna', fr: 'aburaage et komatsuna', ja: '油揚げ小松菜', romanizedTitle: 'aburaage komatsuna', mainIngredient: 'aburaage', ingredients: [ing('aburaage', 200, 'g'), ing('komatsuna', 300, 'g')], action: 'Ébouillanter et émincer l’aburaage; couper le komatsuna en tronçons.', diet: 'vegan', allergens: ['Soja'], tags: ['tofu', 'légumes'], calories: 135, protein: 7 }),
  variant({ key: 'yasai', fr: 'légumes croquants', ja: '彩り野菜', romanizedTitle: 'irodori yasai', mainIngredient: 'légumes', ingredients: [ing('carotte', 120, 'g'), ing('chou', 180, 'g'), ing('pousses de soja', 220, 'g'), ing('poivron', 120, 'g')], action: 'Tailler tous les légumes en bâtonnets fins de taille régulière.', diet: 'vegan', allergens: ['Soja'], tags: ['légumes'], calories: 55, protein: 3 }),
] as const

const sauceFlavours = [
  variant({ key: 'shoyu-gingembre', fr: 'soja et gingembre', ja: '生姜醤油', romanizedTitle: 'shoga shoyu', mainIngredient: 'gingembre', ingredients: [ing('sauce soja', 35, 'ml'), ing('gingembre frais', 24, 'g')], action: 'Râper le gingembre et le mélanger à la sauce soja.', diet: 'vegan', allergens: ['Soja', 'Gluten'], tags: ['shoyu'], calories: 12, protein: 1 }),
  variant({ key: 'miso', fr: 'miso doux', ja: '甘味噌', romanizedTitle: 'ama miso', mainIngredient: 'miso', ingredients: [ing('miso blond', 55, 'g'), ing('mirin', 25, 'ml')], action: 'Délayer le miso dans le mirin jusqu’à obtenir une pâte lisse.', diet: 'vegan', allergens: ['Soja'], tags: ['miso'], calories: 38, protein: 2 }),
  variant({ key: 'ponzu', fr: 'ponzu et daikon', ja: 'ポン酢おろし', romanizedTitle: 'ponzu oroshi', mainIngredient: 'daikon', ingredients: [ing('ponzu', 55, 'ml'), ing('radis daikon', 180, 'g')], action: 'Râper le daikon, le presser légèrement et le mélanger au ponzu.', diet: 'vegan', allergens: ['Soja', 'Gluten'], tags: ['agrumes'], calories: 18, protein: 1 }),
  variant({ key: 'goma', fr: 'sésame goma', ja: 'ごまだれ', romanizedTitle: 'goma dare', mainIngredient: 'sésame', ingredients: [ing('sésame blond moulu', 35, 'g'), ing('sauce soja', 25, 'ml'), ing('vinaigre de riz', 20, 'ml')], action: 'Mélanger le sésame moulu, la sauce soja et le vinaigre en sauce épaisse.', diet: 'vegan', allergens: ['Sésame', 'Soja', 'Gluten'], tags: ['sésame'], calories: 65, protein: 2 }),
  variant({ key: 'curry', fr: 'curry japonais', ja: 'カレー', romanizedTitle: 'kare', mainIngredient: 'curry japonais', ingredients: [ing('poudre de curry japonaise', 18, 'g'), ing('farine', 18, 'g'), ing('huile neutre', 15, 'ml')], action: 'Mélanger la poudre de curry, la farine et l’huile en pâte parfumée.', diet: 'vegan', allergens: ['Gluten'], tags: ['curry'], calories: 52, protein: 1 }),
  variant({ key: 'yuzu-kosho', fr: 'yuzu kosho', ja: '柚子胡椒', romanizedTitle: 'yuzu kosho', mainIngredient: 'yuzu kosho', ingredients: [ing('yuzu kosho', 24, 'g'), ing('jus de yuzu ou citron', 25, 'ml')], action: 'Délayer le yuzu kosho dans le jus d’agrume.', diet: 'vegan', tags: ['relevé', 'agrumes'], calories: 5, protein: 0 }),
  variant({ key: 'shio-koji', fr: 'shio-koji', ja: '塩麹', romanizedTitle: 'shio-koji', mainIngredient: 'shio-koji', ingredients: [ing('shio-koji', 60, 'g')], action: 'Remuer le shio-koji et le répartir en couche fine.', diet: 'vegan', tags: ['fermenté'], calories: 25, protein: 1 }),
  variant({ key: 'teriyaki', fr: 'laque teriyaki', ja: '照り焼き', romanizedTitle: 'teriyaki', mainIngredient: 'sauce teriyaki', ingredients: [ing('sauce soja', 35, 'ml'), ing('mirin', 35, 'ml'), ing('sucre', 14, 'g')], action: 'Mélanger sauce soja, mirin et sucre jusqu’à dissolution.', diet: 'vegan', allergens: ['Soja', 'Gluten'], tags: ['teriyaki'], calories: 38, protein: 1 }),
  variant({ key: 'nanban', fr: 'vinaigre nanban', ja: '南蛮酢', romanizedTitle: 'nanban-zu', mainIngredient: 'vinaigre de riz', ingredients: [ing('vinaigre de riz', 45, 'ml'), ing('sauce soja', 25, 'ml'), ing('sucre', 18, 'g'), ing('piment ichimi', 1, 'g')], action: 'Mélanger le vinaigre, la sauce soja, le sucre et l’ichimi jusqu’à dissolution.', diet: 'vegan', allergens: ['Soja', 'Gluten'], tags: ['aigre-doux'], calories: 30, protein: 1 }),
  variant({ key: 'ankake', fr: 'sauce ankake', ja: 'あんかけ', romanizedTitle: 'ankake', mainIngredient: 'dashi', ingredients: [ing('dashi de kombu', 240, 'ml'), ing('sauce soja', 25, 'ml'), ing('fécule de pomme de terre', 18, 'g')], action: 'Délayer la fécule dans le dashi froid puis ajouter la sauce soja.', diet: 'vegan', allergens: ['Soja', 'Gluten'], tags: ['sauce'], calories: 28, protein: 1 }),
] as const

const gyozaFillings = [
  variant({ key: 'porc-chou', fr: 'porc et chou', ja: '豚キャベツ', romanizedTitle: 'buta kyabetsu', mainIngredient: 'porc', ingredients: [ing('porc haché', 360, 'g'), ing('chou', 260, 'g')], action: 'Hacher finement le chou, le saler 5 minutes, le presser puis le mélanger au porc.', diet: 'omnivore', tags: ['porc'], calories: 205, protein: 19 }),
  variant({ key: 'poulet-shiso', fr: 'poulet et shiso', ja: '鶏しそ', romanizedTitle: 'tori shiso', mainIngredient: 'poulet', ingredients: [ing('poulet haché', 380, 'g'), ing('feuilles de shiso', 16, 'pièces')], action: 'Ciseler le shiso et le pétrir brièvement avec le poulet haché.', diet: 'omnivore', tags: ['volaille'], calories: 165, protein: 21 }),
  variant({ key: 'crevette-nira', fr: 'crevette et ciboule nira', ja: 'えびにら', romanizedTitle: 'ebi nira', mainIngredient: 'crevettes', ingredients: [ing('crevettes crues', 380, 'g'), ing('ciboule nira', 120, 'g')], action: 'Hacher les crevettes au couteau et ciseler finement la nira.', diet: 'pescetarian', allergens: ['Crustacés'], tags: ['fruits de mer'], calories: 105, protein: 20 }),
  variant({ key: 'tofu-shiitake', fr: 'tofu et shiitake', ja: '豆腐しいたけ', romanizedTitle: 'tofu shiitake', mainIngredient: 'tofu', ingredients: [ing('tofu ferme', 420, 'g'), ing('shiitake', 200, 'g')], action: 'Presser puis émietter le tofu; hacher les shiitake et les poêler à sec 3 minutes.', diet: 'vegan', allergens: ['Soja'], tags: ['tofu'], calories: 105, protein: 9 }),
  variant({ key: 'boeuf-negi', fr: 'bœuf et negi', ja: '牛ねぎ', romanizedTitle: 'gyu negi', mainIngredient: 'bœuf', ingredients: [ing('bœuf haché', 380, 'g'), ing('poireau japonais', 160, 'g')], action: 'Hacher le poireau et le mélanger au bœuf sans trop travailler la farce.', diet: 'omnivore', tags: ['bœuf'], calories: 235, protein: 21 }),
  variant({ key: 'thon-chou', fr: 'thon et chou', ja: 'ツナキャベツ', romanizedTitle: 'tsuna kyabetsu', mainIngredient: 'thon', ingredients: [ing('thon au naturel égoutté', 360, 'g'), ing('chou', 240, 'g')], action: 'Émietter le thon; hacher, saler puis presser le chou avant de les mélanger.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 115, protein: 20 }),
  variant({ key: 'saumon-mais', fr: 'saumon et maïs', ja: '鮭コーン', romanizedTitle: 'sake kon', mainIngredient: 'saumon', ingredients: [ing('saumon sans peau', 360, 'g'), ing('maïs égoutté', 180, 'g')], action: 'Hacher le saumon au couteau et le mélanger au maïs bien égoutté.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['poisson'], calories: 205, protein: 20 }),
  variant({ key: 'poulet-renkon', fr: 'poulet et racine de lotus', ja: '鶏れんこん', romanizedTitle: 'tori renkon', mainIngredient: 'poulet', ingredients: [ing('poulet haché', 340, 'g'), ing('racine de lotus', 240, 'g')], action: 'Râper la moitié du lotus, hacher l’autre moitié et mélanger le tout au poulet.', diet: 'omnivore', tags: ['volaille', 'légumes'], calories: 185, protein: 19 }),
  variant({ key: 'kinoko-miso', fr: 'champignons au miso', ja: 'きのこ味噌', romanizedTitle: 'kinoko miso', mainIngredient: 'champignons', ingredients: [ing('mélange de champignons', 480, 'g'), ing('miso blond', 45, 'g'), ing('tofu ferme', 160, 'g')], action: 'Hacher les champignons, les poêler à sec 5 minutes puis les mélanger au tofu émietté et au miso.', diet: 'vegan', allergens: ['Soja'], tags: ['champignons'], calories: 85, protein: 6 }),
  variant({ key: 'yasai-harusame', fr: 'légumes et vermicelles', ja: '野菜春雨', romanizedTitle: 'yasai harusame', mainIngredient: 'légumes', ingredients: [ing('vermicelles de haricot mungo secs', 100, 'g'), ing('chou chinois', 260, 'g'), ing('carotte', 120, 'g')], action: 'Réhydrater et couper les vermicelles; hacher finement le chou et la carotte.', diet: 'vegan', tags: ['légumes'], calories: 90, protein: 2 }),
] as const

const odenSets = [
  variant({ key: 'daikon-tamago', fr: 'daikon et œuf', ja: '大根たまご', romanizedTitle: 'daikon tamago', mainIngredient: 'daikon', ingredients: [ing('radis daikon', 520, 'g'), ing('œufs durs écalés', 4, 'pièces')], action: 'Couper le daikon en rondelles épaisses, chanfreiner les bords et pratiquer une entaille en croix.', diet: 'vegetarian', allergens: ['Œuf'], tags: ['classique'], calories: 105, protein: 7 }),
  variant({ key: 'chikuwa-konnyaku', fr: 'chikuwa et konnyaku', ja: 'ちくわこんにゃく', romanizedTitle: 'chikuwa konnyaku', mainIngredient: 'chikuwa', ingredients: [ing('chikuwa', 240, 'g'), ing('konnyaku', 320, 'g')], action: 'Couper le chikuwa en biais; entailler le konnyaku, le déchirer et le blanchir 3 minutes.', diet: 'pescetarian', allergens: ['Poisson', 'Gluten'], tags: ['classique'], calories: 95, protein: 7 }),
  variant({ key: 'ganmodoki-renkon', fr: 'ganmodoki et lotus', ja: 'がんもどきれんこん', romanizedTitle: 'ganmodoki renkon', mainIngredient: 'ganmodoki', ingredients: [ing('ganmodoki', 320, 'g'), ing('racine de lotus', 280, 'g')], action: 'Ébouillanter le ganmodoki pour retirer l’huile; peler et couper le lotus en rondelles.', diet: 'vegan', allergens: ['Soja'], tags: ['tofu'], calories: 175, protein: 9 }),
  variant({ key: 'satsuma-age-jagaimo', fr: 'satsuma-age et pomme de terre', ja: 'さつま揚げじゃがいも', romanizedTitle: 'satsuma-age jagaimo', mainIngredient: 'satsuma-age', ingredients: [ing('satsuma-age', 300, 'g'), ing('pommes de terre', 400, 'g')], action: 'Ébouillanter le satsuma-age; peler les pommes de terre et les couper en gros morceaux.', diet: 'pescetarian', allergens: ['Poisson'], tags: ['surimi'], calories: 210, protein: 10 }),
  variant({ key: 'tsukune-chou', fr: 'tsukune et chou', ja: 'つくねキャベツ', romanizedTitle: 'tsukune kyabetsu', mainIngredient: 'poulet', ingredients: [ing('boulettes tsukune de poulet', 400, 'g'), ing('chou', 320, 'g')], action: 'Former ou préparer douze petites tsukune et couper le chou en larges quartiers.', diet: 'omnivore', allergens: ['Œuf'], tags: ['volaille'], calories: 220, protein: 20 }),
  variant({ key: 'gyusuji-daikon', fr: 'tendon de bœuf et daikon', ja: '牛すじ大根', romanizedTitle: 'gyusuji daikon', mainIngredient: 'tendon de bœuf', ingredients: [ing('tendon de bœuf précuit', 440, 'g'), ing('radis daikon', 400, 'g')], action: 'Rincer le tendon précuit et le couper en bouchées; tailler le daikon en demi-lunes épaisses.', diet: 'omnivore', tags: ['bœuf'], calories: 210, protein: 23 }),
  variant({ key: 'tako-satoimo', fr: 'poulpe et taro', ja: 'たこ里芋', romanizedTitle: 'tako satoimo', mainIngredient: 'poulpe', ingredients: [ing('poulpe cuit', 360, 'g'), ing('taro satoimo', 400, 'g')], action: 'Couper le poulpe en bouchées; peler le taro avec des gants et le rincer pour retirer le mucilage.', diet: 'pescetarian', allergens: ['Mollusques'], tags: ['fruits de mer'], calories: 165, protein: 17 }),
  variant({ key: 'tofu-shiitake', fr: 'tofu et shiitake', ja: '豆腐しいたけ', romanizedTitle: 'tofu shiitake', mainIngredient: 'tofu', ingredients: [ing('tofu ferme', 480, 'g'), ing('shiitake frais', 240, 'g')], action: 'Presser et couper le tofu en gros cubes; ôter les pieds des shiitake et inciser les chapeaux.', diet: 'vegan', allergens: ['Soja'], tags: ['tofu'], calories: 110, protein: 10 }),
  variant({ key: 'roll-cabbage', fr: 'chou farci au porc', ja: 'ロールキャベツ', romanizedTitle: 'roru kyabetsu', mainIngredient: 'porc', ingredients: [ing('petits rouleaux de chou farcis au porc', 600, 'g')], action: 'Fixer chaque rouleau de chou avec une pique courte et vérifier que la farce est bien enfermée.', diet: 'omnivore', allergens: ['Œuf'], tags: ['porc', 'yoshoku'], calories: 240, protein: 18 }),
  variant({ key: 'tomato-hanpen', fr: 'tomate et hanpen', ja: 'トマトはんぺん', romanizedTitle: 'tomato hanpen', mainIngredient: 'hanpen', ingredients: [ing('hanpen', 280, 'g'), ing('petites tomates fermes', 360, 'g')], action: 'Couper le hanpen en triangles et inciser très légèrement la peau des tomates.', diet: 'pescetarian', allergens: ['Poisson', 'Œuf'], tags: ['moderne'], calories: 105, protein: 9 }),
] as const

const breakfastFamilies: FamilySpec[] = [
  family({
    key: 'ochazuke', title: 'Ochazuke du matin', nativeTitle: '朝のお茶漬け', romanizedTitle: 'asa no ochazuke',
    description: 'Un bol de riz chaud arrosé de thé et de dashi, garni au dernier moment pour un petit-déjeuner léger mais rassasiant.',
    culturalNote: 'L’ochazuke est une solution domestique rapide pour utiliser du riz déjà cuit. Les familles adaptent librement la garniture au contenu du réfrigérateur.',
    category: 'Riz et bols', mealType: 'breakfast', variants: gohanToppings,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('dashi de kombu', 720, 'ml'), ing('thé vert bancha', 8, 'g'), ing('sauce soja', 20, 'ml'), ing('nori grillé', 2, 'feuilles'), ing('graines de sésame', 12, 'g')],
    steps: ['{{variantAction}}', 'Porter le dashi à frémissement, couper le feu, infuser le bancha 2 minutes puis filtrer.', 'Réchauffer le riz avec 2 cuillères à soupe d’eau et le répartir dans quatre bols.', 'Déposer {{variant}} sur le riz et verser le bouillon au thé tout autour.', 'Finir avec le nori déchiré, le sésame et quelques gouttes de sauce soja; servir immédiatement.'],
    prepTime: 8, cookTime: 10, baseCalories: 275, baseProtein: 6, diet: 'vegan', allergens: ['Soja', 'Gluten', 'Sésame'],
    batchable: false, leftoverFriendly: false, tip: 'Le bouillon doit être fumant mais non bouillant afin de garder l’amertume du thé discrète.', storage: 'Conserver riz, garniture et bouillon séparément 24 heures au réfrigérateur; assembler seulement au service.', emoji: '🍵', palette: ['#D7C98B', '#47624F'],
  }),
  family({
    key: 'okayu', title: 'Okayu familial', nativeTitle: '家庭のお粥', romanizedTitle: 'katei no okayu',
    description: 'Une bouillie de riz douce, cuite lentement et enrichie de légumes de saison pour commencer la journée sans lourdeur.',
    culturalNote: 'Au foyer, l’okayu est associé aux matins calmes et aux jours où l’appétit est fragile, mais il devient un vrai repas avec une garniture nourrissante.',
    category: 'Riz et bouillies', mealType: 'breakfast', variants: vegetableMixes,
    baseIngredients: [ing('riz japonais cru', 300, 'g'), ing('eau', 1600, 'ml'), ing('dashi de kombu', 300, 'ml'), ing('gingembre frais', 16, 'g'), ing('sel', 5, 'g'), ing('sauce soja', 20, 'ml')],
    steps: ['Rincer le riz jusqu’à ce que l’eau soit presque claire, puis l’égoutter 10 minutes.', '{{variantAction}}', 'Mettre riz, eau, dashi et gingembre dans une casserole; porter à frémissement sans couvrir.', 'Ajouter les légumes fermes de {{variant}} et cuire 28 minutes à feu très doux; ajouter les feuilles tendres dans les 3 dernières minutes.', 'Saler, ajouter la sauce soja, mélanger une seule fois et laisser reposer 3 minutes avant de servir.'],
    prepTime: 12, cookTime: 35, baseCalories: 275, baseProtein: 5, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    difficulty: 'Très facile', leftoverFriendly: true, tip: 'Ne remuez pas constamment : les grains doivent s’ouvrir sans transformer l’okayu en purée.', storage: 'Réfrigérer au plus 2 jours; détendre avec un peu d’eau pendant le réchauffage.', emoji: '🥣', palette: ['#EFE4C7', '#7B8C63'],
  }),
  family({
    key: 'onigiri-asa', title: 'Onigiri petit-déjeuner', nativeTitle: '朝のおにぎり', romanizedTitle: 'asa no onigiri',
    description: 'Deux petits triangles de riz par personne, garnis et enveloppés de nori pour un petit-déjeuner pratique à la maison ou à emporter.',
    culturalNote: 'L’onigiri est un format domestique courant pour valoriser le riz de la veille. Le nori est souvent ajouté au dernier moment pour rester croustillant.',
    category: 'Onigiri et bentō', mealType: 'breakfast', variants: gohanToppings,
    baseIngredients: [ing('riz japonais cuit encore tiède', 960, 'g'), ing('sel fin', 6, 'g'), ing('nori grillé', 4, 'feuilles'), ing('graines de sésame', 12, 'g'), ing('eau', 80, 'ml', 'pour humidifier les mains')],
    steps: ['{{variantAction}}', 'Couper chaque feuille de nori en deux et diviser le riz tiède en huit portions égales.', 'Humidifier et saler légèrement les mains; creuser une portion de riz et y placer {{variant}}.', 'Refermer, presser sans écraser les grains et former un triangle de 3 cm d’épaisseur.', 'Laisser tiédir 5 minutes puis poser le nori; servir ou emballer une fois complètement refroidi.'],
    prepTime: 18, cookTime: 5, baseCalories: 350, baseProtein: 7, diet: 'vegan',
    role: 'Repas complet', bentoSafe: true, batchable: true, difficulty: 'Très facile', tip: 'Façonnez le riz lorsqu’il est encore tiède : froid, il se soude mal; brûlant, il se compacte.', storage: 'Conserver sans nori 24 heures au réfrigérateur et réchauffer brièvement; ne pas garder à température ambiante.', emoji: '🍙', palette: ['#F1E7CB', '#263D36'],
  }),
  family({
    key: 'tamago-kake-gohan', title: 'Tamago kake gohan', nativeTitle: '卵かけご飯', romanizedTitle: 'tamago kake gohan',
    description: 'Du riz brûlant lié par un œuf cru pasteurisé et relevé d’une garniture quotidienne, prêt en quelques minutes.',
    culturalNote: 'Le tamago kake gohan, souvent abrégé TKG, est un petit-déjeuner maison très simple. Hors du Japon, l’emploi d’œufs pasteurisés permet de respecter les règles locales de sécurité.',
    category: 'Riz et bols', mealType: 'breakfast', variants: gohanToppings,
    baseIngredients: [ing('riz japonais cuit très chaud', 720, 'g'), ing('œufs extra-frais pasteurisés', 4, 'pièces'), ing('sauce soja', 28, 'ml'), ing('mirin sans alcool', 12, 'ml'), ing('cébettes', 2, 'pièces')],
    steps: ['{{variantAction}}', 'Réchauffer le riz jusqu’à ce qu’il soit fumant et le répartir dans quatre bols chauds.', 'Mélanger sauce soja et mirin; casser un œuf pasteurisé dans chaque bol.', 'Fouetter rapidement l’œuf avec la couche supérieure du riz jusqu’à ce que les grains deviennent brillants.', 'Ajouter {{variant}} et les cébettes ciselées; consommer aussitôt.'],
    prepTime: 6, cookTime: 4, baseCalories: 340, baseProtein: 12, diet: 'vegetarian', allergens: ['Œuf', 'Soja', 'Gluten'],
    batchable: false, leftoverFriendly: false, difficulty: 'Très facile', tip: 'Utilisez exclusivement des œufs pasteurisés ou autorisés à être consommés crus dans votre pays.', storage: 'Ce plat ne se conserve pas une fois l’œuf mélangé; garder les garnitures cuites séparément 24 heures au froid.', emoji: '🥚', palette: ['#F2CF66', '#6B472D'],
  }),
  family({
    key: 'natto-gohan', title: 'Bol de natto et riz', nativeTitle: '納豆ご飯', romanizedTitle: 'natto gohan',
    description: 'Un bol de riz complet au natto fouetté, adouci par des légumes cuits et une sauce légère à la moutarde karashi.',
    culturalNote: 'Le natto sur riz reste un classique matinal dans de nombreux foyers. Le fouetter avant de l’assaisonner développe sa texture filante caractéristique.',
    category: 'Riz et bols', mealType: 'breakfast', variants: vegetableMixes,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('natto nature', 360, 'g'), ing('sauce soja', 24, 'ml'), ing('moutarde karashi', 8, 'g'), ing('vinaigre de riz', 12, 'ml'), ing('nori', 2, 'feuilles')],
    steps: ['{{variantAction}}', 'Cuire {{variant}} à la vapeur ou à couvert avec 60 ml d’eau jusqu’à texture tendre mais encore nette.', 'Fouetter le natto 30 secondes, puis incorporer sauce soja, karashi et vinaigre.', 'Répartir le riz chaud, le natto et les légumes dans quatre bols sans trop les tasser.', 'Déchirer le nori au-dessus et servir immédiatement avec une cuillère.'],
    prepTime: 10, cookTime: 12, baseCalories: 390, baseProtein: 17, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    batchable: true, leftoverFriendly: true, tip: 'Assaisonnez le natto après l’avoir fouetté : il devient plus léger et prend mieux la sauce.', storage: 'Conserver riz, natto et légumes séparément jusqu’à 2 jours; ne réchauffer que le riz et les légumes.', emoji: '🫘', palette: ['#C39B62', '#4B5137'],
  }),
  family({
    key: 'asa-misoshiru-set', title: 'Petit-déjeuner riz et misoshiru', nativeTitle: 'ご飯と味噌汁の朝食', romanizedTitle: 'gohan to misoshiru no choshoku',
    description: 'Le duo domestique de riz et soupe miso, ici rendu complet par une généreuse portion de légumes et de tofu.',
    culturalNote: 'Riz et soupe constituent l’ossature d’un petit-déjeuner washoku. La garniture varie avec la saison et les restes disponibles au foyer.',
    category: 'Soupes et repas complets', mealType: 'breakfast', variants: vegetableMixes,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('dashi de kombu', 1000, 'ml'), ing('miso blond', 80, 'g'), ing('tofu soyeux', 300, 'g'), ing('wakame séché', 10, 'g'), ing('cébettes', 2, 'pièces')],
    steps: ['{{variantAction}}', 'Porter le dashi à frémissement et cuire {{variant}} jusqu’à ce que les morceaux soient tendres.', 'Ajouter le tofu en cubes et le wakame réhydraté; chauffer 2 minutes sans remuer vivement.', 'Prélever une louche de bouillon, y délayer le miso puis reverser hors du feu sans faire bouillir.', 'Servir la soupe avec le riz chaud et les cébettes ciselées.'],
    prepTime: 12, cookTime: 16, baseCalories: 350, baseProtein: 13, diet: 'vegan', allergens: ['Soja'],
    batchable: true, leftoverFriendly: true, tip: 'Ajoutez toujours le miso après avoir coupé le feu pour préserver son parfum.', storage: 'Réfrigérer la soupe 2 jours; la réchauffer sans ébullition. Le riz se conserve séparément 2 jours.', emoji: '🍲', palette: ['#D6A35B', '#704536'],
  }),
  family({
    key: 'tamagoyaki-teishoku', title: 'Tamagoyaki et riz', nativeTitle: '卵焼き定食', romanizedTitle: 'tamagoyaki teishoku',
    description: 'Une omelette roulée moelleuse accompagnée de riz, enrichie d’une garniture coupée finement pour un plateau matinal complet.',
    culturalNote: 'Le tamagoyaki se prépare souvent pour le matin et le bentō du midi. Chaque foyer règle différemment l’équilibre entre dashi, sucre et sauce soja.',
    category: 'Œufs et plateaux', mealType: 'breakfast', variants: eggAdditions,
    baseIngredients: [ing('œufs', 10, 'pièces'), ing('riz japonais cuit', 680, 'g'), ing('dashi de kombu', 80, 'ml'), ing('sucre', 18, 'g'), ing('sauce soja', 15, 'ml'), ing('huile neutre', 20, 'ml'), ing('radis daikon', 160, 'g')],
    steps: ['{{variantAction}}', 'Battre les œufs avec le dashi, le sucre et la sauce soja sans incorporer trop d’air; ajouter {{variant}}.', 'Huiler une poêle rectangulaire ou petite poêle, verser une fine couche d’œuf et la rouler dès qu’elle prend.', 'Pousser le rouleau, huiler à nouveau et répéter jusqu’à épuisement; laisser reposer 3 minutes puis trancher.', 'Servir avec le riz chaud et le daikon râpé et légèrement pressé.'],
    prepTime: 12, cookTime: 14, baseCalories: 390, baseProtein: 18, diet: 'vegetarian', allergens: ['Œuf', 'Soja', 'Gluten'],
    role: 'Repas complet', bentoSafe: true, batchable: true, tip: 'Roulez chaque couche quand le dessus est encore légèrement humide : les couches se souderont.', storage: 'Réfrigérer l’omelette cuite et le riz séparément 2 jours; convient au bentō après refroidissement complet.', emoji: '🍳', palette: ['#F0C94D', '#9A5938'],
  }),
  family({
    key: 'shokupan-toast', title: 'Toast de shokupan', nativeTitle: '食パン朝トースト', romanizedTitle: 'shokupan asa tosuto',
    description: 'Une épaisse tranche de pain de mie japonais grillée et généreusement garnie, servie avec un fruit pour un matin contemporain.',
    culturalNote: 'Le petit-déjeuner au pain est bien installé dans les foyers japonais. Le shokupan épais accueille aussi bien des garnitures salées que des associations sucrées.',
    category: 'Pain et yoshoku', mealType: 'breakfast', variants: breadFillings,
    baseIngredients: [ing('tranches épaisses de shokupan', 8, 'pièces'), ing('margarine végétale', 32, 'g'), ing('pommes ou mandarines', 4, 'pièces'), ing('laitue', 120, 'g'), ing('poivre blanc', 2, 'g')],
    steps: ['{{variantAction}}', 'Préchauffer le gril du four à 220 °C et tartiner très finement le shokupan de margarine.', 'Répartir {{variant}} sur quatre tranches et couvrir avec les tranches restantes si la garniture s’y prête.', 'Griller 3 à 5 minutes, jusqu’à ce que les bords soient dorés et la garniture chaude.', 'Couper en deux et servir avec la laitue et le fruit lavé.'],
    prepTime: 12, cookTime: 6, baseCalories: 330, baseProtein: 9, diet: 'vegan', allergens: ['Gluten'],
    style: 'Yōshoku', role: 'Repas complet', batchable: false, leftoverFriendly: false, difficulty: 'Très facile', tip: 'Une tranche de 2 à 3 cm garde un centre souple malgré le passage sous le gril.', storage: 'Conserver la garniture 24 heures au froid; griller et assembler le pain juste avant de manger.', emoji: '🍞', palette: ['#E5B66F', '#8A4939'],
  }),
  family({
    key: 'asa-donburi', title: 'Donburi du matin', nativeTitle: '朝丼', romanizedTitle: 'asa donburi',
    description: 'Un petit donburi de riz surmonté d’une protéine et de légumes, nappé d’une sauce douce au dashi.',
    culturalNote: 'Les bols de riz permettent de transformer rapidement un reste du dîner en petit-déjeuner consistant, avec des portions plus modestes qu’au déjeuner.',
    category: 'Donburi', mealType: 'breakfast', variants: everydayProteins,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('dashi de kombu', 320, 'ml'), ing('sauce soja', 35, 'ml'), ing('mirin', 35, 'ml'), ing('gingembre frais', 16, 'g'), ing('nori', 2, 'feuilles')],
    steps: ['{{variantAction}}', 'Mélanger dashi, sauce soja, mirin et gingembre râpé dans une sauteuse et porter à frémissement.', 'Ajouter {{variant}} en plaçant d’abord les ingrédients demandant le plus de cuisson; cuire à couvert 8 à 12 minutes.', 'Réchauffer le riz et le répartir dans quatre bols; vérifier que la protéine est cuite à cœur.', 'Déposer la garniture et un peu de jus sur le riz, puis terminer avec le nori.'],
    prepTime: 12, cookTime: 15, baseCalories: 315, baseProtein: 7, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    batchable: true, bentoSafe: false, tip: 'Ne noyez pas le riz : deux cuillères de jus par bol suffisent à garder les grains distincts.', emoji: '🍚', palette: ['#D59A55', '#443E32'],
  }),
  family({
    key: 'yaki-onigiri', title: 'Yaki-onigiri garni', nativeTitle: '具入り焼きおにぎり', romanizedTitle: 'gu-iri yaki onigiri',
    description: 'Des boulettes de riz farcies puis grillées jusqu’à former une croûte de sauce soja parfumée.',
    culturalNote: 'Le yaki-onigiri est une manière simple de redonner du relief au riz cuit. À la maison, une poêle suffit et évite d’allumer un barbecue.',
    category: 'Onigiri et bentō', mealType: 'breakfast', variants: gohanToppings,
    baseIngredients: [ing('riz japonais cuit tiède', 960, 'g'), ing('sauce soja', 35, 'ml'), ing('mirin', 25, 'ml'), ing('huile neutre', 15, 'ml'), ing('graines de sésame', 12, 'g')],
    steps: ['{{variantAction}}', 'Diviser le riz en huit, placer {{variant}} au centre de chaque portion et former des triangles compacts.', 'Mélanger sauce soja et mirin; chauffer l’huile dans une poêle antiadhésive à feu moyen.', 'Dorer les triangles 3 minutes par face, puis les badigeonner de sauce sur les deux côtés.', 'Griller encore 30 secondes par face, parsemer de sésame et laisser tiédir avant de servir.'],
    prepTime: 18, cookTime: 10, baseCalories: 370, baseProtein: 7, diet: 'vegan', allergens: ['Soja', 'Gluten', 'Sésame'],
    bentoSafe: true, batchable: true, tip: 'Des mains légèrement mouillées et une pression régulière empêchent les triangles de se fissurer à la poêle.', storage: 'Réfrigérer 24 heures ou congeler 1 mois sans emballage de nori; réchauffer à la poêle.', emoji: '🍙', palette: ['#BC7649', '#3D4A36'],
  }),
  family({
    key: 'asa-zosui', title: 'Zosui du matin', nativeTitle: '朝雑炊', romanizedTitle: 'asa zosui',
    description: 'Une soupe de riz moelleuse qui recycle le riz cuit avec une protéine, des légumes et un bouillon clair.',
    culturalNote: 'Le zosui domestique apparaît souvent après un nabe ou lorsqu’il reste du riz. Rincer le riz évite que le bouillon ne devienne trop épais.',
    category: 'Riz et bouillies', mealType: 'breakfast', variants: everydayProteins,
    baseIngredients: [ing('riz japonais cuit', 560, 'g'), ing('dashi de kombu', 1200, 'ml'), ing('sauce soja', 25, 'ml'), ing('sel', 4, 'g'), ing('gingembre', 15, 'g'), ing('cébettes', 3, 'pièces')],
    steps: ['Rincer rapidement le riz cuit sous l’eau froide et bien l’égoutter.', '{{variantAction}}', 'Porter le dashi, le gingembre, la sauce soja et le sel à frémissement; ajouter {{variant}} et cuire à cœur.', 'Ajouter le riz rincé et laisser frémir 5 minutes sans écraser les grains.', 'Répartir dans les bols, finir avec les cébettes et attendre 2 minutes avant de manger.'],
    prepTime: 10, cookTime: 18, baseCalories: 250, baseProtein: 5, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    batchable: true, leftoverFriendly: true, tip: 'Rincez le riz déjà cuit pour obtenir un bouillon clair plutôt qu’une bouillie épaisse.', storage: 'Réfrigérer 24 heures; au réchauffage, ajouter 100 ml de dashi car le riz continue d’absorber.', emoji: '🥣', palette: ['#DDD4B8', '#57716A'],
  }),
  family({
    key: 'mugitoro-gohan', title: 'Mugitoro gohan', nativeTitle: '麦とろご飯', romanizedTitle: 'mugitoro gohan',
    description: 'Du riz mêlé d’orge, nappé d’igname nagaimo râpée et complété d’une garniture salée.',
    culturalNote: 'Le mugitoro associe la texture de l’orge à celle, filante, du nagaimo. C’est un bol simple qui se prépare rapidement avec des céréales déjà cuites.',
    category: 'Riz et céréales', mealType: 'breakfast', variants: gohanToppings,
    baseIngredients: [ing('riz japonais cuit', 520, 'g'), ing('orge perlé cuit', 240, 'g'), ing('igname nagaimo', 360, 'g'), ing('dashi de kombu', 100, 'ml'), ing('sauce soja', 25, 'ml'), ing('nori', 2, 'feuilles')],
    steps: ['{{variantAction}}', 'Peler le nagaimo avec des gants puis le râper finement dans un bol.', 'Délayer l’igname râpée avec le dashi et la sauce soja en remuant jusqu’à texture fluide.', 'Mélanger riz et orge chauds, répartir dans quatre bols et napper de nagaimo.', 'Ajouter {{variant}}, terminer avec le nori et servir sans attendre.'],
    prepTime: 12, cookTime: 5, baseCalories: 335, baseProtein: 8, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    batchable: false, leftoverFriendly: false, tip: 'Le nagaimo cru peut irriter la peau : utilisez des gants et rincez immédiatement les ustensiles.', storage: 'Conserver les céréales et la garniture 24 heures séparément; râper le nagaimo juste avant le repas.', emoji: '🍚', palette: ['#D8C6A1', '#625B4A'],
  }),
  family({
    key: 'tofu-asa-bowl', title: 'Bol matinal de tofu', nativeTitle: '朝豆腐丼', romanizedTitle: 'asa tofu don',
    description: 'Un bol de riz et tofu chaud, couvert de légumes rapidement braisés dans une sauce gingembre-soja.',
    culturalNote: 'Le tofu est un ingrédient quotidien peu coûteux. Le chauffer doucement plutôt que de le saisir garde une texture adaptée au matin.',
    category: 'Tofu et bols', mealType: 'breakfast', variants: vegetableMixes,
    baseIngredients: [ing('riz japonais cuit', 640, 'g'), ing('tofu soyeux', 600, 'g'), ing('dashi de kombu', 300, 'ml'), ing('sauce soja', 30, 'ml'), ing('gingembre', 18, 'g'), ing('fécule de pomme de terre', 12, 'g')],
    steps: ['{{variantAction}}', 'Cuire {{variant}} dans le dashi à couvert jusqu’à tendreté.', 'Ajouter le tofu en gros cubes, le gingembre râpé et la sauce soja; frémir 3 minutes.', 'Délayer la fécule dans 30 ml d’eau froide, l’ajouter et remuer délicatement jusqu’à épaississement.', 'Répartir le riz puis le tofu, les légumes et la sauce dans quatre bols.'],
    prepTime: 12, cookTime: 16, baseCalories: 340, baseProtein: 15, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    batchable: true, leftoverFriendly: true, tip: 'Faites glisser le tofu avec une spatule au lieu de le remuer pour conserver de beaux morceaux.', emoji: '🧊', palette: ['#EFE4C8', '#66805D'],
  }),
  family({
    key: 'yakizakana-choshoku', title: 'Petit-déjeuner au poisson grillé', nativeTitle: '焼き魚朝食', romanizedTitle: 'yakizakana choshoku',
    description: 'Un filet de poisson simplement grillé, servi avec riz, daikon râpé et soupe claire dans l’esprit d’un plateau familial.',
    culturalNote: 'Poisson grillé, riz et soupe forment un petit-déjeuner washoku reconnaissable. À la maison, le gril du four remplace souvent le petit gril à poisson.',
    category: 'Poissons et plateaux', mealType: 'breakfast', variants: seafoodCuts,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('radis daikon', 280, 'g'), ing('dashi de kombu', 800, 'ml'), ing('sauce soja', 25, 'ml'), ing('sel', 5, 'g'), ing('citron', 1, 'pièce')],
    steps: ['{{variantAction}}', 'Préchauffer le gril à 230 °C, saler {{main}} et le laisser reposer 8 minutes avant de l’éponger.', 'Griller le poisson peau vers le haut 6 à 10 minutes selon son épaisseur, jusqu’à cuisson à cœur.', 'Râper et presser légèrement le daikon; chauffer le dashi et l’assaisonner avec la moitié de la sauce soja.', 'Servir poisson, riz et bouillon, avec daikon, citron et le reste de sauce soja.'],
    prepTime: 12, cookTime: 12, baseCalories: 315, baseProtein: 8, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    budget: 'Moyen', batchable: false, leftoverFriendly: false, tip: 'Essuyez l’humidité sortie après le salage : la peau grillera au lieu de cuire à la vapeur.', storage: 'Réfrigérer le poisson cuit au maximum 24 heures et le riz 2 jours; ne pas recongeler.', emoji: '🐟', palette: ['#B8C9CF', '#315C67'],
  }),
  family({
    key: 'asa-sando', title: 'Sando du matin', nativeTitle: '朝サンド', romanizedTitle: 'asa sando',
    description: 'Un sandwich moelleux de shokupan, généreusement garni puis pressé et coupé en rectangles faciles à manger.',
    culturalNote: 'Les sandwiches de pain de mie sont courants à la maison comme dans les konbini. Retirer les croûtes est facultatif dans une cuisine familiale.',
    category: 'Pain et yoshoku', mealType: 'breakfast', variants: breadFillings,
    baseIngredients: [ing('tranches de shokupan', 12, 'pièces'), ing('margarine végétale', 30, 'g'), ing('laitue', 160, 'g'), ing('tomates', 240, 'g'), ing('poivre blanc', 2, 'g')],
    steps: ['{{variantAction}}', 'Sécher soigneusement laitue et tomates puis couper les tomates en tranches fines.', 'Tartiner le pain d’une pellicule de margarine pour limiter l’humidité.', 'Répartir {{variant}}, laitue et tomate sur six tranches, poivrer et fermer avec le reste du pain.', 'Presser sous une planche 5 minutes, puis couper chaque sando avec un couteau propre et dentelé.'],
    prepTime: 18, cookTime: 10, baseCalories: 360, baseProtein: 10, diet: 'vegan', allergens: ['Gluten'],
    style: 'Yōshoku', bentoSafe: true, batchable: false, leftoverFriendly: false, tip: 'Séchez toutes les garnitures aqueuses pour éviter que le shokupan ne se détrempe.', storage: 'Emballer serré et réfrigérer au plus 12 heures; les variantes au poisson ou à l’œuf restent au froid.', emoji: '🥪', palette: ['#E6C58B', '#70845D'],
  }),
  family({
    key: 'asa-maze-gohan', title: 'Maze gohan du matin', nativeTitle: '朝の混ぜご飯', romanizedTitle: 'asa no maze gohan',
    description: 'Du riz chaud mélangé à des légumes assaisonnés, accompagné d’une petite soupe claire pour un repas matinal équilibré.',
    culturalNote: 'Le maze gohan permet d’incorporer une préparation cuite dans du riz déjà prêt, contrairement au takikomi gohan cuit avec ses garnitures.',
    category: 'Riz mélangé', mealType: 'breakfast', variants: vegetableMixes,
    baseIngredients: [ing('riz japonais cuit', 760, 'g'), ing('dashi de kombu', 700, 'ml'), ing('sauce soja', 30, 'ml'), ing('mirin', 25, 'ml'), ing('graines de sésame', 16, 'g'), ing('nori', 2, 'feuilles')],
    steps: ['{{variantAction}}', 'Faire mijoter {{variant}} avec 120 ml de dashi, la sauce soja et le mirin jusqu’à évaporation presque complète.', 'Aérer le riz chaud avec une spatule puis incorporer délicatement les légumes assaisonnés.', 'Chauffer le reste du dashi et rectifier avec une pincée de sel.', 'Servir le riz mélangé avec le bouillon, le sésame et le nori déchiré.'],
    prepTime: 12, cookTime: 15, baseCalories: 330, baseProtein: 7, diet: 'vegan', allergens: ['Soja', 'Gluten', 'Sésame'],
    bentoSafe: true, batchable: true, tip: 'Laissez évaporer le jus des légumes avant de les mêler au riz pour préserver sa texture.', storage: 'Réfrigérer 2 jours ou congeler le riz mélangé en portions 1 mois; garder la soupe séparée.', emoji: '🍚', palette: ['#DDB36C', '#57705B'],
  }),
  family({
    key: 'asa-gohan-garniture', title: 'Bol de riz garni maison', nativeTitle: '朝の具のせご飯', romanizedTitle: 'asa no gu-nose gohan',
    description: 'Un bol minimaliste de riz et garniture salée, complété par des crudités vinaigrées pour un matin très rapide.',
    culturalNote: 'Dans la cuisine quotidienne, un bol de riz n’a pas besoin d’une longue recette : une garniture conservée, du nori et un petit légume suffisent souvent.',
    category: 'Riz et bols', mealType: 'breakfast', variants: gohanToppings,
    baseIngredients: [ing('riz japonais cuit', 720, 'g'), ing('concombre japonais', 240, 'g'), ing('vinaigre de riz', 30, 'ml'), ing('sucre', 10, 'g'), ing('sel', 4, 'g'), ing('nori', 2, 'feuilles')],
    steps: ['{{variantAction}}', 'Émincer le concombre, le mélanger avec vinaigre, sucre et sel, puis le laisser reposer 8 minutes.', 'Réchauffer le riz avec 30 ml d’eau et le répartir dans quatre bols.', 'Déposer {{variant}} et le concombre légèrement égoutté sans mélanger.', 'Ajouter le nori en lanières et servir avec du thé chaud.'],
    prepTime: 10, cookTime: 5, baseCalories: 285, baseProtein: 6, diet: 'vegan',
    batchable: true, leftoverFriendly: true, difficulty: 'Très facile', tip: 'Gardez une garniture salée en petite portion : elle doit assaisonner le riz, non le masquer.', storage: 'Conserver chaque composant séparément 24 heures; réchauffer uniquement le riz et les garnitures cuites.', emoji: '🍚', palette: ['#E8DBB7', '#496B55'],
  }),
  family({
    key: 'asa-udon', title: 'Udon léger du matin', nativeTitle: '朝うどん', romanizedTitle: 'asa udon',
    description: 'Des nouilles udon dans un bouillon clair peu salé, avec une garniture complète et des légumes coupés fin.',
    culturalNote: 'L’asa-udon est particulièrement familier dans certaines régions productrices d’udon, mais ce bol rapide se prépare aussi avec des nouilles précuites du supermarché.',
    category: 'Udon', mealType: 'breakfast', variants: noodleCombinations,
    baseIngredients: [ing('udon précuits', 800, 'g'), ing('dashi de kombu', 1400, 'ml'), ing('sauce soja claire', 45, 'ml'), ing('mirin', 35, 'ml'), ing('gingembre', 15, 'g'), ing('cébettes', 3, 'pièces')],
    steps: ['{{variantAction}}', 'Porter le dashi, la sauce soja, le mirin et le gingembre à frémissement.', 'Ajouter {{variant}} et cuire les ingrédients jusqu’à leur cuisson complète, 5 à 10 minutes.', 'Rincer les udon, les plonger dans le bouillon 2 minutes et les séparer avec des baguettes.', 'Répartir nouilles, garniture et bouillon dans quatre bols; finir avec les cébettes.'],
    prepTime: 10, cookTime: 15, baseCalories: 285, baseProtein: 8, diet: 'vegan', allergens: ['Gluten', 'Soja'],
    region: 'Kagawa et tout le Japon', style: 'Régional', batchable: false, leftoverFriendly: false, tip: 'Rincez les udon précuits pour retirer leur acidité de conservation avant de les réchauffer.', storage: 'Conserver bouillon et garniture 2 jours séparément; cuire ou réchauffer les nouilles au dernier moment.', emoji: '🍜', palette: ['#E2D1A5', '#537477'],
  }),
  family({
    key: 'asa-soba', title: 'Soba chaud du matin', nativeTitle: '朝そば', romanizedTitle: 'asa soba',
    description: 'Un bol mesuré de nouilles de sarrasin dans un bouillon chaud, complété d’une garniture domestique.',
    culturalNote: 'Les soba chauds offrent un petit-déjeuner rapide dans plusieurs habitudes régionales et conviennent bien aux restes de légumes ou de protéines.',
    category: 'Soba', mealType: 'breakfast', variants: noodleCombinations,
    baseIngredients: [ing('nouilles soba sèches', 360, 'g'), ing('dashi de kombu', 1400, 'ml'), ing('sauce soja', 55, 'ml'), ing('mirin', 45, 'ml'), ing('radis daikon', 160, 'g'), ing('cébettes', 3, 'pièces')],
    steps: ['{{variantAction}}', 'Cuire les soba selon le paquet, les rincer abondamment à l’eau froide puis les égoutter.', 'Porter dashi, sauce soja et mirin à frémissement; cuire {{variant}} à cœur dans ce bouillon.', 'Replonger les soba 45 secondes pour les réchauffer puis les répartir dans les bols.', 'Ajouter la garniture, le daikon râpé et les cébettes; servir immédiatement.'],
    prepTime: 12, cookTime: 16, baseCalories: 315, baseProtein: 11, diet: 'vegan', allergens: ['Gluten', 'Soja'],
    region: 'Tout le Japon', batchable: false, leftoverFriendly: false, tip: 'Le rinçage après cuisson retire l’amidon et empêche les soba de devenir pâteuses dans le bouillon.', storage: 'Réfrigérer le bouillon garni 2 jours; conserver les soba huilées séparément au plus 24 heures.', emoji: '🍜', palette: ['#B89B72', '#384B47'],
  }),
  family({
    key: 'asa-kobachi-set', title: 'Plateau matinal de kobachi', nativeTitle: '朝の小鉢定食', romanizedTitle: 'asa no kobachi teishoku',
    description: 'Un plateau de riz, tofu froid et petit légume assaisonné, simple à préparer en avance pour les matins pressés.',
    culturalNote: 'Les kobachi sont de petits accompagnements. Réunis avec riz et tofu, ils composent un petit-déjeuner domestique selon le principe d’équilibre plutôt que d’abondance.',
    category: 'Plateaux et légumes', mealType: 'breakfast', variants: vegetableMixes,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('tofu soyeux', 480, 'g'), ing('sauce soja', 30, 'ml'), ing('vinaigre de riz', 30, 'ml'), ing('sucre', 10, 'g'), ing('gingembre', 16, 'g')],
    steps: ['{{variantAction}}', 'Blanchir ou cuire à la vapeur {{variant}} jusqu’à texture juste tendre, puis refroidir rapidement.', 'Mélanger sauce soja, vinaigre, sucre et la moitié du gingembre râpé; assaisonner les légumes.', 'Réchauffer le riz et répartir tofu et légumes dans de petits bols séparés.', 'Servir le plateau avec le reste de gingembre posé sur le tofu.'],
    prepTime: 15, cookTime: 12, baseCalories: 340, baseProtein: 14, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    role: 'Repas complet', bentoSafe: false, batchable: true, tip: 'Refroidir rapidement les légumes conserve leur couleur et évite qu’ils ne ramollissent dans l’assaisonnement.', storage: 'Les légumes assaisonnés se gardent 2 jours et le tofu ouvert 24 heures, tous deux au réfrigérateur.', emoji: '🥬', palette: ['#D8D4A4', '#52724E'],
  }),
]

const lunchFamilies: FamilySpec[] = [
  family({
    key: 'hiru-donburi', title: 'Donburi du déjeuner', nativeTitle: '昼の丼', romanizedTitle: 'hiru no donburi',
    description: 'Un grand bol de riz couvert d’une protéine et de légumes mijotés dans une sauce dashi-soja légèrement sucrée.',
    culturalNote: 'Le donburi réunit plat et riz dans un seul bol, un format apprécié à la maison pour limiter vaisselle et temps de préparation.',
    category: 'Donburi', mealType: 'lunch', variants: everydayProteins,
    baseIngredients: [ing('riz japonais cuit', 800, 'g'), ing('dashi de kombu', 400, 'ml'), ing('sauce soja', 45, 'ml'), ing('mirin', 45, 'ml'), ing('sucre', 12, 'g'), ing('gingembre', 18, 'g'), ing('cébettes', 3, 'pièces')],
    steps: ['{{variantAction}}', 'Mélanger dashi, sauce soja, mirin, sucre et gingembre dans une sauteuse; porter à frémissement.', 'Ajouter {{variant}} et cuire à couvert 8 à 12 minutes, jusqu’à cuisson à cœur et légumes tendres.', 'Découvrir et réduire le jus 2 minutes pendant que le riz est réparti dans quatre bols.', 'Poser la garniture et deux cuillères de sauce sur chaque bol; finir avec les cébettes.'],
    prepTime: 12, cookTime: 16, baseCalories: 360, baseProtein: 7, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    batchable: true, leftoverFriendly: true, tip: 'Réduisez la sauce avant de la verser : un donburi humide est agréable, un riz noyé ne l’est pas.', emoji: '🍚', palette: ['#D3904B', '#49392F'],
  }),
  family({
    key: 'kare-raisu', title: 'Curry japonais au riz', nativeTitle: 'カレーライス', romanizedTitle: 'kare raisu',
    description: 'Un curry familial doux et épais, riche en oignon, carotte et pomme de terre, servi sur du riz japonais.',
    culturalNote: 'Le kare raisu est un pilier de la cuisine familiale contemporaine. Il est volontiers préparé en grande casserole et son goût s’arrondit le lendemain.',
    category: 'Curry', mealType: 'lunch', variants: everydayProteins,
    baseIngredients: [ing('riz japonais cuit', 800, 'g'), ing('oignons', 320, 'g'), ing('carottes', 240, 'g'), ing('pommes de terre', 360, 'g'), ing('roux de curry japonais', 120, 'g'), ing('eau', 900, 'ml'), ing('huile neutre', 20, 'ml')],
    steps: ['{{variantAction}}', 'Faire revenir oignons, carottes et pommes de terre dans l’huile pendant 6 minutes.', 'Ajouter {{variant}} et cuire 4 minutes, puis verser l’eau et laisser frémir à couvert 18 minutes.', 'Couper le feu, dissoudre le roux morceau par morceau, puis mijoter encore 6 minutes en remuant.', 'Répartir le riz d’un côté des assiettes creuses et verser le curry de l’autre.'],
    prepTime: 16, cookTime: 35, baseCalories: 510, baseProtein: 9, diet: 'vegan', allergens: ['Gluten', 'Soja'],
    style: 'Yōshoku', batchable: true, bentoSafe: true, leftoverFriendly: true, familyScore: 4.9, tip: 'Ajoutez le roux hors du feu : il se dissout sans coller au fond ni former de grumeaux.', storage: 'Refroidir rapidement et réfrigérer 2 jours ou congeler 1 mois; faire bouillir au réchauffage.', emoji: '🍛', palette: ['#C8792A', '#6C3923'],
  }),
  family({
    key: 'yakisoba', title: 'Yakisoba maison', nativeTitle: '家庭の焼きそば', romanizedTitle: 'katei no yakisoba',
    description: 'Des nouilles sautées à feu vif avec légumes, protéine et sauce yakisoba fruitée, prêtes dans une seule poêle.',
    culturalNote: 'Le yakisoba est fréquent lors des déjeuners simples du week-end. Les sachets de nouilles précuites en font un plat familial particulièrement rapide.',
    category: 'Nouilles sautées', mealType: 'lunch', variants: noodleCombinations,
    baseIngredients: [ing('nouilles yakisoba précuites', 800, 'g'), ing('pousses de soja', 240, 'g'), ing('sauce yakisoba', 100, 'ml'), ing('huile neutre', 25, 'ml'), ing('aonori', 8, 'g'), ing('gingembre rouge beni shoga', 60, 'g')],
    steps: ['{{variantAction}}', 'Détacher les nouilles avec 60 ml d’eau dans une grande poêle, puis les réserver.', 'Chauffer l’huile à feu vif; saisir {{variant}} en commençant par la protéine jusqu’à cuisson complète.', 'Ajouter les pousses de soja puis les nouilles et la sauce; sauter 3 minutes en soulevant avec deux spatules.', 'Servir avec aonori et beni shoga sans laisser les nouilles attendre dans la poêle.'],
    prepTime: 12, cookTime: 12, baseCalories: 430, baseProtein: 10, diet: 'vegan', allergens: ['Gluten', 'Soja'],
    style: 'Yōshoku', batchable: false, bentoSafe: true, leftoverFriendly: true, tip: 'Réservez les nouilles après les avoir détendues afin de saisir la garniture au lieu de tout cuire à la vapeur.', storage: 'Réfrigérer 2 jours et réchauffer à la poêle avec une cuillère d’eau.', emoji: '🥢', palette: ['#A96235', '#384C36'],
  }),
  family({
    key: 'yakiudon', title: 'Yakiudon familial', nativeTitle: '家庭の焼きうどん', romanizedTitle: 'katei no yaki udon',
    description: 'De grosses nouilles udon sautées avec une garniture généreuse et une sauce soja-dashi moins sucrée que celle du yakisoba.',
    culturalNote: 'Le yakiudon est une solution courante avec des udon précuits et les légumes disponibles. Sa texture plaît particulièrement aux enfants.',
    category: 'Udon', mealType: 'lunch', variants: noodleCombinations,
    baseIngredients: [ing('udon précuits', 900, 'g'), ing('dashi de kombu', 100, 'ml'), ing('sauce soja', 55, 'ml'), ing('mirin', 35, 'ml'), ing('huile neutre', 25, 'ml'), ing('katsuobushi', 12, 'g')],
    steps: ['{{variantAction}}', 'Rincer les udon, les égoutter et mélanger dashi, sauce soja et mirin dans un bol.', 'Saisir {{variant}} dans l’huile à feu moyen-vif jusqu’à cuisson complète.', 'Ajouter les udon et la sauce; retourner les nouilles 3 minutes sans les casser, jusqu’à absorption.', 'Répartir dans quatre assiettes et ajouter le katsuobushi au dernier moment.'],
    prepTime: 10, cookTime: 13, baseCalories: 390, baseProtein: 10, diet: 'pescetarian', allergens: ['Gluten', 'Soja', 'Poisson'],
    batchable: false, bentoSafe: true, leftoverFriendly: true, tip: 'Ne remuez pas avec une cuillère : soulevez les udon avec des pinces pour les garder entiers.', storage: 'Réfrigérer 2 jours; réchauffer couvert avec 30 ml d’eau.', emoji: '🍜', palette: ['#D4B27C', '#5A4937'],
  }),
  family({
    key: 'chahan', title: 'Chāhan du foyer', nativeTitle: '家庭の炒飯', romanizedTitle: 'katei no chahan',
    description: 'Du riz froid sauté avec œuf, cébette et une garniture hachée, assaisonné sobrement à la sauce soja.',
    culturalNote: 'Le riz sauté de style chinois-japonais est une utilisation classique du riz de la veille. Une poêle large et de petites portions évitent l’effet pâteux.',
    category: 'Riz sauté', mealType: 'lunch', variants: everydayProteins,
    baseIngredients: [ing('riz japonais cuit et froid', 800, 'g'), ing('œufs', 4, 'pièces'), ing('cébettes', 4, 'pièces'), ing('sauce soja', 35, 'ml'), ing('huile neutre', 35, 'ml'), ing('poivre blanc', 2, 'g')],
    steps: ['{{variantAction}}', 'Chauffer la moitié de l’huile, cuire {{variant}} à cœur puis réserver la garniture.', 'Ajouter le reste d’huile, verser les œufs battus et immédiatement le riz; séparer les grains à feu vif.', 'Remettre la garniture, ajouter cébettes, sauce soja sur le bord de la poêle et poivre; sauter 2 minutes.', 'Étaler une minute sur un plat chaud pour laisser partir la vapeur puis servir.'],
    prepTime: 12, cookTime: 12, baseCalories: 430, baseProtein: 13, diet: 'vegetarian', allergens: ['Œuf', 'Soja', 'Gluten'],
    style: 'Chūka japonais', batchable: false, bentoSafe: true, leftoverFriendly: true, tip: 'Utilisez du riz froid et séparez ses amas avant cuisson pour que chaque grain soit enrobé.', storage: 'Refroidir en moins d’une heure, réfrigérer 24 heures et réchauffer une seule fois très chaud.', emoji: '🍳', palette: ['#D69A42', '#9A4435'],
  }),
  family({
    key: 'omurice', title: 'Omurice maison', nativeTitle: '家庭のオムライス', romanizedTitle: 'katei no omuraisu',
    description: 'Du riz sauté au ketchup et à la garniture du jour, enveloppé dans une omelette fine et souple.',
    culturalNote: 'L’omurice est un yoshoku familial emblématique, souvent décoré d’un trait de ketchup. La version maison privilégie une omelette facile à replier.',
    category: 'Œufs et yoshoku', mealType: 'lunch', variants: everydayProteins,
    baseIngredients: [ing('riz japonais cuit', 720, 'g'), ing('œufs', 8, 'pièces'), ing('oignon', 200, 'g'), ing('ketchup', 120, 'g'), ing('lait', 60, 'ml'), ing('huile neutre', 30, 'ml'), ing('petits pois', 100, 'g')],
    steps: ['{{variantAction}}', 'Faire revenir oignon et {{variant}} dans la moitié de l’huile jusqu’à cuisson complète.', 'Ajouter riz, petits pois et ketchup; sauter 4 minutes puis former quatre portions ovales.', 'Battre deux œufs avec un quart du lait; cuire une omelette fine dans une poêle huilée et poser une portion de riz au centre.', 'Replier l’omelette autour du riz, retourner sur l’assiette et répéter pour les trois autres portions.'],
    prepTime: 15, cookTime: 20, baseCalories: 510, baseProtein: 18, diet: 'vegetarian', allergens: ['Œuf', 'Lait'],
    style: 'Yōshoku', batchable: false, bentoSafe: true, leftoverFriendly: true, familyScore: 4.9, tip: 'Préparez les quatre portions de riz avant les omelettes : celles-ci se replient mieux encore chaudes.', storage: 'Réfrigérer 24 heures; pour un bentō, cuire l’œuf complètement et laisser refroidir avant de fermer.', emoji: '🍳', palette: ['#F0B94D', '#C34E3B'],
  }),
  family({
    key: 'obento-maison', title: 'Bentō familial', nativeTitle: '家庭弁当', romanizedTitle: 'katei bento',
    description: 'Une boîte-repas équilibrée de riz, protéine cuite, légumes verts et petite omelette, pensée pour être mangée froide.',
    culturalNote: 'Le bentō domestique est une composition pratique plus qu’un plat figé. Laisser refroidir tous les éléments avant de fermer la boîte est une règle essentielle.',
    category: 'Onigiri et bentō', mealType: 'lunch', variants: everydayProteins,
    baseIngredients: [ing('riz japonais cuit', 720, 'g'), ing('œufs', 4, 'pièces'), ing('brocoli', 280, 'g'), ing('sauce soja', 35, 'ml'), ing('mirin', 30, 'ml'), ing('graines de sésame', 16, 'g'), ing('huile neutre', 20, 'ml')],
    steps: ['{{variantAction}}', 'Cuire {{variant}} dans l’huile, ajouter sauce soja et mirin puis réduire jusqu’à ce qu’aucun jus libre ne reste.', 'Blanchir le brocoli 3 minutes et l’égoutter; cuire les œufs battus en omelette ferme puis la trancher.', 'Répartir le riz dans quatre boîtes, puis laisser tous les éléments refroidir complètement sans couvercle.', 'Disposer garniture, brocoli, omelette et sésame; fermer et conserver au froid jusqu’au repas.'],
    prepTime: 18, cookTime: 18, baseCalories: 445, baseProtein: 15, diet: 'vegetarian', allergens: ['Œuf', 'Soja', 'Gluten', 'Sésame'],
    role: 'Repas complet', bentoSafe: true, batchable: true, leftoverFriendly: true, tip: 'Supprimez toute sauce libre et refroidissez avant fermeture pour limiter condensation et risque microbien.', storage: 'Maintenir à moins de 5 °C et consommer le jour même; utiliser un pain de glace pour le transport.', emoji: '🍱', palette: ['#D96B4E', '#4F784D'],
  }),
  family({
    key: 'zaru-soba-complet', title: 'Zaru soba complet', nativeTitle: '具だくさんざるそば', romanizedTitle: 'gudakusan zaru soba',
    description: 'Des soba froides rincées et égouttées, servies avec une garniture cuite et une sauce tsuyu à tremper.',
    culturalNote: 'Les zaru soba sont particulièrement appréciées lorsqu’il fait chaud. À la maison, ajouter une garniture transforme les nouilles en déjeuner complet.',
    category: 'Soba', mealType: 'lunch', variants: noodleCombinations,
    baseIngredients: [ing('nouilles soba sèches', 400, 'g'), ing('dashi de kombu', 400, 'ml'), ing('sauce soja', 80, 'ml'), ing('mirin', 70, 'ml'), ing('radis daikon', 180, 'g'), ing('nori', 3, 'feuilles'), ing('wasabi', 12, 'g')],
    steps: ['{{variantAction}}', 'Cuire {{variant}} à la poêle avec 40 ml d’eau jusqu’à cuisson complète, puis laisser refroidir.', 'Faire bouillir dashi, sauce soja et mirin 2 minutes; refroidir ce tsuyu dans un bain d’eau glacée.', 'Cuire les soba, les rincer énergiquement sous l’eau froide et les égoutter parfaitement.', 'Servir nouilles, garniture et nori sur les assiettes, avec tsuyu, daikon râpé et wasabi à part.'],
    prepTime: 15, cookTime: 15, baseCalories: 340, baseProtein: 12, diet: 'vegan', allergens: ['Gluten', 'Soja'],
    season: 'Été', batchable: false, leftoverFriendly: false, tip: 'Frottez doucement les soba entre les mains sous l’eau froide pour éliminer l’amidon de surface.', storage: 'Conserver sauce et garniture 2 jours; les soba cuites se dégustent le jour même.', emoji: '🥢', palette: ['#A98A68', '#335B5D'],
  }),
  family({
    key: 'kake-udon', title: 'Kake udon garni', nativeTitle: '具入りかけうどん', romanizedTitle: 'gu-iri kake udon',
    description: 'Des udon chauds dans un bouillon dashi-soja clair, avec suffisamment de garniture pour constituer un déjeuner.',
    culturalNote: 'Le kake udon désigne la forme la plus simple du bol chaud. Le foyer l’enrichit volontiers avec ce qui reste dans le bac à légumes.',
    category: 'Udon', mealType: 'lunch', variants: noodleCombinations,
    baseIngredients: [ing('udon précuits', 900, 'g'), ing('dashi de kombu', 1500, 'ml'), ing('sauce soja claire', 55, 'ml'), ing('mirin', 45, 'ml'), ing('cébettes', 3, 'pièces'), ing('gingembre', 16, 'g')],
    steps: ['{{variantAction}}', 'Porter dashi, sauce soja, mirin et gingembre à un frémissement régulier.', 'Ajouter {{variant}} et cuire dans le bouillon jusqu’à cuisson à cœur.', 'Rincer les udon, les plonger 2 minutes dans le bouillon et les séparer délicatement.', 'Répartir les nouilles puis le bouillon et la garniture; parsemer de cébettes.'],
    prepTime: 10, cookTime: 16, baseCalories: 300, baseProtein: 8, diet: 'vegan', allergens: ['Gluten', 'Soja'],
    batchable: false, leftoverFriendly: false, tip: 'Chauffez les bols avec de l’eau bouillante puis videz-les : le bouillon restera chaud à table.', storage: 'Réfrigérer bouillon et garniture 2 jours; garder les udon séparées au plus 24 heures.', emoji: '🍜', palette: ['#DEC99A', '#4D7070'],
  }),
  family({
    key: 'somen-hiyashi', title: 'Sōmen froides garnies', nativeTitle: '具だくさん冷やしそうめん', romanizedTitle: 'gudakusan hiyashi somen',
    description: 'De fines nouilles glacées, une garniture colorée et une sauce men-tsuyu fraîche pour les déjeuners chauds.',
    culturalNote: 'Les sōmen sont un réflexe estival dans de nombreux foyers. Les glaçons servent au rafraîchissement, mais des nouilles bien égouttées évitent de diluer la sauce.',
    category: 'Sōmen', mealType: 'lunch', variants: noodleCombinations,
    baseIngredients: [ing('sōmen sèches', 400, 'g'), ing('dashi de kombu', 420, 'ml'), ing('sauce soja', 75, 'ml'), ing('mirin', 60, 'ml'), ing('concombre', 240, 'g'), ing('gingembre', 20, 'g'), ing('glaçons', 400, 'g')],
    steps: ['{{variantAction}}', 'Cuire {{variant}} séparément jusqu’à cuisson complète puis refroidir rapidement.', 'Faire bouillir dashi, sauce soja et mirin 2 minutes, puis placer la sauce dans un bain glacé.', 'Cuire les sōmen selon le paquet, les rincer et les frictionner sous l’eau froide; bien égoutter.', 'Servir avec la garniture, le concombre en julienne, le gingembre râpé et la sauce à part.'],
    prepTime: 16, cookTime: 12, baseCalories: 300, baseProtein: 8, diet: 'vegan', allergens: ['Gluten', 'Soja'],
    season: 'Été', batchable: false, leftoverFriendly: false, tip: 'Égouttez une minute entière : l’eau retenue par les nouilles affadit rapidement le men-tsuyu.', storage: 'Consommer les nouilles le jour même; sauce et garniture se gardent 2 jours au froid.', emoji: '❄️', palette: ['#C6E1E2', '#397B88'],
  }),
  family({
    key: 'onigirazu', title: 'Onigirazu maison', nativeTitle: '家庭のおにぎらず', romanizedTitle: 'katei no onigirazu',
    description: 'Un carré de riz et garniture enveloppé de nori, plus facile à remplir généreusement qu’un onigiri.',
    culturalNote: 'L’onigirazu est devenu un format populaire pour les repas transportables : il se monte à plat, sans façonner le riz entre les mains.',
    category: 'Onigiri et bentō', mealType: 'lunch', variants: gyozaFillings,
    baseIngredients: [ing('riz japonais cuit', 880, 'g'), ing('nori', 8, 'feuilles'), ing('laitue', 160, 'g'), ing('sauce soja', 30, 'ml'), ing('huile de sésame', 18, 'ml'), ing('carotte', 120, 'g')],
    steps: ['{{variantAction}}', 'Cuire {{variant}} dans l’huile de sésame en l’émiettant; ajouter la sauce soja et réduire à sec.', 'Poser une feuille de nori en losange, étaler une couche carrée de riz puis laitue, carotte râpée et garniture.', 'Couvrir de riz, replier les quatre pointes de nori et emballer serré dans un film ou papier réutilisable.', 'Laisser reposer joint dessous 5 minutes, puis couper avec un couteau humide.'],
    prepTime: 22, cookTime: 12, baseCalories: 385, baseProtein: 8, diet: 'vegan', allergens: ['Soja', 'Gluten', 'Sésame'],
    role: 'Repas complet', bentoSafe: true, batchable: true, tip: 'La garniture doit être froide et presque sèche avant montage pour garder le nori intact.', storage: 'Réfrigérer et consommer sous 12 heures; transporter avec un bloc froid.', emoji: '🍙', palette: ['#E1D2A0', '#293E35'],
  }),
  family({
    key: 'wafu-pasta', title: 'Pâtes wafū', nativeTitle: '和風パスタ', romanizedTitle: 'wafu pasuta',
    description: 'Des spaghetti assaisonnés à la japonaise avec soja, dashi et nori, liés à une garniture de saison.',
    culturalNote: 'Les pâtes wafū illustrent la place durable des adaptations occidentales dans la cuisine domestique japonaise contemporaine.',
    category: 'Pâtes japonaises', mealType: 'lunch', variants: noodleCombinations,
    baseIngredients: [ing('spaghetti secs', 400, 'g'), ing('dashi de kombu', 180, 'ml'), ing('sauce soja', 45, 'ml'), ing('huile neutre', 25, 'ml'), ing('nori', 3, 'feuilles'), ing('ail', 12, 'g')],
    steps: ['{{variantAction}}', 'Cuire les spaghetti une minute de moins que le temps indiqué, en réservant 150 ml d’eau de cuisson.', 'Faire revenir l’ail et {{variant}} dans l’huile jusqu’à cuisson complète.', 'Ajouter dashi, sauce soja, spaghetti et 80 ml d’eau de cuisson; mélanger vivement 2 minutes.', 'Répartir dans les assiettes et couper le nori en fines lanières au-dessus.'],
    prepTime: 12, cookTime: 15, baseCalories: 410, baseProtein: 13, diet: 'vegan', allergens: ['Gluten', 'Soja'],
    style: 'Yōshoku', batchable: false, bentoSafe: true, leftoverFriendly: true, tip: 'Finissez les pâtes dans la sauce afin que l’amidon lie le dashi et la sauce soja.', storage: 'Réfrigérer 2 jours et réchauffer à la poêle avec un trait de dashi.', emoji: '🍝', palette: ['#D9B66F', '#475B43'],
  }),
  family({
    key: 'doria', title: 'Doria au riz', nativeTitle: 'ライスドリア', romanizedTitle: 'raisu doria',
    description: 'Un gratin familial de riz, garniture cuite et sauce blanche légère, couvert de fromage doré.',
    culturalNote: 'La doria est un yoshoku bien intégré aux menus familiaux et aux cafés. Elle permet de recycler du riz froid en plat réconfortant.',
    category: 'Gratins et yoshoku', mealType: 'lunch', variants: everydayProteins,
    baseIngredients: [ing('riz japonais cuit', 760, 'g'), ing('lait', 700, 'ml'), ing('farine', 45, 'g'), ing('beurre', 45, 'g'), ing('fromage râpé', 160, 'g'), ing('oignon', 200, 'g'), ing('huile neutre', 15, 'ml')],
    steps: ['{{variantAction}}', 'Faire revenir oignon et {{variant}} dans l’huile jusqu’à cuisson complète; répartir avec le riz dans un plat à gratin.', 'Faire fondre le beurre, ajouter la farine 1 minute puis verser progressivement le lait en fouettant; épaissir 5 minutes.', 'Napper le riz de sauce blanche et répartir le fromage.', 'Gratiner à 220 °C pendant 12 à 15 minutes, jusqu’à coloration et bouillonnement sur les bords.'],
    prepTime: 18, cookTime: 28, baseCalories: 570, baseProtein: 20, diet: 'vegetarian', allergens: ['Lait', 'Gluten'],
    style: 'Yōshoku', budget: 'Moyen', batchable: true, bentoSafe: true, leftoverFriendly: true, tip: 'Réchauffez légèrement le lait avant de l’ajouter au roux pour une sauce sans grumeaux.', storage: 'Réfrigérer 2 jours ou congeler avant gratinage 1 mois; réchauffer à 180 °C jusqu’à cœur.', emoji: '🧀', palette: ['#E8B65D', '#A95E3E'],
  }),
  family({
    key: 'nikomi-udon', title: 'Udon mijotés', nativeTitle: '煮込みうどん', romanizedTitle: 'nikomi udon',
    description: 'Des udon cuits directement dans un bouillon miso-dashi avec légumes et garniture, servis bien chauds.',
    culturalNote: 'Le nikomi udon est un déjeuner réchauffant que les familles adaptent au miso disponible. Les nouilles épaisses supportent bien la cuisson en bouillon.',
    category: 'Udon', mealType: 'lunch', variants: everydayProteins,
    baseIngredients: [ing('udon précuits', 900, 'g'), ing('dashi de kombu', 1400, 'ml'), ing('miso rouge', 90, 'g'), ing('carotte', 180, 'g'), ing('chou chinois', 280, 'g'), ing('mirin', 40, 'ml')],
    steps: ['{{variantAction}}', 'Porter le dashi et le mirin à frémissement; ajouter carotte, chou et {{variant}}.', 'Cuire 10 à 14 minutes à couvert, jusqu’à ce que la garniture soit cuite à cœur.', 'Délayer le miso dans une louche de bouillon, reverser puis ajouter les udon rincés.', 'Frémir 3 minutes sans forte ébullition et servir dans quatre grands bols.'],
    prepTime: 14, cookTime: 20, baseCalories: 335, baseProtein: 10, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    region: 'Aichi et tout le Japon', style: 'Régional', season: 'Hiver', batchable: false, leftoverFriendly: true, tip: 'Ajoutez le miso en fin de cuisson et gardez un frémissement doux pour préserver son arôme.', storage: 'Conserver le bouillon garni 2 jours et les udon séparément 24 heures.', emoji: '🍜', palette: ['#9E593E', '#4C3430'],
  }),
  family({
    key: 'taco-rice', title: 'Taco rice d’Okinawa', nativeTitle: 'タコライス', romanizedTitle: 'tako raisu',
    description: 'Du riz chaud couvert d’une garniture épicée, laitue, tomate et fromage, adapté aux ingrédients du foyer.',
    culturalNote: 'Né à Okinawa, le taco rice est désormais cuisiné bien au-delà de l’archipel. Son montage séparé plaît aux familles car chacun dose les crudités et le piment.',
    category: 'Riz moderne', mealType: 'lunch', variants: gyozaFillings,
    baseIngredients: [ing('riz japonais cuit', 800, 'g'), ing('laitue', 240, 'g'), ing('tomates', 320, 'g'), ing('fromage râpé', 140, 'g'), ing('ketchup', 70, 'g'), ing('sauce Worcestershire japonaise', 35, 'ml'), ing('poudre de chili douce', 8, 'g'), ing('huile neutre', 20, 'ml')],
    steps: ['{{variantAction}}', 'Cuire {{variant}} dans l’huile en l’émiettant, jusqu’à cuisson complète et évaporation de l’humidité.', 'Ajouter ketchup, sauce Worcestershire et chili; mijoter 4 minutes pour obtenir une garniture épaisse.', 'Émincer la laitue, couper les tomates en dés et répartir le riz chaud dans quatre assiettes.', 'Superposer garniture, fromage, laitue et tomate; servir immédiatement.'],
    prepTime: 16, cookTime: 14, baseCalories: 455, baseProtein: 14, diet: 'vegetarian', allergens: ['Lait', 'Gluten'],
    region: 'Okinawa', style: 'Régional', batchable: true, bentoSafe: false, leftoverFriendly: true, tip: 'Gardez les crudités froides et croquantes jusqu’au montage pour créer le contraste du plat.', storage: 'La garniture cuite se garde 2 jours ou se congèle 1 mois; conserver crudités et riz séparés.', emoji: '🥗', palette: ['#D95B45', '#57934D'],
  }),
  family({
    key: 'soboro-don', title: 'Soboro don', nativeTitle: 'そぼろ丼', romanizedTitle: 'soboro don',
    description: 'Un bol de riz couvert d’une garniture finement émiettée, d’œuf brouillé sec et de légumes verts.',
    culturalNote: 'Le soboro don est apprécié au foyer et en bentō parce que ses éléments se portionnent facilement et restent agréables une fois refroidis.',
    category: 'Donburi', mealType: 'lunch', variants: gyozaFillings,
    baseIngredients: [ing('riz japonais cuit', 800, 'g'), ing('œufs', 5, 'pièces'), ing('haricots verts', 240, 'g'), ing('sauce soja', 40, 'ml'), ing('mirin', 35, 'ml'), ing('sucre', 14, 'g'), ing('gingembre', 16, 'g')],
    steps: ['{{variantAction}}', 'Cuire {{variant}} dans une poêle avec sauce soja, mirin, sucre et gingembre, en émiettant jusqu’à évaporation.', 'Battre les œufs et les cuire à feu doux en remuant avec quatre baguettes pour former de petits grains bien cuits.', 'Blanchir les haricots verts 4 minutes, refroidir puis couper en tronçons.', 'Répartir le riz et disposer côte à côte soboro, œuf et haricots.'],
    prepTime: 16, cookTime: 16, baseCalories: 425, baseProtein: 16, diet: 'vegetarian', allergens: ['Œuf', 'Soja', 'Gluten'],
    bentoSafe: true, batchable: true, leftoverFriendly: true, tip: 'Une petite casserole et plusieurs baguettes donnent au soboro et à l’œuf une texture fine et régulière.', storage: 'Réfrigérer chaque élément 2 jours; refroidir avant de fermer une boîte bentō.', emoji: '🍱', palette: ['#D7A24A', '#56834D'],
  }),
  family({
    key: 'takikomi-gohan', title: 'Takikomi gohan', nativeTitle: '炊き込みご飯', romanizedTitle: 'takikomi gohan',
    description: 'Du riz cuit dans un dashi assaisonné avec légumes de saison, pour un repas complet à la texture parfumée.',
    culturalNote: 'Le takikomi gohan suit les saisons et s’adapte très bien au cuiseur à riz. Les quantités de liquide tiennent compte de l’assaisonnement ajouté.',
    category: 'Riz mélangé', mealType: 'lunch', variants: vegetableMixes,
    baseIngredients: [ing('riz japonais cru', 400, 'g'), ing('dashi de kombu', 520, 'ml'), ing('sauce soja', 40, 'ml'), ing('mirin', 40, 'ml'), ing('aburaage', 120, 'g'), ing('gingembre', 15, 'g')],
    steps: ['Rincer le riz, le faire tremper 20 minutes puis l’égoutter soigneusement.', '{{variantAction}}', 'Mettre riz, dashi, sauce soja, mirin et gingembre dans la cuve; poser l’aburaage et les éléments fermes de {{variant}} dessus sans mélanger.', 'Lancer une cuisson normale; ajouter les feuilles tendres blanchies après cuisson, puis laisser étuver 10 minutes.', 'Mélanger du fond vers le haut avec une spatule humide et servir.'],
    prepTime: 15, cookTime: 45, baseCalories: 375, baseProtein: 9, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    bentoSafe: true, batchable: true, leftoverFriendly: true, tip: 'Ne mélangez pas les garnitures au riz avant cuisson : elles gêneraient la circulation de la chaleur.', storage: 'Réfrigérer 2 jours ou congeler en portions 1 mois dès refroidissement.', emoji: '🍚', palette: ['#B88956', '#5B6745'],
  }),
  family({
    key: 'hiyashi-chuka', title: 'Hiyashi chūka', nativeTitle: '冷やし中華', romanizedTitle: 'hiyashi chuka',
    description: 'Des nouilles ramen froides couvertes de bandes colorées et d’une sauce aigre-douce au sésame.',
    culturalNote: 'Le hiyashi chūka annonce l’été dans les foyers et les commerces. À la maison, les garnitures sont alignées pour que chacun mélange son bol à table.',
    category: 'Ramen froid', mealType: 'lunch', variants: noodleCombinations,
    baseIngredients: [ing('nouilles ramen fraîches', 600, 'g'), ing('œufs', 4, 'pièces'), ing('concombre', 280, 'g'), ing('tomates', 300, 'g'), ing('sauce soja', 70, 'ml'), ing('vinaigre de riz', 70, 'ml'), ing('huile de sésame', 25, 'ml'), ing('sucre', 24, 'g')],
    steps: ['{{variantAction}}', 'Cuire {{variant}} à cœur puis refroidir; cuire les œufs en omelettes fines et les tailler en rubans.', 'Mélanger sauce soja, vinaigre, huile de sésame et sucre; placer au froid.', 'Cuire les nouilles, les rincer jusqu’à complet refroidissement et les essorer soigneusement.', 'Répartir les nouilles, aligner garniture, œuf, concombre et tomate, puis napper de sauce.'],
    prepTime: 20, cookTime: 14, baseCalories: 410, baseProtein: 16, diet: 'vegetarian', allergens: ['Gluten', 'Œuf', 'Soja', 'Sésame'],
    style: 'Chūka japonais', season: 'Été', batchable: false, leftoverFriendly: false, tip: 'Essorez les nouilles comme une salade : une eau résiduelle trop abondante dilue toute la sauce.', storage: 'Consommer les nouilles le jour même; sauce et garnitures cuites se gardent 24 heures au froid.', emoji: '🥗', palette: ['#E3B740', '#3F8B73'],
  }),
  family({
    key: 'rice-burger', title: 'Burger de riz', nativeTitle: 'ライスバーガー', romanizedTitle: 'raisu baga',
    description: 'Deux galettes de riz poêlées entourent une garniture cuite et des légumes croquants, pour un déjeuner à manger avec les mains.',
    culturalNote: 'Le rice burger est une création moderne devenue familière. La cuisine maison permet d’utiliser un riz légèrement collant et une garniture moins sucrée.',
    category: 'Riz moderne', mealType: 'lunch', variants: gyozaFillings,
    baseIngredients: [ing('riz japonais cuit tiède', 1000, 'g'), ing('sauce soja', 40, 'ml'), ing('fécule de pomme de terre', 25, 'g'), ing('huile neutre', 25, 'ml'), ing('laitue', 160, 'g'), ing('carotte', 140, 'g')],
    steps: ['{{variantAction}}', 'Cuire {{variant}} à la poêle jusqu’à cuisson complète et absence de jus, puis former quatre galettes.', 'Mélanger le riz à la fécule, former huit disques serrés et les dorer dans l’huile 3 minutes par face.', 'Badigeonner les disques de sauce soja et cuire encore 30 secondes; assaisonner la carotte râpée.', 'Monter chaque burger avec disque de riz, laitue, garniture, carotte et second disque.'],
    prepTime: 22, cookTime: 18, baseCalories: 420, baseProtein: 8, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    style: 'Moderne', bentoSafe: true, batchable: true, leftoverFriendly: true, tip: 'Pressez les disques dans un cercle humide pour qu’ils restent solides sans devenir compacts.', storage: 'Réfrigérer composants séparés 24 heures; monter après réchauffage des galettes de riz.', emoji: '🍔', palette: ['#C5894E', '#4B7848'],
  }),
  family({
    key: 'soup-curry', title: 'Soup curry', nativeTitle: 'スープカレー', romanizedTitle: 'supu kare',
    description: 'Un curry fluide et épicé servi avec riz, gros légumes et une garniture cuite dans le bouillon.',
    culturalNote: 'Popularisé à Sapporo, le soup curry est aujourd’hui préparé à la maison avec des mélanges d’épices prêts à l’emploi ou un curry en poudre.',
    category: 'Curry', mealType: 'lunch', variants: everydayProteins,
    baseIngredients: [ing('riz japonais cuit', 720, 'g'), ing('dashi de kombu', 1100, 'ml'), ing('oignon', 240, 'g'), ing('carotte', 240, 'g'), ing('courge kabocha', 320, 'g'), ing('poudre de curry', 22, 'g'), ing('tomates concassées', 240, 'g'), ing('huile neutre', 20, 'ml')],
    steps: ['{{variantAction}}', 'Faire revenir oignon et curry dans l’huile 4 minutes; ajouter tomate, dashi, carotte et kabocha.', 'Ajouter {{variant}}, couvrir et laisser frémir 18 à 25 minutes jusqu’à cuisson complète.', 'Découvrir, rectifier le sel et vérifier que le bouillon reste fluide plutôt qu’épais.', 'Servir le curry en bols profonds avec le riz dans une assiette séparée.'],
    prepTime: 18, cookTime: 30, baseCalories: 420, baseProtein: 8, diet: 'vegan',
    region: 'Hokkaidō', style: 'Régional', budget: 'Moyen', batchable: true, leftoverFriendly: true, tip: 'Faites revenir les épices avant d’ajouter le liquide pour développer leur parfum sans épaissir la soupe.', storage: 'Réfrigérer 2 jours ou congeler 1 mois sans le riz; porter à ébullition au réchauffage.', emoji: '🍛', palette: ['#C65E32', '#78462E'],
  }),
]

const dinnerFamilies: FamilySpec[] = [
  family({
    key: 'yosenabe', title: 'Yosenabe familial', nativeTitle: '家庭の寄せ鍋', romanizedTitle: 'katei no yosenabe',
    description: 'Une marmite partagée de chou chinois, tofu, champignons et garniture, cuite à table dans un bouillon léger.',
    culturalNote: 'Le yosenabe signifie littéralement que l’on rassemble divers ingrédients. C’est un dîner d’hiver souple, adapté au nombre de convives et au réfrigérateur.',
    category: 'Nabe et marmites', mealType: 'dinner', variants: everydayProteins,
    baseIngredients: [ing('chou chinois', 600, 'g'), ing('tofu ferme', 400, 'g'), ing('shimeji', 240, 'g'), ing('poireau japonais', 240, 'g'), ing('dashi de kombu', 1600, 'ml'), ing('sauce soja', 50, 'ml'), ing('mirin', 45, 'ml'), ing('riz japonais cuit', 600, 'g')],
    steps: ['{{variantAction}}', 'Couper chou, tofu, shimeji et poireau en bouchées et les ranger par groupes dans une marmite.', 'Verser dashi, sauce soja et mirin, porter à frémissement puis ajouter {{variant}}.', 'Couvrir et cuire 10 à 16 minutes, jusqu’à cuisson à cœur, en écumant si nécessaire.', 'Poser la marmite sur un réchaud sûr ou servir en bols avec le riz chaud.'],
    prepTime: 20, cookTime: 20, baseCalories: 300, baseProtein: 14, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    season: 'Hiver', batchable: true, bentoSafe: false, leftoverFriendly: true, familyScore: 4.9, tip: 'Placez les ingrédients fermes au fond et les feuilles sur le dessus pour une cuisson simultanée.', storage: 'Réfrigérer le bouillon et les éléments cuits 24 heures; faire bouillir avant de resservir.', emoji: '🍲', palette: ['#B55A3E', '#59443C'],
  }),
  family({
    key: 'chikuzenni', title: 'Chikuzen-ni du foyer', nativeTitle: '家庭の筑前煮', romanizedTitle: 'katei no chikuzen-ni',
    description: 'Du poulet et des légumes racines saisis puis mijotés dans un dashi sucré-salé, servis avec du riz.',
    culturalNote: 'Le chikuzen-ni est une préparation familière de Kyūshū devenue nationale. Il se prête au batch cooking car les légumes s’imprègnent en refroidissant.',
    category: 'Nimono', mealType: 'dinner', variants: vegetableMixes,
    baseIngredients: [ing('haut de cuisse de poulet', 440, 'g'), ing('riz japonais cuit', 680, 'g'), ing('dashi de kombu', 600, 'ml'), ing('sauce soja', 55, 'ml'), ing('mirin', 50, 'ml'), ing('sucre', 18, 'g'), ing('konnyaku', 240, 'g'), ing('huile neutre', 20, 'ml')],
    steps: ['{{variantAction}}', 'Couper le poulet et le konnyaku blanchi en bouchées; saisir le poulet dans l’huile 4 minutes.', 'Ajouter konnyaku et {{variant}}, faire revenir 3 minutes puis verser dashi, sucre et mirin.', 'Couvrir d’un papier cuisson percé et mijoter 18 minutes; ajouter la sauce soja à mi-cuisson.', 'Retirer le couvercle, réduire le jus 4 minutes en retournant les ingrédients et servir avec le riz.'],
    prepTime: 20, cookTime: 30, baseCalories: 430, baseProtein: 23, diet: 'omnivore', allergens: ['Soja', 'Gluten'],
    region: 'Kyūshū et tout le Japon', style: 'Régional', bentoSafe: true, batchable: true, leftoverFriendly: true, tip: 'Ajoutez la sauce soja après le sucre et le mirin afin que les légumes s’attendrissent correctement.', storage: 'Réfrigérer 3 jours ou congeler 1 mois sans le konnyaku, dont la texture change.', emoji: '🥕', palette: ['#B8703F', '#5A513C'],
  }),
  family({
    key: 'teriyaki-tsukune', title: 'Galettes teriyaki', nativeTitle: '照り焼きつくね', romanizedTitle: 'teriyaki tsukune',
    description: 'Des galettes moelleuses de garniture hachée, poêlées puis laquées au soja et au mirin, avec riz et chou.',
    culturalNote: 'La sauce teriyaki est un assaisonnement domestique fondé sur la réduction, non une sauce épaisse versée telle quelle. Elle convient bien aux galettes faciles à portionner.',
    category: 'Poêlées et grillades', mealType: 'dinner', variants: gyozaFillings,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('chou finement émincé', 320, 'g'), ing('fécule de pomme de terre', 28, 'g'), ing('sauce soja', 50, 'ml'), ing('mirin', 50, 'ml'), ing('sucre', 18, 'g'), ing('huile neutre', 22, 'ml')],
    steps: ['{{variantAction}}', 'Incorporer la fécule à {{variant}} et former huit galettes de taille égale avec les mains humides.', 'Dorer les galettes dans l’huile 4 minutes, les retourner, couvrir et cuire 5 minutes à cœur.', 'Retirer l’excès de gras, ajouter sauce soja, mirin et sucre; retourner les galettes jusqu’à laque brillante.', 'Servir deux galettes par personne avec riz et chou cru.'],
    prepTime: 18, cookTime: 16, baseCalories: 370, baseProtein: 8, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    bentoSafe: true, batchable: true, leftoverFriendly: true, tip: 'Réduisez la laque à feu moyen et retirez la poêle dès qu’elle nappe : le sucre brûle rapidement.', storage: 'Réfrigérer 2 jours ou congeler les galettes cuites non saucées 1 mois.', emoji: '🍢', palette: ['#A95C38', '#48372F'],
  }),
  family({
    key: 'shogayaki-patties', title: 'Poêlée au gingembre shōgayaki', nativeTitle: '生姜焼きおかず', romanizedTitle: 'shogayaki okazu',
    description: 'Une garniture façonnée en petites galettes, saisie avec beaucoup de gingembre et servie avec chou et riz.',
    culturalNote: 'Le shōgayaki au porc est un classique familial; cette base gingembre-soja se décline aussi à la maison avec des farces de poisson, volaille ou tofu.',
    category: 'Poêlées et grillades', mealType: 'dinner', variants: gyozaFillings,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('chou blanc', 360, 'g'), ing('gingembre frais', 40, 'g'), ing('sauce soja', 50, 'ml'), ing('mirin', 40, 'ml'), ing('oignon râpé', 120, 'g'), ing('huile neutre', 22, 'ml')],
    steps: ['{{variantAction}}', 'Façonner {{variant}} en huit galettes plates et émincer très finement le chou.', 'Dorer les galettes dans l’huile 4 minutes par face et vérifier leur cuisson à cœur.', 'Ajouter gingembre et oignon râpés, sauce soja et mirin; réduire 2 minutes en nappant les galettes.', 'Servir immédiatement avec le riz et le chou croquant.'],
    prepTime: 18, cookTime: 15, baseCalories: 350, baseProtein: 8, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    bentoSafe: true, batchable: true, leftoverFriendly: true, tip: 'Ajoutez le gingembre en fin de cuisson pour garder sa fraîcheur tout en cuisant son piquant brut.', storage: 'Réfrigérer 2 jours; pour un bentō, refroidir galettes et riz avant fermeture.', emoji: '🍳', palette: ['#BF7048', '#5B4635'],
  }),
  family({
    key: 'hoiru-yaki', title: 'Poisson en papillote hoiru-yaki', nativeTitle: '魚のホイル焼き', romanizedTitle: 'sakana no hoiru-yaki',
    description: 'Un poisson et des légumes cuits dans une papillote d’aluminium ou de papier, avec miso et agrume.',
    culturalNote: 'Le hoiru-yaki est populaire au foyer car il limite odeurs, matières grasses et vaisselle. Le sachet est ouvert à table pour garder les sucs.',
    category: 'Poissons et papillotes', mealType: 'dinner', variants: seafoodCuts,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('oignon', 240, 'g'), ing('shimeji', 240, 'g'), ing('carotte', 160, 'g'), ing('miso blond', 55, 'g'), ing('mirin', 40, 'ml'), ing('citron', 1, 'pièce'), ing('huile neutre', 12, 'ml')],
    steps: ['{{variantAction}}', 'Préchauffer le four à 210 °C; mélanger miso et mirin et découper quatre grandes feuilles de papier cuisson.', 'Répartir oignon, carotte et shimeji, poser {{main}} puis badigeonner de sauce miso.', 'Fermer hermétiquement les papillotes, les poser sur une plaque et cuire 12 à 18 minutes selon l’épaisseur.', 'Ouvrir prudemment, vérifier la cuisson et servir avec citron et riz.'],
    prepTime: 18, cookTime: 18, baseCalories: 330, baseProtein: 8, diet: 'vegan', allergens: ['Soja'],
    budget: 'Moyen', batchable: false, bentoSafe: true, leftoverFriendly: true, tip: 'Laissez un petit volume d’air dans la papillote pour que la vapeur circule autour du poisson.', storage: 'Réfrigérer le poisson cuit dans sa papillote 24 heures et réchauffer au four.', emoji: '🐟', palette: ['#B8C6BE', '#54706B'],
  }),
  family({
    key: 'shioyaki-teishoku', title: 'Poisson shioyaki et riz', nativeTitle: '魚の塩焼き定食', romanizedTitle: 'sakana no shioyaki teishoku',
    description: 'Un poisson salé puis grillé, accompagné de riz, daikon râpé et légumes vinaigrés.',
    culturalNote: 'La cuisson shioyaki met le poisson au premier plan. Saler en avance extrait l’humidité et améliore la tenue de la peau sous le gril domestique.',
    category: 'Poissons et plateaux', mealType: 'dinner', variants: seafoodCuts,
    baseIngredients: [ing('riz japonais cuit', 720, 'g'), ing('sel fin', 7, 'g'), ing('radis daikon', 300, 'g'), ing('concombre', 240, 'g'), ing('vinaigre de riz', 35, 'ml'), ing('sauce soja', 25, 'ml'), ing('citron', 1, 'pièce')],
    steps: ['{{variantAction}}', 'Saler {{main}} sur les deux faces, laisser reposer 15 minutes puis éponger soigneusement.', 'Préchauffer le gril à 230 °C et griller le poisson 6 à 12 minutes, peau vers la source de chaleur.', 'Râper le daikon; émincer le concombre et l’assaisonner de vinaigre.', 'Servir le poisson avec riz, daikon, concombre, citron et quelques gouttes de sauce soja.'],
    prepTime: 18, cookTime: 12, baseCalories: 320, baseProtein: 8, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    budget: 'Moyen', batchable: false, bentoSafe: true, leftoverFriendly: false, tip: 'Placez les parties les plus épaisses du poisson vers la zone la plus chaude du gril.', storage: 'Réfrigérer les restes de poisson 24 heures; servir froid en bentō ou réchauffer une seule fois.', emoji: '🐟', palette: ['#AFC4C9', '#345A64'],
  }),
  family({
    key: 'tatsuta-age-sakana', title: 'Poisson tatsuta-age', nativeTitle: '魚の竜田揚げ', romanizedTitle: 'sakana no tatsuta-age',
    description: 'Des morceaux de poisson marinés au gingembre et soja, poudrés de fécule puis dorés avec peu d’huile.',
    culturalNote: 'La technique tatsuta-age s’emploie à la maison pour le poulet comme pour le poisson. La fécule donne une croûte légère qui tient aussi dans un bentō.',
    category: 'Poissons et fritures', mealType: 'dinner', variants: seafoodCuts,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('sauce soja', 50, 'ml'), ing('mirin', 35, 'ml'), ing('gingembre', 24, 'g'), ing('fécule de pomme de terre', 100, 'g'), ing('huile neutre', 160, 'ml'), ing('chou blanc', 320, 'g'), ing('citron', 1, 'pièce')],
    steps: ['{{variantAction}}', 'Couper {{main}} en bouchées, mélanger avec sauce soja, mirin et gingembre râpé; mariner 12 minutes.', 'Égoutter, poudrer uniformément de fécule et secouer l’excédent.', 'Chauffer 1 cm d’huile à 175 °C et frire en plusieurs fois 3 à 5 minutes, jusqu’à cuisson à cœur.', 'Égoutter sur une grille et servir avec riz, chou émincé et citron.'],
    prepTime: 22, cookTime: 16, baseCalories: 435, baseProtein: 8, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    budget: 'Moyen', bentoSafe: true, batchable: true, leftoverFriendly: true, tip: 'Égouttez sur une grille plutôt que sur du papier afin que le dessous reste croustillant.', storage: 'Réfrigérer 2 jours; réchauffer 8 minutes à 190 °C. Ne pas réutiliser l’huile de friture sans la filtrer.', emoji: '🍤', palette: ['#C77A38', '#60422F'],
  }),
  family({
    key: 'hambagu', title: 'Hambāgu familial', nativeTitle: '家庭のハンバーグ', romanizedTitle: 'katei no hanbagu',
    description: 'Une épaisse galette hachée à la japonaise, poêlée à couvert et nappée d’une sauce brune rapide, avec riz et légumes.',
    culturalNote: 'Le hambāgu est un yoshoku très présent dans les repas familiaux. La version maison incorpore souvent oignon et chapelure pour rester moelleuse.',
    category: 'Viandes et yoshoku', mealType: 'dinner', variants: gyozaFillings,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('oignon', 220, 'g'), ing('chapelure panko', 70, 'g'), ing('lait', 80, 'ml'), ing('ketchup', 70, 'g'), ing('sauce Worcestershire japonaise', 45, 'ml'), ing('huile neutre', 22, 'ml'), ing('brocoli', 280, 'g')],
    steps: ['{{variantAction}}', 'Faire fondre l’oignon haché 5 minutes puis refroidir; imbiber le panko de lait et incorporer les deux à {{variant}}.', 'Former quatre steaks, chasser l’air entre les paumes et creuser légèrement leur centre.', 'Dorer 3 minutes par face dans l’huile, ajouter 60 ml d’eau, couvrir et cuire 7 minutes à cœur.', 'Réserver les steaks, réduire ketchup et Worcestershire dans la poêle, puis servir avec riz et brocoli blanchi.'],
    prepTime: 22, cookTime: 20, baseCalories: 455, baseProtein: 13, diet: 'vegetarian', allergens: ['Gluten', 'Lait'],
    style: 'Yōshoku', bentoSafe: true, batchable: true, leftoverFriendly: true, familyScore: 4.9, tip: 'Chassez l’air des steaks avant cuisson pour éviter qu’ils ne se fissurent et perdent leur jus.', storage: 'Réfrigérer 2 jours ou congeler les steaks cuits sans sauce 1 mois.', emoji: '🍽️', palette: ['#8C5138', '#4D5B3B'],
  }),
  family({
    key: 'mabo-tofu', title: 'Mābō dōfu japonais', nativeTitle: '麻婆豆腐', romanizedTitle: 'mabo dofu',
    description: 'Du tofu soyeux dans une sauce hachée douce au miso et au gingembre, servi avec du riz.',
    culturalNote: 'Le mābō dōfu japonais est souvent moins pimenté que son modèle sichuanais. Les foyers ajustent facilement le tōbanjan pour les enfants.',
    category: 'Chūka japonais', mealType: 'dinner', variants: gyozaFillings,
    baseIngredients: [ing('riz japonais cuit', 720, 'g'), ing('tofu soyeux', 700, 'g'), ing('dashi de kombu', 450, 'ml'), ing('miso rouge', 55, 'g'), ing('tōbanjan', 15, 'g'), ing('sauce soja', 35, 'ml'), ing('gingembre', 24, 'g'), ing('fécule de pomme de terre', 18, 'g'), ing('huile de sésame', 18, 'ml')],
    steps: ['{{variantAction}}', 'Faire revenir gingembre et {{variant}} dans l’huile de sésame jusqu’à cuisson complète.', 'Ajouter dashi, miso, tōbanjan et sauce soja; frémir 4 minutes puis glisser le tofu en cubes.', 'Cuire 3 minutes sans écraser le tofu; ajouter la fécule délayée dans 40 ml d’eau et épaissir.', 'Servir très chaud sur ou à côté du riz.'],
    prepTime: 15, cookTime: 15, baseCalories: 400, baseProtein: 16, diet: 'vegan', allergens: ['Soja', 'Gluten', 'Sésame'],
    style: 'Chūka japonais', batchable: true, bentoSafe: true, leftoverFriendly: true, tip: 'Secouez la casserole au lieu de remuer après l’ajout du tofu pour garder les cubes entiers.', storage: 'Réfrigérer 2 jours; réchauffer doucement jusqu’à frémissement. Ne pas congeler le tofu soyeux.', emoji: '🌶️', palette: ['#C84F36', '#793128'],
  }),
  family({
    key: 'nikujaga', title: 'Nikujaga aux légumes de saison', nativeTitle: '季節野菜の肉じゃが', romanizedTitle: 'kisetsu yasai no nikujaga',
    description: 'Du bœuf, des pommes de terre et une variation de légumes mijotés dans un bouillon soja-mirin, avec riz.',
    culturalNote: 'Le nikujaga est souvent cité comme goût du foyer. Les proportions et le choix entre bœuf et porc varient selon les régions et les familles.',
    category: 'Nimono', mealType: 'dinner', variants: vegetableMixes,
    baseIngredients: [ing('bœuf finement tranché', 400, 'g'), ing('pommes de terre', 600, 'g'), ing('riz japonais cuit', 680, 'g'), ing('dashi de kombu', 650, 'ml'), ing('sauce soja', 55, 'ml'), ing('mirin', 50, 'ml'), ing('sucre', 20, 'g'), ing('huile neutre', 18, 'ml')],
    steps: ['{{variantAction}}', 'Peler et couper les pommes de terre en gros morceaux; faire revenir le bœuf dans l’huile 2 minutes.', 'Ajouter pommes de terre et {{variant}}, puis dashi, sucre et mirin; porter à frémissement.', 'Couvrir d’un papier cuisson percé et mijoter 18 minutes; ajouter la sauce soja après 8 minutes.', 'Découvrir, réduire le jus 4 minutes et laisser reposer 5 minutes avant de servir avec le riz.'],
    prepTime: 20, cookTime: 30, baseCalories: 500, baseProtein: 24, diet: 'omnivore', allergens: ['Soja', 'Gluten'],
    batchable: true, bentoSafe: true, leftoverFriendly: true, familyScore: 4.9, tip: 'Laissez reposer hors du feu : les pommes de terre absorbent le bouillon sans se défaire.', storage: 'Réfrigérer 3 jours; réchauffer doucement pour ne pas briser les pommes de terre.', emoji: '🥔', palette: ['#B98149', '#5D4938'],
  }),
  family({
    key: 'chanchan-yaki', title: 'Chanchan-yaki', nativeTitle: 'ちゃんちゃん焼き', romanizedTitle: 'chanchan-yaki',
    description: 'Du poisson cuit sur un lit de chou et de légumes, couvert d’une sauce miso, dans une grande poêle familiale.',
    culturalNote: 'Associé à Hokkaidō et traditionnellement au saumon, le chanchan-yaki se décline au foyer avec les poissons disponibles et se pose au centre de la table.',
    category: 'Poissons et poêlées', mealType: 'dinner', variants: seafoodCuts,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('chou', 520, 'g'), ing('oignon', 240, 'g'), ing('carotte', 160, 'g'), ing('miso blond', 70, 'g'), ing('mirin', 45, 'ml'), ing('beurre', 35, 'g'), ing('maïs', 160, 'g')],
    steps: ['{{variantAction}}', 'Mélanger miso et mirin; émincer chou, oignon et carotte.', 'Faire fondre la moitié du beurre, poser les légumes puis {{main}} et napper de sauce miso.', 'Couvrir et cuire à feu moyen-doux 12 à 18 minutes, jusqu’à ce que le poisson se détache et que les légumes soient tendres.', 'Ajouter maïs et reste de beurre, mélanger grossièrement à table et servir avec le riz.'],
    prepTime: 18, cookTime: 20, baseCalories: 390, baseProtein: 9, diet: 'vegetarian', allergens: ['Soja', 'Lait'],
    region: 'Hokkaidō', style: 'Régional', budget: 'Moyen', batchable: false, bentoSafe: true, leftoverFriendly: true, tip: 'Gardez le feu modéré : la vapeur cuit le poisson pendant que le miso caramélise doucement au fond.', storage: 'Réfrigérer 24 heures; réchauffer couvert à feu doux et ne pas recongeler.', emoji: '🐟', palette: ['#C87A3D', '#526044'],
  }),
  family({
    key: 'sukiyaki-fu', title: 'Sukiyaki quotidien', nativeTitle: '普段のすき焼き風', romanizedTitle: 'fudan no sukiyaki-fu',
    description: 'Une poêlée-mijotée sucrée-salée de tofu, shirataki, chou et garniture, servie avec du riz sans appareil spécial.',
    culturalNote: 'Le sukiyaki peut être festif, mais son assaisonnement warishita inspire aussi des versions ordinaires, moins riches et préparées dans une sauteuse.',
    category: 'Nabe et marmites', mealType: 'dinner', variants: everydayProteins,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('tofu ferme', 400, 'g'), ing('shirataki', 320, 'g'), ing('chou chinois', 500, 'g'), ing('poireau japonais', 240, 'g'), ing('sauce soja', 80, 'ml'), ing('mirin', 80, 'ml'), ing('sucre', 28, 'g'), ing('dashi de kombu', 400, 'ml')],
    steps: ['{{variantAction}}', 'Blanchir les shirataki 3 minutes; couper tofu, chou et poireau en grosses bouchées.', 'Porter sauce soja, mirin, sucre et dashi à frémissement dans une grande sauteuse.', 'Ranger les légumes, tofu, shirataki et {{variant}} par zones; couvrir et cuire 10 à 15 minutes à cœur.', 'Servir directement de la sauteuse avec le riz, en ajoutant un peu de dashi si la sauce réduit trop.'],
    prepTime: 20, cookTime: 18, baseCalories: 370, baseProtein: 16, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    budget: 'Moyen', season: 'Hiver', batchable: true, bentoSafe: false, leftoverFriendly: true, tip: 'Éloignez les shirataki de la protéine au départ : leur eau alcaline peut raffermir sa surface.', storage: 'Réfrigérer 24 heures et faire bouillir avant de resservir; retirer les shirataki avant congélation.', emoji: '🍲', palette: ['#934E39', '#4A3935'],
  }),
  family({
    key: 'oden', title: 'Oden familial', nativeTitle: '家庭のおでん', romanizedTitle: 'katei no oden',
    description: 'Des ingrédients variés longuement imprégnés d’un bouillon clair au soja et au mirin, servis avec du riz.',
    culturalNote: 'L’oden est un dîner d’hiver que beaucoup de foyers préparent en quantité. Les assortiments vendus au supermarché rendent sa composition très variable.',
    category: 'Nabe et marmites', mealType: 'dinner', variants: odenSets,
    baseIngredients: [ing('riz japonais cuit', 640, 'g'), ing('dashi de kombu', 1500, 'ml'), ing('sauce soja claire', 55, 'ml'), ing('mirin', 55, 'ml'), ing('sucre', 12, 'g'), ing('moutarde karashi', 16, 'g'), ing('cébettes', 3, 'pièces')],
    steps: ['{{variantAction}}', 'Porter dashi, sauce soja, mirin et sucre à frémissement dans une marmite large.', 'Ajouter d’abord les éléments fermes de {{variant}} et mijoter 15 minutes à découvert.', 'Ajouter les éléments tendres, poser un papier cuisson percé et cuire encore 25 minutes à très faible frémissement.', 'Couper le feu 10 minutes, réchauffer doucement puis servir avec riz, karashi et cébettes.'],
    prepTime: 20, cookTime: 50, baseCalories: 300, baseProtein: 7, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    season: 'Hiver', batchable: true, bentoSafe: false, leftoverFriendly: true, tip: 'Un repos suivi d’un réchauffage imprègne mieux les ingrédients qu’une ébullition prolongée.', storage: 'Réfrigérer 2 jours dans le bouillon et faire bouillir chaque jour; ne pas laisser la marmite à température ambiante.', emoji: '🍢', palette: ['#B17C4B', '#624C3D'],
  }),
  family({
    key: 'gyoza', title: 'Gyōza poêlés maison', nativeTitle: '手作り焼き餃子', romanizedTitle: 'tezukuri yaki gyoza',
    description: 'Des raviolis japonais à fond croustillant et dessus cuit à la vapeur, servis avec riz et salade de chou.',
    culturalNote: 'Les gyōza sont un chūka japonais courant au dîner. Les familles peuvent les plier ensemble puis congeler le surplus cru sur un plateau.',
    category: 'Raviolis', mealType: 'dinner', variants: gyozaFillings,
    baseIngredients: [ing('feuilles de gyōza', 40, 'pièces'), ing('riz japonais cuit', 600, 'g'), ing('chou blanc', 320, 'g'), ing('sauce soja', 45, 'ml'), ing('vinaigre de riz', 45, 'ml'), ing('huile de sésame', 18, 'ml'), ing('huile neutre', 25, 'ml'), ing('eau', 240, 'ml')],
    steps: ['{{variantAction}}', 'Déposer 15 g de {{variant}} au centre de chaque feuille, humidifier le bord et plisser pour fermer.', 'Chauffer l’huile dans deux poêles, ranger les gyōza et dorer leur base 2 minutes.', 'Verser l’eau, couvrir aussitôt et cuire vapeur 5 minutes; découvrir et laisser l’eau s’évaporer jusqu’au croustillant.', 'Servir avec riz, chou émincé et un mélange de sauce soja, vinaigre et huile de sésame.'],
    prepTime: 35, cookTime: 14, baseCalories: 430, baseProtein: 10, diet: 'vegan', allergens: ['Gluten', 'Soja', 'Sésame'],
    style: 'Chūka japonais', difficulty: 'Intermédiaire', bentoSafe: true, batchable: true, leftoverFriendly: true, familyScore: 4.9, tip: 'Ne surchargez pas les feuilles : une fermeture sèche et nette empêche la farce de fuir.', storage: 'Réfrigérer les gyōza cuits 2 jours ou congeler les crus à plat puis en sachet 1 mois.', emoji: '🥟', palette: ['#D8A85F', '#5D4A35'],
  }),
  family({
    key: 'okonomiyaki', title: 'Okonomiyaki du foyer', nativeTitle: '家庭のお好み焼き', romanizedTitle: 'katei no okonomiyaki',
    description: 'Une épaisse galette de chou et garniture liée au dashi, cuite à la poêle et nappée de sauce.',
    culturalNote: 'Okonomiyaki signifie que l’on grille ce que l’on aime. Au foyer, la version à la poêle est une excellente façon d’utiliser de petits restes.',
    category: 'Galettes', mealType: 'dinner', variants: gyozaFillings,
    baseIngredients: [ing('chou blanc', 720, 'g'), ing('farine', 240, 'g'), ing('œufs', 4, 'pièces'), ing('dashi de kombu', 300, 'ml'), ing('nagaimo râpé', 160, 'g'), ing('sauce okonomiyaki', 100, 'ml'), ing('mayonnaise japonaise', 70, 'g'), ing('aonori', 8, 'g'), ing('huile neutre', 25, 'ml')],
    steps: ['{{variantAction}}', 'Mélanger farine, œufs, dashi et nagaimo sans trop travailler, puis incorporer chou et {{variant}}.', 'Chauffer l’huile dans deux poêles et former quatre galettes épaisses.', 'Cuire 6 minutes à feu moyen, retourner avec deux spatules, couvrir et cuire encore 6 minutes à cœur.', 'Napper de sauce et mayonnaise, parsemer d’aonori et servir chaud.'],
    prepTime: 22, cookTime: 16, baseCalories: 470, baseProtein: 16, diet: 'vegetarian', allergens: ['Gluten', 'Œuf'],
    region: 'Kansai et tout le Japon', style: 'Régional', batchable: true, bentoSafe: true, leftoverFriendly: true, tip: 'Ne pressez jamais la galette avec la spatule : la vapeur intérieure lui donne son moelleux.', storage: 'Réfrigérer 2 jours ou congeler sans sauce 1 mois; réchauffer à la poêle couverte.', emoji: '🥞', palette: ['#B7643C', '#3F5B3F'],
  }),
  family({
    key: 'tonjiru-teishoku', title: 'Tonjiru et riz', nativeTitle: '豚汁定食', romanizedTitle: 'tonjiru teishoku',
    description: 'Une soupe miso très garnie au porc et aux légumes, assez copieuse pour constituer le centre du dîner avec du riz.',
    culturalNote: 'Le tonjiru transforme la soupe miso en plat nourrissant. Les légumes racines changent selon la saison et chaque famille a sa coupe préférée.',
    category: 'Soupes et repas complets', mealType: 'dinner', variants: vegetableMixes,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('fines tranches de porc', 360, 'g'), ing('dashi de kombu', 1400, 'ml'), ing('miso', 100, 'g'), ing('gobo', 180, 'g'), ing('konnyaku', 240, 'g'), ing('gingembre', 18, 'g'), ing('huile de sésame', 15, 'ml')],
    steps: ['{{variantAction}}', 'Tailler le gobo en copeaux, blanchir le konnyaku et couper le porc en bandes.', 'Faire revenir porc, gobo, konnyaku et {{variant}} dans l’huile de sésame 5 minutes.', 'Ajouter le dashi et le gingembre, écumer puis mijoter 18 minutes à couvert.', 'Délayer le miso hors du feu et servir la soupe avec le riz.'],
    prepTime: 20, cookTime: 26, baseCalories: 430, baseProtein: 21, diet: 'omnivore', allergens: ['Soja', 'Sésame'],
    season: 'Hiver', batchable: true, bentoSafe: false, leftoverFriendly: true, tip: 'Faire revenir les ingrédients avant le dashi donne au tonjiru une profondeur différente d’une simple soupe miso.', storage: 'Réfrigérer 2 jours; réchauffer sans forte ébullition après ajout du miso.', emoji: '🍲', palette: ['#B9683F', '#62503F'],
  }),
  family({
    key: 'nanbanzuke', title: 'Poisson nanbanzuke', nativeTitle: '魚の南蛮漬け', romanizedTitle: 'sakana no nanbanzuke',
    description: 'Du poisson légèrement fariné et poêlé, mariné à chaud avec oignon et carotte dans un vinaigre doux.',
    culturalNote: 'Le nanbanzuke est apprécié comme préparation à l’avance : le poisson absorbe la marinade en refroidissant et se sert à température fraîche.',
    category: 'Poissons marinés', mealType: 'dinner', variants: seafoodCuts,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('oignon', 280, 'g'), ing('carotte', 180, 'g'), ing('vinaigre de riz', 110, 'ml'), ing('sauce soja', 55, 'ml'), ing('sucre', 35, 'g'), ing('farine', 80, 'g'), ing('huile neutre', 80, 'ml'), ing('piment ichimi', 1, 'g')],
    steps: ['{{variantAction}}', 'Émincer oignon et carotte; faire bouillir 1 minute vinaigre, sauce soja, sucre et ichimi, puis verser sur les légumes.', 'Couper {{main}} en bouchées, fariner légèrement et secouer l’excédent.', 'Poêler dans l’huile 3 à 5 minutes par face jusqu’à cuisson à cœur; transférer immédiatement dans la marinade.', 'Laisser reposer 20 minutes et servir tiède ou froid avec le riz.'],
    prepTime: 20, cookTime: 15, baseCalories: 400, baseProtein: 8, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    budget: 'Moyen', bentoSafe: true, batchable: true, leftoverFriendly: true, tip: 'Versez ou plongez le poisson encore chaud dans la marinade pour qu’il absorbe l’assaisonnement.', storage: 'Réfrigérer couvert dans la marinade 2 jours; servir froid ou laisser revenir 15 minutes à température.', emoji: '🐟', palette: ['#D17B48', '#677B52'],
  }),
  family({
    key: 'ankake-don', title: 'Bol ankake du soir', nativeTitle: '夜のあんかけ丼', romanizedTitle: 'yoru no ankake don',
    description: 'Du riz couvert d’une garniture et de légumes pris dans une sauce dashi brillante, douce et chaude.',
    culturalNote: 'Les préparations ankake utilisent une sauce épaissie à la fécule qui garde les aliments chauds. Elles sont courantes dans la cuisine chūka japonaise familiale.',
    category: 'Chūka japonais', mealType: 'dinner', variants: everydayProteins,
    baseIngredients: [ing('riz japonais cuit', 720, 'g'), ing('chou chinois', 420, 'g'), ing('carotte', 160, 'g'), ing('dashi de kombu', 600, 'ml'), ing('sauce soja', 45, 'ml'), ing('sauce huître végétarienne', 35, 'ml'), ing('fécule de pomme de terre', 28, 'g'), ing('huile de sésame', 18, 'ml')],
    steps: ['{{variantAction}}', 'Saisir {{variant}} dans l’huile de sésame jusqu’à cuisson complète; ajouter chou et carotte 3 minutes.', 'Verser dashi, sauce soja et sauce huître végétarienne; frémir 5 minutes.', 'Délayer la fécule dans 60 ml d’eau froide, verser en remuant et bouillir 45 secondes.', 'Répartir le riz dans quatre bols et napper immédiatement de garniture ankake.'],
    prepTime: 15, cookTime: 16, baseCalories: 355, baseProtein: 8, diet: 'vegan', allergens: ['Soja', 'Gluten', 'Sésame'],
    style: 'Chūka japonais', batchable: true, bentoSafe: true, leftoverFriendly: true, tip: 'Remuez la fécule juste avant de la verser : elle retombe rapidement au fond de son bol.', storage: 'Réfrigérer 2 jours; réchauffer à feu doux avec un peu de dashi si la sauce a figé.', emoji: '🍚', palette: ['#C99B57', '#49665A'],
  }),
  family({
    key: 'yasai-itame', title: 'Yasai itame complet', nativeTitle: '具だくさん野菜炒め', romanizedTitle: 'gudakusan yasai itame',
    description: 'Une poêlée rapide de légumes croquants et garniture, assaisonnée au soja et servie avec riz.',
    culturalNote: 'Le yasai itame est l’une des réponses les plus ordinaires aux légumes à utiliser. La réussite tient davantage à l’ordre de cuisson qu’à une sauce complexe.',
    category: 'Poêlées', mealType: 'dinner', variants: everydayProteins,
    baseIngredients: [ing('riz japonais cuit', 720, 'g'), ing('pousses de soja', 300, 'g'), ing('chou', 320, 'g'), ing('carotte', 160, 'g'), ing('poivron', 160, 'g'), ing('sauce soja', 45, 'ml'), ing('huile neutre', 28, 'ml'), ing('huile de sésame', 10, 'ml')],
    steps: ['{{variantAction}}', 'Chauffer une grande poêle à feu vif; cuire {{variant}} dans l’huile neutre jusqu’à cuisson complète puis réserver.', 'Sauter carotte et chou 2 minutes, ajouter poivron et pousses de soja pour 2 minutes supplémentaires.', 'Remettre la garniture, ajouter sauce soja sur le bord chaud et huile de sésame; mélanger 45 secondes.', 'Servir immédiatement avec le riz, avant que les légumes ne rendent leur eau.'],
    prepTime: 15, cookTime: 10, baseCalories: 345, baseProtein: 8, diet: 'vegan', allergens: ['Soja', 'Gluten', 'Sésame'],
    style: 'Chūka japonais', batchable: false, bentoSafe: true, leftoverFriendly: true, difficulty: 'Très facile', tip: 'Cuisez en deux temps et à feu vif : une poêle surchargée ferait bouillir les légumes.', storage: 'Réfrigérer 2 jours; réchauffer rapidement à feu vif pour limiter le ramollissement.', emoji: '🥬', palette: ['#D8903C', '#4F804A'],
  }),
  family({
    key: 'mushi-yaki', title: 'Galettes vapeur mushi-yaki', nativeTitle: '蒸し焼きつくね', romanizedTitle: 'mushi-yaki tsukune',
    description: 'Des galettes de garniture cuites à la vapeur sur un lit de chou et champignons, avec sauce ponzu et riz.',
    culturalNote: 'La cuisson mushi-yaki à la poêle combine saisie légère et vapeur. Elle convient aux soirs où l’on veut un plat peu gras sans sortir de cuit-vapeur.',
    category: 'Cuisson vapeur', mealType: 'dinner', variants: gyozaFillings,
    baseIngredients: [ing('riz japonais cuit', 680, 'g'), ing('chou chinois', 520, 'g'), ing('shimeji', 240, 'g'), ing('fécule de pomme de terre', 28, 'g'), ing('saké de cuisine', 80, 'ml'), ing('ponzu', 70, 'ml'), ing('huile neutre', 15, 'ml'), ing('cébettes', 3, 'pièces')],
    steps: ['{{variantAction}}', 'Incorporer la fécule à {{variant}} et former huit galettes plates; couper le chou en larges bandes.', 'Huiler une sauteuse, étaler chou et shimeji puis poser les galettes sans qu’elles se touchent.', 'Verser le saké, couvrir hermétiquement et cuire 10 à 13 minutes à feu moyen-doux, jusqu’à cuisson à cœur.', 'Servir galettes et légumes avec riz, ponzu et cébettes.'],
    prepTime: 18, cookTime: 15, baseCalories: 345, baseProtein: 8, diet: 'vegan', allergens: ['Soja', 'Gluten'],
    batchable: true, bentoSafe: true, leftoverFriendly: true, tip: 'N’ouvrez pas pendant les huit premières minutes : la vapeur enfermée assure une cuisson régulière.', storage: 'Réfrigérer 2 jours ou congeler les galettes cuites 1 mois; conserver le ponzu à part.', emoji: '♨️', palette: ['#C8D2B0', '#55725C'],
  }),
]

const allFamilies = [...breakfastFamilies, ...lunchFamilies, ...dinnerFamilies]

const mealTag: Record<MealType, string> = {
  breakfast: 'petit-déjeuner',
  lunch: 'déjeuner',
  snack: 'goûter',
  dinner: 'dîner',
  dessert: 'dessert',
}

const dietRank: Record<DietLevel, number> = {
  vegan: 0,
  vegetarian: 1,
  pescetarian: 2,
  omnivore: 3,
}

const dietaryLabels = (familyDiet: DietLevel, variantDiet: DietLevel): string[] => {
  const level = Math.max(dietRank[familyDiet], dietRank[variantDiet])
  if (level === 0) return ['Végétalien', 'Végétarien', 'Pescétarien']
  if (level === 1) return ['Végétarien', 'Pescétarien']
  if (level === 2) return ['Pescétarien']
  return ['Omnivore']
}

const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const slugify = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/œ/g, 'oe')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

const renderStep = (template: string, selected: Variant): string => template
  .replaceAll('{{variantAction}}', selected.action)
  .replaceAll('{{variant}}', selected.fr)
  .replaceAll('{{main}}', selected.mainIngredient)

const buildRecipe = (spec: FamilySpec, selected: Variant, index: number): Recipe => {
  const title = `${spec.title} — ${selected.fr}`
  const recipeNumber = String(index + 1).padStart(3, '0')

  return {
    id: `jp-${recipeNumber}-${spec.key}-${selected.key}`,
    slug: slugify(title),
    country: 'JP',
    region: spec.region,
    style: spec.style,
    role: spec.role,
    familyKey: `jp-${spec.key}`,
    title,
    nativeTitle: `${spec.nativeTitle}・${selected.ja}`,
    romanizedTitle: `${spec.romanizedTitle} — ${selected.romanizedTitle}`,
    description: `${spec.description} La garniture « ${selected.fr} » complète le plat par sa texture et son goût.`,
    culturalNote: spec.culturalNote,
    category: spec.category,
    mealTypes: [spec.mealType],
    prepTime: spec.prepTime,
    cookTime: spec.cookTime,
    totalTime: spec.prepTime + spec.cookTime,
    difficulty: spec.difficulty,
    budget: spec.budget,
    servings: 4,
    ingredients: [...spec.baseIngredients, ...selected.ingredients].map((ingredient) => ({ ...ingredient })),
    steps: spec.steps.map((step) => renderStep(step, selected)),
    tags: unique([
      'Japon',
      'cuisine familiale',
      mealTag[spec.mealType],
      spec.category.toLowerCase(),
      ...spec.tags,
      ...(selected.tags ?? []),
    ]),
    dietary: dietaryLabels(spec.diet, selected.diet),
    allergens: unique([...(spec.allergens ?? []), ...(selected.allergens ?? [])]),
    season: spec.season,
    mainIngredient: selected.mainIngredient,
    calories: Math.round(spec.baseCalories + selected.calories),
    protein: Math.round(spec.baseProtein + selected.protein),
    familyScore: Math.max(4.1, Math.round((spec.familyScore - (index % 4) * 0.05) * 10) / 10),
    batchable: spec.batchable,
    bentoSafe: spec.bentoSafe,
    leftoverFriendly: spec.leftoverFriendly,
    tip: spec.tip,
    storage: spec.storage,
    emoji: spec.emoji,
    palette: [...spec.palette],
  }
}

/**
 * Catalogue déterministe principal : 60 familles culinaires × 10 variantes = 600 recettes.
 * L’ordre est stable afin que les identifiants restent compatibles avec les favoris
 * et les plannings sauvegardés localement.
 */
const coreRecipes: Recipe[] = allFamilies.flatMap((spec, familyIndex) =>
  spec.variants.map((selected, variantIndex) =>
    buildRecipe(spec, selected, familyIndex * 10 + variantIndex),
  ),
)

/** Catalogue japonais : 600 plats principaux + 100 goûters + 100 desserts. */
export const japaneseRecipes: Recipe[] = [...coreRecipes, ...snackDessertRecipes]

/** Catalogue thaïlandais : 600 plats principaux + 100 goûters + 100 desserts. */
export const thaiRecipes: Recipe[] = [
  ...thaiBreakfastLunchRecipes,
  ...thaiDinnerRecipes,
  ...thaiSnackRecipes,
  ...thaiDessertRecipes,
]

/** Catalogue chinois : 600 plats principaux + 100 goûters + 100 desserts. */
export const chineseRecipes: Recipe[] = [
  ...chineseBreakfastLunchRecipes,
  ...chineseDinnerRecipes,
  ...chineseSnackRecipes,
  ...chineseDessertRecipes,
]

/** Catalogue sud-coréen : 600 plats principaux + 100 goûters + 100 desserts. */
export const koreanRecipes: Recipe[] = [
  ...koreanBreakfastLunchRecipes,
  ...koreanDinnerRecipes,
  ...koreanSnackRecipes,
  ...koreanDessertRecipes,
]

/** Catalogue algérien : 600 plats principaux + 100 goûters + 100 desserts. */
export const algerianRecipes: Recipe[] = [
  ...algerianBreakfastLunchRecipes,
  ...algerianDinnerRecipes,
  ...algerianSnackRecipes,
  ...algerianDessertRecipes,
]

/** Catalogue italien : 600 plats principaux + 100 goûters + 100 desserts. */
export const italianRecipes: Recipe[] = [
  ...italianBreakfastLunchRecipes,
  ...italianDinnerRecipes,
  ...italianSnackRecipes,
  ...italianDessertRecipes,
]

/** Catalogue indien : 600 plats principaux + 100 goûters + 100 desserts. */
export const indianRecipes: Recipe[] = [
  ...indianBreakfastLunchRecipes,
  ...indianDinnerRecipes,
  ...indianSnackRecipes,
  ...indianDessertRecipes,
]

/** Catalogue brésilien : 600 plats principaux + 100 goûters + 100 desserts. */
export const brazilianRecipes: Recipe[] = [
  ...brazilianBreakfastLunchRecipes,
  ...brazilianDinnerRecipes,
  ...brazilianSnackRecipes,
  ...brazilianDessertRecipes,
]

/** Catalogue russe : 600 plats principaux + 100 goûters + 100 desserts. */
export const russianRecipes: Recipe[] = [
  ...russianBreakfastLunchRecipes,
  ...russianDinnerRecipes,
  ...russianSnackRecipes,
  ...russianDessertRecipes,
]

/** Catalogue israélien : 600 plats principaux + 100 goûters + 100 desserts. */
export const israeliRecipes: Recipe[] = [
  ...israeliBreakfastLunchRecipes,
  ...israeliDinnerRecipes,
  ...israeliSnackRecipes,
  ...israeliDessertRecipes,
]

/**
 * Catalogue français : 600 plats principaux + 100 goûters + 100 desserts.
 * Les images arriveront plus tard : en attendant, chaque fiche affiche un emplacement gris uni.
 */
export const frenchRecipes: Recipe[] = [
  ...frenchBreakfastLunchRecipes,
  ...frenchDinnerRecipes,
  ...frenchSnackRecipes,
  ...frenchDessertRecipes,
]

/**
 * Catalogue suisse : 600 plats principaux + 100 goûters + 100 desserts, noms locaux
 * en allemand, français, italien ou romanche. Images à venir : emplacement gris uni.
 */
export const swissRecipes: Recipe[] = [
  ...swissBreakfastLunchRecipes,
  ...swissDinnerRecipes,
  ...swissSnackRecipes,
  ...swissDessertRecipes,
]

/** Catalogue complet, indexé aussi par pays pour les vues et les recherches. */
export const recipesByCountry: Record<CountryCode, Recipe[]> = {
  JP: japaneseRecipes,
  TH: thaiRecipes,
  CN: chineseRecipes,
  KR: koreanRecipes,
  DZ: algerianRecipes,
  IT: italianRecipes,
  IN: indianRecipes,
  BR: brazilianRecipes,
  RU: russianRecipes,
  IL: israeliRecipes,
  FR: frenchRecipes,
  CH: swissRecipes,
  ...worldRecipesByCountry,
}

export const recipes: Recipe[] = [...japaneseRecipes, ...thaiRecipes, ...chineseRecipes, ...koreanRecipes, ...algerianRecipes, ...italianRecipes, ...indianRecipes, ...brazilianRecipes, ...russianRecipes, ...israeliRecipes, ...frenchRecipes, ...swissRecipes, ...Object.values(worldRecipesByCountry).flat()]

// Allergènes oubliés par certains générateurs (audit du 6 décembre 2026) : ajoutés, jamais retirés.
completeAllergens(recipes)

/** Requêtes explicites utilisées par le pipeline de photographies locales. */
export const recipePhotoQueries: Record<string, readonly string[]> = {
  ...snackDessertPhotoQueries,
  ...thaiBreakfastLunchPhotoQueries,
  ...thaiDinnerPhotoQueries,
  ...thaiSnackPhotoQueries,
  ...thaiDessertPhotoQueries,
  ...chineseBreakfastLunchPhotoQueries,
  ...chineseDinnerPhotoQueries,
  ...chineseSnackPhotoQueries,
  ...chineseDessertPhotoQueries,
  ...koreanBreakfastLunchPhotoQueries,
  ...koreanDinnerPhotoQueries,
  ...koreanSnackPhotoQueries,
  ...koreanDessertPhotoQueries,
  ...algerianBreakfastLunchPhotoQueries,
  ...algerianDinnerPhotoQueries,
  ...algerianSnackPhotoQueries,
  ...algerianDessertPhotoQueries,
  ...italianBreakfastLunchPhotoQueries,
  ...italianDinnerPhotoQueries,
  ...italianSnackPhotoQueries,
  ...italianDessertPhotoQueries,
  ...indianBreakfastLunchPhotoQueries,
  ...indianDinnerPhotoQueries,
  ...indianSnackPhotoQueries,
  ...indianDessertPhotoQueries,
  ...brazilianBreakfastLunchPhotoQueries,
  ...brazilianDinnerPhotoQueries,
  ...brazilianSnackPhotoQueries,
  ...brazilianDessertPhotoQueries,
  ...russianBreakfastLunchPhotoQueries,
  ...russianDinnerPhotoQueries,
  ...russianSnackPhotoQueries,
  ...russianDessertPhotoQueries,
  ...israeliBreakfastLunchPhotoQueries,
  ...israeliDinnerPhotoQueries,
  ...israeliSnackPhotoQueries,
  ...israeliDessertPhotoQueries,
}

if (allFamilies.length !== 60 || allFamilies.some((spec) => spec.variants.length !== 10)) {
  throw new Error('Le catalogue doit contenir 60 familles de 10 variantes.')
}

if (coreRecipes.length !== 600 || japaneseRecipes.length !== 800) {
  throw new Error(`Le catalogue japonais doit contenir exactement 800 recettes, reçu : ${japaneseRecipes.length}.`)
}

if (thaiBreakfastLunchRecipes.length !== 400 || thaiDinnerRecipes.length !== 200
  || thaiSnackRecipes.length !== 100 || thaiDessertRecipes.length !== 100 || thaiRecipes.length !== 800) {
  throw new Error(`Le catalogue thaïlandais doit contenir exactement 800 recettes, reçu : ${thaiRecipes.length}.`)
}

if (chineseBreakfastLunchRecipes.length !== 400 || chineseDinnerRecipes.length !== 200
  || chineseSnackRecipes.length !== 100 || chineseDessertRecipes.length !== 100 || chineseRecipes.length !== 800) {
  throw new Error(`Le catalogue chinois doit contenir exactement 800 recettes, reçu : ${chineseRecipes.length}.`)
}

if (koreanBreakfastLunchRecipes.length !== 400 || koreanDinnerRecipes.length !== 200
  || koreanSnackRecipes.length !== 100 || koreanDessertRecipes.length !== 100 || koreanRecipes.length !== 800) {
  throw new Error(`Le catalogue sud-coréen doit contenir exactement 800 recettes, reçu : ${koreanRecipes.length}.`)
}

if (algerianBreakfastLunchRecipes.length !== 400 || algerianDinnerRecipes.length !== 200
  || algerianSnackRecipes.length !== 100 || algerianDessertRecipes.length !== 100 || algerianRecipes.length !== 800) {
  throw new Error(`Le catalogue algérien doit contenir exactement 800 recettes, reçu : ${algerianRecipes.length}.`)
}

if (italianBreakfastLunchRecipes.length !== 400 || italianDinnerRecipes.length !== 200
  || italianSnackRecipes.length !== 100 || italianDessertRecipes.length !== 100 || italianRecipes.length !== 800) {
  throw new Error(`Le catalogue italien doit contenir exactement 800 recettes, reçu : ${italianRecipes.length}.`)
}

if (indianBreakfastLunchRecipes.length !== 400 || indianDinnerRecipes.length !== 200
  || indianSnackRecipes.length !== 100 || indianDessertRecipes.length !== 100 || indianRecipes.length !== 800) {
  throw new Error(`Le catalogue indien doit contenir exactement 800 recettes, reçu : ${indianRecipes.length}.`)
}

if (brazilianBreakfastLunchRecipes.length !== 400 || brazilianDinnerRecipes.length !== 200
  || brazilianSnackRecipes.length !== 100 || brazilianDessertRecipes.length !== 100 || brazilianRecipes.length !== 800) {
  throw new Error(`Le catalogue brésilien doit contenir exactement 800 recettes, reçu : ${brazilianRecipes.length}.`)
}

if (russianBreakfastLunchRecipes.length !== 400 || russianDinnerRecipes.length !== 200
  || russianSnackRecipes.length !== 100 || russianDessertRecipes.length !== 100 || russianRecipes.length !== 800) {
  throw new Error(`Le catalogue russe doit contenir exactement 800 recettes, reçu : ${russianRecipes.length}.`)
}

if (israeliBreakfastLunchRecipes.length !== 400 || israeliDinnerRecipes.length !== 200
  || israeliSnackRecipes.length !== 100 || israeliDessertRecipes.length !== 100 || israeliRecipes.length !== 800) {
  throw new Error(`Le catalogue israélien doit contenir exactement 800 recettes, reçu : ${israeliRecipes.length}.`)
}

if (frenchRecipes.length !== 800) {
  throw new Error(`Le catalogue français doit contenir exactement 800 recettes, reçu : ${frenchRecipes.length}.`)
}

if (swissRecipes.length !== 800) {
  throw new Error(`Le catalogue suisse doit contenir exactement 800 recettes, reçu : ${swissRecipes.length}.`)
}

for (const [country, countryRecipes] of Object.entries(worldRecipesByCountry)) {
  if (countryRecipes.length !== 800) throw new Error(`Le catalogue ${country} doit contenir exactement 800 recettes, reçu : ${countryRecipes.length}.`)
}

if (recipes.length !== 23200) {
  throw new Error(`Le catalogue multi-pays doit contenir exactement 23 200 recettes, reçu : ${recipes.length}.`)
}

if (new Set(recipes.map((recipe) => recipe.id)).size !== recipes.length) {
  throw new Error('Chaque recette doit avoir un identifiant unique.')
}

for (const [country, countryRecipes] of Object.entries(recipesByCountry)) {
  if (new Set(countryRecipes.map((recipe) => recipe.slug)).size !== countryRecipes.length
    || new Set(countryRecipes.map((recipe) => recipe.title)).size !== countryRecipes.length) {
    throw new Error(`Chaque recette ${country} doit avoir un slug et un titre français uniques.`)
  }
}
