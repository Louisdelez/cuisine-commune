// Profilage de la recherche d’Explorer (processeur ralenti 4 fois) : temps propre par fonction.
//   node scripts/profil-recherche.mjs <dist construite sans strip>
import { spawn } from 'node:child_process'
import puppeteer from 'puppeteer-core'
import { browserPath } from './browser-path.mjs'
const srv = spawn('node', ['rust/appli/outils/serveur-statique.mjs', '4194', process.argv[2]], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 1500))
const b = await puppeteer.launch({ executablePath: browserPath(), headless: true, args: ['--no-sandbox'] })
const p = await b.newPage(); await p.setViewport({ width: 390, height: 844 })
await p.goto('http://127.0.0.1:4194/explorer', { waitUntil: 'load' })
await p.waitForFunction(() => /^[\d\s  ]+ recettes$/.test(document.querySelector('.compte-resultats')?.textContent?.trim() ?? ''), { timeout: 120000 })
const c = await p.createCDPSession()
await c.send('Emulation.setCPUThrottlingRate', { rate: 4 })
await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 200 }); await c.send('Profiler.start')
for (const mot of ['poulet curry', 'pot au feu', 'boeuf']) {
  for (let n = 1; n <= mot.length; n++) { await p.evaluate((m) => { const i = document.querySelector('.search input'); i.value = m; i.dispatchEvent(new Event('input', { bubbles: true })) }, mot.slice(0, n)); await new Promise((r) => setTimeout(r, 250)) }
}
const { profile } = await c.send('Profiler.stop')
const self = new Map(); const dt = profile.timeDeltas; const parId = new Map(profile.nodes.map((n) => [n.id, n]))
profile.samples.forEach((id, k) => { const n = parId.get(id); const nom = n.callFrame.functionName || n.callFrame.url.split('/').pop() || '(?)'; self.set(nom, (self.get(nom) ?? 0) + (dt[k] ?? 0)) })
const total = [...self.values()].reduce((a, b) => a + b, 0)
console.log([...self].filter(([k]) => !['(idle)', '(program)'].includes(k)).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${(v / 1000).toFixed(0).padStart(6)} ms  ${k.slice(0, 110)}`).join('\n'), '\n total ms', (total / 1000).toFixed(0))
await b.close(); srv.kill()
