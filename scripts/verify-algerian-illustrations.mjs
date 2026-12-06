import {readFile, readdir, stat} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {createServer} from 'vite'
const execute=promisify(execFile)
const assert=(condition,message)=>{if(!condition) throw new Error(message)}
const root=process.cwd()
const embedded=JSON.parse(await readFile(resolve(root,'src/data/algerian-illustrations.json'),'utf8'))
const provenance=JSON.parse(await readFile(resolve(root,'public/recipe-illustrations/dz/manifest.json'),'utf8'))
// Textes de génération : privés (output/, hors de Git). Absents d’une copie construite ailleurs : contrôle sauté.
const prompts=await readFile(resolve(root,'output/imagegen/prompts/dz.json'),'utf8').then((text)=>JSON.parse(text).prompts).catch(()=>null)
const vite=await createServer({root,configFile:false,logLevel:'silent',server:{middlewareMode:true},appType:'custom'})
try {
 const {recipes}=await vite.ssrLoadModule('/src/data/recipes.ts')
 const dz=recipes.filter(r=>r.country==='DZ')
 const entries=Object.entries(embedded.illustrations)
 assert(dz.length===800 && embedded.count===800 && entries.length===800,'Exactly 800 Algerian illustrations required')
 const ids=new Set(dz.map(r=>r.id))
 assert(entries.every(([id])=>ids.has(id)),'Illustration points outside Algerian recipes')
 assert(new Set(entries.map(([,r])=>r.assetId)).size===800,'An illustration asset is shared between recipes')
 assert(new Set(entries.map(([,r])=>r.sha256)).size===800,'A generated source image was reused')
 assert(new Set(Object.values(provenance.items).map(r=>r.files['480'].sha256)).size===800,'The same responsive illustration was reused')
 for (const recipe of dz) {
  const entry=embedded.illustrations[recipe.id]
  const source=provenance.items[recipe.id]
  assert(entry && source && entry.title===recipe.title,'Missing or mismatched recipe illustration: '+recipe.id)
  assert(source.recipeId===recipe.id && source.sha256===entry.sha256 && source.generator.startsWith('Imagegen built-in'),'Invalid generation provenance: '+recipe.id)
  if (prompts) assert(typeof prompts[recipe.id]==='string' && prompts[recipe.id].includes(recipe.title),'Prompt omits exact recipe variant: '+recipe.id)
 }
 for (const [size,height] of [[160,120],[480,360],[960,720]]) {
  const dir=resolve(root,'public/recipe-illustrations/dz',String(size))
  const names=(await readdir(dir)).filter(name=>name.endsWith('.webp'))
  assert(names.length===800,'Unexpected file count for size '+size)
  const paths=[]
  for (const [id,r] of entries) {
   const file=resolve(dir,r.assetId+'.webp')
   const bytes=await readFile(file)
   assert(bytes.length>500 && (await stat(file)).isFile(),'Empty image: '+id)
   assert(createHash('sha256').update(bytes).digest('hex')===provenance.items[id].files[String(size)].sha256,'WebP hash mismatch: '+id)
   paths.push(file)
  }
  const result=await execute('magick',['identify','-format','%w %h\n',...paths],{maxBuffer:1024*1024})
  const dimensions=result.stdout.trim().split('\n')
  assert(dimensions.length===800 && dimensions.every(d=>d===`${size} ${height}`),'Invalid dimensions: '+size)
 }
 console.log('Algerian illustrations verified: 800 recipes, 800 unique generated originals, 2,400 WebP files.')
} finally {await vite.close()}
