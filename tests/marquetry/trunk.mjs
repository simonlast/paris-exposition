// Whether a tree keeps its trunk as one walks up to it while its finer wood is still on the line.
//   node tests/marquetry/trunk.mjs [--late=60] [--show=20,40] [--before]
// --before draws it as it was when each form was shown as soon as it was due.
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { openBrowser, sheet } from './browser.mjs'

const option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const late = Number(option('late') ?? 60)
const shots = option('show')?.split(',').map(Number) ?? []
const keeps = !process.argv.includes('--before')
// The two cedars at the gate, and a chestnut.
const trees = {
  'old cedar': { x: 0, z: 0, height: 10.4, width: 0.72, angle: 0.4, exact: true, cedar: true },
  'young cedar': { x: 0, z: 0, height: 10.9, width: 0.34, angle: 2.9, exact: true, cedar: true },
  chestnut: { x: 0, z: 0, height: 14, width: 1, angle: 1 },
}
// So much of the wood is there in every picture, thin twigs aside.
const least = 0.6
const folder = '.test/trunk'
const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-trunk',
  logLevel: 'error',
  server: { host: 'localhost', port: 5394, hmr: false, watch: null },
})
await server.listen()
let failed = 0
try {
  for (const [name, tree] of Object.entries(trees)) {
    if (option('tree') && !name.includes(option('tree'))) continue
    const page = await browser.newPage()
    page.setDefaultTimeout(900000)
    page.on('pageerror', (e) => console.log('  error:', e.message))
    page.on('console', (m) => /ReadPixels/.test(m.text()) || console.log('  ' + m.text().slice(0, 200)))
    await page.addInitScript(() => (window.renderProbe = { untimed: true }))
    await page.route('**/trunk.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<title>Trunk</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'trunk.html')
    const given = [tree, { from: 36, to: 4, frames: 64, late, keeps, shots }]
    const all = await page.evaluate(
      async (given) => (await import('/tests/marquetry/trunk.js')).run(...given),
      given,
    )
    await page.close()
    const worst = all.reduce((a, b) => (b.share < a.share ? b : a))
    const poor = all.filter(({ share }) => share < least)
    if (poor.length) failed++
    console.log(
      `${name}: least ${(100 * worst.share).toFixed(0)} % of its wood, ${worst.away.toFixed(1)} m away, ` +
        `under ${100 * least} % in ${poor.length} of ${all.length} pictures`,
    )
    if (process.argv.includes('--all'))
      console.log(
        all
          .map(
            ({ k, away, share, more }) =>
              `${k}:${away.toFixed(0)}m ${share.toFixed(2)}+${more.toFixed(2)}`,
          )
          .join('  '),
      )
    mkdirSync(folder, { recursive: true })
    for (const { k, pictures } of all)
      if (pictures)
        writeFileSync(
          `${folder}/${name.replace(' ', '-')}-${keeps ? 'now' : 'before'}-${k}.png`,
          sheet(pictures.a, pictures.b, 480, 300),
        )
  }
} finally {
  await browser.close()
  await server.close()
}
process.exitCode = failed ? 1 : 0
