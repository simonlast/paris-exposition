import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { britishLantern } from '../src/places/britain/lantern.ts'
import { findMatch } from '../src/archive/matches.ts'
import { groundHeight, rad } from '../src/world/model.ts'

test('British lantern · through-glazed corner spires and ship in both 1925 plates', () => {
  const scene = new T.Scene()
  britishLantern(scene)
  scene.updateMatrixWorld()
  const [frame, glass] = scene.children
  assert.equal(scene.children.length, 2)
  assert.ok(glass.material.transparent && !glass.material.depthWrite && !glass.castShadow)
  assert.ok(glass.material.opacity > 0 && glass.material.opacity < 1)
  assert.ok(frame.castShadow && frame.matrixWorld.equals(glass.matrixWorld))
  assert.ok((frame.geometry.index.count + glass.geometry.index.count) / 3 <= 12500)
  const pos = frame.geometry.attributes.position
  const points = Array.from({ length: pos.count }, (_, i) => new T.Vector3().fromBufferAttribute(pos, i))
  // Read the built cap centres, hull and mast directly from mesh extrema.
  function check(id, marks, limit) {
    const lens = findMatch(id)
    const c = new T.PerspectiveCamera(lens.fov, lens.aspect, 0.12, 2500)
    c.position.set(lens.x, groundHeight(lens.x, lens.z) + lens.eye, lens.z)
    c.rotation.set(lens.pitch * rad, -lens.yaw * rad, 0, 'YXZ')
    c.projectionMatrix.elements[9] = lens.shift * 2
    c.updateMatrixWorld()
    const errors = marks.map(([u, v, select]) => {
      const [x, y] = select.clone().applyMatrix4(frame.matrixWorld).project(c).toArray()
      return Math.hypot((1 + x) * 1280 - u, (1 - y) * 950 - v)
    })
    const rms = Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length)
    console.log(id, 'lantern RMS', rms.toFixed(2), 'px')
    assert.ok(Math.max(...errors) < 21 && rms < limit)
  }
  const top = (vs) => vs.reduce((a, b) => (a.y > b.y ? a : b))
  const spire = (a, b) => top(points.filter((p) => a * p.x > 1.55 && b * p.z > 1.55))
  const ring = points.filter((p) => p.y > 26 && p.y < 26.4 && Math.hypot(p.x, p.z) > 0.44)
  assert.ok(ring.length > 0)
  check(
    'A45536',
    [
      [181, 323, spire(-1, -1)],
      [243, 256, spire(-1, 1)],
      [442, 304, spire(1, 1)],
      [310, 184, new T.Box3().setFromPoints(ring).getCenter(new T.Vector3())],
    ],
    9,
  )
  const ship = points.filter((p) => p.y > 27.1)
  check(
    'A45534',
    [
      [1230, 222, top(ship)],
      [1178, 294, ship.reduce((a, b) => (a.x < b.x ? a : b))],
      [1272, 302, ship.reduce((a, b) => (a.x > b.x ? a : b))],
    ],
    16,
  )
})
