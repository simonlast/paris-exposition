import type { Form, XYZ } from '../cours/form.ts'
import { smooth } from '../jouet/parts.ts'
import type { P } from '../outer/alsace.ts'
import {
  door,
  eastSide,
  flowers,
  gable,
  heights,
  shop,
  southSide,
  steps,
  type Bay,
} from './pharmaciePlan.ts'
import { roof } from './pharmaciePlan.ts'

// The two street fronts of the pharmacy: black posts and beam over white brick, green show
// windows under a lattice of yellow panels with black snakes, and a pale wall that ends in
// long teeth (A45698S, A45651S, A45652XS).
export const cream = 0xb5a888
export const black = 0x1d1e23
export const green = 0x55805f
export const brick = 0xc9c5ba
const yellow = 0x967a38
const { east, south, west, north } = shop
type Side = { posts: readonly P[]; bays: readonly Bay[]; tips: readonly number[]; long: number }
// Work on one front with x as the distance from the corner. The river front runs the other way.
type Wall = { f: Form; way: 1 | -1 }
const onto = (f: Form, way: 1 | -1, fn: (w: Wall) => void) =>
  f.at(east, 0, south, way > 0 ? -90 : 0, () => fn({ f, way }))
const block = (
  { f, way }: Wall,
  a: number,
  b: number,
  y: number,
  top: number,
  back: number,
  face: number,
  arris = 0.006,
) => f.box((way * (a + b)) / 2, y, (back + face) / 2, Math.abs(b - a), top - y, face - back, arris)
const line = (way: number, points: readonly P[]) =>
  points.map(([x, y]): [number, number] => [way * x, y])
// A sheet through points given as [distance, height, out], seen from the street.
const sheet = ({ f, way }: Wall, a: XYZ, b: XYZ, c: XYZ, d: XYZ) => {
  const q = ([x, y, z]: XYZ): XYZ => [way * x, y, z]
  if (way > 0) f.quad(q(a), q(b), q(c), q(d))
  else f.quad(q(b), q(a), q(d), q(c))
}

export function front(f: Form) {
  for (const [way, side] of [
    [1, eastSide],
    [-1, southSide],
  ] as const)
    onto(f, way, (w) => {
      base(w, side)
      for (const [a, b] of side.posts) {
        f.use('oak', black, 1.1)
        // The corner post is one piece, drawn once.
        if (a > 0 || way > 0)
          block(w, a, b, heights.beam[1] - 0.02, 2.62, a > 0 ? -0.3 : -0.27, -0.035, 0.012)
      }
      for (const bay of side.bays) show(w, bay)
      fascia(w, side)
      eaves(w, side)
    })
  entrance(f)
  crown(f)
  back(f)
}

// Bare bricks at the foot: from, to, courses.
const worn = {
  east: [
    [0.76, 0.87, 2],
    [0.87, 1.09, 4],
    [1.09, 1.31, 3],
    [1.31, 1.42, 2],
    [1.42, 2.02, 1],
    [3.5, 3.72, 1],
    [3.72, 4.16, 2],
    [4.16, 4.38, 4],
    [4.38, 4.49, 3],
    [4.49, 4.93, 1],
  ],
  south: [
    [0.88, 0.99, 2],
    [0.99, 1.21, 4],
    [1.21, 1.43, 3],
    [1.43, 1.76, 1],
    [2.2, 3.08, 1],
    [3.08, 3.3, 3],
    [3.3, 3.41, 2],
  ],
} as const
// Whitened brick at the foot, grey with dust, and the black beam with its slanting underside.
function base(w: Wall, side: Side) {
  const { f, way } = w
  const [low, top] = heights.beam
  const parts: readonly P[] =
    way > 0
      ? [
          [0, 2.34],
          [3.42, side.long],
        ]
      : [[0, side.long]]
  for (const [from, to] of parts) {
    const [l, r] = [
      from === 0 ? 0.2 : from,
      to === side.long && way < 0 ? to : to - (to > 5 ? 0.46 : 0.28),
    ]
    f.use('brick', 0x9d9c98)
    // Clear of the back of the cement coat, which lies at -0.2.
    block(w, l, r, -0.1, heights.plinth + 0.02, -0.5, -0.193, 0)
    // Cement covers the foot. Where it has come off, it broke along the joints of the bricks
    // (A45698S, both fronts).
    f.use('stucco', cream, 0.95)
    const start = from === 0 ? l - 0.012 : l
    const full = heights.plinth + 0.015
    const wash: P[] = [[start, -0.1]]
    let open = start
    for (const [a, b, rows] of worn[way > 0 ? 'east' : 'south']) {
      if (a < l || b > r) continue
      const y = full - rows * 0.067
      // Bare patches that touch are one gap, or a hair of cement stands between them.
      if (a > open + 0.001) wash.push([open, full], [a, full])
      wash.push([a, y + 0.008 * f.random()], [b, y - 0.008 * f.random()])
      open = b
    }
    wash.push([open, full], [r, full], [r, -0.1])
    f.slab(line(way, wash), -0.2, 0.012)
    f.use('oak', black)
    block(
      w,
      from === 0 && way < 0 ? 0.3 : from - (from === 0 ? 0.012 : 0),
      to,
      low,
      top,
      -0.3,
      0.012,
      0.012,
    )
    const cut = from === 0
    // The underside runs on into the bricks. Stopped at their face, it let light through.
    const inner = 0.23
    const plinth = heights.plinth - ((low + 0.01 - heights.plinth) * 0.04) / 0.2015
    sheet(
      w,
      [from + (cut ? inner : 0), plinth, -inner],
      [r, plinth, -inner],
      [to, low + 0.01, 0.0115],
      [from - (cut ? 0.0115 : 0), low + 0.01, 0.0115],
    )
    // The slanting end beside the steps.
    if (way > 0) {
      const [e, k, o] = from === 0 ? [to, r, 1] : [from, from, -1]
      const [p, q, t]: XYZ[] = [
        [e, low + 0.01, 0.0115],
        [k, plinth, -inner],
        [e, low, -0.3],
      ]
      if (o > 0) f.tri(q, t, p)
      else f.tri(q, p, t)
    }
  }
  if (way > 0) {
    f.use('oak', black)
    block(w, 5.66, 5.92, -0.1, low + 0.02, -0.3, -0.03, 0.01)
    f.use('stucco', cream, 0.8)
    block(w, 5.9, side.long, -0.1, low + 0.05, -0.4, -0.1, 0)
  }
  // Pale light along the top of the beam: a thin fillet.
  f.use('oak', 0x3a3b40)
  for (const { from, to } of side.bays) block(w, from, to, top, top + 0.012, -0.12, 0.006, 0.004)
}

// A show window with its lattice.
function show(w: Wall, { from, to, panels }: Bay) {
  const { f } = w
  const face = -0.1,
    back = -0.17
  const { sill, rail, head } = heights
  f.use('oak', green)
  block(w, from, to, head - 0.115, head + 0.06, back, face)
  block(w, from, to, 2.05, 2.13, back, face - 0.004)
  block(w, from, to, rail, 1.77, back, face)
  block(w, from, to, sill - 0.03, sill + 0.05, back, face)
  sheet(
    w,
    [from, 0.885, -0.012],
    [to, 0.885, -0.012],
    [to, sill, face + 0.002],
    [from, sill, face + 0.002],
  )
  block(w, from, to, 0.86, 0.888, back, -0.01, 0.004)
  for (const [a, b] of [
    [from, from + 0.065],
    [to - 0.065, to],
  ])
    block(w, a, b, sill, head, back, face)
  const pitch = (to - from - 0.13) / panels
  for (let i = 1; i < panels; i++)
    block(
      w,
      from + 0.065 + i * pitch - 0.036,
      from + 0.065 + i * pitch + 0.036,
      1.76,
      head - 0.1,
      back,
      face - 0.008,
      0.004,
    )
  f.use('plaster', yellow)
  block(w, from + 0.04, to - 0.04, 1.75, head - 0.1, back - 0.01, face - 0.045, 0)
  for (let i = 0; i < panels; i++)
    for (const y of [1.9, 2.265]) snake(w, from + 0.065 + (i + 0.5) * pitch, y, face - 0.045)
  f.use('pane', 0xb9c4bf)
  block(w, from + 0.05, to - 0.05, sill + 0.03, rail + 0.02, back + 0.02, back + 0.026, 0)
}

// The mark of the house on every panel: one snake that bites into its own ring. Traced from
// A45652XS and the same panels in A45651S.
const ring: readonly (readonly number[])[] = [
  [0.036, 0.054, 0.0085],
  [0.022, 0.064, 0.0085],
  [0.004, 0.0665, 0.0072],
  [-0.02, 0.059, 0.006],
  [-0.044, 0.038, 0.0058],
  [-0.058, 0.008, 0.0058],
  [-0.053, -0.024, 0.0058],
  [-0.031, -0.049, 0.006],
  [0.001, -0.059, 0.0062],
  [0.034, -0.049, 0.006],
  [0.054, -0.021, 0.0056],
  [0.056, 0.012, 0.0056],
  [0.042, 0.037, 0.0056],
  [0.015, 0.05, 0.0056],
  [-0.012, 0.045, 0.0056],
  [-0.022, 0.026, 0.0056],
  [-0.01, 0.009, 0.0056],
  [0.016, -0.004, 0.0054],
  [0.031, -0.022, 0.005],
  [0.026, -0.042, 0.0044],
  [0.006, -0.054, 0.0036],
  [-0.013, -0.04, 0.0026],
  [-0.032, -0.02, 0.0012],
]
// The snake of the door panels hangs from a long tail, with one turn (A45698S).
const hanging: readonly (readonly number[])[] = [
  [-0.004, 0.142, 0.0012],
  [-0.006, 0.112, 0.003],
  [0.003, 0.084, 0.0042],
  [-0.008, 0.06, 0.0048],
  [-0.034, 0.034, 0.005],
  [-0.041, 0.004, 0.005],
  [-0.022, -0.02, 0.005],
  [0.012, -0.023, 0.005],
  [0.03, -0.002, 0.005],
  [0.022, 0.024, 0.005],
  [-0.004, 0.028, 0.0046],
  [-0.014, 0.008, 0.0042],
  [0.0, -0.02, 0.004],
  [0.006, -0.05, 0.0034],
  [-0.006, -0.076, 0.0026],
  [0.001, -0.106, 0.001],
]
function ribbon(f: Form, points: readonly (readonly number[])[], x: number, y: number, z: number) {
  const p = smooth(points, 2, true)
  const edge = (i: number, o: number): XYZ => {
    const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]]
    const w = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [
      x + p[i][0] - (o * p[i][2] * (b[1] - a[1])) / w,
      y + p[i][1] + (o * p[i][2] * (b[0] - a[0])) / w,
      z,
    ]
  }
  f.use('plaster', 0x1d1a1c)
  for (let i = 1; i < p.length; i++) f.quad(edge(i - 1, -1), edge(i, -1), edge(i, 1), edge(i - 1, 1))
}
const snake = ({ f, way }: Wall, d: number, y: number, z: number) =>
  ribbon(f, ring, way * d, y, z + 0.0015)

// The pale wall over the windows ends in teeth that hang before the posts.
function fascia(w: Wall, side: Side) {
  const { f, way } = w
  const under: P[] = [[0, heights.head]]
  side.tips.forEach((d, i) => {
    const [l, r] = i === 0 ? [0.03, 0.29] : [d - 0.115, Math.min(side.long - 0.005, d + 0.115)]
    under.push([l, heights.head], [d - 0.008, 2.245], [d + 0.008, 2.245], [r, heights.head])
  })
  f.use('stucco', cream)
  const outline: P[] = [...under, [side.long, heights.head], [side.long, 3.02], [0, 3.02]]
  f.slab(line(way, outline), -0.08, way > 0 ? 0.08 : 0.0801, [], true)
  // Behind it, down to the heads of the windows.
  block(w, 0.08, side.long, heights.head + 0.01, 3.02, -0.3, -0.081, 0)
}

const bulbs = (from: number, to: number, n: number) =>
  Array.from({ length: n }, (_, i) => from + ((i + 0.5) * (to - from)) / n)
// A pear of frosted glass on a brass collar, hanging from its middle point.
export function bulb(f: Form, x: number, y: number, z: number, tilt = 0, turn = 0) {
  f.at(
    x,
    y,
    z,
    turn,
    () => {
      f.use('metal', 0x857a62)
      f.lathe(
        0,
        0,
        [
          [0.01, 0.016],
          [-0.022, 0.016],
        ].reverse(),
        8,
      )
      f.use('glaze', 0xb9b5a9)
      f.lathe(
        0,
        0,
        [
          [-0.128, 0],
          [-0.124, 0.014],
          [-0.112, 0.028],
          [-0.092, 0.035],
          [-0.068, 0.031],
          [-0.044, 0.021],
          [-0.02, 0.014],
        ],
        10,
      )
    },
    tilt,
  )
}

// The eaves: a pale band with a wavy lower lip and a row of electric bulbs behind it.
function eaves(w: Wall, side: Side) {
  const { f, way } = w
  const { out, eave } = roof
  const lip = (from: number, to: number, first = 0) => {
    const outline: P[] = []
    const n = Math.round((to - from) / 0.04)
    for (let i = 0; i <= n; i++) {
      const d = from + ((to - from) * i) / n
      outline.push([d, eave - 0.13 + 0.013 * Math.sin((d * 2 * Math.PI) / 0.4 + first)])
    }
    outline.push([to, eave + 0.012], [from, eave + 0.012])
    f.use('stucco', cream, 1.03)
    f.slab(line(way, outline), out - 0.12, 0.12, [], true)
    f.use('stucco', cream, 0.9)
    block(w, from, to, eave - 0.1, eave - 0.06, -0.02, out - 0.1, 0)
    f.use('metal', 0x4c4a44)
    const wire: XYZ[] = bulbs(from, to, Math.round((to - from) / 0.1)).map((d, i) => [
      way * d,
      eave - 0.115 - 0.006 * (i % 2),
      out - 0.15,
    ])
    if (wire.length > 1) f.tube(wire, 0.004, 4)
  }
  if (way > 0) {
    lip(-out, gable.outer[0][0] + 0.12)
    lip(gable.outer[gable.outer.length - 1][0] - 0.12, side.long + out, 1.5)
  } else lip(-out + 0.12, side.long, 2)
  const rows: readonly (readonly [number, number, number])[] =
    way > 0
      ? [
          [-0.3, 1.72, 10],
          [4.3, 6.35, 8],
        ]
      : [[-0.1, side.long, 23]]
  for (const [a, b, n] of rows)
    for (const d of bulbs(a, b, n))
      bulb(f, way * d, eave - 0.13, out - 0.17, 0.06 * (f.random() - 0.5), 360 * f.random())
}

// The steep gable over the door: a pale band round a deep hood, a loft window with flowers,
// and bulbs all the way round.
function crown(f: Form) {
  onto(f, 1, () => {
    const { out } = roof
    const outer = smooth(gable.outer.slice(1, -1), 2, true)
    const inner = smooth(gable.inner, 2, true)
    f.use('stucco', cream, 1.02)
    const n = 110
    // Both edges are cut into as many parts, so that the band has even strips.
    const even = (points: readonly (readonly number[])[]) => {
      const run = [0]
      for (let i = 1; i < points.length; i++)
        run.push(
          run[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]),
        )
      return Array.from({ length: n + 1 }, (_, i): P => {
        const s = (i / n) * run[run.length - 1]
        let k = 1
        while (k < run.length - 1 && run[k] < s) k++
        const t = (s - run[k - 1]) / (run[k] - run[k - 1])
        return [0, 1].map(
          (m) => points[k - 1][m] + (points[k][m] - points[k - 1][m]) * t,
        ) as unknown as P
      })
    }
    const [a, b] = [even([[1.74, 2.9], [1.768, 3.0], ...outer, [4.454, 3.03], [4.44, 2.9]]), even(inner)]
    for (let i = 0; i < n; i++) {
      const [p, q, r, s] = [a[i], a[i + 1], b[i + 1], b[i]]
      // A hair before the board under the eave, which it crosses at both feet.
      const at = ([x, y]: P, z: number): XYZ => [x, y, z && z + 0.004]
      f.quad(at(s, out), at(r, out), at(q, out), at(p, out))
      // Behind its edge the tiles begin.
      f.quad(at(p, out), at(q, out), at(q, out - 0.05), at(p, out - 0.05))
      // The hood narrows a little towards the wall.
      f.paint(cream, 0.94)
      const deep = ([x, y]: P): XYZ => [x + (3.18 - x) * 0.1, y - 0.05 * Math.max(0, (y - 3) / 2), 0]
      f.quad(deep(s), deep(r), at(r, out), at(s, out))
      f.paint(cream, 1.02)
    }
    // The wall within, and the dark loft behind its window.
    f.slab(
      [...inner.map(([x, y]) => [x, Math.max(3.01, y)]), [4.05, 3.01], [1.88, 3.01]]
        .filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 1e-3)
        .slice(0, -1),
      -0.16,
      0.162,
      [
        smooth(gable.loft.slice(1, -1), 1, true).concat([
          [3.66, 3.06],
          [2.54, 3.06],
        ]),
      ],
      true,
    )
    f.use('plaster', 0x1c1a1a)
    f.slab(
      [[1.95, 3.01], ...inner.slice(2, -2), [4, 3.01]].map(([x, y]) => [x, Math.max(3.01, y - 0.06)]),
      -0.22,
      0.02,
    )
    // The trough for flowers comes to a point below.
    const { from, to, top, face, tip, out: far, side } = flowers
    f.use('stucco', cream)
    const mid = (from + to) / 2
    const [l, r] = [from + side, to - side]
    const F = (x: number, y: number, z: number): XYZ => [x, y, z]
    f.quad(F(l, face, far), F(r, face, far), F(r, top, far), F(l, top, far))
    f.quad(F(from, face, 0), F(l, face, far), F(l, top, far), F(from, top, 0))
    f.quad(F(r, face, far), F(to, face, 0), F(to, top, 0), F(r, top, far))
    f.tri(F(l, face, far), F(mid, tip, 0), F(r, face, far))
    f.tri(F(from, face, 0), F(mid, tip, 0), F(l, face, far))
    f.tri(F(r, face, far), F(mid, tip, 0), F(to, face, 0))
    f.quad(
      F(l + 0.05, top - 0.03, far - 0.05),
      F(r - 0.05, top - 0.03, far - 0.05),
      F(to - 0.05, top - 0.03, 0),
      F(from + 0.05, top - 0.03, 0),
    )
    for (const [p, q] of [
      [F(from, top, 0), F(l, top, far)],
      [F(l, top, far), F(r, top, far)],
      [F(r, top, far), F(to, top, 0)],
    ])
      f.bar([p[0], p[1] - 0.01, p[2] - 0.02], [q[0], q[1] - 0.01, q[2] - 0.02], 0.05, 0.02)
    // A ball of thick glass lies among the flowers.
    f.use('pane', 0xb9c4bd)
    const [gy, gr] = [3.627, 0.235]
    f.at(3.05, 0, 0.25, 0, () =>
      f.lathe(
        0,
        0,
        Array.from({ length: 15 }, (_, i) => {
          const t = -Math.PI / 2 + (i / 14) * Math.PI
          return [gy + gr * Math.sin(t), gr * Math.cos(t)]
        }),
        26,
      ),
    )
    f.lathe(
      3.05,
      0.25,
      [
        [3.28, 0.05],
        [3.42, 0.05],
      ],
      10,
    )
    // Bulbs stand on the inner lip and lean into the hood.
    const lip = even(inner)
    const count = 25
    for (let i = 0; i < count; i++) {
      const k = 5 + ((n - 10) * i) / (count - 1)
      const j = Math.min(n - 1, Math.floor(k)),
        t = k - j
      const [p, q] = [lip[j], lip[j + 1]]
      const [x, y] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
      const [dx, dy] = [q[0] - p[0], q[1] - p[1]],
        len = Math.hypot(dx, dy)
      // Into the opening, square to the lip.
      const [nx, ny] = [dy / len, -dx / len]
      f.at(x + 0.012 * nx, y + 0.012 * ny, out - 0.045, 0, () => bulbAt(f, nx, ny))
    }
  })
}
// A bulb that points along a direction in the plane of the wall.
function bulbAt(f: Form, nx: number, ny: number) {
  const place = (s: number, r: number, a: number): XYZ => [
    nx * s - ny * r * Math.cos(a),
    ny * s + nx * r * Math.cos(a),
    r * Math.sin(a),
  ]
  const turn = (rows: readonly P[]) => {
    const n = 12
    for (let j = 1; j < rows.length; j++)
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i / n) * 2 * Math.PI, ((i + 1) / n) * 2 * Math.PI]
        const [[s, r], [S, R]] = [rows[j - 1], rows[j]]
        f.quad(place(s, r, a), place(s, r, b), place(S, R, b), place(S, R, a))
      }
  }
  f.use('metal', 0x857a62)
  turn([
    [-0.01, 0.016],
    [0.022, 0.016],
  ])
  f.use('glaze', 0xb9b5a9)
  turn([
    [0.02, 0.014],
    [0.044, 0.021],
    [0.068, 0.031],
    [0.092, 0.035],
    [0.112, 0.028],
    [0.124, 0.014],
    [0.128, 0.001],
  ])
}

function entrance(f: Form) {
  onto(f, 1, () => {
    const { from, to, back, leaf, head } = door
    f.use('stone', 0xa9a190)
    for (const [a, b, out, high] of steps)
      f.box((a + b) / 2, -0.1, out / 2 - 0.23, b - a, high + 0.1, out + 0.46, 0.02)
    f.box((from + to) / 2, 0.2, -back / 2 - 0.15, to - from, shop.floor - 0.2, back - 0.1, 0.01)
    // The far side of the recess is a pale panel over the beam, with a dark notice on it.
    f.use('stucco', cream)
    f.box(to + 0.02, 0.8, -back / 2 - 0.02, 0.05, head - 0.78, back - 0.04, 0.004)
    f.use('oak', black)
    f.box(to + 0.03, 0.4, -back / 2 - 0.02, 0.05, 0.41, back - 0.02, 0.004)
    f.box(from - 0.02, 0.4, -back / 2 - 0.02, 0.05, head - 0.38, back - 0.02, 0.004)
    f.use('stucco', cream, 0.9)
    f.box((from + to) / 2, head - 0.005, -back / 2, to - from, 0.03, back, 0)
    f.use('plaster', 0x4c4946)
    f.box(to - 0.008, 1.86, -0.23, 0.008, 0.36, 0.23, 0.002)
    f.use('plaster', 0x5e5a55)
    for (let i = 0; i < 9; i++) f.box(to - 0.0125, 1.9 + i * 0.033, -0.23, 0.001, 0.008, 0.17)
    // Frame and both leaves, shut.
    f.use('oak', green, 0.8)
    f.box((from + to) / 2, head - 0.07, -back - 0.02, to - from, 0.07, 0.08, 0.004)
    f.at(to - leaf / 2 - 0.002, 0, -back, 0, () => panelled(f))
    f.at(from + leaf / 2 + 0.002, 0, -back, 0, () => panelled(f))
    cross(f)
  })
}
// A leaf of the door: a plain panel below, five yellow ones above it.
function panelled(f: Form) {
  const { leaf } = door
  const [low, high] = [shop.floor, door.head - 0.075]
  f.use('oak', green, 0.86)
  f.box(0, low, -0.02, leaf - 0.01, high - low, 0.03, 0.003)
  for (const s of [-1, 1]) f.box((s * (leaf - 0.14)) / 2, low, 0.004, 0.13, high - low, 0.024, 0.004)
  f.box(0, low, 0.004, leaf - 0.27, 0.09, 0.022, 0.004)
  f.box(0, low + 0.24, 0.002, leaf - 0.27, 0.05, 0.02, 0.004)
  const foot = low + 0.29,
    pitch = (high - foot) / 5
  for (let i = 0; i < 5; i++) {
    f.use('oak', green, 0.86)
    f.box(0, foot + (i + 1) * pitch - 0.075, 0.004, leaf - 0.27, 0.075, 0.022, 0.004)
    f.use('plaster', yellow, 0.86)
    f.box(0, foot + i * pitch, -0.004, leaf - 0.27, pitch - 0.07, 0.006, 0)
    ribbon(f, hanging, 0, foot + (i + 0.5) * pitch - 0.05, 0.0002)
  }
  f.use('metal', 0x8d7b50)
  f.at(-leaf / 2 + 0.06, 1.42, 0.03, 0, () =>
    f.lathe(
      0,
      0,
      [
        [-0.05, 0.008],
        [-0.03, 0.013],
        [0, 0.009],
        [0.03, 0.013],
        [0.05, 0.008],
      ],
      8,
    ),
  )
}
// The enamel sign of the first-aid post.
function cross(f: Form) {
  f.use('glaze', 0xe3dfd6)
  f.box(3.9, 1.88, -0.022, 0.2, 0.27, 0.012, 0.003)
  f.use('glaze', 0x9c2b26)
  f.box(3.9, 1.955, -0.0155, 0.034, 0.12, 0.002)
  f.box(3.9, 1.998, -0.0155, 0.1, 0.034, 0.002)
}

// Towards the clog-maker: black timber from the beam to the eaves over a pale foot (A45700S).
function back(f: Form) {
  const wide = east - west
  f.at(east, 0, north, 180, () => {
    f.use('stucco', cream, 0.9)
    f.box(wide / 2 + 0.2, -0.1, -0.12, wide - 0.4, 0.8, 0.2)
    f.use('oak', black)
    f.board([0, 1, 0], () => {
      for (let x = -0.02; x < wide; x += 0.24)
        f.box(x + 0.12, heights.beam[0], -0.06 + 0.006 * f.random(), 0.236, 2.45, 0.2, 0.006)
    })
  })
}
