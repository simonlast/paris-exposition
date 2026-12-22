// Draws the bare paint of the scene, without any light, from viewpoints spread
// over the fair, with the point behind each pixel. paint.py holds it against the
// paint that the light bake reads. About ten seconds a view.
//
//   CHROME=/opt/pw-browsers/chromium node tools/light/paint.mjs [--views=60]
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const wanted = Number(process.argv.find((a) => a.startsWith('--views='))?.slice(8) ?? 60)
const out = '.test/light/paint'
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
const server = await createServer({
  logLevel: 'silent',
  server: { host: '127.0.0.1', port: 5377, hmr: false, ws: false, watch: null },
  cacheDir: join(tmpdir(), 'paint-5377'),
})
await server.listen()

// Where the photographers stood, and the views of the light checks. Take the
// one furthest from all before it, over and over.
const { comparisonViews } = await server.ssrLoadModule('/src/matches.ts')
const spots = Object.entries(JSON.parse(readFileSync('tools/light/views.json', 'utf8'))).map(
  ([id, [x, z, y, yaw, pitch]]) => ({ id, x, z, y, yaw, pitch }),
)
for (const { id, x, z, y, yaw } of comparisonViews)
  if (y < 12) spots.push({ id, x, z, y, yaw, pitch: 0 })
const views = [spots.shift()]
const gap = (a) => Math.min(...views.map((b) => Math.hypot(a.x - b.x, a.z - b.z)))
while (views.length < wanted && spots.length) {
  const next = spots.reduce((a, b) => (gap(b) > gap(a) ? b : a))
  views.push(next)
  spots.splice(spots.indexOf(next), 1)
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 700, height: 700 } })
page.setDefaultTimeout(600000)
page.on('pageerror', (e) => console.error(e.message))
const url = server.resolvedUrls.local[0] + 'paint.html'
await page.route(url, (r) =>
  r.fulfill({ contentType: 'text/html', body: '<canvas id="view" style="display:block"></canvas>' }),
)
await page.goto(url)
await page.evaluate(async () => {
  const { open } = await import('/tools/light/paintPage.js')
  window.paint = await open(document.querySelector('#view'))
})
const eyes = {}
for (const { id, ...view } of views) {
  const { points, hue, eye } = await page.evaluate((v) => window.paint(v), view)
  writeFileSync(join(out, id + '.points'), Buffer.from(points, 'base64'))
  writeFileSync(join(out, id + '.hue'), Buffer.from(hue, 'base64'))
  eyes[id] = eye
  console.log(id)
}
writeFileSync(join(out, 'eyes.json'), JSON.stringify(eyes))
await browser.close()
await server.close()
