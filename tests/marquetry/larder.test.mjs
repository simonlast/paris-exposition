import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sharedBy, stocking } from '../../src/marquetry/larder.ts'

// Shapes of four steps, each of which lies in a block of its own, for a library that only tells that.
const words = 5
const head = () => {
  const many = 5,
    steps = 4
  const all = new Uint32Array(words + 8 * many + 6 * steps + 2)
  all.set([many, steps, 1, 16, 0])
  all.set([0, 10, 20, 30, 40, 50], words)
  all.set([1, 2, 3, 4, 5], words + many + 1)
  return all
}
const library = (sizes) => ({
  packed: sizes,
  at: () => ({ head: head() }),
  // Shape n lies in file n, step after step.
  blocksOf: ([file], from) => [[file, from / 10 - 1]],
})

test('What most places miss comes first, and of that what they miss most', () => {
  const sizes = [[], ...Array.from({ length: 3 }, () => [2e7, 2e7, 2e7, 2e7])]
  const shared = sharedBy(library(sizes), [
    [
      [[1], [0, 1], [30, 1]],
      [[2], [0], [1]],
    ],
    [
      [[1], [0], [30]],
      [[3], [0, 1, 2], [8, 8, 1]],
    ],
  ])
  // Three blocks fill a lot, and in each the files keep their order.
  assert.deepEqual(shared, [1, 0, 1, 3, 0, 2, 1, 1, 1, 2, 0, 1, 3, 2, 1])
  // What lies between two of a lot comes along, as another request costs more.
  const between = sharedBy(library([[], [1, 1, 1, 1]]), [[[[1], [0, 3]]]])
  assert.deepEqual(between, [1, 0, 4])
})

test('What everybody has comes again only where a finer step is written against it', () => {
  // Step 3 replaces the piece that step 1 brings.
  const own = library([[], [1, 1, 1, 1]])
  const all = head()
  all[words + 6 + 5 + 5 + 5 + 2] = 3 + 1
  own.at = () => ({ head: all })
  assert.deepEqual(sharedBy(own, [[[[1], [0, 1, 2, 3]]]], [[[1], [0, 1, 2]]]), [1, 1, 3])
})

test('It hands out what is missing, neighbours together, up to so many bytes', () => {
  const sizes = [[], [1, 1, 1, 1, 1, 1], [1, 1, 1]]
  const there = new Set(['1 2'])
  const all = (most, many) => {
    const some = stocking([1, 0, 6, 2, 1, 2], sizes, (f, b) => there.has(`${f} ${b}`), most)
    const out = []
    for (let part; (part = some.next(many));) out.push(`${part.file} ${part.first}-${part.last}`)
    return out
  }
  assert.deepEqual(all(100, 2), ['1 0-1', '1 3-4', '1 5-5', '2 1-2'])
  assert.deepEqual(all(5, 16), ['1 0-1', '1 3-5'])
})
