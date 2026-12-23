import { Color, Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { bush, grassPlot } from '../gardens.ts'
import { chair } from '../life/index.ts'
import type { P } from './alsace.ts'
import { arched, box, cut, move } from './espagneTile.ts'
import { back, corner, east, eave, entry, first, gallery, lean, north, notch, partition, pier, pool, porch, post, second, stair, storey } from './grecePlan.ts'
import { cement as stain, flake, sheet, trodden, washed } from './greceStain.ts'
import { noise } from './coaster.ts'
import { seated } from './greceRelief.ts'
import { creeperGarden, creeperStems, hangingThreads, porchRoses, potGarden } from './greceCreeper.ts'
import { shrub } from './shrub.ts'
import { wear } from './wear.ts'

// The Greek pavilion by Costas Skyrianos: a plastered island house with horseshoe arches on
// moulded beams, an outer stair and eaves of pointed tiles. The east and north sides follow the
// plate A45553, the south and west sides A47119S, both laid flat by their solved cameras.
const lime = 0xefe6d3
const foot = 0xb1b0ab
// The wall ends by the steps are bare cement, stained by the weather in A45553.
const cement = 0xd2cbbf
// Against the wash beside them, measured in the same shade.
const green = 0x5b675e
const faded = 0x949b95
const frame = 0xf1ebdd
const tan = 0xb5a793
const tread = 0xa3a09a
const plinth = 0.85

// Each wall is drawn from outside, with its face on z = 0. x runs along the wall: to the
// east on the south side, to the north on the east side, to the south on the west side and
// to the west on the north side.
const toEast = (f: Form, x: number, fn: () => void) => f.at(x, 0, 0, -90, fn)
const toWest = (f: Form, x: number, fn: () => void) => f.at(x, 0, 0, 90, fn)
const toSouth = (f: Form, z: number, fn: () => void) => f.at(0, 0, z, 0, fn)
const toNorth = (f: Form, z: number, fn: () => void) => f.at(0, 0, z, 180, fn)

// The walls are drawn in one tone and stained as a whole at the end, so that no seam shows.
const even = () => 1
function plaster(f: Form, l: number, b: number, r: number, t: number, holes: P[][] = [], deep = 0.24, colour = lime) {
  cut(f, [l, b, r, t], holes, deep, even, colour, undefined, 'plaster')
  if (!holes.length) return
  // The face is laid in pieces, and daylight would show as bright dots along the lines between
  // them. A second skin in one piece closes them from behind.
  const span = (h: P[]) => [Math.min(...h.map((p) => p[0])), Math.max(...h.map((p) => p[0])), Math.min(...h.map((p) => p[1])), Math.max(...h.map((p) => p[1]))]
  f.use('limewash', colour, 0.86)
  const strip = (x: number, y: number, X: number, Y: number) => {
    if (X - x > 0.001 && Y - y > 0.001) f.quad([x, y, -0.003], [X, y, -0.003], [X, Y, -0.003], [x, Y, -0.003])
  }
  for (const [L, R, B, T] of holes.map(span)) {
    const [far, high] = [0.12, Math.min(t, T + 0.12)]
    strip(Math.max(l, L - far), Math.max(b, B - far), L, high)
    strip(R, Math.max(b, B - far), Math.min(r, R + far), high)
    strip(L, T, R, high)
    strip(L, Math.max(b, B - far), R, B)
  }
}
// The grey foot of the wall, painted, with the line of the brush along its top.
function skirting(f: Form, l: number, r: number, from = 0) {
  cut(f, [l, from, r, plinth], [], 0.2, even, foot, undefined, 'plaster')
}
// An arch that closes in again below its middle, like a horseshoe.
function horseshoe(x: number, half: number, foot: number, top: number, n = 60): P[] {
  const c = top - half
  const dip = Math.min(0.75, Math.asin(Math.min(1, Math.max(0, (c - foot) / half))))
  const line: P[] = []
  for (let i = 0; i <= n; i++) {
    const a = -dip + ((Math.PI + 2 * dip) * i) / n
    line.push([x + half * Math.cos(a), c + half * Math.sin(a)])
  }
  const low = line[n]
  if (low[1] > foot + 0.01) line.push([low[0], foot], [2 * x - low[0], foot])
  return line
}

function knob(f: Form, x: number, y: number, z: number, r: number) {
  f.lathe(x, z, Array.from({ length: 9 }, (_, i) => [y - r * Math.cos((Math.PI * i) / 8), Math.max(0.0005, r * Math.sin((Math.PI * i) / 8))]), 12)
}
// White muslin gathered on a rod. It fills the pane from side to side, and its folds wander
// and open towards the hem. `lean` draws the hem aside by that much.
function gathered(f: Form, l: number, b: number, r: number, t: number, z: number, lean: number) {
  const folds: number[] = [0]
  while (folds[folds.length - 1] < r - l) folds.push(folds[folds.length - 1] + 0.02 + 0.12 * f.random() ** 1.8)
  const n = folds.length - 1,
    fine = 6,
    rows = 9
  const drift = folds.map(() => [0.25 + 1.2 * f.random(), 0.045 * (f.random() - 0.5), f.random()])
  const muslin = 0xe6e2da
  const base = new Color(muslin)
  const at = (i: number, j: number) => {
    const k = Math.min(n - 1, Math.floor(i / fine)),
      u = i / fine - k,
      down = j / rows
    const [deep, side, frill] = drift[k].map((v, m) => v + (drift[k + 1][m] - v) * u)
    const x = l + ((folds[k] + (folds[k + 1] - folds[k]) * u) / folds[n]) * (r - l)
    const wave = Math.cos(2 * Math.PI * u)
    const y = j ? t - 0.05 - (t - 0.05 - b) * ((j - 1) / (rows - 1)) : t - 0.06 * frill
    const amount = (0.007 + 0.015 * down) * deep
    const p: XYZ = [x + side * down * 1.5 + (lean > 0 ? lean * down * (r - x) : lean * down * (x - l)) / (r - l), y, z + amount * wave]
    // Light goes through one layer and is lost in the folds.
    const shade = (0.91 + 0.09 * wave) * (j === 1 ? 0.88 : 1)
    return { p, c: [base.r * shade, base.g * shade, base.b * (shade + 0.02 * (1 - wave))] as XYZ, wave: (amount * 2 * Math.PI * Math.sin(2 * Math.PI * u)) / 0.05 }
  }
  f.use('limewash', muslin)
  for (let i = 0; i < n * fine; i++)
    for (let j = 0; j < rows; j++) {
      const [p, q, s, o] = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)]
      const way = (c: { wave: number }) => new Vector3(c.wave, 0, 1).normalize()
      f.tri(p.p, q.p, s.p, [way(p), way(q), way(s)], undefined, [p.c, q.c, s.c])
      f.tri(p.p, s.p, o.p, [way(p), way(s), way(o)], undefined, [p.c, s.c, o.c])
    }
}
// Casement with a transom, white muslin behind the panes and the dark room beyond.
function casement(f: Form, l: number, b: number, r: number, t: number, z: number, curtain = true) {
  const m = (l + r) / 2,
    bar = b + (t - b) * 0.76
  f.use('plaster', frame)
  const post = (x: number, w: number, from = b, to = t) => f.box(x, from, z, w, to - from, 0.055, 0.006)
  for (const [x, w] of [[l + 0.02, 0.04], [r - 0.02, 0.04], [m, 0.05]]) post(x, w)
  for (const [y, h] of [[b, 0.045], [bar, 0.035], [t - 0.035, 0.035]]) f.box(m, y, z + 0.004, r - l - 0.02, h, 0.06, 0.006)
  // Rails of each leaf and of each light above it.
  for (const [p, q] of [[l + 0.05, m - 0.025], [m + 0.025, r - 0.05]])
    for (const [y, Y, low] of [[b + 0.04, bar, 0.045], [bar + 0.03, t - 0.035, 0.02]]) {
      f.box((p + q) / 2, y, z - 0.008, q - p + 0.02, low, 0.05, 0.004)
      f.box((p + q) / 2, Y - 0.022, z - 0.008, q - p + 0.02, 0.024, 0.05, 0.004)
    }
  f.use('pane', 0xffffff)
  f.quad([l, b, z - 0.01], [r, b, z - 0.01], [r, t, z - 0.01], [l, t, z - 0.01])
  if (curtain) {
    f.use('metal', 0x9a8f78)
    f.tube([[l, t - 0.05, z - 0.062], [r, t - 0.05, z - 0.062]], 0.006, 6)
    gathered(f, l + 0.015, b + 0.02, m + 0.005, t - 0.05, z - 0.062, 0.025 + 0.02 * f.random())
    gathered(f, m - 0.005, b + 0.02, r - 0.015, t - 0.05, z - 0.062, -0.01 - 0.015 * f.random())
  }
  f.use('plaster', 0x2d2b28)
  f.box(m, b - 0.02, z - 0.4, r - l + 0.1, t - b + 0.3, 0.02)
  f.box(m, t + 0.02, z - 0.22, r - l + 0.1, 0.02, 0.36)
  for (const x of [l - 0.03, r + 0.03]) f.box(x, b, z - 0.22, 0.02, t - b, 0.36)
}
// One leaf, painted so flat that its boards don't show. Lying open it turns its three ledges
// outward, each thin and deep enough to throw a line of shade.
function shutter(f: Form, l: number, r: number, b: number, t: number, colour = faded, ledges = true) {
  f.use('plaster', colour, f.vary(0.03))
  f.box((l + r) / 2, b, 0.034, r - l - 0.002, t - b, 0.03, 0.003)
  for (const k of ledges ? [0.125, 0.49, 0.865] : []) {
    f.use('plaster', colour, 1.06)
    f.box((l + r) / 2, b + k * (t - b) - 0.035, 0.066, r - l - 0.012, 0.07, 0.042, 0.005)
  }
  f.use('metal', 0x3a403c)
  // Pins at the hung side.
  for (const k of [0.12, 0.88]) for (const x of [l, r]) f.box(x, b + k * (t - b) - 0.035, 0.036, 0.016, 0.07, 0.03, 0.004)
}
// An iron stay hooked across the outer edge of an open leaf, and the catch under it.
function stay(f: Form, x: number, side: number, b: number, t: number) {
  const y = b + 0.36 * (t - b)
  f.use('metal', 0x33332f)
  f.tube([[x + side * 0.07, y + 0.035, 0.012], [x + side * 0.06, y + 0.03, 0.05], [x - side * 0.08, y - 0.03, 0.058], [x - side * 0.17, y - 0.065, 0.058], [x - side * 0.18, y - 0.05, 0.058]], 0.0055, 6)
  f.tube([[x - side * 0.09, b - 0.035, 0], [x - side * 0.09, b - 0.03, 0.055], [x - side * 0.09, b + 0.02, 0.06]], 0.006, 6)
}
const slate = (f: Form, l: number, r: number, y: number, out = 0.05, deep = 0.2, colour = 0xd8d2c4) => {
  f.use('stone', colour)
  f.box((l + r) / 2, y - 0.06, out - deep / 2, r - l, 0.06, deep, 0.008)
}

// The moulded end of a beam, seen from the side: two rolls, each hollowed above, upright in the
// middle and rounded under, with a sharp step between them.
const roll = (points: P[]) => {
  const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))]
  return points.slice(1).flatMap((_, i) => {
    const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    return Array.from({ length: 5 }, (_, k): P => {
      const t = k / 5
      const mix = (m: 0 | 1) => 0.5 * (2 * a[m] + (b[m] - p[m]) * t + (2 * p[m] - 5 * a[m] + 4 * b[m] - q[m]) * t * t + (3 * a[m] - p[m] - 3 * b[m] + q[m]) * t ** 3)
      return [gallery.out - mix(0), mix(1)]
    })
  })
}
const swell: P[] = [
  ...roll([[0, 3.02], [0.004, 3.0], [0.035, 2.98], [0.062, 2.945], [0.072, 2.9], [0.076, 2.85], [0.084, 2.805], [0.108, 2.772], [0.142, 2.76], [0.146, 2.76]]),
  ...roll([[0.146, 2.752], [0.15, 2.715], [0.158, 2.675], [0.178, 2.642], [0.21, 2.628], [0.225, 2.626]]),
]
function beam(f: Form, l: number, r: number, deep: number) {
  f.use('plaster', lime, 0.97)
  const line = [...swell, [-deep, 2.62], [-deep, 3.02]].map(([a, b]) => [-a, b - 0.125])
  f.at((l + r) / 2, 0, 0, -90, () => f.slab(line, -(r - l) / 2, r - l, [], true))
}

// The gallery wall with its arches, on z = 0, from `l` to `r`.
function arcade(f: Form, l: number, r: number, arches: [number, number][]) {
  const top = gallery.top
  // The wide ones on the porch side rise a little higher.
  const holes = arches.map(([x, half]) => horseshoe(x, half, gallery.spring, half > 0.75 ? 3.83 : 3.78))
  plaster(f, l, gallery.spring, r, top, holes, 0.22)
  f.use('plaster', lime, 0.9)
  f.at(0, 0, -0.22, 180, () => f.slab([[-r + 0.2, gallery.spring], [-l - 0.02, gallery.spring], [-l - 0.02, top], [-r + 0.2, top]], 0, 0, holes.map((h) => h.map(([x, y]) => [-x, y]))))
  // The slab that closes the parapet.
  f.use('stone', 0xc9c1b0)
  f.box((l + r) / 2, top, -0.13, r - l + 0.06, 0.05, 0.33, 0.012)
}

function south(f: Form) {
  const { out, glass, base } = gallery
  toSouth(f, 0, () => {
    plaster(f, 0, plinth, corner, eave, [box(1.32, plinth, 2.07, 2.07)])
    skirting(f, 0, 1.32)
    skirting(f, 2.07, corner)
    f.use('plaster', lime, 0.9)
    for (const x of [1.27, 2.12]) f.box(x, 0, -0.13, 0.1, plinth, 0.24)
    // The small door, a dark leaf turned in.
    f.use('plaster', 0x2a2825)
    f.box(1.7, 0, -0.6, 0.95, 2.2, 0.02)
    f.at(2.03, 0, -0.1, 62, () =>
      f.board([0, 1, 0], () => {
        for (let i = 0; i < 5; i++) {
          f.use('wood', 0x4a3a30, f.vary(0.1))
          f.box(-0.07 - i * 0.14, 0.06, 0, 0.136, 1.98, 0.035, 0.004)
        }
      }),
    )
    slate(f, 1.22, 2.17, 0.08, 0.12, 0.4)
    // The low wall under the gallery with its pale sill.
    plaster(f, corner, plinth, partition.l, base)
    skirting(f, corner, partition.l)
    slate(f, corner, partition.l + 0.02, base + 0.065, 0.06, 0.34, 0xe5e0d3)
  })
  // Hall windows at the back of the gallery.
  toSouth(f, glass, () => {
    const [a, b, c]: P[] = [[corner + 0.12, 5.75], [6.4, 7.35], [7.35, partition.l]]
    plaster(f, corner, base, partition.l, 4.2, [box(a[0], base + 0.05, a[1], 2.55), box(b[0], base + 0.05, c[1] - 0.08, 2.55)], 0.16)
    for (const [l, r] of [a, b, [c[0], c[1] - 0.08]]) casement(f, l, base + 0.05, r, 2.55, -0.1, false)
    // Dark mouldings round both openings.
    f.use('wood', 0x8d8371)
    for (const [l, r] of [a, [b[0], c[1] - 0.08]]) {
      f.box((l + r) / 2, 2.55, 0.02, r - l + 0.14, 0.07, 0.05, 0.008)
      for (const x of [l - 0.035, r + 0.035]) f.box(x, base + 0.05, 0.02, 0.07, 1.36, 0.05, 0.008)
    }
  })
  f.use('stone', 0xb9b09f)
  f.quad([corner, base, glass], [corner, base, 0], [partition.l, base, 0], [partition.l, base, glass])
  // The gallery wall, its beams and the terrace.
  toSouth(f, out, () => arcade(f, corner - 0.16, east + out, southArches))
  for (const [l, r] of southBeams) toSouth(f, 0, () => beam(f, l, r, r > 10 ? 0.1 : -glass))
  toSouth(f, back, () => {
    const doors: P[] = [[4.9, 5.9], [9.1, 10.1]]
    plaster(f, corner, storey, east, eave, doors.map(([l, r]) => box(l, storey, r, 7.2)))
    for (const [l, r] of doors) casement(f, l, storey + 0.02, r, 7.2, -0.16)
  })
}
const southArches: [number, number][] = [[4.57, 0.7], [6.16, 0.66], [7.74, 0.65], [9.5, 0.64]]
const southBeams: P[] = [[3.35, 3.86], [5.28, 5.5], [6.82, 7.09], [8.36, 8.77], [10.14, 10.9]]
const eastArches: [number, number][] = [[0.95, 0.82], [3.0, 0.815]]

function eastSide(f: Form) {
  const { out } = gallery
  toEast(f, east, () => {
    const [n, s] = [-notch.z, -porch.z]
    plaster(f, s, plinth, n, storey, [box(5.045, 1.535, 6.1, 3.04)])
    skirting(f, s, n)
    shutter(f, 5.045, 5.57, 1.535, 3.04, green, false)
    shutter(f, 5.58, 6.1, 1.535, 3.04, green, false)
    slate(f, 5.05, 6.11, 1.535, 0.07)
    // No daylight through the crack between the leaves.
    f.use('plaster', 0x2d2b28)
    f.box(5.5725, 1.5, -0.04, 1.1, 1.6, 0.02)
    plaster(f, -back, storey, n, eave, [box(2.49, storey, 3.505, 7.17), box(5.5, 5.485, 6.58, 7.21)], 0.36)
    casement(f, 2.49, storey + 0.02, 3.505, 7.17, -0.27)
    casement(f, 5.5, 5.485, 6.58, 7.21, -0.24)
    slate(f, 5.5, 6.57, 5.485, 0.07)
    shutter(f, 4.93, 5.475, 5.506, 7.24)
    shutter(f, 6.56, 7.105, 5.506, 7.24)
    stay(f, 4.93, -1, 5.506, 7.24)
    // The parapet of the porch window, with its box of pelargoniums.
    plaster(f, -porch.mid[0], plinth, s, 1.1)
    skirting(f, -porch.mid[0], s)
    slate(f, -porch.mid[0] - 0.02, s + 0.01, 1.165, 0.05, 0.36, 0xe5e0d3)
  })
  toEast(f, east + out, () => arcade(f, -out, -gallery.end, eastArches))
  // Iron spout of the terrace.
  f.use('zinc', 0x6b6a66)
  f.bar([east + out - 0.02, 4.35, -2.0], [east + out + 0.26, 4.325, -1.98], 0.09, 0.035)
  const face = 0.35
  for (const [l, r] of [[-out, 0.12], [1.765, 2.175], [3.8, -gallery.end]]) toEast(f, east, () => beam(f, l, r, face))
  // Closed ends of the two gallery walls.
  toNorth(f, gallery.end, () => plaster(f, -east - out, gallery.spring, -east + 0.02, gallery.top))
  toWest(f, corner - 0.16, () => plaster(f, -0.02, gallery.spring, out, gallery.top))
  // Piers between the openings.
  const square = (x0: number, x1: number, z0: number, z1: number, top = 4.2) => {
    f.at((x0 + x1) / 2, 0, (z0 + z1) / 2, 0, () => {
      const [w, d] = [(x1 - x0) / 2, (z1 - z0) / 2]
      for (let k = 0; k < 4; k++) {
        const [a, b] = k % 2 ? [d, w] : [w, d]
        f.at(0, 0, 0, 90 * k, () => f.at(0, 0, b, 0, () => {
          plaster(f, -a, plinth, a, top)
          skirting(f, -a, a)
        }))
      }
    })
  }
  square(pier.l, east, pier.z, 0.02)
  square(east - 0.36, east, ...porch.mid)
  square(partition.l, partition.r, porch.z - 0.2, partition.z, 4.2)
  // The end of the gallery is closed: A45553 looks through the porch on two solid walls.
  square(partition.l, 9.6, partition.z - 0.04, -0.06, 4.2)
  // Where a low wall runs into a pier or a corner, a strip behind keeps the joint shut.
  for (const z of [porch.mid[0], porch.z]) {
    f.use('limewash', lime, 0.86)
    f.box(east - 0.053, plinth, z, 0.1, z === porch.z ? 2 : 0.35, 0.1)
    f.use('limewash', foot, 0.86)
    f.box(east - 0.053, 0, z, 0.1, plinth, 0.1)
  }
  // Porch: floor, north wall and the door of the hall.
  f.use('stone', 0xbab2a2)
  f.box((partition.r + east) / 2, 0, porch.z / 2 + 0.03, east - partition.r + 0.06, porch.floor, -porch.z + 0.1, 0.012)
  toSouth(f, porch.z, () => {
    plaster(f, partition.r, plinth, east, 4.2)
    skirting(f, partition.r, east, porch.floor)
  })
  toEast(f, partition.r + 0.005, () => doorLeaves(f, 2.5, 3.5, porch.floor, 2.4))
  // Underside of the terrace.
  f.use('plaster', lime, 0.72)
  f.box((corner + east) / 2, 4.18, (porch.z - 0.2) / 2 + 0.05, east - corner + 0.06, 0.1, -porch.z + 0.3)
  f.use('stone', 0xb0a897)
  f.quad([corner, storey, 0.02], [east + 0.02, storey, 0.02], [east + 0.02, storey, back], [corner, storey, back])
  f.quad([east, storey, back], [east + 0.02, storey, back], [east + 0.02, storey, -4.2], [east, storey, -4.2])
  toEast(f, corner, () => plaster(f, 0, storey, -back, eave))
}
// Two brown leaves with a carved lozenge each.
function doorLeaves(f: Form, l: number, r: number, b: number, t: number) {
  const m = (l + r) / 2
  f.board([0, 1, 0], () => {
    for (const [p, q] of [[l, m - 0.004], [m + 0.004, r]]) {
      const [w, c] = [q - p, (p + q) / 2]
      f.use('oak', 0x4b362a)
      f.box(c, b, 0.02, w, t - b, 0.04, 0.005)
      f.use('oak', 0x553d30)
      for (const y of [b, b + (t - b) * 0.46, t - 0.12]) f.box(c, y, 0.05, w - 0.01, 0.12, 0.022, 0.005)
      for (const x of [p + 0.05, q - 0.05]) f.box(x, b, 0.048, 0.1, t - b, 0.02, 0.005)
      for (const y of [b + (t - b) * 0.27, b + (t - b) * 0.74]) {
        const [u, v] = [w / 2 - 0.12, (t - b) * 0.13]
        for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) f.bar([c + i * u, y, 0.045], [c, y + j * v, 0.045], 0.03, 0.02)
        knob(f, c, y, 0.045, 0.03)
      }
    }
  })
}

// Two small windows upstairs and the full height of the stair window, from the air photograph
// D-117_0024 (9 October 1925), good to about 15 cm. Their panes are inferred.
const upstairs = [
  [-6.25, 6.1, -5.6, 7.4],
  [-4.6, 6.3, -3.6, 7.4],
] as const
function westSide(f: Form) {
  toWest(f, 0, () => {
    plaster(f, north, plinth, 0, eave, [
      box(-1.97, 4.05, -1.27, 7.2),
      box(-6.2, 1.72, -4.5, 3.4),
      ...upstairs.map(([l, b, r, t]) => box(l, b, r, t)),
    ])
    skirting(f, north, 0)
    slate(f, -2.02, -1.22, 4.05, 0.06)
    // Ribbed glass in the stair window.
    f.use('glass', 0xc4c6c0)
    for (let i = 0; i < 14; i++) f.box(-1.945 + i * 0.05, 4.05, -0.2, 0.046, 3.15, 0.012, 0.004)
    for (const [l, b, r, t] of upstairs) {
      casement(f, l, b, r, t, -0.18, false)
      slate(f, l - 0.05, r + 0.05, b, 0.06)
    }
    casement(f, -6.2, 1.72, -4.5, 3.4, -0.18)
    slate(f, -6.26, -4.44, 1.72, 0.07)
    shutter(f, -4.46, -3.62, 1.74, 3.4, faded)
    shutter(f, -7.08, -6.24, 1.74, 3.4, faded)
  })
}

function northSide(f: Form) {
  toNorth(f, north, () => {
    // Loggia over the porch, and a window with green shutters.
    const l = -notch.x
    plaster(f, l, storey, 0, eave, [box(-5.47, storey, -3.54, 7.11), box(-1.7, 5.88, -0.78, 7.14)], 0.3)
    plaster(f, l, plinth, 0, storey, [box(-5.95, plinth, -4.1, 2.95)], 0.3)
    skirting(f, l, -5.95, 0)
    skirting(f, -4.1, 0)
    casement(f, -1.7, 5.88, -0.78, 7.14, -0.2)
    slate(f, -1.73, -0.75, 5.88, 0.07)
    shutter(f, -2.44, -1.72, 5.9, 7.19)
    shutter(f, -0.76, -0.04, 5.9, 7.19)
    // Porch: walls, floor and door.
    f.use('plaster', lime, 0.8)
    for (const x of [-5.95, -4.1]) f.box(x + (x < -5 ? -0.05 : 0.05), 0, -0.3, 0.1, 2.95, 0.6)
    f.at(0, 0, -0.55, 0, () => doorLeaves(f, -5.9, -4.15, entry.floor, 2.95))
  })
  // The balcony on its two consoles, with the arch between them.
  toNorth(f, entry.z, () => {
    const [l, r] = [-notch.x, -entry.l]
    const arch = horseshoe(-4.92, 0.87, 2.76, 3.75)
    plaster(f, l, 2.76, r, 5.12, [arch])
    f.use('plaster', lime, 0.8)
    f.at(0, 0, -0.24, 180, () => f.slab([[-r, 2.76], [-l, 2.76], [-l, 5.12], [-r, 5.12]], 0, 0, [arch.map(([x, y]) => [-x, y])]))
    f.use('stone', 0xcfc7b6)
    f.box((l + r) / 2, 5.12, -0.1, r - l + 0.12, 0.08, 0.36, 0.012)
    // It turns the corner and runs back to the wall. The far side is taken to match.
    for (const [x, out] of [[l, -1], [r, 1]]) f.box(x + out * -0.121, 5.121, -0.24, 0.36, 0.08, 0.7, 0.012)
    sign(f, (l + r) / 2)
  })
  const deep = entry.z - north
  const profile: P[] = [
    [0, 2.76], [0, 2.675], [-0.03, 2.664], [-0.066, 2.646], [-0.104, 2.618], [-0.138, 2.58], [-0.17, 2.53], [-0.198, 2.473], [-0.222, 2.435], [-0.25, 2.406], [-0.3, 2.378], [-0.367, 2.361],
    [-0.37, 2.33], [-0.381, 2.285], [-0.4, 2.245], [-0.428, 2.217], [-0.47, 2.19], [deep - 0.05, 2.19], [deep - 0.05, 2.76],
  ]
  f.use('plaster', lime)
  // Turned so that the profile's first number runs out from the wall to the north.
  for (const x of [entry.l + 0.25, notch.x - 0.25]) f.at(x, 0, entry.z, -90, () => f.slab(profile.map(([a, b]) => [a, b]), -0.25, 0.5, [], true))
  toEast(f, notch.x, () => plaster(f, -north, 2.76, -entry.z, 5.12))
  toWest(f, entry.l, () => plaster(f, entry.z, 2.76, north, 5.12))
  f.use('stone', 0xb0a897)
  f.box((entry.l + notch.x) / 2, 4.18, (entry.z + north) / 2, notch.x - entry.l - 0.02, storey - 4.18, north - entry.z - 0.02)
  // Steps to the porch.
  f.use('stone', 0xcdc5b4)
  entry.steps.forEach((z, i) => f.box((entry.from + entry.to) / 2, 0, (north + 0.1 + z) / 2, entry.to - entry.from + 0.2 * i, entry.floor - 0.15 * i, north + 0.1 - z, 0.012))
  // Loggia at the head of the stair: arch to the east, and its inner walls.
  toEast(f, notch.x, () => {
    plaster(f, -notch.z, storey, -north, eave, [move(arched(0.58, storey, 6.5, 7.06, 60), 7.8205)], 0.22)
    plaster(f, -notch.z, plinth, -north, storey)
    skirting(f, -notch.z, -north)
  })
  f.use('stone', 0xb0a897)
  f.quad([corner, storey, notch.z], [notch.x, storey, notch.z], [notch.x, storey, north], [corner, storey, north])
  f.use('plaster', lime, 0.9)
  f.box((corner + notch.x) / 2 - 0.1, 8.06, (north + notch.z) / 2 + 0.12, notch.x - corner, 0.3, notch.z - north - 0.04)
  toNorth(f, notch.z, () => {
    plaster(f, -notch.x, storey, -corner, 8.1)
    doorLeaves(f, -4.46, -3.56, storey, 7.1)
  })
  toEast(f, corner, () => plaster(f, -notch.z, storey, -north - 0.3, 8.1))
  toSouth(f, north + 0.3, () => plaster(f, corner, storey, notch.x, 8.1, [box(3.54, storey, 5.47, 7.11)], 0.02))
  // The long wall beside the stair.
  toNorth(f, notch.z, () => {
    plaster(f, -east, 0, -notch.x, eave)
    f.at(-9.66, 6.2, 0, 0, () => seated(f, 0xe9e2d3))
  })
}
// The arms of Greece. The plate shows five upright strokes on either side and a crowned shield.
// What the strokes spell cannot be read, so they stay strokes.
function sign(f: Form, x: number) {
  f.use('plaster', 0xf2ecdf)
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) f.box(x + side * (0.58 + 0.18 * i), 4.28, 0.02, 0.04, 0.17, 0.045, 0.004)
  f.use('plaster', 0xe6dfcf)
  const shield: P[] = [[-0.4, 0.2], [0.4, 0.2], [0.4, 0.0], [0.31, -0.17], [0, -0.3], [-0.31, -0.17], [-0.4, 0.0]]
  f.at(x, 4.6, 0, 0, () => {
    f.slab(shield.map(([p, q]) => [p, q]), 0, 0.07)
    f.use('plaster', 0x57524a)
    f.slab(shield.map(([p, q]) => [p * 0.84, q * 0.84 + 0.004]), 0.07, 0.004)
    f.use('plaster', 0xe6dfcf)
    f.box(0, -0.24, 0.078, 0.12, 0.42, 0.012, 0.004)
    f.box(0, -0.04, 0.078, 0.66, 0.1, 0.012, 0.004)
    // Crown of five hoops under a cross.
    f.box(0, 0.22, 0.05, 0.36, 0.05, 0.1, 0.01)
    for (const s of [-1, -0.45, 0.45, 1]) f.tube([[0.16 * s, 0.26, 0.05], [0.19 * s, 0.33, 0.06], [0.12 * s, 0.38, 0.05], [0, 0.39, 0.05]], 0.014, 5)
    knob(f, 0, 0.41, 0.05, 0.025)
    f.box(0, 0.42, 0.05, 0.02, 0.07, 0.02)
    f.box(0, 0.45, 0.05, 0.07, 0.02, 0.02)
  })
}
// The stepped parapets of the outer stair.
function parapets(f: Form) {
  const { l, r, outer, turn } = stair
  // Parapets as plastered blocks, each with a soft edge and a grey foot.
  const wall = (x0: number, x1: number, n: number, s: number, h: number, grey = false) => {
    f.use('plaster', lime, f.vary(0.035))
    f.box((x0 + x1) / 2, 0, (n + s) / 2, x1 - x0, h, s - n, 0.02)
    if (!grey) return
    f.use('plaster', foot, f.vary(0.03))
    f.box((x0 + x1) / 2, 0, (n + s) / 2, x1 - x0 + 0.004, plinth, s - n + 0.004, 0.01)
  }
  // Heights and ends measured on A45553: a level run, a step up, and three posts up the second flight.
  wall(r, outer, -9.69, -8.835, 2.465, true)
  wall(r, outer, -8.835, notch.z, 2.845, true)
  const flank = -8.81
  for (const [x0, x1, h] of [[8.98, l, 2.875], [7.65, 8.98, 3.31], [6.9, 7.65, 4.1], [notch.x + 0.02, 6.9, 4.92]]) wall(x0, x1, flank, turn + 0.1, h)
}
// The outer stair and its cheeks of bare cement.
function steps(f: Form) {
  const { l, r, outer, foot: z0, turn, top, round } = stair
  round.at.forEach(([cx, cz, q, near], i) => {
    const y = (i + 1) * round.rise
    // Half rounds with a rubbed nosing, closed at the back by the first straight step.
    const at = (u: number, rad: number, h: number): XYZ => [cx - rad * Math.cos(Math.PI * (1 - u)) * (u < 0.5 ? near / q : 1), h, cz - rad * Math.sin(Math.PI * (1 - u))]
    const around = Math.round((Math.PI * q) / 0.022)
    // Rubbed deeper in some places than in others.
    const rub = (u: number) => 0.012 + 0.016 * noise(u * q * 14 + 9 * i, 4)
    sheet(f, 'stone', tread, (u, v) => at(u, q, (y - rub(u)) * v), around, 9, (_, u, v) => trodden(u * q * 3.14 + 5 * i, (i + v) * round.rise, true, v))
    sheet(f, 'stone', tread, (u, v) => at(u, q - rub(u) * v, y - rub(u) * (1 - v)), around, 1, (_, u) => trodden(u * q * 3.14 + 5 * i, 1, false).map((k) => 1.06 * k) as [number, number, number])
    // The tread runs in under the next step.
    const inner = i < 2 ? round.at[i + 1][2] - 0.28 : 0
    sheet(f, 'stone', tread, (u, v) => at(u, (q - rub(u)) * (1 - v) + inner * v, y), around, i < 2 ? 9 : 20, ([a, , b]) => trodden(a * 1.3, b * 1.3, false))
  })
  const from = 3 * round.rise
  for (let i = 0; i < first; i++) {
    const [a, b] = [z0 + ((turn - z0) * i) / (first - 1), turn]
    f.use('stone', 0xaaa59b, f.vary(0.05))
    f.box((l + r) / 2, 0, (a + Math.max(b, a + 0.05)) / 2 + (i === first - 1 ? 0.3 : 0), r - l, from + ((top - from) * (i + 1)) / first, Math.max(b - a, 0.05) + (i === first - 1 ? 0.6 : 0), 0.008)
  }
  f.box((l + r) / 2, 0, (turn + notch.z) / 2, r - l, top, notch.z - turn, 0.008)
  const run = (l - notch.x) / (second - 1)
  for (let i = 0; i < second; i++) {
    f.use('stone', 0xd2cab9, f.vary(0.04))
    const x = l - run * i
    f.box((x + notch.x - 0.1) / 2, 0, (turn + 0.1 + notch.z) / 2, x - notch.x + 0.1, top + ((storey - top) * (i + 1)) / second, notch.z - turn - 0.1, 0.008)
  }
  // The other cheek of the stair, bare cement like the curved wall.
  // Its far end leans, wide at the ground.
  bare(f, l - 0.48, l, -10.044, -9.02, 0, 2.08, 0.82)
  // The small thuya in its square cement pot at the turn of the stair.
  bare(f, l - 0.37, l, -9.67, -9.24, 2.08, 2.51)
  // It is ragged: a loose spire of upright sprays, pale at the tips, that hangs over the far rim.
  const spray = (x: number, z: number, y: number, h: number, r: number, pale: number) =>
    shrub(f, { x, z, y, rx: r, rz: r, h, square: 2, crown: 0.94, foot: 0.5, leaf: 0.034, density: 2600, colours: pale ? [0x47592f, 0x66783f, 0x7f9150, 0x94a45f] : [0x26351f, 0x33472a, 0x435a34, 0x566d3e] })
  const tub: P = [l - 0.2, -9.5]
  spray(...tub, 2.44, 1.16, 0.22, 0)
  for (let i = 0; i < 22; i++) {
    const [a, k] = [i * 2.4, Math.sqrt((i + 0.5) / 22)]
    const y = 2.5 + 0.62 * (1 - k) + 0.12 * f.random()
    spray(tub[0] + 0.24 * k * Math.cos(a), tub[1] + 0.25 * k * Math.sin(a), y, 0.5 + 0.34 * (1 - k) + 0.12 * f.random(), 0.075 + 0.035 * f.random(), y > 2.82 ? 1 : 0)
  }
  for (const [dx, dz, y, h] of [[-0.24, -0.27, 2.12, 0.85], [-0.1, -0.29, 2.2, 0.7], [-0.27, -0.12, 2.15, 0.8], [0.02, -0.27, 2.34, 0.6]]) spray(tub[0] + dx, tub[1] + dz, y, h, 0.11, 0)
  buttress(f)
}
// A block of bare cement, stained on every side.
function bare(f: Form, l: number, r: number, n: number, s: number, b: number, t: number, lean = 0) {
  const up = Math.max(2, Math.round((t - b) / 0.05))
  const side = (x0: number, z0: number, x1: number, z1: number, dark: number) =>
    sheet(f, 'plaster', cement, (u, v) => [x0 + (x1 - x0) * u - (lean * (1 - v) * (r - x0 - (x1 - x0) * u)) / (r - l), b + (t - b) * v, z0 + (z1 - z0) * u], Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.05)), up, ([x, y, z]) => stain(x * 1.1 - z + 200, y, dark))
  side(r, s, r, n, 0.1)
  side(r, n, l, n, 0.4)
  side(l, n, l, s, 0.3)
  side(l, s, r, s, 0.3)
  sheet(f, 'plaster', cement, (u, v) => [l + (r - l) * u, t, s + (n - s) * v], 8, 8, ([x, , z]) => stain(x - z + 230, 2))
}
// The wall end by the first step: it leans back at the top and sweeps down to a low kerb.
function buttress(f: Form) {
  const rows = [
    [0, 11.95, -8.31], [0.35, 11.95, -8.37], [0.375, 11.94, -8.385], [0.38, 11.94, -9.12], [0.398, 11.94, -9.28], [0.46, 11.94, -9.39], [0.6, 11.94, -9.475],
    [0.8, 11.94, -9.533], [1.1, 11.935, -9.575], [1.46, 11.93, -9.614], [1.66, 11.79, -9.612], [1.84, 11.65, -9.606], [1.99, 11.53, -9.6], [2.035, 11.49, -9.6], [2.055, 11.465, -9.615], [2.06, 11.435, -9.64],
  ]
  // The corner by the steps leans out a little too.
  const end = (h: number) => -9.94 - 0.04 * Math.min(1, h / 1.4)
  const n = end(0.6),
    // Twice as thick as the wall behind it.
    w = 10.66
  const at = (t: number) => {
    const i = Math.min(rows.length - 2, Math.floor(t))
    const [p, a, b, q] = [rows[Math.max(0, i - 1)], rows[i], rows[i + 1], rows[Math.min(rows.length - 1, i + 2)]]
    const u = t - i
    // Straight below the sweep, then a smooth curve, and straight again above the crease where
    // the wall starts to lean.
    return a.map((v, k) => (i < 4 || i > 9 ? v + (b[k] - v) * u : 0.5 * (2 * v + (b[k] - p[k]) * u + (2 * p[k] - 5 * v + 4 * b[k] - q[k]) * u * u + (3 * v - p[k] - 3 * b[k] + q[k]) * u ** 3)))
  }
  const last = rows.length - 1
  const kerb = 0.2
  // A band of the wall between two heights, each side stained for itself. The foot is painted grey.
  const band = (from: number, to: number, steps: number, colour: number) => {
    const y = (v: number) => from + (to - from) * v
    const painted = colour === foot
    const tint = (u: number, h: number, dark: number): [number, number, number] => {
      const [r, g, b] = stain(u, painted ? h + 0.9 : h, dark)
      return painted ? [r, r, r] : [r, g, b]
    }
    // Damp under the pale lip of the kerb.
    const under = (z: number, h: number) => (h < 0.4 && z > -9.3 ? 1 - 0.4 * Math.max(0, 1 - (0.4 - h) / 0.12) * noise(z * 6 + 80, 3) : 1)
    sheet(f, 'plaster', colour, (u, v) => {
      const [h, x, s] = at(y(v))
      return [x, h, s + (end(h) - s) * u]
    }, 66, steps, ([, h, z]) => tint(z + 30, h, 0).map((k) => k * under(z, h)) as [number, number, number])
    sheet(f, 'plaster', colour, (u, v) => {
      const [h, x] = at(y(v))
      return [x + (w - x) * u, h, end(h)]
    }, 34, steps, ([x, h]) => tint(x + 60, h, 0.45))
    sheet(f, 'plaster', colour, (u, v) => {
      const [h, , s] = at(y(v))
      return [w, h, end(h) + (s - end(h)) * u]
    }, 8, steps, ([, h, z]) => tint(z + 90, h, 0.3))
    sheet(f, 'plaster', colour, (u, v) => {
      const [h, x, s] = at(y(v))
      return [w + (x - w) * u, h, s]
    }, 8, steps, ([x, h, z]) => tint(x + z + 120, h, 0.3))
  }
  band(0, kerb / 0.35, 7, foot)
  band(kerb / 0.35, 1, 6, cement)
  for (let i = 1; i < last; i++) band(i, i + 1, Math.max(2, Math.ceil(Math.hypot(rows[i + 1][0] - rows[i][0], rows[i + 1][2] - rows[i][2]) / 0.035)), cement)
  const [y, x, s] = rows[last]
  sheet(f, 'plaster', cement, (u, v) => [w + (x - w) * u, y, s + (end(y) - s) * v], 16, 16, ([p, , q]) => stain(p + q + 150, 2))
  // The lip of the kerb has lost its skin and shows white: a torn band over the edge.
  const skin = (h: number) => {
    const i = Math.max(1, rows.findIndex(([q]) => q >= h))
    const [[a, p], [c, q]] = [rows[i - 1], rows[i]]
    return p + ((q - p) * (h - a)) / (c - a)
  }
  const face = (z: number, h: number, out: number): XYZ => [skin(h) + out, h, z]
  // Seen from outside, z runs to the left.
  const near = (u: number, v: number, out: number) => face(-u, v, out)
  sheet(f, 'plaster', 0xf3eee3, (u, v) => {
    const z = -8.39 - 0.93 * u
    const end = Math.min(1, 14 * u, 5 * (1 - u))
    const gap = noise(u * 17, 21) < 0.3 ? 0.15 : 1
    const torn = end * gap * (0.45 + 1.1 * noise(u * 26, 3) * noise(u * 9, 8) + 0.5 * noise(u * 90, 5) - 0.5 * noise(u * 47, 1))
    const top = at(3)[0] + (u > 0.9 ? (u - 0.9) * 0.1 : 0)
    const down = 0.034 * Math.max(0.02, torn),
      in_ = 0.05 * Math.max(0.02, end * (0.5 + 0.8 * noise(u * 31, 12)))
    return ([[11.9415, top - 0.006 - down], [11.943, top - 0.005], [11.938, top + 0.0025], [11.938 - in_, top + 0.0022]] as const).map(([x, y]): XYZ => [x, y, z])[Math.round(v * 3)]
  }, 200, 3, ([, h, z]) => {
    const k = 0.96 + 0.1 * noise(z * 50, h * 90)
    return [k, k, k * 0.98]
  })
  // Lichen and pits by the corner, read from the plate laid flat: along the wall, height, radius.
  for (const [p, q, r] of lichen) {
    flake(f, near, p, q, r * 1.35, r * (1 + 0.5 * f.random()), 0xd0c8b3)
    if (r > 0.014) flake(f, near, p - r * 0.7, q - r * 0.8, r * 0.5, r * 0.45, 0xcfc6b0)
  }
  // Around the largest spots the lichen has spread into one another.
  for (let i = 0; i < 26; i++) {
    const [p, q, r] = lichen[i % 6]
    flake(f, near, p + 0.07 * (f.random() - 0.5), q + 0.07 * (f.random() - 0.5), r * (0.35 + 0.5 * f.random()), r * (0.3 + 0.45 * f.random()), i % 3 ? 0xc6bda7 : 0xd6cdb8)
  }
  // The corner itself is rubbed and nicked.
  for (let h = 0.1; h < 1.5; h += 0.05 + 0.12 * f.random()) flake(f, near, -n - 0.014, h, 0.005 + 0.004 * f.random(), 0.008 + 0.014 * f.random(), 0xc9bfaa)
}
const lichen: [number, number, number][] = [
  [9.77, 0.335, 0.018], [9.805, 0.31, 0.02], [9.685, 0.282, 0.017], [9.822, 0.282, 0.02], [9.655, 0.268, 0.013], [9.75, 0.142, 0.014],
  [9.725, 0.108, 0.009], [9.47, 0.1, 0.008], [9.9, 0.43, 0.012], [9.905, 0.36, 0.013], [9.86, 0.315, 0.01], [9.71, 0.32, 0.01],
  [9.915, 0.225, 0.013], [9.83, 0.45, 0.009], [9.895, 0.15, 0.01], [9.92, 0.29, 0.009], [9.61, 0.33, 0.007], [9.35, 0.13, 0.006],
]

// Outline of the walls under the eaves, clockwise from the north-west corner as seen from above.
const plan: P[] = [[0, north], [notch.x, north], [notch.x, notch.z], [east, notch.z], [east, back], [corner, back], [corner, 0], [0, 0]]
// A post just inside each corner. Two walls cut into pieces of their own meet there, and daylight
// would show between them as a row of bright dots.
function corners(f: Form) {
  f.use('limewash', lime, 0.86)
  const inset = 0.103
  plan.forEach(([x, z], i) => {
    const [[a, b], [c, d]] = [plan[(i + plan.length - 1) % plan.length], plan[(i + 1) % plan.length]]
    // In the corner of the stair the walls already lie over one another.
    if ((x - a) * (d - z) - (z - b) * (c - x) < 0) return
    f.box(x + inset * Math.sign(a - x + (c - x)), plinth, z + inset * Math.sign(b - z + (d - z)), 0.2, eave - plinth, 0.2)
  })
}
// Eaves of three courses of tiles set cornerwise, so that points and hollows change places.
function eaves(f: Form) {
  const step = 0.17,
    high = 0.066
  plan.forEach((a, i) => {
    const b = plan[(i + 1) % plan.length]
    const next = plan[(i + 2) % plan.length],
      last = plan[(i + plan.length - 1) % plan.length]
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]]
    const long = Math.hypot(dx, dz)
    // 1 where the wall turns outward, -1 in a re-entrant corner.
    const bend = (p: P, q: P, r: P) => Math.sign((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]))
    const [start, end] = [bend(last, a, b), bend(a, b, next)]
    // From outside, x runs against the clock.
    const turn = (Math.atan2(-dz, -dx) * 180) / Math.PI
    f.at(a[0], 0, a[1], turn, () => {
      const [l, r] = [-long, 0]
      f.use('plaster', lime, 0.96)
      f.box((l + r) / 2, eave - 0.07, 0.012, long, 0.07, 0.04, 0.008)
      for (let k = 0; k < 3; k++) {
        const y = eave + k * high,
          out = 0.03 + 0.1 * k,
          tip = out + 0.13
        const [L, R] = [l - (end > 0 ? out : -out), r + (start > 0 ? out : -out)]
        const n = Math.round((R - L) / step),
          w = (R - L) / n
        f.use('tile', k ? 0x9a8a78 : 0xcfc5b4)
        f.quad([L, y, -0.05], [R, y, -0.05], [R, y, out + 0.02], [L, y, out + 0.02])
        f.quad([L, y, out], [R, y, out], [R, y + high, out], [L, y + high, out])
        for (let j = k % 2 ? 0 : -0.5; j < n; j++) {
          const x = L + (j + 0.5) * w
          if (x < L - 0.01 || x > R + 0.01) continue
          const [p, q] = [Math.max(L, x - w / 2), Math.min(R, x + w / 2)]
          f.use('tile', tan, f.vary(0.16))
          const t = tip + 0.01 * (f.random() - 0.5)
          f.quad([p, y, out], [x, y, t], [x, y + high - 0.006, t], [p, y + high - 0.006, out])
          f.quad([x, y, t], [q, y, out], [q, y + high - 0.006, out], [x, y + high - 0.006, t])
          f.use('tile', 0x9a8a78, f.vary(0.1))
          f.tri([p, y, out], [q, y, out], [x, y, t])
          f.tri([p, y + high - 0.006, out], [x, y + high - 0.006, t], [q, y + high - 0.006, out])
        }
      }
      // White board and the first tiles of the roof.
      const y = eave + 3 * high,
        out = 0.4
      const [L, R] = [l - (end > 0 ? out : -out), r + (start > 0 ? out : -out)]
      f.use('plaster', 0xddd5c5)
      f.box((L + R) / 2, y, out / 2 - 0.02, R - L, 0.055, out + 0.04, 0.008)
    })
  })
}
// The roof rises alike from every side, so its height is the distance to the nearest eave,
// measured square to the walls. Hips, valleys and ridges follow from that.
const over = 0.45
const eavesLine = plan.map(([x, z], i): P => {
  const [a, c] = [plan[(i + plan.length - 1) % plan.length], plan[(i + 1) % plan.length]]
  const way = ([p, q]: P, [r, t]: P): P => [Math.sign(t - q), -Math.sign(r - p)]
  const [u, v] = [way(a, [x, z]), way([x, z], c)]
  return [x + over * (u[0] + v[0]), z + over * (u[1] + v[1])]
})
function nearest(x: number, z: number) {
  let least = Infinity,
    within = false
  eavesLine.forEach(([a, b], i) => {
    const [c, d] = eavesLine[(i + 1) % eavesLine.length]
    const gap = (v: number, p: number, q: number) => Math.max(0, Math.min(p, q) - v, v - Math.max(p, q))
    least = Math.min(least, Math.max(gap(x, a, c), gap(z, b, d)))
    if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) within = !within
  })
  return within ? least : 0
}
const slant = Math.tan((19 * Math.PI) / 180)
const terracotta = [0x957868, 0xa08877, 0x876a5b, 0xaa9789, 0x907b6e, 0x7d6558]
function roof(f: Form) {
  const y0 = eave + 0.31
  const clay = () => f.use('tile', terracotta[Math.floor(f.random() * terracotta.length)], f.vary(0.12))
  eavesLine.forEach(([a, b], i) => {
    const [c, d] = eavesLine[(i + 1) % eavesLine.length]
    const long = Math.hypot(c - a, d - b)
    const [ux, uz] = [(c - a) / long, (d - b) / long]
    // Inward, since the line runs with the clock as seen from above.
    const [vx, vz] = [-uz, ux]
    const n = Math.round((long + 6) / 0.2),
      wide = (long + 6) / n
    let before = 0
    for (let k = 0; k < n; k++) {
      const t = -3 + (k + 0.5) * wide
      const own = (q: number) => Math.abs(nearest(a + ux * t + vx * q, b + uz * t + vz * q) - q) < 0.004
      let from = -1,
        to = -1
      for (let q = 0.02; q < 6; q += 0.04) {
        if (own(q)) {
          if (from < 0) from = q
          to = q
        } else if (from >= 0) break
      }
      if (from < 0.05) from = 0
      if (to - from < 0.05) {
        before = 0
        continue
      }
      to += 0.04
      const at = (side: number, q: number, up: number): XYZ => [a + ux * (t + side) + vx * q, y0 + q * slant + up, b + uz * (t + side) + vz * q]
      const [g, h] = [-wide / 2 - 0.01, wide / 2 + 0.01]
      f.use('tile', 0x5a463b)
      f.quad(at(h, from, -0.012), at(g, from, -0.012), at(g, to, -0.012), at(h, to, -0.012))
      for (let q = from; q < to; q += 0.36) {
        const e = Math.min(to, q + 0.4),
          rad = wide * 0.47,
          lift = 0.014 + 0.012 * f.random()
        clay()
        for (let m = 0; m < 5; m++) {
          const [p, r] = [(m * Math.PI) / 5, ((m + 1) * Math.PI) / 5]
          const on = (w: number, l: number, u: number, o: number) => at(o * Math.cos(w), l, u + o * Math.sin(w))
          f.quad(on(p, q, lift, rad), on(r, q, lift, rad), on(r, e, 0, rad * 0.86), on(p, e, 0, rad * 0.86))
          f.quad(on(p, q, lift, rad - 0.016), on(r, q, lift, rad - 0.016), on(r, q, lift, rad), on(p, q, lift, rad))
          // At the eave one looks up into the tile, and at the hollow one that lies beside it.
          if (q > 0) continue
          f.quad(on(p, q, lift, rad - 0.016), on(p, e, 0, rad * 0.86 - 0.016), on(r, e, 0, rad * 0.86 - 0.016), on(r, q, lift, rad - 0.016))
          const pan = (w: number, l: number, o: number) => at(wide / 2 + o * Math.cos(w), l, 0.012 - 0.5 * o * Math.sin(w))
          f.quad(pan(r, q - 0.02, rad), pan(p, q - 0.02, rad), pan(p, e, rad), pan(r, e, rad))
          f.quad(pan(p, q - 0.02, rad - 0.018), pan(r, q - 0.02, rad - 0.018), pan(r, e, rad - 0.018), pan(p, e, rad - 0.018))
          f.quad(pan(r, q - 0.02, rad - 0.018), pan(p, q - 0.02, rad - 0.018), pan(p, q - 0.02, rad), pan(r, q - 0.02, rad))
        }
      }
      // Tiles in mortar along the ridge, where neighbours end at one height.
      if (Math.abs(before - to) < 0.03 && to > 0.6) {
        clay()
        f.tube([at(-wide, to, 0.03), at(0.03, to, 0.03)], 0.1, 8)
      }
      before = to
    }
    // And down the hip from the corner.
    if (nearest(a + ux * 0.3 + vx * 0.3, b + uz * 0.3 + vz * 0.3) > 0.29) {
      // Mortar closes the lowest one.
      f.use('plaster', 0xcfc5b4)
      knob(f, a + (ux + vx) * 0.05, y0 + 0.055, b + (uz + vz) * 0.05, 0.097)
      for (let q = 0.06; q < 6 && nearest(a + (ux + vx) * q, b + (uz + vz) * q) > q - 0.01; q += 0.24) {
        const p = (r: number, up: number): XYZ => [a + (ux + vx) * r, y0 + r * slant + 0.03 + up, b + (uz + vz) * r]
        clay()
        f.tube([p(q - 0.04, 0.02), p(q + 0.24, 0)], 0.1, 8)
      }
    }
  })
}

// Stone basin and block of the fountain. The crouching figure by Caracos on top is still open.
function fountain(f: Form) {
  const { l, r, n, s, rim } = pool
  const [x, z, w, d] = [(l + r) / 2, (n + s) / 2, r - l, s - n]
  f.use('stone', 0xcfc6b2)
  f.box(x, 0, s - 0.1, w, rim, 0.2, 0.015)
  f.box(x, 0, n + 0.1, w, rim, 0.2, 0.015)
  f.box(l + 0.1, 0, z, 0.2, rim, d, 0.015)
  f.use('stone', 0x4d554a)
  f.quad([l + 0.2, 0.05, s - 0.2], [r, 0.05, s - 0.2], [r, 0.05, n + 0.2], [l + 0.2, 0.05, n + 0.2])
  f.use('glass', 0x5d6a60)
  f.quad([l + 0.2, 0.27, s - 0.2], [r, 0.27, s - 0.2], [r, 0.27, n + 0.2], [l + 0.2, 0.27, n + 0.2])
  f.use('stone', 0xd2c8b2)
  for (const q of [n + 0.1, s - 0.1]) {
    f.box(-0.45, rim, q, 0.3, 0.17, 0.18, 0.03)
    f.at(-0.6, rim + 0.17, q, 90, () => f.lathe(0, 0, [[0, 0.09], [0.03, 0.085], [0.07, 0.05], [0.09, 0]], 12))
  }
  // The block with its sunk panel, facing west.
  toWest(f, -0.75, () => {
    const panel = box(-2.64, 0.86, -1.68, 1.09)
    f.use('stone', 0xd6ccb6)
    f.slab([[-2.8, 0], [-1.55, 0], [-1.55, 1.18], [-2.8, 1.18]], -0.05, 0.05, [panel.map(([p, q]) => [p, q])])
    f.use('stone', 0xc6bca6)
    f.quad([-2.66, 0.84, -0.045], [-1.66, 0.84, -0.045], [-1.66, 1.11, -0.045], [-2.66, 1.11, -0.045])
  })
  f.use('stone', 0xd6ccb6)
  f.box(-0.37, 0, -2.175, 0.66, 1.18, 1.25, 0.012)
}
// Low fence of hooped wire on thin posts round the beds.
function hoops(f: Form, line: P[]) {
  const wire = 0xa3a49b
  f.use('metal', wire)
  for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1], line[i]]
    const long = Math.hypot(c - a, d - b),
      n = Math.max(1, Math.round(long / 0.075))
    const at = (t: number, y: number): XYZ => [a + (c - a) * t, y, b + (d - b) * t]
    f.bar(at(0, 0), at(0, 0.4), 0.012, 0.012)
    f.bar(at(0, 0.36), at(1, 0.36), 0.007, 0.007)
    f.bar(at(0, 0.05), at(1, 0.05), 0.005, 0.005)
    for (let k = 0; k < n; k++) {
      const [p, q] = [k / n, (k + 2) / n]
      if (q <= 1) f.tube([at(p, 0.36), at(p + 0.16 / n, 0.42), at((p + q) / 2, 0.45), at(q - 0.16 / n, 0.42), at(q, 0.36)], 0.0032, 3)
      // Diamonds of the mesh.
      const m = (k + 3) / n
      if (m <= 1) {
        f.bar(at(k / n, 0.05), at(m, 0.36), 0.004, 0.004)
        f.bar(at(m, 0.05), at(k / n, 0.36), 0.004, 0.004)
      }
    }
  }
}
const bedSouth: P[] = [[3.0, 0.02], [2.5, 0.5], [2.75, 1.1], [3.4, 1.35], [8.9, 1.35], [9.3, 1.1], [9.35, 0.02]]
const bedCorner: P[] = [[-0.02, -1.0], [-1.2, -1.0], [-1.75, -0.6], [-1.75, 0.95], [-1.35, 1.35], [0.3, 1.35], [0.95, 1.05], [1.15, 0.5], [0.95, 0.02], [-0.02, 0.02]]
const bedWest: P[] = [[-0.02, -3.32], [-1.6, -3.32], [-1.75, -3.6], [-1.65, -9.7], [-1.2, -10.4], [0.1, -10.75], [1.5, -10.6], [2.4, -10.25], [2.78, -9.8], [2.78, -9.0], [-0.02, -9.0]]

// Pits in the plaster, read from A45553: along the wall, height, radius.
const pits: Record<'house' | 'gallery' | 'tower', [number, number, number][]> = {
  house: [[-4.86, 3.755, 0.013], [-4.8, 3.914, 0.007], [-4.57, 6.448, 0.009], [-8.3, 2.7, 0.008]],
  gallery: [[-1.47, 3.797, 0.017], [-2.12, 4.467, 0.008]],
  tower: [[-9.116, 3.491, 0.02], [-9.158, 3.44, 0.014], [-9.124, 3.213, 0.018], [-9.145, 3.087, 0.016], [-9.13, 3.33, 0.009], [-9.687, 4.846, 0.012], [-8.748, 4.255, 0.01]],
}
function marks(f: Form) {
  for (const [x, list] of [[east, pits.house], [east + gallery.out, pits.gallery], [notch.x, pits.tower]] as const)
    for (const [z, y, r] of list) flake(f, (u, v, out) => [x + out, v, -u], -z, y, r, r * 0.85, 0x5d574c)
  // What drips from the spout has left a grey tongue on the wall.
  const x = east + gallery.out + 0.0025
  const wide = (v: number) => 0.03 + 0.05 * v + 0.008 * noise(v * 7, 2)
  sheet(f, 'plaster', lime, (u, v) => [x, 3.95 + 0.37 * v, -2 + wide(v) * (1 - 2 * u)], 8, 24, (_, u, v) => {
    const k = 0.97 - 0.42 * (1 - (2 * u - 1) ** 2) * v ** 0.8 * (0.6 + 0.6 * noise(u * 5, v * 3))
    return [k, k, k]
  })
}

export function grece() {
  const f = new Form(80)
  south(f)
  eastSide(f)
  westSide(f)
  northSide(f)
  corners(f)
  parapets(f)
  // Curtains and frames stand further in and stay clean.
  wear(f, 'plaster', 0.34, (x, y, z) => (nearest(x, z) > over + 0.21 && y > storey ? 1 : washed(x, y, z, plinth)))
  steps(f)
  eaves(f)
  roof(f)
  fountain(f)
  hoops(f, [...bedSouth.slice(1, -1)])
  hoops(f, [[-1.65, -3.9], [-1.75, -1.0], [-1.75, 0.95], [-1.35, 1.35], [0.3, 1.35], [0.95, 1.05]])
  pots(f)
  evergreens(f)
  return f
}
// Clay pots of pelargoniums up the stair.
const potted: [number, number, number][] = [[6.72, 4.92, -8.63], [7.4, 4.1, -8.63], [8.1, 3.31, -8.62], [8.77, 3.31, -8.64]]
function pots(f: Form) {
  for (const [x, y, z] of potted) {
    f.use('tile', 0xb98a6e, f.vary(0.1))
    f.lathe(x, z, [[y, 0.085], [y + 0.17, 0.12], [y + 0.17, 0.135], [y + 0.215, 0.135], [y + 0.215, 0.115], [y + 0.18, 0.1]], 16)
  }
}
function evergreens(f: Form) {
  const dark = [0x24382a, 0x2f4733, 0x3c573c, 0x4d6a48]
  // The plants about the fountain and gallery.
  shrub(f, { x: -0.36, z: -3.2, rx: 0.3, rz: 0.3, h: 2.72, square: 2, crown: 0.6, foot: 0.8, leaf: 0.04, density: 1500, colours: dark })
  // The yew beside the fountain: upright shoots that fan out from a narrow foot, never clipped.
  for (let i = 0; i < 17; i++) {
    const [a, r] = [i * 2.4, 0.09 + 0.3 * Math.sqrt(i / 17)]
    const h = 1.95 - 0.75 * r * r * 6 + 0.35 * f.random()
    shrub(f, { x: -0.45 + r * Math.cos(a), z: -0.98 + r * Math.sin(a), y: 0.3 + 0.5 * r, rx: 0.13, rz: 0.13, h, square: 2, crown: 0.5, foot: 0.45, leaf: 0.055, density: 1300, colours: dark })
  }
  shrub(f, { x: 3.72, z: 0.4, rx: 0.37, rz: 0.34, h: 1.6, square: 2.2, crown: 0.5, foot: 0.85, leaf: 0.05, density: 1300, colours: dark })
  // A small conifer either side of the round pier.
  for (const [x, z, h] of [[10.75, 0.62, 2], [12.6, -0.69, 1.95]]) shrub(f, { x, z, rx: 0.26, rz: 0.26, h, square: 2, crown: 0.9, foot: 0.8, leaf: 0.05, density: 1200, colours: dark })
  mast(f)
  marks(f)
  weeping(f)
  // The stake beside the standard rose west of the porch.
  f.use('wood', 0xa89a7c)
  f.tube([[1.76, 0, -9.79], [1.765, 0.55, -9.795], [1.755, 1.08, -9.79]], 0.012, 6)
  creepers(f)
}

const bine = [0x4a5a36, 0x55653c, 0x627147, 0x6f7d52, 0x415131]
function shoot(f: Form, line: XYZ[], out: Vector3, thick: number, leaves: number) {
  const at = (t: number) => {
    const k = Math.min(line.length - 1.0001, t * (line.length - 1)),
      i = Math.floor(k)
    return line[i].map((v, j) => v + (line[i + 1][j] - v) * (k - i)) as [number, number, number]
  }
  const wave = f.random() * 9
  const n = line.length * 5
  const stem = Array.from({ length: n + 1 }, (_, i): XYZ => {
    const [x, y, z] = at(i / n)
    const d = 0.03 * Math.sin(i * 1.3 + wave)
    return [x + (out.x ? 0.02 : d), y, z + (out.x ? d : -0.02)]
  })
  f.use('wood', 0x6b5a43, f.vary(0.12))
  f.tube(stem, (t) => thick * (1 - 0.75 * t), 5)
  let long = 0
  for (let i = 1; i < line.length; i++) long += Math.hypot(...line[i].map((v, j) => v - line[i - 1][j]))
  // Side twigs with their leaves, few by the foot and most towards the ends.
  for (let i = 0; i < long * leaves; i++) {
    const t = Math.sqrt(0.04 + 0.96 * f.random())
    const [x, y, z] = at(t)
    const [a, r] = [f.random() * 6.283, 0.05 + 0.26 * f.random() ** 1.5]
    const [u, v] = [r * Math.cos(a), 0.8 * r * Math.sin(a) + 0.03]
    const tip: XYZ = out.x ? [x + 0.05 + 0.06 * f.random(), y + v, z + u] : [x + u, y + v, z - 0.05 - 0.06 * f.random()]
    if (i % 3 === 0) {
      f.use('wood', 0x75674c)
      f.tube([[x, y, z], tip], 0.0025, 3)
    }
    for (let k = 0; k < 3; k++) f.leaf([tip[0], tip[1] + 0.05 * (f.random() - 0.5), tip[2] + (out.x ? 0.06 * (f.random() - 0.5) : 0)], out, 0.05 * f.vary(0.4), bine)
  }
}
function creepers(f: Form) {
  creeperStems(f)
  hangingThreads(f)
  // Roses by the south door and the corner: a few bare canes with leaves near the top.
  for (const [x, z, n, h] of [[0.75, 0.3, 5, 2.1], [2.55, 0.34, 6, 2.3], [-0.12, 0.25, 4, 2.7], [1.0, 0.45, 3, 1.3]] as const)
    for (let i = 0; i < n; i++) {
      const [a, b] = [0.34 * (f.random() - 0.5), 0.5 * (f.random() - 0.5)]
      shoot(f, [[x + a, 0, z], [x + a + 0.2 * b, h * 0.4, z - 0.04], [x + a + 0.6 * b, h * 0.75, z - 0.08], [x + a + b, h * (0.85 + 0.25 * f.random()), z - 0.12]], new Vector3(0.3, 0, 1).normalize(), 0.008, 15)
    }
}
// The round pier that leans out at the south-east corner, with the flagstaff in its head. Plate
// II-79 shows it whole. The staff leaves that plate, but the air photograph D-117_0024 shows its
// head, 13.2 m up to within a metre, and the flag of `greece()` in src/flags/stray.ts.
function mast(f: Form) {
  const { x, z } = post
  const at = (y: number) => {
    const i = Math.max(1, lean.findIndex(([h]) => h >= y))
    const [a, b] = [lean[i - 1], lean[i]]
    return a.map((v, k) => v + ((b[k] - v) * (y - a[0])) / (b[0] - a[0]))
  }
  // The gallery's end runs into it on both sides, so at each height the outline goes from the
  // wall straight to the round, about it and straight back.
  const turn = 26
  const skin = (from: number, to: number, [n, s]: [P, P], colour: number) => {
    const tangent = ([px, pz]: readonly number[], [, cx, cz, r]: number[], side: number) => {
      const long = Math.hypot(px - cx, pz - cz)
      return Math.atan2(pz - cz, px - cx) + side * Math.acos(r / long)
    }
    const line = (u: number, v: number) => {
      const y = from + (to - from) * v
      const [, cx, cz, r] = at(y)
      // Seen from outside, the outline runs from the south side round to the north.
      const a = tangent(s, [y, cx, cz, r], -1)
      let b = tangent(n, [y, cx, cz, r], 1)
      while (b > a) b -= 2 * Math.PI
      while (b < a - 2 * Math.PI) b += 2 * Math.PI
      const k = u * 60
      const t = a + (b - a) * Math.min(1, Math.max(0, (k - 17) / turn))
      const on: P = [cx + r * Math.cos(t), cz + r * Math.sin(t)]
      const [to_, share]: [P, number] = k < 17 ? [s, 1 - k / 17] : [n, Math.max(0, (k - 17 - turn) / (43 - turn))]
      return { place: [on[0] + (to_[0] - on[0]) * share, y, on[1] + (to_[1] - on[1]) * share] as XYZ, out: new Vector3(Math.cos(t), 0, Math.sin(t)) }
    }
    sheet(f, 'plaster', colour, (u, v) => line(u, v).place, 60, Math.ceil((to - from) / 0.09), () => [1, 1, 1], (u, v) => line(u, v).out)
  }
  const [low, high]: [P, P][] = [[[east - 0.02, pier.z - 0.005], [10.9, 0.02]], [[east + gallery.out - 0.002, 0.2], [11, gallery.out - 0.002]]]
  skin(0, plinth, low, foot)
  skin(plinth, gallery.spring, low, lime)
  skin(gallery.spring, gallery.top + 0.04, high, lime)
  f.use('plaster', lime)
  f.lathe(x, z, [[gallery.top - 0.1, 0.304], [5.5, 0.303], [5.66, 0.297], [5.76, 0.275], [5.82, 0.235], [5.85, 0.17], [5.86, 0.09], [5.862, 0.01]], 48)
  f.use('wood', 0xe4dfd2)
  f.tube([[x, 5.8, z], [x, 9.5, z], [x, 13.6, z]], (t) => 0.055 - 0.022 * t, 12)
  f.use('metal', 0xb79a5a)
  f.lathe(x, z, [[13.58, 0.03], [13.62, 0.07], [13.7, 0.09], [13.78, 0.07], [13.82, 0.01]], 14)
}

// Weeping rose on a tall stem beside the fountain, its shoots hanging nearly bare.
function weeping(f: Form) {
  const [x, z, top] = [-0.42, -1.3, 3.05]
  f.use('wood', 0x574a3a)
  f.tube([[x, 0, z], [x + 0.02, 1.2, z + 0.02], [x - 0.01, 2.2, z - 0.01], [x, top, z]], 0.022, 6)
  f.use('wood', 0x8f7f5e)
  f.tube([[x + 0.06, 0, z + 0.03], [x + 0.05, top - 0.1, z + 0.02]], 0.016, 5)
  const leaves = [0x5d7440, 0x748a4f, 0x8a9a5c, 0x4c6236]
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4,
      reach = 0.45 + 0.5 * f.random(),
      fall = 0.35 + 1.1 * f.random(),
      lift = 0.12 + 0.28 * f.random()
    const point = (t: number): XYZ => {
      const r = reach * Math.sin(Math.min(1, t * 1.25) * (Math.PI / 2))
      return [Math.min(-0.04, x + r * Math.cos(a)), top + lift * Math.sin(Math.PI * Math.min(1, t * 1.4)) - fall * t * t, z + r * Math.sin(a) * 1.15]
    }
    f.use('wood', 0x6a5b40)
    f.tube(Array.from({ length: 8 }, (_, k) => point(k / 7)), (t) => 0.006 * (1 - 0.7 * t), 3)
    f.use('leaf')
    for (let k = 0; k < 16; k++) {
      const [px, py, pz] = point(0.15 + (0.85 * k) / 16)
      f.leaf([px + 0.05 * (f.random() - 0.5), py + 0.04 * (f.random() - 0.5), pz + 0.05 * (f.random() - 0.5)], new Vector3(f.random() - 0.5, 0.6, f.random() - 0.5).normalize(), 0.045 * f.vary(0.4), leaves)
    }
  }
}

export function greceGarden() {
  const low = () => 0.05
  grassPlot('grece-south', bedSouth, low)
  grassPlot('grece-corner', bedCorner, low)
  grassPlot('grece-west', bedWest, low)
  creeperGarden()
  porchRoses()
  // Leaves in the beds, thinner by the walk.
  for (let i = 0; i < 16; i++) bush(3.4 + i * 0.36, 0.45 + 0.35 * Math.sin(i * 2.7), 0.3, 0.35 + 0.35 * ((i * 0.618) % 1), 0.03)
  for (let i = 0; i < 7; i++) bush(-0.6 - 0.35 * Math.sin(i * 2.1), 0.7 - i * 0.14, 0.24, 0.3, 0.03)
  potGarden(potted)
  // Iron chairs in a loose row before the south bed, as in A47119S.
  for (const [x, z, facing] of [[-0.5, 1.75, 175], [0.45, 1.95, 170], [1.25, 1.85, 185], [2.0, 1.8, 172], [8.25, 1.9, 178], [9.1, 1.85, 170], [10.0, 1.9, 184]]) chair('arm', x, z, facing, 0)
}
