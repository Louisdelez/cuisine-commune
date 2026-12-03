import { readFile, rename, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { buildCompactPhotoCredits } from './photo-credits-format.mjs'

const root = process.cwd()
const publicPath = resolve(root, 'public/recipe-images/credits.json')
const compactPath = resolve(root, 'src/data/photo-credits.json')
const temporaryPath = `${compactPath}.${process.pid}.tmp`
const fullManifest = JSON.parse(await readFile(publicPath, 'utf8'))
const compactManifest = buildCompactPhotoCredits(fullManifest)
const serialized = `${JSON.stringify(compactManifest, null, 2)}\n`

if (process.argv.includes('--check')) {
  const current = await readFile(compactPath, 'utf8')
  if (current !== serialized) throw new Error('Le manifeste photo compact doit être régénéré.')
} else {
  try {
    await writeFile(temporaryPath, serialized)
    await rename(temporaryPath, compactPath)
  } finally {
    await rm(temporaryPath, { force: true })
  }
}

console.log(`Crédits compacts : ${compactManifest.count} recettes, ${compactManifest.sourceCount} sources.`)
