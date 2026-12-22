import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/model.ts'
import { toSite } from '../src/albert/plan.ts'
import { column, floor, river, stair, tables, tubs } from '../src/albert/tousPlan.ts'
import { tous } from '../src/albert/tous.ts'
import { tousInside } from '../src/albert/tousRooms.ts'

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
test('Maison de Tous · from the street through the tea room and out by the side door', () => {
  walk(
    [
      [10.6, 2],
      [10.6, 7.6],
      [11.8, 7.6],
      [12.2, 9.9],
      [12.7, 10.2],
      [13.3, 10.9],
      [14.6, 10.9],
      [15.4, 11.6],
      [15.4, 12.9],
      [17.9, 12.9],
    ],
    0.2,
  )
})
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
test('Maison de Tous · from the quay into the shop', () => {
  walk(
    [
      [9.6, 19.5],
      [9.55, 16.4],
      [9.6, 14],
      [12, 12.6],
    ],
    river.sill.y,
    0.241,
  )
})
test('Maison de Tous · walls and furniture hold', () => {
  for (const at of [
    [column.x, column.z],
    [17.9, 8.8],
    [19.65, 13.8],
    [14, 16.8],
    [11.8, 17],
    [13.35, 14],
    [stair.from - 1, stair.near + 0.1],
    ...tubs,
    ...tables,
  ])
    assert(!walkable(...site(...at)), `open at ${at}`)
})
test('Maison de Tous · no point is broken', () => {
  for (const make of [tous, tousInside])
    for (const [finish, part] of make().parts)
      for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
