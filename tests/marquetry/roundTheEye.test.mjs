import assert from 'node:assert/strict'
import test from 'node:test'
import { roundTheEye } from '../../src/marquetry/roundTheEye.ts'

const over = (moves, busy, many = 24, whole = true) => {
  const turns = roundTheEye()
  return Array.from({ length: many }, (_, i) => turns(moves, busy(i), whole))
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
