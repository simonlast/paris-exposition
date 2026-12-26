import type { Form, XYZ } from '../cours/form.ts'

// Furniture by Fleuret and Anglade in the grand salon: an oval table on a pale rug with its tub
// chairs, and low armchairs beside the walls. Places are read off notice 00159176, whose camera is
// known. Woods and covers are inferred from their tones.
const lacquer = 0x2e211a
const cover = 0xa59a82
const hide = 0x3a2a20
const oval = { x: 0.1, z: -0.62, rx: 1.95, rz: 1.12, top: 0.75 }

// Chairs of the table: x, z, and the way they look, in degrees from the lobby towards the right.
const seats: readonly (readonly [number, number, number])[] = [
  [-1.0, 0.88, 6],
  [0.12, 0.98, 0],
  [1.2, 0.82, -8],
  [2.4, -0.2, -72],
  [-2.2, -0.1, 74],
  [-1.0, -2.02, 176],
  [0.1, -2.14, 180],
  [1.15, -2.05, 184],
]
const easy: readonly (readonly [number, number, number])[] = [
  [2.95, -2.62, 212],
  [5.0, -2.35, 226],
  [4.75, 1.62, -78],
  [-4.75, 1.62, 78],
  [-3.1, -2.62, 148],
]
export function furnish(f: Form) {
  rug(f)
  table(f)
  for (const [x, z, a] of seats) f.at(x, 0.012, z, a, () => tub(f))
  for (const [x, z, a] of easy) f.at(x, 0.004, z, a, () => club(f))
  // A small open table stands by two of the armchairs.
  for (const [x, z, a] of [
    [3.95, -2.75, 8],
    [4.2, 2.3, 0],
  ])
    f.at(x, 0.004, z, a, () => side(f))
}
const ring = (rx: number, rz: number, n: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n
    return [rx * Math.cos(a), rz * Math.sin(a)]
  })
const level = (f: Form, x: number, y: number, z: number, line: number[][], thick: number) =>
  f.at(x, y, z, 0, () => f.slab(line, 0, thick), -Math.PI / 2)
function rug(f: Form) {
  f.use('drugget', 0x8f8674)
  level(f, 0, 0.004, -0.75, ring(4.2, 2.3, 72), 0.012)
  f.use('drugget', 0xa79d88)
  level(f, 0, 0.005, -0.75, ring(3.95, 2.06, 72), 0.012)
}
function table(f: Form) {
  const { x, z, rx, rz, top } = oval
  // The top is polished: it catches the windows in the photograph.
  f.use('glaze', 0x2a1a12)
  level(f, x, top - 0.035, z, ring(rx, rz, 80), 0.035)
  f.use('oak', lacquer)
  f.board([1, 0, 0], () => {
    level(f, x, top - 0.1, z, ring(rx - 0.14, rz - 0.14, 64), 0.066)
    f.at(x, 0, z, 0, () => f.box(0, 0.03, 0, 2.2, 0.1, 0.3, 0.01))
  })
  f.board([0, 1, 0], () => {
    for (const s of [-1, 1]) f.box(x + s * 0.98, 0.012, z, 0.2, top - 0.13, 0.95, 0.02)
  })
}
type Stop = readonly [number, number, number]
// A shell that follows a curve in plan, from arm to arm, with a rising top line.
function shell(
  f: Form,
  path: readonly Stop[],
  foot: number,
  thick: number,
  outer: number,
  inner: number,
) {
  const out = path.map(([x, z], i): [number, number] => {
    const [a, b] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [x + ((b[1] - a[1]) / l) * -thick, z + ((b[0] - a[0]) / l) * thick]
  })
  for (let i = 1; i < path.length; i++) {
    const [p, q, P, Q] = [path[i - 1], path[i], out[i - 1], out[i]]
    f.use('drugget', inner)
    f.quad([p[0], foot, p[1]], [p[0], p[2], p[1]], [q[0], q[2], q[1]], [q[0], foot, q[1]])
    f.use('drugget', outer)
    f.quad([P[0], foot, P[1]], [Q[0], foot, Q[1]], [Q[0], q[2] - 0.03, Q[1]], [P[0], p[2] - 0.03, P[1]])
    // The rounded top, a roll in the lighter cover.
    f.use('drugget', inner, 1.04)
    const m: XYZ = [(p[0] + P[0]) / 2, p[2] + 0.018, (p[1] + P[1]) / 2],
      n: XYZ = [(q[0] + Q[0]) / 2, q[2] + 0.018, (q[1] + Q[1]) / 2]
    f.quad([p[0], p[2], p[1]], m, n, [q[0], q[2], q[1]])
    f.quad(m, [P[0], p[2] - 0.03, P[1]], [Q[0], q[2] - 0.03, Q[1]], n)
  }
  for (const i of [0, path.length - 1]) {
    const [p, P] = [path[i], out[i]]
    f.use('oak', lacquer)
    const w = Math.hypot(P[0] - p[0], P[1] - p[1])
    f.at((p[0] + P[0]) / 2, 0, (p[1] + P[1]) / 2, 0, () =>
      f.box(0, foot - 0.02, 0, w + 0.012, p[2] - foot + 0.03, 0.03, 0.006),
    )
  }
}
// A tub chair looks away from +z, so that its back is nearest a visitor who comes from the lobby.
function tub(f: Form) {
  const path = Array.from({ length: 25 }, (_, i): Stop => {
    const a = Math.PI * (i / 24)
    const k = Math.sin(a)
    // Straight arms run into a round back.
    const x = -0.25 * Math.cos(a) * (1 + 0.12 * k)
    const z = -0.2 + 0.44 * Math.min(1, k * 1.12)
    const rise = Math.min(1, Math.max(0, (k - 0.12) / 0.7))
    return [x, z, 0.64 + 0.22 * rise * rise * (3 - 2 * rise)]
  })
  shell(f, path, 0.3, 0.035, hide, cover)
  f.use('drugget', cover, 1.02)
  cushion(f, 0, -0.03, 0.41, 0.37, 0.33, 0.45)
  f.use('oak', lacquer)
  f.board([1, 0, 0], () => {
    f.box(0, 0.29, -0.23, 0.5, 0.05, 0.035, 0.005)
    f.box(0, 0.29, 0.24, 0.42, 0.05, 0.035, 0.005)
  })
  f.board([0, 1, 0], () => {
    for (const s of [-1, 1]) {
      f.bar([s * 0.235, 0.32, -0.215], [s * 0.245, 0, -0.235], 0.04)
      f.bar([s * 0.19, 0.32, 0.225], [s * 0.21, 0, 0.29], 0.036)
    }
  })
}
function cushion(f: Form, x: number, z: number, w: number, d: number, y0: number, y1: number) {
  // Softly crowned, with a seam along the middle of its side.
  const n = 8
  const at = (i: number, j: number): XYZ => {
    const [u, v] = [(2 * i) / n - 1, (2 * j) / n - 1]
    const crown = (1 - u ** 4) * (1 - v ** 4)
    return [x + (w / 2) * u, y1 - 0.035 + 0.035 * crown, z + (d / 2) * v]
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) f.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j))
  f.box(x, y0, z, w, y1 - 0.035 - y0, d, 0.012)
}
// The low armchair: a back cut like half a hexagon, thick arms, and a dark wooden base.
function club(f: Form) {
  const back = [
    [-0.36, 0.3],
    [-0.36, 0.5],
    [-0.2, 0.8],
    [0.2, 0.8],
    [0.36, 0.5],
    [0.36, 0.3],
  ]
  f.use('drugget', cover)
  f.at(0, 0, 0.27, 0, () => f.slab(back, 0, 0.12, [], true), 0.2)
  f.use('oak', lacquer)
  f.at(
    0,
    0,
    0.395,
    0,
    () =>
      f.board([1, 0, 0], () =>
        f.slab(
          back.map(([x, y]) => [x * 1.04, y + 0.006]),
          0,
          0.022,
          [],
          true,
        ),
      ),
    0.2,
  )
  for (const s of [-1, 1]) {
    f.use('drugget', cover, 0.98)
    f.at(s * 0.36, 0, -0.02, 90, () => {
      f.slab(
        [
          [-0.36, 0.28],
          [0.36, 0.28],
          [0.4, 0.58],
          [-0.28, 0.5],
          [-0.36, 0.44],
        ],
        -0.06,
        0.12,
        [],
        true,
      )
    })
    f.use('oak', lacquer)
    f.board([0, 0, 1], () => f.box(s * 0.36, 0.1, 0, 0.14, 0.19, 0.74, 0.012))
    f.use('metal', 0xb0aa9c)
    f.lathe(
      s * 0.36,
      -0.3,
      [
        [0, 0],
        [0.012, 0.04],
        [0.05, 0.05],
        [0.09, 0.04],
        [0.1, 0],
      ],
      12,
    )
    f.lathe(
      s * 0.36,
      0.3,
      [
        [0, 0],
        [0.012, 0.04],
        [0.05, 0.05],
        [0.09, 0.04],
        [0.1, 0],
      ],
      12,
    )
  }
  f.use('oak', lacquer)
  f.board([1, 0, 0], () => f.box(0, 0.13, -0.32, 0.6, 0.13, 0.03, 0.006))
  f.use('drugget', cover, 1.03)
  cushion(f, 0, -0.05, 0.59, 0.6, 0.24, 0.43)
}
function side(f: Form) {
  f.use('oak', lacquer)
  f.board([1, 0, 0], () => {
    f.box(0, 0.54, 0, 0.62, 0.035, 0.42, 0.006)
    f.box(0, 0.1, 0, 0.6, 0.03, 0.4, 0.005)
  })
  f.board([0, 1, 0], () => {
    for (const s of [-1, 1])
      for (const t of [-1, 1]) f.box(s * 0.285, 0, t * 0.185, 0.045, 0.54, 0.045, 0.005)
  })
}
