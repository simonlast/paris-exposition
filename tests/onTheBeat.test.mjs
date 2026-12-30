import assert from 'node:assert/strict'
import test from 'node:test'
import { onTheBeat } from '../src/app/onTheBeat.ts'
import { rhythm, strained } from '../src/marquetry/beats.ts'

const view = (yaw) => ({ x: 0, y: 1.62, z: 0, yaw, pitch: 0 })
const calm = () => new Promise((next) => setImmediate(next))

/**
 * A page with a card behind it, by a clock of its own. The page takes `page` ms to write a picture, and the card
 * `cost()` for each, one after the other. The hand turns evenly. Gives back what each turn of the screen showed.
 */
async function walk({ cost, turn = 1000 / 60, page = 5, turns = 400 }) {
  let now = 0,
    free = 0,
    sheet
  const asked = [],
    after = [],
    laid = [],
    begun = []
  const card = {
    withholds() {},
    lays: () => laid.push([(free = Math.max(free, now) + 0.2), sheet]),
  }
  const beat = onTheBeat(card, () => new Promise((done) => asked.push([free, done])), {
    then: (go) => after.push(go),
    clock: () => now,
  })
  for (let k = 0; k < turns; k++) {
    const time = k * turn
    while (asked.length && asked[0][0] <= time) {
      const [at, done] = asked.shift()
      now = Math.max(now, at)
      done()
      await calm()
    }
    now = Math.max(now, time)
    const { drew } = beat.turn(view(k), time, {
      whole: !k,
      draw(v) {
        now += page
        free = Math.max(free, now) + cost()
        sheet = v.yaw
      },
    })
    if (drew) begun.push(k)
    while (after.length) after.shift()()
    await calm()
  }
  const seen = []
  for (let k = 1, i = 0, yaw; k < turns; k++) {
    while (i < laid.length && laid[i][0] <= k * turn) yaw = laid[i++][1]
    seen.push(yaw)
  }
  return { seen, begun, turns: beat.turns() }
}
/** How far each new picture is from the last, and how many turns that one stayed, once it has settled. */
function stepsOf(seen) {
  const steps = []
  let since = 0
  for (let k = 150; k < seen.length; k++)
    if (seen[k] !== seen[k - 1]) {
      if (since) steps.push([seen[k] - seen[k - 1], k - since])
      since = k
    }
  return steps
}

for (const [name, usual] of [
  ['one that needs a little more than a turn', 19],
  ['one twice as slow', 38],
])
  test(`an even hand is followed evenly on an uneven card, ${name}`, async () => {
    let seed = 5
    const by = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const { seen, turns } = await walk({ cost: () => usual * (0.85 + 0.3 * by()) })
    const steps = stepsOf(seen)
    assert.ok(steps.length > 50)
    for (const [far, stayed] of steps) assert.deepEqual([far, stayed], [turns, turns])
  })

test('a single long picture only makes the next one wait', async () => {
  let k = 0
  const { begun, turns } = await walk({ cost: () => (++k === 100 ? 60 : 20) })
  assert.equal(turns, 2)
  const gaps = begun.slice(1).map((at, i) => at - begun[i])
  assert.deepEqual(
    gaps.slice(40).filter((n) => n !== 2),
    [4],
  )
})
test('nobody waits for ever for a card that never answers', () => {
  const card = { withholds() {}, lays() {} }
  const beat = onTheBeat(card, () => new Promise(() => {}), { then: (go) => go() })
  let drawn = 0
  for (let k = 0; k < 60; k++) beat.turn(view(k), 16.7 * k, { whole: !k, draw: () => drawn++ })
  assert.ok(drawn > 3)
})
test('the last picture still comes when one stops, and a leap is shown at once', async () => {
  const did = []
  const card = { withholds() {}, lays: () => did.push('lays') }
  const beat = onTheBeat(card, () => Promise.resolve(), { then: (go) => go(), clock: () => 0 })
  const draw = (v) => did.push(v.yaw)
  beat.turn(view(1), 0, { whole: true, draw })
  await calm()
  beat.turn(view(2), 50, { draw })
  await calm()
  assert.ok(beat.owes())
  const { shown } = beat.turn(view(2), 100, {})
  assert.equal(shown.yaw, 2)
  assert.equal(beat.owes(), false)
  assert.deepEqual(did, [1, 'lays', 2, 'lays'])
  assert.ok(beat.leaps({ ...view(2), x: 200 }))
  // What was begun before the end is not drawn after it.
  let late
  const other = onTheBeat(card, () => Promise.resolve(), { then: (go) => (late = go), clock: () => 0 })
  other.turn(view(1), 0, { whole: true, draw })
  await calm()
  other.turn(view(3), 50, { draw })
  other.stop()
  late()
  assert.equal(did.includes(3), false)
})
test('pictures stay fewer turns again once the card needs less, but it is not tried all the time', () => {
  const beat = rhythm()
  let changes = 0,
    was
  const go = (ms, from, many) => {
    for (let k = 0; k < many; k++) {
      const time = from + (k * 1000) / 60
      if (!beat.due(time)) continue
      beat.begins(time)
      beat.took(ms, time + ms)
      if (was !== undefined && beat.turns() !== was) changes++
      was = beat.turns()
    }
    return from + (many * 1000) / 60
  }
  let time = go(45, 0, 600)
  assert.equal(beat.turns(), 3)
  time = go(24, time, 1500)
  assert.equal(beat.turns(), 2)
  changes = 0
  go(31, time, 6000)
  assert.equal(changes, 0)
})
test('a card that keeps up with the screen needs no beat, and one at the edge does not go to and fro', () => {
  const hard = strained()
  for (let k = 0; k < 100; k++) hard.took(12)
  assert.equal(hard.on(), false)
  for (let k = 0; k < 100; k++) hard.took(19)
  assert.equal(hard.on(), true)
  for (let k = 0; k < 400; k++) hard.took(k % 2 ? 14 : 16)
  assert.equal(hard.on(), true)
  for (let k = 0; k < 100; k++) hard.took(12)
  assert.equal(hard.on(), false)
})
