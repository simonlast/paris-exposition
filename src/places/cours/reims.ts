import { lyonBoard, lyonFair } from '../../kit/signs/reims.ts'
import { shift } from '../../kit/signs/pen.ts'
import { Form, raised, type XYZ } from './form.ts'
import { provence } from './provencePlan.ts'

// The library of the city of Reims, a small temple of pale cement behind the
// well of the Provence house. Its front follows A45647S, A45646S and A45402.
// Sides and back are on no photograph. Here x = 0 is the middle of the front.
const { half, top, floor, deep, plinth, reach } = provence.library
const cement = 0xe7e2d7
const ochre = 0x9d876b
const jamb = 2.59,
  head = 5.66,
  porch = 1.9,
  stair = 2.7

function column(f: Form, x: number) {
  f.use('plaster', cement)
  f.lathe(
    x,
    -0.31,
    [
      [floor, 0.285],
      [floor + 1.6, 0.283],
      [head - 0.14, 0.262],
    ],
    28,
  )
  f.box(x, head - 0.14, -0.31, 0.66, 0.14, 0.6, 0.008)
}

// Ribbed panel between the courses and the frieze.
function ribs(f: Form, x0: number, x1: number, y0: number, y1: number, z: number) {
  const n = Math.max(3, Math.round((x1 - x0) / 0.125)),
    w = (x1 - x0) / n
  for (let i = 0; i < n; i++) {
    f.use('plaster', ochre, i % 2 ? 1.04 : 0.9)
    f.box(x0 + (i + 0.5) * w, y0, z + 0.014, w * 0.62, y1 - y0, 0.028, 0.006)
  }
}

function door(f: Form, z: number) {
  const w = 0.65,
    high = 4.76,
    transom = 3.72
  f.use('plaster', 0x24231f)
  f.box(0, floor, z - 0.12, 2 * w, high - floor, 0.04)
  // Dark frame of iron around the leaves and the light over them.
  f.use('metal', 0x35332f)
  for (const s of [-1, 1]) f.box(s * (w - 0.06), floor, z, 0.12, high - floor, 0.16, 0.01)
  f.box(0, high - 0.12, z, 2 * w, 0.12, 0.16, 0.01)
  f.box(0, transom, z, 2 * w, 0.14, 0.17, 0.012)
  for (const s of [-1, 1]) {
    f.use('metal', 0x35332f)
    const c = s * 0.27
    for (const e of [-1, 1])
      f.box(c + e * 0.225, floor + 0.02, z - 0.02, 0.07, transom - floor - 0.02, 0.06)
    f.box(c, floor + 0.02, z - 0.02, 0.5, 0.42, 0.05, 0.01)
    f.box(c, transom - 0.12, z - 0.02, 0.5, 0.12, 0.06)
    // Wrought circles, one over another, between upright stems.
    f.use('metal', 0x8b8a83)
    for (const e of [-1, 0, 1]) f.bar([c + e * 0.13, 1.14, z], [c + e * 0.13, 3.6, z], 0.014)
    for (let k = 0; k < 6; k++) {
      const y = 1.36 + 0.41 * k
      for (const r of [0.125, 0.06]) {
        const ring: XYZ[] = []
        for (let i = 0; i <= 18; i++) {
          const a = (i * Math.PI) / 9
          ring.push([c + r * Math.cos(a), y + r * Math.sin(a), z + 0.008])
        }
        f.tube(ring, 0.008, 4)
      }
      f.bar([c - 0.18, y + 0.205, z], [c + 0.18, y + 0.205, z], 0.014)
    }
  }
}

// Yellow board of the Lyon fair on a low wall between the library and the lamp
// post, under a white coping (A45402). The back of the wall is on no photograph.
function lyon(f: Form) {
  const { left, width, height, foot, z } = lyonBoard
  const middle = left + width / 2
  f.use('plaster', 0x8f897c)
  f.box(middle, -0.3, z - 0.09, width, foot + height + 0.3, 0.14)
  f.use('plaster', cement)
  f.box(middle, foot + height, z - 0.07, width + 0.12, 0.08, 0.26, 0.012)
  f.use('wood', 0x4c4a48)
  f.box(middle, foot, z - 0.01, width, height, 0.03, 0.004)
  f.use('plaster', 0xb79f58)
  f.box(middle, foot + 0.018, z + 0.002, width - 0.036, height - 0.036, 0.012)
  f.use('plaster', 0x25262c)
  raised(f, shift(lyonFair(), left, foot), z + 0.0095, z + 0.0095)
}

export function reimsLibrary() {
  const f = new Form(1926)
  lyon(f)
  f.use('plaster', cement)
  // Two broad piers, the lintel between them and the closed room behind.
  // The front is one smooth face without joints.
  const frame = [
    [-half, floor],
    [-jamb, floor],
    [-jamb, head],
    [jamb, head],
    [jamb, floor],
    [half, floor],
    [half, top],
    [-half, top],
  ]
  f.slab(frame, -deep, deep)
  f.box(0, floor, -(porch + 0.35 + deep) / 2, 2 * jamb, top - floor, deep - porch - 0.35)
  f.use('zinc', 0x8d9294)
  f.box(0, top - 0.01, -deep / 2, 2 * half - 0.5, 0.03, deep - 0.5)
  for (const x of [-1.415, 1.415]) column(f, x)

  // The painted wall of the porch: courses, ribbed panels and a banded frieze.
  const z = -porch
  f.use('plaster', ochre)
  const openings: [number, number][] = [
    [-2.17, -1.51],
    [1.51, 2.17],
  ]
  const wall: [number, number][] = [
    [-jamb, -2.17],
    [-1.51, -0.65],
    [0.65, 1.51],
    [2.17, jamb],
  ]
  const course = 0.42
  for (const [a, b] of wall) {
    for (let y = floor, i = 0; y < 3.6 - 0.05; y += course, i++) {
      const high = Math.min(course, 3.6 - y)
      f.use('plaster', ochre, f.vary(0.05))
      f.box((a + b) / 2, y, z - 0.17, b - a, high - 0.022, 0.34, 0.008)
    }
    f.use('plaster', 0x7d6347)
    f.box((a + b) / 2, floor, z - 0.19, b - a, 4.8 - floor, 0.32)
    ribs(f, a + 0.02, b - 0.02, 3.62, 4.76, z - 0.03)
  }
  for (const [a, b] of openings) {
    const c = (a + b) / 2
    f.use('plaster', ochre)
    f.box(c, floor, z - 0.17, b - a, 1.92 - floor, 0.34, 0.008)
    f.use('plaster', 0x1c1d1c)
    f.box(c, 1.92, z - 0.3, b - a, 2.86, 0.1)
    f.use('pane', 0x23282a)
    f.quad([a, 1.92, z - 0.2], [b, 1.92, z - 0.2], [b, 4.76, z - 0.2], [a, 4.76, z - 0.2])
    f.use('metal', 0x35332f)
    for (const x of [a + 0.02, c, b - 0.02]) f.box(x, 1.92, z - 0.17, 0.035, 2.84, 0.04)
    for (const y of [1.92, 2.85, 3.78, 4.72]) f.box(c, y, z - 0.17, b - a, 0.035, 0.04)
  }
  ;[
    [4.76, 0.1, 0.05, 0.92],
    [4.86, 0.2, 0.0, 1.06],
    [5.06, 0.06, 0.06, 0.8],
    [5.12, 0.24, 0.01, 1],
    [5.36, 0.08, 0.09, 0.84],
    [5.44, 0.26, 0.04, 1.02],
  ].forEach(([y, high, out, tone]) => {
    f.use('plaster', ochre, tone)
    f.box(0, y, z - 0.17 + out / 2, 2 * jamb, high, 0.34 + out, 0.006)
  })
  // A rosette over the door.
  f.use('plaster', ochre, 1.1)
  f.at(
    0,
    5.24,
    z + 0.02,
    0,
    () => {
      f.lathe(
        0,
        0,
        [
          [-0.02, 0.17],
          [0.012, 0.17],
          [0.02, 0.12],
          [0.03, 0.07],
          [0.032, 0],
        ],
        20,
        0.08,
        8,
      )
    },
    90,
  )
  door(f, z - 0.08)
  f.use('plaster', cement, 0.94)
  f.box(0, head + 0.001, -porch / 2 - 0.3, 2 * jamb, 0.05, porch - 0.6)

  // Two framed notices on the piers.
  for (const s of [-1, 1]) {
    f.use('plaster', 0xd9d6cc)
    f.box(s * 3.27, 1.98, 0.01, 0.44, 0.8, 0.02)
    f.use('metal', 0x8e9390)
    for (const e of [-1, 1]) {
      f.box(s * 3.27 + e * 0.23, 1.96, 0.015, 0.02, 0.84, 0.03)
      f.box(s * 3.27, 2.36 + e * 0.41 - 0.01, 0.015, 0.48, 0.02, 0.03)
    }
  }

  // Plinth, cheeks and six steps.
  f.use('stone', 0xd8d2c5)
  f.box(0, -0.1, -(deep - 0.1) / 2 + 0.05, 2 * half + 0.1, floor + 0.1, deep, 0.01)
  for (const s of [-1, 1])
    f.box((s * (plinth + stair)) / 2, -0.1, reach / 2, plinth - stair, floor + 0.1, reach, 0.015)
  const n = 6,
    rise = floor / n,
    tread = reach / n
  for (let i = 0; i < n - 1; i++) {
    f.use('stone', 0xcfc8ba, f.vary(0.04))
    const high = rise * (n - 1 - i)
    f.box(0, high - rise, ((i + 1) * tread) / 2 + 0.02, 2 * stair, rise, (i + 1) * tread + 0.02, 0.012)
  }
  f.use('stone', 0xc4beb1)
  f.box(0, floor - 0.02, -porch / 2, 2 * jamb, 0.03, porch)
  return f
}
