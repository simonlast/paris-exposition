import type { Form, XYZ } from '../cours/form.ts'
import { paper } from '../../kit/paintings.ts'
import { group } from '../../kit/kit.ts'
import { Color, Vector3 } from 'three'
import type { P } from './alsace.ts'
import { front, high, jet, porch, shell, terrace, type Point } from './clubPlan.ts'
import { cut, worn } from './espagneTile.ts'

// The two gabled ways through beside the front. Each opens into a round room without a roof,
// lined with niches of mosaic, where a fountain by Gentil & Bourdet stands. One porch is the other
// seen in a mirror, so `s` is 1 to the right of the hall and -1 to its left. All lengths are for
// the right one. Read from A45586, A45609 and A45607S.
const { x: X, z: Z, r: R } = porch
const lime = 0xcac3b3,
  band = 0xd3cdc0
export const dado = 2.87
const wallTop = 5.25
// Place on the wall of the room, by its length from the middle of the back. The camera of
// A45586 gives an oval, longer to the back, that runs straight on to the gable.
const oval = { a: 1.94, b: 2.43 }
const turns = 512
const lengths = [0]
for (let i = 1; i <= turns; i++) {
  const t = ((i - 0.5) * Math.PI) / 2 / turns
  lengths.push(
    lengths[i - 1] + (Math.hypot(oval.a * Math.cos(t), oval.b * Math.sin(t)) * Math.PI) / 2 / turns,
  )
}
const bendAt = lengths[turns]
export function wallAt(u: number, r = R): { x: number; z: number; nx: number; nz: number } {
  const l = Math.abs(u),
    s = Math.sign(u) || 1,
    e = r - R
  // The last of the wall draws back a little to clear the arch of the gable.
  if (l >= bendAt)
    return {
      x: s * (oval.a + e + 0.15 * Math.max(0, (l - bendAt - 1.12) / 0.83) ** 1.5),
      z: l - bendAt,
      nx: -s,
      nz: 0,
    }
  let i = lengths.findIndex((v) => v > l)
  i = Math.max(1, i)
  const t = (((i - 1 + (l - lengths[i - 1]) / (lengths[i] - lengths[i - 1])) / turns) * Math.PI) / 2
  const [p, q] = [oval.b * Math.sin(t), oval.a * Math.cos(t)],
    h = Math.hypot(p, q)
  return {
    x: s * (oval.a * Math.sin(t) + (e * p) / h),
    z: -oval.b * Math.cos(t) - (e * q) / h,
    nx: (-s * p) / h,
    nz: q / h,
  }
}
const endAt = bendAt + 1.95
type Hole = {
  at: number
  half: number
  sill: number
  head: (d: number) => number
  deep: number
  way?: boolean
}
const bow = (half: number, spring: number, crown: number) => {
  const h = crown - spring,
    r = (half * half + h * h) / (2 * h)
  return (d: number) => crown - r + Math.sqrt(Math.max(0, r * r - d * d))
}
const lengthAt = (t: number) => lengths[Math.round((t / (Math.PI / 2)) * turns)]
const [from, to] = [lengthAt(0.39), lengthAt(1.42)]
const WAY = (from + to) / 2,
  WIDE = (to - from) / 2,
  LAST = bendAt + 0.56
// The two sides of the way run through the thick wall at a slant, as A45586 shows.
const passage = (() => {
  const [a, b] = [wallAt(from), wallAt(to)]
  return { x: Math.sin(0.54), z: -Math.cos(0.54), deep: 1.5, half: Math.hypot(b.x - a.x, b.z - a.z) / 2 }
})()
export const holes: Hole[] = [
  // Niche with a cut-off gable at the back, then the way to the court, then a round one.
  {
    at: -0.05,
    half: 0.49,
    sill: 0.48,
    deep: 0.45,
    head: (d) => 3.24 - 0.37 * Math.max(0, (Math.abs(d) - 0.25) / 0.24),
  },
  { at: WAY, half: WIDE, sill: 0, deep: 1.5, head: bow(WIDE, 3.21, 3.73), way: true },
  { at: LAST, half: 0.55, sill: 0.38, deep: 0.42, head: bow(0.55, 3.19, 3.43) },
  { at: -2.15, half: 0.72, sill: 0.38, deep: 0.42, head: bow(0.72, 3.0, 3.6) },
]
// Where the ways come out on the court, and their direction there.
export const waysOut = [1, -1].map((s) => {
  const w = wallAt(WAY)
  return {
    x: s * (X + w.x + passage.x * passage.deep),
    z: Z + w.z + passage.z * passage.deep,
    out: [s * passage.x, passage.z],
    half: passage.half,
  }
})
const parapet = 0.4
// Thickness of the thrown coat over the smooth one.
const coat = 0.012,
  groove = 0.013
type Emit = (kind: string, p: XYZ[], uv?: number[]) => void
// Every face of the room in turn. The caller keeps the kinds that it draws.
function room(emit: Emit) {
  const n = 132
  const stops = new Set<number>([-0.63, 0.63])
  for (let i = 0; i <= n; i++) stops.add(-endAt + (2 * endAt * i) / n)
  for (const h of holes)
    for (const d of [
      -1, -0.985, -0.95, -0.88, -0.75, -0.5, -0.2, 0, 0.2, 0.5, 0.75, 0.88, 0.95, 0.985, 1,
    ])
      stops.add(h.at + d * h.half)
  const line = [...stops].sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1] > 1e-4)
  const at = (u: number, y: number, r = R): XYZ => {
    const w = wallAt(u, r)
    return [w.x, y, w.z]
  }
  // The sides of the way run straight through the wall.
  const through = ([x, y, z]: XYZ): XYZ => [
    x + passage.x * passage.deep,
    y,
    z + passage.z * passage.deep,
  ]
  // Way along the hollow of the niche so far, so that its stones keep their size.
  let along = 0
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]],
      m = (a + b) / 2
    const h = holes.find((o) => Math.abs(m - o.at) < o.half)
    // From inside the room, a lies to the left of b.
    const strip = (kind: string, lo: [number, number], hi: [number, number], r = R) =>
      emit(
        kind,
        [at(a, lo[0], r), at(b, lo[1], r), at(b, hi[1], r), at(a, hi[0], r)],
        [a, lo[0], b, lo[1], b, hi[1], a, hi[0]],
      )
    const heads: [number, number] = h ? [h.head(a - h.at), h.head(b - h.at)] : [0, 0]
    if (h?.sill) strip('smooth', [0, 0], [h.sill, h.sill])
    const from: [number, number] = h ? heads : [0, 0]
    const cap: [number, number] = [Math.max(dado, from[0]), Math.max(dado, from[1])]
    if (cap[0] > from[0] + 1e-4 || cap[1] > from[1] + 1e-4) strip('smooth', from, cap)
    strip('palms', cap, [wallTop, wallTop], R - coat)
    // Over the smooth piers the thrown coat ends in an edge that throws a thin line of shade.
    if (cap[0] === dado && cap[1] === dado)
      emit('edge', [at(a, dado, R), at(b, dado, R), at(b, dado, R - coat), at(a, dado, R - coat)])
    if (!h) continue
    const deep = R + h.deep
    if (!h.way) {
      // Parapet of mosaic, earth behind it, then the back of the niche.
      const lip = h.sill + parapet
      strip('niche', [h.sill, h.sill], [lip - 0.03, lip - 0.03], R + 0.03)
      emit('cap', [
        at(a, h.sill, R),
        at(b, h.sill, R),
        at(b, h.sill, R + 0.031),
        at(a, h.sill, R + 0.031),
      ])
      // A pale rounded edge of small stones over it.
      const roll: P[] = [
        [0.03, -0.03],
        [0.014, -0.026],
        [0.006, -0.012],
        [0.01, 0.002],
        [0.024, 0.01],
        [0.05, 0.012],
        [0.12, 0.01],
      ]
      roll.slice(1).forEach(([e, y], k) => {
        const [q, v] = roll[k]
        emit('cap', [
          at(a, lip + v, R + q),
          at(b, lip + v, R + q),
          at(b, lip + y, R + e),
          at(a, lip + y, R + e),
        ])
      })
      emit('earth', [
        at(a, lip - 0.06, R + 0.12),
        at(b, lip - 0.06, R + 0.12),
        at(b, lip - 0.06, deep),
        at(a, lip - 0.06, deep),
      ])
      // The back is hollow, deepest in the middle.
      const hollow = (u: number) =>
        R + 0.1 + (h.deep - 0.1) * Math.sqrt(Math.max(0, 1 - ((u - h.at) / h.half) ** 2))
      const [ra, rb] = [hollow(a), hollow(b)]
      const [p, q] = [at(a, 0, ra), at(b, 0, rb)]
      if (Math.abs(a - h.at + h.half) < 1e-3) along = a
      const [s, t] = [along, (along += Math.hypot(q[0] - p[0], q[2] - p[2]))]
      emit(
        'niche',
        [at(a, lip - 0.08, ra), at(b, lip - 0.08, rb), at(b, heads[1], rb), at(a, heads[0], ra)],
        [s, lip, t, lip, t, heads[1], s, heads[0]],
      )
      emit(
        'niche',
        [at(a, heads[0], ra), at(b, heads[1], rb), at(b, heads[1], R), at(a, heads[0], R)],
        [s, heads[0], t, heads[1], t, heads[1] + rb - R, s, heads[0] + ra - R],
      )
    } else
      emit('smooth', [
        through(at(a, heads[0])),
        through(at(b, heads[1])),
        at(b, heads[1], R),
        at(a, heads[0], R),
      ])
    // A smooth raised rim that follows the head.
    rimmed(emit, (u, y, r) => at(u, y, r), [a, heads[0]], [b, heads[1]], h)
  }
  for (const h of holes)
    for (const s of [-1, 1]) {
      const u = h.at + s * h.half,
        top = h.head(h.half),
        deep = R + (h.way ? h.deep : 0.12)
      const [p, t] = [at(u, h.sill, R), at(u, top, R)]
      const [q, r] = h.way ? [through(p), through(t)] : [at(u, h.sill, deep), at(u, top, deep)]
      if (h.way) emit('smooth', s < 0 ? [p, q, r, t] : [q, p, t, r])
      // The mosaic runs on round the sides of a niche, as it does under its head.
      else
        emit(
          'niche',
          s < 0 ? [p, q, r, t] : [q, p, t, r],
          s < 0
            ? [u - 0.12, h.sill, u, h.sill, u, top, u - 0.12, top]
            : [u, h.sill, u + 0.12, h.sill, u + 0.12, top, u, top],
        )
      // The rim down the side.
      const [i, o] = [u, u + s * 0.05]
      const high = top + mitre(h)
      const face = [
        at(i, h.sill, R - 0.02),
        at(o, h.sill, R - 0.02),
        at(o, high, R - 0.02),
        at(i, top, R - 0.02),
      ]
      emit('band', s > 0 ? face : [face[1], face[0], face[3], face[2]])
      const side = [at(o, h.sill, R - 0.02), at(o, h.sill, R), at(o, high, R), at(o, high, R - 0.02)]
      emit('band', s > 0 ? side : [side[1], side[0], side[3], side[2]])
      const inner = [at(i, h.sill, R), at(i, h.sill, R - 0.02), at(i, top, R - 0.02), at(i, top, R)]
      emit('band', s > 0 ? inner : [inner[1], inner[0], inner[3], inner[2]])
      // Beside the thrown coat a dark groove runs round the rim (A45586, A45609).
      const wide = o + s * groove
      const cut = [
        at(o, dado, R - coat - 0.001),
        at(wide, dado, R - coat - 0.001),
        at(wide, top + mitre(h) * (1 + groove / 0.05), R - coat - 0.001),
        at(o, high, R - coat - 0.001),
      ]
      if (top > dado) emit('groove', s > 0 ? cut : [cut[1], cut[0], cut[3], cut[2]])
    }
}
// Slope of the head where it meets the upright, and how far above that point the outer
// edges of both bands cross.
const springing = (h: Hole) => (h.head(h.half - 0.004) - h.head(h.half)) / 0.004
const mitre = (h: Hole) => {
  const l = Math.hypot(1, springing(h))
  return 0.05 * (l - springing(h))
}
function rimmed(emit: Emit, at: (u: number, y: number, r: number) => XYZ, a: P, b: P, h: Hole) {
  const out = ([u, y]: P, wide = 0.05): P => {
    const e = 0.01,
      d = u - h.at
    if (Math.abs(d) > h.half - 1e-4) return [u + Math.sign(d) * wide, y + (mitre(h) * wide) / 0.05]
    const k =
        (h.head(Math.min(h.half, d + e)) - h.head(Math.max(-h.half, d - e))) /
        (Math.min(h.half, d + e) - Math.max(-h.half, d - e)),
      l = Math.hypot(1, k)
    return [u - (k / l) * wide, y + wide / l]
  }
  const [c, d] = [out(b), out(a)]
  const [e, g] = [out(b, 0.05 + groove), out(a, 0.05 + groove)]
  const under = R - coat - 0.001
  emit('groove', [
    at(d[0], d[1], under),
    at(c[0], c[1], under),
    at(e[0], e[1], under),
    at(g[0], g[1], under),
  ])
  emit('band', [
    at(a[0], a[1], R - 0.02),
    at(b[0], b[1], R - 0.02),
    at(c[0], c[1], R - 0.02),
    at(d[0], d[1], R - 0.02),
  ])
  emit('band', [
    at(d[0], d[1], R - 0.02),
    at(c[0], c[1], R - 0.02),
    at(c[0], c[1], R),
    at(d[0], d[1], R),
  ])
  emit('band', [
    at(a[0], a[1], R),
    at(b[0], b[1], R),
    at(b[0], b[1], R - 0.02),
    at(a[0], a[1], R - 0.02),
  ])
}

const flip = (s: number) => {
  const point = ([x, y, z]: XYZ): XYZ => [s * (X + x), y, Z + z]
  return (p: XYZ[]) => (s > 0 ? p.map(point) : p.map(point).reverse())
}
// The smooth coat of the lower wall is a little uneven, with faint runs, and splashed with dust
// from the gravel along its foot (A45586, A45609).
const levels = [0.1, 0.24, 0.5, 1, 1.7, 2.4]
const floated = new Color(lime)
function soiled(f: Form, [a, b, c, d]: XYZ[]) {
  const wave = (v: number) => Math.sin(v) * Math.sin(1.7 * v + 1.3) * Math.sin(0.43 * v + 0.6)
  const tone = ([x, y, z]: XYZ): XYZ => {
    const along = x * 2.1 + z * 2.7
    const splash = Math.exp(-y / (0.13 + 0.09 * wave(5 * along)))
    const k = 1 + 0.045 * wave(along + 1.9 * y) + 0.05 * wave(9 * along + 0.3 * y) - 0.3 * splash
    return [floated.r * k, floated.g * (k - 0.012 * splash), floated.b * (k - 0.05 * splash)]
  }
  // Cut at every height that both sides of the face pass.
  const part = (p: XYZ, q: XYZ, y: number): XYZ => {
    const t = (y - p[1]) / (q[1] - p[1])
    return [p[0] + (q[0] - p[0]) * t, y, p[2] + (q[2] - p[2]) * t]
  }
  const upright = Math.abs(a[1] - b[1]) < 1e-3 && d[1] - a[1] > 0.01 && c[1] - b[1] > 0.01
  let [l, r] = [a, b]
  const face = (p: XYZ, q: XYZ, s: XYZ, t: XYZ) => {
    f.tri(p, q, s, undefined, undefined, [tone(p), tone(q), tone(s)])
    f.tri(p, s, t, undefined, undefined, [tone(p), tone(s), tone(t)])
  }
  if (upright)
    for (const y of levels)
      if (y > a[1] + 0.02 && y < Math.min(c[1], d[1]) - 0.02) {
        const [m, n] = [part(a, d, y), part(b, c, y)]
        face(l, r, n, m)
        ;[l, r] = [m, n]
      }
  face(l, r, c, d)
}
export function roomForm(f: Form, s: number) {
  const to = flip(s)
  // The lower wall, the rims and the way through are floated smooth, only the coat above is thrown
  // (A45586, A45609).
  const stucco = {
    smooth: lime,
    band,
    edge: 0x9c968a,
    groove: 0x57524a,
    cap: 0xc7c3b9,
    earth: 0x352c22,
  } as Record<string, number>
  room((kind, p) => {
    if (!(kind in stucco)) return
    f.use(kind === 'earth' ? 'stone' : 'gypsum', stucco[kind])
    if (kind === 'smooth') return soiled(f, to(p))
    const [a, b, c, d] = to(p)
    f.quad(a, b, c, d)
  })
  const quad = (a: XYZ, b: XYZ, c: XYZ, d: XYZ) => {
    const [p, q, r, t] = to([a, b, c, d])
    f.quad(p, q, r, t)
  }
  gable(f, s)
  ring(f, quad)
  outside(f, s)
  fountain(f, s)
  plants(f, s)
}
// Front wall: the arch under its cut-off gable, the outer pier and the inner one.
function gable(f: Form, s: number) {
  const { half, spring, crown, pier } = porch
  const l = front.end - X,
    r = pier - X
  const head = bow(half, spring, crown)
  const n = 36
  f.at(s * X, 0, front.wing, 0, () => {
    const m = (line: P[]): P[] => (s > 0 ? line : [...line].reverse().map(([x, y]): P => [-x, y]))
    const arch: P[] = [
      [half, 0],
      ...Array.from({ length: n + 1 }, (_, i): P => {
        const x = half * Math.cos((i * Math.PI) / n)
        return [x, head(x)]
      }),
      [-half, 0],
    ]
    const top: P[] = [
      [-1.05, 6.95],
      [1.1, 6.95],
      [2.62, high + 0.02],
      [r, high + 0.02],
      [r, 0],
    ]
    const outline: P[] = [[l, 0], [l, high + 0.02], [-2.65, high + 0.02], ...top]
    const thick = 0.45
    f.use('stucco', lime)
    // One wall with the opening cut from below.
    const all = m([...arch, ...outline])
    f.slab(
      all.map(([x, y]) => [x, y]),
      -thick,
      thick,
      [],
      true,
    )
    // The band of the arch stands a little proud, and so does the rim of the gable.
    const wide: P[] = [
      [half + 0.2, 0],
      ...Array.from({ length: n + 1 }, (_, i): P => {
        const a = (i * Math.PI) / n,
          x = (half + 0.2) * Math.cos(a)
        return [x, bow(half + 0.2, spring, crown + 0.2)(x)]
      }),
      [-half - 0.2, 0],
    ]
    f.use('gypsum', band)
    f.slab(
      m([...wide, ...[...arch].reverse()]).map(([x, y]) => [x, y]),
      0,
      0.035,
    )
    f.use('stucco', 0xc2bbab)
    const cope = [
      [-2.65, high + 0.02],
      [-1.05, 6.95],
      [1.1, 6.95],
      [2.62, high + 0.02],
    ] as P[]
    for (let i = 0; i < 3; i++) {
      const [a, b] = [cope[i], cope[i + 1]]
      f.bar(
        [s * a[0], a[1] + 0.03, -thick / 2 + 0.02],
        [s * b[0], b[1] + 0.03, -thick / 2 + 0.02],
        thick + 0.16,
        0.1,
      )
    }
    for (const [a, b] of [
      [l, -2.6],
      [2.57, r],
    ])
      if (b > a)
        f.box((s * (a + b)) / 2, high - 0.12, -thick / 2 + 0.05, b - a + 0.12, 0.16, thick + 0.2, 0.012)
    // Skirting.
    f.use('stucco', 0xcac6ba)
    for (const [a, b] of [
      [l, -half - 0.2],
      [half + 0.2, r],
    ])
      if (b > a) f.box((s * (a + b)) / 2, 0, 0.02, b - a, 0.3, 0.05, 0.01)
  })
}
// The open crown: ribs that lean in from the wall to a ring round the sky.
export const oculus = { y: 6.05, r: 1.25 }
function ring(f: Form, quad: (a: XYZ, b: XYZ, c: XYZ, d: XYZ) => void) {
  const { y, r } = oculus,
    long = oval.b / oval.a
  const n = 72
  const p = (i: number, q: number, h: number): XYZ => {
    const a = (i * 2 * Math.PI) / n
    return [q * Math.sin(a), h, -q * long * Math.cos(a)]
  }
  f.use('stucco', 0xd4cfc4)
  const hoop = (section: P[]) => {
    for (let i = 0; i < n; i++)
      section.forEach(([q, h], k) => {
        const [Q, H] = section[(k + 1) % section.length]
        quad(p(i, q, h), p(i + 1, q, h), p(i + 1, Q, H), p(i, Q, H))
      })
  }
  // Sections run so that their faces look outwards.
  hoop([
    [r + 0.2, y - 0.12],
    [r + 0.2, y + 0.1],
    [r - 0.02, y + 0.1],
    [r - 0.02, y - 0.12],
  ])
  hoop([
    [R + 0.16, wallTop - 0.06],
    [R + 0.16, wallTop + 0.13],
    [R - 0.14, wallTop + 0.13],
    [R - 0.14, wallTop - 0.06],
  ])
  const count = 14
  for (let k = 0; k < count; k++) {
    const a = ((k + 0.5) * 2 * Math.PI) / count,
      [S, C] = [Math.sin(a), Math.cos(a)],
      w = 0.075
    const at = (q: number, h: number, e: number): XYZ => [q * S + e * C, h, long * (-q * C + e * S)]
    const [lo, hi] = [wallTop + 0.05, y - 0.04]
    const [i, o] = [
      [R - 0.06, lo],
      [r + 0.12, hi],
    ] as P[]
    const corners = (e: number, d: number) => [at(i[0], i[1] + d, e), at(o[0], o[1] + d, e)]
    const [A, B] = corners(-w, -0.06),
      [D, E] = corners(w, -0.06),
      [G, H] = corners(-w, 0.06),
      [J, K] = corners(w, 0.06)
    quad(A, B, E, D)
    quad(G, J, K, H)
    quad(A, G, H, B)
    quad(D, E, K, J)
  }
}
// What shows from the court: plain walls, and the arch of the way.
function outside(f: Form, s: number) {
  const line: Point[] = [[porch.pier, front.wing], [porch.pier, 5.15], shell[0], shell[1]]
  const wall = (p: Point, q: Point, fn: (long: number) => void) => {
    const [a, b] =
      s > 0
        ? [p, q]
        : ([
            [-q[0], q[1]],
            [-p[0], p[1]],
          ] as Point[])
    f.at(
      (a[0] + b[0]) / 2,
      0,
      (a[1] + b[1]) / 2,
      (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
      () => fn(Math.hypot(b[0] - a[0], b[1] - a[1])),
    )
  }
  line.forEach((p, i) => {
    const q = line[i + 1]
    if (!q) return
    wall(p, q, (long) => {
      const [l, r] = [-long / 2, long / 2]
      const h = holes[1]
      const c = s * 0.07
      const wide1 = passage.half + 0.01
      const way: P[] = [
        [wide1, 0],
        ...Array.from({ length: 25 }, (_, k): P => {
          const x = Math.cos((k * Math.PI) / 24)
          return [x * wide1, h.head(x * h.half)]
        }),
        [-wide1, 0],
      ].map(([x, y]): P => [x + c, y])
      const open = i === 2
      if (open) {
        f.use('stucco', 0xc7bfb0)
        f.slab(
          [...way, [l, 0], [l, high - 0.05], [r, high - 0.05], [r, 0]].map(([x, y]) => [x, y]),
          -0.12,
          0.12,
        )
        f.use('gypsum', band)
        const wide = way.map(([x, y], k): P => [
          c + (x - c) * 1.09,
          k && k < way.length - 1
            ? y + 0.1 * Math.sqrt(1 - Math.min(1, ((x - c) / 1.2) ** 2) * 0.99)
            : y,
        ])
        f.slab(
          [...wide, ...[...way].reverse()].map(([x, y]) => [x, y]),
          0,
          0.03,
        )
      } else cut(f, [l, 0, r, high - 0.05], [], 0, worn(20 + i, 0, [[l, r, high, 0.8]]), 0xd9d1c0)
      f.use('stucco', 0xc2bbab)
      f.box(0, high - 0.17, -0.12, long + 0.08, 0.17, 0.46, 0.012)
      // Foot of the wall where the ground falls away behind.
      f.use('stucco', 0xbdb7a8)
      f.box(0, -terrace, -0.06, long, terrace - 0.03, 0.12)
    })
  })
  // Roof between the round room and its square shell.
  f.use('zinc', 0x74797a)
  const m = (x: number, z: number) => [s * x, -z]
  const circle = Array.from({ length: 49 }, (_, i) => {
    const w = wallAt((i / 24 - 1) * (endAt - 0.05), R + 0.1)
    return m(X + w.x, Z + w.z)
  })
  f.at(
    0,
    high - 0.08,
    0,
    0,
    () =>
      f.slab(
        [
          m(7.6, 7.75),
          m(porch.pier - 0.1, 7.75),
          m(porch.pier - 0.1, 5.2),
          m(12.85, 4.55),
          m(10.8, 1.32),
          m(9.75, 1.35),
          m(7.6, 3.2),
        ],
        0,
        0,
        [circle],
      ),
    -Math.PI / 2,
  )
}

// Fountain: a low round basin, a pillar like a cross on plan, and a bowl like a cone.
const pillar = { out: 0.19, arm: 0.095 }
const cross: P[] = [
  [pillar.arm, pillar.out],
  [pillar.arm, pillar.arm],
  [pillar.out, pillar.arm],
  [pillar.out, -pillar.arm],
  [pillar.arm, -pillar.arm],
  [pillar.arm, -pillar.out],
  [-pillar.arm, -pillar.out],
  [-pillar.arm, -pillar.arm],
  [-pillar.out, -pillar.arm],
  [-pillar.out, pillar.arm],
  [-pillar.arm, pillar.arm],
  [-pillar.arm, pillar.out],
]
function fountain(f: Form, s: number) {
  const x = s * jet.x,
    Z = jet.z
  f.use('stone', 0xcfcabb)
  // Smooth lip of the basin, its inside, and still water.
  f.lathe(
    x,
    Z,
    [
      [0.18, 0.672],
      [0.2, 0.655],
      [0.2, 0.52],
      [0.18, 0.5],
      [0.03, 0.49],
    ],
    72,
  )
  f.lathe(
    x,
    Z,
    [
      [0.0, 0.285],
      [0.12, 0.285],
      [0.138, 0.262],
      [0.138, 0.001],
    ],
    40,
  )
  f.use('glaze', 0x27302e)
  f.lathe(
    x,
    Z,
    [
      [0.105, 0.505],
      [0.105, 0.001],
    ],
    72,
  )
  // The lip of the bowl rolls over in five rows of small gold stones, worn pale.
  const lip: P[] = [
    [0.4065, 1.318],
    [0.4135, 1.331],
    [0.4155, 1.345],
    [0.411, 1.359],
    [0.399, 1.367],
    [0.3845, 1.366],
    [0.375, 1.355],
  ]
  const teeth = 168
  lip.slice(1).forEach(([r1, y1], k) => {
    const [r, y] = lip[k]
    for (let i = 0; i < teeth; i++) {
      const [a, b] = [i + 0.5 * (k % 2), i + 0.5 * (k % 2) + 0.93].map((t) => (t * 2 * Math.PI) / teeth)
      const at = (t: number, q: number, h: number): XYZ => [x + q * Math.sin(t), h, Z + q * Math.cos(t)]
      const worn = f.random() < (k > 1 && k < 5 ? 0.45 : 0.15)
      f.use(
        'glaze',
        worn ? 0xcfc8b0 : [0xbbab7a, 0xc6b98f, 0xae9d68, 0xcbc09c][Math.floor(f.random() * 4)],
        f.vary(0.12),
      )
      f.quad(at(a, r, y), at(b, r, y), at(b, r1, y1 - 0.0008), at(a, r1, y1 - 0.0008))
    }
  })
  f.use('stone', 0x8f8b7e)
  f.lathe(
    x,
    Z,
    [
      [1.317, 0.405],
      [1.345, 0.4125],
      [1.364, 0.397],
      [1.354, 0.373],
    ],
    72,
  )
  f.use('glaze', 0x3a4442)
  f.lathe(
    x,
    Z,
    [
      [1.325, 0.36],
      [1.325, 0.001],
    ],
    48,
  )
  // Pairs of gold stones run round the basin, and one drain of dark ones breaks the row.
  const around = 2 * Math.PI * 0.673
  const square = (u: number, y: number, w: number, h: number) => {
    const at = (v: number, q: number): XYZ => [
      x + 0.6735 * Math.sin(v / 0.673),
      q,
      Z + 0.6735 * Math.cos(v / 0.673),
    ]
    f.quad(at(u, y), at(u + w, y), at(u + w, y + h), at(u, y + h))
  }
  const sets = 40
  for (let i = 0; i < sets; i++)
    for (let k = 0; k < 4; k++) {
      f.use('glaze', [0xa88f4f, 0xb59d60, 0x9b864e][Math.floor(f.random() * 3)], f.vary(0.14))
      square((i * around) / sets + (k % 2) * 0.02, 0.122 + (k > 1 ? 0.02 : 0), 0.0185, 0.0185)
    }
  f.use('glaze', 0x2b2f31)
  for (let k = 0; k < 6; k++) square(s * 0.03 - 0.06 + k * 0.02, 0.112, 0.0192, 0.036)
}

// Everything that shows a picture: carved palms, mosaics and the plants. Drawn in the frame
// of the club, over what roomForm leaves open.
export function porchPictures() {
  group(0, terrace, 0, 0, () => {
    const sheets = new Map<string, { p: number[]; uv: number[]; index: number[] }>()
    const add = (name: string, q: XYZ[], uv: number[]) => {
      const sheet = sheets.get(name) ?? { p: [], uv: [], index: [] }
      sheets.set(name, sheet)
      const n = sheet.p.length / 3
      sheet.p.push(...q.flat())
      sheet.uv.push(...uv)
      sheet.index.push(n, n + 1, n + 2, n, n + 2, n + 3)
    }
    for (const s of [1, -1]) {
      const to = flip(s)
      const put = (name: string, q: XYZ[], uv: number[]) => {
        const back = s > 0 ? uv : [uv[6], uv[7], uv[4], uv[5], uv[2], uv[3], uv[0], uv[1]]
        add(name, to(q), back)
      }
      room((kind, q, uv) => {
        // Places of the palms as A45586 shows them, see tools/club.py. The light picks out
        // the other side of each leaf from here on, so the pattern turns round.
        if (kind === 'palms')
          put(
            'club-palms',
            q,
            uv!.map((v, i) =>
              i % 2 ? (v - 5.25) / 1.44 + 4 : (0.63 + Math.abs(v - 0.63) - 0.61) / 2.6,
            ),
          )
        if (kind === 'niche')
          put(
            'club-niche',
            q,
            uv!.map((v) => v / 0.82),
          )
      })
      // Fountain, in rows of small squares.
      const k = 1 / 0.64
      const stone = (q: XYZ[], uv: number[]) =>
        put(
          'club-fountain',
          q.map(([x, y, z]): XYZ => [x + jet.x - X, y, z + jet.z - Z]),
          uv,
        )
      const turned = (r: number, y: number, r1: number, y1: number, n = 72) => {
        const run = Math.hypot(r1 - r, y1 - y),
          turn = Math.max(1, Math.round(2 * Math.PI * Math.max(r, r1) * k))
        const at = (i: number, q: number, h: number): XYZ => [
          q * Math.sin((i * 2 * Math.PI) / n),
          h,
          q * Math.cos((i * 2 * Math.PI) / n),
        ]
        for (let i = 0; i < n; i++)
          stone(
            [at(i, r, y), at(i + 1, r, y), at(i + 1, r1, y1), at(i, r1, y1)],
            [
              (i / n) * turn,
              y * k,
              ((i + 1) / n) * turn,
              y * k,
              ((i + 1) / n) * turn,
              y * k + run * k,
              (i / n) * turn,
              y * k + run * k,
            ],
          )
      }
      turned(0.672, 0, 0.672, 0.181)
      const cone: P[] = [
        [0.1, 0.8],
        [0.15, 0.87],
        [0.205, 0.945],
        [0.262, 1.035],
        [0.316, 1.13],
        [0.361, 1.223],
        [0.394, 1.295],
        [0.4065, 1.32],
      ]
      for (let i = 1; i < cone.length; i++) turned(...cone[i - 1], ...cone[i])
      const bowl: P[] = [
        [0.376, 1.356],
        [0.362, 1.325],
        [0.3, 1.28],
        [0.15, 1.25],
      ]
      for (let i = 1; i < bowl.length; i++) turned(...bowl[i - 1], ...bowl[i])
      let run = 0
      cross.forEach((p, i) => {
        const q = cross[(i + 1) % cross.length],
          l = Math.hypot(q[0] - p[0], q[1] - p[1])
        stone(
          [
            [p[0], 0.12, p[1]],
            [q[0], 0.12, q[1]],
            [q[0], 0.95, q[1]],
            [p[0], 0.95, p[1]],
          ],
          [run * k, 0.12 * k, (run + l) * k, 0.12 * k, (run + l) * k, 0.95 * k, run * k, 0.95 * k],
        )
        run += l
      })
    }
    for (const [name, tone, glaze] of [
      ['club-palms', 0x979287, false],
      ['club-niche', 0x76777d, true],
      ['club-fountain', 0x6a6d74, true],
    ] as const) {
      const { p, uv, index } = sheets.get(name)!
      paper(name, p, uv, index, { tone, glaze })
    }
  })
}
// Hydrangeas in the troughs of the niches, a climber behind them, and ivy that hangs from the crown.
const foliage = [0x33472a, 0x415834, 0x50693f, 0x2a3b24]
const ivyTones = [0x2c3b26, 0x394c2f, 0x4a5f3a, 0x243120]
function plants(f: Form, s: number) {
  const point = (u: number, y: number, r: number): XYZ => {
    const w = wallAt(u, r)
    return [s * (X + w.x), y, Z + w.z]
  }
  for (const h of holes) {
    if (h.way) continue
    const lip = h.sill + parapet,
      heads = Math.round(h.half * 19)
    const inward = (u: number) => {
      const w = wallAt(u)
      return new Vector3(s * w.nx, 0, w.nz)
    }
    const place = (u: number) => Math.max(h.at - 0.93 * h.half, Math.min(h.at + 0.93 * h.half, u))
    for (let i = 0; i < h.half * 150; i++) {
      const u = h.at + (f.random() * 2 - 1) * h.half * 0.9
      const front = f.random()
      const out = inward(u)
        .multiplyScalar(0.25 + 0.9 * front)
        .add(new Vector3(f.random() - 0.5, 0.5 + 0.5 * f.random(), f.random() - 0.5))
      broadLeaf(
        f,
        point(u, lip - 0.05 + 0.27 * f.random() - 0.08 * front, R + 0.24 - 0.28 * front),
        out,
        0.1 + 0.07 * f.random(),
      )
    }
    // Heads crowd together in threes and fours, some fallen over the edge, no two alike.
    for (let i = 0, u = h.at - 0.8 * h.half; i < heads; i++) {
      u += ((1.75 * h.half) / heads) * (0.4 + 1.2 * f.random())
      const drop = f.random()
      const high = drop < 0.3 ? -0.05 + 0.08 * f.random() : 0.08 + 0.2 * f.random()
      hydrangea(
        f,
        point(place(u), lip + high, R + (drop < 0.3 ? -0.05 : 0.02 + 0.13 * f.random())),
        0.058 + 0.045 * f.random(),
      )
    }
    // A climbing rose leans on the mosaic, thick below, with a few late pink flowers.
    const [root, tall] = [h.at + 0.12 * h.half, 0.72 + 0.2 * f.random()]
    for (let k = 0; k < 7; k++) {
      const lean = (k - 3) * 0.075 + 0.05 * (f.random() - 0.5),
        top = tall * (0.62 + 0.4 * f.random())
      const stem = (t: number): XYZ =>
        point(
          place(root + lean * t + 0.03 * Math.sin(5 * t + k)),
          lip - 0.06 + (top + 0.06) * t,
          R + 0.24 - 0.09 * t,
        )
      f.use('wood', 0x4e4a33)
      f.tube([0, 0.33, 0.66, 1].map(stem), 0.0035, 4)
      for (let i = 0; i < 62; i++) {
        const t = 0.22 + 0.8 * f.random()
        const [x, y, z] = stem(t)
        const [a, b, c] = [0, 0, 0].map(() => (f.random() - 0.5) * 0.17)
        broadLeaf(
          f,
          [x + a, y + 0.7 * b, z + c],
          inward(root).add(new Vector3(f.random() - 0.5, f.random() * 0.8, f.random() - 0.5)),
          0.036 + 0.026 * f.random(),
        )
      }
      if (k % 2 === 0)
        for (let i = 0; i < 2; i++) {
          const [x, y, z] = stem(0.55 + 0.45 * f.random())
          const out = inward(root)
          rose(
            f,
            [x + out.x * 0.07 + 0.08 * (f.random() - 0.5), y, z + out.z * 0.07],
            out,
            0.02 + 0.012 * f.random(),
          )
        }
    }
  }
  // Ivy falls from the crown in thin strands that wander, cross and thin out.
  for (const [u, w, n] of [
    [-3.1, 0.35, 3],
    [-1.9, 0.6, 6],
    [-0.95, 0.45, 5],
    [0.1, 0.5, 4],
    [0.95, 0.6, 7],
    [1.7, 0.55, 9],
    [2.5, 0.35, 4],
    [3.4, 0.6, 5],
  ])
    for (let i = 0; i < n; i++) {
      const at = u + (f.random() - 0.5) * w,
        long = 0.3 + 1.45 * f.random() ** 1.6
      const line: XYZ[] = []
      let drift = 0,
        lean = (f.random() - 0.5) * 0.5,
        y = wallTop + 0.05
      const count = Math.ceil(long / 0.045),
        clump = f.random() * 6
      for (let k = 0; k <= count; k++) {
        const t = k / count
        lean = 0.86 * lean + 0.42 * (f.random() - 0.5)
        drift += 0.045 * lean
        y -= 0.045 * (1 - 0.35 * Math.abs(lean))
        const p = point(at + drift, y, R - 0.03 - 0.035 * Math.abs(Math.sin(k * 0.31 + i)))
        line.push(p)
        const wall = wallAt(at + drift)
        const out = new Vector3(s * wall.nx, 0.1, wall.nz)
        // Leaves stand in bunches, with bare stem between.
        const full = 0.5 + 0.5 * Math.sin(k * 0.55 + clump)
        for (let m = 0; m < 4; m++)
          if (f.random() < full * (1 - 0.35 * t) + 0.08) {
            const wide = 0.05 + 0.09 * full
            ivyLeaf(
              f,
              [
                p[0] + wide * (f.random() - 0.5),
                p[1] + 0.04 * (f.random() - 0.5),
                p[2] + wide * (f.random() - 0.5),
              ],
              out,
              (0.024 + 0.03 * f.random()) * (1.2 - 0.5 * t),
            )
          }
      }
      f.use('wood', 0x3d3a28)
      f.tube(
        line.filter((_, k) => k % 2 === 0 || k === count),
        0.0022,
        3,
      )
    }
}
const up = new Vector3(0, 1, 0)
// Five pointed lobes round the stalk, hanging with the longest one down.
const lobes = [0, 1.02, -1.02, 2.05, -2.05]
function ivyLeaf(f: Form, [x, y, z]: XYZ, out: Vector3, size: number) {
  const n = new Vector3(f.random() - 0.5, f.random() * 0.9, f.random() - 0.5)
    .addScaledVector(out, 1.1)
    .normalize()
  const turn = (f.random() - 0.5) * 1.5
  const across = new Vector3().crossVectors(up, n).normalize(),
    down = new Vector3().crossVectors(across, n).normalize()
  if (down.y > 0) down.negate()
  f.use('leaf', ivyTones[Math.floor(f.random() * ivyTones.length)], 0.8 + 0.4 * f.random())
  // The blade folds a little along each vein.
  const p = (a: number, r: number, lift: number): XYZ => {
    const [c, s] = [Math.cos(a + turn) * r * size, Math.sin(a + turn) * r * size]
    return [
      x + down.x * c + across.x * s + n.x * lift * size,
      y + down.y * c + across.y * s + n.y * lift * size,
      z + down.z * c + across.z * s + n.z * lift * size,
    ]
  }
  lobes.forEach((a, i) => {
    const tip = i ? (i < 3 ? 0.92 : 0.66) : 1.15
    f.quad(p(a, 0, 0), p(a - 0.51, 0.52, 0.09), p(a, tip, -0.06), p(a + 0.51, 0.52, 0.09))
  })
}
// An oval leaf that folds along its midrib and bends down to the tip.
function broadLeaf(f: Form, [x, y, z]: XYZ, face: Vector3, size: number) {
  const n = face.normalize()
  const spin = f.random() * 6.28
  const side = new Vector3(0.31, 0.2, 0.93).cross(n).normalize().applyAxisAngle(n, spin),
    ahead = new Vector3().crossVectors(n, side)
  if (ahead.y > 0.35) {
    ahead.negate()
    side.negate()
  }
  f.use('leaf', foliage[Math.floor(f.random() * foliage.length)], 0.75 + 0.5 * f.random())
  const bend = 0.25 + 0.4 * f.random()
  const p = (t: number, w: number): XYZ => {
    const [a, b, c] = [(t - 0.4) * size, w * size, (0.28 * Math.abs(w) - bend * t * t) * size]
    return [
      x + ahead.x * a + side.x * b + n.x * c,
      y + ahead.y * a + side.y * b + n.y * c,
      z + ahead.z * a + side.z * b + n.z * c,
    ]
  }
  const rows: P[] = [
    [0, 0.03],
    [0.22, 0.27],
    [0.5, 0.36],
    [0.78, 0.23],
    [1, 0.01],
  ]
  for (let i = 1; i < rows.length; i++) {
    const [[a, v], [b, w]] = [rows[i - 1], rows[i]]
    f.quad(p(a, 0), p(a, v), p(b, w), p(b, 0))
    f.quad(p(a, -v), p(a, 0), p(b, 0), p(b, -w))
  }
}
// Loose petals in two rings, open to the front.
function rose(f: Form, [x, y, z]: XYZ, out: Vector3, r: number) {
  const first = new Vector3().crossVectors(up, out).normalize(),
    second = new Vector3().crossVectors(out, first)
  for (const [n, wide, lift] of [
    [6, 1, 0.1],
    [5, 0.62, 0.45],
  ])
    for (let i = 0; i < n; i++) {
      const a = (i * 6.283) / n + wide + 0.3 * f.random()
      const p = (b: number, q: number, h: number): XYZ => {
        const [c, d] = [Math.cos(a + b) * q * r, Math.sin(a + b) * q * r]
        return [
          x + first.x * c + second.x * d + out.x * h * r,
          y + first.y * c + second.y * d + out.y * h * r,
          z + first.z * c + second.z * d + out.z * h * r,
        ]
      }
      f.use('leaf', [0xd99bb4, 0xe3b1c4, 0xc97f9e][i % 3], 0.8 + 0.3 * f.random())
      f.quad(
        p(0, 0.05, 0),
        p(-0.55, 0.8 * wide, lift),
        p(0, 1.1 * wide, lift + 0.12),
        p(0.55, 0.8 * wide, lift),
      )
    }
}
const petals = [0xf1dce6, 0xf7edf1, 0xe9cfdf, 0xf9f4f5, 0xe2c6da]
// A round head of small flat flowers, close enough to hide the stalks between them.
export function hydrangea(f: Form, [x, y, z]: XYZ, r: number, tints = petals) {
  for (const [n, depth, dim] of [
    [60, 0.86, 0.66],
    [96, 1, 1],
  ])
    for (let i = 0; i < n; i++) {
      const t = 1 - (1.75 * (i + 0.5)) / n,
        a = i * 2.399963 + 0.5 * f.random(),
        q = Math.sqrt(1 - t * t),
        R = r * depth * (0.95 + 0.1 * f.random())
      const out = new Vector3(q * Math.cos(a), t, q * Math.sin(a))
      const c: XYZ = [x + out.x * R, y + out.y * R * 0.82, z + out.z * R]
      f.use(
        'leaf',
        tints[Math.floor(f.random() * tints.length)],
        dim * (0.74 + 0.2 * (0.5 + 0.5 * t) + 0.1 * f.random()),
      )
      const lean = out
        .clone()
        .add(new Vector3(f.random() - 0.5, f.random() - 0.5, f.random() - 0.5).multiplyScalar(0.5))
        .normalize()
      const spin = f.random() * 1.57,
        first = new Vector3(0.1, 1, 0.3).cross(lean).normalize(),
        second = lean.clone().cross(first)
      // Four petals, each a small kite round a sunken eye.
      const p = (b: number, l: number, h: number): XYZ => {
        const [m, k] = [Math.cos(b + spin) * l * r * 0.21, Math.sin(b + spin) * l * r * 0.21]
        return [
          c[0] + first.x * m + second.x * k + lean.x * h * r,
          c[1] + first.y * m + second.y * k + lean.y * h * r,
          c[2] + first.z * m + second.z * k + lean.z * h * r,
        ]
      }
      if (dim < 1) f.quad(p(0, 1, 0), p(1.57, 1, 0), p(3.14, 1, 0), p(4.71, 1, 0))
      else
        for (let k = 0; k < 4; k++)
          f.quad(
            p(0, 0, 0),
            p(k * 1.571 - 0.62, 0.8, 0.03),
            p(k * 1.571, 1.05, 0.015),
            p(k * 1.571 + 0.62, 0.8, 0.03),
          )
    }
}
