import { setSmoothNormals } from '../../geometry/mold.ts'
import * as T from 'three'

// Surveyed lantern axis and scale of the original Girault profile.
// The same transform applies to stone, metal and slate in every view.
export const petitRoof = { x: 55.9, z: -268, width: 0.96, height: 0.93 }

// Petit Palais, Girault PPGC24 and PPGC36, checked against Rol 100132.
// These are silhouette masses. The caryatids have no invented facial detail.
type Section = [radius: number, y: number]
const { sin, cos, PI } = Math
function surface() {
  const positions: number[] = []
  const indices: number[] = []
  function band(rows: Section[], n: number, x = 0, z = 0, angle = 0, tilt = 0, y0 = 0) {
    const a = cos(angle),
      b = sin(angle),
      c = cos(tilt),
      d = sin(tilt)
    let last: number[] = []
    for (const [r, y] of rows) {
      const next: number[] = []
      for (let i = 0; i < n; i++) {
        const theta = (2 * PI * i) / n
        const u = sin(theta) * r,
          v = cos(theta) * r
        const h = v * c + y * d,
          Y = y * c - v * d
        next.push(r !== 0 || i === 0 ? positions.length / 3 : next[0])
        if (r !== 0 || i === 0) positions.push(x + u * a + h * b, Y + y0, z - u * b + h * a)
      }
      if (last.length)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          if (last[i] !== last[j]) indices.push(last[i], last[j], next[i])
          if (next[i] !== next[j]) indices.push(next[i], last[j], next[j])
        }
      last = next
    }
  }
  function rib(rows: Section[], angle: number, offset: number) {
    let last = -1
    for (const [radius, y] of rows) {
      const first = positions.length / 3
      for (let i = 0; i < 4; i++) {
        const u = (offset + [-0.14, -0.086, 0.086, 0.14][i]) * radius * 0.218
        const R = radius + [0.0, 0.18, 0.18, 0.0][i] - 0.048
        positions.push(R * sin(angle) + u * cos(angle), y, R * cos(angle) - u * sin(angle))
      }
      if (last >= 0)
        for (let i = 0; i < 3; i++) {
          const p = last + i,
            q = first + i
          indices.push(p, p + 1, q, q, p + 1, q + 1)
        }
      last = first
    }
  }
  // The low return from an oculus to each adjoining zinc ridge.
  function scallop(a: number, j: number) {
    let last = -1
    for (let k = 0; k <= 8; k++) {
      const t = j === 1 ? k / 8 : 1 - k / 8
      const q = a + j * (0.066 + t * 0.261)
      const mid = 28.2 - 0.48 * sin(PI * t) + 0.06 * t
      const first = positions.length / 3
      for (const [dy, z] of [
        [-0.103, -0.047],
        [0, 0.14],
        [0.103, -0.047],
      ]) {
        const h = mid + dy
        const rad = domeRadius(h)
        positions.push((rad + z) * sin(q), h, (rad + z) * cos(q))
      }
      if (last >= 0)
        for (let i = 0; i < 2; i++) {
          const l = last + i,
            u = first + i
          indices.push(l, u, l + 1, l + 1, u, u + 1)
        }
      last = first
    }
  }
  function finish() {
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    shape.setIndex(indices)
    setSmoothNormals(shape)
    return shape
  }
  return { band, rib, scallop, finish }
}
// Radius by elevation. The shorter central dome and terminal above it
// take precedence over the earlier figure sketched on sheet PPGC24.
const dome: Section[] = [
  [10.12, 23.82],
  [10.03, 24.85],
  [9.79, 25.94],
  [9.37, 27.06],
  [8.77, 28.12],
  [7.93, 29.16],
  [6.95, 30.14],
  [5.84, 30.98],
  [4.54, 31.72],
  [3.12, 32.33],
]
function domeRadius(y: number) {
  const i = dome.findIndex(([, h]) => h >= y)
  const [a, low] = dome[i - 1],
    [b, high] = dome[i]
  return a + ((b - a) * (y - low)) / (high - low)
}
export function petitDrum() {
  const g = surface()
  g.band(
    [
      [10.3, 14.77],
      [10.3, 21.91],
      [10.86, 22.28],
      [10.86, 22.59],
      [10.03, 22.63],
      [10.03, 23.45],
      [10.27, 23.61],
      [10.27, 23.92],
      [9.04, 23.92],
    ],
    40,
  )
  return g.finish()
}
export function petitSlate() {
  const g = surface()
  g.band(dome, 48)
  // Central shaft visible through the open upper gallery.
  g.band(
    [
      [1.47, 33.15],
      [1.56, 34.78],
      [1.36, 36.64],
      [1.46, 37.5],
    ],
    16,
  )
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4
    g.band(
      [
        [0.5, -0.06],
        [0.5, 0.215],
        [0, 0.215],
      ],
      12,
      8.365 * sin(a),
      8.365 * cos(a),
      a,
      0.889,
      28.64,
    )
  }
  return g.finish()
}
export function petitZinc() {
  const g = surface()
  g.band(
    [
      [2.93, 32.1],
      [3.62, 32.29],
      [3.62, 32.5],
      [3.07, 32.57],
      [2.87, 32.74],
      [3.05, 32.81],
      [3.07, 33.03],
      [2.84, 33.12],
      [2.86, 33.31],
      [3.04, 33.42],
      [2.95, 33.72],
      [1.39, 33.72],
    ],
    24,
  )
  g.band(
    [
      [1.31, 36.93],
      [2.71, 37.04],
      [2.91, 37.26],
      [2.91, 37.46],
      [2.19, 37.55],
      [1.55, 37.92],
      [1.15, 38.42],
      [0.96, 38.77],
      [1.21, 38.92],
      [1.18, 39.22],
      [0.78, 39.31],
      [0.62, 39.98],
      [0.48, 41.01],
      [0.73, 41.41],
      [0.59, 41.68],
      [0.39, 41.78],
      [0.46, 42.09],
      [0.38, 42.37],
      [0.13, 42.52],
      [0.04, 42.96],
      [0, 43.56],
    ],
    16,
  )
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4
    const b = a + PI / 8,
      x = 2.56 * sin(b),
      z = 2.56 * cos(b)
    for (const offset of [-0.34, 0, 0.34]) g.rib(dome, b, offset)
    for (const j of [-1, 1]) g.scallop(a, j)
    // Raised porthole moulding. The shade of the recess is unresolved.
    g.band(
      [
        [1.11, -0.31],
        [0.84, 0.17],
        [0.91, 0.34],
        [0.73, 0.49],
        [0.58, 0.48],
        [0.44, 0.13],
      ],
      12,
      8.365 * sin(a),
      8.365 * cos(a),
      a,
      0.889,
      28.64,
    )
    g.band(
      [
        [0.16, 32.28],
        [0.27, 32.5],
        [0.14, 32.8],
        [0.24, 33.12],
        [0, 33.28],
      ],
      6,
      3.01 * sin(b),
      3.01 * cos(b),
    )
    g.band(
      [
        [0.18, 33.57],
        [0.23, 33.85],
        [0.13, 34.13],
        [0.22, 35.16],
        [0.29, 35.36],
        [0.21, 35.66],
        [0.36, 36.18],
        [0.11, 36.35],
        [0.23, 36.64],
        [0.2, 36.81],
        [0.37, 37.01],
        [0.4, 37.26],
      ],
      8,
      x,
      z,
    )
    g.band(
      [
        [0.14, 37.32],
        [0.09, 37.6],
        [0.24, 37.88],
        [0.22, 38.13],
        [0.09, 38.27],
        [0.08, 38.4],
        [0, 38.51],
      ],
      6,
      x,
      z,
    )
  }
  return g.finish()
}
