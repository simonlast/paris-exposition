// Draws every sunny colour comparison with the distance and the kind of thing
// behind each pixel, for tools/tones/compare.py.
//
//   CHROME=/opt/pw-browsers/chromium node tools/tones/draw.mjs [ID …] [--part=0/20] [--size=900] [--out=.test/tones]
//
// In a cloud container the first view takes some six minutes and the next ones one to
// two. .github/workflows/tones.yml draws all of them on twenty machines.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { comparisonViews } from '../../src/matches.ts'

const args = process.argv.slice(2)
const option = (name, fallback) =>
  args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback
const [part, parts] = option('part', '0/1').split('/').map(Number)
const size = Number(option('size', 900))
const out = option('out', '.test/tones')
const ids = args.filter((a) => !a.startsWith('--'))
const plates = JSON.parse(readFileSync('tools/tones/plates.json', 'utf8'))
// Each machine takes photographs that were taken near each other: they share their
// finishes, and every new finish costs up to half a minute to translate.
function near(list, first, count) {
  if (count === 1) return list
  const span = (k) => Math.max(...list.map((m) => m[k])) - Math.min(...list.map((m) => m[k]))
  const along = span('x') > span('z') ? 'x' : 'z'
  const half = count >> 1
  const cut = Math.round((list.length * half) / count)
  const row = list.toSorted((a, b) => a[along] - b[along])
  return first < half
    ? near(row.slice(0, cut), first, half)
    : near(row.slice(cut), first - half, count - half)
}
const views = near(
  comparisonViews.filter((m) => (ids.length ? ids.includes(m.id) : plates[m.id])),
  part,
  parts,
)
mkdirSync(out, { recursive: true })

const spot = 'air.bind(scene, shelter, bounce)'
const server = await createServer({
  logLevel: 'silent',
  server: { port: 5420 + part, host: '127.0.0.1', hmr: false, ws: false, watch: null },
  cacheDir: join(tmpdir(), 'tones-' + part),
  plugins: [
    {
      name: 'tones',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/world.ts')) return
        if (!code.includes(spot)) throw Error('world.ts no longer has: ' + spot)
        return code.replace(spot, spot + '\n  ;(window as any).toneKinds(scene, finishes)')
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: size + 100, height: size + 100 } })
page.setDefaultTimeout(900000)
page.on('pageerror', (e) => console.error(e.message))
page.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 600)))
const url = server.resolvedUrls.local[0] + 'tones.html'
await page.route(url, (r) =>
  r.fulfill({ contentType: 'text/html', body: '<canvas id="view" style="display:block"></canvas>' }),
)
await page.goto(url)
const table = await page.evaluate(async (size) => {
  const canvas = document.querySelector('#view')
  canvas.style.width = canvas.style.height = size + 'px'
  const { open, table } = await import('/tools/tones/page.js')
  window.tones = await open(canvas)
  return table
}, size)
writeFileSync(join(out, `finishes-${part}.json`), JSON.stringify(table, null, 1))
console.log('open')
// Pictures and far parts are fetched when a view first comes near them.
let asked = 0
page.on('request', () => asked++)
for (const m of views) {
  const start = Date.now()
  let before
  for (let tries = 0; tries < 3; tries++) {
    before = asked
    await page.evaluate(([m, size]) => window.tones.look(m, size), [m, size])
    await page.waitForTimeout(200)
    if (asked === before) break
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(500)
  }
  const sheet = await page.evaluate(() => window.tones.sheet())
  const { picture, kind, paint, up, far, w, h } = sheet
  writeFileSync(join(out, m.id + '.png'), Buffer.from(picture.split(',')[1], 'base64'))
  writeFileSync(join(out, m.id + '.kind.gz'), gzipSync(Buffer.from(kind, 'base64')))
  writeFileSync(join(out, m.id + '.up.gz'), gzipSync(Buffer.from(up, 'base64'), { level: 3 }))
  writeFileSync(join(out, m.id + '.paint.gz'), gzipSync(Buffer.from(paint, 'base64'), { level: 3 }))
  writeFileSync(join(out, m.id + '.far.gz'), gzipSync(Buffer.from(far, 'base64'), { level: 3 }))
  writeFileSync(join(out, m.id + '.json'), JSON.stringify({ w, h, name: m.name }))
  console.log(m.id, m.name, Math.round((Date.now() - start) / 1000) + ' s')
}
await browser.close()
await server.close()
