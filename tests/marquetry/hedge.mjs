// Whether a hedge costs far less once tufts stand for it, counted by the triangles really drawn.
// Its plants once fell out of the core's choice, and three.js drew all of them whole from anywhere.
//   node tests/marquetry/hedge.mjs [--save]
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { openBrowser, sheet } from './browser.mjs'

const aways = [10, 16, 20, 30]
const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-hedge',
  logLevel: 'error',
  server: { host: 'localhost', port: 5396, hmr: false, watch: null },
})
await server.listen()
const wrong = []
const seen = {}
try {
  for (const tufted of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 900, height: 1612 } })
    page.setDefaultTimeout(900000)
    page.on('pageerror', (e) => wrong.push('error: ' + e.message))
    page.on('console', (m) => /ReadPixels/.test(m.text()) || console.log('  ' + m.text().slice(0, 200)))
    await page.addInitScript(() => (window.renderProbe = { untimed: true }))
    await page.route('**/hedge.html*', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<title>Hedge</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'hedge.html?core=new')
    seen[tufted] = await page.evaluate(
      async (given) => (await import('/tests/marquetry/hedge.js')).run(given),
      { tufted, aways },
    )
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
const thousand = (n) => Math.round(n / 1000)
for (const [i, away] of aways.entries()) {
  const [plants, tufts] = [seen.false[i], seen.true[i]]
  console.log(
    `${away} m: ${thousand(plants.triangles)} thousand triangles by plants, ${thousand(tufts.triangles)} with tufts ` +
      `(${tufts.lots} of ${tufts.of} lots, ${tufts.tufts} steps)`,
  )
  // Askance, the near end of a hedge stands 1.3 m before its middle.
  if (away <= 10 && (tufts.lots < tufts.of || tufts.tufts)) wrong.push(`${away} m: tufts at hand`)
  if (away >= 20 && (tufts.lots || !tufts.tufts)) wrong.push(`${away} m: plants stay beside the tufts`)
  if (away >= 20 && tufts.triangles > plants.triangles / 1.5) wrong.push(`${away} m: no cheaper`)
  // Whole plants would be 9 million.
  if (Math.max(tufts.triangles, plants.triangles) > 6e6) wrong.push(`${away} m: drawn whole`)
}
if (process.argv.includes('--save')) {
  mkdirSync('.test/hedge', { recursive: true })
  for (const [i, away] of aways.entries())
    writeFileSync(
      `.test/hedge/${away}.png`,
      sheet(...[seen.false[i], seen.true[i]].map((s) => Buffer.from(s.picture, 'base64')), 900, 585),
    )
}
for (const line of wrong) console.log('WRONG ' + line)
process.exitCode = wrong.length ? 1 : 0
