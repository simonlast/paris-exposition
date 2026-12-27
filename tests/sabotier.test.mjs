import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/world/model.ts'
import { toSite } from '../src/places/albert/plan.ts'
import { sabotier } from '../src/places/albert/sabotier.ts'

const site = (x, z) => toSite('IX', x, z)
test("Clog-maker's house · under the balcony to the shut door", () => {
  for (const at of [
    [67, 11],
    [65, 11],
    [63, 10.2],
    [61.7, 10.4],
  ])
    assert(walkable(...site(...at)), `blocked at ${at}`)
  assert(groundHeight(...site(63, 10.2)) > 0.02, 'no slab')
  assert(!walkable(...site(61.7, 10.95)), 'open')
})
test("Clog-maker's house · walls, post and glass case hold", () => {
  for (const at of [
    [65.6, 9.3],
    [65.5, 14],
    [60, 9.2],
    [56.6, 11.6],
    [54.5, 14],
    [62, 15.4],
  ])
    assert(!walkable(...site(...at)), `open at ${at}`)
})
test("Clog-maker's house · no point is broken, and none stands higher than the ridge", () => {
  let top = 0
  for (const [finish, part] of sabotier().parts)
    for (let i = 0; i < part.count * 3; i++) {
      assert(Number.isFinite(part.p[i]), finish)
      if (i % 3 === 1) top = Math.max(top, part.p[i])
    }
  assert(top > 7.8 && top < 8.7, `${top}`)
})
