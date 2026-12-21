import test from 'node:test'
import assert from 'node:assert/strict'
import { audit } from '../tools/timerAudit.mjs'

function trace(whole) {
  const gpu = whole ? { frame: 12 } : { scene: 13, contact: 7 }
  return {
    start: 2,
    end: 52,
    completed: 56,
    route: 'walk',
    build: 'abcdef',
    site: 'local',
    completion: { frames: 3 },
    frames: [1, 2, 19, 35, 52].map((time, i) => ({
      time,
      calls: 20,
      triangles: 3200,
      gpu,
      submit: [10, 5, 6.1, 8, 11][i],
    })),
  }
}

test('Only moving frames count. Warn on non-additive queries and show bursts.', () => {
  const { matching, rows } = audit(trace(false), trace(true))
  assert.ok(matching)
  assert.deepEqual(
    rows.map(({ frames, queryMs, outsideEnvelope }) => [frames, queryMs, outsideEnvelope]),
    [
      [3, 60, true],
      [3, 36, false],
    ],
  )
  assert.equal(rows[0].firstFrame, 1)
  assert.equal(rows[0].longestRun, 2)
  assert.equal(rows[0].slowSubmits, 2)
})
test('Equal aggregate draws cannot establish equal work per frame', () => {
  const b = trace(true)
  b.frames[1].calls++
  b.frames[2].calls--
  assert.equal(audit(trace(false), b).matching, false)
})
test('Reject unrelated cameras, invalid query results and incomplete traces', () => {
  const a = trace(false),
    b = trace(true)
  for (const patch of [
    { route: 'other' },
    { diagnostic: 'contact' },
    { build: 'other' },
    { site: 'other' },
    { disjoint: true },
    { completed: 49 },
    { frames: [] },
  ])
    assert.throws(() => audit(a, { ...b, ...patch }))
  assert.throws(() => audit(b, a))
  b.frames[2].gpu = { frame: NaN }
  assert.throws(() => audit(a, b))
})
