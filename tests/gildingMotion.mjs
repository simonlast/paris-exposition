// Check both sides of the former NW detail switch on a walkable line.
// Enter each band from outside its full hysteresis range first. Starting
// within the band can conceal the outbound transition.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
const server = await createServer({
  cacheDir: resolve('.test/gilding/vite'),
  server: { host: '127.0.0.1', hmr: false, watch: null },
  logLevel: 'error',
})
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const page = await browser.newPage({ viewport: { width: 1600, height: 1480 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/gilding.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><body style="margin:0"><canvas style="width:1600px;height:1480px"></canvas>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'gilding.html')
  const rows = await page.evaluate(async () => {
    const { world } = await import('/src/world.ts')
    const { pylons, walkable, groundHeight, rad } = await import('/src/model.ts')
    const canvas = document.querySelector('canvas')
    const draw = await world(canvas)
    const gl = canvas.getContext('webgl2')
    const rows = []
    for (const seat of pylons) {
      const tag = (seat.z < 0 ? 'N' : 'S') + (seat.x < 0 ? 'W' : 'E')
      const towardsCentre = -Math.sign(seat.z)
      const x = Math.sign(seat.x) * 17,
        y = 1.62
      const frame = (r) => {
        let z = towardsCentre * r + seat.z
        for (let j = 0; j < 6; j++)
          z =
            seat.z +
            towardsCentre *
              Math.sqrt(r * r - ((x - seat.x) ** 2 + (seat.h - groundHeight(x, z) - y) ** 2))
        if (!walkable(x, z)) throw Error('Off path at ' + z)
        const yaw = Math.atan2(seat.x - x, z - seat.z) / rad
        const pitch =
          Math.atan2(seat.h + 2.5 - groundHeight(x, z) - y, Math.hypot(x - seat.x, z - seat.z)) / rad
        draw({ x, z, y, yaw, pitch }, 0)
        const pixels = new Uint8Array(180 * 160 * 4)
        gl.readPixels(
          (canvas.width - 180) / 2,
          (canvas.height - 160) / 2,
          180,
          160,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          pixels,
        )
        if (gl.isContextLost() || gl.getError()) throw Error('Invalid sculpture capture')
        return pixels
      }
      for (const [distance, sign] of [
        [tag === 'SW' ? 84 : 86, 1],
        [tag === 'SW' ? 84 * 0.92 : 79.12, -1],
      ]) {
        frame(distance - 10 * sign)
        let a = frame(distance - 0.03 * sign)
        for (const delta of [-0.001, 0.001, 0.03]) {
          const b = frame(distance + delta * sign)
          let visible = 0,
            changed = 0
          for (let i = 0; i < a.length; i += 4) {
            if (a[i] - a[i + 2] <= 25 && b[i] - b[i + 2] <= 25) continue
            visible++
            if (
              Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) >
              66
            )
              changed++
          }
          rows.push({ tag, distance, delta, visible, changed })
          a = b
        }
      }
    }
    return rows
  })
  console.table(rows)
  assert.deepEqual(errors, [])
  assert.equal(rows.length, 24)
  for (const { tag, distance, delta, visible, changed } of rows) {
    assert.ok(visible > 3000, tag + ' missing gold at ' + distance)
    // Normal parallax changes ~0.3–1% of the gold over 29 mm. The
    // abrupt switch affected 20% of the same pixels over only 2 mm.
    assert.ok(changed / visible < 0.03, tag + ' gold flash at ' + distance + ' + ' + delta)
  }
} finally {
  await browser.close()
  await server.close()
}
