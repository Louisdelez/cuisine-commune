import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { normalizeMealCountsByCountry } from '../lib/countryStorage'
import { defaultPreferences, type PublicUser } from '../types'
import { ProfileView } from './ProfileView'

const user: PublicUser = {
  id: 'profile-test',
  name: 'Louis',
  email: 'louis@example.test',
  createdAt: '2026-09-02T08:00:00.000Z',
  activeCountry: 'JP',
  preferences: { ...defaultPreferences, householdSize: 2, maxMinutes: 45 },
  mealCountsByCountry: normalizeMealCountsByCountry(undefined, defaultPreferences),
  favorites: [],
  plans: {},
  recentlyViewed: [],
  shoppingChecks: {},
  recipeNotes: {},
}

beforeEach(() => {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn().mockReturnValue({ matches: false }),
  })
})

afterEach(cleanup)

describe('ProfileView', () => {
  it('n’affiche Synchronisé que lorsque le compte distant n’a aucune mutation en attente', () => {
    const { rerender } = render(
      <ProfileView user={user} syncStatus="pending" pendingSyncCount={2} onPreferences={vi.fn()} onExit={vi.fn()} onDelete={vi.fn()} canInstall={false} onInstall={vi.fn()} onToast={vi.fn()} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Paramètres et activité' }))

    expect(screen.getByText('2 modifications à synchroniser')).toBeInTheDocument()
    expect(screen.queryByText('Synchronisé')).toBeNull()

    rerender(
      <ProfileView user={user} syncStatus="offline" pendingSyncCount={2} onPreferences={vi.fn()} onExit={vi.fn()} onDelete={vi.fn()} canInstall={false} onInstall={vi.fn()} onToast={vi.fn()} />,
    )
    expect(screen.getByText('Hors ligne · 2 en attente')).toBeInTheDocument()

    rerender(
      <ProfileView user={user} syncStatus="synced" pendingSyncCount={0} onPreferences={vi.fn()} onExit={vi.fn()} onDelete={vi.fn()} canInstall={false} onInstall={vi.fn()} onToast={vi.fn()} />,
    )
    expect(screen.getByText('Synchronisé')).toBeInTheDocument()
  })

  it('affiche un profil façon réseau photo avec compteurs, boutons, onglets et menu des paramètres', () => {
    render(
      <ProfileView user={user} onPreferences={vi.fn()} onExit={vi.fn()} onDelete={vi.fn()} canInstall={false} onInstall={vi.fn()} onToast={vi.fn()} />,
    )
    expect(screen.getByText('publications')).toBeInTheDocument()
    expect(screen.getByText(/^abonnés?$/)).toBeInTheDocument()
    expect(screen.getByText(/^abonnements?$/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Modifier le profil' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Partager le profil' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Publications' })).toHaveAttribute('aria-selected', 'true')
    fireEvent.click(screen.getByRole('tab', { name: 'Enregistrements' }))
    expect(screen.getByRole('tab', { name: 'Enregistrements' })).toHaveAttribute('aria-selected', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Paramètres et activité' }))
    expect(screen.getByRole('heading', { name: 'Paramètres et activité' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retour au profil' }))
    expect(screen.getByRole('button', { name: 'Modifier le profil' })).toBeInTheDocument()
  })

  it('laisse le landmark main unique au conteneur de l’application', () => {
    render(
      <ProfileView user={user} onPreferences={vi.fn()} onExit={vi.fn()} onDelete={vi.fn()} canInstall={false} onInstall={vi.fn()} onToast={vi.fn()} />,
    )

    expect(document.querySelector('.profile-view main')).toBeNull()
  })

  it('confirme la suppression dans une modale avec mot de passe masqué et erreur persistante', async () => {
    const onDelete = vi.fn().mockRejectedValue(new Error('Mot de passe incorrect.'))
    render(
      <ProfileView user={user} onPreferences={vi.fn()} onExit={vi.fn()} onDelete={onDelete} canInstall={false} onInstall={vi.fn()} onToast={vi.fn()} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Paramètres et activité' }))

    fireEvent.click(screen.getByRole('button', { name: 'Supprimer ce compte' }))
    const password = screen.getByLabelText('Mot de passe actuel')
    expect(password).toHaveAttribute('type', 'password')
    expect(password).toHaveAttribute('autocomplete', 'current-password')

    fireEvent.change(password, { target: { value: 'mot-de-passe-incorrect' } })
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer définitivement le compte' }))

    await waitFor(() => expect(onDelete).toHaveBeenCalledWith('mot-de-passe-incorrect'))
    expect(screen.getByRole('alert')).toHaveTextContent('Mot de passe incorrect.')
    expect(screen.getByLabelText('Mot de passe actuel')).toHaveValue('mot-de-passe-incorrect')
  })

  it('modifie les préférences avec les menus Cuisine Commune sans select natif', () => {
    const onPreferences = vi.fn()
    render(
      <ProfileView
        user={user}
        onPreferences={onPreferences}
        onExit={vi.fn()}
        onDelete={vi.fn()}
        canInstall={false}
        onInstall={vi.fn()}
        onToast={vi.fn()}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Paramètres et activité' }))

    expect(document.querySelector('.profile-view select')).toBeNull()

    const householdTrigger = screen.getByRole('button', { name: /Nombre de personnes.*2 personnes/ })
    fireEvent.click(householdTrigger)
    fireEvent.click(screen.getByRole('option', { name: '4 personnes' }))

    const maxTimeTrigger = screen.getByRole('button', { name: /Temps maximum habituel.*45 minutes/ })
    fireEvent.click(maxTimeTrigger)
    fireEvent.click(screen.getByRole('option', { name: '60 minutes' }))
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer mes préférences' }))

    expect(onPreferences).toHaveBeenCalledWith(expect.objectContaining({ householdSize: 4, maxMinutes: 60 }))
    expect(document.querySelector('[data-meshi-select-trigger="profile-household"]')).toBe(householdTrigger)
    expect(document.querySelector('[data-meshi-select-trigger="profile-max-time"]')).toBe(maxTimeTrigger)
  })
})
