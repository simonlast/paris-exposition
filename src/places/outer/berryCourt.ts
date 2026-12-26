import { CatmullRomCurve3, Vector3 } from 'three'

import type { Form, XYZ } from '../cours/form.ts'
import { climber, mound } from '../../plants/gardens.ts'
import { group } from '../../kit/kit.ts'
import { rect, rim, wall, type P } from './alsace.ts'
import {
  cement,
  clay,
  cream,
  footing,
  limed,
  pale,
  paint,
  quoins,
  rafters,
  ridged,
  roofing,
  slab,
  trellis,
} from './berry.ts'
import { berryFence, berrySheds, berryTrees, shedPosts } from './plan.ts'
import { rubble } from './masonry.ts'
import { room, sash } from './bretagne.ts'
import { shrub } from './shrub.ts'
import { slates } from './slates.ts'

// The court of the farm of Berry and Nivernais: dovecote over the washing place, pergola,
// yellow fence, and the buildings behind it. Same frame as src/places/outer/berry.ts.
const yellow = 0xa89760
const ochre = 0x6e5638
const iron = 0xb9c9c6
const grey = 0x8d9296

// The dovecote stands on four posts beside the gable.
const cote = { x: 0.86, z: -9.4, half: 1.01, post: 0.27 }
function dovecote(f: Form) {
  const { half, post } = cote,
    c = half - post / 2
  const [girt, sheet, head, open, sill, plate, eave, tip] = [
    3.45, 3.66, 5.62, 5.87, 6.13, 6.27, 6.81, 8.72,
  ]
  f.at(cote.x, 0, cote.z, 0, () => {
    f.use('plaster', paint)
    for (const [x, z] of [
      [-c, -c],
      [c, -c],
      [c, c],
      [-c, c],
    ]) {
      f.box(x, 0, z, post, open, post, 0.014)
      f.box(x, open, z, post * 0.82, eave - open + 0.05, post * 0.82, 0.01)
    }
    for (let k = 0; k < 4; k++)
      f.at(0, 0, 0, k * 90, () => {
        // Curved braces under the girt, with a small open corner over each.
        const inner = c - post / 2,
          spring = 2.42,
          crown = 3.36
        f.use('plaster', paint, 0.97)
        for (const s of [-1, 1]) {
          const curve = Array.from({ length: 13 }, (_, i): P => {
            const a = (i * Math.PI) / 24
            return [s * inner * Math.cos(a), spring + (crown - spring) * Math.sin(a)]
          })
          const line: P[] = [...curve, [0, girt], [s * 0.4, girt], [s * inner, 2.98]]
          wall(f, s > 0 ? line : [...line].reverse(), half - 0.05, 0.1)
        }
        f.use('plaster', paint)
        f.box(0, girt, half - 0.11, 2 * inner + 0.02, sheet - girt, 0.2, 0.01)
        // Four pale sheets between grey battens. A dark joint runs beside each of them.
        f.use('roughcast', pale)
        f.box(0, sheet, half - 0.12, 2 * inner, head - sheet, 0.05)
        const n = 4,
          pitch = (2 * inner + 0.15) / n
        for (let i = 1; i < n; i++) {
          const x = -inner + i * pitch - 0.03
          f.use('plaster', paint)
          f.box(x - 0.045, sheet, half - 0.09, 0.15, head - sheet, 0.045, 0.006)
          f.use('plaster', 0x3d464c)
          f.box(x + 0.034, sheet, half - 0.09, 0.012, head - sheet, 0.03)
        }
        f.use('plaster', paint)
        f.box(0, head, half - 0.105, 2 * half, open - head, 0.23, 0.014)
        f.box(0, sill, half - 0.13, 2 * inner + 0.06, plate - sill, 0.14, 0.01)
        // Nest boxes in ochre boards, a row of holes and the perch on its brackets.
        f.use('plaster', ochre)
        const holes = [-0.62, -0.31, 0, 0.31, 0.62]
        wall(
          f,
          rect(-inner - 0.03, plate, inner + 0.03, eave + 0.16),
          half - 0.14,
          0.03,
          holes.map((x) => rect(x - 0.052, 6.52, x + 0.052, 6.68)),
        )
        f.use('plaster', 0x1f1b18)
        f.box(0, plate, half - 0.4, 2 * inner, eave - plate, 0.02)
        f.use('plaster', paint, 0.94)
        f.box(0, 6.47, half - 0.02, 2 * inner + 0.16, 0.025, 0.24, 0.005)
        for (let i = 0; i < 6; i++) {
          const x = -0.75 + i * 0.3
          const t: P[] = [
            [0, 6.29],
            [0.17, 6.47],
            [0, 6.47],
          ]
          f.at(x, 0, half - 0.14, -90, () =>
            wall(
              f,
              t.map(([a, b]): P => [a, b]),
              0.014,
              0.028,
            ),
          )
        }
        rafters(
          f,
          [-1.05, -0.75, -0.45, -0.15, 0.15, 0.45, 0.75, 1.05],
          eave + 0.03,
          half + 0.33,
          0.52,
          0.4,
        )
        coteRoof(f, eave, tip)
      })
    // Floor of the loft, beams across it and the underside of the nest boxes.
    f.use('wood', 0x55504a)
    f.box(0, sheet - 0.02, 0, 1.8, 0.04, 1.8)
    f.box(0, plate - 0.02, 0, 1.7, 0.03, 1.7)
    f.use('wood', 0x3f382f)
    f.box(0, eave + 0.1, 0, 2.1, 0.03, 2.1)
    for (const z of [-0.5, 0, 0.5]) f.box(0, girt + 0.02, z, 1.8, 0.15, 0.1)
    finial(f, tip)
  })
  // Water pipe down the near post, with its tap.
  f.use('metal', iron)
  f.tube(
    [
      [cote.x - c + 0.17, 2.62, cote.z + half - 0.07],
      [cote.x - c + 0.17, 1.2, cote.z + half - 0.07],
    ],
    0.012,
    6,
  )
}
// One face of the bell-shaped roof, in round-tailed tiles, with a gablet for the pigeons.
function coteRoof(f: Form, eave: number, tip: number) {
  // Half width and height from the eave to the tip.
  const line: P[] = [
    [1.37, eave],
    [1.19, eave + 0.13],
    [1.0, eave + 0.32],
    [0.8, eave + 0.6],
    [0.6, eave + 0.94],
    [0.4, eave + 1.3],
    [0.22, eave + 1.64],
    [0.05, tip],
  ]
  for (let i = 1; i < line.length; i++) {
    const [[a, p], [b, q]] = [line[i - 1], line[i]]
    slates(
      f,
      [
        [-a, p, a],
        [a, p, a],
        [b, q, b],
        [-b, q, b],
      ],
      {
        ...roofing,
        width: 0.115,
        gauge: 0.094,
        lift: 0.017,
        round: true,
        under: i < 3 ? 0x7d7e78 : undefined,
      },
    )
    f.use('stone', cement)
    f.tube(
      [
        [a, p + 0.012, a],
        [b, q + 0.012, b],
      ],
      0.046,
      9,
    )
  }
  f.use('stone', cement)
  // Gablet: two tiled cheeks meeting in a point over a dark door.
  const [y, z] = [eave + 0.72, 0.745]
  f.use('plaster', 0x211d1a)
  f.box(0, y - 0.06, z - 0.06, 0.2, 0.24, 0.1)
  f.use('plaster', paint, 0.6)
  rim(
    f,
    [
      [-0.13, y - 0.08],
      [0.13, y - 0.08],
      [0.13, y + 0.17],
      [0, y + 0.31],
      [-0.13, y + 0.17],
    ],
    [
      [-0.075, y - 0.03],
      [0.075, y - 0.03],
      [0.075, y + 0.13],
      [0, y + 0.2],
      [-0.075, y + 0.13],
    ],
    z + 0.03,
    0.05,
  )
  f.use('stone', cement)
  f.box(0, y - 0.1, z + 0.02, 0.34, 0.035, 0.12, 0.01)
  for (const s of [-1, 1]) {
    const [r, m]: XYZ[] = [
      [0, y + 0.4, z + 0.13],
      [0, y + 0.4, z - 0.42],
    ]
    const [n, o]: XYZ[] = [
      [s * 0.3, y + 0.07, z + 0.16],
      [s * 0.2, y + 0.24, z - 0.22],
    ]
    f.use('stone', clay[1])
    const tone = f.vary(0.05)
    f.paint(clay[0], tone)
    if (s > 0) f.quad(n, o, m, r)
    else f.quad(o, n, r, m)
    f.use('plaster', paint, 0.8)
    const down = (p: XYZ): XYZ => [p[0], p[1] - 0.03, p[2]]
    if (s > 0) f.quad(down(r), down(m), down(o), down(n))
    else f.quad(down(n), down(o), down(m), down(r))
    f.bar([r[0], r[1] - 0.03, r[2]], [n[0], n[1] - 0.03, n[2]], 0.07, 0.022)
  }
}
// Carved post on the tip, held by four small scrolls. Its top is cut off by the plate
// and taken from A73816X.
function finial(f: Form, tip: number) {
  f.use('stone', cement)
  f.lathe(
    0,
    0,
    [
      [tip - 0.14, 0.1],
      [tip, 0.075],
      [tip + 0.06, 0.035],
    ],
    16,
  )
  f.use('wood', 0x7b7263)
  const section: [number, number][] = [
    [tip, 0.03],
    [tip + 0.24, 0.028],
    [tip + 0.3, 0.045],
    [tip + 0.46, 0.058],
    [tip + 0.64, 0.074],
    [tip + 0.78, 0.068],
    [tip + 0.8, 0.045],
    [tip + 0.9, 0.03],
    [tip + 0.98, 0.008],
  ]
  for (let i = 1; i < section.length; i++) {
    const [[a, p], [b, q]] = [section[i - 1], section[i]]
    for (let k = 0; k < 4; k++)
      f.at(0, 0, 0, k * 90 + 45, () => f.quad([-p, a, p], [p, a, p], [q, b, q], [-q, b, q]))
  }
  for (let k = 0; k < 4; k++)
    f.at(0, 0, 0, k * 90 + 45, () =>
      f.tube(
        [
          [0, tip - 0.02, 0.12],
          [0, tip + 0.08, 0.085],
          [0, tip + 0.17, 0.1],
          [0, tip + 0.26, 0.085],
          [0, tip + 0.31, 0.05],
          [0, tip + 0.27, 0.035],
        ],
        0.013,
        7,
      ),
    )
}

// Two rounded gravestone shapes in one slab behind a round-ended trough (A45629).
function trough(f: Form) {
  const [w0, w1] = [8.66, 10.16]
  f.at(1.62, 0, 0, -90, () => {
    const mid = (w0 + w1) / 2,
      r = (w1 - w0) / 4
    const line: P[] = [
      [w0, 0],
      [w1, 0],
    ]
    for (const m of [mid + r, mid - r])
      for (let i = 0; i <= 28; i++) {
        const a = (i * Math.PI) / 28
        line.push([m + r * Math.cos(a), 0.98 + r * 0.92 * Math.sin(a)])
      }
    f.use('stone', 0xc6c1b3)
    wall(f, line, 0.06, 0.12)
    // The basin: straight behind, round at the ends.
    const plan = (g: number) =>
      Array.from({ length: 25 }, (_, i): P => {
        const a = (i * Math.PI) / 24
        const e = 2 / 3.2
        return [
          mid + (0.86 - g) * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e,
          0.05 + (0.66 - g) * Math.sin(a) ** e,
        ]
      })
    const [o, i] = [plan(0), plan(0.1)]
    f.use('stone', 0xd0cab9)
    const ring = (a: P, y: number): XYZ => [a[0], y, a[1]]
    const smooth = (p: P[]) =>
      p.map((_, k) => {
        const [a, b] = [p[Math.max(0, k - 1)], p[Math.min(p.length - 1, k + 1)]]
        return new Vector3(b[1] - a[1], 0, a[0] - b[0]).normalize()
      })
    const normals = smooth(o)
    for (let k = 1; k < o.length; k++) {
      const [a, b, c, d] = [ring(o[k], 0), ring(o[k - 1], 0), ring(o[k - 1], 0.47), ring(o[k], 0.47)]
      const [n, m] = [normals[k], normals[k - 1]]
      f.tri(a, b, c, [n, m, m])
      f.tri(a, c, d, [n, m, n])
      f.quad(ring(o[k], 0.47), ring(o[k - 1], 0.47), ring(i[k - 1], 0.47), ring(i[k], 0.47))
      f.quad(ring(i[k - 1], 0.2), ring(i[k], 0.2), ring(i[k], 0.47), ring(i[k - 1], 0.47))
    }
    f.use('stone', 0x5f6a66)
    for (let k = 1; k < i.length; k++) f.tri([mid, 0.4, 0.06], ring(i[k], 0.4), ring(i[k - 1], 0.4))
    // Tap with a hose that hangs in the trough and lies coiled on the slab.
    const t = w0 + 0.42
    f.use('metal', 0xa8a397)
    f.tube(
      [
        [t, 0.98, 0.06],
        [t, 0.98, 0.17],
        [t, 0.93, 0.2],
      ],
      0.018,
      8,
    )
    f.box(t, 0.99, 0.13, 0.09, 0.016, 0.02, 0.005)
    f.lathe(
      t,
      0.06,
      [
        [0.93, 0],
        [0.93, 0.045],
        [0.94, 0.045],
      ],
      12,
    )
    f.use('plaster', 0xa7a08f)
    f.tube(
      bent([
        [t, 0.93, 0.2],
        [t + 0.01, 0.8, 0.21],
        [t + 0.04, 0.56, 0.21],
        [t + 0.12, 0.38, 0.22],
        [t + 0.26, 0.33, 0.22],
        [t + 0.4, 0.42, 0.18],
        [t + 0.5, 0.64, 0.11],
        [t + 0.56, 0.88, 0.085],
        [t + 0.6, 1.05, 0.08],
      ]),
      0.014,
      8,
    )
    f.use('metal', 0x6d675b)
    f.tube(
      [
        [t + 0.6, 1.06, 0.06],
        [t + 0.6, 1.05, 0.14],
        [t + 0.6, 1.09, 0.15],
      ],
      0.01,
      6,
    )
    f.use('plaster', 0xb0a998)
    for (const [k, r, w] of [
      [-0.05, 0.19, 0.1],
      [0.01, 0.225, 0.13],
      [0.05, 0.2, 0.085],
      [0.1, 0.165, 0.11],
    ])
      f.tube(
        Array.from({ length: 19 }, (_, i): XYZ => {
          const a = (i / 18) * 2 * Math.PI
          return [
            t + 0.6 + k * (1 - Math.cos(a)) + w * Math.sin(a) * (0.75 - 0.25 * Math.cos(a)),
            1.09 - r * 1.25 * (1 - Math.cos(a)),
            0.09 + 0.02 * Math.sin(a + k * 40),
          ]
        }),
        0.0125,
        6,
      )
  })
}

// A smooth curve through a few points.
const bent = (points: XYZ[], n = 40): XYZ[] => {
  const c = new CatmullRomCurve3(points.map((p) => new Vector3(...p)))
  return c.getPoints(n).map((p) => [p.x, p.y, p.z])
}

// Hand-turned washing machine on a cast-iron stand: a boiler drum, a small tank over it
// and a fire box below (A45629).
function washer(f: Form) {
  f.at(0.5, 0, -9.1, -9, () => {
    const drum = (y: number, z: number, r: number, half: number) => {
      f.use('zinc', 0xcfcdc2)
      const n = 28
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i * 2 * Math.PI) / n, ((i + 1) * 2 * Math.PI) / n]
        const at = (x: number, q: number, k = r): XYZ => [x, y + k * Math.sin(q), z + k * Math.cos(q)]
        const nrm = (q: number) => new Vector3(0, Math.sin(q), Math.cos(q))
        f.paint(0xcfcdc2)
        const [p, q, s, t] = [at(-half, a), at(half, a), at(half, b), at(-half, b)]
        f.tri(p, q, s, [nrm(a), nrm(a), nrm(b)])
        f.tri(p, s, t, [nrm(a), nrm(b), nrm(b)])
        f.paint(0x93a9a8)
        f.tri([half - 0.012, y, z], at(half - 0.012, b), at(half - 0.012, a))
        f.tri([-half + 0.012, y, z], at(-half + 0.012, a), at(-half + 0.012, b))
      }
      f.use('metal', iron)
      for (const x of [-half, half]) {
        f.tube(
          Array.from({ length: 25 }, (_, i): XYZ => [
            x,
            y + r * Math.sin((i * Math.PI) / 12),
            z + r * Math.cos((i * Math.PI) / 12),
          ]),
          0.011,
          6,
        )
        const spokes = r > 0.2 ? 8 : 4
        for (let i = 0; i < spokes; i++) {
          const a = (i * 2 * Math.PI) / spokes + 0.2
          f.tube(
            [
              [x, y, z],
              [x, y + r * Math.sin(a), z + r * Math.cos(a)],
            ],
            0.008,
            5,
          )
        }
      }
      f.tube(
        [
          [-half - 0.05, y, z],
          [half + 0.05, y, z],
        ],
        0.02,
        8,
      )
    }
    drum(0.98, 0, 0.27, 0.36)
    drum(1.42, -0.02, 0.135, 0.33)
    // Loading door, its lip, and the straps that carry the tank.
    f.use('plaster', 0x24211e)
    f.at(0, 0.98, 0, 0, () => f.box(0.03, 0.262, 0.02, 0.36, 0.016, 0.11), 0.7)
    f.use('zinc', 0xbdbcb2)
    f.at(
      0,
      0.98,
      0,
      0,
      () => {
        f.box(0.03, 0.262, 0.1, 0.44, 0.022, 0.016, 0.004)
        f.box(-0.17, 0.262, 0.03, 0.016, 0.022, 0.15, 0.004)
        f.box(0.23, 0.262, 0.03, 0.016, 0.022, 0.15, 0.004)
      },
      0.7,
    )
    f.box(-0.02, 0.86, 0.245, 0.56, 0.13, 0.02, 0.006)
    f.use('plaster', 0x2c2a28)
    f.box(0, 0.7, 0.2, 0.52, 0.12, 0.09, 0.01)
    f.use('metal', iron)
    for (const x of [-0.22, 0.22]) f.box(x, 1.23, -0.01, 0.035, 0.07, 0.18, 0.006)
    f.box(0.02, 1.55, -0.02, 0.34, 0.02, 0.13, 0.004)
    // Stand: rails, two legs a side that part near the floor.
    for (const z of [-0.23, 0.25]) f.box(0, 0.72, z, 0.86, 0.03, 0.035, 0.006)
    for (const x of [-0.39, 0.39]) {
      f.box(x, 0.72, 0, 0.035, 0.03, 0.5, 0.006)
      for (const s of [-1, 1])
        f.tube(
          [
            [x, 0.72, s * 0.22],
            [x, 0.4, s * 0.2],
            [x, 0.2, s * 0.235],
            [x, 0.03, s * 0.29],
            [x, 0, s * 0.32],
          ],
          0.02,
          7,
        )
      f.tube(
        [
          [x, 0.05, -0.27],
          [x, 0.26, -0.14],
          [x, 0.31, 0],
          [x, 0.26, 0.14],
          [x, 0.05, 0.27],
        ],
        0.013,
        6,
      )
    }
    // Water pipes to the tank.
    f.tube(
      [
        [-0.34, 1.42, -0.02],
        [-0.56, 1.42, 0.02],
        [-0.56, 0.7, 0.02],
        [-0.4, 0.7, 0.12],
      ],
      0.013,
      7,
    )
    f.tube(
      [
        [-0.36, 1.27, 0.02],
        [-0.48, 1.27, 0.02],
      ],
      0.013,
      7,
    )
    // Fire box of black sheet iron with its latch.
    f.use('metal', 0x302e2c)
    f.box(0.02, 0.02, 0, 0.5, 0.64, 0.4, 0.012)
    f.box(0.03, 0.2, 0.205, 0.3, 0.32, 0.014, 0.006)
    f.use('metal', 0xaaa9a0)
    f.lathe(
      -0.05,
      0.235,
      [
        [0.5, 0],
        [0.5, 0.02],
        [0.53, 0.02],
        [0.54, 0],
      ],
      10,
    )
    f.bar([-0.05, 0.52, 0.225], [0.12, 0.45, 0.225], 0.012, 0.012)
  })
  // Low brick stove by the back post, and the iron hand rail at the gable.
  for (let j = 0; j < 14; j++)
    for (let i = 0; i < 3; i++) {
      f.use('stone', [0xa08471, 0x957a68, 0xab8f7c][Math.floor(3 * f.random())], f.vary(0.08))
      f.box(0.72 + i * 0.22 + (j % 2) * 0.012, j * 0.07, -10.2, 0.21, 0.062, 0.36, 0.005)
    }
  f.use('metal', 0xa79f8e)
  f.tube(
    [
      [0.0, 0.8, -7.95],
      [0.24, 0.72, -8.18],
      [0.42, 0.62, -8.5],
    ],
    0.012,
    6,
  )
  for (const [x, h, z] of [
    [0, 0.8, -7.95],
    [0.21, 0.73, -8.15],
    [0.42, 0.62, -8.5],
  ])
    f.tube(
      [
        [x, 0, z],
        [x, h, z],
      ],
      0.011,
      6,
    )
  // Flywheel of the pump behind the trough.
  f.at(1.2, 0.95, -10.55, 8, () => {
    f.use('metal', 0x9aa29e)
    f.tube(
      Array.from({ length: 33 }, (_, i): XYZ => [
        0.42 * Math.cos((i * Math.PI) / 16),
        0.42 * Math.sin((i * Math.PI) / 16),
        0,
      ]),
      0.018,
      7,
    )
    for (let i = 0; i < 3; i++)
      f.tube(
        [
          [0.42 * Math.cos((i * Math.PI) / 3 + 0.5), 0.42 * Math.sin((i * Math.PI) / 3 + 0.5), 0],
          [-0.42 * Math.cos((i * Math.PI) / 3 + 0.5), -0.42 * Math.sin((i * Math.PI) / 3 + 0.5), 0],
        ],
        0.01,
        5,
      )
    f.use('metal', 0x3b3a38)
    f.box(0, -0.95, -0.12, 0.3, 0.98, 0.16, 0.02)
  })
}

// Yellow beams across the corner of the court, laid crosswise in three layers. Stepped
// blocks close the crossings from below.
function pergola(f: Form) {
  const [n, s] = [-7.16, -3.3]
  const mid = (n + s) / 2,
    long = s - n
  const wood = () => f.use('plaster', yellow, f.vary(0.05))
  wood()
  f.box(0.02, 2.76, mid, 0.1, 0.24, long, 0.008)
  for (const x of [-0.95, -1.9, -2.85]) {
    wood()
    f.box(x, 2.76, mid, 0.09, 0.2, long, 0.008)
  }
  for (let i = 0; i < 7; i++) {
    wood()
    f.box(-1.6, 3.0, s - 0.3 - (i * (long - 0.55)) / 6, 3.7, 0.09, 0.075, 0.006)
  }
  for (const z of [s - 1.15, n + 1.25]) {
    wood()
    f.box(-1.95, 2.62, z, 3.9, 0.14, 0.1, 0.008)
    for (const x of [-0.42, -2.1])
      for (const [k, w] of [
        [0, 0.62],
        [1, 0.48],
        [2, 0.34],
      ]) {
        wood()
        f.box(x, 2.55 - k * 0.085, z, w, 0.075, w * 0.86, 0.006)
      }
  }
  f.use('plaster', yellow, 0.9)
  f.box(0.1, 2.93, n + 0.08, 0.5, 0.08, 0.09, 0.008)
}

function ball(f: Form, x: number, y: number, z: number, r: number) {
  f.use('plaster', grey)
  f.lathe(
    x,
    z,
    [
      [y, r * 0.75],
      [y + r * 0.2, r * 0.75],
      [y + r * 0.2, r * 0.42],
      [y + r * 0.42, r * 0.36],
      ...Array.from({ length: 11 }, (_, i) => {
        const a = -1.15 + (i * (1.15 + Math.PI / 2)) / 10
        return [y + r * 1.32 + r * Math.sin(a), Math.max(0, r * Math.cos(a))]
      }),
    ],
    18,
  )
}
// One lattice panel: rails, and short uprights that change with every row.
function lattice(
  f: Form,
  l: number,
  r: number,
  rails: number[],
  rows: number[],
  z: number,
  wood = 0.045,
) {
  for (const y of rails) {
    f.use('plaster', yellow, f.vary(0.04))
    f.box((l + r) / 2, y - wood / 2, z, r - l, wood, 0.034, 0.004)
  }
  rows.forEach((n, j) => {
    for (let i = 1; i <= n; i++) {
      f.use('plaster', yellow, f.vary(0.05))
      f.box(l + ((r - l) * i) / (n + 1), rails[j], z, wood * 0.92, rails[j + 1] - rails[j], 0.03, 0.003)
    }
  })
}
function fence(f: Form) {
  const z = 0.02
  const rails = [0.42, 0.575, 0.73, 0.885, 1.045]
  const post = (x: number, foot: number, top = 1.09, w = 0.062) => {
    f.use('plaster', yellow, f.vary(0.04))
    f.box(x, foot, z, w, top - foot, w, 0.006)
    ball(f, x, top, z, 0.036)
  }
  // The coping: a round-topped wall, damp at its foot.
  const base = (l: number, r: number) => {
    f.use('plaster', cream)
    f.box((l + r) / 2, -0.05, z, r - l, 0.26, 0.27)
    f.use('plaster', pale)
    const n = 9
    const at = (x: number, i: number): XYZ => {
      const a = (i * Math.PI) / n
      return [x, 0.2 + 0.125 * Math.sin(a), z + 0.18 * Math.cos(a)]
    }
    for (let i = 0; i < n; i++) f.quad(at(l, i), at(r, i), at(r, i + 1), at(l, i + 1))
    f.quad(at(r, 0), at(l, 0), at(l, n), at(r, n))
    for (const [x, s] of [
      [l, -1],
      [r, 1],
    ])
      for (let i = 1; i < n; i++) {
        if (s > 0) f.tri(at(x, 0), at(x, i + 1), at(x, i))
        else f.tri(at(x, 0), at(x, i), at(x, i + 1))
      }
  }
  const { small, big, end } = berryFence
  base(0.04, small[0])
  base(small[1], big[0] - 0.08)
  base(big[1] + 0.08, end)
  const run = (marks: number[]) =>
    marks.slice(1).forEach((b, i) => {
      const a = marks[i]
      post(a + 0.05, 0.32)
      post(b - 0.05, 0.32)
      lattice(f, a + 0.08, b - 0.08, rails, b - a < 1 ? [1, 3, 3, 1] : [2, 4, 4, 2], z)
      f.use('plaster', yellow, 0.97)
      f.box((a + b) / 2, 1.0, z, b - a, 0.075, 0.05, 0.006)
    })
  run([0.2, small[0]])
  run([small[1], 3.15, 4.06, 4.87, big[0] - 0.06])
  const n = 6
  run(Array.from({ length: n + 1 }, (_, i) => big[1] + 0.12 + ((end - big[1] - 0.12) * i) / n))
  // Little gate before the door, shut, over a stone step.
  slab(f, small[0] - 0.05, -0.04, small[1] + 0.05, 0.06, 0.2, 0.2)
  post(small[0] + 0.04, 0.05, 1.12, 0.09)
  post(small[1] - 0.04, 0.05, 1.12, 0.09)
  lattice(f, small[0] + 0.1, small[1] - 0.1, [0.13, 0.42, 0.575, 0.73, 0.885, 1.045], [5, 3, 2, 3, 1], z)
  // The cart gate stands open: both leaves are swung out of the way into the court.
  for (const [x, s] of [
    [big[0], 1],
    [big[1], -1],
  ] as const) {
    f.use('plaster', yellow, 0.95)
    f.box(x, -0.05, z, 0.16, 1.53, 0.16, 0.01)
    ball(f, x, 1.48, z, 0.056)
    f.at(x + s * 0.09, 0, z - 0.02, s > 0 ? -129 : 309, () => {
      const w = 1.38
      for (const u of [0.05, w - 0.045]) {
        f.use('plaster', yellow, f.vary(0.03))
        f.box(u, 0.05, 0, 0.09, 1.38, 0.05, 0.006)
        ball(f, u, 1.43, 0, 0.038)
      }
      lattice(f, 0.09, w - 0.09, [0.1, 0.42, 0.62, 0.83, 1.04, 1.4], [7, 3, 7, 3, 7], 0, 0.05)
      f.use('metal', 0x4a4d4e)
      for (const y of [0.25, 1.2]) f.box(0.02, y, 0.03, 0.09, 0.05, 0.012, 0.004)
    })
  }
}
// Two slatted garden tables seen through the fence.
function tables(f: Form) {
  for (const [x, z, turn] of [
    [2.1, -2.55, 3],
    [0.62, -2.72, -2],
  ] as const)
    f.at(x, 0, z, turn, () => {
      f.use('plaster', 0xc9ccc4)
      for (let i = 0; i < 6; i++) f.box(0, 0.735, -0.3 + i * 0.12, 1.5, 0.024, 0.1, 0.004)
      f.use('plaster', paint, 0.9)
      for (const u of [-0.6, 0.6]) {
        f.box(u, 0.7, 0, 0.05, 0.035, 0.66, 0.004)
        f.bar([u, 0.7, -0.27], [u, 0, 0.27], 0.035, 0.045)
        f.bar([u, 0.7, 0.27], [u, 0, -0.27], 0.035, 0.045)
      }
      f.bar([-0.6, 0.35, 0], [0.6, 0.35, 0], 0.03, 0.04)
    })
}

// Open cart sheds along the back of the court: tiled roofs on posts before a wall.
function shed(f: Form, l: number, r: number, end: 1 | -1) {
  const [front, back, eave, top] = [-16.4, -20.1, 3.05, 5.0]
  const o = 0.4,
    mid = (front + back) / 2,
    run = mid - back + o
  const tip = end > 0 ? r - 1.9 : l + 1.9
  const [L, R] = [l - o, r + o]
  const a: XYZ = [end > 0 ? L : tip, top, mid],
    b: XYZ = [end > 0 ? tip : R, top, mid]
  const wood = { ...roofing, gauge: 0.14, width: 0.2, under: 0x5d5348 }
  slates(f, [[L, eave, front + o], [R, eave, front + o], b, a], wood)
  slates(f, [[L, eave, back - o], [R, eave, back - o], b, a], wood)
  if (end > 0) slates(f, [[R, eave, front + o], [R, eave, back - o], b], wood)
  else slates(f, [[L, eave, front + o], [L, eave, back - o], a], wood)
  ridged(f, a, b)
  const p = end > 0 ? b : a,
    x = end > 0 ? R : L
  limed(f, [x, eave + 0.02, front + o], p)
  limed(f, [x, eave + 0.02, back - o], p)
  const c = end > 0 ? a : b,
    g = end > 0 ? l : r
  f.use('roughcast', cream)
  f.at(g, 0, 0, end > 0 ? 90 : -90, () => {
    const s = end > 0 ? 1 : -1
    const line: P[] = [
      [s * back, 0],
      [s * front, 0],
      [s * front, eave + 0.3],
      [s * mid, c[1] - 0.12],
      [s * back, eave + 0.3],
    ]
    wall(f, s > 0 ? line : line.reverse(), 0.1, 0.25)
  })
  // Behind stands a fence of dark boards, seen in shade under the tower in A45629.
  for (let x = l + 0.09, i = 0; x < r; x += 0.19, i++) {
    f.use('wood', 0x4a4238, f.vary(0.12))
    f.box(x, 0, back + 0.02 * (i % 2), 0.182, eave + 0.05, 0.022, 0.003)
  }
  // Posts with braces, the plate and rafter feet.
  const posts = shedPosts(l, r),
    n = posts.length - 1
  for (const [i, u] of posts.entries()) {
    f.use('wood', 0x6d6254)
    f.box(u, 0, front + 0.1, 0.18, eave, 0.18, 0.012)
    for (const s of [-1, 1])
      if (i + s >= 0 && i + s <= n)
        f.bar([u, 2.35, front + 0.1], [u + s * 0.6, eave - 0.05, front + 0.1], 0.1, 0.1)
    f.box(u, eave - 0.12, mid, 0.14, 0.16, front - back)
  }
  f.box((l + r) / 2, eave - 0.08, front + 0.1, r - l, 0.17, 0.17, 0.01)
  rafters(
    f,
    Array.from({ length: Math.round((r - l) / 0.5) }, (_, i) => l + 0.25 + i * 0.5),
    eave,
    front + o,
    (top - eave) / run,
    0.7,
  )
}

// The second house, across the court. Its plan is that of the report and its roofs are
// those of the air photograph. No photograph shows its walls, so they repeat the first.
function secondHouse(f: Form) {
  const [w0, w1, e] = [11.1, 14.1, 19.7]
  const [n, m, eave] = [-11.3, -7.7, 3.05]
  const wing = -0.1
  const holes = { gate: rect(15.9, 0.04, 17.9, 2.6), a: rect(-1.9, 1.0, -1.0, 2.4) }
  const opening = (l: number, b: number, r: number, t: number) => {
    sash(f, [l, b, r, t], -0.2, { rows: 3, cols: 1, colour: paint, curtain: 0.65 })
    slab(f, l - 0.2, t, r + 0.2, t + 0.25)
    slab(f, l - 0.13, b - 0.15, r + 0.13, b, 0.1)
  }
  // South gable towards the avenue.
  f.at(0, 0, wing, 0, () => {
    f.use('roughcast', cream)
    wall(
      f,
      [
        [w1, -0.05],
        [e, -0.05],
        [e, eave + 0.2],
        [16.9, 5.35],
        [w1, eave + 0.2],
      ],
      0,
      0.42,
      [holes.gate],
    )
    room(f, [15.9, 0.04, 17.9, 2.6], -0.42, 0.5)
    f.use('plaster', paint)
    for (const [a, b] of [
      [15.9, 16.896],
      [16.904, 17.9],
    ])
      wall(f, rect(a, 0.05, b, 2.6), -0.18, 0.05)
    f.use('plaster', 0x5f6f79)
    for (let i = 1; i < 12; i++) f.box(15.9 + i * 0.167, 0.06, -0.179, 0.007, 2.5, 0.002)
    slab(f, 15.6, 2.6, 18.2, 2.88)
    footing(f, w1 + 0.4, 15.8)
    footing(f, 18, e - 0.4)
    f.at(e, 0, 0, 0, () => quoins(f, 1, 0.2, 3.1))
    f.at(w1, 0, 0, 0, () => quoins(f, -1, 0.2, 3.1))
    trellis(f, 14.6, 2.0, 15.5, 3.1, 4, 5)
  })
  // West side of the wing on the court, then the low range that stands out from it.
  f.at(w1, 0, 0, 90, () => {
    // x runs south.
    f.use('roughcast', cream)
    const panes = [
      [-2.7, 1.0, -1.7, 2.4],
      [-5.3, 1.0, -4.3, 2.4],
    ]
    wall(
      f,
      [
        [m, -0.05],
        [wing, -0.05],
        [wing, eave + 0.2],
        [m, eave + 0.2],
      ],
      0,
      0.4,
      [...panes.map(([a, b, c, d]) => rect(a, b, c, d)), rect(-7.2, 0.04, -6.2, 2.35)],
    )
    for (const [a, b, c, d] of panes) opening(a, b, c, d)
    room(f, [-7.2, 0.04, -6.2, 2.35], -0.4, 1.4)
    slab(f, -7.4, 2.35, -6, 2.6)
    footing(f, -6.1, -0.5)
  })
  f.at(0, 0, m, 0, () => {
    f.use('roughcast', cream)
    wall(
      f,
      [
        [w0, -0.05],
        [w1, -0.05],
        [w1, eave + 0.2],
        [w0, eave + 0.2],
      ],
      0,
      0.4,
      [rect(12.2, 1.0, 13.2, 2.4)],
    )
    opening(12.2, 1.0, 13.2, 2.4)
    footing(f, w0 + 0.4, w1)
    f.at(w0, 0, 0, 0, () => quoins(f, -1, 0.1, 3.1))
  })
  f.at(w0, 0, 0, 90, () => {
    f.use('roughcast', cream)
    wall(
      f,
      [
        [n, -0.05],
        [m, -0.05],
        [m, eave + 0.2],
        [n, eave + 0.2],
      ],
      0,
      0.4,
      [rect(-10, 1.0, -9, 2.4)],
    )
    opening(-10, 1.0, -9, 2.4)
    footing(f, n + 0.4, m - 0.4)
  })
  f.at(0, 0, n, 180, () => {
    f.use('roughcast', cream)
    wall(
      f,
      [
        [-e, -0.05],
        [-w0, -0.05],
        [-w0, eave + 0.2],
        [-e, eave + 0.2],
      ],
      0,
      0.4,
      [rect(-13.2, 1.0, -12.2, 2.4), rect(-17.6, 1.0, -16.4, 2.4)],
    )
    opening(-13.2, 1.0, -12.2, 2.4)
    opening(-17.6, 1.0, -16.4, 2.4)
    footing(f, -e + 0.4, -w0 - 0.4)
    f.at(-w0, 0, 0, 0, () => quoins(f, 1, 0.1, 3.1))
    f.at(-e, 0, 0, 0, () => quoins(f, -1, 0.1, 3.1))
  })
  f.at(e, 0, 0, -90, () => {
    // x runs north.
    f.use('roughcast', cream)
    const panes = [
      [1.8, 1.0, 2.8, 2.4],
      [4.6, 1.0, 5.6, 2.4],
    ]
    wall(
      f,
      [
        [-wing, -0.05],
        [-n, -0.05],
        [-n, eave + 0.2],
        [9.5, 5.05],
        [-m, eave + 0.2],
        [-wing, eave + 0.2],
      ],
      0,
      0.4,
      panes.map(([a, b, c, d]) => rect(a, b, c, d)),
    )
    for (const [a, b, c, d] of panes) opening(a, b, c, d)
    footing(f, 0.6, -n - 0.4)
  })
  // Roofs: a range from west to east, hipped at the court, and the wing that crosses it.
  const o = 0.45,
    crest = 5.2,
    z = -9.5
  const k = (crest - eave) / (1.8 + o)
  const under = { ...roofing, under: 0x8a8a80 }
  const hipped = w0 - o + (crest - eave) / k,
    verge = e + 0.1
  const wy = 5.4,
    wx = 16.9,
    g = (wy - eave) / (2.8 + o)
  // Where the wing's slopes meet the front of the range.
  const zAt = (y: number) => z + (crest - y) / k
  const xs = wx - (wy - crest) / g,
    xe = wx + (wy - crest) / g
  slates(
    f,
    [
      [w0 - o, eave, m + o],
      [w1 - o, eave, m + o],
      [xs, crest, z],
      [hipped, crest, z],
    ],
    under,
  )
  slates(
    f,
    [
      [e + o, eave, m + o],
      [verge, eave, m + o],
      [verge, crest, z],
      [xe, crest, z],
    ].map((p) => [Math.min(p[0], verge), p[1], p[2]] as XYZ),
    under,
  )
  slates(
    f,
    [
      [w0 - o, eave, n - o],
      [verge, eave, n - o],
      [verge, crest, z],
      [hipped, crest, z],
    ],
    under,
  )
  slates(
    f,
    [
      [w0 - o, eave, m + o],
      [w0 - o, eave, n - o],
      [hipped, crest, z],
    ],
    under,
  )
  const south = wing + 0.12
  slates(
    f,
    [
      [w1 - o, eave, south],
      [wx, wy, south],
      [wx, wy, z],
      [xs, crest, z],
      [w1 - o, eave, zAt(eave)],
    ],
    under,
  )
  slates(
    f,
    [
      [e + o, eave, south],
      [wx, wy, south],
      [wx, wy, z],
      [xe, crest, z],
      [e + o, eave, zAt(eave)],
    ],
    under,
  )
  limed(f, [w0 - o, eave + 0.02, m + o], [hipped, crest, z])
  limed(f, [w0 - o, eave + 0.02, n - o], [hipped, crest, z])
  ridged(f, [hipped, crest, z], [xs, crest, z])
  ridged(f, [xe, crest, z], [verge, crest, z])
  ridged(f, [wx, wy, south], [wx, wy, z])
  for (const [a, b] of [
    [
      [wx, wy, south],
      [w1 - o, eave, south],
    ],
    [
      [wx, wy, south],
      [e + o, eave, south],
    ],
    [
      [verge, crest, z],
      [verge, eave, n - o],
    ],
  ] as [XYZ, XYZ][]) {
    limed(f, a, b, 0.06)
    f.use('plaster', paint)
    f.bar([a[0], a[1] - 0.1, a[2]], [b[0], b[1] - 0.1, b[2]], 0.03, 0.12)
  }
  rafters(f, [10.9, 11.4, 11.9, 12.4, 12.9, 13.4], eave, m + o, k)
  f.at(0, 0, 0, 90, () =>
    rafters(
      f,
      [-6.9, -6.4, -5.9, -5.4, -4.9, -4.4, -3.9, -3.4, -2.9, -2.4, -1.9, -1.4, -0.9, -0.4],
      eave,
      -(w1 - o),
      g,
    ),
  )
}

function pots(f: Form) {
  // Laurel in a tub before the window, and the box under the lath work.
  f.use('plaster', 0xa9aca4)
  f.box(-1.05, 0, -6.92, 0.9, 0.44, 0.36, 0.012)
  f.use('stone', 0x4b3b2c)
  f.box(-1.05, 0.4, -6.92, 0.82, 0.02, 0.28)
  f.use('wood', 0x7a6f5e)
  f.box(-2.95, 0, -5.75, 0.36, 0.34, 0.36, 0.012)
  f.use('stone', 0x4b3b2c)
  f.box(-2.95, 0.3, -5.75, 0.3, 0.02, 0.3)
  f.use('wood', 0x5c5142)
  f.tube(
    [
      [-2.95, 0.3, -5.75],
      [-2.94, 0.8, -5.76],
      [-2.95, 1.35, -5.75],
    ],
    0.02,
    7,
  )
  shrub(f, {
    x: -2.95,
    z: -5.75,
    y: 1.15,
    rx: 0.36,
    rz: 0.36,
    h: 0.8,
    square: 2,
    crown: 0.5,
    foot: 0.55,
    leaf: 0.055,
    density: 700,
  })
  // Cask that catches the water of the front gutter.
  f.use('wood', 0x7b6c5a)
  f.lathe(
    -0.62,
    0.32,
    [
      [-0.02, 0.17],
      [0.16, 0.2],
      [0.34, 0.17],
      [0.34, 0.15],
      [0.3, 0.15],
      [0.3, 0],
    ],
    20,
  )
  f.use('metal', 0x55504a)
  for (const [y, r] of [
    [0.06, 0.189],
    [0.26, 0.19],
  ])
    f.lathe(
      -0.62,
      0.32,
      [
        [y - 0.015, r],
        [y - 0.015, r + 0.005],
        [y + 0.015, r + 0.005],
      ],
      20,
    )
  rubble(f, -8.4, 0, 0.3, 0.2, 0.08, 0)
}

// Iron guards and round gratings of the young chestnuts on the avenue (A45629, plate
// II-55). The trees are planted by `outerTrees`.
function treeGuards(f: Form) {
  for (const [x, z] of berryTrees)
    f.at(x, 0, z, (x * 37) % 40, () => {
      f.use('metal', 0x2f3130)
      const reach = (y: number) => 0.17 + 0.17 * Math.max(0, 1 - y / 0.55) ** 2
      const n = 10
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n
        const foot = [0, 0.08, 0.2, 0.36, 0.55, 1.2, 1.96].map((y): XYZ => [
          reach(y) * Math.cos(a),
          y,
          reach(y) * Math.sin(a),
        ])
        // The heads bend out into spikes.
        const head: XYZ = [0.225 * Math.cos(a), 2.07, 0.225 * Math.sin(a)]
        f.tube([...foot, head], (t) => (t > 0.97 ? 0.003 : 0.0085), 5)
      }
      for (const y of [0.1, 0.62, 1.13, 1.64, 1.94])
        f.lathe(
          0,
          0,
          [
            [y - 0.012, reach(y) - 0.004],
            [y - 0.012, reach(y) + 0.006],
            [y + 0.012, reach(y) + 0.006],
            [y + 0.012, reach(y) - 0.004],
          ],
          24,
        )
      // Cast grating: rings joined by short spokes, level with the gravel.
      f.use('metal', 0x5c5a52)
      for (let i = 0; i < 9; i++) {
        const r = 0.34 + i * 0.062
        f.lathe(
          0,
          0,
          [
            [0.002, r],
            [0.013, r],
            [0.013, r + 0.024],
            [0.002, r + 0.024],
          ].map(([y, q]): [number, number] => [y, q]),
          40,
        )
      }
      for (let i = 0; i < 36; i++) {
        const a = (i * Math.PI) / 18,
          [from, wide] = i % 3 ? [0.52, 0.012] : [0.34, 0.022]
        f.bar(
          [from * Math.cos(a), 0.007, from * Math.sin(a)],
          [0.87 * Math.cos(a), 0.007, 0.87 * Math.sin(a)],
          wide,
          0.012,
        )
      }
      // Frame of the grating, then the foot of the trunk, which spreads into dark soil.
      f.lathe(
        0,
        0,
        [
          [0, 0.87],
          [0.018, 0.87],
          [0.018, 0.905],
          [0, 0.905],
        ],
        48,
      )
      f.use('stone', 0x4a4136)
      f.lathe(
        0,
        0,
        [
          [0.006, 0.35],
          [0.03, 0.2],
          [0.035, 0],
        ],
        24,
      )
      f.use('wood', 0x6b6057)
      f.standing(() =>
        f.lathe(
          0,
          0,
          [
            [0, 0.19],
            [0.05, 0.155],
            [0.14, 0.13],
            [0.3, 0.113],
            [0.46, 0.1],
            [0.5, 0.07],
          ],
          18,
          0.06,
          5,
        ),
      )
    })
}

export function berryCourt(f: Form) {
  treeGuards(f)
  dovecote(f)
  trough(f)
  washer(f)
  pergola(f)
  fence(f)
  tables(f)
  pots(f)
  for (const { l, r, end } of berrySheds) shed(f, l, r, end)
  secondHouse(f)
}

export function berryGarden() {
  // Young climbers of the first summer: on the lath work, at the corner and by the window.
  group(-1.0, 0, -7.12, 0, () => {
    climber(-0.06, 0.42, 0, 0.32, 1.5, 0.12)
    climber(0.26, 0.42, 0, 0.24, 1.95, 0.12)
  })
  group(-0.42, 0, 0.09, 0, () => climber(0, 0.02, 0, 0.34, 2.05, 0.1))
  group(0.09, 0, -0.18, -90, () => climber(0, 0.02, 0, 0.2, 1.1, 0.1))
  // Roses behind the fence, east of the cart gate (plate II-55).
  for (const [x, z, r, h] of [
    [10.3, -1.9, 0.5, 1.3],
    [10.9, -1.2, 0.5, 1.1],
    [11.7, -1.9, 0.6, 1.4],
    [12.8, -1.4, 0.5, 1.0],
  ])
    mound(x, z, r, { y: 0, rim: 0.1, rise: h, drop: 0.05, flowers: 'mixed' })
}
