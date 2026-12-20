import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { northwest } from '../src/northQuay.ts'

test('Rol 751 · one covered urn and two ears on the stair end pier', () => {
  const scene = new T.Scene()
  northwest(scene, new T.Mesh(), new T.MeshStandardMaterial())
  const { geometry } = scene.getObjectByName('Steps to the north quay')
  const p = geometry.attributes.position
  const cap = new T.Box3(),
    ears = new T.Box3()
  const v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    if (v.y <= 1.71) continue
    cap.expandByPoint(v)
    if (v.y > 3.38 && v.y < 3.68) ears.expandByPoint(v)
  }
  assert.ok(cap.min.x > -4.1 && cap.max.x < -1.8 && Math.abs(cap.max.y - 4.3) < 0.18)
  // Handle span about 95 px for the 140 px overall height. Allow a
  // little extra width for foreshortening, light and the uncertain foot.
  const span = (ears.max.x - ears.min.x) / (cap.max.y - 1.7)
  assert.ok(span > 0.61 && span < 0.82)
  assert.ok(Math.abs((ears.min.x + ears.max.x) * 0.5 + 2.9) < 0.16)
})

test('Rol 751 · both stair runs meet the short landing and each sloped rail has ten open intervals', () => {
  const scene = new T.Scene()
  northwest(scene, new T.Mesh(), new T.MeshStandardMaterial())
  // Test the geometry in its local quay frame before the bank's rotation.
  const mesh = scene.getObjectByName('Steps to the north quay')
  const ray = new T.Raycaster(),
    point = new T.Vector3()
  const down = new T.Vector3(0, -1, 0),
    north = new T.Vector3(0, 0, -1)
  function tread(x) {
    ray.set(point.set(x, 2, -2), down)
    const [hit] = ray.intersectObject(mesh)
    assert.ok(hit && hit.face.normal.y > 0.99)
    return hit.point.y
  }
  for (const x of [-10.64, -10, -9.23]) assert.ok(Math.abs(tread(x) + 3.49) < 0.001)
  for (const [start, base] of [
    [-16.08, -6.98],
    [-9.14, -3.49],
  ]) {
    for (let i = 0; i < 20; i++) {
      const x = start + ((i + 0.5) * 5.36) / 20
      assert.ok(Math.abs(tread(x) - base - ((i + 1) * 3.49) / 20) < 0.001)
    }
    const pitch = (5.36 - 0.86 - 0.83) / 10
    for (let i = 1; i < 20; i++) {
      const x = start + 0.86 + (pitch * i) / 2
      const y = base + ((x - start) * 3.49) / 5.36
      ray.set(point.set(x, y + 1.12, 1), north)
      const [hit] = ray.intersectObject(mesh)
      assert.equal(!!hit && hit.distance < 1.3, i % 2 === 0)
    }
  }
})
