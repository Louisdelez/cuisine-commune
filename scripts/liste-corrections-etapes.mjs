// Étape 4 : liste lisible des corrections d’étapes relues (avant / après, par pays), à remettre.
//   node scripts/liste-corrections-etapes.mjs [fichier]   (défaut : docs/refonte/corrections-etapes.html)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const sortie = resolve(process.argv[2] ?? 'docs/refonte/corrections-etapes.html')
const dossier = 'rust/coeur/donnees/corrections-etapes/'
const titres = new Map()
for (const f of readdirSync('rust/coeur/donnees/catalogue')) {
  if (f === 'empreintes.json') continue
  for (const r of JSON.parse(readFileSync(`rust/coeur/donnees/catalogue/${f}`, 'utf8'))) titres.set(r.id, [r.title, r.dietary.join(', ')])
}
const echapper = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
let total = 0
let fiches = 0
let corps = ''
for (const f of readdirSync(dossier).sort()) {
  const j = JSON.parse(readFileSync(dossier + f, 'utf8'))
  const parFiche = new Map()
  for (const c of j.corrections) parFiche.set(c.id, [...(parFiche.get(c.id) ?? []), c])
  total += j.corrections.length
  fiches += parFiche.size
  corps += `<section><h2>${j.pays} · ${parFiche.size} fiches, ${j.corrections.length} étapes</h2>`
  if (j.relecture) corps += `<p class="rel">Relecture : ${j.relecture.modifiees} modifiées, ${j.relecture.ajoutees} ajoutées, ${j.relecture.retirees} retirées. ${echapper(j.relecture.note ?? '')}</p>`
  for (const [id, liste] of parFiche) {
    const [titre, regime] = titres.get(id) ?? [id, '']
    corps += `<details><summary><b>${echapper(titre)}</b> <small>${id} · ${echapper(regime)}</small></summary>`
    for (const c of liste.sort((a, b) => a.etape - b.etape)) {
      corps += `<div class="c"><p class="r">Étape ${c.etape + 1} — ${echapper(c.raison)}</p><p class="av">${echapper(c.avant)}</p><p class="ap">${echapper(c.apres)}</p></div>`
    }
    corps += '</details>'
  }
  corps += '</section>'
}
writeFileSync(sortie, `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Corrections des étapes de recettes</title>
<style>body{font:15px/1.5 system-ui,sans-serif;max-width:900px;margin:0 auto;padding:24px;background:#fff;color:#111}h1{font-size:24px}h2{font-size:18px;margin-top:28px;border-top:1px solid #ddd;padding-top:16px}details{border-bottom:1px solid #eee;padding:6px 0}summary{cursor:pointer}small{color:#777}.c{margin:8px 0 12px 12px}.r{color:#555;font-size:13px;margin:0}.av{background:#fdecec;margin:4px 0;padding:6px 8px;border-radius:6px;text-decoration:line-through;text-decoration-color:#c33}.ap{background:#e8f6ec;margin:4px 0;padding:6px 8px;border-radius:6px}.rel{color:#555;font-size:13px}</style>
<h1>Corrections des étapes de recettes</h1><p>${fiches} fiches et ${total} étapes corrigées : une étape demandait encore un ingrédient que la variante a retiré (par exemple « cuire le bacon » dans un club sandwich végétarien). Chaque pays a été corrigé puis relu par un second agent. Aucun identifiant de recette ne change ; seules les étapes listées ici changent, et seulement dans la nouvelle application.</p>${corps}</html>`)
console.log(`${fiches} fiches, ${total} étapes → ${sortie}`)
