import { Shape } from 'three'
import { Finish, Mass } from './mass.ts'

// A45492 has the whole Hôtel far darker than the pavilions in front of it.
const stone = 0x96876f,
  pale = 0xa8997f,
  slate = 0x3a3f47,
  // Last regilded in 1869. Postcard 696 shows a dome darker than the sky in
  // every part, so the leaf is dull and the lead has weathered.
  gilt = 0x8f6f3a,
  lead = 0x4c4e4c,
  bronze = 0x4b5247,
  dark = 0x25282a

// West half of the lawns painted by tools/parisCity.py.
const lawns: [number, number][][] = [
  [
    [-92, 647],
    [-31.3, 637.2],
    [-29, 642.4],
    [-92, 714],
  ],
  [
    [-20, 647],
    [-55.6, 718],
    [-86, 718],
  ],
  [
    [-9.8, 650],
    [-9.8, 718],
    [-50.6, 718],
  ],
]

// Hôtel des Invalides from the esplanade. The north front, court ranges and
// church follow the published overall dimensions: a 196 m front, and a dome
// about 107 m to the tip of its spire. The small ornament is interpretive.
// Positions follow IGN's outlines: the front at z = 731, the dome at 964.
export function invalides(m: Mass) {
  forecourt(m)
  m.at(-4.6, 0, 63, 0, () => hotel(m))
}

// Moat, battery and gate, measured on the vertical photograph A-145_0002.
function forecourt(m: Mass) {
  const axis = -1.8
  const both = (x: number) => [x, 2 * axis - x]
  const outer: [number, number][] = [
    [-112.8, 722],
    [-112.8, 626.5],
    [-52, 616.3],
    [-52, 607],
    [-7.6, 607],
  ]
  const inner: [number, number][] = [
    [-104.3, 722],
    [-104.3, 633],
    [-43.5, 623],
    [-43.5, 617],
    [-15.3, 617],
  ]
  for (const side of [0, 1]) {
    const at = ([x, z]: [number, number], y: number): [number, number, number] => [both(x)[side], y, z]
    for (let i = 1; i < outer.length; i++) {
      const [a, b, c, d] = [outer[i - 1], outer[i], inner[i], inner[i - 1]]
      // The ditch was grassed and lay in shade. Its floor is drawn at grade.
      const floor = [at(d, 0.04), at(c, 0.04), at(b, 0.04), at(a, 0.04)]
      if (!side) floor.reverse()
      m.quad(floor[3], floor[2], floor[1], floor[0], 0x4a4c34, Finish.iron)
      for (const [p, q] of [
        [a, b],
        [d, c],
      ])
        m.beam(at(p, 0.45), at(q, 0.45), 0.9, pale, Finish.stone)
    }
    for (const [x, z] of [
      [-95, 637],
      [-86.5, 635.6],
      [-78, 634.2],
      [-69, 632.8],
      [-60, 631.3],
      [-51, 629.8],
      [-35, 621.5],
      [-27, 621.5],
    ]) {
      const u = both(x)[side]
      m.box(u, 0, z, 3.2, 0.3, 4.2, pale)
      m.box(u, 0.3, z + 0.4, 0.9, 0.7, 2.2, 0x4b4a40, Finish.iron)
      m.beam([u, 1.2, z + 1.4], [u, 1.6, z - 2.2], 0.45, 0x5b6255, Finish.iron)
    }
    // Lodges beside the gate, under a stepped stone cap and a trophy. The
    // photograph from the roof, 101069, shows carved panels on their faces.
    // Its axis lies a little east of the ditch in pc-esplanade-day.
    const gate = -0.2,
      pair = (x: number) => [gate - x, gate + x]
    const u = pair(9.05)[side]
    m.box(u, 0, 620, 5.5, 0.7, 5.5, pale)
    m.box(u, 0.7, 620, 4.9, 3.5, 4.9, 0xcfc4ae)
    m.box(u, 1.2, 622.5, 2.6, 2.3, 0.12, 0xa89c86)
    m.box(u, 4.2, 620, 5.7, 0.42, 5.7, pale)
    m.box(u, 4.62, 620, 4.7, 0.55, 4.7, 0xcfc4ae)
    m.box(u, 5.17, 620, 3.6, 0.5, 3.6, pale)
    m.box(u, 5.67, 620, 1.9, 0.4, 1.9, 0xcfc4ae)
    for (const cx of [-1, 1])
      for (let k = 0; k < 6; k++) m.box(u + cx * 2.1, 0.78 + k * 0.57, 620, 0.95, 0.4, 5.12, pale)
    m.turned(
      u,
      620,
      [
        [0.75, 6.05],
        [0.85, 6.5],
        [0.45, 7],
        [0.5, 7.3],
        [0.1, 7.7],
      ],
      8,
      bronze,
      Finish.iron,
    )
    for (let x = 2.9; x < 6.4; x += 0.5) m.box(pair(x)[side], 0, 618, 0.07, 3.4, 0.07, dark, Finish.iron)
    m.beam([pair(6.5)[side], 3.1, 618], [pair(2.3)[side], 3.1, 618], 0.1, dark)
    for (const [x, w] of [
      [2.75, 0.62],
      [6.55, 0.45],
    ])
      m.box(pair(x)[side], 0, 618, w, x < 3 ? 4.8 : 3.9, 0.5, dark, Finish.iron)
    // The iron arch over the drive, with its shoulders and the crest above.
    const crest = [
      [2.95, 4.7],
      [2.6, 5.35],
      [1.75, 5.6],
      [1.05, 5.75],
      [0.62, 6.5],
      [0, 6.95],
    ]
    for (let i = 1; i < crest.length; i++) {
      const [[x, y], [q, r]] = [crest[i - 1], crest[i]]
      m.beam([pair(x)[side], y, 618], [pair(q)[side], r, 618], 0.34, dark, Finish.iron)
    }
    m.beam([pair(1.05)[side], 5.7, 618], [gate, 5.95, 618], 0.24, dark, Finish.iron)
    // A heavy gun on each side of the drive, its split trail toward the lawns
    // and its barrel toward the gate, as in pc-esplanade-day.
    const g = both(-23.6)[side],
      east = side ? -1 : 1
    for (const s of [-1, 1]) {
      m.at(g, 0.78, 628 + s * 0.95, 0, () => {
        const rim = (k: number): [number, number, number] => {
          const t = (k / 14) * 2 * Math.PI
          return [0.72 * Math.cos(t), 0.72 * Math.sin(t), 0]
        }
        for (let k = 0; k < 14; k++) {
          m.beam(rim(k), rim(k + 1), 0.17, dark, Finish.iron)
          if (k % 2) m.beam([0, 0, 0], rim(k), 0.08, bronze, Finish.iron)
        }
        m.box(0, -0.16, 0, 0.32, 0.32, 0.3, dark, Finish.iron)
      })
      // Trail legs with a spade at the end.
      m.beam([g, 0.95, 628 + s * 0.45], [g - east * 6.6, 0.22, 628 + s * 2.1], 0.36, bronze, Finish.iron)
      m.box(g - east * 6.7, 0, 628 + s * 2.1, 0.3, 0.6, 0.8, dark, Finish.iron)
    }
    m.box(g, 0.7, 628, 1.3, 0.75, 1.1, bronze, Finish.iron)
    m.box(g - east * 0.2, 1.3, 628, 2.3, 0.5, 0.62, dark, Finish.iron)
    m.beam([g - east * 1.6, 1.86, 628], [g + east * 1.9, 2.12, 628], 0.52, bronze, Finish.iron)
    m.beam([g + east * 1.8, 2.12, 628], [g + east * 4.4, 2.32, 628], 0.3, bronze, Finish.iron)
    // Ten captured mortars in a rank, and the wheels of the last one.
    for (let k = 0; k < 10; k++) {
      const x = both(-20.6 + k * 0.78)[side]
      m.beam([x, 0.3, 625.4], [x + east * 0.35, 1.15, 624.2], 0.32, 0x7a7f74, Finish.iron)
      m.box(x, 0, 625.2, 0.5, 0.26, 1.3, dark, Finish.iron)
    }
    // Low iron railings and clipped yews follow the edge of every lawn.
    for (const lawn of lawns)
      lawn.forEach(([x, z], i) => {
        const [p, q] = lawn[(i + 1) % lawn.length]
        const long = Math.hypot(p - x, q - z)
        const spot = (d: number, inwards: number): [number, number] => {
          const cx = lawn.reduce((t, c) => t + c[0], 0) / lawn.length,
            cz = lawn.reduce((t, c) => t + c[1], 0) / lawn.length
          const nx = -(q - z) / long,
            nz = (p - x) / long,
            way = Math.sign((cx - x) * nx + (cz - z) * nz) * inwards
          return [both(x + ((p - x) * d) / long + nx * way)[side], z + ((q - z) * d) / long + nz * way]
        }
        for (const y of [0.45, 0.9]) {
          const [e, f] = spot(0, -0.3),
            [g, h] = spot(long, -0.3)
          m.beam([e, y, f], [g, y, h], 0.05, dark)
        }
        for (let d = 0; d < long; d += 2.6) {
          const [e, f] = spot(d, -0.3)
          m.beam([e, 0, f], [e, 0.95, f], 0.06, dark)
        }
        for (let d = 4; d < long - 2; d += 8.5) {
          const [e, f] = spot(d, 1.1)
          m.turned(
            e,
            f,
            [
              [0.25, 0],
              [0.52, 0.22],
              [0.34, 0.85],
              [0.04, 1.4],
            ],
            7,
            0x26301d,
            Finish.iron,
          )
        }
      })
  }
}

function hotel(m: Mass) {
  m.at(0, 0, 668, 180, () => {
    // Local +z faces the river. The front has three storeys under slate.
    m.box(0, 0, -8, 196, 17.4, 16, stone, Finish.facade)
    m.box(0, 17.4, -8, 197.4, 0.9, 17.4, pale)
    m.roof(0, 18.3, -8, 196, 8.5, 16.4, 7, slate)
    for (const s of [-1, 1]) {
      m.box(s * 92, 0, -7.4, 15, 18.6, 18.4, stone, Finish.facade)
      m.box(s * 92, 18.6, -7.4, 16, 0.9, 19.4, pale)
      m.roof(s * 92, 19.5, -7.4, 15, 8.4, 18.4, 6.5, slate)
    }
    // Stone dormers dressed as suits of armour above every other bay.
    for (let i = -19; i <= 19; i++) {
      if (Math.abs(i) < 3) continue
      const x = i * 4.3
      m.box(x, 18.2, -0.7, 2, 2.6, 1.9, pale)
      m.box(x, 18.8, 0.3, 1, 1.4, 0.1, 0x2a2f33, Finish.window)
      if (i % 2) m.figure(x, 20.8, -0.7, 1.8, pale)
      else m.roof(x, 20.8, -0.7, 2.4, 0.9, 2.1, 0.4, slate)
    }
    // Chimney stacks on the ridge, sighted in A45492 and mirrored where a
    // lamp hides one. The innermost pair climbs the slope from lower down.
    for (const x of [21.7, 49.6, 57, 66, 73, 80.7])
      for (const s of [-1, 1]) {
        const foot = x < 30 ? 21 : 25
        m.box(s * x, foot, -7.6, 1.7, 28.6 - foot, 2.6, 0x7b6c58)
        m.box(s * x, 28.6, -7.6, 2, 0.3, 2.9, pale)
        for (const z of [-8.4, -7.6, -6.8]) m.box(s * x, 28.9, z, 0.36, 0.8, 0.36, 0x7a4a34)
      }
    // The great portal under a semicircular pediment.
    m.box(0, 0, -6, 21, 19.2, 14, stone)
    const wall = new Shape()
    wall.moveTo(-10.5, 0)
    wall.lineTo(-4, 0)
    wall.lineTo(-4, 8.6)
    wall.absarc(0, 8.6, 4, Math.PI, 0, true)
    wall.lineTo(4, 0)
    wall.lineTo(10.5, 0)
    wall.lineTo(10.5, 19.2)
    wall.lineTo(-10.5, 19.2)
    m.slab(wall, 1.45, 0.9, stone)
    m.box(0, 0, 1.02, 5, 7.2, 0.12, 0x3b3129, Finish.iron)
    m.box(0, 7.4, 1.04, 7.4, 0.5, 0.4, pale)
    m.box(0, 13.9, 1.9, 7, 0.5, 0.5, pale)
    for (const s of [-1, 1]) {
      m.box(s * 5.4, 2.6, 1.95, 1.7, 4.2, 0.1, 0x6e6353)
      m.box(s * 5.4, 9.2, 1.95, 1.7, 3.6, 0.1, 0x2a2f33, Finish.window)
    }
    m.box(0, 17.6, 1.6, 22.4, 0.7, 2.8, pale)
    m.box(0, 18.3, 1.8, 23, 0.7, 3.4, stone)
    for (const x of [-9, -6.6, 6.6, 9]) m.column(x, 0.6, 2.5, 0.62, 17, pale)
    // The arch springs at 15.7 m and its crown just clears the roof (A45492).
    // Mouldings step in to a deep, shaded field.
    const steps = 24
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI,
        b = ((i + 1) / steps) * Math.PI
      const at = (t: number, r: number, z: number): [number, number, number] => [
        -Math.cos(t) * r,
        15.7 + Math.sin(t) * r,
        z,
      ]
      const band = (r: number, q: number, z: number, tint: number) =>
        m.quad(at(b, r, z), at(a, r, z), at(a, q, z), at(b, q, z), tint)
      band(11.6, 10.9, 2.9, pale)
      band(10.9, 10.2, 2.5, stone)
      band(10.2, 9.5, 2.8, pale)
      // Coffers follow the inside of the arch.
      m.quad(
        at(b, 9.5, 2.8),
        at(a, 9.5, 2.8),
        at(a, 9.2, 1.1),
        at(b, 9.2, 1.1),
        i % 2 ? 0x453f36 : 0x5d5549,
      )
      m.quad(at(b, 9.2, 1.1), at(a, 9.2, 1.1), [0, 15.7, 1.1], [0, 15.7, 1.1], 0x4c463c)
      m.quad(at(a, 11.6, 2.9), at(b, 11.6, 2.9), at(b, 11.6, -12), at(a, 11.6, -12), slate, Finish.slate)
    }
    // Louis XIV on horseback, in high relief between two seated virtues.
    m.beam([-2.6, 22.2, 2.7], [1.9, 23.1, 2.7], 1.5, pale, Finish.stone)
    m.beam([1.7, 23.2, 2.7], [3.2, 25, 2.7], 0.9, pale, Finish.stone)
    for (const [a, b] of [
      [-2.4, -2.9],
      [-1.8, -1.5],
      [1.4, 1.2],
      [1.9, 3.3],
    ])
      m.beam([a, 22.2, 2.7], [b, 19.6, 2.7], 0.42, pale, Finish.stone)
    m.figure(-0.3, 22.9, 2.7, 3.6, pale)
    for (const s of [-1, 1]) {
      m.figure(s * 6, 19.2, 2.7, 3.8, pale)
      // Flags and arms banked behind the virtues.
      for (let k = 0; k < 4; k++)
        m.beam(
          [s * (3.4 + k * 1.3), 19.4, 1.5],
          [s * (4.3 + k * 1.05), 23.4 - k * 0.8, 1.5],
          0.4,
          stone,
          Finish.stone,
        )
    }
  })
  // Ranges around the courts and the long nave of Saint-Louis.
  for (const x of [-90, -58, -27, 27, 58, 90]) {
    m.box(x, 0, 738, 13, 16.4, 120, stone, Finish.facade)
    m.at(x, 0, 738, 90, () => m.roof(0, 16.4, 0, 120, 6.4, 13.4, 4, slate))
  }
  for (const z of [740, 792]) {
    m.box(0, 0, z, 192, 16, 12, stone, Finish.facade)
    m.roof(0, 16, z, 192, 6, 12.6, 4, slate)
  }
  m.box(0, 0, 834, 24, 22, 74, stone, Finish.facade)
  m.at(0, 0, 834, 90, () => m.roof(0, 22, 0, 74, 9, 25, 0, slate))
  dome(m)
}

function dome(m: Mass) {
  m.at(0, 0, 901, 0, () => {
    // Square church, 56 m on a side, with two orders and a balustrade.
    m.box(0, 0, 0, 56, 30.5, 56, stone, Finish.facade)
    for (const y of [14.6, 29.6]) m.box(0, y, 0, 58, 1.1, 58, pale)
    m.box(0, 30.7, 0, 54, 1.4, 54, pale)
    for (const turn of [0, 90, 180, 270])
      m.at(0, 0, 0, turn, () => {
        for (const x of [-26, -21, -9.5, -6, 6, 9.5, 21, 26]) {
          m.column(x, 1, 28.7, 0.75, 13.4, pale)
          m.column(x, 16, 28.7, 0.66, 13.4, pale)
        }
        m.box(0, 30, 27.5, 23, 1, 4, pale)
        m.roof(0, 31, 27.5, 23, 5, 4, 11.4, pale, Finish.stone)
        for (const x of [-24, 24]) m.figure(x, 32, 25, 4.4, pale)
      })
    // Drum, with columns paired on the eight buttresses.
    m.turned(
      0,
      0,
      [
        [17.2, 31.5],
        [17.2, 35.2],
        [14.9, 35.4],
        [14.9, 51],
      ],
      40,
      stone,
    )
    for (let i = 0; i < 24; i++)
      m.at(0, 0, 0, i * 15 + 7.5, () => {
        const buttress = i % 3 !== 1
        m.column(0, 35.4, 16.5, 0.72, 13.4, pale)
        if (buttress) m.box(0, 35.4, 15.7, 1.7, 13.4, 1.6, stone)
      })
    for (let i = 0; i < 12; i++)
      m.at(0, 0, 0, i * 30, () => {
        m.box(0, 37.2, 14.86, 2.5, 9.2, 0.26, 0x2a2f33, Finish.window)
        m.box(0, 46.6, 15.1, 3.4, 0.6, 0.8, pale)
      })
    m.turned(
      0,
      0,
      [
        [17.4, 48.8],
        [18.4, 49.6],
        [18.5, 50.8],
        [16.4, 51],
        [16.4, 52.1],
        [14.2, 52.3],
        [14.2, 61],
        [15.4, 61.6],
        [15.5, 62.6],
        [14.2, 63],
      ],
      48,
      pale,
    )
    for (let i = 0; i < 12; i++)
      m.at(0, 0, 0, i * 30, () => {
        m.box(0, 53.6, 14.1, 2.2, 5.6, 0.32, 0x2a2f33, Finish.window)
        // Scrolled buttresses rise between the attic windows.
        m.at(0, 0, 0, 15, () => {
          m.box(0, 52, 15.2, 1.5, 6.8, 2.5, pale)
          m.turned(
            0,
            15.6,
            [
              [0.5, 59],
              [0.85, 59.8],
              [0.4, 60.7],
              [0.55, 61.5],
              [0, 62.8],
            ],
            8,
            pale,
          )
        })
      })
    // A tall, slightly pointed shell. Gilded ribs and trophies stand out
    // from the older, duller leaf on the lead between them.
    const radius = (t: number) => 14.1 * Math.sqrt(Math.max(0, 1 - t ** 2.3)) * (1 - 0.02 * t)
    const profile = Array.from({ length: 19 }, (_, i): [number, number] => {
      const t = (i / 18) * 0.965
      return [radius(t), 63 + 18.2 * t]
    })
    m.turned(0, 0, profile, 60, lead, Finish.lead)
    for (let i = 0; i < 12; i++)
      m.at(0, 0, 0, i * 30 + 15, () => {
        for (let j = 0; j < 17; j++) {
          const [r, y] = profile[j],
            [R, Y] = profile[j + 1]
          const w = 0.24 + r * 0.03,
            W = 0.24 + R * 0.03
          m.quad(
            [-w, y, r + 0.34],
            [w, y, r + 0.34],
            [W, Y, R + 0.34],
            [-W, Y, R + 0.34],
            gilt,
            Finish.gilt,
          )
          for (const s of [-1, 1])
            m.quad(
              [s * w, y, r + (s > 0 ? 0.34 : -0.1)],
              [s * w, y, r + (s > 0 ? -0.1 : 0.34)],
              [s * W, Y, R + (s > 0 ? -0.1 : 0.34)],
              [s * W, Y, R + (s > 0 ? 0.34 : -0.1)],
              gilt,
              Finish.gilt,
            )
        }
        m.at(0, 0, 0, 15, () => {
          // Hanging trophies: arms, a shield and a helmeted lucarne.
          for (const [j, size] of [
            [2, 2.7],
            [5, 2.6],
            [8, 2.2],
            [11, 1.7],
            [13, 1.2],
          ]) {
            const [r, y] = profile[j]
            const lean = (profile[j + 1][0] - r) / (profile[j + 1][1] - y)
            const at = (x: number, u: number, out: number): [number, number, number] => [
              x,
              y + u,
              r + lean * u + out,
            ]
            const s = size / 2
            m.quad(
              at(-s * 0.62, 0, 0.25),
              at(s * 0.62, 0, 0.25),
              at(s * 0.45, size * 0.8, 0.3),
              at(-s * 0.45, size * 0.8, 0.3),
              gilt,
              Finish.gilt,
            )
            for (const k of [-1, 1])
              m.beam(at(-k * s, 0.1, 0.32), at(k * s, size * 0.9, 0.36), 0.24, gilt, Finish.gilt)
          }
        })
      })
    // Lantern, obelisk and cross.
    m.turned(
      0,
      0,
      [
        [4.3, 80.1],
        [4.9, 80.8],
        [4.9, 81.7],
        [4.3, 82.1],
        [4.3, 84],
        [4.8, 84.3],
        [4.8, 84.8],
        [3.2, 85],
      ],
      24,
      gilt,
      Finish.gilt,
    )
    m.turned(
      0,
      0,
      [
        [2, 85],
        [2, 91],
      ],
      12,
      0x4a463a,
      Finish.lead,
    )
    for (let i = 0; i < 8; i++) m.at(0, 0, 0, i * 45, () => m.column(0, 85, 2.8, 0.33, 6, gilt, 6))
    m.turned(
      0,
      0,
      [
        [3.5, 91],
        [3.6, 91.7],
        [2.2, 92.2],
        [1.5, 94],
        [0.9, 95.2],
        [0.7, 97],
        [0.16, 105],
        [0.1, 107.4],
      ],
      12,
      gilt,
      Finish.gilt,
    )
    m.beam([-0.9, 106.1, 0], [0.9, 106.1, 0], 0.22, gilt, Finish.gilt)
  })
}
