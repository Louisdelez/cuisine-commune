import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { normalizeMealCountsByCountry } from '../lib/countryStorage'
import type { SocialStory } from '../lib/socialStories'
import { defaultPreferences, type PublicUser, type Recipe } from '../types'
import { RecipeDetail } from './RecipeDetail'

const recipe: Recipe = {
  id: 'th-test-pad-thai',
  slug: 'pad-thai-test',
  country: 'TH',
  region: 'Bangkok',
  style: 'Maison',
  role: 'Plat principal',
  familyKey: 'th-pad-thai',
  title: 'Pad thaï aux légumes',
  nativeTitle: 'ผัดไทย',
  romanizedTitle: 'phat thai',
  description: 'Nouilles sautées aux légumes.',
  culturalNote: 'Un plat populaire.',
  category: 'Nouilles',
  mealTypes: ['lunch', 'dinner'],
  prepTime: 15,
  cookTime: 15,
  totalTime: 30,
  difficulty: 'Facile',
  budget: 'Petit',
  servings: 2,
  ingredients: [{ item: 'nouilles de riz', quantity: 200, unit: 'g' }],
  steps: ['Cuire les nouilles.', 'Faire sauter les légumes.'],
  tags: ['nouilles'],
  dietary: ['Végétarien'],
  allergens: ['Arachides'],
  season: 'Toute l’année',
  mainIngredient: 'nouilles de riz',
  calories: 420,
  protein: 13,
  familyScore: 90,
  batchable: false,
  bentoSafe: false,
  leftoverFriendly: true,
  tip: 'Ajouter le citron vert au dernier moment.',
  storage: 'Deux jours au frais.',
  emoji: '',
  palette: ['#fff', '#000'],
}

const user = {
  id: 'user-test',
  name: 'Louis',
  email: 'louis@example.test',
  createdAt: '2026-09-02T08:00:00.000Z',
  activeCountry: 'TH',
  preferences: defaultPreferences,
  mealCountsByCountry: normalizeMealCountsByCountry(undefined, defaultPreferences),
  favorites: [],
  plans: {},
  recentlyViewed: [],
  shoppingChecks: {},
  recipeNotes: { [recipe.id]: 'Ajouter davantage de citron vert.' },
} satisfies PublicUser

const sharedStory: SocialStory = {
  id: 'story-test',
  authorId: 'author-test',
  authorName: 'Aya',
  photoUrl: '/story.webp',
  caption: '',
  recipeId: recipe.id,
  recipeCountry: recipe.country,
  recipeTitle: recipe.title,
  sharedNote: 'J’ai ajouté des pousses de soja.',
  createdAt: '2026-09-02T08:00:00.000Z',
  expiresAt: '2026-09-03T08:00:00.000Z',
}

const noop = vi.fn()

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0)
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('RecipeDetail', () => {
  it('propose Google Images dans un nouvel onglet sécurisé avec la recette préremplie', () => {
    render(<RecipeDetail recipe={recipe} recipes={[]} user={user} onBack={noop} onFavorite={noop} onRecipeNote={noop} onPlan={noop} onShopping={noop} onOpenRecipe={noop} onShareStory={noop} onToast={noop} />)

    const link = screen.getByRole('link', { name: `Rechercher ${recipe.title} sur Google Images` })
    const url = new URL(link.getAttribute('href')!)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
    expect(link).toHaveAttribute('rel', expect.stringContaining('noreferrer'))
    expect(link).toHaveAttribute('data-video-platform', 'google-images')
    expect(link).toHaveTextContent('Google Images')
    expect(link.querySelector('svg')).toBeInTheDocument()
    expect(url.origin).toBe('https://www.google.com')
    expect(url.pathname).toBe('/search')
    expect(url.searchParams.get('tbm')).toBe('isch')
    expect(url.searchParams.get('q')).toContain(recipe.title)
    expect(url.searchParams.get('q')).toContain('Thaïlande')
  })

  it('place la note privée immédiatement après le conseil, avant la copie de story', async () => {
    const { container } = render(<RecipeDetail recipe={recipe} recipes={[]} user={user} onBack={noop} onFavorite={noop} onRecipeNote={noop} onPlan={noop} onShopping={noop} onOpenRecipe={noop} onShareStory={noop} sharedStory={sharedStory} onToast={noop} />)

    const main = container.querySelector('.detail-main')
    const tip = container.querySelector('.tip-card')
    const privateNote = container.querySelector('[data-recipe-note]')
    const sharedNote = container.querySelector('[data-story-shared-note]')
    expect(main).not.toBeNull()
    expect(tip).not.toBeNull()
    expect(privateNote).not.toBeNull()
    expect(sharedNote).not.toBeNull()
    const children = [...main!.children]
    expect(children.indexOf(privateNote!)).toBe(children.indexOf(tip!) + 1)
    expect(children.indexOf(sharedNote!)).toBe(children.indexOf(privateNote!) + 1)
    expect(screen.getByText('Ajouter davantage de citron vert.')).toBeInTheDocument()
    expect(screen.getByText('J’ai ajouté des pousses de soja.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: `${recipe.title}.` })).toHaveFocus())
  })
})
