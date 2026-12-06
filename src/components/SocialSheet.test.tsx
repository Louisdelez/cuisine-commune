import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SocialSheet } from './SocialSheet'

function SheetWithSearch({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('')
  // Une fonction de fermeture neuve à chaque rendu, comme dans le créateur de story.
  return (
    <SocialSheet open title="Lier une recette" onClose={() => onClose()}>
      <input aria-label="Rechercher" value={query} onChange={(event) => setQuery(event.target.value)} />
    </SocialSheet>
  )
}

describe('SocialSheet', () => {
  it('garde le focus dans le champ pendant la saisie', () => {
    const onClose = vi.fn()
    render(<SheetWithSearch onClose={onClose} />)
    const field = screen.getByLabelText('Rechercher')
    field.focus()
    for (const letter of ['r', 'a', 'm']) {
      fireEvent.change(field, { target: { value: `${(field as HTMLInputElement).value}${letter}` } })
      expect(document.activeElement).toBe(field)
    }
    expect((field as HTMLInputElement).value).toBe('ram')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
