// Run from the project root. A frozen frame should reproduce exactly after
// submillimetre strafing. Also bound the high-frequency tail on the full image.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', hmr: false, watch: null } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const page = await browser.newPage({ viewport: { width: 1280, height: 950 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/garden.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0"><canvas style="width:1280px;height:950px"></canvas></body>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'garden.html')
  const samples = await page.evaluate(async () => {
    const canvas = document.querySelector('canvas')
    const draw = await (await import('/src/world.ts')).world(canvas)
    const read = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    read.canvas.width = 1280
    read.canvas.height = 950
    const frame = (z) => {
      draw({ x: 52.45, z, y: 1.72, yaw: 65, pitch: -4 }, 0)
      read.drawImage(canvas, 0, 0)
      return read.getImageData(0, 0, 1280, 950).data
    }
    return Array.from({ length: 10 }, (_, i) => {
      const z = 128.65 + i * 0.15
      const a = frame(z),
        b = frame(z + 0.0006),
        c = frame(z)
      let delta = 0,
        returned = 0,
        minimum = 255,
        maximum = 0
      for (let j = 1; j < a.length; j += 4) {
        delta += Number(Math.abs(a[j] - b[j]) > 22)
        returned = Math.max(returned, Math.abs(a[j] - c[j]))
        minimum = Math.min(minimum, a[j])
        maximum = Math.max(maximum, a[j])
      }
      return { z, percent: (400 * delta) / a.length, returned, range: maximum - minimum }
    })
  })
  assert.deepEqual(errors, [])
  console.table(samples)
  for (const s of samples) {
    assert.ok(s.range > 100, 'blank or low-contrast image')
    assert.ok(s.returned === 0, 'hysteresis at ' + s.z)
    assert.ok(s.percent < 0.3, 'unstable pixels at ' + s.z)
  }
} finally {
  await browser.close()
  await server.close()
}
