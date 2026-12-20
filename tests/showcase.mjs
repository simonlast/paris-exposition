// node tests/showcase.mjs · use the production walk cube, then run its live control.
// Render only at time zero. Compare exactly the case pixels inside each view.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { walkProbes } from '../src/walkProbes.ts'
import { installProbe } from './renderProbe.mjs'

const server = await createServer({ server: { host: '127.0.0.1', hmr: false, watch: null } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
// Each route crosses a visibility boundary. Crop only the glass and its receivers.
const routes = [
  {
    id: 'becker',
    archive: 'A47154',
    entry: { x: -2.3, y: 1.67, z: -15.15, yaw: -163, pitch: 0 },
    outside: { z: -15.6 },
    plateCrop: [562, 478, 141, 235],
    walkCrop: [560, 160, 470, 520],
  },
  {
    id: 'delza',
    archive: 'A45530',
    entry: { x: -5, y: 1.72, z: -2.76, yaw: 28, pitch: 6 },
    outside: { yaw: 0 },
    plateCrop: [299, 457, 442, 377],
    walkCrop: [210, 10, 1020, 860],
  },
]
async function sample(live, route) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.addInitScript(installProbe, 'none')
  await page.route('**/case.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<canvas style="width:1440px;height:900px"></canvas>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'case.html')
  const result = await page.evaluate(
    async ({ id, archive, entry, outside, plateCrop, walkCrop, live }) => {
      const { world } = await import('/src/world.ts')
      const { matches } = await import('/src/matches.ts')
      const { walkProbes } = await import('/src/walkProbes.ts')
      const { loadWalkLighting } = await import('/src/walkLighting.ts')
      const canvas = document.querySelector('canvas')
      const draw = await world(
        canvas,
        undefined,
        live ? () => loadWalkLighting(walkProbes.filter((s) => s.id !== id)) : undefined,
      )
      const c = document.createElement('canvas'),
        ctx = c.getContext('2d', { willReadFrequently: true })
      const front = walkProbes.find((s) => s.id === id).eye
      const plate = matches.find((m) => m.id === archive)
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
        const [x, y, w, h] = p === plate ? plateCrop : walkCrop
        c.width = w
        c.height = h
        ctx.drawImage(canvas, x, y, w, h, 0, 0, w, h)
        const bytes = ctx.getImageData(0, 0, w, h).data
        if (!bytes.some((v, i) => i % 4 === 1 && v > 90) || !bytes.some((v, i) => i % 4 === 1 && v < 80))
          throw Error('Blank control')
        return { calls, triangles, image: c.toDataURL() }
      }
      // Exit into a direction that cannot see the window, then return
      // to the same archive. The cached sun and the texture must agree.
      const cold = frame(plate)
      frame({ ...front, yaw: front.yaw + 180 })
      const reentry = frame(plate)
      if (cold.image !== reentry.image) throw Error('Plate changed after hidden walk')
      const direct = frame(front),
        original = frame(plate)
      if (cold.image !== original.image) throw Error('Archive depends on first arrival')
      frame({ ...entry, ...outside })
      const crossing = frame(entry),
        approach = frame(front),
        again = frame(plate),
        returning = frame(front)
      return { direct, original, crossing, approach, again, returning }
    },
    { ...route, live },
  )
  await page.close()
  assert.deepEqual(errors, [])
  return result
}
try {
  assert.deepEqual(routes.map((r) => r.id).sort(), walkProbes.map((s) => s.id).sort())
  for (const route of routes) {
    const fixed = await sample(false, route),
      live = await sample(true, route)
    assert.ok(fixed.direct.image === fixed.approach.image, 'Arrival order changed the window')
    assert.ok(fixed.direct.image === fixed.returning.image, 'Archive exit changed the window')
    assert.ok(
      fixed.original.image === fixed.again.image && fixed.original.image === live.original.image,
      'Archive lighting changed',
    )
    // Hardware differences in a local bake can affect individual triangles.
    // Challenge gross changes in direction, brightness or stale lighting.
    const control = await browser.newPage()
    const error = await control.evaluate(
      async (urls) => {
        const [a, b] = await Promise.all(
          urls.map(async (src) => {
            const image = new Image()
            image.src = src
            await image.decode()
            const canvas = document.createElement('canvas')
            canvas.width = image.width
            canvas.height = image.height
            const ctx = canvas.getContext('2d')
            ctx.drawImage(image, 0, 0)
            return ctx.getImageData(0, 0, image.width, image.height).data
          }),
        )
        let total = 0,
          large = 0,
          max = 0
        for (let i = 0; i < a.length; i++) {
          const delta = Math.abs(a[i] - b[i])
          total += delta
          if (delta > 4) large++
          max = Math.max(max, delta)
        }
        return { mean: total / (a.length * 0.75), over4: large / (a.length * 0.75), max }
      },
      [fixed.direct.image, live.direct.image],
    )
    await control.close()
    console.log('Full resolution RGB error', error)
    assert.ok(error.mean < 0.25 && error.over4 < 0.001, 'Walk cube diverged from a fresh centre capture')
    const calls = live.crossing.calls - fixed.crossing.calls,
      triangles = live.crossing.triangles - fixed.crossing.triangles
    assert.ok(calls > 200 && triangles > 500000, 'Cube draw was not eliminated')
    assert.equal(fixed.original.calls, live.original.calls, 'Archive live capture missing')
    console.log(route.id, 'walk cube saved', calls, 'calls and', triangles, 'triangles on approach')
  }
} finally {
  await browser.close()
  await server.close()
}
