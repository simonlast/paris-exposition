import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gateGrowth, gateRing, size } from '../src/places/cours/plan.ts'
import { groundHeight, places, walkable, walkStep } from '../src/world/model.ts'
import { welcome } from '../src/kit/sculptureSites.ts'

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
    u = -(z + 14.97) * size.poland,
    v = x * size.poland
  return [195.86 + u * Math.cos(a) - v * Math.sin(a), -113.09 + v * Math.cos(a) + u * Math.sin(a)]
}
test('Poland · the open gate leads round the marble into the court', () => {
  // Past the end of the leaf that stands open.
  walk([site(-0.26, -37.1), site(-0.68, -31), site(-0.68, -28), site(-1.6, -25), site(-1.6, -22.2)])
  assert.ok(!walkable(...site(0.61, -22.74)))
  assert.ok(!walkable(...site(2.5, -29.6)))
  assert.ok(groundHeight(...site(-0.26, -29.6)) > 0.5)
})
test('Poland · the painted hall is open from the front door to the court', () => {
  walk([site(0, 3), site(0, -4), site(0, -11.6), site(1.6, -8.7), site(0, -11.6), site(0, -21.5)])
  assert.ok(Math.abs(groundHeight(...site(0, -11.6)) - 0.34 * size.poland) < 0.01)
  assert.ok(!walkable(...site(4.2, -11.6)))
  assert.ok(!walkable(...site(3, -4)))
})
test('Sweden · the steps rise to the portico and the basin stays closed', () => {
  walk([site(-3.6, 20), site(-3.6, 25.8), site(-0.2, 25.9), site(-0.2, 28)])
  assert.ok(!walkable(...site(0, 18)))
  assert.ok(groundHeight(...site(-0.2, 28)) > 0.43)
  assert.equal(groundHeight(...site(-3.6, 20)), 0)
})

test('a finish finds its place in the world when it is drawn in copies', () => {
  // The amusement park drew copies of the plaster, and every wall lost its place.
  for (const file of [
    'places/cours/materials.ts',
    'places/cours/glazing.ts',
    'places/italy/materials.ts',
  ])
    assert.ok(
      !readFileSync(new URL('../src/' + file, import.meta.url), 'utf8').includes(
        '(modelMatrix*vec4(position',
      ),
      file + ' should use siteOf',
    )
})
test('Porte de la Concorde · the statue of welcome stands on her block', () => {
  const gate = places.find((p) => p.kind === 'gate')
  const [side, out] = gateRing.statue.map((v) => v * gateRing.scale * gateGrowth)
  const a = (-gate.rot * Math.PI) / 180
  const [x, z] = [
    gate.x + out * Math.cos(a) - side * Math.sin(a),
    gate.z - out * Math.sin(a) - side * Math.cos(a),
  ]
  assert.ok(Math.hypot(welcome.x - x, welcome.z - z) < 0.05)
  assert.ok(Math.abs(welcome.y - 4.28 * gateRing.scale * gateGrowth) < 0.02)
})
