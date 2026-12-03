import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, Check, Eye, EyeOff, Heart, ShieldCheck, Sparkles } from 'lucide-react'
import { loginUser, registerUser } from '../lib/auth'
import type { PublicUser } from '../types'
import { BrandMark, WorldTableArtwork } from './BrandAssets'

interface AuthWelcomeProps {
  onAuthenticated: (user: PublicUser) => void
  onGuest: () => void
}

type AuthMode = 'intro' | 'register' | 'login'

export function AuthWelcome({ onAuthenticated, onGuest }: AuthWelcomeProps) {
  const [mode, setMode] = useState<AuthMode>('intro')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const user = mode === 'register'
        ? await registerUser(name, email, password)
        : await loginUser(email, password)
      onAuthenticated(user)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Une erreur est survenue.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="auth-story__inner">
          <div className="brand brand--welcome">
            <span className="brand-mark" aria-hidden="true"><BrandMark eager /></span>
            <span className="brand-copy"><strong>cuisine commune</strong><small>cuisines du monde</small></span>
          </div>
          <div className="auth-copy">
            <p className="eyebrow eyebrow--light">Douze cuisines, vraiment quotidiennes</p>
            <h1>Bien manger,<br /><em>toute la semaine.</em></h1>
            <p>9 600 recettes inspirées des tables japonaises, thaïlandaises, chinoises, sud-coréennes, algériennes, italiennes, indiennes, brésiliennes, russes, israéliennes, françaises et suisses, du petit-déjeuner au dessert — et un planning qui pense avec vous.</p>
          </div>
          <div className="auth-preview auth-preview--artwork" aria-hidden="true">
            <WorldTableArtwork decorative />
            <span className="auth-preview__label">Une table · douze cuisines · toute la semaine</span>
          </div>
          <div className="auth-features">
            <span><Check size={16} /> 9 600 recettes</span>
            <span><Check size={16} /> Planning intelligent</span>
            <span><Check size={16} /> Disponible hors ligne</span>
          </div>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-panel__inner">
          {mode === 'intro' ? (
            <>
              <div className="auth-mobile-brand brand">
                <span className="brand-mark" aria-hidden="true"><BrandMark eager /></span>
                <span className="brand-copy"><strong>cuisine commune</strong><small>cuisines du monde</small></span>
              </div>
              <div className="auth-heading">
                <p className="eyebrow">Votre cuisine, organisée</p>
                <h2>Que souhaitez-vous cuisiner cette semaine&nbsp;?</h2>
                <p>Créez un compte pour retrouver vos favoris et vos semaines sur tous vos appareils.</p>
              </div>
              <div className="auth-benefits">
                <div><span><CalendarDays size={20} /></span><div><strong>35 créneaux en un geste</strong><small>Un planning varié que vous pouvez ajuster.</small></div></div>
                <div><span><Heart size={20} /></span><div><strong>Vos recettes à vous</strong><small>Favoris, exclusions et taille du foyer.</small></div></div>
                <div><span><Sparkles size={20} /></span><div><strong>Du choix, sans fatigue</strong><small>Matin, midi, goûter, soir et dessert.</small></div></div>
              </div>
              <button className="button button--primary button--large" type="button" onClick={() => setMode('register')}>
                Créer mon compte <ArrowRight size={19} />
              </button>
              <button className="button button--secondary button--large" type="button" onClick={() => setMode('login')}>
                J’ai déjà un compte
              </button>
              <button className="text-button auth-guest" type="button" onClick={onGuest}>Explorer sans compte</button>
              <p className="auth-local-note"><ShieldCheck size={15} /> Compte sécurisé et synchronisé avec votre espace Cuisine Commune.</p>
            </>
          ) : (
            <>
              <button className="text-button auth-back" type="button" onClick={() => { setMode('intro'); setError('') }}><ArrowLeft size={16} /> Retour</button>
              <div className="auth-heading">
                <p className="eyebrow">{mode === 'register' ? 'Bienvenue chez Cuisine Commune' : 'Heureux de vous revoir'}</p>
                <h2>{mode === 'register' ? 'Créez votre profil' : 'Connectez-vous'}</h2>
                <p>{mode === 'register' ? 'Quelques secondes, puis votre première semaine est prête.' : 'Retrouvez vos favoris et votre planning.'}</p>
              </div>
              <form className="auth-form" onSubmit={submit}>
                {mode === 'register' && (
                  <label>
                    <span>Nom du profil</span>
                    <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="Ex. Louis" required />
                  </label>
                )}
                <label>
                  <span>Adresse e-mail</span>
                  <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="email" placeholder="vous@exemple.fr" required />
                </label>
                <label>
                  <span>Mot de passe</span>
                  <span className="password-field">
                    <input
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      placeholder={mode === 'register' ? '8 caractères minimum' : 'Votre mot de passe'}
                      minLength={8}
                      required
                    />
                    <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </span>
                </label>
                {error && <p className="form-error" role="alert">{error}</p>}
                <button className="button button--primary button--large" type="submit" disabled={busy}>
                  {busy ? 'Patientez…' : mode === 'register' ? 'Créer mon compte' : 'Me connecter'}
                  {!busy && <ArrowRight size={19} />}
                </button>
              </form>
              <p className="auth-switch">
                {mode === 'register' ? 'Déjà un compte ?' : 'Pas encore de compte ?'}{' '}
                <button className="text-button" type="button" onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setError('') }}>
                  {mode === 'register' ? 'Se connecter' : 'Créer un compte'}
                </button>
              </p>
              <p className="auth-local-note"><ShieldCheck size={15} /> Mot de passe protégé côté serveur, synchronisation chiffrée en HTTPS et mode hors ligne.</p>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
