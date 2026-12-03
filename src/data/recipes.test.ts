import { describe, expect, it } from 'vitest'

import type { CountryCode, MealType } from '../types'
import { algerianRecipes, brazilianRecipes, chineseRecipes, frenchRecipes, swissRecipes, indianRecipes, israeliRecipes, italianRecipes, japaneseRecipes, koreanRecipes, recipePhotoQueries, recipes, recipesByCountry, russianRecipes, thaiRecipes } from './recipes'

const countries: CountryCode[] = ['JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP']

describe('catalogue multi-pays', () => {
  it('exporte exactement 800 recettes pour chacune des vingt-neuf cuisines', () => {
    expect(recipes).toHaveLength(23200)
    expect(swissRecipes).toHaveLength(800)
    expect(recipesByCountry.CH).toBe(swissRecipes)
    expect(swissRecipes.every((recipe) => recipe.country === 'CH')).toBe(true)
    expect(frenchRecipes).toHaveLength(800)
    expect(recipesByCountry.FR).toBe(frenchRecipes)
    expect(frenchRecipes.every((recipe) => recipe.country === 'FR')).toBe(true)
    expect(japaneseRecipes).toHaveLength(800)
    expect(thaiRecipes).toHaveLength(800)
    expect(chineseRecipes).toHaveLength(800)
    expect(koreanRecipes).toHaveLength(800)
    expect(algerianRecipes).toHaveLength(800)
    expect(italianRecipes).toHaveLength(800)
    expect(indianRecipes).toHaveLength(800)
    expect(brazilianRecipes).toHaveLength(800)
    expect(russianRecipes).toHaveLength(800)
    expect(israeliRecipes).toHaveLength(800)
    expect(recipesByCountry.JP).toBe(japaneseRecipes)
    expect(recipesByCountry.TH).toBe(thaiRecipes)
    expect(recipesByCountry.CN).toBe(chineseRecipes)
    expect(recipesByCountry.KR).toBe(koreanRecipes)
    expect(recipesByCountry.DZ).toBe(algerianRecipes)
    expect(recipesByCountry.IT).toBe(italianRecipes)
    expect(recipesByCountry.IN).toBe(indianRecipes)
    expect(recipesByCountry.BR).toBe(brazilianRecipes)
    expect(recipesByCountry.RU).toBe(russianRecipes)
    expect(recipesByCountry.IL).toBe(israeliRecipes)
    expect(japaneseRecipes.every((recipe) => recipe.country === 'JP')).toBe(true)
    expect(thaiRecipes.every((recipe) => recipe.country === 'TH')).toBe(true)
    expect(chineseRecipes.every((recipe) => recipe.country === 'CN')).toBe(true)
    expect(koreanRecipes.every((recipe) => recipe.country === 'KR')).toBe(true)
    expect(algerianRecipes.every((recipe) => recipe.country === 'DZ')).toBe(true)
    expect(italianRecipes.every((recipe) => recipe.country === 'IT')).toBe(true)
    expect(indianRecipes.every((recipe) => recipe.country === 'IN')).toBe(true)
    expect(brazilianRecipes.every((recipe) => recipe.country === 'BR')).toBe(true)
    expect(russianRecipes.every((recipe) => recipe.country === 'RU')).toBe(true)
    expect(israeliRecipes.every((recipe) => recipe.country === 'IL')).toBe(true)
  })

  it('garantit des identifiants globaux et des titres uniques dans chaque pays', () => {
    expect(new Set(recipes.map((recipe) => recipe.id)).size).toBe(recipes.length)
    // Keep this exactly aligned with server/domain.mjs RECIPE_ID: every
    // catalogue identifier accepted offline must also survive server sync.
    const serverRecipeId = /^(?:jp|th|cn|kr|dz|it|in|br|ru|il|fr|ch|de|gr|pt|se|no|be|es|ua|gb|ma|us|ca|au|vn|mx|bo|np)-[\p{Ll}\d]+(?:-[\p{Ll}\d]+)*$/u
    const invalidServerIds = recipes.filter((recipe) => !serverRecipeId.test(recipe.id)
      || !recipe.id.startsWith(`${recipe.country.toLowerCase()}-`)).map((recipe) => recipe.id)
    expect(invalidServerIds).toEqual([])

    for (const country of countries) {
      const countryRecipes = recipesByCountry[country]
      for (const selector of [
        (recipe: (typeof recipes)[number]) => recipe.slug,
        (recipe: (typeof recipes)[number]) => recipe.title,
        (recipe: (typeof recipes)[number]) => recipe.nativeTitle,
        (recipe: (typeof recipes)[number]) => recipe.romanizedTitle,
      ]) {
        expect(new Set(countryRecipes.map(selector)).size).toBe(countryRecipes.length)
      }
    }
  })

  it('répartit dans chaque pays 600 repas, 100 goûters et 100 desserts', () => {
    for (const country of countries) {
      const countryRecipes = recipesByCountry[country]
      const countFor = (meal: MealType) => countryRecipes.filter((recipe) => recipe.mealTypes.includes(meal)).length

      expect(countFor('breakfast')).toBe(200)
      expect(countFor('lunch')).toBe(200)
      expect(countFor('dinner')).toBe(200)
      expect(countFor('snack')).toBe(100)
      expect(countFor('dessert')).toBe(100)
    }
  })

  it('conserve 80 familles distinctes de 10 variantes par pays', () => {
    for (const country of countries) {
      const familyCounts = new Map<string, number>()
      for (const recipe of recipesByCountry[country]) {
        familyCounts.set(recipe.familyKey, (familyCounts.get(recipe.familyKey) ?? 0) + 1)
      }

      expect(familyCounts.size).toBe(80)
      expect([...familyCounts.values()].every((count) => count === 10)).toBe(true)
    }
  })

  it('verrouille les 800 fiches russes et leurs requêtes photo explicites', () => {
    expect(russianRecipes.map((recipe) => Number(recipe.id.slice(3, 6)))).toEqual(
      Array.from({ length: 800 }, (_, index) => index + 1),
    )

    const russianFamilies = new Set(russianRecipes.map((recipe) => recipe.familyKey))
    expect(russianFamilies.size).toBe(80)
    for (const familyKey of russianFamilies) {
      expect(recipePhotoQueries[familyKey]).toHaveLength(3)
    }

    const allergenPatterns = [
      ['Poisson', /poisson|saumon|truite|hareng|sprats?|sandre|perche|brochet|cabillaud|lotte|esturgeon|sterlet|carpe|corégone|caviar/iu],
      ['Œuf', /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?=$|[^\p{L}])|mayonnaise/iu],
      ['Lait', /lait|beurre|crème|smetana|kéfir|tvorog|fromage|brynza/iu],
      ['Gluten', /farine de blé|farine de seigle|semoule de blé|pain de blé|pain de seigle|pain de mie|chapelure|orge|avoine|malt/iu],
      ['Fruits à coque', /amandes?|noisettes?|pistaches?|noix(?! de muscade)/iu],
      ['Moutarde', /moutarde/iu],
    ] as const

    for (const recipe of russianRecipes) {
      const ingredientNames = recipe.ingredients.map(({ item }) => item.toLocaleLowerCase('fr'))
      expect(new Set(ingredientNames).size).toBe(ingredientNames.length)
      const ingredientText = ingredientNames.join(' ')
      for (const [allergen, pattern] of allergenPatterns) {
        if (pattern.test(ingredientText)) expect(recipe.allergens).toContain(allergen)
      }
    }
  })

  it('verrouille les 800 fiches israéliennes et leurs requêtes photo explicites', () => {
    expect(israeliRecipes.map((recipe) => Number(recipe.id.slice(3, 6)))).toEqual(
      Array.from({ length: 800 }, (_, index) => index + 1),
    )

    const israeliFamilies = new Set(israeliRecipes.map((recipe) => recipe.familyKey))
    expect(israeliFamilies.size).toBe(80)
    for (const familyKey of israeliFamilies) {
      expect(recipePhotoQueries[familyKey]).toHaveLength(3)
    }
    expect(israeliRecipes.every((recipe) => /[\u0590-\u05ff]/u.test(recipe.nativeTitle))).toBe(true)
    expect(israeliRecipes.every((recipe) => recipe.ingredients.length >= 6 && recipe.steps.length >= 5)).toBe(true)
  })

  it('verrouille les 800 fiches françaises : numérotation, familles, allergènes et régimes', () => {
    expect(frenchRecipes.map((recipe) => Number(recipe.id.slice(3, 6)))).toEqual(
      Array.from({ length: 800 }, (_, index) => index + 1),
    )
    const families = new Map<string, number>()
    for (const recipe of frenchRecipes) families.set(recipe.familyKey, (families.get(recipe.familyKey) ?? 0) + 1)
    expect(families.size).toBe(80)
    expect([...families.values()].every((count) => count === 10)).toBe(true)

    const allergenPatterns = [
      ['Œuf', /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?!\s+de\s+(?:saumon|truite|cabillaud|lump))(?=$|[^\p{L}])|mayonnaise/iu],
      ['Lait', /(?:^|[^\p{L}])(?:beurre(?! de cacahuète)|crème fraîche|fromage|comté|emmental|gruyère|reblochon|parmesan|yaourts?|lait entier|lait demi-écrémé)(?=$|[^\p{L}])/iu],
      ['Gluten', /farine de blé|pain de campagne|baguette|chapelure|pâte brisée|pâte feuilletée|coquillettes/iu],
      ['Poisson', /cabillaud|saumon|colin|thon|morue|sardines?|maquereau|truite|merlan|haddock/iu],
      ['Mollusques', /moules de bouchot|moules marinières|saint-jacques|calamars?|encornets?/iu],
      ['Fruits à coque', /amandes?|noisettes?|pistaches?|cerneaux de noix/iu],
      ['Moutarde', /moutarde/iu],
    ] as const
    const meat = /(?:^|[^\p{L}])(?:bœuf|veau|porc|poulet|dinde|agneau|canard|lapin|jambon|lardons?|saucisses?|chorizo)(?=$|[^\p{L}])/iu
    for (const recipe of frenchRecipes) {
      const text = recipe.ingredients.map(({ item }) => item.toLocaleLowerCase('fr')).join(' · ')
      for (const [allergen, pattern] of allergenPatterns) {
        if (pattern.test(text)) expect(recipe.allergens, `${recipe.id} devrait signaler ${allergen}`).toContain(allergen)
      }
      if (meat.test(text)) expect(recipe.dietary, recipe.id).toEqual(['Omnivore'])
      expect(recipe.nativeTitle).toBe(recipe.romanizedTitle)
      expect(recipe.nativeTitle).toBe(recipe.title)
    }
  })

  it('verrouille les 800 fiches suisses : numérotation, familles, langues locales et régimes', () => {
    expect(swissRecipes.map((recipe) => Number(recipe.id.slice(3, 6)))).toEqual(
      Array.from({ length: 800 }, (_, index) => index + 1),
    )
    const families = new Map<string, number>()
    for (const recipe of swissRecipes) families.set(recipe.familyKey, (families.get(recipe.familyKey) ?? 0) + 1)
    expect(families.size).toBe(80)
    expect([...families.values()].every((count) => count === 10)).toBe(true)
    const languages = new Set(swissRecipes.map((recipe) => recipe.nativeLanguage))
    expect([...languages].every((language) => ['de', 'fr', 'it', 'rm'].includes(language ?? ''))).toBe(true)
    expect(languages.has('de') && languages.has('fr') && languages.has('it')).toBe(true)
    const meat = /(?:^|[^\p{L}])(?:bœuf|veau|porc|poulet|dinde|agneau|lard|jambon|saucisses?|cervelas|viande)(?=$|[^\p{L}])/iu
    for (const recipe of swissRecipes) {
      const text = recipe.ingredients.map(({ item }) => item.toLocaleLowerCase('fr')).join(' · ')
      if (meat.test(text)) expect(recipe.dietary, recipe.id).toEqual(['Omnivore'])
      expect(recipe.nativeTitle).toBe(recipe.romanizedTitle)
    }
  })

  it('verrouille les 17 catalogues monde : 800 fiches numérotées, 80 familles, langues et écritures locales', () => {
    const scripts: Partial<Record<CountryCode, RegExp>> = { GR: /[\u0370-\u03ff]/u, UA: /[\u0400-\u04ff]/u, MA: /[\u0600-\u06ff]/u, NP: /[\u0900-\u097f]/u }
    const meat = /(?:^|[^\p{L}])(?:bœuf|veau|porc|poulet|dinde|agneau|lard|lardons?|jambon|saucisses?(?! végétales?)|chorizo|viande)(?=$|[^\p{L}])/iu
    for (const country of ['DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP'] as const) {
      const countryRecipes = recipesByCountry[country]
      expect(countryRecipes, country).toHaveLength(800)
      expect(countryRecipes.map((recipe) => Number(recipe.id.slice(3, 6)))).toEqual(Array.from({ length: 800 }, (_, index) => index + 1))
      expect(new Set(countryRecipes.map((recipe) => recipe.familyKey)).size).toBe(80)
      expect(countryRecipes.every((recipe) => recipe.country === country && recipe.nativeLanguage && recipe.nativeTitle === recipe.romanizedTitle)).toBe(true)
      const script = scripts[country]
      if (script) expect(countryRecipes.every((recipe) => script.test(recipe.nativeTitle)), country).toBe(true)
      for (const recipe of countryRecipes) {
        const text = recipe.ingredients.map(({ item }) => item.toLocaleLowerCase('fr')).join(' · ')
        if (meat.test(text)) expect(recipe.dietary, recipe.id).toEqual(['Omnivore'])
      }
    }
  }, 30_000)

  it('utilise les écritures natives des vingt-neuf cuisines', () => {
    expect(japaneseRecipes.every((recipe) => /[\u3040-\u30ff\u3400-\u9fff]/u.test(recipe.nativeTitle))).toBe(true)
    expect(thaiRecipes.every((recipe) => /[\u0e00-\u0e7f]/u.test(recipe.nativeTitle))).toBe(true)
    expect(chineseRecipes.every((recipe) => /[\u3400-\u9fff]/u.test(recipe.nativeTitle))).toBe(true)
    expect(koreanRecipes.every((recipe) => /[\uac00-\ud7a3]/u.test(recipe.nativeTitle))).toBe(true)
    expect(algerianRecipes.every((recipe) => /[\u0600-\u06ff]/u.test(recipe.nativeTitle))).toBe(true)
    expect(italianRecipes.every((recipe) => /[A-Za-zÀ-ÖØ-öø-ÿ]/u.test(recipe.nativeTitle))).toBe(true)
    expect(indianRecipes.every((recipe) => /[\u0900-\u0d7f]/u.test(recipe.nativeTitle))).toBe(true)
    expect(brazilianRecipes.every((recipe) => /[A-Za-zÀ-ÖØ-öø-ÿ]/u.test(recipe.nativeTitle))).toBe(true)
    expect(russianRecipes.every((recipe) => /[\u0400-\u04ff]/u.test(recipe.nativeTitle))).toBe(true)
    expect(israeliRecipes.every((recipe) => /[\u0590-\u05ff]/u.test(recipe.nativeTitle))).toBe(true)
    expect(frenchRecipes.every((recipe) => /[A-Za-zÀ-ÖØ-öø-ÿŒœ]/u.test(recipe.nativeTitle))).toBe(true)
    expect(swissRecipes.every((recipe) => /[A-Za-zÀ-ÖØ-öø-ÿŒœ]/u.test(recipe.nativeTitle))).toBe(true)
  })

  it('fournit toutes les informations nécessaires pour cuisiner et planifier', () => {
    for (const recipe of recipes) {
      expect(recipe.region.length).toBeGreaterThan(2)
      expect(recipe.description.length).toBeGreaterThan(80)
      expect(recipe.culturalNote.length).toBeGreaterThan(80)
      expect(recipe.nativeTitle.length).toBeGreaterThan(2)
      expect(recipe.romanizedTitle.length).toBeGreaterThan(4)
      expect(recipe.category.length).toBeGreaterThan(2)
      expect(recipe.mainIngredient.length).toBeGreaterThan(1)
      expect(recipe.totalTime).toBeGreaterThanOrEqual(recipe.prepTime + recipe.cookTime)
      expect(recipe.servings).toBeGreaterThan(0)
      expect(recipe.ingredients.length).toBeGreaterThanOrEqual(6)
      expect(recipe.ingredients.every((ingredient) => ingredient.quantity !== null && ingredient.quantity > 0)).toBe(true)
      expect(recipe.steps.length).toBeGreaterThanOrEqual(5)
      expect(recipe.steps.every((step) => step.length > 25 && !step.includes('{{'))).toBe(true)
      expect(recipe.tags.length).toBeGreaterThanOrEqual(4)
      expect(recipe.dietary.length).toBeGreaterThan(0)
      expect(Array.isArray(recipe.allergens)).toBe(true)
      expect(recipe.calories).toBeGreaterThan(80)
      expect(recipe.calories).toBeLessThan(1000)
      expect(recipe.protein).toBeGreaterThanOrEqual(1)
      expect(recipe.familyScore).toBeGreaterThanOrEqual(4)
      expect(recipe.familyScore).toBeLessThanOrEqual(5)
      if (recipe.mealTypes.includes('snack')) expect(recipe.role).toBe('Goûter')
      else if (recipe.mealTypes.includes('dessert')) expect(recipe.role).toBe('Dessert')
      else expect(['Repas complet', 'Plat principal', 'Soupe']).toContain(recipe.role)
      expect(recipe.palette).toHaveLength(2)
    }
  }, 60_000)

  it('conserve des allergènes coréens précis et des listes d’ingrédients sans doublon', () => {
    const byNumber = (number: number) => {
      const prefix = `kr-${String(number).padStart(3, '0')}-`
      const recipe = koreanRecipes.find((candidate) => candidate.id.startsWith(prefix))
      if (!recipe) throw new Error(`Recette coréenne introuvable : ${prefix}`)
      return recipe
    }

    expect(byNumber(1).allergens).not.toContain('Œuf')
    expect(byNumber(8).allergens).not.toContain('Fruits à coque')
    expect(byNumber(231).allergens).not.toContain('Lait')

    expect(byNumber(155).allergens).toContain('Œuf')
    expect(byNumber(155).dietary).not.toContain('Végétalien')
    expect(byNumber(208).allergens).toContain('Gluten')
    expect(byNumber(516).allergens).toContain('Soja')
    expect(byNumber(612).allergens).toContain('Fruits à coque')
    expect(byNumber(666).allergens).toContain('Moutarde')

    const eggIngredient = /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?=$|[^\p{L}])|omelette/iu
    for (const number of [402, 565, 566, 567, 568, 569, 570]) {
      expect(byNumber(number).ingredients.some(({ item }) => eggIngredient.test(item))).toBe(true)
    }
    expect(koreanRecipes.filter((recipe) => recipe.familyKey === 'kr-snack-sundae')
      .every((recipe) => !recipe.allergens.includes('Gluten'))).toBe(true)

    for (const recipe of koreanRecipes) {
      const ingredientNames = recipe.ingredients.map(({ item }) => item.toLocaleLowerCase('fr'))
      expect(new Set(ingredientNames).size).toBe(ingredientNames.length)
    }
  })

  it('conserve des régimes et allergènes algériens précis', () => {
    const byNumber = (number: number) => {
      const prefix = `dz-${String(number).padStart(3, '0')}-`
      const recipe = algerianRecipes.find((candidate) => candidate.id.startsWith(prefix))
      if (!recipe) throw new Error(`Recette algérienne introuvable : ${prefix}`)
      return recipe
    }

    expect(byNumber(1).ingredients.some(({ item }) => /semoule/iu.test(item))).toBe(true)
    expect(byNumber(1).dietary).toContain('Végétalien')
    expect(byNumber(1).allergens).not.toContain('Mollusques')

    for (const number of [318, 369, 638]) {
      expect(byNumber(number).ingredients.some(({ item }) => /champignons?/iu.test(item))).toBe(true)
      expect(byNumber(number).allergens).not.toContain('Fruits à coque')
    }

    for (const number of [403, 413, 428, 458, 464, 473, 474, 483, 484, 501, 503, 508, 509, 522, 527, 542, 562, 566, 587]) {
      expect(byNumber(number).ingredients.some(({ item }) => /(?:^|[^\p{L}])(?:œufs?|oeufs?)(?=$|[^\p{L}])/iu.test(item))).toBe(false)
      expect(byNumber(number).allergens).not.toContain('Œuf')
    }

    for (const number of [413, 433, 443, 474, 484, 506, 513, 522, 566]) {
      expect(byNumber(number).steps.join(' ')).toMatch(/façonner.+boulettes.+pocher/iu)
    }

    for (const familyKey of [
      'dz-dinner-berkoukes',
      'dz-dinner-chorba-frik',
      'dz-dinner-harira',
      'dz-dinner-loubia',
    ]) {
      const familyRecipes = algerianRecipes.filter((recipe) => recipe.familyKey === familyKey)
      expect(familyRecipes).toHaveLength(10)
      expect(familyRecipes.every((recipe) => recipe.ingredients.some(({ item }) => /céleri/iu.test(item))
        && recipe.allergens.includes('Céleri'))).toBe(true)
    }

    for (const recipe of algerianRecipes) {
      const ingredientNames = recipe.ingredients.map(({ item }) => item.toLocaleLowerCase('fr'))
      expect(new Set(ingredientNames).size).toBe(ingredientNames.length)
    }

    for (const [number, forbiddenIngredient] of [
      [611, /compotée de tomate/iu],
      [641, /frita de tomate/iu],
      [651, /huile de friture fraîche/iu],
      [700, /petits inserts/iu],
      [704, /huile de friture|semoule dorée au four/iu],
      [719, /pâte fine au blé/iu],
      [720, /farce d’amandes en petits losanges/iu],
      [730, /sirop citron-fleur d’oranger/iu],
      [731, /pâte fermentée de Boufarik/iu],
      [739, /pâte coulée en filet fin/iu],
      [740, /pâte en petites spirales/iu],
      [753, /glaçage à la fleur d’oranger/iu],
    ] as const) {
      expect(byNumber(number).ingredients.some(({ item }) => forbiddenIngredient.test(item))).toBe(false)
    }

    expect(byNumber(704).steps.join(' ')).toMatch(/four à 180 °C/iu)
    expect(byNumber(761).ingredients.some(({ item }) => /feuilles de dioul/iu.test(item))).toBe(false)
    expect(byNumber(761).ingredients.map(({ item }) => item).join(' ')).toMatch(/farine de blé.*beurre.*eau/iu)

    expect(algerianRecipes.some((recipe) => recipe.mealTypes.includes('dessert')
      && recipe.dietary.includes('Végétalien') && recipe.totalTime <= 45)).toBe(true)
  })

  it('conserve des allergènes indiens précis et des recettes numérotées sans trou', () => {
    const byNumber = (number: number) => {
      const prefix = `in-${String(number).padStart(3, '0')}-`
      const recipe = indianRecipes.find((candidate) => candidate.id.startsWith(prefix))
      if (!recipe) throw new Error(`Recette indienne introuvable : ${prefix}`)
      return recipe
    }

    expect(indianRecipes.every((recipe, index) => recipe.id.startsWith(`in-${String(index + 1).padStart(3, '0')}-`))).toBe(true)
    expect(byNumber(621).allergens).toContain('Gluten')
    expect(byNumber(640).allergens).toContain('Gluten')
    expect(byNumber(721).allergens).toContain('Gluten')
    expect(byNumber(602).allergens).toEqual(expect.arrayContaining(['Gluten', 'Lait']))
    expect(byNumber(610).allergens).toContain('Soja')
    expect(byNumber(678).allergens).toContain('Arachides')
    expect(byNumber(682).allergens).toContain('Sésame')
    expect(byNumber(755).allergens).toEqual(expect.arrayContaining(['Gluten', 'Fruits à coque']))

    for (const number of [1, 132, 190, 202, 280, 302, 431, 521, 594, 603, 691, 701, 711, 721, 754, 771, 781, 791, 800]) {
      const recipe = byNumber(number)
      expect(recipe.totalTime).toBeGreaterThan(recipe.prepTime + recipe.cookTime)
    }

    for (const number of [631, 640, 721, 752, 761, 783]) {
      expect(byNumber(number).allergens).not.toContain('Mollusques')
    }

    expect(Array.from({ length: 10 }, (_, index) => byNumber(441 + index))
      .every((recipe) => !recipe.allergens.includes('Lait'))).toBe(true)
    expect(byNumber(450).dietary).toContain('Végétalien')

    for (const number of [443, 495, 499]) {
      expect(byNumber(number).allergens).toContain('Poisson')
      expect(byNumber(number).dietary).toContain('Pescétarien')
    }

    for (const number of [40, 190, 200, 280, 290, 633, 642]) {
      expect(byNumber(number).steps.join(' ')).toMatch(/pousses.+cinq minutes.+(?:cœur|coeur)/isu)
    }

    expect(byNumber(447).steps.join(' ')).toMatch(/jus filtré réservé/iu)
    expect(byNumber(478).steps.join(' ')).toMatch(/infusion filtrée réservée/iu)
    expect(byNumber(681).steps.join(' ')).toMatch(/cumin supplémentaire.+après le cumin de base/iu)
    expect(byNumber(721).steps.join(' ')).toMatch(/cardamome.+chhena.+cardamome de base.+sirop/isu)
    expect(byNumber(797).steps.join(' ')).toMatch(/cardamome.+supplémentaire.+hors du feu.+cardamome de base/isu)

    for (const number of [426, 437, 446, 497, 504]) {
      expect(byNumber(number).allergens).toContain('Crustacés')
      expect(byNumber(number).allergens).not.toContain('Poisson')
    }

    for (const recipe of indianRecipes) {
      const ingredientNames = recipe.ingredients.map(({ item }) => item.toLocaleLowerCase('fr'))
      expect(new Set(ingredientNames).size).toBe(ingredientNames.length)
    }

  })

  it('conserve les identités, attentes et allergènes brésiliens précis', () => {
    expect(brazilianRecipes.every((recipe, index) => (
      recipe.id.startsWith(`br-${String(index + 1).padStart(3, '0')}-`)
    ))).toBe(true)

    const regionalCoverage = brazilianRecipes.map(({ region }) => region).join(' ')
    for (const region of ['Nord', 'Nordeste', 'Centre-Ouest', 'Sudeste', 'Sud']) {
      expect(regionalCoverage).toContain(region)
    }

    for (const familyKey of [
      'br-lunch-feijoada-carioca',
      'br-dinner-moqueca-baiana',
      'br-snack-acaraje',
      'br-dessert-brigadeiro',
    ]) {
      expect(brazilianRecipes.filter((recipe) => recipe.familyKey === familyKey)).toHaveLength(10)
    }

    const ingredientText = (recipe: (typeof recipes)[number]) => recipe.ingredients.map(({ item }) => item).join(' ')
    const coconutMilkOnly = brazilianRecipes.filter((recipe) => {
      const text = ingredientText(recipe)
      return /lait de coco|crème de coco/iu.test(text)
        && !/lait (?!de coco)|beurre|fromage|queijo|requeijão|manteiga|crème (?!de coco)|lait concentré|doce de leite|dulce de leche/iu.test(text)
    })
    expect(coconutMilkOnly.length).toBeGreaterThan(0)
    expect(coconutMilkOnly.every((recipe) => !recipe.allergens.includes('Lait'))).toBe(true)

    const coconutOnly = brazilianRecipes.filter((recipe) => {
      const text = ingredientText(recipe)
      return /noix de coco/iu.test(text)
        && !/noix de cajou|noix du Brésil|amandes?|noisettes?|pistaches?/iu.test(text)
    })
    expect(coconutOnly.length).toBeGreaterThan(0)
    expect(coconutOnly.every((recipe) => !recipe.allergens.includes('Fruits à coque'))).toBe(true)

    const allergenIngredients = [
      ['Poisson', /poisson|morue|bacalhau|sardines?|thon|saumon|pirarucu|tambaqui|pintado|surubim/iu],
      ['Crustacés', /crevettes?|crabes?|caranguejo|siri|homards?|langoustes?/iu],
      ['Mollusques', /moules (?:nettoyées|sururu)|sururu|poulpes?|calamars?|palourdes?/iu],
    ] as const
    for (const [allergen, pattern] of allergenIngredients) {
      const matching = brazilianRecipes.filter((recipe) => pattern.test(ingredientText(recipe)))
      expect(matching.length).toBeGreaterThan(0)
      expect(matching.every((recipe) => recipe.allergens.includes(allergen))).toBe(true)
    }

    const dryLegumes = brazilianRecipes.filter((recipe) => /haricots?[^,]*(?:secs?|sec)|maïs blanc sec/iu.test(ingredientText(recipe)))
    expect(dryLegumes.length).toBeGreaterThan(0)
    expect(dryLegumes.every((recipe) => recipe.totalTime > recipe.prepTime + recipe.cookTime)).toBe(true)

    for (const recipe of brazilianRecipes) {
      const ingredientNames = recipe.ingredients.map(({ item }) => item.toLocaleLowerCase('fr'))
      expect(new Set(ingredientNames).size).toBe(ingredientNames.length)
    }
  })
})
