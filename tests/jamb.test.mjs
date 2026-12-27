import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { cut, head, jamb, returnSetback, section, sill } from '../src/places/bridge/shops/jamb.ts'
import { matches } from '../src/archive/matches.ts'
import { deck, eastAxis, eastCentral, groundHeight, rad } from '../src/world/model.ts'

const m = matches.find((m) => m.id === 'A45530')
const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
const wall = eastAxis - eastCentral.half
// Work in the jamb's local frame for both visibility and registration.
camera.position.set(m.x - 11.25, m.eye + groundHeight(m.x, m.z) - deck(0, wall), m.z - wall)
camera.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
camera.projectionMatrix.elements[9] = 2 * m.shift
camera.updateMatrixWorld()

// Sample the carved profile through the actual triangles. A second ray
// from the historical eye detects a fold blocking the view of its own lip.
function profile(mesh, side, centre, t) {
  const y = sill + (head - sill) * t
  const points = section(t, true)
  const hit = [2, 4, 6].map((i) => {
    const [x, z] = points[i]
    const origin = new T.Vector3(side * (centre + x), y, 1)
    const ray = new T.Raycaster(origin, new T.Vector3(0, 0, -1))
    const p = ray.intersectObject(mesh)[0]?.point
    assert.ok(p && Math.abs(p.z - z) < 0.004, 'missing cut at ' + origin.toArray())
    assert.ok(p.z > -returnSetback, 'side wall clips the cut')
    if (i !== 4) {
      const d = p.clone().sub(camera.position)
      const eye = new T.Raycaster(camera.position, d.clone().normalize(), 0, d.length() - 0.004)
      assert.equal(eye.intersectObject(mesh).length, 0, 'lip hidden at ' + p.toArray())
    }
    return p
  })
  assert.ok((hit[0].z + hit[2].z) * 0.5 - hit[1].z > 0.004, 'cut must have depth')
  // Guard the chosen maximum as well as the minimum cut. The
  // previous profile drops nearly 34 mm from the higher of the two lips.
  assert.ok(Math.max(hit[0].z, hit[2].z) - hit[1].z < 0.026, 'excessive relief')
  return [hit[0], hit[2]].map((p) => {
    p.project(camera)
    return [1280 * (p.x + 1), 950 * (1 - p.y)]
  })
}

// Centres of the five double highlights on each jamb, bottom to top.
// Coordinates in the 2560 × 1900 plate are [y, inner x, outer x].
const left = [
  [1570, 837, 757],
  [1458, 839, 759],
  [1345, 841, 762],
  [1234, 843, 765],
  [1125, 845, 767],
]
const right = [
  [1646, 1325, 1419],
  [1526, 1327, 1421],
  [1405, 1329, 1423],
  [1285, 1331, 1425],
  [1164, 1333, 1427],
]
test('A45530 · four physical cuts stay visible and open on alternating bends', () => {
  const turns = []
  for (let i = 1; i < 1024; i++) {
    const a = cut((i - 1) / 1024),
      b = cut(i / 1024),
      c = cut((i + 1) / 1024)
    if ((b - a) * (c - b) < 0) turns.push(i / 1024)
  }
  assert.equal(turns.length, 10)
  for (const side of [-1, 1]) {
    const mesh = new T.Mesh(jamb(side, 2, true))
    for (const [j, centre] of [1.66, 2.24].entries()) {
      for (let n = 0; n < 40; n++) profile(mesh, side, centre, (n + 0.5) / 40)
      for (const [i, t] of turns.entries()) {
        const [[x, y], [u, v]] = profile(mesh, side, centre, t)
        const gap = Math.abs(x - u)
        if ((i % 2 === 0) === (side === 1)) {
          const row = (side === 1 ? right : left)[Math.floor(i / 2)]
          // Permit the measured horizontal drift between sill and head
          // but reject a misplaced or reversed cycle.
          assert.ok(
            Math.abs((x + u) / 2 - row[1 + j]) < 15 && Math.abs((y + v) / 2 - row[0]) < 17,
            'off plate at ' + row,
          )
          assert.ok(gap > 5, 'double highlight collapsed')
        } else assert.ok(gap < 5, 'opposing edges should nearly coincide')
      }
    }
  }
})

test('DELZA · shallow roll and cut retain both straight facets', () => {
  for (const side of [-1, 1]) {
    const fine = jamb(side, 2, true)
    const original = jamb(side)

    const p = fine.attributes.position
    const q = original.attributes.position
    let changed = 0
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * side
      const radius = Math.min(Math.abs(x - 1.66), Math.abs(x - 2.24))
      if (radius >= 0.07 - 1e-6) {
        assert.ok(
          Math.abs(x - q.getX(i) * side) < 1e-6 && Math.abs(p.getZ(i) - q.getZ(i)) < 1e-6,
          'broad face moved',
        )
      } else if (Math.abs(p.getZ(i) - q.getZ(i)) > 0.002) changed++
    }
    assert.ok(changed > 0, 'storefront still uses the deeper turret section')
  }
})

test('Jamb templates share polished edges and winding without coupling shop cuts', () => {
  const left = jamb(-1)
  const right = jamb(1)
  const shallow = jamb(-1, 2, true)
  const long = jamb(-1, 4)
  assert.equal(left.index, shallow.index)
  assert.equal(left.attributes.honed, right.attributes.honed)
  assert.equal(left.attributes.honed, shallow.attributes.honed)
  assert.notEqual(left.attributes.position, shallow.attributes.position)
  assert.notEqual(left.attributes.normal, shallow.attributes.normal)
  assert.notEqual(left.attributes.honed, long.attributes.honed)
  assert.notEqual(left.index, long.index)
  const a = left.index.array,
    b = right.index.array
  assert.equal(a.length, b.length)
  for (let i = 0; i < a.length; i += 3) {
    assert.equal(a[i], b[i])
    assert.equal(a[i + 1], b[i + 2])
    assert.equal(a[i + 2], b[i + 1])
  }
})
