import assert from 'node:assert/strict'
import test from 'node:test'
import { outlines } from '../src/scoring/edges.ts'
const w = 128
function block(x = 0, extra = false) {
  const g = new Uint8Array(w * w)
  for (let i = 0; i < g.length; i++) {
    const u = (i % w) - x,
      v = Math.floor(i / w)
    if ((u > 28 && u < 60 && v > 34 && v < 91) || (extra && u > 70 && u < 99 && v > 20 && v < 57))
      g[i] = 165
  }
  return g
}
const compare = (a, b) => outlines(a, b, w, w, 2)
test('Matching silhouettes survive exposure, polarity and a one-pixel offset', () => {
  assert.equal(
    compare(
      block(),
      block(1).map((v) => 241 - v * 0.6),
    ).corrected,
    1,
  )
  assert.ok(compare(block(), block(19)).corrected < 0.4)
})
test('Invented features lower precision and omissions lower recall', () => {
  const a = compare(block(), block(0, true)),
    b = compare(block(0, true), block())
  assert.equal(a.recall, 1)
  assert.ok(a.precision < 0.7)
  assert.equal(a.precision, b.recall)
  assert.equal(a.f1, b.f1)
})
test('Blank or mis-sized inputs cannot produce approval', () => {
  assert.throws(() => compare(block(), new Uint8Array(w * w)), /No measurable/)
  assert.throws(() => compare(block(), new Uint8Array(w)), /dimensions/)
})
