import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, pomoneSteps, walkable } from '../src/model.ts'

test('Pomone’s five treads lead continuously from the garden to the terrace', () => {
  const { foot, tread, count, terrace, center } = pomoneSteps
  assert.equal(count, 5)
  for (const z of [center - 2, center, center + 2]) {
    let previous = 0
    for (let i = 0; i <= 1100; i++) {
      const x = 40 + i / 100
      assert.ok(walkable(x, z), `blocked at ${x}, ${z}`)
      const height = groundHeight(x, z)
      assert.ok(height >= previous && height - previous < 0.005)
      previous = height
    }
    assert.equal(previous, terrace)
    for (let i = 0; i < count; i++) {
      const top = ((i + 1) * terrace) / count
      assert.ok(Math.abs(groundHeight(foot + (i + 0.5) * tread, z) - top) < 1e-8)
    }
  }
})

test('The terrace clears the vessels and stops at the borders and arcade', () => {
  for (let z = 122.1; z < 134.6; z += 0.1) {
    assert.ok(walkable(45, z))
    assert.equal(groundHeight(45, z), pomoneSteps.terrace)
    assert.ok(!walkable(54.05, z))
  }
  for (const z of [122.56, 125, 126.73, 132.8, 134.3]) {
    assert.equal(walkable(41, z), z !== 122.56)
    for (const x of [41.75, 42.5, 43.445, 43.9]) assert.ok(!walkable(x, z))
  }
  // Even sprinting at the maximum 70 ms timestep cannot skip a retaining edge.
  for (const edge of [pomoneSteps.north, pomoneSteps.south]) {
    for (const offset of [-0.42, 0, 0.42]) assert.ok(!walkable(46, edge + offset))
  }
})

test('Walk between the gallery piers without passing through them', () => {
  for (const z of [121.48, 126.02, 130.56, 135.1]) assert.ok(!walkable(51.9, z))
  for (const x of [52.55, 53.5, 54]) assert.ok(!walkable(x, 134.35))
  for (const z of [123.75, 128.29, 132.83]) {
    for (let x = 50; x < 54.03; x += 0.05) {
      assert.ok(walkable(x, z))
      assert.equal(groundHeight(x, z), pomoneSteps.terrace)
    }
    assert.ok(!walkable(54.05, z))
  }
})

test('Walk around the chairs, not through the bed or solitary seat', async () => {
  const { pomoneSeats, pomoneTree } = await import('../src/pomoneSeats.ts')
  for (const [x, z] of pomoneSeats) {
    assert.equal(walkable(x, z), false)
    assert.equal(groundHeight(x, z), x > 43 ? 0.634 : 0)
    assert.equal(walkable(x + 0.2, z + 0.24), false)
  }
  for (let z = 123.2; z < 128; z += 0.05) assert.equal(walkable(40.81, z), true)
  for (let x = 36; x < 41.15; x += 0.05) assert.equal(walkable(x, 122.56), false)
  assert.equal(walkable(pomoneTree.x, pomoneTree.z), false)
  assert.equal(walkable(59.82, 101.92), true, 'retired tree position still blocked')
})

test('Pomone approach crosses the reflection boundary, clearing the clipped standards and beds', async () => {
  const { pomonePots, pomoneSeats } = await import('../src/pomoneSeats.ts')
  for (const p of pomonePots) {
    assert.ok(!walkable(p.x, p.z))
    assert.ok(!walkable(p.x + 0.77, p.z))
  }
  for (const [x, z] of pomoneSeats.filter(([x]) => x < 30)) {
    const distance = (40.08 - x + 110.92 - z) / Math.SQRT2
    assert.ok(distance > 8.7 + 2.475 + 0.3, 'chair in the stair planter')
  }
  for (let d = 35; d >= 6; d -= 0.025) {
    const x = 34.812 - d / Math.SQRT2,
      z = 105.652 - d / Math.SQRT2
    assert.ok(walkable(x, z), 'blocked approach at ' + d + ' m')
    assert.equal(groundHeight(x, z), 0)
  }
  for (const side of [-1, 1]) {
    const x = 40.08 - (9.97 + side * 6.55) / Math.SQRT2
    const z = 110.92 - (9.97 - side * 6.55) / Math.SQRT2
    assert.ok(!walkable(x, z), 'can walk through planted bed')
  }
})
