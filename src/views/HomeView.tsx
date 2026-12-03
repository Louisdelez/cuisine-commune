import { format, isSameDay } from 'date-fns'
import { fr } from 'date-fns/locale'
import { ArrowRight, CalendarDays, Clock3, Compass, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { AppView } from '../components/AppNav'
import { BrandMark, WorldTableArtwork } from '../components/BrandAssets'
import { CountryFlag } from '../components/CountryFlag'
import { RecipeCard } from '../components/RecipeCard'
import { RecipeVisual } from '../components/RecipeVisual'
import { countries, countryCodes, getCountryMetadata } from '../data/countries'
import { buildHomeFeed } from '../lib/homeFeed'
import type { CountryCode, PublicUser, Recipe } from '../types'

interface HomeViewProps {
  user: PublicUser
  recipes: Recipe[]
  onNavigate: (view: AppView) => void
  onExploreCountry: (country: CountryCode) => void
  onOpenRecipe: (recipe: Recipe) => void
  onFavorite: (recipeId: string) => void
  onAutoPlan: () => void
}

function greeting(hour: number): string {
  return hour >= 18 || hour < 5 ? 'Bonsoir' : 'Bonjour'
}

export function HomeView({ user, recipes, onNavigate, onExploreCountry, onOpenRecipe, onFavorite, onAutoPlan }: HomeViewProps) {
  const [now, setNow] = useState(() => new Date())
  const feed = useMemo(() => buildHomeFeed(user, recipes, now), [now, recipes, user])
  const featured = feed.nextMeal?.recipe ?? feed.recommendations[0] ?? recipes[0]
  const featuredCountry = featured && getCountryMetadata(featured.country)
  const countryCounts = useMemo(() => {
    const counts = Object.fromEntries(countryCodes.map((code) => [code, 0])) as Record<CountryCode, number>
    recipes.forEach((recipe) => { counts[recipe.country] += 1 })
    return counts
  }, [recipes])
  const weekProgress = feed.weekTotal ? Math.round((feed.weekFilled / feed.weekTotal) * 100) : 0
  const displayName = user.name === 'Invité' ? 'bienvenue' : user.name

  useEffect(() => {
    let timer: number | undefined
    const tick = () => setNow(new Date())
    const startClock = () => {
      if (timer !== undefined || document.visibilityState === 'hidden') return
      tick()
      timer = window.setInterval(tick, 60_000)
    }
    const stopClock = () => {
      if (timer === undefined) return
      window.clearInterval(timer)
      timer = undefined
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') stopClock()
      else startClock()
    }
    startClock()
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      stopClock()
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  return (
    <div className="view home-view home-view--global" data-home-scope="global">
      <header className="mobile-topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true"><BrandMark eager /></span>
          <span className="brand-copy"><strong>cuisine commune</strong><small>cuisines du monde</small></span>
        </div>
        <button className="avatar" type="button" onClick={() => onNavigate('profile')} aria-label="Ouvrir le profil">
          {user.name.slice(0, 1).toUpperCase()}
        </button>
      </header>

      <section className="page-intro page-intro--home home-global-intro">
        <div>
          <p className="eyebrow">{format(now, 'EEEE d MMMM', { locale: fr })} · votre sélection</p>
          <h1>{greeting(now.getHours())}, {displayName}<span className="title-dot">.</span></h1>
          <p>Vos envies, vos habitudes et vingt-neuf cuisines du monde réunies au même endroit.</p>
        </div>
        <button className="avatar desktop-avatar" type="button" onClick={() => onNavigate('profile')} aria-label="Ouvrir le profil">
          {user.name.slice(0, 1).toUpperCase()}
        </button>
      </section>

      <div className="home-dashboard">
        {featured && featuredCountry && (
          <section className="featured-meal home-featured">
            <Sparkles className="home-featured__ornament" size={180} strokeWidth={0.8} aria-hidden="true" />
            <div className="featured-meal__copy">
              <p className="eyebrow eyebrow--light">
                {feed.nextMeal
                  ? `${isSameDay(feed.nextMeal.date, now) ? 'Votre prochain repas' : format(feed.nextMeal.date, 'EEEE', { locale: fr })} · ${feed.nextMeal.label}`
                  : 'À découvrir aujourd’hui'}
              </p>
              <h2>{featured.title}</h2>
              <p>{featured.description}</p>
              <div className="featured-meta">
                <span className="featured-country"><CountryFlag country={featured.country} decorative width={18} /> {featuredCountry.name}</span>
                <span><Clock3 size={17} /> {featured.totalTime} min</span>
                <span>{featured.difficulty}</span>
              </div>
              <div className="featured-actions">
                <button className="button button--cream" type="button" onClick={() => onOpenRecipe(featured)}>
                  Voir la recette <ArrowRight size={18} />
                </button>
                <button className="button button--ghost-light" type="button" onClick={feed.weekFilled ? () => onNavigate('planner') : onAutoPlan}>
                  {feed.weekFilled ? <><CalendarDays size={18} /> Voir mon planning</> : <><Sparkles size={18} /> Créer ma semaine</>}
                </button>
              </div>
            </div>
            <RecipeVisual recipe={featured} size="hero" />
          </section>
        )}

        <section className="home-week" aria-labelledby="home-week-title">
          <div className="home-week__heading">
            <div><p className="eyebrow">Votre semaine</p><h2 id="home-week-title">En un coup d’œil</h2></div>
            <strong>{feed.weekFilled}/{feed.weekTotal}</strong>
          </div>
          <div className="home-week__progress" role="progressbar" aria-label="Créneaux planifiés cette semaine" aria-valuemin={0} aria-valuemax={feed.weekTotal} aria-valuenow={feed.weekFilled}>
            <span style={{ width: `${weekProgress}%` }} />
          </div>
          <div className="home-week__days" aria-label="Aperçu des sept jours">
            {feed.weekDays.map((day) => {
              const visibleCountries = day.countries.slice(0, 2)
              const countryLabel = visibleCountries.map((country) => countries[country].name).join(', ')
              return (
                <button key={day.date.toISOString()} type="button" className={isSameDay(day.date, now) ? 'is-today' : ''} onClick={() => onNavigate('planner')} aria-label={`${format(day.date, 'EEEE d MMMM', { locale: fr })}, ${day.filled} repas planifiés sur ${day.total}${countryLabel ? `, cuisines : ${countryLabel}` : ''}`}>
                  <small>{format(day.date, 'EEE', { locale: fr })}</small>
                  <strong>{format(day.date, 'd')}</strong>
                  <span>{visibleCountries.length ? visibleCountries.map((country) => <CountryFlag key={country} country={country} decorative width={12} />) : '·'}</span>
                </button>
              )
            })}
          </div>
          {feed.upcomingMeals.length > 0 ? (
            <div className="home-week__upcoming">
              <p>Prochains repas</p>
              {feed.upcomingMeals.slice(0, 3).map((entry) => (
                  <button key={entry.slotKey} type="button" onClick={() => onOpenRecipe(entry.recipe)}>
                    <RecipeVisual recipe={entry.recipe} size="mini" />
                    <span><small><CountryFlag country={entry.recipe.country} decorative={false} width={14} /> {isSameDay(entry.date, now) ? 'Aujourd’hui' : format(entry.date, 'EEE d', { locale: fr })} · {entry.label}</small><strong>{entry.recipe.title}</strong></span>
                    <ArrowRight size={15} />
                  </button>
              ))}
            </div>
          ) : (
            <div className="home-week__empty">
              <Sparkles size={22} />
              <div><strong>Une semaine à composer</strong><p>Mélangez librement les cuisines, jour après jour.</p></div>
            </div>
          )}
          <button className="button button--secondary home-week__action" type="button" onClick={feed.weekFilled ? () => onNavigate('planner') : onAutoPlan}>
            {feed.weekFilled ? 'Ouvrir le planning' : 'Générer mon planning'} <ArrowRight size={16} />
          </button>
        </section>
      </div>

      <RecipeRail
        title="Recommandé pour vous"
        eyebrow={user.favorites.length || user.recentlyViewed.length ? 'Selon vos goûts et vos habitudes' : 'Pour commencer à votre rythme'}
        recipes={feed.recommendations}
        user={user}
        onOpenRecipe={onOpenRecipe}
        onFavorite={onFavorite}
        onAll={() => onNavigate('recipes')}
      />

      {feed.recent.length > 0 && (
        <RecipeRail
          title="Reprendre là où vous en étiez"
          eyebrow="Consultées récemment"
          recipes={feed.recent}
          user={user}
          onOpenRecipe={onOpenRecipe}
          onFavorite={onFavorite}
          onAll={() => onNavigate('recipes')}
        />
      )}

      <section className="section cuisine-discovery" aria-labelledby="cuisine-discovery-title">
        <div className="section-heading">
          <div><p className="eyebrow">Faire le tour du monde</p><h2 id="cuisine-discovery-title">Explorer les cuisines</h2></div>
          <Compass size={23} aria-hidden="true" />
        </div>
        <div className="cuisine-discovery__artwork">
          <WorldTableArtwork decorative />
          <div className="cuisine-discovery__artwork-copy">
            <p className="eyebrow">Une même table, mille habitudes</p>
            <h3>Vingt-neuf cuisines à mélanger librement.</h3>
            <p>Découvrez un pays, composez une semaine ou laissez vos favoris guider les prochaines recommandations.</p>
          </div>
        </div>
        <div className="cuisine-discovery__grid">
          {countryCodes.map((code) => {
            const country = countries[code]
            return (
              <button key={code} type="button" onClick={() => onExploreCountry(code)} data-home-country={code}>
                <span className="cuisine-discovery__flag"><CountryFlag country={code} decorative width={25} /></span>
                <span><strong>{country.name}</strong><small>{countryCounts[code].toLocaleString('fr-FR')} recettes</small></span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            )
          })}
        </div>
      </section>

      {feed.favorites.length > 0 && (
        <RecipeRail
          title="Vos recettes préférées"
          eyebrow="Toujours à portée de main"
          recipes={feed.favorites}
          user={user}
          onOpenRecipe={onOpenRecipe}
          onFavorite={onFavorite}
          onAll={() => onNavigate('favorites')}
        />
      )}
    </div>
  )
}

function RecipeRail({ title, eyebrow, recipes, user, onOpenRecipe, onFavorite, onAll }: {
  title: string
  eyebrow: string
  recipes: Recipe[]
  user: PublicUser
  onOpenRecipe: (recipe: Recipe) => void
  onFavorite: (id: string) => void
  onAll: () => void
}) {
  if (!recipes.length) return null
  return (
    <section className="section recipe-rail-section">
      <div className="section-heading">
        <div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div>
        <button className="text-button text-button--arrow" type="button" onClick={onAll}>Tout voir <ArrowRight size={16} /></button>
      </div>
      <div className="recipe-rail">
        {recipes.map((recipe) => (
          <RecipeCard key={recipe.id} recipe={recipe} favorite={user.favorites.includes(recipe.id)} onOpen={onOpenRecipe} onFavorite={onFavorite} showCountry />
        ))}
      </div>
    </section>
  )
}
