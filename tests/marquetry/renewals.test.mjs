import assert from 'node:assert/strict'
import test from 'node:test'
import { renewals } from '../../src/marquetry/renewals.ts'

// Something comes in every picture. How many pictures pass until the map is drawn again.
const wait = (map, from, pause = 15) => {
  let n = 0
  while (!map.due(from + n, pause, true)) n++
  return n
}
const walked = () => {
  const map = renewals()
  let now = 1000
  for (let k = 0; k < 12; k++) now += wait(map, now)
  return { map, now }
}

test('with a full store a map that never gets whole is drawn ever more seldom', () => {
  const { map, now } = walked()
  assert.ok(wait(map, now) > 10 * 15)
})
test('after a leap the new map is drawn again as soon as something came', () => {
  const { map, now } = walked()
  map.leapt()
  assert.ok(wait(map, now) <= 15)
})
test('holes are filled at once, and with room for all nothing waits longer', () => {
  const { map, now } = walked()
  assert.ok(map.due(now + 3, 3, true, true))
  assert.ok(!map.due(now + 10, 15, false))
  assert.ok(map.due(now + 18, 15, false))
})
