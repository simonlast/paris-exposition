import assert from 'node:assert/strict'
import * as T from 'three'
import { lens } from './galleryRoof.mjs'
import { walkable } from '../src/model.ts'

// Test the full district. Terrain, supporting blocks and lamp batches are
// absent from a portal-only measurement and can eclipse a correct silhouette.
export function checkAbutmentSightlines(scene, updateLamps) {
  const camera = lens('751')
  scene.updateMatrixWorld()
  updateLamps(
    camera.position,
    new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    ),
  )
  const ray = new T.Raycaster()
  for (const layer of [1, 2, 3, 6, 8]) ray.layers.enable(layer)
  const meshes = []
  scene.traverseVisible((o) => {
    if (o.isMesh && ray.layers.test(o.layers)) meshes.push(o)
  })
  function first(start, end) {
    ray.set(start, end.clone().sub(start).normalize())
    ray.far = start.distanceTo(end)
    return ray.intersectObjects(meshes, false)[0]
  }
  const at = (name, ...xyz) => scene.getObjectByName(name).localToWorld(new T.Vector3(...xyz))
  // Each bottom rim must enter its support slightly, including the side
  // of the sign straddling the joint in the graded paving.
  function contact(name, support, select, expected) {
    const object = scene.getObjectByName(name)
    const base = scene.getObjectByName(support)
    const p = object.geometry.attributes.position
    const v = new T.Vector3()
    let count = 0
    for (let i = 0; i < p.count; i++) {
      if (!select(v.fromBufferAttribute(p, i))) continue
      object.localToWorld(v)
      ray.set(new T.Vector3(v.x, -5.7, v.z), new T.Vector3(0, -1, 0))
      ray.far = 0.45
      const [hit] = ray.intersectObject(base, false)
      const depth = hit?.point.y - v.y
      assert.ok(depth > 0 && depth < 0.03, name + ' contact depth ' + depth)
      count++
    }
    assert.equal(count, expected, name + ' rim samples')
  }
  contact('West quay sign', 'Western paving', (p) => p.y < -5.94, 17)
  contact('Landing fence', 'Landing bollard', (p) => p.z > 0.18 && p.y < 0.08, 5 * 8)
  // Aim into each physical feature, then compare its first visible surface to
  // the independently read mark in the 8470 × 6167 negative. The thin fence
  // reads to about 5 px, but the whole landing is provisionally placed.
  function visible(name, local, x, y, tolerance) {
    const target = at(name, ...local)
    const hit = first(camera.position, target)
    assert.equal(hit?.object.name, name, '751 obstruction near ' + [x, y])
    assert.ok(hit.point.distanceTo(target) < 0.38, 'Unexpected foreground surface at ' + [x, y])
    const p = hit.point.project(camera)
    const error = Math.hypot((p.x + 1) * 4235 - x, (1 - p.y) * 3083.5 - y)
    assert.ok(error < tolerance, name + ' at ' + [x, y] + ' is ' + error.toFixed(1) + ' px away')
  }
  visible('Landing bollard', [0, 2.199, 0], 5296, 4362, 40)
  // The outermost bend of each scroll returns clear of its upright.
  for (const [x, u, v] of [
    [-3.217, 4397, 5012],
    [-0.632, 5120, 4890],
    [0.638, 5451, 4852],
    [6.277, 6755, 4615],
  ]) {
    visible('Landing fence', [x, 0.763, 0], u, v, 24)
  }
  // Two bays west and four east. Sight a solid top rail and an open space
  // above the diagonal in every bay, without requiring a particular backdrop.
  for (const [u, x, y] of [
    [-2.37, 4647, 4922],
    [-1.37, 4924, 4864],
    [1.55, 5681, 4765],
    [2.79, 5980, 4708],
    [4.03, 6268, 4658],
    [5.27, 6545, 4602],
  ]) {
    visible('Landing fence', [u, 0.98, 0], x, y, 35)
    const gap = at('Landing fence', u, 0.71, 0)
    assert.ok(!first(camera.position, gap), 'Filled railing at ' + x)
  }
  for (const [z, x, y] of [
    [58.8, 6848, 4442],
    [59.4, 6967, 4468],
    [60.1, 7111, 4493],
  ])
    visible('Western passage', [z - 63.6, -4.835, 0.245], x, y, 22)
  const stair = 'Steps to the north quay'
  visible(stair, [-10.89, -1.42, 1.21], 445, 3157, 20)
  visible(stair, [-5.52, -0.67, 0.065], 787, 3111, 20)
  visible(stair, [0.028, 3.32, 0.045], 1120, 2837, 20)
  // The stair and upper terrain follow slightly different bearings. Probe
  // both abutting edges, the British lantern view and the end behind the rail.
  for (const [x, z] of [
    [-21, -74.03],
    [-21.5, -75.74],
    [-24.05, -75.8],
    [-28, -75.4],
    [-31.4, -75],
    [-30, -73.4],
    [-68.2, -71.32],
    [-69.5, -71.14],
  ]) {
    assert.ok(walkable(x, z), 'Blocked upper walk at ' + [x, z])
    const hit = first(new T.Vector3(x, 1.72, z), new T.Vector3(x, -0.1, z))
    assert.ok(
      hit && Math.abs(hit.point.y) < 0.08 && hit.face.normal.y > 0.99,
      'Landing gap at ' + [x, z],
    )
  }
  // The 1440×900 mouth view looks diagonally through the skew. A ray
  // above the paving must pass the old bank at x27.4, while a lower
  // one reaches the low landing. Leave the final backdrop unconstrained.
  const mouth = new T.Vector3(-33, -3.7, 63.45)
  assert.ok(!first(mouth, new T.Vector3(74, -4.07, 55.43)), 'SE exit blocked')
  const landing = first(mouth, new T.Vector3(68, -6.32, 55.8))
  assert.ok(landing && landing.point.x > 49 && landing.point.y < -5.8, 'SE paving missing')
  // Along-bank and inland coordinates of the return and the upper walk.
  for (const [a, d] of [
    [29, 14.65],
    [38, 17.4],
    [63, 21.4],
  ]) {
    for (const offset of [-3, 0, 1.6]) {
      const x = (a + 0.1 * (d + offset)) / Math.sqrt(1.01)
      const z = 56 + (d + offset - 0.1 * a) / Math.sqrt(1.01)
      const hit = first(new T.Vector3(x, 1.72, z), new T.Vector3(x, -6.4, z))
      assert.equal(walkable(x, z), offset > 0, 'SE edge at ' + [a, d, offset])
      const y = hit?.point.y
      assert.ok(
        offset < 0 ? y < -5.5 : offset ? Math.abs(y) < 0.08 : y > 0.6,
        'SE guard or footing at ' + [a, d, offset],
      )
    }
  }
  // At A73764X a broad end wall used to interrupt the water just below
  // the bridge. Plot 54 still stands to the right of this sightline.
  const west = lens('A73764X')
  assert.ok(!first(west.position, new T.Vector3(80, -7.12, 42.89)), 'SE terminal wall')
  for (const [a, expected] of [
    [76, 54.2],
    [89, 54.1],
    [175, 53.5],
    [225, 53.2],
  ]) {
    const bank = (d) =>
      new T.Vector3((a + 0.1 * d) / Math.sqrt(1.01), -6.57, 56 + (d - 0.1 * a) / Math.sqrt(1.01))
    const p = first(bank(-10), bank(1))?.point
    assert.ok(p && Math.abs(p.z + 0.1 * p.x - expected) < 0.65, 'SE edge near ' + a)
  }
  // The east faces are studies. Check passage clearance in both directions,
  // stopping before the upper bank or the join between the two barrels.
  for (const name of ['Western passage', 'Northwest passage', 'Northeast study', 'Southeast study']) {
    for (const [x, y] of [
      [-2, -5.8],
      [0, -2.4],
      [2, -3.9],
    ]) {
      const a = at(name, x, y, 1.9),
        b = at(name, x, y, -15.5)
      assert.ok(!first(a, b) && !first(b, a), name + ' blocked near ' + [x, y])
    }
    // A 4 cm axial overlap still left a luminous ring at the change of radius.
    // Look just inside the outer barrel, excluding any unrelated back wall.
    const lining = [scene.getObjectByName(name), scene.getObjectByName('Bridge bearings')]
    const eye = at(name, 0, -3.7, 1.9)
    for (const angle of [-1.2, -0.55, 0, 0.55, 1.2]) {
      const join = at(name, 2.872 * Math.sin(angle), -4.5 + 2.872 * Math.cos(angle), -16)
      ray.set(eye, join.clone().sub(eye).normalize())
      ray.far = eye.distanceTo(join) + 0.25
      assert.ok(ray.intersectObjects(lining, false).length, name + ' open lining at ' + angle)
    }
  }
  // Follow the centreline through the bend inferred under the deck. A
  // ray straight through from the west entrance would intersect its wall.
  for (const [west, east] of [
    ['Western passage', 'Southeast study'],
    ['Northwest passage', 'Northeast study'],
  ]) {
    const start = at(west, 0, -4, -15.5),
      end = at(east, 0, -4, -15.5)
    assert.ok(!first(start, end) && !first(end, start), 'Blocked bore between ' + west + ' and ' + east)
    const middle = start.lerp(end, 0.5)
    for (const [direction, reach] of [
      [1, 2.36],
      [-1, 1.95],
    ]) {
      const hit = first(middle, middle.clone().add(new T.Vector3(0, direction * 3, 0)))
      assert.ok(hit && Math.abs(hit.distance - reach) < 0.06, west + ' central lining at ' + direction)
    }
  }
}
