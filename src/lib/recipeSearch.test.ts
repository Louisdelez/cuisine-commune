import { describe, expect, it } from 'vitest'
import { recipes } from '../data/recipes'
import { mentionsIngredient, recipeSearchScore, searchKey, searchRecipes, searchTokens } from './recipeSearch'
import { recipeMatchesPreferences } from './planner'
import type { UserPreferences } from '../types'

describe('recherche des recettes', () => {
  it('ignore accents, ligatures, apostrophes et tirets', () => {
    expect(searchKey('Bœuf')).toBe('boeuf')
    expect(searchKey('Œufs brouillés')).toBe('oeufs brouilles')
    expect(searchKey('l’ail')).toBe(searchKey("l'ail"))
    expect(searchKey('Pot-au-feu')).toBe('pot au feu')
    expect(searchTokens('  biryani   mouton ')).toEqual(['biryani', 'mouton'])
  })

  it('trouve les mots les plus courants, tapés au clavier', () => {
    expect(searchRecipes(recipes, 'oeuf').length).toBeGreaterThan(1_000)
    expect(searchRecipes(recipes, 'oeuf').length).toBe(searchRecipes(recipes, 'œuf').length)
    expect(searchRecipes(recipes, 'boeuf').length).toBe(searchRecipes(recipes, 'bœuf').length)
    expect(searchRecipes(recipes, 'boeuf').length).toBeGreaterThan(500)
    expect(searchRecipes(recipes, "l'ail").length).toBe(searchRecipes(recipes, 'l’ail').length)
    expect(searchRecipes(recipes, "l'ail").length).toBeGreaterThan(0)
    expect(searchRecipes(recipes, 'pot au feu').length).toBeGreaterThan(0)
    expect(searchRecipes(recipes, 'mouton biryani').length).toBeGreaterThan(0)
  })

  it('met les titres qui correspondent en tête', () => {
    // « ramen » est une catégorie (« Ramen froid »…) ; « caramen » (caramel en vietnamien) ne correspond pas.
    const ramen = searchRecipes(recipes, 'ramen')
    expect(searchKey(ramen[0].category)).toContain('ramen')
    expect(ramen.some((recipe) => searchKey(recipe.nativeTitle).includes('caramen'))).toBe(false)
    const [biryani] = searchRecipes(recipes, 'biryani')
    expect(searchKey(biryani.title)).toMatch(/^biryani/)
    expect(recipeSearchScore(biryani, searchTokens('biryani'))).toBeGreaterThan(recipeSearchScore(ramen[0], searchTokens('ramen')))
  })

  it('un mot doit commencer un mot : « oeuf » ne trouve pas « bœuf »', () => {
    expect(mentionsIngredient('Bœuf haché', 'oeuf')).toBe(false)
    expect(mentionsIngredient('Œufs frais', 'oeuf')).toBe(true)
    expect(mentionsIngredient('Lait de coco', 'lait de coco')).toBe(true)
    expect(mentionsIngredient('Épinards', 'epinards')).toBe(true)
  })

  it('écarte du planning un ingrédient à éviter saisi sans accent', () => {
    const preferences = { maxMinutes: 120, budget: 'Tous', diet: 'Tous', excludedAllergens: [], excludedIngredients: ['boeuf'] } as unknown as UserPreferences
    const beef = recipes.filter((recipe) => recipe.ingredients.some((ingredient) => searchKey(ingredient.item).split(' ').includes('boeuf')))
    expect(beef.length).toBeGreaterThan(100)
    expect(beef.every((recipe) => !recipeMatchesPreferences(recipe, preferences))).toBe(true)
  })
})
