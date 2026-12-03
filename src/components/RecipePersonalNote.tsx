import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Check, LockKeyhole, NotebookPen, Pencil, Plus, Save, Trash2, X } from 'lucide-react'
import { MAX_RECIPE_NOTE_LENGTH } from '../lib/recipeNotes'

type NoteMode = 'view' | 'edit' | 'confirm-delete'

interface RecipePersonalNoteProps {
  recipeId: string
  recipeTitle: string
  note: string
  profileName: string
  onSave: (recipeId: string, note: string | null) => void
}

export function RecipePersonalNote({
  recipeId,
  recipeTitle,
  note,
  profileName,
  onSave,
}: RecipePersonalNoteProps) {
  const savedNote = note.trim()
  const [mode, setMode] = useState<NoteMode>('view')
  const [draft, setDraft] = useState(savedNote)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const deleteButtonRef = useRef<HTMLButtonElement>(null)
  const keepButtonRef = useRef<HTMLButtonElement>(null)
  const restoreDeleteFocusRef = useRef(false)
  const headingId = useId()
  const inputId = useId()
  const helpId = useId()
  const normalizedDraft = draft.trim()
  const canSave = normalizedDraft.length > 0 && normalizedDraft !== savedNote

  useEffect(() => {
    setDraft(savedNote)
    setMode('view')
  }, [recipeId, savedNote])

  useEffect(() => {
    if (mode !== 'edit') return
    textareaRef.current?.focus()
    textareaRef.current?.setSelectionRange(draft.length, draft.length)
  }, [mode])

  useEffect(() => {
    if (mode === 'confirm-delete') keepButtonRef.current?.focus()
    if (mode === 'view' && restoreDeleteFocusRef.current) {
      restoreDeleteFocusRef.current = false
      deleteButtonRef.current?.focus()
    }
  }, [mode, savedNote])

  const cancelDeletion = () => {
    restoreDeleteFocusRef.current = true
    setMode('view')
  }

  const beginEditing = () => {
    setDraft(savedNote)
    setMode('edit')
  }

  const cancelEditing = () => {
    setDraft(savedNote)
    setMode('view')
  }

  const saveDraft = () => {
    if (!canSave) return
    onSave(recipeId, normalizedDraft)
    setMode('view')
  }

  const handleEditorKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      cancelEditing()
      return
    }
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
      event.preventDefault()
      saveDraft()
    }
  }

  const confirmDeletion = () => {
    onSave(recipeId, null)
    setDraft('')
    setMode('view')
  }

  return (
    <section
      className={`recipe-section recipe-personal-note ${savedNote ? 'has-note' : 'is-empty'} ${mode === 'edit' ? 'is-editing' : ''}`.trim()}
      aria-labelledby={headingId}
      data-recipe-note={recipeId}
    >
      <header className="recipe-personal-note__header">
        <span className="recipe-personal-note__icon" aria-hidden="true"><NotebookPen size={20} /></span>
        <div>
          <p className="eyebrow">Votre carnet</p>
          <h2 id={headingId}>Ma note personnelle</h2>
          <small className="recipe-personal-note__privacy"><LockKeyhole size={12} aria-hidden="true" /> Privée · profil {profileName}</small>
        </div>
      </header>

      {mode === 'edit' && (
        <form className="recipe-personal-note__form" onSubmit={(event) => { event.preventDefault(); saveDraft() }}>
          <label htmlFor={inputId}>Note pour « {recipeTitle} »</label>
          <textarea
            ref={textareaRef}
            id={inputId}
            value={draft}
            maxLength={MAX_RECIPE_NOTE_LENGTH}
            rows={5}
            aria-describedby={helpId}
            aria-label={`Note personnelle pour ${recipeTitle}`}
            placeholder="Ex. réduire le sel, doubler la sauce, remplacer un ingrédient…"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleEditorKeyDown}
            className="recipe-personal-note__textarea"
            data-recipe-note-input
          />
          <div className="recipe-personal-note__footer">
            <small className="recipe-personal-note__counter" id={helpId}>{draft.length}/{MAX_RECIPE_NOTE_LENGTH} · Ctrl ou ⌘ + Entrée pour enregistrer</small>
            <div className="recipe-personal-note__actions">
              <button className="button button--secondary" type="button" onClick={cancelEditing} data-recipe-note-cancel>
                <X size={16} aria-hidden="true" /> Annuler
              </button>
              <button className="button button--primary" type="submit" disabled={!canSave} data-recipe-note-save>
                <Save size={16} aria-hidden="true" /> Enregistrer
              </button>
            </div>
          </div>
        </form>
      )}

      {mode === 'view' && !savedNote && (
        <div className="recipe-personal-note__body recipe-personal-note__empty">
          <p>Gardez ici vos ajustements pour la prochaine fois.</p>
          <button className="button button--secondary" type="button" onClick={beginEditing} data-recipe-note-add>
            <Plus size={16} aria-hidden="true" /> Ajouter une note
          </button>
        </div>
      )}

      {mode === 'view' && savedNote && (
        <div className="recipe-personal-note__body recipe-personal-note__saved">
          <p className="recipe-personal-note__text">{savedNote}</p>
          <div className="recipe-personal-note__actions">
            <button className="button button--secondary" type="button" onClick={beginEditing} data-recipe-note-edit>
              <Pencil size={15} aria-hidden="true" /> Modifier
            </button>
            <button ref={deleteButtonRef} className="danger-button" type="button" onClick={() => setMode('confirm-delete')} data-recipe-note-delete>
              <Trash2 size={15} aria-hidden="true" /> Supprimer
            </button>
          </div>
        </div>
      )}

      {mode === 'confirm-delete' && (
        <div className="recipe-personal-note__body recipe-personal-note__confirm" role="alert">
          <span aria-hidden="true"><Trash2 size={18} /></span>
          <div><strong>Supprimer cette note&nbsp;?</strong><p>Cette action retirera uniquement votre note personnelle.</p></div>
          <div className="recipe-personal-note__actions">
            <button ref={keepButtonRef} className="button button--secondary" type="button" onClick={cancelDeletion} data-recipe-note-keep>
              Conserver
            </button>
            <button className="danger-button" type="button" onClick={confirmDeletion} data-recipe-note-confirm-delete>
              <Check size={15} aria-hidden="true" /> Confirmer la suppression
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
