import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { recipes } from '../data/recipes'
import { getGuest } from '../lib/guest'
import type { SocialStory } from '../lib/socialStories'
import { SocialView } from './SocialView'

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

describe('SocialView', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: memoryStorage(),
    })
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('affiche une story verticale, sa note et ouvre la recette liée', () => {
    const onOpenRecipe = vi.fn()
    render(<SocialView user={getGuest()} recipes={recipes} stories={[story]} currentAuthorId="community-author-1" onCreateStory={vi.fn()} onDeleteStory={vi.fn()} onOpenRecipe={onOpenRecipe} />)

    const article = screen.getByRole('article', { name: new RegExp(story.authorName) })
    expect(article).not.toHaveAttribute('tabindex')
    expect(article).toHaveStyle({ aspectRatio: '9 / 16' })
    expect(screen.getByText('Ajouter un peu de citron')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Recette liée/ }))
    expect(onOpenRecipe).toHaveBeenCalledWith(recipe, story)
  })

  it('réserve la suppression à son auteur communautaire', () => {
    const onDeleteStory = vi.fn()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { rerender } = render(<SocialView user={getGuest()} recipes={recipes} stories={[story]} currentAuthorId="another-author" onCreateStory={vi.fn()} onDeleteStory={onDeleteStory} onOpenRecipe={vi.fn()} />)
    expect(screen.queryByRole('button', { name: /Supprimer votre story/ })).toBeNull()

    rerender(<SocialView user={getGuest()} recipes={recipes} stories={[story]} currentAuthorId="community-author-1" onCreateStory={vi.fn()} onDeleteStory={onDeleteStory} onOpenRecipe={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /Supprimer votre story/ }))
    expect(onDeleteStory).toHaveBeenCalledWith(story)
  })
})
