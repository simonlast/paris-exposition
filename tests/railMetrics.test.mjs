import { residuals } from './railMetrics.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
const W = 1440,
  H = 900
const rect = [262, 143, 48, 16, 4]
const dx = 0.4,
  dy = -0.2
const matrix = (i) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, (2 * i * dx) / W, (-2 * i * dy) / H, 0, 1]
const warps = Array.from({ length: 7 }, () => [matrix(-1), matrix(1)])
const frames = Array.from({ length: 9 }, (_, i) =>
  Float32Array.from(
    { length: 56 * 24 },
    (_, k) => 40 + ((k % 56) - (i - 4) * dx) * 2 + Math.floor(k / 56) - (i - 4) * dy,
  ),
)
const backs = [frames[4], frames[4]]
function check(data = frames, returns = backs) {
  return residuals(data, warps, returns, rect, [W, H]).stats
}
test('Off-centre continuous gradient with subpixel drift in both axes', () => {
  const s = check()
  assert.equal(s.mean, 0)
  assert.equal(s.p99, 0)
  assert.equal(s.detail, 1.5)
  assert.equal(s.travel, 4.8)
  assert.equal(s.backPixels, 0)
})
test('Single flash is distinct from a 4x4 contact flash', () => {
  const flash = frames.map((p) => p.slice())
  flash[4][4 * 56 + 4] += 32
  const spike = check(flash)
  assert.equal(spike.tileOver4Pct, 0)
  assert.ok(spike.over12Pct > 0)
  assert.equal(spike.backPixels, 1)
  for (let y = 4; y < 8; y++) for (let x = 4; x < 8; x++) flash[4][y * 56 + x] += 32
  assert.ok(check(flash).tileOver4Pct > 0)
})
test('Reject an incorrect warp before it can silently contaminate metrics', () => {
  assert.throws(
    () => residuals(frames, [[matrix(20), matrix(1)], ...warps], backs, rect, [W, H]),
    /Warp outside/,
  )
})

import { integrated, fidelity } from './railMetrics.mjs'
test('Recover native edge contrast after linear supersample resolve', () => {
  const raw = Uint8ClampedArray.from({ length: 4 * 16 * 16 }, (_, i) =>
    i % 4 === 3 ? 255 : 70 + 80 * (Math.floor(((i / 4) % 16) / 4) % 2),
  )
  const truth = integrated(raw, 4, 4, 4)
  assert.deepEqual(fidelity(truth, truth, 4, 4), { bias: 0, mae: 0, contrast: 1, correlation: 1 })
  const blurred = truth.map((x) => 55 + x * 0.5)
  assert.equal(fidelity(blurred, truth, 4, 4).contrast, 0.5)
  assert.equal(fidelity(blurred, truth, 4, 4).bias, 0)
  assert.throws(() => fidelity(new Uint8Array(64), truth, 4, 4), /Empty/)
})

test('Projected cloth coverage counts every selected tile, including the last', () => {
  const tiles = new Uint8Array((rect[2] * rect[3]) / 16)
  const flash = frames.map((p) => p.slice())
  const selected = () => residuals(flash, warps, backs, rect, [W, H], tiles).stats
  assert.throws(selected, /Empty motion/)
  for (let y = 16; y < 20; y++) for (let x = 48; x < 52; x++) flash[4][y * 56 + x] += 32
  tiles[tiles.length - 1] = 1
  assert.equal(selected().backPixels, 16)
  assert.ok(selected().tileOver4Pct > 14 && selected().over12Pct > 14)
  tiles.fill(1)
  assert.deepEqual(selected(), check(flash))
})
