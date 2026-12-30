import assert from 'node:assert/strict'
import test from 'node:test'
import { roundTheEye } from '../../src/marquetry/roundTheEye.ts'

const over = (moves, busy, many = 24, whole = true, step = 0.04) => {
  const turns = roundTheEye()
  return Array.from({ length: many }, (_, i) => turns(moves, busy(i), whole, step))
}
test('An eye at rest looks through both in every picture', () => {
  assert.deepEqual(new Set(over(false, () => true)), new Set(['both']))
})
test('At rest nothing is fetched beyond what must stay before that is there', () => {
  assert.deepEqual(new Set(over(false, () => true, 24, false)), new Set(['about']))
  assert.ok(over(true, () => true, 24, false).includes('beyond'))
})
test('While it moves they take turns, in pictures that choose nothing else', () => {
  const got = over(true, (i) => i % 2 === 0)
  assert.ok(got.every((turn, i) => i % 2 || !turn))
  assert.equal(got.filter((turn) => turn === 'about').length, 6)
  assert.equal(got.filter((turn) => turn === 'beyond').length, 6)
})
test('Where every picture is chosen anew both have their turn all the same', () => {
  const got = over(true, () => true)
  assert.equal(got.filter((turn) => turn === 'about').length, 4)
  assert.equal(got.filter((turn) => turn === 'beyond').length, 4)
})
test('In flight nothing is fetched for a place that is left before it comes', () => {
  // Metres a picture at 60 a second: a walk, a quick walk, and a flight of 20 m a second.
  const beyond = (step) =>
    over(true, () => false, 24, true, step).filter((turn) => turn === 'beyond').length
  assert.equal(beyond(2.4 / 60), 6)
  assert.equal(beyond(6.6 / 60), 6)
  assert.equal(beyond(20 / 60), 0)
  // What must stay is looked for as often as before, and all is fetched again once the eye rests.
  const about = over(true, () => false, 24, true, 20 / 60).filter((turn) => turn === 'about')
  assert.equal(about.length, 6)
  assert.deepEqual(new Set(over(false, () => false, 24, true, 20 / 60)), new Set(['both']))
})
