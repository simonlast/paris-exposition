// Run from the project root. A frozen frame should reproduce exactly after
// submillimetre strafing. Also bound the high-frequency tail on the full image.
import { checkPane } from './reflectedPane.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

import * as T from 'three'
import { ObjectBVH, MeshBVH, acceleratedRaycast } from 'three-mesh-bvh'
import { pomone } from '../src/places/pomone/pomone.ts'
import { rad, walkable } from '../src/world/model.ts'

// A nearby grille moves several pixels against its background. Compare
// the same exposed patches of plaster on consecutive frames separately.
const view = { x: 29.55, z: 109.45, yaw: 98, pitch: 12 }
const salons = { x: 40.1, z: 132.5, yaw: -9, pitch: 26 }
const cases = { x: 26.24, z: 109.75, yaw: 134, pitch: 20 }
// Test process only. ObjectBVH uses a temporary Mesh to test each instance.
T.Mesh.prototype.raycast = acceleratedRaycast
function wallPairs(view, panel = false) {
  const scene = new T.Scene()
  pomone(scene, {
    stucco: new T.MeshStandardMaterial(),
    bronze: new T.MeshStandardMaterial(),
    pomonePaint: new T.Texture(),
    glass: {
      pomone: {
        material: new T.ShaderMaterial(),
        street: { map: { value: null }, on: { value: false } },
      },
    },
  })
  scene.updateMatrixWorld()
  scene.traverse(({ geometry: g }) => {
    if (g && !g.boundsTree && g.attributes.position.count > 128)
      g.boundsTree = new MeshBVH(g, { indirect: true })
  })
  const surfaces = new ObjectBVH(scene)
  const ray = new T.Raycaster()
  ray.firstHitOnly = true
  const cameras = Array.from({ length: 10 }, (_, i) => {
    const c = new T.PerspectiveCamera(55, 1280 / 950, 0.12, 2500)
    const z = view.z + 0.15 * i
    assert.ok(walkable(view.x, z))
    c.position.set(view.x, 1.72, z)
    c.rotation.set(view.pitch * rad, -view.yaw * rad, 0, 'YXZ')
    c.updateMatrixWorld()
    return c
  })
  function hit(c, x, y) {
    ray.setFromCamera(new T.Vector2(x / 640 - 1, 1 - y / 475), c)
    const h = surfaces.raycast(ray).sort((a, b) => a.distance - b.distance)[0]
    const a = h?.object.geometry.attributes.cladding
    if (!a || !a.getY(h.instanceId)) return
    const n = h.face.normal
    if (view === salons) {
      const { gardenChart } = h.object.geometry.attributes
      if (!gardenChart?.getZ(h.instanceId)) return
      const matrix = new T.Matrix4()
      h.object.getMatrixAt(h.instanceId, matrix)
      return n.clone().transformDirection(matrix).x > 0.99 ? h : undefined
    }
    // For the panel below a window the last attribute is an offset in
    // metres. Treating it as the outward axis excludes the whole east face.
    if (panel) return a.getZ(h.instanceId) === -4 && n.z > 0.5 ? h : undefined
    if (Math.abs(n.y) > 0.1) return
    // As in the paint shader, wrapped cuts use all vertical faces. The
    // negative channel is a field selector, never a surface direction.
    const z = a.getZ(h.instanceId)
    if (z >= -1 && n.x * z + n.z * a.getW(h.instanceId) < 0) return
    return h
  }
  return cameras.slice(1).map((next, i) => {
    const row = []
    const step = panel ? 14 : 21
    for (let x = 14; x < 1270; x += step)
      for (let y = 16; y < 940; y += step) {
        const h = hit(cameras[i], x, y)
        if (!h) continue
        const v = h.point.clone().project(next)
        const u = 640 * (1 + v.x),
          w = 475 * (1 - v.y)
        if (u < 8 || u > 1272 || w < 8 || w > 942) continue
        function clear(cam, s, t) {
          const sameFace = (x, y) => {
            const q = hit(cam, x, y)
            return q?.instanceId === h.instanceId && q.face.normal.dot(h.face.normal) > 0.99
          }
          // A thin grille can sit between the four outer corner rays.
          // Check each texel contributing to the bilinear sample as well.
          const left = Math.floor(s - 0.5) + 0.5,
            top = Math.floor(t - 0.5) + 0.5
          for (const i of [0, 1])
            for (const j of [0, 1])
              if (!sameFace(s + 8 * i - 4, t + 8 * j - 4) || !sameFace(left + i, top + j)) return false
          return true
        }
        if (clear(cameras[i], x, y) && clear(next, u, w)) row.push([x, y, u, w])
      }
    assert.ok(row.length > (panel ? 145 : 100), 'insufficient surface samples ' + row.length)
    return row
  })
}
const server = await createServer({ server: { host: '127.0.0.1', hmr: false, watch: null } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const page = await browser.newPage({ viewport: { width: 1280, height: 950 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/garden.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0"><canvas style="width:1280px;height:950px"></canvas></body>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'garden.html')
  const samples = await page.evaluate(
    async ({ views }) => {
      const canvas = document.querySelector('canvas')
      const draw = await (await import('/src/app/world.ts')).world(canvas)
      const read = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      read.canvas.width = 1280
      read.canvas.height = 950
      const frame = (view, z) => {
        draw({ ...view, z, y: 1.72 }, 0)
        read.drawImage(canvas, 0, 0)
        return read.getImageData(0, 0, 1280, 950).data
      }
      function luma(a, u, v) {
        const x = Math.floor(u - 0.5),
          y = Math.floor(v - 0.5)
        const t = u - 0.5 - x,
          r = v - 0.5 - y
        const get = (i, j) => a[(j * 1280 + i) * 4 + 1]
        const line = (j) => get(x, j) * (1 - t) + get(x + 1, j) * t
        return line(y) * (1 - r) + line(y + 1) * r
      }
      window.paneTest = { draw, read, luma }
      let prior
      return views.flatMap(({ view, pairs, name }) =>
        Array.from({ length: 10 }, (_, i) => {
          const z = view.z + i * 0.15
          const a = frame(view, z),
            b = frame(view, z + 0.0006),
            c = frame(view, z)
          let delta = 0,
            returned = 0,
            minimum = 255,
            maximum = 0
          for (let j = 1; j < a.length; j += 4) {
            delta += Number(Math.abs(a[j] - b[j]) > 22)
            returned = Math.max(returned, Math.abs(a[j] - c[j]))
            minimum = Math.min(minimum, a[j])
            maximum = Math.max(maximum, a[j])
          }
          let residual = 0
          if (pairs) {
            if (i) {
              const diff = pairs[i - 1]
                .map(([x, y, u, w]) => Math.abs(luma(prior, x, y) - luma(a, u, w)))
                .sort((a, b) => a - b)
              residual = diff[Math.floor(diff.length * 0.99)]
            }
            prior = a
          }
          return {
            z,
            name,
            points: pairs && i ? pairs[i - 1].length : 0,
            residual,
            percent: (400 * delta) / a.length,
            returned,
            range: maximum - minimum,
          }
        }),
      )
    },
    {
      views: [
        { name: 'garden', view: { x: 53.65, z: 135.15, yaw: 65, pitch: -4 } },
        { name: 'entrance', view, pairs: wallPairs(view) },
        { name: 'salons', view: salons, pairs: wallPairs(salons) },
        { name: 'cases', view: cases, pairs: wallPairs(cases, true) },
      ],
    },
  )
  await checkPane(page)
  assert.equal(samples.length, 40)
  assert.deepEqual(errors, [])
  console.table(samples)
  for (const s of samples) {
    assert.ok(s.range > 100, 'blank or low-contrast image')
    assert.ok(s.returned === 0, 'hysteresis at ' + s.z)
    if (s.name === 'entrance') {
      // M63 exposed grille and stair edges peak at .680% on this close
      // route. Hold that bound and check the cladding over a 15 cm step.
      assert.ok(s.percent < 0.68, 'foreground change at ' + s.z)
      assert.ok(s.residual < 12, 'wall texture slipped at ' + s.z)
    } else if (s.name === 'salons') {
      assert.ok(s.percent < 0.3, 'garden wall shimmer at ' + s.z)
      assert.ok(s.residual < 6, 'garden pigment slipped at ' + s.z)
    } else if (s.name === 'cases') {
      // M67 from this new eye peaked at 0.360% on the full frame,
      // which includes the grille. The reprojected panel peaked at 5.09.
      assert.ok(s.percent < 0.38, 'case approach changed at ' + s.z)
      assert.ok(s.residual < 6, 'panel texture slipped at ' + s.z)
    } else assert.ok(s.percent < 0.3, 'unstable pixels at ' + s.z)
  }
} finally {
  await browser.close()
  await server.close()
}
