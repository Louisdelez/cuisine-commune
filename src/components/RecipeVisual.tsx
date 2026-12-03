import type { Recipe } from '../types'
import { getRecipePhotoCredit, getRecipePhotoPath } from '../lib/recipePhotos'

interface RecipeVisualProps {
  recipe: Recipe
  size?: 'card' | 'hero' | 'mini'
  className?: string
}

export function RecipeVisual({ recipe, size = 'card', className = '' }: RecipeVisualProps) {
  const credit = getRecipePhotoCredit(recipe.id)
  const isIllustration = credit?.kind === 'illustration'
  const miniPhoto = getRecipePhotoPath(recipe.id, 160) ?? `/recipe-images/160/${recipe.id}.webp`
  const smallPhoto = getRecipePhotoPath(recipe.id, 480) ?? `/recipe-images/480/${recipe.id}.webp`
  const largePhoto = getRecipePhotoPath(recipe.id, 960) ?? `/recipe-images/960/${recipe.id}.webp`
  const photoSource = size === 'mini' ? miniPhoto : smallPhoto
  const photoSrcSet = size === 'mini' ? undefined : `${smallPhoto} 480w, ${largePhoto} 960w`
  const photoSizes = size === 'hero'
    ? '(max-width: 1099px) 100vw, 53vw'
    : '(max-width: 760px) 100vw, 360px'
  const Container = size === 'hero' ? 'figure' : 'div'
  const creditLine = credit?.credit && credit.credit !== credit.author && credit.credit.length <= 140
    ? credit.credit
    : ''
  const shortAuthor = credit?.author && credit.author.length > 30
    ? `${credit.author.slice(0, 27).trim()}…`
    : credit?.author

  return (
    <Container className={`recipe-visual recipe-visual--${size} ${className}`}>
      <picture>
        <img
          src={photoSource}
          srcSet={photoSrcSet}
          sizes={photoSrcSet ? photoSizes : undefined}
          alt={size === 'hero' ? `${isIllustration ? 'Illustration de' : 'Photo de'} ${recipe.title}` : ''}
          loading={size === 'hero' ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={size === 'hero' ? 'high' : 'auto'}
        />
      </picture>
      {size === 'hero' && credit && (
        <figcaption className="photo-credit">
          <details>
            <summary title={`Afficher le crédit ${isIllustration ? 'de l’illustration' : 'photo'} complet`}>
              {isIllustration ? 'Illustration' : 'Photo'} · {shortAuthor} · {credit.license}
            </summary>
            <span className="photo-credit__details">
              « <a href={credit.sourceUrl} target="_blank" rel="noreferrer">{credit.title}</a> » — {credit.author},{' '}
              {isIllustration ? <span>{credit.license}</span> : <a href={credit.licenseUrl || credit.sourceUrl} target="_blank" rel="noreferrer">{credit.license}</a>}
              {creditLine && <> · {creditLine}</>}
              {' · '}recadrée et convertie en WebP
            </span>
          </details>
        </figcaption>
      )}
    </Container>
  )
}
