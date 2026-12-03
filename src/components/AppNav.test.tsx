import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AppNav } from './AppNav'

describe('AppNav', () => {
  it('place Social au centre des sept zones produit sans sélecteur de pays', () => {
    render(<AppNav active="home" onChange={vi.fn()} favoriteCount={12} />)

    const navigation = screen.getByRole('navigation', { name: 'Navigation principale' })
    const buttons = navigation.querySelectorAll(':scope > .app-nav__items > button')
    expect(buttons).toHaveLength(7)
    expect(buttons[3]).toHaveTextContent('Social')
    expect(screen.getByRole('button', { name: /Accueil/ })).toHaveAttribute('aria-current', 'page')
    const favoriteBadge = navigation.querySelector('.nav-badge')
    expect(favoriteBadge).toHaveTextContent('9+')
    expect(favoriteBadge).toHaveAccessibleName('12 favoris')
    expect(navigation.querySelector('[data-country-trigger]')).toBeNull()
    expect(navigation.querySelector('select')).toBeNull()
  })
})
