// Two things that stand the same way have the same matrix for their directions, but seldom to
// the last bit if they were turned by different sums: where one has a nought, the other has
// 0.00000000000000006 or a nought with a minus. Whatever is repeated (again.ts) goes by equal
// bits, so it would take that for two values and part what belongs together.

/** Less than this part of the largest number in its column says nothing. A float keeps 24 bits. */
const nothing = 2 ** -40

/**
 * Writes a matrix as a shader reads it, each column on four words of its own, with a plain nought
 * for whatever is only what rounding left over.
 */
export function writeMatrix(
  to: Float32Array | Int32Array,
  at: number,
  from: ArrayLike<number>,
  first: number,
  size: number,
) {
  for (let c = 0; c < size; c++) {
    const start = first + c * size
    let most = 0
    for (let r = 0; r < size; r++) most = Math.max(most, Math.abs(from[start + r]))
    const least = most * nothing
    for (let r = 0; r < size; r++) {
      const value = from[start + r]
      to[at + 4 * c + r] = Math.abs(value) <= least ? 0 : value
    }
  }
}
