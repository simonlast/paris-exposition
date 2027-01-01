import { Shape } from 'three'
import { Finish, type Mass } from './mass.ts'
import { balusters, boss, eggs, face, husks, laurel, shield, stamp } from './carved.ts'
import { antinOpen, antinSide, stack, stairTower } from './antin.ts'
import { vase } from './orders.ts'
import {
  antinEnd,
  arc,
  curved,
  front as frontX,
  cx,
  middle,
  outline,
  porchEdge,
  recess,
  type Point,
} from './palaisPlan.ts'
import { corner as hollowAt, hollows, wingFoot } from './palaisColumns.ts'

// Fronts of the Grand Palais towards the avenue, the river and the
// Champs-Élysées. Plan and heights from IGN LiDAR HD (3 March 2023), openings
// and order from A73794X, A46137S, A47920 and A-144_0025.

export type { Point }
export { arc, middle, outline, porchEdge }
export type Profile = [out: number, y: number][]

// Twenty-five years of coal smoke. In A46137S the sunlit stone has a third of the light of the
// gate's plaster, in A47920 a quarter, and it is brown: twice as much red as blue.
export const stone = 0x8c8371,
  pale = 0x988f7c,
  shade = 0x827a69,
  shaded = 0x746d5e,
  zinc = 0x555650

// The avenue lies 1.6 m below the deck of the bridge and is drawn level with
// it. Fronts rise with the street, and the lift is gone at the ridge, which is
// seen from the river.
export const lift = (y: number) => y + 1.6 * Math.min(1, Math.max(0, (38 - y) / 15))

// Under a ceiling the back wall sees little of the sky, at its foot more.
const step = (a: number, b: number, t: number) => Math.min(1, Math.max(0, (t - a) / (b - a)))
export const underRoof =
  (front: number, wall: number, top: number, ground: number, from: number, to: number) =>
  (x: number, y: number, z: number) => {
    const d = Math.abs(z - middle)
    if (d < from || d > to || y > top + 0.8) return 1
    return 1 - step(front, wall, x) * (0.42 + 0.33 * step(ground, top, y))
  }

// Sweep a moulding round a closed line, mitred at every corner. The line has
// the building on its left, and `out` counts towards the street.
export function sweep(
  m: Mass,
  line: Point[],
  profile: Profile,
  color: number,
  finish = Finish.stone,
  keep: (i: number) => boolean = () => true,
) {
  const n = line.length
  const across = line.map(([x, z], i) => {
    const [u, v] = line[(i + 1) % n],
      d = Math.hypot(u - x, v - z)
    return [-(v - z) / d, (u - x) / d]
  })
  const at = (i: number, [out, y]: [number, number]): [number, number, number] => {
    const a = across.at(i - 1)!,
      b = across[i],
      k = out / (1 + a[0] * b[0] + a[1] * b[1])
    return [line[i][0] + (a[0] + b[0]) * k, y, line[i][1] + (a[1] + b[1]) * k]
  }
  let along = 0
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const length = Math.hypot(line[j][0] - line[i][0], line[j][1] - line[i][1])
    if (keep(i))
      for (let k = 1; k < profile.length; k++)
        m.quad(
          at(i, profile[k - 1]),
          at(j, profile[k - 1]),
          at(j, profile[k]),
          at(i, profile[k]),
          color,
          finish,
          along,
          profile[k - 1][1],
        )
    along += length
  }
}

export const top = 17.85,
  coping = 20.4,
  attic = 22.3
export const plinth: Profile = [
  [0.6, -0.8],
  [0.6, 2.7],
  [0.45, 2.95],
  [0.45, 3.15],
  [-0.1, 3.2],
]
const lid: Profile = [
  [0.57, 0.25],
  [-3, 0.25],
  [-3, 0.32],
  [0.57, 0.32],
]
export const wall: Profile = [
  [0, 3.15],
  [0, 14.4],
]
const architrave: Profile = [
  [-1.3, 14.3],
  [0, 14.3],
  [0, 14.8],
  [0.07, 14.82],
  [0.07, 15.3],
  [0.22, 15.45],
  [0.22, 15.55],
  [0, 15.6],
  [0, 16.45],
  [0.22, 16.58],
  [0.22, 16.68],
]
const cornice: Profile = [
  [0.22, 16.68],
  [0.3, 17.02],
  [1.25, 17.08],
  [1.28, 17.38],
  [1.42, 17.5],
  [1.5, 17.7],
  [1.5, top],
  [0.12, 18.02],
  [0.12, 18.4],
  [0, 18.45],
  [-0.5, 18.45],
]
const rail: Profile = [
  [-0.55, 20.05],
  [0.06, 20.05],
  [0.16, 20.15],
  [0.16, 20.3],
  [0.08, coping],
  [-0.62, coping],
  [-0.62, 20.05],
]

// Entablature, cornice brackets and the hand rail along a whole outline.
export function crown(m: Mass, line: Point[], keep?: (i: number) => boolean, railed = true) {
  sweep(m, line, architrave, pale, Finish.stone, keep)
  sweep(m, line, cornice, pale, Finish.stone, keep)
  if (railed) sweep(m, line, rail, pale, Finish.stone, keep)
  each(m, line, keep, (length) => {
    const count = Math.max(1, Math.round(length / 0.78))
    for (let i = 0; i < count; i++)
      m.box(((i + 0.5) * length) / count - length / 2, 16.7, 0.66, 0.3, 0.34, 0.9, stone)
  })
}

// Draw something on each side, x along the front and z outward.
export function each(
  m: Mass,
  line: Point[],
  keep: ((i: number) => boolean) | undefined,
  draw: (length: number, i: number) => void,
) {
  line.forEach(([x, z], i) => {
    if (keep && !keep(i)) return
    const [u, v] = line[(i + 1) % line.length]
    m.at((x + u) / 2, 0, (z + v) / 2, (Math.atan2(v - z, u - x) * 180) / Math.PI, () =>
      draw(Math.hypot(u - x, v - z), i),
    )
  })
}

const low = 18.45,
  high = 20.05
// The parapet between two posts: pierced by balusters, or shut by a panel
// with a sunk frame and a boss hung on its lower edge.
export function pierced(m: Mass, x: number, wide: number) {
  const count = Math.round(wide / 0.27)
  for (let i = 0; i < count; i++)
    m.turned(
      x + ((i + 0.5) / count - 0.5) * wide,
      -0.25,
      [
        [0.1, low],
        [0.055, low + 0.16],
        [0.105, low + 0.5],
        [0.05, low + 1.2],
        [0.095, high],
      ],
      5,
      pale,
    )
}
function framed(m: Mass, x: number, y: number, z: number, wide: number, tall: number) {
  const t = 0.09
  m.box(x, y, z, wide, t, 0.1, pale)
  m.box(x, y + tall - t, z, wide, t, 0.1, pale)
  for (const s of [-1, 1]) m.box(x + (s * (wide - t)) / 2, y, z, t, tall, 0.1, pale)
}
export function shut(m: Mass, x: number, wide: number, boss = true) {
  m.box(x, low, -0.27, wide, high - low, 0.5, stone)
  framed(m, x, low + 0.35, -0.02, wide - 0.5, 0.95)
  if (!boss) return
  m.turned(
    x,
    0,
    [
      [0.02, low - 0.05],
      [0.16, low + 0.1],
      [0.1, low + 0.24],
      [0.25, low + 0.5],
      [0.28, low + 0.8],
      [0.12, low + 1],
    ],
    8,
    pale,
  )
  for (const s of [-1, 1]) m.box(x + s * 0.32, low + 0.62, 0.02, 0.36, 0.34, 0.2, pale)
}
export const post = (m: Mass, x: number, wide = 1.15) =>
  m.box(x, low, -0.24, wide, high - low, 0.62, pale)

// Tall arched window below, a framed square one above (A73794X).
const glass = 0x2a2f33
function bay(m: Mass, x: number, wide: number) {
  const r = Math.min(1.1, wide * 0.3)
  const opening = (grow: number, y: number) => {
    const s = new Shape()
    s.moveTo(-r - grow, y)
    s.lineTo(r + grow, y)
    s.lineTo(r + grow, 7.4)
    s.absarc(0, 7.4, r + grow, 0, Math.PI, false)
    s.closePath()
    return s
  }
  const surround = opening(0.28, 3.4)
  surround.holes.push(opening(0, 3.6))
  m.at(x, 0, 0, 0, () => {
    m.slab(surround, 0.08, 0.3, pale)
    m.slab(opening(0, 3.6), 0.02, 0.06, glass, Finish.window)
    m.box(0, 8.35, 0.2, 0.42, 0.8, 0.42, pale)
    m.box(0, 9.3, 0.18, 2 * r + 1, 0.3, 0.5, pale)
    m.box(0, 9.95, 0.03, 1.7 * r, 2.7, 0.08, glass, Finish.window)
    for (const s of [-1, 1]) m.box(s * r, 9.6, 0.1, 0.3, 3.35, 0.28, pale)
    m.box(0, 12.65, 0.12, 2 * r + 0.7, 0.35, 0.4, pale)
  })
}
function pilaster(m: Mass, x: number, wide = 0.95) {
  m.box(x, 3.2, 0.08, wide + 0.3, 0.6, 0.36, pale)
  m.box(x, 3.8, 0.06, wide, 9.5, 0.26, stone)
  m.box(x, 13.1, 0.12, wide + 0.25, 1.15, 0.4, pale)
}

const atPorch = (i: number) => i === 1
const firstAntin = outline.indexOf(antinEnd[0])
const atWing = (i: number) => i === 0 || i === 2
const urns = [90.2, 86.2, 74.1, 70.2, 58.2, 54.2, 42.3, 38.3]

// Columns four metres apart before a deep gallery (plates 52 and 53). Tall
// arched windows stand in threes. Between the threes the wall is shut, with a
// carved oval over a blind arch, and a pair of urns above on the parapet.
const blind = [3, 7, 11],
  carvedEnds = [0, 12],
  seated = [0, 4, 8, 12]
const floor = 2.95,
  behind = -4.7
function wing(m: Mass, i: number) {
  const side = i === 0 ? 1 : -1
  const from = middle + side * 94.4,
    to = middle + side * porchEdge,
    half = Math.abs(from - to) / 2
  // Walking north along the avenue, x runs north in the local frame. Columns
  // are counted from the porch.
  const local = (d: number) => side * (94.4 - half - d)
  const at = (k: number) => local(90.2 - 3.992 * (13 - k))
  m.box(0, floor, behind - 0.5, 2 * half, 12.4, 1, shaded)
  m.box(0, 14.2, -3, 2 * half, 0.4, 4, shaded)
  m.box(0, floor - 0.4, -2.4, 2 * half, 0.4, 5, stone)
  for (const s of [-1, 1]) m.box(s * (half - 0.15), 3.1, -2.36, 0.3, 11.3, 4.7, stone)
  // Mouldings of the back wall, and the long mosaic between them.
  for (const [y, high, out] of [
    [9.55, 0.2, 0.22],
    [10.45, 0.16, 0.16],
    [13.35, 0.2, 0.24],
    [13.55, 0.3, 0.42],
  ])
    m.box(0, y, behind + out / 2, 2 * half, high, out, stone)
  for (let k = 0; k < 14; k++) {
    const x = at(k)
    post(m, x)
    // Pedestal, and the beam that ties the column to the wall.
    m.box(x, floor, -0.62, 1.56, wingFoot - floor - 0.14, 1.56, stone)
    m.box(x, wingFoot - 0.16, -0.62, 1.7, 0.17, 1.7, pale)
    m.box(x, 13.9, -2.7, 0.9, 0.4, 4, stone)
    m.box(x, floor, behind + 0.08, 0.8, 6.6, 0.16, stone)
    if (k === 13) break
    const y = (x + at(k + 1)) / 2,
      free = 3.992 - 1.6
    balusters(m, y, floor + 0.12, -0.42, free, 0.66)
    m.box(y, floor, -0.42, free, 0.12, 0.5, pale)
    m.box(y, floor + 0.78, -0.42, free, 0.2, 0.52, pale)
    m.at(y, 0, 0, 0, () => {
      if (carvedEnds.includes(k)) stamp(m, 'gallery end', galleryEnd)
      else if (blind.includes(k)) stamp(m, 'gallery blind', galleryBlind)
      else stamp(m, 'gallery window', galleryWindow)
      if (seated.includes(k)) stamp(m, 'seat', seat)
      else stamp(m, 'cellar', cellar)
    })
    if (blind.includes(k)) shut(m, y, 2.84)
    else pierced(m, y, 2.84)
  }
  for (const d of urns) vase(m, local(d), coping, -0.24, 1, stone, pale)
  // The short ends of the parapet.
  for (const [a, b] of [
    [94.4, 90.8],
    [37.7, porchEdge],
  ])
    shut(m, local((a + b) / 2), Math.abs(a - b), false)
}
const archway = (r: number, y0: number, y: number) => {
  const s = new Shape()
  s.moveTo(-r, y0)
  s.lineTo(r, y0)
  s.lineTo(r, y)
  s.absarc(0, y, r, 0, Math.PI, false)
  s.closePath()
  return s
}
const ground = 0x918e84
function galleryWindow(m: Mass) {
  const ring = archway(1.42, floor, 7.75)
  ring.holes.push(archway(1.15, floor + 0.01, 7.75))
  m.at(0, 0, behind, 0, () => {
    m.slab(ring, 0.08, 0.3, stone, Finish.stone, 14)
    m.slab(archway(1.15, floor, 7.75), 0.02, 0.05, glass, Finish.window, 14)
    m.box(0, 7.62, 0.08, 2.3, 0.16, 0.14, stone)
    for (const x of [-0.4, 0.4]) m.box(x, floor, 0.08, 0.1, 4.7, 0.12, stone)
    m.box(0, 8.75, 0.22, 0.42, 0.8, 0.36, pale)
    boss(m, 0, 9.2, 0.38, 0.34, 0.5, 0.12)
    m.box(0, 10.6, 0.03, 3.9, 2.75, 0.06, ground)
  })
}
function galleryBlind(m: Mass) {
  const ring = archway(1.16, floor, 7.2)
  ring.holes.push(archway(0.95, floor + 0.01, 7.2))
  m.at(0, 0, behind, 0, () => {
    m.slab(ring, 0.08, 0.24, stone, Finish.stone, 14)
    m.slab(archway(0.95, floor, 7.2), 0.02, 0.05, 0x918e84, Finish.stone, 14)
    cartouche(m)
  })
}
// Oval among straps and scrolls, with a carved tail below.
function cartouche(m: Mass) {
  m.at(0, 11.95, 0, 0, () => {
    shield(m, 0, 0, 0.05, 1.7, 2.3)
    face(m, 0, 1.25, 0.2, 0.6)
    for (const s of [-1, 1]) {
      for (const [x, y, w, h, a] of [
        [1.15, 0.9, 0.5, 0.75, 0.7],
        [1.35, 0.2, 0.36, 0.9, 0.1],
        [1.25, -0.65, 0.42, 0.85, -0.5],
        [0.75, -1.35, 0.42, 0.9, -1],
        [0.4, -1.95, 0.4, 0.8, 0.5],
      ])
        boss(m, s * x, y, 0.04, w, h, 0.26, stone, s * a)
      husks(m, s * 1.62, 1, 0.05, 2.2, 0.3)
    }
    shield(m, 0, -2.75, 0.1, 0.9, 0.8)
    husks(m, 0, -1.4, 0.14, 0.9, 0.36)
  })
}
// The first and last bays: a doorway below a table hung with garlands.
function galleryEnd(m: Mass) {
  m.at(0, 0, behind, 0, () => {
    m.box(0, floor, 0.02, 1.9, 4.3, 0.05, 0x2b2a27)
    for (const s of [-1, 1]) m.box(s * 1.1, floor, 0.12, 0.3, 4.3, 0.24, stone)
    m.box(0, floor + 4.3, 0.12, 2.5, 0.34, 0.24, stone)
    m.box(0, floor + 4.8, 0.24, 2.9, 0.22, 0.48, pale)
    m.at(0, 11.5, 0, 0, () => {
      shield(m, 0, 0.3, 0.06, 1.5, 2)
      face(m, 0, 1.4, 0.2, 0.6)
      for (const s of [-1, 1]) {
        husks(m, s * 1.5, 1.4, 0.05, 3.6, 0.36)
        boss(m, s * 1, -0.9, 0.05, 0.5, 0.9, 0.24, stone, s * 0.8)
        boss(m, s * 1, 1.2, 0.05, 0.45, 0.8, 0.24, stone, s * -0.7)
      }
    })
  })
}
// A barred cellar window in the foot of the wall.
function cellar(m: Mass) {
  m.box(0, 0.75, 0.62, 1.1, 1.35, 0.06, 0x25282a)
  for (const s of [-1, 1]) m.box(s * 0.66, 0.6, 0.68, 0.2, 1.65, 0.18, pale)
  m.box(0, 2.1, 0.68, 1.5, 0.18, 0.2, pale)
  for (let i = -3; i <= 3; i++) m.box(i * 0.15, 0.75, 0.68, 0.035, 1.35, 0.035, 0x1f2122, Finish.iron)
}
// The stand of a seated figure, brought forward from the foot of the wall.
function seat(m: Mass) {
  // It reaches back into the wall, which draws in above the foot. A gap there let the light through.
  const block = (y: number, wide: number, high: number, front: number, paint: number) =>
    m.box(0, y, front / 2 - 0.3, wide, high, front + 0.6, paint)
  block(-0.6, 2.7, 1.1, 1.85, stone)
  block(0.5, 2.3, 2.1, 1.7, stone)
  block(2.6, 2.7, 0.2, 1.9, pale)
  block(2.8, 2.4, 0.5, 1.75, pale)
  laurel(m, 0, 2.88, 1.75, 2.2, 0.34)
  for (const s of [-1, 1]) {
    // The chains hang from a small knob under the cornice.
    boss(m, s * 0.9, 2.42, 1.7, 0.13, 0.13, 0.09)
    husks(m, s * 0.9, 2.42, 1.7, 1.3, 0.24, true)
  }
}

// The river end (print PH1985:0164 and A73794X, details after plate 89 of 1900, which shows the same
// order on the hall behind): between two columns a tall arched window, a shelf on brackets, a small
// window in a frame hung with leaves, a balustrade below, and a barred pair of cellar windows.
const pedestal = (m: Mass, x: number, z: number) => {
  m.box(x, 3.1, z, 1.5, 0.7, 1.4, stone)
  m.box(x, 3.79, z, 1.62, 0.165, 1.52, pale)
}
const rect = (x: number, y: number, w: number, h: number) => {
  const s = new Shape()
  s.moveTo(x - w / 2, y)
  s.lineTo(x + w / 2, y)
  s.lineTo(x + w / 2, y + h)
  s.lineTo(x - w / 2, y + h)
  s.closePath()
  return s
}
const sash = 0x8f8b80
function riverWindow(m: Mass) {
  const r = 0.98,
    foot = 3.2,
    turn = 7.75
  // The wall itself, with its two openings cut through.
  const wide = 2.9
  const face = rect(0, foot, wide, 11.2)
  face.holes.push(archway(r, foot + 0.01, turn), rect(0, 10.95, 1.3, 2.15))
  m.slab(face, -0.21, 0.42, stone, Finish.stone, 18)
  m.box(0, foot, -0.5, wide, 11.2, 0.16, 0x1d1f20, Finish.lead)
  const mould = (grow: number, z: number, deep: number) => {
    const s = archway(r + grow, foot, turn)
    s.holes.push(archway(r + grow - 0.13, foot + 0.01, turn))
    m.slab(s, z, deep, pale, Finish.stone, 18)
  }
  mould(0.13, 0.02, 0.12)
  mould(0.27, 0.05, 0.16)
  mould(0.36, 0.03, 0.06)
  m.slab(archway(r, foot, turn), -0.33, 0.04, glass, Finish.window, 18)
  // Glazing bars: a heavy transom at the spring of the arch, two uprights, panes of equal height.
  m.box(0, turn - 0.12, -0.27, 2 * r, 0.24, 0.12, sash)
  for (const x of [-0.36, 0.36]) {
    m.box(x, foot, -0.28, 0.09, turn - foot, 0.1, sash)
    m.box(x, turn, -0.28, 0.07, Math.sqrt(r * r - x * x), 0.08, sash)
  }
  for (const s of [-1, 1]) m.box(s * (r - 0.05), foot, -0.28, 0.1, turn - foot, 0.1, sash)
  for (let i = 1; i < 4; i++) m.box(0, foot + (i * (turn - foot)) / 4, -0.29, 2 * r, 0.05, 0.06, sash)
  const rim = archway(r, turn, turn + 0.001)
  rim.holes.push(archway(r - 0.1, turn + 0.002, turn + 0.003))
  m.slab(rim, -0.28, 0.1, sash, Finish.stone, 18)
  // Keystone with a rolled head, and the shelf on its brackets.
  m.box(0, 8.62, 0.12, 0.42, 0.75, 0.34, pale)
  boss(m, 0, 9.35, 0.26, 0.5, 0.3, 0.16)
  boss(m, 0, 8.95, 0.28, 0.26, 0.6, 0.1)
  m.box(0, 9.62, 0.2, 2.62, 0.13, 0.42, pale)
  m.box(0, 9.52, 0.12, 2.46, 0.1, 0.26, pale)
  for (const s of [-1, 1]) {
    m.box(s * 1.08, 9.12, 0.1, 0.2, 0.4, 0.24, pale)
    boss(m, s * 1.08, 9.08, 0.14, 0.18, 0.16, 0.1)
    // A rosette on the panel between shelf and window.
    m.box(s * 1.02, 9.86, 0.05, 0.42, 0.62, 0.1, pale)
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * 2 * Math.PI
      boss(
        m,
        s * 1.02 + Math.cos(a) * 0.09,
        10.17 + Math.sin(a) * 0.09,
        0.1,
        0.11,
        0.14,
        0.06,
        pale,
        a - 1.57,
      )
    }
  }
  framed(m, 0, 9.88, 0.02, 1.5, 0.58)
  // The small window in its double frame.
  m.box(0, 10.5, 0.14, 2.06, 0.16, 0.34, pale)
  for (const [grow, z, deep] of [
    [0.16, 0.04, 0.14],
    [0.32, 0.07, 0.2],
  ]) {
    const s = rect(0, 10.95 - grow, 1.3 + 2 * grow, 2.15 + 2 * grow)
    s.holes.push(rect(0, 10.95 - grow + 0.15, 1.3 + 2 * grow - 0.3, 2.15 + 2 * grow - 0.3))
    m.slab(s, z, deep, pale)
  }
  m.box(0, 10.95, -0.33, 1.3, 2.15, 0.04, glass, Finish.window)
  m.box(0, 10.95, -0.28, 0.09, 2.15, 0.1, sash)
  for (const s of [-1, 1]) m.box(s * 0.61, 10.95, -0.28, 0.08, 2.15, 0.1, sash)
  for (const y of [10.95, 11.63, 12.35, 13.02]) m.box(0, y, -0.29, 1.3, 0.07, 0.08, sash)
  // Leaves hung down both sides, and a garland over the top.
  for (const s of [-1, 1]) {
    husks(m, s * 1.17, 13.35, 0.02, 2.5, 0.22)
    for (let i = 0; i < 13; i++) {
      const t = (i + 0.5) / 13
      boss(
        m,
        s * (0.18 + 0.9 * t),
        13.8 - 0.2 * Math.sin(Math.PI * t) + (i % 2 ? 0.05 : -0.05),
        0.1,
        0.1,
        0.24,
        0.1,
        pale,
        s * (i % 2 ? 0.7 : 2.3),
      )
    }
  }
  boss(m, 0, 13.85, 0.14, 0.42, 0.34, 0.2)
}
// Two barred windows with a stout post between them, in the foot of the wall.
function cellarPair(m: Mass) {
  m.box(0, 0.55, 0.61, 1.9, 1.35, 0.05, 0x1d1f20)
  m.box(0, 0.5, 0.66, 0.34, 1.45, 0.16, pale)
  for (const s of [-1, 1]) m.box(s * 1.03, 0.4, 0.67, 0.2, 1.7, 0.2, pale)
  m.box(0, 1.9, 0.68, 2.36, 0.2, 0.24, pale)
  m.box(0, 2.1, 0.72, 2.5, 0.08, 0.34, pale)
  m.box(0, 0.36, 0.7, 2.36, 0.14, 0.28, pale)
  for (const s of [-1, 1]) {
    for (let i = -2; i <= 2; i++)
      m.box(s * 0.55 + i * 0.14, 0.55, 0.66, 0.03, 1.35, 0.03, 0x1f2122, Finish.iron)
    for (const y of [0.9, 1.45]) m.box(s * 0.55, y, 0.665, 0.74, 0.03, 0.02, 0x1f2122, Finish.iron)
  }
}
function railing(m: Mass, x: number, z: number, free: number) {
  m.box(x, 3.15, z, free, 0.14, 0.5, pale)
  balusters(m, x, 3.29, z, free, 0.5)
  m.box(x, 3.79, z, free, 0.165, 0.52, pale)
}
function riverBay(m: Mass, length: number) {
  m.box(0, 2.95, -0.4, length + 0.4, 0.22, 1.1, stone)
  // The wall beside the windows, behind the columns.
  for (const s of [-1, 1])
    m.box(
      (s * (1.45 + length / 2 + 0.1)) / 2,
      3.15,
      -recess - 0.3,
      length / 2 - 1.45 + 0.1,
      11.3,
      0.6,
      stone,
    )
  m.at(0, 0, -recess, 0, () => stamp(m, 'river window', riverWindow))
  stamp(m, 'cellar pair', cellarPair)
  const free = length - 1.5
  for (const s of [-1, 1]) railing(m, (s * (free / 2 + 0.14)) / 2, 0.12, free / 2 - 0.14)
  m.box(0, 3.15, 0.12, 0.3, 0.8, 0.5, pale)
  pierced(m, 0, length - 1.15)
  for (const s of [-1, 1]) {
    pedestal(m, (s * length) / 2, -0.25)
    post(m, (s * length) / 2)
  }
}
// The middle of the front stands forward. No photograph shows its windows: they go on as beside it.
function riverCentre(m: Mass, length: number) {
  for (const x of [-2.95, 0, 2.95]) {
    m.at(x, 0, 0, 0, () => stamp(m, 'river window', riverWindow))
    m.at(x, 0, 0, 0, () => stamp(m, 'cellar pair', cellarPair))
    railing(m, x, 0.35, 2.5)
    pierced(m, x, 1.9)
  }
  for (const x of [-4.42, -1.475, 1.475, 4.42]) {
    m.box(x, 3.15, 0.35, 0.4, 0.8, 0.56, pale)
    post(m, x, 0.9)
  }
  // The wall between and beside them.
  for (const s of [-1, 1]) {
    m.box(s * 1.475, 3.15, -0.4, 0.06, 11.3, 0.8, stone)
    m.box((s * (4.4 + length / 2)) / 2, 3.15, -0.4, length / 2 - 4.4, 11.3, 0.8, stone)
    shut(m, (s * (4.85 + length / 2)) / 2, length / 2 - 4.9, false)
  }
}
// The flat piers beside the curve: plain stone with a carved oval high up (A73794X).
function ovalPier(m: Mass, length: number) {
  framed(m, 0, 9.0, 0.02, 3.5, 5)
  m.at(0, 0, 0, 0, () => stamp(m, 'cartouche', cartouche))
  for (const s of [-1, 1]) {
    m.box(s * (length / 2 - 0.75), 3.2, 0.1, 1.3, 0.75, 0.42, pale)
    m.box(s * (length / 2 - 0.75), 3.95, 0.08, 1.06, 10.35, 0.24, stone)
  }
  shut(m, 0, length - 0.05, false)
}
// Every other side: windows between pilasters, and a parapet of balusters.
function side(m: Mass, length: number, corner: boolean) {
  if (length < 3.4) {
    if (length > 1) shut(m, 0, length - 0.05, false)
    return
  }
  const bays = Math.max(1, Math.round(length / 4.3)),
    wide = length / bays
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5) * wide - length / 2
    if (!corner) bay(m, x, wide)
    if (i % 2 || bays === 1) shut(m, x, wide - 1, false)
    else pierced(m, x, wide - 1)
  }
  for (let i = 0; i <= bays; i++) {
    const x = Math.min(length / 2 - 0.5, Math.max(0.5 - length / 2, i * wide - length / 2))
    pilaster(m, x)
    post(m, x)
  }
}

// Stone blocks above the cornice, each with a sunk panel towards the street.
function block(m: Mass, wide: number, deep: number, y = attic) {
  m.box(0, top, -deep / 2, wide, y - top - 0.35, deep, stone)
  m.box(0, y - 0.35, -deep / 2, wide + 0.4, 0.35, deep + 0.4, pale)
  framed(m, 0, top + 1.1, 0.03, wide - 1.6, y - top - 2)
}

// The hollow corner (plate 54): a flight of steps to a door below a carved
// table, between two free columns, and two more at the ends of the curve.
function hollow(m: Mass) {
  const sill = floor
  const surround = archway(1.95, sill, 6.9)
  surround.holes.push(archway(1.5, sill + 0.01, 6.9))
  m.slab(surround, 0.15, 0.6, pale, Finish.stone, 18)
  m.slab(archway(1.5, sill, 6.9), 0, 0.2, 0x25241f, Finish.lead, 18)
  // Bronze frame, a head on an oval in the arch, and rays behind it.
  const metal = 0x4a4434
  for (const s of [-1, 1]) {
    m.box(s * 0.98, sill, 0.16, 0.16, 3.9, 0.16, metal, Finish.lead)
    m.box(s * 1.28, sill, 0.14, 0.05, 3.9, 0.06, metal, Finish.lead)
    for (let y = sill + 0.4; y < 6.6; y += 0.42) boss(m, s * 1.27, y, 0.12, 0.3, 0.3, 0.05, metal)
  }
  m.box(0, sill + 3.9, 0.18, 3, 0.2, 0.22, metal, Finish.lead)
  for (let i = 1; i < 16; i++) {
    const a = (i / 16) * Math.PI
    m.beam(
      [Math.cos(a) * 0.5, 7 + Math.sin(a) * 0.5, 0.12],
      [Math.cos(a) * 1.45, 6.95 + Math.sin(a) * 1.45, 0.12],
      0.05,
      metal,
      Finish.lead,
    )
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 2 * Math.PI
    boss(m, Math.cos(a) * 0.42, 7.55 + Math.sin(a) * 0.55, 0.14, 0.2, 0.26, 0.12, metal, a)
  }
  // Great keystone, and the ledge with its two rosettes.
  m.box(0, 8.3, 0.5, 0.62, 1.5, 0.75, pale)
  boss(m, 0, 9.45, 0.85, 0.62, 0.6, 0.2)
  for (let i = 0; i < 5; i++) boss(m, 0, 8.45 + i * 0.17, 0.86, 0.42, 0.14, 0.07)
  m.box(0, 9.85, 0.42, 3.9, 0.3, 0.7, pale)
  for (const s of [-1, 1]) {
    for (const x of [0.62, 0.92, 1.22]) m.box(s * x, 9.55, 0.4, 0.17, 0.3, 0.5, pale)
    m.box(s * 1.6, 9.3, 0.42, 0.62, 1.35, 0.55, pale)
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * 2 * Math.PI
      boss(
        m,
        s * 1.6 + Math.cos(a) * 0.13,
        10.25 + Math.sin(a) * 0.13,
        0.68,
        0.16,
        0.2,
        0.08,
        pale,
        a - 1.57,
      )
    }
    husks(m, s * 1.6, 9.4, 0.55, 0.6, 0.3)
  }
  // The table, framed by leaves under a head.
  m.box(0, 10.6, 0.16, 2.5, 3.2, 0.34, stone)
  framed(m, 0, 10.6, 0.4, 3.3, 3.5)
  for (let i = 0; i < 13; i++)
    for (const s of [-1, 1]) {
      boss(m, s * 1.42, 11.35 + i * 0.2, 0.33, 0.28, 0.3, 0.14, pale, s * (i % 2 ? 0.6 : -0.6))
      if (i < 5) boss(m, s * (1.2 - i * 0.18), 13.85, 0.33, 0.3, 0.26, 0.14, pale, i % 2 ? 0.6 : -0.6)
    }
  face(m, 0, 13.65, 0.4, 0.8)
  // Feet of the columns, with the straight piece of beam over the inner pair.
  for (const s of [-1, 1])
    for (const [k, p] of hollows.entries()) {
      m.box(s * p.x, -0.6, p.z - 0.1, k ? 1.7 : 1.9, wingFoot + 0.44, k ? 1.7 : 1.9, stone)
      m.box(s * p.x, wingFoot - 0.16, p.z - 0.1, k ? 1.8 : 2.06, 0.165, k ? 1.8 : 2.06, pale)
      if (k) continue
      const line: Point[] = [
        [s * p.x - 0.75, p.z - 1.6],
        [s * p.x - 0.75, p.z + 0.5],
        [s * p.x + 0.75, p.z + 0.5],
        [s * p.x + 0.75, p.z - 1.6],
      ]
      crown(m, line, (i) => i < 3, false)
    }
  crown(
    m,
    [
      [-3.5, -0.6],
      [-3.5, 1.35],
      [3.5, 1.35],
      [3.5, -0.6],
    ],
    (i) => i < 3,
    false,
  )
  // Steps in two flights between low walls, with a seated figure on each side.
  for (let i = 0; i < 17; i++) {
    const y = sill - (i * sill) / 17
    m.box(
      0,
      -0.6,
      0.9 + i * 0.32 + (i > 8 ? 0.9 : 0),
      i > 8 ? 6.2 : 3.8,
      y + 0.6,
      i === 8 ? 2.2 : 0.4,
      pale,
    )
  }
  for (const s of [-1, 1]) {
    m.box(s * 4.6, -0.6, 3.9, 2.1, 2.5, 2.4, stone)
    m.box(s * 4.6, 1.9, 3.9, 2.4, 0.2, 2.7, pale)
    m.box(s * 4.6, 2.1, 3.9, 2.1, 0.36, 2.4, pale)
    m.box(s * 4.6, 2.46, 3.9, 2.3, 0.14, 2.6, pale)
    laurel(m, s * 4.6, 2.13, 5.1, 2, 0.3)
    for (const e of [-1, 1]) husks(m, s * 4.6 + e * 0.8, 1.85, 5.12, 0.6, 0.3)
  }
}

function garden(m: Mass, draw: () => void) {
  const front = m.fine
  m.fine = m.garden ?? front
  draw()
  m.fine = front
}
export function walls(m: Mass) {
  m.open = underRoof(-45, -48.4, 14.2, floor, porchEdge, 94.4)
  const level = (i: number) => {
    const [x, z] = outline[i],
      [u, v] = outline[(i + 1) % outline.length]
    return Math.abs(z - v) < 0.01 && Math.abs(z - middle) > 110 ? Math.abs((x + u) / 2 - cx) : -1
  }
  const centre = (i: number) => level(i) >= 0 && level(i) < 1
  const oval = (i: number) => level(i) > 30
  const solid = (i: number) =>
    !atPorch(i) && !atWing(i) && !antinOpen(i - firstAntin) && !curved(i) && !centre(i)
  sweep(m, outline, plinth, stone, Finish.stone, (i) => !atPorch(i))
  // A shelf inside the foot of the wall, never seen. Without it the sun shone on the ground within
  // the hollow walls, and that light showed as a white line along their foot.
  sweep(m, outline, lid, stone, Finish.stone)
  sweep(m, outline, wall, stone, Finish.stone, solid)
  // Two walls miss each other by a centimetre in the inner corner beside the river end. The sky showed through.
  m.box(frontX, 3.1, -175.82, 0.24, 11.3, 0.12, stone)
  crown(m, outline, (i) => !atPorch(i))
  const corner = (i: number) => {
    const [x, z] = outline[i],
      [u, v] = outline[(i + 1) % outline.length]
    return Math.max(x, u) > -54.3 && Math.max(x, u) < -43.5 && Math.abs((z + v) / 2 - middle) > 96
  }
  each(
    m,
    outline,
    (i) => !atPorch(i),
    (length, i) => {
      if (atWing(i)) wing(m, i)
      else if (i >= firstAntin && i < firstAntin + antinEnd.length - 1)
        garden(m, () => antinSide(m, i - firstAntin, length))
      else if (corner(i)) shut(m, 0, length + 0.2, false)
      else if (curved(i)) riverBay(m, length)
      else if (oval(i)) ovalPier(m, length)
      else if (centre(i)) riverCentre(m, length)
      else side(m, length, false)
    },
  )
  for (const s of [1, -1]) {
    const z = (y: number) => middle + s * (y - middle)
    // Attic blocks beside the horses and over the garden corners.
    const turn = (x: number, y: number, bearing: number, draw: () => void) =>
      m.at(x, 0, z(y), s > 0 ? bearing : 180 - bearing, draw)
    turn(-43.3, -171.7, -90, () => block(m, 4.6, 2.6))
    turn(-58.2, -156.6, 0, () => block(m, 5.4, 2.6))
    turn(-126.7, -156.6, 0, () => block(m, 5.4, 2.6))
    turn(-136.6, -170.4, 90, () => block(m, 5.4, 2.6))
    // The high stand of the horses, and columns either side of its door.
    turn(hollowAt.x, hollowAt.z, -45, () => {
      m.box(-0.2, top, -2.6, 9.3, attic - top - 0.4, 5.4, stone)
      m.box(-0.2, attic - 0.4, -2.6, 9.7, 0.4, 5.8, pale)
      framed(m, -0.2, top + 1.2, 0.12, 6.4, 2.4)
      for (const e of [-1, 1]) {
        m.box(-0.2 + e * 4, top, 0.15, 1, attic - top, 0.5, pale)
      }
      m.at(0, 0, 0.42, 0, () => hollow(m))
    })
    // A pair of urns closes the middle of each curved front.
    turn(cx, -151.4, 0, () => {
      for (const x of [-4.6, 4.6]) vase(m, x, coping, -0.24, 1, stone, pale)
      for (const x of [-6.2, -5, 5, 6.2]) pedestal(m, x, 0.42)
    })
  }
  m.open = undefined
  garden(m, () => {
    stairTower(m)
    stack(m)
  })
}
