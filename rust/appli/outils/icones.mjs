// Génère src/icones.rs à partir de lucide-react (licence ISC), sans aucune dépendance au paquet
// dans l’application : seules les icônes listées sont copiées.
//   node rust/appli/outils/icones.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const noms = {
  maison: 'house', loupe: 'search', agenda: 'calendar', panier: 'shopping-basket', profil: 'circle-user-round',
  retour: 'chevron-left', plus: 'plus', moins: 'minus', coeur: 'heart', bulle: 'message-circle', envoyer: 'send',
  signet: 'bookmark', options: 'ellipsis', filtres: 'sliders-horizontal', horloge: 'clock', lecture: 'play',
  planifier: 'calendar-plus', fermer: 'x', coche: 'check', suivant: 'chevron-right', soleil: 'sun', lune: 'moon',
  ecran: 'monitor', partager: 'share', hors_ligne: 'wifi-off', avertissement: 'triangle-alert', menu: 'menu',
  gouter: 'cookie', dessert: 'ice-cream-cone', etincelles: 'sparkles', relancer: 'refresh-cw', deplacer: 'move',
  personnes: 'users', cadenas: 'lock', cadenas_ouvert: 'lock-open', livre: 'book-open', corbeille: 'trash-2', chevron_bas: 'chevron-down',
  bouclier: 'shield-alert', globe: 'globe', ajouter: 'circle-plus', liste: 'list', grille: 'layout-grid', calendrier_mois: 'calendar-days',
}
const racine = 'node_modules/lucide-react/dist/esm/icons/'
let sortie = '//! Icônes Lucide (licence ISC), générées par `outils/icones.mjs` : ne pas modifier à la main.\n\n/// Contenu SVG (24 × 24) d’une icône.\npub fn trace(nom: &str) -> &\'static str {\n    match nom {\n'
for (const [nom, fichier] of Object.entries(noms)) {
  const source = readFileSync(`${racine}${fichier}.mjs`, 'utf8')
  // Tableau littéral du paquet installé (source de confiance), évalué tel quel.
  const noeuds = new Function(`return ${source.match(/const __iconNode = (\[[\s\S]*?\]);/)[1]}`)()
  const svg = noeuds.map(([balise, attributs]) => `<${balise} ${Object.entries(attributs).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('')
  sortie += `        ${JSON.stringify(nom)} => r#"${svg}"#,\n`
}
sortie += '        _ => "",\n    }\n}\n'
writeFileSync('rust/appli/src/icones.rs', sortie)
console.log(`${Object.keys(noms).length} icônes → rust/appli/src/icones.rs`)
