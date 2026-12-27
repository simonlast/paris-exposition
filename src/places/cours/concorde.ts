import * as T from 'three'
import { Form } from './form.ts'
import { gateEntrance, gateGrowth, gateMast, gateRing } from './plan.ts'

// Porte de la Concorde, Pierre Patout. Fitted to A47212S, taken in October
// from the Place de la Concorde. x runs right across that view, +z comes
// towards it and the ring is centred on the origin. Ten square piers turn
// with the ring. The rear inner pair rests on a loose fit of a few pixels.
const wall = 0xebe8df,
  bright = 0xf2f0e9,
  shade = 0xcac3b4
const top = 14.2

function pier(f: Form, x: number, z: number, bearing: number) {
  const s = gateRing.side
  f.at(x, 0, z, bearing, () => {
    f.use('stone', shade)
    f.box(0, 0, 0, s + 0.1, 0.16, s + 0.1, 0.015)
    f.use('plaster', wall, f.vary(0.015))
    f.box(0, 0.16, 0, s, top - 0.16, s, 0.025)
    // One course of dentils lies almost flush below the plain parapet.
    f.use('plaster', shade)
    for (let k = 0; k < 4; k++)
      f.at(0, 0, 0, k * 90, () => {
        f.box(0, top - 0.55, s / 2, s, 0.025, 0.035)
        f.box(0, top - 0.42, s / 2, s, 0.02, 0.03)
        f.use('plaster', 0x6f685a)
        f.box(0, top - 0.525, s / 2, s, 0.105, 0.012)
        f.use('plaster', shade)
        for (let i = 0; i < 24; i++) f.box(((i - 11.5) * s) / 24.4, top - 0.52, s / 2, 0.055, 0.1, 0.05)
      })
    // Open lantern of short balusters, with beaded corner stacks.
    f.use('plaster', 0x5b564c)
    f.box(0, top, 0, s - 0.72, 0.5, s - 0.72)
    f.use('plaster', bright)
    f.box(0, top, 0, s - 0.1, 0.07, s - 0.1, 0.01)
    f.use('plaster', 0xb5ab97)
    f.box(0, top + 0.42, 0, s - 0.42, 0.1, s - 0.42)
    for (let k = 0; k < 4; k++)
      f.at(0, 0, 0, k * 90, () => {
        const z0 = s / 2 - 0.26
        for (let i = 0; i < 7; i++) {
          f.use('plaster', bright)
          f.box((i - 3) * 0.235, top + 0.07, z0, 0.085, 0.37, 0.16, 0.012)
        }
        // Four stacked rings carry the dish at every corner.
        const beads: number[][] = []
        for (let j = 0; j < 4; j++) {
          const y = top + 0.07 + j * 0.11
          beads.push([y, 0.14], [y + 0.025, 0.2], [y + 0.05, 0.215], [y + 0.08, 0.2], [y + 0.108, 0.14])
        }
        f.use('plaster', 0xd8cfbc)
        f.lathe(s / 2 - 0.29, s / 2 - 0.29, beads, 14)
      })
    // Shallow dish, wider than the pier and lipped like a lamp shade.
    // It bellies down over the balusters and hides their heads.
    // A47212S: a third as bright as the wall under it, and browner.
    f.use('plaster', 0x857a67)
    f.lathe(
      0,
      0,
      [
        [top + 0.4, 0.9],
        [top + 0.43, 1.16],
        [top + 0.48, 1.36],
        [top + 0.57, 1.53],
        [top + 0.68, 1.62],
        [top + 0.71, 1.6],
      ],
      48,
    )
    // Seen from the air the dish is pale and hollow, with a few dark things
    // lying in it. They are taken as lamps for the lit crown.
    f.use('plaster', wall, f.vary(0.04))
    f.lathe(
      0,
      0,
      [
        [top + 0.71, 1.6],
        [top + 0.715, 1.56],
        [top + 0.67, 1.48],
        [top + 0.6, 1.0],
        [top + 0.575, 0.45],
        [top + 0.57, 0],
      ],
      48,
    )
    f.use('plaster', 0xa39b8a)
    f.lathe(
      0,
      0,
      [
        [top + 0.581, 0.52],
        [top + 0.583, 0.3],
        [top + 0.582, 0],
      ],
      18,
      0.16,
      5,
    )
    f.use('metal', 0x3d3b37)
    const turn = f.random() * 360
    for (const [d, r, w] of [
      [0, 0.24, 0.34],
      [150, 0.3, 0.26],
      [205 + 40 * f.random(), 0.92, 0.24],
    ])
      f.at(0, 0, 0, turn + d, () => {
        f.box(0, top + 0.56, r, w, 0.2, w * 0.72, 0.02)
        f.box(0, top + 0.74, r, w * 0.7, 0.05, w * 0.5, 0.012)
      })
    f.use('plaster', 0x6d675b)
    f.lathe(
      0,
      0,
      [
        [top + 0.41, 0],
        [top + 0.41, 0.92],
      ]
        .map(([y, r]) => [y, r])
        .reverse(),
      32,
    )
  })
}
// Straight faceted tub on a broad round foot, with a ragged tuft in it.
function planter(f: Form, x: number, z: number) {
  f.use('stone', bright)
  const drum = (y0: number, y1: number, r: number, n: number) =>
    f.lathe(
      x,
      z,
      [
        [y0, r],
        [y1 - 0.02, r],
        [y1, r - 0.02],
        [y1, 0],
      ],
      n,
    )
  drum(0, 0.34, 0.7, 16)
  drum(0.34, 1.04, 0.37, 12)
  for (const [dx, dz, r, y] of [
    [0, 0, 0.36, 1.22],
    [0.2, 0.1, 0.24, 1.34],
    [-0.17, 0.12, 0.26, 1.3],
    [0.02, -0.2, 0.25, 1.36],
  ])
    f.ball(x + dx, y, z + dz, r, 420, [0x5f6b3a, 0x75804a, 0x8a6a3a, 0x4d5a30], 0.085, 0.85)
}
function standard(f: Form, x: number, z: number) {
  f.use('wood', 0x6a5a44)
  f.box(x, 0, z, 0.62, 0.55, 0.62, 0.02)
  f.lathe(
    x,
    z,
    [
      [0.5, 0.035],
      [1.75, 0.028],
    ],
    8,
  )
  f.ball(x, 2.1, z, 0.44, 1500, [0x47552c, 0x586738, 0x38452a], 0.055)
}
// Ticket booth of painted board, standing on its corner. The 2000 px scan of
// A47212S shows three bands of grey-green, darkest below, a round notice, two
// pasted strips, and steps that climb to a flat top.
function kiosk(f: Form, x: number, z: number, bearing: number, side: number) {
  const w = 1.1
  f.at(x, 0, z, bearing, () => {
    for (const [y0, y1, inset, colour] of [
      [0, 0.68, 0, 0x74776a],
      [0.68, 1.24, 0.006, 0x9da08f],
      [1.24, 1.72, 0, 0xaaac9b],
      [1.72, 1.86, 0.12, 0xb3b4a4],
      [1.86, 1.98, 0.26, 0xb3b4a4],
      [1.98, 2.13, 0.4, 0xb9baa9],
    ]) {
      if (y0 > 1.3) {
        f.use('plaster', colour, f.vary(0.02))
        f.box(0, y0, 0, w - inset, y1 - y0, w - inset, 0.008)
        continue
      }
      // The two lower bands are upright boards on a dark core. The plate shows the bands and
      // their colours; that the boards have joints is inferred.
      f.use('plaster', 0x3a3c33)
      f.box(0, y0, 0, w - 0.03, y1 - y0, w - 0.03)
      const [n, wide] = [6, (w - inset) / 6]
      for (let k = 0; k < 4; k++)
        f.at(0, 0, 0, k * 90, () => {
          for (let i = 0; i < n; i++) {
            f.use('plaster', colour, f.vary(0.035))
            const long = i ? wide - 0.004 : wide - 0.024
            f.box(
              (i - (n - 1) / 2) * wide + (i ? 0 : 0.01),
              y0,
              w / 2 - 0.01 - inset / 2,
              long,
              y1 - y0 - 0.004,
              0.02,
              0.003,
            )
          }
        })
    }
    f.use('plaster', 0xe8e6dc)
    {
      const disc: number[][] = []
      for (let k = 0; k < 20; k++)
        disc.push([0.12 * Math.cos((k * Math.PI) / 10), 1.47 + 0.12 * Math.sin((k * Math.PI) / 10)])
      f.slab(disc, w / 2, 0.006)
      f.use('metal', 0x55606c)
      for (const [y, l] of [
        [1.51, 0.13],
        [1.465, 0.17],
        [1.42, 0.12],
      ])
        f.box(0, y, w / 2 + 0.007, l, 0.02, 0.003)
      f.use('plaster', 0xe3d9cf)
      f.slab(
        [
          [0.08, 1.06],
          [0.4, 1.13],
          [0.39, 1.21],
          [0.07, 1.14],
        ],
        w / 2,
        0.006,
      )
    }
    // The hatch is on the side turned to the middle, with a shelf under it.
    f.at(0, 0, 0, -90 * side, () => {
      f.use('glass', 0x1b2022)
      f.box(0.05, 0.78, w / 2 - 0.004, 0.44, 0.36, 0.012)
      f.use('wood', 0x6a6c5e)
      for (const s of [-1, 1]) f.box(0.05 + s * 0.24, 0.74, w / 2 + 0.01, 0.04, 0.44, 0.03)
      f.box(0.05, 1.14, w / 2 + 0.01, 0.52, 0.04, 0.03)
      f.box(0.05, 0.7, w / 2 + 0.08, 0.62, 0.035, 0.18)
    })
  })
}
// Ticket entrance on either side of the ring, in true metres. Measured on the
// 2000 px scans of A47212S and A47214S: five pillars level with the ring, dark gates between them, and in front of each pillar a row of low
// round-topped posts joined by a rail. The nearest post of a row has a splayed
// foot, the others a low kerb. The plan draws five or six posts to a row.
function entrance(f: Form, side: number) {
  const { left, right, pitch, count, wide, deep, tall, posts } = gateEntrance
  const { first } = side < 0 ? left : right
  for (let i = 0; i < count; i++) {
    const x = side * (first + i * pitch)
    f.use('plaster', wall, f.vary(0.025))
    f.box(x, 0, -deep / 2, wide, tall, deep, 0.012)
    // The plates show a dark line across every pillar and a short one below it
    // on the two nearest the ring. The words cannot be read, so the boards are bare.
    f.use('wood', 0x3a342d)
    f.box(x, 2.23, 0.006, 0.98, 0.13, 0.014)
    if (i < 2) f.box(x, 2.09, 0.006, 0.42, 0.055, 0.014)
    if (i < count - 1) leaves(f, x + (side * pitch) / 2, pitch - wide)
    for (const [k, z] of posts.entries()) {
      f.use('plaster', wall, f.vary(0.03))
      post(f, x, z, k === posts.length - 1)
      if (!k) continue
      f.use('metal', 0x3c3a35)
      f.box(x, 0.62, (z + posts[k - 1]) / 2, 0.05, 0.05, z - posts[k - 1] - 0.4)
    }
  }
  if (side > 0) return
  // Low rail that closes the way between the ring and the first row, seen on the left only.
  f.use('metal', 0x3f3d38)
  const [a, b] = [13.2, first - 0.34]
  for (const y of [0.08, 0.57]) f.box(-(a + b) / 2, y, 8.7, b - a, 0.035, 0.035)
  for (let k = 0; k <= 22; k++) f.box(-a - ((b - a) * k) / 22, 0, 8.7, 0.02, 0.6, 0.02)
}
// Pair of boarded gate leaves between two pillars.
function leaves(f: Form, x: number, w: number) {
  for (const s of [-1, 1]) {
    f.use('wood', 0x474a40, f.vary(0.05))
    const n = 5,
      b = (w / 2 - 0.01) / n
    for (let k = 0; k < n; k++)
      f.box(x + s * (0.005 + (k + 0.5) * b), 0.06, -0.06, b - 0.006, 1.83, 0.035)
    f.use('wood', 0x3b3e35)
    for (const y of [0.22, 1.62]) f.box(x + (s * w) / 4, y, -0.025, w / 2 - 0.02, 0.1, 0.035)
  }
}
// Low post with a gently rounded head. Its foot can curve out to a kerb.
function post(f: Form, x: number, z: number, splayed: boolean) {
  const w = 0.65,
    h = 1.3,
    d = 0.46
  const outline: number[][] = []
  const flare = (t: number) => (splayed ? 0.13 * (1 - t) ** 2.4 : 0)
  for (let k = 0; k <= 8; k++) outline.push([w / 2 + flare(k / 8), (0.62 * k) / 8])
  for (let k = 0; k <= 10; k++) {
    const a = (Math.PI * k) / 10
    outline.push([(w / 2) * Math.cos(a), h + 0.1 * Math.sin(a)])
  }
  for (let k = 8; k >= 0; k--) outline.push([-w / 2 - flare(k / 8), (0.62 * k) / 8])
  f.at(x, 0, z, 0, () => f.slab(outline, -d / 2, d, [], true))
  if (!splayed) f.box(x, 0, z, w + 0.12, 0.19, d + 0.12, 0.012)
}
// Leaves carved in the upper corner of the block, read off report plate XXIII:
// where each begins, bends and ends across and down from the corner, and half
// its width, in centimetres. The plate shows where they lie, and little of their
// edges, so the notches are inferred.
const fronds: [number, number, number, number, number, number, number][] = [
  [10, 60, 12, 34, 34, 14, 7],
  [30, 12, 38, 24, 58, 26, 8],
  [50, 14, 42, 32, 28, 48, 7],
  [50, 18, 66, 22, 86, 34, 8],
  [54, 44, 42, 54, 26, 60, 6],
  [8, 74, 24, 66, 46, 62, 6],
  [44, 62, 56, 54, 72, 56, 6],
  [6, 34, 10, 22, 22, 8, 6],
  [6, 84, 18, 80, 40, 88, 6],
  [62, 8, 78, 8, 96, 18, 7],
  [70, 52, 84, 40, 104, 42, 7],
  [90, 24, 106, 24, 124, 12, 8],
  [96, 34, 112, 34, 126, 44, 6],
  [112, 10, 128, 4, 146, 10, 6],
  [124, 28, 138, 16, 158, 18, 7],
  [108, 54, 122, 48, 136, 52, 5],
  [134, 36, 148, 30, 160, 34, 5],
  [150, 10, 166, 6, 186, 8, 5],
  [162, 24, 172, 16, 184, 16, 4],
  [84, 64, 94, 56, 108, 60, 5],
  [18, 98, 12, 90, 5, 96, 4],
]
// Corner of the block with those leaves and, below them, lines of small letters
// that the plate is too coarse to read. They are worn ridges, not words.
function relief(f: Form, x: number, y: number, z: number) {
  const [w, drop] = [2.06, 1.6]
  const inside = (u: number, v: number) => u > 0.03 && v > 0.03 && u / w + v / drop < 0.97
  f.use('plaster', bright)
  f.slab(
    [
      [x, y],
      [x, y - drop],
      [x + 0.05, y - drop],
      [x + w, y - 0.04],
      [x + w, y],
    ],
    z,
    0.012,
  )
  // The field lies a little back from the face, behind a lip along the slope.
  f.use('plaster', bright)
  f.slab(
    [
      [x, y - drop - 0.03],
      [x, y - drop + 0.03],
      [x + w - 0.1, y - 0.045],
      [x + w - 0.02, y - 0.045],
    ],
    z,
    0.034,
  )
  // Smaller leaves fill the ground between the ones the plate shows.
  const filling = Array.from({ length: 84 }, (): (typeof fronds)[number] => {
    const u = 6 + 178 * f.random(),
      v = 6 + 74 * f.random() * (1 - u / 260),
      turn = Math.atan2(v - 74, u + 20) + 0.9 * (f.random() - 0.5),
      l = 20 + 16 * f.random(),
      bend = 16 * (f.random() - 0.5)
    const [c, d] = [Math.cos(turn), Math.sin(turn)]
    return [
      u,
      v,
      u + (c * l) / 2 - d * bend,
      v + (d * l) / 2 + c * bend,
      u + c * l,
      v + d * l,
      2.6 + 1.8 * f.random(),
    ]
  })
  const lay = ([au, av, bu, bv, cu, cv, half]: (typeof fronds)[number], base: number, swell: number) => {
    if (!inside(cu / 100 + 0.05, cv / 100 + 0.05) || cv < 1) return
    f.use('plaster', bright, f.vary(0.02))
    const steps = 20,
      across = 10
    const rows: T.Vector3[][] = []
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        s = 1 - t
      const u = (s * s * au + 2 * s * t * bu + t * t * cu) / 100
      const v = (s * s * av + 2 * s * t * bv + t * t * cv) / 100
      let du = s * (bu - au) + t * (cu - bu)
      let dv = s * (bv - av) + t * (cv - bv)
      const long = Math.hypot(du, dv)
      du /= long
      dv /= long
      // Broadest a third of the way along, with soft lobes and a pointed tip.
      const body =
        ((half * swell) / 100) * Math.sin(Math.PI * t ** 0.7) * (0.93 + 0.07 * Math.cos(t * 25)) + 0.002
      const full = Math.min(1, body / 0.05)
      rows.push(
        Array.from({ length: across + 1 }, (_, n) => {
          const k = (2 * n) / across - 1
          // Two full halves on either side of a sunk middle rib.
          const rise = 0.05 * (1 - k * k) ** 0.6 - 0.026 * Math.exp(-((k / 0.16) ** 2))
          return new T.Vector3(
            x + Math.min(w - 0.02, Math.max(0.01, u - dv * k * body)),
            y - Math.max(0.01, v + du * k * body),
            z + base + rise * full + 0.012 * Math.sin(Math.PI * t) + 0.022 * t * t,
          )
        }),
      )
    }
    const normal = rows.map((row, i) =>
      row.map((_, k) => {
        const along = rows[Math.min(steps, i + 1)][k].clone().sub(rows[Math.max(0, i - 1)][k])
        return row[Math.min(across, k + 1)]
          .clone()
          .sub(row[Math.max(0, k - 1)])
          .cross(along)
          .normalize()
      }),
    )
    for (let i = 0; i < steps; i++)
      for (let k = 0; k < across; k++)
        for (const corners of [
          [
            [i, k],
            [i, k + 1],
            [i + 1, k + 1],
          ],
          [
            [i, k],
            [i + 1, k + 1],
            [i + 1, k],
          ],
        ]) {
          const [p, q, r] = corners.map(([m, n]) => rows[m][n].toArray())
          f.tri(
            p,
            q,
            r,
            corners.map(([m, n]) => normal[m][n]),
          )
        }
  }
  for (const leaf of filling) lay(leaf, 0.004 + 0.012 * f.random(), 1.2)
  for (const leaf of fronds) lay(leaf, 0.02, 1.15)
  f.use('plaster', bright, 0.9)
  for (let j = 0; j < 12; j++) {
    const v = 0.72 + j * 0.068
    for (let u = v < 1 ? 0.36 - (v - 0.72) : 0.05; inside(u + 0.09, v + 0.05);) {
      const l = 0.012 + 0.03 * f.random()
      // Low worn ridges at uneven heights: a line of writing from the road, no letters close up.
      if (f.random() > 0.22)
        for (let n = 0; n < 2; n++)
          f.box(
            x + u + l / 2,
            y - v - 0.012 - 0.03 * f.random(),
            z + 0.011,
            l * (0.5 + 0.5 * f.random()),
            0.005 + 0.007 * f.random(),
            0.005,
            0.002,
          )
      u += l + 0.012
    }
  }
}
// Mast for the tramway wire on the right of A47212S, solid iron below and steel
// tube above. Its arm reaches over the way and holds the wire from hangers. The
// wire itself is a hair in the plate and is left out.
function mast(f: Form, x: number, z: number) {
  f.use('metal', 0x4a443d, f.vary(0.03))
  f.lathe(
    x,
    z,
    [
      [0, 0.3],
      [0.1, 0.3],
      [0.13, 0.26],
      [0.24, 0.25],
      [0.3, 0.19],
    ],
    8,
  )
  f.lathe(
    x,
    z,
    [
      [0.3, 0.19],
      [0.36, 0.17],
      [1.08, 0.135],
      [1.12, 0.17],
      [1.18, 0.175],
      [1.22, 0.14],
      [1.6, 0.125],
      [1.63, 0.145],
      [1.69, 0.145],
      [1.72, 0.105],
    ],
    20,
  )
  f.lathe(
    x,
    z,
    [
      [1.72, 0.1],
      [4.2, 0.092],
      [4.22, 0.108],
      [4.3, 0.108],
      [4.32, 0.078],
      [6.05, 0.072],
      [6.06, 0.098],
      [6.26, 0.098],
      [6.27, 0.066],
      [7.1, 0.06],
      [7.12, 0.09],
      [7.18, 0.09],
      [7.2, 0.045],
      [7.3, 0.04],
      [7.36, 0.085],
      [7.44, 0.095],
      [7.52, 0.05],
      [7.56, 0.03],
      [7.64, 0.06],
      [7.72, 0.055],
      [7.95, 0.006],
    ],
    16,
  )
  const arm = (t: number): [number, number, number] => [x + 0.55 - 4.2 * t, 6.16 - 0.16 * t * t, z]
  f.tube(
    Array.from({ length: 13 }, (_, k) => arm(k / 12)),
    () => 0.032,
    8,
  )
  const [ex, ey] = arm(1)
  f.tube(
    [
      [ex, ey, z],
      [ex - 0.09, ey - 0.04, z],
      [ex - 0.12, ey - 0.28, z],
    ],
    () => 0.026,
    8,
  )
  f.box(ex - 0.12, ey - 0.34, z, 0.36, 0.05, 0.05, 0.01)
  // Stay rod and the row of insulators under the arm.
  f.tube(
    [
      [x, 6.95, z],
      [ex + 1.5, ey + 0.05, z],
    ],
    () => 0.011,
    6,
  )
  for (const [u, l] of [
    [1.75, 0.5],
    [2.5, 0.62],
  ]) {
    const y = ey + 0.09
    f.box(x - u, y - 0.1, z, l, 0.045, 0.045, 0.008)
    for (const s of [-1, 0, 1])
      f.lathe(
        x - u + s * l * 0.36,
        z,
        [
          [y - 0.1, 0.02],
          [y - 0.05, 0.045],
          [y, 0.045],
          [y + 0.02, 0.015],
        ],
        8,
      )
  }
}
export function concordeGate() {
  const f = new Form(1212)
  for (const a of gateRing.angles)
    for (const s of [-1, 1]) {
      const t = (s * a * Math.PI) / 180
      pier(f, gateRing.radius * Math.sin(t), gateRing.radius * Math.cos(t), -s * a)
    }
  // Louis Dejean's Welcome stands on a plain block turned on its corner.
  // Report plate XXIII gives the stepped base and the relief. She herself is a cast,
  // `welcome` in sculptureSites.ts.
  const [px, pz] = gateRing.statue
  f.use('plaster', bright)
  f.at(px, 0, pz, 45, () => f.box(0, 0, 0, 2.08, 3.48, 2.08, 0.012))
  f.box(px, 3.48, pz, 0.78, 0.58, 0.78, 0.01)
  f.box(px, 4.06, pz, 0.62, 0.22, 0.62, 0.01)
  // The relief fills a triangle beside the front corner, foliage above and
  // cut lines of text below.
  f.at(px, 0, pz, -45, () => relief(f, -1.04, 3.48, 1.04))
  for (const s of [-1, 1]) {
    planter(f, s * 4.7, 13.4)
    planter(f, s * 10.1, 10.6)
    for (const [x, z] of [
      [2.55, 11.9],
      [6.5, 6.8],
      [8.6, 2.4],
    ])
      standard(f, s * x, z)
    kiosk(f, s * 8.5, 12.4, 45, s)
  }
  // All of the above was fitted at a ring radius of 11.28 m. Plumet's plan
  // draws 13.1 m; the official plan and the air photograph, 15.4 m.
  f.enlarge(gateRing.scale)
  mast(f, gateMast[0], gateMast[1])
  f.at(0, 0, gateEntrance.left.out, 0, () => entrance(f, -1))
  f.at(0, 0, gateEntrance.right.out, 0, () => entrance(f, 1))
  f.enlarge(gateGrowth)
  return f
}
