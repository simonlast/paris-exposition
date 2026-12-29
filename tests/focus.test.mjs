import assert from 'node:assert/strict'
import test from 'node:test'
import { focusPull } from '../src/renderer/focus.ts'

function film(lacks, every = 16) {
  const pull = focusPull()
  assert.equal(pull.spread(0, true), 0, 'sharp until somebody leaps')
  pull.leap(1000)
  const seen = []
  for (let t = 1000 + every; t < 6000; t += every) seen.push(pull.spread(t, lacks(t - 1000)))
  return seen
}
const until = (seen, every = 16) => every * (seen.findIndex((v) => !v) + 1)

test('A leap begins soft and becomes sharp once', () => {
  for (const lacks of [() => false, () => true, (t) => t < 700, (t) => t % 90 < 45]) {
    const seen = film(lacks)
    assert.ok(seen[0] > 0.01 && seen[0] < 0.012)
    seen.forEach((v, i) => assert.ok(!i || v <= seen[i - 1], 'never softer again'))
    assert.equal(seen.at(-1), 0)
  }
})
test('It takes a third of a second, and waits for what is missing, but not for ever', () => {
  assert.ok(Math.abs(until(film(() => false)) - 350) < 40)
  assert.ok(Math.abs(until(film(() => true)) - 1600) < 40)
  const some = until(film((t) => t < 600))
  assert.ok(some > 700 && some < 900, `${some}`)
})
test('One picture that takes long does not make it jump', () => {
  const seen = film(() => false, 400)
  assert.ok(seen[0] > 0.007)
})
