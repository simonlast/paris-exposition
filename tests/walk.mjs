import { chromium } from 'playwright'
import { chrome } from './chrome.mjs'
import { preview } from 'vite'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { frameLog } from './frameLog.mjs'

// Open the build, enter, walk, and look at each part of the fair. A release waits
// for this, drawn on a graphics card (tools/checkDrawn.mjs). Pictures go to .test/walk.
// In software opening takes most of the time, so it can run in five parts: 1 is the
// entrance and the first steps, and the others open a link to their places.
//   npm run build && node tests/walk.mjs [1, 2, 3, 4 or 5]
const places = {
  bridge: '#0,0,-40,1.62,180,0,0,-1,explore',
  esplanade: '#0,0,300,1.62,180,0,0,-1,explore',
  court: '#0,0,528,1.62,180,0,0,-1,explore',
  cours: '#0,150,-95,1.62,90,0,0,-1,explore',
  photograph: '#0,70,94,29,-37,-11,1,-1,comparisons&match=A47096S',
  // Straight down on the sunlit crossing at the end of the bridge.
  above: '#0,0,85,100,0,-88,1,-1,explore',
  map: '#0,0,590,620,0,-62,1,-1,explore',
}
const part = Number(process.argv[2]) || 0
const share = [
  Object.keys(places),
  [],
  ['bridge'],
  ['cours', 'photograph'],
  ['map', 'above'],
  ['esplanade', 'court'],
][part]
const out = '.test/walk'
mkdirSync(out, { recursive: true })
const server = await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch(chrome)
try {
  // One screenshot takes several frames, and at full size each cost a slow machine up
  // to 200 s. The first part keeps the full size, the others draw a quarter as many
  // points of the same page.
  const page = await browser.newPage({
    viewport: { width: 480, height: 300 },
    deviceScaleFactor: part > 1 ? 0.5 : 1,
    reducedMotion: 'reduce',
  })
  // A slow hosted machine took 390 s for the first picture of the bridge, twice what
  // another took for the same work.
  page.setDefaultTimeout(600000)
  await frameLog(page)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('response', (r) => r.status() >= 400 && errors.push(r.status() + ' ' + r.url()))
  const see = async (name) => {
    await page.screenshot({ path: `${out}/${name}.jpg`, timeout: 600000 })
    console.log(name)
  }
  const site = server.resolvedUrls.local[0]
  if (part < 2) {
    await page.goto(site)
    await page.waitForSelector('#poster.ready')
    // Until then the pictures of the view all round hang before the scene.
    await page.waitForSelector('#outlook', { state: 'detached' })
    await see('poster')
    await page.click('#poster')
    await page.waitForSelector('#load[hidden]', { state: 'attached' })
    const spot = () =>
      page.evaluate(() => location.hash.slice(1).split(',').slice(1, 3).map(Number).join())
    await page.waitForFunction(() => location.hash.length > 1)
    const start = await spot()
    // A click on the road ahead walks there. Keys need more frames a second than
    // drawing in software gives; the tour on a Mac holds those.
    await page.mouse.click(240, 266)
    await page.waitForFunction((from) => {
      const [x, z] = location.hash.slice(1).split(',').slice(1, 3).map(Number)
      const [u, v] = from.split(',').map(Number)
      return Math.hypot(x - u, z - v) > 1
    }, start)
    console.log('walked from', start, 'to', await spot())
    await see('gate')
  } else {
    await page.goto(site + places[share[0]])
    await page.waitForSelector('#load[hidden]', { state: 'attached' })
    console.log('open')
  }
  for (const name of share) {
    if (part < 2 || name !== share[0]) {
      // Off the photo marks: the preview of one was counted as burnt out ground.
      await page.mouse.move(1, 1)
      await page.evaluate((h) => (location.hash = h), places[name])
      await page.waitForTimeout(4000)
    }
    await see(name)
    if (name !== 'above') continue
    // Sunlit roads keep their colour. In release 31 a tenth of this view was burnt out.
    const picture = (await page.screenshot({ timeout: 600000 })).toString('base64')
    const burnt = await page.evaluate(async (data) => {
      const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob())
      const paper = new OffscreenCanvas(image.width, image.height).getContext('2d')
      paper.drawImage(image, 0, 0)
      const { data: dots } = paper.getImageData(0, 0, image.width, image.height)
      let white = 0
      for (let i = 0; i < dots.length; i += 4)
        white += Math.min(dots[i], dots[i + 1], dots[i + 2]) > 225 ? 1 : 0
      return (4 * white) / dots.length
    }, picture)
    console.log('burnt out from above:', (100 * burnt).toFixed(1) + ' %')
    assert.ok(burnt < 0.02, 'sunlit ground is burnt out from above')
  }
  assert.deepEqual(errors, [])
  assert.ok(!/Unable to start/.test(await page.evaluate(() => document.body.innerText)))
} finally {
  await browser.close()
  await server.close()
}
