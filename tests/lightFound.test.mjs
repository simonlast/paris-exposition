import { test } from 'node:test'
import assert from 'node:assert/strict'
import { placesFound } from '../src/light/found.ts'

test('Copies are found again where they stand, and only by their own shape', () => {
  const all = placesFound(4)
  const at = (i) => [((i * 37) % 500) / 7 - 30, (i % 11) / 3, ((i * 91) % 700) / 9 - 40]
  for (let i = 0; i < 3000; i++) all.add(i % 5, ...at(i), i)
  // Some way off, as numbers are rounded.
  for (let i = 0; i < 3000; i++) {
    const [x, y, z] = at(i)
    const found = all.find(i % 5, x + 0.006, y - 0.006, z + 0.006)
    assert.deepEqual([at(found), found % 5], [[x, y, z], i % 5])
  }
  assert.equal(all.find(0, ...at(1).map((v) => v + 0.05)), -1)
  assert.equal(all.find(7, ...at(0)), -1)
  // The nearest counts, and of two at one place the one that came last.
  const two = placesFound()
  two.add(1, 2, 0, 2, 5)
  two.add(1, 2.015, 0, 2, 6)
  two.add(1, 2.015, 0, 2, 7)
  assert.equal(two.find(1, 2.001, 0, 2), 5)
  assert.equal(two.find(1, 2.012, 0, 2), 7)
})
