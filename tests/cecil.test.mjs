import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { cecil } from '../src/cecil.ts'
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const mat = () => new T.MeshBasicMaterial()
const m = { stone: mat(), ceramic: mat(), bronze: mat(), opal: mat(), secondaryGlass: mat() }
const glass = mat(),
  parts = []
cecil(
  (g, material, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
    assert.ok(material && w > 0 && h > 0 && d > 0)
    const o = new T.Mesh(g, material)
    o.rotation.set(rx, ry, rz)
    o.scale.set(w, h, d)
    o.position.set(x, y, z)
    o.updateMatrixWorld()
    parts.push(o)
  },
  m,
  cube,
  plane,
  glass,
)
const boxes = parts.filter((o) => o.geometry === cube)
const ray = new T.Raycaster()
test('Cécil has two angled signs and only the central window takes the street mirror', () => {
  const windows = parts.filter((o) => o.geometry === plane)
  const names = parts.filter((o) => o.geometry.name === 'les Chaussures Cecil')
  assert.equal(windows.length, 3)
  assert.equal(names.length, 2)
  for (const [i, sign] of names.entries()) {
    const p = windows[i]
    assert.equal(p.material, m.secondaryGlass)
    const normal = p.getWorldDirection(new T.Vector3())
    assert.equal(Math.sign(normal.x), i === 0 ? -1 : 1)
    assert.ok(normal.z > 0.94)
    assert.ok(sign.getWorldDirection(new T.Vector3()).dot(normal) > 0.9999)
    assert.ok(Math.abs(p.position.clone().sub(sign.position).dot(normal) - 0.02) < 1e-5)
  }
  ray.set(new T.Vector3(0.14, 1.9, 1), new T.Vector3(0, 0, -1))
  const [first] = ray.intersectObjects(parts, false)
  assert.equal(first.object.material, glass)
  assert.equal(first.object, windows[2])
})
test('Four displayed shoes have a supported heel and toe behind the vitrine', () => {
  const stock = parts.filter((o) => o.geometry.name === 'East · court shoe')
  assert.equal(stock.length, 4)
  for (const item of stock) {
    const b = new T.Box3().setFromObject(item, true)
    assert.ok(b.min.x > -0.264 && b.max.x < 0.545 && b.max.z < -0.216 && b.min.z > -1.164)
    for (const dx of [-0.16, 0.04]) {
      ray.set(item.localToWorld(new T.Vector3(dx, 0.01, 0)), new T.Vector3(0, -1, 0))
      const [seat] = ray.intersectObjects(boxes, false)
      assert.ok(Math.abs(seat.distance - 0.01) < 0.0001)
    }
  }
})
test('Plate XXI has eight shoe silhouettes including the pump below the case', () => {
  const badges = parts.filter((o) =>
    /^Cécil · (boot|pump|sling-back|court shoe|low pump)$/.test(o.geometry.name),
  )
  assert.equal(badges.length, 8)
  for (const item of badges) {
    const side = item.position.x - 0.14
    if (Math.abs(side) < 0.001) {
      assert.equal(item.geometry.name, 'Cécil · low pump')
      assert.ok(new T.Box3().setFromObject(item, true).max.y < 1.17)
      continue
    }
    const normal = new T.Vector3(side < 0 ? -0.205 / 1.926 : 0.54 / 1.646, 0, 1).normalize()
    assert.ok(Math.abs(item.getWorldDirection(new T.Vector3()).dot(normal)) > 0.9999)
    ray.set(item.position, normal.negate())
    const [wall] = ray.intersectObjects(boxes, false)
    assert.ok(wall.distance < 0.003)
    item.geometry.computeBoundingBox()
    const bounds = item.geometry.boundingBox
    assert.ok(
      bounds.min.z < -wall.distance && bounds.max.z > wall.distance,
      'Appliqué must seat against the panel',
    )
  }
})
