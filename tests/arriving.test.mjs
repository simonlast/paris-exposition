import assert from 'node:assert/strict'
import test from 'node:test'
import { sums, views, ways } from '../tools/proof/arriving.mjs'
import { dotsOff } from '../tools/proof/measure.js'

test('Seen arriving · the ways are fast and never leap', () => {
  for (const [name, points] of Object.entries(ways)) {
    const list = views(points)
    assert.equal(list.length, points.at(-1)[0] * 100 + 1)
    for (let k = 1; k < list.length; k++) {
      const [a, b] = [list[k - 1], list[k]]
      assert.ok(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) < 0.6, `${name} leaps at ${k}`)
      assert.ok(Math.abs(b.yaw - a.yaw) < 2.5, `${name} jerks at ${k}`)
    }
  }
})

test('Seen arriving · counts what differs, not how bright it is', () => {
  const then = new Uint8ClampedArray(400).map((_, k) => (k % 4 === 3 ? 255 : 60 + (k % 90)))
  const darker = then.map((v, k) => (k % 4 === 3 ? v : v / 1.25))
  assert.equal(dotsOff(darker, then), 0)
  const hole = then.slice()
  for (let k = 0; k < 40; k += 4) hole[k] = hole[k + 1] = hole[k + 2] = 220
  assert.ok(dotsOff(hole, then) >= 0.1)
  assert.deepEqual(sums([0, 0.01, 0.02]), { mean: 1, middle: 1, late: 2, worst: 2 })
})
