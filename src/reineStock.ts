import { Vector3, type BufferGeometry } from 'three'
import type { Finishes } from './streetMaterials'
import type { Put } from './street'
import { Mold } from './geometry/mold.ts'
import { turned } from './turned.ts'

// A full-length fitted coat and a shorter one on dark-headed forms.
// Ruled vertical folds open toward the hem. Rows give height, half-width,
// half-depth, and the forward fall of the cloth.
function pelisse(sleeve = false) {
  const g = new Mold()
  const n = sleeve ? 28 : 80
  const rows = sleeve
    ? [
        [0.04, 0.108, 0.114, 0.105],
        [0.065, 0.116, 0.123, 0.105],
        [0.218, 0.106, 0.115, 0.064],
        [0.376, 0.118, 0.136, 0.017],
        [0.525, 0.116, 0.145, 0],
        [0.575, 0.093, 0.103, 0],
        [0.615, 0.031, 0.057, 0],
      ]
    : [
        [0.145, 0.289, 0.217, 0.032],
        [0.157, 0.302, 0.219, 0.033],
        [0.267, 0.288, 0.218, 0.034],
        [0.47, 0.265, 0.211, 0.027],
        [0.66, 0.257, 0.196, 0.018],
        [0.807, 0.249, 0.179, 0.011],
        [0.98, 0.227, 0.169, 0.006],
        [1.23, 0.244, 0.164, 0.012],
        [1.328, 0.254, 0.163, 0.018],
        [1.383, 0.225, 0.15, 0.023],
        [1.405, 0.135, 0.124, 0.034],
      ]
  for (const [i, [y, rx, rz, d]] of rows.entries()) {
    for (let j = 0; j < n; j++) {
      const a = (2 * Math.PI * j) / n
      const r =
        1 +
        (sleeve ? 0.09 : 0.088 - 0.022 * y) *
          Math.cos(a * (sleeve ? 7 : 16) + 0.57 * y + 0.38 * Math.sin(5 * a)) +
        0.022 * Math.sin(a * 12 + y * 23) +
        0.011 * Math.sin(29 * a - y * 13) +
        0.026 * Math.sin(a * 3)
      g.p.push(
        rx * r * Math.sin(a),
        y + (!sleeve && i < 3 ? 0.019 * Math.sin(3 * a) : 0),
        rz * r * Math.cos(a) + d,
      )
      const k = i * n + j,
        l = i * n + ((j + 1) % n)
      if (i) g.indices.push(k - n, l - n, k, l - n, l, k)
      if (j && j < n - 1) {
        if (!i) g.indices.push(0, l, k)
        if (i === rows.length - 1) g.indices.push(i * n, k, l)
      }
    }
  }
  const geo = g.geometry()
  geo.name = sleeve ? 'Pelisse · sleeve' : 'Pelisse · mantle'
  return geo
}
const coat = pelisse(),
  sleeve = pelisse(true)
// Narrow lighter guard hairs follow the actual rounded pleats. Interpolate
// against the loft, keeping the strips in contact with each ring.
function fur(geometry: BufferGeometry, n: number) {
  const g = new Mold(),
    p = geometry.attributes.position
  for (let j = 0; j < n; j++) {
    if ((j * 43 + 71) % 7 > 3) continue
    const span = 1 + ((j * 17) % 3)
    for (let row = 0; row < p.count / n - 1; row += span) {
      const end = Math.min(p.count / n - 1, row + span)
      const shift = 0.23 + 0.14 * Math.cos(3.2 * row + 1.1 * j)
      for (let i = row; i <= end; i++) {
        const a = i * n + j,
          b = i * n + ((j + 1) % n)
        const id = g.p.length / 3
        const w = i === end ? 0.037 : 0.192 + 0.135 * Math.sin(i * 3.11 + j)
        for (const u of [shift, shift + w]) {
          const v = (1 - u) * 1.008,
            t = u * 1.008
          g.p.push(
            v * p.getX(a) + t * p.getX(b),
            (1 - u) * p.getY(a) + u * p.getY(b),
            v * p.getZ(a) + t * p.getZ(b),
          )
        }
        if (i > row) g.indices.push(id - 2, id - 1, id, id - 1, id + 1, id)
      }
    }
  }
  return g.geometry()
}
const pile = fur(coat, 80)
const face = (() => {
  const g = new Mold(),
    n = 28
  // A mannequin block with a sloping jaw, mouth, small projecting nose and
  // receding brow. Positive z is the front of the head.
  const rows = [
    [-0.028, 0.047, 0.043, 0, 0],
    [0.067, 0.044, 0.043, 0.009, 0.003],
    [0.069, 0.051, 0.068, 0.015, 0.003],
    [0.083, 0.06, 0.074, 0.009, 0.004],
    [0.094, 0.068, 0.078, 0.006, 0.009],
    [0.099, 0.073, 0.076, 0.004, 0.004],
    [0.108, 0.076, 0.081, 0.002, 0.004],
    [0.113, 0.078, 0.081, 0.001, 0.024],
    [0.124, 0.079, 0.084, 0, 0.017],
    [0.137, 0.081, 0.081, 0, 0.011],
    [0.148, 0.079, 0.083, 0, 0.004],
    [0.181, 0.082, 0.086, -0.009, 0.001],
    [0.203, 0.064, 0.067, -0.011, 0],
    [0.225, 0.029, 0.034, -0.011, 0],
    [0.228, 0.002, 0.002, -0.011, 0],
  ]
  for (const [i, [y, w, d, offset, nose]] of rows.entries())
    for (let j = 0; j < n; j++) {
      const a = (2 * Math.PI * j) / n,
        c = Math.cos(a)
      g.p.push(w * Math.sin(a), y, d * c + offset + nose * Math.max(0, c) ** 28)
      const k = i * n + j,
        l = i * n + ((j + 1) % n)
      if (i) g.indices.push(k - n, l - n, k, l - n, l, k)
    }
  return g.geometry()
})()
const hair = turned(
  'Marcel wave',
  [
    [0, 0],
    [0.039, 0.002],
    [0.069, 0.027],
    [0.078, 0.058],
    [0.084, 0.064],
    [0.081, 0.071],
    [0.087, 0.075],
    [0.084, 0.084],
    [0.087, 0.092],
    [0.085, 0.105],
    [0.088, 0.11],
    [0.075, 0.146],
    [0.048, 0.158],
    [0, 0.17],
  ],
  20,
)
const form = turned(
  'Display form',
  [
    [0, 0],
    [0.06, 0.003],
    [0.085, 0.065],
    [0.104, 0.118],
    [0.104, 0.175],
    [0.077, 0.22],
    [0.03, 0.238],
    [0, 0.24],
  ],
  12,
)
const collar = turned(
  'Rolled collar',
  [
    [0, 0],
    [0.14, 0.002],
    [0.163, 0.042],
    [0.158, 0.136],
    [0.132, 0.171],
    [0.073, 0.177],
    [0.06, 0.115],
    [0, 0.115],
  ],
  14,
)
// The lifted sleeve of the form facing the rear. The cuff turns back up
// towards the lamp. Its section is normal to a bent centre line.
function raisedSleeve() {
  const g = new Mold(),
    n = 28
  const rows = [
    [0.222, 1.39, 0.015, 0.006],
    [0.238, 1.347, 0.019, 0.086],
    [0.251, 1.289, 0.016, 0.108],
    [0.264, 1.194, 0.011, 0.117],
    [0.287, 1.113, 0.016, 0.113],
    [0.322, 1.042, 0.053, 0.109],
    [0.371, 1.008, 0.103, 0.103],
    [0.409, 1.002, 0.153, 0.104],
    [0.449, 1.015, 0.201, 0.097],
    [0.488, 1.054, 0.248, 0.094],
    [0.507, 1.085, 0.273, 0.102],
    [0.515, 1.096, 0.281, 0.108],
    [0.52, 1.112, 0.287, 0.092],
    [0.521, 1.113, 0.288, 0.012],
  ]
  const xAxis = new Vector3(1, 0, 0),
    zAxis = new Vector3(),
    tangent = new Vector3(),
    center = new Vector3()
  for (const [i, row] of rows.entries()) {
    tangent
      .fromArray(rows[Math.min(rows.length - 1, i + 1)])
      .sub(center.fromArray(rows[Math.max(0, i - 1)]))
      .normalize()
    zAxis.crossVectors(tangent, xAxis).normalize()
    xAxis.crossVectors(zAxis, tangent).normalize()
    for (let j = 0; j < n; j++) {
      const a = (j * Math.PI * 2) / n,
        w = row[3] * (1 + 0.087 * Math.cos(a * 6 + i * 0.29))
      g.vertex(
        center
          .fromArray(row)
          .addScaledVector(xAxis, w * Math.sin(a))
          .addScaledVector(zAxis, w * Math.cos(a)),
      )
      const k = i * n + j,
        l = i * n + ((j + 1) % n)
      if (i) g.indices.push(k - n, k, l - n, l - n, k, l)
    }
  }
  const geometry = g.geometry()
  geometry.name = 'Pelisse · bent sleeve'
  return geometry
}
const bent = raisedSleeve(),
  armPile = fur(bent, 28)
const card = turned(
  'Oval',
  [
    [0, 0],
    [0.96, 0],
    [1, 0.003],
    [1, 0.014],
    [0.967, 0.021],
    [0, 0.021],
  ],
  32,
)
  .scale(0.241, 1, 0.314)
  .rotateX(1.439)
  .rotateZ(-0.41)
const brim = turned(
  'Cloche',
  [
    [0, 0],
    [0.125, 0.002],
    [0.138, 0.012],
    [0.128, 0.022],
    [0.111, 0.037],
    [0.107, 0.088],
    [0.096, 0.109],
    [0.057, 0.134],
    [0, 0.145],
  ],
  16,
)
const leg = turned(
  'Calf',
  [
    [0, 0],
    [0.034, 0],
    [0.029, 0.077],
    [0.046, 0.219],
    [0.039, 0.298],
    [0, 0.299],
  ],
  10,
)
// Two small gathered bows fall on either side of the lowest perfume stand.
function ribbon() {
  const g = new Mold()
  for (const k of [-1, 1]) {
    const rows = [
      [0.001, 0.229, 0.009, 0.01],
      [0.033, 0.21, 0.028, 0.026],
      [0.071, 0.172, 0.042, 0.044],
      [0.093, 0.109, 0.053, 0.048],
      [0.128, 0.041, 0.061, 0.059],
    ]
    for (const [i, [x, y, z, w]] of rows.entries()) {
      for (let j = 0; j < 5; j++) {
        const a = j / 4 - 0.5
        const n = g.p.length / 3
        g.p.push(k * (x + 0.012 * Math.sin(a * 9 + i)), y + (j % 2) * 0.004, z + w * a * 1.72)
        if (i && j) g.indices.push(n - 6, n - 1, n, n - 6, n, n - 5, n - 6, n, n - 1, n - 6, n - 5, n)
      }
    }
  }
  // Each face has its own normal. Reverse faces reuse the position
  // values, but never the front vertices when smoothing.
  const count = g.p.length / 3
  g.p.push(...g.p)
  for (let i = 0; i < g.indices.length; i += 12)
    for (let j = i + 6; j < i + 12; j++) g.indices[j] += count
  return g.geometry()
}
const bow = ribbon()
const flacon = turned(
  'Perfume · urn',
  [
    [0, 0],
    [0.55, 0],
    [0.53, 0.06],
    [0.304, 0.122],
    [0.27, 0.153],
    [0.39, 0.171],
    [0.408, 0.219],
    [0.334, 0.24],
    [0.682, 0.342],
    [0.848, 0.422],
    [0.862, 0.45],
    [0.807, 0.459],
    [0.936, 0.491],
    [1, 0.59],
    [0.94, 0.64],
    [0.946, 0.661],
    [0.798, 0.682],
    [0.716, 0.71],
    [0.505, 0.724],
    [0.27, 0.73],
    [0.254, 0.815],
    [0, 0.817],
  ],
  16,
)
const vial = turned(
  'Perfume · body',
  [
    [0, 0],
    [0.85, 0],
    [1, 0.095],
    [1, 0.54],
    [0.91, 0.6],
    [0.463, 0.702],
    [0.4, 0.831],
    [0, 0.831],
  ],
  8,
)
const stopper = turned(
  'Perfume · stopper',
  [
    [0, 0],
    [0.52, 0],
    [0.98, 0.44],
    [1, 0.64],
    [0.751, 0.932],
    [0, 1],
  ],
  8,
)
const flask = turned(
  'Perfume · dispenser',
  [
    [0, 0],
    [0.8, 0],
    [0.964, 0.097],
    [1, 0.173],
    [0.74, 0.242],
    [0.36, 0.279],
    [0.208, 0.736],
    [0.454, 0.793],
    [0.338, 0.82],
    [0, 0.82],
  ],
  10,
)

// The brightest tier in the right case has tiny two-handled covered
// dishes alternating with taller stemmed flacons. Keep this open against
// the lining. The hooked handles are partly lost in the print.
function ears() {
  const g = new Mold()
  for (const k of [-1, 1]) {
    const pts: [number, number, number][] = []
    for (const [x, y] of [
      [0.79, 0.646],
      [0.966, 0.709],
      [1.087, 0.717],
      [1.15, 0.685],
      [1.171, 0.629],
      [1.125, 0.568],
      [1.044, 0.542],
      [0.939, 0.549],
    ])
      pts.push([x * k, y, 0])
    g.line(pts, 0.024, 5)
  }
  return g.geometry()
}
const handles = ears()
const amphora = turned(
  'Perfume · stem',
  [
    [0, 0],
    [0.65, 0],
    [0.677, 0.041],
    [0.325, 0.11],
    [0.222, 0.251],
    [0.243, 0.348],
    [0.4, 0.463],
    [0.722, 0.591],
    [0.89, 0.647],
    [0.89, 0.679],
    [0.774, 0.71],
    [0.31, 0.753],
    [0.289, 0.82],
    [0, 0.82],
  ],
  12,
)
const facet = turned(
  'Perfume · bevel',
  [
    [0, 0],
    [0.677, 0],
    [0.891, 0.059],
    [0.92, 0.099],
    [1, 0.131],
    [0.913, 0.256],
    [0.97, 0.521],
    [0.822, 0.586],
    [0.54, 0.663],
    [0.39, 0.674],
    [0.274, 0.701],
    [0.29, 0.831],
    [0, 0.831],
  ],
  6,
).rotateY(Math.PI / 6)
const fan = turned(
  'Perfume · fan stopper',
  [
    [0, 0],
    [0.42, 0.002],
    [0.458, 0.115],
    [0.217, 0.226],
    [0.672, 0.501],
    [0.897, 0.882],
    [0.689, 1],
    [0, 0.935],
  ],
  8,
)
const foot = turned(
  'Gilded rim',
  [
    [0, 0],
    [0.943, 0],
    [1, 0.15],
    [1, 0.85],
    [0.944, 1],
    [0, 1],
  ],
  12,
)
export function merchandise(put: Put, m: Finishes, cube: BufferGeometry) {
  const { stone, bronze } = m
  const putBox = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    rotation = 0,
  ) => put(cube, stone, color, x, y, z, w, h, d, 0, 0, rotation)
  const dark = 0x403329,
    brass = 0xb69866,
    linen = 0xf2e9d1
  // The two figures in the front window stand on a raised island.
  putBox(-2.814, 0.278, -1.015, 2.275, 0.245, 1.44, 0x544135)
  putBox(-2.814, 0.412, -1.015, 2.275, 0.041, 1.44, 0xd6c6af)
  function display(x: number, z: number, angle: number, c: number, short: boolean, y = 0.432) {
    const scale = short ? 0.94 : 1
    const ax = (u: number) => x + Math.cos(angle) * u,
      az = (u: number) => z - Math.sin(angle) * u
    putBox(x, y + 0.012, z, 0.379, 0.024, 0.32, 0x514536, angle)
    for (const k of [-1, 1]) {
      put(leg, stone, 0xd8c3a2, ax(0.078 * k), y + 0.037, az(0.078 * k), 1, 1, 1, 0, 0, angle)
      putBox(
        ax(0.078 * k) + 0.03 * Math.sin(angle),
        y + 0.049,
        az(0.078 * k) + 0.03 * Math.cos(angle),
        0.069,
        0.052,
        0.156,
        0x382d29,
        angle,
      )
      if (k > 0 && !short) {
        put(bent, stone, c, x, y, z, 1, 1, 1, 0, 0, angle)
        put(armPile, stone, 0x69523f, x, y, z, 1, 1, 1, 0, 0, angle)
        put(
          leg,
          stone,
          0xd6c3ab,
          ax(0.512) + Math.sin(angle) * 0.315,
          y + 1.158,
          az(0.512) + Math.cos(angle) * 0.315,
          0.18,
          0.234,
          0.187,
          -0.28,
          0.47,
          angle,
        )
        for (let j = 0; j < 4; j++) {
          const u = 0.498 + 0.012 * j,
            v = 0.328 + 0.005 * j
          put(
            leg,
            stone,
            0xd6c3ab,
            ax(u) + Math.sin(angle) * v,
            y + 1.199,
            az(u) + Math.cos(angle) * v,
            0.133,
            [0.236, 0.293, 0.277, 0.219][j],
            0.137,
            -0.17,
            0.09 * (j - 1),
            angle,
          )
        }
        put(
          form,
          stone,
          0xd6c3ab,
          ax(0.521) + Math.sin(angle) * 0.307,
          y + 1.083,
          az(0.521) + Math.cos(angle) * 0.307,
          0.33,
          0.633,
          0.24,
          -0.188,
          0.079,
          angle,
        )
      } else
        put(
          sleeve,
          stone,
          c,
          ax(k * 0.254),
          y + 0.775 * scale,
          az(k * 0.254),
          0.98,
          scale,
          1,
          0,
          k * 0.115,
          angle,
        )
    }
    for (const shape of [coat, pile])
      put(
        shape,
        stone,
        shape === coat ? c : short ? 0x41332b : 0x604839,
        x,
        y + (short ? 0.139 : 0),
        z,
        short ? 0.96 : 1.04,
        scale - (short ? 0.1 : 0),
        1,
        0,
        0,
        angle,
      )
    put(
      collar,
      stone,
      short ? 0x382925 : 0x382a22,
      x,
      y + 1.315 * scale,
      z,
      1.32,
      scale,
      1.22,
      0,
      0,
      angle,
    )
    put(
      face,
      stone,
      0xc4a384,
      x,
      y + 1.451 * scale,
      z,
      1,
      scale,
      1.08,
      0.074,
      0,
      short ? angle - 0.37 : angle,
    )
    put(
      hair,
      stone,
      0x362b25,
      x - 0.043 * Math.sin(angle),
      y + 1.516 * scale,
      z - 0.043 * Math.cos(angle),
      1.03,
      1.04,
      0.916,
      0,
      -0.013,
      angle,
    )
    put(
      brim,
      stone,
      dark,
      x,
      y + 1.633 * scale,
      z - 0.011,
      0.788,
      0.618,
      0.832,
      -0.09,
      short ? -0.06 : 0.04,
      angle,
    )
  }
  display(-3.142, -0.804, -0.98, 0x332b29, true)
  display(-2.234, -0.988, -2.89, 0x49352f, false)
  display(-1.847, -4.686, 3.02, 0x322c2c, true, 0.678)
  // The inclined oval carries no securely readable small text.
  for (const [radius, depth, paint] of [
    [1, 0, dark],
    [0.965, 0.008, brass],
    [0.93, 0.012, dark],
    [0.886, 0.017, 0xd5c7ab],
  ]) {
    put(card, stone, paint, -2.642, 0.731, -0.465 + depth, radius, radius, radius)
  }
  // Shallow metal easel with feet embedded in the island.
  for (const side of [-1, 1]) putBox(-2.642 + 0.094 * side, 0.552, -0.501, 0.015, 0.242, 0.108, dark)
  const colours = [0x3e545b, 0xcbbf97, 0x72492f, 0x70392c, 0xe1d5be, 0x91a7a6]
  for (const side of [-1, 1]) {
    const x = 2.199 + side * 0.926
    for (const [shelf, y] of [0.822, 1.439, 1.763].entries()) {
      const depth = shelf === 0 ? 0.573 : 0.373
      const z = -0.99 + depth * 0.5
      putBox(x, y - 0.017, z, 0.795, 0.034, depth, 0x72543b)
      put(cube, bronze, brass, x, y - 0.019, z + depth * 0.5, 0.795, 0.021, 0.012)
      const n = shelf === 0 ? 5 : shelf === 1 ? 4 : 7
      for (let j = 0; j < n; j++) {
        const u = x + 0.718 * ((j + 0.5) / n - 0.5),
          k = j + 3 * shelf + (side > 0 ? 1 : 0)
        const profile =
          side === 1 && shelf === 1
            ? j % 2 === 0
              ? flacon
              : amphora
            : k % 3 === 0
              ? flask
              : k % 3 === 1
                ? facet
                : vial
        const width =
          profile === flacon ? 0.069 : (0.75 / n) * (0.25 + 0.16 * Math.abs(Math.sin(k * 2.563)))
        const large = side < 0 && shelf === 0 && (j === 0 || j === 4)
        const height = large
          ? 0.267
          : profile === flacon
            ? 0.141
            : profile === amphora
              ? 0.241
              : (0.109 + 0.115 * Math.abs(Math.sin(k * 2.331))) * (shelf === 0 ? 0.64 : 1)
        const v = z + 0.061 * Math.cos(k * 1.827)
        put(
          profile,
          m.ceramic,
          side > 0 && shelf === 1 ? 0xd7d0be : colours[k % 6],
          u,
          y,
          v,
          width,
          height,
          width,
        )
        if (profile === flacon) put(handles, bronze, brass, u, y, v, width, height, width)
        const lip = profile === flask ? 0.354 : profile === vial ? 0.475 : 0.367
        put(foot, bronze, brass, u, y + 0.739 * height, v, width * lip, height * 0.047, width * lip)
        if (profile === vial || profile === facet) {
          const r = profile === facet ? 0.761 : 0.96
          put(
            cube,
            stone,
            linen,
            u,
            y + 0.321 * height,
            v + r * width,
            0.886 * width,
            0.205 * height,
            0.15 * width,
          )
        }
        if (profile === flacon)
          put(
            foot,
            bronze,
            brass,
            u,
            y + 0.629 * height,
            v,
            0.984 * width,
            0.049 * height,
            0.984 * width,
          )
        if (large) put(bow, stone, j === 0 ? 0x938577 : 0xe5caa2, u, y, v, 0.737, 1, 1)
        if (shelf === 0)
          put(form, stone, colours[(k + 3) % 6], u + 0.025, y, v + 0.132, 0.358, 0.337, 0.396)
        put(
          k % 3 === 1 || shelf === 1 ? fan : stopper,
          bronze,
          k % 2 ? brass : 0xc7bfa9,
          u,
          y + height * 0.8,
          v,
          width * 0.638,
          height * (shelf === 1 ? 0.272 : 0.213),
          width * (k % 3 === 1 || shelf === 1 ? 0.186 : 0.638),
        )
        if (shelf === 0 && j % 3 === 0)
          put(cube, stone, linen, u, y + 0.028, -0.424, 0.121, 0.062, 0.008, -0.39)
      }
    }
  }
}
