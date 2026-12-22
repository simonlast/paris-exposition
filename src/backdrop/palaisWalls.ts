import { Shape } from 'three'
import { Finish, type Mass } from './mass.ts'
import { festoonUrn } from './festoonUrn.ts'

// Fronts of the Grand Palais towards the avenue, the river and the
// Champs-Élysées. Plan and heights from IGN LiDAR HD (3 March 2023), openings
// and order from A73794X, A46137S, A47920 and A-144_0025.

export type Point = [x: number, z: number]
export type Profile = [out: number, y: number][]

export const stone = 0x9d927e,
  pale = 0xa89d89,
  shade = 0x7c715f,
  zinc = 0x63645f

// The avenue lies 1.6 m below the deck of the bridge and is drawn level with
// it. Fronts rise with the street, and the lift is gone at the ridge, which is
// seen from the river.
export const lift = (y: number) => y + 1.6 * Math.min(1, Math.max(0, (38 - y) / 15))
export const middle = -270.3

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
export function crown(m: Mass, line: Point[], keep?: (i: number) => boolean) {
  sweep(m, line, architrave, pale, Finish.stone, keep)
  sweep(m, line, cornice, pale, Finish.stone, keep)
  sweep(m, line, rail, pale, Finish.stone, keep)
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
// A fluted Ionic column with its scrolls (A46137S).
export function ionic(m: Mass, x: number, y: number, z: number, r: number, h: number) {
  const flutes = 20,
    foot = y + r * 1.05,
    neck = y + h - r * 1.5
  m.turned(
    x,
    z,
    [
      [r * 1.4, y],
      [r * 1.4, y + r * 0.35],
      [r * 1.15, y + r * 0.5],
      [r * 1.28, y + r * 0.75],
      [r * 1.04, foot],
    ],
    16,
    pale,
  )
  const ring = [0, 0.35, 1].map((t) => {
    const wide = r * (1 - 0.15 * t * t),
      up = foot + (neck - foot) * t
    return Array.from({ length: flutes * 4 }, (_, i) => {
      const angle = (Math.floor(i / 4) + [0, 0.22, 0.61, 1][i % 4]) * ((2 * Math.PI) / flutes),
        deep = i % 4 === 2 ? 0.9 : 1
      // The two faces of a groove look towards each other.
      const turn = angle + [0, 0.7, 0, -0.7][i % 4]
      return m.vertex(
        x + wide * deep * Math.sin(angle),
        up,
        z + wide * deep * Math.cos(angle),
        Math.sin(turn),
        0,
        Math.cos(turn),
        angle * r,
        up,
        stone,
        Finish.stone,
      )
    })
  })
  for (let k = 1; k < ring.length; k++)
    for (let i = 0; i < flutes * 4; i++) {
      const j = (i + 1) % (flutes * 4)
      m.face(ring[k - 1][i], ring[k - 1][j], ring[k][j], ring[k][i])
    }
  m.turned(
    x,
    z,
    [
      [r * 0.85, neck],
      [r * 0.95, neck + r * 0.12],
      [r * 1.12, neck + r * 0.6],
      [r * 1.12, neck + r * 0.95],
    ],
    16,
    pale,
  )
  m.box(x, y + h - r * 0.45, z, r * 2.7, r * 0.45, r * 2.5, pale)
  m.box(x, y + h - r * 0.75, z, r * 2.3, r * 0.3, r * 2.2, pale)
  for (const s of [-1, 1]) {
    const scroll = new Shape(),
      eye = new Shape()
    scroll.absarc(x + s * r * 1.08, y + h - r * 0.98, r * 0.5, 0, 2 * Math.PI, false)
    eye.absarc(x + s * r * 1.08, y + h - r * 0.98, r * 0.17, 0, 2 * Math.PI, false)
    m.slab(scroll, z, r * 2.2, pale, Finish.stone, 14)
    m.slab(eye, z, r * 2.36, stone, Finish.stone, 6)
  }
}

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

// A quarter of the outline, from the portal to the middle of the river front.
// The eastern corner is cut back in a hollow below the bronze horses.
const cx = -92.5
export const arc = (dx: number, inset = 0) => -(151.9 + inset + (dx * dx) / 133)
const arcs = [28.5, 24.2, 19.9, 15.6, 11.3, 7]
const river = [
  [-43.4, -175.9],
  [-43.4, -167.4],
  [-46.4, -166.7],
  [-48.6, -165.4],
  [-51, -163.4],
  [-52.9, -161.2],
  [-54.2, -158.9],
  [-54.4, -156.7],
  [-62, -156.7],
  [-62, arc(30.5)],
  ...arcs.map((dx) => [cx + dx, arc(dx)]),
  [cx + 7, -151.4],
  [cx - 7, -151.4],
  ...[...arcs].reverse().map((dx) => [cx - dx, arc(dx)]),
  [-123, arc(30.5)],
  [-123, -156.7],
  [-130.3, -156.7],
  [-130.3, -159.6],
  [-133.6, -163.6],
  [-136.5, -165.3],
  [-136.5, -175.5],
] as Point[]
const mirror = ([x, z]: Point): Point => [x, 2 * middle - z]
const front = -44.3,
  back = -134.2
export const porchEdge = 33.4

// Walls of the main building, walked with the building on the left.
const north = river.map(mirror)
const east: Point[] = [
  [front, -175.9],
  [front, middle + porchEdge],
  [front, middle - porchEdge],
  [front, 2 * middle + 175.9],
]
export const outline: Point[] = [
  ...east,
  ...north,
  [back, 2 * middle + 175.5],
  [back, -321.4],
  [-199, -321.4],
  [-200.5, -340],
  [-234.3, -340.6],
  [-244.6, -333],
  [-240.2, -280.6],
  [-243.6, -276.9],
  [-241, -253],
  [-236.8, -250],
  [-232.1, -204.5],
  [-229.5, -195.6],
  [-195, -195.4],
  [-186, -200.5],
  [-187.5, -218.7],
  [back, -218.7],
  [back, -175.5],
  ...[...river].reverse(),
]
const atPorch = (i: number) => i === 1
const atWing = (i: number) => i === 0 || i === 2
const urns = [90.2, 86.2, 74.1, 70.2, 58.2, 54.2, 42.3, 38.3]

// Columns four metres apart before a deep gallery. Pairs of urns stand over
// every fourth bay, and the parapet is shut below each pair.
function wing(m: Mass, i: number) {
  const side = i === 0 ? 1 : -1
  const from = middle + side * 94.4,
    to = middle + side * porchEdge,
    half = Math.abs(from - to) / 2
  // Walking north along the avenue, x runs north in the local frame.
  const local = (d: number) => side * (94.4 - half - d)
  m.box(0, 3.1, -5.2, 2 * half, 12.4, 1, shade)
  m.box(0, 14.2, -3, 2 * half, 0.4, 4, stone)
  m.box(0, 2.6, -2.4, 2 * half, 0.6, 5, stone)
  for (const s of [-1, 1]) m.box(s * (half - 0.15), 3.1, -2.36, 0.3, 11.3, 4.7, stone)
  for (let k = 0; k < 14; k++) {
    const x = local(90.2 - 3.992 * k)
    ionic(m, x, 3.2, -0.62, 0.53, 11.1)
    post(m, x)
    if (k === 13) break
    const y = x + (side * 3.992) / 2
    m.box(y, 4.2, -4.6, 2, 6.4, 0.16, glass, Finish.window)
    m.box(y, 3.9, -4.5, 2.6, 0.3, 0.4, pale)
    m.box(y, 10.7, -4.5, 2.7, 0.35, 0.5, pale)
    // The mosaic frieze runs in the shade behind the columns.
    m.box(y, 11.7, -4.62, 3.7, 1.9, 0.14, k % 2 ? 0x8a7050 : 0x6f7672)
    if (k % 4) pierced(m, y, 2.84)
    else shut(m, y, 2.84)
  }
  for (const d of urns) festoonUrn(m, local(d), coping, -0.24)
  // The short ends of the parapet.
  for (const [a, b] of [
    [94.4, 90.8],
    [37.7, porchEdge],
  ])
    shut(m, local((a + b) / 2), Math.abs(a - b), false)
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

// The hollow corner: a door below a carved table, between coupled columns.
function hollow(m: Mass) {
  const door = (r: number, y: number) => {
    const s = new Shape()
    s.moveTo(-r, 3)
    s.lineTo(r, 3)
    s.lineTo(r, y)
    s.absarc(0, y, r, 0, Math.PI, false)
    s.closePath()
    return s
  }
  const surround = door(1.95, 6.7)
  surround.holes.push(door(1.5, 6.7))
  m.slab(surround, 0.15, 0.6, pale)
  m.slab(door(1.5, 6.7), 0, 0.2, 0x2b2824)
  m.box(0, 6.6, 0.12, 3, 0.2, 0.2, pale)
  m.box(0, 8.4, 0.35, 0.7, 1, 0.6, pale)
  m.box(0, 10.1, 0.2, 2.9, 3.4, 0.5, stone)
  framed(m, 0, 10, 0.5, 3.1, 3.6)
  for (let i = 0; i < 6; i++) m.box(0, 0.5 * i, 3.6 - 0.5 * i, 6.4 - 0.2 * i, 0.5, 1.4, pale)
}

export function walls(m: Mass) {
  const solid = (i: number) => !atPorch(i) && !atWing(i)
  sweep(m, outline, plinth, stone, Finish.stone, (i) => !atPorch(i))
  sweep(m, outline, wall, stone, Finish.stone, solid)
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
      else if (corner(i)) shut(m, 0, length + 0.2, false)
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
    turn(-51.5, -163.4, -45, () => {
      m.box(-0.2, top, -2.6, 9.3, attic - top - 0.4, 5.4, stone)
      m.box(-0.2, attic - 0.4, -2.6, 9.7, 0.4, 5.8, pale)
      framed(m, -0.2, top + 1.2, 0.12, 6.4, 2.4)
      for (const e of [-1, 1]) {
        m.box(-0.2 + e * 4, top, 0.15, 1, attic - top, 0.5, pale)
        for (const x of [2.9, 4.1]) ionic(m, e * x, 3.2, 0.75 + 0.35 * (x - 2.9), 0.5, 11.1)
      }
      m.at(0, 0, 0.42, 0, () => hollow(m))
    })
    // A pair of urns closes the middle of each curved front.
    turn(cx, -151.4, 0, () => {
      for (const x of [-4.6, 4.6]) festoonUrn(m, x, coping, -0.24)
      for (const x of [-6.2, -5, 5, 6.2]) ionic(m, x, 3.2, 0.5, 0.52, 11.1)
    })
  }
}
