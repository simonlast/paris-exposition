// The same views with every part drawn by itself and with joined drawing, taken
// in turn so that a drifting machine affects both alike.
// node tools/joinedCost.mjs [--gpu] [--views=esplanade,garden]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync } from 'node:fs'
import { installMeter, openWalk, drawView } from './perfPage.mjs'
import { views } from './perfModel.mjs'

const gpu = process.argv.includes('--gpu')
const chosen = process.argv
  .find((a) => a.startsWith('--views='))
  ?.slice(8)
  .split(',')
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(gpu ? { channel: 'chromium' } : {}),
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const server = await createServer({
  cacheDir: '.test/perf/vite-joined',
  logLevel: 'error',
  server: { host: '127.0.0.1', hmr: false, watch: null },
})
await server.listen()
const median = (v) => v.sort((a, b) => a - b)[v.length >> 1]
try {
  const pages = {}
  for (const way of ['apart', 'joined']) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 932 },
      deviceScaleFactor: 2,
    })
    const page = (pages[way] = await context.newPage())
    page.setDefaultTimeout(600000)
    page.on('pageerror', (e) => console.error(e.message))
    await page.addInitScript(installMeter)
    if (way === 'apart') await page.addInitScript(() => (window.renderProbe.apart = true))
    await page.route('**/perf.html', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<body style="margin:0"><canvas id="view" style="width:1440px;height:932px"></canvas></body>',
      }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'perf.html')
    const { load, renderer } = await page.evaluate(openWalk)
    console.log(`${way}: loaded in ${(load / 1000).toFixed(1)} s on ${renderer}`)
  }
  const rows = {}
  for (const { name, pose } of views) {
    if (chosen && !chosen.includes(name)) continue
    const row = (rows[name] = {})
    const times = { apart: [], joined: [] }
    for (let turn = 0; turn < 3; turn++)
      for (const way of ['apart', 'joined']) {
        const work = { pose, pixels: 2400000, frames: gpu ? 12 : 1 }
        await pages[way].bringToFront()
        await pages[way].evaluate(drawView, { ...work, frames: gpu ? 4 : 1 })
        const { wall, calls } = await pages[way].evaluate(drawView, work)
        times[way].push(wall)
        row[way + ' draws'] = calls
      }
    for (const way of ['apart', 'joined']) row[way + ' ms'] = +median(times[way]).toFixed(1)
  }
  console.table(rows)
  for (const [way, page] of Object.entries(pages)) {
    const { buffers } = await page.evaluate(() => window.meter.memory())
    console.log(`${way}: ${buffers.toFixed(0)} MB of shapes on the card after these views`)
  }
} finally {
  await browser.close()
  await server.close()
}
