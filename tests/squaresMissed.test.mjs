import assert from 'node:assert/strict'
import test from 'node:test'
import { squaresMissed } from '../src/renderer/farShade.ts'

// The further on in the list, the nearer.
const missing = (...all) => all.map((i) => ({ i, away: 25 * (8 - i) }))
const order = (told) => [...told].sort((a, b) => b[1] - a[1]).map(([i]) => i)

test('The shade close by is missed most, then what is in view, and the rest comes last, the nearest first', () => {
  const told = squaresMissed(missing(1, 2, 3, 4, 5, 6, 7), [4, 9], [1, 2, 4, 3])
  assert.deepEqual(order(told), [4, 3, 2, 1, 7, 6, 5])
  // So much that in one line (queue.ts) each breaks off what comes after it.
  assert.ok(told.get(4) > 8 * told.get(3) && told.get(1) > 8 * told.get(7))
})
test('What is in view counts by how far off it looks, as shapes do', () => {
  const at = (away) => squaresMissed([{ i: 1, away }], [], [1]).get(1)
  // A plant close by that stands as splinters, ten times as far off as it may be, goes before a street's far end.
  assert.ok(at(100) < 10 && at(100) > 2)
  assert.ok(at(30) > at(100) && at(100) > at(300) && at(5000) === 1)
})
test('Behind a shut door nothing else is asked for', () => {
  assert.deepEqual([...squaresMissed(missing(1, 2, 3, 4), [4], [2], true).keys()], [2, 4])
})
