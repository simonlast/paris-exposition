import { test } from 'node:test'
import assert from 'node:assert/strict'
import { walkable } from '../src/world/model.ts'
import { toSite } from '../src/places/albert/plan.ts'
import { poissonnerie, poissonnerieInside } from '../src/places/albert/poissonnerie.ts'

const site = (x, z) => toSite('IX', x, z)
// No photograph shows the inside, so the door is shut.
test('Fishmonger · door, windows and corners hold', () => {
  for (const at of [
    [11.4, -2.23],
    [14, -2.23],
    [15.15, -3.4],
    [10.15, -3.4],
    [12.65, -4.72],
    [12.65, -2.23],
  ])
    assert(!walkable(...site(...at)), `open at ${at}`)
})
test('Fishmonger · no point is broken', () => {
  for (const make of [poissonnerie, poissonnerieInside])
    for (const [finish, part] of make().parts)
      for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
