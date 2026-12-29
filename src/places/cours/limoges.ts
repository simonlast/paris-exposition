import * as T from 'three'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { grassPlot, hedge, shorn } from '../../plants/gardens.ts'
import { paintedForm, painting } from '../../kit/paintings.ts'
import { group } from '../../kit/kit.ts'
import { chair } from '../../kit/furniture/index.ts'
import { limoges } from './limogesPlan.ts'
import { cafePot, limogesCafe } from './limogesCafe.ts'
import { kioskTiles, tiledKiosk } from './tiledKiosk.ts'
import { drawing, frame, railScale, railWide, reeds } from './limogesRail.ts'
import { Form, type XYZ } from './form.ts'
import { streetLamp } from '../gates/fence.ts'

// The pavilion of Limoges: a pale hall, a carved pier with a stepped fountain at
// its foot, and an open porch on either side under beams with round ends. From the
// colour plates A45563S, A45564S, A45528, A45529, A47895S and A47896S. The room of
// show windows behind stands on plan VI and in the air photograph only, so its walls
// are plain and its doors closed.
const { floor, hall, rear, pier, porch, stair, basin, lawn, island, bays, balls, peacock } = limoges
const lime = 0xf6eeda
const foot = 0xf2e8cf
// Painted a dull red brown, a third as bright as the wall beside it on A45563S.
const timber = 0x76614e
const iron = 0x2c2a28
const kerb = 0xd8cfbd
type P = [number, number]
const sides = [1, -1]

// Draw in a frame that looks east: x runs north along a wall, z comes out of it.
const east = (f: Form, u: number, v: number, fn: () => void) => f.at(u, 0, v, -90, fn)

// The crest of the hall: raised blocks with stepped shoulders between lower lengths.
const blocks: P[] = [
  [-5.6, -4.62],
  [-2.05, -1],
  [1.25, 2.2],
  [4.7, 5.6],
]
// Between them the wall steps back three times into a long panel of boards, whose sill and
// ledge gathered the dirt of a summer. A47895S.
const crown = { low: 5.95, top: 6.36, ledge: 5.6 }
const weathered = 0xd8cdb4
const lows: P[] = [
  [-4.62, -2.05],
  [-1, 1.25],
  [2.2, 4.7],
]
function panels(f: Form) {
  const { low, top, ledge } = crown
  const span = (a: number, b: number, y: number, h: number, out: number) =>
    f.box(-(a + b) / 2, y, (out - 0.3) / 2, b - a, h, 0.3 + out, 0.004)
  for (const [a, b] of lows) {
    f.use('plaster', weathered)
    for (const k of [0, 1, 2])
      for (const [p, q] of [
        [a + 0.09 * k, a + 0.09 * (k + 1)],
        [b - 0.09 * (k + 1), b - 0.09 * k],
      ])
        span(p, q, low, top - low, -0.035 * (k + 1))
    const high = (top - low) / 3
    for (const k of [0, 1, 2]) {
      f.use('plaster', weathered, f.vary(0.05))
      span(a + 0.27, b - 0.27, low + k * high, high - 0.016, k % 2 ? -0.125 : -0.145)
    }
    f.use('plaster', 0x7d745e)
    span(a + 0.27, b - 0.27, low, top - low - 0.01, -0.16)
    f.box(-(a + b) / 2, low - 0.004, -0.07, b - a - 0.5, 0.01, 0.13, 0.002)
  }
  f.use('plaster', 0xe2d8c0)
  f.box(0, ledge + 0.02, 0, 11.19, low - ledge - 0.02, 0.012, 0.002)
  f.use('plaster', 0x857b64)
  f.box(-0.15, ledge - 0.002, 0.014, 10.08, 0.022, 0.024, 0.004)
}
const crest = (v: number) => {
  for (const [a, b] of blocks) {
    const inside = Math.min(v - a, b - v)
    if (inside > 0.16 || Math.abs(v) > 5.4) return 6.58
    if (inside > 0) return 6.5
  }
  return crown.low
}
function walls(f: Form) {
  const { x0, x1, half } = hall
  // Front, with its crest. East of it the visitor's left is south.
  const line: number[][] = [
    [-half, 0],
    [half, 0],
  ]
  const top: number[][] = []
  const marks = blocks.flatMap(([a, b]) => [a, a + 0.16, b - 0.16, b]).filter((v) => Math.abs(v) < half)
  let last = crest(-half + 0.01)
  top.push([-half, last])
  for (const v of marks) {
    const next = crest(v + 0.01)
    if (next !== last) top.push([v, last], [v, next])
    last = next
  }
  top.push([half, last])
  east(f, x1, 0, () => {
    f.use('plaster', lime)
    const mirror = (p: number[][]) => p.map(([v, y]) => [-v, y])
    f.slab(mirror([...line, ...top.reverse()]), -0.3, 0.3, [
      mirror([
        [-1.27, floor],
        [1.27, floor],
        [1.27, 3.47],
        [-1.27, 3.47],
      ]),
    ])
    // The lower wall stands 4 cm forward of the band under the crest.
    f.slab(
      mirror([
        [-4.9, 0],
        [-1.27, 0],
        [-1.27, 3.47],
        [1.27, 3.47],
        [1.27, 0],
        [5.2, 0],
        [5.2, 5.6],
        [-4.9, 5.6],
      ]),
      0,
      0.04,
    )
    panels(f)
    f.use('zinc', 0x8f9294)
    for (const [a, b] of [
      [-4.6, -2.07],
      [-0.98, 1.23],
      [2.22, 4.68],
    ])
      f.box(-(a + b) / 2, 6.37, -0.14, b - a, 0.035, 0.36)
  })
  f.use('plaster', lime)
  const mid = (x0 + x1 - 0.3) / 2,
    long = x1 - 0.3 - x0
  for (const s of sides) {
    f.box(mid, 0, s * (half - 0.15), long, 6.36, 0.3, 0.01)
    f.box(mid, 6.36, s * (half - 0.17), long, 0.1, 0.38, 0.01)
    // Low footing.
    f.use('plaster', foot)
    f.box(mid, 0, s * (half + 0.02), long, 0.55, 0.05, 0.01)
    f.use('plaster', lime)
  }
  f.box(x0 + 0.15, 0, 0, 0.3, 6.36, 2 * half - 0.6)
  // A low roof of zinc round a long skylight, whose edge shows above the crest.
  f.use('zinc', 0x8b9093)
  f.box(mid, 6.18, 0, long, 0.05, 2 * half - 0.6)
  const [a, b, w, h] = [x0 + 1, x1 - 0.75, 4.3, 6.52]
  f.box((a + b) / 2, 6.2, 0, b - a, h - 6.2, 2 * w)
  for (const s of sides) {
    f.use('pane', 0x5f6a6e)
    const p = (u: number, y: number, v: number): XYZ => [s * (u - mid) + mid, y, s * v]
    f.quad(p(a, h, w), p(b, h, w), p(b, h + 0.24, 0), p(a, h + 0.24, 0))
    f.use('metal', 0x545a5c)
    for (let i = 0; i <= 14; i++) {
      const u = a + ((b - a) * i) / 14
      f.bar(p(u, h + 0.015, w), p(u, h + 0.255, 0), 0.035, 0.03)
    }
  }
  f.use('zinc', 0x8b9093)
  for (const u of [a, b])
    f.at(u, 0, 0, u === a ? 90 : -90, () =>
      f.slab(
        [
          [-w, h],
          [w, h],
          [0, h + 0.24],
        ],
        0,
        0.02,
      ),
    )
}

// The show rooms: an octagon with a wide window on three sides and an entrance on
// each cut corner. Plan VI. Heights are inferred from the air photograph.
function backRoom(f: Form) {
  const { x0, half, cut } = rear
  const high = 4.5
  const ring: P[] = [
    [hall.x0, half],
    [x0 + cut, half],
    [x0, half - cut],
    [x0, cut - half],
    [x0 + cut, -half],
    [hall.x0, -half],
  ]
  const window: Record<number, [number, number, 'show' | 'door']> = {
    0: [16.25, 3.7, 'show'],
    1: [0, 2, 'door'],
    2: [0, 3.7, 'show'],
    3: [0, 2, 'door'],
    4: [16.25, 3.7, 'show'],
  }
  for (let i = 0; i < 5; i++) {
    const [a, b] = [ring[i], ring[i + 1]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [cx, cz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    // Its outer face looks away from the middle of the room.
    const way = (Math.atan2(a[1] - b[1], a[0] - b[0]) * 180) / Math.PI
    const [place, wide, kind] = window[i]
    f.at(cx, 0, cz, way, () => {
      const at = place ? (i ? 1 : 1) * (-place - cx) * (i === 4 ? -1 : 1) : 0
      const [y0, y1] = kind === 'door' ? [0.45, 3.1] : [0.95, 3.2]
      f.use('plaster', lime)
      f.slab(
        [
          [-long / 2, 0],
          [long / 2, 0],
          [long / 2, high],
          [-long / 2, high],
        ],
        -0.28,
        0.28,
        [
          [
            [at - wide / 2, y0],
            [at + wide / 2, y0],
            [at + wide / 2, y1],
            [at - wide / 2, y1],
          ],
        ],
      )
      f.box(0, high - 0.02, -0.12, long + 0.1, 0.12, 0.4, 0.01)
      f.use('plaster', foot)
      f.box(0, 0, 0.02, long - 0.02, 0.5, 0.05, 0.008)
      f.at(at, 0, -0.2, 0, () => (kind === 'door' ? doors(f, wide, y0, y1) : lights(f, wide, y0, y1)))
      if (kind === 'door') {
        f.use('stone', 0xcfc6b4)
        for (let k = 0; k < 3; k++)
          f.box(at, 0, 0.14 + 0.13 * (2 - k), wide + 0.3, 0.15 * (k + 1), 0.28 + 0.26 * (2 - k), 0.012)
      }
    })
  }
  f.use('zinc', 0x8b9093)
  const top = ring.map(([u, v]): XYZ => [u, high + 0.03, v])
  for (let i = 1; i < 5; i++) f.tri(top[0], top[i + 1], top[i])
  // The lantern of the air photograph.
  f.at((x0 + hall.x0) / 2, 0, 0, 0, () => {
    f.use('zinc', 0x858a8d)
    f.box(0, high, 0, 5.2, 0.4, 5.2, 0.02)
    f.use('pane', 0x66726f)
    for (const k of [0, 90, 180, 270])
      f.at(0, 0, 0, k, () => f.tri([-2.6, high + 0.4, 2.6], [2.6, high + 0.4, 2.6], [0, high + 1.35, 0]))
    f.use('metal', 0x545a5c)
    for (const k of [0, 90, 180, 270])
      f.at(0, 0, 0, k, () => {
        f.bar([-2.6, high + 0.41, 2.6], [0, high + 1.37, 0], 0.05, 0.05)
        for (const s of [-1.3, 0, 1.3])
          f.bar(
            [s, high + 0.41, 2.6],
            [s, high + 0.41 + 0.95 * (1 - Math.abs(s) / 2.6), Math.abs(s)],
            0.03,
            0.03,
          )
      })
  })
}
// A window of tall panes. Nothing shows what stood behind them.
function lights(f: Form, wide: number, y0: number, y1: number) {
  f.use('pane', 0x23292a)
  f.box(0, y0, -0.02, wide, y1 - y0, 0.01)
  f.use('wood', timber)
  for (const y of [y0, y1 - 0.09]) f.box(0, y, 0.03, wide, 0.09, 0.08, 0.006)
  for (let i = 0; i <= 4; i++) f.box((i / 4 - 0.5) * (wide - 0.07), y0, 0.03, 0.07, y1 - y0, 0.07, 0.006)
}

// Two plain leaves of glass, closed.
function doors(f: Form, wide: number, y0: number, y1: number) {
  f.use('pane', 0x1b2021)
  f.box(0, y0, -0.03, wide, y1 - y0, 0.01)
  for (const s of sides) {
    const [a, b] = [0.012, wide / 2 - 0.02]
    f.use('wood', timber, f.vary(0.04))
    for (const u of [a + 0.05, b - 0.05]) f.box(s * u, y0, 0.02, 0.1, y1 - y0, 0.06, 0.006)
    f.box((s * (a + b)) / 2, y0, 0.02, b - a - 0.2, 0.24, 0.055, 0.006)
    f.box((s * (a + b)) / 2, y1 - 0.1, 0.02, b - a - 0.2, 0.1, 0.055, 0.006)
    f.box((s * (a + b)) / 2, (y0 + y1) / 2, 0.02, b - a - 0.2, 0.05, 0.045, 0.004)
  }
}

// One leaf of the porch door, leaded with water plants. Traced from the left leaf on A45563S, where
// the wall shows through the upper glass, so that stays empty. The pier hides its right half: there
// the stems, the bar and the water simply run on. Points count from the foot of the glass, and one
// is its full width or height.
const leadedLines: [number, P[]][] = [
  [
    0.011,
    [
      [0, 0.745],
      [0.09, 0.68],
      [0.16, 0.61],
      [0.23, 0.53],
      [0.31, 0.44],
    ],
  ],
  [
    0.013,
    [
      [0.33, 1],
      [0.37, 0.93],
      [0.41, 0.86],
      [0.49, 0.68],
      [0.56, 0.48],
      [0.6, 0.3],
      [0.62, 0.1],
    ],
  ],
  [
    0.012,
    [
      [0.03, 0.33],
      [0.13, 0.28],
      [0.25, 0.22],
      [0.38, 0.15],
      [0.52, 0.07],
    ],
  ],
  [
    0.006,
    [
      [0, 0.52],
      [1, 0.52],
    ],
  ],
  [
    0.0035,
    [
      [0.2, 0.99],
      [0.09, 0.93],
      [0.03, 0.86],
      [0.02, 0.81],
    ],
  ],
  [
    0.0035,
    [
      [0.25, 0.94],
      [0.17, 0.86],
      [0.24, 0.81],
      [0.33, 0.775],
      [0.39, 0.7],
    ],
  ],
  [
    0.0035,
    [
      [0.02, 0.81],
      [0.15, 0.76],
      [0.37, 0.7],
    ],
  ],
  [
    0.011,
    [
      [0.78, 1],
      [0.8, 0.8],
      [0.86, 0.6],
      [1, 0.42],
    ],
  ],
]
const leadedDark: P[][] = [
  // Long hanging leaves close together, and two seed heads under them.
  [
    [0.05, 0.49],
    [0.1, 0.48],
    [0.18, 0.42],
    [0.25, 0.33],
    [0.2, 0.335],
    [0.12, 0.4],
  ],
  [
    [0.2, 0.45],
    [0.31, 0.445],
    [0.42, 0.38],
    [0.48, 0.32],
    [0.44, 0.29],
    [0.33, 0.32],
    [0.25, 0.37],
  ],
  [
    [0.12, 0.315],
    [0.17, 0.325],
    [0.23, 0.31],
    [0.22, 0.285],
    [0.15, 0.28],
  ],
  [
    [0.28, 0.29],
    [0.35, 0.3],
    [0.4, 0.27],
    [0.37, 0.235],
    [0.29, 0.24],
  ],
  // Two broad blades before the pale water.
  [
    [0.17, 0.27],
    [0.23, 0.25],
    [0.08, 0.12],
    [0.02, 0.12],
  ],
  [
    [0.08, 0.28],
    [0.12, 0.26],
    [0.03, 0.18],
    [0, 0.19],
  ],
  // The bank at the foot.
  [
    [0, 0.12],
    [0.12, 0.105],
    [0.22, 0.095],
    [0.27, 0.13],
    [0.31, 0.12],
    [0.36, 0.09],
    [0.5, 0.05],
    [0.7, 0.07],
    [0.86, 0.1],
    [1, 0.08],
    [1, 0],
    [0, 0],
  ],
]
const leadedPale: P[][] = [
  [
    [0.02, 0.3],
    [0.13, 0.3],
    [0.22, 0.26],
    [0.36, 0.16],
    [0.44, 0.07],
    [0.3, 0.08],
    [0, 0.1],
  ],
  [
    [0.5, 0.34],
    [0.57, 0.3],
    [0.6, 0.12],
    [0.54, 0.08],
    [0.5, 0.16],
  ],
  [
    [0.06, 0.44],
    [0.16, 0.34],
    [0.12, 0.3],
    [0.04, 0.34],
  ],
]
// `wide` runs to the right from the left edge, and z = 0 is the middle of the leaf.
function leaded(f: Form, wide: number, y0: number, y1: number) {
  const [stile, foot, head] = [0.11, 0.21, 0.11]
  const [w, h] = [wide - 2 * stile, y1 - y0 - foot - head]
  const p = ([u, v]: P): P => [stile + u * w, y0 + foot + v * h]
  f.use('wood', timber, f.vary(0.04))
  for (const x of [stile / 2, wide - stile / 2]) f.box(x, y0, 0, stile, y1 - y0, 0.05, 0.005)
  f.box(wide / 2, y0, 0, w, foot, 0.044, 0.004)
  f.box(wide / 2, y1 - head, 0, w, head, 0.044, 0.004)
  f.use('glaze', 0xa9b1bd)
  for (const o of leadedPale) f.slab(o.map(p), -0.002, 0.004)
  f.use('metal', 0x2b2a2c)
  for (const o of leadedDark) f.slab(o.map(p), -0.004, 0.008)
  f.use('metal', 0x38322d)
  for (const [r, line] of leadedLines)
    f.tube(
      line.map((q): XYZ => [...p(q), 0]),
      r,
      5,
    )
  // Thin pale leads curl through the water.
  f.use('metal', 0x77736d)
  for (let k = 0; k < 6; k++) {
    const x = 0.06 + 0.15 * k
    f.tube(
      [
        p([x, 0.01]),
        p([x + 0.05, 0.05 + 0.02 * f.random()]),
        p([x + 0.13, 0.04]),
        p([x + 0.1, 0.012]),
      ].map((q): XYZ => [...q, 0]),
      0.0045,
      4,
    )
  }
}

// The passage between pier and hall has a wall at both ends with an opening down to the floor.
// A45563S shows the south one with its door open inwards, A47895S the north one without.
function passage(f: Form) {
  const [from, to] = [hall.x1, -0.76]
  const middle = (from + to) / 2
  f.use('plaster', lime)
  f.box(middle, 3.35, 1.93, to - from, 0.77, 0.14, 0.004)
  f.box(middle, 3.5, -1.89, to - from, 0.62, 0.14, 0.004)
  f.use('wood', timber)
  f.box(middle, 3.24, 1.94, to - from, 0.11, 0.09, 0.005)
  // Both leaves stand open, one along the hall, the other along the back of the pier.
  east(f, hall.x1 + 0.2, 2.25, () => leaded(f, 1, floor + 0.01, 3.34))
  east(f, to - 0.09, 2.28, () => leaded(f, 1, floor + 0.01, 3.34))
}

// The middle pier: nested frames round the carving and a hollow cornice.
function carved(f: Form) {
  const { z0, z1, deep } = pier
  const mid = (z0 + z1) / 2,
    wide = z1 - z0
  // In a frame that looks east, north is to the right.
  east(f, 0, mid, () => {
    const box = (a: number, b: number, y0: number, y1: number) => [
      [mid - a, y0],
      [mid - b, y0],
      [mid - b, y1],
      [mid - a, y1],
    ]
    const outline = [
      [-wide / 2, 0],
      [wide / 2, 0],
      [wide / 2, 4.05],
      [-wide / 2, 4.05],
    ]
    f.use('plaster', lime)
    f.slab(outline, -0.05, 0.05, [box(1.12, -1.33, 0.5, 3.86)])
    f.slab(box(1.2, -1.41, 0.45, 3.95), -0.1, 0.05, [box(0.93, -1.07, 0.5, 3.64)])
    f.slab(box(1, -1.14, 0.45, 3.7), -0.15, 0.05, [box(0.74, -0.8, 0.5, 3.41)])
    f.slab(outline, -deep, deep - 0.17)
    f.use('plaster', foot)
    // The foot of the wall stands a finger forward, up to 1.37 m.
    for (const [a, b] of [
      [1.8, 1.12],
      [-1.33, z0],
    ])
      f.box(mid - (a + b) / 2, 0, 0.012, Math.abs(a - b) + 0.024, 1.37, 0.025, 0.006)
  })
  for (const [v, s] of [
    [z1, 1],
    [z0, -1],
  ]) {
    f.use('plaster', lime)
    // A shoulder behind the face, which carries the beams.
    f.box(-0.45, 0, v + s * 0.19, 0.62, 3.9, 0.38, 0.012)
    f.use('plaster', foot)
    f.box(-0.45, 0, v + s * 0.2, 0.67, 1.37, 0.42, 0.01)
  }
  // Cornice along the front and back over the porch to the hall.
  f.use('plaster', lime)
  const curve: P[] = [
    [0.02, 3.97],
    [0.035, 3.97],
    [0.035, 4.0],
    [0.012, 4.0],
  ]
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2)
    curve.push([0.012 + 0.27 * (1 - Math.cos(a)), 4.03 + 0.3 * Math.sin(a)])
  }
  curve.push([0.3, 4.33], [0.3, 4.44])
  const ring = (d: number, y: number): XYZ[] => [
    [hall.x1 + 0.04, y, z1 + d],
    [d, y, z1 + d],
    [d, y, z0 - d],
    [hall.x1 + 0.04, y, z0 - d],
  ]
  for (let i = 1; i < curve.length; i++) {
    const [a, b] = [ring(...curve[i - 1]), ring(...curve[i])]
    for (let k = 0; k < 3; k++) f.quad(a[k], a[k + 1], b[k + 1], b[k])
  }
  const lid = ring(0.3, 4.44)
  f.quad(lid[0], lid[1], lid[2], lid[3])
  // The passage behind the pier has a flat ceiling under that slab.
  const under = ring(0.02, 3.97)
  f.quad(under[3], under[2], under[1], under[0])
}

// Beams, joists with round ends, pillars, floor and steps of one porch.
const joists = [5.71, 5.42, 5.17, 4.7, 4.23, 3.77, 3.32, 3, 2.68, 2.34]
function porches(f: Form) {
  const { half, post } = porch
  for (const s of sides) {
    const inner = 0.2 + (s > 0 ? pier.z1 : -pier.z0)
    const c = half - post / 2
    f.use('plaster', lime)
    f.box(-post / 2, 0, s * c, post, 3.9, post, 0.012)
    f.use('plaster', foot)
    f.box(-post / 2, 0, s * c, post + 0.05, 1.37, post + 0.05, 0.01)
    for (const u of [-0.1, -2.66]) {
      const from = u > -1 ? inner : 2.05
      f.use('wood', timber, f.vary(0.05))
      f.box(u, 3.9, (s * (from + 5.78)) / 2, 0.2, 0.22, 5.78 - from, 0.012)
      // Pale ends with a key cut into them.
      f.use('plaster', 0xd9d6cc)
      f.box(u, 3.89, s * 5.89, 0.22, 0.24, 0.23, 0.02)
      f.use('plaster', 0x4d4a4c)
      f.at(u, 4.01, s * 5.89, 0, () => {
        for (const t of sides)
          for (const [x, y, w, h] of [
            [-0.02, 0.075, 0.15, 0.014],
            [-0.09, 0, 0.014, 0.16],
            [-0.03, -0.075, 0.12, 0.014],
            [0.03, -0.03, 0.014, 0.1],
            [-0.01, 0.015, 0.07, 0.014],
            [-0.045, -0.015, 0.014, 0.07],
            [0.08, 0.01, 0.014, 0.15],
          ])
            f.box(0.111 * t, y - h / 2, s * x, 0.004, h, w)
        for (const [x, y, w, h] of [
          [0, 0.075, 0.15, 0.014],
          [-0.07, 0, 0.014, 0.16],
          [0, -0.075, 0.15, 0.014],
          [0.05, 0, 0.014, 0.1],
          [0.01, 0.03, 0.08, 0.014],
        ])
          f.box(x, y - h / 2, s * 0.116, w, h, 0.004)
      })
    }
    for (const v of joists) {
      if (v < inner + 0.1) continue
      f.use('wood', timber, f.vary(0.09))
      const tip = 0.82 + 0.05 * (f.random() - 0.5)
      const outline: number[][] = [
        [hall.x1 - 0.02, 4.12],
        [0.06, 4.12],
      ]
      for (let i = 0; i <= 12; i++) {
        const a = ((-100 + (i / 12) * 260) * Math.PI) / 180
        outline.push([tip - 0.125 + 0.125 * Math.cos(a), 4.335 + 0.125 * Math.sin(a)])
      }
      outline.push([0.45, 4.34], [0.1, 4.28], [hall.x1 - 0.02, 4.28])
      f.slab(outline, s * v - 0.036, 0.072, [], true)
    }
    // The wall behind: a pilaster at the corner, and two mouldings round the painting.
    east(f, hall.x1 + 0.04, 0, () => {
      f.use('plaster', lime)
      f.box(-s * 5.28, floor, 0.06, 0.6, 3.3, 0.12, 0.01)
      f.box(-s * 1.95, floor, 0.05, 0.3, 3.3, 0.1, 0.01)
      const [v0, v1] = [2.42, 4.75]
      for (const [grow, out] of [
        [0.09, 0.055],
        [0.18, 0.03],
      ])
        f.slab(
          [
            [-s * (v0 - grow), 1.53 - grow],
            [-s * (v1 + grow), 1.53 - grow],
            [-s * (v1 + grow), 3.6 + grow],
            [-s * (v0 - grow), 3.6 + grow],
          ],
          0,
          out,
          [
            [
              [-s * (v0 - grow + 0.09), 1.62 - grow],
              [-s * (v1 + grow - 0.09), 1.62 - grow],
              [-s * (v1 + grow - 0.09), 3.51 + grow],
              [-s * (v0 - grow + 0.09), 3.51 + grow],
            ],
          ],
        )
    })
    // Four steps out to the walk between rounded cheeks.
    f.use('stone', 0xd6cdba)
    const [a, b] = [stair.x0, stair.x1]
    for (let k = 1; k < 4; k++)
      f.box(
        (a + b) / 2,
        0,
        s * (half + (k - 0.5) * stair.tread),
        b - a,
        floor - 0.15 * k,
        stair.tread + 0.02,
        0.012,
      )
    f.use('plaster', foot)
    for (const u of [a - 0.15, b + 0.15]) {
      const outline: number[][] = [
        [half - 0.02, 0],
        [half + 0.78, 0],
        [half + 0.78, 0.52],
      ]
      for (let i = 1; i <= 6; i++) {
        const t = ((i / 6) * Math.PI) / 2
        outline.push([half + 0.62 + 0.16 * Math.cos(t), 0.52 + 0.16 * Math.sin(t)])
      }
      outline.push([half - 0.02, 0.68])
      f.at(u, 0, 0, s > 0 ? 90 : -90, () => f.slab(outline, -0.14, 0.28, [], true))
    }
    rail(f, s)
  }
  // Floor of pale stone, and its edge.
  f.use('stone', 0xd8d0bf)
  const [n, m] = [4, 15]
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const [w, d] = [(-0.06 - hall.x1) / n, (2 * half) / m]
      f.paint(0xd8d0bf, f.vary(0.05))
      f.box(
        hall.x1 + (i + 0.5) * w,
        floor - 0.06,
        -half + (j + 0.5) * d,
        w - 0.004,
        0.06,
        d - 0.004,
        0.003,
      )
    }
  f.use('plaster', foot)
  for (const s of sides) {
    f.box((hall.x1 - 0.06) / 2, 0, s * (half - 0.1), -0.06 - hall.x1, floor - 0.06, 0.18)
    f.box(-0.16, 0, s * 3.5, 0.2, floor - 0.06, 3.1)
  }
  f.use('plaster', lime)
  east(f, hall.x1 - 0.16, 0, () => doors(f, 2.54, floor, 3.47))
}
function rail(f: Form, s: number) {
  // The same panel on both sides, turned about. A47896S shows the north one.
  const from = 2.24,
    k = (porch.half - porch.post - from) / railWide
  const p = ([x, y]: P): XYZ => [-0.17, 1.32 - y / railScale, s * (from + x * k)]
  f.use('metal', iron)
  for (const line of frame)
    for (let i = 1; i < line.length; i++) f.bar(p(line[i - 1]), p(line[i]), 0.022, 0.03)
  // Rods are bent, so a curve runs through the points of the tracing.
  const bent = (line: P[], r: number, sides: number) => {
    const c = new T.CatmullRomCurve3(
      line.map((q) => new T.Vector3(...p(q))),
      false,
      'centripetal',
    )
    const n = Math.max(3, Math.ceil((line.length - 1) * 2.2))
    f.tube(
      c.getPoints(n).map((v): XYZ => [v.x, v.y, v.z]),
      r,
      sides,
    )
  }
  for (const line of drawing) bent(line, 0.0075, 5)
  for (const line of reeds) bent(line, 0.0045, 4)
}

// The fountain: three basins, each a step lower, between walls of thin brick.
function fountain(f: Form) {
  const { half, end, wall, steps } = basin
  let from = -0.02
  for (const [to, y, water] of steps) {
    for (const s of sides) {
      const z = s * (half - wall / 2)
      // The brick outside is painted on in fountainFaces().
      f.use('plaster', 0xa58d7c)
      f.box((from + to) / 2, 0, z, to - from, y - 0.03, wall)
      f.use('stone', 0xe2d8c6)
      f.box((from + to) / 2 + 0.006, y - 0.035, z, to - from + 0.012, 0.035, wall + 0.016, 0.008)
      if (to < end) {
        // A pale block closes each step, with a dark square of mosaic let in.
        f.box(to - 0.02, y - 0.17, z, 0.06, 0.15, wall + 0.012, 0.012)
        f.use('tile', 0x34302f)
        f.box(to + 0.012, y - 0.15, z, 0.006, 0.115, 0.13)
      }
    }
    // Slime darkens the walls the water runs over, most where it stood longest.
    f.use('stone', from < 1 ? 0x76735a : 0x5c5b45)
    f.box(
      to - (to < end ? 0.09 : wall / 2),
      0,
      0,
      to < end ? 0.18 : wall - 0.004,
      to < end ? water + 0.035 : y - 0.02,
      2 * (half - wall),
      0.012,
    )
    // Slime and dust darken the floor.
    f.use('stone', 0x24251a)
    f.box((from + to) / 2, 0, 0, to - from, water - 0.2, 2 * (half - wall))
    from = to
  }
  f.use('stone', 0xe2d8c6)
  f.box(end - wall / 2 + 0.004, 0.375, 0, wall + 0.016, 0.035, 2 * half + 0.016, 0.008)
  // Slim stems of the two standard laurels on the lawn.
  f.use('wood', 0x4f4434)
  for (const [u, v] of bays)
    f.lathe(
      u,
      v,
      [
        [0, 0.026],
        [0.6, 0.02],
        [1.25, 0.018],
      ],
      10,
    )
}
function fountainFaces() {
  const { half, end, steps } = basin
  const [wide, high] = [3.76, 0.656]
  const at: number[] = [],
    uv: number[] = []
  const face = (a: P, b: P, y: number, u: number) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [p, q] = [u / wide, (u + long) / wide]
    for (const [e, h, t] of [
      [a, 0, p],
      [b, 0, q],
      [b, y, q],
      [a, 0, p],
      [b, y, q],
      [a, y, p],
    ] as [P, number, number][]) {
      at.push(e[0], h, e[1])
      uv.push(t, h / high)
    }
  }
  face([end + 0.004, half], [end + 0.004, -half], 0.376, 0)
  let from = 0
  for (const [i, [to, y]] of steps.entries()) {
    // Each length of the side takes its own part of the picture of the front.
    const start = [0.2, 1.2, 2.45][i]
    face([from, half + 0.004], [to, half + 0.004], y - 0.034, start)
    face([to, -half - 0.004], [from, -half - 0.004], y - 0.034, 1.4 - start / 2)
    from = to
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  paintedForm('limoges-basin', g, 0x82746d)
}

// Half-round stones along the lawns, about a metre long.
function borders(f: Form) {
  const edge = (line: P[], open: number[]) =>
    line.forEach((a, i) => {
      if (open.includes(i)) return
      const b = line[(i + 1) % line.length]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(long / 1.05))
      // The corners turn as round as the stones themselves.
      f.use('stone', kerb, 0.97)
      const round = Array.from({ length: 7 }, (_, j): [number, number] => {
        const t = (j / 12) * Math.PI
        return [0.03 + 0.075 * Math.sin(t), 0.085 * Math.cos(t)]
      })
      for (const [u, v] of open.includes((i + 1) % line.length) ? [a, b] : [a])
        f.lathe(u, v, [[0, 0.085], ...round], 20)
      f.at(a[0], 0, a[1], (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, () => {
        for (let k = 0; k < n; k++) {
          f.use('stone', kerb, f.vary(0.05))
          const [p, q] = [
            (k * long) / n + (k ? 0.003 : 0),
            ((k + 1) * long) / n + (k < n - 1 ? -0.003 : 0),
          ]
          const arch = Array.from({ length: 13 }, (_, j) => {
            const t = (j / 12) * Math.PI
            return [0.085 * Math.cos(t), 0.03 + 0.075 * Math.sin(t)]
          })
          f.at(p, 0, 0, -90, () => f.slab([[0.085, 0], ...arch, [-0.085, 0]], 0, q - p, [], true))
        }
      })
    })
  for (const s of sides)
    edge(
      lawn.map(([u, v]): P => [u, s * v]),
      [0, 3, 4, 5],
    )
  edge(island, [])
  // Between them lies the gravel of the ground (mineral.ts), and a smooth walk goes all round.
  // A47895S. Loose stones on it, a pea to a cherry in size.
  for (let i = 0; i < 5200; i++) {
    const u = 4.62 + 7.6 * f.random()
    const outer = Math.min(5.4, 2.02 + ((u - 4.62) * 3.5) / 6.58) - 0.12,
      inner = u < 6.5 ? 0 : 1.2 + ((u - 6.62) * 4.3) / 7.63 + 0.12
    if (inner > outer) continue
    const v = (inner + (outer - inner) * f.random()) * (f.random() < 0.5 ? -1 : 1)
    const r = 0.005 + 0.008 * f.random() ** 2,
      turn = 6.3 * f.random(),
      long = 1 + 0.5 * f.random()
    f.use('stone', [0xc4bfb0, 0xa9a596, 0xd6d1c3, 0x8f8b7d][i % 4], f.vary(0.08))
    const ring = [0, 1, 2, 3].map((k): XYZ => {
      const a = turn + (k * Math.PI) / 2,
        w = r * (k % 2 ? 1 : long) * (0.8 + 0.4 * f.random())
      return [u + w * Math.cos(a), 0.003 + 0.35 * r, v + w * Math.sin(a)]
    })
    const top: XYZ = [u + 0.3 * r, 0.003 + (0.9 + 0.4 * f.random()) * r, v]
    ring.forEach(([x, y, z], k) => {
      const [X, Y, Z] = ring[(k + 1) % 4]
      f.tri(top, [X, Y, Z], [x, y, z])
      f.quad([x, y, z], [X, Y, Z], [X, -0.005, Z], [x, -0.005, z])
    })
  }
  f.use('stone', 0xcfc7b6)
  const slabs = (x0: number, x1: number, z0: number, z1: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const w = (x1 - x0) / n
      f.paint(0xcfc7b6, f.vary(0.035))
      f.box(x0 + (i + 0.5) * w, -0.02, (z0 + z1) / 2, w - 0.006, 0.045, z1 - z0)
    }
  }
  slabs(-21.6, 14.35, 5.6, 7.4, 12)
  slabs(-21.6, 14.35, -7.9, -5.6, 12)
  slabs(14.35, 16.6, -7.9, 7.4, 1)
}

// The street lamp behind the garden in A47895S: the lantern of the common gas lamp on a
// stout column. Its foot is hidden there. It is set at the edge of the walk, where the
// line of sight gives it 5 m. The foot is inferred.
function lamp(f: Form) {
  f.at(0.6, 0, 7.65, 0, () => {
    f.at(0, 0, 0, 0, () => streetLamp(f, 0, 0), 0, 1.48)
    f.use('metal', 0x43474a)
    f.lathe(
      0,
      0,
      [
        [1.55, 0.15],
        [1.62, 0.13],
        [1.68, 0.108],
        [3.32, 0.092],
        [3.35, 0.115],
        [3.39, 0.1],
        [3.44, 0.135],
        [3.58, 0.15],
        [3.61, 0.09],
        [3.72, 0.06],
        [3.86, 0.05],
      ],
      20,
    )
  })
}

export function limogesPavilion(f = new Form(74)) {
  walls(f)
  backRoom(f)
  carved(f)
  passage(f)
  porches(f)
  fountain(f)
  borders(f)
  lamp(f)
  tiledKiosk(f)
  limogesCafe(f)
  return f
}

const dice = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
export function limogesGarden() {
  // The harbour of La Rochelle on the left, a river under hills on the right. Beside the pier they
  // have a third of its light in A47895S.
  for (const [name, s, tone] of [
    ['limoges-harbour', 1, 0x6b6c65],
    ['limoges-river', -1, 0x78756c],
  ] as const)
    group(hall.x1 + 0.055, 2.565, s * 3.585, -90, () =>
      painting(
        name,
        [
          [-1.165, -1.035],
          [1.165, -1.035],
          [1.165, 1.035],
          [-1.165, 1.035],
        ],
        0,
        0,
        0,
        { tone },
      ),
    )
  fountainFaces()
  kioskTiles()
  // Clipped close and deep green: about .6 of the paving on the plate, and the golden rows stand out
  // of it (A47895S).
  const turf = { tint: 0xb0b0ac, mown: 0.6 }
  for (const s of sides) {
    grassPlot(
      'limoges-lawn-' + s,
      lawn.map(([u, v]): P => [u, s * v]),
      () => 0.045,
      turf,
    )
    hedge(0.4, s * 3.52, 0.58, 2.95, 0.62)
  }
  grassPlot('limoges-island', island, () => 0.045, turf)
  const r = dice(74)
  const row: Seedling[] = []
  // Low rows of a yellow-leaved edging plant, a metre apart. Each runs straight across its lawn
  // and hooks towards the visitor at both kerbs. Traced on the ground from A45563S.
  const plantRow = (u0: number, v0: number, v1: number, side: number) => {
    for (let v = v0; v < v1; v += 0.07) {
      const t = Math.abs((2 * (v - v0)) / (v1 - v0) - 1)
      const w = side * v + 0.04 * (r() - 0.5),
        u = u0 + 0.62 * t ** 3.6 + 0.05 * (r() - 0.5)
      if (r() < 0.04 || !clear(u, w)) continue
      row.push({
        x: u,
        y: 0.035,
        z: w,
        // Low ribbons with twice as much grass between them (A45563S, A47895S). Any higher and the
        // far rows close into a meadow.
        size: 0.42 + 0.22 * r(),
        height: 0.4 + 0.22 * r(),
        turn: 6.3 * r(),
        colour: [0xdcd48c, 0xcdca7e, 0xe6dc9c][Math.floor(3 * r())],
      })
    }
  }
  const clear = (u: number, v: number) => balls.every(([a, b]) => Math.hypot(a - u, b - v) > 0.24)
  for (const s of sides)
    for (const u0 of [0.98, 1.95, 2.95, 3.82, 4.88, 5.86, 6.9, 8.03, 9.1])
      plantRow(u0, Math.max(2.12, 2.14 + ((u0 + 0.6 - 4.62) * 3.5) / 6.58), 5.45, s)
  for (const u0 of [7.4, 8.4, 9.45, 10.65, 12, 13.25]) {
    const reach = 1.08 + ((u0 + 0.5 - 6.62) * 4.3) / 7.63
    plantRow(u0, -reach, reach, 1)
  }
  grow('feather', row)
  // Low round shrubs of small leaves with cream edges, dark inside and under the brim. A45563S.
  const [twigs, rosettes]: Seedling[][] = [[], []]
  for (const [u, v] of balls) {
    // Close dark twigs make the body, the edged leaves only stand on it. Hardly paler than the box behind
    // them in A47895S, 35 cm wide in both photographs.
    shorn(
      u,
      0.04,
      v,
      [
        [0.075, 0],
        [0.125, 0.045],
        [0.138, 0.1],
        [0.1, 0.165],
        [0, 0.19],
      ],
      0.45,
      false,
      0.3,
    )
    for (let i = 0; i < 96; i++) {
      const outer = i >= 60,
        n = outer ? 36 : 60,
        k = outer ? i - 60 : i
      const turn = 2.39996 * i,
        up = 1 - (k + 0.5) / n,
        out = Math.sqrt(1 - up * up)
      const reach = outer ? 0.132 + 0.022 * r() : 0.128
      const tilt = new T.Vector3(out * Math.cos(turn), up + 0.15, out * Math.sin(turn)).normalize()
      const size = outer ? 0.24 + 0.12 * r() : 0.36 + 0.14 * r()
      ;(outer ? rosettes : twigs).push({
        x: u + reach * out * Math.cos(turn),
        y: 0.045 + reach * 1.05 * up,
        z: v + reach * out * Math.sin(turn),
        size,
        height: size * (0.8 + 0.3 * r()),
        turn: 6.3 * r(),
        tilt,
        shade: outer ? 0.8 + 0.12 * (1 - up) ** 2 : 0.82,
      })
    }
  }
  grow('privetSprig', twigs)
  grow('creamleaf', rosettes)
  for (const [u, v] of bays) {
    const profile: P[] = []
    for (let i = 0; i <= 9; i++) {
      const a = (i / 9) * Math.PI
      // Bay in a ball broader than high: the sprigs stand up and add a hand above it. A47895S, A45563S.
      profile.push([0.36 * Math.sin(a) ** 0.7, 1.34 - 0.12 * Math.cos(a)])
    }
    shorn(u, 0.04, v, profile, 0, true, 0.42)
  }
  // A low bank of dark leaves hides the rock under the peacock, thickest under the
  // basin. A47895S, A47896S.
  const bank: Seedling[] = []
  for (let i = 0; i < 72; i++) {
    const outer = i % 2
    const a = (i / 72) * 2 * Math.PI + 0.12 * r()
    const far = (outer ? 0.9 : 0.74) + 0.2 * (r() - 0.5)
    const size = (outer ? 0.5 : 1.05) * (0.7 + 0.6 * r())
    bank.push({
      x: peacock.x + 0.19 + far * Math.cos(a),
      y: 0,
      z: peacock.z - 0.41 + far * Math.sin(a),
      size,
      height: size,
      turn: 6.3 * r(),
      tilt: new T.Vector3(0.18 * (r() - 0.5), 1, 0.18 * (r() - 0.5)).normalize(),
      colour: [0xc4cdb4, 0xa9b598, 0x8f9c80][i % 3],
    })
  }
  grow('foliage', bank)
  // Leaves over the pot by the café's door.
  grow(
    'ivyGreen',
    Array.from({ length: 9 }, (_, i) => ({
      x: cafePot.u + 0.08 * Math.cos(2.4 * i),
      y: cafePot.y,
      z: cafePot.v + 0.08 * Math.sin(2.4 * i),
      size: 0.7 + 0.3 * r(),
      height: 0.8 + 0.4 * r(),
      turn: 6.3 * r(),
    })),
  )
  // Chairs under the parasols, the stacks beside the trunk and four left in a row. A47895S.
  for (const [u, v, way] of [
    [-3.95, 10.35, 70],
    [-2.9, 10.55, -60],
    [-6.1, 10.7, 95],
    [-5.1, 11.15, -30],
  ])
    chair('folded', u, v, way, 0)
  for (const [u, v, way] of [
    [2, 9.45, 20],
    [1.35, 9.75, 14],
  ])
    chair('stacked', u, v, way, 0)
  for (let i = 0; i < 4; i++) chair('slat', 12.87 - 0.56 * i, -8.03 - 0.02 * i, -34, 0, 0x94897a)
}
