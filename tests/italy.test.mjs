import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { group, flush } from '../src/kit.ts'
import { italy } from '../src/italy.ts'
import { matches } from '../src/matches.ts'
import { walkable, places, rad, groundHeight } from '../src/model.ts'
import { mayQuay } from '../tools/studies.mjs'

test('Italie · one roof and side opening from the two river views', () => {
  const p = places.find((p) => p.ref === '83')
  const scene = new T.Scene()
  group(p.x, 0, p.z, p.rot, italy)
  flush(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const hip = scene.children.find((m) => m.geometry.name === 'Italie · hip')
  const frame = new T.Matrix4()
  hip.getMatrixAt(0, frame)
  const m = hip.geometry.attributes.position
  const n = hip.geometry.attributes.normal
  assert.equal(m.count, 24)
  const corners = new Map()
  for (let i = 0; i < m.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(m, i)
    // Every vertex faces away from an interior point.
    assert(
      v
        .clone()
        .sub(new T.Vector3(0, 1, 0))
        .dot(new T.Vector3().fromBufferAttribute(n, i)) > 0,
    )
    corners.set(v.toArray().join(','), v.applyMatrix4(frame))
  }
  assert.equal(corners.size, 6)
  for (const [lens, w, h, marks, opening] of [
    [
      matches.find((m) => m.id === '751'),
      8470,
      6167,
      [
        [638, 2150],
        [1277, 2153],
        [518, 2226],
        [899, 2059],
      ],
      [617, 2270],
    ],
    [
      mayQuay,
      2560,
      1899,
      [
        [1377, 566],
        [1540, 578],
        [1250, 584],
        [1401, 540],
      ],
      [1341, 608],
    ],
  ]) {
    const camera = new T.PerspectiveCamera(lens.fov, lens.aspect, 0.12, 2500)
    camera.position.set(lens.x, lens.eye + groundHeight(lens.x, lens.z), lens.z)
    camera.rotation.set(lens.pitch * rad, -lens.yaw * rad, lens.roll * rad, 'YXZ')
    camera.projectionMatrix.elements[9] = 2 * lens.shift
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
    const projected = Array.from(corners.values(), (p) => p.clone().project(camera))
    for (const [x, y] of marks) {
      const err = Math.min(
        ...projected.map((q) => Math.hypot(((q.x + 1) * w) / 2 - x, ((1 - q.y) * h) / 2 - y)),
      )
      assert(err < 10, lens.id + ' eave or ridge moved ' + err + ' px')
    }
    function hit(x, y) {
      const ray = new T.Raycaster()
      ray.setFromCamera(new T.Vector2((2 * x) / w - 1, 1 - (2 * y) / h), camera)
      return ray.intersectObjects(scene.children)[0]
    }
    const [x, y] = opening
    const dark = hit(x, y),
      side = hit(x + 2, y - (w > 3000 ? 40 : 13))
    assert(dark && side)
    const tint = (h) => {
      const c = new T.Color()
      h.object.getColorAt(h.instanceId, c)
      return c.r + c.g + c.b
    }
    assert(tint(dark) < 0.5 * tint(side))
    const inverse = frame.clone().invert()
    assert(dark.point.applyMatrix4(inverse).x > side.point.applyMatrix4(inverse).x + 0.05)
  }
  for (const [x, z] of [
    [0, -124.67],
    [-11, -104],
    [-43, -104],
    [-19.55, -122.72],
  ])
    assert(walkable(x, z))
  // Verify the six physical tread tops and the full approach corridor
  // up to the closed door. Elevations use the roof datum only here.
  const unproject = (x, y, z) => new T.Vector3(x, y - 18.9, z).applyMatrix4(frame)
  const inverse = frame.clone().invert()
  const ray = new T.Raycaster()
  for (let i = 0; i < 6; i++) {
    const foot = unproject(9.328 - (i + 0.5) * 0.292, 3, 0)
    ray.set(foot, new T.Vector3(0, -1, 0))
    const h = ray.intersectObjects(scene.children)[0].point.y
    assert(Math.abs(h - (i + 1) * 0.135) < 0.001)
    assert(Math.abs(groundHeight(foot.x, foot.z) - h) < 0.001)
  }
  for (const side of [-1, 0, 1]) {
    let prev = 0
    for (let u = 11; u > 7.16; u -= 0.02) {
      const a = unproject(u, 0, side)
      assert(walkable(a.x, a.z))
      const y = groundHeight(a.x, a.z)
      assert(y >= prev - 1e-6 && y - prev < 0.01)
      prev = y
    }
    assert(Math.abs(prev - 0.81) < 0.001)
  }
  // Open arch, solid backing. Check shoulders, crown and centre.
  function depth(y, z) {
    ray.set(unproject(14, y, z), new T.Vector3(-1, 0, 0).transformDirection(frame))
    const p = ray.intersectObjects(scene.children)[0].point
    return p.applyMatrix4(inverse).x
  }
  for (const side of [-1, 1]) {
    const back = depth(10, side * 4.32)
    assert(Math.abs(back - 6.14) < 0.01)
    assert(depth(10, side * 5.17) > back + 0.14)
    assert(depth(11.63, side * 4.32) > back + 0.14)
    assert(depth(11.34, side * 4.32) < back + 0.01)
    assert(depth(11.34, side * 4.9) > back + 0.14)
  }
  // South projection, column plinths, stair edges and door.
  for (const [x, z] of [
    [0, 8.15],
    [6.65, 2.46],
    [9.3, 2.5],
    [6.59, 0],
  ]) {
    const at = new T.Vector3(x, 0, z).applyMatrix4(frame)
    assert(!walkable(at.x, at.z))
  }
})
