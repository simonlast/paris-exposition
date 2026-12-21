// node tests/showcase.mjs · use the production walk cube, then run its live control.
// Compare the same case pixels across both archive and cold walk entries.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { dumas } from '../tools/studies.mjs'
import { walkProbes } from '../src/walkProbes.ts'
import { installProbe } from './renderProbe.mjs'

const server = await createServer({ server: { host: '127.0.0.1', hmr: false, watch: null } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
// Each route crosses a visibility boundary. Crop only the glass and its receivers.
const routes = [
  {
    id: 'acropole',
    archive: 'A47195',
    entry: { x: 0, y: 1.72, z: 6.7, yaw: 0, pitch: 4 },
    outside: { z: 7 },
    plateCrop: [310, 360, 530, 390],
    walkCrop: [400, 240, 640, 590],
  },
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
  {
    id: 'dumas',
    archive: dumas,
    entry: { x: 1.57, y: 1.62, z: -5.25, yaw: 168, pitch: 0 },
    outside: { z: -5.9 },
    plateCrop: [285, 350, 640, 400],
    walkCrop: [485, 290, 470, 330],
  },
  {
    id: 'lina',
    archive: 'A47154',
    entry: { x: 0, y: 1.72, z: 18.1, yaw: 0, pitch: 4 },
    outside: { z: 16.3 },
    plateCrop: [895, 406, 275, 360],
    walkCrop: [180, 150, 1080, 660],
  },
  {
    id: 'jungmann',
    archive: {
      id: 'Jungmann-control',
      x: -10.44,
      y: 1.65,
      z: -44.6,
      yaw: 191,
      pitch: 0,
      fov: 52,
      shift: 0.035,
      aspect: 1213 / 900,
    },
    entry: { x: -3.2, y: 1.62, z: -71.2, yaw: 194, pitch: 0 },
    outside: { z: -72.48 },
    plateCrop: [300, 280, 555, 340],
    walkCrop: [440, 310, 550, 350],
  },
  {
    id: 'redfern',
    archive: {
      id: 'Redfern-control',
      x: -13.62,
      y: 1.62,
      z: 71.3,
      yaw: 14,
      pitch: 4,
      fov: 52,
      shift: 0.04,
      aspect: 1213 / 900,
    },
    entry: { x: -5.4, y: 1.62, z: 95.4, yaw: -11, pitch: 0 },
    outside: { z: 96.35 },
    plateCrop: [240, 320, 730, 340],
    walkCrop: [349, 398, 742, 338],
  },
  {
    id: 'weil',
    // A second, oblique lighting control, not a registered photograph.
    archive: {
      id: 'Weil-control',
      x: 10.44,
      y: 1.65,
      z: -51.32,
      yaw: 168,
      pitch: 0,
      fov: 52,
      shift: 0.035,
      aspect: 1213 / 900,
    },
    entry: { x: 0, y: 1.72, z: -17.46, yaw: 20.7, pitch: 0 },
    outside: { z: -17 },
    plateCrop: [270, 290, 680, 370],
    walkCrop: [425, 332, 590, 350],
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
async function coldWalk(control, route, original) {
  const reverse = { ...route, entry: { ...route.entry, z: -54, yaw: 165 }, outside: { z: -55.1 } }
  let reference, liveEarly
  for (const [name, path, firstMs] of [
    ['avenue', route, 0],
    ['reverse', reverse, 0],
    ['late', route, 120000],
  ]) {
    const fixed = await sample(false, path, firstMs)
    const live = await sample(true, path, firstMs)
    assert.equal(live.initial.calls, fixed.initial.calls, 'Cold walk must start outside capture')
    assert.ok(
      live.crossing.calls - fixed.crossing.calls > 200 &&
        live.crossing.triangles - fixed.crossing.triangles > 500000,
      'Expected first live cube on crossing',
    )
    assert.ok(
      original.image === fixed.again.image && original.image === live.again.image,
      'Cold walk altered archive',
    )
    reference ??= fixed.approach
    assert.ok(
      fixed.approach.image === reference.image && fixed.returning.image === reference.image,
      'Cold entry changed the fixed window',
    )
    liveEarly ??= live.approach
    console.log(
      'Acropole cold walk',
      name,
      'fixed vs live',
      await rgb(control, fixed.approach, live.approach),
    )
    if (name !== 'avenue')
      console.log('Live avenue vs ' + name, await rgb(control, liveEarly, live.approach))
  }
}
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
    if (route.id === 'acropole') await coldWalk(control, route, fixed.original)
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
