import { Form, type XYZ } from '../cours/form.ts'
import { ellipse, rect, rim, wall, type P } from './alsace.ts'
import { berryCourt } from './berryCourt.ts'
import { room, sash } from './bretagne.ts'
import { rubble } from './masonry.ts'
import { slates } from './slates.ts'

// Une métairie moderne, the farm of Berry and Nivernais by Gauchery and Dreyer, plot 71
// of the scene. Metres in its own frame: the origin is the south-east corner of the
// farmhouse, x runs east along the avenue, z comes out to the south, y is up. The cameras
// of A45629, A73816X and plate II-55 were solved together, and the walls fall within
// 20 cm of plan VI of the official report. The back walls and the second house rest on
// that plan and on the air photograph. See research/atlas/berry.md.
export const cream = 0xcfc8b8
export const pale = 0xd3ccbc
export const paint = 0x738490
const deep = 0x54636d
export const clay = [0xa99585, 0x9f8b7b, 0xb09f90, 0x988475, 0xac9a8c, 0x9d9083, 0xa58c7b]
export const cement = 0xc6bfb1
export const roofing = { colours: clay, gauge: 0.108, width: 0.17, lift: 0.021, bed: 0x4a3a31 }

// Where the walls stand. `w` in the notes runs north, so it is -z here.
const house = { west: -9.1, link: -4.12, wing: -3.35, back: -7.21, north: -11.4, gable: -0.1 }

// The planes of the roofs, as heights over the plan.
const ridge = { x: -6.45, y: 6.62, end: -8.5 }
const east = (x: number) => ridge.y - 0.95 * (x - ridge.x)
const west = (x: number) => ridge.y - 1.15 * (ridge.x - x)
const hip = (z: number) => ridge.y - 1.005 * (ridge.end - z)
const apex = { x: -1.95, y: 5.42, z: -1.6 }
const wingEave = 3.34
const wingEast = (x: number) => apex.y - ((apex.y - wingEave) / (0.51 - apex.x)) * (x - apex.x)
const crest = { y: 5.77, z: -8.95 }
const backSouth = (z: number) => crest.y - 1.085 * (z - crest.z)
const backNorth = (z: number) => crest.y - 0.875 * (crest.z - z)

// Corner stones, long and short by turns, seen on both faces. The corner is the origin of
// the current frame, with the wall running to -x on the front and to -z on the side.
// `turn` is 1 where the side face lies on the right, -1 on the left.
export function quoins(f: Form, turn: 1 | -1, from: number, to: number, side = true) {
  let y = from,
    k = f.random() < 0.5 ? 0 : 1
  while (y < to - 0.08) {
    let h = 0.2 + 0.15 * f.random()
    if (to - y - h < 0.14) h = to - y
    const long = 0.42 + 0.2 * f.random(),
      short = 0.24 + 0.09 * f.random()
    const [a, b] = k % 2 ? [long, short] : [short, long]
    rubble(f, (-turn * a) / 2 + turn * 0.03, y, a, h - 0.012)
    if (side) f.at(0, 0, 0, turn * -90, () => rubble(f, (turn * b) / 2 - turn * 0.03, y, b, h - 0.012))
    y += h
    k++
  }
}
// The low course of rough stones the walls stand on.
export function footing(f: Form, from: number, to: number, high = 0.3) {
  let x = from
  while (x < to - 0.05) {
    let w = 0.26 + 0.36 * f.random()
    if (to - x - w < 0.2) w = to - x
    const split = f.random() < 0.35 ? 0.4 + 0.2 * f.random() : 1
    rubble(f, x + w / 2, -0.06, w - 0.012, (high + 0.06) * split, 0.055)
    if (split < 1)
      rubble(f, x + w / 2, -0.06 + (high + 0.06) * split, w - 0.012, (high + 0.06) * (1 - split), 0.05)
    x += w
  }
}
// Smooth cut stone over an opening or under it.
export function slab(f: Form, l: number, b: number, r: number, t: number, out = 0.03, into = 0.12) {
  f.use('stone', pale, f.vary(0.04))
  f.box((l + r) / 2, b, out - (out + into) / 2, r - l, t - b, out + into, 0.012)
}
// A line of rafter feet under an eave that runs along x, its slope falling towards +z.
// Beside a hip at one of `hips` they stop short, so that none comes through the next slope.
export function rafters(
  f: Form,
  xs: number[],
  y: number,
  z: number,
  slope: number,
  run = 0.62,
  hips: number[] = [],
) {
  f.use('plaster', paint, 0.62)
  for (const x of xs) {
    const long = Math.min(run, ...hips.map((h) => Math.max(0.08, 0.8 * Math.abs(h - x) - 0.1)))
    f.bar([x, y - 0.085, z - 0.03], [x, y - 0.085 + long * slope, z - 0.03 - long], 0.07, 0.1)
  }
}
const steps = (from: number, to: number, pitch: number) => {
  const n = Math.max(1, Math.round((to - from) / pitch))
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
}
// Hips are bedded in a pale band of lime. Ridges carry half-round tiles in the same lime.
export function limed(f: Form, a: XYZ, b: XYZ, r = 0.085) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    n = Math.max(3, Math.round(l / 0.16))
  f.use('stone', cement)
  f.tube(
    Array.from({ length: n + 1 }, (_, i): XYZ => {
      const t = i / n
      return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t + 0.008 * Math.sin(i * 2.3 + l),
        a[2] + (b[2] - a[2]) * t,
      ]
    }),
    (t) => r * (1 + 0.09 * Math.sin(t * n * 1.7 + l)),
    10,
  )
}
export function ridged(f: Form, a: XYZ, b: XYZ) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]),
    n = Math.round(l / 0.34)
  const at = (t: number, h = 0): XYZ => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t + h,
    a[2] + (b[2] - a[2]) * t,
  ]
  for (let i = 0; i < n; i++) {
    f.use('stone', clay[Math.floor(f.random() * clay.length)], f.vary(0.05))
    f.tube([at(i / n, 0.02), at((i + 0.97) / n, 0.02)], (t) => 0.095 - 0.012 * t, 12)
    // A collar of lime over every joint.
    f.use('stone', cement, f.vary(0.04))
    f.tube(
      [at((i - 0.12) / n, 0.022), at((i + 0.1) / n, 0.03), at((i + 0.24) / n, 0.02)],
      (t) => 0.088 + 0.03 * Math.sin(Math.PI * t),
      12,
    )
  }
}

// Grey-blue leaf laid back against the wall. The square at its head holds a wheel of
// eight bent bars, or tall leaves cut out of the boards.
function shutter(
  f: Form,
  l: number,
  b: number,
  r: number,
  t: number,
  kind: 'wheel' | 'leaves',
  z = 0.035,
) {
  const [x, w] = [(l + r) / 2, r - l]
  const [hl, hr, ht] = [l + 0.12, r - 0.11, t - 0.13]
  const hb = ht - (kind === 'wheel' ? (hr - hl) * 1.18 : 0.5)
  const hole = rect(hl, hb, hr, ht)
  f.use('plaster', paint)
  wall(f, rect(l, b, r, t), z + 0.035, 0.035, [hole])
  rim(f, rect(hl - 0.012, hb - 0.012, hr + 0.012, ht + 0.012), hole, z + 0.04, 0.012)
  // Joints of the boards below the opening, each with its bead.
  for (const k of [0.27, 0.5, 0.74]) {
    f.use('plaster', deep, 0.8)
    f.box(l + w * k, b + 0.02, z + 0.0355, 0.006, hb - b - 0.14, 0.002)
    f.use('plaster', paint, 1.06)
    f.box(l + w * k + 0.007, b + 0.02, z + 0.036, 0.007, hb - b - 0.14, 0.003)
  }
  const [cx, cy, rx, ry] = [(hl + hr) / 2, (hb + ht) / 2, (hr - hl) / 2, (ht - hb) / 2]
  if (kind === 'wheel') {
    f.use('metal', 0x5b4438)
    const ring = 0.4
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.32
      // From the small circle to the frame, bent like the arms of a pinwheel.
      const line = Array.from({ length: 7 }, (_, k): XYZ => {
        const s = k / 6,
          q = a + 0.72 * s * s - 0.16 * s,
          m = ring + (1.02 - ring) * s
        const edge = Math.min(1, 1 / Math.max(Math.abs(Math.cos(q)), Math.abs(Math.sin(q))) / 1.02)
        const k2 = s === 1 ? edge * 1.02 : m
        return [cx + rx * k2 * Math.cos(q), cy + ry * k2 * Math.sin(q), z + 0.015]
      })
      f.tube(line, 0.0075, 6)
      const c = a + Math.PI / 4
      f.tube(
        [0, 0.33, 0.67, 1].map((s): XYZ => {
          const q = a + (c - a) * s,
            m = ring * (1 - 0.09 * Math.sin(Math.PI * s))
          return [cx + rx * m * Math.cos(q), cy + ry * m * Math.sin(q), z + 0.015]
        }),
        0.0075,
        6,
      )
      // The corners of the square are cut off by a straight bar.
      if (i % 2) {
        const [sx, sy] = [i === 1 || i === 7 ? 1 : -1, i < 4 ? 1 : -1]
        f.tube(
          [
            [cx + rx * sx, cy + ry * 0.42 * sy, z + 0.015],
            [cx + rx * 0.42 * sx, cy + ry * sy, z + 0.015],
          ],
          0.0065,
          5,
        )
      }
    }
  } else {
    // Three upright leaves with their stalks, left standing in the opening.
    f.use('plaster', paint, 0.95)
    for (const k of [-0.6, 0, 0.6]) {
      f.slab(
        ellipse(cx + rx * k, cy + ry * 0.3, rx * 0.21, ry * 0.48, 14).map((p) => [...p]),
        z + 0.005,
        0.022,
      )
      f.box(cx + rx * k, hb, z + 0.015, 0.016, ry * 1.0, 0.02)
      for (const s of [-1, 1])
        f.bar(
          [cx + rx * k, hb + ry * 0.25, z + 0.015],
          [cx + rx * (k + 0.24 * s), hb + ry * 0.72, z + 0.015],
          0.014,
          0.02,
        )
    }
    f.box(x, (hb + ht) / 2 - 0.13, z + 0.015, hr - hl, 0.02, 0.018)
  }
  // Hooks and pintles.
  f.use('metal', 0x48525a)
  for (const y of [b + 0.25, t - 0.09]) f.box(x, y, z + 0.039, w * 0.86, 0.028, 0.007, 0.003)
}
// Painted laths before the wall for the climbers.
export function trellis(
  f: Form,
  l: number,
  b: number,
  r: number,
  t: number,
  nx: number,
  ny: number,
  z = 0.045,
  wide = 0.026,
) {
  f.use('plaster', deep, 0.92)
  for (let i = 0; i <= nx; i++) f.box(l + ((r - l) * i) / nx, b, z, wide, t - b, 0.02, 0.003)
  for (let j = 0; j <= ny; j++)
    f.box((l + r) / 2, b + ((t - b) * j) / ny - wide / 2, z + 0.02, r - l + wide, wide, 0.018, 0.003)
}
// Electric bulb under a dark socket on a bent arm.
function lamp(f: Form, x: number, y: number, out: number) {
  f.use('metal', 0x35383a)
  f.lathe(
    x,
    0.03,
    [
      [y - 0.05, 0],
      [y - 0.05, 0.05],
      [y + 0.05, 0.05],
      [y + 0.05, 0],
    ],
    16,
  )
  f.tube(
    [
      [x, y, 0.02],
      [x, y + 0.05, out * 0.5],
      [x, y + 0.01, out * 0.92],
      [x, y - 0.06, out],
    ],
    0.011,
    8,
  )
  f.lathe(
    x,
    out,
    [
      [y - 0.17, 0.034],
      [y - 0.13, 0.04],
      [y - 0.07, 0.028],
      [y - 0.05, 0],
    ],
    14,
  )
  f.use('metal', 0xa9adab)
  f.lathe(
    x,
    out,
    [
      [y - 0.185, 0.07],
      [y - 0.165, 0.052],
      [y - 0.14, 0.036],
    ],
    18,
  )
  f.use('pane', 0xe6e4da)
  f.lathe(
    x,
    out,
    [
      [y - 0.29, 0],
      [y - 0.28, 0.026],
      [y - 0.24, 0.044],
      [y - 0.2, 0.034],
      [y - 0.16, 0.02],
    ],
    16,
  )
}

function southFront(f: Form) {
  const one = rect(-2.62, 0.87, -1.42, 2.72),
    two = rect(-7.4, 0.87, -5.6, 2.99),
    loft = rect(-6.98, 4.28, -6.22, 5.0)
  f.use('roughcast', cream)
  wall(
    f,
    [
      [house.west, -0.05],
      [0, -0.05],
      [0, 3.3],
      [-3.5, 3.3],
      [-3.5, east(-3.5) - 0.06],
      [ridge.x, ridge.y - 0.07],
      [house.west, west(house.west) - 0.06],
    ],
    0,
    0.42,
    [one, two, loft],
  )
  sash(f, [-2.62, 0.87, -1.42, 2.72], -0.24, { rows: 3, cols: 1, colour: paint, curtain: 0.7 })
  // The wide window has a fixed light over its two leaves, behind white curtains.
  sash(f, [-7.4, 0.87, -5.6, 2.36], -0.26, { rows: 1, cols: 1, colour: paint, curtain: 0.97 })
  sash(f, [-7.4, 2.33, -5.6, 2.99], -0.26, { rows: 1, cols: 1, colour: paint, lights: 1 })
  sash(f, [-6.98, 4.28, -6.22, 5.0], -0.2, { rows: 2, cols: 1, colour: paint, frame: 0.05 })
  slab(f, -2.88, 2.72, -1.14, 2.98)
  slab(f, -7.7, 2.99, -5.28, 3.28, 0.045)
  slab(f, -7.12, 5.0, -6.08, 5.16)
  slab(f, -7.12, 4.14, -6.08, 4.28, 0.06)
  slab(f, -2.72, 0.7, -1.32, 0.87, 0.12)
  slab(f, -7.65, 0.69, -5.45, 0.87, 0.13)
  shutter(f, -3.27, 0.89, -2.65, 2.7, 'leaves')
  shutter(f, -1.39, 0.89, -0.82, 2.7, 'leaves')
  shutter(f, -8.5, 0.89, -7.44, 2.97, 'leaves')
  shutter(f, -5.56, 0.89, -4.55, 2.97, 'leaves')
  trellis(f, -5.12, 2.52, -0.08, 3.28, 17, 5)
  trellis(f, house.west + 0.08, 2.52, -7.78, 3.28, 4, 5)
  footing(f, house.west + 0.03, -0.35)
  quoins(f, 1, 0.24, 3.3)
  f.at(house.west, 0, 0, 0, () => quoins(f, -1, 0.24, 3.1))
}

// The front that looks east into the court, with the double door under a tail of the roof.
function doorFront(f: Form) {
  f.at(0, 0, 0, -90, () => {
    const long = -house.wing
    const door = rect(1.05, 0.02, 2.36, 2.52)
    f.use('roughcast', cream)
    wall(
      f,
      [
        [0, -0.05],
        [long, -0.05],
        [long, 3.3],
        [0, 3.3],
      ],
      0,
      0.42,
      [door],
    )
    room(f, [1.05, 0.02, 2.36, 2.52], -0.42, 2.6)
    // Lintel with two short ears.
    f.use('stone', pale)
    wall(
      f,
      [
        [0.72, 2.49],
        [1.01, 2.49],
        [1.01, 2.53],
        [2.4, 2.53],
        [2.4, 2.49],
        [2.65, 2.49],
        [2.65, 2.74],
        [0.72, 2.74],
      ],
      0.035,
      0.16,
    )
    f.use('plaster', paint, 0.9)
    f.box(1.705, 2.46, -0.03, 1.31, 0.07, 0.12, 0.008)
    for (const x of [1.08, 2.33]) f.box(x, 0.02, -0.08, 0.06, 2.45, 0.1, 0.006)
    // The inner leaf stands open on the right. A cord hangs across.
    f.at(2.27, 0, -0.14, 96, () => {
      f.use('plaster', deep)
      f.box(0.33, 0.05, 0, 0.62, 2.36, 0.045, 0.006)
      f.use('metal', 0xa88a4e)
      f.box(0.08, 1.02, 0.03, 0.05, 0.28, 0.008, 0.004)
    })
    f.use('wood', 0xb9a888)
    f.tube(
      Array.from({ length: 13 }, (_, i): XYZ => [
        1.08 + 1.2 * (i / 12),
        1.13 - 0.07 * Math.sin((Math.PI * i) / 12) + 0.04 * (i / 12),
        0.03,
      ]),
      0.011,
      7,
    )
    shutter(f, 0.41, 0.07, 1.03, 2.46, 'wheel')
    shutter(f, 2.38, 0.07, 2.99, 2.46, 'wheel')
    slab(f, 0.95, -0.06, 2.46, 0.05, 0.36, 0.3)
    // Struts under the tail of the roof, then the lamp.
    f.use('plaster', paint, 0.92)
    for (const w of [0.82, 2.44]) {
      f.bar([w, 2.76, 0.03], [w, 3.02, 0.72], 0.08, 0.13)
      f.box(w, 2.7, 0.04, 0.09, 0.62, 0.08, 0.01)
    }
    lamp(f, 1.86, 2.95, 0.34)
    footing(f, 0.3, 0.4, 0.2)
    f.at(long, 0, 0, 0, () => quoins(f, 1, 0, 3.3, false))
  })
  // The wall round the corner, on the side of the pergola.
  f.at(0, 0, house.wing, 180, () => {
    f.use('roughcast', cream)
    wall(
      f,
      [
        [0, -0.05],
        [-house.link, -0.05],
        [-house.link, 3.3],
        [0, 3.3],
      ],
      0,
      0.42,
    )
    quoins(f, -1, 0, 3.3, false)
  })
}

// The two walls in the corner of the court, behind the pergola.
function courtWalls(f: Form) {
  f.at(house.link, 0, 0, -90, () => {
    const [l, r] = [-house.wing, -house.back]
    const pane = [5.98, 1.7, 6.98, 3.0]
    f.use('roughcast', cream)
    wall(
      f,
      [
        [l, -0.05],
        [r, -0.05],
        [r, 3.6],
        [l, 3.6],
      ],
      0,
      0.4,
      [rect(pane[0], pane[1], pane[2], pane[3])],
    )
    sash(f, pane, -0.2, { lights: 1, cols: 5, rows: 6, colour: deep, frame: 0.055, dim: 1.2 })
    slab(f, pane[0] - 0.1, 1.58, pane[2] + 0.1, 1.7, 0.05)
  })
  f.at(0, 0, house.back, 0, () => {
    const door = rect(-2.6, 0.04, -1.66, 2.48)
    f.use('roughcast', cream)
    wall(
      f,
      [
        [house.link, -0.05],
        [house.gable, -0.05],
        [house.gable, 3.25],
        [house.link, 3.25],
      ],
      0,
      0.4,
      [door],
    )
    room(f, [-2.6, 0.04, -1.66, 2.48], -0.4, 2)
    slab(f, -2.76, 2.48, -1.36, 2.72)
    f.use('plaster', deep)
    rim(f, door, rect(-2.53, 0.04, -1.73, 2.4), 0.02, 0.12)
    // The leaf folded back on the wall, its upper part glazed.
    f.use('plaster', paint, 0.86)
    f.at(-2.62, 0, 0.05, -4, () => {
      wall(f, rect(-0.6, 0.06, 0, 2.36), 0.02, 0.04, [
        rect(-0.52, 1.72, -0.29, 2.27),
        rect(-0.24, 1.72, -0.07, 2.27),
      ])
      f.use('pane', 0x9fb0b0)
      f.quad([-0.52, 1.72, 0], [-0.07, 1.72, 0], [-0.07, 2.27, 0], [-0.52, 2.27, 0])
      f.use('plaster', deep)
      for (const y of [0.55, 1.12, 1.62]) f.box(-0.3, y, 0.021, 0.5, 0.012, 0.004)
    })
    // A small enamelled plate hangs in the doorway. Its word cannot be read, so it is blank.
    f.use('plaster', 0xe6dfd2)
    f.box(-1.92, 2.17, -0.02, 0.26, 0.19, 0.01, 0.003)
    lamp(f, -2.36, 2.96, 0.3)
    slab(f, -2.75, -0.05, -1.5, 0.05, 0.4, 0.3)
    trellis(f, -1.3, 1.95, -0.5, 2.7, 4, 4)
    footing(f, -1.45, -0.45, 0.16)
    f.at(house.gable, 0, 0, 0, () => quoins(f, 1, 0, 3.2))
  })
}

function backWing(f: Form) {
  const [s, n] = [-house.back, -house.north]
  f.at(house.gable, 0, 0, -90, () => {
    const pane = [8.63, 1.66, 9.62, 2.43]
    f.use('roughcast', cream)
    wall(
      f,
      [
        [s, -0.05],
        [n, -0.05],
        [n, backNorth(house.north) - 0.08],
        [-crest.z, crest.y - 0.09],
        [s, backSouth(house.back) - 0.08],
      ],
      0,
      0.4,
      [rect(pane[0], pane[1], pane[2], pane[3])],
    )
    sash(f, pane, -0.14, { lights: 2, cols: 1, rows: 1, colour: paint, frame: 0.06, dim: 1 })
    slab(f, 8.53, 2.43, 10.05, 2.72)
    slab(f, 8.53, 1.5, 10.02, 1.66, 0.07)
    slab(f, 9.62, 1.66, 10.02, 2.43, 0.02)
    footing(f, s + 0.5, n - 0.4, 0.26)
    f.at(n, 0, 0, 0, () => quoins(f, 1, 0, 3.2))
  })
  // The back of the house, from the plan.
  f.at(0, 0, house.north, 180, () => {
    f.use('roughcast', cream)
    const panes = [
      [0.85, 1.2, 1.62, 2.5],
      [3.95, 1.0, 5.15, 2.6],
      [7.35, 1.2, 8.15, 2.5],
    ]
    wall(
      f,
      [
        [-house.gable, -0.05],
        [-house.west, -0.05],
        [-house.west, 3.45],
        [-house.gable, 3.45],
      ],
      0,
      0.4,
      panes.map(([a, b, c, d]) => rect(a, b, c, d)),
    )
    for (const [a, b, c, d] of panes) {
      sash(f, [a, b, c, d], -0.18, { rows: 3, cols: 1, colour: paint, curtain: 0.6 })
      slab(f, a - 0.18, d, c + 0.18, d + 0.24)
      slab(f, a - 0.12, b - 0.15, c + 0.12, b, 0.09)
    }
    footing(f, 0.5, -house.west - 0.5)
    f.at(-house.west, 0, 0, 0, () => quoins(f, 1, 0.2, 3.1))
  })
  f.at(house.west, 0, 0, 90, () => {
    // Local x runs south here.
    const holes = [
      [-2.0, 1.1, -1.3, 2.5],
      [-6.75, 1.1, -6.1, 2.5],
      [-10.1, 0.04, -8.75, 2.5],
    ]
    f.use('roughcast', cream)
    wall(
      f,
      [
        [house.north, -0.05],
        [0, -0.05],
        [0, 3.5],
        [house.north, 3.5],
      ],
      0,
      0.42,
      holes.map(([a, b, c, d]) => rect(a, b, c, d)),
    )
    for (const [a, b, c, d] of holes) {
      slab(f, a - 0.2, d, c + 0.2, d + 0.25)
      if (b < 0.5) {
        room(f, [a, b, c, d], -0.42, 0.4)
        f.use('plaster', paint)
        for (const [p, q] of [
          [a, (a + c) / 2 - 0.004],
          [(a + c) / 2 + 0.004, c],
        ])
          wall(f, rect(p, b, q, d), -0.18, 0.05)
        f.use('plaster', deep, 0.8)
        for (let i = 1; i < 8; i++) f.box(a + ((c - a) * i) / 8, b, -0.179, 0.007, d - b, 0.002)
      } else {
        sash(f, [a, b, c, d], -0.2, { lights: 1, rows: 3, cols: 2, colour: paint, curtain: 0.6 })
        slab(f, a - 0.12, b - 0.15, c + 0.12, b, 0.09)
      }
    }
    footing(f, house.north + 0.5, -10.2)
    footing(f, -8.65, -0.5)
  })
}

function roofs(f: Form) {
  const under = { ...roofing, under: 0x8a8a80 }
  const low = 3.1
  const xE = ridge.x + (ridge.y - low) / 0.95,
    xW = ridge.x - (ridge.y - low) / 1.15,
    zN = ridge.end - (ridge.y - low) / 1.005,
    front = 0.12
  const xAt = (y: number) => ridge.x + (ridge.y - y) / 0.95
  const inner = -3.0,
    innerY = east(inner)
  // Main house: east, west and the hip at the back.
  slates(
    f,
    [
      [ridge.x, ridge.y, front],
      [ridge.x, ridge.y, ridge.end],
      [xE, low, zN],
      [xAt(crest.y), crest.y, crest.z],
      [inner, innerY, crest.z + (crest.y - innerY) / 1.085],
      [inner, innerY, apex.z - 2.05 + (innerY - wingEave) * 0.98],
      [xAt(apex.y), apex.y, apex.z],
      [-3.4, east(-3.4), front],
    ],
    under,
  )
  slates(
    f,
    [
      [ridge.x, ridge.y, front],
      [ridge.x, ridge.y, ridge.end],
      [xW, low, zN],
      [xW, low, front],
    ],
    under,
  )
  slates(
    f,
    [
      [ridge.x, ridge.y, ridge.end],
      [xE, low, zN],
      [xW, low, zN],
    ],
    under,
  )
  // Front wing, hipped to the east. The door has a tail of it to itself.
  const [xe, zs, zn] = [0.51, 0.52, -3.69]
  const tail = { x: 1.07, near: -0.5, far: -2.75 }
  slates(
    f,
    [
      [apex.x, apex.y, apex.z],
      [xe, wingEave, zs],
      [xe, wingEave, tail.near],
      [tail.x, wingEast(tail.x), tail.near],
      [tail.x, wingEast(tail.x), tail.far],
      [xe, wingEave, tail.far],
      [xe, wingEave, zn],
    ],
    under,
  )
  const south = (z: number) => wingEave + ((zs - z) * (apex.y - wingEave)) / (zs - apex.z)
  slates(
    f,
    [
      [xe, wingEave, zs],
      [apex.x, apex.y, apex.z],
      [xAt(apex.y), apex.y, apex.z],
      [-3.35, south(front), front],
      [-3.74, wingEave, zs],
    ],
    under,
  )
  slates(
    f,
    [
      [xe, wingEave, zn],
      [apex.x, apex.y, apex.z],
      [xAt(apex.y), apex.y, apex.z],
      [xAt(wingEave), wingEave, zn],
    ],
    under,
  )
  // Back wing, with a gable over the court.
  const verge = 0.09
  const [ys, yn] = [3.2, low]
  const [zs2, zn2] = [crest.z + (crest.y - ys) / 1.085, crest.z - (crest.y - yn) / 0.875]
  slates(
    f,
    [
      [verge, crest.y, crest.z],
      [xAt(crest.y), crest.y, crest.z],
      [xAt(ys), ys, zs2],
      [verge, ys, zs2],
    ],
    under,
  )
  slates(
    f,
    [
      [verge, crest.y, crest.z],
      [xAt(crest.y), crest.y, crest.z],
      [xE, yn, zn2],
      [verge, yn, zn2],
    ],
    under,
  )

  const up = 0.02
  limed(f, [apex.x, apex.y + up, apex.z], [xe, wingEave + up, zs])
  limed(f, [apex.x, apex.y + up, apex.z], [xe, wingEave + up, zn])
  limed(f, [ridge.x, ridge.y, ridge.end], [xE, low + up, zN])
  limed(f, [ridge.x, ridge.y, ridge.end], [xW, low + up, zN])
  ridged(f, [ridge.x, ridge.y, front], [ridge.x, ridge.y, ridge.end])
  ridged(f, [apex.x - 0.05, apex.y, apex.z], [xAt(apex.y) - 0.1, apex.y, apex.z])
  ridged(f, [verge, crest.y, crest.z], [xAt(crest.y) - 0.1, crest.y, crest.z])
  // Valleys close with cut tiles over a lead gutter.
  f.use('zinc', 0x6f6e69)
  for (const [a, b] of [
    [
      [xAt(apex.y), apex.y, apex.z],
      [-3.35, east(-3.35), front],
    ],
    [
      [xAt(apex.y), apex.y, apex.z],
      [inner, innerY, apex.z - 2.05 + (innerY - wingEave) * 0.98],
    ],
    [
      [xAt(crest.y), crest.y, crest.z],
      [inner, innerY, crest.z + (crest.y - innerY) / 1.085],
    ],
  ] as [XYZ, XYZ][])
    f.tube([a, b], 0.022, 6)

  // Limed verges, with the edge board under them.
  const edge = (a: XYZ, b: XYZ, out: XYZ) => {
    limed(f, a, b, 0.06)
    f.use('plaster', paint)
    const drop = (p: XYZ): XYZ => [p[0] + out[0], p[1] - 0.1, p[2] + out[2]]
    f.bar(drop(a), drop(b), 0.03, 0.12)
  }
  edge([verge, crest.y, crest.z], [verge, ys, zs2], [-0.02, 0, 0])
  edge([verge, crest.y, crest.z], [verge, yn, zn2], [-0.02, 0, 0])
  edge([ridge.x, ridge.y, front], [-3.4, east(-3.4), front], [0, 0, -0.02])
  edge([ridge.x, ridge.y, front], [xW, low, front], [0, 0, -0.02])
  edge([tail.x, wingEast(tail.x), tail.near], [xe, wingEave, tail.near], [0, 0, 0.02])
  edge([tail.x, wingEast(tail.x), tail.far], [xe, wingEave, tail.far], [0, 0, -0.02])
  edge([-3.74, wingEave, zs], [-3.35, south(front), front], [0, 0, 0])

  // Rafter feet along every eave.
  const slopeE = (apex.y - wingEave) / (0.51 - apex.x),
    slopeS = (apex.y - wingEave) / (zs - apex.z)
  rafters(f, steps(-3.6, 0.36, 0.42), wingEave, zs, slopeS, 0.62, [xe])
  f.at(0, 0, 0, -90, () => {
    rafters(f, steps(-0.36, 0.4, 0.4), wingEave, xe, slopeE, 0.62, [zs])
    rafters(f, steps(2.92, 3.6, 0.34), wingEave, xe, slopeE, 0.62, [-zn])
    rafters(f, steps(0.68, 2.62, 0.485), wingEast(tail.x), tail.x, slopeE, 1.1)
    rafters(f, steps(3.9, 6.4, 0.42), innerY, inner, 0.95, 1.1)
  })
  f.at(0, 0, 0, 180, () => {
    rafters(f, steps(-0.4, 2.9, 0.42), wingEave, 3.69, slopeS, 0.62, [-xe])
    rafters(f, steps(0.1, 9.3, 0.46), yn, -zn2, 0.875, 0.62, [-xW])
  })
  rafters(f, steps(-2.8, -0.05, 0.42), ys, zs2, 1.085)
  f.at(0, 0, 0, 90, () => rafters(f, steps(zN + 0.3, -0.1, 0.46), low, -xW, 1.15, 0.62, [zN]))

  chimney(f)
  hayDoor(f)
}

// Brick shaft with a tapered head of white plaster (A45629, A73816X).
function chimney(f: Form) {
  const [x, z, w] = [-5.5, -6.95, 0.46]
  const [foot, brick, crown] = [5.35, 6.72, 7.3]
  const rows = Math.round((brick - foot) / 0.068)
  f.use('stone', 0xb9a893)
  f.box(x, foot, z, w - 0.02, brick - foot, w - 0.02)
  for (let j = 0; j < rows; j++)
    for (let k = 0; k < 4; k++)
      f.at(x, foot + j * 0.068, z, k * 90, () => {
        const s = j % 2 ? 1 : -1
        for (const [m, l] of [
          [-0.125, 0.21],
          [0.075, 0.17],
        ]) {
          f.use(
            'stone',
            [0xb39382, 0xaa8877, 0xbb9f8e, 0xa28070][Math.floor(4 * f.random())],
            f.vary(0.08),
          )
          f.box(s * m, 0, w / 2 - 0.05, l - 0.008, 0.058, 0.1, 0.005)
        }
      })
  f.use('roughcast', pale)
  const ring = (k: number, y: number): XYZ[] => [
    [x - k, y, z + k],
    [x + k, y, z + k],
    [x + k, y, z - k],
    [x - k, y, z - k],
  ]
  const [a, b, c] = [ring(w / 2 + 0.025, brick), ring(w / 2 + 0.02, brick + 0.1), ring(0.15, crown)]
  for (const [p, q] of [
    [a, b],
    [b, c],
  ])
    for (let i = 0; i < 4; i++) f.quad(p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i])
  f.quad(a[3], a[2], a[1], a[0])
  f.quad(c[0], c[1], c[2], c[3])
  f.use('stone', 0x3a2c25)
  f.lathe(
    x,
    z,
    [
      [crown - 0.01, 0.1],
      [crown + 0.12, 0.085],
      [crown + 0.12, 0.06],
      [crown + 0.02, 0.06],
    ],
    16,
  )
  // Apron of lime where the shaft meets the tiles.
  const e = 0.33
  limed(f, [x + e, east(x + e) + 0.02, z + e], [x + e, east(x + e) + 0.02, z - e], 0.05)
  for (const s of [-1, 1])
    limed(
      f,
      [x + e, east(x + e) + 0.02, z + s * e * 0.85],
      [x - 0.2, east(x - 0.2) + 0.02, z + s * e * 0.85],
      0.045,
    )
}
// Small gable on the west slope, seen only from the air. Its door is inferred.
function hayDoor(f: Form) {
  const [z, half, sill, eave, top, x] = [-6.6, 0.75, 3.55, 4.75, 5.5, -8.95]
  f.at(x, 0, 0, 90, () => {
    f.use('roughcast', cream)
    wall(
      f,
      [
        [z - half, 3.2],
        [z + half, 3.2],
        [z + half, eave],
        [z, top - 0.05],
        [z - half, eave],
      ],
      0,
      0.3,
    )
    f.use('plaster', paint)
    wall(f, rect(z - 0.42, sill, z + 0.42, 4.7), 0.04, 0.04)
    f.use('plaster', deep, 0.8)
    for (const u of [-0.21, 0, 0.21]) f.box(z + u, sill, 0.041, 0.007, 1.15, 0.002)
  })
  const inX = (y: number) => ridge.x - (ridge.y - y) / 1.15
  f.use('roughcast', cream)
  for (const s of [-1, 1]) {
    const p = z + s * half
    const [a, b, c]: XYZ[] = [
      [x, west(x), p],
      [x, eave, p],
      [inX(eave), eave, p],
    ]
    if (s > 0) f.tri(a, c, b)
    else f.tri(a, b, c)
  }
  for (const s of [-1, 1]) {
    const e = z + s * (half + 0.18),
      y = eave - 0.18
    slates(
      f,
      [
        [x - 0.2, top, z],
        [inX(top), top, z],
        [inX(y), y, e],
        [x - 0.2, y, e],
      ],
      { ...roofing, under: 0x8a8a80 },
    )
  }
  ridged(f, [x - 0.2, top, z], [inX(top), top, z])
}

export function berryFarm() {
  const f = new Form(71)
  southFront(f)
  doorFront(f)
  courtWalls(f)
  backWing(f)
  roofs(f)
  berryCourt(f)
  return f
}
