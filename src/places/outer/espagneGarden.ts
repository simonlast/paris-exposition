import { CatmullRomCurve3, Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { bush, climber, grassPlot, hedge, ledge, looseHedge, shorn, soil } from '../../plants/gardens.ts'
import { seal } from '../../world/seal.ts'
import { group } from '../../kit/kit.ts'
import { paper } from '../../kit/paintings.ts'
import { chair, type P } from './alsace.ts'
import { bench, half, sealTurf, young } from './espagnePlan.ts'
import { shrub } from './shrub.ts'
import { hydrangea as bloom } from './clubPorch.ts'
import { leafyMound } from '../../plants/flowerBeds.ts'
import { cityLamp } from './cityLamp.ts'

// Round the Spanish pavilion: lawns with low clipped scrolls and bows, hydrangeas by the walls, bay
// trees on tall stems to the east and a bench of painted tiles behind. Read from
// RP-F-2012-96-156, A45542S, A45544, A45634S, A45637, A45638S and A45645S. The seal of
// polished stone lies on its block behind. The great bird beside the walk waits for a statue maker.
const box = [0x2b3f24, 0x365030, 0x45613a, 0x587447]
const whites = [0xf4f2ea, 0xecefdf, 0xe2e8d0, 0xf8f6f0]
// Places, half widths and heights.
const hydrangeas = [
  [3.5, 0.95, 0.6, 0.46],
  [2.6, 0.85, 0.45, 0.4],
  [-9.2, -10.9, 0.8, 0.6],
  [-8.2, -11.6, 0.8, 0.6],
  [-7.1, -11.7, 0.7, 0.55],
  [7.02, -11.2, 0.62, 0.55],
  [8.2, 0.6, 0.6, 0.5],
  [9.75, -0.9, 0.62, 0.42],
  [10.2, -1.5, 0.45, 0.36],
  [1.2, -11.9, 0.45, 0.42],
  // In flower at the corner of the west wall, at the end of the hedge (plate II-75).
  [-8.2, -1.5, 0.46, 0.52],
  [-8.2, -0.8, 0.46, 0.48],
] as const
const broad = [0x35502d, 0x45653a, 0x587a48, 0x6d8d58]
export function furniture(f: Form) {
  seat(f)
  plinth(f)
  hedges(f)
  guard(f, ...young[0])
  cityLamp(f, -10.46, 1.78)
  // A smaller lamp of the same make on the walk to the east, placed by A45638S and A47916S.
  f.at(11.8, 0, 1.9, 0, () => cityLamp(f, 0, 0), 0, 0.8)
  // The kerb across the walk, to the lawn on its other side.
  kerb(f, [11.97, -3.6], [13.85, -2.62])
  chair(f, 6.2, 5.2, 150)
  for (const tree of bays) bay(f, tree)
  // White heads no wider than a hand sit among the leaves at the top of each bush (A45638S).
  for (const [x, z, r, h] of hydrangeas) {
    const n = Math.round(44 * r)
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + x,
        q = 0.7 * r * Math.sqrt((i + 0.3) / n)
      bloom(
        f,
        [
          x + q * Math.cos(a),
          0.09 + h * (1 - 0.42 * (q / r) ** 2) + 0.07 * f.random(),
          z + q * Math.sin(a),
        ],
        0.05 + 0.03 * f.random(),
        whites,
      )
    }
    // By the west wall they cover the side to the lawn as well (plate II-75, A45634S).
    if (x === -8.2)
      for (let i = 0; i < 34; i++) {
        const a = Math.PI * (0.55 + 0.9 * ((i * 0.618034) % 1)),
          up = (i * 0.7548777) % 1,
          out = r * (1.42 - 0.62 * up ** 2)
        bloom(
          f,
          [x + out * Math.cos(a), 0.14 + 0.92 * h * up, z + out * Math.sin(a)],
          0.05 + 0.025 * f.random(),
          whites,
        )
      }
  }
}

// Dressed kerbstones, a hand high, with open joints.
function kerb(f: Form, [x0, z0]: P, [x1, z1]: P) {
  const long = Math.hypot(x1 - x0, z1 - z0),
    n = Math.round(long / 1.05)
  f.at(x0, 0, z0, (Math.atan2(z1 - z0, x1 - x0) * 180) / Math.PI, () => {
    for (let i = 0; i < n; i++) {
      f.use('stone', 0xaaa598, f.vary(0.07))
      f.box(((i + 0.5) * long) / n, -0.05, 0, long / n - 0.008, 0.13, 0.16, 0.012)
    }
  })
}

// Clipped hedges against the walls, and the low scrolls of box in the grass.
function hedges(f: Form) {
  for (const [x, z, rx, rz, h] of [
    [-7.6, 0.75, 0.9, 0.45, 0.42],
    [-2.9, 0.35, 0.7, 0.42, 0.5],
    [3.0, 0.35, 0.75, 0.42, 0.5],
    [6.9, 0.85, 0.9, 0.42, 0.5],
    [7.0, -10.95, 0.8, 0.3, 0.55],
    [-6.6, -10.75, 1.3, 0.5, 0.6],
  ])
    shrub(f, {
      x,
      z,
      rx,
      rz,
      h,
      square: 4,
      crown: 0.3,
      foot: 0.9,
      leaf: 0.034,
      density: 1500,
      colours: box,
    })
  // A low bed of broad leaves along the west wing and round its corner, a clipped cube
  // by the young tree, and the same planting west of the steps (RP-F-2012-96-156).
  for (const [x, z, rx, rz, h] of [
    [-8.1, 0.15, 0.6, 0.5, 0.34],
    [-7.5, 0.65, 0.95, 0.55, 0.32],
    [-3.6, 1.0, 1.25, 0.55, 0.36],
  ])
    shrub(f, {
      x,
      z,
      rx,
      rz,
      h,
      square: 3,
      crown: 0.5,
      foot: 1,
      leaf: 0.055,
      density: 900,
      colours: broad,
    })
  shrub(f, {
    x: -6.95,
    z: 1.4,
    rx: 0.36,
    rz: 0.36,
    h: 0.42,
    square: 8,
    crown: 0.06,
    foot: 1,
    leaf: 0.028,
    density: 2600,
    colours: box,
  })
}
// Bows of box in the lawn behind the bench. Thin grass runs in between them (A45637).
const bows: P[][] = [
  [
    [7.03, -12.05],
    [6.97, -11.8],
    [6.99, -11.5],
    [7.0, -11.2],
  ],
  [
    [6.7, -12.26],
    [6.68, -12.1],
    [6.52, -12.0],
    [6.25, -12.0],
  ],
  [
    [6.78, -11.52],
    [6.58, -11.47],
    [6.44, -11.35],
  ],
  [
    [6.35, -11.83],
    [6.09, -11.82],
    [5.9, -11.72],
    [5.84, -11.54],
  ],
  [
    [6.33, -12.96],
    [6.35, -12.81],
    [6.28, -12.68],
    [6.16, -12.59],
    [6.03, -12.56],
  ],
  [
    [5.97, -12.5],
    [5.92, -12.37],
    [5.94, -12.22],
    [6.01, -12.09],
  ],
  [
    [6.14, -13.18],
    [5.94, -13.17],
    [5.83, -13.06],
    [5.83, -12.89],
  ],
  [
    [5.95, -12.6],
    [5.76, -12.69],
    [5.6, -12.73],
    [5.35, -12.7],
  ],
  [
    [5.32, -12.54],
    [5.27, -12.4],
    [5.23, -12.26],
  ],
  [
    [5.39, -13.17],
    [5.21, -13.2],
    [5.05, -13.05],
    [5.08, -12.82],
    [5.23, -12.66],
  ],
]

// Bay trees with round heads, loosely clipped, each on one thin dark stem: place, radius,
// height of the middle and bow of the stem, measured on A45638S, the last one on A45637 as well.
const bays: [x: number, z: number, r: number, y: number, lean: number][] = [
  [8.65, -2.5, 0.39, 1.42, 0.02],
  [8.4, -4.3, 0.38, 1.38, -0.01],
  [8.2, -6.05, 0.46, 1.48, -0.03],
  [8.65, -9.9, 0.38, 1.53, 0.01],
]
function bay(f: Form, [x, z, , y, lean]: (typeof bays)[number]) {
  f.use('wood', 0x2e2a24)
  f.tube(
    [
      [x, 0, z],
      [x + lean, 0.45, z],
      [x + 0.4 * lean, 0.95, z + 0.01],
      [x, y, z],
    ],
    0.02,
    8,
  )
  // The dish of dug earth round its foot.
  f.use('wood', 0x3a3127)
  f.tube(
    Array.from({ length: 13 }, (_, i): XYZ => [
      x + 0.2 * Math.cos((i * Math.PI) / 6),
      0.05,
      z + 0.2 * Math.sin((i * Math.PI) / 6),
    ]),
    0.022,
    5,
  )
}
// Iron hoops and slats that kept carts from a young tree.
function guard(f: Form, x: number, z: number) {
  f.use('metal', 0x33393a)
  const n = 9
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n,
      p = (r: number, y: number): XYZ => [x + r * Math.cos(a), y, z + r * Math.sin(a)]
    f.tube(
      [p(0.27, 0), p(0.26, 0.3), p(0.2, 1.0), p(0.19, 1.72), p(0.23, 1.86), p(0.29, 1.95)],
      0.0075,
      5,
    )
  }
  for (const [y, r] of [
    [0.32, 0.255],
    [1.0, 0.202],
    [1.66, 0.192],
  ]) {
    const hoop: XYZ[] = Array.from({ length: 19 }, (_, i) => [
      x + r * Math.cos((i * Math.PI) / 9),
      y,
      z + r * Math.sin((i * Math.PI) / 9),
    ])
    f.tube(hoop, 0.009, 5)
  }
}

// The bench: blue scrolls on straw yellow tiles, within bands of deep blue (A45637).
const blue = 0x34416a
function seat(f: Form) {
  const { w, d } = bench
  f.at(bench.x, 0, bench.z, bench.bearing, () => {
    const [back_, arm, wide] = [1.32, 0.83, 0.2]
    // Built of glazed tiles a hand's length wide, each its own dip of blue, with fine joints.
    const laid = (x: number, z: number, wide: number, high: number, deep: number) => {
      f.use('tile', 0x4b5061)
      f.box(x, 0, z, wide - 0.006, high - 0.003, deep - 0.006)
      const [n, m, k] = [wide, high, deep].map((long) => Math.max(1, Math.round(long / 0.2)))
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++)
          for (let l = 0; l < k; l++) {
            if (i > 0 && i < n - 1 && l > 0 && l < k - 1 && j < m - 1) continue
            f.use('tile', blue, f.vary(0.16))
            f.box(
              x + ((i + 0.5) / n - 0.5) * wide,
              (j * high) / m,
              z + ((l + 0.5) / k - 0.5) * deep,
              wide / n - 0.003,
              high / m - 0.003,
              deep / k - 0.003,
              0.004,
            )
          }
    }
    laid(0, -d / 2 + 0.12, w - 0.36, back_, 0.24)
    for (const s of [-1, 1]) laid(s * (w / 2 - wide / 2), 0, wide, arm, d)
    laid(0, 0.06, w - 2 * wide, 0.42, d - 0.16)
  })
}
// Bricks on edge under the seal, their long sides upright, in open joints (A45638S).
function plinth(f: Form) {
  const { long, w, brick, top } = seal
  f.at(seal.x, top - brick, seal.z, seal.bearing, () => {
    // The joints are open and black in the plate, the bricks pale and hardly red.
    f.use('stone', 0x2e2722)
    f.box(0, -0.1, 0, w - 0.02, brick + 0.09, long - 0.02)
    const n = 9
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        f.use('stone', [0xa88e7f, 0xa08573, 0xad9686][Math.floor(f.random() * 3)], f.vary(0.09))
        f.box(
          (s * w) / 4,
          -0.1,
          ((i + 0.5) / n - 0.5) * long,
          w / 2 - 0.006,
          brick + 0.1,
          long / n - 0.011,
          0.004,
        )
      }
  })
}
// The painted tiles, each piece laid flat out of the photograph by tools/spain_bench.py: the back,
// the inner side of an arm and a length of the strip, as [left, top, width, height] in pixels.
const art = { back: [0, 0, 768, 437], arm: [776, 0, 240, 230], strip: [776, 240, 78, 120] } as const
function tiles() {
  const { w, d } = bench
  const p: number[] = [],
    uv: number[] = [],
    index: number[] = []
  // `from` is the lower left corner as seen, `along` and `up` the two sides. `turns` lays the
  // picture that many times along and up.
  const lay = (piece: keyof typeof art, from: XYZ, along: XYZ, up: XYZ, turns: P = [1, 1], part = 1) => {
    const [x, y, wide, high] = art[piece]
    const [nx, ny] = turns
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const n = p.length / 3
        for (const [u, v] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          for (let k = 0; k < 3; k++)
            p.push(from[k] + (along[k] * (i + u)) / nx + (up[k] * (j + v)) / ny)
          // Half a pixel inside, so that no neighbour shows at the edge.
          uv.push((x + 0.5 + u * (wide - 1)) / 1024, 1 - (y + 0.5 + (1 - v) * (high * part - 1)) / 448)
        }
        index.push(n, n + 1, n + 2, n, n + 2, n + 3)
      }
  }
  const wide = 0.2,
    skin = 0.002
  const a = w / 2 - wide - 0.03
  lay('back', [-a, 0.44, -d / 2 + 0.24 + skin], [2 * a, 0, 0], [0, 0.82, 0])
  // Inner sides of the arms. The seat runs up to them.
  const z = [-d / 2 + 0.28, d / 2 - 0.04]
  const s = w / 2 - wide - skin
  lay('arm', [s, 0.44, z[0]], [0, 0, z[1] - z[0]], [0, 0.34, 0])
  lay('arm', [-s, 0.44, z[1]], [0, 0, z[0] - z[1]], [0, 0.34, 0])
  // Seat and front show the same scrolls, too flat to the eye to copy. Outsides and back are inferred.
  lay('arm', [-a, 0.42 + skin, d / 2 - 0.05], [2 * a, 0, 0], [0, 0, 0.32 - d], [3, 1])
  lay('arm', [-a, 0.04, d / 2 - 0.02 + skin], [2 * a, 0, 0], [0, 0.34, 0], [4, 1])
  lay('back', [w / 2 - 0.24, 0.44, -d / 2 - skin], [0.48 - w, 0, 0], [0, 0.82, 0])
  for (const e of [-1, 1]) {
    const x = e * (w / 2 + skin)
    lay('arm', [x, 0.05, (-e * -d) / 2 - e * 0.05], [0, 0, -e * (d - 0.1)], [0, 0.73, 0], [2, 2])
    const m = e * (w / 2 - wide / 2) - 0.066
    lay('strip', [m, 0.05, d / 2 + skin], [0.132, 0, 0], [0, 0.72, 0], [1, 4])
    // Up the narrow end of the back, over the arm.
    const end = e * (w / 2 - 0.18 + skin)
    lay('strip', [end, 0.86, -d / 2 + 0.12 + e * 0.06], [0, 0, -e * 0.12], [0, 0.4, 0], [1, 2])
  }
  paper('spain-bench', p, uv, index, { tone: 0x8f917f, glaze: true })
}

// Loose bushes: a few bare dark canes with light between them, leaves in the upper two thirds
// (A45637). Place, half width and height.
function privet(bushes: readonly (readonly [number, number, number, number])[]) {
  const shoots: Seedling[] = []
  for (const [x, z, r, h] of bushes)
    for (let i = 0; i < 4; i++) {
      const a = 1.6 * i + 5 * x + 3 * z
      shoots.push({
        x: x + 0.55 * r * Math.cos(a),
        y: 0,
        z: z + 0.55 * r * Math.sin(a),
        // Upright, with leaves no longer than a thumb's joint.
        size: 0.6 + 0.14 * Math.abs(Math.sin(7 * x + i)),
        height: (h / 1.15) * (1 - 0.07 * i),
        turn: 2.1 * i + x + z,
      })
    }
  grow('canes', shoots)
}

// A close hedge of privet along z, in leaf to the ground. The shoots keep the size they have on a bush
// of 1.2 m and stand with their feet below the ground: pressed to a lower height their leaves lay
// flat, and their bare stems showed.
function privetHedge(x: number, from: number, to: number, w: number, h: number) {
  hedge(x, (from + to) / 2, w, to - from, h - 0.06)
  const n = Math.round((to - from) * 25)
  grow(
    'canes',
    Array.from({ length: n }, (_, i): Seedling => {
      const k = (i * 0.618034) % 1
      return {
        x: x + 0.35 * w * ((i % 3) - 1),
        y: h - 1.08 + 0.09 * k,
        z: from + ((i + 0.5) / n) * (to - from),
        size: 0.62 + 0.14 * k,
        height: 0.92,
        turn: 2.4 * i,
      }
    }),
  )
}

// Open bows of close little hedges a hand high in the lawn behind the bench, each read on the
// ground of A45637. What the bench and the hedge hide there is left out.
// Those in curls on the front lawns are in RP-F-2012-96-156.
function clippedBows() {
  const tufts: Seedling[] = []
  const curl = (cx: number, cz: number, r: number, from: number, turns: number) =>
    Array.from({ length: 17 }, (_, i): P => {
      const a = from + (turns * 2 * Math.PI * i) / 16,
        q = r * (1 - (0.72 * i) / 16)
      return [cx + q * Math.cos(a), cz + q * Math.sin(a)]
    })
  const curls = [
    [-9.9, -1.25],
    [-6.2, 2.2],
  ].flatMap(([x, z]) =>
    [-1, 1].flatMap((s) => [
      curl(x + s * 0.62, z, 0.5, s > 0 ? Math.PI : 0, s * 1.25),
      curl(x + s * 0.55, z + 0.55, 0.3, s > 0 ? Math.PI : 0, -s * 1.1),
    ]),
  )
  for (const [k, bow] of [...bows, ...curls].entries()) {
    const line = new CatmullRomCurve3(bow.map(([x, z]) => new Vector3(x, 0, z)))
    const n = Math.round(line.getLength() * 46)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        { x, z } = line.getPointAt(t),
        run = line.getTangentAt(t),
        // Round the section from one side over the top to the other.
        a = Math.PI * (0.08 + 0.84 * ((i * 0.618034 + 0.37 * k) % 1)),
        even = (i * 0.7548777 + 0.61 * k) % 1
      const [out, rise] = [Math.cos(a), Math.sin(a)]
      tufts.push({
        x: x - 0.045 * out * run.z,
        y: 0.015 + 0.075 * rise,
        z: z + 0.045 * out * run.x,
        size: 0.27 + 0.07 * even,
        height: 0.36 + 0.3 * even,
        turn: 6.3 * ((i * 0.5698403) % 1),
        tilt: new Vector3(-out * run.z, rise + 0.35, out * run.x).normalize(),
        shade: 0.12 + 0.35 * (1 - rise),
      })
    }
  }
  grow('box', tufts)
}

export function espagneGarden() {
  clippedBows()
  group(bench.x, 0, bench.z, bench.bearing, tiles)
  // Hydrangeas before the walls: glossy dark leaves. Their heads are in furniture().
  for (const [x, z, r, h] of hydrangeas)
    leafyMound('bankleaf', [x, 0.04, z], [1.75 * r, 0.8 * h, 1.75 * r], 3 * x + z, {
      step: 0.135,
      long: z < -11 && x > 0 ? 0.15 : 0.2,
      reach: 0.27,
      shade: 0.12,
    })
  for (const [x, z, r, h] of [
    [-6.2, 0.75, 0.55, 0.42],
    [-5.1, 0.8, 0.45, 0.36],
    [6.0, 0.85, 0.5, 0.45],
    [9.0, 0.4, 0.5, 0.6],
  ])
    bush(x, z, r, h)
  // A close privet hedge along the wall behind the bench, a little over its back, its shoots
  // uncut. Loose bushes of the same stand at the back of the bench and cover the near arm (A45637).
  group(2.55, 0, -11.02, 90, () => looseHedge(0, -2.75, 2.75, 0.62, 1.29))
  // Knee-high behind the bows and before the hydrangeas, of the same privet, its near face read on
  // the ground of A45638S.
  privetHedge(7.52, -13.5, -10.6, 0.4, 0.44)
  privet([
    [3.66, -12.35, 0.2, 1.12],
    [3.68, -12.9, 0.22, 1.16],
    [3.62, -13.42, 0.22, 1.05],
    [3.35, -13.82, 0.2, 0.92],
    [2.95, -13.8, 0.2, 0.86],
    [2.58, -13.78, 0.18, 0.8],
  ])
  // A patch in the grass to the east, between the two animals: low plants with pale leaves, and
  // rounded dull pink heads at the far end and along the walk. Its outline and the strip of bare
  // earth past the far animal are read on the ground of A45638S.
  const leafy: Seedling[] = [],
    pink: Seedling[] = []
  for (let i = 0; i < 130; i++) {
    const [u, v, k] = [(i * 0.618034) % 1, (i * 0.7548777) % 1, (i * 0.37) % 1]
    const z = -6.5 - 3 * u,
      wide = 0.78 * Math.sin(Math.PI * (0.12 + 0.76 * u)) ** 0.6
    // Plants stand lower towards the grass.
    const edge = 1 - 0.35 * Math.abs(2 * v - 1) ** 3
    const plant = {
      x: 9.25 + 0.12 * u + wide * (2 * v - 1),
      y: 0.02,
      z,
      size: (0.58 + 0.22 * k) * edge,
      height: (0.5 + 0.26 * k) * edge,
      turn: 2.4 * i,
      colour: [0xe0b9c2, 0xe8cbd0, 0xd6a6b2][i % 3],
    }
    ;(k < 0.55 - 0.5 * u + 0.25 * v ? pink : leafy).push(plant)
  }
  grow('foliage', leafy)
  grow('pelargonium', pink)
  soil([...leafy, ...pink], 0.12)
  soil(
    Array.from({ length: 12 }, (_, i) => ({ x: 10.45 - 0.035 * i, z: -4.3 - 0.24 * i })),
    0.2,
  )
  // Geraniums that hang from the terraces, and thin climbers by the balconies.
  for (const s of [-1, 1]) {
    group(s * 7.05, 0, -0.93, s * 90, () =>
      ledge(0, 5.3, 0, 0.56, { depth: 0.2, rise: 0.52, drop: 0.45, flowers: 'salmon', bloom: 0.35 }),
    )
    group(s * 7.05, 0, -1.9, s * 90, () =>
      ledge(0, 5.3, 0, 0.56, { depth: 0.2, rise: 0.48, drop: 0.4, flowers: 'salmon', bloom: 0.3 }),
    )
    climber(s * 4.35, 5.3, -0.16, 0.4, 2.4, 0.4)
  }
  // Dark climbers up both sides of the openings on the west terrace, thickest at the one by the
  // front (plate II-75; thin still in RP-F-2012-96-156).
  for (const [z, thick, high] of [
    [-0.93, 0.9, 1.75],
    [-1.9, 0.5, 0.75],
  ])
    group(-6.67, 0, z, -90, () => {
      climber(-0.34, 5.3, 0, 0.3, high, thick)
      climber(0.34, 5.3, 0, 0.3, 0.9 * high, thick)
    })
  // Clipped along the foot of the west wall, from the steps to the flowers (plate II-75).
  privetHedge(-half - 0.3, -4.55, -1.95, 0.42, 0.5)
  privetHedge(-half - 0.3, -10.1, -8.1, 0.42, 0.5)
  for (const [x, z, r, y] of bays)
    shorn(
      x,
      0,
      z,
      Array.from({ length: 10 }, (_, i): [number, number] => {
        const a = (i / 9) * Math.PI
        // The heads are a little flat below, where the shears hardly reach.
        return [0.86 * r * Math.sin(a) ** 0.75, y - 0.84 * r * Math.cos(a) * (i < 5 ? 0.85 : 1)]
      }),
      0.05,
      'baySprig',
      // Small sprigs, or the ball is ragged where the plates show a round head.
      0.36,
    )
  // Before the east wall, cut level by hand long ago, with a gap between where the foot of the wall
  // shows over low growth. Their ends are read on the ground of A45638S.
  // Shoots of a summer stand over the cut (A45638S).
  privetHedge(7.78, -4.85, -2.2, 0.4, 0.86)
  privetHedge(7.78, -10.1, -6.85, 0.46, 1.04)
  // It turns the corner behind the last bay (A45637, A45638S).
  hedge(7.74, -10.32, 0.88, 0.5, 1.05)
  privetHedge(7.8, -6.75, -4.95, 0.3, 0.36)
  const flat = () => 0.05
  grassPlot(
    'espagne-west',
    [
      [-half - 0.1, -2.0],
      [-7.2, 0.3],
      [-7.2, 0.9],
      [-2.0, 0.75],
      [-1.9, 1.4],
      [-2.6, 2.4],
      [-4.4, 3.3],
      [-7, 3.9],
      [-10, 4.0],
      [-12.6, 3.0],
      [-13.2, 0],
      // Along the gravel before the side door, and a strip under the hedge (plate II-75).
      [-12.9, -2.6],
      [-10.7, -2.45],
      [-9.1, -2.55],
      [-8.85, -3.0],
      [-8.8, -4.7],
      [-half - 0.1, -4.7],
    ],
    flat,
  )
  grassPlot(
    'espagne-north-west',
    [
      // It swells out before the door, round the bronze animal, with gravel between it and the steps.
      [-half - 0.1, -8.1],
      [-8.85, -8.0],
      [-8.86, -6.6],
      [-8.95, -6.0],
      [-9.17, -5.52],
      [-9.52, -5.15],
      [-10, -4.9],
      [-10.5, -4.8],
      [-10.95, -4.86],
      [-11.35, -5.06],
      [-11.62, -5.42],
      [-11.78, -5.95],
      [-11.87, -6.8],
      [-12.1, -8.1],
      [-12.8, -9],
      [-12.6, -12.6],
      [-6, -13],
      [-2.2, -12.6],
      [-2.2, -10.7],
      [-half - 0.1, -10.2],
    ],
    flat,
  )
  grassPlot(
    'espagne-front',
    [
      [2.1, 0.75],
      [7.2, 0.6],
      [8.4, 0.2],
      [8.6, 1.3],
      [7, 1.75],
      [4, 1.6],
      [2.4, 1.4],
    ],
    flat,
  )
  // Its edge along the walk, the round end by the lamp and the kerb are measured in A45638S.
  grassPlot(
    'espagne-east',
    [
      [half + 0.1, 0.35],
      [8.7, 0.3],
      [8.7, 1.5],
      [9.4, 2.15],
      [10.2, 2.25],
      [10.9, 2],
      [11.6, 0.6],
      [11.95, -1.6],
      [11.92, -3.5],
      [11.8, -6.8],
      [11.7, -9.7],
      [11.4, -11.8],
      [10.6, -13.6],
      [8.6, -14.9],
      [6.2, -15.5],
      [4.0, -15.6],
      [3.45, -13.6],
      [3.45, -11.2],
      [4.0, -10.75],
      [5.6, -10.73],
      [6.9, -10.56],
      [half + 0.1, -10.2],
    ],
    sealTurf,
  )
  grassPlot(
    'espagne-north',
    [
      [-0.8, -10.9],
      [3.4, -10.9],
      [2.9, -12.6],
      [2.4, -15.2],
      [0.4, -15.6],
      [-1.2, -14.4],
    ],
    flat,
  )
}
