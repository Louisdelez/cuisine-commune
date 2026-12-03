import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CountryFilter } from './CountryFilter'
import { countByCountry } from '../lib/catalogCountry'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  document.documentElement.style.removeProperty('--safe-area-top')
})

describe('CountryFilter', () => {
  it('propose Tous les pays et les vingt-neuf cuisines avec leurs compteurs', async () => {
    const onChange = vi.fn()
    const counts = countByCountry([
      { country: 'JP' as const },
      { country: 'JP' as const },
      { country: 'IL' as const },
    ])

    render(<CountryFilter value="all" counts={counts} onChange={onChange} />)

    const trigger = screen.getByRole('button', { name: 'Filtrer par pays · Tous les pays · 3' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'listbox')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveAccessibleName('Filtrer par pays · Tous les pays · 3')

    fireEvent.click(trigger)

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('listbox', { name: 'Filtrer par pays' })).toBeInTheDocument()
    expect(screen.getAllByRole('option')).toHaveLength(30)
    expect(screen.getByRole('option', { name: /Tous les pays · 3/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /Japon · 2/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /Israël · 1/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /Tous les pays · 3/ })).toHaveAttribute('aria-selected', 'true')

    fireEvent.click(screen.getByRole('option', { name: /Israël · 1/ }))
    expect(onChange).toHaveBeenCalledWith('IL')
    await waitFor(() => expect(trigger).toHaveFocus())
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('se parcourt au clavier, se ferme avec Échap et restaure le focus', async () => {
    const onChange = vi.fn()
    const counts = countByCountry([{ country: 'JP' as const }])
    render(<><CountryFilter value="all" counts={counts} onChange={onChange} /><button type="button">Après le filtre</button></>)

    const trigger = screen.getByRole('button', { name: 'Filtrer par pays · Tous les pays · 1' })
    trigger.focus()
    fireEvent.keyDown(trigger, { key: 'End' })

    const options = screen.getAllByRole('option')
    await waitFor(() => expect(options.at(-1)).toHaveFocus())
    expect(options.filter((option) => option.getAttribute('tabindex') === '0')).toEqual([options.at(-1)])
    fireEvent.keyDown(options.at(-1)!, { key: 'Home' })
    expect(options[0]).toHaveFocus()
    expect(options[0]).toHaveAttribute('tabindex', '0')
    expect(options.at(-1)).toHaveAttribute('tabindex', '-1')
    fireEvent.keyDown(options[0], { key: 'ArrowDown' })
    expect(options[1]).toHaveFocus()
    expect(options[1]).toHaveAttribute('tabindex', '0')
    fireEvent.keyDown(options[1], { key: 'Escape' })

    await waitFor(() => expect(trigger).toHaveFocus())
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    const firstOption = await screen.findByRole('option', { name: /Tous les pays · 1/ })
    await waitFor(() => expect(firstOption).toHaveFocus())
    fireEvent.keyDown(firstOption, { key: 'Tab' })
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
    expect(onChange).not.toHaveBeenCalled()
  })

  it('se ferme au clic extérieur', () => {
    render(<CountryFilter value="all" counts={countByCountry([])} onChange={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Filtrer par pays · Tous les pays · 0' }))
    expect(screen.getByRole('listbox')).toBeInTheDocument()

    fireEvent.pointerDown(document.body)

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('s’ouvre au-dessus et reste dans la hauteur visible quand l’espace manque en bas', () => {
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(568)
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(520)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.hasAttribute('data-country-filter-trigger')) {
        return { x: 8, y: 520, top: 520, right: 312, bottom: 564, left: 8, width: 304, height: 44, toJSON: () => ({}) }
      }
      return { x: 8, y: 0, top: 0, right: 312, bottom: 0, left: 8, width: 304, height: 0, toJSON: () => ({}) }
    })

    render(<CountryFilter value="all" counts={countByCountry([])} onChange={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Filtrer par pays · Tous les pays · 0' }))

    const menu = screen.getByRole('listbox')
    expect(menu).toHaveClass('is-above')
    expect(menu).toHaveStyle({ maxHeight: '368px' })
  })

  it('borne le menu avant la barre basse quand leurs zones se chevauchent', () => {
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(568)
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(520)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const element = this
      if (element.hasAttribute('data-country-filter-trigger')) {
        return { x: 8, y: 160, top: 160, right: 312, bottom: 204, left: 8, width: 304, height: 44, toJSON: () => ({}) }
      }
      if (element.classList.contains('app-nav')) {
        return { x: 4, y: 480, top: 480, right: 316, bottom: 544, left: 4, width: 312, height: 64, toJSON: () => ({}) }
      }
      return { x: 8, y: 212, top: 212, right: 312, bottom: 580, left: 8, width: 304, height: 368, toJSON: () => ({}) }
    })

    render(<><CountryFilter value="all" counts={countByCountry([])} onChange={vi.fn()} /><nav className="app-nav" /></>)
    fireEvent.click(screen.getByRole('button', { name: 'Filtrer par pays · Tous les pays · 0' }))

    expect(screen.getByRole('listbox')).toHaveStyle({ maxHeight: '256px' })
  })

  it('place le menu sous la bannière hors ligne et la zone sûre', () => {
    document.documentElement.style.setProperty('--safe-area-top', '20px')
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(568)
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(520)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.hasAttribute('data-country-filter-trigger')) {
        return { x: 8, y: 300, top: 300, right: 312, bottom: 344, left: 8, width: 304, height: 44, toJSON: () => ({}) }
      }
      if (this.classList.contains('app-nav')) {
        return { x: 4, y: 480, top: 480, right: 316, bottom: 544, left: 4, width: 312, height: 64, toJSON: () => ({}) }
      }
      if (this.classList.contains('offline-banner')) {
        return { x: 0, y: 0, top: 0, right: 320, bottom: 34, left: 0, width: 320, height: 34, toJSON: () => ({}) }
      }
      return { x: 8, y: 352, top: 352, right: 312, bottom: 720, left: 8, width: 304, height: 368, toJSON: () => ({}) }
    })

    render(<><div className="offline-banner">Hors ligne</div><CountryFilter value="all" counts={countByCountry([])} onChange={vi.fn()} /><nav className="app-nav" /></>)
    fireEvent.click(screen.getByRole('button', { name: 'Filtrer par pays · Tous les pays · 0' }))

    const menu = screen.getByRole('listbox')
    expect(menu).toHaveClass('is-above')
    expect(menu).toHaveStyle({ maxHeight: '246px' })
  })
})
