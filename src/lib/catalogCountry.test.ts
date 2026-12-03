import { describe, expect, it } from 'vitest'
import { countByCountry, filterByCountry } from './catalogCountry'

const samples = [
  { id: 'jp-1', country: 'JP' as const },
  { id: 'jp-2', country: 'JP' as const },
  { id: 'th-1', country: 'TH' as const },
  { id: 'il-1', country: 'IL' as const },
]

describe('catalog country helpers', () => {
  it('compte le catalogue global et chacune des vingt-neuf cuisines', () => {
    const counts = countByCountry(samples)

    expect(counts).toMatchObject({ all: 4, JP: 2, TH: 1, IL: 1 })
    expect(Object.keys(counts)).toHaveLength(30)
    expect(counts.CN).toBe(0)
  })

  it('conserve tout le catalogue avec Tous les pays et filtre un pays précis', () => {
    expect(filterByCountry(samples, 'all')).toEqual(samples)
    expect(filterByCountry(samples, 'JP').map((item) => item.id)).toEqual(['jp-1', 'jp-2'])
    expect(filterByCountry(samples, 'BR')).toEqual([])
  })
})

