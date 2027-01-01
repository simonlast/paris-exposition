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
  // Where the large map has the shade nobody misses the crisp one, so it waits until nothing is missing.
  const seen = walk(circle, 100, 30_000, (now) => ({ fresh: now === 100, ready: true, lacks: true }))
  assert.deepEqual(new Set(seen), new Set([0]))
  const bare = walk(circle, 30_000, 40_000, () => ({ fresh: false, ready: false, lacks: true }))
  assert.equal(bare.at(-1), 1)
})
test('No shadow of a block shows, however long the shapes take and wherever one leaps', () => {
  const circle = sunCircle()
  const slow = walk(circle, 0, 30_000, () => ({ fresh: false, ready: false, lacks: true, crude: true }))
  assert.deepEqual(new Set(slow), new Set([0]))
  assert.equal(walk(circle, 30_000, 31_000, () => usual).at(-1), 1)
  assert.equal(circle.share(31_000, { ...usual, crude: true }), 0)
  assert.equal(walk(circle, 31_020, 32_000, () => usual).at(-1), 1)
})
test('While something stands before the scene they come at once, as nobody sees it', () => {
  const circle = sunCircle()
  circle.share(0, { ...usual, crude: true })
  const seen = walk(circle, 20, 400, (now) => ({ ...usual, lacks: now < 200, covered: true }))
  assert.deepEqual([...new Set(seen)], [0, 1])
  assert.equal(circle.moves(), false)
})
