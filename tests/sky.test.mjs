import test from 'node:test'
import assert from 'node:assert/strict'
import { sunAt, registration } from '../src/renderer/sky.ts'

test('The 18 June walk has afternoon light from the west-northwest, accounting for bridge bearing', () => {
  const d = sunAt(169, 17.5, 48.863646, 2.313536, 4)
  const az = ((Math.atan2(d.x, -d.z) * 180) / Math.PI + 364) % 360
  assert.ok(Math.abs(az - 282.15) < 0.3)
  assert.ok(Math.abs((Math.asin(d.y) * 180) / Math.PI - 20.83) < 0.3)
  assert.ok(Math.abs(d.length() - 1) < 1e-9)
  assert.ok(d.x < 0 && d.z < 0)
})
test('Panorama hotspot stays registered to the directional light in June and October', () => {
  for (const [day, hour] of [
    [169, 17.5],
    [169, 7.35],
    [285, 13.75],
    [285, 14.5],
  ]) {
    const sun = sunAt(day, hour, 48.863646, 2.313536, 4)
    const { rotation, slope } = registration(sun)
    const u = 0.5 + (Math.atan2(sun.z, sun.x) + rotation) / (2 * Math.PI)
    const v = (Math.atan2(sun.y * slope, Math.hypot(sun.x, sun.z)) * 2) / Math.PI
    assert.ok(Math.abs(u * 1024 - 614.5) < 1e-6)
    assert.ok(Math.abs((1 - v) * 256 - 133.5) < 1e-6)
  }
})
