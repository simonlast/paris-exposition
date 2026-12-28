import { test } from 'node:test'
import assert from 'node:assert/strict'
import { walkable } from '../src/world/model.ts'
import { bretagne, gardenHeight, outer, outerSize } from '../src/places/outer/plan.ts'
import { bretonHouse } from '../src/places/outer/bretagne.ts'

const site = (u, v) => {
  const { x, z, bearing } = outer.Bretagne,
    a = (bearing * Math.PI) / 180,
    k = outerSize.Bretagne
  return [x + k * (u * Math.cos(a) - v * Math.sin(a)), z + k * (u * Math.sin(a) + v * Math.cos(a))]
}

test('Bretagne · the steps lead to the door and the walls hold', () => {
  let last = 0
  for (let u = 2.4; u < 7.5; u += 0.05) {
    assert(walkable(...site(u, 0.9)), `step at ${u}`)
    const y = gardenHeight(...site(u, 0.9)) ?? 0
    assert(y - last < 0.2 && y >= last)
    last = y
  }
  assert(Math.abs(last - outerSize.Bretagne * bretagne.steps.rise * bretagne.steps.count) < 1e-6)
  for (const [u, v] of [
    [5, -3],
    [14, -10],
    [16, -8],
    [1, -21],
    [7, 1.95],
  ])
    assert(!walkable(...site(u, v)), `wall at ${u} ${v}`)
  for (const [u, v] of [
    [-3, -10],
    [19, -10],
    // Between the tables of the bakery's tea terrace next door.
    [15, -25.4],
    [12, 4],
  ])
    assert(walkable(...site(u, v)), `ground at ${u} ${v}`)
})

test('Bretagne · no part of the house has a broken point', () => {
  for (const [finish, part] of bretonHouse().parts)
    for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
