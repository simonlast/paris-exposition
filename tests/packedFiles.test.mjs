import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { leavesOfTrees, planesOfTrees, thinned } from '../tools/packedFiles.mjs'
import { bounceTexels } from '../src/renderer/bounceTexels.ts'
import { readTrees } from '../src/plants/treeMesh.ts'

test('the light of the open air comes with every second point, each where it stood', () => {
  const grid = { counts: [5, 4, 7], wings: 0 }
  const [nx, ny, nz] = grid.counts
  // Ten planes, each with the rooms that nobody reads at its end.
  const all = nx * ny * nz + 40
  const planes = new Uint8Array(10 * all).map((_, i) => (i * 7 + (i >> 5)) % 251)
  const few = thinned(planes, grid)
  const size = [3, 2, 4]
  assert.equal(few.length, 10 * size[0] * size[1] * size[2])
  const texels = bounceTexels(few.slice(), size)
  for (let z = 0; z < size[2]; z++)
    for (let y = 0; y < size[1]; y++)
      for (let x = 0; x < size[0]; x++) {
        const from = 2 * ((z * ny + y) * nx + x)
        const to = 4 * ((z * size[1] + y) * 3 * size[0] + x)
        for (const [part, first] of [0, 4, 7].entries())
          assert.equal(texels[to + 4 * part * size[0]], planes[first * all + from])
      }
})

test('the trees packed tighter are the same trees', () => {
  const plain = new Uint8Array(
    gunzipSync(readFileSync(new URL('../src/plants/trees.bin', import.meta.url))),
  )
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

test('trees without their wood have the same leaves, also where they are pruned', () => {
  const plain = new Uint8Array(
    gunzipSync(readFileSync(new URL('../src/plants/trees.bin', import.meta.url))),
  )
  const was = readTrees(plain.buffer)
  const packed = new Uint8Array(leavesOfTrees(plain, was))
  assert.ok(packed.length < 0.6 * plain.length)
  const as = readTrees(packed.buffer)
  assert.equal(as.length, was.length)
  const bytes = ({ buffer, byteOffset, byteLength }) => Buffer.from(buffer, byteOffset, byteLength)
  for (const [form, tree] of as.entries()) {
    const { nodes, leaves, ...rest } = was[form]
    assert.ok(bytes(tree.leaves).equals(bytes(leaves)), `leaves of form ${form}`)
    assert.equal(tree.nodes.length, 0)
    for (const key of Object.keys(rest)) assert.equal(tree[key], rest[key], `${key} of form ${form}`)
  }
})
