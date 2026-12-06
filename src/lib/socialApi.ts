import type { CountryCode, PublicUser } from '../types'
import { csrfHeader, hasRemoteSession, restoreRemoteSession } from './accountApi'
import type { SocialStory } from './socialStories'

export interface PublishSocialStoryInput {
  photoDataUrl: string
  caption: string
  recipeId?: string
  recipeCountry?: CountryCode
  recipeTitle?: string
  sharedNote?: string
  shareNoteConsent?: boolean
}

/** Publication persistante d’un compte (photo 4:5, légende, recette facultative). */
export interface SocialPost {
  id: string
  authorId: string
  authorName: string
  photoUrl: string
  caption: string
  recipeId?: string
  recipeCountry?: CountryCode
  recipeTitle?: string
  createdAt: string
}

export interface PublishSocialPostInput {
  photoDataUrl: string
  caption: string
  recipeId?: string
  recipeCountry?: CountryCode
  recipeTitle?: string
}

export interface SocialSession {
  author: { id: string; name: string }
}

interface ApiErrorPayload { error?: string }

async function apiFetch(pathname: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 30_000)
  const relayAbort = () => controller.abort(init?.signal?.reason)
  init?.signal?.addEventListener('abort', relayAbort, { once: true })
  try {
    return await fetch(pathname, { credentials: 'same-origin', ...init, signal: controller.signal })
  } catch {
    throw new Error('Serveur indisponible. Vérifiez votre connexion.')
  } finally {
    window.clearTimeout(timeout)
    init?.signal?.removeEventListener('abort', relayAbort)
  }
}

async function readApiResponse<T>(response: Response): Promise<T> {
  let payload: T & ApiErrorPayload
  try { payload = await response.json() as T & ApiErrorPayload } catch {
    throw new Error(response.ok ? 'Réponse invalide du serveur.' : 'Serveur indisponible.')
  }
  if (!response.ok) throw new Error(payload.error || `Erreur du serveur (${response.status}).`)
  return payload
}

export async function ensureSocialSession(user: Pick<PublicUser, 'id' | 'name'>): Promise<SocialSession> {
  if (user.id === 'guest') throw new Error('Connectez-vous pour publier une story.')
  // Validate the HttpOnly cookie immediately before a social mutation. A
  // cached JS context alone cannot prove that the server session still lives.
  const restored = await restoreRemoteSession()
  if (!restored || restored.id !== user.id || !hasRemoteSession(user.id)) throw new Error('Votre session a expiré. Reconnectez-vous.')
  return { author: { id: user.id, name: user.name } }
}

export async function fetchSocialStories(): Promise<SocialStory[]> {
  const response = await apiFetch('/api/social/stories', { headers: { Accept: 'application/json' } })
  const payload = await readApiResponse<{ stories: SocialStory[] }>(response)
  return payload.stories
}

export async function publishSocialStory(user: Pick<PublicUser, 'id' | 'name'>, input: PublishSocialStoryInput): Promise<SocialStory> {
  await ensureSocialSession(user)
  const response = await apiFetch('/api/social/stories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...csrfHeader() },
    body: JSON.stringify(input),
  })
  return (await readApiResponse<{ story: SocialStory }>(response)).story
}

export async function removeSocialStory(user: Pick<PublicUser, 'id' | 'name'>, storyId: string): Promise<void> {
  await ensureSocialSession(user)
  const response = await apiFetch(`/api/social/stories/${encodeURIComponent(storyId)}`, {
    method: 'DELETE', headers: csrfHeader(),
  })
  if (response.status === 204) return
  await readApiResponse<ApiErrorPayload>(response)
}

export async function fetchSocialPosts(before?: string, limit = 20): Promise<{ posts: SocialPost[]; hasMore: boolean }> {
  const query = new URLSearchParams({ limit: String(limit), ...(before ? { before } : {}) })
  const response = await apiFetch(`/api/social/posts?${query}`, { headers: { Accept: 'application/json' } })
  return readApiResponse<{ posts: SocialPost[]; hasMore: boolean }>(response)
}

export async function publishSocialPost(user: Pick<PublicUser, 'id' | 'name'>, input: PublishSocialPostInput): Promise<SocialPost> {
  await ensureSocialSession(user)
  const response = await apiFetch('/api/social/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...csrfHeader() },
    body: JSON.stringify(input),
  })
  return (await readApiResponse<{ post: SocialPost }>(response)).post
}

export async function removeSocialPost(user: Pick<PublicUser, 'id' | 'name'>, postId: string): Promise<void> {
  await ensureSocialSession(user)
  const response = await apiFetch(`/api/social/posts/${encodeURIComponent(postId)}`, {
    method: 'DELETE', headers: csrfHeader(),
  })
  if (response.status === 204) return
  await readApiResponse<ApiErrorPayload>(response)
}

/* ---------- Interactions façon réseau photo ---------- */

/** Cible d’un J’aime ou d’un commentaire : publication d’un compte ou recette d’un compte pays. */
export type SocialContentTarget = `post:${string}` | `recipe:${string}`
/** Cible d’un abonnement : un compte ou un compte pays. */
export type SocialFollowTarget = `user:${string}` | `country:${string}`

export interface SocialEngagement {
  likes: number
  comments: number
  liked: boolean
  likedBy: string | null
}

export interface SocialComment {
  id: string
  target: SocialContentTarget
  authorId: string
  authorName: string
  body: string
  createdAt: string
}

export interface SocialProfileStats {
  target: SocialFollowTarget
  name: string | null
  followers: number
  following: number
  posts: number | null
  viewerFollows: boolean
}

export interface SocialActivityItem {
  type: 'like' | 'comment' | 'follow'
  actorId: string
  actorName: string
  postId?: string
  photoUrl?: string
  body?: string
  createdAt: string
}

export async function fetchSocialEngagement(targets: SocialContentTarget[]): Promise<Record<string, SocialEngagement>> {
  if (!targets.length) return {}
  const response = await apiFetch(`/api/social/engagement?${new URLSearchParams({ targets: targets.join(',') })}`, { headers: { Accept: 'application/json' } })
  return (await readApiResponse<{ engagement: Record<string, SocialEngagement> }>(response)).engagement
}

export async function setSocialLike(user: Pick<PublicUser, 'id' | 'name'>, target: SocialContentTarget, liked: boolean): Promise<SocialEngagement> {
  await ensureSocialSession(user)
  const response = liked
    ? await apiFetch('/api/social/likes', { method: 'POST', headers: { 'Content-Type': 'application/json', ...csrfHeader() }, body: JSON.stringify({ target }) })
    : await apiFetch(`/api/social/likes?${new URLSearchParams({ target })}`, { method: 'DELETE', headers: csrfHeader() })
  return readApiResponse<SocialEngagement>(response)
}

export async function fetchSocialComments(target: SocialContentTarget, before?: string): Promise<{ comments: SocialComment[]; hasMore: boolean }> {
  const response = await apiFetch(`/api/social/comments?${new URLSearchParams({ target, ...(before ? { before } : {}) })}`, { headers: { Accept: 'application/json' } })
  return readApiResponse<{ comments: SocialComment[]; hasMore: boolean }>(response)
}

export async function addSocialComment(user: Pick<PublicUser, 'id' | 'name'>, target: SocialContentTarget, body: string): Promise<SocialComment> {
  await ensureSocialSession(user)
  const response = await apiFetch('/api/social/comments', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...csrfHeader() }, body: JSON.stringify({ target, body }),
  })
  return (await readApiResponse<{ comment: SocialComment }>(response)).comment
}

export async function removeSocialComment(user: Pick<PublicUser, 'id' | 'name'>, commentId: string): Promise<void> {
  await ensureSocialSession(user)
  const response = await apiFetch(`/api/social/comments/${encodeURIComponent(commentId)}`, { method: 'DELETE', headers: csrfHeader() })
  if (response.status === 204) return
  await readApiResponse<ApiErrorPayload>(response)
}

export async function fetchSocialFollowing(user: Pick<PublicUser, 'id' | 'name'>): Promise<SocialFollowTarget[]> {
  await ensureSocialSession(user)
  const response = await apiFetch('/api/social/follows', { headers: { Accept: 'application/json' } })
  return (await readApiResponse<{ following: SocialFollowTarget[] }>(response)).following
}

export async function setSocialFollow(user: Pick<PublicUser, 'id' | 'name'>, target: SocialFollowTarget, following: boolean): Promise<{ followers: number }> {
  await ensureSocialSession(user)
  const response = following
    ? await apiFetch('/api/social/follows', { method: 'POST', headers: { 'Content-Type': 'application/json', ...csrfHeader() }, body: JSON.stringify({ target }) })
    : await apiFetch(`/api/social/follows?${new URLSearchParams({ target })}`, { method: 'DELETE', headers: csrfHeader() })
  return readApiResponse<{ followers: number }>(response)
}

export async function fetchSocialProfile(target: SocialFollowTarget): Promise<SocialProfileStats> {
  const response = await apiFetch(`/api/social/profile?${new URLSearchParams({ target })}`, { headers: { Accept: 'application/json' } })
  return readApiResponse<SocialProfileStats>(response)
}

export async function fetchSocialAuthorPosts(authorId: string, before?: string): Promise<{ posts: SocialPost[]; hasMore: boolean }> {
  const query = new URLSearchParams({ author: authorId, limit: '30', ...(before ? { before } : {}) })
  const response = await apiFetch(`/api/social/posts?${query}`, { headers: { Accept: 'application/json' } })
  return readApiResponse<{ posts: SocialPost[]; hasMore: boolean }>(response)
}

export async function fetchSocialActivity(user: Pick<PublicUser, 'id' | 'name'>): Promise<SocialActivityItem[]> {
  await ensureSocialSession(user)
  const response = await apiFetch('/api/social/activity', { headers: { Accept: 'application/json' } })
  return (await readApiResponse<{ activity: SocialActivityItem[] }>(response)).activity
}

export function resetSocialSessionCache(): void {
  // Kept for backwards-compatible call sites. Sessions now live in an
  // HttpOnly cookie and are intentionally not cached in JavaScript.
}
