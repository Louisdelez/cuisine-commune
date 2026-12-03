import { addDays, addMonths, addWeeks } from 'date-fns'
import { CalendarDays, Check, ChevronLeft, ChevronRight, RotateCcw, ShoppingBasket } from 'lucide-react'
import { useMemo, useState } from 'react'
import { aggregateShoppingList, formatShoppingQuantity, getShoppingScope, type ShoppingListItem } from '../lib/shopping'
import { countryCodes, getCountryMetadata } from '../data/countries'
import type { PublicUser, Recipe, ShoppingPeriod } from '../types'
import { CountryFlag } from '../components/CountryFlag'

interface ShoppingListViewProps {
  user: PublicUser
  recipes: Recipe[]
  initialAnchor: Date
  onToggleItem: (scopeKey: string, itemId: string, checked: boolean) => void
  onClearScope: (scopeKey: string) => void
  onOpenPlanner: (date: Date) => void
}

const periodLabels: Record<ShoppingPeriod, string> = {
  day: 'Jour',
  week: 'Semaine',
  month: 'Mois',
}

const periodEyebrows: Record<ShoppingPeriod, string> = {
  day: 'Pour cette journée',
  week: 'Pour cette semaine',
  month: 'Pour ce mois',
}

function shiftAnchor(anchor: Date, period: ShoppingPeriod, amount: number): Date {
  if (period === 'day') return addDays(anchor, amount)
  if (period === 'week') return addWeeks(anchor, amount)
  return addMonths(anchor, amount)
}

function itemCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'article' : 'articles'}`
}

export function ShoppingListView({ user, recipes, initialAnchor, onToggleItem, onClearScope, onOpenPlanner }: ShoppingListViewProps) {
  const [period, setPeriod] = useState<ShoppingPeriod>('week')
  const [anchor, setAnchor] = useState(() => new Date(initialAnchor))
  const scope = useMemo(() => getShoppingScope(period, anchor), [period, anchor])
  const list = useMemo(() => aggregateShoppingList(user.plans, recipes, scope), [user.plans, recipes, scope])
  const coveredCountries = useMemo(() => {
    const included = new Set(list.countries)
    return countryCodes.filter((country) => included.has(country))
  }, [list.countries])
  const savedChecks = user.shoppingChecks?.[scope.key] ?? []
  const itemIds = useMemo(() => new Set(list.items.map((item) => item.id)), [list.items])
  const checkedIds = useMemo(() => new Set(savedChecks.filter((id) => itemIds.has(id))), [savedChecks, itemIds])
  const pendingItems = list.items.filter((item) => !checkedIds.has(item.id))
  const completedItems = list.items.filter((item) => checkedIds.has(item.id))
  const progress = list.items.length ? Math.round((completedItems.length / list.items.length) * 100) : 0

  const renderItems = (items: ShoppingListItem[]) => (
    <ul className="shopping-items">
      {items.map((item) => {
        const checked = checkedIds.has(item.id)
        const quantity = formatShoppingQuantity(item.quantity, item.unit)
        return (
          <li key={item.id}>
            <label className={`shopping-item ${checked ? 'is-checked' : ''}`}>
              <input
                type="checkbox"
                checked={checked}
                onChange={(event) => onToggleItem(scope.key, item.id, event.currentTarget.checked)}
              />
              <span className="shopping-item__check" aria-hidden="true">{checked && <Check size={16} strokeWidth={3} />}</span>
              <span className="shopping-item__copy">
                <strong>{item.item}</strong>
                <small>
                  {item.notes.length > 0 && <span>{item.notes.join(' · ')}</span>}
                  <span>{item.recipeIds.length} {item.recipeIds.length > 1 ? 'recettes' : 'recette'}</span>
                </small>
              </span>
              {quantity && <span className="shopping-item__quantity">{quantity}</span>}
            </label>
          </li>
        )
      })}
    </ul>
  )

  return (
    <div className="view shopping-view">
      <header className="page-intro shopping-intro">
        <div>
          <p className="eyebrow">Du planning au panier</p>
          <h1>Liste de courses<span className="title-dot">.</span></h1>
          <p>Cuisine Commune regroupe les ingrédients de tous vos repas planifiés, quelle que soit leur cuisine, et adapte les quantités.</p>
          {coveredCountries.length > 0 && (
            <div className="shopping-intro__cuisines" aria-label={`Cuisines incluses : ${coveredCountries.map((country) => getCountryMetadata(country).name).join(', ')}`}>
              <span>{coveredCountries.length} {coveredCountries.length > 1 ? 'cuisines' : 'cuisine'}</span>
              <div aria-hidden="true">
                {coveredCountries.map((country) => {
                  const metadata = getCountryMetadata(country)
                  return <i key={country} title={metadata.name}><CountryFlag country={country} decorative width={17} /></i>
                })}
              </div>
            </div>
          )}
        </div>
        <div className="shopping-intro__mark" aria-hidden="true"><ShoppingBasket size={26} /><span>Liste unifiée</span></div>
      </header>

      <section className="shopping-controls" aria-label="Période de la liste de courses">
        <div className="shopping-periods" role="group" aria-label="Afficher la liste par période">
          {(Object.keys(periodLabels) as ShoppingPeriod[]).map((value) => (
            <button
              key={value}
              type="button"
              className={period === value ? 'is-active' : ''}
              aria-pressed={period === value}
              onClick={() => setPeriod(value)}
            >
              {periodLabels[value]}
            </button>
          ))}
        </div>

        <div className="shopping-date-navigation">
          <button className="icon-button" type="button" onClick={() => setAnchor((date) => shiftAnchor(date, period, -1))} aria-label={`Période précédente (${periodLabels[period].toLowerCase()})`}><ChevronLeft size={20} /></button>
          <div><small>{periodEyebrows[period]}</small><strong>{scope.label}</strong></div>
          <button className="icon-button" type="button" onClick={() => setAnchor((date) => shiftAnchor(date, period, 1))} aria-label={`Période suivante (${periodLabels[period].toLowerCase()})`}><ChevronRight size={20} /></button>
        </div>

        <button className="button button--secondary shopping-today-button" type="button" onClick={() => setAnchor(new Date())}><CalendarDays size={17} /> Aujourd’hui</button>
      </section>

      {list.mealCount === 0 || list.items.length === 0 ? (
        <section className="empty-state shopping-empty" aria-live="polite">
          <span aria-hidden="true"><ShoppingBasket size={30} /></span>
          <h2>Aucun repas prévu sur cette période</h2>
          <p>Ajoutez des repas à votre planning : leurs ingrédients apparaîtront ici, déjà regroupés et additionnés.</p>
          <button className="button button--primary" type="button" onClick={() => onOpenPlanner(scope.start)}><CalendarDays size={18} /> Remplir le planning</button>
        </section>
      ) : (
        <div className="shopping-dashboard">
          <aside className="shopping-summary" aria-label="Avancement des courses">
            <div className="shopping-summary__heading">
              <span><ShoppingBasket size={21} /></span>
              <div><small>Votre panier</small><strong>{completedItems.length}/{list.items.length} cochés</strong></div>
            </div>
            <div className="shopping-summary__stats">
              <div><strong>{list.mealCount}</strong><span>repas</span></div>
              <div><strong>{list.items.length}</strong><span>{itemCountLabel(list.items.length).replace(/^\d+ /, '')}</span></div>
            </div>
            <div className="shopping-progress" role="progressbar" aria-label="Progression de la liste" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
              <span><i style={{ width: `${progress}%` }} /></span>
              <small>{progress} %</small>
            </div>
            <button className="text-button shopping-reset" type="button" onClick={() => onClearScope(scope.key)} disabled={completedItems.length === 0}><RotateCcw size={15} /> Tout décocher</button>
          </aside>

          <section className="shopping-list-panel" aria-live="polite">
            <div className="shopping-list-section">
              <div className="shopping-list-heading"><div><p className="eyebrow">À prendre</p><h2>Dans les rayons</h2></div><span>{itemCountLabel(pendingItems.length)}</span></div>
              {pendingItems.length > 0 ? renderItems(pendingItems) : (
                <div className="shopping-all-done"><span aria-hidden="true"><Check size={24} /></span><div><strong>Tout est dans le panier</strong><p>Votre liste est entièrement cochée.</p></div></div>
              )}
            </div>

            {completedItems.length > 0 && (
              <div className="shopping-list-section shopping-list-section--done">
                <div className="shopping-list-heading"><div><p className="eyebrow">Déjà pris</p><h2>Dans le panier</h2></div><span>{itemCountLabel(completedItems.length)}</span></div>
                {renderItems(completedItems)}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
