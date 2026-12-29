// The most memory the fair ever takes on a first visit, against a firm limit. A computer with little
// room fails at the highest point and not at rest, so that is what counts.
//   MARQUETRY=1 npm run build && node tools/proof/memory.mjs [--dist=dist] [--out=.test/memory.json]
//   node tools/proof/memory.mjs --url=https://…    the published site
//   … --pretend    without a graphics card: only what the page asks for, with a card that draws nothing
//                  and so tells of nothing that is missed
// It comes as a new visitor, stands for ten seconds, walks, turns full circle, leaps to three places and
// comes back. It ends with an error where anything goes over its limit. They only ever go down: when a
// release needs clearly less, write the new number here with it.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { preview } from 'vite'

/** In MB. `asked` is what the page has made on the card, the others are what the Mac counts. */
const usual = { asked: 6500, card: 10000, page: 5200 }
// A card that draws nothing packs no pictures either, so more is asked of it.
const drawsNothing = { asked: 7300 }

const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
const places = ['0,0,-190,1.62,180,0,0', '0,184,-176,1.62,268,-6,0', '0,30,-60,1.62,0,0,0']
const pretend = process.argv.includes('--pretend')
const limits = pretend ? drawsNothing : usual
const served = option('url')
  ? undefined
  : await preview({ build: { outDir: option('dist', 'dist') }, preview: { port: 0 }, logLevel: 'error' })
const site = option('url', served?.resolvedUrls.local[0])
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  args: pretend
    ? [
        '--enable-unsafe-webgpu',
        '--enable-features=Vulkan',
        '--use-webgpu-adapter=swiftshader',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--disable-gpu-watchdog',
      ]
    : ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'],
})

/** Runs in the page: adds up all buffers and pictures on the card, and keeps the highest sum. */
function tally() {
  const wide = (format) => {
    if (/^(bc7|bc5|bc6h|astc-4x4)/.test(format)) return 1
    if (/^(bc1|bc4)/.test(format)) return 1 / 2
    const known = { rg11b10ufloat: 4, rgb10a2unorm: 4, rgb10a2uint: 4, rgb9e5ufloat: 4 }
    if (known[format]) return known[format]
    if (/^(depth32float-stencil8)/.test(format)) return 8
    if (/^(depth24|depth32)/.test(format)) return 4
    if (/^depth16/.test(format)) return 2
    if (/^stencil8/.test(format)) return 1
    const [, parts, bits] = /^(r|rg|bgra|rgba)(8|16|32)/.exec(format)
    return (parts.length * bits) / 8
  }
  const sizeOf = ({ size, format, mipLevelCount = 1, sampleCount = 1, dimension }) => {
    const [w, h = 1, d = 1] =
      Symbol.iterator in size ? [...size] : [size.width, size.height, size.depthOrArrayLayers]
    let dots = 0
    for (let l = 0; l < mipLevelCount; l++) {
      const deep = dimension === '3d' ? Math.max(1, d >> l) : d
      dots += Math.max(1, w >> l) * Math.max(1, h >> l) * deep
    }
    return dots * wide(format) * sampleCount
  }
  const told = (window.onCard = { now: 0, most: 0, at: 0, lost: undefined })
  const gone = new FinalizationRegistry((once) => (told.now -= once()))
  const held = new WeakMap()
  function note(device, thing, bytes) {
    told.now += bytes
    if (told.now > told.most) [told.most, told.at] = [told.now, performance.now()]
    // Once only, whether it is given back or forgotten.
    const once = () => {
      const was = bytes
      bytes = 0
      held.get(device)?.delete(once)
      return was
    }
    held.get(device)?.add(once)
    const { destroy } = thing
    thing.destroy = function () {
      told.now -= once()
      return destroy.call(this)
    }
    gone.register(thing, once)
    return thing
  }
  const { createBuffer, createTexture } = GPUDevice.prototype
  GPUDevice.prototype.createBuffer = function (what) {
    return note(this, createBuffer.call(this, what), what.size)
  }
  GPUDevice.prototype.createTexture = function (what) {
    return note(this, createTexture.call(this, what), sizeOf(what))
  }
  const { requestDevice } = GPUAdapter.prototype
  GPUAdapter.prototype.requestDevice = async function (...all) {
    const device = await requestDevice.apply(this, all)
    held.set(device, new Set())
    void device.lost.then(({ reason, message }) => {
      for (const once of [...held.get(device)]) told.now -= once()
      // The page itself gives one back that only drew the way in.
      if (reason !== 'destroyed') told.lost = message
    })
    return device
  }
}

/** What the Mac counts for a process, now and at its highest, in MB. */
function footprint(pid) {
  const how = process.env.CI ? ['sudo', '-n', 'footprint'] : ['footprint']
  // In bytes, as from 10 GB on it tells whole ones only.
  const all = [...how.slice(1), '-f', 'bytes', String(pid)]
  const text = execFileSync(how[0], all, { encoding: 'utf8' })
  const read = (name) => {
    const [, many, unit] = new RegExp(`\\b${name}: *([\\d.]+) *([KMG]?)B`).exec(text) ?? []
    if (!many) throw Error(`footprint tells no ${name}`)
    return Math.round(many * { '': 1e-6, K: 1e-3, M: 1, G: 1e3 }[unit])
  }
  return { now: read('phys_footprint'), most: read('phys_footprint_peak') }
}

const rows = []
let failed = false
try {
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
  page.setDefaultTimeout(400_000)
  page.on('pageerror', (error) => console.error(error.message))
  if (pretend) {
    await page.addInitScript({ path: 'tools/pretend.js' })
    // Or each picture waits for a card that has nothing to do.
    await page.addInitScript(() => {
      const none = () => {}
      window.renderProbe = {
        queued: 0,
        unseen: true,
        begin: none,
        end: none,
        frame: none,
        present: none,
        mark: none,
      }
    })
  }
  await page.addInitScript(tally)
  const system = await browser.newBrowserCDPSession()
  async function measure(name) {
    const { now, most, at, lost } = await page.evaluate(() => window.onCard)
    const row = { name, asked: Math.round(now / 1e6), 'asked at most': Math.round(most / 1e6) }
    row['at second'] = Math.round(at / 1000)
    if (process.platform === 'darwin' && !pretend) {
      const { processInfo } = await system.send('SystemInfo.getProcessInfo')
      const card = processInfo.find(({ type }) => type === 'GPU')
      const pages = processInfo.filter(({ type }) => type === 'renderer')
      const all = pages.map(({ id }) => footprint(id)).sort((a, b) => b.now - a.now)
      const its = footprint(card.id)
      Object.assign(row, { card: its.now, 'card at most': its.most })
      Object.assign(row, { page: all[0].now, 'page at most': all[0].most })
    }
    if (lost) throw Error(`The card was lost: ${lost}`)
    rows.push(row)
    console.log(JSON.stringify(row))
  }
  await page.goto(site + '#' + places[0], { waitUntil: 'commit' })
  const open = async () => {
    await page.waitForSelector('#poster.ready', { state: 'attached' })
    await page.click('#poster', { force: true })
    await page.waitForSelector('#outlook', { state: 'detached' })
  }
  await Promise.race([
    open(),
    page.waitForFunction(() => window.onCard.lost, undefined, { polling: 500 }),
  ])
  await measure('door')
  await page.waitForTimeout(10_000)
  await measure('ten seconds later')
  // Whoever walks and never stops has nothing tidied up behind them.
  await page.keyboard.down('w')
  await page.waitForTimeout(30_000)
  await page.keyboard.up('w')
  await measure('after a walk')
  for (let i = 0; i < 24; i++) {
    await page.mouse.move(400, 500)
    await page.mouse.down()
    await page.mouse.move(700, 500, { steps: 10 })
    await page.mouse.up()
  }
  await measure('after turning')
  for (const place of [...places.slice(1), places[0]]) {
    await page.evaluate((place) => (location.hash = place), place)
    await page.waitForTimeout(12_000)
    await measure('at ' + place)
  }
  const last = rows.at(-1)
  for (const [name, limit] of Object.entries(limits)) {
    const most = last[name + ' at most']
    if (most === undefined) continue
    const over = most > limit
    failed ||= over
    console.log(`${over ? '✗' : '✓'} ${name}: ${most} MB at most, the limit is ${limit}`)
  }
} finally {
  const out = option('out', '.test/memory.json')
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, JSON.stringify(rows, null, 1))
  await browser.close()
  await served?.close()
}
process.exit(failed ? 1 : 0)
