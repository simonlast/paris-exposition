import assert from 'node:assert/strict'
import test from 'node:test'
import { budgetOf } from '../../src/marquetry/budget.ts'

test('A picture with much to do gives little, and together it is as much as before', () => {
  let now = 0
  const budget = budgetOf(() => now)
  assert.equal(budget.part(), 1)
  // Every fourth picture draws a mirror as well.
  const took = [6, 6, 6, 14]
  const parts = Array.from({ length: 400 }, (_, i) => {
    now += 20
    budget.begin()
    now += took[i % 4]
    return budget.part()
  }).slice(200)
  assert.ok(Math.max(...parts.filter((_, i) => i % 4 === 3)) < 0.5)
  assert.ok(Math.min(...parts.filter((_, i) => i % 4 !== 3)) > 1.1)
  const mean = parts.reduce((a, b) => a + b) / parts.length
  assert.ok(Math.abs(mean - 1) < 0.05, `${mean}`)
})
test('One picture that stood still changes little for those after it', () => {
  let now = 0
  const budget = budgetOf(() => now)
  const one = (took) => {
    budget.begin()
    now += took
    return budget.part()
  }
  for (let i = 0; i < 50; i++) one(8)
  assert.equal(one(5000), 0.25)
  assert.ok(one(8) < 1.2)
})

test('What is left of a picture falls as it works, down to the least', () => {
  let now = 0
  const budget = budgetOf(() => now)
  assert.equal(budget.left(10, 2), 10)
  budget.begin()
  now = 4
  assert.equal(budget.left(10, 2), 6)
  now = 30
  assert.equal(budget.left(10, 2), 2)
})
