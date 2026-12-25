import * as T from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { climber, ledge } from '../../plants/gardens.ts'
import { group } from '../../kit/kit.ts'
import type { P } from '../outer/alsace.ts'
import { painting, paintedForm } from '../../kit/paintings.ts'
import { balk, onEast, onNorth, timber } from './sabotier.ts'
import { boxes } from './sabotierShop.ts'
import { case_, corner, heights, house, oblique } from './sabotierPlan.ts'

// Shoes, prints, toys and flowers of the clog-maker's house. The posters, the notice and the
// faces of the glass case are the prints themselves, from two colour plates (tools/sabotier_prints.py).

// One shoe with its heel at the origin and its toe towards +z. Sections of [z, half width, top,
// sole], measured on the row of men's shoes in A45700S for length and height only.
const last: [number, number, number, number][] = [
  [0, 0.018, 0.07, 0.022],
  [0.012, 0.029, 0.078, 0.022],
  [0.05, 0.033, 0.08, 0.022],
  [0.09, 0.032, 0.079, 0.018],
  [0.13, 0.034, 0.07, 0.008],
  [0.17, 0.041, 0.057, 0.004],
  [0.21, 0.043, 0.046, 0.003],
  [0.245, 0.036, 0.037, 0.006],
  [0.268, 0.022, 0.029, 0.01],
  [0.28, 0.004, 0.018, 0.014],
]
function shoe(f: Form, hex: number, left: boolean) {
  const n = 9
  const point = (j: number, i: number): XYZ => {
    const [z, w, top, sole] = last[j]
    const t = Math.PI * (i / n)
    const bend = (left ? -1 : 1) * 0.011 * Math.sin((z / 0.28) * Math.PI)
    // Upright at the welt, round over the instep.
    const s = Math.sin(t)
    return [
      bend - w * Math.cos(t) * (1 - 0.32 * (top > 0.06 ? s : 0)),
      sole + (top - sole) * s ** 0.7,
      z,
    ]
  }
  f.use('glaze', hex, f.vary(0.08))
  for (let j = 1; j < last.length; j++)
    for (let i = 0; i < n; i++)
      f.quad(point(j - 1, i), point(j, i), point(j, i + 1), point(j - 1, i + 1))
  for (let i = 1; i < n - 1; i++) f.tri(point(0, 0), point(0, i), point(0, i + 1))
  // The opening, the tongue and the laces.
  f.use('cloth', 0x3a2d22)
  f.quad([-0.018, 0.0805, 0.01], [-0.02, 0.0825, 0.088], [0.02, 0.0825, 0.088], [0.018, 0.0805, 0.01])
  f.use('cloth', hex, 0.55)
  for (let k = 0; k < 4; k++) f.box(0, 0.0775 - 0.0052 * k, 0.103 + 0.014 * k, 0.03, 0.004, 0.004, 0.001)
  // Welt and heel.
  f.use('oak', 0x2a1d15)
  const welt = (j: number, side: number, out: number, up: number): XYZ => {
    const [z, w, , sole] = last[j]
    const bend = (left ? -1 : 1) * 0.011 * Math.sin((z / 0.28) * Math.PI)
    return [bend + side * (w + out), sole + up, z]
  }
  for (let j = 1; j < last.length; j++)
    for (const s of [-1, 1]) {
      const q = [
        welt(j - 1, s, 0.004, -0.008),
        welt(j, s, 0.004, -0.008),
        welt(j, s, 0.004, 0.001),
        welt(j - 1, s, 0.004, 0.001),
      ] as const
      const r = [q[3], q[2], welt(j, s, -0.004, 0.002), welt(j - 1, s, -0.004, 0.002)] as const
      if (s < 0) {
        f.quad(...q)
        f.quad(...r)
      } else {
        f.quad(q[1], q[0], q[3], q[2])
        f.quad(r[1], r[0], r[3], r[2])
      }
    }
  f.box(0, -0.002, 0.034, 0.058, 0.024, 0.064, 0.003)
}
const leather = [0x17161a, 0x1b1a1d, 0x1c1719, 0x35211a, 0x141418]
// Pairs along a sill: side by side in a row, or on a sloping board with two rows that lean on
// one another, as in the north window.
export function shoes(f: Form, wide: number, how: 'row' | 'heap') {
  const heap = how === 'heap'
  const lay = (n: number, y: number, z: number) => {
    const pitch = wide / n
    for (let i = 0; i < n; i++) {
      const x = -wide / 2 + (i + 0.5) * pitch
      const hex = leather[Math.floor(f.random() * leather.length)]
      const turn = (heap ? 34 : 8) + 18 * (f.random() - 0.5)
      for (const s of [0, 1])
        f.at(x + (s - 0.5) * 0.1, y + 0.012, z - 0.03 * f.random(), turn + 6 * (f.random() - 0.5), () =>
          shoe(f, hex, s === 0),
        )
    }
  }
  if (!heap) return lay(Math.max(1, Math.round(wide / 0.26)), 0, 0)
  // The heel stands high, so that the toe looks out at the passer-by.
  f.at(
    0,
    0.03,
    0.17,
    0,
    () => {
      f.use('oak', 0x8d8573)
      f.box(0, -0.012, -0.21, wide, 0.012, 0.42, 0.002)
      lay(5, 0, -0.2)
      lay(4, 0, -0.4)
    },
    0.42,
  )
}

// The glass case round the corner post, with its tricolour corners.
const { from, to, base, sill, head, top } = case_
const wide = to - from
const paint = 0x3c5f3b
export function toyCase(f: Form) {
  const mid = (from + to) / 2
  for (const [on, way] of [
    [onNorth, 1],
    [onEast, -1],
  ] as const)
    on(f, () => {
      const x = way * mid
      // Front and back faces lie outside the post on all four sides.
      for (const [z, turn] of [
        [-from, 0],
        [-to, 180],
      ])
        f.at(x, 0, z, turn, () => {
          f.use('oak', paint, 0.95)
          f.board([1, 0, 0], () => {
            f.box(0, base, -0.008, wide, sill - base, 0.014, 0.002)
            f.box(0, head, -0.008, wide, top - head, 0.014, 0.002)
          })
          for (const s of [-1, 1])
            f.box(s * (wide / 2 - 0.009), sill, -0.009, 0.018, head - sill, 0.018, 0.002)
          f.use('pane', 0x9aa5a5)
          const w = wide / 2 - 0.018
          f.quad([-w, sill, -0.008], [w, sill, -0.008], [w, head, -0.008], [-w, head, -0.008])
          // The lower corner stones of the tricolour stand out sideways, in red.
          f.use('oak', 0x7c3326)
          for (const s of [-1, 1]) f.box(s * (wide / 2 + 0.022), 1.39, -0.008, 0.044, 0.1, 0.014, 0.002)
        })
    })
  onNorth(f, () => {
    f.use('oak', paint, 0.8)
    f.box(mid, base - 0.004, -mid, wide, 0.02, wide, 0.003)
    f.box(mid, top - 0.012, -mid, wide, 0.014, wide, 0.003)
    f.use('oak', 0xaaa593)
    f.box(mid, sill - 0.012, -mid, wide - 0.03, 0.012, wide - 0.03)
  })
  // Brackets under the case.
  onNorth(f, () => balk(f, 0.0, 0.4, base - 0.07, base, 0.02, 0.46, 0.9, timber))
}

// Toys of the case, cut along their outlines on the plate: a boy, two girls, then the row to the
// north. Numbers are plate pixels from (1070, 1020), six to one.
const toys: [0 | 1, P[]][] = [
  [
    0,
    [
      [232, 610],
      [250, 560],
      [262, 500],
      [285, 483],
      [305, 500],
      [310, 560],
      [312, 640],
      [318, 702],
      [255, 702],
      [268, 650],
    ],
  ],
  [
    0,
    [
      [350, 560],
      [370, 540],
      [385, 500],
      [410, 478],
      [440, 505],
      [470, 525],
      [440, 555],
      [470, 630],
      [440, 650],
      [438, 702],
      [385, 702],
      [385, 650],
      [360, 640],
    ],
  ],
  [
    0,
    [
      [482, 640],
      [500, 570],
      [508, 500],
      [535, 478],
      [566, 505],
      [569, 560],
      [566, 640],
      [560, 715],
      [505, 702],
      [510, 650],
    ],
  ],
  [
    1,
    [
      [612, 700],
      [612, 590],
      [630, 560],
      [622, 500],
      [650, 482],
      [672, 510],
      [665, 555],
      [690, 610],
      [690, 700],
    ],
  ],
  [
    1,
    [
      [700, 690],
      [700, 600],
      [722, 560],
      [705, 545],
      [720, 500],
      [750, 485],
      [775, 520],
      [765, 545],
      [785, 590],
      [780, 650],
      [790, 708],
      [720, 710],
    ],
  ],
  [
    1,
    [
      [784, 590],
      [778, 540],
      [782, 490],
      [805, 475],
      [828, 490],
      [826, 540],
      [830, 600],
      [815, 704],
      [792, 704],
    ],
  ],
  [
    1,
    [
      [870, 570],
      [890, 500],
      [925, 478],
      [955, 500],
      [965, 560],
      [960, 640],
      [940, 704],
      [890, 704],
      [905, 650],
      [885, 620],
    ],
  ],
  [
    1,
    [
      [962, 560],
      [960, 490],
      [980, 468],
      [998, 490],
      [1000, 704],
      [968, 704],
    ],
  ],
  [
    1,
    [
      [1000, 560],
      [1010, 525],
      [1040, 540],
      [1072, 575],
      [1050, 590],
      [1060, 640],
      [1030, 645],
      [1028, 702],
      [1005, 702],
    ],
  ],
  [
    1,
    [
      [1065, 600],
      [1075, 540],
      [1088, 490],
      [1112, 468],
      [1140, 490],
      [1150, 540],
      [1150, 610],
      [1110, 640],
      [1130, 702],
      [1070, 702],
      [1085, 650],
    ],
  ],
]
// Corners of both faces of the case on the plate, from the upper left round to the lower left.
const faces: P[][] = [
  [
    [1083.2, 1042.2],
    [1168.6, 1041.4],
    [1168.8, 1164.8],
    [1083.4, 1158.8],
  ],
  [
    [1168.6, 1041.4],
    [1276.6, 1040.8],
    [1277.2, 1158.8],
    [1168.8, 1164.8],
  ],
]
function onFace(face: 0 | 1, [x, y]: P): P {
  const [px, py] = [1070 + x / 6, 1020 + y / 6]
  const [a, b, c, d] = faces[face]
  const u = (px - a[0]) / (b[0] - a[0])
  const [high, low] = [a[1] + (b[1] - a[1]) * u, d[1] + (c[1] - d[1]) * u]
  return [u, (low - py) / (low - high)]
}
// A flat piece of the sheet with both faces, as places on the face from its lower left corner.
function piece(face: 0 | 1, line: readonly P[], z: number) {
  const shape = new T.ShapeGeometry(
    new T.Shape(line.map(([u, v]) => new T.Vector2(u * wide, v * (top - base)))),
  )
  const uv = shape.attributes.uv,
    p = shape.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (face + p.getX(i) / wide) / 2, p.getY(i) / (top - base))
  shape.translate(0, base, z)
  paintedForm('sabotier-case', shape, 0x5d6a50)
}
const band = (y0: number, y1: number): P[] => {
  const [a, b] = [(y0 - base) / (top - base), (y1 - base) / (top - base)]
  return [
    [0.004, a],
    [0.996, a],
    [0.996, b],
    [0.004, b],
  ]
}
export function sabotierPrints() {
  // East and north faces, then the same prints on the two sides away from the camera.
  const turns = [
    [0, corner.x - from, corner.z + to, -90],
    [1, corner.x - from, corner.z + from, 180],
    [0, corner.x - to, corner.z + from, 90],
    [1, corner.x - to, corner.z + to, 0],
  ] as const
  turns.forEach(([face, x, z, bearing], i) =>
    group(x, 0, z, bearing, () => {
      piece(face, band(head + 0.004, top - 0.002), 0.001)
      piece(face, band(base + 0.002, sill - 0.004), 0.001)
      if (i < 2)
        for (const [side, line] of toys)
          if (side === face)
            piece(
              face,
              line.map((p) => onFace(face, p)),
              -0.05,
            )
    }),
  )
  // The notice on the corner post.
  const rect = (l: number, r: number, b: number, t: number): [number, number][] => [
    [l, b],
    [r, b],
    [r, t],
    [l, t],
  ]
  group(corner.x, 0, corner.z, 180, () =>
    painting('sabotier-notice', rect(0.044, 0.38, 2.17, 2.556), 0, 0, 0.004, {
      tone: 0x4a4534,
      oil: true,
    }),
  )
  // The poster hangs twice in the porch.
  const tone = 0x65564a
  group(corner.x, 0, corner.z + 3.67, 180, () =>
    painting('sabotier-poster', rect(0.334, 1.546, 1.01, 2.616), 0, 0, 0.012, { tone }),
  )
  group(corner.x - 4.8, 0, corner.z, -90, () =>
    painting('sabotier-poster', rect(-1.702, -0.49, 1.01, 2.616), 0, 0, 0.012, { tone }),
  )
}
// Roses in the boxes behind the corner of the balcony, spilling over the floor beam, and creeper
// on the slabs over the oblique shop (plate 80).
const chance = (i: number) => {
  const v = Math.sin(i * 91.7 + 2.3) * 43758.5453
  return v - Math.floor(v)
}
function sprays(x: number, y: number, z: number, long: number, tall: number) {
  const n = Math.round(long * 13)
  const plants: Seedling[] = []
  for (let i = 0; i < n; i++) {
    const [p, q, r] = [chance(i + 40 * x), chance(i + 60 * x), chance(i + 80 * x)]
    // A few hang over the beam, the rest stand up in uneven tufts.
    const over = i % 3 === 0
    const lift = 0.55 + 0.45 * Math.sin((i / n) * 9 + x) ** 2
    plants.push({
      x: x + ((i + p) / n - 0.5) * long,
      y: y - 0.02,
      z: z + 0.07 * (q - 0.5) + (over ? 0.05 : 0),
      size: 0.42 + 0.16 * r,
      height: (over ? 0.6 : 1.25 * lift) * tall,
      turn: 6.3 * q,
      tilt: new T.Vector3(0.5 * (p - 0.5), 1, over ? 1.5 : 0.35 * r).normalize(),
      colour: [0xe9e2dc, 0xe3cfd2, 0xf0ece2][i % 3],
    })
  }
  grow('spray', plants)
}
export function sabotierGarden() {
  const y = heights.floor[2] + 0.02
  // Loose sprays with small pale flowers, as in both colour plates.
  for (const [bearing, x, long, tall] of [
    [180, 0.92, 0.8, 0.52],
    [-90, -2.55, 1.5, 0.42],
  ])
    group(corner.x, 0, corner.z, bearing, () => sprays(x, y, 0.11, long, tall))
  group(corner.x - house.west, 0, corner.z, oblique.bearing, () => {
    for (const [l, r] of boxes)
      ledge((l + r) / 2, 0.4, 0.23, r - l - 0.1, {
        depth: 0.18,
        rise: 0.4,
        drop: 0.12,
        flowers: 'pale',
        bloom: 0.35,
      })
    for (const [x, w, h] of [
      [2.7, 1.1, 0.72],
      [4.0, 0.7, 0.6],
      [5.4, 1.3, 0.78],
      [7.1, 1.4, 0.7],
    ])
      climber(x, heights.floor[2] + 0.02, -0.03, w, h, 0.62)
  })
}
