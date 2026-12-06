// Étape 4 de la refonte : variantes qui retirent des ingrédients de base (France, Suisse, 17 pays
// « monde »), avec leurs étapes telles que le catalogue les affiche, et un repérage des étapes qui
// citent encore un ingrédient retiré (audit A2).
//   node scripts/export-variantes-remplacees.mjs [fichier]   (défaut : rust/donnees/variantes-remplacees.json)
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createServer } from 'vite'

const sortie = resolve(process.argv[2] ?? 'rust/donnees/variantes-remplacees.json')
const vite = await createServer({ root: process.cwd(), configFile: false, logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom' })
const parties = [['breakfast', ['breakfast-a', 'breakfast-b'], 1], ['lunch', ['lunch-a', 'lunch-b'], 201], ['dinner', ['dinner-a', 'dinner-b'], 401], ['snack', ['snack'], 601], ['dessert', ['dessert'], 701]]
const cle = (t) => t.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
// Mots trop généraux pour désigner l’ingrédient retiré.
const vides = new Set('de du des la le les et en au aux a l d un une frais fraiche fraiches frai moulu moulue entier entiere doux douce fin fine sec seche seches secs petit petite petits gros grosse rouge rouges vert verte verts blanc blanche noir noire jaune hache hachee coupe coupee tranche tranches morceaux cuit cuite gras maigre pour huile sel poivre eau sucre jus feuilles feuille poudre pate sauce'.split(' '))
try {
  const { countryCodes } = await vite.ssrLoadModule('/src/data/countries.ts')
  const dossiers = { FR: '/src/data/french', CH: '/src/data/swiss' }
  const resultat = []
  for (const pays of countryCodes) {
    const dossier = dossiers[pays] ?? `/src/data/world/${pays.toLowerCase()}`
    let premier
    try { premier = await vite.ssrLoadModule(`${dossier}/breakfast-a.ts`) } catch { continue }
    if (!premier.families) continue
    const catalogue = new Map(JSON.parse(await readFile(`rust/donnees/catalogue/${pays}.json`, 'utf8')).map((r) => [r.id, r]))
    for (const [repas, fichiers, debut] of parties) {
      const familles = []
      for (const f of fichiers) familles.push(...(await vite.ssrLoadModule(`${dossier}/${f}.ts`)).families)
      familles.forEach((famille, i) => famille.variants.forEach((variante, j) => {
        if (!variante.replaces?.length) return
        const id = `${pays.toLowerCase()}-${String(debut + i * 10 + j).padStart(3, '0')}-${famille.key}-${variante.key}`
        const r = catalogue.get(id)
        if (!r) throw new Error(`fiche introuvable : ${id}`)
        const etapes = r.steps.map(cle)
        // Un mot encore porté par un ingrédient de la fiche (« lait » de « lait d’avoine ») ne prouve rien.
        const presents = new Set(r.ingredients.flatMap((x) => cle(x.item).split(' ')))
        const cites = variante.replaces.flatMap((retire) => {
          const mots = cle(retire).split(' ').filter((m) => m.length >= 3 && !vides.has(m) && !presents.has(m))
          return etapes.flatMap((e, n) => r.steps[n] !== variante.instruction && !/(a la place|remplacer|au lieu)/.test(e) && mots.some((m) => new RegExp(`(^| )${m}`).test(e) && !new RegExp(`sans (l |le |la |les |d |de |du |des )?${m}`).test(e)) ? [{ retire, etape: n }] : [])
        })
        resultat.push({ id, pays, repas, titre: r.title, regime: r.dietary, allergenes: r.allergens, retires: variante.replaces, ajoutes: variante.ingredients.map((x) => x.item), ingredients: r.ingredients.map((x) => x.item), etapes: r.steps, cites })
      }))
    }
  }
  await writeFile(sortie, JSON.stringify(resultat, null, 1))
  const signales = resultat.filter((v) => v.cites.length)
  const vege = signales.filter((v) => v.regime.some((t) => /V[ée]g[ée]ta/.test(t)))
  console.log(`${resultat.length} variantes à remplacement, ${signales.length} avec une étape qui cite un ingrédient retiré (${vege.length} végétariennes ou végétaliennes) → ${sortie}`)
  const parPays = {}; for (const v of signales) parPays[v.pays] = (parPays[v.pays] ?? 0) + 1
  console.log(JSON.stringify(parPays))
} finally {
  await vite.close()
}
