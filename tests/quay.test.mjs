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
    ray.set(new T.Vector3(-21, y, z), east)
    return ray.intersectObject(scene.getObjectByName('Western passage'))[0]?.distance ?? Infinity
  }
  assert.ok(reach(60.6, -4) > 14 && reach(60.6, -4) < 17)
  assert.ok(reach(60.6, -2.4) > 14)
  for (const z of [53.73, 55.7, 65.3]) {
    assert.ok(reach(z, -7.94) < 2)
    // Cross the complete set of 11 rolls, from below the drip to above the plain footing.
    const profile = Array.from({ length: 176 }, (_, i) => reach(z, -0.445 - i * 0.035))
    assert.ok(profile.every((d) => d < 2))
    const peaks = profile.filter((x, i) => x < profile[i - 1] && x <= profile[i + 1])
    assert.equal(peaks.length, 11)
  }
  for (const z of [57.52, 63.68]) assert.ok(reach(z, -6.97) < 2)
})
test('Low flight stays above the river and walking stays off the quay cut', () => {
  for (const [x, z, y] of [
    [-31, 60.25, -5.25],
    [-49, 30, -2],
    [-29, 42, -3],
    [-32, -52, -4],
    [-36, -39, -2],
    [-42, -57, -5.25],
  ]) {
    assert.ok(flightFloor(x, z) <= y && flightFloor(x, z) > -8)
    assert.equal(walkable(x, z), false)
  }
  assert.equal(flightFloor(-42, -60), 1.7)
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
      for (const x of [2.908, 2.922, 2.939]) {
        const eye = new T.Vector3(-19.83 + d, -6.25, 60.6 + side * x)
        const [hit] = new T.Raycaster(eye, down).intersectObject(passage)
        assert.ok(hit && Math.abs(hit.point.y + 6.562) < 0.0001, 'Missing footing return')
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
      const eye = new T.Vector3(-19.83 - run, -6.1, 60.6 + lateral + 0.1 * Math.max(run, 0))
      const [hit] = new T.Raycaster(eye, down).intersectObject(passage)
      assert.ok(
        hit && hit.point.y >= -6.9841 && hit.point.y <= -6.9763,
        `Paving gap at ${run}, ${lateral}`,
      )
      assert.ok(hit.face.normal.y > 0.3)
      assert.ok(colors.getY(hit.face.a) < 0)
      exposure.push(colors.getZ(hit.face.a))
    }
    assert.ok(exposure[0] > 0 && exposure[0] < exposure[3] && exposure[3] < exposure[6])
  }
})

test('The three arches share one stone mesh and the two northern openings are clear', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const west = scene.getObjectByName('Western passage')
  for (const name of ['Northwest passage', 'North gate']) {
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
      assert.ok(ray.intersectObject(opening, false)[0].distance > 8)
    }
  }
})

// Registered coordinates in the 900px Passage crop (1950x2270 in 751).
// Three vertical stations cross the projecting block under the lamp.
// Fit the middle strip and check the remaining two against mesh vertices.
test('Rol 100132 · ten horizontal joints under the west lamp', () => {
  const m = findMatch('751'),
    c = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  c.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  c.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  c.projectionMatrix.elements[9] = m.shift * 2
  c.updateMatrixWorld()
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const shell = scene.getObjectByName('Western passage')
  const p = shell.geometry.attributes.position
  const levels = new Map()
  // Pick the crease at the root of each roll, clear of the edge bevel.
  for (let i = 0; i < p.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(p, i)
    if (Math.abs(v.z - 0.198) > 0.0001 || v.x > -4.1 || v.y > -0.78 || v.y < -6.16) continue
    const pair = levels.get(v.y) || []
    const point = v.clone().applyMatrix4(shell.matrixWorld).project(c)
    pair.push([
      (((1 + point.x) * 4235 - 6520) * 900) / 1950,
      (((1 - point.y) * 3083.5 - 2660) * 900) / 1950,
    ])
    levels.set(v.y, pair)
  }
  const joints = Array.from(levels)
    .sort(([a], [b]) => b - a)
    .map(([, points]) => points.sort(([a], [b]) => a - b))
  assert.equal(joints.length, 10)
  for (const [u, observed] of [
    [122, [300, 352, 404, 456, 508, 559, 610, 662, 713, 764]],
    [170, [301, 354, 408, 461, 513, 565, 616, 670, 722, 772]],
    [222, [302, 357, 412, 465, 518, 572, 625, 678, 731, 783]],
  ]) {
    const errors = joints.map((points, i) => {
      const [x, y] = points[0],
        [xx, yy] = points.at(-1)
      assert.ok(x < u && u < xx)
      return y + ((yy - y) * (u - x)) / (xx - x) - observed[i]
    })
    const rms = Math.hypot(...errors) / Math.sqrt(errors.length)
    console.log('751 at', u, rms.toFixed(1), 'px rms', errors.map(Math.round).join(','))
    assert.ok(rms < 5.5)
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
    for (const distance of [58.7, 60.5, 62.8, 64.3]) {
      for (const y of [-0.46, -0.51, -0.59]) {
        ray.set(new T.Vector3(-22, y, sign * distance), east)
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
  for (const z of [55.9, 59.1, 62.4]) {
    for (const [y, lit] of [
      [-0.75, true],
      [-0.24, false],
      [-0.05, true],
      [0.03, false],
      [0.24, true],
    ]) {
      ray.set(new T.Vector3(-22, y, z), east)
      const [hit] = ray.intersectObject(shell, false)
      assert.ok(hit && hit.distance < 2.3)
      const sky = shell.geometry.attributes.color.getY(hit.face.a)
      assert.ok(sky >= 2 && sky <= 3)
      ray.set(hit.point.addScaledVector(sun, 0.002), sun)
      assert.equal(ray.intersectObject(shell, false).length === 0, lit, 'height ' + y + ' at ' + z)
    }
  }
})
