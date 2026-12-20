// node tests/showcase.mjs · use the production walk cube, then run its live control.
// Render only at time zero. Compare exactly the case pixels inside each view.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { installProbe } from './renderProbe.mjs'

const server = await createServer({ server: { host: '127.0.0.1', hmr: false, watch: null } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
async function sample(live, delza) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.addInitScript(installProbe, 'none')
  // Keep the other shop's cube in both runs. Disable only the single
  // atlas under test so its draw cost and pixels are attributable.
  if (live)
    await page.route('**/world.ts*', async (r) => {
      const response = await r.fetch()
      const source = await response.text()
      const assignment = delza ? 'probeAtlas(delzaURL)' : 'probeAtlas(beckerURL)'
      assert.ok(source.includes(assignment), 'Walk probe control is stale')
      await r.fulfill({ response, body: source.replace(assignment, 'null') })
    })
  await page.route('**/case.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<canvas style="width:1440px;height:900px"></canvas>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'case.html')
  const result = await page.evaluate(async (delza) => {
    const { world } = await import('/src/world.ts')
    const { matches } = await import('/src/matches.ts')
    const canvas = document.querySelector('canvas'),
      draw = await world(canvas)
    const c = document.createElement('canvas'),
      ctx = c.getContext('2d', { willReadFrequently: true })
    const front = delza
      ? { x: 11.25, y: 1.72, z: -2.8, yaw: 0, pitch: 4 }
      : { x: -4, y: 1.72, z: 16, yaw: -90, pitch: 0 }
    const entry = delza
      ? { x: -5, y: 1.72, z: -2.76, yaw: 28, pitch: 6 }
      : { x: -2.3, y: 1.67, z: -15.15, yaw: -163, pitch: 0 }
    const plate = matches.find((m) => m.id === (delza ? 'A45530' : 'A47154'))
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
      // Include DELZA's metal lettering, bow glass and the curved display.
      const [x, y, w, h] = delza
        ? p === plate
          ? [299, 457, 442, 377]
          : [210, 10, 1020, 860]
        : p === plate
          ? [562, 478, 141, 235]
          : [560, 160, 470, 520]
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
    frame(delza ? { ...entry, yaw: 0 } : { ...entry, z: -15.6 })
    const crossing = frame(entry),
      approach = frame(front),
      again = frame(plate),
      returning = frame(front)
    return { direct, original, crossing, approach, again, returning }
  }, delza)
  await page.close()
  assert.deepEqual(errors, [])
  return result
}
try {
  for (const delza of [false, true]) {
    const fixed = await sample(false, delza),
      live = await sample(true, delza)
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
    console.log(
      delza ? 'DELZA' : 'Becker',
      'walk cube saved',
      calls,
      'calls and',
      triangles,
      'triangles on approach',
    )
  }
} finally {
  await browser.close()
  await server.close()
}
