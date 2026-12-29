import assert from 'node:assert/strict'
import test from 'node:test'
import { commonsOf, inParts, partOf, taker } from '../../src/marquetry/commons.ts'
import { drawnOf } from '../../src/marquetry/drawn.ts'

// Step 0 has pieces 0 and 1, step 1 replaces both by 2 to 4, step 2 replaces 4 by 5 and 6.
const pieces = {
  begin: Uint32Array.of(0, 2, 5, 7),
  step: Int32Array.of(1, 1, -1, -1, 2, -1, -1),
}
const mark = { name: 'ball', numbers: [1] }
const whereOf = ({ name }) => (name === 'ball' ? [7] : undefined)

test('Pieces that the same places draw share a part, and what most need lies first', () => {
  const parts = inParts([
    {
      places: new Map([
        [0, [1]],
        [1, [1]],
        [2, [0, 1, 2, 3]],
      ]),
      bytes: () => 1000,
    },
    {
      places: new Map([
        [0, [2]],
        [1, [0, 1]],
      ]),
      bytes: () => 20000,
    },
  ])
  assert.deepEqual(parts, [
    { shape: 0, pieces: [2] },
    { shape: 1, pieces: [1] },
    { shape: 0, pieces: [0, 1] },
    { shape: 1, pieces: [0] },
  ])
  // A part doesn't get longer than what is worth a request.
  const long = inParts([{ places: new Map([0, 1, 2].map((i) => [i, [0]])), bytes: () => 10000 }])
  assert.deepEqual(
    long.map(({ pieces }) => pieces),
    [[0, 1], [2]],
  )
})

const told = {
  shapes: [
    [
      mark,
      [
        partOf(0, 0, 50, [2, 3], [10, 20]),
        partOf(1, 0, 30, [5, 6], [7, 8]),
        partOf(0, 50, 9, [0, 1, 4], [1, 2, 3]),
      ],
    ],
    [{ name: 'gone', numbers: [1] }, [partOf(0, 60, 5, [0], [5])]],
  ],
}
test('A list gets its lots with every piece that is drawn, in the order the store counts them', () => {
  const all = commonsOf(told, whereOf)
  assert.deepEqual(all.parts, [
    { file: 0, from: 0, size: 50 },
    { file: 0, from: 50, size: 9 },
    { file: 1, from: 0, size: 30 },
  ])
  assert.deepEqual(all.lots(7, pieces, [[2]]), [
    {
      steps: [0, 1, 2],
      chunks: [
        [0, 0, 2],
        [2, 0, 2],
      ],
      round: 0,
    },
  ])
  const two = all.lots(7, pieces, [[1], [2]])
  assert.deepEqual(two, [
    {
      steps: [0, 1],
      chunks: [
        [0, 0, 2],
        [1, 3, 1],
      ],
      round: 0,
    },
    { steps: [2], chunks: [[2, 0, 2]], round: 1 },
  ])
  for (const [n, { steps, chunks }] of two.entries())
    assert.equal(
      chunks.reduce((sum, [, , many]) => sum + many, 0),
      drawnOf(pieces, steps, n ? two[0].steps : []).length,
    )
  assert.equal(all.lots(8, pieces, [[1]]), undefined)
})

test('A step is found in the store only if all its pieces lie in parts that are there', () => {
  const all = commonsOf(told, whereOf)
  const here = () => true
  assert.deepEqual(all.row(7, 2, 5, here), [
    { part: 0, from: 0, which: [2, 3] },
    { part: 1, from: 3, which: [4] },
  ])
  assert.equal(
    all.row(7, 2, 5, (part) => part !== 1),
    undefined,
  )
  assert.equal(all.row(7, 5, 8, here), undefined)
  assert.equal(all.row(8, 0, 1, here), undefined)
})

const settle = (ms = 20) => new Promise((done) => setTimeout(done, ms))
test('Parts side by side come with one request, those on the disk with none, and all to who asked', async () => {
  const parts = [0, 1, 2, 3].map((i) => ({ file: i > 2 ? 1 : 0, from: i > 2 ? 0 : 10 * i, size: 10 }))
  const asked = [],
    disk = new Map([[1, Uint8Array.of(1)]])
  const one = taker(
    { parts },
    {
      fetch: async (file, from, to) => (
        asked.push([file, from, to]),
        Uint8Array.from({ length: to - from }, (_, i) => from + i)
      ),
      has: (part) => disk.has(part),
      get: async (part) => disk.get(part),
      put: (part, bytes) => disk.set(part, bytes),
    },
  )
  const got = await Promise.all([0, 1, 2, 3, 2].map((part) => one.part(part)))
  assert.deepEqual(asked, [
    [0, 0, 30],
    [1, 0, 10],
  ])
  assert.deepEqual([...got[2]], [20, 21, 22, 23, 24, 25, 26, 27, 28, 29])
  assert.deepEqual([...got[1]], [1])
  assert.equal(disk.size, 4)
  await one.all()
})
test('What is needed first is asked for first, and whoever leaves lets go of the rest', async () => {
  const parts = Array.from({ length: 6 }, (_, i) => ({ file: i, from: 0, size: 1e6 }))
  const asked = []
  let answer = () => {}
  const one = taker(
    { parts },
    {
      fetch: (file) => (
        asked.push(file),
        new Promise((done) => (answer = () => done(new Uint8Array(1e6))))
      ),
      has: () => false,
      get: async () => undefined,
      put() {},
    },
    1,
  )
  const all = [5, 4, 3, 2, 1, 0].map((part, rank) => one.part(part, 5 - rank))
  await settle()
  answer()
  await settle()
  assert.deepEqual(asked, [0, 1])
  one.end()
  answer()
  const got = await Promise.all(all)
  assert.deepEqual(
    got.map((bytes) => bytes?.length),
    [undefined, undefined, undefined, undefined, 1e6, 1e6],
  )
})
