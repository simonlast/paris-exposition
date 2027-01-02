import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { leavesOfTrees, planesOfTrees } from '../tools/packedFiles.mjs'
import { readTrees } from '../src/plants/treeMesh.ts'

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
