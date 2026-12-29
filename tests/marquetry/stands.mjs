// Whether programs that stand in for several draw the same as those do: small scenes, drawn
// with both, in software or on the card. node tests/marquetry/stands.mjs [--gpu]
import { createServer } from 'vite'
import { together } from '../../tools/together/index.mjs'
import { openBrowser } from './browser.mjs'

const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-stands',
  optimizeDeps: { entries: ['index.html', 'tests/marquetry/*.js'] },
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
let failed = 0
const only = process.argv.slice(2).filter((name) => !name.startsWith('-'))
const fail = (text) => (failed++, console.log(text))
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => fail(e.message))
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && fail(m.text().slice(0, 600)))
  await page.route('**/scenes.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Scenes</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'scenes.html')
  await page.evaluate(() => {
    window.scenes = [
      ['scenes', 'drawAll'],
      ['pieces', 'drawPieces'],
      ['sun', 'drawSun'],
      ['windows', 'drawWindows'],
      ['pools', 'drawPools'],
    ]
    window.draw = async (from, name, stands) => {
      // The page reads it only once.
      window.renderProbe ??= { error: 0.48, listsFrom: 400000, pieces: 1024, packs: true }
      window.renderProbe.stands = stands && 'always'
      const { openWebGPU } = await import('/src/marquetry/webgpu.ts')
      const scene = (await import(`/tests/marquetry/${from}.js`))[name]
      const canvas = document.createElement('canvas')
      const over = await openWebGPU(canvas, { show: false, stands })
      const read = async () => (await over.read()).rows
      const pictures = await scene(canvas, over.gl, read, async (packs) => {
        if (packs === undefined || name !== 'drawAll') return over.idle()
        await over.pack.ready
        for (let i = 0; i < 200 && (over.pack(1e5, 0) || i < 3); i++) await over.idle()
        await over.idle()
        await new Promise((done) => setTimeout(done, 50))
      })
      return { over, pictures }
    }
  })
  for (const [from, name] of await page.evaluate(() => window.scenes)) {
    if (only.length && !only.includes(from)) continue
    const programs = await page.evaluate(
      async ([from, name]) => {
        const { over, pictures } = await window.draw(from, name)
        window.before = pictures
        return over.written()
      },
      [from, name],
    )
    const stands = together(programs)
    const told = await page.evaluate(
      async ([from, name, stands]) => {
        const { over, pictures } = await window.draw(from, name, stands)
        const off = Object.entries(window.before).map(([name, dots]) => {
          let off = 0,
            most = 0
          for (let i = 0; i < dots.length; i += 4) {
            const by = Math.max(...[0, 1, 2].map((k) => Math.abs(dots[i + k] - pictures[name][i + k])))
            if (by) off++
            most = Math.max(most, by)
          }
          return [name, off, most, dots.length / 4]
        })
        return { off, stood: over.count.stood, draws: over.count.draws, wrong: [...over.wrong] }
      },
      [from, name, stands],
    )
    const kinds = stands.map((s) => Object.keys(s.for).length)
    console.log(
      `${from}: ${programs.length} programs, stand-ins for ${kinds.join(' and ') || 'none'}, ${told.stood} of ${told.draws} draws`,
    )
    for (const [name, off, most, all] of told.off) {
      const bad = off > all / 5000
      if (bad) failed++
      console.log(`  ${bad ? 'DIFFERS' : 'same'}  ${name}: ${off} of ${all} dots, by ${most} at most`)
    }
  }
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
