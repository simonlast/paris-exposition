import { Form, letters, type XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { deck } from './tousShell.ts'
import { along, corner, heights, house, oblique, porch, post, roof } from './sabotierPlan.ts'
import { shopFront } from './sabotierShop.ts'
import { roofs } from './sabotierRoof.ts'
import { sign } from './sabotierSign.ts'
import { shoes, toyCase } from './sabotierGoods.ts'

// The clog-maker's house of the French village (DD 120) by Gabriel Guillemonat: a massive frame
// painted very dark brown, slabs of strong green between the timbers, small yellow sashes, and an
// open porch and balcony at the corner. From A45700S, A45701S and plates 79 and 80 of La
// Construction moderne. The rooms are shut and dark, since no picture shows them.
export const timber = 0x1d1b1e
export const green = 0x56664c
export const yellow = 0x94783f
const blue = 0x1f2a30
const cement = 0x74767a
const dark = 0x17171a
const { plinth, beam, small, floor, panel, rail, low, mid, high, top } = heights

export function sabotier() {
  const f = new Form(1210)
  onNorth(f, () => north(f))
  onEast(f, () => east(f))
  onOblique(f, () => {
    wing(f)
    shopFront(f)
  })
  cornerPost(f)
  recess(f)
  lining(f)
  roofs(f)
  return f
}
// The three fronts, each with x to the right as seen from the street and z towards it.
export const onNorth = (f: Form, fn: () => void) => f.at(corner.x, 0, corner.z, 180, fn)
export const onEast = (f: Form, fn: () => void) => f.at(corner.x, 0, corner.z, -90, fn)
export const onOblique = (f: Form, fn: () => void) =>
  f.at(corner.x - house.west, 0, corner.z, oblique.bearing, fn)

// A squared timber, a little out of true, with the grain along it.
export function balk(
  f: Form,
  l: number,
  r: number,
  y0: number,
  y1: number,
  face = 0,
  deep = 0.2,
  tone = 1,
  hex = timber,
) {
  f.use('oak', hex, f.vary(0.07) * tone)
  const upright = y1 - y0 > r - l
  const out = face + 0.006 * (f.random() - 0.5)
  f.board(upright ? [0, 1, 0] : [1, 0, 0], () =>
    f.box((l + r) / 2, y0, out - deep / 2, r - l, y1 - y0, deep, 0.011),
  )
}
// Oak pegs, dark in the timber.
export function pegs(f: Form, at: readonly P[], z = 0) {
  f.use('oak', timber, 0.55)
  for (const [x, y] of at)
    f.at(x, y, z - 0.004, 45 * f.random(), () => f.box(0, -0.011, 0.004, 0.022, 0.022, 0.012, 0.003))
}
// A slab of green plaster set back between timbers, combed sideways.
export function slabOf(f: Form, l: number, r: number, y0: number, y1: number) {
  f.use('roughcast', green, f.vary(0.05))
  f.quad([l, y0, -0.055], [r, y0, -0.055], [r, y1, -0.055], [l, y1, -0.055])
  // Low ridges of the comb, each with its own green, as if brushed on.
  for (let y = y0 + 0.01; y < y1 - 0.01; y += 0.008 + 0.009 * f.random()) {
    let x = l + 0.05 * f.random()
    while (x < r - 0.02) {
      const e = Math.min(r, x + 0.15 + 0.9 * f.random())
      f.use('plaster', [green, 0x5a6b4c, 0x52624c, 0x5d6c52][Math.floor(4 * f.random())], f.vary(0.06))
      const [h, w] = [y + 0.008 * (f.random() - 0.5), 0.003 + 0.004 * f.random()]
      const t = h + 0.008 * (f.random() - 0.5)
      f.quad([x, h - w, -0.055], [e, t - w, -0.055], [e, t, -0.0535], [x, h, -0.0535])
      f.quad([x, h, -0.0535], [e, t, -0.0535], [e, t + w, -0.055], [x, h + w, -0.055])
      x = e + 0.05 * f.random()
    }
  }
}
// A small yellow sash that opens, deep in its frame.
export function sash(f: Form, l: number, r: number, y0: number, y1: number, lace = false) {
  const [w, z] = [0.044, -0.13]
  f.use('oak', yellow, f.vary(0.05))
  f.board([1, 0, 0], () => {
    f.box((l + r) / 2, y0, z, r - l, w + 0.012, 0.05, 0.006)
    f.box((l + r) / 2, y1 - w, z, r - l, w, 0.05, 0.006)
  })
  f.board([0, 1, 0], () => {
    for (const x of [l + w / 2, r - w / 2]) f.box(x, y0, z, w, y1 - y0, 0.05, 0.006)
  })
  f.use('pane', 0x6f7c80)
  f.quad([l + w, y0 + w, z], [r - w, y0 + w, z], [r - w, y1 - w, z], [l + w, y1 - w, z])
  if (lace) curtain(f, l + w, r - w, y0 + w, y1 - w, z - 0.05)
}
// A gathered white curtain.
export function curtain(
  f: Form,
  l: number,
  r: number,
  y0: number,
  y1: number,
  z: number,
  hex = 0xbdb8aa,
) {
  f.use('plaster', hex)
  const n = Math.max(6, Math.round((r - l) / 0.014))
  const fold = (i: number) => 0.011 * Math.sin(i * 1.7 + Math.sin(i * 0.6)) + 0.004 * Math.sin(i * 0.37)
  for (let i = 0; i < n; i++) {
    const [a, b] = [l + ((r - l) * i) / n, l + ((r - l) * (i + 1)) / n]
    f.quad(
      [a, y0, z + fold(i)],
      [b, y0, z + fold(i + 1)],
      [b, y1, z + 0.5 * fold(i + 1)],
      [a, y1, z + 0.5 * fold(i)],
    )
  }
}
// A great pane of glass in a thin dark frame over the plinth.
export function pane(
  f: Form,
  l: number,
  r: number,
  y0: number = plinth,
  y1: number = beam[0],
  z = -0.1,
) {
  f.use('oak', timber, 0.8)
  const w = 0.034
  f.board([1, 0, 0], () => {
    f.box((l + r) / 2, y0, z, r - l, w, 0.05, 0.005)
    f.box((l + r) / 2, y1 - w, z, r - l, w, 0.05, 0.005)
  })
  f.board([0, 1, 0], () => {
    for (const x of [l + w / 2, r - w / 2]) f.box(x, y0, z, w, y1 - y0, 0.05, 0.005)
  })
  f.use('pane', 0x8d989a)
  f.quad([l + w, y0 + w, z], [r - w, y0 + w, z], [r - w, y1 - w, z], [l + w, y1 - w, z])
  // The boarded floor of the window, a little below the glass.
  f.use('oak', 0x6d655a, 0.8)
  f.board([1, 0, 0], () => f.box((l + r) / 2, y0 - 0.02, z - 0.2, r - l, 0.03, 0.42, 0.003))
}
export function base(f: Form, l: number, r: number, face = -0.02) {
  f.use('stucco', cement, f.vary(0.03))
  f.box((l + r) / 2, -0.1, face - 0.1, r - l, plinth + 0.1, 0.2, 0.012)
}
const rows = [low, high] as const

// North front, x west from the corner post.
function north(f: Form) {
  const W = house.west
  // The floor beam in two pieces, the upper one standing out.
  balk(f, post.a, W, floor[0], floor[1], 0.0, 0.26, 0.92)
  balk(f, post.a, W, floor[1] + 0.004, floor[2], 0.03, 0.3)
  balk(f, post.a, W, top[0], top[1], 0.02, 0.26)
  balk(f, 3.5, 3.72, floor[2], top[0], 0.0, 0.24)
  balk(f, 4.5, 4.78, 0, floor[0], 0.015, 0.3)
  balk(f, 4.5, 4.74, floor[2], top[0], 0.015, 0.26)
  balk(f, 6.14, W, -0.05, 6.0, 0.03, 0.3)
  // Green slabs with a rail between them.
  balk(f, 3.72, 4.5, rail[0], rail[1], -0.015)
  balk(f, 4.74, 6.14, rail[0], rail[1], -0.008)
  slabOf(f, 3.7, 4.52, panel[0] - 0.01, panel[1] + 0.02)
  slabOf(f, 3.7, 4.52, rail[1] - 0.01, top[0] + 0.02)
  slabOf(f, 4.72, 6.16, panel[0] - 0.01, panel[1] + 0.02)
  balk(f, 4.74, 6.14, mid[0], mid[1], -0.012)
  balk(f, 4.74, 6.14, high[1], top[0] + 0.02, -0.02)
  const lights = [
    [4.74, 5.1],
    [5.26, 5.61],
    [5.78, 6.14],
  ]
  for (const [y0, y1] of rows) {
    balk(f, 5.1, 5.26, y0 - 0.01, y1 + 0.01, -0.012, 0.17)
    balk(f, 5.61, 5.78, y0 - 0.01, y1 + 0.01, -0.012, 0.17)
    for (const [l, r] of lights) sash(f, l, r, y0, y1)
  }
  // The show window with three little lights over it.
  base(f, 4.78, 6.14)
  balk(f, 4.78, 6.14, beam[0], beam[1], -0.01)
  pane(f, 4.78, 6.14)
  for (const [l, r] of [
    [4.86, 5.17],
    [5.3, 5.62],
    [5.75, 6.06],
  ])
    sash(f, l, r, small[0], small[1])
  for (const [l, r] of [
    [4.77, 4.86],
    [5.17, 5.3],
    [5.62, 5.75],
    [6.06, 6.15],
  ])
    balk(f, l, r, small[0] - 0.01, small[1] + 0.01, -0.012, 0.17)
  f.at(5.46, plinth, -0.32, 0, () => shoes(f, 1.2, 'heap'))
  railing(f, post.a, 3.5)
  braces(f, post.a, 1)
  gable(f)
  f.at(0, 0, 0, 0, () => sign(f, 0.032))
  pegs(
    f,
    [
      [3.58, 2.98],
      [3.64, 2.9],
      [4.58, 2.98],
      [4.68, 2.92],
      [6.22, 2.98],
      [6.32, 2.92],
      [3.58, 3.88],
      [4.6, 3.88],
      [6.24, 3.88],
      [4.6, 4.54],
      [6.24, 4.54],
      [3.6, 5.33],
      [4.62, 5.33],
      [6.26, 5.33],
      [4.62, 2.12],
      [6.26, 2.12],
    ],
    0.034,
  )
}
// The gable: a band of short uprights with dark gaps, then white plaster up to the roof.
function gable(f: Form) {
  const under = (a: number) => roof.east(a) - 0.2
  const W = house.west
  const [y0, y1] = [top[1], 6.0]
  f.use('oak', dark)
  f.quad([0.6, y0, -0.17], [W, y0, -0.17], [W, y1 + 0.05, -0.17], [0.6, y1 + 0.05, -0.17])
  const start = 0.55
  for (let a = start; a < 6.1; a += 0.318) {
    const t = Math.min(y1, under(a + 0.08) + 0.05)
    if (t > y0 + 0.04) balk(f, a, a + 0.168, y0, t, -0.03, 0.12)
  }
  balk(f, (y1 - 5.38) / 0.486 - 0.12, W, y1, y1 + 0.13, 0.0, 0.2)
  const peak = roof.ridge
  const line: [number, number][] = [
    [(y1 + 0.13 - 5.38) / 0.486, y1 + 0.12],
    [W - 0.1, y1 + 0.12],
    [6.55, 6.14],
    [peak, under(peak) + 0.02],
  ]
  f.use('roughcast', 0xc8c3b4)
  const hole: [number, number][] = [
    [2.46, 6.16],
    [3.42, 6.16],
    [3.42, 6.62],
    // The slope of the roof takes its corner.
    [2.57, 6.62],
    [2.46, 6.565],
  ]
  f.slab(line, -0.12, 0.08, [hole])
  f.use('oak', dark)
  f.quad([2.4, 6.1, -0.22], [3.5, 6.1, -0.22], [3.5, 6.7, -0.22], [2.4, 6.7, -0.22])
  for (const x of [2.46, 3.38]) balk(f, x, x + 0.04, 6.13, 6.62, -0.06, 0.1, 0.9)
}
// East front, x from the corner post towards the pharmacy is negative.
function east(f: Form) {
  const S = -house.south
  balk(f, S, -post.b, floor[0], floor[1], 0.0, 0.26, 0.92)
  balk(f, S, -post.b, floor[1] + 0.004, floor[2], 0.03, 0.3)
  balk(f, S, -post.b, top[0], top[1], 0.02, 0.26)
  balk(f, S, -6.34, -0.05, top[0], 0.02, 0.3)
  balk(f, -5.29, -5.05, -0.02, floor[0], 0.0, 0.26)
  balk(f, -5.29, -5.05, floor[2], top[0], 0.0, 0.26)
  balk(f, -3.84, -3.62, -0.02, floor[0], 0.01, 0.3)
  balk(f, -3.84, -3.62, floor[2], top[0], 0.01, 0.26)
  const openings = [
    [-6.34, -5.99],
    [-5.85, -5.31],
    [-5.05, -4.58],
    [-4.39, -3.84],
  ]
  const bays = [
    [-6.34, -5.29],
    [-5.05, -3.84],
  ]
  for (const [l, r] of bays) {
    for (const [y0, y1, out] of [
      [rail[0], rail[1], -0.008],
      [mid[0], mid[1], -0.012],
      [high[1], top[0] + 0.02, -0.02],
      [beam[0], beam[1], -0.01],
    ])
      balk(f, l, r, y0, y1, out)
    slabOf(f, l - 0.02, r + 0.02, panel[0] - 0.01, panel[1] + 0.02)
    base(f, l, r)
  }
  for (const [l, r] of [
    [-5.99, -5.85],
    [-4.58, -4.39],
  ]) {
    for (const [y0, y1] of [...rows, small]) balk(f, l, r, y0 - 0.01, y1 + 0.01, -0.012, 0.17)
  }
  for (const [l, r] of openings) {
    for (const [y0, y1] of [...rows, small]) sash(f, l, r, y0, y1)
  }
  // One wide pane beside the corner, and a narrower one behind a broad post by the pharmacy.
  balk(f, -6.34, -5.93, plinth, beam[0], -0.03, 0.14, 1.25)
  for (const [l, r] of [
    [-5.95, -5.29],
    [-5.05, -3.84],
  ]) {
    pane(f, l, r)
    f.at((l + r) / 2, plinth, -0.3, 0, () => shoes(f, r - l - 0.12, 'row'))
  }
  railing(f, -3.62, -post.b)
  braces(f, -post.b, -1)
  pegs(
    f,
    [
      [-6.4, 2.98],
      [-6.48, 2.9],
      [-5.2, 2.98],
      [-5.12, 2.92],
      [-3.76, 2.98],
      [-3.68, 2.92],
      [-6.42, 3.88],
      [-5.17, 3.88],
      [-3.72, 3.88],
      [-5.17, 4.54],
      [-6.42, 4.54],
      [-3.72, 5.33],
      [-5.17, 5.33],
      [-6.42, 5.33],
      [-3.72, 2.12],
      [-5.17, 2.12],
    ],
    0.034,
  )
}
// Flat boards on edge under a broad handrail.
function railing(f: Form, l: number, r: number) {
  balk(f, l, r, 3.84, 3.99, 0.015, 0.15)
  balk(f, l, r, floor[2] - 0.01, floor[2] + 0.05, -0.02, 0.12)
  const n = Math.round((r - l) / 0.236)
  for (let i = 0; i < n; i++) {
    const x = l + ((i + 0.5) * (r - l)) / n
    balk(f, x - 0.066, x + 0.066, floor[2], 3.85, -0.03, 0.045, 0.95)
  }
}
// Struts from the corner post under the floor beam and under the eaves.
function braces(f: Form, x: number, way: number) {
  f.use('oak', timber, 0.95)
  for (const [foot, head, run] of [
    [1.95, floor[0], 0.74],
    [4.5, top[0], 0.68],
  ]) {
    const a: XYZ = [x - way * 0.05, foot - 0.05, -0.12],
      b: XYZ = [x + way * run, head + 0.05, -0.12]
    f.board([b[0] - a[0], b[1] - a[1], 0], () => f.bar(a, b, 0.15, 0.13))
  }
}
function cornerPost(f: Form) {
  onNorth(f, () => {
    f.use('oak', timber, 1.06)
    f.board([0, 1, 0], () => f.box(post.a / 2, -0.05, -post.b / 2, post.a, top[1] + 0.05, post.b, 0.018))
  })
  toyCase(f)
}
// The oblique front, x away from the corner.
function wing(f: Form) {
  const L = oblique.long
  balk(f, 0, L, floor[0], floor[1], 0.0, 0.26, 0.92)
  balk(f, 0, L, floor[1] + 0.004, floor[2], 0.02, 0.28)
  balk(f, 0, L, rail[0], rail[1], 0.0, 0.22)
  balk(f, 0, L, high[1], top[1], 0.01, 0.24)
  balk(f, -0.02, 0.17, -0.05, top[1], 0.0, 0.26)
  balk(f, L - 0.19, L, -0.05, top[1], 0.015, 0.26)
  balk(f, 1.57, 1.9, -0.05, floor[0], 0.01, 0.26)
  balk(f, 1.57, 1.9, floor[2], high[1], 0.005, 0.24)
  for (const [l, r] of [
    [3.4, 3.62],
    [4.3, 4.62],
    [6.1, 6.35],
  ])
    balk(f, l, r, floor[2], rail[0], -0.005, 0.2)
  for (const [l, r] of [
    [0.15, 1.57],
    [1.9, 3.4],
    [3.62, 4.3],
    [4.62, 6.1],
    [6.35, 7.91],
  ])
    slabOf(f, l - 0.02, r + 0.02, panel[0] - 0.01, panel[1] + 0.02)
  // Upper windows: one row of lights between green, a tall slab at its middle.
  const lights = [
    [0.27, 0.61],
    [0.83, 1.19],
    [1.24, 1.55],
    [2.65, 2.99],
    [3.21, 3.57],
    [3.83, 4.06],
    [4.23, 4.48],
    [6.22, 6.51],
    [6.83, 7.04],
    [7.32, 7.6],
  ]
  let x = 0.17
  for (const [l, r] of lights) {
    if (l - x > 0.3 && x > 1) {
      if (x < 1.7) slabOf(f, 1.88, l - 0.1, rail[1] - 0.01, high[1] + 0.02)
      else slabOf(f, x + 0.1, l - 0.1, rail[1] - 0.01, high[1] + 0.02)
      balk(f, x, x + 0.12, rail[1], high[1] + 0.02, -0.01)
      balk(f, l - 0.12, l, rail[1], high[1] + 0.02, -0.01)
    } else balk(f, x - 0.01, l + 0.01, rail[1], high[1] + 0.02, -0.01)
    for (const [y0, y1] of rows) sash(f, l, r, y0, y1)
    balk(f, l - 0.01, r + 0.01, mid[0], mid[1], -0.012)
    x = r
  }
  balk(f, x, L - 0.18, rail[1], high[1] + 0.02, -0.01)
  // The first bay belongs to the shoe shop.
  base(f, 0.15, 1.58)
  balk(f, 0.17, 1.57, beam[0], beam[1], -0.01)
  pane(f, 0.17, 1.57)
  for (const [l, r] of [
    [0.27, 0.6],
    [0.72, 1.04],
    [1.16, 1.48],
  ])
    sash(f, l, r, small[0], small[1])
  for (const [l, r] of [
    [0.16, 0.27],
    [0.6, 0.72],
    [1.04, 1.16],
    [1.48, 1.58],
  ])
    balk(f, l, r, small[0] - 0.01, small[1] + 0.01, -0.012, 0.17)
  f.at(0.87, plinth, -0.32, 0, () => shoes(f, 1.2, 'row'))
}

const place = ([a, b]: P): P => [corner.x - a, corner.z + b]
// Walk the walls of the porch. Each comes with its length, x to the right as seen from the porch.
function walls(f: Form, line: readonly P[], fn: (long: number, i: number) => void) {
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [place(line[i - 1]), place(line[i])]
    const long = Math.hypot(q[0] - p[0], q[1] - p[1])
    f.at(p[0], 0, p[1], (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, () => fn(long, i))
  }
}
// The porch below and the balcony above it stand on one plan.
function recess(f: Form) {
  const { slab } = heights
  const floorOf: P[] = [[0, 0], ...porch].map(([a, b]): P => place([a, b]))
  f.use('stone', 0xaba493)
  deck(f, floorOf, -0.05, slab)
  onNorth(f, () => f.box(2.27, -0.1, -0.05, 4.54, 0.1 + slab, 0.1, 0.01))
  onEast(f, () => f.box(-1.82, -0.1, -0.05, 3.64, 0.1 + slab, 0.1, 0.01))
  // What lies above stops short of the faces of the corner post.
  const inside = [[0.05, 0.05] as P, [0.05, 3.67] as P, ...porch.slice(1, -1), [4.8, 0.05] as P].map(
    place,
  )
  f.use('oak', 0x5d5046, 0.8)
  deck(f, inside, floor[1], floor[2] - 0.05)
  // Both ceilings are flat, dark below and pale brown above.
  f.use('plaster', 0x211c1b)
  deck(f, inside, floor[0] + 0.02, floor[0] + 0.04)
  f.use('plaster', 0x5a504a)
  deck(f, inside, top[0] + 0.02, top[0] + 0.04)

  walls(f, porch, (long, i) => {
    const flat = (l: number, r: number, y0: number, y1: number, z = 0) =>
      f.quad([l, y0, z], [r, y0, z], [r, y1, z], [l, y1, z])
    const strip = (x: number, w = 0.05) =>
      balk(f, x - w / 2, x + w / 2, plinth - 0.02, floor[0] + 0.03, 0.02, 0.04, 0.85)
    const cemented = (l: number, r: number) => {
      f.use('stucco', cement, 1.02)
      f.box((l + r) / 2, 0, 0, r - l, plinth, 0.05, 0.008)
    }
    const picture = i === 3 || i === 5
    f.use('stucco', blue, f.vary(0.02))
    if (!picture) flat(0, long, plinth - 0.02, floor[0] + 0.03)
    flat(0, long, floor[2] - 0.05, top[0] + 0.03)
    if (i === 3) {
      // The window across the cut corner.
      cemented(0, long)
      for (const x of [0.05, long - 0.05])
        balk(f, x - 0.05, x + 0.05, plinth - 0.02, floor[0] + 0.03, 0.02, 0.2)
      balk(f, 0.1, long - 0.1, beam[0], beam[1], 0.01, 0.2)
      pane(f, 0.1, long - 0.1, plinth, beam[0], -0.03)
      curtain(f, 0.14, long - 0.14, plinth + 0.03, 1.72, -0.16, 0x77787a)
      f.use('metal', 0x8d7a45)
      f.tube(
        [
          [0.12, 1.73, -0.16],
          [long - 0.12, 1.73, -0.16],
        ],
        0.007,
        6,
      )
      const m = long / 2
      balk(f, m - 0.24, m + 0.24, beam[1], floor[0] + 0.03, -0.0, 0.16)
      for (const [l, r] of [
        [0.1, m - 0.24],
        [m + 0.24, long - 0.1],
      ])
        sash(f, l, r, beam[1] + 0.01, floor[0] + 0.03)
    } else if (i === 5) door(f, long)
    else {
      cemented(0, long)
      if (i !== 4) strip(long - 0.025)
      if (i === 6 || i === 1) strip(i === 1 ? 0.24 : 0.025)
    }
    if (i > 1 && i < 6) strip(0.0)
  })
}
// The shop door in a wall of black boards, with two yellow lights and MAGASIN DE VENTE over it.
function door(f: Form, long: number) {
  const x = (a: number) => a - 3.29
  const black = 0x171518
  const [l, r] = [x(3.55), x(4.72)]
  balk(f, 0, l, 0, floor[0] + 0.03, 0.02, 0.1, 1, black)
  balk(f, r, long, 0, floor[0] + 0.03, 0.02, 0.1, 1, black)
  balk(f, l, r, 2.03, 2.2, 0.02, 0.1, 1, black)
  balk(f, x(4.02), x(4.22), 2.2, floor[0] + 0.03, 0.02, 0.1, 1, black)
  for (const [a, b] of [
    [l, x(4.02)],
    [x(4.22), r],
  ])
    sash(f, a, b, 2.2, floor[0] + 0.03)
  // The two leaves, shut.
  const mid = (l + r) / 2
  for (const [a, b] of [
    [l, mid],
    [mid, r],
  ]) {
    const [c, d] = [a + 0.09, b - 0.09]
    balk(f, a + 0.003, c, 0.04, 2.03, -0.02, 0.05, 1, black)
    balk(f, d, b - 0.003, 0.04, 2.03, -0.02, 0.05, 1, black)
    for (const [y0, y1] of [
      [0.04, 0.55],
      [0.986, 1.037],
      [1.465, 2.03],
    ])
      balk(f, c, d, y0, y1, -0.024, 0.045, 1, black)
    f.use('oak', black, 0.8)
    f.board([0, 1, 0], () => {
      f.box((c + d) / 2, 0.14, -0.024, d - c - 0.08, 0.32, 0.012, 0.005)
      f.box((c + d) / 2, 1.56, -0.024, d - c - 0.08, 0.38, 0.012, 0.005)
    })
    for (const [y0, y1] of [
      [0.55, 0.986],
      [1.037, 1.465],
    ]) {
      curtain(f, c, d, y0, y1, -0.075)
      f.use('pane', 0x9aa3a3)
      f.quad([c, y0, -0.045], [d, y0, -0.045], [d, y1, -0.045], [c, y1, -0.045])
    }
  }
  f.use('metal', 0x9a8248)
  f.at(mid - 0.045, 1.01, -0.02, 0, () => {
    f.box(0, -0.09, 0.004, 0.03, 0.18, 0.006, 0.002)
    f.tube(
      [
        [0, 0.02, 0.005],
        [0, 0.02, 0.045],
        [-0.085, 0.015, 0.05],
      ],
      0.008,
      7,
    )
  })
  f.use('oak', 0x86693a)
  letters(f, 'MAGASIN', x(3.63) + 0.31, 2.07, 0.022, 0.62, 0.077, 0.013, 0.003)
  letters(f, 'DE', x(3.63) + 0.72, 2.075, 0.022, 0.09, 0.05, 0.009, 0.003)
  letters(f, 'VENTE', x(3.63) + 0.93, 2.07, 0.022, 0.27, 0.077, 0.013, 0.003)
}
// Dark boards behind every window, so that nothing invented is seen through the glass.
function lining(f: Form) {
  const inner: P[][] = [
    [
      [0.02, house.south - 0.13],
      [0.75, house.south - 0.13],
      [0.75, 3.72],
      [0.02, 3.72],
    ],
    [[4.84, 0.02], [4.84, 0.75], [6.2, 0.75], along(7.95, -0.75), along(7.95, -0.02)],
  ]
  f.use('oak', dark)
  for (const line of inner)
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [place(line[i - 1]), place(line[i])]
      f.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 5.4, q[1]], [p[0], 5.4, p[1]])
    }
  // Behind the curtained window of the porch and the lights over the door.
  const line: P[] = [
    [1.6, 3.1],
    [1.95, 3.3],
    [2.95, 2.12],
    [4.79, 2.12],
    [4.79, 1.76],
  ]
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [place(line[i - 1]), place(line[i])]
    f.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 2.75, q[1]], [p[0], 2.75, p[1]])
  }
  f.use('oak', dark)
  for (const y of [floor[0] + 0.05, 5.3]) {
    // Ceilings of the dark rooms.
    for (const quad of [
      [
        [0, 3.7],
        [0, 6.5],
        [1.2, 6.5],
        [1.2, 3.7],
      ],
      [
        [4.85, 0.05],
        [4.85, 1.2],
        [6.3, 1.2],
        [6.38, 0.05],
      ],
      [along(0, -0.05), along(0, -1.2), along(8, -1.2), along(8, -0.05)],
    ] as P[][])
      deck(f, quad.map(place), y, y + 0.02)
  }
}
