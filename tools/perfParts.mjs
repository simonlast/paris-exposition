// Where a frame goes. Hide one part of the scene at a time and time the rest.
// node tools/perfParts.mjs [--gpu] [--views=crossing,esplanade]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync } from 'node:fs'
import { installMeter, openWalk, drawView } from './perfPage.mjs'
import { views } from './perfModel.mjs'
const hardware = process.argv.includes('--gpu')
const chosen = process.argv
  .find((a) => a.startsWith('--views='))
  ?.slice(8)
  .split(',')
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(hardware ? { channel: 'chromium' } : {}),
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: hardware
    ? ['--use-angle=metal', '--ignore-gpu-blocklist']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const server = await createServer({
  cacheDir: '.test/perf/vite-parts',
  logLevel: 'error',
  server: { host: '127.0.0.1', hmr: false, watch: null },
})
await server.listen()
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 932 }, deviceScaleFactor: 2 })
  page.setDefaultTimeout(600000)
  page.on('pageerror', (e) => console.error(e.message))
  await page.addInitScript(installMeter)
  await page.route('**/perf.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0"><canvas id="view" style="width:1440px;height:932px"></canvas></body>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'perf.html')
  await page.evaluate(() => import('/tools/perfScene.js'))
  await page.evaluate(openWalk)
  const frames = hardware ? 10 : 1
  const pixels = hardware ? 2400000 : 500000
  const time = (pose) => page.evaluate(drawView, { pose, pixels, frames })
  for (const { name, pose } of views.filter((v) => !chosen || chosen.includes(v.name))) {
    await time(pose)
    const whole = await time(pose)
    const rows = {
      everything: {
        ms: +whole.wall.toFixed(1),
        calls: whole.calls,
        'M triangles': +(whole.triangles / 1e6).toFixed(2),
      },
    }
    const names = await page.evaluate(async () =>
      Object.keys((await import('/tools/perfScene.js')).parts()),
    )
    for (const part of names) {
      // The masks stay set across the two calls so drawView can run unchanged.
      await page.evaluate(async (part) => {
        const { parts } = await import('/tools/perfScene.js')
        window.hidden = parts()[part].meshes.map((m) => [m, m.layers.mask])
        for (const [m] of window.hidden) m.layers.mask = 0
      }, part)
      await time(pose)
      const rest = await time(pose)
      await page.evaluate(() => window.hidden.forEach(([m, mask]) => (m.layers.mask = mask)))
      rows[part] = {
        ms: +(whole.wall - rest.wall).toFixed(1),
        calls: whole.calls - rest.calls,
        'M triangles': +((whole.triangles - rest.triangles) / 1e6).toFixed(2),
      }
    }
    console.log(name)
    console.table(rows)
  }
} finally {
  await browser.close()
  await server.close()
}
