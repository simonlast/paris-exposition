import assert from 'node:assert/strict'
import test from 'node:test'
import { formFor } from '../src/renderer/standIns.ts'

const show = (want, had, offs) => formFor(want, had, offs.length, (i) => offs[i])

test('a tree keeps its trunk until the finer one can be drawn', () => {
  assert.equal(show(1, 2, [Infinity, Infinity, 1, 1]), 2)
  assert.equal(show(1, 2, [Infinity, 40, 2, 1]), 2)
  assert.equal(show(1, 2, [Infinity, 2.5, 2, 1]), 1)
})
test('whoever leaps there gets the nearest one that is good, or else the best', () => {
  assert.equal(show(1, -1, [Infinity, Infinity, Infinity, 2]), 3)
  assert.equal(show(3, -1, [Infinity, 1, 9, Infinity, 9]), 1)
  assert.equal(show(1, -1, [Infinity, 50, 20, 30]), 2)
})
test('two forms never take turns', () => {
  // One step closer, and what is shown is a little rough before the rest of it has come.
  assert.equal(show(1, 1, [Infinity, 6, 1]), 1)
  assert.equal(show(0, 2, [90, 40, 30, 20]), 2)
})
test('everything as it is due where all shapes are whole', () => {
  for (const want of [0, 3, 7])
    assert.equal(
      formFor(want, 5, 8, () => 0),
      want,
    )
})
