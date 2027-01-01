// One choice for more than one picture while the eye moves. To choose anew takes the card some
// milliseconds, and from one picture to the next hardly anything comes in at the edge. So a choice is
// made for a view a little wider, as far as the eye will have turned by then. What stood behind
// something is looked at again in every picture (`twice` in chooser.ts), so nothing else is missing.

type Numbers = ArrayLike<number>
/** An eye: from the world to it, and its lens. Matrices by columns, as three.js has them. */
export type Sight = { view: Numbers; projection: Numbers }
/** How far a view reaches to the left, the right, down and up, as a share of the distance. */
type Reach = [number, number, number, number]

/** How much further than it is going to turn, and at least so much. */
const spare = 1.3,
  least = 0.002
/** So much further than it goes, in metres at least. */
const step = 0.02
/** Whoever turns by more than this between two pictures has none left over for the next. */
const quick = 0.2

const reachOf = ({ projection: p }: Sight): Reach => [
  (p[8] - 1) / p[0],
  (p[8] + 1) / p[0],
  (p[9] - 1) / p[5],
  (p[9] + 1) / p[5],
]
const standOf = ({ view: v }: Sight) =>
  [0, 1, 2].map((k) => -(v[4 * k] * v[12] + v[4 * k + 1] * v[13] + v[4 * k + 2] * v[14]))
/** The turn that takes what one eye sees to what another does, by rows. */
const between = (from: Sight, to: Sight) =>
  Array.from({ length: 9 }, (_, n) => {
    const row = Math.floor(n / 3),
      column = n % 3
    let sum = 0
    for (let k = 0; k < 3; k++) sum += to.view[4 * k + row] * from.view[4 * k + column]
    return sum
  })
/** What `other` reaches as an eye sees it that is turned to it by `m`, or nothing far to the side. */
function seenBy(m: number[], [l, r, d, u]: Reach): Reach | undefined {
  const reach: Reach = [Infinity, -Infinity, Infinity, -Infinity]
  for (const [x, y] of [
    [l, d],
    [l, u],
    [r, d],
    [r, u],
  ]) {
    const [a, b, c] = [0, 3, 6].map((n) => m[n] * x + m[n + 1] * y - m[n + 2])
    if (c > -0.2) return undefined
    reach[0] = Math.min(reach[0], a / -c)
    reach[1] = Math.max(reach[1], a / -c)
    reach[2] = Math.min(reach[2], b / -c)
    reach[3] = Math.max(reach[3], b / -c)
  }
  return reach
}
const lens = ({ projection }: Sight) => Array.from(projection).join()

/** Follows one eye from picture to picture. `metre` is how long one is in the scene. */
export function servesOf(metre = 1) {
  let before: Sight | undefined
  let chosen: { sight: Sight; reach: Reach; far: number; lens: string } | undefined
  const kept = ({ view, projection }: Sight): Sight => ({
    view: Array.from(view),
    projection: Array.from(projection),
  })
  return {
    /** Whether what was chosen last holds all that this eye sees. Asked once for each picture. */
    holds(sight: Sight) {
      if (!chosen || lens(sight) !== chosen.lens) return false
      const [a, b] = [standOf(sight), standOf(chosen.sight)]
      if (Math.hypot(...a.map((n, k) => n - b[k])) > chosen.far) return false
      const seen = seenBy(between(sight, chosen.sight), reachOf(sight))
      const { reach } = chosen
      return (
        !!seen &&
        seen[0] >= reach[0] &&
        seen[1] <= reach[1] &&
        seen[2] >= reach[2] &&
        seen[3] <= reach[3]
      )
    },
    /** Goes by this eye for how it moves. */
    goes(sight: Sight) {
      before = kept(sight)
    },
    /**
     * The six sides to choose by, for this picture and so `many` after it, from those of this one.
     * `undefined` where the next can't be told, and then nothing is held.
     */
    widened(sight: Sight, sides: Numbers, many = 1): number[] | undefined {
      chosen = undefined
      const own = reachOf(sight)
      if (!many || !before || lens(before) !== lens(sight)) return undefined
      // Where it will look next, if it goes on turning as it did.
      const next = seenBy(between(sight, before), own)
      if (!next) return undefined
      // Turning on by the same angle reaches a little further each time, which `spare` has room for.
      const more = own.map((n, k) => many * Math.max(0, (k % 2 ? 1 : -1) * (next[k] - n)))
      if (Math.max(...more) > quick) return undefined
      const reach = own.map((n, k) => n + (k % 2 ? 1 : -1) * (spare * more[k] + least)) as Reach
      const [a, b] = [standOf(sight), standOf(before)]
      const far = spare * many * Math.hypot(...a.map((n, k) => n - b[k])) + step * metre
      chosen = { sight: kept(sight), reach, far, lens: lens(sight) }
      const { view: v } = sight
      const side = (x: number, y: number, z: number) => {
        const long = Math.hypot(x, y, z)
        const n = [0, 1, 2].map((k) => (v[4 * k] * x + v[4 * k + 1] * y + v[4 * k + 2] * z) / long)
        return [...n, far - n[0] * a[0] - n[1] * a[1] - n[2] * a[2]]
      }
      const [l, r, d, u] = reach
      // The near and the far side are the last two of three.js.
      const ends = Array.from(sides).slice(16, 24)
      ends[3] += far
      ends[7] += far
      return [...side(1, 0, l), ...side(-1, 0, -r), ...side(0, 1, d), ...side(0, -1, -u), ...ends]
    },
    /** What was chosen holds for nothing but its own picture. */
    forget() {
      chosen = undefined
    },
  }
}
