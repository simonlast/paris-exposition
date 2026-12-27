import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { findMatch } from '../src/archive/matches.ts'
import { groundHeight, rad } from '../src/world/model.ts'
import { northwest } from '../src/places/quays/northQuay.ts'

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
    if (v.y <= 1.365) continue
    cap.expandByPoint(v)
    if (v.y > 2.61 && v.y < 2.8) ears.expandByPoint(v)
  }
  assert.ok(cap.min.x > -0.86 && cap.max.x < 0.9 && Math.abs(cap.max.y - 3.34) < 0.09)
  // Handle span about 95 px for the 140 px overall height. Allow a
  // little extra width for foreshortening, light and the uncertain foot.
  const span = (ears.max.x - ears.min.x) / (cap.max.y - 1.21)
  assert.ok(span > 0.61 && span < 0.82)
  assert.ok(Math.abs((ears.min.x + ears.max.x) * 0.5 - 0.028) < 0.16)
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
  for (const x of [-6.11, -5.6, -5.03]) assert.ok(Math.abs(tread(x) + 1.9) < 0.001)
  for (const [start, base] of [
    [-9.85, -3.8],
    [-4.92, -1.9],
  ]) {
    for (let i = 0; i < 11; i++) {
      const x = start + ((i + 0.5) * 3.67) / 11
      assert.ok(Math.abs(tread(x) - base - ((i + 1) * 1.9) / 11) < 0.001)
    }
    const pitch = (3.67 - 0.53 - 0.51) / 10
    for (let i = 1; i < 20; i++) {
      const x = start + 0.53 + (pitch * i) / 2
      const y = base + ((x - start) * 1.9) / 3.67
      ray.set(point.set(x, y + 0.83, 1), north)
      const [hit] = ray.intersectObject(mesh)
      assert.equal(!!hit && hit.distance < 1.3, i % 2 === 0)
    }
  }
})

// Check the measured stair axes and both crowns in the native plate. The
// visible gate and its inner frame separate without a horizontal offset.
test('Rol 751 · the gate, urn and two stair breaks share the four-cap camera', () => {
  const scene = new T.Scene()
  northwest(scene, new T.Mesh(), new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const m = findMatch('751')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
  camera.projectionMatrix.elements[9] = m.shift * 2
  camera.updateMatrixWorld()
  const errors = []
  function check(name, local, x, y) {
    const p = scene
      .getObjectByName(name)
      .localToWorld(new T.Vector3(...local))
      .project(camera)
    errors.push(Math.hypot(4235 * (1 + p.x) - x, 3083.5 * (1 - p.y) - y))
  }
  const steps = 'Steps to the north quay'
  check(steps, [-10.89, -1.89, 1.21], 445, 3185)
  check(steps, [-1.25, 1.25, 0.065], 1057, 2975)
  check(steps, [-4.92, -0.65, 0.065], 828, 3111)
  check(steps, [-6.18, -0.65, 0.065], 754, 3111)
  check(steps, [0.028, 3.33, 0.045], 1120, 2837)
  check('North gate', [0, -1.39, 0], 1240, 3119)
  check('North landing grille', [0, 3.66, 0], 1266, 3171)
  console.log('751 stair and gate residuals in pixels', errors.map(Math.round))
  assert.ok(Math.max(...errors) < 19)
  assert.ok(Math.hypot(...errors) / Math.sqrt(errors.length) < 12)
})

test('NW return · open guard between the stepped drum and the terminal shoe', () => {
  const scene = new T.Scene()
  northwest(scene, new T.Mesh(), new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const threshold = scene.getObjectByName('Northwest threshold')
  const ray = new T.Raycaster()
  function depth(x, y) {
    ray.set(new T.Vector3(x, y, -51), new T.Vector3(0, 0, -1))
    const hit = ray.intersectObject(threshold, false)[0]
    assert.ok(hit, 'Open bearing at ' + [x, y])
    return hit.point.z
  }
  // Native 751 x2018–2059 at the foot of the first post, 13–14 px pitch.
  // Only test the visible end. The number obscured by the drum is inferred.
  for (const x of [-20.952, -20.738, -20.524, -20.31]) {
    for (const h of [-5.5, -5.2, -4.98]) {
      assert.ok(depth(x, h) > -53.1, 'Missing upright')
      assert.ok(depth(x + 0.107, h) < -53.38, 'Filled opening')
    }
    for (const h of [-5.57, -4.85]) assert.ok(depth(x + 0.107, h) > -53, 'Missing sill or cap')
  }
  // Check the whole stack through the uprights, including the bedding below.
  for (const x of [-21.594, -20.524, -20.31]) {
    for (let i = 0; i <= 50; i++) assert.ok(depth(x, -6.6 + i * 0.035) > -53.11, 'Broken contact')
  }
  assert.ok(Math.abs(depth(-21.2, -6.06) + 52.656) < 0.003)
  assert.ok(Math.abs(depth(-21.2, -6.25) + 52.918) < 0.003)
})
