// Pale carved figure facing the six-step flight, A45572S and A45532S.
// The northern figure in A45499S is a related type. The face and
// individual flowers on the hanging sides are not resolved.
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { box, both, relief, group } from './kit.ts'
import { turned } from './turned.ts'
import { gardenFigure } from './maitriseGarden.ts'

function figure() {
  const p: number[] = [],
    ix: number[] = []
  type Row = [number, number, number, number, number]
  function loft(rows: Row[], n = 8) {
    for (const [i, [x, y, z, rx, rz]] of rows.entries()) {
      const k = p.length / 3
      for (let j = 0; j < n; j++) {
        const a = (j * 2 * Math.PI) / n
        p.push(x + rx * Math.cos(a), y, z + rz * Math.sin(a))
        const u = k + j,
          v = k + ((j + 1) % n)
        if (i) ix.push(u - n, u, v, v, v - n, u - n)
        if (j && j < n - 1) {
          if (i === 0) ix.push(k, u, v)
          if (i === rows.length - 1) ix.push(k, v, u)
        }
      }
    }
  }
  // Rounded foot, mass against the upright, then a small turn into the hips.
  loft(
    [
      [0, 0.477, 0, 0.301, 0.34],
      [0, 0.502, 0, 0.308, 0.35],
      [0, 0.652, 0, 0.298, 0.345],
      [0, 0.667, 0, 0.289, 0.34],
    ],
    12,
  )
  for (const s of both) {
    loft([
      [0.108, 0.655, s * 0.071, 0.149, 0.061],
      [0.13, 0.691, s * 0.071, 0.124, 0.063],
      [0.082, 0.735, s * 0.071, 0.088, 0.05],
      [0.035, 0.81, s * 0.068, 0.061, 0.052],
      [0.024, 0.958, s * 0.061, 0.069, 0.062],
      [0.051, 1.111, s * 0.066, 0.086, 0.065],
      [0.083, 1.244, s * 0.072, 0.082, 0.074],
      [0.045, 1.463, s * 0.071, 0.118, 0.085],
      [0.037, 1.606, s * 0.069, 0.126, 0.089],
    ])
  }
  loft(
    [
      [0.041, 1.45, 0, 0.105, 0.108],
      [0.046, 1.574, -0.008, 0.139, 0.159],
      [0.051, 1.692, -0.015, 0.143, 0.177],
      [0.084, 1.868, -0.026, 0.127, 0.141],
      [0.074, 1.95, -0.018, 0.132, 0.132],
      [0.113, 2.064, 0, 0.155, 0.155],
      [0.113, 2.137, 0, 0.166, 0.163],
      [0.062, 2.237, 0, 0.113, 0.168],
      [0.067, 2.288, 0, 0.078, 0.093],
      [0.078, 2.366, 0, 0.061, 0.065],
    ],
    10,
  )
  loft(
    [
      [0.109, 2.304, 0, 0.049, 0.051],
      [0.136, 2.336, 0, 0.084, 0.074],
      [0.117, 2.421, 0, 0.118, 0.111],
      [0.103, 2.528, 0, 0.109, 0.109],
      [0.084, 2.599, 0, 0.075, 0.081],
      [0.067, 2.637, 0, 0.04, 0.044],
    ],
    10,
  )
  for (const s of both) {
    loft([
      [0.056, 2.12, 0.126 * s, 0.042, 0.04],
      [0.049, 2.219, 0.159 * s, 0.071, 0.057],
      [0.067, 2.339, 0.183 * s, 0.063, 0.049],
      [0.165, 2.5, 0.211 * s, 0.052, 0.047],
      [0.19, 2.576, 0.214 * s, 0.056, 0.047],
      [0.201, 2.63, 0.163 * s, 0.053, 0.051],
      [0.147, 2.705, 0.085 * s, 0.046, 0.057],
      [0.13, 2.75, 0.058 * s, 0.025, 0.044],
    ])
    loft(
      [
        [-0.029, 0.725, 0.181 * s, 0.026, 0.057],
        [-0.019, 0.816, 0.176 * s, 0.039, 0.068],
        [-0.027, 1.522, 0.194 * s, 0.049, 0.068],
        [-0.027, 2.382, 0.215 * s, 0.047, 0.083],
      ],
      6,
    )
  }
  // Serrated drapes from the top to halfway down the shaft. Their
  // outline leaves the standing pose visible from the gallery.
  loft(
    [
      [-0.035, 2.59, 0, 0.18, 0.243],
      [-0.041, 2.723, 0, 0.241, 0.315],
      [-0.039, 3.03, 0, 0.213, 0.302],
      [-0.062, 3.114, 0, 0.184, 0.251],
    ],
    10,
  )
  // Flat shoulders between staggered rosettes. Give each cell a
  // folded, chisel-like outer edge. Its scale is provisional.
  const n = 21,
    levels = 13
  const lower = p.length / 3,
    upper = lower + 1
  p.push(-0.05, 2.15, 0, -0.05, 3.16, 0)
  function point(u: number, v: number, lift: number) {
    const a = (u * 2 * Math.PI) / n,
      f = Math.cos(a),
      h = Math.sin(a),
      t = v / levels
    const w = t > 0.98 ? 0.76 : t > 0.9 ? 0.93 : 1,
      front = Math.max(0, f)
    const y = 1.954 + 0.72 * front ** 1.8 * (1 - t) + 1.201 * t + 0.013 * Math.sin(4 * a + 2.5 * t)
    const x = -0.044 + (0.195 * w + lift) * f + 0.068 * t * front
    p.push(x, y, (0.31 * w + lift) * h)
    return p.length / 3 - 1
  }
  const base = p.length / 3
  for (let i = 0; i <= levels; i++)
    for (let j = 0; j < n; j++) {
      const u = point(j + 0.2 * (i % 2), i, 0.003),
        v = base + ((j + 1) % n) + i * n
      if (i === 0) ix.push(lower, u, v)
      if (i === levels) ix.push(upper, v, u)
    }
  for (let i = 1; i <= levels; i++)
    for (let j = 0; j < n; j++) {
      const u = base + j + i * n,
        v = base + ((j + 1) % n) + i * n
      const fade = 1 - 0.57 * Math.max(0, Math.cos((2 * Math.PI * j) / n))
      const axis = j + 0.575 + 0.122 * Math.cos(j * 2 + i * 3.2),
        level = i - 0.526
      const r = (0.042 + 0.014 * Math.sin(3.3 * j + 2.321 * i)) * fade
      const a = point(axis - 0.155, level - 0.113, r),
        b = point(axis + 0.147, level + 0.126, r * 0.8)
      ix.push(u - n, u, a, u, b, a, u, v, b, v, v - n, b, v - n, a, b, v - n, u - n, a)
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.setIndex(ix)
  g.computeVertexNormals()
  return g
}
// The same type at another size, standing on its own small block. A45499S.
export function carvedFigure(s: number) {
  box(0, 0, 0, 0.968 * s, 0.48 * s, 0.96 * s, 0xb8ac94)
  box(-0.161 * s, 0.48 * s, 0, 0.208 * s, 2.399 * s, 0.53 * s, 0xede4ce)
  relief('maitrise-figure', figure, 0, 0, 0, s, s, s, 0xe9e1ce)
}
export function maitriseFigure() {
  group(gardenFigure.x, 0, gardenFigure.z, 0, () => {
    relief(
      'maitrise-berm',
      () =>
        turned(
          'Grass island',
          [
            [0, 0],
            [1, 0],
            [0.998, 0.086],
            [0.92, 0.104],
            [0.78, 0.226],
            [0.635, 0.295],
            [0, 0.295],
          ],
          24,
        ),
      -0.419,
      0,
      0.526,
      1.78,
      1,
      3.02,
      0x777f44,
    )
    box(0, 0.286, 0, 0.968, 0.194, 0.96, 0xb8ac94)
    box(-0.161, 0.48, 0, 0.208, 2.399, 0.53, 0xede4ce)
    relief('maitrise-figure', figure, 0, 0, 0, 1, 1, 1, 0xe9e1ce)
  })
}
