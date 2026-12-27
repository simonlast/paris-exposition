import * as T from 'three'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bridgeCasting, ironDatum, ironPitch, underBridge } from '../src/places/bridge/bridgeIron.ts'
import { reflectedCity } from '../src/kit/kit.ts'
import { ribTop } from '../src/places/bridge/bridgeProfile.ts'

test('Rol 751 · shortened castings seat on the rib either side of the key', () => {
  const web = new T.Mesh(bridgeCasting(underBridge))
  const p = web.geometry.attributes.position
  const ray = new T.Raycaster()
  for (const hand of [-1, 1]) {
    for (const j of [1.5, 3.5, 4.5, 5.5, 6.5, 7.5]) {
      const z = hand * j * ironPitch
      // Probe inside the upper flange just in front of the old shaft.
      // Reject the adjacent backing plate, which spans an entire bay.
      for (const dz of [-0.13, 0, 0.13]) {
        const b = z + dz
        ray.set(new T.Vector3(19.91, ribTop(b) - 0.057, b), new T.Vector3(0, 1, 0))
        const seat = ray
          .intersectObject(web)
          .find(
            ({ face }) =>
              face.normal.y < -0.95 &&
              [face.a, face.b, face.c].every((i) => Math.abs(p.getZ(i) - z) < 0.32),
          )
        assert.ok(seat && seat.distance > 0.017 && seat.distance < 0.04, 'unseated ' + b)
      }
    }
    function projection(j, drop) {
      const b = hand * ironPitch * j
      ray.set(new T.Vector3(20.8, ironDatum(b) - drop, b), new T.Vector3(-1, 0, 0))
      return ray.intersectObject(web)[0].point.x
    }
    const button = projection(4.5, 0.71)
    assert.ok(button > 20.17 && button < 20.25)
    for (const [j, drop] of [
      [1.5, 0.417],
      [3.5, 0.601],
      [5.5, 0.68],
    ]) {
      assert.ok(projection(j, drop) > button + 0.12, 'missing roll ' + j)
    }
    const knot = projection(6.5, 0.83)
    assert.ok(knot > projection(6.5, 1.026) + 0.1)
    const nose = projection(7.5, 1.018)
    assert.ok(nose > knot + 0.1 && nose > projection(7.5, 0.935) + 0.02)
  }
})

test('The web and reflected fascia clear the upper flange across the crown', () => {
  const ray = new T.Raycaster()
  for (const layer of [underBridge, reflectedCity]) {
    const web = new T.Mesh(bridgeCasting(layer))
    for (let j = -5; j <= 5; j++) {
      const z = j * ironPitch
      ray.set(new T.Vector3(20.8, ribTop(z) - 0.05, z), new T.Vector3(-1, 0, 0))
      const [edge] = ray.intersectObject(web)
      assert.ok(edge && Math.abs(edge.point.x - 20.024) < 0.001, 'cut flange at ' + j)
    }
  }
})
