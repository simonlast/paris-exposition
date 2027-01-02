import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/world/model.ts'
import { toSite } from '../src/places/albert/plan.ts'
import { boulangerie } from '../src/places/albert/boulangerie.ts'
import { hall } from '../src/places/albert/boulangeriePlan.ts'

const site = ([x, z]) => toSite('IX', x, z)
test('Bakery · from the street between the pillars into the hall', () => {
  // Round the tables and chairs of the terrace, which are solid.
  const way = [
    [-33.8, -2.4],
    [-33.8, 1.6],
    [-34.3, 2.5],
    [-35.5, 3.3],
    [-35.2, 9.2],
  ]
  for (let i = 1; i < way.length; i++)
    for (let t = 0; t <= 1; t += 0.05) {
      const at = way[i].map((v, k) => way[i - 1][k] * (1 - t) + v * t)
      assert(walkable(...site(at)), `shut at ${at.map((v) => v.toFixed(2))}`)
    }
  const lift = groundHeight(...site([-35.2, 6])) - groundHeight(...site([-37.3, -2.4]))
  assert(Math.abs(lift - hall.floor) < 0.03, `${lift}`)
})
test('Bakery · pillars, back wall and oven hold', () => {
  for (const at of [
    [-37.5, 3.7],
    [-33.05, 3.55],
    [-32.95, 8.7],
    [-35, 10.2],
    [-35.3, 13.5],
    [-33.5, 13],
    [-38.6, 3.05],
  ])
    assert(!walkable(...site(at)), `open at ${at}`)
})
test('Bakery · the tea terrace can be reached from the river walk', () => {
  // Up the opening in the low wall, then between the red chairs of A45440, which are solid.
  for (const at of [
    [-37.2, 19],
    [-37.2, 17.4],
    [-37.2, 16.6],
    [-36.4, 16.4],
  ])
    assert(walkable(...site(at)), `shut at ${at}`)
})
test('Bakery · no point is broken', () => {
  for (const [finish, part] of boulangerie().parts)
    for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
