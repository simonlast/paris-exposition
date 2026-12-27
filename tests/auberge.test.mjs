import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/world/model.ts'
import { toSite } from '../src/places/albert/plan.ts'
import { auberge, aubergeInside } from '../src/places/albert/auberge.ts'
import { floor } from '../src/places/albert/aubergePlan.ts'

const site = ([x, z]) => toSite('IX', x, z)
test('Inn · from the square over the terrace into the open room', () => {
  const way = [
    [-17.5, 5.2],
    [-22.5, 5.2],
    [-25.4, 5.2],
    [-25.4, 7.9],
  ]
  for (let i = 1; i < way.length; i++)
    for (let t = 0; t <= 1; t += 0.05) {
      const at = way[i].map((v, k) => way[i - 1][k] * (1 - t) + v * t)
      assert(walkable(...site(at)), `shut at ${at.map((v) => v.toFixed(2))}`)
    }
  const lift = groundHeight(...site([-25.4, 5.2])) - groundHeight(...site([-17.5, 5.2]))
  assert(Math.abs(lift - floor) < 0.03, `${lift}`)
})
test('Inn · walls, tables and closed doors hold', () => {
  for (const at of [
    [-23.5, 8],
    [-24.5, 8.75],
    [-25.4, 2.7],
    [-30.3, 2.7],
    [-29.2, 17.3],
    [-25.4, 14],
    [-22.3, 12],
  ])
    assert(!walkable(...site(at)), `open at ${at}`)
})
test('Inn · no point is broken', () => {
  for (const make of [auberge, aubergeInside])
    for (const [finish, part] of make().parts)
      for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
