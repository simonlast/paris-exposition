import { Vector3, type BufferGeometry } from 'three'
import { Mold } from '../../../geometry/mold.ts'
import { turned } from '../../../kit/turned.ts'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'

// The dark right garment hangs almost straight. The collar appears as a
// short cylinder above a pale line. Keep the visible form headless.
const mantle = (() => {
  const g = new Mold()
  function loft(rows: number[][], n: number, folds: number) {
    const base = g.p.length / 3
    for (const [k, [y, x, z, w, d]] of rows.entries()) {
      for (let j = 0; j < n; j++) {
        const a = (2 * Math.PI * j) / n
        const r = 1 + 0.056 * Math.sin(folds * a + y * 0.69) + 0.029 * Math.cos(5 * a - 1.3 * y)
        const i = g.p.length / 3,
          b = j + 1 === n ? i + 1 - n : i + 1
        g.p.push(x + w * r * Math.sin(a), y, z + d * r * Math.cos(a))
        if (k) g.indices.push(i - n, b - n, i, b - n, b, i)
      }
    }
    for (const k of [0, rows.length - 1]) {
      const [y, x, z] = rows[k]
      const origin = g.vertex(new Vector3(x, y, z))
      for (let j = 0; j < n; j++) {
        const i = base + k * n + j,
          b = base + k * n + ((j + 1) % n)
        g.indices.push(origin, k ? i : b, k ? b : i)
      }
    }
  }
  loft(
    [
      [0, 0, 0.03, 0.256, 0.17],
      [0.022, 0.004, 0.03, 0.271, 0.177],
      [0.197, 0.002, 0.028, 0.268, 0.179],
      [0.61, -0.007, 0.009, 0.239, 0.165],
      [0.958, -0.01, 0, 0.213, 0.154],
      [1.285, 0, 0, 0.229, 0.159],
      [1.504, 0, 0.009, 0.242, 0.147],
      [1.565, 0, 0.008, 0.213, 0.139],
      [1.615, 0, 0, 0.114, 0.101],
    ],
    32,
    10,
  )
  for (const s of [-1, 1])
    loft(
      [
        [0.565, s * 0.244, 0.081, 0.072, 0.089],
        [0.588, s * 0.244, 0.076, 0.078, 0.099],
        [0.825, s * 0.252, 0.04, 0.068, 0.093],
        [1.185, s * 0.262, -0.01, 0.074, 0.089],
        [1.446, s * 0.24, 0, 0.086, 0.116],
        [1.525, s * 0.212, 0.008, 0.081, 0.096],
        [1.557, s * 0.182, 0, 0.034, 0.048],
      ],
      14,
      4,
    )
  const o = g.geometry()
  o.name = 'Jungmann · mantle'
  return o
})()
// Broad turned-back collars and cuffs belong to the interpretation of
// the forms. Their folds catch light without introducing a printed pattern.
const facing = (() => {
  const g = new Mold()
  for (const s of [-1, 1]) {
    const profile = [
      [0.91, 0, 0.018, 0.143],
      [1.08, 0.023, 0.068, 0.146],
      [1.32, 0.068, 0.117, 0.151],
      [1.465, 0.079, 0.16, 0.146],
      [1.531, 0.09, 0.17, 0.132],
      [1.604, 0.055, 0.118, 0.085],
      [1.635, 0.049, 0.094, 0.037],
    ]
    for (let j = 0; j < 4; j++)
      g.span(
        profile.length - 1,
        (i) => {
          const [y, x, u, z] = profile[i]
          const point = (t: number) =>
            new Vector3(
              s * (x + (u - x) * t),
              y,
              z + 0.026 + 0.012 * Math.sin(Math.PI * t) - 0.057 * t * t,
            )
          return [point(j / 4), point((j + 1) / 4)]
        },
        s > 0,
      )
    // Turn each hem back into the sleeve, including the underside
    // exposed when viewed from below the plinth.
    const n = 12
    const hem = [
      [0.008, 0.053, 0.061],
      [0, 0.087, 0.105],
      [0.061, 0.09, 0.108],
      [0.054, 0.053, 0.061],
    ]
    for (const y of [0.578, 0.652])
      for (const [k, [dy, w, d]] of hem.entries())
        for (let j = 0; j < n; j++) {
          const a = (j * Math.PI * 2) / n
          const i = g.p.length / 3,
            b = j + 1 === n ? i + 1 - n : i + 1
          g.p.push(s * 0.246 + w * Math.sin(a), y + dy, 0.074 + d * Math.cos(a))
          if (k) g.indices.push(i - n, b - n, i, b - n, b, i)
        }
  }
  const p = g.geometry()
  p.name = 'Jungmann · facings'
  return p
})()
const neck = turned(
  'Jungmann · neck',
  [
    [0, 0],
    [0.098, 0],
    [0.095, 0.031],
    [0.071, 0.049],
    [0.072, 0.132],
    [0.096, 0.15],
    [0.096, 0.169],
    [0.081, 0.183],
    [0, 0.183],
  ],
  12,
)
const lining = (() => {
  const g = new Mold()
  // Full-height pleats. Let the lower folds drift a little sideways.
  const n = 48
  for (let k = 0; k <= n; k++) {
    const a = k / n
    for (let j = 0; j < 3; j++) {
      const t = j * 0.5
      const i = g.p.length / 3
      g.p.push(
        a - 0.5 + 0.009 * Math.sin(Math.PI * a) * (1 - t),
        t,
        0.032 * Math.sin(18 * Math.PI * a + 0.67 * t) + 0.007 * Math.sin(a * 34),
      )
      if (k && j) g.indices.push(i - 4, i - 1, i, i - 4, i, i - 3)
    }
  }
  const p = g.geometry()
  p.name = 'Jungmann · lining'
  return p
})()
export function jungmannStock(put: Put, m: Finishes, cube: BufferGeometry) {
  const walnut = 0x492d21,
    metal = 0xbca388
  function board(x: number, y: number, z: number, w: number, h: number, d: number, c = walnut) {
    put(cube, m.stone, c, x, y, z, w, h, d)
  }
  for (const [x, w, c] of [
    [-0.947, 0.964, 0xb9a38c],
    [-0.037, 0.789, 0xf1e7d4],
    [0.91, 1.034, 0xf2e6cd],
  ]) {
    put(lining, m.stone, c, x, 0.104, -1.466, w, 3.678, 1)
    for (const s of [-1, 1])
      put(
        lining,
        m.stone,
        c,
        x + s * (w * 0.5 - 0.029),
        0.112,
        -0.778,
        1.421,
        3.657,
        0.5,
        0,
        0,
        (-s * Math.PI) / 2,
      )
  }
  // Right coat on a narrow mount with light showing below the hem.
  const x = 0.986,
    z = -0.687
  board(x, 0.546, z, 0.621, 0.143, 0.546)
  board(x, 0.616, z, 0.648, 0.034, 0.557, metal)
  board(x, 0.78, z, 0.051, 0.301, 0.051, metal)
  put(mantle, m.stone, 0x493d4a, x, 0.924, z, 1, 1.06, 1, 0, 0, -0.32)
  put(facing, m.stone, 0x827271, x, 0.924, z, 1, 1.06, 1, 0, 0, -0.32)
  put(neck, m.stone, 0x392724, x, 2.597, z, 1, 1, 1)
  board(x, 2.631, z, 0.209, 0.029, 0.207, 0xc7b999)
  // The second form recedes behind a low stand and a pale stack.
  const x2 = -0.871
  board(x2, 0.488, -0.917, 0.54, 0.14, 0.46, walnut)
  board(x2, 0.652, -0.917, 0.047, 0.195, 0.047, metal)
  put(mantle, m.stone, 0x733f36, x2, 0.746, -0.917, 0.934, 1.126, 0.951, 0, 0, 0.535)
  put(facing, m.stone, 0xad7762, x2, 0.746, -0.917, 0.934, 1.126, 0.951, 0, 0, 0.535)
  put(neck, m.stone, 0x352927, x2, 2.544, -0.917, 0.94, 0.82, 0.94)
  board(-1.1, 0.824, -0.368, 0.463, 0.816, 0.353)
  board(-1.1, 1.244, -0.368, 0.524, 0.028, 0.375, metal)
  for (let i = 0; i < 4; i++) {
    const c = [0xdbbf99, 0x823e30, 0xeadac3, 0x523337][i]
    const y = 1.293 + 0.07 * i
    const a = [-0.017, 0.115, -0.04, 0.065][i]
    const u = -1.105 + 0.006 * i
    put(cube, m.stone, c, u, y, -0.357, 0.426 - i * 0.012, 0.07, 0.251, 0, 0, a)
    put(
      cube,
      m.stone,
      c,
      u + 0.129 * Math.sin(a),
      y,
      -0.357 + 0.129 * Math.cos(a),
      0.426 - i * 0.012,
      0.041,
      0.019,
      0,
      0,
      a,
    )
  }
}
