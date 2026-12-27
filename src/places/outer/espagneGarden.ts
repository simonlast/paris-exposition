import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { bush, climber, grassPlot, hedge, ledge, shorn, soil } from '../../plants/gardens.ts'
import { group } from '../../kit/kit.ts'
import { chair, type P } from './alsace.ts'
import { bench, half, young } from './espagnePlan.ts'
import { curl, joints } from './espagneTile.ts'
import { shrub } from './shrub.ts'
import { hydrangea as bloom } from './clubPorch.ts'
import { leafyMound } from '../../plants/flowerBeds.ts'
import { cityLamp } from './cityLamp.ts'

// Round the Spanish pavilion: lawns with low clipped scrolls, hydrangeas by the walls, bay
// trees on tall stems to the east and a bench of painted tiles behind. Read from
// RP-F-2012-96-156, A45542S, A45544, A45634S, A45637, A45638S and A45645S. The animals of
// polished stone that lay on the grass wait for a statue maker.
const box = [0x2b3f24, 0x365030, 0x45613a, 0x587447]
const whites = [0xf4f2ea, 0xecefdf, 0xe2e8d0, 0xf8f6f0]
// Places, half widths and heights.
const hydrangeas = [
  [3.5, 0.95, 0.6, 0.46],
  [2.6, 0.85, 0.45, 0.4],
  [-9.2, -10.9, 0.8, 0.6],
  [-8.2, -11.6, 0.8, 0.6],
  [-7.1, -11.7, 0.7, 0.55],
  [7.1, -11.0, 0.95, 0.62],
  [8.2, 0.6, 0.6, 0.5],
  [9.75, -0.9, 0.62, 0.42],
  [10.2, -1.5, 0.45, 0.36],
  [1.2, -11.9, 0.45, 0.42],
] as const
const broad = [0x35502d, 0x45653a, 0x587a48, 0x6d8d58]
export function furniture(f: Form) {
  seat(f)
  hedges(f)
  guard(f, ...young[0])
  cityLamp(f, -10.46, 1.78)
  // A smaller lamp of the same make on the walk to the east, placed by A45638S and A47916S.
  f.at(11.8, 0, 1.9, 0, () => cityLamp(f, 0, 0), 0, 0.8)
  // The kerb across the walk, to the lawn on its other side.
  kerb(f, [11.97, -3.6], [13.85, -2.62])
  chair(f, 6.2, 5.2, 150)
  for (const tree of bays) bay(f, tree)
  // White heads crowd together at the top of each bush, larger ones in the middle (A45638S).
  for (const [x, z, r, h] of hydrangeas) {
    const n = Math.round(30 * r)
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + x,
        q = 0.62 * r * Math.sqrt((i + 0.3) / n)
      bloom(
        f,
        [
          x + q * Math.cos(a),
          0.06 + h * (1 - 0.45 * (q / r) ** 2) + 0.07 * f.random(),
          z + q * Math.sin(a),
        ],
        0.055 + 0.035 * f.random(),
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
    [-8.35, -9.0, 0.5, 1.0, 0.5],
    [-8.3, -3.0, 0.5, 1.35, 0.48],
    [-7.6, 0.75, 0.9, 0.45, 0.42],
    [-2.9, 0.35, 0.7, 0.42, 0.5],
    [3.0, 0.35, 0.75, 0.42, 0.5],
    [6.9, 0.85, 0.9, 0.42, 0.5],
    [7.0, -10.75, 0.9, 0.45, 0.9],
    [-6.6, -10.75, 1.3, 0.5, 0.6],
    // Close round the bench: at its end by the wall, behind its back and beside the near arm.
    [1.75, -10.95, 1.15, 0.34, 1.3],
    [3.72, -12.45, 0.33, 1.3, 1.4],
    [2.95, -13.92, 0.65, 0.3, 0.85],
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
    [-9.0, -1.0, 0.75, 1.5, 0.34],
    [-8.9, 0.9, 0.95, 0.75, 0.32],
    [-7.4, 1.3, 1.0, 0.55, 0.3],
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
    x: -6.75,
    z: 1.95,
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
  // Little borders in curls, no higher than a hand.
  const twig = (cx: number, cz: number, r: number, from: number, turns: number) => {
    const n = Math.round(r * 60 * Math.abs(turns))
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        a = from + turns * 2 * Math.PI * t,
        q = r * (1 - 0.72 * t)
      const [x, z] = [cx + q * Math.cos(a), cz + q * Math.sin(a)]
      for (let k = 0; k < 7; k++) {
        const [dx, dz] = [(f.random() - 0.5) * 0.13, (f.random() - 0.5) * 0.13]
        f.leaf([x + dx, 0.05 + 0.1 * f.random(), z + dz], up, 0.035, box)
      }
    }
  }
  for (const [x, z] of [
    [-10.4, -2.2],
    [-6.2, 2.2],
    [1.6, -13.4],
  ])
    for (const s of [-1, 1]) {
      twig(x + s * 0.62, z, 0.5, s > 0 ? Math.PI : 0, s * 1.25)
      twig(x + s * 0.55, z + 0.55, 0.3, s > 0 ? Math.PI : 0, -s * 1.1)
    }
}
const up = new Vector3(0, 1, 0)

// Bay trees with round heads, loosely clipped, each on one thin dark stem: place, radius,
// height of the middle and bow of the stem, all four measured on A45638S.
const bays: [x: number, z: number, r: number, y: number, lean: number][] = [
  [8.65, -2.5, 0.39, 1.42, 0.02],
  [8.4, -4.3, 0.38, 1.38, -0.01],
  [8.2, -6.05, 0.46, 1.48, -0.03],
  [8.38, -9.05, 0.45, 1.5, 0.01],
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
const blue = 0x3a4a86,
  straw = 0xc2b984
const strokes = [0x34457f, 0x5a6c9e, 0x8f9bb4]
function seat(f: Form) {
  const { w, d } = bench
  f.at(bench.x, 0, bench.z, bench.bearing, () => {
    const [back_, arm, wide] = [1.32, 0.83, 0.2]
    f.use('tile', blue)
    f.box(0, 0, -d / 2 + 0.12, w - 0.36, back_, 0.24, 0.012)
    for (const s of [-1, 1]) f.box(s * (w / 2 - wide / 2), 0, 0, wide, arm, d, 0.012)
    f.box(0, 0, 0.06, w - 2 * wide, 0.42, d - 0.16, 0.012)
    const inner = w - 2 * wide
    // Back, seat and front of the seat.
    field(f, inner / 2 - 0.03, 0.46, 1.26, 0.002 - d / 2 + 0.24, 1)
    f.at(0, 0.42, d / 2 - 0.02, 0, () => field(f, inner / 2 - 0.02, 0.03, 0.66, 0.002, 2), -Math.PI / 2)
    field(f, inner / 2 - 0.02, 0.04, 0.39, 0.06 + (d - 0.16) / 2 + 0.002, 2)
    f.at(0, 0, -d / 2, 180, () => field(f, (w - 0.36) / 2 - 0.06, 0.06, 1.26, 0.002, 1))
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - wide)
      f.at(x, 0, 0.12, s < 0 ? 90 : -90, () =>
        f.at(0, 0, 0, 180, () => field(f, 0.3, 0.46, 0.79, 0.002, 3)),
      )
      f.at(s * (w / 2), 0, 0, s < 0 ? 90 : -90, () => field(f, d / 2 - 0.05, 0.05, 0.79, 0.002, 1))
      f.at(s * (w / 2 - wide / 2), 0, d / 2, 0, () => strip(f, 0.066, 0.05, 0.82))
    }
  })
}
// Scrolls that mirror each other about the middle, with a lily between them.
function field(f: Form, w: number, b: number, t: number, z: number, kind: number) {
  f.use('tile', straw)
  f.quad([-w, b, z], [w, b, z], [w, t, z], [-w, t, z])
  const h = t - b
  const rows = Math.max(1, Math.round(h / 0.45))
  const r = Math.min(w / 3.4, h / rows / 2.7)
  const cols = Math.max(1, Math.round(w / (r * 3)))
  let lift = z + 0.0015
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      for (const s of [-1, 1]) {
        const x = s * ((i + 0.5) / cols) * w,
          y = b + ((j + 0.5) / rows) * h
        const turn = (i + j + kind) % 2 ? 1 : -1
        curl(f, x, y + r * 0.35, lift, r, s > 0 ? 0 : Math.PI, s * turn * 1.35, r * 0.42, strokes)
        lift += 0.0006
        curl(
          f,
          x - s * r * 0.5,
          y - r * 0.95,
          lift,
          r * 0.55,
          s > 0 ? Math.PI : 0,
          -s * turn * 1.2,
          r * 0.3,
          strokes,
        )
        curl(
          f,
          x + s * r * 0.9,
          y - r * 0.9,
          lift,
          r * 0.4,
          Math.PI / 2,
          s * turn * 1.1,
          r * 0.22,
          strokes,
        )
        lift += 0.0006
      }
  // The lily up the middle.
  for (const s of [-1, 1])
    for (let k = 0; k < rows + 1; k++) {
      f.use('tile', strokes[k % 2])
      const y = b + (h * (k + 0.2)) / (rows + 1.2)
      const p: XYZ[] = [
        [0, y, lift],
        [s * r * 0.28, y + r * 0.7, lift],
        [s * r * 0.12, y + r * 1.25, lift],
        [0, y + r * 0.9, lift],
      ]
      if (s > 0) f.quad(p[0], p[1], p[2], p[3])
      else f.quad(p[3], p[2], p[1], p[0])
    }
  f.use('tile', blue)
  for (const s of [-1, 1]) f.box(s * (w - 0.008), b, z, 0.016, h, 0.006)
  joints(f, -w + 0.012, b + 0.004, w - 0.012, t - 0.004, z + 0.0006, 0.15, 0xa79f78)
}
function strip(f: Form, w: number, b: number, t: number) {
  f.use('tile', straw)
  f.quad([-w, b, 0.002], [w, b, 0.002], [w, t, 0.002], [-w, t, 0.002])
  const n = Math.round((t - b) / 0.12)
  for (let i = 0; i < n; i++)
    curl(
      f,
      0,
      b + ((i + 0.5) * (t - b)) / n,
      0.004,
      w * 0.72,
      i % 2 ? 0 : Math.PI,
      i % 2 ? 1.3 : -1.3,
      w * 0.36,
      strokes,
    )
}

export function espagneGarden() {
  // Hydrangeas before the walls: glossy dark leaves. Their heads are in furniture().
  for (const [x, z, r, h] of hydrangeas)
    leafyMound('bigleaf', [x, 0.04, z], [1.8 * r, 0.72 * h, 1.8 * r], 3 * x + z, {
      step: 0.12,
      long: 0.22,
    })
  for (const [x, z, r, h] of [
    [-6.2, 0.75, 0.55, 0.42],
    [-5.1, 0.8, 0.45, 0.36],
    [6.0, 0.85, 0.5, 0.45],
    [9.0, 0.4, 0.5, 0.6],
  ])
    bush(x, z, r, h)
  // A bed in the grass to the east, between the two animals: low plants with pale leaves close
  // together, and rounded dull pink heads, most of them towards the far end (A45638S).
  const leafy: Seedling[] = [],
    pink: Seedling[] = []
  for (let i = 0; i < 90; i++) {
    const [u, v, k] = [(i * 0.618034) % 1, (i * 0.7548777) % 1, (i * 0.37) % 1]
    const plant = {
      x: 9.65 - 1.2 * u + 1.05 * (v - 0.5),
      y: 0.04,
      z: -5.7 - 2.9 * u,
      size: 0.85 + 0.3 * k,
      height: 0.55 + 0.25 * k,
      turn: 2.4 * i,
      colour: [0xe0b9c2, 0xe8cbd0, 0xd6a6b2][i % 3],
    }
    ;(k < 0.2 + 0.45 * u ? pink : leafy).push(plant)
  }
  grow('foliage', leafy)
  grow('pelargonium', pink)
  soil([...leafy, ...pink], 0.2)
  // Geraniums that hang from the terraces, and thin climbers by the balconies.
  for (const s of [-1, 1]) {
    group(s * 7.05, 0, -0.93, s * 90, () =>
      ledge(0, 5.3, 0, 0.56, { depth: 0.2, rise: 0.4, drop: 0.45, flowers: 'salmon', bloom: 0.25 }),
    )
    group(s * 7.05, 0, -1.9, s * 90, () =>
      ledge(0, 5.3, 0, 0.56, { depth: 0.2, rise: 0.36, drop: 0.4, flowers: 'salmon', bloom: 0.2 }),
    )
    climber(s * 4.35, 5.3, -0.16, 0.4, 2.4, 0.4)
  }
  for (const [x, z, r, y] of bays)
    shorn(
      x,
      0,
      z,
      Array.from({ length: 10 }, (_, i): [number, number] => {
        const a = (i / 9) * Math.PI
        // The heads are a little flat below, where the shears hardly reach.
        return [0.9 * r * Math.sin(a) ** 0.75, y - 0.86 * r * Math.cos(a) * (i < 5 ? 0.85 : 1)]
      }),
      0.05,
      'baySprig',
    )
  // Before the east wall, cut level by hand, with a gap for the window between.
  hedge(7.9, -4.05, 0.56, 2.5, 0.95)
  hedge(7.9, -8.6, 0.56, 3.1, 1.05)
  hedge(7.86, -6.4, 0.4, 1.1, 0.4)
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
      [-13.0, -4.2],
      [-12, -4.7],
      [-half - 0.1, -4.7],
    ],
    flat,
  )
  grassPlot(
    'espagne-north-west',
    [
      [-half - 0.1, -8.1],
      [-12, -8.1],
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
      [10.5, -13],
      [7, -13.2],
      [6.4, -12.8],
      [6.4, -10.3],
      [half + 0.1, -10.2],
    ],
    flat,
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
