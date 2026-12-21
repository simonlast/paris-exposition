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
    assert.ok(!walkable(59.71, z))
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
  for (const z of [120.836, 126.738, 132.64]) assert.ok(!walkable(56.8, z))
  for (const x of [56.8, 57.9, 59.5]) assert.ok(!walkable(x, 132.11))
  for (const z of [123.787, 128.29, 129.689]) {
    for (let x = 50; x < 59.7; x += 0.05) {
      assert.ok(walkable(x, z))
      assert.equal(groundHeight(x, z), pomoneSteps.terrace)
    }
    assert.ok(!walkable(59.71, z))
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
  assert.equal(walkable(55.78, 107.81), true, 'retired tree position still blocked')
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

test('Gallery · the northern return blocks through-walks and the landing stays supported', () => {
  for (let x = 56.3; x < 67; x += 0.05) {
    assert.equal(walkable(x, 101.3), true)
    assert.equal(walkable(x, 102.27), false)
  }
  for (let z = 101.98; z < 120; z += 0.05) {
    assert.ok(!walkable(56.6, z))
    assert.ok(walkable(55.68, z))
  }
  for (let z = 133.65; z < 136; z += 0.1) {
    assert.equal(groundHeight(57.37, z), 0)
  }
  for (let z = 122.05; z < 132.2; z += 0.1) {
    for (let x = 55.5; x < 60.4; x += 0.05) {
      if (walkable(x, z)) assert.equal(groundHeight(x, z), 0.634)
    }
  }
})

test('Gallery · both arcade ends open between the piers and the eastern edge stays clear', () => {
  // Eye-height contacts on both flanks and at the far end of plot 50.
  for (const [x, z] of [
    [58.41, 138.9],
    [67.6, 134.5],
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
    assert.ok(walkable(68.7, z))
    if (z > 133.6 && z < 196.1) assert.ok(walkable(57.37, z))
  }
  for (let x = 57.37; x < 68.7; x += 0.1) assert.ok(walkable(x, 236.7))
})
