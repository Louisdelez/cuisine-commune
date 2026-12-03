import { countryCodes } from '../data/countries'
import type { CountryCode } from '../types'

export type CountrySelection = CountryCode | 'all'

export type CountryCounts = Record<CountrySelection, number>

export function countByCountry<T extends { country: CountryCode }>(items: readonly T[]): CountryCounts {
  const counts = Object.fromEntries(countryCodes.map((country) => [country, 0])) as Record<CountryCode, number>

  items.forEach((item) => {
    counts[item.country] += 1
  })

  return { all: items.length, ...counts }
}

export function filterByCountry<T extends { country: CountryCode }>(
  items: readonly T[],
  country: CountrySelection,
): T[] {
  return country === 'all' ? [...items] : items.filter((item) => item.country === country)
}

