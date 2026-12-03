import { createHash } from 'node:crypto'
import { readdir, readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const photosRoot = path.join(root, 'public', 'recipe-images')
const baselineArchiveSha256 = '69296bebd0f80020f7f9f4e1964c27819dfc97307c52570ec3b61fac76cfbcdc'
const records = []

for (const size of ['160', '480', '960']) {
  const directory = path.join(photosRoot, size)
  for (const name of (await readdir(directory)).filter((entry) => entry.endsWith('.webp')).sort()) {
    const absolute = path.join(directory, name)
    const bytes = await readFile(absolute)
    const details = await stat(absolute)
    const relative = path.relative(root, absolute).split(path.sep).join('/')
    records.push({ relative, size: details.size, sha256: createHash('sha256').update(bytes).digest('hex') })
  }
}

const dataLines = records.map(({ relative, size, sha256 }) => `${sha256}  ${size}  ${relative}\n`)
const aggregate = createHash('sha256').update(dataLines.join('')).digest('hex')
const header = [
  '# Cuisine Commune — manifeste des photos exclues de l’archive source',
  '# Baseline source expurgée reçue : baseline-20260918',
  `# SHA-256 de l’archive de réception : ${baselineArchiveSha256}`,
  '# Ces fichiers restent dans la copie de travail, mais sont exclus de Git et de l’archive de livraison car inchangés.',
  '# Format : SHA256  OCTETS  CHEMIN',
  `# Nombre de fichiers : ${records.length}`,
  `# Total octets : ${records.reduce((total, record) => total + record.size, 0)}`,
  `# SHA-256 agrégé des lignes de données : ${aggregate}`,
  '',
].join('\n')

const destination = path.join(root, 'ASSET-MANIFEST.sha256')
await writeFile(destination, header + dataLines.join(''), 'utf8')
console.log(JSON.stringify({ destination, count: records.length, aggregate }))
