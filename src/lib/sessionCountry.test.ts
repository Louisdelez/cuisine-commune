import { beforeEach, describe, expect, it } from 'vitest'
import { defaultPreferences } from '../types'
import { getCurrentUser } from './auth'
import { getGuest } from './guest'

function memoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() { return values.size },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => { values.delete(key) },
    setItem: (key, value) => { values.set(key, String(value)) },
  }
}

describe('pays actif des sessions', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: memoryStorage(),
    })
  })

  it('restaure la Thaïlande et fusionne les anciennes clés de planning par pays', () => {
    localStorage.setItem('meshi.users.v1', JSON.stringify([{
      id: 'thai-user',
      name: 'Mali',
      email: 'mali@example.test',
      passwordHash: 'hash',
      passwordSalt: 'salt',
      createdAt: '2026-08-31T00:00:00.000Z',
      activeCountry: 'TH',
      preferences: { ...defaultPreferences, snacksPerDay: 2, dessertsPerDay: 3 },
      favorites: ['jp-favorite', 'th-favorite'],
      recentlyViewed: ['jp-recent', 'th-recent'],
      plans: {
        'JP:2026-W36': { weekKey: '2026-W36', country: 'JP', slots: {} },
        'TH:2026-W36': { weekKey: '2026-W36', country: 'TH', slots: {} },
      },
      shoppingChecks: {
        'JP:week:2026-W36': ['riz-japonais'],
        'TH:week:2026-W36': ['riz-jasmin'],
      },
    }]))
    localStorage.setItem('meshi.session.v1', 'thai-user')

    const user = getCurrentUser()
    expect(user?.activeCountry).toBe('TH')
    expect(Object.keys(user?.plans ?? {})).toEqual(['2026-W36'])
    expect(user?.shoppingChecks).toEqual({
      'week:2026-W36': ['riz-japonais', 'riz-jasmin'],
    })
    expect(user?.mealCountsByCountry.TH).toEqual({ snacksPerDay: 2, dessertsPerDay: 3 })
    expect(user?.mealCountsByCountry.IL).toEqual({ snacksPerDay: 2, dessertsPerDay: 3 })
  })

  it('restaure des nombres de goûters et desserts déjà isolés', () => {
    localStorage.setItem('meshi.guest.v1', JSON.stringify({
      id: 'guest',
      name: 'Invité',
      activeCountry: 'IL',
      preferences: { ...defaultPreferences, snacksPerDay: 1, dessertsPerDay: 1 },
      mealCountsByCountry: {
        JP: { snacksPerDay: 1, dessertsPerDay: 2 },
        IL: { snacksPerDay: 3, dessertsPerDay: 0 },
      },
    }))

    const guest = getGuest()
    expect(guest.mealCountsByCountry.JP).toEqual({ snacksPerDay: 1, dessertsPerDay: 2 })
    expect(guest.mealCountsByCountry.IL).toEqual({ snacksPerDay: 3, dessertsPerDay: 0 })
    expect(guest.mealCountsByCountry.TH).toEqual({ snacksPerDay: 1, dessertsPerDay: 1 })
  })

  it('restaure les pays disponibles pour un invité et replie un code invalide sur JP', () => {
    localStorage.setItem('meshi.guest.v1', JSON.stringify({
      id: 'guest',
      name: 'Invité',
      activeCountry: 'TH',
    }))
    expect(getGuest().activeCountry).toBe('TH')

    localStorage.setItem('meshi.guest.v1', JSON.stringify({
      id: 'guest',
      name: 'Invité',
      activeCountry: 'CN',
    }))
    expect(getGuest().activeCountry).toBe('CN')

    localStorage.setItem('meshi.guest.v1', JSON.stringify({
      id: 'guest',
      name: 'Invité',
      activeCountry: 'KR',
    }))
    expect(getGuest().activeCountry).toBe('KR')

    localStorage.setItem('meshi.guest.v1', JSON.stringify({
      id: 'guest',
      name: 'Invité',
      activeCountry: 'DZ',
    }))
    expect(getGuest().activeCountry).toBe('DZ')

    localStorage.setItem('meshi.guest.v1', JSON.stringify({
      id: 'guest',
      name: 'Invité',
      activeCountry: 'IT',
    }))
    expect(getGuest().activeCountry).toBe('IT')

    localStorage.setItem('meshi.guest.v1', JSON.stringify({
      id: 'guest',
      name: 'Invité',
      activeCountry: 'IN',
    }))
    expect(getGuest().activeCountry).toBe('IN')

    localStorage.setItem('meshi.guest.v1', JSON.stringify({
      id: 'guest',
      name: 'Invité',
      activeCountry: 'BR',
    }))
    expect(getGuest().activeCountry).toBe('BR')

    localStorage.setItem('meshi.guest.v1', JSON.stringify({
      id: 'guest',
      name: 'Invité',
      activeCountry: 'RU',
    }))
    expect(getGuest().activeCountry).toBe('RU')

    localStorage.setItem('meshi.guest.v1', JSON.stringify({
      id: 'guest',
      name: 'Invité',
      activeCountry: 'IL',
    }))
    expect(getGuest().activeCountry).toBe('IL')

    localStorage.setItem('meshi.guest.v1', JSON.stringify({
      id: 'guest',
      name: 'Invité',
      activeCountry: 'ZZ',
    }))
    expect(getGuest().activeCountry).toBe('JP')
  })
})
