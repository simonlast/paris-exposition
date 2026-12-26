import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rippleLoop } from '../src/renderer/rippleLoop.ts'
import { jetPicture, long, tall } from '../src/renderer/jetPicture.ts'

const loop = {
  size: 32,
  wide: 1.6,
  frames: 32,
  seconds: 1.6,
  dent: 0.04,
  fade: 1.8,
  steep: 0.1,
  drops: [
    { x: 0.4, z: 0.4, at: 0.3, hits: 1 },
    { x: 1.2, z: 0.9, at: 1.1, hits: 0.6 },
  ],
}
const all = 32 * 32 * 2
const between = (s, a, b) => {
  let sum = 0
  for (let q = 0; q < all; q++) sum += (s[a * all + q] - s[b * all + q]) ** 2
  return Math.sqrt(sum / all)
}

test('the waves of a basin come round without a seam', () => {
  const s = rippleLoop({ ...loop, chop: { steep: 0.05, from: 0.15, to: 0.8 } })
  const steps = Array.from({ length: 31 }, (_, f) => between(s, f, f + 1))
  assert.ok(between(s, 31, 0) <= Math.max(...steps) * 1.05)
})
test('water is as steep as asked, and waves start where a drop falls', () => {
  const s = rippleLoop(loop)
  let sum = 0
  for (let q = 0; q < s.length; q += 2) sum += s[q] ** 2
  assert.ok(Math.abs(Math.sqrt(sum / (s.length / 2)) - loop.steep) < 1e-3)
  const one = rippleLoop({ ...loop, fade: 8, drops: [{ x: 0.4, z: 0.4, at: 0, hits: 1 }] })
  const steep = (x, z) =>
    Math.hypot(one[2 * all + 2 * (z * 32 + x)], one[2 * all + 2 * (z * 32 + x) + 1])
  assert.ok(steep(9, 8) > 10 * steep(24, 24))
})
test('the picture of a jet hides nothing at its edges and closes on itself', () => {
  const { data } = jetPicture().image
  const row = (y) => data.subarray(y * long * 4, (y + 1) * long * 4).filter((_, i) => i % 4 === 0)
  for (const y of [0, 511, 512, 767]) assert.equal(Math.max(...row(y)), 0)
  assert.equal(data.length, long * tall * 4)
})
