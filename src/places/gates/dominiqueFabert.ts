import { Form } from '../cours/form.ts'
import { noise } from '../cours/marble.ts'
import type { XYZ } from '../cours/form.ts'
import { paper } from '../../kit/paintings.ts'
import { both } from './parts.ts'

// The Porte Saint-Dominique-Fabert, on the rue Fabert. A tall arched porch in
// a plain gable, papered with vine leaves, before a great iron grille. Sizes
// solved from A47249S with the hall on the official plan. Local x runs south,
// y up and z west to the street. The long walls and the garden end follow the
// plan, their elevations are inferred.
export const dominique = {
  half: 8.85,
  porch: 2.79,
  opening: 2.66,
  door: { x: 5.1, r: 1.0, spring: 3.12 },
  dado: 2.5,
  end: -55.3,
}
const { half, porch, opening, door, dado, end } = dominique
const back = -porch
const roughcast = 0xb5b19b,
  marble = 0x64423a,
  trim = 0xdfd9ca,
  iron = 0x23282b,
  gold = 0xb39a5c,
  copper = 0x4d6863

// Right half of the arch from the top of the dado to the crown, in equal steps.
const arch: [number, number][] = [
  [6.2, 2.5],
  [6.188, 2.96],
  [6.168, 3.42],
  [6.129, 3.879],
  [6.067, 4.335],
  [5.977, 4.787],
  [5.863, 5.233],
  [5.725, 5.673],
  [5.565, 6.104],
  [5.381, 6.526],
  [5.168, 6.934],
  [4.928, 7.327],
  [4.66, 7.701],
  [4.366, 8.056],
  [4.049, 8.39],
  [3.711, 8.702],
  [3.353, 8.993],
  [2.979, 9.261],
  [2.591, 9.508],
  [2.19, 9.735],
  [1.777, 9.939],
  [1.352, 10.114],
  [0.912, 10.249],
  [0.459, 10.334],
  [0, 10.364],
]
const step = 11.052 / 24
const crown = (x: number) => {
  const a = Math.abs(x)
  for (let i = 1; i < arch.length; i++)
    if (arch[i][0] <= a) {
      const [u, v] = arch[i - 1],
        [p, q] = arch[i]
      return u === p ? q : v + ((u - a) / (u - p)) * (q - v)
    }
  return arch[arch.length - 1][1]
}

// One repeat of the paper is 3.09 m wide, two half-drop strips, and 1.008 m high.
const wide = 3.092,
  high = 1.008
// The pattern keeps the place it has on each wall in the plate.
export function dominiquePaper() {
  const finish = { tone: 0xb8ac90 }
  const uv: number[] = [],
    at: number[] = [],
    index: number[] = []
  // Points come in pairs, left and right, from the bottom row up.
  let from = 0
  const close = () => {
    const n = at.length / 3
    for (let a = from; a < n - 2; a += 2) index.push(a, a + 1, a + 3, a, a + 3, a + 2)
    from = n
  }
  const lift = 0.012
  for (const s of both) {
    // Curved wall of the porch.
    const n = arch.length
    for (let i = 0; i < n; i++) {
      const [x, y] = arch[i]
      // The figure scene has its own sheet at the foot of the south wall.
      for (const z of s > 0 ? [back, 0] : [0, back]) {
        at.push(s * (x - lift), y, z)
        const run = (z - back) / wide
        uv.push(s > 0 ? run - 0.256 : 0.35 - run, (i * step) / high - (s > 0 ? 0.925 : 0.669))
      }
    }
    close()
    // Pale edge on the front, papered like the inside.
    for (let i = 0; i < n; i++) {
      const [x, y] = arch[i],
        [a, b] = arch[Math.max(0, i - 1)],
        [c, d] = arch[Math.min(n - 1, i + 1)]
      const l = Math.hypot(c - a, d - b) || 1,
        nx = i === n - 1 ? 0 : (d - b) / l,
        ny = i === n - 1 ? 1 : -(c - a) / l
      for (const o of s > 0 ? [-0.012, 0.16] : [0.16, -0.012]) {
        at.push(s * (x + nx * o), y + ny * o, 0.014)
        uv.push((s * (x + nx * o)) / wide, (y + ny * o) / high)
      }
    }
    close()
    // Back wall in rows, open over the small door.
    const X = (x: number) => (s > 0 ? (x - 2.6) * 120 - 210 : (6.2 - x) * 120 - 241) / 371
    const V = (y: number) => -((9.7 - y) * 120 - (s > 0 ? 6 : 57)) / 121
    const sheet = (
      l: (y: number) => number,
      r: (y: number) => number,
      y0: number,
      y1: number,
      m: number,
    ) => {
      for (let j = 0; j <= m; j++) {
        const y = y0 + ((y1 - y0) * j) / m
        for (const x of s > 0 ? [l(y), r(y)] : [r(y), l(y)]) {
          at.push(s * x, y, back + lift)
          uv.push(X(x), V(y))
        }
      }
      close()
    }
    const top = door.spring + door.r
    const edge = (y: number) => {
      for (let i = 1; i < n; i++)
        if (arch[i][1] >= y) {
          const [p, q] = arch[i - 1],
            [u, v] = arch[i]
          return p + ((y - q) / (v - q)) * (u - p)
        }
      return 0
    }
    const round = (y: number) => Math.sqrt(Math.max(0, door.r ** 2 - Math.max(0, y - door.spring) ** 2))
    sheet(
      () => opening,
      (y) => door.x - round(y),
      dado,
      top,
      22,
    )
    sheet((y) => door.x + round(y), edge, dado, top, 22)
    sheet(() => opening, edge, top, crown(opening), 18)
    // Papered lobby seen through the grille.
    for (const y of [0, 9.3])
      for (const z of s > 0 ? [-10.4, back - 0.3] : [back - 0.3, -10.4]) {
        at.push(s * 6.6, y, z)
        uv.push(z / wide, y / high)
      }
    close()
  }
  paper('vigne', at.splice(0), uv.splice(0), index.splice(0), finish)
  from = 0
  // Two figures reclining on a ledge, over the south ticket window.
  for (const y of [2.5, 3.74]) {
    const k = (y - 2.5) / step,
      i = Math.min(arch.length - 2, Math.floor(k)),
      x = arch[i][0] + (arch[i + 1][0] - arch[i][0]) * (k - i)
    for (const z of [back, 0]) {
      at.push(x - 2 * lift, y, z)
      uv.push((z - back) / porch, (y - 2.5) / 1.25)
    }
  }
  close()
  paper('nus', at, uv, index, finish)
}

const ring = (x: number, y: number, r: number, n: number, start = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = start + (i * 2 * Math.PI) / n
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  })

// Gilt sunflower of twelve petals about an open ring.
function rosette(f: Form, x: number, y: number, z: number) {
  f.use('metal', gold)
  f.slab(ring(x, y, 0.078, 16), z - 0.012, 0.024, [ring(x, y, 0.056, 16)], true)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      c = Math.cos(a),
      s = Math.sin(a)
    const p = (r: number, t: number) => [x + r * c - t * s, y + r * s + t * c]
    f.use('metal', gold, i % 2 ? 1.04 : 0.94)
    f.slab(
      [p(0.07, -0.014), p(0.1, -0.017), p(0.13, 0), p(0.1, 0.017), p(0.07, 0.014)],
      z - 0.008,
      0.022,
      [],
      true,
    )
  }
}
// A rod split into two bowed strands.
function eye(f: Form, x: number, y0: number, y1: number, z: number, w: number) {
  for (const s of both)
    f.tube(
      Array.from({ length: 7 }, (_, i) => {
        const t = i / 6
        return [x + s * w * Math.sin(Math.PI * t), y0 + (y1 - y0) * t, z] as const
      }),
      0.0075,
      4,
    )
}
const wave = (f: Form, x: number, y0: number, y1: number, z: number) => {
  const n = Math.max(2, Math.round((y1 - y0) / 0.07))
  f.tube(
    Array.from({ length: n + 1 }, (_, i) => {
      const y = y0 + ((y1 - y0) * i) / n
      return [x + 0.02 * Math.sin((y * 2 * Math.PI) / 0.34 + x * 9), y, z] as const
    }),
    0.0085,
    4,
  )
}
// Straight rods with gilt ties between waving ones that carry the rosettes.
function screen(f: Form, l: number, r: number, foot: number, z: number, top: (x: number) => number) {
  const first = 3.85,
    rise = 1.3,
    pitch = 0.53
  const rows = 5
  for (let k = 0; k * (pitch / 2) < r - l - 0.02; k++) {
    const x = l + 0.05 + (k * pitch) / 2,
      t = top(x) - 0.03
    f.use('metal', iron)
    let y = foot
    for (let j = 0; j < rows; j++) {
      const c = first + j * rise
      if ((j + k) % 2 || c > t - 0.15) continue
      if (c - 0.13 > y) wave(f, x, y, c - 0.13, z)
      rosette(f, x, c, z)
      f.use('metal', iron)
      y = c + 0.13
    }
    if (t > y) wave(f, x, y, t, z)
    // Tied rod half a step on.
    const u = x + pitch / 4
    if (u > r - 0.03) continue
    const h = top(u) - 0.03
    y = foot
    for (let j = -1; j < rows; j++) {
      const c = first + (j + 0.5) * rise
      if (c - 0.26 < y || c + 0.26 > h) continue
      f.use('metal', iron)
      f.box(u, y, z, 0.016, c - 0.22 - y, 0.016)
      eye(f, u, c - 0.22, c - 0.06, z, 0.024)
      eye(f, u, c - 0.07, c + 0.07, z, 0.036)
      eye(f, u, c + 0.06, c + 0.22, z, 0.024)
      f.use('metal', gold)
      f.box(u, c - 0.03, z, 0.034, 0.06, 0.034, 0.008)
      y = c + 0.22
    }
    f.use('metal', iron)
    f.box(u, y, z, 0.016, h - y, 0.016)
  }
}
// A sheaf of round bars in three stages, each stage standing before the last.
function sheaf(f: Form, x: number, w: number, tall: number) {
  f.use('metal', iron)
  const rod = (u: number, h: number, z: number, r: number) =>
    f.lathe(
      u,
      z,
      [
        [0, r],
        [h - r, r],
        [h - 0.35 * r, 0.75 * r],
        [h, 0],
      ],
      9,
    )
  for (const [h, z, o] of [
    [tall, 0, 0],
    [0.69 * tall, 0.1, 0.03],
    [0.38 * tall, 0.2, 0.05],
  ]) {
    const n = 4,
      W = w + 2 * o,
      r = W / n / 2
    for (let i = 0; i < n; i++)
      rod(x - W / 2 + (2 * i + 1) * r, h - 0.02 * Math.abs(i - 1.5), back + 0.1 + z, r * 0.96)
  }
  for (const y of [0.68, 0.74]) f.box(x, y, back + 0.2, w + 0.14, 0.03, 0.34, 0.01)
  for (const y of [1.5, 1.56]) f.box(x, y, back + 0.16, w + 0.09, 0.03, 0.24, 0.01)
  for (const y of [2.42, 2.48]) f.box(x, y, back + 0.1, w + 0.03, 0.03, 0.13, 0.01)
}
// A pair of leaves in a gilt frame. Rows of gilt tulips hang on linked ovals.
function gate(f: Form, x: number, w: number, z: number) {
  const h = 2.53
  f.use('metal', gold, 1.08)
  for (const s of both) {
    f.box(x + s * (w / 2 - 0.02), 0, z, 0.04, h, 0.09, 0.01)
    f.box(x + s * (w / 2 - 0.055), 0, z, 0.028, h - 0.04, 0.06, 0.008)
  }
  f.box(x, h - 0.04, z, w, 0.04, 0.09, 0.01)
  f.box(x, h - 0.09, z, w - 0.08, 0.035, 0.06, 0.008)
  const leaf = (w - 0.14) / 2
  for (const s of both) {
    const c = x + (s * leaf) / 2
    f.use('metal', iron)
    for (const e of both) f.box(c + e * (leaf / 2 - 0.022), 0.04, z, 0.04, h - 0.14, 0.045)
    for (const y of [0.05, h - 0.16]) f.box(c, y, z, leaf, 0.05, 0.045)
    const inner = leaf - 0.09,
      q = inner / 4,
      rows = 10,
      dy = (h - 0.3) / rows
    for (let j = 0; j < rows; j++) {
      const y = 0.2 + (j + 0.5) * dy
      for (const u of j % 2 ? [-q, q] : [-2 * q, 0, 2 * q]) {
        const X = c + u,
          side = Math.abs(u) > q * 1.5
        f.use('metal', iron)
        for (const e of both) {
          if (side && Math.sign(u) === e) continue
          f.tube(
            [
              [X + e * 0.022, y - 0.09, z],
              [X + e * 0.058, y - 0.02, z],
              [X + e * 0.06, y + 0.06, z],
              [X + e * (q - 0.03), y + dy - 0.09, z],
            ],
            0.008,
            4,
          )
        }
        if (side) continue
        f.use('metal', gold, f.vary(0.1))
        f.slab(
          [
            [X, y - 0.1],
            [X + 0.028, y - 0.055],
            [X + 0.047, y + 0.01],
            [X + 0.05, y + 0.075],
            [X + 0.026, y + 0.056],
            [X, y + 0.088],
            [X - 0.026, y + 0.056],
            [X - 0.05, y + 0.075],
            [X - 0.047, y + 0.01],
            [X - 0.028, y - 0.055],
          ],
          z - 0.014,
          0.036,
          [],
          true,
        )
        f.use('metal', gold, 0.7)
        f.box(X, y - 0.05, z + 0.022, 0.012, 0.1, 0.01)
      }
    }
  }
  // Twisted meeting bar.
  f.use('metal', iron, 1.3)
  for (let i = 0; i < 40; i++) f.box(x, 0.05 + i * 0.06, z + 0.02, 0.03, 0.05, 0.03, 0.012)
}

const gable = (x: number) => 12.4 - 0.404 * Math.abs(x)
// Red marble: slow clouds of brown and wine, thin upright streaks and a few pale specks
// (A47249S). Painted on a mesh of 4 cm, from the foot between `a` and `b` up to `high`.
function redMarble(f: Form, a: XYZ, b: XYZ, high: number) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.04),
    m = Math.ceil(high / 0.04)
  const at = (i: number, j: number): XYZ => [
    a[0] + ((b[0] - a[0]) * i) / n,
    (high * j) / m,
    a[2] + ((b[2] - a[2]) * i) / n,
  ]
  const tone = ([x, y, z]: XYZ): XYZ => {
    const cloud = noise(x * 3.1, y * 2.2, z * 3.1 + 9),
      streak = noise((x + z) * 19, y * 2.4, 4),
      speck = noise(x * 24.7, y * 24.7, z * 24.7) > 0.84 ? 1.7 : 1
    const light = (0.62 + 0.45 * cloud + 0.35 * streak) * speck
    return [0.125 * light, (0.053 + 0.014 * cloud) * light, (0.04 + 0.012 * streak) * light]
  }
  f.use('stone', marble)
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
      const [P, Q, R, S] = [p, q, r, s].map(tone)
      f.tri(p, q, r, undefined, undefined, [P, Q, R])
      f.tri(p, r, s, undefined, undefined, [P, R, S])
    }
}
function front(f: Form) {
  // Gable of one roughcast sheet, pierced by the arch.
  const hole = [
    [-6.2, 0],
    [-6.2, dado],
    ...arch.slice(1).map(([x, y]) => [-x, y]),
    ...arch
      .slice(1, -1)
      .reverse()
      .map(([x, y]) => [x, y]),
    [6.2, dado],
    [6.2, 0],
  ]
  f.use('patchy', roughcast)
  f.slab(
    [[-half, 0], ...hole, [half, 0], [half, gable(half)], [0, gable(0)], [-half, gable(half)]],
    -0.4,
    0.4,
    [],
    true,
  )
  // Wall behind the paper, with the great opening and two small doors.
  const small = (s: number) =>
    Array.from({ length: 21 }, (_, i) => {
      const a = (i * Math.PI) / 20
      return [s * door.x + door.r * Math.cos(a), door.spring + door.r * Math.sin(a)]
    })
  const L = small(-1).reverse(),
    R = small(1).reverse()
  f.use('plaster', 0xd8c79e)
  f.slab(
    [
      [-half + 0.2, 0],
      [-door.x - door.r, 0],
      ...L,
      [-door.x + door.r, 0],
      [-opening, 0],
      [-opening, crown(opening)],
      ...Array.from({ length: 19 }, (_, i) => {
        const x = -opening + ((i + 1) * 2 * opening) / 20
        return [x, crown(x)]
      }),
      [opening, crown(opening)],
      [opening, 0],
      [door.x - door.r, 0],
      ...R,
      [door.x + door.r, 0],
      [half - 0.2, 0],
      [half - 0.2, gable(half)],
      [0, gable(0) - 0.2],
      [-half + 0.2, gable(half)],
    ],
    back - 0.3,
    0.3,
    [],
    true,
  )
  // Shell of the porch behind the paper.
  f.use('plaster', 0xd8c79e)
  for (let i = 1; i < arch.length; i++) {
    const [a, b] = arch[i - 1],
      [c, d] = arch[i]
    f.quad([a, b, back], [a, b, 0], [c, d, 0], [c, d, back])
    f.quad([-a, b, 0], [-a, b, back], [-c, d, back], [-c, d, 0])
  }
  // Red marble dado under a white bead, turned round the arch on the front.
  for (const s of both) {
    const slabs = (x: number, z: number, w: number, d: number) => {
      f.use('stone', marble, f.vary(0.08))
      f.box(x, 0, z, w, dado - 0.03, d, 0.004)
      // The face that is seen, a hair before the slab.
      const e = 0.002
      if (w > d) redMarble(f, [x - w / 2, 0, z + d / 2 + e], [x + w / 2, 0, z + d / 2 + e], dado - 0.03)
      else {
        const X = x - s * (w / 2 + e)
        redMarble(f, [X, 0, z - (s * d) / 2], [X, 0, z + (s * d) / 2], dado - 0.03)
      }
      f.use('plaster', trim)
      f.box(x, dado - 0.03, z, w + 0.04, 0.075, d + 0.04, 0.012)
    }
    slabs(s * 6.61, 0.015, 0.84, 0.05)
    for (const [z0, z1] of [
      [0.02, -1.39],
      [-1.39, back],
    ])
      slabs(s * 6.18, (z0 + z1) / 2, 0.05, z0 - z1 - 0.004)
    slabs(s * ((opening + door.x - door.r) / 2), back + 0.02, door.x - door.r - opening - 0.01, 0.05)
    // Ticket window, high and barred, with four gilt stars under it.
    const x = s * 6.15
    f.use('pane', 0xf3ecd8)
    f.box(x, 2.27, -1.42, 0.02, 0.24, 1.52)
    f.use('plaster', 0xf4efe0)
    f.box(x + s * 0.005, 2.26, -1.42, 0.012, 0.25, 1.52)
    f.use('metal', iron)
    for (const y of [2.22, 2.5]) f.box(x - s * 0.02, y, -1.42, 0.05, 0.035, 1.6)
    for (const z of [-2.2, -1.58, -0.88, -0.65]) f.box(x - s * 0.02, 2.22, z, 0.05, 0.3, 0.035)
    for (const z of [-1.88, -1.23])
      f.at(x - s * 0.02, 0, z, s * 90, () =>
        f.slab(
          [
            [0, 2.26],
            [0.03, 2.33],
            [0.01, 2.37],
            [0, 2.43],
            [-0.01, 2.37],
            [-0.03, 2.33],
          ],
          0,
          0.015,
          [],
          true,
        ),
      )
    f.use('metal', gold)
    for (let i = 0; i < 4; i++) f.box(x - s * 0.005, 2.09, -1.75 + i * 0.24, 0.03, 0.045, 0.045, 0.01)
  }
  // Pavement of the porch.
  f.use('stone', 0xb9b1a0)
  f.box(0, -0.02, -1.4, 12.4, 0.05, 2.9)
}

function ironwork(f: Form) {
  screen(f, -opening, opening, 2.53, back + 0.02, crown)
  for (const x of [-2.5, -0.92, 0.66, 2.42]) sheaf(f, x, 0.31, 3)
  gate(f, -1.71, 1.24, back + 0.06)
  gate(f, -0.13, 1.24, back + 0.06)
  gate(f, 1.54, 1.42, back + 0.06)
  for (const s of both) {
    const c = s * door.x
    const top = (x: number) => door.spring + Math.sqrt(Math.max(0, door.r ** 2 - (x - c) ** 2))
    f.use('metal', iron)
    for (let k = 1; k < 14; k++) {
      const x = c - door.r + (k * 2 * door.r) / 14
      if (k % 2) wave(f, x, 2.5, top(x) - 0.02 - (Math.abs(x - c) < 0.36 ? 0.4 : 0), back - 0.06)
      else {
        f.box(x, 2.5, back - 0.06, 0.016, 0.42, 0.016)
        eye(f, x, 2.92, 3.08, back - 0.06, 0.024)
        eye(f, x, 3.07, 3.21, back - 0.06, 0.036)
        eye(f, x, 3.2, 3.36, back - 0.06, 0.024)
        if (top(x) > 3.4) f.box(x, 3.36, back - 0.06, 0.016, top(x) - 3.38, 0.016)
        f.use('metal', gold)
        f.box(x, 3.11, back - 0.06, 0.034, 0.06, 0.034, 0.008)
        f.use('metal', iron)
      }
    }
    for (const e of both) rosette(f, c + e * 0.28, 3.78, back - 0.05)
    for (const e of both) sheaf(f, c + e * 0.8, 0.27, 2.95)
    gate(f, c, 1.24, back - 0.02)
  }
}

// Lobby behind the grille. Its paper hangs in dominiquePaper.
function lobby(f: Form) {
  f.use('plaster', 0xb9aa84)
  f.box(0, 0, -10.6, 13.6, 9.3, 0.2)
  f.box(0, 9.3, -6.7, 13.6, 0.12, 7.6)
  for (const s of both) f.box(s * 6.75, 0, -6.7, 0.24, 9.3, 7.4)
  f.use('stone', 0x8f8674)
  f.box(0, -0.02, -6.7, 17, 0.05, 7.8)
  // Steps and three doors to the hall.
  for (let i = 0; i < 3; i++) f.box(0, 0, -10.1 + i * 0.3, 6.2 - i * 0.02, 0.45 - i * 0.15, 0.62)
  f.use('wood', 0x3c2c22)
  for (const x of [-1.9, 0, 1.9]) f.box(x, 0.45, -10.45, 1.5, 2.6, 0.12, 0.02)
  f.use('pane', 0xe8dcae)
  for (const x of [-1.9, 0, 1.9]) for (const e of both) f.box(x + e * 0.34, 1.4, -10.38, 0.5, 1.4, 0.02)
}

function roof(f: Form) {
  const eave = 9.1,
    z0 = 0.14,
    y = (x: number, o = 0) => 12.98 - 0.41 * Math.abs(x) + o
  const len = z0 - end + 0.15,
    mid = (z0 + end - 0.15) / 2
  for (const s of both) {
    // Verge and eaves of one deep boxed band.
    f.use('zinc', copper)
    const p = (x: number, v: number, z: number) => [s * x, v, z] as [number, number, number]
    const face = (z: number, out: boolean) => {
      const q = [p(0, gable(0), z), p(eave, gable(eave), z), p(eave, y(eave), z), p(0, y(0), z)] as const
      if (out === s > 0) f.quad(q[0], q[1], q[2], q[3])
      else f.quad(q[1], q[0], q[3], q[2])
    }
    face(z0, true)
    face(z0 - len, false)
    const top = [
      p(0, y(0), z0),
      p(eave, y(eave), z0),
      p(eave, y(eave), z0 - len),
      p(0, y(0), z0 - len),
    ] as const
    const low = [
      p(0, gable(0), z0),
      p(eave, gable(eave), z0),
      p(eave, gable(eave), z0 - len),
      p(0, gable(0), z0 - len),
    ] as const
    if (s > 0) {
      f.quad(top[0], top[1], top[2], top[3])
      f.quad(low[1], low[0], low[3], low[2])
    } else {
      f.quad(top[1], top[0], top[3], top[2])
      f.quad(low[0], low[1], low[2], low[3])
    }
    f.box(s * (eave - 0.01), gable(eave), mid, 0.04, y(eave) - gable(eave), len)
    // Standing seams.
    f.use('zinc', copper, 0.9)
    for (let z = z0 - 0.62; z > end; z -= 0.62)
      f.bar(p(0.05, y(0.05, 0.015), z), p(eave, y(eave, 0.015), z), 0.03, 0.04)
    // Raised glazed roof over the middle of the hall, from the air photograph.
    const a = -10.3,
      b = -52,
      w = 5.7
    f.use('zinc', 0x8d9490)
    f.box(s * w, y(w) - 0.2, (a + b) / 2, 0.12, 0.75, a - b)
    f.use('glass', 0xa9b2ae)
    const g = [
      p(0, y(0, 0.75), a),
      p(w + 0.1, y(w, 0.55), a),
      p(w + 0.1, y(w, 0.55), b),
      p(0, y(0, 0.75), b),
    ] as const
    if (s > 0) f.quad(g[0], g[1], g[2], g[3])
    else f.quad(g[1], g[0], g[3], g[2])
    f.use('zinc', 0x7d8783)
    for (let i = 0; i <= 52; i++) {
      const z = a + ((b - a) * i) / 52
      f.bar(p(0, y(0, 0.77), z), p(w + 0.1, y(w, 0.57), z), i % 4 ? 0.03 : 0.07, 0.05)
    }
    f.bar(p(w / 2, (y(0, 0.77) + y(w, 0.57)) / 2, a), p(w / 2, (y(0, 0.77) + y(w, 0.57)) / 2, b), 0.05)
    for (const z of [a, b]) {
      const q = [
        p(0, y(0) - 0.1, z),
        p(w, y(w) - 0.1, z),
        p(w, y(w, 0.55), z),
        p(0, y(0, 0.75), z),
      ] as const
      if ((z === a) === s > 0) f.quad(q[0], q[1], q[2], q[3])
      else f.quad(q[1], q[0], q[3], q[2])
    }
  }
  f.use('zinc', copper, 0.85)
  f.box(0, y(0) - 0.02, (z0 - 10.3) / 2, 0.22, 0.08, z0 + 10.3, 0.02)
}

function walls(f: Form) {
  const top = gable(half)
  for (const s of both) {
    f.use('patchy', roughcast)
    f.box(s * (half - 0.15), 0, (end - 0.4) / 2, 0.3, top, -end - 0.4)
    f.use('stone', 0x9c958a)
    f.box(s * (half + 0.01), 0, end / 2, 0.08, 0.45, -end)
    // Piers mark the bays under a plain moulded eaves course.
    f.use('patchy', roughcast, 1.03)
    for (const z of [-0.6, -10.6, -17.6, -27, -38, -47.4, end + 0.5])
      f.box(s * (half + 0.05), 0.45, z, 0.16, top - 0.75, 0.75, 0.02)
    f.use('plaster', trim)
    f.box(s * (half + 0.07), top - 0.32, end / 2, 0.2, 0.12, -end, 0.02)
    f.box(s * (half + 0.12), top - 0.2, end / 2, 0.3, 0.2, -end, 0.03)
    // Bow windows between pairs of round columns.
    for (const z of [-22.3, -42.8]) bow(f, s, z)
    // Tall windows in the bays between.
    for (const z of [-14, -32.5, -51]) {
      f.use('plaster', trim)
      f.box(s * (half + 0.02), 1.5, z, 0.1, 4.4, 2.3, 0.02)
      f.use('glass', 0x3b4543)
      f.box(s * (half + 0.045), 1.65, z, 0.08, 4.1, 2.0)
      f.use('wood', trim)
      for (const e of [-0.5, 0, 0.5]) f.box(s * (half + 0.09), 1.65, z + e, 0.05, 4.1, 0.045)
      for (let i = 1; i < 6; i++) f.box(s * (half + 0.09), 1.65 + i * 0.683, z, 0.05, 0.035, 2)
      f.use('plaster', trim)
      f.box(s * (half + 0.1), 1.42, z, 0.3, 0.09, 2.5, 0.02)
    }
  }
  // Garden end, with the two covered links of the plan.
  f.use('patchy', roughcast)
  f.slab(
    [
      [-half, 0],
      [half, 0],
      [half, top],
      [0, gable(0)],
      [-half, top],
    ],
    end,
    0.3,
    [],
    true,
  )
  f.at(0, 0, end, 180, () => {
    // Three tall lights in the gable and a course at the eaves.
    f.use('plaster', trim)
    f.box(0, top - 0.3, 0.06, 2 * half, 0.24, 0.16, 0.02)
    f.use('stone', 0x9c958a)
    f.box(0, 0, 0.03, 2 * half, 0.45, 0.08)
    for (const [x, h] of [
      [-2.4, 3.2],
      [0, 3.9],
      [2.4, 3.2],
    ]) {
      f.use('plaster', trim)
      f.box(x, 4.5, 0.04, 1.7, h, 0.12, 0.02)
      f.use('glass', 0x3b4543)
      f.box(x, 4.65, 0.07, 1.4, h - 0.3, 0.08)
      f.use('wood', trim)
      for (const e of [-0.35, 0, 0.35]) f.box(x + e, 4.65, 0.12, 0.05, h - 0.3, 0.04)
      for (let y = 5.3; y < 4.4 + h; y += 0.65) f.box(x, y, 0.12, 1.4, 0.035, 0.04)
    }
    // The north corner has room for one low window beside the links.
    {
      const x = -5.9
      f.use('glass', 0x3b4543)
      f.box(x, 1.4, 0.05, 1.8, 2.2, 0.08)
      f.use('wood', trim)
      for (const e of [-0.9, -0.45, 0, 0.45, 0.9]) f.box(x + e, 1.35, 0.1, 0.06, 2.3, 0.06)
      for (const y of [1.35, 2.1, 2.85, 3.6]) f.box(x, y, 0.1, 1.86, 0.05, 0.06)
    }
  })
  for (const x of [-6.1, -0.85]) {
    f.use('patchy', roughcast)
    for (const e of both) f.box(x + e * 0.95, 0, end - 2.75, 0.18, 3.1, 5.5)
    f.use('zinc', copper)
    f.box(x, 3.1, end - 2.75, 2.3, 0.18, 5.7, 0.02)
    f.use('wood', 0x4a3627)
    f.box(x, 0, end - 0.03, 1.5, 2.6, 0.1)
  }
}
function bow(f: Form, s: number, z: number) {
  f.at(s * half, 0, z, -s * 90, () => {
    const plan = [
      [-2.2, 0],
      [-1.25, 1.1],
      [1.25, 1.1],
      [2.2, 0],
    ]
    for (let i = 0; i < 3; i++) {
      const [a, b] = plan[i],
        [c, d] = plan[i + 1],
        l = Math.hypot(c - a, d - b)
      f.at((a + c) / 2, 0, (b + d) / 2, (Math.atan2(-(d - b), c - a) * -180) / Math.PI, () => {
        f.use('patchy', roughcast)
        f.box(0, 0, -0.08, l, 0.95, 0.2)
        f.box(0, 3.9, -0.08, l, 0.5, 0.2)
        f.use('glass', 0x3b4543)
        f.box(0, 0.95, -0.1, l, 2.95, 0.04)
        f.use('wood', trim)
        const n = i === 1 ? 5 : 3
        for (let k = 0; k <= n; k++) f.box(-l / 2 + (k * l) / n, 0.95, -0.06, 0.06, 2.95, 0.07)
        for (const y of [0.95, 1.7, 2.45, 3.2, 3.86]) f.box(0, y, -0.06, l, 0.045, 0.06)
        f.use('plaster', trim)
        f.box(0, 0.9, 0.02, l + 0.05, 0.08, 0.26, 0.02)
        f.box(0, 4.4, 0.02, l + 0.14, 0.1, 0.42, 0.02)
      })
    }
    f.use('zinc', copper)
    f.slab(
      plan.map(([a, b]) => [a * 1.04, b + 0.1]),
      0,
      0,
    )
    f.box(0, 4.45, 0.5, 2.7, 0.12, 1.3, 0.02)
    for (const e of both)
      for (const o of [2.75, 3.5]) {
        f.use('stone', 0xd9d3c4)
        f.lathe(
          e * o,
          0.55,
          [
            [0, 0.3],
            [0.2, 0.3],
            [0.2, 0.22],
            [3.8, 0.19],
            [3.8, 0.27],
            [4.0, 0.27],
            [4.0, 0],
          ],
          16,
        )
      }
    for (const e of both) {
      f.use('plaster', trim)
      f.box(e * 3.12, 4, 0.5, 1.4, 0.4, 0.75, 0.02)
    }
  })
}

export function porteDominiqueFabert() {
  const f = new Form(247)
  front(f)
  ironwork(f)
  lobby(f)
  walls(f)
  roof(f)
  return f
}
