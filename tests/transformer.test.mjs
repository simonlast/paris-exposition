import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/model.ts'
import { toSite } from '../src/albert/plan.ts'
import { lowerQuay, tower } from '../src/albert/quay.ts'
import { lowerQuayWalls } from '../src/albert/quayWalls.ts'
import { cardeHouse } from '../src/albert/carde.ts'
import { transformer } from '../src/outer/transformer.ts'

const site = (u, v) => toSite('IX', u, v)

test('Lower quay · the steps lead down and every wall holds', () => {
  const middle = (lowerQuay.stair.l + lowerQuay.stair.r) / 2
  let last = 1
  for (let v = 24; v < 28.9; v += 0.1) {
    assert(walkable(...site(middle, v)), `steps at ${v}`)
    const y = groundHeight(...site(middle, v))
    assert(y <= last + 1e-9 && last - y < 1.2, `height at ${v}`)
    last = y
  }
  assert.equal(groundHeight(...site(-60, 40)), lowerQuay.floor)
  assert.equal(groundHeight(...site(-60, 24)), 0)
  for (const [u, v] of [
    [-60, 25.8],
    [-60, 28],
    [-20, 28.5],
    [-38, 32],
    [lowerQuay.west, 40],
    [lowerQuay.east, 40],
  ])
    assert(!walkable(...site(u, v)), `wall at ${u} ${v}`)
})

test('Transformer tower · up the steps to a closed door', () => {
  const at = (a, b) => site(tower.x + a, tower.z + b)
  for (const b of [-5, -3.4, -2, -1, -0.5]) assert(walkable(...at(2.1, b)), `steps at ${b}`)
  assert(Math.abs(groundHeight(...at(2.1, -0.6)) - tower.landing) < 1e-9)
  for (const [a, b] of [[2.1, 0.3], [0.3, -2], [3.9, -2.5], [1, 3], tower.lamp])
    assert(!walkable(...at(a, b)), `wall at ${a} ${b}`)
})

test('Transformer tower · no broken point', () => {
  for (const form of [transformer(), lowerQuayWalls(), cardeHouse()])
    for (const [finish, part] of form.parts)
      for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
