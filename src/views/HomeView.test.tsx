import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { normalizeMealCountsByCountry } from '../lib/countryStorage'
import { defaultPreferences, type PublicUser, type Recipe } from '../types'
import { HomeView } from './HomeView'

const recipe: Recipe = {
  id: 'jp-home-test',
  slug: 'jp-home-test',
  country: 'JP',
  region: 'Tokyo',
  style: 'Maison',
  role: 'Plat principal',
  familyKey: 'jp-home-family',
  title: 'Donburi de test',
  nativeTitle: '丼',
  romanizedTitle: 'donburi',
  description: 'Un bol de riz garni.',
  culturalNote: 'Un repas quotidien.',
  category: 'Riz et bols',
  mealTypes: ['lunch', 'dinner'],
  prepTime: 10,
  cookTime: 15,
  totalTime: 25,
  difficulty: 'Facile',
  budget: 'Petit',
  servings: 2,
  ingredients: [{ item: 'riz', quantity: 200, unit: 'g' }],
  steps: ['Cuire le riz.'],
  tags: ['riz'],
  dietary: [],
  allergens: [],
  season: 'Toute l’année',
  mainIngredient: 'riz',
  calories: 350,
  protein: 12,
  familyScore: 90,
  batchable: false,
  bentoSafe: true,
  leftoverFriendly: true,
  tip: 'Servir chaud.',
  storage: 'Un jour au frais.',
  emoji: '',
  palette: ['#fff', '#000'],
}

const user = {
  id: 'home-test',
  name: 'Louis',
  email: 'louis@example.test',
  createdAt: '2026-09-02T08:00:00.000Z',
  activeCountry: 'JP',
  preferences: defaultPreferences,
  mealCountsByCountry: normalizeMealCountsByCountry(undefined, defaultPreferences),
  favorites: [],
  plans: {},
  recentlyViewed: [],
  shoppingChecks: {},
  recipeNotes: {},
} satisfies PublicUser

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-09-02T17:59:30'))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('HomeView', () => {
  it('actualise l’accueil à la minute sans attendre une modification du profil', () => {
    render(<HomeView user={user} recipes={[recipe]} onNavigate={vi.fn()} onExploreCountry={vi.fn()} onOpenRecipe={vi.fn()} onFavorite={vi.fn()} onAutoPlan={vi.fn()} />)

    expect(screen.getByRole('heading', { level: 1, name: 'Bonjour, Louis.' })).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(60_000))
    expect(screen.getByRole('heading', { level: 1, name: 'Bonsoir, Louis.' })).toBeInTheDocument()
  })
})
