import { setSmoothNormals } from '../../geometry/mold.ts'
import * as T from 'three'

// West only. In the survey frame, tuples read south, elevation, and
// westward relief beyond X = −20 m. See bridge-survey/cartouche.
type Pair = [number, number]
type Site = [number, number, number]
type Knot = [number, number, number, number, number?]
const bronze = 0x453e3d,
  edge = 0x5f5450
const gold = 0xddaf56,
  bright = 0xf5cf79,
  shade = 0xb98a45
const { sin, cos, PI } = Math

function casting() {
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const tone = new T.Color()
  function vertex([z, y, w]: Site, c: number) {
    const i = vertices.length / 3
    vertices.push(-20 - w, y, z)
    tone.setHex(c)
    colors.push(tone.r, tone.g, tone.b)
    return i
  }
  function loft(rows: Site[][], c: number, convexEnds = false) {
    const sides = rows[0].length
    if (convexEnds && sides !== 6 && sides !== 5) throw Error('Unsupported compact section')
    let start = vertices.length / 3
    for (const row of rows) {
      const next = vertices.length / 3
      for (const p of row) vertex(p, c)
      if (next === start) continue
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides
        indices.push(start + i, start + j, next + i, next + i, start + j, next + j)
      }
      start = next
    }
    for (const end of [0, rows.length - 1]) {
      const first = start - (rows.length - 1 - end) * sides
      if (convexEnds) {
        // Alternate the diagonals of the planar end section. The last
        // triangle of a five-sided cap abuts the opposite corner.
        const triangles =
          sides === 6
            ? [
                [0, 1, 5],
                [1, 4, 5],
                [1, 2, 4],
                [2, 3, 4],
              ]
            : [
                [0, 1, 4],
                [1, 3, 4],
                [1, 2, 3],
              ]
        for (const [a, b, d] of triangles)
          indices.push(first + a, first + (end ? b : d), first + (end ? d : b))
        continue
      }
      const pts = rows[end],
        center: Site = [0, 0, 0]
      for (const p of pts) for (let i = 0; i < 3; i++) center[i] += p[i] / sides
      const a = vertex(center, c)
      for (let i = 0; i < sides; i++) {
        const p = first + i,
          q = first + ((i + 1) % sides)
        indices.push(a, end ? p : q, end ? q : p)
      }
    }
  }
  function sweep(path: Knot[], c: number, n = 8, compact = false) {
    loft(
      path.map(([u, y, w, r, d = r], i) => {
        const a = path[Math.max(0, i - 1)],
          b = path[Math.min(path.length - 1, i + 1)]
        const theta = Math.atan2(b[1] - a[1], b[0] - a[0])
        return Array.from({ length: n }, (_, j): Site => {
          const angle = (2 * PI * j) / n
          return [u - sin(theta) * r * cos(angle), y + cos(theta) * r * cos(angle), w + d * sin(angle)]
        })
      }),
      c,
      compact,
    )
  }
  // The two frontal traces run clockwise. Rows extend from the
  // concealed back towards the river.
  function panel(outline: Pair[], z: number, y: number, slope: number, rows: Pair[], c: number) {
    loft(
      rows.map(([r, w]) =>
        outline
          .map(([u, h]): Site => [z + (u - z) * r, y + (h - y) * r, w + (y - h) * r * slope])
          .reverse(),
      ),
      c,
    )
  }
  function build() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex(indices)
    setSmoothNormals(g)
    return g
  }
  return { sweep, panel, loft, build }
}
type Studio = ReturnType<typeof casting>

// Measured front outline in c10. The rear sinks into the existing
// cornice. The gradient in depth follows the b2 prow and stern.
const field: Pair[] = [
  [1.175, 1.794],
  [1.377, 1.944],
  [1.909, 2.122],
  [2.498, 2.163],
  [2.775, 2.055],
  [3.064, 1.904],
  [3.184, 1.697],
  [3.142, 1.44],
  [2.991, 1.274],
  [2.861, 1.178],
  [2.534, 1.107],
  [1.929, 1.066],
  [1.627, 1.104],
  [1.447, 1.191],
  [1.268, 1.322],
  [1.172, 1.494],
]
function mount({ sweep, panel, loft }: Studio) {
  panel(
    field,
    2.18,
    1.615,
    0.15,
    [
      [0.78, 0.29],
      [1.03, 0.46],
      [1.056, 0.54],
      [1.05, 0.604],
      [0.96, 0.646],
    ],
    bronze,
  )
  panel(
    field,
    2.18,
    1.615,
    0.15,
    [
      [0.98, 0.584],
      [1, 0.62],
      [0.967, 0.667],
      [0.877, 0.686],
      [0.72, 0.704],
      [0.57, 0.722],
      [0.39, 0.732],
      [0.24, 0.745],
      [0.1, 0.75],
    ],
    gold,
  )

  // The two eyes have distinct heights. Each turn goes back into the
  // shoulder of the backing. The rear fixing itself cannot be seen.
  for (const s of [-1, 1]) {
    const north = s < 0
    const z = north ? 1.254 : 3.178,
      y = north ? 0.781 : 0.818,
      w = north ? 0.953 : 0.93
    // c10 and b2 show the raised rim turning in around a recessed
    // button. Trace the lip from the edge of the shield. The five values
    // are inward distance, rise, relief, half-width and half-depth.
    // The outward tilt is estimated from the visible face in b2.
    const lip: Knot[] = [
      [0.001, 1.495 - y, -0.35, 0.068, 0.077],
      [-0.118, 1.313 - y, -0.203, 0.069, 0.101],
      [-0.175, 0.402, -0.106, 0.063, 0.08],
      [-0.168, 0.31, -0.017, 0.048, 0.07],
      [-0.086, 0.255, 0.021, 0.046, 0.068],
      [0.004, 0.216, 0.046, 0.041, 0.05],
      [0.058, 0.193, 0.041, 0.039, 0.047],
      [0.108, 0.162, 0.029, 0.038, 0.045],
      [0.146, 0.117, 0.02, 0.036, 0.041],
      [0.167, 0.062, 0.01, 0.036, 0.043],
      [0.174, 0.004, 0.001, 0.038, 0.049],
      [0.161, -0.054, -0.008, 0.04, 0.052],
      [0.125, -0.1, -0.021, 0.042, 0.051],
      [0.075, -0.123, -0.041, 0.043, 0.052],
      [0.02, -0.128, -0.046, 0.04, 0.048],
      [-0.034, -0.119, -0.049, 0.037, 0.043],
      [-0.075, -0.094, -0.06, 0.037, 0.04],
      [-0.103, -0.05, -0.055, 0.034, 0.037],
      [-0.108, -0.019, -0.055, 0.034, 0.039],
      [-0.104, 0.012, -0.057, 0.034, 0.038],
      [-0.095, 0.043, -0.041, 0.036, 0.036],
      [-0.077, 0.066, -0.029, 0.036, 0.039],
      [-0.048, 0.081, -0.028, 0.036, 0.043],
      [-0.017, 0.083, -0.034, 0.034, 0.042],
      [0.009, 0.07, -0.03, 0.032, 0.041],
      [0.034, 0.053, -0.035, 0.03, 0.038],
      [0.047, 0.032, -0.04, 0.027, 0.034],
      [0.045, 0.008, -0.058, 0.023, 0.033],
    ]
    loft(
      lip.map(([u, h, a, r, d = r], i) => {
        const l = lip[Math.max(0, i - 1)],
          q = lip[Math.min(i + 1, lip.length - 1)]
        const t = Math.atan2(q[1] - l[1], q[0] - l[0])
        return [
          [1, -0.42],
          [1, 0.42],
          [0, 1.12],
          [-1, 0.42],
          [-1, -0.42],
          [0, -1.12],
        ].map(([b, c]): Site => [
          z - s * (u - sin(t) * b * r),
          y + h + cos(t) * b * r,
          w + a - s * c * d - 0.009 + 0.154 * (u - 0.073),
        ])
      }),
      edge,
      true,
    )
    // Two channels turn around a widening bolster. It closes the
    // recess behind the button and carries the lip back into the mount.
    // The concealed side and exact depth are uncertain.
    const barrel: Pair[] = [
      [-0.077, 0.043],
      [-0.043, 0.094],
      [0.135, 0.152],
      [0.194, 0.165],
      [0.23, 0.142],
      [0.268, 0.17],
      [0.297, 0.162],
      [0.317, 0.127],
      [0.359, 0.155],
      [0.408, 0.138],
    ]
    loft(
      barrel.map(([a, r]) =>
        Array.from({ length: 16 }, (_, j): Site => {
          const b = (j * s * PI) / 8
          return [
            z - s * (a + (0.051 - 0.096 * a) * sin(b) + 0.015),
            y + 0.007 + r * cos(b),
            w - 0.15 - 0.016 * a - r * 0.735 * sin(b),
          ]
        }),
      ),
      bronze,
    )
    const button: Pair[] = [
      [-0.043, 0.043],
      [-0.01, 0.056],
      [0.02, 0.054],
      [0.046, 0.042],
      [0.062, 0.021],
    ]
    loft(
      button.map(([a, r]) =>
        Array.from({ length: 10 }, (_, j): Site => {
          const b = (j * PI) / 5
          return [z + r * cos(b), y + r * sin(b), w - 0.062 + a + 0.102 * s * r * cos(b)]
        }),
      ),
      edge,
    )
    sweep(
      [
        [z, 1.47, 0.49, 0.12, 0.119],
        [z + s * 0.042, 1.28, 0.567, 0.135, 0.179],
        [z - s * 0.11, 1.14, 0.657, 0.164, 0.198],
        [z - s * 0.241, 1.013, 0.688, 0.173, 0.14],
        [z - s * 0.327, 0.91, 0.694, 0.105, 0.103],
      ],
      bronze,
      6,
      true,
    )
  }
  for (const sign of [-1, 1]) {
    // The returns roll in beneath the oars, catching the light on their edges.
    const u = 2.191 + 0.36 * sign
    sweep(
      [
        [u - 0.056 * sign, 0.413, 0.79, 0.033],
        [u, 0.398, 0.76, 0.062, 0.071],
        [u + 0.042 * sign, 0.482, 0.746, 0.055],
        [u + 0.031 * sign, 0.658, 0.74, 0.045],
        [u + 0.004 * sign, 0.851, 0.76, 0.063],
        [u + 0.064 * sign, 1.024, 0.756, 0.071],
        [u + 0.167 * sign, 1.102, 0.714, 0.051],
      ],
      bronze,
    )
  }
  // Projecting apron and rolled lower return.
  panel(
    [
      [1.715, 1.13],
      [2.684, 1.132],
      [2.595, 0.78],
      [2.617, 0.403],
      [2.347, 0.505],
      [2.19, 0.548],
      [2.02, 0.5],
      [1.776, 0.415],
      [1.788, 0.82],
    ],
    2.19,
    0.812,
    -0.02,
    [
      [0.9, 0.405],
      [1, 0.634],
      [0.985, 0.728],
      [0.8, 0.756],
    ],
    bronze,
  )
  sweep(
    [
      [1.788, 0.413, 0.705, 0.029],
      [1.835, 0.408, 0.766, 0.063],
      [1.923, 0.436, 0.76, 0.046],
      [2.072, 0.51, 0.784, 0.042],
      [2.18, 0.54, 0.801, 0.039],
      [2.291, 0.517, 0.802, 0.04],
      [2.444, 0.432, 0.781, 0.047],
      [2.542, 0.399, 0.769, 0.06],
      [2.598, 0.421, 0.735, 0.026],
    ],
    edge,
  )
  // Bronze throat between the lower apron and the six-pointed rosette.
  sweep(
    [
      [2.177, 0.226, 0.446, 0.067, 0.075],
      [2.184, 0.344, 0.428, 0.081, 0.062],
      [2.183, 0.417, 0.45, 0.112, 0.092],
      [2.18, 0.525, 0.539, 0.184, 0.163],
      [2.18, 0.615, 0.557, 0.185, 0.165],
    ],
    bronze,
    10,
  )
  // The bronze apron turns up towards both ends. Unequal notches under
  // the oars, then a curling edge under the stern, appear in b2 and c10.
  // Station, upper edge, lower edge, depth at the lip, roll advance.
  const lip = [
    [1.618, 1.177, 0.985, 0.783, 0.046],
    [1.678, 1.111, 0.987, 0.786, 0.059],
    [1.735, 1.102, 0.921, 0.811, 0.047],
    [1.818, 1.066, 0.89, 0.817, 0.062],
    [1.911, 1.024, 0.856, 0.818, 0.042],
    [2.06, 1.014, 0.841, 0.84, 0.039],
    [2.11, 0.966, 0.887, 0.81, 0.024],
    [2.202, 1.001, 0.838, 0.835, 0.051],
    [2.286, 0.991, 0.76, 0.818, 0.068],
    [2.318, 0.986, 0.837, 0.814, 0.039],
    [2.385, 1.024, 0.815, 0.833, 0.066],
    [2.472, 1.014, 0.849, 0.807, 0.047],
    [2.578, 1.04, 0.824, 0.792, 0.038],
    [2.678, 1.104, 0.921, 0.766, 0.05],
    [2.753, 1.151, 0.957, 0.846, 0.049],
    [2.803, 1.169, 0.988, 0.852, 0.068],
    [2.888, 1.149, 1.013, 0.819, 0.065],
    [2.955, 1.126, 1.019, 0.801, 0.04],
  ]
  loft(
    lip.map(([z, top, bottom, d, r]): Site[] => {
      const h = top - bottom
      return [
        [z, top, 0.603],
        [z, top - 0.012, d - 0.008],
        [z, bottom + 0.61 * h, d],
        [z, bottom + 0.37 * h, d + r],
        [z, bottom + 0.09 * h, d + 0.52 * r],
        [z, bottom, d - 0.053],
        [z, bottom + 0.26 * h, 0.593],
      ]
    }),
    bronze,
  )
  // Broken edges roll over small recessed mouths. The hidden
  // backs sink into the swept lip rather than end on the surface.
  for (const [z, y, w, s] of [
    [1.84, 0.936, 0.828, 0.94],
    [2.046, 0.863, 0.822, 1.15],
    [2.306, 0.855, 0.841, 1.11],
    [2.536, 0.884, 0.792, 0.81],
  ]) {
    sweep(
      [
        [z - 0.132 * s, y + 0.059 * s, w - 0.037, 0.025],
        [z - 0.063 * s, y + 0.038 * s, w + 0.012, 0.041 * s],
        [z - 0.009 * s, y + 0.032 * s, w + 0.038, 0.047 * s],
        [z + 0.048 * s, y + 0.02 * s, w + 0.057, 0.039 * s],
        [z + 0.064 * s, y - 0.022 * s, w + 0.073, 0.032 * s],
        [z + 0.036 * s, y - 0.057 * s, w + 0.076, 0.027 * s],
        [z - 0.001 * s, y - 0.046 * s, w + 0.089, 0.017],
      ],
      edge,
      5,
    )
  }
  // Six points seen head-on in c10. The small turned-back ends are
  // distinct from the six cupped bracts that alternate with them.
  const z = 2.18,
    y = 0.043
  const tips: Pair[] = [
    [2.166, 0.42],
    [2.632, 0.281],
    [2.557, -0.209],
    [2.159, -0.422],
    [1.791, -0.226],
    [1.755, 0.254],
  ]
  const seat: Pair[] = []
  for (let i = 0; i < 6; i++) {
    const angle = (PI / 3) * (1 - i)
    const [u, h] = tips[i]
    seat.push([z + 0.72 * (u - z), y + 0.72 * (h - y)], [z + 0.248 * cos(angle), y + 0.248 * sin(angle)])
  }
  panel(
    seat,
    z,
    y,
    0,
    // Its back stands in the web of the arch, which lies deeper here than the rim.
    [
      [0.84, 0.2],
      [1, 0.397],
      [0.96, 0.43],
      [0.46, 0.456],
    ],
    bronze,
  )

  for (let i = 0; i < 6; i++) {
    const [u, h] = tips[i]
    const a = Math.atan2(h - y, u - z)
    const leaf = (t: number, sway: number, r: number, w: number, d: number) => {
      const section: Pair[] = [
        [1, 0],
        [0.6, 0.9],
        [0, t < 0.4 || t > 0.96 ? 0.9 : -0.08],
        [-0.6, 0.9],
        [-1, 0],
        [0, -1],
      ]
      return section.map(([x, k]): Site => [
        z + (u - z) * t - sin(a) * (x * r + sway),
        y + (h - y) * t + cos(a) * (x * r + sway),
        w + k * d,
      ])
    }
    loft(
      [
        leaf(0.37, 0, 0.065, 0.473, 0.076),
        leaf(0.65, 0, 0.099, 0.487, 0.074),
        leaf(0.81, -0.018, 0.069, 0.493, 0.059),
        leaf(0.93, -0.021, 0.039, 0.512, 0.045),
        leaf(1, 0.014, 0.016, 0.476, 0.024),
      ],
      gold,
    )

    // The six lips turn inward midway along each arc and roll back at
    // the two corners. The cheek-on views c17 and b3 bound the depth.
    const b = (PI / 3) * (1 - i)
    const curl = (t: number, r: number, w: number, half: number, depth: number) =>
      Array.from({ length: 6 }, (_, k): Site => {
        const bend = (k * PI) / 3
        const radius = r - half * cos(bend)
        return [
          z + radius * cos(b) - t * sin(b),
          y + radius * sin(b) + t * cos(b),
          w + depth * sin(bend) + 0.024 * cos(bend),
        ]
      })
    loft(
      [
        curl(-0.125, 0.26, 0.493, 0.019, 0.03),
        curl(-0.063, 0.225, 0.539, 0.039, 0.061),
        curl(0, 0.213, 0.544, 0.036, 0.071),
        curl(0.063, 0.225, 0.539, 0.039, 0.061),
        curl(0.125, 0.26, 0.493, 0.019, 0.03),
      ],
      gold,
    )
  }
  // The dome is bounded by the transverse rims and a raised eye.
  const disc = (r: number, w: number, flute = 0) =>
    Array.from({ length: 30 }, (_, i): Site => {
      const a = (PI * i) / 15
      const f = i % 3 ? 0 : flute
      return [z + (r + f) * cos(a), y + (r + f) * sin(a), w + f]
    })
  loft(
    [
      disc(0.124, 0.431),
      disc(0.17, 0.458, 0.003),
      disc(0.174, 0.492, 0.006),
      disc(0.164, 0.537, 0.006),
      disc(0.132, 0.57, 0.006),
      disc(0.093, 0.594, 0.004),
      disc(0.065, 0.6, 0.002),
      disc(0.049, 0.595),
      disc(0.04, 0.623),
      disc(0.025, 0.626),
    ],
    gold,
  )
}

// A flared shell rises behind the crown. The corrugations and rolled
// mouths are visible in b2. Their hidden returns remain approximate.
function shell({ loft, sweep }: Studio) {
  const ribs = 5
  const rows: Site[][] = []
  // The photographed flutes converge at a forward throat. Keep the
  // outer returns buried in the two side scrolls as the lands narrow.
  function section(h: number, spread: number, depth: number, amplitude: number, bend = 0) {
    const front: Site[] = []
    for (let i = 0; i <= 4 * ribs; i++) {
      const t = i / (2 * ribs) - 1
      const flute = Math.pow(Math.abs(sin((i * PI) / 4)), 0.56)
      const margin = t ** 8
      const arch = bend * (0.3 - t * t)
      front.push([
        2.172 +
          spread * t +
          (0.421 - 0.99 * spread) * t * margin +
          (0.424 - spread) * 0.221 * (1 - margin),
        h + arch,
        depth + (0.43 * bend - 0.012) * t * t + amplitude * flute - 0.47 * bend * margin,
      ])
    }
    const [lo, y] = front[0],
      [hi] = front.at(-1)!
    front.push([hi - 0.073, y, 0.231], [2.174, h, 0.167], [lo + 0.073, y, 0.231])
    rows.push(front)
  }
  section(1.91, 0.345, 0.412, 0)
  section(2.158, 0.306, 0.501, 0.02, 0.067)
  section(2.338, 0.212, 0.586, 0.025, 0.123)
  section(2.515, 0.256, 0.637, 0.014, 0.193)
  section(2.566, 0.263, 0.619, 0.028, 0.198)
  section(2.635, 0.28, 0.571, 0.048, 0.198)
  section(2.709, 0.305, 0.52, 0.069, 0.198)
  section(2.77, 0.345, 0.49, 0.082, 0.198)
  section(2.818, 0.387, 0.472, 0.092, 0.198)
  section(2.86, 0.418, 0.474, 0.096, 0.198)
  section(2.889, 0.423, 0.488, 0.097, 0.198)
  section(2.919, 0.422, 0.44, 0.081, 0.198)
  section(3.012, 0.436, 0.362, 0)
  loft(rows, bronze)

  // Cup each mouth forwards, then turn the edge down into the shade.
  for (let i = 0; i < ribs; i++) {
    const k = (2 * i + 1) / ribs - 1
    const z = 2.193 + (0.498 - 0.113 * k * k) * k
    const y = 2.94 - 0.276 * k * k + 0.012 * k,
      w = 0.508 + 0.024 * k * k
    // A rolled cross section runs continuously across each flute.
    // The two projecting lips share a tucked seam and a shadowed throat.
    const rim = [
      [-0.019, 0.008],
      [0.022, 0.061],
      [0.097, 0.085],
      [0.16, 0.102],
      [0.19, 0.098],
      [0.197, 0.084],
      [0.185, 0.063],
      [0.206, 0.055],
      [0.218, 0.032],
      [0.201, 0.014],
      [0.176, 0.013],
      [0.153, 0.028],
      [0.06, 0.016],
    ]
    loft(
      [-1, -0.83, -0.46, 0, 0.46, 0.83, 1].map((t) => {
        const a = t * t
        const shrink = 1 - 0.19 * a
        // Turn up the inner end of each shoulder into the higher
        // overhanging lip. Keep the centre and outer rolls full.
        const end = k * t < 0 ? 0.92 * a ** 12 : 0
        return rim.map(([d, h]): Site => [
          z + (0.112 - 0.02 * k * k) * t + 0.004 * k,
          y + (h + (0.095 - h) * end) * shrink - 0.027 * a - 0.034 * k * t,
          w + (d + (0.18 - d) * end) * (1 - 0.115 * a) + 0.013 * k * t,
        ])
      }),
      bronze,
    )
  }

  // Shallow lobes overlap behind the scallop. The casting masks the
  // bases of the outer reeds as seen from the side of the river.
  sweep(
    [
      [1.312, 2.797, 0.265, 0.071, 0.094],
      [1.534, 2.903, 0.242, 0.11, 0.113],
      [1.783, 3.013, 0.241, 0.137, 0.122],
      [2.052, 3.035, 0.243, 0.169, 0.152],
      [2.23, 3.013, 0.246, 0.134, 0.138],
      [2.503, 3.091, 0.237, 0.141, 0.142],
      [2.857, 2.947, 0.234, 0.162, 0.108],
      [3.08, 2.848, 0.24, 0.083, 0.118],
    ],
    bronze,
    6,
    true,
  )

  // Raised keel between two sloping planes, followed by a shallow reverse.
  function blade(path: Knot[]) {
    loft(
      path.map(([u, h, w, r, d = r], i) => {
        const a = path[Math.max(0, i - 1)],
          b = path[Math.min(path.length - 1, i + 1)]
        const theta = Math.atan2(b[1] - a[1], b[0] - a[0])
        return [
          [1, -0.12],
          [0, 0.86],
          [-0.8, 0.19],
          [-0.94, -0.24],
          [0, -0.79],
        ].map(([s, t]): Site => [u - r * s * sin(theta), h + r * s * cos(theta), w + d * t])
      }),
      bronze,
      true,
    )
  }
  // Heights of the dark seed heads are constrained by the 1925
  // silhouette. Individual stems and rearward positions are uncertain.
  for (const [z, h, w, s] of [
    [1.378, 3.238, 0.188, -0.17],
    [1.717, 3.319, 0.304, -0.081],
    [1.943, 3.71, 0.382, -0.099],
    [2.258, 3.662, 0.393, 0.07],
    [2.632, 3.566, 0.205, 0.147],
    [2.879, 3.346, 0.345, 0.101],
    [3.015, 3.239, 0.153, 0.14],
  ]) {
    const side = Math.sign(s),
      root = Math.min(2.97, h - 0.365)
    sweep(
      [
        [z - s * 1.27, root, 0.285, 0.071, 0.055],
        [z - s * 0.92, h - 0.235, w + 0.021, 0.084, 0.062],
        [z - s * 0.55, h - 0.144, w, 0.073, 0.074],
        [z - s * 0.25, h - 0.082, w, 0.059, 0.05],
        [z - s * 0.14, h - 0.053, w - 0.003, 0.027, 0.026],
        [z, h, w - 0.006, 0.012],
      ],
      bronze,
      6,
      true,
    )
    for (const sign of [-1, 1]) {
      const dx = sign * (side === sign ? 0.196 + 0.66 * Math.abs(s) : 0.142 + 0.3 * Math.abs(s))
      const b = h - (side === sign ? 0.194 : 0.239),
        high = side === sign ? 0.135 : 0.062
      blade([
        [z - s * 1.12, Math.min(root, b - 0.169), w + 0.041, 0.059, 0.044],
        [z - 0.83 * s + 0.24 * dx, b - 0.082, w + 0.062, 0.043, 0.03],
        [z - 0.6 * s + 0.47 * dx, b, w + 0.073, 0.029, 0.025],
        [z - 0.43 * s + 0.67 * dx, b + high * 0.77, w + 0.059, 0.017, 0.013],
        [z - 0.34 * s + 0.86 * dx, b + high, w + 0.045, 0.015, 0.012],
        [z - 0.33 * s + 1.065 * dx, b + high + 0.002, w + 0.032, 0.013, 0.009],
        [z - 0.28 * s + 1.28 * dx, b + high - 0.041, w + 0.018, 0.004, 0.005],
      ])
    }
  }

  // Overhanging leaves flank the crown, secured on the scroll backs.
  for (const s of [-1, 1]) {
    const across = (path: Knot[]): Knot[] => path.map(([z, h, w, r, d]) => [2.177 + s * z, h, w, r, d])
    blade(
      across([
        [0.24, 2.924, 0.324, 0.08, 0.046],
        [0.164, 3.035, 0.38, 0.113, 0.094],
        [0.083, 3.115, 0.427, 0.071, 0.064],
        [0.019, 3.152, 0.442, 0.028, 0.026],
        [-0.048, 3.138, 0.458, 0.013, 0.012],
      ]),
    )
    blade(
      across([
        [0.068, 2.91, 0.349, 0.052, 0.048],
        [0.126, 3.048, 0.408, 0.111, 0.088],
        [0.151, 3.155, 0.435, 0.083, 0.061],
        [0.18, 3.25, 0.487, 0.061, 0.04],
        [0.264, 3.317, 0.493, 0.042, 0.027],
        [0.361, 3.342, 0.471, 0.016, 0.014],
      ]),
    )
    for (let j = 0; j < 3; j++) {
      const z = 0.318 + j * 0.154,
        h = 2.949 - 0.062 * j + 0.013 * s
      blade(
        across([
          [z + 0.075, h - 0.105, 0.352, 0.065, 0.065],
          [z + 0.04, h + 0.018, 0.438, 0.082, 0.09],
          [z + 0.007, h + 0.122, 0.495, 0.087, 0.083],
          [z - 0.062, h + 0.204, 0.527, 0.054, 0.049],
          [z - 0.154, h + 0.231, 0.503, 0.036, 0.036],
          [z - 0.224, h + 0.202, 0.474, 0.012, 0.01],
        ]),
      )
    }
    blade(
      across([
        [0.404, 2.516, 0.518, 0.104, 0.106],
        [0.445, 2.669, 0.569, 0.124, 0.142],
        [0.518, 2.84, 0.546, 0.114, 0.113],
        [0.61, 2.907, 0.501, 0.078, 0.074],
        [0.701, 2.923, 0.459, 0.061, 0.053],
        [0.782, 2.903, 0.411, 0.043, 0.035],
        [0.855, 2.85, 0.373, 0.014, 0.009],
      ]),
    )
  }
  for (const s of [-1, 1]) {
    const left = s < 0
    const mirrored = (knots: Knot[]): Knot[] =>
      knots.map(([z, y, w, r, d]) => [2.177 + s * z, y, w, r, d])
    // Lower neck flares to either side over the gilt field.
    sweep(
      mirrored([
        [0.343, 1.998, 0.408, 0.112, 0.131],
        [0.408, 2.126, 0.473, 0.147, 0.134],
        [0.449, 2.238, 0.48, 0.128, 0.138],
        [0.47, 2.356, 0.472, 0.138, 0.128],
        [0.488, 2.485, 0.442, 0.146, 0.137],
        [0.542, 2.588, 0.427, 0.134, 0.139],
        [0.626, 2.64, 0.406, 0.126, 0.138],
        [0.716, 2.657, 0.385, 0.133, 0.133],
        [0.812, 2.63, 0.349, 0.126, 0.128],
        [0.904, 2.57, 0.318, 0.103, 0.105],
        [1.008, 2.476, 0.292, 0.066, 0.085],
        [1.128, 2.42, 0.278, 0.022, 0.036],
      ]),
      bronze,
    )
    sweep(
      mirrored([
        [0.435, 2.102, 0.551, 0.017],
        [0.48, 2.308, 0.601, 0.038],
        [0.504, 2.462, 0.572, 0.048],
        [0.552, 2.612, 0.54, 0.043],
        [0.64, 2.686, 0.526, 0.05],
        [0.754, 2.689, 0.49, 0.047],
        [0.866, 2.633, 0.425, 0.034],
        [1.025, 2.479, 0.356, 0.009],
      ]),
      edge,
      6,
      true,
    )
    // The thin second lip doubles back beneath the shoulder.
    blade(
      mirrored([
        [0.337, 2.414, 0.503, 0.044, 0.052],
        [0.381, 2.504, 0.582, 0.064, 0.063],
        [0.373, 2.659, 0.62, 0.066, 0.076],
        [0.4, 2.771, 0.626, 0.061, 0.056],
        [0.462, 2.83, 0.598, 0.044, 0.054],
        [0.57, 2.804, 0.578, 0.012, 0.021],
      ]),
    )
    // Each scroll drops below its inner curl. The rolled rim passes
    // behind a hanging bud, leaving a second opening above the lip.
    const z = left ? 0.838 : 3.54,
      y = left ? 2.843 : 2.885
    const eye = (path: Knot[]): Knot[] => path.map(([u, h, w, r, d]) => [z + s * u, y + h, w, r, d])
    const roll: Knot[] = mirrored([
      [0.597, 2.705, 0.416, 0.11],
      [0.711, 2.81, 0.374, 0.108],
      [0.846, 2.846, 0.339, 0.083],
    ])
    roll.push(
      ...eye([
        [-0.388, -0.114, 0.269, 0.067, 0.1],
        [-0.292, -0.19, 0.201, 0.055, 0.07],
        [-0.191, -0.258, 0.137, 0.055, 0.081],
        [-0.077, -0.304, 0.066, 0.043, 0.072],
        [0.008, -0.302, 0.054, 0.042, 0.081],
        [0.094, -0.282, 0.058, 0.042, 0.071],
        [0.157, -0.23, 0.064, 0.044, 0.059],
        [0.184, -0.145, 0.063, 0.044, 0.063],
        [0.19, -0.06, 0.049, 0.036, 0.054],
        [0.174, 0.005, 0.038, 0.034, 0.052],
        [0.14, 0.064, 0.027, 0.034, 0.051],
        [0.093, 0.111, 0.021, 0.034, 0.049],
        [0.032, 0.141, 0.025, 0.032, 0.052],
        [-0.034, 0.14, 0.033, 0.031, 0.053],
        [-0.099, 0.118, 0.037, 0.031, 0.054],
        [-0.148, 0.075, 0.039, 0.03, 0.053],
        [-0.169, 0.01, 0.047, 0.029, 0.05],
        [-0.161, -0.056, 0.057, 0.031, 0.05],
        [-0.141, -0.098, 0.06, 0.033, 0.052],
        [-0.109, -0.132, 0.076, 0.035, 0.059],
        [-0.067, -0.152, 0.095, 0.04, 0.073],
        [-0.003, -0.151, 0.083, 0.051, 0.087],
        [0.058, -0.131, 0.093, 0.047, 0.074],
        [0.119, -0.111, 0.086, 0.025, 0.048],
      ]),
    )
    // The two raised beads share a hollow. Only the face of the
    // scroll needs this profile. Its hidden reverse is left plain.
    loft(
      roll.map(([u, h, w, r, d = r], i) => {
        const a = roll[Math.max(0, i - 1)],
          b = roll[Math.min(i + 1, roll.length - 1)]
        const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
        const flute = i > 4 && i < roll.length - 3 ? 0.47 : 1
        return [
          [1, -0.13],
          [0.67, 0.98],
          [0.24, 0.86],
          [0, flute],
          [-0.24, 0.86],
          [-0.67, 0.98],
          [-1, -0.13],
          [0, -0.88],
        ].map(([s, t]): Site => [u - r * s * sin(angle), h + r * s * cos(angle), w + d * t])
      }),
      bronze,
    )
    blade(
      eye([
        [-0.354, -0.123, 0.233, 0.05, 0.037],
        [-0.232, -0.174, 0.213, 0.061, 0.058],
        [-0.136, -0.191, 0.175, 0.049, 0.05],
        [-0.049, -0.158, 0.105, 0.012, 0.015],
      ]),
    )
    // The outer spur turns up and flares clear of the rim.
    blade(
      eye([
        [0.081, -0.285, 0.072, 0.03, 0.036],
        [0.16, -0.23, 0.095, 0.04, 0.043],
        [0.207, -0.158, 0.088, 0.036, 0.05],
        [0.246, -0.115, 0.095, 0.028, 0.038],
        [0.293, -0.104, 0.086, 0.011, 0.014],
      ]),
    )
    // A fluted drop hangs from the inner rim. The shoulder leaf crosses
    // its narrower neck. The small point stops just clear of the curl.
    const bud = eye([
      [-0.022, 0.122, 0.018, 0.034, 0.037],
      [-0.005, 0.047, 0.021, 0.046, 0.04],
      [0, 0.008, 0.016, 0.071, 0.05],
      [-0.009, -0.042, 0.018, 0.049, 0.042],
      [0.002, -0.073, 0.046, 0.014, 0.022],
    ])
    loft(
      bud.map(([u, h, w, r, d = r], i) =>
        Array.from({ length: 12 }, (_, j): Site => {
          const angle = (PI * j) / 6,
            scale = i > 0 && i < 4 ? 1 + 0.247 * cos(3 * angle + 0.2 * i) : 1
          return [u + r * scale * cos(angle), h, w + d * scale * sin(angle)]
        }),
      ),
      bronze,
    )
    blade(
      eye([
        [-0.143, 0.063, 0.025, 0.018, 0.023],
        [-0.098, 0.088, 0.055, 0.029, 0.031],
        [-0.01, 0.08, 0.073, 0.031, 0.041],
        [0.068, 0.07, 0.048, 0.027, 0.036],
        [0.108, 0.008, 0.043, 0.008, 0.012],
      ]),
    )
    blade(
      eye([
        [-0.124, -0.139, 0.11, 0.038, 0.05],
        [-0.033, -0.167, 0.142, 0.032, 0.046],
        [0.032, -0.139, 0.143, 0.05, 0.058],
        [0.092, -0.146, 0.137, 0.041, 0.052],
        [0.132, -0.222, 0.111, 0.016, 0.02],
      ]),
    )
    // Side spirals have a leaf-like lip over their inner shoulder.
    sweep(
      mirrored([
        [0.831, 2.721, 0.315, 0.044],
        [0.863, 2.821, 0.312, 0.06],
        [0.813, 2.927, 0.342, 0.069],
        [0.696, 2.967, 0.392, 0.048],
        [0.614, 2.922, 0.445, 0.013],
      ]),
      bronze,
      6,
      true,
    )
  }
}

export function keyCasting(includeShip = true) {
  const metal = casting()
  mount(metal)
  shell(metal)
  if (includeShip) ship(metal)
  return metal.build()
}

// Paris galley. North is the prow, at the left of the frontal scan.
function ship({ sweep, panel, loft }: Studio) {
  // The raised rim arches beneath the mural crown. The shallow
  // horizontal rules run behind both sails, interrupted by the hull.
  sweep(
    [
      [1.491, 1.945, 0.538, 0.014],
      [1.735, 2.031, 0.579, 0.022],
      [1.981, 2.076, 0.607, 0.024],
      [2.217, 2.098, 0.617, 0.028],
      [2.45, 2.103, 0.603, 0.025],
      [2.691, 2.031, 0.588, 0.021],
      [2.87, 1.967, 0.562, 0.013],
    ],
    shade,
    6,
    true,
  )
  for (let j = 0; j < 4; j++) {
    const h = 1.768 + 0.052 * j
    const d = 0.739 - (h - 1.61) * 0.15
    sweep(
      [
        [1.309 + 0.089 * j, h - 0.061, d - 0.065, 0.008],
        [1.466 + 0.073 * j, h - 0.024, d - 0.018, 0.011],
        [1.93, h + 0.009, d + 0.011, 0.011],
        [2.276, h + 0.028, d + 0.016, 0.012],
        [2.7, h + 0.013, d + 0.004, 0.012],
        [2.932 - 0.054 * j, h - 0.025, d - 0.023, 0.009],
        [3.072 - 0.056 * j, h - 0.063, d - 0.075, 0.007],
      ],
      shade,
      5,
    )
  }
  // The curving gunwale projects above a heavier hull. Keep the seven
  // measured blades independent through their lower arc.
  sweep(
    [
      [1.439, 1.408, 0.725, 0.028, 0.048],
      [1.548, 1.294, 0.761, 0.104, 0.1],
      [1.793, 1.224, 0.79, 0.121, 0.122],
      [2.117, 1.17, 0.812, 0.137, 0.143],
      [2.462, 1.203, 0.807, 0.145, 0.117],
      [2.759, 1.249, 0.783, 0.114, 0.111],
      [2.906, 1.333, 0.745, 0.09, 0.091],
      [2.983, 1.479, 0.71, 0.034, 0.046],
    ],
    shade,
    10,
  )
  sweep(
    [
      [1.456, 1.383, 0.812, 0.042],
      [1.636, 1.337, 0.876, 0.047],
      [1.885, 1.289, 0.915, 0.035],
      [2.176, 1.271, 0.937, 0.037],
      [2.449, 1.291, 0.913, 0.036],
      [2.668, 1.332, 0.866, 0.038],
      [2.921, 1.392, 0.839, 0.045],
    ],
    bright,
  )
  // The b2 profile shows two narrow strakes behind the seven
  // oars. They dip towards midships and turn up below the poop.
  for (const offset of [0, 0.049]) {
    sweep(
      [
        [1.61, 1.229 + offset, 0.843, 0.01],
        [1.79, 1.184 + offset, 0.899, 0.012],
        [2.117, 1.151 + offset, 0.947, 0.011],
        [2.462, 1.167 + offset, 0.918, 0.01],
        [2.74, 1.212 + offset, 0.884, 0.012],
        [2.86, 1.264 + offset, 0.849, 0.009],
      ],
      gold,
      5,
    )
  }
  // Bosses stand about .18–.20 m above the measured blade ends.
  // The dipped collar and tapered shank are clearest in b2.
  const blades: Site[] = [
    [1.968, 0.917, 0.983],
    [2.094, 0.919, 1.013],
    [2.212, 0.926, 1.01],
    [2.339, 0.925, 1],
    [2.464, 0.929, 0.982],
    [2.58, 0.945, 0.961],
    [2.696, 0.988, 0.919],
  ]
  for (const [z, y, w] of blades) {
    const lift = Math.max(0, z - 2.35) * 0.158
    const head = 1.228 + 0.235 * (z - 2.2) ** 2
    sweep(
      [
        [z - 0.145, head + 0.029, w + lift * 0.52 - 0.075, 0.024, 0.045],
        [z - 0.131, head - 0.006, w + lift - 0.062, 0.018, 0.031],
        [z - 0.102, y + 0.214, w + lift * 0.8 - 0.052, 0.014, 0.018],
        [z - 0.092, y + 0.186, w + lift * 0.7 - 0.043, 0.036, 0.036],
        [z - 0.085, y + 0.167, w + lift * 0.6 - 0.043, 0.031, 0.023],
        [z - 0.075, y + 0.147, w + lift * 0.43 - 0.033, 0.052, 0.025],
        [z - 0.056, y + 0.107, w + lift * 0.32 - 0.027, 0.047, 0.026],
        [z, y + 0.023, w - 0.014, 0.052, 0.022],
        [z + 0.007, y, w - 0.02, 0.033, 0.016],
      ],
      bright,
      5,
    )
  }
  // Chased lilies on the striated ground and the prow finial.
  function lily(z: number, y: number, w: number, size: number) {
    function branch(path: Knot[]) {
      sweep(
        path.map(([u, h, d, r]) => [z + u * size, y + h * size, w + (d - 0.15 * h) * size, r * size]),
        bright,
        6,
        true,
      )
    }
    branch([
      [0, -0.52, 0, 0.015],
      [0, -0.31, 0, 0.103],
      [0, -0.13, 0, 0.066],
      [0, 0.21, 0.024, 0.14],
      [0, 0.38, 0.039, 0.095],
      [0, 0.565, 0.013, 0.012],
    ])
    for (const s of [-1, 1])
      branch([
        [0, -0.27, 0.026, 0.051],
        [s * 0.19, -0.021, 0.041, 0.069],
        [s * 0.36, 0.049, 0.035, 0.102],
        [s * 0.455, -0.02, 0.031, 0.077],
        [s * 0.45, -0.14, 0.031, 0.059],
        [s * 0.353, -0.179, 0.047, 0.014],
      ])
    branch([
      [-0.212, -0.246, 0.04, 0.04],
      [0, -0.246, 0.098, 0.061],
      [0.212, -0.246, 0.04, 0.04],
    ])
  }
  lily(1.556, 1.875, 0.682, 0.202)
  lily(2.797, 1.864, 0.693, 0.195)
  lily(1.407, 1.602, 0.744, 0.174)
  sweep(
    [
      [1.388, 1.568, 0.729, 0.023],
      [1.518, 1.61, 0.74, 0.037],
      [1.633, 1.574, 0.731, 0.03],
    ],
    gold,
    7,
  )
  // Raised prow ornament and the flared stern.
  sweep(
    [
      [1.573, 1.102, 0.818, 0.025],
      [1.548, 1.184, 0.808, 0.066],
      [1.515, 1.33, 0.798, 0.098],
      [1.551, 1.429, 0.795, 0.091],
      [1.661, 1.49, 0.756, 0.061],
      [1.664, 1.564, 0.733, 0.047],
      [1.633, 1.664, 0.713, 0.065],
      [1.559, 1.741, 0.708, 0.05],
      [1.451, 1.802, 0.712, 0.012],
    ],
    gold,
  )
  // Paired projecting rails and the rolled leaf at the prow, b2.
  for (const shift of [0, 0.046]) {
    sweep(
      [
        [1.545, 1.31 + shift, 0.837, 0.025],
        [1.42, 1.36 + shift, 0.797, 0.021],
        [1.264, 1.405 + shift, 0.709, 0.013],
      ],
      bright,
      5,
    )
    sweep(
      [
        [1.616 + shift, 1.53, 0.771, 0.013],
        [1.602 + shift, 1.642, 0.77, 0.016],
        [1.55 + shift, 1.716, 0.753, 0.013],
        [1.472 + shift, 1.758, 0.725, 0.011],
      ],
      bright,
      5,
    )
  }
  // The two loops descend from a small raised ornament. Their lower
  // edges stand proud of the bow, one is visible through the other in b2.
  sweep(
    [
      [1.554, 1.416, 0.868, 0.036],
      [1.578, 1.328, 0.914, 0.016],
      [1.616, 1.204, 0.929, 0.011],
      [1.636, 1.168, 0.935, 0.009],
      [1.673, 1.142, 0.94, 0.009],
      [1.706, 1.152, 0.935, 0.009],
      [1.731, 1.197, 0.922, 0.009],
      [1.751, 1.314, 0.908, 0.013],
    ],
    bright,
    5,
  )
  sweep(
    [
      [1.558, 1.33, 0.844, 0.012],
      [1.601, 1.228, 0.871, 0.009],
      [1.626, 1.204, 0.88, 0.008],
      [1.668, 1.2, 0.898, 0.008],
      [1.738, 1.234, 0.911, 0.01],
      [1.751, 1.312, 0.891, 0.012],
    ],
    shade,
    5,
  )
  sweep(
    [
      [1.414, 1.36, 0.817, 0.018],
      [1.444, 1.408, 0.845, 0.038],
      [1.51, 1.467, 0.859, 0.044],
      [1.576, 1.457, 0.876, 0.043],
      [1.612, 1.417, 0.899, 0.037],
      [1.596, 1.376, 0.896, 0.021],
      [1.568, 1.375, 0.884, 0.009],
    ],
    bright,
    6,
    true,
  )
  sweep(
    [
      [2.546, 1.313, 0.748, 0.037, 0.082],
      [2.642, 1.396, 0.758, 0.092, 0.093],
      [2.833, 1.427, 0.729, 0.12, 0.116],
      [2.942, 1.478, 0.716, 0.113, 0.094],
      [2.987, 1.59, 0.707, 0.024, 0.037],
    ],
    gold,
  )
  for (const y of [1.357, 1.447])
    sweep(
      [
        [2.596, y, 0.836, 0.019],
        [2.837, y + 0.025, 0.838, 0.018],
        [2.932, y + 0.048, 0.829, 0.019],
      ],
      bright,
      6,
      true,
    )
  // Recesses framed by the two rails across the poop.
  for (let i = 0; i < 6; i++) {
    const z = 2.635 + i * 0.052,
      y = 1.409 + (0.019 * i) / 5 + 0.025 * (i / 5) ** 2
    sweep(
      [
        [z, y - 0.017, 0.834, 0.011, 0.019],
        [z, y, 0.848, 0.018, 0.016],
        [z, y + 0.017, 0.834, 0.011, 0.019],
      ],
      bright,
      6,
      true,
    )
  }
  // Horizontal sections follow the sail trace in c10. The front
  // bows out between the raised edge and the return into the field.
  // Ridges run with the curved right hem, over the belly of each
  // sail. Loft the reverse separately so the foot casts a shadow
  // across the rigging. Depth is constrained only at the corners.
  function cloth(profile: number[][], main: boolean) {
    const ribs = main ? 27 : 18
    const rows = profile.map(([h, left, right, depth, belly, roll]) => {
      const row: Site[] = []
      for (let i = 0; i <= ribs; i++) {
        const t = i / ribs
        const arch = Math.sqrt(4 * t * (1 - t))
        const groove =
          Math.max(0, Math.min(1, (belly - roll - 0.014) * 26)) * (i % 3 === 1 ? -0.0018 : 0.0013) * arch
        row.push([right - (right - left) * t, h, depth + (belly - roll) * arch + groove + 0.044 * t])
      }
      // Fold the lower third back into the shield. The oblique image
      // sees a broad shadow between this edge and the bright lip.
      const undercut = main
        ? T.MathUtils.smoothstep(1.755 - h, 0, 0.21) * T.MathUtils.smoothstep(h, 1.25, 1.44)
        : 0
      row.push([left - 0.009, h, depth - 0.013 - 0.102 * undercut])
      row.push([left - 0.004, h, depth - 0.032 - 0.186 * undercut])
      for (let i = 1; i < 5; i++) {
        const t = i / 5
        row.push([
          left + (right - left) * t,
          h,
          depth - (0.032 + 0.186 * undercut) * (1 - t) - (0.043 + roll) * sin(t * PI),
        ])
      }
      if (main) {
        const camber = 0.062 * T.MathUtils.smoothstep(h, 1.635, 1.796)
        for (const point of row) point[2] += (camber * (right - point[0])) / (right - left)
      }
      return row
    })
    loft(rows, gold)
    const hem: Knot[] = rows.slice(main ? 3 : 1).map((row, i) => [...row[0], i === 0 ? 0.006 : 0.009])
    sweep(hem, bright, 6)
  }
  cloth(
    [
      [1.999, 1.941, 1.997, 0.684, 0.027, 0],
      [1.967, 1.851, 2.227, 0.687, 0.058, 0.011],
      [1.879, 1.831, 2.464, 0.724, 0.072, 0.032],
      [1.85, 1.812, 2.534, 0.718, 0.081, 0.04],
      [1.786, 1.793, 2.279, 0.747, 0.111, 0.029],
      [1.713, 1.826, 2.206, 0.792, 0.126, 0.02],
      [1.632, 1.846, 2.148, 0.835, 0.122, 0.01],
      [1.536, 1.912, 2.137, 0.889, 0.102, 0.018],
      [1.442, 2.015, 2.141, 0.884, 0.063, 0.021],
      [1.374, 2.088, 2.171, 0.876, 0.045, 0.021],
      [1.326, 2.132, 2.169, 0.871, 0.031, 0.008],
      [1.301, 2.156, 2.19, 0.876, 0.018, 0.003],
    ],
    true,
  )
  cloth(
    [
      [1.832, 2.713, 2.791, 0.724, 0.014, 0],
      [1.809, 2.639, 2.993, 0.737, 0.022, 0.012],
      [1.775, 2.578, 2.848, 0.738, 0.059, 0.014],
      [1.722, 2.509, 2.748, 0.754, 0.076, 0.018],
      [1.65, 2.461, 2.698, 0.783, 0.08, 0.023],
      [1.585, 2.441, 2.686, 0.821, 0.061, 0.024],
      [1.553, 2.441, 2.694, 0.823, 0.032, 0.023],
      [1.524, 2.463, 2.714, 0.793, 0.017, 0.003],
    ],
    false,
  )
  // Gilt turnover on the port edge. The ridge and the visible
  // reverse are separate contours in c10 and b2.
  sweep(
    [
      [1.815, 1.747, 0.787, 0.011],
      [1.839, 1.647, 0.847, 0.016],
      [1.861, 1.592, 0.883, 0.017],
      [1.931, 1.523, 0.922, 0.018],
      [2.008, 1.449, 0.923, 0.017],
      [2.092, 1.373, 0.912, 0.014],
      [2.155, 1.306, 0.912, 0.01],
    ],
    gold,
    6,
  )
  // A third, angled edge connects the lower corner of the mainsail
  // to the rigging on the rail. The shallow aft mast enters the yard.
  sweep(
    [
      [2.742, 1.479, 0.751, 0.027],
      [2.726, 1.563, 0.774, 0.024],
      [2.744, 1.669, 0.756, 0.018],
      [2.766, 1.782, 0.747, 0.02],
    ],
    bright,
    6,
    true,
  )
  sweep(
    [
      [2.334, 1.796, 0.74, 0.014],
      [2.384, 1.631, 0.783, 0.014],
      [2.492, 1.356, 0.812, 0.021],
      [2.493, 1.289, 0.846, 0.017],
    ],
    gold,
    6,
    true,
  )
  for (let i = 0; i < 4; i++) {
    const z = 2.219 + 0.042 * i
    sweep(
      [
        [2.19 + 0.023 * i, 1.781, 0.768, 0.013],
        [z, 1.61, 0.81 - 0.003 * i, 0.009],
        [z + 0.051 + 0.011 * i, 1.319, 0.897 - 0.013 * i, 0.011],
      ],
      bright,
      5,
    )
  }
  // Narrow transverse steps terminate inside the four standing lines.
  for (let j = 0; j < 6; j++) {
    const t = (j + 1) / 7
    const h = 1.319 + 0.291 * t
    const x = 2.27 - 0.051 * t
    sweep(
      [
        [x, h, 0.897 - 0.087 * t, 0.007],
        [x + 0.159 - 0.033 * t, h, 0.858 - 0.057 * t, 0.007],
      ],
      bright,
      5,
    )
  }
  sweep(
    [
      [2.931, 1.159, 0.804, 0.015],
      [2.953, 1.169, 0.801, 0.018],
      [2.938, 1.202, 0.794, 0.023],
      [2.876, 1.182, 0.794, 0.033],
      [2.844, 1.254, 0.773, 0.049],
      [2.918, 1.378, 0.755, 0.039],
    ],
    gold,
    6,
    true,
  )
  // Coronet, mast and curled pennant.
  // Follow the stepped courses in b2 as one turned section. A second
  // shallow sleeve would repeatedly cross the flaring wall.
  const coronet: Knot[] = [
    [2.2, 2.036, 0.656, 0.112],
    [2.2, 2.077, 0.668, 0.147, 0.107],
    [2.2, 2.099, 0.67, 0.17, 0.132],
    [2.2, 2.116, 0.67, 0.151, 0.118],
    [2.2, 2.135, 0.669, 0.127, 0.108],
  ]
  for (let j = 0; j < 3; j++) {
    const h = 2.15 + 0.032 * j,
      r = 0.134 + 0.016 * j
    coronet.push(
      [2.2, h - 0.006, 0.67, r, 0.112 + 0.008 * j],
      [2.2, h, 0.67, r + 0.013, 0.123 + 0.008 * j],
      [2.2, h + 0.006, 0.67, r + 0.006, 0.115 + 0.008 * j],
    )
  }
  coronet.push(
    [2.2, 2.232, 0.677, 0.179, 0.139],
    [2.2, 2.242, 0.681, 0.207, 0.152],
    [2.2, 2.26, 0.682, 0.194, 0.144],
    [2.2, 2.294, 0.685, 0.202, 0.147],
  )
  sweep(coronet, gold, 11)
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.665
    const u = 2.2 + 0.173 * sin(a),
      d = 0.675 + 0.128 * cos(a)
    sweep(
      [
        [u, 2.264, d, 0.026, 0.026],
        [u, 2.303, d, 0.031, 0.029],
        [u, 2.328, d, 0.029, 0.028],
      ],
      gold,
      5,
    )
  }
  sweep(
    [
      [2.2, 2.274, 0.779, 0.014],
      [2.202, 2.547, 0.868, 0.01],
      [2.202, 2.576, 0.8787, 0.014],
    ],
    bright,
    6,
  )
  panel(
    [
      [2.192, 2.53],
      [2.192, 2.392],
      [2.316, 2.371],
      [2.412, 2.326],
      [2.32, 2.308],
      [2.202, 2.318],
      [2.061, 2.348],
      [1.991, 2.413],
      [2.033, 2.475],
    ],
    2.115,
    2.412,
    0,
    [
      [1, 0.761],
      [1, 0.828],
      [0.64, 0.867],
    ],
    gold,
  )
}
