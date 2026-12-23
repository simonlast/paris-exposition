import assert from 'node:assert/strict'
import test from 'node:test'
import { shadowPacing } from '../tools/shadowPacing.mjs'

// A 4 m/s traversal with one submission spike at the expected station.
function trace(reverse = false) {
  const start = reverse ? 4.2 : 21
  const frames = Array.from({ length: 252 }, (_, i) => {
    const hit = i === (reverse ? 81 : 73)
    return {
      time: (i * 1000) / 60,
      pose: [0, start + ((reverse ? 1 : -1) * (i + 1)) / 15, 0],
      calls: hit ? 1200 : 600,
      triangles: hit ? 12000000 : 5000000,
      cpu: { 'street mirrors': hit ? 5 : 1 },
      gpu: { frame: hit ? 17 : 14 },
    }
  })
  return {
    url: 'http://localhost/#0,0,' + start + ',1.72,0,4,0,-1,explore',
    frames,
    walkStart: 0,
    walkEnd: 4200,
    disjoint: false,
    samples: frames
      .map((f) => f.time)
      .filter((_, i) => i !== (reverse ? 53 : 46) && i !== (reverse ? 86 : 79)),
    finalPose: [0, reverse ? 21 : 4.2, 1.72, 0, 4],
  }
}

test('a physical return refreshes at a different station and separates callback windows', () => {
  for (const reverse of [false, true]) {
    const d = shadowPacing(trace(reverse))
    assert.equal(d.z, reverse ? 9.667 : 16.067)
    assert.equal(d.pose, 'recorded')
    assert.equal(d.cpuExtra, 4)
    assert.equal(d.gpuExtra, 3)
    assert.deepEqual([d.lateBefore, d.lateAfter, d.lateTotal], [1, 1, 2])
  }
})

test('legacy forward trace requires corroborating draw counts', () => {
  const d = trace()
  for (const f of d.frames) delete f.pose
  assert.equal(shadowPacing(d).pose, 'estimated')
  d.frames[73].calls = 600
  assert.throws(() => shadowPacing(d), /submission counts/)
})

test('a second, larger window submission on the return is not a second shadow refresh', () => {
  const d = trace(true)
  Object.assign(d.frames[81], { calls: 1144, triangles: 12023819 })
  Object.assign(d.frames[201], { calls: 1694, triangles: 9067325 })
  d.frames[201].cpu.windows = 32.1
  const result = shadowPacing(d)
  assert.equal(result.z, 9.667)
  assert.equal(result.calls, 1144)
  assert.equal(result.otherBursts, 1)
  d.frames[81].calls = 600
  assert.throws(() => shadowPacing(d), /submission counts/)
})

test('ambiguous legacy spikes within the pose estimate window are rejected', () => {
  const d = trace()
  for (const f of d.frames) delete f.pose
  Object.assign(d.frames[74], { calls: 1400, triangles: 11000000 })
  assert.throws(() => shadowPacing(d), /submission counts/)
})

test('reject displaced peaks, stalled returns and disjoint timers', () => {
  const d = trace(true)
  Object.assign(d.frames[82], { calls: 1200, triangles: 12000000 })
  d.frames[81].calls = 600
  assert.throws(() => shadowPacing(d), /submission counts/)
  d.frames[60].pose[1] = 4.2
  assert.throws(() => shadowPacing(d), /camera motion/)
  assert.throws(() => shadowPacing({ ...trace(), disjoint: true }), /Disjoint/)
})
