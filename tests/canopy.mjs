// Run from the checkout root. Check the generated pairs and walking views with
// python3 research/foliage/light.py .test/canopy
// python3 research/foliage/islands.py .test/canopy
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const dir = resolve(process.env.QA_DIR || '.test/canopy')
mkdirSync(dir, { recursive: true })
const save = (file, data) => writeFileSync(resolve(dir, file), Buffer.from(data.split(',')[1], 'base64'))
const errors = []
const server = await createServer({
  cacheDir: resolve(dir, 'vite'),
  server: { host: '127.0.0.1', watch: null, hmr: false },
  logLevel: 'error',
})
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const page = await browser.newPage({ viewport: { width: 1280, height: 950 }, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/canopy.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><body style="margin:0"><canvas></canvas></body>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'canopy.html')
  const rows = await page.evaluate(async () => {
    const canvas = document.querySelector('canvas')
    const draw = await (await import('/src/app/world.ts')).world(canvas)
    const gl = canvas.getContext('webgl2')
    const { walkable } = await import('/src/world/model.ts')
    window.capture = (pose, width, height, ms = 0, crop) => {
      // Check every eye, including lateral offsets and the full retreat.
      // Only the historical plate crops use a surveyed camera off the path.
      if (!crop && !walkable(pose.x, pose.z)) throw Error('Off the path at ' + [pose.x, pose.z])
      canvas.style.width = width + 'px'
      canvas.style.height = height + 'px'
      draw(pose, ms, crop ? pose : undefined, crop)
      if (canvas.width !== width || canvas.height !== height || gl.isContextLost() || gl.getError())
        throw Error('Invalid frame')
    }
    // Different amounts of sky, architecture and moving leaves in each pose.
    const { pomoneTree: tree } = await import('/src/places/pomone/pomoneSeats.ts')
    // Compare the same angular extent against the original 11.71 m tree.
    const scale = tree.height / 11.71
    const results = []
    for (const [tag, x, z, yaw, pitch] of [
      ['bark', tree.x + 0.22 * scale, tree.z - 1.51 * scale, -73, 59],
      ['low', tree.x + 3.22 * scale, tree.z - 2.81 * scale, -126, 42],
      ['rise', tree.x - 3.78 * scale, tree.z + 2.19 * scale, 37, 44],
      ['under', tree.x - 0.08 * scale, tree.z - 9.31 * scale, 180, 29],
      ['walk', tree.x - 9.78 * scale, tree.z - 8.39 * scale, 131, 22],
      // Turn the whole pass 28° about the nearer standard, clear of the
      // crossed chair. Keep the same radius, aim and lateral offsets.
      ['pomonePots', 25.23, 112.17, 152, 48],
      ['britishPots', -26, -86.9, -90, 5],
      ['portico', -34, 93, -122, 20],
    ]) {
      const w = (yaw * Math.PI) / 180
      const frame = (s, t = 0) => {
        window.capture(
          { x: x + s * Math.cos(w), z: z + s * Math.sin(w), y: 1.72, yaw, pitch },
          1280,
          950,
          t,
        )
        const a = new Uint8Array(1280 * 950 * 4)
        gl.readPixels(0, 0, 1280, 950, gl.RGBA, gl.UNSIGNED_BYTE, a)
        return a
      }
      // The original crops use green in the upper central 1024 × 640.
      // readPixels starts at the bottom. Report percent above 22 levels.
      const pct = (a, b) => {
        let count = 0
        for (let j = 310; j < 950; j++) {
          const end = (1280 * j + 1152) * 4
          for (let i = (1280 * j + 128) * 4 + 1; i < end; i += 4) count += Math.abs(a[i] - b[i]) > 22
        }
        return (100 * count) / (1024 * 640)
      }
      for (const d of [-0.45, 0, 0.45]) {
        const a = frame(d)
        const png = d === 0 ? canvas.toDataURL() : null
        const tick = pct(a, frame(d + 0.0006))
        const travel = pct(a, frame(d + 0.01))
        const windy = frame(d, 3000)
        const wind = pct(windy, frame(d, 3000 + 1000 / 60))
        const again = frame(d, 3000)
        const repeat = frame(d)
        results.push({
          tag,
          d,
          tick,
          travel,
          wind,
          exact: a.every((v, i) => v === repeat[i]) && windy.every((v, i) => v === again[i]),
          png,
        })
      }
    }
    return results
  })
  for (const r of rows) {
    if (r.png) save(r.tag + '.png', r.png)
    delete r.png
  }
  writeFileSync(resolve(dir, 'motion.json'), JSON.stringify(rows, null, 2))

  // Cross the eave from the promenade and retrace the same poses.
  // The clock reverses too. A replay difference reveals state carried
  // between frames. It cannot measure frame pacing or isolate shimmer.
  const cross = await page.evaluate(async () => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    const frames = []
    const delta = []
    const capture = (i) => {
      const x = -55.35 + (i - 12) * 0.14
      const yaw = 3.65 - (i - 12) * 0.6971
      window.capture({ x, y: 1.62, z: 117, yaw, pitch: 33 }, 1260, 810, 3000 + i * 85)
      const pixels = new Uint8Array(410 * 300 * 4)
      gl.readPixels(330, 510, 410, 300, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      return pixels
    }
    for (let i = 0; i <= 24; i++) {
      const current = capture(i)
      if (i) {
        const prev = frames[i - 1]
        let changed = 0
        for (let j = 0; j < current.length; j += 4) {
          if (
            Math.abs(current[j] - prev[j]) > 10 ||
            Math.abs(current[j + 1] - prev[j + 1]) > 10 ||
            Math.abs(current[j + 2] - prev[j + 2]) > 10
          )
            changed++
        }
        delta.push(changed)
      }
      frames.push(current)
    }
    for (let i = 24; i >= 0; i--) {
      const replay = capture(i)
      if (!frames[i].every((v, j) => v === replay[j])) throw Error('Inconsistent eave at step ' + i)
    }
    return delta
  })
  writeFileSync(resolve(dir, 'eave.json'), JSON.stringify(cross))
  // A guard against empty captures and sudden large flips. Includes
  // parallax, light and wind. Reference range ~40-46k of 123k pixels.
  assert.ok(Math.min(...cross) > 20000 && Math.max(...cross) < 61000, 'Eave movement ' + cross)
  console.log('25 exact eave repeats. Changed pixels per step', Math.min(...cross), Math.max(...cross))

  // Pull away from the lower Pomone crown at 10 cm intervals. Keep
  // the aim tied to the same part of the crown if the site changes.
  const retreat = await page.evaluate(async () => {
    const { pomoneTree: tree } = await import('/src/places/pomone/pomoneSeats.ts')
    const gl = document.querySelector('canvas').getContext('webgl2')
    const pixels = new Uint8Array(720 * 360 * 4)
    return Array.from({ length: 131 }, (_, i) => {
      const d = 4 + i / 10,
        s = Math.round(540 / (d - 1))
      const pitch = (Math.atan2(tree.height * 0.497 - 1.62, d) * 180) / Math.PI
      window.capture({ x: tree.x, z: tree.z - d, y: 1.62, yaw: 180, pitch }, 832, 618)
      gl.readPixels(416 - 2 * s, 309 - s, 4 * s, 2 * s, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      const green = [0, 0, 0, 0]
      for (let j = 0; j < 8 * s * s; j++) {
        const k = 4 * j
        if (pixels[k + 1] > pixels[k] && pixels[k + 1] > pixels[k + 2] && pixels[k + 2] < 150)
          green[Number(j >= 4 * s * s) * 2 + Number(j % (4 * s) >= 2 * s)]++
      }
      return {
        d,
        cover: (green.reduce((a, b) => a + b) * 100) / (8 * s * s),
        quarters: green.map((n) => (100 * n) / (2 * s * s)),
      }
    })
  })
  writeFileSync(resolve(dir, 'retreat.json'), JSON.stringify(retreat))

  // This is a colour proxy. Quarter checks keep a local loss from
  // cancelling a gain across the trunk. At 10 cm M54 peaks at 0.57 and
  // 1.58 percentage points, and spans 55.8% to 80.4% overall.
  assert.equal(retreat.length, 131)
  let global = 0,
    local = 0
  for (const [i, { d, cover, quarters }] of retreat.entries()) {
    assert.ok(cover > 52 && cover < 91, `Missing or filled crown at ${d} m (${cover}%)`)
    if (!i) continue
    const last = retreat[i - 1]
    global = Math.max(global, Math.abs(last.cover - cover))
    local = Math.max(local, ...quarters.map((q, j) => Math.abs(q - last.quarters[j])))
    assert.ok(global < 1.2 && local < 2.7, `Crown jump at ${d} m (${global}, ${local} pp)`)
  }
  assert.ok(retreat.at(-1).cover - retreat[0].cover > 12, 'Retreat did not reveal the upper crown')
  console.log(
    'Maximum crown change per 10 cm (pp), whole and quarter',
    global.toFixed(3),
    local.toFixed(3),
  )

  // Keep the study crop and paired JPEG layout used by tools/compare.mjs.
  for (const key of [
    'A45587S-garden',
    'A47102S-entrance',
    'A47102S-dome',
    'A73764X-seine',
    'A45534-standards',
    'A45536-standards',
    'A47152S-standards',
    'A47152S-forecourt',
  ]) {
    const data = await page.evaluate(async (key) => {
      const { matches } = await import('/src/archive/matches.ts')
      const { crops, cropName } = await import('/tools/crops.mjs')
      const [id, , width, height, x, y, w, h] = crops.find(([id, label]) => cropName(id, label) === key)
      const img = new Image()
      img.src = './photos/full/' + id + '.jpg'
      await img.decode()
      const pair = document.createElement('canvas')
      const H = Math.round((900 * h) / w)
      pair.width = 1844
      pair.height = H + 62
      const c = pair.getContext('2d')
      c.fillStyle = '#162f31'
      c.fillRect(0, 0, pair.width, pair.height)
      c.font = '17px system-ui'
      c.fillStyle = '#fff'
      c.fillText(key + ' · 1925', 16, 31)
      c.fillText('Reconstruction · same camera and crop', 928, 31)
      if (img.width !== width || img.height !== height)
        throw Error('Unexpected source dimensions ' + key)
      c.drawImage(img, x, y, w, h, 16, 46, 900, H)
      window.capture(
        matches.find((m) => m.id === id),
        900,
        H,
        0,
        { width, height, x, y, w, h },
      )
      c.drawImage(document.querySelector('canvas'), 928, 46)
      const patch = c.getImageData(928, 46, 900, H).data
      let minimum = 255,
        maximum = 0
      for (let i = 2; i < patch.length; i += 4) {
        minimum = Math.min(minimum, patch[i])
        maximum = Math.max(maximum, patch[i])
      }
      if (maximum - minimum < 100) throw Error('Blank or low contrast ' + key)
      return pair.toDataURL('image/jpeg', 0.97)
    }, key)
    save(key + '.jpg', data)
  }
  assert.deepEqual(errors, [])
  // Per-offset ceilings, in percent. M51 worst values at 0.6 mm, 1 cm, 1/60 s
  // under .283/5.155/.0263, walk .0603/2.079/.0042, portico .103/1.767/.006.
  // Allow ~35–45% on camera deltas and more for the sparse wind sample.
  // These are whole-region change guards, not an isolated measure of shimmer.
  const limits = {
    bark: [1.2, 16, 0.05],
    low: [1.15, 16, 0.065],
    rise: [0.62, 12.5, 0.042],
    under: [0.4, 7, 0.045],
    walk: [0.085, 2.8, 0.008],
    pomonePots: [1.6, 14, 0.04],
    britishPots: [0.2, 4, 0.03],
    portico: [0.15, 2.4, 0.012],
  }
  console.table(
    Object.keys(limits).map((tag) => {
      const r = rows.filter((q) => q.tag === tag)
      const mean = (key) => +(r.reduce((sum, p) => sum + p[key], 0) / r.length).toFixed(4)
      return {
        tag,
        tick: mean('tick'),
        travel: mean('travel'),
        wind: mean('wind'),
        exact: r.every((x) => x.exact),
      }
    }),
  )
  for (const { tag, d, exact, tick, travel, wind } of rows) {
    const [a, b, c] = limits[tag],
      label = tag + ' at ' + d + ' m'
    assert.ok(exact, label + ' changed on return')
    assert.ok(tick > 0 && tick <= a, label + ' at 0.6 mm ' + tick + '%')
    assert.ok(travel > tick && travel <= b, label + ' at 1 cm ' + travel + '%')
    assert.ok(wind > 0 && wind <= c, label + ' in wind ' + wind + '%')
  }
} finally {
  await browser.close()
  await server.close()
}
