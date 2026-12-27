import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import { letters } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { worn } from '../outer/espagneTile.ts'
import { bow, door, eave, entry, half, hood, slot, tower, towerAt, windows as w } from './mairiePlan.ts'
import { archedGap, border, bricks, gap, on, skin, type Gap, type Skin } from './mairieSkin.ts'

// The street front of the town hall: pale asbestos-cement brick between bands of smooth
// white cladding, the swelling middle with its hood and clock, and the bell tower.
// From A47996S, A45617 and the plate of the front.
export const white = 0xc9c5bb
export const brick = 0xbdbab3
const mortar = 0x9b978d
export const render = 0xa5a29a
export const ink = 0x24272a
const both = [-1, 1]
const tone = worn(61, 0, [
  [-4.95, -3.3, 3.02, 1.1],
  [3.3, 4.95, 3.02, 1.1],
  [-1.3, 1.3, 4.1, 0.7],
  [-1.35, 1.35, 9.3, 1.3],
])
export function front(f: Form) {
  const wall: Skin = { f, curve: bow, tone }
  const holes: Gap[] = [archedGap(0, door.half, entry - 0.02, door.spring, door.top)]
  const niches: Gap[] = []
  const panes: { g: Gap; deep: number; mid?: boolean }[] = []
  for (const s of both) {
    for (const [a, b] of [
      [w.wing.from, w.wing.post[0]],
      [w.wing.post[1], w.wing.to],
    ])
      panes.push({ g: gap(s * a, s * b, w.wing.sill, w.wing.head), deep: 0.2, mid: true })
    for (const row of [w.row, w.loft])
      for (const [i, j] of [
        [0, 1],
        [2, 3],
      ])
        panes.push({ g: gap(s * row.at[i], s * row.at[j], row.sill, row.head), deep: 0.17 })
    panes.push({ g: gap(s * w.side.from, s * w.side.to, w.side.sill, w.side.head), deep: 0.17 })
    panes.push({ g: gap(s * w.cellar.from, s * w.cellar.to, w.cellar.foot, w.cellar.head), deep: 0.24 })
    const n = w.niche
    niches.push(archedGap((s * (n.from + n.to)) / 2, (n.to - n.from) / 2, n.foot, n.spring, n.top))
  }
  const open = [...holes, ...niches, ...panes.map((p) => p.g)]
  // Smooth cladding stands a finger proud of the brick. Its outline steps with the panels.
  const under = (x: number) => crown(x) - 0.06
  const bands: Gap[] = [
    // The shoulders and the foot of the wings.
    ...both.flatMap((s) => [
      gap(s * 2.25, s * half, 0, 1.36),
      gap(s * 5.32, s * half, 1.36, eave.y),
      gap(s * 3.18, s * 5.32, 6.38, eave.y),
      gap(s * 3.18, s * 5.08, 2.9, 6.38),
      gap(s * 3.92, s * 4.33, 1.36, 2.9),
      gap(s * 1.4, s * 2.25, 0, 3.42),
    ]),
    gap(-1.4, 1.4, 0, 5.5),
    { from: -2.32, to: 2.32, foot: () => 9.05, head: under },
  ]
  const facing: Gap = { from: -half, to: half, foot: () => 0, head: (x) => Math.max(eave.y, under(x)) }
  skin(wall, 'plaster', mortar, facing, [...open, ...bands])
  bricks(wall, brick, facing, [...open, ...bands])
  for (const band of bands) skin(wall, 'plaster', white, band, open, 0.014)
  for (const band of bands) border(wall, band, -0.002, 0.014, false)
  for (const g of niches) {
    f.use('plaster', white, 0.94)
    border(wall, g, -0.075, 0.014)
    skin(wall, 'plaster', mortar, g, [], -0.075)
    bricks(wall, brick, g, [], -0.075)
  }
  f.use('plaster', white, 0.96)
  border(wall, holes[0], -0.3, 0.014, true, true)
  for (const { g, deep, mid } of panes) {
    f.use('plaster', white, 0.95)
    border(wall, g, -deep, 0.014)
    glazed(wall, g, -deep, mid ? 5.35 : undefined)
  }
  sills(wall)
  mouldings(wall)
  names(wall)
  joints(wall, bands)
}
// Height of the hood's outer face over x.
export const crown = (x: number) => {
  const a = Math.abs(x),
    l = hood.line
  for (let i = l.length - 1; i > 0; i--)
    if (a <= l[i - 1][0])
      return l[i][1] + ((l[i - 1][1] - l[i][1]) * (a - l[i][0])) / (l[i - 1][0] - l[i][0])
  return 7.1
}
// A dark frame with its glass.
export function glazed(wall: Skin, g: Gap, z: number, bar?: number, frame = 0x5b4631) {
  const { f } = wall
  const m = (g.from + g.to) / 2,
    t = 0.045
  const [b, h] = [g.foot(m), g.head(m)]
  const flat: Skin = { ...wall, tone: () => 1 }
  f.use('glass', 0x333d40)
  skin(flat, 'glass', 0x333d40, g, [], z - 0.02)
  const parts: Gap[] = [
    gap(g.from, g.from + t, b, h),
    gap(g.to - t, g.to, b, h),
    gap(g.from + t, g.to - t, b, b + t),
    gap(g.from + t, g.to - t, h - t, h),
  ]
  if (bar) parts.push(gap(g.from + t, g.to - t, bar, bar + 0.05))
  for (const p of parts) {
    skin(flat, 'wood', frame, p, [], z + 0.02)
    f.use('wood', frame)
    border(flat, p, z - 0.02, z + 0.02, false)
  }
}
// A long moulding that follows the wall: section in height and depth.
export function run(
  wall: Skin,
  from: number,
  to: number,
  y: number,
  section: readonly P[],
  step = 0.12,
) {
  const { f, curve } = wall
  const n = Math.max(1, Math.ceil((to - from) / step))
  const at = (i: number, k: number): XYZ =>
    on(curve, from + ((to - from) * i) / n, y + section[k][1], section[k][0])
  for (let i = 0; i < n; i++)
    for (let k = 1; k < section.length; k++)
      f.quad(at(i, k - 1), at(i + 1, k - 1), at(i + 1, k), at(i, k))
  for (const [i, s] of [
    [0, 1],
    [n, -1],
  ])
    for (let k = 1; k < section.length; k++) {
      const c = on(curve, from + ((to - from) * i) / n, y + section[0][1], 0)
      if (s > 0) f.tri(c, at(i, k - 1), at(i, k))
      else f.tri(c, at(i, k), at(i, k - 1))
    }
}
// Sills with a soft lower edge, drawn from the wall under them to the wall over them.
const lip: P[] = [
  [0, -0.11],
  [0.03, -0.1],
  [0.075, -0.055],
  [0.09, -0.02],
  [0.085, 0.0],
  [-0.16, 0.035],
]
function sills(wall: Skin) {
  const { f } = wall
  f.use('plaster', white, 1.02)
  for (const s of both) {
    const span = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a])
    run(wall, ...span(3.36, 4.9), w.wing.sill, lip)
    run(wall, ...span(1.52, 2.1), w.side.sill, lip)
    run(wall, ...span(0.71, 1.27), w.row.sill, lip)
    run(wall, ...span(0.05, 1.3), w.loft.sill, lip)
    pendant(wall, s * 4.125, 3.09)
    pendant(wall, s * 1.81, 1.99)
  }
  // The two middle lights over the door share one deep sill with a keystone below.
  run(wall, -0.62, 0.62, w.row.sill, lip)
  pendant(wall, 0, 4.12, 1.6)
}
// The small hanging tongue in the middle of a sill.
function pendant(wall: Skin, x: number, y: number, k = 1) {
  const { f, curve } = wall
  f.use('plaster', white)
  const n = 8
  const at = (i: number, j: number): XYZ => {
    const a = (i / n) * 2 - 1
    const fall = [0, 0.5, 1][j]
    const wide = [0.17, 0.11, 0.012][j] * k
    const out = [0.082, 0.05, 0.012][j] * Math.sqrt(Math.max(0, 1 - a * a * 0.9)) + 0.012
    return on(curve, x + a * wide, y - fall * 0.17 * k, out)
  }
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < n; i++) f.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j))
}
// Rounded edges round the door and the stone frames.
function mouldings(wall: Skin) {
  const { f, curve } = wall
  f.use('plaster', white, 1.03)
  // A roll follows the arch of the door.
  const arch = archedGap(0, door.half + 0.16, entry, door.spring + 0.05, door.top + 0.2)
  const line: XYZ[] = []
  for (let i = 0; i <= 8; i++)
    line.push(on(curve, -arch.to, entry + ((door.spring - entry) * i) / 8, 0.012))
  for (let i = 0; i <= 28; i++) {
    const x = arch.from + ((arch.to - arch.from) * i) / 28
    line.push(on(curve, x, arch.head(x), 0.012))
  }
  for (let i = 8; i >= 0; i--)
    line.push(on(curve, arch.to, entry + ((door.spring - entry) * i) / 8, 0.012))
  f.tube(line, 0.022, 6)
  // Under the gutters the wall curves out in a soft cove.
  const cove: P[] = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 6) * (Math.PI / 2)
    return [0.36 * (1 - Math.cos(a)) + 0.012, 0.42 * Math.sin(a)]
  })
  f.use('plaster', white, 0.97)
  for (const s of both) {
    const [a, b] = s > 0 ? [2.5, half] : [-half, -2.5]
    run(wall, a, b, eave.y - 0.46, cove, 0.6)
  }
}
// Raised words on their plaques. LIBERTÉ, ÉGALITÉ and FRATERNITÉ stand between dark notches.
function names(wall: Skin) {
  const { f } = wall
  const slab = (x: number, y: number, z: number, wide: number, high: number, deep: number) => {
    f.use('plaster', white, 1.02)
    f.box(x, y - high / 2, z - deep / 2, wide, high, deep, 0.014)
  }
  const face = bow(0)
  // MAIRIE, between two ledges that curl round its ends.
  slab(0, 6.98, face + 0.14, 2.18, 0.5, 0.5)
  f.use('plaster', white, 1.05)
  for (const y of [7.21, 6.75]) f.box(0, y - 0.03, face + 0.115, 2.26, 0.06, 0.13, 0.02)
  for (const s of both) f.box(s * 1.09, 6.77, face + 0.115, 0.07, 0.42, 0.13, 0.02)
  letters(f, 'MAIRIE', 0, 6.83, face + 0.155, 1.72, 0.3, 0.052, 0.05)
  f.use('plaster', 0xa39f94)
  f.quad(
    [-1.05, 6.78, face + 0.1405],
    [1.05, 6.78, face + 0.1405],
    [1.05, 7.18, face + 0.1405],
    [-1.05, 7.18, face + 0.1405],
  )
  const word = (text: string, x: number, y: number, z: number, wide: number, bearing: number) =>
    f.at(x, y, z, bearing, () => {
      slab(0, 0, 0.05, wide, 0.25, 0.3)
      f.use('plaster', white, 1.05)
      for (const s of both) {
        f.box(0, s * 0.112 - 0.0125, 0.05, wide + 0.04, 0.025, 0.05, 0.006)
        f.box(s * (wide / 2 - 0.05), -0.1, 0.05, 0.08, 0.2, 0.05, 0.006)
      }
      f.use('plaster', 0x65615a)
      letters(f, text, 0, -0.066, 0.056, wide - 0.34, 0.132, 0.024, 0.014)
    })
  word('LIBERTÉ', -2.17, 6.02, 0.56, 1.8, 15)
  word('ÉGALITÉ', 0, 6.1, face + 0.05, 1.42, 0)
  word('FRATERNITÉ', 2.17, 6.02, 0.56, 1.8, -15)
  // Slim pipes run down behind the outer plaques from the ends of the gutters.
  f.use('metal', 0x6e6c66)
  for (const s of both)
    f.tube(
      [
        [s * 2.42, eave.y - 0.1, 0.05],
        [s * 2.42, 4.75, 0.05],
      ],
      0.022,
      8,
    )
}
// Joints between the sheets of cladding, cut as fine grooves in the paint.
function joints(wall: Skin, bands: readonly Gap[]) {
  const { f } = wall
  f.use('plaster', 0x8f8b82)
  const flat: Skin = { ...wall, tone: () => 1 }
  for (const b of bands) {
    const m = (b.from + b.to) / 2
    const [lo, hi] = [b.foot(m), b.head(m)]
    if (hi - lo < 1.2 || b.to - b.from < 0.3) continue
    for (let y = lo + 0.94; y < hi - 0.3; y += 0.94) {
      const line = gap(b.from + 0.01, b.to - 0.01, y, y + 0.006)
      // Only where no opening is in the way.
      const free = [
        [b.from, Math.max(b.from, -1.25)],
        [Math.min(b.to, 1.25), b.to],
      ]
      if (y > 9)
        skin(
          flat,
          'plaster',
          0x8f8b82,
          { ...line, from: Math.max(-crownHalf(y), line.from), to: Math.min(crownHalf(y), line.to) },
          [],
          0.0165,
        )
      else if (Math.abs(m) > 2.6 || Math.abs(m) < 0.1) {
        for (const [p, q] of Math.abs(m) < 0.1 ? free : [])
          if (q - p > 0.05)
            skin(flat, 'plaster', 0x8f8b82, { ...line, from: p + 0.01, to: q - 0.01 }, [], 0.0165)
      }
    }
  }
}
const crownHalf = (y: number) => {
  const l = hood.line
  for (let i = 1; i < l.length; i++)
    if (y <= l[i][1])
      return l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * (y - l[i - 1][1])) / (l[i][1] - l[i - 1][1]) - 0.2
  return 0
}
// Steps in the shape of the plan: two of them follow the swell, on a kerb that runs along
// the whole front.
export function steps(f: Form) {
  const arc = (reach: number, wide: number): P[] =>
    Array.from({ length: 25 }, (_, i) => {
      const x = -wide + (2 * wide * i) / 24
      const t = Math.abs(x) / wide
      return [x, reach * Math.pow(Math.max(0, 1 - Math.pow(t, 2.6)), 0.62)] as P
    })
  const tread = (line: P[], y0: number, y1: number, hex: number) => {
    const c = 0.02
    for (let i = 1; i < line.length; i++) {
      const [[a, p], [b, q]] = [line[i - 1], line[i]]
      f.use('stone', hex, f.vary(0.02))
      f.quad([a, y0, p], [b, y0, q], [b, y1 - c, q], [a, y1 - c, p])
      f.quad([a, y1 - c, p], [b, y1 - c, q], [b * 0.998, y1, q - c], [a * 0.998, y1, p - c])
      f.quad([a * 0.998, y1, p - c], [b * 0.998, y1, q - c], [b, y1, -0.4], [a, y1, -0.4])
    }
  }
  tread(arc(1.36, 1.72), 0.18, entry, 0xb4b0a6)
  tread(arc(1.78, 3.05), 0.07, 0.2, 0xaeaaa0)
  // The kerb: a shallow curve from end to end.
  const kerb = Array.from({ length: 33 }, (_, i) => {
    const x = -5.75 + (11.5 * i) / 32
    const t = Math.abs(x) / 5.75
    return [x, 0.42 + 1.85 * Math.pow(Math.max(0, 1 - Math.pow(t, 1.9)), 0.8)] as P
  })
  tread(kerb, -0.05, 0.085, 0xa8a59c)
}

// The white hood that sweeps up from both gutters over the clock.
export function hoodForm(f: Form) {
  const tidy = worn(9, 7)
  const outer = refine(hood.line)
  const n = outer.length
  const inner = outer.map(([x, y], i): P => {
    const a = outer[Math.max(0, i - 1)],
      b = outer[Math.min(n - 1, i + 1)]
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]],
      l = Math.hypot(dx, dy)
    const t = hood.thick * Math.min(1, 0.35 + i / 8)
    // Inwards and down, square to the line.
    return [Math.max(0, x + (dy / l) * -t), y - (Math.abs(dx) / l) * t]
  })
  for (const s of both) {
    const quad = (a: XYZ, b: XYZ, c: XYZ, d: XYZ) => (s > 0 ? f.quad(a, b, c, d) : f.quad(d, c, b, a))
    for (let i = 1; i < n; i++) {
      const [p, q, P1, Q1] = [outer[i - 1], outer[i], inner[i - 1], inner[i]]
      const k = tidy(p[0], p[1])
      const [z0, z1, b0, b1] = [hood.lip(p[1]), hood.lip(q[1]), hood.back(p[1]), hood.back(q[1])]
      f.use('plaster', white, 1.04 * k)
      // The outer face, in three strips so that its light turns softly.
      for (let j = 0; j < 3; j++) {
        const at = (r: readonly number[], a: number, b: number, t: number): XYZ => [
          s * r[0],
          r[1],
          a + (b - a) * t,
        ]
        quad(
          at(p, z0 - 0.02, b0, j / 3),
          at(p, z0 - 0.02, b0, (j + 1) / 3),
          at(q, z1 - 0.02, b1, (j + 1) / 3),
          at(q, z1 - 0.02, b1, j / 3),
        )
      }
      // The lip with a small arris on each side.
      f.use('plaster', white, 1.07)
      quad(
        [s * P1[0], P1[1], z0],
        [s * p[0] * 0.99, p[1] - 0.01, z0],
        [s * q[0] * 0.99, q[1] - 0.01, z1],
        [s * Q1[0], Q1[1], z1],
      )
      quad(
        [s * p[0] * 0.99, p[1] - 0.01, z0],
        [s * p[0], p[1], z0 - 0.02],
        [s * q[0], q[1], z1 - 0.02],
        [s * q[0] * 0.99, q[1] - 0.01, z1],
      )
      f.use('plaster', white, 0.9 * k)
      const [w0, w1] = [Math.max(b0, wallAt(P1[0]) - 0.05), Math.max(b1, wallAt(Q1[0]) - 0.05)]
      quad(
        [s * P1[0], P1[1], w0],
        [s * P1[0], P1[1], z0],
        [s * Q1[0], Q1[1], z1],
        [s * Q1[0], Q1[1], w1],
      )
    }
    // Pale studs inside the edge, close together.
    let along = 0
    for (let i = 3; i < n; i++) {
      const [p, q] = [inner[i - 1], inner[i]]
      const l = Math.hypot(q[0] - p[0], q[1] - p[1])
      while (along < l) {
        const t = along / l
        const [x, y] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
        f.use('plaster', 0x74706a)
        const z = hood.lip(y) - 0.13
        f.at(s * (x - 0.012), y - 0.02, z, 0, () => knob(f, 0.035))
        along += 0.15
      }
      along -= l
    }
  }
}
const wallAt = (x: number) => bow(x)
export const refine = (line: readonly P[]): P[] => {
  const o: P[] = [line[0]]
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.34))
    for (let k = 1; k <= n; k++) o.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])
  }
  return o
}
export function knob(f: Form, r: number) {
  const section = Array.from({ length: 6 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    return [r * Math.sin(a), Math.max(0.0005, r * Math.cos(a))]
  })
  f.lathe(0, 0, section, 7)
}

// The clock, its small cement canopy on two scrolls, and the pattern in the brick round it.
export function clock(f: Form) {
  const wall: Skin = { f, curve: bow, tone: worn(12, 11) }
  // Brick again round the dial, up to the hood. The canopy carries it out over the wall.
  const area: Gap = {
    from: -1.42,
    to: 1.42,
    foot: () => 10.7,
    head: (x) => Math.max(10.7, crown(x) - 0.12),
  }
  skin(wall, 'plaster', mortar, area, [], proud)
  bricks(wall, brick, area, [], proud)
  const y = 11.68,
    z = bow(0) + proud + 0.03
  f.use('plaster', white, 1.05)
  const disc = (r: number, d: number, hex: number, k = 1) => {
    f.use('plaster', hex, k)
    f.slab(ring(0, y, r), z + d, 0.02)
  }
  disc(0.55, 0.0, white, 0.97)
  // Twelve dark blocks on the rim, and rays that lead in to the hub.
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    f.at(0, y, z, 0, () => {
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const turn = (u: number, v: number): number[] => [u * c + v * s, v * c - u * s]
      f.use('metal', ink)
      f.slab([turn(-0.055, 0.43), turn(0.055, 0.43), turn(0.055, 0.52), turn(-0.055, 0.52)], 0.02, 0.022)
      f.use('metal', 0x6b665c)
      f.slab([turn(-0.012, 0.17), turn(0.012, 0.17), turn(0.02, 0.4), turn(-0.02, 0.4)], 0.02, 0.012)
    })
  }
  f.at(0, y, z, 0, () => {
    const hand = (deg: number, long: number, wide: number, d: number) => {
      const a = (deg * Math.PI) / 180,
        [c, s] = [Math.cos(a), Math.sin(a)]
      const turn = (u: number, v: number): number[] => [u * c + v * s, v * c - u * s]
      f.slab(
        [turn(-wide, -0.1), turn(wide, -0.1), turn(wide * 0.5, long), turn(-wide * 0.5, long)],
        d,
        0.008,
      )
    }
    f.use('metal', ink)
    hand(300, 0.3, 0.026, 0.045)
    hand(0, 0.44, 0.018, 0.056)
    f.slab(ring(0, 0, 0.055), 0.04, 0.036)
  })
  // Lozenges of dark brick to the left and right below the dial.
  for (const s of both)
    for (let r = 0; r < 5; r++)
      for (let k = 0; k < 2; k++) {
        const x = s * 0.79 + (k - 0.5) * 0.12 + ((r % 2) - 0.5) * 0.06
        const h = 11.02 + r * 0.075
        skin(
          { ...wall, tone: () => 1 },
          'plaster',
          0x4c4a48,
          gap(x - 0.028, x + 0.028, h, h + 0.055),
          [],
          proud + 0.011,
        )
      }
  canopy(f)
}
// How far the brick with the dial stands out over the wall below.
const proud = 0.16
const ring = (x: number, y: number, r: number, n = 36) =>
  Array.from({ length: n }, (_, i) => [
    x + r * Math.cos((2 * Math.PI * i) / n),
    y + r * Math.sin((2 * Math.PI * i) / n),
  ])
// A thin shell of cement whose edge rises in the middle to a point, like a bat's wing.
function canopy(f: Form) {
  const n = 24
  const edge = (t: number) => 10.47 + 0.24 * Math.pow(1 - Math.abs(t), 0.85)
  const reach = (t: number) => 0.56 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6)), 0.5)
  const wide = 1.42
  const at = (i: number, k: number): XYZ => {
    const t = (2 * i) / n - 1,
      x = t * wide
    const y = edge(t)
    return [
      on(bow, x, y + 0.22, 0.01),
      on(bow, x, y + 0.1, reach(t) - 0.02),
      on(bow, x, y + 0.02, reach(t)),
      on(bow, x, y, reach(t) - 0.025),
      on(bow, x, y - 0.02 - 0.05 * (1 - Math.abs(t)), 0.3 * reach(t)),
      on(bow, x, y - 0.32, 0.01),
    ][k]
  }
  for (let i = 0; i < n; i++)
    for (let k = 1; k < 6; k++) {
      f.use('plaster', white, k > 2 ? 0.92 : 1.05)
      f.quad(at(i, k), at(i + 1, k), at(i + 1, k - 1), at(i, k - 1))
    }
  // Two scrolls carry it, one between each pair of lights.
  f.use('plaster', white, 0.98)
  for (const s of both) {
    const x = s * 0.685
    const line: XYZ[] = []
    for (let i = 0; i <= 22; i++) {
      const t = i / 22
      const a = -0.4 + t * 5.4
      const r = 0.2 * (1 - 0.72 * t)
      line.push(on(bow, x + s * 0.02, 10.4 + r * Math.sin(a) * 1.05 - 0.04, 0.25 + r * Math.cos(a)))
    }
    f.tube(line, (t) => 0.095 * (1 - 0.6 * t), 9)
    f.box(x, 9.82, bow(x) + 0.03, 0.16, 0.56, 0.09, 0.03)
  }
}

// The bell tower. Its faces lean in to three rolled ribs at the top.
export function bellTower(f: Form) {
  const top = tower[tower.length - 1][0]
  const levels: number[] = [slot.foot, slot.top].flatMap((y) => [y - 0.001, y + 0.001])
  for (let y = tower[0][0]; y < top - 0.05; y += 0.2) levels.push(y)
  levels.push(top)
  levels.sort((a, b) => a - b)
  const turns = 9
  const loop = (y: number): XYZ[] => {
    const [h, near, far] = towerAt(y)
    const r = Math.min(0.3 * h + 0.06, 0.42 * (near - far))
    const m = Math.min(slot.half, h - r)
    // Round from the slot at the front to the right, back, left and front again.
    const o: XYZ[] = [[m, y, near]]
    for (const [cx, cz, a] of [
      [h - r, near - r, Math.PI / 2],
      [h - r, far + r, 0],
      [-h + r, far + r, -Math.PI / 2],
      [-h + r, near - r, -Math.PI],
    ])
      for (let i = 0; i <= turns; i++) {
        const t = a - (i * Math.PI) / 2 / turns
        o.push([cx + r * Math.cos(t), y, cz + r * Math.sin(t)])
      }
    o.push([-m, y, near])
    const d = y > slot.foot && y < slot.top ? near - slot.deep : near
    o.push([-m, y, d], [m, y, d], [m, y, near])
    return o
  }
  const shade = worn(33, 7)
  const rows = levels.map(loop)
  const outside = 4 * (turns + 1) + 1
  // The shaft is one smooth skin, so its light turns without facets.
  const [u, v] = [new Vector3(), new Vector3()]
  const normal = (j: number, i: number) => {
    const [p, q] = [rows[j][Math.max(0, i - 1)], rows[j][Math.min(outside, i + 1)]]
    const [r, s] = [rows[Math.max(0, j - 2)][i], rows[Math.min(rows.length - 1, j + 2)][i]]
    u.set(q[0] - p[0], q[1] - p[1], q[2] - p[2])
    v.set(s[0] - r[0], s[1] - r[1], s[2] - r[2])
    return new Vector3().crossVectors(u, v).normalize()
  }
  for (let j = 1; j < rows.length; j++)
    for (let i = 1; i < rows[j].length; i++) {
      const [p, q, r, s] = [rows[j - 1][i - 1], rows[j - 1][i], rows[j][i], rows[j][i - 1]]
      const well = i === outside + 2 && levels[j] > slot.foot && levels[j] < slot.top
      f.use('plaster', well ? 0x3a3733 : white, well ? 1 : 1.04 * shade(p[0] + p[2], p[1]))
      if (i > outside) f.quad(p, q, r, s)
      else {
        const [a, b, c, d] = [normal(j - 1, i - 1), normal(j - 1, i), normal(j, i), normal(j, i - 1)]
        f.tri(p, q, r, [a, b, c])
        f.tri(p, r, s, [a, c, d])
      }
    }
  crownOfRibs(f)
  carillon(f)
  for (const s of both) shoulderRib(f, s)
}
// One rib on each front corner of the shaft and a lower one between them. Each rolls
// forward at its head, and the shaft closes in a round cap behind.
function crownOfRibs(f: Form) {
  const rib = (x: number, z: number, from: number, top: number, r: number) => {
    const line: XYZ[] = []
    const neck = top - r * 1.9
    for (let i = 0; i <= 14; i++) line.push([x, from + ((neck - from) * i) / 14, z])
    for (let i = 1; i <= 14; i++) {
      const a = (i / 14) * Math.PI * 1.3
      const q = r * 1.05 * (1 - 0.3 * (i / 14))
      line.push([x, neck + q * Math.sin(a), z + q * (1 - Math.cos(a))])
    }
    f.use('plaster', white, 1.05)
    f.tube(line, (t) => r * Math.min(1, 0.65 + 9 * t), 14)
    f.use('plaster', ink)
    f.at(x, neck - 0.02, z + r * 1.05, 0, () => knob(f, r * 0.42))
    // Its foot ends in a bud over a long point, laid on the shaft.
    f.use('plaster', white, 1.02)
    f.lathe(
      x,
      z + 0.03,
      [
        [from - 0.42, 0.002],
        [from - 0.12, r * 0.55],
        [from - 0.02, r * 0.75],
        [from + 0.06, r * 1.25],
        [from + 0.13, r * 1.25],
        [from + 0.2, r * 0.7],
      ],
      12,
    )
  }
  for (const s of both) rib(s * 0.29, 0.22, 16.35, 19.1, 0.15)
  rib(0, 0.44, 15.1, 17.0, 0.12)
  const y0 = tower[tower.length - 1][0]
  const [h, near, far] = towerAt(y0)
  const m = (near + far) / 2,
    d = (near - far) / 2
  const n = 28
  const at = (i: number, k: number): XYZ => {
    const a = (i * 2 * Math.PI) / n,
      e = (k / 7) * (Math.PI / 2)
    const pow = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.62)
    return [
      h * pow(Math.sin(a)) * Math.cos(e),
      y0 - 0.01 + 0.4 * Math.sin(e),
      m + d * pow(Math.cos(a)) * Math.cos(e),
    ]
  }
  f.use('plaster', white, 1.04)
  for (let k = 0; k < 7; k++)
    for (let i = 0; i < n; i++) f.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1))
}
// Bells on their beams in the slot, with the hammers that show in A47996S.
function carillon(f: Form) {
  const n = 10
  for (let i = 0; i < n; i++) {
    const y = 12.95 + i * 0.185
    const [, near] = towerAt(y)
    const z = near + 0.06
    const r = 0.078 - i * 0.0022
    f.use('metal', 0x35322d)
    f.box(0, y + r * 1.32, z - 0.12, 2 * slot.half + 0.02, 0.05, 0.06, 0.004)
    f.use('metal', 0x6d5b37)
    f.at(0, y, z - 0.02, 0, () =>
      f.lathe(
        0,
        0,
        [
          [0, r * 0.9],
          [0, r],
          [r * 0.16, r * 0.93],
          [r * 0.5, r * 0.72],
          [r * 0.95, r * 0.6],
          [r * 1.18, r * 0.42],
          [r * 1.28, 0.001],
        ],
        18,
      ),
    )
    f.use('metal', ink)
    f.bar([0.05, y + 0.08, z + 0.02], [0.05, y + 0.1, z + 0.17], 0.014)
    f.at(0.05, y + 0.1, z + 0.17, 0, () => knob(f, 0.026))
  }
  // Raised edges of the slot, studded like the hood.
  for (const s of both) {
    f.use('plaster', white, 1.05)
    const line: XYZ[] = []
    for (let y = slot.foot; y <= slot.top; y += 0.2)
      line.push([s * (slot.half + 0.02), y, towerAt(y)[1] + 0.01])
    f.tube(line, 0.035, 7)
    f.use('plaster', 0x6d6962)
    for (let y = slot.foot + 0.1; y < slot.top; y += 0.17)
      f.at(s * (slot.half - 0.01), y, towerAt(y)[1] + 0.035, 0, () => knob(f, 0.03))
  }
  // The staff of the flag leans out from the tower. The flag hangs still.
  f.use('metal', 0x4a4640)
  f.tube(
    [
      [0, 14.2, towerAt(14.2)[1]],
      [0, 16.2, 1.19],
    ],
    0.022,
    7,
  )
  f.bar([0, 14.98, towerAt(14.98)[1] + 0.02], [0, 14.94, 0.78], 0.02)
}
// The fluted post that grows out of each shoulder of the tower, with a pierced knob.
function shoulderRib(f: Form, s: number) {
  f.at(s * 2.12, 0, towerAt(9.6)[1] + 0.05, 0, () => pinnacle(f, 8.4, 10.6, 0.14, true))
}
// One of Guimard's posts: a shaft with fine flutes, a neck and a rolled head.
export function pinnacle(f: Form, foot: number, top: number, r: number, hanging = false) {
  f.use('plaster', white, 1.05)
  const h = top - foot
  const flute = (y: number, k: number) => [y, r * k]
  if (hanging)
    f.lathe(0, 0, [[foot - 0.75, 0.004], flute(foot - 0.3, 0.42), flute(foot, 0.75)], 24, 0.05, 8)
  f.lathe(
    0,
    0,
    [
      flute(foot, 0.75),
      flute(foot + 0.06, 1),
      flute(top - 0.42 * Math.min(1, h), 0.96),
      flute(top - 0.36, 0.86),
    ],
    32,
    0.07,
    8,
  )
  // A flat rolled cap, wider than the shaft and hollow under its rim (A47996S, close up).
  f.lathe(
    0,
    0,
    [
      flute(top - 0.36, 0.86),
      flute(top - 0.16, 0.92),
      flute(top - 0.135, 1.2),
      flute(top - 0.12, 1.42),
      flute(top - 0.085, 1.52),
      flute(top - 0.045, 1.46),
      flute(top - 0.015, 1.15),
      flute(top, 0.6),
      flute(top + 0.004, 0.01),
    ],
    28,
  )
  // Stems run up the shaft and roll in under the cap, with a string of buds below each.
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 4
    const [sin, cos] = [Math.sin(a), Math.cos(a)]
    const at = (d: number, y: number): XYZ => [sin * d * r, y, cos * d * r]
    const line: XYZ[] = [at(0.9, top - 0.62), at(0.98, top - 0.4), at(1.05, top - 0.28)]
    for (let k = 0; k <= 12; k++) {
      const t = k / 12,
        turn = Math.PI - t * Math.PI * 2.2
      const q = 0.055 * (1 - 0.6 * t)
      line.push([
        sin * (1.05 * r + 0.055 + q * Math.cos(turn)),
        top - 0.2 + q * Math.sin(turn),
        cos * (1.05 * r + 0.055 + q * Math.cos(turn)),
      ])
    }
    f.tube(line, (t) => 0.021 * (0.5 + 0.5 * Math.min(1, 3 * t)) * (1 - 0.35 * t), 6)
    for (let k = 0; k < 3; k++)
      f.at(...at(1.0, top - 0.44 - 0.055 * k), 0, () => knob(f, 0.021 - 0.004 * k))
  }
}

// The street door: two iron leaves of upright bars before dark glass, a flat wave of a
// transom with rolled ends, and plain glass in the arch. The right leaf stands open. The
// plate of the front shows the bars, the transom and two pale rosettes. Their finer
// drawing follows the grilles at the back and is inferred.
export function gate(f: Form) {
  const z = 0.47
  const w = door.half - 0.015
  const y1 = 2.88
  const leaf = (dir: number) => {
    f.use('metal', ink)
    const at = (u: number) => dir * u
    for (const u of [0.02, w - 0.02])
      f.box(at(u), entry + 0.02, 0, 0.045, y1 - entry - 0.04, 0.045, 0.006)
    for (const y of [entry + 0.02, entry + 0.52, 2.1, y1 - 0.06])
      f.box(at(w / 2), y, 0, w, 0.045, 0.04, 0.005)
    f.box(at(w / 2), entry + 0.06, -0.012, w - 0.05, 0.47, 0.012)
    for (let i = 1; i < 9; i++) {
      const u = (w * i) / 9
      const tall = i % 2 ? 2.1 : 2.24
      f.bar([at(u), entry + 0.54, 0.008], [at(u), tall, 0.008], 0.017)
      f.at(at(u), 1.25 + 0.05 * (i % 2), 0.01, 0, () => knob(f, 0.018))
    }
    // The rosette: two rolled leaves on one stem.
    for (const s of both) {
      const line: XYZ[] = [[at(w / 2), 2.12, 0.02]]
      for (let i = 0; i <= 22; i++) {
        const a = Math.PI * 1.1 - (i / 22) * Math.PI * 2.8
        const q = 0.17 * (1 - 0.7 * (i / 22))
        line.push([at(w / 2) + s * (0.18 + q * Math.cos(a)), 2.52 + q * Math.sin(a), 0.022])
      }
      f.use('metal', 0x8b8c88)
      f.tube(line, (t) => 0.021 * (1 - 0.5 * t), 7)
      f.at(at(w / 2) + s * 0.18, 2.52, 0.03, 0, () => knob(f, 0.036))
    }
    f.use('glass', 0x2a3134)
    const [l, r] = [Math.min(at(0.03), at(w - 0.03)), Math.max(at(0.03), at(w - 0.03))]
    f.quad(
      [l, entry + 0.05, -0.02],
      [r, entry + 0.05, -0.02],
      [r, y1 - 0.05, -0.02],
      [l, y1 - 0.05, -0.02],
    )
    f.quad(
      [r, entry + 0.05, -0.024],
      [l, entry + 0.05, -0.024],
      [l, y1 - 0.05, -0.024],
      [r, y1 - 0.05, -0.024],
    )
    f.use('metal', 0xa08a55)
    f.at(at(w - 0.05), entry + 1.0, 0.04, 0, () => knob(f, 0.03))
  }
  f.at(-w, 0, z, 0, () => leaf(1))
  f.at(w, 0, z, 84, () => leaf(-1))
  // The transom rises in the middle and rolls up at both ends.
  f.use('metal', ink)
  f.tube(
    Array.from({ length: 25 }, (_, i): XYZ => {
      const t = i / 12 - 1
      return [t * (door.half - 0.02), 2.93 + 0.05 * Math.cos(t * Math.PI * 1.5), z + 0.01]
    }),
    0.026,
    8,
  )
  for (const s of both)
    f.tube(
      Array.from({ length: 14 }, (_, i): XYZ => {
        const a = (i / 13) * 5
        const q = 0.07 * (1 - i / 18)
        return [s * (0.88 - q * Math.sin(a)), 2.99 + q * (1 - Math.cos(a)) * 0.9, z + 0.02]
      }),
      0.012,
      6,
    )
  const arch = archedGap(0, door.half - 0.01, entry, door.spring, door.top - 0.005)
  const line = Array.from({ length: 29 }, (_, i) => {
    const x = arch.from + ((arch.to - arch.from) * i) / 28
    return [x, arch.head(x)]
  })
  f.use('glass', 0x2a3134)
  f.slab([[arch.from, 2.95], [arch.to, 2.95], ...line.reverse()], z - 0.02, 0.003, [], true)
}
