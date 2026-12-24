// How much rough steps look like what they stand for. Both are drawn small, from three sides, and
// compared by where they cover the picture and how deep they lie.

const wide = 96
// Room beside the shape, so that whatever reaches beyond it counts.
const beside = 1.3
type View = [right: number[], up: number[], to: number[]]
const views: View[] = [
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  [
    [0, 0, -1],
    [0, 1, 0],
    [1, 0, 0],
  ],
  [
    [1, 0, 0],
    [0, 0, -1],
    [0, 1, 0],
  ],
]
type Frame = { middle: number[]; half: number }

function frameOf(index: Uint32Array, p: Float32Array): Frame {
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity]
  for (const v of index)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], p[3 * v + k])
      hi[k] = Math.max(hi[k], p[3 * v + k])
    }
  return {
    middle: lo.map((n, k) => (n + hi[k]) / 2),
    half: (beside / 2) * Math.max(1e-9, ...lo.map((n, k) => hi[k] - n)),
  }
}

/** How near its surface comes in each dot, from -1 to 1, or -2 where there is none. */
function drawn(index: Uint32Array, p: Float32Array, { middle, half }: Frame, [right, up, to]: View) {
  const depth = new Float32Array(wide * wide).fill(-2)
  const at = (v: number, axis: number[]) =>
    axis.reduce((sum, a, k) => sum + a * (p[3 * v + k] - middle[k]), 0) / half
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]].map((v) => [
      ((at(v, right) + 1) / 2) * wide,
      ((at(v, up) + 1) / 2) * wide,
      at(v, to),
    ])
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    if (!area) continue
    const [x0, y0] = [0, 1].map((k) => Math.max(0, Math.ceil(Math.min(a[k], b[k], c[k]) - 0.5)))
    const [x1, y1] = [0, 1].map((k) => Math.min(wide - 1, Math.floor(Math.max(a[k], b[k], c[k]) - 0.5)))
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const [u, v] = [x + 0.5, y + 0.5]
        const e = ((b[0] - u) * (c[1] - v) - (b[1] - v) * (c[0] - u)) / area,
          f = ((c[0] - u) * (a[1] - v) - (c[1] - v) * (a[0] - u)) / area,
          g = 1 - e - f
        if (e < 0 || f < 0 || g < 0) continue
        const z = e * a[2] + f * b[2] + g * c[2]
        if (z > depth[y * wide + x]) depth[y * wide + x] = z
      }
  }
  return depth
}

// Whether there is something in the eight dots around or in it.
function around(depth: Float32Array, at: number) {
  const x = at % wide,
    y = (at - x) / wide
  for (let j = Math.max(0, y - 1); j <= Math.min(wide - 1, y + 1); j++)
    for (let i = Math.max(0, x - 1); i <= Math.min(wide - 1, x + 1); i++)
      if (depth[j * wide + i] > -2) return true
  return false
}

/**
 * How much of a shape is missing in each of some steps, and how much they have beside it, as a share
 * of all that one sees of it. A dot off to the side doesn't
 * count, or thin bars would never do, but bars that grow thinner or thicker all over do.
 */
export function unlike(whole: Uint32Array, position: Float32Array, among: Uint32Array[]) {
  const frame = frameOf(whole, position)
  const off = among.map(() => 0)
  let all = 0
  for (const view of views) {
    const truth = drawn(whole, position, frame, view)
    for (const z of truth) all += +(z > -2)
    const much = truth.reduce((n, z) => n + +(z > -2), 0)
    among.forEach((index, i) => {
      let here = 0
      const depth = drawn(index, position, frame, view)
      depth.forEach((z, k) => {
        const there = truth[k] > -2,
          now = z > -2
        here += +now
        if (there && now) off[i] += Math.min(1, 2 * Math.abs(z - truth[k])) / 2
        else if (there !== now && !around(there ? depth : truth, k)) off[i]++
      })
      off[i] += Math.abs(here - much)
    })
  }
  return off.map((n) => n / Math.max(1, all))
}
