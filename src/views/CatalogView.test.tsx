import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PublicUser, Recipe } from '../types'
import { CatalogView } from './CatalogView'

function makeRecipe(id: string, country: Recipe['country'], title: string): Recipe {
  return {
    id,
    slug: id,
    country,
    region: 'Test',
    style: 'Maison',
    role: 'Plat principal',
    familyKey: `${country}-family-${id}`,
    title,
    nativeTitle: title,
    romanizedTitle: title,
    description: `Description ${title}`,
    culturalNote: 'Note',
    category: 'Plats',
    mealTypes: ['dinner'],
    prepTime: 10,
    cookTime: 20,
    totalTime: 30,
    difficulty: 'Facile',
    budget: 'Petit',
    servings: 2,
    ingredients: [{ item: 'riz', quantity: 100, unit: 'g' }],
    steps: ['Cuire.'],
    tags: ['maison'],
    dietary: [],
    allergens: [],
    season: 'Toute l’année',
    mainIngredient: 'riz',
    calories: 300,
    protein: 10,
    familyScore: 80,
    batchable: false,
    bentoSafe: false,
    leftoverFriendly: false,
    tip: 'Servir.',
    storage: 'Au frais.',
    emoji: '🍚',
    palette: ['#fff', '#000'],
  }
}

const catalog = [
  makeRecipe('jp-one', 'JP', 'Plat japonais'),
  makeRecipe('th-one', 'TH', 'Plat thaïlandais'),
  makeRecipe('br-one', 'BR', 'Plat brésilien'),
]

const user = {
  activeCountry: 'JP',
  favorites: ['jp-one', 'th-one'],
  recipeNotes: {},
} as PublicUser

afterEach(cleanup)

describe('CatalogView multi-pays', () => {
  it('recherche dans le catalogue global puis filtre une cuisine', () => {
    render(<CatalogView recipes={catalog} user={user} onOpenRecipe={vi.fn()} onFavorite={vi.fn()} />)

    expect(screen.getByRole('heading', { name: 'Plat japonais' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Plat thaïlandais' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Plat brésilien' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Choisir une cuisine · Tous les pays · 3' }))
    fireEvent.click(screen.getByRole('option', { name: /Thaïlande · 1/ }))

    expect(screen.getByRole('heading', { name: 'Plat thaïlandais' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Plat japonais' })).not.toBeInTheDocument()
    const resultsHeading = document.querySelector('.results-heading')
    expect(resultsHeading).toHaveTextContent('1 recette trouvée · Thaïlande')
    const countryFlag = resultsHeading?.querySelector('[data-country-flag="TH"]')
    expect(countryFlag).toHaveAttribute('src', '/flags/th.svg')
    expect(countryFlag).toHaveAttribute('alt', '')
    expect(countryFlag).toHaveAttribute('aria-hidden', 'true')
    expect(document.querySelector('.results-heading p')).toHaveAttribute('aria-live', 'polite')
    expect(document.querySelector('.results-heading p')).toHaveAttribute('aria-atomic', 'true')
    expect(screen.getByRole('button', { name: 'Choisir une cuisine · Thaïlande · 1' })).toBeInTheDocument()
  })

  it('part de tous les favoris et expose les compteurs par pays', () => {
    render(<CatalogView recipes={catalog} user={user} onOpenRecipe={vi.fn()} onFavorite={vi.fn()} favoritesOnly />)

    const countryTrigger = screen.getByRole('button', { name: 'Filtrer les favoris par pays · Tous les pays · 2' })
    fireEvent.click(countryTrigger)
    expect(screen.getByRole('option', { name: /Tous les pays · 2/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /Japon · 1/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /Brésil · 0/ })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('option', { name: /Brésil · 0/ }))

    expect(screen.getByRole('heading', { name: 'Aucun favori pour Brésil' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Plat japonais' })).not.toBeInTheDocument()
  })

  it('utilise un menu de tri intégré et navigable au clavier', async () => {
    render(<CatalogView recipes={catalog} user={user} onOpenRecipe={vi.fn()} onFavorite={vi.fn()} />)

    const trigger = screen.getByRole('button', { name: 'Trier les recettes · Les plus quotidiennes' })
    expect(document.querySelector('[data-sort-trigger]')).toBe(trigger)
    expect(document.querySelector('.catalog-tools select')).toBeNull()

    fireEvent.click(trigger)
    const menu = document.querySelector('[data-sort-menu]')
    expect(menu).toHaveAttribute('role', 'listbox')
    expect(screen.getAllByRole('option')).toHaveLength(4)
    expect(document.querySelector('[data-sort-option="popular"]')).toHaveAttribute('aria-selected', 'true')

    const quick = document.querySelector('[data-sort-option="quick"]') as HTMLButtonElement
    fireEvent.keyDown(quick, { key: 'End' })
    const country = document.querySelector('[data-sort-option="country"]') as HTMLButtonElement
    expect(country).toHaveFocus()
    fireEvent.keyDown(country, { key: 'Enter' })

    expect(trigger).toHaveTextContent('Pays puis ordre A–Z')
    expect(trigger).toHaveAccessibleName('Trier les recettes · Pays puis ordre A–Z')
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(document.querySelector('[data-sort-menu]')).toBeNull()
  })

  it('ne garde ouvert qu’un seul menu à la fois', () => {
    render(<CatalogView recipes={catalog} user={user} onOpenRecipe={vi.fn()} onFavorite={vi.fn()} />)

    const countryTrigger = screen.getByRole('button', { name: 'Choisir une cuisine · Tous les pays · 3' })
    const sortTrigger = screen.getByRole('button', { name: 'Trier les recettes · Les plus quotidiennes' })
    fireEvent.click(countryTrigger)
    expect(document.querySelector('[data-country-filter-menu]')).toBeInTheDocument()

    fireEvent.pointerDown(sortTrigger)
    fireEvent.click(sortTrigger)

    expect(document.querySelector('[data-country-filter-menu]')).toBeNull()
    expect(document.querySelector('[data-sort-menu]')).toBeInTheDocument()
  })

  it('utilise des menus Cuisine Commune pour les filtres de type et d’alimentation', () => {
    const filteredCatalog: Recipe[] = [
      catalog[0],
      { ...catalog[1], category: 'Desserts', dietary: ['Végétarien'] },
    ]
    render(<CatalogView recipes={filteredCatalog} user={user} onOpenRecipe={vi.fn()} onFavorite={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: /^Filtres/ }))

    expect(document.querySelector('.filter-panel select')).toBeNull()
    const categoryTrigger = screen.getByRole('button', { name: /Type de plat.*Toutes/ })
    fireEvent.click(categoryTrigger)
    fireEvent.click(screen.getByRole('option', { name: 'Desserts' }))

    expect(screen.getByRole('heading', { name: 'Plat thaïlandais' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Plat japonais' })).not.toBeInTheDocument()

    const dietTrigger = screen.getByRole('button', { name: /Alimentation.*Tous/ })
    fireEvent.click(dietTrigger)
    fireEvent.click(screen.getByRole('option', { name: 'Végétarien' }))

    expect(screen.getByRole('heading', { name: 'Plat thaïlandais' })).toBeInTheDocument()
    expect(document.querySelector('[data-meshi-select-trigger="catalog-category"]')).toBe(categoryTrigger)
    expect(document.querySelector('[data-meshi-select-trigger="catalog-diet"]')).toBe(dietTrigger)
  })

  it('revient à 24 cartes après effacement de recherche ou changement de tri', async () => {
    const largeCatalog = Array.from({ length: 30 }, (_, index) => makeRecipe(`jp-${index}`, 'JP', `Plat ${String(index).padStart(2, '0')}`))
    const { container } = render(<CatalogView recipes={largeCatalog} user={{ ...user, favorites: [] }} onOpenRecipe={vi.fn()} onFavorite={vi.fn()} />)
    const cardCount = () => container.querySelectorAll('.recipe-card').length

    const search = screen.getByRole('searchbox', { name: 'Rechercher une recette' })
    fireEvent.change(search, { target: { value: 'Plat' } })
    await waitFor(() => expect(cardCount()).toBe(24))
    fireEvent.click(screen.getByRole('button', { name: 'Afficher plus de recettes' }))
    expect(cardCount()).toBe(30)
    fireEvent.click(screen.getByRole('button', { name: 'Effacer la recherche' }))
    await waitFor(() => expect(cardCount()).toBe(24))

    fireEvent.click(screen.getByRole('button', { name: 'Afficher plus de recettes' }))
    expect(cardCount()).toBe(30)
    fireEvent.click(screen.getByRole('button', { name: 'Trier les recettes · Les plus quotidiennes' }))
    fireEvent.click(screen.getByRole('option', { name: 'Les plus rapides' }))
    await waitFor(() => expect(cardCount()).toBe(24))
  })
})
