import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent } from 'react'
import { Camera, Check, ImagePlus, LoaderCircle, LockKeyhole, Search, SearchX, Send, Trash2 } from 'lucide-react'
import { countries } from '../data/countries'
import { normalizeText } from '../lib/text'
import type { CountryCode, PublicUser, Recipe } from '../types'
import { CountryFlag } from './CountryFlag'
import { Modal } from './Modal'
import { RecipeVisual } from './RecipeVisual'

const MAX_OUTPUT_BYTES = 2_000_000
const MAX_SOURCE_BYTES = 50 * 1024 * 1024

export type SocialComposerKind = 'story' | 'post'

/** Stories verticales 9:16 (24 h) ; publications 4:5 persistantes. */
const FORMATS = {
  story: { ratioWidth: 9, ratioHeight: 16, maxWidth: 1080, maxHeight: 1920, unit: 120, captionMax: 280, aspect: '9 / 16', label: '9:16 · 1080 × 1920 max.' },
  post: { ratioWidth: 4, ratioHeight: 5, maxWidth: 1080, maxHeight: 1350, unit: 270, captionMax: 2_200, aspect: '4 / 5', label: '4:5 · 1080 × 1350 max.' },
} as const
type PhotoFormat = (typeof FORMATS)[SocialComposerKind]

const hiddenInputStyle: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0,
}

const previewStyle: CSSProperties = {
  width: 'min(100%, 300px)',
  overflow: 'hidden',
  margin: '0 auto',
  borderRadius: 18,
  background: 'var(--paper-soft)',
}

const previewImageStyle: CSSProperties = {
  width: '100%',
  height: '100%',
  objectFit: 'cover',
}

interface PreparedPhoto {
  dataUrl: string
  width: number
  height: number
  bytes: number
  mimeType: string
}

interface DecodedImage {
  source: CanvasImageSource
  width: number
  height: number
  cleanup: () => void
}

export interface PublishSocialStoryInput {
  photoDataUrl: string
  caption: string
  recipeId?: string
  recipeCountry?: CountryCode
  recipeTitle?: string
  sharedNote?: string
  shareNoteConsent?: boolean
}

export interface SocialStoryComposerProps {
  open: boolean
  /** « story » par défaut ; « post » pour une publication du fil. */
  kind?: SocialComposerKind
  user: PublicUser
  recipes: Recipe[]
  initialRecipe: Recipe | null
  onClose: () => void
  onPublish: (input: PublishSocialStoryInput) => Promise<void>
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('L’encodage de la photo a échoué.'))
    }, type, quality)
  })
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string'
      ? resolve(reader.result)
      : reject(new Error('La photo préparée est illisible.'))
    reader.onerror = () => reject(new Error('La photo préparée est illisible.'))
    reader.readAsDataURL(blob)
  })
}

async function decodePhoto(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      }
    } catch {
      // Some mobile formats are supported by <img> but not createImageBitmap.
    }
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.decoding = 'async'
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error('Ce format d’image ne peut pas être lu sur cet appareil.'))
      element.src = objectUrl
    })
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    }
  } catch (error) {
    URL.revokeObjectURL(objectUrl)
    throw error
  }
}

async function prepareStoryPhoto(file: File, format: PhotoFormat): Promise<PreparedPhoto> {
  if (file.type && !file.type.startsWith('image/')) throw new Error('Choisissez un fichier image.')
  if (file.size > MAX_SOURCE_BYTES) throw new Error('Cette photo est trop volumineuse. Choisissez une image de moins de 50 Mo.')

  const decoded = await decodePhoto(file)
  try {
    if (!decoded.width || !decoded.height) throw new Error('Les dimensions de cette photo sont invalides.')

    const targetRatio = format.ratioWidth / format.ratioHeight
    const sourceRatio = decoded.width / decoded.height
    const cropWidth = sourceRatio > targetRatio ? decoded.height * targetRatio : decoded.width
    const cropHeight = sourceRatio > targetRatio ? decoded.height : decoded.width / targetRatio
    const sourceX = (decoded.width - cropWidth) / 2
    const sourceY = (decoded.height - cropHeight) / 2
    const baseUnit = Math.max(1, Math.min(format.unit, Math.floor(cropWidth / format.ratioWidth), Math.floor(cropHeight / format.ratioHeight)))
    const reductionSteps = [1, 0.85, 0.7, 0.55, 0.4, 0.3, 0.2]
    const encodings = [
      { type: 'image/webp', qualities: [0.9, 0.82, 0.72, 0.62, 0.5] },
      { type: 'image/jpeg', qualities: [0.88, 0.78, 0.66, 0.54, 0.42] },
    ] as const

    let smallestBlob: Blob | null = null
    let smallestWidth = 0
    let smallestHeight = 0

    for (const reduction of reductionSteps) {
      const unit = Math.max(1, Math.floor(baseUnit * reduction))
      const width = Math.min(format.maxWidth, unit * format.ratioWidth)
      const height = Math.min(format.maxHeight, unit * format.ratioHeight)
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d', { alpha: false })
      if (!context) throw new Error('La préparation de la photo n’est pas disponible sur cet appareil.')
      context.imageSmoothingEnabled = true
      context.imageSmoothingQuality = 'high'
      context.fillStyle = '#f7f3eb'
      context.fillRect(0, 0, width, height)
      context.drawImage(decoded.source, sourceX, sourceY, cropWidth, cropHeight, 0, 0, width, height)

      for (const encoding of encodings) {
        for (const quality of encoding.qualities) {
          let blob: Blob
          try {
            blob = await canvasToBlob(canvas, encoding.type, quality)
          } catch (error) {
            if (encoding.type === 'image/webp') break
            throw error
          }
          if (encoding.type === 'image/webp' && blob.type !== 'image/webp') break
          if (!smallestBlob || blob.size < smallestBlob.size) {
            smallestBlob = blob
            smallestWidth = width
            smallestHeight = height
          }
          if (blob.size < MAX_OUTPUT_BYTES) {
            return {
              dataUrl: await blobToDataUrl(blob),
              width,
              height,
              bytes: blob.size,
              mimeType: blob.type,
            }
          }
        }
      }
    }

    if (smallestBlob && smallestBlob.size < MAX_OUTPUT_BYTES) {
      return {
        dataUrl: await blobToDataUrl(smallestBlob),
        width: smallestWidth,
        height: smallestHeight,
        bytes: smallestBlob.size,
        mimeType: smallestBlob.type,
      }
    }
    throw new Error('La photo reste trop volumineuse après compression. Choisissez une autre image.')
  } finally {
    decoded.cleanup()
  }
}

function formatPreparedSize(bytes: number): string {
  if (bytes < 1_000_000) return `${Math.max(1, Math.round(bytes / 1_000))} Ko`
  return `${(bytes / 1_000_000).toFixed(1).replace('.', ',')} Mo`
}

function publishErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message
  return 'La publication a échoué. Vérifiez votre connexion puis réessayez.'
}

export function SocialStoryComposer({
  open,
  kind = 'story',
  user,
  recipes,
  initialRecipe,
  onClose,
  onPublish,
}: SocialStoryComposerProps) {
  const format = FORMATS[kind]
  const isStory = kind === 'story'
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null)
  const [photoError, setPhotoError] = useState('')
  const [processingPhoto, setProcessingPhoto] = useState(false)
  const [caption, setCaption] = useState('')
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(initialRecipe)
  const [recipeQuery, setRecipeQuery] = useState('')
  const deferredRecipeQuery = useDeferredValue(recipeQuery)
  const [sharePersonalNote, setSharePersonalNote] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [published, setPublished] = useState(false)
  const [publishError, setPublishError] = useState('')
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const galleryInputRef = useRef<HTMLInputElement>(null)
  const processingSequence = useRef(0)
  const photoHelpId = useId()
  const photoErrorId = useId()
  const captionId = useId()
  const captionHelpId = useId()
  const recipeSearchId = useId()

  useEffect(() => {
    processingSequence.current += 1
    if (!open) return
    setPhoto(null)
    setPhotoError('')
    setProcessingPhoto(false)
    setCaption('')
    setSelectedRecipe(initialRecipe)
    setRecipeQuery('')
    setSharePersonalNote(false)
    setPublishing(false)
    setPublished(false)
    setPublishError('')
  }, [open, initialRecipe])

  const recipeCandidates = useMemo(() => {
    if (!open || selectedRecipe) return []
    const needle = normalizeText(deferredRecipeQuery.trim())
    const favoriteIds = new Set(user.favorites)
    return recipes
      .filter((recipe) => !needle || normalizeText([
        recipe.title,
        recipe.nativeTitle,
        recipe.romanizedTitle,
        recipe.category,
        recipe.mainIngredient,
        countries[recipe.country].name,
      ].join(' ')).includes(needle))
      .sort((left, right) => Number(favoriteIds.has(right.id)) - Number(favoriteIds.has(left.id)) || right.familyScore - left.familyScore)
      .slice(0, 24)
  }, [deferredRecipeQuery, open, recipes, selectedRecipe, user.favorites])

  const personalNote = selectedRecipe ? (user.recipeNotes[selectedRecipe.id] ?? '').trim() : ''

  const selectRecipe = (recipe: Recipe) => {
    setSelectedRecipe(recipe)
    setRecipeQuery('')
    setSharePersonalNote(false)
    setPublishError('')
  }

  const clearRecipe = () => {
    setSelectedRecipe(null)
    setSharePersonalNote(false)
    setPublishError('')
  }

  const handlePhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return

    const sequence = processingSequence.current + 1
    processingSequence.current = sequence
    setProcessingPhoto(true)
    setPhotoError('')
    setPublishError('')
    setPublished(false)
    try {
      const prepared = await prepareStoryPhoto(file, format)
      if (processingSequence.current !== sequence) return
      setPhoto(prepared)
    } catch (error) {
      if (processingSequence.current !== sequence) return
      setPhoto(null)
      setPhotoError(publishErrorMessage(error))
    } finally {
      if (processingSequence.current === sequence) setProcessingPhoto(false)
    }
  }

  const removePhoto = () => {
    processingSequence.current += 1
    setPhoto(null)
    setPhotoError('')
    setProcessingPhoto(false)
    setPublished(false)
  }

  const closeComposer = () => {
    if (publishing) return
    processingSequence.current += 1
    onClose()
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (processingPhoto || publishing || published) return
    if (!photo) {
      setPhotoError(isStory ? 'Ajoutez une photo avant de publier la story.' : 'Ajoutez une photo avant de publier.')
      return
    }

    setPublishing(true)
    setPublishError('')
    try {
      const input: PublishSocialStoryInput = {
        photoDataUrl: photo.dataUrl,
        caption: caption.trim(),
        ...(selectedRecipe ? {
          recipeId: selectedRecipe.id,
          recipeCountry: selectedRecipe.country,
          recipeTitle: selectedRecipe.title,
        } : {}),
        ...(isStory && sharePersonalNote && personalNote ? { sharedNote: personalNote, shareNoteConsent: true } : {}),
      }
      await onPublish(input)
      setPublished(true)
    } catch (error) {
      setPublishError(publishErrorMessage(error))
    } finally {
      setPublishing(false)
    }
  }

  return (
    <Modal open={open} onClose={closeComposer} eyebrow="Votre cuisine" title={isStory ? 'Partager une story' : 'Nouvelle publication'} wide>
      <form className="social-story-composer" data-social-story-composer aria-busy={processingPhoto || publishing} onSubmit={submit}>
        <section className="social-story-composer__photo" aria-labelledby={`${photoHelpId}-title`} aria-invalid={Boolean(photoError)} aria-describedby={`${photoHelpId}${photoError ? ` ${photoErrorId}` : ''}`}>
          <div className="recipe-section__heading">
            <div><p className="eyebrow">{isStory ? 'Format vertical' : 'Format portrait'}</p><h3 id={`${photoHelpId}-title`}>{isStory ? 'Photo de la story' : 'Photo de la publication'}</h3></div>
            <small>{format.label}</small>
          </div>
          <p id={photoHelpId}>La photo est obligatoire. Elle sera centrée, cadrée et compressée sur cet appareil avant publication.</p>

          <input
            ref={cameraInputRef}
            style={hiddenInputStyle}
            type="file"
            accept="image/*"
            capture="environment"
            tabIndex={-1}
            aria-label="Prendre une photo avec la caméra arrière"
            onChange={handlePhoto}
            disabled={processingPhoto || publishing}
            data-story-camera-input
          />
          <input
            ref={galleryInputRef}
            style={hiddenInputStyle}
            type="file"
            accept="image/*"
            tabIndex={-1}
            aria-label="Choisir une photo dans la galerie"
            onChange={handlePhoto}
            disabled={processingPhoto || publishing}
            data-story-gallery-input
          />

          <div className="social-story-composer__photo-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
            <button className="button button--primary" type="button" disabled={processingPhoto || publishing} aria-describedby={photoHelpId} onClick={() => cameraInputRef.current?.click()}>
              <Camera size={18} aria-hidden="true" /> Caméra
            </button>
            <button className="button button--secondary" type="button" disabled={processingPhoto || publishing} aria-describedby={photoHelpId} onClick={() => galleryInputRef.current?.click()}>
              <ImagePlus size={18} aria-hidden="true" /> Galerie
            </button>
          </div>

          {processingPhoto && <p className="social-story-composer__status" role="status" aria-live="polite"><LoaderCircle size={17} aria-hidden="true" /> Préparation de la photo…</p>}
          {photoError && <p className="form-error" id={photoErrorId} role="alert">{photoError}</p>}

          {photo && (
            <div className="social-story-composer__prepared-photo">
              <figure style={{ ...previewStyle, aspectRatio: format.aspect }} data-story-photo-preview>
                <img src={photo.dataUrl} alt={isStory ? 'Aperçu de votre story au format vertical' : 'Aperçu de votre publication au format 4:5'} style={previewImageStyle} />
              </figure>
              <div className="social-story-composer__prepared-meta" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '0.55rem', marginTop: '0.65rem' }}>
                <small><Check size={14} aria-hidden="true" /> {photo.width} × {photo.height} · {formatPreparedSize(photo.bytes)} · {photo.mimeType === 'image/webp' ? 'WebP' : 'JPEG'}</small>
                <button className="text-button" type="button" disabled={publishing} onClick={removePhoto}><Trash2 size={14} aria-hidden="true" /> Retirer</button>
              </div>
            </div>
          )}
        </section>

        <section className="social-story-composer__recipe" aria-labelledby={`${recipeSearchId}-title`}>
          <div className="recipe-section__heading">
            <div><p className="eyebrow">Facultatif</p><h3 id={`${recipeSearchId}-title`}>Recette associée</h3></div>
          </div>

          {selectedRecipe ? (
            <div className="quick-plan-recipe" data-story-selected-recipe={selectedRecipe.id}>
              <RecipeVisual recipe={selectedRecipe} size="mini" />
              <div>
                <small><CountryFlag country={selectedRecipe.country} decorative width={16} height={12} /> {countries[selectedRecipe.country].name} · {selectedRecipe.category}</small>
                <strong>{selectedRecipe.title}</strong>
              </div>
              <button className="text-button" type="button" disabled={publishing} onClick={clearRecipe}>Changer</button>
            </div>
          ) : (
            <>
              <label className="search-field" htmlFor={recipeSearchId}>
                <Search size={18} aria-hidden="true" />
                <input
                  id={recipeSearchId}
                  value={recipeQuery}
                  type="search"
                  aria-label="Rechercher une recette ou un pays"
                  placeholder="Rechercher une recette ou un pays…"
                  autoComplete="off"
                  disabled={publishing}
                  onChange={(event) => setRecipeQuery(event.target.value)}
                  data-story-recipe-search
                />
              </label>
              <p className="picker-count">{recipeQuery.trim() ? `${recipeCandidates.length} résultats affichés` : 'Suggestions · vos favoris apparaissent en premier'}</p>
              {recipeCandidates.length ? (
                <div className="picker-list social-story-composer__recipe-results">
                  {recipeCandidates.map((recipe) => (
                    <button key={recipe.id} type="button" disabled={publishing} onClick={() => selectRecipe(recipe)}>
                      <RecipeVisual recipe={recipe} size="mini" />
                      <span>
                        <small className="picker-recipe-country"><CountryFlag country={recipe.country} decorative width={16} height={12} /><span>{countries[recipe.country].name} · {recipe.category}</span></small>
                        <strong>{recipe.title}</strong>
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="empty-state empty-state--small"><span className="empty-state__icon" aria-hidden="true"><SearchX size={30} /></span><h3>Aucune recette trouvée</h3><p>Essayez un titre, un ingrédient ou un pays.</p></div>
              )}
            </>
          )}

          {isStory && selectedRecipe && personalNote && (
            <div className="social-story-composer__note-consent" data-story-note-consent>
              <label className="switch-row">
                <input
                  type="checkbox"
                  checked={sharePersonalNote}
                  disabled={publishing}
                  onChange={(event) => setSharePersonalNote(event.target.checked)}
                />
                <span>
                  <strong>Partager une copie de ma note personnelle</strong>
                  <small><LockKeyhole size={13} aria-hidden="true" /> Désactivé par défaut. La copie deviendra visible avec cette story ; la note originale restera privée.</small>
                </span>
                <span className="switch-ui" aria-hidden="true" />
              </label>
              {sharePersonalNote && <blockquote style={{ maxHeight: '10rem', overflow: 'auto', whiteSpace: 'pre-wrap' }}><strong>Copie qui sera partagée</strong><p>{personalNote}</p></blockquote>}
            </div>
          )}
        </section>

        <section className="social-story-composer__caption">
          <label htmlFor={captionId}><strong>Légende</strong> <small>Facultative</small></label>
          <textarea
            id={captionId}
            value={caption}
            rows={4}
            maxLength={format.captionMax}
            disabled={publishing}
            aria-describedby={captionHelpId}
            placeholder="Racontez ce que vous avez préparé…"
            onChange={(event) => setCaption(event.target.value)}
            data-story-caption
          />
          <small id={captionHelpId}>{caption.length}/{format.captionMax} caractères</small>
        </section>

        {publishError && <p className="form-error" role="alert">{publishError}</p>}
        {publishing && <p className="social-story-composer__status" role="status" aria-live="polite"><LoaderCircle size={17} aria-hidden="true" /> Publication en cours…</p>}
        {published && <p className="social-story-composer__success" role="status" aria-live="polite"><Check size={18} aria-hidden="true" /> {isStory ? 'Story publiée.' : 'Publication en ligne.'}</p>}

        <div className="social-story-composer__footer" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '0.65rem' }}>
          <button className="button button--secondary" type="button" disabled={publishing} onClick={closeComposer}>{published ? 'Fermer' : 'Annuler'}</button>
          {!published && (
            <button className="button button--primary" type="submit" disabled={!photo || processingPhoto || publishing}>
              {publishing ? <LoaderCircle size={18} aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}
              {publishing ? 'Publication…' : isStory ? 'Publier la story' : 'Publier'}
            </button>
          )}
        </div>
      </form>
    </Modal>
  )
}
