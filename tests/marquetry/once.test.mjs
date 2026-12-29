import assert from 'node:assert/strict'
import test from 'node:test'
import { gzipSync } from 'node:zlib'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import { alone, readAlone, ready } from '../../src/marquetry/file.ts'
import { readTogether, together } from '../../src/marquetry/once.ts'

await Promise.all([ready, MeshoptEncoder.ready])

/** Boxes with a vertex for every corner of every face, as walls have them. */
function boxes(many, stride, fill) {
  const rows = new Uint8Array(24 * many * stride)
  const corner = new Uint16Array(36 * many)
  for (let b = 0; b < many; b++)
    for (let f = 0; f < 6; f++) {
      const axis = f >> 1
      for (let k = 0; k < 4; k++) {
        const v = 24 * b + 4 * f + k
        const p = [0, 0, 0]
        p[axis] = f & 1
        p[(axis + 1) % 3] = k & 1
        p[(axis + 2) % 3] = k >> 1
        fill(rows, v * stride, [p[0] + 3 * b, p[1] * (1 + (b % 5)), p[2]], f, v)
      }
      ;[0, 1, 2, 2, 1, 3].forEach((k, i) => (corner[6 * (6 * b + f) + i] = 24 * b + 4 * f + k))
    }
  return { rows, corner }
}
const fills = {
  shorts: [
    32,
    [],
    (rows, at, p, f, v) => {
      const to = new DataView(rows.buffer, at)
      p.forEach((x, i) => to.setInt16(2 * i, 900 * x - 32000, true))
      to.setInt8(12 + (f >> 1), f & 1 ? 127 : -127)
      to.setUint32(16, v * 2654435761, true)
      to.setFloat32(20, Math.sin(v), true)
    },
  ],
  reals: [
    48,
    [
      { at: 0, size: 3, step: 2 ** -12, real: true },
      { at: 24, size: 4, step: 32, real: false },
      { at: 32, size: 2, step: 2 ** -13, real: true },
    ],
    (rows, at, p, f, v) => {
      const to = new DataView(rows.buffer, at)
      p.forEach((x, i) => to.setFloat32(4 * i, 117.31 * x - 400, true))
      for (let k = 0; k < 4; k++) to.setInt16(24 + 2 * k, k === f >> 1 ? 32767 : -32767, true)
      to.setFloat32(32, p[0] / 7, true)
      to.setFloat32(36, -p[2] * v, true)
      to.setInt8(12, f - 3)
    },
  ],
}
const joined = (parts) => new Uint8Array(Buffer.concat(parts))

for (const [name, [stride, grains, fill]] of Object.entries(fills))
  test(`Pieces with ${name} read the same when each number is sent once`, () => {
    const pieces = [40, 1, 90].map((many) => boxes(many, stride, fill))
    const shape = {
      ...{ stride, grains },
      count: pieces.map(({ corner }) => corner.length),
      vertices: pieces.map(({ rows }) => rows.length / stride),
    }
    // They need not lie at the beginning, nor in the order of the shape.
    const which = [2, 0, 1]
    const old = joined([new Uint8Array(5), ...which.map((i) => alone(pieces[i], shape, MeshoptEncoder))])
    const now = together(shape, which, old, 5, (bytes) => gzipSync(bytes))
    assert.equal(new DataView(now.buffer).getUint32(0, true), 0xffffffff)
    const packed = [now, old].map((bytes) => gzipSync(bytes).length)
    assert.ok(packed[0] < 0.8 * packed[1], packed.join(' of '))
    const read = readTogether(shape, which, joined([new Uint8Array(3), now, new Uint8Array(9)]), 3)
    assert.deepEqual(read, readAlone(shape, which, old, 5))
    // Files that were made before still open.
    assert.deepEqual(readTogether(shape, which, old, 5), read)
  })
