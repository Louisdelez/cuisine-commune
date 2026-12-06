import puppeteer from 'puppeteer-core'
import { browserPath } from './browser-path.mjs'

/**
 * Parcours Social façon réseau photo (interface du 6 décembre 2026), avec deux comptes :
 * fil limité aux pays imagés, story et publication créées depuis la photothèque,
 * recherche « Lier une recette » sans perte de focus, J’aime, commentaire,
 * abonnement, notifications et visionneuse. À lancer contre un serveur LOCAL :
 *   CUISINE_COMMUNE_URL=http://127.0.0.1:4174 npm run social:smoke
 */
const baseUrl = process.env.CUISINE_COMMUNE_URL ?? process.env.MIATLAS_URL ?? process.env.MESHI_URL ?? 'http://127.0.0.1:4173'
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(baseUrl.replace(/\/$/, ''))) {
  throw new Error(`Ce parcours crée des comptes : il ne tourne que sur un serveur local (reçu ${baseUrl}).`)
}
const PUBLISHING = ['JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL']
const suffix = `${Date.now().toString(36)}-${process.pid.toString(36)}`
const browser = await puppeteer.launch({ executablePath: browserPath(), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const errors = []

function assert(condition, message) {
  if (!condition) throw new Error(message)
}
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function openAccount(name) {
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })
  page.on('pageerror', (error) => errors.push(`${name} : ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error' && !/Failed to load resource:.*(401|404)/.test(message.text())) errors.push(`${name} : ${message.text()}`)
  })
  await page.goto(baseUrl, { waitUntil: 'networkidle0' })
  await page.evaluate(() => [...document.querySelectorAll('button')].find((button) => button.textContent?.trim() === 'Créer mon compte')?.click())
  await page.type('input[autocomplete="name"]', name)
  await page.type('input[autocomplete="email"]', `social-${name.toLowerCase()}-${suffix}@example.test`)
  await page.type('input[autocomplete="new-password"]', `social-local-${suffix}`)
  await page.click('.auth-form button[type="submit"]')
  await page.waitForSelector('.home-view', { timeout: 30_000 })
  return { context, page }
}

async function openTab(page, label, selector) {
  await page.evaluate((text) => [...document.querySelectorAll('.app-nav__items > button')].find((button) => button.textContent?.trim() === text)?.click(), label)
  await page.waitForSelector(selector)
}

/** Dépose une photo JPEG générée dans la photothèque du créateur (format story 9:16 ou publication 4:5). */
async function pickPhoto(page, width, height, color) {
  await page.evaluate(async (w, h, fill) => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const context = canvas.getContext('2d')
    context.fillStyle = fill
    context.fillRect(0, 0, w, h)
    context.fillStyle = '#fff'
    context.font = '64px sans-serif'
    context.fillText('Essai', 40, h / 2)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))
    const input = document.querySelector('[data-story-gallery-input]')
    const transfer = new DataTransfer()
    transfer.items.add(new File([blob], 'essai.jpg', { type: 'image/jpeg' }))
    input.files = transfer.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }, width, height, color)
  await page.waitForSelector('[data-story-photo-preview]', { visible: true, timeout: 15_000 })
}

async function openCreator(page, kind) {
  await page.click('[data-social-create]')
  await page.waitForSelector(`[data-social-create-${kind}]`, { visible: true })
  await pause(450)
  await page.$eval(`[data-social-create-${kind}]`, (element) => element.click())
  await page.waitForSelector('[data-social-story-composer]', { visible: true })
}

const clickButton = (page, scope, label) => page.evaluate((root, text) => {
  const button = [...document.querySelectorAll(`${root} button`)].find((candidate) => candidate.textContent?.trim() === text || candidate.getAttribute('aria-label') === text)
    ?? [...document.querySelectorAll(`${root} button`)].find((candidate) => candidate.textContent?.trim().endsWith(text))
  if (!button) return false
  button.click()
  return true
}, scope, label)

const report = {}
const postCaption = `Ma publication d’essai ${suffix}`
const reportedCaption = `Publication à signaler ${suffix}`
let failure
try {
  const alice = await openAccount('Alice')
  const a = alice.page
  await openTab(a, 'Social', '.social-view')
  await a.waitForSelector('[data-social-post]')

  // 1. Fil : seuls les dix pays imagés publient, sans emplacement gris.
  const feed = await a.evaluate(() => ({
    stories: [...document.querySelectorAll('[data-social-stories-rail] button[aria-label^="Story de cuisine."]')].length,
    placeholders: [...document.querySelectorAll('[data-social-post] img')].filter((image) => image.src.includes('image-a-venir')).length,
    posts: document.querySelectorAll('[data-social-post]').length,
  }))
  assert(feed.stories === PUBLISHING.length && feed.placeholders === 0 && feed.posts > 0, `Fil inattendu : ${JSON.stringify(feed)}.`)
  report.feed = feed

  // 2. Story depuis la photothèque, avec une recette liée cherchée lettre par lettre.
  await openCreator(a, 'story')
  await pickPhoto(a, 1080, 1920, '#b5462f')
  await a.$eval('[data-social-story-composer] .creator__tool', (button) => button.click())
  const search = await a.waitForSelector('[data-story-recipe-search]', { visible: true })
  await search.click()
  await a.keyboard.type('ramen', { delay: 40 })
  const searchState = await a.$eval('[data-story-recipe-search]', (input) => ({ value: input.value, focused: document.activeElement === input }))
  assert(searchState.value === 'ramen' && searchState.focused, `La recherche « Lier une recette » perd la main : ${JSON.stringify(searchState)}.`)
  await a.waitForFunction(() => /ramen/i.test(document.querySelector('[data-social-sheet] .picker-list button')?.textContent ?? ''))
  await a.evaluate(() => document.querySelector('[data-social-sheet] .picker-list button')?.click())
  await a.waitForSelector('[data-story-selected-recipe]')
  await a.type('[data-story-caption]', 'Ma story d’essai')
  await clickButton(a, '[data-social-story-composer]', 'Votre story')
  await a.waitForSelector('[data-social-story-composer]', { hidden: true, timeout: 20_000 })
  await a.$eval('[data-social-stories-rail] button', (button) => button.click())
  await a.waitForSelector('[data-story-viewer]', { visible: true })
  const ownStory = await a.$eval('[data-story-viewer]', (viewer) => viewer.textContent)
  assert(ownStory.includes('Ma story d’essai'), 'Le cercle « Votre story » n’ouvre pas la story publiée.')
  await a.keyboard.press('Escape')
  await a.waitForSelector('[data-story-viewer]', { hidden: true })

  // 3. Publication 4:5 : « Suivant » puis « Partager ».
  await openCreator(a, 'post')
  await pickPhoto(a, 1080, 1350, '#2f6db5')
  await clickButton(a, '[data-social-story-composer]', 'Suivant')
  await a.waitForSelector('[data-story-photo-thumb]')
  await a.type('[data-story-caption]', postCaption)
  await clickButton(a, '[data-social-story-composer]', 'Partager')
  await a.waitForSelector('[data-social-story-composer]', { hidden: true, timeout: 20_000 })
  await a.waitForFunction((text) => [...document.querySelectorAll('[data-social-post="user"]')].some((post) => post.textContent?.includes(text)), {}, postCaption)

  // 4. Deuxième compte : J’aime, commentaire (focus gardé), abonnement.
  const bob = await openAccount('Bob')
  const b = bob.page
  await openTab(b, 'Social', '.social-view')
  await b.waitForFunction((text) => [...document.querySelectorAll('[data-social-post="user"]')].some((post) => post.textContent?.includes(text)), { timeout: 20_000 }, postCaption)
  await b.$eval('[data-social-post="user"] button[aria-label="J’aime"]', (button) => button.click())
  await b.$eval('[data-social-post="user"] button[aria-label="Commentaires"]', (button) => button.click())
  const comment = await b.waitForSelector('[data-social-comment-input]', { visible: true })
  await pause(450) // le panneau monte du bas
  await comment.click()
  await b.keyboard.type('Superbe !', { delay: 40 })
  const commentFocus = await b.$eval('[data-social-comment-input]', (input) => document.activeElement === input && input.value === 'Superbe !')
  assert(commentFocus, 'Le champ de commentaire perd la main pendant la saisie.')
  await clickButton(b, '[data-social-comments]', 'Publier')
  await b.waitForFunction(() => document.querySelector('[data-social-comments]')?.textContent?.includes('Superbe !'))
  const afterSend = await b.$eval('[data-social-comment-input]', (input) => document.activeElement === input && input.value === '')
  assert(afterSend, 'Le champ de commentaire perd la main après l’envoi.')
  await b.keyboard.press('Escape')
  await b.$eval('[data-social-post="user"] .social-post__follow', (button) => button.click())
  await pause(800)

  // 5. Bob signale une autre publication d’Alice : elle disparaît aussitôt de son fil, et le reste après rechargement.
  await openCreator(a, 'post')
  await pickPhoto(a, 1080, 1350, '#6b8e23')
  await clickButton(a, '[data-social-story-composer]', 'Suivant')
  await a.waitForSelector('[data-story-photo-thumb]')
  const reminder = await a.$eval('[data-creator-public]', (element) => element.textContent)
  assert(/tout le monde/.test(reminder), 'Le rappel « visible par tous » manque au moment de publier.')
  await a.type('[data-story-caption]', reportedCaption)
  await clickButton(a, '[data-social-story-composer]', 'Partager')
  await a.waitForSelector('[data-social-story-composer]', { hidden: true, timeout: 20_000 })
  await b.reload({ waitUntil: 'networkidle0' })
  await openTab(b, 'Social', '.social-view')
  await b.waitForFunction((text) => [...document.querySelectorAll('[data-social-post="user"]')].some((post) => post.textContent?.includes(text)), { timeout: 20_000 }, reportedCaption)
  await b.evaluate((text) => {
    const post = [...document.querySelectorAll('[data-social-post="user"]')].find((candidate) => candidate.textContent?.includes(text))
    post.querySelector('button[aria-label="Plus d’options"]').click()
  }, reportedCaption)
  await b.waitForSelector('[data-social-report-open]', { visible: true })
  await pause(450)
  await b.$eval('[data-social-report-open]', (button) => button.click())
  await b.waitForSelector('[data-social-report-reason="spam"]', { visible: true })
  await pause(450)
  await b.$eval('[data-social-report-reason="spam"]', (button) => button.click())
  await b.waitForFunction((text) => ![...document.querySelectorAll('[data-social-post="user"]')].some((post) => post.textContent?.includes(text)), { timeout: 10_000 }, reportedCaption)
  await b.reload({ waitUntil: 'networkidle0' })
  await openTab(b, 'Social', '.social-view')
  await b.waitForFunction((text) => [...document.querySelectorAll('[data-social-post="user"]')].some((post) => post.textContent?.includes(text)), { timeout: 20_000 }, postCaption)
  const stillHidden = await b.evaluate((text) => ![...document.querySelectorAll('[data-social-post="user"]')].some((post) => post.textContent?.includes(text)), reportedCaption)
  assert(stillHidden, 'La publication signalée réapparaît après rechargement.')
  report.report = 'publication signalée masquée pour le compte qui signale'

  // 6. Retour chez Alice : compteurs et notifications réels.
  await a.reload({ waitUntil: 'networkidle0' })
  await openTab(a, 'Social', '.social-view')
  await a.waitForFunction((text) => [...document.querySelectorAll('[data-social-post="user"]')]
    .some((post) => post.textContent?.includes(text) && /Aimé par Bob/.test(post.textContent)), { timeout: 20_000 }, postCaption)
  await a.$eval('[data-social-activity-open]', (button) => button.click())
  await a.waitForSelector('[data-social-activity]', { visible: true })
  await a.waitForFunction(() => {
    const text = document.querySelector('[data-social-activity]')?.textContent ?? ''
    return text.includes('Bob') && /a aimé/.test(text) && /a commenté/.test(text) && /vous suivre/.test(text)
  }, { timeout: 20_000 })
  report.activity = 'J’aime, commentaire et abonnement de Bob reçus'

  // 7. Aucun débordement horizontal sur petit téléphone.
  await a.keyboard.press('Escape')
  await a.setViewport({ width: 320, height: 568, deviceScaleFactor: 1 })
  await pause(300)
  const overflow = await a.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
  assert(!overflow, 'Le Social déborde horizontalement en 320×568.')

  assert(errors.length === 0, `Erreurs dans la page : ${errors.join(' | ')}`)
  await bob.context.close()
  await alice.context.close()
} catch (error) {
  failure = error
  const pages = (await Promise.all(browser.browserContexts().map((context) => context.pages()))).flat()
  for (const [index, page] of pages.entries()) {
    const path = `/tmp/cuisine-social-echec-${index}.png`
    await page.screenshot({ path }).catch(() => undefined)
    const toast = await page.$eval('.toast', (element) => element.textContent).catch(() => '')
    console.error(`écran ${index} : ${path}${toast ? ` · message : ${toast}` : ''}`)
  }
  if (errors.length) console.error(`erreurs de page : ${errors.join(' | ')}`)
}
await browser.close()
if (failure) {
  console.error(failure)
  process.exit(1)
}
console.log(JSON.stringify({ status: 'ok', ...report }, null, 2))
