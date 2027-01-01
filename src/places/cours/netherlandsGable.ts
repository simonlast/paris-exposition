import * as T from 'three'
import type { Form } from './form.ts'
import { holland } from './netherlandsPlan.ts'

// The brick picture on the rear gable of the Dutch pavilion: the stern of a ship under sail among
// waves. Traced on the museum's 2,000 pixel scan of A45414S, laid flat on the wall. Drawn in the
// frame of the wall as the garden sees it: x to the right, the mast at 0, z out of the wall.
const { foot, half, spring, neck } = holland.gable
// The picture stands this far before the wall below it and throws the line of shade at its foot.
const face = 0.08
const ground = -0.12
const base = { side: foot + 0.09, middle: 3.99, wide: 2.62 }
const course = 0.055
type P = readonly [number, number]

// Dark line of each wave: foot of the left flank, crest, hollow, crest, end of the right flank.
const waves: { line: P[]; rows: number; beside: number }[] = [
  {
    line: [
      [-4.38, 5],
      [-4.05, 5.88],
      [-3.42, 5.66],
      [-2.87, 5.88],
      [-2.6, 5.45],
    ],
    rows: 5,
    beside: 2,
  },
  {
    line: [
      [2.47, 5.42],
      [2.73, 5.86],
      [3.3, 5.62],
      [3.83, 5.87],
      [4.08, 5.45],
    ],
    rows: 5,
    beside: 4,
  },
  {
    line: [
      [-3.17, 4.75],
      [-2.97, 5.47],
      [-2.37, 5.25],
      [-1.98, 5.47],
      [-1.75, 5.1],
    ],
    rows: 5,
    beside: 2,
  },
  {
    line: [
      [1.67, 5.08],
      [1.87, 5.47],
      [2.35, 5.23],
      [2.83, 5.45],
      [3, 5],
    ],
    rows: 4,
    beside: 2,
  },
  {
    line: [
      [-2.17, 4.35],
      [-2, 5.07],
      [-1.5, 4.87],
      [-1.15, 5.08],
      [-1, 4.75],
    ],
    rows: 4,
    beside: 1,
  },
  {
    line: [
      [0.9, 4.65],
      [1.07, 5.07],
      [1.55, 4.85],
      [1.93, 5.07],
      [2.1, 4.6],
    ],
    rows: 3,
    beside: 2,
  },
  {
    line: [
      [-1.37, 4.25],
      [-1.2, 4.68],
      [-0.72, 4.5],
      [-0.4, 4.68],
      [-0.25, 4.3],
    ],
    rows: 2,
    beside: 1,
  },
  {
    line: [
      [0.2, 4.2],
      [0.38, 4.67],
      [0.8, 4.49],
      [1.18, 4.65],
      [1.3, 4.3],
    ],
    rows: 2,
    beside: 1,
  },
]
// How far each row stands behind the one above it.
const steps = [0, -0.06, -0.103, -0.137, -0.162, -0.18]
const row = 0.158
const legs = 14
const header = 0.112

const smooth = (points: P[], cuts: number) => {
  const out: P[] = []
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))]
  for (let i = 0; i < points.length - 1; i++)
    for (let j = 0; j < cuts; j++) {
      const t = j / cuts
      const mix = (k: 0 | 1) => {
        const [a, b, c, d] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]]
        return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
      }
      out.push([mix(0), mix(1)])
    }
  out.push(at(points.length - 1))
  return out
}
// One line of a wave, `k` rows in from its edge; below 0 it lies outside.
function crestLine({ line }: (typeof waves)[number], k: number): P[] {
  const [a, b, c, d, e] = line
  const inset = k * row,
    // Further in the crests flatten to a level course.
    swell = Math.max(0.12, 1 - Math.max(0, k) * 0.27),
    level = (b[1] + c[1] * 2 + d[1]) / 4 - inset
  const y = (p: P) => level + (p[1] - inset - level) * (k > 0 ? swell : 1)
  const low = base.middle - 0.3
  const run = (from: P, to: P) =>
    to[0] + ((from[0] - to[0]) * (to[1] - low)) / Math.max(0.2, to[1] - from[1])
  const tight = 1 - 0.1 * Math.max(0, k)
  const left = run([a[0], a[1]], [b[0] - 0.13, b[1] - 0.12]) + inset * 1.05,
    right = run([e[0], e[1]], [d[0] + 0.12, d[1] - 0.12]) - inset * 1.05
  const shoulder = 0.13 * tight
  let [L, R] = [b[0] + inset * 0.75, d[0] - inset * 0.85]
  if (R - L < 0.24) [L, R] = [(L + R) / 2 - 0.12, (L + R) / 2 + 0.12]
  const mid = Math.min(Math.max(c[0], L + 0.08), R - 0.08)
  const up: P[] = [],
    down: P[] = []
  const l0: P = [L - shoulder, y(b) - shoulder * 0.95],
    r0: P = [R + shoulder, y(d) - shoulder * 0.95]
  for (let i = 0; i < legs; i++) {
    const t = i / legs
    up.push([left + (l0[0] - left) * t, low + (l0[1] - low) * t])
    down.push([r0[0] + (right - r0[0]) * ((i + 1) / legs), r0[1] + (low - r0[1]) * ((i + 1) / legs)])
  }
  const top = smooth(
    [
      l0,
      [L - shoulder * 0.45, y(b) - 0.022],
      [L + 0.04, y(b)],
      [L + 0.42 * (mid - L), (y(b) + y(c)) / 2 + 0.02],
      [mid, y(c)],
      [R - 0.42 * (R - mid), (y(d) + y(c)) / 2 + 0.02],
      [R - 0.04, y(d)],
      [R + shoulder * 0.45, y(d) - 0.022],
      r0,
    ],
    8,
  )
  return [...up, ...top, ...down]
}
const reach = (points: P[]) => {
  const run = [0]
  for (let i = 1; i < points.length; i++)
    run.push(run[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  return run
}
const along = (points: P[], s: number): P => {
  const i = Math.max(0, Math.min(points.length - 2, Math.floor(s))),
    k = s - i
  return [
    points[i][0] + k * (points[i + 1][0] - points[i][0]),
    points[i][1] + k * (points[i + 1][1] - points[i][1]),
  ]
}
// Top of a wave over x, or nothing beside it.
const heightOf = (line: P[], x: number) => {
  let top = -Infinity
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    if ((a[0] - x) * (b[0] - x) > 0 || a[0] === b[0]) continue
    top = Math.max(top, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]))
  }
  return top
}
const lowest = (x: number) => (Math.abs(x) < base.wide ? base.middle : base.side)
const edge = (y: number) => half - ((y - foot) * (half - neck)) / (spring - foot)

export function gablePicture(f: Form, outline: number[][], brick: number, shade: number) {
  // A sheet of bricks whose courses are turned by an angle.
  const sheet = (points: P[], z: number, turn: number, depth = 0, origin: P = [0, 0]) => {
    const shape = points.map(([x, y]) => new T.Vector2(x, y))
    if (T.ShapeUtils.isClockWise(shape)) shape.reverse()
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    const uv = (p: T.Vector2) => {
      const [x, y] = [p.x - origin[0], p.y - origin[1]]
      return [x * c + y * s, y * c - x * s]
    }
    f.use('raked', brick)
    for (const t of T.ShapeUtils.triangulateShape(shape, [])) {
      const [p, q, r] = t.map((i) => shape[i])
      f.tri([p.x, p.y, z], [q.x, q.y, z], [r.x, r.y, z], undefined, [...uv(p), ...uv(q), ...uv(r)])
    }
    if (!depth) return
    f.use('brick', shade)
    for (let i = 0; i < shape.length; i++) {
      const [a, b] = [shape[i], shape[(i + 1) % shape.length]]
      f.quad([a.x, a.y, z - depth], [b.x, b.y, z - depth], [b.x, b.y, z], [a.x, a.y, z])
    }
  }
  const inside = (p: P, line: P[]) => p[1] < heightOf(line, p[0])
  // Bricks side by side across the band between two lines, each with its own face.
  let laid = 0
  const band = (
    outer: P[],
    inner: P[],
    z: number,
    behind: number,
    keep: (p: P) => boolean,
    flank = false,
  ) => {
    // Both lines have their crests and hollows at the same points of the list.
    const [far, near] = [reach(outer), reach(inner)]
    const run = far.map((v, i) => (v + near[i]) / 2)
    const n = Math.round(run.at(-1)! / 0.0575)
    const place = (i: number) => {
      const want = (i / n) * run.at(-1)!
      let k = run.findIndex((v) => v >= want)
      if (k < 1) k = 1
      return k - 1 + (want - run[k - 1]) / (run[k] - run[k - 1] || 1)
    }
    for (let i = 0; i < n; i++) {
      const [s, t] = [place(i), place(i + 1)]
      if (flank && t < outer.length - legs - 4) continue
      const [a, b, c, d] = [along(outer, s), along(outer, t), along(inner, t), along(inner, s)]
      const middle: P = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]
      const j = ++laid
      if (middle[1] < lowest(middle[0]) || !keep(middle)) continue
      const floor = (p: P): P => [p[0], Math.max(p[1], lowest(middle[0]))]
      const [A, B, C, D] = [a, b, c, d].map(floor)
      const y = z + 0.006 * (f.random() - 0.5)
      const odd = j % 2 ? -0.1125 : 0
      const [v0, v1, u0, u1] = [j * course, (j + 1) * course, odd + 0.004, odd + 0.221]
      f.use('raked', brick, 0.96 + 0.1 * f.random())
      f.quad(
        [D[0], D[1], y],
        [C[0], C[1], y],
        [B[0], B[1], y],
        [A[0], A[1], y],
        [u1, v0, u1, v1, u0, v1, u0, v0],
      )
      // The step under the next row out, and the open joint in its shade.
      f.use('brick', shade)
      if (Math.abs(behind - z) > 1e-6)
        f.quad(
          [A[0], A[1], z - 0.01],
          [B[0], B[1], z - 0.01],
          [B[0], B[1], behind],
          [A[0], A[1], behind],
        )
    }
  }

  // What the courses are laid on, seen only through the hollows.
  f.use('raked', brick, 0.85)
  f.slab(
    outline.map(([x, y]) => (y < foot + 0.01 ? [x * 0.995, base.side] : [x * 0.995, y - 0.01])),
    -(holland.gable.front - holland.gable.back),
    holland.gable.front - holland.gable.back + ground,
    [],
    true,
  )
  sheet(
    [
      [-base.wide, base.middle],
      [base.wide, base.middle],
      [base.wide, base.side + 0.1],
      [-base.wide, base.side + 0.1],
    ],
    ground,
    0,
  )

  // The course at the foot, which throws the long line of shade.
  f.use('brick', shade)
  for (const s of [-1, 1]) {
    const end = edge(base.side)
    f.box((s * (base.wide + end)) / 2, base.side - 0.004, face / 2 - 0.004, end - base.wide, 0.03, face)
  }

  const rims = waves.map((w) => crestLine(w, -0.5 * (header / row)))
  const outsides = waves.map((w) => crestLine(w, -(header / row)))
  // Later waves lie over earlier ones.
  const free = (n: number) => (p: P) => !rims.some((line, i) => i > n && inside(p, line))
  waves.forEach((w, n) => {
    const line = (k: number) => crestLine(w, k)
    band(outsides[n], line(0), face + 0.012, face - 0.01, free(n))
    for (let k = 0; k < w.rows; k++)
      band(line(k), line(k + 1), face + steps[k + 1], face + steps[k], free(n))
    // Inside the last row the bricks are stacked in level courses.
    const last = line(w.rows)
    const [x0, x1] = [Math.min(...last.map((p) => p[0])), Math.max(...last.map((p) => p[0]))]
    const cut = Math.ceil((x1 - x0) / 0.11)
    for (let i = 0; i < cut; i++) {
      const [a, b] = [x0 + ((x1 - x0) * i) / cut, x0 + ((x1 - x0) * (i + 1)) / cut],
        m = (a + b) / 2
      const top = heightOf(last, m)
      let y0 = lowest(m)
      for (let j = n + 1; j < waves.length; j++) y0 = Math.max(y0, Math.min(top, heightOf(rims[j], m)))
      if (top - y0 < 0.02) continue
      const z = face + steps[w.rows]
      const u = 0.225 * i
      f.use('raked', brick, 0.97 + 0.06 * f.random())
      f.quad(
        [a, y0, z],
        [b, y0, z],
        [b, top, z],
        [a, top, z],
        [u, y0, u + 0.225, y0, u + 0.225, top, u, top],
      )
    }
    // Columns of bricks lean against the right flank, each lapping the next.
    for (let k = 1; k <= w.beside; k++)
      band(
        crestLine(w, -(header / row) * (k + 1)),
        crestLine(w, -(header / row) * k),
        face + 0.004 + 0.007 * k,
        0,
        (p) => free(n)(p) && p[0] < edge(p[1]) - 0.02 && p[1] < w.line[3][1] - 0.03 * k,
        true,
      )
  })

  // The field on both sides of the mast. Its courses fall towards the mast.
  const top = outline.filter(([, y]) => y >= spring - 0.01)
  const fall = 0.262
  const sails = [
    [12.85, 11.15],
    [10.5, 8.95],
    [8.18, 6.75],
  ]
  for (const s of [-1, 1]) {
    const points: P[] = []
    // Lower rim along the waves.
    const wide = half
    for (let i = 0; i <= 230; i++) {
      const x = s * Math.min(wide, (wide * i) / 230)
      const y = Math.max(lowest(x), ...rims.map((line) => heightOf(line, x)))
      points.push([
        x,
        Math.min(y, foot + ((wide - Math.abs(x)) / (half - neck)) * (spring - foot) + 0.09),
      ])
    }
    // Up the edge, round the hollow of every sail.
    for (const [high, low] of [...sails].reverse()) {
      const cap = Math.min(high, spring)
      points.push([s * edge(low), low])
      for (let i = 1; i <= 12; i++) {
        const y = low + ((cap - low) * i) / 12
        points.push([s * (edge(y) - 0.05 - 0.25 * Math.sin((Math.PI * (12 - i + 1)) / 13.5) ** 1.1), y])
      }
      points.push([s * edge(cap), cap])
      // The sail itself stands back, with a tooth at every fourth course.
      sheet(
        [
          [s * edge(low), low],
          [s * edge(cap), cap],
          [s * (edge(cap) - 0.4), cap],
          [s * (edge(low) - 0.4), low],
        ],
        face - 0.055,
        s * fall,
        0.05,
      )
      for (let i = 1; i < 6; i++) {
        const y = low + ((cap - low) * (i + 0.4)) / 6
        const x = edge(y) - 0.05 - 0.25 * Math.sin((Math.PI * (1 - (i + 0.4) / 6) * 12) / 13.5) ** 1.1
        f.use('brick', shade, 0.8)
        f.bar([s * x, y, face], [s * (x - 0.2), y - 0.2 * fall, face], 0.028, 0.01)
      }
    }
    const arch = top.filter(([x]) => s * x > 0).sort((a, b) => s * (b[0] - a[0]))
    for (const [x, y] of arch) if (y > spring + 0.005) points.push([x, y])
    points.push([0, Math.max(...top.map((p) => p[1]))])
    sheet(points, face, s * fall, face - ground)
  }
  ship(f, sheet, brick, shade, (x) => Math.max(...rims.map((line) => heightOf(line, x))))
}

// Stern of the ship: planks, rail, castle and lanterns.
function ship(
  f: Form,
  sheet: (points: P[], z: number, turn: number, depth?: number, origin?: P) => void,
  brick: number,
  shade: number,
  water: (x: number) => number,
) {
  const z = face
  for (const s of [-1, 1]) {
    // Three courses to a plank. Each stands out over the one below it.
    const lean = -0.25
    for (let k = 0; k < 9; k++) {
      const y = 5.83 - 0.174 * k
      const far = 1.36 - 0.035 * k
      const tint = 0.97 + 0.07 * f.random()
      const t = Math.atan(s * lean)
      const uv = (p: P) => [
        p[0] * Math.cos(t) + p[1] * Math.sin(t),
        (p[1] - y) * Math.cos(t) - p[0] * Math.sin(t) + 40 * course,
      ]
      // In short lengths, so that it can end where the waves close over it.
      const cuts = 24
      for (let i = 0; i < cuts; i++) {
        const [near, end] = [
          0.035 + ((far - 0.035) * i) / cuts,
          0.035 + ((far - 0.035) * (i + 1)) / cuts,
        ]
        const at = (x: number, dy: number): P => [s * x, Math.min(5.79, y + dy + lean * x)]
        const q = [at(near, 0), at(end, 0), at(end, -0.174), at(near, -0.174)]
        const middle = (near + end) / 2
        if (y - 0.12 + lean * middle < Math.max(4.0, water(s * middle)) || q[3][1] > 5.78) continue
        const out = [0.004, 0.004, 0.026, 0.026]
        const order = s > 0 ? [3, 2, 1, 0] : [2, 3, 0, 1]
        const [A, B, C, D] = order.map((i) => [q[i][0], q[i][1], z + out[i]] as const)
        f.use('raked', brick, tint)
        f.quad(
          A,
          B,
          C,
          D,
          order.flatMap((i) => uv(q[i])),
        )
        f.use('brick', shade)
        const [l, r] = s > 0 ? [q[3], q[2]] : [q[2], q[3]]
        f.quad(
          [l[0], l[1], z - 0.002],
          [r[0], r[1], z - 0.002],
          [r[0], r[1], z + 0.026],
          [l[0], l[1], z + 0.026],
        )
      }
    }
  }
  // Sternpost, laid in headers.
  sheet(
    [
      [-0.035, 4.02],
      [0.035, 4.02],
      [0.035, 5.79],
      [-0.035, 5.79],
    ],
    z + 0.03,
    0,
    0.03,
  )
  // The open joint that runs up as the mast.
  f.use('stone', 0x4a372c)
  f.box(0, 8.1, z - 0.001, 0.02, 5.68, 0.004)
  // Rail of blocks by turns further out, five level courses above it, then the stumps of the rail.
  for (let i = 0; i < 16; i++) {
    const x = -1.31 + i * 0.1655
    sheet(
      [
        [x + 0.003, 5.785],
        [x + 0.162, 5.785],
        [x + 0.162, 5.925],
        [x + 0.003, 5.925],
      ],
      z + (i % 2 ? 0.07 : 0.045),
      Math.PI / 2,
      0.07,
      [x, 0],
    )
  }
  for (let k = 0; k < 5; k++)
    sheet(
      [
        [-1.4 + 0.02 * k, 5.925 + course * k],
        [1.33 - 0.01 * k, 5.925 + course * k],
        [1.33 - 0.01 * k, 5.978 + course * k],
        [-1.4 + 0.02 * k, 5.978 + course * k],
      ],
      z + 0.034 - 0.004 * k,
      0,
      0.03,
      [0.1 * (k % 2), 5.925],
    )
  for (const s of [-1, 1])
    sheet(
      [
        [s * 1.33, 5.87],
        [s * 1.73, 5.86],
        [s * 1.73, 5.93],
        [s * 1.33, 5.93],
      ],
      z + 0.018,
      0,
      0.018,
      [0, 5.87],
    )
  for (let i = 0; i < 6; i++) {
    const x = -0.72 + i * 0.312 - 0.06
    sheet(
      [
        [x - 0.055, 6.2],
        [x + 0.055, 6.2],
        [x + 0.055, 6.31],
        [x - 0.055, 6.31],
      ],
      z + 0.045,
      Math.PI / 2,
      0.045,
      [x - 0.055, 0],
    )
  }
  // The castle: panels of brick, each laid its own way, a finger proud of the wall.
  const panel = (points: P[], out: number, turn: number) =>
    sheet(points, z + out, turn, out + 0.01, points[0])
  panel(
    [
      [-0.62, 6.36],
      [0.86, 6.36],
      [0.96, 6.62],
      [0.7, 6.86],
      [-0.1, 6.74],
      [-0.72, 6.84],
      [-0.86, 6.6],
    ],
    0.014,
    0.18,
  )
  panel(
    [
      [-0.05, 6.76],
      [0.1, 6.88],
      [0.22, 7.08],
      [0.27, 7.22],
      [0.2, 7.36],
      [-0.3, 7.36],
      [-0.42, 7.2],
      [-0.36, 6.9],
    ],
    0.022,
    -0.1,
  )
  panel(
    [
      [0.4, 6.9],
      [0.7, 6.84],
      [0.86, 7.32],
      [0.52, 7.4],
      [0.36, 7.2],
    ],
    0.045,
    -0.25,
  )
  panel(
    [
      [-0.72, 6.84],
      [-0.42, 6.94],
      [-0.42, 7.34],
      [-0.86, 7.4],
      [-0.92, 7.0],
    ],
    0.026,
    0.3,
  )
  panel(
    [
      [0.28, 7.4],
      [0.52, 7.42],
      [0.52, 7.7],
      [0.3, 7.74],
    ],
    0.032,
    -0.2,
  )
  panel(
    [
      [-0.52, 7.36],
      [-0.32, 7.36],
      [-0.3, 7.72],
      [-0.5, 7.74],
    ],
    0.03,
    0.2,
  )
  panel(
    [
      [-0.24, 7.38],
      [0.24, 7.38],
      [0.22, 7.84],
      [-0.22, 7.84],
    ],
    0.016,
    0,
  )
  panel(
    [
      [0.53, 7.71],
      [0.69, 7.77],
      [0.78, 8.14],
      [0.73, 8.15],
      [0.63, 7.82],
      [0.53, 7.78],
    ],
    0.05,
    1.3,
  )
  // Lanterns at the stern, bricks that stand far out.
  f.use('raked', brick)
  for (const s of [-1, 1])
    for (const [x, y, w, h, d] of [
      [0.42, 7.96, 0.33, 0.115, 0.17],
      [0.36, 8.075, 0.22, 0.05, 0.12],
      [0.36, 7.82, 0.13, 0.13, 0.12],
      [0.53, 7.86, 0.09, 0.09, 0.14],
      [0.25, 7.76, 0.07, 0.06, 0.07],
      [0.72, 7.76, 0.08, 0.05, 0.05],
    ])
      f.box(s * x, y, z + d / 2 - 0.01, w, h, d)
}
