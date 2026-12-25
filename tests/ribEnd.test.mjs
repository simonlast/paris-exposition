import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { bridgeCasting, underBridge } from '../src/places/bridge/bridgeIron.ts'
import { reflectedCity } from '../src/kit/kit.ts'

test('Rol 7492 and W29 · six separated points, raised rim and fluted centre', () => {
  const mesh = new T.Mesh(bridgeCasting(underBridge))
  const ray = new T.Raycaster()
  const inward = new T.Vector3(-1, 0, 0)
  for (const hand of [-1, 1]) {
    function profile(b, y) {
      ray.set(new T.Vector3(20.8, y, b * hand), inward)
      const [hit] = ray.intersectObject(mesh)
      assert.ok(hit && hit.face.normal.x > 0)
      return hit.point.x
    }
    const centre = (r, a) => profile(53.774 + r * Math.sin(a), -6.168 + r * Math.cos(a))
    for (let k = 0; k < 6; k++) {
      const a = 0.11 + (k * Math.PI) / 3
      // The rays pass above the iron plate. Sample midway between
      // them as well to distinguish a star from a round projection.
      assert.ok(centre(0.4, a) > 20.12)
      assert.ok(centre(0.4, a + Math.PI / 6) < 20.1)
    }
    assert.ok(centre(0.25, 0.63) > centre(0.19, 0.63) + 0.09)
    assert.ok(centre(0.1, 0.24) > centre(0.1, 0.11) + 0.01)
    // At the last small scroll a spray opens towards midspan. The
    // two ridges have a genuine channel between them and clear metal
    // separates the upper leaf from the folds below.
    assert.ok(profile(52.25, -5.48) > 20.1)
    assert.ok(profile(52.25, -5.6) < 19.9)
    const valley = profile(52.25, -5.88)
    assert.ok(profile(52.25, -5.84) > valley + 0.04 && profile(52.25, -5.96) > valley + 0.04)
  }
})

test('The return over the bearing connects the old rib to the last shoe', () => {
  const ray = new T.Raycaster()
  for (const layer of [underBridge, reflectedCity]) {
    const mesh = new T.Mesh(bridgeCasting(layer))
    for (const sign of [-1, 1]) {
      // Just outside the back of the rib, near the projecting return.
      // The inclined panel must enter both the rib and the foot.
      for (const b of [53.75, 53.9, 54.5, 54.9]) {
        ray.set(new T.Vector3(20.5, -6.2, sign * b), new T.Vector3(-1, 0, 0))
        const [hit] = ray.intersectObject(mesh)
        assert.ok(hit && hit.point.x > 20)
      }
      // The reflected proxy has no fine shoe. Check its plate against
      // the bearing. In the full assembly test the iron overlap directly.
      ray.set(new T.Vector3(19.94, -5.65, sign * 54.87), new T.Vector3(0, -1, 0))
      const [top] = ray.intersectObject(mesh)
      assert.ok(top && top.point.y < -5.68 && top.point.y > -5.79)
      if (layer === underBridge) {
        ray.set(new T.Vector3(19.94, -5.95, sign * 54.87), new T.Vector3(0, 1, 0))
        const [shoe] = ray.intersectObject(mesh)
        assert.ok(shoe && shoe.point.y + 0.05 < top.point.y)
      }
    }
  }
})
