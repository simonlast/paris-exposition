import { Shape } from 'three'
import { Finish, type Mass } from './mass.ts'
import { balusters, boss, face, husks, scroll, shield, stamp } from './carved.ts'
import { vase } from './orders.ts'
import type { Point } from './palaisWalls.ts'

// The garden end of the Palais d'Antin, by Albert Thomas: the south-west corner
// of the Grand Palais, behind the Halte-relais. Plates 99 and 100 of Guérinet's
// "Architecture et sculpture" of about 1900 show it, and A45626S one of its bays in
// 1925. The steps of the plan come from IGN's outline, heights from the plates by
// the order, which runs on from the front on the avenue.
const stone = 0xb1ada2,
  pale = 0xbcb8ac,
  shade = 0x949086,
  joint = 0x7d7a71,
  glass = 0x2a2f33,
  wood = 0xa9a698

export const antinEnd: Point[] = [
  [-232.1, -204.5],
  [-231.8, -200.1],
  [-231.3, -197],
  [-229, -197.3],
  [-228.7, -194.8],
  [-219.8, -195.9],
  [-219.5, -193.4],
  [-218.8, -192.6],
  [-195.4, -195],
  [-194.7, -196.2],
  [-194.9, -198.3],
  [-186.1, -199.4],
  [-185.9, -201.8],
  [-185, -201.9],
  [-186.1, -212.4],
  [-187.1, -213.2],
  [-187.6, -213.3],
  [-187.8, -217],
  [-187.3, -218.7],
]
const sides = { left: 4, front: 7, right: 10, end: 13, last: 16 }
const row = 'antin'

const base = 3.15,
  foot = 4.45,
  beam = 14.3,
  spring = 7.45,
  // The wall lies back behind the columns.
  back = -1.2

const arch = (r: number, y0: number, y = spring) => {
  const s = new Shape()
  s.moveTo(-r, y0)
  s.lineTo(r, y0)
  s.lineTo(r, y)
  s.absarc(0, y, r, 0, Math.PI, false)
  s.closePath()
  return s
}
// A wall between two heights with an arched opening. z is its face.
function pierced(m: Mass, wide: number, z: number, r: number) {
  const s = new Shape()
  s.moveTo(-wide / 2, base)
  s.lineTo(wide / 2, base)
  s.lineTo(wide / 2, beam + 0.05)
  s.lineTo(-wide / 2, beam + 0.05)
  s.closePath()
  s.holes.push(arch(r, base + 0.02))
  m.slab(s, z - 0.35, 0.7, stone, Finish.stone, 16)
}
const wide = 1.02
// French window under a fan of panes, in a moulded arch on two imposts, with a
// keystone between garlands and a ledge above (both plates).
function opening(m: Mass) {
  m.slab(arch(wide, base), -0.62, 0.05, glass, Finish.window, 16)
  for (const x of [-wide + 0.05, 0, wide - 0.05]) m.box(x, base, -0.55, 0.12, spring - base, 0.1, wood)
  for (let k = 1; k < 5; k++)
    m.box(0, base + (k * (spring - base)) / 5, -0.55, 2 * wide, 0.045, 0.06, wood)
  for (const x of [-0.52, 0.52]) m.box(x, base, -0.55, 0.045, spring - base, 0.06, wood)
  m.box(0, spring - 0.12, -0.52, 2 * wide, 0.2, 0.16, wood)
  for (const a of [40, 90, 140]) {
    const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]
    m.beam([0, spring, -0.55], [c * wide, spring + s * wide, -0.55], 0.06, wood, Finish.stone)
  }
  for (const [out, deep] of [
    [0.36, 0.1],
    [0.24, 0.18],
  ]) {
    const ring = new Shape()
    ring.absarc(0, spring, wide + out, 0, Math.PI, false)
    ring.absarc(0, spring, wide + 0.01, Math.PI, 0, true)
    ring.closePath()
    m.slab(ring, deep / 2, deep, pale, Finish.stone, 16)
  }
  for (const s of [-1, 1]) {
    m.box(s * (wide + 0.2), base, 0.04, 0.38, spring - base - 0.3, 0.1, pale)
    m.box(s * (wide + 0.2), spring - 0.3, 0.09, 0.5, 0.1, 0.2, pale)
    m.box(s * (wide + 0.2), spring - 0.2, 0.12, 0.6, 0.2, 0.26, pale)
  }
  const crown = spring + wide
  m.at(0, crown + 0.36, 0, 0, () => {
    m.box(0, -0.45, 0.2, 0.42, 0.8, 0.4, pale)
    boss(m, 0, 0.3, 0.3, 0.62, 0.42, 0.3, pale)
    face(m, 0, 0.02, 0.38, 0.42)
    for (const s of [-1, 1]) {
      // Ribbon ends over a bunch of fruit.
      m.box(s * 0.62, 0.36, 0.1, 0.62, 0.1, 0.22, pale)
      m.box(s * 1, 0.14, 0.1, 0.34, 0.1, 0.22, pale)
      for (let k = 0; k < 9; k++)
        boss(
          m,
          s * (0.4 + 0.085 * k),
          0.16 - 0.035 * k - 0.13 * (k % 3),
          0.06,
          0.17,
          0.16,
          0.16,
          stone,
          s * k,
        )
    }
  })
  m.box(0, 9.82, 0.14, 3, 0.1, 0.3, stone)
  m.box(0, 9.92, 0.2, 3.24, 0.16, 0.42, pale)
}
// An oval shield in a wreath, on a spread of palm leaves, under a mask.
function cartouche(m: Mass) {
  m.at(0, 12.35, 0, 0, () => {
    m.box(0, -2.15, 0.02, 2.5, 3.9, 0.06, shade)
    shield(m, 0, 0.05, 0.05, 1.5, 2.3, true)
    // A lily of the city's arms stood on some, too small to read: left plain.
    face(m, 0, 1.52, 0.2, 0.55)
    for (const s of [-1, 1]) {
      for (let k = 0; k < 8; k++) {
        const a = 1.15 - k * 0.3
        boss(
          m,
          s * Math.cos(a) * 1.02,
          0.05 + Math.sin(a) * 1.5,
          0.05,
          0.36,
          0.44,
          0.24,
          pale,
          s * (a - 0.5),
        )
      }
      for (let k = 0; k < 5; k++)
        boss(
          m,
          s * (0.18 + 0.23 * k),
          -1.62 + 0.09 * k * k * 0.6,
          0.06,
          0.22,
          0.85,
          0.2,
          pale,
          s * (-0.25 - 0.28 * k),
        )
      husks(m, s * 1.1, 1.5, 0.05, 1, 0.26)
    }
    boss(m, 0, -1.55, 0.12, 0.5, 0.5, 0.26, pale)
  })
}
// The upper window of the middle block, under a bracket with sprays.
function upper(m: Mass) {
  const y = 10.08,
    high = 2.75
  m.box(0, y, 0.02, 1.62, high, 0.05, glass, Finish.window)
  for (const x of [-0.78, 0, 0.78]) m.box(x, y, 0.07, 0.1, high, 0.08, wood)
  for (let k = 1; k < 4; k++) m.box(0, y + (k * high) / 4, 0.07, 1.6, 0.045, 0.06, wood)
  for (const s of [-1, 1]) m.box(s * 0.98, y, 0.12, 0.34, high + 0.2, 0.24, pale)
  m.box(0, y + high, 0.12, 2.3, 0.32, 0.24, pale)
  m.box(0, y + high + 0.32, 0.2, 2.5, 0.12, 0.4, pale)
  boss(m, 0, y + high + 0.62, 0.2, 0.6, 0.66, 0.34, pale)
  for (const s of [-1, 1])
    for (let k = 0; k < 4; k++)
      boss(m, s * (0.42 + 0.2 * k), y + high + 0.6 - 0.05 * k, 0.12, 0.3, 0.3, 0.2, stone, s)
}
// The plain table between two hanging garlands at the inner corner.
function table(m: Mass) {
  m.box(0, 10.3, 0.05, 1.5, 3.1, 0.1, pale)
  m.box(0, 10.45, 0.09, 1.2, 2.8, 0.06, stone)
  for (const s of [-1, 1]) husks(m, s * 1.02, 13.4, 0.05, 3, 0.3)
  m.box(0, 13.4, 0.12, 1.9, 0.22, 0.26, pale)
  boss(m, 0, 13.62, 0.16, 0.7, 0.6, 0.3, pale)
}
const bay = (m: Mass, x: number, z: number, high: (m: Mass) => void) =>
  m.at(x, 0, z, 0, () => {
    stamp(m, row + ' window', opening)
    stamp(m, row + high.name, high)
    // Balusters before the foot of the window.
    m.box(0, base, 0.32, 2.7, 0.14, 0.34, pale)
    balusters(m, 0, base + 0.14, 0.32, 2.5, 0.72)
    m.box(0, base + 0.86, 0.32, 2.8, 0.18, 0.38, pale)
  })
// The flat fluted pillars beside a bay.
function pilaster(m: Mass, x: number) {
  const w = 1.05
  m.box(x, base, 0.16, w + 0.5, foot - base, 0.56, stone)
  m.box(x, foot, 0.12, w + 0.3, 0.2, 0.4, pale)
  m.box(x, foot + 0.2, 0.1, w + 0.16, 0.22, 0.32, pale)
  m.box(x, foot + 0.42, 0.06, w, beam - foot - 1.2, 0.22, stone)
  for (let k = 0; k < 6; k++)
    m.box(x + (k - 2.5) * 0.17, foot + 0.55, 0.12, 0.09, beam - foot - 1.55, 0.13, pale)
  m.box(x, beam - 0.24, 0.12, w + 0.4, 0.24, 0.5, pale)
  m.box(x, beam - 0.78, 0.1, w + 0.04, 0.54, 0.3, pale)
  for (const s of [-1, 1]) {
    boss(m, x + s * 0.55, beam - 0.5, 0.26, 0.42, 0.46, 0.24, pale)
    husks(m, x + s * 0.3, beam - 0.8, 0.24, 0.8, 0.2)
  }
  boss(m, x, beam - 0.3, 0.26, 0.34, 0.34, 0.22, pale)
}

// Banded stone at the foot, with a barred window under each bay (plate 99).
function footing(m: Mass, long: number, windows: number[]) {
  for (let y = 0.35; y < 2.5; y += 0.46) m.box(0, y, 0.61, long + 0.02, 0.045, 0.03, joint)
  for (const x of windows) {
    m.box(x, 0.5, 0.63, 1.5, 1.95, 0.08, shade)
    m.box(x, 0.62, 0.66, 1.2, 1.7, 0.06, glass)
    m.box(x, 0.62, 0.68, 0.28, 1.7, 0.1, stone)
  }
}
// A closed parapet: a running wave between plain blocks with a sunk panel.
function wave(m: Mass) {
  const s = new Shape()
  s.absarc(0, 0.26, 0.25, 0, Math.PI * 2, false)
  s.holes.push(new Shape().absarc(0, 0.26, 0.15, 0, Math.PI * 2, false) as Shape)
  m.slab(s, 0.03, 0.1, pale, Finish.stone, 7)
  boss(m, 0, 0.26, 0.02, 0.14, 0.14, 0.1, pale)
  m.beam([0.2, 0.12, 0.03], [0.62, 0.46, 0.03], 0.1, pale, Finish.stone)
}
export function parapet(m: Mass, long: number) {
  const low = 18.45,
    high = 20.05
  m.box(0, low, -0.27, long, high - low, 0.5, stone)
  if (long < 3.4) return
  const end = Math.min(2.9, long * 0.3),
    run = long - 2 * end - 0.3
  for (const s of [-1, 1]) {
    m.box(s * (long / 2 - end / 2), low, 0, end - 0.1, high - low, 0.16, stone)
    m.box(s * (long / 2 - end / 2), low + 0.45, 0.07, end - 0.8, 0.8, 0.06, shade)
  }
  const n = Math.round(run / 0.62)
  for (let i = 0; i < n; i++)
    m.at(((i + 0.5) * run) / n - run / 2, low + 0.5, 0, 0, () => stamp(m, 'antin wave', wave))
  for (const y of [low + 0.36, low + 1.06]) m.box(0, y, 0, run, 0.07, 0.1, pale)
}

// The arms of the city between scrolls and banks of flowers over the middle, and
// an urn on each end block (plate 99). The two seated women beside the arms and
// the children round the urns are left out until they can be carved.
function crest(m: Mass) {
  const top = 20.05
  m.at(0, top, -0.3, 0, () => {
    m.box(0, 0, 0, 7.4, 0.5, 0.9, stone)
    m.box(0, 0.4, -0.1, 2.3, 2.6, 0.5, stone)
    shield(m, 0, 1.9, 0.14, 1.7, 2.7, true)
    boss(m, 0, 3.35, 0.2, 1.1, 0.6, 0.5, pale)
    for (const s of [-1, 1]) {
      m.at(s * 1.35, 2.5, -0.1, s < 0 ? 180 : 0, () => scroll(m, 0.6, 0.5))
      m.at(s * 2.9, 0.95, -0.1, s < 0 ? 180 : 0, () => scroll(m, 0.62, 0.6))
      m.box(s * 2, 0.4, -0.1, 1.9, 0.9, 0.5, stone)
      husks(m, s * 1.12, 3, 0.2, 2, 0.4)
      for (let k = 0; k < 26; k++) {
        const t = k / 25
        boss(
          m,
          s * (0.7 + 3.9 * t),
          0.62 - 0.35 * t + 0.16 * Math.sin(k * 2.4),
          0.3 + 0.12 * Math.cos(k * 1.7),
          0.34,
          0.32,
          0.26,
          pale,
          s * k,
        )
      }
      vase(m, s * 9.4, 0, 0, 1.25, stone, pale)
    }
  })
}
// The tall stack on the garden wing, with an oval on its broad side (plate 99).
export function stack(m: Mass) {
  m.at(-192.6, 18, -203.5, -6, () => {
    m.box(0, 0, 0, 1.5, 6.3, 2.6, stone)
    m.box(0, 4.7, 0, 1.75, 0.22, 2.85, pale)
    m.box(0, 5.5, 0, 1.9, 0.25, 3, pale)
    m.box(0, 5.75, 0, 2.2, 0.3, 3.3, pale)
    m.box(0, 6.3, 0, 1.75, 0.35, 2.85, pale)
    for (let k = 0; k < 6; k++) m.box(0, 6.65, (k - 2.5) * 0.42, 0.3, 0.45, 0.26, 0x8e7566)
    for (const s of [-1, 1]) m.at(s * 0.74, 3, 0, s * 90, () => shield(m, 0, 0, 0, 1.2, 1.7))
  })
}

// Places of the columns, in pairs, for palaisColumns.ts.
const pairs = { front: [-9.95, -3.3, 3.3, 9.95], end: [-3.25, 3.25] }
const apart = 0.72,
  thick = 0.53
const across = (i: number) => {
  const [x, z] = antinEnd[i],
    [u, v] = antinEnd[i + 1]
  const long = Math.hypot(u - x, v - z)
  return { mid: [(x + u) / 2, (z + v) / 2], way: [(u - x) / long, (v - z) / long], long }
}
export function antinColumns() {
  return (['front', 'end'] as const).flatMap((side) => {
    const { mid, way } = across(sides[side])
    return pairs[side].flatMap((d) =>
      [-apart, apart].map((e) => {
        // Half a metre behind the edge of the beam. The street is to the left.
        const t = d + e,
          k = 0.6
        return {
          x: mid[0] + way[0] * t + way[1] * k,
          y: foot,
          z: mid[1] + way[1] * t - way[0] * k,
          r: thick,
          h: beam - foot,
        }
      }),
    )
  })
}

// Which sides of the end have their wall drawn here.
const recessed = (k: number) => k === sides.front || k === sides.end
export const antinOpen = (k: number) => Object.values(sides).includes(k)
// One side, x along it and z towards the garden.
export function antinSide(m: Mass, k: number, long: number) {
  parapet(m, long)
  if (k === sides.front) crest(m)
  if (k === sides.left || k === sides.right) {
    footing(m, long, [0])
    pierced(m, long, 0, wide)
    bay(m, 0, 0, cartouche)
    for (const s of [-1, 1]) pilaster(m, s * 2.35)
  } else if (k === sides.last) {
    pierced(m, long, 0, wide)
    bay(m, 0, 0, table)
  } else if (recessed(k)) {
    const main = k === sides.front,
      spots = main ? pairs.front : pairs.end,
      bays = main ? [-6.62, 0, 6.62] : [0]
    footing(m, long, main ? [-6.62, 6.62] : [0])
    const piece = main ? 6.62 : long - 1.6
    for (const x of bays) m.at(x, 0, back, 0, () => pierced(m, piece, 0, wide))
    for (const s of [-1, 1]) {
      const from = main ? 9.93 : piece / 2,
        to = long / 2
      if (main) m.box(s * ((from + to) / 2), base, back - 0.35, to - from, beam - base, 0.7, stone)
      // Plain piers close both ends.
      m.box(s * (to - 0.2), base, -0.75, 0.4, beam - base, 1.48, stone)
    }
    m.box(0, beam, -0.75, long, 0.1, 1.5, shade)
    m.box(0, base - 0.02, -0.65, long, 0.06, 1.4, stone)
    for (const x of bays) bay(m, x, back, main ? upper : cartouche)
    for (const x of spots) m.box(x, base, -0.5, 2.95, foot - base, 1.36, stone)
    if (main) {
      // The door to the garden, under a balcony on two brackets.
      m.box(0, -0.8, 0.66, 2, 3.4, 0.1, 0x23262a)
      for (const s of [-1, 1]) {
        m.box(s * 1.2, -0.8, 0.75, 0.42, 3.5, 0.3, pale)
        boss(m, s * 1.2, 2.45, 0.95, 0.4, 0.9, 0.5, pale)
      }
      m.box(0, base - 0.3, 1, 3.7, 0.32, 1.3, pale)
      balusters(m, 0, base + 0.02, 1.5, 3.2, 0.72)
      m.box(0, base + 0.74, 1.5, 3.6, 0.18, 0.34, pale)
      for (const s of [-1, 1]) m.box(s * 1.65, base, 1.05, 0.3, 0.9, 1.1, pale)
    }
  }
}
// The round stair tower in the corner, which ends the wing to the nave (plate 100).
export function stairTower(m: Mass) {
  const [x, z] = [-187.3, -218.8]
  m.turned(
    x,
    z,
    [
      [2.2, -0.8],
      [2.2, 2.7],
      [1.75, 3.2],
      [1.75, 14.3],
      [1.85, 14.4],
      [1.85, 15.4],
      [2, 15.6],
      [1.8, 15.7],
      [1.8, 16.5],
      [2, 16.7],
      [2.6, 17.1],
      [2.75, 17.85],
      [1.9, 18.1],
      [1.85, 20.6],
      [2, 20.7],
      [2, 20.95],
      [1.5, 21.1],
      [1.45, 21.6],
      [1.1, 21.8],
      [1, 22.1],
      [0.01, 22.35],
    ],
    28,
    stone,
  )
  for (const [y, turn] of [
    [5, 100],
    [8.6, 130],
    [12, 100],
  ])
    m.at(x, 0, z, turn, () => {
      m.box(0, y, 1.72, 0.36, 1.1, 0.1, glass)
      m.box(0, y - 0.14, 1.76, 0.56, 0.14, 0.16, pale)
    })
}
