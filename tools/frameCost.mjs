// Compare software-rendered frame time, draws and triangles between checkouts.
// git worktree add /tmp/base origin/main && ln -s $PWD/node_modules /tmp/base/
// node tools/frameCost.mjs before=/tmp/base after=. [--views=bridge,avenue]
// Without a GPU the times are only meaningful as ratios. Use npm run perf:m5 on
// the Mac for frame rates. CHROME sets the browser's path if Playwright's own
// build is missing.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const views = {
  pavilion: [4, 194, 132, 4],
  gallery: [48, 165, 75, 6],
  avenue: [0, 100, 180, 4],
  south: [6, 322, 160, 6],
  cours: [78, -94, 62, 6],
  bridge: [3, -25, 150, 4],
}
const args = process.argv.slice(2)
const chosen = args
  .find((a) => a.startsWith('--views='))
  ?.slice(8)
  .split(',')
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const pages = {}
let port = 5230
for (const arg of args.filter((a) => !a.startsWith('--'))) {
  const [label, root] = arg.split('=')
  const server = await createServer({
    root: resolve(root),
    logLevel: 'silent',
    server: {
      port: port++,
      host: '127.0.0.1',
      hmr: false,
      ws: false,
      watch: null,
      fs: { strict: false },
    },
    cacheDir: join(tmpdir(), 'frame-cost-' + port),
  })
  await server.listen()
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
  page.setDefaultTimeout(300000)
  page.on('pageerror', (e) => console.log(label, e.message))
  const url = server.resolvedUrls.local[0] + 'frame-cost.html'
  const body = '<canvas id="view" style="width:800px;height:600px;display:block"></canvas>'
  await page.route(url, (r) => r.fulfill({ contentType: 'text/html', body }))
  await page.goto(url)
  await page.evaluate(async () => {
    const count = (window.count = { draws: 0, triangles: 0 })
    const proto = WebGL2RenderingContext.prototype
    for (const [name, size, copies] of [
      ['drawElements', 1],
      ['drawArrays', 2],
      ['drawElementsInstanced', 1, 4],
      ['drawArraysInstanced', 2, 3],
    ]) {
      const draw = proto[name]
      proto[name] = function (...a) {
        count.draws++
        if (a[0] === this.TRIANGLES) count.triangles += (a[size] / 3) * (copies ? a[copies] : 1)
        return draw.apply(this, a)
      }
    }
    const { world } = await import('/src/world.ts')
    window.draw = await world(document.querySelector('#view'))
  })
  pages[label] = page
}
const median = (a) => a.sort((x, y) => x - y)[a.length >> 1]
for (const [name, view] of Object.entries(views)) {
  if (chosen && !chosen.includes(name)) continue
  const results = Object.fromEntries(Object.keys(pages).map((l) => [l, { times: [] }]))
  // Alternate between checkouts, so other load on the machine affects both.
  for (let round = 0; round < 3; round++)
    for (const [label, page] of Object.entries(pages)) {
      const { times, ...counts } = await page.evaluate(
        ([[x, z, yaw, pitch], round]) => {
          const gl = document.querySelector('#view').getContext('webgl2')
          const pixel = new Uint8Array(4)
          const times = []
          // The first two frames compile shaders and fill caches.
          for (let i = round ? 0 : -2; i < 3; i++) {
            count.draws = count.triangles = 0
            const start = performance.now()
            draw({ x: x + (i + round * 4) * 0.01, z, y: 1.72, yaw, pitch }, 0)
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
            if (i >= 0) times.push(performance.now() - start)
          }
          return { times, ...count }
        },
        [view, round],
      )
      results[label].times.push(...times)
      Object.assign(results[label], counts)
    }
  const base = median(Object.values(results)[0].times)
  console.log(
    name.padEnd(9),
    Object.entries(results)
      .map(([label, { times, draws, triangles }]) => {
        const ms = median(times)
        return `${label} ${ms.toFixed()} ms ×${(ms / base).toFixed(2)}, ${draws} draws, ${(triangles / 1e6).toFixed(2)} M triangles`
      })
      .join(' | '),
  )
}
await browser.close()
process.exit()
