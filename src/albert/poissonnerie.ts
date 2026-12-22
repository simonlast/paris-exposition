import { Form, relief, type XYZ } from '../cours/form.ts'
import { smooth } from '../jouet/parts.ts'
import type { P } from '../outer/alsace.ts'
import { block } from '../signs/block.ts'
import { marble } from './mairieRooms.ts'
import { canopy, door, kiosk, lantern, slab, wall } from './poissonneriePlan.ts'

// The fishmonger's kiosk of the French village, from A47987S, A47996S and A45617: white fluted
// corners, a flat canopy on a cove, a low glass roof, and dark panels with a fish drawn in pale lines.
const white = 0xbab7af
const ink = 0x26262c
const paint = 0x3a3c40
const { west, east, south, north } = kiosk
const [cx, cz] = [(west + east) / 2, (south + north) / 2]
const [long, short] = [east - west, south - north]

export function poissonnerie() {
  const f = new Form(1209)
  for (const [bearing, wide, deep, pier, name] of [
    [0, long, short, wall.front, true],
    [-90, short, long, wall.side, false],
    [180, long, short, wall.front, false],
    [90, short, long, wall.side, false],
  ] as const)
    f.at(cx, 0, cz, bearing, () =>
      f.at(0, 0, deep / 2, 0, () => face(f, wide, pier, name, bearing === 180)),
    )
  corners(f)
  roof(f)
  glassRoof(f)
  return f
}
// Solid concrete behind the flutes.
function corners(f: Form) {
  f.use('stucco', white, 0.97)
  for (const x of [west, east])
    for (const z of [south, north]) {
      const [s, t] = [x < cx ? 1 : -1, z < cz ? 1 : -1]
      f.box(
        x + s * (wall.front / 2 + 0.018),
        0,
        z + t * (wall.side / 2 + 0.018),
        wall.front - 0.03,
        2.68,
        wall.side - 0.03,
        0,
      )
    }
}

// One front. x runs from its middle, z is out.
function face(f: Form, wide: number, pier: number, main: boolean, blind = false) {
  const half = wide / 2,
    open = half - pier
  const { foot, sill, flutes, head, top, back } = wall
  // A low step all round.
  f.use('stone', 0xa19d92)
  f.box(0, -0.12, 0.02, wide + 0.24, foot + 0.12, 0.2, 0.012)
  for (const s of [-1, 1]) f.at(s * (half - pier / 2), 0, 0, 0, () => corner(f, pier))
  // The lintel, in one plane with the blocks over the piers.
  f.use('stucco', white)
  f.box(0, head, -0.13, 2 * open + 0.02, top - head + 0.1, 0.26, 0.004)
  if (main) {
    f.use('plaster', ink)
    // From the P, hidden at the edge of A47987S, to the E at 14.15.
    name(f, 12.65 - cx - 1.49, 2.98)
  }
  if (blind) {
    f.box(0, 0, -0.13, 2 * open + 0.02, head + 0.01, 0.2, 0)
    return
  }
  glazing(f, open, back, sill, head, main)
}

// The name as A47987S has it: wide, evenly spaced capitals.
const widths: Record<string, number> = { P: 0.62, O: 0.82, I: 0.2, S: 0.64, N: 0.68, E: 0.66, R: 0.66 }
function name(f: Form, from: number, wide: number) {
  const text = [...'POISSONNERIE'],
    h = 0.215
  const gap = (wide - text.reduce((n, c) => n + widths[c] * h, 0)) / (text.length - 1)
  let at = from
  for (const c of text) {
    relief(f, block(c, at, at + widths[c] * h, 2.275, h, { s: 0.031 }), 0.004, 0.012)
    at += widths[c] * h + gap
  }
}

// A pier with hollow flutes that meet in sharp edges, and the block with its panel above.
function corner(f: Form, pier: number) {
  const { foot, flutes, top } = wall
  const n = pier > 0.6 ? 5 : 4,
    pitch = pier / n,
    steps = 7
  f.use('stucco', white)
  const line: P[] = []
  for (let i = 0; i < n; i++)
    for (let k = i ? 1 : 0; k <= steps; k++) {
      const t = k / steps
      line.push([-pier / 2 + (i + t) * pitch, -0.03 * Math.sin(Math.PI * t) ** 0.8])
    }
  for (let i = 1; i < line.length; i++) {
    const [[a, p], [b, q]] = [line[i - 1], line[i]]
    f.quad([a, foot, p], [b, foot, q], [b, flutes, q], [a, flutes, p])
    // The flutes stop under a flat edge.
    if (p + q < 0) f.quad([a, flutes, p], [b, flutes, q], [b, flutes, 0], [a, flutes, 0])
  }
  // The panel is as high as the block and leaves a pale margin on both sides.
  const [w, low, high] = [pier - (pier > 0.6 ? 0.23 : 0.22), flutes + 0.012, top - 0.01]
  const [l, r] = [-w / 2, w / 2]
  f.slab(
    [
      [-pier / 2, flutes],
      [pier / 2, flutes],
      [pier / 2, top + 0.1],
      [-pier / 2, top + 0.1],
    ],
    -0.03,
    0.03,
    [
      [
        [l, low],
        [r, low],
        [r, high],
        [l, high],
      ],
    ],
  )
  f.use('glaze', 0x3a343c)
  f.quad([l, low, -0.014], [r, low, -0.014], [r, high, -0.014], [l, high, -0.014])
  fish(f, Math.min(w, 0.29), high - low, low)
}

// The fish on the panels, traced from A47996S and A45617, which show the east one from near. Points
// lie on an enlarged picture, 10 dots to the plate's own. The south panel is too far off in A47987S
// to read and has the same fish.
type Stroke = readonly [width: number, colour: number, points: readonly P[]]
const bone = 0xb4b2ae
const olive = 0x6f6d57
const dim = 0x8d8b80
const strokes: readonly Stroke[] = [
  [
    14,
    bone,
    [
      [42, 285],
      [90, 390],
      [165, 560],
      [225, 725],
    ],
  ],
  [
    9,
    olive,
    [
      [185, 245],
      [135, 360],
    ],
  ],
  [
    8,
    olive,
    [
      [150, 250],
      [128, 330],
    ],
  ],
  [
    12,
    bone,
    [
      [140, 385],
      [185, 475],
    ],
  ],
  [
    12,
    bone,
    [
      [205, 360],
      [262, 490],
    ],
  ],
  [
    12,
    bone,
    [
      [285, 370],
      [335, 510],
    ],
  ],
  [
    26,
    0xa39692,
    [
      [120, 480],
      [190, 495],
      [270, 520],
      [360, 535],
      [430, 565],
      [500, 600],
    ],
  ],
  [
    12,
    dim,
    [
      [190, 575],
      [260, 600],
      [330, 590],
    ],
  ],
  // Spines round the head.
  [
    13,
    bone,
    [
      [460, 500],
      [435, 550],
    ],
  ],
  [
    13,
    bone,
    [
      [535, 500],
      [485, 570],
    ],
  ],
  [
    13,
    bone,
    [
      [612, 560],
      [525, 605],
    ],
  ],
  [
    14,
    bone,
    [
      [697, 628],
      [545, 645],
    ],
  ],
  [
    14,
    bone,
    [
      [697, 712],
      [600, 708],
    ],
  ],
  [
    14,
    bone,
    [
      [697, 806],
      [585, 765],
    ],
  ],
  [
    14,
    bone,
    [
      [628, 868],
      [550, 805],
    ],
  ],
  // The cheek, the eye and the gill.
  [
    11,
    dim,
    [
      [500, 600],
      [560, 650],
      [578, 710],
      [560, 770],
      [530, 820],
      [525, 870],
    ],
  ],
  [
    9,
    dim,
    [
      [440, 600],
      [425, 660],
      [430, 740],
      [440, 800],
      [450, 868],
    ],
  ],
  [
    17,
    bone,
    [
      [432, 688],
      [398, 682],
      [376, 715],
      [386, 750],
      [412, 765],
    ],
  ],
  [
    9,
    olive,
    [
      [310, 640],
      [340, 690],
      [315, 760],
      [310, 830],
      [350, 880],
      [385, 920],
    ],
  ],
  [
    8,
    olive,
    [
      [262, 690],
      [280, 770],
      [300, 850],
      [345, 905],
    ],
  ],
  // Mouth and feelers.
  [
    18,
    bone,
    [
      [440, 885],
      [470, 868],
      [540, 870],
    ],
  ],
  [
    16,
    bone,
    [
      [540, 870],
      [546, 930],
      [518, 975],
      [440, 976],
      [415, 960],
    ],
  ],
  [
    18,
    bone,
    [
      [225, 935],
      [290, 922],
      [345, 912],
    ],
  ],
  [
    19,
    bone,
    [
      [352, 922],
      [290, 995],
      [225, 1022],
    ],
  ],
  [
    19,
    bone,
    [
      [545, 880],
      [570, 940],
      [610, 985],
      [660, 1015],
      [695, 1055],
    ],
  ],
  // The fin at the breast.
  [
    9,
    olive,
    [
      [215, 738],
      [130, 680],
      [50, 640],
    ],
  ],
  [
    8,
    olive,
    [
      [212, 742],
      [120, 735],
      [45, 725],
    ],
  ],
  [
    9,
    olive,
    [
      [212, 750],
      [130, 762],
      [50, 775],
    ],
  ],
  [
    10,
    olive,
    [
      [214, 758],
      [130, 840],
      [60, 890],
    ],
  ],
  [
    9,
    olive,
    [
      [218, 765],
      [160, 890],
      [110, 1000],
    ],
  ],
  [
    9,
    0x71503f,
    [
      [224, 768],
      [210, 940],
      [172, 1120],
    ],
  ],
  // Marks in the upper corner.
  [
    10,
    dim,
    [
      [745, 130],
      [650, 180],
      [620, 212],
    ],
  ],
  [
    14,
    dim,
    [
      [628, 262],
      [630, 352],
    ],
  ],
]
function fish(f: Form, w: number, h: number, low: number) {
  const at = ([x, y]: P): P => [((x - 395) / 720) * w, low + (1 - (y - 16) / 1139) * h]
  strokes.forEach(([width, colour, points], i) => {
    const line = smooth(points.map(at), 3, true) as unknown as P[]
    const r = (width / 720) * w * 0.5
    f.use('plaster', colour)
    f.tube(
      line.map(([x, y]): XYZ => [x, y, -0.0135 + 0.0002 * (i % 5)]),
      (t) => r * (0.7 + 0.3 * Math.sin(Math.PI * t)),
      6,
    )
  })
  // The cheek is set with small pale dots.
  f.use('plaster', 0x8b8a84)
  for (let i = 0; i < 90; i++) {
    const a = i * 2.39996,
      q = Math.sqrt((i + 0.5) / 90)
    const [x, y] = at([500 + 62 * q * Math.cos(a), 730 + 120 * q * Math.sin(a)])
    f.box(x, y - 0.0017, -0.013, 0.0036, 0.0036, 0.002)
  }
  // Fine dots along the foot of the panel, like sand.
  f.use('plaster', 0x5d5a62)
  for (let i = 0; i < 260; i++) {
    const [x, y] = [45 + 700 * f.random(), 1145 - 170 * f.random() ** 1.6]
    const [u, v] = at([x, y])
    f.box(u, v, -0.0135, 0.0026, 0.0026, 0.0014)
  }
}

// Large panes in dark frames over a band of marble. The front has a door in its middle third.
function glazing(f: Form, open: number, back: number, sill: number, head: number, main: boolean) {
  const { foot } = wall
  const z = -back
  const bays: P[] = main
    ? [
        [-open, door.from - cx],
        [door.to - cx, open],
      ]
    : [[-open, open]]
  // Sides and soffit of the opening.
  f.use('stucco', white, 0.95)
  f.box(0, head - 0.02, z / 2 - 0.02, 2 * open, 0.03, back, 0)
  for (const [i, [a, b]] of bays.entries()) {
    f.use('stone', 0xb5b0a6)
    f.box((a + b) / 2, foot, z / 2 - 0.06, b - a, sill - foot, back - 0.06, 0.004)
    f.at(0, 0, -0.049, 0, () =>
      marble(f, (a + b) / 2, foot + 0.004, b - a - 0.01, sill - foot - 0.008, i + open),
    )
    f.use('oak', paint)
    f.box((a + b) / 2, sill, z, b - a, 0.06, 0.06, 0.005)
    f.box((a + b) / 2, head - 0.07, z, b - a, 0.07, 0.06, 0.005)
    f.box((a + b) / 2, 1.665, z, b - a, 0.035, 0.05, 0.004)
    const parts = Math.max(1, Math.round((b - a) / 1.3))
    for (let k = 0; k <= parts; k++) {
      const x = a + ((b - a) * k) / parts
      const w = k && k < parts ? 0.06 : main && (k ? i === 0 : i === 1) ? 0.13 : 0.06
      const shift = k === 0 ? w / 2 : k === parts ? -w / 2 : 0
      f.box(x + shift, sill, z, w, head - sill, 0.065, 0.005)
    }
    f.use('pane', 0x9aa3a4)
    f.box((a + b) / 2, sill + 0.04, z, b - a - 0.06, head - sill - 0.08, 0.006)
  }
  if (!main) return
  f.use('oak', paint)
  f.box(door.from - cx + door.leaf, head - 0.07, z, 2 * door.leaf, 0.07, 0.06, 0.005)
  for (const s of [-1, 1])
    f.at((s < 0 ? door.from : door.to) - cx, 0, z - 0.02, s * 88, () => leaf(f, -s))
}
// One leaf of the door, hung at x = 0.
function leaf(f: Form, s: number) {
  const w = door.leaf - 0.01
  const [low, high] = [0.085, wall.head - 0.075]
  f.use('oak', paint)
  for (const x of [0.03, w - 0.03]) f.box(s * x, low, 0, 0.06, high - low, 0.04, 0.004)
  for (const [y, h] of [
    [low, 0.26],
    [1.665, 0.035],
    [high - 0.06, 0.06],
  ])
    f.box((s * w) / 2, y, 0, w - 0.1, h, 0.036, 0.003)
  f.use('pane', 0x9aa3a4)
  f.box((s * w) / 2, low + 0.25, 0, w - 0.1, high - low - 0.3, 0.005)
  f.use('metal', 0x7d6f4d)
  for (const z of [-0.045, 0.045]) f.box(s * (w - 0.035), 1.02, z, 0.02, 0.1, 0.02, 0.004)
}

// A band that runs round the whole kiosk. Each point is a distance out from the walls and a height.
function ring(f: Form, line: readonly P[]) {
  const at = ([o, y]: P, i: number): XYZ => {
    const [s, t] = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ][i % 4]
    return [cx + s * (long / 2 + o), y, cz + t * (short / 2 + o)]
  }
  for (let k = 1; k < line.length; k++)
    for (let i = 0; i < 4; i++) {
      const [a, b] = [line[k - 1], line[k]]
      f.quad(at(a, i), at(a, i + 1), at(b, i + 1), at(b, i))
    }
}
function roof(f: Form) {
  const { out, low, high } = canopy
  f.use('stucco', white)
  // The cove under the canopy, then its soffit and rounded edge.
  const cove: P[] = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 7) * (Math.PI / 2)
    return [0.02 + 0.17 * (1 - Math.cos(a)), wall.top + (low - wall.top) * Math.sin(a)]
  })
  ring(f, [[0.0, wall.top - 0.006], [0.02, wall.top - 0.006], ...cove])
  f.use('stucco', white, 0.94)
  ring(f, [
    [0.19, low],
    [out - 0.05, low],
    [out - 0.05, low - 0.008],
    [out - 0.004, low - 0.008],
  ])
  f.use('stucco', white, 1.05)
  ring(f, [
    [out - 0.004, low - 0.008],
    [out, low],
    [out, high - 0.03],
    [out - 0.01, high - 0.01],
    [out - 0.03, high],
  ])
  // The top falls outwards from the glass.
  f.use('zinc', 0x8f8f8c)
  const o = out - 0.03
  const edge: P[] = [
    [west - o, south + o],
    [east + o, south + o],
    [east + o, north - o],
    [west - o, north - o],
  ]
  const { west: l, east: r, south: s, north: n, foot } = lantern
  const mid: P[] = [
    [l, s],
    [r, s],
    [r, n],
    [l, n],
  ]
  const under = kiosk
  const inner: P[] = [
    [under.west + 0.1, south - 0.1],
    [under.east - 0.1, south - 0.1],
    [under.east - 0.1, north + 0.1],
    [under.west + 0.1, north + 0.1],
  ]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const p = (q: P, y: number): XYZ => [q[0], y, q[1]]
    f.use('zinc', 0x8f8f8c)
    f.quad(p(edge[i], high), p(edge[j], high), p(mid[j], foot - 0.03), p(mid[i], foot - 0.03))
    // The ceiling of the shop, open under the glass.
    f.use('stucco', 0xa8a49a)
    f.quad(p(inner[j], 2.66), p(inner[i], 2.66), p(mid[i], 2.66), p(mid[j], 2.66))
    f.quad(p(mid[j], 2.66), p(mid[i], 2.66), p(mid[i], foot), p(mid[j], foot))
  }
}
// A glass roof in two slopes, on pale bars.
function glassRoof(f: Form) {
  const { west: l, east: r, south: s, north: n, foot, knee, inset: d, ridge } = lantern
  const low: XYZ[] = [
    [l, foot, s],
    [r, foot, s],
    [r, foot, n],
    [l, foot, n],
  ]
  const mid: XYZ[] = [
    [l + d, knee, s - d],
    [r - d, knee, s - d],
    [r - d, knee, n + d],
    [l + d, knee, n + d],
  ]
  const zc = (s + n) / 2
  const top: XYZ[] = [ridge[0], ridge[1], ridge[1], ridge[0]].map((x): XYZ => [x, ridge[2], zc])
  f.use('pane', 0xb4bdbb)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    f.quad(low[i], low[j], mid[j], mid[i])
    if (i % 2) f.tri(mid[i], mid[j], top[i])
    else f.quad(mid[i], mid[j], top[j], top[i])
  }
  const bar = (a: XYZ, b: XYZ, w = 0.036) => f.bar(a, b, w, 0.045)
  f.use('metal', 0xb9b6ad)
  const lerp = (a: XYZ, b: XYZ, t: number) => a.map((v, k) => v + (b[k] - v) * t) as unknown as XYZ
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    bar(low[i], low[j], 0.05)
    bar(mid[i], mid[j])
    bar(low[i], mid[i], 0.045)
    bar(mid[i], top[i], 0.045)
    // Two ribs on the long sides below the knee, one on the short ones.
    for (const t of i % 2 ? [0.5] : [0.4, 0.6])
      bar(lerp(low[i], low[j], t), lerp(mid[i], mid[j], t), 0.03)
  }
  bar(top[0], top[1], 0.05)
}

// The shop: dark tiles, as the windows of A47987S look dark, and a marble counter along the back.
// No photograph shows the room itself.
export function poissonnerieInside() {
  const f = new Form(1210)
  f.use('tile', 0x9b978c)
  const y = kiosk.floor
  const [l, r, s, n] = [west + 0.14, east - 0.14, south - 0.05, north + 0.14]
  f.quad([l, y, s], [r, y, s], [r, y, n], [l, y, n])
  const wallAt = (a: XYZ, b: XYZ) => f.quad(a, b, [b[0], 2.66, b[2]], [a[0], 2.66, a[2]])
  f.use('tile', 0x4c5254)
  const back = north + 0.24
  wallAt([l, y, back], [r, y, back])
  // Behind the piers and under the lintels.
  for (const [a, b] of [
    [south - 0.52, south],
    [north, north + 0.52],
  ]) {
    f.box(west + 0.72, y, (a + b) / 2, 0.02, 2.59, b - a, 0)
    f.box(east - 0.72, y, (a + b) / 2, 0.02, 2.59, b - a, 0)
  }
  const { from, to, z, w, y: high } = slab
  const mid = (from + to) / 2
  f.use('tile', 0xb9b6ac)
  f.box(mid, y, z - 0.02, to - from - 0.1, high - y - 0.05, w - 0.12, 0.004)
  f.use('stone', 0xb8b3a8)
  f.box(mid, high - 0.05, z, to - from, 0.05, w, 0.008)
  f.at(0, high + 0.001, z + w / 2 - 0.006, 0, () =>
    f.at(0, 0, 0, 0, () => marble(f, mid, -0.0, to - from - 0.02, w - 0.02, 4), -Math.PI / 2),
  )
  return f
}
