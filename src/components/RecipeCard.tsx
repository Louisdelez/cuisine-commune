import { Clock3, Heart } from 'lucide-react'
import type { Recipe } from '../types'
import { mealLabels } from '../types'
import { getCountryMetadata } from '../data/countries'
import { CountryFlag } from './CountryFlag'
import { RecipeVisual } from './RecipeVisual'

interface RecipeCardProps {
  recipe: Recipe
  favorite: boolean
  onOpen: (recipe: Recipe) => void
  onFavorite: (recipeId: string) => void
  compact?: boolean
  showCountry?: boolean
}

export function RecipeCard({ recipe, favorite, onOpen, onFavorite, compact = false, showCountry = false }: RecipeCardProps) {
  const country = getCountryMetadata(recipe.country)
  return (
    <article className={`recipe-card ${compact ? 'recipe-card--compact' : ''}`}>
      <button className="recipe-card__open" type="button" onClick={() => onOpen(recipe)} aria-label={`Voir ${recipe.title}`}>
        <RecipeVisual recipe={recipe} size={compact ? 'mini' : 'card'} />
        <div className="recipe-card__body">
          <div className="recipe-card__kicker">
            {showCountry && <span className="recipe-card__country"><CountryFlag country={recipe.country} decorative width={14} /> {country.name}</span>}
            <span>{recipe.category}</span>
            {recipe.romanizedTitle !== recipe.title && <>
              <span aria-hidden="true">·</span>
              <span>{recipe.romanizedTitle}</span>
            </>}
          </div>
          <h3>{recipe.title}</h3>
          <p className="recipe-card__description">{recipe.description}</p>
          <div className="recipe-card__meta">
            <span><Clock3 size={15} /> {recipe.totalTime} min</span>
            <span>{recipe.difficulty}</span>
            <span>{mealLabels[recipe.mealTypes[0]]}</span>
          </div>
        </div>
      </button>
      <button
        className={`favorite-button ${favorite ? 'is-favorite' : ''}`}
        type="button"
        onClick={() => onFavorite(recipe.id)}
        aria-label={favorite ? `Retirer ${recipe.title} des favoris` : `Ajouter ${recipe.title} aux favoris`}
        aria-pressed={favorite}
      >
        <Heart size={19} fill={favorite ? 'currentColor' : 'none'} />
      </button>
    </article>
  )
}
