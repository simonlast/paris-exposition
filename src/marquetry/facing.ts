import { pairOf } from './pairs.ts'
import type { Piece, Pieces } from './file.ts'

// Triangles of a piece by the side they face. A piece of a carved wall faces everywhere, but sixteen of
// its triangles that lie next to each other in the list can all turn their backs, and then need not
// be drawn (`rowsTo` in chooser.ts). So those that face the same side of a cube come together. Within
// a side they keep their order, in which neighbours share corners.

const cross = new Float64Array(3)
/**
 * Puts the triangles of a piece in that order, two by two, as they are drawn. A mass of leaves, which
 * has no fewer corners than triangles, stays as it is: a leaf is seen from both sides.
 */
export function byFacing(
  { corner, rows }: Piece,
  { stride, grains }: Pick<Pieces, 'stride' | 'grains'>,
) {
  const many = corner.length / pairOf
  if (many < 9 || corner.length % pairOf || rows.length / stride >= corner.length / 3) return
  // A place is three floats, or three shorts with a grain.
  const short = grains.some(({ at, real }) => at === 0 && !real)
  const list = short
    ? new Int16Array(rows.buffer, rows.byteOffset, rows.length >> 1)
    : new Float32Array(rows.buffer, rows.byteOffset, rows.length >> 2)
  const wide = stride / (short ? 2 : 4)
  const add = (i: number) => {
    const a = wide * corner[i],
      b = wide * corner[i + 1],
      c = wide * corner[i + 2]
    const ux = list[b] - list[a],
      uy = list[b + 1] - list[a + 1],
      uz = list[b + 2] - list[a + 2],
      vx = list[c] - list[a],
      vy = list[c + 1] - list[a + 1],
      vz = list[c + 2] - list[a + 2]
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx
    const long = Math.sqrt(x * x + y * y + z * z)
    if (!long) return
    cross[0] += x / long
    cross[1] += y / long
    cross[2] += z / long
  }
  const side = new Uint8Array(many),
    from = new Uint32Array(7)
  for (let k = 0; k < many; k++) {
    cross.fill(0)
    add(pairOf * k)
    add(pairOf * k + 3)
    const [x, y, z] = cross
    const a = Math.abs(x),
      b = Math.abs(y),
      c = Math.abs(z)
    side[k] = a >= b && a >= c ? (x > 0 ? 0 : 1) : b >= c ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5
    from[side[k] + 1]++
  }
  for (let s = 0; s < 6; s++) from[s + 1] += from[s]
  const before = corner.slice()
  for (let k = 0; k < many; k++)
    corner.set(before.subarray(pairOf * k, pairOf * (k + 1)), pairOf * from[side[k]]++)
}
