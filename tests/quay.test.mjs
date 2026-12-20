import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { quay } from '../src/quay.ts'
import { flightFloor, walkable } from '../src/model.ts'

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
    const profile = Array.from({ length: 157 }, (_, i) => reach(z, -0.7 - i * 0.035))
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
        assert.ok(hit && Math.abs(hit.point.y + 6.366) < 0.0001, 'Missing footing return')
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
