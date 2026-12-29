import type { Form, XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { plate } from '../outer/espagneTile.ts'
import {
  barrier,
  chapelRail,
  floor,
  inner,
  lastPew,
  maquette,
  retable,
  sanctuary,
  table,
} from './eglisePlan.ts'

// What stands in the village church. The choir follows plate CNAM-II-25: the altar with its
// striped cloth, the posts round Desvallières's panels, the iron rail by his brother Richard,
// the branched lamps and the model of the church. The small statues, the chasuble and the
// hangings of the exhibition are left out until they can be taken from a better plate. Pews and
// chapel altars follow small photographs in the ministry's library (notices 00159593 to 630).
const iron = 0x25221f
const oak = 0x5a4431
const dim = 0.82

export function pew(f: Form, { x, z, w, d }: { x: number; z: number; w: number; d: number }) {
  const y = floor
  const back = z + d / 2 - 0.02
  for (const s of [-1, 0, 1]) {
    if (!s && w < 3) continue
    const at = x + s * (w / 2 - 0.03)
    f.use('wood', oak, dim * f.vary(0.06))
    f.box(at, y, z - d / 2 + 0.03, 0.045, 0.43, 0.045, 0.005)
    f.box(at, y, back, 0.05, z > -3.5 ? 0.82 : 0.92, 0.045, 0.005)
    f.box(at, y + 0.12, z, 0.03, 0.04, d - 0.07, 0.004)
    f.box(at, y + 0.38, z, 0.03, 0.05, d - 0.07, 0.004)
  }
  f.use('wood', oak, dim * 1.08)
  for (const k of [-1, 0, 1]) f.box(x, y + 0.43, z + k * 0.135 - 0.01, w, 0.026, 0.128, 0.006)
  if (z > -3.5) {
    // The last row has a plain closed back and a pale rail under the seat (A47901SX).
    f.use('wood', oak, dim)
    f.box(x, y + 0.53, back, w, 0.27, 0.03, 0.006)
    f.box(x, y + 0.79, back, w, 0.035, 0.05, 0.008)
    f.use('wood', 0xa39783, dim)
    f.box(x, lastPew.rail, back + 0.013, w - 0.02, 0.043, 0.02, 0.004)
    return
  }
  // An open back of upright slats between two rails.
  f.use('wood', oak, dim)
  f.box(x, y + 0.9, back, w, 0.09, 0.036, 0.008)
  f.box(x, y + 0.56, back, w, 0.05, 0.03, 0.006)
  const n = Math.round(w / 0.13)
  for (let i = 1; i < n; i++) {
    f.use('wood', oak, dim * f.vary(0.08))
    f.box(x - w / 2 + (i * w) / n, y + 0.6, back, 0.034, 0.31, 0.016, 0.003)
  }
}
// The bar across the aisle and the notice "Prenez la droite" on its post (A47901SX).
export function closed(f: Form) {
  const { z, bar, post, board } = barrier
  f.use('wood', 0xcfc6b2)
  f.box((bar.l + bar.r) / 2, bar.y, z, bar.r - bar.l, 0.042, 0.03, 0.004)
  f.use('wood', oak, dim)
  f.box(post, floor, z + 0.022, 0.032, board.t - 0.03 - floor, 0.022, 0.003)
  f.box(post, floor, z + 0.022, 0.26, 0.04, 0.05, 0.005)
  f.box(post, floor, z + 0.03, 0.05, 0.04, 0.3, 0.005)
  f.use('plaster', 0xe9e6dc)
  f.box((board.l + board.r) / 2, board.b, z + 0.038, board.r - board.l, board.t - board.b, 0.01, 0.002)
}
export function choirThings(f: Form) {
  altar(f)
  panels(f)
  rail(f)
  for (const s of [-1, 1]) branches(f, s * 1.9)
  radiator(f)
  model(f)
}
const stripes = [0.03, 0.075, 0.1, 0.16]
function altar(f: Form) {
  const { x, half, front, back, top } = table
  const base = sanctuary.stage.level
  const mid = (front + back) / 2,
    deep = front - back
  f.use('wood', 0x4c3c2e, dim)
  for (const s of [-1, 1])
    f.box(x + s * (half - 0.22), base, mid, 0.3, top - base - 0.12, deep - 0.08, 0.01)
  f.box(x, base, mid - 0.06, 2 * half - 0.6, top - base - 0.12, deep - 0.22, 0.006)
  // The long relief by Dubos is a picture. Here is the frame that holds it.
  f.use('stone', 0xb7a88d, dim)
  for (const y of [0.72, 1.22]) f.box(x, y, front - 0.06, 1.56, 0.035, 0.05, 0.006)
  for (const s of [-1, 1]) f.box(x + s * 0.765, 0.72, front - 0.06, 0.035, 0.53, 0.05, 0.006)
  f.use('wood', 0x57432f, dim)
  f.box(x, top - 0.12, mid, 2 * half, 0.1, deep, 0.01)
  // The cloth: over the top, a short fall in front and long ends, with woven stripes.
  const linen = 0xe8e2d2
  f.use('plaster', linen, 0.95)
  f.box(x, top - 0.018, mid, 2 * half + 0.05, 0.022, deep + 0.05, 0.009)
  const fall = (a: P, b: P, drop: number, seed: number) => {
    const n = 44,
      long = Math.hypot(b[0] - a[0], b[1] - a[1]),
      [dx, dz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    const at = (i: number, v: number): XYZ => {
      const t = (i * long) / n
      const wave = 0.012 * Math.min(1, v * 5) * Math.sin(t * 13 + seed + 1.4 * Math.sin(3 * t))
      return [a[0] + dx * t - dz * (0.005 + wave), top - v, a[1] + dz * t + dx * (0.005 + wave)]
    }
    const lines = [0.004, drop - 0.2, ...stripes.map((k) => drop - k).reverse(), drop].sort(
      (p, q) => p - q,
    )
    for (let k = 1; k < lines.length; k++) {
      const band = lines[k] > drop - 0.17 && k % 2 === 1
      f.use('plaster', band ? 0x8f7350 : linen, band ? 0.9 : 0.95)
      const rows = Math.max(1, Math.round((lines[k] - lines[k - 1]) / 0.12))
      for (let r = 0; r < rows; r++) {
        const [p, q] = [r / rows, (r + 1) / rows].map(
          (t) => lines[k - 1] + (lines[k] - lines[k - 1]) * t,
        )
        for (let i = 0; i < n; i++) f.quad(at(i, q), at(i + 1, q), at(i + 1, p), at(i, p))
      }
    }
  }
  const [l, r] = [x - half - 0.025, x + half + 0.025]
  const [F, B] = [front + 0.025, back - 0.025]
  fall([l, F], [r, F], 0.2, 0)
  fall([l, B], [l, F], 0.72, 2)
  fall([r, F], [r, B], 0.72, 5)
  // Three cards on the altar and the tabernacle with its small curtain.
  for (const [c, w] of [
    [-0.62, 0.34],
    [0.62, 0.5],
    [1.12, 0.36],
  ] as const)
    f.at(
      c,
      top,
      -12.98,
      0,
      () => {
        f.use('wood', 0xcdbb94, dim)
        plate(
          f,
          [
            [-w / 2 + 0.02, 0],
            [w / 2 - 0.02, 0],
            [w / 2, 0.25],
            [0, 0.29],
            [-w / 2, 0.25],
          ],
          0,
          0.018,
        )
        f.use('plaster', 0xe9e4d6, 0.95)
        plate(
          f,
          [
            [-w / 2 + 0.05, 0.03],
            [w / 2 - 0.05, 0.03],
            [w / 2 - 0.03, 0.225],
            [0, 0.26],
            [-w / 2 + 0.03, 0.225],
          ],
          0.02,
          0,
        )
      },
      -0.16,
    )
  f.use('wood', 0x3f3126, dim)
  f.box(0.08, top, -13.12, 0.62, 0.44, 0.34, 0.01)
  f.use('plaster', 0xe4dccb, 0.95)
  for (const s of [-1, 1])
    f.at(0.08 + s * 0.15, top, -12.94, 0, () =>
      plate(
        f,
        s < 0
          ? [
              [-0.13, 0.02],
              [0.0, 0.02],
              [0.12, 0.4],
              [-0.13, 0.4],
            ]
          : [
              [0, 0.02],
              [0.13, 0.02],
              [0.13, 0.4],
              [-0.12, 0.4],
            ],
        0,
        0,
      ),
    )
  // A low cross.
  f.use('metal', 0x6d5a34)
  f.box(0.08, top + 0.44, -13.05, 0.12, 0.03, 0.09, 0.004)
  f.box(0.08, top + 0.47, -13.05, 0.022, 0.34, 0.016, 0.003)
  f.box(0.08, top + 0.67, -13.05, 0.2, 0.022, 0.016, 0.003)
}
// Posts, beam and sill round the three panels of the Holy Face.
function panels(f: Form) {
  const { l, r, b, t, z, posts } = retable
  f.use('wood', 0x3a2e25, dim)
  f.box((l + r) / 2, b - 0.75, z - 0.08, r - l + 0.1, 0.75, 0.14, 0.006)
  posts.forEach((x, i) => {
    f.use('wood', 0x8a7456, dim * f.vary(0.05))
    const w = i === 0 || i === 3 ? 0.13 : 0.085
    f.box(x, b - 0.06, z + 0.03, w, t - b + 0.1, 0.07, 0.006)
  })
  f.use('wood', 0x8a7456, dim)
  f.box((l + r) / 2, t, z + 0.04, r - l + 0.36, 0.09, 0.12, 0.01)
  f.box((l + r) / 2, t + 0.09, z + 0.03, r - l + 0.44, 0.035, 0.16, 0.008)
  f.box((l + r) / 2, b - 0.09, z + 0.05, r - l + 0.12, 0.06, 0.12, 0.008)
}
// The communion rail: a flat bar on slender twin stems. Each foot opens in a bunch of loops,
// and a rope of leaves hangs from stem to stem.
function rail(f: Form) {
  const { rail: z, level } = sanctuary
  const top = 1.03
  const at = [-2.17, -1.55, -0.97, -0.38, 0.21, 0.81, 1.4, 2.03]
  f.use('metal', iron)
  f.box(0, top - 0.018, z, 2 * inner.arch - 0.01, 0.018, 0.05, 0.004)
  f.box(0, top - 0.05, z, 2 * inner.arch - 0.01, 0.008, 0.022, 0.002)
  for (const x of at) {
    f.use('metal', iron)
    for (const s of [-1, 1]) {
      f.box(x + s * 0.036, level + 0.2, z, 0.012, top - 0.05 - level - 0.2, 0.012, 0.002)
      // Three loops to each side, the largest nearest the ground.
      for (const [a, r, w] of [
        [0.25, 0.34, 0.055],
        [0.75, 0.29, 0.06],
        [1.3, 0.23, 0.055],
      ]) {
        const [c, d] = [Math.sin(a), Math.cos(a)]
        const n = 14
        f.tube(
          Array.from({ length: n + 1 }, (_, i): XYZ => {
            const t = (i / n) * Math.PI
            const u = r * Math.sin(t),
              v = w * Math.sin(2 * t) * 0.8
            return [
              x + s * (0.012 + u * c + v * d),
              level + 0.015 + u * d - v * c + 0.04 * c,
              z + 0.012 * Math.sin(3 * t),
            ]
          }),
          0.006,
          5,
        )
      }
      // Scroll under the bar.
      f.tube(
        Array.from({ length: 11 }, (_, i): XYZ => {
          const t = (i / 10) * 5
          const r = 0.05 * (1 - 0.07 * i)
          return [x + s * (0.045 + r - r * Math.cos(t)), top - 0.11 + r * Math.sin(t), z]
        }),
        0.005,
        5,
      )
    }
    f.box(x, level + 0.005, z, 0.13, 0.014, 0.07, 0.003)
    f.box(x, level + 0.19, z, 0.1, 0.016, 0.03, 0.003)
    f.box(x, top - 0.2, z, 0.1, 0.014, 0.026, 0.003)
  }
  // Ropes of wrought leaves, thicker in the middle of each fall.
  for (let k = 1; k < at.length; k++) {
    const [a, b] = [at[k - 1] + 0.04, at[k] - 0.04]
    const n = 30
    const p = (t: number): XYZ => [
      a + (b - a) * t,
      top - 0.13 - 0.145 * Math.sin(Math.PI * t) ** 0.8,
      z + 0.004,
    ]
    f.use('metal', iron)
    f.tube(
      Array.from({ length: 13 }, (_, i) => p(i / 12)),
      0.008,
      5,
    )
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      const [x, y, q] = p(t)
      const r = 0.017 + 0.015 * Math.sin(Math.PI * t)
      const turn = i * 2.4
      f.use('metal', iron, f.vary(0.18))
      const tip: XYZ = [
        x + 0.02 * (t < 0.5 ? 1 : -1),
        y + r * 1.25 * Math.sin(turn),
        q + r * 1.25 * Math.cos(turn),
      ]
      f.tube(
        [[x, y, q], [(x + tip[0]) / 2, (y + tip[1]) / 2 + 0.004, (q + tip[2]) / 2], tip],
        (u) => 0.0095 * Math.sin(Math.PI * Math.min(0.97, 0.12 + 0.88 * u)),
        5,
      )
    }
  }
}
// A bracket of iron that carries three bowls of light, one at each end of the retable.
function branches(f: Form, x: number) {
  const z = -13.42
  f.use('metal', 0x4a4137)
  f.tube(
    [
      [x, 3.62, inner.back + 0.02],
      [x, 3.52, inner.back + 0.16],
      [x, 3.42, z],
    ],
    0.013,
    7,
  )
  f.box(x, 3.5, inner.back + 0.02, 0.09, 0.24, 0.02, 0.004)
  f.lathe(
    x,
    z,
    [
      [3.3, 0.001],
      [3.32, 0.024],
      [3.36, 0.03],
      [3.42, 0.018],
      [3.52, 0.014],
      [4.0, 0.012],
    ],
    10,
  )
  for (const s of [-1, 1])
    f.tube(
      Array.from({ length: 11 }, (_, i): XYZ => {
        const t = i / 10
        return [
          x + s * 0.31 * Math.sin((t * Math.PI) / 2) ** 0.8,
          3.42 + 0.58 * (1 - Math.cos((t * Math.PI) / 2)),
          z,
        ]
      }),
      0.012,
      6,
    )
  for (const s of [-1, 0, 1]) {
    const c = x + s * 0.31
    f.use('metal', 0x4a4137)
    f.lathe(
      c,
      z,
      [
        [3.97, 0.012],
        [3.985, 0.05],
        [4.0, 0.055],
      ],
      12,
    )
    f.use('glaze', 0xeeeadd)
    f.lathe(
      c,
      z,
      [
        [3.995, 0.05],
        [4.02, 0.1],
        [4.06, 0.125],
        [4.075, 0.128],
        [4.075, 0.118],
        [4.05, 0.09],
        [4.03, 0.001],
      ],
      18,
    )
  }
}
// The radiator on the pier under the angel, and the grille over it.
function radiator(f: Form) {
  f.at(-3.08, 0, -10.56, 0, () => {
    f.use('metal', 0x8b8172, dim)
    for (let i = 0; i < 9; i++) f.box((i - 4) * 0.055, 0.16, 0.09, 0.04, 1.8, 0.1, 0.016)
    f.box(0, 0.3, 0.09, 0.5, 0.06, 0.05, 0.01)
    f.box(0, 1.8, 0.09, 0.5, 0.06, 0.05, 0.01)
    f.use('wood', 0x3f352b, dim)
    f.box(0, 2.28, 0.03, 0.55, 0.41, 0.02, 0.004)
    // Flat bars: the finish `lattice` takes no shadow and would shine in here.
    f.use('metal', 0x6c6a5c, dim)
    for (let i = 0; i < 11; i++) f.box((i - 5) * 0.046, 2.31, 0.043, 0.026, 0.35, 0.006, 0.002)
  })
}
// The architect's white model of the church, on a stand under a cloth.
function model(f: Form) {
  const { x, z, w, d, top } = maquette
  f.at(x, 0, z, 0, () => {
    f.use('wood', 0x3a2f27, dim)
    f.box(0, top - 0.035, 0, w, 0.035, d, 0.005)
    f.use('wood', 0x4a3c30, dim)
    f.box(0, floor, 0, w - 0.1, top - 0.05 - floor, d - 0.1, 0.004)
    // The cloth hangs from the edge in soft folds, with a hem line a third of the way up.
    const line: P[] = [
      [-w / 2, d / 2],
      [w / 2, d / 2],
      [w / 2, -d / 2],
    ]
    const rest: P[] = [[-w / 2, -d / 2], ...line]
    for (let k = 1; k < rest.length; k++) {
      const [a, b] = [rest[k - 1], rest[k]]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      const [dx, dz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
      const n = Math.round(long / 0.02)
      const p = (i: number, y: number): XYZ => {
        const t = (i * long) / n
        const free = 1 - (y - 0.06) / (top - 0.1)
        const out = -0.012 + 0.016 * free * (Math.sin(t * 21 + k) + 0.5 * Math.sin(t * 47 + 2 * k))
        return [a[0] + dx * t - dz * out, y, a[1] + dz * t + dx * out]
      }
      const rows = [0.06, 0.3, 0.55, 0.57, 0.85, 1.15, top - 0.035]
      for (let r = 1; r < rows.length; r++) {
        f.use('plaster', 0xb6aa98, r === 3 ? 0.72 : 0.86)
        for (let i = 0; i < n; i++)
          f.quad(p(i, rows[r - 1]), p(i + 1, rows[r - 1]), p(i + 1, rows[r]), p(i, rows[r]))
      }
    }
    // One twentieth of the real thing.
    const k = 1 / 20
    const c = 0xe9e4d8
    f.use('plaster', c, 0.95)
    f.box(0, top, 0.02, 0.8, 0.012, d - 0.06, 0.003)
    const y = top + 0.012
    const body = (l: number, r: number, far: number, near: number, h: number) =>
      f.box(
        ((l + r) / 2) * k,
        y,
        ((far + near) / 2) * k + 0.21,
        (r - l) * k,
        h * k,
        (near - far) * k,
        0.002,
      )
    body(-4.7, 4.7, -9.8, -2.3, 9)
    body(-3.7, 3.7, -10, -1.2, 9.3)
    for (const s of [-1, 1]) body(s < 0 ? -6.8 : 4.7, s < 0 ? -4.7 : 6.8, -7.6, -4.3, 7.4)
    // The gables of the nave and the tower with its hollow front.
    f.at(0, y, -6 * k + 0.21, 0, () => {
      f.use('plaster', c, 0.95)
      const g = 3.75 * k
      f.slab(
        [
          [-4.75 * k, 9 * k],
          [4.75 * k, 9 * k],
          [0, 10.7 * k],
        ],
        -g,
        2 * g,
        [],
        true,
      )
    })
    f.at(0, y, 0.21, 0, () => {
      f.use('plaster', c, 0.96)
      const line: P[] = [
        [2.8, 0],
        [2.8, 13.3],
        [2.2, 13.9],
        [2.2, 17],
        [0, 18],
      ]
      const out = [...line, ...[...line].reverse().map(([p, q]): P => [-p, q])].map(([p, q]) => [
        p * k,
        q * k,
      ])
      // The maker drew the front as one broad face with low roofs at its shoulders (II-25).
      f.slab(out, -0.02, 0.022, [], true)
      f.slab(
        [
          [-4.7 * k, 0],
          [4.7 * k, 0],
          [4.7 * k, 7.9 * k],
          [2.8 * k, 8.8 * k],
          [-2.8 * k, 8.8 * k],
          [-4.7 * k, 7.9 * k],
        ],
        -0.1,
        0.1,
        [],
        true,
      )
      for (const s of [-1, 1]) f.box(s * 4.75 * k, 7.75 * k, -0.05, 0.2 * k * 10, 0.008, 0.12, 0.002)
      f.slab(out, -1.5 * k, 0.03, [], true)
      f.use('plaster', 0x3a352f)
      f.box(0, 0.001, 0.0015, 1.8 * k, 2.6 * k, 0.003)
      const dot = (u: number, v: number, r: number) =>
        f.slab(
          Array.from({ length: 10 }, (_, j) => [
            u + r * Math.cos((j * Math.PI) / 5),
            v + r * Math.sin((j * Math.PI) / 5),
          ]),
          0.002,
          0.001,
        )
      dot(0, 6 * k, 0.017)
      for (let i = 0; i < 8; i++)
        dot(0.036 * Math.sin((i * Math.PI) / 4), 6 * k + 0.036 * Math.cos((i * Math.PI) / 4), 0.0085)
      for (const s of [-1, 1]) f.box(s * 0.9 * k, 14.4 * k, 0.001, 0.02, 0.018, 0.003)
    })
  })
}
// The altars of the side chapels. To the east a table of white stone under a stepped cross,
// to the west one of dark wood. Statues and figure paintings are not modelled.
export function chapelThings(f: Form) {
  const y = sanctuary.level
  f.at(5.95, y, -5.95, 90, () => stoneAltar(f))
  f.at(-5.95, y, -5.95, -90, () => woodAltar(f))
  for (const s of [-1, 1]) chapelBar(f, s)
}
function stoneAltar(f: Form) {
  const stone = 0xdcd3c0
  f.use('stone', stone, dim)
  f.box(0, 0, 0.02, 2.5, 0.1, 1.15, 0.01)
  f.box(0, 0.1, -0.05, 0.72, 0.86, 0.5, 0.008)
  for (const s of [-1, 1]) f.box(s * 0.82, 0.1, -0.05, 0.26, 0.86, 0.5, 0.008)
  f.box(0, 0.96, 0, 2.05, 0.14, 0.72, 0.008)
  // A carved hem of small steps along the table.
  for (let i = 0; i < 20; i++) {
    f.use('stone', stone, dim * (i % 2 ? 0.8 : 1.02))
    f.box(-0.95 + i * 0.1, 0.985, 0.362, 0.07, 0.085, 0.012, 0.004)
  }
  // The cross: three courses that step out, on a broad shaft with upright flutes.
  f.use('stone', stone, dim * 1.05)
  f.box(0, 1.1, -0.24, 0.84, 1.42, 0.2, 0.008)
  f.box(0, 2.3, -0.23, 1.36, 0.36, 0.24, 0.008)
  f.box(0, 2.66, -0.23, 0.76, 0.17, 0.24, 0.008)
  f.box(0, 2.83, -0.23, 0.36, 0.16, 0.24, 0.008)
  for (let i = 0; i < 5; i++) {
    f.use('stone', stone, dim * (i % 2 ? 0.88 : 1.02))
    f.box((i - 2) * 0.15, 1.16, -0.135, 0.12, 1.1, 0.03, 0.01)
  }
}
function woodAltar(f: Form) {
  const wood = 0x5b4532
  f.use('wood', wood, dim)
  f.box(0, 0, 0.02, 2.5, 0.12, 1.1, 0.01)
  f.box(0, 0.86, 0, 2.1, 0.13, 0.7, 0.01)
  for (const s of [-1, 1]) f.box(s * 0.96, 0.12, 0, 0.16, 0.76, 0.62, 0.008)
  f.use('wood', wood, dim * 0.7)
  f.box(0, 0.12, -0.12, 1.8, 0.74, 0.36, 0.006)
  // Two panelled wings behind the table.
  for (const s of [-1, 1]) {
    f.use('wood', wood, dim * 0.95)
    f.box(s * 0.66, 0.99, -0.28, 0.98, 0.78, 0.08, 0.01)
    for (const k of [-1, 1]) {
      f.use('wood', wood, dim * 0.74)
      f.box(s * 0.66 + k * 0.24, 1.07, -0.236, 0.4, 0.62, 0.012, 0.004)
    }
    f.use('wood', wood, dim)
    f.box(s * 0.66, 1.77, -0.28, 1.04, 0.05, 0.12, 0.008)
    // A pair of candles on each side.
    for (const k of [-1, 1]) {
      const x = s * 0.66 + k * 0.13
      f.use('metal', 0x7b6538)
      f.lathe(
        x,
        -0.08,
        [
          [0.99, 0.05],
          [1.0, 0.05],
          [1.012, 0.014],
          [1.06, 0.012],
          [1.07, 0.03],
          [1.076, 0.03],
        ],
        12,
      )
      f.use('glaze', 0xeee6d0)
      f.lathe(
        x,
        -0.08,
        [
          [1.07, 0.013],
          [1.42, 0.012],
          [1.425, 0.001],
        ],
        9,
      )
    }
  }
}
// Iron rails with a stepped key pattern to the east, plain bars to the west.
function chapelBar(f: Form, s: number) {
  const { x, near, far } = chapelRail
  const y = sanctuary.level
  const long = near - far
  f.at(s * x, y, (near + far) / 2, s < 0 ? 90 : -90, () => {
    f.use('metal', iron)
    f.box(0, 0.84, 0, long, 0.022, 0.045, 0.005)
    f.box(0, 0.1, 0, long, 0.016, 0.02, 0.003)
    if (s < 0) f.box(0, 0.62, 0, long, 0.014, 0.018, 0.003)
    const n = 6
    for (let i = 0; i <= n; i++)
      f.box(-long / 2 + 0.02 + (i * (long - 0.04)) / n, 0, 0, 0.026, 0.85, 0.026, 0.004)
    for (let i = 0; i < n; i++) {
      const [a, b] = [-long / 2 + (i * long) / n, -long / 2 + ((i + 1) * long) / n]
      const u = (t: number) => a + (b - a) * t
      if (s < 0) {
        for (const t of [0.34, 0.66]) f.box(u(t), 0.1, 0, 0.014, 0.52, 0.014, 0.002)
        continue
      }
      const line: P[] = [
        [0, 0.3],
        [0.2, 0.3],
        [0.2, 0.62],
        [0.5, 0.62],
        [0.5, 0.42],
        [0.35, 0.42],
        [0.35, 0.24],
        [0.8, 0.24],
        [0.8, 0.52],
        [1, 0.52],
      ]
      for (let k = 1; k < line.length; k++) {
        const [p, q] = [line[k - 1], line[k]]
        if (p[1] === q[1])
          f.box(
            (u(p[0]) + u(q[0])) / 2,
            p[1] - 0.008,
            0,
            Math.abs(u(q[0]) - u(p[0])) + 0.016,
            0.016,
            0.016,
            0.002,
          )
        else f.box(u(p[0]), Math.min(p[1], q[1]), 0, 0.016, Math.abs(p[1] - q[1]), 0.016, 0.002)
      }
    }
  })
}
