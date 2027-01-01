import assert from 'node:assert/strict'
import test from 'node:test'
import { atHandOf } from '../../src/marquetry/atHand.ts'

const parcel = (words) => ({ data: new Uint32Array(words), at: new Uint32Array(2) })

test('What came first goes once there is too much, and its room is given back', () => {
  const some = atHandOf(100)
  const [a, b, c] = [parcel(10), parcel(10), parcel(10)]
  some.keep(1, a)
  some.keep(2, b)
  some.keep(3, c)
  assert.equal(some.bytes(), 80)
  assert.ok(a.data.buffer.detached && !b.data.buffer.detached)
  assert.equal(some.take(1), undefined)
})
test('Nobody empties what was taken out', () => {
  const some = atHandOf(100)
  const [a, b, c] = [parcel(20), parcel(20), parcel(20)]
  some.keep(1, a)
  assert.equal(some.take(1), a)
  some.keep(2, b)
  some.keep(3, c)
  assert.equal(a.data.length, 20)
  // Put back, it is the last to go.
  some.keep(1, a)
  assert.ok(!a.data.buffer.detached && c.data.buffer.detached)
  assert.equal(some.bytes(), 80)
})
test('The same one twice counts once, and another in its place frees the first', () => {
  const some = atHandOf(1000)
  const [a, b] = [parcel(10), parcel(20)]
  some.keep(1, a)
  some.keep(1, a)
  assert.equal(some.bytes(), 40)
  some.keep(1, b)
  assert.equal(some.bytes(), 80)
  assert.ok(a.data.buffer.detached)
})
