// Whether a picture that is moved to where the eye is by now looks like one drawn for it, and how much better
// that is than to leave the last one standing (src/marquetry/between.ts).
//   node tests/marquetry/between.mjs [way] [--gpu] [--show]
// --show keeps the last two turns of each way in .test/between: as they should be, and as they are.
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { openBrowser } from './browser.mjs'

const [wide, high] = [1344, 806]
const [only] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const show = process.argv.includes('--show')
/**
 * Most that may be off, in the mean, in shares of the dots and from turn to turn. Left standing it is three to
 * eight times as much. A part of it is that gravel and leaves lie anew between the dots of each picture.
 */
const ways = {
  sideways: [2.7, 2.9, 4],
  quick: [3.1, 3.4, 4.8],
  forward: [3.8, 3, 5.6],
  turning: [3.3, 2.1, 4.9],
  stops: [3.8, 2.8, 4],
  astray: [7.5, 7.4, 11.9],
}
const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-between',
  optimizeDeps: { entries: ['tests/marquetry/between.js'] },
  logLevel: 'error',
  server: { host: 'localhost', port: 5398, hmr: false, watch: null, fs: { strict: false } },
})
await server.listen()
let failed = 0
try {
  for (const [way, most] of Object.entries(ways).filter(([name]) => !only || name === only)) {
    const page = await browser.newPage()
    page.setDefaultTimeout(600000)
    page.on('pageerror', (e) => (failed++, console.log('error:', e.message)))
    page.on('console', (m) => m.type() === 'warning' && (failed++, console.log(m.text().slice(0, 600))))
    await page.route('**/between.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<title>Between</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'between.html')
    const all = await page.evaluate(
      async ([way, wide, high]) => {
        const { judge } = await (await import('/tests/marquetry/between.js')).open(wide, high)
        const all = {}
        for (const every of [2, 3])
          for (const held of [false, true])
            all[`every ${every}${held ? ', held' : ''}`] = await judge(way, 12, every, held)
        return all
      },
      [way, wide, high],
    )
    await page.close()
    for (const [name, { mean, far, flicker, pictures }] of Object.entries(all)) {
      const told = [mean, far, flicker]
      const wrong = name === 'every 2' && told.some((v, i) => v > most[i])
      if (wrong) failed++
      console.log(
        `${wrong ? 'WRONG ' : ''}${way}, ${name}: off by ${mean.toFixed(2)}, ${far.toFixed(2)} % far off, flicker ${flicker.toFixed(2)}`,
      )
      if (!show) continue
      mkdirSync('.test/between', { recursive: true })
      pictures.forEach((url, i) =>
        writeFileSync(
          `.test/between/${way}-${name.replace(/\W+/g, '-')}-${Math.floor(i / 2)}-${i % 2 ? 'moved' : 'true'}.png`,
          Buffer.from(url.split(',')[1], 'base64'),
        ),
      )
    }
  }
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
