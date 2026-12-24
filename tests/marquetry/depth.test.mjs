import assert from 'node:assert/strict'
import test from 'node:test'
import { gzipSync } from 'node:zlib'
import { packDepth, unpackDepth } from '../../src/marquetry/depth.ts'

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
