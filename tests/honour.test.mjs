import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { honour } from '../src/places/honour/honour.ts'
import { group, flush } from '../src/kit/kit.ts'
import {
  clockGrove,
  groundHeight,
  honourGate,
  honourPlace,
  honourWidth,
  places,
  walkable,
  rad,
} from '../src/world/model.ts'
import { survey } from '../src/archive/surveys/northSurvey.ts'

const p = places.find((p) => p.ref === 'H')
const front = honourPlace.z + 1.5 * honourGate.run
const scene = new T.Scene()
group(p.x, 0, p.z, 0, honour)
flush(scene, new T.MeshStandardMaterial())
scene.updateMatrixWorld()
function hit(origin, direction, length) {
  const ray = new T.Raycaster(new T.Vector3(...origin), new T.Vector3(...direction), 0, length)
  return ray.intersectObjects(scene.children)[0]?.point
}

test('Porte d’honneur keeps eight openings and a broad central route through six pierced returns', () => {
  for (const x of [-2.1, -0.2, 1.7]) {
    assert(!hit([x, 1.62, -205], [0, 0, 1], 44))
    for (let i = -205; i <= -158; i++) assert(walkable(x, i))
  }
  for (const sign of [-1, 1])
    for (let j = 0; j < 4; j++) {
      const x = honourPlace.x + sign * (honourGate.inner + j * honourGate.pitch + honourWidth(j) / 2),
        z = front - j * honourGate.run
      assert(hit([x, 5, z - 2], [0, 0, 1], 4))
      // The last gateway opens north into a closed recess (CNAM-III-5).
      if (j === 3) {
        const back = hit([x, 1.62, z - 2], [0, 0, 1], 8)
        assert(!walkable(x, z + 1) && back && back.z > z + 3.5)
        continue
      }
      // One side of each iron pier is free.
      // The first one west has a barrier on both, as in CNAM-II-10.
      const barred = sign < 0 && j === 0
      let free = true
      for (let i = -2; i <= 2; i += 0.25) free &&= walkable(x + 0.85, z + i)
      assert(free !== barred, `gateway ${j}`)
      assert(!hit([x + 0.85, 1.62, z - 2], [0, 0, 1], 4))
      assert(!walkable(x + sign * 3.37, z - 5.5))
      assert(hit([x, 1, z - 5.5], [sign, 0, 0], 4))
      // Trace an oblique sample across the openwork, clear of the solid base and coping.
      let strikes = 0
      for (let i = 0; i < 80; i++) {
        const origin = [x, 1.8 + i * 0.059, z - 1.4 - i * 0.105]
        if (hit(origin, [sign, 0, 0], 4)) strikes++
      }
      assert(strikes >= 12 && strikes <= 52, strikes)
    }
  // The booking hall came out 0.46 m wider on its four sharp prints.
  assert(walkable(-28.5, -182.3), 'Tourisme clearance')
})

test('Tourisme · five stems clear the through route between portal and hall', () => {
  for (const { x, z } of clockGrove) {
    assert(!walkable(x, z))
    assert(!hit([x, 0.01, z], [0, 1, 0], 12))
  }
  // On either side of the middle stem.
  for (let z = -180; z <= -158; z += 0.25)
    assert(
      [-23, -22.5, -22.15].some((x) => walkable(x, z)),
      'route at z=' + z,
    )
})

test('Porte d’honneur post tops from both ends and both fixed lenses', () => {
  const posts = (side) =>
    Array.from({ length: 8 }, (_, i) => {
      const x =
          honourPlace.x +
          side *
            (honourGate.inner +
              Math.ceil(i / 2) * honourGate.pitch +
              (i === 7 ? honourGate.last - honourGate.pitch : 0)),
        z = front - Math.floor(i / 2) * honourGate.run
      const tip = hit([x + 0.058, 13, z], [0, -1, 0], 1.5)
      assert(tip && Math.abs(tip.y - 12.64) < 0.03 && !walkable(x, z))
      return tip
    })
  const west = posts(-1),
    east = posts(1)
  function check(id, pts, marks, w, h) {
    const l = survey.find((s) => s.id === id)
    const c = new T.PerspectiveCamera(l.fov, l.aspect, 0.1, 500)
    c.position.set(l.x, l.eye + groundHeight(l.x, l.z), l.z)
    c.rotation.set(l.pitch * rad, -l.yaw * rad, l.roll * rad, 'YXZ')
    c.projectionMatrix.elements[9] = 2 * l.shift
    c.updateMatrixWorld()
    const errors = marks.map(([x, y], i) => {
      const v = pts[i].clone().project(c)
      return Math.hypot(((1 + v.x) * w) / 2 - x, ((1 - v.y) * h) / 2 - y)
    })
    assert(Math.max(...errors) < 51 && Math.hypot(...errors) < 30 * Math.sqrt(errors.length), errors)
  }
  check(
    '696',
    west,
    [
      [2017, 1005],
      [2259, 980],
      [2483, 1031],
      [2740, 1022],
    ],
    3458,
    2265,
  )
  check(
    '696',
    east,
    [
      [1467, 999],
      [1181, 999],
      [1306, 1050],
      [987, 1064],
      [1107, 1138],
      [736, 1142],
      [823, 1239],
    ],
    3458,
    2265,
  )
  check(
    'A46137S',
    west,
    [
      [169, 768],
      [538, 815],
      [861, 702],
      [1217, 759],
    ],
    2560,
    1900,
  )
})
