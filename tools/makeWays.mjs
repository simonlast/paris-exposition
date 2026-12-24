// Writes down which ways of drawing the fair needs, when the site is built, so that the card
// makes them while a visitor's files load (src/marquetry/ahead.ts). Nothing is drawn for it:
// see pretend.js. Needs the shapes of makeLibrary.mjs, and the shadow map and shaders of
// makeShade.mjs, which it adds to.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { keep, reader } from '../src/marquetry/kept.ts'
import { digest, drawers, folder, root } from './library.mjs'

process.env.MARQUETRY = '1'
process.env.WITHOUT_WAYS = '1'
const list = join(folder, 'shade/made.json')
const made = JSON.parse(readFileSync(list))
const begun = Date.now()
const say = (text) => console.log(`${((Date.now() - begun) / 1000).toFixed(0)} s: ${text}`)
const server = await createServer({
  root,
  logLevel: 'error',
  cacheDir: '.test/library',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
const path = process.env.CHROME ?? '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(path) ? { executablePath: path } : {}),
  args: [
    '--enable-unsafe-webgpu',
    '--enable-features=Vulkan',
    ...(process.platform === 'darwin'
      ? []
      : ['--use-webgpu-adapter=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
    '--disable-gpu-watchdog',
  ],
})
let told
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(0)
  const crash = new Promise((_, reject) => {
    page.on('pageerror', reject)
    page.on('crash', () => reject(Error('The page ran out of memory')))
  })
  page.on('console', (m) => /^ways/.test(m.text()) && say(m.text()))
  await page.addInitScript({ path: join(root, 'tools/pretend.js') })
  await page.route('**/ways.html*', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><title>Ways</title><canvas id="view" style="width:1280px;height:800px"></canvas>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'ways.html?gpu&core=new')
  told = JSON.parse(
    await Promise.race([
      page.evaluate(() => import('/tools/waysPage.js').then((m) => m.handOver())),
      crash,
    ]),
  )
} finally {
  await browser.close()
}
// What only the shadow map needed stays.
const before = JSON.parse(readFileSync(join(folder, 'shade', made.shaders)))
const all = new Map()
for (const kept of [before, told.walk]) {
  const read = reader(kept)
  for (const name of Object.keys(kept.shaders)) all.set(name, read(name))
}
const put = (shaders, ahead) => {
  const text = JSON.stringify(keep(shaders, ahead))
  const file = `shaders-${digest(text).slice(0, 12)}.json`
  writeFileSync(join(folder, 'shade', file), text)
  say(`${ahead.ways.length} ways of drawing, ${(text.length / 1e6).toFixed(1)} MB with their shaders`)
  return file
}
const shaders = put(all, told.walk.ahead)
// What only photographs need comes after the opening, in a file that needs no other.
const { layouts, ways } = told.all.ahead
const early = new Set(told.walk.ahead.ways.map((way) => JSON.stringify(way)))
const rest = ways.filter((way) => !early.has(JSON.stringify(way)))
const read = reader(told.all)
const names = new Set(
  rest.flatMap(({ vertex, fragment }) => [vertex, fragment ?? vertex]).map((s) => s.module),
)
for (const name of Object.keys(told.all.shaders)) if (!all.has(name)) names.add(name)
const later = put(
  [...names].map((name) => [name, read(name)]),
  { layouts, ways: rest },
)
writeFileSync(list, JSON.stringify({ ...made, shaders, later, ways: drawers() }))
process.exit()
