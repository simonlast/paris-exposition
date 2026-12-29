import { worn } from '../outer/espagneTile.ts'
import type { P } from '../outer/alsace.ts'
import type { Form } from '../cours/form.ts'
import { border, gap, skin, type Gap, type Skin } from './mairieSkin.ts'
import {
  bay,
  floor,
  letters,
  loggia,
  porch,
  roof,
  river as bank,
  roofLine,
  slits,
  upper,
  wall,
} from './tousPlan.ts'

export const ochre = 0xaa9d86
// The wall to the river was a golden ochre: beside the grey tower of the church in A47106S its red
// over green is 1.29 times, and its green over blue 1.43 times the tower's.
const gold = 0xab9671
export const concrete = 0xaea596
// The undersides of the roofs, which every plate shows in deep shade.
const soffit = 0x4b443b
export const cement = 0xa8a396
export const timber = 0x445272
// Every opening of the plates shows dark walls behind it. Their exact colour is inferred.
export const inside = 0x4d3f31
const degrees = 180 / Math.PI
export const span = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1])
// Work on the wall from a to b, left to right for someone outside: x along it, z outwards.
export const facing = (f: Form, a: P, b: P, fn: (length: number) => void) =>
  f.at(a[0], 0, a[1], Math.atan2(b[1] - a[1], b[0] - a[0]) * degrees, () => fn(span(a, b)))
const flat = () => 0
const even = () => 1
// Half the width of a drip or a seam.
const thin = 0.018
export type Face = {
  low: number
  high: number
  gaps?: readonly Gap[]
  // Openings with something else in them, which have no reveal of the wall's own.
  bare?: readonly Gap[]
  thick?: number
  colour?: number
  // Coarser at the foot of the front than above it (A47995).
  coat?: 'tyrol' | 'clotted'
  lining?: number | false
  tone?: (x: number, y: number) => number
  // Water from the flower boxes: where it runs down, from what height, and how dark.
  drips?: readonly (readonly [x: number, top: number, dark: number])[]
  // Heights at which a day's work of roughcast met the next.
  seams?: readonly number[]
  // How much shorter the lining is at each end, so that linings meet in a corner.
  trim?: P
}
// A straight wall with openings: roughcast outside, reveals, and plaster within.
export function straight(f: Form, a: P, b: P, face: Face) {
  const {
    low,
    high,
    gaps = [],
    bare = [],
    thick = wall.thick,
    colour = ochre,
    coat = 'tyrol',
    lining = inside,
    drips = [],
    seams = [],
    trim = [0, 0],
  } = face
  facing(f, a, b, (w) => {
    const plain = face.tone ?? even
    const tone = (x: number, y: number) => {
      let k = plain(x, y)
      for (const [at, top, dark] of drips)
        if (Math.abs(x - at) < 1e-3 && y < top) k *= 1 - dark * (0.75 + 0.25 * Math.sin(3 * y + at))
      for (const at of seams) if (Math.abs(y - at) < 1e-3) k *= 0.9
      return k
    }
    const outer: Skin = { f, curve: flat, tone }
    // Openings without height only cut the wall there, so that a thin line can have its own tone.
    const cuts = [
      ...drips.flatMap(([at, top]) => [gap(at - thin, at, top, top), gap(at, at + thin, top, top)]),
      ...seams.flatMap((y) => [-1.6, 0, 1.6].map((k) => gap(0, w, y + k * thin, y + k * thin))),
    ]
    skin(outer, coat, colour, gap(0, w, low, high), [...gaps, ...bare, ...cuts])
    f.use(coat, colour, 0.97)
    for (const g of gaps) border(outer, g, -thick, 0)
  })
  if (lining !== false)
    facing(f, b, a, (w) => {
      // An opening that starts nearer the corner than the lining does is cut at its edge.
      const [l, r] = [trim[1], w - trim[0]]
      const turned = [...gaps, ...bare].map((g) =>
        gap(Math.max(l, w - g.to), Math.min(r, w - g.from), g.foot(0), g.head(0)),
      )
      skin(
        { f, curve: flat, tone: even },
        'plaster',
        lining,
        gap(trim[1], w - trim[0], low, high),
        turned,
        thick,
      )
    })
}
// A level slab over an outline of the plan, with its underside.
export function deck(f: Form, line: readonly P[], low: number, high: number) {
  f.at(
    0,
    low,
    0,
    0,
    () =>
      f.slab(
        line.map(([x, z]) => [x, -z]),
        0,
        high - low,
        [],
        true,
      ),
    -Math.PI / 2,
  )
}
const rain = (seed: number, deep = 0.14) => worn(seed, deep)

export function shell(f: Form) {
  const { east, north, south, west } = wall
  const [far, near]: P[] = [
    [east, south],
    [east, north],
  ]
  const up = (z: number) => south - z
  const across = (x: number) => east - x
  const band = gap(letters.from, letters.to, letters.low, letters.high)
  const windows = (list: readonly P[], u: (v: number) => number) =>
    list.map(([l, r]) => gap(u(l), u(r), upper.sill, upper.head))
  straight(f, far, near, {
    low: floor.under,
    high: roof.under,
    gaps: windows(upper.east, up),
    bare: [band],
    trim: [0, wall.thick],
    tone: rain(31),
  })
  const northBand = gap(0.02, 0.02 + letters.wide * letters.shrink, letters.low, letters.high)
  straight(f, near, [bay.to, north], {
    low: floor.under,
    high: roof.under,
    gaps: windows(upper.north, across),
    bare: [northBand],
    trim: [wall.thick, 0],
    tone: rain(32),
  })
  facing(f, far, near, () => f.at(letters.from, 0, 0, 0, () => lettering(f)))
  facing(f, near, [west, north], () => f.at(0.02, 0, 0, 0, () => lettering(f, letters.shrink)))
  river(f)
  // Against the town hall.
  straight(f, [bay.from, north], [west, north], { low: 0, high: roof.under, thick: 0.2 })
  straight(f, [west, north], [west, south], { low: 0, high: roof.under, thick: 0.2 })
  porchWalls(f)
  roofs(f)
}

// The letters are part of the wall: they stand between grounds of glazed tile.
function lettering(f: Form, k = 1) {
  const w = letters.wide * k
  const { low, high } = letters
  f.use('tyrol', ochre)
  f.slab(
    [
      [0, low],
      [w, low],
      [w, high],
      [0, high],
    ],
    -0.024,
    0.024,
    letters.grounds.map((g) => g.map(([x, y]) => [(x / 420) * k, high - y / 420])),
  )
}

function river(f: Form) {
  const { east, south, west } = wall
  // The porch and the main block share this wall. It rises to the main roof only behind the porch.
  const openings = slits.map(([l, r, foot, head]) => gap(l - west, r - west, foot, head))
  const { door, show, tall, vent, plinth } = bank
  const holes = [
    gap(vent.from - west, vent.to - west, vent.foot, vent.head),
    gap(door.from - west, door.to - west, bank.sill.y, door.head),
    gap(show.from + 0.03 - west, show.to - 0.03 - west, show.sill, show.head),
    ...tall.at.map(([l, r]) => gap(l - west, r - west, tall.sill, tall.head)),
  ]
  straight(f, [west, south], [east, south], {
    low: 0.35,
    high: roof.under,
    gaps: [...openings.slice(1), ...holes],
    tone: rain(33, 0.18),
    colour: gold,
    drips: [[slits[1][0] + 0.05 - west, slits[1][2] - 0.02, 0.5]],
    thick: 0.34,
  })
  straight(f, [east, south], [porch.east, south], {
    low: 0.35,
    high: porch.roofs[0].under,
    gaps: [gap(0, 0.42, slits[0][2], slits[0][3])],
    colour: gold,
    tone: rain(34, 0.18),
    drips: [
      [0.04, slits[0][2] - 0.02, 0.25],
      [0.39, slits[0][2] - 0.02, 0.55],
    ],
    seams: [1.7],
    trim: [0, 0.36],
    thick: 0.34,
  })
  f.use('stone', cement)
  facing(f, [west, south], [porch.east + 0.05, south], (w) => {
    f.box((door.from - west) / 2, 0, -0.1, door.from - west, plinth[0], 0.26, 0.012)
    const from = door.to - west
    f.slab(
      [
        [from, 0],
        [w, 0],
        [w, plinth[1]],
        [from, plinth[0]],
      ],
      -0.2,
      0.23,
    )
  })
  f.use('metal', 0x23262b)
  for (let i = 0; i < 4; i++)
    f.box(vent.from + 0.03 + i * 0.06, vent.foot, south - 0.05, 0.012, vent.head - vent.foot, 0.012)
}

function porchWalls(f: Form) {
  const { south, east } = wall
  const P = porch
  const top = P.roofs[0].under
  const u = (z: number) => south - z
  straight(f, [P.east, south], [P.east, P.north], {
    low: 0,
    high: top,
    gaps: [gap(u(loggia.to), u(loggia.from), 0, loggia.head)],
    tone: rain(35),
    trim: [0.34, 0.12],
    thick: 0.36,
  })
  const edge = span([P.east, P.north], [east - 0.13, P.in])
  straight(f, [P.east, P.north], [east - 0.13, P.in], {
    low: 0,
    high: top,
    gaps: [gap(edge - porch.door[1], edge - porch.door[0], 0.2, 2.28)],
    tone: rain(36),
    trim: [0.12, 0.3],
  })
  // Between the two roofs of the porch.
  const step = P.roofs[1]
  f.use('tyrol', ochre)
  f.box(
    (east + step.east - 0.42) / 2,
    P.roofs[0].top,
    (step.north + 0.45 + south) / 2,
    step.east - 0.42 - east + 0.2,
    step.under - P.roofs[0].top,
    south - step.north - 0.45,
  )
}

function roofs(f: Form) {
  f.use('stucco', concrete)
  deck(f, roofLine, roof.under, roof.top)
  f.use('stucco', soffit)
  deck(f, roofLine, roof.under - 0.004, roof.under + 0.004)
  // A moulding of two steps under the eaves carries a row of electric bulbs.
  const inner: P[] = [
    [wall.east, wall.south],
    [wall.east, wall.north],
    [bay.to, wall.north],
    [bay.mid, wall.north - bay.out],
    [bay.from, wall.north - bay.out],
    [bay.from, wall.north],
  ]
  inner.slice(1).forEach((b, i) => eaves(f, inner[i], b, roof.under))
  // Towards the river the moulding is as dark as the soffit, and a smooth board closes the slab.
  eaves(f, [wall.west, wall.south], [wall.east, wall.south], roof.under, 0.4)
  f.use('plaster', concrete)
  f.box(
    (wall.west + wall.east + roof.out) / 2,
    roof.under - 0.004,
    wall.south + roof.river + 0.004,
    wall.east + roof.out - wall.west,
    roof.top - roof.under + 0.004,
    0.012,
  )
  // Where the porch roofs run past the corner, their short ends have the paint of the wall.
  f.use('plaster', gold)
  for (const r of porch.roofs)
    f.box(
      wall.east - 0.103,
      r.under - 0.004,
      (wall.south + r.south) / 2,
      0.01,
      r.top - r.under + 0.004,
      r.south - wall.south + 0.002,
    )
  for (const r of porch.roofs) {
    f.use('stucco', concrete)
    deck(
      f,
      [
        [wall.east - 0.1, r.south],
        [r.east, r.south],
        [r.east, r.north],
        [wall.east - 0.1, r.inner],
      ],
      r.under,
      r.top,
    )
  }
  const [low, high] = porch.roofs
  f.use('stucco', soffit)
  for (const r of porch.roofs)
    deck(
      f,
      [
        [wall.east, r.south - 0.004],
        [r.east - 0.004, r.south - 0.004],
        [r.east - 0.004, r.north + 0.004],
        [wall.east, r.inner + 0.004],
      ],
      r.under - 0.004,
      r.under + 0.004,
    )
  eaves(f, [porch.east, wall.south], [porch.east, porch.north], low.under)
  eaves(f, [porch.east, porch.north], [wall.east - 0.13, porch.in], low.under)
  eaves(f, [wall.east + 0.05, wall.south], [porch.east, wall.south], low.under)
  eaves(f, [high.east - 0.42, wall.south], [high.east - 0.42, high.north], high.under)
  eaves(f, [wall.east + 0.05, wall.south], [high.east - 0.42, wall.south], high.under)
}
function eaves(f: Form, a: P, b: P, y: number, tone = 0.95) {
  facing(f, a, b, (w) => {
    f.use('stucco', concrete, tone)
    f.box(w / 2, y - 0.06, 0.05, w + 0.1, 0.06, 0.1, 0.008)
    f.box(w / 2, y - 0.105, 0.024, w + 0.05, 0.045, 0.05, 0.008)
    const n = Math.max(1, Math.round(w / 0.27))
    for (let i = 0; i < n; i++) bulb(f, ((i + 0.5) / n) * w, y - 0.028, 0.1)
  })
}
// A pear of frosted glass in a brass collar, pointing out and a little down.
function bulb(f: Form, x: number, y: number, z: number) {
  f.at(
    x,
    y,
    z,
    0,
    () => {
      f.use('metal', 0x8b7a56)
      f.lathe(
        0,
        0,
        [
          [-0.01, 0.017],
          [0.026, 0.017],
        ],
        8,
      )
      f.use('glaze', 0xaaa69b)
      f.lathe(
        0,
        0,
        [
          [0.022, 0.014],
          [0.04, 0.02],
          [0.062, 0.031],
          [0.084, 0.036],
          [0.104, 0.031],
          [0.117, 0.018],
          [0.121, 0],
        ],
        10,
      )
    },
    1.95,
  )
}

// A flower box: dark blue, with white slats behind its rails. x is its middle.
export function flowerBox(f: Form, x: number, y: number, z: number, w: number, d = 0.17) {
  const h = 0.2
  f.use('oak', timber, 0.62)
  f.box(x, y, z, w, 0.03, d, 0.004)
  f.box(x, y + h - 0.035, z + d / 2 - 0.012, w, 0.035, 0.024, 0.004)
  f.box(x, y + 0.03, z - 0.012, w, h - 0.05, d - 0.05)
  const parts = Math.max(1, Math.round(w / 1.15))
  for (let i = 0; i <= parts; i++)
    f.box(
      x - w / 2 + 0.02 + (i * (w - 0.04)) / parts,
      y + 0.02,
      z + d / 2 - 0.014,
      0.05,
      h - 0.05,
      0.026,
      0.003,
    )
  f.use('oak', 0xe6e4dc)
  for (let i = 0; i < parts; i++) {
    const from = x - w / 2 + 0.045 + (i * (w - 0.04)) / parts,
      run = (w - 0.04) / parts - 0.05
    const n = Math.max(2, Math.round(run / 0.088))
    for (let k = 0; k < n; k++)
      f.box(
        from + ((k + 0.5) * run) / n,
        y + 0.032,
        z + d / 2 - 0.02,
        (run / n) * 0.62,
        h - 0.075,
        0.014,
        0.002,
      )
  }
  f.use('mud', 0x4a3a2a)
  f.box(x, y + h - 0.06, z - 0.012, w - 0.03, 0.02, d - 0.05)
}
