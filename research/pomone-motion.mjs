// Deterministic sideways pass across the glass, coping or arcade. Run from the
// checkout root, then repeat the same metric on any saved capture folder.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { strict as assert } from 'node:assert'
import { PNG } from 'pngjs'
import * as T from 'three'
import { places, groundHeight, rad } from '../src/world/model.ts'

const [folder, ...flags] = process.argv.slice(2)
assert(
  folder &&
    flags.every((f) => ['--measure', '--arcade', '--coping'].includes(f)) &&
    !(flags.includes('--arcade') && flags.includes('--coping')),
  'node research/pomone-motion.mjs output-directory [--measure] [--arcade | --coping]',
)
const arcade = flags.includes('--arcade')
const coping = flags.includes('--coping')
const anchors = coping
  ? [
      [30.43, 102.33, 131.69, 4.82],
      [30.9583, 101.7983, 135, 4.82],
      [31.49, 101.27, 138.31, 4.82],
    ]
  : arcade
    ? [
        [49.3, 117.485, 90, 32.6],
        [49.3, 117.885, 90, 32.6],
        [49.3, 118.285, 90, 32.6],
      ]
    : [
        [8.614, 95.717, 119.32, 13.64],
        [10.735, 93.596, 126.03, 13.98],
        [12.613, 91.718, 132.19, 14.13],
      ]
const views = Array.from({ length: 21 }, (_, i) => {
  const j = Math.min(1, Math.floor(i / 10))
  const [x, z, yaw, pitch] = anchors[j].map((a, n) => a + (anchors[j + 1][n] - a) * (i / 10 - j))
  return { x, z, yaw, pitch, y: coping ? 10.8 : 1.62 }
})
const viewport = { width: 1600, height: 1024 }
const crop = { x: 470, y: 330, width: 660, height: 350 }

async function capture(folder) {
  mkdirSync(folder, { recursive: true })
  const server = await createServer({ server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' })
  let browser
  try {
    await server.listen()
    browser = await chromium.launch({ channel: 'chrome' })
    const page = await browser.newPage({ viewport })
    const errors = []
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('**/passage.html', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas>',
      }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'passage.html')
    await page.evaluate(async () => {
      const { world } = await import('/src/app/world.ts')
      window.draw = await world(document.querySelector('canvas'))
    })
    for (const [i, view] of views.entries()) {
      const bytes = await page.evaluate(
        ({ view, crop }) => {
          window.draw(view, 0)
          const c = document.createElement('canvas')
          const { x, y, width, height } = crop
          c.width = width
          c.height = height
          c.getContext('2d').drawImage(
            document.querySelector('canvas'),
            x,
            y,
            width,
            height,
            0,
            0,
            width,
            height,
          )
          return c.toDataURL().split(',')[1]
        },
        { view, crop },
      )
      assert.deepEqual(errors, [])
      writeFileSync(join(folder, i + '.png'), Buffer.from(bytes, 'base64'))
    }
  } finally {
    await browser?.close()
    await server.close()
  }
}

// Luminance sampled at one projected location, with half-integer pixel centres.
function sample(frame, u, v) {
  const x = u - 0.5,
    y = v - 0.5,
    i = Math.floor(x),
    j = Math.floor(y)
  const Y = (a, b) => {
    const k = 4 * (a + frame.width * b)
    return Math.round(frame.data[k] * 0.299 + frame.data[k + 1] * 0.587 + frame.data[k + 2] * 0.114)
  }
  const row = (b) => T.MathUtils.lerp(Y(i, b), Y(i + 1, b), x - i)
  return T.MathUtils.lerp(row(j), row(j + 1), y - j)
}

function measure(folder) {
  const site = places.find((p) => p.kind === 'pomone')
  const camera = new T.PerspectiveCamera(55, viewport.width / viewport.height, 0.12, 1000)
  const point = new T.Vector3()
  const plane = []
  if (coping) {
    // Follow the inner part of the 57 mm shadow under the flat lip.
    // Stay clear of both penumbrae and avoid switching ribs while moving.
    for (let row = 0; row < 6; row++)
      for (let col = 0; col < 400; col++) {
        const u = col * 0.01 - 2
        plane.push(
          new T.Vector3(
            site.x - (u + 5.18) * Math.SQRT1_2,
            12.2 - 0.016 - row * 0.005,
            site.z + (u - 5.18) * Math.SQRT1_2,
          ),
        )
      }
  } else if (arcade) {
    // Reproject the trellis backing. Raised scrolls break this plane so
    // some residual parallax is expected at the tie and bead silhouettes.
    for (let row = 0; row < 96; row++)
      for (let col = 0; col < 294; col++)
        plane.push(new T.Vector3(56.8 - 1.3 * 0.336, 5.2 + 0.02 * row, 114.944 + 0.02 * col))
  } else
    for (let row = 104; row <= 205; row++)
      for (let col = 0; col < 256; col++) {
        const u = col * 0.02 - 2.56
        plane.push(
          new T.Vector3(
            site.x - (u + 7.034) * Math.SQRT1_2,
            4.34 + row * 0.02,
            site.z + (u - 7.034) * Math.SQRT1_2,
          ),
        )
      }
  const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length
  const means = [],
    steps = [],
    residuals = []
  let last, previous
  for (const [k, view] of views.entries()) {
    const frame = PNG.sync.read(readFileSync(join(folder, k + '.png')))
    assert.equal(frame.width, crop.width)
    assert.equal(frame.height, crop.height)
    camera.position.set(view.x, view.y + groundHeight(view.x, view.z), view.z)
    camera.rotation.set(view.pitch * rad, -view.yaw * rad, 0, 'YXZ')
    camera.updateMatrixWorld()
    const step = [],
      residual = []
    const chart = plane.map((p, i) => {
      point.copy(p).project(camera)
      const u = (point.x + 1) * viewport.width * 0.5 - crop.x,
        v = (1 - point.y) * viewport.height * 0.5 - crop.y
      if (u <= 6 || v <= 6 || u >= crop.width - 6 || v >= crop.height - 6) return NaN
      const value = sample(frame, u, v)
      if (Number.isFinite(last?.[i])) {
        step.push(Math.abs(value - last[i]))
        if (Number.isFinite(previous?.[i]))
          residual.push(Math.abs(last[i] - (previous[i] + value) * 0.5))
      }
      return value
    })
    const visible = chart.filter(Number.isFinite)
    assert(
      visible.length > plane.length * 0.25 && avg(visible) > 10,
      'Underexposed or empty sample at ' + k,
    )
    means.push(avg(visible))
    if (k) steps.push(avg(step))
    if (k > 1) residuals.push(avg(residual))
    previous = last
    last = chart
  }
  const summary = {
    frames: means.length,
    meanMin: Math.min(...means),
    meanMax: Math.max(...means),
    meanStepMax: Math.max(...means.slice(1).map((a, i) => Math.abs(a - means[i]))),
    average: avg(steps),
    peak: Math.max(...steps),
    residual: avg(residuals),
    residualPeak: Math.max(...residuals),
  }
  assert(Object.values(summary).every(Number.isFinite))
  console.log(JSON.stringify(summary))
}

if (!flags.includes('--measure')) await capture(resolve(folder))
measure(resolve(folder))
