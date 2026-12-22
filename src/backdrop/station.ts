import { Shape } from 'three'
import { Finish, type Mass } from './mass.ts'

// The Gare des Invalides kept working in the middle of the exposition, shut
// off behind the shopping galleries. Positions from the vertical photograph
// A-145_0002, forms from A-144_0025 (IGN, 24 May 1925). The tracks lay in a
// cutting. They stand at grade here, where only the air has a view of them.
const stone = 0xcdbfa5,
  pale = 0xd9ccb3,
  lead = 0x767e82,
  zinc = 0x8d9495,
  ballast = 0x453d35,
  steel = 0x9a9995,
  paving = 0x8d877b

// The booking hall of 1900, one tall storey of arches under a balustrade.
function hall(m: Mass) {
  const x = 99.6,
    from = 122,
    to = 220,
    wide = 22.6
  const middle = (from + to) / 2,
    long = to - from,
    high = 9.4
  m.box(x, 0, middle, wide, 0.9, long, stone)
  m.box(x, 0.9, middle, wide - 0.6, high - 0.9, long - 0.6, stone)
  m.box(x, high, middle, wide + 0.7, 0.5, long + 0.7, pale)
  for (const s of [-1, 1]) {
    m.box(x + (s * wide) / 2, high + 0.5, middle, 0.3, 1, long, pale)
    m.box(x, high + 0.5, middle + (s * long) / 2, wide, 1, 0.3, pale)
  }
  const arch = new Shape()
  arch.moveTo(-2.05, 0)
  arch.lineTo(2.05, 0)
  arch.lineTo(2.05, 5)
  arch.absarc(0, 5, 2.05, 0, Math.PI, false)
  const rim = new Shape()
  rim.moveTo(-2.5, 0)
  rim.lineTo(2.5, 0)
  rim.lineTo(2.5, 5)
  rim.absarc(0, 5, 2.5, 0, Math.PI, false)
  rim.lineTo(-2.5, 0)
  // The opening reaches the sill, so it is part of the outline. A hole that
  // touches the edge is filled in wrongly, with a triangle across the glass.
  rim.lineTo(-2.05, 0)
  rim.lineTo(-2.05, 5)
  rim.absarc(0, 5, 2.05, Math.PI, 0, true)
  rim.lineTo(2.05, 0)
  const bay = (u: number) =>
    m.at(u, 0.9, 0, 0, () => {
      m.slab(arch, 0.06, 0.1, 0x2a3032, Finish.window, 8)
      m.slab(rim, 0.14, 0.32, pale, Finish.stone, 8)
      m.box(0, 7.1, 0.3, 0.7, 0.9, 0.4, pale)
    })
  const bays = 16
  for (const [side, bearing] of [
    [1, -90],
    [-1, 90],
  ])
    m.at(x + side * (wide / 2 - 0.3), 0, middle, bearing, () => {
      for (let i = 0; i < bays; i++) bay((i - (bays - 1) / 2) * (long / bays))
      for (let i = 0; i <= bays; i++) {
        const u = (i - bays / 2) * (long / bays) * 0.995
        m.box(u, 0.9, 0.25, 0.7, high - 1, 0.5, pale)
        m.turned(
          u,
          0.3,
          [
            [0.3, high + 1.5],
            [0.42, high + 2],
            [0.08, high + 2.6],
          ],
          6,
          pale,
        )
      }
    })
  for (const [side, bearing] of [
    [1, 0],
    [-1, 180],
  ])
    m.at(x, 0, middle + side * (long / 2 - 0.3), bearing, () => {
      for (const u of [-6.6, 0, 6.6]) bay(u)
      for (const u of [-10.6, -3.3, 3.3, 10.6]) m.box(u, 0.9, 0.25, 0.8, high - 1, 0.5, pale)
    })
  // A low lead roof, broken near both ends by glazed bays.
  m.at(x, 0, 0, 90, () => {
    for (const [a, b, glass] of [
      [122.6, 129.6, 0],
      [130, 141, 1],
      [141.4, 200.6, 0],
      [201, 212, 1],
      [212.4, 219.4, 0],
    ])
      m.roof(
        (a + b) / 2,
        high + 0.5,
        0,
        b - a,
        glass ? 1.9 : 1.6,
        wide - 2,
        0.6,
        lead,
        glass ? Finish.glassRoof : Finish.lead,
      )
  })
}

// One track from west to east, on a bed of sleepers.
function track(m: Mass, x0: number, z0: number, x1: number, z1: number, y = 0.1) {
  const long = Math.hypot(x1 - x0, z1 - z0),
    ux = (x1 - x0) / long,
    uz = (z1 - z0) / long
  const strip = (off: number, half: number, at: number, color: number, finish: Finish) => {
    const p = (x: number, z: number, s: number): [number, number, number] => [
      x - uz * (off + s * half),
      at,
      z + ux * (off + s * half),
    ]
    m.quad(p(x0, z0, 1), p(x1, z1, 1), p(x1, z1, -1), p(x0, z0, -1), color, finish)
  }
  strip(0, 1.3, y, 0x54483b, Finish.lead)
  for (const s of [-0.75, 0.75]) strip(s, 0.07, y + 0.12, steel, Finish.iron)
}
function carriage(m: Mass, x: number, z: number, bearing: number, color: number) {
  m.at(x, 0, z, bearing, () => {
    m.box(0, 0.5, 0, 17, 0.7, 2.3, 0x26241f)
    m.box(0, 1.2, 0, 17.6, 2.2, 2.9, color, Finish.iron)
    m.box(0, 2.2, 0, 16.8, 0.75, 2.94, 0x1c2022, Finish.window)
    m.roof(0, 3.4, 0, 17.8, 0.5, 3, 0.4, 0x5d6161, Finish.lead)
  })
}

export function station(m: Mass) {
  hall(m)
  const floor = (x0: number, z0: number, x1: number, z1: number, color: number, y = 0.05) =>
    m.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], color, Finish.iron)
  // East: the platforms below the hall, seen through a row of openings.
  floor(69.4, 124, 88.3, 220, 0x5d5a54)
  for (const [z, deep] of [
    [135.5, 10],
    [154.5, 6],
    [167.6, 2.2],
    [177, 2.2],
    [190, 6],
    [205, 8],
    [214, 4],
  ]) {
    floor(69.6, z - deep / 2, 84, z + deep / 2, 0x211f1d, 0.09)
    if (deep > 4) track(m, 69.6, z, 84, z, 0.12)
    for (const s of [-1, 1]) m.box(76.8, 0, z + (s * deep) / 2, 14.6, 1, 0.25, stone)
  }
  m.box(69.9, 0, 172, 0.3, 2.6, 96.6, stone)
  for (const z of [123.6, 220.2]) m.box(78.7, 0, z, 18.8, 3.2, 0.5, stone)

  // West: the approach tracks fan out from under the street.
  floor(-120.3, 133.2, -69, 221.6, ballast)
  const lines: [number, number, number, number][] = [
    [-120, 135.6, -69, 137],
    [-120, 138.8, -69, 142.4],
    [-120, 142, -69, 150.6],
    [-120, 145, -69, 156.4],
    [-120, 148, -69, 164.4],
    [-120, 151, -69, 172],
    [-117, 158, -69, 187.4],
    [-113, 163.5, -69, 193.6],
    [-108, 171, -69, 199.4],
    [-107, 180, -69, 203.4],
    [-106, 208.8, -69, 208.8],
    [-106, 212.6, -69, 212.6],
    [-106, 219, -69, 219],
  ]
  for (const line of lines) track(m, ...line)
  // Platforms between pairs of tracks.
  const slab = (x0: number, z0: number, x1: number, z1: number, half: number) => {
    const y = 0.95
    m.quad([x0, y, z0 + half], [x1, y, z1 + half], [x1, y, z1 - half], [x0, y, z0 - half * 0.5], paving)
    m.quad([x0, 0, z0 + half], [x1, 0, z1 + half], [x1, y, z1 + half], [x0, y, z0 + half], stone)
    m.quad(
      [x1, 0, z1 - half],
      [x0, 0, z0 - half * 0.5],
      [x0, y, z0 - half * 0.5],
      [x1, y, z1 - half],
      stone,
    )
  }
  slab(-108, 141.4, -69, 146.6, 2.1)
  slab(-104, 149.2, -69, 160.4, 2)
  slab(-118, 154, -69, 179.6, 2.6)
  slab(-104, 215.8, -69, 215.8, 1.8)
  // A footbridge, the goods office and the wall towards the gardens.
  m.box(-92.2, 5.2, 152, 2.6, 0.3, 37, 0x57534c, Finish.iron, Finish.lead)
  for (const s of [-1, 1]) m.box(-92.2 + s * 1.3, 5.5, 152, 0.12, 1.2, 37, 0x3b3f3d, Finish.iron)
  for (const z of [139, 147, 158, 168]) m.box(-92.2, 0, z, 0.5, 5.2, 0.5, 0x3b3f3d, Finish.iron)
  m.box(-115.6, 0, 196, 9.2, 5.6, 50, stone, Finish.facade)
  m.box(-115.6, 5.6, 196, 9.9, 0.4, 50.7, pale)
  m.at(-115.6, 0, 196, 90, () => m.roof(0, 6, 0, 50.4, 1.5, 9.6, 1, zinc, Finish.lead))
  m.box(-90, 0, 222, 42, 3.4, 0.5, stone)
  m.box(-120.4, 0, 152, 0.5, 3.4, 38, stone)
  for (const [x, z, bearing, color] of [
    [-81, 151, 12.6, 0x33413a],
    [-99, 144.7, 12.6, 0x33413a],
    [-80, 157.6, 17.8, 0x4a3127],
    [-84, 189.4, 34.4, 0x4a3127],
    [-93, 212.6, 0, 0x33413a],
    [-75, 212.6, 0, 0x33413a],
    [-91, 219, 0, 0x57524a],
  ])
    carriage(m, x, z, bearing, color)
}
