import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { bridgeIron, ironPitch, lampCentres, underBridge } from '../src/bridgeIron.ts'
import { closeCity } from '../src/kit.ts'
import { deck } from '../src/model.ts'

test('Rol 751 · the mask, neighbouring shell and stepped cornice project in relief', () => {
  const scene = new T.Scene()
  bridgeIron(scene)
  scene.updateMatrixWorld()
  const ray = new T.Raycaster()
  const station = lampCentres.at(-1)
  const shell = station - ironPitch
  const bay = (station + shell) / 2
  function profile(z, height) {
    ray.layers.set(height > 0 ? closeCity : underBridge)
    ray.set(new T.Vector3(-22, deck(0, z) + height, z), new T.Vector3(1, 0, 0))
    const [hit] = ray.intersectObjects(scene.children)
    assert.ok(hit, 'missing west ironwork')
    return -hit.point.x
  }

  // Test shape relationships rather than assuming the absolute depth
  // of the face or requiring a particular triangulation.
  const nose = profile(station, -1.018)
  assert.ok(nose > profile(station, -0.935) + 0.02)
  assert.ok(nose > profile(station, -1.175) + 0.045)
  assert.ok(profile(shell, -0.72) > profile(shell, -1.018) + 0.1)
  assert.ok(nose > profile(shell, -1.018) + 0.12)
  // Broad, flaring holder right under the shell, narrowing above the scrolls.
  for (const side of [-1, 1]) {
    const wing = shell + side * 0.18
    assert.ok(profile(wing, -0.92) > profile(wing, -1.224) + 0.02)
  }
  assert.ok(profile(station, 0.11) > profile(bay, 0.11) + 0.08)
  assert.ok(profile(station, -0.2) > profile(bay, -0.2) + 0.08)
  assert.ok(profile(bay, -0.374) > profile(bay, -0.41) + 0.012)
})
