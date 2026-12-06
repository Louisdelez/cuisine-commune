import puppeteer from 'puppeteer-core'
import { browserPath } from './browser-path.mjs'

const baseUrl = process.env.CUISINE_COMMUNE_URL ?? process.env.MIATLAS_URL ?? process.env.MESHI_URL ?? 'http://127.0.0.1:4173'
const chromePath = browserPath()

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})

const page = await browser.newPage()
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })
const browserErrors = []
page.on('console', (message) => {
  const text = message.text()
  // A fresh browser has no HttpOnly session cookie yet; the deliberate 401
  // from /api/auth/session is rendered by Chrome as this generic console line.
  if (message.type() === 'error' && !/Failed to load resource:.*401 \(Unauthorized\)/.test(text)) browserErrors.push(text)
})
page.on('pageerror', (error) => browserErrors.push(error.message))

async function clickText(text) {
  const clicked = await page.evaluate((label) => {
    const element = [...document.querySelectorAll('button, a')].find((candidate) =>
      candidate.textContent?.trim() === label
      || [...candidate.children].some((child) => child.textContent?.trim() === label),
    )
    if (!element) return false
    element.click()
    return true
  }, text)
  if (!clicked) throw new Error(`Élément introuvable : ${text}`)
}

async function assert(condition, message) {
  if (!condition) throw new Error(message)
}

async function clickCentered(targetPage, selector) {
  await targetPage.waitForSelector(selector, { visible: true })
  await targetPage.$eval(selector, (element) => element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }))
  await targetPage.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const clickable = await targetPage.$eval(selector, (element) => {
    const box = element.getBoundingClientRect()
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
    return hit === element || Boolean(hit && element.contains(hit))
  })
  await assert(clickable, `Contrôle masqué ou non cliquable : ${selector}.`)
  await targetPage.click(selector)
}

async function assertLocalCountryFlags(targetPage, rootSelector, label, expectedCodes = []) {
  await targetPage.waitForFunction((selector, codes) => {
    const root = document.querySelector(selector)
    const flags = root ? [...root.querySelectorAll('[data-country-flag]')] : []
    const presentCodes = new Set(flags.map((flag) => flag.getAttribute('data-country-flag')))
    return flags.length > 0
      && codes.every((code) => presentCodes.has(code))
      && flags.every((flag) => flag instanceof HTMLImageElement && flag.complete && flag.naturalWidth > 0 && flag.naturalHeight > 0)
  }, {}, rootSelector, expectedCodes)
  const flags = await targetPage.$eval(rootSelector, (root) => [...root.querySelectorAll('[data-country-flag]')].map((flag) => {
    const code = flag.getAttribute('data-country-flag') ?? ''
    const source = flag.getAttribute('src') ?? ''
    const url = new URL(source, window.location.href)
    const alt = flag.getAttribute('alt')
    const ariaHidden = flag.getAttribute('aria-hidden')
    return {
      code,
      source,
      local: url.origin === window.location.origin && url.pathname === `/flags/${code.toLowerCase()}.svg`,
      loaded: flag instanceof HTMLImageElement && flag.complete && flag.naturalWidth > 0 && flag.naturalHeight > 0,
      accessible: alt !== null && ((ariaHidden === 'true' && alt === '') || (ariaHidden !== 'true' && alt.trim().length > 0)),
    }
  }))
  const presentCodes = new Set(flags.map(({ code }) => code))
  await assert(expectedCodes.every((code) => presentCodes.has(code))
    && flags.every(({ local, loaded, accessible }) => local && loaded && accessible),
  `${label} contient un drapeau distant, non chargé ou inaccessible : ${JSON.stringify(flags)}.`)
  return flags
}

const catalogCountryValues = ['all', 'JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP']
const catalogSortValues = ['popular', 'quick', 'alpha', 'country']
const cuisineValues = ['ALL', 'JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP']
const primaryRecipeNoteText = 'Test Aiko · sauce à part · moins épicé'
const smokeSuffix = `${Date.now().toString(36)}-${process.pid.toString(36)}`
const smokeEmail = `aiko-${smokeSuffix}@example.test`
const smokePassword = `meshi-test-${smokeSuffix}`

function meshiSelectSelectors(name) {
  return {
    root: `[data-meshi-select="${name}"]`,
    trigger: `[data-meshi-select-trigger="${name}"]`,
    menu: `[data-meshi-select-menu="${name}"]`,
  }
}

async function openMeshiSelect(targetPage, name) {
  const { root, trigger, menu } = meshiSelectSelectors(name)
  await targetPage.waitForSelector(root)
  await targetPage.waitForSelector(trigger)
  await targetPage.$eval(trigger, (element) => element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }))
  await targetPage.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const expanded = await targetPage.$eval(trigger, (element) => element.getAttribute('aria-expanded'))
  if (expanded !== 'true') await targetPage.click(trigger)
  await targetPage.waitForSelector(menu, { visible: true })
  await targetPage.waitForFunction((selector) => document.querySelector(selector)?.getAttribute('aria-expanded') === 'true', {}, trigger)
  await targetPage.waitForFunction((selector) => {
    const menuElement = document.querySelector(selector)
    const options = [...(menuElement?.querySelectorAll('[data-meshi-select-option]') ?? [])]
    return options.length > 0 && options.every((option) => {
      const style = getComputedStyle(option)
      return style.visibility === 'visible' && style.display !== 'none' && style.pointerEvents !== 'none'
    })
  }, {}, menu)
}

async function closeMeshiSelect(targetPage, name, withEscape = false) {
  const { trigger, menu } = meshiSelectSelectors(name)
  if (withEscape) await targetPage.keyboard.press('Escape')
  else await targetPage.click(trigger)
  await targetPage.waitForFunction((triggerSelector, menuSelector) => {
    const menuElement = document.querySelector(menuSelector)
    return document.querySelector(triggerSelector)?.getAttribute('aria-expanded') === 'false'
      && (!menuElement || getComputedStyle(menuElement).display === 'none')
  }, {}, trigger, menu)
  await targetPage.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}

async function meshiSelectSnapshot(targetPage, name, optionAttribute = 'data-meshi-select-option') {
  const { trigger, menu } = meshiSelectSelectors(name)
  return targetPage.$eval(menu, (menuElement, details) => {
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
      const optionStyle = getComputedStyle(option)
      return {
        value: option.getAttribute(details.optionAttribute),
        ok: hit === option || Boolean(hit && option.contains(hit)),
        visible: true,
        hit: hit?.getAttribute(details.optionAttribute) ?? hit?.className ?? hit?.tagName,
        box: { left: optionBox.left, top: optionBox.top, right: optionBox.right, bottom: optionBox.bottom },
        pointerEvents: optionStyle.pointerEvents,
        display: optionStyle.display,
        visibility: optionStyle.visibility,
        disabled: option.hasAttribute('disabled'),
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

async function chooseMeshiSelect(targetPage, name, value) {
  const { trigger, menu } = meshiSelectSelectors(name)
  await openMeshiSelect(targetPage, name)
  const optionHandles = await targetPage.$$(`${menu} [data-meshi-select-option]`)
  let optionHandle = null
  for (const handle of optionHandles) {
    const optionValue = await handle.evaluate((option) => option.getAttribute('data-meshi-select-option'))
    if (optionValue === value) {
      optionHandle = handle
      break
    }
  }
  await assert(Boolean(optionHandle), `Option ${value} introuvable dans le menu ${name}.`)
  await optionHandle.click()
  await targetPage.waitForFunction((triggerSelector, menuSelector) => {
    const menuElement = document.querySelector(menuSelector)
    return document.querySelector(triggerSelector)?.getAttribute('aria-expanded') === 'false'
      && (!menuElement || getComputedStyle(menuElement).display === 'none')
  }, {}, trigger, menu)
}

async function meshiSelectValues(targetPage, name) {
  await openMeshiSelect(targetPage, name)
  const snapshot = await meshiSelectSnapshot(targetPage, name)
  await closeMeshiSelect(targetPage, name, true)
  return snapshot
}

async function assertNoNativeSelect(targetPage, label) {
  const count = await targetPage.$$eval('select', (selects) => selects.length)
  await assert(count === 0, `${label} contient encore ${count} <select> natif(s).`)
}

async function openCatalogMenu(targetPage, kind) {
  await openMeshiSelect(targetPage, kind)
}

async function closeCatalogMenu(targetPage, kind, withEscape = false) {
  await closeMeshiSelect(targetPage, kind, withEscape)
}

async function catalogMenuSnapshot(targetPage, kind, optionAttribute) {
  return meshiSelectSnapshot(targetPage, kind, optionAttribute)
}

async function selectCatalogCountry(targetPage, country) {
  await chooseMeshiSelect(targetPage, 'country-filter', country)
  await openCatalogMenu(targetPage, 'country-filter')
  const state = await catalogMenuSnapshot(targetPage, 'country-filter', 'data-country-filter-option')
  await assert(state.active === country && state.insideViewport && state.internalOverflowContained && state.clearOfTrigger
    && state.menuHitTest && state.optionsHitTest,
  `Le pays ${country} devrait être actif dans un menu visible : ${JSON.stringify(state)}.`)
  await closeCatalogMenu(targetPage, 'country-filter', true)
}

async function inspectCatalogFilterPanel(targetPage) {
  const filterButton = '.catalog-tools .button--filter'
  if (await targetPage.$eval(filterButton, (button) => button.getAttribute('aria-expanded')) !== 'true') {
    await targetPage.click(filterButton)
  }
  await targetPage.waitForSelector('[data-meshi-select="catalog-category"]')
  await targetPage.waitForSelector('[data-meshi-select="catalog-diet"]')
  await assertNoNativeSelect(targetPage, 'Le panneau de filtres du catalogue')
  const category = await meshiSelectValues(targetPage, 'catalog-category')
  const diet = await meshiSelectValues(targetPage, 'catalog-diet')
  await assert(category.values.length >= 1 && category.values[0] === 'Toutes' && category.active === 'Toutes'
    && category.insideViewport && category.clearOfTrigger && category.menuHitTest && category.optionsHitTest,
  `Menu des catégories incomplet ou masqué : ${JSON.stringify(category)}.`)
  await assert(diet.values.join('|') === 'Tous|Végétarien|Végétalien|Pescétarien'
    && diet.active === 'Tous' && diet.insideViewport && diet.clearOfTrigger && diet.menuHitTest && diet.optionsHitTest,
  `Menu d’alimentation incomplet ou masqué : ${JSON.stringify(diet)}.`)
  await targetPage.click(filterButton)
  await targetPage.waitForSelector('[data-meshi-select="catalog-category"]', { hidden: true })
  return { category, diet }
}

async function inspectCatalogMenus(targetPage, expectedCountry) {
  await assertNoNativeSelect(targetPage, 'Le catalogue')

  await openCatalogMenu(targetPage, 'country-filter')
  const country = await catalogMenuSnapshot(targetPage, 'country-filter', 'data-country-filter-option')
  await assert(country.role === 'listbox'
    && country.values.join('|') === catalogCountryValues.join('|')
    && country.roles.every((role) => role === 'option')
    && country.active === expectedCountry
    && country.insideViewport
    && country.internalOverflowContained
    && country.triggerControlsMenu
    && country.clearOfTrigger
    && country.menuHitTest
    && country.optionsHitTest,
  `Menu pays invalide ou coupé : ${JSON.stringify(country)}.`)
  await closeCatalogMenu(targetPage, 'country-filter', true)

  await openCatalogMenu(targetPage, 'sort')
  const initialSort = await catalogMenuSnapshot(targetPage, 'sort', 'data-sort-option')
  await assert(initialSort.role === 'listbox'
    && initialSort.values.join('|') === catalogSortValues.join('|')
    && initialSort.roles.every((role) => role === 'option')
    && catalogSortValues.includes(initialSort.active)
    && initialSort.insideViewport
    && initialSort.triggerControlsMenu
    && initialSort.clearOfTrigger
    && initialSort.menuHitTest
    && initialSort.optionsHitTest,
  `Menu de tri invalide ou coupé : ${JSON.stringify(initialSort)}.`)
  await closeCatalogMenu(targetPage, 'sort', true)
  await chooseMeshiSelect(targetPage, 'sort', 'quick')
  await openCatalogMenu(targetPage, 'sort')
  const selectedSort = await catalogMenuSnapshot(targetPage, 'sort', 'data-sort-option')
  await assert(selectedSort.active === 'quick' && selectedSort.insideViewport && selectedSort.clearOfTrigger && selectedSort.menuHitTest,
    `Le tri rapide devrait être actif et visible : ${JSON.stringify(selectedSort)}.`)
  await closeCatalogMenu(targetPage, 'sort')
  const filters = await inspectCatalogFilterPanel(targetPage)

  return { nativeSelectCount: 0, country, initialSort, selectedSort, filters }
}

try {
  await page.goto(baseUrl, { waitUntil: 'networkidle0' })
  await page.waitForSelector('.auth-page')
  await page.screenshot({ path: '/tmp/meshi-auth-mobile.png' })

  await clickText('Créer mon compte')
  await page.waitForSelector('.auth-form')
  await page.type('input[autocomplete="name"]', 'Aiko')
  await page.type('input[autocomplete="email"]', smokeEmail)
  await page.type('input[autocomplete="new-password"]', smokePassword)
  await page.click('.auth-form button[type="submit"]')
  await page.waitForSelector('.home-view', { timeout: 15_000 })
  await page.waitForFunction(() => window.scrollY <= 1)
  await assertNoNativeSelect(page, 'L’accueil')

  const homeStructure = await page.evaluate(() => ({
    scope: document.querySelector('.home-view')?.getAttribute('data-home-scope'),
    countryTiles: [...document.querySelectorAll('[data-home-country]')].map((tile) => tile.getAttribute('data-home-country')),
    weekDays: document.querySelectorAll('.home-week__days > button').length,
    navItems: document.querySelectorAll('.app-nav__items > button').length,
    navCountrySelectors: document.querySelectorAll('.app-nav [data-country-trigger], .app-nav [data-country-filter-trigger], .app-nav [data-country-filter]').length,
    introTop: Math.round(document.querySelector('.home-global-intro')?.getBoundingClientRect().top ?? -1),
  }))
  await assert(homeStructure.scope === 'global', `L’accueil devrait être global : ${JSON.stringify(homeStructure)}.`)
  await assert(homeStructure.countryTiles.join('|') === 'JP|TH|CN|KR|DZ|IT|IN|BR|RU|IL|FR|CH|DE|GR|PT|SE|NO|BE|ES|UA|GB|MA|US|CA|AU|VN|MX|BO|NP',
    `Les vingt-neuf tuiles de découverte sont incomplètes : ${homeStructure.countryTiles.join(', ')}.`)
  await assert(homeStructure.weekDays === 7, `Sept jours attendus dans l’aperçu de la semaine, reçu ${homeStructure.weekDays}.`)
  await assert(homeStructure.navItems === 7 && homeStructure.navCountrySelectors === 0,
    `La barre basse doit contenir sept rubriques, dont Social au centre, et aucun choix de pays : ${JSON.stringify(homeStructure)}.`)
  await assert(homeStructure.introTop >= 0, `Le haut de l’accueil est coupé après connexion : ${JSON.stringify(homeStructure)}.`)
  await page.waitForFunction(() => {
    const image = document.querySelector('.featured-meal .recipe-visual img')
    return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0
  })
  await assertLocalCountryFlags(page, '.home-view', 'L’accueil', catalogCountryValues.slice(1))

  const skipLinkHidden = await page.$eval('.skip-link', (element) => element.getBoundingClientRect().bottom <= 0)
  await assert(skipLinkHidden, 'Le lien d’évitement ne doit apparaître que lorsqu’il reçoit un focus clavier.')

  await page.screenshot({ path: '/tmp/meshi-home-mobile.png' })
  await page.setViewport({ width: 850, height: 1000, deviceScaleFactor: 1 })
  await new Promise((resolve) => setTimeout(resolve, 150))
  const compactBottomNavigation = await page.$eval('.app-nav', (element) => {
    const box = element.getBoundingClientRect()
    const isVisible = (button) => button.getBoundingClientRect().height > 0
    return {
      bottomGap: Math.round(window.innerHeight - box.bottom),
      visibleSections: [...element.querySelectorAll('.app-nav__items > button')].filter(isVisible).length,
      visibleCountrySelectors: [...element.querySelectorAll('[data-country-trigger], [data-country-filter-trigger], [data-country-filter]')].filter(isVisible).length,
    }
  })
  await assert(compactBottomNavigation.bottomGap >= 24 && compactBottomNavigation.bottomGap <= 40
    && compactBottomNavigation.visibleSections === 7 && compactBottomNavigation.visibleCountrySelectors === 0,
  `Navigation basse invalide : ${JSON.stringify(compactBottomNavigation)}.`)
  await page.screenshot({ path: '/tmp/meshi-home-compact-desktop.png', fullPage: true })
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })
  await page.click('[data-home-country="IL"]')
  await page.waitForSelector('.catalog-view')
  await page.waitForFunction(() => document.querySelector('.results-heading strong')?.textContent?.replace(/\D/g, '') === '800')
  const catalogMenus = await inspectCatalogMenus(page, 'IL')
  const israeliCatalog = await page.$eval('.catalog-view', (element) => ({
    count: Number(element.querySelector('.catalog-count strong')?.textContent?.trim()),
    visibleCount: Number(element.querySelector('.results-heading strong')?.textContent?.trim()),
  }))
  await assert(catalogMenus.country.active === 'IL' && israeliCatalog.count === 800 && israeliCatalog.visibleCount === 800,
    `Le catalogue israélien devrait contenir 800 recettes : ${JSON.stringify(israeliCatalog)}.`)
  const initialCards = await page.$$eval('.recipe-grid .recipe-card', (cards) => cards.length)
  await assert(initialCards === 24, `Le catalogue initial devrait afficher 24 cartes, reçu ${initialCards}.`)
  const mealFilters = await page.$$eval('.meal-chips button', (buttons) => buttons.map((button) => button.textContent?.trim()))
  await assert(mealFilters.join('|') === 'Tous les repas|Matin|Midi|Goûter|Soir|Dessert',
    `Filtres de repas invalides : ${mealFilters.join(', ')}.`)
  await page.waitForFunction(() => {
    const image = document.querySelector('.recipe-grid .recipe-card img')
    return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0
  })
  const firstCardHasPhoto = await page.$eval('.recipe-grid .recipe-card img', (image) => image.getAttribute('src')?.includes('/recipe-images/') && image.naturalWidth > 0)
  await assert(firstCardHasPhoto, 'La première recette ne charge pas sa photographie réelle.')
  const sweetPhotoCards = {}
  for (const category of ['Goûter', 'Dessert']) {
    await clickText(category)
    await page.waitForFunction((label) => {
      const activeFilter = [...document.querySelectorAll('.meal-chips button')]
        .some((button) => button.textContent?.trim() === label && button.classList.contains('is-active'))
      const cards = [...document.querySelectorAll('.recipe-grid .recipe-card')]
      return activeFilter
        && cards.length === 24
    }, {}, category)
    sweetPhotoCards[category] = await page.$$eval('.recipe-grid .recipe-card img', async (images) => {
      const paths = images.map((image) => image.getAttribute('src') ?? '')
      const responses = await Promise.all(paths.map((path) => fetch(path)))
      return paths.filter((path, index) => path.includes('/recipe-images/480/')
        && responses[index].ok
        && responses[index].headers.get('content-type')?.startsWith('image/webp')).length
    })
    await assert(sweetPhotoCards[category] === 24, `Les 24 premières photos ${category.toLowerCase()} doivent être locales et valides.`)
  }
  await clickText('Tous les repas')
  const searchTerm = await page.$eval('.recipe-grid .recipe-card h3', (title) => title.textContent?.trim().split(/[\s,—]+/).find((word) => word.length >= 4) ?? '')
  await assert(searchTerm.length >= 4, 'Impossible de déterminer un terme de recherche israélien.')
  await page.type('.catalog-tools .search-field input', searchTerm)
  await page.waitForFunction(() => document.querySelectorAll('.recipe-grid .recipe-card').length > 0)
  const resultText = await page.$eval('.results-heading', (element) => element.textContent ?? '')
  await assert(resultText.includes('recette'), 'La recherche curry ne renvoie aucun résultat.')
  await page.click('.recipe-grid .recipe-card .recipe-card__open')
  await page.waitForSelector('.recipe-detail')
  await assertNoNativeSelect(page, 'La fiche recette')
  const recipeCountry = await page.$eval('.recipe-detail', (element) => element.getAttribute('data-country'))
  await assert(recipeCountry === 'IL', `La fiche ouverte devrait être israélienne, reçu ${recipeCountry}.`)
  await page.waitForSelector('[data-recipe-country-tag]', { visible: true })
  const recipeCountryTag = await page.$eval('[data-recipe-country-tag]', (element) => ({
    dataCountry: element.getAttribute('data-country'),
    text: element.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    firstInTags: element.parentElement?.classList.contains('detail-tags') === true
      && element.parentElement.firstElementChild === element,
    count: document.querySelectorAll('[data-recipe-country-tag]').length,
  }))
  await assert(recipeCountryTag.count === 1
    && recipeCountryTag.dataCountry === recipeCountry
    && recipeCountryTag.text.includes('Israël')
    && recipeCountryTag.firstInTags,
  `Le tag pays de la fiche est invalide : ${JSON.stringify(recipeCountryTag)}.`)
  await assertLocalCountryFlags(page, '.detail-tags', 'Le tag pays de la fiche', ['IL'])
  const ingredientCount = await page.$$eval('.ingredient-list > button', (items) => items.length)
  const stepCount = await page.$$eval('.steps-list > li', (items) => items.length)
  await assert(ingredientCount >= 6 && stepCount >= 5, 'La fiche recette est incomplète.')
  const photoCredit = await page.$eval('.photo-credit', (element) => element.textContent ?? '')
  await assert(photoCredit.includes('recadrée et convertie en WebP'), 'Le crédit ou la transformation de la photo manque sur la fiche.')

  await page.waitForSelector('[data-recipe-note]')
  const recipeNotePlacement = await page.$eval('[data-recipe-note]', (element) => {
    const tipCard = element.parentElement?.querySelector(':scope > .tip-card')
    return {
      inDetailMain: element.parentElement?.classList.contains('detail-main') ?? false,
      directlyAfterTip: element.previousElementSibling === tipCard,
    }
  })
  await assert(recipeNotePlacement.inDetailMain && recipeNotePlacement.directlyAfterTip,
    `La note doit suivre immédiatement l’astuce dans .detail-main : ${JSON.stringify(recipeNotePlacement)}.`)
  const initialRecipeNote = await page.$eval('[data-recipe-note]', (element) => ({
    addActions: element.querySelectorAll('[data-recipe-note-add]').length,
    editActions: element.querySelectorAll('[data-recipe-note-edit]').length,
    inputs: element.querySelectorAll('[data-recipe-note-input]').length,
    text: element.textContent?.replace(/\s+/g, ' ').trim(),
  }))
  await assert(initialRecipeNote.addActions === 1 && initialRecipeNote.editActions === 0 && initialRecipeNote.inputs === 0,
    `Une recette sans note doit proposer uniquement l’ajout : ${JSON.stringify(initialRecipeNote)}.`)

  await clickCentered(page, '[data-recipe-note-add]')
  await page.waitForSelector('[data-recipe-note-input]', { visible: true })
  const recipeNoteEditor = await page.$eval('[data-recipe-note]', (element) => ({
    saveActions: element.querySelectorAll('[data-recipe-note-save]').length,
    cancelActions: element.querySelectorAll('[data-recipe-note-cancel]').length,
    deleteActions: element.querySelectorAll('[data-recipe-note-delete]').length,
    maxLength: element.querySelector('[data-recipe-note-input]')?.maxLength,
  }))
  await assert(recipeNoteEditor.saveActions === 1 && recipeNoteEditor.cancelActions === 1 && recipeNoteEditor.maxLength === 5_000,
    `L’éditeur de note doit exposer Enregistrer et Annuler : ${JSON.stringify(recipeNoteEditor)}.`)
  await clickCentered(page, '[data-recipe-note-input]')
  await page.type('[data-recipe-note-input]', primaryRecipeNoteText)
  await clickCentered(page, '[data-recipe-note-save]')
  await page.waitForSelector('[data-recipe-note-edit]', { visible: true })
  await page.waitForFunction((text) => document.querySelector('[data-recipe-note]')?.textContent?.includes(text), {}, primaryRecipeNoteText)

  await page.waitForFunction(async (noteText) => {
    const response = await fetch('/api/sync')
    if (!response.ok) return false
    const payload = await response.json()
    return Object.values(payload.user?.recipeNotes ?? {}).includes(noteText)
  }, { timeout: 20_000 }, primaryRecipeNoteText)
  const primaryNoteAccount = await page.evaluate(async (noteText) => {
    const payload = await fetch('/api/sync').then((response) => response.json())
    const recipeEntry = Object.entries(payload.user?.recipeNotes ?? {}).find(([, note]) => note === noteText)
    return {
      primaryUserId: payload.user?.id,
      recipeId: recipeEntry?.[0],
      savedText: recipeEntry?.[1],
      noteCount: Object.keys(payload.user?.recipeNotes ?? {}).length,
      revision: payload.revision,
    }
  }, primaryRecipeNoteText)
  await assert(Boolean(primaryNoteAccount.primaryUserId && primaryNoteAccount.recipeId
    && primaryNoteAccount.savedText === primaryRecipeNoteText && primaryNoteAccount.noteCount === 1),
  `La note A n’est pas enregistrée dans le bon profil : ${JSON.stringify(primaryNoteAccount)}.`)

  const recipeNoteHash = await page.evaluate(() => window.location.hash)
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('.recipe-detail [data-recipe-note]')
  await page.waitForSelector('[data-recipe-note-edit]', { visible: true })
  const persistedPrimaryNote = await page.$eval('[data-recipe-note]', (element) => element.textContent ?? '')
  await assert(recipeNoteHash.startsWith('#recette/') && persistedPrimaryNote.includes(primaryRecipeNoteText),
    `La note A n’a pas survécu au rechargement : ${JSON.stringify({ recipeNoteHash, persistedPrimaryNote })}.`)

  await clickCentered(page, '[data-recipe-note-delete]')
  await page.waitForSelector('[data-recipe-note-confirm-delete]', { visible: true })
  await clickCentered(page, '[data-recipe-note-confirm-delete]')
  await page.waitForSelector('[data-recipe-note-add]', { visible: true })
  await page.waitForFunction(async (recipeId) => {
    const response = await fetch('/api/sync')
    if (!response.ok) return false
    const payload = await response.json()
    return !Object.prototype.hasOwnProperty.call(payload.user?.recipeNotes ?? {}, recipeId)
  }, { timeout: 20_000 }, primaryNoteAccount.recipeId)
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('.recipe-detail [data-recipe-note-add]', { visible: true })
  const finalPrimaryNote = await page.$eval('[data-recipe-note]', (element) => element.textContent ?? '')
  await assert(!finalPrimaryNote.includes(primaryRecipeNoteText),
    `La suppression distante de la note doit survivre au rechargement : ${finalPrimaryNote}.`)

  await page.waitForFunction(() => document.querySelectorAll('.recipe-video-search__actions a').length === 3)
  const videoSearchLinks = await page.$$eval('.recipe-video-search__actions a', (links) => links.map((link) => ({
    platform: link.getAttribute('data-video-platform'),
    href: link.getAttribute('href'),
    target: link.getAttribute('target'),
    rel: link.getAttribute('rel'),
  })))
  await assert(videoSearchLinks.length === 3, `Trois recherches TikTok, YouTube et Google Images attendues, reçu ${videoSearchLinks.length}.`)
  for (const link of videoSearchLinks) {
    const url = new URL(link.href, baseUrl)
    const query = url.searchParams.get(link.platform === 'youtube' ? 'search_query' : 'q') ?? ''
    await assert(link.target === '_blank' && query.includes('recette israélienne'),
      `Lien ${link.platform} invalide : ${link.href}.`)
  }
  const googleImagesLink = videoSearchLinks.find((link) => link.platform === 'google-images')
  const googleImagesUrl = googleImagesLink ? new URL(googleImagesLink.href) : null
  await assert(Boolean(
    googleImagesUrl?.origin === 'https://www.google.com'
      && googleImagesUrl.pathname === '/search'
      && googleImagesUrl.searchParams.get('tbm') === 'isch'
      && googleImagesLink?.target === '_blank'
      && googleImagesLink.rel?.split(/\s+/).includes('noopener')
      && googleImagesLink.rel?.split(/\s+/).includes('noreferrer')
  ), `Lien Google Images desktop invalide : ${JSON.stringify(googleImagesLink)}.`)
  const recipeNavigation = await page.$eval('.app-nav', (element) => {
    const navigation = element.getBoundingClientRect()
    const action = document.querySelector('.detail-mobile-action')?.getBoundingClientRect()
    const topbar = document.querySelector('.detail-topbar')?.getBoundingClientRect()
    return {
      visible: getComputedStyle(element).display !== 'none',
      sections: element.querySelectorAll('.app-nav__items > button').length,
      countrySelectors: element.querySelectorAll('[data-country-trigger], [data-country-filter-trigger], [data-country-filter]').length,
      navigationTop: navigation.top,
      actionTop: action?.top ?? 0,
      actionBottom: action?.bottom ?? 0,
      topbarBottom: topbar?.bottom ?? 0,
    }
  })
  await assert(recipeNavigation.visible && recipeNavigation.sections === 7 && recipeNavigation.countrySelectors === 0,
    'La barre des sept catégories, avec Social au centre et sans sélecteur de pays, doit rester visible sur une fiche recette.')
  await assert(recipeNavigation.actionBottom <= recipeNavigation.navigationTop - 4,
    `Les actions de recette chevauchent la navigation : ${JSON.stringify(recipeNavigation)}.`)
  await assert(recipeNavigation.actionTop >= recipeNavigation.topbarBottom + 4,
    `Les actions de recette chevauchent les contrôles du haut : ${JSON.stringify(recipeNavigation)}.`)
  await page.screenshot({ path: '/tmp/meshi-recipe-mobile.png' })
  await page.click('.app-nav__items > button:nth-child(2)')
  await page.waitForSelector('.catalog-view')
  await assert(await page.evaluate(() => window.location.hash === ''), 'La navigation doit fermer la fiche recette.')

  await clickText('Planning')
  await page.waitForSelector('.planner-view')
  await assertNoNativeSelect(page, 'Le planning')
  const plannerAddStructure = await page.evaluate(() => {
    const planner = document.querySelector('.planner-view')
    return {
      mainQuantityControls: document.querySelectorAll('.planner-extra-meals, .planner-view > .meal-count-control').length,
      addTriggers: document.querySelectorAll('[data-planner-add-meal]').length,
      addTriggerIsLast: planner?.lastElementChild?.classList.contains('planner-add-slot') ?? false,
      initialMobileSlots: document.querySelectorAll('.mobile-plan-slots .plan-slot').length,
    }
  })
  await assert(plannerAddStructure.mainQuantityControls === 0,
    `Aucun réglage de quantité ne doit rester dans le planning, reçu ${plannerAddStructure.mainQuantityControls}.`)
  await assert(plannerAddStructure.addTriggers === 1 && plannerAddStructure.addTriggerIsLast,
    `Le petit bouton d’ajout doit être unique et placé en dernier dans la page : ${JSON.stringify(plannerAddStructure)}.`)
  await assert(plannerAddStructure.initialMobileSlots === 5,
    `Le planning initial devrait afficher 5 créneaux, reçu ${plannerAddStructure.initialMobileSlots}.`)

  await page.click('.mobile-plan-slots .plan-slot--empty .empty-slot-button')
  await page.waitForSelector('[data-meshi-select="picker-country"]')
  await assertNoNativeSelect(page, 'Le choix manuel de recette')
  const pickerCountry = await meshiSelectValues(page, 'picker-country')
  await assert(pickerCountry.values.join('|') === cuisineValues.join('|')
    && pickerCountry.insideViewport && pickerCountry.clearOfTrigger && pickerCountry.menuHitTest && pickerCountry.optionsHitTest,
  `Le choix de pays manuel est incomplet ou masqué : ${JSON.stringify(pickerCountry)}.`)
  await chooseMeshiSelect(page, 'picker-country', 'TH')
  await page.waitForFunction(() => {
    const labels = [...document.querySelectorAll('.picker-list > button small')]
    return labels.length > 0 && labels.every((label) => label.textContent?.includes('Thaïlande'))
  })
  await page.keyboard.press('Escape')
  await page.waitForSelector('[data-meshi-select="picker-country"]', { hidden: true })

  await page.$eval('[data-planner-add-meal]', (element) => element.scrollIntoView({ behavior: 'instant', block: 'center' }))
  await page.click('[data-planner-add-meal]')
  await page.waitForSelector('[data-add-meal-menu]')
  const plannerAddMenu = await page.evaluate(() => {
    const trigger = document.querySelector('[data-planner-add-meal]')
    const menu = document.querySelector('[data-add-meal-menu]')
    const navigation = document.querySelector('.app-nav')
    const triggerBox = trigger?.getBoundingClientRect()
    const menuBox = menu?.getBoundingClientRect()
    const navigationBox = navigation?.getBoundingClientRect()
    return {
      expanded: trigger?.getAttribute('aria-expanded'),
      actions: [...document.querySelectorAll('[data-add-meal]')].map((action) => ({
        meal: action.getAttribute('data-add-meal'),
        count: action.getAttribute('data-current-count'),
        label: action.textContent?.replace(/\s+/g, ' ').trim(),
        disabled: action.hasAttribute('disabled'),
      })),
      menuAboveTrigger: Boolean(menuBox && triggerBox && menuBox.bottom <= triggerBox.top),
      menuInsideViewport: Boolean(menuBox
        && menuBox.top >= 0
        && menuBox.left >= 0
        && menuBox.right <= window.innerWidth
        && menuBox.bottom <= window.innerHeight),
      triggerAboveNavigation: Boolean(triggerBox && navigationBox && triggerBox.bottom <= navigationBox.top),
    }
  })
  await assert(plannerAddMenu.expanded === 'true', 'Le bouton + devrait annoncer son menu comme ouvert.')
  await assert(plannerAddMenu.actions.map(({ meal }) => meal).join('|') === 'snack|dessert',
    `Le menu + doit proposer goûter et dessert : ${JSON.stringify(plannerAddMenu.actions)}.`)
  await assert(plannerAddMenu.actions.every(({ count, disabled }) => count === '1' && !disabled),
    `Le nouveau profil devrait proposer l’ajout depuis 1 goûter et 1 dessert : ${JSON.stringify(plannerAddMenu.actions)}.`)
  await assert(plannerAddMenu.menuAboveTrigger && plannerAddMenu.menuInsideViewport && plannerAddMenu.triggerAboveNavigation,
    `Le menu d’ajout doit s’ouvrir au-dessus du + sans être coupé ni chevaucher la navigation : ${JSON.stringify(plannerAddMenu)}.`)
  await page.screenshot({ path: '/tmp/meshi-planner-add-menu-mobile.png' })

  await page.$eval('[data-add-meal="snack"]', (button) => button.click())
  await page.waitForSelector('[data-add-meal-menu]', { hidden: true })
  await page.waitForFunction(() => document.querySelectorAll('.mobile-plan-slots .plan-slot').length === 6)
  await page.waitForSelector('[data-remove-surface="mobile"][data-remove-meal="snack"][data-remove-occurrence="2"]')
  const plannerSlotsAfterAdd = await page.$$eval('.mobile-plan-slots .plan-slot', (slots) => slots.length)
  await page.$eval('[data-remove-surface="mobile"][data-remove-meal="snack"][data-remove-occurrence="1"]', (button) => {
    button.click()
    button.click()
  })
  await page.waitForFunction(() => (
    document.querySelectorAll('.mobile-plan-slots .plan-slot').length === 5
    && !document.querySelector('[data-remove-surface="mobile"][data-remove-meal="snack"][data-remove-occurrence="2"]')
  ))
  const plannerSlotsAfterRemoval = await page.$$eval('.mobile-plan-slots .plan-slot', (slots) => slots.length)
  await assert(plannerSlotsAfterAdd === 6 && plannerSlotsAfterRemoval === 5,
    `L’ajout/suppression d’une ligne goûter devrait faire 5 → 6 → 5 créneaux, reçu 5 → ${plannerSlotsAfterAdd} → ${plannerSlotsAfterRemoval}.`)

  await clickText('Générer automatiquement')
  await page.waitForSelector('.auto-plan-settings')
  await assertNoNativeSelect(page, 'La génération automatique')
  const periodOptions = await page.$$eval('.auto-plan-periods button', (buttons) => buttons.map((button) => button.textContent?.trim()))
  await assert(periodOptions.join('|') === 'Jour|Semaine|Mois',
    `Les périodes Jour/Semaine/Mois sont incomplètes : ${periodOptions.join(', ')}.`)
  const autoCountry = await meshiSelectValues(page, 'auto-plan-cuisine')
  await assert(autoCountry.values.join('|') === cuisineValues.join('|')
    && autoCountry.insideViewport && autoCountry.clearOfTrigger && autoCountry.menuHitTest && autoCountry.optionsHitTest,
  `Le choix de cuisine automatique est incomplet ou masqué : ${JSON.stringify(autoCountry)}.`)
  for (const [name, expectedValues] of [
    ['auto-plan-household', ['1', '2', '3', '4', '5', '6', '7', '8']],
    ['auto-plan-max-time', ['20', '30', '45', '60', '90']],
    ['auto-plan-diet', ['Tous', 'Végétarien', 'Végétalien', 'Pescétarien']],
    ['auto-plan-variety', ['Douce', 'Équilibrée', 'Maximale']],
  ]) {
    const menu = await meshiSelectValues(page, name)
    await assert(menu.values.join('|') === expectedValues.join('|')
      && menu.insideViewport && menu.clearOfTrigger && menu.menuHitTest && menu.optionsHitTest,
    `Menu ${name} incomplet ou masqué : ${JSON.stringify(menu)}.`)
  }
  await clickText('Jour')
  await assert(await page.$$eval('[data-meshi-select^="auto-plan-day-"]', (controls) => controls.length) === 0,
    'La génération « Jour » ne doit proposer qu’une journée.')
  await clickText('Mois')
  await page.click('.auto-plan-days > summary')
  const monthCountryDays = await page.$$eval('[data-meshi-select^="auto-plan-day-"]', (controls) => controls.length)
  await assert(monthCountryDays >= 28 && monthCountryDays <= 31,
    `La génération « Mois » devrait couvrir 28 à 31 jours, reçu ${monthCountryDays}.`)
  await clickText('Semaine')
  if (!await page.$eval('.auto-plan-days', (details) => details.open)) {
    await page.click('.auto-plan-days > summary')
  }
  const weekCountryDays = await page.$$eval('[data-meshi-select^="auto-plan-day-"]', (controls) => controls.length)
  await assert(weekCountryDays === 7, `La génération « Semaine » devrait couvrir 7 jours, reçu ${weekCountryDays}.`)
  await chooseMeshiSelect(page, 'auto-plan-cuisine', 'IL')
  const weekCountryNames = await page.$$eval('[data-meshi-select^="auto-plan-day-"]', (controls) => (
    controls.map((control) => control.getAttribute('data-meshi-select'))
  ))
  await chooseMeshiSelect(page, weekCountryNames[0], 'JP')
  await chooseMeshiSelect(page, weekCountryNames[1], 'TH')
  const modalExtraMealControls = await page.$$('.auto-plan-settings .meal-count-control')
  await assert(modalExtraMealControls.length === 2,
    `Les deux réglages de quantité doivent être uniquement dans la génération automatique, reçu ${modalExtraMealControls.length}.`)
  await chooseMeshiSelect(page, 'auto-plan-max-time', '90')
  await page.click('.auto-plan-settings [data-meal-count="snack"] [data-count="2"]')
  await page.click('.auto-plan-settings [data-meal-count="dessert"] [data-count="3"]')
  await page.waitForFunction(() => (
    document.querySelector('.auto-plan-settings [data-meal-count="snack"] [data-count="2"]')?.getAttribute('aria-checked') === 'true'
    && document.querySelector('.auto-plan-settings [data-meal-count="dessert"] [data-count="3"]')?.getAttribute('aria-checked') === 'true'
  ))
  const modalExtraMealCounts = await page.$$eval('.auto-plan-settings .meal-count-control', (controls) => controls.map((control) => (
    control.querySelector('button[aria-checked="true"]')?.getAttribute('data-count')
  )))
  await assert(modalExtraMealCounts.join('|') === '2|3', `Réglage automatique goûter/dessert invalide : ${modalExtraMealCounts.join(', ')}.`)
  await clickText('Générer un aperçu')
  await page.waitForSelector('.auto-preview')
  await new Promise((resolve) => setTimeout(resolve, 350))
  const previewDays = await page.$$eval('.auto-preview__grid > section', (days) => days.length)
  const previewMeals = await page.$$eval('.auto-preview__grid > section > div', (meals) => meals.length)
  await assert(previewDays === 7 && previewMeals === 56, `Aperçu attendu 7 jours/56 créneaux, reçu ${previewDays}/${previewMeals}.`)
  const previewCountryMarks = await page.$$eval('.auto-preview__grid > section', (days) => days.map((day) => (
    day.querySelector('h3 [data-country-flag]')?.getAttribute('data-country-flag') ?? ''
  )))
  await assert(previewCountryMarks[0] === 'JP' && previewCountryMarks[1] === 'TH' && previewCountryMarks.slice(2).every((mark) => mark === 'IL'),
    `L’aperçu ne respecte pas le mélange de cuisines par jour : ${previewCountryMarks.join(', ')}.`)
  await assertLocalCountryFlags(page, '.auto-preview', 'L’aperçu automatique', ['JP', 'TH', 'IL'])
  await page.screenshot({ path: '/tmp/meshi-preview-mobile.png' })
  await clickText('Appliquer au planning')
  await page.waitForSelector('.auto-preview', { hidden: true })
  await page.waitForFunction(async () => {
    const response = await fetch('/api/sync')
    if (!response.ok) return false
    const payload = await response.json()
    const plan = Object.values(payload.user?.plans ?? {})[0]
    return Object.keys(plan?.slots ?? {}).length === 56
  }, { timeout: 20_000 })
  const storedSlots = await page.evaluate(async () => {
    const payload = await fetch('/api/sync').then((response) => response.json())
    const plan = Object.values(payload.user?.plans ?? {})[0]
    return {
      count: Object.keys(plan?.slots ?? {}).length,
      country: plan?.country,
      countries: [...new Set(Object.values(plan?.slots ?? {}).map((slot) => slot.country))],
    }
  })
  await assert(storedSlots.count === 56 && storedSlots.country === 'MIXED'
    && ['JP', 'TH', 'IL'].every((country) => storedSlots.countries.includes(country)),
  `Le profil devrait sauvegarder une semaine mixte de 56 créneaux : ${JSON.stringify(storedSlots)}.`)
  await page.screenshot({ path: '/tmp/meshi-planner-mobile.png' })

  await page.$eval('[data-remove-surface="mobile"][data-remove-meal="dessert"][data-remove-occurrence="3"]', (button) => {
    button.scrollIntoView({ behavior: 'instant', block: 'center' })
    button.click()
  })
  await page.waitForSelector('.remove-meal-confirm')
  const removeConfirmation = await page.$eval('.remove-meal-confirm', (dialog) => ({
    text: dialog.textContent?.replace(/\s+/g, ' ').trim(),
    confirmButtons: dialog.querySelectorAll('[data-confirm-remove-meal]').length,
  }))
  await assert(removeConfirmation.confirmButtons === 1 && removeConfirmation.text?.includes('7 recettes enregistrées')
    && removeConfirmation.text.includes('toutes les semaines sauvegardées'),
  `Confirmation de suppression incomplète : ${JSON.stringify(removeConfirmation)}.`)
  await page.click('[data-confirm-remove-meal]')
  await page.waitForSelector('.remove-meal-confirm', { hidden: true })
  await new Promise((resolve) => setTimeout(resolve, 500))
  await page.waitForFunction(async () => {
    const response = await fetch('/api/sync')
    if (!response.ok) return false
    const payload = await response.json()
    const plan = Object.values(payload.user?.plans ?? {})[0]
    return payload.user?.preferences?.dessertsPerDay === 2 && Object.keys(plan?.slots ?? {}).length === 49
  }, { timeout: 20_000 })
  const confirmedRemovalState = await page.evaluate(async () => {
    const payload = await fetch('/api/sync').then((response) => response.json())
    const plan = Object.values(payload.user?.plans ?? {})[0]
    return {
      mobileSlots: document.querySelectorAll('.mobile-plan-slots .plan-slot').length,
      dessertsPerDay: payload.user?.preferences?.dessertsPerDay,
      storedSlots: Object.keys(plan?.slots ?? {}).length,
      views: [...document.querySelectorAll('.view')].map((element) => element.className),
      appShellHidden: document.querySelector('.app-shell')?.hasAttribute('hidden'),
      activeNavigation: document.querySelector('.app-nav__items > button.is-active')?.textContent?.trim(),
      toast: document.querySelector('.toast')?.textContent,
      href: window.location.href,
    }
  })
  await assert(confirmedRemovalState.mobileSlots === 7 && confirmedRemovalState.dessertsPerDay === 2 && confirmedRemovalState.storedSlots === 49,
    `La suppression confirmée d’une ligne dessert devrait laisser 7 modules/49 créneaux : ${JSON.stringify(confirmedRemovalState)}.`)
  const storedSlotsAfterConfirmedRemoval = confirmedRemovalState.storedSlots

  await clickText('Courses')
  await page.waitForSelector('.shopping-view')
  await assertNoNativeSelect(page, 'La liste de courses')
  const shoppingPeriods = await page.$$eval('.shopping-periods button', (buttons) => buttons.map((button) => button.textContent?.trim()))
  await assert(shoppingPeriods.join('|') === 'Jour|Semaine|Mois', `Périodes de courses invalides : ${shoppingPeriods.join(', ')}.`)
  const shoppingItems = await page.$$eval('.shopping-item', (items) => items.length)
  await assert(shoppingItems > 0, 'La liste de courses de la semaine est vide après génération du planning.')
  await clickCentered(page, '.shopping-item')
  await page.waitForSelector('.shopping-item input:checked')
  await page.waitForFunction(async () => {
    const response = await fetch('/api/sync')
    if (!response.ok) return false
    const payload = await response.json()
    return Object.values(payload.user?.shoppingChecks ?? {}).flat().length === 1
  }, { timeout: 20_000 })
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('.home-view')
  await clickText('Courses')
  await page.waitForSelector('.shopping-view')
  const persistedShoppingChecks = await page.$$eval('.shopping-item input:checked', (items) => items.length)
  await assert(persistedShoppingChecks === 1, `Une coche de courses persistante attendue, reçu ${persistedShoppingChecks}.`)

  await page.setViewport({ width: 768, height: 1024, deviceScaleFactor: 1 })
  const tabletOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
  await assert(!tabletOverflow, 'La liste de courses déborde horizontalement sur tablette portrait.')
  await page.screenshot({ path: '/tmp/meshi-shopping-tablet.png', fullPage: true })
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })

  await clickText('Recettes')
  await page.waitForSelector('.catalog-view')
  await selectCatalogCountry(page, 'IL')
  await page.waitForFunction(() => document.querySelectorAll('.recipe-grid .recipe-card').length > 0)
  await page.click('.recipe-card .favorite-button')
  await clickText('Favoris')
  await page.waitForSelector('.catalog-view')
  await selectCatalogCountry(page, 'IL')
  await openCatalogMenu(page, 'country-filter')
  const favoriteCountryMenu = await catalogMenuSnapshot(page, 'country-filter', 'data-country-filter-option')
  await assert(favoriteCountryMenu.values.join('|') === catalogCountryValues.join('|')
    && favoriteCountryMenu.active === 'IL' && favoriteCountryMenu.insideViewport
    && favoriteCountryMenu.clearOfTrigger && favoriteCountryMenu.menuHitTest,
  `Le filtre pays des favoris est incomplet ou coupé : ${JSON.stringify(favoriteCountryMenu)}.`)
  await closeCatalogMenu(page, 'country-filter', true)
  const favoriteCards = await page.$$eval('.recipe-grid .recipe-card', (cards) => cards.length)
  await assert(favoriteCards === 1, `Un favori attendu, reçu ${favoriteCards}.`)
  await selectCatalogCountry(page, 'JP')
  await page.waitForFunction(() => document.querySelectorAll('.recipe-grid .recipe-card').length === 0)
  await selectCatalogCountry(page, 'IL')
  await page.waitForFunction(() => document.querySelectorAll('.recipe-grid .recipe-card').length === 1)

  await clickText('Profil')
  // Depuis le 6 décembre 2026, l’onglet Profil est le profil façon réseau photo ;
  // les réglages sont dans « Paramètres et activité », ouvert par le menu ☰.
  await page.waitForSelector('.profile-view--ig')
  await page.click('[data-profile-settings]')
  await page.waitForSelector('.profile-view')
  await assertNoNativeSelect(page, 'Le profil')
  for (const [name, expectedValues] of [
    ['profile-household', ['1', '2', '3', '4', '5', '6', '7', '8']],
    ['profile-max-time', ['20', '30', '45', '60', '90']],
    ['profile-diet', ['Tous', 'Végétarien', 'Végétalien', 'Pescétarien']],
    ['profile-budget', ['Tous', 'Petit', 'Moyen', 'Généreux']],
    ['profile-variety', ['Douce', 'Équilibrée', 'Maximale']],
  ]) {
    const menu = await meshiSelectValues(page, name)
    await assert(menu.values.join('|') === expectedValues.join('|')
      && menu.insideViewport && menu.clearOfTrigger && menu.menuHitTest && menu.optionsHitTest,
    `Menu ${name} incomplet ou masqué : ${JSON.stringify(menu)}.`)
  }
  await chooseMeshiSelect(page, 'profile-max-time', '45')
  await page.click('.profile-session-actions .button')
  await page.waitForSelector('.auth-page')
  await clickText('J’ai déjà un compte')
  await page.type('input[autocomplete="email"]', smokeEmail)
  await page.type('input[autocomplete="current-password"]', smokePassword)
  await page.click('.auth-form button[type="submit"]')
  await page.waitForSelector('.home-view', { timeout: 15_000 })

  const pwa = await page.evaluate(async () => {
    const manifest = await fetch('/manifest.webmanifest').then((response) => response.json())
    const registration = await navigator.serviceWorker.ready
    return { name: manifest.name, icons: manifest.icons?.length, scope: registration.scope }
  })
  await assert(pwa.name.includes('Cuisine Commune') && pwa.icons >= 3 && pwa.scope, 'Manifest ou service worker PWA invalide.')

  const unnamedButtons = await page.$$eval('button', (buttons) => buttons.filter((button) => {
    const name = button.getAttribute('aria-label') || button.getAttribute('title') || button.textContent?.trim()
    return !name
  }).length)
  await assert(unnamedButtons === 0, `${unnamedButtons} bouton(s) sans nom accessible.`)
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
  await assert(!mobileOverflow, 'La page d’accueil déborde horizontalement sur mobile.')

  await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 })
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('.home-view')
  await page.screenshot({ path: '/tmp/meshi-home-desktop-dark.png', fullPage: true })
  const desktopNav = await page.$eval('.app-nav', (element) => getComputedStyle(element).position)
  await assert(desktopNav === 'fixed', 'La navigation desktop devrait rester fixe.')
  const desktopNavBottomGap = await page.$eval('.app-nav', (element) => Math.round(window.innerHeight - element.getBoundingClientRect().bottom))
  await assert(desktopNavBottomGap >= 24 && desktopNavBottomGap <= 40,
    `La navigation desktop devrait être en bas de l’écran, marge reçue : ${desktopNavBottomGap}px.`)

  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }])
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('.home-view')
  await page.screenshot({ path: '/tmp/meshi-home-desktop-light.png', fullPage: true })
  await clickText('Courses')
  await page.waitForSelector('.shopping-view')
  await page.screenshot({ path: '/tmp/meshi-shopping-desktop-light.png', fullPage: true })
  const desktopShoppingOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
  await assert(!desktopShoppingOverflow, 'La liste de courses déborde horizontalement sur ordinateur.')
  await clickText('Planning')
  await page.waitForSelector('.desktop-week-calendar')
  await new Promise((resolve) => setTimeout(resolve, 350))
  await page.screenshot({ path: '/tmp/meshi-planner-desktop-light.png' })
  await clickText('Recettes')
  await page.waitForSelector('.catalog-view')
  await new Promise((resolve) => setTimeout(resolve, 350))
  await page.screenshot({ path: '/tmp/meshi-catalog-desktop-light.png' })

  const mobileLinkPage = await browser.newPage()
  await mobileLinkPage.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1')
  await mobileLinkPage.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true })
  await mobileLinkPage.goto(baseUrl, { waitUntil: 'networkidle0' })
  await mobileLinkPage.waitForSelector('.home-view')
  await mobileLinkPage.evaluate(() => {
    const button = [...document.querySelectorAll('.app-nav__items > button')]
      .find((candidate) => candidate.textContent?.trim() === 'Recettes')
    button?.click()
  })
  await mobileLinkPage.waitForSelector('.catalog-view [data-country-filter-trigger]')
  await selectCatalogCountry(mobileLinkPage, 'IL')
  await mobileLinkPage.waitForFunction(() => document.querySelectorAll('.recipe-grid .recipe-card').length > 0)
  await mobileLinkPage.click('.recipe-grid .recipe-card .recipe-card__open')
  await mobileLinkPage.waitForSelector('.recipe-video-search__actions')
  await mobileLinkPage.waitForFunction(() => document.querySelectorAll('.recipe-video-search__actions a').length === 3)
  await assertNoNativeSelect(mobileLinkPage, 'La fiche recette mobile')
  const mobileVideoLinks = await mobileLinkPage.$$eval('.recipe-video-search__actions a', (links) => links.map((link) => ({
    platform: link.getAttribute('data-video-platform'),
    href: link.getAttribute('href'),
    target: link.getAttribute('target'),
    rel: link.getAttribute('rel'),
  })))
  const mobileTikTok = mobileVideoLinks.find((link) => link.platform === 'tiktok')
  const mobileYouTube = mobileVideoLinks.find((link) => link.platform === 'youtube')
  const mobileGoogleImages = mobileVideoLinks.find((link) => link.platform === 'google-images')
  await assert(mobileVideoLinks.length === 3, `Trois recherches mobiles attendues : ${JSON.stringify(mobileVideoLinks)}.`)
  await assert(Boolean(mobileTikTok?.href?.includes('tiktok.com/discover/') && !mobileTikTok.target),
    `Lien TikTok mobile invalide : ${mobileTikTok?.href}.`)
  await assert(Boolean(mobileYouTube?.href?.includes('youtube.com/results?') && !mobileYouTube.target),
    `Lien YouTube mobile invalide : ${mobileYouTube?.href}.`)
  const mobileGoogleImagesUrl = mobileGoogleImages ? new URL(mobileGoogleImages.href) : null
  await assert(Boolean(
    mobileGoogleImagesUrl?.origin === 'https://www.google.com'
      && mobileGoogleImagesUrl.pathname === '/search'
      && mobileGoogleImagesUrl.searchParams.get('tbm') === 'isch'
      && mobileGoogleImages?.target === '_blank'
      && mobileGoogleImages.rel?.split(/\s+/).includes('noopener')
      && mobileGoogleImages.rel?.split(/\s+/).includes('noreferrer')
  ), `Lien Google Images mobile invalide : ${JSON.stringify(mobileGoogleImages)}.`)
  const mobileTikTokSearch = decodeURIComponent(new URL(mobileTikTok.href).pathname)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const mobileYouTubeSearch = (new URL(mobileYouTube.href).searchParams.get('search_query') ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const mobileGoogleImagesSearch = (mobileGoogleImagesUrl?.searchParams.get('q') ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  await assert(mobileTikTokSearch.includes('recette-israelienne') && mobileYouTubeSearch.includes('recette israelienne') && mobileGoogleImagesSearch.includes('recette israelienne'),
    `Les recherches vidéo mobiles devraient rester israéliennes : ${JSON.stringify(mobileVideoLinks)}.`)
  await mobileLinkPage.close()
  await assert(browserErrors.length === 0, `Erreurs navigateur : ${browserErrors.join(' | ')}`)

  console.log(JSON.stringify({
    status: 'ok',
    catalogueCards: initialCards,
    sweetPhotoCards,
    ingredientCount,
    stepCount,
    plannerAddMenu,
    plannerSlotsAfterAdd,
    plannerSlotsAfterRemoval,
    modalExtraMealCounts,
    previewDays,
    previewMeals,
    storedSlots,
    storedSlotsAfterConfirmedRemoval,
    favoriteCards,
    shoppingItems,
    persistedShoppingChecks,
    mobileVideoLinks,
    pwa,
    screenshots: [
      '/tmp/meshi-auth-mobile.png',
      '/tmp/meshi-home-mobile.png',
      '/tmp/meshi-home-compact-desktop.png',
      '/tmp/meshi-recipe-mobile.png',
      '/tmp/meshi-planner-add-menu-mobile.png',
      '/tmp/meshi-preview-mobile.png',
      '/tmp/meshi-planner-mobile.png',
      '/tmp/meshi-shopping-tablet.png',
      '/tmp/meshi-home-desktop-dark.png',
      '/tmp/meshi-home-desktop-light.png',
      '/tmp/meshi-shopping-desktop-light.png',
      '/tmp/meshi-planner-desktop-light.png',
      '/tmp/meshi-catalog-desktop-light.png',
    ],
  }, null, 2))
} finally {
  let closeTimer
  const closed = await Promise.race([
    browser.close().then(() => true).catch(() => true),
    new Promise((resolve) => {
      closeTimer = setTimeout(() => resolve(false), 5_000)
      closeTimer.unref?.()
    }),
  ])
  if (closeTimer) clearTimeout(closeTimer)
  if (!closed) browser.process()?.kill('SIGTERM')
}
