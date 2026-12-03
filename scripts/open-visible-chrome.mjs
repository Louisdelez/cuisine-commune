import puppeteer from 'puppeteer-core'

const baseUrl = process.env.CUISINE_COMMUNE_URL ?? process.env.MIATLAS_URL ?? process.env.MESHI_URL ?? 'http://127.0.0.1:4173'
const chromePath = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const profilePath = process.env.MESHI_CHROME_PROFILE ?? '/tmp/meshi-pwa-visible'

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: false,
  userDataDir: profilePath,
  defaultViewport: { width: 820, height: 900, deviceScaleFactor: 1 },
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--window-size=820,1020',
    '--window-position=830,30',
  ],
})

const [page] = await browser.pages()

const catalogCountryValues = ['all', 'JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP']
const catalogSortValues = ['popular', 'quick', 'alpha', 'country']
const cuisineValues = ['ALL', 'JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP']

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
      if (intersectionRight <= intersectionLeft || intersectionBottom <= intersectionTop) return true
      const hit = document.elementFromPoint(
        (intersectionLeft + intersectionRight) / 2,
        (intersectionTop + intersectionBottom) / 2,
      )
      return hit === option || Boolean(hit && option.contains(hit))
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
      optionsHitTest: optionHitTests.every(Boolean),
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
  if (!clicked) throw new Error(`Option ${value} introuvable dans le menu ${name}.`)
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
  if (count !== 0) throw new Error(`${label} contient encore ${count} <select> natif(s).`)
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
  if (state.active !== country || !state.insideViewport || !state.internalOverflowContained || !state.clearOfTrigger
    || !state.menuHitTest || !state.optionsHitTest) {
    throw new Error(`Pays ${country} non sélectionné ou menu coupé : ${JSON.stringify(state)}`)
  }
  await closeCatalogMenu('country-filter', true)
}

async function inspectCatalogFilterPanel() {
  const filterButton = '.catalog-tools .button--filter'
  if (await page.$eval(filterButton, (button) => button.getAttribute('aria-expanded')) !== 'true') {
    await page.click(filterButton)
  }
  await page.waitForSelector('[data-meshi-select="catalog-category"]')
  await page.waitForSelector('[data-meshi-select="catalog-diet"]')
  await assertNoNativeSelect('Le panneau de filtres du catalogue')
  const category = await meshiSelectValues('catalog-category')
  const diet = await meshiSelectValues('catalog-diet')
  if (category.values.length < 1 || category.values[0] !== 'Toutes' || category.active !== 'Toutes'
    || !category.insideViewport || !category.clearOfTrigger || !category.menuHitTest || !category.optionsHitTest) {
    throw new Error(`Menu des catégories invalide : ${JSON.stringify(category)}`)
  }
  if (diet.values.join('|') !== 'Tous|Végétarien|Végétalien|Pescétarien'
    || diet.active !== 'Tous' || !diet.insideViewport || !diet.clearOfTrigger || !diet.menuHitTest || !diet.optionsHitTest) {
    throw new Error(`Menu d’alimentation invalide : ${JSON.stringify(diet)}`)
  }
  await page.click(filterButton)
  await page.waitForSelector('[data-meshi-select="catalog-category"]', { hidden: true })
  return { category, diet }
}

async function inspectCatalogMenus(expectedCountry) {
  await assertNoNativeSelect('Le catalogue')

  await openCatalogMenu('country-filter')
  const country = await catalogMenuSnapshot('country-filter', 'data-country-filter-option')
  if (country.role !== 'listbox'
    || country.values.join('|') !== catalogCountryValues.join('|')
    || !country.roles.every((role) => role === 'option')
    || country.active !== expectedCountry
    || !country.insideViewport
    || !country.internalOverflowContained
    || !country.triggerControlsMenu
    || !country.clearOfTrigger
    || !country.menuHitTest
    || !country.optionsHitTest) {
    throw new Error(`Menu pays invalide ou coupé : ${JSON.stringify(country)}`)
  }
  await closeCatalogMenu('country-filter', true)

  await openCatalogMenu('sort')
  const initialSort = await catalogMenuSnapshot('sort', 'data-sort-option')
  if (initialSort.role !== 'listbox'
    || initialSort.values.join('|') !== catalogSortValues.join('|')
    || !initialSort.roles.every((role) => role === 'option')
    || !catalogSortValues.includes(initialSort.active)
    || !initialSort.insideViewport
    || !initialSort.triggerControlsMenu
    || !initialSort.clearOfTrigger
    || !initialSort.menuHitTest
    || !initialSort.optionsHitTest) {
    throw new Error(`Menu de tri invalide ou coupé : ${JSON.stringify(initialSort)}`)
  }
  await closeCatalogMenu('sort', true)
  await chooseMeshiSelect('sort', 'quick')
  await openCatalogMenu('sort')
  const selectedSort = await catalogMenuSnapshot('sort', 'data-sort-option')
  if (selectedSort.active !== 'quick' || !selectedSort.insideViewport || !selectedSort.clearOfTrigger || !selectedSort.menuHitTest) {
    throw new Error(`Tri rapide non sélectionné ou menu coupé : ${JSON.stringify(selectedSort)}`)
  }
  await closeCatalogMenu('sort')
  const filters = await inspectCatalogFilterPanel()
  return { nativeSelectCount: 0, country, initialSort, selectedSort, filters }
}

await page.goto(baseUrl, { waitUntil: 'domcontentloaded' })
await page.evaluate(async () => {
  const registrations = await navigator.serviceWorker?.getRegistrations?.() ?? []
  await Promise.all(registrations.map((registration) => registration.unregister()))
  const cacheNames = await caches.keys()
  await Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName)))
})
await page.goto(`${baseUrl}/?build=${Date.now()}`, { waitUntil: 'networkidle0' })

if (!await page.$('.app-nav')) {
  await page.click('.auth-guest')
  await page.waitForSelector('.app-nav')
}

const navigation = await page.$eval('.app-nav', (element) => {
  const box = element.getBoundingClientRect()
  return {
    labels: [...element.querySelectorAll('.app-nav__items > button')].map((button) => button.textContent?.trim()),
    countrySelectors: element.querySelectorAll('[data-country-trigger], [data-country-filter-trigger], [data-country-filter]').length,
    bottomGap: Math.round(window.innerHeight - box.bottom),
    width: Math.round(box.width),
    height: Math.round(box.height),
    display: getComputedStyle(element).display,
  }
})

if (navigation.labels.length !== 7 || navigation.labels[3] !== 'Social' || navigation.countrySelectors !== 0 || navigation.bottomGap < 24 || navigation.bottomGap > 40) {
  throw new Error(`Barre basse invalide : ${JSON.stringify(navigation)}`)
}

await page.waitForSelector('.home-view[data-home-scope="global"]')
await assertNoNativeSelect('L’accueil')
const homeStructure = await page.evaluate(() => ({
  countries: [...document.querySelectorAll('[data-home-country]')].map((tile) => tile.getAttribute('data-home-country')),
  weekDays: document.querySelectorAll('.home-week__days > button').length,
}))
if (homeStructure.countries.join('|') !== 'JP|TH|CN|KR|DZ|IT|IN|BR|RU|IL|FR|CH|DE|GR|PT|SE|NO|BE|ES|UA|GB|MA|US|CA|AU|VN|MX|BO|NP' || homeStructure.weekDays !== 7) {
  throw new Error(`Accueil global incomplet : ${JSON.stringify(homeStructure)}`)
}

const requestedCountry = process.env.MESHI_COUNTRY
if (requestedCountry && !['JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP'].includes(requestedCountry)) {
  throw new Error(`Pays inconnu : ${requestedCountry}`)
}
const requestedCatalogMenu = process.env.MESHI_OPEN_CATALOG_MENU
if (requestedCatalogMenu && !['country-filter', 'sort'].includes(requestedCatalogMenu)) {
  throw new Error(`Menu catalogue inconnu : ${requestedCatalogMenu}`)
}
let catalogFilter
if (requestedCountry) {
  await page.click(`[data-home-country="${requestedCountry}"]`)
  await page.waitForSelector('.catalog-view [data-country-filter-trigger]')
  catalogFilter = await inspectCatalogMenus(requestedCountry)
}

if (requestedCatalogMenu) {
  if (!await page.$('.catalog-view')) {
    await page.evaluate(() => {
      const recipesButton = [...document.querySelectorAll('.app-nav__items > button')]
        .find((button) => button.textContent?.trim() === 'Recettes')
      recipesButton?.click()
    })
    await page.waitForSelector('.catalog-view')
  }
  await openCatalogMenu(requestedCatalogMenu)
}

const requestedSocial = (process.env.CUISINE_COMMUNE_OPEN_SOCIAL ?? process.env.MIATLAS_OPEN_SOCIAL) === '1'
if (requestedSocial) {
  await page.click('[data-nav-item="social"]')
  await page.waitForSelector('.social-view')
  await page.waitForFunction(() => !document.querySelector('.social-loading'))
  await page.screenshot({ path: '/tmp/miatlas-visible-social.png' })
}

await page.screenshot({ path: '/tmp/meshi-visible-chrome-bar.png' })

let plannerAddMenu
let plannerRemoveActions
let plannerRemoveConfirmation
let plannerTop
let plannerCountryControls
if (process.env.MESHI_OPEN_PLANNER === '1') {
  const opened = await page.evaluate(() => {
    const button = [...document.querySelectorAll('.app-nav__items > button')]
      .find((candidate) => candidate.textContent?.trim() === 'Planning')
    if (!button) return false
    button.click()
    return true
  })
  if (!opened) throw new Error('Onglet Planning introuvable dans Chrome visible.')
  await page.waitForSelector('.planner-view')
  await page.waitForSelector('[data-planner-add-meal]')
  await assertNoNativeSelect('Le planning')
  if (await page.$('.planner-extra-meals')) {
    throw new Error('Le réglage goûter/dessert ne doit plus apparaître dans le planning principal.')
  }
  await new Promise((resolve) => setTimeout(resolve, 450))
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  plannerTop = await page.$eval('.planner-intro', (element) => {
    const box = element.getBoundingClientRect()
    return { scrollY: window.scrollY, top: box.top, bottom: box.bottom, viewportHeight: window.innerHeight }
  })
  if (plannerTop.scrollY > 1 || plannerTop.top < -1 || plannerTop.bottom > plannerTop.viewportHeight) {
    throw new Error(`Haut du planning coupé : ${JSON.stringify(plannerTop)}`)
  }
  await page.screenshot({ path: '/tmp/meshi-visible-planner-top.png' })
  const pickerTrigger = await page.$('.plan-slot--empty .empty-slot-button, .plan-slot--filled [title="Remplacer"]')
  if (pickerTrigger) {
    await pickerTrigger.evaluate((button) => button.click())
    await page.waitForSelector('[data-meshi-select="picker-country"]')
    await assertNoNativeSelect('Le choix manuel de recette')
    const pickerCountry = await meshiSelectValues('picker-country')
    if (pickerCountry.values.join('|') !== cuisineValues.join('|')
      || !pickerCountry.insideViewport || !pickerCountry.clearOfTrigger || !pickerCountry.menuHitTest || !pickerCountry.optionsHitTest) {
      throw new Error(`Pays du sélecteur manuel incomplets ou menu masqué : ${JSON.stringify(pickerCountry)}`)
    }
    await chooseMeshiSelect('picker-country', requestedCountry ?? 'TH')
    await page.keyboard.press('Escape')
    await page.waitForSelector('[data-meshi-select="picker-country"]', { hidden: true })
  }
  await page.click('.planner-intro .button--primary')
  await page.waitForSelector('.auto-plan-settings')
  await assertNoNativeSelect('La génération automatique')
  const autoCountry = await meshiSelectValues('auto-plan-cuisine')
  plannerCountryControls = {
    periods: await page.$$eval('.auto-plan-periods button', (buttons) => buttons.map((button) => button.textContent?.trim())),
    countries: autoCountry.values,
    menus: {},
  }
  for (const [name, expectedValues] of [
    ['auto-plan-household', ['1', '2', '3', '4', '5', '6', '7', '8']],
    ['auto-plan-max-time', ['20', '30', '45', '60', '90']],
    ['auto-plan-diet', ['Tous', 'Végétarien', 'Végétalien', 'Pescétarien']],
    ['auto-plan-variety', ['Douce', 'Équilibrée', 'Maximale']],
  ]) {
    const menu = await meshiSelectValues(name)
    plannerCountryControls.menus[name] = menu
    if (menu.values.join('|') !== expectedValues.join('|')
      || !menu.insideViewport || !menu.clearOfTrigger || !menu.menuHitTest || !menu.optionsHitTest) {
      throw new Error(`Menu ${name} incomplet ou masqué : ${JSON.stringify(menu)}`)
    }
  }
  if (plannerCountryControls.periods.join('|') !== 'Jour|Semaine|Mois'
    || plannerCountryControls.countries.join('|') !== cuisineValues.join('|')
    || !autoCountry.insideViewport || !autoCountry.clearOfTrigger || !autoCountry.menuHitTest || !autoCountry.optionsHitTest) {
    throw new Error(`Réglages automatiques multi-pays incomplets : ${JSON.stringify(plannerCountryControls)}`)
  }
  await page.keyboard.press('Escape')
  await page.waitForSelector('.auto-plan-settings', { hidden: true })
  plannerRemoveActions = await page.$$eval('[data-remove-meal]', (actions) => actions.filter((action) => {
    const style = getComputedStyle(action)
    const box = action.getBoundingClientRect()
    return style.display !== 'none' && style.visibility !== 'hidden' && box.width > 0 && box.height > 0
  }).map((action) => ({
    meal: action.getAttribute('data-remove-meal'),
    occurrence: action.getAttribute('data-remove-occurrence'),
    surface: action.getAttribute('data-remove-surface'),
    label: action.getAttribute('aria-label'),
  })))
  const filledRemoveSelector = '.mobile-day-plan .plan-slot--filled [data-remove-meal]'
  if (await page.$(filledRemoveSelector)) {
    await page.click(filledRemoveSelector)
    await page.waitForSelector('.remove-meal-confirm', { visible: true })
    plannerRemoveConfirmation = await page.$eval('.remove-meal-confirm', (element) => {
      const panel = element.closest('.modal-panel')
      const panelBox = panel?.getBoundingClientRect()
      const confirm = element.querySelector('[data-confirm-remove-meal]')
      const confirmBox = confirm?.getBoundingClientRect()
      const hit = confirmBox && document.elementFromPoint(confirmBox.left + confirmBox.width / 2, confirmBox.top + confirmBox.height / 2)
      return {
        text: element.textContent?.replace(/\s+/g, ' ').trim(),
        panelInsideViewport: Boolean(panelBox && panelBox.top >= 0 && panelBox.bottom <= window.innerHeight),
        confirmClickable: Boolean(confirm && (hit === confirm || confirm.contains(hit))),
      }
    })
    if (!plannerRemoveConfirmation.panelInsideViewport || !plannerRemoveConfirmation.confirmClickable) {
      throw new Error(`Confirmation de suppression masquée : ${JSON.stringify(plannerRemoveConfirmation)}`)
    }
    await page.screenshot({ path: '/tmp/meshi-visible-planner-remove-confirm.png' })
    await page.click('.remove-meal-confirm .button--secondary')
    await page.waitForSelector('.remove-meal-confirm', { hidden: true })
  }
  await page.$eval('[data-planner-add-meal]', (element) => element.scrollIntoView({ behavior: 'instant', block: 'center' }))
  await new Promise((resolve) => setTimeout(resolve, 200))
  await page.click('[data-planner-add-meal]')
  await page.waitForSelector('[data-add-meal-menu]', { visible: true })
  plannerAddMenu = await page.$$eval('[data-add-meal]', (options) => options.map((option) => ({
    label: option.textContent?.replace(/\s+/g, ' ').trim(),
    meal: option.getAttribute('data-add-meal'),
    currentCount: option.getAttribute('data-current-count'),
    disabled: option.hasAttribute('disabled'),
  })))
  if (plannerAddMenu.length !== 2 || !plannerAddMenu.some(({ meal }) => meal === 'snack') || !plannerAddMenu.some(({ meal }) => meal === 'dessert')) {
    throw new Error(`Menu d'ajout incomplet : ${JSON.stringify(plannerAddMenu)}`)
  }
  await page.screenshot({ path: '/tmp/meshi-visible-planner-sweets.png' })
}

let recipeVideoLinks
let recipeNavigation
if (process.env.MESHI_OPEN_RECIPE === '1') {
  const destinationOpened = await page.evaluate((destination) => {
    const button = [...document.querySelectorAll('.app-nav__items > button')]
      .find((candidate) => candidate.textContent?.trim() === destination)
    if (!button) return false
    button.click()
    return true
  }, requestedCountry ? 'Recettes' : 'Accueil')
  if (!destinationOpened) throw new Error('Vue de recette introuvable dans Chrome visible.')
  if (requestedCountry) {
    await page.waitForSelector('.catalog-view [data-country-filter-trigger]')
    await selectCatalogCountry(requestedCountry)
    await page.waitForFunction(() => document.querySelectorAll('.recipe-grid .recipe-card').length > 0)
    await page.click('.recipe-grid .recipe-card .recipe-card__open')
  } else {
    await page.waitForSelector('.home-view')
    await page.click('.featured-actions .button--cream')
  }
  await page.waitForSelector('.recipe-video-search__actions')
  await page.waitForFunction(() => document.querySelectorAll('.recipe-video-search__actions a').length === 3)
  await new Promise((resolve) => setTimeout(resolve, 350))
  await page.$eval('.recipe-video-search', (element) => element.scrollIntoView({ block: 'center' }))
  await new Promise((resolve) => setTimeout(resolve, 200))
  recipeVideoLinks = await page.$$eval('.recipe-video-search__actions a', (links) => links.map((link) => ({
    platform: link.getAttribute('data-video-platform'),
    href: link.getAttribute('href'),
    target: link.getAttribute('target'),
    rel: link.getAttribute('rel'),
  })))
  const recipeCountry = await page.$eval('.recipe-detail', (element) => element.getAttribute('data-country'))
  if (requestedCountry && recipeCountry !== requestedCountry) throw new Error(`Fiche du mauvais pays : ${recipeCountry}`)
  const expectedCuisine = {
    JP: 'recette japonaise',
    TH: 'recette thailandaise',
    CN: 'recette chinoise',
    KR: 'recette coreenne',
    DZ: 'recette algerienne',
    IT: 'recette italienne',
    IN: 'recette indienne',
    BR: 'recette bresilienne',
    RU: 'recette russe',
    IL: 'recette israelienne',
  }[recipeCountry]
  for (const link of recipeVideoLinks) {
    const url = new URL(link.href, baseUrl)
    const query = url.searchParams.get(link.platform === 'youtube' ? 'search_query' : 'q') ?? url.pathname
    const normalizedQuery = query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ')
    if (!normalizedQuery.includes(expectedCuisine)) throw new Error(`Recherche vidéo du mauvais pays : ${link.href}`)
  }
  const googleImagesLink = recipeVideoLinks.find((link) => link.platform === 'google-images')
  const googleImagesUrl = googleImagesLink ? new URL(googleImagesLink.href) : null
  if (recipeVideoLinks.length !== 3
    || googleImagesUrl?.origin !== 'https://www.google.com'
    || googleImagesUrl.pathname !== '/search'
    || googleImagesUrl.searchParams.get('tbm') !== 'isch'
    || googleImagesLink?.target !== '_blank'
    || !googleImagesLink.rel?.split(/\s+/).includes('noopener')
    || !googleImagesLink.rel?.split(/\s+/).includes('noreferrer')) {
    throw new Error(`Lien Google Images visible invalide : ${JSON.stringify(googleImagesLink)}`)
  }
  await page.screenshot({ path: '/tmp/meshi-visible-recipe-video.png' })
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'auto' }))
  await new Promise((resolve) => setTimeout(resolve, 200))
  recipeNavigation = await page.evaluate(() => {
    const navigationElement = document.querySelector('.app-nav')
    const actionElement = document.querySelector('.detail-mobile-action')
    const topbarElement = document.querySelector('.detail-topbar')
    if (!navigationElement || !actionElement || !topbarElement) return null
    const navigation = navigationElement.getBoundingClientRect()
    const action = actionElement.getBoundingClientRect()
    const topbar = topbarElement.getBoundingClientRect()
    return {
      navigationVisible: getComputedStyle(navigationElement).display !== 'none',
      navigationTop: Math.round(navigation.top),
      navigationBottom: Math.round(navigation.bottom),
      actionTop: Math.round(action.top),
      actionBottom: Math.round(action.bottom),
      topbarBottom: Math.round(topbar.bottom),
      topGap: Math.round(action.top - topbar.bottom),
      bottomClearance: Math.round(navigation.top - action.bottom),
    }
  })
  if (!recipeNavigation?.navigationVisible || recipeNavigation.topGap < 4 || recipeNavigation.bottomClearance < 4) {
    throw new Error(`Navigation de fiche invalide : ${JSON.stringify(recipeNavigation)}`)
  }
  await page.screenshot({ path: '/tmp/meshi-visible-recipe-bars.png' })
}

const currentAccount = await page.evaluate(() => {
  const sessionId = localStorage.getItem('meshi.session.v1')
  const users = JSON.parse(localStorage.getItem('meshi.users.v1') ?? '[]')
  const account = users.find((candidate) => candidate.id === sessionId)
  return account ? { name: account.name, email: account.email, activeCountry: account.activeCountry } : null
})

console.log(JSON.stringify({ status: 'visible', profilePath, currentAccount, navigation, homeStructure, requestedCountry, requestedCatalogMenu, requestedSocial, catalogFilter, plannerTop, plannerCountryControls, plannerAddMenu, plannerRemoveActions, plannerRemoveConfirmation, recipeNavigation, recipeVideoLinks }, null, 2))

await new Promise(() => {})
