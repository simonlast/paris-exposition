// A picture of depths in few bytes, for a shadow map that is made when the site is built.
// Most of it is flat ground, walls and roofs, so each depth is guessed from its neighbours
// (the median guess of LOCO-I, Weinberger and others, 2000) and only what is off is
// kept. The two bytes of a number lie apart, as the upper ones are nearly all nought. What
// comes out still has to be packed, by gzip.

const guess = (left: number, below: number, corner: number) =>
  corner >= Math.max(left, below)
    ? Math.min(left, below)
    : corner <= Math.min(left, below)
      ? Math.max(left, below)
      : left + below - corner

/** `wide` numbers a row. What is off is kept as 0, 1, 2, 3 for 0, -1, 1, -2. */
export function packDepth(depths: Uint16Array, wide: number) {
  const many = depths.length
  const out = new Uint8Array(2 * many)
  for (let i = 0; i < many; i++) {
    const x = i % wide
    const left = x ? depths[i - 1] : i ? depths[i - wide] : 0,
      below = i >= wide ? depths[i - wide] : left,
      corner = x && i >= wide ? depths[i - wide - 1] : below
    const off = ((depths[i] - guess(left, below, corner)) << 16) >> 16
    const sign = off < 0 ? -2 * off - 1 : 2 * off
    out[i] = sign & 255
    out[many + i] = sign >> 8
  }
  return out
}

export function unpackDepth(packed: Uint8Array, wide: number): Uint16Array<ArrayBuffer> {
  const many = packed.length / 2
  const depths = new Uint16Array(many)
  for (let i = 0; i < many; i++) {
    const x = i % wide
    const left = x ? depths[i - 1] : i ? depths[i - wide] : 0,
      below = i >= wide ? depths[i - wide] : left,
      corner = x && i >= wide ? depths[i - wide - 1] : below
    const sign = packed[i] | (packed[many + i] << 8)
    depths[i] = guess(left, below, corner) + (sign & 1 ? -(sign + 1) / 2 : sign / 2)
  }
  return depths
}

/** Every so many depths of a square, in each direction, make up its rough picture. */
export const roughly = 4
// Depths of neighbours that differ by more than this many steps, some 2 m, belong to two things.
export const apart = 96

/** A rough picture of a square: the depth in the middle of each few. */
export function roughDepth(depths: Uint16Array, wide: number) {
  const long = wide / roughly
  return Uint16Array.from({ length: long * long }, (_, i) => {
    const x = (i % long) * roughly + roughly / 2,
      y = Math.floor(i / long) * roughly + roughly / 2
    return depths[y * wide + x]
  })
}
/**
 * The whole square from its rough picture. Between depths of one surface it follows the slope, or a
 * roof would stand in the shade of its own steps. Where one thing ends before another, it keeps the edge.
 */
export function smoothDepth(rough: Uint16Array, long: number): Uint16Array<ArrayBuffer> {
  const wide = long * roughly
  const depths = new Uint16Array(wide * wide)
  // Which two each lies between and how far on, also beyond the outermost.
  const between = Array.from({ length: wide }, (_, x) => {
    const at = (x - roughly / 2) / roughly
    const from = Math.min(long - 2, Math.max(0, Math.floor(at)))
    return [from, at - from]
  })
  for (let y = 0, i = 0; y < wide; y++) {
    const [v, t] = between[y]
    for (let x = 0; x < wide; x++, i++) {
      const [u, s] = between[x]
      const k = v * long + u
      const a = rough[k],
        b = rough[k + 1],
        c = rough[k + long],
        d = rough[k + long + 1]
      depths[i] =
        Math.max(a, b, c, d) - Math.min(a, b, c, d) > apart
          ? rough[Math.floor(y / roughly) * long + Math.floor(x / roughly)]
          : Math.min(65535, Math.max(0, Math.round((a + (b - a) * s) * (1 - t) + (c + (d - c) * s) * t)))
    }
  }
  return depths
}
