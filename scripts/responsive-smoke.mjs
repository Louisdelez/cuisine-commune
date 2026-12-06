import puppeteer from 'puppeteer-core'
import { browserPath } from './browser-path.mjs'

const baseUrl = process.env.CUISINE_COMMUNE_URL ?? process.env.MIATLAS_URL ?? process.env.MESHI_URL ?? 'http://127.0.0.1:4173'
const chromePath = browserPath()
const viewports = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 932],
  [768, 1024],
  [820, 1180],
  [1024, 1366],
  [1280, 720],
  [1440, 900],
  [1920, 1080],
]
const responsiveSuffix = `${Date.now().toString(36)}-${process.pid.toString(36)}`

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const page = await browser.newPage()
const errors = []
page.on('console', (message) => {
  const text = message.text()
  if (message.type() === 'error' && !/Failed to load resource:.*401 \(Unauthorized\)/.test(text)) errors.push(text)
})
page.on('pageerror', (error) => errors.push(error.message))

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

async function clickText(text) {
  const clicked = await page.evaluate((label) => {
    const element = [...document.querySelectorAll('button, a')].find((candidate) => candidate.textContent?.trim() === label)
    if (!element) return false
    element.click()
    return true
  }, text)
  assert(clicked, `Élément introuvable : ${text}`)
}

async function openView(label, selector) {
  const clicked = await page.evaluate((text) => {
    const button = [...document.querySelectorAll('.app-nav__items > button')].find((candidate) => candidate.textContent?.trim() === text)
    if (!button) return false
    button.click()
    return true
  }, label)
  assert(clicked, `Onglet introuvable : ${label}`)
  await page.waitForSelector(selector)
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}

async function measureFixedElement(selector) {
  return page.$eval(selector, (element) => {
    const style = getComputedStyle(element)
    const box = element.getBoundingClientRect()
    const buttons = [...element.querySelectorAll('button, a')].flatMap((button) => {
      const rect = button.getBoundingClientRect()
      if (rect.bottom < box.top || rect.top > box.bottom || rect.right < box.left || rect.left > box.right) return []
      return [{ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }]
    })
    return {
      display: style.display,
      left: box.left,
      top: box.top,
      right: box.right,
      bottom: box.bottom,
      buttons,
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    }
  })
}

function assertInsideViewport(measurement, label) {
  const tolerance = 1
  assert(measurement.left >= -tolerance
    && measurement.top >= -tolerance
    && measurement.right <= measurement.viewportWidth + tolerance
    && measurement.bottom <= measurement.viewportHeight + tolerance,
  `${label} hors viewport : ${JSON.stringify(measurement)}.`)
  for (const button of measurement.buttons) {
    assert(button.left >= measurement.left - tolerance
      && button.right <= measurement.right + tolerance
      && (measurement.scrollHeight > measurement.clientHeight
        || (button.top >= measurement.top - tolerance && button.bottom <= measurement.bottom + tolerance)),
    `Bouton horizontalement coupé dans ${label} : ${JSON.stringify(button)}.`)
  }
}

async function assertNoPageOverflow(label) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  assert(overflow.scrollWidth <= overflow.clientWidth + 1,
    `${label} déborde horizontalement : ${overflow.scrollWidth}/${overflow.clientWidth}.`)
}

async function assertLocalCountryFlags(rootSelector, label, expectedCodes = []) {
  await page.waitForFunction((selector, codes) => {
    const root = document.querySelector(selector)
    const flags = root ? [...root.querySelectorAll('[data-country-flag]')] : []
    const presentCodes = new Set(flags.map((flag) => flag.getAttribute('data-country-flag')))
    return flags.length > 0
      && codes.every((code) => presentCodes.has(code))
      && flags.every((flag) => flag instanceof HTMLImageElement && flag.complete && flag.naturalWidth > 0 && flag.naturalHeight > 0)
  }, {}, rootSelector, expectedCodes)
  const flags = await page.$eval(rootSelector, (root) => [...root.querySelectorAll('[data-country-flag]')].map((flag) => {
    const code = flag.getAttribute('data-country-flag') ?? ''
    const source = flag.getAttribute('src') ?? ''
    const url = new URL(source, window.location.href)
    const alt = flag.getAttribute('alt')
    const ariaHidden = flag.getAttribute('aria-hidden')
    const box = flag.getBoundingClientRect()
    return {
      code,
      source,
      local: url.origin === window.location.origin && url.pathname === `/flags/${code.toLowerCase()}.svg`,
      loaded: flag instanceof HTMLImageElement && flag.complete && flag.naturalWidth > 0 && flag.naturalHeight > 0,
      accessible: alt !== null && ((ariaHidden === 'true' && alt === '') || (ariaHidden !== 'true' && alt.trim().length > 0)),
      rendered: box.width > 0 && box.height > 0,
    }
  }))
  const presentCodes = new Set(flags.map(({ code }) => code))
  assert(expectedCodes.every((code) => presentCodes.has(code))
    && flags.every(({ local, loaded, accessible, rendered }) => local && loaded && accessible && rendered),
  `${label} contient un drapeau distant, non chargé, inaccessible ou sans dimensions : ${JSON.stringify(flags)}.`)
  return flags
}

async function measureRecipeNoteSurface(label) {
  await page.waitForSelector('[data-recipe-note]')
  await page.$eval('[data-recipe-note]', (element) => element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }))
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const measurement = await page.$eval('[data-recipe-note]', (element) => {
    const box = element.getBoundingClientRect()
    const input = element.querySelector('[data-recipe-note-input]')
    const inputBox = input?.getBoundingClientRect()
    return {
      left: box.left,
      right: box.right,
      width: box.width,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      viewportWidth: window.innerWidth,
      input: inputBox ? {
        left: inputBox.left,
        right: inputBox.right,
        width: inputBox.width,
        height: inputBox.height,
        scrollWidth: input.scrollWidth,
        clientWidth: input.clientWidth,
        maxLength: input.maxLength,
      } : null,
    }
  })
  assert(measurement.width > 0
    && measurement.left >= -1
    && measurement.right <= measurement.viewportWidth + 1
    && measurement.scrollWidth <= measurement.clientWidth + 1,
  `${label} déborde horizontalement : ${JSON.stringify(measurement)}.`)
  if (measurement.input) {
    assert(measurement.input.left >= measurement.left - 1
      && measurement.input.right <= measurement.right + 1
      && measurement.input.width > 0
      && measurement.input.height >= 96
      && measurement.input.maxLength === 5_000
      && measurement.input.scrollWidth <= measurement.input.clientWidth + 1,
    `Zone de saisie invalide dans ${label} : ${JSON.stringify(measurement)}.`)
  }
  return measurement
}

async function measureRecipeNoteControl(selector, label) {
  await page.waitForSelector(selector, { visible: true })
  await page.$eval(selector, (element) => element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }))
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const measurement = await page.$eval(selector, (element) => {
    const box = element.getBoundingClientRect()
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
    return {
      left: box.left,
      top: box.top,
      right: box.right,
      bottom: box.bottom,
      width: box.width,
      height: box.height,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      hit: hit === element || Boolean(hit && element.contains(hit)),
    }
  })
  assert(measurement.width >= 44 && measurement.height >= 44
    && measurement.left >= -1 && measurement.top >= -1
    && measurement.right <= measurement.viewportWidth + 1
    && measurement.bottom <= measurement.viewportHeight + 1
    && measurement.hit,
  `${label} doit offrir une cible tactile de 44 px, visible et cliquable : ${JSON.stringify(measurement)}.`)
  return measurement
}

const catalogCountryValues = ['all', 'JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP']
const catalogSortValues = ['popular', 'quick', 'alpha', 'country']
const cuisineValues = ['ALL', 'JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP']
const responsiveRecipeNoteText = 'Note responsive · sauce séparée'

function meshiSelectSelectors(name) {
  return {
    root: `[data-meshi-select="${name}"]`,
    trigger: `[data-meshi-select-trigger="${name}"]`,
    menu: `[data-meshi-select-menu="${name}"]`,
  }
}

async function openMeshiSelect(name) {
  const { root, trigger, menu } = meshiSelectSelectors(name)
  await page.waitForSelector(root)
  await page.waitForSelector(trigger)
  await page.$eval(trigger, (element) => element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }))
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const expanded = await page.$eval(trigger, (element) => element.getAttribute('aria-expanded'))
  if (expanded !== 'true') await page.click(trigger)
  await page.waitForSelector(menu, { visible: true })
  await page.waitForFunction((selector) => document.querySelector(selector)?.getAttribute('aria-expanded') === 'true', {}, trigger)
  await page.evaluate((selector) => new Promise((resolve) => {
    let previous
    let stableFrames = 0
    let frames = 0
    const observe = () => {
      const box = document.querySelector(selector)?.getBoundingClientRect()
      if (!box) { resolve(); return }
      const current = [box.left, box.top, box.width, box.height]
      if (previous && current.every((value, index) => Math.abs(value - previous[index]) < 0.25)) stableFrames += 1
      else stableFrames = 0
      previous = current
      frames += 1
      if (stableFrames >= 3 || frames >= 30) resolve()
      else requestAnimationFrame(observe)
    }
    requestAnimationFrame(observe)
  }), menu)
}

async function closeMeshiSelect(name, withEscape = false) {
  const { trigger, menu } = meshiSelectSelectors(name)
  if (withEscape) await page.keyboard.press('Escape')
  else await page.click(trigger)
  await page.waitForFunction((trigger, menu) => {
    const menuElement = document.querySelector(menu)
    return document.querySelector(trigger)?.getAttribute('aria-expanded') === 'false'
      && (!menuElement || getComputedStyle(menuElement).display === 'none')
  }, {}, trigger, menu)
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}

async function meshiSelectSnapshot(name, optionAttribute = 'data-meshi-select-option') {
  const { trigger, menu } = meshiSelectSelectors(name)
  return page.$eval(menu, (menuElement, details) => {
    const box = menuElement.getBoundingClientRect()
    const triggerElement = document.querySelector(details.triggerSelector)
    const options = [...menuElement.querySelectorAll(`[${details.optionAttribute}]`)]
    const style = getComputedStyle(menuElement)
    const optionHitTests = options.map((option) => {
      const optionBox = option.getBoundingClientRect()
      const intersectionLeft = Math.max(optionBox.left, box.left, 0)
      const intersectionTop = Math.max(optionBox.top, box.top, 0)
      const intersectionRight = Math.min(optionBox.right, box.right, window.innerWidth)
      const intersectionBottom = Math.min(optionBox.bottom, box.bottom, window.innerHeight)
      if (intersectionRight <= intersectionLeft || intersectionBottom <= intersectionTop) {
        return { value: option.getAttribute(details.optionAttribute), ok: true, visible: false }
      }
      const hit = document.elementFromPoint(
        (intersectionLeft + intersectionRight) / 2,
        (intersectionTop + intersectionBottom) / 2,
      )
      return {
        value: option.getAttribute(details.optionAttribute),
        ok: hit === option || Boolean(hit && option.contains(hit)),
        visible: true,
        hit: hit?.getAttribute(details.optionAttribute) ?? hit?.className ?? hit?.tagName,
      }
    })
    const triggerBox = triggerElement?.getBoundingClientRect()
    const triggerGap = triggerBox
      ? Math.max(box.top - triggerBox.bottom, triggerBox.top - box.bottom)
      : Number.NEGATIVE_INFINITY
    const menuHit = document.elementFromPoint(
      Math.min(window.innerWidth - 1, Math.max(0, box.left + box.width / 2)),
      Math.min(window.innerHeight - 1, Math.max(0, box.top + Math.min(box.height, 24) / 2)),
    )
    return {
      role: menuElement.getAttribute('role'),
      values: options.map((option) => option.getAttribute(details.optionAttribute)),
      active: options.find((option) => option.getAttribute('aria-selected') === 'true')?.getAttribute(details.optionAttribute),
      roles: options.map((option) => option.getAttribute('role')),
      insideViewport: box.top >= 0 && box.left >= 0
        && box.right <= window.innerWidth && box.bottom <= window.innerHeight,
      internalOverflowContained: menuElement.scrollHeight <= menuElement.clientHeight + 1 || ['auto', 'scroll'].includes(style.overflowY),
      triggerControlsMenu: Boolean(triggerElement?.getAttribute('aria-controls') === menuElement.id),
      clearOfTrigger: triggerGap >= 4,
      menuHitTest: Boolean(menuHit && (menuHit === menuElement || menuElement.contains(menuHit))),
      optionsHitTest: optionHitTests.every(({ ok }) => ok),
      failedOptionHits: optionHitTests.filter(({ ok }) => !ok),
    }
  }, { triggerSelector: trigger, optionAttribute })
}

async function chooseMeshiSelect(name, value) {
  const { trigger, menu } = meshiSelectSelectors(name)
  await openMeshiSelect(name)
  const clicked = await page.evaluate((details) => {
    const menuElement = document.querySelector(details.menuSelector)
    const option = [...(menuElement?.querySelectorAll('[data-meshi-select-option]') ?? [])]
      .find((candidate) => candidate.getAttribute('data-meshi-select-option') === details.value)
    option?.click()
    return Boolean(option)
  }, { menuSelector: menu, value })
  assert(clicked, `Option ${value} introuvable dans le menu ${name}.`)
  await page.waitForFunction((triggerSelector, menuSelector) => {
    const menuElement = document.querySelector(menuSelector)
    return document.querySelector(triggerSelector)?.getAttribute('aria-expanded') === 'false'
      && (!menuElement || getComputedStyle(menuElement).display === 'none')
  }, {}, trigger, menu)
}

async function meshiSelectValues(name) {
  await openMeshiSelect(name)
  const snapshot = await meshiSelectSnapshot(name)
  await closeMeshiSelect(name, true)
  return snapshot
}

async function assertNoNativeSelect(label) {
  const count = await page.$$eval('select', (selects) => selects.length)
  assert(count === 0, `${label} contient encore ${count} <select> natif(s).`)
}

async function openCatalogMenu(kind) {
  await openMeshiSelect(kind)
}

async function closeCatalogMenu(kind, withEscape = false) {
  await closeMeshiSelect(kind, withEscape)
}

async function catalogMenuSnapshot(kind, optionAttribute) {
  return meshiSelectSnapshot(kind, optionAttribute)
}

async function selectCatalogCountry(country) {
  await chooseMeshiSelect('country-filter', country)
  await openCatalogMenu('country-filter')
  const state = await catalogMenuSnapshot('country-filter', 'data-country-filter-option')
  assert(state.active === country && state.insideViewport && state.internalOverflowContained && state.clearOfTrigger
    && state.menuHitTest && state.optionsHitTest,
    `Le pays ${country} devrait être actif dans un menu visible : ${JSON.stringify(state)}.`)
  await closeCatalogMenu('country-filter', true)
}

async function inspectCatalogFilterPanel(label) {
  const filterButton = '.catalog-tools .button--filter'
  if (await page.$eval(filterButton, (button) => button.getAttribute('aria-expanded')) !== 'true') {
    await page.click(filterButton)
  }
  await page.waitForSelector('[data-meshi-select="catalog-category"]')
  await page.waitForSelector('[data-meshi-select="catalog-diet"]')
  await assertNoNativeSelect(`Panneau de filtres ${label}`)
  const category = await meshiSelectValues('catalog-category')
  const diet = await meshiSelectValues('catalog-diet')
  assert(category.values.length >= 1 && category.values[0] === 'Toutes' && category.active === 'Toutes'
    && category.insideViewport && category.clearOfTrigger && category.menuHitTest && category.optionsHitTest,
  `Menu des catégories invalide dans ${label} : ${JSON.stringify(category)}.`)
  assert(diet.values.join('|') === 'Tous|Végétarien|Végétalien|Pescétarien'
    && diet.active === 'Tous' && diet.insideViewport && diet.clearOfTrigger && diet.menuHitTest && diet.optionsHitTest,
  `Menu d’alimentation invalide dans ${label} : ${JSON.stringify(diet)}.`)
  await page.click(filterButton)
  await page.waitForSelector('[data-meshi-select="catalog-category"]', { hidden: true })
}

async function inspectCatalogMenus(label) {
  await assertNoNativeSelect(label)

  await openCatalogMenu('country-filter')
  const country = await catalogMenuSnapshot('country-filter', 'data-country-filter-option')
  assert(country.role === 'listbox'
    && country.values.join('|') === catalogCountryValues.join('|')
    && country.roles.every((role) => role === 'option')
    && catalogCountryValues.includes(country.active)
    && country.insideViewport
    && country.internalOverflowContained
    && country.triggerControlsMenu
    && country.clearOfTrigger
    && country.menuHitTest
    && country.optionsHitTest,
  `Menu pays invalide ou coupé dans ${label} : ${JSON.stringify(country)}.`)
  await closeCatalogMenu('country-filter', true)
  await selectCatalogCountry('IL')

  await openCatalogMenu('sort')
  const sort = await catalogMenuSnapshot('sort', 'data-sort-option')
  assert(sort.role === 'listbox'
    && sort.values.join('|') === catalogSortValues.join('|')
    && sort.roles.every((role) => role === 'option')
    && catalogSortValues.includes(sort.active)
    && sort.insideViewport
    && sort.triggerControlsMenu
    && sort.clearOfTrigger
    && sort.menuHitTest
    && sort.optionsHitTest,
  `Menu de tri invalide ou coupé dans ${label} : ${JSON.stringify(sort)}.`)
  await closeCatalogMenu('sort', true)
  await chooseMeshiSelect('sort', 'quick')
  await openCatalogMenu('sort')
  const selectedSort = await catalogMenuSnapshot('sort', 'data-sort-option')
  assert(selectedSort.active === 'quick' && selectedSort.insideViewport && selectedSort.clearOfTrigger && selectedSort.menuHitTest,
    `Le tri rapide devrait être actif dans ${label} : ${JSON.stringify(selectedSort)}.`)
  await closeCatalogMenu('sort')
  await inspectCatalogFilterPanel(label)
}

let failure

try {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })
  await page.goto(baseUrl, { waitUntil: 'networkidle0' })
  await clickText('Créer mon compte')
  await page.type('input[autocomplete="name"]', 'Responsive')
  await page.type('input[autocomplete="email"]', `responsive-${responsiveSuffix}@example.test`)
  await page.type('input[autocomplete="new-password"]', `meshi-responsive-${responsiveSuffix}`)
  await page.click('.auth-form button[type="submit"]')
  await page.waitForSelector('.home-view')

  const report = []
  for (const [width, height] of viewports) {
    await page.setViewport({ width, height, deviceScaleFactor: 1 })
    await openView('Accueil', '.home-view')
    await assertNoPageOverflow(`Accueil ${width}x${height}`)
    await assertNoNativeSelect(`Accueil ${width}x${height}`)
    const homeStructure = await page.evaluate(() => ({
      scope: document.querySelector('.home-view')?.getAttribute('data-home-scope'),
      weekDays: document.querySelectorAll('.home-week__days > button').length,
      countries: [...document.querySelectorAll('[data-home-country]')].map((tile) => tile.getAttribute('data-home-country')),
    }))
    assert(homeStructure.scope === 'global' && homeStructure.weekDays === 7
      && homeStructure.countries.join('|') === 'JP|TH|CN|KR|DZ|IT|IN|BR|RU|IL|FR|CH|DE|GR|PT|SE|NO|BE|ES|UA|GB|MA|US|CA|AU|VN|MX|BO|NP',
    `Accueil global incomplet en ${width}x${height} : ${JSON.stringify(homeStructure)}.`)
    await assertLocalCountryFlags('.home-view', `Accueil ${width}x${height}`, catalogCountryValues.slice(1))
    const navigation = await measureFixedElement('.app-nav')
    assertInsideViewport(navigation, `navigation ${width}x${height}`)
    const navigationStructure = await page.$eval('.app-nav', (element) => ({
      sections: element.querySelectorAll('.app-nav__items > button').length,
      countrySelectors: element.querySelectorAll('[data-country-trigger], [data-country-filter-trigger], [data-country-filter]').length,
    }))
    assert(navigationStructure.sections === 7 && navigationStructure.countrySelectors === 0,
      `Sept rubriques, avec Social au centre et sans sélecteur de pays, sont attendues en ${width}x${height} : ${JSON.stringify(navigationStructure)}.`)

    for (const [label, selector] of [
      ['Recettes', '.catalog-view'],
      ['Planning', '.planner-view'],
      ['Social', '.social-view'],
      ['Courses', '.shopping-view'],
      ['Favoris', '.catalog-view'],
      ['Profil', '.profile-view--ig'],
    ]) {
      await openView(label, selector)
      await assertNoPageOverflow(`${label} ${width}x${height}`)
      await assertNoNativeSelect(`${label} ${width}x${height}`)
      if (label === 'Recettes') {
        await inspectCatalogMenus(`Recettes ${width}x${height}`)
        await page.waitForFunction(() => document.querySelector('.results-heading strong')?.textContent?.replace(/\D/g, '') === '800')
        const catalogState = await page.$eval('.catalog-view', (element) => ({
          count: Number(element.querySelector('.catalog-count strong')?.textContent?.trim()),
        }))
        assert(catalogState.count === 800,
          `Catalogue israélien incomplet en ${width}x${height} : ${JSON.stringify(catalogState)}.`)
      }
      if (label === 'Favoris') {
        await inspectCatalogMenus(`Favoris ${width}x${height}`)
      }
      if (label === 'Social') {
        await page.click('[data-social-create]')
        await page.waitForSelector('[data-social-create-story]', { visible: true })
        // Le panneau « Créer » monte du bas : attendre la fin de l’animation.
        await new Promise((resolve) => setTimeout(resolve, 450))
        await page.$eval('[data-social-create-story]', (element) => element.click())
        // Le compte du test est connecté : le créateur doit s’ouvrir (un message
        // d’accueil encore affiché ne doit pas être pris pour un refus).
        await page.waitForSelector('[data-social-story-composer]', { visible: true })
        {
          await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
          await new Promise((resolve) => setTimeout(resolve, 350))
          await assertNoPageOverflow(`Créateur Social ${width}x${height}`)
          const composer = await page.evaluate(() => {
            const form = document.querySelector('[data-social-story-composer]')
            const camera = form?.querySelector('[data-story-camera-input]')
            const gallery = form?.querySelector('[data-story-gallery-input]')
            const shutter = form?.querySelector('[data-creator-shutter]')?.getBoundingClientRect()
            const box = form?.getBoundingClientRect()
            return {
              left: box?.left ?? -1,
              top: box?.top ?? -1,
              right: box?.right ?? Number.POSITIVE_INFINITY,
              bottom: box?.bottom ?? Number.POSITIVE_INFINITY,
              viewportWidth: window.innerWidth,
              viewportHeight: window.innerHeight,
              shutterBottom: shutter?.bottom ?? Number.POSITIVE_INFINITY,
              cameraCapture: camera?.getAttribute('capture'),
              cameraAccept: camera?.getAttribute('accept'),
              galleryAccept: gallery?.getAttribute('accept'),
            }
          })
          assert(composer.left >= -1 && composer.top >= -1
            && composer.right <= composer.viewportWidth + 1 && composer.bottom <= composer.viewportHeight + 1
            && composer.shutterBottom <= composer.viewportHeight + 1
            && composer.cameraCapture === 'environment'
            && composer.cameraAccept === 'image/*' && composer.galleryAccept === 'image/*',
          `Créateur Social invalide en ${width}x${height} : ${JSON.stringify(composer)}.`)
          await page.click('[data-social-story-composer] button[aria-label="Fermer"]')
          await page.waitForSelector('[data-social-story-composer]', { hidden: true })
        }
      }
      if (label === 'Profil' && ((width === 320 && height === 568) || (width === 820 && height === 1180) || (width === 1920 && height === 1080))) {
        // Réglages : page « Paramètres et activité », ouverte par le menu ☰ du profil.
        await page.click('[data-profile-settings]')
        await page.waitForSelector('.profile-view')
        await assertNoPageOverflow(`Paramètres ${width}x${height}`)
        for (const [name, expectedValues] of [
          ['profile-household', ['1', '2', '3', '4', '5', '6', '7', '8']],
          ['profile-max-time', ['20', '30', '45', '60', '90']],
          ['profile-diet', ['Tous', 'Végétarien', 'Végétalien', 'Pescétarien']],
          ['profile-budget', ['Tous', 'Petit', 'Moyen', 'Généreux']],
          ['profile-variety', ['Douce', 'Équilibrée', 'Maximale']],
        ]) {
          const menu = await meshiSelectValues(name)
          assert(menu.values.join('|') === expectedValues.join('|')
            && menu.insideViewport && menu.clearOfTrigger && menu.menuHitTest && menu.optionsHitTest,
          `Menu ${name} invalide en ${width}x${height} : ${JSON.stringify(menu)}.`)
        }
      }
      if (label === 'Planning') {
        await new Promise((resolve) => setTimeout(resolve, 450))
        const plannerTop = await page.evaluate(() => {
          const intro = document.querySelector('.planner-intro')?.getBoundingClientRect()
          const title = document.querySelector('.planner-intro h1')?.getBoundingClientRect()
          return {
            scrollY: window.scrollY,
            introTop: intro?.top ?? -1,
            introBottom: intro?.bottom ?? -1,
            titleTop: title?.top ?? -1,
            titleBottom: title?.bottom ?? -1,
          }
        })
        assert(plannerTop.scrollY <= 48 && plannerTop.titleTop >= 0 && plannerTop.titleBottom <= height,
          `Le haut du planning est coupé à l’ouverture en ${width}x${height} : ${JSON.stringify(plannerTop)}.`)
        const plannerStructure = await page.evaluate(() => ({
          countSections: document.querySelectorAll('.planner-extra-meals').length,
          countControls: document.querySelectorAll('.planner-view .meal-count-control').length,
          addTriggers: document.querySelectorAll('[data-planner-add-meal]').length,
          addMenus: document.querySelectorAll('[data-add-meal-menu]').length,
          mobileSlots: document.querySelectorAll('.mobile-plan-slots .plan-slot').length,
          desktopRows: document.querySelectorAll('.desktop-week-calendar .week-calendar__meal').length,
          addControlIsLast: (() => {
            const planner = document.querySelector('.planner-view')
            const trigger = document.querySelector('[data-planner-add-meal]')
            return Boolean(planner && trigger && planner.lastElementChild === trigger.closest('.planner-add-slot'))
          })(),
          trigger: (() => {
            const element = document.querySelector('[data-planner-add-meal]')
            const box = element?.getBoundingClientRect()
            return {
              iconCount: element?.querySelectorAll('svg').length ?? 0,
              width: box?.width ?? 0,
              height: box?.height ?? 0,
            }
          })(),
        }))
        assert(plannerStructure.countSections === 0 && plannerStructure.countControls === 0
          && plannerStructure.addTriggers === 1 && plannerStructure.addMenus === 0
          && plannerStructure.mobileSlots === 5 && plannerStructure.desktopRows === 5
          && plannerStructure.addControlIsLast && plannerStructure.trigger.iconCount === 1
          && plannerStructure.trigger.width > 0 && plannerStructure.trigger.width <= 48
          && plannerStructure.trigger.height > 0 && plannerStructure.trigger.height <= 48,
          `Planning incomplet en ${width}x${height} : ${JSON.stringify(plannerStructure)}.`)

        const removableModules = await page.evaluate(() => {
          const isVisible = (element) => {
            const style = getComputedStyle(element)
            const box = element.getBoundingClientRect()
            return style.display !== 'none' && style.visibility !== 'hidden' && box.width > 0 && box.height > 0
          }
          const flexibleRows = [
            ...document.querySelectorAll('.mobile-plan-slots .plan-slot[data-meal="snack"], .mobile-plan-slots .plan-slot[data-meal="dessert"]'),
            ...document.querySelectorAll('.desktop-week-calendar [data-meal-row="snack"], .desktop-week-calendar [data-meal-row="dessert"]'),
          ].filter(isVisible)
          const buttons = [...document.querySelectorAll('[data-remove-meal]')]
            .filter(isVisible)
            .map((button) => ({ meal: button.getAttribute('data-remove-meal'), surface: button.getAttribute('data-remove-surface') }))
          return { flexibleRows: flexibleRows.length, buttons }
        })
        assert(removableModules.flexibleRows >= 2
          && removableModules.buttons.length >= removableModules.flexibleRows
          && removableModules.buttons.every(({ meal, surface }) => (meal === 'snack' || meal === 'dessert') && (surface === 'mobile' || surface === 'desktop')),
        `Boutons de suppression invalides en ${width}x${height} : ${JSON.stringify(removableModules)}.`)
        for (let index = 0; index < removableModules.buttons.length; index += 1) {
          await page.evaluate((buttonIndex) => {
            const isVisible = (element) => {
              const style = getComputedStyle(element)
              const box = element.getBoundingClientRect()
              return style.display !== 'none' && style.visibility !== 'hidden' && box.width > 0 && box.height > 0
            }
            const button = [...document.querySelectorAll('[data-remove-meal]')].filter(isVisible)[buttonIndex]
            button?.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'center' })
          }, index)
          await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
          const removableButton = await page.evaluate((buttonIndex) => {
            const isVisible = (element) => {
              const style = getComputedStyle(element)
              const box = element.getBoundingClientRect()
              return style.display !== 'none' && style.visibility !== 'hidden' && box.width > 0 && box.height > 0
            }
            const button = [...document.querySelectorAll('[data-remove-meal]')].filter(isVisible)[buttonIndex]
            const box = button?.getBoundingClientRect()
            const moduleBox = button?.closest('.plan-slot, .week-calendar__meal')?.getBoundingClientRect()
            return {
              left: box?.left ?? -1,
              top: box?.top ?? -1,
              right: box?.right ?? Number.POSITIVE_INFINITY,
              bottom: box?.bottom ?? Number.POSITIVE_INFINITY,
              insideModule: Boolean(box && moduleBox
                && box.left >= moduleBox.left - 1 && box.top >= moduleBox.top - 1
                && box.right <= moduleBox.right + 1 && box.bottom <= moduleBox.bottom + 1),
              viewportWidth: window.innerWidth,
              viewportHeight: window.innerHeight,
            }
          }, index)
          assert(removableButton.left >= -1 && removableButton.top >= -1
            && removableButton.right <= removableButton.viewportWidth + 1
            && removableButton.bottom <= removableButton.viewportHeight + 1
            && removableButton.insideModule,
          `Bouton de suppression coupé en ${width}x${height} : ${JSON.stringify(removableButton)}.`)
        }

        if ((width === 320 && height === 568) || (width === 820 && height === 1180) || (width === 1920 && height === 1080)) {
          await page.$eval('.plan-slot--empty .empty-slot-button', (button) => button.click())
          await page.waitForSelector('[data-meshi-select="picker-country"]')
          await assertNoNativeSelect(`Choix manuel ${width}x${height}`)
          const manualCountry = await meshiSelectValues('picker-country')
          assert(manualCountry.values.join('|') === cuisineValues.join('|')
            && manualCountry.insideViewport && manualCountry.clearOfTrigger && manualCountry.menuHitTest && manualCountry.optionsHitTest,
          `Pays manuels incomplets ou menu masqué en ${width}x${height} : ${JSON.stringify(manualCountry)}.`)
          await chooseMeshiSelect('picker-country', 'RU')
          await page.waitForFunction(() => {
            const labels = [...document.querySelectorAll('.picker-list > button small')]
            return labels.length > 0 && labels.every((label) => label.textContent?.includes('Russie'))
          })
          await new Promise((resolve) => setTimeout(resolve, 350))
          const pickerPanel = await measureFixedElement('.modal-panel')
          assertInsideViewport({ ...pickerPanel, buttons: [] }, `sélecteur manuel de pays ${width}x${height}`)
          await page.keyboard.press('Escape')
          await page.waitForSelector('[data-meshi-select="picker-country"]', { hidden: true })

          await page.click('.planner-intro .button--primary')
          await page.waitForSelector('.auto-plan-settings')
          await assertNoNativeSelect(`Génération automatique ${width}x${height}`)
          const autoPeriods = await page.$$eval('.auto-plan-periods button', (buttons) => buttons.map((button) => button.textContent?.trim()))
          const autoCountry = await meshiSelectValues('auto-plan-cuisine')
          assert(autoPeriods.join('|') === 'Jour|Semaine|Mois'
            && autoCountry.values.join('|') === cuisineValues.join('|')
            && autoCountry.insideViewport && autoCountry.clearOfTrigger && autoCountry.menuHitTest && autoCountry.optionsHitTest,
          `Génération multi-pays incomplète en ${width}x${height} : ${JSON.stringify({ autoPeriods, autoCountry })}.`)
          for (const [name, expectedValues] of [
            ['auto-plan-household', ['1', '2', '3', '4', '5', '6', '7', '8']],
            ['auto-plan-max-time', ['20', '30', '45', '60', '90']],
            ['auto-plan-diet', ['Tous', 'Végétarien', 'Végétalien', 'Pescétarien']],
            ['auto-plan-variety', ['Douce', 'Équilibrée', 'Maximale']],
          ]) {
            const menu = await meshiSelectValues(name)
            assert(menu.values.join('|') === expectedValues.join('|')
              && menu.insideViewport && menu.clearOfTrigger && menu.menuHitTest && menu.optionsHitTest,
            `Menu ${name} invalide en ${width}x${height} : ${JSON.stringify(menu)}.`)
          }

          await page.$$eval('.auto-plan-periods button', (buttons) => buttons.find((button) => button.textContent?.trim() === 'Jour')?.click())
          assert(await page.$$eval('[data-meshi-select^="auto-plan-day-"]', (controls) => controls.length) === 0,
            `La période Jour ne doit exposer qu’un jour en ${width}x${height}.`)
          await page.$$eval('.auto-plan-periods button', (buttons) => buttons.find((button) => button.textContent?.trim() === 'Semaine')?.click())
          assert(await page.$$eval('[data-meshi-select^="auto-plan-day-"]', (controls) => controls.length) === 7,
            `La période Semaine doit exposer 7 jours en ${width}x${height}.`)
          if (!await page.$eval('.auto-plan-days', (details) => details.open)) {
            await page.click('.auto-plan-days > summary')
          }
          await chooseMeshiSelect('auto-plan-cuisine', 'IL')
          const dailyCuisineNames = await page.$$eval('[data-meshi-select^="auto-plan-day-"]', (controls) => (
            controls.map((control) => control.getAttribute('data-meshi-select'))
          ))
          await chooseMeshiSelect(dailyCuisineNames[0], 'JP')
          await chooseMeshiSelect(dailyCuisineNames[1], 'TH')
          const mixedDayValues = []
          for (const name of dailyCuisineNames.slice(0, 3)) {
            mixedDayValues.push((await meshiSelectValues(name)).active)
          }
          assert(mixedDayValues.join('|') === 'JP|TH|IL',
            `Le mélange jour par jour est invalide en ${width}x${height} : ${mixedDayValues.join(', ')}.`)
          await page.$$eval('.auto-plan-periods button', (buttons) => buttons.find((button) => button.textContent?.trim() === 'Mois')?.click())
          const monthDays = await page.$$eval('[data-meshi-select^="auto-plan-day-"]', (controls) => controls.length)
          assert(monthDays >= 28 && monthDays <= 31,
            `La période Mois doit exposer 28 à 31 jours en ${width}x${height}, reçu ${monthDays}.`)
          await new Promise((resolve) => setTimeout(resolve, 350))
          const autoPanel = await measureFixedElement('.modal-panel')
          assertInsideViewport({ ...autoPanel, buttons: [] }, `génération multi-pays ${width}x${height}`)
          await page.keyboard.press('Escape')
          await page.waitForSelector('.auto-plan-settings', { hidden: true })
        }

        await page.$eval('[data-planner-add-meal]', (element) => element.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'center' }))
        await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        const addTrigger = await measureFixedElement('[data-planner-add-meal]')
        assertInsideViewport(addTrigger, `bouton d’ajout planning ${width}x${height}`)
        await page.click('[data-planner-add-meal]')
        await page.waitForSelector('[data-add-meal-menu]', { visible: true })
        const addMenuStructure = await page.$$eval('[data-add-meal-menu] [data-add-meal]', (buttons) => buttons.map((button) => ({
          meal: button.getAttribute('data-add-meal'),
          label: button.querySelector('strong')?.textContent?.trim(),
        })))
        assert(addMenuStructure.length === 2
          && addMenuStructure.map(({ meal }) => meal).join('|') === 'snack|dessert'
          && addMenuStructure.map(({ label: optionLabel }) => optionLabel).join('|') === 'Ajouter un goûter|Ajouter un dessert',
        `Menu d’ajout incomplet en ${width}x${height} : ${JSON.stringify(addMenuStructure)}.`)
        const addMenu = await measureFixedElement('[data-add-meal-menu]')
        assertInsideViewport(addMenu, `menu d’ajout planning ${width}x${height}`)
        assert(addMenu.bottom <= addTrigger.top - 1,
          `Le menu d’ajout ne s’ouvre pas au-dessus du + en ${width}x${height} : ${JSON.stringify({ addMenu, addTrigger })}.`)
        await page.keyboard.press('Escape')
        await page.waitForSelector('[data-add-meal-menu]', { hidden: true })
      }
    }

    await openView('Recettes', '.catalog-view')
    await selectCatalogCountry('IL')
    await page.waitForFunction(() => document.querySelectorAll('.recipe-grid .recipe-card').length > 0)
    const mealFilters = await page.$$eval('.meal-chips button', (buttons) => buttons.map((button) => button.textContent?.trim()))
    assert(mealFilters.join('|') === 'Tous les repas|Matin|Midi|Goûter|Soir|Dessert',
      `Filtres repas incomplets en ${width}x${height} : ${mealFilters.join(', ')}.`)
    await page.click('.recipe-card .recipe-card__open')
    await page.waitForSelector('.recipe-detail')
    await assertNoPageOverflow(`Fiche ${width}x${height}`)
    await assertNoNativeSelect(`Fiche ${width}x${height}`)

    const recipeDetailCountry = await page.$eval('.recipe-detail', (element) => element.getAttribute('data-country'))
    assert(recipeDetailCountry === 'IL',
      `La fiche responsive devrait être israélienne en ${width}x${height}, reçu ${recipeDetailCountry}.`)
    await page.waitForSelector('[data-recipe-country-tag]', { visible: true })
    await page.$eval('[data-recipe-country-tag]', (element) => element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }))
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const recipeCountryTag = await page.$eval('[data-recipe-country-tag]', (element) => {
      const box = element.getBoundingClientRect()
      const tags = element.parentElement
      const tagsBox = tags?.getBoundingClientRect()
      const style = getComputedStyle(element)
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
      return {
        dataCountry: element.getAttribute('data-country'),
        text: element.textContent?.replace(/\s+/g, ' ').trim() ?? '',
        count: document.querySelectorAll('[data-recipe-country-tag]').length,
        firstInTags: tags?.classList.contains('detail-tags') === true && tags.firstElementChild === element,
        left: box.left,
        top: box.top,
        right: box.right,
        bottom: box.bottom,
        width: box.width,
        height: box.height,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        insideTags: Boolean(tagsBox
          && box.left >= tagsBox.left - 1 && box.top >= tagsBox.top - 1
          && box.right <= tagsBox.right + 1 && box.bottom <= tagsBox.bottom + 1),
        noInternalOverflow: element.scrollWidth <= element.clientWidth + 1
          && element.scrollHeight <= element.clientHeight + 1,
        visible: style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0,
        hit: hit === element || Boolean(hit && element.contains(hit)),
      }
    })
    assert(recipeCountryTag.count === 1
      && recipeCountryTag.dataCountry === recipeDetailCountry
      && recipeCountryTag.text.includes('Israël')
      && recipeCountryTag.firstInTags
      && recipeCountryTag.width > 0 && recipeCountryTag.height > 0
      && recipeCountryTag.left >= -1 && recipeCountryTag.top >= -1
      && recipeCountryTag.right <= recipeCountryTag.viewportWidth + 1
      && recipeCountryTag.bottom <= recipeCountryTag.viewportHeight + 1
      && recipeCountryTag.insideTags && recipeCountryTag.noInternalOverflow
      && recipeCountryTag.visible && recipeCountryTag.hit,
    `Le tag pays est absent, mal placé ou coupé en ${width}x${height} : ${JSON.stringify(recipeCountryTag)}.`)
    await assertLocalCountryFlags('.detail-tags', `Tag pays ${width}x${height}`, ['IL'])

    await page.waitForSelector('[data-recipe-note]')
    const recipeNoteCount = await page.$$eval('[data-recipe-note]', (notes) => notes.length)
    assert(recipeNoteCount === 1,
      `Une seule note personnelle est attendue sur la fiche ${width}x${height}, reçu ${recipeNoteCount}.`)
    const recipeNotePlacement = await page.$eval('[data-recipe-note]', (element) => {
      const tipCard = element.parentElement?.querySelector(':scope > .tip-card')
      return {
        inDetailMain: element.parentElement?.classList.contains('detail-main') ?? false,
        directlyAfterTip: element.previousElementSibling === tipCard,
      }
    })
    assert(recipeNotePlacement.inDetailMain && recipeNotePlacement.directlyAfterTip,
      `La note doit suivre immédiatement l’astuce dans .detail-main en ${width}x${height} : ${JSON.stringify(recipeNotePlacement)}.`)
    if (await page.$('[data-recipe-note-add]')) {
      await measureRecipeNoteSurface(`bloc note vide ${width}x${height}`)
      await measureRecipeNoteControl('[data-recipe-note-add]', `bouton ajouter une note ${width}x${height}`)
      await page.click('[data-recipe-note-add]')
      await page.waitForSelector('[data-recipe-note-input]', { visible: true })
      await measureRecipeNoteSurface(`éditeur de note ${width}x${height}`)
      await measureRecipeNoteControl('[data-recipe-note-save]', `bouton enregistrer la note ${width}x${height}`)
      await measureRecipeNoteControl('[data-recipe-note-cancel]', `bouton annuler la note ${width}x${height}`)
      await page.$eval('[data-recipe-note-input]', (element) => element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }))
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      await page.click('[data-recipe-note-input]')
      await page.type('[data-recipe-note-input]', responsiveRecipeNoteText)
      await measureRecipeNoteControl('[data-recipe-note-save]', `bouton enregistrer la première note ${width}x${height}`)
      await page.click('[data-recipe-note-save]')
      await page.waitForSelector('[data-recipe-note-edit]', { visible: true })
    }

    await page.waitForFunction((text) => document.querySelector('[data-recipe-note]')?.textContent?.includes(text), {}, responsiveRecipeNoteText)
    const noteLayout = await measureRecipeNoteSurface(`bloc note enregistré ${width}x${height}`)
    await measureRecipeNoteControl('[data-recipe-note-edit]', `bouton modifier la note ${width}x${height}`)
    await measureRecipeNoteControl('[data-recipe-note-delete]', `bouton supprimer la note ${width}x${height}`)

    await page.click('[data-recipe-note-delete]')
    await page.waitForSelector('[data-recipe-note-confirm-delete]', { visible: true })
    await measureRecipeNoteSurface(`confirmation de suppression de note ${width}x${height}`)
    await measureRecipeNoteControl('[data-recipe-note-confirm-delete]', `bouton confirmer la suppression de note ${width}x${height}`)
    await measureRecipeNoteControl('[data-recipe-note-keep]', `bouton conserver la note ${width}x${height}`)
    await page.click('[data-recipe-note-keep]')
    await page.waitForSelector('[data-recipe-note-edit]', { visible: true })

    await measureRecipeNoteControl('[data-recipe-note-edit]', `bouton rouvrir l’édition de note ${width}x${height}`)
    await page.click('[data-recipe-note-edit]')
    await page.waitForSelector('[data-recipe-note-input]', { visible: true })
    const noteInputValue = await page.$eval('[data-recipe-note-input]', (input) => input.value)
    assert(noteInputValue === responsiveRecipeNoteText,
      `Le texte de note n’est pas restauré dans l’éditeur en ${width}x${height} : ${noteInputValue}.`)
    await measureRecipeNoteSurface(`édition de note ${width}x${height}`)
    await measureRecipeNoteControl('[data-recipe-note-save]', `bouton enregistrer l’édition ${width}x${height}`)
    await measureRecipeNoteControl('[data-recipe-note-cancel]', `bouton annuler l’édition ${width}x${height}`)
    await page.click('[data-recipe-note-cancel]')
    await page.waitForSelector('[data-recipe-note-input]', { hidden: true })
    await page.waitForSelector('[data-recipe-note-edit]', { visible: true })
    await assertNoPageOverflow(`Bloc note de fiche ${width}x${height}`)

    const detailNavigation = await measureFixedElement('.app-nav')
    assert(detailNavigation.display !== 'none', `Navigation absente de la fiche ${width}x${height}.`)
    assertInsideViewport(detailNavigation, `navigation fiche ${width}x${height}`)
    const action = await measureFixedElement('.detail-mobile-action')
    const desktopDetail = width >= 1100 || (width >= 960 && width > height)
    if (desktopDetail) {
      assert(action.display === 'none', `Barre mobile visible sur fiche desktop ${width}x${height}.`)
    } else {
      assert(action.display !== 'none', `Barre mobile absente sur fiche ${width}x${height}.`)
      assertInsideViewport(action, `actions fiche ${width}x${height}`)
      const detailTopbar = await measureFixedElement('.detail-topbar')
      assert(action.top >= detailTopbar.bottom + 4,
        `Actions de fiche trop proches des contrôles hauts en ${width}x${height}.`)
      assert(action.bottom <= detailNavigation.top - 4,
        `Actions et navigation se chevauchent sur la fiche ${width}x${height}.`)
    }

    await page.$eval('.recipe-video-search', (element) => element.scrollIntoView({ block: 'center' }))
    await page.waitForFunction(() => document.querySelectorAll('.recipe-video-search__actions a').length === 3)
    const videoButtons = await page.$$eval('.recipe-video-search__actions a', (links) => links.map((link) => {
      const box = link.getBoundingClientRect()
      const platform = link.getAttribute('data-video-platform')
      const url = new URL(link.href)
      const query = url.searchParams.get(platform === 'youtube' ? 'search_query' : 'q') ?? url.pathname
      return {
        platform,
        query,
        origin: url.origin,
        pathname: url.pathname,
        imageMode: url.searchParams.get('tbm'),
        target: link.getAttribute('target'),
        rel: link.getAttribute('rel'),
        left: box.left,
        top: box.top,
        right: box.right,
        bottom: box.bottom,
        width: box.width,
      }
    }))
    assert(videoButtons.length === 3 && videoButtons.every((button) => button.left >= 0 && button.right <= width + 1 && button.width > 0),
      `Boutons de recherche coupés en ${width}x${height} : ${JSON.stringify(videoButtons)}.`)
    assert(videoButtons.every(({ query }) => query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').includes('recette israelienne')),
      `Recherches non israéliennes en ${width}x${height} : ${JSON.stringify(videoButtons)}.`)
    const googleImagesButton = videoButtons.find(({ platform }) => platform === 'google-images')
    assert(Boolean(
      googleImagesButton?.origin === 'https://www.google.com'
        && googleImagesButton.pathname === '/search'
        && googleImagesButton.imageMode === 'isch'
        && googleImagesButton.target === '_blank'
        && googleImagesButton.rel?.split(/\s+/).includes('noopener')
        && googleImagesButton.rel?.split(/\s+/).includes('noreferrer')
    ), `Lien Google Images invalide en ${width}x${height} : ${JSON.stringify(googleImagesButton)}.`)

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    const ending = await page.evaluate(() => {
      const content = document.querySelector('.detail-related') ?? document.querySelector('.detail-content')
      const navigationElement = document.querySelector('.app-nav')
      const contentBottom = content?.getBoundingClientRect().bottom ?? 0
      const availableBottom = navigationElement?.getBoundingClientRect().top ?? window.innerHeight
      return { contentBottom, availableBottom }
    })
    assert(ending.contentBottom <= ending.availableBottom + 1,
      `Fin de fiche masquée en ${width}x${height} : ${JSON.stringify(ending)}.`)

    if ((width === 320 && height === 568) || (width === 820 && height === 1180) || (width === 1920 && height === 1080)) {
      await page.screenshot({ path: `/tmp/meshi-responsive-${width}x${height}.png` })
    }
    await openView('Recettes', '.catalog-view')
    const recipeHash = await page.evaluate(() => window.location.hash)
    assert(recipeHash === '', `La navigation n’a pas fermé la fiche en ${width}x${height} : ${recipeHash}.`)
    report.push({
      width,
      height,
      navigationBottomGap: Math.round(height - navigation.bottom),
      detailNavigationVisible: detailNavigation.display !== 'none',
      detailAction: action.display,
      recipeNoteWidth: Math.round(noteLayout.width),
    })
  }

  assert(errors.length === 0, `Erreurs navigateur : ${errors.join(' | ')}`)
  console.log(JSON.stringify({ status: 'ok', viewports: report }, null, 2))
} catch (error) {
  await page.screenshot({ path: '/tmp/meshi-responsive-echec.png' }).catch(() => undefined)
  error.message = `${error.message} (écran au moment de l’échec : /tmp/meshi-responsive-echec.png, ${page.viewport()?.width}x${page.viewport()?.height})`
  failure = error
} finally {
  const chromeProcess = browser.process()
  const closeAttempt = browser.close().catch(() => undefined)
  await Promise.race([closeAttempt, new Promise((resolve) => setTimeout(resolve, 5_000))])
  if (browser.connected) browser.disconnect()
  if (chromeProcess && chromeProcess.exitCode === null) chromeProcess.kill('SIGKILL')
}

if (failure) {
  console.error(failure)
  process.exit(1)
}
process.exit(0)
