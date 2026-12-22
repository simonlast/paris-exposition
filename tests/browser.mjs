import { comparisonViews } from '../src/matches.ts'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { strict as assert } from 'node:assert'
import { publishedSite, revision } from '../tools/site.mjs'
import { mkdirSync } from 'node:fs'

// Exercise the compiled site below its repository path, just as Pages serves it.
const remote = process.argv.includes('--live') ? publishedSite : process.env.SITE_URL
const server = remote
  ? null
  : await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 4205 } })
const url = remote || server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
if (process.env.CI) {
  const page = await browser.newPage()
  console.log(
    await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }),
  )
  await page.close()
}
const errors = []
mkdirSync('.test', { recursive: true })

// Hosted desktop WebGL is CPU rendered. Split independent journeys there.
// npm run check and the live verification still make the connected journey.
async function exercise(mobile, part = 'all') {
  const page = await browser.newPage({
    viewport: mobile ? { width: 393, height: 852 } : { width: 1440, height: 900 },
    // Hosted runners render WebGL on the CPU. Keep layout sizes, sample fewer pixels.
    deviceScaleFactor: process.env.CI ? 0.5 : 1,
    // Hold the water still between actions on the CPU runner.
    reducedMotion: process.env.CI ? 'reduce' : 'no-preference',
    hasTouch: mobile,
    isMobile: mobile,
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  page.setDefaultTimeout(process.env.CI ? 90000 : 45000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  const name = mobile ? 'touch' : 'desktop'
  console.log(name, 'starting')
  const click = (selector) => (mobile ? page.tap(selector) : page.click(selector))
  const title = () => page.textContent('#title')
  const shot = (stage) => page.screenshot({ path: '.test/' + name + '-' + stage + '.jpg', quality: 90 })
  const ready = async () => {
    await page.waitForSelector('#load[hidden]', { state: 'attached' })
    await page.waitForSelector('#query', { state: 'attached' })
    await page.evaluate(() => document.fonts.ready)
  }
  const share = async () => {
    await click('#share')
    await page.waitForFunction(() => document.querySelector('#toast').textContent === 'View link copied')
    return page.evaluate(() => navigator.clipboard.readText())
  }
  const reloadView = async () => {
    const link = await share()
    await page.goto('about:blank')
    await page.goto(link)
    await ready()
    assert.equal(await share(), link)
    return link
  }
  await page.goto(url)
  await ready()
  assert.equal(await title(), 'Pont Alexandre III')
  await shot('initial')
  if (part !== 'archive') await walkAndMap()
  if (part !== 'tour') await browseArchive()
  await click('#brand')
  assert.equal(await title(), 'Pont Alexandre III')
  if (!mobile && part !== 'archive') await tour()
  await page.close()
  console.log(name, part, 'passed')

  async function walkAndMap() {
    await click('#walk')
    assert.match(await page.textContent('#walk'), /Aerial view/)
    if (mobile) {
      const cd = await page.context().newCDPSession(page)
      const bounds = await page.locator('[data-key="w"]').boundingBox()
      const touchPoints = [{ x: bounds.x + 21, y: bounds.y + 21 }]
      await cd.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints })
      // Two frames of acceleration can round to zero at high refresh rates.
      await page.waitForTimeout(150)
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
      await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } else {
      await page.keyboard.down('w')
      // Two frames of acceleration can round to zero at high refresh rates.
      await page.waitForTimeout(150)
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
      await page.keyboard.up('w')
      await page.mouse.move(680, 385)
      await page.mouse.down()
      await page.mouse.move(800, 360, { steps: 5 })
      await page.mouse.up()
    }
    const bookmark = await reloadView()
    const values = new URL(bookmark).hash.slice(1).split(',')
    if (process.argv.includes('--live') || process.env.VITE_BUILD) {
      const build = process.env.VITE_BUILD?.slice(0, 12) || revision
      assert.equal(new URL(bookmark).searchParams.get('v'), build)
      assert.ok(bookmark.includes('build=' + build))
    }
    assert.equal(+values[3], 1.62, 'walking height survives sharing and reload')
    assert.ok(+values[2] < 55, 'movement on the bridge')
    if (!mobile) assert.ok(Math.abs(+values[4]) > 5, 'drag rotation')
    await shot('walking')
    console.log(name, 'walking and sharing passed')
    await click('#next')
    assert.equal(await title(), 'Rue des Boutiques')
    if (!mobile) {
      await page.keyboard.press('h')
      assert.ok(await page.isHidden('#destination'))
      assert.ok(await page.isHidden('header'))
      assert.ok(await page.isVisible('#view'))
      await shot('boutiques')
      await page.keyboard.press('h')
      assert.ok(await page.isVisible('#destination'))
    }
    await click('#details')
    await click('#compare')
    assert.ok(await page.isVisible('#plate'))
    await page.locator('#opacity').focus()
    await page.keyboard.press('ArrowRight')
    assert.equal(await page.locator('#plate').evaluate((e) => e.style.opacity), '0.56')
    if (!mobile) {
      assert.match(await reloadView(), /opacity=56/)
      assert.ok(await page.isVisible('#plate'))
    }
    await click('#closeCompare')
    await click('#mini')
    await click('#zoomIn')
    await click('#zoomOut')
    await click('#fit')
    await shot('map')
    await click('#find')
    await page.fill('#find', 'Pologne')
    await click('#list button')
    if (mobile) {
      assert.match(await reloadView(), /map=/)
      assert.match(await page.innerText('#choice'), /Pologne/)
    }
    await click('#openPhoto')
    await page.waitForFunction(() => document.querySelector('#lightbox img')?.naturalWidth > 0)
    await click('#closePhoto')
    await click('#jump')
    assert.equal(await title(), 'Pologne')
    await shot('poland')
    // The waterfront restaurants share plan numbers with inland
    // buildings. Search for each by name and verify the actual arrival.
    for (const [term, label, image] of [
      ['Tamise', 'La Tamise', 'A73765X'],
      ['Corne', 'La Corne d’Or', 'A45418'],
      ['Belgique', 'Belgique', 'A47136S'],
      ['Italie', 'Italie', 'A45525'],
    ]) {
      await click('#mini')
      await click('#find')
      await page.fill('#find', term)
      const row = page.locator('#list button').filter({ hasText: label })
      assert.equal(await row.count(), 1)
      if (mobile) await row.tap()
      else await row.click()
      assert.ok((await page.getAttribute('#openPhoto img', 'src')).endsWith('/' + image + '.jpg'))
      await click('#jump')
      assert.equal(await title(), label)
      await shot('visit-' + image)
    }
    console.log(name, 'photo and map passed')
  }

  async function browseArchive() {
    await click('#archiveBtn')
    await page.waitForFunction(() => document.querySelector('.photo img')?.naturalWidth > 0)
    await shot('archive')
    await page.fill('#query', 'PH2641')
    await click('.photo')
    const collard = page.locator('#lightbox .credit')
    assert.match(await collard.textContent(), /Collard.*1851–1861.*Musée Carnavalet/)
    assert.equal(await collard.locator('a[href$="/full/PH2641.jpg"]').count(), 1)
    assert.equal(await page.locator('#matchPhoto').count(), 0)
    await click('#closePhoto')
    await page.fill('#query', 'Delza')
    await click('.photo')
    await click('#matchPhoto')
    await page.waitForFunction(() => document.querySelector('#original').naturalWidth > 0)
    assert.match(await page.textContent('#historical'), /A45530/)
    const plate = await page.locator('#original').boundingBox(),
      scene = await page.locator('#view').boundingBox()
    assert.equal(plate.width, scene.width)
    assert.equal(plate.height, scene.height)
    assert.ok(mobile ? scene.y >= plate.y + plate.height : scene.x >= plate.x + plate.width)
    assert.ok(await page.isHidden('#pad'))
    await shot('match')
    if (!mobile) assert.match(await reloadView(), /match=A45530/)
    // Both the top edge of a portrait scan and its caption can be hidden by
    // the immersive header while the two image rectangles still match.
    const start = comparisonViews.findIndex((m) => m.id === 'A45530')
    for (const { id } of [...comparisonViews.slice(start), ...comparisonViews.slice(0, start)]) {
      if (id !== 'A45530') await click('#otherPlate')
      await page.locator('#original').evaluate((img) => img.decode())
      const [header, caption, photo, label, render, button] = await Promise.all(
        ['header', '#historical', '#original', '#rendered', '#view', '#fromHere'].map((s) =>
          page.locator(s).boundingBox(),
        ),
      )
      assert.ok((await page.textContent('#historical')).includes(id))
      assert.ok(caption.y >= header.y + header.height)
      assert.ok(caption.y + caption.height <= photo.y)
      assert.ok(label.y >= (mobile ? photo.y + photo.height : header.y + header.height))
      assert.ok(label.y + label.height <= render.y)
      assert.ok(render.y + render.height <= button.y)
      assert.equal(photo.width, render.width)
      assert.equal(photo.height, render.height)
    }
    await click('#fromHere')
    assert.ok(await page.isHidden('#pair'))
    assert.ok(await page.isVisible('#view'))
    await click('#archiveBtn')
    await page.fill('#query', '')

    await click('#nextPage')
    await click('#back')
    // Provence has a place but no comparison camera, so it offers the visit.
    await page.fill('#query', 'A45402')
    await click('.photo')
    await click('#goPhoto')
    assert.equal(await title(), 'Provence')
    await click('#archiveBtn')
    await page.fill('#query', '')
    await click('[data-tab="1"]')
    await page.fill('#query', 'pont alexandre')
    assert.ok((await page.locator('#results a').count()) > 0)
    await click('[data-tab="2"]')
    await page.fill('#query', 'PLUMET')
    if (!mobile) {
      await reloadView()
      assert.equal(await page.inputValue('#query'), 'PLUMET')
    }
    assert.match(await page.getAttribute('#results a', 'href'), /cnum.cnam.fr/)
    await page.fill('#query', '')
    await click('[data-tab="3"]')
    assert.ok((await page.locator('#results a').count()) >= 15)
    await click('[data-tab="4"]')
    await page.fill('#query', 'Siégel')
    // The MAX plate now indexes Siégel mannequins as well as the two
    // direct storefront records. Check identities as the archive grows.
    for (const id of ['MAD-Siegel', 'CNAM-XI-23', 'Herbst-32'])
      assert.equal(await page.locator('[data-target="' + id + '"]').count(), 1)
    assert.match(await page.getAttribute('[data-target="Herbst-32"] a', 'href'), /pdf#page=15$/)
    if (!mobile) await reloadView()
    assert.equal(await page.inputValue('#query'), 'Siégel')
    await click('[data-target="Herbst-32"] [data-related="A47154"]')
    assert.ok(await page.isVisible('#matchPhoto'))
    await click('#closePhoto')
    // A link-only period source must remain discoverable and lead back
    // to the registered photograph without loading an unlicensed scan.
    await page.fill('#query', 'PC26')
    const postcard = page.locator('[data-target="PC26"]')
    assert.equal(await postcard.count(), 1)
    assert.equal(await postcard.locator('img').count(), 0)
    assert.equal(await postcard.locator('a[href*="arianamartin.com"]').count(), 1)
    await click('[data-target="PC26"] [data-related="751"]')
    assert.ok(await page.isVisible('#matchPhoto'))
    await click('#closePhoto')
    for (const id of ['A73765X', 'A47099', 'A45572S', 'PH2641']) {
      await page.fill('#query', id)
      const scan = page.locator(`[data-target="${id}"] a[href$="/full/${id}.jpg"] img`)
      await scan.scrollIntoViewIfNeeded()
      await scan.evaluate((img) => img.decode())
    }
    // A study also listed for research opens its own plate, with the
    // related benchmark remaining available as a separate control.
    await page.fill('#query', 'A73765X')
    const study = page.locator('[data-target="A73765X"]')
    assert.equal(await study.locator('[data-related]').count(), 2)
    await click('[data-target="A73765X"] [data-related="A73765X"]')
    assert.match(await page.innerText('#matchPhoto'), /Camera study/)
    assert.equal(await page.getAttribute('#lightbox img', 'src'), './photos/A73765X.jpg')
    await click('#closePhoto')
    await page.fill('#query', '750')
    const east = page.locator('[data-target="750"]')
    await east.locator('img').scrollIntoViewIfNeeded()
    await east.locator('img').evaluate((img) => img.decode())
    assert.equal(await east.locator('a[href$="/full/750.jpg"] img').count(), 1)
    assert.equal(await east.locator('[data-related="A45530"]').count(), 1)
    await page.fill('#query', 'later detail')
    assert.equal(await page.locator('[data-target] img').count(), 3)
    for (const img of await page.locator('[data-target] img').all()) {
      await img.scrollIntoViewIfNeeded()
      await img.evaluate((i) => i.decode())
    }
    await page.fill('#query', '')
    await shot('future')
    await click('#guide')
    assert.ok(await page.isVisible('#help'))
    const report = new URL(await page.getAttribute('#feedback', 'href'))
    assert.match(report.searchParams.get('body'), /View: .*&build=.*&vp=/)
    await click('#closeHelp')
  }

  async function tour() {
    const names = new Set()
    for (let i = 0; i < 10; i++) {
      assert.equal(await page.getByRole('heading').and(page.locator('#captions h1')).count(), 1)
      assert.equal(await page.locator('#counts > span:visible').count(), 1)
      assert.equal(await page.locator('#count').innerText(), String(i + 1).padStart(2, '0') + ' / 10')
      names.add(await title())
      await click('#details')
      await page.waitForFunction(() => document.querySelector('#enlarge img')?.naturalWidth > 0)
      await click('#closeNotes')
      await shot('stop-' + i)
      await click('#next')
    }
    assert.equal(names.size, 10)
    await page.keyboard.press('m')
    await page.waitForSelector('#plan')
    await page.keyboard.press('m')
    await page.waitForSelector('#view')
  }
}
try {
  console.log('Checking', url)
  const options = process.argv.slice(2).filter((x) => x !== '--live')
  assert.ok(
    options.length <= 1 &&
      (!options.length || ['--desktop', '--touch', '--tour', '--archive'].includes(options[0])),
  )
  const [suite] = options
  if (suite !== '--touch')
    await exercise(false, suite === '--tour' ? 'tour' : suite === '--archive' ? 'archive' : 'all')
  if (!suite || suite === '--touch') await exercise(true)
  assert.deepEqual(errors, [])
} catch (error) {
  for (const context of browser.contexts()) {
    for (const page of context.pages())
      await page.screenshot({ path: '.test/failure.jpg', timeout: 5000 }).catch(console.error)
  }
  throw error
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
  if (server) await server.close()
}
