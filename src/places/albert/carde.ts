import { Form, type XYZ } from '../cours/form.ts'
import { rect, wall, type P } from '../outer/alsace.ts'
import { clay, limed, ridged, roofing } from '../outer/berry.ts'
import { sash } from '../outer/bretagne.ts'
import { slates } from '../outer/slates.ts'
import { cardeHouse as house, lowerQuay } from './quay.ts'

// The house beside the transformer tower, on the lower quay, in the frame of plate IX. The
// plate CNAM-II-42 shows its tiled roof with a pale hip. Walls, openings, terrace and steps
// follow the plan. Their heights, the frames and the colours are inferred and kept plain.
const render = 0xcbc3b2
const cream = 0xd8d1c0
const wood = 0x6b5b48
const base = lowerQuay.floor
const ground = base + 0.5
const { l, r, far, wall: front, near } = house
const eave = 2.45
const ridge = 4.8
const over = 0.3

export function cardeHouse() {
  const f = new Form(137)
  const top = eave - 0.12
  const [b, t] = [ground + 0.95, ground + 2.5]
  // Each wall seen from outside, with its openings from the plan.
  const face = (
    x: number,
    z: number,
    bearing: number,
    from: number,
    to: number,
    windows: P[],
    doors: P[],
  ) =>
    f.at(x, 0, z, bearing, () => {
      const holes = [
        ...windows.map(([p, q]) => rect(p, b, q, t)),
        ...doors.map(([p, q]) => rect(p, ground, q, t + 0.05)),
      ]
      f.use('roughcast', render)
      wall(f, rect(from, ground - 0.02, to, top), 0, 0.24, holes)
      f.use('stone', 0xa79f8f)
      wall(f, rect(from - 0.03, base - 0.1, to + 0.03, ground), 0.03, 0.3)
      for (const [p, q] of windows) {
        f.use('stone', cream)
        f.box((p + q) / 2, b - 0.09, 0.0, q - p + 0.16, 0.09, 0.2, 0.01)
        sash(f, [p, b, q, t], -0.08, { lights: q - p > 0.75 ? 2 : 1, cols: 1, rows: 3, colour: wood })
      }
      for (const [p, q] of doors)
        sash(f, [p, ground, q, t + 0.05], -0.08, {
          lights: Math.max(2, Math.round((q - p) / 0.75)),
          cols: 1,
          rows: 4,
          colour: wood,
        })
    })
  // South, west, north, east.
  face(
    0,
    front,
    0,
    l,
    r,
    [
      [-42.2, -40.88],
      [-33.05, -31.7],
    ],
    [[-38.45, -35.6]],
  )
  face(
    l,
    0,
    90,
    far,
    front,
    [
      [30.3, 31.12],
      [34.62, 35.55],
    ],
    [],
  )
  face(
    0,
    far,
    180,
    -r,
    -l,
    [
      [33.8, 34.4],
      [38.5, 39.08],
      [40, 40.6],
    ],
    [[36.4, 37.8]],
  )
  face(
    r,
    0,
    -90,
    -front,
    -far,
    [
      [-35.3, -34.2],
      [-32.8, -32.2],
      [-30.8, -30],
    ],
    [],
  )
  terrace(f)
  roof(f)
  return f
}
function terrace(f: Form) {
  const [a, b] = [-43.1, -30.95]
  f.use('stone', 0xb8b1a1)
  f.box((a + b) / 2, base - 0.05, (front + near) / 2, b - a, ground - base + 0.05, near - front, 0.012)
  // Three steps at each end.
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const w = 0.27 * (3 - i)
      f.box(
        (s < 0 ? a : b) + (s * w) / 2,
        base - 0.05 + i * 0.125,
        (front + near) / 2,
        w,
        0.17,
        near - front - 0.5,
        0.01,
      )
    }
  const piers = [-42.95, -39.88, -38.5, -35.4, -34.35, -31.1]
  for (const x of piers) {
    f.use('roughcast', render)
    f.box(x, ground, near - 0.2, 0.34, eave - ground - 0.2, 0.34, 0.01)
    f.use('stone', cream)
    f.box(x, eave - 0.3, near - 0.2, 0.42, 0.09, 0.42, 0.01)
  }
  // Low walls between the piers, open in the middle.
  for (const [p, q] of [
    [0, 1],
    [1, 2],
    [3, 4],
    [4, 5],
  ]) {
    const w = piers[q] - piers[p]
    f.use('roughcast', render)
    f.box((piers[p] + piers[q]) / 2, ground, near - 0.2, w - 0.34, 0.72, 0.2)
    f.use('stone', cream)
    f.box((piers[p] + piers[q]) / 2, ground + 0.72, near - 0.2, w - 0.34, 0.07, 0.28, 0.01)
  }
  f.use('wood', wood)
  f.box((l + r) / 2, eave - 0.21, near - 0.2, r - l, 0.2, 0.22, 0.01)
  for (const x of [l + 0.1, r - 0.1])
    f.box(x, eave - 0.21, (front + near) / 2, 0.2, 0.2, near - front, 0.01)
}
function roof(f: Form) {
  const [L, R, F, N] = [l - over, r + over, far - over, near + over]
  const half = (N - F) / 2,
    m = (F + N) / 2
  const a: XYZ = [L, eave, F],
    b: XYZ = [R, eave, F],
    c: XYZ = [R, eave, N],
    d: XYZ = [L, eave, N],
    p: XYZ = [L + half, ridge, m],
    q: XYZ = [R - half, ridge, m]
  const tiles = { ...roofing, width: 0.2, gauge: 0.16, under: wood }
  slates(f, [d, c, q, p], tiles)
  slates(f, [b, a, p, q], tiles)
  slates(f, [a, d, p], tiles)
  slates(f, [c, b, q], tiles)
  for (const [g, h] of [
    [a, p],
    [d, p],
    [b, q],
    [c, q],
  ] as const)
    limed(f, g, h, 0.075)
  ridged(f, p, q)
  // Boards that close the eaves.
  f.use('wood', wood)
  const y = eave - 0.1
  f.quad([L, y, F], [R, y, F], [R, y, N], [L, y, N])
  for (const z of [F + 0.02, N - 0.02]) f.box((L + R) / 2, y, z, R - L, 0.11, 0.03)
  for (const x of [L + 0.02, R - 0.02]) f.box(x, y, m, 0.03, 0.11, N - F)
  // One chimney over the corner fireplace that the plan draws.
  f.use('stone', clay[1])
  f.box(-34.75, eave, 32, 0.5, 3, 0.5, 0.012)
  f.use('stone', cream)
  f.box(-34.75, eave + 3, 32, 0.62, 0.09, 0.62, 0.01)
}
