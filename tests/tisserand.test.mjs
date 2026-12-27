import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/world/model.ts'
import { toSite } from '../src/places/albert/plan.ts'
import { tisserand } from '../src/places/albert/tisserand.ts'
import { tisserandInside } from '../src/places/albert/tisserandHall.ts'
import { heights } from '../src/places/albert/tisserandPlan.ts'

const site = ([x, z]) => toSite('IX', x, z)
test("Weaver's house · from the square through the porch into the dining room", () => {
  const way = [
    [-11.4, 6],
    [-11.4, 10],
    [-11.35, 12.6],
    [-8.6, 12.55],
    [-7.3, 12.5],
    [-7.3, 15.3],
  ]
  for (let i = 1; i < way.length; i++)
    for (let t = 0; t <= 1; t += 0.05) {
      const at = way[i].map((v, k) => way[i - 1][k] * (1 - t) + v * t)
      assert(walkable(...site(at)), `shut at ${at.map((v) => v.toFixed(2))}`)
    }
  const lift = groundHeight(...site([-7.3, 14])) - groundHeight(...site([-11.4, 6]))
  assert(Math.abs(lift - heights.floor) < 0.03, `${lift}`)
})
test("Weaver's house · walls, workshop, table and hearth hold", () => {
  for (const at of [
    [-7, 8],
    [-6, 10.5],
    [-8.7, 7.2],
    [-5.94, 13.8],
    [-4.2, 13.9],
    [-10, 15],
    [-6, 17],
  ])
    assert(!walkable(...site(at)), `open at ${at}`)
})
test("Weaver's house · no point is broken", () => {
  for (const make of [tisserand, tisserandInside])
    for (const [finish, part] of make().parts)
      for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
