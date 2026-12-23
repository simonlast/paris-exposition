// Draws the large shadow map when the site is built (src/renderer/shadow.ts, siteSun): once,
// from the finest shapes that it can show. A visitor then fetches a picture of it and no
// longer the shapes of the whole fair. The page has all finishes then, so their shaders are
// kept as well. Needs the shapes of tools/makeLibrary.mjs.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { packDepth } from '../src/marquetry/depth.ts'
import { digest, folder, list, root, translators } from './library.mjs'

process.env.MARQUETRY = '1'
process.env.WITHOUT_SHADE = '1'
const begun = Date.now()
const say = (text) => console.log(`${((Date.now() - begun) / 1000).toFixed(0)} s: ${text}`)
const from = digest(readFileSync(list))
const files = []
let bytes = 0
async function keep(i, data) {
  const depths = new Uint16Array(new Uint8Array(data).buffer)
  const packed = await promisify(gzip)(packDepth(depths, Math.sqrt(depths.length)), { level: 9 })
  files[i] = `${String(i).padStart(2, '0')}-${digest(packed).slice(0, 12)}.bin`
  writeFileSync(join(folder, 'shade', files[i]), packed)
  bytes += packed.length
  say(`square ${i}, ${(packed.length / 1e6).toFixed(2)} MB`)
}
const server = await createServer({
  root,
  logLevel: 'error',
  cacheDir: '.test/library',
  server: { host: 'localhost', hmr: false, watch: null },
  plugins: [
    {
      name: 'shade',
      configureServer({ middlewares }) {
        middlewares.use('/shade', (request, response) => {
          const parts = []
          request.on('data', (part) => parts.push(part))
          request.on('end', () =>
            keep(+request.url.slice(1), Buffer.concat(parts)).then(
              () => response.end(),
              (error) => ((response.statusCode = 500), response.end(error.message)),
            ),
          )
        })
      },
    },
  ],
})
await server.listen()
const path = process.env.CHROME ?? '/opt/pw-browsers/chromium'
// On a Mac its own graphics card draws it. Software there runs out of memory.
const mac = process.platform === 'darwin'
const browser = await chromium.launch({
  ...(existsSync(path) ? { executablePath: path } : mac ? { channel: 'chromium' } : {}),
  args: [
    '--enable-unsafe-webgpu',
    ...(mac
      ? ['--use-angle=metal', '--ignore-gpu-blocklist']
      : [
          '--enable-features=Vulkan',
          '--use-webgpu-adapter=swiftshader',
          '--use-angle=swiftshader',
          '--enable-unsafe-swiftshader',
        ]),
    '--disable-gpu-watchdog',
  ],
})
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 200 } })
  page.setDefaultTimeout(0)
  const crash = new Promise((_, reject) => {
    page.on('pageerror', reject)
    page.on('crash', () => reject(Error('The page ran out of memory')))
  })
  page.on('console', (m) => /^shade/.test(m.text()) && say(m.text()))
  await page.route('**/shade.html*', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><title>Shade</title><canvas id="view" style="width:16px;height:16px"></canvas>',
    }),
  )
  rmSync(join(folder, 'shade'), { recursive: true, force: true })
  mkdirSync(join(folder, 'shade'))
  await page.goto(server.resolvedUrls.local[0] + 'shade.html?gpu&core=new')
  const shaders = await Promise.race([
    page.evaluate(() => import('/tools/shadePage.js').then((m) => m.handOver())),
    crash,
  ])
  // A page without this map draws it itself, at a high price, and nothing else would tell.
  if (!files.length) throw Error('Not one square of the large shadow map was drawn')
  const file = `shaders-${digest(shaders).slice(0, 12)}.json`
  writeFileSync(join(folder, 'shade', file), shaders)
  writeFileSync(
    join(folder, 'shade/made.json'),
    JSON.stringify({ from, files, shaders: file, by: translators() }),
  )
} finally {
  await browser.close()
}
say(`${files.length} squares of the large shadow map, ${(bytes / 1e6).toFixed(1)} MB`)
process.exit()
