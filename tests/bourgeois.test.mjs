import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/world/model.ts'
import { toSite } from '../src/places/albert/plan.ts'
import { bourgeois } from '../src/places/albert/bourgeois.ts'
import { bourgeoisInside } from '../src/places/albert/bourgeoisHall.ts'
import { fountain, heights } from '../src/places/albert/bourgeoisPlan.ts'

const site = ([x, z]) => toSite('IX', x, z)
test('Bourgeois house · from the square through the porch into the bay', () => {
  const way = [
    [-19.2, 7],
    [-19.2, 10.6],
    [-17.95, 10.7],
    [-16.95, 10.72],
    [-15.6, 10.6],
    [-15.1, 10.6],
    [-14.62, 11.18],
    [-14.55, 12.5],
  ]
  for (let i = 1; i < way.length; i++)
    for (let t = 0; t <= 1; t += 0.05) {
      const at = way[i].map((v, k) => way[i - 1][k] * (1 - t) + v * t)
      assert(walkable(...site(at)), `shut at ${at.map((v) => v.toFixed(2))}`)
    }
  const lift = groundHeight(...site([-15.6, 10.6])) - groundHeight(...site([-15.6, 6.2]))
  assert(Math.abs(lift - heights.floor) < 0.03, `${lift}`)
})
test('Bourgeois house · walls, table, stair, bench and fountain hold', () => {
  for (const at of [
    [-13.5, 9.95],
    [-15.7, 8.2],
    [-21, 12],
    [-16.15, 12],
    [-13.4, 13],
    [-15.8, 7.7],
    [fountain.x, fountain.z],
  ])
    assert(!walkable(...site(at)), `open at ${at}`)
})
test('Bourgeois house · no point is broken', () => {
  for (const make of [bourgeois, bourgeoisInside])
    for (const [finish, part] of make().parts)
      for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
