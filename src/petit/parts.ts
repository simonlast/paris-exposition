import * as T from 'three'
import type { Finish, XYZ } from '../cours/form.ts'
import { arc, along, curve, lobe, run, type Mason as Italian, type Point } from '../italy/mould.ts'
import { level, order } from './plan.ts'

// The shared moulding tools, with the finishes of the district.
export type Mason = Italian & { use(finish: Finish, colour?: number, scale?: number): unknown }

// Limestone greyed by coal smoke. Undersides and hollows keep the soot, and
// edges washed by rain stay pale (A46338S, A47920).
export const tone = {
  wall: 0xafaca0,
  pale: 0xbab6aa,
  low: 0x9f9b91,
  deep: 0x75736a,
  step: 0xb1ada2,
  iron: 0x23241f,
  gilt: 0xb08b3e,
  dark: 0x15181a,
  lead: 0x6f7476,
}
export const rect = (l: number, b: number, r: number, t: number) => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]
// Channelled masonry: flat courses with a square groove between them.
export function courses(y0: number, y1: number, pitch: number, cut = 0.035, gap = 0.045): Point[] {
  const n = Math.max(1, Math.round((y1 - y0) / pitch)),
    h = (y1 - y0) / n
  const out: Point[] = [[0, y0]]
  for (let i = 1; i <= n; i++) {
    const y = y0 + h * i
    out.push([0, y - gap], [-cut, y - gap + 0.012], [-cut, y - 0.012], [0, y])
  }
  return out
}
// Sweep a section round the axis of an arch. Section points are [radius, z],
// from the outside inwards, with the face on the left of the way it runs.
export function hoop(f: Mason, y: number, section: Point[], from: number, to: number, n: number) {
  const faces = section.slice(1).map(([r, z], j) => {
    const [q, w] = section[j]
    const l = Math.hypot(r - q, z - w) || 1
    return [(z - w) / l, -(r - q) / l]
  })
  const blend = (j: number, k: number) => {
    const a = faces[j],
      b = faces[k]
    if (!b || a[0] * b[0] + a[1] * b[1] < 0.8) return a
    const l = Math.hypot(a[0] + b[0], a[1] + b[1])
    return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]
  }
  const at = (a: number, [r, z]: Point): XYZ => [r * Math.cos(a), y + r * Math.sin(a), z]
  let across = 0
  for (let j = 0; j < faces.length; j++) {
    const [p, q] = [section[j], section[j + 1]]
    const [lo, hi] = [blend(j, j - 1), blend(j, j + 1)]
    const wide = Math.hypot(q[0] - p[0], q[1] - p[1])
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n,
        b = from + ((to - from) * (i + 1)) / n
      const nrm = (t: number, m: number[]) => new T.Vector3(m[0] * Math.cos(t), m[0] * Math.sin(t), m[1])
      const [u, v] = [a * section[0][0], b * section[0][0]]
      const P = [at(a, p), at(a, q), at(b, q), at(b, p)] as const
      const N = [nrm(a, lo), nrm(a, hi), nrm(b, hi), nrm(b, lo)]
      // Turned by whichever way the arch runs, so that the face looks out.
      const face = new T.Vector3(...P[1])
        .sub(new T.Vector3(...P[0]))
        .cross(new T.Vector3(...P[3]).sub(new T.Vector3(...P[0])))
      const out = face.dot(N[0]) > 0
      const U = [
        [u, across],
        [u, across + wide],
        [v, across + wide],
        [v, across],
      ]
      const tri = (i0: number, i1: number, i2: number) =>
        f.tri(P[i0], P[i1], P[i2], [N[i0], N[i1], N[i2]], [...U[i0], ...U[i1], ...U[i2]])
      if (out) (tri(0, 1, 2), tri(0, 2, 3))
      else (tri(0, 2, 1), tri(0, 3, 2))
    }
    across += wide
  }
}
const torus = (y: number, r: number, h: number, n = 7) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / n
    return [y + h / 2 + (h / 2) * Math.sin(a), r + (h / 2) * Math.cos(a)]
  })

// A smooth shaft on an attic base, with the garlanded Ionic capital whose four
// horns turn outwards (album images 28, 33, 36).
export function column(f: Mason, x: number, z: number, turn = 0) {
  const { block, base, capital, architrave } = level
  const { foot, neck } = order
  f.at(x, 0, z, turn, () => {
    f.use('stone', tone.pale)
    f.box(0, block, 0, 1.4, 0.13, 1.4, 0.012)
    f.lathe(
      0,
      0,
      [
        ...torus(block + 0.13, 0.6, 0.14),
        [block + 0.275, 0.6],
        [block + 0.3, 0.59],
        ...torus(block + 0.3, 0.57, 0.08, 5),
        [base - 0.03, 0.585],
        [base, foot],
      ],
      32,
    )
    const h = capital - base
    f.use('stone', tone.wall)
    f.lathe(
      0,
      0,
      Array.from({ length: 11 }, (_, i) => {
        const t = i / 10
        return [base + h * t, foot - (foot - neck) * Math.max(0, (t - 0.25) / 0.75) ** 1.6]
      }),
      32,
    )
    capitalOf(f, capital, architrave - capital, neck)
  })
}
function volute(f: Mason, r: number, thick: number) {
  // A spiral fillet on a dished disc, seen from both sides of the horn.
  for (const face of [0, 180])
    f.at(0, 0, 0, face, () => {
      const hand = face ? -1 : 1
      const points: XYZ[] = Array.from({ length: 27 }, (_, i) => {
        const t = i / 26,
          a = Math.PI / 2 - hand * t * 1.9 * 2 * Math.PI,
          q = r * (1 - 0.82 * t)
        return [q * Math.cos(a), q * Math.sin(a), thick * (0.86 + 0.25 * t)]
      })
      const disc = arc(0, 0, r, 0, 2 * Math.PI, 18).slice(0, -1)
      f.slab(disc, 0, thick * 0.72)
      f.tube(points, (t) => r * (0.13 - 0.05 * t), 5)
      lobe(f, 0, 0, thick * 0.72, r * 0.22, r * 0.22, thick * 0.6, 8, 2)
    })
}
export function capitalOf(f: Mason, y: number, h: number, r: number) {
  f.use('stone', tone.pale)
  f.lathe(
    0,
    0,
    [
      ...torus(y - 0.03, r + 0.01, 0.06, 5),
      [y + 0.035, r],
      [y + 0.2, r + 0.01],
      [y + 0.27, r + 0.09],
      [y + 0.36, r + 0.13],
      [y + 0.4, r + 0.05],
      [y + h - 0.13, r + 0.05],
    ],
    28,
  )
  for (let i = 0; i < 16; i++)
    f.at(0, 0, 0, i * 22.5, () => lobe(f, 0, y + 0.29, r + 0.07, 0.062, 0.085, 0.06, 6, 2))
  // Horns at the four corners.
  for (let q = 0; q < 4; q++)
    f.at(0, 0, 0, 45 + q * 90, () => f.at(0, y + 0.29, r + 0.21, 90, () => volute(f, 0.2, 0.09)))
  // Hollow-sided abacus.
  const half = 0.72,
    dip = 0.13
  const path = [0, 1, 2, 3].flatMap((q) =>
    Array.from({ length: 9 }, (_, i): Point => {
      const t = i / 4.5 - 1 + 0.11
      const [a, b] = [t * half * 0.94, half - dip * (1 - t * t)]
      const s = (q * Math.PI) / 2
      return [a * Math.cos(s) + b * Math.sin(s), -a * Math.sin(s) + b * Math.cos(s)]
    }),
  )
  run(
    f,
    path,
    [
      [-0.3, y + h - 0.17],
      [-0.06, y + h - 0.16],
      [0, y + h - 0.1],
      [0.02, y + h - 0.03],
      [0.02, y + h],
      [-0.4, y + h + 0.001],
    ],
    true,
  )
  // A rose on each face, and garlands of flowers hung from horn to horn.
  for (let q = 0; q < 4; q++)
    f.at(0, 0, 0, q * 90, () => {
      for (let k = 0; k < 5; k++) {
        const a = (k * 2 * Math.PI) / 5
        lobe(
          f,
          0.055 * Math.cos(a),
          y + h - 0.1 + 0.055 * Math.sin(a),
          half - dip - 0.03,
          0.05,
          0.05,
          0.07,
          6,
          2,
        )
      }
      const drops = 11
      for (let k = 0; k <= drops; k++) {
        const t = (k / drops) * 2 - 1
        const sag = 0.3 * (1 - t * t)
        const size = 0.05 + 0.03 * (1 - t * t)
        const w = t * 0.4
        const out = Math.sqrt(Math.max(0, (r + 0.05) ** 2 - w * w))
        lobe(f, w, y + 0.12 - sag * 0.55, out, size, size * f.vary(0.2), size * 1.1, 6, 2)
        if (Math.abs(t) > 0.8)
          for (let j = 1; j < 4; j++)
            lobe(f, w * 1.02, y + 0.1 - j * 0.085, out, 0.045 - j * 0.006, 0.05, 0.05, 6, 2)
      }
    })
}
// Architrave, frieze and cornice, as [projection, height] from the wall below.
export const entablature = (): { architrave: Point[]; frieze: Point[]; cornice: Point[] } => {
  const { architrave: a, frieze: z, dentil: d, cornice: c } = level
  return {
    architrave: [
      [-0.5, a],
      [0, a + 0.002],
      [0, a + 0.24],
      [0.03, a + 0.25],
      [0.03, a + 0.46],
      [0.05, a + 0.47],
      ...curve([0.05, a + 0.48], [0.1, a + 0.55], -0.2, 3),
      [0.11, z],
      [0, z + 0.01],
    ],
    frieze: [
      [0, z + 0.01],
      [0, d - 0.06],
    ],
    cornice: [
      [0, d - 0.06],
      [0.04, d - 0.05],
      ...curve([0.04, d - 0.03], [0.14, d + 0.07], -0.2, 4),
      [0.15, d + 0.09],
      [0.15, d + 0.4],
      [0.24, d + 0.42],
      // Soffit of the corona, with a drip.
      [0.7, d + 0.44],
      [0.7, d + 0.41],
      [0.74, d + 0.41],
      [0.74, d + 0.7],
      [0.77, d + 0.71],
      ...curve([0.77, d + 0.73], [0.9, c - 0.05], 0.22, 5),
      [0.92, c - 0.04],
      [0.92, c],
      [0, c + 0.09],
      // Back under the parapet and the pediments, so nobody flying over looks through.
      [-0.75, c + 0.091],
    ],
  }
}
export function modillions(f: Mason, path: Point[], closed = false) {
  const y = level.dentil
  f.use('stone', tone.pale)
  along(f, path, y + 0.17, 0.15, 0.37, () => f.box(0, 0, 0.24, 0.19, 0.24, 0.48, 0.012), closed)
  // Fine row of beads and eggs beneath.
  along(f, path, y + 0.035, 0.085, 0.13, () => lobe(f, 0, 0, 0, 0.042, 0.055, 0.045, 5, 1), closed)
}
export function crown(f: Mason, path: Point[]) {
  const e = entablature()
  f.use('stone', tone.pale)
  run(f, path, e.architrave)
  f.use('stone', tone.wall)
  run(f, path, e.frieze)
  f.use('stone', tone.pale)
  run(f, path, e.cornice)
  modillions(f, path)
}
// The two-handled vase of the parapet, on its post with a wreath.
export function urn(f: Mason, x: number, z: number, turn = 0, y = level.post) {
  f.at(x, y - level.post, z, turn, () => {
    const { parapet, post } = level
    f.use('stone', tone.pale)
    run(
      f,
      [
        [-0.44, -0.44],
        [-0.44, 0.44],
        [0.44, 0.44],
        [0.44, -0.44],
      ],
      [
        [0.08, parapet - 0.12],
        [0.08, parapet - 0.02],
        [0, parapet + 0.02],
        [0, post - 0.2],
        [0.06, post - 0.16],
        [0.06, post - 0.08],
        [-0.06, post - 0.02],
        [-0.4, post],
      ],
    )
    for (const [side, face] of [
      [0, 0.44],
      [90, 0.44],
      [-90, 0.44],
    ])
      f.at(0, parapet + 0.55, 0, side, () => {
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * 2 * Math.PI
          lobe(f, 0.2 * Math.cos(a), 0.27 * Math.sin(a), face, 0.055, 0.055, 0.05, 6, 2)
        }
      })
    const u = post
    f.lathe(
      0,
      0,
      [
        [u, 0.36],
        [u + 0.07, 0.36],
        [u + 0.09, 0.3],
        [u + 0.16, 0.2],
        [u + 0.2, 0.17],
        [u + 0.22, 0.22],
        [u + 0.25, 0.22],
        [u + 0.27, 0.18],
      ],
      18,
    )
    // Gadrooned belly under a flat band.
    f.lathe(
      0,
      0,
      [
        [u + 0.27, 0.18],
        [u + 0.33, 0.28],
        [u + 0.44, 0.35],
        [u + 0.58, 0.37],
      ],
      48,
      0.05,
      12,
    )
    f.lathe(
      0,
      0,
      [
        [u + 0.58, 0.39],
        [u + 0.62, 0.41],
        [u + 0.66, 0.39],
        [u + 0.66, 0.36],
        [u + 0.86, 0.38],
        [u + 0.95, 0.44],
        [u + 1, 0.51],
        [u + 1.05, 0.52],
        [u + 1.08, 0.5],
        [u + 1.09, 0.4],
        [u + 1.14, 0.33],
        [u + 1.24, 0.2],
        [u + 1.27, 0.24],
        [u + 1.31, 0.24],
        [u + 1.34, 0.16],
        [u + 1.4, 0.18],
        [u + 1.5, 0.15],
        [u + 1.56, 0.08],
        [u + 1.63, 0.1],
        [u + 1.72, 0.06],
        [u + 1.8, 0.005],
      ],
      18,
    )
    for (const s of [-1, 1]) {
      const loop: XYZ[] = Array.from({ length: 15 }, (_, i) => {
        const t = i / 14
        const a = -0.9 + t * 4.1
        const q = 0.17 * (1 - 0.35 * t)
        return [s * (0.44 + q * Math.cos(a) + 0.03 * t), u + 0.82 + 0.02 * t + q * 1.5 * Math.sin(a), 0]
      })
      f.tube(loop, (t) => 0.035 - 0.012 * t, 6)
    }
  })
}
export function baluster(f: Mason, x: number, z: number) {
  const y = level.parapet + 0.08,
    h = level.coping - 0.17 - y
  f.lathe(
    x,
    z,
    [
      [0, 0.075],
      [0.1, 0.075],
      [0.14, 0.05],
      [0.3, 0.095],
      [0.42, 0.088],
      [0.72, 0.045],
      [0.8, 0.06],
      [0.86, 0.045],
      [0.9, 0.075],
      [1, 0.075],
    ].map(([t, r]) => [y + h * t, r]),
    9,
  )
}
// Wrought scrolls: one spiral from its eye outwards, then a free tail.
export function curl(
  f: Mason,
  x: number,
  y: number,
  r: number,
  turns: number,
  start: number,
  hand: number,
  thick = 0.014,
  n = 20,
) {
  f.tube(
    Array.from({ length: n + 1 }, (_, i): XYZ => {
      const t = i / n
      const a = start + hand * turns * 2 * Math.PI * t
      const q = r * (1 - 0.86 * t)
      return [x + q * Math.cos(a), y + q * Math.sin(a), 0]
    }),
    (t) => thick * (1.15 - 0.4 * t),
    4,
  )
  lobe(f, x, y, -thick, r * 0.2, r * 0.2, thick * 2.4, 6, 1)
}
// One balcony panel (album images 33 and 71): a rose in the middle, large
// scrolls running out from it and small ones filling the corners.
export function grille(f: Mason, w: number, h: number) {
  f.use('metal', tone.iron)
  for (const y of [0, 0.09, h - 0.09]) f.box(0, y, 0, w, 0.022, 0.022)
  f.box(0, h - 0.025, 0, w, 0.03, 0.05)
  for (const s of [-1, 1]) {
    f.box(s * (w / 2 - 0.012), 0, 0, 0.024, h, 0.024)
    f.box(s * (w / 2 - 0.075), 0.09, 0, 0.016, h - 0.18, 0.016)
    const k = (w / 2 - 0.09) / 1.1
    const m = h / 2
    curl(f, s * 0.3 * k, m + 0.05, 0.27 * k, 1.7, s > 0 ? Math.PI * 0.9 : Math.PI * 0.1, -s, 0.016, 26)
    curl(f, s * 0.8 * k, m - 0.05, 0.27 * k, 1.7, s > 0 ? Math.PI * 1.1 : -Math.PI * 0.1, s, 0.016, 26)
    curl(f, s * 0.56 * k, h - 0.24, 0.12 * k, 1.3, -Math.PI / 2, s, 0.011, 14)
    curl(f, s * 0.52 * k, 0.22, 0.11 * k, 1.3, Math.PI / 2, s, 0.011, 14)
    curl(f, s * 1.0 * k, h - 0.23, 0.09 * k, 1.2, -Math.PI / 2, -s, 0.01, 12)
    curl(f, s * 0.12 * k, 0.24, 0.1 * k, 1.2, Math.PI / 2, -s, 0.01, 12)
    f.tube(
      [
        [0, 0.1, 0],
        [s * 0.18 * k, 0.17, 0.012],
        [s * 0.45 * k, 0.34, 0.012],
        [s * 0.62 * k, 0.62, 0.012],
        [s * 0.85 * k, h - 0.14, 0],
      ],
      0.012,
      4,
    )
    // Leaves lap over the joints.
    for (const [a, b, t] of [
      [0.42, 0.33, 0.6],
      [0.62, 0.63, 1.2],
      [0.2, 0.2, 0.3],
      [0.95, 0.35, 2],
    ])
      f.at(s * a * k, (b * h) / 1.08, 0.01, 0, () => {
        const c = Math.cos(t) * s,
          d = Math.sin(t)
        for (const q of [-1, 0, 1])
          lobe(f, c * 0.05 + q * d * 0.028, d * 0.05 - q * c * 0.028, 0, 0.03, 0.03, 0.016, 5, 1)
      })
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    lobe(f, 0.06 * Math.cos(a), h * 0.5 + 0.06 * Math.sin(a), 0, 0.045, 0.045, 0.03, 6, 1)
  }
  lobe(f, 0, h * 0.5, 0.01, 0.035, 0.035, 0.04, 6, 2)
}
