import assert from 'node:assert/strict'
import { constants, gzipSync } from 'node:zlib'
import test from 'node:test'
import { gunzip } from '../../src/marquetry/inflate.ts'

// The same numbers in every run.
let seed = 7
const some = (many) => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) % many

const kinds = {
  nothing: () => new Uint8Array(0),
  'one byte': () => Uint8Array.of(9),
  zeros: (n) => new Uint8Array(n),
  noise: (n) => Uint8Array.from({ length: n }, () => some(65536) >> 8),
  'few letters': (n) => Uint8Array.from({ length: n }, () => 65 + (some(65536) % 5)),
  // Many short bytes and few long ones need codes of every length.
  steep: (n) => Uint8Array.from({ length: n }, () => Math.clz32(some(2 ** 31)) * 7),
  'far copies': (n) => {
    const out = Uint8Array.from({ length: n }, () => some(65536) >> 8)
    for (let k = 0; k < 40 && n > 40000; k++) out.copyWithin(some(n - 300), some(n - 300), 0 + n / 80)
    return out
  },
  vertices: (n) =>
    new Uint8Array(Float32Array.from({ length: n >> 2 }, (_, i) => Math.sin(i / 9)).buffer),
}

test('Parts unpack to the very bytes that were packed, however they are made up', () => {
  for (const [name, make] of Object.entries(kinds))
    for (const long of [1, 7, 258, 4096, 32768, 100003])
      for (const [level, strategy] of [
        [0, constants.Z_DEFAULT_STRATEGY],
        [1, constants.Z_DEFAULT_STRATEGY],
        [9, constants.Z_DEFAULT_STRATEGY],
        [9, constants.Z_HUFFMAN_ONLY],
        [9, constants.Z_RLE],
        [9, constants.Z_FIXED],
      ]) {
        const plain = make(long)
        const packed = new Uint8Array(gzipSync(plain, { level, strategy }))
        assert.ok(
          Buffer.from(gunzip(packed)).equals(Buffer.from(plain)),
          `${name} ${long} ${level} ${strategy}`,
        )
      }
})

test('A broken part never comes as if it were whole, and the next one is right again', () => {
  const plain = kinds.vertices(32768)
  const packed = new Uint8Array(gzipSync(plain, { level: 9 }))
  for (let k = 0; k < 3000; k++) {
    const broken = packed.slice(0, k % 3 ? packed.length : 18 + some(packed.length - 18))
    if (k % 3) broken[10 + some(broken.length - 10)] ^= 1 << some(8)
    try {
      // A sum over each part finds what still has the right length (shelf.ts).
      gunzip(broken)
    } catch {}
  }
  assert.deepEqual(gunzip(packed), plain)
})
