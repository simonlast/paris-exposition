import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { matches } from '../src/matches.ts'
import { places, groundHeight, rad, walkable } from '../src/model.ts'
import { tourism } from '../src/tourism.ts'
import { group, flush } from '../src/kit.ts'
import { mayQuay } from '../tools/studies.mjs'

test('Tourisme · south dial, four open fins and independent May skyline limit', () => {
  const p = places.find((p) => p.ref === '106')
  const scene = new T.Scene()
  group(p.x, 0, p.z, p.rot, tourism)
  flush(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const ray = new T.Raycaster()
  function plate(lens, w, h) {
    const c = new T.PerspectiveCamera(lens.fov, lens.aspect, 0.12, 2500)
    c.position.set(lens.x, lens.eye + groundHeight(lens.x, lens.z), lens.z)
    c.rotation.set(lens.pitch * rad, -lens.yaw * rad, (lens.roll ?? 0) * rad, 'YXZ')
    c.projectionMatrix.elements[9] = 2 * lens.shift
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    c.updateMatrixWorld()
    return (x, y) => {
      ray.setFromCamera(new T.Vector2((2 * x) / w - 1, 1 - (2 * y) / h), c)
      return ray.intersectObjects(scene.children)[0]?.point
    }
  }
  const rol = plate(
    matches.find((l) => l.id === '751'),
    8470,
    6167,
  )
  assert(!rol(752, 1924))
  assert(rol(752, 1940)?.y > 28.5)
  assert(rol(751, 1979)?.z > -160.98)
  for (const x of [693, 814]) {
    for (const y of [1973, 2010, 2048, 2086]) {
      assert(Array.from({ length: 17 }, (_, i) => rol(x, y - 8 + i)).some(Boolean), [x, y].join())
      assert(!rol(x, y - 18))
    }
  }
  // May sightline falls in the existing openwork skyline feature.
  // Test only the isolated outline, without requiring a visible clock.
  const may = plate(mayQuay, 2560, 1899)
  assert(may(1164, 517)?.y > 27)
  for (const x of [1110, 1228]) assert(!may(x, 517))

  for (const [x, z] of [
    [-26, -152],
    [-12, -136],
    [-21, -191],
    [-38, -172],
  ])
    assert(walkable(x, z))
  for (const [x, z] of [
    [-33.3, -161.2],
    [-37.15, -174],
    [-28.32, -174],
    [-33, -187.6],
  ])
    assert(!walkable(x, z))
})
