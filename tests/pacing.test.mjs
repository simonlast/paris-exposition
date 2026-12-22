import assert from 'node:assert/strict'
import test from 'node:test'
import { pacing } from '../tools/pacing.mjs'

test('pacing identifies a delayed gap without crossing quarter boundaries', () => {
  let time = 0
  const frames = Array.from({ length: 80 }, (_, i) => {
    const frame = 9 + ((i * i) % 11)
    const f = { time, gpu: { frame } }
    time += 15 + ((i - 3) ** 2 % 11)
    return f
  })
  const raw = { walkStart: 0, walkEnd: time, frames: [{ time: -1 }, ...frames, { time }] }
  for (const row of pacing(raw)) {
    if (row.lag === 0) assert.ok(row.n === 19 && row.r < 0.9)
    else assert.deepEqual([row.lag, row.n, row.r, row.delta, row.mad], [3, 16, 1, 6, 0])
  }
  assert.throws(() => pacing({ ...raw, disjoint: true }), /Disjoint/)
  frames[1].gpu.frame = null
  assert.throws(() => pacing(raw), /timer/)
})
