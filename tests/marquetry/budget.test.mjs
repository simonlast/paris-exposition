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

test('Pictures in time allow more step by step, and one that is late halves it', () => {
  let now = 0
  const budget = budgetOf(() => now)
  const after = (ms) => {
    now += ms
    budget.begin()
    return budget.gives()
  }
  assert.equal(after(0), 1)
  assert.equal(after(17), 1.5)
  for (let i = 0; i < 9; i++) after(17)
  assert.equal(budget.gives(), 4)
  assert.equal(after(33), 2)
  assert.equal(after(33), 1)
  assert.equal(after(60), 1)
  assert.equal(after(17), 1.5)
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

test('A slow page gives each picture more, so that as much of every second goes to what comes', () => {
  const of = (every) => {
    let now = 0
    const budget = budgetOf(() => now)
    for (let i = 0; i < 100; i++) (budget.begin(), (now += every))
    return budget.pace()
  }
  assert.equal(of(8), 1)
  // A flight that only just misses sixty isn't made slower still.
  assert.equal(of(20), 1)
  assert.ok(Math.abs(of(1000 / 30) - 2) < 0.01)
  assert.ok(Math.abs(of(50) - 3) < 0.01)
  assert.equal(of(400), 6)
  // One that stood still changes little.
  let now = 0
  const budget = budgetOf(() => now)
  for (let i = 0; i < 100; i++) (budget.begin(), (now += i === 98 ? 5000 : 16))
  budget.begin()
  assert.ok(budget.pace() < 1.3)
})
