import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const base = process.env.CUISINE_COMMUNE_URL ?? 'http://127.0.0.1:4173'
const output = process.env.CUISINE_COMMUNE_QA_OUTPUT ?? 'output/qa-japanese-illustrations'
const vite = await createServer({ configFile: false, logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom' })
let recipes
try { ({ recipes } = await vite.ssrLoadModule('/src/data/recipes.ts')) } finally { await vite.close() }
const jp = recipes.filter(r => r.country === 'JP')
assert.equal(jp.length, 800)
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const checks = []
try {
  for (const [width, height] of [[320,568], [390,844], [820,1180], [1440,900], [844,390]]) {
    const context = await browser.createBrowserContext()
    const page = await context.newPage()
    await page.setViewport({ width, height, deviceScaleFactor: 1 })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(base, { waitUntil: 'networkidle0' })
    await page.waitForSelector('button')
    const explore = await page.$$('button')
    let entered = false
    for (const button of explore) {
      if ((await button.evaluate(el => el.textContent?.trim())) === 'Explorer sans compte') { await button.click(); entered = true; break }
    }
    assert.ok(entered, 'Guest entry missing')
    await page.waitForSelector('.home-view')
    for (const recipe of [jp[0], jp[401], jp[660], jp[799], recipes.find(r => r.country === 'TH')]) {
      await page.goto(base + '/#recette/' + recipe.country + '/' + encodeURIComponent(recipe.slug), { waitUntil: 'networkidle0' })
      await page.waitForFunction(() => { const img = document.querySelector('.recipe-visual--hero img'); return img?.complete && img.naturalWidth > 0 })
      const image = await page.$eval('.recipe-visual--hero img', img => ({ src: new URL(img.currentSrc).pathname, width: img.naturalWidth, height: img.naturalHeight, alt: img.alt }))
      // srcset density correction rounds natural dimensions to integer CSS pixels.
      assert.ok(Math.abs(image.width - image.height * 4 / 3) <= 1.5)
      if (recipe.country === 'JP') {
        assert.ok(image.src.startsWith('/recipe-illustrations/jp/') && image.src.includes(recipe.id))
        assert.equal(image.alt, 'Illustration de ' + recipe.title)
        assert.match(await page.$eval('.photo-credit summary', el => el.textContent), /Illustration.*Imagegen.*Générée par IA/)
      } else {
        assert.ok(image.src.startsWith('/recipe-images/'))
        assert.equal(image.alt, 'Photo de ' + recipe.title)
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
      if (recipe.id === jp[799].id) await page.screenshot({ path: `${output}/final-${width}x${height}.png` })
    }
    if (width === 390) {
      await page.goto(base + '/#recette/JP/' + encodeURIComponent(jp[799].slug), { waitUntil: 'networkidle0' })
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
      await page.waitForFunction(() => { const img = document.querySelector('.recipe-visual--hero img'); return img?.complete && img.naturalWidth > 0 })
      await page.setOfflineMode(true)
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.waitForFunction(() => { const img = document.querySelector('.recipe-visual--hero img'); return img?.complete && img.naturalWidth > 0 })
      assert.ok((await page.$eval('.recipe-visual--hero img', img => img.currentSrc)).includes('/recipe-illustrations/jp/'))
      checks.push({ offlinePreviouslyViewedRecipe: true })
      await page.setOfflineMode(false)
    }
    assert.deepEqual(errors, [])
    checks.push({ viewport: [width, height], japaneseVariants: 4, otherCountryPhoto: true, noOverflow: true })
    await context.close()
  }
  const report = { status: 'pass', checks, accountCreated: false }
  await writeFile(`${output}/browser-results-final.json`, JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report))
} finally { await browser.close() }
