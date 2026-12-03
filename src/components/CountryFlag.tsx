import type { ImgHTMLAttributes } from 'react'
import { countries } from '../data/countries'
import type { CountryCode } from '../types'

interface CountryFlagProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'alt' | 'src'> {
  country: CountryCode
  decorative?: boolean
  label?: string
}

export function CountryFlag({ country, decorative = true, label, className = '', ...imageProps }: CountryFlagProps) {
  const countryName = countries[country].name

  return (
    <img
      {...imageProps}
      className={`country-flag ${className}`.trim()}
      src={`/flags/${country.toLowerCase()}.svg`}
      alt={decorative ? '' : (label ?? `Drapeau de ${countryName}`)}
      aria-hidden={decorative || undefined}
      data-country-flag={country}
      decoding="async"
      draggable={false}
    />
  )
}
