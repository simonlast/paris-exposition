import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluate, summary } from './budgets.mjs'

const trace = () => ({
  start: 0,
  end: 3000,
  startup: { setup: 12, city: 12, street: 165, 'light data': 1 },
  frames: Array.from({ length: 180 }, (_, i) => ({
    time: (i * 1000) / 60,
    submit: 1.4,
    calls: 730,
    triangles: 3500000,
    cpu: { 'sun shadow': 18, windows: 0.6, river: 0.2, scene: 0.5, contact: 0.1 },
    gpu: { windows: 2, river: 0.8, scene: 4, contact: 3 },
  })),
})
test('Timing budgets reject stutters and slow passes even at 60 fps', () => {
  const data = trace()
  assert.deepEqual(evaluate(data).failures, [])
  for (let i = 0; i < 20; i++) data.frames[i].gpu.windows = 9
  assert.deepEqual(evaluate(data).failures, ['GPU windows p95 exceeded 6'])
  for (let i = 1; i < data.frames.length; i += 10) data.frames[i].time += 10
  assert.ok(evaluate(data).failures.some((m) => m.startsWith('frame interval')))
  assert.equal(summary([9, 1, 4]).p50, 4)
})
test('A partial GPU trace cannot pass the benchmark', () => {
  const data = trace()
  delete data.frames[66].gpu.river
  assert.throws(() => evaluate(data), /samples/)
  assert.throws(() => evaluate({ ...data, disjoint: true }), /timer reset/)
})
