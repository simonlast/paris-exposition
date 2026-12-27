import test from 'node:test'
import assert from 'node:assert/strict'
import { outer, outerHit } from '../src/places/outer/plan.ts'
import { bed, inside, lawns, porch, roseraieHit, walls } from '../src/places/outer/roseraiePlan.ts'
import { northTrees } from '../src/plants/northTrees.ts'

test('A visitor can walk through the porch and round the bed', () => {
  for (let x = 9; x > 4.6; x -= 0.1)
    assert.ok(!roseraieHit(x, porch.z, 0.25), `porch at ${x.toFixed(1)}`)
  for (const [x, z] of [
    [5, 0],
    [0, 4],
    [-5.2, 0],
    [0, -4.3],
    [-0.6, -8],
    [-0.6, 8],
    [-8.5, 0],
  ])
    assert.ok(!roseraieHit(x, z, 0.25), `(${x}, ${z})`)
})
test('Walls, beds and pillars stop a visitor', () => {
  for (const [x, z] of [
    [0, 0],
    [7.5, -4],
    [7.5, 5],
    [-7, 5.4],
    [6.6, porch.z + porch.half - 0.1],
    [6.6, porch.z - porch.half + 0.1],
  ])
    assert.ok(roseraieHit(x, z), `(${x}, ${z})`)
})
test('Grass lies inside the walls and clear of the bed', () => {
  const ring = [...walls[0], ...walls[1], ...walls[3], ...walls[2]]
  for (const line of lawns)
    for (const [x, z] of line) {
      assert.ok(inside(ring, x, z), `(${x}, ${z})`)
      assert.ok(!inside(bed, x, z), `(${x}, ${z})`)
    }
})
// Plate VII puts 17 m between the middle of the garden and the side wall of Spain.
test('The garden lies between the post office and Spain, as on plate VII', () => {
  const { Roseraie: r, Espagne: s, Postes: p } = outer
  assert.ok(Math.abs(s.x - 7.6 - r.x - 17.8) < 1)
  assert.ok(r.x - p.x > 15 && r.x - p.x < 17)
  assert.ok(!outerHit('87', r.x, r.z, 0))
  const a = (r.bearing * Math.PI) / 180
  for (const t of northTrees()) {
    const [x, z] = [t.x - r.x, t.z - r.z]
    const at = [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)]
    assert.ok(
      !inside([...walls[0], ...walls[1], ...walls[3], ...walls[2]], ...at),
      `tree at (${t.x}, ${t.z})`,
    )
  }
})
