// Every picture has its usual size on the card for good. Whoever goes close to one gets all its dots, and
// when there is no room for more of those, the one left behind becomes usual again. Nothing ever turns
// grey or dark on the way. node tests/marquetry/closer.mjs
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
  const wrong = []
  page.on('pageerror', (e) => wrong.push(e.message))
  await page.route('**/scenes.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Scenes</title>' }),
  )
  let file
  await page.route('**/assets/*-ABCDEFGH.webp', (r) =>
    r.fulfill({ contentType: 'image/webp', body: file }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'scenes.html')
  // Stripes of one dot, which are plain grey at half the size.
  file = Buffer.from(
    await page.evaluate(async () => {
      const canvas = new OffscreenCanvas(2048, 2048)
      const c = canvas.getContext('2d')
      for (const [from, colour] of ['#404040', '#c0c0c0'].entries()) {
        c.fillStyle = colour
        for (let x = from; x < 2048; x += 2) c.fillRect(x, 0, 1, 2048)
      }
      const blob = await canvas.convertToBlob({ type: 'image/webp', quality: 1 })
      return [...new Uint8Array(await blob.arrayBuffer())]
    }),
  )
  const seen = await page.evaluate(async () => (await import('/tests/marquetry/closer.js')).look())
  const { far, left, right } = seen
  console.log(seen)
  assert.deepEqual([...wrong, ...seen.wrong], [])
  assert.deepEqual(far.sizes, [1024, 1024], 'From afar each has the usual size')
  assert.deepEqual(left.sizes, [2048, 1024], 'The one close by has all its dots')
  assert.deepEqual(right.sizes, [1024, 2048], 'There is room for one, and that is where one stands')
  for (const { stripes } of [left, right]) assert.ok(stripes > 20, 'Its finest lines show')
  for (const { least, most } of [left, right])
    assert.ok(least > 130 && most < 155, 'Nothing turns dark or light on the way')
} finally {
  await browser.close()
  await server.close()
}
