// Where something has just come that whoever looks would see change. A step that takes the place of a
// far coarser one alters outline and shade in one picture. Told where that is, the page can let the
// picture before pass over into the new one there, and nowhere else.
//
// All of this is in tiles of the picture, as nobody needs it finer: the change is somewhere in the
// ball of its step.

import { stretchOf } from './aim.ts'

/** How many tiles the picture has across and up. */
export const tiles = [64, 40] as const
/** So many milliseconds the picture before takes to pass over. */
export const lasts = 320
/** What comes at once after a leap is far more than this. Then the last ones to come count. */
const mostMarks = 4096

/**
 * So many copies, from this number of a table on and so many numbers apart. `most`: how far any is stretched.
 * With `sized` the table tells that for each copy behind its place, and 0 for one that is not there.
 */
export type Copies = { from: number; step: number; many: number; most: number; sized?: boolean }
/**
 * Tells where the ball of a step (its middle, how far it reaches, and by how much a shape is off without it) is
 * for each copy from which an eye would have seen that. `slope` is what may be off a metre away.
 */
export function missed(
  [bx, by, bz, wide, error]: ArrayLike<number> & Iterable<number>,
  table: ArrayLike<number>,
  { from, step, many, most, sized }: Copies,
  eye: ArrayLike<number>,
  slope: number,
  tell: (x: number, y: number, z: number, reach: number) => void,
) {
  // In flight thousands of copies are asked for every picture, and nearly all stand farther off than this.
  const far = (most * (Math.hypot(bx, by, bz) + wide + error / slope)) ** 2
  const [ex, ey, ez] = [eye[0], eye[1], eye[2]]
  for (let i = 0, k = from; i < many; i++, k += step) {
    const dx = table[k + 3] - ex,
      dy = table[k + 7] - ey,
      dz = table[k + 11] - ez
    if (dx * dx + dy * dy + dz * dz > far) continue
    const size = sized ? table[k + 12] : stretchOf(table, k)
    if (!size) continue
    const x = table[k] * bx + table[k + 1] * by + table[k + 2] * bz + table[k + 3],
      y = table[k + 4] * bx + table[k + 5] * by + table[k + 6] * bz + table[k + 7],
      z = table[k + 8] * bx + table[k + 9] * by + table[k + 10] * bz + table[k + 11]
    const away = Math.hypot(x - ex, y - ey, z - ez) - wide * size
    if (error * size > slope * Math.max(0, away)) tell(x, y, z, wide * size)
  }
}

export function arrivalsOf() {
  // The middle of each ball, how far it reaches, and when it came.
  const marks = new Float64Array(5 * mostMarks)
  const all = new Uint8Array(tiles[0] * tiles[1])
  let next = 0,
    last = -Infinity,
    whole = -Infinity
  /** Which share of that time is left. */
  const left = (since: number) => (since < 0 ? 0 : Math.max(0, 1 - since / lasts))
  return {
    /** Something in this ball has come. */
    mark(x: number, y: number, z: number, reach: number, now: number) {
      marks.set([x, y, z, reach, now], 5 * next)
      next = (next + 1) % mostMarks
      last = now
    },
    /** Something has come that may show anywhere, such as light. */
    markAll: (now: number) => void (whole = now),
    /**
     * For each tile, the lowest row first, how much time is left there for the picture before to pass over,
     * 255 for all of it. Nothing if there is none anywhere. `still` says that the eye rests: only then may
     * all of the picture.
     * `clip` goes from the scene to the picture, `lens` says how wide a ball is there at one metre.
     */
    show(
      clip: ArrayLike<number>,
      lens: readonly [number, number],
      now: number,
      still = false,
    ): Uint8Array<ArrayBuffer> | undefined {
      const over = still ? 255 * left(now - whole) : 0
      if (!over && !left(now - last)) return
      all.fill(over)
      if (!left(now - last)) return all
      const [wide, high] = tiles
      for (let at = 0; at < marks.length; at += 5) {
        const much = 255 * left(now - marks[at + 4])
        if (!much || !marks[at + 3]) continue
        const [x, y, z] = [marks[at], marks[at + 1], marks[at + 2]],
          reach = marks[at + 3]
        const w = clip[3] * x + clip[7] * y + clip[11] * z + clip[15]
        if (w < -reach) continue
        // Whoever stands in it has it all round.
        let [x0, x1, y0, y1] = [0, wide - 1, 0, high - 1]
        if (w > 1.2 * reach) {
          const near = w - reach
          const u = (clip[0] * x + clip[4] * y + clip[8] * z + clip[12]) / w,
            v = (clip[1] * x + clip[5] * y + clip[9] * z + clip[13]) / w
          const a = (lens[0] * reach) / near,
            b = (lens[1] * reach) / near
          x0 = Math.max(0, Math.floor(((u - a) / 2 + 0.5) * wide))
          x1 = Math.min(wide - 1, Math.floor(((u + a) / 2 + 0.5) * wide))
          y0 = Math.max(0, Math.floor(((v - b) / 2 + 0.5) * high))
          y1 = Math.min(high - 1, Math.floor(((v + b) / 2 + 0.5) * high))
        }
        for (let j = y0; j <= y1; j++)
          for (let i = x0; i <= x1; i++) all[j * wide + i] = Math.max(all[j * wide + i], much)
      }
      return all
    },
  }
}
