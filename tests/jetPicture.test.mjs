import assert from 'node:assert/strict'
import { test } from 'node:test'
import { long, tall } from '../src/renderer/jetDots.ts'
import { jetPicture } from '../src/renderer/jetPicture.ts'

test('the picture of a jet hides nothing at its edges and closes on itself', () => {
  const { data } = jetPicture().image
  const row = (y) => data.subarray(y * long * 4, (y + 1) * long * 4).filter((_, i) => i % 4 === 0)
  for (const y of [0, 511, 512, 767]) assert.equal(Math.max(...row(y)), 0)
  assert.equal(data.length, long * tall * 4)
})
