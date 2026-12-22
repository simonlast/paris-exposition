import { Shape } from 'three'
import { rise } from './countryside.ts'
import { settle } from './frame.ts'
import { Finish, Mass } from './mass.ts'

const stone = 0xd6c7ab,
  pale = 0xe4d7be,
  grey = 0xc4bcab,
  slate = 0x5a626d,
  iron = 0x7a5a3e,
  dark = 0x2a2f33

// Exhibition coordinates of a place given in degrees. The axis of the bridge
// lies four degrees east of north. See research/README.md.
export function locate(lat: number, lon: number) {
  const north = (lat - 48.8637) * 111200,
    east = (lon - 2.3135) * 73240
  const c = Math.cos((4 * Math.PI) / 180),
    s = Math.sin((4 * Math.PI) / 180)
  return { x: east * c - north * s, z: -(east * s + north * c) }
}

function colonnade(m: Mass, count: number, pitch: number, r: number, y: number, h: number, z: number) {
  for (let i = 0; i < count; i++) m.column((i - (count - 1) / 2) * pitch, y, z, r, h, pale, 10)
}

// The left bank between the esplanade and the bridge at Concorde.
export function leftBank(m: Mass) {
  // Palais Bourbon turns its portico to the bridge. Its courts and wings, and
  // the foreign ministry beside it, belong to the surveyed city.
  const bourbon = settle(387.5, 144.2)
  m.at(bourbon.x, 0, bourbon.z, 180 + 21.1, () => {
    m.box(0, 0, 0, 42, 18.6, 16, stone)
    for (let i = 0; i < 12; i++) m.box(0, i * 0.36, 14.4 - i * 0.52, 36, 0.36, 1.2, pale)
    colonnade(m, 12, 2.75, 0.62, 4.3, 10.6, 7.6)
    m.box(0, 0, 4, 32.4, 4.3, 8.6, pale)
    m.box(0, 4.3, 3.2, 32, 10.6, 0.3, 0x51483b)
    m.box(0, 14.9, 4.2, 33.6, 2, 9, pale)
    m.at(0, 0, 4.2, 90, () => m.roof(0, 16.9, 0, 9, 4.8, 34.4, 0, grey, Finish.lead))
    const front = new Shape()
    front.moveTo(-17, 16.9)
    front.lineTo(17, 16.9)
    front.lineTo(0, 21.7)
    m.slab(front, 8.4, 0.9, pale)
    for (const x of [-15.5, 15.5]) m.figure(x, 1.2, 15.5, 4.4, pale)
  })
  // Sainte-Clotilde and its twin openwork spires.
  const clotilde = locate(48.8585, 2.3193)
  const { x, z } = settle(clotilde.x, clotilde.z)
  const sooty = 0x8d8576
  m.at(x, 0, z, 118, () => {
    // Bays of the nave: buttresses, aisle roofs, and lancets high and low.
    for (let k = 0; k < 10; k++)
      for (const s of [-1, 1]) {
        const at = 5 - 7.2 * k
        m.box(s * 18.6, 0, at, 2.2, 15, 1.3, sooty)
        m.beam([s * 18.2, 14, at], [s * 9.4, 21, at], 0.8, sooty, Finish.stone)
        m.box(s * 9.6, 15, at - 3.6, 0.12, 7, 2.6, dark, Finish.window)
        m.box(s * 18.05, 3.5, at - 3.6, 0.12, 6, 2.2, dark, Finish.window)
      }
    for (const s of [-1, 1]) m.at(s * 13.7, 12, -30, 90, () => m.roof(0, 0, 0, 80, 9, 3, 0, slate))
    m.box(0, 0, -30, 19, 24, 86, sooty)
    m.at(0, 0, -30, 90, () => m.roof(0, 24, 0, 86, 11, 20, 0, slate))
    m.box(0, 0, -30, 36, 12, 80, sooty)
    m.box(0, 0, -46, 46, 22, 14, sooty)
    m.roof(0, 22, -46, 46, 10, 14, 0, slate)
    m.box(0, 0, 14, 10, 30, 8, sooty)
    for (const s of [-1, 1]) {
      m.box(s * 9.4, 0, 14, 8.6, 38, 8.6, sooty)
      for (const h of [14, 26]) m.box(s * 9.4, h, 18.35, 2, 8, 0.12, dark, Finish.window)
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          m.turned(
            s * 9.4 + a * 3.9,
            14 + b * 3.9,
            [
              [0.8, 36],
              [0.8, 42],
              [0, 48],
            ],
            4,
            sooty,
          )
      m.turned(
        s * 9.4,
        14,
        [
          [4.2, 38],
          [4.1, 45],
          [3.5, 46],
          [0.3, 70],
          [0, 71.5],
        ],
        8,
        sooty,
      )
    }
  })
}

// The eight towns on their pavilions stand where IGN's survey has them. The
// balustrade beside each runs along the edge of its refuge to a pedestal, read
// from A-144_0005 as in tools/parisCity.py. The masses are simplified.
const towns: [x: number, z: number, toX: number, toZ: number][] = [
  [432.9, -153.5, 474, -136.5],
  [428.9, -191, 455, -258],
  [493.5, -353.5, 471.5, -300],
  [522.2, -378, 562, -361],
  [648.2, -328, 603, -344],
  [652.4, -290.6, 624, -224],
  [587.9, -127.9, 612, -198],
  [559.3, -103.3, 522, -118],
]
const fountains = [
  [517, -181.3],
  [564.3, -299.9],
]

function town(m: Mass, [x, z, toX, toZ]: (typeof towns)[number]) {
  const run = Math.hypot(toX - x, toZ - z)
  m.at(x, 0, z, (Math.atan2(x - toX, toZ - z) * 180) / Math.PI, () => {
    m.box(0, 0, 0, 5.4, 0.9, 5.4, stone)
    m.box(0, 0.9, 0, 4.5, 4.4, 4.5, stone)
    for (const [px, pz] of [
      [2.27, 0],
      [-2.27, 0],
      [0, 2.27],
      [0, -2.27],
    ])
      m.box(px, 1.3, pz, px ? 0.1 : 1.3, 2.9, px ? 1.3 : 0.1, 0x6f6352)
    m.box(0, 5.3, 0, 5.3, 0.5, 5.3, pale)
    m.box(0, 5.8, 0, 3.4, 0.9, 3.4, stone)
    m.figure(0, 6.7, 0, 3.6, pale)
    // Plinth, dies and coping, with the gaps between balusters in shade.
    const from = 2.8,
      length = run - from
    m.box(0, 0, from + length / 2, 0.6, 0.3, length, stone)
    m.box(0, 0.3, from + length / 2, 0.26, 0.6, length, grey)
    for (let d = from; d < run; d += 3.4) m.box(0, 0.3, d, 0.5, 0.6, 0.7, stone)
    m.box(0, 0.9, from + length / 2, 0.56, 0.18, length, pale)
    m.box(0, 0, run + 0.6, 1.5, 1.5, 1.5, stone)
  })
}

export function concordeSquare(m: Mass) {
  for (const t of towns) town(m, t)
  m.at(540.7, 0, -240.6, 21, () => {
    m.box(0, 0, 0, 6, 1.6, 6, grey)
    m.box(0, 1.6, 0, 3.6, 6.6, 3.6, grey)
    m.at(0, 0, 0, 45, () =>
      m.turned(
        0,
        0,
        [
          [1.75, 8.2],
          [1.15, 29],
          [0, 31.2],
        ],
        4,
        0xc99a78,
      ),
    )
  })
  for (const [x, z] of fountains)
    m.at(x, 0, z, 0, () => {
      m.turned(
        0,
        0,
        [
          [8.2, 0],
          [8.2, 0.8],
          [7.7, 0.8],
          [1.4, 0.9],
          [1.2, 4],
          [3.4, 4.6],
          [1, 4.9],
          [0.8, 7],
          [1.9, 7.5],
          [0.2, 8],
          [0, 9],
        ],
        20,
        0x4c5a50,
        Finish.iron,
      )
    })
  // Gabriel's two fronts, either side of the rue Royale.
  const north = locate(48.8673, 2.3225)
  m.at(north.x, 0, north.z, 22, () => {
    for (const s of [-1, 1])
      m.at(s * 63, 0, 0, 0, () => {
        m.box(0, 0, -12, 96, 22, 22, stone)
        m.box(0, 0, 0.3, 74, 8.2, 3, stone, Finish.arcade)
        m.box(0, 8.2, -1, 75, 0.6, 5.6, pale)
        m.box(0, 8.8, -3.2, 74, 11, 0.5, 0x6f6352, Finish.facade)
        colonnade(m, 12, 5.9, 0.75, 8.8, 11, 0.6)
        m.box(0, 19.8, -0.8, 75, 2, 5, pale)
        m.box(0, 21.8, -8, 97, 1.1, 21, pale)
        for (const e of [-1, 1]) {
          m.box(e * 42.6, 0, -1, 11.4, 21.8, 7.4, stone, Finish.facade)
          for (const c of [-4.2, -1.5, 1.5, 4.2]) m.column(e * 42.6 + c, 8.8, 3.2, 0.7, 11, pale, 10)
          m.box(e * 42.6, 19.8, 1.4, 11.8, 2, 4.8, pale)
          m.at(e * 42.6, 0, 1.4, 90, () => m.roof(0, 21.8, 0, 5, 3.6, 12.2, 0, pale, Finish.lead))
        }
        m.roof(0, 22.9, -12, 94, 3.6, 19, 6, 0x8f979b, Finish.lead)
      })
  })
}

// Pointed stone bridges west of the exhibition. Segmental arches between
// cutwaters, a projecting cornice and a pierced parapet.
function arches(
  m: Mass,
  length: number,
  count: number,
  pier: number,
  deck: number,
  top: number,
  crown: number,
  tint: number,
  // Footways and parapets. They stop where the quays begin.
  run = length + 12,
) {
  const span = (length - pier * (count - 1)) / count
  const face = new Shape()
  const a = -length / 2
  face.moveTo(a - 6, -9.5)
  face.lineTo(a, -9.5)
  for (let i = 0; i < count; i++) {
    const left = a + i * (span + pier)
    const rise = crown + 7.2,
      r = (span * span) / (8 * rise) + rise / 2
    for (let j = 0; j <= 14; j++) {
      const d = (j / 14 - 0.5) * span
      face.lineTo(left + span / 2 + d, crown - r + Math.sqrt(r * r - d * d))
    }
    face.lineTo(left + span, -9.5)
    if (i < count - 1) face.lineTo(left + span + pier, -9.5)
  }
  // The masonry ends under the setts, well below their surface.
  face.lineTo(length / 2 + 6, -9.5)
  face.lineTo(length / 2 + 6, top - 0.3)
  face.lineTo(a - 6, top - 0.3)
  m.slab(face, 0, deck, tint)
  // Stone setts between two paved footways.
  m.box(0, top - 0.1, 0, run, 0.14, deck * 0.62, 0x8d8a84)
  for (const s of [-1, 1])
    m.box(0, top - 0.1, s * deck * 0.405, run, 0.28, deck * 0.19, 0xb3aa9a)
  for (const s of [-1, 1]) {
    // Voussoirs drawn as a slightly proud ring.
    for (let i = 0; i < count; i++) {
      const left = a + i * (span + pier)
      const rise = crown + 7.2,
        r = (span * span) / (8 * rise) + rise / 2
      const arc = (j: number): [number, number, number] => {
        const d = (j / 14 - 0.5) * span
        return [left + span / 2 + d, crown - r + Math.sqrt(r * r - d * d) + 0.42, s * (deck / 2 + 0.05)]
      }
      for (let j = 0; j < 14; j++) m.beam(arc(j), arc(j + 1), 0.85, pale, Finish.stone)
    }
    for (let i = 1; i < count; i++) {
      const x = a + i * (span + pier) - pier / 2
      m.turned(
        x,
        s * (deck / 2),
        [
          [pier * 0.56, -9.5],
          [pier * 0.56, -4.4],
          [pier * 0.62, -4.1],
          [pier * 0.62, -3.7],
          [0.4, -2.6],
        ],
        10,
        tint,
      )
      m.box(x, -3.4, s * (deck / 2 + 0.35), pier * 0.55, top + 3.3, 1.1, stone)
      m.box(x, top - 0.5, s * (deck / 2 + 0.4), pier * 0.8, 1.7, 1.8, pale)
    }
    m.box(0, top - 0.5, s * (deck / 2 + 0.2), run, 0.42, 1.1, pale)
    m.box(0, top - 0.08, s * (deck / 2), run, 0.24, 0.5, stone)
    m.box(0, top + 0.86, s * (deck / 2), run, 0.2, 0.52, pale)
    const posts = Math.round(run / 0.62)
    for (let i = 0; i < posts; i++) {
      const x = (i + 0.5) * 0.62 - run / 2
      m.box(x, top + 0.14, s * (deck / 2), i % 10 ? 0.2 : 0.6, 0.74, i % 10 ? 0.2 : 0.46, stone)
    }
  }
}
export function westBridges(m: Mass) {
  // Pont des Invalides, 1855: four arches. PH2641 records the allegories
  // on the middle pier, here a silhouette only.
  // The straight-down photograph of 24 May 1925 has its axis at x -239 on
  // the right bank and -229 on the left.
  m.at(-234, 0, 22, 84.95, () => {
    arches(m, 124, 4, 3.6, 17.4, -0.14, -2.0, 0xc6b699, 116.5)
    for (const s of [-1, 1]) m.figure(0, -3, s * 10.4, 3.6, pale)
  })
  // Pont de l'Alma, 1856: three wide arches with the soldiers at the piers.
  m.at(-868, 0, 86.8, 88, () => {
    arches(m, 122, 3, 5, 19.4, 0.05, -1.6, 0xc9bb9f)
    for (const x of [-21.1, 21.1]) for (const s of [-1, 1]) m.figure(x, -6.4, s * 12, 5.6, grey)
  })
}

export function rightBank(m: Mass) {
  const madeleine = locate(48.8701, 2.3246)
  m.at(madeleine.x, 0, madeleine.z, 22, () => {
    m.box(0, 0, 0, 43, 4, 108, grey)
    m.box(0, 4, 0, 30, 19, 92, 0x9f9686)
    for (const s of [-1, 1])
      for (let i = 0; i < 18; i++) m.column(s * 19.6, 4, (i - 8.5) * 5.9, 1, 19, grey, 8)
    for (let i = 0; i < 8; i++) m.column((i - 3.5) * 5.6, 4, 50.6, 1, 19, grey, 8)
    m.box(0, 23, 0, 43, 3, 105, grey)
    m.at(0, 0, 0, 90, () => m.roof(0, 26, 0, 105, 6.6, 43, 0, 0x8f979b, Finish.lead))
  })
  const augustin = locate(48.876, 2.319)
  m.at(augustin.x, 0, augustin.z, 0, () => {
    m.turned(
      0,
      0,
      [
        [15, 0],
        [15, 44],
        [16, 45],
        [14.5, 46],
      ],
      16,
      grey,
    )
    m.turned(
      0,
      0,
      [
        [14, 46],
        [13.6, 53],
        [11.4, 60],
        [7.4, 65.5],
        [3.4, 68],
        [2.6, 68.4],
        [2.6, 75],
        [0.6, 79],
        [0, 84],
      ],
      16,
      0x6b7472,
      Finish.lead,
    )
  })
}

// Montmartre climbs behind the last surveyed street: rows of houses along the
// slope, and the garden below the church left open. Where each house stands is
// inferred. The hill itself follows the measured heights.
function montmartre(m: Mass) {
  const church = locate(48.8867, 2.3431)
  const top = Math.hypot(church.x, church.z),
    ahead = Math.atan2(church.x, -church.z)
  let seed = 1919
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let r = 3195; r < 3700; r += 24 + 7 * roll()) {
    let a = 0.38 + 0.01 * roll()
    while (a < 0.79) {
      const wide = 13 + 15 * roll() ** 2,
        high = 12 + 11 * roll(),
        deep = 11 + 4 * roll()
      // Neighbours share their walls until a lane or a yard comes between them.
      a += wide / 2 / r
      const x = r * Math.sin(a),
        z = -r * Math.cos(a),
        y = rise(x, z),
        aside = Math.abs(a - ahead) * r
      a += (wide / 2 + (roll() < 0.22 ? 5 + 9 * roll() : 0)) / r
      if (y < 2 || (aside < (r < top - 40 ? 38 : 48) && r < top + 60)) continue
      const tone = [0xd8ccb4, 0xcabfa8, 0xe2d8c3, 0xb3a68e, 0xc3b69d][Math.floor(5 * roll())]
      // Fronts look down the slope.
      m.at(x, y - 9, z, (a * 180) / Math.PI + 180 + 10 * (roll() - 0.5), () => {
        m.box(0, 0, 0, wide, high + 9, deep, tone, Finish.facade)
        m.roof(0, high + 9, 0, wide, 2.6 + 1.6 * roll(), deep, 1, roll() < 0.12 ? 0x7d5a48 : 0x747b82)
      })
    }
  }
  // Trees of the garden, thick along its sides and thin before the steps.
  for (let i = 0; i < 110; i++) {
    const r = 3205 + 120 * roll(),
      side = roll() < 0.5 ? -1 : 1,
      a = ahead + (side * (37 - 30 * roll() ** 2.2)) / r,
      x = r * Math.sin(a),
      z = -r * Math.cos(a),
      s = 3 + 2.6 * roll()
    m.at(x, rise(x, z), z, 0, () =>
      m.turned(
        0,
        0,
        [
          [s * 0.5, 0],
          [s, s * 0.9],
          [s * 0.8, s * 1.8],
          [0, s * 2.4],
        ],
        7,
        [0x4c5a34, 0x5a6740, 0x43502f][i % 3],
      ),
    )
  }
}

// Landmarks beyond the far plane stand closer at a proportionate size. The
// angle each one fills from the grounds is unchanged.
export function horizon(m: Mass) {
  const far = (lat: number, lon: number, base: number, turn: number, draw: () => void) => {
    const { x, z } = locate(lat, lon)
    m.at(x, base, z, turn, draw)
  }
  montmartre(m)
  const white = 0xe9e4d8
  far(48.8867, 2.3431, 92, 185, () => {
    // Sacré-Cœur, consecrated in 1919.
    m.box(0, -30, 0, 52, 48, 70, white)
    for (const [x, z, r, y] of [
      [-15, -13, 5.4, 34],
      [15, -13, 5.4, 34],
      [-15, 14, 5.4, 34],
      [15, 14, 5.4, 34],
      [0, 0, 11.4, 45],
    ])
      m.turned(
        x,
        z,
        [
          [r, 16],
          [r, y],
          [r * 0.98, y + r * 0.7],
          [r * 0.8, y + r * 1.6],
          [r * 0.45, y + r * 2.3],
          [r * 0.2, y + r * 2.65],
          [r * 0.2, y + r * 3],
          [0, y + r * 3.4],
        ],
        14,
        white,
      )
    m.box(0, 0, -40, 10, 58, 10, white)
    m.turned(
      0,
      -40,
      [
        [6, 58],
        [5.4, 66],
        [4, 72],
        [0.6, 78],
        [0, 84],
      ],
      10,
      white,
    )
  })
  far(48.8462, 2.3461, 26, 0, () => {
    m.box(0, 0, 0, 84, 26, 80, stone)
    m.turned(
      0,
      0,
      [
        [17, 26],
        [17, 34],
        [15.5, 35],
        [15.5, 50],
        [17, 51],
        [12.4, 53],
        [12, 60],
        [9.6, 68],
        [5, 73],
        [2.6, 74],
        [2.4, 79],
        [0, 83],
      ],
      20,
      stone,
    )
  })
  far(48.853, 2.3499, 3, 25, () => {
    for (const s of [-1, 1]) m.box(s * 14, 0, 0, 13, 69, 13, grey)
    m.box(0, 0, -6, 16, 43, 12, grey)
    m.at(0, 0, -62, 90, () => {
      m.box(0, 0, 0, 104, 33, 40, grey)
      m.roof(0, 33, 0, 104, 11, 14, 5, slate)
    })
    m.turned(
      0,
      -66,
      [
        [2.4, 43],
        [2, 54],
        [1.2, 64],
        [0, 90],
      ],
      8,
      0x59645f,
      Finish.lead,
    )
  })
  // The old Palais du Trocadéro on its hill, with two slim towers.
  far(48.8622, 2.2882, 24, 90, () => {
    m.turned(
      0,
      0,
      [
        [29, 0],
        [29, 24],
        [30, 25],
        [27, 26],
        [27, 31],
        [24, 36],
        [16, 42],
        [6, 45],
        [5, 49],
        [0, 52],
      ],
      28,
      stone,
    )
    for (const s of [-1, 1]) {
      m.box(s * 33, 0, -4, 8.4, 66, 8.4, stone)
      m.box(s * 33, 62, -4, 10, 6, 10, pale)
      m.turned(
        s * 33,
        -4,
        [
          [4.4, 68],
          [4, 73],
          [1.6, 77],
          [0, 82],
        ],
        8,
        0x8a7a52,
        Finish.lead,
      )
      for (let i = 0; i < 9; i++) {
        const a = 0.35 + i * 0.11
        m.at(s * (42 + i * 17), -i * 0.6, 8 + i * i * 1.35, s * a * 30, () => {
          m.box(0, 0, 0, 18.4, 13.4, 10, stone, Finish.facade)
          m.roof(0, 13.4, 0, 18.4, 3.6, 10.6, 0, slate)
        })
      }
    }
  })
  far(48.8738, 2.295, 26, 60, () => {
    const front = new Shape()
    front.moveTo(-22.4, 0)
    front.lineTo(-7.3, 0)
    front.lineTo(-7.3, 21.9)
    front.absarc(0, 21.9, 7.3, Math.PI, 0, true)
    front.lineTo(7.3, 0)
    front.lineTo(22.4, 0)
    front.lineTo(22.4, 49.5)
    front.lineTo(-22.4, 49.5)
    m.slab(front, 0, 22, stone)
    m.box(0, 36, 0, 47, 1.6, 24.4, pale)
    m.box(0, 48.6, 0, 46, 1.2, 23.4, pale)
  })
}
