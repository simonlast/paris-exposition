import { Path, Shape } from 'three'
import { Finish, type Mass } from './mass.ts'

// The Palais du Trocadéro of 1878 by Davioud and Bourdais, pulled down in 1935.
// Heights and openings follow an elevation of 1878 and a drawing of 1889, both at
// Brown University, and the plan is that of the fair of 1900. The plan is scaled
// by the wings of today's palace, which end where the old ones did. In A73796X
// both towers then stand within two metres of their places. See
// research/reviews/trocadero.md.

// The middle of the round hall on the plan. Local x runs along the front to the north-east,
// z towards the Seine.
const hall = { x: -1829.4, z: 293.7, bearing: -49.4 }
// Height of the floor above the avenue of the fair, from A73796X.
const floor = 24.5
const wall = 0xaba494,
  pale = 0xbdb6a6,
  band = 0x8c8272,
  zinc = 0x70757a,
  lawn = 0x4c5a34,
  dark = 0x2a2c2e

const turn = (-hall.bearing * Math.PI) / 180
const cos = Math.cos(turn),
  sin = Math.sin(turn)
const local = (x: number, z: number): [number, number] => {
  const a = x - hall.x,
    b = z - hall.z
  return [a * cos - b * sin, a * sin + b * cos]
}
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// The gardens fall from the foot of the palace to the bridge of Iéna. The rest of
// the city is drawn level, so the hill ends beside the gardens.
const slope = (a: number, b: number) =>
  floor * (1 - smooth(55, 290, b)) * (1 - smooth(215, 300, Math.abs(a))) * smooth(-120, -70, b)
export const chaillot = (x: number, z: number) => slope(...local(x, z))
// Today's palace of 1937 stands on the same ground.
export const replaced = (x: number, z: number) => {
  const [a, b] = local(x, z)
  return Math.abs(a) < 235 && b > -90 && b < 100
}

function hillside(m: Mass) {
  const step = 18
  const at = (i: number, k: number): [number, number, number] => {
    const [x, z] = [i * step, -126 + k * step]
    return [x, slope(x, z) - floor - 0.3, z]
  }
  for (let i = -17; i < 17; i++)
    for (let k = 0; k < 24; k++)
      m.quad(at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k), lawn, Finish.stone)
}

// A round-headed opening filled with dark glass, standing 5 cm before the wall.
function opening(m: Mass, x: number, y: number, z: number, wide: number, high: number, color = dark) {
  const s = new Shape()
  const r = wide / 2
  s.moveTo(-r, 0)
  s.lineTo(r, 0)
  s.lineTo(r, high - r)
  s.absarc(0, high - r, r, 0, Math.PI, false)
  s.lineTo(-r, 0)
  m.at(x, y, z, 0, () => m.slab(s, 0, 0.1, color, color === dark ? Finish.window : Finish.stone, 8))
}
// A screen of arches: a wall with round-headed openings right through it.
function arcade(
  m: Mass,
  wide: number,
  high: number,
  gap: number,
  head: number,
  deep: number,
  color = wall,
) {
  const s = new Shape()
  s.moveTo(-wide / 2, 0)
  s.lineTo(wide / 2, 0)
  s.lineTo(wide / 2, high)
  s.lineTo(-wide / 2, high)
  const hole = new Path()
  hole.moveTo(-gap / 2, 0.02)
  hole.lineTo(gap / 2, 0.02)
  hole.lineTo(gap / 2, head - gap / 2)
  hole.absarc(0, head - gap / 2, gap / 2, 0, Math.PI, false)
  hole.lineTo(-gap / 2, 0.02)
  s.holes.push(hole)
  m.slab(s, 0, deep, color, Finish.stone, 8)
}
// The same thing on each of the four sides of a square.
const round = (m: Mass, draw: () => void) => {
  for (const b of [0, 90, 180, 270]) m.at(0, 0, 0, b, draw)
}

function tower(m: Mass) {
  // The foot is part of the hall and carries its cornice round.
  m.box(0, 0, 0, 13, 32.4, 13, wall)
  m.box(0, 32.4, 0, 14.2, 1.4, 14.2, pale)
  round(m, () => opening(m, 0, 20, 6.55, 4.4, 9))
  // A stepped base, then the shaft with its tall windows in threes.
  m.box(0, 33.8, 0, 10.4, 1.4, 10.4, wall)
  m.box(0, 35.2, 0, 8.8, 22, 8.8, wall)
  round(m, () => {
    for (const u of [-1.5, 0, 1.5]) {
      opening(m, u, 39.5, 4.45, 0.9, 11.6)
      opening(m, u, 52.8, 4.45, 0.9, 3.2)
    }
    m.box(0, 51.6, 4.5, 5.6, 0.4, 0.3, pale)
    // Corbels carry the balcony.
    for (let i = -4; i <= 4; i++) m.box(i * 1.1, 57.4, 4.8, 0.5, 2.6, 0.9, band)
  })
  m.box(0, 57.2, 0, 9.3, 2.6, 9.3, wall)
  m.box(0, 59.8, 0, 10.6, 3.4, 10.6, wall)
  m.box(0, 63.2, 0, 11.2, 0.5, 11.2, pale)
  round(m, () => {
    m.box(0, 63.7, 5.1, 10.4, 1.1, 0.35, wall)
    m.turned(
      5.1,
      5.1,
      [
        [0.45, 63.7],
        [0.45, 65.4],
        [0.6, 65.5],
        [0.05, 66.6],
      ],
      6,
      pale,
    )
  })
  // The open lantern under its ribbed dome.
  m.box(0, 63.7, 0, 7, 2.2, 7, wall)
  m.at(0, 65.9, 0, 0, () =>
    round(m, () => m.at(0, 0, 2.85, 0, () => arcade(m, 6.3, 9.6, 3.1, 7.6, 0.8))),
  )
  m.box(0, 75.5, 0, 7.2, 0.8, 7.2, pale)
  m.box(0, 76.3, 0, 6.2, 1.6, 6.2, wall)
  m.turned(
    0,
    0,
    [
      [3.6, 77.8],
      [3.6, 78.3],
      [3.35, 79.6],
      [2.6, 81],
      [1.4, 82],
      [0.35, 82.6],
      [0.2, 83.4],
      [0.05, 87],
    ],
    12,
    zinc,
    Finish.lead,
  )
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      m.turned(
        a * 3.3,
        b * 3.3,
        [
          [0.4, 77.8],
          [0.4, 79],
          [0, 80],
        ],
        6,
        pale,
      )
}

function theHall(m: Mass) {
  const top = 34
  // The round front in twelve sides, each pier crowned by a small turret.
  const sides = 12,
    r = 26.4,
    flat = r * Math.cos(Math.PI / sides)
  const chord = 2 * r * Math.sin(Math.PI / sides)
  for (let i = -3; i <= 3; i++)
    m.at(0, 0, 0, i * 30, () => {
      m.quad(
        [-chord / 2, 0, flat],
        [chord / 2, 0, flat],
        [chord / 2, top, flat],
        [-chord / 2, top, flat],
        wall,
      )
      m.box(0, top - 1.6, flat + 0.1, chord, 1.2, 0.9, pale)
      m.box(0, top, flat + 0.2, chord, 1, 0.4, wall)
      const s = new Shape()
      s.absarc(0, 0, 4.9, 0, Math.PI, false)
      m.at(0, 27.3, flat + 0.1, 0, () => m.slab(s, 0, 0.3, band, Finish.stone, 12))
      opening(m, 0, 21.4, flat + 0.32, 8, 9.9)
    })
  for (let i = -3; i < 3; i++)
    m.at(0, 0, 0, i * 30 + 15, () => {
      m.box(0, 0, r, 3.2, top + 1.4, 2.6, wall)
      m.box(0, top + 1.4, r, 3.7, 0.5, 3.1, pale)
      m.box(0, top + 1.9, r, 2.4, 3.6, 2.4, wall)
      m.box(0, top + 5.5, r, 2.9, 0.7, 2.9, pale)
      for (const u of [-0.55, 0.55]) opening(m, u, top + 2.4, r + 1.25, 0.6, 2.4)
    })
  // The roof is a low cone of twelve panels, with a ring of windows on it.
  m.turned(
    0,
    0,
    [
      [flat, top + 0.4],
      [9.6, 43.2],
    ],
    sides,
    zinc,
    Finish.slate,
    false,
  )
  m.turned(
    0,
    0,
    [
      [9, 43],
      [9, 47.6],
      [10.6, 48],
      [10.6, 48.6],
      [9.6, 48.8],
      [0.7, 53],
      [0.6, 54.4],
    ],
    24,
    zinc,
    Finish.lead,
  )
  for (let i = 0; i < 24; i++)
    m.at(0, 0, 0, i * 15, () => m.box(0, 43.9, 9.02, 1.6, 3, 0.1, dark, Finish.window))
  // Mercié's winged Fame.
  m.figure(0, 54.4, 0, 5, 0x5d665f, Finish.lead)
  // The square part behind, between the towers, ends in a stepped gable over the place.
  m.box(0, 0, -15, 50.4, top, 30, wall)
  m.roof(0, top, -15, 50.4, 9, 30, 12, zinc, Finish.slate)
  m.box(0, 0, -33, 50.4, 36, 4, wall)
  for (const [w, y] of [
    [42, 39],
    [32, 42.4],
    [21, 45.6],
    [10, 48.6],
  ] as const) {
    m.box(0, 36, -33, w, y - 36, 4, wall)
    m.box(0, y, -33, w + 0.8, 0.6, 4.8, pale)
  }
  m.at(0, 0, 0, 180, () => {
    for (let i = -4; i <= 4; i++) {
      opening(m, i * 5, 13, 35.1, 3.2, 30.5 - Math.abs(i) * 3.4)
      opening(m, i * 5, 1, 35.1, 3, 8.4)
    }
  })
  // Two storeys of open gallery wrap the round front. Statues stand along its edge.
  const outer = 36,
    count = 30,
    turnBy = 200 / count
  const wide = 2 * outer * Math.tan((turnBy * Math.PI) / 360)
  for (let i = 0; i < count; i++)
    m.at(0, 0, 0, (i - (count - 1) / 2) * turnBy, () => {
      m.at(0, 0, outer, 0, () => arcade(m, wide, 16.4, wide - 1.05, 14.8, 1))
      m.box(0, 6.8, outer - 1.2, wide * 0.947, 0.9, 1.4, pale)
      m.box(0, 16.4, outer - 0.1, wide * 0.973, 0.7, 1.7, pale)
      m.box(0, 17.1, outer + 0.2, wide, 1, 0.3, wall)
      m.quad(
        [-wide * 0.487, 16.7, outer - 0.9],
        [wide * 0.487, 16.7, outer - 0.9],
        [wide * 0.346, 16.9, 25],
        [-wide * 0.346, 16.9, 25],
        zinc,
        Finish.lead,
      )
      if (i % 2 === 0) m.figure(wide / 2, 17.1, outer + 0.2, 2.6, pale)
    })
  // The foot of the gallery, where the garden begins to fall.
  m.turned(
    0,
    0,
    [
      [37, -9],
      [37, 0],
      [36.4, 0.1],
      [25, 0.1],
    ],
    48,
    band,
  )
}

// The pavilions at both ends of the hall, with a curved roof and four turrets.
function head(m: Mass) {
  m.box(0, 0, 0, 22.6, 18.4, 33, wall)
  m.box(0, 18.4, 0, 23.6, 1.2, 34, pale)
  for (const b of [0, 180])
    m.at(0, 0, 0, b, () => {
      for (const u of [-5.6, 0, 5.6]) {
        opening(m, u, 0.3, 16.6, 3.4, 6.2)
        opening(m, u, 8.4, 16.6, 3.6, 6.4)
      }
    })
  const steps = [
    [10.6, 15.8, 19.6],
    [9.9, 15.1, 22.6],
    [8.2, 13.4, 25.4],
    [5.4, 10.6, 27.4],
    [3.2, 8.4, 28],
  ]
  for (let i = 1; i < steps.length; i++) {
    const [a, b, y] = steps[i - 1],
      [c, d, h] = steps[i]
    m.quad([-a, y, b], [a, y, b], [c, h, d], [-c, h, d], zinc, Finish.slate)
    m.quad([a, y, -b], [-a, y, -b], [-c, h, -d], [c, h, -d], zinc, Finish.slate)
    m.quad([a, y, b], [a, y, -b], [c, h, -d], [c, h, d], zinc, Finish.slate)
    m.quad([-a, y, -b], [-a, y, b], [-c, h, d], [-c, h, -d], zinc, Finish.slate)
  }
  m.box(0, 28, 0, 6.6, 1.5, 17, zinc, Finish.lead, Finish.lead)
  m.roof(0, 29.5, 0, 7, 1.6, 17.4, 3, zinc, Finish.lead)
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      m.turned(
        a * 10.9,
        b * 16,
        [
          [1.2, 0],
          [1.2, 21.6],
          [1.5, 21.8],
          [1.1, 22.4],
          [0, 24],
        ],
        8,
        wall,
      )
}

// The middle line of a wing, from the plan of 1900, in metres from the hall.
const wing = [
  [62, -18],
  [88, -16],
  [117, -10.5],
  [144, -1],
  [167, 13],
  [184, 32],
  [194, 53.5],
]
function wings(m: Mass, side: number) {
  const add = (x: number, z: number, b: number, draw: () => void) => m.at(side * x, 0, z, side * b, draw)
  for (let i = 1; i < wing.length; i++) {
    const [[x, z], [X, Z]] = [wing[i - 1], wing[i]]
    const long = Math.hypot(X - x, Z - z)
    add((x + X) / 2, (z + Z) / 2, (Math.atan2(Z - z, X - x) * 180) / Math.PI, () => {
      m.box(0, 0, 0, long + 2, 11, 17, wall)
      // Neighbours overlap at the bends, so every other cornice is a little higher.
      m.box(0, 11, 0, long + 2, i % 2 ? 0.6 : 0.75, 17.8, pale)
      m.roof(0, 11.6, 0, long + 2, 2.6, 16, 0, zinc, Finish.lead)
      // A row of columns before the painted wall of the gallery.
      const bays = Math.round(long / 4.2)
      m.box(0, 6, 11, long + 1, 0.9, 5.4, pale)
      m.quad(
        [-long / 2 - 0.6, 6.9, 13.8],
        [long / 2 + 0.6, 6.9, 13.8],
        [long / 2 + 0.6, 8.2, 8.5],
        [-long / 2 - 0.6, 8.2, 8.5],
        zinc,
        Finish.lead,
      )
      m.box(0, 0.6, 8.55, long + 1, 5.2, 0.1, 0x6d4a3b)
      m.box(0, 0, 11, long + 1, 0.6, 5.6, band)
      for (let k = 0; k < bays; k++) {
        const u = (k - (bays - 1) / 2) * (long / bays)
        m.column(u, 0.6, 13.2, 0.3, 5.4, pale, 6)
        m.box(u, 8.8, 8.55, 2.5, 1.2, 0.12, band)
        if (k % 2) m.figure(u, 11.6, 8.4, 2.2, pale)
      }
    })
  }
  for (const [x, z, b] of [
    [117, -10.5, 14],
    [167, 13, 40],
  ])
    add(x, z, b, () => {
      m.box(0, 0, 3, 10, 13.4, 25, wall)
      m.box(0, 13.4, 3, 10.8, 0.9, 25.8, pale)
      opening(m, 0, 0.4, 15.6, 5, 9.4)
      m.turned(
        0,
        9,
        [
          [4.7, 14.3],
          [4.7, 15.2],
          [4.3, 17.4],
          [2.9, 19.2],
          [0.7, 20.2],
          [0.1, 22],
        ],
        8,
        zinc,
        Finish.lead,
      )
    })
  add(202, 61, 0, () => {
    m.box(0, -6, 0, 27, 21, 14, wall)
    m.box(0, 15, 0, 28, 1, 15, pale)
    m.box(0, -6, 1, 13, 25, 16, wall)
    m.box(0, 19, 1, 14, 1, 17, pale)
    opening(m, 0, -5, 9.1, 7.6, 17)
    m.turned(
      0,
      1,
      [
        [6.2, 20],
        [6.2, 21.4],
        [5.7, 24.4],
        [3.9, 27],
        [1, 28.4],
        [0.1, 32],
      ],
      8,
      zinc,
      Finish.lead,
    )
  })
}

export function trocadero(m: Mass) {
  m.at(hall.x, floor, hall.z, hall.bearing, () => {
    hillside(m)
    // In A73796X the lantern stands before the left tower. That puts the hall 14 m
    // nearer to the towers than the small plan has it.
    m.at(0, 0, -14, 0, () => theHall(m))
    for (const s of [-1, 1]) {
      m.at(s * 32, 0, -45, 0, () => tower(m))
      m.at(s * 51.6, 0, -25, 0, () => head(m))
      wings(m, s)
    }
  })
}
