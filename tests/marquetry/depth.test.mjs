import assert from 'node:assert/strict'
import test from 'node:test'
import { gzipSync } from 'node:zlib'
import { packDepth, roughDepth, smoothDepth, unpackDepth } from '../../src/marquetry/depth.ts'

test('A picture of depths comes back as it was, and takes a small part of its room', () => {
  const wide = 256
  // A slope, a roof on it, leaves, and the ends of what a number can hold.
  const depths = Uint16Array.from({ length: wide * wide }, (_, i) => {
    const x = i % wide,
      y = Math.floor(i / wide)
    if (y < 2) return x % 2 ? 65535 : 0
    if (x > 40 && x < 120 && y > 60 && y < 200) return 30000 + 9 * x
    if (x > 200 && y > 200) return 20000 + ((x * 7919 + y * 104729) % 4000)
    return 40000 + 3 * x + 11 * y
  })
  const packed = packDepth(depths, wide)
  assert.deepEqual(unpackDepth(packed, wide), depths)
  assert.ok(gzipSync(packed).length < 0.12 * depths.byteLength)
})

test('A rough picture of depths keeps slopes as they were, and edges where they were', () => {
  const wide = 64
  const slope = (x, y) => 20000 + 3 * x + 11 * y
  const depths = Uint16Array.from({ length: wide * wide }, (_, i) => {
    const x = i % wide,
      y = Math.floor(i / wide)
    return x >= 32 ? 40000 : slope(x, y)
  })
  const back = smoothDepth(roughDepth(depths, wide), wide / 4)
  for (let i = 0; i < depths.length; i++) {
    // Two dots beside the edge may go to either side.
    const x = i % wide
    if (x >= 30 && x < 34) assert.ok(back[i] === 40000 || back[i] < 21000)
    else assert.ok(Math.abs(back[i] - depths[i]) <= 23, `${x}: ${back[i]} for ${depths[i]}`)
  }
  assert.equal(back[5 * wide + 7], depths[5 * wide + 7])
})
