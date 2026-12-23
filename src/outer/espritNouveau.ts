import { Vector3 } from 'three'
import { Form, letters, type XYZ } from '../cours/form.ts'
import { arching, garden, greens } from './espritGarden.ts'
import { cloth, livingRoom } from './espritRoom.ts'
import { hall, swell } from './plan.ts'

// Le Corbusier and Pierre Jeanneret, read from four photographs of 1925 in the
// Fondation Le Corbusier and Cnum plate II-65, solved together. The longest
// dimension, 15.5 m, comes from the October aerial. See research/atlas/outer.md.
// Local x runs east along the front, y up, z out to the south.
export const cell = {
  width: 12.95,
  depth: 15.5,
  bay: 3.1,
  foot: 0.77,
  floor: 1.1,
  sill: 1.96,
  rail: 2.95,
  band: 4.12,
  ceiling: 7.24,
  top: 8.5,
  // Loggia, wall of the living room, then its great window.
  loggia: 7.63,
  room: 7.92,
}
// Heights of the diorama hall, whose plan is `hall` in plan.ts.
const diorama = { top: 7.32, band: 4.06 }
export const hole = { x: 2.64, z: -4.11, r: 1.88 }
const column = { x: 5.16, z: -6.2 }
const back = -9.3

// Le Corbusier's own note on the front view: two walls of the hanging garden in
// dark burnt sienna, the third and the ceiling raw white, the fronts light
// grey, the sliding sheets grey and pale yellow ochre outside and blue inside.
const lime = 0xd3d2cb,
  bright = 0xe9e7e0,
  sienna = 0x51281c,
  umber = 0x4a261b,
  soffit = 0xdfe1df,
  pale = 0xc9ced0,
  iron = 0x23272a,
  // The two letters over their brown field, after the rebuilt pavilion in Bologna.
  field = 0x5b2c26,
  face = 0xe5d9b9,
  side = 0x7d808a,
  lit = 0xe8e5da

type P = [number, number]
const rect = (l: number, b: number, r: number, t: number): P[] => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]
const ring = (x: number, y: number, r: number, n = 48): P[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  })

// Faces of a block letter pushed back along v, painted flat on the wall.
function painted(f: Form, outline: P[], [vx, vy]: P, z: number) {
  const n = outline.length
  let area = 0
  for (let i = 0; i < n; i++) {
    const [a, b] = [outline[i], outline[(i + 1) % n]]
    area += a[0] * b[1] - b[0] * a[1]
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = [outline[i], outline[(i + 1) % n]]
    const s = Math.sign(area),
      out = [(b[1] - a[1]) * s, (a[0] - b[0]) * s]
    if (out[0] * vx + out[1] * vy <= 1e-6) continue
    const up = Math.abs(out[1]) > Math.abs(out[0]) * 4
    f.use('plaster', up ? lit : side)
    f.slab([a, b, [b[0] + vx, b[1] + vy], [a[0] + vx, a[1] + vy]], z + (up ? 0.006 : 0), 0)
  }
  graded(f, outline, z + 0.012, face, (y) => (y > 4.1 ? 0.6 + 0.09 * (6.7 - y) : 0.8 + 0.1 * (4 - y)))
}
// The painters shaded letters and ground from dark at the top to light at the
// foot of each storey, as three photographs show. Cut into courses of a hand.
function graded(f: Form, outline: P[], z: number, colour: number, tone: (y: number) => number) {
  const ys = outline.map((p) => p[1])
  const low = Math.min(...ys),
    high = Math.max(...ys),
    n = Math.ceil((high - low) / 0.16)
  const cut = (line: P[], y: number, side: number) =>
    line.flatMap((a, i): P[] => {
      const b = line[(i + 1) % line.length]
      const inA = (a[1] - y) * side >= 0,
        inB = (b[1] - y) * side >= 0
      const t = (y - a[1]) / (b[1] - a[1])
      const cross: P[] = inA === inB ? [] : [[a[0] + (b[0] - a[0]) * t, y]]
      return inA ? [a, ...cross] : cross
    })
  for (let i = 0; i < n; i++) {
    const [b, t] = [low + ((high - low) * i) / n, low + ((high - low) * (i + 1)) / n]
    const band = cut(cut(outline, b, 1), t, -1)
    if (band.length < 3) continue
    f.use('plaster', colour, tone((b + t) / 2))
    f.slab(band, z, 0)
  }
}

// Black condensed capitals of the notice nailed over the frame. Cells of 6 by
// 10, each letter a union of upright strips.
const caps: Record<string, [number, P[][]]> = {
  L: [5, [rect(0, 0, 2, 10), rect(2, 0, 5, 1.8)]],
  '’': [1.6, [rect(0, 7, 1.5, 10)]],
  E: [5, [rect(0, 0, 2, 10), rect(2, 0, 5, 1.8), rect(2, 4.2, 4.5, 5.9), rect(2, 8.2, 5, 10)]],
  S: [
    5.6,
    [
      [
        [0, 1],
        [1, 0],
        [4.6, 0],
        [5.6, 1],
        [5.6, 1.8],
        [0, 1.8],
      ],
      rect(3.6, 1.8, 5.6, 4.6),
      rect(0, 1.8, 2, 3.1),
      [
        [0, 5.4],
        [3.6, 3.9],
        [5.6, 4.6],
        [2, 6.2],
      ],
      rect(0, 5.4, 2, 8.2),
      rect(3.6, 6.9, 5.6, 8.2),
      [
        [0, 8.2],
        [5.6, 8.2],
        [5.6, 9],
        [4.6, 10],
        [1, 10],
        [0, 9],
      ],
    ],
  ],
  P: [
    5.6,
    [
      rect(0, 0, 2, 10),
      rect(2, 8.2, 4.8, 10),
      rect(2, 3.8, 4.8, 5.5),
      [
        [3.6, 5.5],
        [4.8, 3.8],
        [5.6, 4.8],
        [5.6, 9],
        [4.8, 10],
        [3.6, 8.2],
      ],
    ],
  ],
  R: [
    5.8,
    [
      rect(0, 0, 2, 10),
      rect(2, 8.2, 4.8, 10),
      rect(2, 4.2, 4.6, 5.8),
      [
        [3.6, 5.8],
        [4.6, 4.2],
        [5.6, 5.6],
        [5.6, 9],
        [4.8, 10],
        [3.6, 8.2],
      ],
      [
        [2.9, 4.2],
        [3.9, 0],
        [5.8, 0],
        [4.8, 4.6],
      ],
    ],
  ],
  I: [2, [rect(0, 0, 2, 10)]],
  T: [5.2, [rect(1.6, 0, 3.6, 8.2), rect(0, 8.2, 5.2, 10)]],
  N: [
    6,
    [
      rect(0, 0, 1.9, 10),
      rect(4.1, 0, 6, 10),
      [
        [0.6, 10],
        [3.6, 0],
        [5.4, 0],
        [2.4, 10],
      ],
    ],
  ],
  O: [
    5.8,
    [
      rect(0, 1, 2, 9),
      rect(3.8, 1, 5.8, 9),
      [
        [0, 1],
        [1, 0],
        [4.8, 0],
        [5.8, 1],
        [3.8, 1.8],
        [2, 1.8],
      ],
      [
        [0, 9],
        [2, 8.2],
        [3.8, 8.2],
        [5.8, 9],
        [4.8, 10],
        [1, 10],
      ],
    ],
  ],
  U: [
    5.8,
    [
      rect(0, 1, 2, 10),
      rect(3.8, 1, 5.8, 10),
      [
        [0, 1],
        [1, 0],
        [4.8, 0],
        [5.8, 1],
        [3.8, 1.8],
        [2, 1.8],
      ],
    ],
  ],
  V: [
    6,
    [
      [
        [0, 10],
        [2.1, 0],
        [3.9, 0],
        [2, 10],
      ],
      [
        [4, 10],
        [2.1, 0],
        [3.9, 0],
        [6, 10],
      ],
    ],
  ],
  A: [
    6,
    [
      [
        [0, 0],
        [2, 0],
        [3.9, 10],
        [2.1, 10],
      ],
      [
        [4, 0],
        [6, 0],
        [3.9, 10],
        [2.1, 10],
      ],
      rect(1.6, 2, 4.4, 3.6),
    ],
  ],
}
function stencil(f: Form, text: string, x: number, y: number, z: number, height: number) {
  const k = height / 10
  let u = x - (([...text].reduce((w, c) => w + caps[c][0] + 1.1, 0) - 1.1) * k) / 2
  for (const c of text) {
    for (const part of caps[c][1])
      f.slab(
        part.map(([a, b]): P => [u + a * k, y + b * k]),
        z,
        0,
      )
    u += (caps[c][0] + 1.1) * k
  }
}

function eastWall(f: Form) {
  const { width, depth, bay, foot, band, top } = cell
  // u runs north along the wall.
  f.at(width, 0, 0, -90, () => {
    const post = 0.125,
      high: P = [4.28, cell.ceiling],
      low: P = [1.07, 3.97]
    const holes: P[][] = []
    const span = (i: number): P => [i ? i * bay + 0.1 + post : 0.18, (i + 1) * bay + 0.1 - post]
    for (let i = 0; i < 2; i++)
      for (const [b, t] of [high, low]) holes.push(rect(span(i)[0], b, span(i)[1], t))
    holes.push(rect(span(2)[0], low[0], span(2)[1], low[1]))
    holes.push(rect(span(3)[0], low[0], span(3)[1], low[1]))
    holes.push(rect(span(4)[0], foot + 0.3, 15.25, low[1]))
    f.use('plaster', lime)
    f.slab(rect(0, foot, depth, top), -0.09, 0.09, holes)
    // Sunk infill of the two lower bays, with the kitchen window.
    f.use('plaster', bright)
    f.slab(rect(span(2)[0], low[0], span(2)[1], low[1]), -0.07, 0)
    const pane = rect(10.1, 1.95, 11.2, 2.9)
    f.slab(rect(span(3)[0], low[0], span(3)[1], low[1]), -0.18, 0.11, [pane])
    f.box(10.65, 1.9, -0.05, 1.24, 0.05, 0.12)
    f.use('metal', iron)
    for (const u of [10.13, 10.65, 11.17]) f.box(u, 1.95, -0.16, 0.05, 0.95, 0.05)
    for (const y of [1.95, 2.86]) f.box(10.65, y, -0.16, 1.1, 0.05, 0.05)
    f.use('glass', 0x1d2526)
    f.slab(pane, -0.17, 0)
    f.use('metal', iron)
    f.slab(ring(11.02, 3.18, 0.13, 20), -0.06, 0.02)
    // The letters, two storeys high behind the frame.
    for (let i = 0; i < 2; i++)
      for (const [b, t] of [high, low])
        graded(f, rect(span(i)[0] - 0.02, b - 0.02, span(i)[1] + 0.02, t + 0.02), -0.088, field, (y) =>
          y > 4.1 ? 0.72 : 0.85 + 0.17 * (4 - y),
        )
    // Faces are drawn in convex pieces, sides only where a piece is exposed.
    const E = [
      rect(0.36, 1.24, 0.96, 6.66),
      rect(0.96, 1.24, 2.46, 1.87),
      rect(0.96, 4.45, 2.05, 5),
      rect(0.96, 6.06, 2.48, 6.66),
    ]
    const N: P[][] = [
      rect(3.87, 1.24, 4.42, 6.68),
      rect(5.37, 1.24, 5.93, 6.68),
      [
        [4.42, 4.86],
        [5.38, 1.24],
        [5.38, 3.25],
        [4.42, 6.68],
      ],
    ]
    for (const piece of E) painted(f, piece, [0.45, 0.4], -0.07)
    for (const piece of N) painted(f, piece, [-0.45, 0.4], -0.07)
    // The board runs straight across the post between them.
    f.use('plaster', 0xe6e4dc)
    f.slab(rect(2.35, 2.73, 3.88, 3.52), 0.012, 0.012)
    f.use('metal', 0x26201d)
    for (const [text, x, y] of [
      ['L’ES', 2.8, 3.17],
      ['PRIT', 3.45, 3.17],
      ['NOU', 2.8, 2.87],
      ['VEAU', 3.44, 2.87],
    ] as const)
      stencil(f, text, x, y, 0.028, 0.23)
    for (const [text, y, w, h] of [
      ['REVUE INTERNATIONALE', 3.24, 1.85, 0.115],
      ['DE', 3.1, 0.1, 0.05],
      ["L'ACTIVITE", 2.92, 0.95, 0.12],
      ['CONTEMPORAINE', 2.74, 1.5, 0.12],
      ['OZENFANT', 1.94, 0.92, 0.12],
      ['CH-E JEANNERET', 1.7, 1.38, 0.12],
    ] as const)
      letters(f, text, 7.75 + (y < 2 ? 0.15 : 0), y, -0.062, w, h, h * 0.2, 0.004)
    // Open service porch in the last bay.
    f.use('plaster', lime)
    const [l, r] = [span(4)[0], 15.25]
    // Its back wall runs aslant, from the outer corner to the far side, with
    // a band of lights above and a dark doorway at the deep end.
    const slant = (t: number, y: number, out = 0): XYZ => [
      r - 0.02 - (r - l - 0.02) * t + out * 0.7,
      y,
      -0.13 - 2.45 * t + out * 0.7,
    ]
    const strip = (t0: number, t1: number, y0: number, y1: number, out = 0) =>
      f.quad(slant(t1, y0, out), slant(t0, y0, out), slant(t0, y1, out), slant(t1, y1, out))
    strip(0, 0.76, 1, 2.96)
    f.use('plaster', 0xf1efe8)
    strip(0, 1, 3, 3.97)
    f.use('plaster', 0x2a2623)
    strip(0.76, 1, 1, 2.96)
    f.use('plaster', lime)
    f.quad([l, 1, -0.09], [l, 1, -2.6], [l, 3.97, -2.6], [l, 3.97, -0.09])
    f.use('plaster', 0x5a5049)
    f.quad([l, 3.97, -2.6], [r, 3.97, -2.6], [r, 3.97, -0.09], [l, 3.97, -0.09])
    f.use('stone', 0xb9b2a5)
    f.box((l + r) / 2, 0.97, -1.3, r - l, 0.1, 2.6)
    f.use('metal', iron)
    for (const t of [0.03, 0.29, 0.75, 0.86, 0.98])
      f.bar(slant(t, 2.96, 0.03), slant(t, 3.97, 0.03), 0.045)
    for (const y of [2.98, 3.94]) f.bar(slant(0, y, 0.03), slant(1, y, 0.03), 0.05)
    f.bar(slant(0.76, 1, 0.03), slant(0.76, 2.96, 0.03), 0.05)
  })
}

function front(f: Form) {
  const { width, foot, sill, rail, ceiling, top, loggia, room } = cell
  f.use('plaster', lime)
  f.slab(
    rect(0, foot, width, top),
    -0.28,
    0.28,
    [rect(0.22, sill, loggia, ceiling), rect(room, sill, width - 0.26, ceiling)],
    true,
  )
  // Coping, soffit of the slab and the short piles under it.
  f.use('stone', 0x2b2723)
  f.box(width / 2, foot - 0.1, -7.9, width - 0.3, 0.1, 14.9)
  f.use('stone', 0x8f887b)
  for (const x of [0.2, 4.2, 8, width - 0.2])
    for (const z of [-0.22, -6.2, -12.4]) f.box(x, 0, z, 0.32, foot, 0.32)
  // Rail over the hanging garden. Sheet steel screens slide under it, three of
  // them drawn between open bays as in plate II-65.
  f.use('wood', 0x4a4038)
  f.box((0.22 + loggia) / 2, rail - 0.05, -0.12, loggia - 0.22, 0.075, 0.15, 0.004)
  f.use('metal', 0x8b8880)
  f.box((0.22 + loggia) / 2, sill, -0.12, loggia - 0.22, 0.02, 0.09)
  ;[
    [0.22, 1.36, 0xaeb2b0, -0.1],
    [3, 4.2, 0xece2bd, -0.13],
    [5.27, 6.47, 0xc4c7c3, -0.1],
    [6.45, 7.63, 0xc4c7c3, -0.13],
  ].forEach(([l, r, tint, z]) => {
    const h = rail - sill - 0.07
    f.use('plaster', tint)
    f.box((l + r) / 2, sill + 0.02, z, r - l, h, 0.008)
    f.use('plaster', 0x7f9fb8)
    f.box((l + r) / 2, sill + 0.02, z - 0.009, r - l, h, 0.008)
    // Turned edges of the sheet.
    f.use('plaster', tint, 0.86)
    for (const x of [l + 0.008, r - 0.008]) f.box(x, sill + 0.02, z + 0.006, 0.016, h, 0.012)
  })
  f.use('metal', 0xd8d3c6)
  f.box(5.25, sill, -0.12, 0.035, rail - sill - 0.05, 0.035)
  // The great window: painted steel, irregular lights in one regular frame.
  const [l, r] = [room, width - 0.26]
  f.use('metal', iron)
  for (const y of [6.18, 5.15, 2.95]) f.box((l + r) / 2, y - 0.03, -0.14, r - l, 0.06, 0.09)
  f.box((l + r) / 2, 3.97, -0.12, r - l, 0.16, 0.14)
  for (const y of [sill, ceiling - 0.07]) f.box((l + r) / 2, y, -0.14, r - l, 0.07, 0.09)
  for (const x of [l + 0.03, 8.47, 9.65, 10.23, 10.8, 12, r - 0.03])
    for (const [b, t] of [
      [sill, 3.97],
      [4.13, ceiling],
    ]) {
      // The upper lights stand in much finer bars.
      const fine = b > 4 && x > l + 0.1 && x < r - 0.1
      f.box(x, b, -0.14, fine ? 0.026 : 0.045, t - b, fine ? 0.05 : 0.075)
    }
  // One plain rectangle a sheet, which src/renderer/panes.ts turns into a true mirror.
  f.use('pane', 0x93a5a3)
  for (const outline of [
    rect(l, 4.13, r, ceiling),
    rect(l, sill, 9.65, 3.97),
    rect(10.8, sill, r, 3.97),
    rect(9.65, 2.98, 10.8, 3.97),
  ]) {
    const [p, q, s, t] = outline.map(([x, y]): XYZ => [x, y, -0.15])
    f.quad(p, q, s, t)
  }
  // Two leaves stand open into the room.
  for (const s of [-1, 1])
    f.at(s < 0 ? 9.68 : 10.77, 0, -0.17, s * 78, () => {
      const x = -s * 0.28
      f.use('metal', iron)
      for (const i of [-1, 1]) f.box(x + i * 0.26, sill + 0.07, 0, 0.04, 0.86, 0.04)
      for (const y of [sill + 0.07, 2.88]) f.box(x, y, 0, 0.54, 0.04, 0.04)
      f.use('pane', 0x93a5a3)
      f.slab(rect(x - 0.26, sill + 0.1, x + 0.26, 2.9), 0, 0)
    })
  // Dark curtain track, and the edge of the roof slab behind the glass.
  f.use('metal', iron)
  f.box((l + r) / 2, ceiling - 0.04, -0.34, r - l, 0.03, 0.03)
  f.box((l + r) / 2, 3.94, -0.37, r - l, 0.025, 0.025)
  // Balcony box hung under the window, as wide as the pair of lights that opens
  // and nearly as deep as a step out. In both prints of the front view it has the paint of
  // the wall, so that it shows only by its lower edge and by the return at its right.
  f.use('plaster', lime)
  f.box(10.345, 0.77, 0.42, 1.27, sill - 0.77, 0.84, 0.006)
}

function loggiaRoom(f: Form) {
  const { width, foot, floor, bay, ceiling, top, loggia, room, band } = cell
  // West wall. A door opens on the steps in the corner by the diorama.
  const west = (f: Form, z: number, out: number) => {
    const door = rect(-1.47, floor, -0.78, 2.96)
    f.slab(
      [
        [-9.3, foot],
        [-0.28, foot],
        [-0.28, z < 0 ? ceiling : top],
        ...(z < 0
          ? ([[-9.3, ceiling]] as P[])
          : ([
              [-3.05, top],
              [-3.05, 7.65],
              [-9.3, 7.65],
            ] as P[])),
      ],
      z,
      out,
      [door],
    )
  }
  f.use('plaster', lime)
  f.at(0, 0, 0, 90, () => west(f, 0, 0))
  f.use('plaster', 0xe6e4dc)
  f.at(0.22, 0, 0, -90, () => {
    const door = rect(0.78, floor, 1.47, 2.96)
    f.slab(rect(0.28, floor, 9.3, ceiling + 0.4), 0, 0, [door])
    // Posts and rail stand proud of the infill.
    for (const u of [bay, 2 * bay]) f.box(u, floor, 0.03, 0.2, ceiling - floor, 0.06)
    f.box(4.8, band - 0.17, 0.03, 9, 0.33, 0.06)
  })
  for (const z of [-0.78, -1.47]) f.box(0.11, floor, z, 0.22, 1.86, 0.02)
  f.box(0.11, 2.96, -1.125, 0.22, 0.02, 0.69)
  // Parapet returns.
  f.use('plaster', lime)
  f.box(0.11, top - 0.02, -1.66, 0.22, 0.02, 2.77)
  f.box(0.11, 7.65, -6.2, 0.22, 0.02, 6.3)
  f.quad([0.22, ceiling, -9.3], [0.22, ceiling, -0.28], [0.22, 7.65, -0.28], [0.22, 7.65, -9.3])

  // Ceiling with its round eye for the tree, and the roof above.
  f.at(
    0,
    ceiling,
    0,
    0,
    () => {
      // Turned so that the slab lies flat: outline y runs north.
      const eye = ring(hole.x, -hole.z, hole.r, 64)
      const flat: P[] = [
        // It begins behind the front, whose own underside lies at this height.
        [0.1, 0.279],
        [room, 0.279],
        [room, 9.4],
        [column.x, 9.4],
        [column.x, 6.4],
        [0.1, 6.4],
      ]
      f.use('plaster', soffit)
      f.slab(flat, 0, 0.36, [eye], true)
    },
    -Math.PI / 2,
  )
  f.use('plaster', bright)
  f.lathe(
    column.x,
    column.z,
    [
      [floor, 0.12],
      [ceiling, 0.12],
    ],
    24,
  )
  f.use('stone', 0x8f897d)
  f.box((loggia + width) / 2 - 0.06, 7.55, -7.7, width - loggia - 0.12, 0.12, 15.2)
  f.box(4, 7.55, -12.4, 7.6, 0.12, 6)

  // Paving slabs of a metre, lightly uneven in tone.
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 9; j++) {
      const w = i === 7 ? 0.4 : 1
      f.use('stone', 0xcfcabd, f.vary(0.07))
      f.box(0.24 + i + w / 2, floor - 0.06, -0.3 - j - 0.5, w - 0.012, 0.06, 0.988)
    }

  // Living room wall, burnt sienna, with the frame showing through.
  f.at(loggia, 0, 0, 90, () => {
    const door = rect(-1.75, floor, -0.95, 3)
    const corner = rect(-8.95, 4.35, -6.5, 6.25)
    // The low window of the living room. No plate shows it from this side.
    const hatch = rect(-9.05, 2.02, -6.96, 2.93)
    f.use('plaster', sienna)
    f.slab(rect(-9.3, floor, -0.28, ceiling), 0, 0, [door, corner, hatch])
    // Smooth below, two sunk panels above, with a skirting of splashed earth.
    f.slab(rect(-9.3, floor, -0.28, band + 0.1), 0, 0.045, [door, hatch])
    for (const u of [-0.36, -bay, -2 * bay])
      f.box(u, band + 0.1, 0.0225, 0.18, ceiling - band - 0.1, 0.045)
    f.box(-3.2, ceiling - 0.1, 0.0225, 6, 0.1, 0.045)
    glazed(f, corner, [-8.2, -7.3], 5.15)
    f.use('metal', iron)
    for (const u of [-9.03, -8, -6.98]) f.box(u, 2.02, 0.01, 0.045, 0.91, 0.06)
    for (const y of [2.02, 2.885]) f.box(-8.005, y, 0.01, 2.09, 0.045, 0.06)
    f.use('pane', 0x93a5a3)
    f.slab(hatch, -0.02, 0)
    // Door frame and the name of the hanging garden beside it.
    f.use('metal', 0xd8d3c6)
    for (const u of [-1.75, -0.95]) f.box(u, floor, 0, 0.05, 1.9, 0.08)
    f.use('plaster', bright)
    letters(f, 'JARDIN SUSPENDU DE', -0.6, 2.7, 0.047, 0.5, 0.034, 0.007, 0.002)
    letters(f, 'CHAQUE VILLA DE', -0.6, 2.63, 0.047, 0.44, 0.034, 0.007, 0.002)
    letters(f, "L'IMMEUBLE-VILLAS", -0.6, 2.56, 0.047, 0.48, 0.034, 0.007, 0.002)
    // Planting trough along the wall.
    f.box(-5.45, floor, 0.72, 7.3, 0.4, 0.07)
    f.box(-1.835, floor, 0.4, 0.07, 0.4, 0.6)
    f.box(-0.58, floor, 0.72, 0.7, 0.4, 0.07)
    f.box(-0.895, floor, 0.4, 0.07, 0.4, 0.6)
    f.use('stone', 0x3a3026)
    f.box(-5.45, floor, 0.36, 7.2, 0.33, 0.66)
    f.box(-0.58, floor, 0.36, 0.56, 0.33, 0.66)
  })
  // Back of the court: dark wall above the gallery, bedroom windows to the right.
  f.at(0, 0, back, 0, () => {
    const lights = rect(5.32, 4.4, 7.6, 6.25)
    const door = rect(6.3, floor, 7.3, 3.05)
    f.use('plaster', umber)
    f.slab(rect(0.22, floor, loggia, 7.62), 0, 0, [lights, door])
    glazed(f, lights, [5.9, 6.95], 5.15)
    f.use('metal', iron)
    for (const x of [6.3, 6.8, 7.3]) f.box(x, floor, 0, 0.045, 1.95, 0.06)
    f.use('pane', 0x93a5a3)
    f.slab(door, -0.02, 0)
  })
  // Gallery on the upper floor, open to the sky.
  f.use('plaster', bright)
  f.box((0.22 + column.x) / 2, 3.9, column.z, column.x - 0.22, 0.5, 0.14)
  f.use('plaster', soffit)
  f.box((0.22 + column.x) / 2, 3.72, -7.8, column.x - 0.22, 0.2, 3.1)
  f.use('plaster', 0xe2e0d8)
  f.box((0.22 + column.x) / 2, floor, -7.1, column.x - 0.22, 2.7, 0.12)
  f.box(column.x - 0.06, floor, -8.2, 0.12, 2.7, 2.2)
  // White beam from the column to the west wall, just under the roof. It closes the court
  // above the dark wall in plate II-65.
  f.use('plaster', bright)
  f.box((0.22 + column.x + 0.12) / 2, 6.72, column.z, column.x - 0.1, ceiling + 0.36 - 6.72, 0.2)
  // Bench against the wall below the gallery.
  f.use('plaster', 0xd8d6ce)
  f.box(3, floor + 0.38, -6.86, 4, 0.06, 0.36)
  for (const x of [1.2, 3, 4.8]) f.box(x, floor, -6.88, 0.08, 0.38, 0.3)
  // The west wall opens in its second bay, beside a planter and a shut door.
  f.use('plaster', 0x8f8d85)
  f.box(0.245, floor, -4.75, 0.02, 2.82, 2.7)
  f.use('plaster', 0xc9c7bf)
  f.at(0.3, floor, -5.9, 28, () => f.box(0, 0, 0.6, 0.05, 2.7, 1.2))
  f.use('plaster', 0xdddbd3)
  for (const [x, z, w, d] of [
    [0.52, -2.62, 0.6, 0.05],
    [0.52, -1.68, 0.6, 0.05],
    [0.82, -2.15, 0.05, 0.99],
    [0.25, -2.15, 0.05, 0.99],
  ])
    f.box(x, floor, z, w, 0.42, d)
  f.use('stone', 0x3a3026)
  f.box(0.52, floor + 0.34, -2.15, 0.54, 0.03, 0.9)
  // Half-round shelf fixed to the parapet, white over a dark edge, with pots.
  const half = Array.from({ length: 21 }, (_, i): P => {
    const a = (i * Math.PI) / 20
    return [2.42 + 0.82 * Math.cos(a), 0.14 + 0.62 * Math.sin(a)]
  })
  f.use('wood', 0x3a322b)
  f.at(0, 1.8, 0, 0, () => f.slab(half, 0, 0.07, [], true), -Math.PI / 2)
  f.use('plaster', 0xe6e4db)
  f.at(0, 1.871, 0, 0, () => f.slab(half, 0, 0.004, [], true), -Math.PI / 2)
  const pot = (x: number, y: number, z: number, r: number) => {
    f.use('stone', 0x6e4030)
    f.lathe(
      x,
      z,
      [
        [y, 0],
        [y, r * 0.66],
        [y + r * 1.35, r * 0.94],
        [y + r * 1.35, r * 1.08],
        [y + r * 1.7, r * 1.1],
        [y + r * 1.7, r * 0.9],
        [y + r * 1.55, r * 0.85],
      ],
      20,
    )
    f.use('stone', 0x33291f)
    f.lathe(
      x,
      z,
      [
        [y + r * 1.56, r * 0.88],
        [y + r * 1.58, 0],
      ],
      14,
    )
  }
  pot(2.92, 1.875, -0.36, 0.095)
  pot(2.24, 1.875, -0.36, 0.1)
  f.use('plaster', 0xdddbd3)
  f.box(7.35, 1.9, -0.52, 0.52, 0.045, 0.5)
  pot(7.3, 1.945, -0.5, 0.1)
  pot(6.5, floor, -4.6, 0.13)
  pot(6.55, floor, -3.7, 0.12)
  f.use('wood', 0x3a322b)
  f.box(4.86, 1.8, -0.86, 0.86, 0.045, 1.36)
  f.use('plaster', 0xe6e4db)
  f.box(4.86, 1.845, -0.86, 0.85, 0.006, 1.35)
  f.use('metal', 0x9ea39f)
  for (const x of [4.54, 5.18])
    for (const z of [-0.35, -1.38])
      f.tube(
        [
          [x, floor, z],
          [x, 1.8, z],
        ],
        0.016,
        8,
      )
  // A lanky shrub and an arching tuft in the pots on the shelf.
  f.use('wood', 0x4a4a30)
  const stem = (k: number, t: number): XYZ => [
    2.24 + 0.1 * Math.sin(2.1 * k + 1.7 * t) * t + 0.12 * (k - 1) * t,
    2.03 + (0.95 - 0.16 * k) * t,
    -0.36 + 0.09 * Math.cos(2.4 * k + t) * t,
  ]
  for (let k = 0; k < 3; k++)
    f.tube(
      Array.from({ length: 9 }, (_, i) => stem(k, i / 8)),
      0.004,
      5,
    )
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 44; i++) {
      const p = stem(k, 0.25 + (0.75 * i) / 43),
        a = i * 2.4 + k
      f.leaf([p[0], p[1], p[2]], new Vector3(Math.cos(a), 0.25, Math.sin(a)), 0.04, greens)
    }
  arching(f, 2.92, 2.02, -0.36, 0.38, 26)
  gardenChair(f, 4.05, -2.45, 60)
  gardenChair(f, 5.3, -1.75, 10)
  gardenChair(f, 4.2, -0.82, 75)
}
function glazed(f: Form, hole: P[], bars: number[], middle: number) {
  const [[l, b], , [r, t]] = hole
  f.use('metal', iron)
  for (const x of [l + 0.03, ...bars, r - 0.03]) f.box(x, b, 0, 0.045, t - b, 0.07)
  for (const y of [b, middle, t - 0.05]) f.box((l + r) / 2, y, 0, r - l, 0.05, 0.07)
  f.use('plaster', 0xe4e0d5)
  const n = Math.round((r - l) / 0.05)
  for (let i = 0; i < n; i++) {
    const p = (k: number): [number, number] => [l + ((r - l) * k) / n, -0.14 + 0.03 * Math.sin(k * 1.3)]
    const [x, z] = p(i),
      [X, Z] = p(i + 1)
    f.quad([x, b, z], [X, b, Z], [X, t, Z], [x, t, z])
  }
  f.use('pane', 0x93a5a3)
  f.slab(hole, -0.02, 0)
}
// Bent wire chair with hoop back and arms.
function gardenChair(f: Form, x: number, z: number, bearing: number) {
  f.at(x, cell.floor, z, bearing, () => {
    f.use('metal', 0xe6e2d8)
    const seat = Array.from({ length: 19 }, (_, i): XYZ => {
      const a = (i * 2 * Math.PI) / 18
      return [0.2 * Math.sin(a), 0.44, 0.19 * Math.cos(a)]
    })
    f.tube(seat, 0.011, 6)
    f.lathe(
      0,
      0,
      [
        [0.435, 0.19],
        [0.445, 0.19],
        [0.445, 0],
      ],
      18,
    )
    const hoop = (w: number, h: number, lean: number): XYZ[] =>
      Array.from({ length: 13 }, (_, i) => {
        const a = (i * Math.PI) / 12
        return [w * Math.cos(a), 0.44 + h * Math.sin(a) ** 0.7, -0.14 - lean * Math.sin(a)]
      })
    f.tube(hoop(0.18, 0.44, 0.09), 0.01, 6)
    f.tube(hoop(0.11, 0.32, 0.06), 0.007, 6)
    const arm = Array.from({ length: 15 }, (_, i): XYZ => {
      const a = (-0.62 + (i / 14) * 2.24) * Math.PI
      return [0.27 * Math.cos(a) * -1, 0.66, 0.06 - 0.27 * Math.sin(a)]
    })
    f.tube(arm, 0.01, 6)
    for (const s of [-1, 1]) {
      f.tube(
        [
          [s * 0.16, 0.44, 0.12],
          [s * 0.19, 0.2, 0.17],
          [s * 0.21, 0, 0.21],
        ],
        0.011,
        6,
      )
      f.tube(
        [
          [s * 0.15, 0.44, -0.13],
          [s * 0.18, 0.2, -0.18],
          [s * 0.2, 0, -0.23],
        ],
        0.011,
        6,
      )
      f.tube(
        [
          [s * 0.17, 0.44, 0.13],
          [s * 0.25, 0.55, 0.15],
          [s * 0.26, 0.66, 0.1],
        ],
        0.009,
        6,
      )
    }
  })
}

const lift = ([x, z]: P): XYZ => [x, 0, z]
function dioramaHall(f: Form) {
  const { top, band } = diorama
  const { west, shoulder, back: far, swell: bow } = hall
  // From the corner by the steps along the front, up the west side and round the back. Each
  // point keeps the way its wall looks, so that a curved wall shades without facets.
  type Station = { x: number; z: number; nx: number; nz: number; rib?: boolean }
  const n = 32,
    half = -west / 2,
    centre = shoulder - ((half * half + bow * bow) / (2 * bow) - bow)
  const arc = (i: number, front: boolean): Station => {
    const x = (west * i) / n,
      z = shoulder + swell(x)
    const long = Math.hypot(x + half, z - centre)
    const nz = (z - centre) / long
    return {
      x,
      z: front ? z : far - swell(x),
      nx: (x + half) / long,
      nz: front ? nz : -nz,
      // Ribs at the quarters: plate II-65 has the first of them at x -2.7.
      rib: i % (n / 4) === 0 && i > 0 && i < n,
    }
  }
  const sideWall = Array.from({ length: 9 }, (_, i): Station => ({
    x: west,
    z: shoulder + ((far - shoulder) * i) / 8,
    nx: -1,
    nz: 0,
    rib: i % 2 === 0 && i > 0 && i < 8,
  }))
  const walls = [
    Array.from({ length: n + 1 }, (_, i) => arc(i, true)),
    sideWall,
    Array.from({ length: n + 1 }, (_, i) => arc(n - i, false)),
  ]
  const out = (s: Station, by: number): P => [s.x + s.nx * by, s.z + s.nz * by]
  for (const wall of walls)
    for (let i = 1; i < wall.length; i++) {
      const [l, r] = [wall[i], wall[i - 1]]
      const [nl, nr] = [new Vector3(l.nx, 0, l.nz), new Vector3(r.nx, 0, r.nz)]
      const strip = (b: number, t: number, by: number, colour: number) => {
        const [a, c] = [out(l, by), out(r, by)]
        f.use('plaster', colour)
        f.tri([a[0], b, a[1]], [c[0], b, c[1]], [c[0], t, c[1]], [nl, nr, nr])
        f.tri([a[0], b, a[1]], [c[0], t, c[1]], [a[0], t, a[1]], [nl, nr, nl])
      }
      const ledge = (y: number, by: number, up: boolean) => {
        const [a, c, A, C] = [out(l, 0), out(r, 0), out(l, by), out(r, by)]
        const q: XYZ[] = [
          [A[0], y, A[1]],
          [C[0], y, C[1]],
          [c[0], y, c[1]],
          [a[0], y, a[1]],
        ]
        if (up) f.quad(q[0], q[1], q[2], q[3])
        else f.quad(q[3], q[2], q[1], q[0])
      }
      strip(0.5, top, 0, 0xc9c8c1)
      strip(0, 0.5, 0.05, 0xa9a69c)
      ledge(0.5, 0.05, true)
      strip(band - 0.13, band + 0.13, 0.06, 0xd3d2cb)
      ledge(band + 0.13, 0.06, true)
      ledge(band - 0.13, 0.06, false)
      strip(top - 0.26, top + 0.12, 0.06, 0xd3d2cb)
      ledge(top - 0.26, 0.06, false)
      f.use('plaster', 0xd3d2cb)
      ledge(top + 0.12, -0.3, true)
      // Flat roof, felted grey.
      f.use('stone', 0x8d877c)
      const [a, c] = [out(l, -0.3), out(r, -0.3)]
      f.tri([a[0], top, a[1]], [c[0], top, c[1]], [-half, top + 0.12, (shoulder + far) / 2])
      if (l.rib)
        f.at(...lift(out(l, 0.02)), (-Math.atan2(l.nx, l.nz) * 180) / Math.PI, () => {
          f.use('plaster', 0xd3d2cb)
          f.box(0, 0.5, 0, 0.2, top - 0.6, 0.07)
        })
    }
  // The roof as far as the wall of the cell.
  f.use('stone', 0x8d877c)
  f.tri([0, top, shoulder], [0, top, far], [-half, top + 0.12, (shoulder + far) / 2])
  // Posts where the straight side meets the arcs.
  f.use('plaster', 0xd3d2cb)
  for (const z of [shoulder, far]) f.box(west + 0.02, 0.5, z, 0.2, top - 0.38, 0.2)
  // Landing and steps in the corner, up to the hanging garden. The view
  // from the south-west shows five risers of plain cement between shrubs.
  f.use('stone', 0xc8c0b0)
  f.box(-0.51, 0, -1.11, 0.98, 1.1, 0.98, 0.012)
  for (let i = 0; i < 4; i++) f.box(-0.51, 0, -0.48 + 0.27 * i, 0.98, 0.955 - 0.145 * i, 0.29, 0.012)
}

export const hanging = { across: [1.35, 1.8, 2.3], y: cell.floor + 0.35, z: -0.55 }

// The curtains of the great window, apart from the walls so that the light bakes
// can let the day through them. Without that the rooms behind go black.
export function espritCurtains() {
  const f = new Form(113)
  const { width, sill, ceiling, room } = cell
  const [l, r] = [room, width - 0.26]
  // Curtains as plate II-65 shows them: drawn at the left, parted over the open
  // leaves, and the last one swept back to a tie so the room shows beside it.
  f.use('plaster', 0xfcfaf4)
  const lower: P = [sill + 0.01, 3.93]
  cloth(
    f,
    () => l + 0.03,
    () => 9.62,
    lower,
    -0.38,
    15,
  )
  const part = (y: number) => Math.min(1, Math.max(0, (3.93 - y) / 0.98))
  cloth(
    f,
    () => 9.63,
    (y) => 10.2 - 0.52 * part(y) ** 0.8,
    [2.96, 3.93],
    -0.37,
    6,
    0.03,
  )
  cloth(
    f,
    (y) => 10.24 + 0.56 * part(y) ** 0.8,
    (y) => 12.66 - 1.5 * Math.min(1, Math.max(0, (3.93 - y) / 1.96)) ** 1.3,
    lower,
    -0.36,
    14,
    0.05,
    (t) => 0.16 * t * t,
  )
  // Two narrow lengths above, drawn quite aside. The right one hangs aslant, as if caught
  // behind the cases on the gallery.
  const upper: P = [4.17, ceiling - 0.03]
  const fall = (y: number) => (ceiling - y) / (ceiling - 4.17)
  cloth(
    f,
    (y) => 12.42 - 0.2 * fall(y),
    (y) => r - 0.04 - 0.24 * fall(y),
    upper,
    -0.34,
    4,
    0.05,
  )
  cloth(
    f,
    () => l + 0.03,
    (y) => 8.05 + 0.1 * fall(y),
    upper,
    -0.34,
    3,
    0.04,
  )
  return f
}

export function espritNouveau() {
  const f = new Form(112)
  front(f)
  eastWall(f)
  loggiaRoom(f)
  livingRoom(f)
  dioramaHall(f)
  garden(f)
  const { width, depth, foot, top } = cell
  // Plain back wall and the upper part of the west wall.
  f.use('plaster', lime)
  f.at(0, 0, -depth, 180, () => f.slab(rect(-width, foot, 0, 7.65), 0, 0))
  f.at(0, 0, 0, 90, () => f.slab(rect(-depth, foot, -9.3, 7.65), 0, 0))
  f.box(width - 0.11, top - 0.02, -depth / 2, 0.22, 0.02, depth)
  f.quad(
    [width - 0.22, 7.6, -depth],
    [width - 0.22, 7.6, -0.1],
    [width - 0.22, top, -0.1],
    [width - 0.22, top, -depth],
  )
  f.quad([width - 0.2, 7.6, -0.28], [0.22, 7.6, -0.28], [0.22, top, -0.28], [width - 0.2, top, -0.28])
  // Plinth of the statue on the lawn. The figure by Lipchitz waits for its scan.
  f.use('stone', 0xcfc8ba)
  f.box(8.3, 0, 4.5, 1.05, 0.42, 1.05, 0.015)
  return f
}
