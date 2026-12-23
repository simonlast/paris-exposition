import { chromium } from 'playwright'
import { preview } from 'vite'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { frameLog } from './frameLog.mjs'

// The check that every release waits for. It draws in software, so it runs on any
// machine: open the build, enter, walk, and look at each part of the fair.
// Pictures go to .test/walk.
// Opening takes most of the time, so a release runs five parts side by side: 1 is
// the entrance and the first steps, and the others open a link to their places.
//   npm run build && npm run check:walk [1, 2, 3, 4 or 5]
const places = {
  bridge: '#0,0,-40,1.62,180,0,0,-1,explore',
  esplanade: '#0,0,300,1.62,180,0,0,-1,explore',
  court: '#0,0,528,1.62,180,0,0,-1,explore',
  cours: '#0,150,-95,1.62,90,0,0,-1,explore',
  photograph: '#0,70,94,29,-37,-11,1,-1,comparisons&match=A47096S',
  map: '#0,0,590,620,0,-62,1,-1,explore',
}
const part = Number(process.argv[2]) || 0
const share = [
  Object.keys(places),
  [],
  ['bridge'],
  ['cours', 'photograph'],
  ['map'],
  ['esplanade', 'court'],
][part]
const out = '.test/walk'
mkdirSync(out, { recursive: true })
const server = await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 0 } })
// On a hosted machine the second flag matters: without it Chrome takes half a
// minute for each frame, with it a few seconds.
const browser = await chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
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
      await page.evaluate((h) => (location.hash = h), places[name])
      await page.waitForTimeout(4000)
    }
    await see(name)
  }
  assert.deepEqual(errors, [])
  assert.ok(!/Unable to start/.test(await page.evaluate(() => document.body.innerText)))
} finally {
  await browser.close()
  await server.close()
}
