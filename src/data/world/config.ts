import type { CountryCode } from '../../types'

export interface WorldCountryConfig {
  /** Nom français du pays. */
  name: string
  /** Écriture exigée dans les noms locaux (grec, cyrillique, arabe, devanagari). */
  nativeScript?: RegExp
}

export type WorldCountryCode = 'DE' | 'GR' | 'PT' | 'SE' | 'NO' | 'BE' | 'ES' | 'UA' | 'GB' | 'MA' | 'US' | 'CA' | 'AU' | 'VN' | 'MX' | 'BO' | 'NP'

/** Pays du catalogue « monde » : nom français et écriture attendue des noms locaux. */
export const worldCountries: Record<WorldCountryCode, WorldCountryConfig> = {
  DE: { name: 'Allemagne' },
  GR: { name: 'Grèce', nativeScript: /[Ͱ-Ͽἀ-῿]/u },
  PT: { name: 'Portugal' },
  SE: { name: 'Suède' },
  NO: { name: 'Norvège' },
  BE: { name: 'Belgique' },
  ES: { name: 'Espagne' },
  UA: { name: 'Ukraine', nativeScript: /[Ѐ-ӿ]/u },
  GB: { name: 'Royaume-Uni' },
  MA: { name: 'Maroc', nativeScript: /[؀-ۿⴰ-⵿]/u },
  US: { name: 'États-Unis' },
  CA: { name: 'Canada' },
  AU: { name: 'Australie' },
  VN: { name: 'Vietnam' },
  MX: { name: 'Mexique' },
  BO: { name: 'Bolivie' },
  NP: { name: 'Népal', nativeScript: /[ऀ-ॿ]/u },
}

// Vérification de compilation : chaque code « monde » est un CountryCode.
const _codesAreCountries: readonly CountryCode[] = Object.keys(worldCountries) as WorldCountryCode[]
void _codesAreCountries
