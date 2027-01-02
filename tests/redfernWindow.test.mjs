import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { redfernWindow } from '../src/places/bridge/shops/redfernWindow.ts'
import { falls } from '../tools/storefront/stock.mjs'

const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const m = Object.fromEntries(
  ['stone', 'stucco', 'curtain', 'bronze', 'relief'].map((k) => [k, new T.MeshBasicMaterial()]),
)
m.glass = { redfern: { material: new T.MeshBasicMaterial() } }
m.falls = falls
const parts = []
redfernWindow(
  (shape, material, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
    assert.ok(material && Math.min(w, h, d) > 0 && Number.isFinite(c))
    const mesh = new T.Mesh(shape, material)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    mesh.rotation.set(rx, ry, rz)
    mesh.updateMatrixWorld()
    parts.push(mesh)
  },
  m,
  cube,
  plane,
)
const bounds = (p) => new T.Box3().setFromObject(p, true)
const ray = new T.Raycaster()
function hits(x, y) {
  ray.set(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1))
  return ray.intersectObjects(parts, false)
}
test('Redfern · clear flanks and opening, solid hinge carriers to underside of roller header', () => {
  for (const x of [-2.42, -1.32, 0, 1.42, 2.51])
    for (const y of [0.46, 1.41, 2.239, 3.244])
      assert.equal(hits(x, y)[0].object.material, m.glass.redfern.material)
  for (const s of [-1, 1]) {
    const bearer = parts.find(
      (p) => p.material === m.bronze && p.position.x === s * 2.29 && p.scale.y >= 3.39,
    )
    const b = bounds(bearer)
    for (const y of [0.001, 2.24, 3.389])
      for (const dx of [-0.037, 0.037]) assert.ok(b.containsPoint(new T.Vector3(s * 2.29 + dx, y, 0)))
    for (const y of [0.14, 1.62, 3.382]) assert.equal(hits(s * 2.749, y)[0].object.material, m.bronze)
    assert.equal(hits(s * 0.44, 2.32)[0].object.material, m.bronze)
  }
  assert.equal(hits(0.348, 1.18)[0].object.material, m.bronze)
})
test('Redfern · closed curtains behind every light, but for the slit where two nearly meet', () => {
  let slit = 0,
    seen = 0
  for (let x = -2.6; x < 2.61; x += 0.1)
    for (const y of [0.4, 1.32, 2.21, 3.3]) {
      const behind = hits(x, y).find((hit) => hit.point.z < -0.12)
      // The dark board behind, as in tests/closedShops.test.mjs.
      const { material } = behind.object
      assert.ok(material === m.curtain || material === m.stone, `${x} ${y}`)
      seen++
      if (material === m.stone) slit++
    }
  assert.ok(slit < 0.1 * seen, `${slit} of ${seen}`)
})
