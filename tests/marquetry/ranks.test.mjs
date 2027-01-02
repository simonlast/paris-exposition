import test from 'node:test'
import assert from 'node:assert/strict'
import {
  firstly,
  foremost,
  gapsWait,
  last,
  offInShade,
  someday,
  turnFor,
  weightOf,
  yieldsInShade,
} from '../../src/marquetry/ranks.ts'

test('where somebody has leapt to, what the eye misses least goes before nearly all the sun misses', () => {
  const eye = 1.1 * weightOf('eye', true)
  assert.ok(eye > 64 * weightOf('sun', true))
  assert.ok(weightOf('sun', true) > weightOf('mirror', true) && weightOf('mirror', true) > 0)
})
test('what nobody misses yet never comes before what some view misses', () => {
  // At the door the shade stood for three seconds behind shapes that stand elsewhere.
  for (const view of ['eye', 'sun', 'mirror']) assert.ok(someday < weightOf(view, true))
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
test('with a full store no shadow gets so coarse that it is the shadow of something else', () => {
  // In dots of its map, whatever a shadow may be off to begin with.
  for (const off of [0.2, 1, 4]) assert.ok(off * yieldsInShade(off) < 7)
  // What is as coarse as that already gives way with the shapes in view and not before.
  assert.equal(yieldsInShade(8), 1)
})
test('while a new place comes the eye and what throws shade into its picture are first, and all else waits', () => {
  for (const who of ['eye', 'goal', 'first', 'cast']) assert.equal(turnFor(who, 1), firstly)
  // Most of what the sun sees throws its shade where nobody looks.
  for (const who of ['sun', 'mirror', 'around', 'ahead', 'outline', 'gaps'])
    assert.equal(turnFor(who, 0.9 * foremost), last)
  // But for what is so plainly wrong where somebody goes that everything waits for it.
  assert.equal(turnFor('outline', foremost + 40), firstly)
})
