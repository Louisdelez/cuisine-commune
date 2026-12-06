import { useCallback, useEffect, useState } from 'react'
import { Flag, LoaderCircle } from 'lucide-react'
import {
  decideModerationReport,
  fetchModerationReports,
  fetchModerationStatus,
  socialReportReasons,
  type SocialModerationReport,
} from '../lib/socialApi'
import type { PublicUser } from '../types'

const kindLabels: Record<SocialModerationReport['kind'], string> = {
  post: 'Publication',
  comment: 'Commentaire',
  story: 'Story',
  user: 'Compte',
}
const reasonLabels = new Map(socialReportReasons.map((reason) => [reason.value, reason.label]))

/**
 * Signalements à traiter, visibles seulement par le compte administrateur
 * (désigné par la configuration du serveur). « Retirer » efface le contenu
 * pour tout le monde ; « Garder » le laisse en ligne. Chaque décision est
 * inscrite dans le journal de modération du serveur.
 */
export function ModerationPanel({ user, onToast }: { user: PublicUser; onToast: (message: string) => void }) {
  const [admin, setAdmin] = useState(false)
  const [reports, setReports] = useState<SocialModerationReport[] | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const account = { id: user.id, name: user.name }

  const load = useCallback(async () => {
    try {
      setReports(await fetchModerationReports({ id: user.id, name: user.name }))
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Signalements indisponibles')
    }
  }, [onToast, user.id, user.name])

  useEffect(() => {
    if (user.id === 'guest' || !navigator.onLine) return undefined
    let cancelled = false
    fetchModerationStatus({ id: user.id, name: user.name })
      .then((isAdmin) => {
        if (cancelled || !isAdmin) return
        setAdmin(true)
        void load()
      })
      .catch(() => undefined)
    return () => { cancelled = true }
  }, [load, user.id, user.name])

  if (!admin) return null

  const decide = async (report: SocialModerationReport, action: 'retirer' | 'garder') => {
    if (action === 'retirer' && !window.confirm('Retirer ce contenu pour tout le monde ? Cette action est définitive.')) return
    setBusy(report.target)
    try {
      await decideModerationReport(account, report.target, action)
      setReports((current) => (current ?? []).filter((entry) => entry.target !== report.target))
      onToast(action === 'retirer' ? 'Contenu retiré' : 'Contenu gardé')
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Décision impossible pour le moment')
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="profile-section moderation" data-moderation>
      <div className="profile-section__heading">
        <span aria-hidden="true"><Flag size={20} /></span>
        <div><p className="eyebrow">Administrateur</p><h2>Signalements</h2></div>
      </div>
      {reports === null && <p className="settings-help"><LoaderCircle size={16} className="creator__spin" aria-hidden="true" /> Chargement…</p>}
      {reports?.length === 0 && <p className="settings-help">Aucun signalement à traiter.</p>}
      <ul className="moderation__list">
        {reports?.map((report) => (
          <li key={report.target} className="moderation__item" data-moderation-report={report.target}>
            {report.preview?.photoUrl && <img className="moderation__photo" src={report.preview.photoUrl} alt="" loading="lazy" />}
            <div className="moderation__body">
              <p className="moderation__meta">
                <strong>{kindLabels[report.kind]}</strong> de {report.preview?.authorName ?? 'contenu disparu'}
                {' · '}{report.reports} signalement{report.reports > 1 ? 's' : ''}
              </p>
              {report.preview?.text && <p className="moderation__text">{report.preview.text}</p>}
              <p className="moderation__reasons">{report.reasons.map((reason) => reasonLabels.get(reason) ?? reason).join(' · ')}</p>
              {report.details && <p className="moderation__details">« {report.details} »</p>}
              <div className="moderation__actions">
                {report.kind !== 'user' && (
                  <button type="button" className="button button--danger" disabled={busy === report.target} onClick={() => void decide(report, 'retirer')}>Retirer</button>
                )}
                <button type="button" className="button" disabled={busy === report.target} onClick={() => void decide(report, 'garder')}>Garder</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
