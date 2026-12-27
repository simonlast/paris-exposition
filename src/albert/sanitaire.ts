import { Form, letters, type XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { heights, ring, walls } from './sanitairePlan.ts'
import { deck } from './tousShell.ts'

// The washrooms of the French village: a low house in cream stucco with cut corners, a flared
// foot, a wide eave on a hollow, two tiers over it and an urn (A47999, A45619S). No picture shows
// the rooms, so its doors are shut.
const cream = 0xcfc3a8
const pale = 0xd9d2c1
const dark = 0x23211f
const { west, east, north, south, cant } = walls

// The skin between two outlines at two heights.
function loft(f: Form, a: readonly P[], y0: number, b: readonly P[], y1: number, from = 0) {
  for (let i = from; i < a.length; i++) {
    const j = (i + 1) % a.length
    f.quad(
      [a[i][0], y0, a[i][1]],
      [a[j][0], y0, a[j][1]],
      [b[j][0], y1, b[j][1]],
      [b[i][0], y1, b[i][1]],
    )
  }
}
export function sanitaire() {
  const f = new Form(1231)
  f.use('stone', 0xa59f92)
  deck(f, ring(0.4, 0.7), 0, heights.step)
  f.use('stucco', cream)
  // The foot spreads in a hollow curve.
  const foot = Array.from({ length: 6 }, (_, i) => {
    const t = i / 5
    return [heights.step + (heights.flare - heights.step) * t, 0.15 * (1 - t) ** 2.4] as const
  })
  const way = street.find((h) => h.y1 < 2.3)!
  for (let i = 1; i < foot.length; i++) {
    const [[y0, o0], [y1, o1]] = [foot[i - 1], foot[i]]
    const [a, b] = [ring(o0), ring(o1)]
    f.use('stucco', cream)
    loft(f, a, y0, b, y1, 1)
    // The side to the street is open at the door, whose sides follow the curve.
    const [p, q] = [south + o0, south + o1]
    f.quad([a[0][0], y0, p], [way.l, y0, p], [way.l, y1, q], [b[0][0], y1, q])
    f.quad([way.r, y0, p], [a[1][0], y0, p], [b[1][0], y1, q], [way.r, y1, q])
    f.quad([way.l, y0, p], [way.l, y0, south], [way.l, y1, south], [way.l, y1, q])
    f.quad([way.r, y0, south], [way.r, y0, p], [way.r, y1, q], [way.r, y1, south])
  }
  body(f)
  eaves(f)
  urn(f)
  // Its name on the end towards the church. The last letters stand behind a tree on the plate.
  f.use('metal', 0x2b2926)
  f.at(east, 0, south - 0.68, -90, () =>
    letters(f, 'TOILETTES', 0.36, 2.02, 0.008, 0.76, 0.088, 0.016, 0.012),
  )
  // A small brown box on the corner to the west.
  f.at(west + cant / 2, 0, south - cant / 2, -45, () => {
    f.use('wood', 0x6d3a2a)
    f.box(0.02, 1.5, 0.05, 0.13, 0.23, 0.09, 0.008)
    f.box(0.02, 1.73, 0.055, 0.15, 0.015, 0.11, 0.003)
  })
  return f
}
export type Hole = { l: number; r: number; y0: number; y1: number }
// A wall on z = 0 from x = 0 to `long`, in panels that leave its openings free.
export function punched(f: Form, long: number, y0: number, y1: number, holes: readonly Hole[]) {
  const xs = [0, ...holes.flatMap((h) => [h.l, h.r]), long].sort((p, q) => p - q)
  const ys = [y0, ...holes.flatMap((h) => [h.y0, h.y1]), y1].filter((y) => y >= y0).sort((p, q) => p - q)
  for (let i = 1; i < xs.length; i++)
    for (let k = 1; k < ys.length; k++) {
      const [l, r, d, u] = [xs[i - 1], xs[i], ys[k - 1], ys[k]]
      if (r - l < 1e-3 || u - d < 1e-3) continue
      const [x, y] = [(l + r) / 2, (d + u) / 2]
      if (holes.some((h) => x > h.l && x < h.r && y > h.y0 && y < h.y1)) continue
      f.quad([l, d, 0], [r, d, 0], [r, u, 0], [l, u, 0])
    }
}
// Openings of the side to the street, in x: a door and small high windows on a common sill.
const street: Hole[] = [
  { l: -22.9, r: -21.25, y0: 2.4, y1: 2.72 },
  { l: -20.95, r: -20.35, y0: heights.step, y1: 2.12 },
  { l: -20.95, r: -20.35, y0: 2.4, y1: 2.72 },
  { l: -20.05, r: -18.1, y0: 2.4, y1: 2.72 },
]
function body(f: Form) {
  const at = ring(0)
  const [y0, y1] = [heights.flare, heights.wall + 0.02]
  const face = (a: P, b: P, holes: Hole[] = []) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const bearing = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
    f.at(a[0], 0, a[1], bearing, () => {
      f.use('stucco', cream)
      punched(f, long, y0, y1, holes)
    })
  }
  for (let i = 0; i < 8; i++) {
    const [a, b] = [at[i], at[(i + 1) % 8]]
    face(a, b, i ? [] : street.map((h) => ({ ...h, l: h.l - a[0], r: h.r - a[0] })))
  }
  for (const h of street) {
    const [l, r] = [h.l, h.r]
    const door = h.y1 < 2.3
    const deep = door ? 0.26 : 0.2
    const F = (x: number, y: number, z: number): XYZ => [x, y, south + z]
    f.use('stucco', cream, 0.94)
    f.quad(F(l, h.y0, 0), F(l, h.y0, -deep), F(l, h.y1, -deep), F(l, h.y1, 0))
    f.quad(F(r, h.y0, -deep), F(r, h.y0, 0), F(r, h.y1, 0), F(r, h.y1, -deep))
    f.quad(F(l, h.y1, -deep), F(r, h.y1, -deep), F(r, h.y1, 0), F(l, h.y1, 0))
    f.quad(F(l, h.y0, 0), F(r, h.y0, 0), F(r, h.y0, -deep), F(l, h.y0, -deep))
    if (door) {
      f.use('oak', 0x4a3a2c)
      f.box((l + r) / 2, h.y0, south - deep + 0.02, r - l, h.y1 - h.y0, 0.04, 0)
      for (const [y, tall] of [
        [0.2, 0.72],
        [1.05, 0.9],
      ]) {
        f.use('oak', 0x42342a)
        f.box((l + r) / 2, y, south - deep + 0.05, r - l - 0.2, tall, 0.02, 0.008)
      }
      f.use('metal', 0x8b7a55)
      f.box(r - 0.07, 0.98, south - deep + 0.06, 0.025, 0.13, 0.03, 0.006)
    } else {
      f.use('plaster', dark)
      const b = -deep - 0.03
      f.quad(F(l, h.y0, b), F(r, h.y0, b), F(r, h.y1, b), F(l, h.y1, b))
      f.use('glass', dark)
      f.quad(F(l, h.y0, -deep), F(r, h.y0, -deep), F(r, h.y1, -deep), F(l, h.y1, -deep))
      f.use('wood', 0x5a4c3c)
      const n = Math.max(1, Math.round((r - l) / 0.55))
      for (let i = 0; i <= n; i++)
        f.box(l + ((r - l) * i) / n, h.y0, south - deep + 0.02, 0.035, h.y1 - h.y0, 0.03, 0.004)
      for (const y of [h.y0, h.y1 - 0.035])
        f.box((l + r) / 2, y, south - deep + 0.02, r - l, 0.035, 0.03, 0.004)
      // The sill stands far out.
      f.use('stucco', pale)
      f.box((l + r) / 2, h.y0 - 0.1, south + 0.06, r - l + 0.12, 0.1, 0.2, 0.012)
    }
  }
}
function eaves(f: Form) {
  const [under, over] = heights.slab
  f.use('stucco', pale)
  // The hollow under the slab.
  const n = 7
  const at = (i: number) => {
    const t = ((i / n) * Math.PI) / 2
    return [0.44 * (1 - Math.cos(t)), heights.wall + (under - heights.wall) * Math.sin(t)] as const
  }
  for (let i = 1; i <= n; i++) loft(f, ring(at(i - 1)[0]), at(i - 1)[1], ring(at(i)[0]), at(i)[1])
  deck(f, ring(0.56, 0.62), under, over)
  deck(f, ring(0.27, 0.5), over - 0.01, heights.tier)
  deck(f, ring(-0.12, 0.4), heights.tier - 0.01, heights.upper)
  deck(f, ring(0, 0.45), heights.upper, heights.lip)
}
// A wide bowl on a foot over the west end.
function urn(f: Form) {
  const y = heights.lip
  f.use('stucco', pale)
  f.box(west + 0.75, y, south - 0.6, 0.42, 0.1, 0.42, 0.015)
  f.lathe(
    west + 0.75,
    south - 0.6,
    [
      [y + 0.1, 0.17],
      [y + 0.14, 0.15],
      [y + 0.18, 0.1],
      [y + 0.23, 0.12],
      [y + 0.32, 0.21],
      [y + 0.42, 0.28],
      [y + 0.5, 0.31],
      [y + 0.55, 0.37],
      [y + 0.59, 0.385],
      [y + 0.61, 0.36],
      [y + 0.58, 0.32],
      [y + 0.5, 0.28],
      [y + 0.48, 0],
    ],
    28,
  )
}
