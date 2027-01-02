import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/world/model.ts'
import { outer } from '../src/places/outer/plan.ts'
import { bench, cases, floor, half, patio, side, steps, ways } from '../src/places/outer/espagnePlan.ts'
import { espagne } from '../src/places/outer/espagne.ts'

const { x: X, z: Z, bearing } = outer.Espagne
const a = (bearing * Math.PI) / 180
const site = (u, v) => [X + u * Math.cos(a) - v * Math.sin(a), Z + u * Math.sin(a) + v * Math.cos(a)]
const walk = (from, to) => {
  const n = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.05)
  let last = groundHeight(...site(...from))
  for (let i = 0; i <= n; i++) {
    const p = [from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n]
    assert(walkable(...site(...p)), `blocked at ${p}`)
    const y = groundHeight(...site(...p))
    assert(Math.abs(y - last) <= steps.rise + 0.01, `step at ${p}`)
    last = y
  }
  return last
}

test('Spanish pavilion · in by the porch, round the pool and into the east room', () => {
  walk([0.9, 2.4], [0.05, 0.2])
  assert(Math.abs(walk([0.05, 0.2], [0.05, -3.4]) - floor) < 1e-9)
  walk([0.05, -3.4], [2.9, -3.4])
  const [e, w] = [(ways.east[0][0] + ways.east[0][1]) / 2, (ways.west[0][0] + ways.west[0][1]) / 2]
  walk([2.9, -3.4], [2.9, e])
  walk([2.9, e], [4.7, e])
  walk([-2.9, -3.4], [-2.9, w])
  assert(!walkable(...site(-3.75, w)), 'the curtain to the west room')
})

test('Spanish pavilion · the walls, the side door, pool and furniture hold', () => {
  for (const [u, v] of [
    [half - 0.1, -6],
    [-half + 0.1, side.mid],
    [5.4, -0.1],
    [0, (patio.near + patio.far) / 2],
    [bench.x, bench.z],
    ...cases.map((c) => [c.x, c.z]),
  ])
    assert(!walkable(...site(u, v)), `open at ${u} ${v}`)
})

test('Spanish pavilion · no point is broken', () => {
  for (const [finish, part] of espagne().parts)
    for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
