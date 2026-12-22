import { chromium } from 'playwright'
import { preview } from 'vite'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'

// The check that every release waits for. It draws in software, so it runs on any
// machine: open the build, enter, walk, and look at each part of the fair.
// Pictures go to .test/walk.
// Loading takes most of the time, so 1 or 2 looks at half of the places.
//   npm run build && npm run check:walk [1 or 2]
const places = {
  bridge: '#0,0,-40,1.62,180,0,0,-1,explore',
  esplanade: '#0,0,300,1.62,180,0,0,-1,explore',
  court: '#0,0,528,1.62,180,0,0,-1,explore',
  cours: '#0,150,-95,1.62,90,0,0,-1,explore',
  photograph: '#0,70,94,29,-37,-11,1,-1,comparisons&match=A47096S',
  map: '#0,0,590,620,0,-62,1,-1,explore',
}
const half = Number(process.argv[2])
const visits = Object.entries(places).filter((_, i) => !half || i % 2 === half - 1)
const out = '.test/walk'
mkdirSync(out, { recursive: true })
const server = await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 300 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(300000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('response', (r) => r.status() >= 400 && errors.push(r.status() + ' ' + r.url()))
  const see = async (name) => {
    await page.screenshot({ path: `${out}/${name}.jpg`, timeout: 120000 })
    console.log(name)
  }
  await page.goto(server.resolvedUrls.local[0])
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
  for (const [name, hash] of visits) {
    await page.evaluate((h) => (location.hash = h), hash)
    await page.waitForTimeout(4000)
    await see(name)
  }
  assert.deepEqual(errors, [])
  assert.ok(!/Unable to start/.test(await page.evaluate(() => document.body.innerText)))
} finally {
  await browser.close()
  await server.close()
}
