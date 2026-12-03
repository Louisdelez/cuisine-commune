import type { KeyboardEvent } from 'react'

interface MealCountControlProps {
  id: 'snack' | 'dessert'
  label: string
  value: number
  onChange: (value: number) => void
  className?: string
}

const counts = [0, 1, 2, 3] as const

export function MealCountControl({ id, label, value, onChange, className = '' }: MealCountControlProps) {
  const moveSelection = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex = currentIndex
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (currentIndex + counts.length - 1) % counts.length
    else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % counts.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = counts.length - 1
    else return
    event.preventDefault()
    const nextValue = counts[nextIndex]
    onChange(nextValue)
    const group = event.currentTarget.parentElement
    requestAnimationFrame(() => group?.querySelector<HTMLButtonElement>(`[data-count="${nextValue}"]`)?.focus())
  }

  return (
    <div className={`meal-count-control ${className}`} data-meal-count={id}>
      <div className="meal-count-control__heading">
        <span>{label}</span>
        <small>par jour</small>
      </div>
      <div className="meal-count-control__options" role="radiogroup" aria-label={`${label} par jour`}>
        {counts.map((count, index) => (
          <button
            key={count}
            type="button"
            className={value === count ? 'is-active' : ''}
            data-count={count}
            role="radio"
            aria-checked={value === count}
            tabIndex={value === count ? 0 : -1}
            aria-label={`${count} ${count === 1 ? label.toLowerCase().replace(/s$/, '') : label.toLowerCase()} par jour`}
            onClick={() => onChange(count)}
            onKeyDown={(event) => moveSelection(event, index)}
          >
            {count}
          </button>
        ))}
      </div>
    </div>
  )
}
