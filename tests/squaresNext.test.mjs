import assert from 'node:assert/strict'
import test from 'node:test'
import { squaresNext } from '../src/renderer/farShade.ts'

// The further on in the list, the nearer.
const missing = (...all) => all.map((i) => ({ i, away: 100 - i }))

test('All shade in view is asked for at once, before any that is not', () => {
  const all = missing(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12)
  assert.deepEqual(squaresNext(all, [[3, 1, 9, 2, 7, 5, 6, 3]], new Set([9])), [3, 1, 2, 7, 5, 6])
  // While one of them is on its way nothing else shares the line with it.
  assert.deepEqual(squaresNext(all, [[3]], new Set([3])), [])
})
test('Then the others come, a few at a time and the nearest first, unless only what is seen may', () => {
  const all = missing(1, 2, 3, 4, 5, 6, 7, 8, 9)
  assert.deepEqual(squaresNext(all, [[20]], new Set()), [9, 8, 7, 6, 5, 4])
  assert.deepEqual(squaresNext(all, [[20]], new Set([9, 8, 7, 6])), [5, 4])
  assert.deepEqual(squaresNext(all, [[20]], new Set(), true), [])
})
test('What stands close by goes before what is only in view, and has the line for itself', () => {
  const all = missing(1, 2, 3, 4, 5, 6)
  assert.deepEqual(
    squaresNext(
      all,
      [
        [4, 5],
        [5, 1, 2],
      ],
      new Set(),
    ),
    [4, 5],
  )
  assert.deepEqual(
    squaresNext(
      all,
      [
        [4, 5],
        [5, 1, 2],
      ],
      new Set([4, 5]),
    ),
    [],
  )
  assert.deepEqual(
    squaresNext(
      missing(1, 2, 3, 6),
      [
        [4, 5],
        [5, 1, 2],
      ],
      new Set(),
    ),
    [1, 2],
  )
})
