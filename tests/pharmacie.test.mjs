import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/model.ts'
import { toSite } from '../src/albert/plan.ts'
import { pharmacie } from '../src/albert/pharmacie.ts'
import { pharmacieInside } from '../src/albert/pharmacieRooms.ts'
import { counter, shop } from '../src/albert/pharmaciePlan.ts'

const site = (x, z) => toSite('IX', x, z)
test('Pharmacy · in from the street by the open leaf', () => {
  const path = [
    [68.5, 19.17],
    [65, 19.17],
    [63.5, 19.8],
  ]
  let last = groundHeight(...site(...path[0]))
  for (let i = 1; i < path.length; i++) {
    const [p, q] = [path[i - 1], path[i]]
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.05)
    for (let k = 0; k <= n; k++) {
      const at = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]
      assert(walkable(...site(...at)), `blocked at ${at}`)
      const y = groundHeight(...site(...at))
      assert(Math.abs(y - last) <= 0.21, `step of ${y - last} at ${at}`)
      last = y
    }
  }
  assert(Math.abs(last - shop.floor) < 1e-9, `ends at ${last}`)
})
test('Pharmacy · walls, the closed leaf and the counter hold', () => {
  for (const at of [
    [66.4, 20.8],
    [66.4, 16.9],
    [65.95, 18.45],
    [64, 21.9],
    [63.9, counter.z],
    [58, 21.4],
    [57, 18],
  ])
    assert(!walkable(...site(...at)), `open at ${at}`)
})
test('Pharmacy · no point is broken', () => {
  for (const make of [pharmacie, pharmacieInside])
    for (const [finish, part] of make().parts)
      for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
