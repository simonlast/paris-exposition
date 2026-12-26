import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rusher } from '../../src/marquetry/rush.ts'

const walk = (eye, from, to, step, start = 0) => {
  for (let k = from; k <= to; k++) eye.moved(0, 0, step * k, start + (1000 * k) / 60)
  return eye.rush()
}

test('whoever runs has a direction and a speed', () => {
  const [x, y, z, speed] = walk(rusher(), 0, 60, 8 / 60)
  assert.deepEqual([x, y, z], [0, 0, 1])
  assert.ok(Math.abs(speed * 0.47 - 8) < 0.01)
})
test('it ends with the first picture at rest', () => {
  const eye = rusher()
  walk(eye, 0, 60, 8 / 60)
  eye.moved(0, 0, 8, 1017)
  assert.deepEqual(eye.rush(), [0, 0, 0, 0])
})
test('asking twice for a picture changes nothing', () => {
  const eye = rusher()
  const before = walk(eye, 0, 60, 8 / 60)
  eye.moved(0, 0, 8, 1001)
  assert.equal(eye.rush(), before)
})
test('a leap and a long pause are no movement', () => {
  for (const [z, time] of [
    [90, 1017],
    [9, 1900],
  ]) {
    const eye = rusher()
    walk(eye, 0, 60, 8 / 60)
    eye.moved(0, 0, z, time)
    assert.equal(eye.rush()[3], 0)
  }
})
