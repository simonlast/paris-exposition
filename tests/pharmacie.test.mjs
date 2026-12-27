import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/world/model.ts'
import { toSite } from '../src/places/albert/plan.ts'
import { pharmacie } from '../src/places/albert/pharmacie.ts'
import { pharmacieInside } from '../src/places/albert/pharmacieRooms.ts'

const site = (x, z) => toSite('IX', x, z)
// No photograph shows the room behind the shop, so the door is shut.
test('Pharmacy · up the steps to the shut door', () => {
  assert(walkable(...site(66.7, 19)), 'blocked before the door')
  assert(groundHeight(...site(66.35, 19)) > 0.1, 'no step')
  assert(!walkable(...site(65.95, 19)), 'open')
})
test('Pharmacy · walls hold', () => {
  for (const at of [
    [66.4, 20.8],
    [66.4, 16.9],
    [65.95, 18.45],
    [64, 21.9],
    [58, 21.4],
    [57, 18],
  ])
    assert(!walkable(...site(...at)), `open at ${at}`)
})
test('Pharmacy · no point is broken', () => {
  for (const make of [pharmacie, pharmacieInside])
    for (const [finish, part] of make().parts)
      for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
