import assert from 'node:assert/strict'
import { test } from 'node:test'
import { changes, step } from '../../src/marquetry/changes.ts'

test('Of a list only the blocks that changed are sent, and all that is new', () => {
  const now = Float32Array.from({ length: 20 * step }, (_, i) => i),
    card = new Float32Array(now.length)
  // What was never sent is no number, so that nothing equals it.
  const sent = new Float32Array(now.length).fill(NaN)
  const send = (length) => {
    const runs = changes(sent, now, length)
    for (let i = 0; i < runs.length; i += 2) card.set(now.subarray(runs[i], runs[i + 1]), runs[i])
    return runs
  }
  assert.deepEqual(send(3 * step + 8), [0, 3 * step + 8])
  assert.deepEqual(send(3 * step + 8), [])
  assert.deepEqual(send(20 * step), [3 * step, 20 * step])
  assert.deepEqual(card, now)
  now[5] = now[2 * step] = now[12 * step + 7] = -1
  // Two that lie near each other go together.
  assert.deepEqual(send(20 * step), [0, 3 * step, 12 * step, 13 * step])
  assert.deepEqual(card, now)
  now[19 * step] = -2
  assert.deepEqual(send(19 * step), [])
  assert.deepEqual(send(20 * step), [19 * step, 20 * step])
  assert.deepEqual(card, now)
})
