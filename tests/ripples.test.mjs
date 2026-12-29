import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { dotsHigh } from '../src/renderer/ripples.ts'
import { rippleLoop } from '../src/renderer/rippleLoop.ts'
import { steepest, swellPictures, swing } from '../src/renderer/swell.ts'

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

test('the rings of drops come round without a seam', () => {
  const s = rippleLoop(loop)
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

const basin = {
  size: 128,
  wide: 4,
  rim: [
    [-1.8, -1.8],
    [1.8, -1.8],
    [1.8, 1.8],
    [-1.8, 1.8],
  ],
  stones: [
    [
      [0.5, -1.8],
      [0.7, -1.8],
      [0.7, 1.8],
      [0.5, 1.8],
    ],
  ],
  falls: [{ x: -0.8, z: 0, place: 0 }],
  waves: [
    { long: 0.5, steep: 0.05 },
    { long: 0.3, steep: 0.04 },
  ],
  runs: 8,
}
const swings = (pair, x, z) => {
  const q = Math.floor((z + 2) * 32) * 128 + Math.floor((x + 2) * 32)
  return Math.hypot(pair[0][q], pair[1][q])
}
test('waves run from where water lands over the whole basin, and stone stops them', () => {
  const { pair } = swing(basin, 0, 128)
  // Far from the fall there are still waves. Behind the wall of stone it lies still.
  const mean = (x0, x1) => {
    let sum = 0
    for (let k = 0; k < 200; k++)
      sum += swings(pair, x0 + ((x1 - x0) * (k % 20)) / 20, -1.6 + 0.3 * Math.floor(k / 20)) / 200
    return sum
  }
  assert.ok(mean(-0.4, 0.4) > 0)
  assert.ok(mean(-1.7, -1.3) > 0.1 * mean(-1, -0.6))
  assert.ok(mean(0.9, 1.6) < 0.1 * mean(-0.4, 0.4))
})
test('a wall sends waves back', () => {
  const open = { ...basin, stones: [] }
  const [a, b] = [basin, open].map((o) => swing(o, 1, 128).pair)
  let far = 0
  for (let x = -0.4; x < 0.4; x += 0.05)
    far = Math.max(far, Math.abs(swings(a, x, 0) / swings(b, x, 0) - 1))
  assert.ok(far > 0.1)
})
test('the pictures of the swell are as steep as asked', () => {
  const bytes = swellPictures({ ...basin, stones: [] }),
    all = 128 * 128
  assert.equal(bytes.length, all * 4 * 3)
  let sum = 0,
    many = 0
  for (let j = 10; j < 118; j++)
    for (let i = 10; i < 118; i++, many++)
      for (let e = 0; e < 4; e++)
        sum += (((bytes[(j * 128 + i) * 4 + e] - 128) / 127) * steepest) ** 2 / 2
  assert.ok(Math.abs(Math.sqrt(sum / many) / 0.05 - 1) < 0.15)
})

test('the waves of a basin far away or seen flat from the side are not worked out', () => {
  const from = (y, z) => {
    const camera = new T.PerspectiveCamera(50, 1.54, 0.1, 5000)
    camera.position.set(0, y, z)
    camera.updateProjectionMatrix()
    return dotsHigh(14.7, new T.Vector3(0, 0, 0), camera, 1964)
  }
  // Beside it, and from above, they move. From the bridge or the other end of the fair they rest.
  assert.ok(from(1.6, 15) > 60)
  assert.ok(from(60, 200) > 6)
  assert.ok(from(4, 490) < 6)
  assert.ok(from(1.6, 120) < 6)
})
