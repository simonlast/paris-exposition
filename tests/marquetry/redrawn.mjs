// Whether the sun's map keeps its shadows while it is drawn anew. Its list is given back at rest and may be
// too small for the next part, and then a part of the ground lay in the sun for some pictures.
// node tests/marquetry/redrawn.mjs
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
  page.on('pageerror', (e) => console.log(e.message))
  page.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 300)))
  await page.route('**/scenes.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Scenes</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'scenes.html')
  const seen = await page.evaluate(async () => {
    // The list starts small, so that it has to grow, and is given back after a short rest.
    window.renderProbe = { corners: 1.2e6, rest: 5 }
    return (await import('/tests/marquetry/redrawn.js')).redraw()
  })
  console.log(JSON.stringify(seen))
  assert.deepEqual(seen.wrong, [])
  assert.ok(seen.redrawn > 0, 'It was never drawn again')
  assert.equal(seen.holed, 0, 'Shadows went missing while the map was drawn again')
} finally {
  await browser.close()
  await server.close()
}
