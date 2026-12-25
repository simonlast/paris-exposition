import { test } from 'node:test'
import assert from 'node:assert/strict'
import { walkable } from '../src/world/model.ts'
import { berryTrees, outer } from '../src/places/outer/plan.ts'
import { berryFarm } from '../src/places/outer/berry.ts'

const site = (u, v) => {
  const { x, z, bearing } = outer.Berry,
    a = (bearing * Math.PI) / 180
  return [x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a)]
}

test('Berry · the cart gate leads into the court and the walls hold', () => {
  for (const [u, v] of [
    [7.2, 3],
    [7.2, 0],
    [7.2, -1],
    [5, -5],
    [-1.5, -5],
    [1.2, -7.6],
    [4, -12],
    [-3, -18],
    [15, -18],
  ])
    assert(walkable(...site(u, v)), `ground at ${u} ${v}`)
  for (const [u, v] of [
    [-2, -2],
    [-6, -6],
    [-2, -9],
    [3, 0],
    [11, 0],
    [16, -5],
    [12.5, -9],
    [2, -9.4],
    [0.5, -9.1],
    ...berryTrees,
  ])
    assert(!walkable(...site(u, v)), `wall at ${u} ${v}`)
})

test('Berry · no part of the farm has a broken point', () => {
  for (const [finish, part] of berryFarm().parts)
    for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
