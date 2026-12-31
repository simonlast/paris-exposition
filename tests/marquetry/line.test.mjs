import assert from 'node:assert/strict'
import test from 'node:test'
import { doublingOf, lineOf } from '../../src/marquetry/line.ts'

test('What was used longest ago stands first, and moves only back', () => {
  const line = lineOf()
  line.put(1, 5000)
  line.put(2, 0)
  line.put(3, 2500)
  line.put(4, 2100)
  assert.deepEqual([...line.walk()], [2, 3, 4, 1])
  assert.equal(line.put(3, 1000), false)
  assert.equal(line.put(2, 9000), true)
  assert.deepEqual([...line.walk()], [3, 4, 1, 2])
  line.delete(4)
  assert.ok(!line.has(4) && line.has(3))
})

test('Whoever is moved on while one walks along is met again there', () => {
  const line = lineOf()
  for (let i = 0; i < 4; i++) line.put(i, 0)
  const met = []
  for (const one of line.walk()) {
    met.push(one)
    if (one === 1) line.put(1, 3000)
    if (one === 2) line.delete(3)
  }
  assert.deepEqual(met, [0, 1, 2, 1])
})

test('What was missed twice as much may wait twice as long', () => {
  const line = lineOf()
  // One place seen a hundred seconds ago and one twenty: a slab and a leaf in each.
  line.put(1, 0, 5)
  line.put(2, 0, 0)
  line.put(3, 80e3, 5)
  line.put(4, 80e3, 0)
  assert.deepEqual([...line.walk(100e3)], [2, 4, 1, 3])
  // Not for ever: an hour later the old slab goes before the leaf that was just seen.
  line.put(4, 3600e3, 0)
  assert.deepEqual([...line.walk(3610e3)], [2, 1, 3, 4])
  // Among equal times the least missed goes first.
  assert.equal(line.put(4, 80e3, 3), true)
  line.put(5, 3600e3, 0)
  assert.deepEqual([...line.walk(3600e3)].slice(-2), [5, 4])
})

test('How much something is missed is told in doublings', () => {
  assert.deepEqual([0, 1, 1.9, 2, 4, 40, 1e9].map(doublingOf), [0, 0, 0, 1, 2, 5, 7])
})
