// Whether what windows mirror moves rightly with whoever walks past sideways. A made-up street, a
// silvered pane and a clear one. After each step the picture is held against one whose mirrors were
// all drawn from that very place. Needs a browser, but neither the fair nor a card: 20 seconds. `--webgpu`
// draws as a Mac does, `--gpu` on its card.
//   node tests/mirrors.mjs [--webgpu] [--gpu]
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { openBrowser } from './marquetry/browser.mjs'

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
  const { panes, pictures } = await page.evaluate(
    async (gpu) => (await import('/tests/mirrors.js')).walkPast(gpu),
    process.argv.includes('--gpu') || process.argv.includes('--webgpu'),
  )
  mkdirSync('.test/mirrors', { recursive: true })
  for (const [name, picture] of Object.entries(pictures))
    writeFileSync(`.test/mirrors/${name}.jpg`, Buffer.from(picture, 'base64'))
  for (const { name, strays, dark, pale } of panes) {
    const most = Math.max(...strays)
    ok(most < 0.04, `${name}: at most ${(100 * most).toFixed(1)} % of it stands wrong after a step`)
    if (name !== 'silvered') continue
    // On the plate of Chaussures Cécil the sky in the letters is 1.1 to 1.2 times as pale as the
    // frosted glass round them, and the houses are half as bright. Live they were 0 and white.
    ok(pale < 1.35, `silvered: the sky is ${pale.toFixed(2)} times as pale as the frosted glass`)
    ok(dark > 0.42, `silvered: the houses are ${dark.toFixed(2)} times as bright`)
  }
} finally {
  await browser.close()
  await server.close()
}
if (wrong.length) {
  console.error(`${wrong.length} wrong, see .test/mirrors`)
  process.exit(1)
}
