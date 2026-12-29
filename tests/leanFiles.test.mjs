import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { gunzipSync, gzipSync } from 'node:zlib'
import { open } from '../src/loading/workshop/stored.ts'
import { firstThings } from '../tools/leanFiles.mjs'
import { pack } from '../tools/shapes.mjs'

const result = (more, seed) => ({
  ...more,
  reliefs: [],
  pack: {
    arrays: [
      { array: Float32Array.from({ length: 12 }, (_, i) => seed + i), size: 3, normalized: false },
    ],
    shapes: [],
  },
})
const job = (seed) => result({ kind: 'cours' }, seed)
const thing = (key, seed) => result({ kind: 'made', made: [{ key, shapes: [] }] }, seed)

test('What building begins with lies in a file of its own that comes first', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'lean-'))
  const put = async (file, results) =>
    writeFileSync(join(folder, file), gzipSync(Buffer.concat(await Promise.all(results.map(pack)))))
  await put('a.bin', [job(1), job(2)])
  await put('b.bin', [job(3), thing('curtains of closed shops', 4), thing('field daub', 5)])
  await put('c.bin', [
    thing('goods of Weil', 6),
    thing('statues', 7),
    thing('windows of the Ganterie', 8),
  ])
  const lists = [
    { file: 'a.bin', jobs: [0, 1] },
    { file: 'b.bin', jobs: [2] },
    { file: 'c.bin', jobs: [] },
  ]
  const files = firstThings(folder, lists)
  assert.deepEqual(
    files.map(({ jobs, first }) => [jobs, !!first]),
    [
      [[], true],
      [[0, 1], false],
      [[2], false],
      [[], false],
    ],
  )
  assert.equal(files[1].file, 'a.bin')
  const has = await Promise.all(
    files.map(async ({ file }) => {
      const results = await open(gunzipSync(readFileSync(join(folder, file))))
      return results.map(({ kind, made, pack }) => [made?.[0].key ?? kind, pack.arrays[0].array[0]])
    }),
  )
  assert.deepEqual(has, [
    [
      ['curtains of closed shops', 4],
      ['goods of Weil', 6],
      ['windows of the Ganterie', 8],
    ],
    [
      ['cours', 1],
      ['cours', 2],
    ],
    [
      ['cours', 3],
      ['field daub', 5],
    ],
    [['statues', 7]],
  ])
  assert.deepEqual(firstThings(folder, lists), files)
  assert.deepEqual(firstThings(folder, lists.slice(0, 1)), lists.slice(0, 1))
})
