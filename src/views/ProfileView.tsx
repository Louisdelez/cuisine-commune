import { useEffect, useState } from 'react'
import { Bell, Check, ChevronLeft, ChevronRight, Database, Download, Globe2, LoaderCircle, LogOut, Palette, Plus, RefreshCw, Save, ShieldAlert, ShieldCheck, Smartphone, Trash2, UserRound, UsersRound, WifiOff } from 'lucide-react'
import { exportUserData } from '../lib/auth'
import { isIOSDevice, isStandaloneMode } from '../lib/platform'
import type { PublicUser, Recipe, UserPreferences } from '../types'
import { SocialHost, type SocialCreateKind, type SocialProfileRef } from '../components/SocialHost'
import { SocialProfileScreen } from '../components/SocialProfileScreen'
import type { SocialPost } from '../lib/socialApi'
import type { SocialStory } from '../lib/socialStories'
import { useSocialInteractions, type SocialInteractions } from '../lib/useSocialInteractions'
import { MeshiSelectField } from '../components/MeshiSelectField'
import { Modal } from '../components/Modal'
import { ModerationPanel } from '../components/ModerationPanel'

interface ProfileSettingsProps {
  user: PublicUser
  syncStatus?: 'local' | 'syncing' | 'synced' | 'pending' | 'offline' | 'error'
  pendingSyncCount?: number
  onPreferences: (preferences: UserPreferences) => void
  onExit: () => void
  onDelete: (password: string) => Promise<void>
  canInstall: boolean
  onInstall: () => void
  onToast: (message: string) => void
  onBack?: () => void
}

export interface ProfileViewProps extends Omit<ProfileSettingsProps, 'onBack'> {
  recipes?: Recipe[]
  stories?: SocialStory[]
  communityAuthorId?: string | null
  interactions?: SocialInteractions
  onCreate?: (kind: SocialCreateKind) => void
  onDeleteStory?: (story: SocialStory) => void
  onDeletePost?: (post: SocialPost) => void
  onOpenRecipe?: (recipe: Recipe, story?: SocialStory) => void
  onFavorite?: (recipeId: string) => void
  onRepost?: (recipe: Recipe) => void
}

const noop = () => undefined

/**
 * Profil façon réseau photo : en-tête, compteurs, grille de publications et enregistrements.
 * Le menu ☰ ouvre « Paramètres et activité » (foyer, allergènes, application, données, compte).
 */
export function ProfileView(props: ProfileViewProps) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const fallback = useSocialInteractions(null, false, props.onToast)
  const interactions = props.interactions ?? fallback
  const { user } = props
  const own = props.communityAuthorId ?? user.id

  useEffect(() => { window.scrollTo({ top: 0 }) }, [settingsOpen])

  if (settingsOpen) return <ProfileSettings {...props} onBack={() => setSettingsOpen(false)} />

  const renderProfile = (ref: SocialProfileRef, onBack: () => void) => (
    <SocialProfileScreen profile={ref} isOwn={ref.target === `user:${own}`} onBack={onBack} />
  )

  return (
    <SocialHost
      user={user}
      recipes={props.recipes ?? []}
      stories={props.stories ?? []}
      ownAuthorId={props.communityAuthorId}
      interactions={interactions}
      onCreate={props.onCreate ?? noop}
      onDeleteStory={props.onDeleteStory ?? noop}
      onDeletePost={props.onDeletePost}
      onOpenRecipe={props.onOpenRecipe ?? noop}
      onFavorite={props.onFavorite ?? noop}
      onRepost={props.onRepost}
      onToast={props.onToast}
      renderProfile={renderProfile}
    >
      <div className="view social-view social-view--feed profile-view--ig">
        <SocialProfileScreen profile={{ target: `user:${own}`, name: user.name }} isOwn onOpenSettings={() => setSettingsOpen(true)} />
        {user.id === 'guest' && (
          <section className="ig-profile__guest">
            <strong>Créez votre compte</strong>
            <p>Publiez vos plats, suivez d’autres comptes et retrouvez votre compte sur tous vos appareils. Les favoris et le planning du mode découverte restent dans ce navigateur.</p>
            <button type="button" className="ig-profile__button ig-profile__button--primary" onClick={props.onExit}>Créer un compte</button>
          </section>
        )}
      </div>
    </SocialHost>
  )
}

function syncBadge(status: NonNullable<ProfileViewProps['syncStatus']>, pending: number) {
  if (status === 'local') return { icon: <ShieldCheck size={15} aria-hidden="true" />, label: 'Local' }
  if (status === 'offline') return { icon: <WifiOff size={15} aria-hidden="true" />, label: pending > 0 ? `Hors ligne · ${pending} en attente` : 'Hors ligne' }
  if (status === 'error') return { icon: <RefreshCw size={15} aria-hidden="true" />, label: pending > 0 ? `Synchronisation à réessayer · ${pending} en attente` : 'Synchronisation à réessayer' }
  if (status === 'pending') return { icon: <RefreshCw size={15} aria-hidden="true" />, label: `${pending} ${pending > 1 ? 'modifications' : 'modification'} à synchroniser` }
  if (status === 'syncing') return { icon: <LoaderCircle size={15} aria-hidden="true" />, label: 'Synchronisation…' }
  return { icon: <ShieldCheck size={15} aria-hidden="true" />, label: 'Synchronisé' }
}

const allergens = [
  'Gluten',
  'Œuf',
  'Lait',
  'Soja',
  'Poisson',
  'Crustacés',
  'Mollusques',
  'Arachides',
  'Fruits à coque',
  'Sésame',
  'Moutarde',
  'Céleri',
]

const householdOptions = [1, 2, 3, 4, 5, 6, 7, 8].map((value) => ({
  value: String(value),
  label: `${value} ${value > 1 ? 'personnes' : 'personne'}`,
}))

const maxTimeOptions = [
  { value: '20', label: '20 minutes' },
  { value: '30', label: '30 minutes' },
  { value: '45', label: '45 minutes' },
  { value: '60', label: '60 minutes' },
  { value: '90', label: 'Sans contrainte' },
]

const dietOptions = ['Tous', 'Végétarien', 'Végétalien', 'Pescétarien'].map((value) => ({ value, label: value }))
const budgetOptions = ['Tous', 'Petit', 'Moyen', 'Généreux'].map((value) => ({ value, label: value }))
const varietyOptions = ['Douce', 'Équilibrée', 'Maximale'].map((value) => ({ value, label: value }))

function ProfileSettings({ user, syncStatus, pendingSyncCount = 0, onPreferences, onExit, onDelete, canInstall, onInstall, onToast, onBack }: ProfileSettingsProps) {
  const [preferences, setPreferences] = useState(user.preferences)
  const [deleting, setDeleting] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const isGuest = user.id === 'guest'
  const standalone = isStandaloneMode()
  const isiOS = isIOSDevice()
  const effectiveSyncStatus = syncStatus ?? (isGuest ? 'local' : 'synced')
  const badge = syncBadge(effectiveSyncStatus, pendingSyncCount)

  useEffect(() => setPreferences(user.preferences), [user.preferences])

  const save = () => {
    onPreferences(preferences)
    onToast('Préférences enregistrées')
  }

  const toggleAllergen = (allergen: string) => setPreferences((current) => ({
    ...current,
    excludedAllergens: current.excludedAllergens.includes(allergen)
      ? current.excludedAllergens.filter((value) => value !== allergen)
      : [...current.excludedAllergens, allergen],
  }))

  const exportData = () => {
    const blob = new Blob([exportUserData(user)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `cuisine-commune-${user.name.toLowerCase().replace(/\s+/g, '-')}.json`
    anchor.hidden = true
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
    onToast('Export Cuisine Commune téléchargé')
  }

  const closeDelete = () => {
    if (deleting) return
    setDeleteOpen(false)
    setDeletePassword('')
    setDeleteError('')
  }

  const confirmDelete = async () => {
    if (!deletePassword) return
    setDeleteError('')
    setDeleting(true)
    try {
      await onDelete(deletePassword)
      closeDelete()
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Suppression impossible. Réessayez.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="view profile-view" data-profile-settings-page>
      <header className="profile-settings-bar">
        <button type="button" className="profile-settings-bar__back" aria-label="Retour au profil" onClick={onBack}><ChevronLeft size={28} aria-hidden="true" /></button>
        <h1>Paramètres et activité</h1>
      </header>
      <header className="page-intro profile-intro">
        <div><p className="eyebrow">Votre espace</p><h2 className="profile-intro__title">Profil & préférences<span className="title-dot">.</span></h2><p>Adaptez Cuisine Commune à votre foyer et à vos habitudes.</p></div>
      </header>

      <section className="profile-card profile-identity">
        <div className="profile-avatar">{user.name.slice(0, 1).toUpperCase()}</div>
        <div><small>{isGuest ? 'Mode découverte' : 'Compte Cuisine Commune'}</small><h2>{user.name}</h2><p>{isGuest ? 'Vos choix sont enregistrés dans ce navigateur.' : user.email}</p></div>
        <span className={`local-badge local-badge--${effectiveSyncStatus}`} role="status">{badge.icon} {badge.label}</span>
      </section>

      {isGuest && (
        <section className="guest-upgrade">
          <div><span><UserRound size={22} /></span><div><p className="eyebrow">Mode découverte</p><h2>Créez votre compte</h2><p>Vos choix actuels restent dans ce navigateur : un nouveau compte repart de zéro, puis vous suit sur tous vos appareils.</p></div></div>
          <button className="button button--primary" type="button" onClick={onExit}>Créer un compte</button>
        </section>
      )}

      <div className="profile-layout">
        <div>
          {!isGuest && <ModerationPanel user={user} onToast={onToast} />}
          <section className="profile-section">
            <div className="profile-section__heading"><span><UsersRound size={20} /></span><div><p className="eyebrow">Personnalisation</p><h2>Votre foyer</h2></div></div>
            <div className="settings-grid settings-grid--profile">
              <MeshiSelectField name="profile-household" label="Nombre de personnes" value={String(preferences.householdSize)} options={householdOptions} onChange={(value) => setPreferences({ ...preferences, householdSize: Number(value) })} portal />
              <MeshiSelectField name="profile-max-time" label="Temps maximum habituel" value={String(preferences.maxMinutes)} options={maxTimeOptions} onChange={(value) => setPreferences({ ...preferences, maxMinutes: Number(value) })} portal />
              <MeshiSelectField name="profile-diet" label="Alimentation" value={preferences.diet} options={dietOptions} onChange={(value) => setPreferences({ ...preferences, diet: value as UserPreferences['diet'] })} portal />
              <MeshiSelectField name="profile-budget" label="Budget" value={preferences.budget} options={budgetOptions} onChange={(value) => setPreferences({ ...preferences, budget: value as UserPreferences['budget'] })} portal />
              <MeshiSelectField name="profile-variety" label="Variété du planning" value={preferences.variety} options={varietyOptions} onChange={(value) => setPreferences({ ...preferences, variety: value as UserPreferences['variety'] })} portal />
            </div>
          </section>

          <section className="profile-section">
            <div className="profile-section__heading"><span aria-hidden="true"><ShieldAlert size={20} /></span><div><p className="eyebrow">Sécurité alimentaire</p><h2>Allergènes à exclure</h2></div></div>
            <p className="settings-help">Ils seront écartés des suggestions automatiques. Vérifiez toujours l’étiquette des produits utilisés.</p>
            <div className="allergen-grid">{allergens.map((allergen) => <button key={allergen} type="button" className={preferences.excludedAllergens.includes(allergen) ? 'is-active' : ''} onClick={() => toggleAllergen(allergen)} aria-pressed={preferences.excludedAllergens.includes(allergen)}><span aria-hidden="true">{preferences.excludedAllergens.includes(allergen) ? <Check size={14} /> : <Plus size={14} />}</span>{allergen}</button>)}</div>
            <label className="excluded-field"><span>Autres ingrédients à éviter <small>(séparés par des virgules)</small></span><input value={preferences.excludedIngredients.join(', ')} onChange={(event) => setPreferences({ ...preferences, excludedIngredients: event.target.value.split(',').map((value) => value.trim()).filter(Boolean) })} placeholder="Ex. champignons, aubergine" /></label>
          </section>

          <button className="button button--primary save-preferences" type="button" onClick={save}><Save size={18} /> Enregistrer mes préférences</button>
        </div>

        <aside className="profile-sidebar">
          <section className="profile-menu-card">
            <h3>Application</h3>
            <button type="button" disabled><span><Palette size={18} /></span><div><strong>Apparence</strong><small>Suit le thème du téléphone</small></div><ChevronRight size={17} /></button>
            <button type="button" disabled><span><Bell size={18} /></span><div><strong>Rappels repas</strong><small>Bientôt disponible</small></div><ChevronRight size={17} /></button>
            <button type="button" onClick={onInstall} disabled={standalone || (!canInstall && !isiOS)}><span><Smartphone size={18} /></span><div><strong>{standalone ? 'Application installée' : 'Installer Cuisine Commune'}</strong><small>{standalone ? 'Mode application actif' : isiOS && !canInstall ? 'Partager, puis « Sur l’écran d’accueil »' : 'iOS et Android'}</small></div><ChevronRight size={17} /></button>
          </section>
          <section className="profile-menu-card">
            <h3>Vos données</h3>
            <button type="button" onClick={exportData}><span><Download size={18} /></span><div><strong>Exporter mes données</strong><small>Planning et favoris en JSON</small></div><ChevronRight size={17} /></button>
            <div className="data-summary"><Database size={17} /><span><strong>{user.favorites.length}</strong> favoris · <strong>{Object.keys(user.plans).length}</strong> semaines</span></div>
          </section>
          <section className="source-card source-card--global" data-country-mark="10">
            <p className="eyebrow">Notre approche</p><h3>Vingt-neuf cuisines, un seul profil</h3><p>Vos contraintes, votre foyer et vos habitudes personnalisent les recommandations dans tout le catalogue, quel que soit le pays.</p>
            <button className="text-button" type="button" onClick={() => onToast('Les sources culturelles et photo sont indiquées sur chaque fiche recette')}><Globe2 size={15} /> Sources indiquées sur chaque recette</button>
          </section>
          <div className="profile-session-actions">
            <button className="button button--secondary" type="button" onClick={onExit}><LogOut size={17} /> {isGuest ? 'Quitter le mode découverte' : 'Se déconnecter'}</button>
            {!isGuest && <button className="danger-button" type="button" disabled={deleting} onClick={() => setDeleteOpen(true)}><Trash2 size={16} /> Supprimer ce compte</button>}
          </div>
        </aside>
      </div>
      <Modal open={deleteOpen} onClose={closeDelete} eyebrow="Action irréversible" title="Supprimer votre compte">
        <form className="auth-form" onSubmit={(event) => { event.preventDefault(); void confirmDelete() }}>
          <p>Votre compte et vos données synchronisées seront supprimés. Le catalogue public et l’application ne sont pas concernés.</p>
          <label>
            <span>Mot de passe actuel</span>
            <input
              type="password"
              autoComplete="current-password"
              value={deletePassword}
              onChange={(event) => { setDeletePassword(event.target.value); setDeleteError('') }}
              aria-invalid={deleteError ? 'true' : undefined}
              aria-describedby={deleteError ? 'delete-account-error' : undefined}
              required
            />
          </label>
          {deleteError && <p className="form-error" id="delete-account-error" role="alert">{deleteError}</p>}
          <button className="danger-button" type="submit" disabled={deleting || !deletePassword}>
            <Trash2 size={16} aria-hidden="true" /> {deleting ? 'Suppression…' : 'Supprimer définitivement le compte'}
          </button>
        </form>
      </Modal>
    </div>
  )
}
