/** Tiles of stored light beside each other in the pictures on the card. */
export const abreast = 1024

/** Free rows of a picture. */
export function rows(from: number, to: number) {
  let free = [[from, to]]
  return {
    take(count: number) {
      // The smallest gap that fits, so that large ones stay.
      const fits = free.filter(([a, b]) => b - a >= count).sort((p, q) => p[1] - p[0] - (q[1] - q[0]))[0]
      if (!fits) return -1
      const at = fits[0]
      fits[0] += count
      free = free.filter(([a, b]) => b > a)
      return at
    },
    give(at: number, count: number) {
      if (!count) return
      free.push([at, at + count])
      free.sort((p, q) => p[0] - q[0])
      free = free.reduce<number[][]>((all, [a, b]) => {
        const last = all.at(-1)
        if (last && last[1] === a) last[1] = b
        else all.push([a, b])
        return all
      }, [])
    },
  }
}

/**
 * For each of `across` by `across` places its four corners: 1 where all four places that meet there
 * were traced. Between them the light of a place fades out towards a side where nothing was.
 */
export function tracedCorners(traced: number[][], across: number) {
  const there = new Set(traced.map(([x, z]) => z * across + x))
  const out = new Uint32Array(across * across * 4)
  for (const [x, z] of traced)
    for (let i = 0; i < 4; i++) {
      const cx = x + (i & 1),
        cz = z + (i >> 1)
      const whole = [0, 1, 2, 3].every((k) => there.has((cz - (k >> 1)) * across + cx - (k & 1)))
      out[(z * across + x) * 4 + i] = Number(whole)
    }
  return out
}
