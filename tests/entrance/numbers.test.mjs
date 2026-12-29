import assert from 'node:assert/strict'
import { test } from 'node:test'
import { read, write } from '../../src/loading/entrance/numbers.ts'

// Always the same numbers, some near their neighbours and some anywhere.
const some = (many, most) => {
  let seed = 7,
    at = 0
  return Array.from({ length: many }, (_, i) => {
    seed = (seed * 48271) % 2147483647
    at = i % 11 ? at + (seed % 9) - 4 : seed * 3
    return ((at % most) + most) % most
  })
}
test('Numbers of every size come back byte for byte, however they were guessed', () => {
  for (const [size, kind] of [
    [1, Uint8Array],
    [2, Uint16Array],
    [4, Uint32Array],
  ])
    for (const by of ['corner', 'above', 'none'])
      for (const across of [1, 3, 4]) {
        const how = { size, across, wide: 10, by }
        const bytes = new Uint8Array(kind.from(some(across * 10 * 7, 2 ** (8 * size))).buffer)
        assert.deepEqual(read(write(bytes, how), how), bytes, JSON.stringify(how))
      }
})
test('Where there are few different numbers a list of them comes first', () => {
  const bytes = new Uint8Array(Uint16Array.from(some(400, 200), (x) => x * 300).buffer)
  const how = { size: 2, across: 4, wide: 10, by: 'corner', list: 1 }
  const packed = write(bytes, how)
  how.list = packed.length - 400
  assert.deepEqual(read(packed, how), bytes)
})
