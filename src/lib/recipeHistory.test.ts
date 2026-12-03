import { describe, expect, it } from 'vitest'
import { addRecentlyViewedByCountry } from './recipeHistory'

const japanese = Array.from({ length: 24 }, (_, index) => ({
  id: 'jp-' + index,
  country: 'JP' as const,
}))
const thai = Array.from({ length: 24 }, (_, index) => ({
  id: 'th-' + index,
  country: 'TH' as const,
}))
const chinese = Array.from({ length: 24 }, (_, index) => ({
  id: 'cn-' + index,
  country: 'CN' as const,
}))
const korean = Array.from({ length: 24 }, (_, index) => ({
  id: 'kr-' + index,
  country: 'KR' as const,
}))
const algerian = Array.from({ length: 24 }, (_, index) => ({
  id: 'dz-' + index,
  country: 'DZ' as const,
}))
const italian = Array.from({ length: 24 }, (_, index) => ({
  id: 'it-' + index,
  country: 'IT' as const,
}))
const indian = Array.from({ length: 24 }, (_, index) => ({
  id: 'in-' + index,
  country: 'IN' as const,
}))
const brazilian = Array.from({ length: 24 }, (_, index) => ({
  id: 'br-' + index,
  country: 'BR' as const,
}))
const russian = Array.from({ length: 24 }, (_, index) => ({
  id: 'ru-' + index,
  country: 'RU' as const,
}))
const israeli = Array.from({ length: 24 }, (_, index) => ({
  id: 'il-' + index,
  country: 'IL' as const,
}))
const catalogue = [...japanese, ...thai, ...chinese, ...korean, ...algerian, ...italian, ...indian, ...brazilian, ...russian, ...israeli]

describe('historique récent séparé par pays', () => {
  it('garde vingt recettes de chaque pays sans éviction croisée', () => {
    const initial = [
      ...japanese.slice(0, 20),
      ...thai.slice(0, 20),
      ...chinese.slice(0, 20),
      ...korean.slice(0, 20),
      ...algerian.slice(0, 20),
      ...italian.slice(0, 20),
      ...indian.slice(0, 20),
      ...brazilian.slice(0, 20),
      ...russian.slice(0, 20),
      ...israeli.slice(0, 20),
    ].map((recipe) => recipe.id)
    const updated = addRecentlyViewedByCountry(initial, israeli[20], catalogue)

    expect(updated.filter((id) => id.startsWith('JP-') || id.startsWith('jp-'))).toHaveLength(20)
    expect(updated.filter((id) => id.startsWith('TH-') || id.startsWith('th-'))).toHaveLength(20)
    expect(updated.filter((id) => id.startsWith('CN-') || id.startsWith('cn-'))).toHaveLength(20)
    expect(updated.filter((id) => id.startsWith('KR-') || id.startsWith('kr-'))).toHaveLength(20)
    expect(updated.filter((id) => id.startsWith('DZ-') || id.startsWith('dz-'))).toHaveLength(20)
    expect(updated.filter((id) => id.startsWith('IT-') || id.startsWith('it-'))).toHaveLength(20)
    expect(updated.filter((id) => id.startsWith('IN-') || id.startsWith('in-'))).toHaveLength(20)
    expect(updated.filter((id) => id.startsWith('BR-') || id.startsWith('br-'))).toHaveLength(20)
    expect(updated.filter((id) => id.startsWith('RU-') || id.startsWith('ru-'))).toHaveLength(20)
    expect(updated.filter((id) => id.startsWith('IL-') || id.startsWith('il-'))).toHaveLength(20)
    expect(updated.filter((id) => id.startsWith('il-'))[0]).toBe('il-20')
    expect(updated).toContain('jp-19')
  })

  it('déduplique la recette ouverte sans altérer l’autre cuisine', () => {
    const initial = ['jp-0', 'th-0', 'jp-1', 'th-1']
    const updated = addRecentlyViewedByCountry(initial, japanese[1], catalogue)

    expect(updated.filter((id) => id === 'jp-1')).toHaveLength(1)
    expect(updated.filter((id) => id.startsWith('th-'))).toEqual(['th-0', 'th-1'])
  })
})
