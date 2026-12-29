import assert from 'node:assert/strict'
import { test } from 'node:test'
import { oncePerMark } from '../../tools/drawnFile.mjs'

test('Two shapes with one mark are written as one, with the steps of both', () => {
  const steps = [
    [
      [1, 'a'],
      [0, 2],
      [5, 1],
    ],
    [[2, 'b'], [0], [3]],
    [
      [1, 'a'],
      [1, 2],
      [4, 2],
    ],
  ]
  assert.deepEqual(oncePerMark(steps), [
    [
      [1, 'a'],
      [0, 1, 2],
      [5, 4, 2],
    ],
    [[2, 'b'], [0], [3]],
  ])
  assert.equal(oncePerMark([steps[0], [[1, 'a'], [1]]])[0][2], undefined)
})
