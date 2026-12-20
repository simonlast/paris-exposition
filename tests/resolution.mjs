import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

// Hold the eye, lighting and animation phase fixed. The native buffer
// measures resampling loss on this display. It is not a historical target.
// The three centre crops are previous, current and native, left to right.
const s = await createServer({ server: { host: '127.0.0.1', hmr: false, watch: null } })
await s.listen()
const out = process.env.QA_DIR || '.test/resolution'
mkdirSync(out, { recursive: true })
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 932 }, deviceScaleFactor: 2 })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await p.route('**/test.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<style>body{margin:0}</style><canvas style="width:1440px;height:932px"></canvas>',
    }),
  )
  await p.goto(s.resolvedUrls.local[0] + 'test.html')
  await p.evaluate(async () => {
    window.renderProbe = { begin() {}, end() {}, frame() {}, present() {} }
    const { world } = await import('/src/world.ts')
    window.draw = await world(document.querySelector('canvas'))
  })
  for (const [name, x, z, yaw, pitch] of [
    ['delza', 11.25, -3.7, 0, 17],
    ['garden', 48.48, 126.5, 90, 33],
    ['avenue', 0, 21, 0, 4],
    ['becker', -4, 16, -90, 0],
    ['trees', 0, 94, 176, 6],
  ]) {
    let r = await p.evaluate(
      ({ x, z, yaw, pitch }) => {
        const c = document.querySelector('canvas'),
          w = 2880,
          h = 1864
        const dst = document.createElement('canvas')
        dst.width = w
        dst.height = h
        const ctx = dst.getContext('2d', { willReadFrequently: true })
        const img = [],
          dims = []
        for (const n of [1600000, undefined, w * h]) {
          window.renderProbe.walkPixels = n
          window.draw({ x, z, y: 1.72, yaw, pitch }, 0)
          dims.push([c.width, c.height])
          ctx.drawImage(c, 0, 0, w, h)
          img.push(ctx.getImageData(0, 0, w, h))
        }
        const test = (a) => {
          let sq = 0,
            abs = 0,
            tail = 0
          const ref = img[2].data
          for (let i = 1; i < a.length; i += 4) {
            const d = Math.abs(a[i] - ref[i])
            sq += d * d
            abs += d
            tail += Number(d > 12)
          }
          return [abs / (w * h), Math.sqrt(sq / (w * h)), (100 * tail) / (w * h)].map(
            (v) => +v.toFixed(3),
          )
        }
        const strip = document.createElement('canvas')
        strip.width = 3 * 562
        strip.height = 560
        const m = strip.getContext('2d')
        for (const [i, v] of img.entries()) {
          ctx.putImageData(v, 0, 0)
          m.drawImage(dst, (w - 560) / 2, (h - 560) / 2, 560, 560, 562 * i, 0, 560, 560)
        }
        return {
          dims,
          maeRmsTail: img.slice(0, 2).map((i) => test(i.data)),
          strip: strip.toDataURL().split(',')[1],
        }
      },
      { x, z, yaw, pitch },
    )
    assert.deepEqual(r.dims, [
      [1572, 1017],
      [1925, 1246],
      [2880, 1864],
    ])
    writeFileSync(out + '/' + name + '.png', Buffer.from(r.strip, 'base64'))
    console.log(name, 'mean absolute, RMS and percentage over 12 in green', r.maeRmsTail)
    const [before, after] = r.maeRmsTail
    assert.ok(
      after[1] > 0 && after[1] < before[1] && after[2] < before[2],
      name + ' lost sampling detail',
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await s.close()
}
