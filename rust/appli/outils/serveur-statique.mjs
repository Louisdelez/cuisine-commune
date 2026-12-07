// Serveur local du prototype : mêmes en-têtes de sécurité que le site (plus l’autorisation du
// WebAssembly), compression brotli ou gzip comme en production, images reprises de l’application
// actuelle, et repli sur index.html pour les adresses des écrans.
//   node outils/serveur.mjs [port] [dossier]
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { brotliCompressSync, gzipSync, constants } from 'node:zlib'
import { extname, join, normalize, resolve } from 'node:path'

const port = Number(process.argv[2] ?? 4176)
const racineFixe = resolve(process.argv[3] ?? new URL('../dist', import.meta.url).pathname)
// Essai de bascule : si BASCULE=<fichier> est donné, le dossier servi est relu dans ce fichier à
// chaque requête (même adresse, on passe de l’application actuelle au prototype et retour).
const bascule = process.env.BASCULE
const lireRacine = async () => (bascule ? resolve((await readFile(bascule, 'utf8')).trim()) : racineFixe)
const images = resolve(new URL('../../../public', import.meta.url).pathname)
const types = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' }
const securite = {
  'Content-Security-Policy': ["default-src 'self'", "base-uri 'self'", "connect-src 'self'", "font-src 'self'", "form-action 'self'", "frame-ancestors 'none'", "img-src 'self' data: blob:", "manifest-src 'self'", "object-src 'none'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'", "worker-src 'self' blob:"].join('; '),
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
}
const compressibles = new Set(['.html', '.mjs', '.js', '.css', '.json', '.wasm', '.webmanifest', '.svg'])

createServer(async (requete, reponse) => {
  const racine = await lireRacine()
  const chemin = decodeURIComponent(new URL(requete.url, 'http://local').pathname)
  const base = /^\/recipe-(images|illustrations)\//.test(chemin) ? images : racine
  let fichier = normalize(join(base, chemin))
  if (!fichier.startsWith(base)) { reponse.writeHead(404).end(); return }
  try {
    if ((await stat(fichier)).isDirectory()) fichier = join(fichier, 'index.html')
  } catch {
    if (types[extname(chemin)] && !chemin.startsWith('/u/')) { reponse.writeHead(404, securite).end('introuvable'); return }
    fichier = join(racine, 'index.html')
  }
  try {
    let corps = await readFile(fichier)
    const ext = extname(fichier)
    const entetes = { ...securite, 'Content-Type': types[ext] ?? 'application/octet-stream', 'Cache-Control': ext === '.html' || chemin === '/sw.js' ? 'no-cache' : 'public, max-age=3600', Vary: 'Accept-Encoding' }
    const accepte = String(requete.headers['accept-encoding'] ?? '')
    if (compressibles.has(ext)) {
      if (accepte.includes('br')) { corps = brotliCompressSync(corps, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }); entetes['Content-Encoding'] = 'br' }
      else if (accepte.includes('gzip')) { corps = gzipSync(corps, { level: 6 }); entetes['Content-Encoding'] = 'gzip' }
    }
    entetes['Content-Length'] = corps.length
    reponse.writeHead(200, entetes).end(corps)
  } catch {
    reponse.writeHead(500).end()
  }
}).listen(port, '127.0.0.1', () => console.log(`prototype sur http://127.0.0.1:${port} (dossier ${bascule ? 'selon ' + bascule : racineFixe})`))
