import { test } from 'node:test'
import assert from 'node:assert/strict'
import { walkable } from '../src/world/model.ts'
import { toSite } from '../src/places/albert/plan.ts'
import { bazar } from '../src/places/albert/bazar.ts'
import { alongCut, alongStreet, cut } from '../src/places/albert/bazarPlan.ts'

const site = ([x, z]) => toSite('IX', x, z)
test('Bazaar · the street and the shut door', () => {
  assert(walkable(...site(alongCut(cut.wide / 2, 1))), 'no way to the door')
  assert(walkable(...site(alongStreet(3, 1.4))), 'no way along the windows')
  assert(!walkable(...site(alongCut(cut.wide / 2, -0.1))), 'open')
})
test('Bazaar · walls hold', () => {
  for (const at of [[52, 16], [54, 18], [49, 21.5], [51.5, 22], alongStreet(5, -0.1)])
    assert(!walkable(...site(at)), `open at ${at}`)
})
test('Bazaar · no point is broken, and its roof blocks stay low (A47985)', () => {
  let top = 0
  for (const [finish, part] of bazar().parts)
    for (let i = 0; i < part.count * 3; i++) {
      assert(Number.isFinite(part.p[i]), finish)
      if (i % 3 === 1) top = Math.max(top, part.p[i])
    }
  assert(top > 10.65 && top < 10.85, `${top}`)
})
