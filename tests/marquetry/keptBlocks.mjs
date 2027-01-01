// Pictures packed on one visit come packed on the next: the same dots, nothing fetched and
// nothing packed again. node tests/marquetry/keptBlocks.mjs
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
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
  const context = await browser.newContext()
  const file = readFileSync('public/south/stone-scans.webp')
  const relief = readFileSync('public/sculpture/belgian-hooded-normal.webp')
  async function visit(lasting = false) {
    // Whoever stays for good has nothing kept from before.
    const page = await (lasting ? await browser.newContext() : context).newPage()
    const asked = [],
      wrong = []
    page.on('pageerror', (e) => wrong.push(e.message))
    page.on('console', (m) => {
      if (['error', 'warning'].includes(m.type()) && !/404/.test(m.text())) wrong.push(m.text())
    })
    await page.route('**/scenes.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Scenes</title>' }),
    )
    // Named as a build names them, by what is in them.
    await page.route('**/assets/*-ABCDEFGH.webp', (r) => {
      asked.push(
        r
          .request()
          .url()
          .match(/(\w+)-ABC/)[1],
      )
      return r.fulfill({
        contentType: 'image/webp',
        body: bodies[asked.at(-1)],
      })
    })
    await page.goto(server.resolvedUrls.local[0] + 'scenes.html')
    const bodies = { ...(await made(page)), slopes: relief, painted: relief }
    const seen = await page.evaluate(
      async (lasting) => (await import('/tests/marquetry/keptBlocks.js')).look(lasting),
      lasting,
    )
    await page.close()
    assert.deepEqual(wrong, [])
    return { ...seen, asked: asked.sort() }
  }
  let files
  // One picture that blocks suit, and one that is too wild for them.
  async function made(page) {
    files ??= await page.evaluate(
      async (scan) => {
        const image = await createImageBitmap(await (await fetch(scan)).blob())
        const draw = async (paint) => {
          const canvas = new OffscreenCanvas(1024, 1024)
          paint(canvas.getContext('2d'))
          const blob = await canvas.convertToBlob({ type: 'image/webp', quality: 1 })
          return [...new Uint8Array(await blob.arrayBuffer())]
        }
        return {
          soft: await draw((c) => {
            c.filter = 'blur(1px)'
            c.drawImage(image, 0, 0, 1024, 1024, 0, 0, 1024, 1024)
          }),
          wild: await draw((c) => {
            const dots = c.createImageData(1024, 1024)
            let n = 1
            for (let i = 0; i < dots.data.length; i++)
              dots.data[i] = i % 4 === 3 ? 255 : ((n = (n * 48271) % 2147483647) >> 8) & 255
            c.putImageData(dots, 0, 0)
          }),
        }
      },
      'data:image/webp;base64,' + file.toString('base64'),
    )
    return { soft: Buffer.from(files.soft), wild: Buffer.from(files.wild) }
  }
  const off = (a, b, from = 0, to = 800) => {
    let far = 0
    for (let i = 0; i < a.length; i++) {
      const x = (i >> 2) % 800
      if (x >= from && x < to) far = Math.max(far, Math.abs(a[i] - b[i]))
    }
    return far
  }
  /** The share of dots off by more than 8 steps. */
  const share = (a, b) => {
    let far = 0
    for (let i = 0; i < a.length; i += 4)
      if ([0, 1, 2].some((k) => Math.abs(a[i + k] - b[i + k]) > 8)) far++
    return (4 * far) / a.length
  }
  const first = await visit()
  const second = await visit()
  const lasting = await visit(true)
  mkdirSync('.test', { recursive: true })
  writeFileSync('.test/kept-blocks.png', sheet(first.plain, second.back, 800, 400))
  for (const [name, one] of Object.entries({ first, second })) {
    const { asked, tried, packed, full, small } = one
    console.log(name, { asked, tried, packed, full, small, wrong: one.wrong })
    console.log(
      ' packed beside plain',
      off(one.near, one.plain),
      ' after coming back',
      off(one.back, one.near),
      ' beside the first visit',
      off(one.near, first.near),
    )
    assert.deepEqual(one.wrong, [])
    assert.equal(one.behind, 0, 'The card is told of what is sent, and gets through with it')
    assert.ok(one.small < one.full / 10, 'What is far away lets go of its sizes')
  }
  console.log(
    'lasting',
    { before: lasting.before, after: lasting.after },
    off(lasting.plain, first.plain),
  )
  assert.ok(lasting.before < first.full / 4, 'The door waits for none that is far away')
  assert.equal(
    lasting.after,
    3 * (4 / 3) * 4 * 1024 ** 2,
    'From there too each gets all its dots, and a whole one is not counted',
  )
  assert.equal(off(lasting.plain, lasting.later), 0, 'Nothing sharpens once one comes close')
  assert.ok(share(lasting.plain, first.plain) < 0.006)
  assert.equal(first.packed, 2, 'The plain one and the slopes')
  console.log(`${(100 * share(first.near, first.plain)).toFixed(2)} % of the dots off by more than 8`)
  assert.ok(share(first.near, first.plain) < 0.006)
  for (const name of ['soft', 'slopes'])
    assert.ok(!second.asked.includes(name), 'A packed picture is not fetched again')
  assert.equal(off(second.plain, first.near), 0, 'It shows what was packed from the start')
  assert.equal(second.tried, 0, 'Nothing is packed again')
} finally {
  await browser.close()
  await server.close()
}
