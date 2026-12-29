import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import {
  cut,
  farRunsOf,
  leavesOfTrees,
  planesOfTrees,
  runsOf,
  softOf,
  stepped,
  thinned,
} from '../tools/packedFiles.mjs'
import { farFrom } from '../src/light/around.ts'
import { bounceTexels, slicesOf, softened } from '../src/renderer/bounceTexels.ts'
import { readTrees } from '../src/plants/treeMesh.ts'
import grid from '../src/baked/bounceGrid.json' with { type: 'json' }

test('the light in two files is the light in one', () => {
  const small = {
    counts: [5, 3, 4],
    wings: 1,
    lower: [0, 0, -400],
    extent: [100, 10, 1000],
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
        [0, 2],
        [8, 11],
      ],
      [
        [2, 8],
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

test('light far off comes with every second point, and in full later', () => {
  const [nx, ny, nz] = [5, 4, 7]
  // Light that changes evenly along each way is the same with half of its points.
  const even = new Uint8Array(nx * ny * nz)
  for (let i = 0; i < even.length; i++)
    even[i] = 4 * (i % nx) + 6 * (Math.floor(i / nx) % ny) + 8 * Math.floor(i / nx / ny)
  const few = []
  for (let z = 0; z < nz; z += 2)
    for (let y = 0; y < ny; y += 2) for (let x = 0; x < nx; x += 2) few.push(even[(z * ny + y) * nx + x])
  const back = softened(Uint8Array.from(few), nx, ny, nz)
  // The last row has a neighbour on one side only.
  even.forEach((v, i) => Math.floor(i / nx) % ny < ny - 1 && assert.equal(back[i], v))

  const [here, later] = runsOf(grid)
  const soft = softOf(grid)
  const [gx, gy] = grid.counts
  const slices = slicesOf([...here, ...later])
  const planes = Uint8Array.from({ length: 10 * gx * gy * slices }, (_, i) => (i * 7 + (i >> 9)) % 251)
  const whole = bounceTexels(planes.slice(), { nx: gx, ny: gy, slices })
  const file = Buffer.concat([cut(planes, grid, here), thinned(planes, grid, soft)])
  const got = bounceTexels(new Uint8Array(file), {
    nx: gx,
    ny: gy,
    slices,
    runs: here,
    soft,
    room: true,
  })
  const layer = 3 * gx * gy * 4
  const same = ([from, to]) =>
    Buffer.compare(got.subarray(from * layer, to * layer), whole.subarray(from * layer, to * layer)) ===
    0
  assert.ok(here.every(same))
  // What is softened is all in the later file, so nothing stays that way.
  for (const [from, to] of soft) assert.ok(later.some(([a, b]) => a <= from && to <= b))
  const rest = bounceTexels(cut(planes, grid, later), { nx: gx, ny: gy, slices, runs: later })
  let at = 0
  for (const [from, to] of later) got.set(rest.subarray(at, (at += (to - from) * layer)), from * layer)
  assert.ok(same([0, slices]))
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

test('what comes later is in many files, each with the ground that it lights', () => {
  const parts = farRunsOf(grid)
  const runs = parts.flatMap(({ runs }) => runs).sort(([a], [b]) => a - b)
  runs.slice(1).forEach(([from], i) => assert.ok(from >= runs[i][1]))
  const later = runsOf(grid)[1]
  assert.equal(slicesOf(runs), slicesOf(later))
  for (const [from, to] of runs) assert.ok(later.some(([a, b]) => a <= from && to <= b))
  let from = grid.counts[2] + 2 * grid.wings
  for (const { at, slices } of grid.rooms) {
    const its = parts.find(({ runs }) => runs.some(([a, b]) => a <= from && from + slices <= b))
    if (its) assert.equal(farFrom(its.around, { x: at[0], z: at[2] }), 0)
    from += slices
  }
  // Nobody waits for much more than their own place.
  for (const { runs } of parts) assert.ok(slicesOf(runs) <= 250)
  // The right bank to the east and to the west has the light of its own side.
  const [east, west] = [grid.counts[2], grid.counts[2] + grid.wings].map((first) =>
    parts.find(({ runs }) => runs[0][0] === first),
  )
  assert.equal(farFrom(east.around, { x: 300, z: -100 }), 0)
  assert.equal(farFrom(west.around, { x: -300, z: -100 }), 0)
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
    // In the same order, told in steps that nobody can see.
    assert.ok(bytes(tree.leaves).equals(stepped(bytes(leaves))), `leaves of form ${form}`)
    assert.equal(tree.nodes.length, 0)
    for (const key of Object.keys(rest))
      assert.ok(
        Math.abs(tree[key] - rest[key]) <= (key === 'base' ? 0.001 : 0),
        `${key} of form ${form}`,
      )
  }
})

test('no step of a leaf on its way to the visitor can be seen', () => {
  const leaves = new DataView(new ArrayBuffer(20 * 512))
  let seed = 7
  const any = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  for (let i = 0; i < 512; i++) {
    for (let k = 0; k < 3; k++) leaves.setInt16(20 * i + 2 * k, 46000 * (any() - 0.5), true)
    leaves.setUint16(20 * i + 6, 900 + 5300 * any(), true)
    for (let k = 8; k < 20; k++) leaves.setUint8(20 * i + k, 256 * any())
  }
  const out = stepped(Buffer.from(leaves.buffer))
  const now = new DataView(out.buffer, out.byteOffset, out.length)
  const worst = { place: 0, length: 0, way: 0, light: 0, sun: 0 }
  const far = (kind, a, b) => (worst[kind] = Math.max(worst[kind], Math.abs(a - b)))
  for (let o = 0; o < out.length; o += 20) {
    for (const k of [0, 2, 4])
      far('place', leaves.getInt16(o + k, true) / 2000, now.getInt16(o + k, true) / 2000)
    far('length', leaves.getUint16(o + 6, true) / 10000, now.getUint16(o + 6, true) / 10000)
    for (const k of [8, 9, 10, 12, 13, 14])
      far('way', leaves.getInt8(o + k) / 127, now.getInt8(o + k) / 127)
    for (const k of [11, 15]) far('light', leaves.getUint8(o + k) / 255, now.getUint8(o + k) / 255)
    for (let k = 16; k < 20; k++) {
      far('sun', leaves.getUint8(o + k) / 255, now.getUint8(o + k) / 255)
      assert.equal(now.getUint8(o + k) >> 2, leaves.getUint8(o + k) >> 2)
    }
  }
  assert.ok(worst.place < 0.00101 && worst.length < 0.00041, JSON.stringify(worst))
  assert.ok(
    worst.way <= 2.01 / 127 && worst.light <= 2.01 / 255 && worst.sun <= 2.01 / 255,
    JSON.stringify(worst),
  )
})
