import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Modal } from './Modal'

beforeEach(() => {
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

describe('Modal', () => {
  it('utilise un titre unique pour chaque dialogue', () => {
    render(<>
      <Modal open onClose={vi.fn()} title="Première fenêtre"><p>Contenu un</p></Modal>
      <Modal open onClose={vi.fn()} title="Deuxième fenêtre"><p>Contenu deux</p></Modal>
    </>)

    const dialogs = screen.getAllByRole('dialog')
    expect(dialogs).toHaveLength(2)
    expect(dialogs[0]).toHaveAccessibleName('Première fenêtre')
    expect(dialogs[1]).toHaveAccessibleName('Deuxième fenêtre')
    expect(dialogs[0].getAttribute('aria-labelledby')).not.toBe(dialogs[1].getAttribute('aria-labelledby'))
    expect(document.body).toHaveClass('modal-open')
  })

  it('garde le clavier dans le dialogue et restaure le focus à la fermeture', async () => {
    const origin = document.createElement('button')
    origin.textContent = 'Ouvrir'
    document.body.append(origin)
    origin.focus()
    const onClose = vi.fn()
    const { rerender } = render(
      <Modal open onClose={onClose} title="Fenêtre accessible">
        <a href="/aide">Aide</a>
        <span contentEditable suppressContentEditableWarning tabIndex={0}>Texte éditable</span>
      </Modal>,
    )

    const dialog = screen.getByRole('dialog')
    const closeButton = screen.getByRole('button', { name: 'Fermer' })
    const editable = dialog.querySelector<HTMLElement>('[contenteditable="true"]')!
    await waitFor(() => expect(closeButton).toHaveFocus())
    editable.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(closeButton).toHaveFocus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)

    rerender(<Modal open={false} onClose={onClose} title="Fenêtre accessible"><p>Fermée</p></Modal>)
    expect(origin).toHaveFocus()
    expect(document.body).not.toHaveClass('modal-open')
    origin.remove()
  })
})
