// Whether the count of what shows (tools/shown.mjs) finds what a wall hides, knows every way of
// drawing by the file of shaders, and changes no dot. node tests/marquetry/shown.mjs [--gpu]
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { reader } from '../../src/marquetry/kept.ts'
import { keyOf, watcher } from '../../tools/shown.mjs'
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
  const look = async (walled, counts) => {
    const page = await browser.newPage()
    const wrong = []
    page.on('pageerror', (e) => wrong.push(e.message))
    page.on(
      'console',
      (m) => ['error', 'warning'].includes(m.type()) && wrong.push(m.text().slice(0, 600)),
    )
    if (counts) await page.addInitScript({ content: watcher() })
    await page.route('**/scenes.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Scenes</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'scenes.html')
    const seen = await page.evaluate(
      async (walled) => (await import('/tests/marquetry/shown.js')).look(walled),
      walled,
    )
    await page.close()
    assert.deepEqual(wrong, [])
    return seen
  }
  const plain = await look(true, false)
  const wall = await look(true, true)
  const open = await look(false, true)
  assert.deepEqual(wall.rows, plain.rows)
  for (const { kept, told } of [wall, open]) {
    const read = reader(kept)
    const keys = kept.ahead.ways.map((way) => keyOf(way, read))
    const drawn = new Set(told.drawn)
    console.log(`${keys.length} ways, ${told.drawn.length} drawn with, ${told.showed.length} showed`)
    // Beside them the page draws with some that it makes for itself, such as smaller pictures.
    assert.ok(keys.every((key) => drawn.has(key)))
    assert.ok(told.showed.every((key) => drawn.has(key)))
  }
  // The ball behind the wall has ways of its own, and they only show without it.
  const hidden = open.told.showed.filter((key) => !wall.told.showed.includes(key))
  assert.ok(hidden.length > 0 && hidden.every((key) => wall.told.drawn.includes(key)))
  console.log(`${hidden.length} of them hide behind the wall`)
} finally {
  await browser.close()
  await server.close()
}
