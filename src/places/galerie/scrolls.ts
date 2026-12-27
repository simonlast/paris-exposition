// One bay of the gilded fascia, traced from A47099 rectified on the fitted
// camera (2.5 mm a pixel) and checked against the frontal plate in La
// Construction moderne, 6 September 1925, p. 577. Metres: u runs south from a
// pier axis, y is above the gallery floor. The parts hidden by the tie bar and
// the backs of the leaves are inferred.
// The same pieces make the drawn chart (tools/galerieChart.mjs) and the relief.
export const bay = 5.94
export const field = { low: 5.09, high: 6.93 }
export const tie = { low: 5.53, high: 5.85, level: 0.028 }

export type Piece = {
  kind: 'stem' | 'bead' | 'leaf'
  // Centre of a bead, or root of a leaf.
  u: number
  y: number
  // Direction of the stem, or the way the leaf points.
  du: number
  dy: number
  length: number
  width: number
  // Height of the seat and of the crown above the lacquer.
  seat: number
  rise: number
  // 0 is gilding, 1 is red lacquer edged and veined in gold.
  red: number
  seed: number
  // How bright its gilding is, against the rest of the front.
  gain: number
}
type Row = {
  // Left (1) or right (-1) of the line as drawn.
  side: number
  from?: number
  to?: number
  out: number
  length: number
  step: number
  width?: number
  red?: number
  seat?: number
  // Lean along the line, in radians.
  lean?: number
}
type Scroll = {
  line: number[][]
  gain?: number
  level: number
  stem?: number
  beads?: { side: number; out?: number; r?: number; step?: number; from?: number; to?: number }[]
  leaves?: Row[]
}
const both = (r = 0.027, out = 0.064, step = 0.074) => [
  { side: 1, r, out, step },
  { side: -1, r, out, step },
]
const scrolls: Scroll[] = [
  // The wide ring of red leaves inside the great left scroll.
  {
    line: [
      [1.67, 5.5],
      [1.5, 5.32],
      [1.2, 5.23],
      [0.9, 5.32],
      [0.68, 5.55],
      [0.58, 5.9],
      [0.66, 6.3],
      [0.95, 6.58],
      [1.4, 6.72],
      [1.8, 6.69],
      [2.2, 6.5],
      [2.55, 6.2],
      [2.8, 5.86],
    ],
    level: 0.052,
    beads: both(0.03, 0.068, 0.077),
    leaves: [
      { side: -1, from: 0, to: 0.76, out: 0.1, length: 0.25, step: 0.056, red: 0.85, seat: 0.006 },
      { side: 1, from: 0.0, to: 0.24, out: 0.1, length: 0.15, step: 0.066, red: 0.5 },
      { side: 1, from: 0.86, to: 0.99, out: 0.1, length: 0.16, step: 0.07, red: 0.3 },
      { side: -1, from: 0.83, to: 0.99, out: 0.1, length: 0.19, step: 0.07, red: 0.4 },
    ],
  },
  // The bright gilded C in the middle.
  {
    gain: 1.45,
    line: [
      [3.75, 5.86],
      [3.7, 6.2],
      [3.45, 6.55],
      [3.1, 6.72],
      [2.7, 6.73],
      [2.35, 6.62],
      [2.1, 6.35],
      [1.97, 6.0],
      [1.97, 5.7],
      [2.1, 5.4],
      [2.35, 5.2],
      [2.65, 5.2],
      [2.88, 5.32],
      [3.0, 5.53],
    ],
    level: 0.044,
    stem: 0.009,
    leaves: [
      { side: -1, from: 0, to: 0.42, out: 0.008, length: 0.23, step: 0.052, red: 0.12, lean: 0.25 },
      // Its arm is laid in small scales, three deep. A47099, A45572S.
      {
        side: -1,
        from: 0.42,
        to: 0.99,
        out: 0.085,
        length: 0.095,
        step: 0.05,
        width: 0.066,
        red: 0,
        lean: 0.2,
      },
      {
        side: -1,
        from: 0.42,
        to: 0.99,
        out: 0.045,
        length: 0.085,
        step: 0.052,
        width: 0.066,
        red: 0,
        lean: 0.2,
        seat: 0.021,
      },
      {
        side: -1,
        from: 0.42,
        to: 0.99,
        out: 0.006,
        length: 0.08,
        step: 0.049,
        width: 0.062,
        red: 0,
        lean: 0.2,
        seat: 0.03,
      },
      {
        side: -1,
        from: 0,
        to: 0.42,
        out: 0.006,
        length: 0.1,
        step: 0.05,
        width: 0.062,
        red: 0.1,
        lean: 0.2,
        seat: 0.024,
      },
      { side: 1, from: 0, to: 0.42, out: 0.008, length: 0.19, step: 0.05, red: 0.12, lean: 0.2 },
      {
        side: 1,
        from: 0.42,
        to: 0.99,
        out: 0.07,
        length: 0.09,
        step: 0.05,
        width: 0.064,
        red: 0,
        lean: 0.2,
      },
      {
        side: 1,
        from: 0.42,
        to: 0.99,
        out: 0.036,
        length: 0.08,
        step: 0.052,
        width: 0.064,
        red: 0,
        lean: 0.2,
        seat: 0.021,
      },
      {
        side: 1,
        from: 0.42,
        to: 0.99,
        out: 0.006,
        length: 0.075,
        step: 0.048,
        width: 0.06,
        red: 0,
        lean: 0.2,
        seat: 0.03,
      },
      {
        side: 1,
        from: 0,
        to: 0.42,
        out: 0.006,
        length: 0.09,
        step: 0.05,
        width: 0.062,
        red: 0.1,
        lean: 0.2,
        seat: 0.024,
      },
    ],
  },
  // The beaded hook that carries the left scroll into the C.
  {
    line: [
      [3.73, 5.86],
      [3.85, 5.65],
      [3.82, 5.45],
      [3.6, 5.24],
      [3.4, 5.2],
      [3.15, 5.3],
      [2.97, 5.53],
    ],
    level: 0.066,
    beads: [
      { side: 1, r: 0.027, out: 0.095, step: 0.1 },
      { side: -1, r: 0.026, out: 0.066, step: 0.078 },
    ],
  },
  // The right scroll, above and below the tie.
  {
    line: [
      [3.67, 6.52],
      [4.0, 6.7],
      [4.35, 6.74],
      [4.7, 6.66],
      [5.0, 6.45],
      [5.2, 6.15],
      [5.42, 6.05],
    ],
    level: 0.05,
    beads: both(0.029, 0.068, 0.077),
    leaves: [
      { side: -1, from: 0.06, to: 0.86, out: 0.1, length: 0.16, step: 0.058, red: 0.7, seat: 0.006 },
      { side: 1, from: 0.62, to: 0.96, out: 0.1, length: 0.13, step: 0.066, red: 0.4 },
    ],
  },
  {
    line: [
      [5.25, 5.6],
      [5.2, 5.5],
      [5.0, 5.3],
      [4.7, 5.23],
      [4.4, 5.32],
      [4.2, 5.53],
    ],
    level: 0.05,
    beads: both(0.028, 0.066, 0.076),
    leaves: [
      { side: -1, out: 0.1, length: 0.13, step: 0.058, red: 0.7, seat: 0.006 },
      { side: 1, out: 0.1, length: 0.13, step: 0.066, red: 0.4 },
    ],
  },
  // Red leaves crossing the end of the tie, on the outside of the turn.
  {
    line: [
      [5.02, 6.36],
      [5.13, 6.1],
      [5.17, 5.85],
      [5.13, 5.6],
      [5.02, 5.38],
    ],
    level: 0.05,
    stem: 0,
    leaves: [{ side: -1, out: 0, length: 0.17, step: 0.06, red: 0.6 }],
  },
  {
    line: [
      [4.2, 5.86],
      [4.25, 6.02],
      [4.42, 6.14],
      [4.62, 6.13],
      [4.75, 6.06],
    ],
    level: 0.036,
    beads: [{ side: -1, r: 0.021, out: 0.05, step: 0.056 }],
    leaves: [{ side: 1, out: 0.028, length: 0.09, step: 0.045, red: 0.3 }],
  },
  {
    line: [
      [1.4, 5.86],
      [1.2, 6.07],
      [0.98, 6.17],
    ],
    level: 0.03,
    beads: [{ side: 1, r: 0.024, out: 0.058, step: 0.07 }],
    leaves: [{ side: -1, out: 0.04, length: 0.2, step: 0.075, red: 0.3 }],
  },
  {
    line: [
      [3.13, 5.86],
      [3.2, 6.05],
      [3.35, 6.23],
    ],
    level: 0.034,
    beads: both(0.025, 0.066, 0.085),
    leaves: [
      { side: -1, out: 0.09, length: 0.17, step: 0.07, red: 0.3 },
      { side: 1, out: 0.09, length: 0.12, step: 0.075, red: 0.3 },
    ],
  },
  // Two turns over the pier.
  {
    line: [
      [0.6, 6.33],
      [0.2, 6.39],
      [-0.2, 6.27],
      [-0.47, 6.0],
      [-0.58, 5.7],
      [-0.5, 5.35],
      [-0.25, 5.13],
      [0, 5.08],
      [0.22, 5.18],
      [0.34, 5.4],
      [0.34, 5.53],
    ],
    level: 0.052,
    beads: both(0.029, 0.066, 0.076),
    leaves: [
      { side: 1, from: 0.03, to: 0.96, out: 0.1, length: 0.14, step: 0.056, red: 0.7, seat: 0.006 },
      // Below, these hang whole over the foot of the fascia.
      { side: -1, from: 0, to: 1, out: 0.1, length: 0.13, step: 0.06, width: 0.098, red: 0.4 },
    ],
  },
  {
    line: [
      [0.5, 6.03],
      [0.2, 6.02],
      [0, 5.9],
      [-0.12, 5.65],
      [-0.05, 5.4],
      [0.06, 5.28],
    ],
    level: 0.062,
    beads: both(0.026, 0.072, 0.105),
  },
]
// Where a scroll passes in front of the tie.
const crossings = [
  [-0.7, -0.33],
  [-0.24, 0.04],
  [0.26, 0.96],
  [1.7, 2.16],
  [3.6, 4],
  [4.96, 5.62],
  [5.7, 5.98],
]
// An evenly spaced walk along a smooth line through the traced points.
export function walk(line: number[][], step: number) {
  const at = (k: number) => line[Math.max(0, Math.min(line.length - 1, k))]
  const fine: number[][] = []
  for (let i = 0; i < line.length - 1; i++)
    for (let j = 0; j < 24; j++) {
      const t = j / 24
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
      fine.push(
        [0, 1].map(
          (k) =>
            0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3),
        ),
      )
    }
  fine.push(line.at(-1)!)
  const run = [0]
  for (let i = 1; i < fine.length; i++)
    run.push(run[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]))
  const total = run.at(-1)!,
    n = Math.max(1, Math.round(total / step))
  const out: { u: number; y: number; du: number; dy: number; t: number }[] = []
  for (let i = 0, k = 1; i <= n; i++) {
    const s = (i / n) * total
    while (k < run.length - 1 && run[k] < s) k++
    const f = (s - run[k - 1]) / (run[k] - run[k - 1] || 1),
      a = fine[k - 1],
      b = fine[k],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    out.push({
      u: a[0] + (b[0] - a[0]) * f,
      y: a[1] + (b[1] - a[1]) * f,
      du: (b[0] - a[0]) / l,
      dy: (b[1] - a[1]) / l,
      t: i / n,
    })
  }
  return out
}
const noise = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453
  return s - Math.floor(s)
}
// Everything on one bay, lowest first. Nothing is wrapped: pieces over the
// pier run below u = 0 and belong to the bay before.
export function pieces() {
  const list: Piece[] = []
  let seed = 0
  for (const s of scrolls) {
    const { gain = 1 } = s
    for (const row of s.leaves ?? []) {
      const { side, from = 0, to = 1, out, length, step, red = 0, lean = 0 } = row
      const all = walk(s.line, step)
      for (const p of all) {
        if (p.t < from || p.t > to) continue
        seed++
        const nu = -p.dy * side,
          ny = p.du * side
        // Hand-cut: each leaf turns and stretches a little on its own.
        const a = lean + (noise(seed) - 0.5) * 0.16,
          c = Math.cos(a),
          k = Math.sin(a)
        const du = nu * c + p.du * k,
          dy = ny * c + p.dy * k
        const size = length * (0.9 + 0.2 * noise(seed + 0.37))
        // Leaves fan out on the outside of a turn, so widen with distance.
        const width = row.width ?? step * 1.16 + 0.004
        list.push({
          kind: 'leaf',
          u: p.u + nu * out,
          y: p.y + ny * out,
          du,
          dy,
          length: size,
          width,
          seat: row.seat ?? 0.012,
          rise: 0.02,
          red: red * 0.62 * (0.75 + 0.5 * noise(seed + 0.71)),
          seed,
          gain,
        })
      }
    }
    for (const { side, out = 0.065, r = 0.028, step = 0.075, from = 0, to = 1 } of s.beads ?? [])
      for (const p of walk(s.line, step)) {
        if (p.t < from || p.t > to) continue
        seed++
        const d = side * (out + 0.005 * (noise(seed) - 0.5))
        const size = r * (0.92 + 0.16 * noise(seed + 0.5))
        list.push({
          kind: 'bead',
          u: p.u - p.dy * d,
          y: p.y + p.du * d,
          du: p.du,
          dy: p.dy,
          length: size * 0.96,
          width: size * 1.12,
          seat: s.level * 0.45,
          rise: size * 1.25,
          red: 0,
          seed,
          gain,
        })
      }
    const w = s.stem ?? 0.017
    if (w)
      for (const p of walk(s.line, 0.05))
        list.push({
          kind: 'stem',
          u: p.u,
          y: p.y,
          du: p.du,
          dy: p.dy,
          length: p.t,
          width: w,
          seat: 0,
          rise: s.level,
          red: 0,
          seed,
          gain,
        })
  }
  // The tie hides what reaches it from above or below. The scrolls that cross
  // it stand in front, so their leaves keep a scalloped edge against it.
  return list.filter((p) => {
    if (p.kind === 'stem' || p.y < tie.low || p.y > tie.high) return true
    const u = p.u < -0.8 ? p.u + bay : p.u
    if (!crossings.some(([a, b]) => u > a && u < b)) return false
    p.seat += tie.level - 0.004
    return true
  })
}
// Half width of a leaf along its length: broad in the middle, a blunt point.
export const blade = (t: number) =>
  t < 0.55
    ? 0.62 + 0.38 * Math.sin((t / 0.55) * Math.PI * 0.5)
    : 1 - Math.max(0, (t - 0.55) / 0.45) ** 2.3
// Its net, as the enlarged A47099 shows it: raised pale veins with a rib and a
// rim, and three or four rows of dark hollows between. `s` runs from edge to
// edge, -1 to 1. Returns 1 on a vein.
const ramp = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export function veins(s: number, t: number, rows: number) {
  const off = (x: number) => Math.abs(x - Math.round(x))
  const e = Math.abs(s)
  return Math.max(
    ramp(0.16, 0.07, off(t * rows - e * 0.55)),
    ramp(0.13, 0.05, off(t * rows * 0.5 + e * 1.05)),
    ramp(0.13, 0.06, e),
    ramp(0.8, 0.9, e),
    ramp(0.93, 0.97, t),
  )
}
export const rows = (p: Piece) => Math.max(3, Math.round(p.length / 0.026))
// No two leaves are gilded alike: olive, copper and clean gold side by side, a
// few of them bright. Linear light, for the hollows and for the veins.
const tones = {
  gilt: [0.82, 0.71, 0.48],
  pale: [0.88, 0.82, 0.67],
  shade: [0.34, 0.26, 0.16],
  red: [0.36, 0.15, 0.07],
}
const blend = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t)
export function gilding(p: Piece) {
  const { gilt, pale, shade, red } = tones
  const lot = noise(p.seed + 5)
  const cast = lot < 0.34 ? [0.68, 0.66, 0.5] : lot < 0.62 ? [0.77, 0.61, 0.48] : gilt
  const light = p.gain * (0.54 + 0.5 * noise(p.seed + 9) ** 1.5 + (noise(p.seed + 17) > 0.9 ? 0.25 : 0))
  const lit = (c: number[]) => c.map((v) => Math.min(0.9, v * light))
  const hollow = blend(
    blend(cast, shade, 0.3 - 0.15 * Math.max(0, Math.min(1, p.gain - 1))),
    red,
    Math.min(1, p.red * 1.15),
  )
  return {
    hollow: lit(hollow),
    vein: lit(blend(hollow, blend(cast, pale, 0.3 + 0.4 * noise(p.seed)), 0.95 - 0.1 * p.red)),
  }
}
// The trellis behind: bars 66.5 mm apart, pegs 82 mm. A47099, measured by
// Fourier transform over the pier and between the scrolls.
export const trellis = { bar: 0.0665, peg: 0.0825 }
