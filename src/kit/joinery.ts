import * as T from 'three'
import type { Form, XYZ } from '../places/cours/form.ts'

// Wood as a joiner makes it: separate boards with worn arrises, set a hair out
// of true, each cut from its own piece of tree. Use with the 'oak' finish.
// Shapes are drawn in the frame of the form, in metres.

const up = new T.Vector3()
// One board, sawn square and then handled. `grain` is the axis it was cut
// along. `round` is the radius worn on its edges, `bow` how far it has moved.
export function plank(
  f: Form,
  [x0, x1]: number[],
  [y0, y1]: number[],
  [z0, z1]: number[],
  {
    grain = 'x' as 'x' | 'y' | 'z',
    round = 0.003,
    bow = 0.0012,
    shape = undefined as undefined | ((p: XYZ) => XYZ),
  } = {},
) {
  const mid = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]
  const half = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2]
  const r = Math.min(round, ...half.map((h) => h * 0.45))
  const along = 'xyz'.indexOf(grain)
  // Two slow bends and a twist, different in every board.
  const [a, b, c, d] = Array.from({ length: 4 }, () => 2 * f.random() - 1)
  const move = (p: number[]): XYZ => {
    const t = p[along] / Math.max(half[along], 1e-6),
      q = [...p]
    const [u, v] = [(along + 1) % 3, (along + 2) % 3]
    const slim = Math.min(1, half[along])
    q[u] += bow * slim * (a * (t * t - 0.4) + 0.5 * c * Math.sin(4.1 * t + 3 * d))
    q[v] += bow * slim * (b * (t * t - 0.4) + (d * t * p[u]) / Math.max(half[u], 1e-6))
    const at: XYZ = [q[0] + mid[0], q[1] + mid[1], q[2] + mid[2]]
    return shape ? shape(at) : at
  }
  // Stops along one axis: the worn edge, then the flat in even steps.
  const stops = (axis: number) => {
    const inner = half[axis] - r
    const n = shape || axis === along ? Math.max(1, Math.ceil((2 * inner) / (shape ? 0.04 : 0.3))) : 1
    return [
      -half[axis],
      ...Array.from({ length: n + 1 }, (_, i) => inner * ((2 * i) / n - 1)),
      half[axis],
    ]
  }
  const lists = [0, 1, 2].map(stops)
  const way: XYZ = [+(along === 0), +(along === 1), +(along === 2)]
  f.board(way, () => {
    for (let axis = 0; axis < 3; axis++)
      for (const s of [-1, 1]) {
        const [u, v] = s > 0 ? [(axis + 1) % 3, (axis + 2) % 3] : [(axis + 2) % 3, (axis + 1) % 3]
        const at = (i: number, j: number) => {
          const p = [0, 0, 0]
          p[axis] = s * half[axis]
          p[u] = lists[u][i]
          p[v] = lists[v][j]
          const core = p.map((e, k) => T.MathUtils.clamp(e, r - half[k], half[k] - r))
          const n = new T.Vector3(p[0] - core[0], p[1] - core[1], p[2] - core[2]).normalize()
          return { n, p: move([core[0] + n.x * r, core[1] + n.y * r, core[2] + n.z * r]) }
        }
        for (let i = 1; i < lists[u].length; i++)
          for (let j = 1; j < lists[v].length; j++) {
            const [p, q, t, w] = [at(i - 1, j - 1), at(i, j - 1), at(i, j), at(i - 1, j)]
            f.tri(p.p, q.p, t.p, [p.n, q.n, t.n])
            f.tri(p.p, t.p, w.p, [p.n, t.n, w.n])
          }
      }
  })
}

// A flat board with a shaped outline in x, y, its front at z + depth. The edge
// is worn round, so the outline never ends in a knife edge.
export function sawn(
  f: Form,
  outline: number[][],
  z: number,
  depth: number,
  { grain = [0, 1, 0] as XYZ, round = 0.003 } = {},
) {
  const line = outline.map(([x, y]) => new T.Vector2(x, y))
  if (T.ShapeUtils.isClockWise(line)) line.reverse()
  const n = line.length
  const out = line.map((p, i) => {
    const a = line[(i + n - 1) % n],
      b = line[(i + 1) % n]
    const u = new T.Vector2(p.y - a.y, a.x - p.x).normalize(),
      v = new T.Vector2(b.y - p.y, p.x - b.x).normalize()
    const m = u.clone().add(v).normalize()
    return { m, reach: 1 / Math.max(0.5, m.dot(u)), u, v }
  })
  const k = Math.SQRT1_2
  const inner = line.map((p, i) => p.clone().addScaledVector(out[i].m, -round * out[i].reach))
  const soft = line.map((p, i) => p.clone().addScaledVector(out[i].m, -round * (1 - k) * out[i].reach))
  f.board(grain, () => {
    const front = z + depth
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(inner, [])) {
      f.tri(
        [inner[a].x, inner[a].y, front],
        [inner[b].x, inner[b].y, front],
        [inner[c].x, inner[c].y, front],
      )
      f.tri([inner[c].x, inner[c].y, z], [inner[b].x, inner[b].y, z], [inner[a].x, inner[a].y, z])
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const edge = out[i].v
      const ring = [
        [inner, front, 0, 1],
        [soft, front - round * (1 - k), k, k],
        [line, front - round, 1, 0],
        [line, z + round, 1, 0],
        [soft, z + round * (1 - k), k, -k],
        [inner, z, 0, -1],
      ] as [T.Vector2[], number, number, number][]
      const normal = (side: number, face: number, q: { m: T.Vector2; u: T.Vector2 }) => {
        // Curves run smooth and corners stay sharp.
        const way = q.m.dot(edge) > 0.94 ? q.m : edge
        return new T.Vector3(way.x * side, way.y * side, face).normalize()
      }
      for (let m = 1; m < ring.length; m++) {
        const [P, y, s, t] = ring[m - 1],
          [Q, Y, S, C] = ring[m]
        const p: XYZ[] = [
          [P[i].x, P[i].y, y],
          [Q[i].x, Q[i].y, Y],
          [Q[j].x, Q[j].y, Y],
          [P[j].x, P[j].y, y],
        ]
        const N = [
          normal(s, t, out[i]),
          normal(S, C, out[i]),
          normal(S, C, out[j]),
          normal(s, t, out[j]),
        ]
        f.tri(p[0], p[1], p[2], [N[0], N[1], N[2]])
        f.tri(p[0], p[2], p[3], [N[0], N[2], N[3]])
      }
    }
  })
}

// An upright cut with flat facets: rings of eight points, given by half width,
// half depth and how far each corner is cut off. Listed from the foot up.
export type Ring = [y: number, w: number, d: number, cut: number]
export function whittled(f: Form, x: number, z: number, rings: Ring[], caps = true) {
  const jog = () => (f.random() - 0.5) * 0.0032
  // Hands and brooms round off the ridges first. Each becomes a narrow facet that
  // is wider in one place than in another.
  const eased = rings.flatMap((ring, k): Ring[] => {
    const [y, w, d, cut] = ring
    const [below, above] = [rings[k - 1], rings[k + 1]]
    if (!below || !above || w <= below[1] + 0.004 || w <= above[1] + 0.004) return [ring]
    const half = 0.0025 + 0.004 * f.random()
    const lost = (next: Ring) => ((w - next[1]) * half) / Math.abs(next[0] - y)
    return [
      [y - half, w - lost(below), d - lost(below), cut + 0.0015],
      [y + half, w - lost(above), d - lost(above), cut + 0.0015],
    ]
  })
  const made = eased.map(([y, w, d, cut]) =>
    (
      [
        [w, d - cut],
        [w - cut, d],
        [-w + cut, d],
        [-w, d - cut],
        [-w, -d + cut],
        [-w + cut, -d],
        [w - cut, -d],
        [w, -d + cut],
      ] as const
    ).map(([u, v]): XYZ => [x + u + jog(), y + jog(), z + v + jog()]),
  )
  f.board([0, 1, 0], () => {
    for (let k = 1; k < made.length; k++)
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8
        const [a, b, c, d] = [made[k - 1][i], made[k - 1][j], made[k][j], made[k][i]]
        // Fold along the shorter diagonal, the way a flat chisel would.
        const ac = Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])
        const bd = Math.hypot(b[0] - d[0], b[1] - d[1], b[2] - d[2])
        if (ac < bd) (f.tri(b, a, c), f.tri(a, d, c))
        else (f.tri(b, a, d), f.tri(b, d, c))
      }
    if (!caps) return
    const [low, high] = [made[0], made[made.length - 1]]
    for (let i = 1; i < 7; i++) {
      f.tri(high[0], high[i + 1], high[i])
      f.tri(low[0], low[i], low[i + 1])
    }
  })
}

// One hollow of a carved shaft: four facets that fall to a point in the middle.
// `at` maps across, up and in to the shaft. A worn band runs along the crests.
export function hollow(
  f: Form,
  [u0, u1]: number[],
  [v0, v1]: number[],
  deep: number,
  at: (u: number, v: number, w: number) => XYZ,
  worn = 0.0022,
) {
  const [cu, cv] = [
    (u0 + u1) / 2 + (f.random() - 0.5) * 0.004,
    (v0 + v1) / 2 + (f.random() - 0.5) * 0.008,
  ]
  const centre = at(cu, cv, deep * (0.9 + 0.2 * f.random()))
  const box = (e: number, w: number) => [
    at(u0 + e, v0 + e, w),
    at(u1 - e, v0 + e, w),
    at(u1 - e, v1 - e, w),
    at(u0 + e, v1 - e, w),
  ]
  const outer = box(0, 0),
    inner = box(worn, worn * 0.12)
  const flat = up
    .set(...at(cu, cv, 0))
    .sub(new T.Vector3(...centre))
    .normalize()
    .clone()
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const [a, b] = [inner[i], inner[j]]
    const e1 = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      e2 = new T.Vector3(centre[0] - a[0], centre[1] - a[1], centre[2] - a[2])
    const n = e1.cross(e2).normalize()
    f.worn(0.6, () => {
      f.tri(outer[i], outer[j], b, [flat, flat, n])
      f.tri(outer[i], b, a, [flat, n, n])
    })
    // Dirt gathers towards the point.
    const m = (p: XYZ, t: number): XYZ => [
      p[0] + (centre[0] - p[0]) * t,
      p[1] + (centre[1] - p[1]) * t,
      p[2] + (centre[2] - p[2]) * t,
    ]
    const [c, d] = [m(a, 0.8), m(b, 0.8)]
    f.tri(a, b, d)
    f.tri(a, d, c)
    f.worn(0.3, () => f.tri(c, d, centre))
  }
}

// Parquet. Points are [x, z] on the floor. Each field is a set of convex
// pieces laid with one kind of block, and every block is its own piece of oak.
type Spot = readonly [number, number]
const cross = (a: Spot, b: Spot, p: Spot) =>
  (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
const area = (p: Spot[]) =>
  p.reduce((sum, a, i) => sum + a[0] * p[(i + 1) % p.length][1] - a[1] * p[(i + 1) % p.length][0], 0) / 2
const turned = (p: Spot[]) => (area(p) < 0 ? [...p].reverse() : p)
// The part of a convex piece on the left of the line from a to b, or the right.
function part(p: Spot[], a: Spot, b: Spot, left: boolean) {
  const out: Spot[] = []
  const s = left ? 1 : -1
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length]
    const [u, v] = [s * cross(a, b, q), s * cross(a, b, r)]
    if (u >= 0) out.push(q)
    if (u * v < 0) out.push([q[0] + ((r[0] - q[0]) * u) / (u - v), q[1] + ((r[1] - q[1]) * u) / (u - v)])
  })
  return out.length > 2 && Math.abs(area(out)) > 1e-7 ? out : undefined
}
export function common(p: Spot[], shape: Spot[]) {
  let rest: Spot[] | undefined = p
  const s = turned(shape)
  for (let i = 0; rest && i < s.length; i++) rest = part(rest, s[i], s[(i + 1) % s.length], true)
  return rest
}
export function without(pieces: Spot[][], shape: Spot[]) {
  const s = turned(shape)
  return pieces.flatMap((piece) => {
    const out: Spot[][] = []
    let rest: Spot[] | undefined = piece
    for (let i = 0; rest && i < s.length; i++) {
      const cut = part(rest, s[i], s[(i + 1) % s.length], false)
      if (cut) out.push(cut)
      rest = part(rest, s[i], s[(i + 1) % s.length], true)
    }
    return rest ? out : [piece]
  })
}
export type Laying = {
  colour: number
  // Degrees from the x axis that the blocks run, their width and length.
  turn: number
  width: number
  length: number
  // Every other block turned a quarter, as a chequer of small squares.
  chequer?: boolean
}
export function parquet(
  f: Form,
  y: number,
  pieces: Spot[][],
  { colour, turn, width, length, chequer }: Laying,
  touch?: (x: number, z: number) => number,
) {
  const a = (turn * Math.PI) / 180,
    [c, s] = [Math.cos(a), Math.sin(a)]
  const all = pieces.flat().map(([x, z]) => [x * c + z * s, z * c - x * s])
  const reach = (k: number, up: number) => up * Math.max(...all.map((p) => up * p[k]))
  const [u0, u1, v0, v1] = [reach(0, -1), reach(0, 1), reach(1, -1), reach(1, 1)]
  for (let j = Math.floor(v0 / width); j * width < v1; j++) {
    const slip = chequer ? 0 : ((j * 0.38) % 1) * length
    for (let i = Math.floor((u0 - slip) / length); i * length + slip < u1; i++) {
      const [p, q] = [i * length + slip, j * width]
      const spot = (u: number, v: number): Spot => [u * c - v * s, u * s + v * c]
      const block = [spot(p, q), spot(p + length, q), spot(p + length, q + width), spot(p, q + width)]
      const cuts = pieces.map((piece) => common(block, piece)).filter((cut) => cut !== undefined)
      if (!cuts.length) continue
      const across = !!chequer && (i + j) % 2 !== 0
      f.use('oak', colour, f.vary(chequer ? 0.32 : 0.16))
      f.board(across ? [-s, 0, c] : [c, 0, s], () => {
        for (const cut of cuts) {
          // Where a corner lies within its block, for the joints. See joints().
          const uv = cut.map(([x, z]) => {
            const [u, v] = [(x * c + z * s - p) / length, (z * c - x * s - q) / width]
            return across ? [v, u] : [u, v]
          })
          for (let k = 2; k < cut.length; k++) {
            const at = [0, k, k - 1]
            f.tri(
              ...(at.map((m): XYZ => [cut[m][0], y, cut[m][1]]) as [XYZ, XYZ, XYZ]),
              undefined,
              at.flatMap((m) => [uv[m][0], 8 + uv[m][1]]),
              undefined,
              touch && at.map((m) => touch(...cut[m])),
            )
          }
        }
      })
    }
  }
}
