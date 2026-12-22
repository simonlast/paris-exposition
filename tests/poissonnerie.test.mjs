import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/model.ts'
import { toSite } from '../src/albert/plan.ts'
import { poissonnerie, poissonnerieInside } from '../src/albert/poissonnerie.ts'
import { kiosk, slab } from '../src/albert/poissonneriePlan.ts'

const site = (x, z) => toSite('IX', x, z)
test('Fishmonger · in by the door up to the counter', () => {
  for (let z = -1; z > slab.z + slab.w / 2 + 0.28; z -= 0.05)
    assert(walkable(...site(12.65, z)), `blocked at ${z}`)
  assert.equal(groundHeight(...site(12.65, -3)), kiosk.floor)
})
test('Fishmonger · windows, corners and counter hold', () => {
  for (const at of [
    [11.4, -2.23],
    [14, -2.23],
    [15.15, -3.4],
    [10.15, -3.4],
    [12.65, -4.72],
    [12.65, slab.z + slab.w / 2],
  ])
    assert(!walkable(...site(...at)), `open at ${at}`)
})
test('Fishmonger · no point is broken', () => {
  for (const make of [poissonnerie, poissonnerieInside])
    for (const [finish, part] of make().parts)
      for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
