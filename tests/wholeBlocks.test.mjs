import { test } from 'node:test'
import assert from 'node:assert/strict'
import { wholeBlocks } from '../src/renderer/keep.ts'

test('A packed picture comes back at a size of whole blocks', () => {
  // Holland's windows: 128 by 133 dots at a sixteenth, which the card refused.
  assert.equal(wholeBlocks(2048, 2128, 4), 2)
  assert.equal(wholeBlocks(2048, 2128, 2), 2)
  assert.equal(wholeBlocks(2048, 2048, 4), 4)
  assert.equal(wholeBlocks(1020, 1020, 3), 0)
  assert.equal(wholeBlocks(256, 256, 7), 6)
})
