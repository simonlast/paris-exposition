import assert from 'node:assert/strict'
import test from 'node:test'
import { rows, tracedCorners } from '../src/renderer/rows.ts'
import { airAcross, airUp, shafts } from '../src/renderer/shafts.ts'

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

test('Only shafts show in the dust, not air that is sunlit all round', () => {
  const air = new Uint8Array(airAcross * airUp * airAcross)
  const at = (x, y, z) => x + airAcross * (y + airUp * z)
  assert.equal(Math.max(...shafts(air.fill(255)).subarray(0, 50000)), 0)
  air.fill(0)
  for (let y = 0; y < airUp; y++)
    for (let x = 50; x < 53; x++) for (let z = 50; z < 53; z++) air[at(x, y, z)] = 255
  const seen = shafts(air)
  assert.ok(seen[at(51, 30, 51)] > 200)
  assert.equal(seen[at(48, 30, 51)], 0)
})

test('a place fades out only towards a side where nothing was traced', () => {
  const corners = tracedCorners(
    [2, 3, 4].flatMap((x) => [2, 3, 4].map((z) => [x, z])),
    8,
  )
  const at = (x, z) => [...corners.subarray((z * 8 + x) * 4, (z * 8 + x) * 4 + 4)]
  assert.deepEqual(at(3, 3), [1, 1, 1, 1])
  assert.deepEqual(at(2, 3), [0, 1, 0, 1])
  assert.deepEqual(at(4, 4), [1, 0, 0, 0])
  assert.deepEqual(at(5, 4), [0, 0, 0, 0])
})
