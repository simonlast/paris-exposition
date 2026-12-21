import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { honour } from '../src/honour.ts'
import { group, flush } from '../src/kit.ts'
import { clockGrove, places, walkable, rad } from '../src/model.ts'
import { survey } from '../src/northSurvey.ts'

const p = places.find((p) => p.ref === 'H')
const scene = new T.Scene()
group(p.x, 0, p.z, 0, honour)
flush(scene, new T.MeshStandardMaterial())
scene.updateMatrixWorld()
function hit(origin, direction, length) {
  const ray = new T.Raycaster(new T.Vector3(...origin), new T.Vector3(...direction), 0, length)
  return ray.intersectObjects(scene.children)[0]?.point
}

test('Porte d’honneur keeps eight openings and a broad central route through six pierced returns', () => {
  for (const x of [-4, 0, 7]) {
    assert(!hit([x, 1.62, -202], [0, 0, 1], 44))
    for (let i = -202; i <= -158; i++) assert(walkable(x, i))
  }
  for (const sign of [-1, 1])
    for (let j = 0; j < 4; j++) {
      const x = 1.44 + sign * (10.82 + j * 6.74),
        z = -164 - j * 11.4
      for (const dx of [-1, 0, 1]) {
        assert(!hit([x + dx, 1.62, z - 2], [0, 0, 1], 4))
        for (const dz of [-1, 0, 1]) assert(walkable(x + dx, z + dz))
      }
      assert(hit([x, 5, z - 2], [0, 0, 1], 4))
      if (j === 3) continue
      assert(!walkable(x + sign * 3.37, z - 5.7))
      assert(hit([x, 1, z - 5.7], [sign, 0, 0], 4))
      // Trace an oblique sample across the openwork, clear of the solid base and coping.
      let strikes = 0
      for (let i = 0; i < 80; i++) {
        const origin = [x, 1.8 + i * 0.059, z - 1.27 - i * 0.113]
        if (hit(origin, [sign, 0, 0], 4)) strikes++
      }
      assert(strikes >= 12 && strikes <= 52, strikes)
    }
  assert(walkable(-27.55, -186.8), 'Tourisme clearance')
})

test('Tourisme · three stems clear the through route between portal and hall', () => {
  for (const { x, z } of clockGrove) {
    assert(!walkable(x, z))
    assert(!hit([x, 0.01, z], [0, 1, 0], 12))
  }
  for (let z = -187; z <= -158; z += 0.25) assert(walkable(-22.15, z), 'route at z=' + z)
})

test('Porte d’honneur post tops from both ends and both fixed lenses', () => {
  const posts = (side) =>
    Array.from({ length: 8 }, (_, i) => {
      const x = 1.44 + side * (7.45 + Math.ceil(i / 2) * 6.74),
        z = -164 - Math.floor(i / 2) * 11.4
      const tip = hit([x, 13, z], [0, -1, 0], 1.5)
      assert(tip && Math.abs(tip.y - 12.2) < 0.01 && !walkable(x, z))
      return tip
    })
  const west = posts(-1),
    east = posts(1)
  function check(id, pts, marks, w, h) {
    const l = survey.find((s) => s.id === id)
    const c = new T.PerspectiveCamera(l.fov, l.aspect, 0.1, 500)
    c.position.set(l.x, l.eye, l.z)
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
