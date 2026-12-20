// node tests/showcase.mjs · use the production walk cube, then run its live control.
// Render only at time zero. Compare exactly the case pixels inside each view.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { installProbe } from './renderProbe.mjs'

const server = await createServer({ server: { host: '127.0.0.1', hmr: false, watch: null } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
async function sample(live) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.addInitScript(installProbe, 'none')
  // Suppress only the walk precomputation. October must still use a fresh cube.
  if (live)
    await page.route('**/renderer/probeAtlas.ts*', (r) =>
      r.fulfill({
        contentType: 'application/javascript',
        body: 'export function probeAtlas(){return null}',
      }),
    )
  await page.route('**/case.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<canvas style="width:1440px;height:900px"></canvas>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'case.html')
  const result = await page.evaluate(async () => {
    const { world } = await import('/src/world.ts')
    const { matches } = await import('/src/matches.ts')
    const canvas = document.querySelector('canvas'),
      draw = await world(canvas)
    const c = document.createElement('canvas'),
      ctx = c.getContext('2d', { willReadFrequently: true })
    const front = { x: -4, y: 1.72, z: 16, yaw: -90, pitch: 0 }
    const entry = { x: -2.3, y: 1.67, z: -15.15, yaw: -163, pitch: 0 }
    const plate = matches.find((m) => m.id === 'A47154')
    function frame(p) {
      if (p === plate) {
        canvas.style.width = '1213px'
        draw(p, 0, plate)
      } else {
        canvas.style.width = '1440px'
        draw(p, 0)
      }
      const { calls, triangles } = window.renderProbe.read().frames.at(-1)
      if (p !== plate && p !== front) return { calls, triangles }
      // Native x1185–1485 at the 1213 × 900 plate ratio.
      const [x, y, w, h] = p === plate ? [562, 478, 141, 235] : [560, 160, 470, 520]
      c.width = w
      c.height = h
      ctx.drawImage(canvas, x, y, w, h, 0, 0, w, h)
      const bytes = ctx.getImageData(0, 0, w, h).data
      if (!bytes.some((v, i) => i % 4 === 1 && v > 90) || !bytes.some((v, i) => i % 4 === 1 && v < 80))
        throw Error('Blank control')
      const image = c.toDataURL()
      if (p === front) c.width = 94
      ctx.drawImage(canvas, x, y, w, h, 0, 0, 94, 104)
      const luma = Array.from(ctx.getImageData(0, 0, 94, 104).data.filter((v, i) => i % 4 === 1))
      return { calls, triangles, image, luma }
    }
    const direct = frame(front),
      original = frame(plate)
    frame({ ...entry, z: -15.6 })
    const crossing = frame(entry),
      approach = frame(front),
      again = frame(plate),
      returning = frame(front)
    return { direct, original, crossing, approach, again, returning }
  })
  await page.close()
  assert.deepEqual(errors, [])
  return result
}
try {
  const fixed = await sample(false),
    live = await sample(true)
  assert.ok(fixed.direct.image === fixed.approach.image, 'Arrival order changed the window')
  assert.ok(fixed.direct.image === fixed.returning.image, 'Archive exit changed the window')
  assert.ok(
    fixed.original.image === fixed.again.image && fixed.original.image === live.original.image,
    'October changed',
  )
  // Hardware differences in a local bake can affect individual triangles.
  // Challenge gross changes in direction, brightness or stale lighting.
  const mean = (a, b) => a.luma.reduce((sum, v, i) => sum + Math.abs(v - b.luma[i]), 0) / a.luma.length
  assert.ok(mean(fixed.direct, live.direct) < 2, 'Walk cube diverged from a fresh centre capture')
  const calls = live.crossing.calls - fixed.crossing.calls,
    triangles = live.crossing.triangles - fixed.crossing.triangles
  assert.ok(calls > 200 && triangles > 500000, 'Cube draw was not eliminated')
  assert.equal(fixed.original.calls, live.original.calls, 'October live capture missing')
  console.log(
    'Walk cube saved',
    calls,
    'calls and',
    triangles,
    'triangles on approach. Mean green error',
    mean(fixed.direct, live.direct),
  )
} finally {
  await browser.close()
  await server.close()
}
