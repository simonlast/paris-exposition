// Run from the repo root. An isolated frozen-water convergence diagnostic.
// Read native pixels before replaying only the river on a small sub-frame.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

import { residuals, fidelity } from './railMetrics.mjs'
const out = resolve(process.env.QA_DIR || '.test/river-integration')
mkdirSync(out, { recursive: true })
const viewport = { width: 1440, height: 900 }
const setup = {
  viewport,
  pose: { x: -95.34, z: 58.805, y: -3.58, yaw: 53.14, pitch: -21 },
  rect: [568, 206, 24, 12, 4],
  time: 1500,
  scales: [1, 8, 16, 32],
}
const server = await createServer({
  root: resolve(process.env.NET_ROOT || '.'),
  cacheDir: out + '/vite',
  logLevel: 'error',
  server: { host: '127.0.0.1', hmr: false, watch: null },
  plugins: [
    {
      name: 'water-control',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/app/world.ts')) return
        assert.ok(code.includes('return draw'))
        return code.replace('return draw', 'return Object.assign(draw, {camera, renderer, water, T})')
      },
    },
  ],
})
const errors = []
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/water-control.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><link rel="icon" href="data:,"><canvas style="width:1440px;height:900px"></canvas>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'water-control.html')
  const { frames, warps } = await page.evaluate(capture, setup)
  const rows = measure(frames, warps)
  console.table(rows)
  writeFileSync(out + '/report.json', JSON.stringify({ ...setup, rows, errors }, null, 2) + '\n')
  assert.deepEqual(errors, [])
  assert.ok(
    rows.every((row) => row.backPixels === 0),
    'Frozen pose did not repeat',
  )
  assert.ok(
    rows[1].vsNative < 1.5,
    'Isolated river differs from the native view. Check occlusion and exposure.',
  )
  assert.ok(
    rows[3].mae < rows[2].mae && rows[3].correlation > 0.95,
    'Check convergence before judging visual changes',
  )
} finally {
  await browser?.close()
  await server.close()
}

// Lower motion error alone can reward a featureless surface. Compare the
// gradients and brightness of every phase with the densest integration.
function measure(frames, warps) {
  const [, , w, h, pad] = setup.rect
  const [start, ...phases] = frames,
    end = phases.pop()
  const stride = w + 2 * pad
  const luma = (a) =>
    Float32Array.from(
      { length: a.length / 4 },
      (_, i) => 0.2126 * a[i * 4] + 0.7152 * a[i * 4 + 1] + 0.0722 * a[i * 4 + 2],
    )
  const crop = (a) =>
    Uint8Array.from(
      { length: 4 * w * h },
      (_, i) => a[4 * ((pad + Math.floor(i / (4 * w))) * stride + pad) + (i % (4 * w))],
    )
  return ['native', ...setup.scales].map((scale, i) => {
    const { stats } = residuals(
      phases.map((p) => luma(p[i])),
      warps,
      [luma(start[i]), luma(end[i])],
      setup.rect,
      [setup.viewport.width, setup.viewport.height],
    )
    const mean = {}
    for (const p of phases) {
      const a = crop(p[i]),
        metrics = fidelity(a, crop(p.at(-1)), w, h)
      metrics.vsNative = fidelity(a, crop(p[0]), w, h).mae
      for (const [key, value] of Object.entries(metrics))
        mean[key] = (mean[key] || 0) + value / phases.length
    }
    for (const key in mean) mean[key] = +mean[key].toFixed(4)
    return { scale, ...stats, ...mean }
  })
}

async function capture({ pose, rect, viewport, time, scales }) {
  const { world } = await import('/src/app/world.ts')
  const canvas = document.querySelector('canvas')
  const draw = await world(canvas)
  const { camera, renderer, water, T } = draw
  const gl = canvas.getContext('webgl2')
  if (!gl.getExtension('EXT_color_buffer_float')) throw Error('Float radiance target required')
  const [x, y, w, h, pad] = rect,
    pw = w + 2 * pad,
    ph = h + 2 * pad
  const { width: W, height: H } = viewport
  const scene = new T.Scene(),
    crop = camera.clone()
  scene.add(water.clone())
  const target = scales.map(
    (s) => new T.WebGLRenderTarget(pw * s, ph * s, { type: T.FloatType, depthBuffer: false }),
  )
  const floats = new Float32Array(4 * pw * ph * scales.at(-1) ** 2)
  // Match the display curve in contact.ts after integrating linear HDR.
  function display(v) {
    const c = 0.46 * Math.min(1, v) + (0.54 * v * (v + 0.072)) / (v * (v + 0.09) + 0.182)
    return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055))
  }
  function integrate(s, i) {
    renderer.setRenderTarget(target[i])
    renderer.render(scene, crop)
    renderer.readRenderTargetPixels(target[i], 0, 0, pw * s, ph * s, floats)
    renderer.setRenderTarget(null)
    return Array.from({ length: 4 * pw * ph }, (_, k) => {
      const c = k % 4,
        row = ph - 1 - Math.floor(k / (4 * pw)),
        col = (k >> 2) % pw
      if (c === 3) return 255
      let sum = 0
      for (let j = 0; j < s; j++)
        for (let u = 0; u < s; u++) sum += floats[4 * ((s * row + j) * pw * s + s * col + u) + c]
      if (!Number.isFinite(sum)) throw Error('Invalid radiance')
      return Math.min(255, Math.max(0, display(sum / (s * s))))
    })
  }
  const pv = []
  function take(n) {
    const step = (Math.atan((0.4 * Math.tan((55 * Math.PI) / 360)) / (H * 0.5)) * 180) / Math.PI
    draw({ ...pose, pitch: pose.pitch + n * step }, time)
    if (camera.fov !== 55 || canvas.width !== W || canvas.height !== H) throw Error('Wrong projection')
    const bytes = new Uint8Array(4 * pw * ph)
    gl.readPixels(x - pad, H - y - h - pad, pw, ph, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
    const native = Array.from(
      bytes,
      (_, k) => bytes[4 * pw * (ph - 1 - Math.floor(k / (4 * pw))) + (k % (4 * pw))],
    )
    pv.push(camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse))
    // Preserve the original mirror and all uniforms for each phase.
    crop.copy(camera)
    crop.setViewOffset(W, H, x - pad, y - pad, pw, ph)
    const data = [native, ...scales.map(integrate)]
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('WebGL error')
    return data
  }
  const frames = [0, -4, -3, -2, -1, 0, 1, 2, 3, 4, 0].map(take)
  if (!pv[0].equals(pv[5]) || !pv[5].equals(pv[10])) throw Error('Eye did not return')
  const warps = pv
    .slice(2, -2)
    .map((p, i) => [i + 1, i + 3].map((j) => pv[j].clone().multiply(p.clone().invert()).elements))
  return { frames, warps }
}
