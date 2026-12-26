import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { cut, planesOfTrees, runsOf } from '../tools/packedFiles.mjs'
import { bounceTexels, slicesOf } from '../src/renderer/bounceTexels.ts'
import { readTrees } from '../src/plants/treeMesh.ts'
import grid from '../src/baked/bounceGrid.json' with { type: 'json' }

test('the light in two files is the light in one', () => {
  const small = {
    counts: [5, 3, 4],
    wings: 1,
    rooms: [
      { at: [900, 0, 0], slices: 2 },
      { at: [0, 0, -200], slices: 3 },
      { at: [900, 0, 0], slices: 1 },
      { at: [800, 0, 0], slices: 2 },
    ],
  }
  const [nx, ny] = small.counts
  const slices = 14
  const planes = Uint8Array.from({ length: 10 * nx * ny * slices }, (_, i) => (i * i * 7 + i) % 251)
  const whole = bounceTexels(planes.slice(), { nx, ny, slices })
  const [here, later] = runsOf(small)
  assert.deepEqual(
    [here, later],
    [
      [
        [0, 6],
        [8, 11],
      ],
      [
        [6, 8],
        [11, 14],
      ],
    ],
  )
  const all = bounceTexels(cut(planes, small, here), { nx, ny, slices, runs: here, room: true })
  const rest = bounceTexels(cut(planes, small, later), { nx, ny, slices, runs: later })
  const layer = 3 * nx * ny * 4
  let at = 0
  for (const [from, to] of later) all.set(rest.subarray(at, (at += (to - from) * layer)), from * layer)
  assert.equal(at, rest.length)
  assert.deepEqual(all, whole)
})

test('every slice of the fair lies in one of the two', () => {
  const runs = runsOf(grid)
    .flat()
    .sort(([a], [b]) => a - b)
  runs.forEach(([from], i) => assert.equal(from, i ? runs[i - 1][1] : 0))
  assert.equal(
    slicesOf(runs),
    grid.counts[2] + 2 * grid.wings + grid.rooms.reduce((n, r) => n + r.slices, 0),
  )
})

test('the trees packed tighter are the same trees', () => {
  const plain = new Uint8Array(gunzipSync(readFileSync(new URL('../src/plants/trees.bin', import.meta.url))))
  const packed = new Uint8Array(planesOfTrees(plain))
  assert.equal(packed.length, plain.length)
  const [as, was] = [packed, plain].map((bytes) => readTrees(bytes.buffer).slice(0, 15))
  assert.equal(as.length, was.length)
  for (const [i, tree] of as.entries()) {
    const { nodes, leaves, ...rest } = was[i]
    assert.ok(Buffer.from(tree.nodes.slice().buffer).equals(Buffer.from(nodes.slice().buffer)))
    const bytes = ({ buffer, byteOffset, byteLength }) => Buffer.from(buffer, byteOffset, byteLength)
    assert.ok(bytes(tree.leaves).equals(bytes(leaves)))
    for (const key of Object.keys(rest)) assert.equal(tree[key], rest[key])
  }
})
