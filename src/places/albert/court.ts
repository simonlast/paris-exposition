import { Matrix4, Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { paper } from '../../kit/paintings.ts'
import {
  bed,
  benches,
  borders,
  lamps,
  log,
  piers,
  pierSpots,
  strays,
  wall,
  type P2,
} from './courtPlan.ts'
import { frames } from './plan.ts'

// The flower court (A46203S, A46204S, A45446S, A48001S, A46140S): a round bed
// with a sunken basin and a glazed vase, brick borders, jars on piers, benches
// and gas lamps. The elephants are casts, see sculptureSites.ts.
const both = [-1, 1]
export const courtFrame = () =>
  new Matrix4()
    .makeRotationY((-frames.XI.bearing * Math.PI) / 180)
    .setPosition(frames.XI.x, 0, frames.XI.z)

const pink = 0x86807a
const ring = (r: number, n: number, from = 0, to = 2 * Math.PI) =>
  Array.from({ length: n + 1 }, (_, i): P2 => {
    const a = from + ((to - from) * i) / n
    return [bed.x + r * Math.sin(a), bed.z + r * Math.cos(a)]
  })

// Open brickwork: two courses of grey blocks laid with a gap of a thumb's breadth at
// every joint, so the light comes through, under a course of pinkish brick (A45449).
function border(f: Form, line: readonly P2[]) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    f.at(
      (a[0] + b[0]) / 2,
      0,
      (a[1] + b[1]) / 2,
      (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
      () => {
        const n = Math.max(1, Math.round(l / 0.27)),
          w = l / n,
          gap = 0.034
        for (const row of [0, 1])
          for (let k = 0; k < n + row; k++) {
            // Half blocks close the ends of the upper course.
            const from = Math.max(0, (k - row / 2) * w),
              to = Math.min(l, (k + 1 - row / 2) * w)
            const [p, q] = [from + (from ? gap / 2 : 0), to - (to < l ? gap / 2 : 0)]
            if (q - p < 0.03) continue
            f.use(
              'stone',
              [0x8f8c87, 0x96928b, 0x8a8782, 0x989489][Math.floor(f.random() * 4)],
              f.vary(0.05),
            )
            f.box(
              -l / 2 + (p + q) / 2,
              row ? 0.127 : -0.03,
              0.006 * (f.random() - 0.5),
              q - p,
              row ? 0.121 : 0.155,
              0.11,
              0.004,
            )
          }
        const m = Math.max(1, Math.round(l / 0.22))
        for (let k = 0; k < m; k++) {
          f.use('stone', [0x9d8b80, 0xa7958a, 0x938279][Math.floor(f.random() * 3)], f.vary(0.08))
          f.box(
            -l / 2 + ((k + 0.5) * l) / m,
            0.25 + 0.003 * f.random(),
            0.006 * (f.random() - 0.5),
            l / m - 0.004,
            wall - 0.25,
            0.155,
            0.005,
          )
        }
      },
    )
  }
}
export const pierTop = 0.58
function pier(f: Form, x: number, z: number, w: number, tile?: number) {
  f.use('stone', pink, f.vary(0.05))
  f.box(x, 0, z, w, pierTop, w, 0.012)
  if (tile === undefined) return
  f.at(x, 0, z, tile, () => {
    // An openwork tile sunk in a square opening: a standing square with a ring in it, tied to
    // the corners by short leaves (A45405).
    const [half, y] = [0.145, 0.325],
      face = w / 2 + 0.003
    f.use('plaster', 0x232c2a)
    f.quad(
      [-half, y - half, face],
      [half, y - half, face],
      [half, y + half, face],
      [-half, y + half, face],
    )
    f.use('stone', pink)
    for (const e of both) {
      f.box(e * (half + 0.004), y - half, face, 0.012, 2 * half, 0.012, 0.002)
      f.box(0, y + e * (half + 0.004) - 0.006, face, 2 * half + 0.02, 0.012, 0.012, 0.002)
    }
    f.use('tile', 0x71867f)
    const square = (r: number) => [
      [0, y - r],
      [r, y],
      [0, y + r],
      [-r, y],
    ]
    const round = (r: number) =>
      Array.from({ length: 16 }, (_, k) => [
        r * Math.cos((k * Math.PI) / 8),
        y + r * Math.sin((k * Math.PI) / 8),
      ])
    f.slab(square(half - 0.002), face, 0.011, [square(half - 0.04)])
    f.slab(round(0.05), face, 0.011, [round(0.026)])
    for (const [e, d] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const at = (u: number, v: number) => [e * u, y + d * v]
      f.slab(
        [at(0.07, 0.07), at(0.112, 0.082), at(half - 0.002, half - 0.002), at(0.082, 0.112)],
        face,
        0.009,
      )
      f.slab([at(0.034, 0.024), at(0.056, 0.046), at(0.046, 0.056), at(0.024, 0.034)], face, 0.009)
    }
  })
}
// Outlines of the glazed pieces: height over the foot, radius.
const jar: P2[] = (
  [
    [0, 0.215],
    [0.03, 0.222],
    [0.14, 0.268],
    [0.27, 0.315],
    [0.4, 0.36],
    [0.53, 0.385],
    [0.63, 0.391],
    [0.7, 0.385],
    [0.79, 0.355],
    [0.87, 0.303],
    [0.91, 0.243],
    [0.925, 0.224],
  ] as P2[]
).map(([y, r]) => [0.8 * y, 0.8 * r])
const tall: P2[] = [
  [0, 0.118],
  [0.02, 0.12],
  [0.1, 0.143],
  [0.25, 0.183],
  [0.4, 0.211],
  [0.52, 0.22],
  [0.63, 0.217],
  [0.7, 0.2],
  [0.735, 0.178],
  [0.758, 0.145],
  [0.768, 0.124],
  [0.775, 0.118],
  [0.852, 0.116],
]
const vaseFoot = 0.828

// Round bed. Its rim stands over a sunken basin and is pierced by glazed
// tiles between stone posts.
const [rimTop, floor] = [0.43, -0.12]
function basin(f: Form) {
  const n = 48
  const band = (r0: number, r1: number, y0: number, y1: number, colour: number) => {
    const [a, b] = [ring(r0, n), ring(r1, n)]
    for (let i = 0; i < n; i++) {
      f.use('stone', colour, f.vary(0.04))
      const p = (q: P2, y: number): XYZ => [q[0], y, q[1]]
      f.quad(p(b[i], y0), p(b[i + 1], y0), p(b[i + 1], y1), p(b[i], y1))
      f.quad(p(a[i + 1], y0), p(a[i], y0), p(a[i], y1), p(a[i + 1], y1))
      f.quad(p(a[i], y1), p(b[i], y1), p(b[i + 1], y1), p(a[i + 1], y1))
      f.quad(p(a[i + 1], y0), p(b[i + 1], y0), p(b[i], y0), p(a[i], y0))
    }
  }
  band(bed.kerb - 0.11, bed.kerb, -0.02, 0.125, 0xa39b90)
  band(bed.rim, bed.rim + 0.13, rimTop - 0.085, rimTop, pink)
  // Earth behind the tiles, and the floor under a hand of water.
  f.use('stone', 0x2f2a22)
  const back = ring(bed.rim + 0.12, n)
  for (let i = 0; i < n; i++)
    f.quad(
      [back[i + 1][0], floor, back[i + 1][1]],
      [back[i][0], floor, back[i][1]],
      [back[i][0], rimTop - 0.08, back[i][1]],
      [back[i + 1][0], rimTop - 0.08, back[i + 1][1]],
    )
  f.use('stone', 0x3b4138)
  const rim = ring(bed.rim + 0.13, n)
  for (let i = 0; i < n; i++)
    f.tri([bed.x, floor, bed.z], [rim[i][0], floor, rim[i][1]], [rim[i + 1][0], floor, rim[i + 1][1]])
  const panels = 24
  for (let k = 0; k < panels; k++)
    f.at(bed.x, 0, bed.z, (k * 360) / panels, () => {
      f.use('stone', pink, f.vary(0.06))
      f.box(0, floor, -(bed.rim + 0.045), 0.095, rimTop - 0.085 - floor, 0.09, 0.006)
    })
  for (let k = 0; k < panels; k++)
    f.at(bed.x, 0, bed.z, ((k + 0.5) * 360) / panels, () =>
      tracery(
        f,
        0,
        -(bed.rim + 0.055),
        2 * (bed.rim + 0.05) * Math.tan(Math.PI / panels) - 0.085,
        floor + 0.05,
        rimTop - 0.09,
      ),
    )
}
// Openwork tile of dark green glaze: four petals round a ring.
function tracery(f: Form, x: number, z: number, w: number, y0: number, y1: number) {
  const [cx, cy, h] = [x, (y0 + y1) / 2, y1 - y0]
  f.use('tile', 0x4c6460, f.vary(0.12))
  for (const s of both) f.box(cx + s * (w / 2 - 0.012), y0, z, 0.024, h, 0.03, 0.004)
  for (const y of [y0, y1 - 0.022]) f.box(cx, y, z, w - 0.04, 0.022, 0.03, 0.004)
  const loop = (at: (a: number) => XYZ, n = 12) =>
    f.tube(
      Array.from({ length: n + 1 }, (_, i) => at((i / n) * 2 * Math.PI)),
      0.0105,
      6,
    )
  loop((a) => [cx + 0.036 * Math.cos(a), cy + 0.036 * Math.sin(a), z])
  for (const sx of both)
    for (const sy of both) {
      const [px, py] = [sx * (w / 4 + 0.004), sy * (h / 4 + 0.004)]
      const t = Math.atan2(py, px)
      const [l, q] = [Math.hypot(px, py) * 0.86, 0.03]
      loop((a) => {
        const [u, v] = [l * Math.cos(a), q * Math.sin(a)]
        return [
          cx + px + u * Math.cos(t) - v * Math.sin(t),
          cy + py + u * Math.sin(t) + v * Math.cos(t),
          z,
        ]
      }, 14)
    }
}
// Square stone foot of the vase on a planted ledge, with the same openwork below. A46203S
// and A48001S see its corner 29 and 20 degrees round, which sets it square with the walks.
const ledge = 0.4 // half its width
const ledgeTop = 0.46
function pedestal(f: Form) {
  f.at(bed.x, 0, bed.z, 0, () => {
    const half = 0.24
    f.use('stone', 0xb3a99c)
    f.box(0, 0.79, 0, 0.37, 0.038, 0.37, 0.006)
    f.box(0, 0.735, 0, 2 * half, 0.055, 2 * half, 0.006)
    f.box(0, ledgeTop - 0.05, 0, 2 * half - 0.024, 0.345, 2 * half - 0.024)
    for (const b of [0, 90, 180, 270])
      f.at(0, 0, 0, b, () => {
        // Sunk panel in a plain frame.
        f.use('stone', 0xb3a99c)
        for (const s of both)
          f.box(s * (half - 0.031), ledgeTop - 0.05, half - 0.012, 0.062, 0.335, 0.024, 0.003)
        f.box(0, ledgeTop - 0.05, half - 0.012, 2 * half - 0.124, 0.095, 0.024, 0.003)
        f.use('stone', 0xa39687, f.vary(0.05))
        f.box(0, ledgeTop, half - 0.017, 2 * half - 0.124, 0.275, 0.012)
        f.use('stone', pink)
        f.box(0, ledgeTop - 0.085, ledge - 0.04, 2 * ledge, 0.085, 0.08, 0.006)
        f.box(0, ledgeTop - 0.012, ledge - 0.095, 2 * ledge - 0.16, 0.026, 0.03, 0.004)
        for (const s of [-1, 0, 1])
          f.box(s * (ledge - 0.045), floor, ledge - 0.045, 0.075, ledgeTop - 0.085 - floor, 0.07, 0.005)
        for (const s of both)
          tracery(
            f,
            (s * (ledge - 0.045)) / 2,
            ledge - 0.045,
            ledge - 0.13,
            floor + 0.05,
            ledgeTop - 0.09,
          )
        f.use('stone', 0x2b2720)
        f.box(0, floor, ledge - 0.14, 2 * ledge - 0.27, ledgeTop - 0.1 - floor, 0.02)
      })
    // Moist earth with small ferns between the kerb and the foot (courtPlants.ts).
    f.use('stone', 0x3a3126)
    f.box(0, ledgeTop - 0.09, 0, 2 * ledge - 0.12, 0.08, 2 * ledge - 0.12)
  })
}
// Blue glazed carp that lies on the ledge and spouts into the basin. It heads
// along +z. The far two repeat the two that A46203S shows, one grey green, one pale blue.
function carp(f: Form, x: number, z: number, bearing: number, blue: boolean) {
  const [skin, wash] = blue ? [0x8f9bb8, 0x76839f] : [0x829193, 0x6c7b80]
  f.at(
    x,
    ledgeTop - 0.004,
    z,
    bearing,
    () => {
      // Along the body: place, height, half width, half height.
      const s = [
        [-0.27, 0.105, 0.012, 0.016],
        [-0.22, 0.07, 0.022, 0.024],
        [-0.16, 0.052, 0.036, 0.036],
        [-0.09, 0.054, 0.054, 0.05],
        [-0.01, 0.06, 0.068, 0.06],
        [0.07, 0.06, 0.074, 0.062],
        [0.14, 0.058, 0.07, 0.056],
        [0.2, 0.056, 0.056, 0.044],
        [0.245, 0.055, 0.044, 0.031],
        [0.268, 0.055, 0.041, 0.026],
        [0.262, 0.055, 0.028, 0.015],
        [0.21, 0.055, 0.004, 0.004],
      ]
      const [n, fine] = [36, 5]
      // A smooth curve through the measured sections, so the glaze runs unbroken.
      const at = (t: number) => {
        const i = Math.min(s.length - 2, Math.floor(t)),
          d = t - i
        const q = [-1, 0, 1, 2].map((k) => s[Math.max(0, Math.min(s.length - 1, i + k))])
        return s[0].map(
          (_, k) =>
            0.5 *
            (2 * q[1][k] +
              (q[2][k] - q[0][k]) * d +
              (2 * q[0][k] - 5 * q[1][k] + 4 * q[2][k] - q[3][k]) * d * d +
              (3 * q[1][k] - q[0][k] - 3 * q[2][k] + q[3][k]) * d ** 3),
        )
      }
      const rings = Array.from({ length: (s.length - 1) * fine + 1 }, (_, i) => {
        const [u, y, w, h] = at(i / fine)
        return Array.from({ length: n }, (_, k): XYZ => {
          const a = (k / n) * 2 * Math.PI
          // Scales as low bosses that die out towards head and tail.
          const scale = Math.max(0, 1 - ((u + 0.04) / 0.16) ** 2) * Math.max(0, Math.cos(a) + 0.4)
          const bump = 1 + 0.016 * scale * Math.cos(9 * a + (i % 4 < 2 ? 0 : Math.PI))
          return [w * bump * Math.sin(a), y + h * bump * Math.cos(a), u]
        })
      })
      const get = (i: number, k: number) =>
        rings[Math.max(0, Math.min(rings.length - 1, i))][(k + n) % n]
      const turn = (i: number, k: number) => {
        const [a, b, c, d] = [get(i - 1, k), get(i + 1, k), get(i, k - 1), get(i, k + 1)]
        const along = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
        return along.cross(new Vector3(d[0] - c[0], d[1] - c[1], d[2] - c[2])).normalize()
      }
      for (let i = 1; i < rings.length; i++) {
        f.use('tile', i > 9 * fine ? 0x2c3140 : i > 6.6 * fine ? wash : skin)
        for (let k = 0; k < n; k++) {
          const [a, b, c, d] = [get(i - 1, k), get(i, k), get(i, k + 1), get(i - 1, k + 1)]
          const [na, nb, nc, nd] = [turn(i - 1, k), turn(i, k), turn(i, k + 1), turn(i - 1, k + 1)]
          f.tri(a, b, c, [na, nb, nc])
          f.tri(a, c, d, [na, nc, nd])
        }
      }
      f.use('tile', skin)
      // Back fin in waves, tail in two lobes, and side fins.
      const fin = (
        line: number[][],
        thick: number,
        turn: number,
        px: number,
        py: number,
        pz: number,
        tilt = 0,
      ) => f.at(px, py, pz, turn, () => f.slab(line, -thick / 2, thick, [], true), tilt)
      fin(
        [
          [-0.15, 0],
          [0.14, 0],
          [0.13, 0.03],
          [0.1, 0.058],
          [0.06, 0.055],
          [0.02, 0.07],
          [-0.03, 0.062],
          [-0.07, 0.066],
          [-0.12, 0.035],
        ],
        0.014,
        90,
        0,
        0.105,
        -0.01,
      )
      fin(
        [
          [0.02, -0.02],
          [0.02, 0.03],
          [-0.05, 0.1],
          [-0.075, 0.085],
          [-0.045, 0.025],
          [-0.085, -0.02],
          [-0.07, -0.045],
        ],
        0.018,
        270,
        0,
        0.115,
        -0.27,
      )
      for (const e of both) {
        fin(
          [
            [0, 0],
            [0.03, 0.045],
            [0.09, 0.05],
            [0.11, 0.03],
            [0.05, -0.01],
          ],
          0.012,
          e < 0 ? 180 : 0,
          e * 0.055,
          0.03,
          0.12,
          0.5,
        )
        f.use('tile', 0x2a2f3a)
        f.at(e * 0.05, 0.082, 0.2, e * 90, () =>
          f.lathe(
            0,
            0,
            [
              [-0.012, 0.001],
              [-0.01, 0.01],
              [0.004, 0.011],
              [0.01, 0.002],
            ],
            10,
          ),
        )
        f.use('tile', skin)
      }
      // Lead pipe in its mouth.
      f.use('zinc', 0xb9bbb6)
      f.tube(
        [
          [0, 0.055, 0.22],
          [0, 0.052, 0.3],
          [0, 0.03, 0.345],
        ],
        0.006,
        6,
      )
    },
    0,
    0.8,
  )
}
function elephantPiers(f: Form) {
  for (const { x, z, turn } of pierSpots)
    f.at(x, 0, z, -turn, () => {
      f.use('stone', 0xab9482, f.vary(0.05))
      f.box(0, 0, 0.02, 0.33, 0.39, 0.46, 0.008)
      f.box(0, 0.385, 0.02, 0.385, 0.065, 0.53, 0.008)
    })
}
// Cast-iron gas candelabrum of the Paris streets, fluted, with a leafy
// capital under the lantern.
export function candelabrum(f: Form, x: number, z: number, h: number) {
  const k = h / 4.45,
    slim = h < 5 ? 0.76 * k : k
  f.at(x, 0, z, 0, () => {
    f.use('metal', 0x3a3029)
    f.lathe(
      0,
      0,
      [
        [0, 0.42],
        [0.05, 0.42],
        [0.06, 0.39],
        [0.1, 0.38],
        [0.12, 0.34],
        [0.16, 0.335],
        [0.18, 0.29],
        [0.24, 0.28],
        [0.27, 0.235],
        [0.34, 0.2],
        [0.4, 0.155],
        [0.43, 0.17],
        [0.46, 0.17],
        [0.48, 0.145],
        [0.54, 0.125],
      ].map(([y, r]) => [y * k, r * slim]),
      24,
    )
    f.lathe(
      0,
      0,
      [
        [0.54, 0.118],
        [1.15, 0.112],
      ].map(([y, r]) => [y * k, r * slim]),
      84,
      0.045,
      14,
    )
    f.lathe(
      0,
      0,
      [
        [1.15, 0.13],
        [1.18, 0.135],
        [1.32, 0.13],
        [1.35, 0.115],
      ].map(([y, r]) => [y * k, r * slim]),
      20,
    )
    f.lathe(
      0,
      0,
      [
        [1.35, 0.098],
        [3, 0.08],
      ].map(([y, r]) => [y * k, r * slim]),
      84,
      0.06,
      14,
    )
    f.lathe(
      0,
      0,
      [
        [3, 0.095],
        [3.03, 0.1],
        [3.06, 0.082],
        [3.1, 0.082],
        [3.27, 0.11],
        [3.3, 0.16],
        [3.34, 0.16],
        [3.36, 0.06],
        [3.45, 0.045],
        [3.52, 0.07],
        [3.56, 0.11],
        [3.6, 0.12],
      ].map(([y, r]) => [y * k, r * slim]),
      20,
    )
    for (let i = 0; i < 8; i++)
      f.at(0, 0, 0, i * 45, () => {
        f.tube(
          [
            [0, 3.09 * k, 0.09 * slim],
            [0, 3.2 * k, 0.115 * slim],
            [0, 3.27 * k, 0.155 * slim],
            [0, 3.245 * k, 0.175 * slim],
          ],
          (t) => (0.026 - 0.012 * t) * k,
          5,
        )
      })
    // Lantern: eight panes that widen upwards, a crown and a tin cap.
    const [y0, y1, r0, r1] = [3.62 * k, 4.03 * k, 0.125 * k, 0.21 * k]
    for (let i = 0; i < 8; i++) {
      const [a, b] = [i, i + 1].map((j) => (j * Math.PI) / 4)
      const p = (t: number, r: number, y: number): XYZ => [r * Math.sin(t), y, r * Math.cos(t)]
      f.use('metal', 0x3a3029)
      f.bar(p(a, r0, y0), p(a, r1, y1), 0.016 * k)
      f.bar(p(a, r1, y1), p(b, r1, y1), 0.03 * k)
      f.bar(p(a, r0, y0), p(b, r0, y0), 0.022 * k)
      f.bar(p(a, r1, y1), p(a, r1 * 1.1, y1 + 0.075 * k), 0.022 * k)
      f.use('pane', 0xd5dcd8)
      f.quad(p(a, r0, y0), p(b, r0, y0), p(b, r1, y1), p(a, r1, y1))
    }
    // Dark sheet metal in A45446S and A48004S, with a gallery of points round it.
    f.use('metal', 0x37332e)
    f.lathe(
      0,
      0,
      [
        [4.04, 0.2],
        [4.1, 0.19],
        [4.2, 0.135],
        [4.26, 0.08],
        [4.27, 0.055],
      ].map(([y, r]) => [y * k, r * k]),
      20,
    )
    f.use('metal', 0x3a3029)
    f.lathe(
      0,
      0,
      [
        [4.26, 0.07],
        [4.29, 0.075],
        [4.31, 0.05],
        [4.35, 0.045],
        [4.37, 0.065],
        [4.4, 0.05],
        [4.45, 0.004],
      ].map(([y, r]) => [y * k, r * k]),
      12,
    )
    // Mantle and its glass.
    f.use('plaster', 0xe9e4d4)
    f.lathe(
      0,
      0,
      [
        [3.66, 0.02],
        [3.78, 0.028],
        [3.86, 0.018],
        [3.9, 0.002],
      ].map(([y, r]) => [y * k, r * k]),
      8,
    )
  })
}
const rect = (u: number, y: number, w: number, h: number) => [
  [u - w / 2, y],
  [u + w / 2, y],
  [u + w / 2, y + h],
  [u - w / 2, y + h],
]
// Oak bench with a swept back, its splats pierced by ovals. It faces +z. Solved on A45449,
// A46141S and A48004S, which all make it 1.8 m long and 82 cm high at the posts.
function bench(f: Form, x: number, z: number, bearing: number, tag: boolean, oak: number) {
  const W = 0.9,
    k = 0.78 // heights below were first read a quarter too large
  f.at(x, 0, z, bearing, () => {
    const wood = () => f.use('wood', oak, f.vary(0.12))
    for (const s of both) {
      wood()
      f.box(s * W, 0, 0.24, 0.065, 0.64 * k, 0.065, 0.006)
      f.bar([s * W, 0, -0.27], [s * W, 0.98 * k, -0.36], 0.065, 0.065)
      f.lathe(
        s * W,
        -0.36,
        [
          [0.98 * k - 0.01, 0.03],
          [0.98 * k + 0.01, 0.042],
          [0.98 * k + 0.04, 0.045],
          [0.98 * k + 0.07, 0.03],
          [0.98 * k + 0.08, 0.002],
        ],
        10,
      )
      // The arm dips behind the seat's edge and rolls over at the front (A45446S).
      const arm: [number, number][] = [
        [-0.33, 0.7],
        [-0.24, 0.665],
        [-0.14, 0.64],
        [-0.04, 0.63],
        [0.06, 0.64],
        [0.16, 0.665],
        [0.25, 0.69],
        [0.32, 0.69],
        [0.36, 0.665],
        [0.365, 0.63],
        [0.34, 0.605],
        [0.31, 0.61],
      ]
      const outline = [
        ...arm.map(([v, y], i) => [v, y + (i > 7 ? 0 : 0.022)]),
        [0.3, 0.64],
        [0.24, 0.645],
        [0.16, 0.62],
        [0.06, 0.595],
        [-0.04, 0.585],
        [-0.14, 0.595],
        [-0.24, 0.62],
        [-0.33, 0.655],
      ]
      f.at(s * W, -0.635 * (1 - k), 0, 270, () => f.slab(outline, -0.034, 0.068, [], true))
      f.box(s * W, 0.14 * k, 0, 0.035, 0.05, 0.5, 0.004)
      f.box(s * W, 0.36 * k, 0, 0.04, 0.07, 0.5, 0.004)
    }
    wood()
    f.box(0, 0.14 * k, -0.02, 2 * W, 0.045, 0.035, 0.004)
    for (const v of [0.23, -0.25]) f.box(0, 0.435 * k - 0.09, v, 2 * W, 0.085, 0.03, 0.005)
    for (let i = 0; i < 4; i++) {
      wood()
      f.box(0, 0.435 * k - 0.005, 0.2 - i * 0.135, 2 * W - (i ? 0.02 : -0.04), 0.024, 0.128, 0.005)
    }
    f.at(
      0,
      0.45 * k,
      -0.29,
      0,
      () => {
        wood()
        f.box(0, 0.1 * k, 0, 2 * W - 0.05, 0.065, 0.034, 0.004)
        // Back rail: level at the posts, then up in a bow over the three splats in the middle (A45449).
        const top = (u: number) => {
          const t = Math.max(0, 1 - Math.abs(u) / (0.72 * W))
          return 0.5 * k + 0.115 * t * t * (3 - 2 * t)
        }
        const low = 0.42 * k
        const line: number[][] = [
          [-W + 0.03, low],
          [W - 0.03, low],
        ]
        for (let i = 0; i <= 28; i++) {
          const u = (W - 0.03) * (1 - i / 14)
          line.push([u, top(u)])
        }
        f.slab(line, -0.02, 0.04, [], true)
        for (let i = 0; i < 5; i++) {
          const u = ((i - 2) * 2 * W) / 5.7,
            [wide, foot] = i === 2 ? [0.078, 0.07] : [0.07, 0.054]
          wood()
          // Pointed openings. The middle splat has a round one over a long drop, and a slot below.
          const eye = (y0: number, y1: number, w: number) =>
            Array.from({ length: 16 }, (_, n) => {
              const t = (n % 8) / 8,
                side = n < 8 ? 1 : -1,
                v = side > 0 ? t : 1 - t
              return [u + side * w * Math.sin(Math.PI * v), k * (y0 + (y1 - y0) * v)]
            })
          const holes =
            i === 2
              ? [
                  eye(0.24, 0.37, 0.021),
                  rect(u, 0.385 * k, 0.013, 0.024),
                  rect(u, 0.195 * k, 0.03, 0.015),
                ]
              : [eye(0.2, 0.38, 0.024)]
          f.slab(
            [
              [u - foot, 0.155 * k],
              [u + foot, 0.155 * k],
              [u + wide, low + 0.01],
              [u - wide, low + 0.01],
            ],
            -0.01,
            0.02,
            holes,
            true,
          )
        }
        if (tag) label(f, 0, 0.545 * k, 0.024, 0.088, 0.058)
      },
      -0.1,
    )
  })
}
export const label = (f: Form, x: number, y: number, z: number, w: number, h: number) => {
  f.use('plaster', 0xe6e4da)
  f.slab(
    Array.from({ length: 18 }, (_, k) => [
      x + w * Math.cos((k * Math.PI) / 9),
      y + h * Math.sin((k * Math.PI) / 9),
    ]),
    z - 0.004,
    0.006,
  )
}
function standingLog(f: Form) {
  const { x, z, radius: r, top, ring: out } = log
  // Barked and worn smooth, nearly black. It is only slightly out of round.
  f.use('stone', 0x363b37)
  const n = 72
  const skin = Array.from({ length: n + 1 }, (_, i) => {
    const a = (i * 2 * Math.PI) / n
    const uneven = 1 + 0.018 * Math.cos(2 * a + 0.6) + 0.012 * Math.cos(5 * a + 1.9)
    return [0, 0.03, 0.3, 0.65, 0.975, 1].map((t): XYZ => {
      const w = r * uneven * (1.03 - 0.03 * t + 0.006 * Math.sin(6 * t + 3 * a)) - (t === 1 ? 0.02 : 0)
      return [x + w * Math.sin(a), top * t, z + w * Math.cos(a)]
    })
  })
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 5; k++) f.quad(skin[i][k], skin[i + 1][k], skin[i + 1][k + 1], skin[i][k + 1])
    f.tri([x, top + 0.004, z], skin[i][5], skin[i + 1][5])
  }
  f.use('plaster', 0xa39c90)
  f.lathe(
    x,
    z,
    [
      [0, out + 0.14],
      [0.1, out + 0.11],
      [0.112, out],
      [0.112, 0],
    ],
    40,
  )
  f.use('metal', 0x3c4a46)
  const post = (i: number): XYZ => [
    x + out * Math.sin((i * Math.PI) / 4 + 0.5),
    0.06,
    z + out * Math.cos((i * Math.PI) / 4 + 0.5),
  ]
  for (let i = 0; i < 8; i++) {
    const [a, b] = [post(i), post(i + 1)]
    f.bar(a, [a[0], 0.36, a[2]], 0.045, 0.045)
    f.tube(
      [
        [a[0], 0.32, a[2]],
        [(a[0] + b[0]) / 2, 0.305, (a[2] + b[2]) / 2],
        [b[0], 0.32, b[2]],
      ],
      0.004,
      4,
    )
  }
}
export function court() {
  const f = new Form(148)
  for (const line of borders) border(f, line)
  for (const p of piers) {
    if (p.holds !== 'elephant') pier(f, p.x, p.z, 0.48, p.tile)
    else {
      // Low and long under the elephants of the walk (A45446S).
      f.use('stone', pink, f.vary(0.05))
      f.box(p.x, 0, p.z, 0.7, 0.45, 0.42, 0.012)
    }
  }
  for (const p of strays) {
    f.use('stone', pink, f.vary(0.05))
    f.box(p.x, 0, p.z, 0.46 * p.scale + 0.08, p.y, 0.26 * p.scale + 0.1, 0.01)
  }
  basin(f)
  pedestal(f)
  // One at each corner of the ledge, head out. Two show in the photographs.
  for (const k of [0, 1, 2, 3])
    f.at(bed.x, 0, bed.z, -90 * k, () => carp(f, 0.35, -0.3, 210, k % 2 === 1))
  elephantPiers(f)
  standingLog(f)
  for (const b of benches)
    bench(f, b.x, b.z, b.bearing, b.tag ?? false, b.pale ? 0x7a6243 : b.worn ? 0x4e3c2a : 0x2b221b)
  for (const [x, z, h] of lamps) candelabrum(f, x, z, h)
  // Lips and dark insides of the jars.
  for (const p of piers) {
    if (p.holds !== 'jar') continue
    f.use('tile', 0x39484a)
    f.lathe(
      p.x,
      p.z,
      (
        [
          [0.915, 0.226],
          [0.925, 0.243],
          [0.942, 0.246],
          [0.952, 0.238],
          [0.945, 0.222],
          [0.9, 0.225],
          [0.8, 0.32],
          [0.5, 0.36],
        ] as P2[]
      ).map(([y, r]) => [pierTop + 0.8 * y, 0.8 * r]),
      40,
    )
  }
  f.use('tile', 0x8d9a8e)
  f.lathe(
    bed.x,
    bed.z,
    [
      [vaseFoot + 0.85, 0.116],
      [vaseFoot + 0.856, 0.112],
      [vaseFoot + 0.853, 0.104],
      [vaseFoot + 0.76, 0.1],
      [vaseFoot + 0.7, 0.18],
    ],
    36,
  )
  // The painted vase on the pier by the walk (A45446S).
  return f
}
// Glazes copied from the photographs.
export function courtGlazes() {
  turned('court-vase', tall, bed.x, vaseFoot, bed.z, 3, 0.4, 0x889089)
  for (const [i, p] of piers.entries())
    // Dark bottle green beside the sunlit wall (A46141S).
    if (p.holds === 'jar') turned('court-jar', jar, p.x, pierTop, p.z, 4, i * 1.7, 0x263130, 0xd4e6ec)
}
function turned(
  name: string,
  line: P2[],
  x: number,
  y: number,
  z: number,
  times: number,
  start: number,
  tone: number,
  dye?: number,
) {
  const p: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const sides = 60,
    fine = 4
  // A smooth curve through the measured points.
  const at = (t: number): P2 => {
    const i = Math.min(line.length - 2, Math.floor(t)),
      s = t - i
    const q = [-1, 0, 1, 2].map((k) => line[Math.max(0, Math.min(line.length - 1, i + k))])
    const mix = (k: 0 | 1) =>
      0.5 *
      (2 * q[1][k] +
        (q[2][k] - q[0][k]) * s +
        (2 * q[0][k] - 5 * q[1][k] + 4 * q[2][k] - q[3][k]) * s * s +
        (3 * q[1][k] - q[0][k] - 3 * q[2][k] + q[3][k]) * s ** 3)
    return [mix(0), mix(1)]
  }
  const rows = Array.from({ length: (line.length - 1) * fine + 1 }, (_, i) => at(i / fine))
  const top = line.at(-1)![0]
  for (const [h, r] of rows)
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * 2 * Math.PI + start
      p.push(x + r * Math.sin(a), y + h, z + r * Math.cos(a))
      uv.push((k / sides) * times, h / top)
    }
  for (let j = 1; j < rows.length; j++)
    for (let k = 0; k < sides; k++) {
      const a = (j - 1) * (sides + 1) + k,
        b = a + sides + 1
      index.push(a, a + 1, b + 1, a, b + 1, b)
    }
  paper(name, p, uv, index, { tone, dye, glaze: true })
}
