// Draws bedding plants alone, close up, without loading the scene.
//
//   node tools/plants/studio.mjs <out folder> <shot.json …>
//
// A shot names plants as grow() takes them, and a camera in metres:
//   { "eye": [0, 1.1, 1.6], "at": [0, 0.2, 0], "fov": 35, "level": 0,
//     "plants": { "pelargonium": [{ "x": 0, "y": 0, "z": 0, "colour": 13717548 }] } }
// `garden` and `wood` draw a place: [module, function], the second with a Form for its stems, and
// `walls` stand plainly behind.
// `bed` instead of `plants` calls a function of src/plants/flowerBeds.ts with `args`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const [out, ...shots] = process.argv.slice(2)
if (!shots.length) {
  console.error('node tools/plants/studio.mjs <out folder> <shot.json …>')
  process.exit(1)
}
mkdirSync(out, { recursive: true })
const server = await createServer({
  logLevel: 'silent',
  server: { host: '127.0.0.1', port: 5320, hmr: false, ws: false, watch: null },
  cacheDir: join(tmpdir(), 'plant-studio'),
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
for (const path of shots) {
  // A fresh page, because sown plants are drawn once.
  const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } })
  page.on('pageerror', (e) => console.error(e.message))
  page.on('console', (m) => m.type() === 'error' && console.error(m.text()))
  const url = server.resolvedUrls.local[0] + 'plant-studio.html'
  await page.route(url, (r) =>
    r.fulfill({ contentType: 'text/html', body: '<canvas id="view"></canvas>' }),
  )
  await page.goto(url)
  const { picture, note } = await page.evaluate(async (shot) => {
    const { draw } = await import('/tools/plants/studio.js')
    return draw(document.querySelector('#view'), shot)
  }, JSON.parse(readFileSync(path, 'utf8')))
  const name = basename(path, '.json')
  writeFileSync(join(out, name + '.jpg'), Buffer.from(picture.split(',')[1], 'base64'))
  console.log(name, note)
  await page.close()
}
await browser.close()
await server.close()
