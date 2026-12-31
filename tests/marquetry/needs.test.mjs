import assert from 'node:assert/strict'
import test from 'node:test'
import { count, stays, tick } from '../../src/marquetry/needs.ts'
import { notchOf } from '../../src/marquetry/notches.ts'

test('What a step stands on is needed as much as the step, and each byte counts once', () => {
  // Two shapes. In the first the last step stands on the one before.
  const tables = [
    { step: 0, bytes: [10, 20, 40], under: [[], [], [1]] },
    { step: 3, bytes: [80], under: [[]] },
  ]
  const lists = [
    { at: 0, many: 4, around: false },
    { at: 4, many: 4, around: false },
    // This one was told before the second shape came.
    { at: 8, many: 3, around: true },
  ]
  const got = Float32Array.from([0, 1.2, 3, 0, 0.5, 0, 2, 5, 4, 0, 0])
  const told = count(tables, { got, lists, strain: 1, wide: 1, now: 1, telling: true })
  assert.deepEqual([...told.needed], [0.5, 3, 3, 5])
  assert.deepEqual([...told.surrounds], [4, 0, 0, 0])
  assert.equal(told.above[notchOf(3)], 60)
  assert.equal(told.above[notchOf(5)], 80)
  assert.equal(
    told.around.reduce((a, b) => a + b),
    10,
  )
  assert.deepEqual(
    told.views.map(({ bytes, alone }) => [bytes, alone]),
    [
      [60, 20],
      [120, 80],
      [10, 10],
    ],
  )
})

test('What a mirror needed is remembered, but makes nothing coarser', () => {
  const tables = [{ step: 0, bytes: [10, 20, 40], under: [[], [0], []] }]
  const lists = [{ at: 0, many: 3, around: false, yields: true }]
  const ask = { lists, strain: 1, wide: 1, telling: false }
  const one = count(tables, { ...ask, got: Float32Array.from([0, 2, 0]), now: 1 })
  // What it stands on is as old.
  assert.deepEqual([...one.lately], [1, 1, 0])
  assert.deepEqual([...one.needed], [0, 0, 0])
  assert.equal(Math.max(...one.above), 0)
  const two = count(tables, { ...ask, got: Float32Array.from([0, 0, 3]), now: 2 }, one)
  assert.deepEqual([...two.lately], [1, 1, 2])
  // Its room is counted until it was needed long ago, or somebody else needs it.
  assert.equal(two.passes, 70)
  const seen = [
    { at: 0, many: 3, around: false, yields: true },
    { at: 3, many: 3, around: false },
  ]
  const got = Float32Array.from([0, 0, 0, 0, 0, 3])
  assert.equal(count(tables, { ...ask, lists: seen, got, now: 3 }, two).passes, 30)
  assert.equal(count(tables, { ...ask, got: new Float32Array(3), now: 1 + stays }, two).passes, 40)
})

test('How much a step was missed is kept from when it was last in use', () => {
  const tables = [{ step: 0, bytes: [10, 20], under: [[], [0]] }]
  const lists = [{ at: 0, many: 2, around: false }]
  const told = (by, now, before) =>
    count(
      tables,
      { lists, strain: 1, wide: 1, telling: false, got: Float32Array.from([0, by]), now },
      before,
    )
  const near = told(9, 1)
  // What it stands on would be missed as much.
  assert.deepEqual([...near.missed], [3, 3])
  // Whoever walks away sees it smaller, and it still counts as when they stood there.
  const far = told(2, 1000, near)
  assert.deepEqual([...far.missed], [3, 3])
  assert.deepEqual([...told(0, 2000, far).missed], [3, 3])
  // Seen again long after, only that counts.
  assert.deepEqual([...told(2, 2000 + stays, told(0, 2000, far)).missed], [1, 1])
})

test('What was used stays as long however often the card answers, and a pause is no time', () => {
  // Sixty answers a second, two, and one after an hour in another tab.
  const after = (every, seconds) => {
    let clock = 0
    for (let ms = 0; ms < 1000 * seconds; ms += every) clock = tick(clock, every)
    return clock
  }
  assert.ok(after(1000 / 60, 7) < stays)
  assert.ok(after(500, 7) < stays && after(500, 9) > stays)
  assert.ok(tick(0, 3600e3) <= stays / 8)
  // Two answers at once are not the same one.
  assert.equal(tick(5, 0), 6)
})
