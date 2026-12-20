import assert from 'node:assert/strict'
import test from 'node:test'
import { preflight, measureLaps, checkLap, period, duration } from './orbit.mjs'
function trace() {
  const step = 1000 / 60
  const samples = Array.from({ length: duration / step }, (_, i) => (i + 0.5) * step)
  const frames = samples.map((time) => {
    const a = (time / period) * 2 * Math.PI
    const r = -36 / (2 * Math.PI)
    return {
      time,
      pose: [r * Math.cos(a), r * Math.sin(a), (360 * time) / period],
      gpu: { frame: 10 },
      submit: 2,
      calls: 600,
    }
  })
  return { frames, samples, walkStart: 0, walkEnd: duration, locationChanges: [] }
}
test('8 continuous laps, including a delayed frame between lap 7 and 8', () => {
  preflight()
  const data = trace()
  const laps = measureLaps(data)
  assert.equal(laps.length, 8)
  laps.forEach(checkLap)
  data.frames[3780].pose[0] += 2
  assert.throws(() => measureLaps(data), /jump/)
  data.frames.splice(3780, 3)
  const slow = measureLaps(data)
  assert.ok(slow[7].worst > 65)
  assert.throws(() => checkLap(slow[7]), /budget/)
})
