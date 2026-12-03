import type { Budget, Difficulty, Ingredient, Recipe, Season } from '../types'

export type BrazilianDinnerRecipe = Omit<Recipe, 'country'> & { country: 'BR' }

type DietLevel = 'vegan' | 'vegetarian' | 'pescetarian' | 'omnivore'
type IngredientInput = readonly [item: string, quantity: number, unit?: string, note?: string]

interface BrazilianDinnerVariant {
  key: string
  label: string
  nativeLabel: string
  ingredient: Ingredient
  preparation?: string
  waitTime?: number
  cookTime?: number
}

interface BrazilianDinnerFamily {
  key: string
  title: string
  nativeTitle: string
  region: string
  style: string
  category: string
  description: string
  culturalNote: string
  baseIngredients: Ingredient[]
  variants: readonly BrazilianDinnerVariant[]
  stepsBeforeVariant: readonly [string, string]
  stepsAfterVariant: readonly [string, string, string]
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

const variant = (
  key: string,
  label: string,
  nativeLabel: string,
  item: string,
  quantity: number,
  unit: string,
  preparation?: string,
  waitTime?: number,
  cookTime?: number,
): BrazilianDinnerVariant => ({
  key,
  label,
  nativeLabel,
  ingredient: ingredient(item, quantity, unit),
  ...(preparation ? { preparation } : {}),
  ...(waitTime ? { waitTime } : {}),
  ...(cookTime ? { cookTime } : {}),
})

const unique = <T,>(values: readonly T[]): T[] => [...new Set(values)]

const meatPattern = /(?<!\p{L})(?:bœuf|boeuf|veau|porc|porcelet|poulet|poule|coq|canard|dinde|agneau|mouton|chèvre|chevre|viande|charque|carne de sol|carne sèche|carne seche|costela|saucisse|linguiça|linguica|bacon|lard|oreille|pied de porc|queue de bœuf|queue de boeuf|abats?|foie)(?!\p{L})/iu
const fishPattern = /(?<!\p{L})(?:poissons?|morue|cabillaud|merlu|mérou|merou|vivaneau|corvine|dorade|dourado|lotte|thon|sardines?|maquereau|pirarucu|tambaqui|tucunaré|tucunare|surubim|pacu|jaraquis?|dourada|filhote|pintado|tilapia|tilápia|traíra|traira|bar|raie)(?!\p{L})/iu
const crustaceanPattern = /(?<!\p{L})(?:crevettes?|crabes?|chair de crabe|langoustes?|homards?)(?!\p{L})/iu
const bivalvePattern = /(?<!\p{L})(?:moules?|palourdes?|coques?)(?!\p{L})/iu
const cephalopodPattern = /(?<!\p{L})(?:poulpe|calamars?)(?!\p{L})/iu
const molluscPattern = /(?<!\p{L})(?:moules?|palourdes?|coques?|poulpe|calamars?)(?!\p{L})/iu
const eggPattern = /(?<!\p{L})(?:œufs?|oeufs?)(?!\p{L})/iu
const dairyPattern = /(?<!\p{L})(?:beurre|fromages?|queijo|lait(?!\s+de\s+coco)|crème|creme)(?!\p{L})/iu

const inferDiet = (values: readonly Ingredient[]): DietLevel => {
  const text = values.map(({ item }) => item).join(' ')
  if (meatPattern.test(text)) return 'omnivore'
  if (fishPattern.test(text) || crustaceanPattern.test(text) || molluscPattern.test(text)) return 'pescetarian'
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
  if (/(?<!\p{L})(?:pain|farine de blé|farine de ble|chapelure|pâtes? de blé|pates? de ble)(?!\p{L})/iu.test(text)) allergens.push('Gluten')
  if (eggPattern.test(text)) allergens.push('Œuf')
  if (dairyPattern.test(text)) allergens.push('Lait')
  if (fishPattern.test(text)) allergens.push('Poisson')
  if (crustaceanPattern.test(text)) allergens.push('Crustacés')
  if (molluscPattern.test(text)) allergens.push('Mollusques')
  if (/(?<!\p{L})(?:cacahuètes?|arachides?)(?!\p{L})/iu.test(text)) allergens.push('Arachides')
  if (/(?<!\p{L})(?:noix de cajou|noix du Brésil|amandes?|noisettes?)(?!\p{L})/iu.test(text)) allergens.push('Fruits à coque')
  if (/(?<!\p{L})(?:graines? de sésame|sésame)(?!\p{L})/iu.test(text)) allergens.push('Sésame')
  if (/(?<!\p{L})(?:moutarde)(?!\p{L})/iu.test(text)) allergens.push('Moutarde')
  if (/(?<!\p{L})(?:soja|tofu)(?!\p{L})/iu.test(text)) allergens.push('Soja')
  if (/(?<!\p{L})(?:céleri)(?!\p{L})/iu.test(text)) allergens.push('Céleri')
  return allergens
}

const nutritionFor = (item: string): readonly [number, number] => {
  if (meatPattern.test(item)) return [245, 30]
  if (fishPattern.test(item)) return [175, 27]
  if (crustaceanPattern.test(item) || molluscPattern.test(item)) return [135, 24]
  if (eggPattern.test(item)) return [145, 13]
  if (dairyPattern.test(item)) return [230, 16]
  if (/tofu|soja/iu.test(item)) return [125, 13]
  if (/haricots?|pois|lentilles?|feijão|feijao/iu.test(item)) return [150, 10]
  if (/champignons?|jacquier|bananes?|cœurs? de palmier|coeurs? de palmier|légumes?/iu.test(item)) return [85, 4]
  return [115, 6]
}

const slugify = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/œ/g, 'oe')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

const romanizePortuguese = (value: string): string => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')

const fillMain = (step: string, mainIngredient: string): string =>
  step
    .replaceAll('{main} préparé avec son jus', `la garniture « ${mainIngredient} », préparée avec son jus`)
    .replaceAll('{main} préparé avec ses sucs', `la garniture « ${mainIngredient} », préparée avec ses sucs`)
    .replaceAll('{main} préparé', `la garniture préparée « ${mainIngredient} »`)
    .replaceAll('{main}', `la garniture « ${mainIngredient} »`)

const finalSauceCookingFamilies = new Set([
  'moqueca-baiana',
  'moqueca-capixaba',
  'caldeirada-amazonica',
  'peixe-na-telha',
])

const safeVariantPreparation = (family: BrazilianDinnerFamily, selected: BrazilianDinnerVariant): string => {
  if (selected.preparation) return selected.preparation
  const item = selected.ingredient.item
  if (finalSauceCookingFamilies.has(family.key) && /mélange de poisson, crevettes et moules/iu.test(item)) {
    return 'Séparer le mélange marin cru, retirer les arêtes, déveiner les crevettes et brosser les moules; conserver chaque élément au réfrigérateur sur un plat propre jusqu’à sa cuisson complète dans la sauce.'
  }
  if (finalSauceCookingFamilies.has(family.key) && /chair de crabe cuite|sardines égouttées|thon au naturel égoutté/iu.test(item)) {
    return `Manipuler la garniture déjà cuite « ${item} » avec des ustensiles propres, l’égoutter ou l’effilocher selon sa forme puis la conserver couverte au réfrigérateur jusqu’à son réchauffage bref dans la sauce.`
  }
  if (finalSauceCookingFamilies.has(family.key) && /langouste|homard/iu.test(item)) {
    return `Parer la garniture « ${item} », retirer tout fragment de carapace, éponger la chair puis la conserver au réfrigérateur sur un plat propre jusqu’à sa cuisson complète dans la sauce.`
  }
  if (finalSauceCookingFamilies.has(family.key) && crustaceanPattern.test(item)) {
    return `Nettoyer et déveiner les crustacés « ${item} », éponger les portions puis les conserver au réfrigérateur dans un récipient propre jusqu’à leur cuisson complète dans la sauce.`
  }
  if (finalSauceCookingFamilies.has(family.key) && bivalvePattern.test(item)) {
    return `Nettoyer soigneusement les coquillages « ${item} », éliminer ceux déjà ouverts qui ne se referment pas au toucher puis garder le tout au froid jusqu’à la cuisson finale.`
  }
  if (finalSauceCookingFamilies.has(family.key) && cephalopodPattern.test(item)) {
    return `Parer les céphalopodes « ${item} », les tailler en portions régulières puis les conserver au réfrigérateur sur un plat propre jusqu’à leur cuisson complète dans la sauce.`
  }
  if (finalSauceCookingFamilies.has(family.key) && fishPattern.test(item)) {
    return `Portionner le poisson « ${item} », retirer les arêtes perceptibles, éponger les morceaux puis les conserver au réfrigérateur sur un plat propre jusqu’à leur cuisson complète dans la sauce.`
  }
  if (finalSauceCookingFamilies.has(family.key)) {
    return `Nettoyer, égoutter et tailler la garniture « ${item} » en portions régulières, puis la réserver couverte au frais jusqu’à sa cuisson complète directement dans la sauce.`
  }
  if (/mélange de poisson, crevettes et moules/iu.test(item)) {
    return 'Séparer le mélange marin, cuire le poisson jusqu’à chair opaque, les crevettes jusqu’à fermeté et les moules jusqu’à ouverture; jeter toute coquille restée fermée puis réunir les jus filtrés.'
  }
  if (/chair de crabe cuite|bœuf grillé cuit|épaule de porc cuite|poulet rôti cuit|sardines égouttées|thon au naturel égoutté/iu.test(item)) {
    return `Égoutter ou effilocher ${item} selon sa forme, le réchauffer séparément jusqu’à ce qu’il soit fumant puis le réserver à couvert avec son jus.`
  }
  if (cephalopodPattern.test(item)) {
    return `Nettoyer ${item}, le pocher à frémissement jusqu’à tendreté complète, le couper en portions régulières puis le réserver avec une louche de son jus filtré.`
  }
  if (/langouste|homard/iu.test(item)) {
    return `Nettoyer ${item}, le cuire séparément jusqu’à ce que la chair soit opaque et ferme, puis le retirer de sa carapace et réserver la chair avec le liquide filtré.`
  }
  if (crustaceanPattern.test(item)) {
    return `Nettoyer et déveiner ${item}, garder les portions au réfrigérateur puis les cuire séparément jusqu’à une chair opaque et ferme avant de les réserver avec leur jus filtré.`
  }
  if (bivalvePattern.test(item)) {
    return `Nettoyer soigneusement ${item}, le cuire séparément jusqu’à ce que les coquillages soient ouverts ou la chair opaque, jeter toute coquille fermée puis réserver le liquide filtré.`
  }
  if (fishPattern.test(item)) {
    return `Portionner ${item}, retirer les arêtes perceptibles puis cuire les morceaux séparément jusqu’à une chair opaque qui se détache en lamelles; les réserver avec leurs sucs sans les dessécher.`
  }
  if (/(?:poulet|coq|canard|dinde)/iu.test(item)) {
    return `Parer ${item}, saisir les portions puis poursuivre leur cuisson séparément jusqu’à 74 °C à cœur; les réserver avec leur jus sans réutiliser la planche crue.`
  }
  if (/(?:porc|saucisse|linguiça|linguica|bacon|lard)/iu.test(item)) {
    return `Tailler ${item} en portions régulières, les saisir puis les cuire complètement à cœur avant de les réserver; dégraisser la poêle sans jeter les sucs.`
  }
  if (meatPattern.test(item)) {
    return `Tailler ${item} en morceaux réguliers, les saisir sur toutes leurs faces puis les cuire jusqu’à tendreté et température sûre à cœur avant de les réserver avec leurs sucs dégraissés.`
  }
  if (eggPattern.test(item)) {
    return `Cuire ${item} jusqu’à ce que blancs et jaunes soient pris, refroidir brièvement, écaler puis réserver à couvert pour le montage final.`
  }
  if (/fromage|queijo/iu.test(item)) {
    return `Couper ${item} en morceaux réguliers, dorer ceux-ci rapidement sur une plaque chaude puis les réserver sans les laisser fondre entièrement.`
  }
  if (/haricots?|pois|lentilles?/iu.test(item)) {
    return `Égoutter ${item}, porter cette garniture cinq minutes à frémissement dans une petite casserole puis la réserver bien chaude et correctement égouttée.`
  }
  return `Nettoyer et tailler ${item} régulièrement, cuire cette garniture séparément jusqu’à une texture tendre et une surface légèrement colorée, puis la réserver au chaud.`
}

const families: readonly BrazilianDinnerFamily[] = [
  {
    key: 'feijoada-brasileira',
    title: 'Feijoada brésilienne',
    nativeTitle: 'Feijoada brasileira',
    region: 'Rio de Janeiro et Sudeste',
    style: 'Haricots noirs mijotés et garniture salée',
    category: 'Haricots et ragoûts',
    description: 'Des haricots noirs déjà cuits mijotent avec aromates et une garniture préparée séparément, pour une sauce sombre, liée naturellement et sans farine.',
    culturalNote: 'La feijoada possède plusieurs histoires régionales et sociales; au Brésil contemporain, le repas réunit souvent haricots noirs, riz, chou vert, farofa et orange autour d’une cuisson lente.',
    baseIngredients: ingredients(
      ['haricots noirs cuits', 900, 'g'], ['oignons', 220, 'g'], ['ail', 28, 'g'], ['feuilles de laurier', 3, 'pièces'],
      ['huile de colza', 35, 'ml'], ['eau chaude', 700, 'ml'], ['cumin moulu', 4, 'g'], ['poivre noir moulu', 3, 'g'], ['sel fin', 8, 'g'], ['orange', 1, 'pièce'],
    ),
    variants: [
      variant('charque', 'au charque dessalé', 'com charque', 'charque de bœuf', 600, 'g', 'Dessaler le charque dans une grande quantité d’eau froide pendant douze heures au réfrigérateur en changeant l’eau trois fois, puis le rincer, le cuire jusqu’à tendreté et réserver son jus réduit.', 720, 120),
      variant('costelinha', 'aux travers de porc', 'com costelinha suína', 'travers de porc', 700, 'g', undefined, undefined, 110),
      variant('lombo', 'au filet de porc', 'com lombo suíno', 'filet de porc', 650, 'g'),
      variant('paio', 'au paio fumé', 'com paio defumado', 'saucisse paio fumée', 520, 'g'),
      variant('calabresa', 'à la linguiça calabresa', 'com linguiça calabresa', 'linguiça calabresa', 520, 'g'),
      variant('completa', 'aux viandes assorties', 'completa', 'assortiment de porc et charque dessalé', 750, 'g', undefined, undefined, 120),
      variant('rabo', 'à la queue de bœuf', 'com rabo bovino', 'queue de bœuf', 850, 'g', undefined, undefined, 180),
      variant('frango-defumado', 'au poulet fumé', 'com frango defumado', 'cuisses de poulet fumées', 700, 'g'),
      variant('cogumelos', 'aux champignons fumés', 'com cogumelos defumados', 'champignons bruns fumés', 620, 'g'),
      variant('tofu', 'au tofu fumé', 'com tofu defumado', 'tofu fumé', 560, 'g'),
    ],
    stepsBeforeVariant: [
      'Chauffer l’huile, faire blondir les oignons émincés, ajouter l’ail, le cumin et le poivre puis remuer une minute sans laisser brûler les aromates.',
      'Ajouter les haricots noirs cuits, le laurier et l’eau chaude; porter à frémissement pendant vingt minutes puis écraser une louche de haricots pour lier la sauce.',
    ],
    stepsAfterVariant: [
      'Incorporer {main} préparé avec son jus et laisser mijoter doucement jusqu’à ce que les saveurs se mêlent et que toute la garniture soit brûlante à cœur.',
      'Retirer le laurier, ajouter le sel seulement après avoir goûté la garniture salée, puis ajuster la consistance par réduction sans ajouter d’ingrédient hors liste.',
      'Peler l’orange à vif, la couper en quartiers et la servir avec la feijoada très chaude afin d’apporter une fraîcheur nette au repas.',
    ],
    prepTime: 30, cookTime: 95, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Hiver',
    baseCalories: 310, baseProtein: 16, familyScore: 4.9, batchable: true, leftoverFriendly: true,
    tip: 'Saler à la fin est essentiel, car les charcuteries et viandes séchées peuvent suffire à assaisonner toute la cocotte.',
    storage: 'Refroidir rapidement, conserver deux jours au réfrigérateur et réchauffer une seule fois jusqu’à frémissement complet.',
    emoji: '🫘', palette: ['#39261F', '#D08A35'],
  },
  {
    key: 'moqueca-baiana',
    title: 'Moqueca de Bahia',
    nativeTitle: 'Moqueca baiana',
    region: 'Bahia, Nordeste',
    style: 'Ragoût côtier au lait de coco et dendê',
    category: 'Poissons et moquecas',
    description: 'Tomate, poivron, lait de coco et huile de dendê forment une sauce vive où la garniture finit de cuire sans être remuée brutalement.',
    culturalNote: 'La moqueca baiana porte fortement l’héritage afro-brésilien par l’emploi du dendê et du lait de coco; elle se sert volontiers avec riz blanc, pirão et farofa.',
    baseIngredients: ingredients(
      ['tomates', 520, 'g'], ['oignons', 260, 'g'], ['poivron rouge', 220, 'g'], ['lait de coco', 500, 'ml'],
      ['huile de dendê', 55, 'ml'], ['ail', 22, 'g'], ['coriandre fraîche', 28, 'g'], ['jus de citron vert', 55, 'ml'], ['bouillon de légumes', 300, 'ml'], ['sel fin', 9, 'g'],
    ),
    variants: [
      variant('badejo', 'au mérou', 'de badejo', 'filets de mérou', 760, 'g'),
      variant('vermelho', 'au vivaneau', 'de peixe vermelho', 'filets de vivaneau', 760, 'g'),
      variant('dourado', 'à la dorade', 'de dourado-do-mar', 'filets de dorade', 760, 'g'),
      variant('corvina', 'à la corvine', 'de corvina', 'filets de corvine', 760, 'g'),
      variant('camarao', 'aux crevettes', 'de camarão', 'grosses crevettes décortiquées', 680, 'g'),
      variant('siri', 'à la chair de crabe', 'de siri', 'chair de crabe cuite', 620, 'g'),
      variant('polvo', 'au poulpe', 'de polvo', 'poulpe nettoyé', 800, 'g', undefined, undefined, 70),
      variant('mista', 'aux fruits de mer', 'mista de frutos do mar', 'mélange de poisson, crevettes et moules', 780, 'g'),
      variant('banana', 'à la banane plantain', 'de banana-da-terra', 'bananes plantain mûres', 700, 'g'),
      variant('palmito', 'aux cœurs de palmier', 'de palmito', 'cœurs de palmier égouttés', 700, 'g'),
    ],
    stepsBeforeVariant: [
      'Émincer oignons, tomates et poivron; les disposer en couches dans une cocotte large avec l’ail pilé et la moitié de la coriandre, sans les faire brunir.',
      'Verser le bouillon de légumes et la moitié du lait de coco, couvrir puis cuire quinze minutes afin d’attendrir les légumes et de concentrer leur jus.',
    ],
    stepsAfterVariant: [
      'Déposer {main} préparé sur les légumes, verser le lait de coco restant et laisser frémir sans forte ébullition jusqu’à cuisson complète et chaleur uniforme.',
      'Incorporer l’huile de dendê, le jus de citron vert et le sel; agiter doucement la cocotte au lieu de casser la garniture avec une cuillère.',
      'Parsemer de coriandre restante et laisser reposer cinq minutes hors du feu avant de servir la moqueca avec toute sa sauce colorée.',
    ],
    prepTime: 30, cookTime: 38, waitTime: 5, difficulty: 'Facile', budget: 'Moyen', season: 'Toute l’année',
    baseCalories: 310, baseProtein: 6, familyScore: 4.9, batchable: false, leftoverFriendly: false,
    tip: 'Une petite ébullition suffit après le lait de coco; une cuisson violente sépare la sauce et dessèche poissons ou crustacés.',
    storage: 'Réfrigérer au plus tard deux heures après cuisson, consommer sous vingt-quatre heures et réchauffer une seule fois à cœur.',
    emoji: '🥥', palette: ['#E36B2C', '#F4C64E'],
  },
  {
    key: 'moqueca-capixaba',
    title: 'Moqueca capixaba',
    nativeTitle: 'Moqueca capixaba',
    region: 'Espírito Santo, Sudeste',
    style: 'Poisson à la tomate et au rocou sans coco',
    category: 'Poissons et moquecas',
    description: 'Une cuisson courte en panela de barro associe tomate, rocou, oignon et coriandre autour d’une garniture marine, sans lait de coco ni dendê.',
    culturalNote: 'Dans l’Espírito Santo, la moqueca capixaba affirme une identité distincte de la version bahianaise: huile de rocou, huile d’olive et marmite d’argile remplacent coco et dendê.',
    baseIngredients: ingredients(
      ['tomates mûres', 600, 'g'], ['oignons', 260, 'g'], ['huile d’olive', 65, 'ml'], ['graines de rocou', 12, 'g'],
      ['ail', 20, 'g'], ['coriandre fraîche', 32, 'g'], ['ciboule', 28, 'g'], ['jus de citron vert', 50, 'ml'], ['sel fin', 10, 'g'],
    ),
    variants: [
      variant('robalo', 'au bar', 'de robalo', 'filets de bar', 760, 'g'),
      variant('badejo', 'au mérou', 'de badejo', 'filets de mérou', 760, 'g'),
      variant('dourado', 'à la dorade', 'de dourado', 'filets de dorade', 760, 'g'),
      variant('pescada', 'au merlu', 'de pescada', 'filets de merlu', 760, 'g'),
      variant('vermelho', 'au vivaneau', 'de vermelho', 'filets de vivaneau', 760, 'g'),
      variant('camarao', 'aux crevettes', 'de camarão', 'crevettes décortiquées', 680, 'g'),
      variant('siri', 'au crabe', 'de siri', 'chair de crabe cuite', 620, 'g'),
      variant('lagosta', 'à la langouste', 'de lagosta', 'queues de langouste décortiquées', 700, 'g'),
      variant('mariscos', 'aux coquillages', 'de mariscos', 'moules et palourdes nettoyées', 900, 'g'),
      variant('palmito', 'au cœur de palmier', 'de palmito', 'cœurs de palmier frais', 720, 'g'),
    ],
    stepsBeforeVariant: [
      'Dans une panela de barro ou une cocotte en terre cuite certifiée alimentaire, chauffer doucement l’huile d’olive avec le rocou pendant cinq minutes, filtrer les graines puis remettre l’huile rouge dans le récipient.',
      'Faire suer oignons, ail et moitié des tomates sans coloration; ajouter la moitié de la coriandre et de la ciboule, couvrir puis frémir dix minutes dans le seul jus des légumes, sans ajouter d’eau.',
    ],
    stepsAfterVariant: [
      'Disposer {main} préparé dans la cocotte, couvrir avec les tomates restantes et cuire à frémissement juste assez pour obtenir une garniture cuite à cœur.',
      'Verser le jus de citron vert, ajouter le sel puis incliner la cocotte pour répartir le jus sans émietter le poisson ni les cœurs de palmier.',
      'Terminer avec coriandre et ciboule restantes, reposer trois minutes puis servir directement dans la cocotte encore chaude.',
    ],
    prepTime: 30, cookTime: 35, waitTime: 3, difficulty: 'Facile', budget: 'Moyen', season: 'Toute l’année',
    baseCalories: 220, baseProtein: 5, familyScore: 4.9, batchable: false, leftoverFriendly: false,
    tip: 'Le rocou colore l’huile à feu doux; brûlé, il devient amer et masque la fraîcheur caractéristique de la version capixaba.',
    storage: 'Conserver au froid au maximum vingt-quatre heures et réchauffer doucement jusqu’à chaleur complète sans nouvelle ébullition prolongée.',
    emoji: '🐟', palette: ['#C9462D', '#F2A33B'],
  },
  {
    key: 'baiao-de-dois',
    title: 'Baião de dois',
    nativeTitle: 'Baião de dois',
    region: 'Ceará et Nordeste',
    style: 'Riz et haricots cornille réunis en cocotte',
    category: 'Riz et haricots',
    description: 'Riz et haricots cornille cuits se rejoignent avec oignon, poivron et herbes dans une préparation moelleuse dont chaque grain reste identifiable.',
    culturalNote: 'Le baião de dois est associé au sertão et au Ceará; son nom évoque le rythme baião et le duo riz-haricot, souvent enrichi de queijo coalho, viande séchée ou herbes.',
    baseIngredients: ingredients(
      ['riz long', 320, 'g'], ['haricots cornille cuits', 520, 'g'], ['oignons', 180, 'g'], ['ail', 18, 'g'],
      ['poivron vert', 160, 'g'], ['huile de colza', 45, 'ml'], ['bouillon de légumes', 760, 'ml'], ['coriandre fraîche', 24, 'g'], ['ciboule', 24, 'g'], ['sel fin', 9, 'g'],
    ),
    variants: [
      variant('coalho', 'au queijo coalho', 'com queijo coalho', 'fromage coalho', 320, 'g'),
      variant('carne-sol', 'à la carne de sol', 'com carne de sol', 'carne de sol dessalée', 500, 'g'),
      variant('charque', 'au charque', 'com charque', 'charque de bœuf', 500, 'g', 'Dessaler le charque huit heures au réfrigérateur en changeant l’eau deux fois, le rincer puis le cuire jusqu’à tendreté avant de l’effilocher.', 480, 90),
      variant('calabresa', 'à la calabresa', 'com linguiça calabresa', 'linguiça calabresa', 420, 'g'),
      variant('bacon', 'au bacon croustillant', 'com bacon crocante', 'bacon', 360, 'g'),
      variant('frango', 'au poulet effiloché', 'com frango desfiado', 'cuisses de poulet désossées', 520, 'g'),
      variant('abobora', 'à la courge rôtie', 'com abóbora assada', 'courge cabotiá', 600, 'g'),
      variant('quiabo', 'au gombo grillé', 'com quiabo grelhado', 'gombos frais', 480, 'g'),
      variant('cogumelos', 'aux champignons', 'com cogumelos', 'champignons bruns', 520, 'g'),
      variant('castanha', 'aux noix du Brésil', 'com castanha-do-pará', 'noix du Brésil', 180, 'g'),
    ],
    stepsBeforeVariant: [
      'Rincer le riz jusqu’à ce que l’eau soit presque claire; faire suer oignons, ail et poivron dans l’huile, puis nacrer le riz pendant deux minutes.',
      'Verser le bouillon de légumes, couvrir et cuire à petit feu jusqu’à absorption presque complète, sans remuer afin de garder les grains séparés.',
    ],
    stepsAfterVariant: [
      'Ajouter les haricots cornille cuits et {main} préparé; rabattre délicatement le riz autour de la garniture puis chauffer cinq minutes à couvert.',
      'Ajouter le sel après dégustation, incorporer la moitié de la coriandre et de la ciboule puis laisser reposer dix minutes hors du feu.',
      'Aérer le baião avec une fourchette, terminer avec les herbes restantes et servir chaud sans laisser sécher le fond de la cocotte.',
    ],
    prepTime: 25, cookTime: 38, waitTime: 10, difficulty: 'Facile', budget: 'Petit', season: 'Toute l’année',
    baseCalories: 430, baseProtein: 15, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Les haricots déjà cuits rejoignent le riz en fin de cuisson pour conserver leur forme et éviter une masse pâteuse.',
    storage: 'Refroidir le riz rapidement, conserver deux jours au réfrigérateur puis réchauffer une seule fois jusqu’à ce qu’il soit fumant.',
    emoji: '🍚', palette: ['#A15D32', '#E8C56A'],
  },
  {
    key: 'galinhada-goiana',
    title: 'Galinhada goiana',
    nativeTitle: 'Galinhada goiana',
    region: 'Goiás et Centre-Ouest',
    style: 'Riz safrané cuit dans les sucs',
    category: 'Riz en cocotte',
    description: 'Le riz cuit directement dans un fond safrané de tomate et de poivron, puis reçoit une garniture dorée qui parfume chaque grain sans le détremper.',
    culturalNote: 'La galinhada est un repas collectif très présent à Goiás et dans le Minas Gerais; les versions goianas accueillent volontiers pequi ou guariroba aux côtés du poulet.',
    baseIngredients: ingredients(
      ['riz long', 360, 'g'], ['oignons', 200, 'g'], ['ail', 24, 'g'], ['tomates', 360, 'g'], ['poivron jaune', 180, 'g'],
      ['huile de colza', 50, 'ml'], ['bouillon de légumes', 900, 'ml'], ['curcuma moulu', 5, 'g'], ['persil plat', 22, 'g'], ['ciboule', 22, 'g'], ['sel fin', 10, 'g'],
    ),
    variants: [
      variant('caipira', 'au poulet fermier', 'com frango caipira', 'morceaux de poulet fermier avec os', 900, 'g'),
      variant('sobrecoxa', 'aux hauts de cuisse', 'com sobrecoxa', 'hauts de cuisse de poulet', 800, 'g'),
      variant('peito', 'au blanc de poulet', 'com peito de frango', 'blancs de poulet', 720, 'g'),
      variant('pequi', 'au poulet et pequi', 'com frango e pequi', 'cuisses de poulet au pequi', 850, 'g'),
      variant('guariroba', 'au poulet et guariroba', 'com frango e guariroba', 'poulet à la guariroba', 850, 'g'),
      variant('linguica', 'à la saucisse artisanale', 'com linguiça artesanal', 'linguiça de porc fraîche', 560, 'g'),
      variant('pato', 'au canard', 'com pato', 'cuisses de canard', 850, 'g'),
      variant('milho', 'au maïs frais', 'com milho verde', 'grains de maïs frais', 520, 'g'),
      variant('palmito', 'au cœur de palmier', 'com palmito', 'cœurs de palmier égouttés', 620, 'g'),
      variant('cogumelos', 'aux champignons', 'com cogumelos', 'pleurotes', 620, 'g'),
    ],
    stepsBeforeVariant: [
      'Faire suer oignons et poivron dans l’huile, ajouter l’ail et le curcuma puis cuire une minute avant d’incorporer les tomates concassées.',
      'Rincer le riz, l’ajouter au fond aromatique et le nacrer deux minutes; verser le bouillon puis porter à petite ébullition.',
    ],
    stepsAfterVariant: [
      'Répartir {main} préparé sur le riz, couvrir et cuire à feu doux jusqu’à absorption du bouillon et grains tendres mais encore séparés.',
      'Vérifier que la garniture est entièrement chaude, ajouter le sel puis laisser reposer dix minutes hors du feu sans soulever le couvercle.',
      'Aérer les grains à la fourchette, incorporer persil et ciboule ciselés puis servir la galinhada directement depuis la cocotte.',
    ],
    prepTime: 25, cookTime: 50, waitTime: 10, difficulty: 'Facile', budget: 'Moyen', season: 'Toute l’année',
    baseCalories: 390, baseProtein: 8, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'La garniture doit être dorée séparément: ses sucs donnent du relief au riz sans imposer une cuisson excessive à chaque variante.',
    storage: 'Refroidir rapidement, réfrigérer deux jours au maximum et réchauffer une seule fois jusqu’à chaleur fumante à cœur.',
    emoji: '🍗', palette: ['#D39A24', '#5D7135'],
  },
  {
    key: 'arroz-carreteiro',
    title: 'Arroz carreteiro',
    nativeTitle: 'Arroz carreteiro',
    region: 'Rio Grande do Sul et Pantanal',
    style: 'Riz rustique aux sucs de garniture',
    category: 'Riz en cocotte',
    description: 'Une garniture vivement saisie nourrit un riz cuit en une seule cocotte avec tomate, ail et poivron, pour un plat sec, savoureux et facile à partager.',
    culturalNote: 'Associé aux tropeiros et aux conducteurs de troupeaux du Sud, l’arroz carreteiro valorisait à l’origine le charque durable; les cuisines actuelles déclinent volontiers les restes de churrasco.',
    baseIngredients: ingredients(
      ['riz long', 360, 'g'], ['oignons', 220, 'g'], ['ail', 22, 'g'], ['tomates', 320, 'g'], ['poivron rouge', 160, 'g'],
      ['huile de colza', 45, 'ml'], ['bouillon de légumes', 850, 'ml'], ['persil plat', 24, 'g'], ['ciboule', 20, 'g'], ['poivre noir', 3, 'g'], ['sel fin', 8, 'g'],
    ),
    variants: [
      variant('charque', 'au charque traditionnel', 'com charque tradicional', 'charque de bœuf', 560, 'g', 'Dessaler le charque huit heures au réfrigérateur avec deux changements d’eau, le cuire jusqu’à tendreté puis l’effilocher en conservant ses sucs.', 480, 90),
      variant('carne-sol', 'à la carne de sol', 'com carne de sol', 'carne de sol dessalée', 560, 'g'),
      variant('churrasco', 'aux restes de churrasco', 'com sobras de churrasco', 'bœuf grillé cuit', 560, 'g'),
      variant('costela', 'à la côte de bœuf', 'com costela bovina', 'côtes de bœuf désossées', 680, 'g', undefined, undefined, 110),
      variant('linguica', 'à la linguiça', 'com linguiça', 'linguiça de porc fraîche', 500, 'g'),
      variant('porco', 'au porc rôti', 'com porco assado', 'épaule de porc cuite', 560, 'g'),
      variant('frango', 'au poulet rôti', 'com frango assado', 'poulet rôti cuit', 560, 'g'),
      variant('pinhao', 'aux pignons du Paraná', 'com pinhão', 'pignons du Paraná cuits', 500, 'g'),
      variant('cogumelos', 'aux champignons grillés', 'com cogumelos grelhados', 'champignons bruns', 620, 'g'),
      variant('jaca', 'au jacquier fumé', 'com jaca defumada', 'jacquier jeune égoutté', 620, 'g'),
    ],
    stepsBeforeVariant: [
      'Chauffer l’huile dans une cocotte large, faire blondir oignons et poivron, ajouter ail, tomates et poivre puis réduire jusqu’à évaporation du jus cru.',
      'Rincer le riz, le nacrer dans ce fond pendant deux minutes puis verser le bouillon chaud et porter à frémissement régulier.',
    ],
    stepsAfterVariant: [
      'Incorporer {main} préparé avec ses sucs, couvrir et cuire à petit feu jusqu’à ce que le riz absorbe le liquide sans attacher.',
      'Goûter avant d’ajouter le sel, retirer du feu et laisser reposer dix minutes à couvert pour uniformiser l’humidité des grains.',
      'Aérer à la fourchette, mélanger persil et ciboule puis servir chaud sans transformer le riz carreteiro en préparation crémeuse.',
    ],
    prepTime: 25, cookTime: 42, waitTime: 10, difficulty: 'Facile', budget: 'Petit', season: 'Toute l’année',
    baseCalories: 400, baseProtein: 8, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Les viandes salées doivent être goûtées avant l’assaisonnement final; leur teneur en sel varie fortement selon la préparation.',
    storage: 'Réfrigérer rapidement dans une boîte peu profonde, garder deux jours et réchauffer une seule fois jusqu’à vapeur visible.',
    emoji: '🥘', palette: ['#8B4329', '#D8A34D'],
  },
  {
    key: 'ensopado-mandioca',
    title: 'Ragoût brésilien de mandioca',
    nativeTitle: 'Ensopado de mandioca',
    region: 'Minas Gerais et intérieur du Brésil',
    style: 'Mandioca fondante et bouillon tomaté',
    category: 'Ragoûts de l’intérieur',
    description: 'La mandioca douce, entièrement cuite, libère son amidon dans un bouillon tomaté où une garniture braisée apporte profondeur et texture au repas.',
    culturalNote: 'La vaca atolada mineira associe traditionnellement côte de bœuf et mandioca; cette famille présente aussi des ensopados domestiques apparentés, construits sur la même cuisson sûre du tubercule.',
    baseIngredients: ingredients(
      ['manioc doux pelé', 900, 'g'], ['tomates', 420, 'g'], ['oignons', 240, 'g'], ['ail', 26, 'g'], ['huile de colza', 45, 'ml'],
      ['bouillon de légumes', 1.2, 'l'], ['paprika doux', 6, 'g'], ['ciboule', 24, 'g'], ['persil plat', 22, 'g'], ['sel fin', 10, 'g'],
    ),
    variants: [
      variant('costela-bovina', 'à la côte de bœuf', 'com costela bovina', 'côtes de bœuf', 900, 'g', undefined, undefined, 150),
      variant('acém', 'au paleron de bœuf', 'com acém bovino', 'paleron de bœuf', 820, 'g', undefined, undefined, 140),
      variant('musculo', 'au jarret de bœuf', 'com músculo bovino', 'jarret de bœuf désossé', 850, 'g', undefined, undefined, 150),
      variant('costela-porco', 'aux travers de porc', 'com costela suína', 'travers de porc', 850, 'g', undefined, undefined, 120),
      variant('pernil', 'à l’épaule de porc', 'com pernil suíno', 'épaule de porc', 820, 'g', undefined, undefined, 120),
      variant('frango', 'au poulet fermier', 'com frango caipira', 'morceaux de poulet fermier', 850, 'g'),
      variant('linguica', 'à la linguiça', 'com linguiça', 'linguiça de porc fraîche', 560, 'g'),
      variant('jaca', 'au jacquier jeune', 'com jaca verde', 'jacquier jeune égoutté', 700, 'g'),
      variant('cogumelos', 'aux pleurotes', 'com cogumelos', 'pleurotes', 680, 'g'),
      variant('feijao', 'aux haricots rouges', 'com feijão vermelho', 'haricots rouges cuits', 620, 'g'),
    ],
    stepsBeforeVariant: [
      'Couper le manioc doux pelé, retirer la fibre centrale visible puis le couvrir de bouillon et le faire bouillir jusqu’à tendreté complète; ne jamais le servir cru ou croquant.',
      'Dans une cocotte, chauffer l’huile, colorer oignons et ail, ajouter tomates et paprika puis réduire dix minutes jusqu’à obtenir un fond épais.',
    ],
    stepsAfterVariant: [
      'Ajouter {main} préparé, le manioc cuit et son bouillon; mijoter jusqu’à ce que la garniture soit tendre et que quelques morceaux de manioc lient naturellement la sauce.',
      'Ajouter le sel, vérifier la cuisson complète de chaque morceau puis écraser seulement deux morceaux de manioc si le bouillon reste trop fluide.',
      'Incorporer ciboule et persil hors du feu, laisser reposer cinq minutes puis servir le ragoût très chaud dans des assiettes creuses.',
    ],
    prepTime: 30, cookTime: 90, waitTime: 5, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Hiver',
    baseCalories: 360, baseProtein: 6, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Employer du manioc doux vendu pour l’alimentation et le cuire entièrement élimine toute dureté et garantit une texture sûre.',
    storage: 'Réfrigérer deux jours au maximum; réchauffer lentement jusqu’à frémissement en ajoutant un peu d’eau si la sauce a épaissi.',
    emoji: '🍲', palette: ['#8E5A2C', '#E0BC63'],
  },
  {
    key: 'escondidinho',
    title: 'Escondidinho de mandioca',
    nativeTitle: 'Escondidinho de mandioca',
    region: 'Pernambuco et Nordeste',
    style: 'Gratin de purée de manioc et garniture cachée',
    category: 'Gratins brésiliens',
    description: 'Une garniture assaisonnée est cachée entre deux couches de purée de manioc très lisse, puis gratinée pour former une surface dorée et un cœur moelleux.',
    culturalNote: 'L’escondidinho, dont la garniture est littéralement « cachée », est particulièrement associé au Nordeste et à la carne de sol; purées et farces varient dans les cuisines familiales.',
    baseIngredients: ingredients(
      ['manioc doux pelé', 1.1, 'kg'], ['lait entier', 260, 'ml'], ['beurre', 55, 'g'], ['oignons', 220, 'g'], ['ail', 22, 'g'],
      ['tomates', 320, 'g'], ['huile de colza', 35, 'ml'], ['fromage coalho râpé', 180, 'g'], ['ciboule', 22, 'g'], ['sel fin', 10, 'g'],
    ),
    variants: [
      variant('carne-sol', 'à la carne de sol', 'de carne de sol', 'carne de sol dessalée', 600, 'g'),
      variant('charque', 'au charque effiloché', 'de charque desfiado', 'charque de bœuf', 600, 'g', 'Dessaler le charque huit heures au réfrigérateur avec deux changements d’eau, le cuire jusqu’à tendreté puis l’effilocher soigneusement.', 480, 90),
      variant('frango', 'au poulet effiloché', 'de frango desfiado', 'cuisses de poulet désossées', 620, 'g'),
      variant('camarao', 'aux crevettes', 'de camarão', 'crevettes décortiquées', 600, 'g'),
      variant('bacalhau', 'à la morue', 'de bacalhau', 'morue dessalée', 620, 'g'),
      variant('linguica', 'à la linguiça', 'de linguiça', 'linguiça de porc fraîche', 560, 'g'),
      variant('cogumelos', 'aux champignons', 'de cogumelos', 'champignons bruns', 650, 'g'),
      variant('palmito', 'au cœur de palmier', 'de palmito', 'cœurs de palmier égouttés', 650, 'g'),
      variant('jaca', 'au jacquier', 'de jaca', 'jacquier jeune égoutté', 650, 'g'),
      variant('abobora', 'à la courge et au coalho', 'de abóbora e coalho', 'courge cabotiá', 700, 'g'),
    ],
    stepsBeforeVariant: [
      'Cuire le manioc doux pelé dans une grande casserole d’eau jusqu’à tendreté complète, retirer la fibre centrale puis l’écraser encore chaud avec lait, beurre et moitié du sel.',
      'Faire revenir oignons et ail dans l’huile, ajouter les tomates concassées puis réduire jusqu’à obtenir une base presque sèche qui ne détrempera pas le gratin.',
    ],
    stepsAfterVariant: [
      'Mélanger {main} préparé au fond tomaté avec la ciboule et le sel restant, puis étaler cette farce dans un plat sur une première couche de purée.',
      'Couvrir avec le reste de purée, répartir le fromage coalho râpé et gratiner jusqu’à surface dorée et température brûlante au centre.',
      'Laisser reposer dix minutes avant de découper, afin que les couches se stabilisent sans refroidir complètement le cœur du plat.',
    ],
    prepTime: 35, cookTime: 55, waitTime: 10, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année',
    baseCalories: 470, baseProtein: 12, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Une farce bien réduite et une purée chaude mais ferme donnent des parts nettes au lieu d’un gratin aqueux.',
    storage: 'Conserver deux jours au réfrigérateur et réchauffer au four jusqu’à ce que le centre soit très chaud; ne réchauffer qu’une fois.',
    emoji: '🧀', palette: ['#D99A3D', '#7A3F26'],
  },
  {
    key: 'bobo-baiano',
    title: 'Bobó de Bahia',
    nativeTitle: 'Bobó baiano',
    region: 'Bahia, Nordeste',
    style: 'Crème de manioc au coco et dendê',
    category: 'Crèmes salées afro-brésiliennes',
    description: 'Du manioc doux entièrement cuit est mixé avec lait de coco, tomate et dendê pour former une crème épaisse qui enrobe une garniture juste cuite.',
    culturalNote: 'Le bobó de camarão, emblématique à Bahia, conjugue mandioca et techniques afro-brésiliennes autour du coco et du dendê; des garnitures côtières voisines existent dans les foyers.',
    baseIngredients: ingredients(
      ['manioc doux pelé', 800, 'g'], ['lait de coco', 600, 'ml'], ['tomates', 420, 'g'], ['oignons', 240, 'g'], ['poivron rouge', 180, 'g'],
      ['huile de dendê', 55, 'ml'], ['ail', 24, 'g'], ['gingembre frais', 18, 'g'], ['coriandre fraîche', 28, 'g'], ['jus de citron vert', 45, 'ml'], ['sel fin', 10, 'g'],
    ),
    variants: [
      variant('camarao', 'aux crevettes', 'de camarão', 'grosses crevettes décortiquées', 680, 'g'),
      variant('siri', 'au crabe', 'de siri', 'chair de crabe cuite', 620, 'g'),
      variant('lagosta', 'à la langouste', 'de lagosta', 'queues de langouste décortiquées', 680, 'g'),
      variant('peixe', 'au poisson blanc', 'de peixe branco', 'filets de poisson blanc ferme', 720, 'g'),
      variant('bacalhau', 'à la morue', 'de bacalhau', 'morue dessalée', 650, 'g'),
      variant('frango', 'au poulet', 'de frango', 'hauts de cuisse de poulet', 720, 'g'),
      variant('palmito', 'au cœur de palmier', 'de palmito', 'cœurs de palmier égouttés', 680, 'g'),
      variant('banana', 'à la banane plantain', 'de banana-da-terra', 'bananes plantain mûres', 680, 'g'),
      variant('cogumelos', 'aux champignons', 'de cogumelos', 'pleurotes', 650, 'g'),
      variant('jaca', 'au jacquier', 'de jaca verde', 'jacquier jeune égoutté', 680, 'g'),
    ],
    stepsBeforeVariant: [
      'Cuire le manioc doux pelé dans l’eau bouillante jusqu’à ce qu’il s’écrase facilement, retirer la fibre centrale puis le mixer avec le lait de coco.',
      'Faire suer oignons, poivron, ail et gingembre dans la moitié du dendê, ajouter les tomates et réduire quinze minutes avant d’incorporer la crème de manioc.',
    ],
    stepsAfterVariant: [
      'Ajouter {main} préparé à la crème, laisser frémir doucement jusqu’à chaleur complète puis détendre seulement avec un peu d’eau de cuisson du manioc si nécessaire.',
      'Incorporer le dendê restant, le jus de citron vert et le sel; remuer sur feu doux pour obtenir une texture brillante sans faire trancher le coco.',
      'Ajouter la coriandre ciselée, reposer cinq minutes hors du feu puis servir le bobó chaud, assez épais pour napper la cuillère.',
    ],
    prepTime: 35, cookTime: 50, waitTime: 5, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année',
    baseCalories: 400, baseProtein: 6, familyScore: 4.9, batchable: true, leftoverFriendly: true,
    tip: 'Mixer le manioc lorsqu’il est encore chaud donne une crème lisse; toujours retirer sa fibre centrale dure avant cette étape.',
    storage: 'Conserver au froid un jour pour les produits marins et deux jours pour les autres variantes; réchauffer une seule fois à cœur.',
    emoji: '🥣', palette: ['#D16A23', '#F3C148'],
  },
  {
    key: 'caldeirada-amazonica',
    title: 'Caldeirada amazonienne',
    nativeTitle: 'Caldeirada amazônica',
    region: 'Amazonas et Pará, Norte',
    style: 'Bouillon de poisson, légumes et herbes amazoniennes',
    category: 'Poissons d’Amazonie',
    description: 'Un bouillon clair de tomate, poivron et chicorée amazonienne cuit une garniture de rivière en douceur, avec farine de manioc servie pour lier à table.',
    culturalNote: 'Les caldeiradas du Norte mettent en valeur les poissons d’eau douce et les herbes locales; espèces, accompagnements et acidité changent entre marchés de Manaus, Belém et Santarém.',
    baseIngredients: ingredients(
      ['tomates', 520, 'g'], ['oignons', 260, 'g'], ['poivron jaune', 180, 'g'], ['eau', 1.2, 'l'], ['huile de colza', 40, 'ml'],
      ['ail', 22, 'g'], ['chicorée amazonienne', 24, 'g'], ['coriandre fraîche', 28, 'g'], ['jus de citron vert', 50, 'ml'], ['farine de manioc grillée', 120, 'g'], ['sel fin', 10, 'g'],
    ),
    variants: [
      variant('tambaqui', 'au tambaqui', 'de tambaqui', 'darnes de tambaqui', 850, 'g'),
      variant('pirarucu', 'au pirarucu frais', 'de pirarucu fresco', 'filets de pirarucu frais', 800, 'g'),
      variant('tucunare', 'au tucunaré', 'de tucunaré', 'darnes de tucunaré', 850, 'g'),
      variant('surubim', 'au surubim', 'de surubim', 'filets de surubim', 800, 'g'),
      variant('dourada', 'à la dourada', 'de dourada', 'darnes de dourada amazonienne', 850, 'g'),
      variant('filhote', 'au filhote', 'de filhote', 'filets de filhote', 800, 'g'),
      variant('pacu', 'au pacu', 'de pacu', 'darnes de pacu', 850, 'g'),
      variant('jaraqui', 'au jaraqui', 'de jaraqui', 'jaraquis vidés', 900, 'g'),
      variant('camarao', 'aux crevettes d’eau douce', 'de camarão de rio', 'crevettes d’eau douce décortiquées', 700, 'g'),
      variant('banana', 'à la banane pacovã', 'de banana pacovã', 'bananes plantain pacovã', 720, 'g'),
    ],
    stepsBeforeVariant: [
      'Faire suer oignons et poivron dans l’huile, ajouter ail et tomates puis cuire dix minutes jusqu’à ce que les légumes rendent leur jus sans colorer.',
      'Verser l’eau, ajouter chicorée amazonienne et moitié de la coriandre puis faire frémir vingt minutes avant de filtrer seulement les tiges coriaces.',
    ],
    stepsAfterVariant: [
      'Plonger {main} préparé dans le bouillon et cuire à frémissement, jamais à gros bouillons, jusqu’à cuisson complète et texture encore moelleuse.',
      'Ajouter le jus de citron vert et le sel, goûter le bouillon puis remettre toute garniture réservée afin qu’aucun jus savoureux ne soit perdu.',
      'Parsemer de coriandre restante et servir aussitôt avec la farine de manioc grillée à part, chacun épaississant son propre bol.',
    ],
    prepTime: 30, cookTime: 42, difficulty: 'Facile', budget: 'Moyen', season: 'Toute l’année',
    baseCalories: 240, baseProtein: 5, familyScore: 4.8, batchable: false, leftoverFriendly: false,
    tip: 'Le frémissement protège la chair délicate; la farine de manioc reste séparée pour ne pas transformer toute la caldeirada en pâte.',
    storage: 'Réfrigérer au plus vite et consommer dans les vingt-quatre heures; porter doucement à chaleur complète sans recuire longuement le poisson.',
    emoji: '🐠', palette: ['#287C79', '#E7A838'],
  },
  {
    key: 'arroz-cuxa',
    title: 'Arroz de cuxá',
    nativeTitle: 'Arroz de cuxá',
    region: 'Maranhão, Nordeste',
    style: 'Riz à la vinagreira, sésame et crevette séchée',
    category: 'Riz régionaux',
    description: 'Le riz blanc reçoit une pâte acidulée de vinagreira, sésame, farine de manioc et crevettes séchées, puis une garniture cuite complète le repas maranhense.',
    culturalNote: 'Le cuxá est une signature du Maranhão, où la vinagreira rappelle des circulations africaines et portugaises; sa saveur acidulée accompagne volontiers poissons et fruits de mer.',
    baseIngredients: ingredients(
      ['riz long', 340, 'g'], ['feuilles de vinagreira', 300, 'g'], ['crevettes séchées', 110, 'g'], ['graines de sésame', 70, 'g'],
      ['farine de manioc grillée', 90, 'g'], ['oignons', 180, 'g'], ['ail', 18, 'g'], ['huile de colza', 45, 'ml'], ['eau', 850, 'ml'], ['coriandre fraîche', 22, 'g'], ['sel fin', 7, 'g'],
    ),
    variants: [
      variant('pescada', 'au merlu grillé', 'com pescada grelhada', 'filets de merlu', 700, 'g'),
      variant('serra', 'au maquereau roi', 'com peixe-serra', 'filets de maquereau', 700, 'g'),
      variant('corvina', 'à la corvine', 'com corvina', 'filets de corvine', 700, 'g'),
      variant('camarao', 'aux grosses crevettes', 'com camarão grande', 'grosses crevettes décortiquées', 650, 'g'),
      variant('caranguejo', 'au crabe', 'com caranguejo', 'chair de crabe cuite', 600, 'g'),
      variant('sururu', 'aux moules sururu', 'com sururu', 'moules nettoyées', 850, 'g'),
      variant('frango', 'au poulet rôti', 'com frango assado', 'hauts de cuisse de poulet', 700, 'g'),
      variant('carne-sol', 'à la carne de sol', 'com carne de sol', 'carne de sol dessalée', 600, 'g'),
      variant('abobora', 'à la courge rôtie', 'com abóbora assada', 'courge cabotiá', 650, 'g'),
      variant('quiabo', 'au gombo', 'com quiabo', 'gombos frais', 550, 'g'),
    ],
    stepsBeforeVariant: [
      'Rincer le riz puis le cuire à couvert dans 700 ml d’eau prélevée jusqu’à absorption; laisser reposer dix minutes et l’aérer à la fourchette.',
      'Blanchir la vinagreira, l’égoutter puis la hacher; piler sésame, crevettes séchées et farine de manioc avant de les faire revenir avec oignons, ail et huile.',
    ],
    stepsAfterVariant: [
      'Ajouter la vinagreira et l’eau restante au pilage, cuire jusqu’à pâte liée puis incorporer {main} préparé et tout son jus de cuisson.',
      'Mélanger cette préparation au riz chaud, ajouter le sel avec prudence car les crevettes séchées sont salées, puis chauffer cinq minutes.',
      'Terminer avec la coriandre ciselée, laisser reposer trois minutes et servir l’arroz de cuxá sans masquer son acidité végétale.',
    ],
    prepTime: 35, cookTime: 45, waitTime: 13, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Été',
    baseCalories: 430, baseProtein: 16, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Goûter avant de saler: la concentration des crevettes séchées varie et leur sel se diffuse pendant la cuisson du cuxá.',
    storage: 'Conserver au réfrigérateur un jour pour les variantes marines et deux jours pour les autres, puis réchauffer une seule fois.',
    emoji: '🌿', palette: ['#56763A', '#D09B40'],
  },
  {
    key: 'maria-isabel',
    title: 'Riz Maria Isabel',
    nativeTitle: 'Arroz Maria Isabel',
    region: 'Piauí, Nordeste',
    style: 'Riz aux sucs de viande ou de légumes',
    category: 'Riz régionaux',
    description: 'Le riz nacré absorbe un fond au rocou et les sucs d’une garniture saisie, donnant un plat sec, parfumé et nourrissant typique des tables du Piauí.',
    culturalNote: 'Maria Isabel est étroitement lié au Piauí et à la carne de sol; le nom désigne aujourd’hui un riz de partage dont les déclinaisons familiales suivent les produits disponibles.',
    baseIngredients: ingredients(
      ['riz long', 360, 'g'], ['oignons', 220, 'g'], ['ail', 22, 'g'], ['tomates', 300, 'g'], ['huile de colza', 45, 'ml'],
      ['graines de rocou', 10, 'g'], ['bouillon de légumes', 850, 'ml'], ['coriandre fraîche', 24, 'g'], ['ciboule', 24, 'g'], ['poivre noir', 3, 'g'], ['sel fin', 8, 'g'],
    ),
    variants: [
      variant('carne-sol', 'à la carne de sol', 'com carne de sol', 'carne de sol dessalée', 600, 'g'),
      variant('charque', 'au charque', 'com charque', 'charque de bœuf', 600, 'g', 'Dessaler le charque huit heures au réfrigérateur avec deux changements d’eau, le cuire à cœur puis l’effilocher en réservant ses sucs.', 480, 90),
      variant('cordeiro', 'à l’agneau', 'com cordeiro', 'épaule d’agneau', 650, 'g', undefined, undefined, 100),
      variant('cabrito', 'à la chèvre', 'com cabrito', 'épaule de chèvre', 650, 'g', undefined, undefined, 120),
      variant('frango', 'au poulet fermier', 'com frango caipira', 'morceaux de poulet fermier', 700, 'g'),
      variant('linguica', 'à la linguiça', 'com linguiça', 'linguiça de porc fraîche', 500, 'g'),
      variant('peixe', 'au poisson émietté', 'com peixe desfiado', 'filets de poisson blanc', 650, 'g'),
      variant('abobora', 'à la courge', 'com abóbora', 'courge cabotiá', 620, 'g'),
      variant('maxixe', 'au maxixe', 'com maxixe', 'maxixes frais', 520, 'g'),
      variant('cogumelos', 'aux champignons', 'com cogumelos', 'champignons bruns', 620, 'g'),
    ],
    stepsBeforeVariant: [
      'Chauffer l’huile avec les graines de rocou cinq minutes à feu doux, filtrer puis faire revenir oignons et ail dans cette huile colorée.',
      'Ajouter tomates et poivre, réduire dix minutes, incorporer le riz rincé et le nacrer jusqu’à ce que chaque grain soit brillant.',
    ],
    stepsAfterVariant: [
      'Ajouter {main} préparé, verser le bouillon chaud puis cuire à couvert et à feu doux jusqu’à absorption complète sans remuer continuellement.',
      'Goûter, ajouter le sel nécessaire puis laisser le riz reposer dix minutes hors du feu pour que les sucs se répartissent uniformément.',
      'Aérer à la fourchette, ajouter coriandre et ciboule puis servir Maria Isabel bien chaud avec une texture sèche et des grains séparés.',
    ],
    prepTime: 25, cookTime: 42, waitTime: 10, difficulty: 'Facile', budget: 'Petit', season: 'Toute l’année',
    baseCalories: 405, baseProtein: 8, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Le riz ne doit pas baigner: mesurer le bouillon et utiliser les sucs réservés permet de concentrer la saveur sans le rendre pâteux.',
    storage: 'Refroidir rapidement dans un contenant peu profond, garder deux jours au froid et réchauffer une seule fois jusqu’à vapeur visible.',
    emoji: '🍛', palette: ['#B25D32', '#DBB553'],
  },
  {
    key: 'rubacao-paraibano',
    title: 'Rubacão paraibano',
    nativeTitle: 'Rubacão paraibano',
    region: 'Paraíba, Nordeste',
    style: 'Riz crémeux aux haricots cornille',
    category: 'Riz et haricots',
    description: 'Riz et haricots cornille se lient dans une cocotte crémeuse parfumée de tomate, poivron et coriandre, puis accueillent une garniture préparée à part.',
    culturalNote: 'Le rubacão de Paraíba appartient à la famille nordestine des duos riz-haricot, mais sa texture volontiers plus humide et l’emploi fréquent de lait et queijo coalho le distinguent du baião.',
    baseIngredients: ingredients(
      ['riz long', 320, 'g'], ['haricots cornille cuits', 520, 'g'], ['lait entier', 320, 'ml'], ['oignons', 200, 'g'], ['ail', 20, 'g'],
      ['tomates', 340, 'g'], ['poivron vert', 160, 'g'], ['huile de colza', 40, 'ml'], ['bouillon de légumes', 620, 'ml'], ['coriandre fraîche', 26, 'g'], ['sel fin', 9, 'g'],
    ),
    variants: [
      variant('coalho', 'au queijo coalho', 'com queijo coalho', 'fromage coalho', 340, 'g'),
      variant('carne-sol', 'à la carne de sol', 'com carne de sol', 'carne de sol dessalée', 540, 'g'),
      variant('charque', 'au charque', 'com charque', 'charque de bœuf', 540, 'g', 'Dessaler le charque huit heures au réfrigérateur en renouvelant l’eau deux fois, le cuire jusqu’à tendreté puis l’effilocher.', 480, 90),
      variant('linguica', 'à la linguiça', 'com linguiça', 'linguiça de porc fraîche', 480, 'g'),
      variant('bacon', 'au bacon', 'com bacon', 'bacon', 360, 'g'),
      variant('frango', 'au poulet', 'com frango', 'hauts de cuisse de poulet', 620, 'g'),
      variant('camarao', 'aux crevettes', 'com camarão', 'crevettes décortiquées', 600, 'g'),
      variant('abobora', 'à la courge', 'com abóbora', 'courge cabotiá', 620, 'g'),
      variant('milho', 'au maïs vert', 'com milho verde', 'grains de maïs frais', 520, 'g'),
      variant('cogumelos', 'aux champignons', 'com cogumelos', 'pleurotes', 620, 'g'),
    ],
    stepsBeforeVariant: [
      'Faire suer oignons et poivron dans l’huile, ajouter ail et tomates puis réduire jusqu’à ce que le fond soit épais et ne sente plus la tomate crue.',
      'Ajouter le riz rincé et le bouillon, couvrir puis cuire à petit feu jusqu’à ce que les grains soient presque tendres et qu’un peu de liquide demeure.',
    ],
    stepsAfterVariant: [
      'Incorporer les haricots cornille cuits, le lait et {main} préparé; remuer délicatement et frémir jusqu’à une texture crémeuse mais non liquide.',
      'Ajouter le sel après dégustation, vérifier que toute la garniture est brûlante à cœur puis retirer la cocotte du feu.',
      'Mélanger la coriandre ciselée, reposer cinq minutes et servir le rubacão immédiatement afin de préserver son onctuosité.',
    ],
    prepTime: 25, cookTime: 42, waitTime: 5, difficulty: 'Facile', budget: 'Petit', season: 'Toute l’année',
    baseCalories: 470, baseProtein: 17, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Le lait s’ajoute après la cuisson principale du riz et ne doit jamais bouillir violemment, sous peine de séparer la texture.',
    storage: 'Conserver deux jours au froid et réchauffer une seule fois à feu doux avec une petite quantité d’eau pour détendre le riz.',
    emoji: '🥛', palette: ['#C98A48', '#EFE1B5'],
  },
  {
    key: 'tutu-mineiro',
    title: 'Tutu de haricots mineiro',
    nativeTitle: 'Tutu de feijão mineiro',
    region: 'Minas Gerais, Sudeste',
    style: 'Purée de haricots liée à la farine de manioc',
    category: 'Haricots et farofa',
    description: 'Des haricots bruns cuits sont mixés puis épaissis progressivement à la farine de manioc, avant de recevoir une garniture chaude et des herbes fraîches.',
    culturalNote: 'Le tutu de feijão est un pilier de la comida mineira; sa texture souple vient d’une incorporation mesurée de farine de manioc et il accompagne traditionnellement chou vert, œuf ou porc.',
    baseIngredients: ingredients(
      ['haricots bruns cuits', 900, 'g'], ['farine de manioc fine', 150, 'g'], ['oignons', 220, 'g'], ['ail', 24, 'g'], ['huile de colza', 45, 'ml'],
      ['eau chaude', 550, 'ml'], ['feuilles de laurier', 2, 'pièces'], ['ciboule', 24, 'g'], ['persil plat', 20, 'g'], ['poivre noir', 3, 'g'], ['sel fin', 8, 'g'],
    ),
    variants: [
      variant('linguica', 'à la linguiça', 'com linguiça', 'linguiça de porc fraîche', 480, 'g'),
      variant('torresmo', 'au porc croustillant', 'com torresmo', 'poitrine de porc', 480, 'g'),
      variant('costelinha', 'aux travers de porc', 'com costelinha', 'travers de porc', 650, 'g'),
      variant('lombo', 'au filet de porc', 'com lombo', 'filet de porc', 560, 'g'),
      variant('carne-sol', 'à la carne de sol', 'com carne de sol', 'carne de sol dessalée', 520, 'g'),
      variant('ovo', 'aux œufs', 'com ovos', 'œufs', 8, 'pièces'),
      variant('couve', 'au chou vert sauté', 'com couve refogada', 'chou vert émincé', 500, 'g'),
      variant('quiabo', 'au gombo grillé', 'com quiabo', 'gombos frais', 520, 'g'),
      variant('abobora', 'à la courge rôtie', 'com abóbora', 'courge cabotiá', 620, 'g'),
      variant('cogumelos', 'aux champignons', 'com cogumelos', 'champignons bruns', 600, 'g'),
    ],
    stepsBeforeVariant: [
      'Faire revenir oignons et ail dans l’huile, ajouter haricots bruns, laurier et eau chaude puis frémir quinze minutes avant de retirer le laurier.',
      'Mixer les haricots jusqu’à une purée homogène, la remettre à feu doux puis verser la farine de manioc en pluie tout en fouettant.',
    ],
    stepsAfterVariant: [
      'Cuire la purée cinq minutes en remuant jusqu’à texture souple, ajouter {main} préparé et vérifier que l’ensemble est très chaud à cœur.',
      'Assaisonner de poivre et de sel après avoir goûté la garniture, puis détendre avec une cuillerée d’eau chaude si le tutu devient trop ferme.',
      'Terminer avec ciboule et persil ciselés, servir aussitôt et ne pas laisser la farine continuer à gonfler dans la casserole chaude.',
    ],
    prepTime: 25, cookTime: 40, difficulty: 'Facile', budget: 'Petit', season: 'Toute l’année',
    baseCalories: 350, baseProtein: 16, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'La farine s’ajoute peu à peu: elle continue d’absorber après le feu et un tutu trop épais perd sa texture caractéristique.',
    storage: 'Réfrigérer deux jours puis réchauffer une seule fois à feu doux avec de l’eau, jusqu’à frémissement et texture souple.',
    emoji: '🫘', palette: ['#6C4932', '#C99955'],
  },
  {
    key: 'virado-paulista',
    title: 'Virado à paulista',
    nativeTitle: 'Virado à paulista',
    region: 'São Paulo, Sudeste',
    style: 'Assiette complète de haricots tournés et chou vert',
    category: 'Assiettes régionales',
    description: 'Une purée rustique de haricots liée à la farine de maïs est accompagnée de riz, chou vert sauté et d’une garniture cuite séparément.',
    culturalNote: 'Le virado à paulista est servi traditionnellement le lundi dans de nombreux restaurants de São Paulo; il réunit plusieurs composants plutôt qu’un ragoût unique et porte l’histoire bandeirante.',
    baseIngredients: ingredients(
      ['haricots bruns cuits', 760, 'g'], ['farine de maïs fine', 130, 'g'], ['riz long', 300, 'g'], ['chou vert émincé', 420, 'g'],
      ['oignons', 200, 'g'], ['ail', 24, 'g'], ['huile de colza', 55, 'ml'], ['eau', 850, 'ml'], ['ciboule', 20, 'g'], ['sel fin', 10, 'g'],
    ),
    variants: [
      variant('bisteca', 'à la côte de porc', 'com bisteca suína', 'côtes de porc', 720, 'g'),
      variant('linguica', 'à la linguiça', 'com linguiça', 'linguiça de porc fraîche', 520, 'g'),
      variant('torresmo', 'au porc croustillant', 'com torresmo', 'poitrine de porc', 520, 'g'),
      variant('ovo', 'aux œufs au plat', 'com ovos fritos', 'œufs', 8, 'pièces'),
      variant('frango', 'au poulet grillé', 'com frango grelhado', 'blancs de poulet', 700, 'g'),
      variant('carne', 'au bœuf grillé', 'com carne bovina', 'bavette de bœuf', 680, 'g'),
      variant('peixe', 'au poisson grillé', 'com peixe grelhado', 'filets de tilapia', 700, 'g'),
      variant('queijo', 'au queijo coalho', 'com queijo coalho', 'fromage coalho', 360, 'g'),
      variant('banana', 'à la banane plantain', 'com banana-da-terra', 'bananes plantain mûres', 650, 'g'),
      variant('cogumelos', 'aux champignons', 'com cogumelos', 'pleurotes', 620, 'g'),
    ],
    stepsBeforeVariant: [
      'Rincer le riz et le cuire à couvert dans 650 ml d’eau prélevée avec 4 g de sel; le laisser reposer dix minutes puis l’aérer sans ajouter de matière grasse.',
      'Faire revenir oignons et moitié de l’ail dans 30 ml d’huile prélevée, ajouter les haricots et l’eau restante puis les écraser grossièrement.',
    ],
    stepsAfterVariant: [
      'Verser la farine de maïs en pluie dans les haricots et cuire jusqu’à liaison; maintenir ce virado chaud pendant la préparation de {main}.',
      'Sauter le chou vert avec l’ail et l’huile restants, ajouter le sel restant puis vérifier la cuisson et la chaleur complète de {main} préparé.',
      'Dresser séparément riz, virado, chou vert et {main}, parsemer de ciboule et servir immédiatement sans mélanger les textures dans la casserole.',
    ],
    prepTime: 35, cookTime: 45, waitTime: 10, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année',
    baseCalories: 520, baseProtein: 18, familyScore: 4.8, batchable: false, leftoverFriendly: true,
    tip: 'Préparer chaque composant séparément conserve le contraste entre riz sec, haricots liés, chou vif et garniture dorée.',
    storage: 'Conserver les composants séparés deux jours au réfrigérateur et réchauffer chacun une seule fois jusqu’à chaleur complète.',
    emoji: '🍽️', palette: ['#4A6737', '#C28A46'],
  },
  {
    key: 'cuscuz-paulista',
    title: 'Cuscuz paulista salé',
    nativeTitle: 'Cuscuz paulista salgado',
    region: 'São Paulo, Sudeste',
    style: 'Semoule de maïs moulée aux légumes',
    category: 'Cuscuz et maïs',
    description: 'La farine de maïs floquée absorbe un bouillon tomaté riche en légumes et une garniture cuite, puis prend dans un moule avant un démoulage encore chaud.',
    culturalNote: 'Le cuscuz paulista dérive de pratiques de voyage et de métissages autochtones, africains et ibériques; sa forme moulée et ses garnitures salées le distinguent des couscous nordestins.',
    baseIngredients: ingredients(
      ['farine de maïs floquée', 360, 'g'], ['tomates', 520, 'g'], ['oignons', 220, 'g'], ['ail', 20, 'g'], ['petits pois', 180, 'g'],
      ['cœurs de palmier égouttés', 220, 'g'], ['olives vertes dénoyautées', 100, 'g'], ['huile d’olive', 55, 'ml'], ['bouillon de légumes', 850, 'ml'], ['persil plat', 24, 'g'], ['sel fin', 9, 'g'],
    ),
    variants: [
      variant('sardinha', 'aux sardines', 'de sardinha', 'sardines égouttées', 420, 'g'),
      variant('atum', 'au thon', 'de atum', 'thon au naturel égoutté', 420, 'g'),
      variant('camarao', 'aux crevettes', 'de camarão', 'crevettes décortiquées', 580, 'g'),
      variant('bacalhau', 'à la morue', 'de bacalhau', 'morue dessalée', 520, 'g'),
      variant('frango', 'au poulet', 'de frango', 'hauts de cuisse de poulet', 580, 'g'),
      variant('ovo', 'aux œufs', 'de ovos', 'œufs', 8, 'pièces'),
      variant('palmito', 'au cœur de palmier', 'de palmito', 'cœurs de palmier supplémentaires', 420, 'g'),
      variant('cogumelos', 'aux champignons', 'de cogumelos', 'champignons bruns', 580, 'g'),
      variant('pimentao', 'aux poivrons rôtis', 'de pimentões assados', 'poivrons rouges rôtis', 580, 'g'),
      variant('jaca', 'au jacquier', 'de jaca verde', 'jacquier jeune égoutté', 580, 'g'),
    ],
    stepsBeforeVariant: [
      'Faire suer oignons et ail dans l’huile d’olive, ajouter tomates concassées et bouillon puis cuire quinze minutes jusqu’à un fond goûteux.',
      'Ajouter petits pois, cœurs de palmier et olives, porter à frémissement puis verser progressivement la farine de maïs en remuant sans former de paquets.',
    ],
    stepsAfterVariant: [
      'Incorporer {main} préparé, cuire cinq minutes jusqu’à pâte épaisse et chaude, puis ajouter le sel après dégustation des olives et produits conservés.',
      'Mélanger le persil, tasser immédiatement la préparation dans un moule huilé et laisser reposer quinze minutes afin qu’elle se raffermisse.',
      'Démouler avec précaution sur un plat, vérifier que le centre reste chaud puis couper en parts nettes avec une lame humide.',
    ],
    prepTime: 35, cookTime: 40, waitTime: 15, difficulty: 'Intermédiaire', budget: 'Petit', season: 'Toute l’année',
    baseCalories: 390, baseProtein: 11, familyScore: 4.7, batchable: true, leftoverFriendly: true,
    tip: 'La farine doit être versée dans un liquide frémissant et la masse moulée immédiatement avant qu’elle ne commence à figer.',
    storage: 'Réfrigérer deux jours au maximum, ou un jour avec fruits de mer; réchauffer les parts une seule fois jusqu’à cœur chaud.',
    emoji: '🌽', palette: ['#D9A631', '#B54B32'],
  },
  {
    key: 'tucupi-jambu',
    title: 'Ragoût au tucupi et jambu',
    nativeTitle: 'Ensopado no tucupi com jambu',
    region: 'Pará, Norte',
    style: 'Bouillon jaune acidulé aux herbes amazoniennes',
    category: 'Cuisine amazonienne',
    description: 'Le tucupi pasteurisé est longuement bouilli avec ail et chicorée amazonienne avant de recevoir le jambu blanchi et une garniture cuite en sécurité.',
    culturalNote: 'Le pato no tucupi est emblématique du Círio de Nazaré à Belém; le tucupi issu du manioc exige une préparation maîtrisée et le jambu apporte son picotement caractéristique.',
    baseIngredients: ingredients(
      ['tucupi pasteurisé prêt à cuire', 1.4, 'l'], ['feuilles de jambu', 360, 'g'], ['ail', 28, 'g'], ['chicorée amazonienne', 26, 'g'],
      ['piment de cheiro', 18, 'g'], ['oignons', 180, 'g'], ['huile de colza', 35, 'ml'], ['eau', 450, 'ml'], ['coriandre fraîche', 22, 'g'], ['sel fin', 8, 'g'],
    ),
    variants: [
      variant('pato', 'au canard rôti', 'com pato assado', 'cuisses de canard', 900, 'g'),
      variant('peito-pato', 'au magret de canard', 'com peito de pato', 'magrets de canard', 760, 'g'),
      variant('frango', 'au poulet fermier', 'com frango caipira', 'morceaux de poulet fermier', 850, 'g'),
      variant('galinha', 'à la poule mijotée', 'com galinha', 'morceaux de poule', 900, 'g'),
      variant('pirarucu', 'au pirarucu', 'com pirarucu', 'filets de pirarucu frais', 760, 'g'),
      variant('tambaqui', 'au tambaqui', 'com tambaqui', 'darnes de tambaqui', 820, 'g'),
      variant('camarao', 'aux crevettes', 'com camarão', 'grosses crevettes décortiquées', 680, 'g'),
      variant('cogumelos', 'aux champignons', 'com cogumelos', 'pleurotes', 650, 'g'),
      variant('palmito', 'au cœur de palmier', 'com palmito', 'cœurs de palmier égouttés', 680, 'g'),
      variant('jaca', 'au jacquier', 'com jaca verde', 'jacquier jeune égoutté', 680, 'g'),
    ],
    stepsBeforeVariant: [
      'Verser le tucupi pasteurisé dans une grande cocotte avec ail, chicorée amazonienne, piment de cheiro, oignons et eau; faire bouillir à découvert trente minutes.',
      'Blanchir les feuilles de jambu cinq minutes dans une casserole d’eau bouillante séparée, les égoutter soigneusement puis les réserver sans eau crue.',
    ],
    stepsAfterVariant: [
      'Ajouter {main} préparé au tucupi bouillant et poursuivre à frémissement jusqu’à chaleur complète, en remettant tous les jus de cuisson réservés.',
      'Incorporer le jambu blanchi, l’huile et le sel puis cuire dix minutes supplémentaires afin de réunir le bouillon et la garniture.',
      'Ajouter la coriandre ciselée hors du feu, laisser reposer cinq minutes et servir le ragoût brûlant sans goûter aucun tucupi non bouilli.',
    ],
    prepTime: 30, cookTime: 70, waitTime: 5, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année',
    baseCalories: 220, baseProtein: 5, familyScore: 4.9, batchable: true, leftoverFriendly: true,
    tip: 'Acheter du tucupi alimentaire pasteurisé et respecter l’ébullition indiquée; ne jamais substituer un jus de manioc cru.',
    storage: 'Conserver deux jours au réfrigérateur et porter de nouveau à frémissement complet une seule fois avant consommation.',
    emoji: '🦆', palette: ['#E1B52F', '#50753B'],
  },
  {
    key: 'vatapa-baiano',
    title: 'Vatapá de Bahia',
    nativeTitle: 'Vatapá baiano',
    region: 'Bahia, Nordeste',
    style: 'Crème de pain, coco, dendê et fruits secs',
    category: 'Crèmes salées afro-brésiliennes',
    description: 'Du pain trempé est mixé avec lait de coco, cacahuète, cajou et crevette séchée, puis longuement remué au dendê autour d’une garniture cuite.',
    culturalNote: 'Le vatapá baiano est une préparation afro-brésilienne majeure, servie avec acarajé ou comme composant de repas; son onctuosité vient du pain, du coco et d’un pilage aromatique.',
    baseIngredients: ingredients(
      ['pain de blé rassis', 360, 'g'], ['lait de coco', 750, 'ml'], ['crevettes séchées', 120, 'g'], ['cacahuètes grillées', 100, 'g'],
      ['noix de cajou', 100, 'g'], ['huile de dendê', 70, 'ml'], ['oignons', 240, 'g'], ['ail', 20, 'g'], ['gingembre frais', 20, 'g'], ['coriandre fraîche', 24, 'g'], ['sel fin', 6, 'g'],
    ),
    variants: [
      variant('camarao', 'aux crevettes fraîches', 'com camarão fresco', 'grosses crevettes décortiquées', 620, 'g'),
      variant('siri', 'au crabe', 'com siri', 'chair de crabe cuite', 580, 'g'),
      variant('lagosta', 'à la langouste', 'com lagosta', 'queues de langouste décortiquées', 620, 'g'),
      variant('peixe', 'au poisson blanc', 'com peixe branco', 'filets de poisson blanc ferme', 660, 'g'),
      variant('bacalhau', 'à la morue', 'com bacalhau', 'morue dessalée', 600, 'g'),
      variant('frango', 'au poulet', 'com frango', 'hauts de cuisse de poulet', 650, 'g'),
      variant('polvo', 'au poulpe', 'com polvo', 'poulpe nettoyé', 700, 'g', undefined, undefined, 90),
      variant('sururu', 'aux moules sururu', 'com sururu', 'moules nettoyées', 800, 'g'),
      variant('atum', 'au thon', 'com atum', 'filets de thon', 620, 'g'),
      variant('misto', 'aux fruits de mer', 'com frutos do mar', 'mélange de poisson, crevettes et moules', 720, 'g'),
    ],
    stepsBeforeVariant: [
      'Déchirer le pain, le couvrir de lait de coco et laisser reposer vingt minutes; mixer ensuite avec crevettes séchées, cacahuètes et noix de cajou.',
      'Faire suer oignons, ail et gingembre dans la moitié du dendê, verser le mélange mixé puis cuire à feu doux en remuant constamment.',
    ],
    stepsAfterVariant: [
      'Incorporer {main} préparé avec son jus et poursuivre la cuisson jusqu’à crème épaisse, brillante et entièrement chaude, sans laisser accrocher le fond.',
      'Ajouter le dendê restant et le sel après dégustation des crevettes séchées, puis remuer encore cinq minutes pour cuire complètement le pain.',
      'Terminer avec la coriandre ciselée, laisser reposer cinq minutes et servir le vatapá chaud en signalant clairement ses allergènes multiples.',
    ],
    prepTime: 35, cookTime: 45, waitTime: 25, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Toute l’année',
    baseCalories: 570, baseProtein: 18, familyScore: 4.9, batchable: true, leftoverFriendly: true,
    tip: 'Remuer jusqu’au fond pendant toute la réduction empêche le pain et les fruits secs de brûler dans cette crème très dense.',
    storage: 'Réfrigérer au maximum vingt-quatre heures, réchauffer une seule fois à feu doux jusqu’à frémissement et ne jamais servir tiède.',
    emoji: '🥜', palette: ['#D57425', '#E3B540'],
  },
  {
    key: 'caruru-baiano',
    title: 'Caruru de gombo',
    nativeTitle: 'Caruru de quiabo',
    region: 'Bahia, Nordeste',
    style: 'Gombo au dendê, crevette séchée et fruits secs',
    category: 'Cuisine afro-brésilienne',
    description: 'Le gombo finement taillé cuit au dendê avec crevette séchée, cacahuète et cajou jusqu’à une liaison naturelle, puis reçoit une garniture séparée.',
    culturalNote: 'À Bahia, le caruru est lié aux célébrations de Cosme et Damião et aux cuisines de matrice africaine; sa texture vient du gombo lui-même, non d’une farine ajoutée.',
    baseIngredients: ingredients(
      ['gombos frais', 900, 'g'], ['crevettes séchées', 120, 'g'], ['cacahuètes grillées', 90, 'g'], ['noix de cajou', 90, 'g'],
      ['huile de dendê', 70, 'ml'], ['oignons', 240, 'g'], ['ail', 22, 'g'], ['gingembre frais', 18, 'g'], ['eau chaude', 550, 'ml'], ['jus de citron vert', 35, 'ml'], ['sel fin', 6, 'g'],
    ),
    variants: [
      variant('camarao', 'aux crevettes fraîches', 'com camarão fresco', 'grosses crevettes décortiquées', 620, 'g'),
      variant('siri', 'au crabe', 'com siri', 'chair de crabe cuite', 580, 'g'),
      variant('peixe', 'au poisson blanc', 'com peixe branco', 'filets de poisson blanc ferme', 650, 'g'),
      variant('bacalhau', 'à la morue', 'com bacalhau', 'morue dessalée', 600, 'g'),
      variant('frango', 'au poulet', 'com frango', 'hauts de cuisse de poulet', 650, 'g'),
      variant('carne-sol', 'à la carne de sol', 'com carne de sol', 'carne de sol dessalée', 580, 'g'),
      variant('polvo', 'au poulpe', 'com polvo', 'poulpe nettoyé', 700, 'g', undefined, undefined, 90),
      variant('sururu', 'aux moules sururu', 'com sururu', 'moules nettoyées', 800, 'g'),
      variant('cogumelo', 'aux champignons', 'com cogumelos', 'pleurotes', 620, 'g'),
      variant('banana', 'à la banane plantain', 'com banana-da-terra', 'bananes plantain mûres', 650, 'g'),
    ],
    stepsBeforeVariant: [
      'Laver et sécher parfaitement les gombos, retirer leurs extrémités puis les émincer finement; piler crevettes séchées, cacahuètes et noix de cajou.',
      'Faire suer oignons, ail et gingembre dans la moitié du dendê, ajouter le pilage puis l’eau chaude et cuire dix minutes en remuant.',
    ],
    stepsAfterVariant: [
      'Ajouter les gombos et {main} préparé, verser le dendê restant puis mijoter en remuant jusqu’à gombos tendres et sauce naturellement liée.',
      'Ajouter le jus de citron vert et le sel après avoir goûté les crevettes séchées, puis vérifier que toute la garniture est chaude à cœur.',
      'Reposer cinq minutes hors du feu et servir le caruru chaud sans ajouter de farine, afin de conserver la texture propre au gombo.',
    ],
    prepTime: 35, cookTime: 42, waitTime: 5, difficulty: 'Intermédiaire', budget: 'Moyen', season: 'Été',
    baseCalories: 420, baseProtein: 16, familyScore: 4.8, batchable: true, leftoverFriendly: true,
    tip: 'Sécher les gombos avant de les couper puis les cuire sans excès d’eau permet de contrôler leur mucilage sans le supprimer.',
    storage: 'Conserver un jour au réfrigérateur avec produits marins et deux jours autrement; réchauffer une seule fois jusqu’à frémissement.',
    emoji: '🌿', palette: ['#5E7B36', '#D47725'],
  },
  {
    key: 'peixe-na-telha',
    title: 'Poisson na telha',
    nativeTitle: 'Peixe na telha',
    region: 'Goiás, Tocantins et Centre-Ouest',
    style: 'Poisson en sauce cuit dans un récipient d’argile',
    category: 'Poissons de rivière',
    description: 'Des darnes de poisson sont cuites dans une sauce de tomate, poivron et lait de coco, traditionnellement présentée dans une longue pièce d’argile en forme de tuile.',
    culturalNote: 'Le peixe na telha est associé aux restaurants de Goiás et du bassin Araguaia-Tocantins; aujourd’hui, une terrine alimentaire remplace en sécurité les anciennes tuiles de construction.',
    baseIngredients: ingredients(
      ['tomates', 560, 'g'], ['oignons', 260, 'g'], ['poivron rouge', 200, 'g'], ['lait de coco', 420, 'ml'], ['huile d’olive', 55, 'ml'],
      ['ail', 22, 'g'], ['jus de citron vert', 50, 'ml'], ['coriandre fraîche', 26, 'g'], ['ciboule', 22, 'g'], ['paprika doux', 6, 'g'], ['sel fin', 10, 'g'],
    ),
    variants: [
      variant('pintado', 'au pintado', 'de pintado', 'darnes de pintado', 850, 'g'),
      variant('surubim', 'au surubim', 'de surubim', 'filets de surubim', 800, 'g'),
      variant('tucunare', 'au tucunaré', 'de tucunaré', 'darnes de tucunaré', 850, 'g'),
      variant('dourado', 'au dourado', 'de dourado', 'darnes de dourado de rivière', 850, 'g'),
      variant('pacu', 'au pacu', 'de pacu', 'darnes de pacu', 850, 'g'),
      variant('tambaqui', 'au tambaqui', 'de tambaqui', 'darnes de tambaqui', 850, 'g'),
      variant('pirarucu', 'au pirarucu', 'de pirarucu', 'filets de pirarucu frais', 800, 'g'),
      variant('tilapia', 'à la tilápia', 'de tilápia', 'filets de tilapia', 800, 'g'),
      variant('traira', 'à la traíra désarêtée', 'de traíra sem espinhas', 'filets de traíra désarêtés', 800, 'g'),
      variant('barbado', 'au poisson-chat barbado', 'de barbado', 'filets de poisson-chat barbado', 800, 'g'),
    ],
    stepsBeforeVariant: [
      'Employer une terrine d’argile certifiée alimentaire, jamais une tuile de construction; y faire suer oignons, poivron et ail dans l’huile d’olive.',
      'Ajouter tomates et paprika, cuire quinze minutes puis verser le lait de coco et porter à très léger frémissement sans le faire trancher.',
    ],
    stepsAfterVariant: [
      'Disposer {main} préparé dans la sauce, couvrir et cuire doucement jusqu’à chair opaque, détachable et température sûre au centre des morceaux épais.',
      'Ajouter jus de citron vert et sel, incliner le récipient pour répartir la sauce puis vérifier une dernière fois l’absence d’arêtes perceptibles.',
      'Parsemer de coriandre et ciboule ciselées, reposer cinq minutes puis servir dans la terrine chaude posée sur un support résistant.',
    ],
    prepTime: 30, cookTime: 40, waitTime: 5, difficulty: 'Facile', budget: 'Moyen', season: 'Toute l’année',
    baseCalories: 300, baseProtein: 6, familyScore: 4.8, batchable: false, leftoverFriendly: false,
    tip: 'Une terrine alimentaire moderne donne la même inertie thermique sans le risque chimique d’une véritable tuile de toiture.',
    storage: 'Transférer hors de la terrine, réfrigérer sous deux heures et consommer sous vingt-quatre heures après un seul réchauffage complet.',
    emoji: '🐟', palette: ['#B94D32', '#E1A13B'],
  },
]

const buildDinnerRecipe = (
  family: BrazilianDinnerFamily,
  selected: BrazilianDinnerVariant,
  familyIndex: number,
  variantIndex: number,
): BrazilianDinnerRecipe => {
  const recipeNumber = 401 + familyIndex * 10 + variantIndex
  const title = family.title + ' — ' + selected.label
  const finalIngredients = [...family.baseIngredients, selected.ingredient].map((value) => ({ ...value }))
  const diet = inferDiet(finalIngredients)
  const [variantCalories, variantProtein] = nutritionFor(selected.ingredient.item)
  const waitTime = (family.waitTime ?? 0) + (selected.waitTime ?? 0)
  const cookTime = selected.cookTime ?? family.cookTime
  const firstFinishingStep = fillMain(family.stepsAfterVariant[0], selected.ingredient.item)
  const finalSauceSafetyNote = !finalSauceCookingFamilies.has(family.key)
    ? ''
    : /mélange de poisson, crevettes et moules/iu.test(selected.ingredient.item)
      ? ' Vérifier que le poisson est opaque, les crevettes fermes et les moules ouvertes; jeter toute moule restée fermée.'
      : /chair de crabe cuite|sardines égouttées|thon au naturel égoutté/iu.test(selected.ingredient.item)
        ? ' Réchauffer cette garniture déjà cuite jusqu’à ce qu’elle soit fumante, sans prolonger ensuite le frémissement.'
      : bivalvePattern.test(selected.ingredient.item)
        ? ' Poursuivre jusqu’à ouverture des coquillages et jeter toute coquille restée fermée après cuisson.'
        : cephalopodPattern.test(selected.ingredient.item)
          ? ' Poursuivre à frémissement jusqu’à ce que la chair soit opaque et tendre, jamais simplement saisie en surface.'
        : crustaceanPattern.test(selected.ingredient.item)
          ? ' Poursuivre jusqu’à ce que la chair soit opaque et ferme jusque dans sa partie la plus épaisse.'
          : fishPattern.test(selected.ingredient.item) && !/opaque/iu.test(firstFinishingStep)
            ? ' Poursuivre jusqu’à ce que la chair soit opaque et se détache en lamelles sans zone translucide.'
            : ''
  const hasAnimalCookingJuice = !finalSauceCookingFamilies.has(family.key) && (meatPattern.test(selected.ingredient.item)
    || fishPattern.test(selected.ingredient.item)
    || crustaceanPattern.test(selected.ingredient.item)
    || molluscPattern.test(selected.ingredient.item))
    && (!selected.preparation || /jus|sucs?|bouillon|liquide/iu.test(selected.preparation))
  const reuseJuiceNote = hasAnimalCookingJuice && !/jus|sucs?|liquide/iu.test(firstFinishingStep)
    ? ' Incorporer à cette étape les sucs ou liquides filtrés explicitement réservés pendant la préparation.'
    : ''

  return {
    id: 'br-' + String(recipeNumber).padStart(3, '0') + '-dinner-' + family.key + '-' + selected.key,
    slug: 'br-' + slugify(title),
    country: 'BR',
    region: family.region,
    style: family.style,
    role: 'Repas complet',
    familyKey: 'br-dinner-' + family.key,
    title,
    nativeTitle: family.nativeTitle + ' · ' + selected.nativeLabel,
    romanizedTitle: romanizePortuguese(family.nativeTitle + ' — ' + selected.nativeLabel),
    description: family.description + ' Cette variante emploie précisément la garniture « ' + selected.ingredient.item + ' » pour quatre personnes.',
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
      family.stepsBeforeVariant[0],
      family.stepsBeforeVariant[1],
      safeVariantPreparation(family, selected),
      firstFinishingStep + finalSauceSafetyNote + reuseJuiceNote,
      fillMain(family.stepsAfterVariant[1], selected.ingredient.item),
      fillMain(family.stepsAfterVariant[2], selected.ingredient.item),
    ],
    tags: unique(['Brésil', 'dîner', 'cuisine régionale', family.region, family.category.toLowerCase()]),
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

export const brazilianDinnerRecipes: BrazilianDinnerRecipe[] = families.flatMap((family, familyIndex) =>
  family.variants.map((selected, variantIndex) =>
    buildDinnerRecipe(family, selected, familyIndex, variantIndex),
  ),
)

export const brazilianDinnerPhotoQueries: Record<string, readonly string[]> = {
  'br-dinner-feijoada-brasileira': [
    'Feijoada brasileira black beans Brazil food Wikimedia Commons',
    'Feijoada carioca traditional Brazilian cuisine Wikimedia Commons',
    'Brazilian feijoada rice farofa orange Wikimedia Commons',
  ],
  'br-dinner-moqueca-baiana': [
    'Moqueca baiana dendê coconut fish Wikimedia Commons',
    'Bahia shrimp moqueca Brazilian food Wikimedia Commons',
    'Traditional moqueca Salvador Bahia Wikimedia Commons',
  ],
  'br-dinner-moqueca-capixaba': [
    'Moqueca capixaba panela de barro Wikimedia Commons',
    'Espírito Santo fish moqueca urucum Wikimedia Commons',
    'Traditional moqueca capixaba Brazil Wikimedia Commons',
  ],
  'br-dinner-baiao-de-dois': [
    'Baião de dois Ceará Brazilian cuisine Wikimedia Commons',
    'Baiao de dois rice beans queijo coalho Wikimedia Commons',
    'Traditional baião de dois Nordeste food Wikimedia Commons',
  ],
  'br-dinner-galinhada-goiana': [
    'Galinhada goiana chicken rice pequi Wikimedia Commons',
    'Brazilian galinhada Goiás food Wikimedia Commons',
    'Traditional galinhada rice chicken Brazil Wikimedia Commons',
  ],
  'br-dinner-arroz-carreteiro': [
    'Arroz carreteiro Rio Grande do Sul Wikimedia Commons',
    'Brazilian carreteiro rice charque Wikimedia Commons',
    'Traditional arroz de carreteiro Brazil Wikimedia Commons',
  ],
  'br-dinner-ensopado-mandioca': [
    'Vaca atolada mandioca beef stew Wikimedia Commons',
    'Brazilian cassava meat stew Minas Gerais Wikimedia Commons',
    'Traditional vaca atolada comida mineira Wikimedia Commons',
  ],
  'br-dinner-escondidinho': [
    'Escondidinho de carne seca mandioca Wikimedia Commons',
    'Brazilian escondidinho cassava gratin Wikimedia Commons',
    'Escondidinho Pernambuco traditional food Wikimedia Commons',
  ],
  'br-dinner-bobo-baiano': [
    'Bobó de camarão Bahia Wikimedia Commons',
    'Brazilian shrimp bobo cassava coconut Wikimedia Commons',
    'Traditional bobó baiano dendê Wikimedia Commons',
  ],
  'br-dinner-caldeirada-amazonica': [
    'Caldeirada de tambaqui Amazonas Wikimedia Commons',
    'Amazonian fish stew Brazil Wikimedia Commons',
    'Caldeirada paraense peixe Brazilian food Wikimedia Commons',
  ],
  'br-dinner-arroz-cuxa': [
    'Arroz de cuxá Maranhão Wikimedia Commons',
    'Cuxá vinagreira sesame shrimp Brazil Wikimedia Commons',
    'Traditional Maranhão arroz cuxa food Wikimedia Commons',
  ],
  'br-dinner-maria-isabel': [
    'Arroz Maria Isabel Piauí Wikimedia Commons',
    'Maria Isabel rice carne de sol Brazil Wikimedia Commons',
    'Traditional Piauí Maria Isabel food Wikimedia Commons',
  ],
  'br-dinner-rubacao-paraibano': [
    'Rubacão paraibano rice beans Wikimedia Commons',
    'Rubacao Paraíba queijo coalho Wikimedia Commons',
    'Traditional rubacão Brazilian food Wikimedia Commons',
  ],
  'br-dinner-tutu-mineiro': [
    'Tutu de feijão Minas Gerais Wikimedia Commons',
    'Brazilian tutu mineiro beans cassava flour Wikimedia Commons',
    'Traditional comida mineira tutu de feijao Wikimedia Commons',
  ],
  'br-dinner-virado-paulista': [
    'Virado à paulista traditional plate Wikimedia Commons',
    'Brazilian virado paulista beans pork Wikimedia Commons',
    'São Paulo virado food Wikimedia Commons',
  ],
  'br-dinner-cuscuz-paulista': [
    'Cuscuz paulista savory corn Wikimedia Commons',
    'Brazilian cuscuz paulista sardines Wikimedia Commons',
    'Traditional São Paulo cuscuz food Wikimedia Commons',
  ],
  'br-dinner-tucupi-jambu': [
    'Pato no tucupi jambu Pará Wikimedia Commons',
    'Brazilian tucupi duck Belém food Wikimedia Commons',
    'Traditional pato no tucupi Círio Wikimedia Commons',
  ],
  'br-dinner-vatapa-baiano': [
    'Vatapá baiano dendê coconut Wikimedia Commons',
    'Brazilian vatapa Bahia food Wikimedia Commons',
    'Traditional vatapá Salvador Wikimedia Commons',
  ],
  'br-dinner-caruru-baiano': [
    'Caruru de quiabo Bahia Wikimedia Commons',
    'Brazilian caruru okra dendê Wikimedia Commons',
    'Traditional caruru baiano food Wikimedia Commons',
  ],
  'br-dinner-peixe-na-telha': [
    'Peixe na telha Goiás Wikimedia Commons',
    'Brazilian fish clay dish peixe na telha Wikimedia Commons',
    'Traditional peixe na telha Araguaia Wikimedia Commons',
  ],
}

const ids = brazilianDinnerRecipes.map(({ id }) => id)
const slugs = brazilianDinnerRecipes.map(({ slug }) => slug)
const titles = brazilianDinnerRecipes.map(({ title }) => title)
const nativeTitles = brazilianDinnerRecipes.map(({ nativeTitle }) => nativeTitle)
const romanizedTitles = brazilianDinnerRecipes.map(({ romanizedTitle }) => romanizedTitle)
const familyKeys = new Set(brazilianDinnerRecipes.map(({ familyKey }) => familyKey))
const photoFamilyKeys = Object.keys(brazilianDinnerPhotoQueries)

if (families.length !== 20 || families.some(({ variants }) => variants.length !== 10)) {
  throw new Error('Les dîners brésiliens doivent contenir exactement 20 familles de 10 variantes.')
}

if (families.some(({ variants }) =>
  new Set(variants.map(({ key }) => key)).size !== 10
  || new Set(variants.map(({ label }) => label)).size !== 10
  || new Set(variants.map(({ nativeLabel }) => nativeLabel)).size !== 10
  || new Set(variants.map(({ ingredient: { item } }) => item)).size !== 10
)) {
  throw new Error('Chaque famille brésilienne du soir doit proposer dix variantes culinaires réellement distinctes.')
}

if (brazilianDinnerRecipes.length !== 200
  || brazilianDinnerRecipes.some((recipe) => recipe.country !== 'BR' || recipe.mealTypes.join('|') !== 'dinner')) {
  throw new Error('Le catalogue brésilien du soir doit contenir exactement 200 dîners BR.')
}

if (!ids[0]?.startsWith('br-401-') || !ids[199]?.startsWith('br-600-')
  || ids.some((id, index) => Number(id.split('-')[1]) !== 401 + index)) {
  throw new Error('La plage stable des identifiants brésiliens du soir doit aller sans rupture de br-401 à br-600.')
}

for (const values of [ids, slugs, titles, nativeTitles, romanizedTitles]) {
  if (new Set(values).size !== brazilianDinnerRecipes.length) {
    throw new Error('Les identifiants, slugs et titres des dîners brésiliens doivent être uniques.')
  }
}

if (slugs.some((slug) => !slug.startsWith('br-'))
  || [...familyKeys].some((key) => !key.startsWith('br-dinner-'))) {
  throw new Error('Tous les slugs et familyKey des dîners brésiliens doivent employer le préfixe br-.')
}

const editorialFailures = brazilianDinnerRecipes.filter((recipe) =>
  recipe.description.length <= 90
  || recipe.culturalNote.length <= 90
  || recipe.ingredients.length < 6
  || recipe.ingredients.some(({ item, quantity }) => !item.trim() || quantity === null || !Number.isFinite(quantity) || quantity <= 0)
  || recipe.steps.length < 5
  || recipe.steps.some((step) => step.trim().length <= 35 || step.includes('{main}'))
  || recipe.totalTime < recipe.prepTime + recipe.cookTime
  || recipe.calories < 300 || recipe.calories > 900
  || recipe.protein < 8 || recipe.protein > 70,
)

if (editorialFailures.length > 0) {
  throw new Error(`Chaque dîner brésilien doit respecter les exigences éditoriales, quantitatives, nutritionnelles et culinaires complètes: ${editorialFailures.map(({ id }) => id).join(', ')}.`)
}

if (familyKeys.size !== 20
  || photoFamilyKeys.length !== 20
  || photoFamilyKeys.some((key) => !familyKeys.has(key))
  || [...familyKeys].some((key) => (brazilianDinnerPhotoQueries[key]?.length ?? 0) < 3)) {
  throw new Error('Les 20 familles brésiliennes du soir doivent chacune avoir au moins trois requêtes photo Wikimedia explicites.')
}
