// Draws trial cameras for a photograph that is not located yet, with the scene
// position behind every pixel. See critique/README.md, "Locating a photograph".
//
//   node tools/locate.mjs <folder> [--once] [--old]
//
// Watches <folder> for <name>.json files that hold one camera: id, x, z, yaw,
// pitch, fov, shift, eye, aspect, and long for a picture other than 1200 pixels. For each it writes <name>.jpg and <name>.xyz
// (three 32-bit floats a pixel, top row first) and <name>.size.json. Loading the
// scene takes some minutes. --old draws in the way before Marquetry. A file named stop ends it, and with
// --once it ends when every camera is drawn.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { browserArgs, newWay, pageOf, prepareNewWay, preparePage } from './newWay.mjs'

const folder = process.argv[2]
if (!folder) {
  console.error('node tools/locate.mjs <folder>')
  process.exit(1)
}
const long = 1200
mkdirSync(folder, { recursive: true })
prepareNewWay()
const server = await createServer({
  logLevel: 'silent',
  server: {
    host: '127.0.0.1',
    port: Number(process.env.PORT ?? 5290),
    hmr: false,
    ws: false,
    watch: null,
  },
  cacheDir: join(tmpdir(), 'locate-' + (process.env.PORT ?? 5290)),
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: browserArgs,
})
const page = await browser.newPage({ viewport: { width: long + 100, height: long + 100 } })
page.setDefaultTimeout(600000)
page.on('pageerror', (e) => console.error(e.message))
// A shader that does not compile hides what it draws without any other sign.
page.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 2000)))
const url = server.resolvedUrls.local[0] + pageOf('locate.html')
await page.route(url, (r) =>
  r.fulfill({ contentType: 'text/html', body: '<canvas id="view" style="display:block"></canvas>' }),
)
await preparePage(page)
await page.goto(url)
const start = (first) =>
  page.evaluate(async (first) => {
    const { start } = await import('/tools/locatePage.js')
    window.locate = await start(document.querySelector('#view'), first)
  }, first)
// The new way opens with the view that is drawn first.
let started = newWay ? undefined : start()
await started
console.log('ready')

const done = new Map()
while (!existsSync(join(folder, 'stop'))) {
  for (const file of readdirSync(folder)) {
    if (!file.endsWith('.json') || file.endsWith('.size.json')) continue
    const path = join(folder, file),
      time = statSync(path).mtimeMs
    if (done.get(file) === time) continue
    const name = path.slice(0, -5)
    done.set(file, time)
    try {
      const view = { y: 1.72, pitch: 0, shift: 0, eye: 1.55, fov: 38, ...JSON.parse(readFileSync(path)) }
      await (started ??= start(view))
      const r = await page.evaluate(([v, l]) => window.locate(v, l), [view, view.long ?? long])
      writeFileSync(name + '.jpg', Buffer.from(r.picture.split(',')[1], 'base64'))
      console.log(file)
      if (!r.points) continue
      writeFileSync(name + '.xyz', Buffer.from(r.points, 'base64'))
      writeFileSync(name + '.size.json', JSON.stringify({ w: r.w, h: r.h, ground: r.ground }))
    } catch (e) {
      console.error(file, e.message)
    }
  }
  if (process.argv.includes('--once')) break
  await wait(500)
}
await browser.close()
await server.close()
