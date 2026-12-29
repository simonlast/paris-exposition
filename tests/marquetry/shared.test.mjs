import assert from 'node:assert/strict'
import test from 'node:test'
import { evenParts, sharedCorners } from '../../src/marquetry/shared.ts'

const check = (list, first = 0, corners = list.length - first) => {
  const { order, told } = sharedCorners(list, first, corners)
  const begun = new Set()
  for (let t = 0; t < corners / 3; t++) {
    const was = [0, 1, 2].map((k) => list[first + 3 * t + k])
    const now = [0, 1, 2].map((k) => told[order[3 * t + k]] & 65535)
    // The same triangle, turned the same way.
    assert.ok([0, 1, 2].some((c) => was.every((v, k) => v === now[(k + c) % 3])))
    // Its first corner says which it is, and no other begins there.
    assert.equal(told[order[3 * t]] >>> 16, t)
    assert.ok(!begun.has(order[3 * t]))
    begun.add(order[3 * t])
  }
  return told.length
}

test('Triangles that share corners each begin with one of their own', () => {
  // Fans, as leaves are, with something before them in the list.
  const fans = [7, 7, 7]
  for (let leaf = 0; leaf < 16; leaf++)
    for (let k = 1; k < 9; k++) fans.push(10 * leaf, 10 * leaf + k, 10 * leaf + k + 1)
  assert.equal(check(fans, 3), 160)
  // A grid has fewer corners than triangles.
  const grid = []
  for (let y = 0; y < 20; y++)
    for (let x = 0; x < 20; x++) {
      const a = 21 * y + x
      grid.push(a, a + 1, a + 21, a + 1, a + 22, a + 21)
    }
  assert.ok(check(grid) <= 1.05 * 800)
  // Nothing to share.
  assert.equal(sharedCorners([0, 1, 2, 3, 4, 5], 0, 6), undefined)
  assert.equal(sharedCorners([0, 1, 70000, 0, 70000, 2], 0, 6), undefined)
})

test('A bunch of equal leaves is known as such', () => {
  const list = [9, 9, 9]
  for (let leaf = 0; leaf < 16; leaf++) for (const k of [0, 1, 2, 0, 2, 3]) list.push(4 * leaf + k)
  assert.equal(evenParts(list, 3, 96, 16), 2 + 65536 * 4)
  // One leaf that reaches into the next, and one too few.
  assert.equal(evenParts(list.with(8, 4), 3, 96, 16), undefined)
  assert.equal(evenParts(list, 3, 90, 16), undefined)
  assert.equal(evenParts([0, 1, 2], 0, 3, 16), undefined)
})
