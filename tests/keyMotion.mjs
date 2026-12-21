// node tests/keyMotion.mjs · west key, fixed light, displayed green channel.
// Probe from a legal flight position over the river at the two walking speeds.
// Synchronous readbacks are for image quality only, outside the pacing tests.
import assert from 'node:assert/strict'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { keyCasting } from '../src/keyCasting.ts'
import { flightFloor, groundHeight } from '../src/model.ts'

const casting = new MeshBVH(keyCasting())
const startX = -20.59 - 2.1
const f = 384 / Math.tan((55 * Math.PI) / 360)
function inspect(frames, step) {
  assert.deepEqual(frames[0], frames.at(-1), 'The same eye did not reproduce')
  let count = 0,
    hot = 0,
    squared = 0,
    detail = 0,
    peak = 0
  const ray = new T.Ray()
  for (let i = 1; i < frames.length - 2; i++) {
    ray.origin.set(startX - step * i, 0.043, 2.18)
    const frame = frames[i]
    let c = 0,
      h = 0
    for (let j = 0; j < 128 * 128; j++) {
      const u = (j % 128) - 63.5,
        v = Math.floor(j / 128) - 63.5
      // East-facing. +Z projects right, GL rows from the bottom. Intersect
      // the actual flutes and rim so the expected motion follows the depth.
      const approx = (Math.hypot(u, v) * (2.1 + i * step)) / f
      if (approx < 0.04 || approx > 0.18) continue
      ray.direction.set(f, v, u).normalize()
      const hit = casting.raycastFirst(ray)
      if (!hit) continue
      const p = hit.point,
        r = Math.hypot(p.y - 0.043, p.z - 2.18)
      if (r < 0.055 || r > 0.15) continue
      const depth = p.x - ray.origin.x
      function sample(sign) {
        const scale = depth / (depth + sign * step)
        const x = 63.5 + u * scale,
          y = 63.5 + v * scale
        assert.ok(x >= 0 && x < 127 && y >= 0 && y < 127)
        const k = Math.floor(y) * 128 + Math.floor(x),
          a = x % 1,
          b = y % 1
        const g = frames[i + sign]
        return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + 128] * (1 - a) + g[k + 129] * a) * b
      }
      const delta = (sample(-1) + sample(1)) / 2 - frame[j]
      squared += delta * delta
      if (Math.abs(delta) > 22) h++
      detail += (Math.abs(frame[j + 1] - frame[j]) + Math.abs(frame[j + 128] - frame[j])) / 2
      c++
    }
    assert.ok(c > 1800, 'Missing the beaded annulus')
    count += c
    hot += h
    peak = Math.max(peak, h / c)
  }
  return {
    rms: Math.sqrt(squared / count),
    hot: (100 * hot) / count,
    peak: 100 * peak,
    detail: detail / count,
  }
}

const server = await createServer({
  cacheDir: '.test/key-motion/vite',
  server: { host: '127.0.0.1', watch: null, hmr: false },
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 768 }, deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 250))
  })
  await page.route('**/key.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><style>body{margin:0}</style><canvas style="display:block;width:900px;height:768px"></canvas>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'key.html')
  await page.evaluate(async () => {
    const { world } = await import('/src/world.ts')
    const cv = document.querySelector('canvas')
    const draw = await world(cv)
    const gl = cv.getContext('webgl2')
    const data = new Uint8Array(128 * 128 * 4)
    window.keySample = (x) => {
      draw({ x, y: 0.043, z: 2.18, pitch: 0, yaw: 90 }, 0)
      if (cv.width !== 900 || cv.height !== 768) throw Error('Unexpected resolution')
      gl.readPixels(386, 320, 128, 128, gl.RGBA, gl.UNSIGNED_BYTE, data)
      if (gl.getError()) throw Error('WebGL error reading the key')
      const green = new Uint8Array(128 * 128)
      for (let i = 0; i < green.length; i++) green[i] = data[i * 4 + 1]
      return btoa(String.fromCharCode(...green))
    }
  })
  for (const [speed, steps, rms, hot, peak] of [
    [1.45, 80, 4.5, 0.65, 1.4],
    [3.6, 32, 7, 2, 3],
  ]) {
    const step = speed / 60
    const xs = Array.from({ length: steps + 1 }, (_, i) => startX - i * step)
    for (const x of xs) assert.ok(groundHeight(x, 2.18) === 0 && flightFloor(x, 2.18) <= 0.043)
    xs.push(xs[0])
    const frames = []
    for (let i = 0; i < xs.length; i += 16)
      frames.push(...(await page.evaluate((part) => part.map(window.keySample), xs.slice(i, i + 16))))
    const s = inspect(
      frames.map((v) => Buffer.from(v, 'base64')),
      step,
    )
    console.log(speed, s)
    // The strong trial flashed, the unembossed control passed temporal
    // limits but lost too much local contrast. Guard both failure modes.
    assert.ok(s.detail > 8.5, 'Lost bead detail')
    assert.ok(s.rms < rms && s.hot < hot && s.peak < peak, 'Unstable bead highlights')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
