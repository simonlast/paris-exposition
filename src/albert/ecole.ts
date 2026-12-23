import { Color } from 'three'
import type { P } from '../outer/alsace.ts'
import { worn } from '../outer/espagneTile.ts'
import { block } from '../signs/block.ts'
import { Form, raised, type XYZ } from '../cours/form.ts'
import {
  boxes,
  shrubs,
  cornice,
  door,
  doorways,
  eave,
  east,
  flank,
  front,
  back,
  high,
  mosaic,
  octagon,
  piers,
  porch,
  porchWindows,
  portico,
  rise,
  river,
  sideDoor,
  slot,
  steps,
  terrace,
  upper,
  wall,
  wing,
} from './ecolePlan.ts'
import { rooms } from './ecoleRooms.ts'
import { panel } from './ecoleMosaic.ts'
import { gap, skin, type Gap } from './mairieSkin.ts'
import { deck, facing, straight } from './tousShell.ts'

// The school of the French village by Emile Brunet, in rough cement of one warm grey: a porch on
// two round columns, a flat roof far out over it with a string of bulbs along its edge, and an
// octagon with panels of tile at the corner.
export const render = 0xb9ae9c
const concrete = 0xaca294
export const iron = 0x2c3350
const slate = 0x34406a
const cream = 0xc9a97a

export function ecole() {
  const f = new Form(1320)
  f.at(0, rise, 0, 0, () => {
    walls(f)
    porchBack(f)
    columns(f)
    tower(f)
    flankOf(f)
    roofs(f)
    under(f)
    terraceOf(f)
    planters(f)
  })
  return f
}
export function ecoleInside() {
  const f = new Form(1321)
  f.at(0, rise, 0, 0, () => rooms(f))
  return f
}
// Six-sided boxes of milky panes in dark blue bars, and the pots of the two cones.
function planters(f: Form) {
  const r = 0.2
  for (const [i, [x, z]] of boxes.entries()) {
    const at = (k: number): P => {
      const t = (k * Math.PI) / 3 + 0.3 * i
      return [x + r * Math.cos(t), z - r * Math.sin(t)]
    }
    for (let k = 0; k < 6; k++)
      facing(f, at(k + 1), at(k), (w) => {
        const [y, h] = [terrace.top + 0.004, 0.22]
        f.use('stucco', 0xddd6c2)
        f.quad(
          [0.01, y + 0.02, -0.006],
          [w - 0.01, y + 0.02, -0.006],
          [w - 0.01, y + h - 0.02, -0.006],
          [0.01, y + h - 0.02, -0.006],
        )
        f.use('oak', iron)
        for (const v of [y, y + h - 0.022]) f.box(w / 2, v, 0, w, 0.022, 0.016, 0.002)
        f.box(0, y, -0.002, 0.022, h, 0.022, 0.002)
      })
    f.use('mud', 0x4a3a2a)
    f.lathe(
      x,
      z,
      [
        [terrace.top + 0.17, r * 0.84],
        [terrace.top + 0.172, 0],
      ],
      6,
    )
  }
  for (const [x, z] of shrubs) {
    f.use('stucco', 0xa59a88)
    const y = terrace.floor
    f.lathe(
      x,
      z,
      [
        [y, 0.12],
        [y + 0.24, 0.155],
        [y + 0.24, 0.17],
        [y + 0.29, 0.17],
        [y + 0.29, 0.145],
        [y + 0.25, 0.14],
      ],
      28,
    )
    f.use('mud', 0x4a3a2a)
    f.lathe(
      x,
      z,
      [
        [y + 0.262, 0.145],
        [y + 0.264, 0],
      ],
      20,
    )
  }
}
const rain = (seed: number) => worn(seed, 0.1)
// A cement wall from a to b with dark streaks that run down from its top.
function stained(f: Form, a: P, b: P, low: number, top: number, seed: number, deep = 0.5) {
  facing(f, a, b, (long) => {
    const n = Math.max(1, Math.round(long / 0.045))
    const heights = [1, 0.965, 0.9, 0.82, 0.72, 0.6, 0.45, 0.2, 0]
    const noise = (x: number) =>
      Math.sin(x * 17.3 + seed) * 0.45 + Math.sin(x * 43.7 + seed * 2.1) * 0.4 + Math.sin(x * 7.1) * 0.35
    const base = new Color(concrete)
    const tone = (x: number, k: number): XYZ => {
      const wet = Math.max(0, noise(x) + 0.35)
      const reach = 0.1 + 0.42 * wet
      const t = Math.max(0, 1 - (1 - heights[k]) / reach)
      const s = 1 - deep * t * (0.45 + 0.4 * wet) + 0.03 * Math.sin(x * 3.3 + heights[k] * 5)
      return [base.r * s, base.g * s, base.b * s * (1 + 0.04 * t)]
    }
    f.use('roughcast', concrete)
    for (let i = 0; i < n; i++)
      for (let k = 1; k < heights.length; k++) {
        const [l, r] = [(i * long) / n, ((i + 1) * long) / n]
        const [y1, y0] = [low + (top - low) * heights[k - 1], low + (top - low) * heights[k]]
        const [A, B, C, D] = [tone(l, k), tone(r, k), tone(r, k - 1), tone(l, k - 1)]
        f.tri([l, y0, 0], [r, y0, 0], [r, y1, 0], undefined, undefined, [A, B, C])
        f.tri([l, y0, 0], [r, y1, 0], [l, y1, 0], undefined, undefined, [A, C, D])
      }
    f.use('roughcast', concrete)
  })
}
function walls(f: Form) {
  const { west, southWest, east: right, under: low, top, thick } = wall
  const across = (x: number) => right - x
  // The front. Its high window is cut through the wall of the octagon as well.
  straight(f, [octagon[3][0], front], [west, front], {
    low: -0.72,
    high: top,
    gaps: [
      gap(octagon[3][0] - portico.x[1], octagon[3][0] - portico.x[0], 0, portico.head),
      gap(octagon[3][0] - slot.x[1], octagon[3][0] - slot.x[0], slot.y[0], top),
    ],
    thick: portico.deep,
    colour: render,
    lining: false,
    tone: rain(3),
  })
  // The octagon goes down to the ground at its outer corner.
  straight(f, octagon[4], octagon[3], {
    low: -0.72,
    high: top,
    colour: render,
    lining: false,
    tone: rain(4),
  })
  straight(f, [octagon[4][0], wing.north], octagon[4], {
    low: -0.72,
    high: top,
    colour: render,
    lining: false,
    tone: rain(5),
  })
  straight(f, [right, wing.north], [octagon[4][0], wing.north], {
    low: -0.72,
    high: wing.top,
    colour: render,
    lining: false,
    tone: rain(6),
  })
  const tall = (list: readonly (readonly number[])[], u: (v: number) => number, y: readonly number[]) =>
    list.map(([a, b]) => gap(u(a), u(b), y[0], y[1]))
  // The east side and the side to the river, on pillars over the strip.
  straight(f, [right, back], [right, wing.north], {
    low,
    high: wing.top,
    gaps: tall(east.z, (z) => back - z, east.y),
    thick,
    colour: render,
    lining: false,
    tone: rain(7),
  })
  straight(f, [southWest, back], [right, back], {
    low,
    high: top,
    gaps: tall(river.x, (x) => x - southWest, river.y),
    thick,
    colour: render,
    lining: false,
    tone: rain(8),
  })
  const small = (x: number) => gap(x - upper.half, x + upper.half, upper.y[0], upper.y[1])
  straight(f, [wing.west, back], [right, back], {
    low: top,
    high: wing.top,
    gaps: upper.south.map((x) => small(x - wing.west)),
    thick: 0.16,
    colour: render,
    lining: false,
    tone: rain(9),
  })
  straight(f, [wing.west, wing.north], [wing.west, back], {
    low: top,
    high: wing.top,
    gaps: [small(upper.west - wing.north)],
    thick: 0.16,
    colour: render,
    lining: false,
    tone: rain(10),
  })
  straight(f, [octagon[0][0], wing.north], [wing.west, wing.north], {
    low: top,
    high: wing.top,
    colour: render,
    lining: false,
  })
  // Glass and metal bars.
  facing(f, [right, back], [right, wing.north], () => {
    for (const [a, b] of east.z) casement(f, back - b, back - a, east.y, -0.14)
  })
  facing(f, [southWest, back], [right, back], () => {
    for (const [a, b] of river.x) casement(f, a - southWest, b - southWest, river.y, -0.14)
    f.at(wing.west - southWest, 0, 0, 0, () => {
      for (const x of upper.south) closed(f, x - wing.west)
    })
  })
  facing(f, [wing.west, wing.north], [wing.west, back], () => closed(f, upper.west - wing.north))
  facing(f, [right, front], [west, front], () => {
    const [l, r] = [across(slot.x[1]), across(slot.x[0])]
    bars(f, l, r, slot.y[0], slot.y[1], -0.2, 2, 5)
    shade(f, l, r, slot.y[0], slot.y[1], -0.24, 0.12)
    // The ledge under the window: two slabs, the lower one shorter and set back.
    const m = (l + r) / 2
    f.use('roughcast', render, 1.03)
    f.box(m + 0.02, 2.79, 0.1, 1.06, 0.1, 0.34, 0.012)
    f.use('roughcast', render, 0.92)
    f.box(m + 0.02, 2.7, 0.07, 0.86, 0.09, 0.24, 0.012)
    // A shallow sunk panel under it.
    f.use('roughcast', render, 0.86)
    f.box(m - 0.2, 0.4, 0.004, 0.02, 2.06, 0.02)
    f.box(m + 0.02, 2.44, 0.004, 0.46, 0.02, 0.02)
    f.use('oak', 0x4a2a26)
    // Painted wooden letters, each at its place on the plate.
    for (const [c, a, b] of [
      ['E', -3.593, -3.825],
      ['C', -4.035, -4.306],
      ['O', -4.523, -4.781],
      ['L', -5.01, -5.218],
      ['E', -5.465, -5.699],
    ] as const)
      raised(f, block(c, across(a), across(b), 3.655, 0.24, { s: 0.05, t: 0.047 }), 0, 0.02)
  })
}
// Metal windows of small panes, painted dark blue.
export function bars(
  f: Form,
  l: number,
  r: number,
  y0: number,
  y1: number,
  z: number,
  cols: number,
  rows: number,
  colour = iron,
) {
  f.use('oak', colour, f.vary(0.04))
  for (const y of [y0, y1 - 0.05]) f.box((l + r) / 2, y, z, r - l, 0.05, 0.05, 0.004)
  for (const x of [l + 0.022, r - 0.022]) f.box(x, y0, z, 0.044, y1 - y0, 0.05, 0.004)
  for (let i = 1; i < cols; i++) f.box(l + ((r - l) * i) / cols, y0, z, 0.024, y1 - y0, 0.032, 0.003)
  for (let j = 1; j < rows; j++)
    f.box((l + r) / 2, y0 + ((y1 - y0) * j) / rows - 0.012, z, r - l, 0.024, 0.032, 0.003)
  f.use('pane', 0x7d898c)
  f.quad(
    [l + 0.03, y0 + 0.03, z],
    [r - 0.03, y0 + 0.03, z],
    [r - 0.03, y1 - 0.03, z],
    [l + 0.03, y1 - 0.03, z],
  )
}
// The tall windows of the rooms: a low pair under a heavy rail and a tall pair over it.
const varnish = 0x5a4633
export function casement(f: Form, l: number, r: number, [y0, y1]: readonly number[], z: number) {
  const rail = y0 + (y1 - y0) * 0.3
  const m = (l + r) / 2
  for (const [a, b] of [
    [l, m],
    [m, r],
  ]) {
    bars(f, a, b, y0, rail, z, 2, 2, varnish)
    bars(f, a, b, rail + 0.03, y1, z, 2, 4, varnish)
  }
  f.use('oak', varnish)
  f.box(m, rail - 0.035, z, r - l, 0.09, 0.075, 0.006)
  f.box(m, y0, z, 0.09, y1 - y0, 0.07, 0.006)
}
// A dim recess behind the glass of a room that nobody photographed.
function shade(f: Form, l: number, r: number, y0: number, y1: number, z: number, deep: number) {
  f.use('plaster', 0x2a2722)
  f.quad([l, y0, z - deep], [r, y0, z - deep], [r, y1, z - deep], [l, y1, z - deep])
}
function closed(f: Form, x: number) {
  const [l, r] = [x - upper.half, x + upper.half]
  bars(f, l, r, upper.y[0], upper.y[1], -0.08, 2, 3, varnish)
  shade(f, l, r, upper.y[0], upper.y[1], -0.1, 0.05)
}
// Only the part of each opening that lies in a band of the wall.
export const between = (y0: number, y1: number, gaps: readonly Gap[]) =>
  gaps
    .filter((g) => g.foot(0) < y1 - 1e-4 && g.head(0) > y0 + 1e-4)
    .map((g) => gap(g.from, g.to, Math.max(y0, g.foot(0)), Math.min(y1, g.head(0))))
// The back of the porch: high windows, a grey dado under two blue lines, and the doors.
function porchBack(f: Form) {
  const [x0, x1] = portico.x
  const from = porch.east
  const u = (x: number) => from - x
  const deep = 0.2
  const holes: Gap[] = [
    ...doorways.map(([a, b]) => gap(u(a), u(b), 0, door.head)),
    ...doorways.map(([a, b]) => gap(u(a), u(b), door.light[0], door.light[1])),
    ...porchWindows.map(([a, b]) => gap(u(a), u(b), high.y[0], high.y[1])),
  ]
  const grey = 0x99968f
  const paint = (l: number, r: number, gaps: readonly Gap[]) => {
    const plain = { f, curve: () => 0, tone: () => 1 }
    for (const [colour, y0, y1, out] of [
      [grey, 0, 1.75, 0],
      [slate, 1.75, 1.782, 0.002],
      [cream, 1.782, 1.83, 0.001],
      [slate, 1.83, 1.86, 0.002],
      [0xc4bcad, 1.86, wall.top, 0],
    ])
      skin(plain, 'stucco', colour, gap(l, r, y0, y1), between(y0, y1, gaps), out)
  }
  facing(f, [from, porch.back], [wall.west, porch.back], (long) => {
    paint(0, long - wall.thick, holes)
    f.use('stucco', 0xc4bcad, 0.95)
    for (const g of holes) {
      const [a, b, c, d] = [g.from, g.to, g.foot(0), g.head(0)]
      f.quad([a, c, -deep], [a, c, 0], [a, d, 0], [a, d, -deep])
      f.quad([b, c, 0], [b, c, -deep], [b, d, -deep], [b, d, 0])
      f.quad([a, d, 0], [b, d, 0], [b, d, -deep], [a, d, -deep])
      f.quad([a, c, -deep], [b, c, -deep], [b, c, 0], [a, c, 0])
    }
    for (const [a, b] of porchWindows) bars(f, u(a), u(b), high.y[0], high.y[1], -0.1, 6, 3)
    for (const [a, b] of doorways) {
      const [l, r] = [u(b), u(a)]
      bars(f, l, r, door.light[0], door.light[1], -0.1, 3, 2)
      trim(f, l, r, door.head)
      // The leaf stands open into the room.
      f.at(l + 0.03, 0, -deep, 98, () => leafOf(f, r - l - 0.06))
    }
    // A framed notice too small to read.
    const m = u(-4.43)
    f.use('oak', iron)
    f.box(m, 1.13, 0.012, 0.27, 0.56, 0.024, 0.003)
    f.use('stucco', 0xc9c6bd)
    f.quad(
      [m - 0.12, 1.145, 0.0246],
      [m + 0.12, 1.145, 0.0246],
      [m + 0.12, 1.675, 0.0246],
      [m - 0.12, 1.675, 0.0246],
    )
    f.use('metal', 0x55524c)
    f.tube(
      [
        [m, 1.69, 0.008],
        [m, 1.9, 0.004],
      ],
      0.002,
      4,
    )
  })
  // The side walls of the porch. The blue door to the small room is shut: nobody photographed it.
  facing(f, [porch.east, front + portico.deep], [porch.east, porch.back], (long) => {
    const at = (z: number) => z - front - portico.deep
    const way = gap(at(sideDoor.z[0]), at(sideDoor.z[1]), 0, sideDoor.head)
    paint(0, long, [way])
    trim(f, way.from, way.to, sideDoor.head)
    f.at(way.from, 0, -0.06, 0, () => panelled(f, way.to - way.from))
  })
  facing(
    f,
    [wall.west + wall.thick, porch.back],
    [wall.west + wall.thick, front + portico.deep],
    (long) => paint(0, long, []),
  )
  // The inside of the front wall over the opening and beside it.
  facing(f, [wall.west, front + portico.deep], [porch.east, front + portico.deep], () => {
    const w = (x: number) => x - wall.west
    skin({ f, curve: () => 0, tone: () => 1 }, 'stucco', 0xc4bcad, gap(0, w(porch.east), 0, wall.top), [
      gap(w(x0), w(x1), 0, portico.head),
    ])
  })
  // Floor and ceiling.
  f.use('stucco', 0xa39b8c)
  deck(
    f,
    [
      [porch.east, front],
      [porch.east, porch.back + deep],
      [wall.west + 0.25, porch.back + deep],
      [wall.west, front],
    ],
    -0.36,
    0,
  )
  f.use('stucco', 0xb7afa0)
  deck(
    f,
    [
      [porch.east, front + 0.1],
      [porch.east, porch.back],
      [wall.west + 0.1, porch.back],
      [wall.west + 0.1, front + 0.1],
    ],
    4.02,
    4.2,
  )
  lamp(f, -4.6, 29.8, 4.02)
}
// Two blue mouldings with a line of ochre between them round a doorway.
function trim(f: Form, l: number, r: number, head: number) {
  for (const [out, w, colour, high] of [
    [0, 0.045, iron, 0.03],
    [0.045, 0.05, cream, 0.018],
    [0.095, 0.035, iron, 0.026],
  ] as const) {
    f.use('oak', colour)
    for (const [x, s] of [
      [l, -1],
      [r, 1],
    ])
      f.box(x + s * (out + w / 2), 0, high / 2 - 0.002, w, head + out + w, high, 0.003)
    f.box((l + r) / 2, head + out, high / 2 - 0.002, r - l + 2 * out, w, high, 0.003)
  }
}
// A glazed leaf, hinged at x 0.
function leafOf(f: Form, w: number) {
  const tall = door.head - 0.03
  bars(f, 0, w, 0.92, tall, 0, 2, 4)
  f.use('oak', iron)
  f.box(w / 2, 0.02, 0, w, 0.12, 0.045, 0.004)
  f.box(w / 2, 0.86, 0, w, 0.09, 0.045, 0.004)
  bars(f, 0, w, 0.14, 0.86, 0, 2, 1)
  f.use('metal', 0x9a8455)
  f.box(w - 0.05, 1.02, 0.035, 0.03, 0.16, 0.02, 0.003)
}
function panelled(f: Form, w: number) {
  const tall = sideDoor.head
  const half = w / 2
  for (const s of [0, 1])
    f.at(s * half, 0, 0, 0, () => {
      f.use('oak', iron, 1.05)
      f.box(half / 2, 0, -0.02, half - 0.006, tall, 0.03, 0.003)
      for (const [y0, y1] of [
        [0.14, 0.78],
        [0.94, tall - 0.12],
      ]) {
        f.use('oak', iron, 1.2)
        for (const y of [y0, y1 - 0.02]) f.box(half / 2, y, -0.002, half - 0.13, 0.02, 0.018, 0.003)
        for (const x of [0.075, half - 0.075]) f.box(x, y0, -0.002, 0.02, y1 - y0, 0.018, 0.003)
      }
    })
  // Small panes in the upper half, as the door shows on both plates.
  for (const s of [0, 1]) bars(f, s * half + 0.09, (s + 1) * half - 0.09, 1.0, tall - 0.17, 0.0, 2, 5)
  f.use('plaster', 0x1d1c1e)
  f.quad([0, 0, -0.03], [w, 0, -0.03], [w, tall, -0.03], [0, tall, -0.03])
}
export function lamp(f: Form, x: number, z: number, y: number) {
  f.use('metal', 0x8c8577)
  f.lathe(
    x,
    z,
    [
      [y - 0.05, 0],
      [y - 0.05, 0.05],
      [y, 0.06],
    ],
    16,
  )
  f.tube(
    [
      [x, y - 0.04, z],
      [x, y - 0.24, z],
    ],
    0.007,
    6,
  )
  f.use('glaze', 0xd9d5c8)
  f.lathe(
    x,
    z,
    Array.from({ length: 9 }, (_, k) => {
      const t = -Math.PI / 2 + (k * Math.PI) / 16
      return [y - 0.26 + 0.17 * Math.sin(t) * 0.8, 0.19 * Math.cos(t)]
    }),
    24,
  )
}
// Round shafts with two rings under a square block, straight on a low square foot.
function columns(f: Form) {
  for (const [x, z] of portico.columns) {
    f.use('roughcast', render, 1.02)
    f.box(x, 0, z, 0.44, 0.09, 0.44, 0.01)
    const r = 0.187
    f.lathe(
      x,
      z,
      [
        [0.09, r + 0.004],
        [2.5, r - 0.004],
        [2.51, r + 0.014],
        [2.57, r + 0.014],
        [2.58, r + 0.002],
        [2.63, r + 0.002],
        [2.64, r + 0.018],
        [2.76, r + 0.024],
      ],
      36,
    )
    f.box(x, 2.76, z, 0.44, 0.63, 0.46, 0.012)
  }
}
const normal = (a: P, b: P): P => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
}
// A line moved outwards, for somebody who walks it with the building on the right.
function outset(line: readonly P[], out: number): P[] {
  return line.map((p, i) => {
    const a = i ? normal(line[i - 1], p) : normal(p, line[1])
    const b = i < line.length - 1 ? normal(p, line[i + 1]) : a
    const k = 1 + a[0] * b[0] + a[1] * b[1]
    return [p[0] + ((a[0] + b[0]) / k) * out, p[1] + ((a[1] + b[1]) / k) * out]
  })
}
// The octagon over the roof, with its panels of tile and its cornice.
function tower(f: Form) {
  const line: P[] = [...octagon].reverse()
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    facing(f, a, b, (long) => {
      const plain = { f, curve: () => 0, tone: rain(20 + i) }
      const main = i === 3
      const [l, r] = [mosaic.margin, long - mosaic.margin]
      const holes: Gap[] = [gap(l, r, mosaic.y[0], mosaic.y[1])]
      if (main) holes.push(gap(line[2][0] - slot.x[1], line[2][0] - slot.x[0], wall.top, slot.y[1]))
      const low = wall.top
      skin(plain, 'roughcast', render, gap(0, long, low, cornice.foot), holes)
      const m = (l + r) / 2
      panel(f, l, r, long > 1.9 ? [m - 0.55, m + 0.55] : [m])
      if (main) {
        f.use('roughcast', render, 0.95)
        const [a0, b0] = [line[2][0] - slot.x[1], line[2][0] - slot.x[0]]
        f.quad([a0, slot.y[1], 0], [b0, slot.y[1], 0], [b0, slot.y[1], -0.3], [a0, slot.y[1], -0.3])
        f.quad([a0, wall.top, -0.3], [a0, wall.top, 0], [a0, slot.y[1], 0], [a0, slot.y[1], -0.3])
        f.quad([b0, wall.top, 0], [b0, wall.top, -0.3], [b0, slot.y[1], -0.3], [b0, slot.y[1], 0])
      }
    })
  }
  // The wall leans out into the cornice.
  crown(f, line, cornice.out)
  const block: P[] = [
    [wing.west, wing.north],
    [wing.west, back],
    [wall.east, back],
    [wall.east, wing.north],
  ]
  crown(f, [...block.slice(0, 1).map((p): P => [octagon[0][0], p[1]]), ...block], 0.42)
}
// Soffit, a brick-red band with bulbs before it, and a pale slab.
function crown(f: Form, line: readonly P[], out: number) {
  const { foot, band, top } = cornice
  const [edge, inner] = [outset(line, out), outset(line, out - 0.05)]
  for (let i = 1; i < line.length; i++) {
    const [a, b, A, B, p, q] = [line[i - 1], line[i], edge[i - 1], edge[i], inner[i - 1], inner[i]]
    const v = ([x, z]: P, y: number): XYZ => [x, y, z]
    f.use('roughcast', render, 0.96)
    f.quad(v(p, foot), v(q, foot), v(b, foot - 0.1), v(a, foot - 0.1))
    f.use('stucco', 0x84604a)
    f.quad(v(p, foot), v(q, foot), v(q, band), v(p, band))
    f.use('roughcast', 0xc7bfb0)
    f.quad(v(A, band), v(B, band), v(B, top), v(A, top))
    f.quad(v(p, band), v(q, band), v(B, band), v(A, band))
    bulbs(f, v(outset(line, out - 0.02)[i - 1], band), v(outset(line, out - 0.02)[i], band))
  }
}
// Clear pears hang from a socket every twenty centimetres.
function bulbs(f: Form, a: XYZ, b: XYZ, pitch = 0.2) {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2])
  const n = Math.max(1, Math.round(long / pitch))
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const [x, y, z] = a.map((v, k) => v + (b[k] - v) * t)
    f.use('stucco', 0xb8b1a4)
    f.lathe(
      x,
      z,
      [
        [y - 0.055, 0.016],
        [y, 0.019],
      ],
      8,
    )
    f.use('glaze', 0xd8d4c6, f.vary(0.06))
    f.lathe(
      x,
      z,
      [
        [y - 0.152, 0],
        [y - 0.149, 0.013],
        [y - 0.138, 0.024],
        [y - 0.12, 0.0295],
        [y - 0.103, 0.028],
        [y - 0.082, 0.021],
        [y - 0.062, 0.0145],
        [y - 0.052, 0.013],
      ],
      10,
    )
  }
}
function roofs(f: Form) {
  const line = eave.line as readonly P[]
  const { low, top } = eave
  // The slab of the eaves, with a dark course of stains on its edge.
  f.use('roughcast', concrete, 0.98)
  deck(
    f,
    [...line, [wing.west, wing.north], [octagon[0][0], wing.north], octagon[1], [0.2, 28.3]],
    low,
    top,
  )
  const edge = [...line].reverse()
  for (let i = 1; i < edge.length; i++)
    facing(f, edge[i - 1], edge[i], (long) => {
      const n = Math.ceil(long / 0.12)
      for (let k = 0; k < n; k++) {
        const [a, b] = [(k * long) / n, ((k + 1) * long) / n]
        f.use('roughcast', 0xbdb4a4, 0.62 + 0.42 * Math.min(1, f.random() * 1.7))
        f.quad(
          [a, top - 0.035, 0.004],
          [b, top - 0.035, 0.004],
          [b, top + 0.004, 0.004],
          [a, top + 0.004, 0.004],
        )
      }
      f.use('roughcast', 0xc2b9a9)
      f.box(long / 2, low - 0.012, 0.004, long, 0.05, 0.03, 0.006)
      if (i > 0 && i < edge.length) bulbs(f, [0, low - 0.01, 0.002], [long, low - 0.01, 0.002])
    })
  // Ribs under the front eaves, deepest at the wall.
  for (const x of eave.ribs) {
    f.use('roughcast', concrete, 0.93)
    const [z0, z1] = [front, 26.42]
    const w = 0.1
    const s = (z: number, y: number, side: number): XYZ => [x + side * w, y, z]
    const h = (z: number) => low - (z === z0 ? 0.2 : 0.07)
    f.quad(s(z1, h(z1), -1), s(z1, h(z1), 1), s(z0, h(z0), 1), s(z0, h(z0), -1))
    f.quad(s(z0, h(z0), 1), s(z1, h(z1), 1), s(z1, low, 1), s(z0, low, 1))
    f.quad(s(z1, h(z1), -1), s(z0, h(z0), -1), s(z0, low, -1), s(z1, low, -1))
    f.quad(s(z1, h(z1), 1), s(z1, h(z1), -1), s(z1, low, -1), s(z1, low, 1))
  }
  // The roof of the octagon is level, that of the wing rises a little to the middle.
  const o = cornice.out
  f.use('stucco', 0xa8a294)
  const eight = outset([...octagon].reverse(), o)
  deck(f, eight, cornice.top - 0.03, cornice.top)
  const e = 0.42
  const [w0, w1, n0, n1] = [wing.west - e, wall.east + e, wing.north - e, back + e]
  const [m, a, b] = [(w0 + w1) / 2, n0 + 2.4, n1 - 2.4]
  const [y, h] = [cornice.top, cornice.top + 0.55]
  const c: XYZ[] = [
    [w0, y, n0],
    [w1, y, n0],
    [w1, y, n1],
    [w0, y, n1],
  ]
  const [p, q]: XYZ[] = [
    [m, h, a],
    [m, h, b],
  ]
  f.tri(c[1], c[0], p)
  f.quad(c[0], c[3], q, p)
  f.tri(c[3], c[2], q)
  f.quad(c[2], c[1], p, q)
}
// The west side: a niche with a box of geraniums, and a shallow panel over the platform.
function flankOf(f: Form) {
  const a: P = [wall.west, front]
  const b: P = [wall.southWest, back]
  const [n0, n1, foot, head] = flank.niche
  const [p0, p1, low, high] = flank.panel
  const at = (z: number) => z - front
  straight(f, a, b, {
    low: wall.under,
    high: wall.top,
    gaps: [gap(at(n0), at(n1), foot, head), gap(at(p0), at(p1), low, high)],
    thick: 0.22,
    colour: render,
    lining: false,
    tone: rain(12),
  })
  facing(f, a, b, () => {
    f.use('roughcast', render, 0.9)
    f.quad([at(n0), foot, -0.22], [at(n1), foot, -0.22], [at(n1), head, -0.22], [at(n0), head, -0.22])
    f.use('roughcast', render, 0.96)
    f.quad([at(p0), low, -0.035], [at(p1), low, -0.035], [at(p1), high, -0.035], [at(p0), high, -0.035])
    // The box is a half round trough of cement that tapers to its foot.
    const m = (at(n0) + at(n1)) / 2
    f.use('roughcast', concrete)
    const w = 0.52
    const rim = 0.24
    const section = [
      [1.52, rim],
      [1.42, rim * 0.96],
      [1.3, rim * 0.6],
      [1.2, 0.02],
    ]
    for (let i = 1; i < section.length; i++) {
      const [[y0, z0], [y1, z1]] = [section[i - 1], section[i]]
      const [s0, s1] = [w * (0.55 + (0.45 * z0) / rim), w * (0.55 + (0.45 * z1) / rim)]
      f.quad([m - s1, y1, z1], [m + s1, y1, z1], [m + s0, y0, z0], [m - s0, y0, z0])
      f.quad([m - s1, y1, 0], [m - s1, y1, z1], [m - s0, y0, z0], [m - s0, y0, 0])
      f.quad([m + s1, y1, z1], [m + s1, y1, 0], [m + s0, y0, 0], [m + s0, y0, z0])
    }
    f.use('mud', 0x4a3a2a)
    f.quad([m - w, 1.49, rim], [m + w, 1.49, rim], [m + w, 1.49, -0.2], [m - w, 1.49, -0.2])
  })
}
// The open ground floor: a slab on square pillars, with splayed corners under the beams.
function under(f: Form) {
  const line: P[] = [
    [wall.east, front],
    [wall.east, back],
    [wall.southWest, back],
    [wall.west, front],
  ]
  f.use('roughcast', concrete, 0.8)
  deck(f, line, wall.under - 0.02, wall.under + 0.08)
  const ground = -2.05
  const splay = (x: number, z: number, dx: number, dz: number) => {
    const [w, h, t] = [0.55, 0.42, 0.13]
    const [y, e] = [wall.under, 0.24]
    const p = (s: number, high: number, side: number): XYZ => [
      x + dx * (e + s) + dz * side * t,
      high,
      z + dz * (e + s) + dx * side * t,
    ]
    f.quad(p(0, y - h, 1), p(w, y, 1), p(w, y, -1), p(0, y - h, -1))
    f.quad(p(0, y - h, -1), p(w, y, -1), p(w, y, 1), p(0, y - h, 1))
    f.tri(p(0, y - h, 1), p(w, y, 1), p(0, y, 1))
    f.tri(p(w, y, 1), p(0, y - h, 1), p(0, y, 1))
    f.tri(p(w, y, -1), p(0, y - h, -1), p(0, y, -1))
    f.tri(p(0, y - h, -1), p(w, y, -1), p(0, y, -1))
  }
  for (const [x, z] of piers) {
    f.use('roughcast', concrete, f.vary(0.03))
    f.box(x, ground, z, 0.52, wall.under - ground, 0.52, 0.012)
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const [u, v] = [x + dx * 0.8, z + dz * 0.8]
      if (u > wall.west && u < wall.east && v < back) splay(x, z, dx, dz)
    }
  }
}
function terraceOf(f: Form) {
  const { floor, front: near, top, west, east: right, thick } = terrace
  f.use('stucco', 0xa8a092)
  deck(
    f,
    [
      [right[1], near + 0.05],
      [right[1], front],
      [west[1], front],
      [west[1], near + 0.05],
    ],
    floor - 0.2,
    floor,
  )
  // Outer and inner faces are laid a wall's thickness apart, with one cap over both.
  const ring = (line: P[], seed: number) => {
    const inner = outset(line, -thick)
    const foot = -0.74
    for (let i = 1; i < line.length; i++) {
      stained(f, line[i - 1], line[i], foot, top, seed + i)
      f.use('roughcast', concrete, 0.9)
      facing(f, line[i - 1], line[i], (w) =>
        f.quad([0, -2.05, 0], [w, -2.05, 0], [w, foot, 0], [0, foot, 0]),
      )
      stained(f, inner[i], inner[i - 1], floor, top, seed + i + 5, 0.3)
    }
    stained(f, inner[0], line[0], foot, top, seed + 9)
    const n = line.length - 1
    stained(f, line[n], inner[n], foot, top, seed + 10)
    f.use('roughcast', concrete, 1.05)
    deck(f, [...line, ...[...inner].reverse()], top - 0.05, top + 0.004)
  }
  ring(
    [
      [west[0], near],
      [west[1], near],
      [west[1], front],
    ],
    1.7,
  )
  const r = 0.3
  const bend = Array.from({ length: 7 }, (_, i): P => {
    const t = (i / 6) * (Math.PI / 2)
    return [right[1] - r + r * Math.cos(t), near + r - r * Math.sin(t)]
  })
  ring([[right[1], front], ...bend, [right[0], near]], 4.1)
  // Four worn steps, each wider than the one over it.
  for (const [w, e, z, y] of [...steps].reverse()) {
    f.use('roughcast', 0xb8b0a2, f.vary(0.03))
    f.box((w + e) / 2, -0.8, (z + near + 0.4) / 2, e - w, y + 0.8, near + 0.4 - z, 0.02)
  }
}
