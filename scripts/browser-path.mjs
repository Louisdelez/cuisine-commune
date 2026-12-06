import { existsSync } from 'node:fs'

/**
 * Navigateur Chromium utilisé par les scripts de contrôle (puppeteer-core) :
 * CHROME_PATH s'il est fourni, sinon le premier navigateur connu présent
 * (Chrome sur Mac, puis Chrome, Chromium ou Brave sous Linux).
 */
export function browserPath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/opt/brave.com/brave/brave-browser',
    '/usr/bin/brave-browser',
  ]
  const found = candidates.find((candidate) => existsSync(candidate))
  if (!found) throw new Error('Aucun navigateur Chromium trouvé : définir CHROME_PATH.')
  return found
}
