import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const kerbs = JSON.parse(readFileSync('src/ground/concordeKerbs.json', 'utf8'))
const points = kerbs.flatMap(({ line }) =>
  Array.from({ length: line.length / 3 }, (_, i) => line.slice(3 * i, 3 * i + 2)),
)

test('the refuges and the gate of the Place de la Concorde have raised kerbs', () => {
  // Fifteen refuges and the island with the lamp are closed rings.
  assert.equal(kerbs.filter((k) => k.closed).length, 16)
  // The kerb lies in front of the ring of piers, centred on (338.3, -155.3).
  const front = points.filter(([x, z]) => x < 375 && z < -140 && z > -165).map(([x]) => x)
  assert.ok(Math.min(...front) > 338.3 + 13.2 + 5)
  // It runs straight there, 19.3 m out from the middle of the ring (A47212S).
  const run = points
    .map(([x, z]) => [
      0.995 * (x - 338.3) - 0.0995 * (z + 155.3),
      0.995 * (z + 155.3) + 0.0995 * (x - 338.3),
    ])
    .filter(([out, along]) => out > 18 && out < 40 && along > -14 && along < 24)
  assert.ok(run.length > 35 && run.every(([out]) => Math.abs(out - 19.3) < 0.05))
  for (const { line } of kerbs)
    for (let i = 3; i < line.length; i += 3) {
      assert.equal(line[i + 2] - line[i - 1], 1)
      const stone = Math.hypot(line[i] - line[i - 3], line[i + 1] - line[i - 2])
      assert.ok(stone > 0.5 && stone < 1.3, `a stone of ${stone} m`)
    }
})

test('every kerb sweeps into sound geometry', async () => {
  const { borderGeometry } = await import('../src/ground/border.ts')
  assert.ok(borderGeometry().getAttribute('position').array.every(Number.isFinite))
})
