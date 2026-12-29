import { Form, raised, type XYZ } from '../cours/form.ts'
import { block } from '../../kit/signs/block.ts'
import type { P } from '../outer/alsace.ts'
import {
  alongCut,
  alongRiver,
  alongStreet,
  back,
  cut,
  cutLine,
  heights,
  mirrored,
  nameLine,
  nameWide,
  river,
  riverLine,
  start,
  street,
  streetLine,
  tooth,
  toothLines,
  upper,
} from './bazarPlan.ts'
import { bayTubs } from './bazarGarden.ts'
import { roofs } from './bazarRoof.ts'
import { curtain } from './sabotier.ts'
import { deck, facing } from './tousShell.ts'

// The bazaar of the Magasins réunis: smooth pale render over wide shop windows, a frieze of small
// curtained lights, an upper floor in two teeth under tiled eaves, and the name on the wall over
// the door. All of it from notice 00159188. That picture is black and white, so the warm white of
// the walls and the clay of the tiles are inferred from its greys.
export const render = 0xc9bfa6
export const dark = 0x17171a
export const slate = 0x4d565b
const sashes = 0x8d8873
const { plinth, head, string, frieze, bay, lip, eave, terrace } = heights

type Line = { from: P; bearing: number }
export const onLine = (f: Form, { from, bearing }: Line, fn: () => void) =>
  f.at(from[0], 0, from[1], bearing, fn)

export function bazar() {
  const f = new Form(1880)
  onLine(f, streetLine, () => streetWall(f))
  onLine(f, riverLine, () => riverWall(f))
  onLine(f, cutLine, () => entrance(f))
  toothLines.forEach((line, i) => onLine(f, line, () => bayFront(f, i === 0 ? 0.31 : 0.4, 1)))
  onLine(f, mirrored, () => bayFront(f, 0.4, -1))
  upperReturns(f)
  onLine(f, nameLine, () => nameWall(f))
  plain(f)
  roofs(f)
  bayTubs(f)
  return f
}
const rect = (l: number, r: number, y0: number, y1: number): number[][] => [
  [l, y0],
  [r, y0],
  [r, y1],
  [l, y1],
]
const wall = (f: Form, tone = 1) => f.use('stucco', render, tone)

// A shop window or a small light, deep in the wall, with a thin frame.
function glazing(
  f: Form,
  l: number,
  r: number,
  y0: number,
  y1: number,
  bars: readonly number[] = [],
  z = -0.13,
) {
  const w = 0.035
  f.use('oak', sashes)
  f.board([1, 0, 0], () => {
    f.box((l + r) / 2, y0, z, r - l, w, 0.05, 0.004)
    f.box((l + r) / 2, y1 - w, z, r - l, w, 0.05, 0.004)
  })
  f.board([0, 1, 0], () => {
    for (const x of [l + w / 2, r - w / 2]) f.box(x, y0, z, w, y1 - y0, 0.05, 0.004)
  })
  f.use('pane', 0x7f8a8c)
  f.quad([l + w, y0 + w, z], [r - w, y0 + w, z], [r - w, y1 - w, z], [l + w, y1 - w, z])
  wall(f)
  for (const x of bars) f.box(x, y0, -0.05, 0.11, y1 - y0, 0.14, 0.008)
}
// The room behind a window: dark and empty, since no picture shows it.
function gloom(f: Form, l: number, r: number, y0: number, y1: number, deep: number) {
  f.use('plaster', dark)
  const z = -deep
  f.quad([l, y0, z], [r, y0, z], [r, y1, z], [l, y1, z])
  f.quad([l, y0, -0.16], [l, y0, z], [l, y1, z], [l, y1, -0.16])
  f.quad([r, y0, z], [r, y0, -0.16], [r, y1, -0.16], [r, y1, z])
  f.quad([l, y1, z], [r, y1, z], [r, y1, -0.16], [l, y1, -0.16])
  f.use('oak', 0x5a5348)
  f.board([1, 0, 0], () =>
    f.box((l + r) / 2, y0 - 0.02, (z - 0.14) / 2, r - l, 0.03, deep - 0.14, 0.003),
  )
}
type Window = { shop: P; lights: readonly number[]; frieze: P }
// Ground floor along a street, from x = 0 to the corner.
function floor(f: Form, long: number, windows: readonly Window[], from = 0, doorway?: P) {
  const holes = windows.flatMap(({ shop, frieze: small }) => [
    rect(shop[0], shop[1], plinth, head),
    rect(small[0], small[1], frieze[0], frieze[1]),
  ])
  if (doorway)
    holes.push(rect(doorway[0], doorway[1], 0.06, head), rect(0.39, 1.09, frieze[0], frieze[1]))
  wall(f)
  f.slab(rect(from, long, -0.1, bay + 0.02), -0.2, 0.2, holes)
  // The lintel runs on over every window as a thick square band.
  f.box((from + long) / 2, string[0], 0.01, long - from, string[1] - string[0], 0.14, 0.012)
  // A low step in the wall under the windows.
  f.box((from + long) / 2, -0.1, 0.0, long - from, plinth + 0.04, 0.07, 0.014)
  for (const { shop, lights, frieze: small } of windows) {
    glazing(f, shop[0], shop[1], plinth, head)
    gloom(f, shop[0], shop[1], plinth, head, 0.8)
    glazing(f, small[0], small[1], frieze[0], frieze[1], lights)
    pleats(f, small[0], small[1])
    // Narrow uprights stand forward between the windows.
    wall(f)
    f.box(shop[0] - 0.12, 0, 0.0, 0.13, bay, 0.13, 0.01)
  }
}
const pleats = (f: Form, l: number, r: number) =>
  curtain(f, l + 0.035, r - 0.035, frieze[0], frieze[1], -0.2, 0x8f8d84)

function streetWall(f: Form) {
  floor(
    f,
    street.long,
    [
      { shop: [1.72, 3.32], lights: [2.03, 2.64], frieze: [1.42, 3.25] },
      { shop: [3.76, 5.35], lights: [4.13, 4.72], frieze: [3.54, 5.3] },
      { shop: [5.8, 6.55], lights: [6.16], frieze: [5.65, 6.62] },
    ],
    0,
    [0.42, 1.12],
  )
  // The narrow door beside the clog-maker's house, shut.
  f.use('oak', 0x2c2b2a)
  f.board([0, 1, 0], () => {
    f.box(0.77, 0.06, -0.12, 0.7, head - 0.06, 0.05, 0.004)
    for (const x of [0.47, 1.07]) f.box(x, 0.06, -0.09, 0.1, head - 0.06, 0.03, 0.005)
  })
  f.board([1, 0, 0], () => {
    for (const [y, h] of [
      [0.06, 0.2],
      [0.95, 0.12],
      [head - 0.12, 0.12],
    ])
      f.box(0.77, y, -0.09, 0.5, h, 0.03, 0.005)
  })
  glazing(f, 0.39, 1.09, frieze[0], frieze[1])
  pleats(f, 0.39, 1.09)
  display(f)
  trough(f, 5.46, street.long)
  // The round paper sign inside the window beside the door.
  f.use('plaster', 0xaaa594)
  f.at(6.28, 2.08, -0.17, 0, () => {
    f.slab(octagon(0.2), -0.002, 0.004)
    f.use('plaster', 0x4a4a47)
    f.slab(octagon(0.2), 0.002, 0.003, [octagon(0.183)])
  })
}
const octagon = (r: number) =>
  Array.from({ length: 8 }, (_, i) => {
    const a = ((i + 0.5) * Math.PI) / 4
    return [r * Math.cos(a), r * Math.sin(a)]
  })
// What can be made out behind the glass: a covered stand with a tall vase and a round jar, and
// pale stands in the first window. Shapes and places are the photograph's, the rest is dark.
function display(f: Form) {
  f.use('plaster', 0x6b6961)
  f.box(4.5, plinth, -0.5, 1.0, 0.62, 0.4, 0.01)
  f.box(2.45, plinth, -0.48, 0.6, 0.3, 0.36, 0.01)
  f.box(2.85, plinth, -0.52, 0.42, 0.55, 0.3, 0.01)
  f.use('glaze', 0xb9b5a6)
  const vase = [
    [0, 0],
    [0, 0.05],
    [0.04, 0.062],
    [0.16, 0.07],
    [0.27, 0.05],
    [0.31, 0.034],
    [0.33, 0.046],
    [0.325, 0.03],
  ]
  const jar = [
    [0, 0],
    [0, 0.05],
    [0.05, 0.1],
    [0.12, 0.125],
    [0.2, 0.1],
    [0.235, 0.05],
    [0.25, 0.055],
    [0.245, 0.03],
  ]
  for (const [x, form] of [
    [4.14, vase],
    [4.56, jar],
  ] as const)
    f.at(x, plinth + 0.62, -0.46, 0, () => f.lathe(0, 0, rounded(form as number[][]), 48))
}
// A turned profile drawn through its measured points without corners.
const rounded = (line: number[][]) =>
  line.slice(1).flatMap((p, i) => {
    const at = (k: number) => line[Math.min(line.length - 1, Math.max(0, k))]
    const [a, b, d] = [at(i - 1), at(i), at(i + 2)]
    return Array.from({ length: 6 }, (_, k) => {
      const t = (k + (i === 0 ? 0 : 1)) / (i === 0 ? 5 : 6)
      const mix = (n: 0 | 1) =>
        0.5 *
        (2 * b[n] +
          (p[n] - a[n]) * t +
          (2 * a[n] - 5 * b[n] + 4 * p[n] - d[n]) * t * t +
          (3 * b[n] - a[n] - 3 * p[n] + d[n]) * t * t * t)
      return [Math.max(0, mix(0)), Math.max(0, mix(1))]
    })
  })
function riverWall(f: Form) {
  // One wide window like those of the street, and the start of a second beyond a narrow upright.
  floor(f, river.long, [
    { shop: [0.2, 1.42], lights: [0.68], frieze: [0.12, 1.3] },
    { shop: [1.78, 2.85], lights: [2.3], frieze: [1.6, 2.85] },
  ])
  trough(f, 0, 1.24)
}
// The wall below the balcony rises to a planted trough with one rail.
function trough(f: Form, l: number, r: number) {
  wall(f)
  f.slab(rect(l, r, bay, 4.12), -0.2, 0.2)
  f.use('mud', 0x3b3128)
  f.box((l + r) / 2, 4.04, -0.3, r - l, 0.1, 0.24)
  wall(f, 0.95)
  f.box((l + r) / 2, 4.42, -0.02, r - l, 0.05, 0.06, 0.008)
}

// The door in the cut corner, x from its street side.
function entrance(f: Form) {
  const W = cut.wide
  const [l, r] = [0.58, 1.88]
  const top = 4.58
  wall(f)
  // Both piers rise past the string to the balcony.
  for (const [a, b] of [
    [0, l],
    [r, W],
  ]) {
    f.box((a + b) / 2, -0.1, -0.14, b - a, 3.12, 0.3, 0.015)
    f.box((a + b) / 2, 3.0, -0.12, b - a, top - 3.0, 0.32, 0.018)
    // A stepped bracket under the band.
    f.box((a + b) / 2, 2.82, 0.1, 0.27, 0.18, 0.28, 0.012)
    f.box((a + b) / 2, 2.67, 0.06, 0.25, 0.16, 0.18, 0.012)
  }
  f.box((l + r) / 2, head, -0.12, r - l, 0.36, 0.2, 0.01)
  // The thin floor of the balcony stands out over the door and turns both corners.
  // It dies away along the walls on both sides, as a ledge.
  const edge = (y: number, out: number): XYZ[] =>
    [
      alongStreet(5.5, 0.05),
      alongStreet(street.long + 0.4 * out, out),
      alongRiver(-0.4 * out, out),
      alongRiver(1.2, 0.05),
    ].map(([x, z]) => {
      const [dx, dz] = [x - cutLine.from[0], z - cutLine.from[1]]
      const a = (cutLine.bearing * Math.PI) / 180
      return [dx * Math.cos(a) + dz * Math.sin(a), y, -dx * Math.sin(a) + dz * Math.cos(a)]
    })
  const [low, high] = [edge(2.99, 0.26), edge(3.12, 0.26)]
  for (let i = 1; i < 4; i++) f.quad(low[i - 1], low[i], high[i], high[i - 1])
  for (const [line, up] of [
    [low, false],
    [high, true],
  ] as const) {
    const back: XYZ[] = [line[0], [-0.02, line[0][1], -0.1], [W + 0.02, line[0][1], -0.1], line[3]]
    const cap = (a: XYZ, b: XYZ, c: XYZ) => (up ? f.tri(a, b, c) : f.tri(a, c, b))
    cap(line[0], line[1], back[1])
    cap(line[1], line[2], back[2])
    cap(line[1], back[2], back[1])
    cap(line[2], line[3], back[2])
  }
  // Between the piers: a dark panel, then a plain wall, then the planter with its rail.
  f.box((l + r) / 2, 3.12, -0.12, r - l, 0.1, 0.24, 0.006)
  f.box((l + r) / 2, 3.68, -0.12, r - l, 0.42, 0.24, 0.008)
  f.use('glaze', slate, 0.85)
  f.box((l + r) / 2, 3.2, -0.09, r - l - 0.03, 0.49, 0.1, 0.004)
  // The shop's two letters share a stem (A47985). Measured as fractions of the panel.
  f.use('plaster', 0xe2dcc8)
  const mark = (line: readonly P[]) => {
    const at = ([u, v]: P): XYZ => [l + 0.015 + u * (r - l - 0.03), 3.2 + v * 0.49, -0.034]
    for (let i = 1; i < line.length; i++) f.bar(at(line[i - 1]), at(line[i]), 0.055, 0.018)
  }
  mark([
    [0.24, 0.04],
    [0.24, 0.8],
    [0.4, 0.48],
    [0.545, 0.8],
    [0.545, 0.04],
  ])
  mark([
    [0.545, 0.8],
    [0.63, 0.84],
    [0.71, 0.83],
    [0.77, 0.77],
    [0.795, 0.67],
    [0.785, 0.56],
    [0.74, 0.45],
    [0.67, 0.36],
    [0.6, 0.31],
    [0.74, 0.21],
    [0.8, 0.04],
  ])
  f.use('mud', 0x3b3128)
  f.box((l + r) / 2, 4.02, -0.14, r - l, 0.1, 0.24)
  wall(f, 0.95)
  f.box((l + r) / 2, 4.42, 0.0, r - l, 0.06, 0.05, 0.008)
  // The leaves stood open on a dark shop. No picture shows it, so they are shut.
  f.use('oak', dark, 1.6)
  f.board([1, 0, 0], () => {
    f.box((l + r) / 2, 2.3, -0.26, r - l, 0.07, 0.08, 0.005)
    f.box((l + r) / 2, head - 0.05, -0.26, r - l, 0.06, 0.08, 0.005)
  })
  const mid = (l + r) / 2
  f.board([0, 1, 0], () => {
    for (const x of [l + 0.035, r - 0.035]) f.box(x, 0.1, -0.26, 0.07, head - 0.1, 0.08, 0.005)
    for (const x of [l + 0.11, mid - 0.045, mid + 0.045, r - 0.11])
      f.box(x, 0.12, -0.28, 0.085, 2.18, 0.045, 0.005)
  })
  f.board([1, 0, 0], () => {
    for (const [a, b] of [
      [l + 0.15, mid - 0.085],
      [mid + 0.085, r - 0.15],
    ])
      for (const [y, h] of [
        [0.12, 0.5],
        [2.2, 0.1],
      ])
        f.box((a + b) / 2, y, -0.28, b - a, h, 0.04, 0.005)
  })
  f.use('pane', 0x7f8a8c)
  f.quad(
    [l + 0.07, 0.6, -0.285],
    [r - 0.07, 0.6, -0.285],
    [r - 0.07, 2.62, -0.285],
    [l + 0.07, 2.62, -0.285],
  )
  f.use('plaster', dark)
  f.quad([l, 0, -0.5], [r, 0, -0.5], [r, head, -0.5], [l, head, -0.5])
  f.use('metal', 0x7d6d44)
  f.tube(
    [
      [mid - 0.045, 1.02, -0.255],
      [mid - 0.045, 1.02, -0.205],
      [mid - 0.045, 1.2, -0.205],
      [mid - 0.045, 1.2, -0.255],
    ],
    0.009,
    7,
  )
  f.use('stone', 0xa9a290)
  f.box(mid, -0.1, -0.12, r - l, 0.2, 0.44, 0.012)
}

// One tooth of the upper floor: a loggia behind flowers. `side` is 1 where x starts at the outer
// end, and -1 for the mirror image.
function bayFront(f: Form, from: number, side: 1 | -1) {
  const L = tooth.long
  const to = from + 1.07
  const u = (x: number) => (side > 0 ? x : L - x)
  const [l, r] = side > 0 ? [from, to] : [L - to, L - from]
  const span = (a: number, b: number): P => (side > 0 ? [a, b] : [L - b, L - a])
  wall(f)
  f.slab(rect(0, L, bay, terrace + 0.1), -0.22, 0.22, [rect(l, r, 5.0, eave - 0.02)])
  // A shallow tray in the wall under the opening.
  const [a, b] = span(from - 0.04, 1.5)
  wall(f, 0.97)
  f.box((a + b) / 2, bay + 0.1, 0.0, b - a, 0.84, 0.035, 0.016)
  // The shelf for the flowers, with its lip.
  const [c, d] = span(0.02, L + 0.03)
  wall(f)
  const shelf: P[] = [
    [-0.02, 4.72],
    [0.1, 4.78],
    [0.19, 4.82],
    [0.19, lip],
    [0.16, lip + 0.02],
    [-0.02, lip + 0.02],
  ]
  for (let i = 1; i < shelf.length; i++) {
    const [[z0, y0], [z1, y1]] = [shelf[i - 1], shelf[i]]
    f.quad([c, y0, z0], [d, y0, z0], [d, y1, z1], [c, y1, z1])
  }
  for (const x of [c, d])
    for (let i = 1; i < shelf.length - 1; i++) {
      const p = (k: number): XYZ => [x, shelf[k][1], shelf[k][0]]
      if (x === d) f.tri(p(0), p(i + 1), p(i))
      else f.tri(p(0), p(i), p(i + 1))
    }
  f.use('mud', 0x3b3128)
  f.box((l + r) / 2, 4.85, -0.06, r - l, 0.07, 0.3)
  // Behind it a window with a pale blind half down.
  f.use('plaster', 0x3a3934)
  const z = -0.75
  f.quad([l - 0.2, 4.8, z], [r + 0.2, 4.8, z], [r + 0.2, 6.62, z], [l - 0.2, 6.62, z])
  f.quad([l - 0.2, 4.8, -0.2], [l - 0.2, 4.8, z], [l - 0.2, 6.62, z], [l - 0.2, 6.62, -0.2])
  f.quad([r + 0.2, 4.8, z], [r + 0.2, 4.8, -0.2], [r + 0.2, 6.62, -0.2], [r + 0.2, 6.62, z])
  f.quad([l - 0.2, 6.6, z], [r + 0.2, 6.6, z], [r + 0.2, 6.6, -0.2], [l - 0.2, 6.6, -0.2])
  f.quad([l - 0.2, 4.86, -0.2], [r + 0.2, 4.86, -0.2], [r + 0.2, 4.86, z], [l - 0.2, 4.86, z])
  f.use('plaster', 0x99958a)
  f.box((l + r) / 2, 4.95, z + 0.04, r - l + 0.34, 1.2, 0.012)
  f.use('oak', sashes)
  f.board([1, 0, 0], () => f.box((l + r) / 2, 6.13, z + 0.05, r - l + 0.38, 0.05, 0.04, 0.004))
  // Braces under the eaves at both ends of the opening.
  for (const x of [0.14, L - 0.1]) {
    const v = u(x)
    wall(f)
    f.bar([v, 5.86, 0.03], [v, eave - 0.03, 0.36], 0.1, 0.08)
  }
}
// The short walls that lead back from each tooth, and the soffits below them.
function upperReturns(f: Form) {
  const at = (line: Line, x: number, out = 0): P => {
    const a = (line.bearing * Math.PI) / 180
    return [
      line.from[0] + x * Math.cos(a) - out * Math.sin(a),
      line.from[1] + x * Math.sin(a) + out * Math.cos(a),
    ]
  }
  const L = tooth.long
  const [one, two] = toothLines
  const corner = alongRiver(river.long)
  const runs: [P, P][] = [
    [start, alongStreet(2.1, 0)],
    [alongStreet(2.1, 0), one.from],
    [at(one, L), two.from],
    [at(mirrored, L), corner],
  ]
  wall(f)
  for (const [a, b] of runs)
    facing(f, a, b, (w) =>
      f.quad([0, bay - 0.02, 0], [w, bay - 0.02, 0], [w, terrace, 0], [0, terrace, 0]),
    )
  // Everything that hangs over the ground floor has a flat underside.
  const under: P[][] = [
    [alongStreet(1.98, -0.1), one.from, at(one, L), alongStreet(3.6, -0.1)],
    [alongStreet(3.5, -0.1), at(one, L), two.from, at(two, L), alongStreet(5.5, -0.1)],
    [alongRiver(1.2, -0.1), mirrored.from, at(mirrored, L), alongRiver(3, 0), alongRiver(3, -0.1)],
  ]
  for (const line of under) deck(f, line, bay - 0.005, bay + 0.05)
  // The floor of the balcony, between the name and the door.
  f.use('stone', 0x9b9484)
  deck(
    f,
    [
      alongStreet(5.44, -0.2),
      alongStreet(street.long, -0.2),
      alongCut(0, -0.25),
      alongCut(cut.wide, -0.25),
      alongRiver(1.26, -0.2),
    ],
    4.0,
    4.05,
  )
}

// The name in a frame of pale flowers on a dark ground, x from its street side.
function nameWall(f: Form) {
  const W = nameWide
  const m = W / 2
  wall(f)
  f.slab(rect(-0.02, W + 0.02, 3.9, terrace + 0.1), -0.22, 0.22)
  const frame = (o: number, foot: number): number[][] => [
    [m - 1.73 + o, foot],
    [m + 1.73 - o, foot],
    [m + 1.73 - o, 6.22 - 0.45 * o],
    [m + 0.97 - 0.5 * o, 6.6 - o],
    [m - 0.97 + 0.5 * o, 6.6 - o],
    [m - 1.73 + o, 6.22 - 0.45 * o],
  ]
  f.use('oak', 0x3f423f)
  f.slab(frame(0, 4.2), 0, 0.022, [frame(0.035, 4.21)])
  f.use('stucco', slate)
  f.slab(frame(0.035, 4.21), 0, 0.006)
  garland(f, m)
  // Two pale boards, each with a fine raised edge, and letters a little darker.
  for (const [half, y0, y1, text, tall, width] of [
    [1.32, 5.51, 6.1, 'MAGASINS', 0.43, 2.5],
    [1.08, 5.02, 5.475, 'REUNIS', 0.355, 2.02],
  ] as const) {
    wall(f, 0.95)
    f.box(m, y0, 0.02, 2 * half, y1 - y0, 0.04, 0.006)
    wall(f)
    for (const y of [y0, y1 - 0.035]) f.box(m, y, 0.045, 2 * half, 0.035, 0.022, 0.006)
    for (const s of [-1, 1]) f.box(m + s * (half - 0.018), y0, 0.045, 0.035, y1 - y0, 0.022, 0.006)
    f.use('stucco', 0x7f7a6a)
    raised(f, name(text, m - width / 2, width, y0 + (y1 - y0 - tall) / 2, tall), 0.041, 0.053)
  }
}
// The border: crowded round pale flowers, as close as in the photograph. Their
// petals are too small to read there, so each stays a plain flat rosette.
// The two words are set close, in wide plain capitals.
function name(text: string, left: number, width: number, y: number, tall: number) {
  const wide = (c: string) => (c === 'I' ? 0.22 : c === 'M' ? 1.15 : c === 'E' || c === 'S' ? 0.82 : 1)
  const between = 0.2
  const all = [...text].reduce((sum, c) => sum + wide(c), between * (text.length - 1))
  const unit = width / all
  let x = left
  return [...text].flatMap((c) => {
    const forms = block(c, x, x + wide(c) * unit, y, tall, { s: 0.054, t: 0.05 })
    x += (wide(c) + between) * unit
    return forms
  })
}
function garland(f: Form, m: number) {
  // Two uneven rows fill the band from the dark edge to the boards.
  for (const [inset, r, start] of [
    [0.095, 0.092, 0],
    [0.235, 0.098, 0.08],
    [0.165, 0.062, 0.04],
  ]) {
    const line: P[] = [
      [m - 1.73 + inset, 4.25],
      [m - 1.73 + inset, 6.22 - 0.45 * inset],
      [m - 0.97 + 0.5 * inset, 6.6 - inset],
      [m + 0.97 - 0.5 * inset, 6.6 - inset],
      [m + 1.73 - inset, 6.22 - 0.45 * inset],
      [m + 1.73 - inset, 4.25],
    ]
    const pitch = 0.17
    let rest = start
    for (let i = 1; i < line.length; i++) {
      const [[a, b], [c, d]] = [line[i - 1], line[i]]
      const long = Math.hypot(c - a, d - b)
      let s = rest
      for (; s < long; s += pitch) {
        const t = s / long
        const off = () => 0.026 * (f.random() - 0.5)
        rosette(f, a + (c - a) * t + off(), b + (d - b) * t + off(), r * f.vary(0.14))
      }
      rest = s - long
    }
  }
}
function rosette(f: Form, x: number, y: number, r: number) {
  const n = 7 + Math.floor(3 * f.random())
  const turn = 6.3 * f.random()
  const ring = Array.from({ length: n * 4 }, (_, i) => {
    const a = (i / (n * 4)) * 2 * Math.PI
    const q = r * (0.86 + 0.16 * Math.abs(Math.cos((n * a) / 2)))
    return [x + q * Math.cos(a + turn), y + q * Math.sin(a + turn)]
  })
  f.use('stucco', 0xbfb6a0, f.vary(0.07))
  const z = 0.006
  const up = 0.02 + 0.006 * f.random()
  // Highest halfway out, so that the light finds a ring and a hollow.
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = [ring[i], ring[(i + 1) % ring.length]]
    const inner = (p: number[], k: number): XYZ => [x + (p[0] - x) * k, y + (p[1] - y) * k, z + up]
    const middle: XYZ = [x, y, z + 0.4 * up]
    f.quad([a[0], a[1], z], [b[0], b[1], z], inner(b, 0.72), inner(a, 0.72))
    f.quad(inner(a, 0.72), inner(b, 0.72), inner(b, 0.4), inner(a, 0.4))
    f.tri(inner(a, 0.4), inner(b, 0.4), middle)
  }
}
// The back, which no photograph shows: the same render and the same band, with no openings.
function plain(f: Form) {
  for (let i = 1; i < back.length; i++) {
    const [a, b] = [back[i - 1], back[i]]
    facing(f, a, b, (w) => {
      wall(f)
      f.quad([0, -0.1, 0], [w, -0.1, 0], [w, terrace, 0], [0, terrace, 0])
      if (i < 4) f.box(w / 2, string[0], 0.0, w + 0.1, string[1] - string[0], 0.14, 0.012)
    })
  }
  f.use('stone', 0x8f897b)
  deck(f, upper, terrace - 0.12, terrace - 0.02)
}
