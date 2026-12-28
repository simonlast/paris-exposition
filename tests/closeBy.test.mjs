import assert from 'node:assert/strict'
import test from 'node:test'
import { closeBy } from '../src/plants/closeBy.ts'

test('whoever is close is found without asking everybody', () => {
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const all = Array.from({ length: 1500 }, () => [600 * random() - 300, 400 * random() - 200])
  // On the edge of a square and exactly as far off as counts.
  all.push([0, 0], [5, 0], [-5, 0], [10, 5], [0, -5])
  const close = ([x, z], [a, b]) => Math.hypot(a - x, b - z) <= 5
  const around = closeBy(all, 5, (p) => p)
  let asked = 0
  for (const one of all) {
    const some = around(...one)
    asked += some.length
    assert.deepEqual(
      new Set(some.filter((o) => close(one, o))),
      new Set(all.filter((o) => close(one, o))),
    )
  }
  assert.ok(asked < 0.01 * all.length ** 2)
})
