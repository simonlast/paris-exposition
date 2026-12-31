// Whether what showed lately of each piece finds a place to be remembered. node tests/marquetry/recalled.mjs [--gpu]
// A piece without one is drawn whole in every picture. At a hedge near by that were half of all.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { openBrowser } from './browser.mjs'

const server = await createServer({
  cacheDir: '.test/perf/vite-webgpu',
  optimizeDeps: { entries: ['index.html', 'tests/marquetry/*.js'] },
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
const browser = await openBrowser()
try {
  const page = await browser.newPage()
  page.on(
    'console',
    (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 600)),
  )
  await page.route('**/recalled.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Recalled</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'recalled.html')
  // As many pieces as stand in view before a large hedge, standing still and turning.
  for (const [name, leaves] of [
    ['standing', 0],
    ['turning', 6000],
    ['turning fast', 30000],
  ]) {
    const shares = await page.evaluate(
      async (how) => (await import('/tests/marquetry/recalled.js')).without(how),
      { many: 170000, leaves, pictures: 30 },
    )
    const worst = Math.max(...shares)
    console.log(`${name}: at most ${(100 * worst).toFixed(2)} % of the pieces have no place`)
    assert.ok(worst < 0.02, `${name}: ${shares.map((s) => (100 * s).toFixed(1)).join(' ')}`)
  }
} finally {
  await browser.close()
  await server.close()
}
