import { Color } from 'three'
import type { Finish, Form, XYZ } from '../cours/form.ts'

// A wall over a curved plan with openings of any outline. It is cut into upright strips,
// so that openings, brick panels and curves all meet without gaps.
export type Gap = { from: number; to: number; foot: (x: number) => number; head: (x: number) => number }
export const gap = (from: number, to: number, foot: number, head: number): Gap => ({
  from: Math.min(from, to),
  to: Math.max(from, to),
  foot: () => foot,
  head: () => head,
})
// An opening under a low arch with rounded shoulders.
export const archedGap = (x: number, half: number, foot: number, spring: number, top: number): Gap => ({
  from: x - half,
  to: x + half,
  foot: () => foot,
  head: (at) => {
    const t = Math.min(1, Math.abs(at - x) / half)
    return spring + (top - spring) * Math.pow(Math.max(0, 1 - Math.pow(t, 3.2)), 1 / 1.7)
  },
})
export type Curve = (x: number) => number
export type Skin = {
  f: Form
  // Depth of the wall at x, and how far this skin stands out from it.
  curve: Curve
  tone: (x: number, y: number) => number
}
const colour = new Color()
const outward = (curve: Curve, x: number) => {
  const e = 0.004,
    s = (curve(x + e) - curve(x - e)) / (2 * e)
  const l = Math.hypot(1, s)
  return Math.abs(s) > 4 ? [0, 1] : [-s / l, 1 / l]
}
export const on = (curve: Curve, x: number, y: number, out: number): XYZ => {
  const [nx, nz] = outward(curve, x)
  return [x + nx * out, y, curve(x) + nz * out]
}
export function skin(
  { f, curve, tone }: Skin,
  finish: Finish,
  hex: number,
  area: Gap,
  gaps: readonly Gap[] = [],
  out = 0,
  edge = 0,
) {
  f.use(finish, hex)
  colour.set(hex)
  const stops = new Set<number>()
  const add = (x: number) => x >= area.from - 1e-9 && x <= area.to + 1e-9 && stops.add(+x.toFixed(4))
  const curved = (g: Gap) => {
    const m = (g.from + g.to) / 2
    return Math.abs(g.head(m) - g.head(g.from)) > 1e-6 || Math.abs(g.foot(m) - g.foot(g.from)) > 1e-6
  }
  for (const g of [area, ...gaps]) {
    add(g.from)
    add(g.to)
    if (curved(g)) for (let i = 1; i < 14; i++) add(g.from + ((g.to - g.from) * i) / 14)
  }
  const fixed = [...stops].sort((a, b) => a - b)
  for (let i = 1; i < fixed.length; i++) {
    const [a, b] = [fixed[i - 1], fixed[i]]
    const bent = Math.abs(curve((a + b) / 2) - (curve(a) + curve(b)) / 2) > 1e-4
    const n = Math.ceil((b - a) / (bent ? 0.13 : 0.45))
    for (let k = 1; k < n; k++) stops.add(+(a + ((b - a) * k) / n).toFixed(4))
  }
  const xs = [...stops].sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > 1e-3)
  let run = xs[0]
  const run2: number[] = xs.map(
    (x, i) => (run += i ? Math.hypot(x - xs[i - 1], curve(x) - curve(xs[i - 1])) : 0),
  )
  for (let i = 1; i < xs.length; i++) {
    const [a, b] = [xs[i - 1], xs[i]],
      mid = (a + b) / 2
    const cuts = gaps
      .filter((g) => mid > g.from && mid < g.to)
      .map((g) => [g.foot(a), g.foot(b), g.head(a), g.head(b)])
      .sort((p, q) => p[0] - q[0])
    let low = [area.foot(a), area.foot(b)]
    for (const c of [...cuts, [area.head(a), area.head(b), 0, 0]]) {
      const high = [c[0], c[1]]
      const tall = Math.max(high[0] - low[0], high[1] - low[1])
      if (tall > 1e-3) {
        const n = Math.max(1, Math.ceil(tall / 0.5))
        for (let k = 0; k < n; k++) {
          const y = (side: number, t: number) =>
            low[side] + (Math.max(low[side], high[side]) - low[side]) * t
          const [p, q, r, s] = [y(0, k / n), y(1, k / n), y(1, (k + 1) / n), y(0, (k + 1) / n)]
          const paint = (x: number, h: number): XYZ => {
            const t = tone(x, h)
            return [colour.r * t, colour.g * t, colour.b * t]
          }
          const [A, B, C, D] = [
            on(curve, a, p, out),
            on(curve, b, q, out),
            on(curve, b, r, out),
            on(curve, a, s, out),
          ]
          const [u, v] = [run2[i - 1], run2[i]]
          const [ta, tb, tc, td] = [paint(a, p), paint(b, q), paint(b, r), paint(a, s)]
          f.tri(A, B, C, undefined, [u, p, v, q, v, r], [ta, tb, tc])
          f.tri(A, C, D, undefined, [u, p, v, r, u, s], [ta, tc, td])
        }
      }
      low = [c[2], c[3]]
    }
  }
  f.use(finish, hex)
  if (edge) {
    border({ f, curve, tone }, area, out - edge, out, false)
  }
}
// The faces round an opening, from depth `far` out to `near`, seen from within it. With
// `inward` false they are the edges of a raised panel, seen from outside.
export function border(
  { f, curve }: Skin,
  g: Gap,
  far: number,
  near: number,
  inward = true,
  open = false,
) {
  const xs: number[] = []
  const wavy =
    Math.abs(g.head((g.from + g.to) / 2) - g.head(g.from)) > 1e-6 ||
    Math.abs(curve((g.from + g.to) / 2) - (curve(g.from) + curve(g.to)) / 2) > 1e-4
  const n = wavy ? 14 : 1
  for (let i = 0; i <= n; i++) xs.push(g.from + ((g.to - g.from) * i) / n)
  const line: [number, number][] = [
    ...xs.map((x): [number, number] => [x, g.foot(x)]),
    ...xs.map((x): [number, number] => [x, g.head(x)]).reverse(),
  ]
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length]
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-5) return
    if (open && i < n) return
    // The way out is taken from the middle of the edge's own wall.
    const [p, q] = inward ? [near, far] : [far, near]
    const P = on(curve, a[0], a[1], p),
      Q = on(curve, b[0], b[1], p),
      R = on(curve, b[0], b[1], q),
      S = on(curve, a[0], a[1], q)
    f.quad(P, Q, R, S)
  })
}
