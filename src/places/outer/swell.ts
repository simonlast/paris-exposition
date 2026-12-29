import * as T from 'three'
import type { Form, XYZ } from '../cours/form.ts'

// The walls of Josef Hoffmann's Austrian pavilion. Three small fillets, then a stretch of
// plaster that swells out to a sharp joint and back, then three fillets again, up to a cornice.
// Heights come from two photographs with solved cameras, the depth from the ends of the walls,
// which show the section. See docs/places/italy-and-outer.md.
// The blog of the Museum of Applied Arts in Vienna calls the plaster pink. The tone is a guess.
export const rose = 0xf0dbce
export const low = 3.84
export const high = 5.24
// Bottom and top of each band of fillets.
const bands = [
  [0.74, 0.92],
  [2.2, 2.38],
  [3.64, 3.84],
  [5, 5.24],
] as const
const edge = 0.046

// How far the plaster stands out between two bands, by the share of the way up. Taken from the
// outline of a pillar: it bulges beside the fillets and thins towards a sharp joint half way,
// where the upper part flares out again over the lower.
const outline = [
  [0, 0.018],
  [0.025, 0.04],
  [0.07, 0.058],
  [0.12, 0.064],
  [0.17, 0.06],
  [0.23, 0.048],
  [0.32, 0.028],
  [0.41, 0.013],
  [0.47, 0.009],
  [0.5, 0.01],
  [0.5, 0.017],
  [0.53, 0.01],
  [0.58, 0.003],
  [0.65, 0],
  [0.71, 0.007],
  [0.79, 0.027],
  [0.86, 0.046],
  [0.92, 0.058],
  [0.955, 0.058],
  [0.985, 0.045],
  [1, 0.022],
] as const
type Mark = { y: number; o: number; sharp: boolean }
// The section of a wall up to its cornice. Sharp marks repeat to give a hard edge.
export function section(top: number): Mark[] {
  const list: Mark[] = [{ y: 0, o: 0, sharp: true }]
  const add = (y: number, o: number, sharp = true) => list.push({ y, o, sharp })
  for (const [i, [a, b]] of bands.entries()) {
    if (b > top + 0.001) break
    const crown = b === top
    const h = (b - a) / 3
    add(a, i ? edge * 0.6 : 0)
    for (let k = 0; k < 3; k++) {
      const [y0, y1] = [a + k * h, a + (k + 1) * h]
      const out = edge + 0.004 + (crown ? 0.02 * k : k === 1 ? 0.012 : 0)
      add(y0 + 0.004, out - 0.004)
      add(y0 + 0.01, out)
      add(y1 - 0.014, out)
      add(y1 - 0.008, out - 0.005)
      if (k < 2) {
        add(y1 - 0.006, edge * 0.55)
        add(y1 + 0.002, edge * 0.55)
      }
    }
    if (crown) {
      add(b, edge + 0.036)
      break
    }
    const next = bands[i + 1][0]
    outline.forEach(([t, o], k) => add(b + (next - b) * t, o, !k || t === 0.5 || t === 1))
  }
  return list
}
// Plate II-69 shows the hollows dusky and a dark line under every joint and between the fillets, even
// where no sun falls. How dark a mark is: by its depth, and more in the grooves and beside a band.
const dusk = [0.72, 0.6, 0.52] as const
const clean = new T.Color(rose)
function wash(cut: readonly Mark[], i: number, up: boolean): XYZ {
  const m = cut[i]
  const near = (reach: number) =>
    cut.reduce((most, k) => (Math.abs(k.y - m.y) <= reach ? Math.max(most, k.o) : most), m.o)
  const groove = Math.min(1, Math.max(0, near(0.03) - m.o) / 0.022)
  const hollow = Math.min(1, Math.max(0, near(0.42) - m.o) / 0.062)
  // Under the lip of a joint the lower part starts in shade.
  const lip = !up && m.sharp && cut[i + 1]?.y === m.y ? 0.5 : 0
  const k = Math.min(1, 0.85 * groove + 0.5 * hollow ** 1.5 + lip)
  const t = (j: 0 | 1 | 2) => 1 - k * (1 - dusk[j])
  return [clean.r * t(0), clean.g * t(1), clean.b * t(2)]
}
export type Spot = readonly [number, number]
type Step = { p: Spot; m: Spot }
// Along a line of points with the open air on the right hand, x east and z south, the way in
// which every corner of the section moves out.
function mitres(path: readonly Spot[], closed: boolean): Step[] {
  const n = path.length
  const way = (i: number): Spot => {
    const [a, b] = [path[i], path[(i + 1) % n]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
  }
  return path.map((p, i) => {
    const before = i > 0 || closed ? way((i - 1 + n) % n) : way(i)
    const after = i < n - 1 || closed ? way(i) : before
    const k = 1 + before[0] * after[0] + before[1] * after[1]
    return { p, m: [(before[0] + after[0]) / k, (before[1] + after[1]) / k] }
  })
}
export type Sweep = {
  top: number
  from?: number
  to?: number
  closed?: boolean
  // Round walls take smooth normals along the way.
  round?: boolean
  // Close the first and the last end back to this depth behind the wall.
  ends?: [number, number]
}
export function sweep(
  f: Form,
  path: readonly Spot[],
  { top, from = 0, to = top, closed, round, ends }: Sweep,
) {
  const steps = mitres(path, !!closed)
  const marks = section(top)
  const cut: Mark[] = []
  const between = (a: Mark, b: Mark, y: number): Mark => ({
    y,
    o: a.o + ((b.o - a.o) * (y - a.y)) / (b.y - a.y || 1),
    sharp: true,
  })
  marks.forEach((m, i) => {
    const a = marks[i - 1]
    if (a && a.y < from && m.y > from) cut.push(between(a, m, from))
    if (a && a.y < to && m.y > to) cut.push(between(a, m, to))
    if (m.y >= from && m.y <= to) cut.push(m)
  })
  const at = ({ p, m }: Step, { y, o }: Mark): XYZ => [p[0] + m[0] * o, y, p[1] + m[1] * o]
  // The slope of the section at a mark, for soft shading of the swelling parts.
  const lean = (i: number, up: boolean) => {
    const m = cut[i]
    const a = m.sharp && up ? m : (cut[i - 1] ?? m)
    const b = m.sharp && !up ? m : (cut[i + 1] ?? m)
    return [b.y - a.y, b.o - a.o]
  }
  const count = closed ? steps.length : steps.length - 1
  for (let i = 0; i < count; i++) {
    const [a, b] = [steps[i], steps[(i + 1) % steps.length]]
    const l = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1])
    const n: Spot = [-(b.p[1] - a.p[1]) / l, (b.p[0] - a.p[0]) / l]
    const facing = (s: Step, k: number, up: boolean) => {
      const [dy, d] = lean(k, up)
      const r = round ? s.m : n
      return new T.Vector3(r[0] * dy, -d, r[1] * dy).normalize()
    }
    for (let k = 1; k < cut.length; k++) {
      const [c0, c1] = [cut[k - 1], cut[k]]
      if (c1.y - c0.y < 1e-6 && Math.abs(c1.o - c0.o) < 1e-6) continue
      const [p, q, r, s] = [at(a, c0), at(b, c0), at(b, c1), at(a, c1)]
      const [np, nq, nr, ns] = [
        facing(a, k - 1, true),
        facing(b, k - 1, true),
        facing(b, k, false),
        facing(a, k, false),
      ]
      const [foot, head] = [wash(cut, k - 1, true), wash(cut, k, false)]
      f.tri(p, q, r, [np, nq, nr], undefined, [foot, foot, head])
      f.tri(p, r, s, [np, nr, ns], undefined, [foot, head, head])
    }
  }
  f.paint(rose)
  if (!ends || closed) return
  // The cut ends, which show the section.
  for (const [end, depth] of [
    [0, ends[0]],
    [steps.length - 1, ends[1]],
  ] as const) {
    if (!depth) continue
    const s = steps[end]
    const back: XYZ[] = cut.map(({ y }) => [s.p[0] - s.m[0] * depth, y, s.p[1] - s.m[1] * depth])
    for (let k = 1; k < cut.length; k++) {
      const [p, q] = [at(s, cut[k - 1]), at(s, cut[k])]
      if (end) f.quad(p, back[k - 1], back[k], q)
      else f.quad(back[k - 1], p, q, back[k])
    }
  }
}
export type Hole = { a: number; b: number; from: number; to: number }
// One straight wall with openings, given along it. The cheeks show the section.
export function pierced(
  f: Form,
  a: Spot,
  b: Spot,
  top: number,
  holes: Hole[],
  deep: number,
  ends: [number, number] = [0, 0],
) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  const at = (s: number): Spot => [a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l]
  let last = 0
  let cap = ends[0]
  for (const h of [...holes].sort((p, q) => p.a - q.a)) {
    if (h.a > last + 0.001) sweep(f, [at(last), at(h.a)], { top, ends: [cap, deep] })
    const span = [at(h.a), at(h.b)]
    if (h.from > 0) sweep(f, span, { top, to: h.from })
    if (h.to < top) sweep(f, span, { top, from: h.to })
    const n: Spot = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
    for (const y of [h.from, h.to]) {
      if (y <= 0 || y >= top) continue
      const [p, q] = span
      const o = 0.02
      const [p0, q0]: XYZ[] = [
        [p[0] + n[0] * o, y, p[1] + n[1] * o],
        [q[0] + n[0] * o, y, q[1] + n[1] * o],
      ]
      const [p1, q1]: XYZ[] = [
        [p[0] - n[0] * deep, y, p[1] - n[1] * deep],
        [q[0] - n[0] * deep, y, q[1] - n[1] * deep],
      ]
      if (y === h.from) f.quad(p0, q0, q1, p1)
      else f.quad(p1, q1, q0, p0)
    }
    last = h.b
    cap = deep
  }
  if (last < l - 0.001) sweep(f, [at(last), b], { top, ends: [cap, ends[1]] })
}
