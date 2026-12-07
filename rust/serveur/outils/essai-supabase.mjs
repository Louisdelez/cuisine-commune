// Parcours des comptes en mode Supabase Auth contre le serveur Rust branché sur un vrai GoTrue.
// Le 7 décembre 2026, ce parcours a été joué contre l’ancien serveur Node et le serveur Rust :
// réponses identiques. Depuis le retrait de Node, les codes de cette exécution servent de référence.
//   node rust/serveur/outils/essai-supabase.mjs <adresse Rust> <origine>
//   (lancé par rust/serveur/outils/essai-supabase.sh)
const [rust, origine] = process.argv.slice(2)
const REFERENCE = [201, 200, 409, 401, 204, 200, 200, 403, 204, 200, 401, 200, 200]
const MDP = 'Mot-de-passe-supabase-2026'

async function appel(base, methode, chemin, { corps, cookie, csrf } = {}) {
  const r = await fetch(base + chemin, {
    method: methode,
    headers: { Origin: origine, ...(corps ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...(csrf ? { 'X-CSRF-Token': csrf } : {}) },
    body: corps ? JSON.stringify(corps) : undefined,
  })
  const texte = await r.text()
  let json = null
  try { json = texte ? JSON.parse(texte) : null } catch { json = texte }
  const setCookie = r.headers.get('set-cookie') ?? ''
  return { statut: r.status, json, cookie: setCookie.split(';')[0] || null }
}

// Forme comparable : clés et types, valeurs stables seulement (pas d’identifiants ni de dates).
function forme(v, cle = '') {
  if (Array.isArray(v)) return v.map((x) => forme(x))
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, forme(v[k], k)]))
  if (['id', 'userId', 'csrfToken', 'createdAt', 'updatedAt', 'serverTime', 'email', 'name', 'deletionId'].includes(cle)) return typeof v
  return v
}

async function parcours(base, etiquette) {
  const n = `${etiquette}-${Date.now()}`
  const email = `supabase-${n}@example.test`
  const etapes = []
  const note = (nom, r) => etapes.push([nom, r.statut, forme(r.json)])
  let r = await appel(base, 'POST', '/api/auth/register', { corps: { name: 'Essai', email, password: MDP, intent: 'create' } })
  note('inscription', r)
  const cookie = r.cookie
  const csrf = r.json?.csrfToken
  note('session', await appel(base, 'GET', '/api/auth/session', { cookie }))
  note('inscription en double', await appel(base, 'POST', '/api/auth/register', { corps: { name: 'Essai', email, password: MDP, intent: 'create' } }))
  note('mauvais mot de passe', await appel(base, 'POST', '/api/auth/login', { corps: { email, password: 'Mauvais-mot-de-passe-1' } }))
  note('déconnexion', await appel(base, 'POST', '/api/auth/logout', { cookie, csrf }))
  r = await appel(base, 'POST', '/api/auth/login', { corps: { email, password: MDP } })
  note('connexion', r)
  const c2 = r.cookie
  const j2 = r.json?.csrfToken
  note('synchronisation', await appel(base, 'GET', '/api/sync', { cookie: c2 }))
  note('suppression, mauvais mot de passe', await appel(base, 'DELETE', '/api/account', { cookie: c2, csrf: j2, corps: { password: 'Mauvais-mot-de-passe-1', deletionId: crypto.randomUUID() } }))
  note('suppression', await appel(base, 'DELETE', '/api/account', { cookie: c2, csrf: j2, corps: { password: MDP, deletionId: crypto.randomUUID() } }))
  note('connexion après suppression', await appel(base, 'POST', '/api/auth/login', { corps: { email, password: MDP } }))
  return { email, etapes }
}

// Ancien compte créé avant Supabase (empreinte locale) : repris à sa première connexion.
async function ancien(base, qui) {
  const email = `ancien-${qui}@example.test`
  const etapes = []
  const note = (nom, r) => etapes.push([nom, r.statut, forme(r.json)])
  note('ancien compte : mauvais mot de passe', await appel(base, 'POST', '/api/auth/login', { corps: { email, password: 'Mauvais-mot-de-passe-1' } }))
  note('ancien compte : première connexion', await appel(base, 'POST', '/api/auth/login', { corps: { email, password: MDP } }))
  note('ancien compte : deuxième connexion', await appel(base, 'POST', '/api/auth/login', { corps: { email, password: MDP } }))
  return { email, etapes }
}

const b = await parcours(rust, 'rust')
if (process.env.ANCIENS) b.etapes.push(...(await ancien(rust, 'rust')).etapes)
let ecarts = 0
b.etapes.forEach(([nom, statut], i) => {
  const attendu = REFERENCE[i]
  if (statut !== attendu) ecarts += 1
  console.log(`${statut === attendu ? 'conforme' : 'ÉCART   '}  ${nom.padEnd(36)} ${statut} (référence ${attendu})`)
})
console.log(ecarts ? `${ecarts} écart(s)` : 'Parcours conforme à la référence (identique à l’ancien serveur).')
process.exitCode = ecarts ? 1 : 0
