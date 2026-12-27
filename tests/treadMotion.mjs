// Runs from repository root, test the eleven planted treads of the blue boat.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import * as T from 'three'
import { places } from '../src/world/model.ts'
import { matches } from '../src/archive/matches.ts'
import { quayBoat } from '../src/places/quays/quayBoat.ts'
import { flush, group } from '../src/kit/kit.ts'
const blue = places.find((p) => p.kind === 'boat' && p.x > -70)
group(blue.x, 0, blue.z, blue.rot, () => quayBoat(blue))
const points = []
flush(
  {
    add(mesh) {
      if (!(mesh.geometry instanceof T.BoxGeometry)) return
      for (let i = 0; i < mesh.count; i++) {
        const m = new T.Matrix4()
        mesh.getMatrixAt(i, m)
        const s = new T.Vector3().setFromMatrixScale(m)
        if (s.z < 2.65 || s.z > 2.75 || Math.abs(s.x - 0.907) > 0.001 || s.y > 0.06) continue
        for (let a = -3; a <= 3; a++)
          for (let b = -15; b <= 15; b++)
            points.push(new T.Vector3(0.085 * a, 0.5, b * 0.017).applyMatrix4(m).toArray())
      }
    },
  },
  null,
)
assert.equal(points.length, 11 * 7 * 31)
const out = '.test/engine/tread-motion/'
mkdirSync(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 4296, hmr: false, watch: null },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
const report = []
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  await page.route('**/step.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<canvas width="1440" height="900" style="width:1440px;height:900px"></canvas>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'step.html')
  await page.evaluate(async () => {
    const { world } = await import('/src/app/world.ts')
    window.draw = await world(document.querySelector('canvas'), (c) => (window.c = c))
  })
  const rol = matches.find((m) => m.id === '751')
  for (const [name, pose, axis] of [
    ['lateral', { x: -42.25, z: 63.6, y: 0, yaw: 0, pitch: -32 }, 'x'],
    ['back', { x: -42.25, z: 63.6, y: 0, yaw: 0, pitch: -32 }, 'z'],
    ['near', { x: -37.2, z: 60.5, y: -2.1, yaw: -38, pitch: -22 }, 'x'],
    ['rol', rol, 'x'],
  ]) {
    const result = await page.evaluate(
      ({ points, pose, name, axis }) => {
        const canvas = document.querySelector('canvas')
        const dest = document.createElement('canvas')
        dest.width = 1440
        dest.height = 900
        const ctx = dest.getContext('2d', { willReadFrequently: true })
        let image
        function read(t) {
          const v = { ...pose, [axis]: pose[axis] + t * 0.025 }
          window.draw(v, 1500, name === 'rol' ? pose : undefined)
          const c = window.c,
            p = c.position.clone()
          ctx.drawImage(canvas, 0, 0)
          if (t === 0) image = dest.toDataURL('image/jpeg', 0.97).split(',')[1]
          const frame = ctx.getImageData(0, 0, dest.width, dest.height).data
          return points.map((a) => {
            p.fromArray(a).project(c)
            const x = (1 + p.x) * 720 - 0.5,
              y = (1 - p.y) * 450 - 0.5,
              i = Math.floor(x),
              j = Math.floor(y)
            if (i < 0 || j < 0 || i > 1438 || j > 898) return null
            const value = (dx, dy) => {
              const k = 4 * (i + dx + (j + dy) * 1440)
              return 0.2126 * frame[k] + 0.7152 * frame[k + 1] + 0.0722 * frame[k + 2]
            }
            const r = x - i,
              s = y - j
            return (
              (1 - s) * ((1 - r) * value(0, 0) + r * value(1, 0)) +
              s * ((1 - r) * value(0, 1) + r * value(1, 1))
            )
          })
        }
        const rows = Array.from({ length: 17 }, (_, i) => read(i - 8))
        const diffs = []
        for (let i = 1; i < rows.length - 1; i++)
          for (let j = 0; j < points.length; j++) {
            const a = rows[i - 1][j],
              b = rows[i][j],
              d = rows[i + 1][j]
            if ([a, b, d].includes(null)) continue
            diffs.push(Math.abs(b - (a + d) * 0.5))
          }
        diffs.sort((a, b) => a - b)
        const back = read(0)
        const stats = {
          name,
          n: diffs.length,
          mean: diffs.reduce((a, b) => a + b, 0) / diffs.length,
          p95: diffs[Math.floor(diffs.length * 0.95)],
          p99: diffs[Math.floor(diffs.length * 0.99)],
          above12: (100 * diffs.filter((a) => a > 12).length) / diffs.length,
          back: Math.max(...rows[8].map((a, i) => Math.abs(a - back[i]))),
        }
        return { image, stats }
      },
      { points, name, pose, axis },
    )
    assert.ok(result.stats.n > 10000)
    // Distant steps at the Rol angle span only a few pixels. Allow
    // filtered edges and occlusion, but reject a flashing tread plane.
    assert.ok(result.stats.above12 < (name === 'rol' ? 5 : 1), JSON.stringify(result.stats))
    assert.ok(result.stats.back < 1, JSON.stringify(result.stats))
    report.push(result.stats)
    writeFileSync(out + name + '.jpg', Buffer.from(result.image, 'base64'))
  }
  assert.deepEqual(errors, [])

  console.table(report)
  writeFileSync(out + 'translation.json', JSON.stringify(report, null, 2))
} finally {
  await browser.close()
  await server.close()
}
