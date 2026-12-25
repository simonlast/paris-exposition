import assert from 'node:assert/strict'
import { test } from 'node:test'
import { roomIn } from '../../src/marquetry/room.ts'

const [part, across] = [8, 4096]
/** Steps of a few pieces are put in one after the other, and the oldest go where there is no room. */
function filled(rows, turns, often) {
  let seed = 7
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const room = roomIn(rows)
  const taken = new Uint8Array((rows * across) / part)
  const steps = []
  for (let turn = 0; turn < turns; turn++) {
    const step = []
    const like = 60 + Math.floor(random() * 400)
    for (let i = 0; i < 6; i++) {
      const texels = random() < often ? across + 900 : like + Math.floor(random() * 60)
      let at = room.take(texels)
      while (at === undefined) {
        for (const [at, texels] of steps.shift()) {
          room.give(at, texels)
          taken.fill(0, at / part, (at + room.size(texels)) / part)
        }
        at = room.take(texels)
      }
      const [from, to] = [at / part, (at + room.size(texels)) / part]
      assert.ok(to <= taken.length)
      // Within one row, or from the beginning of one.
      if (texels > across) assert.equal(at % across, 0)
      else assert.equal(Math.floor(at / across), Math.floor((at + texels - 1) / across))
      assert.ok(taken.subarray(from, to).every((one) => !one))
      taken.fill(1, from, to)
      step.push([at, texels])
    }
    steps.push(step)
  }
  return { room, steps, taken }
}

test('Nothing lies on another, and all is free again in the end', () => {
  const { room, steps } = filled(40, 4000, 0.01)
  for (const step of steps) for (const one of step) room.give(...one)
  // But for what is kept for long ones.
  assert.ok(room.take(19 * across) !== undefined)
})
test('With a full card a rest is found for what fits, and nothing for what does not', () => {
  const rows = 16384
  const room = roomIn(rows)
  // Every row has one short rest, and none is free as a whole but for those that are set aside.
  let filled = 0
  while (room.take(across - 48) !== undefined) filled++
  assert.ok(filled < rows && filled > 0.98 * rows)
  const long = []
  for (let at; (at = room.take(across + 9)) !== undefined;) long.push(at)
  assert.equal(filled + 2 * long.length, rows)
  for (let i = 0; i < 200; i++) assert.equal(room.take(2 * across), undefined)
  for (let i = 0; i < 200; i++) assert.equal(room.take(56), undefined)
  for (let row = 0; row < filled; row++) assert.ok(room.take(48) !== undefined)
  assert.equal(room.take(48), undefined)
  // Where a long one was, only a long one goes.
  room.give(long[0], across + 9)
  assert.equal(room.take(48), undefined)
  assert.equal(room.take(across + 500), long[0])
})
