// Step through every photo comparison and time the graphics card after each.
// Run with --gpu on a Mac. --from=A47212S starts at that photograph. Prints
// why the 3D view stopped, if it does, and after each photograph what the page holds
// on the card and in the browser, so that a page that keeps growing shows itself.
// --scale=2 draws as many pixels as a visitor's screen has, --rounds=2 goes through
// all of them twice: what the second round adds is never given back. Every 25th line
// names the largest pictures.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { cardMemory } from '../tests/cardMemory.mjs'

const flag = (name) => process.argv.find((a) => a.startsWith('--' + name + '='))?.split('=')[1]
const from = flag('from') ?? 'A45530'
const steps = Number(flag('steps') ?? 2000)
let rounds = Number(flag('rounds') ?? 1)
const server = await preview({ preview: { host: '127.0.0.1', port: 4207 } })
const gpu = process.argv.includes('--gpu')
const browser = await chromium.launch({
  ...(gpu ? { channel: 'chrome' } : { executablePath: process.env.CHROME }),
  args: ['--enable-unsafe-swiftshader', '--enable-logging=stderr', '--enable-precise-memory-info'],
  logger: {
    isEnabled: (name) => name === 'browser',
    log: (_, __, message) => {
      const line = String(message)
      if (/gpu|metal|context|angle|memory/i.test(line)) console.log('  chrome:', line.slice(0, 400))
    },
  },
})
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: Number(flag('scale') ?? 0.5),
  reducedMotion: 'reduce',
})
page.setDefaultTimeout(gpu ? 90000 : 1200000)
await cardMemory(page)
page.on('console', (m) => m.type() === 'error' && console.log('  page:', m.text().slice(0, 300)))
await page.addInitScript(() => {
  const get = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    const gl = get.call(this, kind, ...rest)
    if (kind === 'webgl2' && gl && !window.card) {
      window.card = gl
      this.addEventListener('webglcontextlost', (e) => console.error('Context lost: ' + e.statusMessage))
    }
    return gl
  }
})
const started = Date.now()
await page.goto(server.resolvedUrls.local[0] + '#0,70,94,29,-37,-11,1,-1,comparisons&match=' + from)
await page.waitForSelector('#load[hidden]', { state: 'attached' })
let last = ''
for (let i = 0; i < steps; i++) {
  if (i) await page.click('#otherPlate', { timeout: gpu ? 15000 : 600000 })
  await page.waitForFunction((id) => document.querySelector('#pair')?.dataset.photo !== id, last)
  const { id, wait, lost, card, heap } = await page.evaluate(async () => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    const t = performance.now()
    window.card.readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4))
    return {
      id: document.querySelector('#pair').dataset.photo,
      wait: performance.now() - t,
      lost: window.card.isContextLost(),
      card: window.cardMemory(),
      heap: performance.memory.usedJSHeapSize,
    }
  })
  console.log(
    i,
    id,
    Math.round(wait) + ' ms',
    Math.round((Date.now() - started) / 1000) + ' s',
    Object.entries({ ...card, heap })
      .map(([k, n]) => `${k} ${Math.round(n / 1e6)}`)
      .join(', ') + ' MB',
    lost ? 'LOST' : '',
  )
  if (lost || (i && id === from && !--rounds)) break
  if (i % 25 === 0) console.log((await page.evaluate(() => window.cardPictures())).join('\n'))
  last = id
}
await browser.close()
await server.close()
process.exit()
