import assert from 'node:assert/strict'
import test from 'node:test'
import { rows } from '../src/renderer/rows.ts'

test('squares of light share the rows of a picture and never lie on each other', () => {
  const room = rows(4, 100)
  const held = new Map()
  let seed = 7
  const dice = (n) => (seed = (seed * 16807) % 2147483647) % n
  for (let step = 0; step < 5000; step++) {
    if (dice(2)) {
      const count = 1 + dice(20)
      const at = room.take(count)
      if (at >= 0) held.set(at, count)
    } else {
      const [first] = [...held].slice(dice(held.size || 1))
      if (!first) continue
      room.give(...first)
      held.delete(first[0])
    }
    const all = [...held].sort((a, b) => a[0] - b[0])
    let end = 4
    for (const [at, count] of all) {
      assert.ok(at >= end)
      end = at + count
    }
    assert.ok(end <= 100)
  }
  // All that was given back joins up again.
  for (const one of held) room.give(...one)
  assert.equal(room.take(96), 4)
  assert.equal(room.take(1), -1)
})
