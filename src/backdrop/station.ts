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

// The booking hall of 1900: one low storey of arches under a balustrade with
// urns. pc-esplanade-night-2 looks along its west front. Laid on the wall that
// the air photograph gives, the arches come out 5.04 m apart, even about the
// clock, and the front 97.6 m long, which is the length seen from the air.
// The same clock, urns and arches show over the roof on the east side.
const front = {
  middle: 171.6,
  bay: 5.04,
  // Arched windows either side of the one under the clock.
  aside: 5,
  spring: 3,
  radius: 1.6,
  // Pavilion with a carved arch near each end, and the last window beyond it.
  arch: 35.75,
  last: 44.1,
  cornice: 7.3,
  rail: 8.85,
} as const
function hall(m: Mass) {
  const x = 99.6,
    from = 122.8,
    to = 220.4,
    wide = 22.6
  const { middle, bay: step, aside, spring, radius, cornice: high, rail } = front,
    long = to - from
  m.box(x, 0, middle, wide, 0.7, long, stone)
  m.box(x, 0.7, middle, wide - 0.6, high - 0.7, long - 0.6, stone)
  m.box(x, high - 0.75, middle, wide - 0.3, 0.14, long - 0.3, pale)
  m.box(x, high - 0.22, middle, wide + 0.1, 0.22, long + 0.1, pale)
  m.box(x, high, middle, wide + 0.9, 0.28, long + 0.9, pale)
  const outline = (r: number, foot: number) => {
    const q = new Shape()
    q.moveTo(-r, foot)
    q.lineTo(r, foot)
    q.lineTo(r, spring)
    q.absarc(0, spring, r, 0, Math.PI, false)
    return q
  }
  // The opening reaches the sill, so it is part of the outline. A hole that
  // touches the edge is filled in wrongly, with a triangle across the glass.
  const ring = (r: number, R: number, foot: number, y: number = spring) => {
    const q = new Shape()
    q.moveTo(-R, foot)
    q.lineTo(-R, y)
    q.absarc(0, y, R, Math.PI, 0, true)
    q.lineTo(R, foot)
    q.lineTo(r, foot)
    q.lineTo(r, y)
    q.absarc(0, y, r, 0, Math.PI, false)
    q.lineTo(-r, foot)
    return q
  }
  const glass = outline(radius, 0.9),
    rim = ring(radius, radius + 0.42, 0.7)
  const inner = ring(radius * 0.55, radius * 0.55 + 0.1, spring)
  const window = (u: number) =>
    m.at(u, 0, 0, 0, () => {
      m.slab(glass, 0.05, 0.1, 0x2a3032, Finish.window, 10)
      m.slab(rim, 0.14, 0.3, pale, Finish.stone, 10)
      // Fanlight: a transom, an inner arch and the bars between.
      m.box(0, spring - 0.08, 0.15, 2 * radius, 0.16, 0.12, 0x5d5a50)
      m.slab(inner, 0.12, 0.1, 0x5d5a50, Finish.stone, 8)
      for (const v of [-0.55, 0.55]) m.box(v, 0.9, 0.15, 0.09, spring - 0.9, 0.1, 0x5d5a50)
      m.box(0, spring + radius - 0.05, 0.3, 0.55, 0.75, 0.4, pale)
    })
  // A wide urn with two handles and a tall lid: from the air a cross.
  const urn = (u: number, z: number, size: number, y = rail + 0.12) => {
    m.turned(
      u,
      z,
      (
        [
          [0.3, 0],
          [0.3, 0.14],
          [0.13, 0.24],
          [0.13, 0.42],
          [0.4, 0.66],
          [0.5, 0.92],
          [0.42, 1.06],
          [0.26, 1.12],
          [0.2, 1.3],
          [0.22, 1.48],
          [0.1, 1.62],
          [0.02, 1.78],
        ] as [number, number][]
      ).map(([r, h]) => [r * size, y + h * size]),
      12,
      pale,
    )
    for (const s of [-1, 1]) {
      m.box(u + s * 0.6 * size, y + 0.84 * size, z, 0.1 * size, 0.42 * size, 0.14 * size, pale)
      m.box(u + s * 0.5 * size, y + 0.84 * size, z, 0.2 * size, 0.1 * size, 0.14 * size, pale)
      m.box(u + s * 0.44 * size, y + 1.16 * size, z, 0.4 * size, 0.1 * size, 0.14 * size, pale)
    }
  }
  // Balustrade between pedestals, from a to b along the edge.
  const balusters = (a: number, b: number) => {
    const w = b - a,
      n = Math.max(2, Math.round(w / 0.36))
    m.box((a + b) / 2, high + 0.28, 0, w, 0.24, 0.42, pale)
    m.box((a + b) / 2, rail - 0.2, 0, w, 0.2, 0.46, pale)
    for (let i = 0; i < n; i++) {
      const u = a + ((i + 0.5) / n) * w
      // Every fourth one is a solid block.
      const solid = i % 5 === 2
      m.box(u, high + 0.52, 0, solid ? 0.34 : 0.15, rail - 0.2 - high - 0.52, solid ? 0.34 : 0.17, pale)
    }
  }
  const pedestal = (u: number, size: number) => {
    m.box(u, high + 0.28, 0.02, 0.85 * size, rail - high - 0.2, 0.62, pale)
    m.box(u, rail + 0.02, 0.02, 1.0 * size, 0.12, 0.74, pale)
    urn(u, 0.02, size, rail + 0.12)
  }
  const cartouche = 3.75
  for (const [side, bearing] of [
    [1, -90],
    [-1, 90],
  ])
    m.at(x + side * (wide / 2 - 0.3), 0, middle, bearing, () => {
      for (let i = -aside; i <= aside; i++) window(i * step)
      const stops = [2.95]
      for (let i = 1; i < aside; i++) {
        const u = (i + 0.5) * step
        stops.push(u)
        for (const s of [-1, 1]) pedestal(s * u, 1)
      }
      stops.push(28.5, front.arch - cartouche)
      for (const s of [-1, 1]) {
        for (let k = 1; k < stops.length; k++)
          balusters(
            ...((s > 0 ? [stops[k - 1], stops[k]] : [-stops[k], -stops[k - 1]]) as [number, number]),
          )
        balusters(
          ...((s > 0 ? [front.arch + cartouche, long / 2] : [-long / 2, -front.arch - cartouche]) as [
            number,
            number,
          ]),
        )
        window(s * front.last)
        for (const u of [28.5, 40.9, 47.6]) pedestal(s * u, 1.25)
        // The end pavilion stands out, in deep courses, under a carved arch.
        const u = s * front.arch
        for (const v of [-1, 1])
          for (let k = 0; k < 9; k++) m.box(u + v * 3.05, 0.7 + k * 0.66, 0.3, 1.5, 0.6, 0.5, stone)
        m.box(u, 0.9, 0.1, 2.9, 4.1, 0.1, 0x2a3032, Finish.window)
        for (const v of [-0.48, 0.48]) m.box(u + v, 0.9, 0.18, 0.1, 4.1, 0.1, 0x5d5a50)
        m.box(u, 3.2, 0.18, 2.9, 0.14, 0.1, 0x5d5a50)
        for (const v of [-1, 1]) m.box(u + v * 1.62, 0.7, 0.3, 0.34, 4.5, 0.4, pale)
        m.box(u, 5.0, 0.35, 3.9, 0.3, 0.55, pale)
        m.at(u, 0, 0, 0, () => {
          const half = new Shape()
          half.moveTo(-cartouche + 0.3, 6.35)
          half.absarc(0, 6.35, cartouche - 0.3, Math.PI, 0, true)
          m.slab(half, 0.05, 0.55, stone, Finish.stone, 16)
          m.slab(ring(cartouche - 0.75, cartouche, 6.2, 6.35), 0.1, 0.85, pale, Finish.stone, 16)
          m.slab(ring(cartouche - 1.25, cartouche - 1.05, 6.2, 6.35), 0.1, 0.65, pale, Finish.stone, 14)
          // A shield between two sprays, too dark on the plate to copy.
          const shield = (k: number) => {
            const q = new Shape()
            q.moveTo(0, 7.75 - 1.15 * k)
            q.bezierCurveTo(0.75 * k, 7.75 - 0.75 * k, 0.8 * k, 7.75, 0.7 * k, 7.75 + 0.85 * k)
            q.quadraticCurveTo(0.35 * k, 7.75 + 0.7 * k, 0, 7.75 + 1.05 * k)
            q.quadraticCurveTo(-0.35 * k, 7.75 + 0.7 * k, -0.7 * k, 7.75 + 0.85 * k)
            q.bezierCurveTo(-0.8 * k, 7.75, -0.75 * k, 7.75 - 0.75 * k, 0, 7.75 - 1.15 * k)
            return q
          }
          m.slab(shield(1.12), 0.42, 0.24, pale, Finish.stone, 10)
          m.slab(shield(0.86), 0.54, 0.14, stone, Finish.stone, 10)
          for (const s of [-1, 1])
            for (let k = 0; k < 7; k++) {
              const a = 0.25 + k * 0.17
              const r = 2.15 - 0.03 * k
              const leaf = new Shape()
              const cx = s * r * Math.cos(a),
                cy = 6.75 + r * Math.sin(a),
                t = a + Math.PI / 2 + (k % 2 ? 0.5 : -0.5)
              const dx = s * Math.cos(t),
                dy = Math.sin(t)
              leaf.moveTo(cx - dx * 0.08, cy - dy * 0.08)
              leaf.quadraticCurveTo(
                cx + dx * 0.25 - dy * 0.16,
                cy + dy * 0.25 + dx * 0.16,
                cx + dx * 0.55,
                cy + dy * 0.55,
              )
              leaf.quadraticCurveTo(
                cx + dx * 0.25 + dy * 0.16,
                cy + dy * 0.25 - dx * 0.16,
                cx - dx * 0.08,
                cy - dy * 0.08,
              )
              m.slab(leaf, 0.42, 0.2, pale, Finish.stone, 5)
            }
        })
        urn(u, 0.3, 0.85, 10.05)
      }
      // The clock breaks the balustrade over the middle window.
      m.at(0, 0, 0, 0, () => {
        const gable = new Shape()
        gable.moveTo(-2.95, high + 0.28)
        gable.lineTo(2.95, high + 0.28)
        gable.lineTo(2.75, 9.1)
        gable.quadraticCurveTo(1.75, 9.3, 1.6, 10.3)
        gable.quadraticCurveTo(0.9, 11.3, 0, 11.35)
        gable.quadraticCurveTo(-0.9, 11.3, -1.6, 10.3)
        gable.quadraticCurveTo(-1.75, 9.3, -2.75, 9.1)
        m.slab(gable, -0.25, 0.6, stone, Finish.stone, 10)
        const disc = (r: number) => {
          const q = new Shape()
          q.absarc(0, 9.95, r, 0, 2 * Math.PI, false)
          return q
        }
        m.slab(disc(1.12), 0.3, 0.16, pale, Finish.stone, 20)
        m.slab(disc(0.92), 0.44, 0.04, 0xf0eadb, Finish.stone, 20)
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * 2 * Math.PI
          m.box(0.76 * Math.sin(a), 9.95 + 0.76 * Math.cos(a) - 0.06, 0.49, 0.06, 0.13, 0.02, 0x23211d)
        }
        // Half past eleven, the night of the plate as far as it can be read.
        m.box(0, 9.3, 0.5, 0.05, 0.65, 0.02, 0x23211d)
        for (const [v, h] of [
          [-0.03, 0.05],
          [-0.07, 0.2],
          [-0.11, 0.35],
        ])
          m.box(v, 9.95 + h - 0.05, 0.5, 0.08, 0.18, 0.02, 0x23211d)
        for (const v of [-1, 1]) urn(v * 1.95, 0.05, 0.75, 9.95)
        urn(0, 0.05, 1.05, 11.3)
      })
    })
  for (const [side, bearing] of [
    [1, 0],
    [-1, 180],
  ])
    m.at(x, 0, middle + side * (long / 2 - 0.3), bearing, () => {
      for (const u of [-7, 0, 7]) window(u)
      for (const u of [-10.6, -3.5, 3.5, 10.6]) m.box(u, 0.7, 0.25, 0.8, high - 0.9, 0.5, pale)
      balusters(-wide / 2, wide / 2)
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
        high + 0.3,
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
