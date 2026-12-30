import assert from 'node:assert/strict'
import test from 'node:test'
import { roomIn } from '../../src/marquetry/room.ts'
import { across } from '../../src/marquetry/sheet.ts'
import { tall } from '../../src/marquetry/shelves.ts'

const part = 8
function dice(seed) {
  return () => (seed = (seed * 48271) % 2147483647) / 2147483647
}
/** Steps of a few pieces come one after the other, and the oldest go where there is no room. */
function filled(rows, turns) {
  const random = dice(7)
  const room = roomIn(rows)
  const taken = new Uint8Array((rows * across) / part)
  const steps = []
  let used = 0,
    least = Infinity,
    tries = 0,
    longs = 0
  for (let turn = 0; turn < turns; turn++) {
    const step = []
    for (let i = 0; i < 4; i++) {
      // Now and then one that is longer than a row.
      const long = random() < 0.01
      const texels = long
        ? across + 1 + Math.floor(700 * random())
        : 150 + Math.floor(1500 * random() ** 2)
      let at = room.take(texels)
      if (at === undefined) least = Math.min(least, used)
      while (at === undefined) {
        if (long) longs++
        tries++
        for (const [at, texels] of steps.shift()) {
          room.give(at, texels)
          used -= room.size(texels)
          taken.fill(0, at / part, (at + room.size(texels)) / part)
        }
        at = room.take(texels)
      }
      const [from, to] = [at / part, (at + room.size(texels)) / part]
      assert.ok(to <= taken.length)
      assert.ok(taken.subarray(from, to).every((one) => !one))
      taken.fill(1, from, to)
      used += room.size(texels)
      step.push([at, texels])
    }
    steps.push(step)
  }
  return { room, steps, least: least / (rows * across), tries: tries / turns, longs }
}

test('Nothing lies on another, and all is free again in the end', () => {
  const { room, steps } = filled(20, 4000)
  assert.equal(room.rows(), 20)
  for (const step of steps) for (const one of step) room.give(...one)
  assert.equal(room.take(20 * across), 0)
  assert.equal(room.take(1), undefined)
  room.give(0, 20 * across)
  assert.equal(room.take(9), 0)
})
test('Nearly all of the room is used, also where some are longer than a row', () => {
  const { least, tries, longs } = filled(512, 20000)
  assert.ok(least > 0.9, `${least}`)
  // Each step that comes has about one other go, and a long one no more than a few.
  assert.ok(tries < 1.2, `${tries}`)
  assert.ok(longs < 8 * 800, `${longs}`)
})
test('The shortest run that holds a piece is taken', () => {
  const room = roomIn(1)
  const all = [100, 30, 200, 10, 60].map((parts) => [room.take(part * parts), part * parts])
  room.give(...all[0])
  room.give(...all[2])
  room.give(...all[4])
  // The last joins the rest behind it.
  assert.equal(room.take(part * 90), all[0][0])
  assert.equal(room.take(part * 11), all[2][0])
  assert.equal(room.take(part * 200), all[4][0])
  assert.equal(room.rows(), 1)
})
test('Shelves are opened one by one, and no piece goes on from one to the next', () => {
  // Three shelves of 4 rows, the last with 2.
  const room = roomIn(10, 4)
  const long = 1.5 * across
  const fill = () => {
    const all = []
    for (let at; (at = room.take(long)) !== undefined;) all.push(at)
    return all
  }
  assert.equal(room.shelves(), 1)
  assert.deepEqual(fill(), [0, long])
  assert.equal(room.height(), 4)
  assert.ok(room.more())
  assert.deepEqual(fill(), [tall * across, tall * across + long])
  assert.ok(room.more())
  assert.equal(room.height(), 10)
  assert.deepEqual(fill(), [2 * tall * across])
  assert.ok(!room.grows() && !room.more())
  // What is given back at both sides of an edge stays two runs.
  for (const at of [0, long, tall * across, tall * across + long]) room.give(at, long)
  assert.equal(room.take(4 * across + part), undefined)
  assert.equal(room.take(4 * across), 0)
  assert.equal(room.take(4 * across), tall * across)
  // Only the first one is made higher bit by bit.
  assert.equal(room.rows(), 4)
})
