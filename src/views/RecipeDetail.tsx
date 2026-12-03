import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, CalendarPlus, Camera, Check, ChefHat, Clock3, ExternalLink, Heart, Images, Lightbulb, Minus, Music2, NotebookPen, PlaySquare, Plus, Share2, ShoppingBasket, UsersRound } from 'lucide-react'
import type { PublicUser, Recipe } from '../types'
import type { SocialStory } from '../lib/socialStories'
import { mealLabels } from '../types'
import { RecipeCard } from '../components/RecipeCard'
import { CountryFlag } from '../components/CountryFlag'
import { RecipeVisual } from '../components/RecipeVisual'
import { RecipePersonalNote } from '../components/RecipePersonalNote'
import { getCountryMetadata } from '../data/countries'
import { getRecipeGoogleImagesUrl } from '../lib/imageSearch'
import { getRecipeVideoSearchUrl } from '../lib/videoSearch'

interface RecipeDetailProps {
  recipe: Recipe
  recipes: Recipe[]
  user: PublicUser
  onBack: () => void
  onFavorite: (recipeId: string) => void
  onRecipeNote: (recipeId: string, note: string | null) => void
  onPlan: (recipe: Recipe) => void
  onShopping: () => void
  onOpenRecipe: (recipe: Recipe) => void
  onShareStory: (recipe: Recipe) => void
  sharedStory?: SocialStory | null
  onToast: (message: string) => void
}

function formatQuantity(value: number | null, ratio: number): string {
  if (value === null) return ''
  const scaled = value * ratio
  if (scaled < 1) {
    if (Math.abs(scaled - 0.25) < 0.02) return '¼'
    if (Math.abs(scaled - 0.5) < 0.02) return '½'
    if (Math.abs(scaled - 0.75) < 0.02) return '¾'
  }
  return Number.isInteger(scaled) ? String(scaled) : scaled.toFixed(1).replace('.', ',')
}

export function RecipeDetail({ recipe, recipes, user, onBack, onFavorite, onRecipeNote, onPlan, onShopping, onOpenRecipe, onShareStory, sharedStory, onToast }: RecipeDetailProps) {
  const [servings, setServings] = useState(recipe.servings)
  const [checked, setChecked] = useState<number[]>([])
  const titleRef = useRef<HTMLHeadingElement>(null)
  const countryMetadata = getCountryMetadata(recipe.country)
  const isFavorite = user.favorites.includes(recipe.id)
  const ratio = servings / recipe.servings
  const restTime = Math.max(0, recipe.totalTime - recipe.prepTime - recipe.cookTime)
  const preferNativeVideoApps = typeof navigator !== 'undefined' && (
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
  const videoLinkTarget = preferNativeVideoApps ? undefined : '_blank'
  const related = useMemo(() => recipes.filter((candidate) =>
    candidate.country === recipe.country && candidate.id !== recipe.id && candidate.category === recipe.category && candidate.familyKey !== recipe.familyKey,
  ).slice(0, 4), [recipes, recipe])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
    setServings(recipe.servings)
    setChecked([])
    const focusFrame = requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(focusFrame)
  }, [recipe.id, recipe.servings])

  const share = async () => {
    const data = { title: recipe.title, text: `${recipe.romanizedTitle !== recipe.title ? `${recipe.title} (${recipe.romanizedTitle})` : recipe.title} — ${recipe.description}`, url: window.location.href }
    try {
      if (navigator.share) await navigator.share(data)
      else {
        await navigator.clipboard.writeText(`${data.title}\n${data.text}\n${data.url}`)
        onToast('Recette copiée dans le presse-papiers')
      }
    } catch {
      // The native share sheet can be dismissed without an error message.
    }
  }

  return (
    <div className="recipe-detail" data-country={recipe.country}>
      <header className="detail-topbar">
        <button className="icon-button icon-button--solid" type="button" onClick={onBack} aria-label="Revenir à la liste"><ArrowLeft size={21} /></button>
        <div className="detail-topbar__actions">
          <button className="icon-button icon-button--solid" type="button" onClick={share} aria-label="Partager la recette"><Share2 size={19} /></button>
          <button className={`icon-button icon-button--solid ${isFavorite ? 'is-favorite' : ''}`} type="button" onClick={() => onFavorite(recipe.id)} aria-label={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} aria-pressed={isFavorite}>
            <Heart size={19} fill={isFavorite ? 'currentColor' : 'none'} />
          </button>
        </div>
      </header>

      <section className="detail-hero">
        <div className="detail-hero__visual"><RecipeVisual recipe={recipe} size="hero" /></div>
        <div className="detail-hero__copy">
          <div className="detail-tags">
            <span className="detail-country-tag" data-recipe-country-tag data-country={recipe.country} aria-label={`Pays de la recette : ${countryMetadata.name}`}>
              <CountryFlag country={recipe.country} decorative width={16} /> {countryMetadata.name}
            </span>
            <span>{recipe.style}</span><span>{recipe.region}</span><span>{recipe.role}</span>
          </div>
          {recipe.nativeTitle !== recipe.title && <p className="detail-native" lang={recipe.nativeLanguage ?? countryMetadata.language}>{recipe.nativeTitle}</p>}
          <h1 ref={titleRef} tabIndex={-1}>{recipe.title}<span className="title-dot">.</span></h1>
          {recipe.romanizedTitle !== recipe.title && recipe.romanizedTitle !== recipe.nativeTitle && <p className="detail-romanized">{recipe.romanizedTitle}</p>}
          <p className="detail-description">{recipe.description}</p>
          <div className="detail-facts">
            <div><span><Clock3 size={20} /></span><small>Temps total</small><strong>{recipe.totalTime} min</strong></div>
            <div><span><ChefHat size={20} /></span><small>Difficulté</small><strong>{recipe.difficulty}</strong></div>
            <div><span><UsersRound size={20} /></span><small>Portions</small><strong>{recipe.servings} pers.</strong></div>
          </div>
          <button className="button button--primary detail-plan-desktop" type="button" onClick={() => onPlan(recipe)}><CalendarPlus size={19} /> Ajouter au planning</button>
          <div className="recipe-video-search" aria-label="Rechercher cette recette sur le web">
            <p>Voir cette recette ailleurs</p>
            <div className="recipe-video-search__actions">
              <a
                className="video-search-button video-search-button--tiktok"
                href={getRecipeVideoSearchUrl('tiktok', recipe, preferNativeVideoApps)}
                target={videoLinkTarget}
                rel="noopener noreferrer"
                aria-label={`Rechercher ${recipe.title} sur TikTok`}
                data-video-platform="tiktok"
              >
                <Music2 size={18} aria-hidden="true" />
                <span>TikTok</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
              <a
                className="video-search-button video-search-button--youtube"
                href={getRecipeVideoSearchUrl('youtube', recipe)}
                target={videoLinkTarget}
                rel="noopener noreferrer"
                aria-label={`Rechercher ${recipe.title} sur YouTube`}
                data-video-platform="youtube"
              >
                <PlaySquare size={19} aria-hidden="true" />
                <span>YouTube</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
              <a
                className="video-search-button video-search-button--google"
                href={getRecipeGoogleImagesUrl(recipe)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Rechercher ${recipe.title} sur Google Images`}
                data-video-platform="google-images"
              >
                <Images size={18} aria-hidden="true" />
                <span>Google Images</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <main className="detail-content">
        <div className="detail-main">
          <section className="cultural-note">
            <span aria-hidden="true">{countryMetadata.detail.culturalMark}</span>
            <div><p className="eyebrow">{countryMetadata.detail.culturalEyebrow}</p><p>{recipe.culturalNote}</p></div>
          </section>

          <section className="recipe-section ingredients-section">
            <div className="recipe-section__heading">
              <div><p className="eyebrow">À préparer</p><h2>Ingrédients</h2></div>
              <div className="serving-control" aria-label="Nombre de portions">
                <button type="button" onClick={() => setServings((value) => Math.max(1, value - 1))} aria-label="Une portion de moins"><Minus size={16} /></button>
                <span><strong>{servings}</strong><small>pers.</small></span>
                <button type="button" onClick={() => setServings((value) => Math.min(12, value + 1))} aria-label="Une portion de plus"><Plus size={16} /></button>
              </div>
            </div>
            <div className="ingredient-list">
              {recipe.ingredients.map((ingredient, index) => {
                const selected = checked.includes(index)
                return (
                  <button
                    type="button"
                    key={`${ingredient.item}-${index}`}
                    className={selected ? 'is-checked' : ''}
                    onClick={() => setChecked((items) => selected ? items.filter((item) => item !== index) : [...items, index])}
                    aria-pressed={selected}
                  >
                    <span className="ingredient-check">{selected && <Check size={14} />}</span>
                    <span className="ingredient-name">{ingredient.item}{ingredient.note && <small>{ingredient.note}</small>}</span>
                    <strong>{formatQuantity(ingredient.quantity, ratio)} {ingredient.unit}</strong>
                  </button>
                )
              })}
            </div>
          </section>

          <section className="recipe-section steps-section">
            <div className="recipe-section__heading"><div><p className="eyebrow">Pas à pas</p><h2>Préparation</h2></div><span className="step-time"><Clock3 size={16} /> {recipe.prepTime} min prép. · {recipe.cookTime} min cuisson{restTime > 0 && ` · ${restTime} min repos`}</span></div>
            <ol className="steps-list">
              {recipe.steps.map((step, index) => (
                <li key={`${step}-${index}`}><span>{String(index + 1).padStart(2, '0')}</span><p>{step}</p></li>
              ))}
            </ol>
          </section>

          <section className="tip-card"><span aria-hidden="true"><Lightbulb size={24} /></span><div><strong>Le conseil Cuisine Commune</strong><p>{recipe.tip}</p></div></section>

          <RecipePersonalNote
            recipeId={recipe.id}
            recipeTitle={recipe.title}
            note={user.recipeNotes[recipe.id] ?? ''}
            profileName={user.name}
            onSave={onRecipeNote}
          />

          {sharedStory?.sharedNote && (
            <section className="recipe-section story-shared-note" aria-label={`Note partagée par ${sharedStory.authorName}`} data-story-shared-note>
              <header>
                <span aria-hidden="true"><NotebookPen size={19} /></span>
                <div><p className="eyebrow">Depuis sa story</p><h2>La note de {sharedStory.authorName}</h2></div>
              </header>
              <blockquote>{sharedStory.sharedNote}</blockquote>
              <small>Instantané partagé avec la communauté · votre note personnelle reste séparée et privée.</small>
            </section>
          )}
        </div>

        <aside className="detail-sidebar">
          <section className="nutrition-card">
            <p className="eyebrow">Par portion</p><h3>Repères nutritionnels</h3>
            <div><span><strong>{recipe.calories}</strong><small>kcal</small></span><span><strong>{recipe.protein} g</strong><small>protéines</small></span></div>
            <p>Valeurs indicatives, selon les produits utilisés.</p>
          </section>
          <section className="detail-info-card">
            <div><span>Moments</span><strong>{recipe.mealTypes.map((meal) => mealLabels[meal]).join(' · ')}</strong></div>
            <div><span>Budget</span><strong>{recipe.budget}</strong></div>
            <div><span>Saison</span><strong>{recipe.season}</strong></div>
            <div><span>Conservation</span><strong>{recipe.storage}</strong></div>
            <div><span>Allergènes</span><strong>{recipe.allergens.length ? recipe.allergens.join(', ') : 'Aucun majeur'}</strong></div>
          </section>
          <button className="button button--secondary shopping-button" type="button" onClick={onShopping}><ShoppingBasket size={18} /> Ouvrir la liste de courses</button>
        </aside>
      </main>

      {related.length > 0 && (
        <section className="detail-related">
          <div className="section-heading"><div><p className="eyebrow">Dans le même esprit</p><h2>Vous aimerez aussi</h2></div></div>
          <div className="recipe-grid recipe-grid--related">
            {related.map((item) => <RecipeCard key={item.id} recipe={item} favorite={user.favorites.includes(item.id)} onOpen={onOpenRecipe} onFavorite={onFavorite} />)}
          </div>
        </section>
      )}

      <section className="detail-story-share" aria-label="Partager votre réalisation avec la communauté">
        <span className="detail-story-share__icon" aria-hidden="true"><Camera size={22} /></span>
        <div><p className="eyebrow">Votre plat, votre story</p><h2>Montrez votre réalisation pendant 24 h</h2><p>La recette sera déjà liée. Vous choisirez explicitement si votre note personnelle doit aussi être partagée.</p></div>
        <button className="button button--secondary" type="button" onClick={() => onShareStory(recipe)} data-recipe-story-share>
          <Camera size={17} /> Prendre une photo
        </button>
      </section>

      <div className="detail-mobile-action">
        <div><small>{recipe.totalTime} min</small><strong>{recipe.title}</strong></div>
        <button className="button button--secondary detail-mobile-shopping" type="button" onClick={onShopping}><ShoppingBasket size={18} /><span>Courses</span></button>
        <button className="button button--primary" type="button" onClick={() => onPlan(recipe)}><CalendarPlus size={18} /> Planifier</button>
      </div>
    </div>
  )
}
