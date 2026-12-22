import { Form, type XYZ } from '../cours/form.ts'
import { both } from './parts.ts'
import { maubourg } from './plan.ts'

// The Porte de Latour-Maubourg: a portal at the head of the esplanade stairs,
// an iron footbridge over the avenue, two tall pylons and the stairs beyond.
// Plans V and VIII give the ground, A47245S and A47246S the portal, the stairs
// and the truss, A47188S the pylons, and the slanted air photographs of 24 May
// 1925 the whole. x runs along the bridge to the esplanade, z to the south.
const colour = {
  white: 0xe8e2d2,
  shade: 0xd5cdba,
  red: 0x7d5342,
  board: 0xa86f52,
  brass: 0xa58c5c,
  lamp: 0xe9e0c4,
  socket: 0x54442f,
  ochre: 0xc6b07c,
  floor: 0xb3a78f,
  stone: 0xa9a294,
}
const { deck, half, pylons, piers, west } = maubourg
const top = 13.3

// Line through measured points.
const along = (points: readonly (readonly number[])[], x: number) => {
  let i = 1
  while (i < points.length - 1 && points[i][0] < x) i++
  const [a, b] = [points[i - 1], points[i]]
  return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0])))
}

// Turned brass cup with a dark socket, on a wall that faces +z.
function lamp(f: Form, x: number, y: number, z: number, r = 0.1) {
  f.at(
    x,
    y,
    z,
    0,
    () => {
      f.use('metal', colour.brass)
      f.lathe(
        0,
        0,
        [
          [0, r],
          [0.06, r * 0.93],
          [0.105, r * 0.55],
          [0.12, r * 0.4],
        ],
        9,
      )
      f.use('metal', colour.socket)
      f.lathe(
        0,
        0,
        [
          [0.13, r * 0.34],
          [0.136, 0],
        ],
        6,
      )
    },
    Math.PI / 2,
  )
}

// Signboard of four planks, bolted at the ends. Faces +z.
function planks(f: Form, x: number, y: number, z: number, w: number, h: number, d: number) {
  for (let i = 0; i < 4; i++) {
    f.use('plaster', colour.board, f.vary(0.07))
    f.box(x, y + (i * h) / 4 + 0.006, z, w, h / 4 - 0.012, d, 0.004)
    f.use('metal', 0x4c3a2e)
    for (let q = -w / 2 + 0.12; q < w / 2; q += (w - 0.24) / Math.max(2, Math.round(w / 1.3)))
      f.box(x + q, y + ((i + 0.5) * h) / 4 - 0.015, z + d / 2, 0.03, 0.03, 0.02)
  }
  f.use('plaster', colour.board, 0.6)
  f.box(x, y + 0.02, z, w - 0.03, h - 0.04, d - 0.03)
}

// Fine upright joints of the boards under the paint.
function boards(
  f: Form,
  l: number,
  r: number,
  low: (x: number) => number,
  high: (x: number) => number,
  z: number,
) {
  f.use('plaster', colour.shade, 0.93)
  for (let x = l + 0.2; x < r - 0.05; x += 0.2 * f.vary(0.02)) {
    const [a, b] = [low(x) + 0.02, high(x) - 0.03]
    if (b > a) f.box(x, a, z, 0.008, b - a, 0.004)
  }
}

// Monogram of the Arts décoratifs in a ring of lamps.
function emblem(f: Form, x: number, y: number, z: number) {
  const r = 0.94
  const circle = (q: number) =>
    Array.from({ length: 36 }, (_, i) => [
      x + q * Math.cos((i * Math.PI) / 18),
      y + q * Math.sin((i * Math.PI) / 18),
    ])
  f.use('plaster', colour.ochre)
  f.slab(circle(r), z - 0.06, 0.12, [circle(r - 0.14)], true)
  const bar = (a: number, b: number, c: number, d: number, w = 0.09) =>
    f.bar([x + a, y + b, z], [x + c, y + d, z], w, 0.08)
  bar(0.02, 0.78, -0.42, -0.68)
  bar(0.02, 0.78, 0.44, -0.66)
  bar(-0.2, 0.02, 0.24, 0.02)
  bar(-0.33, -0.2, 0.31, -0.2)
  bar(-0.42, -0.45, 0.4, -0.45)
  bar(-0.56, 0.55, -0.56, -0.55)
  const bow = [
    [-0.56, 0.55],
    [-0.2, 0.62],
    [0.25, 0.56],
    [0.55, 0.3],
    [0.64, 0],
    [0.55, -0.32],
    [0.3, -0.62],
  ]
  for (let i = 1; i < bow.length; i++) bar(bow[i - 1][0], bow[i - 1][1], bow[i][0], bow[i][1])
  f.use('tile', colour.lamp)
  for (let i = 0; i < 22; i++) {
    const a = (i * Math.PI) / 11
    f.box(
      x + (r - 0.18) * Math.cos(a),
      y + (r - 0.18) * Math.sin(a) - 0.03,
      z + 0.04,
      0.045,
      0.06,
      0.045,
    )
  }
}

function portal(f: Form) {
  const wide = 1.7,
    sill = 7.55
  for (const s of [0, 180])
    f.at(0, 0, 0, s, () => {
      // Flank from the ground to the bridge, fluted below its cornice.
      f.use('stone', colour.stone)
      f.box(0, 0, half - 0.42, 3.9, 0.35, 0.98, 0.02)
      f.use('plaster', colour.white)
      f.box(0, 0.35, half - 0.42, 3.7, 5.75, 0.84)
      for (const e of both) {
        f.box(e * 2.85, 0, half - 0.42, 0.8, 6.1, 0.72, 0.02)
        f.box(e * 2.2, 5.1, half - 0.42, 0.6, 1, 0.6)
      }
      for (let i = 0; i < 17; i++) {
        const x = -1.6 + i * 0.2
        f.use('plaster', colour.white, 1.02)
        f.lathe(
          x,
          half,
          [
            [0.45, 0.07],
            [5.15, 0.07],
          ],
          8,
        )
      }
      f.use('plaster', colour.white)
      f.box(0, 5.2, half + 0.02, 3.8, 0.12, 0.2, 0.015)
      // Heavy cornice, with a row of lamps along its head.
      f.box(0, 5.86, half - 0.1, 4.5, 0.18, 1.1, 0.02)
      f.box(0, 6.02, half + 0.02, 4.9, 0.09, 1.3, 0.012)
      f.box(0, 6.1, half + 0.05, 5.1, 0.12, 1.5, 0.012)
      f.box(0, 6.22, half + 0.02, 4.8, 1.2, 1.36, 0.02)
      f.box(0, 7.42, half - 0.02, 4.6, 0.13, 1.24, 0.02)
      for (let i = 0; i < 15; i++) lamp(f, -2.24 + (i * 4.48) / 14, 7.24, half + 0.7)
      for (const e of both)
        f.at(e * 2.4, 0, half, e * -90, () => {
          for (const z of [-0.1, 0.25, 0.55]) lamp(f, z * e, 7.24, 0)
        })
      // Side of the portal, with the emblem hanging in its window.
      const w = [
        [-1, sill + 0.05],
        [0.88, sill + 0.05],
        [0.88, 10.6],
        [-1, 10.6],
      ]
      f.use('plaster', colour.white)
      f.slab(
        [
          [-wide, sill],
          [wide, sill],
          [wide, 11.62],
          [-wide, 11.62],
        ],
        half - 0.32,
        0.32,
        [w],
        true,
      )
      const flat = (y: number) => () => y
      boards(f, -wide, -1, flat(sill), flat(11.3), half)
      boards(f, 0.9, wide, flat(sill), flat(11.3), half)
      boards(f, -1, 0.9, flat(10.62), flat(11.3), half)
      f.use('plaster', colour.white)
      f.box(0, 11.62, half - 0.2, 2 * wide + 0.02, 0.04, 0.42)
      for (let i = 0; i < 10; i++) lamp(f, -1.52 + (i * 3.04) / 9, 11.42, half)
      emblem(f, -0.06, 9.55, half - 0.2)
      f.use('plaster', colour.board)
      f.box(-0.06, 8.42, half - 0.2, 1.9, 0.18, 0.14, 0.01)
    })
  // The two ends are open to the bridge and to the stairs.
  for (const turn of [90, -90])
    f.at(0, 0, 0, turn, () => {
      const [q, h] = [half - 0.02, half - 0.6]
      f.use('plaster', colour.white)
      f.slab(
        [
          [-q, deck],
          [-h, deck],
          [-h, 10.5],
          [h, 10.5],
          [h, deck],
          [q, deck],
          [q, 11.62],
          [q - 0.28, 11.62],
          [q - 0.28, top],
          [-q + 0.28, top],
          [-q + 0.28, 11.62],
          [-q, 11.62],
        ],
        wide - 0.25,
        0.25,
        [],
        true,
      )
      const flat = (y: number) => () => y
      boards(f, -h, h, flat(10.52), flat(top), wide)
      // Lamps follow one long wave over the opening.
      const wave = [
        [0, 12.65],
        [0.75, 12.55],
        [1.75, 12.1],
        [2.7, 11.35],
        [3.1, 11.12],
        [3.4, 11.05],
        [3.8, 11.15],
      ]
      for (let i = -19; i <= 19; i++) {
        const x = i * 0.2
        lamp(f, x, along(wave, Math.abs(x)), wide, 0.078)
      }
      // Red planks across the opening. Any words on them face away from the plates.
      planks(f, 0, 8, wide + 0.45, 2 * h + 0.3, 0.86, 0.3)
      f.use('plaster', colour.red)
      for (const e of both) f.box(e * (h + 0.2), 7.96, wide + 0.2, 0.08, 0.94, 0.86)
    })
  // Upper stage, flat roof and the ceiling with its hanging lamps.
  f.use('plaster', colour.white)
  for (const e of both) f.box(0, 11.62, e * (half - 0.36), 2 * wide - 0.5, top - 11.62, 0.14)
  f.use('zinc', 0x8f8f8b)
  f.box(0, top - 0.04, 0, 2 * wide - 0.02, 0.08, 2 * half - 0.56)
  f.use('plaster', 0xd8ccb0)
  f.box(0, 10.6, 0, 2 * wide - 0.5, 0.08, 2 * half - 0.62)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 9; j++) {
      const x = -1.15 + i * 0.68 + (j % 2) * 0.22,
        z = -3.1 + j * 0.77
      f.use('metal', colour.socket)
      f.lathe(
        x,
        z,
        [
          [10.4, 0],
          [10.42, 0.028],
          [10.46, 0.03],
          [10.465, 0.06],
          [10.485, 0.055],
          [10.49, 0.014],
          [10.6, 0.014],
        ],
        8,
      )
    }
  f.use('plaster', colour.floor)
  f.box(0, deck - 0.3, 0, 5.2, 0.3, 2 * half - 0.2)
}

// Three flights and two landings between solid white parapets. x runs down.
const treads = [
  [0, deck, 4, 4.1],
  [7.7, 4.1, 12.7, 1.6],
  [16.1, 1.6, 19.3, 0],
]
// Read off A47245S: a dip after the portal, a level stretch, then the long fall.
const parapet = [
  [0, 7.35],
  [0.7, 6.85],
  [1.47, 6.28],
  [2.3, 5.88],
  [3.08, 5.65],
  [4.2, 5.59],
  [6.25, 5.55],
  [8.87, 4.39],
  [10.6, 3.66],
  [12.7, 2.84],
  [14.2, 2.62],
  [16.1, 2.58],
  [19.6, 0.98],
  [20.4, 0.92],
]
const under = [
  [0.5, 3.77],
  [6.3, 3.76],
  [8.2, 2.91],
  [12.8, 0.97],
]
// Tall board screen on the river side. Its line is read from A47245S. How far
// back it stood is a guess, and so is all of it beyond the shop roofs.
const screen = [
  [0.1, 7.95],
  [2.9, 7.95],
  [7.1, 8.24],
  [8.2, 7.76],
  [9.8, 7.05],
  [12.7, 5.8],
  [14.4, 5.3],
]
function stairs(f: Form, stubs: boolean) {
  const inner = half - 0.2
  const steps = (x0: number, y0: number, x1: number, y1: number) => {
    const n = Math.round((y0 - y1) / 0.158),
      [w, h] = [(x1 - x0) / n, (y0 - y1) / n]
    for (let i = 0; i < n; i++) {
      f.use('plaster', colour.floor, f.vary(0.05))
      const y = y0 - h * (i + 1)
      f.box(x0 + w * (i + 0.5) + 0.01, y - 0.05, 0, w + 0.03, 0.05, 2 * inner)
      f.use('plaster', colour.shade)
      f.box(x0 + w * i + 0.02, y - 0.02, 0, 0.03, h, 2 * inner)
    }
  }
  for (const [a, b, c, d] of treads) steps(a, b, c, d)
  f.use('plaster', colour.floor)
  f.box(5.85, 3.8, 0, 3.7, 0.3, 2 * inner)
  f.box(14.4, 1.32, 0, 3.4, 0.28, 2 * inner)
  // Soffit, and the closed end below the last landing.
  f.use('plaster', colour.shade)
  for (let i = 1; i < under.length; i++) {
    const [a, b] = [under[i - 1], under[i]]
    f.quad([a[0], a[1], -inner], [b[0], b[1], -inner], [b[0], b[1], inner], [a[0], a[1], inner])
  }
  f.box(12.85, 0, 0, 0.12, 1.3, 2 * inner)
  // Below, a passage with boarded walls, dark at the back, and joists overhead.
  const hollow = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    f.use('plaster', 0x5a5145, f.vary(0.06))
    f.box(x, y, z, w, h, d)
  }
  for (let x = 0.62; x < 6.5; x += 0.2) hollow(x, 0, -half + 0.3, 0.188, 3.77, 0.05)
  for (const x of [1.9, 3.4, 4.9]) hollow(x, 0, -half + 0.38, 0.14, 3.77, 0.12)
  hollow(3.5, 2.05, -half + 0.38, 6, 0.12, 0.1)
  for (let x = 1.1; x < 6.3; x += 0.75) hollow(x, 3.58, 0, 0.1, 0.19, 2 * inner)
  for (const z of [-2, 0, 2]) hollow(3.4, 3.42, z, 5.8, 0.17, 0.12)
  for (const z of [-2, 0, 2]) hollow(6.42, 0, z, 0.14, 3.6, 0.14)
  f.at(0.5, 0, 0, -90, () => {
    f.use('plaster', colour.shade)
    f.box(0, 0, -0.06, 2 * inner, 3.77, 0.08)
    boards(
      f,
      -inner,
      inner,
      () => 0,
      () => 3.77,
      -0.018,
    )
    // A framed notice, its words lost in the shade.
    f.use('plaster', colour.red)
    f.box(-2.6, 1.55, 0, 0.78, 1.42, 0.04)
    f.use('plaster', 0xb9b09a)
    f.box(-2.6, 1.61, 0.02, 0.66, 1.3, 0.02)
  })
  for (const e of both) {
    const z = e > 0 ? half - 0.2 : -half
    f.use('plaster', colour.white)
    f.slab(
      [[0, 0], [0.5, 0], ...under, [12.8, 0], [20.4, 0], ...parapet.slice().reverse()],
      z,
      0.2,
      [],
      true,
    )
    f.use('plaster', colour.white, 1.03)
    for (let i = 1; i < parapet.length; i++) {
      const [a, b] = [parapet[i - 1], parapet[i]]
      f.bar([a[0], a[1] + 0.02, e * (half - 0.1)], [b[0], b[1] + 0.02, e * (half - 0.1)], 0.27, 0.05)
    }
    f.at(0, 0, 0, e > 0 ? 0 : 180, () => {
      const at = (x: number) => x * e
      for (let i = -9; i < 59; i++) {
        const x = 2.91 + i * 0.29
        lamp(f, at(x), along(parapet, x) - (i ? 0.33 : 0.4), half, i ? 0.085 : 0.17)
      }
      f.use('plaster', colour.shade, 0.93)
      for (let x = 0.2; x < 20.3; x += 0.2) {
        const low = x < 0.5 || x > 12.8 ? 0.02 : along(under, x) + 0.02
        const high = along(parapet, x) - 0.03
        f.box(at(x), low, half, 0.008, high - low, 0.004)
      }
      // Darker boards fill the low end below the slope.
      for (let x = 6.5; x < 12.75; x += 0.2) {
        f.use('plaster', 0x988a74, f.vary(0.08))
        f.box(at(x + 0.1), 0, half - 0.3, 0.188, along(under, x + 0.1) + 0.12, 0.05)
      }
      f.use('stone', colour.stone)
      f.box(at(16.6), 0, half - 0.1, 7.7, 0.22, 0.32, 0.015)
      if (!stubs) return
      f.use('plaster', colour.white)
      f.box(at(13), 0, half - 0.1, 0.7, 4.3, 0.7, 0.02)
      f.box(at(13), 4.3, half - 0.1, 0.9, 0.12, 0.9, 0.02)
    })
  }
}

// Boards with open joints, held by posts on the river side of the stairs.
function hoarding(f: Form) {
  const z = -half + 0.12
  const foot = (x: number) => along(parapet, x) - 0.5
  for (const [from, to] of [
    [0.1, 2.9],
    [7.1, 14.4],
  ]) {
    for (let x = from + 0.1; x < to; x += 0.215) {
      f.use('plaster', colour.white, f.vary(0.05))
      f.box(x, foot(x), z + 0.24, 0.196, along(screen, x) - foot(x) + f.random() * 0.02, 0.028)
    }
    const n = Math.round((to - from) / 1.4)
    for (let i = 0; i <= n; i++) {
      const x = from + 0.05 + (i * (to - from - 0.1)) / n
      f.use('plaster', colour.red, f.vary(0.05))
      f.box(x, foot(x), z + 0.17, 0.1, along(screen, x) - foot(x) - 0.12, 0.1)
      if (i === n) continue
      const q = x + (to - from - 0.1) / n
      for (const down of [0.35, 1.5])
        f.bar([x, along(screen, x) - down, z + 0.19], [q, along(screen, q) - down, z + 0.19], 0.07, 0.09)
    }
  }
}

// Riveted lattice girder between two supports, with its handrail inside.
function girder(f: Form, from: number, to: number) {
  const span = to - from,
    n = Math.round(span / 2.15),
    step = span / n
  const chord = (i: number) => {
    const s = i * step
    return deck + 1.3 + (4 * 1.85 * s * (span - s)) / (span * span)
  }
  const ibeam = (a: XYZ, b: XYZ, h: number, w: number) => {
    f.bar(a, b, 0.03, h)
    for (const e of both)
      f.bar([a[0], a[1] + (e * h) / 2, a[2]], [b[0], b[1] + (e * h) / 2, b[2]], w, 0.03)
  }
  for (const e of both) {
    const z = e * (half - 0.1)
    f.use('plaster', colour.red)
    ibeam([from, deck - 0.1, z], [to, deck - 0.1, z], 0.44, 0.2)
    for (let i = 0; i <= n; i++) {
      const x = from + i * step
      f.use('plaster', colour.red, f.vary(0.04))
      f.bar([x, deck - 0.3, z], [x, chord(i), z], 0.17, 0.12)
      // Gusset plates and rivets.
      f.box(x, chord(i) - 0.28, z, 0.42, 0.26, 0.05)
      if (i === n) continue
      ibeam([x, chord(i), z], [x + step, chord(i + 1), z], 0.32, 0.2)
      const left = i < n / 2
      f.bar(
        [x, left ? chord(i) - 0.15 : deck + 0.1, z],
        [x + step, left ? deck + 0.1 : chord(i + 1) - 0.15, z],
        0.1,
        0.09,
      )
    }
    f.use('plaster', colour.red)
    f.box((from + to) / 2, deck + 0.76, z - e * 0.12, span, 0.05, 0.06)
    f.use('metal', 0x77746c)
    f.box((from + to) / 2, deck + 1.12, z - e * 0.12, span, 0.025, 0.03)
    for (let x = from + 0.2; x < to; x += 0.24) f.box(x, deck, z - e * 0.12, 0.012, 1.13, 0.012)
  }
  f.use('plaster', colour.floor)
  f.box((from + to) / 2, deck - 0.09, 0, span, 0.09, 2 * half - 0.3)
  f.use('plaster', colour.red)
  for (let i = 0; i <= n; i++) f.box(from + i * step, deck - 0.36, 0, 0.12, 0.27, 2 * half - 0.3)
  for (const z of [-2.2, 0, 2.2]) f.box((from + to) / 2, deck - 0.22, z, span, 0.13, 0.1)
}

function supports(f: Form) {
  for (const e of both) {
    const z = e * (half - 0.35)
    f.use('stone', colour.stone)
    f.box(piers, 0, z, 5, 0.14, 2, 0.03)
    f.box(piers, 0.14, z, 4.3, 0.3, 1.05, 0.02)
    f.use('plaster', colour.white)
    for (const k of both) f.box(piers + k * 1.55, 0.44, z, 1, deck - 0.96, 0.8, 0.02)
    f.box(piers, 0.44, z, 2.2, deck - 0.96, 0.5)
    f.box(piers, deck - 0.52, z, 4.3, 0.16, 1, 0.015)
  }
}

// Twin pylons, 26 m tall, on buttressed bases, with an iron frame between.
function signal(f: Form) {
  const height = 26,
    [w, d] = [1.45, 1.8]
  for (const e of both) {
    const z = e * (half - 0.42)
    f.use('stone', colour.stone)
    f.box(pylons, 0, z, 7, 0.4, 1.1, 0.02)
    f.use('plaster', colour.white)
    f.box(pylons, 0.4, z, 6.7, 5.4, 0.86, 0.02)
    f.box(pylons, 5.8, z, 6.9, 0.2, 1.05, 0.015)
    f.box(pylons, 6, z, 6.7, 1.3, 0.5, 0.015)
    f.box(pylons, 0.4, z + e * 0.3, w, height - 0.4, d, 0.03)
    // Buttress, spreading to the foot.
    f.at(pylons, 0, z, 90, () => {
      f.slab(
        e > 0
          ? [
              [0.4, 0],
              [3.1, 0],
              [2.9, 0.9],
              [1.2, 5.6],
              [0.4, 5.6],
            ]
          : [
              [-0.4, 0],
              [-0.4, 5.6],
              [-1.2, 5.6],
              [-2.9, 0.9],
              [-3.1, 0],
            ],
        -0.45,
        0.9,
        [],
        true,
      )
    })
    f.box(pylons, height, z + e * 0.3, w + 0.36, 0.1, d + 0.36, 0.02)
    f.box(pylons, height + 0.1, z + e * 0.3, w + 0.56, 0.14, d + 0.56, 0.02)
    boards(
      f,
      pylons - w / 2,
      pylons + w / 2,
      () => 7.4,
      () => height,
      z + e * 0.3 + (d / 2) * e,
    )
    // Iron posts at the corners of each shaft.
    f.use('plaster', colour.red)
    for (const k of both)
      for (const j of both) {
        const [x, y] = [pylons + k * (w / 2 + 0.12), z + e * 0.3 + j * (d / 2 + 0.12)]
        f.box(x, 7.3, y, 0.14, 13, 0.14)
        f.box(x, 20.3, y, 0.32, 0.12, 0.32, 0.01)
      }
  }
  const reach = half - 0.42 + 0.3 - 0.98 - 0.12
  f.use('plaster', colour.red)
  for (const k of both) {
    const x = pylons + k * 0.92
    for (const y of [9.4, 14.2, 19]) f.box(x, y, 0, 0.12, 0.16, 2 * reach)
    for (const z of [-1.35, 1.35]) f.box(x, 9.4, z, 0.1, 9.7, 0.1)
    f.bar([x, 9.5, -reach], [x, 14.2, -1.35], 0.07)
    f.bar([x, 9.5, reach], [x, 14.2, 1.35], 0.07)
  }
  for (const y of [9.4, 14.2, 19]) for (const z of [-1.35, 1.35]) f.box(pylons, y, z, 1.84, 0.1, 0.1)
}

// Ticket booths set in a wedge before the portal. Only the plan shows them.
function booths(f: Form) {
  for (const [x, z, turn] of maubourg.booths)
    f.at(x, 0, z, turn, () => {
      f.use('plaster', colour.white)
      f.box(0, 0, -0.2, 1.2, 1.02, 1.5, 0.015)
      f.box(0, 1.02, -0.9, 1.2, 1.2, 0.1)
      for (const e of both) f.box(e * 0.55, 1.02, -0.2, 0.1, 1.2, 1.5)
      f.use('plaster', colour.board)
      f.box(0, 2.22, -0.2, 1.46, 0.16, 1.8, 0.02)
      f.box(0, 1.02, 0.6, 1.3, 0.05, 0.36, 0.01)
      f.use('glass', 0x68747a)
      f.box(0, 1.35, 0.48, 1, 0.87, 0.02)
      f.use('metal', colour.brass)
      f.box(0, 1.07, 0.5, 1, 0.28, 0.02)
    })
}

export function porteMaubourg(seed: number) {
  const f = new Form(seed)
  portal(f)
  f.at(2.4, 0, 0, 0, () => {
    stairs(f, false)
    hoarding(f)
  })
  girder(f, piers, -2.9)
  girder(f, pylons + 1.8, piers)
  supports(f)
  signal(f)
  f.use('plaster', colour.floor)
  f.box(pylons, deck - 0.3, 0, 4.4, 0.3, 2 * half - 0.8)
  f.at(west, 0, 0, 180, () => stairs(f, true))
  booths(f)
  return f
}
