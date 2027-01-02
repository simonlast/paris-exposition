import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { unpack, unpackSmall } from '../../src/marquetry/files.ts'

test('A small part unpacked in one go is what the browser would make of it', async () => {
  const file = Uint8Array.from({ length: 2 ** 15 }, (_, i) => (i * i) >> 7)
  const packed = new Uint8Array(gzipSync(file))
  assert.deepEqual(await unpackSmall(packed), file)
  assert.deepEqual(await unpackSmall(packed), await unpack(packed))
})
