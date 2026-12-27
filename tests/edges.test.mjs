import { recallDelta } from '../tools/recall.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { outlines } from '../src/archive/scoring/edges.ts'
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

test('A contour contributes once, in native crop coordinates, without modifying the headline score', () => {
  const a = block(0, true),
    b = block()
  let weight = 0,
    agree = 0,
    count = 0
  const traced = outlines(a, b, w, w, 2, (index, v, matched) => {
    count++
    weight += v
    if (matched) agree += v
  })
  assert.deepEqual(traced, compare(a, b))
  assert.equal(count, traced.scanEdges)
  assert.equal(agree / weight, traced.recall)
  const rect = [500, 130, 1280, 640]
  const gained = recallDelta(a, b, a, w, w, rect)
  const lost = recallDelta(a, a, b, w, w, rect)
  assert.ok(gained.cells.length)
  assert.ok(gained.cells.every((c) => c.x >= 500 + 640 && c.y >= 130 && c.delta > 0))
  assert.ok(
    Math.abs(gained.cells.reduce((n, c) => n + c.delta, 0) - gained.after + gained.before) < 1e-8,
  )
  assert.deepEqual(
    lost.cells.map((c) => c.delta),
    gained.cells.map((c) => -c.delta),
  )
  assert.deepEqual(recallDelta(a, b, b, w, w, rect).cells, [])
})
