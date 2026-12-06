import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { addDays, eachDayOfInterval, endOfMonth, format, startOfMonth } from 'date-fns'
import { fr } from 'date-fns/locale'
import { CalendarPlus, Check, Clock3, Globe2, Heart, Lock, Search, SearchX, Sparkles } from 'lucide-react'
import { getSlotKey, getWeekDays, getWeekKey } from '../lib/date'
import { getDailyMealSlots, isRecipeRoleEligibleForMeal, mealOrder } from '../lib/mealSlots'
import { generatePlanRange } from '../lib/planner'
import { recipeSearchScore, searchTokens } from '../lib/recipeSearch'
import type { CuisineSelection, MealType, PlannedMeal, PlanningPeriod, PublicUser, Recipe, UserPreferences, WeeklyPlan } from '../types'
import { mealLabels } from '../types'
import { Modal } from './Modal'
import { CountryFlag } from './CountryFlag'
import { MealCountControl } from './MealCountControl'
import { MeshiSelectField } from './MeshiSelectField'
import { RecipeVisual } from './RecipeVisual'
import { SelectPopover, type SelectPopoverOption } from './SelectPopover'
import { countries, countryCodes } from '../data/countries'

const planningPeriodLabels: Record<PlanningPeriod, string> = {
  day: 'Jour',
  week: 'Semaine',
  month: 'Mois',
}

const cuisineOptions: readonly SelectPopoverOption<CuisineSelection>[] = [
  {
    value: 'ALL',
    label: 'Toutes les cuisines',
    ariaLabel: 'Toutes les cuisines',
    content: <span className="cuisine-select-option"><Globe2 size={17} aria-hidden="true" /><span>Toutes les cuisines</span></span>,
  },
  ...countryCodes.map((country) => ({
    value: country,
    label: countries[country].name,
    ariaLabel: countries[country].name,
    content: <span className="cuisine-select-option"><CountryFlag country={country} decorative width={18} height={14} /><span>{countries[country].name}</span></span>,
  })),
]

const renderCuisineValue = (option: SelectPopoverOption<CuisineSelection>) => option.content ?? option.label

const householdOptions = Array.from({ length: 8 }, (_, index) => {
  const value = String(index + 1)
  return { value, label: `${value} ${index ? 'personnes' : 'personne'}` }
})

const maximumTimeOptions = [
  { value: '20', label: '20 minutes' },
  { value: '30', label: '30 minutes' },
  { value: '45', label: '45 minutes' },
  { value: '60', label: '60 minutes' },
  { value: '90', label: 'Sans contrainte' },
] as const

const dietOptions = ['Tous', 'Végétarien', 'Végétalien', 'Pescétarien'].map((value) => ({ value, label: value }))
const varietyOptions = ['Douce', 'Équilibrée', 'Maximale'].map((value) => ({ value, label: value }))

export function RecipePickerModal({ open, onClose, date, meal, recipes, user, onSelect }: {
  open: boolean
  onClose: () => void
  date: Date
  meal: MealType
  recipes: Recipe[]
  user: PublicUser
  onSelect: (recipe: Recipe) => void
}) {
  const [query, setQuery] = useState('')
  const [quickOnly, setQuickOnly] = useState(false)
  const [country, setCountry] = useState<CuisineSelection>('ALL')
  const deferredQuery = useDeferredValue(query)
  const favoriteIds = useMemo(() => new Set(user.favorites), [user.favorites])
  const candidates = useMemo(() => {
    if (!open) return []
    const tokens = searchTokens(deferredQuery)
    const scores = new Map<Recipe, number>()
    return recipes.filter((recipe) => {
      if (country !== 'ALL' && recipe.country !== country) return false
      if (!recipe.mealTypes.includes(meal) || !isRecipeRoleEligibleForMeal(recipe.role, meal)) return false
      if (quickOnly && recipe.totalTime > 25) return false
      if (!tokens.length) return true
      const score = recipeSearchScore(recipe, tokens)
      if (score) scores.set(recipe, score)
      return score > 0
    }).sort((left, right) => (scores.get(right) ?? 0) - (scores.get(left) ?? 0)
      || Number(favoriteIds.has(right.id)) - Number(favoriteIds.has(left.id)) || right.familyScore - left.familyScore)
  }, [recipes, meal, quickOnly, deferredQuery, favoriteIds, country, open])

  useEffect(() => {
    if (!open) {
      setQuery('')
      setCountry('ALL')
      setQuickOnly(false)
    }
  }, [open])

  return (
    <Modal open={open} onClose={onClose} eyebrow={`${format(date, 'EEEE d MMMM', { locale: fr })} · ${mealLabels[meal]}`} title="Choisir une recette" wide>
      <div className="picker-tools">
        <label className="search-field"><Search size={19} aria-hidden="true" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Rechercher dans les recettes" placeholder="Rechercher dans les recettes…" /></label>
        <SelectPopover
          className="picker-country"
          dataName="picker-country"
          icon={<Globe2 size={17} />}
          label="Filtrer les recettes par pays"
          value={country}
          options={cuisineOptions}
          onChange={setCountry}
          renderValue={renderCuisineValue}
          portal
        />
        <button className={`chip-toggle ${quickOnly ? 'is-active' : ''}`} type="button" aria-pressed={quickOnly} onClick={() => setQuickOnly((value) => !value)}><Clock3 size={16} aria-hidden="true" /> 25 min max.</button>
      </div>
      <p className="picker-count">{candidates.length} possibilités · vos favoris apparaissent en premier</p>
      <div className="picker-list">
        {candidates.slice(0, 80).map((recipe) => (
          <button key={recipe.id} type="button" onClick={() => onSelect(recipe)}>
            <RecipeVisual recipe={recipe} size="mini" />
            <span><small className="picker-recipe-country"><CountryFlag country={recipe.country} decorative width={16} height={12} /><span>{countries[recipe.country].name} · {recipe.category}</span></small><strong>{recipe.title}</strong><em><Clock3 size={13} /> {recipe.totalTime} min · {recipe.difficulty}</em></span>
            {user.favorites.includes(recipe.id) && <span className="picker-favorite" role="img" aria-label="Recette favorite"><Heart size={16} fill="currentColor" aria-hidden="true" /></span>}
          </button>
        ))}
      </div>
      {!candidates.length && <div className="empty-state empty-state--small"><span className="empty-state__icon" aria-hidden="true"><SearchX size={36} /></span><h3>Aucun plat trouvé</h3><p>Essayez une recherche plus courte.</p></div>}
    </Modal>
  )
}

export function QuickPlanModal({ open, onClose, recipe, onConfirm }: {
  open: boolean
  onClose: () => void
  recipe: Recipe | null
  onConfirm: (date: Date, meal: MealType, recipe: Recipe) => void
}) {
  const [dateValue, setDateValue] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [meal, setMeal] = useState<MealType>('dinner')
  const minimumDate = format(new Date(), 'yyyy-MM-dd')
  const maximumDate = format(addDays(new Date(), 90), 'yyyy-MM-dd')
  const selectedDate = new Date(`${dateValue}T12:00:00`)
  const dateIsValid = /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
    && dateValue >= minimumDate
    && dateValue <= maximumDate
    && !Number.isNaN(selectedDate.getTime())
    && format(selectedDate, 'yyyy-MM-dd') === dateValue

  useEffect(() => {
    if (!recipe) return
    const hour = new Date().getHours()
    const suggested: MealType = hour < 10 ? 'breakfast' : hour < 15 ? 'lunch' : hour < 18 ? 'snack' : hour < 21 ? 'dinner' : 'dessert'
    setMeal(recipe.mealTypes.includes(suggested) ? suggested : recipe.mealTypes[0])
  }, [recipe])

  if (!recipe) return null
  return (
    <Modal open={open} onClose={onClose} eyebrow="Ajouter au planning" title={recipe.title}>
      <div className="quick-plan-recipe"><RecipeVisual recipe={recipe} size="mini" /><div><small>{recipe.nativeTitle !== recipe.romanizedTitle ? `${recipe.nativeTitle} · ${recipe.romanizedTitle}` : recipe.nativeTitle}</small><strong>{recipe.totalTime} min · {recipe.servings} portions</strong></div></div>
      <div className="quick-plan-fields">
        <label><span>Quel jour&nbsp;?</span><input type="date" value={dateValue} min={minimumDate} max={maximumDate} required aria-invalid={dateValue ? !dateIsValid : undefined} onChange={(event) => setDateValue(event.target.value)} /></label>
        <div className="field-group"><span id="quick-plan-meal-label">Quel repas&nbsp;?</span><div className="segmented-control" role="group" aria-labelledby="quick-plan-meal-label">
          {recipe.mealTypes.map((value) => <button key={value} className={meal === value ? 'is-active' : ''} type="button" aria-pressed={meal === value} onClick={() => setMeal(value)}>{mealLabels[value]}</button>)}
        </div></div>
      </div>
      <button className="button button--primary button--large" type="button" disabled={!dateIsValid} onClick={() => {
        if (dateIsValid) onConfirm(selectedDate, meal, recipe)
      }}><CalendarPlus size={19} /> Ajouter au planning</button>
    </Modal>
  )
}

export function AutoPlanModal({ open, onClose, weekDate, recipes, user, existingPlans, onConfirm, onPreferences }: {
  open: boolean
  onClose: () => void
  weekDate: Date
  recipes: Recipe[]
  user: PublicUser
  existingPlans: Record<string, WeeklyPlan>
  onConfirm: (plans: WeeklyPlan[]) => void
  onPreferences: (preferences: UserPreferences) => void
}) {
  const [preferences, setPreferences] = useState(user.preferences)
  const [keepExisting, setKeepExisting] = useState(true)
  const [meals, setMeals] = useState<MealType[]>([...mealOrder])
  const [period, setPeriod] = useState<PlanningPeriod>('week')
  const [cuisine, setCuisine] = useState<CuisineSelection>('ALL')
  const [countryByDate, setCountryByDate] = useState<Record<string, CuisineSelection>>({})
  const [preview, setPreview] = useState<WeeklyPlan[] | null>(null)
  const targetDays = useMemo(() => {
    if (period === 'day') return [weekDate]
    if (period === 'month') return eachDayOfInterval({ start: startOfMonth(weekDate), end: endOfMonth(weekDate) })
    return getWeekDays(weekDate)
  }, [period, weekDate])
  const recipeMap = useMemo(() => preview ? new Map(recipes.map((recipe) => [recipe.id, recipe])) : new Map<string, Recipe>(), [preview, recipes])
  const previewByWeek = useMemo(() => new Map((preview ?? []).map((plan) => [plan.weekKey, plan])), [preview])
  const targetLabel = period === 'day'
    ? format(weekDate, 'EEEE d MMMM', { locale: fr })
    : period === 'month'
      ? format(weekDate, 'MMMM yyyy', { locale: fr })
      : `${format(targetDays[0], 'd MMM', { locale: fr })} – ${format(targetDays[targetDays.length - 1], 'd MMM yyyy', { locale: fr })}`

  // Les réglages sont repris une seule fois, à l'ouverture : la synchronisation
  // du compte (toutes les 30 s) ne doit pas effacer ce qu'on est en train de régler.
  const latestPreferences = useRef(user.preferences)
  latestPreferences.current = user.preferences
  useEffect(() => {
    if (open) {
      setPreferences(latestPreferences.current)
      setPreview(null)
      setCountryByDate({})
    }
  }, [open])

  const toggleMeal = (meal: MealType) => setMeals((values) => values.includes(meal) ? values.filter((value) => value !== meal) : [...values, meal])
  const createPreview = () => {
    if (!meals.length) return
    setPreview(generatePlanRange(recipes, targetDays, preferences, existingPlans, {
      keepExisting,
      meals,
      cuisine,
      countryByDate,
    }))
  }

  const previewSlotCount = preview?.reduce((count, plan) => count + Object.keys(plan.slots).filter((slotKey) =>
    targetDays.some((day) => slotKey.startsWith(format(day, 'yyyy-MM-dd')) && !slotKey.includes(':imported:')),
  ).length, 0) ?? 0
  const getPreviewDayMark = (day: Date) => {
    const dayPlan = previewByWeek.get(getWeekKey(day))
    const dayCountries = new Set(getDailyMealSlots(preferences).flatMap(({ meal, occurrence }) => {
      const country = dayPlan?.slots[getSlotKey(day, meal, occurrence)]?.country
      return country ? [country] : []
    }))
    if (dayCountries.size > 1) return 'ALL'
    const country = dayCountries.values().next().value
    return country ?? null
  }

  return (
    <Modal open={open} onClose={onClose} eyebrow="Mode automatique" title={preview ? 'Votre planning est prêt' : 'Composez votre planning'} wide>
      {!preview ? (
        <div className="auto-plan-settings">
          <div className="auto-plan-lead"><span><Sparkles size={23} /></span><div><strong>Des choix variés, jamais figés</strong><p>Cuisine Commune équilibre les moments, catégories et ingrédients, puis vous laisse tout modifier.</p></div></div>
          <div className="auto-plan-scope">
            <div className="field-group"><span id="auto-plan-period-label">Période à organiser</span><div className="segmented-control auto-plan-periods" role="group" aria-labelledby="auto-plan-period-label">
              {(Object.keys(planningPeriodLabels) as PlanningPeriod[]).map((value) => <button key={value} className={period === value ? 'is-active' : ''} type="button" aria-pressed={period === value} onClick={() => { setPeriod(value); setPreview(null); setCountryByDate({}) }}>{planningPeriodLabels[value]}</button>)}
            </div><small>{targetLabel}</small></div>
            <MeshiSelectField
              name="auto-plan-cuisine"
              label="Cuisine de la période"
              value={cuisine}
              options={cuisineOptions}
              onChange={(value: string) => {
                setCuisine(value as CuisineSelection)
                setCountryByDate({})
              }}
              hint="« Toutes » alterne naturellement les pays d’un jour à l’autre."
              renderValue={renderCuisineValue}
              portal
            />
          </div>
          {targetDays.length > 1 && (
            <details className="auto-plan-days">
              <summary><span><Globe2 size={17} /><strong>Choisir chaque jour individuellement</strong></span><small>Optionnel · {targetDays.length} jours</small></summary>
              <div className="auto-plan-days__list">
                {targetDays.map((day) => {
                  const dateKey = format(day, 'yyyy-MM-dd')
                  const dayLabel = `Cuisine du ${format(day, 'd MMMM', { locale: fr })}`
                  return (
                    <div className="auto-plan-day-field" key={dateKey}>
                      <span><strong>{format(day, 'EEE d', { locale: fr })}</strong><small>{format(day, 'MMMM', { locale: fr })}</small></span>
                      <SelectPopover
                        className="auto-plan-day-select"
                        dataName={`auto-plan-day-${dateKey}`}
                        label={dayLabel}
                        value={countryByDate[dateKey] ?? cuisine}
                        options={cuisineOptions}
                        onChange={(value) => setCountryByDate((current) => ({ ...current, [dateKey]: value as CuisineSelection }))}
                        renderValue={renderCuisineValue}
                        portal
                      />
                    </div>
                  )
                })}
              </div>
            </details>
          )}
          <div className="settings-grid">
            <MeshiSelectField
              name="auto-plan-household"
              label="Nombre de personnes"
              value={String(preferences.householdSize)}
              options={householdOptions}
              onChange={(value: string) => setPreferences({ ...preferences, householdSize: Number(value) })}
              portal
            />
            <MeshiSelectField
              name="auto-plan-max-time"
              label="Temps maximum"
              value={String(preferences.maxMinutes)}
              options={maximumTimeOptions}
              onChange={(value: string) => setPreferences({ ...preferences, maxMinutes: Number(value) })}
              portal
            />
            <MeshiSelectField
              name="auto-plan-diet"
              label="Alimentation"
              value={preferences.diet}
              options={dietOptions}
              onChange={(value: string) => setPreferences({ ...preferences, diet: value as UserPreferences['diet'] })}
              portal
            />
            <MeshiSelectField
              name="auto-plan-variety"
              label="Niveau de variété"
              value={preferences.variety}
              options={varietyOptions}
              onChange={(value: string) => setPreferences({ ...preferences, variety: value as UserPreferences['variety'] })}
              portal
            />
            <MealCountControl id="snack" label="Goûters" value={preferences.snacksPerDay} onChange={(value) => setPreferences({ ...preferences, snacksPerDay: value })} className="meal-count-control--settings" />
            <MealCountControl id="dessert" label="Desserts" value={preferences.dessertsPerDay} onChange={(value) => setPreferences({ ...preferences, dessertsPerDay: value })} className="meal-count-control--settings" />
          </div>
          <div className="field-group"><span id="auto-plan-meals-label">Repas à remplir</span><div className="check-chips" role="group" aria-labelledby="auto-plan-meals-label">{mealOrder.map((value) => <button key={value} type="button" className={meals.includes(value) ? 'is-active' : ''} aria-pressed={meals.includes(value)} onClick={() => toggleMeal(value)}>{meals.includes(value) && <Check size={15} aria-hidden="true" />} {mealLabels[value]}</button>)}</div></div>
          <label className="switch-row"><input type="checkbox" checked={keepExisting} onChange={(event) => setKeepExisting(event.target.checked)} /><span><strong>Conserver mes choix actuels</strong><small>Les repas verrouillés sont toujours conservés.</small></span><span className="switch-ui" /></label>
          <div className="auto-plan-footer"><p><Lock size={15} /> Les plats déjà verrouillés ne seront jamais remplacés. Si vos contraintes ne permettent aucun plat sûr, le créneau restera libre.</p><button className="button button--primary button--large" type="button" onClick={createPreview} disabled={!meals.length}><Sparkles size={19} /> Générer un aperçu</button></div>
        </div>
      ) : (
        <div className="auto-preview">
          <div className="auto-preview__summary"><span><Check size={22} /></span><div><strong>{previewSlotCount} créneaux organisés</strong><p>{targetLabel} · plusieurs cuisines peuvent cohabiter.</p></div><button className="text-button" type="button" onClick={createPreview}>Régénérer</button></div>
          <div className="auto-preview__grid">
            {targetDays.map((day) => {
              const dayMark = getPreviewDayMark(day)
              return (
                <section key={day.toISOString()}>
                  <h3>
                    <span>{format(day, 'EEE', { locale: fr })}</span>{format(day, 'd')}
                    <small className="auto-preview__day-country">
                      {dayMark === 'ALL'
                        ? <><Globe2 size={17} aria-hidden="true" /><span className="sr-only">Plusieurs cuisines</span></>
                        : dayMark && <CountryFlag country={dayMark} decorative={false} width={18} height={14} />}
                    </small>
                  </h3>
                  {getDailyMealSlots(preferences).map(({ key, meal, occurrence, label }) => {
                    const slot = previewByWeek.get(getWeekKey(day))?.slots[getSlotKey(day, meal, occurrence)]
                    const recipe = slot && recipeMap.get(slot.recipeId)
                    return <div key={key}><small className="auto-preview__slot-label"><span>{label}</span>{recipe && <CountryFlag country={recipe.country} decorative={false} width={14} height={11} />}</small><strong>{recipe?.title ?? 'Libre'}</strong>{slot?.locked && <Lock size={12} />}</div>
                  })}
                </section>
              )
            })}
          </div>
          <div className="auto-preview__actions"><button className="button button--secondary" type="button" onClick={() => setPreview(null)}>Modifier les préférences</button><button className="button button--primary" type="button" onClick={() => { onPreferences(preferences); onConfirm(preview) }}><Check size={18} /> Appliquer au planning</button></div>
        </div>
      )}
    </Modal>
  )
}

export function makePlannedMeal(recipe: Recipe, servings: number): PlannedMeal {
  return { recipeId: recipe.id, servings, locked: false, country: recipe.country }
}
