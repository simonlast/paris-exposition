import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/world/model.ts'
import { outer } from '../src/places/outer/plan.ts'
import { floor, maquette, pews, rise, sanctuary, table } from '../src/places/albert/eglisePlan.ts'
import { eglise, egliseInside } from '../src/places/albert/eglise.ts'

const { x: X, z: Z, bearing } = outer.Eglise
const a = (bearing * Math.PI) / 180
const site = (u, v) => [X + u * Math.cos(a) - v * Math.sin(a), Z + u * Math.sin(a) + v * Math.cos(a)]
const walk = (from, to) => {
  const n = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.05)
  let last = groundHeight(...site(...from))
  for (let i = 0; i <= n; i++) {
    const p = [from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n]
    assert(walkable(...site(...p)), `blocked at ${p}`)
    const y = groundHeight(...site(...p))
    assert(Math.abs(y - last) <= sanctuary.level + 0.01, `step at ${p}`)
    last = y
  }
  return last
}

test('Village church · in by the door, up the middle and along the rail', () => {
  assert(Math.abs(walk([0, 4], [0, -2.2]) - rise - floor) < 1e-9)
  walk([0, -2.2], [0, -10.2])
  walk([0, -10.2], [-2, -10.1])
  walk([0, -10.2], [2, -10.1])
})

test('Village church · walls, pews, altar and stand hold', () => {
  for (const [u, v] of [
    [2.3, -0.4],
    [4.5, -9],
    [0, -14],
    [table.x, table.front],
    [maquette.x, maquette.z],
    [5.8, -6],
    ...pews.map((p) => [p.x, p.z]),
  ])
    assert(!walkable(...site(u, v)), `open at ${u} ${v}`)
})

test('Village church · no point is broken', () => {
  for (const make of [eglise, egliseInside])
    for (const [finish, part] of make().parts)
      for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
