import { Shape } from 'three'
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

// Half width of the tower and of each leg against height, in metres.
const profile = [
  [0, 62.4, 12.8],
  [14, 54.6, 12],
  [28, 47.6, 11.2],
  [43, 41.2, 10.4],
  [57.6, 35.4, 9.6],
  [72, 29.8, 8.2],
  [87, 25.4, 7.4],
  [101, 22, 6.8],
  [115.7, 19.4, 6.4],
  [132, 16.4, 5.8],
  [150, 13.9, 5.2],
  [168, 11.9, 4.7],
  [186, 10.2, 4.4],
  [205, 8.7, 4.3],
  [224, 7.5, 3.75],
  [243, 6.5, 3.25],
  [262, 5.6, 2.8],
  [276, 5.1, 2.55],
]
export function eiffel(m: Mass) {
  const { x, z } = locate(48.85837, 2.29448)
  m.at(x, 0, z, 41, () => {
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        for (let i = 1; i < profile.length; i++) {
          const [y, w, l] = profile[i - 1],
            [Y, W, L] = profile[i]
          const corner = (h: number, a: number, b: number, k: number): [number, number, number] => [
            sx * (a - (k & 1 ? 2 * b : 0)),
            h,
            sz * (a - (k & 2 ? 2 * b : 0)),
          ]
          const thick = y < 116 ? 1.7 : 1.15
          for (let k = 0; k < 4; k++) m.beam(corner(y, w, l, k), corner(Y, W, L, k), thick, iron)
          for (const [a, b] of [
            [0, 1],
            [2, 3],
            [0, 2],
            [1, 3],
          ]) {
            m.beam(corner(y, w, l, a), corner(Y, W, L, b), thick * 0.62, iron)
            m.beam(corner(y, w, l, b), corner(Y, W, L, a), thick * 0.62, iron)
            m.beam(corner(Y, W, L, a), corner(Y, W, L, b), thick * 0.6, iron)
          }
        }
    // Platforms, their fascias, and the arches hung below the first.
    for (const [y, w, h] of [
      [53, 38, 6.6],
      [112, 21.5, 5.2],
      [273.5, 8.4, 4.4],
    ]) {
      m.box(0, y, 0, 2 * w, h * 0.45, 2 * w, iron, Finish.iron, Finish.iron)
      m.box(0, y + h * 0.45, 0, 2 * w - 3, h * 0.55, 2 * w - 3, 0x5b4634, Finish.iron, Finish.iron)
    }
    for (const turn of [0, 90, 180, 270])
      m.at(0, 0, 0, turn, () => {
        for (let i = 0; i < 16; i++) {
          const a = Math.PI * (0.06 + (0.88 * i) / 16),
            b = Math.PI * (0.06 + (0.88 * (i + 1)) / 16)
          const at = (t: number, r: number): [number, number, number] => {
            const y = 13 + Math.sin(t) * r
            return [-Math.cos(t) * r, y, 56.5 - y * 0.37]
          }
          m.beam(at(a, 37), at(b, 37), 1.6, iron)
          m.beam(at(a, 41), at(b, 41), 1.4, iron)
          m.beam(at(a, 37), at(b, 41), 0.8, iron)
          m.beam(at(a, 41), at(b, 37), 0.8, iron)
        }
      })
    m.turned(
      0,
      0,
      [
        [4.6, 278],
        [4.6, 283],
        [3, 287],
        [2.2, 293],
        [1, 296],
        [0.5, 312],
      ],
      8,
      iron,
      Finish.iron,
    )
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box(sx * 50, 0, sz * 50, 26, 4, 26, stone)
  })
}

function colonnade(m: Mass, count: number, pitch: number, r: number, y: number, h: number, z: number) {
  for (let i = 0; i < count; i++) m.column((i - (count - 1) / 2) * pitch, y, z, r, h, pale, 10)
}

// The left bank between the esplanade and the bridge at Concorde.
export function leftBank(m: Mass) {
  // Foreign ministry, 1855.
  m.at(268, 0, 172, 180 - 5.71, () => {
    m.box(0, 0, -9, 106, 15.4, 18, stone, Finish.facade)
    m.box(0, 15.4, -9, 107.4, 0.9, 19.4, pale)
    m.roof(0, 16.3, -9, 105, 6.4, 18, 8, slate)
    for (const x of [-46, 0, 46]) {
      m.box(x, 0, -8, 15, 17, 19, stone, Finish.facade)
      m.box(x, 17, -8, 16.2, 0.8, 20.2, pale)
      m.roof(x, 17.8, -8, 15, 7.4, 19, 6.2, slate)
      for (const s of [-1, 1]) m.box(x + s * 5.4, 18, -8, 1.5, 8.2, 3.2, 0x9d8468)
    }
    m.box(0, 0, 24, 118, 1.2, 0.5, stone)
  })
  // Palais Bourbon turns its portico to the bridge.
  m.at(392, 0, 178, 180 + 21.7, () => {
    m.box(0, 0, -22, 96, 13.5, 40, stone, Finish.facade)
    m.box(0, 13.5, -22, 97.2, 0.8, 41.2, pale)
    m.roof(0, 14.3, -22, 95, 5.4, 39, 14, slate)
    m.box(0, 0, 0, 34, 18.6, 16, stone)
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
  const { x, z } = locate(48.8585, 2.3193)
  m.at(x, 0, z, 118, () => {
    m.box(0, 0, -30, 19, 24, 86, grey)
    m.at(0, 0, -30, 90, () => m.roof(0, 24, 0, 86, 11, 20, 0, slate))
    m.box(0, 0, -30, 36, 12, 80, grey, Finish.facade)
    m.box(0, 0, -46, 46, 22, 14, grey)
    m.roof(0, 22, -46, 46, 10, 14, 0, slate)
    m.box(0, 0, 14, 10, 30, 8, grey)
    for (const s of [-1, 1]) {
      m.box(s * 9.4, 0, 14, 8.6, 38, 8.6, grey)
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
            grey,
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
        grey,
      )
    }
  })
}

export function concordeSquare(m: Mass) {
  const { x, z } = locate(48.8655, 2.3212)
  m.at(x, 0, z, 0, () => {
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
    for (const s of [-1, 1])
      m.at(s * 4, 0, s * 62, 0, () => {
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
  face.lineTo(length / 2 + 6, -9.5)
  face.lineTo(length / 2 + 6, top)
  face.lineTo(a - 6, top)
  m.slab(face, 0, deck, tint)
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
    m.box(0, top - 0.5, s * (deck / 2 + 0.2), length + 12, 0.42, 1.1, pale)
    m.box(0, top - 0.08, s * (deck / 2), length + 12, 0.24, 0.5, stone)
    m.box(0, top + 0.86, s * (deck / 2), length + 12, 0.2, 0.52, pale)
    const posts = Math.round((length + 12) / 0.62)
    for (let i = 0; i < posts; i++) {
      const x = (i + 0.5) * 0.62 - (length + 12) / 2
      m.box(x, top + 0.14, s * (deck / 2), i % 10 ? 0.2 : 0.6, 0.74, i % 10 ? 0.2 : 0.46, stone)
    }
  }
}
export function westBridges(m: Mass) {
  // Pont des Invalides, 1855: four arches. PH2641 records the allegories
  // on the middle pier, here a silhouette only.
  m.at(-231, 0, 23, 2.29 + 90, () => {
    arches(m, 124, 4, 3.6, 17.4, -0.14, -2.0, 0xc6b699)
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

// Landmarks beyond the far plane stand closer at a proportionate size. The
// angle each one fills from the grounds is unchanged.
export function horizon(m: Mass) {
  const far = (lat: number, lon: number, base: number, turn: number, draw: () => void, limit = 2150) => {
    const { x, z } = locate(lat, lon)
    const k = Math.min(1, limit / Math.hypot(x, z))
    m.at(x * k, base * k, z * k, turn, draw, k)
  }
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
  far(
    48.8622,
    2.2882,
    24,
    90,
    () => {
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
    },
    1900,
  )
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
