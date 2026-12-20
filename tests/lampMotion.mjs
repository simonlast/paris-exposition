// One unaltered district, two lamp selectors, no renderer timing work.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import * as T from 'three'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { lampCentres, lampSeat } from '../src/bridgeIron.ts'
import { ordinaryScale } from '../src/bridgeLights.ts'
import { bridgePoint, railOffset } from '../src/bridgeSurvey.ts'
import { flightFloor, groundHeight } from '../src/model.ts'
import { residuals } from './railMetrics.mjs'

const root = '.test/lamp-motion'
const [W, H] = [960, 600],
  f = H / 2 / Math.tan((55 * Math.PI) / 360)
const b = lampCentres[1],
  axis = bridgePoint(-railOffset, b),
  h = lampSeat(b) + 2 * ordinaryScale
const scenes = [
  ['near', 11.5, 0.125, 88, 192],
  ['far', 31.5, 0.25, 40, 72],
].map(([name, d0, dd, w, r]) => {
  const rect = [(W - w) / 2, (H - r) / 2, w, r, 4]
  // View east. Shift the target by 0.7 pixels per step in addition to the dolly.
  const steps = Array.from({ length: 17 }, (_, i) => {
    const d = d0 + dd * i,
      slope = ((i - 8) * 0.7) / f,
      depth = d / Math.hypot(1, slope)
    const x = axis.x - depth,
      z = axis.z + depth * slope,
      y = h - groundHeight(x, z)
    assert.ok(y >= flightFloor(x, z))
    return { d, depth, pose: { x, y, z, yaw: 90, pitch: 0 } }
  })
  // On the vertical plane X=axis.x, u ∝ (Z-camera.z)/depth. Scale
  // about the principal point and translate to reproject into a neighbour.
  function warp(a, b) {
    const m = new T.Matrix4().makeScale(a.depth / b.depth, a.depth / b.depth, 1)
    m.elements[12] = (2 * f * (a.pose.z - b.pose.z)) / (W * b.depth)
    return m.toArray()
  }
  const warps = steps.slice(1, -1).map((a, i) => [warp(a, steps[i]), warp(a, steps[i + 2])])
  return { name, steps, rect, warps }
})

// Verify the analytic alignment against an independent pinhole projection,
// then check that the reused residual statistic detects an injected flash.
for (const {
  rect: [l, t, w, r, pad],
  steps,
  warps,
} of scenes) {
  const cam = new T.PerspectiveCamera(55, W / H, 0.12, 2500)
  cam.rotation.y = -Math.PI / 2
  const frames = steps.map(({ pose }) => {
    cam.position.set(pose.x, h, pose.z)
    cam.updateMatrixWorld()
    const a = new T.Vector3(axis.x, h, axis.z).project(cam)
    const o = new T.Vector3(axis.x, h + 1, axis.z + 1).project(cam).sub(a)
    return Float32Array.from({ length: (w + 2 * pad) * (r + 2 * pad) }, (_, k) => {
      const x = l - pad + (k % (w + 2 * pad)) + 0.5,
        y = t - pad + Math.floor(k / (w + 2 * pad)) + 0.5
      return 120 + 20 * (((2 * x) / W - 1 - a.x) / o.x + (1 - (2 * y) / H - a.y) / o.y)
    })
  })
  const check = () => residuals(frames, warps, [frames[8]], [l, t, w, r, pad], [W, H]).stats
  assert.ok(check().mean < 0.001)
  frames[8] = frames[8].map((n) => n + 32)
  assert.ok(check().tileP99 >= 31)
}
if (process.argv[2] === '--cpu') {
  console.log('Pinhole and pulse checks passed.')
  process.exit(0)
}

async function capture(tag, source) {
  assert.match(tag, /^[a-zA-Z0-9_-]+$/)
  const dir = root + '/' + tag
  mkdirSync(dir, { recursive: true })
  const module = readFileSync(source, 'utf8')
  const sha256 = createHash('sha256').update(module).digest('hex')
  const errors = []
  let loaded = false
  const server = await createServer({
    cacheDir: dir + '/vite',
    logLevel: 'error',
    plugins: [
      {
        name: 'motion-control',
        enforce: 'pre',
        load(id) {
          if (id.endsWith('/src/bridgeLights.ts')) {
            loaded = true
            return module
          }
        },
      },
    ],
    server: { host: '127.0.0.1', port: 4298, strictPort: true, hmr: false, watch: null },
  })
  const page = await browser.newPage({ viewport: { width: 1120, height: 700 }, deviceScaleFactor: 1 })
  try {
    await server.listen()
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300))
    })
    await page.route('**/motion.html', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><link rel="icon" href="data:,"><canvas style="width:960px;height:600px"></canvas>',
      }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'motion.html')
    const result = await page.evaluate(
      async ({ scenes, W, H }) => {
        const { world } = await import('/src/world.ts')
        const { residuals } = await import('/tests/railMetrics.mjs')
        const canvas = document.querySelector('canvas'),
          draw = await world(canvas)
        const sheet = document.createElement('canvas'),
          ctx = sheet.getContext('2d', { willReadFrequently: true })
        const out = []
        for (const { name, rect, steps, warps } of scenes) {
          const [x, y, w, h, p] = rect,
            sw = w + 2 * p,
            sh = h + 2 * p
          sheet.width = sw * steps.length
          sheet.height = sh * 2
          const frames = [[], []],
            rows = []
          for (const pass of [0, 1])
            for (let n = 0; n < steps.length; n++) {
              const i = pass ? steps.length - 1 - n : n
              draw(steps[i].pose, 1500)
              if (canvas.width !== W || canvas.height !== H) throw Error('Unexpected buffer dimensions')
              ctx.drawImage(canvas, x - p, y - p, sw, sh, i * sw, pass * sh, sw, sh)
              const { data } = ctx.getImageData(i * sw, pass * sh, sw, sh)
              const gray = Float32Array.from(
                { length: sw * sh },
                (_, k) => 0.2126 * data[4 * k] + 0.7152 * data[4 * k + 1] + 0.0722 * data[4 * k + 2],
              )
              if (Math.max(...gray) - Math.min(...gray) < 20) throw Error('Empty lamp crop')
              frames[pass][i] = gray
            }
          for (const pass of [0, 1])
            for (let i = 1; i < steps.length - 1; i++) {
              const { stats } = residuals(
                frames[pass].slice(i - 1, i + 2),
                [warps[i - 1]],
                [frames[1 - pass][i]],
                rect,
                [W, H],
              )
              rows.push({ direction: pass ? 'in' : 'out', frame: i, d: steps[i].d, ...stats })
            }
          out.push({ name, rows, png: sheet.toDataURL().split(',')[1] })
        }
        return out
      },
      { scenes, W, H },
    )
    assert.ok(loaded)
    assert.deepEqual(errors, [])
    for (const row of result) {
      writeFileSync(dir + '/' + row.name + '.png', Buffer.from(row.png, 'base64'))
      delete row.png
      for (const dir of ['out', 'in']) {
        const points = row.rows.filter((r) => r.direction === dir)
        const worst = points.reduce((a, b) => (b.tileMean > a.tileMean ? b : a))
        const mean = (key) => +(points.reduce((s, p) => s + p[key], 0) / points.length).toFixed(3)
        report.push({
          tag,
          band: row.name,
          dir,
          peakAt: worst.d,
          peakTile: worst.tileMean,
          meanTile: mean('tileMean'),
          maxHot: Math.max(...points.map((p) => p.over12Pct)),
          meanHot: mean('over12Pct'),
          detail: mean('detail'),
          returnMax: Math.max(...points.map((p) => p.backMax)),
        })
      }
    }
    writeFileSync(
      dir + '/metrics.json',
      JSON.stringify({ source, sha256, axis, h, W, H, scenes, result }, null, 2),
    )
  } finally {
    await page.close()
    await server.close()
  }
}
const browser = await chromium.launch({ channel: 'chrome' })
const report = []
try {
  await capture(process.argv[2] || 'current', process.argv[3] || 'src/bridgeLights.ts')
  console.table(report)
} finally {
  await browser.close()
}
