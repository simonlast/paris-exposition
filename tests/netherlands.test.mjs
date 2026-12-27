import test from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, places, walkable } from '../src/world/model.ts'

// Points in the building's own frame, x to the river and z to the visitors.
const yaw = (-5.71 * Math.PI) / 180
const site = places.find((p) => p.ref === '67')
const place = ([u, v]) => {
  const x = 34.31 / 2 - 13.57 - v,
    z = u
  return [
    site.x + x * Math.cos(yaw) - z * Math.sin(yaw),
    site.z + x * Math.sin(yaw) + z * Math.cos(yaw),
  ]
}
const free = (p) => walkable(...place(p))

test('Netherlands · the brick path leads between the pools into the hall', () => {
  let y = groundHeight(...place([0, 14]))
  for (let v = 14; v > -6.4; v -= 0.1) {
    assert.ok(free([0, v]), 'blocked at ' + v.toFixed(1))
    const next = groundHeight(...place([0, v]))
    assert.ok(Math.abs(next - y) < 0.2, 'a step at ' + v.toFixed(1))
    y = next
  }
  assert.ok(Math.abs(y - 0.35) < 0.01)
  assert.ok(free([2.6, -3]) && free([-2.6, -3]))
})

test('Netherlands · water, piers, walls and furniture stop a visitor', () => {
  for (const u of [-1, 1])
    for (const p of [
      [5 * u, 7],
      [1.9 * u, 8.8],
      [1.05 * u, 1],
      [5.2 * u, -4],
      [3.8 * u, -4],
    ])
      assert.ok(!free(p), p.join())
  assert.ok(!free([0, -7.8]) && !free([0, -13.3]))
})
