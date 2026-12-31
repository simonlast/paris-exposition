// Whether tiny triangles look the same finished at their corners as at every dot, for several finishes,
// at rest and from one picture to the next.
//   node tests/marquetry/small.mjs [--gpu]
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { openBrowser, sheet } from './browser.mjs'

const moves = Number(process.argv.find((a) => a.startsWith('--moves='))?.slice(8) ?? 6)
const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-small',
  optimizeDeps: { entries: ['tests/marquetry/small.js'] },
  logLevel: 'error',
  server: { host: 'localhost', port: 5396, hmr: false, watch: null, fs: { strict: false } },
})
await server.listen()
const open = async () => {
  const page = await browser.newPage()
  page.setDefaultTimeout(600000)
  page.on('pageerror', (e) => console.log('error:', e.message))
  page.on('console', (m) => /ReadPixels/.test(m.text()) || console.log(m.text().slice(0, 300)))
  await page.route('**/small.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Small</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'small.html')
  return page
}
/** With `small` triangles finished at their corners, or without, and on a card that takes `few` pictures. */
const draw = async (small, alone, strips, few = false) => {
  const page = await open()
  const told = await page.evaluate(
    async ([small, moves, alone, strips, few]) => {
      window.renderProbe = { untimed: true, listsFrom: 400000, pieces: 1024, packs: true }
      const { draw, finishes, finer } = await import('/tests/marquetry/small.js')
      return {
        ...(await draw(strips ? 1 : moves, small, alone, strips, few)),
        names: Object.keys(finishes),
        finer,
      }
    },
    [small, moves, alone, strips, few],
  )
  await page.close()
  return { ...told, out: told.out.map((text) => Buffer.from(text, 'base64')) }
}
let failed = 0
/** Row by row: how bright, how far off, and how much it flickers. */
function compare(dots, corners, file, atCorners) {
  const [a, b] = [dots.out[0], corners.out[0]]
  writeFileSync(`.test/small/${file}.png`, sheet(a, b, 640, 400))
  const wide = 640,
    row = 400 / dots.names.length
  dots.names.toReversed().forEach((name, n) => {
    // Pictures stand on their heads.
    const from = 4 * wide * Math.round(row * n),
      to = 4 * wide * Math.round(row * (n + 1))
    const each = (f) => {
      let sum = 0
      for (let i = from; i < to; i++) if (i % 4 < 3) sum += f(i)
      return sum / (0.75 * (to - from))
    }
    const mean = each((i) => b[i] - a[i]),
      off = Math.sqrt(each((i) => (b[i] - a[i]) ** 2))
    const flicker = ({ out }) =>
      out
        .slice(2)
        .reduce((s, p, k) => s + each((i) => Math.abs(p[i] - 2 * out[k + 1][i] + out[k][i])), 0) /
      (out.length - 2)
    console.log(
      `${name}: brightness ${mean.toFixed(2)}, off by ${off.toFixed(2)}, flicker ${flicker(dots).toFixed(2)} to ${flicker(corners).toFixed(2)}`,
    )
    // The dots of a pattern as fine as the triangles are the hardest case.
    if (Math.abs(mean) > 0.5 || off > (['checks', 'maps', 'rough'].includes(name) ? 9.5 : 4.5)) failed++
    if (off > 0.1 !== atCorners(name)) failed++
    if (moves > 2 && flicker(corners) > 1.15 * flicker(dots)) failed++
  })
}
try {
  // Strips narrower than a dot, long as they are, aren't small: their corners know nothing of the shadow between.
  const strips = await Promise.all([draw(false, false, true), draw(true, false, true)])
  const [a, b] = strips.map(({ out }) => out[0])
  let off = 0
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 24) off++
  mkdirSync('.test/small', { recursive: true })
  writeFileSync('.test/small/strips.png', sheet(a, b, 640, 400))
  console.log(
    `long strips: ${off} numbers off, ${Math.round(strips[1].small)} of ${Math.round(strips[1].showing)} at their corners`,
  )
  if (off > 100) failed++
  if (process.argv.includes('--strips')) process.exit(failed ? 1 : 0)
  const [dots, corners] = await Promise.all([draw(false), draw(true)])
  console.log(
    `${Math.round(corners.small)} of ${Math.round(corners.showing)} triangles finished at their corners`,
  )
  const inPage = async (what, files) => {
    const page = await open()
    const told = await page.evaluate(
      async ([what, files]) => {
        window.renderProbe = { untimed: true, listsFrom: 40000, pieces: 1024, packs: true }
        const { openWebGPU } = await import('/src/marquetry/webgpu.ts')
        return (await import('/tests/marquetry/behind.js'))[what](openWebGPU, files)
      },
      [what, files],
    )
    await page.close()
    return told
  }
  const later = await inPage('drawLater', await inPage('writeFiles'))
  console.log('from a file behind the door: ' + JSON.stringify(later))
  if (later.before || !later.small || later.translated || later.late) failed++
  // Only that nothing is refused there.
  const few = await draw(true, false, false, true)
  for (const text of [...dots.wrong, ...corners.wrong, ...few.wrong])
    console.log('refused: ' + text.slice(0, 300), failed++)
  if (corners.small < 0.5 * corners.showing || dots.small) failed++
  mkdirSync('.test/small', { recursive: true })
  compare(dots, corners, 'rows', () => true)
  // The same finishes as draws that three.js makes by itself. Those that say so go by their corners, which
  // shows in small differences, and no dot of the others changes.
  const byThemselves = await Promise.all([draw(false, true), draw(true, true)])
  for (const { wrong } of byThemselves)
    for (const text of wrong) console.log('refused: ' + text.slice(0, 300), failed++)
  compare(...byThemselves, 'alone', (name) => byThemselves[0].finer.includes(name))
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
