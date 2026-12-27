import type { Form, XYZ } from '../cours/form.ts'

// The great cast iron lamp of the Paris avenues, as it stands before the Spanish pavilion in
// RP-F-2012-96-156. Its height of 5.7 m and every ring are measured on that plate.
const cast = 0x3a403c
export function cityLamp(f: Form, x: number, z: number) {
  f.at(x, 0, z, 0, () => {
    post(f)
    capital(f)
    lantern(f)
  })
}
const round = (r: number, y: number, a: number): XYZ => [r * Math.cos(a), y, r * Math.sin(a)]

function post(f: Form) {
  f.use('metal', cast)
  f.lathe(
    0,
    0,
    [
      [0, 0.45],
      [0.02, 0.45],
      [0.045, 0.4],
      [0.09, 0.33],
      [0.135, 0.285],
      [0.145, 0.29],
      [0.165, 0.29],
      [0.18, 0.27],
      [0.2, 0.265],
      [0.215, 0.24],
      [0.25, 0.222],
      [0.27, 0.232],
      [0.3, 0.238],
      [0.33, 0.232],
      [0.35, 0.21],
      [0.365, 0.18],
      [0.39, 0.18],
      [0.41, 0.196],
      [0.44, 0.196],
      [0.46, 0.18],
      [0.475, 0.15],
      [0.5, 0.146],
      [0.51, 0.155],
      [0.53, 0.155],
      [0.54, 0.13],
      [0.77, 0.126],
      [0.78, 0.137],
      [0.8, 0.137],
      [0.81, 0.121],
      [1.62, 0.117],
      [1.63, 0.131],
      [1.65, 0.131],
      [1.66, 0.121],
      [1.88, 0.12],
      [1.89, 0.129],
      [1.91, 0.129],
      [1.92, 0.112],
    ],
    48,
  )
  f.lathe(
    0,
    0,
    [
      [1.92, 0.112],
      [3.82, 0.104],
    ],
    128,
    0.055,
    16,
  )
  f.lathe(
    0,
    0,
    [
      [3.82, 0.104],
      [3.83, 0.118],
      [3.86, 0.118],
      [3.87, 0.104],
      [3.9, 0.106],
      [3.91, 0.122],
      [3.945, 0.122],
      [3.955, 0.106],
      [4.0, 0.104],
      [4.17, 0.13],
    ],
    40,
  )
  // Long leaves lie on the spread of the foot, and a row of gadroons above them.
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    const leaf = [-0.13, 0, 0.13].map((d) => [
      round(0.29, 0.15, a + d * 0.9),
      round(0.345, 0.1, a + d * 1.1),
      round(0.41, 0.05, a + d),
      round(0.45, 0.022, a + d * 0.2),
    ])
    f.tube(leaf[0], 0.006, 5)
    f.tube(leaf[1], 0.009, 5)
    f.tube(leaf[2], 0.006, 5)
  }
  for (let i = 0; i < 26; i++) {
    const a = (i * Math.PI) / 13
    f.tube(
      [round(0.225, 0.255, a), round(0.24, 0.29, a), round(0.24, 0.31, a), round(0.215, 0.345, a)],
      0.014,
      6,
    )
  }
  // Studs set crosswise on the lower shaft.
  for (let j = 0; j < 14; j++)
    for (let i = 0; i < 16; i++) {
      const a = ((i + (j % 2) / 2) * Math.PI) / 8,
        y = 0.86 + j * 0.055
      const at = round(0.119, y, a)
      f.at(at[0], y, at[2], 0, () =>
        f.lathe(
          0,
          0,
          [
            [-0.012, 0.001],
            [-0.006, 0.009],
            [0.006, 0.009],
            [0.012, 0.001],
          ],
          6,
        ),
      )
    }
  // Garland and rosettes on the band, small leaves on the drum below.
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    const swag: XYZ[] = Array.from({ length: 9 }, (_, k) =>
      round(0.125, 1.83 - 0.09 * Math.sin((k * Math.PI) / 8), a + 0.2 + (k * 0.65) / 8),
    )
    f.tube(swag, 0.008, 5)
    const ring: XYZ[] = Array.from({ length: 13 }, (_, k) =>
      round(0.125, 1.77 + 0.035 * Math.sin((k * Math.PI) / 6), a + 0.28 * Math.cos((k * Math.PI) / 6)),
    )
    f.tube(ring, 0.006, 5)
  }
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10
    f.tube([round(0.131, 0.55, a), round(0.136, 0.61, a), round(0.129, 0.67, a)], 0.012, 5)
  }
}

function capital(f: Form) {
  f.use('metal', cast)
  // Two rows of curled leaves under a square top with drawn-in sides.
  for (const [n, y, h, r, out, turn] of [
    [8, 3.96, 0.1, 0.108, 0.05, 0],
    [8, 3.98, 0.17, 0.115, 0.085, 0.5],
  ])
    for (let i = 0; i < n; i++) {
      const a = ((i + turn) * 2 * Math.PI) / n
      const p = (t: number, side: number): XYZ => {
        const q = r + out * t ** 2.2 + (t > 0.85 ? 0.01 : 0),
          fall = t > 0.85 ? (t - 0.85) * 0.25 : 0
        return round(
          q,
          y + h * (t - fall),
          a + side * 0.3 * Math.sin(Math.PI * Math.min(0.95, t + 0.12)),
        )
      }
      for (let k = 0; k < 5; k++) {
        const [t, u] = [k / 5, (k + 1) / 5]
        for (const [l, m] of [
          [-1, 0],
          [0, 1],
        ]) {
          const q = [p(t, m), p(t, l), p(u, l), p(u, m)] as const
          f.quad(...q)
          f.quad(q[3], q[2], q[1], q[0])
        }
      }
      f.tube([p(0, 0), p(0.5, 0), p(0.9, 0), p(1, 0)], 0.006, 5)
    }
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) * Math.PI) / 2
    const scroll: XYZ[] = Array.from({ length: 15 }, (_, k) => {
      const t = k / 14,
        b = -0.6 + t * 8.5,
        q = 0.036 * (1 - 0.75 * t)
      return round(0.23 + q * Math.cos(b), 4.115 + q * Math.sin(b), a)
    })
    f.tube([round(0.12, 4.02, a), round(0.17, 4.09, a), ...scroll], 0.013, 6)
  }
  const edge: XYZ[] = []
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 8; k++) {
      const u = k / 8,
        a = ((i + 0.5 + u) * Math.PI) / 2
      const square = 0.2 / Math.cos((u - 0.5) * (Math.PI / 2))
      edge.push(round(square * (1 - 0.14 * Math.sin(Math.PI * u)), 0, a))
    }
  const rings = [
    [4.15, 0.93],
    [4.165, 1],
    [4.18, 0.97],
    [4.2, 1.03],
    [4.21, 1.03],
  ]
  for (let j = 1; j < rings.length; j++)
    edge.forEach((p, i) => {
      const q = edge[(i + 1) % edge.length]
      const at = (v: XYZ, [y, k]: number[]): XYZ => [v[0] * k, y, v[2] * k]
      f.quad(at(q, rings[j - 1]), at(p, rings[j - 1]), at(p, rings[j]), at(q, rings[j]))
    })
  edge.forEach((p, i) => {
    const q = edge[(i + 1) % edge.length]
    f.tri([0, 4.215, 0], [q[0] * 1.03, 4.21, q[2] * 1.03], [p[0] * 1.03, 4.21, p[2] * 1.03])
    f.tri([0, 4.15, 0], [p[0] * 0.93, 4.15, p[2] * 0.93], [q[0] * 0.93, 4.15, q[2] * 0.93])
  })
  f.lathe(
    0,
    0,
    [
      [4.2, 0.075],
      [4.24, 0.072],
      [4.265, 0.09],
      [4.29, 0.095],
      [4.31, 0.08],
      [4.33, 0.062],
      [4.36, 0.055],
      [4.44, 0.05],
      [4.47, 0.03],
      [4.475, 0],
    ],
    32,
  )
}

function lantern(f: Form) {
  f.use('metal', cast)
  // Four arms carry the ring under the glass, each with a bud at its end.
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) * Math.PI) / 2
    f.tube(
      [
        round(0.045, 4.4, a),
        round(0.085, 4.45, a),
        round(0.14, 4.475, a),
        round(0.19, 4.49, a),
        round(0.212, 4.53, a),
        round(0.2, 4.565, a),
      ],
      0.014,
      7,
    )
    const [bx, , bz] = round(0.21, 0, a)
    f.at(bx, 4.49, bz, 0, () =>
      f.lathe(
        0,
        0,
        [
          [-0.03, 0.002],
          [-0.015, 0.018],
          [0.01, 0.022],
          [0.03, 0.01],
        ],
        10,
      ),
    )
    f.tube([round(0.196, 4.57, a), round(0.29, 5.04, a)], 0.0095, 6)
  }
  f.lathe(
    0,
    0,
    [
      [4.55, 0.178],
      [4.545, 0.2],
      [4.56, 0.212],
      [4.575, 0.208],
      [4.58, 0.188],
      [4.55, 0.178],
    ],
    40,
  )
  // Band and crest above, with palmettes and small scrolls.
  f.lathe(
    0,
    0,
    [
      [5.02, 0.262],
      [5.015, 0.295],
      [5.03, 0.31],
      [5.055, 0.308],
      [5.065, 0.296],
      [5.09, 0.3],
      [5.13, 0.325],
      [5.145, 0.342],
      [5.165, 0.342],
      [5.175, 0.328],
      [5.23, 0.322],
      [5.24, 0.31],
      [5.2, 0.29],
      [5.09, 0.26],
    ],
    48,
  )
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    if (i % 3 === 0)
      for (const d of [-0.055, 0, 0.055])
        f.tube(
          [
            round(0.322, 5.22, a + d * 0.4),
            round(0.33, 5.27, a + d * 0.9),
            round(0.342 + Math.abs(d) * 0.1, 5.33 - Math.abs(d) * 0.5, a + d * 1.4),
          ],
          d ? 0.011 : 0.015,
          6,
        )
    else {
      const e = i % 3 === 1 ? 1 : -1
      const curl: XYZ[] = Array.from({ length: 12 }, (_, k) => {
        const b = (k * 5.4) / 11,
          q = 0.026 * (1 - 0.055 * k)
        return round(0.322, 5.25 + q * Math.sin(b), a + e * (q * Math.cos(b)) * 3)
      })
      f.tube(curl, 0.007, 5)
    }
  }
  // White enamelled hood, darker vent and its ring of points.
  f.use('plaster', 0xc9c8bf)
  f.lathe(
    0,
    0,
    [
      [5.21, 0.31],
      [5.25, 0.29],
      [5.3, 0.255],
      [5.36, 0.205],
      [5.42, 0.15],
      [5.47, 0.11],
      [5.49, 0.1],
    ],
    40,
  )
  f.lathe(
    0,
    0,
    [
      [5.03, 0.0],
      [5.035, 0.27],
    ],
    40,
  )
  f.use('metal', 0x565b57)
  f.lathe(
    0,
    0,
    [
      [5.48, 0.11],
      [5.495, 0.112],
      [5.505, 0.095],
      [5.52, 0.062],
      [5.54, 0.062],
      [5.6, 0.1],
      [5.66, 0.118],
      [5.665, 0.108],
      [5.6, 0.085],
      [5.56, 0],
    ],
    36,
  )
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    f.tube([round(0.1, 5.6, a), round(0.126, 5.645, a), round(0.132, 5.69, a)], 0.0075, 5)
    const [bx, , bz] = round(0.132, 0, a)
    f.at(bx, 5.695, bz, 0, () =>
      f.lathe(
        0,
        0,
        [
          [-0.012, 0.004],
          [0, 0.017],
          [0.012, 0.012],
          [0.022, 0.001],
        ],
        7,
      ),
    )
  }
  // Burner: a pipe up from the stem to a cluster of white mantles under a plate.
  f.use('metal', cast)
  f.tube(
    [
      [0, 4.46, 0],
      [0, 4.72, 0],
    ],
    0.011,
    8,
  )
  f.lathe(
    0,
    0,
    [
      [4.7, 0.012],
      [4.72, 0.05],
      [4.735, 0.05],
      [4.74, 0.012],
    ],
    16,
  )
  f.lathe(
    0,
    0,
    [
      [4.985, 0.09],
      [4.99, 0.1],
      [5.01, 0.1],
      [5.02, 0.05],
    ],
    24,
  )
  f.use('stone', 0xe2ddcc)
  for (let i = 0; i < 5; i++) {
    const [bx, , bz] = round(0.034, 0, (i * 2 * Math.PI) / 5)
    f.at(bx, 0, bz, 0, () =>
      f.lathe(
        0,
        0,
        [
          [4.735, 0.01],
          [4.75, 0.013],
          [4.81, 0.012],
          [4.84, 0.002],
        ],
        8,
      ),
    )
  }
  f.use('pane', 0xb9c4c2)
  f.lathe(
    0,
    0,
    [
      [4.575, 0.193],
      [5.03, 0.285],
    ],
    40,
  )
}
