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
  for (let z = 128.6; z < 141.1; z += 0.1) {
    assert.ok(walkable(46.2, z))
    assert.equal(groundHeight(46.2, z), pomoneSteps.terrace)
    assert.ok(!walkable(60.91, z))
  }
  for (const z of [129.06, 131.5, 133.23, 139.3, 140.8]) {
    assert.equal(walkable(42.2, z), z !== 129.06)
    for (const x of [42.95, 43.7, 44.645, 45.1]) assert.ok(!walkable(x, z))
  }
  // Even sprinting at the maximum 70 ms timestep cannot skip a retaining edge.
  for (const edge of [pomoneSteps.north, pomoneSteps.south]) {
    for (const offset of [-0.42, 0, 0.42]) assert.ok(!walkable(47.2, edge + offset))
  }
})

test('Walk between the gallery piers without passing through them', () => {
  for (const z of [127.336, 133.238, 139.14]) assert.ok(!walkable(58, z))
  for (const x of [58, 59.1, 60.7]) assert.ok(!walkable(x, 138.61))
  for (const z of [130.287, 134.79, 136.189]) {
    for (let x = 51.2; x < 60.9; x += 0.05) {
      assert.ok(walkable(x, z))
      assert.equal(groundHeight(x, z), pomoneSteps.terrace)
    }
    assert.ok(!walkable(60.91, z))
  }
})

test('Walk around the chairs, not through the bed or solitary seat', async () => {
  const { pomoneSeats, pomoneTree } = await import('../src/pomoneSeats.ts')
  for (const [x, z] of pomoneSeats) {
    assert.equal(walkable(x, z), false)
    assert.equal(groundHeight(x, z), x > 44.2 ? 0.634 : 0)
    assert.equal(walkable(x + 0.2, z + 0.24), false)
  }
  for (let z = 129.7; z < 134.5; z += 0.05) assert.equal(walkable(42.01, z), true)
  for (let x = 37.2; x < 42.35; x += 0.05) assert.equal(walkable(x, 129.06), false)
  assert.equal(walkable(pomoneTree.x, pomoneTree.z), false)
  assert.equal(walkable(56.98, 114.31), true, 'retired tree position still blocked')
})

test('Pomone approach crosses the reflection boundary, clearing the clipped standards and beds', async () => {
  const { pomonePots, pomoneSeats } = await import('../src/pomoneSeats.ts')
  for (const p of pomonePots) {
    assert.ok(!walkable(p.x, p.z))
    assert.ok(!walkable(p.x + 0.77, p.z))
  }
  for (const [x, z] of pomoneSeats.filter(([x]) => x < 31.2)) {
    const distance = (41.28 - x + 117.42 - z) / Math.SQRT2
    assert.ok(distance > 8.7 + 2.475 + 0.3, 'chair in the stair planter')
  }
  for (let d = 35; d >= 6; d -= 0.025) {
    const x = 36.012 - d / Math.SQRT2,
      z = 112.152 - d / Math.SQRT2
    assert.ok(walkable(x, z), 'blocked approach at ' + d + ' m')
    assert.equal(groundHeight(x, z), 0)
  }
  for (const side of [-1, 1]) {
    const x = 41.28 - (9.97 + side * 6.55) / Math.SQRT2
    const z = 117.42 - (9.97 - side * 6.55) / Math.SQRT2
    assert.ok(!walkable(x, z), 'can walk through planted bed')
  }
})

test('Gallery · the northern return blocks through-walks and the landing stays supported', () => {
  for (let x = 57.5; x < 68.2; x += 0.05) {
    assert.equal(walkable(x, 107.8), true)
    assert.equal(walkable(x, 108.77), false)
  }
  for (let z = 108.48; z < 126.5; z += 0.05) {
    assert.ok(!walkable(57.8, z))
    assert.ok(walkable(56.88, z))
  }
  for (let z = 140.15; z < 142.5; z += 0.1) {
    assert.equal(groundHeight(58.57, z), 0)
  }
  for (let z = 128.55; z < 138.7; z += 0.1) {
    for (let x = 56.7; x < 61.6; x += 0.05) {
      if (walkable(x, z)) assert.equal(groundHeight(x, z), 0.634)
    }
  }
})

test('Gallery · both arcade ends open between the piers and the eastern edge stays clear', () => {
  // Eye-height contacts on both flanks and at the far end of plot 50.
  for (const [x, z] of [
    [59.61, 145.4],
    [67.6, 141],
    [68.1, 129.9], // within the walking buffer of an eastern pier
    [62.8, 236.1],
    [68.1, 113.8],
    [56.8, 229.25],
    [68.1, 233.6],
  ])
    assert.ok(!walkable(x, z), `inside the gallery at ${x}, ${z}`)

  // Formerly blocked by the generic southwest tower. The reconstructed
  // southern opening leads through to the continuous arcade aisle.
  assert.ok(walkable(57.91, 232.1))
  for (let z = 101; z <= 237; z += 0.1) {
    // The Pomone gallery stands a little east of the plot 50 run.
    assert.ok(walkable(z < 145 ? 69.2 : 68.7, z), `eastern edge at ${z}`)
    if (z > 142.2 && z < 196.1) assert.ok(walkable(57.37, z))
  }
  for (let x = 57.37; x < 68.7; x += 0.1) assert.ok(walkable(x, 236.7))
})
