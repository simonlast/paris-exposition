import assert from 'node:assert/strict'
import test from 'node:test'
import { isLeap, lastPicture } from '../src/app/lastPicture.ts'

function trial(there = true) {
  const did = []
  let time = 0
  const over = {
    take: (then) => (did.push('take'), then(there)),
    go: () => did.push('go'),
    drop: () => did.push('drop'),
  }
  return { did, last: lastPicture(over, 1500, () => time), at: (ms) => (time = ms) }
}

test('Whoever flies or walks never leaps, whoever jumps does', () => {
  assert.equal(isLeap(undefined, { x: 0, y: 0, z: 0 }), false)
  assert.equal(isLeap({ x: 0, y: 2, z: 0 }, { x: 5, y: 2, z: 3 }), false)
  assert.equal(isLeap({ x: 0, y: 2, z: 0 }, { x: 50, y: 2, z: 200 }), true)
})
test('The last picture stays until the new place is complete, and goes once', () => {
  const { did, last, at } = trial()
  last.drawn(true)
  last.stay()
  last.stay()
  at(200)
  last.drawn(false)
  assert.ok(last.holds())
  last.drawn(true)
  last.drawn(true)
  assert.deepEqual(did, ['take', 'go'])
})
test('It never stays longer than it may, and not at all if there is none or a photograph opens', () => {
  const late = trial()
  late.last.stay()
  late.at(1499)
  late.last.drawn(false)
  assert.ok(late.last.holds())
  late.at(1500)
  late.last.drawn(false)
  assert.deepEqual(late.did, ['take', 'go'])
  const none = trial(false)
  none.last.stay()
  assert.ok(!none.last.holds())
  const other = trial()
  other.last.stay()
  other.last.drop()
  assert.deepEqual(other.did, ['take', 'drop'])
})
