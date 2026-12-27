import test from 'node:test'
import assert from 'node:assert/strict'
import { outer } from '../src/places/outer/plan.ts'
import { centralHit, east, high, rooms, step } from '../src/places/outer/centralPlan.ts'
import { northTrees } from '../src/plants/northTrees.ts'

test('The exchange is solid, and its step is free', () => {
  for (const [x, z] of [
    [0, 0],
    [-5.6, 0],
    [3.5, 5],
    [-3.3, 5.2],
  ])
    assert.ok(centralHit(x, z), `(${x}, ${z})`)
  for (const [x, z] of [
    [-5.5, 6],
    [step.x + 0.3, 0],
    [0, 7],
    [5, 6],
  ])
    assert.ok(!centralHit(x, z), `(${x}, ${z})`)
})
test('Both halves of the plan match', () => {
  for (const line of [high, rooms])
    for (const [x, z] of line)
      assert.ok(
        line.some(([a, b]) => Math.hypot(a - x, b + z) < 1e-9),
        `(${x}, ${z})`,
      )
  assert.ok(east.x > east.wall)
})
test('No tree stands in the exchange or the post office', () => {
  const trees = typeof northTrees === 'function' ? northTrees() : northTrees
  const { x, z } = outer['Central téléphonique']
  assert.ok(trees.every((t) => Math.hypot(t.x - x, t.z - z) > 8))
})
