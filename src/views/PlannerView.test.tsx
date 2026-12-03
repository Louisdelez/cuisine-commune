import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { normalizeMealCountsByCountry } from '../lib/countryStorage'
import { defaultPreferences, type PublicUser } from '../types'
import { PlannerView } from './PlannerView'

const user = {
  id: 'planner-test',
  name: 'Louis',
  email: 'louis@example.test',
  createdAt: '2026-09-02T08:00:00.000Z',
  activeCountry: 'JP',
  preferences: { ...defaultPreferences, snacksPerDay: 1, dessertsPerDay: 1 },
  mealCountsByCountry: normalizeMealCountsByCountry(undefined, defaultPreferences),
  favorites: [],
  plans: {},
  recentlyViewed: [],
  shoppingChecks: {},
  recipeNotes: {},
} satisfies PublicUser

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-09-02T12:00:00'))
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0)
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('PlannerView', () => {
  it('relie les onglets de jours au panneau et permet la navigation au clavier', () => {
    render(<PlannerView
      user={user}
      recipes={[]}
      weekDate={new Date('2026-08-31T12:00:00')}
      onWeekChange={vi.fn()}
      onSavePlan={vi.fn()}
      onPick={vi.fn()}
      onExtraMealCount={vi.fn()}
      onRemoveExtraMeal={vi.fn()}
      onOpenRecipe={vi.fn()}
      onAutoPlan={vi.fn()}
    />)

    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(7)
    const selected = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true')!
    expect(selected).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', selected.id)

    fireEvent.keyDown(selected, { key: 'ArrowRight' })
    const nextSelected = screen.getAllByRole('tab').find((tab) => tab.getAttribute('aria-selected') === 'true')!
    expect(nextSelected).not.toBe(selected)
    expect(nextSelected).toHaveFocus()
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', nextSelected.id)
    expect(screen.getByRole('progressbar', { name: 'Créneaux planifiés cette semaine' })).toHaveAttribute('aria-valuemax', '35')
  })

  it('transmet la date réelle à Aujourd’hui même depuis une autre semaine', () => {
    const onWeekChange = vi.fn()
    render(<PlannerView
      user={user}
      recipes={[]}
      weekDate={new Date('2026-08-17T12:00:00')}
      onWeekChange={onWeekChange}
      onSavePlan={vi.fn()}
      onPick={vi.fn()}
      onExtraMealCount={vi.fn()}
      onRemoveExtraMeal={vi.fn()}
      onOpenRecipe={vi.fn()}
      onAutoPlan={vi.fn()}
    />)

    fireEvent.click(screen.getByRole('button', { name: 'Aujourd’hui' }))
    expect(onWeekChange).toHaveBeenCalledTimes(1)
    expect(onWeekChange.mock.calls[0][0]).toEqual(new Date('2026-09-02T12:00:00'))
  })
})
