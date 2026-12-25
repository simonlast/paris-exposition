// NET_TAG=base node tests/railMotion.mjs
// NET_ROOT=path/to/stage NET_TAG=trial node tests/railMotion.mjs
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { residuals, integrated, fidelity } from './railMetrics.mjs'

const views = [
  {
    // The 4 m inboard span of Délices, clear of posts and the two
    // thicker cords. Compare against bare strands at eight times scale.
    name: 'delices',
    pose: { x: -124.86, z: 67.7, y: -3.5, yaw: -5.71, pitch: -18 },
    patches: [['net', 688, 503, 220, 56]],
  },
  {
    name: 'amours',
    pose: { x: -92, z: 50, y: -5.95, yaw: 180, pitch: 4 },
    patches: [
      ['net', 360, 304, 256, 76],
      ['plants', 492, 402, 240, 80],
      ['trellis', 460, 485, 280, 92],
      ['sill', 464, 674, 280, 100],
      ['wall', 550, 612, 100, 52],
    ],
  },
  {
    name: 'treillage',
    pose: { x: -98, z: 38, y: -5, yaw: 162, pitch: 2 },
    patches: [
      ['net', 500, 456, 372, 32],
      ['trellis', 560, 515, 240, 56],
      ['sill', 590, 572, 340, 36],
      ['jamb', 1306, 556, 40, 36],
    ],
  },
  // Keep the flat pane at identical coordinates relative to Amours.
  // Local berth translation +0.19 m, rotated with the hull into the river.
  // The former world-space patch now includes the bright right jamb.
  {
    name: 'amoursPane',
    pose: {
      x: -98 + 0.19 * Math.sin((5.71 * Math.PI) / 180),
      z: 38 + 0.19 * Math.cos((5.71 * Math.PI) / 180),
      y: -5,
      yaw: 162,
      pitch: 2,
    },
    patches: [['window', 1306, 556, 40, 36]],
  },
  {
    name: 'promenade',
    pose: { x: -87, z: 66, y: -3.7, yaw: 28, pitch: -16 },
    patches: [
      ['net', 726, 322, 160, 32],
      ['foot', 444, 586, 132, 120],
      ['plants', 430, 445, 176, 68],
    ],
  },
]
// The same reprojected micro-movements catch subpixel facets and
// transmission changes. Only rails have a bare-mesh reference.
const lampViews = [
  {
    name: 'glass',
    pose: { x: -23.15, z: 57.55, y: 6.1, yaw: 174, pitch: 0 },
    patches: [
      ['sunburst', 602, 312, 236, 228],
      ['skirt', 632, 570, 168, 92],
      ['socket', 622, 680, 204, 104],
    ],
  },
  {
    name: 'overlap',
    pose: { x: -27.25, z: 56.4, y: 6.3, yaw: 124, pitch: -3 },
    patches: [
      ['small', 625, 471, 160, 160],
      ['finial', 624, 206, 176, 204],
      ['pane', 657, 418, 120, 88],
    ],
  },
  {
    name: 'oblique',
    pose: { x: -24.2, z: 57.55, y: 6.1, yaw: 126, pitch: 0 },
    patches: [
      ['ribs', 802, 248, 172, 196],
      ['bars', 980, 248, 132, 196],
    ],
  },
]
// Close red and yellow hems and an oblique, receding row.
// Use the same homography and screen metrics as the net and glass.
const hems = [
  {
    name: 'oak',
    pose: { x: -95.34, z: 58.805, y: -3.58, yaw: 53.14, pitch: -21 },
    patches: [
      ['red', 462, 134, 484, 96],
      ['fringe', 630, 146, 160, 68],
      ['cloth', 530, 30, 336, 56],
      ['water', 532, 198, 96, 28],
    ],
  },
  {
    name: 'shadow',
    pose: { x: -84.063, z: 58.019, y: -3.58, yaw: -75.35, pitch: -14 },
    patches: [['deck', 435, 527, 224, 120]],
  },
  {
    name: 'yellow',
    pose: { x: -116.727, z: 61.406, y: -3.71, yaw: 50.42, pitch: -22 },
    patches: [['yellow', 452, 6, 444, 52]],
  },
  {
    name: 'aisle',
    pose: { x: -84.063, z: 58.019, y: -3.58, yaw: -75.35, pitch: -14 },
    patches: [['row', 560, 239, 320, 44]],
  },
]
const tag = process.env.NET_TAG || 'current'
assert.match(tag, /^[a-z0-9_-]+$/i)
const out = resolve(process.env.NET_OUT || '.test/rail', tag) + '/'
const root = resolve(process.env.NET_ROOT || '.')
const viewport = { width: 1440, height: 900 }
const run = {
  tag,
  root,
  viewport,
  dpr: 1,
  time: 1500,
  step: 0.4,
  views: [...views, ...lampViews, ...hems],
  rows: [],
  fidelity: [],
  errors: [],
}
mkdirSync(out, { recursive: true })
const server = await createServer({
  root,
  cacheDir: out + 'vite',
  logLevel: 'error',
  // Expose the scene to this test only, so we can draw the original strips
  // in the supersampled pass without introducing a debug mode in the game.
  plugins: [
    {
      name: 'rail-reference',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/app/world.ts'))
          return code.replace('markers?.(camera)', 'markers?.(camera,scene)')
      },
    },
  ],
  server: { host: '127.0.0.1', port: 4281, hmr: false, watch: null },
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' })
  page.on('pageerror', (e) => run.errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) run.errors.push(r.status() + ' ' + r.url())
  })
  page.on('console', (m) => {
    if (
      m.type() === 'error' ||
      /GL_INVALID|WebGL.*(?:error|context lost)|INVALID_(?:VALUE|OPERATION|ENUM)/i.test(m.text())
    )
      run.errors.push(m.text().slice(0, 250))
  })
  await page.addInitScript({
    content: [residuals, integrated, fidelity]
      .map((fn) => 'window.' + fn.name + '=' + fn.toString())
      .join(';'),
  })
  await page.route('**/net.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:1440px;height:900px}</style><canvas></canvas>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'net.html')
  await page.evaluate(async () => {
    const { world } = await import('/src/app/world.ts')
    window.draw = await world(document.querySelector('canvas'), (c, scene) => {
      window.railScene = scene
      window.currentCamera = c
    })
  })
  for (const view of run.views)
    for (const axis of ['yaw', 'pitch']) {
      const { rows, image } = await page.evaluate(sequence, {
        ...view,
        axis,
        time: run.time,
        step: run.step,
      })
      writeFileSync(out + view.name + '-' + axis + '.png', Buffer.from(image, 'base64'))
      run.rows.push(...rows)
      console.table(rows)
    }
  // Do this last so the reference capture cannot affect motion samples.
  for (const { name, pose, patches } of views.filter((v) => v.patches[0][0] === 'net')) {
    const { stats, image } = await page.evaluate(checkReference, {
      pose,
      patch: patches[0],
      time: run.time,
    })
    run.fidelity.push({ name, ...stats })
    writeFileSync(out + name + '-reference.png', Buffer.from(image, 'base64'))
  }
  console.table(run.fidelity)
  assert.deepEqual(run.errors, [], 'Browser errors')
  for (const row of run.rows) {
    assert.equal(row.backPixels, 0, 'Failure to return to pose ' + JSON.stringify(row))
    if (hems.some((v) => v.name === row.name)) {
      assert.ok(row.detail > 0.3 && row.travel > 0.3, 'Blank or static hem ' + JSON.stringify(row))
      // Keep the original unmasked crop and specular water control in the report.
      // Their pitch residuals exceed the fabric limit even with no fringe drawn.
      const unstable = row.tileOver4Pct >= 14 || row.over12Pct >= 14
      if (row.patch === 'red' || row.patch === 'water') {
        if (unstable) console.warn('Water in frame, above cloth threshold', row)
      } else assert.ok(!unstable, 'Hem shimmer ' + JSON.stringify(row))
    }
    if (row.patch === 'net')
      assert.ok(row.detail > 0.3 && row.travel > 0.3, 'Blank or static net ' + JSON.stringify(row))
    if (lampViews.some((v) => v.name === row.name)) {
      const limit = { glass: 2, overlap: 7, oblique: 4 }[row.name]
      assert.ok(
        row.detail > 1 && row.travel > 1,
        'Missing lamp texture or movement ' + JSON.stringify(row),
      )
      assert.ok(row.tileOver4Pct < limit && row.over12Pct < 8, 'Lamp shimmer ' + JSON.stringify(row))
    }
    if (row.patch === 'wall' || row.patch === 'window')
      assert.ok(row.p99 <= 4, 'Control shimmer ' + JSON.stringify(row))
    if (row.patch === 'jamb')
      assert.ok(row.tileOver4Pct < 2 && row.over12Pct < 2, 'Jamb shimmer ' + JSON.stringify(row))
    if (row.patch === 'foot')
      assert.ok(row.tileOver4Pct < 2, 'Rail foot instability ' + JSON.stringify(row))
    if (row.patch === 'net') {
      const limits = { amours: [14, 14], promenade: [6, 2], delices: [6, 2], treillage: [22, 20] }
      const [single, coherent] = limits[row.name]
      assert.ok(row.over12Pct < single && row.tileOver4Pct < coherent, 'Shimmer ' + JSON.stringify(row))
    }
  }
  for (const r of run.fidelity) {
    assert.ok(
      Math.abs(r.bias) < 2.5 &&
        r.contrast > 0.75 &&
        r.contrast < 1.25 &&
        r.correlation > 0.89 &&
        r.mae < (r.name === 'treillage' ? 7.5 : 3.5),
      'Wire coverage lost ' + JSON.stringify(r),
    )
  }
} finally {
  writeFileSync(out + 'report.json', JSON.stringify(run, null, 2) + '\n')
  await browser?.close()
  await server.close()
}

// One world, no compositor resampling, no requestAnimationFrame timing.
// The camera rotates around a fixed eye so its homography is depth independent.
function sequence({ name, pose, axis, patches, time, step }) {
  const canvas = document.querySelector('canvas')
  const gl = canvas.getContext('webgl2')
  function context(w, h) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c.getContext('2d', { willReadFrequently: true })
  }
  const W = 1440,
    H = 900,
    pad = 5
  const width = Math.max(...patches.map((p) => p[3])) + 2 * pad
  const height = Math.max(...patches.map((p) => p[4])) + 2 * pad
  const read = context(width, height)
  const angle = (Math.atan((step * Math.tan((55 * Math.PI) / 360) * 2) / H) * 180) / Math.PI
  function take(n) {
    window.draw({ ...pose, [axis]: pose[axis] + angle * n }, time)
    const c = window.currentCamera
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('WebGL failure')
    if (canvas.width !== W || canvas.height !== H || c.fov !== 55) throw Error('Wrong projection')
    const pv = c.projectionMatrix.clone().multiply(c.matrixWorldInverse)
    const pixels = patches.map(([, x, y, w, h]) => {
      w += 2 * pad
      h += 2 * pad
      read.drawImage(canvas, x - pad, y - pad, w, h, 0, 0, w, h)
      const rgb = read.getImageData(0, 0, w, h)
      const luma = new Float32Array(w * h)
      for (let i = 0; i < w * h; i++)
        luma[i] = 0.2126 * rgb.data[4 * i] + 0.7152 * rgb.data[4 * i + 1] + 0.0722 * rgb.data[4 * i + 2]
      return { luma, rgb }
    })
    return { pv, pixels }
  }
  const start = take(0)
  const frames = Array.from({ length: 9 }, (_, i) => take(i - 4))
  const end = take(0)
  for (const f of [start, end]) if (!f.pv.equals(frames[4].pv)) throw Error('Eye failed to return')
  const warps = frames.slice(1, -1).map(({ pv }, i) => {
    const inv = pv.clone().invert()
    return [frames[i], frames[i + 2]].map((f) => f.pv.clone().multiply(inv).elements)
  })
  // Include every 4px tile intersecting the physical cloth in any of
  // the nine projections. The opaque mesh covers the transparent gaps,
  // and the extra 1px around it covers antialiasing at the outline.
  function clothTiles(x, y, w, h) {
    const mask = context(w / 4, h / 4)
    mask.scale(0.25, 0.25)
    mask.lineWidth = 2
    mask.lineJoin = 'round'
    const point = window.currentCamera.position.clone()
    const instance = window.currentCamera.matrixWorld.clone()
    window.railScene.traverse((mesh) => {
      if (mesh.geometry?.name !== 'Poiret canopy') return
      const {
        index,
        attributes: { position },
      } = mesh.geometry
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, instance)
        instance.premultiply(mesh.matrixWorld)
        for (const { pv } of frames) {
          const m = pv.clone().multiply(instance)
          for (let k = 0; k < index.count; k += 3) {
            mask.beginPath()
            for (let j = k; j < k + 3; j++) {
              point.fromBufferAttribute(position, index.getX(j)).applyMatrix4(m)
              if (Math.abs(point.z) > 1) break
              mask.lineTo(((point.x + 1) * W) / 2 - x, ((1 - point.y) * H) / 2 - y)
              if (j === k + 2) {
                mask.closePath()
                mask.fill()
                mask.stroke()
              }
            }
          }
        }
      }
    })
    return mask.getImageData(0, 0, w / 4, h / 4).data.filter((value, i) => i % 4 === 3)
  }
  const sheet = context(
    width * 4,
    patches.reduce((n, p) => n + p[4] + 26, 0),
  )
  sheet.fillStyle = '#15232a'
  sheet.fillRect(0, 0, sheet.canvas.width, sheet.canvas.height)
  sheet.fillStyle = 'white'
  sheet.font = '13px sans-serif'
  let line = 0
  const cloth = []
  const rows = patches.map(([patch, x, y, w, h], k) => {
    const args = [
      frames.map((f) => f.pixels[k].luma),
      warps,
      [start, end].map((f) => f.pixels[k].luma),
      [x, y, w, h, pad],
      [W, H],
    ]
    const { stats, peaks } = window.residuals(...args)
    if (patch === 'red') {
      const tiles = clothTiles(x, y, w, h)
      const coverage = tiles.filter(Boolean).length / tiles.length
      if (coverage < 0.5 || coverage > 0.95) throw Error('Unexpected canopy coverage: ' + coverage)
      const hem = window.residuals(...args, tiles)
      cloth.push({ name, axis, patch: 'allFabric', coverage, ...hem.stats })
    }
    const heat = sheet.createImageData(w, h)
    for (let p = 0; p < peaks.length; p++) {
      heat.data[4 * p] = heat.data[4 * p + 1] = heat.data[4 * p + 2] = peaks[p] * 4
      heat.data[4 * p + 3] = 255
    }
    sheet.fillText(
      name + ' · ' + axis + ' · ' + patch + '      −1, centre, +1, peak residual ×4',
      3,
      line + 15,
    )
    for (const i of [0, 1, 2])
      sheet.putImageData(frames[i + 3].pixels[k].rgb, i * width - pad, line + 20 - pad, pad, pad, w, h)
    sheet.putImageData(heat, width * 3, line + 20)
    line += 26 + h
    return { name, axis, patch, ...stats }
  })
  return { rows: rows.concat(cloth), image: sheet.canvas.toDataURL().split(',')[1] }
}

// Draw a physical reference with the same eye, shadow setup and walk light.
// Only the projection of this one frame changes. Avoid the archive lens,
// which selects a different sun, exposure, shadow map and clock.
function checkReference({ pose, patch, time }) {
  const [, x, y, w, h] = patch
  const canvas = document.querySelector('canvas')
  const camera = window.currentCamera
  const gl = canvas.getContext('webgl2')
  const scale = w > 300 ? 10 : 8
  const strip = document.createElement('canvas')
  strip.width = 3 * w
  strip.height = h
  const ctx = strip.getContext('2d', { willReadFrequently: true })
  window.draw(pose, time)
  ctx.drawImage(canvas, x, y, w, h, 0, 0, w, h)
  const native = ctx.getImageData(0, 0, w, h)
  const wires = []
  window.railScene.traverse((m) => {
    if (!m.geometry?.hasAttribute('wire')) return
    wires.push([m, m.material])
    // Material.clone omits shader hooks. Keep colour, roughness, normal
    // and world geometry, then draw an opaque physical-width ribbon.
    m.material = m.material.clone()
    m.material.transparent = false
    m.material.depthWrite = true
  })
  if (!wires.length) throw Error('No physical wire strips for supersampling')
  const size = canvas.style.cssText
  const large = document.createElement('canvas')
  large.width = w * scale
  large.height = h * scale
  canvas.style.width = large.width + 'px'
  canvas.style.height = large.height + 'px'
  camera.updateProjectionMatrix = () => {
    delete camera.updateProjectionMatrix
    camera.setViewOffset(1440 * scale, 900 * scale, x * scale, y * scale, large.width, large.height)
  }
  window.draw(pose, time)
  if (
    canvas.width !== large.width ||
    canvas.height !== large.height ||
    !camera.view?.enabled ||
    gl.isContextLost() ||
    gl.getError() !== gl.NO_ERROR
  )
    throw Error('Supersampling failed')
  const read = large.getContext('2d')
  read.drawImage(canvas, 0, 0)
  const high = read.getImageData(0, 0, large.width, large.height)
  for (const [mesh, original] of wires) {
    mesh.material.dispose()
    mesh.material = original
  }
  camera.clearViewOffset()
  canvas.style.cssText = size
  const truth = window.integrated(high.data, w, h, scale)
  ctx.putImageData(new ImageData(truth, w, h), w, 0)
  const errors = ctx.createImageData(w, h)
  for (let i = 0; i < truth.length; i++)
    errors.data[i] = i % 4 === 3 ? 255 : 4 * Math.abs(truth[i] - native.data[i])
  ctx.putImageData(errors, 2 * w, 0)
  return {
    stats: { scale, ...window.fidelity(native.data, truth, w, h) },
    image: strip.toDataURL().split(',')[1],
  }
}
