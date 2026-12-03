export type MealType = 'breakfast' | 'lunch' | 'snack' | 'dinner' | 'dessert'
export type CountryCode = 'JP' | 'TH' | 'CN' | 'KR' | 'DZ' | 'IT' | 'IN' | 'BR' | 'RU' | 'IL' | 'FR' | 'CH' | 'DE' | 'GR' | 'PT' | 'SE' | 'NO' | 'BE' | 'ES' | 'UA' | 'GB' | 'MA' | 'US' | 'CA' | 'AU' | 'VN' | 'MX' | 'BO' | 'NP'
export type CuisineSelection = CountryCode | 'ALL'
export type PlanCountry = CountryCode | 'MIXED'
export type PlanningPeriod = 'day' | 'week' | 'month'
export type Difficulty = 'Très facile' | 'Facile' | 'Intermédiaire'
export type Budget = 'Petit' | 'Moyen' | 'Généreux'
export type Season = 'Toute l’année' | 'Printemps' | 'Été' | 'Automne' | 'Hiver'
export type ShoppingPeriod = 'day' | 'week' | 'month'
export type ShoppingChecklist = Record<string, string[]>
export type RecipeNotes = Record<string, string>

export interface Ingredient {
  item: string
  quantity: number | null
  unit?: string
  note?: string
}

export interface Recipe {
  id: string
  slug: string
  country: CountryCode
  region: string
  style: string
  role: 'Repas complet' | 'Plat principal' | 'Accompagnement' | 'Soupe' | 'Composant bentō' | 'Goûter' | 'Dessert'
  familyKey: string
  title: string
  nativeTitle: string
  romanizedTitle: string
  /** Langue du nom local quand elle diffère de celle du pays (Suisse : de, fr, it, rm). */
  nativeLanguage?: string
  description: string
  culturalNote: string
  category: string
  mealTypes: MealType[]
  prepTime: number
  cookTime: number
  totalTime: number
  difficulty: Difficulty
  budget: Budget
  servings: number
  ingredients: Ingredient[]
  steps: string[]
  tags: string[]
  dietary: string[]
  allergens: string[]
  season: Season
  mainIngredient: string
  calories: number
  protein: number
  familyScore: number
  batchable: boolean
  bentoSafe: boolean
  leftoverFriendly: boolean
  tip: string
  storage: string
  emoji: string
  palette: [string, string]
}

export interface PlannedMeal {
  recipeId: string
  servings: number
  locked: boolean
  country: CountryCode
}

export type MealSlots = Record<string, PlannedMeal>

export interface WeeklyPlan {
  weekKey: string
  /**
   * Kept at plan level for backwards-compatible storage and quick summaries.
   * The authoritative country is PlannedMeal.country because a week can mix cuisines.
   */
  country: PlanCountry
  slots: MealSlots
  generatedAt?: string
}

export interface UserPreferences {
  householdSize: number
  snacksPerDay: number
  dessertsPerDay: number
  maxMinutes: number
  budget: Budget | 'Tous'
  diet: 'Tous' | 'Végétarien' | 'Végétalien' | 'Pescétarien'
  excludedAllergens: string[]
  excludedIngredients: string[]
  variety: 'Douce' | 'Équilibrée' | 'Maximale'
}

export type FlexibleMealCounts = Pick<UserPreferences, 'snacksPerDay' | 'dessertsPerDay'>
export type MealCountsByCountry = Record<CountryCode, FlexibleMealCounts>

export interface StoredUser {
  id: string
  name: string
  email: string
  passwordHash: string
  passwordSalt: string
  createdAt: string
  activeCountry: CountryCode
  preferences: UserPreferences
  mealCountsByCountry: MealCountsByCountry
  favorites: string[]
  plans: Record<string, WeeklyPlan>
  recentlyViewed: string[]
  shoppingChecks: ShoppingChecklist
  recipeNotes: RecipeNotes
}

export type PublicUser = Omit<StoredUser, 'passwordHash' | 'passwordSalt'>

export const defaultPreferences: UserPreferences = {
  householdSize: 2,
  snacksPerDay: 1,
  dessertsPerDay: 1,
  maxMinutes: 45,
  budget: 'Tous',
  diet: 'Tous',
  excludedAllergens: [],
  excludedIngredients: [],
  variety: 'Équilibrée',
}

export const mealLabels: Record<MealType, string> = {
  breakfast: 'Matin',
  lunch: 'Midi',
  snack: 'Goûter',
  dinner: 'Soir',
  dessert: 'Dessert',
}
