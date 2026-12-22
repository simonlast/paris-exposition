import { test } from 'node:test'
import assert from 'node:assert/strict'
import { size } from '../src/cours/plan.ts'
import { groundHeight, walkable, walkStep } from '../src/model.ts'

function walk(points) {
  const v = { x: points[0][0], z: points[0][1] }
  for (const [x, z] of points.slice(1)) {
    for (let i = 0; i < 600 && Math.hypot(x - v.x, z - v.z) > 0.1; i++) {
      const d = Math.hypot(x - v.x, z - v.z)
      walkStep(v, ((x - v.x) / d) * 0.08, ((z - v.z) / d) * 0.08)
    }
    assert.ok(Math.hypot(x - v.x, z - v.z) <= 0.1, `Stopped at ${v.x},${v.z} on the way to ${x},${z}`)
  }
}
// Points in the model of the Polish front, whose axis runs west to the basin.
const site = (x, z) => {
  const a = (-5.71 * Math.PI) / 180,
    u = -(z + 19.27) * size.poland,
    v = x * size.poland
  return [199.91 + u * Math.cos(a) - v * Math.sin(a), -113.49 + v * Math.cos(a) + u * Math.sin(a)]
}
test('Poland · the open gate leads round the marble into the court', () => {
  walk([site(-0.26, -46), site(-0.26, -36), site(-1.6, -33), site(-1.6, -29.5)])
  assert.ok(!walkable(...site(0.61, -30.46)))
  assert.ok(!walkable(...site(2.5, -38.2)))
  assert.ok(groundHeight(...site(-0.26, -38.2)) > 0.5)
})
test('Poland · the painted hall is open from the front door to the court', () => {
  walk([site(0, 3), site(0, -4), site(0, -16.7), site(1.6, -13.8), site(0, -16.7), site(0, -29)])
  assert.ok(Math.abs(groundHeight(...site(0, -16.7)) - 0.34 * size.poland) < 0.01)
  assert.ok(!walkable(...site(4.2, -16.7)))
  assert.ok(!walkable(...site(3, -5)))
})
test('Sweden · the steps rise to the portico and the basin stays closed', () => {
  walk([site(-3.6, 20), site(-3.6, 25.8), site(-0.2, 25.9), site(-0.2, 28)])
  assert.ok(!walkable(...site(0, 18)))
  assert.ok(groundHeight(...site(-0.2, 28)) > 0.43)
  assert.equal(groundHeight(...site(-3.6, 20)), 0)
})
