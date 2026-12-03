import { addWeeks, format, isSameDay } from 'date-fns'
import { fr } from 'date-fns/locale'
import { CakeSlice, CalendarDays, ChevronLeft, ChevronRight, Clock3, Cookie, Lightbulb, Lock, LockOpen, MoonStar, Plus, RefreshCw, Sparkles, Sunrise, Trash2, Utensils } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { getSlotKey, getWeekDays, getWeekKey, formatWeekRange } from '../lib/date'
import { getDailyMealSlots, parseFlexibleSlotKey, type FlexibleMealType, type MealSlotDescriptor } from '../lib/mealSlots'
import type { MealType, PublicUser, Recipe, WeeklyPlan } from '../types'
import { Modal } from '../components/Modal'
import { CountryFlag } from '../components/CountryFlag'
import { RecipeVisual } from '../components/RecipeVisual'
import { countries } from '../data/countries'

interface PlannerViewProps {
  user: PublicUser
  recipes: Recipe[]
  weekDate: Date
  onWeekChange: (date: Date) => void
  onSavePlan: (plan: WeeklyPlan) => void
  onPick: (date: Date, meal: MealType, occurrence: number) => void
  onExtraMealCount: (meal: FlexibleMealType, count: number) => void
  onRemoveExtraMeal: (meal: FlexibleMealType, occurrence: number) => void
  onOpenRecipe: (recipe: Recipe) => void
  onAutoPlan: (date?: Date) => void
}

function MealSlotIcon({ meal }: { meal: MealType }) {
  if (meal === 'breakfast') return <Sunrise size={18} aria-hidden="true" />
  if (meal === 'lunch') return <Utensils size={18} aria-hidden="true" />
  if (meal === 'snack') return <Cookie size={18} aria-hidden="true" />
  if (meal === 'dinner') return <MoonStar size={18} aria-hidden="true" />
  return <CakeSlice size={18} aria-hidden="true" />
}

export function PlannerView({ user, recipes, weekDate, onWeekChange, onSavePlan, onPick, onExtraMealCount, onRemoveExtraMeal, onOpenRecipe, onAutoPlan }: PlannerViewProps) {
  const days = useMemo(() => getWeekDays(weekDate), [weekDate])
  const dailySlots = useMemo(() => getDailyMealSlots(user.preferences), [user.preferences])
  const [selectedDate, setSelectedDate] = useState(days.find((day) => isSameDay(day, new Date())) ?? days[0])
  const [addMenuOpen, setAddMenuOpen] = useState(false)
  const [pendingRemoval, setPendingRemoval] = useState<{ meal: FlexibleMealType; occurrence: number; label: string; plannedCount: number } | null>(null)
  const addMenuRef = useRef<HTMLDivElement>(null)
  const addTriggerRef = useRef<HTMLButtonElement>(null)
  const lastRemovalRef = useRef<{ key: string; at: number } | null>(null)
  const weekKey = getWeekKey(weekDate)
  const plan = user.plans[weekKey]
  const recipeMap = useMemo(() => new Map(recipes.map((recipe) => [recipe.id, recipe])), [recipes])
  const totalSlots = dailySlots.length * days.length
  const filled = plan ? days.reduce((count, day) => count + dailySlots.filter(({ meal, occurrence }) => plan.slots[getSlotKey(day, meal, occurrence)]).length, 0) : 0
  const plannedCountries = useMemo(() => new Set(Object.values(plan?.slots ?? {}).map((slot) => slot.country)), [plan])
  const importedMeals = useMemo(() => Object.entries(plan?.slots ?? {}).filter(([key]) => key.includes(':imported:')), [plan])

  const getDayCountries = (day: Date) => new Set(dailySlots.flatMap(({ meal, occurrence }) => {
    const country = plan?.slots[getSlotKey(day, meal, occurrence)]?.country
    return country ? [country] : []
  }))

  useEffect(() => {
    setSelectedDate(days.find((day) => isSameDay(day, new Date())) ?? days[0])
  }, [weekKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!addMenuOpen) return undefined
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!addMenuRef.current?.contains(event.target as Node)) setAddMenuOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsidePointer)
    requestAnimationFrame(() => addMenuRef.current?.querySelector<HTMLButtonElement>('.planner-add-slot__menu button:not(:disabled)')?.focus())
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer)
  }, [addMenuOpen])

  const updateSlot = (date: Date, meal: MealType, occurrence: number, updater: 'lock' | 'remove') => {
    const key = getSlotKey(date, meal, occurrence)
    if (!plan?.slots[key]) return
    const slots = { ...plan.slots }
    if (updater === 'remove') delete slots[key]
    else slots[key] = { ...slots[key], locked: !slots[key].locked }
    onSavePlan({ ...plan, slots })
  }

  const addExtraMealSlot = (meal: FlexibleMealType) => {
    const currentCount = meal === 'snack' ? user.preferences.snacksPerDay : user.preferences.dessertsPerDay
    if (currentCount >= 3) return
    onExtraMealCount(meal, currentCount + 1)
    setAddMenuOpen(false)
    requestAnimationFrame(() => addTriggerRef.current?.focus())
  }

  const removeExtraMealSlot = (meal: FlexibleMealType, occurrence: number) => {
    const key = `${meal}:${occurrence}`
    const now = performance.now()
    if (lastRemovalRef.current?.key === key && now - lastRemovalRef.current.at < 500) return
    lastRemovalRef.current = { key, at: now }
    setPendingRemoval(null)
    onRemoveExtraMeal(meal, occurrence)
  }

  const requestExtraMealRemoval = (meal: FlexibleMealType, occurrence: number, label: string) => {
    const plannedCount = Object.values(user.plans).reduce((count, savedPlan) => count + Object.keys(savedPlan.slots).filter((slotKey) => {
      const parsed = parseFlexibleSlotKey(slotKey)
      return parsed?.meal === meal && parsed.occurrence === occurrence
    }).length, 0)
    if (plannedCount > 0) {
      setPendingRemoval({ meal, occurrence, label, plannedCount })
      return
    }
    removeExtraMealSlot(meal, occurrence)
  }

  const handleAddMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      setAddMenuOpen(false)
      requestAnimationFrame(() => addTriggerRef.current?.focus())
      return
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    const buttons = [...(addMenuRef.current?.querySelectorAll<HTMLButtonElement>('.planner-add-slot__menu button:not(:disabled)') ?? [])]
    if (!buttons.length) return
    event.preventDefault()
    const currentIndex = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const nextIndex = event.key === 'Home' ? 0
      : event.key === 'End' ? buttons.length - 1
        : event.key === 'ArrowUp' ? (currentIndex + buttons.length - 1) % buttons.length
          : (currentIndex + 1) % buttons.length
    buttons[nextIndex].focus()
  }

  const handleDayTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const nextIndex = event.key === 'Home' ? 0
      : event.key === 'End' ? days.length - 1
        : event.key === 'ArrowLeft' ? (currentIndex + days.length - 1) % days.length
          : (currentIndex + 1) % days.length
    setSelectedDate(days[nextIndex])
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`[data-planner-day-index="${nextIndex}"]`)?.focus())
  }

  const goToToday = () => {
    const today = new Date()
    setSelectedDate(today)
    onWeekChange(today)
  }

  const renderSlot = (date: Date, slot: MealSlotDescriptor, mobile = false) => {
    const { meal, occurrence, label, period } = slot
    const removable = meal === 'snack' || meal === 'dessert'
    const key = getSlotKey(date, meal, occurrence)
    const planned = plan?.slots[key]
    const recipe = planned ? recipeMap.get(planned.recipeId) : undefined
    return (
      <article key={key} className={`plan-slot ${recipe ? 'plan-slot--filled' : 'plan-slot--empty'} ${mobile ? 'plan-slot--mobile' : ''}`} data-meal={meal} data-occurrence={occurrence + 1}>
        {mobile && (
          <div className="plan-slot__meal">
            <span className="plan-slot__meal-copy"><strong>{label}</strong><small>{period}</small></span>
            {removable && (
              <button
                className="plan-slot__remove-module"
                data-remove-meal={meal}
                data-remove-occurrence={occurrence + 1}
                data-remove-surface="mobile"
                type="button"
                aria-label={`Supprimer le module ${label}`}
                title={`Supprimer ${label}`}
                onClick={() => requestExtraMealRemoval(meal as FlexibleMealType, occurrence, label)}
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        )}
        {recipe ? (
          <>
            <button className="plan-slot__recipe" type="button" onClick={() => onOpenRecipe(recipe)}>
              <RecipeVisual recipe={recipe} size="mini" />
              <span><small className="plan-slot__country"><CountryFlag country={recipe.country} decorative width={16} height={12} /> <span>{countries[recipe.country].name} · {recipe.category}</span></small><strong>{recipe.title}</strong><em><Clock3 size={12} /> {recipe.totalTime} min</em></span>
            </button>
            <div className="plan-slot__actions">
              <button type="button" onClick={() => updateSlot(date, meal, occurrence, 'lock')} aria-label={planned.locked ? `Déverrouiller ${recipe.title}` : `Verrouiller ${recipe.title}`} title={planned.locked ? 'Déverrouiller' : 'Verrouiller'}>
                {planned.locked ? <Lock size={15} /> : <LockOpen size={15} />}
              </button>
              <button type="button" onClick={() => onPick(date, meal, occurrence)} aria-label={`Remplacer ${recipe.title}`} title="Remplacer"><RefreshCw size={15} aria-hidden="true" /></button>
              <button type="button" onClick={() => updateSlot(date, meal, occurrence, 'remove')} aria-label={`Retirer ${recipe.title}`} title="Retirer"><Trash2 size={15} /></button>
            </div>
            {planned.locked && <span className="locked-label"><Lock size={11} /> Verrouillé</span>}
          </>
        ) : (
          <button className="empty-slot-button" type="button" aria-label={`Ajouter ${label.toLowerCase()} le ${format(date, 'EEEE d MMMM', { locale: fr })}`} onClick={() => onPick(date, meal, occurrence)}>
            <span><Plus size={18} /></span><strong>Ajouter</strong><small>un repas</small>
          </button>
        )}
      </article>
    )
  }

  return (
    <>
      <div className="view planner-view">
      <header className="page-intro planner-intro">
        <div><p className="eyebrow">Votre rythme, toutes les cuisines</p><h1>Planning repas<span className="title-dot">.</span></h1><p>Mélangez les pays jour par jour, manuellement ou automatiquement.</p></div>
        <button className="button button--primary" type="button" onClick={() => onAutoPlan(selectedDate)}><Sparkles size={18} /> Générer automatiquement</button>
      </header>

      <section className="planner-toolbar">
        <div className="week-navigation">
          <button className="icon-button" type="button" onClick={() => onWeekChange(addWeeks(weekDate, -1))} aria-label="Semaine précédente"><ChevronLeft size={20} /></button>
          <div><small>Semaine {format(days[0], 'I')}</small><strong>{formatWeekRange(weekDate)}</strong></div>
          <button className="icon-button" type="button" onClick={() => onWeekChange(addWeeks(weekDate, 1))} aria-label="Semaine suivante"><ChevronRight size={20} /></button>
        </div>
        <div className="planner-progress" role="progressbar" aria-label="Créneaux planifiés cette semaine" aria-valuemin={0} aria-valuemax={totalSlots} aria-valuenow={filled}><span><i style={{ width: `${Math.min(100, totalSlots ? (filled / totalSlots) * 100 : 0)}%` }} /></span><small>{filled}/{totalSlots} créneaux · {plannedCountries.size || 0} pays</small></div>
        <button className="button button--secondary today-button" type="button" onClick={goToToday}><CalendarDays size={17} /> Aujourd’hui</button>
      </section>

      <div className="mobile-day-tabs" role="tablist" aria-label="Jours de la semaine">
        {days.map((day, index) => {
          const selected = isSameDay(day, selectedDate)
          const count = dailySlots.filter(({ meal, occurrence }) => plan?.slots[getSlotKey(day, meal, occurrence)]).length
          const dayCountries = getDayCountries(day)
          const dateKey = format(day, 'yyyy-MM-dd')
          const countryLabel = [...dayCountries].slice(0, 2).map((country) => countries[country].name).join(', ')
          return <button key={day.toISOString()} id={`planner-day-tab-${dateKey}`} data-planner-day-index={index} role="tab" aria-selected={selected} aria-controls="planner-day-panel" aria-label={`${format(day, 'EEEE d MMMM', { locale: fr })}, ${count} repas prévus sur ${dailySlots.length}${countryLabel ? `, cuisines : ${countryLabel}` : ''}`} tabIndex={selected ? 0 : -1} className={`${selected ? 'is-active' : ''} ${isSameDay(day, new Date()) ? 'is-today' : ''}`} type="button" onClick={() => setSelectedDate(day)} onKeyDown={(event) => handleDayTabKeyDown(event, index)}><small>{format(day, 'EEE', { locale: fr }).slice(0, 3)}</small><strong>{format(day, 'd')}</strong><em className="mobile-day-tabs__countries">{[...dayCountries].slice(0, 2).map((country) => <CountryFlag key={country} country={country} decorative width={14} height={11} />)}</em><span>{count}/{dailySlots.length}</span></button>
        })}
      </div>

      <section className="mobile-day-plan" id="planner-day-panel" role="tabpanel" aria-labelledby={`planner-day-tab-${format(selectedDate, 'yyyy-MM-dd')}`} tabIndex={0}>
        <div className="mobile-day-heading"><div><p className="eyebrow">{isSameDay(selectedDate, new Date()) ? 'Aujourd’hui' : format(selectedDate, 'EEEE', { locale: fr })}</p><h2>{format(selectedDate, 'd MMMM', { locale: fr })}</h2></div><small>{dailySlots.filter(({ meal, occurrence }) => plan?.slots[getSlotKey(selectedDate, meal, occurrence)]).length}/{dailySlots.length} prévus</small></div>
        <div className="mobile-plan-slots">{dailySlots.map((slot) => renderSlot(selectedDate, slot, true))}</div>
      </section>

      <section className="desktop-week-calendar" aria-label={`Planning du ${formatWeekRange(weekDate)}`}>
        <div className="week-calendar__corner"><span>Repas</span></div>
        {days.map((day) => <header key={day.toISOString()} className={isSameDay(day, new Date()) ? 'is-today' : ''}><small>{format(day, 'EEE', { locale: fr })}</small><strong>{format(day, 'd')}</strong><span className="week-calendar__date-meta"><span>{format(day, 'MMM', { locale: fr })}</span><span className="week-calendar__country-flags">{[...getDayCountries(day)].slice(0, 3).map((country) => <CountryFlag key={country} country={country} decorative={false} width={14} height={11} />)}</span></span></header>)}
        {dailySlots.flatMap((slot) => [
          <div className="week-calendar__meal" key={`${slot.key}-label`} data-meal-row={slot.meal} data-occurrence={slot.occurrence + 1}>
            <span className="week-calendar__meal-icon" aria-hidden="true"><MealSlotIcon meal={slot.meal} /></span><strong>{slot.label}</strong>
            {(slot.meal === 'snack' || slot.meal === 'dessert') && (
              <button
                className="week-calendar__remove-module"
                data-remove-meal={slot.meal}
                data-remove-occurrence={slot.occurrence + 1}
                data-remove-surface="desktop"
                type="button"
                aria-label={`Supprimer le module ${slot.label}`}
                title={`Supprimer ${slot.label}`}
                onClick={() => requestExtraMealRemoval(slot.meal as FlexibleMealType, slot.occurrence, slot.label)}
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>,
          ...days.map((day) => renderSlot(day, slot)),
        ])}
      </section>

      {importedMeals.length > 0 && (
        <section className="planner-imported" aria-label="Repas conservés lors de la migration">
          <div><p className="eyebrow">Migration sans perte</p><h2>Autres repas de vos anciens plannings</h2><p>Plusieurs pays occupaient le même créneau. Ces choix restent accessibles ici.</p></div>
          <div className="planner-imported__list">{importedMeals.map(([slotKey, meal]) => {
            const recipe = recipeMap.get(meal.recipeId)
            if (!recipe) return null
            return <article key={slotKey}><button type="button" onClick={() => onOpenRecipe(recipe)}><RecipeVisual recipe={recipe} size="mini" /><span><small className="planner-imported__meta"><span>{format(new Date(`${slotKey.slice(0, 10)}T12:00:00`), 'd MMM', { locale: fr })}</span><CountryFlag country={meal.country} decorative width={16} height={12} /><span>{countries[meal.country].name}</span></small><strong>{recipe.title}</strong></span></button><button type="button" aria-label={`Retirer ${recipe.title}`} onClick={() => {
              if (!plan) return
              const slots = { ...plan.slots }
              delete slots[slotKey]
              onSavePlan({ ...plan, slots })
            }}><Trash2 size={15} /></button></article>
          })}</div>
        </section>
      )}

      <aside className="planner-tip"><span aria-hidden="true"><Lightbulb size={19} /></span><p><strong>Astuce</strong> Verrouillez les repas que vous souhaitez garder avant de régénérer la semaine. Cuisine Commune ne les remplacera pas.</p></aside>

      <div
        className={`planner-add-slot ${addMenuOpen ? 'is-open' : ''}`}
        ref={addMenuRef}
        onKeyDown={handleAddMenuKeyDown}
      >
        <button
          className="planner-add-slot__trigger"
          ref={addTriggerRef}
          data-planner-add-meal
          type="button"
          aria-label="Ajouter une ligne de goûter ou de dessert"
          aria-haspopup="menu"
          aria-expanded={addMenuOpen}
          aria-controls="planner-add-slot-menu"
          title="Ajouter un créneau"
          disabled={user.preferences.snacksPerDay >= 3 && user.preferences.dessertsPerDay >= 3}
          onClick={() => setAddMenuOpen((open) => !open)}
        >
          <Plus size={20} />
        </button>
        {addMenuOpen && (
          <div className="planner-add-slot__menu" id="planner-add-slot-menu" data-add-meal-menu role="menu" aria-label="Type de créneau à ajouter">
            <button type="button" role="menuitem" data-add-meal="snack" data-current-count={user.preferences.snacksPerDay} disabled={user.preferences.snacksPerDay >= 3} onClick={() => addExtraMealSlot('snack')}>
              <span><Cookie size={17} /></span><span><strong>Ajouter un goûter</strong><small>{user.preferences.snacksPerDay}/3 · une ligne par jour</small></span><Plus size={15} />
            </button>
            <button type="button" role="menuitem" data-add-meal="dessert" data-current-count={user.preferences.dessertsPerDay} disabled={user.preferences.dessertsPerDay >= 3} onClick={() => addExtraMealSlot('dessert')}>
              <span><CakeSlice size={17} /></span><span><strong>Ajouter un dessert</strong><small>{user.preferences.dessertsPerDay}/3 · une ligne par jour</small></span><Plus size={15} />
            </button>
          </div>
        )}
      </div>

      </div>

      <Modal
        open={Boolean(pendingRemoval)}
        onClose={() => setPendingRemoval(null)}
        eyebrow="Modifier le planning"
        title={pendingRemoval ? `Supprimer ${pendingRemoval.label} ?` : 'Supprimer ce module ?'}
      >
        {pendingRemoval && (
          <div className="remove-meal-confirm">
            <span aria-hidden="true"><Trash2 size={20} /></span>
            <p>
              <strong>{pendingRemoval.plannedCount} {pendingRemoval.plannedCount > 1 ? 'recettes enregistrées' : 'recette enregistrée'} dans cette ligne.</strong>
              La supprimer retirera ce module et ses repas de toutes les semaines sauvegardées, y compris ceux verrouillés.
            </p>
            <div>
              <button className="button button--secondary" type="button" onClick={() => setPendingRemoval(null)}>Annuler</button>
              <button className="button button--primary" data-confirm-remove-meal type="button" onClick={() => removeExtraMealSlot(pendingRemoval.meal, pendingRemoval.occurrence)}>Supprimer la ligne</button>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
