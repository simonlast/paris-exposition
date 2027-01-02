// Large pictures come a part a frame. They look as three.js makes them at every size, and the
// card works out their smaller sizes once. node tests/marquetry/largePictures.mjs
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { openBrowser, sheet } from './browser.mjs'

const server = await createServer({
  cacheDir: '.test/perf/vite-webgpu',
  optimizeDeps: { entries: ['index.html', 'tests/marquetry/*.js'] },
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
const browser = await openBrowser()
try {
  const scan =
    'data:image/webp;base64,' + readFileSync('public/south/stone-scans.webp').toString('base64')
  let file
  async function visit(parts) {
    const page = await browser.newPage()
    const wrong = []
    page.on('pageerror', (e) => wrong.push(e.message))
    await page.route('**/scenes.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Scenes</title>' }),
    )
    await page.route('**/assets/*-ABCDEFGH.webp', (r) =>
      r.fulfill({ contentType: 'image/webp', body: file }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'scenes.html?quality=1,picture:4096')
    file ??= Buffer.from(
      await page.evaluate(async (scan) => {
        const image = await createImageBitmap(await (await fetch(scan)).blob())
        const canvas = new OffscreenCanvas(2048, 1536)
        const c = canvas.getContext('2d')
        c.drawImage(image, 0, 0, 2048, 1536)
        // Something that is not the same all over, for the smallest sizes.
        c.globalAlpha = 0.5
        for (const [i, colour] of ['#c33', '#3a3', '#33c'].entries()) {
          c.fillStyle = colour
          c.fillRect(i * 600, i * 400, 500, 500)
        }
        const blob = await canvas.convertToBlob({ type: 'image/webp', quality: 1 })
        return [...new Uint8Array(await blob.arrayBuffer())]
      }, scan),
    )
    const seen = await page.evaluate(
      async (parts) => (await import('/tests/marquetry/largePictures.js')).look(parts),
      parts,
    )
    await page.close()
    assert.deepEqual([...wrong, ...seen.wrong], [])
    return seen
  }
  const usual = await visit(false)
  const sent = await visit(true)
  mkdirSync('.test', { recursive: true })
  for (const place of ['near', 'far'])
    writeFileSync(`.test/large-pictures-${place}.png`, sheet(usual[place], sent[place], 800, 400))
  console.log('worked out', { usual: usual.halved, sent: sent.halved })
  for (const place of ['near', 'far']) {
    const off = usual[place].reduce((most, v, i) => Math.max(most, Math.abs(v - sent[place][i])), 0)
    console.log(place, 'off by at most', off)
    assert.ok(off <= 1, 'It looks as three.js makes it')
  }
  assert.equal(sent.halved[2048], 2, 'Each of the two pictures once')
} finally {
  await browser.close()
  await server.close()
}
