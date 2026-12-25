// node tests/showcase.mjs · use the production walk cube, then run its live control.
// Compare the same case pixels across both archive and cold walk entries.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { walkProbes } from '../src/light/walkProbes.ts'
import { installProbe } from './renderProbe.mjs'

const server = await createServer({ server: { host: '127.0.0.1', hmr: false, watch: null } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
// Each route crosses a visibility boundary. Crop only the glass and its receivers.
const routes = [
  {
    id: 'delza',
    archive: 'A45530',
    entry: { x: -5, y: 1.72, z: -2.76, yaw: 28, pitch: 6 },
    outside: { yaw: 0 },
    plateCrop: [299, 457, 442, 377],
    walkCrop: [210, 10, 1020, 860],
  },
  {
    id: 'pomone',
    archive: 'A47152S',
    entry: { x: 4.25, y: 1.72, z: 97.8, yaw: 116, pitch: 6 },
    outside: { x: 3.6 },
    // Include the two stair towers that now share the entrance reflection.
    plateCrop: [215, 280, 667, 385],
    walkCrop: [327, 35, 786, 850],
  },
]
async function sample(live, route, firstMs = null) {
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
    async ({ id, archive, entry, outside, plateCrop, walkCrop, live, firstMs }) => {
      const { world } = await import('/src/app/world.ts')
      const { matches } = await import('/src/archive/matches.ts')
      const { walkProbes } = await import('/src/light/walkProbes.ts')
      const { loadWalkLighting } = await import('/src/light/walkLighting.ts')
      const canvas = document.querySelector('canvas')
      const draw = await world(
        canvas,
        undefined,
        live ? () => loadWalkLighting(walkProbes.filter((s) => s.id !== id)) : undefined,
      )
      const c = document.createElement('canvas'),
        ctx = c.getContext('2d', { willReadFrequently: true })
      const front = walkProbes.find((s) => s.id === id).eye
      const plate = typeof archive === 'object' ? archive : matches.find((m) => m.id === archive)
      function frame(p, ms = 0) {
        if (p === plate) {
          canvas.style.width = '1213px'
          draw(p, 0, plate)
        } else {
          canvas.style.width = '1440px'
          draw(p, ms)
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
      if (firstMs !== null) {
        // A fresh document crosses the visibility boundary before the first
        // archive. Hold the final eye and sky identical across arrival phases.
        const initial = frame({ ...entry, ...outside }, firstMs),
          crossing = frame(entry, firstMs),
          approach = frame(front, 128000),
          again = frame(plate),
          returning = frame(front, 128000)
        return { initial, crossing, approach, again, returning }
      }
      // Exit into a direction that cannot see the window, then return
      // to the same archive. The cached sun and the texture must agree.
      const cold = frame(plate)
      frame({ ...front, yaw: front.yaw + 180 })
      const reentry = frame(plate)
      const direct = frame(front),
        original = frame(plate)
      frame({ ...entry, ...outside })
      const crossing = frame(entry),
        approach = frame(front),
        again = frame(plate),
        returning = frame(front)
      return { cold, reentry, direct, original, crossing, approach, again, returning }
    },
    { ...route, live, firstMs },
  )
  await page.close()
  assert.deepEqual(errors, [])
  return result
}
async function rgb(control, first, second) {
  return control.evaluate(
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
      if (a.length !== b.length) throw Error('Different crop dimensions')
      let total = 0,
        large = 0,
        max = 0
      for (let i = 0; i < a.length; i++) {
        if (i % 4 === 3) continue
        const delta = Math.abs(a[i] - b[i])
        total += delta
        if (delta > 4) large++
        max = Math.max(max, delta)
      }
      return { mean: total / (a.length * 0.75), over4: large / (a.length * 0.75), max }
    },
    [first.image, second.image],
  )
}

// Keep both original images on the first failure. A later attempt can
// be clean even when an individual window changed on the first walk.
function sameWindow(id, frames, first, second) {
  if (frames[first].image === frames[second].image) return
  const dir = join(process.env.QA_DIR || '.test', 'showcase', id)
  mkdirSync(dir, { recursive: true })
  const [a, b] = [first, second].map((name) => {
    const bytes = Buffer.from(frames[name].image.split(',')[1], 'base64')
    writeFileSync(join(dir, name + '.png'), bytes)
    return PNG.sync.read(bytes)
  })
  assert.equal(a.width, b.width)
  assert.equal(a.height, b.height)
  let changed = 0,
    peak = 0,
    x = 0,
    y = 0
  for (let i = 0; i < a.data.length; i += 4) {
    let d = 0
    for (let j = i; j < i + 4; j++) d = Math.max(d, Math.abs(a.data[j] - b.data[j]))
    if (d) changed++
    if (d > peak) {
      peak = d
      x = (i / 4) % a.width
      y = Math.floor(i / 4 / a.width)
    }
  }
  assert.fail(
    `${id} ${first} vs ${second}, ${changed} changed pixels, peak ${peak} at (${x}, ${y}) in ${dir}`,
  )
}

// A live capture freezes the sky, foliage, light focus and water at first
// visibility. The main parity gate below compares the calibrated eye. Log
// these changes separately so a path-dependent live control is observable.
try {
  assert.deepEqual(routes.map((r) => r.id).sort(), walkProbes.map((s) => s.id).sort())
  const ids = process.argv.slice(2)
  const selected = ids.length ? routes.filter((route) => ids.includes(route.id)) : routes
  if (ids.length) assert.equal(selected.length, ids.length, 'Unknown or repeated showcase id')
  for (const route of selected) {
    const fixed = await sample(false, route),
      live = await sample(true, route)
    sameWindow(route.id, fixed, 'direct', 'approach')
    sameWindow(route.id, fixed, 'direct', 'returning')
    assert.ok(
      fixed.original.image === fixed.again.image && fixed.original.image === live.original.image,
      'Archive lighting changed',
    )
    // Hardware differences in a local bake can affect individual triangles.
    // Challenge gross changes in direction, brightness or stale lighting.
    const control = await browser.newPage()
    assert.equal(fixed.cold.image === live.cold.image, true, 'First archive changed')
    for (const run of [fixed, live]) {
      for (const revisit of [run.reentry, run.original]) {
        if (run.cold.image === revisit.image) continue
        // Pomone's live capture already rounds a few channels differently
        // after a walk. Keep both first and final baked-vs-live checks exact.
        assert.equal(route.id, 'pomone', 'Archive depends on first arrival')
        const delta = await rgb(control, run.cold, revisit)
        assert.ok(delta.max <= 1 && delta.mean < 0.001, 'Pomone changed after walk')
      }
    }
    const error = await rgb(control, fixed.direct, live.direct)
    console.log(
      route.id,
      'RGB after live capture on approach',
      await rgb(control, fixed.approach, live.approach),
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
