// Whether a picture that is moved to where the eye is by now looks like one drawn for it, and how much better
// that is than to leave the last one standing (src/marquetry/between.ts).
// The way `laid` tells whether a picture that is withheld comes to the page as it was drawn.
//   node tests/marquetry/between.mjs [way] [--gpu] [--show] [--held]
// --show keeps the last two turns of each way in .test/between: as they should be, and as they are.
// --held also tells how far off a picture is that stays where it was.
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { openBrowser } from './browser.mjs'

const [wide, high] = [1344, 806]
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const show = process.argv.includes('--show')
const still = process.argv.includes('--held')
/**
 * Most that may be off with two turns for a picture: in the mean, in shares of the dots, from turn to turn, and
 * along the left or right edge. Left standing it is three to eight times as much. A part of it is that gravel and
 * leaves lie anew between the dots of each picture.
 */
const ways = {
  sideways: [1.5, 1.7, 2.8, 2.0],
  quick: [1.8, 1.9, 3.2, 2.3],
  forward: [2.2, 1.8, 4.0, 5.1],
  turning: [1.8, 1.0, 3.2, 4.3],
  stops: [2.5, 1.7, 3.5, 7.0],
  astray: [3.6, 3.1, 5.6, 7.8],
  flick: [1.9, 1.2, 2.6, 3.8],
  leapt: [2.4, 2.3, 3.7, 5.9],
  uneven: [5.2, 5.1, 4.8, 4.0],
}
/** With three turns, at the edge. A stretched strip makes it 10 to 34. */
const strips = 9.5
const held = (name) => name.endsWith('held')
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
  if (!only.length || only.includes('laid')) {
    const page = await browser.newPage()
    page.on('pageerror', (e) => (failed++, console.log('error:', e.message)))
    page.on('console', (m) => m.type() === 'warning' && !failed++ && console.log(m.text().slice(0, 600)))
    await page.route('**/between.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<title>Between</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'between.html')
    const { moved, before, laid, after } = await page.evaluate(
      async ([wide, high]) => (await import('/tests/marquetry/between.js')).laid(wide, high),
      [wide / 2, high],
    )
    const wrong = !moved || before || laid || after
    if (wrong) failed++
    console.log(
      `${wrong ? 'WRONG ' : ''}laid: ${moved} dots differ between two places, ${before} change before a picture is laid down, ${laid} are not as drawn, ${after} change after`,
    )
    await page.close()
  }
  for (const [way, most] of Object.entries(ways).filter(
    ([name]) => !only.length || only.includes(name),
  )) {
    const page = await browser.newPage()
    page.setDefaultTimeout(600000)
    page.on('pageerror', (e) => (failed++, console.log('error:', e.message)))
    page.on('console', (m) => m.type() === 'warning' && !failed++ && console.log(m.text().slice(0, 600)))
    await page.route('**/between.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<title>Between</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'between.html')
    const all = await page.evaluate(
      async ([way, wide, high, still]) => {
        const { judge } = await (await import('/tests/marquetry/between.js')).open(wide, high)
        const all = {}
        for (const [every, held] of [[2], [3], ...(still ? [[2, true]] : [])])
          all[`every ${every}${held ? ', held' : ''}`] = await judge(way, 12, every, held)
        return all
      },
      [way, wide, high, still],
    )
    await page.close()
    for (const [name, { mean, far, flicker, edge, back, unread, pictures }] of Object.entries(all)) {
      const told = [mean, far, flicker, edge]
      const wrong = name === 'every 2' ? told.some((v, i) => v > most[i]) : !held(name) && edge > strips
      if (wrong) failed++
      if (unread)
        (failed++, console.log(`WRONG ${way}, ${name}: ${unread} bytes count as unread for good`))
      console.log(
        `${wrong ? 'WRONG ' : ''}${way}, ${name}: off by ${mean.toFixed(2)}, ${far.toFixed(2)} % far off, flicker ${flicker.toFixed(2)}, an edge by ${edge.toFixed(2)}, held back ${back.toFixed(2)}`,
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
