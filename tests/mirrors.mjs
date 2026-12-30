// Whether what windows mirror moves rightly with whoever walks past sideways. A made-up street, a
// silvered pane and a clear one. After each step the picture is held against one whose mirrors were
// all drawn from that very place. Needs a browser, but neither the fair nor a card: a minute or so. `--webgpu`
// draws as a Mac does, `--gpu` on its card.
// `--only=moving` walks past a pool and the river as a Mac draws them in motion, with fewer dots and what the pictures
// before have shown. That needs `--webgpu`, and takes three minutes.
//   node tests/mirrors.mjs [--webgpu] [--gpu] [--only=windows|pools|moving] [--each]
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { openBrowser } from './marquetry/browser.mjs'

const gpu = process.argv.includes('--gpu') || process.argv.includes('--webgpu')
mkdirSync('.test/mirrors', { recursive: true })
const keep = (pictures) => {
  for (const [name, picture] of Object.entries(pictures))
    writeFileSync(`.test/mirrors/${name.replaceAll(' ', '-')}.jpg`, Buffer.from(picture, 'base64'))
}
const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-mirrors',
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
const wrong = []
const ok = (fine, what) => {
  console.log(fine ? 'ok  ' : 'NOT ', what)
  if (!fine) wrong.push(what)
}
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(300000)
  page.on('pageerror', (e) => ok(false, e.message))
  page.on('console', (m) => m.type() === 'error' && ok(false, m.text().slice(0, 600)))
  await page.route('**/mirrors.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Mirrors</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'mirrors.html')
  const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7)
  for (const kind of only && only !== 'windows' ? [] : ['large', 'front', 'folds']) {
    const { panes, pictures } = await page.evaluate(
      async ([gpu, kind]) => (await import('/tests/mirrors.js')).walkPast(gpu, kind),
      [gpu, kind],
    )
    keep(pictures)
    for (const { name, strays, dark, pale } of panes) {
      const most = Math.max(...strays)
      ok(
        most < (name === 'a door' ? 0.06 : 0.04),
        `${name}: at most ${(100 * most).toFixed(1)} % of it stands wrong after a step`,
      )
      // While each fold waited for its turn to be drawn, what was missing in it came and went.
      const leap = Math.max(...strays.slice(1).map((v, i) => Math.abs(v - strays[i])))
      if (name === 'a fold') ok(leap < 0.015, `${name}: ${(100 * leap).toFixed(1)} % changes at once`)
      if (process.argv.includes('--each')) console.log(strays.map((v) => (100 * v).toFixed(1)).join(' '))
      if (name !== 'silvered') continue
      // On the plate of Chaussures Cécil the sky in the letters is 1.1 to 1.2 times as pale as the
      // frosted glass round them, and the houses are half as bright. Live they were 0 and white.
      ok(pale < 1.35, `silvered: the sky is ${pale.toFixed(2)} times as pale as the frosted glass`)
      ok(dark > 0.42, `silvered: the houses are ${dark.toFixed(2)} times as bright`)
    }
  }
  if (gpu && (!only || only === 'moving')) {
    // Each picture had smeared the reflection of the one before: 29 % was left of it, and 43 % of the river's waves.
    const { ways, pictures } = await page.evaluate(
      async (gpu) => (await import('/tests/mirrors.js')).roundPool(gpu, 0.6),
      gpu,
    )
    keep(pictures)
    for (const { name, holds } of ways) {
      const [wet, dry] = [holds.wet, holds.dry].map((v) => Math.min(...v))
      ok(
        wet > 0.75 && wet > dry - 0.05,
        `${name}, fewer dots: the water keeps ${(100 * wet).toFixed()} % of its detail, the hedge ${(100 * dry).toFixed()} %`,
      )
    }
    const river = await page.evaluate(
      async (gpu) => (await import('/tests/mirrors.js')).riverPast(gpu, 0.6),
      gpu,
    )
    keep(river.pictures)
    ok(
      river.held > 0.55,
      `the river, fewer dots: it keeps ${(100 * river.held).toFixed()} % of its detail`,
    )
  }
  const pool =
    only && only !== 'pools'
      ? { pictures: {}, ways: [] }
      : await page.evaluate(async (gpu) => (await import('/tests/mirrors.js')).roundPool(gpu), gpu)
  keep(pool.pictures)
  // One dot in a hundred lies at an edge that a photograph draws sharper. Before both mirrors were laid
  // into one sheet, 1.5 to 1.7 % changed at once.
  for (const { name, wrong, came } of pool.ways) {
    const share = (v) => (100 * v).toFixed(1) + ' %'
    const mean = wrong.reduce((sum, v) => sum + v, 0) / wrong.length
    ok(
      Math.max(...wrong) < 0.03,
      `${name}: ${share(Math.max(...wrong))} of the water wrong at most, ${share(mean)} on average`,
    )
    ok(Math.max(...came) < 0.014, `${name}: ${share(Math.max(...came))} changes at once in one picture`)
    if (process.argv.includes('--each'))
      console.log(
        wrong.map((v) => (100 * v).toFixed(1)).join(' '),
        '\n',
        came.map((v) => (100 * v).toFixed(1)).join(' '),
      )
  }
} finally {
  await browser.close()
  await server.close()
}
if (wrong.length) {
  console.error(`${wrong.length} wrong, see .test/mirrors`)
  process.exit(1)
}
