import type { Form, XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { crest, gutter, lining, plank, plainTiles } from './bourgeoisRoof.ts'
import { axis, behind as river, front, heights, roof, wall } from './tisserandPlan.ts'
import { deck } from './tousShell.ts'

// Two levels of roof on the weaver's house: a skirt over the ground floor on both sides of the bay,
// and the bay's own hipped roof, whose ridge runs back between the neighbours. Both plates of the
// front show them. The river side is in A45613S and A47989S.
const tile = [0xa39c90, 0xaaa396, 0x9b9489, 0xb0a99c, 0xa09a8e, 0x969085, 0xa79f92, 0xaea698]
const board = 0x4a4038
// Heights above a line of the plan that rise inwards.
type Plane = { a: P; n: P; y: number; slope: number }
const plane = (a: P, b: P, out: number, y: number, slope: number): Plane => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  // From a to b, left to right for someone outside.
  const inner: P = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]
  return { a: [a[0] - inner[0] * out, a[1] - inner[1] * out], n: inner, y, slope }
}
const rise = (p: Plane, [x, z]: P) => p.y + p.slope * ((x - p.a[0]) * p.n[0] + (z - p.a[1]) * p.n[1])
// The part of an outline where `keep` is not negative; `keep` is linear.
const clip = (line: readonly P[], keep: (p: P) => number): P[] =>
  line.flatMap((p, i) => {
    const q = line[(i + 1) % line.length]
    const [a, b] = [keep(p), keep(q)]
    const out: P[] = a >= 0 ? [p] : []
    if (a >= 0 !== b >= 0) {
      const t = a / (a - b)
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])
    }
    return out
  })
const meet = (p: Plane, q: Plane, dp = 0, dq = 0): P => {
  const [a, b, c, d] = [p.n[0], p.n[1], q.n[0], q.n[1]]
  const e = p.a[0] * a + p.a[1] * b + dp,
    g = q.a[0] * c + q.a[1] * d + dq
  const k = a * d - b * c
  return [(e * d - b * g) / k, (a * g - e * c) / k]
}
const lift = (p: Plane, v: P): XYZ => [v[0], rise(p, v), v[1]]

const back = ([x, z]: P): P => [x + 9 * axis.inward[0], z + 9 * axis.inward[1]]
const sides: Plane[] = [
  [back(front[2]), front[2]],
  [front[2], front[3]],
  [front[3], front[4]],
  [front[4], front[5]],
  [front[5], back(front[5])],
].map(([a, b]) => plane(a as P, b as P, roof.over, heights.eave, roof.bay))
const main = plane([wall.east, wall.main], [wall.west, wall.main], roof.over, heights.eave, roof.main)
export const ridgeY = heights.eave + roof.main * (roof.ridge - wall.main + roof.over)
const rear = river.eave

const boards = (f: Form, a: P, b: P, y: number, inward: P, deep: number, slope: number) => {
  // Rafters under the eave, at right angles to it, and the board that closes their ends.
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const n = Math.max(1, Math.round(long / 0.34))
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const [x, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    plank(
      f,
      [x + inward[0] * 0.05, y - 0.1 + slope * 0.05, z + inward[1] * 0.05],
      [x + inward[0] * deep, y - 0.1 + slope * deep, z + inward[1] * deep],
      0.075,
      0.055,
      board,
    )
  }
  plank(f, [a[0], y - 0.045, a[1]], [b[0], y - 0.045, b[1]], 0.075, 0.028, board)
}
function cover(f: Form, p: Plane, line: readonly P[]) {
  if (line.length < 3) return
  const points = line.map((v) => lift(p, v))
  plainTiles(f, points, tile, { wide: 0.165, show: 0.08 })
  lining(f, points, board, 0.06)
}
function bay(f: Form) {
  const e = [0, 1, 2, 3].map((i) => meet(sides[i], sides[i + 1]))
  const whole = clip([...e, back(e[3]), back(e[0])], (p) => wall.east - 0.02 - p[0])
  for (const p of sides) {
    let part: P[] = whole
    for (const q of sides) if (q !== p) part = clip(part, (v) => rise(q, v) - rise(p, v) + 1e-9)
    part = clip(part, (v) => rise(p, v) - rise(main, v))
    cover(f, p, part)
  }
  // Hips run up to the point where the ridge starts.
  const half = Math.hypot(front[5][0] - front[2][0], front[5][1] - front[2][1]) / 2 + roof.over
  const apex = meet(sides[2], sides[0], half, half)
  const y = heights.eave + roof.bay * half
  const top: XYZ = [apex[0], y, apex[1]]
  const eaveAt = (v: P): XYZ => [v[0], heights.eave + 0.02, v[1]]
  // Next to the middle face each hip first meets its neighbour, then the long slope.
  const joinE = meet3(sides[0], sides[1], sides[2])
  const joinW = meet3(sides[4], sides[3], sides[2])
  for (const [a, b] of [
    [eaveAt(e[0]), joinE],
    [eaveAt(e[1]), joinE],
    [joinE, top],
    [eaveAt(e[2]), joinW],
    [eaveAt(e[3]), joinW],
    [joinW, top],
  ] as [XYZ, XYZ][])
    crest(f, a, b, 0.08, tile)
  const long = (wall.east - apex[0]) / axis.inward[0]
  crest(f, top, [wall.east, y, apex[1] + axis.inward[1] * long], 0.085, tile)
  f.use('glaze', 0x8a7a66)
  f.lathe(
    top[0],
    top[2],
    [
      [y + 0.05, 0.07],
      [y + 0.12, 0.05],
      [y + 0.16, 0.075],
      [y + 0.24, 0.05],
      [y + 0.28, 0.01],
    ],
    12,
  )
  const ends = [back(e[0]), ...e, back(e[3])]
  sides.forEach((p, i) => {
    let [a, b] = [ends[i], ends[i + 1]]
    if (i === 0)
      a = [wall.east - 0.02, b[1] + ((wall.east - 0.02 - b[0]) * axis.inward[1]) / axis.inward[0]]
    if (i === 4) b = [a[0] + axis.inward[0] * 3.7, a[1] + axis.inward[1] * 3.7]
    boards(f, a, b, heights.eave, p.n, roof.over, roof.bay)
  })
}
const meet3 = (p: Plane, q: Plane, r: Plane): XYZ => {
  // Where three planes of the same pitch meet: equal distance from their eaves.
  let [low, high] = [0, 4]
  for (let i = 0; i < 40; i++) {
    const m = (low + high) / 2
    const v = meet(p, q, m, m)
    if (rise(r, v) > heights.eave + roof.bay * m) low = m
    else high = m
  }
  const v = meet(p, q, low, low)
  return [v[0], heights.eave + roof.bay * low, v[1]]
}
function behind(f: Form) {
  const [E, W] = [wall.east - 0.02, wall.west - 0.02]
  const eave = wall.main - roof.over
  // From the west side of the bay to the party wall. Under the bay's own roof the boards do.
  cover(f, main, [
    [-5.6, eave],
    [E, eave],
    [E, roof.ridge],
    [W, roof.ridge],
    [W, eave],
  ])
  boards(f, [-7.5, eave], [W, eave], heights.eave, [0, 1], roof.over, roof.main)
  // The river side. Its east end is raised over the room beside the town hall, and the lower eave
  // runs on in front of it.
  const { raised } = river
  const edge = (l: number, r: number, y: number, z: number, high: number, top: number) => {
    const fall = (high - y) / (z - top)
    const far: XYZ[] = [
      [r, high, top],
      [l, high, top],
      [l, y, z],
      [r, y, z],
    ]
    plainTiles(f, far, tile, { wide: 0.165, show: 0.08 })
    lining(f, far, board, 0.06)
    for (let x = l + 0.09; x < r; x += 0.17)
      plank(f, [x, y - 0.1, z - 0.02], [x, y - 0.1 + fall * 0.42, z - 0.44], 0.07, 0.05, 0x8f8271)
    plank(f, [l, y - 0.03, z - 0.01], [r, y - 0.03, z - 0.01], 0.13, 0.028, 0x7a5a42)
    f.at(0, 0, 0, 180, () => gutter(f, [-r, y, -z], [-l, y, -z], 0.065, 0x77766f))
  }
  const slope = (ridgeY - rear.y) / (rear.z - roof.ridge)
  edge(W + 0.22, raised.from, rear.y, rear.z, ridgeY, roof.ridge)
  edge(raised.from, E, rear.y, rear.z, rear.y + 0.52 * slope, rear.z - 0.52)
  edge(raised.from - 0.12, E, raised.y, raised.z, ridgeY, roof.ridge)
  const x = raised.from - 0.1
  // The upright wedge at its west end.
  f.use('plaster', 0x857b6e)
  const under = rear.z - 0.05
  f.quad(
    [x, ridgeY - 0.05, roof.ridge],
    [x, ridgeY - slope * (under - roof.ridge) - 0.05, under],
    [x, raised.y - 0.03, raised.z],
    [x, ridgeY - 0.02, roof.ridge],
  )
  plank(f, [x, raised.y, raised.z], [x, ridgeY, roof.ridge], 0.16, 0.03, 0x6a5140, 0.03)
  crest(f, [E, ridgeY, roof.ridge], [W, ridgeY, roof.ridge], 0.085, tile)
}
// The skirts: their eave follows the ground floor, their top meets the wall of the upper floor.
export const skirtTop = (heights.top - heights.low) / roof.low
function skirts(f: Form) {
  const low = (a: P, b: P) => plane(a, b, roof.out, heights.low, roof.low)
  const [p, q, r] = [low(front[0], front[1]), low(front[1], front[2]), low(front[5], front[6])]
  const s = plane([wall.east, 10.65], [wall.west, 10.65], roof.out, heights.low, roof.low)
  const E = wall.east - 0.02
  const [e1, t1] = [meet(p, q), meet(p, q, skirtTop, skirtTop)]
  // The skirt stops at the corner of the bay, a little beyond it at the eave.
  const stop = (v: Plane, corner: P, d: number, over: number): P => {
    const u: P = [v.n[1], -v.n[0]]
    const k = (corner[0] - v.a[0]) * u[0] + (corner[1] - v.a[1]) * u[1] + over
    return [v.a[0] + u[0] * k + v.n[0] * d, v.a[1] + u[1] * k + v.n[1] * d]
  }
  const e2 = stop(q, front[2], 0, 0.02)
  const t2 = stop(q, front[2], skirtTop, 0)
  cover(f, p, [[E, p.a[1]], e1, t1, [E, p.a[1] + skirtTop]])
  cover(f, q, [e1, e2, t2, t1])
  crest(f, [e1[0], heights.low + 0.02, e1[1]], [t1[0], heights.top + 0.02, t1[1]], 0.075, tile)
  boards(f, [E, p.a[1]], e1, heights.low, p.n, roof.out, roof.low)
  boards(f, e1, e2, heights.low, q.n, roof.out, roof.low)
  crest(f, [E, heights.top + 0.02, p.a[1] + skirtTop], [t1[0], heights.top + 0.02, t1[1]], 0.07, tile)
  crest(f, [t1[0], heights.top + 0.02, t1[1]], [t2[0], heights.top + 0.02, t2[1]], 0.07, tile)
  // A flat behind them, out of sight from the ground.
  f.use('zinc', 0x7f7c74)
  deck(f, [[E, p.a[1] + skirtTop], t1, t2, [E, 9.6]], heights.top - 0.12, heights.top - 0.02)

  const [e6, t6] = [meet(r, s), meet(r, s, skirtTop, skirtTop)]
  const [e5, t5] = [stop(r, front[5], 0, -0.02), stop(r, front[5], skirtTop, 0)]
  const W = wall.west - 0.02
  cover(f, r, [e5, e6, t6, t5])
  cover(f, s, [e6, [W, s.a[1]], [W, s.a[1] + skirtTop], t6])
  boards(f, e5, e6, heights.low, r.n, roof.out, roof.low)
  boards(f, e6, [W, s.a[1]], heights.low, s.n, roof.out, roof.low)
  crest(f, [t5[0], heights.top, t5[1]], [t6[0], heights.top, t6[1]], 0.06, tile)
  crest(f, [t6[0], heights.top, t6[1]], [W, heights.top, s.a[1] + skirtTop], 0.06, tile)
  f.use('zinc', 0x7f7c74)
  deck(f, [t5, t6, [W, s.a[1] + skirtTop], [W, 12], [-6, 12]], heights.top - 0.12, heights.top - 0.02)
}
export function roofs(f: Form) {
  bay(f)
  skirts(f)
  behind(f)
}
