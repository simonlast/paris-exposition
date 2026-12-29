import { test } from 'node:test'
import { ok } from 'node:assert/strict'
import * as T from 'three'
import { cloudDrift } from '../src/light/drift.ts'
import { registration, stay } from '../src/renderer/sky.ts'
import { parisLight } from '../src/light/parisLight.ts'

// The same steps as skyScan in the shader: where in the scan a direction reads.
function place(d, sun, phase) {
  const c = d.dot(sun)
  const { slope } = registration(sun)
  const scale = 1 + (slope - 1) * T.MathUtils.smoothstep(c, 0.24, 0.985)
  const y = Math.max(0, d.y) * scale
  const move = 1 - T.MathUtils.smoothstep(c, stay[0], stay[1])
  return new T.Vector3(d.x + phase[0] * move * y, y, d.z + phase[1] * move * y).normalize()
}
const from = (turn, rise) =>
  new T.Vector3(Math.cos(rise) * Math.cos(turn), Math.sin(rise), Math.cos(rise) * Math.sin(turn))

test('Drifting clouds are never drawn out into streaks', () => {
  const { sun } = parisLight()
  const rad = Math.PI / 180,
    h = 1e-3
  let worst = 0
  for (let seconds = 0; seconds < 480; seconds += 30) {
    const phase = cloudDrift(seconds)
    for (let rise = 12; rise < 88; rise += 4)
      for (let turn = 0; turn < 360; turn += 6) {
        const [a, e] = [turn * rad, rise * rad]
        const slope = (p, q) =>
          place(p, sun, phase)
            .sub(place(q, sun, phase))
            .divideScalar(2 * h)
        const up = slope(from(a, e + h), from(a, e - h))
        const k = h / Math.cos(e)
        const side = slope(from(a + k, e), from(a - k, e))
        const [A, B, C] = [up.lengthSq(), side.lengthSq(), up.dot(side)]
        const q = Math.hypot((A - B) / 2, C)
        worst = Math.max(worst, Math.sqrt(((A + B) / 2 + q) / Math.max(1e-9, (A + B) / 2 - q)))
      }
  }
  // It reached 12,000 when the clouds came to rest within 30 degrees of the sun.
  ok(worst < 2.5, `a cloud is drawn out ${worst.toFixed(1)} times`)
})
