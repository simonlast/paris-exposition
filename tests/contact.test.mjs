import { test } from 'node:test'
import assert from 'node:assert/strict'
import { matches } from '../src/archive/matches.ts'
import { pavilionContact } from '../src/world/model.ts'
test('Contact shading reaches all five pavilion lenses and their walkable starting points', () => {
  for (const id of ['A47102S', 'A47152S', 'A45587S', 'A45534', 'A45536']) {
    const { x, z, y, eye } = matches.find((m) => m.id === id)
    for (const h of [y, eye]) assert.equal(pavilionContact(x, z, h), 1, id)
  }
})
test('Pavilion shading fades continuously on approach and skips the distant river and overhead map', () => {
  assert.equal(pavilionContact(-103, 10, 7), 0)
  assert.equal(pavilionContact(41, 111, 22), 0)
  let last = 0
  for (let z = 20; z < 120; z += 0.1) {
    const weight = pavilionContact(41, z, 1.72)
    assert.ok(weight >= last && weight - last <= 0.01501)
    last = weight
  }
  assert.equal(last, 1)
})
