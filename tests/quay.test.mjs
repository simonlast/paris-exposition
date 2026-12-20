import '../research/bridge-survey/portal/geometry.mjs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { bridge } from '../src/bridge.ts'
import { flush } from '../src/kit.ts'
import { quay } from '../src/quay.ts'
import { findMatch } from '../src/matches.ts'
import { groundHeight, rad, flightFloor, walkable } from '../src/model.ts'

test('The west vault has a recessed barrel and a physical footing under both springers', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const ray = new T.Raycaster()
  const east = new T.Vector3(1, 0, 0)
  const reach = (z, y) => {
    ray.set(new T.Vector3(-25, y, z), east)
    return ray.intersectObject(scene.getObjectByName('Western passage'))[0]?.distance ?? Infinity
  }
  assert.ok(reach(63.6, -4) > 16)
  assert.ok(reach(63.6, -2.4) > 16)
  for (const z of [58.33, 59.34, 67.46]) {
    assert.ok(reach(z, -7.94) < 2)
    // Cross the complete set of 11 rolls, from below the drip to above the plain footing.
    const profile = Array.from({ length: 176 }, (_, i) => reach(z, -0.433 - i * 0.025))
    assert.ok(profile.every((d) => d < 2))
    const peaks = profile.filter((x, i) => x < profile[i - 1] && x <= profile[i + 1])
    assert.equal(peaks.length, 11)
  }
  for (const z of [60.43, 66.77]) assert.ok(reach(z, -5.88) < 2)
})
test('Low flight stays above the river and walking stays off the quay cut', () => {
  for (const [x, z, y] of [
    [-33, 63.45, -3.7],
    [-49, 30, -2],
    [-29, 42, -3],
    [-32, -52, -4],
    [-36, -39, -2],
    [-42, -57, -4.22],
  ]) {
    assert.ok(flightFloor(x, z) <= y && flightFloor(x, z) > -8)
    assert.equal(walkable(x, z), false)
  }
  assert.equal(flightFloor(-42, -60), -4.3)
  assert.equal(flightFloor(-42, -61), 1.7)
  assert.equal(flightFloor(-24, -57), 1.7)
  assert.equal(flightFloor(-17, 61), 1.7)
  assert.equal(flightFloor(-49, 79), 1.7)
})

test('Both footing caps face upward and close the joint inside the dark passage', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const passage = scene.getObjectByName('Western passage')
  const down = new T.Vector3(0, -1, 0)
  for (const side of [-1, 1]) {
    for (const d of [2.9, 5.6, 9.9, 13.2]) {
      for (const x of [2.864, 2.871, 2.88]) {
        const eye = new T.Vector3(-23.647 + d, -4.79, 63.6 + side * x)
        const [hit] = new T.Raycaster(eye, down).intersectObject(passage)
        assert.ok(hit && Math.abs(hit.point.y + 4.815) < 0.0001, 'Missing footing return')
        assert.ok(hit.face.normal.y > 0.99)
      }
    }
  }
})

test('The west apron crosses the threshold without a step and loses sky exposure under the barrel', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const passage = scene.getObjectByName('Western paving')
  const colors = passage.geometry.attributes.color
  const down = new T.Vector3(0, -1, 0)
  assert.ok(
    (passage.geometry.index.count + scene.getObjectByName('Western passage').geometry.index.count) / 3 <
      55000,
  )
  for (const lateral of [-2.1, -1, 0.003, 0.75, 2.1]) {
    const exposure = []
    for (const run of [-13.2, -9.5, -4.15, -0.025, 0.025, 0.331, 4.133, 17, 32, 41]) {
      const eye = new T.Vector3(-23.647 - run, -5.4, 63.6 + lateral + 0.1 * Math.max(run, 0))
      const [hit] = new T.Raycaster(eye, down).intersectObject(passage)
      const slope = -0.122 * (1 - T.MathUtils.smoothstep(Math.abs(run), 0, 16 / 3))
      // The 1.067 m slab chords deviate from the survey grade by <4 mm.
      assert.ok(
        hit && hit.point.y - slope >= -5.9621 && hit.point.y - slope <= -5.9463,
        `Paving gap at ${run}, ${lateral}`,
      )
      assert.ok(hit.face.normal.y > 0.3)
      assert.ok(colors.getY(hit.face.a) < 0)
      exposure.push(colors.getZ(hit.face.a))
    }
    assert.ok(exposure[0] > 0 && exposure[0] < exposure[3] && exposure[3] < exposure[6])
  }
})

test('The four portals share one stone mesh with clear approaches', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const west = scene.getObjectByName('Western passage')
  for (const name of ['Northwest passage', 'Southeast study', 'Northeast study']) {
    const opening = scene.getObjectByName(name)
    assert.equal(opening.geometry, west.geometry)
    const normal = opening.geometry.attributes.normal
    assert.ok(normal.normalized && normal.array instanceof Int16Array)
    const ray = new T.Raycaster()
    const forward = new T.Vector3(0, 0, -1).transformDirection(opening.matrixWorld)
    for (const [x, y] of [
      [1, -5],
      [0, -2.41],
      [-0.7, -4.4],
    ]) {
      const start = opening.localToWorld(new T.Vector3(x, y, 1))
      ray.set(start, forward)
      assert.equal(ray.intersectObject(opening, false).length, 0)
    }
  }
})

// Registered coordinates in the 975px judge crop (1950x2040 in 751).
// Four unobstructed vertical stations cross the projecting block under the lamp.
// Fit the middle strip and check the remaining two against mesh vertices.
test('Rol 100132 · eleven horizontal joints under the west lamp', () => {
  const m = findMatch('751'),
    c = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  c.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  c.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
  c.projectionMatrix.elements[9] = m.shift * 2
  c.updateMatrixWorld()
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const shell = scene.getObjectByName('Western passage')
  const p = shell.geometry.attributes.position
  function seams(target) {
    const levels = new Map()
    // Pick the crease at the root of each roll, clear of the edge bevel.
    for (let i = 0; i < p.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(p, i)
      if (Math.abs(v.z - target) > 0.0001 || v.x > -1.88 || v.y > -0.7 || v.y < -4.82) continue
      const pair = levels.get(v.y) || []
      const point = v.clone().applyMatrix4(shell.matrixWorld).project(c)
      pair.push([((1 + point.x) * 4235 - 6520) / 2, ((1 - point.y) * 3083.5 - 2960) / 2])
      levels.set(v.y, pair)
    }
    const joints = Array.from(levels)
      .filter(([y]) => Math.abs((y + 4.816) / 0.4056 - Math.round((y + 4.816) / 0.4056)) < 0.0001)
      .sort(([a], [b]) => b - a)
      .map(([, points]) => points.sort(([a], [b]) => a - b))
    assert.equal(joints.length, 11)
    return joints
  }
  const front = seams(0.224)
  for (const [u, observed] of [
    [145, [175, 232, 288, 345, 402, 457, 512, 569, 624, 679, 735]],
    [184, [176, 233, 292, 349, 406, 462, 518, 575, 632, 686, 743]],
    [242, [177, 237, 297, 354, 412, 470, 527, 584, 642, 698, 755]],
    [268, [179, 238, 299, 356, 414, 473, 531, 589, 646, 703, 761]],
  ]) {
    const errors = front.map((points, i) => {
      const [x, y] = points[0],
        [xx, yy] = points.at(-1)
      assert.ok(x < u && u < xx)
      return y + ((yy - y) * (u - x)) / (xx - x) - observed[i]
    })
    const rms = Math.hypot(...errors) / Math.sqrt(errors.length)
    console.log('751 at', u, rms.toFixed(1), 'px rms', errors.map(Math.round).join(','))
    assert.ok(rms < 3.0)
  }
})

test('The cut deck sits behind the upper courses on both banks', () => {
  const scene = new T.Scene()
  const stone = new T.MeshStandardMaterial()
  quay(scene, stone)
  bridge(scene)
  const batches = []
  flush({ add: (...objects) => batches.push(...objects) }, stone)
  scene.updateMatrixWorld()
  const ray = new T.Raycaster()
  const east = new T.Vector3(1, 0, 0)
  for (const [name, sign] of [
    ['Western passage', 1],
    ['Northwest passage', -1],
  ]) {
    const mouth = scene.getObjectByName(name)
    for (const dx of [-4.35, -2.6, 0, 1.3, 3.4]) {
      for (const y of [-0.46, -0.51, -0.59]) {
        const distance = (sign > 0 ? 63.6 : 58.707) + dx
        ray.set(new T.Vector3(-25, y, sign * distance), east)
        const stoneHit = ray.intersectObject(mouth, false)[0]
        const behind = ray.intersectObjects(batches, false)[0]
        assert.ok(stoneHit && behind && stoneHit.distance < behind.distance, name + ' at ' + distance)
      }
    }
  }
})

test('The Rol sunlight reaches the projecting drip between two shaded courses', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const shell = scene.getObjectByName('Western passage')
  const ray = new T.Raycaster()
  const east = new T.Vector3(1, 0, 0)
  // Direction from the estimated April sun in parisLight for Rol 751.
  const sun = new T.Vector3(-0.723, 0.567, 0.394).normalize()
  for (const z of [59.34, 61, 63.54]) {
    for (const [y, lit] of [
      [-0.75, true],
      [-0.398, false],
      [-0.198, true],
      [-0.148, false],
      [0.24, true],
    ]) {
      ray.set(new T.Vector3(-25, y, z), east)
      const [hit] = ray.intersectObject(shell, false)
      assert.ok(hit && hit.distance < 2.3)
      ray.set(hit.point.addScaledVector(sun, 0.002), sun)
      assert.equal(ray.intersectObject(shell, false).length === 0, lit, 'height ' + y + ' at ' + z)
    }
  }
})
