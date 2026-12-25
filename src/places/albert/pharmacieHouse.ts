import { ledge, mound } from '../../plants/gardens.ts'
import { group } from '../../kit/kit.ts'
import type { Form, XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { border, gap, skin, type Skin } from './mairieSkin.ts'
import { flowers, house, shop } from './pharmaciePlan.ts'
import { black, brick, bulb, cream, green } from './pharmacieFront.ts'
import { houseLine } from './pharmacieRoof.ts'
import { brickwork, type Hole } from './tisserand.ts'
import { facing } from './tousShell.ts'

// The taller house behind the pharmacy, with white brick below and roughcast above. A45698S
// shows its lower wall well. Chestnuts hide most of the gable: its outline comes from the few
// gaps between the leaves and the air photograph, and the sizes of its two upper openings are
// inferred.
const { west, east, south, north } = house
const rough = 0x9f937b
const wide = east - west
const x = (d: number) => shop.east - d - west
// From the street corner, so from right to left.
const lower = { from: x(8.91), to: x(5.82), sill: 1.29, head: 2.48, deep: 0.42 }
const recess = { from: x(11.3), to: x(10.35), foot: 0.3, head: 2.07, deep: 0.24 }
const course = 2.13
// Thin buff-white bricks in shadowed joints (A45698S).
const pale = { bricks: [0xc6c1b4, 0xcbc6b9, 0xc0bbae, 0xc9c3b5, 0xbdb7a9], joint: 0x7d766a } as const
const hole = (from: number, to: number, y0: number, y1: number): Hole => ({ l: from, r: to, y0, y1 })
const upper: P[] = [
  [x(9.8), 3.82],
  [x(6.05), 3.82],
  [x(6.05), 4.75],
  [x(6.6), 5.1],
  [x(9.8), 5.1],
]
const loft: P[] = [
  [x(10.8), 5.75],
  [x(7.72), 5.75],
  [x(7.72), 6.95],
  [x(8.75), 7.28],
  [x(10.8), 6.24],
]
const even = () => 1
const flat = () => 0
export function tallHouse(f: Form) {
  facing(f, [west, south], [east + 0.1, south], (w) => {
    const plain: Skin = { f, curve: flat, tone: even }
    const window = gap(lower.from, lower.to, lower.sill - 0.36, lower.head)
    const way = gap(recess.from, recess.to, recess.foot, recess.head)
    brickwork(
      f,
      0,
      w,
      0.34,
      course,
      [
        hole(lower.from, lower.to, lower.sill - 0.36, lower.head),
        hole(recess.from, recess.to, recess.foot, recess.head),
      ],
      1,
      pale,
    )
    f.use('brick', brick, 0.9)
    border(plain, way, -recess.deep, 0)
    skin(
      { ...plain, tone: (_, y) => 0.97 + 0.03 * Math.min(1, y) },
      'stucco',
      cream,
      gap(0, w, -0.1, 0.34),
      [],
      0.02,
    )
    skin(plain, 'roughcast', rough, gap(0, w, course, 3.4), [window])
    f.use('roughcast', rough, 0.95)
    border(plain, window, -lower.deep, 0)
    gableWall(f)
    window1(f)
    doorway(f)
  })
  // The side to the street above the shop, the side to the bazaar and the back.
  f.use('roughcast', rough)
  const face = (a: P, b: P, high: number) =>
    facing(f, a, b, (w) => f.quad([0, -0.1, 0], [w, -0.1, 0], [w, high, 0], [0, high, 0]))
  face([east + 0.1, south], [east + 0.1, north], 3.75)
  face([west, north], [west, south], 6.1)
  facing(f, [east + 0.1, north], [west, north], (w) =>
    f.slab(
      [
        [0, -0.1],
        [w, -0.1],
        [w, 6.1],
        ...[houseLine.left, houseLine.crown, ...[...houseLine.right].reverse().slice(0, 5)].map(
          ([X, y]) => [east + 0.1 - X, y - 0.12],
        ),
        [0, 3.6],
      ],
      -0.05,
      0.05,
    ),
  )
}

// The gable over the lower storey, its raking bands, and the block that ends it at the top.
function gableWall(f: Form) {
  const at = ([X, y]: P): [number, number] => [X - west, y]
  const right = houseLine.right.map(at)
  const [cx, cy] = at(houseLine.crown),
    [lx, ly] = at(houseLine.left),
    [fx, fy] = at(houseLine.foot)
  f.use('roughcast', rough)
  f.slab(
    [
      [0, 3.4],
      [wide + 0.1, 3.4],
      [wide + 0.1, 3.66],
      ...right.slice(1),
      [cx, cy],
      [lx, ly],
      [0, fy + 0.05],
    ],
    -0.3,
    0.3,
    [upper, loft].map((l) => l.map(([a, b]) => [a, b])),
  )
  f.use('plaster', 0x1b1917)
  f.box(3.3, 3.7, -0.9, 6, 1.6, 0.04)
  f.slab(
    loft.map(([a, b]) => [a + (a < 2 ? -0.6 : 0.25), b + (b > 5.8 ? 0.2 : -0.1)]),
    -0.36,
    0.03,
  )
  f.box((upper[0][0] + upper[1][0]) / 2, 5.25, -0.7, 4.6, 0.3, 0.8)
  f.box((upper[0][0] + upper[1][0]) / 2, 3.7, -0.75, 4.2, 0.05, 0.9)
  // Smooth bands: to the right a flat one, to the left a hood that stands out, with bulbs.
  f.use('stucco', cream)
  const inner = right.map(([a, b]): [number, number] => [a - 0.42, b - 0.02])
  f.slab([...right, ...inner.reverse()], -0.02, 0.32)
  const steep = (ly - fy) / (lx - fx)
  const low = 0.27
  f.slab(
    [
      [fx, fy],
      [fx, fy - low],
      [lx + 0.1, ly - low + 0.1 * steep],
      [lx + 0.1, ly],
    ],
    -0.02,
    0.56,
    [],
    true,
  )
  f.use('roughcast', rough)
  f.slab(
    [
      [lx, ly - 0.75],
      [right[4][0] + 0.05, 7.25],
      [right[5][0], 7.95],
      [cx + 0.1, cy],
      [lx + 0.32, cy + 0.02],
      [lx, cy - 0.12],
    ],
    -0.35,
    0.72,
    [],
    true,
  )
  const n = 20
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    f.at(fx + (lx - fx) * t, fy + (ly - fy) * t - low - 0.005, 0.47, 0, () => bulb(f, 0, 0, 0, -0.5))
  }
  // The course under the flowers falls a little towards the shop.
  const [a, b] = [x(9.95), wide + 0.1]
  f.slab(
    [
      [a, 3.33],
      [b, 3.3],
      [b, 3.54],
      [a, 3.58],
    ],
    -0.01,
    0.11,
    [],
    true,
  )
  f.use('oak', black)
  const [l, r] = [upper[0][0], upper[1][0]]
  f.box((l + r) / 2, 3.57, 0.02, r - l + 0.05, 0.25, 0.22, 0.01)
  casements(f, l, r, 3.84, 4.72, -0.22, 5)
  // The dark window in the peak has one post.
  f.use('oak', green, 0.8)
  f.box((loft[0][0] + loft[1][0]) / 2, 5.75, -0.2, 0.07, 1.4, 0.06, 0.004)
}
// Pairs of green casements, each with one slanting bar.
function casements(f: Form, from: number, to: number, low: number, high: number, z: number, n: number) {
  const w = (to - from) / n
  f.use('oak', black)
  f.box((from + to) / 2, high, z, to - from, 0.08, 0.09, 0.006)
  for (let i = 0; i <= n; i++)
    if (i % 2 === 0 || i === n) f.box(from + i * w, low, z, 0.08, high - low, 0.09, 0.006)
  f.use('oak', green)
  for (let i = 0; i < n; i++) {
    const [l, r] = [from + i * w + 0.045, from + (i + 1) * w - 0.045]
    for (const u of [l + 0.022, r - 0.022]) f.box(u, low, z + 0.02, 0.044, high - low, 0.035, 0.004)
    for (const y of [low, high - 0.05]) f.box((l + r) / 2, y, z + 0.02, r - l, 0.05, 0.035, 0.004)
    const [p, q] = i % 2 ? [high - 0.06, low + 0.05] : [low + 0.05, high - 0.06]
    f.bar([l + 0.04, p, z + 0.02], [r - 0.04, q, z + 0.02], 0.026, 0.026)
  }
  f.use('pane', 0x9fa8a4)
  f.box((from + to) / 2, low, z, to - from, high - low, 0.006)
}
function window1(f: Form) {
  const { from, to, sill, head, deep } = lower
  f.use('plaster', 0x211d1a)
  f.box((from + to) / 2 - 0.6, sill - 0.4, -deep - 0.5, to - from + 1.7, 1.8, 0.04)
  f.use('oak', black)
  f.box((from + to) / 2, head - 0.1, -deep / 2 - 0.1, to - from, 0.1, deep, 0.008)
  casements(f, from + 0.02, to - 0.02, sill, head - 0.17, -deep + 0.03, 5)
  // The black trough fills the foot of the opening.
  f.use('oak', black)
  f.box((from + to) / 2, sill - 0.36, -0.12, to - from + 0.02, 0.33, 0.32, 0.012)
  f.use('mud', 0x43341f)
  f.box((from + to) / 2, sill - 0.05, -0.12, to - from - 0.04, 0.03, 0.26)
}
function doorway(f: Form) {
  const { from, to, foot, head, deep } = recess
  const mid = (from + to) / 2
  f.use('oak', green, 0.85)
  f.box(mid, foot, -deep, to - from, head - foot, 0.04, 0.004)
  for (const s of [-1, 1])
    f.box(mid + s * (to - from - 0.12) * 0.5, foot, -deep + 0.03, 0.12, head - foot, 0.03, 0.004)
  for (const [y, h] of [
    [0, 0.16],
    [0.75, 0.11],
    [head - foot - 0.12, 0.12],
  ])
    f.box(mid, foot + y, -deep + 0.03, to - from - 0.2, h, 0.03, 0.004)
  f.use('stone', 0xa9a190)
  f.box(x(11.2), -0.1, 0.2, 1.9, 0.2, 0.62, 0.02)
  f.box(mid, -0.1, 0.02, to - from, foot + 0.1, 0.36, 0.015)
  // The rain pipe marks the end of the house.
  f.use('metal', 0x24262b)
  f.tube(
    [
      [0.05, 0, 0.06],
      [0.05, 5.95, 0.06],
    ] as XYZ[],
    0.045,
    10,
  )
}

// Flowers: scarlet and salmon geraniums that hang over the troughs, and more round the ball of
// glass in the gable (A45698S).
export function pharmacieGarden() {
  const mid = (a: { from: number; to: number }) => west + (a.from + a.to) / 2
  group(mid(lower), lower.sill - 0.03, south - 0.06, 0, () =>
    ledge(0, 0, 0, lower.to - lower.from - 0.1, {
      depth: 0.3,
      rise: 0.3,
      drop: 0.24,
      flowers: 'salmon',
      bloom: 1.5,
    }),
  )
  group(mid({ from: upper[0][0], to: upper[1][0] }), 3.8, south + 0.02, 0, () =>
    ledge(0, 0, 0, upper[1][0] - upper[0][0] - 0.1, {
      depth: 0.2,
      rise: 0.3,
      drop: 0.14,
      flowers: 'scarlet',
      bloom: 0.35,
    }),
  )
  const { from, to, top, out } = flowers
  group(shop.east + out / 2 - 0.02, 0, shop.south - (from + to) / 2, -90, () => {
    for (const [u, v, r] of [
      [-0.4, 0.0, 0.13],
      [-0.14, 0.05, 0.13],
      [0.44, 0.0, 0.12],
    ])
      mound(u, v, r, { y: top - 0.06, rim: top, rise: 0.2, drop: 0.06, flowers: 'salmon' })
  })
}
