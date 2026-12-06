import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export interface SocialSheetProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  /** Hauteur maximale du panneau (par défaut 85 % de l’écran). */
  tall?: boolean
}

/** Panneau qui monte du bas de l’écran (menu « Créer », commentaires). */
export function SocialSheet({ open, title, onClose, children, tall = false }: SocialSheetProps) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const previousFocus = useRef<Element | null>(null)
  // Lu par référence : le parent recrée souvent `onClose`, et l’effet ne doit
  // pas se rejouer (il redonnerait le focus au panneau à chaque lettre tapée).
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return undefined
    previousFocus.current = document.activeElement
    panelRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      if (previousFocus.current instanceof HTMLElement) previousFocus.current.focus()
    }
  }, [open])

  if (!open) return null
  return createPortal(
    <div className="social-sheet" data-social-sheet>
      <button className="social-sheet__backdrop" type="button" aria-label="Fermer" tabIndex={-1} onClick={onClose} />
      <div
        ref={panelRef}
        className={`social-sheet__panel${tall ? ' social-sheet__panel--tall' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <span className="social-sheet__handle" aria-hidden="true" />
        <h2 className="social-sheet__title" id={titleId}>{title}</h2>
        <div className="social-sheet__body">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
