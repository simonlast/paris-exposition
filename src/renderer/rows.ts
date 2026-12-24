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
