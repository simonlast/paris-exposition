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
/** Numbers of the corners that tell the light and colour of a surface, such as which way it faces. */
export type Looks = { extra: Float32Array; size: number; which: number[] }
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
function drawn(index: Uint32Array, p: Float32Array, { middle, half }: Frame, view: View, looks?: Looks) {
  const many = looks?.which.length ?? 0
  const tones = new Float32Array(many * wide * wide)
  const depth = new Float32Array(wide * wide).fill(-2)
  // Which way the surface faces there, along each of the three.
  const faces = new Float32Array(3 * wide * wide)
  // Each axis of a view is one of the three, to one side or the other.
  const [right, up, to] = view.map((axis) => axis.findIndex((n) => n !== 0))
  const dots = wide / 2 / half
  const [sx, sy, sz] = [view[0][right] * dots, view[1][up] * dots, view[2][to] / half]
  const [mx, my, mz] = [middle[right], middle[up], middle[to]]
  for (let t = 0; t < index.length; t += 3) {
    const a = 3 * index[t],
      b = 3 * index[t + 1],
      c = 3 * index[t + 2]
    const ax = (p[a + right] - mx) * sx + wide / 2,
      ay = (p[a + up] - my) * sy + wide / 2,
      bx = (p[b + right] - mx) * sx + wide / 2,
      by = (p[b + up] - my) * sy + wide / 2,
      cx = (p[c + right] - mx) * sx + wide / 2,
      cy = (p[c + up] - my) * sy + wide / 2
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
    if (!area) continue
    const az = (p[a + to] - mz) * sz,
      bz = (p[b + to] - mz) * sz,
      cz = (p[c + to] - mz) * sz
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)),
      x1 = Math.min(wide - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)),
      y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)),
      y1 = Math.min(wide - 1, Math.floor(Math.max(ay, by, cy) - 0.5))
    if (x1 < x0 || y1 < y0) continue
    let nx =
        (p[b + 1] - p[a + 1]) * (p[c + 2] - p[a + 2]) - (p[b + 2] - p[a + 2]) * (p[c + 1] - p[a + 1]),
      ny = (p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2]),
      nz = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a])
    const long = Math.hypot(nx, ny, nz) || 1
    nx /= long
    ny /= long
    nz /= long
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const u = x + 0.5,
          v = y + 0.5
        const e = ((bx - u) * (cy - v) - (by - v) * (cx - u)) / area,
          f = ((cx - u) * (ay - v) - (cy - v) * (ax - u)) / area,
          g = 1 - e - f
        if (e < 0 || f < 0 || g < 0) continue
        const z = e * az + f * bz + g * cz
        const at = y * wide + x
        if (z <= depth[at]) continue
        depth[at] = z
        faces[3 * at] = nx
        faces[3 * at + 1] = ny
        faces[3 * at + 2] = nz
        for (let n = 0; n < many; n++) {
          const { extra, size, which } = looks!
          tones[many * at + n] =
            e * extra[size * index[t] + which[n]] +
            f * extra[size * index[t + 1] + which[n]] +
            g * extra[size * index[t + 2] + which[n]]
        }
      }
  }
  return { depth, faces, tones }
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
 * How unlike a shape some steps are: what is missing and what is too much, as a share of all that
 * one sees of it. A dot off to the side doesn't count, or thin bars would never do, but bars that
 * grow thinner or thicker all over do. What sticks out catches the eye, so it counts twice.
 */
export function unlike(whole: Uint32Array, position: Float32Array, among: Uint32Array[], looks?: Looks) {
  const many = looks?.which.length ?? 0
  const frame = frameOf(whole, position)
  const off = among.map(() => 0)
  let all = 0
  for (const view of views) {
    const { depth: truth, faces: right, tones: was } = drawn(whole, position, frame, view, looks)
    let much = 0
    for (const z of truth) if (z > -2) much++
    all += much
    among.forEach((index, i) => {
      let here = 0,
        wrong = 0
      const { depth, faces, tones } = drawn(index, position, frame, view, looks)
      for (let k = 0; k < depth.length; k++) {
        const z = depth[k]
        const there = truth[k] > -2,
          now = z > -2
        if (!there && !now) continue
        if (now) here++
        if (there && now) {
          const deep = Math.min(1, 2 * Math.abs(z - truth[k])) / 2
          // A roof that caves in hardly changes its outline, but the light on it.
          let same = 0
          for (let n = 3 * k; n < 3 * k + 3; n++) same += faces[n] * right[n]
          let other = 0
          for (let n = many * k; n < many * (k + 1); n++) other += (tones[n] - was[n]) ** 2
          wrong += Math.min(1, Math.max(deep, Math.sqrt(other) / 2, 1 - Math.abs(same)))
        } else if (there !== now && !around(there ? depth : truth, k)) wrong += there ? 1 : 2
      }
      off[i] += wrong + Math.abs(here - much)
    })
  }
  return off.map((n) => n / Math.max(1, all))
}
