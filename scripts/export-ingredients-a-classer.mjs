// Étape 4 de la refonte : les libellés d’ingrédients les plus fréquents (80 % des lignes), à
// classer par rayon dans rust/coeur/donnees/ingredients.json (voir rust/coeur/donnees/outils/).
//   node scripts/export-ingredients-a-classer.mjs [part]   (défaut 0.8 ; lit rust/coeur/donnees/catalogue/)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const part = Number(process.argv[2] ?? 0.8)
const dossier = 'rust/coeur/donnees/catalogue/'
const cle = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/\s+/g, ' ').trim()
const compte = new Map()
let lignes = 0
for (const fichier of readdirSync(dossier)) {
  if (fichier === 'empreintes.json') continue
  for (const r of JSON.parse(readFileSync(dossier + fichier, 'utf8'))) {
    for (const i of r.ingredients) {
      lignes++
      const k = cle(i.item)
      const e = compte.get(k) ?? { libelle: i.item, lignes: 0, unites: {}, pays: new Set() }
      e.lignes++
      e.unites[i.unit || '(sans)'] = (e.unites[i.unit || '(sans)'] ?? 0) + 1
      e.pays.add(r.country)
      compte.set(k, e)
    }
  }
}
const tries = [...compte].sort((a, b) => b[1].lignes - a[1].lignes)
const libelles = []
let cumul = 0
for (const [k, e] of tries) {
  if (cumul >= part * lignes) break
  cumul += e.lignes
  libelles.push({ cle: k, libelle: e.libelle, lignes: e.lignes, unites: Object.entries(e.unites).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([u]) => u), pays: e.pays.size })
}
writeFileSync('rust/donnees/ingredients-a-classer.json', JSON.stringify({ lignes, libelles }, null, 1))
console.log(`${libelles.length} libellés couvrent ${(100 * cumul / lignes).toFixed(1)} % des ${lignes} lignes`)
