// node tests/ironWorker.mjs checks the synchronous source and a real worker.
// After npm run build, add --built to check publication below the Pages prefix,
// or --lost to see what a visitor gets when a worker does not arrive.
import { chromium } from 'playwright'
import { createServer, preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chrome } from './chrome.mjs'

const base = '/paris-exposition/'
const config = { base, logLevel: 'error' }
const lost = process.argv.includes('--lost')
const built = lost || process.argv.includes('--built')
const app = built
  ? await preview({
      ...config,
      preview: { host: '127.0.0.1', headers: { 'Cache-Control': 'public, max-age=600' } },
    })
  : await createServer({ ...config, server: { host: '127.0.0.1', watch: null, hmr: false } })
const browser = await chromium.launch(chrome)
// Opening without a graphics card takes about a minute, and more than two on a
// slow hosted machine. These checks are not about speed, so wait as the walks do.
const options = process.env.CI ? { reducedMotion: 'reduce', deviceScaleFactor: 0.5 } : {}
const patience = process.env.CI ? 300000 : 90000

async function checkTransfer(site) {
  const page = await browser.newPage()
  await page.route('**/probe.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Iron</title>' }),
  )
  await page.goto(site + 'probe.html')
  const count = await page.evaluate(async () => {
    const { beginIron } = await import('./src/loading/ironTask.ts')
    const { castIron } = await import('./src/places/bridge/bridgeIron.ts')
    const { castPedestals } = await import('./src/places/bridge/bridgeCandelabrum.ts')
    const job = beginIron()
    const expected = [...castIron(), ...castPedestals()]
    const slots = [...job.layers, ...job.lamps]
    await job.finish()
    const installed = [...job.layers, ...job.lamps]
    if (expected.length !== slots.length) throw Error('Changed iron layer count')
    const bytes = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength)
    const fields = (g) => ({ ...g.attributes, index: g.index })
    let total = 0
    for (const [i, geometry] of expected.entries()) {
      if (installed[i] !== slots[i]) throw Error('Worker replaced an attached geometry')
      const output = fields(slots[i])
      if (JSON.stringify(geometry.userData.marks) !== JSON.stringify(slots[i].userData.marks))
        throw Error('Changed survey cross-sections ' + i)
      if (Object.keys(output).length !== Object.keys(fields(geometry)).length)
        throw Error('Changed casting attribute count ' + i)
      for (const [name, a] of Object.entries(fields(geometry))) {
        const b = output[name]
        if (
          !b ||
          b.normalized !== a.normalized ||
          b.itemSize !== a.itemSize ||
          b.array.constructor !== a.array.constructor ||
          b.array.buffer.byteLength !== a.array.buffer.byteLength ||
          b.array.byteLength !== a.array.byteLength
        )
          throw Error('Different iron layout ' + i + '/' + name)
        const actual = bytes(b.array)
        if (!bytes(a.array).every((v, j) => v === actual[j]))
          throw Error('Different iron bytes ' + i + '/' + name)
        total += actual.length
      }
    }
    return total
  })
  assert.ok(count > 0)
  console.log('Identical live iron and lamp bytes', count)
}

async function checkBuild(site) {
  // Keep the first real WebGL frame, but avoid continuously rendering water
  // in software while the CI browser is checking cache and transfer bytes.
  // A private window caches in memory and drops files once the scene fills it.
  // Visitors have a cache on disk, so test the return visit with one.
  const profile = await mkdtemp(join(tmpdir(), 'paris-'))
  const visitor = await chromium.launchPersistentContext(profile, { ...chrome, ...options })
  const errors = []
  const workers = [],
    cities = [],
    flags = [],
    builders = [],
    transcoders = []
  // On a hosted machine a page that has just opened is busy drawing for up to two
  // minutes and answers nothing. So it reports by itself, and is then closed.
  async function start() {
    const page = await visitor.newPage()
    page.setDefaultTimeout(patience)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('requestfailed', (r) => errors.push([r.url(), r.failure()?.errorText]))
    page.on('response', (r) => {
      if (r.url().includes('cast.worker-')) console.log('Worker response', r.status(), r.url())
    })
    page.on('worker', (w) => {
      if (w.url().startsWith('blob:')) transcoders.push(w)
      else if (w.url().includes('build.worker-')) builders.push(w.url())
      else if (w.url().includes('paris.worker-')) cities.push(w.url())
      else if (w.url().includes('cloth.worker-')) flags.push(w.url())
      else workers.push(w.url())
    })
    let report
    const opened = new Promise((resolve) => (report = resolve))
    await page.exposeFunction('report', report)
    const started = Date.now()
    await page.goto(site)
    await page.waitForFunction(() => {
      const load = document.querySelector('#load')
      const failed = load?.textContent.includes('Unable to start 3D')
      if (!load?.hidden && !failed) return false
      const files = performance.getEntriesByType('resource')
      window.report({ failed, bytes: files.find((r) => r.name.includes('cast.worker-'))?.transferSize })
      return true
    })
    const { failed, bytes } = await opened
    assert.ok(!failed, 'Exhibition failed to start')
    console.log('Exhibition ready in', Date.now() - started, 'ms')
    await page.close()
    return bytes
  }
  const cold = await start()
  const warm = await start()
  assert.deepEqual(errors, [])
  assert.equal(transcoders.length, 2, 'One KTX2 transcoder per load')
  assert.equal(workers.length, 2)
  assert.equal(cities.length, 2, 'One city worker per load')
  assert.equal(flags.length, 6, 'Three workers for the flags per load')
  assert.ok(workers[0].startsWith(site + 'assets/cast.worker-'), workers[0])
  assert.equal(workers[0], workers[1])
  assert.ok(builders.length >= 4, 'The workshop did not open')
  assert.ok(cold > 0)
  assert.equal(warm, 0)
  console.log('Cold and warm worker transfers at simulated ten-minute cache lifetime', cold, warm)
  await visitor.close()
  await rm(profile, { recursive: true, force: true })
}

async function checkLost(site) {
  // The walk must survive without the pavilion workers, only more slowly.
  const alone = await browser.newPage(options)
  alone.setDefaultTimeout(patience)
  let refused = 0
  await alone.route('**/build.worker-*.js', (r) => {
    refused++
    return r.abort()
  })
  await alone.goto(site)
  await alone.waitForFunction(() => document.querySelector('#load')?.hidden)
  assert.ok(refused > 0)
  console.log('Started without the pavilion workers')
  await alone.close()
  const failure = await browser.newPage(options)
  let intercepted = false
  await failure.route('**/cast.worker-*.js', (r) => {
    intercepted = true
    return r.abort()
  })
  await failure.goto(site)
  await failure
    .locator('#load')
    .filter({ hasText: 'Unable to start 3D' })
    .waitFor({ state: 'visible', timeout: process.env.CI ? patience : 10000 })
  assert.ok(intercepted)
  console.log('Missing worker displays startup error')
}

try {
  if (!built) await app.listen()
  const site = app.resolvedUrls.local[0]
  await (lost ? checkLost : built ? checkBuild : checkTransfer)(site)
} finally {
  await browser.close()
  await app.close()
}
