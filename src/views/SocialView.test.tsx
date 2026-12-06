import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { recipes } from '../data/recipes'
import { getGuest } from '../lib/guest'
import { getPublishingCountries } from '../lib/socialCountryFeed'
import type { SocialPost } from '../lib/socialApi'
import type { SocialStory } from '../lib/socialStories'
import { SocialView, type SocialViewProps } from './SocialView'

const recipe = recipes[0]
const story: SocialStory = {
  id: 'story-1',
  authorId: 'community-author-1',
  authorName: 'Louis',
  photoUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  caption: 'Premier essai',
  recipeId: recipe.id,
  recipeCountry: recipe.country,
  recipeTitle: recipe.title,
  sharedNote: 'Ajouter un peu de citron',
  createdAt: '2026-09-02T10:00:00.000Z',
  expiresAt: '2099-09-03T10:00:00.000Z',
}
const post: SocialPost = {
  id: 'post-1',
  authorId: 'community-author-1',
  authorName: 'Louis',
  photoUrl: '/uploads/post-1.webp',
  caption: 'Mon gratin du dimanche',
  createdAt: '2026-12-06T09:00:00.000Z',
}

function memoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() { return values.size },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => { values.delete(key) },
    setItem: (key, value) => { values.set(key, String(value)) },
  }
}

function renderView(props: Partial<SocialViewProps> = {}) {
  const handlers = {
    onCreate: vi.fn(), onDeleteStory: vi.fn(), onDeletePost: vi.fn(), onOpenRecipe: vi.fn(), onFavorite: vi.fn(),
  }
  const view = render(<SocialView user={getGuest()} recipes={recipes} stories={[story]} posts={[post]} currentAuthorId="another-author" {...handlers} {...props} />)
  return { ...view, ...handlers }
}

describe('SocialView', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: memoryStorage() })
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('affiche votre story, celles de la communauté et une story par pays qui a ses images', () => {
    renderView()
    const rail = screen.getByRole('navigation', { name: 'Stories' })
    expect(within(rail).getByText('Votre story')).toBeInTheDocument()
    expect(within(rail).getByRole('button', { name: 'Story de Louis' })).toBeInTheDocument()
    expect(within(rail).getByRole('button', { name: 'Story de cuisine.japon' })).toBeInTheDocument()
    // Les pays encore sans images (ici la Suisse) ne publient pas.
    expect(within(rail).queryByRole('button', { name: 'Story de cuisine.suisse' })).not.toBeInTheDocument()
    expect(within(rail).getAllByRole('button', { name: /^Story de cuisine\./ })).toHaveLength(getPublishingCountries(recipes).length)
  })

  it('ouvre une story communautaire en plein écran avec sa note et sa recette', () => {
    const { onOpenRecipe } = renderView()
    fireEvent.click(screen.getByRole('button', { name: 'Story de Louis' }))
    const viewer = screen.getByRole('dialog', { name: 'Stories de Louis' })
    expect(within(viewer).getByText('Ajouter un peu de citron')).toBeInTheDocument()
    expect(within(viewer).queryByRole('button', { name: /Supprimer votre story/ })).toBeNull()
    fireEvent.click(within(viewer).getByRole('button', { name: /Voir la recette/ }))
    expect(onOpenRecipe).toHaveBeenCalledWith(recipe, story)
  })

  it('réserve la suppression d’une story à son auteur', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { onDeleteStory } = renderView({ currentAuthorId: 'community-author-1' })
    fireEvent.click(screen.getByRole('button', { name: 'Voir votre story' }))
    fireEvent.click(screen.getByRole('button', { name: /Supprimer votre story/ }))
    expect(onDeleteStory).toHaveBeenCalledWith(story)
  })

  it('ouvre le menu « Créer » depuis le plus et propose story ou publication', () => {
    const { onCreate } = renderView()
    fireEvent.click(screen.getByRole('button', { name: /Créer une story ou une publication/ }))
    const sheet = screen.getByRole('dialog', { name: 'Créer' })
    expect(within(sheet).getByRole('button', { name: /Story/ })).toBeInTheDocument()
    fireEvent.click(within(sheet).getByRole('button', { name: /Publication/ }))
    expect(onCreate).toHaveBeenCalledWith('post')
  })

  it('montre les publications de la communauté puis celles des comptes pays, recette dans la description « … plus »', () => {
    const { onFavorite, onOpenRecipe } = renderView()
    const articles = screen.getAllByRole('article')
    expect(articles[0]).toHaveAttribute('data-social-post', 'user')
    expect(within(articles[0]).getByText(/Mon gratin du dimanche/)).toBeInTheDocument()
    const autoPost = articles[1]
    expect(autoPost).toHaveAttribute('data-social-post', 'auto')
    expect(within(autoPost).getByRole('button', { name: 'Suivre' })).toBeInTheDocument()
    fireEvent.click(within(autoPost).getByRole('button', { name: 'Ajouter aux favoris' }))
    expect(onFavorite).toHaveBeenCalledTimes(1)
    expect(within(autoPost).queryByText('Ingrédients')).toBeNull()
    fireEvent.click(within(autoPost).getByRole('button', { name: '… plus' }))
    expect(within(autoPost).getByText('Ingrédients')).toBeInTheDocument()
    expect(within(autoPost).getByText('Préparation')).toBeInTheDocument()
    expect(within(autoPost).queryByRole('button', { name: '… plus' })).toBeNull()
    fireEvent.click(within(autoPost).getByRole('button', { name: /Ouvrir la fiche recette/ }))
    expect(onOpenRecipe).toHaveBeenCalledTimes(1)
  })

  it('réserve la suppression d’une publication à son auteur', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { onDeletePost, rerender, onCreate, onDeleteStory, onOpenRecipe, onFavorite } = renderView()
    fireEvent.click(within(screen.getAllByRole('article')[0]).getByRole('button', { name: 'Plus d’options' }))
    expect(screen.queryByRole('button', { name: /Supprimer votre publication/ })).toBeNull()
    fireEvent.keyDown(document, { key: 'Escape' })
    rerender(<SocialView user={getGuest()} recipes={recipes} stories={[story]} posts={[post]} currentAuthorId="community-author-1" onCreate={onCreate} onDeleteStory={onDeleteStory} onDeletePost={onDeletePost} onOpenRecipe={onOpenRecipe} onFavorite={onFavorite} />)
    fireEvent.click(within(screen.getAllByRole('article')[0]).getByRole('button', { name: 'Plus d’options' }))
    fireEvent.click(screen.getByRole('button', { name: /Supprimer votre publication/ }))
    expect(onDeletePost).toHaveBeenCalledWith(post)
  })

  it('ouvre le profil d’un compte pays depuis une publication, avec compteurs, Suivre et grille', () => {
    renderView()
    const autoPost = screen.getAllByRole('article')[1]
    const author = within(autoPost).getAllByRole('button').find((button) => button.className.includes('social-post__author'))!
    fireEvent.click(author)
    const layer = document.querySelector('[data-social-profile-layer]') as HTMLElement
    expect(layer).not.toBeNull()
    expect(within(layer).getByText('publications')).toBeInTheDocument()
    expect(within(layer).getByText('800')).toBeInTheDocument()
    expect(within(layer).getByRole('button', { name: 'Suivre' })).toBeInTheDocument()
    expect(layer.querySelectorAll('.ig-grid__tile').length).toBeGreaterThan(0)
    fireEvent.click(within(layer).getByRole('button', { name: 'Retour' }))
    expect(document.querySelector('[data-social-profile-layer]')).toBeNull()
  })
})
