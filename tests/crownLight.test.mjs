import assert from 'node:assert/strict'
import test from 'node:test'
import { readCrowns } from '../src/light/crowns.ts'
import { crownsOf } from '../tools/packedFiles.mjs'

// Thirty-three trees, so that the last begins a new row, with 2 by 3 by 4 cells.
const [trees, x, y, z] = [33, 2, 3, 4]
const cell = (tree, a, b, c, k) => (tree * 31 + a * 17 + b * 7 + c * 3 + k * 101) % 256
const places = Int32Array.from({ length: 2 * trees }, (_, i) => 100 * i)
function written() {
  const head = Int32Array.from([trees, 1, x, y, z, 7])
  const box = Float32Array.from([-1, 0, -2, 1, 5, 2])
  const cells = []
  for (let k = 0; k < 4; k++)
    for (let tree = 0; tree < trees; tree++)
      for (let a = 0; a < x; a++)
        for (let b = 0; b < y; b++) for (let c = 0; c < z; c++) cells.push(cell(tree, a, b, c, k))
  return new Uint8Array([
    ...[head, box, places].flatMap(({ buffer }) => [...new Uint8Array(buffer)]),
    ...cells,
  ])
}
// As the vertex of a leaf looks for the light of `tree`, which has number `at` on the card.
function finds({ all, size }, tree, at) {
  for (let a = 0; a < x; a++)
    for (let b = 0; b < y; b++)
      for (let c = 0; c < z; c++)
        for (let k = 0; k < 4; k++) {
          const [i, j] = [(at % 32) * z + c, Math.floor(at / 32) * y + b]
          assert.equal(all[4 * ((a * size[1] + j) * size[0] + i) + k], cell(tree, a, b, c, k))
        }
}

test('Each tree finds its cells again in the picture on the card', () => {
  const got = readCrowns(written().buffer)
  assert.deepEqual(got.cells, [x, y, z])
  assert.deepEqual([...got.names], [7])
  assert.deepEqual([...got.sides], [-1, 0, -2, 1, 5, 2])
  assert.deepEqual([...got.places], [...places])
  assert.equal(got.all.length, 4 * got.size[0] * got.size[1] * got.size[2])
  for (const tree of [0, 1, 31, 32]) finds(got, tree, tree)
})
test('Two files with some trees each make the same picture as one', () => {
  const near = ([at]) => at % 6 === 0
  const [first, second] = [near, (at) => !near(at)].map((wanted) => crownsOf(written(), wanted))
  assert.equal(first.trees + second.trees, trees)
  assert.ok(first.trees && second.trees)
  const got = readCrowns(first.file.buffer, trees)
  const all = [...got.places]
  const more = readCrowns(second.file.buffer, trees, first.trees, got.all)
  assert.equal(more.all, got.all)
  assert.deepEqual(more.size, got.size)
  all.push(...more.places)
  for (let at = 0; at < trees; at++) finds(got, all[2 * at] / 200, at)
  assert.equal(new Set(all.filter((_, i) => !(i % 2))).size, trees)
})
