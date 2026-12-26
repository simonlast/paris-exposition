import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/world/model.ts'
import { toSite } from '../src/places/albert/plan.ts'
import { column, floor, stair, tubs } from '../src/places/albert/tousPlan.ts'
import { tous } from '../src/places/albert/tous.ts'
import { tousInside } from '../src/places/albert/tousRooms.ts'

const site = (x, z) => toSite('IX', x, z)
function walk(path, end, rise = 0.21) {
  let last = groundHeight(...site(...path[0]))
  for (let i = 1; i < path.length; i++) {
    const [p, q] = [path[i - 1], path[i]]
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.05)
    for (let k = 0; k <= n; k++) {
      const at = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]
      assert(walkable(...site(...at)), `blocked at ${at}`)
      const y = groundHeight(...site(...at))
      assert(Math.abs(y - last) <= rise, `step of ${y - last} at ${at}`)
      last = y
    }
  }
  assert(Math.abs(last - end) < 1e-9, `ends at ${last}`)
}
test('Maison de Tous · up the steps into the porch', () => {
  walk(
    [
      [23, 15.85],
      [19.2, 15.85],
      [19.2, 14.8],
      [16, 14.7],
    ],
    floor.loggia,
  )
})
// No photograph shows the rooms, so every door is shut to visitors.
test('Maison de Tous · up to the doors but not in', () => {
  for (const [near, door] of [
    [
      [10.6, 5.2],
      [10.6, 5.88],
    ],
    [
      [19.3, 12.2],
      [18.9, 12.65],
    ],
    [
      [9.2, 17.2],
      [9.2, 16.7],
    ],
  ]) {
    assert(walkable(...site(...near)), `blocked at ${near}`)
    assert(!walkable(...site(...door)), `open at ${door}`)
  }
})
test('Maison de Tous · walls and tubs hold', () => {
  for (const at of [
    [column.x, column.z],
    [17.9, 8.8],
    [19.65, 13.8],
    [14, 16.8],
    [11.8, 17],
    [stair.from - 1, stair.near + 0.1],
    ...tubs,
  ])
    assert(!walkable(...site(...at)), `open at ${at}`)
})
test('Maison de Tous · no point is broken', () => {
  for (const make of [tous, tousInside])
    for (const [finish, part] of make().parts)
      for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
