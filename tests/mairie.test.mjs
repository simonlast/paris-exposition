import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/world/model.ts'
import { outer } from '../src/places/outer/plan.ts'
import { back, chairs, hall, riser } from '../src/places/albert/mairiePlan.ts'
import { mairie, mairieInside } from '../src/places/albert/mairie.ts'

const { x: X, z: Z, bearing } = outer.Mairie
const a = (bearing * Math.PI) / 180
const site = (u, v) => [X + u * Math.cos(a) - v * Math.sin(a), Z + u * Math.sin(a) + v * Math.cos(a)]

test('Town hall · from the street up the stair into the wedding hall', () => {
  const path = [
    [0.45, 3],
    [0.45, -4.2],
    [-0.6, -5.4],
    [-0.6, -9.1],
    [-3.4, -9.1],
  ]
  let last = groundHeight(...site(...path[0]))
  for (let i = 1; i < path.length; i++) {
    const [p, q] = [path[i - 1], path[i]]
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.05)
    for (let k = 0; k <= n; k++) {
      const at = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]
      assert(walkable(...site(...at)), `blocked at ${at}`)
      const y = groundHeight(...site(...at))
      assert(Math.abs(y - last) <= riser + 0.01, `step at ${at}`)
      last = y
    }
  }
  assert(Math.abs(last - hall) < 1e-9)
})

test('Town hall · walls and furniture hold', () => {
  for (const at of [[3, -0.1], [-3, -3], [5.6, -8], [0, back], [3.5, -9.1], ...chairs])
    assert(!walkable(...site(...at)), `open at ${at}`)
})

test('Town hall · no point is broken', () => {
  for (const make of [mairie, mairieInside])
    for (const [finish, part] of make().parts)
      for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
