import test from 'node:test'
import assert from 'node:assert/strict'
import {
  firstly,
  gapsWait,
  last,
  offInShade,
  then,
  turnFor,
  weightOf,
} from '../../src/marquetry/ranks.ts'
import { foremost } from '../../src/marquetry/wishes.ts'

test('where somebody has leapt to, what the eye misses least goes before nearly all the sun misses', () => {
  const eye = 1.1 * weightOf('eye', true)
  assert.ok(eye > 64 * weightOf('sun', true))
  assert.ok(weightOf('sun', true) > weightOf('mirror', true) && weightOf('mirror', true) > 0)
})
test('once the picture is there all count the same', () => {
  for (const view of ['eye', 'sun', 'mirror']) assert.equal(weightOf(view, false), 1)
})
test('gaps wait as long as something stands before a new place, and otherwise only for a second', () => {
  assert.ok(gapsWait(true, 85, true))
  assert.ok(gapsWait(true, 40, false))
  assert.ok(!gapsWait(true, 85, false))
  assert.ok(!gapsWait(false, 10, true))
})
test('a map of the sun that is kept stays fine, however rough other shadows may be', () => {
  for (const shade of [undefined, 2, 4]) assert.equal(offInShade(true, shade, 4), 0.2)
  assert.equal(offInShade(false, 4, 4), 4)
  assert.equal(offInShade(false, undefined, 1), 0.2)
})
test('while a new place comes the eye is first, what throws shade into its picture second, and all else waits', () => {
  for (const who of ['eye', 'goal', 'first']) assert.equal(turnFor(who, 1), firstly)
  assert.equal(turnFor('cast', 50), then)
  // Most of what the sun sees throws its shade where nobody looks.
  for (const who of ['sun', 'mirror', 'around', 'ahead', 'outline', 'gaps'])
    assert.equal(turnFor(who, 0.9 * foremost), last)
  // But for what is so plainly wrong where somebody goes that everything waits for it.
  assert.equal(turnFor('outline', foremost + 40), firstly)
})
