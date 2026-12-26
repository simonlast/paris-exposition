import assert from 'node:assert/strict'
import test from 'node:test'
import { sunCircle } from '../src/renderer/sunCircle.ts'

const walk = (circle, from, until, told) => {
  const seen = []
  for (let now = from; now < until; now += 20) seen.push(circle.share(now, told(now)))
  return seen
}
const usual = { fresh: false, ready: true, lacks: false }

test('Crisp shadows stay away after a leap until their shapes are there, and then come smoothly', () => {
  const circle = sunCircle()
  assert.deepEqual(new Set(walk(circle, 0, 200, () => ({ ...usual, lacks: true }))), new Set([1]))
  const seen = walk(circle, 200, 3000, (now) => ({ ...usual, fresh: now === 200, lacks: now < 1200 }))
  assert.ok(seen.slice(0, 50).every((share) => share === 0))
  const after = seen.slice(50)
  for (let i = 1; i < after.length; i++)
    assert.ok(after[i] >= after[i - 1] && after[i] - after[i - 1] < 0.05)
  assert.equal(seen.at(-1), 1)
  assert.equal(circle.moves(), false)
})
test('They stay where the large map has nothing yet, and come at last whatever is missing', () => {
  const circle = sunCircle()
  assert.equal(circle.share(0, { fresh: true, ready: false, lacks: true }), 1)
  const seen = walk(circle, 100, 10_000, (now) => ({ fresh: now === 100, ready: true, lacks: true }))
  assert.equal(seen[0], 0)
  assert.equal(seen.at(-1), 1)
})
test('After a leap they come as soon as no shape is far too rough, and at once from the next picture on', () => {
  const circle = sunCircle()
  const seen = walk(circle, 0, 1200, (now) => ({
    ...usual,
    leaps: now === 0,
    lacks: now > 0 && now < 300,
  }))
  assert.ok(seen.slice(0, 15).every((share) => share === 0))
  assert.ok(seen[17] > 0)
  assert.equal(seen.at(-1), 1)
  assert.equal(circle.leapt(), false)
  // Without them it doesn't wait for good.
  assert.equal(
    walk(circle, 2000, 5600, (now) => ({ ...usual, leaps: now === 2000, lacks: true })).at(-1),
    1,
  )
})
