import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/world/model.ts'
import { outer } from '../src/places/outer/plan.ts'
import { centre, floor, fromLane, lane, posts, stair } from '../src/places/outer/ussrPlan.ts'
import { ussr } from '../src/places/outer/ussr.ts'

const { x: X, z: Z, bearing } = outer.URSS
const a = (bearing * Math.PI) / 180
const site = (u, v) => [X + u * Math.cos(a) - v * Math.sin(a), Z + u * Math.sin(a) + v * Math.cos(a)]
const way = (s, t) => {
  const { u, v } = fromLane(s, t)
  return site(u, v)
}

test('Soviet pavilion · up the stair, across and down the other side', () => {
  let last = groundHeight(...way(1.7, 1.5)),
    top = 0
  for (let s = 1.7; s < lane.length - 1.7; s += 0.05) {
    assert(walkable(...way(s, lane.wide / 2)), `way at ${s}`)
    const y = groundHeight(...way(s, lane.wide / 2))
    assert(Math.abs(y - last) <= stair.rise + 0.01, `step at ${s}`)
    last = y
    top = Math.max(top, y)
  }
  assert(Math.abs(top - floor) < 1e-9)
  assert(last < 1)
})

// No picture shows the rooms, so both doors are shut.
test('Soviet pavilion · doors, walls and the tower hold', () => {
  assert(walkable(...site(-1.5, 1)), 'before the west door')
  assert(walkable(...way(19.15, 1.5)), 'before the upper door')
  assert(!walkable(...site(0, 1)), 'west door')
  assert(!walkable(...way(19.15, lane.wide + 0.1)), 'upper door')
  for (const [u, v] of [[0, 3], [0, 7], [6, 0], ...posts])
    assert(!walkable(...site(u, v)), `wall at ${u} ${v}`)
})

test('Soviet pavilion · the plan is the same turned half round, and no point is broken', () => {
  const p = fromLane(lane.length, lane.wide)
  assert(Math.hypot(p.u - 2 * centre.x, p.v - (2 * centre.z - 8.82)) < 0.05)
  for (const [finish, part] of ussr().parts)
    for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
