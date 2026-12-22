import { Form, letters } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { animals } from './pharmacieAnimals.ts'
import { counter, eastSide, heights, shelves, shop, southSide } from './pharmaciePlan.ts'
import { deck, facing } from './tousShell.ts'

// Behind the windows of the pharmacy. The goods follow A45698S, whose window by the corner was the
// richest. A45651S and A45652XS show the same windows with other goods. The counter in the room and
// the colour of its walls are inferred.
const { east, south, west, north } = shop
const wall = 0x39463d
const card = 0xc4beb0
const oak = 0x4b3626
export function pharmacieInside() {
  const f = new Form(1208)
  room(f)
  shelving(f)
  desk(f)
  f.at(east, 0, south, -90, () => {
    animals(f, packet)
    octagon(f)
  })
  f.at(east, 0, south, 0, () => {
    urodonal(f)
    small(f)
  })
  return f
}

function room(f: Form) {
  const edge: P[] = [
    [west, north + 0.12],
    [east - 0.2, north + 0.12],
    [east - 0.2, south - 0.2],
    [west, south - 0.2],
  ]
  f.use('tile', 0x9a8f7b)
  deck(f, edge, 0.3, shop.floor)
  f.use('plaster', 0x8f8c80)
  deck(f, edge, 2.86, 2.9)
  f.use('plaster', wall)
  const face = (a: P, b: P, low: number, high: number) =>
    facing(f, a, b, (w) => f.quad([0, low, 0], [w, low, 0], [w, high, 0], [0, high, 0]))
  face([west + 0.02, south - 0.2], [west + 0.02, north], shop.floor, 2.88)
  face([west, north + 0.13], [east, north + 0.13], shop.floor, 2.88)
  // Under the show windows and over them.
  for (const [a, b] of [
    [
      [east - 0.31, north + 0.1],
      [east - 0.31, south - 3.62],
    ],
    [
      [east - 0.31, south - 2.3],
      [east - 0.31, south - 0.3],
    ],
    [
      [east - 0.3, south - 0.31],
      [west, south - 0.31],
    ],
  ] as readonly (readonly [P, P])[]) {
    face(a, b, shop.floor, heights.sill - 0.02)
    face(a, b, heights.head - 0.02, 2.88)
  }
  f.use('oak', oak)
  for (const { from, to } of eastSide.bays)
    f.box(east - 0.46, heights.sill - 0.03, south - (from + to) / 2, 0.62, 0.035, to - from + 0.1, 0.004)
  for (const { from, to } of southSide.bays)
    f.box(east - (from + to) / 2, heights.sill - 0.03, south - 0.4, to - from + 0.1, 0.035, 0.5, 0.004)
}

// Black shelves in a grid, full of white packets with a coloured band.
function shelving(f: Form) {
  const run = (long: number) => {
    const n = Math.round(long / 0.42),
      rows = 6
    f.use('oak', 0x201d1c)
    for (let i = 0; i <= n; i++) f.box((i * long) / n, shop.floor, 0.13, 0.03, 2.2, 0.24, 0.003)
    for (let j = 0; j <= rows; j++)
      f.box(long / 2, shop.floor + 0.04 + j * 0.36, 0.13, long, 0.024, 0.24, 0.003)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < rows; j++) {
        const y = shop.floor + 0.064 + j * 0.36
        let x = (i * long) / n + 0.03
        while (x < ((i + 1) * long) / n - 0.08) {
          const w = 0.05 + 0.05 * f.random(),
            h = 0.12 + 0.17 * f.random()
          if (f.random() > 0.12) packet(f, x + w / 2, y, 0.15 + 0.04 * f.random(), w, h, 0.09)
          x += w + 0.006
        }
      }
  }
  facing(f, [shelves.x, shelves.to], [shelves.x, shelves.from], (w) => run(w))
  facing(f, [shelves.x + 0.4, north + 0.14], [east - 0.5, north + 0.14], (w) => run(w))
}
const bands = [0x33467a, 0x8b3a30, 0x4a6a4c, 0x3a3a40, 0xa3813a, 0x33467a]
function packet(
  f: Form,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  colour = card,
) {
  f.use('plaster', colour, f.vary(0.09))
  f.box(x, y, z, w, h, d, 0.002)
  f.use('plaster', bands[Math.floor(f.random() * bands.length)])
  const at = y + h * (0.3 + 0.45 * f.random())
  f.box(x, at, z + d / 2, w - 0.006, h * 0.14, 0.0016)
  f.use('plaster', 0x77736b)
  for (const k of [0.1, 0.18]) f.box(x, y + h * k, z + d / 2, w * 0.62, 0.0035, 0.0012)
}
// A round box of brown board with a paper label.
function drum(f: Form, x: number, y: number, z: number, r: number, h: number) {
  f.use('plaster', 0x94714c, f.vary(0.08))
  f.lathe(
    x,
    z,
    [
      [y, r],
      [y + h * 0.72, r],
      [y + h * 0.72, r + 0.003],
      [y + h, r + 0.003],
      [y + h, 0],
    ],
    24,
  )
  f.use('plaster', card)
  f.lathe(
    x,
    z,
    [
      [y + h * 0.12, r + 0.001],
      [y + h * 0.55, r + 0.001],
    ],
    24,
  )
}
function bottle(f: Form, x: number, y: number, z: number, h: number, colour: number, label = true) {
  const r = h * 0.19
  f.use('glaze', colour)
  f.lathe(
    x,
    z,
    [
      [y, r],
      [y + h * 0.62, r],
      [y + h * 0.74, r * 0.42],
      [y + h * 0.9, r * 0.42],
    ],
    14,
  )
  f.use('plaster', 0xb8a37f)
  f.lathe(
    x,
    z,
    [
      [y + h * 0.88, r * 0.5],
      [y + h, r * 0.5],
      [y + h, 0],
    ],
    10,
  )
  if (!label) return
  f.use('plaster', card)
  f.lathe(
    x,
    z,
    [
      [y + h * 0.14, r + 0.001],
      [y + h * 0.5, r + 0.001],
    ],
    14,
  )
}

// Second window: an eight-sided sign of yellow glass in a pale green border, then boxes on a
// shelf and open leaflets (A45698S). The words on the sign cannot be read.
function octagon(f: Form) {
  const y = heights.sill + 0.006
  const eight = (w: number, h: number) =>
    (
      [
        [1, 0.44],
        [0.46, 1],
        [-0.46, 1],
        [-1, 0.44],
        [-1, -0.44],
        [-0.46, -1],
        [0.46, -1],
        [1, -0.44],
      ] as P[]
    ).map(([a, b]) => [(a * w) / 2, (b * h) / 2])
  f.at(
    4.42,
    y + 0.32,
    -0.3,
    0,
    () => {
      f.use('metal', 0x23262a)
      f.slab(eight(0.5, 0.64), -0.02, 0.03, [], true)
      f.use('glaze', 0xa9c2b4)
      f.slab(eight(0.47, 0.61), 0.01, 0.004)
      f.use('glaze', 0xb58e36)
      f.slab(eight(0.35, 0.46), 0.014, 0.004)
      f.use('metal', 0x23262a)
      const [a, b] = [eight(0.35, 0.46), eight(0.47, 0.61)]
      a.forEach(([x, h], i) => f.bar([x, h, 0.017], [b[i][0], b[i][1], 0.017], 0.006, 0.004))
    },
    -0.06,
  )
  f.use('oak', 0x241c18)
  f.box(5.02, y + 0.17, -0.5, 0.62, 0.02, 0.2, 0.003)
  for (const x of [4.73, 5.31]) f.box(x, y, -0.5, 0.02, 0.17, 0.18, 0.002)
  for (let i = 0; i < 7; i++)
    packet(f, 4.77 + i * 0.075, y + 0.19, -0.48, 0.06, 0.1 + 0.07 * f.random(), 0.05)
  for (let i = 0; i < 6; i++)
    f.at(
      4.72 + i * 0.11,
      y,
      -0.27 - 0.05 * (i % 2),
      14 * (f.random() - 0.5),
      () => {
        f.use('plaster', i % 3 ? card : 0xbf9a55)
        f.box(0, 0.002, 0, 0.09, 0.004, 0.12)
      },
      0.3 + 0.2 * f.random(),
    )
}

// First window on the river side: a counter with the sign of Urodonal, bottles and a brass lamp.
function urodonal(f: Form) {
  const y = heights.sill
  f.use('oak', 0x5d4330)
  f.box(-0.98, y - 0.02, -0.42, 1.24, 0.2, 0.3, 0.006)
  f.box(-0.98, y + 0.18, -0.42, 1.28, 0.03, 0.34, 0.006)
  f.use('glaze', 0x7ba38a)
  f.box(-1.02, y + 0.02, -0.268, 0.9, 0.135, 0.01, 0.002)
  f.use('glaze', 0xe9ece2)
  letters(f, 'URODONAL', -1.02, y + 0.038, -0.261, 0.8, 0.1, 0.012, 0.004)
  const top = y + 0.21
  for (const [x, h] of [
    [-1.5, 0.15],
    [-1.4, 0.16],
    [-0.66, 0.14],
    [-0.57, 0.16],
    [-0.46, 0.13],
  ]) {
    packet(f, x, top, -0.4, 0.045, h, 0.04)
    if (h > 0.145) bottle(f, x + 0.05, top, -0.46, h + 0.05, 0x3a4038)
  }
  // A lamp of brass on a folding arm. Its foot is hidden, so its lower half is inferred.
  f.use('metal', 0x9a8452)
  f.lathe(
    -0.72,
    -0.44,
    [
      [top, 0.05],
      [top + 0.012, 0.05],
      [top + 0.02, 0.012],
      [top + 0.14, 0.01],
    ],
    14,
  )
  f.tube(
    [
      [-0.72, top + 0.14, -0.44],
      [-0.68, top + 0.2, -0.43],
      [-0.62, top + 0.26, -0.42],
    ],
    0.009,
    7,
  )
}
// Second window on the river side: a chest with a card and small bottles. The veiled figure on
// it waits, like every statue here, for a carving that can be trusted.
function small(f: Form) {
  const y = heights.sill
  f.use('oak', green)
  f.box(-2.72, y, -0.42, 0.42, 0.17, 0.26, 0.005)
  f.use('plaster', card)
  f.box(-2.78, y + 0.02, -0.286, 0.2, 0.12, 0.006, 0.001)
  f.use('plaster', 0x77736b)
  for (const h of [0.05, 0.075, 0.1]) f.box(-2.78, y + h, -0.2825, 0.14, 0.006, 0.0015)
  for (let i = 0; i < 6; i++)
    bottle(f, -2.92 + i * 0.05, y + 0.17, -0.36 - 0.03 * (i % 2), 0.08, 0xa8b0a8, false)
  for (let i = 0; i < 3; i++) bottle(f, -3.02 - i * 0.055, y, -0.32 - 0.04 * i, 0.19, 0xaeb6b0)
  for (let i = 0; i < 4; i++) packet(f, -3.25 - i * 0.08, y, -0.4, 0.06, 0.1, 0.06, 0x8b5b42)
}
const green = 0x4a7d5c

function desk(f: Form) {
  const { from, to, z, w } = counter
  const [x, l] = [(from + to) / 2, to - from]
  f.use('oak', oak)
  f.box(x, shop.floor, z, l, 0.88, w, 0.01)
  const n = 4
  for (let i = 0; i < n; i++)
    f.box(from + ((i + 0.5) * l) / n, shop.floor + 0.12, z + w / 2, l / n - 0.12, 0.64, 0.03, 0.006)
  f.use('stone', 0xc9c4b8)
  f.box(x, shop.floor + 0.88, z, l + 0.08, 0.035, w + 0.08, 0.008)
}
