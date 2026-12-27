import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { coursFrames } from '../src/places/cours/index.ts'
import { holland } from '../src/places/cours/netherlandsPlan.ts'
import grid from '../src/baked/bounceGrid.json' with { type: 'json' }
import { bounceLight } from '../src/renderer/bounce.ts'

const list = (name) => {
  const text = bounceLight.match(new RegExp(`const vec\\d ${name}\\[(\\d+)\\]=vec\\d\\[\\]\\((.*)\\);`))
  const rows = [...text[2].matchAll(/vec\d\(([^)]*)\)/g)].map((m) => m[1].split(',').map(Number))
  assert.equal(rows.length, +text[1], name)
  return rows
}
// What the shader does to find the rooms at a place.
const near = (x, z) => {
  const cuts = list('roomCuts')
  let at = 0
  while (at >= 0) {
    const [axis, cut, low, high] = cuts[at]
    at = (axis ? z : x) < cut ? low : high
  }
  return -1 - at
}

test('every corner of every room finds that room', () => {
  const places = list('roomAt'),
    kinds = list('roomKind'),
    boxes = list('roomBox')
  assert.equal(places.length, grid.rooms.length)
  for (const { name, at, turn, size } of grid.rooms) {
    const a = (turn * Math.PI) / 180
    for (const [u, v] of [-0.499, 0, 0.499].flatMap((u) => [-0.499, 0, 0.499].map((v) => [u, v]))) {
      const x = u * size[0],
        z = v * size[2]
      const first = near(
        at[0] + Math.cos(a) * x + Math.sin(a) * z,
        at[2] - Math.sin(a) * x + Math.cos(a) * z,
      )
      const tried = Array.from({ length: kinds[first][0] }, (_, i) => first + i)
      const found = tried.find(
        (k) => Math.hypot(...places[k].slice(0, 3).map((v, i) => v - at[i])) < 0.001,
      )
      assert(found !== undefined, name)
      assert(Math.abs(boxes[found][0] - Math.cos(a)) < 1e-5, name)
    }
  }
})

// This text is part of nearly every finish, and a card that sees it for the first time reads
// all of it. Written out room by room it took 85 KB, and 340 once translated.
test('a further room adds numbers, not code', () => assert(bounceLight.length < 30_000))

// Its box stood 4.7 m beside the hall, and the wall at the edge flickered between two lights.
test('the light of the Dutch hall lies where the hall is', () => {
  const { hall } = holland
  const { at, turn, size } = grid.rooms.find((r) => r.name === 'Hall of the Netherlands')
  const a = (turn * Math.PI) / 180
  for (const u of [-hall.half, hall.half])
    for (const w of [hall.front, hall.back]) {
      const p = new Vector3(u, 1, w).applyMatrix4(coursFrames().netherlands)
      const [x, z] = [p.x - at[0], p.z - at[2]]
      const [across, along] = [Math.cos(a) * x - Math.sin(a) * z, Math.sin(a) * x + Math.cos(a) * z]
      assert(Math.abs(across) < size[0] / 2 && Math.abs(along) < size[2] / 2, `${across} ${along}`)
      assert(Math.abs(along) > size[2] / 2 - 0.3, 'and ends inside the walls')
    }
})
