import * as T from 'three'
import { Form, type XYZ } from './cours/form.ts'
import { between, curve, face, fill, sheet, stroke, type Chart, type Point } from './britishPaint.ts'
import { bays } from './britishSide.ts'
import { columns, floor, gallery, hall, lights, opening } from './britishPlan.ts'

// The hall of honour and the gallery of the British pavilion, open to the
// public. From the colour plate A47908 of 2 November 1925, which looks from the
// street door through the wide opening A down the gallery. Its horizon and
// vanishing point give the sizes, with the piers a window apart. What stands
// behind the camera is inferred: the other half of the gallery repeats the half
// that we see. See research/atlas/britain.md. Sizes are in
// britishPlan.ts.
const F = floor
const both = [-1, 1]
const lime = 0xd3ccbf,
  pale = 0xeeebdf,
  ink = 0x27343c,
  teal = 0x4f7d75,
  sage = 0xacb9ac,
  chalk = 0xf0eadb,
  tan = 0xb6967c,
  salmon = 0xedbba2,
  rust = 0xa56548,
  ochre = 0xc98c55,
  shaft = 0x8a807a,
  slate = 0x4d5a66
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)

// Flat piece of wall, ceiling or floor seen from one side only.
const flat = (f: Form, points: XYZ[], x: number, y: number, z: number) => face(f, points, V(x, y, z))
const across = (f: Form, l: number, r: number, b: number, t: number, z: number, s: number) =>
  flat(
    f,
    [
      [l, F + b, z],
      [r, F + b, z],
      [r, F + t, z],
      [l, F + t, z],
    ],
    0,
    0,
    s,
  )
const along = (f: Form, x: number, a: number, c: number, b: number, t: number, s: number) =>
  flat(
    f,
    [
      [x, F + b, a],
      [x, F + b, c],
      [x, F + t, c],
      [x, F + t, a],
    ],
    s,
    0,
    0,
  )
const level = (f: Form, l: number, r: number, a: number, c: number, y: number, s: number) =>
  flat(
    f,
    [
      [l, F + y, a],
      [r, F + y, a],
      [r, F + y, c],
      [l, F + y, c],
    ],
    0,
    s,
    0,
  )

// Glazing bars and glass over a roof light.
function roofLight(
  f: Form,
  l: number,
  r: number,
  a: number,
  c: number,
  y: number,
  nx: number,
  nz: number,
) {
  f.use('metal', 0x7b807c)
  for (let i = 0; i <= nx; i++) f.box(l + ((r - l) * i) / nx, y, (a + c) / 2, 0.035, 0.06, a - c)
  for (let i = 0; i <= nz; i++) f.box((l + r) / 2, y + 0.004, a + ((c - a) * i) / nz, r - l, 0.05, 0.04)
  f.use('pane', 0xb9c2bd)
  f.quad([l, y + 0.05, a], [r, y + 0.05, a], [r, y + 0.05, c], [l, y + 0.05, c])
}

function honour(f: Form) {
  const { half: w, near, far, top } = hall
  const o = opening,
    door = { half: 1.06, top: 4.8 }
  f.use('plaster', lime)
  // Street wall round the door, rear wall round the opening, two sides.
  for (const s of both) {
    across(f, s * door.half, s * w, 0, top, near, -1)
    across(f, s * o.half, s * w, 0, top, far, 1)
    along(f, s * w, near, far, 0, top, -s)
  }
  across(f, -door.half, door.half, door.top, top, near, -1)
  across(f, -o.half, o.half, o.top, top, far, 1)
  // Ceiling with a light well under the glass roof.
  const k = lights.hall
  f.use('plaster', chalk)
  level(f, -w, w, near, k.near, top, -1)
  level(f, -w, w, k.far, far, top, -1)
  for (const s of both) {
    level(f, s * k.half, s * w, k.near, k.far, top, -1)
    along(f, s * k.half, k.near, k.far, top, 10.3, -s)
  }
  across(f, -k.half, k.half, top, 10.3, k.near, -1)
  across(f, -k.half, k.half, top, 10.3, k.far, 1)
  f.use('plaster', lime)
  for (const [d, h] of [
    [0.14, 0.09],
    [0.07, 0.17],
  ]) {
    f.box(0, F + top - h, near - d / 2, 2 * w, h, d)
    f.box(0, F + top - h, far + d / 2, 2 * w, h, d)
    for (const s of both) f.box(s * (w - d / 2), F + top - h, (near + far) / 2, d, h, near - far)
  }
  roofLight(f, -k.half, k.half, k.near, k.far, 11.36, 14, 6)

  // Floor: slate blue with one broad oval band.
  f.use('tile', slate)
  level(f, -w, w, near + 0.25, far, 0.012, 1)
  const ground: Chart = (x, z, h) => [x, F + 0.012 + h, z]
  const ring = (rx: number, rz: number) =>
    curve(72, (t) => [rx * Math.cos(2 * Math.PI * t), -6.1 + rz * Math.sin(2 * Math.PI * t)])
  const band = (rx: number, rz: number, wide: number, colour: number, h: number) => {
    f.paint(colour)
    const [a, b] = [ring(rx, rz), ring(rx - wide, rz - wide)]
    for (let i = 0; i < 72; i++)
      face(
        f,
        [a[i], a[i + 1], b[i + 1], b[i]].map(([x, z]) => ground(x, z, h)),
        V(0, 1, 0),
      )
  }
  band(5.6, 3.3, 0.5, 0x8c6a58, 0.002)
  band(5.68, 3.38, 0.07, 0x343f4a, 0.003)
  band(5.1, 2.8, 0.07, 0x343f4a, 0.003)
  // Dark skirting.
  f.use('wood', 0x353f47)
  for (const s of both) {
    f.box((s * (w + 1.25)) / 2, F, near - 0.02, w - 1.25, 0.2, 0.04, 0.006)
    f.box((s * (w + o.half + 0.24)) / 2, F, far + 0.02, w - o.half - 0.24, 0.2, 0.04, 0.006)
    f.box(s * (w - 0.02), F, (near + far) / 2, 0.04, 0.2, near - far, 0.006)
  }

  // Opening A, 3.4 m wide: a near black frame with a green edge and a cream line.
  const deep = far - o.back
  f.use('wood', ink)
  for (const s of both) f.box(s * (o.half + 0.09), F, far + 0.03, 0.18, o.top + 0.18, 0.1, 0.012)
  f.box(0, F + o.top, far + 0.03, 2 * o.half + 0.02, 0.18, 0.1, 0.012)
  f.use('wood', teal)
  for (const s of both) f.box(s * (o.half + 0.195), F, far + 0.02, 0.03, o.top + 0.21, 0.07, 0.004)
  f.box(0, F + o.top + 0.18, far + 0.02, 2 * o.half + 0.42, 0.03, 0.07, 0.004)
  f.use('wood', 0xe0c592)
  for (const s of both) f.box(s * (o.half - 0.012), F, far + 0.03, 0.028, o.top, 0.07, 0.004)
  f.box(0, F + o.top - 0.028, far + 0.03, 2 * o.half, 0.028, 0.07, 0.004)
  f.use('wood', 0x8b6242)
  for (const s of both) along(f, s * o.half, far, o.back, 0, o.top, -s)
  flat(
    f,
    [
      [-o.half, F + o.top, far],
      [o.half, F + o.top, far],
      [o.half, F + o.top, o.back],
      [-o.half, F + o.top, o.back],
    ],
    0,
    -1,
    0,
  )
  f.use('wood', 0x3d3029)
  level(f, -o.half, o.half, far, o.back - deep, 0.014, 1)
  f.use('plaster', 0xd9d5ca)
  f.box(-o.half - 0.06, F + 1.74, far + 0.085, 0.1, 0.18, 0.014, 0.003)
  // Street door, from inside.
  f.use('wood', 0x4f7a62)
  for (const s of both) f.box(s * (door.half + 0.07), F, near - 0.02, 0.14, door.top + 0.12, 0.08, 0.01)
  f.box(0, F + door.top, near - 0.02, 2 * door.half, 0.12, 0.08, 0.01)
  for (const s of both) along(f, s * door.half, -1.6, near, 0, door.top, -s)
  for (const [x, z] of columns) f.at(x, F, z, 0, () => column(f, 0.833))
}

// Stone shaft of eight sides on glazed rings, with a pottery jar for a capital.
function column(f: Form, k: number) {
  f.use('tile', 0x8b7f79)
  f.box(0, 0, 0, 0.66 * k, 0.1 * k, 0.66 * k, 0.01)
  const turned = (colour: number, section: number[][], sides = 28) => {
    f.use('tile', colour)
    f.lathe(
      0,
      0,
      section.map(([y, r]) => [y * k, r * k]),
      sides,
    )
  }
  const roll = (y: number, h: number, r: number, bulge: number) =>
    Array.from({ length: 9 }, (_, i) => [y + (h * i) / 8, r + bulge * Math.sin((Math.PI * i) / 8)])
  turned(0xc06a2c, roll(0.1, 0.12, 0.29, 0.045))
  turned(0x83797a, [
    [0.22, 0.31],
    [0.25, 0.295],
    [0.3, 0.262],
    [0.36, 0.25],
    [0.37, 0.25],
  ])
  turned(0x2c3444, [
    [0.36, 0.262],
    [0.385, 0.262],
  ])
  turned(0xc8702d, roll(0.385, 0.07, 0.25, 0.024))
  turned(0xbb662a, roll(0.455, 0.045, 0.247, 0.018))
  turned(0x9fb0b4, [
    [0.5, 0.236],
    [0.58, 0.236],
  ])
  // The shaft: flat sides turned to the room.
  f.use('stone', shaft)
  const r = 0.248
  const corner = (i: number, y: number): XYZ => {
    const a = ((i + 0.5) * Math.PI) / 4
    return [k * r * Math.sin(a), k * y, k * r * Math.cos(a)]
  }
  // Tall courses with a paler one between them. Heights read on A47908.
  const bands = [1.16, 2.01, 2.89, 3.76]
  const joints = [0.58, ...bands.flatMap((y) => [y - 0.065, y + 0.065]), 4.64]
  for (let j = 1; j < joints.length; j++)
    for (let i = 0; i < 8; i++) {
      const gap = j > 1 ? 0.006 : 0
      const [b, t] = [joints[j - 1] + gap, joints[j]]
      const pale = j % 2 === 0
      f.use('stone', pale ? 0xa39a90 : shaft, 1 + (pale ? 0.05 : 0.1) * Math.sin(j * 5 + i * 9))
      f.quad(corner(i, b), corner(i + 1, b), corner(i + 1, t), corner(i, t))
      if (gap) {
        f.use('stone', 0x5c5450)
        f.quad(corner(i, b - gap), corner(i + 1, b - gap), corner(i + 1, b), corner(i, b))
      }
    }
  turned(0x9aa7a6, [
    [4.64, 0.25],
    [4.69, 0.254],
  ])
  turned(0x9c4a30, roll(4.69, 0.03, 0.24, 0.014))
  // Dark crest along the wall, with an upturned roll at each end.
  f.use('wood', 0x2a2627)
  const outer: number[][] = [
    [0.3, 4.72],
    [0.37, 4.735],
    [0.42, 4.78],
    [0.448, 4.85],
    [0.456, 4.93],
    [0.446, 4.99],
    [0.42, 5.025],
    [0.385, 5.03],
    [0.36, 5.005],
    [0.355, 4.965],
    [0.37, 4.94],
    [0.362, 4.89],
    [0.33, 4.86],
    [0.27, 4.85],
  ].map(([x, y]) => [x * k, y * k])
  const crest = [...outer, ...[...outer].reverse().map(([x, y]) => [-x, y])]
  f.slab(crest, -0.2, 0.4, [], true)
  // Ribs round the back of each roll.
  for (const s of both)
    for (let i = 0; i < 9; i++)
      f.tube(
        outer.slice(0, 10).map(([x, y]): XYZ => [s * x, y, -0.18 + 0.045 * i]),
        0.011,
        5,
      )
  f.use('wood', 0x2a2627)
  f.lathe(
    0,
    0,
    [
      [4.72, 0.262],
      [4.74, 0.272],
      [4.84, 0.272],
      [4.86, 0.255],
      [4.86, 0.2],
    ].map(([y, r]) => [y * k, r * k]),
    28,
  )
  turned(0x8b8fa0, [
    [4.86, 0.236],
    [4.885, 0.232],
    [4.9, 0.212],
  ])
  turned(0xb79a55, [
    [4.9, 0.208],
    [5.17, 0.196],
    [5.18, 0.204],
    [5.255, 0.2],
    [5.27, 0.19],
  ])
  turned(0x2e3333, roll(5.27, 0.032, 0.186, 0.022))
  turned(0x7d8a8c, [
    [5.3, 0.184],
    [5.325, 0.184],
  ])
  turned(0x9c4a30, roll(5.325, 0.05, 0.176, 0.014))
  turned(0x8f4531, roll(5.375, 0.04, 0.17, 0.01))
  turned(0x4d342f, [
    [5.41, 0.165],
    [5.5, 0.19],
    [5.68, 0.24],
    [5.86, 0.279],
    [6.0, 0.297],
    [6.09, 0.293],
    [6.155, 0.262],
    [6.19, 0.215],
  ])
  turned(0x8a4430, [
    [6.185, 0.2],
    [6.2, 0.176],
    [6.215, 0.184],
    [6.245, 0.186],
    [6.26, 0.172],
    [6.24, 0.15],
    [6.05, 0.11],
  ])
  f.use('tile', 0x3a2a28)
  for (let i = 0; i < 4; i++)
    f.at(0, 0, 0, i * 90 + 45, () =>
      f.tube(
        [
          [0, 6.0, 0.296],
          [0, 6.12, 0.322],
          [0, 6.2, 0.306],
          [0, 6.225, 0.25],
          [0, 6.2, 0.19],
        ].map(([x, y, z]): XYZ => [x, y * k, z * k]),
        0.021,
        6,
      ),
    )
}

// Convex outline cut to an upright rectangle.
function clip(points: Point[], half: number, low: number, high: number) {
  const cut = (list: Point[], inside: (p: Point) => number) =>
    list.flatMap((p, i) => {
      const q = list[(i + 1) % list.length],
        a = inside(p),
        b = inside(q)
      const out: Point[] = a >= 0 ? [p] : []
      if (a >= 0 !== b >= 0) {
        const t = a / (a - b)
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])
      }
      return out
    })
  let list = cut(points, (p) => half - p[0])
  list = cut(list, (p) => half + p[0])
  list = cut(list, (p) => p[1] - low)
  return cut(list, (p) => high - p[1])
}

// Square pier with nested diamonds, a slim round post before it and its capital.
function pier(f: Form, s: number, z: number) {
  const g = gallery,
    w = 0.135,
    x = s * (g.aisle + w)
  f.use('plaster', sage)
  f.box(x, F, z, 2 * w, g.beam, 2 * w, 0.008)
  const faces: Chart[] = [
    (a, y, h) => [x + a, F + y, z + w + h],
    (a, y, h) => [x - a, F + y, z - w - h],
    (a, y, h) => [x - s * (w + h), F + y, z + s * a],
  ]
  const nests: [number, number][] = [
    [1.41, chalk],
    [1.1, tan],
    [0.865, chalk],
    [0.757, sage],
    [0.58, chalk],
    [0.44, tan],
    [0.355, 0x9bae98],
  ]
  for (const chart of faces) {
    nests.forEach(([tall, colour], i) => {
      f.paint(colour)
      const shape: Point[] = [
        [0, 1.9 - tall],
        [tall / 5.4, 1.9],
        [0, 1.9 + tall],
        [-tall / 5.4, 1.9],
      ]
      fill(f, chart, clip(shape, w - 0.005, 0.32, g.beam), 0.003 + i * 0.0014)
    })
    // The outer points end in a row of white teeth above the foot.
    f.paint(chalk)
    for (const e of both)
      fill(
        f,
        chart,
        clip(
          [
            [e * 0.07, 0.6],
            [e * 0.135, 1.12],
            [e * 0.02, 0.85],
          ],
          w - 0.005,
          0.32,
          4,
        ),
        0.0045,
      )
    for (const [y, h, c] of [
      [0.2, 0.028, chalk],
      [0.25, 0.01, tan],
      [0.272, 0.016, chalk],
    ])
      fill(
        f.paint(c),
        chart,
        [
          [-w, y],
          [w, y],
          [w, y + h],
          [-w, y + h],
        ],
        0.003,
      )
  }
  // Letter plate.
  f.use('plaster', 0xe6e2d8)
  f.box(x, F + 1.83, z + w + 0.012, 0.095, 0.13, 0.018, 0.004)
  // Post on the aisle side.
  const px = s * (g.aisle - 0.045),
    pz = z + w - 0.03
  f.use('wood', 0x8d6a52)
  f.lathe(
    px,
    pz,
    [
      [F, 0.065],
      [F + 0.08, 0.065],
      [F + 0.09, 0.045],
      [F + 3.28, 0.04],
    ],
    12,
  )
  const cap = [
    [3.28, 0.043, 0x9a9a92],
    [3.33, 0.064, 0x7f4a30],
    [3.43, 0.052, 0xb0774d],
    [3.52, 0.066, 0x9a9a92],
    [3.56, 0.07, 0x8c5a38],
    [3.74, 0.102, 0x9d6236],
    [3.81, 0.106, 0xb7a58d],
    [3.84, 0.09, 0xa85a2c],
    [4.02, 0.095, 0xa85a2c],
  ]
  for (let i = 1; i < cap.length; i++)
    f.use('wood', cap[i][2]).lathe(
      px,
      pz,
      [
        [F + cap[i - 1][0], cap[i - 1][1]],
        [F + cap[i][0], cap[i][1]],
      ],
      14,
    )
}

// Hung cloth in soft pleats, with the colours of its print in small patches.
function curtain(
  f: Form,
  x0: number,
  x1: number,
  z: number,
  s: number,
  top: number,
  low: number,
  cloth: (u: number, v: number) => number,
) {
  const wide = Math.abs(x1 - x0),
    n = Math.max(12, Math.round(wide * 34)),
    folds = wide * 5.5
  f.use('plaster')
  sheet(
    f,
    n,
    46,
    (u, v) => {
      const a = 2 * Math.PI * folds * u + 0.6 * Math.sin(u * 17)
      const deep = 0.035 + 0.018 * (1 - v)
      return [
        x0 + (x1 - x0) * u + 0.012 * Math.sin(2 * a),
        F + low + (top - low) * v,
        z + s * (0.075 + deep * Math.sin(a)),
      ]
    },
    () => V(0, 0, s),
    cloth,
  )
}
const pick = (list: number[], u: number, v: number, seed: number) => {
  const r = Math.sin(u * 911.7 + v * 377.3 + seed * 71.9) * 43758.5
  return list[Math.floor((r - Math.floor(r)) * list.length)]
}
// The five cloths that can be told apart in the plate.
const cloths = [
  (u: number, v: number) => pick([0x5a524c, 0x3f3937, 0x756a61, 0x4a4340], u, v, 1),
  (u: number, v: number) => pick([0x20232a, 0xb9b7a8, 0x4d5d52, 0x8c9488, 0x2b2f35, 0x6f7a63], u, v, 2),
  (u: number, v: number) =>
    Math.floor(v * 23) % 3 === 1 || Math.floor(u * 9) % 3 === 1
      ? pick([0x5a4470, 0x46365c, 0x6d5670], u, v, 3)
      : pick([0xd3b984, 0xc7a56c, 0x8d6c52, 0xe0cfa4], u, v, 3),
  (u: number, v: number) => pick([0xcdb79b, 0xb08a78, 0x9fa08c, 0xd9cbb4, 0x8d7466], u, v, 4),
  (u: number, v: number) => pick([0x2f3f63, 0x36486e, 0x2a3757], u, v, 5),
  (u: number, v: number) => (Math.floor(u * 40) % 4 ? pick([0x8a4634, 0x94503a], u, v, 6) : 0x5a3a34),
]

// Table on slim legs with a glass case on top.
function vitrine(f: Form, x: number, z: number, w: number, d: number, stand: number, high: number) {
  f.use('wood', 0x8d6b4a)
  for (const a of both)
    for (const b of both)
      f.box(x + a * (w / 2 - 0.03), F, z + b * (d / 2 - 0.03), 0.035, stand, 0.035, 0.005)
  f.box(x, F + stand - 0.07, z, w, 0.07, d, 0.008)
  f.box(x, F + 0.16, z, w - 0.08, 0.025, 0.025)
  f.use('metal', 0xa59a86)
  for (const a of both)
    for (const b of both)
      f.box(x + a * (w / 2 - 0.008), F + stand, z + b * (d / 2 - 0.008), 0.014, high, 0.014)
  for (const b of both) {
    f.box(x, F + stand + high - 0.012, z + b * (d / 2 - 0.008), w, 0.014, 0.014)
    f.box(x + b * (w / 2 - 0.008), F + stand + high - 0.012, z, 0.014, 0.014, d)
  }
  f.use('pane', 0xc4cdc9)
  f.box(x, F + stand, z, w - 0.016, high, d - 0.016)
}
function pot(f: Form, x: number, y: number, z: number, size: number, colour: number, kind: number) {
  const shapes = [
    [
      [0, 0.25],
      [0.05, 0.3],
      [0.45, 0.5],
      [0.75, 0.42],
      [0.9, 0.2],
      [1, 0.24],
      [0.97, 0.2],
    ],
    [
      [0, 0.2],
      [0.06, 0.2],
      [0.12, 0.4],
      [0.3, 0.55],
      [0.32, 0.52],
      [0.15, 0.3],
    ],
    [
      [0, 0.22],
      [0.1, 0.3],
      [0.6, 0.26],
      [1.2, 0.12],
      [1.3, 0.16],
      [1.28, 0.1],
    ],
  ]
  f.use('tile', colour)
  f.lathe(
    x,
    z,
    shapes[kind].map(([h, r]) => [y + h * size, r * size]),
    18,
  )
}

function nave(f: Form) {
  const g = gallery,
    near = opening.back,
    { far } = g
  // Dark polished boards.
  const rows = Math.round((near - far) / 0.6)
  for (let i = 0; i < 26; i++) {
    const a = -g.aisle + (2 * g.aisle * i) / 26,
      b = -g.aisle + (2 * g.aisle * (i + 1)) / 26
    f.use('wood', 0x433a35, 0.9 + 0.2 * f.random())
    const cut = Math.floor(f.random() * rows) * 0.6
    flat(
      f,
      [
        [a, F + 0.012, near],
        [b, F + 0.012, near],
        [b, F + 0.012, near - cut],
        [a, F + 0.012, near - cut],
      ],
      0,
      1,
      0,
    )
    f.use('wood', 0x433a35, 0.9 + 0.2 * f.random())
    flat(
      f,
      [
        [a, F + 0.012, near - cut],
        [b, F + 0.012, near - cut],
        [b, F + 0.012, far],
        [a, F + 0.012, far],
      ],
      0,
      1,
      0,
    )
  }
  // Wall behind opening A, seen on the way back.
  f.use('plaster', pale)
  for (const s of both) across(f, s * opening.half, s * g.half, 0, 7.6, near, -1)
  across(f, -opening.half, opening.half, opening.top, 7.6, near, -1)
  // End wall with its doorway, closed by a curtain.
  for (const s of both) across(f, s * 0.95, s * g.half, 0, 7.6, far, 1)
  across(f, -0.95, 0.95, 2.5, 7.6, far, 1)
  f.use('wood', ink)
  for (const s of both) f.box(s * 1.02, F, far + 0.03, 0.12, 2.62, 0.09, 0.01)
  f.box(0, F + 2.5, far + 0.03, 1.9, 0.14, 0.09, 0.01)
  curtain(f, -0.96, 0.96, far - 0.2, 1, 2.52, 0.02, (u, v) =>
    pick([0x33302f, 0x3a3634, 0x2c2a2b], u, v, 9),
  )

  const run = near - far
  for (const s of both) {
    // Aisle side of the frieze, hung between the piers and the cornice.
    const inner = s * g.aisle
    const side: Chart = (z, y, h) => [inner - s * h, F + y, z]
    f.use('plaster', salmon)
    along(f, inner, near, far, g.beam, g.cove, -s)
    along(f, inner + s * 0.12, near, far, g.beam, g.bay, s)
    f.use('plaster', rust)
    level(f, inner, inner + s * 0.12, near, far, g.beam, -1)
    f.box(inner - s * 0.012, F + g.beam, (near + far) / 2, 0.05, 0.05, run, 0.006)
    f.use('plaster', 0xcaa07c)
    f.box(inner - s * 0.016, F + g.beam + 0.05, (near + far) / 2, 0.034, 0.014, run)
    // Wavy red edge along the foot of the frieze.
    f.use('plaster', rust)
    const waves = Math.round(run / 0.21)
    const crest = (t: number) => {
      const q = (t * waves) % 1
      return g.beam + 0.115 + 0.085 * (1 - Math.abs(2 * q - 1)) ** 1.8
    }
    between(f, side, near, far, waves * 6, () => g.beam + 0.06, crest, 0.004)
    f.paint(0xc99a78)
    for (let i = 0; i < waves; i++) {
      const c = near + ((far - near) * (i + 1)) / waves
      stroke(
        f,
        side,
        curve(6, (t) => [
          c + 0.1 - 0.2 * t,
          g.beam + 0.225 - 0.09 * (1 - Math.abs(2 * t - 1)) ** 0.7 * -1 - 0.09,
        ]),
        0.012,
        0.006,
      )
    }
    // Beaded fillet, then the cove that leans out over the aisle.
    f.use('plaster', 0x7d3f22)
    f.box(inner - s * 0.03, F + g.cove - 0.1, (near + far) / 2, 0.06, 0.03, run, 0.006)
    f.box(inner - s * 0.03, F + g.cove - 0.02, (near + far) / 2, 0.06, 0.03, run, 0.006)
    f.paint(0xd09a66)
    const beads = Math.round(run / 0.13)
    for (let i = 0; i < beads; i++)
      f.box(
        inner - s * 0.02,
        F + g.cove - 0.068,
        near - ((i + 0.5) * run) / beads,
        0.04,
        0.044,
        0.075,
        0.008,
      )
    const bend = (y: number) => {
      const t = Math.min(1, Math.max(0, (y - g.cove) / (g.lip - g.cove)))
      return 0.03 + 0.3 * (1 - Math.cos((t * Math.PI) / 2))
    }
    const cove: Chart = (z, y, h) => [inner - s * (bend(y) + h * 0.8), F + y - h * 0.6, z]
    f.use('plaster')
    sheet(
      f,
      1,
      8,
      (u, v) => cove(near + (far - near) * u, g.cove + (g.lip - g.cove) * v, 0),
      () => V(-s, -0.6, 0),
      (_, v) => new T.Color(ochre).lerp(new T.Color(0x6d4a34), Math.max(0, v - 0.35)),
    )
    // Row of upright leaves up the cove.
    const leaves = Math.round(run / 0.2)
    for (let i = 0; i < leaves; i++) {
      const c = near - ((i + 0.5) * run) / leaves
      f.paint(0xc99060)
      const leaf = (k: number, y1: number): Point[] =>
        curve(8, (t) => {
          const a = Math.PI * t
          return [c + k * Math.cos(a), g.cove + 0.04 + (y1 - g.cove - 0.04) * Math.sin(a) ** 0.7]
        })
      stroke(f, cove, leaf(0.085, g.cove + 0.26), 0.02, 0.006)
      f.paint(0xb4a497)
      stroke(f, cove, leaf(0.042, g.cove + 0.18), 0.014, 0.006)
    }
    f.use('plaster', 0x8d5a3a)
    f.box(inner - s * 0.325, F + g.lip - 0.01, (near + far) / 2, 0.05, 0.05, run, 0.012)
    // Pale ground behind the lip, lit from above.
    f.use('plaster', 0xf2d9ae)
    level(f, inner, inner - s * 0.3, near, far, g.lip + 0.01, 1)
    // Whitewash over the cotton, seen by the daylight only.
    f.use('plaster', 0xe6e2d8)
    along(f, inner, near, far, g.lip, 7.6, -s)
  }
  for (const z of g.piers) for (const s of both) pier(f, s, z)
}

function bay(f: Form, s: number, k: number) {
  const g = gallery
  const from = k === 0 ? opening.back : g.piers[k - 1],
    to = g.piers[k],
    up = k === 0 ? 0 : g.step
  const inner = s * (g.aisle + 0.01),
    outer = s * g.half
  // Blue carpet, from the second bay on a low step.
  f.use('plaster', 0x566f96)
  level(f, inner, outer, from, to, up + 0.016, 1)
  if (up) {
    f.use('wood', 0x9a8064)
    f.box(s * (g.aisle + 0.02), F, (from + to) / 2, 0.08, up + 0.02, from - to, 0.01)
  }
  f.use('plaster', pale)
  if (s > 0) along(f, outer, from, to, 0, g.bay, -1)
  else {
    // Window wall round one tall opening.
    const c = bays.find((z) => z < from && z > to)!
    const [a, b] = [1.938 - F, 7.04 - F]
    along(f, outer, from, c + 0.9, 0, g.bay, 1)
    along(f, outer, c - 0.9, to, 0, g.bay, 1)
    along(f, outer, c + 0.9, c - 0.9, 0, a, 1)
    along(f, outer, c + 0.9, c - 0.9, b, g.bay, 1)
    for (const e of both)
      flat(
        f,
        [
          [outer, F + a, c + e * 0.9],
          [outer - 0.16, F + a, c + e * 0.9],
          [outer - 0.16, F + b, c + e * 0.9],
          [outer, F + b, c + e * 0.9],
        ],
        0,
        0,
        -e,
      )
    f.use('wood', chalk)
    f.box(outer + 0.02, F + a - 0.05, c, 0.14, 0.05, 1.9, 0.008)
  }
  // Partition behind the pier, with a rail and hung cloths towards the door.
  const back = to + 0.02
  f.use('plaster', pale)
  f.box((s * (g.aisle + 0.22 + g.half)) / 2, F, to - 0.04, g.half - g.aisle - 0.22, g.beam, 0.1)
  f.box(
    (s * (g.aisle + 0.12 + g.half)) / 2,
    F + g.beam,
    to - 0.04,
    g.half - g.aisle - 0.12,
    g.bay - g.beam,
    0.1,
  )
  f.box(
    (s * (g.aisle + 0.3 + g.half)) / 2,
    F + 2.5,
    back + 0.03,
    g.half - g.aisle - 0.3,
    0.06,
    0.05,
    0.006,
  )
  const at = (t: number) => s * (g.aisle + 0.3 + (g.half - g.aisle - 0.32) * t)
  const hang = (t0: number, t1: number, c: number) =>
    curtain(f, at(t0), at(t1), back, 1, 2.5, up + 0.04, cloths[c])
  const frame = (t: number, y: number, w: number, h: number) => {
    f.use('wood', 0x2b2724)
    f.box(at(t), F + y, back + 0.02, w, h, 0.03, 0.006)
    f.use('glass', 0x5b6460)
    f.box(at(t), F + y + 0.035, back + 0.03, w - 0.07, h - 0.07, 0.014)
  }
  const other = s > 0 ? 1 : 0
  if (k === 0) {
    hang(0, 0.11, 2 + other)
    hang(0.115, 0.25, 1 + other * 4)
    hang(0.26, 0.45, 0)
    if (other) hang(0.5, 0.72, 4)
    // Glass case with pale ware on a table (A47908).
    const x = s * 2.35,
      z = to + 1.15
    vitrine(f, x, z, 0.62, 0.42, 0.73, 0.8)
    f.use('pane', 0xc4cdc9)
    f.quad(
      [x - 0.3, F + 1.12, z + 0.2],
      [x + 0.3, F + 1.12, z + 0.2],
      [x + 0.3, F + 1.12, z - 0.2],
      [x - 0.3, F + 1.12, z - 0.2],
    )
    pot(f, x - 0.02, F + 1.13, z, 0.24, 0xe9e6dc, 0)
    pot(f, x + 0.02, F + 1.54, z, 0.21, 0xf0eee6, 0)
    for (let i = 0; i < 7; i++)
      pot(
        f,
        x - 0.24 + i * 0.08,
        F + 0.74,
        z + 0.08 * Math.sin(i * 5),
        0.08 + 0.025 * Math.sin(i * 3),
        [0x3e5046, 0x8a7a5c, 0x51607a, 0xb8ad98][i % 4],
        i % 3,
      )
  } else {
    if (k === 1) {
      hang(0, 0.12, 3 - other)
      frame(0.21, 1.3, 0.5, 0.58)
      frame(0.21, 0.98, 0.46, 0.28)
      frame(0.42, 1.15, 0.6, 0.74)
    } else if (k === 2) {
      hang(0, 0.075, 5 - other * 4)
      hang(0.08, 0.16, 4 - other * 4)
      frame(0.4, 1.3, 0.56, 0.72)
    } else {
      for (const [t, y] of [
        [0.1, 1.7],
        [0.25, 1.7],
        [0.1, 1.15],
        [0.25, 1.15],
        [0.5, 1.3],
      ])
        frame(t, y, 0.42, 0.52)
      if (other) hang(0, 0.12, 1)
    }
    // Low table case by the aisle.
    const x = s * (g.aisle + 0.95),
      z = (from + to) / 2 - 0.5
    f.at(0, up, 0, 0, () => {
      vitrine(f, x, z, 1.25, 0.6, 0.86, 0.24)
      f.use('weave', 0xa9a290)
      f.box(x, F + 0.862, z, 1.18, 0.012, 0.52)
      for (let i = 0; i < 9; i++) {
        const c = [0x7d3b34, 0x3f5a7c, 0xc2a45e, 0x5c7358, 0xd8cfbd][(i * 3 + k) % 5]
        if (i % 3) pot(f, x - 0.5 + i * 0.125, F + 0.874, z + 0.13 * Math.sin(i * 4), 0.09, c, i % 2)
        else {
          f.use('weave', c)
          f.box(x - 0.48 + i * 0.12, F + 0.874, z - 0.05, 0.13, 0.02, 0.19, 0.004)
        }
      }
    })
  }
}

// What stands in the hall of honour beside opening A in the plate.
function furnish(f: Form) {
  // Clipped tree in a black pot.
  const [x, z] = [2.62, -9.35]
  f.use('tile', 0x2a2a2c)
  f.lathe(
    x,
    z,
    [
      [F, 0.17],
      [F + 0.4, 0.23],
      [F + 0.45, 0.245],
      [F + 0.45, 0.21],
      [F + 0.38, 0],
    ],
    20,
  )
  f.use('wood', 0x4b3b2c)
  f.tube(
    [
      [x, F + 0.35, z],
      [x + 0.02, F + 1, z + 0.01],
      [x, F + 1.75, z],
    ],
    0.02,
    6,
  )
  f.ball(x, F + 2.02, z, 0.42, 1500, [0x2c3f27, 0x3b5230, 0x48603a, 0x57703f], 0.075, 0.95)
  // Tall case with four shelves, at the left of the plate. Its depth is inferred.
  const [cx, cz] = [-1.42, -7.9]
  f.use('wood', 0x4a4038)
  f.box(cx, F, cz, 1.5, 0.34, 0.62, 0.01)
  f.use('metal', 0x8d8a82)
  for (const a of both)
    for (const b of both) f.box(cx + a * 0.74, F + 0.34, cz + b * 0.3, 0.02, 1.86, 0.02)
  for (const b of both) f.box(cx, F + 2.19, cz + b * 0.3, 1.5, 0.02, 0.02)
  for (const a of both) f.box(cx + a * 0.74, F + 2.19, cz, 0.02, 0.02, 0.6)
  f.use('pane', 0xc4cdc9)
  f.box(cx, F + 0.34, cz, 1.47, 1.86, 0.59)
  for (let k = 1; k < 4; k++) {
    const y = F + 0.34 + k * 0.46
    f.quad(
      [cx - 0.73, y, cz + 0.28],
      [cx + 0.73, y, cz + 0.28],
      [cx + 0.73, y, cz - 0.28],
      [cx - 0.73, y, cz - 0.28],
    )
  }
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < 5; i++)
      pot(
        f,
        cx - 0.56 + i * 0.28 + 0.03 * Math.sin(i * 7 + k),
        F + 0.35 + k * 0.46,
        cz + 0.1 * Math.sin(i * 3 + k * 5),
        0.2 + 0.06 * Math.sin(i * 5 + k * 3),
        [0x5a5f5c, 0xc9c2b2, 0x8b5c3e, 0x3c5068, 0xa6a08f][(i + k * 2) % 5],
        (i + k) % 3,
      )
  // Dark hanging in a gilt line on the right of the wall.
  f.use('wood', 0xb79a63)
  f.box(3.75, F + 0.55, -10.18, 1.6, 3.4, 0.03, 0.004)
  f.use('plaster', lime)
  f.box(3.75, F + 0.57, -10.175, 1.56, 3.36, 0.03)
  f.use('wood', 0x1f2226)
  f.box(3.75, F + 1.15, -10.16, 1.16, 2.45, 0.05, 0.008)
  f.use('weave', 0x4b4a45)
  f.box(3.75, F + 1.23, -10.13, 1.0, 2.29, 0.01)
  // Frame of the carved arms of Elizabeth I over opening A.
  f.use('wood', 0x2a2422)
  f.box(0, F + 4.1, -10.165, 1.46, 1.04, 0.07, 0.012)
}

export function britishRooms() {
  const f = new Form(4790)
  honour(f)
  nave(f)
  for (const s of both) for (let k = 0; k < 4; k++) bay(f, s, k)
  furnish(f)
  return f
}

// The tent of printed cotton over the aisle. Daylight comes through it from the
// roof lights, so it takes its light on the upper side and casts no shade.
export function britishTent() {
  const f = new Form(4791)
  const g = gallery,
    near = opening.back,
    { far } = g
  const profile: [number, number][] = [
    [1.12, g.lip + 0.02],
    [0.8, 4.85],
    [0.18, 5.4],
    [0, g.apex],
  ]
  const up = [V(0, 1, 0), V(0, 1, 0), V(0, 1, 0)]
  const lit = (points: XYZ[]) => {
    const [a, b, c] = points.map((p) => V(...p))
    const down = b.clone().sub(a).cross(c.clone().sub(a)).y < 0
    const list = down ? points : [...points].reverse()
    for (let i = 2; i < list.length; i++) f.tri(list[0], list[i - 1], list[i], up)
  }
  const glow = (colour: number) => f.use('plaster', colour)
  for (const s of both)
    for (let k = 1; k < profile.length; k++) {
      const [[x0, y0], [x1, y1]] = [profile[k - 1], profile[k]]
      const long = Math.hypot(x1 - x0, y1 - y0)
      const [nx, ny] = [-(y1 - y0) / long, (x1 - x0) / long]
      // a runs up the slope in metres, h hangs below the cloth.
      const at = (a: number, z: number, h: number): XYZ => [
        s * (x0 + ((x1 - x0) * a) / long + (k > 0 ? 1 : 0) * nx * h * (ny < 0 ? 1 : -1)),
        F + y0 + ((y1 - y0) * a) / long + ny * h * (ny < 0 ? 1 : -1),
        z,
      ]
      glow(k === 1 ? 0xd6a468 : k === 2 ? 0xbd8452 : 0xc78e58)
      const steps = 8
      for (let i = 0; i < steps; i++) {
        const [z0, z1] = [near - ((near - far) * i) / steps, near - ((near - far) * (i + 1)) / steps]
        lit([at(0, z0, 0), at(long, z0, 0), at(long, z1, 0), at(0, z1, 0)])
      }
      // Lozenges within lozenges.
      const pitch = 0.62,
        n = Math.round((near - far) / pitch)
      const step = (near - far) / n
      for (let row = 0; row < 2; row++)
        for (let i = 0; i < n; i++) {
          const z = near - step * (i + (row ? 1 : 0.5)),
            a = long * (row ? 0.98 : 0.48)
          if (z < far + 0.1) continue
          const loz = (r: number, h: number) =>
            [
              [a - r * 0.62, z],
              [a, z - r],
              [a + r * 0.62, z],
              [a, z + r],
            ].map(([p, q]) => at(Math.min(long, Math.max(0, p)), q, h))
          glow(0x7f3c1a)
          lit(loz(0.105, 0.004))
          for (const r of [0.16, 0.215, 0.27]) {
            glow(0x86532c)
            const [o, q] = [loz(r + 0.012, 0.003), loz(r - 0.012, 0.003)]
            for (let e = 0; e < 4; e++) lit([o[e], o[(e + 1) % 4], q[(e + 1) % 4], q[e]])
          }
        }
    }
  // White blinds over the bays. The plate shows their walls as bright as the
  // nave, so they had daylight from above. The blinds are inferred.
  glow(0xd8d3c8)
  for (const s of both) {
    const [l, r] = [s * (g.aisle + 0.12), s * g.half]
    lit([
      [l, F + g.bay, near],
      [r, F + g.bay, near],
      [r, F + g.bay, far],
      [l, F + g.bay, far],
    ])
  }
  // Closed ends.
  for (const z of [near - 0.01, far + 0.01]) {
    glow(0xb98a55)
    const pts: XYZ[] = [
      ...profile.map(([x, y]): XYZ => [-x, F + y, z]),
      ...[...profile].reverse().map(([x, y]): XYZ => [x, F + y, z]),
    ]
    for (let i = 2; i < pts.length; i++) {
      const t = [pts[0], pts[i - 1], pts[i]] as XYZ[]
      const n = V(...t[1])
        .sub(V(...t[0]))
        .cross(V(...t[2]).sub(V(...t[0])))
      if (n.lengthSq() < 1e-9) continue
      if (n.z * (z > -20 ? -1 : 1) < 0) t.reverse()
      f.tri(t[0], t[1], t[2], up)
    }
  }
  return f
}
