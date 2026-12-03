import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RecipePersonalNote } from './RecipePersonalNote'

afterEach(cleanup)

const baseProps = {
  recipeId: 'jp-tamago-kake-gohan',
  recipeTitle: 'Tamago kake gohan',
  profileName: 'Louis',
}

describe('RecipePersonalNote', () => {
  it('ajoute une note au clavier dans un éditeur accessible et borné', () => {
    const onSave = vi.fn()
    const { container } = render(<RecipePersonalNote {...baseProps} note="" onSave={onSave} />)

    expect(container.querySelector('[data-recipe-note="jp-tamago-kake-gohan"]')).toBeInTheDocument()
    expect(screen.getByText('Privée · profil Louis')).toBeInTheDocument()
    const addButton = screen.getByRole('button', { name: 'Ajouter une note' })
    expect(addButton).toHaveAttribute('data-recipe-note-add')
    fireEvent.click(addButton)

    const input = screen.getByRole('textbox', { name: 'Note personnelle pour Tamago kake gohan' })
    expect(input).toHaveAttribute('maxlength', '5000')
    expect(input).toHaveFocus()
    expect(container.querySelector('[data-recipe-note-input]')).toBe(input)
    expect(screen.getByRole('button', { name: 'Annuler' })).toHaveAttribute('data-recipe-note-cancel')
    expect(screen.getByRole('button', { name: 'Enregistrer' })).toHaveAttribute('data-recipe-note-save')
    expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeDisabled()

    fireEvent.change(input, { target: { value: '  Mettre un peu moins de sauce.  ' } })
    fireEvent.keyDown(input, { key: 'Enter', ctrlKey: true })

    expect(onSave).toHaveBeenCalledWith('jp-tamago-kake-gohan', 'Mettre un peu moins de sauce.')
  })

  it('permet de modifier, annuler puis enregistrer une note existante', () => {
    const onSave = vi.fn()
    const { rerender } = render(<RecipePersonalNote {...baseProps} note="Ajouter du gingembre." onSave={onSave} />)

    expect(screen.getByText('Ajouter du gingembre.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Modifier' })).toHaveAttribute('data-recipe-note-edit')
    fireEvent.click(screen.getByRole('button', { name: 'Modifier' }))
    const input = screen.getByRole('textbox', { name: 'Note personnelle pour Tamago kake gohan' })
    fireEvent.change(input, { target: { value: 'Ajouter aussi de la ciboule.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }))

    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByText('Ajouter du gingembre.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Modifier' }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Ajouter aussi de la ciboule.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(onSave).toHaveBeenCalledWith('jp-tamago-kake-gohan', 'Ajouter aussi de la ciboule.')

    rerender(<RecipePersonalNote {...baseProps} note="Ajouter aussi de la ciboule." onSave={onSave} />)
    expect(screen.getByText('Ajouter aussi de la ciboule.')).toBeInTheDocument()
  })

  it('demande une confirmation intégrée avant de supprimer la note', () => {
    const onSave = vi.fn()
    render(<RecipePersonalNote {...baseProps} note="Cuire le riz cinq minutes de plus." onSave={onSave} />)

    expect(screen.getByRole('button', { name: 'Supprimer' })).toHaveAttribute('data-recipe-note-delete')
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Supprimer cette note ?')
    expect(screen.getByRole('button', { name: 'Conserver' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Confirmer la suppression' })).toHaveAttribute('data-recipe-note-confirm-delete')
    expect(onSave).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Conserver' }))
    expect(screen.getByRole('button', { name: 'Supprimer' })).toHaveFocus()
    expect(screen.getByText('Cuire le riz cinq minutes de plus.')).toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmer la suppression' }))
    expect(onSave).toHaveBeenCalledWith('jp-tamago-kake-gohan', null)
  })

  it('abandonne le brouillon lorsque la recette change', () => {
    const onSave = vi.fn()
    const { rerender } = render(<RecipePersonalNote {...baseProps} note="Première note" onSave={onSave} />)

    fireEvent.click(screen.getByRole('button', { name: 'Modifier' }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Brouillon non enregistré' } })
    rerender(<RecipePersonalNote recipeId="th-pad-krapao" recipeTitle="Pad krapao" note="Note thaïlandaise" profileName="Louis" onSave={onSave} />)

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.getByText('Note thaïlandaise')).toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })
})
