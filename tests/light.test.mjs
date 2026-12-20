import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lightPattern } from '../src/scoring/light.ts'
const w = 128,
  h = 96
const blocks = Uint8Array.from({ length: w * h }, (_, i) => (Math.floor((i % w) / 16) % 2 ? 80 : 120))
test('Light patterns retain polarity and separate exposure from local contrast', () => {
  const same = lightPattern(
    blocks,
    blocks.map((x) => 2 * x),
    w,
    h,
    8,
  )
  assert.equal(same.agreement, 1)
  assert.equal(same.ratio, 1)
  const reversed = lightPattern(
    blocks,
    blocks.map((x) => 200 - x),
    w,
    h,
    8,
  )
  assert.ok(reversed.agreement < -0.94)
  const flat = lightPattern(
    blocks,
    blocks.map((x) => 50 + x / 2),
    w,
    h,
    8,
  )
  assert.ok(flat.agreement > 0.99 && flat.ratio > 0.48 && flat.ratio < 0.52)
})
test('Covering frame and blank regions stay out of lighting measurements', () => {
  const marked = blocks.map((x, i) => (i % w < 10 || i < 7 * w ? 0 : x))
  assert.deepEqual(lightPattern(marked, blocks, w, h, 8), lightPattern(blocks, blocks, w, h, 8))
  const blank = new Uint8Array(w * h).fill(180)
  const result = lightPattern(blocks, blank, w, h, 8)
  assert.equal(result.ratio, 0)
  assert.equal(result.agreement, 0)
  assert.throws(() => lightPattern(blank, blocks, w, h, 8), /reference contrast/)
  assert.throws(() => lightPattern(blocks, blocks, w, h, 18), /dimensions/)
  assert.throws(() => lightPattern(blank, blocks, w, h - 1, 8), /dimensions/)
})
