// Sweep the angular correction before texture fetch and the final screen-edge taper.
// Coordinates are world metres, slope and elevation are dimensionless.
import assert from 'node:assert/strict'
import { MathUtils as M } from 'three'
import {
  bridgePoint,
  drift,
  railOffset,
  skew,
  station,
  transverse,
  waterLevel,
} from '../../../src/archive/surveys/bridgeSurvey.ts'
import { archSoffit, halfSpan } from '../../../src/places/bridge/bridgeProfile.ts'
const clamp = (v) => M.clamp(v, 0, 1)
const smooth = (a, b, v) => M.smoothstep(v, a, b)
const frame = (x, z) => [(x - drift * z) / (1 + drift * skew), (z + skew * x) / (1 + drift * skew)]
for (const b of [-halfSpan, -18, 0, 24, halfSpan])
  for (const u of [-railOffset, railOffset, -155, 52]) {
    const { x, z } = bridgePoint(u, b),
      [a, c] = frame(x, z)
    assert.ok(
      Math.abs(a - u) + Math.abs(c - b) + Math.abs(a - transverse(x, z)) + Math.abs(c - station(x, z)) <
        1e-11,
    )
  }
function coverage(lo, hi, mu, elevation, lost) {
  const k = 1.5 * lost,
    c = 0.5 * (mu + elevation)
  const integral = (angle) => {
    const t = M.clamp((angle - elevation) / (2 * k), -1, 1),
      q = t * t
    return (
      c * t * (1 - q / 3) +
      k * (1 - 6 * c) * q * (0.5 - 0.25 * q) -
      6 * k * k * q * t * (1 / 3 - 0.2 * q)
    )
  }
  return (integral(hi) - integral(lo)) / Math.max(0.0001, integral(1) - integral(0))
}
// Independent midpoint quadrature of the density, with clipping at the horizon.
for (const [a, b] of [
  [0.03, 0.12],
  [0.12, 0.03],
  [0.01, 0.01],
])
  for (const e of [-0.04, 0.03, 0.1]) {
    const area = (a, b) => {
      let sum = 0
      for (let i = 0; i < 2048; i++) {
        const q = a + ((b - a) * (i + 0.5)) / 2048,
          t = (q - e) / 0.15
        sum += Math.max(0, 1 - t * t) * (0.05 + q) * (1 - 0.45 * t)
      }
      return sum * (b - a)
    }
    assert.ok(Math.abs(coverage(a, b, 0.05, e, 0.05) - area(a, b) / area(0, 0.26)) < 1e-5)
  }
let worst,
  max = 0,
  reverse = 0,
  positive = 0,
  count = 0,
  near = 0,
  clipped = 0
function aperture(x, z, heading, mu, elevation, lost) {
  count++
  if (lost < 0.005 || mu > 0.25) return 0
  const [u, b] = frame(x, z),
    [du, db] = frame(Math.cos(heading), Math.sin(heading))
  if (Math.abs(du) < 0.25) return 0
  const nearPlane = (-railOffset * Math.sign(du) - u) / du
  if (nearPlane <= 0) return 0
  const farPlane = (railOffset * Math.sign(du) - u) / du
  const start = b + nearPlane * db,
    end = b + farPlane * db,
    across = Math.max(Math.abs(start), Math.abs(end)) / halfSpan
  if (across >= 1) return 0
  const rise = (station, run) => {
    const h = archSoffit(station) - waterLevel
    return h / Math.hypot(h, run)
  }
  const lo = rise(end, farPlane),
    hi = rise(start, nearPlane)
  let w = coverage(lo, hi, mu, elevation, lost)
  w *= smooth(-0.5 * lost, 0.9 * lost, lo - elevation)
  w *= (1 - smooth(0.65, 1, across)) * smooth(0, 8, nearPlane)
  w *= smooth(0.005, 0.03, lost) * (1 - smooth(0.15, 0.25, mu))
  assert.ok(Number.isFinite(w))
  if (lo > hi) {
    reverse++
    assert.ok(w < 0.001)
  }
  if (w < 0.001) return 0
  positive++
  if (w > 1) clipped++
  if (across > 0.99) near = Math.max(near, w)
  return clamp(w)
}
for (const x of [-190, -83, -28, 0, 27, 60, 155])
  for (const z of [-51, -26, 4, 34, 50])
    for (const properties of [
      [0.02, -0.025, 0.05],
      [0.05, 0.05, 0.045],
      [0.15, 0.14, 0.034],
      [0.03, -0.065, 0.013],
    ]) {
      let prev = 0
      for (let i = -1800; i <= 1800; i++) {
        const w = aperture(x, z, (i * Math.PI) / 1800, ...properties)
        if (i !== -1800 && Math.abs(w - prev) > max) {
          max = Math.abs(w - prev)
          worst = { x, z, heading: i / 10, properties }
        }
        prev = w
      }
    }
console.log({ count, positive, reverse, clipped, near, max, worst })
assert.ok(reverse > 0 && positive > 0)
assert.ok(near < 0.004 && max < 0.03 && clipped === 0)
