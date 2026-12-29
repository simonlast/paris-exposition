import type { Form, XYZ } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { bench, fountain, heights } from './bourgeoisPlan.ts'

// The fountain on the village square and the stone bench under the bay, from A45441, A45436X and
// notices 00159196 and 00159580. An eight-sided shaft leans in under a domed cap. Four faces have
// a tap over a low basin, and the four between them a trough of flowers.
// A cool grey, darker than the inn behind it (A45436X, A45619S).
const stone = 0xa29c97
const turn = (n: number, r: number, shift = 0.5): P[] =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + shift) * 2 * Math.PI) / n
    return [r * Math.cos(a), r * Math.sin(a)]
  })
// Rings of eight corners stacked into one solid with flat faces.
function stack(f: Form, rings: readonly P[], n = 8) {
  const at = ([y, r]: P, i: number): XYZ => {
    const [x, z] = turn(n, r)[i % n]
    return [x, y, z]
  }
  for (let k = 1; k < rings.length; k++)
    for (let i = 0; i < n; i++) {
      const [a, b] = [rings[k - 1], rings[k]]
      if (a[1] > 0.001) {
        if (b[1] > 0.001) f.quad(at(a, i + 1), at(a, i), at(b, i), at(b, i + 1))
        else f.tri(at(a, i + 1), at(a, i), [0, b[0], 0])
      } else f.tri([0, a[0], 0], at(b, i), at(b, i + 1))
    }
}
export function villageFountain(f: Form) {
  f.at(fountain.x, 0, fountain.z, 0, () => {
    f.use('plaster', stone)
    stack(f, [
      [-0.1, 0.66],
      [0.42, 0.64],
      [0.5, 0.6],
      [0.525, 0.585],
      [0.54, 0.555],
      [0.62, 0.525],
      [1.48, 0.462],
    ])
    stack(f, [
      [1.48, 0.462],
      [1.87, 0.44],
      [1.87, 0.5],
      [1.885, 0.508],
      [2.06, 0.508],
      [2.085, 0.495],
      [2.09, 0.455],
    ])
    f.use('plaster', 0xb2aca6)
    f.lathe(
      0,
      0,
      Array.from({ length: 12 }, (_, i) => {
        const a = (i / 11) * 0.5 * Math.PI
        return [2.078 + 0.262 * Math.sin(a), 0.445 * Math.cos(a) ** 0.85]
      }),
      32,
    )
    for (let i = 0; i < 8; i++) {
      // Local z points out of a face. Even ones look along the axes and carry the taps.
      f.at(0, 0, 0, i * 45, () => {
        panel(f, i % 2 === 0)
        basin(f, i % 2 === 0)
      })
    }
  })
}
// Where the round flowers of the two panels are, and their colours, as far as the plates show
// them: across from the left, down from the top, size, petals, eye. Their drawing is too small to
// read, so each stays a plain ring.
type Bloom = readonly [number, number, number, number, number]
const tapped: readonly Bloom[] = [
  [0.21, 0.24, 0.12, 0x92815c, 0x7f5f4a],
  [0.42, 0.31, 0.09, 0x8e7067, 0xb1928a],
  [0.85, 0.15, 0.1, 0xa39887, 0x807260],
  [0.19, 0.51, 0.1, 0x6a6c7b, 0x9c9ea9],
  [0.84, 0.65, 0.11, 0x9a9275, 0x75674e],
  [0.85, 0.87, 0.09, 0x84635d, 0xa98764],
  [0.19, 0.86, 0.12, 0x867f59, 0x69674a],
  [0.62, 0.45, 0.09, 0x7e645f, 0x747d69],
]
const still: readonly Bloom[] = [
  [0.17, 0.24, 0.11, 0x958179, 0x7f6056],
  [0.4, 0.3, 0.09, 0x676679, 0xa5a1ac],
  [0.69, 0.37, 0.12, 0x616271, 0x9698a7],
  [0.46, 0.52, 0.11, 0x8b835d, 0x746e4a],
  [0.85, 0.52, 0.1, 0x747b64, 0x99925d],
  [0.13, 0.85, 0.1, 0x907e7d, 0x755f68],
  [0.69, 0.8, 0.11, 0x87685e, 0xa68770],
  [0.89, 0.12, 0.08, 0x948778, 0x736b57],
]
const lean = (1.87 - 1.48) / (0.462 - 0.44)
function panel(f: Form, tap: boolean) {
  const half = 0.132
  const out = (y: number) => (0.462 - (y - 1.48) / lean) * Math.cos(Math.PI / 8)
  const [low, high] = [1.52, 1.83]
  f.at(
    0,
    low,
    out(low),
    0,
    () => {
      const tall = high - low
      f.use('glaze', 0x3a3a36)
      f.box(0, 0, 0, 2 * half, tall, 0.014, 0.004)
      f.use('glaze', 0x59625e)
      f.box(0, 0.011, 0.002, 2 * half - 0.022, tall - 0.022, 0.016, 0.002)
      // Leaves in dull greens and blues fill the ground between the flowers.
      const list = tap ? tapped : still
      const wide = 2 * (half - 0.014)
      const deep = tall - 0.028
      const place = (u: number, v: number): P => [(u - 0.5) * wide, tall - 0.014 - v * deep]
      const greens = [0x66746f, 0x767c6a, 0x6b7180, 0x8b9189, 0x5f6961]
      let count = 0
      for (let i = 0; i < 110; i++) {
        const [u, v] = [(0.5 + i * 0.7549) % 1, (0.5 + i * 0.5698) % 1]
        if (list.some(([a, b, r]) => Math.hypot(u - a, (v - b) * (deep / wide)) < r + 0.015)) continue
        const [x, y] = place(0.07 + 0.86 * u, 0.06 + 0.88 * v)
        const a = i * 2.399
        const [c, d] = [Math.cos(a), Math.sin(a)]
        const long = 0.013 + 0.005 * (i % 3)
        const broad = 0.0052
        const at = (k: number, w: number, z: number): XYZ => [x + c * k - d * w, y + d * k + c * w, z]
        f.use('glaze', greens[count++ % greens.length])
        const [tip, end, top] = [at(long, 0, 0.0102), at(-long, 0, 0.0102), at(0, 0, 0.0135)]
        const [l, r] = [at(0, broad, 0.0102), at(0, -broad, 0.0102)]
        f.tri(tip, l, top)
        f.tri(l, end, top)
        f.tri(end, r, top)
        f.tri(r, tip, top)
      }
      for (const [k, b] of list.entries()) {
        const [x, y] = place(b[0], b[1])
        const r = b[2] * wide * 1.02
        f.at(x, y, 0.0095, 0, () => {
          // Round petals pressed close together round a raised eye.
          const petals = 7 + (k % 3)
          const n = petals * 6
          const ring = (q: number, z: number, wave: number) =>
            Array.from({ length: n }, (_, i): XYZ => {
              const a = (i / n) * 2 * Math.PI + k
              const p = Math.abs(Math.sin(((i % 6) / 6) * Math.PI))
              const l = q * (1 - wave + wave * p ** 0.6)
              return [l * Math.cos(a), l * Math.sin(a), z * (0.45 + 0.55 * p)]
            })
          const rings = [
            ring(r, 0.001, 0.16),
            ring(0.9 * r, 0.004, 0.13),
            ring(0.62 * r, 0.0055, 0.03),
            ring(0.36 * r, 0.003, 0),
          ]
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n
            for (let q = 1; q < rings.length; q++) {
              f.use('glaze', b[3], (q === 3 ? 0.78 : 1) * (0.93 + 0.05 * (Math.floor(i / 6) % 3)))
              f.quad(rings[q - 1][i], rings[q - 1][j], rings[q][j], rings[q][i])
            }
          }
          f.use('glaze', b[4])
          const eye = (q: number, z: number, i: number): XYZ => [
            q * r * Math.cos((i / 12) * 2 * Math.PI),
            q * r * Math.sin((i / 12) * 2 * Math.PI),
            z,
          ]
          for (let i = 0; i < 12; i++) {
            f.quad(
              eye(0.4, 0.002, i),
              eye(0.4, 0.002, i + 1),
              eye(0.24, 0.0062, i + 1),
              eye(0.24, 0.0062, i),
            )
            f.tri(eye(0.24, 0.0062, i), eye(0.24, 0.0062, i + 1), [0, 0, 0.007])
          }
        })
      }
      if (tap) {
        // White china boss and a dark bent spout.
        f.use('glaze', 0xd8d4ca)
        f.at(
          0,
          tall * 0.5,
          0.01,
          0,
          () =>
            f.lathe(
              0,
              0,
              [
                [0, 0.031],
                [0.006, 0.036],
                [0.02, 0.027],
                [0.028, 0],
              ],
              20,
            ),
          Math.PI / 2,
        )
        f.use('metal', 0x4a4238)
        f.tube(
          [
            [0, tall * 0.5, 0.03],
            [0, tall * 0.5 - 0.004, 0.075],
            [0, tall * 0.5 - 0.018, 0.105],
            [0, tall * 0.5 - 0.05, 0.115],
          ],
          (t) => 0.014 - 0.002 * t,
          12,
        )
      }
      // Five small dark studs below.
      f.use('glaze', 0x3f3d3a)
      for (let i = 0; i < 5; i++) f.box((i - 2) * 0.052, -0.052, 0.002, 0.017, 0.017, 0.012, 0.004)
    },
    -Math.atan(1 / lean),
  )
}
const R = fountain.basin * Math.cos(Math.PI / 8)
const half = fountain.basin * Math.sin(Math.PI / 8)
function basin(f: Form, water: boolean) {
  f.use('plaster', stone, 0.97)
  // The rim: low and a little hollow before the taps, with a rolled lip. Before the flowers it
  // rises to a blunt point in the middle.
  const wide = 0.23
  const top = (x: number) => {
    if (water) return 0.3 + 0.035 * (x / half) ** 2
    const t = Math.abs(x)
    return t < wide ? 0.44 - 0.07 * (t / wide) ** 1.5 : 0.335
  }
  const n = 24
  const xs = Array.from({ length: n + 1 }, (_, i) => -half + (2 * half * i) / n)
  if (!water) xs.push(-wide - 1e-3, -wide, wide, wide + 1e-3)
  xs.sort((a, b) => a - b)
  const inside = (x: number) => (x * (R - 0.09)) / R
  for (let i = 1; i < xs.length; i++) {
    const [a, b] = [xs[i - 1], xs[i]]
    const [s, t] = [top(a), top(b)]
    f.quad([a, -0.1, R], [b, -0.1, R], [b, t, R], [a, s, R])
    f.quad([a, s, R], [b, t, R], [inside(b), t, R - 0.09], [inside(a), s, R - 0.09])
    f.quad(
      [inside(b), 0, R - 0.09],
      [inside(a), 0, R - 0.09],
      [inside(a), s, R - 0.09],
      [inside(b), t, R - 0.09],
    )
    // The lip.
    const lip = water || Math.abs((a + b) / 2) > wide
    if (!lip) continue
    f.use('plaster', 0xbdb4a8)
    f.quad([a, s - 0.07, R + 0.018], [b, t - 0.07, R + 0.018], [b, t, R + 0.018], [a, s, R + 0.018])
    f.quad([a, s, R + 0.018], [b, t, R + 0.018], [b, t, R], [a, s, R])
    f.quad([a, s - 0.07, R], [b, t - 0.07, R], [b, t - 0.07, R + 0.018], [a, s - 0.07, R + 0.018])
    f.use('plaster', stone, 0.97)
  }
  if (water) {
    f.use('plaster', 0x7e7a70)
    const [r, w] = [R - 0.1, half * 0.92]
    f.quad([-w, 0.1, r], [w, 0.1, r], [0.27, 0.1, 0.55], [-0.27, 0.1, 0.55])
    f.use('pane', 0x6f7f7c)
    f.quad([-w, 0.2, r], [w, 0.2, r], [0.27, 0.2, 0.55], [-0.27, 0.2, 0.55])
    return
  }
  // Two cheeks, high at the shaft and hollowed down to the rim, hold the flowers.
  for (const s of [-1, 1]) {
    const at = (t: number, y: number, o: number): XYZ => [
      s * (0.2 + 0.03 * t) + o,
      y,
      0.52 + (R - 0.06 - 0.52) * t,
    ]
    const crown = (t: number) => 0.37 + 0.17 * (1 - t) ** 2.2
    for (let i = 0; i < 10; i++) {
      const [t, u] = [i / 10, (i + 1) / 10]
      const [p, q] = [crown(t), crown(u)]
      f.quad(at(u, 0, 0.03), at(t, 0, 0.03), at(t, p, 0.03), at(u, q, 0.03))
      f.quad(at(t, 0, -0.03), at(u, 0, -0.03), at(u, q, -0.03), at(t, p, -0.03))
      f.quad(at(t, p, -0.03), at(u, q, -0.03), at(u, q, 0.03), at(t, p, 0.03))
    }
  }
  f.use('mud', 0x3b3128)
  f.quad([-0.22, 0.33, R - 0.08], [0.22, 0.33, R - 0.08], [0.2, 0.33, 0.5], [-0.2, 0.33, 0.5])
}

// The bench: two stepped ends, a rounded seat and a leaning back with a trough of flowers behind.
export function villageBench(f: Form) {
  const { from, to } = bench
  f.use('plaster', stone)
  const end: number[][] = [
    [7.22, -0.1],
    [8.26, -0.1],
    [8.26, 0.93],
    [7.9, 0.93],
    [7.87, 0.75],
    [7.78, 0.73],
    [7.76, 0.5],
    [7.235, 0.5],
    [7.22, 0.485],
  ]
  // Drawn in the plane of the ends, z to the left when seen from the east.
  const side = (x: number) =>
    f.at(x, 0, 0, 90, () =>
      f.slab(
        end.map(([z, y]) => [z, y]),
        -0.13,
        0.26,
        [],
        true,
      ),
    )
  side(from - 0.13)
  side(to + 0.13)
  const [l, r] = [to + 0.2, from - 0.2]
  const run = (section: readonly P[], tone = 1) => {
    f.use('plaster', stone, tone)
    for (let i = 1; i < section.length; i++) {
      const [[z, y], [Z, Y]] = [section[i - 1], section[i]]
      f.quad([r, y, z], [l, y, z], [l, Y, Z], [r, Y, Z])
    }
  }
  run([
    [7.72, 0.29],
    [7.3, 0.29],
    [7.262, 0.305],
    [7.255, 0.35],
    [7.26, 0.39],
    [7.285, 0.415],
    [7.33, 0.425],
    [7.5, 0.415],
    [7.72, 0.42],
    [7.79, 0.72],
    [7.82, 0.735],
    [7.86, 0.74],
    [7.9, 0.915],
    [7.92, 0.93],
    [8.0, 0.93],
    [8.0, 0.8],
  ])
  run(
    [
      [7.72, 0],
      [7.72, 0.29],
    ],
    0.55,
  )
  f.use('mud', 0x3b3128)
  f.quad([r, 0.87, 8.0], [l, 0.87, 8.0], [l, 0.87, 8.24], [r, 0.87, 8.24])
}
// The curved step before the porch, between two low blocks.
export function porchStep(f: Form) {
  const [l, r] = [-20.88, -17.72]
  const arc = (z: number, sag: number, n = 14): P[] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n
      return [r + (l - r) * t, z + sag * (2 * t - 1) ** 2]
    })
  f.use('plaster', stone)
  for (const [z, y] of [
    [8.18, 0.14],
    [8.52, heights.floor],
  ]) {
    const line = arc(z, 0.55)
    for (let i = 1; i < line.length; i++) {
      const [[a, b], [c, d]] = [line[i - 1], line[i]]
      f.quad([a, -0.1, b], [c, -0.1, d], [c, y, d], [a, y, b])
      f.quad([a, y, b], [c, y, d], [c, y, 10.04], [a, y, 10.04])
    }
  }
  for (const x of [l, r]) {
    f.box(x, -0.1, 9.15, 0.24, 0.52, 1.0, 0.025)
    f.quad([x - 0.1, 0.421, 9.6], [x + 0.1, 0.421, 9.6], [x + 0.1, 0.421, 8.7], [x - 0.1, 0.421, 8.7])
  }
}
// A dark wooden trough under the east window.
export const trough = { x: -14.0, z: 8.2, bearing: -64.5, long: 1.16, deep: 0.4 }
export function windowTrough(f: Form) {
  const { long, deep } = trough
  f.at(trough.x, 0, trough.z, trough.bearing, () => {
    f.use('oak', 0x453b30)
    f.board([1, 0, 0], () => {
      for (const s of [-1, 1])
        for (const k of [0, 1]) f.box(0, 0.03 + 0.105 * k, s * (deep / 2), long, 0.1, 0.025, 0.004)
    })
    f.board([0, 0, 1], () => {
      for (const s of [-1, 1])
        for (const k of [0, 1])
          f.box(s * (long / 2 - 0.012), 0.03 + 0.105 * k, 0, 0.025, 0.1, deep - 0.03, 0.004)
    })
    f.use('mud', 0x3b3128)
    f.box(0, 0.06, 0, long - 0.04, 0.12, deep - 0.04)
  })
}
