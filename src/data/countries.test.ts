import { describe, expect, it } from 'vitest'

import { countries, countryCodes, getCountryGreeting, getCountryMetadata } from './countries'

describe('pays disponibles', () => {
  it('propose vingt-neuf cuisines avec 800 recettes chacune', () => {
    expect(countryCodes).toEqual(['JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP'])
    expect(countryCodes.map((code) => countries[code].recipeCount)).toEqual(Array.from({ length: 29 }, () => 800))
    expect(getCountryMetadata('IL')).toMatchObject({
      name: 'Israël',
      adjective: 'israélienne',
      language: 'he',
    })
    expect(countryCodes.every((code) => !('flag' in countries[code]))).toBe(true)
  })

  it('utilise les salutations chinoises selon le moment de la journée', () => {
    expect(getCountryGreeting('CN', 8)).toBe('Zǎoshang hǎo')
    expect(getCountryGreeting('CN', 14)).toBe('Nǐ hǎo')
    expect(getCountryGreeting('CN', 21)).toBe('Wǎnshang hǎo')
  })

  it('utilise la salutation coréenne à chaque moment de la journée', () => {
    expect(getCountryGreeting('KR', 8)).toBe('Annyeonghaseyo')
    expect(getCountryGreeting('KR', 14)).toBe('Annyeonghaseyo')
    expect(getCountryGreeting('KR', 21)).toBe('Annyeonghaseyo')
  })

  it('utilise les salutations algériennes selon le moment de la journée', () => {
    expect(getCountryGreeting('DZ', 8)).toBe('Sbah el khir')
    expect(getCountryGreeting('DZ', 14)).toBe('Salam')
    expect(getCountryGreeting('DZ', 21)).toBe('Msa el khir')
  })

  it('utilise les salutations italiennes selon le moment de la journée', () => {
    expect(getCountryGreeting('IT', 8)).toBe('Buongiorno')
    expect(getCountryGreeting('IT', 14)).toBe('Buongiorno')
    expect(getCountryGreeting('IT', 21)).toBe('Buonasera')
  })

  it('utilise la salutation indienne à chaque moment de la journée', () => {
    expect(getCountryGreeting('IN', 8)).toBe('Namaste')
    expect(getCountryGreeting('IN', 14)).toBe('Namaste')
    expect(getCountryGreeting('IN', 21)).toBe('Namaste')
  })

  it('utilise les salutations brésiliennes selon le moment de la journée', () => {
    expect(getCountryGreeting('BR', 8)).toBe('Bom dia')
    expect(getCountryGreeting('BR', 14)).toBe('Olá')
    expect(getCountryGreeting('BR', 21)).toBe('Boa noite')
  })

  it('utilise les salutations russes selon le moment de la journée', () => {
    expect(getCountryGreeting('RU', 8)).toBe('Dobroye utro')
    expect(getCountryGreeting('RU', 14)).toBe('Zdravstvuyte')
    expect(getCountryGreeting('RU', 21)).toBe('Dobryy vecher')
  })

  it('utilise les salutations hébraïques selon le moment de la journée', () => {
    expect(getCountryGreeting('IL', 8)).toBe('Boker tov')
    expect(getCountryGreeting('IL', 14)).toBe('Shalom')
    expect(getCountryGreeting('IL', 21)).toBe('Erev tov')
  })

  it('utilise les salutations françaises selon le moment de la journée', () => {
    expect(getCountryMetadata('FR')).toMatchObject({ name: 'France', adjective: 'française', language: 'fr' })
    expect(getCountryGreeting('FR', 8)).toBe('Bonjour')
    expect(getCountryGreeting('FR', 14)).toBe('Bonjour')
    expect(getCountryGreeting('FR', 21)).toBe('Bonsoir')
  })

  it('utilise les salutations suisses alémaniques selon le moment de la journée', () => {
    expect(getCountryMetadata('CH')).toMatchObject({ name: 'Suisse', adjective: 'suisse', language: 'de' })
    expect(getCountryGreeting('CH', 8)).toBe('Guete Morge')
    expect(getCountryGreeting('CH', 14)).toBe('Grüezi')
    expect(getCountryGreeting('CH', 21)).toBe('Guete Abig')
  })
})
