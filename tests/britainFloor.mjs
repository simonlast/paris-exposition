// Run from the repository root. Freeze the scene clock and compare open
// patches of the landing, away from the chair, stiles and threshold edges.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { britishFrame, britishSite } from '../src/places/britain/metal.ts'
import { walkable } from '../src/world/model.ts'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import * as T from 'three'

const dir = resolve(process.env.QA_DIR || '.test/britain-floor')
mkdirSync(dir, { recursive: true })
const server = await createServer({
  cacheDir: resolve(dir, 'vite'),
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 4281, hmr: false, watch: null },
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
const errors = [],
  results = []
try {
  const page = await browser.newPage({
    viewport: { width: 1056, height: 660 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/floor.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0"><canvas style="width:1056px;height:660px"></canvas></body>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'floor.html')
  await page.evaluate(async () => {
    window.draw = await (await import('/src/app/world.ts')).world(document.querySelector('canvas'))
  })
  // Entrance-local X,Y,Z, relative yaw, pitch, exclusive crop bounds.
  // Only street is a public foot position. The remaining camera probes
  // are 1.62 m above the landing, beyond the pedestrian collision limit.
  for (const [name, x, y, z, yaw, pitch, patch] of [
    ['street', 0, 1.62, 3.1, 0, -4, [480, 352, 624, 371]],
    ['front', 0, 2.62, 1.4, 0, -20, [480, 310, 620, 440]],
    ['door', 0, 2.62, -0.3, 0, -26, [465, 356, 650, 562]],
    ['inner', 0, 2.62, -1.85, 0, -36, [421, 366, 720, 600]],
    ['oblique', 0.36, 2.62, -1.58, -18, -38, [319, 367, 659, 594]],
    ['reverse', 0, 2.62, -3.6, 180, -39, [420, 333, 620, 530]],
  ]) {
    const measures = {}
    for (const [suffix, dx, dz] of [
      ['a', 0, 0],
      ['side', 0.0005, 0],
      ['in', 0, -0.0005],
      ['again', 0, 0],
      ['step', 0, -1.45 / 60],
      ['strafe', 1.45 / 60, 0],
    ]) {
      const world = new T.Vector3(x + dx, y, z + dz).applyMatrix4(britishFrame())
      const pose = { x: world.x, z: world.z, y, yaw: britishSite.rot - 90 + yaw, pitch }
      if (name === 'street') assert.ok(walkable(pose.x, pose.z))
      const { png, p99, large } = await page.evaluate(
        ({ pose, patch, first }) => {
          const c = document.querySelector('canvas')
          window.draw(pose, 0)
          const gl = c.getContext('webgl2')
          if (c.width !== 1056 || c.height !== 660 || gl.getError() !== 0 || gl.isContextLost())
            throw Error('Invalid frame')
          const [x, y, r, b] = patch,
            w = r - x,
            h = b - y
          const pixels = new Uint8Array(w * h * 4)
          gl.readPixels(x, c.height - b, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
          if (first) window.reference = pixels
          const bins = new Uint32Array(256)
          let large = 0,
            sum = 0
          for (let i = 0; i < pixels.length; i += 4) {
            let d = 0
            for (let k = i; k < i + 3; k++) d = Math.max(d, Math.abs(pixels[k] - window.reference[k]))
            sum += pixels[i + 1]
            bins[d]++
            if (d > 20) large++
          }
          let p99 = 0,
            count = bins[0]
          while (count < 0.99 * w * h) count += bins[++p99]
          if (sum < 4 * w * h || sum > 250 * w * h) throw Error('Clipped floor patch')
          return { png: c.toDataURL().split(',')[1], p99, large: large / (w * h) }
        },
        { pose, patch, first: suffix === 'a' },
      )
      writeFileSync(resolve(dir, name + '-' + suffix + '.png'), Buffer.from(png, 'base64'))
      if (suffix !== 'a') measures[suffix] = { p99, large }
    }
    results.push({ name, patch, ...measures })
  }
  writeFileSync(resolve(dir, 'stats.json'), JSON.stringify(results, null, 2))
  console.table(
    results.map(({ name, side, in: inward, again, step, strafe }) => ({
      name,
      side: side.p99,
      inward: inward.p99,
      repeat: again.p99,
      step: step.p99,
      strafe: strafe.p99,
      largePct: 100 * Math.max(side.large, inward.large, again.large, step.large, strafe.large),
    })),
  )
  assert.deepEqual(errors, [])
  for (const { name, side, in: inward, again, step, strafe } of results) {
    assert.ok(again.p99 <= 1 && again.large === 0, name + ' changed on returning to the same pose')
    for (const m of [side, inward])
      assert.ok(m.p99 <= 6 && m.large < 0.001, name + ' unstable on 0.5 mm movement')
    for (const m of [step, strafe])
      assert.ok(m.p99 <= 14 && m.large < 0.005, name + ' unstable over one walking frame')
  }
} finally {
  await browser.close()
  await server.close()
}
