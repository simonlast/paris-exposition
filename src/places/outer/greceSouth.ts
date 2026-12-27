import { Vector3 } from 'three'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { heap } from '../../plants/flowerBeds.ts'
import { dress, onLine as at, lineLength as length } from '../../plants/canes.ts'
import { random } from '../../plants/weave.ts'
import type { Form, XYZ } from '../cours/form.ts'
import type { P } from './alsace.ts'
import { thuyaTree, thuyaWood } from './greceCreeper.ts'

// The garden on the south and west side of the Greek house, from A47119S: bare rose canes with
// leaves in tufts beside the door, two evergreens and a climber round the fountain, and a thicket
// that stands as high as the sill of the gallery.

// The canes, read off the plate in upright planes `z` before the south wall. The first point of a
// line at y = 0 is its foot, lines that start higher are its branches.
const canes: { z: number; thick: number; line: P[] }[] = [
  // Leans out from the corner and carries a bush of its own.
  {
    z: 0.12,
    thick: 0.011,
    line: [
      [-0.29, 0],
      [-0.31, 0.56],
      [-0.38, 0.74],
      [-0.47, 0.88],
      [-0.49, 1.04],
      [-0.48, 1.21],
      [-0.49, 1.34],
    ],
  },
  {
    z: 0.12,
    thick: 0.0066,
    line: [
      [-0.49, 1.31],
      [-0.6, 1.44],
      [-0.7, 1.58],
      [-0.76, 1.64],
    ],
  },
  {
    z: 0.12,
    thick: 0.0066,
    line: [
      [-0.49, 1.34],
      [-0.38, 1.44],
      [-0.27, 1.53],
      [-0.12, 1.61],
    ],
  },
  {
    z: 0.12,
    thick: 0.0066,
    line: [
      [-0.49, 1.34],
      [-0.44, 1.45],
      [-0.49, 1.55],
      [-0.45, 1.64],
    ],
  },
  {
    z: 0.12,
    thick: 0.0066,
    line: [
      [-0.46, 1.21],
      [-0.37, 1.27],
      [-0.38, 1.34],
      [-0.33, 1.4],
      [-0.24, 1.53],
    ],
  },
  {
    z: 0.12,
    thick: 0.0066,
    line: [
      [-0.6, 1.44],
      [-0.67, 1.49],
      [-0.83, 1.5],
      [-0.98, 1.49],
    ],
  },
  // The tallest, with whips above its leaves.
  {
    z: 0.2,
    thick: 0.012,
    line: [
      [-0.28, 0],
      [-0.3, 0.46],
      [-0.25, 0.79],
      [-0.23, 1.13],
      [-0.22, 1.39],
      [-0.23, 1.63],
      [-0.26, 1.8],
      [-0.26, 2],
      [-0.24, 2.27],
      [-0.24, 2.47],
      [-0.05, 2.66],
      [0.14, 2.84],
    ],
  },
  {
    z: 0.2,
    thick: 0.0072,
    line: [
      [-0.23, 1.06],
      [-0.17, 1.26],
      [-0.12, 1.46],
    ],
  },
  {
    z: 0.2,
    thick: 0.0072,
    line: [
      [-0.26, 2],
      [-0.32, 2.13],
      [-0.32, 2.3],
      [-0.41, 2.43],
      [-0.58, 2.53],
      [-0.74, 2.59],
      [-0.89, 2.67],
      [-1.09, 2.68],
    ],
  },
  {
    z: 0.2,
    thick: 0.0072,
    line: [
      [-0.25, 2.37],
      [-0.26, 2.51],
      [-0.37, 2.61],
      [-0.57, 2.71],
    ],
  },
  {
    z: 0.2,
    thick: 0.0072,
    line: [
      [-0.26, 1.8],
      [-0.23, 2.14],
      [-0.19, 2.31],
    ],
  },
  // Between the corner and the door.
  {
    z: 0.22,
    thick: 0.009,
    line: [
      [-0.08, 0],
      [-0.1, 0.42],
      [-0.08, 0.77],
      [-0.05, 1.11],
      [-0.03, 1.39],
      [0.01, 1.52],
      [0.06, 1.66],
      [0.01, 1.77],
      [-0.03, 1.9],
      [-0.1, 2],
    ],
  },
  {
    z: 0.22,
    thick: 0.0054,
    line: [
      [-0.03, 1.39],
      [0.07, 1.52],
      [0.11, 1.63],
      [0.22, 1.73],
      [0.14, 1.87],
    ],
  },
  {
    z: 0.22,
    thick: 0.009,
    line: [
      [0.18, 0],
      [0.16, 0.38],
      [0.17, 0.75],
      [0.21, 1.09],
      [0.22, 1.34],
      [0.25, 1.48],
      [0.23, 1.62],
      [0.18, 1.71],
    ],
  },
  {
    z: 0.22,
    thick: 0.009,
    line: [
      [0.26, 0],
      [0.24, 0.37],
      [0.26, 0.74],
      [0.28, 1.09],
      [0.27, 1.37],
    ],
  },
  {
    z: 0.22,
    thick: 0.009,
    line: [
      [0.47, 0],
      [0.45, 0.34],
      [0.46, 0.71],
      [0.47, 1],
      [0.47, 1.26],
      [0.48, 1.51],
      [0.51, 1.69],
      [0.55, 1.84],
      [0.67, 2.02],
      [0.79, 2.18],
    ],
  },
  {
    z: 0.22,
    thick: 0.0054,
    line: [
      [0.48, 1.53],
      [0.57, 1.69],
      [0.64, 1.88],
      [0.74, 2.06],
    ],
  },
  {
    z: 0.22,
    thick: 0.0054,
    line: [
      [0.57, 1.55],
      [0.66, 1.69],
      [0.72, 1.84],
      [0.87, 2.03],
      [1.01, 2.15],
      [1.25, 2.2],
      [1.55, 2.26],
    ],
  },
  {
    z: 0.22,
    thick: 0.0054,
    line: [
      [0.43, 1.51],
      [0.44, 1.69],
      [0.41, 1.87],
    ],
  },
  {
    z: 0.22,
    thick: 0.009,
    line: [
      [0.38, 0],
      [0.36, 0.4],
      [0.45, 0.57],
      [0.56, 0.85],
      [0.66, 1.06],
      [0.76, 1.24],
      [0.86, 1.35],
    ],
  },
  // Before the door and beyond it.
  {
    z: 0.26,
    thick: 0.01,
    line: [
      [0.71, 0],
      [0.69, 0.32],
      [0.74, 0.69],
      [0.79, 1.05],
      [0.8, 1.35],
      [0.89, 1.69],
      [0.98, 1.92],
      [1.05, 1.99],
    ],
  },
  {
    z: 0.26,
    thick: 0.006,
    line: [
      [0.79, 1.05],
      [1, 1.31],
      [1.11, 1.61],
      [1.23, 1.8],
    ],
  },
  {
    z: 0.26,
    thick: 0.01,
    line: [
      [1.45, 0],
      [1.43, 0.37],
      [1.4, 0.77],
      [1.38, 0.97],
      [1.43, 1.13],
      [1.43, 1.29],
      [1.59, 1.38],
      [1.5, 1.48],
    ],
  },
  {
    z: 0.26,
    thick: 0.006,
    line: [
      [1.43, 1.11],
      [1.57, 1.18],
      [1.84, 1.19],
    ],
  },
  {
    z: 0.26,
    thick: 0.01,
    line: [
      [2.13, 0],
      [2.11, 0.29],
      [2.1, 0.79],
      [2.08, 1.09],
      [2.07, 1.3],
      [2.06, 1.51],
      [2.01, 1.72],
      [1.98, 1.85],
    ],
  },
  {
    z: 0.26,
    thick: 0.006,
    line: [
      [2.07, 1.3],
      [2.23, 1.59],
      [2.22, 1.76],
      [2.41, 1.87],
      [2.65, 1.85],
    ],
  },
  {
    z: 0.26,
    thick: 0.006,
    line: [
      [2.07, 1.6],
      [1.97, 1.76],
      [1.79, 1.85],
      [1.74, 1.97],
    ],
  },
  {
    z: 0.26,
    thick: 0.006,
    line: [
      [2.01, 1.72],
      [2.12, 1.89],
      [2.24, 1.97],
    ],
  },
]
// The climber on poles behind the fountain. The figure hides its foot, which is inferred.
const climber: XYZ[][] = [
  [
    [-0.12, 0, -1.68],
    [-0.13, 0.9, -1.64],
    [-0.12, 1.6, -1.62],
    [-0.12, 2.1, -1.52],
    [-0.13, 2.46, -1.3],
    [-0.16, 2.44, -1.12],
  ],
  [
    [-0.12, 1.3, -1.63],
    [-0.13, 1.75, -1.75],
    [-0.14, 2.1, -1.88],
    [-0.15, 2.32, -2.02],
    [-0.17, 2.3, -2.2],
  ],
  [
    [-0.12, 1.1, -1.64],
    [-0.14, 1.5, -1.8],
    [-0.15, 1.78, -2.02],
    [-0.17, 1.98, -2.24],
  ],
  [
    [-0.12, 1.6, -1.62],
    [-0.13, 2.0, -1.66],
    [-0.14, 2.4, -1.62],
    [-0.15, 2.56, -1.5],
  ],
  [
    [-0.12, 1.5, -1.62],
    [-0.13, 1.85, -1.42],
    [-0.14, 2.05, -1.26],
  ],
]
const bark = [0x5f5443, 0x6e6450, 0x574a3a, 0x67613f]

// No two canes stand in one plane.
const stood = canes.map(({ z, thick, line }, i) => {
  const lean = 0.09 * Math.sin(7.3 * i + 1)
  return {
    thick,
    foot: line[0][1] === 0,
    line: line.map(([x, y]): XYZ => [x, y, Math.max(0.06, z + (lean * y) / 2)]),
  }
})

// The plum yew right of the fountain. Its branches rise from a narrow foot and fan out, each
// closed round by needles like a brush.
const yew = { x: -0.62, z: -0.8 }
type Bough = { line: XYZ[]; edge: number }
const boughs = Array.from({ length: 62 }, (_, i): Bough => {
  const r = random(900 + i)
  const a = i * 2.39996 + 0.5 * (r() - 0.5),
    edge = Math.sqrt((i + 0.4) / 62)
  // The middle stands highest. The rim leaves off anywhere.
  const top = 2.16 - 0.5 * edge ** 3 + 0.44 * (r() - 0.5)
  const [wide, deep] = [0.62 * edge, 0.46 * edge]
  return {
    edge,
    line: Array.from({ length: 6 }, (_, k): XYZ => {
      const t = k / 5
      const out = 0.09 * edge + (1 - 0.09) * smoothly(t)
      return [
        Math.min(-0.07, yew.x + deep * Math.cos(a) * out + 0.02 * (r() - 0.5)),
        0.16 + (top - 0.16) * t,
        yew.z + wide * Math.sin(a) * out + 0.02 * (r() - 0.5),
      ]
    }),
  }
})
function smoothly(t: number) {
  return Math.sin(Math.min(1, 1.5 * t) * 1.5708) ** 1.3
}
// Small evergreens of the same kind at the corner of the gallery, in the thicket and either side
// of the pier: height, half width and whether they end in a point.
const evergreens: [x: number, z: number, tall: number, wide: number, point: boolean][] = [
  [3.62, 0.42, 1.48, 0.34, false],
  [7.35, 0.42, 1.25, 0.24, false],
  [8.5, 0.72, 1.85, 0.3, true],
  [12.4, -0.52, 1.85, 0.3, true],
]
export const westThuya = { x: -0.37, z: -3.1, tall: 0.74, wide: 1.02 }

// The weeping rose on a tall stem beside the fountain. Stout arms leave the head of the stem at
// all heights, arch out and nod. Thin twigs fork from them, most leaves sit on the outer twigs at
// the top, and only a few long shoots hang, nearly bare. A47119S.
const rose = { x: -0.42, z: -1.3, top: 3.0 }
const arms: { line: XYZ[]; thick: number; leafy: number }[] = (() => {
  const r = random(611)
  const out: { line: XYZ[]; thick: number; leafy: number }[] = []
  // It stands a hand's breadth from the wall and spreads along it.
  const free = ([x, y, z]: XYZ): XYZ => [Math.min(-0.04, x), y, z]
  const fork = (from: XYZ, way: number, long: number, rise: number, thick: number, depth: number) => {
    const bend = 0.9 * (r() - 0.5)
    const nod = depth ? 0.5 + 0.7 * r() : 0.75 + 0.5 * r()
    const line = Array.from({ length: 7 }, (_, i): XYZ => {
      const t = i / 6
      const a = way + bend * t + 0.12 * Math.sin(5 * t + 9 * bend)
      return free([
        from[0] + long * t * (1 - 0.25 * t) * Math.cos(a),
        from[1] + long * (rise * t - nod * t * t) + 0.012 * (r() - 0.5),
        from[2] + long * t * (1 - 0.25 * t) * Math.sin(a) * 1.1,
      ])
    })
    // Leaves thin out below the head of the stem.
    const height = line[4][1] - rose.top
    out.push({ line, thick, leafy: depth ? Math.max(0.12, Math.min(1, 1 + 2.2 * height)) : 0.25 })
    if (depth > 1) return
    const n = depth ? 2 + Math.floor(2 * r()) : 7
    for (let k = 0; k < n; k++) {
      const p = line[2 + Math.floor(5 * r())]
      fork(
        p,
        way + bend + 2.2 * (r() - 0.5),
        long * (0.3 + 0.35 * r()),
        0.9 * r() + (r() < 0.65 ? 0.25 : -0.5),
        thick * 0.45,
        depth + 1,
      )
    }
  }
  for (let i = 0; i < 13; i++)
    fork(
      [rose.x, rose.top - 0.16 * r(), rose.z],
      i * 2.39996 + 0.5 * r(),
      0.55 + 0.4 * r(),
      i % 4 === 3 ? 1.1 : 0.25 + 0.6 * r(),
      0.0075,
      0,
    )
  // The long shoots.
  for (let i = 0; i < 11; i++) {
    const a = i * 2.39996 + 1,
      reach = 0.45 + 0.5 * r(),
      fall = 0.7 + 0.75 * r(),
      sway = 6.3 * r()
    out.push({
      line: Array.from({ length: 9 }, (_, k): XYZ => {
        const t = k / 8
        const q = reach * Math.sin(Math.min(1, 1.3 * t) * 1.5708) + 0.05 * Math.sin(sway + 5 * t)
        return free([
          rose.x + q * Math.cos(a),
          rose.top + 0.3 * Math.sin(3.1 * Math.min(1, 1.5 * t)) * reach - fall * t * t,
          rose.z + 1.15 * q * Math.sin(a) + 0.04 * Math.sin(sway + 8 * t),
        ])
      }),
      thick: 0.0045,
      leafy: 0.22,
    })
  }
  return out
})()
function roseWood(f: Form) {
  const { x, z, top } = rose
  f.use('wood', 0x574a3a)
  f.tube(
    [
      [x, 0, z],
      [x + 0.02, 1.2, z + 0.02],
      [x - 0.01, 2.2, z - 0.01],
      [x, top + 0.05, z],
    ],
    0.02,
    6,
  )
  f.use('wood', 0x8f7f5e)
  f.tube(
    [
      [x + 0.06, 0, z + 0.03],
      [x + 0.05, top - 0.6, z + 0.02],
    ],
    0.014,
    5,
  )
  for (const { line, thick } of arms) {
    f.use('wood', 0x65553c, f.vary(0.15))
    f.tube(line, (t) => Math.max(0.0011, thick * (1 - 0.65 * t)), 3)
  }
}

export function southWood(f: Form) {
  roseWood(f)
  stood.forEach(({ line, thick }, i) => {
    f.use('wood', bark[i % 4], f.vary(0.14))
    f.tube(line, (t) => thick * (1 - 0.7 * t), 5)
  })
  climber.forEach((line, i) => {
    f.use('wood', bark[i % 4], f.vary(0.14))
    f.tube(line, (t) => (i ? 0.006 : 0.011) * (1 - 0.6 * t), 5)
  })
  // Two poles hold it.
  f.use('wood', 0x8f7f5e)
  for (const [z, top] of [
    [-1.57, 2.1],
    [-1.72, 1.75],
  ])
    f.tube(
      [
        [-0.09, 0, z],
        [-0.08, top, z + 0.02],
      ],
      0.011,
      5,
    )
  for (const { line } of boughs) {
    f.use('wood', 0x4a3c2c, f.vary(0.15))
    f.tube(line.slice(0, 4), (t) => 0.014 * (1 - 0.6 * t), 4)
  }
  // Stems of the small evergreens.
  f.use('wood', 0x352c20)
  for (const [x, z, tall] of evergreens)
    f.tube(
      [
        [x, 0, z],
        [x, tall * 0.8, z],
      ],
      0.016,
      5,
    )
  thuyaWood(f, westThuya)
}

function yewTree() {
  const r = random(41)
  const shoots: Seedling[] = []
  for (const { line, edge } of boughs) {
    const long = length(line)
    // The tip, then brush under brush as far down as light reaches the bough.
    const n = Math.round((long * (0.42 + 0.33 * edge)) / 0.2)
    for (let k = 0; k <= n; k++) {
      const t = Math.min(0.97, 1 - (k * 0.2 + 0.12) / long)
      if (t < 0.12) break
      const forks = k === 0 ? 1 : 2
      for (let j = 0; j < forks; j++) {
        const [x, y, z] = at(line, t)
        const [a, b, c] = at(line, Math.min(1, t + 0.1))
        const way = new Vector3(a - x, b - y, c - z).normalize()
        const outward = new Vector3(x - yew.x, 0, z - yew.z)
        if (outward.length() > 0.01) outward.normalize()
        if (k)
          way
            .addScaledVector(outward, 0.5 * r())
            .add(new Vector3(0.7 * (r() - 0.5), 0, 0.7 * (r() - 0.5)))
            .normalize()
        shoots.push({
          x,
          y,
          z,
          size: 0.85 + 0.3 * r(),
          height: 0.7 + 0.5 * r(),
          turn: 6.3 * r(),
          tilt: way,
          shade: Math.min(0.85, (0.55 - 0.45 * edge) * Math.min(1, k) + 0.12 * k * (1 - t)),
        })
      }
    }
  }
  for (const [x, z, tall, wide, point] of evergreens) {
    const n = Math.round(tall * wide * 330)
    for (let i = 0; i < n; i++) {
      const h = r() ** 0.85,
        a = 6.283 * r()
      const girth = wide * (point ? 1.02 - h ** 1.15 : Math.sqrt(1.02 - h ** 4) * (0.8 + 0.2 * h))
      const reach = girth * (0.55 + 0.5 * r())
      const [c, s] = [Math.cos(a), Math.sin(a)]
      shoots.push({
        x: x + reach * c * 0.75,
        y: 0.06 + (tall - 0.2) * h,
        z: z + reach * s * 0.75,
        size: 0.8 + 0.3 * r(),
        height: 0.5 + 0.35 * r(),
        turn: 6.3 * r(),
        tilt: new Vector3((1 - 0.7 * h) * c, 0.8 + 0.4 * r(), (1 - 0.7 * h) * s).normalize(),
        shade: 0.4 * r() * (1 - reach / (1.05 * girth)) + 0.15 * (1 - h),
      })
    }
  }
  grow('yewShoot', shoots)
}

// Thin leafy stems as high as the sill, each its own height, with gaps to look into. They lean out
// over the grass, and grass stands among their feet.
function thicket() {
  const r = random(63)
  const leaves: Seedling[] = [],
    flowers: Seedling[] = [],
    grass: Seedling[] = []
  for (let i = 0; i < 230; i++) {
    const x = 3.8 + 5.2 * r(),
      z = 0.08 + 0.95 * r() ** 1.1
    if (Math.hypot(x - 8.5, z - 0.72) < 0.25 || r() < 0.55 * (z - 0.4)) continue
    const wave = Math.sin(1.7 * x + 0.6) * Math.sin(4.1 * x + 3 * z)
    const tall = (1.25 - 0.75 * Math.max(0, z - 0.25) + 0.25 * wave) * (0.5 + 0.62 * r())
    const [lx, lz] = [0.5 * (r() - 0.5), 0.1 + 0.55 * r() * z]
    const line = [0, 0.35, 0.7, 1].map((t): XYZ => [
      x + lx * t * t * tall,
      0.03 + tall * t * (1 - 0.12 * t),
      z + lz * t * t * tall,
    ])
    dress(leaves, r, line, { step: 0.045, size: 1.15 })
    if (i % 14 === 0)
      flowers.push({
        x,
        y: 0.03,
        z,
        size: 0.9 + 0.3 * r(),
        height: 1.3 + 0.6 * r(),
        turn: 6.3 * r(),
        colour: [0xf0cfc6, 0xe7b9ae, 0xf3e6da][i % 3],
      })
  }
  for (let i = 0; i < 260; i++) {
    const z = 0.15 + 1.0 * r()
    grass.push({
      x: 3.7 + 5.4 * r(),
      y: 0.04,
      z,
      size: 1.1 + 0.5 * r(),
      height: 0.9 + 1.1 * r(),
      turn: 6.3 * r(),
      tilt: new Vector3(0.5 * (r() - 0.5), 1, 0.4 * (r() - 0.3)).normalize(),
      shade: 0.35 * (1 - z),
    })
  }
  grow('roseTwig', leaves)
  grow('lowRose', flowers)
  grow('fringe', grass)
}

// Round leaves on long stalks, heaped against the block of the fountain and under the yew.
function parasols() {
  const r = random(17)
  const plants: Seedling[] = []
  const put = (x: number, y: number, z: number, size: number, tall: number, lean: number) =>
    plants.push({
      x: x + 0.05 * (r() - 0.5),
      y,
      z: z + 0.05 * (r() - 0.5),
      size: size * (0.9 + 0.2 * r()),
      height: tall * (0.85 + 0.3 * r()),
      turn: 6.3 * r(),
      tilt: new Vector3(lean * -0.6 + 0.3 * (r() - 0.5), 1, lean * (r() - 0.2)).normalize(),
      // The plate shows leaves only, so the petals take the green of small leaves.
      colour: 0x7d8a52,
      shade: y < 0.3 ? 0.25 : 0,
    })
  for (const [y, z, size] of [
    [0.03, -0.9, 1.25],
    [0.05, -0.72, 1.1],
    [0.24, -0.93, 1.2],
    [0.26, -0.76, 1.0],
    [0.45, -0.95, 1.05],
    [0.5, -0.82, 0.85],
    [0.64, -0.98, 0.75],
  ])
    put(-1.13, y, z, size, 1.35, 0.4)
  for (const [x, z] of [
    [-0.25, -0.36],
    [-0.5, -0.28],
    [-0.75, -0.42],
    [-0.35, -0.12],
    [-0.95, -0.5],
  ])
    put(x, 0.03, z, 1.05, 1.15, 0.2)
  grow('nasturtium', plants)
}

function uncut(line: readonly P[], y: number, seed: number) {
  const r = random(seed)
  const sod: Seedling[] = []
  for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1], line[i]]
    const long = Math.hypot(c - a, d - b)
    // Out of the bed, which lies to the left of the line.
    const [u, v] = [(b - d) / long, (c - a) / long]
    for (let k = 0; k < long / 0.085; k++) {
      const t = r(),
        back = 0.32 * r() ** 1.4
      const tall = 0.75 + 0.55 * r() + 0.3 * Math.sin(3.1 * (a + (c - a) * t) + 2 * b)
      sod.push({
        x: a + (c - a) * t - u * back,
        y,
        z: b + (d - b) * t - v * back,
        size: 0.95 + 0.4 * r(),
        height: tall,
        turn: 6.3 * r(),
        tilt: new Vector3(0.45 * u + 0.4 * (r() - 0.5), 1, 0.45 * v + 0.4 * (r() - 0.5)).normalize(),
      })
    }
  }
  grow('fringe', sod)
}

export function southGarden() {
  const r = random(208)
  const leaves: Seedling[] = []
  stood.forEach(({ line, foot }, i) =>
    dress(leaves, r, line, {
      foot,
      from: i < 6 ? 0.8 : 0.62,
      step: foot ? 0.05 : 0.038,
      size: 1,
    }),
  )
  climber.forEach((line, i) =>
    dress(leaves, r, line, {
      foot: i === 0,
      from: 0.62,
      step: 0.014,
      size: 1.1,
      facing: new Vector3(-1, 0, 0),
    }),
  )
  // Low leafy stems left of the fountain, of which the plate shows the tops.
  for (const [x, z, tall] of [
    [-0.5, -3.55, 1.25],
    [-0.75, -3.7, 0.95],
    [-0.45, -3.85, 1.1],
    [-0.95, -3.5, 0.75],
    [-0.65, -4.05, 0.85],
  ])
    dress(
      leaves,
      r,
      [
        [x, 0.03, z],
        [x - 0.05, tall * 0.5, z + 0.04],
        [x - 0.12, tall, z + 0.1 * (r() - 0.5)],
      ],
      { step: 0.03, size: 1.1 },
    )
  for (const { line, leafy } of arms) {
    // Those of the weeping rose are small. A47119S.
    dress(leaves, r, line, { step: 0.085 / leafy, size: 0.45, facing: new Vector3(0, 1, 0) })
  }
  grow('roseTwig', leaves)
  thuyaTree(westThuya)
  yewTree()
  parasols()
  thicket()
  // A tangle of low roses at the foot of the canes that runs out over the grass.
  heap('roseSprig', 0.05, 0.3, 2.0, 0.75, {
    tall: 1.15,
    size: 1.0,
    wave: 0.4,
    step: 0.24,
    power: 2.4,
    dome: 0.45,
    lean: 0.8,
  })
  heap('roseSprig', 2.0, 0.32, 1.9, 0.5, { tall: 1.3, size: 1.05, step: 0.26, wave: 0.4, lean: 0.7 })
  heap('lowRose', 0.3, 0.42, 2.2, 0.6, {
    tall: 0.8,
    step: 0.5,
    power: 2.4,
    colours: [0xf0cfc6, 0xf3e6da, 0xe7b9ae],
  })
  // The grass by the fence has not been cut and hangs through the mesh.
  uncut(
    [
      [-1.66, -0.95],
      [-1.67, 0.9],
      [-1.32, 1.26],
      [0.28, 1.27],
      [0.86, 1.0],
    ],
    0.05,
    21,
  )
  uncut(
    [
      [2.62, 0.55],
      [2.84, 1.03],
      [3.45, 1.26],
      [8.85, 1.26],
      [9.2, 1.02],
    ],
    0.05,
    22,
  )
}
