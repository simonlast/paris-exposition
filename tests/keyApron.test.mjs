import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { keyCasting } from '../src/places/bridge/keyCasting.ts'

// Native pixel coordinates relative to the crops in cartouche/apron.md.
// Sample only the casting, separately from the figures and backing iron.
const casting = keyCasting()
const tree = new MeshBVH(casting)
function view(id, x0, y0) {
  const row = readFileSync('research/bridge-survey/cartouche/poses.csv', 'utf8')
    .split('\n')
    .find((line) => line.startsWith(id + ','))
  const [, width, height, x, y, z, yaw, pitch, roll, fov, shift] = row.split(',').map(Number)
  const rad = Math.PI / 180,
    focal = height / (2 * Math.tan((fov * rad) / 2))
  const rotation = new T.Euler(pitch * rad, -yaw * rad, roll * rad, 'YXZ')
  return (u, v) => {
    const direction = new T.Vector3(x0 + u - width / 2, height * (0.5 + shift) - y0 - v, -focal)
    const ray = new T.Ray(new T.Vector3(x, y, z), direction.applyEuler(rotation).normalize())
    const hit = tree.raycastFirst(ray)
    assert.ok(hit, id + ' uncovered at ' + [u, v])
    const color = new T.Color().fromBufferAttribute(casting.attributes.color, hit.face.a)
    return { depth: -20 - hit.point.x, gilt: color.r > 2.3 * color.b }
  }
}
const front = view('c10', 2200, 1060),
  oblique = view('b2', 2050, 1500)

test('The swept bronze lip covers the oar roots and turns up under the stern', () => {
  function lip(view, marks) {
    for (const [x, y] of marks) {
      const surface = view(x, y)
      assert.ok(!surface.gilt && surface.depth > 0.8, 'Missing bronze fold at ' + [x, y])
    }
  }
  lip(front, [
    [220, 353],
    [236, 363],
    [279, 368],
    [300, 372],
    [315, 380],
    [339, 371],
    [354, 369],
    [370, 384],
    [397, 379],
    [418, 374],
    [444, 371],
    [461, 373],
    [489, 363],
  ])
  lip(oblique, [
    [419, 409],
    [445, 418],
    [466, 431],
    [490, 427],
    [525, 440],
    [575, 452],
    [599, 445],
    [623, 454],
    [651, 459],
    [710, 454],
  ])
  for (const [x, y] of [
    [504, 356],
    [550, 298],
    [532, 303],
  ])
    assert.ok(front(x, y).depth > 0.74, 'Open stern')
  assert.ok(front(352, 451).depth < 0.79, 'Apron below the lip must stay recessed')
})

test('The two raised strands across the prow remain separate in both projections', () => {
  for (const [view, u, v] of [
    [front, 166, 291],
    [oblique, 399, 321],
  ]) {
    const bands = []
    for (let y = v - 44; y <= v + 18; y++) {
      const { gilt, depth } = view(u, y)
      if (!gilt || depth < 0.9) continue
      if (bands.at(-1)?.end === y - 1) bands.at(-1).end = y
      else bands.push({ start: y, end: y })
    }
    assert.equal(bands.length, 2)
    assert.ok(bands[1].start - bands[0].end > 6)
    assert.ok(Math.abs(bands[1].end - v) < 12)
  }
})

test('The four visible collars and the afterbody stand clear of the recessed shield field', () => {
  // Small details are resolved in b2 and c10 only. Sample the two
  // native rays independently rather than adjusting either camera.
  for (const [shot, collars, stern] of [
    [
      front,
      [
        [240, 302],
        [321, 300],
        [364, 302],
        [477, 291],
      ],
      [
        [526, 278],
        [534, 283],
        [562, 269],
        [553, 272],
      ],
    ],
    [
      oblique,
      [
        [472, 333],
        [566, 344],
        [605, 345],
        [727, 340],
      ],
      [
        [770, 331],
        [776, 333],
        [786, 341],
        [808, 334],
      ],
    ],
  ]) {
    for (const [u, v] of collars) {
      const hit = shot(u, v)
      assert.ok(hit.gilt && hit.depth > 0.91, 'Oar collar at ' + [u, v])
    }
    for (const [u, v] of stern) {
      const hit = shot(u, v)
      assert.ok(hit.gilt && hit.depth > 0.79, 'Exposed backing at ' + [u, v])
    }
  }
})
