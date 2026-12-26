import assert from 'node:assert/strict'
import test from 'node:test'
import { readCrowns } from '../src/light/crowns.ts'

test('Each tree finds its cells again in the picture on the card', () => {
  // Thirty-three trees, so that the last begins a new row, with 2 by 3 by 4 cells.
  const [trees, x, y, z] = [33, 2, 3, 4]
  const head = Int32Array.from([trees, 1, x, y, z, 7])
  const box = Float32Array.from([-1, 0, -2, 1, 5, 2])
  const places = Int32Array.from({ length: 2 * trees }, (_, i) => 100 * i)
  const cell = (tree, a, b, c, k) => (tree * 31 + a * 17 + b * 7 + c * 3 + k * 101) % 256
  const cells = []
  for (let k = 0; k < 4; k++)
    for (let tree = 0; tree < trees; tree++)
      for (let a = 0; a < x; a++)
        for (let b = 0; b < y; b++) for (let c = 0; c < z; c++) cells.push(cell(tree, a, b, c, k))
  const file = new Uint8Array([
    ...[head, box, places].flatMap(({ buffer }) => [...new Uint8Array(buffer)]),
    ...cells,
  ])
  const got = readCrowns(file.buffer)
  assert.deepEqual(got.cells, [x, y, z])
  assert.deepEqual([...got.names], [7])
  assert.deepEqual([...got.sides], [-1, 0, -2, 1, 5, 2])
  assert.deepEqual([...got.places], [...places])
  assert.equal(got.all.length, 4 * got.size[0] * got.size[1] * got.size[2])
  // As the vertex of a leaf looks for it.
  for (const tree of [0, 1, 31, 32])
    for (let a = 0; a < x; a++)
      for (let b = 0; b < y; b++)
        for (let c = 0; c < z; c++)
          for (let k = 0; k < 4; k++) {
            const at = [(tree % 32) * z + c, Math.floor(tree / 32) * y + b, a]
            const to = 4 * ((at[2] * got.size[1] + at[1]) * got.size[0] + at[0]) + k
            assert.equal(got.all[to], cell(tree, a, b, c, k))
          }
})
