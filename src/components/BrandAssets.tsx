interface BrandMarkProps {
  className?: string
  eager?: boolean
}

interface WorldTableArtworkProps {
  className?: string
  decorative?: boolean
  eager?: boolean
}

export function BrandMark({ className = '', eager = false }: BrandMarkProps) {
  return (
    <img
      className={`brand-emblem ${className}`.trim()}
      src="/brand/meshi-emblem-96-v1.png"
      width={96}
      height={96}
      alt=""
      aria-hidden="true"
      decoding="async"
      loading={eager ? 'eager' : 'lazy'}
      data-brand-asset="emblem"
    />
  )
}

export function WorldTableArtwork({ className = '', decorative = false, eager = false }: WorldTableArtworkProps) {
  const alt = decorative
    ? ''
    : 'Illustration éditoriale d’une table conviviale réunissant plusieurs cuisines du monde'

  return (
    <picture
      className={`world-table-artwork ${className}`.trim()}
      aria-hidden={decorative ? 'true' : undefined}
      data-brand-asset="world-table"
    >
      <source media="(max-width: 680px)" srcSet="/brand/meshi-world-table-640-v1.webp" />
      <source media="(max-width: 1100px)" srcSet="/brand/meshi-world-table-960-v1.webp" />
      <img
        src="/brand/meshi-world-table-1536-v1.webp"
        width={1536}
        height={1024}
        alt={alt}
        decoding="async"
        loading={eager ? 'eager' : 'lazy'}
      />
    </picture>
  )
}
