import assert from 'node:assert/strict'
import test from 'node:test'
import { groundHeight, walkable, walkStep, maitriseArcade as gallery } from '../src/model.ts'

test('Three stair approaches serve all six south arcade bays on one uninterrupted terrace', () => {
  function traverse(x, z, X, Z, start = 0.8) {
    const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.08),
      p = { x, z }
    let h = groundHeight(x, z)
    assert.equal(h, start)
    for (let i = 1; i <= n; i++) {
      walkStep(p, (X - x) / n, (Z - z) / n)
      const y = groundHeight(p.x, p.z)
      assert.ok(y >= h - 1e-9 && y <= h + 0.04, `Unexpected step at ${p.x},${p.z}`)
      h = y
    }
    assert.ok(Math.hypot(p.x - X, p.z - Z) < 1e-8, `Passage blocked at ${p.x},${p.z}`)
    assert.equal(h, 0.8)
  }
  traverse(42.8, 208.1, 58.7, 208.1, 0)
  traverse(53.65, 194.5, 53.65, 201.5, 0)
  traverse(52.8, 238, 52.8, 233, 0)
  const { x, first, pitch, bays } = gallery,
    last = first + bays * pitch
  assert.equal(bays, 6)
  for (const aisle of [58, 59.15]) {
    traverse(aisle, first + 1, aisle, last - 1)
    for (const z of [first + 0.25, last - 0.25]) assert.ok(!walkable(aisle, z), 'Through a return')
  }
  // Cases project into the walking strip of three bays.
  for (const i of [3, 4, 5]) {
    const centre = first + (i - 0.5) * pitch + 1.53
    assert.ok(!walkable(59.5, centre))
    assert.ok(!walkable(59.67, centre))
  }
  for (let i = 0; i <= bays; i++) {
    const pier = first + i * pitch
    for (const dz of [-0.8, 0, 0.8]) assert.ok(!walkable(x, pier + dz), 'Through a pier')
    if (i === bays) break
    const z = pier + pitch / 2
    traverse(54, z, 59.6, z)
    assert.ok(!walkable(60.15, z), 'Through rear glazing')
  }
})
