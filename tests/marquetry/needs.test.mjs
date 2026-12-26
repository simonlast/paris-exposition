import assert from 'node:assert/strict'
import test from 'node:test'
import { count } from '../../src/marquetry/needs.ts'
import { notchOf } from '../../src/marquetry/notches.ts'

test('What a step stands on is needed as much as the step, and each byte counts once', () => {
  // Two shapes. In the first the last step stands on the one before.
  const tables = [
    { step: 0, bytes: [10, 20, 40], under: [[], [], [1]] },
    { step: 3, bytes: [80], under: [[]] },
  ]
  const lists = [
    { at: 0, many: 4, around: false },
    { at: 4, many: 4, around: false },
    // This one was told before the second shape came.
    { at: 8, many: 3, around: true },
  ]
  const got = Float32Array.from([0, 1.2, 3, 0, 0.5, 0, 2, 5, 4, 0, 0])
  const told = count(tables, { got, lists, strain: 1, telling: true })
  assert.deepEqual([...told.needed], [0.5, 3, 3, 5])
  assert.deepEqual([...told.surrounds], [4, 0, 0, 0])
  assert.equal(told.above[notchOf(3)], 60)
  assert.equal(told.above[notchOf(5)], 80)
  assert.equal(
    told.around.reduce((a, b) => a + b),
    10,
  )
  assert.deepEqual(
    told.views.map(({ bytes, alone }) => [bytes, alone]),
    [
      [60, 20],
      [120, 80],
      [10, 10],
    ],
  )
})
