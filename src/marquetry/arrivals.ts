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
/**
 * How far off something shows, in one byte: as far as 2 ** (code / 16) / 8, 0 for nowhere, 255 for anywhere. A
 * change in a crown one stands under is none to the hill behind it.
 */
const farCode = (metres: number) => Math.min(255, Math.max(1, Math.ceil(16 * Math.log2(8 * metres))))
export const farGLSL = 'float farOf(float code){return code>.998?1e9:exp2(code*15.9375)*.125;}'
/** What comes at once after a leap is far more than this. Then the last ones to come count. */
const mostMarks = 4096

/**
 * So many copies, from this number of a table on and so many numbers apart. `most`: how far any is stretched.
 * With `sized` the table tells that for each copy behind its place, and 0 for one that is not there.
 */
export type Copies = { from: number; step: number; many: number; most: number; sized?: boolean }
/**
 * Tells where the ball of a step (its middle, how far it reaches, and by how much a shape is off without it) is
 * for each copy from which an eye would have seen that. `slope` is what may be off a metre away. Nothing
 * stands closer to an eye than `closest`, also in a ball that is all round it.
 */
export function missed(
  [bx, by, bz, wide, error]: ArrayLike<number> & Iterable<number>,
  table: ArrayLike<number>,
  { from, step, many, most, sized }: Copies,
  eye: ArrayLike<number>,
  slope: number,
  tell: (x: number, y: number, z: number, reach: number) => void,
  closest = 0,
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
    if (error * size > slope * Math.max(closest, away)) tell(x, y, z, wide * size)
  }
}

export function arrivalsOf() {
  // The middle of each ball, how far it reaches, and when it came.
  const marks = new Float64Array(5 * mostMarks)
  const all = new Uint8Array(2 * tiles[0] * tiles[1]),
    rows = new Uint8Array(tiles[0] * tiles[1])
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
     * 255 for all of it, and behind that how far off it may show (`farOf`), in the tiles beside it as well.
     * Nothing if there is none anywhere. `still` says that the eye rests: only then may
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
      if (over) {
        for (let k = 0; k < all.length; k += 2) [all[k], all[k + 1]] = [over, 255]
        if (!left(now - last)) return all
      } else all.fill(0)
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
        const far = farCode(w + reach)
        for (let j = y0; j <= y1; j++)
          for (let k = 2 * (j * wide + x0), to = 2 * (j * wide + x1); k <= to; k += 2) {
            if (all[k] < much) all[k] = much
            if (all[k + 1] < far) all[k + 1] = far
          }
      }
      // Read between tiles, it is never less than in the nearest.
      for (let j = 0; j < high; j++)
        for (let i = 0; i < wide; i++) {
          const k = 2 * (j * wide + i) + 1
          rows[j * wide + i] = Math.max(i ? all[k - 2] : 0, all[k], i < wide - 1 ? all[k + 2] : 0)
        }
      for (let j = 0; j < high; j++)
        for (let i = 0; i < wide; i++) {
          const n = j * wide + i
          all[2 * n + 1] = Math.max(j ? rows[n - wide] : 0, rows[n], j < high - 1 ? rows[n + wide] : 0)
        }
      return all
    },
  }
}

/** What `show` told as few rectangles, in tiles: `x0, y0, x1, y1` of each where nothing comes, and where something may. */
export function partsOf(shown: Uint8Array): [rest: number[][], comes: number[][]] {
  const [wide, high] = tiles
  const parts: [number[][], number[][]] = [[], []]
  let above: { part: number[]; kind: number }[] = []
  for (let j = 0; j < high; j++) {
    const row: typeof above = []
    for (let i = 0; i < wide;) {
      const from = i,
        kind = +!!shown[2 * (j * wide + i) + 1]
      while (i < wide && +!!shown[2 * (j * wide + i) + 1] === kind) i++
      const longer = above.find(({ part, kind: k }) => k === kind && part[0] === from && part[2] === i)
      if (longer) longer.part[3] = j + 1
      else parts[kind].push([from, j, i, j + 1])
      row.push(longer ?? { part: parts[kind].at(-1)!, kind })
    }
    above = row
  }
  return parts
}
