import * as T from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import { both } from './parts.ts'
import { cafe } from './plan.ts'

// The café La Pergola, left of the way into the toy village. Plan I of the
// official report gives the walls, A45675S and A45676S the west half and the
// heights. The east half repeats the west. See docs/places/toy-village.md.
// x runs east from the middle of the front, z south from its face.
const colour = {
  wood: 0xa8683a,
  slat: 0xdc9a55,
  dark: 0x66452e,
  plaster: 0xd8cfba,
  cream: 0xe3dabd,
  clay: 0xbf7a50,
  zinc: 0x8e8f8c,
  iron: 0x34332f,
  face: 0xa7abb2,
  side: 0xc98a52,
}
const { half, pier, hall, back } = cafe
const beam = (f: Form, x: number, y: number, z: number, w: number, h: number, d: number) =>
  f.box(x, y, z, w, h, d, 0.012)

// Smooth line through a few points of a written stroke.
const flow = (points: readonly (readonly number[])[], step = 0.035) => {
  const curve = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, 0)))
  const n = Math.max(2, Math.round(curve.getLength() / step))
  return { points: curve.getSpacedPoints(n), length: curve.getLength() }
}
// Strokes of the illuminated name, traced from A45675S.
const written = [
  [
    [0.26, 4.92],
    [0.41, 4.9],
    [0.51, 4.99],
    [0.56, 5.14],
    [0.6, 5.28],
    [0.64, 5.51],
    [0.63, 5.65],
  ],
  [
    [0.56, 5.63],
    [0.74, 5.66],
    [0.94, 5.65],
    [1.04, 5.57],
    [1.01, 5.43],
    [0.83, 5.31],
    [0.63, 5.26],
  ],
  [
    [0.77, 5.14],
    [0.95, 5.16],
    [1.14, 5.18],
    [1.26, 5.27],
    [1.19, 5.31],
    [1.06, 5.26],
    [1.02, 5.15],
    [1.09, 5.07],
    [1.25, 5.08],
    [1.38, 5.18],
    [1.46, 5.3],
  ],
  [
    [1.46, 5.3],
    [1.53, 5.37],
    [1.66, 5.34],
    [1.8, 5.34],
    [1.71, 5.25],
    [1.63, 5.14],
    [1.68, 5.06],
    [1.8, 5.07],
    [1.9, 5.17],
  ],
  [
    [2.21, 5.29],
    [2.06, 5.3],
    [1.91, 5.22],
    [1.91, 5.11],
    [2.03, 5.06],
    [2.19, 5.15],
    [2.25, 5.31],
    [2.18, 5.1],
    [2.1, 4.91],
    [1.98, 4.8],
    [1.78, 4.79],
    [1.58, 4.81],
  ],
  [
    [2.18, 5.1],
    [2.3, 5.19],
    [2.38, 5.25],
  ],
  [
    [2.56, 5.33],
    [2.41, 5.28],
    [2.37, 5.16],
    [2.45, 5.08],
    [2.58, 5.14],
    [2.63, 5.27],
    [2.56, 5.33],
    [2.67, 5.22],
  ],
  [
    [2.66, 5.18],
    [2.78, 5.29],
    [2.94, 5.48],
    [3.18, 5.62],
    [3.11, 5.66],
    [2.96, 5.57],
    [2.86, 5.34],
    [2.86, 5.14],
    [2.98, 5.08],
    [3.11, 5.19],
  ],
  [
    [3.43, 5.35],
    [3.22, 5.34],
    [3.08, 5.22],
    [3.09, 5.1],
    [3.24, 5.08],
    [3.39, 5.2],
    [3.44, 5.34],
    [3.4, 5.18],
    [3.52, 5.11],
  ],
]
const rules = [
  [
    [0.61, 4.93],
    [1.95, 4.95],
  ],
  [
    [2.23, 4.95],
    [3.62, 5.0],
  ],
]
// The first word is cut off by the edge of both plates. Same hand, inferred.
const article = [
  [
    [-0.8, 4.98],
    [-0.66, 4.93],
    [-0.55, 5.02],
    [-0.45, 5.3],
    [-0.36, 5.58],
    [-0.42, 5.68],
    [-0.52, 5.58],
    [-0.54, 5.3],
    [-0.6, 5.05],
    [-0.42, 4.95],
    [-0.22, 5.02],
  ],
  [
    [0.14, 5.3],
    [-0.04, 5.31],
    [-0.18, 5.2],
    [-0.16, 5.07],
    [-0.02, 5.05],
    [0.11, 5.17],
    [0.15, 5.31],
    [0.13, 5.14],
    [0.24, 5.08],
  ],
].map((line) => line.map(([x, y]) => [x - 0.95, y]))

function name(f: Form) {
  const stroke = (line: readonly (readonly number[])[], width: number) => {
    const { points, length } = flow(line)
    const [z, front] = [0, 0.09]
    const edge = points.map((p, i) => {
      const a = points[Math.max(0, i - 1)],
        b = points[Math.min(points.length - 1, i + 1)]
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1
      const [nx, ny] = [(-(b.y - a.y) / l) * width, ((b.x - a.x) / l) * width]
      return [p.x + nx, p.y + ny, p.x - nx, p.y - ny]
    })
    for (let i = 1; i < edge.length; i++) {
      const [a, b] = [edge[i - 1], edge[i]]
      f.use('plaster', colour.face)
      f.quad([a[2], a[3], front], [b[2], b[3], front], [b[0], b[1], front], [a[0], a[1], front])
      f.use('plaster', colour.side)
      f.quad([b[0], b[1], front], [b[0], b[1], z], [a[0], a[1], z], [a[0], a[1], front])
      f.quad([a[2], a[3], front], [a[2], a[3], z], [b[2], b[3], z], [b[2], b[3], front])
      f.quad([a[0], a[1], z], [b[0], b[1], z], [b[2], b[3], z], [a[2], a[3], z])
    }
    // Bare lamps, a hand apart.
    const n = Math.round(length / 0.1)
    f.use('tile', 0xdad9d2)
    for (let i = 0; i <= n; i++) {
      const p = points[Math.round((i / n) * (points.length - 1))]
      f.at(
        p.x,
        p.y,
        front,
        0,
        () => {
          f.lathe(
            0,
            0,
            [
              [0, 0.012],
              [0.012, 0.012],
              [0.03, 0.021],
              [0.046, 0.015],
              [0.053, 0],
            ],
            6,
          )
        },
        Math.PI / 2,
      )
    }
  }
  for (const line of [...article, ...written]) stroke(line, 0.045)
  for (const [from, to] of rules) {
    stroke([from, to], 0.033)
    stroke(
      [
        [-to[0], to[1]],
        [-from[0], from[1]],
      ],
      0.033,
    )
  }
  f.use('metal', colour.iron)
  for (const x of [-3.4, -2.3, -1.2, 0, 0.9, 1.75, 2.5, 3.4]) {
    f.bar([x, 4.1, -0.02], [x, 5.1, -0.02], 0.025)
    f.bar([x, 4.1, -0.9], [x, 5, -0.02], 0.018)
  }
  f.bar([-3.6, 5, -0.03], [3.6, 5, -0.03], 0.03)
}

// Moulded fruit and flowers heaped over a painted vase.
function urn(f: Form, x: number, y: number, z: number) {
  f.at(x, y, z, 0, () => {
    f.use('tile', 0x3b3d40)
    f.lathe(
      0,
      0,
      [
        [0, 0.3],
        [0.1, 0.32],
        [0.1, 0.32],
      ],
      24,
    )
    f.use('tile', colour.cream)
    f.lathe(
      0,
      0,
      [
        [0.1, 0.33],
        [0.2, 0.37],
        [0.36, 0.4],
        [0.5, 0.36],
        [0.6, 0.29],
        [0.66, 0.29],
        [0.7, 0.33],
      ],
      28,
    )
    f.use('tile', 0x3b3d40)
    for (const [h, r] of [
      [0.13, 0.348],
      [0.315, 0.399],
      [0.6, 0.296],
    ])
      f.lathe(
        0,
        0,
        [
          [h, r],
          [h + 0.018, r + 0.004],
        ],
        28,
      )
    const teeth = 28
    for (let i = 0; i < teeth; i++) {
      const p = (k: number, h: number): XYZ => {
        const a = (k * 2 * Math.PI) / teeth
        const r = 0.355 + (h - 0.15) * 0.28 + 0.004
        return [r * Math.sin(a), h, r * Math.cos(a)]
      }
      const up = i % 2
      f.bar(p(i, up ? 0.28 : 0.17), p(i + 1, up ? 0.17 : 0.28), 0.02, 0.008)
    }
    const piece = (bearing: number, h: number, r: number, lift: number, size: number, kind: number) => {
      const a = (bearing * Math.PI) / 180
      f.at(
        -r * Math.sin(a),
        h,
        r * Math.cos(a),
        bearing,
        () => {
          const s = size
          if (kind < 3) {
            // Open flower: a ring of petals, a hollow and a button.
            f.use('tile', kind ? colour.cream : 0xeee7d2, f.vary(0.06))
            f.lathe(
              0,
              0,
              [
                [-s * 0.5, s * 0.5],
                [0, s * 0.98],
                [s * 0.2, s * 0.92],
                [s * 0.3, s * 0.62],
                [s * 0.2, s * 0.36],
              ],
              10,
              0.12,
              5,
            )
            f.lathe(
              0,
              0,
              [
                [s * 0.15, s * 0.45],
                [s * 0.4, s * 0.4],
                [s * 0.46, s * 0.24],
                [s * 0.36, s * 0.14],
              ],
              8,
              0,
              0,
            )
            f.use('tile', kind === 1 ? colour.clay : 0xd9c77f)
            f.lathe(
              0,
              0,
              [
                [s * 0.3, s * 0.18],
                [s * 0.5, s * 0.13],
                [s * 0.55, 0],
              ],
              8,
            )
          } else if (kind < 6) {
            // Apple or orange with its dimple.
            f.use('tile', kind === 3 ? colour.clay : kind === 4 ? 0xe4d7ae : 0xd7a06f, f.vary(0.08))
            f.lathe(
              0,
              0,
              [
                [-s * 0.6, s * 0.7],
                [-s * 0.1, s],
                [s * 0.45, s * 0.86],
                [s * 0.78, s * 0.48],
                [s * 0.84, s * 0.2],
                [s * 0.74, 0],
              ],
              8,
            )
          } else if (kind === 6) {
            // Grapes.
            f.use('tile', 0xe6dcc0, f.vary(0.05))
            for (let i = 0; i < 9; i++) {
              const b = i * 2.4,
                q = s * 0.3 * Math.sqrt(i)
              f.lathe(
                q * Math.sin(b),
                q * Math.cos(b),
                [
                  [-0.02, 0.026],
                  [0.02 + (s - q) * 0.4, 0.034],
                  [0.05 + (s - q) * 0.4, 0],
                ],
                6,
              )
            }
          } else {
            // Laurel leaf, folded along its rib.
            f.use('tile', colour.clay, f.vary(0.12))
            for (const e of both) {
              const rib: XYZ[] = [
                [0, s * 0.1, -s],
                [0, s * 0.42, 0],
                [0, s * 0.2, s * 1.2],
              ]
              const rim: XYZ[] = [
                [0, s * 0.1, -s],
                [e * s * 0.6, s * 0.2, 0],
                [0, s * 0.2, s * 1.2],
              ]
              for (const [p, q, r3] of [
                [rib[0], rim[1], rib[1]],
                [rib[1], rim[1], rib[2]],
              ]) {
                if (e > 0) f.tri(r3, q, p)
                else f.tri(p, q, r3)
              }
            }
          }
        },
        ((90 - lift) * Math.PI) / 180,
      )
    }
    // Core, so that no gap opens between the pieces.
    f.use('tile', 0xc9b795)
    f.lathe(
      0,
      0,
      [
        [0.62, 0.3],
        [0.66, 0.5],
        [0.86, 0.53],
        [1.03, 0.4],
        [1.13, 0.2],
        [1.16, 0],
      ],
      16,
    )
    // Cream outnumbers clay by about three to one.
    const kinds = [0, 0, 1, 1, 2, 2, 3, 4, 4, 5, 6, 6, 7, 7]
    const golden = 137.5
    for (let i = 0; i < 260; i++) {
      const t = i / 260,
        lift = 90 - 98 * Math.sqrt(t)
      const l = (Math.max(lift, 0) * Math.PI) / 180
      piece(
        i * golden,
        0.7 + 0.45 * Math.sin(l) + (lift < 0 ? lift * 0.008 : 0) + 0.02 * f.random(),
        0.57 * Math.cos(l) * f.vary(0.05),
        Math.max(lift, -5),
        0.076 * f.vary(0.28),
        kinds[Math.floor(f.random() * kinds.length)],
      )
    }
    // Four swags hang over the corners of the pier.
    for (const corner of [45, 135, 225, 315])
      for (let i = 0; i < 56; i++) {
        const t = i / 56
        piece(
          corner + (f.random() - 0.5) * 58 * (1 - 0.45 * t),
          0.74 - 0.72 * t,
          0.5 + 0.1 * Math.sin(t * 3) + 0.03 * f.random(),
          4 - 20 * t,
          0.08 * f.vary(0.28),
          kinds[Math.floor(f.random() * kinds.length)],
        )
      }
  })
}

// Valance of heavy cloth with a scalloped, fringed edge. Faces -z.
function valance(f: Form, from: number, to: number, top: number, z: number) {
  const n = Math.max(2, Math.round((to - from) / 0.24)),
    w = (to - from) / n
  const line: number[][] = [
    [from, top],
    [to, top],
  ]
  for (let i = n; i > 0; i--)
    for (let k = 0; k < 6; k++)
      line.push([from + w * (i - k / 6), top - 0.16 - 0.07 * Math.sin((k / 6) * Math.PI)])
  line.push([from, top - 0.16])
  f.use('plaster', 0xa86d3c)
  f.slab(line, z, 0.012, [], true)
}

// A sash of small panes in a wooden frame, in the x,y plane.
function sash(
  f: Form,
  l: number,
  r: number,
  b: number,
  t: number,
  z: number,
  cols: number,
  rows: number,
) {
  f.use('plaster', colour.wood)
  for (const y of [b, t - 0.05]) f.box((l + r) / 2, y, z, r - l, 0.05, 0.05)
  for (const x of [l + 0.025, r - 0.025]) f.box(x, b, z, 0.05, t - b, 0.05)
  f.use('plaster', 0xc9c6ba)
  for (let i = 1; i < cols; i++) f.box(l + ((r - l) * i) / cols, b + 0.05, z, 0.022, t - b - 0.1, 0.03)
  for (let i = 1; i < rows; i++)
    f.box((l + r) / 2, b + ((t - b) * i) / rows, z, r - l - 0.1, 0.022, 0.03)
  f.use('pane', 0x5d6a6c)
  f.quad([l, b, z], [r, b, z], [r, t, z], [l, t, z])
}

function terrace(f: Form) {
  // Paved floor, one low step above the street, with a stone edge.
  f.use('plaster', 0x9c988e)
  f.box(-0.95, 0, (hall.rear - 1.75) / 2, 2 * half + 2, 0.09, hall.rear + 1.75)
  for (let x = -half - 1.95; x < half - 0.6; x += 1.0727) {
    f.use('stone', 0x9d998f, f.vary(0.07))
    f.box(x + 0.536, 0, -1.89, 1.073, 0.1, 0.3)
  }
  for (const e of both) {
    const x = e * (half - pier.w / 2)
    // Rough-cast piers. Those at the front rise through the slats.
    f.use('stone', colour.plaster)
    f.box(x, 0, pier.d / 2, pier.w, 5.18, pier.d, 0.02)
    f.box(x, 0, hall.rear + pier.d / 2, pier.w, 3.8, pier.d, 0.02)
    f.use('stone', colour.cream)
    f.box(x, 5.18, pier.d / 2, pier.w + 0.02, 0.03, pier.d + 0.02)
    urn(f, x, 5.21, pier.d / 2)

    // Counter beside the pier, a trellis let into its face.
    const inner = half - pier.w,
      end = inner - 1.45
    const mid = (e * (inner + end)) / 2
    f.use('stone', colour.plaster)
    f.box(mid, 0, 0.24, 1.45, 0.88, 0.44, 0.012)
    f.use('stone', 0x8f8d88)
    f.box(mid - e * 0.1, 0.88, 0.24, 1.7, 0.05, 0.66, 0.01)
    f.use('plaster', colour.wood)
    const [l, r, b, t] = [mid - 0.52, mid + 0.52, 0.1, 0.76]
    for (let i = 0; i <= 5; i++) f.box(l + ((r - l) * i) / 5, b, 0.01, 0.026, t - b, 0.03)
    for (let i = 0; i <= 3; i++) f.box(mid, b + ((t - b - 0.026) * i) / 3, 0.008, r - l, 0.026, 0.026)

    // Post on the counter, and the sash that hangs between it and the pier.
    f.use('plaster', colour.wood)
    beam(f, e * (end + 0.16), 0.93, 0.24, 0.15, 2.4, 0.15)
    const s = [e * (end + 0.24), e * inner].sort((a, b) => a - b)
    sash(f, s[0], s[1], 1.95, 3.26, 0.08, 3, 3)

    // Side of the terrace: a low wall, posts, rails and small panes.
    const side = e * (half - 0.2)
    f.use('stone', colour.plaster)
    f.box(side, 0, (pier.d + hall.wall) / 2, 0.4, 0.88, hall.wall - pier.d, 0.012)
    f.use('stone', 0x8f8d88)
    f.box(side, 0.88, (pier.d + hall.wall) / 2, 0.6, 0.05, hall.wall - pier.d + 0.06, 0.01)
    f.use('plaster', colour.wood)
    const span = hall.rear - pier.d
    for (const z of [2.05, 3.1, hall.wall - 0.09]) beam(f, side, 0.93, z, 0.17, 2.4, 0.17)
    f.box(side, 1.92, (pier.d + hall.wall) / 2, 0.1, 0.1, hall.wall - pier.d)
    f.box(side, 2.72, pier.d + span / 2, 0.12, 0.2, span)
    f.box(side, 3.3, pier.d + span / 2, 0.2, 0.45, span)
    f.use('plaster', colour.dark)
    for (let z = pier.d + 0.35; z < hall.rear - 0.1; z += 0.42) f.box(side, 2.92, z, 0.03, 0.4, 0.03)
    f.at(side, 0, 0, 90, () => valance(f, pier.d, hall.rear, 2.72, -0.09))
    // Little bell lamps hang in the upper lights.
    f.use('metal', 0x3a322c)
    for (const [z, y] of [
      [1.2, 2.86],
      [1.62, 2.83],
      [1.84, 2.72],
      [2.35, 2.86],
      [2.78, 2.84],
    ]) {
      f.lathe(
        side - e * 0.16,
        z,
        [
          [y, 0.075],
          [y + 0.03, 0.055],
          [y + 0.12, 0.045],
          [y + 0.16, 0.012],
          [y + 0.45, 0.006],
        ],
        10,
      )
    }
  }

  // Lintel between the piers, plaster band and flat roof.
  f.use('plaster', colour.wood)
  beam(f, 0, 3.3, 0.3, 2 * half + 0.5, 0.45, 0.3)
  valance(f, -half + pier.w, half - pier.w, 3.32, 0.1)
  f.use('stone', 0x9d9a92)
  f.box(0, 3.75, 0.32, 2 * (half - pier.w), 0.36, 0.2)
  f.use('plaster', 0x8b7c6a)
  f.box(0, 3.78, (hall.rear + 0.4) / 2 + 0.2, 2 * half - 0.05, 0.14, hall.rear - 0.4)
  f.use('plaster', colour.dark)
  for (let x = -half + 0.7; x < half; x += 1.24)
    f.box(x, 3.6, (hall.rear + 0.45) / 2, 0.12, 0.18, hall.rear - 0.45)

  // The pergola: beams out from the piers, a doubled plate, and the slats.
  f.use('plaster', colour.wood)
  for (const e of both)
    for (const z of [0, hall.rear]) {
      const x = e * (half - pier.w / 2)
      if (z) continue
      // The end of the bracket is cut to a curve.
      f.at(x, 0, 0, 90, () => {
        const nose = Array.from({ length: 7 }, (_, i) => {
          const a = (i / 6) * (Math.PI / 2)
          return [-0.72 - 0.2 * Math.sin(a), 3.4 + 0.26 * (1 - Math.cos(a))]
        })
        f.use('plaster', colour.slat)
        f.slab([[0.3, 3.4], ...nose, [-0.92, 3.74], [0.3, 3.74]], -0.12, 0.24, [], true)
      })
    }
  f.use('plaster', colour.wood)
  f.box(0, 3.74, -0.65, 2 * half + 0.3, 0.17, 0.16, 0.01)
  f.box(0, 3.92, -0.67, 2 * half + 0.44, 0.2, 0.12, 0.01)
  f.use('metal', 0x8b8579)
  for (let x = -half; x <= half; x += 0.78)
    f.at(
      x,
      3.82,
      -0.73,
      180,
      () =>
        f.lathe(
          0,
          0,
          [
            [0, 0.022],
            [0.012, 0.018],
            [0.018, 0],
          ],
          8,
        ),
      Math.PI / 2,
    )
  const pitch = 0.383,
    n = Math.floor((half + 0.45) / pitch)
  for (let i = -n; i <= n; i++) {
    const x = i * pitch
    if (Math.abs(x) > half - pier.w - 0.05) {
      // Cut short at the piers.
      f.use('plaster', colour.slat, f.vary(0.1))
      f.box(x, 4.12, -0.48, 0.06, 0.09, 0.94, 0.006)
      continue
    }
    f.use('plaster', colour.slat, f.vary(0.1))
    f.box(x, 4.12 + 0.004 * f.random(), 0.78, 0.06, 0.09, 3.46 * f.vary(0.004), 0.006)
  }
  f.use('plaster', colour.wood)
  f.box(0, 3.92, 2.3, 2 * half + 0.44, 0.2, 0.12, 0.01)
  f.at(0, 0, 0.8, 180, () => name(f))
}

// Kitchen and rooms behind. Walls and doors from the plan, their look inferred.
function rooms(f: Form) {
  const wall = (x: number, X: number, z: number, Z: number, top = 3.8) =>
    f.box((x + X) / 2, 0, (z + Z) / 2, X - x, top, Z - z)
  f.use('stone', colour.plaster)
  const recess = 1.95,
    face = hall.rear + 0.12
  for (const e of both) {
    const s = (a: number, b: number) => [e * a, e * b].sort((p, q) => p - q) as [number, number]
    wall(...s(half - pier.w - 0.35, half - pier.w + 0.01), face - 0.1, face + 0.1)
    wall(...s(recess, recess + 0.42), face - 0.1, face + 0.1)
    wall(...s(recess - 0.02, recess + 0.16), face + 0.1, face + 0.86)
    // Side walls, two doors in each.
    const x = s(half - 0.18, half)
    let z = hall.rear + pier.d
    for (const [a, b] of [
      [z + 0.05, z + 0.95],
      [z + 2.3, z + 3.1],
    ]) {
      wall(...x, z, a)
      f.box((x[0] + x[1]) / 2, 2.15, (a + b) / 2, 0.18, 1.65, b - a)
      z = b
    }
    wall(...x, z, back)
    // Boarded doors.
    f.use('plaster', colour.wood)
    const y = hall.rear + pier.d
    for (const [a, b] of [
      [y + 0.05, y + 0.95],
      [y + 2.3, y + 3.1],
    ]) {
      f.box(e * (half - 0.1), 0.02, (a + b) / 2, 0.05, 2.11, b - a - 0.02)
      f.use('metal', colour.iron)
      f.box(e * (half - 0.04), 1, b - 0.12, 0.07, 0.03, 0.09)
      f.use('plaster', colour.dark)
      for (const h of [0.02, 1.02, 2.03])
        f.box(e * (half - 0.065), h, (a + b) / 2, 0.03, 0.1, b - a - 0.04)
      f.use('plaster', colour.wood)
    }
    const d = s(recess + 0.42, half - pier.w - 0.35)
    f.box((d[0] + d[1]) / 2, 0.02, face, d[1] - d[0], 2.1, 0.05)
    f.use('stone', colour.plaster)
    f.box((d[0] + d[1]) / 2, 2.12, face, d[1] - d[0], 1.68, 0.2)
  }
  wall(-recess, recess, face + 0.7, face + 0.86)
  wall(-half, half, back - 0.16, back)
  f.use('zinc', colour.zinc)
  f.box(0, 3.8, (hall.rear + back) / 2 + 0.1, 2 * half + 0.24, 0.07, back - hall.rear + 0.1)
  // Bar in the recess, bottles on the shelves behind it.
  f.use('plaster', colour.wood)
  f.box(0, 0, face - 0.06, 2 * recess - 0.1, 1.02, 0.42, 0.01)
  f.use('zinc', 0xaeb0ad)
  f.box(0, 1.02, face - 0.08, 2 * recess, 0.04, 0.54, 0.01)
  for (const y of [1.45, 1.9, 2.35]) {
    f.use('plaster', colour.dark)
    f.box(0, y, face + 0.6, 2 * recess - 0.2, 0.03, 0.2)
    for (let x = -recess + 0.22; x < recess - 0.2; x += 0.1 + 0.07 * f.random()) {
      f.use('tile', [0x2f4a35, 0x5b3a24, 0xa9b3a0, 0x7c2f28][Math.floor(f.random() * 4)])
      const h = 0.24 * f.vary(0.18)
      f.lathe(
        x,
        face + 0.6,
        [
          [y + 0.03, 0.036],
          [y + 0.03 + h * 0.6, 0.036],
          [y + 0.03 + h * 0.75, 0.013],
          [y + 0.03 + h, 0.014],
          [y + 0.03 + h, 0],
        ],
        8,
      )
    }
  }
}

// Roof over the pavement as far as the village wall.
function canopy(f: Form) {
  const [w, e] = [cafe.canopy, -half]
  const [n, s] = [-0.35, 10.3]
  const outer = cafe.posts[0][0]
  f.use('plaster', colour.wood)
  for (const [x, z] of cafe.posts) beam(f, x, 0, z, 0.2, 2.56, 0.2)
  f.box(outer, 2.55, (n + s) / 2, 0.14, 0.24, s - n - 0.1, 0.01)
  for (const z of [0, 2.5, 5.1, 7.4, 9.7])
    f.box((w + e) / 2 + 0.1, 2.55, z, e - w - 0.3, 0.24, 0.12, 0.01)
  f.use('plaster', colour.dark)
  for (let x = e - 0.5; x > w; x -= 0.62) f.box(x, 2.79, (n + s) / 2, 0.06, 0.05, s - n)
  // Tarred felt, a little uneven at the lip.
  f.use('zinc', 0x6b6a67)
  const m = 24
  for (let i = 0; i < m; i++) {
    const at = (k: number, x: number, up: number): XYZ => [
      x,
      (x === e ? 2.86 : 2.84) + up + (x === e ? 0 : 0.018 * Math.sin(k * 2.7)),
      n + ((s - n) * k) / m,
    ]
    f.quad(at(i, w, 0.03), at(i + 1, w, 0.03), at(i + 1, e, 0.03), at(i, e, 0.03))
    f.quad(at(i, e, 0), at(i + 1, e, 0), at(i + 1, w, 0), at(i, w, 0))
    f.quad(at(i, w, 0), at(i + 1, w, 0), at(i + 1, w, 0.03), at(i, w, 0.03))
  }
  f.quad([w, 2.84, n], [w, 2.87, n], [e, 2.89, n], [e, 2.86, n])
  // Lamp hooks under the front beam.
  f.use('metal', colour.iron)
  for (let x = e - 0.35; x > w + 0.2; x -= 0.44) {
    f.bar([x, 2.56, 0], [x, 2.47, 0], 0.012)
    f.bar([x, 2.47, 0], [x + 0.04, 2.47, 0], 0.012)
  }
}

// Old iron railing on its kerb, in front of the village wall.
function railing(f: Form) {
  const { x, from, to } = cafe.railing
  f.use('stone', 0x9b978d)
  f.box(x, 0, (from + to) / 2, 0.34, 0.24, to - from, 0.015)
  f.box(x + 0.05, 0, from - 0.62, 0.5, 1.46, 1.2, 0.015)
  f.use('metal', colour.iron)
  for (const y of [0.42, 1.16]) f.box(x, y, (from + to) / 2, 0.035, 0.035, to - from)
  const n = Math.round((to - from) / 0.15)
  for (let i = 0; i <= n; i++) {
    const z = from + ((to - from) * i) / n
    const tall = i % 2 === 0
    const y = tall ? 1.5 : 1.26
    f.bar([x, 0.24, z], [x, y, z], 0.02)
    f.lathe(
      x,
      z,
      [
        [y - 0.02, 0.012],
        [y + 0.02, 0.026],
        [y + 0.12, 0],
      ],
      6,
    )
    if (!tall) continue
    // Two curls spring from every tall bar.
    for (const e of both) {
      const curl: XYZ[] = Array.from({ length: 10 }, (_, k) => {
        const a = (k / 9) * 4.4,
          r = 0.052 * (1 - 0.6 * (k / 9))
        return [x, 1.27 + r * Math.sin(a), z + e * (0.066 - r * Math.cos(a))]
      })
      f.tube(curl, 0.007, 4)
    }
  }
}

// Marble tables and folding chairs. The plates show only shadow here.
function seats(f: Form) {
  for (const [x, z, turn] of cafe.tables)
    f.at(x, 0, z, turn, () => {
      f.use('stone', 0xd9d5ca)
      f.lathe(
        0,
        0,
        [
          [0.7, 0],
          [0.7, 0.3],
          [0.715, 0.31],
          [0.73, 0.3],
          [0.73, 0],
        ],
        24,
      )
      f.use('metal', colour.iron)
      f.lathe(
        0,
        0,
        [
          [0.02, 0.05],
          [0.12, 0.025],
          [0.5, 0.02],
          [0.7, 0.06],
        ],
        10,
      )
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * Math.PI) / 3
        f.tube(
          [
            [0, 0.14, 0],
            [0.13 * Math.sin(a), 0.1, 0.13 * Math.cos(a)],
            [0.24 * Math.sin(a), 0.01, 0.24 * Math.cos(a)],
          ],
          0.014,
          5,
        )
      }
      for (const e of both)
        f.at(0.04 * e, 0, 0.56 * e, e > 0 ? 6 : 171, () => {
          f.use('metal', colour.iron)
          for (const k of both) {
            f.bar([k * 0.19, 0, -0.17], [k * 0.19, 0.86, 0.23], 0.016)
            f.bar([k * 0.17, 0, 0.2], [k * 0.17, 0.45, -0.18], 0.016)
          }
          f.use('plaster', 0x6f7f63)
          for (let i = 0; i < 6; i++) f.box(0, 0.445, -0.17 + i * 0.066, 0.4, 0.018, 0.05)
          for (const [y, z] of [
            [0.62, 0.105],
            [0.72, 0.15],
            [0.82, 0.196],
          ])
            f.box(0, y, z, 0.4, 0.06, 0.016)
        })
    })
}

export function pergola(f: Form) {
  terrace(f)
  rooms(f)
  canopy(f)
  railing(f)
  seats(f)
}
