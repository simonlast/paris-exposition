// node tests/flicker.mjs [folder] • does the picture hold still on the way up,
// and on a walk towards a lawn? ONLY=walk draws the walk alone.
// Draws three frames a hair apart at each height. A steady scene changes evenly
// from one to the next. Surfaces that fight for the same depth, or parts that
// switch, change and change back, which shows as a large second difference.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const root = process.argv[2] ?? process.cwd()
const out = process.env.QA_DIR || '.test/flicker'
mkdirSync(out, { recursive: true })
const server = await createServer({
  root,
  server: { host: '127.0.0.1', hmr: false, watch: null, fs: { strict: false } },
  optimizeDeps: { exclude: ['three'] },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 720, height: 450 } })
  page.setDefaultTimeout(300000)
  await page.route('**/flicker.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0"><canvas id="view" style="width:100vw;height:100vh;display:block"></canvas>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'flicker.html')
  await page.evaluate(async () => {
    const { world } = await import('/src/world.ts')
    const { climb, tilt } = await import('/src/flight.ts')
    const canvas = document.getElementById('view')
    const draw = await world(canvas)
    const gl = canvas.getContext('webgl2')
    const grab = (v) => {
      draw(v, 0)
      const w = canvas.width,
        h = canvas.height,
        data = new Uint8Array(4 * w * h),
        grey = new Float32Array(w * h)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
      for (let i = 0; i < grey.length; i++)
        grey[i] = 0.21 * data[4 * i] + 0.72 * data[4 * i + 1] + 0.07 * data[4 * i + 2]
      return grey
    }
    window.rise = (start, y, step) =>
      probe([y - step, y, y + step].map((h) => ({ ...start, y: h, pitch: tilt(h) })))
    // Eyes on one spot of the lawn, walking straight at it.
    window.walk = ({ from, to }, away, step) => {
      const [x, z] = [from[0] - to[0], from[1] - to[1]].map((d, _, all) => d / Math.hypot(...all))
      const pitch = (-Math.atan2(1.37, away) * 180) / Math.PI
      const yaw = (Math.atan2(-x, z) * 180) / Math.PI
      return probe(
        [away - step, away, away + step].map((d) => ({
          x: to[0] + x * d,
          z: to[1] + z * d,
          y: 1.62,
          yaw,
          pitch,
        })),
      )
    }
    // On foot through a room, looking a little down at the floor.
    window.stroll = ({ x, z, yaw, pitch }) =>
      probe(
        [-1, 0, 1].map((k) => {
          const a = (yaw * Math.PI) / 180
          return { x: x + Math.sin(a) * k * 0.004, y: 1.7, z: z - Math.cos(a) * k * 0.004, yaw, pitch }
        }),
      )
    // On foot, from `far` metres off, looking at a point and closing in on it.
    window.approach = ({ x, y, z, bearing, wide, tall }, far, round = false) => {
      // Only the object counts. The trees around it have edges of their own.
      const metre = canvas.height / 2 / Math.tan((55 * Math.PI) / 360) / Math.hypot(far, y - 1.7)
      const inside = (px, py) => Math.abs(px) < (wide / 2) * metre && Math.abs(py) < (tall / 2) * metre
      return probe(
        [-1, 0, 1].map((k) => {
          // Closing in, or walking round with the eyes on it.
          const d = far * (1 + (round ? 0 : k * 0.0005)),
            turn = bearing + (round ? k * 0.03 : 0),
            a = (turn * Math.PI) / 180
          return {
            x: x + Math.sin(a) * d,
            y: 1.7,
            z: z - Math.cos(a) * d,
            yaw: turn + 180,
            pitch: (Math.atan2(y - 1.7, far) * 180) / Math.PI,
          }
        }),
        inside,
      )
    }
    const probe = (views, inside = () => true) => {
      grab(views[0])
      const [a, b, c] = views.map(grab)
      let sum = 0,
        jumps = 0,
        count = 0
      // The frame, darkened, with every restless pixel in red.
      const { width: w, height: h } = canvas
      const picture = new ImageData(w, h)
      for (let i = 0; i < a.length; i++) {
        const px = (i % w) - w / 2,
          py = Math.floor(i / w) - h / 2
        const counted = inside(px, py)
        const d = counted ? Math.abs(a[i] - 2 * b[i] + c[i]) : 0
        sum += d
        count += +counted
        const k = 4 * ((h - 1 - Math.floor(i / w)) * w + (i % w))
        picture.data.fill(b[i] * 0.6, k, k + 3)
        picture.data[k + 3] = 255
        if (d > 40) {
          jumps++
          picture.data[k] = 255
        }
      }
      const plain = new OffscreenCanvas(w, h)
      plain.getContext('2d').putImageData(picture, 0, 0)
      const copy = document.createElement('canvas')
      copy.width = w
      copy.height = h
      copy.getContext('2d').drawImage(plain, 0, 0)
      return {
        mean: sum / count,
        jumps: (100 * jumps) / count,
        picture: copy.toDataURL('image/png'),
      }
    }
  })
  const starts = {
    gate: { x: 0.4, z: -220, yaw: 180 },
    garden: { x: 0, z: 300, yaw: 0 },
  }
  const rows = []
  const keep = (name, y, { picture, ...row }) => {
    writeFileSync(`${out}/${name}-${y}.png`, Buffer.from(picture.split(',')[1], 'base64'))
    rows.push({ name, y, ...row })
    console.log(name, y, 'mean', row.mean.toFixed(3), 'jumps', row.jumps.toFixed(3) + '%')
  }
  // Whole plots of grass once changed together at 9 m, and thin blades sparkled.
  const lawn = { from: [2, 125], to: [-14.6, 172.4] }
  for (const away of [30, 16, 11, 9.5, 9, 8, 6, 4.5])
    keep('lawn', away, await page.evaluate(([l, d]) => window.walk(l, d, 0.006), [lawn, away]))
  for (const [name, start] of Object.entries(process.env.ONLY === 'walk' ? {} : starts))
    for (const y of [6, 16, 30, 60, 90, 130, 200, 300, 430, 600]) {
      // About a tenth of a pixel of movement near the middle of the view.
      const row = await page.evaluate(([s, y, d]) => window.rise(s, y, d), [start, y, y * 0.0004])
      keep(name, y, row)
    }
  // Leaded glass, iron ribs and zinc of the Polish lantern, from either side.
  const lantern = { x: 201.9, y: 14, z: -121.5, wide: 8.4, tall: 13 }
  for (const [name, bearing, distances, round] of [
    ['poland-east', 75, [20, 32, 39]],
    ['poland-west', -95, [18, 25, 31]],
    ['poland-round', 75, [20, 32, 39], true],
    ['poland-round', -95, [18, 31], true],
  ])
    for (const far of distances) {
      const row = await page.evaluate(
        ([p, d, r]) => window.approach(p, d, r),
        [{ ...lantern, bearing }, far, round],
      )
      keep(name + bearing, far, row)
    }
  // The painted hall below the lantern, whose floor once lay in two sheets.
  for (const [name, view] of Object.entries({
    'hall-in': { x: 197.5, z: -121.1, yaw: 95, pitch: -18 },
    'hall-out': { x: 205.5, z: -121.9, yaw: -85, pitch: -18 },
    'hall-aisle': { x: 202, z: -118.4, yaw: 30, pitch: -22 },
  })) {
    keep(name, 1.7, await page.evaluate((v) => window.stroll(v), view))
  }
  writeFileSync(out + '/report.json', JSON.stringify(rows, null, 1))
  if (process.argv[2]) process.exit(0)
  const onLawn = (away) => rows.find((r) => r.name === 'lawn' && r.y === away)
  assert.ok(
    onLawn(9).mean < 1.05 * onLawn(9.5).mean,
    'the grass changes all at once between 9.5 and 9 m',
  )
  assert.ok(onLawn(9).jumps < 9, `the lawn sparkles over ${onLawn(9).jumps}% at 9 m`)
  for (const r of rows)
    if (r.name !== 'lawn')
      assert.ok(
        r.jumps < (r.name.startsWith('poland') ? 1.65 : 0.8),
        `${r.name} at ${r.y} m flickers over ${r.jumps}%`,
      )
} finally {
  await browser.close()
  await server.close()
}
