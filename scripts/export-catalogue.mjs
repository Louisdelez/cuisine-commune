// Étape 4 de la refonte : exporte les 23 200 recettes À L’IDENTIQUE, un fichier par pays,
// avec une empreinte SHA-256 par recette calculée sur une forme canonique (clés triées).
// Le cœur Rust relit ces fichiers et doit retrouver les mêmes empreintes (23 200 sur 23 200).
//   node scripts/export-catalogue.mjs [dossier]   (défaut : rust/donnees/catalogue)
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { createServer } from 'vite'

const sortie = resolve(process.argv[2] ?? 'rust/donnees/catalogue')
export function canonique(valeur) {
  if (Array.isArray(valeur)) return `[${valeur.map(canonique).join(',')}]`
  if (valeur && typeof valeur === 'object') {
    return `{${Object.keys(valeur).filter((k) => valeur[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonique(valeur[k])}`).join(',')}}`
  }
  return JSON.stringify(valeur)
}
const vite = await createServer({ root: process.cwd(), configFile: false, logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom' })
try {
  const { recipes } = await vite.ssrLoadModule('/src/data/recipes.ts')
  await mkdir(sortie, { recursive: true })
  const parPays = new Map()
  const empreintes = {}
  for (const recette of recipes) {
    if (!parPays.has(recette.country)) parPays.set(recette.country, [])
    parPays.get(recette.country).push(recette)
    empreintes[recette.id] = createHash('sha256').update(canonique(recette)).digest('hex')
  }
  let octets = 0
  for (const [pays, liste] of parPays) {
    const texte = JSON.stringify(liste)
    octets += texte.length
    await writeFile(join(sortie, `${pays}.json`), texte)
  }
  const ordre = recipes.map((r) => r.id)
  await writeFile(join(sortie, 'empreintes.json'), JSON.stringify({ version: 1, total: recipes.length, pays: [...parPays.keys()], ordre, empreintes }))
  console.log(`${recipes.length} recettes, ${parPays.size} pays → ${sortie} (${Math.round(octets / 1024 / 1024)} Mo)`)
} finally {
  await vite.close()
}
