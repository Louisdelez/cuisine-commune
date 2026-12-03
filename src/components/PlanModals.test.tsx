import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultPreferences, type PublicUser, type Recipe, type WeeklyPlan } from '../types'
import { AutoPlanModal, QuickPlanModal, RecipePickerModal } from './PlanModals'

function recipe(country: Recipe['country'], index: number): Recipe {
  const id = `${country.toLowerCase()}-dinner-${index}`
  return {
    id,
    slug: id,
    country,
    region: 'Test',
    style: 'Maison',
    role: 'Plat principal',
    familyKey: `${country}-family-${index}`,
    title: `${country === 'JP' ? 'Dîner japonais' : 'Dîner thaïlandais'} ${index}`,
    nativeTitle: '',
    romanizedTitle: id,
    description: '',
    culturalNote: '',
    category: 'Plats',
    mealTypes: ['dinner'],
    prepTime: 10,
    cookTime: 10,
    totalTime: 20,
    difficulty: 'Facile',
    budget: 'Petit',
    servings: 2,
    ingredients: [],
    steps: [],
    tags: [],
    dietary: [],
    allergens: [],
    season: 'Toute l’année',
    mainIngredient: 'riz',
    calories: 300,
    protein: 10,
    familyScore: 80,
    batchable: false,
    bentoSafe: false,
    leftoverFriendly: false,
    tip: '',
    storage: '',
    emoji: '🍚',
    palette: ['#fff', '#000'],
  }
}

const recipes = (['JP', 'TH'] as const).flatMap((country) =>
  Array.from({ length: 8 }, (_, index) => recipe(country, index)),
)

const user = {
  preferences: { ...defaultPreferences, snacksPerDay: 0, dessertsPerDay: 0 },
  favorites: ['th-dinner-0'],
  plans: {},
  recipeNotes: {},
} as PublicUser

afterEach(cleanup)

function choosePopoverOption(trigger: HTMLElement, optionValue: string) {
  fireEvent.click(trigger)
  const option = Array.from(document.querySelectorAll<HTMLButtonElement>('.select-popover__option'))
    .find((button) => button.getAttribute('data-meshi-select-option') === optionValue)
  expect(option, `option « ${optionValue} »`).toBeDefined()
  fireEvent.pointerDown(option!)
  expect(option).toBeInTheDocument()
  fireEvent.click(option!)
  return option!
}

describe('modales du planning multi-pays', () => {
  it('filtre le choix manuel par pays', () => {
    const { container } = render(<RecipePickerModal open onClose={vi.fn()} date={new Date('2026-08-31T12:00:00')} meal="dinner" recipes={recipes} user={user} onSelect={vi.fn()} />)

    expect(screen.getByText('Dîner japonais 0')).toBeInTheDocument()
    expect(screen.getByText('Dîner thaïlandais 0')).toBeInTheDocument()
    expect(container.querySelector('select')).not.toBeInTheDocument()

    const thaiOption = choosePopoverOption(
      screen.getByRole('button', { name: /Filtrer les recettes par pays · Toutes les cuisines/i }),
      'TH',
    )
    const thaiFlag = thaiOption.querySelector('[data-country-flag="TH"]')
    expect(thaiFlag).toHaveAttribute('src', '/flags/th.svg')
    expect(thaiFlag).toHaveAttribute('alt', '')
    expect(thaiFlag).toHaveAttribute('aria-hidden', 'true')

    expect(screen.queryByText('Dîner japonais 0')).not.toBeInTheDocument()
    expect(screen.getByText('Dîner thaïlandais 0')).toBeInTheDocument()
  })

  it('expose le filtre rapide comme un bouton bascule et le réinitialise à la fermeture', () => {
    const props = { onClose: vi.fn(), date: new Date('2026-08-31T12:00:00'), meal: 'dinner' as const, recipes, user, onSelect: vi.fn() }
    const { rerender } = render(<RecipePickerModal open {...props} />)

    expect(screen.getByRole('searchbox', { name: 'Rechercher dans les recettes' })).toBeInTheDocument()
    const quickFilter = screen.getByRole('button', { name: '25 min max.' })
    expect(quickFilter).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(quickFilter)
    expect(quickFilter).toHaveAttribute('aria-pressed', 'true')

    rerender(<RecipePickerModal open={false} {...props} />)
    rerender(<RecipePickerModal open {...props} />)
    expect(screen.getByRole('button', { name: '25 min max.' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('refuse de planifier tant que la date est vide ou invalide', () => {
    const onConfirm = vi.fn()
    render(<QuickPlanModal open onClose={vi.fn()} recipe={recipes[0]} onConfirm={onConfirm} />)

    const dateInput = screen.getByLabelText('Quel jour ?')
    const submit = screen.getByRole('button', { name: 'Ajouter au planning' })
    expect(dateInput).toBeRequired()
    expect(submit).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Soir' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.change(dateInput, { target: { value: '' } })
    expect(submit).toBeDisabled()
    fireEvent.click(submit)
    expect(onConfirm).not.toHaveBeenCalled()

    fireEvent.change(dateInput, { target: { value: '9999-12-31' } })
    expect(dateInput).toHaveAttribute('aria-invalid', 'true')
    expect(submit).toBeDisabled()
    fireEvent.click(submit)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('génère un mois multi-pays avec les réglages Cuisine Commune et aucun select natif', () => {
    const onConfirm = vi.fn()
    const onPreferences = vi.fn()
    const { container } = render(<AutoPlanModal
      open
      onClose={vi.fn()}
      weekDate={new Date('2026-08-15T12:00:00')}
      recipes={recipes}
      user={user}
      existingPlans={{}}
      onConfirm={onConfirm}
      onPreferences={onPreferences}
    />)

    expect(container.querySelector('select')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Mois' }))
    expect(screen.getByRole('button', { name: 'Mois' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByText('Choisir chaque jour individuellement').closest('summary')!)
    const daySelectors = container.querySelectorAll<HTMLButtonElement>('.auto-plan-days__list .select-popover__trigger')
    expect(daySelectors).toHaveLength(31)
    choosePopoverOption(daySelectors[0], 'TH')

    const settingSelectors = container.querySelectorAll<HTMLButtonElement>('.settings-grid .select-popover__trigger')
    expect(settingSelectors).toHaveLength(4)
    choosePopoverOption(settingSelectors[0], '4')
    choosePopoverOption(settingSelectors[1], '30')
    choosePopoverOption(settingSelectors[3], 'Maximale')

    fireEvent.click(screen.getByRole('button', { name: /Générer un aperçu/ }))

    expect(screen.getByText(/31 créneaux organisés/)).toBeInTheDocument()
    const previewThaiFlags = container.querySelectorAll('[data-country-flag="TH"]')
    expect(previewThaiFlags.length).toBeGreaterThan(0)
    previewThaiFlags.forEach((flag) => {
      expect(flag).toHaveAttribute('src', '/flags/th.svg')
      expect(flag).toHaveAccessibleName('Drapeau de Thaïlande')
    })
    fireEvent.click(screen.getByRole('button', { name: /Appliquer au planning/ }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onConfirm.mock.calls[0][0].length).toBeGreaterThan(1)
    const generatedPlans = onConfirm.mock.calls[0][0] as WeeklyPlan[]
    const firstDayDinner = generatedPlans
      .flatMap((plan) => Object.entries(plan.slots))
      .find(([slot]) => slot === '2026-08-01:dinner')
    expect(firstDayDinner?.[1].country).toBe('TH')
    expect(onPreferences).toHaveBeenCalledWith(expect.objectContaining({
      householdSize: 4,
      maxMinutes: 30,
      variety: 'Maximale',
    }))
    expect(container.querySelector('select')).not.toBeInTheDocument()
  })
})
