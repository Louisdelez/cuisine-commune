import { describe, expect, it } from 'vitest'
import { recipes } from '../data/recipes'
import { missingAllergens } from './allergenRules'
import type { Ingredient } from '../types'

const fiche = (allergens: string[], ...items: string[]) => ({ allergens, ingredients: items.map((item) => ({ item, quantity: 1 }) as Ingredient) })

describe('allergènes oubliés', () => {
  it('reconnaît les cas relevés par l’audit', () => {
    expect(missingAllergens(fiche(['Soja'], 'sauce soja claire'))).toEqual(['Gluten'])
    expect(missingAllergens(fiche([], 'spaghettis'))).toEqual(['Gluten'])
    expect(missingAllergens(fiche(['Soja'], 'sauce hoisin'))).toEqual(['Gluten'])
    expect(missingAllergens(fiche([], 'calmars émincés'))).toEqual(['Mollusques'])
    expect(missingAllergens(fiche([], 'fruits de mer')).sort()).toEqual(['Crustacés', 'Mollusques'])
    expect(missingAllergens(fiche([], 'céleri chinois'))).toEqual(['Céleri'])
    expect(missingAllergens(fiche([], 'moutarde karashi'))).toEqual(['Moutarde'])
    expect(missingAllergens(fiche([], 'graines de sésame'))).toEqual(['Sésame'])
    expect(missingAllergens(fiche([], 'sauce Worcestershire'))).toEqual(['Poisson'])
    // Feuilles et légumes de moutarde : comptés comme moutarde (décision de Louis, 6 décembre 2026).
    expect(missingAllergens(fiche([], 'feuilles de moutarde conservées'))).toEqual(['Moutarde'])
    expect(missingAllergens(fiche([], 'zhacai émincé'))).toEqual(['Moutarde'])
    expect(missingAllergens(fiche([], 'légumes marinés suancai'))).toEqual(['Moutarde'])
    expect(missingAllergens(fiche([], 'porc et meigan cai'))).toEqual(['Moutarde'])
    expect(missingAllergens(fiche([], 'légumes moutardes marinés'))).toEqual(['Moutarde'])
  })

  it('n’ajoute rien à tort', () => {
    expect(missingAllergens(fiche(['Gluten', 'Soja'], 'sauce soja'))).toEqual([])
    expect(missingAllergens(fiche([], 'sauce soja sans gluten'))).toEqual([])
    expect(missingAllergens(fiche([], 'tamari'))).toEqual([])
    expect(missingAllergens(fiche([], 'sauce Worcestershire japonaise'))).toEqual([])
  })

  it('aucune fiche du catalogue n’oublie un de ces allergènes', () => {
    const oublis = recipes.filter((recipe) => missingAllergens(recipe).length)
    expect(oublis.map((recipe) => recipe.id)).toEqual([])
  })
})
