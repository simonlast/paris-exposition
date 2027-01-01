import assert from 'node:assert/strict'
import test from 'node:test'
import { lineOf } from '../../src/marquetry/line.ts'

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
