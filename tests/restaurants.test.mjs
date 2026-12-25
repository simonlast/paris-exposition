import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { corne } from '../src/places/river/corne.ts'
import { tamise } from '../src/places/river/tamise.ts'
import { houseboat } from '../src/places/river/houseboat.ts'
import { group, flush } from '../src/kit/kit.ts'
import { places, rad, standHeight, walkable, flightFloor } from '../src/world/model.ts'

// Everything a builder makes, both the shared shapes and the painted sheet,
// with rays cast in the builder's own frame.
function built(...parts) {
  const scene = new T.Scene()
  for (const part of parts) group(0, 0, 0, 0, part)
  flush(scene, new T.MeshStandardMaterial({ side: T.DoubleSide }))
  scene.updateMatrixWorld()
  const ray = new T.Raycaster()
  const cast = (from, to) => {
    ray.set(new T.Vector3(...from), new T.Vector3(...to).normalize())
    return ray.intersectObjects(scene.children)[0]?.point
  }
  let tris = 0
  scene.traverse((o) => {
    if (o.geometry)
      tris += ((o.count ?? 1) * (o.geometry.index?.count ?? o.geometry.attributes.position.count)) / 3
  })
  return { cast, tris }
}
// The restaurant stands turned two degrees about the middle of its stair.
const turned = (x, y, z) => {
  const a = 2 * rad
  return [-1.99 + x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)]
}

test('La Corne d’Or · two towers, a terrace over the quay and open passage beside it', () => {
  const { cast, tris } = built(corne)
  assert(tris < 20000, 'triangles ' + tris)
  let tips = 0
  for (let x = -10; x <= 8; x += 0.05) {
    const top = [-0.3, -0.15, 0, 0.15, 0.3].some(
      (d) => (cast([x, 40, 12.75 + d - x * 0.035], [0, -1, 0])?.y ?? 0) > 18.4,
    )
    if (top) tips++
  }
  assert(tips > 2, 'no tower tips')
  // The white walls stand down to the quay under the terrace.
  assert(cast([-1, -5, 30], [0, 0, -1]).z < 14.5)
  assert(walkable(-125, -70))
  assert(flightFloor(-110, -28) <= -4)
})

test('La Tamise · stepped flights, an open arch and a level landing', () => {
  const { cast, tris } = built(tamise)
  assert(tris < 24000, 'triangles ' + tris)
  const down = (x, from = 0.36) => cast(turned(x, from, 11.1), [0, -1, 0])?.y
  for (const side of [-1, 1]) {
    for (let i = 0; i < 34; i++) {
      const x = side * (1.34 + 0.2875 * (i + 0.6) + (i < 17 ? 0 : 1.54))
      const y = down(x, 0.4 - 0.175 * i)
      assert(Math.abs(y + 0.175 * i) < 0.04, 'tread ' + side * i + ' ' + y)
    }
    assert(Math.abs(down(side * 7.01, -2.4) + 2.975) < 0.05)
  }
  assert(Math.abs(down(0)) < 0.06)
  // Under the crown the arch is open; beside it the flank is solid.
  const river = (x, y) => cast(turned(x, y, 30), [-Math.sin(-2 * rad), 0, -Math.cos(2 * rad)])
  assert(river(2, -4.9).z < 10.6)
  assert(river(6, -4.9).z > 11.3)
  assert(flightFloor(-64, -30) <= -3)
})

test('The houseboat floats and stays within its triangles', () => {
  const { cast, tris } = built(houseboat)
  assert(tris < 12000, 'triangles ' + tris)
  assert(cast([-13, 20, 0.05], [0, -1, 0]).y > 5)
})

test('Both river fronts keep pedestrians out of their side walls', () => {
  for (const [ref, west, east] of [
    ['78', -9.12, 6.98],
    ['76', -11.18, 10.14],
  ]) {
    const p = places.find((p) => p.ref === ref && p.d > 20)
    const m = new T.Matrix4().makeRotationY(-p.rot * rad).setPosition(p.x, 0, p.z)
    for (let z = -8; z <= 8; z += 0.25)
      for (const x of [west - 0.43, east + 0.43]) {
        const q = new T.Vector3(x, 0, z).applyMatrix4(m)
        assert(!walkable(q.x, q.z) || standHeight(q.x, q.z) < -4, ref + ' side ' + x + ',' + z)
      }
  }
})
