import type { RecipeNotes } from '../types'

export const MAX_RECIPE_NOTE_LENGTH = 5_000

export function normalizeRecipeNoteText(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value.trim().slice(0, MAX_RECIPE_NOTE_LENGTH)
}

export function normalizeRecipeNotes(value: unknown): RecipeNotes {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}

  return Object.fromEntries(Object.entries(value).flatMap(([recipeId, note]) => {
    const normalizedId = recipeId.trim()
    const normalizedNote = normalizeRecipeNoteText(note)
    return normalizedId && normalizedNote ? [[normalizedId, normalizedNote]] : []
  }))
}

export function deleteRecipeNote(notes: unknown, recipeId: string): RecipeNotes {
  const normalizedId = recipeId.trim()
  return Object.fromEntries(
    Object.entries(normalizeRecipeNotes(notes)).filter(([storedId]) => storedId !== normalizedId),
  )
}

export function upsertRecipeNote(notes: unknown, recipeId: string, note: string): RecipeNotes {
  const normalizedId = recipeId.trim()
  const normalizedNote = normalizeRecipeNoteText(note)
  if (!normalizedId || !normalizedNote) return deleteRecipeNote(notes, normalizedId)
  return { ...normalizeRecipeNotes(notes), [normalizedId]: normalizedNote }
}

export function setRecipeNote(notes: unknown, recipeId: string, note: string | null): RecipeNotes {
  const normalizedNote = normalizeRecipeNoteText(note)
  return normalizedNote
    ? upsertRecipeNote(notes, recipeId, normalizedNote)
    : deleteRecipeNote(notes, recipeId)
}
