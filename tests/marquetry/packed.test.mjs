import assert from 'node:assert/strict'
import test from 'node:test'
import { packUp, unpacked } from '../../src/marquetry/packed.ts'

const piece = (many, stride, corners, fill) => {
  const buffer = new ArrayBuffer(16 * Math.ceil((many * stride + 2 * corners) / 16))
  const rows = new Uint8Array(buffer, 0, many * stride),
    corner = new Uint16Array(buffer, many * stride, corners)
  fill(new DataView(buffer), corner)
  return { rows, corner }
}
let last = 7
const chance = () => (last = (last * 16807) % 2147483647) / 2147483647

test('Packed pieces come out bit by bit as they were', () => {
  const step = Math.fround(0.0003)
  const grains = [
    { at: 0, size: 3, step, real: true },
    { at: 16, size: 3, step: 16, real: false },
  ]
  const list = [1, 3, 64, 65, 200, 700].map((many) =>
    piece(many, 32, 3 * many, (view, corner) => {
      for (let v = 0; v < many; v++) {
        // One number that does not lie on the grain, far from the others.
        for (let k = 0; k < 3; k++)
          view.setFloat32(32 * v + 4 * k, Math.round(-5e4 + 3000 * chance()) * step, true)
        if (many === 65 && v === 9) view.setFloat32(32 * v, -0, true)
        // Any bits at all, among them no number and one below zero.
        view.setUint32(32 * v + 12, Math.floor(2 ** 32 * chance()), true)
        for (let k = 0; k < 3; k++)
          view.setInt16(32 * v + 16 + 2 * k, 16 * Math.round(4000 * chance() - 2000), true)
        view.setUint8(32 * v + 24, 250 + Math.floor(6 * chance()))
        view.setUint8(32 * v + 27, Math.floor(4 * chance()))
        view.setFloat32(32 * v + 28, -1.5, true)
      }
      for (let c = 0; c < corner.length; c++) corner[c] = Math.floor(many * chance())
    }),
  )
  const parcel = packUp(list, { stride: 32, grains })
  list.forEach(({ rows }, k) =>
    assert.deepEqual(unpacked(parcel, parcel.at[k]), new Uint32Array(rows.buffer), `piece ${k}`),
  )
  const before = list.reduce((sum, { rows }) => sum + rows.buffer.byteLength, 0)
  assert.ok(parcel.data.byteLength < 0.65 * before, `${parcel.data.byteLength} of ${before}`)
})
