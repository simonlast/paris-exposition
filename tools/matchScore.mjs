// Rank every photo comparison by how closely the scene repeats its outlines.
// node tools/matchScore.mjs [ID …] [--shard=0/2] [--out=.test/match-scores] [--size=600]
// --size is the long side of the saved pictures. A critique wants 1400.
// --gpu draws with a Mac's graphics card instead of in software, far faster.
// CHROME sets the browser's path if Playwright's own build is missing.
//
// Both pictures are reduced to edge directions on a 20 by 14 grid. Each cell
// may slide by one twentieth of the frame, so the score measures shapes more
// than camera error. The scene is also compared with every other photograph
// in the run. 0 means no closer than those, 100 means the same picture.
// Weather, people and plate damage all cost points. Compare a view with its
// own earlier score, not with a perfect 100.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { comparisonViews, photoPath } from '../src/matches.ts'

const args = process.argv.slice(2)
const option = (name, fallback) =>
  args.find((a) => a.startsWith('--' + name + '='))?.slice(name.length + 3) ?? fallback
const [shard, shards] = option('shard', '0/1').split('/').map(Number)
const out = option('out', '.test/match-scores')
const size = Number(option('size', 600))
const ids = args.filter((a) => !a.startsWith('--'))
const views = comparisonViews
  .filter((m) => !ids.length || ids.includes(m.id))
  .filter((_, i) => i % shards === shard)
mkdirSync(out, { recursive: true })

const server = await createServer({
  logLevel: 'silent',
  server: { port: 5260 + shard, host: '127.0.0.1', hmr: false, ws: false, watch: null },
  cacheDir: join(tmpdir(), 'match-score-' + shard),
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: args.includes('--gpu')
    ? ['--use-angle=metal', '--ignore-gpu-blocklist']
    : [
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--js-flags=--expose-gc',
      ],
})
const page = await browser.newPage({ viewport: { width: size + 100, height: size + 100 } })
page.setDefaultTimeout(300000)
page.on('pageerror', (e) => console.error(e.message))
const url = server.resolvedUrls.local[0] + 'match-score.html'
await page.route(url, (r) =>
  r.fulfill({ contentType: 'text/html', body: '<canvas id="view" style="display:block"></canvas>' }),
)
await page.goto(url)
await page.evaluate(async (long) => {
  const canvas = document.querySelector('#view')
  canvas.style.width = canvas.style.height = long + 'px'
  const draw = await (await import('/src/world.ts')).world(canvas)
  // Loading leaves 2.6 GB behind that is only cleared when it is asked for. Without this
  // the first picture runs out of memory on a machine with 16 GB.
  for (let i = 0; i < 3; i++) {
    globalThis.gc?.()
    await new Promise((done) => setTimeout(done, 700))
  }
  const columns = 20,
    rows = 14,
    bins = 8,
    size = 12,
    slide = 6
  const width = columns * size + 2 * slide + 2,
    height = rows * size + 2 * slide + 2
  // Strength and direction of the edge at each pixel, then one histogram
  // for every cell at every allowed offset.
  function outlines(source) {
    const c = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })
    c.filter = 'blur(1px)'
    // Leave out the plate's black border and handwritten number.
    const w = source.naturalWidth || source.width,
      h = source.naturalHeight || source.height
    c.drawImage(source, 0.07 * w, 0.07 * h, 0.86 * w, 0.86 * h, 0, 0, width, height)
    const { data } = c.getImageData(0, 0, width, height)
    const l = Float32Array.from({ length: width * height }, (_, i) =>
      Math.log(24 + 0.3 * data[4 * i] + 0.59 * data[4 * i + 1] + 0.11 * data[4 * i + 2]),
    )
    // Faded plates and hazy air should not lose for contrast alone.
    let mean = 0
    for (let y = 1; y < height - 1; y++)
      for (let x = 1; x < width - 1; x++) {
        const p = y * width + x
        mean += Math.hypot(l[p + 1] - l[p - 1], l[p + width] - l[p - width])
      }
    mean *= (size * size) / (width * height)
    return (cell, row, dx, dy) => {
      const h = new Float32Array(bins)
      for (let j = 0; j < size; j++)
        for (let i = 0; i < size; i++) {
          const p = (row * size + slide + 1 + j + dy) * width + cell * size + slide + 1 + i + dx
          const x = l[p + 1] - l[p - 1],
            y = l[p + width] - l[p - width]
          const a = ((Math.atan2(y, x) / Math.PI + 1) * bins) % bins
          const b = Math.floor(a)
          const m = Math.hypot(x, y)
          h[b] += m * (1 - a + b)
          h[(b + 1) % bins] += m * (a - b)
        }
      return h.map((v) => v / mean)
    }
  }
  const norm = (h) => Math.hypot(...h)
  function photograph(source) {
    const read = outlines(source)
    const cells = []
    for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) cells.push(read(c, r, 0, 0))
    return cells
  }
  function scene(source) {
    const read = outlines(source)
    const cells = []
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < columns; c++) {
        const offsets = []
        for (const dy of [-slide, 0, slide])
          for (const dx of [-slide, 0, slide]) offsets.push(read(c, r, dx, dy))
        cells.push(offsets)
      }
    return cells
  }
  // Busy cells count for more, but a flat wall facing a busy one still loses.
  function alike(photo, model) {
    let sum = 0,
      weight = 0
    photo.forEach((p, i) => {
      const a = norm(p)
      let best = 0,
        level = Infinity
      for (const m of model[i]) {
        const b = norm(m)
        const v =
          (p.reduce((s, x, k) => s + x * m[k], 0) / (a * b + 1e-6)) *
          Math.sqrt((Math.min(a, b) + 0.1) / (Math.max(a, b) + 0.1))
        if (v > best) best = v
        level = Math.min(level, b)
      }
      const w = Math.sqrt(Math.max(a, level))
      sum += w * best
      weight += w
    })
    return sum / weight
  }
  window.render = (m) => {
    canvas.style.width = Math.round(m.aspect > 1 ? long : long * m.aspect) + 'px'
    canvas.style.height = Math.round(m.aspect > 1 ? long / m.aspect : long) + 'px'
    // The second frame has the reflections and shadows of this station.
    draw(m, 0, m)
    draw(m, 0, m)
    const copy = scene(canvas)
    return { copy, picture: canvas.toDataURL('image/jpeg', 0.88) }
  }
  window.photos = {}
  window.load = async (id, path) => {
    const image = new Image()
    image.src = path
    await image.decode()
    window.photos[id] = photograph(image)
  }
  window.measure = (id, copy) => {
    const own = alike(window.photos[id], copy)
    const others = Object.entries(window.photos)
      .filter(([k]) => k !== id)
      .map(([, p]) => alike(p, copy))
    const chance = others.reduce((s, v) => s + v, 0) / others.length
    return Math.round((100 * (own - chance)) / (1 - chance))
  }
}, size)
const base = server.resolvedUrls.local[0]
for (const m of comparisonViews)
  await page.evaluate(([id, path]) => window.load(id, path), [m.id, base + photoPath(m).slice(2)])
const scores = []
// Paintings are fetched when a view first comes near them, so a view that
// asks for one is drawn again once it is there.
let asked = 0
page.on('request', () => asked++)
const drawn = (m) =>
  page.evaluate((m) => {
    const { copy, picture } = window.render(m)
    return { score: window.measure(m.id, copy), picture }
  }, m)
for (const m of views) {
  let before, score, picture
  // One full picture can bring the next into play, so ask a few times.
  for (let tries = 0; tries < 4; tries++) {
    before = asked
    ;({ score, picture } = await drawn(m))
    await page.waitForTimeout(100)
    if (asked === before) break
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(500)
  }
  writeFileSync(join(out, m.id + '.jpg'), Buffer.from(picture.split(',')[1], 'base64'))
  scores.push({ id: m.id, name: m.name, score })
  console.log(String(score).padStart(4), m.id, m.name)
}
// Shards share one table, so read what the others have written.
const file = join(out, 'scores.json')
let table = {}
try {
  table = JSON.parse(readFileSync(file, 'utf8'))
} catch {}
for (const s of scores) table[s.id] = s
writeFileSync(file, JSON.stringify(table, null, 1) + '\n')
await browser.close()
await server.close()
