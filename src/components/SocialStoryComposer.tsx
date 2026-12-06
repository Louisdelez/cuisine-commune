import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { BookOpen, Camera, ChevronLeft, ChevronRight, Images, LoaderCircle, LockKeyhole, Search, SearchX, SwitchCamera, Trash2, X, Zap, ZapOff } from 'lucide-react'
import { countries } from '../data/countries'
import { normalizeText } from '../lib/text'
import type { CountryCode, PublicUser, Recipe } from '../types'
import { CountryFlag } from './CountryFlag'
import { RecipeVisual } from './RecipeVisual'
import { SocialSheet } from './SocialSheet'

const MAX_OUTPUT_BYTES = 2_000_000
const MAX_SOURCE_BYTES = 50 * 1024 * 1024

export type SocialComposerKind = 'story' | 'post'

/** Stories verticales 9:16 (24 h) ; publications 4:5 persistantes. */
const FORMATS = {
  story: { ratioWidth: 9, ratioHeight: 16, maxWidth: 1080, maxHeight: 1920, unit: 120, captionMax: 280, aspect: '9 / 16', label: '9:16 · 1080 × 1920 max.' },
  post: { ratioWidth: 4, ratioHeight: 5, maxWidth: 1080, maxHeight: 1350, unit: 270, captionMax: 2_200, aspect: '4 / 5', label: '4:5 · 1080 × 1350 max.' },
} as const
type PhotoFormat = (typeof FORMATS)[SocialComposerKind]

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

function publishErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message
  return 'La publication a échoué. Vérifiez votre connexion puis réessayez.'
}

export interface SocialStoryComposerProps {
  open: boolean
  /** Mode d’ouverture : « story » par défaut, « post » pour une publication du fil. */
  kind?: SocialComposerKind
  user: PublicUser
  recipes: Recipe[]
  initialRecipe: Recipe | null
  onClose: () => void
  onPublish: (input: PublishSocialStoryInput, kind: SocialComposerKind) => Promise<void>
}

type CreatorStep = 'camera' | 'edit' | 'details'
type CameraState = 'starting' | 'ready' | 'denied' | 'unavailable'
type Facing = 'environment' | 'user'

/**
 * Créateur plein écran façon réseau photo : appareil photo en direct (déclencheur, flash,
 * caméra avant/arrière, photothèque), onglets PUBLICATION / STORY, puis l’écran de partage
 * (« Votre story » ou « Nouvelle publication » → « Suivant » → « Partager »).
 */
export function SocialStoryComposer({
  open,
  kind = 'story',
  user,
  recipes,
  initialRecipe,
  onClose,
  onPublish,
}: SocialStoryComposerProps) {
  const [mode, setMode] = useState<SocialComposerKind>(kind)
  const [step, setStep] = useState<CreatorStep>('camera')
  const [facing, setFacing] = useState<Facing>('environment')
  const [cameraState, setCameraState] = useState<CameraState>('starting')
  const [cameraAttempt, setCameraAttempt] = useState(0)
  const [torchSupported, setTorchSupported] = useState(false)
  const [torchOn, setTorchOn] = useState(false)
  const [shutterFlash, setShutterFlash] = useState(false)
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null)
  const [photoError, setPhotoError] = useState('')
  const [processingPhoto, setProcessingPhoto] = useState(false)
  const [caption, setCaption] = useState('')
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(initialRecipe)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [recipeQuery, setRecipeQuery] = useState('')
  const deferredRecipeQuery = useDeferredValue(recipeQuery)
  const [sharePersonalNote, setSharePersonalNote] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [publishError, setPublishError] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const nativeCameraRef = useRef<HTMLInputElement>(null)
  const galleryInputRef = useRef<HTMLInputElement>(null)
  const processingSequence = useRef(0)
  const captionId = useId()
  const recipeSearchId = useId()
  const format = FORMATS[mode]
  const isStory = mode === 'story'

  useEffect(() => {
    processingSequence.current += 1
    if (!open) return
    setMode(kind)
    setStep('camera')
    setFacing('environment')
    setPhoto(null)
    setPhotoError('')
    setProcessingPhoto(false)
    setCaption('')
    setSelectedRecipe(initialRecipe)
    setPickerOpen(false)
    setRecipeQuery('')
    setSharePersonalNote(false)
    setPublishing(false)
    setPublishError('')
  }, [open, kind, initialRecipe])

  /* ---------- Appareil photo en direct ---------- */
  useEffect(() => {
    if (!open || step !== 'camera') return undefined
    let cancelled = false
    const media = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined
    if (!media?.getUserMedia || (typeof window !== 'undefined' && window.isSecureContext === false)) {
      setCameraState('unavailable')
      return undefined
    }
    setCameraState('starting')
    media.getUserMedia({ audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1920 } } })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        streamRef.current = stream
        const video = videoRef.current
        if (video) {
          video.srcObject = stream
          void video.play().catch(() => undefined)
        }
        const track = stream.getVideoTracks()[0]
        const capabilities = (track?.getCapabilities?.() ?? {}) as MediaTrackCapabilities & { torch?: boolean }
        setTorchSupported(Boolean(capabilities.torch))
        setTorchOn(false)
        setCameraState('ready')
      })
      .catch((error: unknown) => {
        if (cancelled) return
        const name = error instanceof DOMException ? error.name : ''
        setCameraState(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'unavailable')
      })
    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      if (videoRef.current) videoRef.current.srcObject = null
    }
  }, [open, step, facing, cameraAttempt])

  const closeCreator = useCallback(() => {
    if (publishing) return
    processingSequence.current += 1
    onClose()
  }, [onClose, publishing])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !pickerOpen) closeCreator()
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [closeCreator, open, pickerOpen])

  const acceptPhotoFile = async (file: File, target: SocialComposerKind = mode) => {
    const sequence = processingSequence.current + 1
    processingSequence.current = sequence
    setProcessingPhoto(true)
    setPhotoError('')
    setPublishError('')
    try {
      const prepared = await prepareStoryPhoto(file, FORMATS[target])
      if (processingSequence.current !== sequence) return
      setPhoto(prepared)
      setStep('edit')
    } catch (error) {
      if (processingSequence.current !== sequence) return
      setPhotoError(publishErrorMessage(error))
    } finally {
      if (processingSequence.current === sequence) setProcessingPhoto(false)
    }
  }

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (file) void acceptPhotoFile(file)
  }

  const capture = async () => {
    const video = videoRef.current
    if (cameraState !== 'ready' || !video || !video.videoWidth) {
      nativeCameraRef.current?.click()
      return
    }
    const ratio = format.ratioWidth / format.ratioHeight
    const sourceWidth = video.videoWidth
    const sourceHeight = video.videoHeight
    const cropWidth = sourceWidth / sourceHeight > ratio ? sourceHeight * ratio : sourceWidth
    const cropHeight = sourceWidth / sourceHeight > ratio ? sourceHeight : sourceWidth / ratio
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(cropWidth)
    canvas.height = Math.round(cropHeight)
    const context = canvas.getContext('2d')
    if (!context) {
      nativeCameraRef.current?.click()
      return
    }
    if (facing === 'user') {
      context.translate(canvas.width, 0)
      context.scale(-1, 1)
    }
    context.drawImage(video, (sourceWidth - cropWidth) / 2, (sourceHeight - cropHeight) / 2, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height)
    setShutterFlash(true)
    window.setTimeout(() => setShutterFlash(false), 180)
    try {
      const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92)
      await acceptPhotoFile(new File([blob], 'appareil-photo.jpg', { type: 'image/jpeg' }))
    } catch (error) {
      setPhotoError(publishErrorMessage(error))
    }
  }

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0]
    if (!track) return
    try {
      await track.applyConstraints({ advanced: [{ torch: !torchOn } as MediaTrackConstraintSet] })
      setTorchOn(!torchOn)
    } catch {
      setTorchSupported(false)
    }
  }

  const retake = () => {
    processingSequence.current += 1
    setPhoto(null)
    setPhotoError('')
    setPublishError('')
    setStep('camera')
  }

  /* ---------- Recette liée ---------- */
  const recipeCandidates = useMemo(() => {
    if (!open || !pickerOpen) return []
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
      .slice(0, 30)
  }, [deferredRecipeQuery, open, pickerOpen, recipes, user.favorites])

  const personalNote = selectedRecipe ? (user.recipeNotes[selectedRecipe.id] ?? '').trim() : ''

  const selectRecipe = (recipe: Recipe | null) => {
    setSelectedRecipe(recipe)
    setRecipeQuery('')
    setSharePersonalNote(false)
    setPickerOpen(false)
  }

  /* ---------- Publication ---------- */
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (processingPhoto || publishing || !photo) return
    setPublishing(true)
    setPublishError('')
    try {
      await onPublish({
        photoDataUrl: photo.dataUrl,
        caption: caption.trim(),
        ...(selectedRecipe ? {
          recipeId: selectedRecipe.id,
          recipeCountry: selectedRecipe.country,
          recipeTitle: selectedRecipe.title,
        } : {}),
        ...(isStory && sharePersonalNote && personalNote ? { sharedNote: personalNote, shareNoteConsent: true } : {}),
      }, mode)
    } catch (error) {
      setPublishError(publishErrorMessage(error))
    } finally {
      setPublishing(false)
    }
  }

  if (!open) return null
  const initial = user.name.trim().slice(0, 1).toUpperCase() || '?'
  const error = photoError || publishError
  const ratioStyle = { '--creator-ratio': `${format.ratioWidth} / ${format.ratioHeight}`, '--creator-ratio-value': String(format.ratioWidth / format.ratioHeight) } as CSSProperties

  return createPortal(
    <form
      className={`creator creator--${mode} creator--${step}`}
      role="dialog"
      aria-modal="true"
      aria-label={isStory ? 'Créer une story' : 'Nouvelle publication'}
      aria-busy={processingPhoto || publishing}
      onSubmit={submit}
      style={ratioStyle}
      data-social-story-composer
      data-creator-mode={mode}
      data-creator-step={step}
    >
      <input ref={nativeCameraRef} className="creator__file" type="file" accept="image/*" capture="environment" tabIndex={-1} aria-label="Prendre une photo avec l’appareil photo" onChange={handleFile} data-story-camera-input />
      <input ref={galleryInputRef} className="creator__file" type="file" accept="image/*" tabIndex={-1} aria-label="Choisir une photo dans la photothèque" onChange={handleFile} data-story-gallery-input />

      {error && <p className="creator__error" role="alert">{error}</p>}

      {step === 'camera' && (
        <>
          <div className="creator__viewfinder">
            <video ref={videoRef} className={facing === 'user' ? 'is-mirrored' : undefined} autoPlay playsInline muted aria-hidden="true" />
            {cameraState !== 'ready' && (
              <div className="creator__camera-message">
                {cameraState === 'starting' ? (
                  <p><LoaderCircle size={22} className="creator__spin" aria-hidden="true" /> Ouverture de l’appareil photo…</p>
                ) : (
                  <>
                    <Camera size={34} aria-hidden="true" />
                    <p>{cameraState === 'denied'
                      ? 'Autorisez l’accès à l’appareil photo dans les réglages du navigateur pour prendre une photo.'
                      : 'L’appareil photo intégré n’est pas disponible ici.'}</p>
                    <div className="creator__camera-actions">
                      <button type="button" onClick={() => nativeCameraRef.current?.click()}>Ouvrir l’appareil photo</button>
                      {cameraState === 'denied' && <button type="button" onClick={() => setCameraAttempt((value) => value + 1)}>Réessayer</button>}
                    </div>
                  </>
                )}
              </div>
            )}
            {shutterFlash && <span className="creator__shutter-flash" aria-hidden="true" />}
            <div className="creator__top">
              <button type="button" className="creator__round" aria-label="Fermer" onClick={closeCreator}><X size={26} aria-hidden="true" /></button>
              {torchSupported && (
                <button type="button" className="creator__round" aria-pressed={torchOn} aria-label={torchOn ? 'Éteindre le flash' : 'Allumer le flash'} onClick={() => void toggleTorch()}>
                  {torchOn ? <Zap size={24} aria-hidden="true" fill="currentColor" /> : <ZapOff size={24} aria-hidden="true" />}
                </button>
              )}
            </div>
            {selectedRecipe && (
              <div className="creator__recipe-pill" data-story-selected-recipe={selectedRecipe.id}>
                <CountryFlag country={selectedRecipe.country} decorative width={18} />
                <strong>{selectedRecipe.title}</strong>
              </div>
            )}
          </div>

          <div className="creator__controls">
            <button type="button" className="creator__gallery" aria-label="Ouvrir la photothèque" onClick={() => galleryInputRef.current?.click()} disabled={processingPhoto}>
              <Images size={24} aria-hidden="true" />
            </button>
            <button type="button" className="creator__shutter" aria-label={isStory ? 'Prendre la photo de la story' : 'Prendre la photo de la publication'} onClick={() => void capture()} disabled={processingPhoto} data-creator-shutter>
              {processingPhoto ? <LoaderCircle size={30} className="creator__spin" aria-hidden="true" /> : <span aria-hidden="true" />}
            </button>
            <button type="button" className="creator__flip" aria-label="Changer de caméra" onClick={() => setFacing((value) => (value === 'environment' ? 'user' : 'environment'))} disabled={cameraState !== 'ready' || processingPhoto}>
              <SwitchCamera size={26} aria-hidden="true" />
            </button>
          </div>

          <div className="creator__modes" role="tablist" aria-label="Type de contenu">
            <button type="button" role="tab" aria-selected={mode === 'post'} className={mode === 'post' ? 'is-active' : undefined} onClick={() => setMode('post')} data-creator-mode-post>Publication</button>
            <button type="button" role="tab" aria-selected={mode === 'story'} className={mode === 'story' ? 'is-active' : undefined} onClick={() => setMode('story')} data-creator-mode-story>Story</button>
          </div>
        </>
      )}

      {step === 'edit' && photo && isStory && (
        <>
          <div className="creator__viewfinder creator__viewfinder--photo">
            <figure className="creator__photo" data-story-photo-preview>
              <img src={photo.dataUrl} alt="Aperçu de votre story" />
            </figure>
            <div className="creator__top">
              <button type="button" className="creator__round" aria-label="Reprendre la photo" onClick={retake} disabled={publishing}><ChevronLeft size={28} aria-hidden="true" /></button>
              <button type="button" className="creator__tool" onClick={() => setPickerOpen(true)} disabled={publishing}>
                <BookOpen size={20} aria-hidden="true" /> {selectedRecipe ? 'Changer la recette' : 'Recette'}
              </button>
            </div>
            {selectedRecipe && (
              <button type="button" className="creator__sticker" onClick={() => setPickerOpen(true)} disabled={publishing} data-story-selected-recipe={selectedRecipe.id}>
                <CountryFlag country={selectedRecipe.country} decorative width={20} />
                <strong>{selectedRecipe.title}</strong>
              </button>
            )}
            <label className="creator__caption-overlay" htmlFor={captionId}>
              <span className="creator__sr">Légende</span>
              <textarea id={captionId} value={caption} rows={1} maxLength={format.captionMax} disabled={publishing} placeholder="Ajouter une légende…" onChange={(event) => setCaption(event.target.value)} data-story-caption />
            </label>
          </div>

          {selectedRecipe && personalNote && (
            <div className="creator__consent" data-story-note-consent>
              <label>
                <input type="checkbox" checked={sharePersonalNote} disabled={publishing} onChange={(event) => setSharePersonalNote(event.target.checked)} />
                <span>
                  <strong>Partager une copie de ma note</strong>
                  <small><LockKeyhole size={12} aria-hidden="true" /> Désactivé par défaut. Votre note originale reste privée.</small>
                </span>
              </label>
              {sharePersonalNote && <blockquote>{personalNote}</blockquote>}
            </div>
          )}

          <div className="creator__share-bar">
            <button type="submit" className="creator__share" disabled={publishing || processingPhoto}>
              <span className="creator__share-avatar" aria-hidden="true">{initial}</span>
              {publishing ? 'Partage…' : 'Votre story'}
              {publishing ? <LoaderCircle size={20} className="creator__spin" aria-hidden="true" /> : <ChevronRight size={22} aria-hidden="true" />}
            </button>
          </div>
        </>
      )}

      {step === 'edit' && photo && !isStory && (
        <>
          <header className="creator__header">
            <button type="button" className="creator__round" aria-label="Reprendre la photo" onClick={retake}><X size={26} aria-hidden="true" /></button>
            <h2>Nouvelle publication</h2>
            <button type="button" className="creator__next" onClick={() => setStep('details')}>Suivant</button>
          </header>
          <figure className="creator__post-preview" data-story-photo-preview>
            <img src={photo.dataUrl} alt="Aperçu de votre publication au format 4:5" />
          </figure>
          <div className="creator__post-sources">
            <strong>Récents</strong>
          </div>
          <div className="creator__post-grid">
            <button type="button" className="creator__post-tile is-selected" aria-label="Photo sélectionnée"><img src={photo.dataUrl} alt="" /></button>
            <button type="button" className="creator__post-tile" onClick={() => galleryInputRef.current?.click()}><Images size={26} aria-hidden="true" /><span>Photothèque</span></button>
            <button type="button" className="creator__post-tile" onClick={retake}><Camera size={26} aria-hidden="true" /><span>Appareil photo</span></button>
          </div>
        </>
      )}

      {step === 'details' && photo && !isStory && (
        <>
          <header className="creator__header">
            <button type="button" className="creator__round" aria-label="Retour" onClick={() => setStep('edit')} disabled={publishing}><ChevronLeft size={28} aria-hidden="true" /></button>
            <h2>Nouvelle publication</h2>
            <span className="creator__header-spacer" aria-hidden="true" />
          </header>
          <div className="creator__details">
            <div className="creator__details-caption">
              <img src={photo.dataUrl} alt="" data-story-photo-thumb />
              <label htmlFor={captionId} className="creator__sr">Légende</label>
              <textarea id={captionId} value={caption} rows={5} maxLength={format.captionMax} disabled={publishing} placeholder="Ajoutez une légende…" onChange={(event) => setCaption(event.target.value)} data-story-caption />
            </div>
            <button type="button" className="creator__row" onClick={() => setPickerOpen(true)} disabled={publishing}>
              <BookOpen size={22} aria-hidden="true" />
              <span>{selectedRecipe ? (
                <span data-story-selected-recipe={selectedRecipe.id}><small>Recette liée</small><strong>{selectedRecipe.title}</strong></span>
              ) : 'Lier une recette'}</span>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
          <div className="creator__share-bar">
            <button type="submit" className="creator__publish" disabled={publishing || processingPhoto}>
              {publishing ? <><LoaderCircle size={20} className="creator__spin" aria-hidden="true" /> Partage…</> : 'Partager'}
            </button>
          </div>
        </>
      )}

      {processingPhoto && step !== 'camera' && <p className="creator__busy" role="status"><LoaderCircle size={22} className="creator__spin" aria-hidden="true" /> Préparation de la photo…</p>}

      <SocialSheet open={pickerOpen} title="Lier une recette" tall onClose={() => setPickerOpen(false)}>
        <div className="creator-picker">
          <label className="search-field" htmlFor={recipeSearchId}>
            <Search size={18} aria-hidden="true" />
            <input id={recipeSearchId} value={recipeQuery} type="search" aria-label="Rechercher une recette ou un pays" placeholder="Rechercher une recette ou un pays…" autoComplete="off" onChange={(event) => setRecipeQuery(event.target.value)} data-story-recipe-search />
          </label>
          {selectedRecipe && <button type="button" className="creator-picker__remove" onClick={() => selectRecipe(null)}><Trash2 size={16} aria-hidden="true" /> Retirer la recette liée</button>}
          {recipeCandidates.length ? (
            <div className="picker-list">
              {recipeCandidates.map((recipe) => (
                <button key={recipe.id} type="button" onClick={() => selectRecipe(recipe)}>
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
        </div>
      </SocialSheet>
    </form>,
    document.body,
  )
}
