import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { recipes } from '../data/recipes'
import { getGuest } from '../lib/guest'
import { SocialStoryComposer } from './SocialStoryComposer'

function renderCreator(props: Partial<Parameters<typeof SocialStoryComposer>[0]> = {}) {
  const handlers = { onClose: vi.fn(), onPublish: vi.fn(async () => undefined) }
  render(<SocialStoryComposer open user={getGuest()} recipes={recipes} initialRecipe={null} {...handlers} {...props} />)
  return handlers
}

describe('Créateur plein écran (appareil photo)', () => {
  afterEach(() => cleanup())

  it('ouvre l’appareil photo avec déclencheur, photothèque, caméra avant/arrière et onglets Publication / Story', () => {
    renderCreator()
    const creator = screen.getByRole('dialog', { name: 'Créer une story' })
    expect(creator).toHaveAttribute('data-creator-step', 'camera')
    expect(screen.getByRole('button', { name: 'Prendre la photo de la story' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ouvrir la photothèque' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Changer de caméra' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Story' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByLabelText('Choisir une photo dans la photothèque')).toHaveAttribute('accept', 'image/*')
    expect(screen.getByLabelText('Prendre une photo avec l’appareil photo')).toHaveAttribute('capture', 'environment')
  })

  it('bascule en mode Publication depuis les onglets', () => {
    renderCreator()
    fireEvent.click(screen.getByRole('tab', { name: 'Publication' }))
    expect(screen.getByRole('dialog', { name: 'Nouvelle publication' })).toHaveAttribute('data-creator-mode', 'post')
    expect(screen.getByRole('button', { name: 'Prendre la photo de la publication' })).toBeInTheDocument()
  })

  it('propose l’appareil photo du système quand la caméra intégrée est indisponible', () => {
    renderCreator()
    expect(screen.getByRole('button', { name: 'Ouvrir l’appareil photo' })).toBeInTheDocument()
  })

  it('affiche la recette liée et se ferme avec la croix', () => {
    const { onClose } = renderCreator({ initialRecipe: recipes[0], kind: 'story' })
    expect(document.querySelector(`[data-story-selected-recipe="${recipes[0].id}"]`)).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
