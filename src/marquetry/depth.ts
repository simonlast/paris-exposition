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
