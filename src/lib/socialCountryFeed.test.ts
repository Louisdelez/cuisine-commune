import { describe, expect, it } from 'vitest'
import { countryCodes } from '../data/countries'
import { recipes } from '../data/recipes'
import { isRecipeImagePending } from './recipePhotos'
import { countryAccounts, getAutoPostCount, getAutoPosts, getAutoStories, getPublishingCountries, storyDayStart } from './socialCountryFeed'

const publishing = getPublishingCountries(recipes)
const publishedRecipes = recipes.filter((recipe) => publishing.includes(recipe.country))

describe('comptes pays et contenus automatiques du Social', () => {
  it('crée un compte officiel par pays', () => {
    expect(Object.keys(countryAccounts)).toHaveLength(countryCodes.length)
    expect(countryAccounts.JP.handle).toBe('cuisine.japon')
    expect(countryAccounts.CH.handle).toBe('cuisine.suisse')
    expect(countryAccounts.GB.handle).toBe('cuisine.royaume_uni')
    expect(new Set(Object.values(countryAccounts).map((account) => account.handle)).size).toBe(countryCodes.length)
  })

  it('ne fait publier que les pays dont toutes les recettes ont leur image', () => {
    const complete = countryCodes.filter((code) => recipes.filter((recipe) => recipe.country === code).every((recipe) => !isRecipeImagePending(recipe.id)))
    expect(publishing).toEqual(complete)
    expect(publishing).toEqual(expect.arrayContaining(['JP', 'CN', 'TH', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL']))
    expect(publishing).not.toContain('FR')
    const morning = new Date(2026, 11, 16, 8, 0).getTime()
    expect(getAutoStories(recipes, morning).every((story) => !isRecipeImagePending(story.recipe.id))).toBe(true)
    expect(getAutoPosts(recipes, 0, 60, morning).every((post) => !isRecipeImagePending(post.recipe.id))).toBe(true)
  })

  it('publie chaque matin à 6 h 30 une story petit-déjeuner par pays, visible 24 heures', () => {
    const morning = new Date(2026, 11, 6, 8, 0).getTime()
    const stories = getAutoStories(recipes, morning)
    expect(stories).toHaveLength(publishing.length)
    expect(stories.every((story) => story.recipe.mealTypes.includes('breakfast') && story.recipe.country === story.account.country)).toBe(true)
    expect(new Date(stories[0].createdAt).getHours()).toBe(6)
    expect(new Date(stories[0].createdAt).getMinutes()).toBe(30)
    expect(Date.parse(stories[0].expiresAt) - Date.parse(stories[0].createdAt)).toBe(24 * 60 * 60 * 1_000)

    const beforeSix = getAutoStories(recipes, new Date(2026, 11, 6, 6, 0).getTime())
    const afterSix = getAutoStories(recipes, new Date(2026, 11, 6, 6, 31).getTime())
    const nextDay = getAutoStories(recipes, new Date(2026, 11, 7, 7, 0).getTime())
    expect(beforeSix[0].id).not.toBe(afterSix[0].id)
    expect(afterSix.map((story) => story.recipe.id)).toEqual(stories.map((story) => story.recipe.id))
    expect(nextDay.map((story) => story.recipe.id)).not.toEqual(stories.map((story) => story.recipe.id))
    expect(storyDayStart(new Date(2026, 11, 6, 6, 0).getTime()).getDate()).toBe(5)
  })

  it('publie toutes les recettes des pays qui publient, une seule fois chacune, en alternant les pays', () => {
    const now = new Date(2026, 11, 6, 12, 0).getTime()
    expect(getAutoPostCount(recipes)).toBe(publishedRecipes.length)
    const posts = getAutoPosts(recipes, 0, recipes.length, now)
    expect(posts).toHaveLength(publishedRecipes.length)
    expect(new Set(posts.map((post) => post.recipe.id)).size).toBe(publishedRecipes.length)
    expect(posts.every((post) => post.recipe.country === post.account.country)).toBe(true)
    expect(new Set(posts.slice(0, publishing.length).map((post) => post.account.country)).size).toBe(publishing.length)
    expect(getAutoPosts(recipes, 10, 5, now).map((post) => post.id)).toEqual(posts.slice(10, 15).map((post) => post.id))
  })
})
