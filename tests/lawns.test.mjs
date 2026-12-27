import test from 'node:test'
import assert from 'node:assert/strict'
import { eyeLevel, standHeight, walkable, walkingEye, walkStep } from '../src/world/model.ts'
import { leads } from '../src/app/flight.ts'
import { lawnHeight, lawnRoom } from '../src/ground/lawnGround.ts'
import { eastern, place, shafts, tubs, turf, western } from '../src/places/lambert/lambertSites.ts'

const away = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
// Walks from point to point in even strides. The eye may not jolt on the way.
function walk(path, stride) {
  const v = { x: path[0][0], z: path[0][1], y: walkingEye, yaw: 0, pitch: 0 }
  let eye = eyeLevel(v)
  for (const to of path.slice(1))
    for (let i = 0; away([v.x, v.z], to) > stride; i++) {
      const d = away([v.x, v.z], to)
      walkStep(v, ((to[0] - v.x) / d) * stride, ((to[1] - v.z) / d) * stride)
      assert.ok(i < 4000, `caught at ${v.x}, ${v.z}`)
      const next = eyeLevel(v)
      assert.ok(
        Math.abs(next - eye) < stride * 0.75 + 0.002,
        `a jolt of ${next - eye} at ${v.x}, ${v.z}`,
      )
      eye = next
    }
  return v
}

// Up from the walk, along the grass and off again on another side.
const ways = {
  "Lambert's western garden": [
    // Beside the loose chairs of A45591S, which stand by the kerb from z 174 on.
    [-8, 172],
    [-15.1, 172],
    [-15.1, 159.6],
    [-17, 159.6],
    [-17, 157],
  ],
  "Lambert's eastern garden": [
    [8, 168],
    [14.2, 168],
    [14.2, 160],
    [17, 159.4],
    [17, 156.8],
  ],
  "the lawn behind Lambert's western trellis": [
    [-41, 166],
    [-36.25, 166.3],
    [-36.25, 169],
    [-34, 172],
    [-28, 172],
  ],
  "the lawn behind Lambert's eastern trellis": [
    [40, 178.3],
    [34.15, 176.9],
    [34.15, 174.1],
    [32, 172],
    [27, 172],
  ],
  'the lawn before the Grand Palais': [
    [-32, -206],
    [-27, -206],
    [-20, -206],
    [-10, -206],
  ],
  "the garden of L'Esprit Nouveau": [
    [-148.2, -188],
    [-148.2, -199],
    [-140, -206],
    [-136, -208],
  ],
}
for (const [name, way] of Object.entries(ways))
  for (const stride of [0.03, 0.12])
    test(`One can cross ${name} on the grass in strides of ${stride} m`, () => {
      assert.ok(
        way.some(([x, z]) => lawnRoom(x, z)),
        'the way touches grass',
      )
      walk(way, stride)
      walk(way.toReversed(), stride)
    })

test('Feet stand on the turf, not under it', () => {
  for (const g of [eastern, western])
    for (const [u, v] of [
      [14.5, 0],
      [15, 5],
      [14.8, -4],
    ]) {
      const [x, z] = place(g, u, v)
      assert.ok(
        Math.abs(standHeight(x, z) - turf(u, v)) < 0.05,
        `${g.name} ${u} ${v}: ${standHeight(x, z)} ${turf(u, v)}`,
      )
    }
})

test('Flowers, tubs, shafts and hedges on the grass still stop a visitor', () => {
  for (const g of [eastern, western]) {
    for (const t of tubs[g.name]) assert.ok(!walkable(...place(g, t.u, t.v)), `tub ${t.u} ${t.v}`)
    for (const s of shafts) assert.ok(!walkable(...place(g, s.u, s.v)), `shaft ${s.u} ${s.v}`)
  }
})

test('Every lawn that can be stepped on can be left again', () => {
  let n = 0
  for (let x = -840; x < 413; x += 1.9)
    for (let z = -410; z < 620; z += 1.9) {
      if (!lawnRoom(x, z) || !walkable(x, z)) continue
      n++
      assert.ok(lawnHeight(x, z) !== undefined)
      if (n % 3 === 0) assert.ok(leads(x, z, 45), `shut in at ${x}, ${z}`)
    }
  assert.ok(n > 1200, `${n} places on grass`)
})
