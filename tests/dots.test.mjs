import assert from 'node:assert/strict'
import test from 'node:test'
import { ratioFor, restOf } from '../src/renderer/dots.ts'

const dots = (w, h, screen, rests) => Math.round((ratioFor(w, h, screen, rests) ** 2 * w * h) / 1e5) / 10
test('a MacBook gets all of its dots at rest, and as many as before in motion', () => {
  assert.equal(ratioFor(1512, 982, 2, true), 2)
  assert.equal(dots(1512, 982, 2, false), 2.4)
  assert.equal(dots(3008, 1692, 2, true), 8.3)
})
test('a screen with one dot for each never changes', () => {
  for (const rests of [true, false]) assert.equal(ratioFor(1920, 1080, 1, rests), 1)
})
test('the eye rests a moment after its last change', () => {
  const rests = restOf()
  assert.equal(rests([1, 2], 0).rests, false)
  assert.equal(rests([1, 2], 149).rests, false)
  assert.equal(rests([1, 2], 150).rests, true)
  assert.equal(rests([1, 3], 160).rests, false)
  assert.equal(rests([1, 3], 200).soon, true)
})
