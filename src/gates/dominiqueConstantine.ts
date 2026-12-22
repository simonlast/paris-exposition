import { Vector3 } from 'three'
import { Form } from '../cours/form.ts'
import { paper } from '../paintings.ts'
import { both } from './parts.ts'

// The Porte Saint-Dominique-Constantine, on the rue de Constantine. Its patio
// was photographed in A45673S and A45674S: a white hall front with an arched
// door, two planted beams and two mosaic pools with a bowl at each end. The
// camera was solved on the official plan. No photograph of the street face is
// known. It is kept plain, in the forms and colours of the patio.
// Local x runs north, y up and z east to the street.
export const patio = {
  hall: -8.52,
  screen: -1.5,
  street: -0.2,
  beam: 8.05,
  soffit: 3.05,
  top: 3.85,
  half: 8.3,
  end: -48.6,
}
const white = 0xe6e0d0,
  brown = 0x7d5137,
  brick = 0x8f6440,
  ochre = 0xb0834e,
  leaf = [0x3e5a2c, 0x4d6b35, 0x5d7a3f, 0x36502a],
  coleus = [0x5e2a26, 0x733430, 0x4a2622, 0x8a4a3c]
const eave = 4.2,
  rise = 0.38
const roofline = (x: number) => eave + rise * (patio.half - Math.abs(x))

type Point = [number, number]
// Keyhole outline of a pool, from the plan. It opens to the ring of the bowl.
const poolX = 10,
  bowlX = 14,
  bowlZ = -4.5
function keyhole(s: number): Point[] {
  const p: Point[] = [
    [-0.42, 2.02],
    [-1.05, 2.02],
    [-2.05, 1.02],
    [-2.05, -1.02],
    [-1.05, -2.02],
    [1.05, -2.02],
    [2.05, -1.02],
    [2.05, 1.02],
    [1.05, 2.02],
    [0.42, 2.02],
    [0.42, 3.05],
  ]
  // Ring round the foot of the bowl, open towards the pool.
  for (let i = 0; i <= 14; i++) {
    const a = 0.5 + (i * (2 * Math.PI - 1)) / 14
    p.push([0.95 * Math.sin(a), 4 - 0.95 * Math.cos(a)])
  }
  p.push([-0.42, 3.05])
  // Round every corner a little.
  let q = p
  for (let k = 0; k < 2; k++)
    q = q.flatMap(([a, b], i) => {
      const [c, d] = q[(i + 1) % q.length]
      const t = Math.min(0.25, 0.16 / (Math.hypot(c - a, d - b) || 1))
      return [
        [a + (c - a) * t, b + (d - b) * t],
        [c - (c - a) * t, d - (d - b) * t],
      ] as Point[]
    })
  return q.map(([a, b]) => [s * (poolX + b), bowlZ + a])
}

export function patioMosaic() {
  const at: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const glaze = { tone: 0x8b9aad, glaze: true, mirror: true }
  // Grid of points, wound so that its face looks along `out`.
  const grid = (rows: [number, number, number, number, number][][], out: (p: Vector3) => Vector3) => {
    const from = at.length / 3,
      n = rows[0].length
    for (const row of rows)
      for (const [x, y, z, u, v] of row) {
        at.push(x, y, z)
        uv.push(u, v)
      }
    const P = (i: number) => new Vector3(at[3 * i], at[3 * i + 1], at[3 * i + 2])
    for (let j = 0; j < rows.length - 1; j++)
      for (let i = 0; i < n - 1; i++) {
        const a = from + j * n + i,
          b = a + n
        const p = P(a),
          face = P(a + 1)
            .sub(p)
            .cross(P(b + 1).sub(p))
        if (face.dot(out(p)) >= 0) index.push(a, a + 1, b + 1, a, b + 1, b)
        else index.push(a, b + 1, a + 1, a, b, b + 1)
      }
  }
  // Rounded kerb of broken tiles, 34 cm wide, swept round each pool.
  for (const s of both) {
    const line = keyhole(s),
      n = line.length,
      rows: [number, number, number, number, number][][] = []
    let run = 0
    for (let i = 0; i <= n; i++) {
      const [x, z] = line[i % n],
        [a, b] = line[(i + n - 1) % n],
        [c, d] = line[(i + 1) % n]
      if (i) run += Math.hypot(x - line[i - 1][0], z - line[i - 1][1])
      const l = Math.hypot(c - a, d - b) || 1,
        nx = (d - b) / l,
        nz = -(c - a) / l
      rows.push(
        Array.from({ length: 11 }, (_, k) => {
          const t = (k / 10) * Math.PI,
            o = 0.17 * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.7
          return [x + nx * o, 0.29 * Math.sin(t) ** 0.62 - 0.02, z + nz * o, run / 2, k / 5]
        }),
      )
    }
    // Away from the spine of the kerb.
    grid(rows, (p) => {
      let best = 1e9,
        o = new Vector3(0, 1, 0)
      for (const [x, z] of line) {
        const d = Math.hypot(p.x - x, p.z - z)
        if (d < best) {
          best = d
          o = new Vector3(p.x - x, 0.12, p.z - z)
        }
      }
      return o
    })
  }
  paper('mosaic-rim', at.splice(0), uv.splice(0), index.splice(0), glaze)
  const turned = (section: Point[], x: number, z: number, round: number, v0: number, v1: number) => {
    const rows = section.map(([y, r], j) =>
      Array.from({ length: 37 }, (_, i) => {
        const a = (i * Math.PI) / 18
        return [
          x + r * Math.sin(a),
          y,
          z + r * Math.cos(a),
          (i / 36) * round,
          v0 + ((v1 - v0) * j) / (section.length - 1),
        ] as [number, number, number, number, number]
      }),
    )
    grid(rows, (p) => new Vector3(p.x - x, 0, p.z - z))
  }
  for (const s of both)
    turned(
      [
        [0, 0.25],
        [0.35, 0.235],
        [0.7, 0.225],
        [0.99, 0.24],
      ],
      s * bowlX,
      bowlZ,
      4,
      0,
      1,
    )
  paper('mosaic-column', at.splice(0), uv.splice(0), index.splice(0), { ...glaze, tone: 0xa3a597 })
  for (const s of both)
    turned(
      [
        [0.97, 0.25],
        [1.01, 0.4],
        [1.08, 0.53],
        [1.16, 0.62],
        [1.24, 0.67],
        [1.32, 0.68],
      ],
      s * bowlX,
      bowlZ,
      6,
      -0.55,
      1,
    )
  paper('mosaic-bowl', at, uv, index, { ...glaze, tone: 0x4a4f58 })
}

// Band of brown brick with small square studs, seen on the beams.
function band(f: Form, l: number, r: number, y: number, z: number, h = 0.085) {
  f.use('stone', brick)
  f.box((l + r) / 2, y, z, r - l, h, 0.02)
  const n = Math.round((r - l) / 0.17)
  for (let i = 0; i < n; i++) {
    f.use('stone', i % 2 ? 0xa9793f : 0x7a4e34, f.vary(0.12))
    f.box(l + ((i + 0.5) * (r - l)) / n, y + h * 0.18, z + 0.006, 0.085, h * 0.64, 0.02, 0.004)
  }
}
const up = new Vector3(0, 1, 0)
// Loose climbing foliage in a box, thinning upwards, with a few blossoms.
function hedge(
  f: Form,
  l: number,
  r: number,
  y: number,
  z: number,
  h: number,
  d: number,
  count: number,
) {
  for (let i = 0; i < count; i++) {
    const t = f.random() ** 1.3,
      clump = 0.72 + 0.28 * Math.sin((l + i) * 0.7)
    const p = [l + f.random() * (r - l), y + t * h * clump, z + (f.random() - 0.5) * d] as const
    f.leaf(p, new Vector3(f.random() - 0.5, 0.5, f.random() - 0.3), 0.075 + 0.05 * f.random(), leaf)
  }
  for (let i = 0; i < count / 22; i++) {
    const p = [
      l + f.random() * (r - l),
      y + 0.1 + 0.3 * f.random() * h,
      z + (f.random() - 0.35) * d,
    ] as const
    f.leaf(p, up, 0.07, [0xeadfd6, 0xe2b9b4, 0xf2ece0])
  }
}
// Trailer hanging over the face of a beam.
function trailer(f: Form, x: number, y: number, z: number, length: number, count: number) {
  // Two or three stems drift apart and thin out as they fall.
  const stems = [0, 1, 2].map(() => ({
    lean: (f.random() - 0.5) * 0.35,
    bend: f.random() * 6,
    long: 0.45 + 0.55 * f.random(),
  }))
  for (let i = 0; i < count; i++) {
    const { lean, bend, long } = stems[i % 3],
      t = f.random() ** 1.3 * long,
      wide = 0.24 * (1.1 - t)
    f.leaf(
      [
        x + lean * t + 0.04 * Math.sin(t * 9 + bend) + (f.random() - 0.5) * wide,
        y - t * length,
        z + 0.03 + 0.09 * f.random() * (1.2 - t),
      ],
      new Vector3(f.random() - 0.5, 0.1, 1),
      0.06 + 0.03 * f.random(),
      leaf,
    )
  }
}

function beams(f: Form) {
  const { hall, screen, beam, soffit, top } = patio
  const l = hall,
    r = screen,
    mid = (l + r) / 2,
    w = r - l
  for (const s of both)
    f.at(s * beam, 0, 0, 0, () => {
      f.use('plaster', white)
      f.box(0, soffit, mid, 0.62, top - soffit, w + 0.2, 0.015)
      f.use('stone', 0x8a6a4e)
      f.box(0, soffit - 0.012, mid, 0.56, 0.02, w)
      f.use('metal', 0x5b4a3a)
      for (const e of both) f.box(e * 0.3, top, mid, 0.03, 0.04, w)
      // Square piers at both ends, a dark tile panel at the head of each.
      for (const [z, k] of [
        [l + 0.18, 1],
        [r - 0.18, -1],
      ]) {
        f.use('stone', 0xd9d2c0)
        f.box(0, 0, z, 0.62, soffit, 0.4, 0.012)
        f.use('plaster', brown)
        f.box(0, 0, z, 0.66, 0.45, 0.44, 0.01)
        f.use('stone', 0x5f4a38)
        for (let i = 0; i < 5; i++) f.box(0, 2.48 + i * 0.105, z + k * 0.205, 0.5, 0.09, 0.03, 0.008)
      }
      // Both faces carry two bands of brick.
      for (const e of both)
        f.at(e * 0.31, 0, mid, -e * 90, () => {
          band(f, -w / 2, w / 2, 3.12, 0)
          band(f, -w / 2, w / 2, 3.6, 0)
          for (let i = 0; i < 7; i++) {
            const x = -w / 2 + 0.35 + (i * (w - 0.7)) / 6 + 0.2 * (f.random() - 0.5)
            trailer(f, x, top + 0.05, 0, 0.6 + 0.5 * f.random(), 90)
          }
        })
      f.at(0, 0, mid, 90, () => hedge(f, -w / 2, w / 2, top - 0.02, 0, 0.85, 0.5, 2300))
    })
}

// Gabled wall with an arched opening, used for the hall front and the screen.
function gabled(f: Form, z: number, t: number, opening: Point[], left = patio.half, high = 0) {
  const top = (x: number) => roofline(x) + high
  f.use('plaster', white)
  f.slab(
    [[-left, 0], ...opening, [left, 0], [left, top(left)], [0, top(0)], [-left, top(left)]],
    z - t,
    t,
    [],
    true,
  )
}
const archway = (c: number, half: number, spring: number, crown: number, n = 20): Point[] => [
  [c - half, 0],
  ...Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI - (i * Math.PI) / n
    return [c + half * Math.cos(a), spring + (crown - spring) * Math.sin(a)] as Point
  }),
  [c + half, 0],
]

function front(f: Form) {
  const { hall, half } = patio
  const door = archway(-0.1, 2.15, 2.3, 3.92)
  gabled(f, hall, 0.5, door)
  // Round tile ends along the verge.
  verge(f, hall + 0.04)
  f.use('plaster', brown)
  for (const s of both) f.box(s * ((half + 2.3) / 2), 0, hall + 0.01, half - 2.4, 0.45, 0.05)
  // Recessed doors in thin gilt wood, one south leaf thrown open and painted white.
  const z = hall - 0.45
  f.use('plaster', 0xd6cdba)
  f.slab(archway(-0.1, 2.3, 2.3, 4.05), z - 0.75, 0.04)
  const crown = (x: number) => 2.3 + 1.6 * Math.sqrt(Math.max(0, 1 - ((x + 0.1) / 2.15) ** 2))
  const glazed = (l: number, r: number, cols: number, paint: number) => {
    const w = r - l
    f.use('pane', 0xcfd6d2)
    f.slab(
      [
        [l, 0.62],
        [r, 0.62],
        ...Array.from({ length: 7 }, (_, i) => {
          const x = r - (i * w) / 6
          return [x, crown(x) - 0.06]
        }),
      ],
      z - 0.01,
      0.01,
    )
    f.use('wood', paint)
    for (const x of [l + 0.04, r - 0.04]) f.box(x, 0.12, z, 0.08, crown(x) - 0.16, 0.07, 0.008)
    f.box((l + r) / 2, 0.12, z, w, 0.5, 0.05, 0.01)
    f.box((l + r) / 2, 0.24, z + 0.02, w - 0.24, 0.26, 0.04, 0.01)
    for (let i = 1; i < cols; i++) {
      const x = l + (i * w) / cols
      f.box(x, 0.62, z, 0.03, crown(x) - 0.68, 0.04)
    }
    for (let y = 1.04; y < Math.max(crown(l), crown(r)) - 0.15; y += 0.42)
      f.box((l + r) / 2, y, z, w, 0.03, 0.04)
    for (let i = 0; i < 8; i++) {
      const a = l + (i * w) / 8,
        b = l + ((i + 1) * w) / 8
      f.bar([a, crown(a) - 0.05, z], [b, crown(b) - 0.05, z], 0.08, 0.06)
    }
  }
  glazed(-2.2, -1.85, 1, ochre)
  glazed(-1.8, -0.2, 3, ochre)
  f.use('metal', 0x8a7350)
  f.box(-0.25, 1.0, z + 0.07, 0.03, 0.75, 0.03, 0.01)
  // The north leaf is thrown right back against the wall.
  f.at(1.75, 0, hall + 0.05, 24, () => {
    f.use('wood', 0xe8e2d2)
    const h = (x: number) => 3.62 - 0.32 * (x / 1.9) ** 2
    for (const x of [0.05, 1.85]) f.box(x, 0.2, 0, 0.1, h(1.9 - x) - 0.2, 0.06, 0.008)
    f.box(0.95, 0.2, 0, 1.8, 0.5, 0.05, 0.01)
    f.box(0.95, 0.3, 0.02, 1.55, 0.3, 0.04, 0.01)
    for (const x of [0.65, 1.25]) f.box(x, 0.7, 0, 0.03, h(1.9 - x) - 0.72, 0.035)
    for (let i = 0; i < 7; i++) f.box(0.95, 0.7 + i * 0.4, 0, 1.8, 0.03, 0.035)
    for (let i = 0; i < 6; i++) {
      const a = (i * 1.9) / 6,
        b = ((i + 1) * 1.9) / 6
      f.bar([a, h(1.9 - a), 0], [b, h(1.9 - b), 0], 0.09, 0.06)
    }
    f.use('pane', 0xdfe5e2)
    f.box(0.95, 0.7, 0, 1.75, 2.65, 0.01)
  })
  // Two broad steps before the door.
  f.use('stone', 0xe4decf)
  f.box(-0.1, 0, hall + 0.55, 6.0, 0.12, 1.15, 0.02)
  f.box(-0.1, 0.1, hall + 0.25, 5.3, 0.13, 0.75, 0.02)
  for (const s of both) {
    // Side doors under a bent hood, beside a reeded pilaster.
    f.at(s * 5.85, 0, hall, 0, () => {
      f.use('glass', 0x4b4a42)
      f.box(0, 0.3, 0.0, 1.5, 2.3, 0.06)
      f.use('plaster', 0xeee6d4)
      for (const e of both) f.box(e * 0.36, 0.5, 0.035, 0.5, 2.0, 0.012)
      f.use('wood', ochre)
      for (const x of [-0.75, -0.06, 0.06, 0.75]) f.box(x, 0.05, 0.06, 0.09, 2.6, 0.08, 0.01)
      for (const e of both) f.box(e * 0.4, 0.05, 0.06, 0.035, 2.6, 0.06)
      for (const y of [0.05, 0.42, 1.95, 2.58]) f.box(0, y, 0.06, 1.5, 0.045, 0.06)
      f.use('metal', 0x6d5c42)
      for (const e of both) f.box(e * 0.13, 1.18, 0.13, 0.13, 0.025, 0.03, 0.008)
      f.use('stone', 0xe4decf)
      f.box(0, 0, 0.35, 2.3, 0.14, 0.8, 0.02)
      f.use('plaster', white)
      for (const e of both)
        for (let i = 0; i < 4; i++)
          f.box(e * (0.95 + i * 0.14), 0.45, 0.02 + 0.03 * (3 - i), 0.13, 2.15, 0.12, 0.012)
      f.use('stone', 0xa98a63)
      f.box(0, 2.62, 0.22, 2.75, 0.07, 0.62, 0.012)
      f.use('stone', brick)
      f.box(0, 2.69, 0.16, 2.6, 0.05, 0.46, 0.01)
    })
    // Arched niche lined with broken tile beside the great door.
    f.at(s * 3.2, 0, hall, 0, () => {
      f.use('tile', 0x27292c)
      f.slab(
        archway(0, 0.26, 1.98, 2.36, 12).map(([x, y]) => [x, Math.max(y, 1.1)]),
        0.002,
        0.012,
      )
      chips(f, 0, 1.98, 0.29, 0.37, 0.02, 26)
      f.use('metal', 0xcfcabb)
      for (let i = 0; i < 26; i++) {
        const a = f.random() * 6.28,
          x = (f.random() - 0.5) * 0.36,
          y = 1.2 + f.random() * 0.75
        f.bar([x, y, 0.03], [x + 0.11 * Math.cos(a), y + 0.11 * Math.sin(a), 0.03], 0.01, 0.01)
      }
    })
    planter(f, s * 4.4, hall + 0.56, s)
  }
  // Small cuts under the verge.
  f.use('plaster', 0xa89f8c)
  for (const s of both)
    for (let i = 0; i < 9; i++)
      f.box(s * (4.3 + i * 0.42), 3.42 - (i % 2) * 0.03, hall + 0.004, 0.09, 0.2 + (i % 3) * 0.05, 0.012)
}
// Tile chips round the head of a small arch.
function chips(f: Form, x: number, y: number, rx: number, ry: number, z: number, n: number) {
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const [u, v] =
      t < 0.25
        ? [-rx, y - 0.8 * (1 - t / 0.25)]
        : t > 0.75
          ? [rx, y - (0.8 * (t - 0.75)) / 0.25]
          : [
              -rx * Math.cos(((t - 0.25) / 0.5) * Math.PI),
              y + ry * Math.sin(((t - 0.25) / 0.5) * Math.PI),
            ]
    f.use('tile', [0xd8d6cb, 0x8ea0b5, 0xe6e2d4, 0x6f86a3][i % 4], f.vary(0.1))
    f.box(x + u, v - 0.035, z, 0.07, 0.07, 0.02, 0.006)
  }
}
// Stepped flower stand of blue and white tile with an arched spout below.
function planter(f: Form, x: number, z: number, s: number) {
  f.at(x, 0, z, 0, () => {
    f.use('plaster', 0xd8d8d0)
    f.slab(
      [
        [-0.68, 0],
        [0.68, 0],
        [0.68, 0.62],
        [0.42, 0.98],
        [-0.42, 0.98],
        [-0.68, 0.62],
      ],
      -0.5,
      0.96,
    )
    // Courses of small tiles on the front and flanks.
    const half = (y: number) => (y < 0.62 ? 0.68 : 0.68 - ((y - 0.62) / 0.36) * 0.26)
    for (let j = 0; j < 14; j++) {
      const y = 0.02 + j * 0.068,
        w = half(y + 0.05)
      const n = Math.round((2 * w) / 0.075)
      for (let i = 0; i < n; i++) {
        const u = -w + ((i + 0.5) * 2 * w) / n
        if (Math.abs(u) < 0.24 && y < 0.62) continue
        const k = (i + 2 * j) % 5
        f.use('tile', [0xe9e8e0, 0xdfe0dc, 0x7e96b4, 0xe9e8e0, 0xb4c0cb][k], f.vary(0.08))
        f.box(u, y, 0.462, (2 * w) / n - 0.008, 0.06, 0.014)
      }
      for (const e of both) {
        const m = 12
        for (let i = 0; i < m; i++) {
          f.use('tile', j % 2 ? [0x38435a, 0xb08a4a, 0x2f3a52][i % 3] : 0xe2e1d8, f.vary(0.08))
          f.box(e * (w + 0.004), y, -0.46 + (i + 0.5) * 0.077, 0.014, 0.06, 0.069)
        }
      }
    }
    f.use('tile', 0x1f2226)
    f.slab(archway(0, 0.2, 0.36, 0.6, 12), 0.455, 0.012)
    chips(f, 0, 0.36, 0.235, 0.27, 0.472, 24)
    // Half round trough, blue with a gilt line.
    f.use('tile', 0x53657a)
    f.lathe(
      0,
      0.5,
      [
        [0, 0.24],
        [0.1, 0.33],
        [0.24, 0.36],
        [0.27, 0.34],
        [0.25, 0.28],
        [0.2, 0],
      ],
      22,
    )
    f.use('tile', 0xb99a55)
    for (let i = 0; i < 26; i++) {
      const a = (i * Math.PI) / 13
      f.at(0.355 * Math.sin(a), 0, 0.5 + 0.355 * Math.cos(a), (-a * 180) / Math.PI, () =>
        f.box(0, 0.14 + 0.03 * Math.sin(i * 1.4), 0, 0.06, 0.022, 0.014),
      )
    }
    // Pot of geraniums spilling ivy.
    f.use('tile', 0xb9c3cc)
    f.lathe(
      0,
      -0.05,
      [
        [0.98, 0.2],
        [1.05, 0.34],
        [1.3, 0.46],
        [1.36, 0.46],
        [1.34, 0.4],
        [1.3, 0],
      ],
      24,
    )
    const spill = (n: number, paint: number[], size: number, fn: () => [number, number, number]) => {
      for (let i = 0; i < n; i++)
        f.leaf(fn(), new Vector3(f.random() - 0.5, 0.6, f.random()), size, paint)
    }
    spill(420, [0x587a3c, 0x7d9654, 0x9caf73, 0x47662f], 0.08, () => {
      const a = f.random() * 6.283,
        r = 0.36 + 0.24 * f.random(),
        t = f.random()
      return [
        r * Math.sin(a) * 1.15,
        1.42 - t * (0.35 + 0.4 * (Math.sin(3 * a + s) * 0.5 + 0.5)),
        -0.05 + r * Math.cos(a),
      ]
    })
    spill(260, [0x7c2f38, 0x99404a, 0x5e2730, 0x4c6233], 0.075, () => {
      const a = f.random() * 6.283,
        r = 0.4 * Math.sqrt(f.random())
      return [r * Math.sin(a), 1.4 + 0.42 * f.random() * (1 - r), -0.05 + r * Math.cos(a)]
    })
  })
}
// Tiles end on in two rows along the slope of a gable.
function verge(f: Form, z: number, high = 0) {
  const n = 46
  for (const s of both)
    for (let i = 0; i <= n; i++) {
      const x = s * patio.half * (i / n),
        y = roofline(x) + high
      f.use('stone', 0x94775f, f.vary(0.14))
      f.tube(
        [
          [x, y + 0.05, z - 0.4],
          [x, y + 0.05, z + 0.06],
        ],
        0.085,
        8,
      )
    }
}

function screen(f: Form) {
  const { screen, street, half } = patio
  const t = street - screen,
    mid = (street + screen) / 2,
    way = archway(0, 3.05, 1.9, 4.1, 28)
  gabled(f, street, t, way)
  verge(f, street + 0.03)
  f.at(0, 0, 0, 180, () => verge(f, 0.03 - screen))
  f.use('plaster', brown)
  for (const s of both) {
    f.box(s * ((half + 3.1) / 2), 0, mid, half - 3.1, 0.6, t + 0.1)
    // Slit windows seen from the patio.
    for (const e of [street, screen])
      for (const [y, h] of [
        [1.45, 0.65],
        [2.85, 0.75],
      ]) {
        const k = e === street ? 1 : -1
        f.use('glass', 0x3a332a)
        f.box(s * 4.15, y, e + k * 0.004, 0.22, h, 0.02)
        f.use('stone', brick)
        for (const g of both) f.box(s * 4.15 + g * 0.14, y - 0.04, e + k * 0.01, 0.05, h + 0.08, 0.03)
      }
    // Two round columns of the plan under a heavy lintel.
    f.use('stone', 0xd9d2c0)
    f.lathe(
      s * 3.75,
      street + 0.35,
      [
        [0, 0.5],
        [0.45, 0.5],
        [0.45, 0.42],
        [3.0, 0.4],
        [3.0, 0.52],
        [3.12, 0.52],
        [3.12, 0],
      ],
      24,
    )
    f.use('plaster', white)
    f.box(s * 3.75, 3.12, street + 0.3, 1.15, 0.28, 0.75, 0.02)
    f.box(s * 3.75, 3.4, street + 0.22, 0.95, 0.6, 0.5, 0.02)
    // Bay on each side of the entrance, framed by the brick bands of the beams.
    band(f, s > 0 ? 4.7 : -half, s > 0 ? half : -4.7, 3.12, street + 0.012)
    band(f, s > 0 ? 4.7 : -half, s > 0 ? half : -4.7, 3.6, street + 0.012)
    f.use('stone', 0xd2cab6)
    f.box(s * 6.5, 0.95, street - 0.01, 2.1, 1.85, 0.04)
    f.use('plaster', white)
    f.box(s * 6.5, 1.05, street + 0.0, 1.8, 1.65, 0.05, 0.02)
  }
  // Rib round the arch on both faces.
  f.use('plaster', white)
  for (const z of [street + 0.02, screen - 0.02])
    f.tube(
      way.slice(1, -1).map(([x, y]) => [x * 1.045, y + 0.1, z] as const),
      0.09,
      8,
    )
  // Low walls carry the enclosure on to the round ends.
  for (const s of both) {
    f.use('plaster', white)
    f.box(s * (half + 2.7), 0, mid, 5.4, 2.05, 0.35, 0.02)
    f.use('stone', brick)
    f.box(s * (half + 2.7), 2.05, mid, 5.4, 0.1, 0.5, 0.02)
    f.use('plaster', brown)
    f.box(s * (half + 2.7), 0, mid, 5.42, 0.45, 0.4)
    hedge(f, s > 0 ? half : -half - 5.4, s > 0 ? half + 5.4 : -half, 2.1, mid, 0.45, 0.4, 420)
  }
}

function garden(f: Form) {
  const { hall, screen } = patio
  const mid = (hall + screen) / 2
  f.use('stone', 0xa3988a)
  f.box(0, -0.02, mid, 34, 0.045, screen - hall)
  for (const s of both) {
    // Round garden end behind a low wall on short piers.
    const c = s * bowlX,
      r = 3.6
    const p = (i: number, q: number) => {
      const a = (i * Math.PI) / 20
      return [c + s * q * Math.sin(a), mid - q * Math.cos(a)] as const
    }
    for (let i = 0; i < 20; i++) {
      const wall = (
        r0: number,
        r1: number,
        y0: number,
        y1: number,
        paint: number,
        finish: 'plaster' | 'stone',
      ) => {
        const [a, b] = p(i, r1),
          [e, g] = p(i + 1, r1),
          [h, j] = p(i, r0),
          [k, l] = p(i + 1, r0)
        f.use(finish, paint, f.vary(0.03))
        const quad = (q: [number, number, number][]) =>
          s > 0 ? f.quad(q[0], q[1], q[2], q[3]) : f.quad(q[3], q[2], q[1], q[0])
        quad([
          [e, y0, g],
          [a, y0, b],
          [a, y1, b],
          [e, y1, g],
        ])
        quad([
          [h, y0, j],
          [k, y0, l],
          [k, y1, l],
          [h, y1, j],
        ])
        quad([
          [h, y1, j],
          [k, y1, l],
          [e, y1, g],
          [a, y1, b],
        ])
        quad([
          [k, y0, l],
          [h, y0, j],
          [a, y0, b],
          [e, y0, g],
        ])
      }
      if (i % 3 !== 1) wall(r, r + 0.3, 0, 0.42, 0xa39a86, 'stone')
      wall(r - 0.08, r + 0.38, 0.42, 0.56, 0x9da6ad, 'stone')
    }
    // Water of the pool and its floor.
    f.use('tile', 0x1b2624)
    const flat = (points: Point[]) => {
      const [a, ...rest] = points
      for (let i = 1; i < rest.length; i++) {
        const v = [a, rest[i - 1], rest[i]].map(([x, z]) => [x, 0.12, z] as const)
        const turn =
          (rest[i - 1][0] - a[0]) * (rest[i][1] - a[1]) - (rest[i - 1][1] - a[1]) * (rest[i][0] - a[0])
        if (turn < 0) f.tri(v[0], v[1], v[2])
        else f.tri(v[0], v[2], v[1])
      }
    }
    flat(
      [
        [-1.05, 2.02],
        [-2.05, 1.02],
        [-2.05, -1.02],
        [-1.05, -2.02],
        [1.05, -2.02],
        [2.05, -1.02],
        [2.05, 1.02],
        [1.05, 2.02],
      ].map(([a, b]) => [s * (poolX + b), bowlZ + a]),
    )
    flat(
      [
        [-0.42, 2.02],
        [0.42, 2.02],
        [0.42, 3.2],
        [-0.42, 3.2],
      ].map(([a, b]) => [s * (poolX + b), bowlZ + a]),
    )
    flat(
      Array.from({ length: 24 }, (_, i) => [
        s * bowlX + 0.95 * Math.cos((i * Math.PI) / 12),
        bowlZ + 0.95 * Math.sin((i * Math.PI) / 12),
      ]),
    )
    // Bowl: dark lining, water and a gilt pine cone in the middle.
    f.use('tile', 0x2d3a48)
    f.lathe(
      s * bowlX,
      bowlZ,
      [
        [1.32, 0.68],
        [1.34, 0.66],
        [1.3, 0.62],
        [1.2, 0.52],
        [1.18, 0],
      ],
      36,
    )
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 12; i++) {
        const q = 0.1 * Math.cos((j / 6) * 1.35),
          a = ((i + 0.5 * (j % 2)) * Math.PI) / 6
        f.use('tile', 0xc9b26c, f.vary(0.14))
        f.at(s * bowlX + q * Math.sin(a), 0, bowlZ + q * Math.cos(a), (-a * 180) / Math.PI, () =>
          f.box(0, 1.2 + j * 0.038, 0, 0.05, 0.034, 0.03, 0.006),
        )
      }
    // Beds of dark coleus edged with a pale silvery plant and mosaic kerbs.
    for (const [z0, z1] of [
      [hall + 1.0, hall + 3.15],
      [screen - 2.35, screen - 0.1],
    ]) {
      const zc = (z0 + z1) / 2,
        zw = z1 - z0,
        xc = s * 3.95
      f.use('tile', 0x9aa9b6)
      for (const e of both) {
        f.box(xc + e * 0.72, 0, zc, 0.16, 0.13, zw, 0.045)
        f.box(xc, 0, zc + (e * zw) / 2, 1.56, 0.13, 0.16, 0.045)
      }
      f.use('stone', 0x4a392b)
      f.box(xc, 0, zc, 1.3, 0.09, zw - 0.1)
      for (let i = 0; i < 620; i++) {
        const x = xc + (f.random() - 0.5) * 1.22,
          z = zc + (f.random() - 0.5) * (zw - 0.12),
          edge = Math.abs(x - xc) > 0.48 || Math.abs(z - zc) > zw / 2 - 0.2
        f.leaf(
          [x, 0.1 + f.random() * (edge ? 0.14 : 0.32), z],
          new Vector3(f.random() - 0.5, 1, f.random() - 0.5),
          edge ? 0.06 : 0.09,
          edge ? [0xb9c0ac, 0x9aa88c, 0xccd0c0] : coleus,
        )
      }
    }
  }
}

function hallBody(f: Form) {
  const { hall, half, end } = patio
  const z0 = hall - 0.5,
    len = z0 - end,
    mid = (z0 + end) / 2
  for (const s of both) {
    // Long wall in eight shallow bows between square piers, as the plan shows.
    const n = 8,
      bay = (len - 0.6) / n
    for (let i = 0; i <= n; i++) {
      const z = end + 0.3 + i * bay
      f.use('plaster', white)
      f.box(s * (half + 0.1), 0, z, 1.0, eave + 0.15, 1.0, 0.02)
      f.use('plaster', brown)
      f.box(s * (half + 0.1), 0, z, 1.05, 0.45, 1.05, 0.01)
      f.use('stone', 0x94775f)
      f.box(s * (half + 0.1), eave + 0.15, z, 1.15, 0.1, 1.15, 0.03)
      if (i === n) continue
      const m = 6
      for (let k = 0; k < m; k++) {
        const u = (t: number) => half - 0.15 + 0.45 * Math.sin((t * Math.PI) / m) ** 0.7,
          a = u(k),
          b = u(k + 1),
          za = z + 0.5 + (k * (bay - 1)) / m,
          zb = z + 0.5 + ((k + 1) * (bay - 1)) / m
        const face = (y0: number, y1: number, o: number) => {
          const q: [number, number, number][] = [
            [s * (a + o), y0, za],
            [s * (b + o), y0, zb],
            [s * (b + o), y1, zb],
            [s * (a + o), y1, za],
          ]
          if (s > 0) f.quad(q[1], q[0], q[3], q[2])
          else f.quad(q[0], q[1], q[2], q[3])
        }
        f.use('plaster', white)
        face(0, 1.0, 0)
        face(3.0, eave, 0)
        f.use('plaster', brown)
        face(0, 0.45, 0.02)
        const pane = k === 0 || k === m - 1
        if (pane) {
          f.use('plaster', white)
          face(1.0, 3.0, 0)
        } else {
          f.use('glass', 0x46504c)
          face(1.0, 3.0, -0.05)
          f.use('wood', ochre)
          f.bar([s * a, 1.0, za], [s * a, 3.0, za], 0.06)
          f.bar([s * b, 1.0, zb], [s * b, 3.0, zb], 0.06)
          for (const y of [1.02, 1.5, 2.0, 2.5, 2.98]) f.bar([s * a, y, za], [s * b, y, zb], 0.04)
        }
        f.use('stone', brick)
        f.bar([s * (a + 0.02), 3.16, za], [s * (b + 0.02), 3.16, zb], 0.07, 0.05)
        f.bar([s * (a + 0.02), 3.64, za], [s * (b + 0.02), 3.64, zb], 0.07, 0.05)
      }
      // Planting along the foot of the wall.
      for (let k = 0; k < 170; k++) {
        const t = f.random()
        f.leaf(
          [
            s * (half + 0.55 + 0.4 * f.random()),
            0.05 + 0.5 * f.random() ** 1.4,
            z + 0.6 + t * (bay - 1.2),
          ],
          new Vector3(s, 1, f.random() - 0.5),
          0.1,
          leaf,
        )
      }
    }
    // Low roof of round tiles.
    const e = half + 0.35,
      Y = roofline(e),
      R = roofline(0)
    f.use('stone', 0x8a705c)
    const roof: [number, number, number][] = [
      [0, R + 0.02, hall],
      [s * e, Y + 0.02, hall],
      [s * e, Y + 0.02, end - 0.2],
      [0, R + 0.02, end - 0.2],
    ]
    if (s > 0) f.quad(roof[0], roof[1], roof[2], roof[3])
    else f.quad(roof[1], roof[0], roof[3], roof[2])
    const rows = Math.round(-(end - 0.2 - hall) / 0.36)
    for (let i = 0; i <= rows; i++) {
      const z = hall - i * 0.36
      f.use('stone', 0x967a62, f.vary(0.13))
      f.tube(
        [
          [s * 0.05, R + 0.03, z],
          [s * e, Y + 0.03, z],
        ],
        0.075,
        5,
      )
    }
    f.use('plaster', white)
    f.box(s * (half + 0.05), eave - 0.12, mid, 0.5, 0.14, len, 0.02)
  }
  f.use('stone', 0x8a705c)
  f.tube(
    [
      [0, roofline(0) + 0.06, hall + 0.05],
      [0, roofline(0) + 0.06, end - 0.2],
    ],
    0.13,
    8,
  )
  // Raised nave with long clerestory lights, read on the air photograph.
  const n0 = hall - 2.2,
    n1 = end + 0.6,
    nm = (n0 + n1) / 2,
    w = 4.4
  f.use('plaster', white)
  f.box(0, 5, nm, 2 * w, 3.1, n0 - n1)
  f.slab(
    [
      [-w, 8.1],
      [w, 8.1],
      [0, 9.2],
    ],
    n0 - 0.3,
    0.3,
    [],
    true,
  )
  for (const s of both) {
    f.use('plaster', white)
    f.box(s * (w - 0.1), 5, n0 + 0.03, 0.35, 3.1, 0.12, 0.01)
    f.box(s * (w + 0.08), 8.0, nm, 0.3, 0.14, n0 - n1 + 0.3, 0.02)
    f.use('glass', 0x4d5753)
    f.box(s * (w + 0.01), 6.75, nm, 0.06, 1.05, n0 - n1 - 1)
    f.use('plaster', white)
    for (let i = 0; i <= 24; i++)
      f.box(s * (w + 0.03), 6.7, n1 + 0.5 + (i * (n0 - n1 - 1)) / 24, 0.08, 1.15, i % 3 ? 0.06 : 0.3)
    f.use('zinc', 0x8f9189)
    const q: [number, number, number][] = [
      [0, 9.24, n0 + 0.15],
      [s * (w + 0.25), 8.12, n0 + 0.15],
      [s * (w + 0.25), 8.12, n1 - 0.15],
      [0, 9.24, n1 - 0.15],
    ]
    if (s > 0) f.quad(q[0], q[1], q[2], q[3])
    else f.quad(q[1], q[0], q[3], q[2])
    for (let z = n0; z > n1; z -= 0.6) f.bar([0, 9.26, z], [s * (w + 0.25), 8.14, z], 0.03, 0.04)
  }
  // Garden end with a wide glazed door, inferred.
  f.at(0, 0, end, 180, () => {
    gabled(f, 0.3, 0.3, archway(0, 2.15, 2.3, 3.92))
    f.use('glass', 0x46504c)
    f.slab(archway(0, 2.15, 2.3, 3.92), 0.05, 0.02)
    f.use('wood', ochre)
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.6
      f.box(x, 0, 0.1, i % 3 ? 0.04 : 0.09, 2.3 + 1.6 * Math.sqrt(1 - (x / 2.15) ** 2) - 0.04, 0.06)
    }
    for (let y = 0.6; y < 3.6; y += 0.5)
      f.box(0, y, 0.1, 4.2 * (y > 2.5 ? Math.sqrt(1 - ((y - 2.3) / 1.62) ** 2) : 1), 0.035, 0.05)
    f.use('plaster', brown)
    for (const s of both) f.box(s * 5.3, 0, 0.3, 6, 0.45, 0.05)
    band(f, -half, -2.5, 3.12, 0.31)
    band(f, 2.5, half, 3.12, 0.31)
  })
}

export function porteDominiqueConstantine() {
  const f = new Form(411)
  front(f)
  beams(f)
  screen(f)
  garden(f)
  hallBody(f)
  return f
}
