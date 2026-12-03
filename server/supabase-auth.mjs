// Comptes Supabase (Supabase Auth / GoTrue) partagés par tous les projets du serveur epic-01.
// Le serveur Cuisine Commune parle à GoTrue sur le réseau Docker interne (http://auth:9999) :
//  - inscription : POST /admin/users (clé service_role, adresse confirmée, signup_app = cuisine-commune)
//  - connexion   : POST /token?grant_type=password
//  - mot de passe: PUT /admin/users/{id}
// Aucune clé n'est jamais renvoyée au navigateur.
import { HttpError } from './domain.mjs'

function unavailable() {
  return new HttpError(503, 'Le service de comptes est momentanément indisponible. Réessayez plus tard.', {}, 'accounts_unavailable')
}

function toUser(value) {
  if (!value || typeof value.id !== 'string') throw unavailable()
  const meta = value.user_metadata ?? {}
  const name = [meta.display_name, meta.full_name, meta.name].find((v) => typeof v === 'string' && v.trim()) ?? ''
  return { id: value.id, email: String(value.email ?? '').toLowerCase(), name: name.trim() }
}

export function createSupabaseAuth({ url, serviceKey, appName = 'cuisine-commune', fetchImpl = fetch, timeoutMs = 10_000 }) {
  if (!url || !serviceKey) throw new TypeError('url et serviceKey sont requis pour Supabase Auth.')
  const base = url.replace(/\/+$/u, '')

  async function call(method, path, body, admin) {
    const headers = { 'content-type': 'application/json', apikey: serviceKey }
    if (admin) headers.authorization = `Bearer ${serviceKey}`
    let response
    try {
      response = await fetchImpl(`${base}${path}`, { method, headers, body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs) })
    } catch {
      throw unavailable()
    }
    const data = await response.json().catch(() => ({}))
    return { status: response.status, data }
  }

  return {
    /** Crée le compte ; `email_exists` si l'adresse a déjà un compte Supabase (autre app du serveur). */
    async createUser({ email, password, name }) {
      const { status, data } = await call('POST', '/admin/users', {
        email, password, email_confirm: true,
        user_metadata: { display_name: name, signup_app: appName },
      }, true)
      if (status >= 200 && status < 300) return toUser(data)
      const code = data?.error_code ?? data?.code
      const message = String(data?.msg ?? data?.message ?? '')
      if (code === 'email_exists' || /already (been )?registered/iu.test(message)) {
        throw new HttpError(409, 'Un compte existe déjà avec cette adresse.', {}, 'email_exists')
      }
      if (status === 422 || code === 'weak_password') throw new HttpError(400, message || 'Mot de passe refusé.', {}, 'weak_password')
      throw unavailable()
    },

    /** Vérifie e-mail + mot de passe ; `null` si refusé. */
    async passwordLogin({ email, password }) {
      const { status, data } = await call('POST', '/token?grant_type=password', { email, password }, false)
      if (status >= 200 && status < 300) return toUser(data.user)
      if (status === 429) throw new HttpError(429, 'Trop de tentatives. Réessayez dans quelques minutes.', {}, 'rate_limited')
      if (status >= 400 && status < 500) return null
      throw unavailable()
    },

    async setPassword(id, password) {
      const { status } = await call('PUT', `/admin/users/${encodeURIComponent(id)}`, { password }, true)
      if (status < 200 || status >= 300) throw unavailable()
    },
  }
}
