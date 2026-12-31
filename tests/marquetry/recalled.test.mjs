import assert from 'node:assert/strict'
import { test } from 'node:test'
import { memoryOf } from '../../src/marquetry/recalled.ts'

const view = (x) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1]
const [few, all] = ['900,585', '1800,1170']
const forgets = { recalls: true, forgets: true },
  goesOn = { recalls: true, forgets: false },
  leavesAlone = { recalls: false, forgets: false }

test('What showed is still known after a rest with all dots', () => {
  const memory = memoryOf()
  assert.deepEqual(memory.next(few, view(0)), forgets)
  assert.deepEqual(memory.next(few, view(1)), goesOn)
  for (let i = 0; i < 40; i++) assert.deepEqual(memory.next(all, view(1)), leavesAlone)
  assert.deepEqual(memory.next(few, view(1.1)), goesOn)
})

test('It is forgotten once the view was another one at rest, or the dots change on the way', () => {
  const memory = memoryOf()
  memory.next(few, view(0))
  assert.deepEqual(memory.next(all, view(0)), leavesAlone)
  // A leap.
  assert.deepEqual(memory.next(all, view(50)), forgets)
  assert.deepEqual(memory.next(few, view(50.1)), forgets)
  assert.deepEqual(memory.next('1000,650', view(50.2)), forgets)
})
