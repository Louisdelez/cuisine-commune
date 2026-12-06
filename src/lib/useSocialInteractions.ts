import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PublicUser } from '../types'
import {
  fetchReportedTargets,
  fetchSocialEngagement,
  fetchSocialFollowing,
  reportSocialContent,
  setSocialFollow,
  setSocialLike,
  type SocialContentTarget,
  type SocialEngagement,
  type SocialFollowTarget,
  type SocialReportReason,
  type SocialReportTarget,
} from './socialApi'

export interface SocialInteractions {
  /** Les interactions demandent un compte connecté et le serveur communautaire. */
  enabled: boolean
  engagement: Record<string, SocialEngagement>
  following: ReadonlySet<string>
  ensureEngagement: (targets: SocialContentTarget[]) => void
  refreshEngagement: (targets: SocialContentTarget[]) => void
  toggleLike: (target: SocialContentTarget, force?: boolean) => void
  toggleFollow: (target: SocialFollowTarget) => void
  adjustComments: (target: SocialContentTarget, delta: number) => void
  followerDelta: Record<string, number>
  /** Contenus et comptes signalés par ce compte : masqués aussitôt pour lui. */
  reported: ReadonlySet<string>
  report: (target: SocialReportTarget, reason: SocialReportReason, details?: string) => Promise<boolean>
}

const EMPTY: SocialEngagement = { likes: 0, comments: 0, liked: false, likedBy: null }

export function emptyEngagement(): SocialEngagement {
  return { ...EMPTY }
}

/**
 * J’aime, compteurs et abonnements réels du Social (partagés par tous les comptes),
 * avec mises à jour optimistes et retour arrière en cas d’échec.
 */
export function useSocialInteractions(user: PublicUser | null, serverAvailable: boolean, onError: (message: string) => void): SocialInteractions {
  const enabled = Boolean(user && user.id !== 'guest' && serverAvailable)
  const [engagement, setEngagement] = useState<Record<string, SocialEngagement>>({})
  const [following, setFollowing] = useState<Set<string>>(() => new Set())
  const [followerDelta, setFollowerDelta] = useState<Record<string, number>>({})
  const [reported, setReported] = useState<Set<string>>(() => new Set())
  const requested = useRef(new Set<string>())
  const pending = useRef(new Set<string>())
  const flushTimer = useRef<number | null>(null)
  const userRef = useRef(user)
  userRef.current = user
  const engagementRef = useRef(engagement)
  engagementRef.current = engagement

  useEffect(() => {
    requested.current.clear()
    setEngagement({})
    setFollowerDelta({})
    if (!user || user.id === 'guest' || !serverAvailable) {
      setFollowing(new Set())
      setReported(new Set())
      return
    }
    let cancelled = false
    fetchSocialFollowing({ id: user.id, name: user.name })
      .then((targets) => { if (!cancelled) setFollowing(new Set(targets)) })
      .catch(() => undefined)
    fetchReportedTargets({ id: user.id, name: user.name })
      .then((targets) => { if (!cancelled) setReported((current) => new Set([...current, ...targets])) })
      .catch(() => undefined)
    return () => { cancelled = true }
  }, [serverAvailable, user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const flush = useCallback(() => {
    flushTimer.current = null
    const batch = [...pending.current]
    pending.current.clear()
    for (let index = 0; index < batch.length; index += 60) {
      const chunk = batch.slice(index, index + 60) as SocialContentTarget[]
      fetchSocialEngagement(chunk)
        .then((result) => setEngagement((current) => ({ ...current, ...result })))
        .catch(() => { chunk.forEach((target) => requested.current.delete(target)) })
    }
  }, [])

  const queue = useCallback((targets: SocialContentTarget[], force: boolean) => {
    if (!serverAvailable) return
    for (const target of targets) {
      if (!force && requested.current.has(target)) continue
      requested.current.add(target)
      pending.current.add(target)
    }
    if (pending.current.size && flushTimer.current === null) flushTimer.current = window.setTimeout(flush, 60)
  }, [flush, serverAvailable])

  const ensureEngagement = useCallback((targets: SocialContentTarget[]) => queue(targets, false), [queue])
  const refreshEngagement = useCallback((targets: SocialContentTarget[]) => queue(targets, true), [queue])

  const toggleLike = useCallback((target: SocialContentTarget, force?: boolean) => {
    const current = userRef.current
    if (!current || current.id === 'guest') return onError('Connectez-vous pour aimer une publication')
    if (!serverAvailable) return onError('Le serveur communautaire est indisponible pour le moment')
    const nextLiked = force ?? !(engagementRef.current[target]?.liked ?? false)
    if ((engagementRef.current[target]?.liked ?? false) === nextLiked) return undefined
    setEngagement((state) => {
      const before = state[target] ?? EMPTY
      return { ...state, [target]: { ...before, liked: nextLiked, likes: Math.max(0, before.likes + (nextLiked ? 1 : -1)) } }
    })
    setSocialLike({ id: current.id, name: current.name }, target, nextLiked)
      .then((result) => setEngagement((state) => ({ ...state, [target]: { ...(state[target] ?? EMPTY), ...result } })))
      .catch((error: unknown) => {
        setEngagement((state) => {
          const before = state[target] ?? EMPTY
          return { ...state, [target]: { ...before, liked: !nextLiked, likes: Math.max(0, before.likes + (nextLiked ? -1 : 1)) } }
        })
        onError(error instanceof Error ? error.message : 'J’aime impossible pour le moment')
      })
    return undefined
  }, [onError, serverAvailable])

  const toggleFollow = useCallback((target: SocialFollowTarget) => {
    const current = userRef.current
    if (!current || current.id === 'guest') return onError('Connectez-vous pour suivre un compte')
    if (!serverAvailable) return onError('Le serveur communautaire est indisponible pour le moment')
    const next = !following.has(target)
    setFollowing((state) => {
      const copy = new Set(state)
      if (next) copy.add(target)
      else copy.delete(target)
      return copy
    })
    setFollowerDelta((state) => ({ ...state, [target]: (state[target] ?? 0) + (next ? 1 : -1) }))
    setSocialFollow({ id: current.id, name: current.name }, target, next).catch((error: unknown) => {
      setFollowing((state) => {
        const copy = new Set(state)
        if (next) copy.delete(target)
        else copy.add(target)
        return copy
      })
      setFollowerDelta((state) => ({ ...state, [target]: (state[target] ?? 0) + (next ? -1 : 1) }))
      onError(error instanceof Error ? error.message : 'Abonnement impossible pour le moment')
    })
  }, [following, onError, serverAvailable])

  const adjustComments = useCallback((target: SocialContentTarget, delta: number) => {
    setEngagement((state) => {
      const before = state[target] ?? EMPTY
      return { ...state, [target]: { ...before, comments: Math.max(0, before.comments + delta) } }
    })
  }, [])

  const report = useCallback(async (target: SocialReportTarget, reason: SocialReportReason, details?: string) => {
    const current = userRef.current
    if (!current || current.id === 'guest') { onError('Connectez-vous pour signaler un contenu'); return false }
    if (!serverAvailable) { onError('Le serveur communautaire est indisponible pour le moment'); return false }
    setReported((state) => new Set(state).add(target))
    try {
      await reportSocialContent({ id: current.id, name: current.name }, target, reason, details)
      return true
    } catch (error) {
      // « Ce contenu n’existe plus » : il reste masqué ; sinon on le réaffiche.
      if (!(error instanceof Error && /n’existe plus/.test(error.message))) {
        setReported((state) => { const copy = new Set(state); copy.delete(target); return copy })
      }
      onError(error instanceof Error ? error.message : 'Signalement impossible pour le moment')
      return false
    }
  }, [onError, serverAvailable])

  return useMemo(() => ({
    enabled, engagement, following, ensureEngagement, refreshEngagement, toggleLike, toggleFollow, adjustComments, followerDelta, reported, report,
  }), [adjustComments, enabled, engagement, ensureEngagement, followerDelta, following, refreshEngagement, report, reported, toggleFollow, toggleLike])
}
