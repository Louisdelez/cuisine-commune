import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const baseUrl = process.env.CUISINE_COMMUNE_URL ?? process.env.MIATLAS_URL ?? process.env.MESHI_URL ?? 'http://127.0.0.1:4173'
const chromePath = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const uploadPhotoPath = process.env.CUISINE_COMMUNE_SOCIAL_SMOKE_PHOTO
  ?? process.env.MIATLAS_SOCIAL_SMOKE_PHOTO
  ?? fileURLToPath(new URL('../public/brand/meshi-world-table-640-v1.webp', import.meta.url))
const uniqueSuffix = `${Date.now().toString(36)}-${process.pid.toString(36)}`
const profileName = `Social Smoke ${uniqueSuffix}`
const profileEmail = `social-${uniqueSuffix}@example.test`
const profilePassword = `miatlas-social-${uniqueSuffix}`
const noteText = `Note sociale ${uniqueSuffix} : sauce à part et cuisson douce.`
const captionText = `Légende sociale ${uniqueSuffix}`
const storyDurationMs = 24 * 60 * 60 * 1_000

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function responsePath(response) {
  try {
    return new URL(response.url()).pathname
  } catch {
    return ''
  }
}

async function assertEndpoint(url, label) {
  let response
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(7_500) })
  } catch (error) {
    throw new Error(`${label} ne répond pas sur ${url} : ${error instanceof Error ? error.message : String(error)}`)
  }
  assert(response.ok, `${label} répond ${response.status} sur ${url}.`)
}

async function clickCentered(page, selector) {
  await page.waitForSelector(selector, { visible: true })
  await page.$eval(selector, (element) => element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }))
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const clickable = await page.$eval(selector, (element) => {
    const box = element.getBoundingClientRect()
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
    return box.width > 0 && box.height > 0 && (hit === element || Boolean(hit && element.contains(hit)))
  })
  assert(clickable, `Le contrôle ${selector} est masqué ou non cliquable.`)
  await page.click(selector)
}

async function findStoryHandle(page, photoPath) {
  const handle = await page.waitForFunction((expectedPhotoPath) => (
    [...document.querySelectorAll('.social-story')]
      .find((story) => {
        const image = story.querySelector('.social-story__photo')
        return image instanceof HTMLImageElement
          && new URL(image.src, window.location.href).pathname === expectedPhotoPath
      }) ?? false
  ), { timeout: 20_000 }, photoPath)
  const story = handle.asElement()
  assert(story, `La story avec la photo ${photoPath} est introuvable.`)
  return story
}

async function openSocial(page) {
  await clickCentered(page, '[data-nav-item="social"]')
  await page.waitForSelector('.social-view')
  await page.waitForFunction(() => !document.querySelector('.social-loading'))
}

async function composerSnapshot(page) {
  return page.$eval('[data-social-story-composer]', (form) => ({
    busy: form.getAttribute('aria-busy'),
    photo: Boolean(form.querySelector('[data-story-photo-preview]')),
    recipeId: form.querySelector('[data-story-selected-recipe]')?.getAttribute('data-story-selected-recipe') ?? '',
    consent: form.querySelector('[data-story-note-consent] input')?.checked ?? null,
    caption: form.querySelector('[data-story-caption]')?.value ?? null,
    submitDisabled: form.querySelector('button[type="submit"]')?.disabled ?? null,
  }))
}

async function removePublishedStory(page, photoPath) {
  await openSocial(page)
  const story = await findStoryHandle(page, photoPath)
  const deleteButton = await story.$('.social-story__delete')
  assert(deleteButton, 'Le bouton de suppression de la story publiée est absent.')
  page.once('dialog', (dialog) => void dialog.accept())
  const [deleteResponse] = await Promise.all([
    page.waitForResponse((response) => (
      response.request().method() === 'DELETE'
        && responsePath(response).startsWith('/api/social/stories/')
    ), { timeout: 20_000 }),
    deleteButton.click(),
  ])
  assert(deleteResponse.status() === 204, `La suppression de la story répond ${deleteResponse.status()}.`)
  await page.waitForFunction((expectedPhotoPath) => ![...document.querySelectorAll('.social-story')]
    .some((story) => {
      const image = story.querySelector('.social-story__photo')
      return image instanceof HTMLImageElement
        && new URL(image.src, window.location.href).pathname === expectedPhotoPath
    }), {}, photoPath)
}

await assertEndpoint(baseUrl, 'L’application Cuisine Commune')
await assertEndpoint(new URL('/api/social/stories', baseUrl), 'Le serveur Social')

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})

const page = await browser.newPage()
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })
await page.setDefaultTimeout(25_000)
const browserErrors = []
page.on('console', (message) => {
  const text = message.text()
  if (message.type() === 'error' && !/Failed to load resource:.*401 \(Unauthorized\)/.test(text)) browserErrors.push(text)
})
page.on('pageerror', (error) => browserErrors.push(error.message))

let publishedStory = null
let publishedPhotoUrl = ''
let recipeId = ''
let recipeTitle = ''
let failure = null
let phase = 'initialisation'
const composerStates = []

try {
  phase = 'chargement de l’application'
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' })
  await page.evaluate(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.auth-page')
  phase = 'création du profil isolé'
  await clickCentered(page, '.auth-panel button.button--primary')
  await page.waitForSelector('.auth-form')
  await page.type('input[autocomplete="name"]', profileName)
  await page.type('input[autocomplete="email"]', profileEmail)
  await page.type('input[autocomplete="new-password"]', profilePassword)

  const socialListPromise = page.waitForResponse((response) => (
    response.request().method() === 'GET'
      && responsePath(response) === '/api/social/stories'
      && response.ok()
  ), { timeout: 30_000 })
  const accountRegistrationPromise = page.waitForResponse((response) => (
    response.request().method() === 'POST'
      && responsePath(response) === '/api/auth/register'
      && response.ok()
  ), { timeout: 30_000 })
  await Promise.all([
    socialListPromise,
    accountRegistrationPromise,
    clickCentered(page, '.auth-form button[type="submit"]'),
  ])
  await page.waitForSelector('.home-view', { timeout: 30_000 })
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))

  phase = 'ouverture d’une recette'
  await clickCentered(page, '[data-nav-item="recipes"]')
  await page.waitForSelector('.catalog-view')
  await page.waitForFunction(() => document.querySelectorAll('.recipe-grid .recipe-card').length > 0)
  await clickCentered(page, '.recipe-grid .recipe-card .recipe-card__open')
  await page.waitForSelector('.recipe-detail')
  recipeTitle = await page.$eval('.detail-hero__copy h1', (heading) => heading.firstChild?.textContent?.trim() ?? '')
  assert(recipeTitle.length > 0, 'Le titre de la recette ouverte est vide.')

  phase = 'enregistrement de la note personnelle'
  await clickCentered(page, '[data-recipe-note-add]')
  await page.waitForSelector('[data-recipe-note-input]', { visible: true })
  await page.type('[data-recipe-note-input]', noteText)
  await clickCentered(page, '[data-recipe-note-save]')
  await page.waitForFunction((note) => document.querySelector('[data-recipe-note]')?.textContent?.includes(note), {}, noteText)

  phase = 'ouverture du partage en bas de la recette'
  await clickCentered(page, '[data-recipe-story-share]')
  await page.waitForSelector('[data-social-story-composer]', { visible: true })
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await new Promise((resolve) => setTimeout(resolve, 200))
  recipeId = await page.$eval('[data-story-selected-recipe]', (selected) => selected.getAttribute('data-story-selected-recipe') ?? '')
  const composerRecipeTitle = await page.$eval('[data-story-selected-recipe] strong', (title) => title.textContent?.trim() ?? '')
  assert(recipeId.length > 0 && composerRecipeTitle === recipeTitle,
    `La recette liée au partage est invalide : ${recipeId} / ${composerRecipeTitle} / ${recipeTitle}.`)
  composerStates.push({ step: 'opened', ...await composerSnapshot(page) })

  phase = 'téléversement de la photo locale'
  const galleryInput = await page.$('[data-story-gallery-input]')
  assert(galleryInput, 'Le champ de téléversement depuis la galerie est absent.')
  await galleryInput.uploadFile(uploadPhotoPath)
  await page.waitForSelector('[data-story-photo-preview]', { visible: true })
  await page.waitForFunction(() => {
    const image = document.querySelector('[data-story-photo-preview] img')
    return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0 && image.naturalHeight > image.naturalWidth
  })
  await page.waitForFunction(() => document.querySelector('[data-social-story-composer]')?.getAttribute('aria-busy') === 'false')
  await new Promise((resolve) => setTimeout(resolve, 250))
  assert(await page.$eval('[data-social-story-composer]', (form) => Boolean(form.querySelector('[data-story-photo-preview]'))),
    'La photo préparée a disparu avant le consentement.')
  composerStates.push({ step: 'photo', ...await composerSnapshot(page) })

  phase = 'consentement au partage de la note'
  await page.waitForSelector('[data-story-note-consent]', { visible: true })
  const consentSelector = '[data-story-note-consent] input[type="checkbox"]'
  assert(await page.$eval(consentSelector, (input) => !input.checked), 'Le partage de la note doit être désactivé par défaut.')
  await clickCentered(page, consentSelector)
  await page.waitForFunction((note) => {
    const consent = document.querySelector('[data-story-note-consent]')
    return consent?.querySelector('input')?.checked === true && consent.textContent?.includes(note)
  }, {}, noteText)
  composerStates.push({ step: 'consent', ...await composerSnapshot(page) })

  phase = 'saisie de la légende'
  await page.type('[data-story-caption]', captionText)
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const captionSnapshot = await page.$eval('[data-story-caption]', (input) => ({
    value: input.value,
    focused: document.activeElement === input,
  }))
  assert(captionSnapshot.value === captionText && captionSnapshot.focused,
    `La légende ou son focus a été perdu pendant la saisie : ${JSON.stringify(captionSnapshot)}.`)
  composerStates.push({ step: 'caption', ...await composerSnapshot(page) })

  await page.waitForFunction((note, caption) => {
    const form = document.querySelector('[data-social-story-composer]')
    const consent = form?.querySelector('[data-story-note-consent] input')
    const captionInput = form?.querySelector('[data-story-caption]')
    return Boolean(form?.querySelector('[data-story-photo-preview]'))
      && consent?.checked === true
      && captionInput?.value === caption
      && form?.textContent?.includes(note)
  }, {}, noteText, captionText)
  await new Promise((resolve) => setTimeout(resolve, 250))
  const publishButtonSelector = '[data-social-story-composer] button[type="submit"]:not([disabled])'
  await page.waitForSelector(publishButtonSelector, { visible: true })
  phase = 'publication de la story'
  const [publishResponse] = await Promise.all([
    page.waitForResponse((response) => (
      response.request().method() === 'POST'
        && responsePath(response) === '/api/social/stories'
    ), { timeout: 40_000 }),
    clickCentered(page, publishButtonSelector),
  ])
  assert(publishResponse.status() === 201, `La publication de la story répond ${publishResponse.status()}.`)
  const publishPayload = await publishResponse.json()
  publishedStory = publishPayload?.story ?? null
  assert(publishedStory, 'La réponse de publication ne contient aucune story.')
  assert(publishedStory.recipeId === recipeId && publishedStory.recipeTitle === recipeTitle,
    `La recette n’est pas conservée par le serveur : ${JSON.stringify(publishedStory)}.`)
  assert(publishedStory.sharedNote === noteText, 'La copie consentie de la note personnelle est absente de la story.')
  assert(publishedStory.caption === captionText, 'La légende publiée est invalide.')
  assert(typeof publishedStory.photoUrl === 'string' && publishedStory.photoUrl.startsWith('/uploads/'),
    `La photo publiée n’utilise pas /uploads/ : ${publishedStory.photoUrl}.`)
  assert(Date.parse(publishedStory.expiresAt) - Date.parse(publishedStory.createdAt) === storyDurationMs,
    'La story publiée ne dure pas exactement 24 heures.')
  publishedPhotoUrl = new URL(publishedStory.photoUrl, publishResponse.url()).href
  const storedPhotoResponse = await fetch(publishedPhotoUrl, { signal: AbortSignal.timeout(10_000) })
  assert(storedPhotoResponse.ok && storedPhotoResponse.headers.get('content-type')?.startsWith('image/'),
    `La photo téléversée ne répond pas correctement : ${storedPhotoResponse.status}.`)
  await page.waitForSelector('[data-social-story-composer]', { hidden: true })

  phase = 'validation de la story dans Social'
  await openSocial(page)
  const story = await findStoryHandle(page, publishedStory.photoUrl)
  const storySnapshot = await story.evaluate((article, expected) => {
    const box = article.getBoundingClientRect()
    const image = article.querySelector('.social-story__photo')
    const recipeButton = article.querySelector('.social-story__recipe')
    const note = article.querySelector('.social-story__shared-note')
    const imageUrl = image instanceof HTMLImageElement ? new URL(image.src, window.location.href) : null
    return {
      author: article.querySelector('.social-story__author strong')?.textContent?.trim() ?? '',
      caption: article.querySelector('.social-story__caption')?.textContent?.trim() ?? '',
      articleWidth: box.width,
      articleHeight: box.height,
      aspectRatio: getComputedStyle(article).aspectRatio,
      imagePath: imageUrl?.pathname ?? '',
      imageLoaded: image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0,
      imageWidth: image instanceof HTMLImageElement ? image.naturalWidth : 0,
      imageHeight: image instanceof HTMLImageElement ? image.naturalHeight : 0,
      recipeTitle: recipeButton?.querySelector('strong')?.textContent?.trim() ?? '',
      noteText: note?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      noteVisible: Boolean(note && getComputedStyle(note).display !== 'none'),
      expected,
    }
  }, { profileName, captionText, recipeTitle, noteText })
  assert(storySnapshot.author === profileName && storySnapshot.caption === captionText,
    `La story publiée n’est pas identifiable : ${JSON.stringify(storySnapshot)}.`)
  assert(storySnapshot.articleHeight > storySnapshot.articleWidth && storySnapshot.aspectRatio === '9 / 16',
    `La story n’est pas verticale en 9:16 : ${JSON.stringify(storySnapshot)}.`)
  assert(storySnapshot.imageLoaded && storySnapshot.imagePath.startsWith('/uploads/')
      && storySnapshot.imageHeight > storySnapshot.imageWidth,
    `La photo verticale /uploads est invalide : ${JSON.stringify(storySnapshot)}.`)
  assert(storySnapshot.recipeTitle === recipeTitle && storySnapshot.noteVisible && storySnapshot.noteText.includes(noteText),
    `La recette ou la note partagée manque dans la story : ${JSON.stringify(storySnapshot)}.`)

  await story.evaluate((article) => article.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }))
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await page.screenshot({ path: '/tmp/miatlas-social-mobile.png' })

  phase = 'retour vers la recette liée'
  const linkedRecipeButton = await story.$('.social-story__recipe')
  assert(linkedRecipeButton, 'Le bouton vers la recette liée est absent de la story.')
  await linkedRecipeButton.click()
  await page.waitForSelector('.recipe-detail')
  await page.waitForSelector('[data-story-shared-note]', { visible: true })
  const sharedNoteSnapshot = await page.$eval('[data-story-shared-note]', (element) => ({
    text: element.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    count: document.querySelectorAll('[data-story-shared-note]').length,
  }))
  assert(sharedNoteSnapshot.count === 1 && sharedNoteSnapshot.text.includes(noteText)
      && sharedNoteSnapshot.text.includes(profileName),
    `La fiche recette ne restitue pas la note de la story : ${JSON.stringify(sharedNoteSnapshot)}.`)

  assert(browserErrors.length === 0, `Erreurs navigateur détectées : ${browserErrors.join(' | ')}`)
} catch (error) {
  failure = new Error(`Échec du smoke social pendant « ${phase} » : ${error instanceof Error ? error.message : String(error)} États : ${JSON.stringify(composerStates)}`, { cause: error })
  try {
    await page.screenshot({ path: '/tmp/miatlas-social-failure.png' })
  } catch {
    // La capture de diagnostic est facultative si Chrome s’est déjà fermé.
  }
} finally {
  if (publishedStory) {
    try {
      phase = 'nettoyage de la story'
      await removePublishedStory(page, publishedStory.photoUrl)
      if (publishedPhotoUrl) {
        const removedPhotoResponse = await fetch(publishedPhotoUrl, { signal: AbortSignal.timeout(10_000) })
        assert(removedPhotoResponse.status === 404,
          `La photo de la story supprimée répond encore ${removedPhotoResponse.status}.`)
      }
    } catch (cleanupError) {
      if (!failure) failure = cleanupError
      else console.error(`Nettoyage incomplet : ${cleanupError instanceof Error ? cleanupError.message : String(cleanupError)}`)
    }
  }
  await browser.close()
}

if (failure) throw failure

console.log(JSON.stringify({
  baseUrl,
  account: profileEmail,
  recipeId,
  recipeTitle,
  photo: publishedStory?.photoUrl,
  sharedNote: publishedStory?.sharedNote === noteText,
  caption: publishedStory?.caption === captionText,
  screenshot: '/tmp/miatlas-social-mobile.png',
  cleaned: true,
}, null, 2))
