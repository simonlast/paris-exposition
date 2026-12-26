import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { jungmann } from '../src/places/bridge/shops/jungmann.ts'

const parts = []
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const m = Object.fromEntries(['stone', 'bronze', 'ceramic'].map((k) => [k, new T.MeshBasicMaterial()]))
m.glass = { jungmann: { material: new T.MeshBasicMaterial() } }
jungmann(
  (shape, material, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
    assert.ok(material && Math.min(w, h, d) > 0 && Number.isFinite(c))
    const mesh = new T.Mesh(shape, material)
    mesh.position.set(x, y, z)
    mesh.rotation.set(rx, ry, rz)
    mesh.scale.set(w, h, d)
    mesh.updateMatrixWorld()
    parts.push(mesh)
  },
  m,
  cube,
  plane,
)
const ray = new T.Raycaster()
function street(x, y, objects = parts) {
  ray.set(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1))
  return ray.intersectObjects(objects, false)
}
const bounds = (o) => new T.Box3().setFromObject(o, true)
const solid = parts.filter((o) => o.geometry !== plane)

test('III IX · cut fascia, inset counters, small ET and raised ie all read from outside', () => {
  const letter = parts.find((p) => p.geometry.name === 'JUNGMANN ET Cie')
  const at = (x, y) => street(x, y)[0].object
  for (const x of [
    -1.313, -1.266, -1.133, -1.001, -0.877, -0.716, -0.587, -0.451, -0.303, -0.222, -0.131,
  ]) {
    assert.equal(at(x, 3.891), letter, x.toString())
  }
  for (const x of [-0.016, 0.014]) {
    assert.equal(at(x, 3.984), letter)
    assert.notEqual(at(x, 3.866), letter)
  }
  assert.notEqual(at(-0.678, 3.946), letter)
  assert.equal(at(-0.678, 3.9), letter)
  for (const x of [-1.225, -0.948, -0.32, -0.11, 0.421, 0.951]) assert.notEqual(at(x, 3.967), letter)
  for (const x of [0.5, 0.87, 1.36]) assert.equal(at(x, 3.55).material, m.ceramic)
})

test('III IX · tall glazed cases, divided fan and pinched middle light above and below the pull', () => {
  assert.equal(parts.filter((o) => o.geometry === plane).length, 4)
  const cx = -0.037
  for (const [x, y] of [
    [-0.825, 3.018],
    [-1.305, 0.729],
    [0.684, 0.651],
    [1.3, 2.325],
    [cx, 3.44],
    [cx, 0.421],
    [cx, 2.611],
    [cx + 0.281, 0.587],
    [cx - 0.251, 2.449],
  ]) {
    assert.equal(street(x, y)[0].object.material, m.glass.jungmann.material, [x, y].join(','))
  }
  assert.equal(street(cx + 0.092, 3.343)[0].object.geometry.name, 'Jungmann · fan')
  assert.equal(street(cx, 1.493)[0].object.material, m.bronze)
  for (const s of [-1, 1])
    for (const y of [0.385, 0.993, 1.894, 2.418]) {
      const x = cx + s * (0.345 - (0.253 * Math.abs(y - 1.462)) / 1.245)
      assert.equal(street(x, y)[0].object.material, m.bronze)
      assert.equal(street(x - 0.066 * s, y)[0].object.material, m.glass.jungmann.material)
    }
})

test('Two hanging forms sit on separate stands with unbroken case linings behind glass', () => {
  const forms = parts.filter((o) => o.geometry.name === 'Jungmann · mantle')
  assert.equal(forms.length, 2)
  for (const o of forms) {
    const { x, y, z } = o.position
    const b = bounds(o)
    assert.ok(b.max.z < -0.04 && b.min.z > -1.42)
    assert.ok(x < 0 ? b.min.x > -1.415 && b.max.x < -0.475 : b.min.x > 0.403 && b.max.x < 1.418)
    ray.set(new T.Vector3(x, y + 0.01, z), new T.Vector3(0, -1, 0))
    const mount = ray.intersectObjects(
      parts.filter((o) => o.geometry === cube),
      false,
    )[0]
    assert.ok(mount && mount.distance < 0.01)
    assert.equal(street(x, 1.85, solid)[0].object, o)
    assert.equal(street(x, 2.14)[0].object.geometry, plane)
  }
  for (const x of [-0.948, -0.022, 0.89])
    assert.equal(street(x, 2.806, solid)[0].object.geometry.name, 'Jungmann · lining')
  for (const s of [-1, 1]) {
    const hits = street(-0.037 + 0.328 * s, 1.493 + s * 0.192, solid)
    for (let i = 0; i < 2; i++) {
      const a = bounds(hits[i].object),
        b = bounds(hits[i + 1].object)
      assert.ok(a.intersectsBox(b))
    }
  }
})
test('West return · geometric budget, dimensions and normals', () => {
  let bytes = parts.length * 76
  for (const g of new Set(parts.map((o) => o.geometry))) {
    bytes +=
      g.index.array.byteLength + Object.values(g.attributes).reduce((s, v) => s + v.array.byteLength, 0)
    const n = g.attributes.normal
    for (let i = 0; i < n.count; i++)
      assert.ok(new T.Vector3().fromBufferAttribute(n, i).length() > 0.999, g.name)
  }
  assert.ok(bytes <= 83000, bytes.toString())
  const envelope = new T.Box3(new T.Vector3(-1.48, -0.021, -1.561), new T.Vector3(1.48, 4.116, 0.145))
  for (const o of parts) assert.ok(envelope.containsBox(bounds(o)), o.geometry.name)
})
