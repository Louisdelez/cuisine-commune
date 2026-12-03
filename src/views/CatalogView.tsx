import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { ArrowUpDown, Search, SlidersHorizontal, UtensilsCrossed, X } from 'lucide-react'
import { normalizeText } from '../lib/text'
import type { MealType, PublicUser, Recipe } from '../types'
import { mealLabels } from '../types'
import { CountryFilter } from '../components/CountryFilter'
import { CountryFlag } from '../components/CountryFlag'
import { RecipeCard } from '../components/RecipeCard'
import { SelectPopover } from '../components/SelectPopover'
import { MeshiSelectField } from '../components/MeshiSelectField'
import { countries, countryCodes, getCountryMetadata } from '../data/countries'
import { countByCountry, filterByCountry, type CountrySelection } from '../lib/catalogCountry'

interface CatalogViewProps {
  recipes: Recipe[]
  user: PublicUser
  onOpenRecipe: (recipe: Recipe) => void
  onFavorite: (recipeId: string) => void
  favoritesOnly?: boolean
  initialCountry?: CountrySelection
  onCountryChange?: (country: CountrySelection) => void
}

function diversifyFamilies(items: Recipe[]): Recipe[] {
  const families = new Map<string, Recipe[]>()
  items.forEach((recipe) => {
    const family = families.get(recipe.familyKey)
    if (family) family.push(recipe)
    else families.set(recipe.familyKey, [recipe])
  })
  const diversified: Recipe[] = []
  while (diversified.length < items.length) {
    families.forEach((family) => {
      const next = family.shift()
      if (next) diversified.push(next)
    })
  }
  return diversified
}

const numberFormat = new Intl.NumberFormat('fr-FR')
const countryOrder = new Map(countryCodes.map((country, index) => [country, index]))
const searchTextCache = new WeakMap<Recipe, string>()
const sortOptions = [
  { value: 'popular', label: 'Les plus quotidiennes' },
  { value: 'quick', label: 'Les plus rapides' },
  { value: 'alpha', label: 'Ordre alphabétique' },
  { value: 'country', label: 'Pays puis ordre A–Z' },
] as const
const dietOptions = ['Tous', 'Végétarien', 'Végétalien', 'Pescétarien'].map((value) => ({ value, label: value }))

function getRecipeSearchText(recipe: Recipe): string {
  const cached = searchTextCache.get(recipe)
  if (cached) return cached
  const searchable = normalizeText([
    recipe.title, recipe.nativeTitle, recipe.romanizedTitle, recipe.category, recipe.mainIngredient,
    countries[recipe.country].name, countries[recipe.country].adjective,
    ...recipe.tags, ...recipe.ingredients.map((ingredient) => ingredient.item),
  ].join(' '))
  searchTextCache.set(recipe, searchable)
  return searchable
}

export function CatalogView({ recipes, user, onOpenRecipe, onFavorite, favoritesOnly = false, initialCountry = 'all', onCountryChange }: CatalogViewProps) {
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [selectedCountry, setSelectedCountry] = useState<CountrySelection>(initialCountry)
  const [meal, setMeal] = useState<MealType | 'all'>('all')
  const [category, setCategory] = useState('Toutes')
  const [maxTime, setMaxTime] = useState(120)
  const [diet, setDiet] = useState('Tous')
  const [sort, setSort] = useState<'popular' | 'quick' | 'alpha' | 'country'>('popular')
  const [visibleCount, setVisibleCount] = useState(24)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const displayCountry = selectedCountry === 'all' ? 'JP' : selectedCountry
  const countryMetadata = getCountryMetadata(displayCountry)
  const favoriteIds = useMemo(() => new Set(user.favorites), [user.favorites])
  const scopeRecipes = useMemo(
    () => favoritesOnly ? recipes.filter((recipe) => favoriteIds.has(recipe.id)) : recipes,
    [favoriteIds, favoritesOnly, recipes],
  )
  const countryCounts = useMemo(() => countByCountry(scopeRecipes), [scopeRecipes])
  const countryRecipes = useMemo(() => filterByCountry(scopeRecipes, selectedCountry), [scopeRecipes, selectedCountry])
  const categories = useMemo(
    () => ['Toutes', ...Array.from(new Set(countryRecipes.map((recipe) => recipe.category))).sort()],
    [countryRecipes],
  )

  useEffect(() => {
    if (category !== 'Toutes' && !categories.includes(category)) setCategory('Toutes')
  }, [categories, category])

  const filtered = useMemo(() => {
    const normalizedQuery = normalizeText(deferredQuery)
    const result = countryRecipes.filter((recipe) => {
      if (meal !== 'all' && !recipe.mealTypes.includes(meal)) return false
      if (category !== 'Toutes' && recipe.category !== category) return false
      if (maxTime < 120 && recipe.totalTime > maxTime) return false
      if (diet !== 'Tous' && !recipe.dietary.includes(diet)) return false
      if (!normalizedQuery) return true
      return getRecipeSearchText(recipe).includes(normalizedQuery)
    })
    const sorted = result.sort((left, right) => {
      if (sort === 'quick') return left.totalTime - right.totalTime
      if (sort === 'alpha') return left.title.localeCompare(right.title, 'fr')
      if (sort === 'country') {
        return (countryOrder.get(left.country) ?? 0) - (countryOrder.get(right.country) ?? 0)
          || left.title.localeCompare(right.title, 'fr')
      }
      return right.familyScore - left.familyScore || left.totalTime - right.totalTime
    })
    return sort === 'popular' ? diversifyFamilies(sorted) : sorted
  }, [countryRecipes, meal, category, maxTime, diet, deferredQuery, sort])

  const activeFilterCount = Number(selectedCountry !== 'all') + Number(meal !== 'all') + Number(category !== 'Toutes') + Number(maxTime < 120) + Number(diet !== 'Tous')
  const reset = () => {
    setSelectedCountry('all')
    onCountryChange?.('all')
    setMeal('all')
    setCategory('Toutes')
    setMaxTime(120)
    setDiet('Tous')
    setVisibleCount(24)
  }

  const changeCountry = (country: CountrySelection) => {
    setSelectedCountry(country)
    onCountryChange?.(country)
    setCategory('Toutes')
    setVisibleCount(24)
  }

  const selectedCount = countryCounts[selectedCountry]
  const allCountries = selectedCountry === 'all'
  const introDescription = favoritesOnly
    ? allCountries
      ? 'Toutes vos recettes préférées, réunies au même endroit.'
      : `Vos recettes préférées de ${countryMetadata.name}.`
    : allCountries
      ? `Explorez ${numberFormat.format(countryCounts.all)} recettes du quotidien à travers vingt-neuf cuisines, sans changer de page.`
      : countryMetadata.catalog.description
  const noFavoritesAtAll = favoritesOnly && scopeRecipes.length === 0
  const noFavoritesForCountry = favoritesOnly && scopeRecipes.length > 0 && selectedCount === 0

  return (
    <div className="view catalog-view" data-country={selectedCountry === 'all' ? undefined : displayCountry} data-catalog-scope={selectedCountry === 'all' ? 'global' : undefined}>
      <header className="page-intro catalog-intro">
        <div>
          <p className="eyebrow">{favoritesOnly ? 'Votre sélection' : allCountries ? 'Toutes les cuisines' : countryMetadata.catalog.eyebrow}</p>
          <h1>{favoritesOnly ? 'Vos favoris' : selectedCount === 1 ? 'La recette' : `Les ${numberFormat.format(selectedCount)} recettes`}<span className="title-dot">.</span></h1>
          <p>{introDescription}</p>
        </div>
        {!favoritesOnly && <div className="catalog-count"><strong>{numberFormat.format(selectedCount)}</strong><span>recettes<br />du quotidien</span></div>}
      </header>

      <section className="catalog-tools" aria-label="Rechercher et filtrer">
        <label className="search-field">
          <Search size={20} aria-hidden="true" />
          <input type="search" aria-label="Rechercher une recette" value={query} onChange={(event) => { setQuery(event.target.value); setVisibleCount(24) }} placeholder="Rechercher un plat, un ingrédient…" />
          {query && <button type="button" onClick={() => { setQuery(''); setVisibleCount(24) }} aria-label="Effacer la recherche"><X size={17} /></button>}
        </label>
        <CountryFilter
          className="catalog-country-filter"
          value={selectedCountry}
          counts={countryCounts}
          onChange={changeCountry}
          label={favoritesOnly ? 'Filtrer les favoris par pays' : 'Choisir une cuisine'}
        />
        <button className={`button button--filter ${activeFilterCount ? 'has-filters' : ''}`} type="button" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen} aria-controls="catalog-filter-panel">
          <SlidersHorizontal size={18} /> Filtres {activeFilterCount > 0 && <span>{activeFilterCount}</span>}
        </button>
        <SelectPopover
          className="sort-field"
          value={sort}
          options={sortOptions}
          onChange={(value) => { setSort(value); setVisibleCount(24) }}
          label="Trier les recettes"
          dataName="sort"
          icon={<ArrowUpDown size={17} aria-hidden="true" />}
        />
      </section>

      <div className="meal-chips" role="group" aria-label="Filtrer par moment">
        <button type="button" className={meal === 'all' ? 'is-active' : ''} aria-pressed={meal === 'all'} onClick={() => { setMeal('all'); setVisibleCount(24) }}>Tous les repas</button>
        {(Object.keys(mealLabels) as MealType[]).map((value) => (
          <button key={value} type="button" className={meal === value ? 'is-active' : ''} aria-pressed={meal === value} onClick={() => { setMeal(value); setVisibleCount(24) }}>{mealLabels[value]}</button>
        ))}
      </div>

      {filtersOpen && (
        <section className="filter-panel" id="catalog-filter-panel">
          <div className="filter-panel__heading"><strong>Affiner les recettes</strong><button className="text-button" type="button" onClick={reset}>Tout réinitialiser</button></div>
          <div className="filter-groups">
            <MeshiSelectField
              name="catalog-category"
              label="Type de plat"
              value={category}
              options={categories.map((item) => ({ value: item, label: item }))}
              onChange={(value) => { setCategory(value); setVisibleCount(24) }}
              portal
            />
            <label>
              <span>Temps maximum <strong>{maxTime === 120 ? 'Tous' : `${maxTime} min`}</strong></span>
              <input type="range" min="15" max="120" step="15" value={maxTime} onChange={(event) => { setMaxTime(Number(event.target.value)); setVisibleCount(24) }} />
            </label>
            <MeshiSelectField name="catalog-diet" label="Alimentation" value={diet} options={dietOptions} onChange={(value) => { setDiet(value); setVisibleCount(24) }} portal />
          </div>
        </section>
      )}

      <div className="results-heading">
        <p aria-live="polite" aria-atomic="true"><strong>{numberFormat.format(filtered.length)}</strong> {filtered.length === 1 ? 'recette trouvée' : 'recettes trouvées'}{!allCountries && <> · <CountryFlag country={displayCountry} decorative width={16} /> {countryMetadata.name}</>}</p>
        {activeFilterCount > 0 && <button className="text-button" type="button" onClick={reset}>Effacer les filtres</button>}
      </div>

      {filtered.length ? (
        <>
          <div className="recipe-grid">
            {filtered.slice(0, visibleCount).map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} favorite={favoriteIds.has(recipe.id)} onOpen={onOpenRecipe} onFavorite={onFavorite} showCountry={selectedCountry === 'all'} />
            ))}
          </div>
          {visibleCount < filtered.length && (
            <div className="load-more">
              <button className="button button--secondary" type="button" onClick={() => setVisibleCount((count) => count + 24)}>
                Afficher plus de recettes
              </button>
              <small>{Math.min(visibleCount, filtered.length)} sur {filtered.length}</small>
            </div>
          )}
        </>
      ) : (
        <div className="empty-state">
          <span aria-hidden="true"><UtensilsCrossed size={30} /></span>
          <h2>{noFavoritesAtAll ? 'Aucun favori pour le moment' : noFavoritesForCountry ? `Aucun favori pour ${countryMetadata.name}` : 'Aucune recette ne correspond'}</h2>
          <p>{noFavoritesAtAll ? 'Touchez le cœur d’une recette pour la retrouver ici.' : noFavoritesForCountry ? 'Choisissez « Tous les pays » ou une autre cuisine.' : 'Essayez un autre mot ou retirez un filtre.'}</p>
          {(activeFilterCount > 0 || query) && <button className="button button--primary" type="button" onClick={() => { reset(); setQuery('') }}>Voir toutes les recettes</button>}
        </div>
      )}
    </div>
  )
}
