import assert from 'node:assert/strict'
import test from 'node:test'
import { owned, spent } from '../../src/marquetry/handed.ts'

test('an answer keeps all it says, and lists that share a buffer still do', () => {
  const buffer = new Float32Array([1, 2, 3, 4]).buffer
  const answer = {
    id: 7,
    none: null,
    names: ['a', 'b'],
    rows: [1, 2, 3],
    packs: [{ whole: new Float32Array(buffer), part: new Uint8Array(buffer, 4, 8) }],
    bytes: new Uint16Array([5, 6]).buffer,
  }
  const same = structuredClone(answer)
  const taken = owned(answer)
  assert.deepEqual(taken, same)
  assert.equal(taken.packs[0].whole.buffer, taken.packs[0].part.buffer)
  assert.ok(buffer.detached)
})
test('what is spent takes no room', () => {
  const list = new Uint32Array(1000)
  spent(list.buffer)
  spent(list.buffer)
  assert.equal(list.length, 0)
})
