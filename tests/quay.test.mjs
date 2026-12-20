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
  for (const z of [55.7, 65.3]) {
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
  ]) {
    assert.ok(flightFloor(x, z) <= y && flightFloor(x, z) > -8)
    assert.equal(walkable(x, z), false)
  }
  assert.equal(flightFloor(-17, 61), 1.7)
  assert.equal(flightFloor(-49, 79), 1.7)
})
