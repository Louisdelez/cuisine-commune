import { describe, expect, it } from 'vitest'
import {
  deleteRecipeNote,
  MAX_RECIPE_NOTE_LENGTH,
  normalizeRecipeNotes,
  setRecipeNote,
  upsertRecipeNote,
} from './recipeNotes'

describe('notes personnelles des recettes', () => {
  it('normalise les anciennes données et borne chaque note à 5 000 caractères', () => {
    const longNote = `  ${'a'.repeat(MAX_RECIPE_NOTE_LENGTH + 50)}  `

    expect(MAX_RECIPE_NOTE_LENGTH).toBe(5_000)
    expect(normalizeRecipeNotes(null)).toEqual({})
    expect(normalizeRecipeNotes([])).toEqual({})
    expect(normalizeRecipeNotes({
      '  jp-recette  ': '  Ajouter un peu de citron.  ',
      vide: '   ',
      nombre: 42,
      longue: longNote,
    })).toEqual({
      'jp-recette': 'Ajouter un peu de citron.',
      longue: 'a'.repeat(MAX_RECIPE_NOTE_LENGTH),
    })
  })

  it('ajoute ou remplace une note sans modifier la collection reçue', () => {
    const notes = { 'jp-recette': 'Première version' }
    const updated = upsertRecipeNote(notes, 'th-recette', ` ${'é'.repeat(MAX_RECIPE_NOTE_LENGTH + 1)} `)

    expect(updated).not.toBe(notes)
    expect(notes).toEqual({ 'jp-recette': 'Première version' })
    expect(updated['jp-recette']).toBe('Première version')
    expect(updated['th-recette']).toHaveLength(MAX_RECIPE_NOTE_LENGTH)
  })

  it('supprime explicitement une note ou lorsqu’un texte vide est enregistré', () => {
    const notes = { 'jp-recette': 'À refaire', 'th-recette': 'Plus épicé' }

    expect(deleteRecipeNote(notes, 'jp-recette')).toEqual({ 'th-recette': 'Plus épicé' })
    expect(setRecipeNote(notes, 'th-recette', '   ')).toEqual({ 'jp-recette': 'À refaire' })
    expect(setRecipeNote(notes, 'jp-recette', null)).toEqual({ 'th-recette': 'Plus épicé' })
    expect(notes).toEqual({ 'jp-recette': 'À refaire', 'th-recette': 'Plus épicé' })
  })
})
