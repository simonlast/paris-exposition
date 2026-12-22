import type { Form, XYZ } from '../cours/form.ts'
import { paper } from '../paintings.ts'
import { group } from '../kit.ts'
import { Vector3 } from 'three'
import type { P } from './alsace.ts'
import { front, high, jet, porch, shell, terrace, type Point } from './clubPlan.ts'
import { cut, worn } from './espagneTile.ts'

// The two gabled ways through beside the front. Each opens into a round room without a roof,
// lined with niches of mosaic, where a fountain by Gentil & Bourdet stands. One porch is the other
// seen in a mirror, so `s` is 1 to the right of the hall and -1 to its left. All lengths are for
// the right one. Read from A45586, A45609 and A45607S.
const { x: X, z: Z, r: R } = porch
const lime = 0xddd5c4,
  band = 0xe6e0d2
export const dado = 2.87
const wallTop = 5.25
// Place on the wall of the room, by its length from the middle of the back. The camera of
// A45586 gives an oval, longer to the back, that runs straight on to the gable.
const oval = { a: 1.94, b: 2.43 }
const turns = 512
const lengths = [0]
for (let i = 1; i <= turns; i++) {
  const t = ((i - 0.5) * Math.PI) / 2 / turns
  lengths.push(lengths[i - 1] + (Math.hypot(oval.a * Math.cos(t), oval.b * Math.sin(t)) * Math.PI) / 2 / turns)
}
const bendAt = lengths[turns]
export function wallAt(u: number, r = R): { x: number; z: number; nx: number; nz: number } {
  const l = Math.abs(u),
    s = Math.sign(u) || 1,
    e = r - R
  if (l >= bendAt) return { x: s * (oval.a + e), z: l - bendAt, nx: -s, nz: 0 }
  let i = lengths.findIndex((v) => v > l)
  i = Math.max(1, i)
  const t = (((i - 1 + (l - lengths[i - 1]) / (lengths[i] - lengths[i - 1])) / turns) * Math.PI) / 2
  const [p, q] = [oval.b * Math.sin(t), oval.a * Math.cos(t)],
    h = Math.hypot(p, q)
  return { x: s * (oval.a * Math.sin(t) + (e * p) / h), z: -oval.b * Math.cos(t) - (e * q) / h, nx: (-s * p) / h, nz: q / h }
}
const endAt = bendAt + 1.95
type Hole = { at: number; half: number; sill: number; head: (d: number) => number; deep: number; way?: boolean }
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
  { at: -0.05, half: 0.49, sill: 0.48, deep: 0.45, head: (d) => 3.24 - 0.37 * Math.max(0, (Math.abs(d) - 0.25) / 0.24) },
  { at: WAY, half: WIDE, sill: 0, deep: 1.5, head: bow(WIDE, 3.21, 3.73), way: true },
  { at: LAST, half: 0.55, sill: 0.38, deep: 0.42, head: bow(0.55, 3.19, 3.43) },
  { at: -2.15, half: 0.72, sill: 0.38, deep: 0.42, head: bow(0.72, 3.0, 3.6) },
]
const parapet = 0.4
type Emit = (kind: string, p: XYZ[], uv?: number[]) => void
// Every face of the room in turn. The caller keeps the kinds that it draws.
function room(emit: Emit) {
  const n = 132
  const stops = new Set<number>()
  for (let i = 0; i <= n; i++) stops.add(-endAt + (2 * endAt * i) / n)
  for (const h of holes)
    for (const d of [-1, -0.75, -0.5, -0.41, -0.2, 0, 0.2, 0.41, 0.5, 0.75, 1]) stops.add(h.at + d * h.half)
  const line = [...stops].sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1] > 1e-4)
  const at = (u: number, y: number, r = R): XYZ => {
    const w = wallAt(u, r)
    return [w.x, y, w.z]
  }
  // The sides of the way run straight through the wall.
  const through = ([x, y, z]: XYZ): XYZ => [x + passage.x * passage.deep, y, z + passage.z * passage.deep]
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]],
      m = (a + b) / 2
    const h = holes.find((o) => Math.abs(m - o.at) < o.half)
    // From inside the room, a lies to the left of b.
    const strip = (kind: string, lo: [number, number], hi: [number, number], r = R) =>
      emit(kind, [at(a, lo[0], r), at(b, lo[1], r), at(b, hi[1], r), at(a, hi[0], r)], [a, lo[0], b, lo[1], b, hi[1], a, hi[0]])
    const heads: [number, number] = h ? [h.head(a - h.at), h.head(b - h.at)] : [0, 0]
    if (h?.sill) strip('smooth', [0, 0], [h.sill, h.sill])
    const from: [number, number] = h ? heads : [0, 0]
    const cap: [number, number] = [Math.max(dado, from[0]), Math.max(dado, from[1])]
    if (cap[0] > from[0] + 1e-4 || cap[1] > from[1] + 1e-4) strip('smooth', from, cap)
    strip('palms', cap, [wallTop, wallTop])
    if (!h) continue
    const deep = R + h.deep
    if (!h.way) {
      // Parapet of mosaic, earth behind it, then the back of the niche.
      const lip = h.sill + parapet
      strip('niche', [h.sill, h.sill], [lip, lip], R + 0.03)
      emit('cap', [at(a, h.sill, R), at(b, h.sill, R), at(b, h.sill, R + 0.031), at(a, h.sill, R + 0.031)])
      emit('cap', [at(a, lip, R + 0.03), at(b, lip, R + 0.03), at(b, lip, R + 0.12), at(a, lip, R + 0.12)])
      emit('earth', [at(a, lip - 0.06, R + 0.12), at(b, lip - 0.06, R + 0.12), at(b, lip - 0.06, deep), at(a, lip - 0.06, deep)])
      // The back is hollow, deepest in the middle.
      const hollow = (u: number) => R + 0.1 + (h.deep - 0.1) * Math.sqrt(Math.max(0, 1 - ((u - h.at) / h.half) ** 2))
      const [ra, rb] = [hollow(a), hollow(b)]
      emit('niche', [at(a, lip - 0.08, ra), at(b, lip - 0.08, rb), at(b, heads[1], rb), at(a, heads[0], ra)], [a, lip, b, lip, b, heads[1], a, heads[0]])
      emit('niche', [at(a, heads[0], ra), at(b, heads[1], rb), at(b, heads[1], R), at(a, heads[0], R)], [a, ra, b, rb, b, R, a, R])
    } else emit('smooth', [through(at(a, heads[0])), through(at(b, heads[1])), at(b, heads[1], R), at(a, heads[0], R)])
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
      emit('smooth', s < 0 ? [p, q, r, t] : [q, p, t, r])
      // The rim down the side.
      const [i, o] = [u, u + s * 0.05]
      const face = [at(i, h.sill, R - 0.02), at(o, h.sill, R - 0.02), at(o, top, R - 0.02), at(i, top, R - 0.02)]
      emit('band', s > 0 ? face : [face[1], face[0], face[3], face[2]])
      const side = [at(o, h.sill, R - 0.02), at(o, h.sill, R), at(o, top, R), at(o, top, R - 0.02)]
      emit('band', s > 0 ? side : [side[1], side[0], side[3], side[2]])
    }
}
function rimmed(emit: Emit, at: (u: number, y: number, r: number) => XYZ, a: P, b: P, h: Hole) {
  const out = ([u, y]: P): P => {
    const e = 0.01,
      d = u - h.at,
      k = (h.head(Math.min(h.half, d + e)) - h.head(Math.max(-h.half, d - e))) / (Math.min(h.half, d + e) - Math.max(-h.half, d - e)),
      l = Math.hypot(1, k)
    return [u - (k / l) * 0.05, y + 0.05 / l]
  }
  const [c, d] = [out(b), out(a)]
  emit('band', [at(a[0], a[1], R - 0.02), at(b[0], b[1], R - 0.02), at(c[0], c[1], R - 0.02), at(d[0], d[1], R - 0.02)])
  emit('band', [at(d[0], d[1], R - 0.02), at(c[0], c[1], R - 0.02), at(c[0], c[1], R), at(d[0], d[1], R)])
  emit('band', [at(a[0], a[1], R), at(b[0], b[1], R), at(b[0], b[1], R - 0.02), at(a[0], a[1], R - 0.02)])
}

const flip = (s: number) => {
  const point = ([x, y, z]: XYZ): XYZ => [s * (X + x), y, Z + z]
  return (p: XYZ[]) => (s > 0 ? p.map(point) : p.map(point).reverse())
}
export function roomForm(f: Form, s: number) {
  const to = flip(s)
  const stucco = { smooth: lime, band, cap: 0xd9d5ca, earth: 0x352c22 } as Record<string, number>
  room((kind, p) => {
    if (!(kind in stucco)) return
    f.use(kind === 'earth' ? 'stone' : 'stucco', stucco[kind])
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
    const arch: P[] = [[half, 0], ...Array.from({ length: n + 1 }, (_, i): P => {
      const x = half * Math.cos((i * Math.PI) / n)
      return [x, head(x)]
    }), [-half, 0]]
    const top: P[] = [[-1.05, 6.95], [1.1, 6.95], [2.62, high + 0.02], [r, high + 0.02], [r, 0]]
    const outline: P[] = [[l, 0], [l, high + 0.02], [-2.65, high + 0.02], ...top]
    const thick = 0.45
    f.use('stucco', lime)
    // One wall with the opening cut from below.
    const all = m([...arch, ...outline])
    f.slab(all.map(([x, y]) => [x, y]), -thick, thick, [], true)
    // The band of the arch stands a little proud, and so does the rim of the gable.
    const wide: P[] = [[half + 0.2, 0], ...Array.from({ length: n + 1 }, (_, i): P => {
      const a = (i * Math.PI) / n,
        x = (half + 0.2) * Math.cos(a)
      return [x, bow(half + 0.2, spring, crown + 0.2)(x)]
    }), [-half - 0.2, 0]]
    f.use('stucco', band)
    f.slab(m([...wide, ...[...arch].reverse()]).map(([x, y]) => [x, y]), 0, 0.035)
    f.use('stucco', 0xd4ccbb)
    const cope = [[-2.65, high + 0.02], [-1.05, 6.95], [1.1, 6.95], [2.62, high + 0.02]] as P[]
    for (let i = 0; i < 3; i++) {
      const [a, b] = [cope[i], cope[i + 1]]
      f.bar([s * a[0], a[1] + 0.03, -thick / 2 + 0.02], [s * b[0], b[1] + 0.03, -thick / 2 + 0.02], thick + 0.16, 0.1)
    }
    for (const [a, b] of [[l, -2.6], [2.57, r]]) if (b > a) f.box((s * (a + b)) / 2, high - 0.12, -thick / 2 + 0.05, b - a + 0.12, 0.16, thick + 0.2, 0.012)
    // Skirting.
    f.use('stucco', 0xddd8cb)
    for (const [a, b] of [[l, -half - 0.2], [half + 0.2, r]]) if (b > a) f.box((s * (a + b)) / 2, 0, 0.02, b - a, 0.3, 0.05, 0.01)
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
  f.use('stucco', 0xe7e2d6)
  const hoop = (section: P[]) => {
    for (let i = 0; i < n; i++)
      section.forEach(([q, h], k) => {
        const [Q, H] = section[(k + 1) % section.length]
        quad(p(i, q, h), p(i + 1, q, h), p(i + 1, Q, H), p(i, Q, H))
      })
  }
  // Sections run so that their faces look outwards.
  hoop([[r + 0.2, y - 0.12], [r + 0.2, y + 0.1], [r - 0.02, y + 0.1], [r - 0.02, y - 0.12]])
  hoop([[R + 0.16, wallTop - 0.02], [R + 0.16, wallTop + 0.13], [R - 0.14, wallTop + 0.13], [R - 0.14, wallTop - 0.02]])
  const count = 14
  for (let k = 0; k < count; k++) {
    const a = ((k + 0.5) * 2 * Math.PI) / count,
      [S, C] = [Math.sin(a), Math.cos(a)],
      w = 0.075
    const at = (q: number, h: number, e: number): XYZ => [q * S + e * C, h, long * (-q * C + e * S)]
    const [lo, hi] = [wallTop + 0.05, y - 0.04]
    const [i, o] = [[R - 0.06, lo], [r + 0.12, hi]] as P[]
    const corners = (e: number, d: number) => [at(i[0], i[1] + d, e), at(o[0], o[1] + d, e)]
    const [A, B] = corners(-w, -0.06), [D, E] = corners(w, -0.06), [G, H] = corners(-w, 0.06), [J, K] = corners(w, 0.06)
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
    const [a, b] = s > 0 ? [p, q] : ([[-q[0], q[1]], [-p[0], p[1]]] as Point[])
    f.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, () => fn(Math.hypot(b[0] - a[0], b[1] - a[1])))
  }
  line.forEach((p, i) => {
    const q = line[i + 1]
    if (!q) return
    wall(p, q, (long) => {
      const [l, r] = [-long / 2, long / 2]
      const h = holes[1]
      const c = s * 0.07
      const wide1 = passage.half + 0.01
      const way: P[] = [[wide1, 0], ...Array.from({ length: 25 }, (_, k): P => {
        const x = Math.cos((k * Math.PI) / 24)
        return [x * wide1, h.head(x * h.half)]
      }), [-wide1, 0]].map(([x, y]): P => [x + c, y])
      const open = i === 2
      if (open) {
        f.use('stucco', 0xd9d1c0)
        f.slab([...way, [l, 0], [l, high - 0.05], [r, high - 0.05], [r, 0]].map(([x, y]) => [x, y]), -0.12, 0.12)
        f.use('stucco', band)
        const wide = way.map(([x, y], k): P => [c + (x - c) * 1.09, k && k < way.length - 1 ? y + 0.1 * Math.sqrt(1 - Math.min(1, ((x - c) / 1.2) ** 2) * 0.99) : y])
        f.slab([...wide, ...[...way].reverse()].map(([x, y]) => [x, y]), 0, 0.03)
      } else cut(f, [l, 0, r, high - 0.05], [], 0, worn(20 + i, 0, [[l, r, high, 0.8]]), 0xd9d1c0)
      f.use('stucco', 0xd4ccbb)
      f.box(0, high - 0.17, -0.12, long + 0.08, 0.17, 0.46, 0.012)
      // Foot of the wall where the ground falls away behind.
      f.use('stucco', 0xcfc8b8)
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
  f.at(0, high - 0.08, 0, 0, () => f.slab([m(7.6, 7.75), m(porch.pier - 0.1, 7.75), m(porch.pier - 0.1, 5.2), m(12.85, 4.55), m(10.8, 1.32), m(9.75, 1.35), m(7.6, 3.2)], 0, 0, [circle]), -Math.PI / 2)
}

// Fountain: a low round basin, a pillar like a cross on plan, and a bowl like a cone.
const pillar = { out: 0.19, arm: 0.095 }
const cross: P[] = [
  [pillar.arm, pillar.out], [pillar.arm, pillar.arm], [pillar.out, pillar.arm], [pillar.out, -pillar.arm], [pillar.arm, -pillar.arm], [pillar.arm, -pillar.out],
  [-pillar.arm, -pillar.out], [-pillar.arm, -pillar.arm], [-pillar.out, -pillar.arm], [-pillar.out, pillar.arm], [-pillar.arm, pillar.arm], [-pillar.arm, pillar.out],
]
function fountain(f: Form, s: number) {
  const x = s * jet.x,
    Z = jet.z
  f.use('stone', 0xcfcabb)
  // Smooth lip of the basin, its inside, and still water.
  f.lathe(x, Z, [[0.18, 0.672], [0.2, 0.655], [0.2, 0.52], [0.18, 0.5], [0.03, 0.49]], 72)
  f.lathe(x, Z, [[0.0, 0.285], [0.12, 0.285], [0.138, 0.262], [0.138, 0.001]], 40)
  f.use('glaze', 0x27302e)
  f.lathe(x, Z, [[0.105, 0.505], [0.105, 0.001]], 72)
  // Gold rim of the bowl, worn pale, and the shallow dish of water in it.
  f.use('glaze', 0xb7a878)
  const teeth = 96
  for (let i = 0; i < teeth; i++) {
    const [a, b] = [i, i + 0.93].map((k) => (k * 2 * Math.PI) / teeth)
    const at = (t: number, r: number, y: number): XYZ => [x + r * Math.sin(t), y, Z + r * Math.cos(t)]
    f.use('glaze', [0xb9aa7c, 0xc6bb95, 0xa89562, 0xd0c8ac][Math.floor(f.random() * 4)], f.vary(0.1))
    f.quad(at(a, 0.408, 1.335), at(b, 0.408, 1.335), at(b, 0.412, 1.36), at(a, 0.412, 1.36))
    f.quad(at(a, 0.412, 1.36), at(b, 0.412, 1.36), at(b, 0.375, 1.368), at(a, 0.375, 1.368))
  }
  f.use('stone', 0x8f8b7e)
  f.lathe(x, Z, [[1.367, 0.377], [1.31, 0.35], [1.29, 0.001]], 48)
  f.use('glaze', 0x3a4442)
  f.lathe(x, Z, [[1.34, 0.365], [1.34, 0.001]], 48)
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
        // One leaf stands right over the middle of the niche with the cut-off gable.
        if (kind === 'palms') put('club-palms', q, uv!.map((v, i) => (i % 2 ? (v - 4.64) / 0.657 + 2.358 : (v + 0.05) / 0.705 + 0.25)))
        if (kind === 'niche') put('club-niche', q, uv!.map((v) => v / 0.82))
      })
      // Fountain, in rows of small squares.
      const k = 1 / 0.64
      const stone = (q: XYZ[], uv: number[]) => put('club-fountain', q.map(([x, y, z]): XYZ => [x + jet.x - X, y, z + jet.z - Z]), uv)
      const turned = (r: number, y: number, r1: number, y1: number, n = 72) => {
        const run = Math.hypot(r1 - r, y1 - y),
          turn = Math.max(1, Math.round(2 * Math.PI * Math.max(r, r1) * k))
        const at = (i: number, q: number, h: number): XYZ => [q * Math.sin((i * 2 * Math.PI) / n), h, q * Math.cos((i * 2 * Math.PI) / n)]
        for (let i = 0; i < n; i++)
          stone([at(i, r, y), at(i + 1, r, y), at(i + 1, r1, y1), at(i, r1, y1)], [(i / n) * turn, y * k, ((i + 1) / n) * turn, y * k, ((i + 1) / n) * turn, y * k + run * k, (i / n) * turn, y * k + run * k])
      }
      turned(0.672, 0, 0.672, 0.181)
      const cone: P[] = [[0.185, 0.9], [0.225, 0.96], [0.29, 1.08], [0.342, 1.19], [0.384, 1.285], [0.408, 1.336]]
      for (let i = 1; i < cone.length; i++) turned(...cone[i - 1], ...cone[i])
      let run = 0
      cross.forEach((p, i) => {
        const q = cross[(i + 1) % cross.length],
          l = Math.hypot(q[0] - p[0], q[1] - p[1])
        stone([[p[0], 0.12, p[1]], [q[0], 0.12, q[1]], [q[0], 0.97, q[1]], [p[0], 0.97, p[1]]], [run * k, 0.12 * k, (run + l) * k, 0.12 * k, (run + l) * k, 0.97 * k, run * k, 0.97 * k])
        run += l
      })
    }
    for (const [name, tone, glaze] of [['club-palms', 0xa19c93, false], ['club-niche', 0x717275, true], ['club-fountain', 0x62646a, true]] as const) {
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
    for (let i = 0; i < h.half * 420; i++) {
      const u = h.at + (f.random() * 2 - 1) * h.half * 0.88,
        r = R + 0.02 + 0.26 * f.random()
      const out = inward(u).multiplyScalar(0.6).add(up)
      f.leaf(point(u, lip - 0.06 + 0.26 * f.random(), r), out, 0.085 + 0.05 * f.random(), foliage)
    }
    for (let i = 0; i < heads; i++) {
      const u = h.at + (((i + 0.5) / heads) * 2 - 1) * h.half * 0.84,
        low = i % 3 === 0
      hydrangea(f, point(u, lip + (low ? 0.05 : 0.17 + 0.12 * f.random()), R + (low ? -0.03 : 0.06 + 0.1 * f.random())), 0.082 + 0.022 * f.random())
    }
    // One rose bush leans on the mosaic.
    const [root, tall] = [h.at + 0.12 * h.half, 0.75 + 0.2 * f.random()]
    for (let k = 0; k < 4; k++) {
      const lean = (k - 1.5) * 0.12
      f.use('wood', 0x4e4a33)
      f.tube([point(root, lip - 0.06, R + 0.22), point(root + lean * 0.5, lip + tall * 0.5, R + 0.2), point(root + lean, lip + tall * (0.8 + 0.06 * k), R + 0.24)], 0.004, 4)
      for (let i = 0; i < 70; i++) {
        const t = 0.2 + 0.8 * f.random()
        const u = root + lean * t + 0.16 * (f.random() - 0.5)
        f.leaf(point(u, lip + tall * t * 0.86 + 0.05 * f.random(), R + 0.14 + 0.1 * f.random()), inward(u), 0.05, foliage)
      }
    }
  }
  for (const [u, w, n] of [[-3.1, 0.3, 4], [-1.9, 0.5, 8], [-0.95, 0.35, 7], [0.1, 0.4, 5], [0.95, 0.5, 9], [1.7, 0.45, 12], [2.5, 0.3, 6], [3.4, 0.5, 6]])
    for (let i = 0; i < n; i++) {
      const at = u + (f.random() - 0.5) * w,
        long = 0.35 + 1.25 * f.random() ** 1.5
      const line: XYZ[] = []
      let drift = 0
      const count = Math.ceil(long / 0.06)
      for (let k = 0; k <= count; k++) {
        const y = wallTop + 0.05 - (long * k) / count
        drift += 0.025 * (f.random() - 0.5)
        const p = point(at + drift, y, R - 0.05 - 0.03 * Math.sin(k * 0.7 + i))
        line.push(p)
        const out = new Vector3(s * wallAt(at).nx, 0.1, wallAt(at).nz)
        for (let m = 0; m < 3; m++)
          if (f.random() < 0.9) ivyLeaf(f, [p[0] + 0.09 * (f.random() - 0.5), p[1] + 0.03 * f.random(), p[2] + 0.09 * (f.random() - 0.5)], out, (0.034 + 0.02 * f.random()) * (1.2 - (0.55 * k) / count))
      }
      f.use('wood', 0x3d3a28)
      f.tube(line.filter((_, k) => k % 3 === 0 || k === count), 0.0025, 3)
    }
}
const up = new Vector3(0, 1, 0)
// Five pointed lobes round the stalk, hanging with the longest one down.
const lobes = [0, 1.02, -1.02, 2.05, -2.05]
function ivyLeaf(f: Form, [x, y, z]: XYZ, out: Vector3, size: number) {
  const n = new Vector3(f.random() - 0.5, f.random() * 0.9, f.random() - 0.5).addScaledVector(out, 1.1).normalize()
  const turn = (f.random() - 0.5) * 1.5
  const across = new Vector3().crossVectors(up, n).normalize(),
    down = new Vector3().crossVectors(across, n).normalize()
  if (down.y > 0) down.negate()
  f.use('leaf', ivyTones[Math.floor(f.random() * ivyTones.length)], 0.8 + 0.4 * f.random())
  // The blade folds a little along each vein.
  const p = (a: number, r: number, lift: number): XYZ => {
    const [c, s] = [Math.cos(a + turn) * r * size, Math.sin(a + turn) * r * size]
    return [x + down.x * c + across.x * s + n.x * lift * size, y + down.y * c + across.y * s + n.y * lift * size, z + down.z * c + across.z * s + n.z * lift * size]
  }
  lobes.forEach((a, i) => {
    const tip = i ? (i < 3 ? 0.92 : 0.66) : 1.15
    f.quad(p(a, 0, 0), p(a - 0.51, 0.52, 0.09), p(a, tip, -0.06), p(a + 0.51, 0.52, 0.09))
  })
}
const petals = [0xf1dce6, 0xf7edf1, 0xe9cfdf, 0xf9f4f5, 0xe2c6da]
// A round head of small flat flowers, close enough to hide the stalks between them.
function hydrangea(f: Form, [x, y, z]: XYZ, r: number) {
  for (const [n, depth, dim] of [[60, 0.86, 0.66], [96, 1, 1]])
    for (let i = 0; i < n; i++) {
      const t = 1 - (1.75 * (i + 0.5)) / n,
        a = i * 2.399963 + 0.5 * f.random(),
        q = Math.sqrt(1 - t * t),
        R = r * depth * (0.95 + 0.1 * f.random())
      const out = new Vector3(q * Math.cos(a), t, q * Math.sin(a))
      const c: XYZ = [x + out.x * R, y + out.y * R * 0.82, z + out.z * R]
      f.use('leaf', petals[Math.floor(f.random() * petals.length)], dim * (0.74 + 0.2 * (0.5 + 0.5 * t) + 0.1 * f.random()))
      const lean = out.clone().add(new Vector3(f.random() - 0.5, f.random() - 0.5, f.random() - 0.5).multiplyScalar(0.5)).normalize()
      const spin = f.random() * 1.57,
        first = new Vector3(0.1, 1, 0.3).cross(lean).normalize(),
        second = lean.clone().cross(first)
      // Four petals, each a small kite round a sunken eye.
      const p = (b: number, l: number, h: number): XYZ => {
        const [m, k] = [Math.cos(b + spin) * l * r * 0.21, Math.sin(b + spin) * l * r * 0.21]
        return [c[0] + first.x * m + second.x * k + lean.x * h * r, c[1] + first.y * m + second.y * k + lean.y * h * r, c[2] + first.z * m + second.z * k + lean.z * h * r]
      }
      if (dim < 1) f.quad(p(0, 1, 0), p(1.57, 1, 0), p(3.14, 1, 0), p(4.71, 1, 0))
      else for (let k = 0; k < 4; k++) f.quad(p(0, 0, 0), p(k * 1.571 - 0.62, 0.8, 0.03), p(k * 1.571, 1.05, 0.015), p(k * 1.571 + 0.62, 0.8, 0.03))
    }
}
