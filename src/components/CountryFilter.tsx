import { Globe2 } from 'lucide-react'
import { countries, countryCodes } from '../data/countries'
import type { CountryCounts, CountrySelection } from '../lib/catalogCountry'
import { CountryFlag } from './CountryFlag'
import { SelectPopover } from './SelectPopover'

interface CountryFilterProps {
  value: CountrySelection
  counts: CountryCounts
  onChange: (country: CountrySelection) => void
  className?: string
  label?: string
}

const numberFormat = new Intl.NumberFormat('fr-FR')

export function CountryFilter({ value, counts, onChange, className = '', label = 'Filtrer par pays' }: CountryFilterProps) {
  const options = [
    {
      value: 'all' as const,
      label: 'Tous les pays',
      ariaLabel: `Tous les pays · ${numberFormat.format(counts.all)}`,
      content: <><Globe2 size={17} aria-hidden="true" /><span>Tous les pays</span><small>{numberFormat.format(counts.all)}</small></>,
    },
    ...countryCodes.map((country) => ({
      value: country,
      label: countries[country].name,
      ariaLabel: `${countries[country].name} · ${numberFormat.format(counts[country])}`,
      content: <><CountryFlag country={country} decorative className="country-filter__flag" width={18} /><span>{countries[country].name}</span><small>{numberFormat.format(counts[country])}</small></>,
    })),
  ]

  return (
    <SelectPopover
      className={`country-filter ${className}`.trim()}
      value={value}
      options={options}
      onChange={onChange}
      label={label}
      dataName="country-filter"
      icon={value === 'all'
        ? <Globe2 size={17} aria-hidden="true" />
        : <CountryFlag country={value} decorative className="country-filter__flag" width={18} />}
      renderValue={(option) => <><span>{option.label}</span><small>· {numberFormat.format(counts[value])}</small></>}
    />
  )
}
