import { Form } from '../cours/form.ts'
import { courses } from './parkDeck.ts'
import { bridges, cut, roof, roofs } from './quayLinePlan.ts'

// The railway on the quay d'Orsay: see quayLinePlan.ts. The photograph from the air shows shapes and
// tones. Joints, sleepers, doors and the platform under the roofs are inferred and kept plain.
const pale = 0xc4bcad
const slate = 0x8e8b86
const stone = 0xa59c8b
const boards = 0x57534b
const rust = 0x5d4f43
const { l, r, river, street, floor } = cut
const { half, eaves, ridge, bay } = roof

export function quayLine() {
  const f = new Form(59)
  trench(f)
  for (const [a, b] of roofs) shelter(f, a, b)
  const gaps = [l, ...roofs.flat(), r]
  for (let i = 0; i < gaps.length; i += 2) forecourt(f, gaps[i], gaps[i + 1])
  for (const x of bridges) bridge(f, x)
  return f
}

function trench(f: Form) {
  // Ballast, two tracks, and the platform along the street side.
  f.use('roughcast', 0x6e675c)
  f.quad([l, floor, street], [r, floor, street], [r, floor, river], [l, floor, river])
  f.use('stone', stone, 0.8)
  f.box((l + r) / 2, floor, (street - 0.9) / 2, r - l, 0.95, street + 0.9)
  for (const z of [-3, -6.6]) {
    f.use('wood', rust, 0.8)
    for (let x = l + 0.5; x < r; x += 0.75) f.box(x, floor, z, 0.24, 0.07, 2.5)
    f.use('metal', 0x6a6259)
    for (const o of [-0.72, 0.72]) f.box((l + r) / 2, floor + 0.07, z + o, r - l, 0.14, 0.07)
  }
  // Coursed walls on both sides, with a parapet towards the river.
  const tone = { tone: stone, row: 0.45, dirt: 1.1 }
  courses(f, [l, river], [r, river], floor, 0.05, tone)
  f.at(0, 0, 0, 180, () => courses(f, [-r, -street], [-l, -street], floor, 0.05, tone))
  f.at(0, 0, 0, -90, () => courses(f, [-street, l], [-river, l], floor, 0.05, tone))
  f.at(0, 0, 0, 90, () => courses(f, [river, -r], [street, -r], floor, 0.05, tone))
  const stops = [l, ...[...bridges].sort((a, b) => a - b).flatMap((x) => [x - 3.4, x + 3.4]), r]
  for (let i = 0; i < stops.length; i += 2) {
    const [a, b] = [stops[i], stops[i + 1]]
    f.use('stone', pale, 0.94)
    f.box((a + b) / 2, 0, river - 0.2, b - a, 0.85, 0.36)
    f.box((a + b) / 2, 0.85, river - 0.2, b - a, 0.14, 0.5, 0.02)
  }
}

// One low roof in two slopes of slabs, open to the line, with plain walls on the street and the ends.
function shelter(f: Form, a: number, b: number) {
  const n = Math.round((b - a) / bay)
  const w = (b - a) / n
  const drop = (z: number) => ridge - ((ridge - eaves) * Math.abs(z)) / half
  for (let i = 0; i < n; i++) {
    const [p, q] = [a + i * w, a + (i + 1) * w]
    const slope = (z0: number, z1: number, tone: number) => {
      f.use('plaster', tone, f.vary(0.05))
      f.quad(
        [p + 0.03, drop(z0), z0],
        [q - 0.03, drop(z0), z0],
        [q - 0.03, drop(z1), z1],
        [p + 0.03, drop(z1), z1],
      )
    }
    slope(0, -half - 0.25, pale)
    slope(half + 0.25, 0, slate)
    // A roll covers each joint, and an iron post stands under it.
    f.use('zinc', 0x8d8a83)
    for (const z of [-half - 0.25, half + 0.25])
      f.bar([p, ridge + 0.02, 0], [p, drop(z) + 0.02, z], 0.12, 0.07)
    f.use('metal', 0x4d4a44)
    f.box(p + 0.1, floor + 0.95, -0.7, 0.16, ridge - floor - 1.1, 0.16)
    f.bar([p + 0.1, 0.9, -0.7], [p + 0.1, eaves - 0.12, -half], 0.1, 0.12)
  }
  f.use('wood', boards, 0.7)
  const under = (z0: number, z1: number) =>
    f.quad(
      [a, drop(z0) - 0.08, z0],
      [a, drop(z1) - 0.08, z1],
      [b, drop(z1) - 0.08, z1],
      [b, drop(z0) - 0.08, z0],
    )
  under(-half - 0.2, 0)
  under(0, half + 0.2)
  f.use('zinc', 0x85827b)
  f.box((a + b) / 2, ridge - 0.02, 0, b - a, 0.12, 0.3, 0.02)
  for (const z of [-half - 0.27, half + 0.27]) f.box((a + b) / 2, drop(z) - 0.14, z, b - a, 0.16, 0.1)
  // The wall towards the street, in the same bays.
  f.use('plaster', pale, 0.96)
  f.box((a + b) / 2, 0, half - 0.12, b - a, eaves, 0.24)
  for (let i = 0; i <= n; i++) f.box(a + i * w, 0, half + 0.04, 0.34, eaves - 0.08, 0.1, 0.01)
  f.use('stone', stone)
  f.box((a + b) / 2, 0, half + 0.03, b - a, 0.4, 0.12, 0.01)
  for (const [x, side] of [
    [a, -1],
    [b, 1],
  ] as const)
    f.at(x, 0, 0, side * -90, () => gable(f))
}
// An end wall with two openings, shut with boards.
function gable(f: Form) {
  const top = ridge + 0.55
  const holes = [-1, 1].map((s) => [
    [s * 1.75 - 0.95, 0.02],
    [s * 1.75 + 0.95, 0.02],
    [s * 1.75 + 0.95, 2.05],
    [s * 1.75 - 0.95, 2.05],
  ])
  f.use('plaster', pale, 1.05)
  f.slab(
    [
      [-half - 0.2, 0],
      [half + 0.2, 0],
      [half + 0.2, eaves + 0.35],
      [0, top],
      [-half - 0.2, eaves + 0.35],
    ],
    0,
    0.3,
    holes,
    true,
  )
  for (const s of [-1, 1]) {
    f.bar([0, top + 0.03, -0.15], [s * (half + 0.3), eaves + 0.36, -0.15], 0.12, 0.44)
    f.use('wood', boards)
    for (let i = 0; i < 10; i++)
      f.box(s * 1.75 - 0.855 + i * 0.19, 0.02, -0.22, 0.182, 2.03, 0.04, 0.004)
    f.use('plaster', pale, 1.05)
  }
}

// Between two roofs a paved court lies over the platform.
function forecourt(f: Form, a: number, b: number) {
  f.use('roughcast', 0xb9b09f)
  const edge = -0.9
  f.quad([a, 0.03, street], [b, 0.03, street], [b, 0.03, edge], [a, 0.03, edge])
  f.use('stone', stone)
  f.box((a + b) / 2, -0.6, edge + 0.02, b - a, 0.63, 0.3)
  fence(
    f,
    a,
    b,
    edge + 0.1,
    [...bridges].find((x) => x > a && x < b),
  )
}
function fence(f: Form, a: number, b: number, z: number, way?: number) {
  const parts =
    way === undefined
      ? [[a, b]]
      : [
          [a, way - 3.2],
          [way + 3.2, b],
        ]
  f.use('stone', pale)
  for (const [p, q] of parts) if (q - p > 0.3) f.box((p + q) / 2, 0.03, z, q - p, 0.95, 0.22, 0.015)
}
// Pale balustrades on both sides of a deck over the tracks.
function bridge(f: Form, x: number) {
  const [p, q] = [river - 1, -0.7]
  f.use('roughcast', 0xb9b09f)
  f.box(x, -0.55, (p + q) / 2, 6.6, 0.6, q - p)
  for (const s of [-1, 1]) {
    const at = x + s * 3.2
    f.use('stone', pale, 1.02)
    f.box(at, 0.05, (p + q) / 2, 0.34, 0.16, q - p)
    f.box(at, 0.88, (p + q) / 2, 0.36, 0.13, q - p, 0.015)
    const n = Math.round((q - p) / 0.42)
    for (let i = 0; i <= n; i++) f.box(at, 0.21, p + ((q - p) * i) / n, 0.18, 0.67, 0.18, 0.02)
  }
}
